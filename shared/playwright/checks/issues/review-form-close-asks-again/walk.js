// U29 A19 issue walk: a review form's "Title" change, already dropped by going on at "Form Items",
// is asked about again by the window's "Close" ("The data on this form has changed. Do you wish to
// continue without saving?" a second time).
// Issue report: docs/issues/U38-A3-A9-A10-activity-log-close-drops-typed-note.md (joined: the same
// cause, TabHandler.tabsBeforeActivate() leaving a dropped form marked changed); fix trial with its
// ../activity-log-close-drops-typed-note/fix.diff.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), journal or press
// `publicknowledge`, signed in as `rvaca` (the manager). The kit builds nothing: the form is made
// on screen, as the Steps say. A preprint server has no review forms: not walked.
//
// MODE=walk (default), the Steps:
//   1-3 `rvaca`: Settings › Workflow › "Review" › "Review Forms", "Create Review Form" "Method check
//       ir1201n", "Save";
//   4   the row's "Edit": the window on "Review Form";
//   5-6 "Title" changed (not saved), "Form Items", "OK" at the question;
//   7   the window's "Close": every question it asks is counted and answered "OK";
//   8   "Review Forms" again, "Edit": the "Title" the form holds;
//   9-11 the control in that window: "Title" changed, "Form Items", "OK", "Review Form", "Close".
// MODE=nb, the neighbour alone (with a fix in and out), every step recorded, none throwing:
//   A  a fresh "Review Forms", "Edit", "Title" changed, "Close": one question, "OK" closes;
//   B  a fresh "Review Forms", "Edit", "Title" changed, "Form Items", "Cancel" at the question (the
//      window must stay on "Review Form" with the change), "Close": the question again, "OK".
//   The nb walk makes its own form ("Method check ir1201n nb") so it runs on a fresh reset alone.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-form-close-asks-again/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/a19-facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');

