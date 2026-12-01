// U29 claim check cc1201, chunk I1201 (incidental: A18 "the row's first Edit after a Close opens
// nothing" not reproduced for a person). Spec lines: Rule 13 (333-337), scenario 6's note (702-704),
// register A18 (1315-1322) with footnote f-a18, Coverage's A18 item.
//
// Drives Settings › Workflow › "Review" › "Review Forms" on the dataset fleet (journal or press
// `publicknowledge`, PKP's default test dataset), OJS and OMP; OPS has no review forms (a read-only
// control: its Workflow settings are read for a "Review" tab). Each run creates its own scratch form
// "Method check <tag>" per user (the fleet is a reset dataset copy this chunk alone drives).
//
// PART (default all):
//   walk     the page's own animations (the kit's disable-motion style stripped after each load, as
//            the reporter's walk does); signed in as `rvaca` (Journal manager) and `admin` (Site
//            administrator); seven closes in a row, each followed by a press of the row's "Edit" as
//            soon as the window is gone (a per-frame wait): "Close" plain x3, "Close" after "Form
//            Items", "Close" after a changed "Title" (the question gone on), Escape, "Save" (title
//            changed: notice and list read at once and after a reload); then a fresh visit.
//            One plain close carries a per-frame timeline (the link's href, the window's visibility,
//            what sits on top of the "Edit" link).
//   early    the page's own animations, `rvaca`: "Edit" pressed with the mouse at its place on the
//            page 0, 150, 300, 450 and 650 ms after "Close" is pressed, i.e. before the window is gone.
//   control  the kit's cut animations (motion style left), `rvaca`: the same seven closes, pressing
//            as soon as the window is gone: the test-only dead press.
//   twotab   two sessions on one list: page A (`rvaca`) open while `admin` creates a form in a second
//            browser; A then saves its own form's "Title" (control: the same save before). Records the
//            page error, the row and its "Settings" controls, and the list after a reload.
//   exits    the window's "Cancel" (unchanged, then a changed "Title") and Escape with a changed
//            "Title" (focus moved by Tab into the "(French)" "Title" box, then focus on the window's
//            heading), each followed by "Edit" as soon as the window is gone; the title after a reload.
//   ops      OPS only: Settings › Workflow tab names as `admin` (read-only control).
//
// Reuses the reporter's helpers: shared/playwright/checks/issues/review-form-edit-opens-every-other-time/lib.js
// Run twice, r1 then r2, ONE AFTER THE OTHER: two runs at once on one list make each other's "Save"
// throw (the twotab finding). Dataset fleet U29-cc1201 (npm run fleet-prep -- --feature U29-cc1201
// --dataset 4 --reset):
//   bin/app-lock.sh shared ojs,omp,ops -- env PROBE_NOTES_FEATURE=U29 PROBE_FEATURE=U29-cc1201 \
//     PROBE_AGENT=cc1201 PROBE_RUN=r1 node bin/probe.js all shared/playwright/checks/U29/I1201/u29-i1201.js
// (PART=<part> for one part; facts of the twotab part are i1201-twotab-facts-<run>-<app>.json.)
// Facts: .reports/U29-cc1201/cc1201/i1201-<part>-<user>-facts-<run>-<app>.json (record()), snapshots
// i1201-<part>-<user>-<step>-<run>-<app>.json/.png. No file is read by another script.
const {forEachApp, launch, signIn, screen, shot, record, idle, tag} = require('../../../probe');
const L = require('../../issues/review-form-edit-opens-every-other-time/lib.js');

const PART = process.env.PART || 'all';
const RUN = process.env.PROBE_RUN || '';
const want = (p) => PART === 'all' || PART === p;

