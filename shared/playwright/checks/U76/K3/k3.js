// U76 claim check, chunk K3 — Eidos's issue page, the current issue, the
// archive and the galley viewers: spec lines 290–326 (Rules 22–27), 423–429
// (Rule 38), Settings bullets 6–7, 17 and 22, register A19–A24.
// docs/process/briefs/claim-check.md; brief .reports/U76/brief-cc-K3.md.
//
// One process, all three apps; OJS does the drive, OMP and OPS (and OJS's
// `publicknowledge`, on the Default Theme) get the read-only control
// (`control`): the signed-out "Current" / "Archives" addresses.
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U76 PROBE_FEATURE=U76 PROBE_AGENT=ccK3 node bin/probe.js all shared/playwright/checks/U76/K3/k3.js
//   PROBE_RUN=r2 …                                  (the second run: new scratch journals, its own files)
//   PHASES=seed,deftheme,… re-runs named phases on the run's saved state.
//
// Other parts it needs: the OJS page objects PublishSchedulePages.js and
// shared WorkflowPage.js (the second version, made on screen), the OJS
// fixtures article.pdf, article.html and profile-image-400.png, and the kit.
// State between phases: outFile('scratch.json') (`scratch-<run>-ojs.json`
// in .reports/U76/ccK3/), written by `seed` (and `versions`) and read by
// every later phase. No other script.
//
// Phases (OJS, in order): seed, deftheme, switch, issue, galley, current,
//   listings, toc, archive, versions, v1def, paid, issn, a19, leave;
//   (all apps) control.
// No assertions: every screen is recorded with screen()/shot(); the console
// lines and the fact-* records carry what the report cites.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, drainJobs, serverLog} =
    require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = process.env.PHASES ? process.env.PHASES.split(',') : null;
const on = (p) => !ONLY || ONLY.includes(p);
const log = (...a) => console.log('[k3]', ...a);
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const J = (o) => JSON.stringify(o);

async function sect(name, fn) {
    try { await fn(); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e.message, 900)); }
}
async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
    if (extra) s.extra = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}
const fact = (name, data) => { record(`fact-${name}`, data); log(`FACT ${name}:`, flat(J(data), 3000)); };

