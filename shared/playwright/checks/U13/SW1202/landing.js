// U13 drift sweep SW1202, part "landing" (2026-12-02): what the kept checks K1, I05 (R035) and I28 ("dates") did not
// reach for docs/specs/U13-article-landing-page-and-reading.md — Actors (the opening paragraph and row 2), the landing
// page's "Abstract" field, Rule 4 ("View submission" for the roles who type the preview's address).
// Run through the entry script (header there), PART=landing, twice (PROBE_RUN r1, r2), all three apps:
//   bin/app-lock.sh shared ojs,omp,ops -- env PART=landing PROBE_RUN=r1 PROBE_FEATURE=U13 PROBE_AGENT=ccsw1202 \
//       node bin/probe.js all shared/playwright/checks/U13/SW1202/sw1202.js
// PHASES=seed,levels,closed,a1window (default all; OMP runs seed and a1window only). State: outFile('land-state') per
// run and app (seed writes, the rest read).
// Scratch contexts per app and run:
//   L  defaults, users mg manager, se sectionEditor assigned to P, su sectionEditor not assigned, as assistant
//      (OJS copyeditor, OPS Editorial Board Member), sm (OJS subscriptionManager), rv (OJS externalReviewer),
//      rd reader, au author (the submitter). P: in Production, never published, a "PDF" galley, an abstract
//      with bold and italic text. Q: published, the same abstract.
//   D  "enabled: false" (the Site Administrator has not enabled it): a published article with a "PDF" galley,
//      URL Path "pdf"; a reader rd.
// Phases:
//   levels  each account types P's address (the preview or "404 Not Found", the notice, "View submission"
//           pressed and where it lands); admin, se, mg: the workflow's "Preview" offered; Q read signed out
//           (the abstract's formatting kept).
//   closed  D signed out: the article's address and the galley's address; D's Reader signed in: the page, then
//           "PDF" pressed.
//   a1window (register A1) F, a context in English and French (Canada) with one published item (OMP: a press and a
//           book): its manager opens the workflow at the French address, presses "Créer une nouvelle version", reads
//           the window's list of versions to copy from, changes "Publication Stage" and leaves with the window's
//           "Cancel" (the dialogs on the way out recorded); nothing is saved.
// No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, outFile} = require('../../../probe');

