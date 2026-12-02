// Helpers for the walk of docs/issues/U49-OJS5-refused-publish-confirm-opens-blank-panel.md (OJS "Review Publishing
// Details" on PKP's default test dataset), kept in this folder so it
// stands alone. Requiring this file runs nothing.
const path = require('path');
const {idle, screen, record, shot} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); // sampling only
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wf = (page) => page.locator('[role="dialog"]:visible').first();

async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}}; }
    if (extra) s.facts = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

/**
 * Record every /api/v1/ write the page sends (the Vue forms tunnel PUT as POST + X-Http-Method-Override),
 * with the body of a refusal. Returns {all, since(t)}.
 */
function watchWrites(page) {
    const all = [];
    page.on('response', async (r) => {
        const u = r.url();
        if (!/\/api\/v1\//.test(u) || /_test\//.test(u) || r.request().method() === 'GET') return;
        const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || r.request().method(),
            url: u.replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: r.status()};
        all.push(e);
        if (r.status() >= 400) e.body = flat(await r.text().catch(() => null), 400);
    });
    return {all, since: (t) => all.filter((x) => x.at >= t).map(({at, ...x}) => x)};
}

/** Open a submission's workflow as an editor (the editorial dashboard's own address for it). */
async function openWorkflow(app, page, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/dashboard/editorial?workflowSubmissionId=${id}`));
    await wf(page).waitFor({timeout: T});
    await idle(page);
}

/** A Publication page from the workflow's side menu ("Metadata", "Title & Abstract", …). */
async function openEntry(page, name) {
    const dialog = wf(page);
    const entry = dialog.getByRole('link', {name, exact: true}).first();
    if (!(await entry.isVisible().catch(() => false))) {
        const group = dialog.getByRole('link', {name: /^(Publication|Preprint)$/}).first();
        if (await group.count()) await group.click();
        await idle(page);
    }
    await entry.click({timeout: T});
    await dialog.getByRole('heading', {name: new RegExp(`^(Publication|Preprint): ${esc(name)}$`, 'i')}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.first().waitFor({timeout: 20_000}).catch(() => {});
    await idle(page);
}

/**
 * OJS: "Schedule For Publication" from the open Publication page, then in "Review Publishing Details" the Version of
 * Record, "Major Revision", the assignment radio named `assignment` and the issue matching `issue`. Returns
 * {pub, panel, radios} (radios: the assignment choices the panel offers, as worded).
 */
async function fillPublishPanel(app, page, {assignment = 'Assign To Current/Back Issue', issue = /Vol\. 1 No\. 2/} = {}) {
    const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
    const pub = new PublicationScreen(page, app.contextPath);
    const panel = await pub.openPublishPanel();
    await pub.fillVersionDetails(panel);
    const radio = panel.getByRole('radio', {name: assignment, exact: true});
    await radio.waitFor({state: 'visible', timeout: T});
    const radios = await panel.locator('input[name="assignment"]').evaluateAll((els) => els.map((e) => (e.labels && e.labels[0] ? e.labels[0].innerText : e.value).trim()));
    await radio.check();
    await pub.selectIssueOption(panel, issue);
    return {pub, panel, radios};
}

/**
 * Press the panel's "Confirm" and record what follows (never throws on the state a fix brings): the writes, whether
 * the confirmation window opened, how many panels are open, the marks shown in the panels and the notices.
 */
async function pressConfirm(page, writes, panel) {
    await screen(page).catch(() => null); // empties the notice queue before the press
    const t = Date.now();
    await panel.getByRole('button', {name: 'Confirm', exact: true}).last().click();
    const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to'});
    await confirm.first().waitFor({timeout: 8000}).catch(() => {});
    await idle(page);
    await sleep(1500);
    const out = {writes: writes.since(t)};
    const s = await screen(page).catch(() => ({}));
    out.notices = s.notices || [];
    out.confirmOpened = await confirm.first().isVisible().catch(() => false);
    out.confirmText = out.confirmOpened ? flat(await confirm.last().innerText().catch(() => null), 600) : null;
    // The side panels nest (the SideModal wrappers have no box of their own), so they are read by their contents.
    out.panelsOpen = await publishPanelsOpen(page);
    out.fieldMarks = await page.locator('.pkpFormFieldError, .pkpFieldError, .pkpFormErrors').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []);
    out.topPanelText = out.panelsOpen ? flat(await page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last().innerText().catch(() => null), 1500) : null;
    return out;
}

/**
 * In a second tab of the same browser (the same sign-in): "Issues" › "Future Issues", the row named `name`, "Delete",
 * "OK". Returns {before, after, status} (the tab's issue names before and after, the delete request's status).
 */
async function deleteFutureIssueInNewTab(app, page, name) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const tab = await page.context().newPage();
    try {
        const issues = new IssuesAdmin(tab, app.contextPath);
        await issues.goto('Future Issues');
        const before = await issues.names('Future Issues').allInnerTexts();
        const dialog = await issues.openQuestion('Future Issues', name, 'Delete', 'Are you sure you wish to delete this item? This action cannot be undone.');
        const answered = tab.waitForResponse((r) => /delete-issue|deleteIssue/.test(r.url()), {timeout: T}).catch(() => null);
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
        const r = await answered;
        await idle(tab);
        await sleep(800);
        const after = await issues.names('Future Issues').allInnerTexts().catch(() => null);
        await shot(tab, 'rp-issue-deleted').catch(() => {});
        return {before, after, status: r ? r.status() : null};
    } finally {
        await tab.close().catch(() => {});
    }
}

/** How many "Review Publishing Details" panels are on screen (stacked side panels; the lower ones are inert). */
async function publishPanelsOpen(page) {
    return page.locator('h1, h2, h3').evaluateAll((els) => els.filter((e) => e.innerText.trim() === 'Review Publishing Details' && e.getClientRects().length).length).catch(() => null);
}

module.exports = {T, sleep, flat, wf, snap, watchWrites, openWorkflow, openEntry, fillPublishPanel, pressConfirm, deleteFutureIssueInNewTab, publishPanelsOpen};
