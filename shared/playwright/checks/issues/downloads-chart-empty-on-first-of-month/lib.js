// Helpers of walk.js (issue report docs/issues/U13-A18-downloads-chart-empty-on-first-of-month.md).
// Requiring this file runs nothing. Every helper but the time zone one drives the screens a person uses.
// Copied so this folder stands alone:
//   snap, openWorkflow, publish (here opening the version's pages first, and taking 3.5's issue window):
//     ../category-order-of-articles-ignored/lib.js;
//   setBarChart, readChart: ../word-downloads-missing-from-article-statistics/lib.js.
const fs = require('fs');
const {expect} = require('@playwright/test');
const {screen, record, shot, idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

/** The item each app's steps publish (in Production in the default dataset) and its public page. */
const ITEMS = {
    ojs: {id: 5, title: 'Genetic transformation of forest trees', path: 'article/view/5'},
    omp: {id: 4, title: 'How Canadians Communicate: Contexts of Canadian Popular Culture', path: 'catalog/book/4'},
    ops: {id: 1, title: 'The influence of lactation on the quantity and quality of cashmere production', path: 'preprint/view/1'},
};

/** The dataset's own published items, the neighbour check's reading (published on the dataset's build day). */
const PUBLISHED = {
    ojs: {id: 17, path: 'article/view/17'},
    omp: {id: 14, path: 'catalog/book/14'},
    ops: {id: 2, path: 'preprint/view/2'},
};

const ISSUE = 'Vol. 1 No. 2 (2014)';

/** The date (YYYY-MM-DD) it is now in a time zone. */
function dateIn(zone) {
    return new Intl.DateTimeFormat('en-CA', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
}

/**
 * The install's `[general] time_zone` (the fleet's config file, which every reset writes afresh):
 * read, and set to `zone` when one is given. The precondition the Steps state as config.inc.php.
 */
function timeZone(app, zone) {
    const file = app.configFile;
    const src = fs.readFileSync(file, 'utf8');
    const m = src.match(/^time_zone\s*=\s*"?([^"\n]*)"?\s*$/m);
    const before = m ? m[1].trim() : null;
    if (zone && zone !== before) {
        const next = m ? src.replace(m[0], `time_zone = "${zone}"`) : src.replace(/^\[general\]\s*$/m, `[general]\ntime_zone = "${zone}"`);
        fs.writeFileSync(file, next);
    }
    return {file: rel(file), before, after: zone || before};
}

async function snap(page, name) {
    let s;
    try {
        s = await screen(page);
    } catch (e) {
        s = {url: page.url(), error: flat(e.message, 200)};
    }
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

/** Open a submission's workflow from the editorial dashboard address. */
async function openWorkflow(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page).catch(() => {});
    await page.getByRole('dialog').getByRole('navigation').getByRole('link', {name: /^(Publication|Preprint)$/}).first().waitFor({timeout: T});
    await sleep(1200);
}

/** The 15th of the month after today (YYYY-MM-DD, UTC): a first publication date in a later month. */
function laterMonthDate() {
    const d = new Date();
    const y = d.getUTCMonth() === 11 ? d.getUTCFullYear() + 1 : d.getUTCFullYear();
    const m = (d.getUTCMonth() + 1) % 12 + 1;
    return `${y}-${String(m).padStart(2, '0')}-15`;
}

/**
 * A journal, main: Publication > "Publication Settings", "Publication Date" typed (and, when the
 * page asks, "Assign To Current/Back Issue" with the issue), "Save". Returns what the box held and stored.
 */
async function setPublicationDate(page, app, issueName, date) {
    const nav = page.getByRole('dialog').getByRole('navigation');
    const link = nav.getByRole('link', {name: 'Publication Settings', exact: true}).last();
    if (!(await link.isVisible().catch(() => false))) {
        await nav.getByRole('link', {name: /^(Publication|Preprint)$/}).first().click();
        await sleep(600);
    }
    await link.click();
    await idle(page).catch(() => {});
    const box = page.locator('input[name="datePublished"]').last();
    await box.waitFor({state: 'visible', timeout: T});
    await sleep(800);
    const form = page.locator('form').filter({has: box}).last();
    const label = flat(await form.locator(`label[for="${await box.getAttribute('id')}"]`).first().innerText().catch(() => null), 80);
    const out = {label, before: await box.inputValue()};
    const assign = form.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true});
    if ((await assign.isVisible().catch(() => false)) && !(await assign.isChecked().catch(() => false))) {
        await assign.check();
        await sleep(600);
    }
    // The issue list (a press and a server have none): the issue chosen by its name.
    const select = form.locator('select[name="issueId"]');
    if (await select.isVisible().catch(() => false)) {
        await select.selectOption({label: issueName});
        await sleep(400);
        out.issue = {name: issueName, value: await select.inputValue().catch(() => null),
            options: await select.locator('option').evaluateAll((os) => os.map((o) => `${o.value}=${o.textContent.trim()}`)).catch(() => null)};
    }
    await box.fill(date);
    const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    const body = await r.json().catch(() => ({}));
    await idle(page).catch(() => {});
    await sleep(800);
    await snap(page, 'a18-date-saved');
    return {...out, typed: date, save: r.status(), stored: body.datePublished, error: r.ok() ? undefined : flat(JSON.stringify(body), 300)};
}

