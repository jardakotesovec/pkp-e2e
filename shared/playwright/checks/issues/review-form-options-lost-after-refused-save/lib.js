// Helpers of walk.js here (spec U29, register A17). Requiring this file runs nothing. Every helper
// drives the screens a person uses: Settings › Workflow › "Review" › "Review Forms", a form's
// "Edit" window, its "Form Items" tab and an item's window ("Item", "Item type", "Response Options").
// Copied from ../review-form-item-text-type-drops-options/lib.js (U29 A5), never required from there.
// New here: saveOpenItem waits for the refusal notice as well as the saved one, and keeps what the
// browser posted as "possibleResponses"; rowInputs reads whether the options' boxes are usable;
// editOption changes a listed option's text the way a person does (click the text, type, Enter).
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const RADIO = 'Radio buttons (you can only choose one)';
const TEXTLINE = 'Single line text box';
const REFUSED = /A question is required for the form item/;

function settingsPage(page, app) {
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    return new ReviewSettingsPage(page, app.contextPath);
}

/** Settings › Workflow › "Review" › "Review Forms", "Create Review Form" with the title, then the
 * row's "Edit" › "Form Items". Returns the page object's forms list, the window open. */
async function createFormAndOpenItems(page, app, title) {
    const settings = settingsPage(page, app);
    const forms = settings.forms;
    await settings.goto('Review Forms');
    await idle(page);
    await forms.createForm(title);
    const controls = await forms.rowControls(forms.row(title).first());
    await forms.control(controls, 'Edit').click();
    await forms.windowHeading().waitFor({timeout: T});
    await forms.openWindowTab('Form Items');
    return forms;
}

/** "Create New Item": the window open and its editor ready. */
async function openNewItem(forms) {
    await forms.openCreateItem();
    await forms.awaitItemWindowReady();
}

/** "Add Item" under "Response Options", the text typed into the row's English box, Enter. The
 * dataset's context has two languages, so a new row carries a box per language. */
async function addOption(page, forms, text) {
    const {expect} = require('@playwright/test');
    const inputs = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"]');
    const before = await inputs.count();
    await forms.itemAddOptionLink.dispatchEvent('mousedown');
    await expect.poll(() => inputs.count(), {timeout: T}).toBeGreaterThan(before);
    const box = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"][name$="[en]"]').last();
    await box.fill(text);
    await box.press('Enter');
    await idle(page);
    await forms.responseOptionRow(text).first().waitFor({timeout: T});
}

/** The boxes of the listed options: how many, and how many are disabled (a read, never a step). */
async function rowInputs(forms) {
    return forms.itemForm.locator('#elementOptionsListbuilderContainer tbody tr.gridRow').evaluateAll((rows) => {
        const inputs = rows.flatMap((r) => Array.from(r.querySelectorAll('input, select, textarea')));
        return {rows: rows.length, inputs: inputs.length, disabled: inputs.filter((i) => i.disabled).length};
    }).catch((e) => ({error: String(e.message).slice(0, 200)}));
}

/** The open item window as a person reads it: the chosen type and the rows under "Response Options". */
async function itemState(forms) {
    const rows = forms.itemForm.locator('#elementOptionsListbuilderContainer tbody tr.gridRow');
    const texts = [];
    for (const r of await rows.all()) texts.push(flat(await r.innerText().catch(() => ''), 80));
    const empty = await forms.itemForm.locator('#elementOptionsListbuilderContainer').innerText().catch(() => '');
    return {
        type: flat(await forms.itemTypeSelect.locator('option:checked').innerText().catch(() => null), 80),
        rows: texts,
        noItems: /No Items/.test(empty),
        boxes: await rowInputs(forms),
    };
}

