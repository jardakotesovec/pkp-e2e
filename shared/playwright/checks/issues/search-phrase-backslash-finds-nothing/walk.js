// Issue report docs/issues/U64-A21-search-phrase-backslash-finds-nothing.md (U64 A21): the report's
// Steps to reproduce, walked on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"). The kit builds nothing: every change is made through the screens; the one shortcut is
// `nextDay()` (lib.js), the Steps' same-day recipe for the night the visits need.
//
// Default mode, the Steps (OJS, OMP, OPS; the press and the server with their own words, lib.js WORDS):
//   1-3 `dbarnes`: the item (OJS 17, OMP 14, OPS 2) unpublished, its Title set to TITLE, published again.
//   4   Signed out, a desktop browser: the item's page and its first file link.
//   5   The day's visits counted (lib.js nextDay).
//   6   `dbarnes` › Statistics › "Articles": the search box with each phrase of STATS_PHRASES, Enter.
//   7   The dashboard's "Search submissions" with each phrase of DASH_PHRASES, Enter.
// `neighbour` as the argument (the fix in and out; creates nothing): the dashboard's search with
//   phrases the dataset's titles and names hold and no backslash, `%` or `_`, and Settings › Users
//   & Roles › "Users" searched for `barnes`: the same lists in and out.
// Each step records the state it finds rather than throwing, so the same script reads the fix.
//
// Reset first:  npm run fleet-prep -- --feature issues-u64r1 --dataset 2 --reset
// Run (main):   PROBE_FEATURE=issues-u64r1 PROBE_AGENT=u64r1 node bin/probe.js all shared/playwright/checks/issues/search-phrase-backslash-finds-nothing/walk.js [neighbour]
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-u64r1-3_5 --dataset 2 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-u64r1-3_5 PROBE_AGENT=u64r1 node bin/probe.js all shared/playwright/checks/issues/search-phrase-backslash-finds-nothing/walk.js
// Facts: .reports/<feature>/u64r1/search-facts[-neighbour][-<run>]-<app>.json
const {forEachApp, launch, signIn, signOut, screen, shot, record} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv.includes('neighbour') ? 'neighbour' : 'steps';
const MARK = 'u64r1';
const TITLE = `Stats ${MARK}\\",split title`;
const STATS_PHRASES = [MARK, `${MARK}\\`, `${MARK}\\",split`, '",split'];
const DASH_PHRASES = [MARK, `${MARK}\\`, `${MARK}\\",split`, `stats_${MARK}`];
const NEIGHBOUR = {
    ojs: ['Signalling', 'Karbasizaed', 'efficacy beliefs', '17'],
    omp: ['Bricks', 'Dawson', 'Canadian Popular', '14'],
    ops: ['Signalling', 'Kwantes', 'efficacy beliefs', '2'],
};

forEachApp(async (app) => {
    const {StatsPage} = require('../../../pages/UsageStatsPages.js');
    const w = L.WORDS[app.name];
    const ctx = app.contextPath;
    const {page, close} = await launch(app);
    const facts = {mode: MODE, line: app.line, dataset: app.dataset};
    try {
        if (MODE === 'steps') {
            // 1-3
            await signIn(page, 'dbarnes', {contextPath: ctx});
            facts.opened = await L.attempt(() => L.openWorkflow(page, app, w.item));
            facts.unpublish = await L.attempt(() => L.unpublish(page, app));
            facts.retitle = await L.attempt(() => L.retitle(page, app, TITLE));
            facts.publish = await L.attempt(() => L.publish(page));
            record('s-step3-published', await screen(page));
            // 4
            await signOut(page);
            facts.visits = await L.attempt(() => L.readerVisits(page, app));
            // 5
            facts.nextDay = await L.attempt(() => L.nextDay(app));
            // 6
            await signIn(page, 'dbarnes', {contextPath: ctx});
            const stats = new StatsPage(page, ctx, 'articles');
            facts.stats = [];
            const opened = await L.attempt(() => stats.goto());
            if (opened && opened.error) facts.statsOpened = opened;
            for (const [i, phrase] of STATS_PHRASES.entries()) {
                facts.stats.push(await L.attempt(() => L.statsSearch(stats, phrase)));
                record(`s-step6-search${i + 1}`, await screen(page));
                if (i === 1) await shot(page, 's-step6-backslash');
            }
            // 7
            facts.dashboard = [];
            for (const phrase of DASH_PHRASES) facts.dashboard.push(await L.attempt(() => L.dashboardSearch(page, app, phrase)));
            record('s-step7-dashboard', await screen(page));
        } else {
            await signIn(page, 'dbarnes', {contextPath: ctx});
            facts.dashboard = [];
            for (const phrase of NEIGHBOUR[app.name]) facts.dashboard.push(await L.attempt(() => L.dashboardSearch(page, app, phrase)));
            facts.users = await L.attempt(async () => {
                const {UsersListPage} = require('../../../pages/UsersManagementPages.js');
                const users = new UsersListPage(page, ctx);
                await users.goto();
                await users.search('barnes');
                await L.sleep(1000);
                return {rows: (await page.locator('main table tbody tr').allInnerTexts()).map((s) => L.flat(s, 120))};
            });
            record('nb-users', await screen(page));
        }
    } catch (e) {
        facts.error = L.flat(e.stack || e.message, 800);
        record(`s-threw-${MODE}`, await screen(page).catch(() => null));
    } finally {
        record(MODE === 'steps' ? 'search-facts' : 'search-facts-neighbour', facts);
        await close();
    }
});
