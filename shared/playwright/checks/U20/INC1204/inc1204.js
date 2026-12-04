// U20 incidentals row INC1204 (housekeeping 2026-12-04, .reports/U20/brief-cc-INC1204.md): which version's date the
// bibliographic date tags carry once an item's second version is published. Spec
// docs/specs/U20-search-engine-metadata-and-analytics.md, Rule 12 (all of it) and the date rows of Fields
// ("citation_date", "citation_online_date", "citation_publication_date", "DC.Date.created", and the other DC.Date.*
// rows); footnotes h, i, q14, q27. The sighting: .reports/U49/cc-INC1202.md block INC1202-5.
//
// The axis: the first publication's date against the current version's. Per app, one scratch context per run
// (tag prefix u20i4; users {t}mg manager, {t}au author, {t}rd reader), every read signed out unless named:
//   A  published 2025-03-15 by the seed (OJS in Vol. 1 No. 1 (2025), published 2025-03-01; OJS/OPS galleys "PDF" and
//      "HTML"; OMP formats "PDF", "HTML" (+ figure.png), "Notes" (notes.md), "Sold PDF" (Direct Sales, 25),
//      "Chapter PDF" given to chapter 1 "Chapter One Tides" (own page, no date), chapter 2 "Chapter Two Shores"
//      (own page, its own date 2025-04-01; chapter dates on)).
//      Reads: v1 only; "Create New Version" by the screens, the draft's title typed " v2" and saved, the Title &
//      Abstract page left unsaved once (" unsaved" typed, side menu pressed); reads with the draft unpublished;
//      the draft published by the screens; reads signed out and as the Reader, v1's own version page; then the
//      published v2's title edited (" edited") and saved, read again (Rule 12 "follow a change at the next load").
//   B  (OJS) published 2026-01-15 in Vol. 1 No. 2 (2026), published 2026-01-10: the issue-year condition's other end;
//      a second version made and published by the screens the same way, read before and after.
//   plugins  (OJS, OMP) "Dublin Core Indexing Plugin" unticked, A read, ticked; "Google Scholar Indexing Plugin"
//      unticked, A read, ticked (OPS: the grid read for a Dublin Core row; GS unticked and ticked too).
//   files (OMP)  every address A's book and chapter pages name in "citation_pdf_url" / "citation_fulltext_html_url",
//      followed by a crawler client (Googlebot UA, signed out) and typed into the visitor's browser; the Direct Sales
//      file's own link on the book page pressed; then "HTML Monograph File" unticked, the HTML address typed again, ticked.
// PART= narrows (default all): dates,plugins,files. Nothing is read from another script. Run twice, each seeds afresh:
//   PROBE_NOTES_FEATURE=U20 PROBE_FEATURE=U20 PROBE_AGENT=ccI1204 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U20/INC1204/inc1204.js
//   (the same for omp and ops, then PROBE_RUN=r2; each app is its own process; run detached, a run passes 600 s)
// Outputs .reports/U20/ccI1204/: facts i4-facts-<run>-<app>.json, snapshots i4-<nn>-<step>-<run>-<app>.json.
// No assertions: the script records.
const fs = require('fs');
const {request: pwRequest} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql: kitSql, serverLog} = require('../../../probe');
const pluginsLib = require('../../issues/doaj-tool-stays-on-plugins-list-when-off/lib');

const RUN = process.env.PROBE_RUN || 'r1';
const PARTS = (process.env.PART || 'dates,plugins,files').split(',');
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const GS_UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const PUBLISH_RE = /^(Schedule For Publication|Publish|Post)$/;
const UNPUB_RE = /^(Unpublish|Unpost|Unschedule)$/;
const WINDOW_RE = /Are you sure you want to|requirements must be met|requirements have been met/;

