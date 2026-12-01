// U29 A18 issue walk: on Settings › Workflow › "Review" › "Review Forms", the row's first "Edit" after
// the form's window was closed with "Close" opens nothing; the next press opens it.
// Outcome 2026-12-01: not reproduced for a person (MODE=walk opens every press); MODE=footnote shows
// the dead press, which needs the kit's shortened animations: no issue report.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), journal or press
// `publicknowledge`, signed in as `rvaca` (the manager). The kit builds nothing: the form is made on
// screen, as the Steps say. A preprint server has no review forms: not walked.
//
// MODE=walk (default), the Steps, in a browser with the page's own animations, each press as soon as
// the page takes it; MODE=footnote the same with the kit's animations shortened and the press as soon
// as the window is hidden (the suite's pace); MODE=settled the kit's browser, 800 ms after each close:
//   1-3 `rvaca`: "Review Forms", "Create Review Form" "Method check ir1201m";
//   4   the row's "Edit"; 5 the window's "Close"; 6 "Edit"; 7 "Edit" again when 6 opened nothing;
//   8   "Close", "Edit"; control: "Review Forms" visited again, "Edit".
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-form-edit-opens-every-other-time/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/a18-facts-<mode>[-<run>]-<app>.json.
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const FORM = MODE === 'walk' ? 'Method check ir1201m' : `Method check ${MODE} ir1201m`;

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[a18 ops] no review forms: not walked'); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE, dialogs: []};
    const {page, close} = await launch(app);
    page.on('dialog', async (d) => {
        o.dialogs.push({type: d.type(), message: d.message(), at: o.at || null});
        try { await d.accept(); } catch (e) { /* handled elsewhere */ }
    });
    const step = async (key, fn) => {
        o.at = key;
        try { o[key] = await fn(); } catch (e) {
            o[key] = {threw: L.flat(e.message, 400)};
            record(`a18-${MODE}-${key}-threw`, await screen(page).catch(() => ({url: page.url()})));
            await shot(page, `a18-${MODE}-${key}-threw`).catch(() => {});
        }
        console.log(`[a18 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 1500));
        return o[key];
    };
    const snap = async (label) => { record(label, await screen(page)); await shot(page, label).catch(() => {}); };
    // walk: a person's browser (the page's own animations) pressing as soon as the page takes a press.
    // footnote: the kit's browser (animations shortened to 0.01 ms), pressing as soon as the window is
    // hidden, as the suite and the register's probes did. settled: the kit's browser, 800 ms after.
    const motion = MODE === 'walk';
    const settle = MODE === 'settled' ? 800 : 0;
    o.pace = {motion, settleMs: settle};
    let forms;
    const visit = async () => { forms = await L.openReviewForms(page, app); if (motion) o.motionStylesRemoved = await L.restoreMotion(page); };
    try {
        await step('form', async () => {                                                                   // 1-3
            await signIn(page, 'rvaca');
            await visit();
            await L.createForm(page, forms, FORM);
            return {title: FORM, rows: await forms.row(FORM).count()};
        });
        await step('s4edit', async () => { const s = await L.pressRowAction(page, forms, FORM, 'Edit'); await snap(`a18-${MODE}-4-opened`); return s; }); // 4
        await step('s5close', async () => L.closeWindow(page, forms, {settle}));                             // 5
        const s6 = await step('s6edit', async () => { const s = await L.pressRowAction(page, forms, FORM, 'Edit'); await snap(`a18-${MODE}-6-after-close`); return s; }); // 6
        if (s6 && !s6.opened) {
            await step('s7edit', async () => { const s = await L.pressRowAction(page, forms, FORM, 'Edit'); await snap(`a18-${MODE}-7-second-press`); return s; }); // 7
        }
        await step('s8close', async () => L.closeWindow(page, forms, {settle}));                             // 8
        const s8 = await step('s8edit', async () => { const s = await L.pressRowAction(page, forms, FORM, 'Edit'); await snap(`a18-${MODE}-8-after-second-close`); return s; });
        if (s8 && !s8.opened) await step('s8edit2', async () => L.pressRowAction(page, forms, FORM, 'Edit'));
        if (await forms.formWindow().isVisible().catch(() => false)) await step('s8close2', async () => L.closeWindow(page, forms, {settle}));
        await step('control', async () => {                                                                   // control
            await visit();
            const s = await L.pressRowAction(page, forms, FORM, 'Edit');
            await snap(`a18-${MODE}-control-fresh-visit`);
            return s;
        });
    } finally {
        delete o.at;
        record(`a18-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
