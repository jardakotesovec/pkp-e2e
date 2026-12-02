// U13 drift sweep SW1202, part "summary" (housekeeping 2026-12-02): what K5's rerun left unsettled about the
// article summary on the listing pages {OJS OPS}.
// Spec: docs/specs/U13-article-landing-page-and-reading.md — Fields "The article summary" (the cover: the CURRENT
// version's), Rule 22 (a journal's "Latest Publications" holding an article published at once into an issue not
// yet published; the press on the cover where the summary's text lies over it, on lists K5 did not press: a
// journal's "Latest Publications", category page and search results, a preprint server's section page, category
// page and search results), register A4's "a journal with no issue shows it that way with no setting touched".
// OMP has no article summary: its control is K5's own `omp` phase (PHASES=seed,omp on omp), not this part.
//
// Run through the entry script (one app per process, ojs and ops; r1 and r2 each seed their own contexts):
//   bin/app-lock.sh shared ojs -- env PART=summary PROBE_RUN=r1 PROBE_FEATURE=U13 PROBE_AGENT=ccsw1202 \
//       node bin/probe.js ojs shared/playwright/checks/U13/SW1202/sw1202.js
//   PHASES=seed,future,version,jobs,read,theme (default all; theme {OJS} reads, as each journal's manager, Website ›
//   Appearance › Theme's "Journal Content Organization" group on J and on N, saving nothing; catdrop seeds W (published,
//   no issue, category "Oceans"), makes a second version on screen, removes "Oceans" from it ("Remove Oceans"), saves,
//   publishes it, runs the jobs and reads the category page and W's page: is an item listed by an older version's category? state in outFile('sm-state.json'), which carries PROBE_RUN,
//   so a later phase of the same run can be re-run alone; RESEED=1 seeds afresh).
//
// Scratch contexts per run:
//   OJS J  issues Vol. 1 No. 1 (2026) published and Vol. 1 No. 2 (2027) not; the home page showing the current
//          issue and "Latest Publications" (themeOptions journalContentOrganization 1,2,3); category "Oceans".
//          A  in Vol. 1 No. 1, a cover, "PDF" + "Data" (Data Set)        B  no issue, a cover, "PDF" + "Data"
//          F  in Production, "PDF" + "Data": "Assign To Future Issue and Publish Immediately" into Vol. 1 No. 2 (on screen)
//          V  no issue, cover profile-image-400.png; on screen a second version whose cover is figure.png, published
//   OJS N  a new journal with no issue and the theme untouched; one article published with no issue, "PDF" + "Data".
//   OPS P  category "Oceans"; A posted, a cover, keywords, "PDF" + "Data"; V posted with a cover, then a second
//          version with figure.png, posted on screen.
// No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, drainJobs} = require('../../../probe');

const T = 30_000;
const ALL = ['seed', 'future', 'version', 'jobs', 'read', 'theme', 'catdrop'];
const PHASES = (process.env.PHASES || ALL.join(',')).split(',');
const on = (p) => PHASES.includes(p);
const RUN = process.env.PROBE_RUN || 'r0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const FIG = path.resolve(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/figure.png');

