// Helpers of walk.js here (spec U29, register A16). Requiring this file runs nothing. Every helper
// drives the screens a person uses: Settings › Workflow › "Review" › "Review Forms" (a form, its items,
// an item reopened, the form made active), the workflow's "Reviewers" panel (a row's "Edit" › "Review
// Form"), and the reviewer's own review (step 3, "Submit Review").
// Copied, never required, from ../review-form-choice-no-options-xml-error-window/lib.js (U27 A58:
// wizard, openWorkflow, giveReviewForm, addOption) and ../review-form-save-for-later-required-fields/lib.js
// (U28 A14: openStep3, stepMessages, submitReview). New here: createForm / openFormItems / saveItem that
// record a refused save instead of throwing (the state the fix brings), readItemOptions (an item reopened,
// its "Response Options" rows), activateForm, step3Questions (what each question offers on step 3).
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const ACTIVATE_FORM = /activate this review form/i;

/** Per app, on PKP's default test dataset (docs/process/dataset.md): a submission in review with an unanswered request. */
const CASES = {
    ojs: {id: 12, reviewer: {name: 'Julie Janssen', username: 'jjanssen'}},
    omp: {id: 17, reviewer: {name: 'Julie Janssen', username: 'jjanssen'}},
};

const TYPE = {
    radio: 'Radio buttons (you can only choose one)',
    drop: 'Drop-down box',
    check: 'Checkboxes (you can choose one or more)',
    line: 'Single line text box',
};

/** The journal's review page objects (the Reviewers panel is the same on a press). */
const R = () => require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');

function settingsPage(page, app) {
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    return new ReviewSettingsPage(page, app.contextPath);
}

function wizard(page, app) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    return new ReviewWizardPage(page, app.contextPath, {privateBoxLabel: app.name === 'omp' ? 'For editor only' : 'For editor'});
}

/** "Review Forms" › "Create Review Form", the title, "Save". */
async function createForm(page, app, title) {
    const settings = settingsPage(page, app);
    await settings.goto('Review Forms');
    await idle(page);
    await settings.forms.createForm(title);
    return {row: flat(await settings.forms.row(title).first().innerText(), 200)};
}

/** The form row's "Edit" › "Form Items". Returns the page object's list. */
async function openFormItems(page, app, title) {
    const settings = settingsPage(page, app);
    const forms = settings.forms;
    await settings.goto('Review Forms');
    await idle(page);
    const controls = await forms.rowControls(forms.row(title).first());
    await forms.control(controls, 'Edit').click();
    await forms.windowHeading().waitFor({timeout: T});
    await forms.openWindowTab('Form Items');
    await idle(page);
    return forms;
}

/** "Add Item" under "Response Options", the text typed into the row's English box, Enter. */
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

/** The visible page notices and in-form messages (a legacy refusal shows its notice late: pitfall 14d). */
async function messages(page) {
    return page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0;
        const f = (s) => String(s || '').replace(/\s+/g, ' ').trim();
        return {
            notices: [...document.querySelectorAll('.app__notifications .pkpNotification')].filter(vis).map((e) => f(e.innerText)),
            inForm: [...document.querySelectorAll('form#reviewFormElementForm .pkp_notification, form#reviewFormElementForm label.error, form#reviewFormElementForm .notifyFormError')]
                .filter((e) => vis(e) && f(e.innerText)).map((e) => f(e.innerText)),
        };
    }).catch(() => ({notices: [], inForm: []}));
}

/**
 * "Create New Item", the item filled (`{question, type, required, options}`), "Save". Never throws on a
 * refused save: returns the answer's status, the refusal's text, what the screen showed (sampled for
 * 4 s), and whether the window stayed open; a refused window is left with its "Cancel".
 */
