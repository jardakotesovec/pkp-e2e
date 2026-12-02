// Claim check INC1202 of spec U28 (Rule 16 "One-click access", register A9/A10; incidentals row
// "U28 Reviewers: review (one-click access)"): does a one-click review link a journal mailed on 3.4
// still open the review once the install is upgraded to 3.5?
//
// Drives OJS dataset fleet 3 on stable-3_5_0 loaded from PKP's 3.4 dataset (it reloads the database):
//   npm run fetch-datasets -- --line stable-3_4_0
//   PKP_E2E_LINE=stable-3_5_0 PKP_E2E_DATASET_BRANCH=stable-3_4_0 npm run fleet-prep -- --feature U28-up --dataset 3 --reset --apps ojs
//   PKP_E2E_LINE=stable-3_5_0 PKP_E2E_DATASET_BRANCH=stable-3_4_0 PROBE_FEATURE=U28-up PROBE_AGENT=ccinc1202 \
//     PROBE_NOTES_FEATURE=U28 PROBE_RUN=s1 node bin/probe.js ojs shared/playwright/checks/U28/INC1202/upgrade-key.js
//   (then PROBE_RUN=s2 for the second run; the runs reload the same database, so one after the other)
// Other parts: mint-34.php beside this file (run by this script with php8.2 against
// checkouts/stable-3_4_0/ojs; that checkout must exist: npm run fetch-apps -- --line stable-3_4_0).
// No other env part. REVIEW_ID (default 17: jjanssen on submission 12, unanswered, Review stage) picks
// the assignment the 3.4 key is minted for.
//
// Steps: (1) reload the 3.4 dump into the fleet's database; (2) mint the key with 3.4's own
// AccessKeyManager::createKey() as the 3.4 request email does, after turning "One-click Reviewer
// Access" on as 3.4's form stores it, and validate it with 3.4's own validateKey() (the control that
// the link worked before the upgrade); (3) the app's own `php tools/upgrade.php upgrade`; (4) the
// rows the migration left; (5) the 3.4 link opened signed out on the upgraded install, and signed in
// from the page it lands on; (6) controls minted on 3.5 by dbarnes through the screens: the setting
// as Settings shows it, a request to the same reviewer on submission 7, and "Send Reminder" on the
// same assignment, each email's link opened signed out; (7) the 3.4 link once more; (8) Rule 16 on
// the upgraded install with those links: opened again, the request link after the reminder, the
// reminder link while signed in as dbarnes, a decline through it and the link after, an accept and
// submit through a fresh request link and the link after, A9 on one review (request, "Send
// Reminder" window cancelled, then sent; the links after each), and with the setting off a request link
// (the plain wizard address).
// Facts: summary-<run>-ojs.json; screens: <step>-<run>-ojs.json/.png; the tool's output: upgrade-<run>-ojs.log.
const {spawnSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, idle, screen, shot, record, note, outFile, loc, serverLog} = require('../../../probe');

process.env.PKP_E2E_DATASET_BRANCH = process.env.PKP_E2E_DATASET_BRANCH || 'stable-3_4_0';
const {datasetFleet, loadDump, campaignCredentials, query} = require('../../../dataset');

const REPO = path.resolve(__dirname, '../../../../..');
const ROOT_34 = path.join(REPO, 'checkouts/stable-3_4_0/ojs');
const REVIEW_ID = Number(process.env.REVIEW_ID || 17);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const masked = (link) => (link || '').replace(/^https?:\/\/[^/]+/, '').replace(/(key(?:=|%3D))[^&%]+/gi, '$1…');
const R = () => require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
const SETTING = 'Include a secure link in the email invitation to reviewers.';

/** The editor's workflow of the submission. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: T});
    await idle(page);
    return modal;
}
const reviewerRow = (modal, name) => modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name});

/** Every email this install sent to `to` since `since`, oldest first, with its review link. */
async function mailsTo(app, to, since) {
    const host = new URL(app.baseURL).host;
    const found = await app.mail._search({to, since});
    const out = [];
    for (const m of found.messages || []) {
        const full = await app.mail.fullMessage(m.ID);
        const html = full.HTML || '';
        if (!html.includes(host)) continue;
        const links = [...html.matchAll(/href=['"]([^'"]+)['"]/g)].map((x) => x[1].replace(/&amp;/g, '&'));
        out.push({subject: full.Subject, at: m.Created, link: links.find((l) => /\/invitation\/accept/.test(l)) || links.find((l) => /\/reviewer\/submission/.test(l)) || null});
    }
    return out.sort((x, y) => String(x.at).localeCompare(String(y.at)));
}
async function waitMail(app, to, since, subject) {
    const deadline = Date.now() + T;
    for (;;) {
        const hit = (await mailsTo(app, to, since)).filter((m) => subject.test(m.subject));
        if (hit.length) return hit[hit.length - 1];
        if (Date.now() > deadline) throw new Error(`no email ${subject} to ${to} since ${since.toISOString()}`);
        await sleep(1000);
    }
}

