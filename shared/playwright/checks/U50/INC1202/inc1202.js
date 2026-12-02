// U50 claim check, chunk INC1202 — an issue DOI holding "&" (and "<", '"', "'") on the reader pages
// (docs/specs/U50-issues.md Fields "The issue's page" rows "URN:" and "DOI:" lines / "Published:" (body lines 141–142),
// Rule 21 (403–408), Rule 24 (434–439), Rule 28 (473–476); incidentals row INC1202, docs/tracking/incidentals.md).
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U50 PROBE_FEATURE=U50 PROBE_AGENT=ccinc1202 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U50/INC1202/inc1202.js
//   (then PROBE_RUN=r2 the same). PHASES=leave in front seeds journal A alone and drives only the DOIs Setup tab
//   left with an unsaved change (the full run drives it too, through leaveSetup()). One script, no other part, no state file: every run seeds its own scratch
//   journals (tag prefix u50i1202) and drives them from scratch, so r1 and r2 may run at once. OMP and OPS have no
//   issues (the brief asks no control probe there): the script returns at once on them.
//
// OJS scratch journals, every one through `POST scenarios/context`, DOIs on for "Issues" alone, prefix 10.99999,
// "DOI Format" "Custom pattern", Issues pattern `jpk.v%vi%i`; URN plugin on for issues:
//   A  manager mg, reader rd, author au. A1 Vol. 1 No. 1 (2025) published 2025-03-01 (article "A1 art"; DOI
//      10.99999/jpk.v1i1, URN default suffix), A2 Vol. 1 No. 2 (2026) unpublished (article "A2 art" scheduled).
//      On screen as mg: A2's "Issue Data" › URL Path "jpkamp{run}"; Settings › Distribution › DOIs › Setup, the
//      "Issues" pattern box to `jpk.v%vi%i&x` › Save (read back after a reload); A2 "Publish Issue" › OK, which
//      mints 10.99999/jpk.v1i2&x and makes A2 current. Reader pages read before (A1 current, the plain end) and
//      after (A2 current, the "&" end).
//   Q  manager mg. Q1 Vol. 1 No. 1 (2025) published; Q2 Vol. 1 No. 3 (2026) unpublished. URN pattern suffix
//      `jpk.v%vi%i&u`. On screen: Issues pattern `jpk.v%vi%i<x"q'` › Save, Q2 "Publish Issue" › OK.
//   N  manager mg, no issue: Rule 24's other end ("No Current Issue").
// Reads per page: screen() snapshot and PNG; every `.pub_id` line (label, printed text, the href attribute as the
// DOM holds it, the resolved href); the raw HTML the page answered (the same GET, read off the visitor's context)
// for every `href` naming doi.org or nbn-resolving.de and every unescaped occurrence of `<x"q`; the DOI link
// pressed with doi.org and nbn-resolving.de answered by a stub route, so the request URL the browser sends is read
// without leaving the VM. Database reads (psql SELECT through the kit's sql()) are evidence only.
// No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, serverLog} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const RUN = process.env.PROBE_RUN || 'r0';
const log = (...a) => console.log('[inc1202]', ...a);

