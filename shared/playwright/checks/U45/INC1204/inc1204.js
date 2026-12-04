// U45 claim check, chunk INC1204 — the "Custom DOI Suffix Pattern" boxes, the DOI box's character rule, Rule 6c.
// Spec: docs/specs/U45-dois.md Fields row "Custom DOI Suffix Pattern", Fields row "A DOI box", Rule 6c (footnotes c,
// q4, n, q9, q14); incidentals row INC1204 (docs/tracking/incidentals.md, first seen by the U50 check
// shared/playwright/checks/U50/INC1202/inc1202.js).
//
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U45 PROBE_FEATURE=U45 PROBE_AGENT=ccI1204 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U45/INC1204/inc1204.js
//   PROBE_RUN=r1 PROBE_NOTES_FEATURE=U45 PROBE_FEATURE=U45 PROBE_AGENT=ccI1204 node bin/probe.js omp …/inc1204.js
//   (and ops; then PROBE_RUN=r2 the same). PHASES=form,mint,type,reader,peer (default all) narrows a run; every run
//   seeds its own scratch contexts (tag prefix u45i4), so r1 and r2 may run at once. One script, no other part, no
//   state file read across runs.
//
// Scratch contexts per app, every one through `POST scenarios/context`, prefix 10.99999, "Automatic DOI Assignment"
// "Never":
//   F  manager mg, author au; "Journal/Press/Server initials" `J&K q` (mixed case, "&", a space); one published work f1.
//      On screen as mg: the Setup tab under Default / None / Custom pattern (the group, its help, its boxes), every kind
//      ticked, the empty-box refusals, the q4 untick sequence, a plain pattern saved and read back after a reload, the
//      page left once with an unsaved change; then "Assign DOIs" on f1 (the %j / %p initials).
//   M  manager mg, author au; initials JPK; every kind ticked; "Custom pattern" seeded plain; Publisher ID on for works.
//      On screen: every pattern box typed with "&" and saved (read on the page and after a reload), then the final
//      patterns (below, "<", quotes, "&", a space) the same way. Then the DOIs page "Assign DOIs":
//        OJS  a1 published in Vol. 1 No. 1 (2025) with a PDF galley (no pages, no Publisher ID); a2 at Copyediting, no
//             issue (the issue-symbol failure); a3 at Copyediting, given Vol. 1 No. 2 (2026) and Pages "12-34" on
//             "Publication Settings" and a Publisher ID on "Metadata". Issues tab: Vol. 1 No. 1 by "Assign DOIs",
//             Vol. 1 No. 2 by "Publish Issue" › "OK" on Issues › "Future Issues".
//        OMP  b1 published with a format "PDF" (file) and a chapter with "Chapter Page"; b2 at Copyediting with a
//             Publisher ID; b3 at Copyediting (hand-typed DOIs).
//        OPS  p1 published with a galley "PDF"; p2 submitted with a Publisher ID; p3 submitted (hand-typed DOIs).
//      type: a DOI typed by hand in a2 / b3 / p3's work box, one value per "Edit" › "Save" (refusals and passes), the
//      duplicate typed into a1 / b1 / p1's work box; "Edit" › "Save" with no change on a1 / b1 / p1.
//      reader: the work's public page (and OJS Vol. 1 No. 1's) signed out, raw HTML read for every DOI.
//   R  (OJS) peer review DOIs: "Articles" + "Peer Review" ticked, "Custom pattern" `%j.%a`, reviews public by default;
//      a submission in review with a completed review; on screen "Accept Submission", then "Assign DOIs".
// Reads: screen() snapshot (and a PNG) of every screen visited; database reads through the kit's sql() are evidence
// only. No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, serverLog} = require('../../../probe');

const T = 30_000;
const PREFIX = '10.99999';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['form', 'mint', 'type', 'reader', 'peer'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);

