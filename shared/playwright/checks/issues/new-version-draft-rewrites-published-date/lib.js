// Helpers for walk.js (U49 A6). Requiring this file runs nothing.
// workflowFrame, createNewVersion and pressAndConfirm are copies of the
// helpers of the same names in ../older-version-tab-current-title/lib.js and
// ../chapter-page-dates-and-preview-notice/lib.js, kept here so this folder
// stands alone.
const {expect} = require('@playwright/test');
const {screen, record, idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));
const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

/** The workflow frame, with the publication group's label per app ("Preprint" on a server). */
function workflowFrame(page, app) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    return new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
}

/**
 * On an open workflow: "Create New Version" (main: the publication group's
 * menu entry; 3.5: the button on the publication page, "Yes"), its window
 * confirmed untouched. Resolves with the new publication's id and the
 * window's words.
 */
async function createNewVersion(page, app) {
    const frame = workflowFrame(page, app);
    await frame.expectVersionLoaded().catch(() => {});
    const item = app.line === 'stable-3_5_0'
        ? page.getByRole('button', {name: 'Create New Version', exact: true}).first()
        : await frame.revealPublicationEntry('Create New Version');
    await expect(item).toBeVisible({timeout: T});
    const created = page.waitForResponse(
        (r) => /\/publications\/\d+\/version$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
        {timeout: 60_000}
    );
    await item.click();
    const confirm = page.getByRole('dialog').getByRole('button', {name: /^(Confirm|Yes|OK)$/}).last();
    const first = await Promise.race([
        created.then(() => 'created'),
        confirm.waitFor({state: 'visible', timeout: T}).then(() => 'dialog').catch(() => 'none'),
    ]);
    let window = null;
    if (first === 'dialog') {
        await sleep(800);
        window = flat(await page.getByRole('dialog').last().innerText().catch(() => null), 600);
        record('a6-new-version-window', await screen(page));
        await confirm.click();
    }
    const r = await created;
    const body = await r.json().catch(() => ({}));
    await idle(page);
    return {status: r.status(), id: body.id, datePublished: body.datePublished, window};
}

/**
 * Press a publishing control of the open workflow ("Unpublish", "Unpost")
 * and the same word in the window that asks. Returns the question and the
 * request's status.
 */
async function pressAndConfirm(page, label, pathPattern) {
    await controls(page).getByRole('button', {name: label, exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.getByRole('button', {name: label, exact: true})}).last();
    const button = win.getByRole('button', {name: label, exact: true});
    await button.waitFor({state: 'visible', timeout: T});
    await sleep(600);
    const question = flat(await win.innerText().catch(() => null), 300);
    const answered = page.waitForResponse((r) => pathPattern.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await button.click();
    const r = await answered;
    await idle(page).catch(() => {});
    await sleep(1200);
    return {question, status: r ? r.status() : null, controls: flat(await controls(page).innerText().catch(() => null), 200)};
}

/**
 * The reader page's date block as a visitor sees it: the label ("Published",
 * "Posted"), the line under it, and the "Versions" list.
 */
async function readDates(page) {
    const data = await page
        .evaluate(() => {
            const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
            const block = document.querySelector('.item.date_published, .item.published');
            const main = block && [...block.querySelectorAll('.sub_item')].find((s) => !s.classList.contains('versions'));
            const versions = block ? block.querySelectorAll('.sub_item.versions li') : document.querySelectorAll('.sub_item.versions li');
            const body = document.body ? document.body.innerText : '';
            return {
                title: document.title,
                label: txt(main && main.querySelector('.label')),
                line: txt(main && main.querySelector('.value')),
                versions: [...versions].map((li) => txt(li)),
                versionLinks: [...document.querySelectorAll('a[href*="/version/"]')].map((a) => ({text: txt(a), href: a.getAttribute('href')})),
                updatedOnAnywhere: (body.match(/[^\n]*Updated on[^\n]*/g) || []).map((s) => s.trim()),
                notFound: /404 Not Found/.test(body),
            };
        })
        .catch((e) => ({error: String(e.message).slice(0, 200)}));
    return {url: rel(page.url()), ...data, versionLinks: (data.versionLinks || []).map((l) => ({...l, href: rel(l.href)}))};
}

/**
 * The header's "Publish" / "Post" / "Schedule For Publication", then each
 * window that follows ("Review Publishing Details" › "Confirm", the
 * confirmation's own button) until the publish call answers. Returns the
 * button pressed, each window's words and the answer.
 */
async function publishShown(page) {
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 90_000});
    let done = false;
    published.then(() => { done = true; }).catch(() => { done = true; });
    const header = controls(page).getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).first();
    await header.waitFor({state: 'visible', timeout: T});
    const out = {button: flat(await header.innerText()), windows: []};
    await header.click();
    for (let i = 0; i < 5 && !done; i++) {
        const btn = page.getByRole('dialog').last().getByRole('button', {name: /^(Confirm|Publish|Post|Schedule For Publication)$/}).last();
        const shown = await btn.waitFor({state: 'visible', timeout: 15_000}).then(() => true).catch(() => false);
        if (done) break;
        if (!shown) continue;
        await sleep(600);
        out.windows.push(flat(await page.getByRole('dialog').last().innerText().catch(() => null), 300));
        await btn.click();
        await sleep(1200);
    }
    const r = await published.catch(() => null);
    const body = r ? await r.json().catch(() => ({})) : {};
    out.publish = r ? r.status() : null;
    out.status = body.status;
    out.datePublished = body.datePublished;
    await idle(page).catch(() => {});
    await sleep(1000);
    return out;
}

/**
 * The shown version's entry page (main: the workflow address with the
 * entry's menu key, as the menu opens it; 3.5: the menu entry by label),
 * then "Publication Date" / "Date Published" typed and "Save".
 */
async function setVersionDate(page, frame, app, sid, publicationId, date) {
    const KEY = {ojs: 'issue', omp: 'catalogEntry', ops: 'preprintEntry'};
    const LABEL35 = {ojs: /^Issue$/, omp: /^Catalog Entry$/, ops: /^Preprint entry$/i};
    if (app.line === 'stable-3_5_0') {
        await frame.page.getByRole('link', {name: LABEL35[app.name]}).last().click();
    } else {
        await frame.gotoEditorial(sid, {menuKey: `publication_${publicationId}_${KEY[app.name]}`});
    }
    await idle(page).catch(() => {});
    const box = page.locator('input[name="datePublished"]').last();
    await box.waitFor({state: 'visible', timeout: T});
    await sleep(600);
    const form = page.locator('form').filter({has: box}).last();
    const label = flat(await form.locator(`label[for="${await box.getAttribute('id')}"]`).first().innerText().catch(() => null), 80);
    const before = await box.inputValue();
    await box.fill(date);
    const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    const body = await r.json().catch(() => ({}));
    await idle(page).catch(() => {});
    await sleep(800);
    return {label, before, typed: date, save: r.status(), stored: body.datePublished, error: r.ok() ? undefined : flat(JSON.stringify(body), 300)};
}

module.exports = {T, sleep, flat, rel, controls, workflowFrame, createNewVersion, pressAndConfirm, readDates, publishShown, setVersionDate};
