// Issue walk for spec U29, register A21: a form saved on a "Review Forms" page opened before another
// manager created a form breaks the page (the row's controls gone until a reload).
//
// Takes the report's Steps through the screens on an install freshly loaded from PKP's default test
// dataset (`publicknowledge`): `rvaca` in one browser, `dbarnes` in a second. OJS and OMP have the
// page; on OPS the script only records that Settings › Workflow has no "Review" tab.
//
// Modes (first argument):
//   (none)      the Steps 1-9.
//   neighbour   the fix's neighbour check, one manager alone: `rvaca` creates both forms on the one
//               page, renames the first and saves (the row is redrawn, its controls show, no whole
//               list redraw, no script error), then "Order" and "Cancel ordering".
//
// Run (the dataset fleet reset first; PKP_E2E_LINE=stable-3_5_0 in front for 3.5):
//   PROBE_FEATURE=<dataset fleet's feature> PROBE_AGENT=<run folder> node bin/probe.js all \
//     shared/playwright/checks/issues/review-form-save-stale-list-loses-controls/walk.js [neighbour]
// Records: a21-steps-facts-<app>.json / a21-neighbour-facts-<app>.json (record()), screens a21-<mode>-<step>.
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.argv[2] || 'steps';
const A = 'Form A u29r1';
const B = 'Form B u29r1';
const A2 = 'Form A u29r1 renamed';

async function steps(app) {
    const label = 'a21-steps';
    const o = {app: app.name, line: app.line, mode: MODE, pageErrors: [], dialogs: []};
    const one = await launch(app);
    const two = await launch(app, {record: false});
    const page = one.page;
    page.on('pageerror', (e) => o.pageErrors.push({at: o.at || null, text: L.flat(e.message, 300)}));
    page.on('dialog', async (d) => { o.dialogs.push({at: o.at || null, type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const snap = async (p, name) => { record(`${label}-${name}`, await screen(p)); await shot(p, `${label}-${name}`).catch(() => {}); };
    try {
        o.at = '1-2';
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        let forms = await L.openReviewForms(page, app);
        o.step2 = {listed: await L.listedTitles(forms), noItems: await forms.noItems.isVisible().catch(() => false)};
        o.at = '3';
        await L.createForm(page, forms, A);
        o.step3 = {listed: await L.listedTitles(forms)};
        await snap(page, '3');
        o.at = '4-5';
        await signIn(two.page, 'dbarnes', {contextPath: app.contextPath});
        const formsB = await L.openReviewForms(two.page, app);
        await L.createForm(two.page, formsB, B);
        o.step5 = {listedInSecondBrowser: await L.listedTitles(formsB)};
        await snap(two.page, '5');
        o.at = '6';
        await L.openEdit(page, forms, A);
        o.step6 = {windowTitle: await forms.titleInput.inputValue()};
        o.at = '7';
        o.step7 = await L.saveTitle(page, forms, A2);
        o.step7.listed = await L.listedTitles(forms);
        o.step7.pageErrors = o.pageErrors.filter((e) => e.at === '7').map((e) => e.text);
        await snap(page, '7');
        o.at = '8';
        o.step8 = await L.pressArrow(page, forms, A2);
        await snap(page, '8');
        o.at = '9';
        await page.reload();
        forms = await L.openReviewForms(page, app);
        o.step9 = {listed: await L.listedTitles(forms), arrow: await L.pressArrow(page, forms, A2)};
        await snap(page, '9');
    } catch (e) {
        o.threw = L.flat(e.message, 600);
        await snap(page, 'threw').catch(() => {});
    } finally {
        delete o.at;
        record(`${label}-facts`, o);
        console.log(`[${label} ${app.name}]`, JSON.stringify(o).slice(0, 1500));
        await two.close();
        await one.close();
    }
}

async function neighbour(app) {
    const label = 'a21-neighbour';
    const o = {app: app.name, line: app.line, mode: MODE, pageErrors: [], dialogs: []};
    const {page, close} = await launch(app);
    page.on('pageerror', (e) => o.pageErrors.push({at: o.at || null, text: L.flat(e.message, 300)}));
    page.on('dialog', async (d) => { o.dialogs.push({at: o.at || null, type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const snap = async (name) => { record(`${label}-${name}`, await screen(page)); await shot(page, `${label}-${name}`).catch(() => {}); };
    try {
        o.at = 'create';
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        const forms = await L.openReviewForms(page, app);
        await L.createForm(page, forms, A);
        await L.createForm(page, forms, B);
        o.created = await L.listedTitles(forms);
        o.at = 'save';
        await L.openEdit(page, forms, A);
        o.save = await L.saveTitle(page, forms, A2);
        o.save.listed = await L.listedTitles(forms);
        o.arrow = await L.pressArrow(page, forms, A2);
        await snap('save');
        o.at = 'order';
        o.order = await L.orderThenCancel(page, forms);
        await snap('order');
    } catch (e) {
        o.threw = L.flat(e.message, 600);
        await snap('threw').catch(() => {});
    } finally {
        delete o.at;
        record(`${label}-facts`, o);
        console.log(`[${label} ${app.name}]`, JSON.stringify(o).slice(0, 1500));
        await idle(page).catch(() => {});
        await close();
    }
}

forEachApp(async (app) => {
    if (app.name === 'ops') {
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'rvaca', {contextPath: app.contextPath});
            await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/workflow`));
            await idle(page);
            const tabs = await page.locator('main').getByRole('tablist').first().getByRole('tab').allInnerTexts();
            record('a21-ops-facts', {tabs: tabs.map((x) => L.flat(x, 60)), reviewTab: await page.getByRole('tab', {name: 'Review', exact: true}).count()});
        } finally { await close(); }
        return;
    }
    if (MODE === 'neighbour') await neighbour(app);
    else await steps(app);
});
