// PR review pkp/pkp-lib#13805 round 4 (ui-library#1061 c0fa6d7e9a, pkp-lib#13850 2de3de694e, ojs#6102 3700e0c215):
// the PDF header moved from Vue to a Blade page, GET bodyText/renderPdfMetadata?submissionId=&publicationId=.
// On OJS's dataset fleet freshly reset (after walk.js or alone; the setup it needs is its own).
//   R1 the page as each kind of user: dbarnes (editor), minoue (section editor of 9), gcox (Layout Editor of 5 only)
//      on 9, gcox on 5 with publication 10 (9's), mfritz (Copyeditor of 5) on 5, fpaglieri (author of 9) on 9,
//      signed out: status, redirect, Cache-Control, the first characters of the body
//   R2 mfritz on submission 5's Body Text: the Export menu and "Preview: PDF" (what the copyeditor sees)
//   R3 publication 10 given an organization and an anonymous contributor: the header's author lines
//   R4 submission 15 in French (fr_CA) with an anonymous contributor: the author line
// Run: npm run fleet-prep -- --feature pr-13805 --dataset --reset --apps ojs
//      PROBE_FEATURE=pr-13805 PROBE_AGENT=pr PROBE_RUN=<side> node bin/probe.js ojs <this file>
const {forEachApp, launch, signIn, signOut, record, sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('round4.js runs on a dataset fleet (fleet-prep --dataset)');
    if (app.name !== 'ojs') return;
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const {BodyTextPage} = require('../../../pages/JatsBodyTextPages.js');
    const {expect} = require('@playwright/test');
    const side = process.env.PROBE_RUN || 'run';
    const facts = {app: app.name, side};
    const fact = (k, v) => { facts[k] = v; console.log(`[fact] ${k}: ${flat(JSON.stringify(v), 1600)}`); };
    const api = (p) => app.url(`/index.php/${app.contextPath}/api/v1/${p}`);
    const call = (page, method, p, body) => page.evaluate(async ({url, method, body}) => {
        const r = await fetch(url, {method, headers: {'X-Csrf-Token': window.pkp.currentUser.csrfToken, 'Content-Type': 'application/json'},
            body: body ? JSON.stringify(body) : undefined});
        let j = null; try { j = await r.json(); } catch { /* */ }
        return {status: r.status, json: j};
    }, {url: api(p), method, body});
    const meta = (page, sub, pub) => page.evaluate(async (url) => {
        const r = await fetch(url, {redirect: 'manual'});
        const t = await r.text().catch(() => '');
        return {status: r.status, type: r.type, cache: r.headers.get('cache-control'), body: t.replace(/\s+/g, ' ').trim().slice(0, 160)};
    }, app.url(`/index.php/${app.contextPath}/en/bodyText/renderPdfMetadata?submissionId=${sub}&publicationId=${pub}`));

    const {page, close} = await launch(app);
    await page.setViewportSize({width: 1280, height: 900});
    const frame = new WorkflowPage(page, app.contextPath);
    const body = new BodyTextPage(page, frame);
    const exportButton = page.getByRole('button', {name: 'Export', exact: true});
    const section = page.locator('section').filter({has: page.getByRole('button', {name: 'Create PDF'})}).last();
    const preview = page.frameLocator('section iframe[srcdoc]');
    const header = async (sub, pub, tag) => {
        await body.open(sub, pub);
        await exportButton.click();
        await page.getByRole('menuitem', {name: 'Preview: PDF'}).click();
        await expect(preview.locator('article')).toBeVisible({timeout: T});
        await page.waitForTimeout(1500);
        const m = await preview.locator('body').evaluate(() => {
            const h = document.querySelector('.publication-pdf-metadata');
            return h ? h.innerText.split('\n').map((s) => s.trim()).filter(Boolean) : null;
        });
        fact(`${tag} header`, m);
        await section.locator('header button').first().click();
        await expect(exportButton).toBeVisible({timeout: T});
    };
    const as = async (user, fn) => {
        await signIn(page, user);
        await page.goto(app.url(`/index.php/${app.contextPath}/submissions`));
        try { await fn(); } finally { await signOut(page); }
    };

    try {
        // R1 access to the page
        await as('dbarnes', async () => { fact('R1 dbarnes 9/10', await meta(page, 9, 10)); });
        await as('minoue', async () => { fact('R1 minoue 9/10', await meta(page, 9, 10)); });
        await as('gcox', async () => {
            fact('R1 gcox 5/6', await meta(page, 5, 6));
            fact('R1 gcox 9/10', await meta(page, 9, 10));
            fact('R1 gcox 5/10', await meta(page, 5, 10));
        });
        await as('mfritz', async () => { fact('R1 mfritz 5/6', await meta(page, 5, 6)); });
        await as('fpaglieri', async () => { fact('R1 fpaglieri 9/10', await meta(page, 9, 10)); });
        await page.goto(app.url(`/index.php/${app.contextPath}/index`));
        fact('R1 signed out 9/10', await meta(page, 9, 10));

        // R2 the copyeditor on the Body Text
        await as('mfritz', async () => {
            const errs = [];
            page.on('dialog', (d) => { errs.push(`dialog ${d.message()}`); d.dismiss().catch(() => {}); });
            await frame.gotoEditorial(5, {menuKey: 'publication_6_bodyText'}).catch((e) => fact('R2 open', 'ERR ' + flat(e.message, 200)));
            await page.waitForTimeout(3000);
            fact('R2 tabs', flat(await page.getByRole('tab').allInnerTexts().catch(() => []), 300));
            const shown = await exportButton.isVisible().catch(() => false);
            fact('R2 Export shown', shown);
            if (shown) {
                await exportButton.click();
                const item = page.getByRole('menuitem', {name: 'Preview: PDF'});
                fact('R2 Preview item', {visible: await item.isVisible().catch(() => false), disabled: await item.getAttribute('aria-disabled').catch(() => null)});
                if (await item.isVisible().catch(() => false)) {
                    const got = page.waitForResponse((r) => /renderPdfMetadata/.test(r.url()), {timeout: T}).catch(() => null);
                    await item.click();
                    const r = await got;
                    await page.waitForTimeout(2000);
                    fact('R2 metadata response', r && r.status());
                    fact('R2 preview open', await section.locator('iframe[srcdoc]').isVisible().catch(() => false));
                    fact('R2 visible error', flat(await page.locator('[role="alertdialog"], [role="dialog"], [role="alert"], [role="status"]').allInnerTexts().catch(() => []), 400));
                    await page.screenshot({path: require('path').join(require('../../../probe').outDir(), `${side}-R2.png`)});
                }
            }
            fact('R2 dialogs', errs);
        });

        // R3 organization and anonymous contributors on publication 10
        await as('dbarnes', async () => {
            const base = 'submissions/9/publications/10/contributors';
            const roles = (((await call(page, 'GET', base)).json?.items || [])[0]?.contributorRoles || []).map((r) => r.id);
            const o = await call(page, 'POST', base, {contributorRoles: roles, contributorType: 'ORGANIZATION', organizationName: {en: 'Public Knowledge Lab'}, email: 'lab@example.test', country: 'CA',
                affiliations: []});
            const n = await call(page, 'POST', base, {contributorRoles: roles, contributorType: 'ANONYMOUS', email: 'anon@example.test', country: 'CA'});
            fact('R3 added', {org: [o.status, o.json?.id, o.json?.errors], anon: [n.status, n.json?.id, n.json?.errors]});
            await header(9, 10, 'R3');

            // R4 French submission 15 with an anonymous contributor
            sql(app, `update submissions set locale = 'fr_CA' where submission_id = 15`);
            const b15 = 'submissions/15/publications/16/contributors';
            const n15 = await call(page, 'POST', b15, {contributorRoles: roles, contributorType: 'ANONYMOUS', email: 'anon15@example.test', country: 'CA'});
            fact('R4 added', [n15.status, n15.json?.id, n15.json?.errors]);
            await header(15, 16, 'R4');
        });
    } finally {
        record(`round4-${side}`, facts);
        await close();
    }
});
