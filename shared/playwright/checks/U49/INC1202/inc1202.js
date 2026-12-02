// U49 incidentals row INC1202 (housekeeping 2026-12-02, .reports/hk1202/brief-u49.md): the reader page of a published
// item while its new version is an unpublished draft. Spec docs/specs/U49-publish-schedule-and-versions.md Rule 11
// (the date-line sentence: "the unpublished draft's creation day appears as the public 'Published' date"), register
// A6 and f-a6 ("the day the page is read"), scenario 4 ("The reader page", "{today}").
// The code: ojs ArticleHandler::view() / omp CatalogBookHandler::book() / ops PreprintHandler::view() pick
// $firstPublication as the earliest datePublished over ALL versions; the draft's datePublished is null, so it wins;
// article_details.tpl / monograph_full.tpl / preprint_details.tpl print
// {translate key="submission.updatedOn" datePublished=$firstPublication->getData('datePublished')|date_format ...},
// and PKPTemplateManager::smartyDateFormat() is `new Carbon($string)`, i.e. now for null.
// The axis: the draft's creation day against the day the page is read. The clock cannot move, so on the scratch rows:
//   A: published 2025-03-15 (OJS: in the published 2025 issue); "Create New Version" by the screens; the draft's
//      created_at and last_modified (its creation day; it has no date_published) moved to 2025-06-01 (psql, scratch
//      row), the page read signed out and as the scratch Reader; then the column the template prints, the draft's
//      date_published, set to 2025-01-10 (earlier than the real date) and 2025-06-10 (later), read each, restored null.
//   B: the same seed; "Create New Version" left as made today (the control, same day); scenario 4's title edit
//      (" (unsaved)" typed and the page left by the side menu, then " (revised)" saved; read at once and after a
//      reload); the reader page signed out and as the Reader; then the draft published by the screens and read again.
// Also on every reader read: the citation/DC date meta tags, the "Versions" list; the draft's own version address
// signed out. Those are PART=dates. PART=typed: on A's draft (made today when run alone), the draft's own date box
// (OJS "Publication Settings", OMP "Catalog Entry", OPS "Preprint entry") typed 2025-01-10 and saved, then 2025-06-10,
// then emptied, the reader page read signed out after each. Default PART=dates,typed. Seeds its own scratch context per run (throwaway users {t}mg manager, {t}rd reader, {t}au author).
// Nothing is read from another script. Run twice (each seeds afresh):
//   PROBE_FEATURE=U49 PROBE_AGENT=ccinc1202 PROBE_RUN=r1 bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U49/INC1202/inc1202.js
//   PROBE_FEATURE=U49 PROBE_AGENT=ccinc1202 PROBE_RUN=r2 bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U49/INC1202/inc1202.js
// (ONLY=ojs narrows; PROBE_NOTES_FEATURE=U49 in front sends note() to .reports/U49/screen-notes.md.)
// Outputs .reports/U49/ccinc1202/: facts inc-facts-<run>-<app>.json, snapshots inc-<step>-<run>-<app>.json.
// No assertions: the script records.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql: kitSql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const PARTS = (process.env.PART || 'dates,typed').split(',');
const on = (p) => PARTS.includes(p);
const T = 30_000;
const REAL = '2025-03-15';
const CREATED = '2025-06-01 10:00:00';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const PUBLISH_RE = /^(Schedule For Publication|Publish|Post)$/;
const UNPUB_RE = /^(Unpublish|Unpost|Unschedule)$/;
const WINDOW_RE = /Are you sure you want to|requirements must be met|requirements have been met/;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const T0 = Date.now();
    const log = (...a) => console.log(`[inc1202 ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(`inc-facts-${RUN}`, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 3000)); };
    const sql = (q) => { try { return kitSql(app, q); } catch (e) { return `SQL ERROR ${flat(e.stderr || e.message, 300)}`; } };
    const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');

    // ------------------------------------------------------------------ seed
    const t = tag('u49i1202');
    const U = (k) => `${t}${k}`;
    const users = [
        {username: U('mg'), roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
        {username: U('au'), roles: ['author'], givenName: 'Ada', familyName: 'Author'},
        {username: U('rd'), roles: ['reader'], givenName: 'Rosa', familyName: 'Reader'},
    ];
    const issues = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-03-01'}]} : {};
    const c = await app.api.createContext({tag: t, users, ...issues,
        context: {acronym: 'IN', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}});
    const S = {t, path: c.path || t};
    const cu = (p = '') => app.url(`/index.php/${S.path}${p}`);
    const READER = isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view';
    const sub = async (k) => {
        const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: U('au'), title: `INC ${k} ${t}`,
            published: true, datePublished: REAL, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})});
        S[k] = {id: r.submissionId, pub: r.publicationId};
    };
    await sub('A');
    await sub('B');
    const dbPubs = (sid) => sql(`select publication_id, status, version_stage, version_major, version_minor, coalesce(date_published::text,'null'), created_at, last_modified from publications where submission_id=${sid} order by publication_id`).split('\n').filter(Boolean);
    fact('seed', {...S, A_db: dbPubs(S.A.id), B_db: dbPubs(S.B.id), serverToday: sql(`select current_date`)});
    note(`ccinc1202 [${app.name}] ${RUN}: scratch context ${S.path}; A and B published ${REAL}; users ${t}{mg,au,rd}`);

    // ------------------------------------------------------------------ reader reads
    async function readDates(page) {
        return page.evaluate(() => {
            const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
            const block = document.querySelector('.item.date_published, .item.published');
            const main = block && [...block.querySelectorAll('.sub_item')].find((s) => !s.classList.contains('versions'));
            const versions = block ? block.querySelectorAll('.sub_item.versions li') : document.querySelectorAll('.sub_item.versions li');
            const body = document.body ? document.body.innerText : '';
            const h1 = document.querySelector('h1.page_title, h1.title, h1');
            return {
                title: document.title,
                h1: txt(h1),
                label: txt(main && main.querySelector('.label')),
                line: txt(main && main.querySelector('.value')),
                versions: [...versions].map((li) => txt(li)),
                versionLinks: [...document.querySelectorAll('a[href*="/version/"]')].map((a) => ({text: txt(a), href: a.getAttribute('href')})),
                updatedOnAnywhere: (body.match(/[^\n]*Updated on[^\n]*/g) || []).map((s) => s.trim()),
                dateMeta: [...document.querySelectorAll('meta[name]')].filter((m) => /date/i.test(m.getAttribute('name'))).map((m) => `${m.getAttribute('name')}=${m.getAttribute('content')}`),
                howToCite: txt(document.querySelector('.item.citation .csl-entry, #citationOutput')),
                notFound: /404 Not Found/.test(body),
            };
        }).catch((e) => ({error: String(e.message).slice(0, 200)}));
    }
    async function visit(label, sid, {as = null, address = null} = {}) {
        const b = await launch(app);
        try {
            if (as) await signIn(b.page, as, {contextPath: S.path});
            const url = address || cu(`/${READER}/${sid}`);
            const resp = await b.page.goto(url).catch(() => null);
            await idle(b.page).catch(() => {});
            const s = await screen(b.page);
            const out = {who: as || 'signed out', url: strip(url), status: resp ? resp.status() : null, ...(await readDates(b.page))};
            s.facts = out;
            record(`inc-read-${label}-${RUN}`, s);
            if (/before|A-created|B-created|A-dp/.test(label)) await shot(b.page, `inc-read-${label}-${RUN}`).catch(() => {});
            fact(`read-${label}`, out);
            return out;
        } finally {
            await b.close();
        }
    }

    // ------------------------------------------------------------------ manager page helpers
    const {page, close} = await launch(app);
    const jsDialogs = [];
    page.on('dialog', async (d) => {
        jsDialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const net = [];
    page.on('response', (r) => {
        const u = r.url();
        if (!/\/api\/v1\/|\$\$\$call\$\$\$/.test(u)) return;
        net.push({at: Date.now(), m: r.request().method(), override: r.request().headers()['x-http-method-override'] || null, s: r.status(), u: strip(u).replace(/^.*\/api\/v1/, 'api').slice(0, 160)});
    });
    const netSince = (t0) => net.filter((x) => x.at >= t0 && x.m !== 'GET').map(({at, ...x}) => x);
    const dialogsSince = (t0) => jsDialogs.filter((d) => d.at >= t0).map(({at, ...d}) => d);
    async function snap(name, extra, {png = false} = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        if (extra) s.facts = extra;
        record(`inc-${name}-${RUN}`, s);
        if (png) await shot(page, `inc-${name}-${RUN}`).catch(() => {});
        return s;
    }
    const step = async (name, fn) => {
        const out = {};
        try { await fn(out); } catch (e) { out.FAILED = flat(e.stack || e.message, 700); log('step FAILED', name, out.FAILED); await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {}); }
        fact(name, out);
        return out;
    };
    const controls = () => page.locator('[data-cy="workflow-controls-right"]');
    const wfUrl = (id, key) => cu(`/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    async function openWf(id, key) {
        await page.goto(wfUrl(id, key)).catch(() => {});
        await idle(page).catch(() => {});
        await page.locator('[data-cy="workflow-controls-left"], [role="dialog"]').first().waitFor({timeout: 15000}).catch(() => {});
        await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15000}).catch(() => {});
        await idle(page); await sleep(900);
    }
    const readout = async () => ({
        left: flat(await page.locator('[data-cy="workflow-controls-left"]').innerText({timeout: 3000}).catch(() => null), 200),
        right: (await controls().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)),
        menu: (await page.getByRole('treeitem').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter((x) => /Version|Original|Manuscript/.test(x)),
    });
    const windowLoc = () => page.getByRole('dialog').filter({hasText: WINDOW_RE}).last();
    const panelLoc = () => page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'});

    async function createVersion(k, o) {
        await openWf(S[k].id, `publication_${S[k].pub}_titleAbstract`);
        o.before = await readout();
        const link = page.getByRole('link', {name: 'Create New Version', exact: true}).first();
        await link.waitFor({timeout: T}); await sleep(800);
        await link.click();
        const d = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
        await d.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
        await idle(page); await sleep(1000);
        o.arrived = await d.locator('select').evaluateAll((els) => els.map((s) => ({name: s.name, chosen: s.selectedOptions[0]?.innerText.trim() || null})));
        o.dialogText = flat(await d.innerText(), 700);
        await snap(`${k}-01-dialog`, {arrived: o.arrived});
        const t0 = Date.now();
        const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
        await d.getByRole('button', {name: 'Confirm', exact: true}).click();
        const resp = await r;
        let body = null; if (resp) { try { body = await resp.json(); } catch { /* none */ } }
        o.post = resp ? resp.status() : null;
        o.created = body ? {id: body.id, status: body.status, versionStage: body.versionStage, versionMajor: body.versionMajor, versionMinor: body.versionMinor, datePublished: body.datePublished, createdAt: body.createdAt} : null;
        await d.waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page); await sleep(1500);
        const s = await snap(`${k}-02-created`, null, {png: true});
        o.notices = s.notices;
        o.after = await readout();
        o.calls = netSince(t0);
        o.dialogs = dialogsSince(t0);
        S[k].draft = body && body.id;
        o.db = dbPubs(S[k].id);
    }

    // ------------------------------------------------------------------ 1. control reads before any draft
    if (on('dates')) {
        await visit('A-before', S.A.id);
        await visit('B-before', S.B.id);
    }

    // ------------------------------------------------------------------ 2. "Create New Version" on A and B (manager)
    await signIn(page, U('mg'), {contextPath: S.path});
    await idle(page);
    await step('createA', (o) => createVersion('A', o));
    if (on('dates')) await step('createB', (o) => createVersion('B', o));

    // ------------------------------------------------------------------ 3. same-day reads (the draft made today)
    if (on('dates')) {
    await visit('A-created-today', S.A.id);
    await visit('B-created-today', S.B.id);
    if (S.A.draft) await visit('A-draft-address', S.A.id, {address: cu(`/${READER}/${S.A.id}/version/${S.A.draft}`)});

    // ------------------------------------------------------------------ 4. A's draft made in the past (created_at, last_modified)
    if (S.A.draft) {
        fact('A-backdate', {update: sql(`update publications set created_at='${CREATED}', last_modified='${CREATED}' where publication_id=${S.A.draft} returning publication_id, created_at, last_modified`), db: dbPubs(S.A.id)});
        await visit('A-created-past-signedout', S.A.id);
        await visit('A-created-past-reader', S.A.id, {as: U('rd')});
        // the column the template prints: the draft's date_published, both sides of the real date, then restored
        fact('A-dp-early', {update: sql(`update publications set date_published='2025-01-10' where publication_id=${S.A.draft} returning date_published`)});
        await visit('A-dp-early', S.A.id);
        fact('A-dp-late', {update: sql(`update publications set date_published='2025-06-10' where publication_id=${S.A.draft} returning date_published`)});
        await visit('A-dp-late', S.A.id);
        fact('A-dp-null', {update: sql(`update publications set date_published=null where publication_id=${S.A.draft} returning coalesce(date_published::text,'null')`), db: dbPubs(S.A.id)});
        await visit('A-dp-restored', S.A.id);
        // the manager's own view of the draft after the backdate (what the workflow shows of it)
        await step('A-draft-workflow', async (o) => {
            await openWf(S.A.id, `publication_${S.A.draft}_titleAbstract`);
            o.readout = await readout();
            await snap('A-03-draft-workflow', o.readout);
        });
    }

    // ------------------------------------------------------------------ 5. scenario 4: B's draft title, unsaved leave, then saved
    if (S.B.draft) {
        const id = 'titleAbstract-title-control-en';
        const typeEnd = async (text) => {
            await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
            const {waitForEditorReady} = require('../../../support/richtext.js');
            await waitForEditorReady(page, id);
            await page.frameLocator(`#${id}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.type(text);
        };
        const titleNow = async () => flat(await page.frameLocator(`#${id}_ifr`).locator('body').innerText().catch(() => null), 200);
        await step('B-title-unsaved-leave', async (o) => {
            await openWf(S.B.id, `publication_${S.B.draft}_titleAbstract`);
            o.readout = await readout();
            o.titleBefore = await titleNow();
            await typeEnd(' (unsaved)');
            o.typed = await titleNow();
            const t0 = Date.now();
            const other = page.getByRole('link', {name: isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : 'Preprint entry', exact: true}).last();
            await other.click();
            await idle(page); await sleep(1500);
            o.leftTo = await snap('B-04-left-unsaved');
            o.leftTo = {url: strip(o.leftTo.url), notices: o.leftTo.notices};
            o.dialogs = dialogsSince(t0);
            o.calls = netSince(t0);
            await page.getByRole('link', {name: 'Title & Abstract', exact: true}).last().click();
            await idle(page); await sleep(1500);
            await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
            await sleep(800);
            o.titleOnReturn = await titleNow();
            await snap('B-05-returned', {titleOnReturn: o.titleOnReturn});
        });
        await step('B-title-saved', async (o) => {
            await openWf(S.B.id, `publication_${S.B.draft}_titleAbstract`);
            o.titleBefore = await titleNow();
            await typeEnd(' (revised)');
            const t0 = Date.now();
            const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            const form = page.locator('form').filter({has: page.locator(`#${id}_ifr`)}).last();
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await saved;
            o.save = r ? r.status() : null;
            await idle(page); await sleep(1200);
            const s = await snap('B-06-saved', null);
            o.notices = s.notices;
            o.titleAtOnce = await titleNow();
            o.calls = netSince(t0);
            await page.reload(); await idle(page);
            await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T}).catch(() => {});
            await sleep(1200);
            o.titleAfterReload = await titleNow();
            await snap('B-07-saved-reload', {titleAfterReload: o.titleAfterReload});
            o.db = sql(`select setting_value from publication_settings where publication_id in (${S.B.pub}, ${S.B.draft}) and setting_name='title' and locale='en' order by publication_id`);
        });
        await visit('B-revised-signedout', S.B.id);
        await visit('B-revised-reader', S.B.id, {as: U('rd')});

        // ---------------------------------------------------------------- 6. B's draft published by the screens
        await step('B-publish-draft', async (o) => {
            await openWf(S.B.id, `publication_${S.B.draft}_titleAbstract`);
            o.before = await readout();
            const header = controls().getByRole('button', {name: PUBLISH_RE}).first();
            await header.waitFor({state: 'visible', timeout: T});
            o.button = flat(await header.innerText(), 60);
            const resp = page.waitForResponse((x) => /\/publish$/.test(new URL(x.url()).pathname) && x.request().method() !== 'GET', {timeout: 60_000}).catch(() => null);
            await header.click();
            await panelLoc().or(windowLoc()).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1200);
            o.windows = [];
            if (await panelLoc().count()) {
                const p = panelLoc().last();
                o.windows.push(flat(await p.innerText(), 600));
                await snap('B-08-panel', null);
                await p.getByRole('button', {name: 'Confirm', exact: true}).click();
                await windowLoc().waitFor({timeout: 20000}).catch(() => {});
                await idle(page); await sleep(1000);
            }
            const w = windowLoc();
            o.windows.push(flat(await w.innerText().catch(() => null), 600));
            await snap('B-09-window', null);
            await w.getByRole('button', {name: PUBLISH_RE}).last().click();
            const rr = await resp;
            o.publish = rr ? rr.status() : null;
            await controls().getByRole('button', {name: UNPUB_RE}).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1000);
            o.after = await readout();
            await snap('B-10-published', o.after);
            o.db = dbPubs(S.B.id);
        });
        await visit('B-draft-published', S.B.id);
    }
    } // on('dates')

    // ------------------------------------------------------------------ 7. PART=typed: a date typed in the draft's own box
    // The draft's "Publication Date" (OJS Publication Settings) / "Date Published" (OMP Catalog Entry) / "Date Posted"
    // (OPS Preprint entry), typed and saved by the screens: earlier than the real date, then later; read signed out.
    if (on('typed') && S.A.draft) {
        const KEY = isOJS ? 'issue' : isOMP ? 'catalogEntry' : 'preprintEntry';
        for (const [label, date] of [['early', '2025-01-10'], ['late', '2025-06-10'], ['cleared', '']]) {
            await step(`A-typed-${label}`, async (o) => {
                await openWf(S.A.id, `publication_${S.A.draft}_${KEY}`);
                const box = page.locator('input[name="datePublished"]').last();
                await box.waitFor({state: 'visible', timeout: T});
                await sleep(800);
                const form = page.locator('form').filter({has: box}).last();
                o.label = flat(await form.locator(`label[for="${await box.getAttribute('id')}"]`).first().innerText().catch(() => null), 80);
                o.before = await box.inputValue();
                await box.fill(date);
                const t0 = Date.now();
                const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                await form.getByRole('button', {name: 'Save', exact: true}).click();
                const r = await saved;
                o.save = r ? r.status() : null;
                let body = null; if (r) { try { body = await r.json(); } catch { /* none */ } }
                o.stored = body ? (body.datePublished !== undefined ? body.datePublished : flat(JSON.stringify(body), 300)) : null;
                await idle(page); await sleep(1000);
                const s = await snap(`A-11-typed-${label}`, null);
                o.notices = s.notices;
                o.readout = await readout();
                o.calls = netSince(t0);
                o.db = dbPubs(S.A.id);
            });
            await visit(`A-typed-${label}`, S.A.id);
        }
    }

    await loc(page, 'Create New Version (side menu)', page.getByRole('link', {name: 'Create New Version', exact: true})).catch(() => {});
    await signOut(page).catch(() => {});
    await close();
});
