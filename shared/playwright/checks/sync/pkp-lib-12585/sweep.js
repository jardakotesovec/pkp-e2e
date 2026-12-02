// PR review check — pkp/pkp-lib#12585 (see header.js): the reader pages at 320 px (400 % of 1280), with
// the fleet's own data and the `long` name of header.js set, for what still needs scrolling sideways
// once the PR's styles are in. Per page: the horizontal overflow and the widest elements past the
// viewport's right edge (tag.class, right edge). Run like header.js:
//   HDR_PHASE=base|head PROBE_FEATURE=pkp-lib-12585 PROBE_AGENT=hdr node bin/probe.js all <this file>
const {forEachApp, launch, record, sql} = require('../../../probe');
const fs = require('fs');
const path = require('path');

const PHASE = process.env.HDR_PHASE || 'head';
const LONG = 'Journal of Public Knowledge and Interdisciplinary Studies in Open Scholarly Communication';
const PAGES = {
    ojs: ['', '/issue/archive', '/issue/current', '/article/view/1', '/search/search?query=the', '/about', '/catalog/category/applied-science', '/login', '/user/register'],
    omp: ['', '/catalog', '/catalog/book/1', '/search/search?query=the', '/about', '/login', '/user/register'],
    ops: ['', '/preprints', '/preprint/view/1', '/search/search?query=the', '/about', '/preprints/category/applied-science', '/login', '/user/register'],
};

forEachApp(async (app) => {
    const t = app.contextTables;
    const original = sql(app, `SELECT setting_value FROM ${t.settings} WHERE ${t.id}=1 AND setting_name='name' AND locale='en'`);
    const setName = (n) => {
        sql(app, `UPDATE ${t.settings} SET setting_value='${n.replace(/'/g, "''")}' WHERE ${t.id}=1 AND setting_name='name' AND locale='en'`);
        for (const d of ['opcache', '_db']) {
            const dir = path.join(app.root, 'cache', d);
            if (fs.existsSync(dir)) for (const e of fs.readdirSync(dir)) if (!e.startsWith('.')) fs.rmSync(path.join(dir, e), {recursive: true, force: true});
        }
        for (const e of fs.readdirSync(path.join(app.root, 'cache'))) if (/\.css$/.test(e)) fs.rmSync(path.join(app.root, 'cache', e), {force: true});
    };
    setName(LONG);
    const out = {};
    const {page, close} = await launch(app);
    try {
        await page.setViewportSize({width: 320, height: 640});
        for (const p of PAGES[app.name]) {
            const resp = await page.goto(`/index.php/${app.contextPath}${p}`);
            await page.waitForLoadState('load');
            out[p || '/'] = {status: resp && resp.status(), ...(await page.evaluate(() => {
                const de = document.documentElement;
                const vw = de.clientWidth;
                const wide = [...document.querySelectorAll('body *')]
                    .map((el) => ({el, b: el.getBoundingClientRect()}))
                    .filter(({el, b}) => b.width > 0 && b.right > vw + 1 && getComputedStyle(el).visibility !== 'hidden'
                        && !el.closest('.pkp_screen_reader, .cmp_skip_to_content'))
                    .filter(({el}, i, all) => !all.some((o) => o.el !== el && o.el.contains(el)))
                    .slice(0, 6)
                    .map(({el, b}) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} right=${Math.round(b.right)}`);
                return {overflowX: de.scrollWidth - de.clientWidth, wide};
            }))};
        }
    } finally {
        await close();
        setName(original);
    }
    record(`sweep-${PHASE}`, out);
});
