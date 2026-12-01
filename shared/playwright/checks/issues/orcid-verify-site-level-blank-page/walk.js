// Issue walk: U04 A31 — the "ORCID Authorization" address typed at the site level
// (`index` in place of the journal's path) answers a blank server-error page, whatever
// the site-wide ORCID switch.
// Report: docs/issues/U04-A31-orcid-verify-site-level-blank-page.md
//
// Preconditions: PKP's default test dataset (main or stable-3_5_0; OJS, OMP, OPS).
// Steps (MODE=steps, the default):
//   1. sign in as admin, Administration › Site Settings › Site Setup › "ORCID": read
//      "Enable ORCID functionality site-wide" (unticked in the dataset); sign out;
//   2. signed out, open /index.php/publicknowledge/en/orcid/verify (control);
//   3. open /index.php/index/en/orcid/verify;
//   4. the same with a stale link's parameters (?token=<32 hex>&state=1&author_id=1);
//   5. open /index.php/index/en/orcid/updateScope;
//   6. sign in as admin, open /index.php/index/en/orcid/verify;
//   7. as admin tick "Enable ORCID functionality site-wide" ("ORCID API" "Public",
//      placeholder Client ID and Secret: nothing here contacts ORCID) and Save;
//   8. open /index.php/index/en/orcid/verify;
//   9. sign out, open it again.
//   Control: /index.php/index/en/orcid (no page name) signed out.
// The walk changes the site's settings (step 7): reset the fleet before the next walk.
//
// MODE=nb  neighbour check, alone: what the fix must leave as it is: the journal's own
//          "ORCID Authorization" address bare and with a stale link's parameters, and its
//          updateScope address, signed out and as admin; and the site-level "What is
//          ORCID?" address (a separate fault, which this fix does not reach).
//
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=ir1201q [MODE=nb] [PROBE_RUN=…] \
//     node bin/probe.js all shared/playwright/checks/issues/orcid-verify-site-level-blank-page/walk.js
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog} = require('../../../probe');

const MODE = process.env.MODE || 'steps';
const STALE = '?token=0123456789abcdef0123456789abcdef&state=1&author_id=1';
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const log = (...a) => console.log('[a31]', new Date().toISOString().slice(11, 19), ...a);

