// Issue report docs/issues/U51-A20-full-issue-asks-fee-of-no-amount.md (U51 A20) {OJS}: the
// report's Steps to reproduce, walked through the screens on PKP's default test dataset (a dataset
// fleet, harness.md "Dataset fleets"). The kit builds nothing.
//
// Preconditions, as dbarnes:
//   a. Settings › Distribution › "Access": "The journal will require subscriptions…", "Save"
//   b. Settings › Distribution › "Payments": "Enable", USD, "Manual Fee Payment", instructions, "Save"
//   c. "Payments" › "Payment Types": "Association Membership" 7, the other fees empty, "Save"
//   d. Issues › "Back Issues" › "Vol. 1 No. 2 (2014)" › "Edit" › "Access": "Subscription", "Save"
//   e. the same issue › "Issue Galleys" › "Create Issue Galley": "PDF", ir1201g-issue.pdf, "Save"
// Steps:
//   1. sign in as ccorino (Reader, no subscription)
//   2. the issue's page from "Archives": press the "Full Issue" "PDF"
//   3. press "Send notification of payment" (the journal's contact gets the notification)
//   4. control: back on the issue, press "Antimicrobial…"'s "PDF"
// Neighbour of the fix: neighbour.js beside it (runs alone).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/full-issue-asks-fee-of-no-amount/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 in front of both, PROBE_RUN=r35 in front of the run
// Facts: .reports/<feature>/<agent>/a20-facts[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, record, screen, shot, sql} = require('../../../probe');
const L = require('./lib');

const PDF_ARTICLE = 'Antimicrobial';
const CONTACT = 'rvaca@mailinator.com';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return console.log(`[walk] ${app.name}: no subscriptions; not walked`);
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet only (fleet-prep --dataset n)');
    const f = {app: app.name, line: app.line || 'main', failures: []};
    const fact = (k, v) => {
        f[k] = v;
        console.log(`[fact] ojs ${k}: ${L.flat(JSON.stringify(v), 1600)}`);
    };
    const queued = () => sql(app, 'select queued_payment_id, payment_data from queued_payments order by queued_payment_id').split('\n').filter(Boolean).map((l) => L.flat(l, 400));
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    L.watchFailures(page, f.failures);
    try {
        await signIn(page, 'dbarnes');
        fact('a access', await L.requireSubscriptions(page));
        fact('b payments', await L.setUpPayments(page, app, {instructions: 'ir1201g pay by cheque'}));
        fact('c payment types', await L.setPaymentTypes(page, app, {fees: {'Association Membership': 7}}));
        fact('d issue access', await L.restrictIssue(page));
        fact('e issue galley', await L.createIssueGalley(page, {label: 'PDF', file: L.PDF('ir1201g-issue.pdf')}));
        fact('queued payments before', queued());
        await signIn(page, 'ccorino');
        await L.openIssue(page, app);
        fact('2 links', await L.readLinks(page));
        record('a20-issue-page', await screen(page));
        fact('2 Full Issue PDF', await L.pressLink(page, 'Full Issue', 'PDF'));
        record('a20-payment-page', await screen(page));
        await shot(page, 'a20-payment-page').catch(() => {});
        fact('queued payments after', queued());
        const notify = page.getByRole('link', {name: 'Send notification of payment', exact: true});
        if (await notify.count()) {
            const since = Date.now();
            await notify.click();
            await page.waitForLoadState('load').catch(() => {});
            fact('3 notification sent', await L.landed(page));
            record('a20-notification-sent', await screen(page));
            const m = await app.mail.find({to: CONTACT, timeoutMs: 20_000}).catch((e) => ({error: e.message}));
            if (m && m.ID) {
                const full = await app.mail.fullMessage(m.ID);
                fact('3 mail to the contact', {subject: m.Subject, from: (m.From || {}).Address, created: m.Created, fresh: Date.parse(m.Created) >= since - 5000, text: L.flat(full.Text, 700)});
            } else fact('3 mail to the contact', m);
        } else fact('3 notification sent', 'no "Send notification of payment" on the page');
        await L.openIssue(page, app);
        fact('4 control article PDF', await L.pressLink(page, PDF_ARTICLE, 'PDF'));
        record('a20-control', await screen(page));

        await signOut(page);
    } catch (e) {
        f.error = String(e.stack || e.message).slice(0, 900);
        console.log(`[fact] ojs FAILED: ${f.error}`);
        await shot(page, 'a20-failed').catch(() => {});
    } finally {
        console.log(`[fact] ojs failures: ${JSON.stringify(f.failures)}`);
        record(process.env.PROBE_NAME || 'a20-facts', f);
        await close();
    }
});
