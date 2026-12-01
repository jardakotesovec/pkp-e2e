// Kept check for pkp/pkp-lib#13910 (the `ore` port of pkp/pkp-lib#13593, author-response
// confirmation), regression read rr1201ore S1 and S2 (.reports/sync/rr1201ore/suspicions.md).
//
// What it shows. On OJS `ore` a site upgraded from 3.5 through `php tools/upgrade.php upgrade`
// has no `review_round_author_responses.date_confirmed` / `date_reverted` (`ore`'s upgrade.xml
// lists no I13593_ line). There an author response on a published article whose round's reviews
// are all public is never in the open record (`authorResponse: null`), and the editor's
// `PUT …/authorResponse/{id}/confirmation {"markAs":"confirmed"}` answers 500 (column missing).
// Phase `migrated` runs the by-hand migration the issue prescribes and shows the response back
// (stamped confirmed), the confirm/revert PUTs answering 200, then runs the migration a second
// time (S2: does `up` on a database that has the columns fail?).
//
// The state, the least the code needs: one SQL UPDATE makes the three review assignments of
// round 1 of the dataset's published submission 1 accepted, completed, considered and public
// (the 3.5 dataset has no public review; a recommendation set where none is, as a reviewer's
// submit sets one); the author response is posted through the API by the
// submission's author `amwandenga`, as the author's form posts it (round 1 is "accepted", so the
// author may respond without a request).
//
// How to run (a fresh reload of the 3.5 dataset upgraded at the `ore` tip first, every time):
//   PKP_E2E_LINE=ore PKP_E2E_DATASET_BRANCH=stable-3_5_0 npm run fleet-prep -- --feature sync-ore-13593 --dataset 2 --reset --apps ojs
//   P13910_PHASE=upgraded PKP_E2E_LINE=ore PROBE_FEATURE=sync-ore-13593 PROBE_AGENT=rr1201 PROBE_RUN=r1 \
//     node bin/probe.js ojs shared/playwright/checks/sync/ore/pkp-lib-13910/walk.js
//   (reload again, then P13910_PHASE=migrated …). On `main` (control: main's upgrade.xml lists
//   I13593_) the same with PKP_E2E_LINE unset and P13910_PHASE=upgraded.
// Writes .reports/sync/rr1201ore/walk-<line>-<phase>[-<PROBE_RUN>].json. No assertions: the reader judges.
//
// When it reads fixed. Phase `upgraded`: `schema.hasDateConfirmed` true after the upgrade (an
// `ore` upgrade.xml line for I13593_), so the PUT answers 200 and, once confirmed, the open
// record carries the response. Phase `migrated`: `migrationAgain.exit` 0 with no ERROR (a
// `hasColumn` guard, as I13530_ has), and `date_confirmed` not re-stamped by the second run.
const fs = require('fs');
const path = require('path');
const {execFileSync, spawnSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, sql, serverLog, apiAs, idle} = require('../../../../probe');

const PHASE = process.env.P13910_PHASE || 'upgraded';
const RUN = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
const REPO = path.resolve(__dirname, '../../../../../..');
const OUT = path.join(REPO, '.reports/sync/rr1201ore');
const MIGRATION = 'PKP\\migration\\upgrade\\v3_6_0\\I13593_AddDateConfirmedAndDateRevertedToReviewRoundAuthorResponses';
const SUBMISSION = 1; // dataset: published, round 1 "accepted", author amwandenga (author id 1)
const ROUND = 1;
const TEXT = 'rr1201ore author response marker';
// The article page is not read: OpenReviewComponent's `openReviewConfig` is assigned by
// ArticleHandler but no template of OJS `ore` (nor `main`) renders it; the JATS follows the same
// resource (jatsTemplate PeerReview::create()), and oaiJats is off in the dataset.

const cols = (app) => sql(app, "select column_name from information_schema.columns where table_name='review_round_author_responses' order by ordinal_position").split('\n');
const rows = (app) => {
    const c = cols(app);
    const pick = ['response_id', 'review_round_id', 'user_id', ...c.filter((x) => /^date_/.test(x))];
    const head = pick.join('|');
    const body = sql(app, `select concat_ws('|', ${pick.map((x) => `coalesce(${x}::text, 'null')`).join(', ')}) from review_round_author_responses order by response_id`);
    return `${head}\n${body}`.split('\n');
};
const migrate = (app, direction = 'up') => {
    const r = spawnSync('php', ['lib/pkp/tools/migration.php', MIGRATION, direction], {
        cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}, encoding: 'utf8',
    });
    return {exit: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim().slice(0, 1500)};
};

