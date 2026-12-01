// Issue report docs/issues/U52-A3-A9-payment-link-blank-page-when-payments-off.md (U52 A3, A9):
// a payment page asked for while the journal takes no payments gives a blank error page (no method
// set up, or the membership address with "Enable" unticked) or opens as before (a fee link with
// "Enable" unticked). Takes the report's Steps on PKP's default test dataset (a dataset fleet,
// harness.md "Dataset fleets"), journal `publicknowledge`, submission 7. The kit builds nothing.
//
//   1. sign in as dsokoloff; type {journal}/user/payMembership (payments never set up)
//   2. sign in as dbarnes; Settings › Distribution › "Payments": "Enable", "US Dollar",
//      "Manual Fee Payment", instructions "Pay by cheque ir1201h", "Save"
//   3. "Payments" › "Payment Types": "Article Processing Charge" 50, "Save"
//   4. submission 7: "Accept Submission", "Request publication fee (50 USD)", "Record Decision"
//   5. sign in as dsokoloff; "Tasks": the publication-fee task (the control: a journal that takes
//      payments shows the payment page)
//   6. sign in as dbarnes; "Payments": the instructions emptied, "Save"
//   7. sign in as dsokoloff; the task again
//   8. sign in as dbarnes; "Payments": the instructions typed again, "Save"; "Enable" unticked, "Save"
//   9. sign in as dsokoloff; the task again; "Send notification of payment"
//  10. type {journal}/user/payMembership again ("Enable" unticked, the manual method set up)
//
// WALK_MODE=neighbour runs the fix trial's neighbour alone, on a freshly reset install: steps 2 to 5,
// then the membership address on the journal that takes payments (its payment page must still
// open), then payment/pay/999999 (a request that does not exist: the "Payment" page).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/payment-link-blank-page-when-payments-off/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=<feature-3_5> PROBE_AGENT=<id> node bin/probe.js ojs …/walk.js
// Facts: .reports/<feature>/<id>/pay-facts[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, screen, shot, record, sql, serverLog} = require('../../../probe');

const SUBMISSION = 7;
const AUTHOR = 'dsokoloff';
const INSTRUCTIONS = 'Pay by cheque ir1201h';
const FEE = 50;
const NEIGHBOUR = process.env.WALK_MODE === 'neighbour';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // only a journal has these pages (OMP and OPS answer 404)
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const {typeAddress, setUpPayments, setApc, acceptRequestingFee, pressFeeTask, mailFacts, mailCount, changePayments, navigate, sleep} = require('./lib');

    const facts = {app: app.name, line: app.line || 'main', mode: NEIGHBOUR ? 'neighbour' : 'steps'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${k}: ${JSON.stringify(v).slice(0, 2500)}`);
    };
    const log = serverLog(app);
    const ctx = `/${app.contextPath}/`;
    let mark = log.mark();
    const logged = () => {
        const lines = log.since(mark, {only: ctx});
        mark = log.mark();
        return lines;
    };
    const stored = () => ({
        journal: sql(app, "SELECT setting_name, setting_value FROM journal_settings WHERE setting_name IN ('paymentsEnabled','currency','paymentPluginName','publicationFee','membershipFee','contactEmail') ORDER BY 1"),
        plugin: sql(app, "SELECT setting_name, setting_value FROM plugin_settings WHERE plugin_name ILIKE 'manualpayment%' ORDER BY 1"),
        queued: sql(app, 'SELECT count(*) FROM queued_payments'),
    });
    const contact = sql(app, "SELECT setting_value FROM journal_settings WHERE setting_name = 'contactEmail' LIMIT 1");
    const authorMail = `${AUTHOR}@mailinator.com`;

    const requestFee = async () => {
        await signIn(page, 'dbarnes');
        fact('2 payments', await setUpPayments(page, app, {currency: 'USD', instructions: INSTRUCTIONS}));
        fact('3 payment types', await setApc(page, app, FEE));
        fact('4 accept', await acceptRequestingFee(page, app, SUBMISSION, `Request publication fee (${FEE} USD)`));
        await sleep(3000);
        const request = await mailFacts(app, authorMail, 'Payment Request Notification');
        const link = request && request.links.find((l) => /payment\/pay\/\d+/.test(l));
        fact('4 email to the author', request && {subject: request.subject, to: request.to, text: request.text, payLink: link});
        fact('4 stored', stored());
        await signIn(page, AUTHOR);
        fact('5 task, payments set up', await pressFeeTask(page, app, {emailLink: link}));
        record('pay-5-control', await screen(page));
        fact('5 server log', logged());
        return link;
    };

    const {page, close} = await launch(app);
    try {
        fact('0 stored', stored());
        if (NEIGHBOUR) {
            await requestFee();
            fact('nb membership address, payments set up', await typeAddress(page, app, 'user/payMembership'));
            record('pay-nb-membership', await screen(page));
            fact('nb a request that does not exist', await typeAddress(page, app, 'payment/pay/999999'));
            record('pay-nb-unknown-request', await screen(page));
            fact('nb server log', logged());
            fact('nb stored', stored());
            return;
        }

        // 1
        await signIn(page, AUTHOR);
        fact('1 membership address, payments never set up', await typeAddress(page, app, 'user/payMembership'));
        record('pay-1-membership', await screen(page));
        await shot(page, 'pay-1-membership').catch(() => {});
        fact('1 server log', logged());
        fact('1 stored', stored());

        // 2 to 5
        const emailLink = await requestFee();

        // 6, 7
        await signIn(page, 'dbarnes');
        fact('6 instructions emptied', await changePayments(page, app, {instructions: ''}));
        fact('6 stored', stored());
        await signIn(page, AUTHOR);
        logged();
        fact('7 task, instructions emptied', await pressFeeTask(page, app, {emailLink}));
        record('pay-7-instructions-emptied', await screen(page));
        await shot(page, 'pay-7-instructions-emptied').catch(() => {});
        fact('7 server log', logged());

        // 8, 9
        await signIn(page, 'dbarnes');
        fact('8 instructions back, "Enable" unticked', await changePayments(page, app, {instructions: INSTRUCTIONS, enable: false}));
        fact('8 stored', stored());
        await signIn(page, AUTHOR);
        logged();
        fact('9 task, "Enable" unticked', await pressFeeTask(page, app, {emailLink}));
        record('pay-9-enable-unticked', await screen(page));
        await shot(page, 'pay-9-enable-unticked').catch(() => {});
        const notify = page.getByRole('link', {name: 'Send notification of payment', exact: true});
        const mailBefore = await mailCount(app, contact, 'Manual Payment Notification');
        if (await notify.isVisible().catch(() => false)) {
            fact('9 "Send notification of payment"', await navigate(page, () => notify.click()));
            record('pay-9-notified', await screen(page));
            await sleep(5000);
        } else fact('9 "Send notification of payment"', 'not offered');
        fact('9 "Manual Payment Notification" emails to the principal contact', {contact, before: mailBefore, after: await mailCount(app, contact, 'Manual Payment Notification')});
        fact('9 server log', logged());

        // 10
        const queuedBefore = stored().queued;
        fact('10 membership address, "Enable" unticked', await typeAddress(page, app, 'user/payMembership'));
        record('pay-10-membership-enable-unticked', await screen(page));
        await shot(page, 'pay-10-membership-enable-unticked').catch(() => {});
        fact('10 server log', logged());
        fact('10 queued payments before and after', {before: queuedBefore, after: stored().queued});
        await signOut(page);
    } finally {
        record('pay-facts', facts);
        await close();
    }
});
