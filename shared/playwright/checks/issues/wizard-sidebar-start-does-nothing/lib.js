// Helpers of walk.js (issue report docs/issues/U21-A29-wizard-sidebar-start-does-nothing.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses; the sql() read
// is evidence beside the screens, never a step. typeRich, fillStart and pressBegin are copied, not
// required, from ../manager-turned-away-from-make-submission/lib.js.
const {idle, sql} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');

/** Per-app dataset words: the author who walks, the section to choose. */
const WORDS = {
    ojs: {author: 'ccorino', section: 'Articles'},
    omp: {author: 'aclark', section: null},
    ops: {author: 'ccorino', section: 'Preprints'},
};

const nav = (page) => page.locator('#app-nav');
const startEntry = (page) => nav(page).getByRole('link', {name: 'Start A New Submission', exact: true});

/**
 * Make "Start A New Submission" pressable. On 3.5 it sits inside the "My Submissions as Author"
 * group, which is folded on the wizard: unfold it as a person would. Returns whether it unfolded.
 */
async function revealEntry(page) {
    if (await startEntry(page).count()) return false;
    await nav(page).getByText(/^My Submissions/).first().click();
    await startEntry(page).first().waitFor({state: 'visible', timeout: 5000}).catch(() => {});
    return true;
}

async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** What the page shows: address, heading, the start form's button, the wizard's step rail. */
async function readPage(page) {
    return {
        url: rel(page.url()),
        title: await page.title().catch(() => null),
        h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 200),
        beginSubmission: await page.getByRole('button', {name: 'Begin Submission'}).count(),
        stepCurrent: flat(await page.locator('.pkpSteps__step__label--current').first().innerText({timeout: 1000}).catch(() => null), 80),
        steps: await page.locator('.pkpSteps__step__label').count(),
        entryOffered: await startEntry(page).count(),
        entryHref: await startEntry(page).first().getAttribute('href', {timeout: 1000}).catch(() => null),
    };
}

/**
 * Press a side-menu link and say what followed: a page marker set before the press survives only
 * when the page was not reloaded. Waits up to `wait` ms for a navigation, never throws on none.
 */
async function pressNav(page, link, {wait = 8000} = {}) {
    await page.evaluate(() => { window.__ir1201p = 1; });
    const before = rel(page.url());
    const nav = page.waitForNavigation({waitUntil: 'load', timeout: wait}).then(() => true).catch(() => false);
    await link.first().click();
    const navigated = await nav;
    await idle(page).catch(() => {});
    const marker = await page.evaluate(() => window.__ir1201p === 1).catch(() => null);
    return {before, navigated, pageKept: marker, after: await readPage(page)};
}

/** Fill the start form: title, the section when offered, English, the boxes, the first option of any radio set left empty. */
async function fillStart(page, {title, section}) {
    await typeRich(page, 'startSubmission-title-control', title);
    if (section) {
        const r = page.getByRole('radio', {name: section, exact: true});
        if (await r.count()) await r.check();
    }
    const en = page.getByRole('radio', {name: 'English', exact: true});
    if (await en.count()) await en.check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    const radios = await page.locator('form input[type=radio]').evaluateAll((els) => els.map((e) => ({name: e.name, checked: e.checked})));
    const sets = {};
    for (const r of radios) (sets[r.name] ||= []).push(r);
    for (const [name, list] of Object.entries(sets)) {
        if (!list.some((r) => r.checked)) await page.locator(`form input[type=radio][name="${name}"]`).first().check();
    }
}

/** Press "Begin Submission": the POST's status, the wizard's id and step. */
async function pressBegin(page) {
    const posted = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/submissions(\?|$)/.test(r.url()), {timeout: T}).catch(() => null);
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    const r = await posted;
    if (!r) return {status: 'no POST'};
    const out = {status: r.status(), id: null};
    if (r.status() >= 400) { out.refusal = flat(await r.text().catch(() => ''), 600); return out; }
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000}).catch(() => {});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T}).catch(() => {});
    await idle(page);
    out.id = Number(new URL(page.url()).searchParams.get('id')) || null;
    out.page = await readPage(page);
    return out;
}

/** Evidence: the drafts a user owns whose title carries the tag (id, progress, status). */
function draftsOf(app, tagText) {
    return sql(app, `select s.submission_id || ' progress=' || coalesce(s.submission_progress, '') || ' status=' || s.status from submissions s join publications p on p.publication_id = s.current_publication_id join publication_settings ps on ps.publication_id = p.publication_id and ps.setting_name = 'title' where ps.setting_value like '%${tagText}%' order by 1`).split('\n').filter(Boolean);
}

module.exports = {T, flat, rel, WORDS, nav, startEntry, revealEntry, readPage, pressNav, fillStart, pressBegin, draftsOf};
