// U76 claim check, chunk K1: ticking "Eidos" on Settings › Website ›
// "Plugins", choosing it under "Appearance" › "Theme" (its fields, the lists
// before the first save, going back), the theme options API the tab saves
// through (PUT {journal}/api/v1/contexts/{id}/theme, read from the screen's
// own traffic), and every Eidos page's frame: header layouts, tagline,
// homepage image in the header, the account row and the narrow window,
// colours, width and fonts, the footer; the registration form's fields; the
// site's "Theme" tab list; OMP and OPS as the read-only control (no Eidos).
// Spec: docs/specs/U76-the-eidos-theme.md lines 10–212, Settings bullets 1–5,
// 12–14, 18, register A1–A4, A7, A8, A11, A13; footnotes a–g, k, s, u, v, w,
// td1–td15.
//
// Other files: lib.js (helpers, required here). Fixture image:
// apps/ojs/playwright/fixtures/files/profile-image-400.png.
//
// Run each phase list twice, under PROBE_RUN=r1 and PROBE_RUN=r2 (each run
// seeds its own scratch journals; the state file is outFile('k1-state.json')):
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U76 PROBE_FEATURE=U76 PROBE_AGENT=ccK1 node bin/probe.js ojs shared/playwright/checks/U76/K1/k1.js
//   PROBE_RUN=r1 PROBE_FEATURE=U76 PROBE_AGENT=ccK1 node bin/probe.js omp shared/playwright/checks/U76/K1/k1.js   (and ops: phase "control" only)
//   PHASES=seed,plugins,choose,roles,back,brand,header,noLogo,account,frame,colours,width,footer,menus,refuse,preview,adminJournal,access,register,site
//   (default: all on OJS, "control" on OMP and OPS; later phases read the state
//   file the seed phase wrote). "site" ticks Eidos on the site's own Plugins
//   list, reads the site's "Theme" tab and unticks it again: run it in one run
//   at a time.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, record, shot, loc, note, idle, tag, outFile, outDir, serverLog, sql, rawKeys, axExposure} =
    require('../../../probe');
const L = require('./lib');
const {T, sleep, flat, ctxUrl, snap, openTab, themePanel, fieldByLabel, formFields, brief, saveForm, themeSelect, chooseTheme, openPlugins, themeRows, rowLoc, pressBox, frame, visit, uploadImage} = L;

const OJS_ALL = ['seed', 'plugins', 'choose', 'roles', 'back', 'brand', 'header', 'noLogo', 'account', 'frame', 'colours', 'width', 'footer', 'menus', 'refuse', 'preview', 'adminJournal', 'access', 'register'];
const REPO = path.resolve(__dirname, '../../../../..');
const PNG = path.join(REPO, 'apps/ojs/playwright/fixtures/files/profile-image-400.png');
const log = (...a) => console.log('[u76k1]', ...a);
const EIDOS_ROW = 'eidostheme';

