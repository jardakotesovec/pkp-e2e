// Helpers of walk.js (issue report U28 A21): the 3.4 screens before the upgrade, the upgrade itself,
// the mailbox, and where a link lands when opened signed out. Requiring this file runs nothing.
// openSignedOut(), landing() and the mailbox reads are copied from the claim check
// shared/playwright/checks/U28/INC1202/upgrade-key.js, so this folder stays self-contained.
const {spawnSync, execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const {launch, signIn, idle, screen, shot, record, loc, serverLog} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
/** A link with its key masked, for the records (the key is a credential of the test install). */
const masked = (link) => (link || '').replace(/^https?:\/\/[^/]+/, '').replace(/(key(?:=|%3D))[^&%]+/gi, '$1…');
const SETTING = 'Include a secure link in the email invitation to reviewers.';

/** The 3.4 install the steps start on: dataset fleet 8 of the stable-3_4_0 line (fleet-prep, see walk.js). */
function fleet34(appName, feature = 'issues-u28r9-3_4') {
    const file = path.join(REPO, '.reports', feature, 'fleet.json');
    if (!fs.existsSync(file)) throw new Error(`no ${path.relative(REPO, file)}: prepare the 3.4 fleet first (walk.js header)`);
    const entry = JSON.parse(fs.readFileSync(file, 'utf8')).apps[appName];
    if (!entry) throw new Error(`${path.relative(REPO, file)} holds no ${appName}`);
    const config = fs.readFileSync(path.join(REPO, entry.configFile), 'utf8');
    return {
        baseURL: entry.probeURL,
        db: entry.db,
        root: path.join(REPO, entry.root),
        configFile: path.join(REPO, entry.configFile),
        filesDir: (config.match(/^files_dir\s*=\s*"?([^"\n]+)"?\s*$/m) || [])[1],
        contextPath: entry.contextPath,
    };
}

/** Sign in on a 3.4 install's own Login page (its addresses carry no locale). */
async function signIn34(page, origin, contextPath, username) {
    await page.goto(`${origin}/index.php/${contextPath}/login`);
    await page.locator('input#username').fill(username);
    await page.locator('input#password').fill(username + username);
    await Promise.all([page.waitForLoadState('load'), page.locator('form#login button[type="submit"]').click()]);
    await idle(page).catch(() => {});
}

/** 3.4: Settings › Workflow › Review › Setup, tick "Include a secure link …", "Save". Returns the box after a fresh load. */
async function turnOnOneClick34(page, origin, contextPath) {
    await page.goto(`${origin}/index.php/${contextPath}/management/settings/workflow#review/reviewSetup`);
    await idle(page);
    const box = page.getByRole('checkbox', {name: SETTING});
    await box.waitFor({timeout: T});
    await loc(page, '3.4 Review Setup one-click box', box);
    const before = await box.isChecked();
    await box.check();
    const form = page.locator('form').filter({has: box});
    const saved = page.waitForResponse((r) => r.request().method() !== 'GET' && /contexts\/\d+/.test(r.url()), {timeout: T}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const s = await saved;
    await idle(page);
    await page.reload();
    await idle(page);
    const after = page.getByRole('checkbox', {name: SETTING});
    await after.waitFor({timeout: T});
    return {before, saveStatus: s ? s.status() : null, afterReload: await after.isChecked()};
}

/**
 * 3.4: the submission's workflow at the review stage, "Add Reviewer", "Select Reviewer" on the
 * reviewer's card, then the form's "Add Reviewer" (the request email goes out with the message as
 * the form fills it).
 */
async function addReviewer34(page, origin, contextPath, submissionId, stageId, reviewerName, label) {
    await page.goto(`${origin}/index.php/${contextPath}/workflow/index/${submissionId}/${stageId}`);
    await idle(page);
    const grid = page.locator('[id^="component-grid-users-reviewer-reviewergrid"]').first();
    await grid.getByRole('link', {name: 'Add Reviewer'}).click();
    const modal = page.locator('.pkp_modal_panel').last();
    const card = modal.locator('.listPanel__item').filter({hasText: reviewerName}).first();
    await card.waitFor({timeout: T});
    await idle(page);
    const select = card.getByRole('button', {name: new RegExp(`Select ${reviewerName}|Select Reviewer`)}).first();
    await loc(page, '3.4 Add Reviewer card select', select);
    await select.click();
    const submit = modal.getByRole('button', {name: 'Add Reviewer', exact: true});
    await submit.waitFor({state: 'visible', timeout: T});
    // the request message is filled by the template's AJAX fetch
    const letter = modal.frameLocator('iframe[id^="personalMessage"]').first().locator('body');
    for (let i = 0; i < 60 && !(await letter.innerText().catch(() => '')).trim(); i++) await sleep(500);
    await idle(page);
    record(`${label}-form`, await screen(page));
    await shot(page, `${label}-form`);
    const saved = page.waitForResponse((r) => /updateReviewer/i.test(r.url()), {timeout: T}).catch(() => null);
    await submit.click();
    const s = await saved;
    await modal.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    await grid.getByText(reviewerName).first().waitFor({timeout: T}).catch(() => {});
    record(label, await screen(page));
    await shot(page, label);
    return {status: s ? s.status() : null, row: flat(await grid.getByRole('row').filter({hasText: reviewerName}).first().innerText().catch(() => ''), 200)};
}

/** Every email to `to` since `since` whose text names `host`, oldest first, with its review link. */
async function mailsTo(app, to, since, host) {
    const found = await app.mail._search({to, since});
    const out = [];
    for (const m of found.messages || []) {
        const full = await app.mail.fullMessage(m.ID);
        const html = full.HTML || full.Text || '';
        if (!html.includes(host)) continue;
        const links = [...html.matchAll(/href=['"]([^'"]+)['"]/g)].map((x) => x[1].replace(/&amp;/g, '&'));
        out.push({
            subject: full.Subject,
            at: m.Created,
            link: links.find((l) => /\/invitation\/accept/.test(l)) || links.find((l) => /\/reviewer\/submission/.test(l)) || null,
        });
    }
    return out.sort((x, y) => String(x.at).localeCompare(String(y.at)));
}
async function waitMail(app, to, since, host, test = () => true) {
    const deadline = Date.now() + T;
    for (;;) {
        const hit = (await mailsTo(app, to, since, host)).filter(test);
        if (hit.length) return hit[hit.length - 1];
        if (Date.now() > deadline) throw new Error(`no email to ${to} naming ${host} since ${since.toISOString()}`);
        await sleep(1000);
    }
}

/**
 * The 3.4 install's database and files become the upgraded install's: the database copied whole
 * (createdb from it as template) over the fleet's, the files dir copied, the fleet's cache emptied.
 * On a real install the code is replaced in place; here the two installs are two servers.
 */
function takeOver(from, fleet, {dropDatabase, campaignCredentials}) {
    const creds = campaignCredentials(fleet);
    const env = {...process.env, ...(creds.password ? {PGPASSWORD: creds.password} : {})};
    const conn = [...(creds.host ? ['-h', creds.host] : []), ...(creds.username ? ['-U', creds.username] : [])];
    dropDatabase(fleet.db, creds);
    for (let attempt = 1; ; attempt++) {
        const r = spawnSync('createdb', [...conn, '-T', from.db, fleet.db], {env, encoding: 'utf8'});
        if (r.status === 0) break;
        if (attempt >= 10) throw new Error(`createdb -T ${from.db} ${fleet.db} failed: ${(r.stderr || '').trim()}`);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
    }
    fs.rmSync(fleet.filesDir, {recursive: true, force: true});
    fs.cpSync(from.filesDir, fleet.filesDir, {recursive: true});
    fs.rmSync(fleet.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(fleet.cacheDir, {recursive: true});
}

/** The app's own upgrade (`php tools/upgrade.php upgrade`) under the fleet's config; the output is returned. */
function upgrade(fleet) {
    const run = spawnSync('php', ['tools/upgrade.php', 'upgrade'], {
        cwd: path.resolve(fleet.root),
        env: {...process.env, PKP_CONFIG_FILE: path.resolve(fleet.configFile)},
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
    });
    fs.rmSync(fleet.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(fleet.cacheDir, {recursive: true});
    return {exit: run.status, output: `${run.stdout || ''}${run.stderr || ''}`};
}

/**
 * The link opened in a fresh browser that is not signed in: where it lands and what it shows. With
 * `signInAs`, when it lands on the Login page, that page's form is filled and "Login" pressed, and
 * where that lands is read too.
 */
async function openSignedOut(app, label, link, {signInAs} = {}) {
    const b = await launch(app);
    const log = serverLog(app);
    try {
        const page = b.page;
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
        out.serverLog = log
            .since(from)
            .map((l) => flat(typeof l === 'string' ? l : JSON.stringify(l), 300).replace(/(key=)[^\s&]+/g, '$1…'))
            .slice(0, 20);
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
        notices: (await page.locator('.pkp_form_error, .pkpNotification, [role="alert"]').allInnerTexts().catch(() => [])).map((t) => flat(t, 200)),
        bare404: body === '404 Not Found',
        body,
    };
}

/** After the upgrade, as dbarnes: the one-click box on Settings › Workflow › Review › Setup, and the reviewer's row. */
async function editorView(app, label, submissionId, reviewerName) {
    const b = await launch(app);
    try {
        const page = b.page;
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
        const settings = new ReviewSettingsPage(page, app.contextPath);
        await settings.goto('Setup');
        await idle(page);
        const box = settings.setup.checkbox(SETTING);
        await box.waitFor({timeout: T});
        record(`${label}-setting`, await screen(page));
        await shot(page, `${label}-setting`);
        const checked = await box.isChecked();
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${submissionId}`));
        const modal = page.locator('[data-cy="active-modal"]').first();
        const panel = modal.locator('[data-cy="reviewer-manager"]');
        await panel.waitFor({timeout: T});
        await idle(page);
        record(`${label}-workflow`, await screen(page));
        await shot(page, `${label}-workflow`);
        const row = flat(await panel.getByRole('row').filter({hasText: reviewerName}).first().innerText().catch(() => ''), 300);
        return {settingChecked: checked, reviewerRow: row};
    } finally {
        await b.close();
    }
}

/** The rows the upgrade left for the reviewer (evidence, not a step). */
function invitationRows(fleet, query, userId) {
    return query(
        fleet,
        `SELECT invitation_id, type, status, user_id, context_id, key_hash IS NULL, payload, expiry_date FROM invitations WHERE user_id = ${Number(userId)} ORDER BY invitation_id`,
    );
}

/** psql against another database (the 3.4 install's), rows as arrays. */
function query34(db, sql) {
    return execFileSync('psql', ['-X', '-d', db, '-tA', '-F', '\t', '-c', sql], {encoding: 'utf8'})
        .split('\n')
        .filter((row) => row !== '')
        .map((row) => row.split('\t'));
}

module.exports = {
    REPO,
    T,
    SETTING,
    flat,
    masked,
    sleep,
    fleet34,
    signIn34,
    turnOnOneClick34,
    addReviewer34,
    mailsTo,
    waitMail,
    takeOver,
    upgrade,
    openSignedOut,
    landing,
    editorView,
    invitationRows,
    query34,
};
