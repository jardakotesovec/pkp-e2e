// U13 drift sweep SW1202, part "blocks" (PART=blocks through sw1202.js): the "Downloads" chart, the side effect
// "Usage statistics", Settings bullet 7's seeded sections and OJS5's competing-interests statements, on the
// campaign fleets (scratch contexts; `publicknowledge` read only). What the kept checks K4, I27B and I28 and the
// report walks already settle is not driven here.
//
// Spec: docs/specs/U13-article-landing-page-and-reading.md — Rule 17 (the chart), 17a (the months, "All time" /
// "Last 12 months"), 17b (what it counts beside Statistics' "File Views" and "Files" line), Side effects "Usage
// statistics" (the preprint summary's "Downloads: {count}" once processed), Settings bullet 7 ("Will not be
// peer-reviewed" on the seeded sections), register OJS5 (the authors' competing-interests statements).
//
// Phases (PHASES=seed,chart,stats,summary,pubsec,ci; default all; OJS and OPS, OMP skipped):
//   seed     a scratch journal (server) J, theme chart "bar", "Publication Facts Label plugin" on (OJS); users mg
//            (manager), rd (reader), au (author). T "Tidal" published today with "PDF"; H "Harbour" published
//            2024-03-05 with "PDF" and "Word", whose downloads the usage statistics counted yesterday (3 and 2,
//            the `usage[]` seed, which runs the app's own loader); OJS C "Cove" in Production, unpublished, "PDF".
//   chart    T and H signed out (and H as the Reader): the chart's labels and bars, its toggle; on H "All time"
//            pressed, then "Last 12 months".
//   stats    mg: Statistics › "Articles" ("Preprints"): H's row ("File Views", "PDF", "Other") and the chart's
//            "Files" line for yesterday.
//   summary  (OPS) the home page's "Latest preprints": H's details line ("Downloads: {count}").
//   pubsec   (OJS) `publicknowledge` as manager.maya, read only: Settings › Journal › "Sections", each section's
//            "Edit" read for "Will not be peer-reviewed", closed with "Cancel".
//   ci       (OJS) mg: Settings › Workflow › Submission › "Metadata", "Require submitting Authors to file a
//            Competing Interest (CI) statement…" ticked and saved (read again after a reload); C's contributor
//            "Edit" given a "Competing Interests" statement; C published ("Don't Assign To An Issue"); C's page
//            signed out: the statement shown or not, the panel, the server log's plugin failures.
//   recs     (OJS) the other end of OJS4 and OJS10 (articles outside any issue): a scratch journal R with "Recommend
//            Articles by Author" and "Recommend Similar Articles" seeded on, two articles by one author sharing the
//            keywords "kestrelwing" and "ridgeline", both published with no issue; the fleet's queued jobs run
//            (the search index); each page signed out: either list, and the server log's plugin failures.
//   pflok    (OJS) OJS7's last sentence on J (the plugin seeded on): the "Publication Facts Label plugin" window,
//            "Society name or acronym" and a Scopus "URL" in the wrong form typed, "OK" (refused); then only the
//            Scopus "URL" corrected, "OK"; the window opened again: what each field holds.
//   revsetup (OJS) OJS12's journal-wide default on J, read only: Settings › Workflow › Review › "Setup", the box
//            "Make reviewer comments publicly visible with published content" (any box naming public visibility).
// State: outFile('bk-state') per app (the seed's ids), read by every later phase. Run twice (PROBE_RUN r1, r2):
//   bin/app-lock.sh shared ojs,ops -- env PART=blocks PROBE_RUN=r1 PROBE_FEATURE=U13 PROBE_AGENT=ccsw1202 \
//       ONLY=ojs,ops node bin/probe.js all shared/playwright/checks/U13/SW1202/sw1202.js
// Outputs: bk-* records and shots, bk-facts-<run>-<app>.json. No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, outFile, serverLog, drainJobs} = require('../../../probe');

