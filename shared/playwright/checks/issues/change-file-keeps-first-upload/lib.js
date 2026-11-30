// Helpers of walk.js (U36 A14: "Change File" in step 1 of the upload wizard keeps the first upload;
// docs/issues/U36-A14-change-file-keeps-first-upload.md). Requiring this file runs nothing.
const fs = require('fs');
const os = require('os');
const path = require('path');
const {idle, sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Two small PDFs under their own names in a temp folder: {first, second}, each {path, name}. */
function twoFiles() {
    const src = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files', 'article.pdf');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'u36c-'));
    const mk = (name) => { const p = path.join(dir, name); fs.copyFileSync(src, p); return {path: p, name}; };
    return {first: mk('u36c-first.pdf'), second: mk('u36c-second.pdf')};
}

/** Open a submission's workflow by address (the dashboard's "View"), optionally on a side-menu page. */
async function openWorkflow(page, app, id, menuKey, view = 'editorial') {
    const locale = app.line === 'stable-3_4_0' || app.line === 'stable-3_3_0' ? '' : '/en';
    await page.goto(app.url(`/index.php/${app.contextPath}${locale}/dashboard/${view}?workflowSubmissionId=${id}${menuKey ? `&workflowMenuKey=${menuKey}` : ''}`));
    await idle(page);
}

/** The table named `title` in the workflow ("Submission Files"). */
const listTable = (page, title) => page.getByRole('table', {name: title, exact: true});

/** The rows of the list `title`, each as its flat text; waits for the table to show. */
async function listRows(page, title = 'Submission Files') {
    const table = listTable(page, title);
    await table.first().waitFor({state: 'visible', timeout: T});
    await idle(page);
    const rows = table.first().locator('tbody tr').filter({has: page.getByRole('rowheader')});
    return (await rows.allInnerTexts()).map((t) => flat(t, 200));
}

/** "Upload" above the list `title`. */
function uploadButton(page, title = 'Submission Files') {
    return page.locator('div')
        .filter({has: page.getByRole('heading', {name: title, exact: true, level: 3})})
        .filter({has: listTable(page, title)})
        .last()
        .getByRole('button', {name: /^Upload( File)?$/});
}

/** What happened to the submission since event log entry `after`: its review rounds' statuses and the new log lines. */
function sideEffects(app, submissionId, after) {
    const rounds = sql(app, `select review_round_id, status from review_rounds where submission_id = ${Number(submissionId)} order by 1`);
    const log = sql(app, `select e.log_id, e.user_id, e.message, coalesce((select setting_value from event_log_settings s where s.log_id = e.log_id and s.setting_name = 'filename' limit 1), '') from event_log e where e.log_id > ${Number(after)} order by 1`);
    return {rounds: rounds ? rounds.split('\n') : [], log: log ? log.split('\n') : []};
}
const lastLogId = (app) => Number(sql(app, 'select coalesce(max(log_id), 0) from event_log'));

/** The open upload wizard (whatever its title). */
const wizard = (page) => page.getByRole('dialog').filter({has: page.locator('.pkp_controller_fileUpload')}).last();
const uploadBox = (page) => wizard(page).locator('.pkp_controller_fileUpload').first();

/** What step 1 shows: the window's title, both drop-downs and the upload box. */
async function stepOne(page) {
    const w = wizard(page);
    const sel = async (s) => ((await s.count()) ? {
        options: (await s.locator('option').allInnerTexts()).map((x) => flat(x, 80)),
        chosen: flat(await s.evaluate((e) => e.options[e.selectedIndex] && e.options[e.selectedIndex].text), 80),
        disabled: await s.isDisabled(),
    } : null);
    return {
        title: flat(await w.locator('h1, h2').first().innerText().catch(() => null), 80),
        revise: await sel(w.locator('select[id^="revisedFileId"]')),
        component: await sel(w.locator('select[id^="genreId"]')),
        box: flat(await uploadBox(page).innerText().catch(() => null), 200),
        changeFile: await uploadBox(page).getByRole('button', {name: 'Change File', exact: true}).isVisible().catch(() => false),
        continueEnabled: await w.getByRole('button', {name: 'Continue', exact: true}).isEnabled().catch(() => null),
    };
}

/**
 * Every request the wizard sends to the upload and delete endpoints from now on, with the form
 * fields posted (the CSRF token masked) and the answer's body. `list` fills as they are answered.
 */
function watchWizard(page) {
    const list = [];
    const mine = (u) => /upload-file|delete-file|cancel-file-upload|uploadFile|deleteFile/.test(u);
    page.on('response', async (r) => {
        const q = r.request();
        if (!mine(q.url())) return;
        const op = (q.url().match(/upload-file|delete-file|cancel-file-upload/) || [q.url()])[0];
        const post = op === 'upload-file' ? undefined : decodeURIComponent(q.postData() || '').replace(/csrfToken=[^&]*/, 'csrfToken=…').slice(0, 400);
        const body = flat(await r.text().catch(() => null), 400);
        list.push({op, query: q.url().replace(/^[^?]*\?/, '').slice(0, 200), post, status: r.status(), body});
    });
    return list;
}

/**
 * Choose `file` in the upload box and wait for its upload's answer and for the box to name it.
 * The box's button ("Upload File", then "Change File") opens the system's file window; the script
 * hands the file to the same input instead.
 */
async function pick(page, file) {
    const answered = page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
    await wizard(page).locator('input[type="file"]').first().setInputFiles(file.path);
    const r = await answered;
    const body = await r.json().catch(() => null);
    await uploadBox(page).getByText(file.name).first().waitFor({state: 'visible', timeout: T}).catch(() => {});
    await idle(page);
    return body && body.uploadedFile ? body.uploadedFile : body;
}

/** "Continue", "Continue", "Complete"; returns the step names passed and whether the window closed. */
async function finish(page) {
    const w = wizard(page);
    const passed = [];
    const current = async () => flat(await page.getByRole('dialog').last().locator('[role="tab"][aria-selected="true"]').first().innerText().catch(() => null), 40);
    for (const next of ['2. Review Details', '3. Confirm']) {
        const dlg = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: next, exact: true})}).last();
        await dlg.getByRole('button', {name: 'Continue', exact: true}).click();
        await dlg.getByRole('tab', {name: next, exact: true}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: T});
        await idle(page);
        passed.push(await current());
    }
    const dlg = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: '3. Confirm', exact: true})}).last();
    const confirm = flat(await dlg.innerText().catch(() => null), 300);
    await dlg.getByRole('button', {name: 'Complete', exact: true}).click();
    await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(600); // the closed window's slot (patterns.md pitfall 4)
    return {passed, confirm, closed: !(await w.isVisible().catch(() => false))};
}

