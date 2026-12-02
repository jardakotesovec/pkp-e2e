// Helpers of walk.js (issue report docs/issues/U64-A20-csv-backslash-quote-splits-cell.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses, except
// `nextDay()`, which stands in for the night the Steps wait out (see its comment), and
// `readCsv()`, which reads a downloaded file with Python's `csv` module (RFC 4180).
// Copied so this folder stands alone:
//   filesDir, runJobs, nextDay: ../word-downloads-missing-from-article-statistics/lib.js;
//   workflowFrame: ../older-version-tab-current-title/lib.js;
//   unpublish: ../oai-own-address-loses-deleted-records/lib.js;
//   publish: ../affiliations-print-out-of-order/lib.js;
//   retitle: ../articles-report-title-html-codes/lib.js retypeTitle, without the italics.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, drainJobs, sql, screen, record} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));

/** An ordinary desktop browser's name, so neither line's list of robots drops the reader's visit. */
const READER_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

/** Each app's words and dataset items for the Steps. */
const WORDS = {
    ojs: {
        item: 17, itemPath: 'article/view/17', fileLinks: 'a.obj_galley_link', statsPage: 'Articles', downloadItems: 'Download Articles',
        contextPage: 'Journal', downloadContext: 'Download Journal', unpublish: 'Unpublish', person: 'phudson', given: 'Paul',
        reports: ['Review Report'],
    },
    omp: {
        item: 14, itemPath: 'catalog/book/14', fileLinks: 'a.cmp_download_link', statsPage: 'Monographs', downloadItems: 'Download Monographs',
        contextPage: 'Press', downloadContext: 'Download Press', unpublish: 'Unpublish', person: 'phudson', given: 'Paul',
        reports: ['Review Report', 'Monograph Report'],
    },
    ops: {
        item: 2, itemPath: 'preprint/view/2', fileLinks: 'a.obj_galley_link', statsPage: 'Preprints', downloadItems: 'Download Preprints',
        contextPage: 'Server', downloadContext: 'Download Server', unpublish: 'Unpost', person: 'dbuskins', given: 'David',
        reports: [],
    },
};

const attempt = async (fn) => {
    try {
        return await fn();
    } catch (e) {
        return {error: flat(e.message, 400)};
    }
};

// ---------------------------------------------------------------------------
// The workflow: unpublish, retitle, publish.

function workflowFrame(page, app) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    return new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
}

const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

