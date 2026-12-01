// Claim check U04 chunk I1201 (incidentals row: the site-level `orcid/verify` address answers 500).
// Spec lines 591, 594-602 (scenario 6 "The public ORCID pages by URL"), Rule 10 / A28 context.
//
// Runs on a DATASET fleet (PKP's default dataset; `publicknowledge`, `admin`, `dbarnes` read-only).
// Every run seeds its own two scratch contexts (`_test` API, tag prefix u04cc1201a / u04cc1201b).
//
// PART=main (default), read-only on the dataset, per app:
//   1. scratch journal A (`orcid: {}`, Public Sandbox) and B (`orcid: {}`), each with a manager;
//   2. B's manager: Settings > Users & Roles > "ORCID": "ORCID API" -> "Member Sandbox", Save;
//      untick "Enable ORCID functionality", Save; reload and read; sweep: type a City unsaved
//      and leave for Settings > Journal (dialogs recorded);
//   3. signed out: A's /orcid/about, A's /orcid/verify (bare and with stale/truncated
//      parameters), B's /orcid/about, publicknowledge's /orcid/verify, the site-level
//      /index.php/index/en/orcid/verify (bare and with the same parameters) and /orcid/about;
//   4. the same site-level and publicknowledge reads as `admin` and as `dbarnes`.
// PART=sitewide (changes a site-wide setting; run under the exclusive app lock, restores itself):
//   admin ticks Administration > Site Settings > Setup > "ORCID" > "Enable ORCID functionality
//   site-wide" ("ORCID API" "Public", placeholder Client ID/Secret), saves; signed out reads the
//   site-level verify/about and A's verify; then admin unticks and saves (the screen keeps the typed
//   credentials and drops empty rows), and the site_settings ORCID rows read before are put back
//   exactly (rows compared, recorded as restoredSame).
//   It seeds its own scratch journal A.
//
// Run lines (two runs per phase, PROBE_RUN r1/r2 on main, s1/s2 on stable-3_5_0):
//   PROBE_FEATURE=U04-cc1201 PROBE_AGENT=cc1201 PROBE_RUN=r1 \
//     bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U04/I1201/i1201.js
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U04-cc1201-3_5 PROBE_AGENT=cc1201 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U04/I1201/i1201.js
//   PART=sitewide PROBE_FEATURE=U04-cc1201 PROBE_AGENT=cc1201 PROBE_RUN=r1 \
//     bin/app-lock.sh exclusive ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U04/I1201/i1201.js
// Outputs: .reports/<PROBE_FEATURE>/cc1201/ (i1201-<part>[-<run>]-<app>.json, snapshots, PNGs).
// No other script or file is read.
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog, sql, tag, loc, note} =
    require('../../../probe');

const PART = process.env.PART || 'main';
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const log = (...a) => console.log('[i1201]', new Date().toISOString().slice(11, 19), ...a);

// What a stale or truncated verification link carries (the `redirect_uri` shape of the request
// email: `{journal}/orcid/verify?token=…&state=…&author_id=…`), and what ORCID appends on Deny.
const QUERIES = {
    bare: '',
    stale: '?token=0123456789abcdef0123456789abcdef&state=1&author_id=1',
    truncated: '?token=01234',
    denied: '?token=0123456789abcdef&state=1&author_id=1&error=access_denied&error_description=User%20denied%20access',
};