/** Open an address as a person types it and read what the page shows. Never throws. */
async function readPage(page, app, path, slog) {
    const out = {path};
    const m = slog ? slog.mark() : null;
    try {
        const resp = await page.goto(app.url(path));
        await idle(page);
        out.status = resp ? resp.status() : null;
        out.url = page.url().replace(/^https?:\/\/[^/]+/, '');
        out.title = flat(await page.title());
        out.bodyLength = (await page.content()).length;
        out.bodyText = flat(await page.locator('body').innerText({timeout: 3_000}).catch(() => ''), 400);
        out.hasHeader = await page.locator('header, .pkp_structure_head').count() > 0;
        out.heading = flat(
            await page.locator('.pkp_structure_main h2, .pkp_structure_main h1, main h2, main h1, body > h1').first()
                .innerText({timeout: 2_000}).catch(() => null),
        );
        out.description = flat(await page.locator('.page_message .description').first()
            .innerText({timeout: 1_000}).catch(() => null), 400);
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    if (slog) out.serverLog = slog.since(m).map((l) => flat(l, 400));
    log(app.name, path, JSON.stringify(out));
    return out;
}

/** Administration › Site Settings › Site Setup › "ORCID": the site-wide switch. Never throws. */
async function siteSwitch(page, app, shotName) {
    const out = {};
    try {
        await page.goto(app.url('/index.php/index/en/admin/settings'));
        await idle(page);
        const setup = page.getByRole('tab', {name: /Setup/}).first();
        if (await setup.count()) await setup.click();
        const tab = page.getByRole('tab', {name: 'ORCID', exact: true});
        out.tabCount = await tab.count();
        await tab.first().click();
        await idle(page);
        const box = page.getByRole('checkbox', {name: 'Enable ORCID functionality site-wide'});
        out.boxCount = await box.count();
        out.checked = out.boxCount ? await box.first().isChecked() : null;
        if (shotName) await shot(page, shotName);
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    log(app.name, 'site switch', JSON.stringify(out));
    return out;
}

/** Step 7: tick the site-wide switch, Public API, placeholder credentials, Save. Never throws. */
async function tickSiteWide(page, app) {
    const out = {before: await siteSwitch(page, app)};
    try {
        const box = page.getByRole('checkbox', {name: 'Enable ORCID functionality site-wide'});
        const panel = page.getByRole('tabpanel').filter({has: box}).last();
        await box.check();
        await panel.getByLabel('ORCID API').selectOption({label: 'Public'});
        await panel.getByLabel('Client ID').fill('APP-IR1201Q0000000');
        await panel.getByLabel('Client Secret').fill('ir1201q-placeholder-secret');
        const saved = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET');
        await panel.getByRole('button', {name: 'Save'}).click();
        out.saveStatus = (await saved).status();
        await idle(page);
    } catch (e) {
        out.saveError = flat(e.message, 400);
    }
    out.after = await siteSwitch(page, app, 'a31-s7-site-orcid-ticked');
    log(app.name, 'tick site-wide', JSON.stringify(out));
    return out;
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const slog = serverLog(app);
    const from = slog.mark();
    const R = {mode: MODE, app: app.name, line: app.line || 'main', dataset: app.dataset};
    const jVerify = `/index.php/${app.contextPath}/en/orcid/verify`;
    const jScope = `/index.php/${app.contextPath}/en/orcid/updateScope`;
    const sVerify = '/index.php/index/en/orcid/verify';
    try {
        if (MODE === 'nb') {
            await signOut(page).catch(() => {});
            R.journalVerify = await readPage(page, app, jVerify, slog);
            R.journalVerifyStale = await readPage(page, app, jVerify + STALE, slog);
            R.journalScope = await readPage(page, app, jScope, slog);
            R.siteAbout = await readPage(page, app, '/index.php/index/en/orcid/about', slog);
            R.siteOrcid = await readPage(page, app, '/index.php/index/en/orcid', slog);
            await signIn(page, 'admin');
            R.journalVerifyAdmin = await readPage(page, app, jVerify, slog);
            R.journalScopeAdmin = await readPage(page, app, jScope, slog);
            R.serverLog = slog.since(from);
            record('a31-nb', R);
            return;
        }

        await signIn(page, 'admin');
        R.s1_siteSwitch = await siteSwitch(page, app, 'a31-s1-site-orcid-tab');
        await signOut(page).catch(() => {});

        R.s2_journal = await readPage(page, app, jVerify, slog);
        record('a31-s2-journal-orcid-verify', await screen(page));

        R.s3_site = await readPage(page, app, sVerify, slog);
        record('a31-s3-site-orcid-verify', await screen(page));
        await shot(page, 'a31-s3-site-orcid-verify');

        R.s4_siteStale = await readPage(page, app, sVerify + STALE, slog);
        R.s5_siteScope = await readPage(page, app, '/index.php/index/en/orcid/updateScope', slog);

        await signIn(page, 'admin');
        R.s6_siteAdmin = await readPage(page, app, sVerify, slog);

        R.s7_tick = await tickSiteWide(page, app);
        R.s8_siteAdminTicked = await readPage(page, app, sVerify, slog);
        record('a31-s8-site-orcid-verify-ticked', await screen(page));

        await signOut(page).catch(() => {});
        R.s9_siteTicked = await readPage(page, app, sVerify, slog);

        R.control_siteOrcid = await readPage(page, app, '/index.php/index/en/orcid', slog);
        R.serverLog = slog.since(from);
        record('a31-walk', R);
    } finally {
        await close();
    }
});
