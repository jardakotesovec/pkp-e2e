// U62 claim check, chunk I30B (housekeeping 2026-11-30): the two incidental rows of 2026-11-27 for U62.
//   Row 1 (register A14's footnote control): `php lib/pkp/tools/installPluginVersion.php <version.xml>` on a bundled
//        plugin whose version.xml names no <class> and which has no index.php (Crossref on OJS and OPS; DC 1.1 on all
//        three apps), cwd the app root, PKP_CONFIG_FILE the fleet's config.test.inc.php.
//   Row 2 (Rule 18, Rule 26, Side effects): a theme plugin's upgrade and what a reader's public pages then get.
// Parts (PART=, default `cli,theme`), each run twice under its own PROBE_RUN (r1, r2; main only):
//   cli    the tool on each target: exit status, the error lines, the plugin's `versions` rows before and after
//          (put back exactly as they were if the tool moved them). No browser.
//   theme  a scratch journal (press, server) with a reader and one published item (OJS: in a published issue).
//          As `admin`: Settings › Website › "Plugins" › "Upload A New Plugin" with u62i30b<run>theme 1.0.0.0 (theme.js,
//          a Default Theme child with one LESS stylesheet of its own), its box ticked, Appearance › Theme set to it
//          and saved. Then, each read as a reader signed out and as the scratch reader signed in, each in a fresh
//          browser (home, about, search, lost password, the published item, OJS the issue): the stylesheet links,
//          the colour each version paints, the served stylesheet's version marker, the cache file in cache/.
//          Steps: (a) installed; (b) the row's "Upgrade" with 1.0.1.0 and "Save" (the row read at once and after a
//          reload); (c) "Upload A New Plugin" with 1.0.2.0 over it (Rule 17); (d) Administration › "Delete Template
//          Cache"; (e) "Upgrade" with 1.0.2.0; (f) Appearance › Theme "Save" with nothing changed; (g) Appearance
//          left once with "Default Theme" chosen and unsaved; then Default Theme saved, the theme's "Delete" › "OK",
//          and anything left (folder, cache files, versions/plugin_settings rows) removed.
//          Side effects bullet 1: Mailpit to admin since the part began, Tasks-level notifications, event_log rows.
// Run (each app as one command; the plugin folder lands in checkouts/<app>/plugins, served by every fleet of the
// app, and "Delete Template Cache" empties the app's cache/ for every fleet):
//   bin/app-lock.sh exclusive ojs -- env PROBE_RUN=r1 PROBE_FEATURE=U62 PROBE_AGENT=ccI30B PROBE_NOTES_FEATURE=U62 \
//     node bin/probe.js ojs shared/playwright/checks/U62/I30B/i30b.js        (then omp, ops; then PROBE_RUN=r2)
// Other files: theme.js (the package builder, required here). No other script or env part is needed.
// Outputs: .reports/U62/ccI30B/i30b-{cli,theme}-<run>-<app>.json (facts), screens i30b-NN-*-<run>-<app>.json/.png.
// No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog, outDir} = require('../../../probe');
const TH = require('./theme');

