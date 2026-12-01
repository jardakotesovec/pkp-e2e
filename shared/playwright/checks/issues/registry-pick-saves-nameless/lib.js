// Helpers for walk.js (U41 A5, U43 A3). Requiring this file runs nothing.
const {expect} = require('@playwright/test');
const {idle, screen, sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 2000) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The published submission each app's steps open (one version), and the contributor edited. */
const SUBMISSION = {
    ojs: {id: 17, contributor: 'Vajiheh Karbasizaed', post: 'Publish'},
    omp: {id: 14, contributor: 'Michael Dawson', post: 'Publish'},
    ops: {id: 2, contributor: 'Catherine Kwantes', post: 'Post'},
};

/** The neighbour's unpublished submission per app (no new version needed). */
const NEIGHBOUR = {
    ojs: {id: 7, contributor: 'Domatilia Sokoloff'},
    omp: {id: 1, contributor: 'Arthur Clark'},
    ops: {id: 1, contributor: 'Carlo Corino'},
};

/** The organisations: two the steps take out of the cache, two the neighbour leaves in it. */
const ORG = {
    affiliation: {ror: 'https://ror.org/0213rcc28', name: 'Simon Fraser University'},
    funder: {ror: 'https://ror.org/04j5jqy92', name: 'Social Sciences and Humanities Research Council'},
    cachedAffiliation: {ror: 'https://ror.org/05njb9z20', name: 'University of Ljubljana'},
    cachedFunder: {ror: 'https://ror.org/01h531d29', name: 'Natural Sciences and Engineering Research Council of Canada'},
};

/** The precondition: the two organisations out of the install's ROR cache (ror_settings cascades). */
function uncache(app, orgs) {
    const list = orgs.map((o) => `'${o.ror}'`).join(', ');
    const before = sql(app, `select count(*) from rors where ror in (${list})`);
    sql(app, `delete from rors where ror in (${list})`);
    return {before: Number(before), after: Number(sql(app, `select count(*) from rors where ror in (${list})`))};
}

/** Is the organisation in the cache now (a read, not a step). */
function cached(app, ror) {
    return Number(sql(app, `select count(*) from rors where ror = '${ror}'`)) > 0;
}

/** The newest version's page by its side-menu entry; false when the app has no such page. */
async function openPage(wf, page, sub, label) {
    await wf.gotoEditorial(sub);
    await idle(page);
    await wf.expandLatestVersionNode().catch(() => {}); // 3.5 has no version nodes
    const links = wf.menuLink(label);
    const n = await links.count();
    if (!n) return false;
    let target = null;
    for (let i = n - 1; i >= 0; i--) {
        if (await links.nth(i).isVisible().catch(() => false)) {
            target = links.nth(i);
            break;
        }
    }
    if (!target) return false;
    await target.click();
    await idle(page);
    await sleep(500);
    return true;
}

/**
 * Type the organisation's name into the scope's registry search box and choose the suggestion
 * that carries the ROR mark (it holds an "open in new tab" link; the typed-text option does not).
 */
async function pickRegistry(page, scope, org) {
    const box = scope.locator('input.pkpAutosuggest__input').first();
    await box.click();
    await box.pressSequentially(org.name, {delay: 20});
    const option = scope
        .locator('li.autosuggest__results-item')
        .filter({hasText: org.name})
        .filter({has: page.locator('a[target="_blank"]')})
        .first();
    await option.waitFor({timeout: T});
    const options = (await scope.locator('li.autosuggest__results-item').allInnerTexts()).map((t) => flat(t, 120));
    await option.click();
    await sleep(300);
    return {options: options.slice(0, 6)};
}

/** Wait on the cache POST an action sends (null when none goes out). */
function rorPost(page) {
    return page
        .waitForResponse((r) => /\/api\/v1\/rors\/?(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000})
        .then(async (r) => ({status: r.status(), body: flat(await r.text().catch(() => ''), 300)}))
        .catch(() => null);
}

/** The "unexpected error" window, if one opens within `ms`: its text; pressed shut with its own button. */
async function errorWindow(page, ms = 4000) {
    const w = page.locator('[role="dialog"], [role="alertdialog"]').filter({hasText: /unexpected error|Error/}).last();
    const shown = await w.waitFor({state: 'visible', timeout: ms}).then(() => true).catch(() => false);
    if (!shown) return null;
    const text = flat(await w.innerText().catch(() => ''), 400);
    const ok = w.getByRole('button', {name: /^(OK|Ok|Close)$/}).first();
    if (await ok.count()) await ok.click().catch(() => {});
    await sleep(600);
    return text;
}

