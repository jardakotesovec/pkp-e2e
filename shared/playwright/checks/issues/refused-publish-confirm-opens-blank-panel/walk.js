// Issue report docs/issues/U49-OJS5-refused-publish-confirm-opens-blank-panel.md: on a journal, a "Confirm" in
// "Review Publishing Details" that the server refuses opens a second, blank copy of the panel over the first. PKP's
// default test dataset (a dataset fleet, harness.md "Dataset fleets"), OJS only (OMP and OPS have no such panel; on
// 3.5 "Schedule For Publication" opens no panel, which the walk records and stops at).
// The refusal: the issue chosen in the panel is deleted in a second tab before "Confirm".
// Modes (WALK_MODE):
//
//   steps      (default) dbarnes: "Genetic transformation of forest trees" (ID 5) › "Title & Abstract" › "Schedule
//              For Publication"; in "Review Publishing Details": "Version of Record (VoR)", "Major Revision", "Assign
//              To Future Issue and Schedule Only", "Vol. 2 No. 1 (2015)"; in a second tab Issues › "Future Issues" ›
//              "Vol. 2 No. 1 (2015)" › "Delete" › "OK"; back in the first tab "Confirm"; "Cancel" once; "Schedule For
//              Publication" again
//   copy       the steps up to "Confirm" as above; then in the copy that opens "Version of Record (VoR)", "Major
//              Revision", "Assign To Current/Back Issue", "Vol. 1 No. 2 (2014)", "Confirm" (the editor's way on)
//   neighbour  (also "control") the same panel and choices without deleting the issue: "Confirm" must still open the
//              "Schedule For Publication" confirmation window (the success path the fix keeps)
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/refused-publish-confirm-opens-blank-panel/walk.js
// 3.5:          prefix both with PKP_E2E_LINE=stable-3_5_0 (the line fleet's feature), the run with PROBE_RUN=r35
// Facts: .reports/<feature>/<id>/rp-<mode>[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, record, idle, screen} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.WALK_MODE || 'steps';
const SUBMISSION = 5;
const FUTURE = 'Vol. 2 No. 1 (2015)';
const log = (...a) => console.log('[rp]', ...a);

/** Every "Review Publishing Details" panel's choices on screen, lowest first. */
async function panelValues(page) {
    return page.locator('select[name="versionStage"]').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => {
        const form = e.closest('form');
        const v = (n) => { const s = form && form.querySelector(`select[name="${n}"]`); return s ? s.value : null; };
        const r = form && form.querySelector('input[name="assignment"]:checked');
        return {versionStage: e.value, versionIsMinor: v('versionIsMinor'), issueId: v('issueId'), assignment: r ? r.value : null, updateType: v('updateType')};
    })).catch(() => null);
}

/** Steps 2 to 4 (and step 5 unless `keepIssue`); false when no panel opens (3.5). */
async function upToConfirm(app, page, f, {keepIssue = false} = {}) {
    await L.openWorkflow(app, page, SUBMISSION);
    await L.openEntry(page, 'Title & Abstract');
    await L.snap(page, 'rp-1-title-abstract');
    let filled;
    try {
        filled = await L.fillPublishPanel(app, page, {assignment: 'Assign To Future Issue and Schedule Only', issue: /Vol\. 2 No\. 1/});
    } catch (e) {
        f.noPanel = {error: L.flat(e.message, 300), dialogs: await page.getByRole('dialog').evaluateAll((els) => els.map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 400))).catch(() => null)};
        await L.snap(page, 'rp-no-panel', f.noPanel);
        log('no panel', JSON.stringify(f.noPanel));
        return null;
    }
    f.radios = filled.radios;
    f.chosen = await panelValues(page);
    await L.snap(page, 'rp-2-panel-filled', {radios: f.radios, chosen: f.chosen});
    if (!keepIssue) {
        f.issueDeleted = await L.deleteFutureIssueInNewTab(app, page, FUTURE);
        log('issue deleted', JSON.stringify(f.issueDeleted));
    }
    return filled.panel;
}

