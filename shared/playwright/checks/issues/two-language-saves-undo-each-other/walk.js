// Issue report docs/issues/U57-A16-two-language-saves-undo-each-other.md (U57 A16):
// two managers saving changes to one journal's "Languages" tab at the same
// moment; one change is lost and both are told it saved.
//
// No argument (the report's Steps): browser A as `rvaca` unticks French
// "Forms"; browser B as `admin` opens "Add/Remove Languages" and ticks
// "[ es ] Spanish"; A ticks French "Forms" and, while that save runs, B
// presses "Save"; both pages are reloaded. Records what each page showed
// and the lists as stored.
//
// `tabs`: the same Steps with browser B a second tab of browser A, one
// session (`rvaca` in both), for whether one person's two tabs meet it.
//
// `nb` (the fix trial's neighbour, one browser, `admin`): a French "Privacy
// Statement" typed and saved survives a French "Forms" untick and re-tick,
// and "Reload defaults" on French still puts the French default back.
//
// The install's server must run two requests at once (the report's
// precondition): start the dataset fleet's server with
// PHP_CLI_SERVER_WORKERS=2 (npm run probe-servers -- --stop/--start
// --dataset <n>). DELAY_MS (default 150) is how long after browser A's
// "Forms" save leaves that browser B presses "Save".
//
//   PROBE_FEATURE=issues-u57r9 PROBE_AGENT=u57r9 node bin/probe.js all shared/playwright/checks/issues/two-language-saves-undo-each-other/walk.js [nb]
const {forEachApp, launch, signIn, screen, shot, record, note, idle} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv.includes('nb') ? 'nb' : 'steps';
const TABS = process.argv.includes('tabs');
const DELAY_MS = Number(process.env.DELAY_MS || 150);
const CTX = 'publicknowledge';
const TEXT = 'Notre politique u57r9.';

