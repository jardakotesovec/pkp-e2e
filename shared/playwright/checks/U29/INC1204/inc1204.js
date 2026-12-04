// U29 claim check ccI1204, chunk INC1204 (incidental 2026-12-02: the reach of A21 is wider than
// Rule 13's "Review Form" save sentence states). Spec lines: Rule 13 with 13a (the form window, the
// save sentence and its A21 clause), register A21 with footnote f-a21.
//
// Drives Settings › Workflow › "Review" › "Review Forms" on the slot's fleet (`main`), OJS and OMP,
// each run on its own scratch context (seeded here through the test API); OPS has no "Review" tab
// (a read-only control on `publicknowledge` as `manager.maya`).
//
// PART (default all):
//   stale   A21's reach. Context: manager `<t>mg` (the saving manager), Journal/Press editor `<t>ed`
//           (a manager-level group; the other manager, in a second browser), forms "Alpha <t>" and
//           "Beta <t>" seeded. Each step opens A's page fresh, then `<t>ed` creates a form ("GammaN
//           <t>") on screen in the second browser, then A acts on its now out-of-date page:
//             s1  Alpha's "Edit" › "Title" › "Save" (two forms listed before the other one); the
//                 arrow of each listed form; then another side tab and back; then "Create Review
//                 Form" on the broken page; then a reload.
//             s2  Beta's "Copy" › "OK".      s3a  Alpha's "Active" unticked › "OK".
//             s3b Alpha's "Active" ticked › "OK".   s4  "Create Review Form" › "Save".
//             s5  a form's "Delete" › "OK".
//             s6  control: Beta's "Edit" › "Save" on a page opened after the last form was created.
//             s7  `admin` (site administrator) in two tabs of one browser: the form created in the
//                 second tab, the save in the first.
//   window  Rule 13 and 13a on a two-language context (English, French under "Forms"): manager
//           `<t>mg`, author, reviewer; forms "Pform <t>" (description, a required text item with a
//           description, a radio item) and "Uform <t>" (in use: a submission in review whose accepted
//           reviewer carries it). The window's tabs, the preview, Close / Escape / Save each followed
//           by the row's "Edit", row "Preview" on a form free and in use, the unsaved-change questions
//           (Form Items, Close, Cancel, Escape in each "Title" box, the question's two answers), the
//           page left with a changed "Title".
//   esc1    Escape with the cursor in "Title" on a one-language context (changed, changed then
//           Tab and back, unchanged; and on the window's heading after a change).
//   copy    the screen a "Copy" leaves on an out-of-date page: the copy's row and arrow, and the
//           controls line left open above the rows ("Edit" pressed there), then a reload.
//   ops     OPS only: Settings › Workflow tab names (read-only).
//
// Run (no other script or file is needed; each run seeds its own context, so runs may overlap):
//   bin/app-lock.sh shared ojs -- env PROBE_NOTES_FEATURE=U29 PROBE_FEATURE=U29 PROBE_AGENT=ccI1204 \
//     PROBE_RUN=r1 node bin/probe.js ojs shared/playwright/checks/U29/INC1204/inc1204.js
//   PROBE_NOTES_FEATURE=U29 PROBE_FEATURE=U29 PROBE_AGENT=ccI1204 PROBE_RUN=r1 \
//     node bin/probe.js omp shared/playwright/checks/U29/INC1204/inc1204.js      (and `ops`)
//   then the same with PROBE_RUN=r2; PART=stale|window|esc1|copy|ops for one part.
// Facts: .reports/U29/ccI1204/inc1204-<part>-facts-<run>-<app>.json (record()); snapshots
// inc1204-<part>-<step>-<run>-<app>.json/.png. No file is read by another script.
const {forEachApp, launch, signIn, screen, shot, record, idle, tag} = require('../../../probe');
const {pastLegacyModalCleanup} = require('../../../support/legacy.js');

const PART = process.env.PART || 'all';
const want = (p) => PART === 'all' || PART === p;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const SAVED = 'Your changes have been saved.';
const Q = {
    copy: 'Are you sure you wish to create a copy of this review form?',
    del: 'Are you sure you wish to delete this review form?',
    activate: /wish to activate this review form/,
    deactivate: /wish to deactivate this review form/,
};

/** Page errors, console errors and 5xx answers of one page, each tagged with the step it came in. */
function watch(page, o, who) {
    page.on('pageerror', (e) => o.crashes.push({who, at: o.at, kind: 'pageerror', text: flat(e.message, 200)}));
    page.on('console', (m) => { if (m.type() === 'error') o.crashes.push({who, at: o.at, kind: 'console', text: flat(m.text(), 200)}); });
    page.on('response', (r) => { if (r.status() >= 500) o.crashes.push({who, at: o.at, kind: 'http', status: r.status(), url: r.url().slice(0, 160)}); });
}

/** The grid's body lines in order: class, text, shown. */
async function gridDom(forms) {
    return forms.grid.locator('table tbody tr').evaluateAll((trs) => trs.map((tr) => ({
        cls: tr.className.replace(/\s+/g, ' ').trim(),
        text: tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 60),
        shown: tr.getClientRects().length > 0,
    })));
}

async function listed(forms) {
    const rows = forms.rows();
    const n = await rows.count();
    const out = [];
    for (let i = 0; i < n; i++) out.push(flat(await rows.nth(i).locator('td').first().innerText().catch(() => ''), 80));
    return out;
}

/** Wait until no page notice is on screen (pitfall 19), bounded. */
async function noNotices(page) {
    for (let i = 0; i < 40; i++) {
        if (!(await page.locator('.pkpNotification:visible').count())) return;
        await sleep(250);
    }
}