// Every article / preprint summary on a listing page (K5's SUMMARIES, the cover's image file added).
const SUMMARIES = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const heading = (el) => {
        let n = el;
        while (n && n !== document.body) {
            let p = n.previousElementSibling;
            while (p) { if (/^H[1-4]$/.test(p.tagName) || (p.querySelector && p.querySelector(':scope > h2, :scope > h3'))) return f(p.innerText).slice(0, 80); p = p.previousElementSibling; }
            n = n.parentElement;
        }
        return null;
    };
    return {
        url: location.pathname, title: document.title,
        h2: [...document.querySelectorAll('main h2, .pkp_structure_main h2')].map((h) => f(h.innerText)).slice(0, 20),
        summaries: [...document.querySelectorAll('.obj_article_summary, .obj_preprint_summary')].map((x) => {
            const t = x.querySelector('.title'); const a = t && t.querySelector('a'); const cov = x.querySelector('.cover');
            return {
                list: heading(x), titleText: f(a ? a.innerText : t && t.innerText), titleHref: a ? a.getAttribute('href') : null,
                cover: cov ? {href: cov.querySelector('a')?.getAttribute('href') || null, src: cov.querySelector('img')?.getAttribute('src') || null} : null,
                authors: x.querySelector('.authors') ? f(x.querySelector('.authors').innerText) : null,
                keywords: x.querySelector('.keywords') ? [...x.querySelectorAll('.keywords li')].map((l) => f(l.innerText)) : null,
                details: x.querySelector('.details') ? f(x.querySelector('.details').innerText) : null,
                galleys: [...x.querySelectorAll('ul.galleys_links a')].map((g) => ({t: f(g.innerText), h: g.getAttribute('href')})),
            };
        }),
    };
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    if (!isOJS && app.name !== 'ops') { console.log(`[sm] ${app.name}: no article summary; the press control is K5's omp phase`); return; }
    const view = isOJS ? 'article' : 'preprint';
    const log = (...a) => console.log(`[sm ${RUN} ${app.name}]`, ...a);
    const sf = outFile('sm-state.json');
    const S = (!process.env.RESEED && fs.existsSync(sf)) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('sm-facts', {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 2500)); };

    // ------------------------------------------------------------------ seed
    if (on('seed') && !S.seeded) {
        const t = tag('u13sw1202s');
        S.t = t;
        const u = (p, k, roles, g, fam) => ({username: `${p}${k}`, roles, givenName: g, familyName: fam});
        const cover = {file: 'profile-image-400.png', altText: 'SM cover'};
        const PDF = isOJS ? 'article.pdf' : 'preprint.pdf';
        const gal = [{label: 'PDF', file: PDF}, {label: 'Data', file: PDF, genre: 'Data Set'}];
        const sub = async (ctx, key, spec) => {
            try {
                const r = await app.api.createSubmission({tag: `${t}${key}`, context: ctx.path, submitter: ctx.u.au, ...spec});
                return {id: r.submissionId, pub: r.publicationId, galleys: r.galleys};
            } catch (e) { log('seed FAILED', key, flat(e.message, 800)); return {error: flat(e.message, 800)}; }
        };
        const pc = `${t}${isOJS ? 'j' : 'p'}`;
        const spec = {context: {name: `U13 SM ${isOJS ? 'journal' : 'server'} ${pc}`, acronym: 'SMJ', contactName: 'SM Contact', contactEmail: `${pc}c@mail.test`},
            users: [u(pc, 'mg', ['manager'], 'Mona', 'Manager'), u(pc, 'au', ['author'], 'Ann', 'Author')],
            categories: [{path: 'oceans', title: 'Oceans'}]};
        if (isOJS) {
            spec.issues = [{volume: 1, number: 1, year: 2026, published: true}, {volume: 1, number: 2, year: 2027, published: false}];
            spec.themeOptions = {journalContentOrganization: [1, 2, 3]};
        }
        const r = await app.api.createContext({tag: pc, ...spec});
        S.C = {path: r.path || pc, issues: r.issues || null, u: {mg: `${pc}mg`, au: `${pc}au`}};
        const C = S.C;
        const base = {abstract: 'SM abstract.', keywords: ['tide', 'current'], categories: ['oceans'], galleys: gal};
        S.s = {};
        S.s.A = await sub(C, 'a', {...base, title: `SM Alpha ${t}`, coverImage: cover, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})});
        S.s.V = await sub(C, 'v', {...base, title: `SM Versions ${t}`, coverImage: cover, published: true});
        if (isOJS) {
            S.s.B = await sub(C, 'b', {...base, title: `SM Beta ${t}`, coverImage: cover, published: true});
            S.s.F = await sub(C, 'f', {...base, title: `SM Future ${t}`, files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']});
            const pn = `${t}n`;
            const rn = await app.api.createContext({tag: pn, context: {name: `U13 SM new journal ${pn}`, acronym: 'SMN', contactName: 'SM Contact', contactEmail: `${pn}c@mail.test`},
                users: [u(pn, 'mg', ['manager'], 'Nia', 'Manager'), u(pn, 'au', ['author'], 'Ned', 'Author')]});
            S.N = {path: rn.path || pn, u: {mg: `${pn}mg`, au: `${pn}au`}};
            S.s.N1 = await sub(S.N, 'n1', {title: `SM Lone ${t}`, abstract: 'Lone abstract.', published: true, galleys: gal});
        }
        S.seeded = true;
        save();
        record('sm-seed', S);
        log('seeded', JSON.stringify(S).slice(0, 1500));
    }
    if (!S.seeded) { log('no state; run seed first'); return; }
    const C = S.C;

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200), url: strip(page.url())}); d.accept().catch(() => {}); });
    async function snap(name, extra = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        Object.assign(s, extra);
        record(`sm-${name}`, s);
        await shot(page, `sm-${name}`).catch(() => {});
        return s;
    }
    async function sect(name, fn) {
        try { return await fn(); } catch (e) {
            fact(`${name}.FAILED`, flat(e.stack || e.message, 800));
            await snap(`zz-failed-${name}`).catch(() => {});
            return null;
        }
    }
    const as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page); };
    const visitor = async () => { await signOut(page).catch(() => {}); };
    const vis = '[role="dialog"]:visible';
    const wf = () => page.locator(vis).first();
    const wfUrl = (ctx, sid, key) => app.url(`/index.php/${ctx}/dashboard/editorial?workflowSubmissionId=${sid}${key ? `&workflowMenuKey=${key}` : ''}`);

    async function fillVersionDetailsIfPresent(scope) {
        for (const [sel, val] of [['select[name="versionStage"]', 'VoR'], ['select[name="versionIsMinor"]', 'false']]) {
            const el = scope.locator(sel);
            if (await el.isVisible().catch(() => false)) {
                if (!(await el.inputValue().catch(() => ''))) await el.selectOption(val).catch(() => {});
            }
        }
    }

    // ------------------------------------------------------------------ future (OJS): publish F at once into Vol. 1 No. 2
    if (on('future') && isOJS && !S.futureDone) await sect('future', async () => {
        await as(C.u.mg, C.path);
        const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
        const ps = new PublicationScreen(page, null);
        await page.goto(wfUrl(C.path, S.s.F.id, `publication_${S.s.F.pub}_titleAbstract`)); await idle(page); await sleep(1500);
        const pr = page.waitForResponse((x) => x.url().includes('/publish') && x.request().method() !== 'GET', {timeout: 60000}).catch(() => null);
        let err = null;
        await ps.publish({futureIssueLabel: /Vol\. 1 No\. 2/}).catch((e) => { err = flat(e.message, 300); });
        const res = await pr;
        await idle(page);
        await snap('f-01-F-published-future-issue', {err});
        S.futureDone = true; save();
        fact('future', {status: res && res.status(), err, statusText: flat(await wf().innerText().catch(() => ''), 300)});
    });

    // ------------------------------------------------------------------ version: V's second version with another cover
    if (on('version') && !S.versionDone) await sect('version', async () => {
        const out = {};
        await as(C.u.mg, C.path);
        await page.goto(wfUrl(C.path, S.s.V.id, `publication_${S.s.V.pub}_titleAbstract`)); await idle(page); await sleep(1500);
        const link = page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first();
        await link.waitFor({state: 'visible', timeout: T});
        await sleep(1000);
        await link.click();
        const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
        await w.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
        await idle(page); await sleep(800);
        await fillVersionDetailsIfPresent(w);
        const vr = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
        await w.getByRole('button', {name: 'Confirm', exact: true}).click();
        const vres = await vr;
        out.version = vres && vres.status();
        try { out.newPub = (await vres.json()).id; } catch (e) { /* none */ }
        await w.waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page);
        // the new version's "Publication Settings" ("Preprint entry"): another cover
        const entry = isOJS ? 'Publication Settings' : 'Preprint entry';
        await page.goto(wfUrl(C.path, S.s.V.id, `publication_${out.newPub}_titleAbstract`)); await idle(page); await sleep(1000);
        const item = wf().getByRole('link', {name: entry, exact: true}).or(wf().getByRole('button', {name: entry, exact: true})).first();
        await item.waitFor({timeout: T});
        await item.click(); await idle(page);
        const form = wf().locator('form').filter({hasText: 'Cover Image'}).first();
        await form.waitFor({timeout: T});
        await snap('v-01-entry-v2', {out});
        out.coverBefore = await form.locator('img').first().getAttribute('src').catch(() => null);
        // the copied cover is removed first when the box offers it, then figure.png uploaded
        const coverField = form.locator('.pkpFormField').filter({hasText: 'Cover Image'}).filter({has: page.locator('input[type=file]')}).last();
        const removeBtn = coverField.getByRole('button', {name: /^(Remove|Change)\b/}).first();
        if (await removeBtn.isVisible().catch(() => false)) { out.removePressed = flat(await removeBtn.innerText(), 60); await removeBtn.click(); await sleep(800); }
        const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await coverField.locator('input[type=file]').first().setInputFiles(FIG);
        out.upload = (await up)?.status();
        await sleep(800);
        // OJS: a new version of an article published with no issue arrives with "Assign To Current/Back Issue" and no
        // issue, which refuses every Save (U49 Fields, "Issue Assignment + Issue"): keep it outside an issue.
        const dontAssign = form.getByRole('radio', {name: "Don't Assign To An Issue"});
        if (isOJS && await dontAssign.isVisible().catch(() => false)) { await dontAssign.check(); out.dontAssign = true; }
        const sv = page.waitForResponse((r) => /\/api\/v1\/submissions\/\d+\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const svr = await sv;
        out.save = svr ? svr.status() : 'no save request seen';
        await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
        out.saveErrors = await page.locator('.pkpFieldError').allInnerTexts().catch(() => []);
        out.coverAfter = await coverField.locator('img').first().getAttribute('src').catch(() => null);
        await snap('v-02-entry-v2-saved', {out});
        // publish / post the new version
        await page.goto(wfUrl(C.path, S.s.V.id, `publication_${out.newPub}_titleAbstract`)); await idle(page); await sleep(1500);
        const pr = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: 60000}).catch(() => null);
        if (isOJS) {
            const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish)$/});
            await button.waitFor({state: 'visible', timeout: T}); await sleep(800);
            await button.click();
            const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
            const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
            const which = await Promise.race([
                panel.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: 15000}).then(() => 'panel'),
                confirm.waitFor({state: 'visible', timeout: 15000}).then(() => 'confirm'),
            ]).catch(() => null);
            out.opened = which;
            if (which === 'panel') {
                await fillVersionDetailsIfPresent(panel);
                const dont = panel.getByRole('radio', {name: "Don't Assign To An Issue"});
                if (await dont.isVisible().catch(() => false)) await dont.check();
                await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
                await confirm.waitFor({state: 'visible', timeout: T});
            }
            await confirm.getByRole('button', {name: 'Publish', exact: true}).click();
        } else {
            await page.getByRole('button', {name: 'Post', exact: true}).first().click();
            const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to post this?'});
            await confirm.waitFor({state: 'visible', timeout: T});
            await fillVersionDetailsIfPresent(confirm);
            await confirm.getByRole('button', {name: 'Post', exact: true}).last().click();
        }
        out.publish = (await pr)?.status();
        await idle(page); await sleep(800);
        await snap('v-03-v2-published', {out});
        S.s.V.pub2 = out.newPub; S.versionDone = true; save();
        fact('version', out);
    });

    // ------------------------------------------------------------------ catdrop: a later version leaves the category
    if (on('catdrop') && !S.catdropDone) await sect('catdrop', async () => {
        const out = {};
        if (!S.s.W) {
            const r = await app.api.createSubmission({tag: `${S.t}w`, context: C.path, submitter: C.u.au, title: `SM Leaver ${S.t}`, abstract: 'W abstract.',
                categories: ['oceans'], published: true, galleys: [{label: 'PDF', file: isOJS ? 'article.pdf' : 'preprint.pdf'}]});
            S.s.W = {id: r.submissionId, pub: r.publicationId}; save();
        }
        const W = S.s.W;
        await as(C.u.mg, C.path);
        await page.goto(wfUrl(C.path, W.id, `publication_${W.pub}_titleAbstract`)); await idle(page); await sleep(1500);
        const link = page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first();
        await link.waitFor({state: 'visible', timeout: T}); await sleep(1000);
        await link.click();
        const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
        await w.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
        await idle(page); await sleep(800);
        await fillVersionDetailsIfPresent(w);
        const vr = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
        await w.getByRole('button', {name: 'Confirm', exact: true}).click();
        const vres = await vr;
        try { out.newPub = (await vres.json()).id; } catch (e) { /* none */ }
        await w.waitFor({state: 'detached', timeout: T}).catch(() => {});
        const entry = isOJS ? 'Publication Settings' : 'Preprint entry';
        await page.goto(wfUrl(C.path, W.id, `publication_${out.newPub}_titleAbstract`)); await idle(page); await sleep(1000);
        const item = wf().getByRole('link', {name: entry, exact: true}).or(wf().getByRole('button', {name: entry, exact: true})).first();
        await item.waitFor({timeout: T}); await item.click(); await idle(page);
        const form = wf().locator('form').filter({hasText: 'Categories'}).first();
        await form.waitFor({timeout: T});
        const chip = form.getByRole('button', {name: 'Remove Oceans', exact: true});
        out.chipBefore = await chip.count();
        if (out.chipBefore) await chip.first().click();
        await sleep(500);
        const dontAssign = form.getByRole('radio', {name: "Don't Assign To An Issue"});
        if (isOJS && await dontAssign.isVisible().catch(() => false)) await dontAssign.check();
        const sv = page.waitForResponse((r) => /\/api\/v1\/submissions\/\d+\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const svr = await sv;
        out.save = svr ? svr.status() : 'no save request seen';
        await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
        await page.reload(); await idle(page); await sleep(800);
        const item2 = wf().getByRole('link', {name: entry, exact: true}).or(wf().getByRole('button', {name: entry, exact: true})).first();
        await item2.click().catch(() => {}); await idle(page); await sleep(800);
        out.chipAfterReload = await wf().getByRole('button', {name: 'Remove Oceans', exact: true}).count();
        await snap('c-01-w-v2-category-removed', {out});
        await page.goto(wfUrl(C.path, W.id, `publication_${out.newPub}_titleAbstract`)); await idle(page); await sleep(1500);
        const pr = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: 60000}).catch(() => null);
        if (isOJS) {
            const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish)$/});
            await button.waitFor({state: 'visible', timeout: T}); await sleep(800);
            await button.click();
            const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
            const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
            const which = await Promise.race([
                panel.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: 15000}).then(() => 'panel'),
                confirm.waitFor({state: 'visible', timeout: 15000}).then(() => 'confirm'),
            ]).catch(() => null);
            if (which === 'panel') {
                await fillVersionDetailsIfPresent(panel);
                const dont = panel.getByRole('radio', {name: "Don't Assign To An Issue"});
                if (await dont.isVisible().catch(() => false)) await dont.check();
                await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
                await confirm.waitFor({state: 'visible', timeout: T});
            }
            await confirm.getByRole('button', {name: 'Publish', exact: true}).click();
        } else {
            await page.getByRole('button', {name: 'Post', exact: true}).first().click();
            const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to post this?'});
            await confirm.waitFor({state: 'visible', timeout: T});
            await fillVersionDetailsIfPresent(confirm);
            await confirm.getByRole('button', {name: 'Post', exact: true}).last().click();
        }
        out.publish = (await pr)?.status();
        await idle(page);
        out.jobs = flat(JSON.stringify(await drainJobs(app)), 200);
        await visitor();
        const catUrl = `/index.php/${C.path}/en/${isOJS ? 'catalog' : 'preprints'}/category/oceans`;
        await page.goto(app.url(catUrl)); await idle(page);
        out.category = (await page.evaluate(SUMMARIES)).summaries.filter((x) => x.titleText.includes(S.t)).map((x) => x.titleText.slice(0, 20));
        await snap('c-02-category-page', {out});
        await page.goto(app.url(`/index.php/${C.path}/en/${view}/view/${W.id}`)); await idle(page);
        out.landing = await page.evaluate(() => ({h1: document.querySelector('h1')?.innerText, categories: [...document.querySelectorAll('.entry_details .categories a, .entry_details .item.categories a, .entry_details .item.issue .categories a')].map((a) => a.innerText.trim())}));
        await snap('c-03-w-landing', {out});
        S.catdropDone = true; save();
        fact('catdrop', out);
    });

    // ------------------------------------------------------------------ jobs: the search index
    if (on('jobs')) await sect('jobs', async () => { const r = await drainJobs(app); fact('jobs', flat(JSON.stringify(r), 400)); });

    // ------------------------------------------------------------------ read: the lists, signed out
    async function listing(url, name) {
        const resp = await page.goto(app.url(url)); await idle(page); await sleep(300);
        const d = await page.evaluate(SUMMARIES);
        d.status = resp ? resp.status() : null;
        const mine = d.summaries.filter((x) => x.titleText && x.titleText.includes(S.t));
        await snap(name, {listing: {...d, summaries: mine}});
        return {status: d.status, h2: d.h2, mine};
    }
    async function search(name) {
        await page.goto(app.url(`/index.php/${C.path}/en/search/search`)); await idle(page);
        const q = page.locator('input[name="query"]').first();
        await q.fill(S.t);
        await Promise.all([page.waitForNavigation({timeout: T}).catch(() => null), q.press('Enter')]);
        await idle(page);
        const d = await page.evaluate(SUMMARIES);
        const mine = d.summaries.filter((x) => x.titleText && x.titleText.includes(S.t));
        await snap(name, {listing: {...d, summaries: mine}});
        return {mine};
    }
    // A press on the cover of `title`'s summary, at the cover's centre and level with the author line: the element
    // under the pointer, and where the browser is afterwards. Then back to `url`.
    async function coverPresses(url, title, name, reopen) {
        const out = {};
        const box = () => page.locator('.obj_article_summary, .obj_preprint_summary').filter({has: page.locator('.title', {hasText: title})}).first();
        await reopen();
        if (!(await box().count())) { record(`sm-${name}`, {listed: false, url: strip(page.url())}); return {listed: false, url: strip(page.url())}; }
        const geo = await box().evaluate((x) => {
            const r = (n) => (n ? (({x: a, y: b, width: w, height: h}) => ({x: Math.round(a), y: Math.round(b), w: Math.round(w), h: Math.round(h)}))(n.getBoundingClientRect()) : null);
            return {cover: r(x.querySelector('.cover img')), authors: r(x.querySelector('.authors')), meta: r(x.querySelector('.meta'))};
        });
        out.geo = geo;
        if (!geo.cover) return {listed: true, cover: false};
        const points = {centre: geo.cover.y + geo.cover.h / 2, authorRow: geo.authors ? geo.authors.y + geo.authors.h / 2 : null, nearTop: geo.cover.y + 5};
        for (const [k, y] of Object.entries(points)) {
            if (y == null || y < geo.cover.y || y > geo.cover.y + geo.cover.h) { out[k] = {skipped: 'not beside the cover'}; continue; }
            await reopen();
            const b = await box().locator('.cover img').first().boundingBox();
            const g2 = await box().evaluate((x) => { const r = x.querySelector('.cover img').getBoundingClientRect(); const a = x.querySelector('.authors'); return {top: r.y, authors: a ? a.getBoundingClientRect().y + a.getBoundingClientRect().height / 2 : null}; });
            const py = k === 'centre' ? b.y + b.height / 2 : k === 'nearTop' ? b.y + 5 : g2.authors;
            const px = b.x + b.width / 2;
            const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return null; const a = e.closest('a'); return {el: `${e.tagName.toLowerCase()}.${String(e.className || '').trim().split(/\s+/).join('.')}`, link: a ? a.getAttribute('href') : null}; }, [px, py]);
            const before = page.url();
            await page.mouse.click(px, py);
            await page.waitForURL((u) => u.toString() !== before, {timeout: 4000}).catch(() => {});
            await idle(page).catch(() => {});
            out[k] = {hit, after: strip(page.url()), opened: page.url() !== before};
        }
        await reopen();
        const tl = box().locator('.title a').first();
        const before = page.url();
        await tl.click();
        await page.waitForURL((u) => u.toString() !== before, {timeout: 6000}).catch(() => {});
        out.title = {after: strip(page.url())};
        record(`sm-${name}`, out);
        return out;
    }

    if (on('read')) await sect('read', async () => {
        const out = {};
        await visitor();
        const cp = `/index.php/${C.path}/en`;
        if (isOJS) {
            out.home = await listing(cp, 'r-01-home');
            const iid = C.issues && C.issues[0] && C.issues[0].id;
            out.toc = await listing(`${cp}/issue/view/${iid}`, 'r-02-issue-toc');
            out.cat = await listing(`${cp}/catalog/category/oceans`, 'r-03-category');
            out.search = await search('r-04-search');
            out.N = await listing(`/index.php/${S.N.path}/en`, 'r-05-new-journal-home');
            out.Nlanding = await listing(`/index.php/${S.N.path}/en/article/view/${S.s.N1.id}`, 'r-06-new-journal-landing');
            out.Nlanding.side = await page.evaluate(() => [...document.querySelectorAll('.entry_details .item.galleys')].map((g) => g.innerText.replace(/\s+/g, ' ').trim()));
            // the Draft-like check: every Latest Publications galley link on N answers
            const links = await page.goto(app.url(`/index.php/${S.N.path}/en`)).then(() => page.locator('.obj_article_summary ul.galleys_links a').evaluateAll((as) => as.map((a) => ({t: a.innerText.trim(), h: a.getAttribute('href')}))));
            out.Nlinks = links;
            // presses
            out.pressLatestB = await coverPresses(cp, `SM Beta ${S.t}`, 'p-01-latest-B', async () => { await page.goto(app.url(cp)); await idle(page); });
            out.pressToc = await coverPresses(`${cp}/issue/view/${iid}`, `SM Alpha ${S.t}`, 'p-02-toc-A', async () => { await page.goto(app.url(`${cp}/issue/view/${iid}`)); await idle(page); });
            out.pressCat = await coverPresses(`${cp}/catalog/category/oceans`, `SM Alpha ${S.t}`, 'p-03-category-A', async () => { await page.goto(app.url(`${cp}/catalog/category/oceans`)); await idle(page); });
            out.pressSearch = await coverPresses(null, `SM Alpha ${S.t}`, 'p-04-search-A', async () => { await search('p-04-search-reopen'); });
        } else {
            out.home = await listing(cp, 'r-01-home');
            out.archives = await listing(`${cp}/preprints`, 'r-02-archives');
            out.section = await listing(`${cp}/preprints/section/preprints`, 'r-03-section');
            out.cat = await listing(`${cp}/preprints/category/oceans`, 'r-04-category');
            out.search = await search('r-05-search');
            out.pressSection = await coverPresses(null, `SM Alpha ${S.t}`, 'p-01-section-A', async () => { await page.goto(app.url(`${cp}/preprints/section/preprints`)); await idle(page); });
            out.pressCat = await coverPresses(null, `SM Alpha ${S.t}`, 'p-02-category-A', async () => { await page.goto(app.url(`${cp}/preprints/category/oceans`)); await idle(page); });
            out.pressSearch = await coverPresses(null, `SM Alpha ${S.t}`, 'p-03-search-A', async () => { await search('p-03-search-reopen'); });
        }
        // V's cover on its own page (the current version's) and its older version's page
        out.vLanding = await page.goto(app.url(`${cp}/${view}/view/${S.s.V.id}`)).then(async () => { await idle(page); return page.evaluate(() => ({h1: document.querySelector('h1')?.innerText, cover: document.querySelector('.entry_details .cover_image img')?.getAttribute('src') || null})); });
        await snap('r-09-v-landing', {v: out.vLanding});
        out.ids = {V: S.s.V, pub2: S.s.V.pub2};
        out.dialogs = dialogs;
        fact('read', out);
        await loc(page, 'Listing: an article/preprint summary', page.locator('.obj_article_summary, .obj_preprint_summary'));
    });

    // ------------------------------------------------------------------ theme {OJS}: the content organization group, read only
    if (on('theme') && isOJS) await sect('theme', async () => {
        const out = {};
        for (const [k, ctx] of [['J', C], ['N', S.N]]) {
            await as(ctx.u.mg, ctx.path);
            await page.goto(app.url(`/index.php/${ctx.path}/management/settings/website`)); await idle(page);
            await page.locator('#appearance-button').first().click(); await idle(page);
            const side = page.locator('#theme-button').first();
            if ((await side.getAttribute('aria-selected').catch(() => null)) !== 'true') { await side.click(); await idle(page); }
            const panel = page.locator('[role="tabpanel"]#theme').first();
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            await sleep(500);
            out[k] = await panel.evaluate((el) => {
                const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const groups = [...el.querySelectorAll('fieldset, .pkpFormField')].filter((g) => /Content Organization/i.test(g.innerText)).map((g) => ({
                    legend: f(g.querySelector('legend, .pkpFormFieldLabel, label')?.innerText),
                    boxes: [...g.querySelectorAll('input[type=checkbox]')].map((i) => ({label: f((i.closest('label') || i.parentElement).innerText), checked: i.checked})),
                }));
                return {groups: groups.slice(-1)};
            });
            await snap(`t-01-theme-${k}`, {theme: out[k]});
            await loc(page, 'Website › Appearance › Theme: "Journal Content Organization" group', page.locator('[role="tabpanel"]#theme').getByText('Journal Content Organization'));
        }
        fact('theme', out);
    });

    await signOut(page).catch(() => {});
    await close();
});