// ------------------------------------------------------------------ settings screens
async function openWebsite(page, app, p, top, side) {
    await page.goto(app.url(`/index.php/${p}/en/management/settings/website`));
    await idle(page);
    const tb = page.locator(`#${top}-button`).first();
    await tb.waitFor({timeout: T});
    if ((await tb.getAttribute('aria-selected')) !== 'true') { await tb.click(); await idle(page); }
    if (side) {
        const panelTop = page.locator(`[role="tabpanel"]#${top}`).first();
        const sb = panelTop.getByRole('tab', {name: side, exact: true}).first();
        await sb.waitFor({timeout: T});
        if ((await sb.getAttribute('aria-selected')) !== 'true') { await sb.click(); await idle(page); }
    }
    await sleep(500);
}
async function openTheme(page, app, p) {
    await openWebsite(page, app, p, 'appearance', 'Theme');
    const panel = page.locator('[role="tabpanel"]#theme').first();
    await panel.locator('.pkpFormField').first().waitFor({timeout: T});
    await sleep(500);
    return panel;
}
async function saveTheme(page, panel) {
    const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+\/theme/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    const saved = await page.locator('[role="status"]').filter({hasText: /Saved/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    return {status: r ? r.status() : null, saved};
}
const themeField = (panel, legend) => panel.locator('.pkpFormField').filter({hasText: legend}).first();
async function radios(field) {
    return field.locator('input[type=radio]').evaluateAll((els) => els.map((e) => ({v: e.value, label: e.closest('label') ? e.closest('label').innerText.replace(/\s+/g, ' ').trim() : null, checked: e.checked})));
}
async function setThemeRadio(page, app, C, legend, value) {
    const panel = await openTheme(page, app, C.path);
    const field = themeField(panel, legend);
    const before = await radios(field);
    await field.locator(`input[type=radio][value="${value}"]`).check();
    const sv = await saveTheme(page, panel);
    return {before, save: sv};
}

// ------------------------------------------------------------------ public-page readers
async function issueData(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const root = document.querySelector('.issue-toc');
        if (!root) return {noToc: true, main: (t(document.querySelector('main')) || t(document.body) || '').slice(0, 1500)};
        const desc = root.querySelector('.issue-toc-description');
        return {
            mainClass: (document.querySelector('main') || {}).className,
            cover: [...root.querySelectorAll('.issue-toc-cover img')].map((i) => ({src: i.getAttribute('src'), alt: i.getAttribute('alt')})),
            vol: t(root.querySelector('.issue-toc-vol')), year: t(root.querySelector('.issue-toc-year')), title: t(root.querySelector('.issue-toc-title')),
            headingTag: (root.querySelector('.issue-toc-identification') || {}).tagName,
            galleys: [...root.querySelectorAll('.issue-toc-galleys a')].map((a) => ({text: t(a), href: a.getAttribute('href'), aria: a.getAttribute('aria-label')})),
            metadata: [...root.querySelectorAll('.issue-toc-metadata')].map(t),
            description: desc ? {text: t(desc).slice(0, 600), height: Math.round(desc.getBoundingClientRect().height), open: desc.dataset.open, maxHeight: desc.style.maxHeight,
                fontSize: getComputedStyle(desc).fontSize, lineHeight: getComputedStyle(desc).lineHeight,
                buttons: [...desc.querySelectorAll('button')].map((b) => ({text: (b.textContent || '').trim(), visible: !!b.getClientRects().length && getComputedStyle(b).display !== 'none', expanded: b.getAttribute('aria-expanded')}))} : null,
            sections: [...root.querySelectorAll('.issue-toc-section')].map((s) => ({
                name: t(s.querySelector('.issue-toc-section-name')),
                articles: [...s.querySelectorAll('.article-summary')].map((a) => ({
                    title: t(a.querySelector('.article-summary-title')), authors: t(a.querySelector('.article-summary-authors')),
                    imgs: [...a.querySelectorAll('img')].map((i) => ({cls: i.className, src: i.getAttribute('src'), alt: i.getAttribute('alt')})),
                    galleyRoot: a.querySelector('.article-summary-galley-root') ? t(a.querySelector('.article-summary-galley-root')) : null,
                    buttons: [...a.querySelectorAll('button')].map((b) => t(b) || b.getAttribute('aria-label')),
                    links: [...a.querySelectorAll('a')].map((l) => ({text: t(l), href: l.getAttribute('href')})),
                    text: t(a).slice(0, 300),
                })),
            })),
            hasDOI: /DOI/.test(t(root)),
            text: t(root).slice(0, 2500),
            afterToc: root.parentElement ? [...root.parentElement.children].filter((c) => c !== root).map((c) => t(c).slice(0, 200)) : [],
        };
    });
}
async function articleSummaries(page, scope = 'body') {
    return page.evaluate((sel) => [...document.querySelectorAll(`${sel} .article-summary`)].map((a) => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        return {section: t(a.querySelector('.article-summary-section')), title: t(a.querySelector('.article-summary-title')), authors: t(a.querySelector('.article-summary-authors')),
            text: t(a).slice(0, 300), imgs: a.querySelectorAll('img').length, galleyRoot: a.querySelector('.article-summary-galley-root') ? t(a.querySelector('.article-summary-galley-root')) : null};
    }), scope);
}
/** The Default Theme's issue table of contents (issue_toc.tpl), for the comparisons. */
async function defIssueData(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const root = document.querySelector('.obj_issue_toc') || document.querySelector('.page_issue') || document.body;
        return {
            text: t(root).slice(0, 2500),
            pubid: [...root.querySelectorAll('.pub_id, .doi')].map(t),
            galleys: [...root.querySelectorAll('.galleys a, .galleys_links a')].map((a) => ({text: t(a), href: a.getAttribute('href')})),
            articles: [...root.querySelectorAll('.obj_article_summary')].map((a) => ({title: t(a.querySelector('.title')), authors: t(a.querySelector('.authors')), pages: t(a.querySelector('.pages')), galleys: [...a.querySelectorAll('a.obj_galley_link')].map(t)})),
            viewAll: [...document.querySelectorAll('a')].filter((a) => /View All Issues/.test(a.innerText)).map((a) => a.getAttribute('href')),
        };
    });
}
async function archiveData(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const main = document.querySelector('main');
        const items = [...document.querySelectorAll('.page-issues-items > li')];
        const pag = document.querySelector('nav.pagination');
        return {
            mainClass: main ? main.className.replace(/\s+/g, ' ').trim() : null,
            h1: t(document.querySelector('h1')),
            showing: t(document.querySelector('.page-issues-showing')),
            showingHTML: (document.querySelector('.page-issues-showing') || {}).innerHTML,
            notice: t(document.querySelector('main .notice, main [class*="notice"]')),
            count: items.length,
            items: items.slice(0, 30).map((li) => {
                const a = li.querySelector('a.page-issues-item-link');
                const r = li.getBoundingClientRect();
                return {text: t(li).slice(0, 300), href: a ? a.getAttribute('href') : null, aria: a ? a.getAttribute('aria-label') : null,
                    imgs: [...li.querySelectorAll('img')].map((i) => i.getAttribute('src')), svgs: li.querySelectorAll('svg').length,
                    w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top + window.scrollY)};
            }),
            pagination: pag ? {aria: pag.getAttribute('aria-label'), links: [...pag.querySelectorAll('a, span')].map((a) => ({tag: a.tagName, text: t(a), aria: a.getAttribute('aria-label'), href: a.getAttribute('href'), disabled: a.getAttribute('disabled'), current: a.getAttribute('aria-current')}))} : null,
            mainText: t(main).slice(0, 2000),
        };
    });
}
async function headerFooter(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        return {
            pubids: t(document.querySelector('.header-desktop-pubids')),
            header: t(document.querySelector('header.header-desktop') || document.querySelector('header')),
            footerDescription: t(document.querySelector('.footer-description')),
            footer: t(document.querySelector('footer.footer') || document.querySelector('footer')),
        };
    });
}
async function menuPress(page, label) {
    // the primary menu's entry in the desktop header (Rule 6): pressed by its exact name
    const l = page.locator('header.header-desktop nav').getByRole('link', {name: label, exact: true}).first();
    const n = await l.count();
    if (!n) return {found: false};
    const href = await l.getAttribute('href');
    await l.click();
    await page.waitForLoadState('domcontentloaded');
    await idle(page);
    return {found: true, href, url: page.url()};
}
/** Press a link and record what follows: a download (Content-Disposition) or the page landed on. */
async function pressAndSee(page, link, app) {
    const downloads = [];
    const onDl = (d) => downloads.push({url: d.url(), file: d.suggestedFilename()});
    page.on('download', onDl);
    const responses = [];
    const onResp = (r) => { if (r.request().resourceType() === 'document' || /download|view/.test(r.url())) responses.push({url: r.url(), status: r.status(), cd: r.headers()['content-disposition'] || null, ct: r.headers()['content-type'] || null}); };
    page.on('response', onResp);
    const lg = serverLog(app); const from = lg.mark();
    const href = await link.getAttribute('href');
    const before = page.url();
    await link.click();
    await sleep(6000);
    await idle(page).catch(() => {});
    page.off('download', onDl); page.off('response', onResp);
    let logLines = [];
    try { logLines = lg.since(from).slice(0, 12); } catch (e) { logLines = [`log read failed: ${e.message}`]; }
    return {href, before, after: page.url(), downloads, responses: responses.slice(0, 12), serverLog: logLines};
}