async function saveItem(page, forms, item) {
    await forms.openCreateItem();
    await forms.fillItem({question: item.question, required: !!item.required, type: item.type});
    for (const option of item.options || []) await addOption(page, forms, option);
    const optionsListed = (await forms.itemForm.locator('#elementOptionsListbuilderContainer tbody tr.gridRow').allInnerTexts()).map((t) => flat(t, 80));
    const saved = page.waitForResponse((r) => r.url().includes('/update-review-form-element') && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await forms.itemSaveButton.click();
    const response = await saved;
    const body = response ? await response.json().catch(() => null) : null;
    const out = {question: item.question, type: item.type, required: !!item.required, optionsListed,
        http: response ? response.status() : null, saved: !!(body && body.status === true)};
    if (body && body.status === false) out.refused = flat(String(body.content || '').replace(/<[^>]+>/g, ' '), 400);
    const seen = {notices: new Set(), inForm: new Set()};
    for (let i = 0; i < 8; i++) {
        const m = await messages(page);
        m.notices.forEach((x) => seen.notices.add(x));
        m.inForm.forEach((x) => seen.inForm.add(x));
        await sleep(500);
    }
    out.notices = [...seen.notices];
    out.inForm = [...seen.inForm];
    out.windowOpen = await forms.itemForm.isVisible().catch(() => false);
    if (out.windowOpen) {
        await forms.cancelItemWindow().catch((e) => { out.cancel = flat(e.message, 200); });
    } else {
        await idle(page);
        await forms.itemRow(item.question).first().waitFor({timeout: T}).catch(() => {});
    }
    out.listed = (await forms.itemRows().allInnerTexts().catch(() => [])).map((t) => flat(t, 120));
    return out;
}

/**
 * An item row's "Edit": the window's type and its "Response Options" rows (or the "No Items" line).
 * With `retitle`, the Item text is replaced and "Save" pressed (the neighbour's edit path). The window is
 * closed with "Cancel" when not saved.
 */
async function readItemOptions(page, forms, question, {retitle = null} = {}) {
    const row = forms.itemRow(question).first();
    const controls = await forms.rowControls(row);
    await forms.control(controls, 'Edit').click();
    await forms.itemForm.waitFor({timeout: T});
    await forms.awaitItemWindowReady();
    const lb = forms.itemForm.locator('#elementOptionsListbuilderContainer');
    await lb.locator('table').first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    await sleep(500);
    const read = await lb.evaluate((root) => {
        const vis = (e) => e.getClientRects().length > 0;
        const f = (s) => String(s || '').replace(/\s+/g, ' ').trim();
        return {
            title: f((root.querySelector('h4, .header') || {}).innerText),
            rows: [...root.querySelectorAll('tbody tr.gridRow')].filter(vis).map((tr) => f(tr.innerText)),
            empty: [...root.querySelectorAll('tbody.empty')].filter(vis).map((e) => f(e.innerText)),
        };
    });
    read.type = await forms.itemTypeSelect.evaluate((s) => (s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : null));
    if (retitle) {
        const {typeRichText} = require('../../../pages/ReviewSettingsPages.js');
        await page.frameLocator('form#reviewFormElementForm iframe[id^="question"]').first().locator('body').click();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.press('Delete');
        await typeRichText(page, forms.itemQuestionBody, retitle);
        const saved = page.waitForResponse((r) => r.url().includes('/update-review-form-element') && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await forms.itemSaveButton.click();
        const response = await saved;
        const body = response ? await response.json().catch(() => null) : null;
        read.retitle = {to: retitle, http: response ? response.status() : null, saved: !!(body && body.status === true)};
        if (body && body.status === false) read.retitle.refused = flat(String(body.content || '').replace(/<[^>]+>/g, ' '), 400);
        await sleep(1500);
        read.retitle.windowOpen = await forms.itemForm.isVisible().catch(() => false);
        if (read.retitle.windowOpen) await forms.cancelItemWindow().catch(() => {});
        await idle(page);
    } else {
        await forms.cancelItemWindow().catch(() => {});
    }
    return read;
}

/** The form row's "Active" box ticked, "OK". */
async function activateForm(page, app, title) {
    const settings = settingsPage(page, app);
    const forms = settings.forms;
    await settings.goto('Review Forms');
    await idle(page);
    await forms.activeBox(forms.row(title).first()).click();
    await forms.answerConfirm(ACTIVATE_FORM, 'OK');
    await idle(page);
    const row = forms.row(title).first();
    return {active: await forms.activeBox(row).isChecked(), row: flat(await row.innerText(), 200)};
}

/** The editor's workflow of the submission, on the stage and round it opens on. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: T});
    await idle(page);
    return modal;
}

/** The reviewer's row "Edit": choose the form under "Review Form", "OK". Returns the list's options and the choice. */
async function giveReviewForm(page, app, id, name, title) {
    const modal = await openWorkflow(page, app, id);
    const row = modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name});
    await row.first().waitFor({timeout: T});
    await R().clickRowAction(page, row.first(), 'Edit');
    const edit = R().legacyModal(page, 'editReviewForm');
    const select = edit.locator('select[name="reviewFormId"]');
    await select.waitFor({timeout: T});
    await idle(page);
    const options = (await select.locator('option').allInnerTexts()).map((t) => flat(t, 80));
    await select.selectOption({label: title});
    const saved = page.waitForResponse((r) => /update-review|updateReview/i.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await edit.getByRole('button', {name: 'OK', exact: true}).click();
    const s = await saved;
    await edit.locator('form#editReviewForm').waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return {options, chose: title, status: s ? s.status() : null};
}

/**
 * The signed-in reviewer's review. With `accept`, step 1 accepted (privacy box ticked when shown) and
 * "Continue to Step #3"; without, the page loaded afresh and step 3 selected when another step opened.
 */
async function openStep3(page, app, id, {accept = false} = {}) {
    const w = wizard(page, app);
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await w.expectOpen();
    const out = {heading: flat(await page.getByRole('heading', {level: 1}).first().innerText(), 160)};
    out.openedOn = flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60);
    if (accept) {
        await w.accept();
        await w.continueToStep3();
    } else if (/^4\./.test(out.openedOn || '') || (await w.completedHeading.isVisible().catch(() => false))) {
        out.completed = true;
        return out;
    } else if (!/^3\./.test(out.openedOn || '')) {
        await w.selectStep(3);
    }
    await w.expectStep(3);
    await w.step3Form.waitFor({timeout: T});
    await idle(page);
    out.tab = flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60);
    return out;
}

