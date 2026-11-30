// Helpers of walk.js here (U27 A60: the Reviewers table's older "review-read" request, sent with a
// recommendation the journal does not have, logs "set by the editor" and then fails on the server).
// Requiring this file runs nothing. The screen helpers drive the workflow's "Reviewers" table, the
// window its "Read Review" opens, the header's "Activity Log" and (the neighbour) "Modify Review";
// none throws on a state the fix brings, each records what it finds. sendReviewRead() runs, in the
// page, the console snippet the report's Steps give, word for word.
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset (docs/process/dataset.md): a submission with one completed review. */
const CASES = {
    ojs: {id: 7, title: 'Developing efficacy beliefs in the classroom', reviewer: 'Paul Hudson', username: 'phudson'},
    omp: {id: 16, title: "A Designer's Log: Case Studies in Instructional Design", reviewer: 'Adela Gallego', username: 'agallego'},
};

const wf = (page) => page.locator('[data-cy="active-modal"]').first();
const panel = (page) => wf(page).locator('[data-cy="reviewer-manager"]');
const row = (page, name) => panel(page).getByRole('row').filter({hasText: name}).first();
const details = (page) => page.getByRole('dialog', {name: /^Review Details/});
const editWin = (page) => page.getByRole('dialog', {name: /^Modify Review/});
const confirmDlg = (page, text) => page.locator('[data-cy="dialog"]').filter({hasText: text});

/** Open the submission's workflow from the editorial dashboard's address; waits for the Reviewers table. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await wf(page).getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    await panel(page).getByRole('row').nth(1).waitFor({timeout: T}).catch(() => {});
    await idle(page);
}

/** The reviewer's row: its text and its buttons. */
async function readRow(page, name) {
    const r = row(page, name);
    if (!(await r.waitFor({timeout: 10_000}).then(() => true).catch(() => false))) return {absent: true};
    return {text: flat(await r.innerText(), 300), buttons: (await r.getByRole('button').allInnerTexts()).map((t) => flat(t, 60)).filter(Boolean)};
}

/** The row's "Read Review": the window it opens, read, then closed with its own Close/Cancel. */
async function readReview(page, name) {
    const b = row(page, name).getByRole('button', {name: 'Read Review', exact: true});
    if (!(await b.count())) return {noReadReview: true};
    const before = await page.getByRole('dialog').count();
    await b.click();
    await page.waitForFunction((n) => document.querySelectorAll('[role="dialog"]').length > n, before, {timeout: T}).catch(() => {});
    const d = page.getByRole('dialog').last();
    await d.getByRole('button', {name: /^(Cancel|Close)$/}).first().waitFor({timeout: 20_000}).catch(() => {});
    await idle(page);
    await page.waitForFunction(() => !document.querySelector('[role="dialog"] .pkpSpinner'), null, {timeout: 20_000}).catch(() => {});
    await sleep(600);
    const out = {title: flat(await d.getAttribute('aria-label').catch(() => null), 120), text: flat(await d.innerText(), 2500)};
    const m = out.text && out.text.match(/Recommendation:?\s*([^\n]*?)(?=\s{2,}|$| Reviewer| Review Form| For author| Competing|$)/);
    out.recommendationLine = m ? flat(m[0], 120) : null;
    return out;
}

/** Close the window "Read Review" opened (its Cancel or Close), whatever it is. */
async function closeTop(page) {
    const d = page.getByRole('dialog').last();
    const c = d.getByRole('button', {name: /^(Cancel|Close)$/}).last();
    if (await c.count()) await c.click().catch(() => {});
    await sleep(800);
    await idle(page);
}

/** The header's "Activity Log": the window's rows (newest first), then closed. */
async function readActivityLog(page) {
    const out = {};
    const btn = page.getByRole('button', {name: 'Activity Log', exact: true}).first();
    if (!(await btn.count())) return {noButton: true};
    await btn.click();
    const log = page.getByRole('dialog', {name: /Activity Log|History/}).last();
    await log.waitFor({timeout: T});
    const rows = log.locator('tbody tr.gridRow');
    await rows.first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    await sleep(500);
    out.rows = (await rows.allInnerTexts().catch(() => [])).map((t) => flat(t, 400));
    out.proxyRows = out.rows.filter((t) => /has been set by the editor/.test(t));
    await log.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
    await log.waitFor({state: 'hidden', timeout: 10_000}).catch(() => {});
    await sleep(500);
    return out;
}

