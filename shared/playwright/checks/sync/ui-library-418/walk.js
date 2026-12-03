// Kept check of docs/reports/2026-12-03-ui-library-418.md (U35 A19): a participant whose account a
// manager disables drops off the stage's "Participants" panel (3.5 and main), while their stage
// assignment stays stored and the discussion they are in keeps naming them (3.5, main). 3.4 lists
// them on the panel (and drops them from the discussion's participants).
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), OJS, OMP and OPS:
//   OJS submission 2 (Review, sberardo; the discussion "Editor Recommendation" with dbarnes, dbuskins
//   and sberardo), OMP submission 6 (Internal Review, dbuskins; "Editor Recommendation" with dbarnes
//   and dbuskins), OPS submission 1 (Production, dbuskins; no discussion in the dataset).
// Steps, as dbarnes:
//   1 open the submission's workflow: the Participants panel and the discussion, before;
//   2 Settings › Users & Roles: the participant's row › "Disable User" (3.4 / 3.5: "Disable"), reason, "OK";
//   3 the workflow again: the panel, the discussion, the stored assignment, the panel's request;
//   4 on main and 3.5: "Assign", the participant's role: is the person offered?
//   REMOVE=1 (with the fix applied): 4b the participant's row menu, "Remove", "OK": the stored assignment;
//   5 Users & Roles: "Enable"; 6 the workflow again: the panel.
// Reads fixed when step 3's panel still lists the participant.
// Reset first:  [PKP_E2E_LINE=<line>] npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          [PKP_E2E_LINE=<line>] PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/sync/ui-library-418/walk.js
// Facts: .reports/<feature>/<id>/disabled-facts-<app>.json
const {forEachApp, launch, signIn, shot, record, idle} = require('../../../probe');
const K = require('./lib.js');

const CASES = {
    ojs: {id: 2, stageId: 3, who: 'sberardo', name: 'Stephanie Berardo', role: 'Section editor', discussion: 'Editor Recommendation'},
    omp: {id: 6, stageId: 2, who: 'dbuskins', name: 'David Buskins', role: 'Series editor', discussion: 'Editor Recommendation'},
    ops: {id: 1, stageId: 5, who: 'dbuskins', name: 'David Buskins', role: 'Moderator', discussion: null},
};

forEachApp(async (app) => {
    const c = {...CASES[app.name]};
    const email = `${c.who}@mailinator.com`;
    const o = {app: app.name, line: app.line || 'main', case: c};
    const {page, close} = await launch(app);
    const calls = [];
    page.on('response', async (r) => {
        if (/\/participants\/\d+/.test(r.url()) && r.request().method() === 'GET') {
            const body = await r.json().catch(() => null);
            calls.push({status: r.status(), url: r.url().replace(/^https?:\/\/[^/]+/, ''), names: Array.isArray(body) ? body.map((u) => u.fullName || u.userName) : null});
        }
    });
    let n = 0;
    const snap = (name) => shot(page, `disabled-${String(++n).padStart(2, '0')}-${name}`).catch(() => {});
    const look = async (key) => {
        calls.length = 0;
        await K.openWorkflow(page, app, c.id, c.stageId);
        o[key] = {panel: await K.panel(page, app)};
        await snap(`${key}-panel`);
        if (c.discussion) o[key].discussion = await K.discussion(page, app, c.discussion).catch((e) => ({threw: K.flat(e.message, 300)}));
        await snap(`${key}-discussion`);
        o[key].request = calls.slice();
        o[key].stored = K.assignments(app, c.id, c.who);
        o[key].user = K.user(app, c.who);
        console.log(`[disabled ${app.name}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
    };
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await look('1-before');
        o['2-disable'] = await K.setDisabled(page, app, c.who, email, true);
        await snap('2-disabled');
        console.log(`[disabled ${app.name}] 2-disable`, JSON.stringify(o['2-disable']));
        await look('3-after');
        if (!K.old(app)) {
            try {
                await K.openWorkflow(page, app, c.id, c.stageId);
                const {ParticipantsPanel, AssignParticipantWindow: AssignWindow} = require('../../../pages/StageParticipantsPages.js');
                const p = new ParticipantsPanel(page, app.contextPath);
                await p.assignButton().first().click();
                const win = new AssignWindow(page);
                await win.expectOpen();
                await win.chooseRole(c.role);
                await win.search();
                o['4-assign'] = {role: c.role, people: await win.peopleNames()};
                await snap('4-assign');
                await win.cancel();
            } catch (e) {
                o['4-assign'] = {threw: K.flat(e.message, 400)};
            }
            console.log(`[disabled ${app.name}] 4-assign`, JSON.stringify(o['4-assign']).slice(0, 1500));
        }
        if (process.env.REMOVE && !K.old(app)) {
            try {
                await K.openWorkflow(page, app, c.id, c.stageId);
                const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
                const p = new ParticipantsPanel(page, app.contextPath);
                await p.openMenu(c.name);
                const menu = await p.menuLabels();
                await p.closeMenu(c.name);
                const dialog = await p.openRemove(c.name);
                await dialog.ok();
                await K.sleep(1500);
                o['4b-remove'] = {menu, panel: await K.panel(page, app), stored: K.assignments(app, c.id, c.who)};
                await snap('4b-removed');
            } catch (e) {
                o['4b-remove'] = {threw: K.flat(e.message, 400)};
            }
            console.log(`[disabled ${app.name}] 4b-remove`, JSON.stringify(o['4b-remove']).slice(0, 1500));
        }
        o['5-enable'] = await K.setDisabled(page, app, c.who, email, false);
        await snap('5-enabled');
        await look('6-reenabled');
    } catch (e) {
        o.error = K.flat(e.stack || e.message, 1200);
        await snap('error');
        console.log(`[disabled ${app.name}] error`, o.error);
    } finally {
        record('disabled-facts', o);
        await idle(page).catch(() => {});
        await close();
    }
});