forEachApp(async (app) => {
    const result = {phase: PHASE, line: app.line || 'main', db: app.db, at: new Date().toISOString()};
    const log = serverLog(app);
    const api = (p) => app.url(`/index.php/${app.contextPath}/api/v1/${p}`);
    result.schema = {columns: cols(app)};
    result.schema.hasDateConfirmed = result.schema.columns.includes('date_confirmed');
    result.schema.hasDateReverted = result.schema.columns.includes('date_reverted');
    result.versions = sql(app, "select major||'.'||minor||'.'||revision||'.'||build from versions where current=1 and product_type='core'");
    result.migrationsInVersionsLog = sql(app, "select count(*) from information_schema.tables where table_name='migrations'");

    // The state: round 1's reviews accepted, completed, considered, public (one UPDATE).
    result.stateSql = sql(app, `update review_assignments set date_confirmed = coalesce(date_confirmed, now()), date_completed = coalesce(date_completed, now()),
        considered = 3, date_considered = now(), is_review_publicly_visible = true, declined = 0, cancelled = 0,
        reviewer_recommendation_id = coalesce(reviewer_recommendation_id, (select min(reviewer_recommendation_id) from reviewer_recommendations where context_id = 1))
        where review_round_id = ${ROUND} returning review_id`).split('\n');

    const {page, close} = await launch(app);
    const step = async (name, fn) => {
        const from = log.mark();
        let value;
        try { value = await fn(); } catch (e) { value = {error: String(e).slice(0, 500)}; }
        result[name] = {...value, serverLog: log.since(from).slice(0, 12)};
    };
    const openRecord = async (label) => {
        await signOut(page);
        const r = await page.request.get(api(`peerReviews/open/submissions/${SUBMISSION}`), {failOnStatusCode: false});
        const body = await r.json().catch(() => null);
        const rounds = (body && body.reviewRounds) || [];
        const many = await page.request.get(api(`peerReviews/open/submissions?submissionIds=${SUBMISSION}`), {failOnStatusCode: false});
        const manyBody = await many.json().catch(() => null);
        return {
            label,
            status: r.status(),
            rounds: rounds.map((x) => ({roundId: x.roundId, reviews: (x.reviews || []).length, authorResponse: x.authorResponse})),
            manyStatus: many.status(),
            manyAuthorResponse: Array.isArray(manyBody) ? manyBody.map((s) => (s.reviewRounds || []).map((x) => x.authorResponse)) : manyBody,
        };
    };
    try {
        // The author posts the response, as the author's form does.
        await step('authorPost', async () => {
            await signIn(page, 'amwandenga', {contextPath: app.contextPath});
            await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/mySubmissions`));
            await idle(page);
            const r = await apiAs(page, 'POST', `reviews/${SUBMISSION}/${ROUND}/authorResponse`, {
                authorResponse: {en: `<p>${TEXT}</p>`}, associatedAuthorIds: [1],
            });
            const body = await r.json().catch(() => null);
            return {status: r.status(), id: body && body.id, isConfirmed: body && body.isConfirmed, dateConfirmed: body && body.dateConfirmed};
        });
        const responseId = result.authorPost.id || Number(sql(app, `select max(response_id) from review_round_author_responses where review_round_id=${ROUND}`)) || null;
        result.rowsAfterPost = rows(app);

        if (PHASE === 'migrated') {
            result.migrationFirst = migrate(app);
            result.schemaAfterMigration = cols(app);
            result.rowsAfterMigration = rows(app);
        }

        await step('openRecordBefore', () => openRecord('signed out, after the response was posted'));

        // The manager (dbarnes, Journal editor/manager) reads it and confirms it.
        await step('managerGet', async () => {
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
            await idle(page);
            const r = await apiAs(page, 'GET', `reviews/${SUBMISSION}/${ROUND}/authorResponse/${responseId}`);
            const b = await r.json().catch(() => null);
            return {status: r.status(), isConfirmed: b && b.isConfirmed, dateConfirmed: b && b.dateConfirmed, dateReverted: b && b.dateReverted};
        });
        const confirmation = async (markAs) => {
            const r = await apiAs(page, 'PUT', `reviews/${SUBMISSION}/${ROUND}/authorResponse/${responseId}/confirmation`, {markAs});
            const text = await r.text();
            let b = null;
            try { b = JSON.parse(text); } catch (e) { /* not JSON */ }
            return {markAs, status: r.status(), body: b ? {isConfirmed: b.isConfirmed, dateConfirmed: b.dateConfirmed, dateReverted: b.dateReverted, error: b.error, errorMessage: b.errorMessage} : text.slice(0, 600)};
        };
        if (PHASE === 'migrated') {
            await step('putReverted', () => confirmation('reverted'));
            await step('openRecordAfterRevert', () => openRecord('signed out, after the revert'));
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
            await idle(page);
        }
        await step('putConfirmed', () => confirmation('confirmed'));
        result.rowsAfterPut = rows(app);
        await step('openRecordAfter', () => openRecord('signed out, after the confirm PUT'));

        if (PHASE === 'migrated') {
            // S2: the by-hand command again, on a database that has the columns.
            const before = rows(app);
            result.migrationAgain = migrate(app);
            result.rowsBeforeAgain = before;
            result.rowsAfterAgain = rows(app);
            result.schemaAfterAgain = cols(app);
        }
    } finally {
        await close();
    }
    fs.mkdirSync(OUT, {recursive: true});
    const file = path.join(OUT, `walk-${result.line}-${PHASE}${RUN}.json`);
    fs.writeFileSync(file, JSON.stringify(result, null, 2));
    console.log(`walk: wrote ${path.relative(REPO, file)}`);
});
