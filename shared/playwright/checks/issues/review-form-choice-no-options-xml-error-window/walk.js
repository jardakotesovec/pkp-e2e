// U27 A58 issue walk: on a review made with a review form whose "Drop-down box" or "Radio buttons"
// question was saved with no "Response Options", both XML entries of "Download Review Form" open an
// "Error" window and no file arrives. Issue report:
// docs/issues/U27-A58-review-form-choice-no-options-xml-error-window.md.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), journal or press
// `publicknowledge`. The kit builds nothing: the review forms are made on screen, as the Steps say.
// A preprint server has no review: not walked. Helpers: ./lib.js.
//
// MODE=steps (default), OJS submission 7 / OMP submission 16:
//   1-4  `dbarnes`: Settings › Workflow › "Review" › "Review Forms": "u27hk30a drop-down form" with
//        "u27hk30a drop-down question" (Drop-down box) and "u27hk30a radio form" with "u27hk30a radio
//        question" (Radio buttons), each item saved with nothing under "Response Options" (the notice and
//        the item reopened are recorded); each form's "Active" box, "OK"
//   5    the workflow: Aisla McCrae's [Al Zacharia's] row "Edit" › the drop-down form; Adela Gallego's
//        [Gonzalo Favio's] row "Edit" › the radio form
//   6-7  each reviewer: accept, step 3 (what the question offers), (OJS) "Accept Submission", submit
//   8-9  `dbarnes`: the workflow, "Read Review" on Paul Hudson's [Adela Gallego's] free-form review,
//        "Download Review Form" › "Editor Form Shows All Review Sections (PDF)" (the XML entries need the
//        install's temporary files folder, which the first review PDF makes: A49), the window closed
//   10-12 "Read Review" on each form review: "Download Review Form" › "Editor Form Shows All Review
//        Sections (XML)", "OK" on any "Error" window, "Author-Only Sections Displayed (XML)", "OK"
// MODE=nb, the neighbour alone (fix in and out): the same steps with two options per question
//   ("u27hk30a One", "u27hk30a Two"), and each reviewer chooses "u27hk30a Two"; steps 8-12 read the XML.
// MODE=pdf, on an install where MODE=steps has just run (no reset between): `dbarnes` presses "Read
//   Review" on each form review and picks "Editor Form Shows All Review Sections (PDF)" and "Author-Only
//   Sections Displayed (PDF)", recording the export answer, the "Error" window and each file's text.
// Every step records the state it finds (a window left open, a file that arrived) and never throws on
// the state a fix brings. After the downloads the stored settings and responses are read from the
// database (evidence, not a step).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   bin/app-lock.sh shared ojs,omp -- env PROBE_FEATURE=<feature> PROBE_AGENT=<id> \
//                 node bin/probe.js all shared/playwright/checks/issues/review-form-choice-no-options-xml-error-window/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Fix trial:    PROBE_RUN=fix (steps), PROBE_RUN=nb-in / nb-out with MODE=nb.
// Facts: .reports/<feature>/<id>/a58-facts-<mode>[-<run>]-<app>.json; downloads a58-dl-<label>[-<run>]-<app>.<ext>
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const OPTIONS = MODE === 'nb' ? ['u27hk30a One', 'u27hk30a Two'] : [];
const CHOOSE = MODE === 'nb' ? 'u27hk30a Two' : null;
const Q = {
    drop: {form: 'u27hk30a drop-down form', question: 'u27hk30a drop-down question', type: 'Drop-down box'},
    radio: {form: 'u27hk30a radio form', question: 'u27hk30a radio question', type: 'Radio buttons (you can only choose one)'},
};

