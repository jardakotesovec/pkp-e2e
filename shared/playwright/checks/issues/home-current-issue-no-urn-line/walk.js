// Issue report docs/issues/U50-A25-home-current-issue-no-urn-line.md (U50 A25): the journal home page's
// "Current Issue" part leaves out the issue's "URN:" line, which the issue's own page shows
// (IssueHandler::setupIssueTemplate() leaves `pubIdPlugins` to its callers, and IndexHandler never assigns it).
// Takes the report's Steps on PKP's default test dataset (a dataset fleet), OJS only (OMP and OPS have no issues):
//   1    sign in as dbarnes
//   2-3  Plugins: "URN" ticked; its Settings: Issues, prefix, default suffix, namespace, resolver, Save
//   4    Future Issues › "Vol. 2 No. 1 (2015)" › Publish Issue (both boxes as they arrive) › OK
//   5    signed out: the header's "Current", the issue's page: its identifier lines
//   6    the home page's "Current Issue": its identifier lines and text
//   7    the "Just published" email to dbarnes@mailinator.com: its identifier lines
// WALK=neighbour runs alone (fix in and out): steps 1-3 only, no issue published; the home page's
// "Current Issue" (Vol. 1 No. 2 (2014), which holds no URN) and that issue's page: no "URN:" line.
//
// Reset first:  npm run fleet-prep -- --feature issues-u50r9 --dataset 9 --reset
// Run (main):   PROBE_FEATURE=issues-u50r9 PROBE_AGENT=u50r9 node bin/probe.js ojs shared/playwright/checks/issues/home-current-issue-no-urn-line/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-u50r9-3_5 --dataset 9 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-u50r9-3_5 PROBE_AGENT=u50r9 node bin/probe.js ojs shared/playwright/checks/issues/home-current-issue-no-urn-line/walk.js
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const {flat, setIssueUrns, publishIssue, readIds, issueMail} = require('./lib');

const MODE = process.env.WALK || 'walk';
const ISSUE = 'Vol. 2 No. 1 (2015)';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if (app.name !== 'ojs') {
        console.log(`[fact] ${app.name} skipped: no issues`);
        return;
    }
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const name = (s) => `a25-${MODE === 'neighbour' ? 'nb-' : ''}${s}${run}`;
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, steps: {}};
    const fact = (k, v) => {
        facts.steps[k] = v;
        console.log(`[fact] ${k}: ${JSON.stringify(v).slice(0, 2000)}`);
    };
    const ctx = app.contextPath;
    const u = (p) => app.url(`/index.php/${ctx}${p}`);
    const since = new Date();

    const {page, close} = await launch(app);
    const step = async (label, action) => {
        try {
            const out = await action();
            fact(label, out === undefined ? 'done' : out);
        } catch (e) {
            fact(`${label} threw`, flat(e.message, 400));
        }
        await idle(page).catch(() => {});
    };
    const snap = async (s) => {
        record(name(s), await screen(page));
        await shot(page, name(s)).catch(() => {});
    };

    try {
        await step('1 sign in as dbarnes', () => signIn(page, 'dbarnes', {contextPath: ctx}));
        await step('2-3 URN plugin on, settings saved', () => setIssueUrns(page, ctx, {
            prefix: 'urn:nbn:de:0000-', suffix: 'default', namespace: 'urn:nbn:de', resolver: 'https://nbn-resolving.de/'}));
        await snap('3-urn-saved');
        if (MODE !== 'neighbour') {
            await step('4 publish Vol. 2 No. 1 (2015)', () => publishIssue(page, ctx, ISSUE));
            await snap('4-published');
        }
        await step('4 sign out', () => signOut(page, {origin: app.baseURL}));

        await step('5 the header\'s "Current": the issue\'s page', async () => {
            await page.goto(u('/index'));
            await idle(page);
            await page.locator('.pkp_navigation_primary').getByRole('link', {name: 'Current', exact: true}).click();
            await idle(page);
            await snap('5-issue-page');
            return {url: page.url().replace(/^.*index\.php/, ''), heading: flat(await page.locator('main h1, .page h1').first().innerText().catch(() => null)),
                ids: await readIds(page, '.obj_issue_toc'), heading2: flat(await page.locator('.obj_issue_toc .heading').first().innerText().catch(() => null))};
        });
        await step('6 home page "Current Issue"', async () => {
            await page.goto(u('/index'));
            await idle(page);
            await snap('6-home');
            return {title: flat(await page.locator('.current_issue_title').first().innerText().catch(() => null)),
                ids: await readIds(page, '.current_issue'), heading: flat(await page.locator('.current_issue .obj_issue_toc .heading').first().innerText().catch(() => null)),
                part: flat(await page.locator('.current_issue').first().innerText().catch(() => null), 900)};
        });
        if (MODE !== 'neighbour') {
            await step('7 the issue email to dbarnes', () => issueMail(app, 'dbarnes@mailinator.com', since));
        }
    } finally {
        record(name('facts'), facts);
        await close();
    }
});