const T = 30_000;
const PHASES = (process.env.PHASES || 'seed,levels,closed,a1window').split(',');
const on = (p) => PHASES.includes(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const ABSTRACT = '<p>Plain words, <strong>bold words</strong> and <em>italic words</em>.</p>';

const PAGE = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const root = document.querySelector('.obj_article_details, .obj_preprint_details');
    return {
        title: document.title,
        h1: [...document.querySelectorAll('h1')].map((h) => f(h.innerText)),
        notices: [...document.querySelectorAll('.cmp_notification')].map((n) => ({t: f(n.innerText), links: [...n.querySelectorAll('a')].map((a) => ({t: f(a.innerText), h: a.getAttribute('href')}))})),
        dateLine: f(document.querySelector('.item.published > .sub_item:not(.versions)')?.innerText) || null,
        versions: [...document.querySelectorAll('.item.published .versions li')].map((li) => f(li.innerText)),
        label: root ? f([...root.querySelectorAll('.preprint_label, .preprint_label ~ span')].map((s) => s.textContent).join(' ')) || null : null,
        abstractHtml: root?.querySelector('.item.abstract')?.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 400) || null,
        abstractBold: [...(root?.querySelectorAll('.item.abstract strong, .item.abstract b') || [])].map((e) => f(e.innerText)),
        abstractItalic: [...(root?.querySelectorAll('.item.abstract em, .item.abstract i') || [])].map((e) => f(e.innerText)),
        galleys: [...(root?.querySelectorAll('.item.galleys a') || [])].map((a) => ({t: f(a.innerText), h: a.getAttribute('href')})),
        login: !!document.querySelector('form#login, form.cmp_form.login, input[name="username"]'),
        bodyStart: f(document.body.innerText).slice(0, 240),
    };
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const isOMP = app.name === 'omp';
    const view = isOJS ? 'article' : 'preprint';
    const PDF = isOJS ? 'article.pdf' : 'preprint.pdf';
    const statePath = outFile('land-state');
    const S = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('land-facts', {[k]: v}, {merge: true}); console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 2500)}`); };

    if (on('seed') && !S.seededF) {
        const t = S.t || tag('u13sw1202l');
        S.t = t;
        const pf = `${t}f`;
        const rf = await app.api.createContext({tag: pf, context: {name: `U13 SW1202 French ${pf}`, acronym: 'SWF', contactName: 'SW Contact', contactEmail: `${pf}c@mail.test`,
            supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        users: [{username: `${pf}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${pf}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]});
        S.F = {path: rf.path || pf, mg: `${pf}mg`};
        const f = await app.api.createSubmission({tag: `${t}fa`, context: S.F.path, submitter: `${pf}au`, title: `SW1202 French ${t}`, abstract: 'French check.', published: true});
        S.FA = {id: f.submissionId, pub: f.publicationId};
        S.seededF = true;
        save();
        fact('seedF', {F: S.F, FA: S.FA});
    }
    if (on('seed') && !S.seeded && !isOMP) {
        const t = S.t;
        const pl = `${t}l`;
        const u = (k, roles, g, f) => ({username: `${pl}${k}`, roles, givenName: g, familyName: f});
        const lUsers = [u('mg', ['manager'], 'Mia', 'Manager'), u('se', ['sectionEditor'], 'Sam', 'Assigned'), u('su', ['sectionEditor'], 'Sue', 'Unassigned'),
            u('as', [isOJS ? 'copyeditor' : 'editorialBoardMember'], 'Asa', 'Assistant'), u('rd', ['reader'], 'Rae', 'Reader'), u('au', ['author'], 'Ari', 'Author')];
        if (isOJS) lUsers.push(u('sm', ['subscriptionManager'], 'Sid', 'Subscriptions'), u('rv', ['externalReviewer'], 'Rui', 'Reviewer'));
        const rl = await app.api.createContext({tag: pl, context: {name: `U13 SW1202 levels ${pl}`, acronym: 'SWL', contactName: 'SW Contact', contactEmail: `${pl}c@mail.test`}, users: lUsers});
        S.L = {path: rl.path || pl, u: Object.fromEntries(lUsers.map((x) => [x.username.slice(pl.length), x.username]))};
        const prod = isOJS ? {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']} : {};
        const p = await app.api.createSubmission({tag: `${t}p`, context: S.L.path, submitter: S.L.u.au, title: `SW1202 Unpublished ${t}`, abstract: ABSTRACT,
            participants: [{username: S.L.u.se, role: 'sectionEditor'}], galleys: [{label: 'PDF', file: PDF}], ...prod});
        S.P = {id: p.submissionId, pub: p.publicationId};
        const q = await app.api.createSubmission({tag: `${t}q`, context: S.L.path, submitter: S.L.u.au, title: `SW1202 Published ${t}`, abstract: ABSTRACT, published: true, galleys: [{label: 'PDF', file: PDF}]});
        S.Q = {id: q.submissionId, pub: q.publicationId};
        const pd = `${t}d`;
        const rd = await app.api.createContext({tag: pd, context: {name: `U13 SW1202 not enabled ${pd}`, acronym: 'SWD', contactName: 'SW Contact', contactEmail: `${pd}c@mail.test`, enabled: false},
            users: [{username: `${pd}rd`, roles: ['reader'], givenName: 'Rae', familyName: 'Reader'}, {username: `${pd}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}]});
        S.D = {path: rd.path || pd, rd: `${pd}rd`};
        const d = await app.api.createSubmission({tag: `${t}da`, context: S.D.path, submitter: `${pd}au`, title: `Tidal Patterns ${t}`, abstract: 'Closed abstract.', published: true, galleys: [{label: 'PDF', file: PDF, urlPath: 'pdf'}]});
        S.DA = {id: d.submissionId, pub: d.publicationId};
        S.seeded = true;
        save();
        fact('seed', S);
    }
    if (!S.seededF || (!isOMP && !S.seeded)) { console.log('no state; run seed first'); return; }

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', (dl) => { dialogs.push({type: dl.type(), message: flat(dl.message(), 200)}); dl.accept().catch(() => {}); });
    const snap = async (name, extra = {}) => {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 200)}; }
        record(name, {...s, ...extra});
        await shot(page, name).catch(() => {});
        return s;
    };
    const read = async (url, name) => {
        const chain = [];
        const onResp = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); } catch (e) { /* none */ } };
        page.on('response', onResp);
        const resp = await page.goto(app.url(url)).catch((e) => ({err: flat(e.message, 200)}));
        await idle(page).catch(() => {});
        await sleep(300);
        page.off('response', onResp);
        const d = await page.evaluate(PAGE).catch((e) => ({err: flat(e.message, 200)}));
        d.status = resp && typeof resp.status === 'function' ? resp.status() : (resp && resp.err) || null;
        d.finalUrl = page.url().replace(app.baseURL, '');
        d.chain = chain;
        await snap(name, {landing: d});
        return d;
    };
    const as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page); };
    const L = S.L;
    const pAddr = L ? `/index.php/${L.path}/en/${view}/view/${S.P.id}` : null;

    try {
        if (on('levels') && !isOMP) {
            const out = {};
            const levels = [['visitor', null], ['reader', L.u.rd], ['author', L.u.au], ['assigned-se', L.u.se], ['unassigned-se', L.u.su], ['assistant', L.u.as], ['manager', L.u.mg], ['admin', 'admin']];
            if (isOJS) levels.splice(2, 0, ['reviewer', L.u.rv]), levels.push(['subscription-manager', L.u.sm]);
            for (const [lvl, user] of levels) {
                if (user) await as(user, L.path); else await signOut(page).catch(() => {});
                const d = await read(pAddr, `land-l-${lvl}-01-typed`);
                const o = {status: d.status, finalUrl: d.finalUrl, h1: d.h1, notices: d.notices.map((n) => n.t), dateLine: d.dateLine, versions: d.versions, label: d.label};
                const vs = page.locator('.cmp_notification a').filter({hasText: 'View submission'}).first();
                if (await vs.count()) {
                    o.viewSubmissionHref = (await vs.getAttribute('href') || '').replace(app.baseURL, '');
                    await vs.click();
                    await page.waitForLoadState('load').catch(() => {});
                    await idle(page).catch(() => {});
                    await sleep(1500);
                    const sc = await snap(`land-l-${lvl}-02-view-submission`);
                    o.viewSubmissionLanded = page.url().replace(app.baseURL, '');
                    o.viewSubmissionText = flat((sc.text && (sc.text.dialog || sc.text.main)) || '', 220);
                }
                out[lvl] = o;
            }
            // Which workflows offer "Preview" (Actors row 2's first bullet): the Site Administrator beside the K1 levels.
            out.workflowPreview = {};
            for (const [lvl, user] of [['admin', 'admin'], ['assigned-se', L.u.se], ['manager', L.u.mg]]) {
                await as(user, L.path);
                await page.goto(app.url(`/index.php/${L.path}/en/dashboard/editorial?workflowSubmissionId=${S.P.id}`)); await idle(page); await sleep(1500);
                const prev = page.getByRole('button', {name: 'Preview', exact: true});
                out.workflowPreview[lvl] = {preview: await prev.count()};
                await snap(`land-l-${lvl}-03-workflow`, {workflowPreview: out.workflowPreview[lvl]});
                if (lvl === 'admin') await loc(page, 'workflow header: "Preview" (Site Administrator)', prev);
            }
            // The abstract's formatting on a published page, signed out.
            await signOut(page).catch(() => {});
            const q = await read(`/index.php/${L.path}/en/${view}/view/${S.Q.id}`, 'land-l-q-01-published-abstract');
            out.abstract = {html: q.abstractHtml, bold: q.abstractBold, italic: q.abstractItalic};
            await loc(page, 'landing page: the abstract\'s bold text (.item.abstract strong)', page.locator('.item.abstract strong'));
            fact('levels', out);
        }

        if (on('closed') && !isOMP) {
            const out = {};
            const D = S.D;
            await signOut(page).catch(() => {});
            const a = `/index.php/${D.path}/en/${view}/view/${S.DA.id}`;
            const v1 = await read(a, 'land-c-01-visitor-page');
            out.visitorPage = {status: v1.status, finalUrl: v1.finalUrl, chain: v1.chain, h1: v1.h1, login: v1.login};
            const v2 = await read(`${a}/pdf`, 'land-c-02-visitor-galley');
            out.visitorGalley = {status: v2.status, finalUrl: v2.finalUrl, chain: v2.chain, h1: v2.h1, login: v2.login};
            await as(D.rd, D.path);
            const r1 = await read(a, 'land-c-03-reader-page');
            out.readerPage = {status: r1.status, finalUrl: r1.finalUrl, h1: r1.h1, galleys: r1.galleys};
            const pdf = page.locator('.item.galleys a').filter({hasText: /^\s*PDF/}).first();
            if (await pdf.count()) {
                await pdf.click();
                await page.waitForLoadState('load').catch(() => {});
                await idle(page).catch(() => {});
                await sleep(1500);
                await snap('land-c-04-reader-pdf');
                out.readerPdf = {finalUrl: page.url().replace(app.baseURL, ''), title: await page.title(), viewer: await page.locator('iframe[src*="pdf.js"], iframe[src*="viewer.html"]').count(),
                    header: flat(await page.locator('header.header_view').innerText().catch(() => ''), 200)};
            }
            fact('closed', out);
        }
        if (on('a1window')) {
            const out = {};
            await as(S.F.mg, S.F.path);
            const d0 = dialogs.length;
            await page.goto(app.url(`/index.php/${S.F.path}/fr_CA/dashboard/editorial?workflowSubmissionId=${S.FA.id}&workflowMenuKey=publication_${S.FA.pub}_titleAbstract`));
            await idle(page); await sleep(1500);
            const wf = page.locator('[role="dialog"]:visible').first();
            out.menu = flat(await wf.innerText().catch(() => ''), 900);
            await snap('land-a-01-workflow-fr');
            const create = page.getByRole('link', {name: 'Créer une nouvelle version', exact: true}).or(page.getByRole('button', {name: 'Créer une nouvelle version', exact: true}));
            out.createOffered = await create.count();
            if (out.createOffered) {
                await create.first().click();
                const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
                await w.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T}).catch(() => {});
                await idle(page); await sleep(1000);
                out.window = flat(await w.innerText().catch(() => ''), 1500);
                out.copyFrom = await w.locator('input[type="radio"], option').evaluateAll((els) => els.map((e) => (e.tagName === 'OPTION' ? e.textContent : (e.closest('label') || e.parentElement).innerText).replace(/\s+/g, ' ').trim()));
                await snap('land-a-02-create-window-fr');
                await loc(page, 'Create New Version window (French): the stage select', w.locator('select[name="versionStage"]'));
                const opts = await w.locator('select[name="versionStage"] option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
                const cur = await w.locator('select[name="versionStage"]').inputValue().catch(() => '');
                const other = opts.find((v) => v !== cur);
                if (other) await w.locator('select[name="versionStage"]').selectOption(other).catch(() => {});
                out.stageChanged = {from: cur, to: other};
                const cancel = w.getByRole('button', {name: /^(Annuler|Cancel)$/});
                out.cancelOffered = await cancel.count();
                if (out.cancelOffered) await cancel.first().click(); else await w.getByRole('button', {name: /Fermer|Close/}).first().click().catch(() => {});
                await sleep(2500);
                out.windowOpenAfter = await page.locator('select[name="versionStage"]:visible').count();
                out.dialogsOnTheWayOut = dialogs.slice(d0);
                await snap('land-a-03-after-cancel');
                await page.reload(); await idle(page); await sleep(1500);
                out.menuAfterReload = flat(await page.locator('[role="dialog"]:visible').first().innerText().catch(() => ''), 900);
                await snap('land-a-04-after-cancel-reloaded');
            }
            fact('a1window', out);
        }
        fact('dialogs', dialogs);
    } finally {
        await close();
    }
});