/** The submission's workflow, by the dashboard address its list opens. */
async function openWorkflow(page, app, sid) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${sid}`));
    await idle(page).catch(() => {});
    await controls(page).waitFor({timeout: T});
    await sleep(1500);
}

/** "Unpublish" ("Unpost"), confirmed. Returns the request's status and the question asked. */
async function unpublish(page, app) {
    const word = WORDS[app.name].unpublish;
    const button = page.getByRole('dialog').getByRole('button', {name: word, exact: true}).first();
    await button.waitFor({timeout: T});
    await button.click();
    const win = page.getByRole('dialog').filter({hasText: /Are you sure/}).last();
    await win.waitFor({timeout: T});
    const question = flat(await win.innerText(), 300);
    const w = page.waitForResponse((x) => /\/unpublish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await win.getByRole('button', {name: word, exact: true}).click();
    const r = await w;
    await controls(page).getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(1000);
    return {status: r ? r.status() : null, question};
}

/**
 * Publication › "Title & Abstract": the "Title" box's text replaced by `text`, typed from the
 * keyboard, then "Save". Returns the box's text before and after, the save's status and the
 * title the answer says was stored.
 */
async function retitle(page, app, text) {
    const frame = workflowFrame(page, app);
    const entry = app.line === 'stable-3_5_0' ? frame.menuLink('Title & Abstract').last() : await frame.revealPublicationEntry('Title & Abstract');
    await entry.click();
    await idle(page);
    const id = 'titleAbstract-title-control-en';
    await page.waitForFunction((x) => !!window.tinymce?.get(x)?.initialized, id, {timeout: T});
    const read = () => page.evaluate((x) => window.tinymce.get(x).getContent(), id);
    const before = await read();
    await page.evaluate((x) => window.tinymce.get(x).focus(), id);
    await page.keyboard.press('Control+A');
    await page.keyboard.type(text, {delay: 60});
    await sleep(800);
    const after = await read();
    const saved = page
        .waitForResponse((r) => /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T})
        .catch(() => null);
    await page.locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    await page.locator('.pkpFormPage__status', {hasText: 'Saved'}).waitFor({state: 'visible', timeout: T}).catch(() => {});
    await idle(page);
    const body = r ? await r.json().catch(() => null) : null;
    return {before, after, save: r ? r.status() : null, stored: body && body.title ? body.title.en : null};
}

/** "Publish" ("Post", "Schedule For Publication") through its panel and confirmation. */
async function publish(page) {
    const out = {};
    const button = controls(page).getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first();
    await button.waitFor({state: 'visible', timeout: T});
    out.button = flat(await button.innerText(), 60);
    await button.click();
    const pnl = page.locator('[data-cy="active-modal"], [role=dialog]').filter({hasText: 'Review Publishing Details'}).last();
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to/}).last();
    out.opened = await Promise.race([
        pnl.getByRole('button', {name: 'Confirm', exact: true}).waitFor({state: 'visible', timeout: 15_000}).then(() => 'panel'),
        confirm.waitFor({state: 'visible', timeout: 15_000}).then(() => 'confirm'),
    ]).catch(() => null);
    await idle(page).catch(() => {});
    await sleep(2500);
    if (out.opened === 'panel') {
        out.panel = flat(await pnl.innerText().catch(() => null), 600);
        await pnl.getByRole('button', {name: 'Confirm', exact: true}).click();
        await confirm.waitFor({state: 'visible', timeout: T});
        await idle(page).catch(() => {});
        await sleep(800);
    }
    out.confirmText = flat(await confirm.innerText().catch(() => null), 300);
    const w = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await confirm.getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).last().click();
    const r = await w;
    out.status = r ? r.status() : null;
    await controls(page).getByRole('button', {name: /^(Unpublish|Unpost|Unschedule)$/}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    out.after = flat(await controls(page).innerText().catch(() => null), 200);
    return out;
}

// ---------------------------------------------------------------------------
// Settings and the profile.

/** Settings › Journal (Press, Server) › "Masthead": the English name box set to `name`, "Save". */
async function renameContext(page, app, name) {
    const {SettingsPages} = require('../../../pages/ContextIdentityPages.js');
    const settings = new SettingsPages(page, app.contextPath);
    const form = await settings.openJournalTab('Masthead');
    const box = form.control('masthead-name-control-en');
    const before = await box.inputValue();
    await box.fill(name);
    const r = await form.pressSave();
    await sleep(1000);
    return {before, save: r.status(), after: await box.inputValue()};
}

/** "Edit Profile" › "Identity": the English "Given Name" set to `given`, "Save". */
async function renameSelf(page, app, given) {
    const {ProfilePage} = require('../../../pages/ProfilePage.js');
    const profile = new ProfilePage(page, app.contextPath);
    await profile.goto('identity');
    const box = profile.givenName('en');
    const before = await box.inputValue();
    await box.fill(given);
    await profile.save();
    await sleep(800);
    await profile.goto('identity');
    return {before, after: await profile.givenName('en').inputValue()};
}

// ---------------------------------------------------------------------------
// The reader's visits.

/**
 * Signed out, in a fresh browser window that names itself as an ordinary desktop browser: the
 * context's home page, then the item's page and its first file link pressed. Returns the pages
 * opened and the file answers seen.
 */
async function readerVisits(page, app) {
    const w = WORDS[app.name];
    const context = await page.context().browser().newContext({userAgent: READER_UA});
    const reader = await context.newPage();
    const out = {files: []};
    reader.on('response', (r) => {
        if (!/\/(article|preprint|catalog)\/(view|download)\/.+\/.+/.test(r.url())) return;
        out.files.push({url: rel(r.url()).slice(0, 160), status: r.status(), type: flat(r.headers()['content-type'], 60)});
    });
    try {
        const home = await reader.goto(app.url(`/index.php/${app.contextPath}`));
        await idle(reader).catch(() => {});
        out.home = {status: home ? home.status() : null, title: await reader.title().catch(() => null)};
        const item = await reader.goto(app.url(`/index.php/${app.contextPath}/${w.itemPath}`));
        await idle(reader).catch(() => {});
        out.item = {status: item ? item.status() : null, title: await reader.title().catch(() => null)};
        record('reader-item-page', await screen(reader));
        const link = reader.locator(w.fileLinks).first();
        out.link = (await link.count()) ? flat(await link.innerText(), 80) : null;
        if (out.link) {
            const dl = reader.waitForEvent('download', {timeout: 12_000}).catch(() => null);
            await link.click();
            const d = await dl;
            out.download = d ? d.suggestedFilename() : null;
            await idle(reader).catch(() => {});
            await sleep(d ? 1500 : 4000);
            out.after = {url: rel(reader.url()), title: await reader.title().catch(() => null)};
        }
    } finally {
        await context.close();
    }
    return out;
}

// ---------------------------------------------------------------------------
// The night: the day's log handed to the app's own daily task.

function filesDir(app) {
    const repo = path.join(__dirname, '../../../../..');
    const config = path.isAbsolute(app.configFile) ? app.configFile : path.join(repo, app.configFile);
    const m = fs.readFileSync(config, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+)"?\s*$/m);
    return m ? m[1].trim() : null;
}

/**
 * Run the fleet's queued jobs to the end. main: the kit's `drainJobs()`. A stable line: the
 * app's `jobs.php run` until the `jobs` table is empty (3.5's `jobs.php work` never ends).
 */
async function runJobs(app, config) {
    if (app.line === 'main') return drainJobs(app).then((r) => ({passes: r.passes, counts: r.counts}));
    let runs = 0;
    for (; runs < 60 && Number(sql(app, 'select count(*) from jobs')) > 0; runs++) {
        execFileSync('php', ['lib/pkp/tools/jobs.php', 'run'], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: config}, encoding: 'utf8', timeout: 120_000});
    }
    return {runs, left: sql(app, 'select count(*) from jobs'), failed: sql(app, 'select count(*) from failed_jobs')};
}

/**
 * The night between the visits and the Statistics pages. The daily "Usage statistics file loader
 * task" (`APP\tasks\UsageStatsLoader`) turns a day's log into figures the day after, and the
 * Statistics pages end their ranges at yesterday. A walk cannot wait, so this moves each waiting
 * log one day back (each line's `time` and the file's name, which the compile jobs key a day's
 * figures by), hands it to the loader's stage folder, and runs the app's own task and job queue:
 *   php lib/pkp/tools/scheduler.php test --name=APP\tasks\UsageStatsLoader
 *   php lib/pkp/tools/jobs.php work --stop-when-empty   (3.5: `jobs.php run` until the queue is empty)
 */
async function nextDay(app) {
    const dir = path.join(filesDir(app), 'usageStats');
    const logs = path.join(dir, 'usageEventLogs');
    const stage = path.join(dir, 'stage');
    fs.mkdirSync(stage, {recursive: true});
    const back = (t) => new Date(new Date(`${t.replace(' ', 'T')}Z`).getTime() - 86_400_000).toISOString().slice(0, 19).replace('T', ' ');
    const out = {files: [], lines: 0};
    for (const f of fs.existsSync(logs) ? fs.readdirSync(logs).filter((n) => n.endsWith('.log')) : []) {
        const lines = fs.readFileSync(path.join(logs, f), 'utf8').split('\n').filter(Boolean);
        const moved = lines.map((l) => l.replace(/"time":"(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)"/, (_, t) => `"time":"${back(t)}"`));
        const m = /^usage_events_(\d{4})(\d\d)(\d\d)\.log$/.exec(f);
        const name = m ? `usage_events_${back(`${m[1]}-${m[2]}-${m[3]} 12:00:00`).slice(0, 10).replace(/-/g, '')}.log` : f;
        fs.writeFileSync(path.join(stage, name), moved.join('\n') + '\n');
        fs.unlinkSync(path.join(logs, f));
        out.files.push(`${f} -> ${name}`);
        out.lines += lines.length;
    }
    const repo = path.join(__dirname, '../../../../..');
    const config = path.isAbsolute(app.configFile) ? app.configFile : path.join(repo, app.configFile);
    try {
        out.loader = flat(execFileSync('php', ['lib/pkp/tools/scheduler.php', 'test', '--name=APP\\tasks\\UsageStatsLoader'], {
            cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: config}, encoding: 'utf8', timeout: 120_000,
        }), 200);
    } catch (e) {
        out.loaderError = flat(`${e.message} ${e.stdout || ''} ${e.stderr || ''}`, 500);
    }
    out.jobs = await runJobs(app, config).catch((e) => ({error: flat(e.message, 300)}));
    out.metricsSubmission = sql(app, 'select count(distinct submission_id), count(*), min(date), max(date), sum(metric) from metrics_submission');
    out.metricsContext = sql(app, 'select count(*), min(date), max(date), sum(metric) from metrics_context');
    return out;
}

// ---------------------------------------------------------------------------
// The files.

const PY = `
import csv, io, json, sys
text = sys.stdin.read()
if text.startswith('\\ufeff'):
    text = text[1:]
