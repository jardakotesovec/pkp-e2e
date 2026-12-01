// Issue report docs/issues/U62-A16-upgraded-theme-keeps-old-styles.md (U62 A16): the report's Steps to
// reproduce, walked through the screens on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"). The two theme packages are built by ./lib.js (product `ir1201a`, "ir1201a Theme").
//   (default)  as `admin`, Settings › Website › "Plugins": "Upload A New Plugin" 1.0.0.0, its box ticked,
//              "Appearance" › "Theme" set to it and saved; the home page, About and a published item read
//              in a new browser, signed out; the row's "Upgrade" with 1.0.1.0, "Save"; the pages read again
//              (step 8); then the way round: "Appearance" › "Theme" "Save" with nothing changed, and the
//              pages read once more.
//   neighbour  (the fix's check, runs alone): steps 1-6, then the row's "Upgrade" with 1.0.0.0 again, which
//              is refused; the pages read again: a refused upgrade leaves the compiled styles as they were.
// Every mode ends by choosing "Default Theme" again and deleting the theme through the screens, then removes
// whatever is left (the folder plugins/themes/ir1201a, its cache files, its rows).
//
// Run (main):  npm run fleet-prep -- --feature issues-ir1201a --dataset 1 --reset   (before each walk)
//              bin/app-lock.sh shared ojs -- env PROBE_FEATURE=issues-ir1201a PROBE_AGENT=ir1201a node bin/probe.js ojs shared/playwright/checks/issues/upgraded-theme-keeps-old-styles/walk.js [neighbour]
//              (omp, ops the same)
// 3.5:         the same with PKP_E2E_LINE=stable-3_5_0 in front of both, feature issues-ir1201a-3_5, PROBE_RUN=r35.
// Facts: .reports/<feature>/ir1201a/a16-facts[-<run>]-<app>.json; screens a16-*.
const {forEachApp, launch, signIn, record, outDir, serverLog, sql} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';

forEachApp(async (app) => {
    const fact = (k, v) => {
        record('a16-facts', {[k]: v}, {merge: true});
        console.log('[a16]', app.name, app.line || 'main', k, JSON.stringify(v).slice(0, 700));
    };
    const pkg = L.buildPackages(outDir());
    fact('mode', MODE);
    fact('before', {...L.state(app), gitPlugins: L.gitPlugins(app)});
    // A published item of the dataset, for the reader's third page.
    const item = sql(app, 'SELECT submission_id FROM submissions WHERE status=3 ORDER BY submission_id LIMIT 1');
    const pages = [['home', ''], ['about', '/about']];
    if (item) pages.push(['item', {ojs: `/article/view/${item}`, omp: `/catalog/book/${item}`, ops: `/preprint/view/${item}`}[app.name]]);
    fact('pages', pages);
    const log = serverLog(app);
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    let from;
    try {
        // 1: sign in as admin. 2: Settings › Website, "Plugins".
        await signIn(page, 'admin');
        let w = await L.openWebsitePlugins(page, app.contextPath);
        await L.snap(page, 'a16-01-plugins');
        // 3: "Upload A New Plugin" 1.0.0.0.
        from = log.mark();
        fact('s3.install100', await L.sendPackage(page, w.list, 'upload', pkg.v100));
        // 4: tick its box.
        fact('s4.tick', await L.tickRow(page, w.list));
        await L.snap(page, 'a16-02-installed-ticked');
        // 5: Appearance › Theme, "ir1201a Theme", "Save".
        fact('s5.theme', await L.saveTheme(page, app, L.DISPLAY));
        fact('s5.serverLog', log.since(from));
        fact('s5.state', L.state(app));
        // 6: the reader's pages.
        fact('s6.read', await L.readerRead(launch, app, pages, '06-installed'));
        fact('s6.state', L.state(app));
        // 7: the row's "Upgrade": 1.0.1.0 (steps), 1.0.0.0 again (neighbour, refused).
        w = await L.openWebsitePlugins(page, app.contextPath);
        from = log.mark();
        const nb = MODE === 'neighbour';
        fact(nb ? 'nb7.upgradeSame' : 's7.upgrade101', await L.sendPackage(page, w.list, 'upgrade', nb ? pkg.v100 : pkg.v101));
        fact('s7.serverLog', log.since(from));
        fact('s7.state', L.state(app));
        await L.snap(page, 'a16-07-upgraded');
        await L.sleep(3000);
        // 8: the reader's pages again.
        fact(nb ? 'nb8.read' : 's8.read', await L.readerRead(launch, app, pages, nb ? '08-nb-refused' : '08-upgraded'));
        fact('s8.state', L.state(app));
        if (!nb) {
            // 9: Appearance › Theme "Save" with nothing changed. 10: the reader's pages again.
            from = log.mark();
            fact('s9.saveAgain', await L.saveTheme(page, app, null));
            fact('s9.serverLog', log.since(from));
            fact('s9.state', L.state(app));
            fact('s10.read', await L.readerRead(launch, app, pages, '10-saved'));
            fact('s10.state', L.state(app));
        }
    } catch (e) {
        fact('error', L.flat(e.stack, 1200));
    } finally {
        // Put things back: "Default Theme" chosen, the theme deleted through its row, leftovers removed.
        const c = {};
        try {
            c.defaultTheme = await L.saveTheme(page, app, 'Default Theme');
            const w = await L.openWebsitePlugins(page, app.contextPath);
            if (await w.list.row(L.ROW).count()) {
                await w.list.openDelete(L.ROW);
                c.delete = (await w.list.confirmDelete()).status();
            }
        } catch (x) {
            c.error = L.flat(x.message, 300);
        }
        await close().catch(() => {});
        c.after = L.cleanup(app);
        c.serverLog = log.since(from || log.mark()).slice(0, 20);
        fact('cleanup', c);
    }
});
