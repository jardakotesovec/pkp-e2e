// Issue report docs/issues/U50-A24-issue-doi-link-ampersand-opens-other-address.md (U50 A24): an issue whose
// DOI or URN holds "&" or "'" shows it right on its page and in the home page's "Current Issue", but the
// link opens another address (issue_toc.tpl escapes the resolver address twice). Takes the report's Steps
// on PKP's default test dataset (a dataset fleet), OJS only (OMP and OPS have no issues):
//   1    sign in as dbarnes
//   2    DOIs › Setup: "Issues" ticked, prefix 10.1234, "Custom pattern", Submissions `jpk.v%vi%i.%a`,
//        Issues `jpk.v%vi%i&x'y`, Save
//   3-4  Plugins: "URN" ticked; its Settings: Issues, prefix, the pattern `jpk.v%vi%i&u`, namespace, resolver, Save
//   5    Future Issues › "Vol. 2 No. 1 (2015)" › Publish Issue (both boxes as they arrive) › OK
//   6    signed out: the home page's "Current Issue" lines, markup and pressed links
//   7    the header's "Current": the issue's page, the same reads
//   8    the "Just published" email to dbarnes@mailinator.com: its resolver links
// WALK=neighbour runs alone (fix in and out): steps 1-5 with "DOI Format" "Default" and the URN pattern
// `jpk.v%vi%i"u<v`; the issue's page: the plain DOI's link, and the URN's `"` and `<` in the markup.
// doi.org and nbn-resolving.de are answered by a stand-in, so a pressed link is read as the address the
// browser asks for without leaving the machine.
//
// Reset first:  npm run fleet-prep -- --feature issues-u50r9 --dataset 9 --reset
// Run (main):   PROBE_FEATURE=issues-u50r9 PROBE_AGENT=u50r9 node bin/probe.js ojs shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-u50r9-3_5 --dataset 9 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-u50r9-3_5 PROBE_AGENT=u50r9 node bin/probe.js ojs shared/playwright/checks/issues/issue-doi-link-ampersand-opens-other-address/walk.js
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const {flat, setIssueDois, setIssueUrns, publishIssue, readIds, rawHrefs, pressIds, stubResolvers, issueMail} = require('./lib');

const MODE = process.env.WALK || 'walk';
const ISSUE = 'Vol. 2 No. 1 (2015)';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if (app.name !== 'ojs') {
        console.log(`[fact] ${app.name} skipped: no issues`);
        return;
    }
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const name = (s) => `${MODE === 'neighbour' ? 'nb-' : ''}${s}${run}`;
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, steps: {}};
    const fact = (k, v) => {
        facts.steps[k] = v;
        console.log(`[fact] ${k}: ${JSON.stringify(v).slice(0, 2000)}`);
    };
    const ctx = app.contextPath;
    const u = (p) => app.url(`/index.php/${ctx}${p}`);
    const since = new Date();

    const {page, context, close} = await launch(app);
    const hits = await stubResolvers(context);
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
    const readPart = async (scope, url) => ({
        url: page.url().replace(/^.*index\.php/, ''),
        ids: await readIds(page, scope),
        markup: await rawHrefs(page, url),
        pressed: await pressIds(page, scope, hits),
    });

    try {
        await step('1 sign in as dbarnes', () => signIn(page, 'dbarnes', {contextPath: ctx}));
        await step('2 DOIs setup', () => (MODE === 'neighbour'
            ? setIssueDois(page, ctx, {prefix: '10.1234', format: 'Default'})
            : setIssueDois(page, ctx, {prefix: '10.1234', format: 'Custom pattern', submissions: 'jpk.v%vi%i.%a', issues: "jpk.v%vi%i&x'y"})));
        await snap('2-dois-saved');
        await step('3-4 URN plugin on, settings saved', () => setIssueUrns(page, ctx, {
            prefix: 'urn:nbn:de:0000-', suffix: 'pattern', issuePattern: MODE === 'neighbour' ? 'jpk.v%vi%i"u<v' : 'jpk.v%vi%i&u',
            namespace: 'urn:nbn:de', resolver: 'https://nbn-resolving.de/'}));
        await snap('4-urn-saved');
        await step('5 publish Vol. 2 No. 1 (2015)', () => publishIssue(page, ctx, ISSUE));
        await snap('5-published');
        await step('5 sign out', () => signOut(page, {origin: app.baseURL}));

        if (MODE !== 'neighbour') {
            await step('6 home page "Current Issue"', async () => {
                await page.goto(u('/index'));
                await idle(page);
                await snap('6-home');
                return {heading: flat(await page.locator('.current_issue_title').first().innerText().catch(() => null)), ...(await readPart('.current_issue', u('/index')))};
            });
        }
        await step('7 the header\'s "Current": the issue\'s page', async () => {
            await page.goto(u('/index'));
            await idle(page);
            await page.locator('.pkp_navigation_primary').getByRole('link', {name: 'Current', exact: true}).click();
            await idle(page);
            await snap('7-issue-page');
            const at = page.url();
            return {heading: flat(await page.locator('main h1, .page h1').first().innerText().catch(() => null)), ...(await readPart('.obj_issue_toc', at))};
        });
        if (MODE !== 'neighbour') {
            await step('8 the issue email to dbarnes', () => issueMail(app, 'dbarnes@mailinator.com', since));
        }
    } finally {
        record(name('facts'), facts);
        await close();
    }
});