/** Step 3, per question of the form: its section's text and the controls it offers. */
async function step3Questions(page, questions) {
    const out = {};
    for (const q of questions) {
        const section = page.locator('#reviewStep3Form .section').filter({hasText: q}).last();
        if (!(await section.count())) { out[q] = {found: false}; continue; }
        out[q] = await section.evaluate((s) => {
            const f = (x) => String(x || '').replace(/\s+/g, ' ').trim();
            const sel = s.querySelector('select');
            return {
                found: true,
                text: f(s.innerText).slice(0, 200),
                radios: s.querySelectorAll('input[type=radio]').length,
                checkboxes: s.querySelectorAll('input[type=checkbox]').length,
                select: sel ? {options: [...sel.options].map((o) => `${o.value}:${f(o.text)}`), required: sel.required} : null,
                group: [...s.querySelectorAll('fieldset')].map((g) => `${g.getAttribute('role')} aria-required=${g.getAttribute('aria-required')} inputs=${g.querySelectorAll('input').length}`),
            };
        });
    }
    return out;
}

/** What step 3 shows about its required questions: the box under the buttons, the marks, the notices. */
async function stepMessages(page) {
    await sleep(600);
    return page.locator('#reviewStep3Form').evaluate((form) => {
        const flat = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());
        const shown = (e) => !!(e && (e.offsetWidth || e.offsetHeight) && getComputedStyle(e).visibility !== 'hidden');
        const box = form.querySelector('#reviewStep3MessageBox');
        const marks = [...form.querySelectorAll('label.error')].filter(shown).map((l) => {
            const section = l.closest('.section');
            const head = section && section.querySelector('label:not(.error), .label, legend, span.title');
            return {text: flat(l.textContent), under: head ? flat(head.textContent).slice(0, 80) : null};
        });
        const rec = form.querySelector('select[name="reviewerRecommendationId"], select[name="recommendation"]');
        const errs = [...form.querySelectorAll('.pkp_form_error, .notifyError, .pkp_notification')].filter(shown)
            .map((e) => flat((e.closest('.pkp_notification, ul, div') || e).innerText)).filter(Boolean);
        return {
            box: box ? (shown(box) ? flat(box.innerText) : false) : null,
            errors: [...new Set(errs)],
            marks,
            recommendation: rec ? flat(rec.options[rec.selectedIndex].text) : null,
            notices: [...document.querySelectorAll('.app__notifications .pkpNotification')].filter(shown).map((n) => flat(n.innerText)),
        };
    });
}

/** "Submit Review", then "OK": whether a request went, whether the review went through, and what the step shows when it did not. */
async function submitReview(page, app) {
    const w = wizard(page, app);
    const dialog = await w.pressSubmitReview();
    const out = {confirm: flat(await dialog.innerText(), 200)};
    const sent = page.waitForRequest((r) => r.method() === 'POST' && /save-step|saveStep/i.test(r.url()), {timeout: 4000}).catch(() => null);
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    const request = await sent;
    out.requestSent = !!request;
    if (request) {
        const p = new URLSearchParams(request.postData() || '');
        out.posted = [...p.entries()].filter(([k]) => k.startsWith('reviewFormResponses')).map(([k, v]) => `${k}=${v}`);
        const response = await request.response().catch(() => null);
        out.http = response ? response.status() : null;
        if (response) {
            const text = await response.text().catch(() => '');
            let content = text;
            try { const j = JSON.parse(text); out.jsonStatus = j.status; content = String(j.content || ''); out.event = j.event || null; } catch (e) { /* not JSON */ }
            const m = content.match(/class="pkp_form_error"[\s\S]{0,600}?<\/ul>/);
            out.answerErrors = m ? flat(m[0].replace(/<[^>]+>/g, ' ').replace(/^class="pkp_form_error"\s*/, ''), 300) : null;
        }
    }
    // what the step shows over the next 5 s (a message shown, then hidden by the redraw, counts)
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
        const m = await stepMessages(page).catch(() => null);
        if (m) [m.box, ...(m.errors || []), ...m.marks.map((x) => `${x.text} (under ${x.under})`), ...m.notices].filter(Boolean).forEach((x) => seen.add(x));
        await sleep(500);
    }
    out.seenWithin5s = [...seen];
    await idle(page);
    out.completed = await w.completedHeading.waitFor({timeout: out.requestSent ? 10_000 : 1500}).then(() => true, () => false);
    out.tab = flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60);
    if (!out.completed) Object.assign(out, await stepMessages(page));
    return out;
}

/** On a journal, "Recommendation" set (a press's step 3 has none). */
async function chooseRecommendation(page, label) {
    const rec = page.locator('#reviewStep3Form select[name="reviewerRecommendationId"], #reviewStep3Form select[name="recommendation"]');
    if (await rec.count()) { await rec.first().selectOption({label}); return label; }
    return null;
}

module.exports = {
    T, sleep, flat, CASES, TYPE, createForm, openFormItems, addOption, saveItem, readItemOptions, activateForm,
    openWorkflow, giveReviewForm, openStep3, step3Questions, stepMessages, submitReview, chooseRecommendation,
};
