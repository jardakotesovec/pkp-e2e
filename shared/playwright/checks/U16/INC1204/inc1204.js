// U16 claim check, chunk INC1204 (an incidentals row, docs/tracking/incidentals.md, 2026-12-02; the U13 drift
// sweep's block SW1202-503): does a category's page follow the article's CURRENT version? Spec:
// docs/specs/U16-categories.md Rule 8 "What the page lists" and 8a "Joining and leaving"; footnotes l, td14;
// register A3. All three apps (a press's category page runs on the same lib/pkp handler and search builder).
//
// One entry script, no other script. State in outFile('i4-state.json') (it carries PROBE_RUN), so a phase of
// the same run can be re-run alone; RESEED=1 seeds afresh. Run each app twice, r1 then r2 (never r1 and r2 of one
// app at once: a job drain of one run would index the other's items before its "before the jobs" read); the
// three apps may run at once:
//
//   bin/app-lock.sh shared ojs -- env PROBE_RUN=r1 PROBE_NOTES_FEATURE=U16 PROBE_FEATURE=U16 PROBE_AGENT=ccI1204 \
//       node bin/probe.js ojs shared/playwright/checks/U16/INC1204/inc1204.js      (omp, ops the same; then r2)
//   PHASES=seeded,seed,base,late,unpub,version,after,oldoff (default all, in this order; seeded reads publicknowledge's
//   "Applied Science" tree signed out; after is read only and repeatable;
//   oldoff unpublishes (unposts) the EARLIER version of "Leaver" on screen and reads both pages before/after the jobs)
//
// Scratch context per app and run (tag prefix u16i4): categories "Science" > "Physics", "Oceans", "Rivers";
// OJS issues Vol. 1 No. 1 (2026) published and Vol. 9 No. 1 (2030) not. Users mg (manager), au (author).
//   sun   published in Science (OJS: in Vol. 1 No. 1)        phys  published in Physics only
//   wf    submitted, in the workflow, in Science            sched {OJS} published into Vol. 9 No. 1 = scheduled
//   moon  published in Science; "Unpublish"/"Unpost" on screen (phase unpub)
//   late  in Production in Science; published/posted on screen (phase late), read before and after the jobs
//   leave published in "Oceans", no issue; on screen a second version, "Remove Oceans", "Rivers" chosen in the
//         picker, the page's "Save", the version published/posted (phase version); read before and after the jobs.
//         On the way: the entry page left once with the chip removed and unsaved ("Title & Abstract" and back).
// Every pending UpdateSubmissionSearchJob of an item is counted (jobs table) at each "before the jobs" read, since
// another agent's drain on the fleet would index it early.
// Outputs: .reports/U16/ccI1204/i4-<step>-<run>-<app>.json (screen() + facts) and .png; i4-facts-<run>-<app>.json
// the digest; run-<run>-<app>-*.json the run record. No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, outFile, drainJobs, sql} =
    require('../../../probe');

const ALL = ['seeded', 'seed', 'base', 'late', 'unpub', 'version', 'after', 'oldoff'];
const PHASES = (process.env.PHASES || ALL.join(',')).split(',');
const on = (p) => PHASES.includes(p);
const RUN = process.env.PROBE_RUN || 'r0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

