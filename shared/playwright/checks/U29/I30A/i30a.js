// U29 claim check, incidentals chunk I30A (housekeeping, the incidentals row of 2026-11-27 for U29):
// a "Drop-down box", "Radio buttons" or "Checkboxes" review form item saved with no "Response Options",
// and the chunk's checklist lines around it: Fields "Review Forms" (the "Create Review Form" and item
// windows, spec lines 100-108), the "Reviewer Recommendations" tab {OJS} (line 110), Rule 14 (Items) and
// Rule 15 (what an item does for the reviewer), register A5, footnotes f and f-a5.
// Successor, for the forms half, of shared/playwright/checks/U27/I27I/i27i.js PART=forms (the XML export
// half stays U27 A58's and is not driven here).
//
// One scratch context per app and run (tag prefix u29i30a), seeded through the test API with a Journal
// (Press) Manager mg, an Editor ed (manager level; OJS and OMP), an author au and external reviewers rN, rQ,
// rF, rP; review mode "Open" (an author reads a confirmed open review). Everything else is made on screen.
// Parts, in this order (PARTS=… narrows; a later part reads the earlier ones' state from
// outFile('state.json'), written and read through the kit's outFile() on both sides):
//   tabs    mg, ed, admin: Settings › Workflow tabs; on OJS/OMP "Review"'s side tabs; on OJS "Reviewer
//           Recommendations" (line 110). OPS: mg, admin read the top tabs (control) and the script stops.
//   fields  mg, form "I30A Scratch": the "Create Review Form" window refused empty, the form window's tabs
//           left with an unsaved title, the item window (defaults, type list, "Add Item" before a type, the
//           three refusals, a type change), choice→choice and choice→text saves (A5), "Order" at 0/1/2 items,
//           Order › Cancel ordering / Done, an item's "Delete", an item window left unsaved.
//   isolate mg, form "I30A Isolate": which rows a save keeps: a row added before a type is chosen; rows
//           kept through a refused save; a radio with two rows switched to Drop-down, Checkboxes, Extended
//           text box (A5), each saved and reopened, then reopened after a reload.
//   forms   mg: "I30A Choice none" (a "Drop-down box", a "Radio buttons", a "Checkboxes" item, no option),
//           "I30A Choice none required" (the same three, each "Reviewers required to complete item"),
//           "I30A Full" (description; six items, one per type, the radio required with a description, the
//           extended box with "Included in message to author" off); every no-option item read before
//           save, after save, reopened, and reopened after a reload; each form previewed and activated.
//   review  one submission in External Review with rN on "Choice none", rQ on "Choice none required", rF
//           on "Full", rP on no form (control): each reviewer's step 3; rN submits blank, rQ tries to,
//           rF submits with the required item blank, then answered.
//   editor  mg: Review Details of rF and rN, "Mark as Complete"; "Decline Submission"'s letter read, then
//           "Cancel" › "Cancel Decision" (nothing recorded).
//   author  au: the round's "Read Review" windows.
//   lang    a second scratch context with English and French under "Forms" (its own manager): the "Create
//           Review Form" and "Create New Item" windows' boxes per language (the other end of "per form
//           language"; Rule 16's reveal is not this chunk's), one form saved to reach the item window.
//   qradio  mg: "I30A Radio check none required" (a required "Radio buttons" and a required "Checkboxes" item,
//           no option, no drop-down) made and activated; a second submission with rP on it; rP's step 3
//           and "Submit Review" (the server's refusal, which a drop-down's browser refusal hides in review).
//
// Run from the repo root, twice (each run seeds afresh), one process per app (they may run at once):
//   PROBE_RUN=r1 PROBE_FEATURE=U29 PROBE_AGENT=ccI30A PROBE_NOTES_FEATURE=U29 \
//     node bin/probe.js ojs shared/playwright/checks/U29/I30A/i30a.js
//   … the same with omp and ops, and again with PROBE_RUN=r2. About 8-12 min per app (run_in_background).
// No other script or file is read. Outputs: .reports/U29/ccI30A/<nnn>-<label>-<run>-<app>.json/.png,
// facts-<run>-<app>.json, state-<run>-<app>.json. No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, outFile} =
    require('../../../probe');
const fs = require('fs');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = process.env.PARTS ? process.env.PARTS.split(',') : ['tabs', 'fields', 'isolate', 'forms', 'review', 'editor', 'author', 'qradio', 'lang'];
const part = (p) => PARTS.includes(p);
const T = 30000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const NAMES = {mg: ['Mira', 'Manager'], ed: ['Edda', 'Editor'], au: ['Ava', 'Author'],
    rN: ['Nora', 'Nooptions'], rQ: ['Quinn', 'Required'], rF: ['Fern', 'Fullform'], rP: ['Pat', 'Plain']};
const full = (k) => NAMES[k].join(' ');
const TYPE = {word: 'Single word text box', line: 'Single line text box', ext: 'Extended text box',
    check: 'Checkboxes (you can choose one or more)', radio: 'Radio buttons (you can only choose one)', drop: 'Drop-down box'};
const NONE_ITEMS = [
    {question: 'I30A drop without options', type: TYPE.drop},
    {question: 'I30A radio without options', type: TYPE.radio},
    {question: 'I30A checks without options', type: TYPE.check},
];
const FORMS = {
    N: {title: 'I30A Choice none', items: NONE_ITEMS},
    R: {title: 'I30A Radio check none required', items: NONE_ITEMS.slice(1).map((i) => ({...i, question: `${i.question} (required alone)`, required: true}))},
    Q: {title: 'I30A Choice none required', items: NONE_ITEMS.map((i) => ({...i, question: `${i.question} (required)`, required: true}))},
    F: {title: 'I30A Full', description: 'I30A form description text.', items: [
        {question: 'I30A radio q', description: 'I30A radio help text.', type: TYPE.radio, required: true, options: ['I30A Yes', 'I30A No']},
        {question: 'I30A word q', type: TYPE.word},
        {question: 'I30A line q', type: TYPE.line},
        {question: 'I30A extended q', type: TYPE.ext, included: false},
        {question: 'I30A check q', type: TYPE.check, options: ['I30A Alpha', 'I30A Beta']},
        {question: 'I30A drop q', type: TYPE.drop, options: ['I30A Low', 'I30A High']},
    ]},
};
const HIDDEN_ANSWER = 'I30A hidden remark for the editor.';

