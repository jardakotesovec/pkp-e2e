// Helpers for walk.js (U57 A16). Requiring this file runs nothing.
const {expect} = require('@playwright/test');
const {idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const LISTS = ['supportedLocales', 'supportedFormLocales', 'supportedAddedSubmissionLocales', 'supportedSubmissionLocales', 'supportedSubmissionMetadataLocales'];

/** The context's language lists as stored, `{name: value}`. */
function storedLists(app, contextPath = 'publicknowledge') {
    const {table, id, settings} = app.contextTables;
    const out = sql(app, `select s.setting_name, s.setting_value from ${settings} s join ${table} c on c.${id} = s.${id} where c.path = '${contextPath}' and s.setting_name in (${LISTS.map((n) => `'${n}'`).join(',')}) order by 1`);
    return Object.fromEntries(out.split('\n').filter(Boolean).map((l) => l.split('|')));
}

/** One stored multilingual setting of the context in one locale. */
function storedSetting(app, name, locale, contextPath = 'publicknowledge') {
    const {table, id, settings} = app.contextTables;
    return sql(app, `select s.setting_value from ${settings} s join ${table} c on c.${id} = s.${id} where c.path = '${contextPath}' and s.setting_name = '${name}' and s.locale = '${locale}'`);
}

/** Log every language-list save the page sends: when it left, when it was answered, its status and answer. */
function watchSaves(page) {
    const saves = [];
    const re = /grid\/settings\/languages\/(manage-language-grid|submission-language-grid)\/(save-language-setting|add-languages|reload-locale)/;
    page.on('request', (r) => {
        if (r.method() === 'POST' && re.test(r.url())) {
            const s = {what: r.url().match(re)[0].replace('grid/settings/languages/', ''), query: flat(r.url().replace(/^[^?]*\??/, '').replace(/csrfToken=[^&]+&?/, ''), 160), sent: Date.now()};
            saves.push(s);
            r.__u57 = s;
        }
    });
    page.on('response', async (r) => {
        const s = r.request().__u57;
        if (s) {
            s.answered = Date.now();
            s.status = r.status();
            s.body = flat(await r.text().catch(() => ''), 300);
        }
    });
    return saves;
}

/** The notices at the top right now on screen. */
async function noticeText(page) {
    return (await page.locator('.pkpNotification').allInnerTexts().catch(() => [])).map((t) => flat(t));
}

/** Both lists of the open "Languages" tab as shown: each row's code and its ticked columns. */
async function shownLists(page) {
    return page.evaluate(() => {
        const one = (c) => (c ? [...c.querySelectorAll('tbody tr.gridRow')].map((r) => {
            const code = r.id.replace(/^.*-row-/, '');
            const ticked = [...r.querySelectorAll('input[type=checkbox], input[type=radio]')]
                .filter((b) => b.checked)
                .map((b) => (b.id.match(/-(contextPrimary|uiLocale|formLocale|defaultSubmissionLocale|submissionLocale|submissionMetadataLocale)/) || [])[1] || b.id);
            return `${code}[${ticked.join(' ')}]`;
        }) : null);
        return {website: one(document.querySelector('#languageGridContainer')), submission: one(document.querySelector('#submissionLanguageGridContainer'))};
    }).catch((e) => ({error: String(e.message).slice(0, 200)}));
}

/**
 * Settings › Website › "Setup" › "Privacy Statement" on the open page:
 * press "French" and return the form and the French box's id.
 */
async function privacyFrench(tab) {
    const form = await tab.pressSetupSideTab('privacy');
    const french = form.form.locator('.pkpFormLocales button').filter({hasText: 'French'}).first();
    await expect(french).toBeVisible({timeout: T});
    if ((await french.getAttribute('aria-pressed')) !== 'true') await french.click();
    await sleep(500);
    return {form, id: 'privacy-privacyStatement-control-fr_CA'};
}

/**
 * Copied from ../french-default-texts-stored-as-codes/lib.js: Settings ›
 * Website › "Setup" › "Languages", the row's arrow › "Reload defaults" ›
 * confirm. Returns what the screen said.
 */
async function reloadDefaults(page, app, contextPath, code) {
    await page.goto(app.url(`/index.php/${contextPath}/en/management/settings/website`));
    await idle(page).catch(() => {});
    const setup = page.locator('#setup-button').first();
    if ((await setup.getAttribute('aria-selected').catch(() => null)) !== 'true') await setup.click().catch(() => {});
    await page.locator('#languages-button').filter({visible: true}).first().click();
    await page.locator('#languageGridContainer .pkp_controllers_grid').first().waitFor({timeout: T});
    const row = page.locator(`#languageGridContainer tr.gridRow[id$="-row-${code}"]`).first();
    const rowText = flat(await row.innerText().catch(() => ''), 200);
    await row.locator('a.show_extras').first().click();
    await sleep(400);
    await page.locator(`#languageGridContainer tr[id$="-row-${code}-control-row"] a`).filter({hasText: 'Reload defaults'}).first().click();
    const d = page.locator('[role=dialog]:visible, [data-cy="dialog"]:visible').last();
    await d.waitFor({timeout: 10000});
    const question = flat(await d.innerText().catch(() => ''), 400);
    const resp = page.waitForResponse((r) => /reload-locale|reloadLocale/.test(r.url()), {timeout: T}).catch(() => null);
    await d.getByRole('button', {name: /^(Reload defaults|OK|Yes)$/}).first().click();
    const r = await resp;
    await sleep(1500);
    await idle(page).catch(() => {});
    const notice = (await noticeText(page)).join(' | ');
    return {rowText, question, status: r && r.status(), notice};
}

module.exports = {T, sleep, flat, storedLists, storedSetting, watchSaves, noticeText, shownLists, privacyFrench, reloadDefaults};