/** The head's tags the two plugins and the version rules write, in source order. */
function headTags(html) {
    const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
    const out = [];
    for (const m of head.matchAll(/<(meta|link)\b[^>]*>/gi)) {
        const raw = m[0];
        const attr = (n) => { const x = raw.match(new RegExp(`\\s${n}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i')); return x ? (x[2] ?? x[3]) : null; };
        const name = attr('name'), rel = attr('rel');
        if (m[1].toLowerCase() === 'meta' && name && /^(citation_|gs_|DC\.|robots$)/i.test(name)) out.push({name, content: attr('content'), lang: attr('xml:lang')});
        if (m[1].toLowerCase() === 'link' && rel && /^(schema\.DC|canonical)$/i.test(rel)) out.push({name: `link:${rel}`, content: attr('href')});
    }
    return out;
}
const tagList = (tags) => tags.map((x) => `${x.name}${x.lang ? `[${x.lang}]` : ''}=${x.content}`);
const DATE_RE = /^(citation_(date|online_date|publication_date)|DC\.Date\.)/;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const T0 = Date.now();
    const log = (...a) => console.log(`[i4 ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(`i4-facts-${RUN}`, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 2500)); };
    const sql = (q) => { try { return kitSql(app, q); } catch (e) { return `SQL ERROR ${flat(e.stderr || e.message, 300)}`; } };
    const slog = serverLog(app);

    // ------------------------------------------------------------------ seed
    const t = tag('u20i4');
    const U = (k) => `${t}${k}`;
    const users = [
        {username: U('mg'), roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
        {username: U('au'), roles: ['author'], givenName: 'Ada', familyName: 'Author'},
        {username: U('rd'), roles: ['reader'], givenName: 'Rosa', familyName: 'Reader'},
    ];
    const I25 = {volume: 1, number: 1, year: 2025}, I26 = {volume: 1, number: 2, year: 2026};
    const issues = isOJS ? {issues: [{...I25, published: true, datePublished: '2025-03-01'}, {...I26, published: true, datePublished: '2026-01-10'}]} : {};
    const c = await app.api.createContext({tag: t, users, ...issues, context: {acronym: 'I4', name: `INC1204 ${app.name} ${t}`, contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}});
    const P = c.path || t;
    const cu = (p = '') => app.url(`/index.php/${P}${p}`);
    const READER = isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view';
    const S = {t, path: P, contextId: c.contextId};
    const base = {context: P, submitter: U('au'), abstract: '<p>Tides follow the moon.</p>', published: true};
    let specA;
    if (isOMP) {
        specA = {...base, tag: `${t}a`, title: `Tide Tables ${t}`, datePublished: '2025-03-15', enableChapterPublicationDates: true,
            mediaFiles: [{file: 'figure.png'}],
            publicationFormats: [
                {name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'},
                {name: 'HTML', file: 'article.html', genre: 'Book Manuscript'},
                {name: 'Notes', file: 'notes.md'},
                {name: 'Sold PDF', file: 'article.pdf', genre: 'Book Manuscript', price: '25'},
                {name: 'Chapter PDF', file: 'article.pdf', genre: 'Chapter Manuscript'},
            ],
            chapters: [
                {title: 'Chapter One Tides', page: true, pages: '5-9', authors: [U('au')], files: ['publicationFormats.4']},
                {title: 'Chapter Two Shores', page: true, pages: '10-14', authors: [U('au')], datePublished: '2025-04-01'},
            ]};
    } else if (isOJS) {
        specA = {...base, tag: `${t}a`, title: `Tide Tables ${t}`, datePublished: '2025-03-15', issue: I25,
            galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}]};
    } else {
        specA = {...base, tag: `${t}a`, title: `Tide Tables ${t}`, datePublished: '2025-03-15',
            galleys: [{label: 'PDF', file: 'preprint.pdf'}, {label: 'HTML', file: 'preprint.html'}]};
    }
    const rA = await app.api.createSubmission(specA);
    S.A = {id: rA.submissionId, pub: rA.publicationId, formats: rA.publicationFormats || null, chapters: rA.chapters || null, galleys: rA.galleys || null};
    if (isOJS) {
        const rB = await app.api.createSubmission({...base, tag: `${t}b`, title: `Shore Notes ${t}`, datePublished: '2026-01-15', issue: I26, galleys: [{label: 'PDF', file: 'article.pdf'}]});
        S.B = {id: rB.submissionId, pub: rB.publicationId};
    }
    const dbPubs = (sid) => sql(`select publication_id, status, version_stage, version_major, version_minor, coalesce(date_published::text,'null'), last_modified from publications where submission_id=${sid} order by publication_id`).split('\n').filter(Boolean);
    const dbSub = (sid) => sql(`select submission_id, date_submitted, current_publication_id from submissions where submission_id=${sid}`);
    const dbChapters = (sid) => (isOMP ? sql(`select c.chapter_id, c.publication_id, coalesce((select setting_value from submission_chapter_settings s where s.chapter_id=c.chapter_id and setting_name='datePublished' limit 1),'none'), (select setting_value from submission_chapter_settings s where s.chapter_id=c.chapter_id and setting_name='title' limit 1) from submission_chapters c where c.publication_id in (select publication_id from publications where submission_id=${sid}) order by c.chapter_id`).split('\n').filter(Boolean) : null);
    const dbIssues = () => (isOJS ? sql(`select issue_id, volume, number, year, date_published from issues where journal_id=${S.contextId} order by issue_id`).split('\n') : null);
    fact('seed', {...S, A_db: dbPubs(S.A.id), A_sub: dbSub(S.A.id), A_ch: dbChapters(S.A.id), B_db: S.B ? dbPubs(S.B.id) : null, issues: dbIssues(), serverToday: sql('select current_date')});
    note(`ccI1204 [${app.name}] ${RUN}: scratch context ${P}; A published 2025-03-15${isOJS ? ', B 2026-01-15 in the 2026 issue' : ''}; users ${t}{mg,au,rd}`);

    // ------------------------------------------------------------------ the visitor's reads
    const V = await launch(app);
    const bad = [], pageErrors = [];
    const watch = (pg) => {
        pg.on('response', (r) => { if (r.status() >= 400) bad.push({at: Date.now(), status: r.status(), m: r.request().method(), url: strip(r.url()).slice(0, 200)}); });
        pg.on('pageerror', (e) => pageErrors.push({at: Date.now(), text: flat(e.message, 200), url: strip(pg.url())}));
    };
    watch(V.page);
    const since = (arr, t0) => arr.filter((e) => e.at >= t0).map(({at, ...x}) => x);
    let N = 0;
    const nm = (name) => `i4-${String(++N).padStart(2, '0')}-${name}-${RUN}`;
    async function snapOf(pg, name, extra, {png = false} = {}) {
        let s;
        try { s = await screen(pg); } catch (e) { s = {url: pg.url(), screenError: flat(e.message, 200)}; }
        if (extra) s.facts = extra;
        const n = nm(name);
        record(n, s);
        if (png) await shot(pg, n).catch(() => {});
        return {name: n, notices: s.notices};
    }
    /** Open an item address in the visitor's browser (or `pg`); the response's HTML is the page source. */
    async function source(name, url, {pg = V.page, png = false} = {}) {
        const t0 = Date.now();
        const resp = await pg.goto(url).catch((e) => ({err: flat(e.message, 200)}));
        await idle(pg).catch(() => {});
        const html = resp && resp.text ? await resp.text().catch(() => '') : '';
        const tags = headTags(html);
        const visible = await pg.evaluate(() => {
            const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
            const block = document.querySelector('.item.date_published, .item.published');
            const main = block && [...block.querySelectorAll('.sub_item')].find((s) => !s.classList.contains('versions'));
            const versions = document.querySelectorAll('.sub_item.versions li, .versions li');
            const h1 = document.querySelector('h1.page_title, h1.title, h1');
            return {h1: txt(h1), dateLabel: txt(main && main.querySelector('.label')), dateLine: txt(main && main.querySelector('.value')) || txt(block), versions: [...versions].map(txt)};
        }).catch((e) => ({error: flat(e.message, 200)}));
        const links = await pg.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim().slice(0, 80), href: a.getAttribute('href')})).filter((a) => /\/catalog\/(view|download)\/|\/chapter\/|\/(article|preprint)\/(view|download)\/|\/version\//.test(a.href))).catch(() => []);
        const out = {asked: strip(url), landed: strip(pg.url()), status: resp && resp.status ? resp.status() : resp, title: await pg.title().catch(() => null),
            dates: tagList(tags.filter((x) => DATE_RE.test(x.name))), titleTags: tagList(tags.filter((x) => /^(citation_title|DC\.Title)$/.test(x.name))),
            gs: tags.filter((x) => /^(citation_|gs_)/.test(x.name)).length, dc: tags.filter((x) => /^DC\./.test(x.name)).length, schemaDC: tags.some((x) => x.name === 'link:schema.DC'),
            robots: tags.filter((x) => /^(robots|link:canonical)$/.test(x.name)).map((x) => `${x.name}=${x.content}`), visible, links: links.map((l) => ({...l, href: strip(l.href)})),
            fileTags: tags.filter((x) => /^citation_(pdf_url|fulltext_html_url)$/.test(x.name)).map((x) => ({tag: x.name, url: x.content}))};
        out.crashes = {server: since(bad, t0).filter((x) => x.status >= 500), script: since(pageErrors, t0)};
        out.snap = (await snapOf(pg, name, {source: {...out, allTags: tagList(tags)}}, {png})).name;
        return out;
    }
    const reads = (o) => ({status: o.status, landed: o.landed, dates: o.dates, titleTags: o.titleTags, gs: o.gs, dc: o.dc, schemaDC: o.schemaDC, robots: o.robots, visible: o.visible, crashes: (o.crashes.server.length || o.crashes.script.length) ? o.crashes : undefined, snap: o.snap});
    const itemUrl = (sid) => cu(`/${READER}/${sid}`);

    // ------------------------------------------------------------------ the manager's page
    const M = await launch(app);
    const page = M.page;
    watch(page);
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
    const snap = (name, extra, o) => snapOf(page, name, extra, o);
    const step = async (name, fn) => {
        const out = {};
        const t0 = Date.now(), from = slog.mark();
        try { await fn(out); } catch (e) { out.FAILED = flat(e.stack || e.message, 900); log('step FAILED', name, out.FAILED); await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {}); }
        const server = since(bad, t0).filter((x) => x.status >= 500), script = since(pageErrors, t0);
        if (server.length || script.length) out.crashes = {server, script};
        const sl = slog.since(from, {only: `/${P}/`}).map((l) => flat(l, 300)).slice(0, 20);
        if (sl.length) out.serverLog = sl;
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
        menu: (await page.getByRole('treeitem').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter((x) => /Version|Original|Manuscript|Preprint/.test(x)),
    });
    const windowLoc = () => page.getByRole('dialog').filter({hasText: WINDOW_RE}).last();
    const panelLoc = () => page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'});
    const TITLE_ID = 'titleAbstract-title-control-en';
    const {waitForEditorReady} = require('../../../support/richtext.js');
    const titleNow = async () => flat(await page.frameLocator(`#${TITLE_ID}_ifr`).locator('body').innerText().catch(() => null), 200);
    async function typeTitleEnd(text) {
        await page.locator(`#${TITLE_ID}_ifr`).waitFor({state: 'visible', timeout: T});
        await waitForEditorReady(page, TITLE_ID);
        await page.frameLocator(`#${TITLE_ID}_ifr`).locator('body').click();
        await page.keyboard.press('ControlOrMeta+End');
        await page.keyboard.type(text);
    }
    async function saveTitle(o, label) {
        const t0 = Date.now();
        const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        const form = page.locator('form').filter({has: page.locator(`#${TITLE_ID}_ifr`)}).last();
        o.formText = flat(await form.innerText().catch(() => null), 400);
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await saved;
        o.save = r ? r.status() : null;
        await idle(page); await sleep(1200);
        o.notices = (await snap(`${label}-saved`, null)).notices;
        o.titleAtOnce = await titleNow();
        o.calls = netSince(t0);
        o.dialogs = dialogsSince(t0);
        await page.reload(); await idle(page);
        await page.locator(`#${TITLE_ID}_ifr`).waitFor({state: 'visible', timeout: T}).catch(() => {});
        await sleep(1200);
        o.titleAfterReload = await titleNow();
        await snap(`${label}-reload`, {titleAfterReload: o.titleAfterReload});
    }
    async function createVersion(k, o) {
        await openWf(S[k].id, `publication_${S[k].pub}_titleAbstract`);
        o.before = await readout();
        await snap(`${k}-wf-v1`, o.before);
        const link = page.getByRole('link', {name: 'Create New Version', exact: true}).first();
        await link.waitFor({timeout: T}); await sleep(800);
        await link.click();
        const d = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
        await d.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
        await idle(page); await sleep(1000);
        o.arrived = await d.locator('select').evaluateAll((els) => els.map((s) => ({name: s.name, chosen: s.selectedOptions[0]?.innerText.trim() || null})));
        await snap(`${k}-new-version-window`, {arrived: o.arrived});
        const t0 = Date.now();
        const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
        await d.getByRole('button', {name: 'Confirm', exact: true}).click();
        const resp = await r;
        let body = null; if (resp) { try { body = await resp.json(); } catch { /* none */ } }
        o.post = resp ? resp.status() : null;
        o.created = body ? {id: body.id, status: body.status, versionStage: body.versionStage, versionMajor: body.versionMajor, versionMinor: body.versionMinor, datePublished: body.datePublished} : null;
        await d.waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page); await sleep(1500);
        o.notices = (await snap(`${k}-version-created`, null)).notices;
        o.after = await readout();
        o.calls = netSince(t0);
        S[k].draft = body && body.id;
        o.db = dbPubs(S[k].id);
    }
    async function publishDraft(k, o) {
        await openWf(S[k].id, `publication_${S[k].draft}_titleAbstract`);
        o.before = await readout();
        const header = controls().getByRole('button', {name: PUBLISH_RE}).first();
        await header.waitFor({state: 'visible', timeout: T});
        o.button = flat(await header.innerText(), 60);
        const t0 = Date.now();
        const resp = page.waitForResponse((x) => /\/publish$/.test(new URL(x.url()).pathname) && x.request().method() !== 'GET', {timeout: 60_000}).catch(() => null);
        await header.click();
        await panelLoc().or(windowLoc()).first().waitFor({timeout: T}).catch(() => {});
        await idle(page); await sleep(1200);
        o.windows = [];
        if (await panelLoc().count()) {
            const p = panelLoc().last();
            o.windows.push(flat(await p.innerText(), 600));
            await snap(`${k}-publish-panel`, null);
            await p.getByRole('button', {name: 'Confirm', exact: true}).click();
            await windowLoc().waitFor({timeout: 20000}).catch(() => {});
            await idle(page); await sleep(1000);
        }
        const w = windowLoc();
        o.windows.push(flat(await w.innerText().catch(() => null), 600));
        await snap(`${k}-publish-window`, null);
        await w.getByRole('button', {name: PUBLISH_RE}).last().click();
        const rr = await resp;
        o.publish = rr ? rr.status() : null;
        await controls().getByRole('button', {name: UNPUB_RE}).first().waitFor({timeout: T}).catch(() => {});
        await idle(page); await sleep(1000);
        o.after = await readout();
        o.notices = (await snap(`${k}-published`, o.after, {png: true})).notices;
        o.calls = netSince(t0);
        o.db = dbPubs(S[k].id);
        o.ch = dbChapters(S[k].id);
    }
    const asMg = async () => { await signIn(page, U('mg'), {contextPath: P}); await idle(page).catch(() => {}); };
    const chapterLinks = (src) => [...new Set(src.links.filter((l) => /\/chapter\//.test(l.href) && !/\/version\//.test(l.href)).map((l) => l.href))];

    try {
        // ============================================================== dates
        if (on('dates')) {
            await step('A-v1', async (o) => {
                o.landing = reads(await source('A-v1-landing', itemUrl(S.A.id), {png: true}));
                if (isOMP) { const src = await source('A-v1-landing-again', itemUrl(S.A.id)); o.chapters = []; for (const h of chapterLinks(src)) o.chapters.push({href: h, ...reads(await source('A-v1-chapter', app.url(h)))}); }
                o.db = dbPubs(S.A.id); o.sub = dbSub(S.A.id); o.ch = dbChapters(S.A.id);
            });
            if (isOJS) await step('B-v1', async (o) => { o.landing = reads(await source('B-v1-landing', itemUrl(S.B.id))); o.db = dbPubs(S.B.id); });

            await asMg();
            await step('A-create', (o) => createVersion('A', o));
            if (isOJS) await step('B-create', (o) => createVersion('B', o));

            if (S.A.draft) {
                await step('A-draft-title', async (o) => {
                    // the draft's Title & Abstract: left once with an unsaved change, then " v2" saved
                    await openWf(S.A.id, `publication_${S.A.draft}_titleAbstract`);
                    o.readout = await readout();
                    o.titleBefore = await titleNow();
                    await typeTitleEnd(' unsaved');
                    const t0 = Date.now();
                    const other = page.getByRole('link', {name: isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : 'Preprint entry', exact: true}).last();
                    o.otherCount = await other.count();
                    await other.click();
                    await idle(page); await sleep(1500);
                    const left = await snap('A-draft-left-unsaved', null);
                    o.left = {url: strip(page.url()), notices: left.notices, dialogs: dialogsSince(t0), calls: netSince(t0)};
                    await page.getByRole('link', {name: 'Title & Abstract', exact: true}).last().click();
                    await idle(page); await sleep(1500);
                    await page.locator(`#${TITLE_ID}_ifr`).waitFor({state: 'visible', timeout: T});
                    await sleep(800);
                    o.titleOnReturn = await titleNow();
                    await snap('A-draft-returned', {titleOnReturn: o.titleOnReturn});
                    await openWf(S.A.id, `publication_${S.A.draft}_titleAbstract`);
                    o.titleReopened = await titleNow();
                    await typeTitleEnd(' v2');
                    o.saved = {};
                    await saveTitle(o.saved, 'A-draft-title');
                });
                await step('A-draft-reads', async (o) => {
                    o.landing = reads(await source('A-draft-landing', itemUrl(S.A.id)));
                    o.db = dbPubs(S.A.id);
                });
                await step('A-publish', (o) => publishDraft('A', o));
            }
            if (isOJS && S.B.draft) await step('B-publish', (o) => publishDraft('B', o));

            await step('A-v2', async (o) => {
                const src = await source('A-v2-landing', itemUrl(S.A.id), {png: true});
                o.landing = reads(src);
                o.versionLinks = src.links.filter((l) => /\/version\//.test(l.href));
                if (isOMP) { o.chapters = []; for (const h of chapterLinks(src)) o.chapters.push({href: h, ...reads(await source('A-v2-chapter', app.url(h)))}); }
                o.v1Page = reads(await source('A-v1-version-page', cu(`/${READER}/${S.A.id}/version/${S.A.pub}`)));
                o.db = dbPubs(S.A.id); o.sub = dbSub(S.A.id); o.ch = dbChapters(S.A.id);
            });
            // the same page as the context's Reader
            await step('A-v2-reader', async (o) => {
                const R = await launch(app);
                try {
                    watch(R.page);
                    await signIn(R.page, U('rd'), {contextPath: P}); await idle(R.page).catch(() => {});
                    o.landing = reads(await source('A-v2-landing-reader', itemUrl(S.A.id), {pg: R.page}));
                } finally { await R.close(); }
            });
            if (isOJS) await step('B-v2', async (o) => { o.landing = reads(await source('B-v2-landing', itemUrl(S.B.id), {png: true})); o.db = dbPubs(S.B.id); o.issues = dbIssues(); });

            // the published v2's title changed: the tags at the next load (Rule 12 "follow a change")
            if (S.A.draft) {
                await step('A-v2-edit', async (o) => {
                    await openWf(S.A.id, `publication_${S.A.draft}_titleAbstract`);
                    o.readout = await readout();
                    o.warning = flat(await page.getByText(/This version has been published/).first().innerText().catch(() => null), 200);
                    await snap('A-v2-wf-published', {readout: o.readout, warning: o.warning});
                    o.titleBefore = await titleNow();
                    await typeTitleEnd(' edited');
                    o.saved = {};
                    await saveTitle(o.saved, 'A-v2-title');
                    o.landing = reads(await source('A-v2-landing-after-edit', itemUrl(S.A.id)));
                    o.db = dbPubs(S.A.id);
                });
            }
        }

        // ============================================================== plugins: each indexing plugin unticked alone
        if (on('plugins')) {
            await asMg();
            const capp = {...app, contextPath: P};
            const ids = isOPS ? ['googlescholarplugin'] : ['dublincoremetaplugin', 'googlescholarplugin'];
            await step('plugins-grid', async (o) => {
                await pluginsLib.openPlugins(capp, page);
                o.rows = {};
                for (const id of ['dublincoremetaplugin', 'googlescholarplugin', 'googleanalyticsplugin', 'htmlmonographfileplugin']) o.rows[id] = await pluginsLib.rowState(capp, page, id);
                o.metadataRows = await page.locator('#pluginGridContainer tr.gridRow').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 50)).filter((x) => /Indexing|Dublin|Scholar|Meta/i.test(x)));
                await snap('plugins-grid', o.rows, {png: true});
            });
            for (const id of ids) {
                await step(`plugins-${id}-off`, async (o) => {
                    await pluginsLib.openPlugins(capp, page);
                    const t0 = Date.now();
                    o.untick = await pluginsLib.setEnabled(capp, page, id, false);
                    o.dialogs = dialogsSince(t0);
                    await pluginsLib.openPlugins(capp, page);
                    o.rowAfterReload = await pluginsLib.rowState(capp, page, id);
                    await snap(`plugins-${id}-off-grid`, o.rowAfterReload);
                    try {
                        const src = await source(`plugins-${id}-off-landing`, itemUrl(S.A.id));
                        o.landing = reads(src);
                        if (isOMP) { const ch = chapterLinks(src)[0]; if (ch) o.chapter = reads(await source(`plugins-${id}-off-chapter`, app.url(ch))); }
                    } finally {
                        await pluginsLib.openPlugins(capp, page);
                        o.tick = await pluginsLib.setEnabled(capp, page, id, true);
                        await pluginsLib.openPlugins(capp, page);
                        o.rowRestored = await pluginsLib.rowState(capp, page, id);
                    }
                    o.landingRestored = reads(await source(`plugins-${id}-restored-landing`, itemUrl(S.A.id)));
                });
            }
        }

        // ============================================================== files (OMP): every address the tags name
        if (on('files') && isOMP) {
            const crawl = async (url) => {
                const rc = await pwRequest.newContext({userAgent: GS_UA, ignoreHTTPSErrors: true});
                const chain = [];
                let u = url, last = null;
                try {
                    for (let i = 0; i < 6; i++) {
                        const r = await rc.get(u, {maxRedirects: 0, failOnStatusCode: false, timeout: T});
                        const h = r.headers();
                        const body = await r.body().catch(() => Buffer.alloc(0));
                        last = {url: strip(u), status: r.status(), type: h['content-type'] || null, disposition: h['content-disposition'] || null, bytes: body.length,
                            text: /text\/html/.test(h['content-type'] || '') ? flat(body.toString('utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' '), 160) : null};
                        chain.push(`${r.status()} ${strip(u)}`);
                        if (r.status() >= 300 && r.status() < 400 && h.location) { u = new URL(h.location, u).toString(); continue; }
                        break;
                    }
                } finally { await rc.dispose(); }
                return {final: last, chain};
            };
            const typed = async (name, url) => {
                const B = await launch(app);
                watch(B.page);
                try {
                    const t0 = Date.now();
                    const dl = B.page.waitForEvent('download', {timeout: 10_000}).catch(() => null);
                    const r = await B.page.goto(url).catch((e) => ({err: flat(e.message, 160)}));
                    const d = await dl;
                    const out = {asked: strip(url), status: r && r.status ? r.status() : r, type: r && r.headers ? (r.headers()['content-type'] || null) : null, disposition: r && r.headers ? (r.headers()['content-disposition'] || null) : null};
                    if (d) {
                        const fp = await d.path().catch(() => null);
                        out.download = {suggestedFilename: d.suggestedFilename(), failure: await d.failure().catch(() => 'n/a'), bytes: fp ? fs.statSync(fp).size : null};
                    } else {
                        await idle(B.page).catch(() => {});
                        out.landed = strip(B.page.url());
                        out.title = await B.page.title().catch(() => null);
                        out.body = flat(await B.page.locator('body').innerText().catch(() => ''), 200);
                        out.pressChrome = await B.page.locator('header.pkp_structure_head, .pkp_structure_footer').count().catch(() => null);
                        out.images = await B.page.locator('img').evaluateAll((els) => els.map((e) => ({src: e.getAttribute('src'), loaded: e.complete && e.naturalWidth > 0}))).catch(() => []);
                        out.snap = (await snapOf(B.page, name, {typed: out})).name;
                    }
                    out.crashes = {server: since(bad, t0).filter((x) => x.status >= 500), script: since(pageErrors, t0)};
                    return out;
                } finally { await B.close(); }
            };
            await step('files', async (o) => {
                const book = await source('files-book', itemUrl(S.A.id), {png: true});
                o.book = {fileTags: book.fileTags, fileLinks: book.links.filter((l) => /\/catalog\/(view|download)\//.test(l.href))};
                o.formats = sql(`select pf.publication_format_id, pf.publication_id, (select setting_value from publication_format_settings where publication_format_id=pf.publication_format_id and setting_name='name' limit 1), sf.submission_file_id, sf.direct_sales_price, sf.sales_type, f.mimetype from publication_formats pf left join submission_files sf on sf.assoc_type=521 and sf.assoc_id=pf.publication_format_id left join files f on f.file_id=sf.file_id where pf.publication_id in (select publication_id from publications where submission_id=${S.A.id}) order by 1,4`).split('\n');
                o.chapterPages = [];
                const tagged = [...book.fileTags.map((x) => ({...x, from: 'book'}))];
                for (const h of chapterLinks(book)) {
                    const ch = await source('files-chapter', app.url(h));
                    o.chapterPages.push({href: h, fileTags: ch.fileTags});
                    for (const x of ch.fileTags) tagged.push({...x, from: h});
                }
                o.addresses = [];
                let j = 0;
                for (const a of tagged) {
                    const url = /^https?:/.test(a.url) ? a.url : app.url(a.url);
                    o.addresses.push({...a, url: strip(a.url), crawler: await crawl(url), typed: await typed(`files-typed-${++j}`, url)});
                }
                // the Direct Sales file's own link on the book page, pressed by a signed-out visitor
                const sold = book.links.find((l) => /Sold PDF/.test(l.text));
                o.soldLink = sold || null;
                if (sold) {
                    await V.page.goto(itemUrl(S.A.id)); await idle(V.page).catch(() => {});
                    const link = V.page.locator('a.cmp_download_link').filter({hasText: 'Sold PDF'}).first();
                    o.soldLinkCount = await link.count();
                    await loc(V.page, 'book page: the Direct Sales format link', link);
                    const t0 = Date.now();
                    const dl = V.page.waitForEvent('download', {timeout: 8_000}).catch(() => null);
                    await link.click().catch((e) => { o.soldClickError = flat(e.message, 160); });
                    const d = await dl;
                    await idle(V.page).catch(() => {});
                    o.soldPressed = {landed: strip(V.page.url()), download: d ? d.suggestedFilename() : null, title: await V.page.title().catch(() => null), crashes: {server: since(bad, t0).filter((x) => x.status >= 500), script: since(pageErrors, t0)}};
                    o.soldPressed.snap = (await snapOf(V.page, 'files-sold-link-pressed', o.soldPressed)).name;
                }
            });
            // "HTML Monograph File" unticked: the HTML address again, then ticked
            await step('files-html-off', async (o) => {
                const capp = {...app, contextPath: P};
                await asMg();
                await pluginsLib.openPlugins(capp, page);
                o.before = await pluginsLib.rowState(capp, page, 'htmlmonographfileplugin');
                try {
                    o.untick = await pluginsLib.setEnabled(capp, page, 'htmlmonographfileplugin', false);
                    await pluginsLib.openPlugins(capp, page);
                    o.after = await pluginsLib.rowState(capp, page, 'htmlmonographfileplugin');
                    const book = await source('files-html-off-book', itemUrl(S.A.id));
                    o.fileTags = book.fileTags;
                    o.html = [];
                    for (const a of book.fileTags.filter((x) => x.tag === 'citation_fulltext_html_url')) {
                        const url = /^https?:/.test(a.url) ? a.url : app.url(a.url);
                        o.html.push({url: strip(a.url), crawler: await crawl(url), typed: await typed('files-html-off-typed', url)});
                    }
                } finally {
                    await pluginsLib.openPlugins(capp, page);
                    o.tick = await pluginsLib.setEnabled(capp, page, 'htmlmonographfileplugin', true);
                    await pluginsLib.openPlugins(capp, page);
                    o.restored = await pluginsLib.rowState(capp, page, 'htmlmonographfileplugin');
                }
            });
        }
    } finally {
        await signOut(page).catch(() => {});
        await M.close();
        await V.close();
    }
});