/** Administration > "Delete Data Caches", as the site administrator. */
async function deleteDataCaches(page, app) {
    await page.goto(app.url('/index.php/index/admin'));
    await idle(page).catch(() => {});
    const button = page.getByRole('button', {name: 'Delete Data Caches', exact: true});
    await button.waitFor({state: 'visible', timeout: T});
    const answered = page.waitForResponse((r) => /clearDataCache/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await button.click();
    const r = await answered;
    await idle(page).catch(() => {});
    return {status: r.status(), landed: rel(page.url())};
}

/**
 * The header's "Publish" ("Post"), then each window that follows until the publish call
 * answers: the version details (Version of Record; on a journal the issue), "Confirm", then
 * the question's "Publish" ("Post").
 */
async function publish(page, app, issueName, label) {
    const unpublishWord = app.name === 'ops' ? 'Unpost' : 'Unpublish';
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 90_000});
    let done = false;
    published.then(() => { done = true; }, () => { done = true; });
    // The header's publish control shows on the version's pages, not on a stage's: Publication
    // (OPS "Preprint") > "Title & Abstract" first.
    const nav = page.getByRole('dialog').getByRole('navigation');
    const pages = nav.getByRole('link', {name: 'Title & Abstract', exact: true}).last();
    if (!(await pages.isVisible().catch(() => false))) {
        await nav.getByRole('link', {name: /^(Publication|Preprint)$/}).first().click();
        await sleep(600);
    }
    await pages.click();
    await idle(page).catch(() => {});
    await sleep(800);
    const word = /^(Publish|Post|Schedule For Publication)$/;
    const header = app.line === 'stable-3_5_0'
        ? page.getByRole('dialog').getByRole('button', {name: word}).first()
        : controls(page).getByRole('button', {name: word}).first();
    await header.waitFor({state: 'visible', timeout: T});
    const out = {button: flat(await header.innerText(), 60), windows: []};
    await header.click();
    for (let i = 0; i < 6 && !done; i++) {
        const dlg = page.getByRole('dialog').last();
        const btn = dlg.getByRole('button', {name: /^(Confirm|Publish|Post|Schedule For Publication|Save)$/}).last();
        const shown = await btn.waitFor({state: 'visible', timeout: 15_000}).then(() => true).catch(() => false);
        if (done) break;
        if (!shown) continue;
        await sleep(1200);
        // 3.5, a journal: "Select an issue to schedule for publication", the issue chosen, "Save".
        const issueBox = dlg.locator('select[name="issueId"]');
        if (await issueBox.isVisible().catch(() => false)) {
            const value = await issueBox.locator('option').filter({hasText: issueName}).first().getAttribute('value');
            await issueBox.selectOption(value || '');
            await sleep(300);
        }
        const stage = dlg.locator('select[name="versionStage"]');
        if (await stage.isVisible().catch(() => false)) {
            await stage.selectOption('VoR').catch(() => {});
            const minor = dlg.locator('select[name="versionIsMinor"]');
            if (await minor.isVisible().catch(() => false)) await minor.selectOption('false').catch(() => {});
            const assign = dlg.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true});
            if ((await assign.isVisible().catch(() => false)) && !(await assign.isChecked().catch(() => false))) {
                await assign.check();
                const select = dlg.locator('select[name="issueId"]');
                await expect(select).toBeVisible({timeout: T});
                const value = await select.locator('option').filter({hasText: issueName}).first().getAttribute('value');
                await select.selectOption(value || '');
            }
            await sleep(400);
        }
        out.windows.push(flat(await dlg.innerText().catch(() => null), 400));
        await shot(page, `${label}-publish-${i}`).catch(() => {});
        await btn.click();
        await sleep(1500);
    }
    const r = await published;
    out.publish = r.status();
    await controls(page).getByRole('button', {name: new RegExp(`^(${unpublishWord}|Unschedule)$`)}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(800);
    return out;
}

