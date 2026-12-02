// Helpers of walk.js here (spec U29, register A21). Requiring this file runs nothing. Every helper
// drives the screens a person uses: Settings › Workflow › "Review" › "Review Forms", a row's arrow
// ("Settings") and its controls, the form's window. The page object
// shared/playwright/pages/ReviewSettingsPages.js carries the locators. openReviewForms() and
// createForm() are copied from ../review-form-edit-opens-every-other-time/lib.js.
const {idle} = require('../../../probe');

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

/** The titles the list shows, in order (the first cell of each row). */
async function listedTitles(forms) {
    const rows = forms.rows();
    const n = await rows.count();
    const out = [];
    for (let i = 0; i < n; i++) out.push(flat(await rows.nth(i).locator('td').first().innerText().catch(() => ''), 120));
    return out;
}

/**
 * Press the arrow before a row (its "Settings") once, as a person does, and read what shows under
 * the row: whether the line after it is the row's controls, whether it is visible, and the
 * controls' link names. Never throws: a press that shows nothing is the record.
 */
async function pressArrow(page, forms, title) {
    const row = forms.row(title).first();
    const r = {rowListed: await forms.row(title).count()};
    if (!r.rowListed) return r;
    const next = row.locator('xpath=following-sibling::tr[1]');
    r.nextLineIsControls = await next.evaluate((el) => el.classList.contains('row_controls')).catch(() => null);
    const arrow = row.locator('a.show_extras, a.hide_extras').first();
    r.arrow = await arrow.count() ? await arrow.getAttribute('class') : null;
    if (r.arrow) await arrow.click({timeout: 10_000}).catch((e) => { r.arrowClick = flat(e.message, 160); });
    await sleep(1000);
    const controls = row.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]');
    r.controlsVisible = await controls.isVisible().catch(() => false);
    r.controlLinks = r.controlsVisible ? (await controls.getByRole('link').allInnerTexts()).map((s) => flat(s, 40)) : [];
    r.arrowAfter = r.arrow ? await arrow.getAttribute('class').catch(() => null) : null;
    return r;
}

/** Open a row's controls (pressing its arrow) and press "Edit": the form window is open. */
async function openEdit(page, forms, title) {
    const controls = await forms.rowControls(forms.row(title).first());
    await forms.control(controls, 'Edit').click();
    await forms.titleInput.waitFor({state: 'visible', timeout: 30_000});
    await idle(page);
}

/**
 * Change the window's "Title" and press "Save". Records the save's answer, the row request the page
 * sends after it, any whole-list request, the notice and the page's open jQuery requests. Waits are
 * bounded (a script error leaves jQuery's counter up, so idle() would read on only after 30 s).
 */
async function saveTitle(page, forms, to) {
    const seen = {fetchRow: [], fetchGrid: []};
    const onResp = (x) => {
        const u = x.url();
        if (u.includes('/fetch-row')) seen.fetchRow.push({status: x.status(), rowId: new URL(u).searchParams.get('rowId')});
        if (u.includes('/fetch-grid')) seen.fetchGrid.push({status: x.status()});
    };
    page.on('response', onResp);
    await forms.titleInput.fill(to);
    const saved = page.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
    const notice = forms.nextNoticeFetch().catch(() => null);
    await forms.formSaveButton.click();
    const s = await saved;
    const closed = await forms.formFields.waitFor({state: 'hidden', timeout: 30_000}).then(() => true, () => false);
    await sleep(3000);
    page.off('response', onResp);
    return {
        save: s ? s.status() : null,
        windowClosed: closed,
        notices: await Promise.race([notice, sleep(5000).then(() => 'none within 5 s')]),
        ...seen,
        jqueryActive: await page.evaluate(() => (window.jQuery ? window.jQuery.active : null)),
    };
}

/** "Order" above the list, then "Cancel ordering" under it; the order before, between and after. */
async function orderThenCancel(page, forms) {
    const o = {before: await listedTitles(forms)};
    await forms.orderLink.click();
    const cancel = forms.grid.locator('.order_finish_controls').getByRole('link', {name: 'Cancel ordering', exact: true});
    o.orderingShown = await cancel.waitFor({state: 'visible', timeout: 15_000}).then(() => true, () => false);
    if (o.orderingShown) {
        await cancel.click();
        o.orderingEnded = await cancel.waitFor({state: 'hidden', timeout: 15_000}).then(() => true, () => false);
    }
    await sleep(1000);
    o.after = await listedTitles(forms);
    return o;
}

module.exports = {sleep, flat, openReviewForms, createForm, listedTitles, pressArrow, openEdit, saveTitle, orderThenCancel};