/** The wizard's "Cancel" under the steps: the window closes; returns whether it did. */
async function cancel(page) {
    const w = wizard(page);
    const link = w.getByRole('link', {name: 'Cancel', exact: true}).or(w.getByRole('button', {name: 'Cancel', exact: true})).first();
    const answered = page.waitForResponse((r) => /cancel-file-upload/.test(r.url()), {timeout: T}).catch(() => null);
    await link.click();
    const r = await answered;
    await w.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(600);
    return {cancelAnswer: r ? flat(await r.text().catch(() => null), 300) : null, closed: !(await w.isVisible().catch(() => false))};
}

// The reviewer's steps (adapted from the U28 A4 walk's helpers, docs/issues/U28-A4-emptied-review-text-kept-after-save.md,
// and copied here so this folder stays self-contained). The review page object is required lazily, since
// base-test reads the app's env (patterns.md "Probe kit").
function reviewWizard(page, app) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    return new ReviewWizardPage(page, app.contextPath);
}

/** Open the review by address, "Accept Review, Continue to Step #2" (privacy box ticked if shown), "Continue to Step #3". */
async function reviewerToStep3(page, app, id) {
    const w = reviewWizard(page, app);
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await w.expectOpen();
    const heading = flat(await page.getByRole('heading', {level: 1}).first().innerText(), 160);
    await w.accept();
    await w.continueToStep3();
    await w.reviewerFilesGrid.waitFor({timeout: T});
    await idle(page);
    return {heading, tab: flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60)};
}

/** "Upload File" under "Reviewer Files": the upload window on "1. Upload File". */
async function openReviewerUpload(page, app) {
    await reviewWizard(page, app).uploadFileLink.click();
    await uploadBox(page).waitFor({state: 'attached', timeout: T});
    await idle(page);
}

/** "Reviewer Files": its header and rows; with `actions`, the link names behind each row's controls. */
async function reviewerFiles(page, {actions = false, app = null} = {}) {
    const grid = page.locator('#reviewAttachmentsGridContainer');
    await grid.waitFor({timeout: T});
    await page.waitForFunction(() => { const e = document.querySelector('#reviewAttachmentsGridContainer'); return e && !/Loading/.test(e.innerText); }, null, {timeout: T}).catch(() => {});
    await idle(page);
    const rowLoc = grid.locator('tbody tr.gridRow');
    const rows = (await rowLoc.allInnerTexts()).map((t) => flat(t, 200));
    const out = {header: flat(await grid.locator('thead').innerText().catch(() => null), 120), rows};
    if (actions && app) {
        out.actions = [];
        for (let i = 0; i < rows.length; i++) {
            const controls = await reviewWizard(page, app).reviewerFileActions(rowLoc.nth(i)).catch(() => null);
            out.actions.push(controls ? (await controls.getByRole('link').allInnerTexts()).map((t) => flat(t, 40)).filter(Boolean) : null);
        }
    }
    return out;
}

/** Step 3's comment typed, (journal) the recommendation, "Submit Review", "OK"; the page then shows "Review Submitted". */
async function submitReview(page, app, recommendation) {
    const w = reviewWizard(page, app);
    await w.typeComments('u36hk30f review');
    if (recommendation) await page.locator('#reviewStep3Form select[name="reviewerRecommendationId"], #reviewStep3Form select[name="recommendation"]').selectOption({label: recommendation});
    const dialog = await w.pressSubmitReview();
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    const completed = await w.completedHeading.waitFor({timeout: T}).then(() => true, () => false);
    await idle(page);
    return {completed, tab: flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60)};
}

