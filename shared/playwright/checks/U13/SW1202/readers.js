// U13 drift sweep SW1202, part "readers" (housekeeping 2026-12-02): what the kept checks K2, H09 and I05 and the
// report walks did not settle for the PDF and HTML reader pages, Rule 1, Rules 10–13, Settings 1–3 and 11.
// Run through the entry script (its header has the line): PART=readers, PROBE_RUN r1 then r2, all apps.
//
// Phases (PHASES=seed,components,save,omp; default all; seed and the reads keep their ids in the state file
// outFile('rd-state'), named the same on both sides, so a phase can be re-run alone on the same run):
//   seed        {OJS OPS} a scratch context C (manager mg, author au): P published with a PDF galley (on OJS in
//               the published issue Vol. 1 No. 1 (2026)); U submitted, in Production on OJS, no galley.
//   components  {OJS OPS} the manager on U's "Galleys": "Add galley", "Probe" typed, "Save": the upload wizard's
//               component list (Rule 10 / Settings 11: does it offer "Image", "HTML Stylesheet", "Multimedia"?),
//               then the wizard's "Cancel".
//   save        {OJS OPS} signed out, P's page, "PDF": the reader; the viewer's own "Save" pressed (the download it
//               gives), and the viewer's "Tools" menu (»): the entries it lists (a sweep read), closed again.
//   omp         {OMP} read-only controls: manager.maya on publicknowledge's Settings › Website › "Plugins": the
//               rows of the reader plugins (Settings bullets 1–3's "A preprint server has no such plugin");
//               a scratch press M with a published book carrying the URL Path "u13rdbook" and a "PDF" format:
//               the book's number address, and its number with a version part (Rule 1's control).
//   opsoff      {OPS} OPS2's "a PDF too when the PDF.JS PDF Viewer plugin is off": on C, a preprint W posted with the
//               URL Path "rdpath" and a "PDF" galley (seeded here once); the manager unticks "PDF.JS PDF Viewer" on
//               Settings › Website › "Plugins" (the "Are you sure…" dialog answered "OK"); signed out, W's "PDF"
//               and, as the control, P's "PDF" (no URL Path) pressed; the plugin ticked again at the end.
// No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile} = require('../../../probe');
const fs = require('fs');