// Kinds ("Items with DOIs" box) → their pattern box, per app.
const KINDS = {
    ojs: [['Articles', 'Submissions'], ['Issues', 'Issues'], ['Article galleys, such as a published PDF', 'Article Galleys'], ['Peer Review', null]],
    omp: [['Monographs', 'Submissions'], ['Chapters', 'Chapters'], ['Publication Formats', 'Publication Formats'], ['Files', 'Files']],
    ops: [['Preprints', 'Submissions'], ['Preprint galleys, such as a published PDF', 'Preprint Galleys']],
};
// The flagged second kind of the q4 sequence.
const SECOND = {ojs: 'Issues', omp: 'Files', ops: 'Preprint galleys, such as a published PDF'};
// Plain patterns (control end), the "&" set, and the final mix, per box.
const PLAIN = {
    ojs: {Submissions: '%j.%a', 'Article Galleys': '%j.%a.g%g', Issues: '%j.v%vi%i'},
    omp: {Submissions: '%p.%m', Chapters: '%p.%m.c%c', 'Publication Formats': '%p.%m.f%f', Files: '%p.%m.s%s'},
    ops: {Submissions: '%j.%a', 'Preprint Galleys': '%j.%a.g%g'},
};
const AMP = Object.fromEntries(Object.entries(PLAIN).map(([a, m]) => [a, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, `${v}&x`]))]));
const FINAL = {
    ojs: {Submissions: '%j.v%vi%i.%Y.a%a.p%p.x%x<x"q\'', 'Article Galleys': '%j.a%a.g%g.f%f&g z', Issues: '%j.v%vi%i.%Y.%a&i'},
    omp: {Submissions: '%p.m%m.x%x<x"q\'', Chapters: '%p.m%m.c%c&c', 'Publication Formats': '%p.m%m.f%f&f', Files: '%p.m%m.s%s.c%c z'},
    ops: {Submissions: '%j.a%a.b%b.x%x<x"q\'', 'Preprint Galleys': '%j.a%a.g%g.f%f&g z'},
};
const SEED_KINDS = {ojs: ['publication', 'issue', 'representation'], omp: ['publication', 'chapter', 'representation', 'file'], ops: ['publication', 'representation']};
const SEED_PATTERNS = {
    ojs: {doiPublicationSuffixPattern: PLAIN.ojs.Submissions, doiRepresentationSuffixPattern: PLAIN.ojs['Article Galleys'], doiIssueSuffixPattern: PLAIN.ojs.Issues},
    omp: {doiPublicationSuffixPattern: PLAIN.omp.Submissions, doiChapterSuffixPattern: PLAIN.omp.Chapters,
        doiRepresentationSuffixPattern: PLAIN.omp['Publication Formats'], doiSubmissionFileSuffixPattern: PLAIN.omp.Files},
    ops: {doiPublicationSuffixPattern: PLAIN.ops.Submissions, doiRepresentationSuffixPattern: PLAIN.ops['Preprint Galleys']},
};
// Values typed by hand into a work's DOI box (Fields "A DOI box"), in order.
const TYPED = (t) => [
    'abc', '10/x', `${PREFIX}/${t}a&b`, `${PREFIX}/${t}a<x"q'`, `${PREFIX}/${t}a b`, `${PREFIX}/${t}é`,
    `10-99999/${t}dash`, `10a99999/${t}letter`, `10.${BARE}/`, `${PREFIX}/${t}ok-._;()/1`,
];
// A prefix of its own per run for the bare "{prefix}/" value: a made peer-review DOI "10.99999/" (phase peer) holds the
// shared prefix's bare value for good, and a typed DOI is refused when any item of the install carries it (Rule 9).
const BARE = String(100000 + (Date.now() % 900000));

