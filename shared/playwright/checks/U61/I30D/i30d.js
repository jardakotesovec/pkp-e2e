// U61 claim check, chunk I30D (housekeeping 2026-11-30): the incidental row of 2026-11-30 for U61, Rule 11
// ("Delete Template Cache", spec lines 188–194), footnote l and register A2 (f-a2). Spec:
// docs/specs/U61-system-administration.md. OJS, OMP and OPS `main`.
//   Seed: a scratch journal (press, server) with a reader, a manager and one published item (OJS: in a published
//         issue). As `admin`: Settings › Website › "Plugins" › "Upload A New Plugin" with u62i30b-style theme
//         u61i30d<run>theme 1.0.0.0 (U62's builder ../../U62/I30B/theme.js, a Default Theme child with one LESS
//         stylesheet of its own), ticked, Appearance › Theme set to it and saved; then the row's "Upgrade" with
//         1.0.1.0 (U62 A16: the pages keep 1.0.0.0's styles).
//   Steps, each followed by a reader read (home, about, the item, OJS the issue; signed out and as the scratch
//   reader, each in a fresh browser; and the home page in one reader browser kept open all along):
//     (c) Administration › "Delete Template Cache" › "Cancel": the box, the requests sent, cache/ before and after;
//     (d) the same › "OK": the box, the POST, where it lands (read at once and after a reload), notices, cache/
//         at once (compiled templates, every *.css, the other stores) and after the reader's next load;
//     (e) the same › "OK" again with nothing pending (the other end: the pages before and after compared, the
//         context's style sheets' content compared);
//     (f) control: the scratch manager types /index.php/index/admin.
//   Then Default Theme saved, the theme's "Delete" › "OK", and anything left (folder, cache files, versions and
//   plugin_settings rows) removed.
// Run (each app as one command; the plugin folder lands in checkouts/<app>/plugins and "Delete Template Cache"
// empties the app's cache/ for every fleet of the app, so the app is held exclusively, as U62 I30B did):
//   bin/app-lock.sh exclusive ojs -- env PROBE_RUN=r1 PROBE_FEATURE=U61 PROBE_AGENT=ccI30D PROBE_NOTES_FEATURE=U61 \
//     node bin/probe.js ojs shared/playwright/checks/U61/I30D/i30d.js        (omp, ops alike; then PROBE_RUN=r2)
// Other files: ../../U62/I30B/theme.js (the package builder, required here). No other script or env part is needed.
// Outputs: .reports/U61/ccI30D/i30d-facts-<run>-<app>.json, screens i30d-NN-*-<run>-<app>.json/.png.
// No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog, outDir} = require('../../../probe');
const TH = require('../../U62/I30B/theme');