forEachApp(async (app) => {
    const c = L.CASES[app.name];
    if (!c) { console.log(`[a58 ${app.name}] no review: not walked`); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE, submission: c.id};
    const {page, close} = await launch(app);
    const log = serverLog(app);
    const snap = async (label) => {
        const s = await screen(page).catch((e) => ({error: L.flat(e.message)}));
        record(label, s); await shot(page, label).catch(() => {});
        return s;
    };
    const step = async (key, fn) => {
        try { o[key] = await fn(); } catch (e) {
            o[key] = {threw: L.flat(e.message, 400)};
            await snap(`a58-${MODE}-${key}-threw`);
        }
        console.log(`[a58 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
        return o[key];
    };
    // after each item's "Save": the notice, then the item reopened ("Response Options"), closed unsaved
    const afterItemSave = (k) => async (item, forms) => {
        const s = await snap(`a58-${MODE}-${k}-item-saved`);
        const r = {notices: s.notices};
        const row = forms.itemRow(item.question).first();
        const ctrls = await forms.rowControls(row).catch(() => null);
        if (ctrls) {
            await forms.control(ctrls, 'Edit').click().catch(() => {});
            await forms.itemForm.waitFor({timeout: L.T}).catch(() => {});
            await idle(page);
            await snap(`a58-${MODE}-${k}-item-reopened`);
            r.responseOptions = L.flat(await forms.itemForm.locator('#elementOptionsListbuilderContainer').innerText().catch(() => ''), 200);
            await page.getByRole('dialog').filter({has: forms.itemForm}).last().getByRole('button', {name: /Close|Cancel/}).first().click().catch(() => {});
            await forms.itemForm.waitFor({state: 'hidden', timeout: 10_000}).catch(() => {});
        }
        o[`${k}ItemSave`] = r;
    };
    const pdfs = L.pdfTextReader(app);
    try {
        if (MODE === 'pdf') {
            await signIn(page, 'dbarnes');
            for (const k of ['drop', 'radio']) {
                for (const e of ['editorPdf', 'authorPdf']) {
                    await step(`${k}-${e}`, async () => {
                        await L.openWorkflow(page, app, c.id);
                        await L.openReviewDetails(page, c[k].name);
                        const r = await L.download(page, app, e, `${MODE}-${k}-${e}`, {log, pdfReader: pdfs.read});
                        await snap(`a58-${MODE}-${k}-${e}`);
                        r.ok = await L.pressErrorOk(page);
                        await L.closeOpenMenu(page);
                        await L.closeReviewDetails(page);
                        return r;
                    });
                }
            }
            return;
        }
        await signIn(page, 'dbarnes');
        for (const k of ['drop', 'radio']) {                                                                                       // 1-4
            await step(`form-${k}`, async () => L.createActiveReviewForm(page, app, {title: Q[k].form,
                items: [{question: Q[k].question, type: Q[k].type, options: OPTIONS}], afterItemSave: afterItemSave(k)}));
        }
        for (const k of ['drop', 'radio']) await step(`given-${k}`, async () => L.giveReviewForm(page, app, c.id, c[k].name, Q[k].form));   // 5
        for (const k of ['drop', 'radio']) {                                                                                       // 6-7
            await step(`review-${k}`, async () => {
                await signIn(page, c[k].username);
                const r = await L.openStep3(page, app, c.id);
                await snap(`a58-${MODE}-${k}-step3`);
                Object.assign(r, await L.answerOne(page, app, {question: Q[k].question, kind: k, choose: CHOOSE, recommendation: 'Accept Submission'}));
                await snap(`a58-${MODE}-${k}-submitted`);
                return r;
            });
        }
        await step('tempFolder', async () => {                                                                                    // 8-9
            await signIn(page, 'dbarnes');
            await L.openWorkflow(page, app, c.id);
            const r = await L.openReviewDetails(page, c.control.name);
            r.download = await L.download(page, app, 'editorPdf', `${MODE}-control-editorPdf`, {log});
            r.ok = await L.pressErrorOk(page);
            await L.closeOpenMenu(page);
            await L.closeReviewDetails(page);
            return r;
        });
        for (const k of ['drop', 'radio']) {                                                                                       // 10-12
            await step(`details-${k}`, async () => {
                await L.openWorkflow(page, app, c.id);
                const r = await L.openReviewDetails(page, c[k].name);
                await snap(`a58-${MODE}-${k}-review-details`);
                const text = await L.reviewDetails(page).innerText().catch(() => '');
                r.answer = L.answerUnder(text, Q[k].question, []);
                return r;
            });
            for (const e of ['editorXml', 'authorXml']) {
                await step(`${k}-${e}`, async () => {
                    const r = await L.download(page, app, e, `${MODE}-${k}-${e}`, {log});
                    await snap(`a58-${MODE}-${k}-${e}`);
                    r.ok = await L.pressErrorOk(page);
                    await L.closeOpenMenu(page);
                    return r;
                });
            }
            await L.closeReviewDetails(page);
        }
        await step('stored', async () => {
            const rows = sql(app, `SELECT fs.setting_value, e.element_type,
                    COALESCE((SELECT string_agg(x.locale || '=' || x.setting_value, ';') FROM review_form_element_settings x
                        WHERE x.review_form_element_id = e.review_form_element_id AND x.setting_name = 'possibleResponses'), '(no possibleResponses)'),
                    COALESCE((SELECT string_agg(r.review_id || ':' || COALESCE(r.response_type, 'null') || '=' || COALESCE(r.response_value, 'null'), ';')
                        FROM review_form_responses r WHERE r.review_form_element_id = e.review_form_element_id), '(no response)')
                FROM review_form_elements e JOIN review_form_settings fs ON fs.review_form_id = e.review_form_id
                    AND fs.setting_name = 'title' AND fs.setting_value LIKE 'u27hk30a%'
                ORDER BY 1`);
            return {rows: String(rows).split('\n').filter(Boolean)};
        });
    } finally {
        await pdfs.close();
        record(`a58-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
