// PR review check — pkp/pkp-lib#12585 "[A11Y] OPS Reader View - Main title and TABS content clip at
// 400% and on 320px screens", through ojs#6080, omp#2580 and ops#1510 (branch a11y-issue-12585): the
// default theme's site name wraps instead of being cut off, and the homepage category list wraps.
// CSS only (the theme's LESS, compiled per request and cached in cache/*.css), so the session drives
// the app tips (base) and the tips with the PR's style diff applied to the working tree (head, the
// merge result), deleting cache/*.css between phases (OPS needs `git apply -3`: its tip already added
// head.less's final newline):
//
//   (cd checkouts/<app> && git diff $(git merge-base pr-<n> upstream/main) pr-<n> -- plugins/themes | git apply -3)
//   HDR_PHASE=base|head PROBE_FEATURE=pkp-lib-12585 PROBE_AGENT=hdr \
//     node bin/probe.js all shared/playwright/checks/sync/pkp-lib-12585/header.js
//
// Setup (SQL, idempotent): eight extra top-level categories with long titles (OJS, OPS), OJS's theme
// option "Journal content organization" set to issue TOC + category listing, the context's English name
// set per variant, a page header logo for the `logo` variant (lib/pkp's logo.png copied into the
// context's public dir). The name and logo are put back at the end.
// Variants: default (the fleet's name), long (a name of 95 characters), word (one 60-letter word), logo.
// Viewports: 320x640 (400% of 1280), 768x900, 1280x900. Per case: the page's horizontal overflow, the
// header's boxes (toggle, wrapper, site name, its link), whether the link is cut off (scrollWidth past
// the box), its text lines and the gap from the text to the header bar's top and bottom, the open mobile
// menu's top against the header's bottom, and the category list's rows, gaps and overflow. Facts go to
// result-<app>-<phase>.json, header crops to <variant>-<width>-<phase>-<app>.png.
// RTL (round 1, item 1): HDR_LOCALE=ar HDR_VARIANTS=default,long, after adding `ar` by SQL to
// `site.installed_locales`/`supported_locales` and the context's `supportedLocales`. HDR_PHASE=fix was
// the head with head.less's `.pkp_site_name { text-align: left }` made `start` (OJS).
// Run 2026-12-02: ojs 0ff61c9564 + #6080 9f4fe35062, omp 03a77bb10 + #2580 a430baf4a3,
// ops 01973ea325 + #1510 df46e93f16.
// Run 2026-12-04 (HDR_PHASE=merged, LTR and HDR_LOCALE=ar): the merges on `main`, ojs 7e5d178d9d,
// omp 78675be0af, ops b8ba38ceb1, each with the round-1 fix (`text-align: start`); item 1 settled.
const {forEachApp, launch, record, sql} = require('../../../probe');
const fs = require('fs');
const path = require('path');

const PHASE = process.env.HDR_PHASE || 'head';
const ONLY_VARIANTS = (process.env.HDR_VARIANTS || '').split(',').filter(Boolean);
// HDR_LOCALE=ar drives the right-to-left layout (the session adds `ar` to the site's and the context's locales).
const LOCALE = process.env.HDR_LOCALE || '';
const TAG = LOCALE ? `${PHASE}-${LOCALE}` : PHASE;
const VIEWPORTS = [[320, 640], [768, 900], [1280, 900]];
const NAMES = {
    long: 'Journal of Public Knowledge and Interdisciplinary Studies in Open Scholarly Communication',
    word: 'Wissenschaftskommunikationsforschungsgemeinschaftszeitschrift',
};
const CATEGORIES = [
    'History and Philosophy of Science', 'Library and Information Studies', 'Arts', 'Law',
    'Environmental Sciences and Sustainability', 'Medicine', 'Education', 'Mathematics and Statistics',
];
const PUBLIC = {ojs: 'journals', omp: 'presses', ops: 'contexts'};

function clearCaches(app) {
    const cache = path.join(app.root, 'cache');
    for (const e of fs.readdirSync(cache)) {
        if (/\.css$/.test(e) || /\.php$/.test(e) || /^fc-/.test(e)) fs.rmSync(path.join(cache, e), {force: true});
    }
    for (const dir of ['opcache', '_db', 't_compile']) {
        const d = path.join(cache, dir);
        if (fs.existsSync(d)) for (const e of fs.readdirSync(d)) if (!e.startsWith('.')) fs.rmSync(path.join(d, e), {recursive: true, force: true});
    }
}