/** Open an address as typed, record the screen, read the page's parts. Never throws. */
async function readPage(page, app, slog, path, snap) {
    const out = {path};
    const from = slog.mark();
    try {
        const resp = await page.goto(app.url(path));
        await idle(page);
        out.status = resp ? resp.status() : null;
        out.url = page.url();
        const s = await screen(page);
        record(snap, s);
        out.snapshot = snap;
        out.title = flat(await page.title());
        out.bodyLength = (await page.content()).length;
        out.bodyText = flat(await page.locator('body').innerText({timeout: 3_000}).catch(() => ''), 400);
        out.siteName = flat(await page.locator('.pkp_site_name').first().innerText({timeout: 1_000}).catch(() => null));
        out.header = await page.locator('header.pkp_structure_head, .pkp_structure_head').count();
        out.footer = await page.locator('.pkp_structure_footer_wrapper, footer').count();
        out.h2 = (await page.locator('.pkp_structure_main h2, main h2').allInnerTexts().catch(() => [])).map((t) => flat(t));
        out.h3 = (await page.locator('.pkp_structure_main h3, main h3').allInnerTexts().catch(() => [])).map((t) => flat(t));
        out.description = flat(await page.locator('.page_message .description').first().innerText({timeout: 1_000}).catch(() => null));
        out.failure = flat(await page.locator('.orcid-failure').first().innerText({timeout: 1_000}).catch(() => null));
        out.trail = flat(await page.locator('nav.cmp_breadcrumbs').first().innerText({timeout: 1_000}).catch(() => null));
        out.memberSentence = /automatically be pushed to your ORCID record/.test(s.text?.main || out.bodyText || '');
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    out.serverLog = slog.since(from).slice(0, 12);
    log(app.name, path, JSON.stringify({status: out.status, title: out.title, h2: out.h2, failure: out.failure, len: out.bodyLength}));
    return out;
}

/** The site's ORCID rows (the secret by length only). */
function siteOrcidRows(app) {
    return sql(app, "select setting_name || '=' || case when setting_name like '%Secret' then '(len ' || length(coalesce(setting_value,'')) || ')' else coalesce(setting_value,'') end from site_settings where setting_name like 'orcid%' order by 1").split('\n').filter(Boolean);
}

/** A context's ORCID rows by path (the secret by length only). */
function contextOrcidRows(app, path) {
    const {table, id, settings} = app.contextTables;
    return sql(app, `select setting_name || '=' || case when setting_name like '%Secret' then '(len ' || length(coalesce(setting_value,'')) || ')' else coalesce(setting_value,'') end from ${settings} where setting_name like 'orcid%' and ${id} = (select ${id} from ${table} where path = '${path}') order by 1`).split('\n').filter(Boolean);
}

/** Press a panel's Save; return the save's status and whether "Saved" showed. Never throws. */
async function pressSave(page, panel, urlRe) {
    const out = {};
    try {
        const sent = page.waitForResponse((r) => urlRe.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await panel.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await sent;
        out.status = r ? r.status() : null;
        out.savedNotice = await panel.getByText('Saved', {exact: true}).first().waitFor({timeout: 8_000}).then(() => true).catch(() => false);
        await idle(page); await sleep(300);
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    return out;
}

/** Settings > Users & Roles > "ORCID" of a context: the panel and what it shows. */
async function openJournalOrcid(page, app, path) {
    await page.goto(app.url(`/index.php/${path}/en/management/settings/access`));
    await idle(page);
    await page.getByRole('tab', {name: 'ORCID', exact: true}).click();
    const panel = page.locator('#orcidSettings');
    const box = panel.getByRole('checkbox', {name: 'Enable ORCID functionality', exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    await idle(page); await sleep(300);
    const api = panel.getByRole('combobox', {name: /^ORCID API/});
    const facts = {
        box: {checked: await box.isChecked(), disabled: await box.isDisabled()},
        apiCount: await api.count(),
        apiVisible: (await api.count()) ? await api.first().isVisible() : false,
        apiSelected: (await api.count()) ? await api.first().evaluate((el) => el.options ? el.options[el.selectedIndex]?.text : el.value).catch(() => null) : null,
        apiOptions: (await api.count()) ? await api.first().locator('option').allInnerTexts().catch(() => []) : [],
        text: flat(await panel.innerText().catch(() => null), 1500),
    };
    return {panel, box, api, facts};
}

/** Administration > Site Settings > Setup > "ORCID": the panel. */
async function openSiteOrcid(page, app) {
    await page.goto(app.url('/index.php/index/en/admin/settings'));
    await idle(page);
    await page.locator('#setup-button').first().click();
    await page.locator('#orcidSiteSettings-button').first().click();
    const panel = page.locator('#orcidSiteSettings');
    const box = panel.getByRole('checkbox', {name: 'Enable ORCID functionality site-wide'});
    await box.waitFor({state: 'visible', timeout: T});
    await idle(page); await sleep(300);
    return {panel, box};
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const slog = serverLog(app);
    const R = {part: PART, app: app.name, line: app.line || 'main', dataset: app.dataset, run: process.env.PROBE_RUN || null};
    const site = '/index.php/index/en/orcid';
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({type: d.type(), message: d.message(), url: page.url()});
        await d.accept().catch(() => {});
    });
    try {
        const tA = tag('u04cc1201a');
        const ctxA = await app.api.createContext({tag: tA, orcid: {}, users: [{username: `${tA}mgr`, roles: ['manager']}]});
        R.contextA = {path: ctxA.path, id: ctxA.contextId, rows: contextOrcidRows(app, ctxA.path)};
        const jA = `/index.php/${ctxA.path}/en/orcid`;

        if (PART === 'sitewide') {
            R.siteRowsBefore = siteOrcidRows(app);
            const rawBefore = JSON.parse(sql(app, "select coalesce(json_agg(json_build_object('name', setting_name, 'locale', locale, 'value', setting_value)), '[]') from site_settings where setting_name like 'orcid%'"));
            await signIn(page, 'admin');
            let {panel, box} = await openSiteOrcid(page, app);
            record(`i1201-sw-site-orcid-before`, await screen(page));
            R.boxBefore = await box.isChecked();
            try {
                await box.check();
                await sleep(300);
                await panel.getByRole('combobox', {name: /^ORCID API/}).selectOption({label: 'Public'});
                await panel.getByRole('textbox', {name: /^Client ID/}).fill('APP-CC1201PLACEHOLD');
                await panel.getByRole('textbox', {name: /^Client Secret/}).fill('cc1201-placeholder-secret');
                R.tickSave = await pressSave(page, panel, /\/api\/v1\/site/);
                record(`i1201-sw-site-orcid-ticked`, await screen(page));
                await page.reload(); await idle(page);
                ({panel, box} = await openSiteOrcid(page, app));
                R.boxAfterReload = await box.isChecked();
                R.siteRowsTicked = siteOrcidRows(app);
                await signOut(page);
                R.sw = {};
                for (const [k, q] of Object.entries(QUERIES)) {
                    R.sw[`siteVerify_${k}`] = await readPage(page, app, slog, `${site}/verify${q}`, `i1201-sw-site-verify-${k}`);
                }
                R.sw.siteAbout = await readPage(page, app, slog, `${site}/about`, 'i1201-sw-site-about');
                await shot(page, 'i1201-sw-site-about');
                R.sw.journalAVerify = await readPage(page, app, slog, `${jA}/verify`, 'i1201-sw-journalA-verify');
            } finally {
                // Restore: untick on screen, then drop any row the tick added.
                try {
                    await signIn(page, 'admin');
                    ({panel, box} = await openSiteOrcid(page, app));
                    if (await box.isChecked()) {
                        await box.uncheck();
                        R.untickSave = await pressSave(page, panel, /\/api\/v1\/site/);
                    }
                } catch (e) {
                    R.untickError = flat(e.message, 400);
                }
                // The screen's untick leaves the typed credentials and drops empty rows: put back
                // exactly the rows read before (raw values kept in memory only, never recorded).
                R.siteRowsAfterUntick = siteOrcidRows(app);
                sql(app, "delete from site_settings where setting_name like 'orcid%'");
                const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
                for (const r of rawBefore) sql(app, `insert into site_settings (setting_name, locale, setting_value) values (${q(r.name)}, ${r.locale === null ? 'null' : q(r.locale)}, ${r.value === null ? 'null' : q(r.value)})`);
                R.siteRowsRestored = siteOrcidRows(app);
                R.restoredSame = JSON.stringify(R.siteRowsRestored) === JSON.stringify(R.siteRowsBefore);
                await signOut(page).catch(() => {});
                R.afterRestoreSiteAbout = await readPage(page, app, slog, `${site}/about`, 'i1201-sw-after-restore-site-about');
            }
            R.dialogs = dialogs;
            record('i1201-sitewide', R);
            return;
        }

        // ---- PART=main ----
        const tB = tag('u04cc1201b');
        const ctxB = await app.api.createContext({tag: tB, orcid: {}, users: [{username: `${tB}mgr`, roles: ['manager']}]});
        R.contextB = {path: ctxB.path, id: ctxB.contextId, rowsSeeded: contextOrcidRows(app, ctxB.path)};
        const jB = `/index.php/${ctxB.path}/en/orcid`;

        // Line 590-591: B's manager saves "Member Sandbox", then unticks and saves.
        await signIn(page, `${tB}mgr`, {contextPath: ctxB.path});
        let o = await openJournalOrcid(page, app, ctxB.path);
        record('i1201-b-orcid-tab-start', await screen(page));
        R.bTab = {start: o.facts};
        await loc(page, 'journal ORCID tab: ORCID API select', o.api);
        await loc(page, 'journal ORCID tab: Enable ORCID functionality', o.box);
        try {
            await o.api.selectOption({label: 'Member Sandbox'});
            R.bTab.saveMember = await pressSave(page, o.panel, /\/api\/v1\/contexts\//);
            R.bTab.rowsAfterMember = contextOrcidRows(app, ctxB.path);
            record('i1201-b-orcid-tab-member-saved', await screen(page));
            await o.box.uncheck();
            await sleep(300);
            R.bTab.afterUntickUnsaved = {apiVisible: await o.api.isVisible().catch(() => null)};
            R.bTab.saveOff = await pressSave(page, o.panel, /\/api\/v1\/contexts\//);
            const s = await screen(page);
            record('i1201-b-orcid-tab-off-saved', s);
            R.bTab.afterSaveSamePage = {checked: await o.box.isChecked(), apiVisible: await o.api.isVisible().catch(() => null), notices: s.notices};
            R.bTab.rowsAfterOff = contextOrcidRows(app, ctxB.path);
            o = await openJournalOrcid(page, app, ctxB.path);
            record('i1201-b-orcid-tab-off-reload', await screen(page));
            R.bTab.afterReload = o.facts;
            // Sweep: a City typed and left unsaved, then Settings > Journal.
            const city = o.panel.getByRole('textbox', {name: 'City', exact: true});
            R.bTab.cityCount = await city.count();
            if (R.bTab.cityCount && await city.first().isVisible()) {
                await city.first().fill('Vancouver');
                await city.first().blur();
                const dBefore = dialogs.length;
                await page.goto(app.url(`/index.php/${ctxB.path}/en/management/settings/context`));
                await idle(page);
                R.bTab.leaveDialogs = dialogs.slice(dBefore);
                record('i1201-b-left-for-journal-settings', await screen(page));
                o = await openJournalOrcid(page, app, ctxB.path);
                R.bTab.cityAfterLeave = await o.panel.getByRole('textbox', {name: 'City', exact: true}).first().inputValue().catch(() => null);
            } else {
                R.bTab.cityNote = 'City not visible with ORCID unticked';
            }
        } catch (e) {
            R.bTab.error = flat(e.message, 400);
        }
        // Sweep on A (ORCID on, so City shows): City typed, unsaved, then Settings > Journal.
        try {
            await signIn(page, `${tA}mgr`, {contextPath: ctxA.path});
            o = await openJournalOrcid(page, app, ctxA.path);
            const city = o.panel.getByRole('textbox', {name: 'City', exact: true});
            await city.fill('Vancouver');
            await city.blur();
            const dBefore = dialogs.length;
            await page.goto(app.url(`/index.php/${ctxA.path}/en/management/settings/context`));
            await idle(page);
            R.aLeave = {dialogs: dialogs.slice(dBefore), landed: page.url()};
            record('i1201-a-left-for-journal-settings', await screen(page));
            o = await openJournalOrcid(page, app, ctxA.path);
            R.aLeave.cityAfter = await o.panel.getByRole('textbox', {name: 'City', exact: true}).inputValue().catch(() => null);
            R.aLeave.rows = contextOrcidRows(app, ctxA.path);
        } catch (e) {
            R.aLeave = {error: flat(e.message, 400)};
        }
        await signOut(page);

        // Signed out.
        const so = {};
        so.aAbout = await readPage(page, app, slog, `${jA}/about`, 'i1201-so-journalA-about');
        await shot(page, 'i1201-so-journalA-about');
        for (const [k, q] of Object.entries(QUERIES)) {
            so[`aVerify_${k}`] = await readPage(page, app, slog, `${jA}/verify${q}`, `i1201-so-journalA-verify-${k}`);
        }
        await shot(page, 'i1201-so-journalA-verify-denied');
        so.bAbout = await readPage(page, app, slog, `${jB}/about`, 'i1201-so-journalB-about');
        so.pkVerify_bare = await readPage(page, app, slog, `/index.php/${app.contextPath}/en/orcid/verify`, 'i1201-so-pk-verify-bare');
        so.pkVerify_stale = await readPage(page, app, slog, `/index.php/${app.contextPath}/en/orcid/verify${QUERIES.stale}`, 'i1201-so-pk-verify-stale');
        for (const [k, q] of Object.entries(QUERIES)) {
            so[`siteVerify_${k}`] = await readPage(page, app, slog, `${site}/verify${q}`, `i1201-so-site-verify-${k}`);
        }
        await shot(page, 'i1201-so-site-verify-bare');
        so.siteAbout = await readPage(page, app, slog, `${site}/about`, 'i1201-so-site-about');
        R.signedOut = so;

        // Signed in: admin, then dbarnes.
        for (const who of ['admin', 'dbarnes']) {
            await signIn(page, who, who === 'dbarnes' ? {contextPath: app.contextPath} : {});
            const r = {};
            r.siteVerify_bare = await readPage(page, app, slog, `${site}/verify`, `i1201-${who}-site-verify-bare`);
            r.siteVerify_stale = await readPage(page, app, slog, `${site}/verify${QUERIES.stale}`, `i1201-${who}-site-verify-stale`);
            r.pkVerify_bare = await readPage(page, app, slog, `/index.php/${app.contextPath}/en/orcid/verify`, `i1201-${who}-pk-verify-bare`);
            r.aVerify_stale = await readPage(page, app, slog, `${jA}/verify${QUERIES.stale}`, `i1201-${who}-journalA-verify-stale`);
            R[who] = r;
            await signOut(page);
        }
        R.dialogs = dialogs;
        record('i1201-main', R);
    } finally {
        await close();
    }
});

