// U13 drift sweep SW1202, part "scenarios" (housekeeping 2026-12-02): the scenario bullets the suites do not
// assert and the kept checks' outputs do not settle. Spec: docs/specs/U13-article-landing-page-and-reading.md,
// Canonical scenario 4 ("The Author": "View" on My Submissions opens a workflow with no "Preview"; the typed
// address opens the preview), whose OPS test opens the Author's workflow by its typed address instead.
//
// Phases (PHASES=author; default all), OJS and OPS (OMP has no U13 surface: skipped, logged):
//   author  a scratch context (tag u13sw1202x…) with a manager and an author; "Tidal Draft" submitted (OJS:
//           sendExternalReview, accept, sendToProduction; OPS: a submitted preprint sits in Production). The
//           author signs in, opens My Submissions, searches the number, presses the row's "View": the
//           workflow's header buttons (no "Preview", "Library" present) are read; then the author types the
//           article's address: the preview notice. Control: the manager's workflow of the same submission
//           offers "Preview". The header with a menu entry changed and the window closed is not in scope.
//
// Run through the entry script, twice (r1, r2), from the repo root:
//   bin/app-lock.sh shared ojs,omp,ops -- env PART=scenarios PROBE_RUN=r1 PROBE_FEATURE=U13 PROBE_AGENT=ccsw1202 \
//       node bin/probe.js all shared/playwright/checks/U13/SW1202/sw1202.js
// Outputs (.reports/U13/ccsw1202/): sc-<step>-<run>-<app>.json/.png, sc-facts-<run>-<app>.json. No state file.
// No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PHASES = (process.env.PHASES || 'author').split(',');
const on = (p) => PHASES.includes(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

forEachApp(async (app) => {
    if (app.name === 'omp') {
        console.log('[sc] omp: no U13 surface (a press\'s book page is U69); skipped');
        return;
    }
    const isOJS = app.name === 'ojs';
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record(`sc-facts-${RUN}`, {[k]: v}, {merge: true}); console.log(`[sc ${app.name}] ${k}: ${JSON.stringify(v).slice(0, 1500)}`); };
    const {MySubmissionsPage} = require('../../../pages/MySubmissionsPage.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');

    if (!on('author')) return;
    const t = tag('u13sw1202x');
    const mg = `${t}mg`, au = `${t}au`;
    await app.api.createContext({tag: t, users: [
        {username: mg, givenName: 'Mona', familyName: 'Manager', email: `${mg}@mail.test`, roles: ['manager']},
        {username: au, givenName: 'Ada', familyName: 'Author', email: `${au}@mail.test`, roles: ['author']},
    ]});
    const title = `Tidal Draft ${t}`;
    const sub = await app.api.createSubmission({tag: t, context: t, submitter: au, title,
        ...(isOJS ? {decisions: ['sendExternalReview', 'accept', 'sendToProduction']} : {})});
    const id = sub.submissionId;
    fact('seed', {context: t, submissionId: id, title});

    const {page, close} = await launch(app);
    try {
        const labels = isOJS ? {} : {labels: {publicationGroup: 'Preprint'}};
        // --- the author: My Submissions, the row's "View"
        await signIn(page, au, {contextPath: t});
        const list = new MySubmissionsPage(page, t);
        await list.goto();
        await idle(page);
        record(`sc-01-author-mysubmissions-${RUN}`, await screen(page));
        await list.searchFor(String(id));
        const row = page.getByRole('row').filter({hasText: title});
        await row.first().waitFor({state: 'visible', timeout: 30_000});
        await loc(page, 'My Submissions: the row\'s "View" (author)', row.getByRole('button', {name: 'View', exact: true}));
        const rowText = flat(await row.first().innerText());
        await row.getByRole('button', {name: 'View', exact: true}).click();
        const wf = new WorkflowPage(page, t, labels);
        await wf.expectOpen(id);
        await idle(page);
        await sleep(1500);
        const s2 = await screen(page);
        record(`sc-02-author-workflow-from-view-${RUN}`, s2);
        await shot(page, `sc-02-author-workflow-from-view-${RUN}`);
        const authorHeader = await wf.headerButtonLabels();
        fact('authorView', {rowText, url: page.url().replace(app.baseURL, ''), header: authorHeader,
            preview: await wf.headerButton('Preview').count(), library: await wf.headerButton('Library').count(),
            stage: flat(await wf.stageBubble().innerText().catch(() => null))});
        await loc(page, 'Workflow header (author): "Library"', wf.headerButton('Library'));

        // --- the author types the article's address
        const addr = app.url(`/index.php/${t}/${isOJS ? 'article' : 'preprint'}/view/${id}`);
        const resp = await page.goto(addr);
        await idle(page);
        const s3 = await screen(page);
        record(`sc-03-author-typed-address-${RUN}`, s3);
        await shot(page, `sc-03-author-typed-address-${RUN}`);
        fact('authorTyped', {status: resp && resp.status(), url: page.url().replace(app.baseURL, ''),
            notices: await page.locator('.cmp_notification').allInnerTexts().then((a) => a.map((x) => flat(x))),
            h1: await page.locator('h1').allInnerTexts().then((a) => a.map((x) => flat(x)))});

        // --- control: the manager's workflow offers "Preview"
        await signOut(page);
        await signIn(page, mg, {contextPath: t});
        const mwf = new WorkflowPage(page, t, labels);
        await mwf.gotoEditorial(id);
        await idle(page);
        await sleep(1500);
        record(`sc-04-manager-workflow-${RUN}`, await screen(page));
        fact('managerWorkflow', {header: await mwf.headerButtonLabels(), preview: await mwf.headerButton('Preview').count(),
            stage: flat(await mwf.stageBubble().innerText().catch(() => null))});
        await signOut(page);
    } catch (e) {
        fact('ERR author', flat(e && e.message, 800));
    } finally {
        await close();
    }
});
