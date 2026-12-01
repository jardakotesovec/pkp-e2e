// Helpers for the U04 A15 walk (walk.js beside this file). Requiring it runs nothing.
// openSiteOrcid and pressSave are copied from the U04 A17 report's lib.js, so this folder
// stays self-contained.
const {idle, sql} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The site's ORCID rows as a reader checks them (the secret by length only). */
function siteOrcidRows(app) {
    return sql(app, "select setting_name || '=' || case when setting_name like '%Secret' then '(len ' || length(coalesce(setting_value,'')) || ')' else coalesce(setting_value,'') end from site_settings where setting_name like 'orcid%' order by 1").split('\n').filter(Boolean);
}

/** The site's ORCID rows, raw, for putting back exactly (kept in memory, never recorded). */
function siteOrcidRaw(app) {
    return JSON.parse(sql(app, "select coalesce(json_agg(json_build_object('name', setting_name, 'locale', locale, 'value', setting_value)), '[]') from site_settings where setting_name like 'orcid%'"));
}

/** Put back the site's ORCID rows read by siteOrcidRaw(). */
function restoreSiteOrcid(app, raw) {
    const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
    sql(app, "delete from site_settings where setting_name like 'orcid%'");
    for (const r of raw) {
        sql(app, `insert into site_settings (setting_name, locale, setting_value) values (${q(r.name)}, ${r.locale === null ? 'null' : q(r.locale)}, ${r.value === null ? 'null' : q(r.value)})`);
    }
}

/** Administration › Site Settings › Site Setup › ORCID: returns {panel, box}. */
async function openSiteOrcid(page, app) {
    await page.goto(app.url('/index.php/index/en/admin/settings'));
    await idle(page);
    await page.locator('#setup-button').first().click();
    await page.locator('#orcidSiteSettings-button').first().click();
    const panel = page.locator('#orcidSiteSettings');
    const box = panel.getByRole('checkbox', {name: 'Enable ORCID functionality site-wide'});
    await box.waitFor({state: 'visible', timeout: T});
    await idle(page); await sleep(300);
    return {panel, box};
}

/** Press a panel's "Save"; return the save's status and whether "Saved" showed. Never throws. */
async function pressSave(page, panel, urlRe) {
    const out = {};
    try {
        const sent = page.waitForResponse((r) => urlRe.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await panel.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await sent;
        out.status = r ? r.status() : null;
        out.savedNotice = await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 10_000}).then(() => true).catch(() => false);
        await idle(page); await sleep(400);
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    return out;
}

/**
 * Step 7: as the signed-in admin, tick "Enable ORCID functionality site-wide" with "ORCID API"
 * "Public" and placeholder credentials (nothing here contacts ORCID), save, and read the box
 * back after a reload. Never throws.
 */
async function tickSiteWide(page, app, tagText) {
    const out = {};
    try {
        let {panel, box} = await openSiteOrcid(page, app);
        out.before = await box.isChecked();
        await box.check();
        await sleep(300);
        await panel.getByRole('combobox', {name: /^ORCID API/}).selectOption({label: 'Public'});
        await panel.getByRole('textbox', {name: /^Client ID/}).fill(`APP-${tagText.toUpperCase()}PLACEHOLD`);
        await panel.getByRole('textbox', {name: /^Client Secret/}).fill(`${tagText}-placeholder-secret`);
        out.save = await pressSave(page, panel, /\/api\/v1\/site/);
        await page.reload(); await idle(page);
        ({panel, box} = await openSiteOrcid(page, app));
        out.afterReload = await box.isChecked();
    } catch (e) {
        out.error = flat(e.message, 400);
    }
    return out;
}

module.exports = {T, sleep, flat, siteOrcidRows, siteOrcidRaw, restoreSiteOrcid, openSiteOrcid, pressSave, tickSiteWide};
