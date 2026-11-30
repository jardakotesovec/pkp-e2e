// U40 claim check, chunk I30C (housekeeping 2026-11-30): the incidentals row of 2026-11-27 filed against U13
// (its Fields row "License" points at U40 Rule 15). Spec: docs/specs/U40-publication-metadata.md Rule 15
// ("What readers see"), footnotes l, f-omp1, f-omp5; register OMP1, OMP5, A12.
//
// One scratch context per app and run, seeded here: a manager (Mona Manager), an author (Ada Author), a reader
// (Rhea Reader); metadata dataAvailability + fundingStatement 'enable'. Three browsers: the manager's, a signed-out
// reader's and the signed-in reader's. Every request the reader browsers send to a host other than the install is
// logged (facts "thirdParty"); a navigation to such a host (a press on an outward link) is answered by a stub page,
// so nothing is followed out; with BLOCK on, every such request is refused (net::ERR_INTERNET_DISCONNECTED), which
// is what a reader whose network cannot reach the host gets.
//
// As the manager, Settings > Distribution > "License" saved before each seed (`published: true` copies the license
// and holder at publish):
//   A  "Author", "CC Attribution 4.0", License Terms "License terms I30C."
//   B  "Author", Other license URL https://creativecommons.org/licenses/by-nc-nd/3.0/   (the CC 3.0 end)
//   C  "Author", Other license URL https://example.org/license-i30c
//   F  "Custom copyright statement" left empty (A12), "CC Attribution 4.0"             (CC, no holder)
//   D  "Custom copyright statement" left empty, Other license URL https://example.org/license-i30c
//   E  "Author", Other license URL left empty (no license)
// Sweep 00: the License tab left once with a changed, unsaved radio (the "Indexing"/next tab), then back.
// Reader (signed out): A, A with the outside hosts refused, B, C, D, E, F; A's badge link and C's link pressed
// (stubbed), OMP: E's "License" link pressed (OMP5). Manager: A's "Data" page statement typed and saved; reader
// reads A; A's "Funding" page statement typed and left unsaved by "Title & Abstract" (sweep), back, typed, saved;
// reader reads A. Manager: License Terms emptied; reader reads A, C, E. Signed-in reader: A, E. Signed out: the
// context's /orcid/about page (the other core string with an outside image).
//
//   PROBE_RUN=r1 PROBE_FEATURE=U40 PROBE_AGENT=ccI30C node bin/probe.js ojs shared/playwright/checks/U40/I30C/i30c.js
//   (omp, ops alike, or `all`; PROBE_RUN=r2 for the second run; each run seeds afresh)
// Outputs: .reports/U40/ccI30C/<snapshot>-<run>-<app>.json|png, facts-<run>-<app>.json (outFile('facts.json')).
// No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const TERMS = 'License terms I30C.';
const CC3 = 'https://creativecommons.org/licenses/by-nc-nd/3.0/';
const OTHER = 'https://example.org/license-i30c';
const DATA = 'Data are held by the authors I30C.';
const FUND = 'Funded by the Example Society I30C.';
const LANDING = {ojs: (id) => `/article/view/${id}`, omp: (id) => `/catalog/book/${id}`, ops: (id) => `/preprint/view/${id}`};
const isLocal = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(u) || /^(data|blob|about):/.test(u);