/**
 * The link opened in a fresh browser that is not signed in: where it lands and what it shows. With
 * `signInAs`, when it lands on the Login page, that page's form is filled and "Login" pressed, and
 * where that lands is read too. With `asUser`, the browser is signed in as that user first (A10);
 * with `decline`, the wizard it lands on is declined ("Decline Review Request", the window's own
 * "Decline Review Request") and where that lands is read.
 */
async function openSignedOut(app, label, link, {signInAs, asUser, decline, submit} = {}) {
    const b = await launch(app);
    const log = serverLog(app);
    try {
        const page = b.page;
        if (asUser) await signIn(page, asUser, {contextPath: app.contextPath});
        const from = log.mark();
        const resp = await page.goto(link).catch((e) => ({error: e.message}));
        await page.waitForLoadState('load').catch(() => {});
        await page.locator('#reviewTabs, form#login, h1').first().waitFor({timeout: 10_000}).catch(() => {});
        await idle(page).catch(() => {});
        const shown = await screen(page);
        const out = await landing(page, link, resp);
        record(label, {...out, screen: shown});
        await shot(page, label);
        if (signInAs && out.login) {
            await loc(page, 'Login page username box', page.locator('input#username'));
            await page.locator('input#username').fill(signInAs);
            await page.locator('input#password').fill(signInAs + signInAs);
            await Promise.all([page.waitForLoadState('load'), page.locator('form#login button[type="submit"]').click()]);
            await page.locator('#reviewTabs, h1').first().waitFor({timeout: 10_000}).catch(() => {});
            await idle(page).catch(() => {});
            const after = await screen(page);
            out.afterSignIn = await landing(page, link, null);
            record(`${label}-signed-in`, {...out.afterSignIn, screen: after});
            await shot(page, `${label}-signed-in`);
        }
        if (submit && out.wizard) {
            const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
            const wizard = new ReviewWizardPage(page, app.contextPath);
            await wizard.accept();
            await wizard.continueToStep3();
            await wizard.typeComments('INC1202 review written through the one-click link.');
            // the list is select#recommendation on 3.5 (select#reviewerRecommendationId on main, the page object's)
            await page.locator('select#recommendation, select#reviewerRecommendationId').first().selectOption({label: 'Accept Submission'});
            await wizard.submitReview();
            await wizard.expectCompleted();
            record(`${label}-submitted`, await screen(page));
            out.afterSubmit = await landing(page, link, null);
        }
        if (decline && out.wizard) {
            const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
            const wizard = new ReviewWizardPage(page, app.contextPath);
            await wizard.openDecline();
            record(`${label}-decline-window`, await screen(page));
            await wizard.confirmDecline();
            await page.waitForLoadState('load').catch(() => {});
            await idle(page).catch(() => {});
            record(`${label}-declined`, await screen(page));
            out.afterDecline = await landing(page, link, null);
        }
        out.serverLog = log.since(from).map((l) => flat(typeof l === 'string' ? l : JSON.stringify(l), 300).replace(/(key=)[^\s&]+/g, '$1…')).slice(0, 20);
        return out;
    } finally {
        await b.close();
    }
}
async function landing(page, link, resp) {
    const body = flat(await page.locator('body').innerText().catch(() => ''), 500);
    return {
        link: masked(link),
        status: resp && typeof resp.status === 'function' ? resp.status() : resp && resp.error,
        url: masked(page.url()),
        title: await page.title(),
        headings: (await page.getByRole('heading').allInnerTexts().catch(() => [])).map((h) => flat(h, 120)).slice(0, 8),
        wizard: /\/reviewer\/submission/.test(page.url()) && (await page.locator('#reviewTabs').count()) > 0,
        wizardTabs: (await page.locator('#reviewTabs > ul li').allInnerTexts().catch(() => [])).map((t) => flat(t, 40)),
        submission: (page.url().match(/reviewer\/submission\/(\d+)/) || page.url().match(/submissionId=(\d+)/) || [])[1] || null,
        unavailable: (await page.getByRole('heading', {name: 'Invitation Unavailable'}).count()) > 0,
        login: (await page.locator('form#login').count()) > 0,
        bare404: body === '404 Not Found',
        body,
    };
}

