// Helpers for walk.js (U21 A27). Requiring this file runs nothing.
// Copied from checks/issues/wizard-refused-save-hangs-saving/lib.js (U21 A19) and, logout(), from
// checks/issues/password-change-logout-audited-as-ip-change/lib.js.
const {idle} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const endAnchored = (name) => new RegExp(`${esc(name)}\\s*$`);
const localeSeg = (app) => (app.line && /3_[34]/.test(app.line) ? '' : '/en');

/** Init script: every change of the wizard footer's status line, with its time. */
function watchFooter() {
    window.__footer = [];
    let last = null;
    const read = () => {
        const el = document.querySelector('.submissionWizard__lastSaved');
        const t = el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
        if (t !== last) { last = t; window.__footer.push({at: Date.now(), text: t}); }
    };
    const start = () => new MutationObserver(read).observe(document.body, {subtree: true, childList: true, characterData: true});
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
}

/** Type into a rich-text box of the wizard by its control id (replacing what it holds). */
async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** "Make a Submission": title, the section / language when offered, the boxes, "Begin Submission". Returns the id. */
async function beginSubmission(page, app, {title, section}) {
    await page.goto(app.url(`/index.php/${app.contextPath}${localeSeg(app)}/submission`));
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
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return Number(new URL(page.url()).searchParams.get('id'));
}

const footer = (page) => page.locator('.submissionWizard__footer');
const current = (page) => page.locator('.pkpSteps__step__label--current');
async function currentStep(page) { return flat(await current(page).innerText().catch(() => ''), 80); }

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

/** The footer's buttons and status line, and the header's "Save for Later". Read from the DOM, not the accessibility
 *  tree, so an open dialog (which hides the page behind it from that tree) does not hide them. */
async function readControls(page) {
    const buttons = (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => `${e.textContent.replace(/\s+/g, ' ').trim()}: ${e.disabled ? 'disabled' : 'enabled'}`)).catch(() => null);
    return {
        footer: flat(await page.locator('.submissionWizard__lastSaved').textContent({timeout: 2000}).catch(() => null), 120),
        footerButtons: await buttons('.submissionWizard__footer button'),
        saveForLater: (await buttons('button')).filter((t) => /^Save for Later:/.test(t)),
    };
}

/** The user menu's "Logout"; waits for the Login page. */
async function logout(page) {
    const nav = page.locator('[data-cy="app-user-nav"] button').first();
    await nav.click({timeout: 8000});
    const link = page.locator('[data-cy="app-user-nav"]').getByRole('link', {name: 'Logout', exact: true});
    await Promise.all([page.waitForURL(/\/login/, {timeout: 15000}), link.click({timeout: 5000})]);
}

module.exports = {T, sleep, flat, endAnchored, localeSeg, watchFooter, typeRich, beginSubmission, footer, current, currentStep, pressContinue, readControls, logout};