/** The page notices that show within `ms` (polled). */
async function noticesWithin(page, ms = 4500) {
    const seen = new Set();
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
        for (const t of await page.locator('.pkpNotification:visible').allInnerTexts().catch(() => [])) seen.add(flat(t.replace(/×?\s*Close\s*$/, ''), 120));
        await sleep(200);
    }
    return [...seen];
}

/** Record the grid requests a press starts (row and whole-list fetches, the action itself). */
function traffic(page) {
    const seen = [];
    const on = (x) => {
        const u = x.url();
        if (u.includes('review-form-grid/')) {
            const op = u.split('review-form-grid/')[1].split('?')[0];
            const rowId = new URL(u).searchParams.get('rowId');
            seen.push(`${x.request().method()} ${op}${rowId ? `?rowId=${rowId}` : ''} ${x.status()}`);
        }
    };
    page.on('response', on);
    return {stop: () => { page.off('response', on); return seen; }};
}

/** Press a row's arrow once and read what shows under it. Never throws. */
async function pressArrow(page, forms, title, nth = 0) {
    const row = forms.row(title).nth(nth);
    const r = {title, rowListed: await forms.row(title).count()};
    if (!r.rowListed) return r;
    r.nextLineIsControls = await row.locator('xpath=following-sibling::tr[1]').evaluate((el) => el.classList.contains('row_controls')).catch(() => null);
    const arrow = row.locator('a.show_extras, a.hide_extras').first();
    r.arrow = (await arrow.count()) ? await arrow.getAttribute('class') : null;
    const shownBefore = await forms.grid.locator('tr.row_controls:visible').count();
    if (r.arrow) await arrow.click({timeout: 10_000}).catch((e) => { r.arrowClick = flat(e.message, 160); });
    await sleep(1200);
    const controls = row.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]');
    r.controlsVisible = await controls.isVisible().catch(() => false);
    r.controlLinks = r.controlsVisible ? (await controls.getByRole('link').allInnerTexts()).map((s) => flat(s, 40)) : [];
    r.controlLinesShownAnywhere = {before: shownBefore, after: await forms.grid.locator('tr.row_controls:visible').count()};
    return r;
}

/** Open a row's controls (its arrow) and return them; null when they do not show. */
async function openControls(forms, title, nth = 0) {
    const row = forms.row(title).nth(nth);
    const controls = row.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]');
    if (await controls.isVisible().catch(() => false)) return controls;
    for (let i = 0; i < 3; i++) {
        const t = row.locator('a.show_extras');
        if (await t.count()) await t.click();
        if (await controls.waitFor({state: 'visible', timeout: 8000}).then(() => true, () => false)) return controls;
    }
    return null;
}

/** Answer a page "Confirm" window by its question; returns whether it showed. */
async function confirmOk(page, question, button = 'OK') {
    const d = page.getByRole('dialog').filter({hasText: question});
    const shown = await d.waitFor({state: 'visible', timeout: 20_000}).then(() => true, () => false);
    const heading = shown ? flat(await d.getByRole('heading').first().innerText().catch(() => null), 60) : null;
    if (shown) {
        await d.getByRole('button', {name: button, exact: true}).click();
        await d.waitFor({state: 'hidden', timeout: 20_000}).catch(() => {});
    }
    return {shown, heading};
}

forEachApp(async (app) => {
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    if (app.name === 'ops') {
        if (!want('ops') && PART !== 'all') return;
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'manager.maya', {contextPath: app.contextPath});
            await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/workflow`));
            await idle(page);
            record('inc1204-ops-workflow', await screen(page));
            const tabs = await page.locator('main').getByRole('tablist').first().getByRole('tab').allInnerTexts();
            await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/workflow#reviewForms`));
            await idle(page);
            record('inc1204-ops-workflow-hash', await screen(page));
            record('inc1204-ops-facts', {tabs: tabs.map((x) => flat(x, 60)), reviewButton: await page.locator('#review-button').count(),
                reviewFormsPanel: await page.locator('#reviewForms').count(), createReviewForm: await page.getByText('Create Review Form').count()});
        } finally { await close(); }
        return;
    }
    if (want('stale')) await stale(app, ReviewSettingsPage);
    if (want('window')) await windowPart(app, ReviewSettingsPage);
    if (want('esc1')) await escOneLanguage(app, ReviewSettingsPage);
    if (want('copy')) await copyStale(app, ReviewSettingsPage);
});

