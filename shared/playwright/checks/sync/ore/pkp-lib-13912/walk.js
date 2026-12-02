// Kept check of the PR review of pkp/pkp-lib#13912 on `ore` (pkp-lib#13932 + ojs#6150, which move OJS `ore`'s
// crossref pointer 4557b97 → 251022b, bringing main's #13242 metadata block and #13912's two commits): does the
// Crossref plugin still load and render on `ore`'s own pkp-lib and ui-library (MAINTENANCE "The ore version",
// a PR that moves a plugin pointer)? As the dataset's dbarnes on `publicknowledge`, each screen the plugin draws
// or feeds, recording per screen what it shows, the browser's console errors and page errors, and the server
// log's lines since the step (an "Instantiation of the plugin … has failed" among them):
//   plugins   Website Settings › Plugins: the Crossref row and its box (ticked on)
//   setup     DOIs › Setup: DOIs on, prefix 10.1234, "Articles" and "Peer Reviews" saved
//   registration  DOIs › Registration: "Crossref" chosen, its fields, Crossmark ticked, "Update Policy DOI", saved
//   dois      the DOIs page: tabs, article 17 assigned a DOI by "Assign DOIs"
//   importexport  Tools › Import/Export › "Crossref XML Export Plugin": its page
//   article   article 17's page read signed out: the Crossmark block
// Run on an `ore` dataset fleet (3.5 dataset upgraded at the checkout), reset first:
//   PKP_E2E_LINE=ore PKP_E2E_DATASET_BRANCH=stable-3_5_0 npm run fleet-prep -- --feature pr13912-ore-ds --dataset 2 --reset --apps ojs
//   PKP_E2E_LINE=ore PROBE_FEATURE=pr13912-ore-ds PROBE_AGENT=w PROBE_RUN=<label> node bin/probe.js ojs \
//     shared/playwright/checks/sync/ore/pkp-lib-13912/walk.js
// Facts: .reports/pr13912-ore-ds/w/ore-walk-<label>-ojs.json. No assertions: the session judges.
const {forEachApp, launch, signIn, idle, shot, record, serverLog} = require('../../../../probe');

const WORK = 17;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const {DoiSettings, DoisPage, crossmarkBlock} = require('../../../../pages/DoisPages.js');
    const ctx = app.contextPath;
    const run = process.env.PROBE_RUN || 'r';
    const facts = {app: app.name, line: app.line, run, steps: {}};
    const log = serverLog(app, {match: /error|exception|fatal|warning|instantiation|failed/i});
    const {page, close} = await launch(app);
    const consoleErrors = [];
    page.on('console', (m) => m.type() === 'error' && consoleErrors.push(flat(m.text(), 300)));
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + flat(e.message, 300)));
    const settings = new DoiSettings(page, ctx);
    const dois = new DoisPage(page, ctx);
    const step = async (name, fn) => {
        const mark = log.mark();
        const c0 = consoleErrors.length;
        const out = {};
        try {
            out.shown = await fn();
        } catch (e) {
            out.error = flat(String(e && e.stack ? e.stack : e), 700);
            await shot(page, `ore-walk-${run}-err-${name}`).catch(() => {});
        }
        await idle(page).catch(() => {});
        out.console = consoleErrors.slice(c0);
        out.serverLog = log.since(mark);
        facts.steps[name] = out;
        console.log(`[ore13912] ${name}: ${flat(JSON.stringify(out), 900)}`);
    };

    try {
        await signIn(page, 'dbarnes');
        await step('plugins', async () => {
            await settings.gotoPlugins('crossrefplugin');
            const row = flat(await settings.pluginRow('crossrefplugin').innerText(), 300);
            await settings.setPluginEnabled('crossrefplugin', true);
            return {row, enabled: await settings.pluginBox('crossrefplugin').isChecked()};
        });
        await step('setup', async () => {
            await settings.goto('Setup');
            if (!(await settings.enableBox().isChecked())) await settings.enableBox().check();
            await settings.prefixBox().fill('10.1234');
            for (const k of ['Articles', 'Peer Reviews']) {
                const box = settings.kindBox(k);
                if ((await box.count()) && !(await box.isChecked())) await box.check();
            }
            const r = await settings.save(settings.setup);
            return {status: r.status(), kinds: await settings.kinds()};
        });
        await step('registration', async () => {
            await settings.goto('Registration');
            await settings.chooseAgency('Crossref');
            await settings.field('depositorName').fill('Public Knowledge Project');
            await settings.field('depositorEmail').fill('dbarnes@mailinator.com');
            if (!(await settings.crossmarkBox().isChecked())) await settings.crossmarkBox().check();
            // Required while "DOI Versioning" is "Yes" (the 3.5 dataset's journal; U45 OJS12)
            const policy = settings.field('updatePolicyDoi');
            if (await policy.isVisible().catch(() => false)) await policy.fill('10.1234/update-policy');
            const text = flat(await settings.registration.innerText(), 900);
            const r = await settings.save(settings.registration);
            await shot(page, `ore-walk-${run}-registration`).catch(() => {});
            return {status: r.status(), agency: await settings.agencyState(), text};
        });
        await step('dois', async () => {
            await dois.goto();
            await dois.row(WORK).waitFor({timeout: 30000});
            const tabs = flat(await dois.tabs().innerText(), 300);
            const r = await dois.runBulk('Assign DOIs', [WORK]);
            await page.waitForTimeout(800);
            await shot(page, `ore-walk-${run}-dois`).catch(() => {});
            return {tabs, assign: r.status(), row: flat(await dois.row(WORK).innerText(), 300)};
        });
        await step('importexport', async () => {
            await page.goto(app.url(`/index.php/${ctx}/management/importexport/plugin/CrossrefExportPlugin`));
            await idle(page);
            await shot(page, `ore-walk-${run}-importexport`).catch(() => {});
            return {title: await page.title(), heading: flat(await page.locator('h1, h2').first().innerText().catch(() => null), 200),
                text: flat(await page.locator('main, #app, body').first().innerText(), 500)};
        });
        await step('article', async () => {
            const reader = await launch(app, {record: false});
            const errs = [];
            reader.page.on('console', (m) => m.type() === 'error' && errs.push(flat(m.text(), 300)));
            reader.page.on('pageerror', (e) => errs.push('pageerror: ' + flat(e.message, 300)));
            try {
                const r = await reader.page.goto(app.url(`/index.php/${ctx}/article/view/${WORK}`));
                await idle(reader.page);
                const block = crossmarkBlock(reader.page);
                return {status: r && r.status(), h1: flat(await reader.page.locator('h1').first().innerText().catch(() => null), 200),
                    crossmark: (await block.count()) ? flat(await block.innerHTML(), 400) : null, readerConsole: errs};
            } finally {
                await reader.close();
            }
        });
    } finally {
        record(`ore-walk-${run}`, facts);
        await close();
    }
});
