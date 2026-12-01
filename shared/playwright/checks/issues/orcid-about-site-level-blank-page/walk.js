// Issue walk: U04 A28 — the "What is ORCID?" address typed at the site level
// (`index` in place of the journal's path) answers a blank server-error page.
// Report: docs/issues/U04-A28-orcid-about-site-level-blank-page.md
//
// Preconditions: PKP's default test dataset (main or stable-3_5_0; OJS, OMP, OPS).
// Steps (MODE=steps, the default):
//   1. sign in as admin, Administration › Site Settings › "ORCID" tab: read
//      "Enable ORCID functionality site-wide" (unticked in the dataset); sign out;
//   2. signed out, open /index.php/publicknowledge/en/orcid/about (control);
//   3. open /index.php/index/en/orcid/about;
//   4. sign in as admin, open /index.php/index/en/orcid/about again.
//
// MODE=nb  neighbour check, alone: the journal's own "What is ORCID?" page signed
//          out and as admin (heading, sections, the member sentence absent), which
//          the fix must leave as it is; and the site-level "ORCID Authorization"
//          address (/index.php/index/en/orcid/verify), which the fix does not cover.
// MODE=sitewide  control, alone: admin ticks "Enable ORCID functionality site-wide" (API
//          "Public", placeholder Client ID and Secret) and saves; the site-level address
//          is opened signed out. Changes the site's settings: reset before the next walk.
//
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=ir1201i [MODE=nb] [PROBE_RUN=…] \
//     node bin/probe.js all shared/playwright/checks/issues/orcid-about-site-level-blank-page/walk.js
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog} = require('../../../probe');

const MODE = process.env.MODE || 'steps';
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const log = (...a) => console.log('[a28]', new Date().toISOString().slice(11, 19), ...a);

/** Open an address as a person types it and read what the page shows. Never throws. */
async function readPage(page, app, path) {
    const out = {path};
    try {
        const resp = await page.goto(app.url(path));
        await idle(page);
        out.status = resp ? resp.status() : null;
        out.url = page.url();
        out.title = flat(await page.title());
        out.bodyLength = (await page.content()).length;
        out.bodyText = flat(await page.locator('body').innerText({timeout: 3_000}).catch(() => ''), 300);
        out.hasHeader = await page.locator('header, .pkp_structure_head').count() > 0;
        out.heading = flat(
            await page.locator('.pkp_structure_main h2, .pkp_structure_main h1, main h2, main h1').first()
                .innerText({timeout: 2_000}).catch(() => null),
        );
        out.h3 = (await page.locator('.pkp_structure_main h3, main h3').allInnerTexts().catch(() => [])).map((t) => flat(t));
        out.trail = flat(await page.locator('nav.cmp_breadcrumbs').first().innerText({timeout: 1_000}).catch(() => null));
        out.memberSentence = /automatically be pushed to your ORCID record/.test(out.bodyText || '')
            || (await page.getByText('automatically be pushed to your ORCID record').count()) > 0;
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    log(app.name, path, JSON.stringify(out));
    return out;
}

/** Step 1: the site-wide ORCID switch as Administration shows it. Never throws. */
async function siteSwitch(page, app) {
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
        await shot(page, 'a28-s1-site-orcid-tab');
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    log(app.name, 'site switch', JSON.stringify(out));
    return out;
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const slog = serverLog(app);
    const from = slog.mark();
    const R = {mode: MODE, app: app.name, line: app.line || 'main', dataset: app.dataset};
    const journal = `/index.php/${app.contextPath}/en/orcid/about`;
    const site = '/index.php/index/en/orcid/about';
    try {
        if (MODE === 'sitewide') {
            // Control, alone: tick "Enable ORCID functionality site-wide" on screen (ORCID API
            // "Public", a placeholder Client ID and Secret: nothing here contacts ORCID), then
            // open the site-level address signed out. Reset the fleet afterwards.
            await signIn(page, 'admin');
            R.before = await siteSwitch(page, app);
            try {
                const panel = page.getByRole('tabpanel').filter({has: page.getByRole('checkbox', {name: 'Enable ORCID functionality site-wide'})}).last();
                await page.getByRole('checkbox', {name: 'Enable ORCID functionality site-wide'}).check();
                await panel.getByLabel('ORCID API').selectOption({label: 'Public'});
                await panel.getByLabel('Client ID').fill('APP-IR1201I0000000');
                await panel.getByLabel('Client Secret').fill('ir1201i-placeholder-secret');
                const saved = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET');
                await panel.getByRole('button', {name: 'Save'}).click();
                R.saveStatus = (await saved).status();
                await idle(page);
            } catch (e) {
                R.saveError = flat(e.message, 400);
            }
            R.after = await siteSwitch(page, app);
            await signOut(page).catch(() => {});
            const sm = slog.mark();
            R.site = await readPage(page, app, site);
            R.siteLog = slog.since(sm);
            await shot(page, 'a28-sitewide-site-orcid-about');
            R.journal = await readPage(page, app, journal);
            R.serverLog = slog.since(from);
            record('a28-sitewide', R);
            return;
        }

        if (MODE === 'nb') {
            await signOut(page).catch(() => {});
            R.journalSignedOut = await readPage(page, app, journal);
            R.siteVerify = await readPage(page, app, '/index.php/index/en/orcid/verify');
            await signIn(page, 'admin');
            R.journalAdmin = await readPage(page, app, journal);
            R.serverLog = slog.since(from);
            record('a28-nb', R);
            return;
        }

        await signIn(page, 'admin');
        R.s1_siteSwitch = await siteSwitch(page, app);
        await signOut(page).catch(() => {});

        R.s2_journal = await readPage(page, app, journal);
        record('a28-s2-journal-orcid-about', await screen(page));

        const s3 = slog.mark();
        R.s3_site = await readPage(page, app, site);
        R.s3_serverLog = slog.since(s3);
        record('a28-s3-site-orcid-about-signed-out', await screen(page));
        await shot(page, 'a28-s3-site-orcid-about');

        await signIn(page, 'admin');
        const s4 = slog.mark();
        R.s4_siteAdmin = await readPage(page, app, site);
        R.s4_serverLog = slog.since(s4);
        record('a28-s4-site-orcid-about-admin', await screen(page));
        R.serverLog = slog.since(from);
        record('a28-walk', R);
    } finally {
        await close();
    }
});
