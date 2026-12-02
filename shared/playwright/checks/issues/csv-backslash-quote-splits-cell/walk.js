// Issue report docs/issues/U64-A20-csv-backslash-quote-splits-cell.md (U64 A20, U65 A16): the
// report's Steps to reproduce, walked on PKP's default test dataset (a dataset fleet, harness.md
// "Dataset fleets"). The kit builds nothing: every change is made through the screens; the one
// shortcut is `nextDay()` (lib.js), the Steps' same-day recipe for the night the visits need.
//
// Default mode, the Steps (OJS, OMP, OPS; the press and the server with their own words, lib.js WORDS):
//   1-3 `dbarnes`: the item (OJS 17, OMP 14, OPS 2) unpublished, its Title set to TITLE, published again.
//   4   Settings › Journal › "Masthead": the name set to NAME.
//   5   Signed out, a desktop browser: the home page, the item's page, its first file link.
//   6   The day's visits counted (lib.js nextDay).
//   7   `phudson` (OPS: `dbuskins`) › "Edit Profile": "Given Name" set to `<given> u64r1\",split`.
//   8   `dbarnes` › Statistics › "Articles" › "Download Report" › "Download Articles", "Download Files".
//   9   Statistics › "Journal" › "Download Report" › "Download Journal".
//   10  Statistics › "Users" › "Export" › "Export".
//   11  Statistics › "Reports" › "Review Report" (OMP also "Monograph Report"; OPS has none).
// `neighbour` as the argument (the fix in and out; creates nothing): on the freshly loaded dataset,
//   the files of steps 9-11 as they are: their widths and a digest of their text.
// Each step records the state it finds rather than throwing, so the same script reads the fix.
//
// Reset first:  npm run fleet-prep -- --feature issues-u64r1 --dataset 2 --reset
// Run (main):   PROBE_FEATURE=issues-u64r1 PROBE_AGENT=u64r1 node bin/probe.js all shared/playwright/checks/issues/csv-backslash-quote-splits-cell/walk.js [neighbour]
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-u64r1-3_5 --dataset 2 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-u64r1-3_5 PROBE_AGENT=u64r1 node bin/probe.js all shared/playwright/checks/issues/csv-backslash-quote-splits-cell/walk.js
// Facts: .reports/<feature>/u64r1/csv-facts[-neighbour][-<run>]-<app>.json
const crypto = require('crypto');
const {forEachApp, launch, signIn, signOut, screen, shot, record} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv.includes('neighbour') ? 'neighbour' : 'steps';
const MARK = 'u64r1';
const TITLE = `Stats ${MARK}\\",split title`;
const NAMES = {ojs: 'Journal of Public Knowledge', omp: 'Public Knowledge Press', ops: 'Public Knowledge Preprint Server'};

const digest = (text) => crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);

forEachApp(async (app) => {
    const {StatsPage} = require('../../../pages/UsageStatsPages.js');
    const {UserStatsPage, EditorialReportsPage} = require('../../../pages/EditorialStatsPages.js');
    const w = L.WORDS[app.name];
    const ctx = app.contextPath;
    const {page, close} = await launch(app);
    const facts = {mode: MODE, line: app.line, dataset: app.dataset};
    const files = {};
    const keep = (key, file, opts) => {
        files[key] = file.text;
        return {...L.readCsv(file, MARK, opts), digest: digest(file.text)};
    };
    try {
        if (MODE === 'steps') {
            // 1-3
            await signIn(page, 'dbarnes', {contextPath: ctx});
            facts.opened = await L.attempt(() => L.openWorkflow(page, app, w.item));
            facts.unpublish = await L.attempt(() => L.unpublish(page, app));
            facts.retitle = await L.attempt(() => L.retitle(page, app, TITLE));
            record('step2-title', await screen(page));
            facts.publish = await L.attempt(() => L.publish(page));
            record('step3-published', await screen(page));
            // 4
            facts.rename = await L.attempt(() => L.renameContext(page, app, `${NAMES[app.name]} ${MARK}\\",split`));
            record('step4-masthead', await screen(page));
            // 5
            await signOut(page);
            facts.visits = await L.attempt(() => L.readerVisits(page, app));
            // 6
            facts.nextDay = await L.attempt(() => L.nextDay(app));
            // 7
            await signIn(page, w.person, {contextPath: ctx});
            facts.profile = await L.attempt(() => L.renameSelf(page, app, `${w.given} ${MARK}\\",split`));
            record('step7-profile', await screen(page));
            await signOut(page);
            // 8
            await signIn(page, 'dbarnes', {contextPath: ctx});
            const stats = new StatsPage(page, ctx, 'articles');
            facts.articles = await L.attempt(async () => {
                await stats.goto();
                const out = {
                    heading: L.flat(await stats.heading.innerText(), 60),
                    range: L.flat(await stats.range.innerText().catch(() => null), 60),
                    countLine: L.flat(await stats.itemsOfTotal.innerText().catch(() => null), 60),
                    rows: (await stats.itemRows.allInnerTexts()).map((s) => L.flat(s, 200)),
                };
                record('step8-articles', await screen(page));
                await shot(page, 'step8-articles');
                for (const button of [w.downloadItems, 'Download Files']) {
                    const win = await stats.openDownload();
                    out[button] = keep(button, await win.download(button), {params: true});
                }
                return out;
            });
            // 9
            const journal = new StatsPage(page, ctx, 'journal');
            facts.context = await L.attempt(async () => {
                await journal.goto();
                const out = {heading: L.flat(await journal.heading.innerText(), 60), rows: (await journal.itemRows.allInnerTexts()).map((s) => L.flat(s, 200))};
                record('step9-journal', await screen(page));
                const win = await journal.openDownload();
                out[w.downloadContext] = keep(w.downloadContext, await win.download(w.downloadContext), {params: true});
                return out;
            });
        } else {
            await signIn(page, 'dbarnes', {contextPath: ctx});
            const journal = new StatsPage(page, ctx, 'journal');
            facts.context = await L.attempt(async () => {
                await journal.goto();
                const win = await journal.openDownload();
                return {[w.downloadContext]: keep(w.downloadContext, await win.download(w.downloadContext), {params: true})};
            });
        }
        // 10
        facts.users = await L.attempt(async () => {
            const users = new UserStatsPage(page, ctx);
            await users.goto();
            const win = await users.openExport();
            record(MODE === 'steps' ? 'step10-export' : 'nb-export', await screen(page));
            return keep('users', await win.export());
        });
        // 11
        facts.reports = {};
        for (const name of w.reports) {
            facts.reports[name] = await L.attempt(async () => {
                const reports = new EditorialReportsPage(page, ctx);
                await reports.goto();
                return keep(name, await reports.download(name));
            });
        }
        if (MODE === 'neighbour') {
            facts.texts = Object.fromEntries(Object.entries(files).map(([k, t]) => [k, t.replace(/^﻿/, '').split(/\r?\n/).slice(0, 4)]));
        } else {
            facts.rawLines = Object.fromEntries(Object.entries(files).map(([k, t]) => [k, t.split(/\r?\n/).filter((l) => l.includes(MARK)).map((l) => L.flat(l, 400))]));
        }
    } catch (e) {
        facts.error = L.flat(e.stack || e.message, 800);
        record(`threw-${MODE}`, await screen(page).catch(() => null));
    } finally {
        record(MODE === 'steps' ? 'csv-facts' : 'csv-facts-neighbour', facts);
        await close();
    }
});
