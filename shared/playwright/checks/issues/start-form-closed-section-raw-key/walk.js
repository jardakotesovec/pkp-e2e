// U21 OPS12: "Begin Submission" with the picked section closed meanwhile, on a
// preprint server (OPS) and, as the control, a journal (OJS). A press's start
// form offers no section choice, so OMP has no such surface.
//
// Modes (first argument):
//   (none)      the Steps: the manager marks the picked section "Inactive"
//               while the author's start form is open; the author presses
//               "Begin Submission", then reloads.
//   restricted  the same, with the section restricted to editors instead
//               (the next refusal of the same request).
//   neighbour   OPS only: the manager restricts "Preprints" and himself begins
//               a submission there; editors must still be let through.
//
// Run on an install freshly loaded from the default dataset:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all \
//     shared/playwright/checks/issues/start-form-closed-section-raw-key/walk.js [restricted|neighbour]
const {forEachApp, launch, signIn, screen, record, shot, rawKeys, serverLog, note} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.argv[2] || 'walk';
const MANAGER = 'dbarnes';
const AUTHOR = 'ccorino';
const TITLE = 'ir1201s Closed meanwhile';

forEachApp(async (app) => {
    if (!L.CASES[app.name]) {
        record(`${MODE}-skip`, {reason: 'no section choice on this app\'s start form'});
        return;
    }
    if (MODE === 'neighbour' && app.name !== 'ops') return;
    const c = L.CASES[app.name];
    const out = {mode: MODE, app: app.name, line: app.line || 'main', steps: {}};
    const log = serverLog(app);
    const from = log.mark();
    const mgr = await launch(app);
    try {
        // Precondition: a second active section (OPS only).
        await signIn(mgr.page, MANAGER, {contextPath: app.contextPath});
        if (c.create) {
            out.steps.created = await L.createSection(mgr.page, app, c.create);
        }

        if (MODE === 'neighbour') {
            out.steps.restricted = await L.restrict(mgr.page, app, c.section, c.restrictLabel).catch((e) => ({error: String(e).slice(0, 300)}));
            await L.openStartForm(mgr.page, app);
            out.steps.form = await L.fillStartForm(mgr.page, {title: `${TITLE} editor`, section: c.section});
            out.steps.begin = await L.pressBegin(mgr.page);
            out.steps.after = await screen(mgr.page);
            out.steps.refusal = await L.readRefusal(mgr.page);
            out.draftsMade = L.draftsTitled(app, `${TITLE} editor`);
            await shot(mgr.page, `${MODE}-begin`);
        } else {
            const au = await launch(app);
            try {
                // 1–2. Author: the start form, filled.
                await signIn(au.page, AUTHOR, {contextPath: app.contextPath});
                await L.openStartForm(au.page, app);
                out.steps.form = await L.fillStartForm(au.page, {title: TITLE, section: c.section});
                // 3. Manager: close the section.
                out.steps.close = MODE === 'restricted'
                    ? await L.restrict(mgr.page, app, c.section, c.restrictLabel).catch((e) => ({error: String(e).slice(0, 300)}))
                    : await L.markInactive(mgr.page, app, c.section).catch((e) => ({error: String(e).slice(0, 300)}));
                // 4. Author: "Begin Submission".
                out.steps.begin = await L.pressBegin(au.page);
                out.steps.refusal = await L.readRefusal(au.page);
                out.steps.screen = await screen(au.page);
                out.steps.rawKeys = await rawKeys(au.page).catch((e) => ({error: String(e).slice(0, 200)}));
                await shot(au.page, `${MODE}-refused`);
                out.draftsMade = L.draftsTitled(app, TITLE);
                // 5. Author: reload.
                await au.page.reload();
                await L.openStartForm(au.page, app);
                out.steps.afterReload = {choices: await L.sectionChoices(au.page)};
            } finally {
                await au.close();
            }
        }
    } catch (e) {
        out.error = String(e && e.stack || e).slice(0, 800);
        note(`${app.name} ${MODE}: ${out.error.split('\n')[0]}`);
    } finally {
        out.serverLog = log.since(from);
        await mgr.close();
    }
    record(`walk-${MODE}`, out);
    const b = out.steps.begin || {};
    const r = out.steps.refusal || {};
    console.log(`[${app.name} ${MODE}] begin ${b.status} ${JSON.stringify(b.body)} draft=${b.draftId} | field ${JSON.stringify(r.fieldErrors)} | foot "${r.foot}" | after reload ${JSON.stringify((out.steps.afterReload || {}).choices)} | drafts ${JSON.stringify(out.draftsMade)} | log ${(out.serverLog || []).length}${out.error ? ' | ERROR ' + out.error.split('\n')[0] : ''}`);
});
