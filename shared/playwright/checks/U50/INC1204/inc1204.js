// U50 claim check, chunk INC1204 — what the "Just published" issue email lists for the issue's identifiers (DOI, URN),
// against the issue's page and the home page's "Current Issue" (docs/specs/U50-issues.md Fields "The issue's page"
// row "URN:" and "DOI:" lines; Side effects "The issue email" and "The notification"; register A24, A25;
// incidentals row INC1204, docs/tracking/incidentals.md, first seen in the A24/A25 report walks on PKP's dataset).
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U50 PROBE_FEATURE=U50 PROBE_AGENT=ccI1204 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U50/INC1204/inc1204.js
//   (then PROBE_RUN=r2 the same). PHASES=pk in front reads only publicknowledge's current issue and home page, signed
//   out (an issue with no DOI and no URN; the full run reads them too). One script, no other part, no state file: every run seeds
//   its own scratch journals (tag prefix u50i4) and drives them from scratch. Runs one after another are cleaner than
//   at once: the "not sent during the press" read can be raced by another run's job drain. OMP and OPS have no
//   issues (spec title badge {OJS}): the script records that and returns on them.
//
// OJS scratch journals through `POST scenarios/context`; DOIs on for "Articles" and "Issues", prefix 10.99999,
// "Custom pattern" (Submissions `jpk.a%a`); the URN plugin on for issues (prefix urn:nbn:de:0000-, its issue
// pattern `jpk.v%vi%i&u`). Accounts: mg (Journal Manager, who publishes), rd (Reader), au (Author).
//   A  Issues pattern `jpk.v%vi%i&x`. A1 Vol. 1 No. 1 (2025) published 2025-03-01 (article; DOI made by the seed),
//      A2 Vol. 1 No. 2 (2026) unpublished (article scheduled), A3 Vol. 1 No. 3 (2026) unpublished.
//      E1 the DOI made by the press:  A2 "Publish Issue" (mail box as it arrives, ticked) › OK.
//      E2 the DOI held before a first publish: DOIs › "Issues" › tick A3 › "Assign DOIs"; A3 "Publish Issue" › OK.
//      E3 the DOI held, published again: A2 "Unpublish Issue" › OK; A2 "Publish Issue" › OK.
//   Q  Issues pattern `jpk.v%vi%i<x"q'`. Q1 Vol. 1 No. 1 (2025) published (DOI made by the seed), Q2 Vol. 1 No. 2
//      (2026) unpublished. E4 Q2 "Publish Issue" › OK (made by the press); E5 Q2 unpublished and published again.
// After each press: the reader's and the publisher's inbox read at once (before any job drain), then the queue
// drained (kit drainJobs) and both copies read: From, subject, the issue link, every `.pub_id` block and resolver
// href the HTML holds, the footer; the HTML saved through outFile(). Signed out after each state: the issue's page
// and the home page's "Current Issue" (identifier lines, the markup's hrefs, the DOI and URN links pressed against
// a stub resolver). The Publish Issue window is read each time and once left with "Cancel" after unticking the box
// (sweep). The manager's Settings › Workflow and Emails screens are read for "Issue Published Notify". Database
// reads (psql SELECT through the kit's sql()) are evidence only. No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, serverLog, drainJobs, outFile} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (h) => String(h || '').replace(/<[^>]+>/g, ' ');
const RUN = process.env.PROBE_RUN || 'r0';
const log = (...a) => console.log('[inc1204]', ...a);
const NOTIFY_PUBLISHED_ISSUE = 268435477; // 0x10000015, Notification::NOTIFICATION_TYPE_PUBLISHED_ISSUE (OJS)