async function snap(page, name, extra = {}) {
    let s;
    try {
        s = await screen(page);
    } catch (e) {
        s = {url: page.url(), error: L.flat(e.message, 200)};
    }
    Object.assign(s, extra);
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

async function steps(app) {
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const A = await launch(app);
    // `tabs`: browser B is a second tab of browser A, one session (rvaca in both).
    const B = TABS ? await (async () => { const page = await A.page.context().newPage(); return {page, close: () => page.close()}; })() : await launch(app);
    const pa = A.page;
    const pb = B.page;
    const savesA = L.watchSaves(pa);
    const savesB = L.watchSaves(pb);
    const out = {app: app.name, line: app.line, delayMs: DELAY_MS, tabs: TABS, start: L.storedLists(app)};
    try {
        // 1. Browser A: rvaca, Settings › Website › "Setup" › "Languages".
        await signIn(pa, 'rvaca', {contextPath: CTX});
        const tabA = new JournalLanguagesTab(pa, CTX, {locale: 'en'});
        await tabA.goto();
        out.s1 = await L.shownLists(pa);
        await snap(pa, 's1-a-languages', {lists: out.s1});

        // 2. Browser A: untick French "Forms".
        out.s2Response = (await tabA.pressWebsite('fr_CA', 'formLocale')).response.status();
        await L.sleep(500);
        out.s2 = {shown: await L.shownLists(pa), notices: await L.noticeText(pa), stored: L.storedLists(app)};
        await snap(pa, 's2-a-forms-unticked', {lists: out.s2});

        // 3. Browser B: admin, the same tab.
        if (!TABS) await signIn(pb, 'admin', {contextPath: CTX});
        const tabB = new JournalLanguagesTab(pb, CTX, {locale: 'en'});
        await tabB.goto();
        out.s3 = await L.shownLists(pb);
        await snap(pb, 's3-b-languages', {lists: out.s3});

        // 4. Browser B: "Add/Remove Languages", tick "[ es ] Spanish".
        const win = await tabB.openAddRemove();
        out.s4 = {spanishLabel: L.flat(await win.box('es').evaluate((b) => (b.labels && b.labels[0] ? b.labels[0].innerText : b.closest('label') ? b.closest('label').innerText : '')).catch(() => null)),
            tickedBefore: await win.boxes.evaluateAll((bs) => bs.filter((b) => b.checked).map((b) => b.value))};
        await win.box('es').check();
        out.s4.tickedAfter = await win.boxes.evaluateAll((bs) => bs.filter((b) => b.checked).map((b) => b.value));
        await snap(pb, 's4-b-add-remove', {window: out.s4});

        // 5. Browser A ticks French "Forms"; while it saves, browser B presses "Save".
        out.before = L.storedLists(app);
        const aLeft = pa.waitForRequest((r) => r.method() === 'POST' && /save-language-setting/.test(r.url()), {timeout: L.T});
        const t0 = Date.now();
        const aDone = tabA.pressWebsite('fr_CA', 'formLocale');
        await aLeft;
        await L.sleep(DELAY_MS);
        const bDone = win.pressSave();
        const [ra, rb] = await Promise.all([aDone, bDone]);
        await idle(pa).catch(() => {});
        await idle(pb).catch(() => {});
        await L.sleep(800);
        const rel = (s) => s.filter((x) => x.sent >= t0).map((x) => ({...x, sentMs: x.sent - t0, answeredMs: x.answered - t0, durMs: x.answered - x.sent}));
        out.s5 = {
            a: {status: ra.response.status(), alerts: ra.alerts, saves: rel(savesA), shown: await L.shownLists(pa), notices: await L.noticeText(pa)},
            b: {status: rb.status(), saves: rel(savesB), shown: await L.shownLists(pb), notices: await L.noticeText(pb)},
            stored: L.storedLists(app),
        };
        await snap(pa, 's5-a-after-tick', {s5: out.s5.a});
        await snap(pb, 's5-b-after-save', {s5: out.s5.b});

        // 6. Reload both pages, "Setup" › "Languages" again.
        await tabA.goto();
        await tabB.goto();
        out.s6 = {a: await L.shownLists(pa), b: await L.shownLists(pb), stored: L.storedLists(app)};
        await snap(pa, 's6-a-reloaded', {lists: out.s6.a});
        await snap(pb, 's6-b-reloaded', {lists: out.s6.b});

        const st = out.s6.stored;
        const formsKept = /"fr_CA"/.test(st.supportedFormLocales || '');
        const spanishKept = /"es"/.test(st.supportedAddedSubmissionLocales || '');
        out.result = formsKept && spanishKept ? 'both kept (Expected)' : !formsKept && !spanishKept ? 'both lost' : formsKept ? 'Spanish lost' : 'French "Forms" tick lost';
        const sa = out.s5.a.saves.find((x) => /save-language-setting/.test(x.what));
        const sb = out.s5.b.saves.find((x) => /add-languages/.test(x.what));
        out.overlapMs = sa && sb ? Math.min(sa.answered, sb.answered) - Math.max(sa.sent, sb.sent) : null;
        note(`${app.name} ${app.line} A16 walk: ${out.result}; A ${sa && sa.durMs} ms, B ${sb && sb.durMs} ms, overlap ${out.overlapMs} ms`);
        console.log(`[u57r9 ${app.name}] ${out.result} | A ${sa && sa.status} ${sa && sa.durMs} ms, B ${sb && sb.status} ${sb && sb.durMs} ms, overlap ${out.overlapMs} ms | notices A ${JSON.stringify(out.s5.a.notices)} B ${JSON.stringify(out.s5.b.notices)}`);
        console.log(`[u57r9 ${app.name}] stored after: ${JSON.stringify(st)}`);
    } finally {
        record(TABS ? 'walk-tabs' : 'walk', out);
        await B.close();
        await A.close();
    }
}

async function neighbour(app) {
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const {page, close} = await launch(app);
    const out = {app: app.name, line: app.line};
    try {
        await signIn(page, 'admin', {contextPath: CTX});
        const tab = new JournalLanguagesTab(page, CTX, {locale: 'en'});
        await tab.goto();

        // 1. "Privacy Statement" › "French": type and save.
        let p = await L.privacyFrench(tab);
        await p.form.typeRich(p.id, TEXT);
        out.n1 = {status: (await p.form.pressSave()).status()};
        await L.sleep(1000);
        out.n1.stored = L.storedSetting(app, 'privacyStatement', 'fr_CA');
        await snap(page, 'nb1-privacy-typed', {n1: out.n1});

        // 2. "Languages": untick French "Forms", tick it again.
        await tab.pressLanguagesSideTab();
        out.n2 = {untick: (await tab.pressWebsite('fr_CA', 'formLocale')).response.status()};
        await L.sleep(500);
        out.n2.tick = (await tab.pressWebsite('fr_CA', 'formLocale')).response.status();
        await L.sleep(500);
        out.n2.shown = await L.shownLists(page);
        out.n2.stored = L.storedLists(app);
        await snap(page, 'nb2-forms-retick', {n2: out.n2});

        // 3. Reload; "Privacy Statement" › "French".
        p = await (async () => {
            await tab.settings.goto('website');
            return L.privacyFrench(tab);
        })();
        out.n3 = {shown: L.flat(await p.form.richContent(p.id)), stored: L.storedSetting(app, 'privacyStatement', 'fr_CA')};
        out.n3.kept = (out.n3.shown || '').includes(TEXT);
        await snap(page, 'nb3-privacy-after-retick', {n3: out.n3});

        // 4. "Reload defaults" on French.
        out.n4 = await L.reloadDefaults(page, app, CTX, 'fr_CA');
        await snap(page, 'nb4-reload-defaults', {n4: out.n4});

        // 5. Reload; "Privacy Statement" › "French".
        await tab.settings.goto('website');
        p = await L.privacyFrench(tab);
        out.n5 = {shown: L.flat(await p.form.richContent(p.id)), stored: L.flat(L.storedSetting(app, 'privacyStatement', 'fr_CA'))};
        out.n5.defaultBack = !(out.n5.shown || '').includes(TEXT) && (out.n5.shown || '').length > 0;
        await snap(page, 'nb5-privacy-after-reload-defaults', {n5: out.n5});
        console.log(`[u57r9 nb ${app.name}] typed text kept through re-tick: ${out.n3.kept}; after "Reload defaults": ${out.n5.defaultBack ? 'French default back' : 'NOT the default'} (${L.flat(out.n5.shown, 80)})`);
    } catch (e) {
        out.error = L.flat(e.message, 500);
        console.log(`[u57r9 nb ${app.name}] error: ${out.error}`);
        await snap(page, 'nb-error').catch(() => {});
    } finally {
        record('nb', out);
        await close();
    }
}

forEachApp(async (app) => {
    if (MODE === 'nb') return neighbour(app);
    return steps(app);
});
