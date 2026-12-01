// U49 drift sweep 2026-12-01, chunk SW1201 (.reports/U49/brief-ccsw1201.md): the lines the kept checks (H21, I23F,
// I23G, I28, I29) and the filed reports' walks no longer reach. Spec: docs/specs/U49-publish-schedule-and-versions.md
// (Actors table and the May-publish gate, Rules 1, 2, 3c, 4, 6, 9, 12, 14, 17, Fields "Publication Date" and
// "Identity", Side effects "new version" email and "Activity log" scheduling lines; register A2, A4, OJS5, OMP1, OPS1,
// OPS2). Seeds its own scratch context per run (throwaway users), signs in from it, records every screen with screen().
//
//   PART=roles   {OJS OMP OPS} P (unpublished, Production; OPS: submitted) and Q (published; OJS into the back issue),
//                both with a Section Editor (OPS: Moderator), a Guest Editor {OJS}, a Layout Editor {OJS OMP} and a
//                recommend-only Journal/Press editor {OJS OMP} assigned. One account per level: manager (unassigned),
//                Journal/Press editor (unassigned) {OJS OMP}, admin, the recommending editor, section editor, guest
//                editor, layout editor, the author, a reader and a reviewer {OJS OMP}: P's Production stage view
//                (its buttons, the action item pressed where offered to a non-publisher), P's and Q's Publication
//                area (readout, right controls, "Create New Version"); the press's banner text.
//   PART=dialog  {OJS OMP OPS} manager on Q: "Create New Version": the selects as they arrive, the stage switched to
//                "Author's Original" (minor disabled?), "Major Revision" picked, the stage switched back (A4), then
//                Confirm with Version of Record / Minor; the "A new version was created" mail to the author, the
//                assigned section editor and the unassigned manager.
//   PART=entry   {OJS OMP OPS} manager on P's entry page (Publication Settings / Catalog Entry / Preprint Entry):
//                "Insert Content" (count and its panel), "Publication Date" typed 31/12/2024 and saved, then a valid
//                date typed and the page left by the side menu unsaved, then reloaded; Q's entry page "Identity".
//   PART=sched   {OJS OMP OPS} manager on S: OJS "Assign To Future Issue and Schedule Only" + the future issue in the
//                panel; OMP/OPS a future date saved on the entry page, then Publish/Post; the window, "Scheduled",
//                "Unschedule" and its dialog, Confirm; the readout at once and after a reload, the stored date and
//                issue, the Activity Log, the author's mail.
//   PART=ojs5    {OJS} manager on T, whose stored English title was removed (psql, scratch data): the panel's
//                Confirm refused by the server (a field the panel does not hold): the notice, the panels open, then
//                "Cancel" once and the publish button again.
//   PART=review  {OJS OMP} a submission sent to External Review: its stage view and Publication area, as the manager
//                and as the author (header Preview/View, the publish button).
//   PART=a3      {OJS OMP} a version published as "Author's Original" (OJS: the panel; OMP: the window's stage select
//                if it has one): the readout, the stored submission status, a second version's publish button, the
//                reader page signed out.
// Default: all parts in that order (one process per app keeps its seed in memory; nothing is read from another
// script). Each run seeds afresh; run twice:
//   PROBE_FEATURE=U49 PROBE_AGENT=ccsw1201 PROBE_RUN=r1 node bin/probe.js all shared/playwright/checks/U49/SW1201/sw1201.js
//   PROBE_FEATURE=U49 PROBE_AGENT=ccsw1201 PROBE_RUN=r2 node bin/probe.js all shared/playwright/checks/U49/SW1201/sw1201.js
// (PART=roles,dialog narrows; ONLY=ojs narrows the apps.) Outputs .reports/U49/ccsw1201/: facts
// sw1201-facts-<run>-<app>.json, snapshots sw-<part>-<step>-<run>-<app>.json. No assertions: the script records.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql: kitSql, drainJobs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r1';
const PARTS = (process.env.PART || 'roles,dialog,entry,sched,ojs5,review,a3').split(',');
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const PUBLISH_RE = /^(Schedule For Publication|Publish|Post)$/;
const UNPUB_RE = /^(Unpublish|Unpost|Unschedule)$/;
const WINDOW_RE = /Are you sure you want to|requirements must be met|requirements have been met/;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const T0 = Date.now();
    const log = (...a) => console.log(`[sw1201 ${RUN} ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(`sw1201-facts-${RUN}`, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 2500)); };
    const sql = (q) => { try { return kitSql(app, q); } catch (e) { return `SQL ERROR ${flat(e.stderr || e.message, 300)}`; } };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');

    // ------------------------------------------------------------------ seed
    const t = tag('u49sw1201');
    const S = {t, path: t};
    const U = (k) => `${t}${k}`;
    const users = [
        {username: U('mg'), roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
        ...(isOPS ? [] : [{username: U('ed'), roles: ['editor'], givenName: 'Eda', familyName: 'Editor'}]),
        ...(isOPS ? [] : [{username: U('re'), roles: ['editor'], givenName: 'Rec', familyName: 'Ommender'}]),
        {username: U('se'), roles: ['sectionEditor'], givenName: 'Sol', familyName: 'Sectioned'},
        ...(isOJS ? [{username: U('ge'), roles: ['guestEditor'], givenName: 'Gus', familyName: 'Guest'}] : []),
        ...(isOPS ? [] : [{username: U('le'), roles: ['layoutEditor'], givenName: 'Lea', familyName: 'Layout'}]),
        ...(isOPS ? [] : [{username: U('rv'), roles: ['externalReviewer'], givenName: 'Rita', familyName: 'Reviewer'}]),
        {username: U('au'), roles: ['author'], givenName: 'Ada', familyName: 'Author'},
        {username: U('rd'), roles: ['reader'], givenName: 'Rosa', familyName: 'Reader'},
    ];
    const issues = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 1, number: 2, year: 2030}]} : {};
    const c = await app.api.createContext({tag: t, users, ...issues,
        context: {acronym: 'SW', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}});
    S.path = c.path || t;
    const PROD = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const parts = [
        {username: U('se'), role: 'sectionEditor'},
        ...(isOJS ? [{username: U('ge'), role: 'guestEditor'}] : []),
        ...(isOPS ? [] : [{username: U('le'), role: 'layoutEditor'}, {username: U('re'), role: 'editor', recommendOnly: true}]),
    ];
    const sub = async (k, extra = {}) => {
        const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: U('au'), title: `SW ${k} ${t}`, ...extra});
        S[k] = {id: r.submissionId, pub: r.publicationId};
        return S[k];
    };
    await sub('P', {...PROD, participants: parts});
    await sub('Q', {...PROD, published: true, participants: parts, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})});
    await sub('S', PROD);
    if (isOJS) await sub('T', PROD);
    fact('seed', S);
    note(`ccsw1201 [${app.name}] ${RUN}: scratch context ${S.path} (P unpublished, Q published, S to schedule${isOJS ? ', T title removed' : ''}); users ${t}{mg,ed,re,se,ge,le,rv,au,rd}`);

    // ------------------------------------------------------------------ page helpers
    const {page, close} = await launch(app);
    const jsDialogs = [];
    page.on('dialog', async (d) => {
        jsDialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const net = [];
    page.on('response', (r) => {
        const u = r.url();
        if (!/\/api\/v1\/|\$\$\$call\$\$\$/.test(u)) return;
        net.push({at: Date.now(), m: r.request().method(), override: r.request().headers()['x-http-method-override'] || null, s: r.status(), u: strip(u).replace(/^.*\/api\/v1/, 'api').slice(0, 160)});
    });
    const netSince = (t0, gets = false) => net.filter((x) => x.at >= t0 && (gets || x.m !== 'GET')).map(({at, ...x}) => x);
    const dialogsSince = (t0) => jsDialogs.filter((d) => d.at >= t0).map(({at, ...d}) => d);
    async function snap(name, extra, {png = false} = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        if (extra) s.facts = extra;
        record(`sw-${name}-${RUN}`, s);
        if (png) await shot(page, `sw-${name}-${RUN}`).catch(() => {});
        return s;
    }
    const step = async (name, fn) => {
        const out = {};
        try { await fn(out); } catch (e) { out.FAILED = flat(e.stack || e.message, 700); log('step FAILED', name, out.FAILED); await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {}); }
        fact(name, out);
        return out;
    };
    const go = async (url) => { const r = await page.goto(url).catch((e) => ({err: flat(e.message, 200)})); await idle(page).catch(() => {}); return r && typeof r.status === 'function' ? r.status() : r; };
    let who = null;
    const as = async (user) => { if (who === user) return; await signIn(page, user, {contextPath: S.path}); await idle(page); who = user; };
    const wf = () => page.locator('[role="dialog"]:visible').first();
    const controls = () => page.locator('[data-cy="workflow-controls-right"]');
    const wfUrl = (id, key, view = 'editorial') => cu(S.path, `/dashboard/${view}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    async function openWf(id, key, view) {
        const st = await go(wfUrl(id, key, view));
        await page.locator('[data-cy="workflow-controls-left"], [role="dialog"]').first().waitFor({timeout: 15000}).catch(() => {});
        await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15000}).catch(() => {});
        await idle(page); await sleep(900);
        return st;
    }
    const readout = async () => ({
        left: flat(await page.locator('[data-cy="workflow-controls-left"]').innerText({timeout: 3000}).catch(() => null), 200),
        right: (await controls().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)),
        createNewVersion: await page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).count().catch(() => -1),
        menu: (await page.getByRole('treeitem').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter((x) => /Version|version|Original|Manuscript/.test(x)),
    });
    const heading = async () => (await page.getByRole('heading').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)).filter((x) => /Workflow|Publication|Preprint|Production/i.test(x)).slice(0, 4);
    const pubKey = (k, entry = 'titleAbstract') => `publication_${S[k].pub}_${entry}`;
    const panelLoc = () => page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'});
    const windowLoc = () => page.getByRole('dialog').filter({hasText: WINDOW_RE}).last();
    async function readWindow() {
        return windowLoc().evaluate((el) => ({
            text: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500),
            buttons: [...el.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean),
        })).catch((e) => ({error: flat(e.message, 200)}));
    }
    async function activityLog(name) {
        const btn = page.getByRole('button', {name: 'Activity Log', exact: true}).first();
        await btn.waitFor({timeout: T});
        await btn.click();
        const dlg = page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'});
        await dlg.getByText('Event', {exact: true}).first().waitFor({timeout: T});
        await idle(page); await sleep(1500);
        const rows = (await dlg.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()).join(' | '))));
        await snap(name, {rows});
        await dlg.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
        await dlg.waitFor({state: 'detached', timeout: T}).catch(() => {});
        await sleep(600);
        return rows;
    }
    const entryName = isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    async function openEntry(k) {
        await openWf(S[k].id, pubKey(k));
        const link = page.getByRole('link', {name: entryName, exact: true}).last();
        await link.waitFor({timeout: T});
        await link.click();
        await idle(page); await sleep(1500);
    }
    const dbPubs = (sid) => sql(`select publication_id, status, version_stage, version_major, version_minor, ${isOJS ? 'issue_id' : 'null'}, date_published from publications where submission_id=${sid} order by publication_id`).split('\n');

    // ------------------------------------------------------------------ roles
    if (on('roles')) {
        const accounts = [U('mg'), ...(isOPS ? [] : [U('ed'), U('re')]), 'admin', U('se'), ...(isOJS ? [U('ge')] : []), ...(isOPS ? [] : [U('le'), U('rv')]), U('au'), U('rd')];
        for (const u of accounts) {
            const short = u === 'admin' ? 'admin' : u.slice(t.length);
            await step(`roles-${short}`, async (o) => {
                await as(u);
                const view = short === 'au' ? 'mySubmissions' : 'editorial';
                // P's current stage (Production; OPS: the submitted preprint's stage)
                o.pStage = await openWf(S.P.id, null, view);
                o.pStageHeading = await heading();
                o.pStageButtons = (await wf().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50)).filter((x) => x && !/^Tasks|^Close$|More Actions/.test(x)).slice(0, 30);
                o.pActionItems = (await page.locator('[data-cy="workflow-action-items"]').getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50));
                o.awaiting = await page.getByText('Awaiting approval.').count().catch(() => -1);
                o.pageText = flat(await page.locator('body').innerText().catch(() => ''), 400);
                await snap(`roles-${short}-P-stage`, {buttons: o.pStageButtons, actionItems: o.pActionItems});
                // the Production stage's publish shortcut, pressed by a role the gate leaves out
                const shortcut = page.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: /^(Schedule For Publication|Publish|Post the preprint)$/});
                if (!['mg', 'ed', 'admin'].includes(short) && (await shortcut.count().catch(() => 0))) {
                    o.shortcutLabel = flat(await shortcut.first().innerText(), 60);
                    const t0 = Date.now();
                    await shortcut.first().click();
                    await idle(page); await sleep(1800);
                    o.shortcutLanded = {heading: await heading(), readout: await readout(), panel: await panelLoc().count(), window: await windowLoc().count(), writes: netSince(t0)};
                    await snap(`roles-${short}-P-shortcut`, o.shortcutLanded);
                }
                // P's and Q's Publication area
                o.pPub = await openWf(S.P.id, pubKey('P'), view);
                o.pReadout = await readout();
                o.pHeading = await heading();
                await snap(`roles-${short}-P-publication`, o.pReadout);
                o.qPub = await openWf(S.Q.id, pubKey('Q'), view);
                o.qReadout = await readout();
                o.qStageButtons = (await wf().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50)).filter((x) => /Preview|View|Publish|Post|Unpublish|Unpost|Schedule/.test(x));
                await snap(`roles-${short}-Q-publication`, o.qReadout);
                if (short === 'mg') {
                    await openWf(S.Q.id, null, view);
                    o.qStageNotices = flat(await wf().innerText().catch(() => ''), 900);
                    o.qPublishedNotice = await page.getByText('Submission published.').count().catch(() => -1);
                    await snap(`roles-${short}-Q-stage`, {});
                }
            });
        }
        await signOut(page).catch(() => {}); who = null;
    }

    // ------------------------------------------------------------------ dialog (A4, Rule 12, new-version mail)
    if (on('dialog')) {
        await step('dialog', async (o) => {
            await as(U('mg'));
            await openWf(S.Q.id, pubKey('Q'));
            o.before = await readout();
            const link = page.getByRole('link', {name: 'Create New Version', exact: true}).first();
            await link.waitFor({timeout: T}); await sleep(800);
            await link.click();
            const d = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
            await d.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
            await idle(page); await sleep(1000);
            const sels = async () => d.locator('select').evaluateAll((els) => els.map((s) => ({name: s.name, value: s.value, chosen: s.selectedOptions[0]?.innerText.trim() || null, options: [...s.options].map((x) => `${x.value}:${x.innerText.trim()}${x.disabled ? ' (disabled)' : ''}`)})));
            o.arrived = await sels();
            o.text = flat(await d.innerText(), 900);
            await snap('dialog-01-arrived', {arrived: o.arrived}, {png: true});
            const stage = d.locator('select[name="versionStage"]'), minor = d.locator('select[name="versionIsMinor"]');
            const stageVals = (await stage.locator('option').evaluateAll((os) => os.map((x) => x.value))).filter(Boolean);
            const other = stageVals.find((v) => v !== (o.arrived.find((s) => s.name === 'versionStage') || {}).value);
            if (other) {
                await stage.selectOption(other); await sleep(600);
                o.afterOtherStage = await sels();
                await minor.selectOption('false').catch((e) => { o.pickMajorErr = flat(e.message, 150); }); await sleep(400);
                o.afterMajor = await sels();
                await stage.selectOption(isOPS ? 'AO' : 'VoR'); await sleep(600);
                o.afterBack = await sels();
                await snap('dialog-02-switched', {afterBack: o.afterBack});
            } else {
                // a single stage: Major picked and left; the dialog's own default end recorded
                await minor.selectOption('false').catch(() => {}); await sleep(400);
                o.afterMajorOnly = await sels();
                await minor.selectOption('true').catch(() => {}); await sleep(300);
            }
            // Confirm with the copied stage and Minor
            await minor.selectOption('true').catch(() => {});
            o.atConfirm = await sels();
            const since = new Date();
            const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
            await d.getByRole('button', {name: 'Confirm', exact: true}).click();
            const resp = await r;
            let body = null; if (resp) { try { body = await resp.json(); } catch { /* none */ } }
            o.post = resp ? resp.status() : null;
            o.created = body ? {id: body.id, status: body.status, versionStage: body.versionStage, versionMajor: body.versionMajor, versionMinor: body.versionMinor} : null;
            await d.waitFor({state: 'detached', timeout: T}).catch(() => {});
            await idle(page); await sleep(1500);
            o.after = await readout();
            await snap('dialog-03-created', {after: o.after}, {png: true});
            await drainJobs(app).catch(() => {});
            const subj = 'A new version was created';
            const m = async (to) => { try { const x = await app.mail.find({to, subject: subj, since, timeoutMs: 25000}); return {subject: x.Subject, from: x.From && `${x.From.Name} <${x.From.Address}>`}; } catch (e) { return {none: true}; } };
            o.mailAuthor = await m(`${U('au')}@mail.test`);
            o.mailSection = await m(`${U('se')}@mail.test`);
            o.mailManagerCount = await app.mail.count({to: `${U('mg')}@mail.test`, subject: subj, since}).catch((e) => `err ${e.message}`);
            o.mailReaderCount = await app.mail.count({to: `${U('rd')}@mail.test`, subject: subj, since}).catch((e) => `err ${e.message}`);
            o.db = dbPubs(S.Q.id);
        });
    }

    // ------------------------------------------------------------------ entry page (Rule 14, date format, Identity)
    if (on('entry')) {
        await step('entry', async (o) => {
            await as(U('mg'));
            await openEntry('P');
            o.heading = await heading();
            await snap('entry-01-P', {}, {png: true});
            o.insertContent = await page.getByRole('button', {name: 'Insert Content', exact: true}).count();
            o.summaryBoxes = await page.locator('[id*="summaryOfChanges-control"]').evaluateAll((els) => [...new Set(els.map((e) => e.id.replace(/_ifr$/, '')))]).catch(() => []);
            o.identityP = await page.getByRole('group', {name: 'Identity', exact: true}).count();
            if (o.insertContent) {
                await page.getByRole('button', {name: 'Insert Content', exact: true}).first().click();
                const ic = page.getByRole('dialog', {name: 'Insert Content'});
                await ic.waitFor({timeout: T}).catch(() => {});
                await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15000}).catch(() => {});
                await idle(page); await sleep(800);
                o.insertPanel = flat(await ic.innerText().catch(() => null), 500);
                await snap('entry-02-insert-content', {}, {png: true});
                await ic.getByRole('button', {name: /^(Close|Cancel)$/}).last().click().catch(() => {});
                await sleep(800);
            }
            const date = page.locator('input[name="datePublished"]');
            o.dateLabel = flat(await page.locator('label[for="' + (await date.getAttribute('id').catch(() => '')) + '"]').innerText().catch(() => null), 80);
            o.dateDescription = flat(await date.evaluate((el) => { const f = el.closest('.pkpFormField, fieldset, div'); return f ? f.innerText : null; }).catch(() => null), 300);
            // OJS: an issue choice first, or the save is refused for "Issue" before the date is read
            const none = page.getByRole('radio', {name: "Don't Assign To An Issue"});
            if (await none.count()) { await none.check(); o.pickedNoIssue = true; }
            await date.fill('31/12/2024');
            let t0 = Date.now();
            const save = async () => {
                const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 12000}).catch(() => null);
                await date.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).first().click();
                const r = await w;
                await sleep(1500);
                return {status: r ? r.status() : null, fieldErrors: (await page.locator('.pkpFormFieldLabel ~ * .pkpFieldError:visible, .pkpFieldError:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 150)), footer: (await page.locator('.pkpFormPage__status, .pkpFormPage__footer').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
            };
            o.badSave = await save();
            o.badSave.writes = netSince(t0);
            await snap('entry-03-bad-date', o.badSave, {png: true});
            o.storedAfterBad = sql(`select coalesce(date_published::text,'-') from publications where publication_id=${S.P.pub}`);
            // a valid date typed, not saved, the page left by the side menu
            await date.fill('2024-12-31');
            await date.blur().catch(() => {});
            t0 = Date.now();
            await page.getByRole('link', {name: 'Title & Abstract', exact: true}).last().click();
            await idle(page); await sleep(1500);
            o.leave = {jsDialogs: dialogsSince(t0), visibleDialogs: await page.getByRole('dialog').count(), heading: await heading()};
            await snap('entry-04-left', o.leave);
            await page.getByRole('link', {name: entryName, exact: true}).last().click().catch(() => {});
            await idle(page); await sleep(1500);
            o.backValue = await date.inputValue().catch(() => null);
            await page.reload(); await idle(page); await sleep(1500);
            await page.getByRole('link', {name: entryName, exact: true}).last().click().catch(() => {});
            await idle(page); await sleep(1500);
            o.reloadValue = await date.inputValue().catch(() => null);
            o.stored = sql(`select coalesce(date_published::text,'-') from publications where publication_id=${S.P.pub}`);
            // Q (published): the "Identity" group
            await openEntry('Q');
            const g = page.getByRole('group', {name: 'Identity', exact: true});
            o.identityQ = await g.count();
            o.identityQText = flat(await g.innerText().catch(() => null), 700);
            o.groups = (await page.locator('fieldset legend').allInnerTexts().catch(() => [])).map((x) => flat(x, 40));
            await snap('entry-05-Q', {}, {png: true});
        });
    }

    // ------------------------------------------------------------------ schedule, then Unschedule (Rules 6, 9)
    if (on('sched')) {
        await step('sched', async (o) => {
            await as(U('mg'));
            const since = new Date();
            const future = new Date(Date.now() + 40 * 86400e3).toISOString().slice(0, 10);
            if (!isOJS) {
                await openEntry('S');
                const date = page.locator('input[name="datePublished"]');
                await date.fill(future);
                const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 12000}).catch(() => null);
                await date.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).first().click();
                const r = await w; o.dateSave = r ? r.status() : null; o.future = future;
                await sleep(1200);
            }
            await openWf(S.S.id, pubKey('S'));
            o.before = await readout();
            const button = controls().getByRole('button', {name: PUBLISH_RE}).first();
            await button.waitFor({timeout: T}); await sleep(900);
            await button.click();
            await panelLoc().or(windowLoc()).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1500);
            if (await panelLoc().count()) {
                const p = panelLoc().last();
                await p.getByRole('radio', {name: 'Assign To Future Issue and Schedule Only'}).check();
                const sel = p.locator('select[name="issueId"]').first();
                await sel.waitFor({state: 'visible', timeout: T});
                const v = await sel.locator('option').filter({hasText: /2030/}).first().getAttribute('value');
                await sel.selectOption(v || '');
                await p.locator('select[name="versionStage"]').selectOption('VoR');
                await p.locator('select[name="versionIsMinor"]').selectOption('false');
                await sleep(500);
                await p.getByRole('button', {name: 'Confirm', exact: true}).click();
                await windowLoc().waitFor({timeout: 20000}).catch(() => {});
                await idle(page); await sleep(1000);
            }
            o.window = await readWindow();
            await snap('sched-01-window', {window: o.window}, {png: true});
            const b = (o.window.buttons || []).find((x) => PUBLISH_RE.test(x));
            const resp = page.waitForResponse((r) => /\/publish(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await windowLoc().getByRole('button', {name: b, exact: true}).click();
            const r = await resp; o.publish = r ? r.status() : null;
            await controls().getByRole('button', {name: UNPUB_RE}).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1000);
            o.scheduled = await readout();
            o.dbScheduled = dbPubs(S.S.id);
            await snap('sched-02-scheduled', o.scheduled, {png: true});
            // Unschedule
            await controls().getByRole('button', {name: 'Unschedule', exact: true}).click();
            const dlg = page.getByRole('dialog').filter({hasText: /don't want this/}).last();
            await dlg.waitFor({timeout: T});
            o.unscheduleDialog = {text: flat(await dlg.innerText(), 300), buttons: (await dlg.getByRole('button').allInnerTexts()).map((x) => flat(x, 40))};
            await snap('sched-03-unschedule-dialog', o.unscheduleDialog, {png: true});
            const u = page.waitForResponse((x) => /\/unpublish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await dlg.getByRole('button', {name: 'Unschedule', exact: true}).click();
            const ur = await u; o.unschedule = ur ? ur.status() : null;
            await controls().getByRole('button', {name: PUBLISH_RE}).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1200);
            o.atOnce = await readout();
            await snap('sched-04-unscheduled', o.atOnce);
            await page.reload(); await idle(page); await sleep(1800);
            o.afterReload = await readout();
            o.dbAfter = dbPubs(S.S.id);
            o.log = await activityLog('sched-05-log');
            await drainJobs(app).catch(() => {});
            await sleep(3000);
            const all = await app.mail.count({to: `${U('au')}@mail.test`, since}).catch(() => -1);
            o.mailAuthorAll = all;
            o.mailPublished = await app.mail.count({to: `${U('au')}@mail.test`, subject: 'Publication Published', since}).catch(() => -1);
            o.mailPostedAck = await app.mail.count({to: `${U('au')}@mail.test`, subject: 'Posted Acknowledgement', since}).catch(() => -1);
        });
    }

    // ------------------------------------------------------------------ OJS5 on a current trigger (Rule 3c)
    if (on('ojs5') && isOJS) {
        await step('ojs5', async (o) => {
            o.removed = sql(`delete from publication_settings where publication_id=${S.T.pub} and setting_name='title' and locale='en' returning setting_name`);
            await as(U('mg'));
            await openWf(S.T.id, pubKey('T'));
            o.before = await readout();
            const button = controls().getByRole('button', {name: PUBLISH_RE}).first();
            await button.waitFor({timeout: T}); await sleep(900);
            await button.click();
            const vis = () => page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).filter({has: page.locator('select[name="versionStage"]:visible')});
            await page.locator('select[name="versionStage"]:visible').first().waitFor({timeout: T});
            await idle(page); await sleep(1500);
            const p = panelLoc().last();
            await p.getByRole('radio', {name: 'Assign To Current/Back Issue'}).check();
            const sel = p.locator('select[name="issueId"]').first();
            await sel.waitFor({state: 'visible', timeout: T});
            await sel.selectOption((await sel.locator('option').filter({hasText: /2025/}).first().getAttribute('value')) || '');
            await p.locator('select[name="versionStage"]').selectOption('VoR');
            await p.locator('select[name="versionIsMinor"]').selectOption('false');
            await sleep(500);
            const t0 = Date.now();
            const w = page.waitForResponse((r) => /\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: 15000}).catch(() => null);
            await p.getByRole('button', {name: 'Confirm', exact: true}).click();
            const r = await w;
            o.confirmStatus = r ? r.status() : null;
            try { o.confirmBody = r ? flat(await r.text(), 400) : null; } catch { /* none */ }
            await sleep(2500); await idle(page);
            const panels = async () => page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).evaluateAll((els) => els.filter((el) => { const s = el.querySelector('select[name="versionStage"]'); return s && s.getClientRects().length; }).map((el) => {
                const v = (n) => { const s = el.querySelector(`select[name="${n}"]`); return s ? s.value : null; };
                const rr = el.querySelector('input[name="assignment"]:checked');
                return {versionStage: v('versionStage'), versionIsMinor: v('versionIsMinor'), issueId: v('issueId'), assignment: rr ? rr.value : null};
            })).catch(() => null);
            const titled = async () => page.locator('h1, h2').filter({hasText: /^Review Publishing Details$/}).evaluateAll((hs) => hs.filter((h) => h.getClientRects().length).length).catch(() => -1);
            o.afterConfirm = {panels: await panels(), panelTitlesShown: await titled(), window: await windowLoc().count(), writes: netSince(t0)};
            const s1 = await snap('ojs5-01-confirm', o.afterConfirm, {png: true});
            o.notices = s1.notices || null;
            o.fieldErrors = (await page.locator('.pkpFieldError:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 120));
            if ((o.afterConfirm.panels || []).length) {
                await vis().last().getByRole('button', {name: 'Cancel', exact: true}).last().click({timeout: 10000}).catch((e) => { o.cancelErr = flat(e.message, 150); });
                await idle(page); await sleep(1200);
                o.afterCancel = {panels: await panels(), panelTitlesShown: await titled()};
                await snap('ojs5-02-cancel', o.afterCancel);
                await controls().getByRole('button', {name: PUBLISH_RE}).first().click().catch((e) => { o.againErr = flat(e.message, 150); });
                await idle(page); await sleep(2500);
                o.again = {panels: await panels(), panelTitlesShown: await titled()};
                await snap('ojs5-03-again', o.again, {png: true});
            }
            o.db = dbPubs(S.T.id);
        });
    }

    // ------------------------------------------------------------------ a submission in External Review (Actors row 4, Rule 2)
    if (on('review') && !isOPS) {
        await step('review', async (o) => {
            const r = await app.api.createSubmission({tag: `${t}R`, context: S.path, submitter: U('au'), title: `SW R ${t}`, decisions: ['sendExternalReview']});
            S.R = {id: r.submissionId, pub: r.publicationId};
            for (const u of [U('mg'), U('au')]) {
                const short = u.slice(t.length);
                await as(u);
                const view = short === 'au' ? 'mySubmissions' : 'editorial';
                await openWf(S.R.id, null, view);
                o[`${short}Stage`] = {heading: await heading(), buttons: (await wf().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50)).filter((x) => /Preview|View|Publish|Schedule|Post/.test(x))};
                await snap(`review-${short}-stage`, o[`${short}Stage`]);
                await openWf(S.R.id, pubKey('R'), view);
                o[`${short}Pub`] = {heading: await heading(), readout: await readout(), buttons: (await wf().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50)).filter((x) => /Preview|View|Publish|Schedule|Post/.test(x))};
                await snap(`review-${short}-publication`, o[`${short}Pub`]);
            }
        });
    }

    // ------------------------------------------------------------------ a non-final stage published (A3, Rules 2, 8)
    if (on('a3') && !isOPS) {
        await step('a3', async (o) => {
            const r = await app.api.createSubmission({tag: `${t}A`, context: S.path, submitter: U('au'), title: `SW A ${t}`, ...PROD});
            S.A = {id: r.submissionId, pub: r.publicationId};
            await as(U('mg'));
            await openWf(S.A.id, pubKey('A'));
            await controls().getByRole('button', {name: PUBLISH_RE}).first().click();
            await panelLoc().or(windowLoc()).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1500);
            if (await panelLoc().count()) {
                const p = panelLoc().last();
                await p.getByRole('radio', {name: 'Assign To Current/Back Issue'}).check();
                const sel = p.locator('select[name="issueId"]').first();
                await sel.waitFor({state: 'visible', timeout: T});
                await sel.selectOption((await sel.locator('option').filter({hasText: /2025/}).first().getAttribute('value')) || '');
                await p.locator('select[name="versionStage"]').selectOption('AO');
                await p.locator('select[name="versionIsMinor"]').selectOption('false');
                await p.getByRole('button', {name: 'Confirm', exact: true}).click();
                await windowLoc().waitFor({timeout: 20000}).catch(() => {});
                await idle(page); await sleep(1000);
            } else {
                const st = windowLoc().locator('select[name="versionStage"]');
                o.windowStageSelect = await st.count();
                if (o.windowStageSelect) await st.selectOption('AO').catch(() => {});
            }
            o.window = await readWindow();
            const b = (o.window.buttons || []).find((x) => PUBLISH_RE.test(x));
            if (!isOJS && !o.windowStageSelect) {
                // no stage select in the press window: the version gets VoR; record and stop short of publishing
                o.note = 'no stage select in the window';
            }
            const resp = page.waitForResponse((x) => /\/publish(\?|$)/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await windowLoc().getByRole('button', {name: b, exact: true}).click();
            const rr = await resp; o.publish = rr ? rr.status() : null;
            await controls().getByRole('button', {name: UNPUB_RE}).first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1000);
            o.after = await readout();
            o.db = dbPubs(S.A.id);
            o.sub = sql(`select status, stage_id from submissions where submission_id=${S.A.id}`);
            await snap('a3-01-published', o.after, {png: true});
            // a second version, then its publish button's label
            const link = page.getByRole('link', {name: 'Create New Version', exact: true}).first();
            await link.click();
            const d = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
            await d.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
            await idle(page); await sleep(1000);
            await d.getByRole('button', {name: 'Confirm', exact: true}).click();
            await d.waitFor({state: 'detached', timeout: T}).catch(() => {});
            await idle(page); await sleep(1500);
            o.v2 = await readout();
            await snap('a3-02-v2', o.v2);
            const pub = isOJS ? `/article/view/${S.A.id}` : `/catalog/book/${S.A.id}`;
            await signOut(page).catch(() => {}); who = null;
            const st = await go(cu(S.path, pub));
            o.readerPage = {status: st, title: flat(await page.title().catch(() => null), 120)};
            await snap('a3-03-reader', o.readerPage);
        });
    }

    await loc(page, 'Unschedule dialog confirm', page.getByRole('dialog').filter({hasText: /don't want this/}).getByRole('button', {name: 'Unschedule', exact: true})).catch(() => {});
    await close();
});
