// Neighbour check of the fix for docs/issues/U51-A20-full-issue-asks-fee-of-no-amount.md {OJS}:
// the fix must leave an issue that does have a fee as it is. Same preconditions as walk.js, with
// "Purchase Issue" 20 saved beside "Association Membership" 7; ccorino presses the "Full Issue"
// "PDF" (the payment page for "Purchase Issue Fee", "20.00 (USD)"), and a signed-out visitor
// presses it (the Login page with the issue-purchase message). Runs alone, after its own reset.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_RUN=<nb-in|nb-out> PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/neighbour.js
const {forEachApp, launch, signIn, signOut, record, screen} = require('../../../probe');
const L = require('./lib');

forEachApp(async (app) => {
    if (app.name !== 'ojs') return console.log(`[neighbour] ${app.name}: no subscriptions; not walked`);
    if (!app.dataset) throw new Error('neighbour.js runs on a dataset fleet only (fleet-prep --dataset n)');
    const f = {app: app.name, line: app.line || 'main', failures: []};
    const fact = (k, v) => {
        f[k] = v;
        console.log(`[fact] ojs ${k}: ${L.flat(JSON.stringify(v), 1600)}`);
    };
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    L.watchFailures(page, f.failures);
    try {
        await signIn(page, 'dbarnes');
        fact('a access', await L.requireSubscriptions(page));
        fact('b payments', await L.setUpPayments(page, app, {instructions: 'ir1201g pay by cheque'}));
        fact('c payment types', await L.setPaymentTypes(page, app, {fees: {'Association Membership': 7, 'Purchase Issue': 20}}));
        fact('d issue access', await L.restrictIssue(page));
        fact('e issue galley', await L.createIssueGalley(page, {label: 'PDF', file: L.PDF('ir1201g-issue.pdf')}));
        await signIn(page, 'ccorino');
        await L.openIssue(page, app);
        fact('ccorino Full Issue PDF', await L.pressLink(page, 'Full Issue', 'PDF'));
        record('a20-nb-ccorino', await screen(page));
        await signOut(page);
        await L.openIssue(page, app);
        fact('visitor Full Issue PDF', await L.pressLink(page, 'Full Issue', 'PDF'));
        record('a20-nb-visitor', await screen(page));
    } catch (e) {
        f.error = String(e.stack || e.message).slice(0, 900);
        console.log(`[fact] ojs FAILED: ${f.error}`);
    } finally {
        console.log(`[fact] ojs failures: ${JSON.stringify(f.failures)}`);
        record(process.env.PROBE_NAME || 'a20-neighbour', f);
        await close();
    }
});