/** The editor opens the submission's workflow and presses "Read Review" on the reviewer's row; the window's "Reviewer Files". */
async function editorReadsReview(page, app, id, name) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const row = page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    await row.waitFor({timeout: T});
    await idle(page);
    await row.getByRole('button', {name: 'Read Review', exact: true}).click();
    const dialog = page.getByRole('dialog').last();
    await page.waitForFunction((n) => {
        const d = document.querySelectorAll('[role="dialog"]');
        const last = d[d.length - 1];
        return !!last && last.innerText.includes(n) && last.innerText.length > 150 && !/Loading/.test(last.innerText);
    }, name, {timeout: T}).catch(() => {});
    await idle(page);
    await sleep(1000);
    const text = flat(await dialog.innerText(), 3000);
    return {row: flat(await row.innerText().catch(() => null), 200), reviewerFiles: flat((text.match(/Reviewer Files[\s\S]{0,500}/) || [''])[0], 500)};
}

/**
 * In the open "Read Review" window (and, when `modify`, after "Modify Review" and its confirmation, in the
 * window that opens over it): per reviewer-file row of "Reviewer Files", the items behind its "More Actions"
 * button (none pressed). Nothing is changed: the menu is closed with Escape and the windows left open.
 */
async function readReviewFileActions(page, {modify = false} = {}) {
    const out = {};
    const rowsActions = async (dialog) => {
        const rows = dialog.getByRole('row').filter({hasText: /u36c-(first|second)\.pdf/});
        const n = await rows.count();
        const list = [];
        for (let i = 0; i < n; i++) {
            const row = rows.nth(i);
            const name = flat(await row.innerText(), 120);
            const more = row.getByRole('button', {name: /more actions/i});
            if (!(await more.count())) { list.push({row: name, moreActions: null}); continue; }
            await more.first().click();
            await sleep(400);
            const items = (await page.getByRole('menuitem').allInnerTexts().catch(() => [])).map((t) => flat(t, 40)).filter(Boolean);
            await page.keyboard.press('Escape');
            await sleep(300);
            list.push({row: name, moreActions: items});
        }
        return list;
    };
    const read = page.getByRole('dialog').last();
    out.readReview = await rowsActions(read);
    out.buttons = (await read.getByRole('button').allInnerTexts().catch(() => [])).map((t) => flat(t, 40)).filter(Boolean);
    if (!modify) return out;
    const btn = read.getByRole('button', {name: 'Modify Review', exact: true});
    if (!(await btn.count())) { out.modify = 'no "Modify Review" button'; return out; }
    await btn.first().click();
    const confirm = page.getByRole('dialog').filter({hasText: 'Modify this review?'}).last();
    await confirm.waitFor({timeout: T});
    out.confirm = flat(await confirm.innerText(), 300);
    await confirm.getByRole('button', {name: 'Modify Review', exact: true}).click();
    await page.waitForFunction(() => {
        const d = document.querySelectorAll('[role="dialog"]');
        const last = d[d.length - 1];
        return !!last && /u36c-/.test(last.innerText) && !/Loading/.test(last.innerText);
    }, null, {timeout: T}).catch(() => {});
    await idle(page);
    await sleep(800);
    const edit = page.getByRole('dialog').last();
    out.modifyTitle = flat(await edit.getByRole('heading').first().innerText().catch(() => null), 120);
    out.modifyWindow = await rowsActions(edit);
    return out;
}

/** The submission's stored files, as the database holds them: id, stage, component, what it hangs on, name, its uploads' file ids. */
function stored(app, submissionId) {
    const rows = sql(app, `select sf.submission_file_id, sf.file_stage, coalesce(sf.genre_id::text,''), coalesce(sf.assoc_type::text,''), coalesce(sf.assoc_id::text,''),
        (select string_agg(distinct setting_value, '/') from submission_file_settings s where s.submission_file_id = sf.submission_file_id and s.setting_name = 'name' and s.locale = 'en'),
        (select string_agg(r.file_id::text, ',' order by r.revision_id) from submission_file_revisions r where r.submission_file_id = sf.submission_file_id), sf.file_id
        from submission_files sf where sf.submission_id = ${Number(submissionId)} order by 1`);
    return rows ? rows.split('\n').map((l) => { const [id, stage, genre, assocType, assocId, name, uploads, fileId] = l.split('|'); return {id: Number(id), stage: Number(stage), genre, assocType, assocId, name, uploads, fileId: Number(fileId)}; }) : [];
}

module.exports = {T, flat, sleep, twoFiles, openWorkflow, listRows, uploadButton, wizard, uploadBox, stepOne, watchWizard, pick, finish, cancel, stored, sideEffects, lastLogId,
    reviewerToStep3, openReviewerUpload, reviewerFiles, submitReview, editorReadsReview, readReviewFileActions};