const RUN = process.env.PROBE_RUN || 'r0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const log = (...a) => console.log('[i30d]', new Date().toISOString().slice(11, 19), ...a);
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 12);
const bounded = (p, ms = 25_000) => Promise.race([p, sleep(ms).then(() => null)]);
const COLOURS = {'1.0.0.0': '#a00001', '1.0.1.0': '#00a002'};
const rgb = (hex) => `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
const versionOfColour = (c) => (Object.entries(COLOURS).find(([, h]) => rgb(h) === c) || [null])[0];

function walk(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) out.push(...walk(p)); else out.push(p);
    }
    return out;
}

/** cache/: compiled templates, every top-level *.css (content hash, mtime), and every other store's files. */
function cacheState(root) {
    const dir = path.join(root, 'cache');
    const files = {};
    for (const f of walk(dir)) {
        const r = path.relative(dir, f);
        let st; try { st = fs.statSync(f); } catch (e) { continue; }
        files[r] = {m: st.mtimeMs, h: r.endsWith('.css') && !r.includes('/') ? sha1(fs.readFileSync(f)) : null};
    }
    return files;
}
const groupOf = (r) => (r.includes('/') ? r.split('/')[0] : r.endsWith('.css') ? '*.css' : /^wc-/.test(r) ? 'wc-*' : /^fc-/.test(r) ? 'fc-*' : 'other top-level');
/** Per group: files before, removed, kept unchanged, changed, new. */
function cacheDiff(a, b) {
    const g = {};
    const bump = (k, f) => { g[k] = g[k] || {before: 0, removed: 0, kept: 0, changed: 0, added: 0}; g[k][f]++; };
    for (const [r, v] of Object.entries(a)) {
        bump(groupOf(r), 'before');
        if (!b[r]) bump(groupOf(r), 'removed'); else if (b[r].m === v.m) bump(groupOf(r), 'kept'); else bump(groupOf(r), 'changed');
    }
    for (const r of Object.keys(b)) if (!a[r]) bump(groupOf(r), 'added');
    return g;
}
/** The *.css files of one context id (`<id>-…css`) and of the site (`-…css`): name → hash. */
const cssOf = (s, prefix) => Object.fromEntries(Object.entries(s).filter(([r]) => !r.includes('/') && r.endsWith('.css') && r.startsWith(prefix)).map(([r, v]) => [r, v.h]));

forEachApp(async (app) => {
    const P = require('../../../pages/PluginsPages.js');
    const root = path.resolve(app.root);
    const product = `u61i30d${RUN.replace(/[^a-z0-9]/g, '')}theme`;
    const N = TH.themeNames(product);
    const displayName = `U61 I30D ${RUN} Theme`;
    const dir = path.join(outDir(), `pkg-${RUN}-${app.name}`);
    fs.mkdirSync(dir, {recursive: true});
    const pkg = Object.fromEntries(Object.entries(COLOURS).map(([v, c]) => [v, TH.buildTheme(dir, {product, version: v, colour: c, displayName})]));
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record('i30d-facts', {[k]: v}, {merge: true}); log(app.name, k, JSON.stringify(v).slice(0, 700)); };
    const CTX = {ojs: ['journals', 'journal_id', 'journal_settings'], omp: ['presses', 'press_id', 'press_settings'], ops: ['servers', 'server_id', 'server_settings']}[app.name];

    // Seed: the scratch context, its reader and manager, one published item.
    const t = tag('u61i30d');
    const reader = `${t}rd`;
    const manager = `${t}mg`;
    const cspec = {tag: t, context: {name: `U61 I30D ${RUN} ${t}`, acronym: 'I30D'}, users: [
        {username: reader, roles: ['reader'], givenName: 'Rey', familyName: 'Reader'},
        {username: manager, roles: ['manager'], givenName: 'Mae', familyName: 'Manager'},
        {username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]};
    if (app.name === 'ojs') cspec.issues = [{volume: 1, number: 1, year: 2026, published: true}];
    const ctx = await app.api.createContext(cspec);
    const contextPath = ctx.path || t;
    const ctxId = Number(sql(app, `SELECT ${CTX[1]} FROM ${CTX[0]} WHERE path='${contextPath}'`));
    const issueId = ctx.issues && ctx.issues[0] && ctx.issues[0].id;
    let sub = null;
    try {
        const s = {tag: `${t}s`, context: contextPath, submitter: `${t}au`, title: `U61 I30D item ${t}`, published: true};
        if (app.name === 'ojs') s.issue = {volume: 1, number: 1, year: 2026};
        if (app.name === 'ops') s.galleys = [{label: 'PDF', file: 'preprint.pdf'}];
        sub = (await app.api.createSubmission(s)).submissionId;
    } catch (e) { fact('seedSubmissionError', flat(e.message, 400)); }
    const itemPath = sub ? {ojs: `/article/view/${sub}`, omp: `/catalog/book/${sub}`, ops: `/preprint/view/${sub}`}[app.name] : null;
    const PAGES = [['home', ''], ['about', '/about']];
    if (itemPath) PAGES.push(['item', itemPath]);
    if (issueId) PAGES.push(['issue', `/issue/view/${issueId}`]);
    fact('seed', {contextPath, ctxId, issueId, submissionId: sub, reader, manager, product, id: N.id, style: N.style, pages: PAGES.map((p) => p[0])});

    const db = () => ({
        versions: sql(app, `SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${product}' ORDER BY major, minor, revision, build`).split('\n').filter(Boolean),
        themePluginPath: sql(app, `SELECT setting_value FROM ${CTX[2]} WHERE ${CTX[1]}=${ctxId} AND setting_name='themePluginPath'`),
        folderRelease: (() => { const x = path.join(root, 'plugins', 'themes', product, 'version.xml'); return fs.existsSync(x) ? (fs.readFileSync(x, 'utf8').match(/<release>([^<]*)</) || [])[1] : null; })(),
        themeCache: TH.cacheFiles(root, product).map((c) => ({file: c.file, mtime: c.mtime, markers: c.markers.map((m) => m.replace('u62i30b-v', ''))})),
    });

    const {page, close} = await launch(app);
    const dialogs = [];
    let answer = 'accept';
    page.on('dialog', async (d) => {
        const how = d.type() === 'beforeunload' ? 'accept' : answer;
        dialogs.push({at: new Date().toISOString().slice(11, 19), type: d.type(), message: flat(d.message(), 300), answered: how});
        await (how === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    let n = 0;
    const snap = async (p, name, extra = {}) => {
        const s = (await bounded(screen(p).catch((e) => ({url: p.url(), screenError: flat(e.message, 300)})))) || {url: p.url(), screenError: 'screen() timed out'};
        const nm = `i30d-${String(++n).padStart(2, '0')}-${name}`;
        record(nm, {...s, extra});
        await shot(p, nm).catch(() => {});
        return s;
    };
    const go = async (p, u) => { let st = null; try { const r = await p.goto(app.url(u)); st = r && r.status(); } catch (e) { st = flat(e.message, 100); } await bounded(idle(p).catch(() => {})); return st; };
    const freshNotices = async (p, ms = 6000) => {
        const sel = '.app__notifications .pkpNotification:not([data-seen]), .pkp_notification, [role="alert"]';
        const end = Date.now() + ms;
        while (Date.now() < end && !(await p.locator(sel).count())) await sleep(150);
        return p.locator(sel).allInnerTexts().then((a) => a.map((x) => flat(x, 200)).filter(Boolean)).catch(() => []);
    };
    const srv = serverLog(app);
    const from = srv.mark();
    const website = new P.WebsitePluginsPage(page, contextPath);
    const list = website.list;
    const saveWin = async (win) => {
        await P.markNotices(page);
        const resp = await win.save();
        const o = {status: resp.status(), answer: flat(await resp.text().catch(() => null), 200)};
        await win.dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
        await P.pastModalCloseWindow(page);
        await idle(page);
        return o;
    };

    /** What a reader's page paints, the stylesheet it links, and (once) the served stylesheet. */
    const paintOf = async (p, withServed) => {
        const r = await p.evaluate((style) => {
            const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href);
            const wrap = document.querySelector('.pkp_structure_page');
            const main = document.querySelector('.pkp_structure_main, main') || document.body;
            return {ownSheet: links.find((h) => h.includes(`name=${style}`)) || null, sheets: links.length,
                bodyBorderTop: getComputedStyle(document.body).borderTopColor, wrapOutline: wrap ? getComputedStyle(wrap).outlineColor : null,
                bodyFont: getComputedStyle(document.body).fontFamily, text: main.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500)};
        }, N.style).catch((e) => ({error: flat(e.message, 200)}));
        r.paints = versionOfColour(r.bodyBorderTop);
        if (withServed && r.ownSheet) {
            const res = await p.request.get(r.ownSheet).catch(() => null);
            const body = res ? await res.text().catch(() => '') : '';
            const h = res ? res.headers() : {};
            r.served = res ? {status: res.status(), lastModified: h['last-modified'] || null, cacheControl: h['cache-control'] || null, expires: h.expires || null, etag: h.etag || null, markers: (body.match(/u62i30b-v[0-9-]+/g) || []).map((m) => m.replace('u62i30b-v', ''))} : 'request failed';
        }
        r.ownSheet = rel(r.ownSheet);
        return r;
    };
    // One reader browser kept open across the steps (its HTTP cache in play).
    const kept = await launch(app);
    const keptSheets = [];
    kept.page.on('response', (r) => { if (r.url().includes(`name=${N.style}`)) keptSheets.push({at: new Date().toISOString().slice(11, 19), status: r.status(), lastModified: r.headers()['last-modified'] || null}); });

    /** The reader read: fresh browsers signed out and as the reader, then the kept browser's home. */
    const readerRead = async (label) => {
        const o = {db: db()};
        for (const who of ['out', 'reader']) {
            const b = await launch(app);
            try {
                if (who === 'reader') await signIn(b.page, reader, {contextPath});
                o[who] = {};
                let first = true;
                for (const [k, u] of PAGES) {
                    const st = await go(b.page, `/index.php/${contextPath}${u}`);
                    const r = await paintOf(b.page, first);
                    first = false;
                    r.status = st;
                    if (k !== 'home') delete r.text;
                    o[who][k] = r;
                    if (k === 'home') await snap(b.page, `${label}-home-${who}`, {read: r});
                }
            } finally { await b.close().catch(() => {}); }
        }
        const k0 = keptSheets.length;
        const st = await go(kept.page, `/index.php/${contextPath}`);
        o.kept = {status: st, ...(await paintOf(kept.page, false)), sheetResponses: keptSheets.slice(k0)};
        delete o.kept.text;
        o.dbAfterReads = db();
        o.summary = Object.fromEntries(['out', 'reader'].map((w) => [w, Object.fromEntries(Object.entries(o[w]).map(([k, r]) => [k, `${r.status} ${r.paints || r.bodyBorderTop}${r.served ? ' served=' + r.served.markers.join(',') : ''}`]))]));
        o.summary.kept = `${o.kept.status} ${o.kept.paints || o.kept.bodyBorderTop}`;
        fact(`reader-${label}`, o);
        return o;
    };

    const themeTab = async (label, choose) => {
        const o = {};
        o.status = await go(page, `/index.php/${contextPath}/management/settings/website`);
        await page.locator('#appearance-button').first().click().catch(() => {}); await bounded(idle(page).catch(() => {}));
        await page.locator('#theme-button').first().click().catch(() => {}); await bounded(idle(page).catch(() => {}));
        await sleep(600);
        const panel = page.locator('[role="tabpanel"]#theme').first();
        const sel = panel.locator('select').first();
        o.choose = await sel.selectOption({label: choose}).then(() => 'ok').catch((e) => `select failed: ${flat(e.message, 150)}`);
        await sleep(400);
        await panel.getByRole('button', {name: 'Save', exact: true}).first().click();
        o.saved = await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 15000}).then(() => true).catch(() => false);
        await bounded(idle(page).catch(() => {})); await sleep(600);
        o.db = db();
        await snap(page, `${label}-theme-saved`);
        fact(`appearance-${label}`, o);
        return o;
    };

    /** Press "Delete Template Cache" on Administration, the box answered `how`. */
    const ADMIN = '/index.php/index/admin';
    const pressTemplate = async (label, how) => {
        const o = {};
        await go(page, ADMIN);
        const adminText = flat(await page.locator('main').first().innerText().catch(() => ''), 3000);
        const btn = page.getByRole('button', {name: 'Delete Template Cache', exact: true});
        await loc(page, 'Administration: "Delete Template Cache" button', btn);
        o.buttonCount = await btn.count();
        const before = cacheState(root);
        const d0 = dialogs.length;
        const reqs = [];
        const onReq = (r) => { if (r.isNavigationRequest() || r.method() !== 'GET') reqs.push(`${r.method()} ${rel(r.url())}`); };
        page.on('request', onReq);
        const t0 = Date.now();
        answer = how;
        let navigated = false;
        try {
            const nav = page.waitForNavigation({waitUntil: 'load', timeout: how === 'accept' ? 30_000 : 4000}).then((r) => { navigated = true; o.landingStatus = r && r.status(); }).catch(() => {});
            await btn.click();
            await nav;
            await bounded(idle(page).catch(() => {}));
        } finally { answer = 'accept'; page.off('request', onReq); }
        const at = cacheState(root);
        o.ms = Date.now() - t0;
        o.dialogs = dialogs.slice(d0);
        o.navigated = navigated;
        o.requests = reqs;
        o.url = rel(page.url());
        o.noticesAtOnce = await freshNotices(page, 3000);
        o.adminTextSame = flat(await page.locator('main').first().innerText().catch(() => ''), 3000) === adminText;
        o.cacheAtOnce = cacheDiff(before, at);
        o.contextCss = {before: cssOf(before, `${ctxId}-`), atOnce: cssOf(at, `${ctxId}-`)};
        o.siteCss = {before: Object.keys(cssOf(before, '-')).length, atOnce: Object.keys(cssOf(at, '-')).length};
        o.compiledAtOnce = Object.entries(at).filter(([r]) => r.startsWith('t_compile/')).map(([, v]) => v.m >= t0 ? 'new' : 'old').reduce((a, x) => ({...a, [x]: (a[x] || 0) + 1}), {});
        o.db = db();
        await snap(page, `${label}-admin-at-once`, {press: {dialogs: o.dialogs, url: o.url}});
        await page.reload().catch(() => {}); await bounded(idle(page).catch(() => {}));
        o.reload = {url: rel(page.url()), adminTextSame: flat(await page.locator('main').first().innerText().catch(() => ''), 3000) === adminText, notices: await freshNotices(page, 1500)};
        await snap(page, `${label}-admin-reloaded`);
        o._before = before;
        return o;
    };

    try {
        await signIn(page, 'admin');
        await signIn(kept.page, reader, {contextPath});
        // (a) install, tick, choose.
        await website.goto(); await idle(page);
        let win = await list.openUpload();
        await win.chooseFile(pkg['1.0.0.0']);
        fact('a-upload', {...(await saveWin(win)), db: db()});
        await list.tick(N.id);
        await themeTab('a', displayName);
        await readerRead('a-installed');

        // (b) "Upgrade" with 1.0.1.0.
        await website.goto(); await idle(page);
        win = await list.openUpgrade(N.id);
        await win.chooseFile(pkg['1.0.1.0']);
        fact('b-upgrade', {...(await saveWin(win)), db: db()});
        await snap(page, 'b-upgraded');
        await sleep(2000);
        await readerRead('b-upgraded');

        // Administration as the admin: the page as it stands (the sweep).
        await go(page, ADMIN);
        const s0 = await snap(page, 'admin');
        fact('admin-page', {url: rel(page.url()), buttons: await page.locator('main button').allInnerTexts().then((a) => a.map((x) => flat(x, 80))), links: await page.locator('main a').evaluateAll((as) => as.map((a) => `${a.innerText.trim()} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)), notices: s0 && s0.notices});

        // (c) "Cancel".
        const c = await pressTemplate('c-cancel', 'dismiss');
        const cDiff = cacheDiff(c._before, cacheState(root)); delete c._before;
        c.cacheAfterSettle = cDiff;
        fact('c-cancel', c);
        await readerRead('c-cancelled');

        // (d) "OK", with 1.0.0.0's compiled style still served.
        const d = await pressTemplate('d-ok', 'accept');
        const dBefore = d._before; delete d._before;
        fact('d-ok', d);
        const dr = await readerRead('d-cleared');
        const afterLoad = cacheState(root);
        fact('d-after-reader-load', {contextCss: cssOf(afterLoad, `${ctxId}-`), contextCssBefore: cssOf(dBefore, `${ctxId}-`), themeCache: dr.dbAfterReads.themeCache});

        // (e) "OK" again, nothing pending: the pages before and after compared.
        const e = await pressTemplate('e-ok-again', 'accept');
        const eBefore = e._before; delete e._before;
        fact('e-ok-again', e);
        const er = await readerRead('e-cleared-again');
        const eAfter = cacheState(root);
        const cssB = cssOf(eBefore, `${ctxId}-`); const cssA = cssOf(eAfter, `${ctxId}-`);
        const same = (w, k) => (dr[w][k] && er[w][k] ? ['paints', 'ownSheet', 'sheets', 'bodyFont', 'status', 'text'].every((f) => JSON.stringify(dr[w][k][f]) === JSON.stringify(er[w][k][f])) : null);
        fact('e-compare', {
            contextCssSameContent: Object.keys(cssB).length && Object.keys(cssB).every((f) => cssA[f] === cssB[f]), contextCssBefore: cssB, contextCssAfter: cssA,
            pagesSame: Object.fromEntries(['out', 'reader'].map((w) => [w, Object.fromEntries(PAGES.map(([k]) => [k, same(w, k)]))])),
        });

        // (f) control: the scratch manager types the Administration address.
        const m = await launch(app);
        try {
            await signIn(m.page, manager, {contextPath});
            const st = await go(m.page, ADMIN);
            const s = await snap(m.page, 'f-manager-admin');
            fact('f-manager', {status: st, url: rel(m.page.url()), h1: await m.page.locator('h1').allInnerTexts().catch(() => []), templateButton: await m.page.getByRole('button', {name: 'Delete Template Cache', exact: true}).count(), text: flat(s && s.text && (s.text.main || s.text.body), 300)});
        } finally { await m.close().catch(() => {}); }
    } catch (err) {
        fact('error', flat(err.stack, 1500));
        await snap(page, 'err').catch(() => {});
    } finally {
        const c = {};
        try {
            c.default = await themeTab('z', 'Default Theme').then((x) => ({saved: x.saved, themePluginPath: x.db.themePluginPath})).catch((x) => flat(x.message, 200));
            await website.goto(); await idle(page);
            if (await list.row(N.id).count()) {
                await list.openDelete(N.id);
                const r = await list.confirmDelete();
                c.delete = {status: r.status(), rowGone: !(await list.row(N.id).count())};
                await snap(page, 'z-deleted');
            }
        } catch (x) { c.cleanupError = flat(x.message, 400); }
        c.removed = TH.removeTheme(root, product);
        sql(app, `DELETE FROM versions WHERE product='${product}'`);
        sql(app, `DELETE FROM plugin_settings WHERE plugin_name='${N.id}'`);
        c.after = db();
        fact('cleanup', c);
        fact('dialogs', dialogs);
        fact('serverLog', srv.since(from).slice(0, 40).map((l) => flat(l, 300)));
        await signOut(page).catch(() => {});
        await kept.close().catch(() => {});
        await close().catch(() => {});
    }
    void note;
});
