// Helpers of walk.js here (spec U29, register A18). Requiring this file runs nothing. Every helper
// drives the screens a person uses: Settings › Workflow › "Review" › "Review Forms", a row's
// controls ("Edit", "Preview") and the form's window with its "Close". The page object
// shared/playwright/pages/ReviewSettingsPages.js carries the locators.
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

function settingsPage(page, app) {
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    return new ReviewSettingsPage(page, app.contextPath);
}

/** Settings › Workflow › "Review" › "Review Forms". Returns the page object's forms list. */
async function openReviewForms(page, app) {
    const settings = settingsPage(page, app);
    await settings.goto('Review Forms');
    await idle(page);
    return settings.forms;
}

/** "Create Review Form", the title typed, "Save": the row is listed. */
async function createForm(page, forms, title) {
    await forms.createForm(title);
    await idle(page);
}

/** The row's controls row (opened when hidden). */
async function controlsOf(forms, title) {
    const row = forms.row(title).first();
    const controls = row.locator('xpath=following-sibling::tr[contains(@class,"row_controls")][1]');
    if (!(await controls.isVisible().catch(() => false))) return forms.rowControls(row);
    return controls;
}

/**
 * A read of a row control's link-action state (never a step): its `disabled` attribute, its href,
 * and how many jQuery click handlers the element carries, with the handler names when exposed.
 */
async function linkState(forms, title, name) {
    const controls = await controlsOf(forms, title);
    const link = forms.control(controls, name);
    return link.evaluate((el) => {
        const $ = window.jQuery;
        const ev = $ && $._data ? $._data(el, 'events') : null;
        const clicks = ev && ev.click ? ev.click : [];
        return {
            disabled: el.getAttribute('disabled'),
            href: (el.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 160),
            focused: document.activeElement === el,
            clickHandlers: clicks.length,
        };
    }).catch((e) => ({error: flat(e.message, 200)}));
}

/**
 * Press a row control ("Edit" or "Preview") and wait up to `wait` ms for the form's window. Returns
 * whether it opened, its heading, and whether the press sent the window's request.
 */
async function pressRowAction(page, forms, title, name, {wait = 10_000} = {}) {
    const op = 'edit-review-form';
    let sent = 0;
    const onReq = (r) => { if (r.url().includes(op)) sent++; };
    page.on('request', onReq);
    const before = await linkState(forms, title, name);
    const controls = await controlsOf(forms, title);
    const t0 = Date.now();
    await forms.control(controls, name).click();
    const clickedAfterMs = Date.now() - t0;
    const opened = await forms.windowHeading().waitFor({state: 'visible', timeout: wait}).then(() => true, () => false);
    if (opened) await idle(page);
    page.off('request', onReq);
    return {
        opened,
        heading: opened ? flat(await forms.windowHeading().innerText().catch(() => null), 80) : null,
        tab: opened ? flat(await forms.formWindow().locator('#editReviewFormTabs [role="tab"][aria-selected="true"]').innerText().catch(() => null), 80) : null,
        title: opened ? await forms.titleInput.inputValue({timeout: 10_000}).catch(() => null) : null,
        requestsSent: sent,
        clickTookMs: clickedAfterMs,
        linkBefore: before,
        windowsOnScreen: await page.getByRole('dialog').count(),
    };
}

/**
 * The window's "Close" (top right): the window gone. `settle` ms are waited after it (a person's
 * pause); 0 goes on as soon as the window is hidden, as a test does.
 */
async function closeWindow(page, forms, {settle = 800} = {}) {
    const t0 = Date.now();
    await forms.closeWindow();
    const hiddenAfter = Date.now() - t0;
    if (settle) { await idle(page); await sleep(settle); }
    return {closed: !(await forms.formWindow().isVisible().catch(() => false)), hiddenAfterMs: hiddenAfter, settleMs: settle};
}

/**
 * Give the page its own animations back (the kit shortens every animation to 0.01 ms): the side
 * window's 450 ms slide and the overlay's 300 ms fade run as in a person's browser. The app does not
 * honour prefers-reduced-motion for its windows, so nothing else differs. Call after each page load.
 */
async function restoreMotion(page) {
    return page.evaluate(() => {
        const s = document.querySelectorAll('style[data-pkp-test="disable-motion"]');
        s.forEach((e) => e.remove());
        return s.length;
    });
}

/** The form window's "Review Form" tab "Save" (the title unchanged): the window closes with a notice. */
async function saveWindow(page, forms) {
    const saved = page.waitForResponse((r) => r.url().includes('/update-review-form') && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await forms.formSaveButton.click();
    const r = await saved;
    const closed = await forms.formFields.waitFor({state: 'hidden', timeout: T}).then(() => true, () => false);
    await idle(page);
    await sleep(800);
    return {http: r ? r.status() : null, closed};
}

module.exports = {T, sleep, flat, openReviewForms, createForm, controlsOf, linkState, pressRowAction, closeWindow, restoreMotion, saveWindow};