/** An item row's "Edit": the item window open, its editor ready and its options list loaded. */
async function openItemEdit(page, forms, question) {
    const row = forms.itemRow(question).first();
    const controls = await forms.rowControls(row);
    await forms.control(controls, 'Edit').click();
    await forms.awaitItemWindowReady();
    await forms.itemForm.locator('#elementOptionsListbuilderContainer .pkp_controllers_grid, #elementOptionsListbuilderContainer table').first().waitFor({state: 'attached', timeout: T});
    await idle(page);
    return {heading: flat(await forms.itemWindowHeading().innerText().catch(() => null), 80), ...(await itemState(forms))};
}

/** The item window's "Save": the answer, the notice (saved or refused), whether the window closed,
 * and the "possibleResponses" field the browser posted (decoded). */
async function saveOpenItem(page, forms) {
    const saved = page.waitForResponse((r) => r.url().includes('/update-review-form-element') && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await forms.itemSaveButton.click();
    const response = await saved;
    const out = {http: response ? response.status() : null};
    if (response) {
        const body = await response.json().catch(() => null);
        out.status = body ? body.status : null;
        const post = new URLSearchParams(response.request().postData() || '');
        let posted = post.get('possibleResponses');
        try { posted = JSON.parse(posted); } catch (e) { /* keep the raw text */ }
        out.postedPossibleResponses = posted;
        out.postedRowFields = [...post.keys()].filter((k) => k.startsWith('newRowId'));
    }
    // A notice of an earlier save may still be on screen: wait for the one this answer brings.
    out.notice = out.status === false
        ? await page.getByText(REFUSED).first().waitFor({timeout: 10_000}).then(async () => flat(await page.getByText(REFUSED).first().innerText(), 200), () => null)
        : await forms.savedNotice().waitFor({timeout: 10_000}).then(() => 'Your changes have been saved.', () => null);
    out.closed = await forms.itemForm.waitFor({state: 'hidden', timeout: out.status === false ? 3_000 : T}).then(() => true, () => false);
    await idle(page);
    return out;
}

/** A listed option's text changed as a person does: click the text, select it, type, Enter. Returns
 * whether the box could be typed in and what the row reads after. */
async function editOption(page, forms, from, to) {
    const row = forms.responseOptionRow(from).first();
    await row.locator('.gridCellDisplay').first().click();
    await sleep(500);
    const box = row.locator('input[name$="[en]"]').first();
    const out = {boxVisible: await box.isVisible().catch(() => false), boxDisabled: await box.isDisabled().catch(() => null)};
    try {
        await box.fill(to, {timeout: 5_000});
        await box.press('Enter');
        out.typed = true;
    } catch (e) {
        out.typed = false;
        out.typeError = flat(e.message, 200);
        // a person gives up and clicks elsewhere in the window
        await forms.itemWindowHeading().click().catch(() => {});
    }
    await sleep(500);
    await idle(page);
    out.after = await itemState(forms);
    return out;
}

/** Empty the "Item" box as a person does: click into it, select all, Backspace. Returns what the
 * editor then holds (its own content, a read). */
async function clearQuestion(page, forms) {
    const selectAll = process.platform === 'darwin' ? 'Meta+a' : 'Control+a';
    const body = forms.itemQuestionBody;
    await body.click();
    await body.press(selectAll);
    await body.press('Backspace');
    await sleep(500);
    if (flat(await body.innerText().catch(() => ''), 120)) {
        // a second try the same way, from the end of the text
        await body.click();
        await body.press('End');
        await body.press(`Shift+${process.platform === 'darwin' ? 'Meta' : 'Control'}+Home`);
        await body.press('Backspace');
        await sleep(500);
    }
    return {
        text: flat(await body.innerText().catch(() => null), 120),
        content: await page.evaluate(() => {
            const t = document.querySelector('form#reviewFormElementForm textarea[id^="question"]');
            const mce = window.tinyMCE || window.tinymce;
            return t && mce && mce.get(t.id) ? mce.get(t.id).getContent() : null;
        }).catch(() => null),
    };
}

module.exports = {T, sleep, flat, RADIO, TEXTLINE, createFormAndOpenItems, openNewItem, addOption, rowInputs, itemState, openItemEdit, saveOpenItem, editOption, clearQuestion};