/** The Steps' console snippet, run in the page as pasted (SUBMISSION, REVIEWER, FIELD, VALUE filled in). */
async function sendReviewRead(page, {SUBMISSION, REVIEWER, FIELD, VALUE}) {
    return page.evaluate(async ({SUBMISSION, REVIEWER, FIELD, VALUE}) => {
        const api = pkp.context.apiBaseUrl.replace(/\/$/, '');
        const sub = await (await fetch(`${api}/submissions/${SUBMISSION}`)).json();
        const ra = sub.reviewAssignments.find((r) => r.reviewerFullName === REVIEWER);
        const round = sub.reviewRounds.find((r) => r.id === ra.roundId);
        const url = `${api.replace(/\/api\/v1$/, '')}/$$$call$$$/grid/users/reviewer/reviewer-grid/review-read`
            + `?submissionId=${SUBMISSION}&reviewAssignmentId=${ra.id}&stageId=${round.stageId}&reviewRoundId=${round.id}`;
        const body = new URLSearchParams({csrfToken: pkp.currentUser.csrfToken, [FIELD]: VALUE});
        const r = await fetch(url, {method: 'POST', body});
        return {status: r.status, answer: (await r.text()).slice(0, 300), url: url.replace(location.origin, ''), reviewAssignmentId: ra.id};
    }, {SUBMISSION, REVIEWER, FIELD, VALUE});
}

/** Neighbour: Review Details > "Modify Review" > confirm > pick `choose(options, current)` > "Save Changes". */
async function modifyRecommendation(page, name, choose) {
    const out = {};
    const b = row(page, name).getByRole('button', {name: 'Read Review', exact: true});
    if (!(await b.count())) return {noReadReview: true};
    await b.click();
    await details(page).getByRole('button', {name: 'Modify Review', exact: true}).waitFor({timeout: T});
    await idle(page); await sleep(500);
    await details(page).getByRole('button', {name: 'Modify Review', exact: true}).click();
    const dlg = confirmDlg(page, 'Modify this review?');
    if (await dlg.waitFor({timeout: 10_000}).then(() => true).catch(() => false)) {
        await dlg.getByRole('button', {name: 'Modify Review', exact: true}).click();
    }
    await editWin(page).waitFor({timeout: 20_000});
    await idle(page); await sleep(1000);
    const sel = editWin(page).locator('select').first();
    const options = await sel.evaluate((s) => [...s.options].map((o) => ({value: o.value, label: o.textContent.trim()})));
    out.before = await sel.evaluate((s) => s.options[s.selectedIndex] ? s.options[s.selectedIndex].textContent.trim() : null);
    out.chosen = choose(options.filter((o) => o.value), out.before);
    await sel.selectOption({label: out.chosen});
    await sleep(300);
    const answered = page
        .waitForResponse((r) => /\/reviewAssignments\/\d+\/review(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000})
        .then(async (r) => ({status: r.status(), body: flat(await r.text().catch(() => ''), 300)}))
        .catch(() => null);
    await editWin(page).getByRole('button', {name: 'Save Changes', exact: true}).click();
    out.save = await answered;
    await idle(page); await sleep(1200);
    out.editWindowOpen = await editWin(page).isVisible().catch(() => false);
    if (await details(page).isVisible().catch(() => false)) {
        out.detailsAfter = flat(await details(page).innerText(), 1500);
        await details(page).getByRole('button', {name: /^(Cancel|Close)$/}).last().click().catch(() => {});
        await sleep(800);
    }
    return out;
}

module.exports = {T, sleep, flat, CASES, openWorkflow, readRow, readReview, closeTop, readActivityLog, sendReviewRead, modifyRecommendation};