const T = 30_000;
const ALL = ['seed', 'chart', 'stats', 'summary', 'pubsec', 'ci', 'recs', 'pflok', 'revsetup'];
const PHASES = (process.env.PHASES || ALL.join(',')).split(',');
const on = (p) => PHASES.includes(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The chart as drawn: section heading, sentence, labels and values, the toggle. */
async function readChart(page, id) {
    return page.evaluate((sid) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const canvas = document.querySelector('canvas.usageStatsGraph');
        const section = canvas ? canvas.closest('section, .item') : null;
        let drawn = null;
        if (canvas && typeof Chart !== 'undefined' && Chart.getChart) {
            const c = Chart.getChart(canvas);
            if (c) drawn = {type: c.config.type, labels: [...c.data.labels], values: c.data.datasets.map((d) => [...d.data])};
        }
        const un = document.querySelector('.usageStatsUnavailable');
        const S = typeof pkpUsageStats === 'undefined' ? null : pkpUsageStats;
        return {heading: section ? t(section.querySelector('h2, h3')) : null, canvas: !!canvas,
            unavailable: un ? {text: t(un), shown: !!un.offsetParent} : null,
            data: S && S.data && S.data.Submission ? S.data.Submission[sid] || null : null, drawn,
            toggle: [...document.querySelectorAll('button.usageStatsToggle')].map(t),
            headingsDownloads: [...document.querySelectorAll('h2, h3')].filter((h) => /Downloads/.test(h.textContent)).map((h) => ({text: h.textContent.trim(), srOnly: !!h.closest('.pkp_screen_reader') || h.classList.contains('pkp_screen_reader')}))};
    }, id).catch((e) => ({err: flat(e.message, 200)}));
}

