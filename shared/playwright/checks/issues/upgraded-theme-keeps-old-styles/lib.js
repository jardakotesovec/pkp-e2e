// Helpers for the U62 A16 walk (issue report docs/issues/U62-A16-upgraded-theme-keeps-old-styles.md).
// Requiring this file runs nothing.
//
// The packages: `ir1201a` ("ir1201a Theme"), a theme built on "Default Theme" that adds one LESS style of
// its own (`styles/ir1201a.less`, registered as `ir1201astyle`), which paints a 9px bar across the top of
// every public page, red in 1.0.0.0 and green in 1.0.1.0, and carries a selector naming its version
// (`.ir1201a-v1-0-0-0`), so both the page and the served stylesheet say which version's styles are in force.
// The theme builder is copied from shared/playwright/checks/U62/I30B/theme.js; `freshNotices`, `rowFacts`,
// `openWebsitePlugins`, `sendPackage` and `snap` from the U62 A14 walk's lib.js
// (plugin-upgrade-runs-replaced-install-step). A walk writes the app checkout's own
// plugins/themes/ir1201a, served by every fleet of the slot: the caller calls `cleanup()` at its end.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, screen, shot, record, sql} = require('../../../probe');

const PRODUCT = 'ir1201a';
const CLASS = 'Ir1201aThemePlugin';
const ROW = CLASS.toLowerCase(); // the plugin's id, the row's id and its plugin_settings name
const STYLE = `${PRODUCT}style`;
const DISPLAY = 'ir1201a Theme';
const COLOURS = {'1.0.0.0': '#c00000', '1.0.1.0': '#008000'};
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const rgb = (hex) => `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
/** The version whose colour a computed colour is (null when neither). */
const versionOfColour = (c) => (Object.entries(COLOURS).find(([, h]) => rgb(h) === c) || [null])[0];
/** The marker selector a version's stylesheet carries (`ir1201a-v1-0-1-0`). */
const versionMarker = (version) => `${PRODUCT}-v${version.replace(/\./g, '-')}`;

/** The package's files for one version (also what the report's Steps print). */
function themeFiles(version) {
    return {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${PRODUCT}</application>
	<type>plugins.themes</type>
	<release>${version}</release>
	<date>2026-12-01</date>
	<lazy-load>1</lazy-load>
	<class>${CLASS}</class>
</version>
`,
        'index.php': `<?php
require_once __DIR__ . '/${CLASS}.php';
return new \\APP\\plugins\\themes\\${PRODUCT}\\${CLASS}();
`,
        [`${CLASS}.php`]: `<?php
namespace APP\\plugins\\themes\\${PRODUCT};

use PKP\\plugins\\ThemePlugin;

class ${CLASS} extends ThemePlugin
{
    public function init()
    {
        $this->setParent('defaultthemeplugin');
        $this->addStyle('${STYLE}', 'styles/${PRODUCT}.less');
    }

    public function getDisplayName()
    {
        return '${DISPLAY}';
    }

    public function getDescription()
    {
        return '${DISPLAY}, version ${version}.';
    }
}
`,
        [`styles/${PRODUCT}.less`]: `// ${DISPLAY} ${version}
@ir1201aColour: ${COLOURS[version]};
body { border-top: 9px solid @ir1201aColour; }
.${versionMarker(version)} { color: @ir1201aColour; }
`,
    };
}

/** {v100, v101}: the two packages built into `<outDir>/pkg` (absolute paths). */
function buildPackages(outDir) {
    const dir = path.join(outDir, 'pkg');
    fs.mkdirSync(dir, {recursive: true});
    const out = {};
    for (const version of Object.keys(COLOURS)) {
        const src = path.join(dir, `src-${version}`);
        fs.rmSync(src, {recursive: true, force: true});
        for (const [r, body] of Object.entries(themeFiles(version))) {
            const f = path.join(src, PRODUCT, r);
            fs.mkdirSync(path.dirname(f), {recursive: true});
            fs.writeFileSync(f, body);
        }
        const file = path.join(dir, `${PRODUCT}-${version}.tar.gz`);
        execFileSync('tar', ['--format', 'ustar', '-czf', file, '-C', src, PRODUCT], {env: {...process.env, COPYFILE_DISABLE: '1'}});
        out[`v${version.replace(/\./g, '').slice(0, 3)}`] = file;
    }
    return out;
}

const themeDir = (app) => path.join(path.resolve(app.root), 'plugins', 'themes', PRODUCT);
function folderRelease(app) {
    const f = path.join(themeDir(app), 'version.xml');
    if (!fs.existsSync(f)) return null;
    const m = fs.readFileSync(f, 'utf8').match(/<release>([^<]+)<\/release>/);
    return m ? m[1] : '?';
}

