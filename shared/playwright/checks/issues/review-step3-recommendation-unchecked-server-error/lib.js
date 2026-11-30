// Helpers of the U28 A19 / OMP5 walk (issue report
// docs/issues/U28-A19-OMP5-review-recommendation-not-offered-server-error.md). Requiring this file
// runs nothing. Every helper drives the reviewer's own review page as a person does; the one
// console edit (a value put into the page's "Recommendation" list, or a field of that name added to
// a press's form) is the step the report gives as a console snippet. Partly copied from
// ../emptied-review-text-kept-after-save/lib.js.
const {idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 900) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The review wizard's page object; required lazily, since base-test reads the app's env (patterns.md "Probe kit"). */
function wizard(page, app) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    return new ReviewWizardPage(page, app.contextPath);
}

/** The field step 3 posts the recommendation in: `reviewerRecommendationId` on main, `recommendation` on 3.5. */
function field(app) {
    return app.line === 'stable-3_5_0' ? 'recommendation' : 'reviewerRecommendationId';
}

/** Step 3's rich-text boxes are initialized. */
async function editorsReady(page) {
    await page.waitForFunction(() => {
        const mce = window.tinyMCE || window.tinymce;
        const ids = ['comments', 'commentsPrivate'].map((n) => (document.querySelector(`#reviewStep3Form textarea[name="${n}"]`) || {}).id);
        return !!mce && ids.every((id) => id && mce.get(id) && mce.get(id).initialized);
    }, undefined, {timeout: T});
}

/** The tabs' state: which is selected, which are disabled. */
async function tabs(page) {
    return page.getByRole('tab').evaluateAll((els) => els.map((e) => ({
        name: e.textContent.replace(/\s+/g, ' ').trim(),
        selected: e.getAttribute('aria-selected') === 'true',
        disabled: e.getAttribute('aria-disabled') === 'true',
    })));
}

/**
 * Open the signed-in reviewer's review of the submission on step 3. With `accept`, step 1's
 * consent box and "Accept Review, Continue to Step #2" and step 2's "Continue to Step #3" are
 * pressed on the way; without, the page is loaded afresh (a reload) and step 3 selected when another
 * step opened.
 */
async function openStep3(page, app, id, {accept = false} = {}) {
    const w = wizard(page, app);
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await w.expectOpen();
    const out = {heading: flat(await page.getByRole('heading', {level: 1}).first().innerText(), 200)};
    if (accept) {
        await w.accept();
        await w.continueToStep3();
    } else {
        out.openedOn = flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60);
        out.tabsOnOpen = await tabs(page);
        if (!/^3\./.test(out.openedOn || '')) await w.selectStep(3);
        await w.expectStep(3);
    }
    await w.step3Form.waitFor({timeout: T});
    await editorsReady(page);
    await idle(page);
    out.tabs = await tabs(page);
    out.list = await listState(page, app);
    out.authorBox = flat(await w.commentsBody.innerText());
    return out;
}

/** The journal's list as shown (null on a press): its options and the one chosen. */
async function listState(page, app) {
    return page.evaluate((name) => {
        const s = document.querySelector(`#reviewStep3Form select[name="${name}"]`);
        if (!s) return null;
        return {options: [...s.options].map((o) => `${o.value}=${o.text.trim()}`), chosen: s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : null};
    }, field(app));
}

/** Type into the "For author and editor" box through its editor. */
async function typeAuthor(page, app, text) {
    await wizard(page, app).typeComments(text);
}

/**
 * The console step: on a journal, add `value` as an option of the "Recommendation" list and choose
 * it; on a press (no list), add a one-option list of that name to the form.
 */
async function putValue(page, app, value) {
    return page.evaluate(({name, value}) => {
        let s = document.querySelector(`#reviewStep3Form select[name="${name}"]`);
        const added = !s;
        if (added) {
            s = document.createElement('select');
            s.name = name;
            document.querySelector('#reviewStep3Form').appendChild(s);
        }
        s.add(new Option(value, value, true, true));
        return {added, value: s.value};
    }, {name: field(app), value});
}

/** Choose an offered entry of the journal's list by its label. */
async function choose(page, app, label) {
    await page.locator(`#reviewStep3Form select[name="${field(app)}"]`).selectOption({label});
}

