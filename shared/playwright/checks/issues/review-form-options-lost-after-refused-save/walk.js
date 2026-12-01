// U29 A17 issue walk: "Response Options" rows added to a review form item before a "Save" refused for
// an empty "Item" are lost: the next "Save" says "Your changes have been saved." and stores none.
// Issue report: docs/issues/U29-A17-review-form-options-lost-after-refused-save.md.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), journal or press
// `publicknowledge`, signed in as `dbarnes`. The kit builds nothing: the form and its items are made
// on screen, as the Steps say. A preprint server has no review forms: not walked.
//
// MODE=walk (default), the Steps:
//   1-3 `dbarnes`: Settings › Workflow › "Review" › "Review Forms", "Create Review Form" "Peer review ir1201l";
//   4   the row's "Edit" › "Form Items" › "Create New Item";
//   5   Item type "Radio buttons"; 6 "Add Item" "Yes", "Add Item" "No";
//   7   "Save" with the "Item" empty (refused); 8 the Item "Is the method sound? ir1201l", "Save";
//   9   the item's "Edit".
// MODE=nb, the neighbour alone (with a fix in and out), every step recorded, none throwing. On a form
//   "Neighbour ir1201l": (a) a radio item with the Item typed first, "Yes"/"No", one "Save", reopened;
//   (b) a radio item with "Yes"/"No", a refused "Save", then the option "Yes" changed to "Yes, fully",
//   the Item typed, "Save", reopened; (c) a "Single line text box" item, a refused "Save", the Item
//   typed, "Save": saved and listed.
// MODE=edit, an existing question (with a fix in and out): on a form "Edit path ir1201l", a radio item
//   "Yes"/"No" saved in one go; its "Edit": "Add Item" "Maybe", "No" changed to "No, never", the "Item"
//   emptied, "Save" (refused), the Item typed again, "Save", reopened: which options were stored.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-form-options-lost-after-refused-save/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/a17-facts-<mode>[-<run>]-<app>.json.
const {forEachApp, launch, signIn, screen, shot, record, idle, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const FORM = {nb: 'Neighbour ir1201l', edit: 'Edit path ir1201l'}[MODE] || 'Peer review ir1201l';
const QUESTION = 'Is the method sound? ir1201l';

/** What the database holds as the item's options (a read for Evidence, never a step). */
function storedOptions(app, question) {
    try {
        return sql(app, `select s2.locale||'='||s2.setting_value from review_form_element_settings s
            join review_form_element_settings s2 on s2.review_form_element_id = s.review_form_element_id and s2.setting_name = 'possibleResponses'
            where s.setting_name = 'question' and s.setting_value like '%${question.replace(/'/g, "''")}%'`) || '(none)';
    } catch (e) { return `sql failed: ${L.flat(e.message, 200)}`; }
}

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[a17 ops] no review forms: not walked'); return; }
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
            record(`a17-${MODE}-${key}-threw`, await screen(page).catch(() => ({url: page.url()})));
            await shot(page, `a17-${MODE}-${key}-threw`).catch(() => {});
        }
        console.log(`[a17 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 1500));
        return o[key];
    };
    const snap = async (label) => { record(label, await screen(page)); await shot(page, label).catch(() => {}); };
    let forms;
    try {
        await step('form', async () => { await signIn(page, 'dbarnes'); forms = await L.createFormAndOpenItems(page, app, FORM); return {title: FORM}; }); // 1-4
        if (MODE === 'edit') {
            const QE = 'Existing question ir1201l';
            await step('eCreated', async () => {
                await L.openNewItem(forms);
                await forms.fillItem({question: QE, type: L.RADIO});
                await L.addOption(page, forms, 'Yes');
                await L.addOption(page, forms, 'No');
                return {...(await L.saveOpenItem(page, forms)), stored: storedOptions(app, QE)};
            });
            await step('eOpened', async () => L.openItemEdit(page, forms, QE));
            await step('eAdded', async () => { await L.addOption(page, forms, 'Maybe'); return L.itemState(forms); });
            await step('eChanged', async () => L.editOption(page, forms, 'No', 'No, never'));
            await step('eCleared', async () => ({question: await L.clearQuestion(page, forms)}));
            await step('eRefused', async () => { const s = await L.saveOpenItem(page, forms); await snap('a17-edit-refused'); return {...s, after: await L.itemState(forms)}; });
            await step('eSaved', async () => {
                await forms.fillItem({question: QE});
                return {...(await L.saveOpenItem(page, forms)), stored: storedOptions(app, QE)};
            });
            await step('eReopened', async () => { const s = await L.openItemEdit(page, forms, QE); await snap('a17-edit-reopened'); return s; });
        } else if (MODE !== 'nb') {
            await step('typeAndOptions', async () => {                                                          // 4-6
                await L.openNewItem(forms);
                await forms.itemTypeSelect.selectOption({label: L.RADIO});
                await L.addOption(page, forms, 'Yes');
                await L.addOption(page, forms, 'No');
                return L.itemState(forms);
            });
            await step('refused', async () => {                                                                 // 7
                const s = await L.saveOpenItem(page, forms);
                await snap('a17-7-refused');
                return {...s, after: await L.itemState(forms)};
            });
            await step('saved', async () => {                                                                   // 8
                await forms.fillItem({question: QUESTION});
                const s = await L.saveOpenItem(page, forms);
                await snap('a17-8-saved');
                return {...s, stored: storedOptions(app, QUESTION)};
            });
            await step('reopened', async () => { const s = await L.openItemEdit(page, forms, QUESTION); await snap('a17-9-reopened'); return s; }); // 9
        } else {
            const QA = 'nb one save ir1201l';
            const QB = 'nb edited after refusal ir1201l';
            const QC = 'nb text item ir1201l';
            await step('aSaved', async () => {
                await L.openNewItem(forms);
                await forms.fillItem({question: QA, type: L.RADIO});
                await L.addOption(page, forms, 'Yes');
                await L.addOption(page, forms, 'No');
                return {...(await L.saveOpenItem(page, forms)), stored: storedOptions(app, QA)};
            });
            await step('aReopened', async () => { const s = await L.openItemEdit(page, forms, QA); await snap('a17-nb-a-reopened'); await forms.cancelItemWindow(); return s; });
            await step('bRefused', async () => {
                await L.openNewItem(forms);
                await forms.itemTypeSelect.selectOption({label: L.RADIO});
                await L.addOption(page, forms, 'Yes');
                await L.addOption(page, forms, 'No');
                return {...(await L.saveOpenItem(page, forms)), after: await L.itemState(forms)};
            });
            await step('bEdited', async () => { const s = await L.editOption(page, forms, 'Yes', 'Yes, fully'); await snap('a17-nb-b-edited'); return s; });
            await step('bSaved', async () => {
                await forms.fillItem({question: QB});
                return {...(await L.saveOpenItem(page, forms)), stored: storedOptions(app, QB)};
            });
            await step('bReopened', async () => { const s = await L.openItemEdit(page, forms, QB); await snap('a17-nb-b-reopened'); await forms.cancelItemWindow(); return s; });
            await step('cRefused', async () => {
                await L.openNewItem(forms);
                await forms.itemTypeSelect.selectOption({label: L.TEXTLINE});
                return {...(await L.saveOpenItem(page, forms)), after: await L.itemState(forms)};
            });
            await step('cSaved', async () => {
                await forms.fillItem({question: QC});
                const s = await L.saveOpenItem(page, forms);
                return {...s, listed: await forms.itemRow(QC).count()};
            });
        }
    } finally {
        delete o.at;
        record(`a17-facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