const PARTS = (process.env.PART || 'cli,theme').split(',');
const RUN = process.env.PROBE_RUN || 'r0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const log = (...a) => console.log('[i30b]', new Date().toISOString().slice(11, 19), ...a);
const maxId = (app, table, col) => Number(sql(app, `SELECT COALESCE(MAX(${col}),0) FROM ${table}`)) || 0;
const COLOURS = {'1.0.0.0': '#a00001', '1.0.1.0': '#00a002', '1.0.2.0': '#0000a3'};
const rgb = (hex) => `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
const versionOfColour = (c) => (Object.entries(COLOURS).find(([, h]) => rgb(h) === c) || [null])[0];

// ------------------------------------------------------------------ cli
const CLI_TARGETS = {ojs: ['generic/crossref', 'metadata/dc11'], omp: ['metadata/dc11'], ops: ['generic/crossref', 'metadata/dc11']};
const VCOLS = 'product_type, product, major, minor, revision, build, date_installed, current, product_class_name, lazy_load, sitewide';
const vrows = (app, product) => sql(app, `SELECT ${VCOLS} FROM versions WHERE product='${product}' ORDER BY major, minor, revision, build`).split('\n').filter(Boolean);

function cliPart(app) {
    const root = path.resolve(app.root);
    const out = {};
    for (const t of CLI_TARGETS[app.name]) {
        const dir = path.join(root, 'plugins', t);
        const xml = path.join(dir, 'version.xml');
        const o = {target: `plugins/${t}/version.xml`};
        if (!fs.existsSync(xml)) { o.absent = true; out[t] = o; continue; }
        const body = fs.readFileSync(xml, 'utf8');
        o.versionXml = {product: (body.match(/<application>([^<]*)</) || [])[1], release: (body.match(/<release>([^<]*)</) || [])[1], classElement: (body.match(/<class>([^<]*)</) || [null, null])[1], indexPhp: fs.existsSync(path.join(dir, 'index.php'))};
        const product = o.versionXml.product;
        const before = vrows(app, product);
        o.versionsBefore = before;
        const r = spawnSync('php', ['lib/pkp/tools/installPluginVersion.php', `plugins/${t}/version.xml`], {cwd: root, encoding: 'utf8', env: {...process.env, PKP_CONFIG_FILE: path.join(root, 'config.test.inc.php')}, timeout: 300_000});
        o.exit = r.status;
        o.signal = r.signal;
        const lines = `${r.stdout || ''}\n${r.stderr || ''}`.split('\n').map((l) => l.trim()).filter(Boolean);
        o.outputHead = lines.slice(0, 6).map((l) => flat(l, 300));
        o.fatal = lines.filter((l) => /Fatal error|Uncaught/.test(l)).map((l) => flat(l, 300)).slice(0, 3);
        const after = vrows(app, product);
        o.versionsAfter = after;
        o.versionsMoved = JSON.stringify(before) !== JSON.stringify(after);
        if (o.versionsMoved) {
            // Put the rows back exactly as they were.
            sql(app, `DELETE FROM versions WHERE product='${product}'`);
            for (const row of before) {
                const v = row.split('|');
                const q = (s) => (s === '' ? 'NULL' : `'${s.replace(/'/g, "''")}'`);
                sql(app, `INSERT INTO versions (${VCOLS}) VALUES (${q(v[0])}, ${q(v[1])}, ${v[2]}, ${v[3]}, ${v[4]}, ${v[5]}, ${q(v[6])}, ${v[7]}, ${q(v[8])}, ${v[9]}, ${v[10]})`);
            }
            o.versionsRestored = vrows(app, product);
        }
        out[t] = o;
        log(app.name, 'cli', t, JSON.stringify(o).slice(0, 900));
    }
    record(`i30b-cli-${RUN}`, out);
    return out;
}