rows = list(csv.reader(io.StringIO(text)))
print(json.dumps(rows))
`;

/** A CSV text read as Python's `csv` module (RFC 4180, the default dialect) reads it. */
function pyRows(text) {
    return JSON.parse(execFileSync('python3', ['-I', '-c', PY], {input: text, encoding: 'utf8'}));
}

/**
 * A downloaded file as a spreadsheet reads it: the parameter lines the statistics window adds
 * (up to the first empty line, when `params`), the column-name line and its width, every line
 * whose width differs, and each line holding `mark` mapped onto the column names.
 */
function readCsv(file, mark, {params = false} = {}) {
    const raw = file.text.replace(/^\uFEFF/, '');
    const rows = pyRows(raw);
    let body = rows;
    if (params) {
        const gap = rows.findIndex((r) => r.length === 0);
        body = gap >= 0 ? rows.slice(gap + 1) : rows;
    }
    body = body.filter((r) => r.length);
    const columns = body[0] || [];
    const lines = body.slice(1);
    const rawLines = raw.split(/\r?\n/).filter((l) => mark && l.includes(mark));
    return {
        name: file.name,
        bom: file.bom !== undefined ? file.bom : file.text.charCodeAt(0) === 0xfeff,
        width: columns.length,
        lines: lines.length,
        wrongWidth: lines.filter((r) => r.length !== columns.length).map((r) => `${r.length} cells: ${flat(r.slice(0, 4).join(' | '), 160)}`),
        marked: lines.filter((r) => mark && r.some((c) => c.includes(mark))).map((r) => ({
            width: r.length,
            cells: r.map((c, i) => [columns[i] === undefined ? `(cell ${i + 1}, no column)` : columns[i], flat(c, 120)]).slice(0, 14),
        })),
        rawMarked: rawLines.map((l) => flat(l, 300)),
    };
}

module.exports = {
    T, sleep, flat, rel, READER_UA, WORDS, attempt, workflowFrame, openWorkflow, unpublish, retitle, publish,
    renameContext, renameSelf, readerVisits, filesDir, runJobs, nextDay, pyRows, readCsv,
};