async function steps(app, page, writes, f) {
    const panel = await upToConfirm(app, page, f);
    if (!panel) return;
    f.confirm = await L.pressConfirm(page, writes, panel);
    f.confirm.values = await panelValues(page);
    await L.snap(page, 'rp-3-confirm', f.confirm);
    log('confirm', JSON.stringify(f.confirm).slice(0, 2000));
    if (f.confirm.confirmOpened || !f.confirm.panelsOpen) return;
    // Step 7: "Cancel" once, in the top panel.
    await page.locator('[data-cy="active-modal"]').last().getByRole('button', {name: 'Cancel', exact: true}).last().click({timeout: 10_000});
    await idle(page);
    await L.sleep(800);
    f.afterCancel = {panelsOpen: await L.publishPanelsOpen(page), values: await panelValues(page)};
    await L.snap(page, 'rp-4-cancel', f.afterCancel);
    log('cancel', JSON.stringify(f.afterCancel));
    // Step 8: "Schedule For Publication" again, on the same page.
    await L.wf(page).getByRole('button', {name: 'Schedule For Publication', exact: true}).first().click({timeout: L.T});
    await page.locator('select[name="versionStage"]').first().waitFor({state: 'visible', timeout: 15_000}).catch(() => {});
    await idle(page);
    await L.sleep(2500);
    f.again = {panelsOpen: await L.publishPanelsOpen(page), values: await panelValues(page)};
    await L.snap(page, 'rp-5-again', f.again);
    log('again', JSON.stringify(f.again));
}

async function copy(app, page, writes, f) {
    const panel = await upToConfirm(app, page, f);
    if (!panel) return;
    const out = await L.pressConfirm(page, writes, panel);
    f.confirm = {panelsOpen: out.panelsOpen, writes: out.writes, notices: out.notices, values: await panelValues(page)};
    if (out.confirmOpened || out.panelsOpen < 2) return;
    // The editor's way on: the choices again in the copy, with a back issue that exists, "Confirm".
    const top = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
    await top.locator('select[name="versionStage"]').last().selectOption('VoR');
    await top.locator('select[name="versionIsMinor"]').last().selectOption('false');
    await top.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true}).last().check();
    const issue = top.locator('select[name="issueId"]').last();
    const opt = issue.locator('option').filter({hasText: /Vol\. 1 No\. 2/});
    await opt.first().waitFor({state: 'attached', timeout: L.T}).catch(() => {});
    await issue.selectOption((await opt.first().getAttribute('value').catch(() => null)) || '');
    f.copyValues = await panelValues(page);
    f.copyConfirm = await L.pressConfirm(page, writes, top);
    f.copyConfirm.values = await panelValues(page);
    await L.snap(page, 'rp-copy-confirm', f.copyConfirm);
    log('copy', JSON.stringify(f.copyConfirm).slice(0, 2000));
}

async function neighbour(app, page, writes, f) {
    const panel = await upToConfirm(app, page, f, {keepIssue: true});
    if (!panel) return;
    f.confirm = await L.pressConfirm(page, writes, panel);
    f.confirm.values = await panelValues(page);
    await L.snap(page, 'rp-nb-confirm', f.confirm);
    log('neighbour', JSON.stringify(f.confirm).slice(0, 2000));
}

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const f = {app: app.name, line: app.line, dataset: app.dataset, mode: MODE};
    const {page, close} = await launch(app);
    const writes = L.watchWrites(page);
    page.on('pageerror', (e) => (f.pageErrors ||= []).push(L.flat(e.message, 200)));
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        try { await ({neighbour, control: neighbour, copy}[MODE] || steps)(app, page, writes, f); } catch (e) { f.error = L.flat(e.stack || e.message, 800); await L.snap(page, 'rp-error').catch(() => {}); }
    } finally {
        await signOut(page).catch(() => {});
        await close();
    }
    f.serverErrors = writes.all.filter((w) => w.status >= 500);
    record(`rp-${MODE}`, f);
});