/** The "Affiliations" table of an open contributor form: each row's text and its links. */
async function affiliationRows(dlg) {
    const rows = dlg.locator('.pkpFormField--affiliations tbody tr');
    const out = [];
    for (let i = 0; i < (await rows.count()); i++) {
        const row = rows.nth(i);
        out.push({
            text: flat(await row.innerText().catch(() => ''), 300),
            links: await row.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href'))).catch(() => []),
            red: flat(await row.locator('.text-negative').allInnerTexts().catch(() => []), 200),
        });
    }
    return out;
}

/** The contributor row's "Edit" in the Contributors list; returns the open form's dialog. */
async function openContributorEdit(page, wf, name) {
    const item = wf.dialog().locator('li.listPanel__item').filter({hasText: name}).first();
    await item.waitFor({timeout: T});
    await item.getByRole('button', {name: /^Edit/}).first().click();
    const dlg = page.getByRole('dialog', {name: 'Edit', exact: true});
    await dlg.waitFor({timeout: T});
    await dlg.locator('.pkpFormField--affiliations').first().waitFor({timeout: T});
    await idle(page);
    return dlg;
}

/** The contributor row's text as the list shows it. */
async function contributorRow(wf, name) {
    return flat(await wf.dialog().locator('li.listPanel__item').filter({hasText: name}).first().innerText().catch(() => null), 400);
}

/** Press the open form's "Save" and wait on the contributor save's answer. */
async function saveContributor(page, dlg) {
    const answer = page
        .waitForResponse((r) => /\/contributors\/\d+/.test(r.url()) && r.request().method() === 'POST', {timeout: T})
        .catch(() => null);
    await dlg.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answer;
    const out = {status: r ? r.status() : null};
    if (r) {
        try {
            const body = r.request().postDataJSON() || {};
            out.sentAffiliations = (body.affiliations || []).map((a) => ({ror: a.ror, name: a.name}));
        } catch (e) {
            out.sentAffiliations = 'unreadable';
        }
        try {
            const j = await r.json();
            out.answerAffiliations = (j.affiliations || []).map((a) => ({ror: a.ror, name: a.name}));
        } catch (e) {
            out.answer = 'unreadable';
        }
    }
    await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return out;
}

/** Close an open form with its own "Close" (never Escape: the workflow is a dialog too). */
async function closeForm(page, dlg) {
    await dlg.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
    await sleep(800);
    await idle(page);
}

/** The Funders table's rows: each cell's text and the row's links. */
async function funderRows(wf) {
    const rows = wf.dialog().getByRole('table', {name: 'Funders', exact: true}).locator('tbody tr');
    const out = [];
    for (let i = 0; i < (await rows.count()); i++) {
        const row = rows.nth(i);
        out.push({
            cells: (await row.locator('td, th').allInnerTexts().catch(() => [])).map((t) => flat(t, 120)),
            links: await row.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href'))).catch(() => []),
        });
    }
    return out;
}

/**
 * Press a control the way a person does, by its place on the screen, while a window covers it:
 * whether a funder request went out, and whether the window and the panel are still open.
 */
async function pressCovered(page, control, window, panel) {
    await control.scrollIntoViewIfNeeded().catch(() => {});
    const box = await control.boundingBox().catch(() => null);
    if (!box) return {pressed: false, reason: 'no box'};
    let sent = null;
    const watch = (r) => {
        if (/\/funders(\/\d+)?(\?|$)/.test(r.url()) && r.method() === 'POST') sent = r.url();
    };
    page.on('request', watch);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(1500);
    page.off('request', watch);
    return {
        pressed: true,
        requestSent: sent,
        windowOpen: await window.isVisible().catch(() => false),
        panelOpen: await panel.isVisible().catch(() => false),
    };
}

/**
 * "Add Funder", pick the organisation from the registry, the error window's "OK", "Save"
 * (with COVERED_PRESS=1, a press at "Save"'s place first, as the 2026-12-01 walk did).
 */
