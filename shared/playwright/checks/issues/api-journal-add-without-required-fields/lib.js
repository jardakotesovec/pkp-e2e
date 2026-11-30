// Helpers of walk.js here (U59 A12 issue walk). setApiKeySecret, createApiKey and curl are copies of
// shared/playwright/checks/issues/api-contributor-edit-drops-affiliations/lib.js, so this folder stands alone.
// Requiring this file runs nothing.
const path = require('path');
const fs = require('fs');
const {execFileSync} = require('child_process');
const {sql} = require('../../../probe');

const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app: the Hosted list's words and the Settings Wizard's first tabs (the U59 suites' LABELS, WIZARD). */
const LABELS = {
    ojs: {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'},
    omp: {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'},
    ops: {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'},
};
const WIZARD = {
    ojs: {settings: 'Journal Settings', journal: 'Journal'},
    omp: {settings: 'Setup', journal: 'Press'},
    ops: {settings: 'Server Settings', journal: 'Server'},
};

/** The body "Create Journal" sends, with every required field filled, for `urlPath`. */
function fullBody(urlPath, title = 'u59hk30c Full') {
    return {
        urlPath,
        name: {en: title},
        acronym: {en: 'FU'},
        contactName: 'Daniel Barnes',
        contactEmail: 'dbarnes@mailinator.com',
        country: 'CA',
        supportedLocales: ['en'],
        primaryLocale: 'en',
    };
}

/** `body` without the keys named. */
function without(body, ...keys) {
    const out = {...body};
    for (const k of keys) delete out[k];
    return out;
}

/**
 * Set `api_key_secret` in the dataset fleet's config (the dataset leaves it empty, so no API key can be
 * made); every reset rewrites the config, so call it after each reset. A team install sets it in
 * config.inc.php, section [security].
 */
function setApiKeySecret(app, secret = 'hk30c-api-key-secret-for-testing') {
    const REPO = path.resolve(__dirname, '../../../../..');
    const file = path.resolve(REPO, app.configFile);
    const after = fs.readFileSync(file, 'utf8').replace(/^api_key_secret\s*=.*$/m, `api_key_secret = "${secret}"`);
    fs.writeFileSync(file, after);
    return (after.match(/^api_key_secret\s*=.*$/m) || [])[0];
}

/** Profile > "API Key" > "Create API Key" (when none exists yet), and the key the box shows. */
async function createApiKey(page, app) {
    const {ProfilePage} = require('../../../pages/ProfilePage.js');
    const prof = new ProfilePage(page, app.contextPath);
    await prof.goto('apiKey');
    if (!(await prof.apiKeyBox().inputValue().catch(() => '')).includes('.')) await prof.createApiKey();
    return prof.apiKeyBox().inputValue();
}

/** One REST API call with curl, as a developer sends it: the Bearer key, a JSON body. */
function curl(method, url, token, body) {
    const args = ['-s', '-o', '-', '-w', '\n%{http_code}', '-X', method, '-H', `Authorization: Bearer ${token}`, '-H', 'Accept: application/json'];
    if (body !== undefined) args.push('-H', 'Content-Type: application/json', '--data-binary', JSON.stringify(body));
    args.push(url);
    const out = execFileSync('curl', args, {encoding: 'utf8', timeout: 60_000});
    const i = out.lastIndexOf('\n');
    const text = out.slice(0, i);
    let json = null;
    try {
        json = JSON.parse(text);
    } catch {}
    if (json && typeof json === 'object' && json.trace) json = {...json, trace: `(${json.trace.length} frames)`};
    return {status: Number(out.slice(i + 1)), json, text: json ? null : text.slice(0, 600)};
}

/** An add's answer, short: the status, the errors (or the error), and the stored record's key fields. */
function answer(r) {
    const j = r.json || {};
    if (r.status >= 300) return {status: r.status, body: r.json || r.text};
    return {status: r.status, id: j.id, urlPath: j.urlPath, name: j.name, contactName: j.contactName, contactEmail: j.contactEmail,
        primaryLocale: j.primaryLocale, supportedLocales: j.supportedLocales};
}

/** The context table's rows count. */
const countContexts = (app) => Number(sql(app, `select count(*) from ${app.contextTables.table}`));

/** The stored context of `urlPath`: its id, primary locale and the required settings (null when none). */
function stored(app, urlPath) {
    const {table, id, settings} = app.contextTables;
    const row = sql(app, `select ${id} || '|' || coalesce(primary_locale, '(null)') || '|' || enabled from ${table} where path = '${urlPath}'`);
    if (!row) return null;
    const [cid, primary, enabled] = row.split('|');
    const s = sql(app, `select setting_name || '[' || coalesce(locale, '') || ']=' || coalesce(setting_value, '(null)') from ${settings} where ${id} = ${cid}
        and setting_name in ('name', 'acronym', 'contactName', 'contactEmail', 'supportedLocales', 'supportedFormLocales', 'supportedSubmissionLocales') order by 1`.replace(/\s+/g, ' '));
    return {id: Number(cid), primaryLocale: primary, enabled, settings: s.split('\n').filter(Boolean)};
}

// ---- The submission wizard, for the `contact` mode (OJS). Copied from
// shared/playwright/checks/issues/section-editors-not-assigned-second-journal/lib.js and
// shared/playwright/checks/issues/wizard-refused-save-hangs-saving/lib.js, so this folder stands alone.
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const endAnchored = (name) => new RegExp(`${esc(name)}\\s*$`);
const footer = (page) => page.locator('.submissionWizard__footer');
const current = (page) => page.locator('.pkpSteps__step__label--current');
async function currentStep(page) { return flat(await current(page).innerText().catch(() => ''), 80); }

/** Type into a rich-text box of the wizard by its control id (replacing what it holds). */
async function typeRich(page, id, text) {
    const {waitForEditorReady} = require('../../../support/richtext.js');
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** Press the footer's "Continue" and wait until the next rail step is current. */
async function pressContinue(page) {
    const labels = (await page.locator('.pkpSteps__step__label').allInnerTexts()).map((x) => flat(x));
    const c = await currentStep(page);
    const k = labels.findIndex((l) => l === c);
    const next = k >= 0 && labels[k + 1] ? labels[k + 1].replace(/^\d+\s*/, '') : null;
    await footer(page).getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
    if (next) await current(page).filter({hasText: endAnchored(next)}).waitFor({timeout: 10_000}).catch(() => {});
    return next;
}

/** "Make a Submission" in journal `ctx`: title, section, English, the boxes, "Begin Submission". Returns the id. */
async function beginSubmission(page, app, ctx, {title, section}) {
    const {idle} = require('../../../probe');
    const seg = app.line && /3_[34]/.test(app.line) ? '' : '/en';
    await page.goto(app.url(`/index.php/${ctx}${seg}/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    if (section) {
        const r = page.getByRole('radio', {name: section, exact: true});
        if (await r.count()) await r.check();
    }
    const en = page.getByRole('radio', {name: 'English', exact: true});
    if (await en.count()) await en.check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await current(page).waitFor({timeout: T});
    await idle(page);
    return Number(new URL(page.url()).searchParams.get('id'));
}

/**
 * OJS: the wizard after "Begin Submission" (a file, an abstract), then "Submit" and its confirmation.
 * Returns {problems} from the Review step, or {submitted, heading} after the confirmation.
 */
async function completeSubmissionOjs(page, app, ctx) {
    const {idle} = require('../../../probe');
    const O = new (require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js')).SubmissionWizardPage)(page, ctx);
    const done = new Set();
    for (let i = 0; i < 10; i++) {
        const step = (await currentStep(page)).replace(/^\d+\s*/, '');
        if (/(^|\s)Review$/.test(step)) break;
        if (!done.has(step)) {
            done.add(step);
            if (step === 'Upload Files') await O.uploadFile();
            else if (step === 'Details') {
                const id = 'titleAbstract-abstract-control-en';
                if (await page.locator(`#${id}_ifr`).count()) await typeRich(page, id, 'An abstract for the u59hk30c walk.');
            }
        }
        await pressContinue(page);
        await idle(page);
        await sleep(500);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const problems = flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 3000}).catch(() => ''), 600);
    if (problems) return {problems};
    await O.submitAndConfirm().catch((e) => ({error: e.message}));
    const heading = await page.getByRole('heading', {name: 'Submission complete'}).isVisible().catch(() => false);
    return {submitted: heading};
}

module.exports = {beginSubmission, completeSubmissionOjs, sleep, flat, LABELS, WIZARD, fullBody, without, setApiKeySecret, createApiKey, curl, answer, countContexts, stored};