forEachApp(async (app) => {
    const n = app.name;
    const isOJS = n === 'ojs', isOMP = n === 'omp', isOPS = n === 'ops';
    const {DoiSettings, DoisPage, recordNotices, sideMenuEntry} = require('../../../pages/DoisPages.js');
    const facts = (k, v) => { record('i4-facts', {[k]: v}, {merge: true}); console.log(`[i4 ${n}] ${k}: ${flat(JSON.stringify(v), 1200)}`); };
    const u = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const slog = serverLog(app);
    const from = slog.mark();
    const workType = isOJS ? 'Article' : isOMP ? 'Monograph' : 'Preprint';
    const galleyFile = isOPS ? 'preprint.pdf' : 'article.pdf';

    // ------------------------------------------------------------------ seed
    const t = tag('u45i4');
    const mkCtx = async (key, spec, extraUsers = []) => {
        const tg = `${t}${key}`;
        const res = await app.api.createContext({tag: tg, ...spec,
            users: [{username: `${tg}mg`, roles: ['manager']}, {username: `${tg}au`, roles: ['author']}, ...extraUsers.map(([u2, r]) => ({username: `${tg}${u2}`, roles: r}))]});
        return {path: tg, id: res.contextId, issues: res.issues, mg: `${tg}mg`, au: `${tg}au`, u: (s) => `${tg}${s}`};
    };
    const mkSub = async (C, key, title, extra) => {
        const r = await app.api.createSubmission({context: C.path, submitter: C.au, tag: `${C.path}${key}`, title: `${title} ${t}`, ...extra});
        return {id: r.submissionId, pub: r.publicationId, title: `${title} ${t}`, galleys: r.galleys, chapters: r.chapters, formats: r.publicationFormats};
    };
    const accepted = isOPS ? {} : {decisions: ['skipExternalReview']};
    const S = {t, run: RUN};
    try {
        if (on('form')) {
            S.F = await mkCtx('f', {context: {acronym: 'J&K q', name: `INC1204 F ${t}`}, doiPrefix: PREFIX, doiCreationTime: 'never'});
            S.F.f1 = await mkSub(S.F, 'x', 'INC F1', {published: true});
        }
        if (on('mint') || on('type') || on('reader')) {
            S.M = await mkCtx('m', {context: {acronym: 'JPK', name: `INC1204 M ${t}`}, doiPrefix: PREFIX, doiCreationTime: 'never',
                enabledDoiTypes: SEED_KINDS[n], doiSuffixType: 'customPattern', ...SEED_PATTERNS[n], enablePublisherId: ['publication'],
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, datePublished: '2025-03-01', published: true}, {volume: 1, number: 2, year: 2026}]} : {})});
            if (isOJS) {
                S.M.w1 = await mkSub(S.M, 'a', 'INC A1', {published: true, issue: {volume: 1, number: 1, year: 2025}, galleys: [{label: 'PDF', file: galleyFile}]});
                S.M.w2 = await mkSub(S.M, 'b', 'INC A2', accepted);
                S.M.w3 = await mkSub(S.M, 'c', 'INC A3', accepted);
            } else if (isOMP) {
                S.M.w1 = await mkSub(S.M, 'a', 'INC B1', {published: true, publicationFormats: [{name: 'PDF', file: galleyFile}],
                    chapters: [{title: `INC Chapter ${t}`, page: true}]});
                S.M.w3 = await mkSub(S.M, 'c', 'INC B2', accepted); // the Publisher ID work
                S.M.w2 = await mkSub(S.M, 'b', 'INC B3', accepted); // the hand-typed work
            } else {
                S.M.w1 = await mkSub(S.M, 'a', 'INC P1', {published: true, galleys: [{label: 'PDF', file: galleyFile}]});
                S.M.w3 = await mkSub(S.M, 'c', 'INC P2', {});
                S.M.w2 = await mkSub(S.M, 'b', 'INC P3', {});
            }
        }
        if (on('peer') && isOJS) {
            S.R = await mkCtx('r', {context: {acronym: 'JPK', name: `INC1204 R ${t}`}, doiPrefix: PREFIX, doiCreationTime: 'never',
                enabledDoiTypes: ['publication', 'peerReview'], doiSuffixType: 'customPattern', doiPublicationSuffixPattern: '%j.%a',
                review: {defaultReviewPublicVisibility: true}}, [['rv', ['externalReviewer']]]);
            S.R.w1 = await mkSub(S.R, 'a', 'INC R1', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: S.R.u('rv'), status: 'completed'}]}]});
        }
    } catch (e) {
        facts('seed.FAILED', flat(e.stack || e, 1500));
        throw e;
    }
    facts('seed', S);

    const {page, context, close} = await launch(app);
    await recordNotices(page);
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({type: d.type(), message: d.message(), url: page.url()});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const bad = [];
    page.on('response', (r) => { if (r.status() >= 400) bad.push({status: r.status(), method: r.request().method(), url: r.url().replace(/^.*index\.php/, '')}); });
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(flat(e.message, 300)));
    const takeNotices = () => page.evaluate(() => { const w = /** @type {any} */ (window); const s = (w.__doiNotices || []).slice(); w.__doiNotices = []; return s; }).catch(() => null);

    let snapN = 0;
    async function snap(name, p = page) {
        let s;
        try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message, 300)}; }
        const nm = `i4-${String(++snapN).padStart(2, '0')}-${name}`;
        record(nm, s);
        await shot(p, nm).catch(() => {});
        return {name: nm, s};
    }
    async function step(name, fn) {
        const b0 = bad.length, e0 = pageErrors.length, d0 = dialogs.length;
        try {
            const v = await fn();
            facts(name, v);
        } catch (e) {
            facts(`${name}.FAILED`, flat(e.stack || e, 1500));
            await snap(`zz-failed-${name}`).catch(() => {});
        }
        const b = bad.slice(b0), pe = pageErrors.slice(e0), d = dialogs.slice(d0);
        if (b.length || pe.length || d.length) facts(`${name}.extra`, {responses4xx5xx: b, pageErrors: pe, dialogs: d});
    }
    let who = null;
    const as = async (user, ctx) => { if (who === `${user}@${ctx}`) return; await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); who = `${user}@${ctx}`; };

    // ------------------------------------------------------------------ Setup tab helpers
    const setupState = async (settings) => settings.setup.evaluate((root) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const out = [];
        for (const e of root.querySelectorAll('input, select, textarea')) {
            if (e.type === 'hidden') continue;
            const lab = e.labels && e.labels[0] ? f(e.labels[0].innerText) : f(e.getAttribute('aria-label'));
            out.push({name: e.name, type: e.type, label: lab, value: e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value,
                visible: !!(e.offsetParent || e.getClientRects().length)});
        }
        const errors = [...root.querySelectorAll('.pkpFieldError')].map((x) => {
            const field = x.closest('.pkpFormField');
            const l = field && field.querySelector('label, legend');
            return {field: l ? f(l.innerText) : null, text: f(x.innerText)};
        }).filter((x) => x.text);
        return {inputs: out, errors, footer: f((root.querySelector('.pkpFormPage__footer, .pkpFormPage__status') || {}).innerText)};
    });
    const boxValues = async (settings) => {
        const o = {};
        for (const [, box] of KINDS[n]) if (box) o[box] = await settings.patternBox(box).inputValue().catch(() => '(absent)');
        return o;
    };
    const pressSave = async (settings) => {
        const btn = settings.setup.getByRole('button', {name: 'Save', exact: true});
        if (await btn.isDisabled()) return {saveDisabled: true};
        await takeNotices();
        const r = await settings.pressSave(settings.setup).catch((e) => ({err: flat(e.message, 200)}));
        await idle(page); await sleep(600);
        const st = await setupState(settings);
        return {status: r.err ? r.err : r.status(), body: r.err ? null : flat(await r.text().catch(() => ''), 400),
            errors: st.errors, footer: st.footer, saved: await settings.savedStatus(settings.setup).count(), notices: await takeNotices()};
    };
    // the page left from the Setup tab with an unsaved change: the side menu's "DOIs"
    async function leaveOnce(settings, ctx) {
        const box = settings.patternBox('Submissions');
        const before = await box.inputValue();
        await box.fill('u45unsaved');
        const d0 = dialogs.length;
        const entry = sideMenuEntry(page, 'DOIs');
        await loc(page, 'side menu: "DOIs"', entry);
        await entry.first().click();
        await idle(page); await sleep(1500);
        const landed = page.url().replace(/^.*index\.php/, '');
        const s = await snap('leave-landed');
        await settings.goto('Setup');
        await settings.formatRadio('Custom pattern').waitFor({timeout: T});
        return {before, typed: 'u45unsaved', landed, landedSnap: s.name, dialogs: dialogs.slice(d0), notices: s.s.notices,
            afterReturn: await settings.patternBox('Submissions').inputValue().catch(() => '(absent)')};
    }

    // ------------------------------------------------------------------ DOIs page helpers
    const readItem = async (dois, id, type = 'submission') => {
        const row = dois.row(id, type);
        if (!(await row.count())) return {listed: false};
        const badge = flat(await dois.rowBadge(row).first().innerText().catch(() => null), 60);
        await dois.expand(row, id);
        const rows = await dois.expanded(row).locator('table').first().locator('tbody tr').evaluateAll((trs) => trs.map((tr) => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const i = tr.querySelector('input');
            return {type: f((tr.querySelector('td label') || {}).innerText), doi: i ? i.value : null, disabled: i ? i.disabled : null,
                badge: f((tr.querySelector('.doiListItem__itemMetadata--badge') || {}).innerText)};
        }));
        return {listed: true, badge, version: flat(await dois.versionName(row).innerText().catch(() => null), 120), rows};
    };
    async function assign(dois, ids, type, list, name) {
        await dois.tick(ids, type);
        const dlg = await dois.chooseBulkAction('Assign DOIs');
        const win = flat(await dlg.innerText().catch(() => null), 600);
        const s1 = await snap(`${name}-window`);
        await takeNotices();
        const acted = page.waitForResponse((r) => /\/api\/v1\/dois\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await dlg.getByRole('button', {name: 'Assign DOIs', exact: true}).click();
        const r = await acted;
        await idle(page); await sleep(1500);
        const failed = dois.failedDialog();
        const out = {window: win, windowSnap: s1.name, status: r ? r.status() : null, body: r ? flat(await r.text().catch(() => ''), 600) : null,
            failedWindow: (await failed.count()) ? flat(await failed.innerText(), 800) : null};
        const s2 = await snap(`${name}-after`);
        out.afterSnap = s2.name;
        out.notices = [...(await takeNotices() || []), ...(s2.s.notices || [])];
        if (out.failedWindow) await dois.closeFailedDialog().catch(() => {});
        return out;
    }

    try {
        // ============================================================ form (F): the group, its help, refusals, q4, saves
        if (on('form')) {
            const F = S.F;
            const settings = new DoiSettings(page, F.path);
            await step('form.group', async () => {
                await as(F.mg, F.path);
                await settings.goto('Setup');
                const o = {};
                for (const fmt of ['Default', 'None', 'Custom pattern']) {
                    await settings.formatRadio(fmt).check();
                    await sleep(300);
                    o[fmt] = {groupCount: await settings.patternGroup().count(), groupVisible: await settings.patternGroup().isVisible().catch(() => false)};
                }
                const g = settings.patternGroup();
                await loc(page, 'Setup tab: the "Custom DOI Suffix Pattern" group', g);
                o.groupText = await g.innerText().catch(() => null);
                o.boxes = await g.getByRole('textbox').evaluateAll((bs) => bs.map((b) => (b.labels && b.labels[0] ? b.labels[0].innerText.trim() : b.getAttribute('aria-label'))));
                o.groupHtmlLinks = await g.locator('a').evaluateAll((as2) => as2.map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')}))).catch(() => []);
                o.kinds = await settings.kinds();
                o.snap = (await snap('form-custom-group')).name;
                return o;
            });
            await step('form.emptyAll', async () => {
                for (const [kind] of KINDS[n]) await settings.kindBox(kind).check();
                const o = {kinds: await settings.kinds(), save: await pressSave(settings)};
                o.snap = (await snap('form-empty-refused')).name;
                return o;
            });
            await step('form.q4', async () => {
                const second = KINDS[n].find(([k]) => k === SECOND[n]);
                const o = {second: second[0], secondBox: second[1]};
                for (const [, box] of KINDS[n]) if (box && box !== second[1]) await settings.patternBox(box).fill(PLAIN[n][box]);
                o.saveOthersFilled = await pressSave(settings);
                o.snapRefused = (await snap('form-q4-second-refused')).name;
                await settings.kindBox(second[0]).uncheck();
                await sleep(300);
                o.saveDisabledAfterUntick = await settings.setup.getByRole('button', {name: 'Save', exact: true}).isDisabled();
                o.errorsAfterUntick = (await setupState(settings)).errors;
                o.snapUnticked = (await snap('form-q4-unticked')).name;
                const box = settings.patternBox(second[1]);
                o.flaggedBoxVisible = await box.isVisible().catch(() => false);
                await box.fill('x'); await box.fill('');
                await sleep(300);
                o.saveDisabledAfterTypeEmpty = await settings.setup.getByRole('button', {name: 'Save', exact: true}).isDisabled();
                o.saveAfter = await pressSave(settings);
                o.snapSaved = (await snap('form-q4-saved')).name;
                // the kind ticked again, its box given the plain pattern: the plain end saved and read back after a reload
                await settings.kindBox(second[0]).check();
                await settings.patternBox(second[1]).fill(PLAIN[n][second[1]]);
                o.plainSave = await pressSave(settings);
                o.plainSameRead = await boxValues(settings);
                await settings.goto('Setup');
                await sleep(500);
                o.plainReload = {boxes: await boxValues(settings), kinds: await settings.kinds(),
                    format: await settings.formatRadio('Custom pattern').isChecked()};
                o.snapReload = (await snap('form-plain-reloaded')).name;
                return o;
            });
            if (isOJS) await step('form.peerReviewText', async () => {
                const g = settings.patternGroup();
                const txt = await g.innerText();
                return {peerLine: txt.split('\n').filter((l) => /Peer Review|not supported/.test(l))};
            });
            await step('form.leave', async () => leaveOnce(settings, F.path));
            // the initials as the Masthead shows them, then "Assign DOIs" on f1 under the plain "Submissions" pattern
            await step('form.initials', async () => {
                await page.goto(u(F.path, '/management/settings/context')); await idle(page); await sleep(800);
                const box = page.getByRole('textbox', {name: /Initials/});
                const o = {labels: await box.evaluateAll((bs) => bs.map((b) => ({label: b.labels && b.labels[0] ? b.labels[0].innerText.trim() : null, value: b.value})))};
                o.snap = (await snap('form-masthead')).name;
                const dois = new DoisPage(page, F.path);
                await dois.goto();
                o.assign = await assign(dois, [F.f1.id], 'submission', 'submissions', 'form-f1-assign');
                await dois.reload();
                o.item = await readItem(dois, F.f1.id);
                o.snapItem = (await snap('form-f1-item')).name;
                return o;
            });
        }

        // ============================================================ mint (M): the "&" set, the final set, then made DOIs
        if (on('mint') || on('type') || on('reader')) {
            const M = S.M;
            await as(M.mg, M.path);
            const settings = new DoiSettings(page, M.path);
            if (on('mint')) {
                for (const [label, set] of [['amp', AMP[n]], ['final', FINAL[n]]]) {
                    await step(`mint.pattern-${label}`, async () => {
                        await settings.goto('Setup');
                        const o = {before: await boxValues(settings), typed: set};
                        for (const [box, v] of Object.entries(set)) await settings.patternBox(box).fill(v);
                        o.save = await pressSave(settings);
                        o.sameRead = await boxValues(settings);
                        o.snapSaved = (await snap(`mint-pattern-${label}-saved`)).name;
                        await settings.goto('Setup');
                        await sleep(500);
                        o.afterReload = await boxValues(settings);
                        o.snapReload = (await snap(`mint-pattern-${label}-reloaded`)).name;
                        o.db = sql(app, `select setting_name, setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${M.id} and setting_name like 'doi%Pattern' order by 1`);
                        return o;
                    });
                }
                // the Publisher ID (the %x filled end) on w3, and on OJS its issue and pages
                await step('mint.w3-metadata', async () => {
                    const o = {};
                    await page.goto(u(M.path, `/dashboard/editorial?workflowSubmissionId=${M.w3.id}&workflowMenuKey=publication_${M.w3.pub}_metadata`));
                    await idle(page); await sleep(2000); await idle(page);
                    const box = page.getByRole('textbox', {name: /Publisher ID/}).first();
                    await box.waitFor({state: 'visible', timeout: 15000}).catch(() => {});
                    await loc(page, 'workflow Metadata: the "Publisher ID" box', box);
                    o.boxCount = await box.count();
                    if (o.boxCount) {
                        await box.fill(`pid${RUN}`);
                        const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                        await page.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).first().click();
                        const r = await w; await idle(page); await sleep(600);
                        o.publisherIdSave = r ? r.status() : null;
                    }
                    o.snap = (await snap('mint-w3-metadata')).name;
                    if (isOJS) {
                        const {PublicationScreen} = require('../../../../../apps/ojs/playwright/pages/PublicationMetadataPages.js');
                        const ps = new PublicationScreen(page, M.path);
                        await ps.gotoWorkflow(M.w3.id);
                        await ps.openEntry('Publication Settings');
                        await idle(page); await sleep(800);
                        const radio = page.getByRole('radio', {name: 'Assign To Future Issue and Schedule Only'});
                        await radio.check();
                        await ps.selectIssueOption(page, /Vol\. 1 No\. 2/);
                        const pages = page.getByRole('textbox', {name: 'Pages', exact: true});
                        await loc(page, 'workflow Publication Settings: the "Pages" box', pages);
                        await pages.fill('12-34');
                        const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                        await ps.saveButton().click();
                        const r = await w; await idle(page); await sleep(600);
                        o.issueAndPagesSave = r ? {status: r.status(), body: r.status() >= 400 ? flat(await r.text(), 300) : null} : null;
                        o.snapIssue = (await snap('mint-w3-issue-pages')).name;
                        o.db = sql(app, `select publication_id, issue_id, status, (select setting_value from publication_settings s where s.publication_id=p.publication_id and setting_name='pages') pages, (select setting_value from publication_settings s where s.publication_id=p.publication_id and setting_name='pub-id::publisher-id') pid from publications p where submission_id=${M.w3.id}`);
                    }
                    return o;
                });
                const dois = new DoisPage(page, M.path);
                if (isOJS) {
                    await step('mint.w2-issue-symbol-failure', async () => {
                        await dois.goto();
                        return assign(dois, [M.w2.id], 'submission', 'submissions', 'mint-w2-assign');
                    });
                }
                await step('mint.assign-works', async () => {
                    await dois.goto();
                    const o = await assign(dois, [M.w1.id, M.w3.id], 'submission', 'submissions', 'mint-works-assign');
                    await dois.reload();
                    o.w1 = await readItem(dois, M.w1.id);
                    o.w3 = await readItem(dois, M.w3.id);
                    o.w2 = await readItem(dois, M.w2.id);
                    o.snap = (await snap('mint-works-rows')).name;
                    return o;
                });
                if (isOJS) {
                    const [i1, i2] = M.issues.map((i) => i.id);
                    await step('mint.issue-assign', async () => {
                        await dois.goto();
                        await dois.openTab('Issues');
                        const o = await assign(dois, [i1], 'issue', 'issues', 'mint-issue1-assign');
                        await dois.reload();
                        await dois.openTab('Issues');
                        o.i1 = await readItem(dois, i1, 'issue');
                        o.snap = (await snap('mint-issue1-row')).name;
                        return o;
                    });
                    await step('mint.issue-publish', async () => {
                        await page.goto(u(M.path, '/manageIssues')); await idle(page);
                        await page.getByRole('tab', {name: 'Future Issues', exact: true}).click(); await idle(page);
                        const panel = page.getByRole('tabpanel', {name: 'Future Issues'});
                        await panel.locator('table').first().waitFor({timeout: T});
                        await idle(page); await sleep(300);
                        const row = panel.locator('tr.gridRow').filter({hasText: 'Vol. 1 No. 2 (2026)'}).first();
                        await row.locator('a.show_extras').click();
                        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Publish Issue', exact: true}).click();
                        const d = page.locator('[role="dialog"]:visible').last();
                        await d.locator('#sendIssueNotification').waitFor({timeout: T}); await idle(page);
                        const s = await snap('mint-issue2-publish-window');
                        await d.locator('#sendIssueNotification').uncheck();
                        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /publish-issue/.test(r.url()), {timeout: T}).catch(() => null);
                        await d.getByRole('button', {name: 'OK', exact: true}).click();
                        const r = await w; await idle(page); await sleep(800);
                        const o = {window: flat(s.s.text && s.s.text.dialog, 600), status: r ? r.status() : null};
                        await dois.goto();
                        await dois.openTab('Issues');
                        o.i2 = await readItem(dois, i2, 'issue');
                        o.snap = (await snap('mint-issue2-row')).name;
                        o.db = sql(app, `select i.issue_id, i.published, d.doi from issues i left join dois d on d.doi_id=i.doi_id where i.journal_id=${M.id} order by 1`);
                        return o;
                    });
                }
                await step('mint.db', async () => sql(app, isOJS
                    ? `select d.doi_id, d.doi from dois d where d.context_id=${M.id} order by 1`
                    : `select d.doi_id, d.doi from dois d where d.context_id=${M.id} order by 1`));
                // "Edit" › "Save" with no change on w1, whose made DOIs hold the refused characters
                await step('mint.w1-edit-unchanged', async () => {
                    await dois.goto();
                    const row = dois.row(M.w1.id);
                    await dois.expand(row, M.w1.id);
                    const reqs = [];
                    const lis = (r) => { if (/\/api\/v1\/(_)?dois/.test(r.url()) && r.request().method() !== 'GET') reqs.push(`${r.request().method()} ${r.status()}`); };
                    page.on('response', lis);
                    await takeNotices();
                    await dois.editButton(row).click(); await sleep(500);
                    const editing = flat(await dois.editButton(row).innerText(), 20);
                    await dois.editButton(row).click(); await idle(page); await sleep(1200);
                    page.off('response', lis);
                    return {editing, after: flat(await dois.editButton(row).innerText(), 20), requests: reqs, notices: await takeNotices()};
                });
            }

            // ======================================================== type: Fields "A DOI box"
            if (on('type')) {
                const dois = new DoisPage(page, M.path);
                await step('type.values', async () => {
                    await dois.goto();
                    const row = dois.row(M.w2.id);
                    await dois.expand(row, M.w2.id);
                    const box = dois.doiBox(row, workType);
                    await loc(page, 'DOIs page: an expanded row\'s work DOI box', box);
                    await takeNotices();
                    const o = {greyedBeforeEdit: await box.isDisabled(), before: await box.inputValue(), values: []};
                    o.attrsBeforeEdit = await box.evaluate((i) => ({readonly: i.readOnly, disabled: i.disabled, ariaReadonly: i.getAttribute('aria-readonly'),
                        cls: i.className, bg: getComputedStyle(i).backgroundColor}));
                    o.snapBefore = (await snap('type-before-edit')).name;
                    // typing into the box before "Edit" is pressed
                    await box.click().catch((e) => { o.clickBeforeEdit = flat(e.message, 200); });
                    await page.keyboard.type('10.99999/typedbeforeedit');
                    o.afterTypingBeforeEdit = await box.inputValue();
                    o.buttonBeforeEdit = flat(await dois.editButton(row).innerText(), 20);
                    let accepted = null;
                    for (const v of TYPED(t)) {
                        await dois.startEditing(row);
                        await box.fill(v);
                        await takeNotices();
                        const reqs = [];
                        const lis = (r) => { if (/\/api\/v1\/(_)?dois/.test(r.url()) && r.request().method() !== 'GET') reqs.push({m: r.request().method(), s: r.status(), u: r.url().replace(/^.*\/api\/v1/, '')}); };
                        page.on('response', lis);
                        const first = page.waitForResponse((r) => /\/api\/v1\/(_)?dois/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                        await dois.editButton(row).click();
                        const fr = await first;
                        await idle(page); await sleep(1500);
                        page.off('response', lis);
                        const body = fr && fr.status() >= 400 ? flat(await fr.text().catch(() => ''), 300) : null;
                        const entry = {typed: v, requests: reqs, firstBody: body, after: await box.inputValue(), button: flat(await dois.editButton(row).innerText(), 20),
                            notices: await takeNotices()};
                        if (reqs.every((x) => x.s < 400) && reqs.length) accepted = entry.after;
                        o.values.push(entry);
                        if (entry.button !== 'Edit') { await dois.editButton(row).click().catch(() => {}); await idle(page); }
                    }
                    o.snapAfter = (await snap('type-after-values')).name;
                    await dois.reload();
                    const row2 = dois.row(M.w2.id);
                    await dois.expand(row2, M.w2.id);
                    o.afterReload = await dois.doiBox(row2, workType).inputValue();
                    o.lastAccepted = accepted;
                    // the duplicate, typed into w1's work box
                    const r1 = dois.row(M.w1.id);
                    await dois.expand(r1, M.w1.id);
                    const b1 = dois.doiBox(r1, workType);
                    const w1Before = await b1.inputValue();
                    await dois.startEditing(r1);
                    await b1.fill(o.afterReload);
                    await takeNotices();
                    const first = page.waitForResponse((r) => /\/api\/v1\/(_)?dois/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
                    await dois.editButton(r1).click();
                    const fr = await first;
                    await idle(page); await sleep(1500);
                    o.duplicate = {typed: o.afterReload, w1Before, status: fr ? fr.status() : null, body: fr ? flat(await fr.text().catch(() => ''), 300) : null,
                        after: await b1.inputValue(), notices: await takeNotices()};
                    o.snapDuplicate = (await snap('type-duplicate')).name;
                    return o;
                });
            }

            // ======================================================== reader: the made DOIs on the public pages, signed out
            if (on('reader')) {
                const vis = await launch(app);
                const raw = async (p, url) => {
                    const r = await p.request.get(url, {maxRedirects: 5}).catch((e) => ({err: flat(e.message, 200)}));
                    if (r.err) return r;
                    const body = await r.text();
                    const around = (re) => [...body.matchAll(re)].map((m) => flat(body.slice(Math.max(0, m.index - 80), m.index + 60), 200));
                    return {status: r.status(), rawLtQuote: around(/<x"q/g), escapedLt: around(/&lt;x&quot;q|&amp;lt;x/g).length,
                        doiHrefs: [...body.matchAll(/href="([^"]*doi\.org[^"]*)"/g)].map((m) => m[1]),
                        metaDoi: [...body.matchAll(/<meta[^>]+(?:doi|DOI|identifier)[^>]*>/g)].map((m) => flat(m[0], 300)),
                        ampAmp: (body.match(/&amp;amp;/g) || []).length};
                };
                const readPage = async (url, name) => {
                    await vis.page.goto(url).catch(() => {}); await idle(vis.page).catch(() => {});
                    const s = await snap(name, vis.page);
                    const lines = (s.s.text && (s.s.text.main || s.s.text.body) || '').split('\n').filter((l) => /DOI|doi\.org/.test(l)).slice(0, 8);
                    return {snap: s.name, lines, raw: await raw(vis.page, url)};
                };
                await step('reader.pages', async () => {
                    const o = {};
                    const workPath = isOJS ? `/article/view/${M.w1.id}` : isOMP ? `/catalog/book/${M.w1.id}` : `/preprint/view/${M.w1.id}`;
                    o.work = await readPage(u(M.path, workPath), 'reader-w1');
                    if (isOJS) o.issue1 = await readPage(u(M.path, `/issue/view/${M.issues[0].id}`), 'reader-issue1');
                    if (isOMP && M.w1.chapters && M.w1.chapters[0]) o.chapter = await readPage(u(M.path, `/catalog/book/${M.w1.id}/chapter/${M.w1.chapters[0].id}`), 'reader-chapter');
                    return o;
                });
                await vis.close();
            }
        }

        // ============================================================ peer (OJS R): a review under "Custom pattern"
        if (on('peer') && isOJS) {
            const R = S.R;
            await step('peer.accept', async () => {
                await as(R.mg, R.path);
                await page.goto(u(R.path, `/dashboard/editorial?workflowSubmissionId=${R.w1.id}`)); await idle(page); await sleep(1500);
                const b = page.getByRole('button', {name: 'Accept Submission', exact: true}).last();
                await b.click();
                await page.waitForURL(/decision/, {timeout: T}).catch(() => {});
                await idle(page);
                const cont = page.getByRole('button', {name: 'Continue', exact: true});
                const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
                const steps = [];
                for (let i = 0; i < 6 && !(await rec.isVisible().catch(() => false)); i++) {
                    await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
                    await sleep(1000);
                    steps.push(flat(await page.getByRole('heading', {level: 1}).first().innerText().catch(() => ''), 100));
                    await cont.click().catch(() => {}); await idle(page);
                }
                await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
                await sleep(800);
                const wz = await snap('peer-wizard');
                const wr = page.waitForResponse((x) => /decisions/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
                await rec.click();
                const rr = await wr;
                await idle(page); await sleep(2000);
                return {steps, wizard: wz.name, status: rr ? rr.status() : null,
                    db: sql(app, `select review_id, considered, coalesce((select doi from dois d where d.doi_id=ra.doi_id),'-') from review_assignments ra where submission_id=${R.w1.id}`)};
            });
            await step('peer.assign', async () => {
                const dois = new DoisPage(page, R.path);
                await dois.goto();
                const o = {before: await readItem(dois, R.w1.id)};
                o.snapBefore = (await snap('peer-before')).name;
                await dois.reload();
                o.assign = await assign(dois, [R.w1.id], 'submission', 'submissions', 'peer-assign');
                await dois.reload();
                o.after = await readItem(dois, R.w1.id);
                o.snapAfter = (await snap('peer-after')).name;
                o.db = sql(app, `select review_id, coalesce((select doi from dois d where d.doi_id=ra.doi_id),'-') from review_assignments ra where submission_id=${R.w1.id}`);
                return o;
            });
        }
    } finally {
        try { facts('serverLog', slog.since(from, {only: `/${t}`})); } catch (e) { facts('serverLog', `error ${flat(e.message, 200)}`); }
        facts('dialogs', dialogs);
        await close();
    }
});