forEachApp(async (app) => {
    if (app.name === 'omp') return; // the press's book page is U69's
    const isOJS = app.name === 'ojs';
    const isOPS = app.name === 'ops';
    const sf = outFile('bk-state');
    const S = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('bk-facts', {[k]: v}, {merge: true}); console.log(`[bk ${app.name} ${k}]`, flat(JSON.stringify(v), 2500)); };
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf';
    const WORD = isOPS ? 'preprint.docx' : 'article.docx';

    // ------------------------------------------------------------------ seed
    if (on('seed') && !S.J) {
        const t = tag('u13sw1202b');
        const u = (k, roles, g, f) => ({username: `${t}${k}`, roles, givenName: g, familyName: f});
        const users = [u('mg', ['manager'], 'Mira', 'Manager'), u('rd', ['reader'], 'Rex', 'Reader'), u('au', ['author'], 'Ada', 'Quillfeather')];
        const ctx = {tag: t, context: {name: `U13 SW1202 blocks ${t}`, acronym: 'SWB', contactName: 'SWB Contact', contactEmail: `${t}c@mail.test`},
            users, themeOptions: {displayStats: 'bar'}};
        if (isOJS) ctx.plugins = {pflplugin: {enabled: true}};
        const r = await app.api.createContext(ctx);
        S.J = {path: r.path || t, u: Object.fromEntries(users.map((x) => [x.username.slice(t.length), x.username]))};
        S.t = t;
        const sub = async (key, spec) => {
            const x = await app.api.createSubmission({tag: `${t}${key}`, context: S.J.path, submitter: S.J.u.au, ...spec});
            return {id: x.submissionId, pub: x.publicationId, title: spec.title};
        };
        S.T = await sub('t', {title: `Tidal ${t}`, galleys: [{label: 'PDF', file: PDF}], published: true});
        S.H = await sub('h', {title: `Harbour ${t}`, galleys: [{label: 'PDF', file: PDF}, {label: 'Word', file: WORD}],
            published: true, datePublished: '2024-03-05', usage: [{daysAgo: 1, fileViews: [3, 2]}]});
        if (isOJS) S.C = await sub('c', {title: `Cove ${t}`, files: [{file: PDF}], decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: PDF}]});
        save();
        fact('seed', S);
    }
    if (!S.J) { console.log('[bk] no state: run the seed phase first'); return; }
    const J = S.J;
    const art = (id) => app.url(`/index.php/${J.path}/en/${isOPS ? 'preprint' : 'article'}/view/${id}`);

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200)}); d.accept().catch(() => {}); });
    const as = async (user, ctx = J.path) => { if (user) await signIn(page, user, {contextPath: ctx}); else await signOut(page).catch(() => {}); };
    const snap = async (name) => { const s = await screen(page); record(`bk-${name}`, s); await shot(page, `bk-${name}`).catch(() => {}); return s; };
    const open = async (url, name) => {
        const r = await page.goto(url); await idle(page); await sleep(1200);
        await snap(name);
        return r ? r.status() : null;
    };
    try {
        // ------------------------------------------------------------------ chart
        if (on('chart')) {
            const out = {};
            await as(null);
            out.Tstatus = await open(art(S.T.id), 'chart-t-visitor');
            out.T = await readChart(page, S.T.id);
            out.Hstatus = await open(art(S.H.id), 'chart-h-visitor');
            out.H = await readChart(page, S.H.id);
            const toggle = page.locator('button.usageStatsToggle');
            await loc(page, 'Article page: the chart\'s "All time" / "Last 12 months" button', toggle);
            if (await toggle.count()) {
                await toggle.first().click(); await sleep(800);
                out.afterAllTime = await readChart(page, S.H.id);
                await snap('chart-h-all-time');
                await toggle.first().click(); await sleep(800);
                out.afterLast12 = await readChart(page, S.H.id);
                await snap('chart-h-last-12');
            }
            await page.reload(); await idle(page); await sleep(1000);
            out.afterReload = await readChart(page, S.H.id);
            await as(J.u.rd);
            out.HreaderStatus = await open(art(S.H.id), 'chart-h-reader');
            out.Hreader = await readChart(page, S.H.id);
            const y = new Date(Date.now() - 86_400_000);
            out.yesterdayMonth = `${MONTHS[y.getUTCMonth()]} ${y.getUTCFullYear()}`;
            fact('chart', out);
        }

        // ------------------------------------------------------------------ stats
        if (on('stats')) {
            const out = {};
            await as(J.u.mg);
            const {StatsPage} = require('../../../pages/UsageStatsPages.js');
            const stats = new StatsPage(page, J.path, 'articles');
            await stats.goto().catch((e) => { out.gotoErr = flat(e.message, 200); });
            await idle(page); await sleep(1000);
            out.head = await stats.columnHeaders.allInnerTexts().catch(() => null);
            out.row = await stats.cells(S.H.title).allInnerTexts().catch(() => null);
            await snap('stats-articles');
            await stats.pressChart('Files').catch((e) => { out.pressErr = flat(e.message, 200); });
            await sleep(800);
            out.filesTimeline = (await stats.timeline().catch(() => [])).filter(([, v]) => v && v !== '0');
            await snap('stats-articles-files');
            fact('stats', out);
        }

        // ------------------------------------------------------------------ summary (OPS)
        if (on('summary') && isOPS) {
            await as(null);
            const status = await open(app.url(`/index.php/${J.path}/en`), 'summary-home-visitor');
            const sums = await page.locator('.obj_preprint_summary').evaluateAll((xs) => xs.map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim()));
            fact('summary', {status, summaries: sums});
        }

        // ------------------------------------------------------------------ pubsec (OJS, publicknowledge, read only)
        if (on('pubsec') && isOJS) {
            const out = {rows: []};
            await signIn(page, 'manager.maya');
            await page.goto(app.url('/index.php/publicknowledge/en/management/settings/context')); await idle(page);
            await page.getByRole('tab', {name: /^Sections$/}).first().click(); await idle(page);
            const grid = page.locator('#sectionsGridContainer');
            await grid.locator('tr.gridRow').first().waitFor({timeout: T});
            const n = await grid.locator('tr.gridRow').count();
            for (let i = 0; i < n; i++) {
                const row = grid.locator('tr.gridRow').nth(i);
                const name = flat(await row.innerText(), 80);
                await row.locator('a.show_extras').click(); await idle(page);
                const controls = row.locator('xpath=following-sibling::tr[1]');
                await controls.getByRole('link', {name: 'Edit', exact: true}).click();
                const form = page.locator('form#sectionForm');
                const box = form.locator('input[name="metaReviewed"]');
                await box.waitFor({timeout: T});
                await sleep(500);
                const label = flat(await form.locator('label:has(input[name="metaReviewed"])').first().innerText().catch(() => null), 120);
                out.rows.push({name, label, checked: await box.isChecked()});
                await snap(`pubsec-${i}`);
                await form.getByRole('link', {name: 'Cancel'}).or(form.getByRole('button', {name: 'Cancel'})).first().click();
                await form.waitFor({state: 'hidden', timeout: T}).catch(() => {});
                await sleep(500);
                await page.goto(app.url('/index.php/publicknowledge/en/management/settings/context')); await idle(page);
                await page.getByRole('tab', {name: /^Sections$/}).first().click(); await idle(page);
                await grid.locator('tr.gridRow').first().waitFor({timeout: T});
            }
            out.dialogs = dialogs.slice();
            fact('pubsec', out);
            await signOut(page);
        }

        // ------------------------------------------------------------------ ci (OJS: OJS5's competing-interests statements)
        if (on('ci') && isOJS && S.C) {
            const out = {};
            const log = serverLog(app);
            await as(J.u.mg);
            // Settings › Workflow › Submission › "Metadata": the CI requirement.
            const metaUrl = app.url(`/index.php/${J.path}/en/management/settings/workflow`);
            const openMeta = async () => {
                await page.goto(metaUrl); await idle(page);
                await page.locator('#metadata-button').click(); await idle(page); await sleep(600);
                return page.getByRole('checkbox', {name: /Require submitting Authors to file a Competing Interest/});
            };
            let box = await openMeta();
            out.ciBox = {count: await box.count(), before: await box.first().isChecked().catch(() => null)};
            if (out.ciBox.count && !out.ciBox.before) {
                await box.first().check();
                const form = page.locator('[id="metadata"] form');
                const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                await form.getByRole('button', {name: 'Save', exact: true}).click();
                out.ciSave = (await w)?.status() ?? null;
                await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 15_000}).catch(() => {});
            }
            await snap('ci-metadata-saved');
            box = await openMeta();
            out.ciBox.afterReload = await box.first().isChecked().catch(() => null);
            // C's contributor "Edit": the statement.
            const token = `CItoken${S.t}`;
            await page.goto(app.url(`/index.php/${J.path}/dashboard/editorial?workflowSubmissionId=${S.C.id}&workflowMenuKey=publication_${S.C.pub}_contributors`));
            await idle(page); await sleep(1000);
            const panel = page.locator('.listPanel--contributor');
            await panel.waitFor({timeout: T}).catch(() => {});
            await snap('ci-contributors');
            await panel.locator('li.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click();
            const dialog = page.getByRole('dialog').filter({has: page.locator('input[name="givenName-en"]')}).last();
            await dialog.waitFor({timeout: T});
            const country = dialog.locator('select[name="country"]');
            if (await country.count() && !(await country.inputValue().catch(() => ''))) await country.selectOption({label: 'Canada'}).catch(() => {});
            const ifr = dialog.locator('iframe[id^="contributor-competingInterests"]').first();
            out.ciField = await ifr.count();
            if (out.ciField) {
                const id = ((await ifr.getAttribute('id')) || '').replace(/_ifr$/, '');
                await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}).catch(() => {});
                await page.frameLocator(`#${id}_ifr`).locator('body').click();
                await page.keyboard.type(`${token} no competing interests.`);
                await sleep(300);
            }
            await snap('ci-contributor-typed');
            const saved = page.waitForResponse((r) => r.url().includes('/contributors') && r.request().method() === 'POST', {timeout: T}).catch(() => null);
            await dialog.getByRole('button', {name: 'Save', exact: true}).click();
            out.contributorSave = (await saved)?.status() ?? null;
            await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
            await idle(page);
            // Publish C with no issue.
            await page.goto(app.url(`/index.php/${J.path}/dashboard/editorial?workflowSubmissionId=${S.C.id}&workflowMenuKey=publication_${S.C.pub}_titleAbstract`));
            await idle(page); await sleep(1000);
            const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish)$/});
            await button.waitFor({state: 'visible', timeout: T});
            await button.click();
            const pnl = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
            await pnl.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T}).catch(() => {});
            const stage = pnl.locator('select[name="versionStage"]');
            if (await stage.count() && !(await stage.inputValue().catch(() => ''))) await stage.selectOption('VoR').catch(() => {});
            const minor = pnl.locator('select[name="versionIsMinor"]');
            if (await minor.count() && !(await minor.inputValue().catch(() => ''))) await minor.selectOption('false').catch(() => {});
            const dont = pnl.getByRole('radio', {name: "Don't Assign To An Issue"});
            if (await dont.isVisible().catch(() => false)) await dont.check();
            await pnl.getByRole('button', {name: 'Confirm', exact: true}).click().catch(() => {});
            const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
            await confirm.waitFor({state: 'visible', timeout: T}).catch(() => {});
            const pubResp = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await confirm.getByRole('button', {name: 'Publish', exact: true}).click().catch(() => {});
            out.publish = (await pubResp)?.status() ?? null;
            await idle(page);
            await snap('ci-published');
            await as(null);
            const from = log.mark();
            out.pageStatus = await open(art(S.C.id), 'ci-page-visitor');
            out.page = await page.evaluate((tk) => ({
                tokenShown: document.body.innerText.includes(tk), tokenInSource: document.documentElement.outerHTML.includes(tk),
                ciLabel: [...document.querySelectorAll('.ciStatementLabel')].length, pfl: !!document.querySelector('publication-facts-label, .pfl, #pfl'),
                authors: (document.querySelector('.item.authors')?.innerText || '').replace(/\s+/g, ' ').trim(),
            }), token);
            out.log = log.since(from, {only: `/${J.path}/`}).slice(0, 8);
            fact('ci', out);
        }
        // ------------------------------------------------------------------ recs (OJS: OJS4 and OJS10 outside an issue)
        if (on('recs') && isOJS) {
            const out = {};
            if (!S.R) {
                const t = tag('u13sw1202b');
                const users = [{username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Quillfeather'}];
                const r = await app.api.createContext({tag: t, context: {name: `U13 SW1202 recs ${t}`, acronym: 'SWR', contactName: 'SWR Contact', contactEmail: `${t}c@mail.test`},
                    users, plugins: {recommendbyauthorplugin: {enabled: true}, recommendbysimilarityplugin: {enabled: true}}});
                const path2 = r.path || t;
                const one = async (k) => (await app.api.createSubmission({tag: `${t}${k}`, context: path2, submitter: `${t}au`, title: `Recs ${k} ${t}`,
                    keywords: ['kestrelwing', 'ridgeline'], published: true})).submissionId;
                S.R = {path: path2, a: await one('a'), b: await one('b')};
                save();
            }
            out.jobs = await drainJobs(app).then((x) => flat(JSON.stringify(x), 300)).catch((e) => flat(e.message, 200));
            await as(null);
            const log = serverLog(app);
            for (const k of ['a', 'b']) {
                const from = log.mark();
                const st = await open(app.url(`/index.php/${S.R.path}/en/article/view/${S.R[k]}`), `recs-${k}-visitor`);
                out[k] = {status: st, ...(await page.evaluate(() => ({
                    byAuthor: [...document.querySelectorAll('h2, h3')].some((h) => /Most read articles by the same author/.test(h.textContent)),
                    similar: [...document.querySelectorAll('h2, h3')].some((h) => /Similar Articles/.test(h.textContent)),
                    issueBlock: !!document.querySelector('.item.issue'),
                })))};
                out[k].log = log.since(from, {only: `/${S.R.path}/`}).filter((l) => /Plugin|Error/.test(l)).slice(0, 4);
            }
            fact('recs', out);
        }
        // ------------------------------------------------------------------ pflok (OJS: OJS7, only the refused field corrected)
        if (on('pflok') && isOJS) {
            const out = {};
            await as(J.u.mg);
            const pform = () => page.locator('form#pflPluginSettingsForm');
            const openPfl = async () => {
                await page.goto(app.url(`/index.php/${J.path}/en/management/settings/website`)); await idle(page);
                await page.locator('#plugins-button').first().click();
                const row = page.locator('#pluginGridContainer tr.gridRow[id$="-row-pflplugin"]');
                await row.waitFor({timeout: T});
                await row.locator('a.show_extras').first().click(); await sleep(500);
                await page.locator('#pluginGridContainer tr[id$="-row-pflplugin"] + tr').getByRole('link', {name: 'Settings', exact: true}).first().click();
                await pform().locator('input[name="academicSociety"]').waitFor({state: 'visible', timeout: T});
                await idle(page); await sleep(800);
            };
            const values = () => pform().evaluate((f) => ({society: f.querySelector('[name="academicSociety"]').value, scopus: f.querySelector('[name="scopusUrl"]').value}));
            const ok = async () => {
                const w = page.waitForResponse((r) => r.request().method() === 'POST' && /pflplugin/.test(r.url()), {timeout: T}).catch(() => null);
                await pform().getByRole('button', {name: 'OK', exact: true}).click();
                const r = await w;
                await sleep(2000); await idle(page);
                return {status: r ? r.status() : null, open: await pform().isVisible().catch(() => false)};
            };
            await openPfl();
            out.opened = await values();
            await pform().locator('input[name="academicSociety"]').fill('SW1202 Society');
            await pform().locator('input[name="scopusUrl"]').fill('https://example.org/not-scopus');
            out.typed = await values();
            out.refused = await ok();
            const s1 = await snap('pflok-refused');
            out.refused.notices = s1.notices;
            out.afterRefusal = await values();
            await pform().locator('input[name="scopusUrl"]').fill('https://www.scopus.com/sourceid/12345');
            out.corrected = await values();
            out.saved = await ok();
            const s2 = await snap('pflok-saved');
            out.saved.notices = s2.notices;
            await openPfl();
            out.reopened = await values();
            await snap('pflok-reopened');
            await pform().getByRole('link', {name: 'Cancel', exact: true}).or(pform().getByRole('button', {name: 'Cancel', exact: true})).first().click().catch(() => {});
            fact('pflok', out);
        }
        // ------------------------------------------------------------------ revsetup (OJS: OJS12's default, read only)
        if (on('revsetup') && isOJS) {
            await as(J.u.mg);
            await page.goto(app.url(`/index.php/${J.path}/en/management/settings/workflow`)); await idle(page);
            await page.locator('#review-button').first().click(); await idle(page); await sleep(800);
            const s1 = await snap('revsetup-review-setup');
            const boxes = await page.locator('[role="tabpanel"]:visible input[type="checkbox"]').evaluateAll((els) => els
                .map((e) => ({label: ((e.closest('label') || {}).textContent || '').replace(/\s+/g, ' ').trim(), checked: e.checked}))
                .filter((b) => /public/i.test(b.label)));
            fact('revsetup', {boxes, heading: flat((s1.text && s1.text.main) || '', 200)});
        }
    } finally {
        fact('dialogs', dialogs);
        await close();
    }
});