// the visitor's category page as data
const READCAT = () => {
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const pg = document.querySelector('.page_catalog_category');
    if (!pg) return {page: false, h1: txt(document.querySelector('h1')), body: (txt(document.querySelector('main, body')) || '').slice(0, 400)};
    return {
        page: true,
        h1: txt(pg.querySelector('h1')),
        count: txt(pg.querySelector('.article_count, .monograph_count, .preprint_count, [class*=_count]')),
        items: [...pg.querySelectorAll('.obj_article_summary, .obj_preprint_summary, .obj_monograph_summary')].map((e) => {
            const a = e.querySelector('.title a, h3 a, h2 a, a.title, a');
            return {title: txt(e.querySelector('.title, h3, h2, h4')) || txt(a), href: a ? a.getAttribute('href') : null};
        }),
        subcategories: [...pg.querySelectorAll('nav.subcategories a')].map(txt),
        pager: txt(pg.querySelector('.cmp_pagination, .pkp_pagination, nav[class*=pagination]')),
    };
};
// the item page's own category links (the main column only; the sidebar's "Browse" block is not the item's)
const READITEM = () => {
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('.pkp_structure_main') || document.querySelector('main') || document.body;
    const links = [...main.querySelectorAll('a[href*="/category/"]')].map((a) => ({text: txt(a), href: a.getAttribute('href')}));
    const block = [...main.querySelectorAll('.item.categories, .categories, .sub_item')].filter((e) => /Categor/i.test(e.innerText)).map(txt).slice(0, 3);
    const versions = [...main.querySelectorAll('.item.versions, .versions')].map(txt).slice(0, 2);
    return {h1: txt(main.querySelector('h1')), links, block, versions, notice: txt(main.querySelector('.cmp_notification, .pkp_notification'))};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const isOMP = app.name === 'omp';
    const isOPS = app.name === 'ops';
    const CAT = isOPS ? 'preprints' : 'catalog';
    const ENTRY = isOJS ? 'Publication Settings' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const log = (...a) => console.log(`[i4 ${RUN} ${app.name}]`, ...a);
    const sf = outFile('i4-state.json');
    const S = (!process.env.RESEED && fs.existsSync(sf)) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('i4-facts', {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 2500)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}/en${p}`);
    const catUrl = (p) => cu(S.C.path, `/${CAT}/category/${p}`);
    const itemUrl = (id, pub) => cu(S.C.path, `${isOJS ? `/article/view/${id}` : isOPS ? `/preprint/view/${id}` : `/catalog/book/${id}`}${pub ? `/version/${pub}` : ''}`);
    const pendingJobs = (id) => {
        try {
            return Number(sql(app, `select count(*) from jobs where payload like '%UpdateSubmissionSearchJob%' and payload ~ 'submissionId[^;]*;i:${Number(id)};'`));
        } catch (e) { return `error: ${flat(e.message, 120)}`; }
    };

    // ------------------------------------------------------------------ seed
    if (on('seed') && !S.seeded) {
        const t = tag('u16i4');
        const pc = `${t}c`;
        const u = (k, roles, g, f) => ({username: `${pc}${k}`, roles, givenName: g, familyName: f});
        const r = await app.api.createContext({
            tag: pc, context: {name: `U16 INC1204 ${pc}`, acronym: 'I4', contactName: 'I4 Contact', contactEmail: `${pc}c@mail.test`},
            users: [u('mg', ['manager'], 'Ines', 'Manager'), u('au', ['author'], 'Ivo', 'Author')],
            categories: [{path: 'science', title: 'Science', children: [{path: 'physics', title: 'Physics'}]}, {path: 'oceans', title: 'Oceans'}, {path: 'rivers', title: 'Rivers'}],
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}, {volume: 9, number: 1, year: 2030, published: false}]} : {}),
        });
        S.t = t;
        S.C = {path: r.path || pc, mg: `${pc}mg`, au: `${pc}au`};
        S.s = {};
        save();
        const FILE = isOPS ? 'preprint.pdf' : 'article.pdf';
        const out = isOMP ? {files: [{file: 'article.pdf'}], publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {galleys: [{label: 'PDF', file: FILE}]};
        const iss1 = isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {};
        const prod = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const mk = async (key, title, cats, extra) => {
            try {
                const x = await app.api.createSubmission({tag: `${pc}${key}`, context: S.C.path, submitter: S.C.au, title: `${title} ${t}`, abstract: `${title} abstract.`, categories: cats, ...out, ...extra});
                S.s[key] = {id: x.submissionId, pub: x.publicationId};
            } catch (e) { S.s[key] = {error: flat(e.message, 600)}; log('seed FAILED', key, S.s[key].error); }
            save(); await sleep(1100);
        };
        await mk('sun', 'Sun Study', ['science'], {published: true, ...iss1});
        await mk('phys', 'Physics Only Study', ['physics'], {published: true, ...iss1});
        await mk('wf', 'Workflow Study', ['science'], {});
        if (isOJS) await mk('sched', 'Scheduled Study', ['science'], {published: true, issue: {volume: 9, number: 1, year: 2030}});
        await mk('moon', 'Moon Study', ['science'], {published: true, ...iss1});
        await mk('late', 'Late Study', ['science'], {...prod});
        await mk('leave', 'Leaver Study', ['oceans'], {published: true});
        S.seeded = true; save();
        S.seedJobs = flat(JSON.stringify(await drainJobs(app)), 300); save();
        fact('seed', S);
    }
    // ------------------------------------------------------------------ seeded: publicknowledge's tree, read only, signed out
    if (on('seeded')) {
        const {page: p, close: c} = await launch(app);
        const out = {};
        try {
            for (const path of ['applied-science', 'comp-sci', 'computer-vision', 'eng']) {
                const resp = await p.goto(app.url(`/index.php/${app.contextPath}/en/${CAT}/category/${path}`)); await idle(p);
                const d = await p.evaluate(READCAT); d.status = resp ? resp.status() : null;
                const sc = await screen(p).catch((e) => ({error: flat(e.message, 200)}));
                record(`i4-s-${path}`, {...sc, cat: d}); await shot(p, `i4-s-${path}`).catch(() => {});
                out[path] = {status: d.status, h1: d.h1, count: d.count, items: (d.items || []).map((x) => flat(x.title, 60)), subcategories: d.subcategories};
            }
        } catch (e) { out.FAILED = flat(e.message, 300); }
        await c();
        fact('seeded', out);
    }
    if (!S.seeded) { log('no state; run seed first'); return; }
    const C = S.C;

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200), url: strip(page.url())}); d.accept().catch(() => {}); });
    async function snap(name, extra = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        Object.assign(s, extra);
        record(`i4-${name}`, s);
        await shot(page, `i4-${name}`).catch(() => {});
        return s;
    }
    async function sect(name, fn) {
        try { return await fn(); } catch (e) {
            fact(`${name}.FAILED`, flat(e.stack || e.message, 900));
            await snap(`zz-failed-${name}`).catch(() => {});
            return null;
        }
    }
    const as = async (user) => { await signIn(page, user, {contextPath: C.path}); await idle(page); };
    const visitor = async () => { await signOut(page).catch(() => {}); };
    const visit = async (p, name) => {
        const resp = await page.goto(catUrl(p)); await idle(page);
        const d = await page.evaluate(READCAT);
        d.status = resp ? resp.status() : null;
        await snap(name, {cat: d});
        return d;
    };
    const item = async (id, name, pub) => {
        const resp = await page.goto(itemUrl(id, pub)); await idle(page);
        const d = await page.evaluate(READITEM);
        d.status = resp ? resp.status() : null;
        await snap(name, {item: d});
        return d;
    };
    const wf = () => page.locator('[role="dialog"]:visible').first();
    const controls = () => page.locator('[data-cy="workflow-controls-right"]');
    const statusLine = async () => flat(await page.locator('[data-cy="workflow-controls-left"]').innerText().catch(() => ''), 150);
    const wfUrl = (sid, key) => app.url(`/index.php/${C.path}/en/dashboard/editorial?workflowSubmissionId=${sid}${key ? `&workflowMenuKey=${key}` : ''}`);
    async function openWf(sub, pub) {
        await page.goto(wfUrl(sub.id, `publication_${pub || sub.pub}_titleAbstract`)); await idle(page);
        await wf().waitFor({timeout: T}).catch(() => {});
        await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15000}).catch(() => {});
        await idle(page); await sleep(800);
    }
    async function fillVersionDetails(scope) {
        for (const [sel, val] of [['select[name="versionStage"]', 'VoR'], ['select[name="versionIsMinor"]', 'false']]) {
            const x = scope.locator(sel);
            if (await x.isVisible().catch(() => false) && !(await x.inputValue().catch(() => ''))) await x.selectOption(val).catch(() => {});
        }
    }
    // publish (post) the publication shown, "Don't Assign To An Issue" on a journal unless keepIssue
    async function publishShown(name, {keepIssue = false} = {}) {
        const out = {};
        const pr = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: 60000}).catch(() => null);
        if (isOJS) {
            const button = controls().getByRole('button', {name: /^(Schedule For Publication|Publish)$/});
            await button.waitFor({state: 'visible', timeout: T}); await sleep(800);
            out.button = flat(await button.innerText(), 60);
            await button.click();
            const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
            const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
            const which = await Promise.race([
                panel.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: 15000}).then(() => 'panel'),
                confirm.waitFor({state: 'visible', timeout: 15000}).then(() => 'confirm'),
            ]).catch(() => null);
            out.opened = which;
            if (which === 'panel') {
                await idle(page); await sleep(600);
                await fillVersionDetails(panel);
                const dont = panel.getByRole('radio', {name: "Don't Assign To An Issue"});
                if (!keepIssue && await dont.isVisible().catch(() => false)) { await panel.locator('input[name="assignment"]:checked').first().waitFor({timeout: 5000}).catch(() => {}); await dont.check(); out.dontAssign = true; }
                out.panel = flat(await panel.innerText().catch(() => ''), 600);
                await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
                await confirm.waitFor({state: 'visible', timeout: T});
            }
            out.confirm = flat(await confirm.innerText().catch(() => ''), 300);
            await confirm.getByRole('button', {name: 'Publish', exact: true}).click();
        } else {
            if (isOPS) {
                const stageAction = page.getByRole('button', {name: 'Post the preprint', exact: true});
                const postControl = controls().getByRole('button', {name: 'Post', exact: true});
                await stageAction.or(postControl).first().waitFor({state: 'visible', timeout: T});
                if (!(await postControl.isVisible().catch(() => false)) && await stageAction.isVisible()) await stageAction.click();
                await postControl.waitFor({state: 'visible', timeout: T});
                await postControl.click();
            } else {
                await controls().getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).click();
            }
            const win = page.getByRole('dialog').filter({hasText: /Are you sure you want to/}).last();
            await win.waitFor({timeout: T}); await idle(page); await sleep(600);
            await fillVersionDetails(win);
            out.confirm = flat(await win.innerText().catch(() => ''), 400);
            await win.getByRole('button', {name: /^(Publish|Post)$/}).last().click();
        }
        const r = await pr;
        out.status = r ? r.status() : null;
        await controls().getByRole('button', {name: /^(Unpublish|Unpost|Unschedule)$/}).first().waitFor({timeout: T}).catch(() => {});
        await idle(page);
        out.statusLine = await statusLine();
        await snap(name, {publish: out});
        return out;
    }
    // the version's entry page ("Publication Settings", "Catalog Entry", "Preprint entry")
    // (the side menu lists every version's pages, the newest last; once one press has shown the page's menu key,
    // a version's page is opened by its key, since a press on the label alone cannot tell the versions apart)
    async function openEntry(sub, pub) {
        if (S.entryKey) {
            await page.goto(wfUrl(sub.id, S.entryKey.replace('{pub}', pub || sub.pub))); await idle(page);
            await wf().waitFor({timeout: T}).catch(() => {});
        } else {
            await openWf(sub, pub);
            const it = wf().getByRole('link', {name: ENTRY, exact: true}).or(wf().getByRole('button', {name: ENTRY, exact: true})).last();
            await it.waitFor({timeout: T});
            await it.click(); await idle(page); await sleep(1200);
            const m = /workflowMenuKey=([^&]+)/.exec(page.url());
            if (m && new RegExp(`_${pub || sub.pub}_`).test(m[1])) { S.entryKey = decodeURIComponent(m[1]).replace(/_\d+_/, '_{pub}_'); save(); }
        }
        await catField().waitFor({timeout: T});
        await idle(page); await sleep(500);
    }
    const catField = () => wf().locator('.pkpFormField, .pkpAutosuggest').filter({has: page.locator('.pkpFormFieldLabel, legend, label, .pkpFormField__heading').filter({hasText: /^\s*Categories/})}).last();
    const chips = async () => (await catField().getByRole('button', {name: /^Remove /}).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.innerText.trim())).catch(() => []));
    const fieldText = async () => flat(await catField().innerText().catch(() => ''), 300);

    // ------------------------------------------------------------------ base: the seeded items, after the seed's jobs
    if (on('base')) await sect('base', async () => {
        const out = {};
        await visitor();
        for (const p of ['science', 'physics', 'oceans', 'rivers']) out[p] = await visit(p, `b-${p}`);
        out.sunPage = await item(S.s.sun.id, 'b-sun-page');
        out.leavePage = await item(S.s.leave.id, 'b-leave-page');
        out.wfPage = await item(S.s.wf.id, 'b-wf-page');
        if (isOJS) out.schedPage = await item(S.s.sched.id, 'b-sched-page');
        out.statuses = sql(app, `select s.submission_id, s.status, s.stage_id, s.current_publication_id, string_agg(p.publication_id||':'||p.status, ',') from submissions s join publications p on p.submission_id=s.submission_id where s.context_id=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${C.path}') group by 1,2,3,4 order by 1`);
        await loc(page, 'category page: an item summary', page.locator('.obj_article_summary, .obj_preprint_summary, .obj_monograph_summary'));
        fact('base', out);
    });

    // ------------------------------------------------------------------ late: published on screen, before / after the jobs
    if (on('late') && !S.lateDone) await sect('late', async () => {
        const out = {};
        await as(C.mg);
        await openWf(S.s.late);
        await snap('l-01-late-wf-before');
        out.publish = await publishShown('l-02-late-published');
        out.pendingAtRead = pendingJobs(S.s.late.id);
        await visitor();
        out.scienceBefore = await visit('science', 'l-03-science-before-jobs');
        out.latePageBefore = await item(S.s.late.id, 'l-04-late-page-before-jobs');
        out.pendingAfterRead = pendingJobs(S.s.late.id);
        await page.reload(); await idle(page);
        out.latePageReload = await page.evaluate(READITEM);
        out.jobs = flat(JSON.stringify(await drainJobs(app)), 300);
        out.scienceAfter = await visit('science', 'l-05-science-after-jobs');
        S.lateDone = true; save();
        fact('late', out);
    });

    // ------------------------------------------------------------------ unpub: "Unpublish" / "Unpost" on screen, read at once
    if (on('unpub') && !S.unpubDone) await sect('unpub', async () => {
        const out = {};
        await visitor();
        out.before = await visit('science', 'u-01-science-before');
        await as(C.mg);
        await openWf(S.s.moon);
        const label = isOPS ? 'Unpost' : 'Unpublish';
        await controls().getByRole('button', {name: label, exact: true}).click();
        const win = page.getByRole('dialog').filter({hasText: /Are you sure you don't want this to be/}).last();
        await win.waitFor({timeout: T});
        out.window = flat(await win.innerText().catch(() => ''), 300);
        const w = page.waitForResponse((r) => /\/unpublish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await win.getByRole('button', {name: label, exact: true}).click();
        const r = await w; out.status = r ? r.status() : null;
        await sleep(1500); await idle(page);
        out.statusLine = await statusLine();
        await snap('u-02-moon-unpublished', {unpub: out});
        out.pendingAtRead = pendingJobs(S.s.moon.id);
        await visitor();
        out.after = await visit('science', 'u-03-science-after-nojobs');
        S.unpubDone = true; save();
        fact('unpub', out);
    });

    // ------------------------------------------------------------------ version: a second version leaves "Oceans", joins "Rivers"
    if (on('version') && !S.versionDone) await sect('version', async () => {
        const out = {};
        const L = S.s.leave;
        await as(C.mg);
        if (!L.pub2) {
            await openWf(L);
            const link = page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first();
            await link.waitFor({state: 'visible', timeout: T}); await sleep(800);
            await link.click();
            const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
            await w.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
            await idle(page); await sleep(800);
            await fillVersionDetails(w);
            await snap('v-01-create-version-window');
            const vr = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
            await w.getByRole('button', {name: 'Confirm', exact: true}).click();
            const vres = await vr;
            out.create = vres ? vres.status() : null;
            try { L.pub2 = (await vres.json()).id; } catch (e) { /* none */ }
            save();
            await w.waitFor({state: 'detached', timeout: T}).catch(() => {});
        }
        out.pub2 = L.pub2;
        if (!L.published2) {
        await openEntry(L, L.pub2);
        out.v2Initial = {chips: await chips(), field: await fieldText()};
        await snap('v-02-v2-entry', {field: out.v2Initial});
        // the way out with a change unsaved: "Remove Oceans", then the side menu's "Title & Abstract", and back
        await catField().getByRole('button', {name: 'Remove Oceans', exact: true}).click(); await sleep(500);
        out.unsavedChips = await chips();
        const before = dialogs.length;
        const ta = wf().getByRole('link', {name: 'Title & Abstract', exact: true}).or(wf().getByRole('button', {name: 'Title & Abstract', exact: true})).last();
        await ta.click(); await idle(page); await sleep(1500);
        out.leave = {dialogs: dialogs.slice(before), confirmDialogs: await page.getByRole('dialog').filter({hasText: /unsaved|discard|Leave this page/i}).count(), url: strip(page.url())};
        await snap('v-03-left-unsaved', {leave: out.leave});
        const en = wf().getByRole('link', {name: ENTRY, exact: true}).or(wf().getByRole('button', {name: ENTRY, exact: true})).last();
        await en.click(); await idle(page); await sleep(1200);
        out.back = {chips: await chips(), field: await fieldText()};
        await snap('v-04-back-on-entry', {field: out.back});
        // now the change, saved: "Remove Oceans", "Rivers" from the picker, the page's "Save"
        const rm = catField().getByRole('button', {name: 'Remove Oceans', exact: true});
        if (await rm.count()) { await rm.click(); await sleep(500); }
        const inp = catField().locator('input:not([type=hidden])').first();
        await inp.click(); await inp.fill(''); await inp.pressSequentially('Riv', {delay: 40}); await sleep(1500);
        out.offered = (await page.locator('[role=listbox]:visible [role=option]').allInnerTexts().catch(() => [])).map((x) => flat(x, 80));
        await page.locator('[role=listbox]:visible [role=option]').filter({hasText: 'Rivers'}).first().click(); await sleep(800);
        out.chosenChips = await chips();
        const form = catField().locator('xpath=ancestor::form[1]');
        if (isOJS) {
            const dont = form.getByRole('radio', {name: "Don't Assign To An Issue"});
            if (await dont.isVisible().catch(() => false)) { await dont.check(); out.dontAssign = true; }
        }
        const sv = page.waitForResponse((r) => /\/api\/v1\/submissions\/\d+\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).last().click();
        const svr = await sv;
        out.save = svr ? {status: svr.status(), override: svr.request().headers()['x-http-method-override'] || null} : 'no save request seen';
        await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
        out.samePage = {chips: await chips(), errors: await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])};
        await snap('v-05-v2-saved', {save: out.save, samePage: out.samePage});
        await openEntry(L, L.pub2);
        out.afterReload = {chips: await chips()};
        await snap('v-06-v2-reloaded', {afterReload: out.afterReload});
        // publish (post) the second version
        await openWf(L, L.pub2);
        out.publish = await publishShown('v-08-v2-published');
        L.published2 = true; save();
        fact('versionEdit', out);
        }
        out.db = sql(app, `select p.publication_id, p.status, coalesce(string_agg(c.path, ','), '') from publications p left join publication_categories pc on pc.publication_id=p.publication_id left join categories c on c.category_id=pc.category_id where p.submission_id=${Number(L.id)} group by 1,2 order by 1`);
        out.current = sql(app, `select current_publication_id from submissions where submission_id=${Number(L.id)}`);
        out.pendingAtRead = pendingJobs(L.id);
        // the visitor, before the jobs
        await visitor();
        out.oceansBefore = await visit('oceans', 'v-09-oceans-before-jobs');
        out.riversBefore = await visit('rivers', 'v-10-rivers-before-jobs');
        out.itemCurrent = await item(L.id, 'v-11-leaver-page');
        out.itemV1 = await item(L.id, 'v-12-leaver-v1-page', L.pub);
        out.itemV2 = await item(L.id, 'v-13-leaver-v2-page', L.pub2);
        out.pendingAfterRead = pendingJobs(L.id);
        out.jobs = flat(JSON.stringify(await drainJobs(app)), 300);
        out.oceansAfter = await visit('oceans', 'v-15-oceans-after-jobs');
        out.riversAfter = await visit('rivers', 'v-16-rivers-after-jobs');
        out.dialogs = dialogs;
        S.versionDone = true; save();
        fact('version', out);
    });

    // ------------------------------------------------------------------ after: read only, repeatable (after the version phase)
    if (on('after') && S.s.leave.published2) await sect('after', async () => {
        const out = {};
        const L = S.s.leave;
        await as(C.mg);
        await openEntry(L, L.pub);
        out.v1Entry = {url: strip(page.url()), chips: await chips(), field: await fieldText(), status: await statusLine()};
        await snap('a-01-v1-entry', {v1: out.v1Entry});
        await openEntry(L, L.pub2);
        out.v2Entry = {url: strip(page.url()), chips: await chips(), field: await fieldText(), status: await statusLine()};
        await snap('a-02-v2-entry', {v2: out.v2Entry});
        out.pending = pendingJobs(L.id);
        await visitor();
        out.oceans = await visit('oceans', 'a-03-oceans');
        // the press on the listed summary's title, from "Oceans"
        const sum = page.locator('.obj_article_summary, .obj_preprint_summary, .obj_monograph_summary').filter({hasText: 'Leaver Study'}).first();
        if (await sum.count()) {
            const a = sum.locator('.title a, h3 a, h2 a').first();
            out.summaryLink = strip(await a.getAttribute('href'));
            await a.click(); await idle(page);
            out.summaryLandsOn = {url: strip(page.url()), ...(await page.evaluate(READITEM))};
            await snap('a-04-from-oceans-summary', {landed: out.summaryLandsOn});
        }
        out.rivers = await visit('rivers', 'a-05-rivers');
        fact('after', out);
    });

    // ------------------------------------------------------------------ oldoff: the EARLIER version unpublished (unposted) on screen
    if (on('oldoff') && S.s.leave.published2 && !S.oldoffDone) await sect('oldoff', async () => {
        const out = {};
        const L = S.s.leave;
        await as(C.mg);
        await openWf(L, L.pub);
        out.v1Controls = flat(await controls().innerText().catch(() => ''), 200);
        out.v1Status = await statusLine();
        await snap('o-01-v1-workflow', {o: out});
        const label = isOPS ? 'Unpost' : 'Unpublish';
        const btn = controls().getByRole('button', {name: label, exact: true});
        out.offered = await btn.isVisible().catch(() => false);
        if (out.offered) {
            await btn.click();
            const win = page.getByRole('dialog').filter({hasText: /Are you sure you don't want this to be/}).last();
            await win.waitFor({timeout: T});
            out.window = flat(await win.innerText().catch(() => ''), 300);
            const w = page.waitForResponse((r) => /\/unpublish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await win.getByRole('button', {name: label, exact: true}).click();
            const r = await w; out.status = r ? r.status() : null;
            await sleep(1500); await idle(page);
            out.v1StatusAfter = await statusLine();
            await snap('o-02-v1-unpublished', {o: out});
            out.db = sql(app, `select p.publication_id, p.status from publications p where p.submission_id=${Number(L.id)} order by 1`).replace(/\n/g, ' ');
            out.current = sql(app, `select current_publication_id from submissions where submission_id=${Number(L.id)}`);
            out.pendingAtRead = pendingJobs(L.id);
            await visitor();
            out.oceansNoJobs = await visit('oceans', 'o-03-oceans-nojobs');
            out.riversNoJobs = await visit('rivers', 'o-04-rivers-nojobs');
            out.item = await item(L.id, 'o-05-leaver-page');
            out.itemV1 = await item(L.id, 'o-06-leaver-v1-page', L.pub);
            out.jobs = flat(JSON.stringify(await drainJobs(app)), 300);
            out.oceansJobs = await visit('oceans', 'o-07-oceans-jobs');
            out.riversJobs = await visit('rivers', 'o-08-rivers-jobs');
        }
        S.oldoffDone = true; save();
        fact('oldoff', out);
    });

    await signOut(page).catch(() => {});
    await close();
});