/** The compiled-stylesheet cache files of the theme's style in the app's cache/: name, mtime, version markers. */
function cacheFiles(app) {
    const dir = path.join(path.resolve(app.root), 'cache');
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => f.includes(`-${STYLE}-`) && f.endsWith('.css')).map((f) => {
        const p = path.join(dir, f);
        const body = fs.readFileSync(p, 'utf8');
        return {file: f, mtime: fs.statSync(p).mtime.toISOString(), markers: body.match(new RegExp(`${PRODUCT}-v[0-9-]+`, 'g')) || []};
    });
}

const pluginVersions = (app) => sql(app, `SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${PRODUCT}' ORDER BY date_installed, major, minor, revision, build`).split('\n').filter(Boolean);
function themeSetting(app) {
    const c = app.contextTables;
    return sql(app, `SELECT s.setting_value FROM ${c.settings} s JOIN ${c.table} t ON t.${c.id}=s.${c.id} WHERE t.path='${app.contextPath}' AND s.setting_name='themePluginPath'`);
}
/** What the server holds: the folder's release, the version rows, the context's theme, the cache files. */
const state = (app) => ({folder: folderRelease(app), versions: pluginVersions(app), themePluginPath: themeSetting(app), cache: cacheFiles(app)});
const gitPlugins = (app) => execFileSync('git', ['-C', path.resolve(app.root), 'status', '--short', '--', 'plugins'], {encoding: 'utf8'}).trim();

/** Put the checkout and the database back (not a step). */
function cleanup(app) {
    const removed = [];
    if (fs.existsSync(themeDir(app))) { fs.rmSync(themeDir(app), {recursive: true, force: true}); removed.push(`plugins/themes/${PRODUCT}`); }
    for (const c of cacheFiles(app)) { fs.rmSync(path.join(path.resolve(app.root), 'cache', c.file), {force: true}); removed.push(`cache/${c.file}`); }
    sql(app, `DELETE FROM versions WHERE product='${PRODUCT}'`);
    sql(app, `DELETE FROM plugin_settings WHERE plugin_name='${ROW}'`);
    return {removed, gitPlugins: gitPlugins(app)};
}

async function rowFacts(list) {
    const row = list.row(ROW);
    if (!(await row.count())) return {present: false};
    return {
        present: true,
        name: flat(await list.rowName(ROW).innerText().catch(() => null), 80),
        ticked: await list.box(ROW).isChecked().catch(() => null),
        text: flat(await row.innerText().catch(() => null), 200),
    };
}

/** Settings › Website › "Plugins" of a context; required inside forEachApp's function. */
async function openWebsitePlugins(page, contextPath) {
    const {WebsitePluginsPage} = require('../../../pages/PluginsPages.js');
    const w = new WebsitePluginsPage(page, contextPath);
    await w.goto();
    return w;
}

async function freshNotices(page, ms = 10_000) {
    const sel = '.app__notifications .pkpNotification:not([data-seen])';
    const end = Date.now() + ms;
    while (Date.now() < end && !(await page.locator(sel).count())) await sleep(150);
    await sleep(300);
    return page.locator(sel).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').replace(/\s*×?\s*Close\s*$/, '').trim())).catch(() => []);
}

/**
 * "Upload A New Plugin" (`via` 'upload') or the theme row's "Upgrade" (`via` 'upgrade') with `file`, "Save":
 * the save's status and answer, the notices, the row after. Never throws.
 */
async function sendPackage(page, list, via, file) {
    const P = require('../../../pages/PluginsPages.js');
    const o = {via, file: path.basename(file)};
    try {
        await P.markNotices(page);
        const win = via === 'upload' ? await list.openUpload() : await list.openUpgrade(ROW);
        o.windowText = flat(await win.formText().catch(() => null), 300);
        await win.chooseFile(file);
        const resp = await win.save();
        o.status = resp.status();
        o.answer = flat(await resp.text().catch(() => null), 300);
        await win.dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
        o.windowOpen = (await win.dialog.count()) > 0;
        await P.pastModalCloseWindow(page);
    } catch (e) {
        o.error = flat(e.message, 300);
    }
    o.notices = await freshNotices(page);
    await idle(page).catch(() => {});
    await sleep(500);
    o.rowAfter = await rowFacts(list);
    return o;
}

/** Tick the theme row's box: the notices and the row after. Never throws. */
async function tickRow(page, list) {
    const P = require('../../../pages/PluginsPages.js');
    const o = {};
    try {
        await P.markNotices(page);
        o.status = (await list.tick(ROW)).status();
    } catch (e) {
        o.error = flat(e.message, 300);
    }
    o.notices = await freshNotices(page, 5000);
    o.rowAfter = await rowFacts(list);
    return o;
}

