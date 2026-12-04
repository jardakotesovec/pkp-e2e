// U49 incidentals row INC1204 (housekeeping 2026-12-04, .reports/U49/brief-cc-INC1204.md): "Review Publishing
// Details" on a journal, the issue chosen in the panel deleted (Issues, "Delete") before "Confirm". Spec
// docs/specs/U49-publish-schedule-and-versions.md Rule 3c (a refused Confirm) and register OJS8 (does any screen
// lead to the refusal behind OJS5), with the issue report docs/issues/U49-OJS5-refused-publish-confirm-opens-blank-panel.md
// (whose kept walk is a dataset-fleet walk; this script takes its steps on a scratch journal of the slot fleet).
//
// OJS (PART=deleted,staged,inplace,title; each run seeds its own scratch context, on OJS users {t}mg Journal manager,
// {t}ed Journal editor, {t}au author; issues Vol. 1 No. 1, No. 2 and No. 3 (2025) published, Vol. 2 No. 1, No. 2 and
// No. 3 (2026) future; five submissions A-E sent to Production, nothing published; F published into Vol. 1 No. 2):
//   deleted  A: {t}mg; "Assign To Future Issue and Schedule Only", Vol. 2 No. 1 (2026), deleted in a second tab of
//            the same browser (Future Issues › Delete › OK); "Confirm"; "Cancel" once; "Schedule For Publication"
//            again; page reload; "Schedule For Publication" again.
//            B: {t}ed; "Assign To Current/Back Issue", Vol. 1 No. 1 (2025), deleted by a colleague ({t}mg, own
//            browser, Back Issues › Delete › OK); "Confirm"; then the copy filled with Vol. 1 No. 2 (2025) and its
//            "Confirm"; the copy's "Cancel"; reload; the status readout and the stored row.
//            E: {t}mg; "Assign To Future Issue and Publish Immediately", Vol. 2 No. 2 (2026), deleted in a second
//            tab; "Confirm".
//   staged   F: {t}mg; "Unpublish" (the version keeps its stage), then "Schedule For Publication": the panel,
//            "Assign To Current/Back Issue", Vol. 1 No. 3 (2025), deleted in a second tab (Back Issues); "Confirm";
//            "Cancel" once; "Schedule For Publication" again.
//   inplace  C: {t}mg; "Confirm" untouched; with only a stage; then each issue-taking assignment with no issue;
//            the panel left by "Cancel" with choices made, and reopened (the sweep).
//   title    D: its English title row deleted with psql (scratch row; no screen leaves it), then the panel with
//            Vol. 1 No. 2 (2025) and "Confirm" (the refusal of a field the panel does not hold).
// OMP and OPS (PART=control, read only on a scratch press / server): the publish button ("Publish" / "Post") from
// "Title & Abstract", what opens (no "Review Publishing Details" panel expected), then that window's "Cancel" (its "Close" when it has none).
//
// Nothing is read from another script. Run twice (each seeds afresh):
//   PROBE_FEATURE=U49 PROBE_AGENT=ccI1204 PROBE_RUN=r1 PROBE_NOTES_FEATURE=U49 bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U49/INC1204/inc1204.js
//   PROBE_FEATURE=U49 PROBE_AGENT=ccI1204 PROBE_RUN=r2 PROBE_NOTES_FEATURE=U49 bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U49/INC1204/inc1204.js
// (ONLY=ojs narrows; PART=deleted narrows the OJS parts.)
// Outputs .reports/U49/ccI1204/: facts i4-facts-<run>-<app>.json, snapshots i4-<step>-<run>-<app>.json (+ .png).
// No assertions: the script records.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql: kitSql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const PARTS = (process.env.PART || 'deleted,staged,inplace,title,control').split(',');
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); // sampling only
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PANEL = 'Review Publishing Details';

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const T0 = Date.now();
    const log = (...a) => console.log(`[i4 ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(`i4-facts-${RUN}`, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 2500)); };
    const sql = (q) => { try { return kitSql(app, q); } catch (e) { return `SQL ERROR ${flat(e.stderr || e.message, 300)}`; } };

    async function snap(page, name, extra) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}}; }
        if (extra) s.facts = extra;
        record(`i4-${name}-${RUN}`, s);
        await shot(page, `i4-${name}-${RUN}`).catch(() => {});
        return s;
    }

    /** Every /api/v1/ write (PUT arrives as POST + X-Http-Method-Override), with a refusal's body. */
    function watchWrites(page) {
        const all = [];
        page.on('response', async (r) => {
            const u = r.url();
            if (!/\/api\/v1\/|\$\$\$call\$\$\$/.test(u) || /_test\//.test(u) || r.request().method() === 'GET') return;
            const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || r.request().method(),
                url: u.replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: r.status()};
            all.push(e);
            if (r.status() >= 400) e.body = flat(await r.text().catch(() => null), 400);
        });
        return {all, since: (t) => all.filter((x) => x.at >= t).map(({at, ...x}) => x)};
    }

    // ------------------------------------------------------------------ seed
    const t = tag('u49i4');
    const U = (k) => `${t}${k}`;
    const users = [
        {username: U('mg'), roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
        ...(isOJS ? [{username: U('ed'), roles: ['editor'], givenName: 'Eda', familyName: 'Editor'}] : []),
        {username: U('au'), roles: ['author'], givenName: 'Ada', familyName: 'Author'},
    ];
    const ISSUES = isOJS ? {issues: [
        {volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-03-01'},
        {volume: 1, number: 2, year: 2025, published: true, datePublished: '2025-06-01'},
        {volume: 1, number: 3, year: 2025, published: true, datePublished: '2025-09-01'},
        {volume: 2, number: 1, year: 2026},
        {volume: 2, number: 2, year: 2026},
        {volume: 2, number: 3, year: 2026},
    ]} : {};
    const c = await app.api.createContext({tag: t, users, ...ISSUES,
        context: {acronym: 'I4', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}});
    const ctx = c.path || t;
    const S = {t, ctx};
    const sub = async (k, extra = {}) => {
        const r = await app.api.createSubmission({tag: `${t}${k}`, context: ctx, submitter: U('au'), title: `I4 ${k} ${t}`,
            ...(isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}), ...extra});
        S[k] = {id: r.submissionId, pub: r.publicationId};
    };
    for (const k of isOJS ? ['A', 'B', 'C', 'D', 'E'] : ['X']) await sub(k);
    if (isOJS) await sub('F', {published: true, datePublished: '2025-06-01', issue: {volume: 1, number: 2, year: 2025}});
    const dbPub = (sid) => sql(`select publication_id, status, coalesce(version_stage,'null'), coalesce(version_major::text,'null'), coalesce(version_minor::text,'null')${isOJS ? ", coalesce(issue_id::text,'null')" : ''} from publications where submission_id=${sid} order by publication_id`).split('\n').filter(Boolean);
    const dbIssues = () => isOJS ? sql(`select issue_id, volume, number, year, published from issues where journal_id=(select journal_id from journals where path='${ctx}') order by issue_id`).split('\n').filter(Boolean) : null;
    fact('seed', {...S, issues: dbIssues()});
    note(`ccI1204 [${app.name}] ${RUN}: scratch context ${ctx}; users ${t}{${isOJS ? 'mg,ed,au' : 'mg,au'}}; submissions ${Object.keys(S).filter((k) => S[k] && S[k].id).map((k) => `${k}=${S[k].id}`).join(' ')}`);

    // ------------------------------------------------------------------ helpers
    const wf = (page) => page.locator('[role="dialog"]:visible').first();
    async function openWorkflow(page, id) {
        await page.goto(app.url(`/index.php/${ctx}/dashboard/editorial?workflowSubmissionId=${id}`));
        await wf(page).waitFor({timeout: T});
        await idle(page);
    }
    async function openEntry(page, name) {
        const dialog = wf(page);
        const entry = dialog.getByRole('link', {name, exact: true}).first();
        if (!(await entry.isVisible().catch(() => false))) {
            const group = dialog.getByRole('link', {name: /^(Publication|Preprint)$/}).first();
            if (await group.count()) await group.click();
            await idle(page);
        }
        await entry.click({timeout: T});
        await dialog.getByRole('heading', {name: new RegExp(`^(Publication|Preprint): ${esc(name)}$`, 'i')}).first().waitFor({timeout: T}).catch(() => {});
        await idle(page);
        await dialog.getByRole('button', {name: 'Save', exact: true}).first().waitFor({timeout: 20_000}).catch(() => {});
        await idle(page);
    }
    const pubScreen = (page) => {
        const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
        return new PublicationScreen(page, ctx);
    };
    /** How many "Review Publishing Details" panel titles are on screen. */
    const panelsOpen = (page) => page.locator('h1, h2, h3').evaluateAll((els, P) => els.filter((e) => e.innerText.trim() === P && e.getClientRects().length).length, PANEL).catch(() => null);
    /** Every panel's choices and marks, lowest first (the panels nest, so each is read by its own form). */
    const panelValues = (page) => page.locator('select[name="versionStage"]').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => {
        const form = e.closest('form');
        const sel = (n) => { const s = form && form.querySelector(`select[name="${n}"]`); return s ? {value: s.value, text: s.selectedOptions[0] ? s.selectedOptions[0].innerText.trim() : null} : null; };
        const r = form && form.querySelector('input[name="assignment"]:checked');
        const label = r && r.labels && r.labels[0] ? r.labels[0].innerText.trim() : (r ? r.value : null);
        const marks = form ? [...form.querySelectorAll('.pkpFormFieldError, .pkpFieldError, .pkpFormErrors, [id$="-error"]')].filter((m) => m.getClientRects().length).map((m) => m.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean) : [];
        return {versionStage: sel('versionStage'), versionIsMinor: sel('versionIsMinor'), issueId: sel('issueId'), assignment: label, updateType: sel('updateType'), marks};
    })).catch(() => null);
    const confirmWindow = (page) => page.getByRole('dialog').filter({hasText: /Are you sure you want to|requirements must be met|requirements have been met/});
    async function state(page) {
        const cw = confirmWindow(page);
        const confirmOpen = await cw.first().isVisible().catch(() => false);
        const topConfirm = page.locator('[data-cy="active-modal"]').filter({hasText: PANEL}).last().getByRole('button', {name: 'Confirm', exact: true}).last();
        return {
            panelsOpen: await panelsOpen(page),
            topConfirmDisabled: (await topConfirm.count()) ? await topConfirm.isDisabled().catch(() => null) : null,
            panels: await panelValues(page),
            confirmOpen,
            confirmText: confirmOpen ? flat(await cw.last().innerText().catch(() => null), 700) : null,
            dialogTitles: await page.locator('[role="dialog"]').evaluateAll((els) => els.filter((d) => d.getClientRects().length).map((d) => { const h = d.querySelector('h1, h2, h3'); return h ? h.innerText.trim() : null; })).catch(() => null),
        };
    }
    /** The open panel's (top) "Confirm", pressed alone; what follows. */
    async function pressConfirm(page, writes, name) {
        await screen(page).catch(() => null); // empties the notice queue before the press
        const t0 = Date.now();
        const top = pubScreen(page).publishPanel();
        const btn = top.getByRole('button', {name: 'Confirm', exact: true}).last();
        if (await btn.isDisabled().catch(() => false)) {
            // A disabled "Confirm" is recorded, not pressed: the form holds errors from an earlier press.
            const s0 = await snap(page, name);
            const out = {confirmDisabled: true, writes: [], notices: s0.notices || [], ...(await state(page))};
            record(`i4-${name}-${RUN}`, {facts: out}, {merge: true});
            return out;
        }
        await btn.click();
        await confirmWindow(page).first().waitFor({timeout: 8000}).catch(() => {});
        await idle(page);
        await sleep(1500);
        const s = await snap(page, name);
        const out = {writes: writes.since(t0), notices: s.notices || [], ...(await state(page))};
        record(`i4-${name}-${RUN}`, {facts: out}, {merge: true});
        return out;
    }
    async function pressTopCancel(page, name) {
        await page.locator('[data-cy="active-modal"]').last().getByRole('button', {name: 'Cancel', exact: true}).last().click({timeout: 10_000});
        await idle(page);
        await sleep(800);
        const s = await snap(page, name);
        const out = {notices: s.notices || [], ...(await state(page))};
        record(`i4-${name}-${RUN}`, {facts: out}, {merge: true});
        return out;
    }
    async function pressScheduleAgain(page, name) {
        await pubScreen(page).publishButton().first().click({timeout: T});
        await page.locator('select[name="versionStage"]').first().waitFor({state: 'visible', timeout: 15_000}).catch(() => {});
        await idle(page);
        await sleep(2500);
        const s = await snap(page, name);
        const out = {notices: s.notices || [], ...(await state(page))};
        record(`i4-${name}-${RUN}`, {facts: out}, {merge: true});
        return out;
    }
    /** Open the panel from "Title & Abstract", settled; fill it. */
    async function openAndFill(page, {assignment, issue}) {
        const pub = pubScreen(page);
        const panel = await pub.openPublishPanel();
        const opened = await state(page);
        await pub.fillVersionDetails(panel);
        const radio = panel.getByRole('radio', {name: assignment, exact: true});
        await radio.waitFor({state: 'visible', timeout: T});
        const radios = await panel.locator('input[name="assignment"]').evaluateAll((els) => els.map((e) => (e.labels && e.labels[0] ? e.labels[0].innerText : e.value).trim()));
        await radio.check();
        if (issue) await pub.selectIssueOption(panel, issue);
        return {panel, opened, radios};
    }
    /** Issues › tab › row "Delete" › "OK" on `page` (a second tab or a colleague's browser). */
    async function deleteIssue(page, tab, name, label) {
        const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
        const issues = new IssuesAdmin(page, ctx);
        await issues.goto(tab);
        await idle(page);
        const before = await issues.names(tab).allInnerTexts();
        await snap(page, `${label}-issues-before`);
        const actions = await issues.rowActionNames(tab, name).catch((e) => `ERR ${flat(e.message, 200)}`);
        const dialog = await issues.openQuestion(tab, name, 'Delete', 'Are you sure you wish to delete this item? This action cannot be undone.');
        await snap(page, `${label}-issues-question`);
        const answered = page.waitForResponse((r) => /delete-issue|deleteIssue/.test(r.url()), {timeout: T}).catch(() => null);
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
        const r = await answered;
        await idle(page);
        await sleep(800);
        const after = await issues.names(tab).allInnerTexts().catch(() => null);
        await snap(page, `${label}-issues-after`);
        return {tab, name, rowActions: actions, before, after, status: r ? r.status() : null};
    }

    // ------------------------------------------------------------------ OMP / OPS control (read only)
    if (!isOJS) {
        if (!on('control')) return;
        const {page, close} = await launch(app);
        try {
            await signIn(page, U('mg'), {contextPath: ctx});
            await openWorkflow(page, S.X.id);
            await openEntry(page, 'Title & Abstract');
            await snap(page, 'x1-title-abstract');
            const btn = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/});
            const label = await btn.first().innerText().catch(() => null);
            await loc(page, 'the publish button (workflow-controls-right)', btn);
            await btn.first().click({timeout: T});
            await confirmWindow(page).first().waitFor({timeout: 15_000}).catch(() => {});
            await idle(page);
            await sleep(1000);
            const s = await snap(page, 'x2-pressed');
            const st = await state(page);
            const win = confirmWindow(page).last();
            // The window's own way out ("Cancel" when it has one, else its "Close").
            const cancel = win.getByRole('button', {name: 'Cancel', exact: true});
            const hasCancel = await cancel.count();
            const buttons = await win.getByRole('button').allInnerTexts().catch(() => null);
            await (hasCancel ? cancel.first() : win.getByRole('button', {name: 'Close', exact: true}).last()).click();
            await idle(page);
            await sleep(500);
            const s2 = await snap(page, 'x3-cancelled');
            fact('control', {button: label, ...st, windowButtons: buttons, cancelPresent: hasCancel, afterCancel: await state(page), notices: [...(s.notices || []), ...(s2.notices || [])], db: dbPub(S.X.id)});
            await signOut(page).catch(() => {});
        } finally {
            await close();
        }
        return;
    }

    // ------------------------------------------------------------------ OJS
    const {page, close} = await launch(app);
    const writes = watchWrites(page);
    try {
        // ---------------- deleted: A (same user, second tab, future issue, Schedule Only)
        if (on('deleted')) {
            await signIn(page, U('mg'), {contextPath: ctx});
            await openWorkflow(page, S.A.id);
            await openEntry(page, 'Title & Abstract');
            await snap(page, 'a1-title-abstract');
            const f = await openAndFill(page, {assignment: 'Assign To Future Issue and Schedule Only', issue: /Vol\. 2 No\. 1/});
            await snap(page, 'a2-filled', {opened: f.opened, radios: f.radios});
            const filled = await state(page);
            const tab = await page.context().newPage();
            let del;
            try { del = await deleteIssue(tab, 'Future Issues', 'Vol. 2 No. 1 (2026)', 'a3'); } finally { await tab.close().catch(() => {}); }
            await page.bringToFront();
            const confirm = await pressConfirm(page, writes, 'a4-confirm');
            const cancel1 = confirm.panelsOpen ? await pressTopCancel(page, 'a5-cancel-once') : null;
            const again = cancel1 ? await pressScheduleAgain(page, 'a6-schedule-again') : null;
            const dbAfter = dbPub(S.A.id);
            // The page reloaded: the stored version, then the button again.
            await page.reload();
            await wf(page).waitFor({timeout: T});
            await idle(page);
            await openEntry(page, 'Title & Abstract');
            const reloaded = await snap(page, 'a7-reloaded');
            const afterReload = await pressScheduleAgain(page, 'a8-reload-schedule');
            if (afterReload.panelsOpen) await pressTopCancel(page, 'a9-reload-cancel');
            fact('A', {filled, issueDeleted: del, confirm, cancel1, again, dbAfter, reloadedStatus: flat((reloaded.text || {}).dialog, 300), afterReload, issues: dbIssues()});
        }

        // ---------------- deleted: B (Journal editor; colleague deletes the back issue; the copy filled and confirmed)
        if (on('deleted')) {
            await signIn(page, U('ed'), {contextPath: ctx});
            await openWorkflow(page, S.B.id);
            await openEntry(page, 'Title & Abstract');
            await snap(page, 'b1-title-abstract');
            const f = await openAndFill(page, {assignment: 'Assign To Current/Back Issue', issue: /Vol\. 1 No\. 1/});
            await snap(page, 'b2-filled', {opened: f.opened, radios: f.radios});
            const filled = await state(page);
            const other = await launch(app);
            let del;
            try {
                await signIn(other.page, U('mg'), {contextPath: ctx});
                del = await deleteIssue(other.page, 'Back Issues', 'Vol. 1 No. 1 (2025)', 'b3');
                await signOut(other.page).catch(() => {});
            } finally { await other.close(); }
            const confirm = await pressConfirm(page, writes, 'b4-confirm');
            let copy = null, copyCancel = null;
            if (confirm.panelsOpen >= 2) {
                const top = pubScreen(page).publishPanel();
                await top.locator('select[name="versionStage"]').last().selectOption('VoR');
                await top.locator('select[name="versionIsMinor"]').last().selectOption('false');
                await top.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true}).last().check();
                const issue = top.locator('select[name="issueId"]').last();
                const opt = issue.locator('option').filter({hasText: /Vol\. 1 No\. 2/});
                await opt.first().waitFor({state: 'attached', timeout: T}).catch(() => {});
                await issue.selectOption((await opt.first().getAttribute('value').catch(() => null)) || '');
                const copyFilled = await state(page);
                await snap(page, 'b5-copy-filled');
                copy = {copyFilled, ...(await pressConfirm(page, writes, 'b6-copy-confirm'))};
                copy.db = dbPub(S.B.id);
                if (copy.panelsOpen) copyCancel = await pressTopCancel(page, 'b7-copy-cancel');
                if (copyCancel && copyCancel.confirmOpen) {
                    const cw = confirmWindow(page).last();
                    copyCancel.confirmButtons = await cw.getByRole('button').allInnerTexts().catch(() => null);
                }
            }
            const dbAfter = dbPub(S.B.id);
            await page.reload();
            await wf(page).waitFor({timeout: T});
            await idle(page);
            await openEntry(page, 'Title & Abstract');
            const reloaded = await snap(page, 'b8-reloaded');
            const btnLabel = await pubScreen(page).publishButton().first().innerText().catch(() => null);
            fact('B', {filled, issueDeleted: del, confirm, copy, copyCancel, dbAfter, reloadedText: flat((reloaded.text || {}).dialog, 400), publishButton: btnLabel, issues: dbIssues()});
        }

        // ---------------- deleted: E (same user, second tab, future issue, Publish Immediately)
        if (on('deleted')) {
            await signIn(page, U('mg'), {contextPath: ctx});
            await openWorkflow(page, S.E.id);
            await openEntry(page, 'Title & Abstract');
            const f = await openAndFill(page, {assignment: 'Assign To Future Issue and Publish Immediately', issue: /Vol\. 2 No\. 2/});
            await snap(page, 'e2-filled', {opened: f.opened, radios: f.radios});
            const filled = await state(page);
            const tab = await page.context().newPage();
            let del;
            try { del = await deleteIssue(tab, 'Future Issues', 'Vol. 2 No. 2 (2026)', 'e3'); } finally { await tab.close().catch(() => {}); }
            await page.bringToFront();
            const confirm = await pressConfirm(page, writes, 'e4-confirm');
            fact('E', {filled, issueDeleted: del, confirm, db: dbPub(S.E.id)});
            await page.reload().catch(() => {});
        }

        // ---------------- staged: F (a version that has its stage: published, then "Unpublish" on screen)
        if (on('staged')) {
            const dbSeed = dbPub(S.F.id);
            await signIn(page, U('mg'), {contextPath: ctx});
            await openWorkflow(page, S.F.id);
            await openEntry(page, 'Title & Abstract');
            await snap(page, 'f1-published');
            await pubScreen(page).unpublish();
            await idle(page);
            const dbUnpub = dbPub(S.F.id);
            await snap(page, 'f2-unpublished');
            const f = await openAndFill(page, {assignment: 'Assign To Current/Back Issue', issue: /Vol\. 1 No\. 3/});
            await snap(page, 'f3-filled', {opened: f.opened, radios: f.radios});
            const filled = await state(page);
            const tab = await page.context().newPage();
            let del;
            try { del = await deleteIssue(tab, 'Back Issues', 'Vol. 1 No. 3 (2025)', 'f4'); } finally { await tab.close().catch(() => {}); }
            await page.bringToFront();
            const confirm = await pressConfirm(page, writes, 'f5-confirm');
            const cancel1 = confirm.panelsOpen ? await pressTopCancel(page, 'f6-cancel-once') : null;
            const again = cancel1 ? await pressScheduleAgain(page, 'f7-schedule-again') : null;
            if (again && again.panelsOpen) await page.reload().catch(() => {});
            fact('F', {dbSeed, dbUnpub, opened: f.opened, filled, issueDeleted: del, confirm, cancel1, again, db: dbPub(S.F.id)});
        }

        // ---------------- inplace: C
        if (on('inplace')) {
            await signIn(page, U('mg'), {contextPath: ctx});
            await openWorkflow(page, S.C.id);
            await openEntry(page, 'Title & Abstract');
            await snap(page, 'c1-title-abstract');
            const pub = pubScreen(page);
            const panel = await pub.openPublishPanel();
            const opened = await state(page);
            await snap(page, 'c2-opened');
            const controls = await panel.locator('label, legend, button').evaluateAll((els) => [...new Set(els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))]).catch(() => null);
            const untouched = await pressConfirm(page, writes, 'c3-confirm-untouched');
            await panel.locator('select[name="versionStage"]').selectOption('VoR');
            const sigAfterStage = await state(page);
            const stageOnly = await pressConfirm(page, writes, 'c4-confirm-stage-only');
            await panel.locator('select[name="versionIsMinor"]').selectOption('false');
            const noIssue = {};
            for (const a of ['Assign To Current/Back Issue', 'Assign To Future Issue and Schedule Only', 'Assign To Future Issue and Publish Immediately']) {
                const r = panel.getByRole('radio', {name: a, exact: true});
                if (!(await r.count())) { noIssue[a] = 'absent'; continue; }
                await r.check();
                await idle(page);
                const issueSel = panel.locator('select[name="issueId"]');
                if (await issueSel.count()) await issueSel.selectOption('').catch(() => {});
                const k = a.replace(/[^A-Za-z]/g, '').slice(0, 24);
                noIssue[a] = await pressConfirm(page, writes, `c5-no-issue-${k}`);
            }
            // The sweep: the panel left by its "Cancel" with choices made (an issue chosen), then reopened.
            await panel.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true}).check();
            await pub.selectIssueOption(panel, /Vol\. 1 No\. 2/);
            const beforeLeave = await state(page);
            const left = await pressTopCancel(page, 'c6-cancel-with-choices');
            const reopened = await pressScheduleAgain(page, 'c7-reopened');
            if (reopened.panelsOpen) await pressTopCancel(page, 'c8-cancel');
            fact('C', {opened, controls, untouched, sigAfterStage, stageOnly, noIssue, beforeLeave, left, reopened, db: dbPub(S.C.id)});
        }

        // ---------------- title: D (a field the panel does not hold)
        if (on('title')) {
            const delTitle = sql(`delete from publication_settings where publication_id=${S.D.pub} and setting_name='title' and locale='en' returning setting_value`);
            const subLocale = sql(`select locale from submissions where submission_id=${S.D.id}`);
            await signIn(page, U('mg'), {contextPath: ctx});
            await openWorkflow(page, S.D.id);
            await openEntry(page, 'Title & Abstract');
            await snap(page, 'd1-title-abstract');
            const f = await openAndFill(page, {assignment: 'Assign To Current/Back Issue', issue: /Vol\. 1 No\. 2/});
            await snap(page, 'd2-filled', {opened: f.opened, radios: f.radios});
            const confirm = await pressConfirm(page, writes, 'd3-confirm');
            const cancel1 = confirm.panelsOpen ? await pressTopCancel(page, 'd4-cancel-once') : null;
            const again = cancel1 ? await pressScheduleAgain(page, 'd5-schedule-again') : null;
            fact('D', {delTitle, subLocale, confirm, cancel1, again, db: dbPub(S.D.id)});
        }
        await signOut(page).catch(() => {});
    } finally {
        await close();
    }
});