// ------------------------------------------------------------------ scratch journals
async function makeContext(app, spec) {
    let res;
    try { res = await app.api.createContext({...spec, plugins: {...(spec.plugins || {}), eidostheme: {enabled: true}}}); res.eidosSeeded = true; } catch (e) {
        log('seed with eidostheme refused:', flat(e.message, 300));
        res = await app.api.createContext(spec); res.eidosSeeded = false;
    }
    return res;
}
const userSet = (t) => [
    {username: `${t}mgr`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
    {username: `${t}rdr`, roles: ['reader'], givenName: 'Rex', familyName: 'Reader'},
    {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
];
const dayStr = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const LONG_DESC = '<p>K3 issue description, first paragraph. ' + 'This issue gathers work on tides, reefs and the long coastlines of the north. '.repeat(16) + '</p><p>Second paragraph, the last words: K3 DESCRIPTION END.</p>';

// ------------------------------------------------------------------ the drive
forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const STATE = outFile('scratch.json');
    const S = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 2));

    // ================================================================ control (all apps, read only)
    if (on('control')) await sect('control', async () => {
        const {page, close} = await launch(app);
        try {
            const out = {};
            for (const [k, p] of [['current', 'issue/current'], ['archive', 'issue/archive']]) {
                const r = await page.goto(app.url(`/index.php/${app.contextPath}/en/${p}`));
                await idle(page);
                const s = await snap(page, `ctl-${k}-pk-visitor`);
                out[k] = {status: r ? r.status() : null, url: page.url(), title: s.title, main: flat(s.text && s.text.main, 400),
                    eidos: await page.locator('.issue-toc, .page-issues, header.header-desktop').count()};
            }
            fact('control', out);
        } finally { await close(); }
    });
    if (!isOJS) return;

    // ================================================================ seed
    if (on('seed')) await sect('seed', async () => {
        for (const k of Object.keys(S)) delete S[k];
        const mk = async (key, prefix, extra) => {
            const t = tag(prefix);
            const spec = {tag: t, users: userSet(t), ...extra, context: {name: `K3 ${key} ${t}`, acronym: `K3${key}`, ...(extra.context || {})}};
            const r = await makeContext(app, spec);
            S[key] = {tag: t, path: r.path, id: r.contextId, eidosSeeded: r.eidosSeeded, issues: r.issues, categories: r.categories};
            log(`seeded ${key}: ${r.path} id=${r.contextId} eidosSeeded=${r.eidosSeeded} issues=${J(r.issues)}`);
            return r;
        };
        // I: the issue journal: issue DOIs, ISSNs, two sections, a full-issue PDF, a cover
        await mk('I', 'u76k3i', {
            printIssn: '0378-5955', onlineIssn: '2049-3630',
            enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication', 'issue'], doiCreationTime: 'publication',
            sections: [{title: 'Articles', abbrev: 'ART'}, {title: 'Reviews', abbrev: 'REV'}],
            categories: [{path: 'k3cat', title: 'K3 Category'}],
            issues: [
                {volume: 1, number: 1, year: 2024, published: true, datePublished: '2024-05-01'},
                {volume: 2, number: 3, year: 2025, published: true, datePublished: '2025-06-01',
                    coverImage: {file: 'profile-image-400.png', altText: 'K3 issue cover'},
                    galleys: [{label: 'Full Issue PDF', file: 'article.pdf'}]},
            ],
        });
        // Z: no published issue
        await mk('Z', 'u76k3z', {});
        // R: 27 published issues, "Items per page" 25, odd ones with a cover
        const issuesR = [];
        for (let n = 1; n <= 27; n++) issuesR.push({volume: Math.ceil(n / 4), number: n, year: 1999 + n, published: true, datePublished: dayStr(1999 + n, 4, 2),
            ...(n % 2 ? {coverImage: {file: 'profile-image-400.png', altText: `R cover ${n}`}} : {})});
        await mk('R', 'u76k3r', {itemsPerPage: 25, issues: issuesR});
        // P: subscriptions, "Purchase Article" CAD 5
        await mk('P', 'u76k3p', {
            publishingMode: 'subscription',
            payments: {enabled: true, currency: 'CAD', paymentPluginName: 'ManualPayment', manualInstructions: 'K3 pay by cheque.', purchaseArticleFee: 5, purchaseIssueFee: 7},
            issues: [{volume: 1, number: 1, year: 2025, published: true, accessStatus: 'subscription'}],
        });
        save();

        // I's articles: three in Articles (one with a cover, one with a Data Set galley), two in Reviews; V with PDF + HTML (the versions)
        const issueI = {volume: 2, number: 3, year: 2025};
        const sub = async (C, i, title, extra) => app.api.createSubmission({tag: `${C.tag}s${i}`, context: C.path, submitter: `${C.tag}au`, title,
            submitted: true, published: true, ...extra});
        const arts = [];
        arts.push(await sub(S.I, 0, 'K3 Tides Article', {issue: issueI, section: 'ART', categories: ['k3cat'], galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-06-01'}));
        arts.push(await sub(S.I, 1, 'K3 Reefs Article', {issue: issueI, section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'Data', file: 'article.pdf', genre: 'Data Set'}],
            coverImage: {file: 'profile-image-400.png', altText: 'K3 article cover'}, datePublished: '2025-06-02'}));
        arts.push(await sub(S.I, 2, 'K3 Versions Article', {issue: issueI, section: 'ART', galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}], datePublished: '2025-06-03'}));
        arts.push(await sub(S.I, 3, 'K3 Coastline Review', {issue: issueI, section: 'REV', categories: ['k3cat'], galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-06-04'}));
        arts.push(await sub(S.I, 4, 'K3 Harbour Review', {issue: issueI, section: 'REV', galleys: [{label: 'PDF', file: 'article.pdf'}], datePublished: '2025-06-05'}));
        S.I.articles = arts.map((a) => ({id: a.submissionId, pub: a.publicationId, galleys: a.galleys}));
        // P's article
        const pa = await sub(S.P, 0, 'K3 Paid Article', {issue: {volume: 1, number: 1, year: 2025}, galleys: [{label: 'PDF', file: 'article.pdf'}]});
        S.P.articles = [{id: pa.submissionId, pub: pa.publicationId, galleys: pa.galleys}];
        save();

        // what no key sets: page numbers, the Reviews section's "Omit author names…", the issue's title and description
        const pubIds = S.I.articles.map((a) => a.pub || sql(app, `SELECT current_publication_id FROM submissions WHERE submission_id = ${a.id}`));
        pubIds.forEach((pid, k) => {
            sql(app, `DELETE FROM publication_settings WHERE publication_id = ${pid} AND setting_name = 'pages'`);
            sql(app, `INSERT INTO publication_settings (publication_id, locale, setting_name, setting_value) VALUES (${pid}, '', 'pages', '${11 + k * 10}-${20 + k * 10}')`);
        });
        sql(app, `UPDATE sections SET hide_author = 1 WHERE journal_id = ${S.I.id} AND section_id IN (SELECT section_id FROM section_settings WHERE setting_name = 'abbrev' AND setting_value = 'REV')`);
        const cur = (S.I.issues || []).find((x) => String(x.number) === '3');
        S.I.issueId = cur && cur.id;
        S.I.issue1Id = ((S.I.issues || []).find((x) => String(x.number) === '1') || {}).id;
        if (cur) {
            sql(app, `DELETE FROM issue_settings WHERE issue_id = ${cur.id} AND locale = 'en' AND setting_name IN ('description', 'title')`);
            sql(app, `INSERT INTO issue_settings (issue_id, locale, setting_name, setting_value) VALUES (${cur.id}, 'en', 'description', '${LONG_DESC}'), (${cur.id}, 'en', 'title', 'K3 Coasts Issue')`);
            sql(app, `UPDATE issues SET show_title = 1 WHERE issue_id = ${cur.id}`);
        }
        // a one-line description on R's newest issue (Rule 22's "Read More" at the short end)
        const rLast = (S.R.issues || []).find((x) => String(x.number) === '27');
        if (rLast) {
            sql(app, `DELETE FROM issue_settings WHERE issue_id = ${rLast.id} AND locale = 'en' AND setting_name = 'description'`);
            sql(app, `INSERT INTO issue_settings (issue_id, locale, setting_name, setting_value) VALUES (${rLast.id}, 'en', 'description', '<p>R one-line description.</p>')`);
            S.R.lastIssueId = rLast.id;
            sql(app, `DELETE FROM issue_settings WHERE issue_id = ${rLast.id} AND locale = 'en' AND setting_name = 'title'`);
            sql(app, `INSERT INTO issue_settings (issue_id, locale, setting_name, setting_value) VALUES (${rLast.id}, 'en', 'title', 'R Last Title')`);
            sql(app, `UPDATE issues SET show_title = 1 WHERE issue_id = ${rLast.id}`);
        }
        S.I.issueDoi = sql(app, `SELECT d.doi FROM issues i LEFT JOIN dois d ON d.doi_id = i.doi_id WHERE i.issue_id = ${S.I.issueId}`);
        save();
        await drainJobs(app).catch((e) => log('drainJobs', e.message));
        log('seed state', J(Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.path]))), 'issueDoi', S.I.issueDoi);
    });
    const I = S.I, Z = S.Z, R = S.R, P = S.P;
    if (!I) { log('no state: run the seed phase first'); return; }
    const mgr = (C) => `${C.tag}mgr`;

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: page.url(), at: Date.now()}); await d.accept().catch(() => {}); });
    const asUser = async (u) => { await signIn(page, u); await idle(page); };
    const visitor = async () => { await signOut(page).catch(() => {}); };
    const go = async (C, p) => { const r = await page.goto(app.url(`/index.php/${C.path}/en/${p}`)); await idle(page); return r ? r.status() : null; };
    try {
        // ============================================================ deftheme: the Default Theme's pages, for A19–A24's comparisons
        if (on('deftheme')) await sect('deftheme', async () => {
            await visitor();
            const out = {};
            out.issueStatus = await go(I, `issue/view/${I.issueId}`);
            await snap(page, 'dt-01-I-issue-default-visitor');
            out.issue = await defIssueData(page);
            const gl = page.locator('a.obj_galley_link').filter({hasText: 'Full Issue PDF'}).first();
            out.fullIssue = (await gl.count()) ? await pressAndSee(page, gl, app) : {absent: true};
            await snap(page, 'dt-02-I-full-issue-pressed-default');
            out.fullIssue.viewerFrame = await page.locator('iframe').count();
            await go(I, '');
            await snap(page, 'dt-03-I-home-default-visitor');
            out.home = await defIssueData(page);
            await go(P, `article/view/${P.articles[0].id}`);
            await snap(page, 'dt-04-P-article-default-visitor');
            out.paidArticle = await page.evaluate(() => [...document.querySelectorAll('a.obj_galley_link')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), cls: a.className})));
            await go(P, 'issue/current');
            await snap(page, 'dt-05-P-issue-default-visitor');
            out.paidIssue = await page.evaluate(() => [...document.querySelectorAll('a.obj_galley_link')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), cls: a.className})));
            const defSummaries = () => page.evaluate(() => [...document.querySelectorAll('.obj_article_summary')].map((a) => ({title: (a.querySelector('.title') || {}).innerText, authors: a.querySelector('.authors') ? a.querySelector('.authors').innerText.trim() : null, pages: a.querySelector('.pages') ? a.querySelector('.pages').innerText.trim() : null})));
            await go(I, 'catalog/category/k3cat');
            await snap(page, 'dt-07-I-category-default-visitor');
            out.category = await defSummaries();
            await go(I, 'search/search?query=K3');
            await snap(page, 'dt-08-I-search-default-visitor');
            out.search = await page.evaluate(() => [...document.querySelectorAll('.search_results > li, .obj_article_summary')].map((a) => a.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)));
            await go(R, 'issue/archive');
            await snap(page, 'dt-06-R-archive-default-visitor');
            out.archive = await page.evaluate(() => [...document.querySelectorAll('.issues_archive > li, .obj_issue_summary')].map((e) => (e.querySelector('h2, .title') || e).innerText.replace(/\s+/g, ' ').trim()).slice(0, 30));
            fact('deftheme', out);
        });

        // ============================================================ switch: choose Eidos on every scratch journal
        if (on('switch')) await sect('switch', async () => {
            for (const key of ['I', 'Z', 'R', 'P']) {
                const C = S[key];
                await asUser(mgr(C));
                if (!C.eidosSeeded) {
                    await openWebsite(page, app, C.path, 'plugins');
                    const row = page.locator('tr.gridRow').filter({hasText: /Eidos/}).first();
                    await row.waitFor({timeout: T});
                    await row.locator('input[type=checkbox]').first().check();
                    await idle(page); await sleep(800);
                }
                const panel = await openTheme(page, app, C.path);
                await panel.locator('select').first().selectOption('eidos');
                await sleep(1000); await idle(page);
                const r = await saveTheme(page, panel);
                const p2 = await openTheme(page, app, C.path);
                const toc = await radios(themeField(p2, 'Issue Table of Contents'));
                const arch = await radios(themeField(p2, 'Issue Archives'));
                if (key === 'I') {
                    await snap(page, 'sw-I-theme-after-save');
                    await loc(page, 'Theme tab (Eidos): the "Issue Table of Contents" field', themeField(p2, 'Issue Table of Contents'));
                    await loc(page, 'Theme tab (Eidos): the "Issue Archives" field', themeField(p2, 'Issue Archives'));
                }
                fact(`switch-${key}`, {save: r, issueToc: toc, issueArchives: arch});
            }
            await visitor();
        });

        // ============================================================ issue: Rule 22, 23 (issue page), A20, A21
        if (on('issue')) await sect('issue', async () => {
            await visitor();
            const st = await go(I, `issue/view/${I.issueId}`);
            const revealState = async () => page.evaluate(() => { const x = document.querySelector('.issue-toc-description'); return x ? {open: x.dataset.open, maxHeight: x.style.maxHeight, h: x.clientHeight, button: getComputedStyle(x.querySelector('.reveal-link')).display} : null; });
            const atLoad = await revealState();
            const s = await snap(page, 'is-01-I-issue-eidos-visitor');
            const afterSnap = await revealState();
            const d = await issueData(page);
            await loc(page, 'Issue page (Eidos): the table of contents', page.locator('.issue-toc'));
            await loc(page, 'Issue page (Eidos): the full-issue galley link', page.locator('.issue-toc-galleys a.issue-galley'));
            await loc(page, 'Issue page (Eidos): an article summary', page.locator('.issue-toc-article .article-summary'));
            await loc(page, 'Issue page (Eidos): "Read More"', page.locator('.issue-toc-description').getByRole('button', {name: 'Read More'}));
            // "Read More": pressed alone
            const rm = page.locator('.issue-toc-description').getByRole('button', {name: 'Read More'}).first();
            let after = null;
            const rmVisible = await rm.isVisible().catch(() => false);
            if (await rm.isVisible().catch(() => false)) {
                await rm.click(); await sleep(800);
                after = await issueData(page);
                await snap(page, 'is-02-I-issue-read-more-pressed');
            }
            const rmVisibleAfterPress = await rm.isVisible().catch(() => false);
            const order = await page.evaluate(() => {
                const r = document.querySelector('.issue-toc-header');
                return r ? [...r.querySelectorAll('.issue-toc-header-top, .issue-toc-metadata, .issue-toc-description')].map((e) => e.className.replace(/\s+/g, ' ').trim().slice(0, 60)) : null;
            });
            // the older issue (no cover, no description, no galley): the cut description's control at the empty end
            await go(I, `issue/view/${I.issue1Id}`);
            await snap(page, 'is-03-I-issue1-eidos-visitor');
            const d1 = await issueData(page);
            // R's newest: a one-line description
            await go(R, `issue/view/${R.lastIssueId}`);
            await snap(page, 'is-04-R-issue27-eidos-visitor');
            const d27 = await issueData(page);
            fact('issue', {status: st, title: s.title, atLoad, afterSnap, rmVisible, rmVisibleAfterPress, data: d, afterReadMore: after && after.description, order, issueDoi: I.issueDoi, issue1: d1, r27: d27});
        });

        // ============================================================ galley: the full-issue PDF (Rule 24, A22)
        if (on('galley')) await sect('galley', async () => {
            await visitor();
            await go(I, `issue/view/${I.issueId}`);
            const gl = page.locator('.issue-toc-galleys a.issue-galley').first();
            const res = (await gl.count()) ? await pressAndSee(page, gl, app) : {absent: true};
            await snap(page, 'gl-01-I-full-issue-pressed-eidos');
            res.iframes = await page.locator('iframe').count();
            res.title = await page.title();
            // the viewer's address typed directly (the link's own href)
            if (res.href) {
                const lg = serverLog(app); const from = lg.mark();
                const resp = await page.request.get(app.url(res.href.replace(/^https?:\/\/[^/]+/, ''))).catch((e) => ({err: e.message}));
                res.direct = resp.err ? resp : {status: resp.status(), cd: resp.headers()['content-disposition'] || null, ct: resp.headers()['content-type'] || null};
                try { res.directLog = lg.since(from).slice(0, 8); } catch (e) { res.directLog = [e.message]; }
            }
            fact('galley', res);
        });

        // ============================================================ current: Rule 24 (both ends), the menu entry pressed
        if (on('current')) await sect('current', async () => {
            await visitor();
            const out = {};
            for (const [k, C] of [['I', I], ['Z', Z]]) {
                await go(C, '');
                const menu = await page.evaluate(() => [...document.querySelectorAll('header.header-desktop nav a')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')})));
                const pr = await menuPress(page, 'Current');
                const s = await snap(page, `cu-${k}-current-pressed-visitor`);
                out[k] = {menu, press: pr, title: s.title, main: flat(s.text && s.text.main, 600), notice: await page.locator('main .notice, [class*="notice"]').allInnerTexts().catch(() => []),
                    h1: await page.locator('h1').allInnerTexts(), isIssue: await page.locator('.issue-toc').count()};
            }
            await loc(page, 'Current issue (Eidos, none published): the page heading', page.locator('h1'));
            // signed in as the journal's reader: the same?
            await asUser(`${Z.tag}rdr`);
            await go(Z, 'issue/current');
            const s2 = await snap(page, 'cu-Z-current-reader');
            out.Zreader = {title: s2.title, main: flat(s2.text && s2.text.main, 300)};
            await visitor();
            fact('current', out);
        });

        // ============================================================ listings: Rule 23 on the category page, search, home (A21)
        if (on('listings')) await sect('listings', async () => {
            await visitor();
            const out = {};
            out.catStatus = await go(I, 'catalog/category/k3cat');
            await snap(page, 'li-01-I-category-visitor');
            out.category = await articleSummaries(page);
            out.searchStatus = await go(I, 'search/search?query=K3');
            await snap(page, 'li-02-I-search-visitor');
            out.search = await articleSummaries(page);
            out.searchMain = flat(await page.locator('main').innerText().catch(() => ''), 600);
            await go(I, '');
            await snap(page, 'li-03-I-home-visitor');
            out.home = await articleSummaries(page);
            fact('listings', out);
        });

        // ============================================================ toc: "Issue Table of Contents" (Rule 27; Settings bullet 6), every choice
        if (on('toc')) await sect('toc', async () => {
            const out = {};
            for (const v of ['galleys', 'covers', 'none']) {
                await asUser(mgr(I));
                const sv = await setThemeRadio(page, app, I, 'Issue Table of Contents', v);
                await visitor();
                await go(I, `issue/view/${I.issueId}`);
                await snap(page, `tc-${v}-issue-visitor`);
                const ip = await issueData(page);
                await go(I, '');
                await snap(page, `tc-${v}-home-visitor`);
                const blk = await page.evaluate(() => {
                    const b = document.querySelector('section.homepage-block-issue-toc');
                    if (!b) return null;
                    return [...b.querySelectorAll('.article-summary')].map((a) => ({title: (a.querySelector('.article-summary-title') || {}).innerText, imgs: a.querySelectorAll('img').length,
                        galleyRoot: a.querySelector('.article-summary-galley-root') ? a.querySelector('.article-summary-galley-root').innerText.replace(/\s+/g, ' ').trim() : null}));
                });
                let menu = null;
                if (v === 'galleys') {
                    // the "Download" of the Versions article (a PDF and an HTML galley): a button, pressed alone;
                    // the Tides article's (one PDF): a link, pressed alone
                    await go(I, `issue/view/${I.issueId}`);
                    const art = page.locator('.issue-toc-article').filter({hasText: 'K3 Versions Article'}).first();
                    const btn = art.locator('.article-summary-galley-root').getByRole('button', {name: 'Download'}).first();
                    menu = {};
                    if (await btn.count()) {
                        await loc(page, 'Issue page (Eidos, galleys): a two-galley article\'s "Download" button', btn);
                        await btn.click(); await sleep(800);
                        menu.two = await page.evaluate(() => [...document.querySelectorAll('.article-summary-galley-root a, [role="menu"] a, [role="menuitem"]')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), vis: !!a.getClientRects().length})));
                        await snap(page, 'tc-galleys-download-open');
                    }
                    await go(I, `issue/view/${I.issueId}`);
                    const one = page.locator('.issue-toc-article').filter({hasText: 'K3 Tides Article'}).first().locator('.article-summary-galley-root').getByRole('link', {name: 'Download'}).first();
                    if (await one.count()) {
                        await loc(page, 'Issue page (Eidos, galleys): a one-galley article\'s "Download" link', one);
                        menu.one = await pressAndSee(page, one, app);
                        menu.one.landed = await page.evaluate(() => ({bar: !!document.querySelector('header.page-galley-header'), title: document.title}));
                        await snap(page, 'tc-galleys-one-download-pressed');
                    }
                }
                out[v] = {save: sv, issuePage: ip.sections, block: blk, downloadMenu: menu};
            }
            fact('toc', out);
        });

        // ============================================================ archive: Rules 25, 26 (Settings bullet 7), both ends
        if (on('archive')) await sect('archive', async () => {
            await visitor();
            const out = {};
            await go(R, '');
            out.menuPress = await menuPress(page, 'Archives');
            await snap(page, 'ar-01-R-archive-default-visitor');
            out.default = await archiveData(page);
            await loc(page, 'Archive (Eidos): an entry', page.locator('.page-issues-items > li').first());
            await loc(page, 'Archive (Eidos): the page links', page.locator('nav.pagination'));
            // page 2 by its page link, pressed alone
            const p2 = page.locator('nav.pagination').getByRole('link', {name: 'Goto 2', exact: true}).first();
            if (await p2.count()) {
                await p2.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
                await snap(page, 'ar-02-R-archive-page2-visitor');
                out.page2 = await archiveData(page);
                // "Back" on page 2
                const back = page.locator('nav.pagination a').filter({hasText: 'Back'}).first();
                if (await back.count()) { out.backHref = await back.getAttribute('href'); await back.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.afterBack = page.url(); }
            }
            // "Next" on page 1 (pressed alone), and "Back" on page 1 (disabled?)
            await go(R, 'issue/archive');
            const nx = page.locator('nav.pagination a').filter({hasText: 'Next'}).first();
            out.nextHref = await nx.getAttribute('href').catch(() => null);
            out.backOnPage1 = await page.locator('nav.pagination a').filter({hasText: 'Back'}).first().evaluate((a) => ({href: a.getAttribute('href'), disabled: a.getAttribute('disabled'), tabindex: a.tabIndex})).catch(() => null);
            if (await nx.count()) { await nx.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); out.afterNext = page.url(); }
            // an entry pressed
            await go(R, 'issue/archive');
            const first = page.locator('.page-issues-items > li a.page-issues-item-link').first();
            out.entryHref = await first.getAttribute('href');
            await first.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
            out.entryLanded = {url: page.url(), toc: await page.locator('.issue-toc').count()};
            for (const v of ['covers', 'list', 'default']) {
                await asUser(mgr(R));
                out[`save-${v}`] = await setThemeRadio(page, app, R, 'Issue Archives', v);
                await visitor();
                await go(R, 'issue/archive');
                await snap(page, `ar-03-R-archive-${v}-visitor`);
                out[v] = await archiveData(page);
            }
            // none published
            await go(Z, '');
            out.Zmenu = await menuPress(page, 'Archives');
            await snap(page, 'ar-04-Z-archive-visitor');
            out.Z = await archiveData(page);
            fact('archive', out);
        });

        // ============================================================ versions: Rule 38, A23 (a second version made on screen)
        if (on('versions')) await sect('versions', async () => {
            const V = I.articles[2];
            if (!I.v2) {
                const {PublishScreen} = require(path.resolve(__dirname, '../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js'));
                await asUser(mgr(I));
                const pub = new PublishScreen(page, I.path);
                await pub.gotoWorkflow(V.id);
                const dialog = await pub.openCreateVersionDialog();
                const newId = await pub.confirmVersionDialog(dialog);
                await idle(page); await sleep(1500);
                await snap(page, 'vs-01-new-version-made');
                // publish the shown version: the panel, then the confirmation
                const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
                const panel = await pub.pressPublish({or: confirm});
                if (panel) {
                    await pub.fillVersionDetails(panel);
                    await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
                }
                await confirm.waitFor({timeout: 30_000});
                const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.ok(), {timeout: 30_000});
                await confirm.getByRole('button', {name: 'Publish', exact: true}).click();
                await published;
                await idle(page);
                await snap(page, 'vs-02-new-version-published');
                I.v2 = newId; save();
            }
            const pubs = sql(app, `SELECT publication_id, status, version_major, version_minor FROM publications WHERE submission_id = ${V.id} ORDER BY publication_id`).split('\n');
            const gals = sql(app, `SELECT g.galley_id, g.publication_id, g.label, g.url_path FROM publication_galleys g JOIN publications p ON p.publication_id = g.publication_id WHERE p.submission_id = ${V.id} ORDER BY g.galley_id`).split('\n');
            await visitor();
            const out = {pubs, gals, v1: I.articles[2].pub, v2: I.v2};
            const v1 = Number(String(pubs[0]).split('|')[0]), v2 = Number(String(pubs[pubs.length - 1]).split('|')[0]);
            const readGalley = async (name) => {
                await snap(page, name);
                return page.evaluate(() => {
                    const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
                    const h = document.querySelector('header.page-galley-header');
                    return {url: location.href, title: document.title, eidosBar: !!h,
                        back: h ? {href: (h.querySelector('.page-galley-backlink') || {}).href, sr: t(h.querySelector('.page-galley-backlink .sr-only'))} : null,
                        h1: h ? {text: t(h.querySelector('h1')), ariaHidden: (h.querySelector('h1') || {getAttribute: () => null}).getAttribute('aria-hidden')} : null,
                        download: h && h.querySelector('.page-galley-download') ? {text: t(h.querySelector('.page-galley-download')), href: h.querySelector('.page-galley-download').getAttribute('href')} : null,
                        notice: t(document.querySelector('.page-galley-notice')), noticeLinks: [...document.querySelectorAll('.page-galley-notice a')].map((a) => a.getAttribute('href')),
                        iframes: [...document.querySelectorAll('iframe')].map((f) => f.getAttribute('src')).slice(0, 3)};
                });
            };
            // each version's article page, then its galleys pressed from its "Download" (by the link the page offers)
            for (const [k, pid, addr] of [['v2', v2, `article/view/${V.id}`], ['v1', v1, `article/view/${V.id}/version/${v1}`]]) {
                await go(I, addr);
                await snap(page, `vs-${k}-article-visitor`);
                const links = await page.evaluate(() => [...document.querySelectorAll('a.galley-link')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})));
                const notice = flat(await page.locator('.notice, [class*="notice"]').allInnerTexts().catch(() => []).then((x) => x.join(' | ')), 300);
                out[`${k}-article`] = {links, notice};
                for (const lab of ['PDF', 'HTML']) {
                    await go(I, addr);
                    const dl = page.locator('button').filter({hasText: /^\s*Download\s*$/}).first();
                    if (await dl.count()) { await dl.click(); await sleep(700); }
                    const a = page.locator('a.galley-link').filter({hasText: new RegExp(`^\\s*${lab}\\s*$`)}).first();
                    if (!(await a.count())) { out[`${k}-${lab}`] = {noLink: true}; continue; }
                    const pr = await pressAndSee(page, a, app);
                    out[`${k}-${lab}`] = {pressedHref: pr.href, press: {after: pr.after, responses: pr.responses.filter((r) => /index\.php/.test(r.url)).slice(0, 4), serverLog: pr.serverLog}, ...(await readGalley(`vs-${k}-${lab}-galley-visitor`))};
                    if (lab === 'PDF' && k === 'v2') {
                        await loc(page, 'Galley viewer (Eidos): the bar', page.locator('header.page-galley-header'));
                        await loc(page, 'Galley viewer (Eidos): the back arrow', page.locator('a.page-galley-backlink'));
                        await loc(page, 'Galley viewer (Eidos): "Download"', page.locator('a.page-galley-download'));
                        await loc(page, 'Galley viewer (Eidos): the notice', page.locator('.page-galley-notice'));
                    }
                }
            }
            // the version addresses of each galley typed directly (the Default Theme's link shape)
            for (const g of gals) {
                const [gid, gpid, glabel] = g.split('|');
                const st = await go(I, `article/view/${V.id}/version/${gpid}/${gid}`);
                out[`direct-${gpid}-${glabel}`] = {status: st, ...(await readGalley(`vs-direct-${gpid === String(v1) ? 'v1' : 'v2'}-${glabel}`))};
            }
            // the back arrow and "Download" pressed on the current PDF
            await go(I, `article/view/${V.id}`);
            const dl = page.locator('button').filter({hasText: /^\s*Download\s*$/}).first();
            if (await dl.count()) { await dl.click(); await sleep(700); }
            const pdf = page.locator('a.galley-link').filter({hasText: /^\s*PDF\s*$/}).first();
            if (await pdf.count()) {
                await pdf.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
                const dlink = page.locator('a.page-galley-download').first();
                out.downloadPress = (await dlink.count()) ? await pressAndSee(page, dlink, app) : {absent: true};
                await go(I, `article/view/${V.id}`);
                if (await dl.count()) { await dl.click(); await sleep(700); }
                await page.locator('a.galley-link').filter({hasText: /^\s*PDF\s*$/}).first().click();
                await page.waitForLoadState('domcontentloaded'); await idle(page);
                const back = page.locator('a.page-galley-backlink').first();
                await back.click(); await page.waitForLoadState('domcontentloaded'); await idle(page);
                out.backPress = {url: page.url()};
            }
            fact('versions', out);
        });

        // ============================================================ v1def: the earlier version's galley links under the Default Theme (the comparison), then Eidos again
        if (on('v1def')) await sect('v1def', async () => {
            const V = I.articles[2];
            const pubs = sql(app, `SELECT publication_id FROM publications WHERE submission_id = ${V.id} ORDER BY publication_id`).split('\n');
            const v1 = pubs[0];
            const choose = async (theme) => {
                await asUser(mgr(I));
                const panel = await openTheme(page, app, I.path);
                await panel.locator('select').first().selectOption(theme);
                await sleep(1000); await idle(page);
                const r = await saveTheme(page, panel);
                await visitor();
                return r;
            };
            const out = {toDefault: await choose('default')};
            await go(I, `article/view/${V.id}/version/${v1}`);
            await snap(page, 'v1d-01-v1-article-default-visitor');
            out.links = await page.evaluate(() => [...document.querySelectorAll('a.obj_galley_link')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')})));
            const a = page.locator('a.obj_galley_link').filter({hasText: 'PDF'}).first();
            if (await a.count()) {
                const pr = await pressAndSee(page, a, app);
                out.press = {href: pr.href, after: pr.after, responses: pr.responses.filter((r) => /index\.php/.test(r.url)).slice(0, 3)};
                await snap(page, 'v1d-02-v1-pdf-pressed-default');
            }
            out.toEidos = await choose('eidos');
            fact('v1def', out);
        });

        // ============================================================ paid: Settings bullet 22, A24 (subscriptions, "Purchase Article" CAD 5)
        if (on('paid')) await sect('paid', async () => {
            await visitor();
            const out = {};
            await go(P, `article/view/${P.articles[0].id}`);
            await snap(page, 'pd-01-P-article-eidos-visitor');
            const dl = page.locator('button').filter({hasText: /^\s*Download\s*$/}).first();
            if (await dl.count()) { await dl.click(); await sleep(700); await snap(page, 'pd-02-P-article-download-open'); }
            out.article = await page.evaluate(() => [...document.querySelectorAll('a.galley-link')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), aria: a.getAttribute('aria-label'), svgD: [...a.querySelectorAll('svg path')].map((x) => x.getAttribute('d')), sr: [...a.querySelectorAll('.sr-only')].map((x) => x.textContent.trim())})));
            const iconDir = path.resolve(__dirname, '../../../../../checkouts/ojs/plugins/themes/eidos/templates/components/icons');
            for (const g of out.article) {
                g.icon = null;
                for (const f of fs.existsSync(iconDir) ? fs.readdirSync(iconDir).filter((x) => x.startsWith('galley-')) : []) {
                    const src = fs.readFileSync(path.join(iconDir, f), 'utf8'); const ds = [...src.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
                    if (g.svgD.length && ds.length === g.svgD.length && ds.every((d, k) => d === g.svgD[k])) { g.icon = f; break; }
                }
                delete g.svgD;
            }
            await go(P, 'issue/current');
            await snap(page, 'pd-03-P-issue-eidos-visitor');
            out.issue = await issueData(page);
            // the locked galley pressed
            await go(P, `article/view/${P.articles[0].id}`);
            if (await dl.count()) { await dl.click(); await sleep(700); }
            const g = page.locator('a.galley-link').first();
            if (await g.count()) {
                out.press = await pressAndSee(page, g, app);
                await snap(page, 'pd-04-P-locked-galley-pressed');
            }
            fact('paid', out);
        });

        // ============================================================ issn: Settings bullet 17 (header and footer), set and empty
        if (on('issn')) await sect('issn', async () => {
            await visitor();
            const out = {};
            for (const [k, C] of [['I', I], ['Z', Z]]) {
                await go(C, '');
                await snap(page, `in-${k}-home-visitor`);
                out[k] = await headerFooter(page);
                out[k].doiPrefix = sql(app, `SELECT setting_value FROM journal_settings WHERE journal_id = ${C.id} AND setting_name IN ('doiPrefix', 'printIssn', 'onlineIssn') ORDER BY setting_name`);
            }
            fact('issn', out);
        });

        // ============================================================ a19: the home page's "Current Issue (Table of Contents)" block's end
        if (on('a19')) await sect('a19', async () => {
            await visitor();
            await go(I, '');
            await snap(page, 'a19-I-home-eidos-visitor');
            const out = await page.evaluate(() => {
                const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
                const b = document.querySelector('section.homepage-block-issue-toc');
                const s = document.querySelector('section.homepage-block-issue-summary');
                return {toc: b ? {last: t(b.lastElementChild).slice(-200), links: [...b.querySelectorAll('a')].map((a) => t(a)).slice(-5), viewAll: [...b.querySelectorAll('a')].some((a) => /View All Issues/.test(a.innerText))} : null,
                    summaryPresent: !!s, allViewAll: [...document.querySelectorAll('a')].filter((a) => /View All Issues/.test(a.innerText)).map((a) => a.getAttribute('href'))};
            });
            // the "Current Issue (Summary)" block ticked as well: its links
            await asUser(mgr(I));
            const panel = await openTheme(page, app, I.path);
            const box = panel.locator('input[value="homepage-blocks.issue-summary"]').first();
            if (!(await box.isChecked())) await box.click();
            out.saveSummary = await saveTheme(page, panel);
            await visitor();
            await go(I, '');
            await snap(page, 'a19-I-home-summary-ticked-visitor');
            out.summary = await page.evaluate(() => {
                const s = document.querySelector('section.homepage-block-issue-summary');
                const b = document.querySelector('section.homepage-block-issue-toc');
                return {summaryLinks: s ? [...s.querySelectorAll('a')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})) : null,
                    tocViewAll: b ? [...b.querySelectorAll('a')].some((a) => /View All Issues/.test(a.innerText)) : null};
            });
            fact('a19', out);
        });

        // ============================================================ leave: the Theme tab left with "Issue Archives" changed and unsaved
        if (on('leave')) await sect('leave', async () => {
            await asUser(mgr(R));
            const panel = await openTheme(page, app, R.path);
            const field = themeField(panel, 'Issue Archives');
            const before = await radios(field);
            const other = before.find((r) => !r.checked);
            await field.locator(`input[type=radio][value="${other.v}"]`).check();
            const n0 = dialogs.length;
            await page.locator('#setup-button').first().click().catch(() => {});
            await sleep(1500);
            await snap(page, 'lv-01-R-theme-changed-other-tab');
            const tabDialogs = dialogs.slice(n0);
            const n1 = dialogs.length;
            await page.goto(app.url(`/index.php/${R.path}/en/management/settings/context`)).catch(() => {});
            await sleep(2000); await idle(page);
            const leaveDialogs = dialogs.slice(n1);
            const p2 = await openTheme(page, app, R.path);
            const afterReload = await radios(themeField(p2, 'Issue Archives'));
            await snap(page, 'lv-02-R-theme-reopened');
            fact('leave', {before, changedTo: other.v, tabDialogs, leaveDialogs, afterReload});
            await visitor();
        });
    } finally {
        await close();
    }
});