/**
 * Settings › Website › "Appearance" › "Theme": the "Theme" select read, `choose` picked by its label when
 * given, then "Save". Returns the select before and after, whether "Saved" showed, the theme request.
 */
async function saveTheme(page, app, choose) {
    const o = {};
    const r = await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/website`)).catch(() => null);
    o.status = r && r.status();
    await idle(page).catch(() => {});
    await page.locator('#appearance-button').first().click().catch(() => {});
    await idle(page).catch(() => {});
    await page.locator('#theme-button').first().click().catch(() => {});
    await idle(page).catch(() => {});
    await sleep(600);
    const panel = page.locator('[role="tabpanel"]#theme').first();
    const sel = panel.locator('select').first();
    const readSel = () => sel.evaluate((s) => ({value: s.value, selected: s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : null})).catch((e) => ({error: flat(e.message, 120)}));
    o.before = await readSel();
    if (choose) {
        o.choose = await sel.selectOption({label: choose}).then(() => 'ok').catch((e) => `select failed: ${flat(e.message, 150)}`);
        await idle(page).catch(() => {});
        await sleep(500);
    }
    const traffic = [];
    const onResp = (x) => {
        if (/\/theme(\?|$)/.test(x.url()) && x.request().method() !== 'GET') traffic.push(`${x.request().headers()['x-http-method-override'] || x.request().method()} ${rel(x.url())} ${x.status()}`);
    };
    page.on('response', onResp);
    try {
        await panel.getByRole('button', {name: 'Save', exact: true}).first().click();
        o.saved = await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 15_000}).then(() => true).catch(() => false);
    } catch (e) {
        o.error = flat(e.message, 300);
    }
    await idle(page).catch(() => {});
    await sleep(800);
    page.off('response', onResp);
    o.traffic = traffic;
    o.after = await readSel();
    return o;
}

/**
 * What a reader gets: each page in a new browser, signed out. Per page: the status, the colour of the bar
 * (and the version it is), the theme's stylesheet link; for the first page also the served stylesheet
 * (status, Last-Modified, version markers).
 * @param {Function} launch the kit's launch
 * @param {Array<[string, string]>} pages [label, path under /index.php/<context>]
 */
async function readerRead(launch, app, pages, label) {
    const b = await launch(app);
    const o = {};
    try {
        let first = true;
        for (const [k, u] of pages) {
            let st = null;
            try { const r = await b.page.goto(app.url(`/index.php/${app.contextPath}${u}`)); st = r && r.status(); } catch (e) { st = flat(e.message, 100); }
            await idle(b.page).catch(() => {});
            const r = await b.page.evaluate((style) => {
                const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href);
                return {
                    ownSheet: links.find((h) => h.includes(`name=${style}`)) || null,
                    sheets: links.length,
                    bar: getComputedStyle(document.body).borderTopColor,
                    barWidth: getComputedStyle(document.body).borderTopWidth,
                    title: document.title,
                };
            }, STYLE).catch((e) => ({error: flat(e.message, 200)}));
            r.status = st;
            r.paints = versionOfColour(r.bar);
            if (first && r.ownSheet) {
                const res = await b.page.request.get(r.ownSheet).catch(() => null);
                const body = res ? await res.text().catch(() => '') : '';
                r.served = res ? {status: res.status(), lastModified: res.headers()['last-modified'] || null, markers: body.match(new RegExp(`${PRODUCT}-v[0-9-]+`, 'g')) || [], bytes: body.length} : 'request failed';
                first = false;
            }
            r.ownSheet = rel(r.ownSheet);
            o[k] = r;
            if (k === 'home') await snap(b.page, `a16-${label}-home`);
        }
    } finally {
        await b.close().catch(() => {});
    }
    o.summary = Object.entries(o).map(([k, r]) => `${k} ${r.status} ${r.paints || r.bar}${r.served ? ' served=' + r.served.markers.join(',') : ''}`).join('; ');
    return o;
}

async function snap(page, name) {
    record(name, await screen(page));
    await shot(page, name).catch(() => {});
}

module.exports = {PRODUCT, CLASS, ROW, STYLE, DISPLAY, COLOURS, sleep, flat, rel, versionOfColour, versionMarker, themeFiles, buildPackages, folderRelease, cacheFiles, pluginVersions, themeSetting, state, gitPlugins, cleanup, rowFacts, openWebsitePlugins, freshNotices, sendPackage, tickRow, saveTheme, readerRead, snap};
