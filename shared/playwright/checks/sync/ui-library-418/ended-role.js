// Reach check of the kept walk in this folder (U35 A19): a participant whose role in the journal has
// ended (Users & Roles › "Edit User", the role unticked) drops off the panel's list the same way.
// OJS only, submission 2, minoue (Section editor, recommend only). Reads the panel's own request.
// Run: [PKP_E2E_LINE=<line>] PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/sync/ui-library-418/ended-role.js
const {forEachApp, launch, signIn, record, sql} = require('../../../probe');

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const {page, close} = await launch(app);
    const o = {};
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        const get = async () => {
            const r = await page.request.get(app.url(`/index.php/${app.contextPath}/api/v1/submissions/2/participants/3`));
            return (await r.json()).map((u) => u.fullName);
        };
        o.before = await get();
        const uid = Number(sql(app, `select user_id from users where username = 'minoue'`));
        sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = ${uid} and user_group_id = 5`);
        o.roleEnded = await get();
        o.stored = sql(app, `select count(*) from stage_assignments where submission_id = 2 and user_id = ${uid}`);
        sql(app, `update user_user_groups set date_end = null where user_id = ${uid} and user_group_id = 5`);
        o.restored = await get();
        console.log('[ended-role]', JSON.stringify(o));
    } finally {
        record('ended-role', o);
        await close();
    }
});