/**
 * Settings › Website › Appearance › Theme: "Usage statistics display options" set to "Use bar type of
 * the chart for usage statistics display.", Save. Returns the field before and after, and the save's answer.
 */
async function setBarChart(page, app) {
    const out = {};
    const panel = () => page.locator('[role="tabpanel"]#theme').first();
    const field = () => panel().locator('.pkpFormField').filter({hasText: /Usage statistics display options/}).first();
    const readField = () => field().evaluate((f) => [...f.querySelectorAll('input[type=radio]')]
        .map((i) => ({value: i.value, checked: i.checked}))).catch((e) => ({err: flat(e.message, 200)}));
    await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/website`));
    await idle(page);
    for (const id of ['appearance', 'theme']) {
        const b = page.locator(`#${id}-button`).first();
        await b.waitFor({timeout: T});
        if ((await b.getAttribute('aria-selected')) !== 'true') { await b.click(); await idle(page); }
    }
    await panel().getByRole('radio').first().waitFor({timeout: T});
    await sleep(400);
    out.before = await readField();
    await panel().getByRole('radio', {name: /^Use bar type/}).check();
    const w = page.waitForResponse((r) => /^(PUT|POST)$/.test(r.request().method()) && /\/api\/v1\//.test(r.url()), {timeout: T}).catch(() => null);
    await panel().getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await w;
    out.save = r ? {url: rel(r.url()).slice(0, 160), status: r.status()} : null;
    await idle(page);
    await sleep(800);
    record('theme-saved', await screen(page));
    out.after = await readField();
    return out;
}

/** The item page's "Downloads" chart as the page holds it: heading, the figures handed to it, and what it drew. */
async function readChart(page, itemId) {
    return page.evaluate((id) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const canvas = document.querySelector('canvas.usageStatsGraph');
        const section = canvas ? canvas.closest('section, div.item') : null;
        const S = typeof pkpUsageStats === 'undefined' ? null : pkpUsageStats;
        const data = S && S.data && S.data.Submission ? S.data.Submission[id] || null : null;
        let drawn = null;
        if (canvas && typeof Chart !== 'undefined' && Chart.getChart) {
            const c = Chart.getChart(canvas);
            if (c) drawn = {type: c.config.type, labels: c.data.labels, datasets: c.data.datasets.map((d) => ({label: d.label, data: d.data}))};
        }
        const heading = section ? section.querySelector('h2, h3') : null;
        return {heading: t(heading), canvas: !!canvas, data, drawn, toggle: t(document.querySelector('.usageStatsToggle'))};
    }, itemId).catch((e) => ({err: flat(e.message, 200)}));
}

/** The item page's date line ("Published", OPS "Posted"), as the page shows it. */
async function readDateLine(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const el = document.querySelector('.item.published, .item.date_published, .item.date, .sub_item.date_published, .published');
        return t(el);
    }).catch(() => null);
}

/** Signed out, as a visitor: the item's page, its date line and its "Downloads" chart. */
async function chartVisit(page, app, itemId, itemPath, name) {
    const res = await page.goto(app.url(`/index.php/${app.contextPath}/${itemPath}`));
    await idle(page).catch(() => {});
    await sleep(1500);
    await page.locator('canvas.usageStatsGraph').scrollIntoViewIfNeeded().catch(() => {});
    await sleep(400);
    await snap(page, name);
    const chart = await readChart(page, itemId);
    return {status: res ? res.status() : null, date: await readDateLine(page), ...chart};
}

module.exports = {T, sleep, flat, rel, ITEMS, PUBLISHED, ISSUE, dateIn, timeZone, snap, openWorkflow, publish,
    laterMonthDate, setPublicationDate, deleteDataCaches,
    setBarChart, readChart, readDateLine, chartVisit};
