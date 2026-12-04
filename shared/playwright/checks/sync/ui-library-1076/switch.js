// PR review of pkp/pkp-lib#12226 "Part 2" (ui-library#1076 on main, #1075 on stable-3_5_0):
// a galley that has a file and is then switched to "This galley will be available at a
// separate website." no longer shows its file in the galley list: no link on the label, the
// default document icon, no "Generated from text editor" badges, no "More Information"
// (main). As the 3.4 grid (ArticleGalleyGridCellProvider: no file link when urlRemote).
//
// OJS submission 5 / OPS preprint 1 (PKP's default test dataset), as dbarnes:
//   s1  "Add galley" "Switch p2" with a PDF; "Add galley" "Bare p2", wizard cancelled (the
//       file-less control): each row's label link, icon and menu
//   s2  "Switch p2" › "Edit", box ticked, address, "Save": the window after; the row's label
//       link, icon (same as "Bare p2"'s or "Switch p2"'s before), menu; stored row
//   s3  OPS only: "Post"; signed out, the preprint page's "Switch p2" link: where it goes
//   s4  signed in again: "Switch p2" › "Edit", box unticked, "Save": the window after; the
//       row's label link, icon and menu (the file back)
//
// Reset first:  npm run fleet-prep -- --feature rev12226 --dataset 2 --reset --apps ojs,ops
// Run (main):   PROBE_FEATURE=rev12226 PROBE_AGENT=r PROBE_RUN=pr node bin/probe.js ojs shared/playwright/checks/sync/ui-library-1076/switch.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 in front of both, feature rev12226-3_5.
// Before:       the same at the branch's ui-library pointer, PROBE_RUN=tip.
const {forEachApp, launch, signIn, signOut, screen, record, idle, sql} = require('../../../probe');
const L = require('../../issues/remote-galley-asked-for-file/lib');

const ADDRESS = 'https://example.org/p2-paper';

forEachApp(async (app) => {
    if (app.name === 'omp') {
        console.log('[p2] omp: a press has no galleys; skipped');
        return;
    }
    if (!app.dataset) throw new Error('switch.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const ID = app.name === 'ops' ? 1 : 5;
    const run = process.env.PROBE_RUN || 'run';
    const facts = {app: app.name, line: app.line || 'main', run};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[p2] ${app.name} ${app.line || 'main'} ${run} ${k}: ${L.flat(JSON.stringify(v), 600)}`);
    };
    const stored = (label) =>
        sql(app, `select g.galley_id, g.remote_url, g.submission_file_id from publication_galleys g join publications p on p.publication_id = g.publication_id where p.submission_id = ${ID} and g.label = '${label}'`);
    const {page, close} = await launch(app);
    // The row's name cell: its link, its icon's markup (compared, not read) and its text.
    const icon = (galleys, label) => galleys.row(label).locator('td').first().locator('svg').first().innerHTML().catch(() => null);
    const row = async (galleys, label) => ({...(await L.rowLabel(galleys, label)), menu: await galleys.menuOffers(label)});
    try {
        await signIn(page, 'dbarnes');
        let galleys = await L.openGalleys(page, app, ID);
        await galleys.addGalley({label: 'Switch p2', component: L.component(app), file: L.PDF, name: L.PDF.name});
        await idle(page);
        let win = await galleys.openCreate();
        await win.type(win.labelBox(), 'Bare p2');
        await win.save();
        await galleys.cancelWizard();
        await idle(page);
        const iconFile = await icon(galleys, 'Switch p2');
        const iconBare = await icon(galleys, 'Bare p2');
        fact('s1 Switch p2', await row(galleys, 'Switch p2'));
        fact('s1 Bare p2', await row(galleys, 'Bare p2'));
        fact('s1 icons differ (PDF vs none)', iconFile !== iconBare);

        win = await galleys.openEdit('Switch p2');
        await win.setRemote(true);
        await win.type(win.remoteUrlBox(), ADDRESS);
        await win.save();
        const after = await L.windowAfterSave(page, 4000);
        fact('s2 window after Save', after && after.heading);
        await idle(page);
        record(`p2-s2-${run}`, await screen(page));
        const iconNow = await icon(galleys, 'Switch p2');
        fact('s2 Switch p2 (remote, file kept)', await row(galleys, 'Switch p2'));
        fact('s2 icon: as the file-less row / as its PDF before', {asBare: iconNow === iconBare, asPdf: iconNow === iconFile});
        fact('s2 stored', stored('Switch p2'));

        if (app.name === 'ops') {
            fact('s3 post', (await L.post(page)).status);
            await signOut(page);
            await page.goto(app.url(`/index.php/${app.contextPath}/preprint/view/${ID}`));
            await idle(page);
            fact('s3 reader presses "Switch p2"', await L.pressReaderGalley(page, 'Switch p2'));
            await signIn(page, 'dbarnes');
            galleys = await L.openGalleys(page, app, ID);
        }

        win = await galleys.openEdit('Switch p2');
        await win.setRemote(false);
        await win.save();
        const back = await L.windowAfterSave(page, 4000);
        fact('s4 window after Save', back && back.heading);
        await idle(page);
        fact('s4 Switch p2 (local again)', await row(galleys, 'Switch p2'));
        fact('s4 icon as its PDF before', (await icon(galleys, 'Switch p2')) === iconFile);
        fact('s4 stored', stored('Switch p2'));
    } finally {
        record(`p2-facts-${run}`, facts);
        await close();
    }
});
