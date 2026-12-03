// PR review of pkp/pkp-lib#12226 (ui-library#1072 on main, #1071 on stable-3_5_0): which
// windows follow "Save" in a galley's windows, and what the row menu offers. The PR asks
// for the file only when the saved galley has neither a remote address nor a file, on
// "Create New Galley" (the issue) and now also on a row's "Edit" (new), and hides
// "Change File" on a remote galley. The issue's own path (Add › remote › Save) is the A3
// kit's walk.js; this file walks the "Edit" half and the neighbours.
//
// OJS submission 5 / OPS preprint 1 (PKP's default test dataset), as dbarnes:
//   e1  "Add galley" "Bare e12226", box unticked, "Save": the window after; its "Cancel"
//   e2  "Bare e12226" (no file) › "Edit", label "Bare renamed", "Save": the window after; its
//       "Cancel"; the list's labels (refreshed or not)
//   e3  "Add galley" "Remote e12226", box ticked + address, "Save": the window after; menu
//   e4  "Remote e12226" › "Edit" › "Save" unchanged: the window after
//   e5  "Remote e12226" › "Edit", box unticked, "Save": the window after; its "Cancel"; menu
//   e6  "Add galley" "PDF e12226" with a file; then › "Edit" › "Save": the window after
//   e7  "PDF e12226" › "Edit", label "PDF renamed", "Save": the window after; the list
//
// Reset first:  npm run fleet-prep -- --feature rev12226 --dataset 2 --reset --apps ojs,ops
// Run (main):   PROBE_FEATURE=rev12226 PROBE_AGENT=r PROBE_RUN=pr node bin/probe.js all shared/playwright/checks/sync/ui-library-1072/edit.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 in front of both, feature rev12226-3_5.
// Before:       the same at the branch's ui-library pointer, PROBE_RUN=tip.
const {forEachApp, launch, signIn, screen, record, idle, sql} = require('../../../probe');
const L = require('../../issues/remote-galley-asked-for-file/lib');

const ADDRESS = 'https://example.org/e12226-paper';

forEachApp(async (app) => {
    if (app.name === 'omp') {
        console.log('[e12226] omp: a press has no galleys; skipped');
        return;
    }
    if (!app.dataset) throw new Error('edit.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const ID = app.name === 'ops' ? 1 : 5;
    const run = process.env.PROBE_RUN || 'run';
    const facts = {app: app.name, line: app.line || 'main', run};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[e12226] ${app.name} ${app.line || 'main'} ${run} ${k}: ${L.flat(JSON.stringify(v), 600)}`);
    };
    const stored = (label) =>
        sql(app, `select g.galley_id, g.remote_url, g.submission_file_id from publication_galleys g join publications p on p.publication_id = g.publication_id where p.submission_id = ${ID} and g.label = '${label}'`);
    const formGone = (page) => page.locator('form[id$="GalleyForm"]').first().waitFor({state: 'detached', timeout: 15_000}).catch(() => {});
    // The edit window shares the wizard's title (A1), so the wizard is told by its tabs.
    const after = async (page) => {
        await formGone(page);
        const w = await L.windowAfterSave(page);
        return w && {heading: w.heading, tabs: w.tabs, wizard: w.tabs.some((t) => /Upload/i.test(t))};
    };
    const {page, close} = await launch(app);
    try {
        // "Save" without the page object's close wait: the edit window and the wizard share
        // a title (A1), so a wizard opening at once reads as the window never closing.
        const pressSave = async (win) => {
            const answered = page.waitForResponse((r) => r.url().includes('update-galley') && r.request().method() === 'POST', {timeout: 30_000});
            await win.saveButton().click();
            await answered;
        };
        await signIn(page, 'dbarnes');
        const galleys = await L.openGalleys(page, app, ID);
        fact('0 galleys', await galleys.labels());

        // e1/e2: a galley left without a file, then edited
        let win = await galleys.openCreate();
        await win.type(win.labelBox(), 'Bare e12226');
        await win.save();
        let w = await after(page);
        fact('e1 add bare, after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);
        fact('e1 menu', await galleys.menuOffers('Bare e12226'));
        win = await galleys.openEdit('Bare e12226');
        await win.type(win.labelBox(), 'Bare renamed');
        await pressSave(win);
        w = await after(page);
        record(`e12226-e2-${run}`, await screen(page));
        fact('e2 edit bare (label renamed), after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);
        fact('e2 list after the wizard Cancel', await galleys.labels());
        fact('e2 stored', stored('Bare renamed'));

        // e3/e4/e5: a remote galley, kept remote, then made local
        win = await galleys.openCreate();
        await win.type(win.labelBox(), 'Remote e12226');
        await win.setRemote(true);
        await win.type(win.remoteUrlBox(), ADDRESS);
        await win.save();
        w = await after(page);
        fact('e3 add remote, after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);
        fact('e3 menu', await galleys.menuOffers('Remote e12226'));
        fact('e3 stored', stored('Remote e12226'));
        win = await galleys.openEdit('Remote e12226');
        await pressSave(win);
        w = await after(page);
        fact('e4 edit remote unchanged, after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);
        win = await galleys.openEdit('Remote e12226');
        await win.setRemote(false);
        await pressSave(win);
        w = await after(page);
        record(`e12226-e5-${run}`, await screen(page));
        fact('e5 edit remote made local, after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);
        fact('e5 menu', await galleys.menuOffers('Remote e12226'));
        fact('e5 stored', stored('Remote e12226'));

        // e6: a galley with a file, edited
        await galleys.addGalley({label: 'PDF e12226', component: L.component(app), file: L.PDF, name: L.PDF.name});
        await idle(page);
        fact('e6 menu', await galleys.menuOffers('PDF e12226'));
        win = await galleys.openEdit('PDF e12226');
        await pressSave(win);
        w = await after(page);
        fact('e6 edit file galley, after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);

        // e7: the no-wizard path hands the window's close data on (round 2): a rename of a
        // galley with a file must still refresh the list
        win = await galleys.openEdit('PDF e12226');
        await win.type(win.labelBox(), 'PDF renamed');
        await pressSave(win);
        w = await after(page);
        fact('e7 rename file galley, after Save', w);
        if (w) await galleys.cancelWizard();
        await idle(page);
        fact('e7 list', await galleys.labels());
        fact('9 galleys', await galleys.labels());
    } finally {
        record(`e12226-facts-${run}`, facts);
        await close();
    }
});