forEachApp(async (app) => {
    const N = app.name;
    const ojs = N === 'ojs';
    const log = (...a) => console.log(`[${RUN} ${N}]`, ...a);
    const facts = {run: RUN, app: N, failed: {}};
    const fact = (k, v) => { facts[k] = v; record('facts', {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 1800)); };
    const sect = async (name, fn) => {
        try { await fn(); } catch (e) { facts.failed[name] = flat(e.message, 600); record('facts', {failed: facts.failed}, {merge: true}); log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 5).join(' | ')); }
    };
    const stateFile = outFile('state.json');
    let S = fs.existsSync(stateFile) && !part('tabs') ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));

    // ------------------------------------------------------------ seed (test API: users only)
    if (!S) {
        const t = tag('u29i30a');
        const U = {};
        for (const k of Object.keys(NAMES)) U[k] = `${t}${k.toLowerCase()}`;
        const keys = N === 'ops' ? ['mg', 'au'] : Object.keys(NAMES);
        const roles = {mg: ['manager'], ed: ['editor'], au: ['author'], rN: ['externalReviewer'], rQ: ['externalReviewer'], rF: ['externalReviewer'], rP: ['externalReviewer']};
        const C = await app.api.createContext({
            tag: t, context: {name: `I30A ${t}`, contactName: 'I30A Contact', contactEmail: `${t}contact@mail.test`},
            users: keys.map((k) => ({username: U[k], roles: roles[k], givenName: NAMES[k][0], familyName: NAMES[k][1]})),
            ...(N === 'ops' ? {} : {review: {defaultReviewMode: 'open'}}),
        });
        S = {tag: t, cp: C.path || t, users: U};
        saveState();
    }
    const cp = S.cp;
    const U = S.users;
    fact('seed', {context: cp, users: U});

    const {page} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 300)}); await d.accept().catch(() => {}); });
    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(flat(m.text(), 300)); });
    const answers = [];
    page.on('response', async (r) => {
        const u = r.url();
        if (!/update-review-form|reviewFormElement|saveStep|\$\$\$call\$\$\$|\/api\//.test(u)) return;
        const req = r.request();
        if (req.method() === 'GET' && r.status() < 400) return;
        const rec = {m: req.method(), s: r.status(), u: u.replace(/^https?:\/\/[^/]+/, '').slice(0, 180)};
        if (/update-review-form-element|saveStep/.test(u) || r.status() >= 400) {
            try { const b = await r.text(); rec.body = flat(b.replace(/<[^>]+>/g, ' '), 400); } catch (e) { rec.body = '(unread)'; }
        }
        answers.push(rec);
    });
    const take = () => answers.splice(0);
    let n = 0;
    const snap = async (name, pg = page) => {
        const label = `${String(++n).padStart(3, '0')}-${name}`;
        let s;
        try { s = await screen(pg); } catch (e) { s = {url: pg.url(), error: flat(e.message, 200)}; }
        record(label, s); await shot(pg, label).catch(() => {});
        return {label: `${label}-${RUN}-${N}`, notices: s.notices, dialog: s.text && s.text.dialog ? flat(s.text.dialog, 2500) : null};
    };
    const as = async (k) => { await signIn(page, k === 'admin' ? 'admin' : U[k], {contextPath: cp}); await idle(page); };
    const {ReviewSettingsPage, typeRichText} = require('../../../pages/ReviewSettingsPages.js');
    const {expect} = require('@playwright/test');
    const settings = new ReviewSettingsPage(page, cp);
    const forms = settings.forms;

    // polls for ms: page notices (and whether inside a dialog), the item window's in-place notification,
    // the visible "This field is required." reasons with the box each sits under
    const watch = async (ms = 4500) => {
        const seen = {notices: new Set(), inPlace: new Set(), errors: new Set()};
        const end = Date.now() + ms;
        while (Date.now() < end) {
            const r = await page.evaluate(() => {
                const vis = (e) => e && e.getClientRects().length > 0;
                const out = {notices: [], inPlace: [], errors: []};
                for (const e of document.querySelectorAll('.pkpNotification')) if (vis(e)) out.notices.push(`${e.closest('[role="dialog"]') ? '[in dialog] ' : ''}${e.innerText.trim()}`);
                for (const e of document.querySelectorAll('[id^="reviewFormElementsNotification"], .pkp_notification, .notifyFormError, .notifyError')) if (vis(e) && e.innerText.trim()) out.inPlace.push(`${e.id || e.className}: ${e.innerText.trim()}`);
                for (const e of document.querySelectorAll('label.error, .error, .pkp_form_error, .pkpFieldError')) {
                    if (!vis(e) || !e.innerText.trim()) continue;
                    const sec = e.closest('.section, fieldset, .pkpFormField');
                    const head = sec ? (sec.querySelector('label, legend, .label') || {}).innerText : '';
                    out.errors.push(`${(head || '').trim().slice(0, 60)} :: ${e.getAttribute('for') || e.id || e.tagName} :: ${e.innerText.trim()}`);
                }
                return out;
            }).catch(() => ({notices: [], inPlace: [], errors: []}));
            r.notices.forEach((x) => seen.notices.add(flat(x, 200)));
            r.inPlace.forEach((x) => seen.inPlace.add(flat(x, 200)));
            r.errors.forEach((x) => seen.errors.add(flat(x, 200)));
            await sleep(300);
        }
        return {notices: [...seen.notices], inPlace: [...seen.inPlace], errors: [...seen.errors]};
    };
    const readGrid = (g) => g.evaluate((root) => {
        const vis = (e) => e.getClientRects().length > 0;
        return {
            title: (root.querySelector('.pkp_controllers_grid_header h4, .header h4, h4') || {}).innerText?.trim(),
            columns: [...root.querySelectorAll('thead th')].filter(vis).map((th) => th.innerText.trim()),
            rows: [...root.querySelectorAll('tbody tr.gridRow')].filter(vis).map((tr) => tr.innerText.trim().replace(/\s+/g, ' ')),
            empty: [...root.querySelectorAll('tbody.empty, tbody .no_items, tr.empty')].filter(vis).map((e) => e.innerText.trim()),
            actions: [...root.querySelectorAll('.actions a, .pkp_linkactions a, a.pkp_linkaction_orderItems')].map((a) => ({text: a.innerText.trim(), visible: vis(a)})),
            finish: [...root.querySelectorAll('.order_finish_controls a, .order_finish_controls button')].filter(vis).map((a) => a.innerText.trim()),
        };
    });
    const lbState = () => forms.itemForm.evaluate((f) => {
        const vis = (e) => e.getClientRects().length > 0;
        const lb = f.querySelector('#elementOptionsListbuilderContainer') || f;
        return {
            title: (lb.querySelector('h4, .header') || {}).innerText?.trim(),
            addLink: [...lb.querySelectorAll('.pkp_linkaction_addItem')].map((a) => ({text: a.innerText.trim(), visible: vis(a), disabled: !!a.disabled || a.classList.contains('ui-state-disabled') || a.getAttribute('aria-disabled')})),
            columns: [...lb.querySelectorAll('thead th')].filter(vis).map((th) => th.innerText.trim()),
            rows: [...lb.querySelectorAll('tbody tr')].filter(vis).map((tr) => ({text: tr.innerText.trim(), inputs: [...tr.querySelectorAll('input:not([type=hidden])')].filter(vis).map((i) => `${i.name}=${JSON.stringify(i.value)}`)})),
        };
    });
    const itemWindowRead = async () => ({
        heading: flat(await forms.itemWindowHeading().innerText().catch(() => null), 80),
        labels: await forms.itemForm.locator('label, legend, h3, h4').evaluateAll((els) => els.filter((l) => l.getClientRects().length).map((l) => l.innerText.trim()).filter(Boolean)),
        boxes: await forms.itemForm.locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => `${e.name}=${e.checked}`)),
        type: await forms.itemTypeSelect.evaluate((s) => ({options: [...s.options].map((o) => `${o.value}:${o.text.trim()}`), selected: s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : null, onchange: s.getAttribute('onchange'), required: s.required})),
        editors: await forms.itemForm.locator('iframe').evaluateAll((els) => els.map((e) => e.id)),
        buttons: await forms.itemWindow().locator('button:visible, a:visible').evaluateAll((els) => els.map((e) => `${e.tagName.toLowerCase()}:${e.innerText.trim()}`).filter((x) => !/:$/.test(x))),
        listbuilder: await lbState(),
    });
    const editorReady = (formSel, prefix) => page.waitForFunction(([f, p]) => {
        const ta = document.querySelector(`${f} textarea[id^="${p}"]`);
        const m = window.tinyMCE || window.tinymce;
        return !!(ta && m && m.get(ta.id) && m.get(ta.id).initialized);
    }, [formSel, prefix], {timeout: T});
    const typeItemDescription = async (text) => {
        await editorReady('form#reviewFormElementForm', 'description');
        await typeRichText(page, page.frameLocator('form#reviewFormElementForm iframe[id^="description"]').first().locator('body'), text);
    };
    const addOption = async (text) => {
        const inputs = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"]');
        const before = await inputs.count();
        await forms.itemAddOptionLink.dispatchEvent('mousedown');
        await expect.poll(() => inputs.count(), {timeout: T}).toBeGreaterThan(before);
        const box = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"][name$="[en]"]').last();
        await box.fill(text); await box.press('Enter'); await idle(page);
        await forms.responseOptionRow(text).first().waitFor({timeout: T});
    };
    const pressItemSave = async () => {
        take(); dialogs.splice(0);
        const saved = page.waitForResponse((r) => r.url().includes('/update-review-form-element') && r.request().method() === 'POST', {timeout: 8000}).catch(() => null);
        await forms.itemSaveButton.click();
        const w = watch(4500);
        const resp = await saved;
        const body = resp ? await resp.json().catch(() => null) : null;
        const seen = await w;
        await idle(page);
        return {posted: !!resp, status: resp && resp.status(), jsonStatus: body ? body.status : null,
            refused: body && body.status === false ? flat(String(body.content || '').replace(/<[^>]+>/g, ' '), 300) : null,
            ...seen, windowOpen: await forms.itemForm.isVisible().catch(() => false), dialogs: dialogs.splice(0)};
    };
    const closeItemWindow = async () => {
        const w = forms.itemWindow();
        const c = w.getByRole('link', {name: 'Cancel', exact: true}).or(w.getByRole('button', {name: /^Close/})).first();
        await c.click().catch(() => {});
        await forms.itemForm.waitFor({state: 'hidden', timeout: 10000}).catch(() => {});
        await sleep(500);
    };
    const openFormWindow = async (title, action = 'Edit') => {
        await settings.goto('Review Forms'); await idle(page);
        const controls = await forms.rowControls(forms.row(title).first());
        await forms.control(controls, action).click();
        await forms.windowHeading().waitFor({timeout: T});
        await idle(page);
    };
    const openItemEdit = async (question) => {
        const r = forms.itemRow(question).first();
        const ctrls = await forms.rowControls(r);
        const actions = (await ctrls.getByRole('link').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
        await forms.control(ctrls, 'Edit').click();
        await forms.itemForm.waitFor({timeout: T});
        await forms.awaitItemWindowReady();
        await forms.itemForm.locator('#elementOptionsListbuilderContainer table, #elementOptionsListbuilderContainer .pkp_controllers_grid').first().waitFor({timeout: T}).catch(() => {});
        await idle(page); await sleep(400);
        return actions;
    };
    const activate = async (title) => {
        await settings.goto('Review Forms'); await idle(page);
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(/activate this review form/i, 'OK');
        await idle(page);
        return forms.activeBox(forms.row(title).first()).isChecked();
    };
    // a choice item's or a text item's whole on-screen life
    const makeItem = async (fk, item, i) => {
        const out = {question: item.question, type: item.type, options: item.options || []};
        await forms.openCreateItem();
        await forms.fillItem({question: item.question, required: !!item.required, included: item.included !== false, type: item.type});
        if (item.description) await typeItemDescription(item.description);
        for (const o of item.options || []) await addOption(o);
        if (!(item.options || []).length) { out.before = (await snap(`${fk}-item${i}-before-save`)).label; out.lbBefore = await lbState(); }
        out.save = await pressItemSave();
        out.afterSave = (await snap(`${fk}-item${i}-saved`)).label;
        out.listAfter = await readGrid(forms.itemsGrid()).catch((e) => flat(e.message, 100));
        if (!(item.options || []).length && /choose|Radio|Drop/.test(item.type)) {
            out.reopenActions = await openItemEdit(item.question);
            out.reopened = {snap: (await snap(`${fk}-item${i}-reopened`)).label, window: await itemWindowRead()};
            await closeItemWindow();
        }
        return out;
    };

    try {
        // ============================================================ tabs (line 110; OPS control)
        if (part('tabs')) await sect('tabs', async () => {
            const levels = N === 'ops' ? ['mg', 'admin'] : ['mg', 'ed', 'admin'];
            const out = {};
            for (const lv of levels) {
                await as(lv);
                await settings.goto(); await idle(page);
                const o = {top: (await settings.topTabs.allInnerTexts()).map((x) => x.trim())};
                o.landing = (await snap(`tabs-${lv}-landing`)).label;
                if (N !== 'ops') {
                    await settings.openReviewTab();
                    o.side = await settings.sideTabNames();
                    o.review = (await snap(`tabs-${lv}-review`)).label;
                    if (ojs) {
                        await settings.openSideTab('Reviewer Recommendations'); await idle(page);
                        const root = settings.recommendations.root;
                        o.recs = await root.evaluate((r) => ({
                            headings: [...r.querySelectorAll('h1, h2, h3, h4, caption, [class*="title"]')].map((h) => h.innerText.trim()).filter(Boolean).slice(0, 6),
                            columns: [...r.querySelectorAll('thead th')].map((th) => th.innerText.trim()),
                            buttons: [...r.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label')).filter(Boolean).slice(0, 30),
                            rows: r.querySelectorAll('tbody tr').length,
                        })).catch((e) => flat(e.message, 200));
                        o.recsTable = await page.getByRole('table', {name: 'Reviewer Recommendations'}).count();
                        o.recsSnap = (await snap(`tabs-${lv}-recommendations`)).label;
                        if (lv === 'mg') await loc(page, 'Reviewer Recommendations table', page.getByRole('table', {name: 'Reviewer Recommendations'}));
                    }
                }
                out[lv] = o;
                await signOut(page).catch(() => {});
            }
            fact('tabs', out);
        });
        if (N === 'ops') { fact('end', {consoleErrors}); return; }

        // ============================================================ fields (Fields lines 101-108, Rule 14, A5)
        if (part('fields')) await sect('fields', async () => {
            const F = {};
            await as('mg');
            const title = 'I30A Scratch';
            await settings.goto('Review Forms'); await idle(page);
            F.listEmpty = {grid: await readGrid(forms.grid), snap: (await snap('fields-list-empty')).label};
            // "Create Review Form": refused empty, then saved with a description
            await forms.openCreateForm();
            await idle(page);
            F.createWindow = {heading: flat(await forms.windowHeading().innerText().catch(() => null), 80),
                labels: await forms.formFields.locator('label').evaluateAll((els) => els.filter((l) => l.getClientRects().length).map((l) => l.innerText.trim()).filter(Boolean)),
                titleBoxes: await forms.formFields.locator('input[name^="title["]').evaluateAll((els) => els.map((e) => `${e.name}:${e.getClientRects().length > 0}`)),
                editors: await forms.formFields.locator('iframe').evaluateAll((els) => els.map((e) => e.id)),
                snap: (await snap('fields-create-form-window')).label};
            await forms.pressFormSave();
            F.createEmpty = {...(await watch(3000)), windowOpen: await forms.formFields.isVisible(), snap: (await snap('fields-create-form-empty-refused')).label};
            await forms.saveOpenForm(title);
            F.created = {notices: (await snap('fields-form-created')).notices, grid: await readGrid(forms.grid)};
            // the form window: "Review Form" tab, title box; leave its tabs with an unsaved title
            await openFormWindow(title);
            F.formWindow = {heading: flat(await forms.windowHeading().innerText(), 80),
                tabs: await forms.formWindow().locator('#editReviewFormTabs [role=tab]').evaluateAll((els) => els.map((e) => `${e.innerText.trim()}|sel=${e.getAttribute('aria-selected')}|dis=${e.getAttribute('aria-disabled')}`)),
                titleBoxes: await forms.formFields.locator('input[name^="title["]').evaluateAll((els) => els.map((e) => `${e.name}=${e.value}`)),
                snap: (await snap('fields-form-window')).label};
            await forms.titleInput.fill(`${title} unsaved`);
            await forms.titleInput.blur();
            dialogs.splice(0);
            await forms.openWindowTab('Form Items');
            F.itemsEmpty = {grid: await readGrid(forms.itemsGrid()), dialogs: dialogs.splice(0), snap: (await snap('fields-items-empty')).label};
            await forms.openWindowTab('Review Form');
            F.backOnForm = {title: await forms.titleInput.inputValue().catch(() => null), dialogs: dialogs.splice(0)};
            await forms.closeWindow().catch(async () => { await sleep(1000); });
            await sleep(2500);
            F.closedUnsaved = {dialogs: dialogs.splice(0), windowOpen: await forms.formWindow().isVisible().catch(() => false), grid: await readGrid(forms.grid).catch(() => null), snap: (await snap('fields-form-closed-unsaved')).label};
            if (F.closedUnsaved.windowOpen) await forms.closeWindow().catch(() => {});
            await openFormWindow(title);
            F.reopenedTitle = await forms.titleInput.inputValue().catch(() => null);
            await forms.openWindowTab('Form Items');

            // the item window as it opens
            await forms.openCreateItem();
            await forms.awaitItemWindowReady();
            await forms.itemForm.locator('#elementOptionsListbuilderContainer table').first().waitFor({timeout: T}).catch(() => {});
            await idle(page);
            F.itemNew = {...(await itemWindowRead()), snap: (await snap('fields-item-new')).label};
            await loc(page, 'Item window: "Item type" list', forms.itemTypeSelect);
            await loc(page, 'Item window: "Response Options" "Add Item"', forms.itemAddOptionLink);
            // a: nothing filled, Save
            F.saveBlank = {...(await pressItemSave()), snap: (await snap('fields-item-save-blank')).label};
            // b: "Add Item" with no type chosen, twice
            const inputs = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"]');
            await forms.itemAddOptionLink.dispatchEvent('mousedown');
            await expect.poll(() => inputs.count(), {timeout: T}).toBeGreaterThan(0);
            F.addNoType1 = await lbState();
            const box1 = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"][name$="[en]"]').last();
            await box1.fill('I30A pre one');
            await forms.itemAddOptionLink.dispatchEvent('mousedown');
            await sleep(1500); await idle(page);
            F.addNoType2 = {...(await lbState()), snap: (await snap('fields-item-add-twice')).label};
            const box2 = forms.itemForm.locator('input[name^="newRowId[possibleResponse]"][name$="[en]"]').last();
            if (await box2.count()) { await box2.fill('I30A pre two'); await box2.press('Enter'); await idle(page); }
            await sleep(800);
            F.addNoType3 = await lbState();
            // c: a type chosen, "Item" empty
            await forms.itemTypeSelect.selectOption({label: TYPE.radio});
            F.saveNoQuestion = {...(await pressItemSave()), snap: (await snap('fields-item-save-no-question')).label};
            // d: "Item" typed, type back to "Choose item type"
            await typeRichText(page, forms.itemQuestionBody, 'I30A scratch radio');
            await forms.itemTypeSelect.selectOption({index: 0});
            F.saveNoType = {...(await pressItemSave()), selected: await forms.itemTypeSelect.evaluate((s) => s.options[s.selectedIndex].text.trim()), snap: (await snap('fields-item-save-no-type')).label};
            // e: type changes, the rows meanwhile
            dialogs.splice(0);
            await forms.itemTypeSelect.selectOption({label: TYPE.ext}); await sleep(800);
            F.switchToText = {...(await lbState()), dialogs: dialogs.splice(0), snap: (await snap('fields-item-switched-to-text')).label};
            await forms.itemTypeSelect.selectOption({label: TYPE.radio}); await sleep(800);
            F.switchBack = {...(await lbState()), dialogs: dialogs.splice(0)};
            F.saveRadio = {...(await pressItemSave()), snap: (await snap('fields-item-radio-saved')).label, grid: await readGrid(forms.itemsGrid()).catch(() => null)};
            // f: choice → choice keeps the rows; choice → text drops them (A5)
            F.editActions = await openItemEdit('I30A scratch radio');
            F.reopenRadio = {...(await itemWindowRead()), snap: (await snap('fields-item-radio-reopened')).label};
            await forms.itemTypeSelect.selectOption({label: TYPE.drop}); await sleep(600);
            F.saveDrop = await pressItemSave();
            await openItemEdit('I30A scratch radio');
            F.reopenDrop = {type: (await itemWindowRead()).type.selected, lb: await lbState(), snap: (await snap('fields-item-drop-reopened')).label};
            dialogs.splice(0);
            await forms.itemTypeSelect.selectOption({label: TYPE.line}); await sleep(600);
            F.dropToLine = {lb: await lbState(), dialogs: dialogs.splice(0)};
            F.saveLine = {...(await pressItemSave()), snap: (await snap('fields-item-line-saved')).label};
            await openItemEdit('I30A scratch radio');
            F.reopenLine = {type: (await itemWindowRead()).type.selected, lb: await lbState(), snap: (await snap('fields-item-line-reopened')).label};
            await forms.itemTypeSelect.selectOption({label: TYPE.radio}); await sleep(800);
            F.lineBackToRadio = {lb: await lbState(), snap: (await snap('fields-item-line-back-to-radio')).label};
            await closeItemWindow();
            F.stored = sql(app, `select e.element_type||':'||coalesce((select string_agg(locale||'='||setting_value, ';') from review_form_element_settings x where x.review_form_element_id=e.review_form_element_id and x.setting_name='possibleResponses'),'(no possibleResponses row)') from review_forms f join review_form_elements e on e.review_form_id=f.review_form_id join review_form_settings s on s.review_form_id=f.review_form_id and s.setting_name='title' where s.setting_value='${title}' and f.assoc_id=(select ${ojs ? 'journal_id from journals' : 'press_id from presses'} where path='${cp}')`);
            // g: "Order" at one item, then two; the second lands at the bottom
            F.oneItem = {grid: await readGrid(forms.itemsGrid()), snap: (await snap('fields-items-one')).label};
            await forms.openCreateItem();
            await forms.saveItem({question: 'I30A scratch word', type: TYPE.word}).catch((e) => { F.wordSave = flat(e.message, 200); });
            F.twoItems = {grid: await readGrid(forms.itemsGrid()), snap: (await snap('fields-items-two')).label};
            // h: Order › drag › Cancel ordering; Order › drag › Done
            const g = forms.itemsGrid();
            const drag = async () => {
                const rows = g.locator('tbody tr.gridRow');
                const mb = await rows.nth(1).boundingBox(); const tb = await rows.nth(0).boundingBox();
                await page.mouse.move(mb.x + 40, mb.y + mb.height / 2); await page.mouse.down();
                await page.mouse.move(mb.x + 40, mb.y + mb.height / 2 - 6, {steps: 4});
                await page.mouse.move(tb.x + 40, tb.y + 4, {steps: 20});
                await page.mouse.move(tb.x + 40, tb.y - 8, {steps: 6});
                await sleep(200); await page.mouse.up(); await sleep(500);
            };
            await g.locator('.pkp_linkaction_orderItems').first().click(); await sleep(600);
            F.ordering = {grid: await readGrid(g), snap: (await snap('fields-items-ordering')).label};
            await drag();
            F.draggedForCancel = (await readGrid(g)).rows;
            await g.locator('.order_finish_controls a, .order_finish_controls button').filter({hasText: 'Cancel ordering'}).first().click().catch((e) => { F.cancelOrderingClick = flat(e.message, 120); });
            await sleep(800); await idle(page);
            F.afterCancelOrdering = {grid: await readGrid(g), snap: (await snap('fields-items-order-cancelled')).label};
            await g.locator('.pkp_linkaction_orderItems').first().click(); await sleep(600);
            await drag();
            F.draggedForDone = (await readGrid(g)).rows;
            await g.locator('.order_finish_controls a, .order_finish_controls button').filter({hasText: 'Done'}).first().click().catch((e) => { F.doneClick = flat(e.message, 120); });
            F.afterDone = {...(await watch(3000)), grid: await readGrid(g), snap: (await snap('fields-items-order-done')).label};
            await forms.closeWindow().catch(() => {});
            await openFormWindow(title);
            await forms.openWindowTab('Form Items');
            F.orderAfterReload = {grid: await readGrid(forms.itemsGrid()), snap: (await snap('fields-items-order-reloaded')).label};
            // i: an item window left with a typed question
            await forms.openCreateItem(); await forms.awaitItemWindowReady();
            await typeRichText(page, forms.itemQuestionBody, 'I30A never saved');
            await forms.itemTypeSelect.selectOption({label: TYPE.word});
            dialogs.splice(0);
            await closeItemWindow(); await sleep(2500);
            F.itemLeftUnsaved = {dialogs: dialogs.splice(0), itemWindowOpen: await forms.itemForm.isVisible().catch(() => false), grid: await readGrid(forms.itemsGrid()).catch(() => null), snap: (await snap('fields-item-left-unsaved')).label};
            if (F.itemLeftUnsaved.itemWindowOpen) await closeItemWindow();
            // j: an item's "Delete"
            const r = forms.itemRow('I30A scratch word').first();
            const ctrls = await forms.rowControls(r);
            F.rowActions = (await ctrls.getByRole('link').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
            await forms.control(ctrls, 'Delete').click();
            const cw = page.getByRole('dialog').filter({hasText: /delete/i}).last();
            await cw.waitFor({timeout: T});
            F.deleteConfirm = {text: flat(await cw.innerText(), 300), buttons: (await cw.getByRole('button').allInnerTexts()).map((x) => x.trim()), snap: (await snap('fields-item-delete-confirm')).label};
            await cw.getByRole('button', {name: 'OK', exact: true}).click();
            F.deleted = {...(await watch(3000)), grid: await readGrid(forms.itemsGrid()), snap: (await snap('fields-item-deleted')).label};
            await forms.closeWindow().catch(() => {});
            fact('fields', F);
            await signOut(page).catch(() => {});
        });

        // ============================================================ isolate (which "Response Options" rows a save keeps)
        if (part('isolate')) await sect('isolate', async () => {
            const I = {};
            await as('mg');
            const title = 'I30A Isolate';
            await settings.goto('Review Forms'); await idle(page);
            await forms.createForm(title);
            await openFormWindow(title);
            await forms.openWindowTab('Form Items');
            const reopen = async (q, label) => {
                await openItemEdit(q);
                const o = {type: (await itemWindowRead()).type.selected, lb: (await lbState()).rows.map((r) => r.text), snap: (await snap(`isolate-${label}`)).label};
                return o;
            };
            // i1: a row added before a type is chosen, the type then chosen, saved at once
            await sect('isolate-i1', async () => {
                await forms.openCreateItem(); await forms.awaitItemWindowReady();
                await addOption('I30A early one');
                await forms.fillItem({question: 'I30A early radio', type: TYPE.radio});
                I.i1 = {before: (await lbState()).rows.map((r) => r.text), save: await pressItemSave()};
                I.i1.reopened = await reopen('I30A early radio', 'i1-reopened');
                await closeItemWindow();
            });
            // i2: type chosen, rows added, a save refused for the empty "Item", then saved
            await sect('isolate-i2', async () => {
                await forms.openCreateItem(); await forms.awaitItemWindowReady();
                await forms.itemTypeSelect.selectOption({label: TYPE.radio});
                await addOption('I30A late one'); await addOption('I30A late two');
                I.i2 = {refused: await pressItemSave()};
                I.i2.afterRefusal = (await lbState()).rows.map((r) => r.text);
                await typeRichText(page, forms.itemQuestionBody, 'I30A refused first');
                I.i2.save = await pressItemSave();
                I.i2.reopened = await reopen('I30A refused first', 'i2-reopened');
                await closeItemWindow();
            });
            // i3: a radio saved with two rows; then Drop-down, Checkboxes, Extended text box, each saved and reopened
            await sect('isolate-i3', async () => {
                await forms.openCreateItem();
                await forms.fillItem({question: 'I30A switch radio', type: TYPE.radio});
                await addOption('I30A s one'); await addOption('I30A s two');
                I.i3 = {save: await pressItemSave()};
                I.i3.radio = await reopen('I30A switch radio', 'i3-radio');
                for (const [k, ty] of [['drop', TYPE.drop], ['check', TYPE.check], ['ext', TYPE.ext]]) {
                    dialogs.splice(0);
                    await forms.itemTypeSelect.selectOption({label: ty}); await sleep(700);
                    I.i3[`${k}Switched`] = {lb: (await lbState()).rows.map((r) => r.text), dialogs: dialogs.splice(0)};
                    I.i3[`${k}Save`] = await pressItemSave();
                    I.i3[k] = await reopen('I30A switch radio', `i3-${k}`);
                }
                await forms.itemTypeSelect.selectOption({label: TYPE.radio}); await sleep(700);
                I.i3.backToRadio = {lb: (await lbState()).rows.map((r) => r.text), snap: (await snap('isolate-i3-back-to-radio')).label};
                await closeItemWindow();
                // the reload read of the A5 item
                await forms.closeWindow().catch(() => {});
                await page.goto(app.url(`/index.php/${cp}/index`)); await idle(page);
                await openFormWindow(title);
                await forms.openWindowTab('Form Items');
                I.i3.afterReload = await reopen('I30A switch radio', 'i3-after-reload');
                await closeItemWindow();
            });
            // i4: the form window closed with an unsaved title (no tab press first)
            await sect('isolate-i4', async () => {
                await forms.closeWindow().catch(() => {});
                await openFormWindow(title);
                await forms.titleInput.fill(`${title} unsaved`); await forms.titleInput.blur();
                dialogs.splice(0);
                await forms.formWindow().getByRole('button', {name: /^Close/}).first().click();
                await sleep(2500);
                I.i4 = {dialogs: dialogs.splice(0), windowOpen: await forms.formWindow().isVisible().catch(() => false), rows: (await readGrid(forms.grid)).rows, snap: (await snap('isolate-i4-closed-unsaved')).label};
                await openFormWindow(title);
                I.i4.reopenedTitle = await forms.titleInput.inputValue().catch(() => null);
            });
            I.stored = sql(app, `select e.seq||':'||e.element_type||':'||coalesce((select string_agg(locale||'='||setting_value, ';') from review_form_element_settings x where x.review_form_element_id=e.review_form_element_id and x.setting_name='possibleResponses'),'(no possibleResponses row)') from review_forms f join review_form_elements e on e.review_form_id=f.review_form_id join review_form_settings s on s.review_form_id=f.review_form_id and s.setting_name='title' where s.setting_value='${title}' and f.assoc_id=(select ${ojs ? 'journal_id from journals' : 'press_id from presses'} where path='${cp}') order by e.seq`).split('\n');
            await forms.closeWindow().catch(() => {});
            fact('isolate', I);
            await signOut(page).catch(() => {});
        });

        // ============================================================ forms (the row: no-option items; the full form)
        if (part('forms')) await sect('forms', async () => {
            await as('mg');
            const made = {};
            for (const fk of ['N', 'Q', 'F']) await sect(`form-${fk}`, async () => {
                const f = FORMS[fk];
                await settings.goto('Review Forms'); await idle(page);
                await forms.openCreateForm();
                await forms.titleInput.fill(f.title);
                if (f.description) {
                    await editorReady('form#reviewFormForm', 'description');
                    await typeRichText(page, page.frameLocator('form#reviewFormForm iframe[id^="description"]').first().locator('body'), f.description);
                }
                const saved = page.waitForResponse((r) => r.url().includes('/update-review-form') && r.request().method() === 'POST', {timeout: T});
                await forms.formSaveButton.click(); await saved;
                await forms.formFields.waitFor({state: 'hidden', timeout: T}); await idle(page);
                await openFormWindow(f.title);
                await forms.openWindowTab('Form Items');
                const items = [];
                for (let i = 0; i < f.items.length; i++) items.push(await makeItem(fk, f.items[i], i + 1));
                const list = await readGrid(forms.itemsGrid());
                await forms.openWindowTab('Preview Form');
                await idle(page);
                const preview = {snap: (await snap(`${fk}-preview`)).label,
                    walk: await forms.formWindow().locator('.ui-tabs-panel:visible').first().evaluate((p) => {
                        const out = [];
                        const it = document.createTreeWalker(p, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
                        let x;
                        while ((x = it.nextNode())) {
                            if (x.nodeType === 3) { const t = x.textContent.trim(); if (t && !x.parentElement.closest('select, script, style')) out.push(`T:${t.slice(0, 70)}`); }
                            else if (/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName) && x.type !== 'hidden') out.push(`C:${x.tagName.toLowerCase()}[${x.type || ''}]${x.tagName === 'SELECT' ? ` opts=${x.options.length}` : ''} w=${Math.round(x.getBoundingClientRect().width)} cls=${x.className}${x.rows ? ` rows=${x.rows}` : ''}`);
                            else if (x.classList && x.classList.contains('req')) out.push(`M:${x.textContent.trim()}`);
                            else if (x.getAttribute && /radiogroup|group/.test(x.getAttribute('role') || '')) out.push(`G:${x.getAttribute('role')} children=${x.querySelectorAll('input').length}`);
                        }
                        return out.slice(0, 160);
                    })};
                await forms.closeWindow().catch(() => {});
                // the reload read of each no-option item (a fresh page load, the window chain again)
                const reread = [];
                for (const it of f.items.filter((x) => !(x.options || []).length && /Radio|Drop|Check/.test(x.type))) {
                    await page.goto(app.url(`/index.php/${cp}/index`)); await idle(page);
                    await openFormWindow(f.title);
                    await forms.openWindowTab('Form Items');
                    await openItemEdit(it.question);
                    reread.push({question: it.question, type: (await itemWindowRead()).type.selected, lb: await lbState(), snap: (await snap(`${fk}-reload-${it.type.slice(0, 5)}`)).label});
                    await closeItemWindow();
                    await forms.closeWindow().catch(() => {});
                }
                made[fk] = {title: f.title, items, list, preview, reread, active: await activate(f.title)};
            });
            made.listSnap = (await snap('forms-list')).label;
            made.stored = sql(app, `select f.review_form_id||':'||e.seq||':'||e.element_type||':req='||e.required||':inc='||e.included||':'||coalesce((select string_agg(locale||'='||setting_value, ';') from review_form_element_settings x where x.review_form_element_id=e.review_form_element_id and x.setting_name='possibleResponses'),'(no possibleResponses row)') from review_forms f join review_form_elements e on e.review_form_id=f.review_form_id where f.assoc_id=(select ${ojs ? 'journal_id from journals' : 'press_id from presses'} where path='${cp}') order by f.review_form_id, e.seq`).split('\n');
            fact('forms', made);
            await signOut(page).catch(() => {});
        });

        // ============================================================ review (Rule 15; the reviewer's step 3)
        if (part('review')) await sect('review', async () => {
            const r = await app.api.createSubmission({
                tag: `${S.tag}s`, context: cp, submitter: U.au, title: `I30A forms ${S.tag}`,
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [
                    {username: U.rN, status: 'accepted', reviewForm: FORMS.N.title},
                    {username: U.rQ, status: 'accepted', reviewForm: FORMS.Q.title},
                    {username: U.rF, status: 'accepted', reviewForm: FORMS.F.title},
                    {username: U.rP, status: 'accepted'},
                ]}],
            });
            S.sub = {id: r.submissionId, rounds: r.reviewRounds};
            saveState();
            const qmap = sql(app, `select e.review_form_element_id||'='||s.setting_value from review_form_elements e join review_form_element_settings s on s.review_form_element_id=e.review_form_element_id and s.setting_name='question' join review_forms f on f.review_form_id=e.review_form_id where f.assoc_id=(select ${ojs ? 'journal_id from journals' : 'press_id from presses'} where path='${cp}')`).split('\n');
            fact('sub', {sub: S.sub, qmap});
            const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
            const step3Read = async (k) => {
                const w = new ReviewWizardPage(page, cp);
                await w.goto(S.sub.id);
                await w.accept();
                await w.continueToStep3();
                await idle(page);
                const s = await snap(`review-${k}-step3`);
                const controls = await page.locator('#reviewStep3Form').evaluate((f) => [...f.querySelectorAll('select[name^="reviewFormResponses"], input[name^="reviewFormResponses"], textarea[name^="reviewFormResponses"], fieldset[id^="reviewFormResponses"]')]
                    .map((e) => { const b = e.getBoundingClientRect(); return `${e.tagName}${e.type ? `[${e.type}]` : ''} ${e.name || e.id} role=${e.getAttribute('role')} req=${e.required || e.getAttribute('aria-required')} w=${Math.round(b.width)} h=${Math.round(b.height)} cls=${e.className}${e.tagName === 'SELECT' ? ` options=${JSON.stringify([...e.options].map((o) => `${o.value}:${o.text.trim()}`))}` : ''}${e.tagName === 'FIELDSET' ? ` inputs=${e.querySelectorAll('input').length} text=${JSON.stringify(e.innerText.trim().slice(0, 80))}` : ''}`; }));
                const walk = await page.locator('#reviewStep3Form').evaluate((p) => {
                    const out = [];
                    const it = document.createTreeWalker(p, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
                    let x;
                    while ((x = it.nextNode())) {
                        if (x.nodeType === 3) { const t = x.textContent.trim(); if (t && !x.parentElement.closest('select, script, style')) out.push(`T:${t.slice(0, 70)}`); }
                        else if (/^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(x.tagName) && x.type !== 'hidden' && x.getClientRects().length) out.push(`C:${x.tagName.toLowerCase()}[${x.type || ''}] ${x.name || x.id}`);
                        else if (x.classList && x.classList.contains('req')) out.push(`M:${x.textContent.trim()}`);
                    }
                    return out.slice(0, 200);
                });
                const freeText = await page.locator('#reviewStep3Form iframe[id^="comments"]').count();
                return {w, step3: s.label, controls, walk, freeTextBoxes: freeText};
            };
            const trySubmit = async (k, label) => {
                take(); dialogs.splice(0);
                await page.getByRole('button', {name: 'Submit Review', exact: true}).click();
                const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to submit this review?'});
                const asked = await confirm.waitFor({timeout: 8000}).then(() => true).catch(() => false);
                const o = {asked};
                if (asked) { o.confirmSnap = (await snap(`review-${k}-${label}-confirm`)).label; await confirm.getByRole('button', {name: 'OK', exact: true}).click(); }
                const w = await watch(4000);
                await idle(page); await sleep(1500);
                o.step = flat(await page.locator('[role=tab][aria-selected=true]').first().innerText().catch(() => ''), 60);
                o.completed = await page.getByRole('heading', {name: 'Review Submitted'}).isVisible().catch(() => false);
                o.errorsAfter = (await watch(800)).errors;
                Object.assign(o, {seen: w, answers: take().map((x) => `${x.m} ${x.s} ${x.u} ${x.body || ''}`.slice(0, 400)), dialogs: dialogs.splice(0)});
                o.snap = (await snap(`review-${k}-${label}`)).label;
                return o;
            };
            const rec = async () => { if (ojs) await page.locator('select#reviewerRecommendationId').selectOption({label: 'Accept Submission'}); };
            // rP: control, no form
            await sect('review-rP', async () => { await as('rP'); const s = await step3Read('rP'); delete s.w; fact('review-rP', s); await signOut(page).catch(() => {}); });
            // rN: the no-option form, submitted blank
            await sect('review-rN', async () => {
                await as('rN'); const s = await step3Read('rN'); delete s.w;
                await rec();
                s.submit = await trySubmit('rN', 'submit-blank');
                await page.reload(); await idle(page);
                s.afterReload = {step: flat(await page.locator('[role=tab][aria-selected=true]').first().innerText().catch(() => ''), 60), snap: (await snap('review-rN-reloaded')).label};
                s.stored = sql(app, `select coalesce(date_completed::text,'not completed')||'|step='||step from review_assignments where submission_id=${S.sub.id} and reviewer_id=(select user_id from users where username='${U.rN}')`);
                fact('review-rN', s); await signOut(page).catch(() => {});
            });
            // rQ: the required no-option form
            await sect('review-rQ', async () => {
                await as('rQ'); const s = await step3Read('rQ'); delete s.w;
                await rec();
                s.submit1 = await trySubmit('rQ', 'submit-blank');
                const sel = page.locator('#reviewStep3Form select[name^="reviewFormResponses"]').first();
                if (await sel.count()) await sel.selectOption({index: 0}).catch(() => {});
                s.submit2 = await trySubmit('rQ', 'submit-again');
                s.stored = sql(app, `select coalesce(date_completed::text,'not completed')||'|step='||step from review_assignments where submission_id=${S.sub.id} and reviewer_id=(select user_id from users where username='${U.rQ}')`);
                fact('review-rQ', s); await signOut(page).catch(() => {});
            });
            // rF: required item blank, then everything answered
            await sect('review-rF', async () => {
                await as('rF'); const s = await step3Read('rF'); delete s.w;
                await rec();
                s.submitBlank = await trySubmit('rF', 'submit-required-blank');
                const f = page.locator('#reviewStep3Form');
                await f.getByRole('radio', {name: 'I30A Yes', exact: true}).check();
                const texts = f.locator('input[type=text][name^="reviewFormResponses"]');
                for (let i = 0; i < await texts.count(); i++) await texts.nth(i).fill(`I30A answer ${i + 1}`);
                await f.locator('textarea[name^="reviewFormResponses"]').first().fill(HIDDEN_ANSWER);
                await f.getByRole('checkbox', {name: 'I30A Alpha', exact: true}).check();
                await f.locator('select[name^="reviewFormResponses"]').first().selectOption({label: 'I30A High'});
                await rec();
                s.filled = (await snap('review-rF-filled')).label;
                s.submit = await trySubmit('rF', 'submit-answered');
                s.responses = sql(app, `select review_form_element_id||'|'||coalesce(response_type,'null')||'|'||coalesce(response_value,'null') from review_form_responses where review_id=(select review_id from review_assignments where submission_id=${S.sub.id} and reviewer_id=(select user_id from users where username='${U.rF}'))`).split('\n');
                fact('review-rF', s); await signOut(page).catch(() => {});
            });
        });

        // ============================================================ editor (Rule 15: the editor reads in full; the decision letter)
        if (part('editor')) await sect('editor', async () => {
            await as('mg');
            const r0 = (S.sub.rounds || [])[0];
            const wf = app.url(`/index.php/${cp}/dashboard/editorial?workflowSubmissionId=${S.sub.id}${r0 ? `&workflowMenuKey=workflow_${r0.stageId}_${r0.id}` : ''}`);
            const tbl = () => page.getByRole('table', {name: 'Reviewers', exact: true});
            const openWf = async () => {
                await page.goto('about:blank'); await page.goto(wf); await idle(page);
                await tbl().waitFor({timeout: T}).catch(() => log('no Reviewers table')); await idle(page);
            };
            const E = {};
            await openWf();
            E.rows = {snap: (await snap('editor-workflow')).label, rows: (await tbl().getByRole('row').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
            for (const k of ['rF', 'rN']) await sect(`editor-${k}`, async () => {
                await openWf();
                const row = tbl().getByRole('row').filter({hasText: full(k)}).first();
                await row.getByRole('button', {name: 'Read Review', exact: true}).click();
                const rd = page.getByRole('dialog', {name: /^Review Details:/}).last();
                await rd.waitFor({timeout: T});
                await rd.getByRole('button', {name: 'Modify Review', exact: true}).and(page.locator(':enabled')).waitFor({timeout: T}).catch(() => {});
                await idle(page); await sleep(800);
                const s = await snap(`editor-${k}-review-details`);
                const o = {snap: s.label, text: s.dialog,
                    headings: (await rd.getByRole('heading').allInnerTexts()).map((x) => flat(x, 100))};
                await rd.getByRole('button', {name: 'Mark as Complete', exact: true}).click();
                const cd = page.locator('[data-cy="dialog"]').filter({hasText: 'Mark this review as complete?'});
                await cd.getByRole('button', {name: 'Mark as Complete', exact: true}).click();
                o.marked = await watch(3500);
                o.after = (await snap(`editor-${k}-marked`)).label;
                E[k] = o;
            });
            await sect('editor-decline-letter', async () => {
                await openWf();
                await page.getByRole('button', {name: 'Decline Submission', exact: true}).first().click();
                await page.waitForURL((u) => /\/decision\/record\//.test(u.pathname), {timeout: T});
                await idle(page);
                await expect(page.locator('.composer__loadingTemplateMask')).toHaveCount(0, {timeout: T});
                await page.waitForFunction(() => { const t = window.tinymce; return !!(t && (t.get() || []).some((e) => e.initialized && e.getContainer() && e.getContainer().getClientRects().length && e.getContent().length > 20)); }, null, {timeout: T});
                await sleep(1500);
                const letter = await page.evaluate(() => { const e = (window.tinymce.get() || []).find((x) => x.getContainer() && x.getContainer().getClientRects().length); return e ? e.getContent({format: 'text'}) : null; });
                const s = await snap('editor-decline-letter');
                E.letter = {snap: s.label, heading: flat(await page.locator('h1').first().innerText().catch(() => ''), 120), text: flat(letter, 4000),
                    has: {radioQ: /I30A radio q/.test(letter || ''), yes: /I30A Yes/.test(letter || ''), wordQ: /I30A word q/.test(letter || ''), extendedQ: /I30A extended q/.test(letter || ''), hidden: (letter || '').includes(HIDDEN_ANSWER), checkQ: /I30A check q/.test(letter || ''), dropQ: /I30A drop q/.test(letter || ''), noneItems: /without options/.test(letter || '')}};
                await page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}).click();
                const cdlg = page.getByRole('dialog').filter({hasText: /cancel/i}).last();
                await cdlg.waitFor({timeout: T});
                E.cancelDialog = flat(await cdlg.innerText(), 300);
                await cdlg.getByRole('button', {name: 'Cancel Decision', exact: true}).click();
                await page.waitForURL((u) => /\/dashboard\/editorial/.test(u.pathname), {timeout: T}).catch(() => {});
                await idle(page);
                E.afterCancel = (await snap('editor-decline-cancelled')).label;
                E.decisions = sql(app, `select count(*) from edit_decisions where submission_id=${S.sub.id}`);
            });
            fact('editor', E);
            await signOut(page).catch(() => {});
        });

        // ============================================================ author (Rule 15: the author's reading)
        if (part('author')) await sect('author', async () => {
            await as('au');
            await page.goto(app.url(`/index.php/${cp}/dashboard/mySubmissions?workflowSubmissionId=${S.sub.id}`)); await idle(page);
            await page.getByRole('table', {name: 'Reviewers', exact: true}).waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(1000);
            const A = {snap: (await snap('author-workflow')).label,
                rows: (await page.getByRole('table', {name: 'Reviewers', exact: true}).getByRole('row').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
            for (const k of ['rF', 'rN']) await sect(`author-${k}`, async () => {
                const row = page.getByRole('table', {name: 'Reviewers', exact: true}).getByRole('row').filter({hasText: full(k)}).first();
                await row.getByRole('button', {name: 'Read Review', exact: true}).click();
                const m = page.getByRole('dialog').filter({has: page.locator('form#readReviewForm')}).last();
                await m.waitFor({timeout: T}); await idle(page); await sleep(800);
                const s = await snap(`author-${k}-read-review`);
                const t = s.dialog || '';
                A[k] = {snap: s.label, text: t, has: {radioQ: /I30A radio q/.test(t), wordQ: /I30A word q/.test(t), extendedQ: /I30A extended q/.test(t), hidden: t.includes(HIDDEN_ANSWER), checkQ: /I30A check q/.test(t), dropQ: /I30A drop q/.test(t), noneItems: /without options/.test(t)}};
                await m.getByRole('button', {name: 'Close'}).first().click().catch(() => {});
                await m.waitFor({state: 'hidden', timeout: 10000}).catch(() => {});
                await sleep(600);
            });
            fact('author', A);
            await signOut(page).catch(() => {});
        });

        // ============================================================ qradio (a required radio / checkboxes item with no option, alone)
        if (part('qradio')) await sect('qradio', async () => {
            const Qr = {};
            await as('mg');
            const f = FORMS.R;
            await settings.goto('Review Forms'); await idle(page);
            await forms.createForm(f.title);
            await openFormWindow(f.title);
            await forms.openWindowTab('Form Items');
            Qr.items = [];
            for (let i = 0; i < f.items.length; i++) Qr.items.push(await makeItem('R', f.items[i], i + 1));
            await forms.closeWindow().catch(() => {});
            Qr.active = await activate(f.title);
            await signOut(page).catch(() => {});
            const r = await app.api.createSubmission({tag: `${S.tag}q`, context: cp, submitter: U.au, title: `I30A required alone ${S.tag}`,
                decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: U.rP, status: 'accepted', reviewForm: f.title}]}]});
            Qr.sub = r.submissionId;
            const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
            await as('rP');
            const w = new ReviewWizardPage(page, cp);
            await w.goto(Qr.sub); await w.accept(); await w.continueToStep3(); await idle(page);
            Qr.step3 = (await snap('qradio-rP-step3')).label;
            if (ojs) await page.locator('select#reviewerRecommendationId').selectOption({label: 'Accept Submission'});
            for (const lab of ['submit-1', 'submit-2']) {
                take(); dialogs.splice(0);
                await page.getByRole('button', {name: 'Submit Review', exact: true}).click();
                const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to submit this review?'});
                const asked = await confirm.waitFor({timeout: 8000}).then(() => true).catch(() => false);
                if (asked) await confirm.getByRole('button', {name: 'OK', exact: true}).click();
                const seen = await watch(4500); await idle(page); await sleep(1500);
                Qr[lab] = {asked, seen, step: flat(await page.locator('[role=tab][aria-selected=true]').first().innerText().catch(() => ''), 60),
                    completed: await page.getByRole('heading', {name: 'Review Submitted'}).isVisible().catch(() => false),
                    answers: take().map((x) => `${x.m} ${x.s} ${x.u} ${x.body || ''}`.slice(0, 400)), dialogs: dialogs.splice(0), snap: (await snap(`qradio-rP-${lab}`)).label};
            }
            Qr.stored = sql(app, `select coalesce(date_completed::text,'not completed')||'|step='||step from review_assignments where submission_id=${Qr.sub} and reviewer_id=(select user_id from users where username='${U.rP}')`);
            fact('qradio', Qr);
            await signOut(page).catch(() => {});
        });

        // ============================================================ lang (two form languages: the boxes per language)
        if (part('lang')) await sect('lang', async () => {
            const L = {};
            const t2 = tag('u29i30al');
            const C2 = await app.api.createContext({tag: t2, context: {name: `I30A L ${t2}`, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
                users: [{username: `${t2}mg`, roles: ['manager'], givenName: 'Lara', familyName: 'Manager'}]});
            const cp2 = C2.path || t2;
            await signIn(page, `${t2}mg`, {contextPath: cp2}); await idle(page);
            const s2 = new ReviewSettingsPage(page, cp2);
            const f2 = s2.forms;
            await s2.goto('Review Forms'); await idle(page);
            await f2.openCreateForm(); await idle(page);
            const boxes = (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => `${e.tagName.toLowerCase()} ${e.name || e.id} visible=${e.getClientRects().length > 0}`));
            L.createForm = {title: await boxes('form#reviewFormForm input[name^="title["]'), description: await boxes('form#reviewFormForm textarea[name^="description"]'), snap: (await snap('lang-create-form')).label};
            await f2.saveOpenForm('I30A Lang');
            const controls = await f2.rowControls(f2.row('I30A Lang').first());
            await f2.control(controls, 'Edit').click();
            await f2.windowHeading().waitFor({timeout: T}); await idle(page);
            await f2.openWindowTab('Form Items');
            await f2.openCreateItem(); await f2.awaitItemWindowReady();
            await f2.itemTypeSelect.selectOption({label: TYPE.radio});
            const inputs = f2.itemForm.locator('input[name^="newRowId[possibleResponse]"]');
            await f2.itemAddOptionLink.dispatchEvent('mousedown');
            await expect.poll(() => inputs.count(), {timeout: T}).toBeGreaterThan(0);
            await sleep(500);
            L.item = {question: await boxes('form#reviewFormElementForm textarea[name^="question"]'), description: await boxes('form#reviewFormElementForm textarea[name^="description"]'),
                optionRow: await boxes('form#reviewFormElementForm input[name^="newRowId[possibleResponse]"]'), snap: (await snap('lang-create-item')).label};
            await closeItemWindow();
            await f2.closeWindow().catch(() => {});
            // Rule 16's opening lines (claims 367-369): the "Reviewer Guidance" form and, on a journal, the
            // "Add Recommendation" window: the language switch at the top
            const langButtons = (root) => root.locator('button').evaluateAll((els) => els.filter((b) => b.getClientRects().length).map((b) => b.innerText.trim()).filter((t) => /^(English|French|Français)/.test(t)));
            await s2.goto('Reviewer Guidance'); await idle(page);
            const gp = s2.sidePanel('Reviewer Guidance');
            L.guidance = {buttons: await langButtons(gp), snap: (await snap('lang-guidance')).label};
            const fr = gp.getByRole('button', {name: /^French/}).first();
            if (await fr.count()) { await fr.click(); await sleep(800); L.guidance.afterFrench = {editors: await gp.locator('iframe').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.id)), snap: (await snap('lang-guidance-french')).label}; }
            if (ojs) {
                await s2.goto('Reviewer Recommendations'); await idle(page);
                await s2.recommendations.openAdd();
                const win = s2.recommendations.window;
                L.addRecommendation = {buttons: await langButtons(win), titleBoxes: await win.locator('input[name^="title-"]').evaluateAll((els) => els.map((e) => `${e.name} visible=${e.getClientRects().length > 0}`)), snap: (await snap('lang-add-recommendation')).label};
                const frb = win.getByRole('button', {name: /^French/}).first();
                if (await frb.count()) { await frb.click(); await sleep(600); L.addRecommendation.afterFrench = await win.locator('input[name^="title-"]').evaluateAll((els) => els.map((e) => `${e.name} visible=${e.getClientRects().length > 0}`)); }
                await win.getByRole('button', {name: 'Close'}).first().click().catch(() => {});
            }
            fact('lang', L);
            await signOut(page).catch(() => {});
        });
    } finally {
        fact('end', {consoleErrors, failed: facts.failed});
    }
});