forEachApp(async (app) => {
    const facts = {app: app.name, run: RUN, line: app.line || 'main'};
    const fact = (k, v) => {
        facts[k] = v;
        fs.writeFileSync(outFile('facts.json'), JSON.stringify(facts, null, 1));
        console.log(`[${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 1200)}`);
    };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);

    // ------------------------------------------------------------------ browsers
    const M = await launch(app);
    const R = await launch(app);
    const U = await launch(app);
    const page = M.page;
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({at: Date.now(), type: d.type(), message: d.message().slice(0, 200)});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const net = [];
    let BLOCK = false;
    for (const [who, B] of [['anon', R], ['reader', U]]) {
        const bc = B.page.context();
        await bc.route('**/*', async (route) => {
            const req = route.request();
            const u = req.url();
            if (isLocal(u)) return route.continue();
            net.push({at: Date.now(), who, ev: 'routed', url: u, type: req.resourceType(), nav: req.isNavigationRequest(), blocked: BLOCK});
            if (BLOCK) return route.abort('internetdisconnected');
            if (req.isNavigationRequest()) {
                return route.fulfill({status: 200, contentType: 'text/html', body: `<html><head><title>stub</title></head><body><h1>Stub for ${u}</h1></body></html>`});
            }
            return route.continue();
        });
        bc.on('response', (r) => {
            const u = r.url();
            if (isLocal(u)) return;
            const from = r.request().redirectedFrom();
            net.push({at: Date.now(), who, ev: 'response', url: u, status: r.status(), location: r.headers().location || undefined, from: from ? from.url() : undefined, type: r.request().resourceType()});
        });
        bc.on('requestfailed', (q) => {
            const u = q.url();
            if (isLocal(u)) return;
            net.push({at: Date.now(), who, ev: 'failed', url: u, error: (q.failure() || {}).errorText, type: q.resourceType()});
        });
    }
    const since = (arr, t0) => arr.filter((e) => e.at >= t0).map(({at, ...x}) => x);

    // ------------------------------------------------------------------ reader side
    async function readLanding(p) {
        return p.evaluate(() => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const sel = '.item.dataAvailability, .item.fundingStatement, .item.copyright, .item.license';
            const blocks = [...document.querySelectorAll(sel)].map((e) => ({
                cls: e.className,
                headings: [...e.querySelectorAll('h2, h3')].map((h) => f(h.innerText)),
                text: f(e.innerText),
                html: e.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 1500),
                imgs: [...e.querySelectorAll('img')].map((i) => {
                    const b = i.getBoundingClientRect();
                    return {src: i.getAttribute('src'), currentSrc: i.currentSrc, alt: i.alt, complete: i.complete, naturalWidth: i.naturalWidth, box: [Math.round(b.width), Math.round(b.height)]};
                }),
                links: [...e.querySelectorAll('a')].map((a) => ({text: f(a.innerText), href: a.getAttribute('href'), abs: a.href, rel: a.rel || undefined, target: a.target || undefined})),
            }));
            const body = f(document.body.innerText);
            return {
                title: document.title,
                items: [...document.querySelectorAll('.item')].filter((e) => !e.parentElement.closest('.item')).map((e) => `${e.className}: ${f(e.innerText).slice(0, 80)}`),
                order: [...document.querySelectorAll(sel)].map((e) => e.className),
                blocks,
                pageImgs: [...document.images].map((i) => ({src: i.currentSrc || i.src, loaded: i.complete && i.naturalWidth > 0})),
                mentions: {DAS: body.includes('Data Availability Statement'), FS: body.includes('Funding Statement'), copyright: document.body.innerText.split('\n').map(f).filter((x) => x.includes('Copyright (c)')).slice(0, 4)},
            };
        });
    }
    async function visit(p, name, ctx, sid, {block = false} = {}) {
        BLOCK = block;
        const t0 = Date.now();
        const resp = await p.goto(cu(ctx, LANDING[app.name](sid))).catch((e) => ({err: flat(e.message, 200)}));
        await idle(p).catch(() => {});
        await sleep(1000);
        const s = await screen(p).catch((e) => ({url: p.url(), screenError: flat(e.message, 300)}));
        const L = await readLanding(p).catch((e) => ({err: flat(e.message, 300)}));
        L.status = resp && resp.status ? resp.status() : resp;
        L.thirdParty = since(net, t0);
        s.landing = L;
        record(name, s);
        await shot(p, name).catch(() => {});
        BLOCK = false;
        return L;
    }
    async function pressAndRead(p, locator, label) {
        const o = {label, count: await locator.count().catch(() => 0)};
        if (!o.count) return o;
        const before = p.url();
        const t0 = Date.now();
        const navs = [];
        const onNav = (r) => { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) navs.push(`${r.status()} ${r.url()}`); };
        p.on('response', onNav);
        const popup = p.context().waitForEvent('page', {timeout: 3000}).catch(() => null);
        await locator.first().click({timeout: 10_000}).catch((e) => { o.clickErr = flat(e.message, 200); });
        const pop = await popup;
        await p.waitForLoadState('load').catch(() => {});
        await sleep(1200);
        p.off('response', onNav);
        o.before = before;
        o.after = p.url();
        o.samePage = o.after === before;
        o.navigations = navs;
        o.popup = pop ? pop.url() : null;
        o.thirdParty = since(net, t0);
        if (pop) await pop.close().catch(() => {});
        return o;
    }

    // ------------------------------------------------------------------ manager side
    const wf = () => page.locator('[role="dialog"]:visible').first();
    async function waitSaved(scope) {
        const seen = new Set();
        const start = Date.now();
        while (Date.now() - start < 8000) {
            for (const x of await scope.locator('[role="status"], .pkpFormPage__status').allInnerTexts().catch(() => [])) if (x.trim()) seen.add(x.trim());
            if (seen.has('Saved')) break;
            await sleep(250);
        }
        return [...seen];
    }
    async function openLicenseTab(ctx) {
        await page.goto(cu(ctx, '/management/settings/distribution')).catch(() => {});
        await idle(page).catch(() => {});
        const btn = page.locator('#license-button');
        if (await btn.count()) await btn.click().catch(() => {});
        else await page.getByRole('tab', {name: 'License', exact: true}).first().click().catch(() => {});
        const anchor = page.getByRole('radio', {name: 'CC Attribution 4.0', exact: true});
        await anchor.waitFor({state: 'visible', timeout: T}).catch(() => {});
        await idle(page).catch(() => {});
        return page.locator('form').filter({has: anchor}).first();
    }
    async function termsEditor(form) {
        const ifr = form.locator('iframe[id$="_ifr"]').first();
        await ifr.waitFor({timeout: T}).catch(() => {});
        const id = (await ifr.getAttribute('id').catch(() => '') || '').replace(/_ifr$/, '');
        await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}).catch(() => {});
        return id;
    }
    async function readLicenseForm(form) {
        return form.evaluate((root) => [...root.querySelectorAll('input')].filter((i) => i.type === 'radio' ? i.checked : i.type === 'text' && i.offsetParent !== null)
            .map((i) => `${i.name}=${i.type === 'radio' ? (i.closest('label') ? i.closest('label').innerText.trim() : i.value) : JSON.stringify(i.value)}`)).catch((e) => [e.message]);
    }
    async function setLicense(ctx, name, {holder, custom, license, other, terms}) {
        const form = await openLicenseTab(ctx);
        const o = {};
        if (holder) await form.getByRole('radio', {name: holder, exact: true}).check().catch((e) => { o.holderErr = flat(e.message, 150); });
        if (custom !== undefined) await form.getByRole('textbox', {name: /Copyright statement/}).first().fill(custom).catch((e) => { o.customErr = flat(e.message, 150); });
        if (license) await form.getByRole('radio', {name: license, exact: true}).check().catch((e) => { o.licenseErr = flat(e.message, 150); });
        if (other !== undefined) {
            const opt = form.locator('label.pkpFormField--options__option', {hasText: 'Other license URL'});
            await opt.locator('input[type="radio"]').check().catch((e) => { o.otherErr = flat(e.message, 150); });
            await opt.locator('input[type="text"]').fill(other).catch((e) => { o.otherFillErr = flat(e.message, 150); });
        }
        if (terms !== undefined) {
            const id = await termsEditor(form);
            await page.evaluate(([i, v]) => { const ed = window.tinymce.get(i); ed.setContent(v); ed.fire('change'); }, [id, terms]).catch((e) => { o.termsErr = flat(e.message, 150); });
        }
        o.typed = await readLicenseForm(form);
        const t0 = Date.now();
        const resp = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click().catch((e) => { o.saveErr = flat(e.message, 150); });
        const r = await resp;
        o.status = r ? r.status() : 'no request';
        o.statuses = await waitSaved(form);
        o.fieldErrors = await form.locator('.pkpFieldError').allInnerTexts().catch(() => []);
        o.ms = Date.now() - t0;
        const s = await screen(page).catch(() => ({}));
        s.facts = o;
        record(name, s);
        await shot(page, name).catch(() => {});
        return o;
    }
    async function gotoWorkflow(ctx, sid) {
        await page.goto(cu(ctx, `/dashboard/editorial?workflowSubmissionId=${sid}`)).catch(() => {});
        await idle(page).catch(() => {});
        await wf().waitFor({timeout: T}).catch(() => {});
        await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15000}).catch(() => {});
        await idle(page).catch(() => {});
    }
    async function openEntry(name) {
        const d = wf();
        const entry = d.getByRole('link', {name, exact: true}).first();
        if (!(await entry.isVisible().catch(() => false))) {
            const group = d.getByRole('link', {name: /^(Publication|Preprint)$/}).first();
            if (await group.count()) { await group.click().catch(() => {}); await idle(page).catch(() => {}); }
        }
        if (!(await entry.isVisible().catch(() => false))) return false;
        await entry.click();
        await d.getByRole('heading', {name: new RegExp(`^(Publication|Preprint): ${name}$`)}).first().waitFor({state: 'visible', timeout: T}).catch(() => {});
        await idle(page).catch(() => {});
        await sleep(800);
        return true;
    }
    function statementForm(label) {
        return wf().locator('form').filter({hasText: label}).filter({has: page.locator('iframe[id$="_ifr"]')}).last();
    }
    async function editorIn(form) {
        const ifr = form.locator('iframe[id$="_ifr"]').first();
        await ifr.waitFor({timeout: T}).catch(() => {});
        const id = (await ifr.getAttribute('id').catch(() => '') || '').replace(/_ifr$/, '');
        await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}).catch(() => {});
        return id;
    }
    const content = (id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent() : null), id).catch(() => null);
    async function typeStatement(label, text) {
        const form = statementForm(label);
        const id = await editorIn(form);
        await page.frameLocator(`#${id}_ifr`).locator('body').click({timeout: 5000}).catch(() => {});
        await page.keyboard.type(text);
        await sleep(400);
        return {id, typed: await content(id), form};
    }
    async function saveStatement(form) {
        const t0 = Date.now();
        const resp = page.waitForResponse((r) => /\/api\/v1\/.*\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
        const r = await resp;
        return {status: r ? r.status() : 'no request', statuses: await waitSaved(form), ms: Date.now() - t0,
            notices: await page.locator('.app__notifications .pkpNotification').allInnerTexts().catch(() => [])};
    }
    async function snapM(name, extra) {
        const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300)}));
        if (extra) s.facts = extra;
        record(name, s);
        await shot(page, name).catch(() => {});
    }

    // ------------------------------------------------------------------ drive
    const t = tag('u40i30c');
    await app.api.createContext({tag: t, metadata: {dataAvailability: 'enable', fundingStatement: 'enable'}, users: [
        {username: `${t}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
        {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
        {username: `${t}rd`, roles: ['reader'], givenName: 'Rhea', familyName: 'Reader'}]});
    const ctx = t;
    fact('context', ctx);
    const seed = async (k) => {
        const S = await app.api.createSubmission({tag: `${t}${k.toLowerCase()}`, context: ctx, submitter: `${t}au`, title: `I30C item ${k} ${t}`, published: true});
        return {sid: S.submissionId, pub: S.publicationId};
    };
    const items = {};
    const out = {};
    await signIn(page, `${t}mg`, {contextPath: ctx});

    // 00 sweep: the License tab left with a changed, unsaved radio
    {
        const form = await openLicenseTab(ctx);
        const o = {before: await readLicenseForm(form)};
        await snapM('00-license-tab-landed');
        await loc(page, 'Distribution > License: "CC Attribution 4.0" radio', form.getByRole('radio', {name: 'CC Attribution 4.0', exact: true}));
        await loc(page, 'Distribution > License: "Other license URL" option', form.locator('label.pkpFormField--options__option', {hasText: 'Other license URL'}));
        await form.getByRole('radio', {name: 'CC Attribution-NoDerivatives 4.0', exact: true}).check().catch((e) => { o.checkErr = flat(e.message, 150); });
        o.changed = await readLicenseForm(form);
        const t0 = Date.now();
        const tabs = await page.getByRole('tab').allInnerTexts().catch(() => []);
        o.tabs = tabs.map((x) => flat(x, 40));
        const other = page.getByRole('tab').filter({hasNotText: /^\s*License\s*$/}).first();
        o.leftBy = flat(await other.innerText().catch(() => null), 40);
        await other.click().catch((e) => { o.tabErr = flat(e.message, 150); });
        await sleep(1500);
        o.dialogs = since(dialogs, t0);
        o.visibleDialogs = (await page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 200));
        await snapM('00b-license-tab-left-unsaved', o);
        await page.getByRole('tab', {name: 'License', exact: true}).first().click().catch(() => {});
        await sleep(800);
        o.backOnTab = await readLicenseForm(form);
        const t1 = Date.now();
        await page.goto(cu(ctx, '/management/settings/website')).catch(() => {});
        await idle(page).catch(() => {});
        o.dialogsOnLeave = since(dialogs, t1);
        const form2 = await openLicenseTab(ctx);
        o.afterReload = await readLicenseForm(form2);
        await snapM('00c-license-tab-reopened', o);
        out.sweep00 = o;
    }

    out.sA = await setLicense(ctx, '01-settings-A', {holder: 'Author', license: 'CC Attribution 4.0', terms: `<p>${TERMS}</p>`});
    items.A = await seed('A');
    out.sB = await setLicense(ctx, '02-settings-B', {holder: 'Author', other: CC3});
    items.B = await seed('B');
    out.sC = await setLicense(ctx, '03-settings-C', {holder: 'Author', other: OTHER});
    items.C = await seed('C');
    out.sF = await setLicense(ctx, '04-settings-F', {holder: 'Custom copyright statement', custom: '', license: 'CC Attribution 4.0'});
    items.F = await seed('F');
    out.sD = await setLicense(ctx, '05-settings-D', {holder: 'Custom copyright statement', custom: '', other: OTHER});
    items.D = await seed('D');
    out.sE = await setLicense(ctx, '06-settings-E', {holder: 'Author', other: ''});
    items.E = await seed('E');
    fact('items', items);
    fact('settings', {A: out.sA, B: out.sB, C: out.sC, F: out.sF, D: out.sD, E: out.sE});
    const ids = Object.values(items).map((x) => x.pub).join(',');
    try {
        fact('db publications', sql(app, `select publication_id, copyright_year, license_url from publications where publication_id in (${ids}) order by 1`));
    } catch (e) {
        try {
            fact('db publications', sql(app, `select publication_id, setting_name, locale, left(setting_value, 80) from publication_settings where publication_id in (${ids}) and setting_name in ('licenseUrl', 'copyrightHolder', 'copyrightYear') order by 1, 2`));
        } catch (e2) { fact('db publications', flat(e2.message, 300)); }
    }
    try {
        fact('db holders', sql(app, `select publication_id, setting_name, locale, left(setting_value, 80) from publication_settings where publication_id in (${ids}) and setting_name in ('licenseUrl', 'copyrightHolder', 'copyrightYear') order by 1, 2`));
    } catch (e) { fact('db holders', flat(e.message, 300)); }

    // reader, signed out
    const rp = R.page;
    const L = {};
    L.A = await visit(rp, '10-A-cc4-terms', ctx, items.A.sid);
    await loc(rp, 'Landing: License block', rp.locator('.item.copyright, .item.license'));
    await loc(rp, 'Landing: Creative Commons badge image', rp.locator('.item.copyright img, .item.license img'));
    L.Ablocked = await visit(rp, '11-A-cc4-outside-hosts-refused', ctx, items.A.sid, {block: true});
    L.B = await visit(rp, '12-B-cc3', ctx, items.B.sid);
    L.C = await visit(rp, '13-C-other-url-holder', ctx, items.C.sid);
    L.D = await visit(rp, '14-D-other-url-no-holder', ctx, items.D.sid);
    L.E = await visit(rp, '15-E-terms-no-license', ctx, items.E.sid);
    L.F = await visit(rp, '16-F-cc4-no-holder', ctx, items.F.sid);
    fact('landing first reads', L);
    // presses (outward targets stubbed)
    const P = {};
    await visit(rp, '17-A-before-badge-press', ctx, items.A.sid);
    P.badge = await pressAndRead(rp, rp.locator('.item.copyright a, .item.license a').filter({has: rp.locator('img')}), 'A badge link');
    await visit(rp, '18-C-before-link-press', ctx, items.C.sid);
    P.other = await pressAndRead(rp, rp.locator('.item.copyright a, .item.license a'), 'C license link');
    await visit(rp, '19-E-before-link-press', ctx, items.E.sid);
    P.eLink = await pressAndRead(rp, rp.locator('.item.copyright a, .item.license a').filter({hasText: /^\s*License\s*$/}), 'E "License" link (OMP5)');
    record('19b-E-after-link-press', await screen(rp).catch(() => ({})));
    fact('presses', P);

    // statements on A
    const S = {};
    await gotoWorkflow(ctx, items.A.sid);
    S.dataOpened = await openEntry('Data');
    await snapM('20-A-data-page');
    if (S.dataOpened) {
        const d = await typeStatement('Data Availability Statement', DATA);
        S.dataTyped = d.typed;
        S.dataSave = await saveStatement(d.form);
        S.dataSamePage = await content(d.id);
        await snapM('21-A-data-saved', S);
        await page.reload().catch(() => {});
        await idle(page).catch(() => {});
        await wf().waitFor({timeout: T}).catch(() => {});
        if (!(await statementForm('Data Availability Statement').count())) { await gotoWorkflow(ctx, items.A.sid); await openEntry('Data'); }
        S.dataAfterReload = await content(await editorIn(statementForm('Data Availability Statement')));
        await snapM('22-A-data-reloaded', {dataAfterReload: S.dataAfterReload});
    }
    L.Adata = await visit(rp, '23-A-data-only', ctx, items.A.sid);
    await gotoWorkflow(ctx, items.A.sid);
    S.fundOpened = await openEntry('Funding');
    await snapM('24-A-funding-page');
    if (S.fundOpened) {
        const f1 = await typeStatement('Funding Statement', 'Unsaved funding I30C.');
        S.fundUnsavedTyped = f1.typed;
        const t0 = Date.now();
        await wf().getByRole('link', {name: 'Title & Abstract', exact: true}).last().click().catch((e) => { S.leaveErr = flat(e.message, 150); });
        await sleep(2000);
        await idle(page).catch(() => {});
        S.leaveDialogs = since(dialogs, t0);
        S.leaveVisibleDialogs = (await page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 160));
        S.leaveHeading = flat(await wf().getByRole('heading', {name: /^(Publication|Preprint): /}).first().innerText().catch(() => null), 80);
        await snapM('25-A-funding-left-unsaved', S);
        await openEntry('Funding');
        S.fundBack = await content(await editorIn(statementForm('Funding Statement')));
        await snapM('26-A-funding-back', {fundBack: S.fundBack});
        const f2 = await typeStatement('Funding Statement', FUND);
        if (S.fundBack && S.fundBack.includes('Unsaved')) {
            await page.evaluate(([i, v]) => { const ed = window.tinymce.get(i); ed.setContent(v); ed.fire('change'); }, [f2.id, `<p>${FUND}</p>`]).catch(() => {});
        }
        S.fundTyped = await content(f2.id);
        S.fundSave = await saveStatement(f2.form);
        await snapM('27-A-funding-saved', {fundSave: S.fundSave, fundTyped: S.fundTyped});
    }
    fact('statements', S);
    L.Aboth = await visit(rp, '28-A-both-statements', ctx, items.A.sid);

    // terms emptied
    out.sNoTerms = await setLicense(ctx, '30-settings-terms-emptied', {terms: ''});
    L.A2 = await visit(rp, '31-A-no-terms', ctx, items.A.sid);
    L.C2 = await visit(rp, '32-C-no-terms', ctx, items.C.sid);
    L.E2 = await visit(rp, '33-E-no-license-no-terms', ctx, items.E.sid);

    // signed-in reader
    await signIn(U.page, `${t}rd`, {contextPath: ctx});
    L.uA = await visit(U.page, '40-A-signed-in-reader', ctx, items.A.sid);
    L.uE = await visit(U.page, '41-E-signed-in-reader', ctx, items.E.sid);

    // the ORCID about page, signed out
    {
        const t0 = Date.now();
        const r = await rp.goto(cu(ctx, '/orcid/about')).catch((e) => ({err: flat(e.message, 200)}));
        await idle(rp).catch(() => {});
        await sleep(1000);
        const s = await screen(rp).catch(() => ({}));
        s.facts = {status: r && r.status ? r.status() : r, imgs: await rp.evaluate(() => [...document.images].map((i) => ({src: i.getAttribute('src'), loaded: i.complete && i.naturalWidth > 0}))).catch(() => []), thirdParty: since(net, t0)};
        record('50-orcid-about', s);
        await shot(rp, '50-orcid-about').catch(() => {});
        fact('orcid about', s.facts);
    }
    fact('landing', L);
    fact('settings2', {noTerms: out.sNoTerms, sweep00: out.sweep00});
    fact('allThirdParty', net.map(({at, ...x}) => x));
    if (RUN === 'r1') note('I30C (ccI30C): reader landing License block read by `.item.copyright, .item.license` (OMP has both, OJS/OPS one `.item.copyright`); the CC badge is the only <img> in it, `src` protocol-relative `//i.creativecommons.org/…`; the kit run record lists outside-host requests only when they fail (console error), so i30c.js logs them with its own context listeners and stubs outward navigations with a route.');
});