forEachApp(async (app) => {
    if (app.name !== 'ojs') {
        record('i-absence', {note: 'OMP and OPS install no issues (spec title badge {OJS}); not driven by this chunk'});
        return;
    }
    const facts = (k, v) => { record('i-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 1500)); };
    const u = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const slog = serverLog(app);
    const from = slog.mark();

    // ------------------------------------------------------------------ seed
    const ONLY_LEAVE = process.env.PHASES === 'leave'; // journal A alone, then only the Setup tab's page-leave read
    const t = tag('u50i1202');
    const doiBase = {enableDois: true, doiPrefix: '10.99999', enabledDoiTypes: ['issue'], doiSuffixType: 'customPattern', doiIssueSuffixPattern: 'jpk.v%vi%i'};
    const urn = (suffix, pattern) => ({urnpubidplugin: {enabled: true, settings: {enableIssueURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: suffix,
        ...(pattern ? {urnIssueSuffixPattern: pattern} : {}), urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/'}}});
    const A = await app.api.createContext({tag: `${t}a`, context: {name: `U50 INC A ${t}`, acronym: 'JPKA'}, ...doiBase, plugins: urn('default'),
        users: [{username: `${t}amg`, roles: ['manager']}, {username: `${t}ard`, roles: ['reader']}, {username: `${t}aau`, roles: ['author']}],
        issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}]});
    if (ONLY_LEAVE) {
        const m = {};
        const mgr0 = await launch(app);
        const page0 = mgr0.page;
        // the shared helpers below need the full set; this phase reuses only the leave, inlined on its own page
        const dialogs0 = [];
        page0.on('dialog', async (d) => { dialogs0.push({type: d.type(), message: d.message()}); if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
        try {
            await signIn(page0, `${t}amg`, {contextPath: A.path}); await idle(page0);
            const setup = async () => {
                await page0.goto(u(A.path, '/management/settings/distribution')); await idle(page0);
                await page0.getByRole('tab', {name: 'DOIs', exact: true}).click({timeout: 15000}); await idle(page0);
                const dois = page0.getByRole('tabpanel', {name: 'DOIs', exact: true});
                await dois.getByRole('tab', {name: 'Setup', exact: true}).click(); await idle(page0);
                const panel = dois.getByRole('tabpanel', {name: 'Setup', exact: true});
                await panel.getByRole('button', {name: 'Save', exact: true}).waitFor({timeout: T});
                return panel.getByRole('textbox', {name: 'Issues', exact: true});
            };
            let box = await setup();
            m.typedOver = await box.inputValue();
            await box.fill('jpk.unsaved');
            const content = page0.locator('nav#app-nav [data-pc-section="header"][aria-label="Content"]');
            await loc(page0, 'side menu: the "Content" group', content);
            await content.first().click().catch((e) => { m.contentError = flat(e.message, 200); });
            await sleep(500);
            const sideIssues = page0.locator('nav#app-nav a[href$="/manageIssues"]');
            await loc(page0, 'side menu: "Issues" (under "Content")', sideIssues);
            await sideIssues.first().click().catch((e) => { m.clickError = flat(e.message, 200); });
            await idle(page0); await sleep(1500);
            m.landed = page0.url().replace(/^.*index\.php/, '');
            const sl = await screen(page0); record('i-leave-landed', sl); await shot(page0, 'i-leave-landed');
            m.notices = sl.notices;
            box = await setup();
            m.afterReturn = await box.inputValue();
            m.dialogs = dialogs0;
            facts('leave', m);
        } finally { await mgr0.close(); }
        return;
    }
    const Q = await app.api.createContext({tag: `${t}q`, context: {name: `U50 INC Q ${t}`, acronym: 'JPKQ'}, ...doiBase, plugins: urn('pattern', 'jpk.v%vi%i&u'),
        users: [{username: `${t}qmg`, roles: ['manager']}],
        issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 3, year: 2026}]});
    const N = await app.api.createContext({tag: `${t}n`, context: {name: `U50 INC N ${t}`}, users: [{username: `${t}nmg`, roles: ['manager']}]});
    const sub = async (C, au, key, title, issue) => {
        const r = await app.api.createSubmission({context: C.path, submitter: au, tag: `${t}${key}`, title: `${title} ${t}`, issue, published: true});
        return {id: r.submissionId, publicationId: r.publicationId, title: `${title} ${t}`};
    };
    const a1art = await sub(A, `${t}aau`, 'x1', 'INC A1 art', {volume: 1, number: 1, year: 2025});
    const a2art = await sub(A, `${t}aau`, 'x2', 'INC A2 art', {volume: 1, number: 2, year: 2026});
    const S = {t, run: RUN, A: {path: A.path, id: A.contextId, issues: A.issues}, Q: {path: Q.path, id: Q.contextId, issues: Q.issues},
        N: {path: N.path, id: N.contextId}, a1art, a2art};
    const [a1, a2] = A.issues.map((i) => i.id);
    const [q1, q2] = Q.issues.map((i) => i.id);
    const dbDois = (ctxId) => sql(app, `select i.issue_id, i.published, (i.issue_id = (select current_issue_id from journals j where j.journal_id=i.journal_id)) as current, d.doi, (select string_agg(setting_name||'='||setting_value, ', ') from issue_settings s where s.issue_id=i.issue_id and setting_name like 'pub-id%') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${ctxId} order by 1`);
    facts('seed', {...S, dbA: dbDois(S.A.id), dbQ: dbDois(S.Q.id)});

    const mgr = await launch(app);
    const vis = await launch(app); // signed out throughout
    const rdr = await launch(app); // A's reader, signed in
    const page = mgr.page;
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({type: d.type(), message: d.message(), url: page.url()});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    // resolvers answered by a stub, so a pressed DOI or URN link is read as the request the browser sends
    const hits = [];
    for (const c of [vis.context, rdr.context]) {
        for (const pat of ['https://doi.org/**', 'https://nbn-resolving.de/**']) {
            await c.route(pat, (route) => { hits.push(route.request().url()); route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>resolver stub</body></html>'}); });
        }
    }

    async function snap(name, p = page, extra = {}) {
        let s;
        try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300)}; }
        Object.assign(s, extra);
        record(name, s);
        await shot(p, name).catch(() => {});
        return s;
    }
    const readIds = (p, scope) => p.evaluate((scope) => {
        const root = scope ? document.querySelector(scope) : document.body;
        if (!root) return null;
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        return [...root.querySelectorAll('.pub_id')].map((d) => {
            const a = d.querySelector('a');
            return {cls: d.className, type: f(d.querySelector('.type')?.innerText), text: f(d.querySelector('.id')?.innerText),
                hrefAttr: a ? a.getAttribute('href') : null, hrefResolved: a ? a.href : null, linkText: a ? f(a.innerText) : null};
        });
    }, scope);
    async function raw(p, url) {
        const r = await p.request.get(url, {maxRedirects: 5}).catch((e) => ({err: flat(e.message, 200)}));
        if (r.err) return r;
        const body = await r.text();
        return {status: r.status(), url: r.url().replace(/^.*index\.php/, ''),
            idHrefs: [...body.matchAll(/href="([^"]*(?:doi\.org|nbn-resolving\.de)[^"]*)"/g)].map((m) => m[1]),
            idTexts: [...body.matchAll(/<span class="id">([\s\S]*?)<\/span>/g)].map((m) => flat(m[1].replace(/<[^>]+>/g, ''), 200)),
            ampampCount: (body.match(/&amp;amp;/g) || []).length,
            rawLtQuote: (body.match(/<x"q/g) || []).length, // an unescaped "<x\"q" (the Q2 DOI) in the markup
            escapedLtQuote: (body.match(/&lt;x&quot;q|&amp;lt;x&amp;quot;q/g) || []).map((x) => x),
            headDoi: [...body.matchAll(/<meta[^>]+(?:doi|DOI|identifier)[^>]*>/g)].map((m) => flat(m[0], 300))};
    }
    async function readerPage(p, url, name, {scope = null, press = false} = {}) {
        log(`read ${name}`);
        const r = await p.goto(url).catch((e) => ({err: flat(e.message, 200)}));
        await idle(p).catch(() => {});
        const s = await snap(name, p);
        const out = {status: r && r.status ? r.status() : r, url: p.url().replace(/^.*index\.php/, ''), title: await p.title().catch(() => null),
            ids: await readIds(p, scope), raw: await raw(p, url),
            published: flat(await p.locator(`${scope || 'body'} .published`).first().innerText().catch(() => null), 120),
            breadcrumb: flat(await p.locator('nav.cmp_breadcrumbs').first().innerText().catch(() => null), 200),
            heading: flat(await p.locator('main h1, .page h1').first().innerText().catch(() => null), 200),
            main: flat(s.text?.main, 900)};
        if (press) {
            const link = p.locator(`${scope || 'body'} .pub_id.doi a`).first();
            if (await link.count()) {
                const before = hits.length, at = p.url();
                await link.click().catch(() => {});
                await sleep(1500);
                out.pressedDoi = {requested: hits.slice(before), landed: p.url()};
                if (p.url() !== at) { await p.goBack().catch(() => {}); await idle(p).catch(() => {}); }
            }
            const ul = p.locator(`${scope || 'body'} .pub_id:not(.doi) a`).first();
            if (await ul.count()) {
                const before = hits.length, at = p.url();
                out.pressedUrn = {href: await ul.getAttribute('href').catch(() => null)};
                await ul.click().catch((e) => { out.pressedUrn.clickError = flat(e.message, 200); });
                await sleep(1500);
                Object.assign(out.pressedUrn, {requested: hits.slice(before), landed: p.url()});
                if (p.url() !== at) { await p.goBack().catch(() => {}); await idle(p).catch(() => {}); }
            }
        }
        return out;
    }
    async function home(p, ctx, name) {
        const out = await readerPage(p, u(ctx, ''), name, {scope: '.current_issue', press: true});
        out.currentIssuePart = flat(await p.locator('.current_issue').first().innerText().catch(() => null), 900);
        out.currentIssueHeading = flat(await p.locator('.current_issue h2').first().innerText().catch(() => null), 100);
        out.currentIssueTitle = flat(await p.locator('.current_issue .current_issue_title').first().innerText().catch(() => null), 100);
        const all = p.locator('.current_issue').getByRole('link', {name: /^View All Issues/}); // the name ends in an icon glyph
        out.viewAll = {count: await all.count(), href: await all.first().getAttribute('href').catch(() => null)};
        if (out.viewAll.count) {
            await all.first().click(); await idle(p);
            out.viewAll.landed = {url: p.url().replace(/^.*index\.php/, ''), heading: flat(await p.locator('main h1, .page h1').first().innerText().catch(() => null), 100)};
        }
        return out;
    }
    async function current(p, ctx, name) {
        // the header's "Current", pressed from the journal's home page
        await p.goto(u(ctx, '')); await idle(p);
        const cur = p.locator('header').getByRole('link', {name: 'Current', exact: true});
        const out = {headerCurrent: await cur.count()};
        if (out.headerCurrent) {
            await cur.first().click(); await idle(p);
            const s = await snap(`${name}-header`, p);
            out.pressed = {url: p.url().replace(/^.*index\.php/, ''), title: await p.title(), ids: await readIds(p, null),
                heading: flat(await p.locator('main h1, .page h1').first().innerText().catch(() => null), 200),
                breadcrumb: flat(await p.locator('nav.cmp_breadcrumbs').first().innerText().catch(() => null), 200), main: flat(s.text?.main, 600)};
        }
        out.issue = await readerPage(p, u(ctx, '/issue'), `${name}-issue`);
        out.issueCurrent = await readerPage(p, u(ctx, '/issue/current'), `${name}-issuecurrent`);
        return out;
    }
    async function archive(p, ctx, name) {
        const out = await readerPage(p, u(ctx, '/issue/archive'), name);
        out.summaries = await p.locator('.obj_issue_summary').allInnerTexts().then((a) => a.map((x) => flat(x, 200))).catch(() => null);
        return out;
    }
    async function article(p, ctx, subId, name) {
        const out = await readerPage(p, u(ctx, `/article/view/${subId}`), name);
        out.issueLine = flat(await p.locator('.item.issue').first().innerText().catch(() => null), 200);
        out.doiSection = flat(await p.locator('.item.doi').first().innerText().catch(() => null), 200);
        return out;
    }

    // ------------------------------------------------------------------ manager screens (legacy Issues grids)
    let who = null;
    async function as(user, ctx) {
        if (who === `${user}@${ctx}`) return;
        await signIn(page, user, {contextPath: ctx}); await idle(page);
        who = `${user}@${ctx}`;
    }
    async function gotoIssues(ctx, tab) {
        await page.goto(u(ctx, '/manageIssues')); await idle(page);
        await page.getByRole('tab', {name: tab, exact: true}).click(); await idle(page);
        const panel = page.getByRole('tabpanel', {name: tab});
        await panel.locator('table').first().waitFor({timeout: T});
        await idle(page); await sleep(300);
        return panel;
    }
    const topDialog = () => page.locator('[role="dialog"]:visible').last();
    async function publishRow(ctx, name, snapName) {
        const panel = await gotoIssues(ctx, 'Future Issues');
        const row = panel.locator('tr.gridRow').filter({hasText: name}).first();
        await row.waitFor({timeout: T});
        await row.locator('a.show_extras').click();
        const ctl = row.locator('xpath=following-sibling::tr[1]');
        await ctl.getByRole('link', {name: 'Publish Issue', exact: true}).click();
        const d = topDialog();
        await d.locator('#sendIssueNotification').waitFor({timeout: T}); await idle(page);
        const s = await snap(snapName);
        await d.locator('#sendIssueNotification').uncheck();
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /publish-issue/.test(r.url()), {timeout: T}).catch(() => null);
        await d.getByRole('button', {name: 'OK', exact: true}).click();
        const r = await w; await idle(page); await sleep(800);
        return {window: flat(s.text?.dialog, 600), status: r ? r.status() : null, body: r ? flat(await r.text().catch(() => null), 300) : null,
            notices: (await page.locator('.pkpNotification').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
    }
    async function setUrlPath(ctx, name, urlPath, snapName) {
        const panel = await gotoIssues(ctx, 'Future Issues');
        await panel.getByRole('link', {name, exact: true}).first().click();
        const dlg = page.getByRole('dialog', {name: /^Issue Management/});
        await dlg.waitFor({timeout: T}); await idle(page);
        await dlg.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await idle(page);
        const f = dlg.locator('form#issueForm');
        await f.locator('input[name=urlPath]').waitFor({timeout: T});
        await f.locator('input[name=urlPath]').fill(urlPath);
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-issue/.test(r.url()), {timeout: T}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w; await idle(page); await sleep(800);
        await snap(snapName);
        const out = {status: r ? r.status() : null, body: r ? flat(await r.text().catch(() => null), 200) : null};
        await dlg.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
        await idle(page); await sleep(500);
        return out;
    }
    async function openDoiSetup(ctx) {
        await page.goto(u(ctx, '/management/settings/distribution')); await idle(page);
        await page.getByRole('tab', {name: 'DOIs', exact: true}).click({timeout: 15000}); await idle(page);
        const dois = page.getByRole('tabpanel', {name: 'DOIs', exact: true});
        await dois.getByRole('tab', {name: 'Setup', exact: true}).click(); await idle(page);
        const panel = dois.getByRole('tabpanel', {name: 'Setup', exact: true});
        await panel.getByRole('button', {name: 'Save', exact: true}).waitFor({timeout: T});
        return panel;
    }
    const issuesBox = (panel) => panel.getByRole('textbox', {name: 'Issues', exact: true});
    async function setIssuePattern(ctx, pattern, name) {
        let panel = await openDoiSetup(ctx);
        const box = issuesBox(panel);
        await loc(page, 'DOIs › Setup: the "Issues" box of "Custom DOI Suffix Pattern"', box);
        const before = await box.inputValue().catch(() => null);
        await box.fill(pattern);
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await panel.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w; await idle(page); await sleep(600);
        const s = await snap(`${name}-saved`);
        const out = {before, typed: pattern, status: r ? r.status() : null, body: r ? flat(await r.text().catch(() => null), 200) : null,
            sameRead: await box.inputValue().catch(() => null), notices: s.notices, errors: flat(await panel.locator('.pkpFormFieldError, .pkpFormField__error').allInnerTexts().catch(() => []), 300)};
        panel = await openDoiSetup(ctx);
        await snap(`${name}-reloaded`);
        out.afterReload = await issuesBox(panel).inputValue().catch(() => null);
        return out;
    }

    // the Setup tab left once with an unsaved change (the sweep's page-leave read): the side menu's "Issues" sits
    // under the collapsed "Content" group, so "Content" is pressed first
    async function leaveSetup(ctx, m) {
        const panel = await openDoiSetup(ctx);
        const typedOver = await issuesBox(panel).inputValue().catch(() => null);
        await issuesBox(panel).fill('jpk.unsaved');
        const d0 = dialogs.length;
        const content = page.locator('nav#app-nav [data-pc-section="header"][aria-label="Content"]');
        await loc(page, 'side menu: the "Content" group', content);
        await content.first().click().catch((e) => { m.leaveContentError = flat(e.message, 200); });
        await sleep(500);
        const sideIssues = page.locator('nav#app-nav a[href$="/manageIssues"]');
        await loc(page, 'side menu: "Issues" (under "Content")', sideIssues);
        await sideIssues.first().click().catch((e) => { m.leaveClickError = flat(e.message, 200); });
        await idle(page); await sleep(1500);
        m.leaveUnsaved = {typedOver, dialogs: dialogs.slice(d0), landed: page.url().replace(/^.*index\.php/, '')};
        await snap('i-m-leave-landed');
        const panel2 = await openDoiSetup(ctx);
        m.leaveUnsaved.afterReturn = await issuesBox(panel2).inputValue().catch(() => null);
    }

    try {
        // ============================================================ state 0: A1 current (the plain end); N (no current issue)
        const s0 = {};
        s0.aHome = await home(vis.page, S.A.path, 'i-s0-a-home');
        s0.aCurrent = await current(vis.page, S.A.path, 'i-s0-a-current');
        s0.a1 = await readerPage(vis.page, u(S.A.path, `/issue/view/${a1}`), 'i-s0-a1-page', {press: true});
        s0.aArchive = await archive(vis.page, S.A.path, 'i-s0-a-archive');
        s0.a1Article = await article(vis.page, S.A.path, a1art.id, 'i-s0-a1-article');
        s0.nHome = await readerPage(vis.page, u(S.N.path, ''), 'i-s0-n-home');
        s0.nHome.currentIssuePart = await vis.page.locator('.current_issue').count();
        s0.nCurrent = await current(vis.page, S.N.path, 'i-s0-n-current');
        s0.nArchive = await archive(vis.page, S.N.path, 'i-s0-n-archive');
        facts('s0', s0);

        // ============================================================ A, as its manager: A2 preview, URL Path, the "&" pattern, publish
        const m = {};
        await as(`${t}amg`, S.A.path);
        m.a2Preview = await readerPage(page, u(S.A.path, `/issue/view/${a2}`), 'i-m-a2-preview');
        m.urlPath = await setUrlPath(S.A.path, 'Vol. 1 No. 2 (2026)', `jpkamp${RUN}`, 'i-m-a2-issue-data-saved');
        m.patternAmp = await setIssuePattern(S.A.path, 'jpk.v%vi%i&x', 'i-m-a-pattern-amp');
        await leaveSetup(S.A.path, m);
        m.dbBeforePublish = dbDois(S.A.id);
        m.publishA2 = await publishRow(S.A.path, 'Vol. 1 No. 2 (2026)', 'i-m-a2-publish-window');
        m.dbAfterPublish = dbDois(S.A.id);
        // the DOIs page's "Issues" tab as the manager sees the minted DOI (sweep)
        await page.goto(u(S.A.path, '/dois')); await idle(page);
        const it = page.getByRole('tab', {name: 'Issues', exact: true});
        if (await it.count()) { await it.first().click(); await idle(page); await sleep(1200); }
        m.doisPage = flat((await snap('i-m-a-dois-issues')).text?.main, 900);
        // Q, as its manager: the "<" '"' "'" pattern, publish Q2
        await as(`${t}qmg`, S.Q.path);
        m.patternLt = await setIssuePattern(S.Q.path, 'jpk.v%vi%i<x"q\'', 'i-m-q-pattern-lt');
        m.publishQ2 = await publishRow(S.Q.path, 'Vol. 1 No. 3 (2026)', 'i-m-q2-publish-window');
        m.dbQ = dbDois(S.Q.id);
        m.dialogs = dialogs.slice();
        facts('manager', m);

        // ============================================================ state 1: A2 current (the "&" end), Q2 current ("<", quotes)
        const s1 = {};
        s1.aHome = await home(vis.page, S.A.path, 'i-s1-a-home');
        s1.aCurrent = await current(vis.page, S.A.path, 'i-s1-a-current');
        s1.a2ById = await readerPage(vis.page, u(S.A.path, `/issue/view/${a2}`), 'i-s1-a2-by-id', {press: true});
        s1.a2ByPath = await readerPage(vis.page, u(S.A.path, `/issue/view/jpkamp${RUN}`), 'i-s1-a2-by-path');
        s1.a1 = await readerPage(vis.page, u(S.A.path, `/issue/view/${a1}`), 'i-s1-a1-page');
        s1.aArchive = await archive(vis.page, S.A.path, 'i-s1-a-archive');
        s1.a2Article = await article(vis.page, S.A.path, a2art.id, 'i-s1-a2-article');
        s1.noIssueId = await readerPage(vis.page, u(S.A.path, '/issue/view/99999999'), 'i-s1-a-noissue-id');
        s1.noIssuePath = await readerPage(vis.page, u(S.A.path, '/issue/view/nosuchpath'), 'i-s1-a-noissue-path');
        s1.qHome = await home(vis.page, S.Q.path, 'i-s1-q-home');
        s1.q2 = await readerPage(vis.page, u(S.Q.path, `/issue/view/${q2}`), 'i-s1-q2-page', {press: true});
        s1.q1 = await readerPage(vis.page, u(S.Q.path, `/issue/view/${q1}`), 'i-s1-q1-page', {press: true});
        s1.qArchive = await archive(vis.page, S.Q.path, 'i-s1-q-archive');
        // A's reader, signed in: the "&" issue page and an address naming no issue
        await signIn(rdr.page, `${t}ard`, {contextPath: S.A.path}); await idle(rdr.page);
        s1.rdA2 = await readerPage(rdr.page, u(S.A.path, `/issue/view/${a2}`), 'i-s1-rd-a2', {press: true});
        s1.rdNoIssue = await readerPage(rdr.page, u(S.A.path, '/issue/view/99999999'), 'i-s1-rd-noissue-id');
        s1.rdCurrent = await current(rdr.page, S.A.path, 'i-s1-rd-current');
        facts('s1', s1);
        await loc(vis.page, 'issue page: the DOI link', vis.page.locator('.pub_id.doi a'));

        // the theme in use (the incidental read Default; the fleet's journals arrive on it)
        facts('theme', {A: sql(app, `select setting_value from journal_settings where journal_id=${S.A.id} and setting_name='themePluginPath'`)});
        if (s1.a2ById.ids?.some((x) => /&amp;/.test(x.hrefAttr || ''))) {
            note('issue page DOI line: `.pub_id.doi a` getAttribute("href") returns the decoded attribute, so a double-escaped `&amp;amp;` in the markup reads `&amp;` there; read the raw HTML through `page.request.get()` for the markup itself. doi.org and nbn-resolving.de answered by a `context.route()` stub let a pressed identifier link be read as the URL the browser requests.');
        }
    } finally {
        try { facts('serverLog', [S.A.path, S.Q.path, S.N.path].map((c) => slog.since(from, {only: `/${c}/`}))); } catch (e) { facts('serverLog', `error ${flat(e.message, 200)}`); }
        await mgr.close(); await vis.close(); await rdr.close();
    }
});