const RUN = process.env.PROBE_RUN || 'r0';
const PHASES = (process.env.PHASES || 'seed,components,save,omp,opsoff').split(',');
const on = (p) => PHASES.includes(p);
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const log = (...a) => console.log('[rd]', ...a);

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const sf = outFile('rd-state');
    const S = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('rd-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, flat(JSON.stringify(v), 2500)); };
    const ctxUrl = (p) => app.url(`/index.php/${S.ctx}${p}`);

    // ------------------------------------------------------------------ seed
    if (on('seed') && !isOMP && !S.ctx) {
        const t = tag('u13sw1202r');
        const users = [{username: `${t}mg`, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}];
        const spec = {context: {name: `U13 SW1202 readers ${t}`, acronym: 'RDS', contactName: 'Rd Contact', contactEmail: `${t}c@mail.test`}};
        if (isOJS) spec.issues = [{volume: 1, number: 1, year: 2026, published: true}];
        const r = await app.api.createContext({tag: t, users, ...spec});
        S.t = t; S.ctx = r.path || t; S.mg = `${t}mg`; S.au = `${t}au`;
        const p = await app.api.createSubmission({tag: `${t}p`, context: S.ctx, submitter: S.au, title: `SW1202 readers P ${t}`, published: true,
            ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {}), galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]});
        S.P = {id: p.submissionId, pub: p.publicationId, galleys: p.galleys};
        const u = await app.api.createSubmission({tag: `${t}u`, context: S.ctx, submitter: S.au, title: `SW1202 readers U ${t}`,
            ...(isOJS ? {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']} : {})});
        S.U = {id: u.submissionId, pub: u.publicationId};
        save();
        fact('seed', S);
    }

    // ------------------------------------------------------------------ components
    if (on('components') && !isOMP) {
        const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
        const {GalleyManager} = require('../../../pages/GalleysPages.js');
        const {UploadWizard} = require('../../../pages/SubmissionFilesPages.js');
        const {page, close} = await launch(app);
        const out = {};
        try {
            await signIn(page, S.mg);
            const frame = new WorkflowPage(page, S.ctx, {appContext: app.appContext, labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
            const gm = new GalleyManager(page, frame);
            await gm.open(S.U.id, S.U.pub);
            await idle(page);
            record('rd-components-01-galleys', await screen(page));
            out.before = await gm.labels().catch((e) => `ERR ${flat(e.message, 200)}`);
            const win = await gm.openCreate();
            await win.type(win.labelBox(), 'Probe');
            await win.save();
            const wizard = new UploadWizard(page, 'Upload a File Ready for Publication');
            await wizard.expectOpen();
            await idle(page);
            const s = await screen(page);
            record('rd-components-02-wizard', s);
            await shot(page, 'rd-components-02-wizard');
            await loc(page, 'the upload wizard component select', wizard.componentSelect());
            out.wizardHeading = flat(s.text.dialog, 400);
            out.components = await wizard.optionTexts(wizard.componentSelect());
            await wizard.cancel({uploaded: false});
            await idle(page);
            out.after = await gm.labels().catch((e) => `ERR ${flat(e.message, 200)}`);
            record('rd-components-03-after-cancel', await screen(page));
        } catch (e) {
            out.error = flat(e.message, 600);
        } finally {
            fact('components', out);
            await close();
        }
    }

    // ------------------------------------------------------------------ save
    if (on('save') && !isOMP) {
        const {page, close} = await launch(app);
        const out = {};
        try {
            await page.goto(ctxUrl(`/${isOPS ? 'preprint' : 'article'}/view/${S.P.id}`));
            await idle(page);
            record('rd-save-01-landing', await screen(page));
            const link = page.locator('a.obj_galley_link').filter({hasText: /^\s*PDF\s*$/});
            await loc(page, 'the landing page PDF galley link', link);
            await link.click();
            await page.waitForLoadState('domcontentloaded');
            await idle(page);
            const frame = page.frameLocator('iframe');
            await frame.locator('#downloadButton').waitFor({timeout: 30_000});
            await page.waitForFunction(() => {
                const f = [...document.querySelectorAll('iframe')][0];
                return !!(f && f.contentWindow && f.contentWindow.PDFViewerApplication && f.contentWindow.PDFViewerApplication.pdfDocument);
            }, null, {timeout: 30_000}).catch(() => {});
            const s = await screen(page);
            record('rd-save-02-reader', s);
            out.reader = {url: rel(page.url()), title: await page.title(), header: flat(s.text.header || s.text.main, 300)};
            // The viewer's "Save" (#downloadButton), pressed alone.
            await loc(page, 'the PDF viewer Save button (in the viewer frame)', frame.locator('#downloadButton'));
            out.saveLabel = flat(await frame.locator('#downloadButton').getAttribute('title').catch(() => null)) || flat(await frame.locator('#downloadButton').innerText().catch(() => null));
            const dl = page.waitForEvent('download', {timeout: 30_000}).catch((e) => ({error: flat(e.message, 200)}));
            await frame.locator('#downloadButton').click();
            const d = await dl;
            out.save = d && d.suggestedFilename ? {file: d.suggestedFilename(), url: rel(d.url()).slice(0, 200), failure: await d.failure()} : d;
            out.afterSave = rel(page.url());
            // The viewer's "Tools" menu (»): its entries, then closed with the same toggle.
            const toggle = frame.locator('#secondaryToolbarToggleButton');
            await toggle.click();
            await page.waitForTimeout(500);
            out.tools = await frame.locator('#secondaryToolbar button:visible, #secondaryToolbar a:visible').evaluateAll((els) => els.map((e) => (e.innerText || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim()).filter(Boolean)).catch((e) => `ERR ${e.message}`);
            await shot(page, 'rd-save-03-tools');
            await toggle.click();
            record('rd-save-04-tools-closed', await screen(page));
        } catch (e) {
            out.error = flat(e.message, 600);
        } finally {
            fact('save', out);
            await close();
        }
    }

    // ------------------------------------------------------------------ omp
    if (on('omp') && isOMP) {
        const out = {};
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'manager.maya');
            await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/website#plugins`));
            await idle(page);
            await page.locator('#plugins-button, [role="tab"]:has-text("Plugins")').first().click().catch(() => {});
            await page.locator('tr[id*="pdfjsviewerplugin"], tr.gridRow').first().waitFor({timeout: 30_000}).catch(() => {});
            await idle(page);
            record('rd-omp-01-plugins', await screen(page));
            out.rows = await page.locator('tr.gridRow').evaluateAll((rows) => rows.map((r) => ({id: r.id.replace(/^.*-row-/, ''), text: (r.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120), checked: r.querySelector('input[type=checkbox]')?.checked ?? null}))
                .filter((r) => /pdf|html|lens|galley|monograph/i.test(r.id + r.text)));
            await signOut(page);
            if (!S.M) {
                const t = tag('u13sw1202r');
                const r = await app.api.createContext({tag: t, users: [{username: `${t}au`, roles: ['author'], givenName: 'Ari', familyName: 'Author'}],
                    context: {name: `U13 SW1202 readers press ${t}`, acronym: 'RDP', contactName: 'Rd Contact', contactEmail: `${t}c@mail.test`}});
                const b = await app.api.createSubmission({tag: `${t}b`, context: r.path || t, submitter: `${t}au`, title: `SW1202 readers book ${t}`, published: true, urlPath: 'u13rdbook',
                    publicationFormats: [{name: 'PDF', file: 'article.pdf'}]});
                S.M = {ctx: r.path || t, id: b.submissionId, pub: b.publicationId};
                save();
            }
            const typed = async (name, p) => {
                const chain = [];
                const h = (resp) => { if (resp.request().isNavigationRequest() && resp.frame() === page.mainFrame()) chain.push(`${resp.status()} ${rel(resp.url())}`); };
                page.on('response', h);
                let err = null;
                await page.goto(app.url(`/index.php/${S.M.ctx}${p}`)).catch((e) => { err = flat(e.message, 200); });
                await idle(page);
                page.off('response', h);
                const s = await screen(page);
                record(`rd-omp-${name}`, s);
                return {typed: p, final: rel(page.url()), chain, err, h1: flat(await page.locator('h1').first().innerText().catch(() => null), 120)};
            };
            out.bookNumber = await typed('02-book-number', `/catalog/book/${S.M.id}`);
            out.bookNumberVersion = await typed('03-book-number-version', `/catalog/book/${S.M.id}/version/${S.M.pub}`);
            out.bookPath = await typed('04-book-path', '/catalog/book/u13rdbook');
            out.formatLinks = await page.locator('a[href*="/catalog/view/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')));
            const fl = out.formatLinks[0];
            if (fl) {
                const numberForm = fl.replace('/catalog/view/u13rdbook/', `/catalog/view/${S.M.id}/`).replace(/^\/index\.php\/[^/]+/, '');
                out.formatByNumber = await typed('05-format-by-book-number', numberForm);
            }
        } catch (e) {
            out.error = flat(e.message, 600);
        } finally {
            fact('omp', out);
            await close();
        }
    }

    // ------------------------------------------------------------------ opsoff
    if (on('opsoff') && isOPS) {
        const out = {};
        const {page, close} = await launch(app);
        const dialogs = [];
        page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200)}); await d.accept().catch(() => {}); });
        const row = (id) => page.locator(`#pluginGridContainer tr.gridRow[id$="-row-${id}"]`);
        const gotoPlugins = async () => {
            await page.goto(ctxUrl('/management/settings/website'));
            await idle(page);
            await page.locator('#plugins-button').first().click();
            await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: 30_000});
            await idle(page);
        };
        const setPdf = async (want) => {
            const box = row('pdfjsviewerplugin').getByRole('checkbox').first();
            const r = {before: await box.isChecked(), want};
            if (r.before === want) return r;
            const w = page.waitForResponse((x) => /settings-plugin-grid\/(enable|disable)/.test(x.url()), {timeout: 30_000}).catch(() => null);
            await box.click({noWaitAfter: true});
            await page.waitForTimeout(700);
            const dlg = page.locator('[role="dialog"]:visible');
            if (await dlg.count()) {
                r.confirm = flat(await dlg.last().innerText().catch(() => null), 200);
                await dlg.last().getByRole('button', {name: /^(OK|Yes)$/}).first().click().catch(() => {});
            }
            const resp = await w;
            r.status = resp ? resp.status() : null;
            await page.waitForTimeout(1200);
            await idle(page);
            r.after = await box.isChecked().catch(() => null);
            r.notices = (await screen(page)).notices;
            return r;
        };
        const press = async (name, landing) => {
            await page.goto(ctxUrl(landing));
            await idle(page);
            record(`rd-opsoff-${name}-landing`, await screen(page));
            const link = page.locator('a.obj_galley_link').filter({hasText: /^\s*PDF\s*$/});
            const href = rel(await link.getAttribute('href'));
            const chain = [];
            const h = (resp) => { if (resp.frame() === page.mainFrame() && resp.request().isNavigationRequest()) chain.push(`${resp.status()} ${rel(resp.url())}`); };
            page.on('response', h);
            const dl = page.waitForEvent('download', {timeout: 15_000}).catch(() => null);
            await link.click();
            const d = await dl;
            await idle(page);
            page.off('response', h);
            const s = await screen(page);
            record(`rd-opsoff-${name}-after`, s);
            return {href, chain, download: d ? d.suggestedFilename() : null, after: rel(page.url()), h1: flat(await page.locator('h1').first().innerText().catch(() => null), 120)};
        };
        try {
            if (!S.W) {
                const w = await app.api.createSubmission({tag: `${S.t}w`, context: S.ctx, submitter: S.au, title: `SW1202 readers W ${S.t}`, published: true, urlPath: 'rdpath',
                    galleys: [{label: 'PDF', file: 'preprint.pdf'}]});
                S.W = {id: w.submissionId, pub: w.publicationId, galleys: w.galleys};
                save();
            }
            out.onW = await press('01-w-on', `/preprint/view/rdpath`);
            await signIn(page, S.mg);
            await gotoPlugins();
            out.off = await setPdf(false);
            record('rd-opsoff-02-plugins-off', await screen(page));
            await signOut(page);
            out.offW = await press('03-w-off', `/preprint/view/rdpath`);
            out.offP = await press('04-p-off', `/preprint/view/${S.P.id}`);
            await signIn(page, S.mg);
            await gotoPlugins();
            out.on = await setPdf(true);
            await signOut(page);
        } catch (e) {
            out.error = flat(e.message, 600);
        } finally {
            out.dialogs = dialogs;
            fact('opsoff', out);
            await close();
        }
    }
    if (isOJS && RUN === 'r1') note(`ccsw1202 readers (${app.name}): the PDF viewer's own "Save" is #downloadButton inside the viewer iframe (page.frameLocator('iframe')); arm page.waitForEvent('download') before the press. Its "Tools" toggle is #secondaryToolbarToggleButton; entries under #secondaryToolbar.`);
});