/** Wait, frame by frame, until no dialog carrying the form window is visible (a person's "gone"). */
async function windowGone(page, timeout = 30_000) {
    const t0 = Date.now();
    await page.waitForFunction(() => {
        const ds = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.querySelector('#editReviewFormTabs, form#reviewFormForm'));
        return ds.every((d) => {
            if (!d.isConnected) return true;
            const r = d.getBoundingClientRect();
            const vis = d.checkVisibility ? d.checkVisibility({opacityProperty: true, visibilityProperty: true}) : d.offsetParent !== null;
            return !vis || r.width === 0 || r.left >= window.innerWidth;
        });
    }, null, {polling: 'raf', timeout});
    return Date.now() - t0;
}

/** Start a per-frame timeline in the page: Edit link href, form window visible, element on top of Edit. */
async function startTimeline(page, rowTitle) {
    await page.evaluate((title) => {
        const out = [];
        window.__u29tl = out;
        const t0 = performance.now();
        const findLink = () => {
            const row = [...document.querySelectorAll('tr.gridRow')].find((r) => r.innerText.includes(title));
            if (!row) return null;
            let n = row.nextElementSibling;
            while (n && !n.classList.contains('row_controls')) n = n.nextElementSibling;
            return n ? [...n.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Edit') : null;
        };
        let last = '';
        const tick = () => {
            const t = Math.round(performance.now() - t0);
            const a = findLink();
            const ds = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.querySelector('#editReviewFormTabs, form#reviewFormForm'));
            const win = ds.some((d) => {
                const r = d.getBoundingClientRect();
                const vis = d.checkVisibility ? d.checkVisibility({opacityProperty: true, visibilityProperty: true}) : true;
                return vis && r.width > 0 && r.left < window.innerWidth;
            });
            let top = null;
            if (a) {
                const r = a.getBoundingClientRect();
                const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                top = el === a || (el && a.contains(el)) ? 'Edit' : el ? `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')}` : 'none';
            }
            const href = a ? (a.getAttribute('href') === '#' ? '#' : 'url') : 'nolink';
            const state = `${href}|${win}|${top}`;
            if (state !== last) { out.push({t, href, window: win, onTop: top}); last = state; }
            if (t < 3000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }, rowTitle);
}
const readTimeline = (page) => page.evaluate(() => window.__u29tl || null);

/** Press the row's "Edit" (that control alone) and wait up to `wait` for the form window. */
async function pressEdit(page, forms, title, {wait = 10_000} = {}) {
    let sent = 0;
    const onReq = (r) => { if (r.url().includes('edit-review-form')) sent++; };
    page.on('request', onReq);
    const controls = await L.controlsOf(forms, title);
    const link = forms.control(controls, 'Edit');
    const hrefBefore = await link.getAttribute('href').catch(() => null);
    await link.click();
    const opened = await forms.windowHeading().waitFor({state: 'visible', timeout: wait}).then(() => true, () => false);
    if (opened) await idle(page);
    page.off('request', onReq);
    return {
        opened,
        hrefBefore: hrefBefore === '#' ? '#' : hrefBefore ? 'url' : null,
        heading: opened ? L.flat(await forms.windowHeading().innerText().catch(() => null), 80) : null,
        requestsSent: sent,
    };
}

/** One way of leaving the open form window. Returns what it did; the window is then gone. */
async function leave(page, forms, way, o) {
    const win = forms.formWindow();
    const t0 = Date.now();
    const r = {way};
    if (way === 'formItems') {
        await forms.openWindowTab('Form Items');
        await idle(page);
        await win.getByRole('button', {name: /^Close/}).first().click();
    } else if (way === 'titleChanged') {
        await forms.titleInput.fill(`${o.title} draft`);
        await forms.titleInput.press('Tab');
        await win.getByRole('button', {name: /^Close/}).first().click();
    } else if (way === 'escape') {
        await page.keyboard.press('Escape');
    } else if (way === 'save') {
        o.savedTitle = `${o.title} s`;
        await forms.titleInput.fill(o.savedTitle);
        const notice = page.getByText('Your changes have been saved.').first();
        const resp = page.waitForResponse((x) => x.url().includes('/update-review-form') && x.request().method() === 'POST', {timeout: 30_000}).catch(() => null);
        await forms.formSaveButton.click();
        r.http = (await resp)?.status() ?? null;
        r.gone = await windowGone(page);
        r.noticeSeen = await notice.waitFor({state: 'visible', timeout: 5000}).then(() => true, () => false);
        r.rowUpdatedAtOnce = await forms.row(o.savedTitle).count();
        r.ms = Date.now() - t0;
        return r;
    } else {
        await win.getByRole('button', {name: /^Close/}).first().click();
    }
    r.gone = await windowGone(page, 15_000).catch(() => null);
    if (r.gone === null && way === 'escape') {
        r.escapeClosed = false;
        await win.getByRole('button', {name: /^Close/}).first().click();
        r.gone = await windowGone(page);
    } else if (way === 'escape') r.escapeClosed = true;
    r.ms = Date.now() - t0;
    return r;
}

const WAYS = ['plain', 'plain', 'plain', 'formItems', 'titleChanged', 'escape', 'save'];

async function chain(app, part, user, motion) {
    const label = `i1201-${part}-${user}`;
    const o = {app: app.name, part, user, motion, run: RUN, dialogs: [], steps: []};
    const {page, close} = await launch(app);
    page.on('dialog', async (d) => {
        o.dialogs.push({type: d.type(), message: d.message(), at: o.at || null});
        await d.accept().catch(() => {});
    });
    const snap = async (name) => { record(`${label}-${name}`, await screen(page)); await shot(page, `${label}-${name}`).catch(() => {}); };
    let forms;
    const visit = async () => {
        forms = await L.openReviewForms(page, app);
        o.motionStylesRemoved = motion ? await L.restoreMotion(page) : 0;
    };
    try {
        await signIn(page, user);
        await visit();
        await snap('list');
        o.title = `Method check ${tag('u29cc1201')}`;
        await L.createForm(page, forms, o.title);
        o.at = 'open0';
        const first = await pressEdit(page, forms, o.title);
        o.steps.push({step: 'open0', ...first});
        await snap('window');
        for (let i = 0; i < WAYS.length; i++) {
            const way = WAYS[i];
            o.at = `${i}-${way}`;
            if (i === 0) await startTimeline(page, o.title);
            const left = await leave(page, forms, way, o);
            const rowTitle = o.savedTitle || o.title;
            const p = await pressEdit(page, forms, rowTitle);
            const s = {step: i, ...left, press: p};
            if (i === 0) s.timeline = await readTimeline(page);
            if (!p.opened) {
                await snap(`${i}-${way}-dead`);
                s.second = await pressEdit(page, forms, rowTitle);
            }
            if (i === 0 || way === 'save') await snap(`${i}-${way}-after`);
            o.steps.push(s);
            console.log(`[${label} ${app.name}] ${i} ${way}`, JSON.stringify({...s, timeline: undefined}).slice(0, 600));
            // The next way starts from the window this press opened.
            if (!(await forms.formWindow().isVisible().catch(() => false))) {
                o.steps.push({step: `${i}-reopen`, ...(await pressEdit(page, forms, rowTitle))});
            }
        }
        await forms.closeWindow();
        // The save's outcome after a reload.
        await page.reload();
        await visit();
        o.afterReload = {savedRow: await forms.row(o.savedTitle).count(), draftRow: await forms.row(`${o.title} draft`).count()};
        await snap('reloaded');
        o.at = 'fresh';
        o.fresh = await pressEdit(page, forms, o.savedTitle);
        o.fresh.title = await forms.titleInput.inputValue({timeout: 10_000}).catch(() => null);
        if (o.fresh.opened) await forms.closeWindow();
    } catch (e) {
        o.threw = L.flat(e.message, 500);
        await snap('threw').catch(() => {});
    } finally {
        delete o.at;
        record(`${label}-facts`, o);
        await idle(page).catch(() => {});
        await close();
    }
    return o;
}

/** Presses during the slide-out: "Edit" pressed with the mouse at its place `delay` ms after "Close". */
async function early(app) {
    const label = 'i1201-early-rvaca';
    const o = {app: app.name, part: 'early', user: 'rvaca', run: RUN, dialogs: [], tries: []};
    const {page, close} = await launch(app);
    page.on('dialog', async (d) => { o.dialogs.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    let forms;
    try {
        await signIn(page, 'rvaca');
        forms = await L.openReviewForms(page, app);
        o.motionStylesRemoved = await L.restoreMotion(page);
        o.title = `Method check ${tag('u29cc1201')}`;
        await L.createForm(page, forms, o.title);
        const controls = await L.controlsOf(forms, o.title);
        // A CSS locator: role reads behind an open window return nothing (patterns.md pitfall 6).
        const link = controls.locator('a').filter({hasText: /^\s*Edit\s*$/}).first();
        for (const delay of [0, 150, 300, 450, 650, 0, 150, 300, 450, 650]) {
            if (!(await forms.formWindow().isVisible().catch(() => false))) {
                const op = await pressEdit(page, forms, o.title);
                if (!op.opened) { o.tries.push({delay, setupOpenFailed: op}); continue; }
            }
            await page.waitForTimeout(600); // the window settled before "Close"
            const box = await link.boundingBox();
            let sent = 0;
            const onReq = (r) => { if (r.url().includes('edit-review-form')) sent++; };
            page.on('request', onReq);
            await startTimeline(page, o.title);
            await forms.formWindow().getByRole('button', {name: /^Close/}).first().click();
            const tClose = Date.now();
            if (delay) await page.waitForTimeout(delay);
            const at = await page.evaluate(([x, y]) => {
                const el = document.elementFromPoint(x, y);
                return el ? `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')}|${el.textContent.trim().slice(0, 20)}` : null;
            }, [box.x + box.width / 2, box.y + box.height / 2]);
            const hrefAtPress = await link.getAttribute('href').catch(() => null);
            await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
            const pressedAfterMs = Date.now() - tClose;
            await windowGone(page, 5000).catch(() => {});
            const opened = await forms.windowHeading().waitFor({state: 'visible', timeout: 6000}).then(() => true, () => false);
            if (opened) await idle(page);
            page.off('request', onReq);
            const t = {delay, pressedAfterMs, onTopAtPress: at, hrefAtPress: hrefAtPress === '#' ? '#' : 'url', opened, requestsSent: sent,
                timeline: await readTimeline(page)};
            o.tries.push(t);
            console.log(`[${label} ${app.name}]`, JSON.stringify({...t, timeline: undefined}));
            if (!opened) { record(`${label}-d${delay}-dead`, await screen(page)); }
        }
        if (await forms.formWindow().isVisible().catch(() => false)) await forms.closeWindow();
    } catch (e) {
        o.threw = L.flat(e.message, 500);
    } finally {
        record(`${label}-facts`, o);
        await idle(page).catch(() => {});
        await close();
    }
}

/**
 * Two sessions on one list (seen by chance in the r1/r2 runs, which shared the journal): page A
 * (`rvaca`) holds "Review Forms" open; a second manager (`admin`, own browser) creates a form there;
 * page A then edits its own form's "Title" and presses "Save". Control first: the same save on page A
 * before the other form exists.
 */
async function twotab(app) {
    const label = 'i1201-twotab';
    const o = {app: app.name, part: 'twotab', run: RUN, dialogs: []};
    const A = await launch(app);
    const B = await launch(app, {record: false});
    const page = A.page;
    page.on('dialog', async (d) => { o.dialogs.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const errors = [];
    page.on('pageerror', (e) => errors.push({at: o.at || null, text: L.flat(e.message, 200)}));
    const snap = async (name) => { record(`${label}-${name}`, await screen(page)); await shot(page, `${label}-${name}`).catch(() => {}); };
    const saveOnA = async (forms, from, to) => {
        await pressEdit(page, forms, from);
        await forms.titleInput.fill(to);
        const fetchRow = page.waitForResponse((x) => x.url().includes('/fetch-row'), {timeout: 15_000}).catch(() => null);
        await forms.formSaveButton.click();
        await windowGone(page).catch(() => {});
        const fr = await fetchRow;
        await idle(page);
        await page.waitForTimeout(1500);
        const row = forms.row(to).first();
        const r = {fetchRow: fr ? fr.status() : null, rowsWithNewTitle: await forms.row(to).count(), rowsWithOldTitle: await forms.row(from).count(),
            noticeOnScreen: await page.getByText('Your changes have been saved.').count()};
        // The row's controls, through its "Settings" toggle as a person opens them.
        const controls = row.locator('xpath=following-sibling::tr[1]');
        r.nextRowIsControls = await controls.evaluate((el) => el.classList.contains('row_controls')).catch(() => null);
        const toggle = row.locator('a.show_extras, a.hide_extras').first();
        r.toggle = await toggle.count() ? L.flat(await toggle.innerText().catch(() => ''), 40) : null;
        r.controlsVisibleBefore = await row.locator('xpath=following-sibling::tr[contains(@class,"row_controls")][1]').isVisible().catch(() => false);
        if (!r.controlsVisibleBefore && r.toggle !== null) {
            await toggle.click().catch((e) => { r.toggleClick = L.flat(e.message, 120); });
            await page.waitForTimeout(1000);
        }
        const ctl = row.locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]');
        r.controlsVisibleAfterToggle = await ctl.isVisible().catch(() => false);
        r.editInControls = await ctl.getByRole('link', {name: 'Edit', exact: true}).count().catch(() => 0);
        return r;
    };
    try {
        await signIn(page, 'rvaca');
        let forms = await L.openReviewForms(page, app);
        o.titleA = `Method check ${tag('u29cc1201')}`;
        await L.createForm(page, forms, o.titleA);
        o.at = 'control';
        o.control = await saveOnA(forms, o.titleA, `${o.titleA} c`);
        o.control.errors = errors.splice(0).length;
        await snap('control');
        o.at = 'other';
        await signIn(B.page, 'admin');
        const formsB = await L.openReviewForms(B.page, app);
        o.titleB = `Method check ${tag('u29cc1201')}`;
        await L.createForm(B.page, formsB, o.titleB);
        o.otherRowsOnA = await forms.row(o.titleB).count();
        o.at = 'after';
        o.after = await saveOnA(forms, `${o.titleA} c`, `${o.titleA} d`);
        o.after.errors = errors.splice(0);
        await snap('after');
        o.at = 'reload';
        await page.reload();
        forms = await L.openReviewForms(page, app);
        o.reload = {rowA: await forms.row(`${o.titleA} d`).count(), rowB: await forms.row(o.titleB).count()};
        const p = await pressEdit(page, forms, `${o.titleA} d`);
        o.reload.editOpens = p.opened;
        o.reload.title = await forms.titleInput.inputValue({timeout: 10_000}).catch(() => null);
        await snap('reloaded');
        if (p.opened) await forms.closeWindow();
    } catch (e) {
        o.threw = L.flat(e.message, 500);
        await snap('threw').catch(() => {});
    } finally {
        delete o.at;
        o.errorsLeft = errors;
        record(`${label}-facts`, o);
        await idle(page).catch(() => {});
        await B.close();
        await A.close();
    }
}

/**
 * The form window's other ways out, which the spec does not name: its "Cancel" (next to "Save" on
 * "Review Form") unchanged and with a changed "Title", and Escape with a changed "Title". The page's
 * own animations; after each, "Edit" pressed as soon as the window is gone; the title read after a
 * reload.
 */
async function otherExits(app) {
    const label = 'i1201-exits';
    const o = {app: app.name, part: 'exits', run: RUN, dialogs: [], steps: []};
    const {page, close} = await launch(app);
    page.on('dialog', async (d) => { o.dialogs.push({type: d.type(), message: d.message(), at: o.at || null}); await d.accept().catch(() => {}); });
    const snap = async (name) => { record(`${label}-${name}`, await screen(page)); await shot(page, `${label}-${name}`).catch(() => {}); };
    let forms;
    const visit = async () => { forms = await L.openReviewForms(page, app); o.motionStylesRemoved = await L.restoreMotion(page); };
    try {
        await signIn(page, 'rvaca');
        await visit();
        o.title = `Method check ${tag('u29cc1201')}`;
        await L.createForm(page, forms, o.title);
        const first = await pressEdit(page, forms, o.title);
        o.steps.push({step: 'open0', ...first});
        // escapeChanged: "Title" changed, Tab (focus moves on into the "Description" editor), Escape;
        // escapeBlurred: "Title" changed, the window's heading clicked (focus out of every box), Escape.
        for (const way of ['cancel', 'cancelChanged', 'escapeChanged', 'escapeBlurred']) {
            o.at = way;
            const before = o.dialogs.length;
            const win = forms.formWindow();
            const st0 = {};
            if (way !== 'cancel') await forms.titleInput.fill(`${o.title} ${way}`);
            if (way === 'cancelChanged' || way === 'escapeChanged') await forms.titleInput.press('Tab');
            if (way === 'escapeBlurred') await forms.windowHeading().click();
            st0.focus = await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}${a.id ? '#' + a.id : ''}` : null; });
            if (way.startsWith('escape')) await page.keyboard.press('Escape');
            else await win.getByRole('link', {name: 'Cancel', exact: true}).click(); // a link, beside the "Save" button
            const gone = await windowGone(page, 10_000).then((ms) => ms, () => null);
            const st = {step: way, ...st0, gone, asked: o.dialogs.slice(before).map((d) => d.message)};
            if (gone === null) {
                st.stillOpen = true;
                await snap(`${way}-still-open`);
                const asked = o.dialogs.length;
                await win.getByRole('button', {name: /^Close/}).first().click();
                st.closeAsked = o.dialogs.slice(asked).map((d) => d.message);
                st.goneAfterClose = await windowGone(page).catch(() => null);
            }
            st.rowTitleNow = await forms.row(`${o.title} ${way}`).count() ? `${o.title} ${way}` : (await forms.row(o.title).count() ? o.title : null);
            st.press = await pressEdit(page, forms, o.title);
            if (!st.press.opened) st.second = await pressEdit(page, forms, o.title);
            st.titleInWindow = await forms.titleInput.inputValue({timeout: 10_000}).catch(() => null);
            o.steps.push(st);
            console.log(`[${label} ${app.name}]`, JSON.stringify(st).slice(0, 500));
        }
        await forms.closeWindow();
        await page.reload();
        await visit();
        o.afterReload = {original: await forms.row(o.title).count(), changed: await forms.rows().filter({hasText: `${o.title} `}).count()};
        await snap('reloaded');
    } catch (e) {
        o.threw = L.flat(e.message, 500);
        await snap('threw').catch(() => {});
    } finally {
        delete o.at;
        record(`${label}-facts`, o);
        await idle(page).catch(() => {});
        await close();
    }
}

forEachApp(async (app) => {
    if (app.name === 'ops') {
        if (!want('ops')) return;
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'admin');
            await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/workflow`));
            await idle(page);
            const s = await screen(page);
            record('i1201-ops-workflow', s);
            const tabs = await page.locator('main').getByRole('tablist').first().getByRole('tab').allInnerTexts();
            record('i1201-ops-facts', {tabs: tabs.map((x) => L.flat(x, 60)), reviewTab: await page.getByRole('tab', {name: 'Review', exact: true}).count()});
        } finally { await close(); }
        return;
    }
    if (want('walk')) {
        for (const user of ['rvaca', 'admin']) await chain(app, 'walk', user, true);
    }
    if (want('early')) await early(app);
    if (want('control')) await chain(app, 'control', 'rvaca', false);
    if (want('twotab')) await twotab(app);
    if (want('exits')) await otherExits(app);
});
