// rr1204a S1: a DELETE naming a response the round does not hold forgets the round's standing request
// (pkp/pkp-lib#13905, lib/pkp 04cdcf19ae). Scratch context; API keys made on each user's Profile › API Key.
//   Kept 2026-12-04 (upstream session) for ci-triage "Open regressions" and docs/reports/2026-12-04-pkp-lib-13905.md.
//   Run: PROBE_FEATURE=sync PROBE_AGENT=<a> node bin/probe.js <ojs|omp> shared/playwright/checks/sync/pkp-lib-13905/stray-delete.js
//   Reads fixed when "A3 after stray delete" still reads isAuthorResponseRequested true and "A4" answers 200 (and B5/B6 the same).
//   A: request (200), second request (409, control), DELETE …/authorResponse/999999, then the round's flag,
//      the author's card and the author's POST.
//   B (the stale-table path): request, author responds, editor deletes it (legit), editor requests again,
//      author card shown (control), editor deletes the old id again (stale), then flag, card, author's POST.
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, tag, sql, serverLog} =
    require('../../../probe');

forEachApp(async (app) => {
    const t = tag('s1');
    const sec = `${t}se`, aut = `${t}au`, rev = `${t}rv`;
    await app.api.createContext({tag: t, users: [
        {username: sec, givenName: 'Sena', familyName: 'Editor', email: `${sec}@mail.test`, roles: ['sectionEditor']},
        {username: aut, givenName: 'Ada', familyName: 'Author', email: `${aut}@mail.test`, roles: ['author']},
        {username: rev, givenName: 'Rae', familyName: 'Viewer', email: `${rev}@mail.test`, roles: ['externalReviewer']},
    ]});
    const seed = async (s) => {
        const r = await app.api.createSubmission({tag: `${t}${s}`, context: t, submitter: aut, title: `Stray delete ${s} ${t}`,
            participants: [{username: sec, role: 'sectionEditor'}], decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: rev, status: 'completed'}]}]});
        const pub = Number(sql(app, `select current_publication_id from submissions where submission_id = ${r.submissionId}`));
        const authorId = Number(sql(app, `select author_id from authors where publication_id = ${pub} order by seq, author_id limit 1`));
        return {id: r.submissionId, round: r.reviewRounds[0].id, authorId};
    };
    const A = await seed('a'), B = await seed('b');
    const out = {app: app.name, tag: t, A, B, steps: []};
    const log = serverLog(app);
    const {page, close} = await launch(app);
    const keyOf = async (user) => {
        await signIn(page, user, {contextPath: t});
        await page.goto(app.url(`/index.php/${t}/en/user/profile`)); await idle(page);
        await page.getByRole('tab', {name: /API Key/i}).or(page.getByRole('link', {name: /API Key/i})).first().click();
        await idle(page); await page.waitForTimeout(1500);
        let key = await page.locator('form#apiProfileForm input[name="apiKey"]').inputValue().catch(() => '');
        if (!key || key.length < 20) {
            await page.locator('form#apiProfileForm').getByRole('button', {name: 'Create API Key', exact: true}).click();
            await page.waitForTimeout(1500); await idle(page);
            key = await page.locator('form#apiProfileForm input[name="apiKey"]').inputValue().catch(() => '');
        }
        await shot(page, `apikey-${user === sec ? 'editor' : 'author'}`);
        await signOut(page);
        if (!key || key.length < 20) throw new Error(`no API key for ${user}: ${key}`);
        return key;
    };
    const keys = {[sec]: await keyOf(sec), [aut]: await keyOf(aut)};
    const call = async (label, user, method, p, data) => {
        const from = log.mark();
        const res = await fetch(app.url(`/index.php/${t}/api/v1/${p}`), {method,
            headers: {'Content-Type': 'application/json', Authorization: `Bearer ${keys[user]}`},
            body: data === undefined ? undefined : JSON.stringify(data)});
        const text = await res.text(); let body; try { body = JSON.parse(text); } catch (_) { body = text.slice(0, 400); }
        const errs = log.since(from, {only: `/${t}/`});
        const row = {label, as: user === sec ? 'editor' : 'author', request: `${method} ${p}`, status: res.status, body, ...(errs.length ? {serverErrors: errs.slice(0, 3)} : {})};
        out.steps.push(row); console.log(`[s1] ${label}: ${res.status} ${JSON.stringify(body).slice(0, 200)}`);
        return row;
    };
    const roundState = async (label, S) => {
        const r = await call(label, sec, 'GET', `submissions/${S.id}`);
        const rr = (r.body.reviewRounds || []).find((x) => x.id === S.round) || {};
        r.body = {isAuthorResponseRequested: rr.isAuthorResponseRequested, dateAuthorResponseRequested: rr.dateAuthorResponseRequested,
            authorResponseId: rr.authorResponse ? rr.authorResponse.id : null};
        r.db = sql(app, `select setting_name, setting_value, setting_type from review_round_settings where review_round_id = ${S.round} order by setting_name`);
        console.log(`[s1]   ${JSON.stringify(r.body)} db=${JSON.stringify(r.db)}`);
        return r.body;
    };
    const card = async (label, S) => {
        await signIn(page, aut, {contextPath: t});
        await page.goto(app.url(`/index.php/${t}/en/dashboard/mySubmissions?workflowSubmissionId=${S.id}`));
        await idle(page); await page.waitForTimeout(2000); await idle(page);
        const dlg = page.getByRole('dialog').first();
        const heading = await dlg.getByRole('heading', {name: 'Author Response', exact: true}).count();
        const submitBtn = await dlg.getByRole('button', {name: 'Submit Response', exact: true}).count();
        const sc = await screen(page);
        record(`card-${label}`, sc);
        await shot(page, `card-${label}`);
        await signOut(page);
        const row = {label, authorCardHeading: heading, submitResponseButton: submitBtn};
        out.steps.push(row); console.log(`[s1] card ${label}: ${JSON.stringify(row)}`);
        return row;
    };
    const email = {subject: 'Request For Author Response To Reviewer Feedback', body: '<p>Please respond to the reviews.</p>', locale: 'en', cc: [], bcc: [], attachments: []};
    const response = (S, text) => ({authorResponse: {en: `<p>${text}</p>`}, associatedAuthorIds: [S.authorId]});
    const base = (S) => `reviews/${S.id}/${S.round}/authorResponse`;
    try {
        // A: a stray id
        await roundState('A0 before', A);
        await call('A1 request', sec, 'POST', `${base(A)}/requestResponse`, email);
        await roundState('A1 after request', A);
        await call('A2 second request (control, 409 intended)', sec, 'POST', `${base(A)}/requestResponse`, email);
        await card('A2-author-card-before-stray-delete', A);
        await call('A3 DELETE a response id the round does not hold', sec, 'DELETE', `${base(A)}/999999`);
        await roundState('A3 after stray delete', A);
        await card('A3-author-card-after-stray-delete', A);
        await call('A4 author submits a response', aut, 'POST', `${base(A)}/`, response(A, 'rr1204a answer A'));
        // B: the stale-table path
        await call('B1 request', sec, 'POST', `${base(B)}/requestResponse`, email);
        const r1 = await call('B2 author responds', aut, 'POST', `${base(B)}/`, response(B, 'rr1204a answer B1'));
        const oldId = r1.body && r1.body.id;
        if (!oldId) throw new Error('B2: no response id');
        await call('B3 editor deletes the response (legitimate)', sec, 'DELETE', `${base(B)}/${oldId}`);
        await roundState('B3 after delete', B);
        await call('B4 editor requests again', sec, 'POST', `${base(B)}/requestResponse`, email);
        await roundState('B4 after new request', B);
        await card('B4-author-card-after-new-request', B);
        await call('B5 stale DELETE of the old id', sec, 'DELETE', `${base(B)}/${oldId}`);
        await roundState('B5 after stale delete', B);
        await card('B5-author-card-after-stale-delete', B);
        await call('B6 author answers the new request', aut, 'POST', `${base(B)}/`, response(B, 'rr1204a answer B2'));
    } finally {
        record('s1', out);
        await close();
    }
});