async function addFunder(page, wf, org) {
    await wf.dialog().getByRole('button', {name: 'Add Funder', exact: true}).first().click();
    const panel = page.getByRole('dialog', {name: 'Add Funder'});
    await panel.waitFor({timeout: T});
    const post = rorPost(page);
    const picked = await pickRegistry(page, panel, org);
    const cache = await post;
    const w = page.locator('[role="dialog"], [role="alertdialog"]').filter({hasText: /unexpected error|Error/}).last();
    const shown = await w.waitFor({state: 'visible', timeout: 4000}).then(() => true).catch(() => false);
    // COVERED_PRESS=1 (the 2026-12-01 walk): close the window by a mouse press at "Save"'s place
    // instead of its "OK"; the Steps press "OK".
    const covered = process.env.COVERED_PRESS === '1';
    const saveUnderWindow = shown && covered ? await pressCovered(page, panel.getByRole('button', {name: 'Save', exact: true}), w, panel) : null;
    const error = shown ? await errorWindow(page) : null;
    const panelText = flat(await panel.innerText().catch(() => ''), 600);
    const answer = page
        .waitForResponse((r) => /\/funders(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T})
        .catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answer;
    const out = {picked, cache, saveUnderWindow, error, panelText, saveStatus: r ? r.status() : null};
    if (r) {
        try {
            const sent = r.request().postDataJSON() || {};
            out.sent = {ror: sent.funder?.ror, name: sent.funder?.name};
            const j = await r.json();
            out.answer = {id: j.id, ror: j.ror, name: j.name};
        } catch (e) {
            out.answer = 'unreadable';
        }
    }
    await panel.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(800);
    return out;
}

/**
 * Step 11: the funder row (found by its registry link, the one thing a nameless row shows),
 * "More Actions" › "Edit": the "Edit Funder" panel's text, links and boxes; then its "Close".
 */
