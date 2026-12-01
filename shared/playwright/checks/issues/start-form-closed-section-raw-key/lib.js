// Helpers for walk.js beside this file (U21 OPS12). Runs nothing when required.
// Page objects are required inside each helper, never at the top (patterns.md "Probe kit").
const {expect} = require('@playwright/test');
const {idle, sql} = require('../../../probe');
const {waitForEditorReady, editorIdOf} = require('../../../support/richtext.js');

const T = 30_000;

/**
 * Per app: the section the author picks and the manager closes, the
 * section created on screen first (a preprint server refuses to deactivate
 * its last active section; a journal has "Reviews" beside "Articles"),
 * and the restriction box's label.
 */
const CASES = {
    ojs: {
        section: 'Articles',
        create: null,
        restrictLabel: 'Items can only be submitted by Editors and Section Editors.',
    },
    ops: {
        section: 'Preprints',
        create: {title: 'ir1201s Posters', abbrev: 'IRPOS', path: 'ir1201s-posters'},
        restrictLabel: 'Items can only be submitted by Managers and Moderators.',
    },
};

function flat(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
}

/** Settings › Journal / Server › "Sections" as the signed-in manager. */
async function sectionsTab(page, app) {
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const tab = new SectionsTab(page, app.contextPath);
    await tab.goto();
    return tab;
}

/** "Create Section": title, abbreviation, path, "Save". Returns the save's status and the rows after. */
async function createSection(page, app, {title, abbrev, path}) {
    const tab = await sectionsTab(page, app);
    const win = await tab.openAdd();
    await win.type('title[en]', title);
    await win.type('abbrev[en]', abbrev);
    await win.type('path', path);
    const r = await win.saveAndClose();
    await idle(page).catch(() => {});
    return {status: r.status(), rows: await tab.titleCells().allInnerTexts().then((t) => t.map(flat))};
}

/** A row's "Inactive" box, then "OK" in "Confirm". Returns the toggle's status and the box's state after. */
async function markInactive(page, app, title) {
    const tab = await sectionsTab(page, app);
    const win = await tab.pressInactive(title);
    const question = flat(await win.question().innerText().catch(() => ''));
    const r = await tab.confirm(win);
    return {question, status: r.status(), inactiveTicked: await tab.inactiveBox(title).isChecked().catch(() => null)};
}

/** A row's "Edit", tick the restriction box, "Save". */
async function restrict(page, app, title, label) {
    const tab = await sectionsTab(page, app);
    const win = await tab.openEdit(title);
    const box = win.checkbox(label);
    const offered = await box.count();
    if (offered) await box.check();
    const r = await win.saveAndClose();
    await idle(page).catch(() => {});
    return {offered, status: r.status()};
}

/** Open "New Submission" (the start form). */
async function openStartForm(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    await expect(page.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
    await idle(page);
}

/** "Section" choices offered on the start form, with the chosen one. */
async function sectionChoices(page) {
    return page.locator('input[name="sectionId"][type="radio"]').evaluateAll((els) =>
        els.map((i) => ({label: (i.closest('label') ? i.closest('label').textContent : '').replace(/\s+/g, ' ').trim(), checked: i.checked}))
    );
}

/** Title, the section when offered, the confirmation boxes; nothing sent. */
async function fillStartForm(page, {title, section}) {
    const iframe = page.locator('iframe.tox-edit-area__iframe').first();
    await waitForEditorReady(page, await editorIdOf(iframe));
    const body = iframe.contentFrame().locator('body');
    await body.click();
    await body.fill(title);
    await expect(body).toContainText(title);
    const radio = page.getByRole('radio', {name: section, exact: true});
    const offered = await radio.count();
    if (offered) await radio.check();
    const en = page.getByRole('radio', {name: 'English', exact: true});
    if (await en.count()) await en.check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    return {sectionOffered: offered > 0, choices: await sectionChoices(page)};
}

/**
 * "Begin Submission": resolves on the `POST …/submissions` answer, or on
 * the wizard's address when it opens. Returns the status, the body when
 * refused, and whether the page moved to a draft.
 */
async function pressBegin(page) {
    const answered = page.waitForResponse(
        (r) => /\/api\/v1\/submissions(\?|$)/.test(r.url()) && r.request().method() === 'POST',
        {timeout: T}
    );
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    const r = await answered;
    let body = null;
    try {
        body = await r.json();
    } catch (e) {
        body = null;
    }
    await idle(page).catch(() => {});
    if (r.status() < 400) {
        await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: T}).catch(() => {});
    }
    const m = /[?&]id=(\d+)/.exec(page.url());
    return {status: r.status(), body: r.status() >= 400 ? body : null, draftId: m ? Number(m[1]) : null, url: page.url()};
}

/** The refusal as shown: the "Section" field error, the foot summary and its "Go to" buttons. */
async function readRefusal(page) {
    const fieldErrors = await page.locator('fieldset.pkpFormField--options .pkpFieldError, .pkpFormField .pkpFieldError').allInnerTexts().then((t) => t.map(flat).filter(Boolean));
    const foot = flat(await page.locator('.pkpFormErrors').innerText().catch(() => ''));
    const goTo = await page.locator('.pkpFormErrors').getByRole('button').allInnerTexts().then((t) => t.map(flat)).catch(() => []);
    return {fieldErrors, foot, goTo};
}

/** The submissions in the context whose title holds `title` (evidence that no draft was made). */
function draftsTitled(app, title) {
    return sql(app, `select p.submission_id from publication_settings ps join publications p on p.publication_id=ps.publication_id where ps.setting_name='title' and ps.setting_value like '%${title.replace(/'/g, "''")}%'`)
        .split('\n').filter(Boolean);
}

module.exports = {CASES, flat, createSection, markInactive, restrict, openStartForm, sectionChoices, fillStartForm, pressBegin, readRefusal, draftsTitled};