const MODE = process.env.MODE || 'walk';
const T = 30_000;
const FORM = MODE === 'nb' ? 'Method check ir1201n nb' : 'Method check ir1201n';
const DRAFT = `${FORM}, draft`;
const QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[a19 ops] no review forms: not walked'); return; }
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    const o = {app: app.name, line: app.line || 'main', mode: MODE, form: FORM};
    const {page, close} = await launch(app);
    const settings = new ReviewSettingsPage(page, app.contextPath);
    const forms = settings.forms;

    // Every browser question, by the step that raised it; "answer" says how the next one is answered.
    let phase = 'start';
    let answer = 'accept';
    const dialogs = [];
    page.on('dialog', async (d) => {
        const how = d.type() === 'beforeunload' ? 'accept' : answer;
        dialogs.push({phase, type: d.type(), message: d.message(), answered: how});
        if (how === 'dismiss') await d.dismiss().catch(() => {}); else await d.accept().catch(() => {});
    });
    const asked = (p) => dialogs.filter((d) => d.phase === p && d.type !== 'beforeunload').map((d) => ({message: d.message, answered: d.answered}));

    const step = async (key, fn) => {
        phase = key;
        try { o[key] = await fn(); } catch (e) {
            o[key] = {threw: flat(e.message, 400)};
            record(`a19-${MODE}-${key}-threw`, await screen(page).catch(() => ({url: page.url()})));
            await shot(page, `a19-${MODE}-${key}-threw`).catch(() => {});
        }
        if (o[key] && typeof o[key] === 'object' && !Array.isArray(o[key])) o[key].asked = asked(key);
        console.log(`[a19 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 1500));
        return o[key];
    };
    const snap = async (label) => { record(label, await screen(page)); await shot(page, label).catch(() => {}); };

    /** The tab the window shows, and the "Title" box's value when "Review Form" is open. */
    const windowState = async () => {
        const open = await forms.formWindow().isVisible().catch(() => false);
        if (!open) return {open};
        const selected = flat(await forms.formWindow().locator('#editReviewFormTabs [role="tab"][aria-selected="true"]').first().innerText().catch(() => null), 60);
        const title = await forms.titleInput.isVisible().catch(() => false) ? await forms.titleInput.inputValue().catch(() => null) : null;
        return {open, selected, title};
    };
    /** "Review Forms" fresh, the row's "Edit": the window on "Review Form". */
    const openEdit = async () => {
        await settings.goto('Review Forms');
        await idle(page);
        const controls = await forms.rowControls(forms.row(FORM).first());
        await forms.control(controls, 'Edit').click();
        await forms.titleInput.waitFor({timeout: T});
        await idle(page);
        return windowState();
    };
    /** Type the new "Title" as a person does (select the text, type); no "Save". */
    const changeTitle = async (text) => {
        await forms.titleInput.click();
        await forms.titleInput.fill(text);
        return {typed: await forms.titleInput.inputValue()};
    };
    /** Press a window tab; whatever is asked is answered as "answer" says. */
    const pressTab = async (name) => {
        await forms.windowTab(name).click();
        await sleep(800);
        await idle(page);
        return windowState();
    };
    /** Press the window's "Close" and report whether the window went. */
    const pressClose = async () => {
        await forms.formWindow().getByRole('button', {name: /^Close/}).first().click();
        const closed = await forms.formWindow().waitFor({state: 'hidden', timeout: 10_000}).then(() => true, () => false);
        await idle(page);
        return {closed, after: await windowState()};
    };

    try {
        await step('signin', async () => { await signIn(page, 'rvaca', {contextPath: app.contextPath}); return {url: page.url()}; }); // 1
        await step('create', async () => {                                                                                             // 2-3
            await settings.goto('Review Forms');
            await idle(page);
            await forms.createForm(FORM);
            return {rows: (await forms.rows().allInnerTexts()).map((t) => flat(t, 120))};
        });
        if (MODE === 'nb') {
            // A: a change left by "Close" straight away.
            await step('nbA-open', openEdit);
            await step('nbA-change', () => changeTitle(DRAFT));
            await step('nbA-close', pressClose);
            await snap('a19-nb-A-closed');
            // B: the question at "Form Items" answered "Cancel", then "Close".
            await step('nbB-open', openEdit);
            await step('nbB-change', () => changeTitle(DRAFT));
            answer = 'dismiss';
            await step('nbB-formItems-cancel', () => pressTab('Form Items'));
            answer = 'accept';
            await snap('a19-nb-B-stayed');
            await step('nbB-close', pressClose);
            await step('nbB-reopened', async () => { const s = await openEdit(); await snap('a19-nb-B-reopened'); return s; });
        } else {
            await step('s4-open', async () => {                                                                                       // 4
                const controls = await forms.rowControls(forms.row(FORM).first());
                await forms.control(controls, 'Edit').click();
                await forms.titleInput.waitFor({timeout: T});
                await idle(page);
                return windowState();
            });
            await step('s5-change', () => changeTitle(DRAFT));                                                                        // 5
            await step('s6-formItems', async () => {                                                                                  // 6
                const s = await pressTab('Form Items');
                await snap('a19-6-form-items');
                return {...s, items: flat(await forms.itemsGrid().innerText().catch(() => null), 200)};
            });
            await step('s7-close', async () => { const s = await pressClose(); await snap('a19-7-closed'); return {...s, rows: (await forms.rows().allInnerTexts()).map((t) => flat(t, 120))}; }); // 7
            await step('s8-reopened', async () => { const s = await openEdit(); await snap('a19-8-reopened'); return s; });         // 8
            await step('c9-change', () => changeTitle(DRAFT));                                                                        // 9
            await step('c9-formItems', () => pressTab('Form Items'));
            await step('c10-reviewForm', async () => { const s = await pressTab('Review Form'); await snap('a19-10-review-form'); return s; }); // 10
            await step('c11-close', async () => { const s = await pressClose(); await snap('a19-11-closed'); return s; });          // 11
        }
    } finally {
        o.dialogs = dialogs;
        o.question = QUESTION;
        record(`a19-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