const LONG_SUMMARY = Array.from({length: 14}, (_, i) => `<p>Summary paragraph ${i + 1} of the K1 journal: a journal of marine field notes, published twice a year by a small society, welcoming short reports, data papers and reviews of instruments used at sea.</p>`).join('');

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs';
    const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : (isOjs ? OJS_ALL : ['control']);
    const on = (p) => PHASES.includes(p);
    const stateFile = outFile('k1-state.json');
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
    const slog = serverLog(app);
    const slogFrom = slog.mark();

    // ---- control: OMP and OPS, read only (td1) ------------------------------
    if (on('control')) {
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'admin', {password: 'admin'});
            const out = {};
            await openPlugins(page, app, 'publicknowledge');
            out.ctxRows = await themeRows(page);
            await L.snap(page, 'c1-ctx-plugins');
            const panel = await openTab(page, app, 'publicknowledge', 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.ctxTheme = await themeSelect(panel);
            out.ctxThemeFields = brief(await formFields(panel));
            await L.snap(page, 'c2-ctx-theme', {out});
            await openPlugins(page, app, null);
            out.siteRows = await themeRows(page);
            await L.snap(page, 'c3-site-plugins');
            const sp = await openTab(page, app, null, 'appearance', 'theme');
            await sp.locator('.pkpFormField').first().waitFor({timeout: T}).catch(() => {});
            out.siteTheme = await themeSelect(sp);
            out.siteThemeFields = brief(await formFields(sp));
            await L.snap(page, 'c4-site-theme', {out});
            record('c-control', out);
            log('control', JSON.stringify(out));
        } finally { await close(); }
        if (!isOjs) return;
    }
    if (!isOjs) return;

    // ---- seed ----------------------------------------------------------------
    if (on('seed') || !st) {
        const a = tag('u76k1a'), b = tag('u76k1b'), c = tag('u76k1c'), d = tag('u76k1d'), e = tag('u76k1e'), p = tag('u76k1p');
        const A = await app.api.createContext({
            tag: a, context: {name: `U76 K1 A ${a}`, acronym: 'K1A'},
            issues: [{volume: 1, number: 1, year: 2026, published: true}],
            users: [
                {username: `${a}m`, roles: ['manager'], givenName: 'Kai', familyName: 'Manager'},
                {username: `${a}s`, roles: ['sectionEditor'], givenName: 'Sid', familyName: 'Section'},
                {username: `${a}r`, roles: ['reader'], givenName: 'Rea', familyName: 'Reader'},
            ],
        });
        const sA = await app.api.createSubmission({tag: `${a}x`, context: a, submitter: `${a}m`, title: `K1 article of A ${a}`, published: true, issue: {volume: 1, number: 1, year: 2026}});
        const E = await app.api.createContext({tag: e, context: {name: `U76 K1 E ${e}`, acronym: 'K1E'}, users: [{username: `${e}e`, roles: ['editor'], givenName: 'Eda', familyName: 'Editor'}]});
        const P = await app.api.createContext({tag: p, context: {name: `U76 K1 P ${p}`, acronym: 'K1P'}, users: [{username: `${p}p`, roles: ['productionEditor'], givenName: 'Pat', familyName: 'Production'}]});
        const B = await app.api.createContext({
            tag: b,
            context: {name: {en: `U76 K1 B ${b}`, fr_CA: `U76 K1 B fr ${b}`}, acronym: 'K1B', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], description: {en: LONG_SUMMARY}},
            printIssn: '0378-5955', onlineIssn: '2049-3630',
            enableDois: true, doiPrefix: '10.1234',
            enableAnnouncements: true,
            announcements: [{title: {en: 'News & Events <2026>'}, descriptionShort: {en: '<p>Short text.</p>'}, description: {en: '<p>Full text.</p>'}}],
            sidebar: ['informationblockplugin'],
            plugins: {eidostheme: {enabled: true}},
            issues: [{volume: 2, number: 1, year: 2026, published: true}],
            users: [{username: `${b}m`, roles: ['manager'], givenName: 'Bo', familyName: 'Manager'}],
        });
        const sB = await app.api.createSubmission({tag: `${b}x`, context: b, submitter: `${b}m`, title: 'Networks & species', published: true, issue: {volume: 2, number: 1, year: 2026}});
        const C = await app.api.createContext({tag: c, context: {name: `U76 K1 C ${c}`, acronym: 'K1C'}, restrictSiteAccess: true, plugins: {eidostheme: {enabled: true}}, users: [{username: `${c}m`, roles: ['manager']}]});
        const D = await app.api.createContext({tag: d, context: {name: `U76 K1 D ${d}`, acronym: 'K1D', enabled: false}, plugins: {eidostheme: {enabled: true}}, users: [{username: `${d}m`, roles: ['manager']}]});
        st = {
            A: a, idA: A.contextId, itemA: sA.submissionId, issueA: A.issues && A.issues[0].id,
            B: b, idB: B.contextId, itemB: sB.submissionId, issueB: B.issues && B.issues[0].id, annB: B.announcements && B.announcements[0] && B.announcements[0].id,
            C: c, idC: C.contextId, D: d, idD: D.contextId, E: e, idE: E.contextId, P: p, idP: P.contextId,
        };
        saveState();
        log('seeded', JSON.stringify(st));
        note(`K1 ${process.env.PROBE_RUN || ''}: scratch journals A ${a} (fresh, issue + article; m/s/r users), E ${e} (editor ${e}e), P ${p} (productionEditor ${p}p), B ${b} (en+fr_CA, long summary, ISSNs, DOI prefix 10.1234, announcement "News & Events <2026>", article "Networks & species", Information block in Sidebar, Eidos ticked by the seed's plugins key), C ${c} (restrictSiteAccess), D ${d} (not enabled); C and D Eidos ticked by seed`);
    }
    const {A, B, C, D, E, P} = st;
    const mA = `${A}m`, mB = `${B}m`;
    const article = (ctx, id) => ctxUrl(app, ctx, `/article/view/${id}`);

    /** As user, on ctx: tick Eidos (if not), choose it, set the options by fn(panel), save. */
    async function setEidos(page, ctx, user, fn, name) {
        await signIn(page, user);
        const panel = await openTab(page, app, ctx, 'appearance', 'theme');
        await panel.locator('.pkpFormField').first().waitFor({timeout: T});
        const sel = await themeSelect(panel);
        if (sel.value !== 'eidos') { await chooseTheme(panel, 'Eidos'); }
        if (fn) await fn(panel);
        await sleep(300);
        const save = await saveForm(page, panel);
        if (name) record(name, {save, fields: brief(await formFields(panel))});
        return save;
    }
    const radio = (panel, label) => async () => { await panel.getByRole('radio', {name: label, exact: true}).check(); };

    // ---- plugins: Rule 1, td6 -------------------------------------------------
    if (on('plugins')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            out.homeBefore = await visit(v.page, ctxUrl(app, A, ''), '01-A-home-before-tick');
            await signIn(page, mA);
            await openPlugins(page, app, A);
            out.rowsBefore = await themeRows(page);
            await L.snap(page, '02-A-plugins-before', {rows: out.rowsBefore});
            await loc(page, 'Plugins: the Eidos row', rowLoc(page, EIDOS_ROW));
            await loc(page, 'Plugins: the Eidos row box', rowLoc(page, EIDOS_ROW).locator('input[type=checkbox]'));
            // the row's arrow: what it offers
            const arrow = rowLoc(page, EIDOS_ROW).locator('a.show_extras').first();
            if (await arrow.count()) {
                await arrow.click(); await sleep(500);
                out.rowExtras = await page.locator(`${L.GRID}`).first().locator(`tr.gridRow[id$="-row-${EIDOS_ROW}"] + tr`).first().innerText().then((t) => flat(t)).catch(() => null);
                await page.locator(`tr.gridRow[id$="-row-${EIDOS_ROW}"] a.hide_extras`).first().click().catch(() => {});
            }
            let panel = await openTab(page, app, A, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.selectBefore = await themeSelect(panel);
            out.defaultFields = await formFields(panel);
            await L.snap(page, '03-A-theme-before-tick', {sel: out.selectBefore, fields: out.defaultFields});
            await openPlugins(page, app, A);
            out.tick = await pressBox(page, EIDOS_ROW);
            out.rowsAfter = await themeRows(page);
            await L.snap(page, '04-A-plugins-after-tick', {tick: out.tick, rows: out.rowsAfter});
            await page.reload(); await idle(page);
            panel = await openTab(page, app, A, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.selectAfter = await themeSelect(panel);
            await L.snap(page, '05-A-theme-after-tick', {sel: out.selectAfter});
            await loc(page, 'Appearance › Theme: the theme select', panel.locator('select').first());
            out.homeAfter = await visit(v.page, ctxUrl(app, A, ''), '06-A-home-after-tick');
            out.enabledRow = sql(app, `select context_id, setting_value from plugin_settings where plugin_name='eidostheme' and setting_name='enabled' and context_id=${st.idA}`);
            record('07-plugins', {...out, homeBefore: {title: out.homeBefore.title, eidos: out.homeBefore.eidos, defaultTheme: out.homeBefore.defaultTheme, stylesheets: out.homeBefore.stylesheets}, homeAfter: {title: out.homeAfter.title, eidos: out.homeAfter.eidos, defaultTheme: out.homeAfter.defaultTheme, stylesheets: out.homeAfter.stylesheets}});
            log('plugins', JSON.stringify({before: out.rowsBefore, tick: out.tick, after: out.rowsAfter, selBefore: out.selectBefore, selAfter: out.selectAfter, homeSame: JSON.stringify(out.homeBefore.stylesheets) === JSON.stringify(out.homeAfter.stylesheets)}));
        } finally { await close(); await v.close(); }
    }

    // ---- choose: Fields table, Rules 2–3, td4, td5, td7, A1 ------------------
    if (on('choose')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        const dialogs = [];
        page.on('dialog', (d) => { dialogs.push({type: d.type(), message: d.message()}); (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
        try {
            const out = {};
            await signIn(page, mA);
            // the editorial screens before, for Rule 2's last sentence
            await page.goto(ctxUrl(app, A, '/dashboard/editorial')); await idle(page);
            out.dashBefore = await frame(page).then((f) => ({stylesheets: f.stylesheets, eidos: f.eidos}));
            await L.snap(page, '10-A-dashboard-before');
            let panel = await openTab(page, app, A, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.settingsBefore = await frame(page).then((f) => ({stylesheets: f.stylesheets}));
            await chooseTheme(panel, 'Eidos');
            out.unsaved = await formFields(panel);
            await L.snap(page, '11-A-eidos-chosen-unsaved', {fields: out.unsaved});
            log('unsaved fields', JSON.stringify(brief(out.unsaved)));
            // leave the tab with the choice unsaved: the side tab "Setup", then back
            await page.locator('#appearance-setup-button').click(); await idle(page); await sleep(500);
            await L.snap(page, '12-A-left-to-setup');
            await page.locator('#theme-button').click(); await idle(page); await sleep(500);
            panel = themePanel(page);
            out.afterSideTab = {sel: await themeSelect(panel), fields: brief(await formFields(panel))};
            await L.snap(page, '13-A-back-on-theme', {afterSideTab: out.afterSideTab});
            // leave the page with the choice unsaved
            if ((await themeSelect(panel)).value !== 'eidos') await chooseTheme(panel, 'Eidos');
            await page.goto(ctxUrl(app, A, '/dashboard/editorial')).catch(() => {}); await idle(page);
            out.leaveDialogs = [...dialogs];
            panel = await openTab(page, app, A, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.afterLeave = await themeSelect(panel);
            await L.snap(page, '14-A-reopened-after-leave', {afterLeave: out.afterLeave, dialogs: out.leaveDialogs});
            // choose and save
            await chooseTheme(panel, 'Eidos');
            out.save = await saveForm(page, panel);
            out.afterSaveSamePage = await formFields(panel);
            await L.snap(page, '15-A-eidos-saved-same-page', {save: out.save, fields: out.afterSaveSamePage});
            panel = await openTab(page, app, A, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.afterReload = await formFields(panel);
            await L.snap(page, '16-A-eidos-saved-reload', {fields: out.afterReload});
            await loc(page, 'Theme (Eidos): Header field', fieldByLabel(panel, /^Header/));
            await loc(page, 'Theme (Eidos): Homepage Blocks field', fieldByLabel(panel, /Homepage Blocks/));
            await loc(page, 'Theme (Eidos): Save', panel.getByRole('button', {name: 'Save', exact: true}));
            log('after reload fields', JSON.stringify(brief(out.afterReload)));
            // the help link of "Homepage Image Position"
            const hl = fieldByLabel(panel, /Homepage Image Position/).locator('.pkpFormField__description a').first();
            if (await hl.count()) {
                out.helpLinkHref = await hl.getAttribute('href');
                await hl.click(); await idle(page); await sleep(500);
                out.helpLinkLanded = {url: page.url(), selected: await page.locator('[role="tab"][aria-selected="true"]').allInnerTexts().catch(() => [])};
                await L.snap(page, '17-A-help-link-pressed', {help: out.helpLinkLanded});
            }
            // the editorial screens after
            await page.goto(ctxUrl(app, A, '/dashboard/editorial')); await idle(page);
            out.dashAfter = await frame(page).then((f) => ({stylesheets: f.stylesheets, eidos: f.eidos}));
            await L.snap(page, '18-A-dashboard-after');
            await openTab(page, app, A, 'appearance', 'theme');
            out.settingsAfter = await frame(page).then((f) => ({stylesheets: f.stylesheets}));
            await page.goto(ctxUrl(app, A, `/workflow/index/${st.itemA}/5`)).catch(() => {}); await idle(page);
            await L.snap(page, '19-A-workflow-after');
            // the visitor's pages
            out.home = await visit(v.page, ctxUrl(app, A, ''), '20-A-home-eidos');
            out.article = await visit(v.page, article(A, st.itemA), '21-A-article-eidos');
            out.themeRows = sql(app, `select setting_name, left(setting_value, 120) from plugin_settings where plugin_name='eidostheme' and context_id=${st.idA} order by 1`);
            out.dialogs = dialogs;
            record('22-choose', out);
            log('choose', JSON.stringify({save: out.save, home: {eidos: out.home.eidos, util: !!(out.home.header && out.home.header.utility)}, dash: [out.dashBefore, out.dashAfter], leave: out.leaveDialogs, afterLeave: out.afterLeave}));
        } finally { await close(); await v.close(); }
    }

    /** Tick the option whose label starts with `re` inside the field labelled `fieldRe`. */
    async function pick(panel, fieldRe, re, {check = true} = {}) {
        const f = fieldByLabel(panel, fieldRe);
        const boxes = f.locator('input[type=radio], input[type=checkbox]');
        const n = await boxes.count();
        for (let i = 0; i < n; i++) {
            const b = boxes.nth(i);
            const lab = await b.evaluate((el) => (el.closest('label') ? el.closest('label').innerText : (el.labels && el.labels[0] ? el.labels[0].innerText : ''))).catch(() => '');
            if (re.test(lab.replace(/\s+/g, ' ').trim())) {
                if (check) await b.check(); else await b.uncheck();
                return lab.replace(/\s+/g, ' ').trim().slice(0, 80);
            }
        }
        throw new Error(`no option ${re} in ${fieldRe}`);
    }
    /** Fill a colour field's hex box. */
    async function colour(panel, fieldRe, value) {
        const f = fieldByLabel(panel, fieldRe);
        const box = f.locator('input[type=text], input:not([type])').first();
        await box.click();
        await box.fill(value);
        await box.press('Enter').catch(() => {});
        await box.blur().catch(() => {});
        await sleep(400);
        return f.locator('input').evaluateAll((els) => els.map((e) => `${e.type}:${e.value}`));
    }
    async function managerOnTheme(page, ctx, user) {
        await signIn(page, user);
        const panel = await openTab(page, app, ctx, 'appearance', 'theme');
        await panel.locator('.pkpFormField').first().waitFor({timeout: T});
        return panel;
    }
    async function reopenTheme(page, ctx) {
        const panel = await openTab(page, app, ctx, 'appearance', 'theme');
        await panel.locator('.pkpFormField').first().waitFor({timeout: T});
        return panel;
    }
    const HEADERS = [['default', /^Default$/], ['boxed', /^Boxed Layout/], ['line', /^One Line/]];
    const POSITIONS = [['above', /^Above Header/], ['behind', /^Behind Header/], ['below', /^Below Header/], ['none', /^Don't show/]];

    // ---- roles: Actors rows 1–2, td2 -----------------------------------------
    if (on('roles')) {
        const out = {};
        for (const [lvl, ctx, user] of [['editor', E, `${E}e`], ['productionEditor', P, `${P}p`]]) {
            const {page, close} = await launch(app);
            try {
                const r = {};
                await signIn(page, user);
                await openPlugins(page, app, ctx);
                r.rows = await themeRows(page);
                r.tick = await pressBox(page, EIDOS_ROW);
                await L.snap(page, `30-${lvl}-plugins-ticked`, {r});
                const panel = await reopenTheme(page, ctx);
                r.select = await themeSelect(panel);
                await chooseTheme(panel, 'Eidos');
                r.fields = brief(await formFields(panel));
                r.save = await saveForm(page, panel);
                await L.snap(page, `31-${lvl}-theme-saved`, {r});
                const p2 = await reopenTheme(page, ctx);
                r.afterReload = await themeSelect(p2);
                out[lvl] = r;
                log('roles', lvl, JSON.stringify({rows: r.rows, tick: r.tick.after, sel: r.select, save: [r.save.status, r.save.saved], reload: r.afterReload.value}));
            } finally { await close(); }
        }
        for (const [lvl, user] of [['sectionEditor', `${A}s`], ['reader', `${A}r`]]) {
            const {page, close} = await launch(app);
            try {
                await signIn(page, user);
                const resp = await page.goto(ctxUrl(app, A, '/management/settings/website')).catch(() => null);
                await idle(page);
                const s = await L.snap(page, `32-${lvl}-website-settings`);
                out[lvl] = {status: resp && resp.status(), url: page.url(), h1: flat(s.text && s.text.main, 200), pluginsTab: await page.locator('#plugins-button').count()};
                log('roles', lvl, JSON.stringify(out[lvl]));
            } finally { await close(); }
        }
        // the Site Administrator: the journal's Settings Wizard
        {
            const {page, close} = await launch(app);
            try {
                await signIn(page, 'admin', {password: 'admin'});
                const resp = await page.goto(app.url(`/index.php/index/en/admin/wizard/${st.idP}`)).catch(() => null);
                await idle(page);
                const r = {status: resp && resp.status(), url: page.url()};
                r.tabs = await page.locator('[role="tab"]').allInnerTexts().catch(() => []);
                await L.snap(page, '33-admin-wizard-landing', {r});
                const ap = page.locator('#appearance-button').first();
                if (await ap.count()) {
                    await ap.click(); await idle(page); await sleep(500);
                    const combo = page.getByRole('combobox', {name: 'Theme'}).first();
                    r.select = {value: await combo.inputValue().catch(() => null), options: await combo.locator('option').allInnerTexts().catch(() => [])};
                    const wp = page.locator('[role="tabpanel"]#appearance').first();
                    r.fields = brief(await formFields(wp));
                    await L.snap(page, '34-admin-wizard-theme', {r});
                    // "Save" there, on a journal whose theme is Eidos: what the journal keeps
                    r.themeBefore = sql(app, `select setting_value from journal_settings where journal_id=${st.idP} and setting_name='themePluginPath'`);
                    r.wizardSave = await saveForm(page, wp);
                    r.themeAfter = sql(app, `select setting_value from journal_settings where journal_id=${st.idP} and setting_name='themePluginPath'`);
                    const vv = await launch(app);
                    try { r.publicAfter = await visit(vv.page, ctxUrl(app, P, ''), '34b-P-home-after-wizard-save').then((f) => ({eidos: f.eidos, defaultTheme: f.defaultTheme})); } finally { await vv.close(); }
                }
                const pl = page.locator('#plugins-button').first();
                if (await pl.count()) {
                    await pl.click(); await idle(page);
                    await page.locator(L.GRID).first().locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
                    r.wizardRows = await themeRows(page);
                    await L.snap(page, '35-admin-wizard-plugins', {rows: r.wizardRows});
                }
                out.admin = r;
                log('roles admin', JSON.stringify({status: r.status, tabs: r.tabs, sel: r.select, fields: r.fields, rows: r.wizardRows, before: r.themeBefore, save: r.wizardSave, after: r.themeAfter, pub: r.publicAfter}));
            } finally { await close(); }
        }
        record('36-roles', out);
    }

    // ---- back: Rule 4, td8 ---------------------------------------------------
    if (on('back')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            let panel = await managerOnTheme(page, A, mA);
            out.pickHeader = await pick(panel, /^Header/, /^One Line/);
            out.untick = await pick(panel, /Homepage Blocks/, /^Current Issue \(Table of Contents\)/, {check: false});
            out.tick = await pick(panel, /Homepage Blocks/, /^Search/);
            out.save1 = await saveForm(page, panel);
            out.home1 = await visit(v.page, ctxUrl(app, A, ''), '40-A-home-eidos-oneline');
            panel = await reopenTheme(page, A);
            await chooseTheme(panel, 'Default Theme');
            out.defaultFieldsShown = await formFields(panel);
            out.save2 = await saveForm(page, panel);
            await L.snap(page, '41-A-default-saved', {fields: out.defaultFieldsShown, save: out.save2});
            out.home2 = await visit(v.page, ctxUrl(app, A, ''), '42-A-home-default-again');
            panel = await reopenTheme(page, A);
            out.defaultFieldsReload = await formFields(panel);
            await chooseTheme(panel, 'Eidos');
            out.eidosAgainUnsaved = await formFields(panel);
            await L.snap(page, '43-A-eidos-chosen-again-unsaved', {fields: out.eidosAgainUnsaved});
            out.save3 = await saveForm(page, panel);
            panel = await reopenTheme(page, A);
            out.eidosAgainReload = await formFields(panel);
            await L.snap(page, '44-A-eidos-again-reload', {fields: out.eidosAgainReload});
            out.home3 = await visit(v.page, ctxUrl(app, A, ''), '45-A-home-eidos-again');
            // put "Header" back on Default for the later phases
            await pick(panel, /^Header/, /^Default$/);
            out.save4 = await saveForm(page, panel);
            const pl = (() => { try { return JSON.parse(fs.readFileSync(path.join(outDir(), `07-plugins-${process.env.PROBE_RUN ? process.env.PROBE_RUN + '-' : ''}ojs.json`), 'utf8')); } catch { return null; } })();
            const short = (ff) => brief(ff);
            out.compare = {defaultBefore: pl ? short(pl.defaultFields) : 'no 07-plugins record', defaultAfterGoingBack: short(out.defaultFieldsReload), eidosAgainUnsaved: short(out.eidosAgainUnsaved), eidosAgainReload: short(out.eidosAgainReload)};
            record('46-back', {...out, home1: {cls: out.home1.header && out.home1.header.cls, main: out.home1.main}, home2: {eidos: out.home2.eidos, defaultTheme: out.home2.defaultTheme}, home3: {cls: out.home3.header && out.home3.header.cls, main: out.home3.main}});
            log('back', JSON.stringify({home1: out.home1.header && out.home1.header.cls, home2: [out.home2.eidos, out.home2.defaultTheme], again: brief(out.eidosAgainUnsaved).slice(0, 9)}));
        } finally { await close(); await v.close(); }
    }

    // ---- brand: B gets a logo, a homepage image and a tagline, on Eidos ---------
    if (on('brand')) {
        const {page, close} = await launch(app);
        try {
            const out = {};
            await signIn(page, mB);
            let panel = await openTab(page, app, B, 'appearance', 'appearance-setup');
            out.logo = await uploadImage(page, panel, 'pageHeaderLogoImage', PNG, 'K1 logo alternate text', 0);
            out.image = await uploadImage(page, panel, 'homepageImage', PNG, 'K1 homepage image alternate text', 1);
            out.saveSetup = await saveForm(page, panel);
            await L.snap(page, '50-B-setup-images', {out});
            panel = await reopenTheme(page, B);
            await chooseTheme(panel, 'Eidos');
            const tg = fieldByLabel(panel, /^Tagline/).locator('input[type=text]').first();
            await tg.fill('K1 tagline beside the logo');
            out.saveTheme = await saveForm(page, panel);
            await L.snap(page, '51-B-eidos-tagline', {save: out.saveTheme});
            out.stored = sql(app, `select setting_name, left(setting_value, 160) from journal_settings where journal_id=${st.idB} and setting_name in ('pageHeaderLogoImage','homepageImage') order by 1`);
            record('52-brand', out);
            log('brand', JSON.stringify({logo: out.logo, image: out.image, setup: [out.saveSetup.status, out.saveSetup.saved], theme: [out.saveTheme.status, out.saveTheme.saved], stored: out.stored}));
        } finally { await close(); }
    }

    /** Hover the primary menu's "About" item and read the drop-down. */
    async function aboutDropdown(page) {
        const item = page.locator('.header-desktop-nav-main').getByRole('button', {name: /^About/}).first();
        const link = page.locator('.header-desktop-nav-main').getByRole('link', {name: /^About$/}).first();
        const it = (await item.count()) ? item : link;
        if (!(await it.count())) return {found: false};
        await it.hover(); await sleep(700);
        const r = await page.evaluate(() => {
            const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight) && getComputedStyle(el).visibility !== 'hidden');
            const nav = document.querySelector('.header-desktop-nav-main');
            return {open: [...nav.querySelectorAll('a')].filter(vis).map((a) => a.innerText.trim()), expanded: [...nav.querySelectorAll('[aria-expanded]')].map((b) => `${b.innerText.trim()}=${b.getAttribute('aria-expanded')}`)};
        });
        await page.mouse.move(5, 800); await sleep(400);
        return {found: true, tag: await it.evaluate((e) => e.tagName), ...r};
    }

    // ---- header: Rules 6–8, td10, td11, A2, A3, A11 -----------------------------
    if (on('header')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            let panel = await managerOnTheme(page, B, mB);
            for (const [hk, hre] of HEADERS) {
                for (const [pk, pre] of POSITIONS) {
                    panel = await reopenTheme(page, B);
                    await pick(panel, /^Header/, hre);
                    await pick(panel, /Homepage Image Position/, pre);
                    const save = await saveForm(page, panel);
                    const home = await visit(v.page, ctxUrl(app, B, ''), `60-B-home-${hk}-${pk}`);
                    const art = await visit(v.page, article(B, st.itemB), `61-B-article-${hk}-${pk}`);
                    const r = {save: [save.status, save.saved], home: {header: home.header, elsewhere: home.homepageImageElsewhere}, article: {header: art.header, elsewhere: art.homepageImageElsewhere}};
                    if (pk === 'above') {
                        await v.page.goto(ctxUrl(app, B, '')); await idle(v.page);
                        r.dropdown = await aboutDropdown(v.page);
                        r.logoAria = await v.page.locator('.header-desktop-context').ariaSnapshot().catch((e) => flat(e.message, 100));
                        r.logoAx = await axExposure(v.page, '.header-desktop-context').catch((e) => flat(e.message, 100));
                        await loc(v.page, `Eidos header (${hk}): the logo image`, v.page.locator('img.header-desktop-logo'));
                        await loc(v.page, `Eidos header (${hk}): primary menu`, v.page.locator('.header-desktop-nav-main'));
                        await loc(v.page, `Eidos header (${hk}): identifiers`, v.page.locator('.header-desktop-pubids'));
                        await loc(v.page, `Eidos header (${hk}): tagline`, v.page.locator('.header-desktop-tagline'));
                    }
                    out[`${hk}-${pk}`] = r;
                    const h = home.header || {};
                    log('header', hk, pk, JSON.stringify({rows: (h.rows || []).map((x) => [x.box && x.box.y, x.text.slice(0, 80)]), tagline: h.tagline && h.tagline.visible, pubids: h.pubidItems, logo: h.logo, above: h.above.length, behind: h.behind.length, below: h.below.length, elsewhere: home.homepageImageElsewhere.length, artAbove: art.header && art.header.above.length, artBelow: art.header && art.header.below.length, artBehind: art.header && art.header.behind.length}));
                }
            }
            // back to Default / Above Header
            panel = await reopenTheme(page, B);
            await pick(panel, /^Header/, /^Default$/);
            await pick(panel, /Homepage Image Position/, /^Above Header/);
            out.restore = await saveForm(page, panel);
            record('62-header', out);
        } finally { await close(); await v.close(); }
    }

    // ---- noLogo: Rules 6–8 at the other end (no logo, no homepage image), td10 ---
    if (on('noLogo')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            let panel = await managerOnTheme(page, A, mA);
            const tg = fieldByLabel(panel, /^Tagline/).locator('input[type=text]').first();
            await tg.fill('K1 tagline with no logo');
            await saveForm(page, panel);
            for (const [hk, hre] of HEADERS) {
                for (const [pk, pre] of [['above', /^Above Header/], ['below', /^Below Header/]]) {
                    panel = await reopenTheme(page, A);
                    await pick(panel, /^Header/, hre);
                    await pick(panel, /Homepage Image Position/, pre);
                    const save = await saveForm(page, panel);
                    const home = await visit(v.page, ctxUrl(app, A, ''), `63-A-home-nologo-${hk}-${pk}`);
                    out[`${hk}-${pk}`] = {save: [save.status, save.saved], header: home.header, elsewhere: home.homepageImageElsewhere};
                    const h = home.header || {};
                    log('noLogo', hk, pk, JSON.stringify({rows: (h.rows || []).map((x) => [x.box && x.box.y, x.text.slice(0, 80)]), name: h.name && h.name.text, tagline: h.tagline, pubids: h.pubidItems, imgs: h.allImgs.length}));
                }
            }
            panel = await reopenTheme(page, A);
            await pick(panel, /^Header/, /^Default$/);
            await pick(panel, /Homepage Image Position/, /^Above Header/);
            await saveForm(page, panel);
            record('64-nologo', out);
        } finally { await close(); await v.close(); }
    }

    // ---- account: Rule 9, td12 -------------------------------------------------
    if (on('account')) {
        const v = await launch(app);
        try {
            const out = {};
            const page = v.page;
            const openAccount = async (name) => {
                const trig = page.locator('.header-utility-menu-icon').first();
                await trig.click(); await sleep(700);
                const r = await page.evaluate(() => {
                    const c = document.querySelector('.header-utility-menu .menu-dropdowns-content, .header-utility-menu [data-state="open"]');
                    const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight));
                    const content = [...document.querySelectorAll('.header-utility-menu .user-options')].find(vis);
                    return content ? {text: content.innerText.replace(/\s+/g, ' ').trim(), links: [...content.querySelectorAll('a')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), selected: a.className.includes('selected')}))} : {none: true, c: !!c};
                });
                await L.snap(page, name, {dropdown: r});
                return r;
            };
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            out.trigger = {aria: await page.locator('.header-utility-menu-icon').first().getAttribute('aria-label'), search: await page.locator('.header-utility-menu').getByRole('link', {name: /Search/}).first().getAttribute('href').catch(() => null)};
            await loc(page, 'Eidos header: the account (person) button', page.locator('.header-utility-menu-icon'));
            await loc(page, 'Eidos header: "Search" link', page.locator('.header-utility-menu').getByRole('link', {name: /Search/}));
            out.signedOut = await openAccount('70-B-account-signed-out');
            // press "Français"
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            await page.locator('.header-utility-menu-icon').first().click(); await sleep(700);
            const fr = page.locator('.header-utility-menu .user-options').getByRole('link', {name: /fran/i}).first();
            out.frLink = await fr.count();
            if (out.frLink) {
                await fr.click(); await page.waitForLoadState('load'); await idle(page);
                out.afterFrench = {url: page.url(), lang: await page.evaluate(() => document.documentElement.lang), raw: await rawKeys(page)};
                await L.snap(page, '71-B-after-francais', {afterFrench: out.afterFrench});
                out.signedOutFr = await openAccount('72-B-account-french');
                await page.locator('.header-utility-menu-icon').first().click(); await sleep(700);
                const en = page.locator('.header-utility-menu .user-options').getByRole('link', {name: /English|anglais/i}).first();
                if (await en.count()) { await en.click(); await page.waitForLoadState('load'); await idle(page); }
                out.afterEnglish = {url: page.url(), lang: await page.evaluate(() => document.documentElement.lang)};
            }
            // the "Search" link
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            await page.locator('.header-utility-menu').getByRole('link', {name: /Search/}).first().click();
            await page.waitForLoadState('load'); await idle(page);
            out.searchLanded = page.url();
            // the "Login or Register" link
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            await page.locator('.header-utility-menu-icon').first().click(); await sleep(600);
            const lr = page.locator('.header-utility-menu .user-options').getByRole('link', {name: 'Login or Register'}).first();
            if (await lr.count()) { await lr.click(); await page.waitForLoadState('load'); await idle(page); out.loginLanded = page.url(); }
            // signed in
            await signIn(page, mB);
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            out.signedIn = await openAccount('73-B-account-signed-in');
            // narrow window, signed in
            await page.setViewportSize({width: 390, height: 844});
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            const fNarrow = await frame(page);
            out.narrowSignedIn = {mobile: fNarrow.mobile, desktopVisible: fNarrow.header && fNarrow.header.box, skip: fNarrow.skipLinks, bodyClass: fNarrow.bodyClass};
            await L.snap(page, '74-B-narrow-signed-in', {f: out.narrowSignedIn});
            await signOut(page);
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            const f2 = await frame(page);
            out.narrow = {mobile: f2.mobile, desktop: f2.header && f2.header.box, skip: f2.skipLinks, bodyClass: f2.bodyClass, bodyFont: f2.bodyColour.font};
            out.buttonAx = await axExposure(page, '.header-mobile-button').catch((e) => flat(e.message, 100));
            out.buttonAria = await page.locator('.header-mobile-button').ariaSnapshot().catch(() => null);
            await L.snap(page, '75-B-narrow-signed-out', {f: out.narrow});
            await loc(page, 'Eidos narrow header: the menu button', page.locator('.header-mobile-button'));
            await page.locator('.header-mobile-button').click(); await sleep(800);
            out.panel = await page.evaluate(() => {
                const d = document.getElementById('header-mobile-dropdown');
                const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight) && getComputedStyle(el).visibility !== 'hidden');
                return d ? {open: d.dataset.open, visible: vis(d), text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 600), search: !!d.querySelector('input[type=search]'), searchPlaceholder: (d.querySelector('input[type=search]') || {}).placeholder, close: [...d.querySelectorAll('button')].map((b) => ({text: b.innerText.trim(), visible: vis(b)})), bodyClass: document.body.className, expanded: document.querySelector('.header-mobile-button').getAttribute('aria-expanded'), focused: document.activeElement && (document.activeElement.outerHTML || '').slice(0, 120)} : null;
            });
            await L.snap(page, '76-B-narrow-menu-open', {panel: out.panel});
            // "Close" for keyboard users: focus and Enter
            const cl = page.locator('#header-mobile-dropdown [data-mobile-menu-close]').first();
            if (await cl.count()) {
                await cl.focus(); await page.keyboard.press('Enter'); await sleep(600);
                out.afterClose = await page.evaluate(() => ({open: document.getElementById('header-mobile-dropdown').dataset.open, bodyClass: document.body.className, font: getComputedStyle(document.body).fontFamily}));
            }
            await L.snap(page, '77-B-narrow-menu-closed', {afterClose: out.afterClose});
            // the narrow skip link to the menu: press the mobile one alone
            await page.goto(ctxUrl(app, B, '')); await idle(page);
            const sk = page.locator('a.skip-link-mobile-only').first();
            out.narrowSkipLink = {count: await sk.count(), href: await sk.getAttribute('href').catch(() => null), targetExists: await page.evaluate(() => !!document.getElementById('header-mobile-dropdown-button'))};
            if (out.narrowSkipLink.count) {
                await sk.focus(); await page.keyboard.press('Enter'); await sleep(500);
                out.narrowSkipNav = await page.evaluate(() => ({url: location.href, focused: (document.activeElement.outerHTML || '').slice(0, 120)})).catch((e) => ({error: flat(e.message, 100)}));
            }
            record('78-account', out);
            log('account', JSON.stringify({trigger: out.trigger, so: out.signedOut, fr: out.afterFrench && [out.afterFrench.lang, out.afterFrench.raw.length], si: out.signedIn, panel: out.panel, close: out.afterClose, skip: [out.narrowSkipLink, out.narrowSkipNav]}));
        } finally { await v.close(); }
    }

    // ---- frame: Rule 5, td9, A13 ------------------------------------------------
    if (on('frame')) {
        const v = await launch(app);
        try {
            const out = {};
            const page = v.page;
            for (const [k, u] of [['home', ctxUrl(app, B, '')], ['article', article(B, st.itemB)], ['about', ctxUrl(app, B, '/about')], ['announcement', ctxUrl(app, B, `/announcement/view/${st.annB}`)], ['announcements', ctxUrl(app, B, '/announcement')], ['issue', ctxUrl(app, B, `/issue/view/${st.issueB}`)]]) {
                const f = await visit(page, u, `80-B-frame-${k}`);
                const tabs = [];
                await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0); });
                for (let i = 0; i < 5; i++) {
                    await page.keyboard.press('Tab'); await sleep(150);
                    tabs.push(await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return {text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60), href: a.getAttribute('href'), onScreen: r.width > 2 && r.height > 2 && r.top >= 0, el: (a.outerHTML || '').replace(/\s+/g, ' ').slice(0, 160)}; }));
                }
                out[k] = {title: f.title, h1: f.h1, skipLinks: f.skipLinks, tabs, header: !!f.header, footer: !!f.footer, main: !!f.main};
                log('frame', k, JSON.stringify({title: f.title, h1: f.h1, tabs: tabs.map((t) => t.text)}));
            }
            await shot(page, '81-B-after-tabs').catch(() => {});
            // the home page reached through the header's logo link
            await page.goto(article(B, st.itemB)); await idle(page);
            await page.locator('.header-desktop-context a').first().click(); await page.waitForLoadState('load'); await idle(page);
            out.homeViaLogo = {url: page.url(), title: await page.title()};
            await L.snap(page, '80b-B-home-via-logo-link', {homeViaLogo: out.homeViaLogo});
            log('frame home via logo', JSON.stringify(out.homeViaLogo));
            record('82-frame', out);
        } finally { await v.close(); }
    }

    // ---- colours: Rule 10, td13, A4 ------------------------------------------
    if (on('colours')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            const read = async (name) => {
                const f = await visit(v.page, ctxUrl(app, B, ''), name);
                const parts = await v.page.evaluate(() => {
                    const cs = (el) => (el ? {bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color} : null);
                    const q = (s) => document.querySelector(s);
                    const blk = [...document.querySelectorAll('.homepage-blocks > *')].map((b) => ({cls: String(b.className).slice(0, 60), ...cs(b), heading: cs(b.querySelector('h2,h3'))}));
                    const btn = [...document.querySelectorAll('main a[class*="button"], main .button, main button, .homepage-blocks a[class*="btn"], .homepage-blocks a[class*="button"]')].slice(0, 3).map((b) => ({text: b.innerText.trim().slice(0, 30), cls: String(b.className).slice(0, 50), ...cs(b)}));
                    const link = [...document.querySelectorAll('main a')].filter((a) => !/button|btn/.test(a.className)).slice(0, 2).map((a) => ({text: a.innerText.trim().slice(0, 30), ...cs(a)}));
                    return {header: cs(q('header.header-desktop')), headerInner: cs(q('.header-desktop-inner')), headerName: cs(q('.header-desktop-name, .header-desktop-tagline')), navLink: cs(q('.header-desktop-nav-main a')), footer: cs(q('footer.footer')), footerName: cs(q('.footer-name')), footerLink: cs(q('.footer a')), body: cs(document.body), main: cs(q('main')), blocks: blk.slice(0, 5), buttons: btn, links: link};
                });
                return {parts, vars: f.cssVars, inline: f.inlineBodyStyle};
            };
            let panel = await managerOnTheme(page, B, mB);
            out.default = await read('90-B-colours-default');
            out.setDark = await colour(panel, /^Primary Color/, '#1E1E1E');
            out.saveDark = await saveForm(page, panel);
            out.dark = await read('91-B-colours-primary-1E1E1E');
            panel = await reopenTheme(page, B);
            out.reloadDark = brief(await formFields(panel)).filter((x) => /Color/.test(x));
            out.setWhite = await colour(panel, /^Primary Color/, '#FFFFFF');
            out.saveWhite = await saveForm(page, panel);
            out.white = await read('92-B-colours-primary-FFFFFF');
            panel = await reopenTheme(page, B);
            await colour(panel, /^Primary Color/, '#F4F1EA');
            out.setAccentLight = await colour(panel, /^Accent Color/, '#F5E663');
            out.saveAccent = await saveForm(page, panel);
            out.accentLight = await read('93-B-colours-accent-light');
            panel = await reopenTheme(page, B);
            await colour(panel, /^Accent Color/, '#2B2B2A');
            await pick(panel, /Color Options Mode/, /^Advanced Mode/);
            out.advancedFields = await formFields(panel);
            await L.snap(page, '94-B-advanced-mode-fields', {fields: out.advancedFields});
            out.saveAdv = await saveForm(page, panel);
            out.advanced = await read('95-B-colours-advanced-defaults');
            panel = await reopenTheme(page, B);
            out.advancedReload = brief(await formFields(panel)).filter((x) => /Color/.test(x));
            await pick(panel, /Color Options Mode/, /^Simple Mode/);
            out.saveBack = await saveForm(page, panel);
            record('96-colours', out);
            const sh = (r) => ({header: r.parts.header, headerName: r.parts.headerName, nav: r.parts.navLink, footer: r.parts.footer, footerName: r.parts.footerName, body: r.parts.body, blocks: r.parts.blocks.slice(0, 2), buttons: r.parts.buttons, links: r.parts.links});
            log('colours default', JSON.stringify(sh(out.default)));
            log('colours dark', JSON.stringify(sh(out.dark)));
            log('colours white', JSON.stringify(sh(out.white)));
            log('colours accentLight', JSON.stringify(sh(out.accentLight)));
            log('colours advanced', JSON.stringify(sh(out.advanced)), JSON.stringify(out.advancedReload));
        } finally { await close(); await v.close(); }
    }

    // ---- width: Rule 11, td14 ------------------------------------------------
    if (on('width')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            await v.page.setViewportSize({width: 2560, height: 1200});
            let panel = await managerOnTheme(page, B, mB);
            out.fontFields = (await formFields(panel)).fields.filter((f) => /Font/.test(f.label || '')).map((f) => f.label);
            for (const [k, re] of [['full', /^Full Width/], ['fixed', /^Fixed Width/]]) {
                panel = await reopenTheme(page, B);
                await pick(panel, /^Site Width/, re);
                const save = await saveForm(page, panel);
                const f = await visit(v.page, ctxUrl(app, B, ''), `100-B-width-${k}`);
                const w = await v.page.evaluate(() => {
                    const r = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return {x: Math.round(b.x), w: Math.round(b.width)}; };
                    return {header: r('header.header-desktop'), headerInner: r('.header-desktop-inner-content'), headerRow: r('.header-desktop-row'), nav: r('.header-desktop-nav-main'), footer: r('footer.footer'), footerInner: r('.footer-inner'), main: r('main'), body: document.body.className};
                });
                out[k] = {save: [save.status, save.saved], w, font: f.bodyColour.font, h1Font: f.h1Font, buttonFont: f.buttonFont, loaded: f.loadedFonts};
                if (k === 'fixed') {
                    // the narrow menu opened and closed, then the window widened again: does "Fixed Width" still hold?
                    await v.page.setViewportSize({width: 390, height: 844}); await sleep(400);
                    await v.page.locator('.header-mobile-button').click(); await sleep(600);
                    await v.page.locator('#header-mobile-dropdown [data-mobile-menu-close]').first().focus();
                    await v.page.keyboard.press('Enter'); await sleep(600);
                    await v.page.setViewportSize({width: 2560, height: 1200}); await sleep(600);
                    out.fixedAfterMenu = await v.page.evaluate(() => { const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return {x: Math.round(b.x), w: Math.round(b.width)}; }; return {header: r('header.header-desktop'), footer: r('footer.footer'), body: document.body.className}; });
                    await shot(v.page, '100b-B-width-fixed-after-narrow-menu').catch(() => {});
                    log('width fixed after narrow menu', JSON.stringify(out.fixedAfterMenu));
                }
                log('width', k, JSON.stringify(out[k]));
            }
            panel = await reopenTheme(page, B);
            await pick(panel, /^Site Width/, /^Full Width/);
            await saveForm(page, panel);
            // is a Google Fonts plugin installed?
            await openPlugins(page, app, B);
            out.googleFonts = await page.locator(L.GRID).first().locator('tr.gridRow').filter({hasText: /Google Font/i}).count();
            record('101-width', out);
            log('width fonts', JSON.stringify({fontFields: out.fontFields, googleFonts: out.googleFonts}));
        } finally { await close(); await v.close(); }
    }

    // ---- footer: Rule 12, td15, A7, A8 ---------------------------------------
    if (on('footer')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            const pages = [['home', ctxUrl(app, B, '')], ['article', article(B, st.itemB)], ['about', ctxUrl(app, B, '/about')], ['issue', ctxUrl(app, B, `/issue/view/${st.issueB}`)], ['archive', ctxUrl(app, B, '/issue/archive')], ['search', ctxUrl(app, B, '/search/search')], ['login', ctxUrl(app, B, '/login')]];
            out.aboutSystem = {};
            for (const [k, u] of pages) {
                const f = await visit(v.page, u, `110-B-footer-${k}`);
                out.aboutSystem[k] = f.aboutSystemLinks;
                if (k === 'home' || k === 'article') out[k] = f.footer;
            }
            // the reveal control
            await v.page.goto(ctxUrl(app, B, '')); await idle(v.page);
            const d = v.page.locator('.footer-description').first();
            out.reveal = await d.evaluate((el) => ({cls: el.className, h: el.clientHeight, sh: el.scrollHeight, maxH: getComputedStyle(el).maxHeight, overflow: getComputedStyle(el).overflow, buttons: [...el.parentElement.querySelectorAll('button, .reveal-link')].map((b) => b.innerText.trim())}));
            // targets of the footer's links
            out.targets = {};
            for (const name of ['Privacy Policy', 'Contact']) {
                await v.page.goto(ctxUrl(app, B, '')); await idle(v.page);
                const a = v.page.locator('footer .footer-links').getByRole('link', {name, exact: true}).first();
                if (await a.count()) { await a.click(); await v.page.waitForLoadState('load'); await idle(v.page); out.targets[name] = {url: v.page.url(), title: await v.page.title()}; await L.snap(v.page, `111-B-footer-${name.replace(/\s/g, '')}`); }
            }
            await v.page.goto(ctxUrl(app, B, '')); await idle(v.page);
            out.btmLinks = await v.page.locator('footer .footer-btm a').evaluateAll((as) => as.map((a) => ({text: a.innerText.trim() || a.textContent.trim(), href: a.getAttribute('href')})));
            await loc(v.page, 'Eidos footer: the policy links', v.page.locator('footer .footer-links a'));
            await loc(v.page, 'Eidos footer: the last line', v.page.locator('footer .footer-btm-text'));
            await loc(v.page, 'Eidos footer: the Sidebar blocks', v.page.locator('footer .footer-sidebar'));
            // a Page Footer set: which text shows
            await signIn(page, mB);
            const panel = await openTab(page, app, B, 'appearance', 'appearance-setup');
            const fr = panel.locator('iframe[id*="pageFooter"][id*="en"]').first();
            out.footerFrame = await fr.count();
            if (out.footerFrame) {
                await page.waitForFunction((el) => el.contentDocument && el.contentDocument.body && el.contentDocument.body.getAttribute('contenteditable') === 'true', await fr.elementHandle(), {timeout: T}).catch(() => {});
                await fr.contentFrame().locator('body').click();
                await fr.contentFrame().locator('body').pressSequentially('K1 page footer text');
                await sleep(400);
                out.saveFooter = await saveForm(page, panel);
            }
            const f2 = await visit(v.page, ctxUrl(app, B, ''), '112-B-footer-with-page-footer');
            out.withPageFooter = f2.footer;
            record('113-footer', out);
            log('footer', JSON.stringify({home: out.home && {kids: out.home.kids.map((k) => k.text.slice(0, 60)), policy: out.home.policy, meta: out.home.metadata, sidebar: out.home.sidebar, btm: out.home.btm, desc: out.home.description}, reveal: out.reveal, targets: out.targets, about: out.aboutSystem, pf: out.withPageFooter && out.withPageFooter.description}));
        } finally { await close(); await v.close(); }
    }

    // ---- menus: Settings bullet 18, Rule 12's "policy" area --------------------
    if (on('menus')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            const openNav = async (ctx) => {
                await page.goto(ctxUrl(app, ctx, '/management/settings/website#setup/navigationMenus')); await idle(page);
                await page.locator('table[id^="component-grid-navigationmenus-navigationmenusgrid-"]').first().waitFor({timeout: T});
                await idle(page); await sleep(400);
            };
            const win = () => page.locator('[role="dialog"]:visible').filter({has: page.locator('[data-cy="navigation-menu-editor"]')}).first();
            const openMenu = async (title) => {
                await page.locator('table[id^="component-grid-navigationmenus-navigationmenusgrid-"]:visible').first().getByRole('link', {name: title, exact: true}).first().click();
                await page.locator('[data-cy="navigation-menu-editor"]:visible').first().waitFor({timeout: T});
                await idle(page); await sleep(600);
            };
            const areas = async () => win().locator('select[name="areaName"]').evaluate((sel) => ({value: sel.value, options: [...sel.options].map((o) => `${o.value}=${o.text}`)}));
            // control: the Default Theme's areas on publicknowledge, read only (Cancel)
            await signIn(page, 'manager.maya');
            await openNav('publicknowledge');
            await openMenu('User Navigation Menu');
            out.defaultThemeAreas = await areas();
            await win().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(500);
            await signIn(page, mB);
            await openNav(B);
            await openMenu('User Navigation Menu');
            out.eidosAreas = await areas();
            await L.snap(page, '115-B-user-menu-window', {areas: out.eidosAreas});
            await win().locator('select[name="areaName"]').selectOption('policy');
            await win().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page);
            const f = await visit(v.page, ctxUrl(app, B, ''), '116-B-footer-user-menu-in-policy');
            out.withPolicyMenu = {policy: f.footer && f.footer.policy, menus: f.footer && f.footer.menus, header: f.header && f.header.utility};
            await openNav(B);
            await openMenu('User Navigation Menu');
            await win().locator('select[name="areaName"]').selectOption('user');
            await win().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page);
            const f2 = await visit(v.page, ctxUrl(app, B, ''), '117-B-footer-user-menu-back');
            out.back = {policy: f2.footer && f2.footer.policy, menus: f2.footer && f2.footer.menus};
            record('118-menus', out);
            log('menus', JSON.stringify(out));
        } finally { await close(); await v.close(); }
    }

    // ---- refuse: Fields preamble "None of the fields refuses a value" -------------
    if (on('refuse')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            let panel = await managerOnTheme(page, A, mA);
            await fieldByLabel(panel, /^Tagline/).locator('input[type=text]').first().fill('x'.repeat(600));
            await fieldByLabel(panel, /^How to Submit - Title/).locator('input[type=text]').first().fill('');
            out.typedColour = await colour(panel, /^Primary Color/, 'not a colour');
            out.save = await saveForm(page, panel);
            await L.snap(page, '119-A-odd-values-saved', {save: out.save});
            panel = await reopenTheme(page, A);
            out.reload = brief(await formFields(panel)).filter((x) => /Tagline|How to Submit - Title|Primary Color/.test(x)).map((x) => x.slice(0, 120));
            const f = await visit(v.page, ctxUrl(app, A, ''), '119b-A-home-odd-values');
            out.home = {status: f.status, vars: f.inlineBodyStyle.map((t) => t.slice(0, 200)), tagline: f.header && f.header.tagline};
            // restore
            await fieldByLabel(panel, /^Tagline/).locator('input[type=text]').first().fill('K1 tagline with no logo');
            await fieldByLabel(panel, /^How to Submit - Title/).locator('input[type=text]').first().fill('Submissions');
            await colour(panel, /^Primary Color/, '#F4F1EA');
            out.restore = await saveForm(page, panel);
            record('119c-refuse', out);
            log('refuse', JSON.stringify(out));
        } finally { await close(); await v.close(); }
    }

    // ---- preview: Actors row 5 (the preview notice for an unpublished version) --
    if (on('preview')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            const sub = await app.api.createSubmission({tag: `${B}y`, context: B, submitter: mB, title: `K1 unpublished ${B}`});
            out.sub = sub.submissionId;
            await signIn(page, mB);
            const f = await visit(page, article(B, sub.submissionId), '119d-B-preview-as-manager');
            out.manager = {status: f.status, eidos: f.eidos, notice: flat(await page.locator('.notice, [class*="notice"]').first().innerText().catch(() => null), 200), h1: f.h1};
            const g = await visit(v.page, article(B, sub.submissionId), '119e-B-preview-as-visitor');
            out.visitor = {status: g.status, title: g.title, h1: g.h1};
            record('119f-preview', out);
            log('preview', JSON.stringify(out));
        } finally { await close(); await v.close(); }
    }

    // ---- adminJournal: Actors rows 1–2 for the Site Administrator, in the journal's own Settings ----
    if (on('adminJournal')) {
        const {page, close} = await launch(app);
        try {
            const t = tag('u76k1s');
            const ctx = await app.api.createContext({tag: t, context: {name: `U76 K1 S ${t}`, acronym: 'K1S'}});
            const r = {ctx: t, id: ctx.contextId};
            await signIn(page, 'admin', {password: 'admin'});
            await openPlugins(page, app, t);
            r.rows = await themeRows(page);
            r.tick = await pressBox(page, EIDOS_ROW);
            const panel = await reopenTheme(page, t);
            r.select = await themeSelect(panel);
            await chooseTheme(panel, 'Eidos');
            r.save = await saveForm(page, panel);
            await L.snap(page, '119g-admin-journal-theme-saved', {r});
            r.reload = (await themeSelect(await reopenTheme(page, t))).value;
            record('119h-admin-journal', r);
            log('adminJournal', JSON.stringify({rows: r.rows.rows.map((x) => `${x.name}:${x.checked}`), tick: r.tick.after, sel: r.select.options, save: [r.save.status, r.save.saved], reload: r.reload}));
        } finally { await close(); }
    }

    // ---- access: Actors row 4, td3 --------------------------------------------
    if (on('access')) {
        const {page, close} = await launch(app);
        const v = await launch(app);
        try {
            const out = {};
            await signIn(page, mB);
            const aboutPages = [['about', '/about'], ['contact', '/about/contact'], ['submissions', '/about/submissions'], ['history', '/about/editorialHistory'], ['masthead', '/about/editorialMasthead']];
            out.eidos = {};
            for (const [k, p] of aboutPages) {
                await page.goto(ctxUrl(app, B, p)); await idle(page);
                await L.snap(page, `120-B-jm-${k}`);
                out.eidos[k] = await page.evaluate(() => [...document.querySelectorAll('a, button')].filter((a) => /^\s*Edit\b/.test(a.innerText)).map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')})));
            }
            // control: the Default Theme's About pages, as the seeded manager on publicknowledge (read only)
            const c = await launch(app);
            try {
                await signIn(c.page, 'manager.maya');
                out.defaultTheme = {};
                for (const [k, p] of aboutPages) {
                    await c.page.goto(ctxUrl(app, 'publicknowledge', p)); await idle(c.page);
                    out.defaultTheme[k] = await c.page.evaluate(() => [...document.querySelectorAll('a, button')].filter((a) => /^\s*Edit\b/.test(a.innerText)).map((a) => ({text: a.innerText.trim(), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')})));
                }
                await L.snap(c.page, '121-pk-default-about-control');
            } finally { await c.close(); }
            // C (sign-in required) and D (not enabled): choose Eidos, then a signed-out visit
            for (const [k, ctx] of [['restricted', C], ['disabled', D]]) {
                const save = await setEidos(page, ctx, `${ctx}m`);
                const f = await visit(v.page, ctxUrl(app, ctx, ''), `122-${k}-signed-out-home`);
                out[k] = {save: [save.status, save.saved], url: f.url, title: f.title, eidos: f.eidos, defaultTheme: f.defaultTheme, stylesheets: f.stylesheets, h1: f.h1, main: f.main, status: f.status};
                log('access', k, JSON.stringify({url: f.url, title: f.title, eidos: f.eidos, def: f.defaultTheme, h1: f.h1}));
            }
            record('123-access', out);
            log('access edit links', JSON.stringify({eidos: out.eidos, def: out.defaultTheme}));
        } finally { await close(); await v.close(); }
    }

    // ---- register: Fields "The registration form", fn-s -------------------------
    if (on('register')) {
        const v = await launch(app);
        try {
            const out = {};
            const readForm = async (ctx, name) => {
                await v.page.goto(ctxUrl(app, ctx, '/user/register')); await idle(v.page);
                const r = await v.page.evaluate(() => {
                    const form = document.querySelector('form#register, form.cmp_form, main form, form[action*="register"]');
                    if (!form) return {form: false};
                    const out = [];
                    for (const el of form.querySelectorAll('legend, h2, h3, fieldset > .label, label, input, select, textarea')) {
                        if (['LEGEND', 'H2', 'H3'].includes(el.tagName) || el.classList.contains('label')) out.push({heading: el.innerText.replace(/\s+/g, ' ').trim()});
                        else if (el.tagName === 'LABEL') out.push({label: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 80), for: el.getAttribute('for')});
                        else if (!['hidden', 'submit'].includes(el.type)) out.push({field: el.name, type: el.type || el.tagName.toLowerCase(), required: el.required || el.getAttribute('aria-required') === 'true'});
                    }
                    return {form: true, items: out};
                });
                await L.snap(v.page, name, {form: r});
                return r;
            };
            out.eidos = await readForm(B, '130-B-register-eidos');
            out.defaultTheme = await readForm('publicknowledge', '131-pk-register-default-control');
            record('132-register', out);
            log('register', JSON.stringify(out.eidos.items && out.eidos.items.filter((i) => i.heading || i.label).map((i) => i.heading ? `# ${i.heading}` : i.label)));
        } finally { await v.close(); }
    }

    // ---- site: Fields line 94 (the site's "Theme" tab is shorter), fn-u ----------
    if (on('site')) {
        const {page, close} = await launch(app);
        try {
            const out = {};
            await signIn(page, 'admin', {password: 'admin'});
            await openPlugins(page, app, null);
            out.rowsBefore = await themeRows(page);
            const wasOn = out.rowsBefore.rows && out.rowsBefore.rows.find((r) => r.id === EIDOS_ROW && r.checked);
            if (!wasOn) out.tick = await pressBox(page, EIDOS_ROW);
            const panel = await openTab(page, app, null, 'appearance', 'theme');
            await panel.locator('.pkpFormField').first().waitFor({timeout: T});
            out.select = await themeSelect(panel);
            if (out.select.value !== 'eidos') await chooseTheme(panel, 'Eidos');
            out.fields = await formFields(panel);
            await L.snap(page, '140-site-theme-eidos-unsaved', {fields: out.fields});
            // with Eidos ticked for the site: the Settings Wizard's "Theme" list of journal E (on Eidos)
            await page.goto(app.url(`/index.php/index/en/admin/wizard/${st.idE}`)); await idle(page);
            await page.locator('#appearance-button').first().click(); await idle(page); await sleep(500);
            const combo = page.getByRole('combobox', {name: 'Theme'}).first();
            out.wizardWithSiteEidos = {value: await combo.inputValue().catch(() => null), options: await combo.locator('option').allInnerTexts().catch(() => []), fields: brief(await formFields(page.locator('[role="tabpanel"]#appearance').first()))};
            await L.snap(page, '140b-wizard-E-site-eidos-ticked', {w: out.wizardWithSiteEidos});
            if (!wasOn) {
                await openPlugins(page, app, null);
                out.untick = await pressBox(page, EIDOS_ROW);
                out.rowsAfter = await themeRows(page);
            }
            record('141-site', out);
            log('site', JSON.stringify({labels: out.fields.fields.filter((f) => f.visible).map((f) => f.label), wizard: out.wizardWithSiteEidos, untick: out.untick && out.untick.after}));
        } finally { await close(); }
    }

    // what the server log gained over the run (errors, exceptions, 5xx)
    record('zz-serverlog', {lines: slog.since(slogFrom, {only: '/u76k1'}).filter((l) => !/plugin-gallery|PluginGallery/.test(l)).map((l) => flat(l, 400)).slice(0, 60)});
});
