// U27 A60 issue walk (docs/issues/U27-A60-unknown-recommendation-logged-then-server-error.md): the
// Reviewers table's older "review-read" request, which no window sends on main since the Review
// Details windows replaced the old "Read Review" window, fails on the server when it carries a
// recommendation the journal does not have, after the submission's Activity Log has recorded the
// recommendation as set by the editor; with a value that is not a number it fails too.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), `publicknowledge`.
// The kit builds nothing. The request is the Steps' console snippet (lib.js sendReviewRead), sent in
// dbarnes's own session from the workflow page. A preprint server has no review stage: not walked.
//
// MODE=walk (default), OJS submission 7 (Paul Hudson's completed review); OMP submission 16 (Adela
//   Gallego's) as the press control (its handler takes no recommendation):
//   1-4  dbarnes opens the workflow, reads the row, "Read Review" and the "Activity Log";
//   5-6  the snippet with VALUE 99999, then the reload: row, "Read Review", "Activity Log";
//   7-8  the same with VALUE abc.
//   The field is `reviewerRecommendationId` on main, `recommendation` on stable-3_5_0 (the field
//   3.5's own "Read Review" window posts).
// MODE=nb, the neighbour alone (OJS: the path the fix must leave alone): "Read Review" > "Modify
//   Review" > another recommendation > "Save Changes"; the row, the window and the "Activity Log" after.
//
// Reset first:  npm run fleet-prep -- --feature issues-hk30b --dataset 5 --reset
// Run (main):   bin/app-lock.sh shared ojs,omp -- env PROBE_FEATURE=issues-hk30b PROBE_AGENT=hk30b \
//                 node bin/probe.js all shared/playwright/checks/issues/unknown-recommendation-logged-then-server-error/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-hk30b-3_5 in front.
// Facts: .reports/<feature>/hk30b/a60-facts-<mode>[-<run>]-<app>.json; screens a60-<mode>-<n>-….
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, sql, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[a60 ops] no review stage: not walked'); return; }
    if (MODE === 'nb' && app.name !== 'ojs') { console.log(`[a60 ${app.name}] neighbour is OJS only`); return; }
    const c = L.CASES[app.name];
    const line = app.line || 'main';
    const FIELD = line === 'stable-3_5_0' ? 'recommendation' : 'reviewerRecommendationId';
    const recCol = line === 'stable-3_5_0' ? 'recommendation' : 'reviewer_recommendation_id';
    const o = {app: app.name, line, mode: MODE, submission: c.id, reviewer: c.reviewer, field: FIELD, sends: []};
    const slog = serverLog(app);
    const {page, close} = await launch(app);
    let n = 0;
    const snap = async (name) => {
        const label = `a60-${MODE}-${String(++n).padStart(2, '0')}-${name}`;
        record(label, await screen(page).catch((e) => ({url: page.url(), error: L.flat(e.message, 200)})));
        await shot(page, label).catch(() => {});
        return label;
    };
    const step = async (key, fn) => {
        let v;
        try { v = await fn(); } catch (e) { v = {threw: L.flat(e.message, 400)}; await shot(page, `a60-${MODE}-${key}-threw`).catch(() => {}); }
        o[key] = v;
        console.log(`[a60 ${app.name} ${line} ${MODE}] ${key}`, JSON.stringify(v).slice(0, 1500));
        return v;
    };
    const raId = () => sql(app, `select review_id from review_assignments where submission_id=${c.id} and reviewer_id=(select user_id from users where username='${c.username}')`).trim();
    const stored = () => {
        const col = app.name === 'omp' ? 'null' : `coalesce(${recCol}::text,'null')`;
        return sql(app, `select ${col}||'|considered='||considered||'|completed='||(date_completed is not null) from review_assignments where review_id=${raId()}`).trim();
    };
    const proxyRows = () => sql(app, `select count(*) from event_log where assoc_type=1048585 and assoc_id=${c.id} and message='log.review.reviewRecommendationSetByProxy'`).trim();
    const readAll = async (tag) => {
        await L.openWorkflow(page, app, c.id);
        const r = {snap: await snap(`${tag}-workflow`)};
        r.row = await L.readRow(page, c.reviewer);
        r.readReview = await L.readReview(page, c.reviewer).catch((e) => ({threw: L.flat(e.message, 200)}));
        r.readReviewSnap = await snap(`${tag}-read-review`);
        if (r.readReview && r.readReview.text) await L.closeTop(page);
        r.activityLog = await L.readActivityLog(page).catch((e) => ({threw: L.flat(e.message, 200)}));
        r.stored = stored();
        r.proxyRowsStored = proxyRows();
        return r;
    };
    try {
        await step('signIn', async () => { await signIn(page, 'dbarnes', {contextPath: app.contextPath}); await idle(page); return page.url(); });
        if (MODE === 'walk') {
            await step('before', () => readAll('before'));
            for (const VALUE of ['99999', 'abc']) {
                const from = slog.mark();
                const sent = await step(`send-${VALUE}`, () => L.sendReviewRead(page, {SUBMISSION: c.id, REVIEWER: c.reviewer, FIELD, VALUE}));
                sent.serverLog = slog.since(from).map((l) => L.flat(l, 500)).slice(0, 6);
                o.sends.push({VALUE, ...sent});
                await step(`after-${VALUE}`, () => readAll(`after-${VALUE}`));
            }
        } else {
            await step('nbBefore', () => readAll('nb-before'));
            await L.openWorkflow(page, app, c.id);
            const from = slog.mark();
            await step('nbModify', () => L.modifyRecommendation(page, c.reviewer, (opts, cur) => (opts.find((x) => x.label !== cur && x.label !== 'Decline Submission') || opts[0]).label));
            o.nbModify.serverLog = slog.since(from).map((l) => L.flat(l, 500)).slice(0, 6);
            await step('nbAfter', () => readAll('nb-after'));
        }
    } finally {
        record(`a60-facts-${MODE}`, o);
        await signOut(page).catch(() => {});
        await close();
    }
});
