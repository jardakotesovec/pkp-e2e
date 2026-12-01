// U29 A16 issue walk: a "Radio buttons", "Drop-down box" or "Checkboxes" review form question saves with
// no "Response Options"; the reviewer then has nothing to pick, and a required one stops "Submit Review".
// Issue report: docs/issues/U29-A16-review-form-choice-question-no-options-saved.md.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), journal or press
// `publicknowledge`. The kit builds nothing: the review form is made on screen, as the Steps say. A
// preprint server has no review stage: not walked. Helpers: ./lib.js.
//
// MODE=steps (default), OJS submission 12 / OMP submission 17, reviewer Julie Janssen (`jjanssen`):
//   1    `dbarnes`: Settings › Workflow › "Review" › "Review Forms" › "Create Review Form" "ir1201k choice form"
//   2-4  the row's "Edit" › "Form Items" › "Create New Item": "ir1201k radio question" (required, Radio buttons),
//        "ir1201k drop-down question" (Drop-down box), "ir1201k checkboxes question" (Checkboxes), each with
//        nothing under "Response Options", "Save" (the answer, the notice, the window recorded; a refused
//        window is left by "Cancel")
//   5    "ir1201k radio question" reopened: its "Response Options"; the form's "Active" box, "OK"
//   6    the workflow: Julie Janssen's row "Edit" › "Review Form" › the form, "OK"
//   7    `jjanssen`: accept, step 3 (what each question offers)
//   8    (OJS) "Accept Submission"; "Submit Review", "OK"
//   9    the page reloaded: the step it opens on
//   When no item saved (the fix in), steps 5-9 are not taken and the record says so.
// MODE=nb, the neighbour alone (fix in and out): "ir1201k neighbour form" with a required radio
//   "ir1201k nb radio" (options "ir1201k Yes", "ir1201k No") and a "Single line text box" "ir1201k nb
//   line" with no options; the radio reopened, its Item text changed only, saved, reopened (options
//   kept); the form given to Julie Janssen, who chooses "ir1201k Yes" and submits.
// MODE=resubmit, right after MODE=steps with no reset: `jjanssen` presses step 8 once more (the answer to
//   the post, the step's messages sampled for 5 s), for what the refusal shows.
// Every step records the state it finds and never throws on the state a fix brings. Afterwards the
// stored items and the assignment are read from the database (evidence, not a step).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   bin/app-lock.sh shared ojs,omp -- env PROBE_FEATURE=<feature> PROBE_AGENT=<id> \
//                 node bin/probe.js all shared/playwright/checks/issues/review-form-choice-question-no-options-saved/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Fix trial:    PROBE_RUN=fix (steps), PROBE_RUN=nb-in / nb-out with MODE=nb.
// Facts: .reports/<feature>/<id>/a16-facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const P = 'ir1201k';
const STEPS = {
    form: `${P} choice form`,
    items: [
        {question: `${P} radio question`, type: L.TYPE.radio, required: true},
        {question: `${P} drop-down question`, type: L.TYPE.drop},
        {question: `${P} checkboxes question`, type: L.TYPE.check},
    ],
};
const NB = {
    form: `${P} neighbour form`,
    items: [
        {question: `${P} nb radio`, type: L.TYPE.radio, required: true, options: [`${P} Yes`, `${P} No`]},
        {question: `${P} nb line`, type: L.TYPE.line},
    ],
    retitle: `${P} nb radio edited`,
};

