// Kept check of U24 Rule 21 and A16 (note f-a16): the "no editor assigned" sentence
// (editor.submission.decision.noDecisionsAvailable, "Assign an editor to enable the editorial
// decisions for this stage.") across 3.4, 3.5 and main. 3.4 shows it only on OPS preprint 2.
// What the decision area shows on a stage with no editor assigned, to the two people the old
// template named: a manager who is not assigned (rvaca), and a Section Editor (Series Editor) who
// reaches the stage through another assignment only (dbuskins as a Copyeditor).
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets").
// Precondition, written in the database (the walk's shortcut; on screen: Participants › each
// editor's row › "Remove", then Users & Roles › dbuskins › "Edit User" › Roles › Copyeditor, then
// Participants › "Assign" › Copyeditor › David Buskins):
//   - every assignment in a manager-level or Section Editor role is removed from the submission;
//   - SUB: dbuskins also holds the Copyeditor role and is assigned to the submission as Copyeditor.
// Cases: OJS 3 and OMP 1 (Copyediting, queued); OPS 1 (Production, queued) and OPS 2 (Production,
// published; manager only: a preprint server has no Copyeditor role).
// Steps: sign in as each person, open the submission's workflow on its stage, read the decision area.
// Reset first:  [PKP_E2E_LINE=<line>] npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          [PKP_E2E_LINE=<line>] PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/U24/A16/walk.js
// Facts: .reports/<feature>/<id>/noeditor-facts-<app>.json
const {forEachApp, launch, signIn, shot, record, idle, sql} = require('../../../probe');

const T = 60_000;
const MESSAGE = 'Assign an editor to enable the editorial decisions for this stage.';
const flat = (s, n = 1200) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const old = (app) => app.line === 'stable-3_4_0' || app.line === 'stable-3_3_0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CASES = {
    ojs: [{id: 3, stageId: 4, ce: 'CE', who: ['rvaca', 'dbuskins']}],
    omp: [{id: 1, stageId: 4, ce: 'CE', who: ['rvaca', 'dbuskins']}],
    ops: [{id: 1, stageId: 5, who: ['rvaca']}, {id: 2, stageId: 5, who: ['rvaca'], key: 'workflow_5'}],
};

function prepare(app, c) {
    const id = Number(c.id);
    sql(app, `delete from stage_assignments where submission_id = ${id} and user_group_id in (select user_group_id from user_groups where role_id in (16, 17))`);
    if (!c.ce) return;
    const g = Number(sql(app, `select ug.user_group_id from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'abbrev' and s.locale = 'en' where ug.context_id = 1 and s.setting_value = '${c.ce}'`));
    const u = Number(sql(app, `select user_id from users where username = 'dbuskins'`));
    if (!sql(app, `select 1 from user_user_groups where user_id = ${u} and user_group_id = ${g}`)) {
        sql(app, old(app) ? `insert into user_user_groups (user_id, user_group_id) values (${u}, ${g})`
            : `insert into user_user_groups (user_id, user_group_id, date_start, masthead) values (${u}, ${g}, now(), 0)`);
    }
    sql(app, `insert into stage_assignments (submission_id, user_group_id, user_id, date_assigned, recommend_only, can_change_metadata) values (${id}, ${g}, ${u}, now(), 0, 0)`);
}

async function open(page, app, c) {
    if (old(app)) {
        await page.goto(app.url(`/index.php/${app.contextPath}/workflow/index/${c.id}/${c.stageId}`));
        await idle(page);
        const area = page.locator('.editorDecisionActions').first();
        await area.waitFor({timeout: T}).catch(() => {});
        await sleep(2500);
        await idle(page);
        return {
            decisionArea: flat(await area.innerText().catch(() => null)),
            buttons: (await page.locator('.editorDecisionActions a.pkp_button, .editorDecisionActions button').allInnerTexts().catch(() => [])).map((s) => flat(s, 80)).filter(Boolean),
        };
    }
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${c.id}${c.key ? `&workflowMenuKey=${c.key}` : ''}`));
    await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
    await idle(page);
    await sleep(2500);
    await idle(page);
    const win = page.locator('[role="dialog"]:visible').first();
    return {
        heading: flat(await win.getByRole('heading', {name: /^Workflow/i}).first().innerText().catch(() => null), 120),
        decisionArea: flat(await win.locator('[data-cy="workflow-action-items"]').first().innerText().catch(() => null)),
        buttons: (await win.locator('[data-cy="workflow-action-items"] button:visible').allInnerTexts().catch(() => [])).map((s) => flat(s, 80)).filter(Boolean),
        rightColumn: flat(await win.locator('[data-cy="workflow-secondary-items"]').first().innerText().catch(() => null), 1500),
    };
}

forEachApp(async (app) => {
    const o = {app: app.name, line: app.line || 'main', cases: []};
    const {page, close} = await launch(app);
    try {
        for (const c of CASES[app.name]) {
            prepare(app, c);
            const r = {case: c, stored: sql(app, `select u.username, sa.user_group_id from stage_assignments sa join users u on u.user_id = sa.user_id where sa.submission_id = ${c.id} order by 2`).split('\n'), seen: {}};
            for (const who of c.who) {
                await signIn(page, who, {contextPath: app.contextPath});
                const s = await open(page, app, c).catch((e) => ({threw: flat(e.message, 400)}));
                s.message = (await page.getByText(MESSAGE).count().catch(() => 0)) > 0;
                await shot(page, `noeditor-${app.name}-${c.id}-${who}`).catch(() => {});
                r.seen[who] = s;
                console.log(`[noeditor ${app.name} ${o.line}] #${c.id} ${who}`, JSON.stringify(s).slice(0, 1600));
            }
            o.cases.push(r);
        }
    } catch (e) {
        o.error = flat(e.stack || e.message, 1200);
        console.log(`[noeditor ${app.name}] error`, o.error);
    } finally {
        record('noeditor-facts', o);
        await idle(page).catch(() => {});
        await close();
    }
});
