// U21 A27 issue walk: after signing in afresh in another tab, the submission wizard resends a refused save that cannot
// succeed and shows only "An unexpected error". Steps (docs/issues/U21-A27-wizard-signed-in-again-resends-refused-save.md),
// on the default dataset, the same on every app (author ccorino; OMP aclark):
//   1-3 sign in, "Make a Submission", "Begin Submission", Continue past "Upload Files" to "Details";
//   4   a second tab of the same browser: the dashboard, user menu "Logout", sign in again; close it;
//   5   back in the wizard (not reloaded): an abstract typed, "Continue" (the save is refused);
//   6   "OK" in the dialog, then about 70 s watched (resends, the dialog, the footer, the buttons);
//   7   reload, "Yes" in "Unsaved Changes";  8 reload again, "Details", the abstract read back.
// MODE=neighbour: the path a fix must leave alone, run alone: the same author types an abstract on "Details" and presses
//   "Continue" with the browser offline (a lost connection), online again after 3 s: the retry, "Last saved".
//
//   npm run fleet-prep -- --feature issues-ir1201o --dataset 7 --reset
//   PROBE_FEATURE=issues-ir1201o PROBE_AGENT=ir1201o node bin/probe.js all shared/playwright/checks/issues/wizard-signed-in-again-resends-refused-save/walk.js
//   (MODE=neighbour in front for the neighbour check; PKP_E2E_LINE=stable-3_5_0 and the line's fleet for 3.5)
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const TITLE = 'ir1201o signed in again';
const ABSTRACT = 'ir1201o abstract typed after signing in again.';
const ABS_ID = 'titleAbstract-abstract-control-en';
const WATCH_S = 70;

