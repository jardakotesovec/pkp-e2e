// U62 I30B: a minimal theme plugin package of our own (no third-party code), built at run time, in as many
// versions as a drive needs. The theme's parent is the app's "Default Theme"; it adds one LESS stylesheet of its
// own (`styles/u62i30b.less`, registered as `<product>style`), compiled by the app's `css` route and cached in the
// app's `cache/` folder. Each version paints a colour of its own on the page (`body` border-top, the page
// wrapper's outline) and carries a selector naming its version, so a reader's page and the served stylesheet both
// tell which version's styles are in force. Requiring this runs nothing.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');

/** A theme's names from its product name (lower-case letters and digits). */
function themeNames(product) {
    const className = `${product.charAt(0).toUpperCase()}${product.slice(1)}ThemePlugin`;
    return {product, className, id: className.toLowerCase(), style: `${product}style`};
}

/** The marker selector a version's stylesheet carries (`.u62i30b-v1-0-1-0`). */
const versionMarker = (version) => `u62i30b-v${version.replace(/\./g, '-')}`;

/**
 * Build one version of the package and return its path.
 * @param {string} outDir
 * @param {{product: string, version: string, colour: string, displayName: string}} spec colour as #rrggbb
 */
function buildTheme(outDir, {product, version, colour, displayName}) {
    const {className, style} = themeNames(product);
    const src = path.join(outDir, `src-${product}-${version}`);
    fs.rmSync(src, {recursive: true, force: true});
    const files = {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>plugins.themes</type>
	<release>${version}</release>
	<date>2026-11-30</date>
	<lazy-load>1</lazy-load>
	<class>${className}</class>
</version>
`,
        [`${className}.php`]: `<?php
namespace APP\\plugins\\themes\\${product};

use PKP\\plugins\\ThemePlugin;

class ${className} extends ThemePlugin
{
    public function init()
    {
        $this->setParent('defaultthemeplugin');
        $this->addStyle('${style}', 'styles/u62i30b.less');
    }

    public function getDisplayName()
    {
        return '${displayName}';
    }

    public function getDescription()
    {
        return 'U62 I30B scratch theme, version ${version}.';
    }
}
`,
        'index.php': `<?php
require_once __DIR__ . '/${className}.php';
return new \\APP\\plugins\\themes\\${product}\\${className}();
`,
        'styles/u62i30b.less': `// U62 I30B scratch theme ${version}
@u62colour: ${colour};
body { border-top: 9px solid @u62colour; }
.pkp_structure_page { outline: 5px dashed @u62colour; }
.${versionMarker(version)} { color: @u62colour; }
`,
    };
    for (const [rel, body] of Object.entries(files)) {
        const file = path.join(src, product, rel);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, body);
    }
    const out = path.join(outDir, `${product}-${version}.tar.gz`);
    execFileSync('tar', ['--format', 'ustar', '-czf', out, '-C', src, product], {env: {...process.env, COPYFILE_DISABLE: '1'}});
    return out;
}

/** The theme's folder under the app root if it is there (null otherwise). */
function themeFolder(appRoot, product) {
    const dir = path.join(appRoot, 'plugins', 'themes', product);
    return fs.existsSync(dir) ? dir : null;
}

/** The compiled-stylesheet cache files of the theme's style in the app's cache/ folder: name, mtime, the version markers inside. */
function cacheFiles(appRoot, product) {
    const {style} = themeNames(product);
    const dir = path.join(appRoot, 'cache');
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => f.includes(`-${style}-`) && f.endsWith('.css')).map((f) => {
        const p = path.join(dir, f);
        const body = fs.readFileSync(p, 'utf8');
        return {file: f, mtime: fs.statSync(p).mtime.toISOString(), markers: (body.match(/u62i30b-v[0-9-]+/g) || [])};
    });
}

/** Remove the theme's folder and its cache files if they are still there; returns what was removed. */
function removeTheme(appRoot, product) {
    const removed = [];
    const dir = themeFolder(appRoot, product);
    if (dir) { fs.rmSync(dir, {recursive: true, force: true}); removed.push(dir); }
    for (const c of cacheFiles(appRoot, product)) { fs.rmSync(path.join(appRoot, 'cache', c.file), {force: true}); removed.push(c.file); }
    return removed;
}

module.exports = {themeNames, versionMarker, buildTheme, themeFolder, cacheFiles, removeTheme};
