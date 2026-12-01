// Helpers for the U62 A17 walk (issue report docs/issues/U62-A17-command-line-plugin-installer-fatal-error.md).
// Requiring this file runs nothing. `openWebsitePlugins` is copied from the U62 A14 walk's lib.js
// (plugin-upgrade-runs-replaced-install-step).
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {idle, screen, shot, record, sql} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));

/** The plugins each mode runs the tool on, per app (folders under plugins/). */
const TARGETS = {
    steps: {ojs: ['metadata/dc11', 'generic/crossref'], omp: ['metadata/dc11'], ops: ['metadata/dc11', 'generic/crossref']},
    neighbour: {ojs: ['generic/webFeed', 'themes/default'], omp: ['generic/webFeed', 'themes/default'], ops: ['generic/webFeed', 'themes/default']},
};

/** What the plugin's version.xml and folder hold (read, not changed). `target` a folder under plugins/ or an absolute folder. */
function descriptor(app, target) {
    const dir = path.isAbsolute(target) ? target : path.join(path.resolve(REPO, app.root), 'plugins', target);
    const xml = fs.readFileSync(path.join(dir, 'version.xml'), 'utf8');
    return {
        product: (xml.match(/<application>([^<]*)</) || [])[1],
        release: (xml.match(/<release>([^<]*)</) || [])[1],
        classElement: (xml.match(/<class>([^<]*)</) || [null, null])[1],
        indexPhp: fs.existsSync(path.join(dir, 'index.php')),
    };
}

/** The plugin's `versions` rows (evidence only; the steps read the tool's output). */
function versionRows(app, product) {
    return sql(app, `SELECT major||'.'||minor||'.'||revision||'.'||build, current, COALESCE(product_class_name,''), date_installed FROM versions WHERE product='${product}' ORDER BY major, minor, revision, build`).split('\n').filter(Boolean);
}

/**
 * Step 2/3: `php lib/pkp/tools/installPluginVersion.php plugins/<target>/version.xml` in the app's
 * root folder, on this fleet's install (PKP_CONFIG_FILE: the fleet's config, which the team's
 * install reads from config.inc.php). Returns the exit status, the output and the rows around it.
 */
function runTool(app, target) {
    const root = path.resolve(REPO, app.root);
    const xmlPath = path.isAbsolute(target) ? path.join(target, 'version.xml') : `plugins/${target}/version.xml`;
    const o = {target: xmlPath, descriptor: descriptor(app, target)};
    o.versionsBefore = versionRows(app, o.descriptor.product);
    const r = spawnSync('php', ['lib/pkp/tools/installPluginVersion.php', xmlPath], {
        cwd: root,
        encoding: 'utf8',
        env: {...process.env, PKP_CONFIG_FILE: path.resolve(REPO, app.configFile)},
        timeout: 300_000,
    });
    o.exit = r.status;
    o.signal = r.signal;
    const lines = `${r.stdout || ''}\n${r.stderr || ''}`.split('\n').map((l) => l.replace(/\s+$/, '')).filter(Boolean);
    o.outputLines = lines.length;
    o.outputHead = lines.slice(0, 8).map((l) => flat(l, 400));
    o.fatal = lines.filter((l) => /Fatal error|Uncaught/.test(l)).map((l) => flat(l, 400)).slice(0, 3);
    o.versionsAfter = versionRows(app, o.descriptor.product);
    return o;
}

/**
 * The neighbour's plugin that cannot be loaded: a version.xml, outside the checkout, for a generic
 * plugin `ir1201b-missing` that has no folder (a name the registry refuses, with a hyphen). Returns
 * its folder. The tool records its version in the fleet's database, which the next reset drops.
 */
function missingPluginDescriptor(dir) {
    const d = path.join(dir, 'ir1201b-missing');
    fs.mkdirSync(d, {recursive: true});
    fs.writeFileSync(path.join(d, 'version.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<version>\n\t<application>ir1201b-missing</application>\n\t<type>plugins.generic</type>\n\t<release>1.0.0.0</release>\n\t<date>2026-12-01</date>\n</version>\n');
    return d;
}

/** Settings › Website › "Plugins" of a context; required inside forEachApp's function. */
async function openWebsitePlugins(page, contextPath) {
    const {WebsitePluginsPage} = require('../../../pages/PluginsPages.js');
    const w = new WebsitePluginsPage(page, contextPath);
    await w.goto();
    return w;
}

/** A plugin's row on the list, found by its name as shown; never throws. */
async function rowByName(list, name) {
    const row = list.grid.locator('tr.gridRow').filter({hasText: name});
    const n = await row.count().catch(() => 0);
    if (!n) return {name, present: false};
    return {name, present: true, rows: n, text: flat(await row.first().innerText().catch(() => null), 200), ticked: await row.first().locator('input[type=checkbox]').isChecked().catch(() => null)};
}

async function snap(page, name) {
    record(name, await screen(page));
    await shot(page, name).catch(() => {});
}

module.exports = {TARGETS, flat, missingPluginDescriptor, descriptor, versionRows, runTool, openWebsitePlugins, rowByName, snap, idle};
