// Issue report docs/issues/U62-A17-command-line-plugin-installer-fatal-error.md (U62 A17): the report's
// Steps to reproduce on PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets").
//   (default)  as `admin`, Settings › Website › "Plugins" (step 1); on the server, in the app's root folder,
//              `php lib/pkp/tools/installPluginVersion.php plugins/metadata/dc11/version.xml` (step 2) and,
//              on OJS and OPS, the same on plugins/generic/crossref/version.xml (step 3); the list
//              reloaded (step 4).
//   neighbour  (the fix's check, runs alone): the same command on "Web Feed Plugin" (its version.xml
//              names <class>WebFeedPlugin</class>) and "Default Theme" (an index.php wrapper), which load
//              today and must load the same with the fix; then on a version.xml, written to the run
//              folder, for a plugin `ir1201b-missing` that has no folder: today a fatal error, with the
//              fix a message and exit status 1.
// The tool runs on the fleet's install (PKP_CONFIG_FILE = the fleet's config; a team install reads
// config.inc.php). It changes no file in the checkout; it rewrites the plugin's `versions` row and runs
// its installation step in the fleet's database, so reset the fleet before each walk.
//
// Run (main):   npm run fleet-prep -- --feature issues-ir1201b --dataset 2 --reset   (before each walk)
//               bin/app-lock.sh shared ojs,omp,ops -- env PROBE_FEATURE=issues-ir1201b PROBE_AGENT=ir1201b \
//                 node bin/probe.js all shared/playwright/checks/issues/command-line-plugin-installer-fatal-error/walk.js [neighbour]
// 3.5:          the same with PKP_E2E_LINE=stable-3_5_0 in front of both, feature issues-ir1201b-3_5, PROBE_RUN=r35.
// Facts: .reports/<feature>/ir1201b/a17-facts[-<run>]-<app>.json; screens a17-*.
// No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, outDir} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';

forEachApp(async (app) => {
    const {record} = require('../../../probe');
    const fact = (k, v) => {
        record('a17-facts', {[k]: v}, {merge: true});
        console.log('[a17]', app.name, app.line || 'main', k, JSON.stringify(v).slice(0, 900));
    };
    fact('mode', MODE);
    const targets = L.TARGETS[MODE][app.name];
    const names = {'metadata/dc11': 'Dublin Core 1.1 metadata', 'generic/crossref': 'Crossref Manager Plugin', 'generic/webFeed': 'Web Feed Plugin', 'themes/default': 'Default Theme'};

    if (MODE === 'neighbour') {
        for (const t of targets) fact(`tool:${t}`, L.runTool(app, t));
        fact('tool:missing', L.runTool(app, L.missingPluginDescriptor(outDir())));
        return;
    }

    const {page, close} = await launch(app);
    try {
        // 1: sign in as admin; Settings › Website › "Plugins".
        await signIn(page, 'admin');
        const w = await L.openWebsitePlugins(page, app.contextPath);
        fact('step1.rows', await Promise.all(targets.map((t) => L.rowByName(w.list, names[t]))));
        await L.snap(page, 'a17-01-plugins');
        // 2 (dc11) and 3 (Crossref, OJS and OPS): the tool, in the app's root folder.
        for (const t of targets) fact(`tool:${t}`, L.runTool(app, t));
        // 4: the list reloaded.
        await w.reload();
        await L.idle(page).catch(() => {});
        fact('step4.rows', await Promise.all(targets.map((t) => L.rowByName(w.list, names[t]))));
        await L.snap(page, 'a17-02-plugins-after');
    } finally {
        await close();
    }
});