forEachApp(async (app) => {
    if (app.name !== 'ojs') {
        record('i4-absence', {note: 'OMP and OPS install no issues (spec title badge {OJS}); not driven by this chunk'});
        return;
    }
    const {IssuesAdmin, ISSUES_TEXT: TEXT, ISSUES_REQUEST: REQUEST} = require('../../../pages/IssuesPages.js');
    const {DoisPage} = require('../../../pages/DoisPages.js');
    const facts = (k, v) => { record('i4-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 2500)); };
    const u = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const slog = serverLog(app);
    const from = slog.mark();

    // ------------------------------------------------------------------ publicknowledge, read only: an issue with no DOI and no URN
    async function pkRead() {
        const v = await launch(app);
        try {
            const out = {};
            for (const [k, p] of [['current', '/issue/current'], ['home', '']]) {
                await v.page.goto(app.url(`/index.php/${app.contextPath}${p}`)); await idle(v.page).catch(() => {});
                const s = await screen(v.page);
                record(`i4-pk-${k}`, s); await shot(v.page, `i4-pk-${k}`).catch(() => {});
                out[k] = {url: v.page.url().replace(/^.*index\.php/, ''), heading: flat(await v.page.locator('main h1, .page h1').first().innerText().catch(() => null), 120),
                    ids: await v.page.locator(k === 'home' ? '.current_issue .pub_id' : '.obj_issue_toc .pub_id').allInnerTexts().then((a) => a.map((x) => flat(x, 200))),
                    tocHeading: flat(await v.page.locator(k === 'home' ? '.current_issue .obj_issue_toc .heading' : '.obj_issue_toc .heading').first().innerText().catch(() => null), 300)};
            }
            return out;
        } finally { await v.close(); }
    }
    facts('pk', await pkRead());
    if (process.env.PHASES === 'pk') return;

    // ------------------------------------------------------------------ seed
    const t = tag('u50i4');
    const doiBase = (issuePattern) => ({enableDois: true, doiPrefix: '10.99999', enabledDoiTypes: ['publication', 'issue'], doiSuffixType: 'customPattern',
        doiPublicationSuffixPattern: 'jpk.a%a', doiIssueSuffixPattern: issuePattern});
    const urn = {urnpubidplugin: {enabled: true, settings: {enableIssueURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'pattern',
        urnIssueSuffixPattern: 'jpk.v%vi%i&u', urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/'}}};
    const users = (k) => [{username: `${t}${k}mg`, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
        {username: `${t}${k}rd`, givenName: 'Rita', familyName: 'Reader', roles: ['reader']},
        {username: `${t}${k}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']}];
    const A = await app.api.createContext({tag: `${t}a`, context: {name: `U50 I4 A ${t}`, acronym: 'JPKA'}, ...doiBase('jpk.v%vi%i&x'), plugins: urn,
        users: users('a'),
        issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}, {volume: 1, number: 3, year: 2026}]});
    const Q = await app.api.createContext({tag: `${t}q`, context: {name: `U50 I4 Q ${t}`, acronym: 'JPKQ'}, ...doiBase('jpk.v%vi%i<x"q\''), plugins: urn,
        users: users('q'),
        issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}]});
    const sub = async (C, k, key, title, issue) => {
        const r = await app.api.createSubmission({context: C.path, submitter: `${t}${k}au`, tag: `${t}${key}`, title: `${title} ${t}`, issue, published: true});
        return {id: r.submissionId, title: `${title} ${t}`};
    };
    const arts = {
        a1: await sub(A, 'a', 'x1', 'I4 A1 Tidal Patterns', {volume: 1, number: 1, year: 2025}),
        a2: await sub(A, 'a', 'x2', 'I4 A2 Coastal Winds', {volume: 1, number: 2, year: 2026}),
        q2: await sub(Q, 'q', 'x3', 'I4 Q2 Storm Surges', {volume: 1, number: 2, year: 2026}),
    };
    const [a1, a2, a3] = A.issues.map((i) => i.id);
    const [q1, q2] = Q.issues.map((i) => i.id);
    const N = {a1: 'Vol. 1 No. 1 (2025)', a2: 'Vol. 1 No. 2 (2026)', a3: 'Vol. 1 No. 3 (2026)', q1: 'Vol. 1 No. 1 (2025)', q2: 'Vol. 1 No. 2 (2026)'};
    const dbIds = (ctxId) => sql(app, `select i.issue_id, i.published, (i.issue_id = (select current_issue_id from journals j where j.journal_id=i.journal_id)) as current, d.doi, (select string_agg(setting_name||'='||setting_value, ', ') from issue_settings s where s.issue_id=i.issue_id and setting_name like 'pub-id%') from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${ctxId} order by 1`);
    const S = {t, run: RUN, A: {path: A.path, id: A.contextId, name: `U50 I4 A ${t}`, issues: {a1, a2, a3}}, Q: {path: Q.path, id: Q.contextId, name: `U50 I4 Q ${t}`, issues: {q1, q2}}, arts};
    facts('seed', {...S, dbA: dbIds(S.A.id), dbQ: dbIds(S.Q.id)});

    const mgr = await launch(app);
    const vis = await launch(app); // signed out throughout
    const page = mgr.page;
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({type: d.type(), message: d.message(), url: page.url()});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const hits = [];
    for (const pat of ['https://doi.org/**', 'https://nbn-resolving.de/**']) {
        await vis.context.route(pat, (route) => { hits.push(route.request().url()); route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>resolver stub</body></html>'}); });
    }

    async function snap(name, p = page) {
        let s;
        try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300)}; }
        record(name, s);
        await shot(p, name).catch(() => {});
        return s;
    }
    const readIds = (p, scope) => p.evaluate((scope) => {
        const root = scope ? document.querySelector(scope) : document.body;
        if (!root) return null;
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        return [...root.querySelectorAll('.pub_id')].map((d) => {
            const a = d.querySelector('a');
            return {cls: d.className, type: f(d.querySelector('.type')?.innerText), text: f(d.querySelector('.id')?.innerText), hrefAttr: a ? a.getAttribute('href') : null};
        });
    }, scope);
    async function rawHrefs(p, url) {
        const r = await p.request.get(url).catch((e) => ({err: flat(e.message, 200)}));
        if (r.err) return r;
        const body = await r.text();
        return {status: r.status(), idHrefs: [...body.matchAll(/href="([^"]*(?:doi\.org|nbn-resolving\.de)[^"]*)"/g)].map((m) => m[1]),
            rawLtQuote: (body.match(/<x"q/g) || []).length};
    }
    async function pressIds(p, scope) {
        const out = [];
        const links = p.locator(`${scope} .pub_id a`);
        const n = await links.count();
        for (let i = 0; i < n; i += 1) {
            const at = p.url();
            const before = hits.length;
            const type = flat(await links.nth(i).locator('xpath=ancestor::*[contains(@class,"pub_id")][1]').locator('.type').innerText().catch(() => null));
            await links.nth(i).click().catch(() => {});
            await sleep(1200);
            out.push({type, requested: hits.slice(before)});
            if (p.url() !== at) { await p.goto(at); await idle(p).catch(() => {}); }
        }
        return out;
    }
    async function readerReads(ctx, issueId, name) {
        const p = vis.page;
        const out = {};
        await p.goto(u(ctx, `/issue/view/${issueId}`)); await idle(p).catch(() => {});
        let s = await snap(`${name}-issue`, p);
        out.issuePage = {url: p.url().replace(/^.*index\.php/, ''), heading: flat(await p.locator('main h1, .page h1').first().innerText().catch(() => null), 200),
            ids: await readIds(p, '.obj_issue_toc'), markup: await rawHrefs(p, u(ctx, `/issue/view/${issueId}`)),
            published: flat(await p.locator('.obj_issue_toc .heading .published').first().innerText().catch(() => null), 100), main: flat(s.text?.main, 700)};
        out.issuePage.pressed = await pressIds(p, '.obj_issue_toc .heading');
        await p.goto(u(ctx, '')); await idle(p).catch(() => {});
        s = await snap(`${name}-home`, p);
        out.home = {title: flat(await p.locator('.current_issue .current_issue_title').first().innerText().catch(() => null), 100),
            ids: await readIds(p, '.current_issue'), markup: await rawHrefs(p, u(ctx, '')),
            part: flat(await p.locator('.current_issue').first().innerText().catch(() => null), 700)};
        out.home.pressed = await pressIds(p, '.current_issue');
        return out;
    }

    // ------------------------------------------------------------------ the mail catcher
    async function readMail(to, since, label, {timeoutMs = 90_000} = {}) {
        let msg;
        try { msg = await app.mail.find({to, subject: 'Just published', since, timeoutMs}); } catch (e) { return {found: false, error: flat(e.message, 200)}; }
        const all = await app.mail.count({to, subject: 'Just published', since}).catch(() => null);
        const full = await app.mail.fullMessage(msg.ID);
        const html = full.HTML || '';
        const text = full.Text || '';
        const file = outFile(`i4-mail-${label}.html`);
        fs.writeFileSync(file, html);
        const tocStart = html.indexOf('obj_issue_toc');
        const heading = tocStart >= 0 ? (html.slice(tocStart).match(/<div class="heading">([\s\S]*?)<\/div>\s*(?:<div class="(?:galleys|sections)"|<\/div>)/) || [])[1] : null;
        return {found: true, count: all, subject: full.Subject, from: full.From, to: (full.To || []).map((x) => x.Address), file: file.replace(/^.*\.reports\//, '.reports/'),
            issueLinks: [...html.matchAll(/<a\b[^>]*href="([^"]*issue\/view[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({href: m[1].replace(/^https?:\/\/[^/]+/, ''), text: flat(strip(m[2]), 120)})),
            hasToc: tocStart >= 0,
            tocHeading: heading == null ? null : flat(strip(heading), 400),
            pubIdBlocks: [...html.matchAll(/<div class="pub_id([^"]*)">([\s\S]*?)<\/div>/g)].map((m) => ({cls: flat(m[1], 60), text: flat(strip(m[2]), 200)})),
            resolverHrefs: [...html.matchAll(/href="([^"]*(?:doi\.org|nbn-resolving\.de)[^"]*)"/g)].map((m) => m[1]),
            doiWordHtml: (html.match(/DOI:/g) || []).length, urnWordHtml: (html.match(/URN:/g) || []).length,
            doiWordText: (text.match(/DOI:/g) || []).length, urnWordText: (text.match(/URN:/g) || []).length, textHasDoiOrg: /doi\.org/.test(text),
            rawLtQuote: (html.match(/<x"q/g) || []).length,
            unsubscribe: flat(strip((html.match(/[^<>]*unsubscribe[\s\S]{0,400}/i) || [''])[0]), 400),
            body: flat(strip(html), 2500), textPart: flat(text, 1500)};
    }
    async function inboxNow(to, since) {
        return app.mail.count({to, subject: 'Just published', since}).catch((e) => `error ${flat(e.message, 100)}`);
    }

    // ------------------------------------------------------------------ manager screens
    let who = null;
    async function as(user, ctx) {
        if (who === `${user}@${ctx}`) return;
        await signIn(page, user, {contextPath: ctx}); await idle(page);
        who = `${user}@${ctx}`;
    }
    async function publish(C, k, name, label) {
        const issues = new IssuesAdmin(page, C.path);
        await issues.goto('Future Issues');
        const win = await issues.openPublish(name);
        const s = await snap(`i4-${label}-publish-window`);
        const w = {window: flat(s.text?.dialog, 700), outline: await win.outline().catch(() => null),
            mailTicked: await win.mailBox().isChecked(), assignUrn: (await win.assignBox().count()) ? await win.assignBox().isChecked() : null};
        const since = new Date();
        await win.ok();
        const pressedAt = Date.now();
        await sleep(1500);
        w.notices = (await page.locator('.pkpNotification').allInnerTexts().catch(() => [])).map((x) => flat(x, 200));
        // at once, before any drain: the press queues the email
        w.atOnce = {rd: await inboxNow(`${t}${k}rd@mail.test`, since), mg: await inboxNow(`${t}${k}mg@mail.test`, since), msAfterOk: Date.now() - pressedAt};
        w.jobs = flat(await drainJobs(app).then((x) => JSON.stringify(x)).catch((e) => `error ${e.message}`), 300);
        w.mailRd = await readMail(`${t}${k}rd@mail.test`, since, `${label}-rd`);
        w.mailMg = await readMail(`${t}${k}mg@mail.test`, since, `${label}-mg`);
        w.db = dbIds(C.id);
        return w;
    }
    async function unpublish(C, name, label) {
        const issues = new IssuesAdmin(page, C.path);
        await issues.goto('Back Issues');
        const q = await issues.openQuestion('Back Issues', name, 'Unpublish Issue', TEXT.unpublishQuestion);
        await snap(`i4-${label}-unpublish-question`);
        const r = await issues.answer(q, 'OK', REQUEST.unpublish);
        await idle(page);
        return {status: r && r.status ? r.status() : null, db: dbIds(C.id)};
    }
    async function cancelOnce(C, name, label) {
        // sweep: the window left with "Cancel" after unticking the mail box, then opened again
        const issues = new IssuesAdmin(page, C.path);
        await issues.goto('Future Issues');
        let win = await issues.openPublish(name);
        await win.mailBox().uncheck();
        await win.cancel();
        const out = {afterCancel: dbIds(C.id), dialogs: dialogs.slice()};
        win = await issues.openPublish(name);
        out.reopenedMailTicked = await win.mailBox().isChecked();
        await snap(`i4-${label}-reopened-window`);
        await win.cancel();
        return out;
    }
    async function assignOnDoisPage(C, issueId, label) {
        const d = new DoisPage(page, C.path);
        await d.goto();
        await d.openTab('Issues');
        const before = await snap(`i4-${label}-dois-issues-before`);
        const r = await d.runBulk('Assign DOIs', [issueId], {type: 'issue', list: 'issues'});
        const after = await snap(`i4-${label}-dois-issues-after`);
        return {status: r.status(), before: flat(before.text?.main, 600), after: flat(after.text?.main, 600), notices: after.notices, db: dbIds(C.id)};
    }
    async function templateScreens(C) {
        const out = {};
        await page.goto(u(C.path, '/management/settings/workflow')); await idle(page);
        out.workflowTabs = await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 60))).catch(() => null);
        const emailsTab = page.getByRole('tab', {name: 'Emails', exact: true});
        out.workflowEmailsTab = await emailsTab.count();
        if (out.workflowEmailsTab) { await emailsTab.first().click(); await idle(page); }
        const s1 = await snap('i4-m-settings-workflow');
        out.workflowMain = flat(s1.text?.main, 1200);
        await page.goto(u(C.path, '/management/settings/manageEmails')); await idle(page); await sleep(800);
        const s2 = await snap('i4-m-manage-emails');
        out.manageEmailsUrl = page.url().replace(/^.*index\.php/, '');
        out.manageEmailsHeading = flat(await page.locator('main h1').first().innerText().catch(() => null), 100);
        const item = page.getByText('Issue Published Notify', {exact: true});
        await loc(page, 'Emails: the "Issue Published Notify" item', item);
        out.notifyItem = await item.count();
        out.manageEmailsHasNotify = /Issue Published Notify/.test(s2.text?.main || '');
        out.manageEmailsMain = flat((s2.text?.main || '').split('\n').filter((l) => /Issue|Publish/.test(l)).join(' | '), 800);
        return out;
    }

    try {
        const m = {};
        // ============================================================ before: A1 current (DOI made by the seed)
        facts('a-state0', await readerReads(S.A.path, a1, 'i4-a0'));

        await as(`${t}amg`, S.A.path);
        m.cancelOnce = await cancelOnce(S.A, N.a2, 'a2');
        facts('cancelOnce', m.cancelOnce);
        // E1: the DOI made by the press
        m.e1 = await publish(S.A, 'a', N.a2, 'e1-a2');
        facts('e1', m.e1);
        facts('a-state1', await readerReads(S.A.path, a2, 'i4-a1'));
        // E2: the DOI given on the DOIs page before a first publish
        await as(`${t}amg`, S.A.path);
        try { m.assignA3 = await assignOnDoisPage(S.A, a3, 'a3'); } catch (e) { m.assignA3 = {error: flat(e.message, 400), db: dbIds(S.A.id)}; await snap('i4-a3-dois-error'); }
        facts('assignA3', m.assignA3);
        m.e2 = await publish(S.A, 'a', N.a3, 'e2-a3');
        facts('e2', m.e2);
        facts('a-state2', await readerReads(S.A.path, a3, 'i4-a2'));
        // E3: the DOI held, the issue published again
        await as(`${t}amg`, S.A.path);
        m.unpublishA2 = await unpublish(S.A, N.a2, 'a2');
        m.e3 = await publish(S.A, 'a', N.a2, 'e3-a2again');
        facts('e3', m.e3);
        facts('a-state3', await readerReads(S.A.path, a2, 'i4-a3'));

        // ============================================================ Q: "<", '"', "'" in the DOI
        facts('q-state0', await readerReads(S.Q.path, q1, 'i4-q0'));
        await as(`${t}qmg`, S.Q.path);
        m.e4 = await publish(S.Q, 'q', N.q2, 'e4-q2');
        facts('e4', m.e4);
        m.unpublishQ2 = await unpublish(S.Q, N.q2, 'q2');
        m.e5 = await publish(S.Q, 'q', N.q2, 'e5-q2again');
        facts('e5', m.e5);
        facts('q-state1', await readerReads(S.Q.path, q2, 'i4-q1'));

        // ============================================================ the template's screens, the notification rows
        await as(`${t}amg`, S.A.path);
        m.template = await templateScreens(S.A);
        facts('template', m.template);
        facts('notifications', {
            A: sql(app, `select u.username, count(*) from notifications n join users u on u.user_id=n.user_id where n.context_id=${S.A.id} and n.type=${NOTIFY_PUBLISHED_ISSUE} group by 1 order by 1`),
            Q: sql(app, `select u.username, count(*) from notifications n join users u on u.user_id=n.user_id where n.context_id=${S.Q.id} and n.type=${NOTIFY_PUBLISHED_ISSUE} group by 1 order by 1`),
        });
        facts('dialogs', dialogs);
        facts('theme', sql(app, `select setting_value from journal_settings where journal_id=${S.A.id} and setting_name='themePluginPath'`));
        if (m.e1?.mailRd?.found && !m.e1.mailRd.pubIdBlocks.length && m.e3?.mailRd?.pubIdBlocks?.length) {
            note('"Just published" email (Mailpit): the issue table of contents sits in `div.obj_issue_toc` of the HTML; its identifier lines are `div.pub_id` blocks. Read the reader\'s copy after drainJobs(app) with app.mail.find({to, subject: "Just published", since}); an issue whose DOI the press itself makes carries no DOI block, a re-publish does.');
        }
    } finally {
        try { facts('serverLog', [S.A.path, S.Q.path].map((c) => slog.since(from, {only: `/${c}/`}))); } catch (e) { facts('serverLog', `error ${flat(e.message, 200)}`); }
        await mgr.close(); await vis.close();
    }
});