function setup(app) {
    const t = app.contextTables;
    if (app.name !== 'omp') {
        CATEGORIES.forEach((title, i) => {
            const p = `hdr-${i}`;
            sql(app, `INSERT INTO categories (context_id, parent_id, path) SELECT 1, NULL, '${p}'
                WHERE NOT EXISTS (SELECT 1 FROM categories WHERE context_id=1 AND path='${p}')`);
            sql(app, `INSERT INTO category_settings (category_id, locale, setting_name, setting_value)
                SELECT category_id, 'en', 'title', '${title}' FROM categories c WHERE context_id=1 AND path='${p}'
                AND NOT EXISTS (SELECT 1 FROM category_settings s WHERE s.category_id=c.category_id AND setting_name='title')`);
        });
    }
    if (app.name === 'ojs') {
        sql(app, `DELETE FROM plugin_settings WHERE plugin_name='defaultthemeplugin' AND context_id=1 AND setting_name='journalContentOrganization'`);
        sql(app, `INSERT INTO plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type)
            VALUES ('defaultthemeplugin', 1, 'journalContentOrganization', '[1,3]', 'string')`);
    }
    const dir = path.join(app.root, 'public', PUBLIC[app.name], '1');
    fs.mkdirSync(dir, {recursive: true});
    fs.copyFileSync(path.join(app.root, 'templates/images/structure/logo.png'), path.join(dir, 'hdrLogo_en.png'));
    return sql(app, `SELECT setting_value FROM ${t.settings} WHERE ${t.id}=1 AND setting_name='name' AND locale='en'`);
}

function setVariant(app, variant, originalName) {
    const t = app.contextTables;
    const name = NAMES[variant] || originalName;
    sql(app, `UPDATE ${t.settings} SET setting_value='${name.replace(/'/g, "''")}' WHERE ${t.id}=1 AND setting_name='name' AND locale='en'`);
    sql(app, `DELETE FROM ${t.settings} WHERE ${t.id}=1 AND setting_name='pageHeaderLogoImage'`);
    if (variant === 'logo') {
        const logo = JSON.stringify({name: 'logo.png', uploadName: 'hdrLogo_en.png', width: 180, height: 90,
            dateUploaded: '2026-12-02 00:00:00', altText: 'Journal logo'});
        sql(app, `INSERT INTO ${t.settings} (${t.id}, locale, setting_name, setting_value) VALUES (1, 'en', 'pageHeaderLogoImage', '${logo}')`);
    }
    clearCaches(app);
}