/** Press, and return what the step-3 save posted and what it answered. */
async function pressAndCatch(page, app, press) {
    const sent = page.waitForRequest((r) => r.method() === 'POST' && /save-step|saveStep/i.test(r.url()), {timeout: T});
    sent.catch(() => {}); // a press that throws leaves it unawaited
    await press();
    const request = await sent;
    const response = await request.response();
    const body = await response.text().catch(() => '');
    let status = null;
    try { status = JSON.parse(body).status; } catch (e) { /* not JSON */ }
    const p = new URLSearchParams(request.postData() || '');
    return {posted: {[field(app)]: p.get(field(app)), isSave: p.get('isSave')}, http: response.status(), status, body: /^\s*\{/.test(body) ? null : flat(body, 300)};
}

/** What step 3 shows after a press: notice, the refusal line, a dialog, the step reached. */
async function afterPress(page, app) {
    // the saved notice and the refusal's notice show for a few seconds: watch for them from the press on
    const seen = (text) => page.getByText(text).first().waitFor({timeout: 10_000}).then(() => true, () => false);
    const savedSeen = seen('Your changes have been saved.');
    const refusalSeen = seen('Must select a recommendation associated with journal');
    await idle(page);
    await sleep(2500);
    const w = wizard(page, app);
    return {
        tabs: await tabs(page),
        completed: await w.completedHeading.isVisible().catch(() => false),
        saved: await savedSeen,
        refusal: await refusalSeen,
        errorLabels: await page.locator('#reviewStep3Form label.error, #reviewStep3Form .error').allInnerTexts().then((a) => a.map((t) => flat(t, 160)).filter(Boolean)).catch(() => []),
        dialogs: await page.getByRole('dialog').evaluateAll((d) => d.filter((x) => x.offsetParent !== null).map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 200))).catch(() => []),
        notices: await page.locator('.pkp_notification, [role="alert"], .pkpNotification').allInnerTexts().then((a) => a.map((t) => flat(t, 160)).filter(Boolean)).catch(() => []),
        list: await listState(page, app),
        buttons: await buttonState(page),
        // read again later: does the page ever give the buttons back?
        buttonsLater: await sleep(8000).then(() => buttonState(page)),
    };
}

/** Step 3's buttons: which are disabled, and whether the form's loading wheel shows. */
async function buttonState(page) {
    return page.evaluate(() => {
        const form = document.querySelector('#reviewStep3Form');
        if (!form) return null;
        const b = [...form.querySelectorAll('button')].filter((x) => /Save for Later|Submit Review/.test(x.textContent));
        const wheel = form.querySelector('.pkp_spinner');
        return {disabled: b.filter((x) => x.disabled).map((x) => x.textContent.trim()), wheel: !!wheel && wheel.offsetParent !== null};
    }).catch(() => null);
}

/** "Save for Later": the request and what the step shows after it. */
async function saveForLater(page, app) {
    const w = wizard(page, app);
    const out = await pressAndCatch(page, app, () => w.saveForLaterButton.click());
    Object.assign(out, await afterPress(page, app));
    // the notice expires after five seconds; the next save's must be its own
    await page.getByText('Your changes have been saved.').first().waitFor({state: 'hidden', timeout: 15_000}).catch(() => {});
    return out;
}

/** "Submit Review", "OK": the confirmation text, the request, and what the step shows after it. */
async function submitReview(page, app) {
    const w = wizard(page, app);
    const dialog = await w.pressSubmitReview();
    const out = {confirm: flat(await dialog.innerText(), 200)};
    Object.assign(out, await pressAndCatch(page, app, () => dialog.getByRole('button', {name: 'OK', exact: true}).click()));
    Object.assign(out, await afterPress(page, app));
    return out;
}

/** Select a tab and read its panel. */
async function readTab(page, app, step) {
    const w = wizard(page, app);
    await w.selectStep(step);
    await idle(page);
    return flat(await w.tabPanel(step).innerText(), 600);
}

/** The editor opens the workflow and reads the reviewer's row in the reviewers list. */
async function editorRow(page, app, id, name) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const row = page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name});
    await row.first().waitFor({timeout: T});
    await idle(page);
    return flat(await row.first().innerText(), 300);
}

/** The assignment as stored (database read, evidence only). */
function stored(app, id, username) {
    const rec = app.line === 'stable-3_5_0' ? 'r.recommendation' : 'r.reviewer_recommendation_id';
    const u = String(username).replace(/[^a-z0-9]/gi, '');
    const row = sql(app, `SELECT r.step, r.date_completed IS NOT NULL, ${rec} FROM review_assignments r JOIN users u ON u.user_id = r.reviewer_id
        WHERE r.submission_id = ${Number(id)} AND u.username = '${u}' ORDER BY r.review_id DESC LIMIT 1`).trim();
    const comments = sql(app, `SELECT count(*) FROM submission_comments c JOIN review_assignments r ON r.review_id = c.assoc_id JOIN users u ON u.user_id = r.reviewer_id
        WHERE r.submission_id = ${Number(id)} AND u.username = '${u}' AND c.comment_type = 1`).trim();
    const [step, completed, recommendation] = row.split('|');
    return {step: Number(step), completed: completed === 't', recommendation: recommendation || null, comments: Number(comments)};
}

module.exports = {T, sleep, flat, field, tabs, openStep3, listState, typeAuthor, putValue, choose, saveForLater, submitReview, readTab, editorRow, stored};