forEachApp(async (app) => {
    const c = L.CASES[app.name];
    if (!c) { console.log(`[a16 ${app.name}] no review stage: not walked`); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE, submission: c.id};
    const {page, close} = await launch(app);
    const log = serverLog(app);
    const from = log.mark();
    const snap = async (label) => {
        const s = await screen(page).catch((e) => ({error: L.flat(e.message)}));
        record(`a16-${MODE}-${label}`, s); await shot(page, `a16-${MODE}-${label}`).catch(() => {});
        return s;
    };
    const step = async (key, fn) => {
        try { o[key] = await fn(); } catch (e) {
            o[key] = {threw: L.flat(e.message, 400)};
            await snap(`${key}-threw`);
        }
        console.log(`[a16 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
        return o[key];
    };
    const spec = MODE === 'nb' ? NB : STEPS;
    if (MODE === 'resubmit') {
        // run right after MODE=steps with no reset: step 8 pressed once more, its answer and the step's messages read for 5 s
        try {
            await step('resubmit', async () => {
                await signIn(page, c.reviewer.username, {contextPath: app.contextPath});
                const r = await L.openStep3(page, app, c.id);
                r.recommendation = await L.chooseRecommendation(page, 'Accept Submission');
                Object.assign(r, await L.submitReview(page, app));
                await snap('resubmitted');
                return r;
            });
        } finally {
            o.serverLog = log.since(from, {only: `/${app.contextPath}/`}).map((l) => L.flat(l, 300));
            record(`a16-facts-${MODE}`, o);
            await close();
        }
        return;
    }
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await step('form', async () => {                                                                        // 1
            const r = await L.createForm(page, app, spec.form);
            await snap('form-created');
            return r;
        });
        let forms;
        await step('items', async () => {                                                                       // 2-4
            forms = await L.openFormItems(page, app, spec.form);
            const out = [];
            for (let i = 0; i < spec.items.length; i++) {
                out.push(await L.saveItem(page, forms, spec.items[i]));
                await snap(`item${i + 1}-after-save`);
            }
            return out;
        });
        const savedAny = Array.isArray(o.items) && o.items.some((x) => x.saved);
        if (!savedAny) {
            o.stopped = 'no item saved: the remaining steps have nothing to show';
            return;
        }
        const first = spec.items[0];
        await step('reopened', async () => {                                                                    // 5
            const r = await L.readItemOptions(page, forms, first.question, MODE === 'nb' ? {retitle: NB.retitle} : {});
            await snap('item1-reopened');
            if (MODE === 'nb') {
                r.again = await L.readItemOptions(page, forms, NB.retitle);
                await snap('item1-reopened-after-edit');
            }
            await forms.closeWindow().catch(() => {});
            return r;
        });
        await step('active', async () => L.activateForm(page, app, spec.form));
        await step('given', async () => {                                                                       // 6
            const r = await L.giveReviewForm(page, app, c.id, c.reviewer.name, spec.form);
            await snap('form-given');
            return r;
        });
        await step('step3', async () => {                                                                       // 7
            await signIn(page, c.reviewer.username, {contextPath: app.contextPath});
            const r = await L.openStep3(page, app, c.id, {accept: true});
            r.questions = await L.step3Questions(page, spec.items.map((x, i) => (MODE === 'nb' && i === 0 ? NB.retitle : x.question)));
            await snap('step3');
            return r;
        });
        await step('submit', async () => {                                                                      // 8
            if (MODE === 'nb') {
                await page.locator('#reviewStep3Form .section').filter({hasText: NB.retitle}).last()
                    .getByRole('radio', {name: `${P} Yes`, exact: true}).check();
            }
            const r = {recommendation: await L.chooseRecommendation(page, 'Accept Submission')};
            Object.assign(r, await L.submitReview(page, app));
            await snap('after-submit');
            return r;
        });
        await step('reloaded', async () => {                                                                    // 9
            const r = await L.openStep3(page, app, c.id);
            await snap('reloaded');
            return r;
        });
    } finally {
        await step('stored', async () => {
            const items = sql(app, `SELECT e.element_type || ' req=' || e.required || ' | ' || q.setting_value || ' | ' ||
                    COALESCE((SELECT string_agg(x.locale || '=' || x.setting_value, ';') FROM review_form_element_settings x
                        WHERE x.review_form_element_id = e.review_form_element_id AND x.setting_name = 'possibleResponses'), '(no possibleResponses)')
                FROM review_form_elements e
                JOIN review_form_settings fs ON fs.review_form_id = e.review_form_id AND fs.setting_name = 'title' AND fs.setting_value = '${spec.form}'
                JOIN review_form_element_settings q ON q.review_form_element_id = e.review_form_element_id AND q.setting_name = 'question' AND q.locale = 'en'
                ORDER BY e.seq`);
            const assignment = sql(app, `SELECT ra.review_id || ' form=' || COALESCE(ra.review_form_id::text, 'none') || ' completed=' || COALESCE(ra.date_completed::text, 'no') || ' step=' || ra.step
                FROM review_assignments ra JOIN users u ON u.user_id = ra.reviewer_id
                WHERE ra.submission_id = ${c.id} AND u.username = '${c.reviewer.username}'`);
            return {items: String(items).split('\n').filter(Boolean), assignment: String(assignment).split('\n').filter(Boolean)};
        });
        o.serverLog = log.since(from, {only: `/${app.contextPath}/`}).map((l) => L.flat(l, 300));
        record(`a16-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