// ---------------------------------------------------------------------------------------------------
async function stale(app, ReviewSettingsPage) {
    const t = tag('u29i4');
    const U = {mg: `${t}mg`, ed: `${t}ed`};
    const A = `Alpha ${t}`, B = `Beta ${t}`;
    await app.api.createContext({
        tag: t, context: {name: `INC1204 ${t}`},
        users: [{username: U.mg, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: U.ed, roles: ['editor'], givenName: 'Ed', familyName: 'Editor'}],
        reviewForms: [{title: {en: A}, description: {en: 'Form A'}}, {title: {en: B}, description: {en: 'Form B'}}],
    });
    const cp = t;
    const o = {app: app.name, part: 'stale', context: cp, users: U, crashes: [], dialogs: [], steps: {}};
    const one = await launch(app);
    const two = await launch(app);
    const pa = one.page, pb = two.page;
    watch(pa, o, 'A'); watch(pb, o, 'B');
    for (const [p, who] of [[pa, 'A'], [pb, 'B']]) p.on('dialog', async (d) => { o.dialogs.push({who, at: o.at, type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const snap = async (p, name) => { record(`inc1204-stale-${name}`, await screen(p)); await shot(p, `inc1204-stale-${name}`).catch(() => {}); };
    const sa = new ReviewSettingsPage(pa, cp), sb = new ReviewSettingsPage(pb, cp);
    const fa = sa.forms, fb = sb.forms;
    let g = 0;
    /** The other manager creates a form in the second browser (its page opened fresh each time). */
    const otherCreates = async () => {
        g += 1;
        const title = `Gamma${g} ${t}`;
        await sb.goto('Review Forms'); await idle(pb);
        await fb.createForm(title); await idle(pb);
        return title;
    };
    /** A's page opened fresh (a reload and the tab chain). */
    const freshA = async () => { await sa.goto('Review Forms'); await idle(pa); };
    const after = async (step, s) => {
        s.notices = await noticesWithin(pa);
        s.listed = await listed(fa);
        s.dom = await gridDom(fa);
        s.jqueryActive = await pa.evaluate(() => (window.jQuery ? window.jQuery.active : null));
        s.pageErrors = o.crashes.filter((c) => c.at === step && c.who === 'A').map((c) => `${c.kind}: ${c.text || c.status}`);
    };
    const run = async (step, fn) => {
        o.at = step;
        const s = {};
        o.steps[step] = s;
        try { await fn(s); } catch (e) { s.threw = flat(e.message, 500); await snap(pa, `${step}-threw`).catch(() => {}); }
    };
    try {
        await signIn(pa, U.mg, {contextPath: cp});
        await signIn(pb, U.ed, {contextPath: cp});

        // s1: a save on a list two forms long, opened before the other manager's form.
        await run('s1', async (s) => {
            await freshA();
            s.listedAtOpen = await listed(fa);
            await snap(pa, 's1-open');
            s.other = await otherCreates();
            await snap(pb, 's1-other');
            const c = await openControls(fa, A);
            await fa.control(c, 'Edit').click();
            await fa.titleInput.waitFor({state: 'visible', timeout: 30_000});
            await idle(pa);
            await noNotices(pa);
            const tr = traffic(pa);
            await fa.titleInput.fill(`Alpha2 ${t}`);
            const saved = pa.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
            await fa.formSaveButton.click();
            s.save = (await saved)?.status() ?? null;
            s.windowClosed = await fa.formFields.waitFor({state: 'hidden', timeout: 30_000}).then(() => true, () => false);
            await after('s1', s);
            await sleep(1500);
            s.requests = tr.stop();
            await snap(pa, 's1-saved');
            s.arrows = [await pressArrow(pa, fa, `Alpha2 ${t}`), await pressArrow(pa, fa, B)];
            await snap(pa, 's1-arrows');
        });
        // s1b: another side tab and back, on the broken page.
        await run('s1b', async (s) => {
            await sa.sideTab('Setup').click(); await sleep(1500);
            await sa.sideTab('Review Forms').click(); await sleep(1500);
            s.listed = await listed(fa);
            s.arrows = [await pressArrow(pa, fa, B)];
        });
        // s1c: "Create Review Form" on the broken page.
        await run('s1c', async (s) => {
            await noNotices(pa);
            const tr = traffic(pa);
            await fa.openCreateForm();
            await fa.titleInput.fill(`Delta1 ${t}`);
            const saved = pa.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
            await fa.formSaveButton.click();
            s.save = (await saved)?.status() ?? null;
            s.windowClosed = await fa.formFields.waitFor({state: 'hidden', timeout: 30_000}).then(() => true, () => false);
            await after('s1c', s);
            s.requests = tr.stop();
            await snap(pa, 's1c-created');
            s.arrows = [await pressArrow(pa, fa, B), await pressArrow(pa, fa, `Alpha2 ${t}`)];
        });
        // s1r: a reload.
        await run('s1r', async (s) => {
            await freshA();
            s.listed = await listed(fa);
            await snap(pa, 's1r-reloaded');
            s.arrows = [await pressArrow(pa, fa, `Alpha2 ${t}`)];
            const c = await openControls(fa, `Alpha2 ${t}`);
            await fa.control(c, 'Edit').click();
            await fa.titleInput.waitFor({state: 'visible', timeout: 30_000});
            s.editTitle = await fa.titleInput.inputValue();
            await fa.formWindow().getByRole('button', {name: /^Close/}).first().click();
            await fa.formFields.waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
        });
        // s2: "Copy" on an out-of-date page.
        await run('s2', async (s) => {
            await freshA();
            s.other = await otherCreates();
            const c = await openControls(fa, B);
            await noNotices(pa);
            const tr = traffic(pa);
            await fa.control(c, 'Copy').click();
            s.confirm = await confirmOk(pa, Q.copy);
            await sleep(1500);
            await after('s2', s);
            s.requests = tr.stop();
            await snap(pa, 's2-copied');
            s.copies = await fa.row(B).count();
            s.arrows = [await pressArrow(pa, fa, `Alpha2 ${t}`)];
            if (s.copies > 1) s.arrows.push(await pressArrow(pa, fa, B, 1));
            await freshA();
            s.afterReload = {listed: await listed(fa), copies: await fa.row(B).count()};
        });
        // s3a / s3b: the "Active" tick on an out-of-date page, unticked then ticked.
        for (const [step, q, want] of [['s3a', Q.deactivate, false], ['s3b', Q.activate, true]]) {
            await run(step, async (s) => {
                await freshA();
                s.tickBefore = await fa.activeBox(fa.row(`Alpha2 ${t}`).first()).isChecked();
                s.other = await otherCreates();
                await noNotices(pa);
                const tr = traffic(pa);
                await fa.activeBox(fa.row(`Alpha2 ${t}`).first()).click();
                s.confirm = await confirmOk(pa, q);
                await sleep(1500);
                await after(step, s);
                s.requests = tr.stop();
                s.tickAtOnce = await fa.activeBox(fa.row(`Alpha2 ${t}`).first()).isChecked().catch(() => null);
                await snap(pa, `${step}-ticked`);
                s.arrows = [await pressArrow(pa, fa, `Alpha2 ${t}`), await pressArrow(pa, fa, B)];
                await freshA();
                s.afterReload = {listed: await listed(fa), tick: await fa.activeBox(fa.row(`Alpha2 ${t}`).first()).isChecked(), wanted: want};
            });
        }
        // s4: "Create Review Form" on an out-of-date page.
        await run('s4', async (s) => {
            await freshA();
            s.other = await otherCreates();
            await noNotices(pa);
            const tr = traffic(pa);
            await fa.openCreateForm();
            await fa.titleInput.fill(`Delta2 ${t}`);
            const saved = pa.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
            await fa.formSaveButton.click();
            s.save = (await saved)?.status() ?? null;
            s.windowClosed = await fa.formFields.waitFor({state: 'hidden', timeout: 30_000}).then(() => true, () => false);
            await after('s4', s);
            s.requests = tr.stop();
            await snap(pa, 's4-created');
            s.arrows = [await pressArrow(pa, fa, `Alpha2 ${t}`), await pressArrow(pa, fa, `Delta2 ${t}`)];
        });
        // s5: "Delete" on an out-of-date page.
        await run('s5', async (s) => {
            await freshA();
            s.other = await otherCreates();
            const c = await openControls(fa, `Delta2 ${t}`);
            await noNotices(pa);
            const tr = traffic(pa);
            await fa.control(c, 'Delete').click();
            s.confirm = await confirmOk(pa, Q.del);
            await sleep(1500);
            await after('s5', s);
            s.requests = tr.stop();
            await snap(pa, 's5-deleted');
            s.arrows = [await pressArrow(pa, fa, `Alpha2 ${t}`), await pressArrow(pa, fa, B)];
            await freshA();
            s.afterReload = {listed: await listed(fa)};
        });
        // s6: control, a save on a page opened after the last form was created.
        await run('s6', async (s) => {
            await freshA();
            const c = await openControls(fa, B);
            await fa.control(c, 'Edit').click();
            await fa.titleInput.waitFor({state: 'visible', timeout: 30_000});
            await idle(pa);
            await noNotices(pa);
            const tr = traffic(pa);
            await fa.titleInput.fill(`Beta2 ${t}`);
            const saved = pa.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
            await fa.formSaveButton.click();
            s.save = (await saved)?.status() ?? null;
            s.windowClosed = await fa.formFields.waitFor({state: 'hidden', timeout: 30_000}).then(() => true, () => false);
            await after('s6', s);
            s.requests = tr.stop();
            await snap(pa, 's6-saved');
            s.arrows = [await pressArrow(pa, fa, `Beta2 ${t}`), await pressArrow(pa, fa, `Alpha2 ${t}`)];
            await freshA();
            s.afterReload = {listed: await listed(fa)};
        });
    } finally {
        delete o.at;
        record('inc1204-stale-facts', o);
        await two.close();
        await one.close();
    }

    // s7: the site administrator in two tabs of one browser.
    const p = {app: app.name, part: 'stale-admin', context: cp, crashes: [], dialogs: [], steps: {}};
    const br = await launch(app);
    const p1 = br.page;
    try {
        watch(p1, p, 'tab1');
        await signIn(p1, 'admin', {contextPath: cp});
        const s1 = new ReviewSettingsPage(p1, cp);
        p.at = 's7'; const s = {}; p.steps.s7 = s;
        await s1.goto('Review Forms'); await idle(p1);
        s.listedAtOpen = await listed(s1.forms);
        const p2 = await br.context.newPage();
        watch(p2, p, 'tab2');
        const s2 = new ReviewSettingsPage(p2, cp);
        await s2.goto('Review Forms'); await idle(p2);
        await s2.forms.createForm(`Gamma9 ${t}`); await idle(p2);
        record('inc1204-stale-s7-tab2', await screen(p2));
        await p1.bringToFront();
        const c = await openControls(s1.forms, `Alpha2 ${t}`);
        await s1.forms.control(c, 'Edit').click();
        await s1.forms.titleInput.waitFor({state: 'visible', timeout: 30_000});
        await idle(p1);
        const tr = traffic(p1);
        await s1.forms.titleInput.fill(`Alpha3 ${t}`);
        const saved = p1.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
        await s1.forms.formSaveButton.click();
        s.save = (await saved)?.status() ?? null;
        s.windowClosed = await s1.forms.formFields.waitFor({state: 'hidden', timeout: 30_000}).then(() => true, () => false);
        s.notices = await noticesWithin(p1);
        s.requests = tr.stop();
        s.listed = await listed(s1.forms);
        s.pageErrors = p.crashes.filter((x) => x.who === 'tab1').map((x) => `${x.kind}: ${x.text || x.status}`);
        record('inc1204-stale-s7-saved', await screen(p1));
        await shot(p1, 'inc1204-stale-s7-saved').catch(() => {});
        s.arrows = [await pressArrow(p1, s1.forms, `Alpha3 ${t}`), await pressArrow(p1, s1.forms, `Beta2 ${t}`)];
    } catch (e) {
        p.threw = flat(e.message, 500);
    } finally {
        delete p.at;
        record('inc1204-stale-admin-facts', p);
        await br.close();
    }
}

// ---------------------------------------------------------------------------------------------------
async function windowPart(app, ReviewSettingsPage) {
    const t = tag('u29i4');
    const U = {mg: `${t}mg`, au: `${t}au`, rv: `${t}rv`};
    const P = `Pform ${t}`, UF = `Uform ${t}`;
    await app.api.createContext({
        tag: t, context: {name: `INC1204 W ${t}`, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        users: [{username: U.mg, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: U.au, roles: ['author'], givenName: 'Ann', familyName: 'Author'},
            {username: U.rv, roles: ['externalReviewer'], givenName: 'Rex', familyName: 'Reviewer'}],
        reviewForms: [
            {title: {en: P}, description: {en: 'Pdesc form description'}, elements: [
                {question: {en: 'Q1 text question'}, description: {en: 'Q1 item description'}, type: 'textfield', required: true},
                {question: {en: 'Q2 radio question'}, type: 'radiobuttons', options: ['Yes', 'No']},
            ]},
            {title: {en: UF}, description: {en: 'Udesc'}, elements: [{question: {en: 'U1 question'}, type: 'textarea'}]},
        ],
    });
    const cp = t;
    await app.api.createSubmission({tag: `${t}s`, context: cp, submitter: U.au, title: `INC1204 in use ${t}`,
        decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: U.rv, status: 'accepted', reviewForm: UF}]}]});
    const o = {app: app.name, part: 'window', context: cp, crashes: [], dialogs: [], steps: {}};
    const {page, close} = await launch(app);
    watch(page, o, 'mg');
    let answer = 'accept';
    page.on('dialog', async (d) => {
        o.dialogs.push({at: o.at, type: d.type(), message: d.message(), answered: d.type() === 'beforeunload' ? 'accept' : answer});
        if (d.type() === 'beforeunload' || answer === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const snap = async (name) => { record(`inc1204-window-${name}`, await screen(page)); await shot(page, `inc1204-window-${name}`).catch(() => {}); };
    const settings = new ReviewSettingsPage(page, cp);
    const f = settings.forms;
    const win = () => f.formWindow();
    const dialogsAt = (step) => o.dialogs.filter((d) => d.at === step).map((d) => `${d.type}: ${d.message} (${d.answered})`);
    const isOpen = async () => f.windowHeading().isVisible().catch(() => false);
    const tabState = async () => {
        const out = {};
        for (const n of ['Review Form', 'Form Items', 'Preview Form']) {
            const tb = f.windowTab(n);
            out[n] = {count: await tb.count(), selected: await tb.getAttribute('aria-selected').catch(() => null),
                disabled: await tb.evaluate((el) => (el.closest('li') || el).className.includes('ui-state-disabled') || el.getAttribute('aria-disabled') === 'true').catch(() => null)};
        }
        return out;
    };
    /** Press the row's "Edit" alone (its arrow first only when the controls are not open). */
    const pressEdit = async (title) => {
        const r = {};
        let sent = 0;
        const onReq = (x) => { if (x.url().includes('edit-review-form')) sent++; };
        page.on('request', onReq);
        const row = f.row(title).first();
        const controls = row.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]');
        r.controlsAlreadyOpen = await controls.isVisible().catch(() => false);
        const c = r.controlsAlreadyOpen ? controls : await openControls(f, title);
        await f.control(c, 'Edit').click();
        r.opened = await f.windowHeading().waitFor({state: 'visible', timeout: 10_000}).then(() => true, () => false);
        if (r.opened) { await f.titleInput.waitFor({state: 'visible', timeout: 30_000}); await idle(page); }
        page.off('request', onReq);
        r.heading = r.opened ? flat(await f.windowHeading().innerText(), 60) : null;
        r.requests = sent;
        return r;
    };
    const closeBtn = () => win().getByRole('button', {name: /^Close/}).first();
    const gone = async (ms = 8000) => f.windowHeading().waitFor({state: 'hidden', timeout: ms}).then(() => true, () => false);
    const step = async (name, fn) => {
        o.at = name;
        const s = {};
        o.steps[name] = s;
        try { await fn(s); } catch (e) {
            s.threw = flat(e.message, 500);
            await snap(`${name}-threw`).catch(() => {});
            answer = 'accept';
            if (await isOpen()) { await win().getByRole('link', {name: 'Cancel', exact: true}).click().catch(() => {}); await gone(); }
        }
        s.dialogs = dialogsAt(name);
        await pastLegacyModalCleanup(page);
    };
    try {
        await signIn(page, U.mg, {contextPath: cp});
        await settings.goto('Review Forms'); await idle(page);
        await snap('list');
        o.listed = await listed(f);
        o.rowControls = {P: (await pressArrow(page, f, P)).controlLinks, U: (await pressArrow(page, f, UF)).controlLinks};

        await step('w1-edit', async (s) => {
            s.edit = await pressEdit(P);
            s.tabs = await tabState();
            s.reviewFormTab = {title: await f.titleInput.inputValue(), save: await f.formSaveButton.count(),
                cancel: await win().getByRole('link', {name: 'Cancel', exact: true}).count()};
            await snap('w1-review-form');
            await f.openWindowTab('Form Items'); await idle(page);
            s.items = (await f.itemRows().allInnerTexts()).map((x) => flat(x, 80));
            await snap('w1-form-items');
            await f.openWindowTab('Preview Form'); await idle(page);
            await f.previewForm.waitFor({state: 'visible', timeout: 30_000});
            s.preview = {text: flat(await f.previewForm.innerText(), 600),
                order: await f.previewForm.evaluate((form) => {
                    const out = [];
                    const walk = (n) => {
                        if (n.nodeType === 3) { const x = n.textContent.replace(/\s+/g, ' ').trim(); if (x) out.push(`T:${x}`); return; }
                        if (n.nodeType !== 1) return;
                        if (n.getClientRects().length === 0 && n.tagName !== 'INPUT') return;
                        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(n.tagName)) { if (n.type !== 'hidden') out.push(`C:${n.tagName.toLowerCase()}${n.type ? `/${n.type}` : ''}`); return; }
                        if (n.tagName === 'SPAN' && n.classList.contains('req')) { out.push(`REQ:${n.textContent.trim()}`); return; }
                        n.childNodes.forEach(walk);
                    };
                    walk(form);
                    return out.slice(0, 40);
                }),
                buttons: (await win().getByRole('button').allInnerTexts()).map((x) => flat(x, 30))};
            await snap('w1-preview-form');
            let sent = 0;
            const onReq = (x) => { if (x.method() !== 'GET' || x.url().includes('$$$call$$$')) sent++; };
            page.on('request', onReq);
            const box = f.previewForm.locator('input[type="text"]').first();
            await box.fill('typed answer');
            s.preview.typed = await box.inputValue();
            await f.previewRadio('Yes').check().catch((e) => { s.preview.radioErr = flat(e.message, 120); });
            s.preview.radioChecked = await f.previewRadio('Yes').isChecked().catch(() => null);
            await sleep(2000);
            page.off('request', onReq);
            s.preview.requestsWhileTyping = sent;
            await closeBtn().click();
            s.closed = await gone();
        });
        await step('w2-close-then-edit', async (s) => {
            s.edit1 = await pressEdit(P);
            await closeBtn().click();
            s.closed = await gone();
            await pastLegacyModalCleanup(page); await sleep(300);
            s.edit2 = await pressEdit(P);
            await closeBtn().click();
            await gone();
        });
        await step('w3-escape-then-edit', async (s) => {
            await pastLegacyModalCleanup(page); await sleep(300);
            s.edit1 = await pressEdit(P);
            await f.windowHeading().click();
            await page.keyboard.press('Escape');
            s.closed = await gone();
            await pastLegacyModalCleanup(page); await sleep(300);
            s.edit2 = await pressEdit(P);
            await closeBtn().click();
            await gone();
        });
        await step('w4-save', async (s) => {
            await pastLegacyModalCleanup(page); await sleep(300);
            s.edit1 = await pressEdit(P);
            await noNotices(page);
            const tr = traffic(page);
            await f.titleInput.fill(`Pnew ${t}`);
            const saved = page.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
            await f.formSaveButton.click();
            s.save = (await saved)?.status() ?? null;
            s.closed = await gone(15_000);
            s.notices = await noticesWithin(page);
            s.requests = tr.stop();
            s.listedAtOnce = await listed(f);
            await snap('w4-saved');
            await pastLegacyModalCleanup(page); await sleep(300);
            s.edit2 = await pressEdit(`Pnew ${t}`);
            s.edit2.title = await f.titleInput.inputValue();
            await closeBtn().click();
            await gone();
            await settings.reloadAndOpen('Review Forms'); await idle(page);
            s.listedAfterReload = await listed(f);
            await snap('w4-reloaded');
        });
        const PN = `Pnew ${t}`;
        await step('w5-preview-free', async (s) => {
            const c = await openControls(f, PN);
            await f.control(c, 'Preview').click();
            s.opened = await f.windowHeading().waitFor({state: 'visible', timeout: 15_000}).then(() => true, () => false);
            await idle(page);
            s.heading = flat(await f.windowHeading().innerText(), 60);
            s.tabs = await tabState();
            await snap('w5-preview-free');
            await f.windowTab('Review Form').click();
            await sleep(1500);
            s.afterReviewFormPress = {tabs: await tabState(), titleShown: await f.titleInput.isVisible().catch(() => false)};
            await closeBtn().click();
            await gone();
        });
        await step('w6-preview-in-use', async (s) => {
            await pastLegacyModalCleanup(page);
            const c = await openControls(f, UF);
            s.controls = (await c.getByRole('link').allInnerTexts()).map((x) => flat(x, 30));
            await f.control(c, 'Preview').click();
            s.opened = await f.windowHeading().waitFor({state: 'visible', timeout: 15_000}).then(() => true, () => false);
            await idle(page);
            s.heading = flat(await f.windowHeading().innerText(), 60);
            s.tabs = await tabState();
            await snap('w6-preview-in-use');
            for (const n of ['Review Form', 'Form Items']) {
                let sent = 0;
                const onReq = (x) => { if (x.url().includes('$$$call$$$')) sent++; };
                page.on('request', onReq);
                await f.pressGreyedWindowTab(n);
                await sleep(1500);
                page.off('request', onReq);
                s[`press ${n}`] = {tabs: await tabState(), requests: sent, previewVisible: await f.previewForm.isVisible().catch(() => false)};
            }
            await closeBtn().click();
            await gone();
        });
        // 13a
        const changeTitle = async (to) => { await f.titleInput.fill(to); await f.titleInput.blur(); };
        await step('w7-formitems-then-close', async (s) => {
            s.edit = await pressEdit(PN);
            await changeTitle(`${PN} draft`);
            answer = 'accept';
            await f.windowTab('Form Items').click();
            await sleep(2000);
            s.afterFormItems = {tabs: await tabState(), dialogs: dialogsAt('w7-formitems-then-close').length};
            await closeBtn().click();
            s.closed = await gone();
            s.dialogCount = dialogsAt('w7-formitems-then-close').length;
        });
        await step('w8-formitems-reviewform-close', async (s) => {
            s.edit = await pressEdit(PN);
            await changeTitle(`${PN} draft`);
            await f.windowTab('Form Items').click();
            await sleep(2000);
            await f.windowTab('Review Form').click();
            await f.titleInput.waitFor({state: 'visible', timeout: 15_000});
            await idle(page);
            s.titleShown = await f.titleInput.inputValue();
            const n = dialogsAt('w8-formitems-reviewform-close').length;
            await closeBtn().click();
            s.closed = await gone();
            s.dialogsOnClose = dialogsAt('w8-formitems-reviewform-close').length - n;
        });
        await step('w9-close-changed', async (s) => {
            s.edit = await pressEdit(PN);
            await changeTitle(`${PN} draft`);
            answer = 'dismiss';
            await closeBtn().click();
            await sleep(2000);
            s.dismissed = {open: await isOpen(), title: await f.titleInput.inputValue().catch(() => null)};
            await snap('w9-dismissed');
            answer = 'accept';
            await closeBtn().click();
            s.closed = await gone();
        });
        await step('w10-cancel', async (s) => {
            s.edit = await pressEdit(PN);
            await win().getByRole('link', {name: 'Cancel', exact: true}).click();
            s.unchangedClosed = await gone();
            await pastLegacyModalCleanup(page); await sleep(300);
            s.edit2 = await pressEdit(PN);
            await changeTitle(`${PN} draft`);
            await win().getByRole('link', {name: 'Cancel', exact: true}).click();
            s.changedClosed = await gone();
        });
        await step('w11-escape-changed-heading', async (s) => {
            s.edit = await pressEdit(PN);
            await changeTitle(`${PN} draft`);
            await f.windowHeading().click();
            answer = 'accept';
            await page.keyboard.press('Escape');
            s.closed = await gone();
        });
        await step('w12-escape-changed-english-box', async (s) => {
            s.edit = await pressEdit(PN);
            await f.titleInput.fill(`${PN} draft`);
            await f.titleInput.press('Escape');
            await sleep(3000);
            s.open = await isOpen();
            if (s.open) { await win().getByRole('link', {name: 'Cancel', exact: true}).click(); await gone(); }
        });
        await step('w12b-escape-english-box-after-tab', async (s) => {
            s.edit = await pressEdit(PN);
            await f.titleInput.fill(`${PN} draft`);
            await f.titleInput.press('Tab');
            await f.titleInput.focus();
            s.focused = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'));
            await page.keyboard.press('Escape');
            await sleep(3000);
            s.open = await isOpen();
            if (s.open) { await win().getByRole('link', {name: 'Cancel', exact: true}).click(); await gone(); }
        });
        for (const [name, changed] of [['w13-escape-french-box-changed', true], ['w14-escape-french-box-unchanged', false]]) {
            await step(name, async (s) => {
                s.edit = await pressEdit(PN);
                if (changed) await f.titleInput.fill(`${PN} draft`);
                else await f.titleInput.focus();
                await f.titleInput.press('Tab');
                s.focused = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'));
                await page.keyboard.press('Escape');
                await sleep(4000);
                s.open = await isOpen();
                await snap(`${name}`);
                if (s.open) { await win().getByRole('link', {name: 'Cancel', exact: true}).click(); await gone(); }
            });
        }
        await step('w15-escape-unchanged-heading', async (s) => {
            s.edit = await pressEdit(PN);
            await f.windowHeading().click();
            await page.keyboard.press('Escape');
            s.closed = await gone();
        });
        await step('w16-leave-page-changed', async (s) => {
            s.edit = await pressEdit(PN);
            await changeTitle(`${PN} draft`);
            await page.goto(app.url(`/index.php/${cp}/management/settings/website`));
            await idle(page);
            s.url = page.url().replace(/^https?:\/\/[^/]+/, '');
        });
        await step('w17-nothing-saved', async (s) => {
            await settings.goto('Review Forms'); await idle(page);
            s.listed = await listed(f);
            const e = await pressEdit(PN);
            s.reopenedTitle = e.opened ? await f.titleInput.inputValue() : null;
            await snap('w17-reopened');
            await closeBtn().click();
            await gone();
        });
    } finally {
        delete o.at;
        record('inc1204-window-facts', o);
        await close();
    }
}

// ---------------------------------------------------------------------------------------------------
// esc1: Escape with the cursor in "Title" on a one-language context (the other end of the
// form-language axis of Rule 13a's Escape sentence).
async function escOneLanguage(app, ReviewSettingsPage) {
    const t = tag('u29i4');
    const mg = `${t}mg`, F = `Eform ${t}`;
    await app.api.createContext({tag: t, context: {name: `INC1204 E ${t}`},
        users: [{username: mg, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}],
        reviewForms: [{title: {en: F}, description: {en: 'Edesc'}}]});
    const o = {app: app.name, part: 'esc1', context: t, crashes: [], dialogs: [], steps: {}};
    const {page, close} = await launch(app);
    watch(page, o, 'mg');
    page.on('dialog', async (d) => { o.dialogs.push({at: o.at, type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const settings = new ReviewSettingsPage(page, t);
    const f = settings.forms;
    const isOpen = async () => f.windowHeading().isVisible().catch(() => false);
    try {
        await signIn(page, mg, {contextPath: t});
        await settings.goto('Review Forms'); await idle(page);
        for (const [name, how] of [['e1-title-changed', 'fill'], ['e2-title-changed-blurred-refocused', 'tab'], ['e3-title-unchanged', 'focus'], ['e4-heading-changed', 'heading']]) {
            o.at = name;
            const s = {};
            o.steps[name] = s;
            await pastLegacyModalCleanup(page); await sleep(300);
            const c = await openControls(f, F);
            await f.control(c, 'Edit').click();
            await f.titleInput.waitFor({state: 'visible', timeout: 30_000}); await idle(page);
            s.titleBoxes = await f.formFields.locator('input[name^="title["]').count();
            if (how === 'fill') await f.titleInput.fill(`${F} draft`);
            if (how === 'tab') { await f.titleInput.fill(`${F} draft`); await f.titleInput.press('Tab'); await f.titleInput.focus(); }
            if (how === 'focus') await f.titleInput.focus();
            if (how === 'heading') { await f.titleInput.fill(`${F} draft`); await f.titleInput.blur(); await f.windowHeading().click(); }
            s.focused = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('name') || document.activeElement.tagName));
            await page.keyboard.press('Escape');
            await sleep(3000);
            s.open = await isOpen();
            s.dialogs = o.dialogs.filter((d) => d.at === name).map((d) => `${d.type}: ${d.message}`);
            record(`inc1204-esc1-${name}`, await screen(page));
            if (s.open) { await f.formWindow().getByRole('link', {name: 'Cancel', exact: true}).click(); await f.windowHeading().waitFor({state: 'hidden', timeout: 8000}).catch(() => {}); }
        }
    } finally {
        delete o.at;
        record('inc1204-esc1-facts', o);
        await close();
    }
}

// ---------------------------------------------------------------------------------------------------
async function copyStale(app, ReviewSettingsPage) {
    const t = tag('u29i4');
    const mg = `${t}mg`, ed = `${t}ed`, A = `Alpha ${t}`, B = `Beta ${t}`;
    await app.api.createContext({tag: t, context: {name: `INC1204 C ${t}`},
        users: [{username: mg, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'}, {username: ed, roles: ['editor'], givenName: 'Ed', familyName: 'Editor'}],
        reviewForms: [{title: {en: A}}, {title: {en: B}}]});
    const o = {app: app.name, part: 'copy', context: t, crashes: [], dialogs: [], steps: {}};
    const one = await launch(app), two = await launch(app);
    const pa = one.page, pb = two.page;
    watch(pa, o, 'A');
    pa.on('dialog', async (d) => { o.dialogs.push({at: o.at, type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const sa = new ReviewSettingsPage(pa, t), sb = new ReviewSettingsPage(pb, t);
    const f = sa.forms;
    const s = {};
    o.steps.copy = s;
    o.at = 'copy';
    try {
        await signIn(pa, mg, {contextPath: t});
        await signIn(pb, ed, {contextPath: t});
        await sa.goto('Review Forms'); await idle(pa);
        await sb.goto('Review Forms'); await idle(pb);
        await sb.forms.createForm(`Gamma ${t}`); await idle(pb);
        const c = await openControls(f, B);
        await f.control(c, 'Copy').click();
        s.confirm = await confirmOk(pa, Q.copy);
        await sleep(2500);
        s.listed = await listed(f);
        s.dom = await gridDom(f);
        s.copyActive = await f.activeBox(f.row(B).first()).isChecked().catch(() => null);
        record('inc1204-copy-copied', await screen(pa));
        await shot(pa, 'inc1204-copy-copied').catch(() => {});
        // the controls line left open above the rows: its "Edit"
        const openLine = f.grid.locator('tr.row_controls:visible').first();
        s.openLineLinks = (await openLine.getByRole('link').allInnerTexts().catch(() => [])).map((x) => flat(x, 30));
        if (s.openLineLinks.length) {
            await openLine.getByRole('link', {name: 'Edit', exact: true}).click();
            s.openLineEdit = {opened: await f.windowHeading().waitFor({state: 'visible', timeout: 10_000}).then(() => true, () => false)};
            if (s.openLineEdit.opened) {
                await f.titleInput.waitFor({state: 'visible', timeout: 20_000}).catch(() => {});
                s.openLineEdit.title = await f.titleInput.inputValue().catch(() => null);
                s.openLineEdit.heading = flat(await f.windowHeading().innerText(), 40);
                record('inc1204-copy-open-line-edit', await screen(pa));
                await f.formWindow().getByRole('button', {name: /^Close/}).first().click();
                await f.windowHeading().waitFor({state: 'hidden', timeout: 8000}).catch(() => {});
                await pastLegacyModalCleanup(pa);
            }
        }
        // the copy's own arrow (the first row) and the original's
        s.arrows = [await pressArrow(pa, f, B, 0), await pressArrow(pa, f, A)];
        await sa.goto('Review Forms'); await idle(pa);
        s.afterReload = {listed: await listed(f), firstBetaActive: await f.activeBox(f.row(B).nth(0)).isChecked(), secondBetaActive: await f.activeBox(f.row(B).nth(1)).isChecked()};
        record('inc1204-copy-reloaded', await screen(pa));
    } catch (e) {
        s.threw = flat(e.message, 500);
    } finally {
        delete o.at;
        record('inc1204-copy-facts', o);
        await two.close();
        await one.close();
    }
}