// ------------------------------------------------------------------ the drive
forEachApp(async (app) => {
    if (PARTS.includes('cli')) cliPart(app);
    if (!PARTS.includes('theme')) return;

    const P = require('../../../pages/PluginsPages.js');
    const root = path.resolve(app.root);
    const product = `u62i30b${RUN.replace(/[^a-z0-9]/g, '')}theme`;
    const N = TH.themeNames(product);
    const displayName = `U62 I30B ${RUN} Theme`;
    const dir = path.join(outDir(), `pkg-${RUN}-${app.name}`);
    fs.mkdirSync(dir, {recursive: true});
    const pkg = Object.fromEntries(Object.entries(COLOURS).map(([v, c]) => [v, TH.buildTheme(dir, {product, version: v, colour: c, displayName})]));
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record(`i30b-theme-${RUN}`, {[k]: v}, {merge: true}); log(app.name, k, JSON.stringify(v).slice(0, 900)); };
    const CTX = {ojs: ['journals', 'journal_id', 'journal_settings'], omp: ['presses', 'press_id', 'press_settings'], ops: ['servers', 'server_id', 'server_settings']}[app.name];

    // Seed: the scratch context, its reader, one published item.
    const t = tag('u62i30b');
    const reader = `${t}rd`;
    const cspec = {tag: t, context: {name: `U62 I30B ${RUN} ${t}`, acronym: 'I30B'}, users: [{username: reader, roles: ['reader'], givenName: 'Rey', familyName: 'Reader'}, {username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]};
    if (app.name === 'ojs') cspec.issues = [{volume: 1, number: 1, year: 2026, published: true}];
    const ctx = await app.api.createContext(cspec);
    const contextPath = ctx.path || t;
    const ctxId = Number(sql(app, `SELECT ${CTX[1]} FROM ${CTX[0]} WHERE path='${contextPath}'`));
    const issueId = ctx.issues && ctx.issues[0] && ctx.issues[0].id;
    let sub = null;
    try {
        const s = {tag: `${t}s`, context: contextPath, submitter: `${t}au`, title: `U62 I30B item ${t}`, published: true};
        if (app.name === 'ojs') s.issue = {volume: 1, number: 1, year: 2026};
        if (app.name === 'ops') s.galleys = [{label: 'PDF', file: 'preprint.pdf'}];
        const r = await app.api.createSubmission(s);
        sub = r.submissionId;
    } catch (e) { fact('seedSubmissionError', flat(e.message, 400)); }
    const itemPath = sub ? {ojs: `/article/view/${sub}`, omp: `/catalog/book/${sub}`, ops: `/preprint/view/${sub}`}[app.name] : null;
    const PAGES = [['home', ''], ['about', '/about'], ['search', '/search/search'], ['lostPassword', '/login/lostPassword']];
    if (itemPath) PAGES.push(['item', itemPath]);
    if (issueId) PAGES.push(['issue', `/issue/view/${issueId}`]);
    // Side effects are counted from here, after the seed's own notifications and event log rows.
    const since = new Date();
    const base = {notif: maxId(app, 'notifications', 'notification_id'), ev: maxId(app, 'event_log', 'log_id')};
    fact('seed', {contextPath, ctxId, issueId, submissionId: sub, reader, product, id: N.id, style: N.style, pages: PAGES.map((p) => p[0])});

    const db = () => ({
        versions: sql(app, `SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${product}' ORDER BY major, minor, revision, build`).split('\n').filter(Boolean),
        enabled: sql(app, `SELECT context_id||':'||setting_value FROM plugin_settings WHERE plugin_name='${N.id}' AND setting_name='enabled' ORDER BY context_id`).split('\n').filter(Boolean),
        themePluginPath: sql(app, `SELECT setting_value FROM ${CTX[2]} WHERE ${CTX[1]}=${ctxId} AND setting_name='themePluginPath'`),
        folderRelease: (() => { const x = path.join(root, 'plugins', 'themes', product, 'version.xml'); return fs.existsSync(x) ? (fs.readFileSync(x, 'utf8').match(/<release>([^<]*)</) || [])[1] : null; })(),
        cache: TH.cacheFiles(root, product),
    });

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({at: new Date().toISOString().slice(11, 19), type: d.type(), message: flat(d.message(), 300)});
        await d.accept().catch(() => {});
    });
    let n = 0;
    const snap = async (p, name, extra = {}) => {
        const s = await screen(p).catch((e) => ({url: p.url(), screenError: flat(e.message, 300)}));
        const nm = `i30b-${String(++n).padStart(2, '0')}-${name}-${RUN}`;
        record(nm, {...s, ...extra});
        await shot(p, nm).catch(() => {});
        return s;
    };
    const go = async (p, u) => { let st = null; try { const r = await p.goto(app.url(u)); st = r && r.status(); } catch (e) { st = flat(e.message, 100); } await idle(p).catch(() => {}); return st; };
    const freshNotices = async (ms = 10_000) => {
        const sel = '.app__notifications .pkpNotification:not([data-seen])';
        const end = Date.now() + ms;
        while (Date.now() < end && !(await page.locator(sel).count())) await sleep(150);
        await sleep(300);
        return page.locator(sel).evaluateAll((els) => els.map((e) => {
            const r = e.getBoundingClientRect();
            return {text: e.innerText.replace(/\s+/g, ' ').replace(/\s*×?\s*Close\s*$/, '').trim(), cls: e.className, x: Math.round(r.x), y: Math.round(r.y), right: Math.round(window.innerWidth - r.right)};
        })).catch(() => []);
    };
    const srv = serverLog(app);
    const from = srv.mark();
    const website = new P.WebsitePluginsPage(page, contextPath);
    const list = website.list;
    const rowFacts = async () => {
        const row = list.row(N.id);
        if (!(await row.count())) return {present: false};
        return {present: true, ticked: await list.box(N.id).isChecked().catch(() => null), text: flat(await row.innerText().catch(() => null), 200)};
    };
    const saveWin = async (win) => {
        await P.markNotices(page);
        const resp = await win.save();
        const o = {status: resp.status(), answer: flat(await resp.text().catch(() => null), 300), notices: await freshNotices()};
        await win.dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
        o.windowOpen = (await win.dialog.count()) > 0;
        await P.pastModalCloseWindow(page);
        await idle(page);
        return o;
    };

    /** What a reader gets: each page in a fresh browser, signed out and signed in as the scratch reader. */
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
                    const r = await b.page.evaluate((style) => {
                        const links = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href);
                        const own = links.find((h) => h.includes(`name=${style}`)) || null;
                        const wrap = document.querySelector('.pkp_structure_page');
                        return {
                            ownSheet: own,
                            sheets: links.length,
                            bodyBorderTop: getComputedStyle(document.body).borderTopColor,
                            bodyBorderWidth: getComputedStyle(document.body).borderTopWidth,
                            wrapOutline: wrap ? getComputedStyle(wrap).outlineColor : null,
                            signedIn: !!document.querySelector('a[href*="/login/signOut"], a[href*="logout"]'),
                            title: document.title,
                        };
                    }, N.style).catch((e) => ({error: flat(e.message, 200)}));
                    r.status = st;
                    r.paints = versionOfColour(r.bodyBorderTop);
                    if (first && r.ownSheet) {
                        const res = await b.page.request.get(r.ownSheet).catch(() => null);
                        const body = res ? await res.text().catch(() => '') : '';
                        r.served = res ? {status: res.status(), type: res.headers()['content-type'], lastModified: res.headers()['last-modified'] || null, etag: res.headers().etag || null, markers: body.match(/u62i30b-v[0-9-]+/g) || [], bytes: body.length} : 'request failed';
                        r.ownSheet = rel(r.ownSheet);
                        first = false;
                    } else if (r.ownSheet) r.ownSheet = rel(r.ownSheet);
                    o[who][k] = r;
                    if (k === 'home') await snap(b.page, `${label}-home-${who}`, {read: r});
                }
            } finally {
                await b.close().catch(() => {});
            }
        }
        o.summary = Object.fromEntries(['out', 'reader'].map((w) => [w, Object.fromEntries(Object.entries(o[w]).map(([k, r]) => [k, `${r.status} ${r.paints || r.bodyBorderTop}${r.served ? ' served=' + r.served.markers.join(',') : ''}`]))]));
        fact(`reader-${label}`, o);
        return o;
    };

    /** Settings › Website › Appearance › Theme: the select read, optionally a theme chosen, then Save (or not). */
    const themeTab = async (label, {choose, save = true} = {}) => {
        const o = {};
        o.status = await go(page, `/index.php/${contextPath}/management/settings/website`);
        await page.locator('#appearance-button').first().click().catch(() => {}); await idle(page).catch(() => {});
        await page.locator('#theme-button').first().click().catch(() => {}); await idle(page).catch(() => {});
        await sleep(600);
        const panel = page.locator('[role="tabpanel"]#theme').first();
        const sel = panel.locator('select').first();
        await loc(page, 'Appearance › Theme: the "Theme" select', sel);
        const readSel = () => sel.evaluate((s) => ({value: s.value, selectedText: s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : null, options: [...s.options].map((x) => `${x.text.trim()}=${x.value}${x.selected ? '*' : ''}`)})).catch((e) => ({error: flat(e.message, 120)}));
        o.select = await readSel();
        await snap(page, `${label}-theme-tab`, {select: o.select});
        if (choose) o.choose = await sel.selectOption({label: choose}).then(() => 'ok').catch((e) => `select failed: ${flat(e.message, 150)}`);
        if (choose) { await idle(page).catch(() => {}); await sleep(500); }
        if (!save) return {o, panel, sel, readSel};
        const traffic = [];
        const onResp = (r) => { if (/\/theme(\?|$)/.test(r.url()) && r.request().method() !== 'GET') traffic.push(`${r.request().method()}${r.request().headers()['x-http-method-override'] ? '(' + r.request().headers()['x-http-method-override'] + ')' : ''} ${rel(r.url())} ${r.status()}`); };
        page.on('response', onResp);
        const btn = panel.getByRole('button', {name: 'Save', exact: true}).first();
        await loc(page, 'Appearance › Theme: Save', btn);
        await btn.click();
        o.saved = await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 15000}).then(() => true).catch(() => false);
        await idle(page).catch(() => {}); await sleep(800);
        page.off('response', onResp);
        o.traffic = traffic;
        o.selectAfterSave = await readSel();
        o.db = db();
        await snap(page, `${label}-theme-saved`, {o});
        fact(`appearance-${label}`, o);
        return o;
    };

    const openList = async () => { await website.goto(); await idle(page); };

    try {
        await signIn(page, 'admin');
        // (a) install, tick, choose.
        await openList();
        await snap(page, 'plugins-before');
        // Rule 26's premise: the "Plugin Gallery" tab on the test installs (no route to PKP's site).
        const galleryTab = website.innerTabs.filter({hasText: 'Plugin Gallery'}).first();
        if (await galleryTab.count()) {
            await galleryTab.click().catch(() => {}); await sleep(2500);
            const gs = await snap(page, 'gallery-tab');
            fact('gallery', {text: flat(gs && gs.text && gs.text.main, 300), installButtons: await page.getByRole('button', {name: /^(Install|Upgrade)$/}).count()});
            await website.innerTabs.filter({hasText: 'Installed Plugins'}).first().click().catch(() => {}); await idle(page);
        }
        let win = await list.openUpload();
        await snap(page, 'upload-window');
        await win.chooseFile(pkg['1.0.0.0']);
        fact('a-upload-1.0.0.0', {...(await saveWin(win)), row: await rowFacts(), db: db()});
        await snap(page, 'a-installed');
        await P.markNotices(page);
        await list.tick(N.id);
        fact('a-tick', {notices: await freshNotices(), row: await rowFacts(), db: db()});
        await themeTab('a', {choose: displayName});
        await readerRead('a-installed');

        // (b) "Upgrade" with 1.0.1.0.
        await openList();
        win = await list.openUpgrade(N.id);
        fact('b-upgrade-window', flat(await win.formText().catch(() => null), 300));
        await snap(page, 'b-upgrade-window');
        await win.chooseFile(pkg['1.0.1.0']);
        const b = await saveWin(win);
        b.rowAtOnce = await rowFacts();
        b.db = db();
        fact('b-upgrade-1.0.1.0', b);
        await snap(page, 'b-upgraded');
        await sleep(3000);
        await website.reload();
        fact('b-row-after-reload', await rowFacts());
        await snap(page, 'b-upgraded-reloaded');
        await readerRead('b-upgraded');

        // (c) "Upload A New Plugin" with 1.0.2.0 over the installed theme.
        win = await list.openUpload();
        await win.chooseFile(pkg['1.0.2.0']);
        fact('c-upload-over-1.0.2.0', {...(await saveWin(win)), row: await rowFacts(), db: db()});
        await snap(page, 'c-upload-over');
        await readerRead('c-upload-over');

        // (d) Administration › "Delete Template Cache".
        await go(page, '/index.php/index/admin');
        await snap(page, 'd-admin');
        const clear = page.getByRole('button', {name: /^(Clear|Delete) Template Cache$/}).first();
        await loc(page, 'Administration: "Delete Template Cache"', clear);
        const d0 = dialogs.length;
        const label = flat(await clear.innerText().catch(() => null), 60);
        await clear.click().catch((e) => fact('d-clear-error', flat(e.message, 200)));
        await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(800);
        fact('d-clear', {label, dialogs: dialogs.slice(d0), url: rel(page.url()), notices: await freshNotices(3000), db: db()});
        await snap(page, 'd-cleared');
        await readerRead('d-cleared');

        // (e) "Upgrade" with 1.0.2.0.
        await openList();
        win = await list.openUpgrade(N.id);
        await win.chooseFile(pkg['1.0.2.0']);
        const e = await saveWin(win);
        e.rowAtOnce = await rowFacts();
        e.db = db();
        fact('e-upgrade-1.0.2.0', e);
        await snap(page, 'e-upgraded');
        await sleep(3000);
        await readerRead('e-upgraded');

        // (f) Appearance › Theme "Save" with nothing changed.
        await themeTab('f');
        await readerRead('f-appearance-saved');

        // (g) Appearance left with "Default Theme" chosen and unsaved: the Plugins tab, then away.
        const g = await themeTab('g', {choose: 'Default Theme', save: false});
        const g0 = dialogs.length;
        await website.pluginsTab.click().catch(() => {}); await idle(page).catch(() => {}); await sleep(500);
        const gTab = {dialogs: dialogs.slice(g0), url: rel(page.url())};
        await snap(page, 'g-unsaved-plugins-tab');
        await go(page, '/index.php/index/admin');
        gTab.awayDialogs = dialogs.slice(g0);
        gTab.db = db();
        await themeTab('g-back', {save: false}).then((x) => { gTab.selectAfterReturn = x.o.select; });
        fact('g-unsaved', {chosen: g.o.choose, ...gTab});
    } catch (err) {
        fact('error', flat(err.stack, 1500));
        await snap(page, 'err').catch(() => {});
    } finally {
        // Put things back: Default Theme, the theme deleted, leftovers removed.
        const c = {};
        try {
            c.default = await themeTab('z', {choose: 'Default Theme'}).then((x) => ({saved: x.saved, select: x.selectAfterSave && x.selectAfterSave.value})).catch((x) => flat(x.message, 200));
            await openList();
            if (await list.row(N.id).count()) {
                await list.openDelete(N.id);
                await P.markNotices(page);
                const r = await list.confirmDelete();
                c.delete = {status: r.status(), notices: await freshNotices(), row: await rowFacts()};
                await snap(page, 'z-deleted');
            }
        } catch (x) { c.cleanupError = flat(x.message, 400); }
        c.removed = TH.removeTheme(root, product);
        sql(app, `DELETE FROM versions WHERE product='${product}'`);
        sql(app, `DELETE FROM plugin_settings WHERE plugin_name='${N.id}'`);
        c.after = db();
        fact('cleanup', c);
        fact('dialogs', dialogs);
        fact('sideEffects', {
            tasksRows: sql(app, `SELECT notification_id||' level='||level||' type='||type FROM notifications WHERE notification_id>${base.notif} AND level<>1`).split('\n').filter(Boolean),
            eventLogRows: sql(app, `SELECT log_id||' '||assoc_type||' '||COALESCE(message,'') FROM event_log WHERE log_id>${base.ev}`).split('\n').filter(Boolean),
        });
        try {
            const adminEmail = sql(app, "SELECT email FROM users WHERE username='admin'");
            const msgs = ((await app.mail._search({to: adminEmail, since})).messages || []).map((m) => ({at: m.Created, subject: flat(m.Subject, 160)}));
            fact('mailSince', {toAdmin: msgs.length, messages: msgs});
        } catch (x) { fact('mailSince', `read failed: ${flat(x.message, 200)}`); }
        fact('serverLog', srv.since(from).slice(0, 40).map((l) => flat(l, 400)));
        await signOut(page).catch(() => {});
        await close().catch(() => {});
    }
    void note;
});
