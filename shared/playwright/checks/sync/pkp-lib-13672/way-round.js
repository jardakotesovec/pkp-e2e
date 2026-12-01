// Kept check of docs/reports/2026-12-01-pkp-lib-13672.md (the merged pkp/pkp-lib#13530): is there a way
// round on screen for a journal whose stored "Items with DOIs" setting still holds "authorResponse"?
// Choosing a registration agency the journal did not have rewrites the kinds server side
// (PKPContextController::editDoiRegistrationAgencyPlugin keeps those the agency accepts), so it may drop
// the stale kind. Run on an OJS dataset fleet after a reset, as stored-kind.js:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<a> node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13672/way-round.js
// Steps, as dbarnes: (db) the journal's enabledDoiTypes set to publication, peerReview, authorResponse, and the
// agency's plugin enabled (Website › Plugins; the dataset's journal has none on);
// Settings › Distribution › DOIs › "Registration": "Registration Agency" `AGENCY` (default Crossref), "Save";
// then "Setup": "DOI Prefix" 10.1234 (nothing else changed), "Save". Records each answer and the stored setting.
const {forEachApp, launch, signIn, record, sql, serverLog, idle, shot} = require('../../../probe');
const K = require('./lib.js');

const AGENCY = process.env.AGENCY || 'Crossref';

forEachApp(async (app) => {
    if (app.name !== 'ojs') { console.log(`[way-round ${app.name}] OJS only`); return; }
    const {DoiSettings} = require('../../../pages/DoisPages.js');
    const log = serverLog(app);
    const from = log.mark();
    const j = K.journal(app);
    sql(app, `update journal_settings set setting_value = '["publication","peerReview","authorResponse"]' where journal_id = ${j.id} and setting_name = 'enabledDoiTypes'`);
    // The dataset's journal has no agency plugin on: tick the agency's plugin (what Website › Plugins'
    // "Enable" writes: plugin_settings enabled = 1 for the journal), unless WITH_PLUGIN=keep.
    const plugin = AGENCY === 'DataCite' ? 'dataciteplugin' : 'crossrefplugin';
    if (process.env.WITH_PLUGIN !== 'keep') {
        sql(app, `delete from plugin_settings where plugin_name = '${plugin}' and context_id = ${j.id} and setting_name = 'enabled'`);
        sql(app, `insert into plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) values ('${plugin}', ${j.id}, 'enabled', '1', 'bool')`);
    }
    const facts = {before: K.journal(app).enabledDoiTypes, agencyBefore: sql(app, `select setting_value from journal_settings where journal_id = ${j.id} and setting_name = 'registrationAgency'`), steps: []};
    const {page} = await launch(app);
    await signIn(page, process.env.MANAGER || 'dbarnes');
    const settings = new DoiSettings(page, app.contextPath);
    await settings.goto('Registration');
    facts.agencyState = await settings.agencyState();
    await settings.chooseAgency(AGENCY);
    // Crossref's block requires its depositor fields before the form sends anything.
    for (const [name, value] of [['depositorName', 'Journal of Public Knowledge'], ['depositorEmail', 'dbarnes@mailinator.com']]) {
        const box = settings.field(name);
        if (await box.count()) await box.fill(value);
    }
    await shot(page, 'way-round-registration-filled');
    let response = await settings.pressSave(settings.registration);
    await idle(page);
    await shot(page, 'way-round-registration');
    facts.steps.push({name: `Registration: ${AGENCY}, Save`, status: response.status(), body: K.flat(await response.text().catch(() => null), 300), stored: K.journal(app).enabledDoiTypes});
    await settings.goto('Setup');
    await settings.prefixBox().fill('10.1234'); // the dataset's journal has no prefix, which the save requires
    response = await settings.pressSave(settings.setup);
    await idle(page);
    await page.waitForTimeout(500);
    await shot(page, 'way-round-setup');
    facts.steps.push({name: 'Setup: DOI Prefix 10.1234, Save', status: response.status(), body: K.flat(await response.text().catch(() => null), 300), stored: K.journal(app).enabledDoiTypes, kinds: await settings.kinds()});
    facts.serverLog = log.since(from);
    record('way-round', facts);
    console.log('[way-round ojs]', JSON.stringify(facts, null, 1));
});