forEachApp(async (app) => {
    const author = app.name === 'omp' ? 'aclark' : 'ccorino';
    const o = {app: app.name, line: app.line || 'main', mode: MODE, author};
    const {page, close} = await launch(app);
    await page.addInitScript(L.watchFooter);
    const traffic = [];
    const errs = [];
    const tok = (t) => (t ? String(t).slice(0, 6) : t);
    page.on('response', async (r) => {
        const u = r.url();
        if (!/\/api\/v1\//.test(u) || r.request().method() === 'GET') return;
        const h = r.request().headers();
        const e = {at: Date.now(), op: h['x-http-method-override'] || r.request().method(), url: u.replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: r.status(), token: tok(h['x-csrf-token'])};
        traffic.push(e);
        if (r.status() >= 400) e.body = L.flat(await r.text().catch(() => null), 300);
    });
    page.on('requestfailed', (r) => {
        if (!/\/api\/v1\//.test(r.url())) return;
        traffic.push({at: Date.now(), op: r.headers()['x-http-method-override'] || r.method(), url: r.url().replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: 0});
    });
    page.on('pageerror', (e) => errs.push({at: Date.now(), text: L.flat(e.message, 200)}));
    page.on('dialog', async (d) => { if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
    let t0 = Date.now();
    const rel = (x) => Math.round((x - t0) / 100) / 10;
    const writes = (from) => traffic.filter((x) => x.at >= from && !/_test\//.test(x.url)).map((x) => ({op: x.op, url: x.url, status: x.status, atS: rel(x.at), token: x.token, body: x.body}));
    const footerLog = async (from) => (await page.evaluate(() => window.__footer || []).catch(() => [])).filter((x) => x.at >= from).map((x) => ({atS: rel(x.at), text: x.text}));
    const errsSince = (from) => errs.filter((x) => x.at >= from).map((x) => ({atS: rel(x.at), text: x.text}));
    const pageToken = (p) => p.evaluate(() => (window.pkp && pkp.currentUser ? pkp.currentUser.csrfToken : null)).catch(() => null);
    let n = 0;
    const snap = async (name, facts) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: L.flat(e.message)}));
        if (facts) s.facts = facts;
        const id = `${MODE}-${String(++n).padStart(2, '0')}-${name}`;
        record(id, s);
        await shot(page, id).catch(() => {});
        return s;
    };
    const errDialog = () => page.getByRole('dialog').filter({hasText: /^\s*Error/});
    const dialogText = async () => ((await errDialog().isVisible().catch(() => false)) ? L.flat(await errDialog().innerText().catch(() => null), 300) : null);
    const pressOk = async () => { if (await errDialog().isVisible().catch(() => false)) await errDialog().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); };
    const richText = (id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null), id).catch(() => null);
    const openDetails = async () => {
        await page.locator('button.pkpSteps__step__label').filter({hasText: L.endAnchored('Details')}).first().click().catch(() => {});
        await page.locator(`#${ABS_ID}_ifr`).waitFor({timeout: L.T}).catch(() => {});
        await L.sleep(1500);
    };
    try {
        // 1-3: sign in, start a submission, on to "Details".
        await signIn(page, author);
        o.submissionId = await L.beginSubmission(page, app, {title: TITLE, section: 'Articles'});
        o.firstStep = await L.currentStep(page);
        if (/Upload Files\s*$/.test(o.firstStep)) await L.pressContinue(page); // 3.5 OPS opens on "Details"
        o.detailsStep = await L.currentStep(page);
        await page.locator(`#${ABS_ID}_ifr`).waitFor({state: 'visible', timeout: L.T});

        if (MODE === 'neighbour') {
            await L.typeRich(page, ABS_ID, ABSTRACT);
            await page.context().setOffline(true);
            t0 = Date.now();
            await L.pressContinue(page);
            await page.waitForFunction(() => /Reconnecting/.test((document.querySelector('.submissionWizard__lastSaved') || {}).textContent || ''), null, {timeout: 10_000}).catch(() => {});
            o.offline = {controls: await L.readControls(page), errorDialog: await dialogText()};
            await snap('offline', o.offline);
            await L.sleep(3000);
            await page.context().setOffline(false);
            await page.waitForFunction(() => /Last saved/.test((document.querySelector('.submissionWizard__lastSaved') || {}).textContent || ''), null, {timeout: 45_000}).catch(() => {});
            await L.sleep(1000);
            o.online = {writes: writes(t0), footer: await footerLog(t0), controls: await L.readControls(page), errorDialog: await dialogText(), pageErrors: errsSince(t0)};
            await snap('back-online', o.online);
            await page.reload();
            await idle(page);
            o.reloadUnsavedDialog = await page.getByRole('dialog').filter({hasText: /Unsaved Changes/}).waitFor({timeout: 4000}).then(() => true).catch(() => false);
            await openDetails();
            o.readBack = {abstract: await richText(ABS_ID)};
            await snap('read-back', o.readBack);
            return;
        }

        // 4: a second tab of the same browser signs out and back in.
        o.tokenBefore = tok(await pageToken(page));
        const p2 = await page.context().newPage();
        await p2.goto(app.url(`/index.php/${app.contextPath}${L.localeSeg(app)}/submissions`));
        await idle(p2).catch(() => {});
        o.tab2Landing = p2.url().replace(/^https?:\/\/[^/]+/, '');
        await L.logout(p2);
        o.tab2AfterLogout = p2.url().replace(/^https?:\/\/[^/]+/, '');
        await signIn(p2, author);
        await idle(p2).catch(() => {});
        o.tab2AfterSignIn = p2.url().replace(/^https?:\/\/[^/]+/, '');
        o.tokenTab2 = tok(await pageToken(p2));
        await p2.close();
        o.tokenWizardAfter = tok(await pageToken(page));

        // 5: back in the wizard: the abstract, "Continue".
        await L.typeRich(page, ABS_ID, ABSTRACT);
        t0 = Date.now();
        o.next = await L.pressContinue(page);
        o.dialogAt = await errDialog().waitFor({timeout: 10_000}).then(() => rel(Date.now())).catch(() => null);
        o.dialog = await dialogText();
        o.stepAfter = await L.currentStep(page);
        await snap('refused', {writes: writes(t0), dialog: o.dialog});
        // 6: OK within a few seconds, then watch.
        await page.waitForTimeout(Math.max(0, t0 + 3000 - Date.now()));
        await pressOk();
        o.okAt3s = {dialogAfterOk: await dialogText(), controls: await L.readControls(page)};
        // Each sample: is the dialog open again? Then "OK" (as the author would) and the controls behind it.
        o.samples = [];
        for (const s of [6, 15, 36, WATCH_S]) {
            await page.waitForTimeout(Math.max(0, t0 + s * 1000 - Date.now()));
            const dialog = await dialogText();
            if (s === 36) await snap('after-36s');
            await pressOk();
            o.samples.push({atS: s, dialog, controls: await L.readControls(page)});
        }
        o.watched = {writes: writes(t0), footer: await footerLog(t0), pageErrors: errsSince(t0)};
        await snap('after-watch', o.watched);
        await pressOk();
        // 7: reload, "Yes".
        const t2 = Date.now();
        await page.reload();
        await idle(page);
        const unsaved = page.getByRole('dialog').filter({hasText: /Unsaved Changes/});
        o.reload = {unsavedDialog: await unsaved.waitFor({timeout: 5000}).then(() => true).catch(() => false)};
        if (o.reload.unsavedDialog) {
            o.reload.dialogText = L.flat(await unsaved.innerText().catch(() => null), 300);
            await snap('reload-unsaved');
            await unsaved.getByRole('button', {name: 'Yes', exact: true}).click().catch(() => {});
            await L.sleep(6000);
        }
        o.reload.writes = writes(t2);
        o.reload.dialog = await dialogText();
        o.reload.controls = await L.readControls(page);
        o.reload.pageErrors = errsSince(t2);
        await pressOk();
        // 8: reload again, read the abstract.
        await page.reload();
        await idle(page);
        o.reload2UnsavedDialog = await page.getByRole('dialog').filter({hasText: /Unsaved Changes/}).waitFor({timeout: 4000}).then(() => true).catch(() => false);
        await openDetails();
        o.readBack = {abstract: await richText(ABS_ID), controls: await L.readControls(page)};
        await snap('read-back', o.readBack);
    } catch (e) {
        o.error = L.flat(e.stack || e.message, 800);
        await snap('error').catch(() => {});
    } finally {
        o.allWrites = writes(0);
        o.allPageErrors = errs.map((x) => x.text);
        record(`facts-${MODE}`, o);
        console.log(`[ir1201o ${app.name} ${o.line} ${MODE}]`, JSON.stringify(o).slice(0, 4000));
        await close();
    }
});
