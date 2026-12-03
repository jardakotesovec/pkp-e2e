// Helpers of the kept checks in this folder (docs/reports/2026-12-03-ui-library-418.md,
// U35 A19). Requiring this file runs nothing. Line-aware: `main` and `stable-3_5_0` open the Vue
// workflow (`dashboard/editorial?workflowSubmissionId=`), `stable-3_4_0` the old workflow page
// (`workflow/index/<id>/<stage>`) with its participants grid.
const {idle, sql} = require('../../../probe');

const T = 60_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const old = (app) => app.line === 'stable-3_4_0' || app.line === 'stable-3_3_0';
const loc = (app) => (old(app) ? '' : '/en');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A user's id and `disabled` flag. */
function user(app, username) {
    const [id, disabled] = sql(app, `select user_id, disabled from users where username = '${username}'`).split('|');
    return {id: Number(id), disabled: disabled === 't' || disabled === '1'};
}

/** The user's stage assignments on the submission: [{id, userGroupId}]. */
function assignments(app, submissionId, username) {
    const out = sql(app, `select sa.stage_assignment_id, sa.user_group_id from stage_assignments sa join users u on u.user_id = sa.user_id where sa.submission_id = ${Number(submissionId)} and u.username = '${username}' order by 1`);
    return out ? out.split('\n').map((l) => { const [id, g] = l.split('|').map(Number); return {id, userGroupId: g}; }) : [];
}

/** Open the submission's workflow on its current stage and wait for the Participants panel. */
async function openWorkflow(page, app, submissionId, stageId) {
    if (old(app)) {
        await page.goto(app.url(`/index.php/${app.contextPath}/workflow/index/${submissionId}/${stageId}`));
        await idle(page);
        await page.locator('[id^="component-grid-users-stageparticipant"]').first().waitFor({timeout: T});
        await page.locator('[id^="component-grid-users-stageparticipant"] .pkp_spinner').first().waitFor({state: 'detached', timeout: T}).catch(() => {});
    } else {
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${app.contextPath}${loc(app)}/dashboard/editorial?workflowSubmissionId=${submissionId}`));
        await page.locator('[data-cy="workflow-secondary-items"] h3').filter({hasText: /^\s*Participants\s*$/i}).first().waitFor({timeout: T});
    }
    await idle(page);
    await sleep(1500);
    await idle(page);
}

/** The Participants panel's rows, each as its text lines. */
async function panel(page, app) {
    if (old(app)) {
        const grid = page.locator('[id^="component-grid-users-stageparticipant"]').first();
        return grid.locator('tbody tr').evaluateAll((trs) => trs
            .filter((tr) => tr.getClientRects().length > 0)
            .map((tr) => tr.innerText.split('\n').map((s) => s.trim()).filter(Boolean)));
    }
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    return new ParticipantsPanel(page, app.contextPath).rowLines();
}

/** Open the discussion named `title` and read its window's text; closes it again. */
async function discussion(page, app, title) {
    const link = page.locator('a, button').filter({hasText: new RegExp(`^\\s*${title}\\s*$`)}).first();
    if (!(await link.count())) return {found: false};
    await link.click();
    const win = page.locator('[role="dialog"]:visible').filter({hasText: title}).last();
    await win.waitFor({timeout: T});
    await idle(page);
    await sleep(1500);
    const text = flat(await win.innerText(), 1500);
    await page.keyboard.press('Escape');
    await sleep(800);
    await idle(page);
    return {found: true, text};
}

/** Settings › Users & Roles: press "Disable" / "Enable" on the user's row and confirm. Returns what the window said. */
async function setDisabled(page, app, username, email, disable) {
    await page.goto(app.url(`/index.php/${app.contextPath}${loc(app)}/management/settings/access`));
    await idle(page);
    const vue = page.getByRole('table', {name: /^Current Users \(/});
    const out = {};
    if (await vue.first().isVisible({timeout: 15_000}).catch(() => false)) {
        out.list = 'Current Users (Vue list)';
        const row = vue.locator('tbody tr').filter({hasText: email}).first();
        await row.waitFor({timeout: T});
        await row.getByRole('button', {name: /Options|userAccess\.management\.options/}).click();
        out.menu = (await page.getByRole('menuitem').allInnerTexts()).map((s) => flat(s));
        await page.getByRole('menuitem', {name: disable ? 'Disable User' : /^Enable/}).first().click();
    } else {
        out.list = 'users grid';
        const grid = page.locator('[id^="component-grid-settings-user-usergrid"]').first();
        await grid.waitFor({timeout: T});
        const row = grid.locator('tr.gridRow').filter({hasText: username}).first();
        await row.locator('a.show_extras').click();
        const actions = row.locator('xpath=following-sibling::tr[1]').locator('a');
        out.menu = (await actions.allInnerTexts()).map((s) => flat(s)).filter(Boolean);
        await actions.filter({hasText: disable ? /^\s*Disable\s*$/ : /^\s*Enable\s*$/}).first().click();
    }
    const dialog = page.locator('[role="dialog"]:visible').last();
    await dialog.waitFor({timeout: T});
    await idle(page);
    const reason = dialog.locator('textarea[name="disableReason"]');
    await reason.waitFor({timeout: T}).catch(() => {});
    out.window = flat(await dialog.innerText(), 400);
    if (disable && (await reason.count())) await reason.fill('Account closed');
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await dialog.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(1000);
    return out;
}

module.exports = {T, flat, old, loc, sleep, user, assignments, openWorkflow, panel, discussion, setDisabled};