/** On the open workflow of the submission: "Add Reviewer", the reviewer by name, "Add Reviewer" (the request email goes out). */
async function addReviewerOn(page, app, submissionId, reviewerName) {
    const modal = await openWorkflow(page, app, submissionId);
    const win = await R().openAddReviewerModal(page);
    await R().selectReviewer(page, win, reviewerName);
    const letter = win.frameLocator('iframe[id^="personalMessage"]').last().locator('body');
    for (let i = 0; i < 60 && !((await letter.innerText().catch(() => '')).trim()); i++) await sleep(500);
    const saved = page.waitForResponse((r) => /update-reviewer|updateReviewer/i.test(r.url()), {timeout: T}).catch(() => null);
    await win.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    const s = await saved;
    await win.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await reviewerRow(modal, reviewerName).first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    return {status: s ? s.status() : null};
}

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // the walk is a journal's; OMP's migration is the same pkp-lib file (read in the code)
    if (!app.dataset) throw new Error('this check drives a dataset fleet: fleet-prep --dataset (see the header)');
    const fleet = datasetFleet(app.name, app.dataset);
    if (!/stable-3_4_0/.test(fleet.source)) throw new Error(`the fleet loads ${fleet.source}: run with PKP_E2E_DATASET_BRANCH=stable-3_4_0`);
    const root = path.resolve(fleet.root);
    const sha = spawnSync('git', ['-C', path.join(root, 'lib/pkp'), 'rev-parse', '--short=10', 'HEAD'], {encoding: 'utf8'}).stdout.trim();
    const sha34 = spawnSync('git', ['-C', path.join(ROOT_34, 'lib/pkp'), 'rev-parse', '--short=10', 'HEAD'], {encoding: 'utf8'}).stdout.trim();
    const facts = {app: app.name, line: app.line, pkpLib35: sha, pkpLib34: sha34, reviewId: REVIEW_ID, dataset: path.relative(REPO, fleet.source)};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: flat(e.message, 400)};
            note(`INC1202 (${app.name}): step ${key} failed: ${flat(e.message, 200)}`);
        }
        return facts[key];
    };
    const version = () => query(fleet, "SELECT major || '.' || minor || '.' || revision || '.' || build FROM versions WHERE current = 1 AND product_type = 'core'")[0][0];

    // (1) the 3.4 database and files afresh
    loadDump(fleet, campaignCredentials(fleet));
    fs.rmSync(fleet.filesDir, {recursive: true, force: true});
    fs.cpSync(path.join(fleet.source, 'files'), fleet.filesDir, {recursive: true});
    fs.rmSync(fleet.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(fleet.cacheDir, {recursive: true});
    facts.versionLoaded = version();
    const [ra] = query(fleet, `SELECT ra.submission_id, u.username, ra.date_confirmed, ra.date_completed, ra.declined, ra.cancelled FROM review_assignments ra JOIN users u ON u.user_id = ra.reviewer_id WHERE ra.review_id = ${REVIEW_ID}`);
    facts.assignment = {submissionId: ra[0], reviewer: ra[1], confirmed: ra[2] || null, completed: ra[3] || null, declined: ra[4], cancelled: ra[5]};
    facts.accessKeysInDump = Number(query(fleet, 'SELECT count(*) FROM access_keys')[0][0]);

    // (2) the key, minted by 3.4's own code; its cache kept apart from the 3.5 fleet's
    const cache34 = outFile('cache-34');
    fs.rmSync(cache34, {recursive: true, force: true});
    fs.mkdirSync(cache34, {recursive: true});
    const config34 = outFile('config-34.inc.php');
    fs.writeFileSync(config34, fs.readFileSync(fleet.configFile, 'utf8').replace(/^(\[cache\][\s\S]*?^path\s*=\s*).*$/m, `$1${cache34}`));
    const mint = spawnSync('php8.2', [path.join(__dirname, 'mint-34.php'), ROOT_34, String(REVIEW_ID)], {cwd: ROOT_34, env: {...process.env, PKP_CONFIG_FILE: config34}, encoding: 'utf8'});
    const minted = JSON.parse((mint.stdout || '').trim().split('\n').pop() || 'null') || {};
    if (!minted.key) throw new Error(`mint-34.php failed (exit ${mint.status}): ${flat(mint.stdout + mint.stderr, 600)}`);
    const key = minted.key;
    facts.minted = {...minted, key: '…', stderr: flat(mint.stderr, 400)};
    // the link 3.4's EditorAction::createMail() writes into the request email (dispatcher url(): page reviewer/submission)
    const link34 = `${app.baseURL}/index.php/${minted.contextPath}/reviewer/submission?submissionId=${minted.submissionId}&reviewId=${minted.reviewId}&key=${key}`;
    facts.link34 = masked(link34);
    facts.accessKeysBefore = query(fleet, `SELECT access_key_id, context, user_id, assoc_id, expiry_date, key_hash = md5('${key}') FROM access_keys`);
    facts.settingBefore = query(fleet, "SELECT setting_value FROM journal_settings WHERE setting_name = 'reviewerAccessKeysEnabled'");

    // (3) the app's own upgrade
    const run = spawnSync('php', ['tools/upgrade.php', 'upgrade'], {cwd: root, env: {...process.env, PKP_CONFIG_FILE: path.resolve(fleet.configFile)}, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
    const output = `${run.stdout || ''}${run.stderr || ''}`;
    fs.writeFileSync(outFile('upgrade.log'), output);
    facts.upgrade = {
        exit: run.status,
        said: flat((output.match(/^(ERROR: Upgrade failed: .*|Successfully upgraded to version .*)$/m) || [])[1] || output.trim().split('\n').pop(), 260),
        i9197: output.split('\n').filter((l) => /I9197|access ?key|dynamic property|reviewAssignmentId|Not migrated/i.test(l)).map((l) => flat(l, 300)),
    };
    facts.versionAfter = version();
    fs.rmSync(fleet.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(fleet.cacheDir, {recursive: true});

    // (4) what the migration left
    const rowsNow = () => query(fleet, `SELECT invitation_id, type, status, user_id, context_id, key_hash IS NULL, key_hash = md5('${key}'), payload, expiry_date FROM invitations ORDER BY invitation_id`);
    facts.invitationsAfterUpgrade = rowsNow();
    facts.accessKeysTableAfter = query(fleet, "SELECT count(*) FROM information_schema.tables WHERE table_name = 'access_keys'")[0][0];
    facts.settingAfter = query(fleet, "SELECT setting_value FROM journal_settings WHERE setting_name = 'reviewerAccessKeysEnabled'");

    // (5) the 3.4 link, signed out; then signed in from where it lands
    await step('a1-34-link', () => openSignedOut(app, 'a1-34-link', link34, {signInAs: facts.assignment.reviewer}));

    // (6) the controls on 3.5, through dbarnes's screens
    const to = `${facts.assignment.reviewer}@mailinator.com`;
    const name = flat(query(fleet, `SELECT string_agg(us.setting_value, ' ' ORDER BY us.setting_name DESC) FROM user_settings us JOIN users u ON u.user_id = us.user_id WHERE u.username = '${facts.assignment.reviewer}' AND us.locale = 'en' AND us.setting_name IN ('givenName', 'familyName')`)[0][0]);
    facts.reviewerName = name;
    const ed = await launch(app);
    const page = ed.page;
    await signIn(page, 'dbarnes', {contextPath: app.contextPath});
    await step('c0-setting', async () => {
        const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
        const settings = new ReviewSettingsPage(page, app.contextPath);
        await settings.goto('Setup');
        await idle(page);
        const box = settings.setup.checkbox(SETTING);
        await box.waitFor({timeout: T});
        record('c0-setting', await screen(page));
        await shot(page, 'c0-setting');
        await loc(page, 'Review Setup one-click box', box);
        return {checked: await box.isChecked()};
    });
    await step('c0-workflow', async () => {
        const modal = await openWorkflow(page, app, Number(facts.assignment.submissionId));
        record('c0-workflow', await screen(page));
        await shot(page, 'c0-workflow');
        const row = reviewerRow(modal, name);
        return {row: flat(await row.first().innerText(), 300), buttons: (await row.first().getByRole('button').allInnerTexts()).map((x) => flat(x, 40))};
    });
    const since = new Date();
    // a request to the same reviewer on submission 7 (not on it in the dataset)
    await step('c1-request', async () => {
        const modal = await openWorkflow(page, app, 7);
        const win = await R().openAddReviewerModal(page);
        await R().selectReviewer(page, win, name);
        const letter = win.frameLocator('iframe[id^="personalMessage"]').last().locator('body');
        for (let i = 0; i < 60 && !((await letter.innerText().catch(() => '')).trim()); i++) await sleep(500);
        const saved = page.waitForResponse((r) => /update-reviewer|updateReviewer/i.test(r.url()), {timeout: T}).catch(() => null);
        await win.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        const s = await saved;
        await win.waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await reviewerRow(modal, name).first().waitFor({timeout: T}).catch(() => {});
        await idle(page);
        return {status: s ? s.status() : null};
    });
    const request = await step('c1-mail', () => waitMail(app, to, since, /^(Invitation to review|Manuscript Review Request)/));
    if (request.link) await step('c1-35-request-link', () => openSignedOut(app, 'c1-35-request-link', request.link));
    facts.invitationsAfterRequest = rowsNow();
    // "Send Reminder" on the same assignment: the row offers it once the response is overdue ("Edit", yesterday)
    await step('c2-overdue', async () => {
        const modal = await openWorkflow(page, app, Number(facts.assignment.submissionId));
        await R().clickRowAction(page, reviewerRow(modal, name), 'Edit');
        const edit = R().legacyModal(page, 'editReviewForm');
        await edit.locator('input.datepicker[id^="responseDueDate"]').waitFor({timeout: T});
        await idle(page);
        await R().pickDate(page, edit, 'responseDueDate', new Date(Date.now() - 24 * 3600 * 1000));
        await R().saveEditReview(page, edit);
        return 'ok';
    });
    await step('c2-reminder', async () => {
        const modal = await openWorkflow(page, app, Number(facts.assignment.submissionId));
        const row = reviewerRow(modal, name);
        await row.getByRole('button', {name: 'Send Reminder', exact: true}).waitFor({timeout: T});
        const win = await R().openSendReminder(page, row);
        await win.locator('.tox-tinymce').first().waitFor({timeout: T}).catch(() => {});
        await idle(page);
        record('c2-reminder-window', await screen(page));
        await R().submitSendReminder(page, win);
        await idle(page);
        return 'sent';
    });
    const reminder = await step('c2-mail', () => waitMail(app, to, since, /^A reminder to please complete your review/));
    if (reminder.link) await step('c2-35-reminder-link', () => openSignedOut(app, 'c2-35-reminder-link', reminder.link));
    facts.invitationsAfterReminder = rowsNow();
    await ed.close();

    // (7) the 3.4 link once more
    await step('a2-34-link-again', () => openSignedOut(app, 'a2-34-link-again', link34));

    // (8) Rule 16 on this 3.5 install, with the links of (6): the reminder link opened again (not used
    // up); the request link after the reminder (A9); the reminder link in a browser signed in as
    // dbarnes (A10); then declined through it, and opened once more (dead after a decline); a request
    // on submission 10 whose link is used to accept and submit the review, and opened once more (dead
    // after a submit); A9 on one review (a request, its "Send Reminder" window cancelled, then sent); then the setting off and a request to phudson on submission 10, whose link is
    // opened signed out and signed in from the Login page it lands on.
    if (reminder.link) await step('r1-reminder-link-again', () => openSignedOut(app, 'r1-reminder-link-again', reminder.link));
    if (request.link) await step('r2-request-link-after-reminder', () => openSignedOut(app, 'r2-request-link-after-reminder', request.link));
    if (reminder.link) await step('r3-reminder-link-as-dbarnes', () => openSignedOut(app, 'r3-reminder-link-as-dbarnes', reminder.link, {asUser: 'dbarnes'}));
    if (reminder.link) await step('r4-reminder-link-decline', () => openSignedOut(app, 'r4-reminder-link-decline', reminder.link, {decline: true}));
    if (reminder.link) await step('r5-reminder-link-after-decline', () => openSignedOut(app, 'r5-reminder-link-after-decline', reminder.link));
    facts.invitationsAfterDecline = rowsNow();
    const ed2 = await launch(app);
    await signIn(ed2.page, 'dbarnes', {contextPath: app.contextPath});
    const since3 = new Date();
    await step('r9-request-on', () => addReviewerOn(ed2.page, app, 10, name));
    const requestSubmit = await step('r9-mail', () => waitMail(app, to, since3, /^(Invitation to review|Manuscript Review Request)/));
    if (requestSubmit.link) {
        await step('r9-request-link-submit', () => openSignedOut(app, 'r9-request-link-submit', requestSubmit.link, {submit: true}));
        await step('r10-request-link-after-submit', () => openSignedOut(app, 'r10-request-link-after-submit', requestSubmit.link));
    }
    facts.invitationsAfterSubmit = rowsNow();
    // A9 on the same review: a request to amccrae on submission 12, its link opened; the response made
    // overdue; the row's "Send Reminder" window opened and closed with "Cancel"; the request link again;
    // then "Send Reminder" sent; the reminder link and the request link opened.
    const third = 'amccrae';
    const thirdName = flat(query(fleet, `SELECT string_agg(us.setting_value, ' ' ORDER BY us.setting_name DESC) FROM user_settings us JOIN users u ON u.user_id = us.user_id WHERE u.username = '${third}' AND us.locale = 'en' AND us.setting_name IN ('givenName', 'familyName')`)[0][0]);
    const sub = Number(facts.assignment.submissionId);
    const since4 = new Date();
    await step('m1-request', () => addReviewerOn(ed2.page, app, sub, thirdName));
    const req3 = await step('m1-mail', () => waitMail(app, `${third}@mailinator.com`, since4, /^(Invitation to review|Manuscript Review Request)/));
    if (req3.link) await step('m2-request-link', () => openSignedOut(app, 'm2-request-link', req3.link));
    await step('m3-overdue', async () => {
        const modal = await openWorkflow(ed2.page, app, sub);
        await R().clickRowAction(ed2.page, reviewerRow(modal, thirdName), 'Edit');
        const edit = R().legacyModal(ed2.page, 'editReviewForm');
        await edit.locator('input.datepicker[id^="responseDueDate"]').waitFor({timeout: T});
        await idle(ed2.page);
        await R().pickDate(ed2.page, edit, 'responseDueDate', new Date(Date.now() - 24 * 3600 * 1000));
        await R().saveEditReview(ed2.page, edit);
        return 'ok';
    });
    if (req3.link) await step('m3-request-link-after-edit', () => openSignedOut(app, 'm3-request-link-after-edit', req3.link));
    await step('m4-reminder-cancelled', async () => {
        const modal = await openWorkflow(ed2.page, app, sub);
        const win = await R().openSendReminder(ed2.page, reviewerRow(modal, thirdName));
        await win.locator('.tox-tinymce').first().waitFor({timeout: T}).catch(() => {});
        await idle(ed2.page);
        record('m4-reminder-window', await screen(ed2.page));
        await win.locator('form#sendReminderForm').locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).first().click();
        await win.locator('form#sendReminderForm').waitFor({state: 'hidden', timeout: T});
        await idle(ed2.page);
        return {mailsSince: (await mailsTo(app, `${third}@mailinator.com`, since4)).map((m) => m.subject)};
    });
    facts.invitationsAfterCancel = rowsNow();
    if (req3.link) await step('m5-request-link-after-cancel', () => openSignedOut(app, 'm5-request-link-after-cancel', req3.link));
    await step('m6-reminder-sent', async () => {
        const modal = await openWorkflow(ed2.page, app, sub);
        const win = await R().openSendReminder(ed2.page, reviewerRow(modal, thirdName));
        await win.locator('.tox-tinymce').first().waitFor({timeout: T}).catch(() => {});
        await idle(ed2.page);
        await R().submitSendReminder(ed2.page, win);
        await idle(ed2.page);
        return 'sent';
    });
    const rem3 = await step('m6-mail', () => waitMail(app, `${third}@mailinator.com`, since4, /^A reminder to please complete your review/));
    if (rem3.link) await step('m7-reminder-link', () => openSignedOut(app, 'm7-reminder-link', rem3.link));
    if (req3.link) await step('m7-request-link-after-send', () => openSignedOut(app, 'm7-request-link-after-send', req3.link));
    facts.invitationsAfterSameReviewReminder = rowsNow();
    await step('r6-setting-off', async () => {
        const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
        const settings = new ReviewSettingsPage(ed2.page, app.contextPath);
        await settings.goto('Setup');
        await idle(ed2.page);
        const box = settings.setup.checkbox(SETTING);
        await box.uncheck();
        await settings.setup.save();
        await idle(ed2.page);
        await settings.goto('Setup'); // the read after a fresh load of the page
        await idle(ed2.page);
        await settings.setup.checkbox(SETTING).waitFor({timeout: T});
        record('r6-setting-off', await screen(ed2.page));
        return {checkedAfterReload: await settings.setup.checkbox(SETTING).isChecked()};
    });
    const other = 'phudson';
    const otherName = flat(query(fleet, `SELECT string_agg(us.setting_value, ' ' ORDER BY us.setting_name DESC) FROM user_settings us JOIN users u ON u.user_id = us.user_id WHERE u.username = '${other}' AND us.locale = 'en' AND us.setting_name IN ('givenName', 'familyName')`)[0][0]);
    const since2 = new Date();
    await step('r7-request-off', () => addReviewerOn(ed2.page, app, 10, otherName));
    await ed2.close();
    const requestOff = await step('r7-mail', () => waitMail(app, `${other}@mailinator.com`, since2, /^(Invitation to review|Manuscript Review Request)/));
    if (requestOff.link) await step('r8-request-link-setting-off', () => openSignedOut(app, 'r8-request-link-setting-off', requestOff.link, {signInAs: other}));
    facts.invitationsAtEnd = query(fleet, "SELECT invitation_id, user_id, status, payload FROM invitations WHERE type = 'reviewerAccess' ORDER BY 1");

    record('summary', facts);
    const s = (k) => (facts[k] && !facts[k].error ? `${facts[k].wizard ? 'wizard' : facts[k].login ? 'login' : facts[k].unavailable ? 'unavailable' : facts[k].bare404 ? 'bare404' : facts[k].url}` : JSON.stringify(facts[k]));
    console.log(`[ojs] 3.4 ${facts.versionLoaded} → ${facts.versionAfter} exit ${facts.upgrade.exit}; key valid on 3.4: ${!!minted.validatedBy34}; invitations after upgrade: ${JSON.stringify(facts.invitationsAfterUpgrade)}; 3.4 link: ${s('a1-34-link')}${facts['a1-34-link'] && facts['a1-34-link'].afterSignIn ? ` → signed in: ${facts['a1-34-link'].afterSignIn.wizard ? 'wizard' : facts['a1-34-link'].afterSignIn.url}` : ''}; 3.5 request link: ${s('c1-35-request-link')}; 3.5 reminder link: ${s('c2-35-reminder-link')}; 3.4 link again: ${s('a2-34-link-again')}`);
    console.log(`[ojs] rule 16: again ${s('r1-reminder-link-again')}; request after reminder ${s('r2-request-link-after-reminder')}; as dbarnes ${s('r3-reminder-link-as-dbarnes')} (${facts['r3-reminder-link-as-dbarnes'] && facts['r3-reminder-link-as-dbarnes'].status}); decline → ${facts['r4-reminder-link-decline'] && facts['r4-reminder-link-decline'].afterDecline ? facts['r4-reminder-link-decline'].afterDecline.url : JSON.stringify(facts['r4-reminder-link-decline'])}; after decline ${s('r5-reminder-link-after-decline')}; submit → ${facts['r9-request-link-submit'] && facts['r9-request-link-submit'].afterSubmit ? facts['r9-request-link-submit'].afterSubmit.wizardTabs.join('/') : JSON.stringify(facts['r9-request-link-submit'])}; after submit ${s('r10-request-link-after-submit')}; same review: request ${s('m2-request-link')}, after edit ${s('m3-request-link-after-edit')}, after cancel ${s('m5-request-link-after-cancel')} (${JSON.stringify(facts['m4-reminder-cancelled'])}), reminder ${s('m7-reminder-link')}, request after send ${s('m7-request-link-after-send')}; setting off ${JSON.stringify(facts['r6-setting-off'])} → link ${s('r8-request-link-setting-off')} → signed in ${facts['r8-request-link-setting-off'] && facts['r8-request-link-setting-off'].afterSignIn ? facts['r8-request-link-setting-off'].afterSignIn.wizard : '?'}`);
});