async function readFunderEdit(page, wf, ror) {
    const row = wf.dialog().getByRole('table', {name: 'Funders', exact: true}).locator('tbody tr').filter({has: page.locator(`a[href="${ror}"]`)}).first();
    if (!(await row.count())) {
        const typed = wf.dialog().getByRole('table', {name: 'Funders', exact: true}).locator('tbody tr').first();
        if (!(await typed.count())) return {row: 'absent'};
        await typed.getByRole('button', {name: 'More Actions'}).click();
    } else {
        await row.getByRole('button', {name: 'More Actions'}).click();
    }
    await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
    const panel = page.getByRole('dialog', {name: 'Edit Funder'});
    await panel.waitFor({timeout: T});
    await idle(page);
    await sleep(500);
    const out = {
        text: flat(await panel.innerText().catch(() => ''), 800),
        links: await panel.locator('a').evaluateAll((as) => as.map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`)).catch(() => []),
        textboxes: await panel.getByRole('textbox').evaluateAll((es) => es.map((e) => e.getAttribute('aria-label') || e.id || e.name)).catch(() => []),
        buttons: (await panel.getByRole('button').allInnerTexts().catch(() => [])).map((t) => flat(t, 60)),
    };
    out.screen = await screen(page);
    await panel.getByRole('button', {name: 'Close'}).first().click().catch(() => {});
    await panel.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    return out;
}

/** Evidence, not a step: keep the dataset's own copy rows of the organisations in scratch tables. */
function keepCache(app, orgs) {
    const list = orgs.map((o) => `'${o.ror}'`).join(', ');
    sql(app, `drop table if exists ir_keep_rors; drop table if exists ir_keep_ror_settings`);
    sql(app, `create table ir_keep_rors as select * from rors where ror in (${list})`);
    sql(app, `create table ir_keep_ror_settings as select s.* from ror_settings s join rors r on r.ror_id = s.ror_id where r.ror in (${list})`);
    return {rors: Number(sql(app, 'select count(*) from ir_keep_rors')), settings: Number(sql(app, 'select count(*) from ir_keep_ror_settings'))};
}

/** Evidence, not a step: the copy gains the organisations again (the rows the registry update wrote). */
function restoreCache(app) {
    sql(app, 'insert into rors select * from ir_keep_rors');
    sql(app, 'insert into ror_settings select * from ir_keep_ror_settings');
    return {rors: Number(sql(app, 'select count(*) from rors r join ir_keep_rors k on k.ror = r.ror'))};
}

/**
 * "Create New Version" on the open workflow, "Revision Significance" chosen by label; returns
 * {status, id, version} from the version request's answer.
 */
async function createVersion(page, frame, significance) {
    const item = await frame.revealPublicationEntry('Create New Version');
    await frame.expectVersionLoaded().catch(() => {});
    await item.click();
    const dialog = page.getByRole('dialog').filter({has: page.locator('select[name="versionIsMinor"]')}).last();
    await expect(dialog.locator('select[name="versionIsMinor"]')).toBeVisible({timeout: T});
    await dialog.getByLabel('Revision Significance').selectOption({label: significance});
    const created = page.waitForResponse((r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    const r = await created;
    const out = {status: r.status()};
    if (r.ok()) {
        const j = await r.json();
        out.id = j.id;
        out.version = `${j.versionStage} ${j.versionMajor}.${j.versionMinor}`;
    }
    await expect(dialog).toHaveCount(0, {timeout: T});
    return out;
}

/**
 * Open the newest version's "Title & Abstract" page, press the header's "Post" / "Publish" and
 * confirm it (through "Review Publishing Details" when one comes first). Returns the status.
 */
async function publishLatest(page, frame, label, ojsScreen = null) {
    const pages = frame.menuLink('Title & Abstract');
    await expect(frame.latestVersionNode()).toBeVisible({timeout: T});
    if (!(await pages.last().isVisible().catch(() => false))) await frame.latestVersionNode().click();
    await expect(pages.last()).toBeVisible({timeout: T});
    await pages.last().click();
    await frame.expectVersionLoaded().catch(() => {});
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to (post this|publish this|schedule this|make this catalog entry public)/}).last();
    if (ojsScreen) {
        const panel = await ojsScreen.pressPublish({or: confirm});
        if (panel) await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
    } else {
        const button = page.getByRole('button', {name: label, exact: true}).first();
        await expect(button).toBeVisible({timeout: T});
        await button.click();
    }
    await expect(confirm).toBeVisible({timeout: T});
    const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await confirm.getByRole('button', {name: label, exact: true}).last().click();
    const r = await published;
    await expect(page.getByRole('button', {name: label === 'Post' ? 'Unpost' : 'Unpublish', exact: true}).first()).toBeVisible({timeout: T});
    return r.status();
}

/** The stored affiliation rows and name settings of an author (a read, not a step). */
function storedAffiliations(app, authorId) {
    return sql(
        app,
        `select f.author_affiliation_id, coalesce(f.ror, '-'), coalesce((select string_agg(s.locale || '=' || s.setting_value, ';') from author_affiliation_settings s where s.author_affiliation_id = f.author_affiliation_id and s.setting_name = 'name'), '-') from author_affiliations f where f.author_id = ${Number(authorId)} order by 1`
    );
}

/** The stored funders of a submission and their name settings (a read, not a step). */
function storedFunders(app, sid) {
    return sql(
        app,
        `select f.funder_id, coalesce(f.ror, '-'), coalesce((select string_agg(s.locale || '=' || s.setting_value, ';') from funder_settings s where s.funder_id = f.funder_id and s.setting_name = 'name'), '-') from funders f where f.submission_id = ${Number(sid)} order by 1`
    );
}

/** The newest version's author id of the named contributor (a read, not a step). */
function authorId(app, sid, name) {
    const family = name.split(' ').pop();
    return sql(
        app,
        `select a.author_id from authors a where a.publication_id = (select max(p.publication_id) from publications p where p.submission_id = ${Number(sid)})
         and exists (select 1 from author_settings x where x.author_id = a.author_id and x.setting_name = 'familyName' and x.setting_value = '${family}')`
    );
}

/** The public page: the affiliation and funder markup around the ROR links. */
async function readPublicPage(page, url) {
    const r = await page.goto(url);
    await idle(page);
    const out = {status: r ? r.status() : null, url: page.url()};
    out.rorLinks = await page
        .locator('a[href^="https://ror.org/"]')
        .evaluateAll((as) => as.map((a) => ({href: a.getAttribute('href'), text: a.innerText.trim(), parent: (a.parentElement?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 160)})))
        .catch(() => []);
    out.funding = flat(await page.locator('#funding-data, .funders, .item.funders').first().innerText().catch(() => null), 500);
    out.authors = flat(await page.locator('.item.authors, .authors, .entry_details .item.authors').first().innerText().catch(() => null), 600);
    return out;
}

module.exports = {
    T,
    flat,
    sleep,
    SUBMISSION,
    NEIGHBOUR,
    ORG,
    uncache,
    cached,
    openPage,
    pickRegistry,
    rorPost,
    errorWindow,
    affiliationRows,
    openContributorEdit,
    contributorRow,
    saveContributor,
    closeForm,
    funderRows,
    pressCovered,
    addFunder,
    readFunderEdit,
    keepCache,
    restoreCache,
    createVersion,
    publishLatest,
    storedAffiliations,
    storedFunders,
    authorId,
    readPublicPage,
};