async function measure(page) {
    return page.evaluate(() => {
        const r = (el) => {
            if (!el) return null;
            const b = el.getBoundingClientRect();
            return {x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height),
                r: Math.round(b.right), b: Math.round(b.bottom)};
        };
        const de = document.documentElement;
        const head = document.querySelector('.pkp_structure_head');
        const wrap = document.querySelector('.pkp_site_name_wrapper');
        const toggle = document.querySelector('.pkp_site_nav_toggle');
        const name = document.querySelector('.pkp_site_name');
        const link = name && name.querySelector('a');
        const img = link && link.querySelector('img');
        let lines = null;
        let textBox = null;
        if (link && !img) {
            const range = document.createRange();
            range.selectNodeContents(link);
            const tr = [...range.getClientRects()];
            lines = new Set(tr.map((x) => Math.round(x.top))).size;
            const tb = range.getBoundingClientRect();
            textBox = {x: Math.round(tb.left), y: Math.round(tb.top), r: Math.round(tb.right), b: Math.round(tb.bottom)};
        }
        const nameStyle = name && getComputedStyle(name);
        const toggleVisible = toggle && getComputedStyle(toggle).display !== 'none';
        const cats = [...document.querySelectorAll('.categories_listing > li')].map((li) => r(li));
        const ul = document.querySelector('.categories_listing');
        let catRows = null;
        if (cats.length) {
            const rows = [];
            for (const c of cats) {
                const row = rows.find((x) => Math.abs(x.y - c.y) < 4);
                if (row) row.items.push(c); else rows.push({y: c.y, items: [c]});
            }
            catRows = rows.map((row) => ({
                y: row.y, n: row.items.length,
                colGaps: row.items.slice(1).map((c, i) => c.x - row.items[i].r),
                left: row.items[0].x, right: row.items[row.items.length - 1].r,
            }));
            catRows.forEach((row, i) => { if (i) row.rowGap = row.y - (rows[i - 1].items[0].b); });
        }
        return {
            overflowX: de.scrollWidth - de.clientWidth,
            head: r(head), wrap: r(wrap), toggle: toggleVisible ? r(toggle) : 'hidden', name: r(name), link: r(link),
            img: img ? {...r(img), natural: img.naturalWidth} : null,
            linkCut: link ? (link.scrollWidth > link.clientWidth + 1 || (name.scrollWidth > name.clientWidth + 1 && nameStyle.overflowX === 'hidden')) : null,
            textOutsideName: textBox && name ? (textBox.r > r(name).r + 1 || textBox.x < r(name).x - 1) : null,
            lines, textBox,
            textGapTop: textBox && wrap ? textBox.y - r(wrap).y : null,
            textGapBottom: textBox && wrap ? r(wrap).b - textBox.b : null,
            overlapsToggle: toggleVisible && textBox ? textBox.x < r(toggle).r : (toggleVisible && img ? r(img).x < r(toggle).r : null),
            nameStyle: nameStyle ? {position: nameStyle.position, overflow: nameStyle.overflow, whiteSpace: nameStyle.whiteSpace,
                marginLeft: nameStyle.marginLeft, paddingLeft: nameStyle.paddingLeft} : null,
            wrapPadding: wrap ? getComputedStyle(wrap).paddingLeft : null,
            categories: ul ? {ul: r(ul), count: cats.length, rows: catRows, overflow: cats.some((c) => c.r > r(ul).r + 1 || c.x < r(ul).x - 1),
                anyBeyondViewport: cats.some((c) => c.r > de.clientWidth)} : null,
        };
    });
}

forEachApp(async (app) => {
    const originalName = setup(app);
    const out = {};
    const outDir = path.join(process.cwd(), '.reports', process.env.PROBE_FEATURE, process.env.PROBE_AGENT);
    const variants = ONLY_VARIANTS.length ? ONLY_VARIANTS : ['default', 'long', 'word', 'logo'];
    try {
        for (const variant of variants) {
            setVariant(app, variant, originalName);
            const {page, close} = await launch(app);
            try {
                for (const [w, h] of VIEWPORTS) {
                    await page.setViewportSize({width: w, height: h});
                    await page.goto(`/index.php/${app.contextPath}${LOCALE ? `/${LOCALE}` : ''}`);
                    await page.waitForLoadState('load');
                    const facts = await measure(page);
                    const headBox = facts.head;
                    const clipH = Math.min(1400, Math.max(headBox ? headBox.b : 200,
                        facts.categories ? facts.categories.ul.b + 10 : 0) + 10);
                    await page.screenshot({path: path.join(outDir, `${variant}-${w}-${TAG}-${app.name}.png`),
                        clip: {x: 0, y: 0, width: w, height: clipH}, fullPage: true});
                    if (w === 320) {
                        await page.locator('.pkp_site_nav_toggle').click();
                        const menu = page.locator('.pkp_site_nav_menu');
                        await menu.waitFor({state: 'visible'});
                        const m = await menu.boundingBox();
                        facts.menuTop = Math.round(m.y);
                        facts.menuBelowHeader = Math.round(m.y) >= Math.round(headBox.b) - 1;
                        await page.screenshot({path: path.join(outDir, `${variant}-${w}-menu-${TAG}-${app.name}.png`),
                            clip: {x: 0, y: 0, width: w, height: Math.min(900, Math.round(m.y + m.height) + 10)}, fullPage: true});
                    }
                    out[`${variant}-${w}`] = facts;
                }
            } finally {
                await close();
            }
        }
    } finally {
        setVariant(app, 'default', originalName);
    }
    record(`result-${TAG}`, out);
});
