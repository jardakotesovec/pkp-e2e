// @ts-check
/**
 * @file playwright/tests/U76-the-eidos-theme.spec.js
 *
 * The Eidos theme — OPS suite. A preprint server does not install Eidos
 * (the spec's title badge is {OJS}), so the server runs the one scenario
 * written for it, S12 "No Eidos on a press or a preprint server" {OMP OPS}:
 * the absence test with a positive control per assertion (RUNBOOK
 * multi-app rule 3), in the server's own words: the Preprint Server
 * Manager on the seeded server's Settings › Website, its "Plugins" list
 * and its "Appearance" › "Theme" list. S1–S11 are the journal's, in its
 * tree.
 * Spec: docs/specs/U76-the-eidos-theme.md
 *
 * The spec's control is taken on the seeded journal ("Eidos", unticked,
 * under "Theme Plugins"), which the OPS fleet does not serve (a CI job
 * installs one app); that half is the journal's S1 "Plugins" bullet, in
 * its tree. Here each absence is paired with what the server offers in
 * the same place, read the same way: the "Theme Plugins" category holds
 * one row, "Default Theme", where "Block Plugins" holds its three, read
 * the same way; no "Eidos" row in the whole list against the "Default
 * Theme" row found by the same locator; the "Theme" list's one entry,
 * "Default Theme", chosen.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - every register entry: all on a journal's Eidos pages, its "Theme" tab
 *   under Eidos or its Plugins list, which a preprint server does not
 *   have.
 *
 * Seeding: none. The seeded server publicknowledge and the seeded
 * Preprint Server Manager `manager.maya` are read, never changed (footnote
 * s1); publicknowledge is bilingual, so its addresses carry /en.
 *
 * The Plugins list is read once its grid has drawn the Custom Block
 * Manager row (PluginsTab.goto waits for it, then for jQuery idle), by
 * locator: the "Theme Plugins" category's rows, the "Eidos" row by id and
 * any row naming "Eidos", each paired with a control of the same shape.
 * The "Theme" list is read once the tab's form is ready, its options by
 * locator count and as text (M4, M6). Waits are web-first (A5). Runs in
 * the parallel `ops` project: nothing here changes the server.
 */
const {test, expect} = require('../support/fixtures.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');

const SERVER = 'publicknowledge';
/** publicknowledge is bilingual, so its addresses carry the /en prefix. */
const LOCALE = 'en';
const T = 30_000;

/**
 * The plugin rows (a row with its "Enabled" box; the category's heading
 * row has none) of the category a plugin's row sits under.
 */
const categoryRows = (plugins, pluginId) =>
    plugins
        .row(pluginId)
        .locator('xpath=ancestor::tbody[contains(@class, "category_grid_body")][1]')
        .locator('tr.gridRow')
        .filter({has: plugins.page.locator('input[type="checkbox"]')});

test.describe('The Eidos theme', () => {
    test('S12: no Eidos on a preprint server', async ({asUser}) => {
        const page = await (await asUser('manager.maya')).newPage();

        // "Plugins": Settings › Website › "Plugins" lists "Default Theme"
        // alone under "Theme Plugins" (Purpose, the absence paragraph).
        const plugins = new PluginsTab(page, SERVER, {locale: LOCALE});
        await plugins.goto();
        await expect(plugins.categoryHeading('defaultthemeplugin')).toHaveText(/^\s*Theme Plugins\s*$/, {timeout: T});
        const themeRows = categoryRows(plugins, 'defaultthemeplugin');
        await expect(themeRows).toHaveCount(1, {timeout: T});
        await expect(themeRows.first().locator('td').first()).toHaveText(/^\s*Default Theme\s*$/);
        await expect(plugins.row('eidostheme')).toHaveCount(0);
        await expect(plugins.grid.locator('tr.gridRow').filter({hasText: 'Eidos'})).toHaveCount(0);

        // Control: the same locators find the "Default Theme" row, ticked,
        // and read "Block Plugins" the same way find its three rows.
        await expect(plugins.row('defaultthemeplugin')).toHaveCount(1);
        await expect(plugins.enabledBox('defaultthemeplugin')).toBeChecked();
        await expect(plugins.grid.locator('tr.gridRow').filter({hasText: 'Default Theme'})).toHaveCount(1);
        await expect(plugins.categoryHeading('customblockmanagerplugin')).toHaveText(/^\s*Generic Plugins\s*$/);
        await expect(plugins.categoryHeading('languagetoggleblockplugin')).toHaveText(/^\s*Block Plugins\s*$/);
        await expect(categoryRows(plugins, 'languagetoggleblockplugin')).toHaveCount(3);

        // "Theme": the "Theme" list of Settings › Website › "Appearance" ›
        // "Theme" offers "Default Theme" and nothing else (Purpose, the
        // absence paragraph).
        const website = new WebsiteSettings(page, SERVER, {locale: LOCALE, thumbnailField: 'serverThumbnail'});
        await website.goto();
        const theme = await website.open('theme');
        await expect(theme.themeSelect).toBeVisible({timeout: T});
        await expect(theme.themeSelect.locator('option')).toHaveCount(1);
        expect(await theme.themeChoices()).toEqual(['Default Theme']);
        await expect(theme.themeSelect.locator('option').filter({hasText: 'Eidos'})).toHaveCount(0);

        // Control: that one entry, read the same way, is "Default Theme",
        // the server's chosen theme.
        await expect(theme.themeSelect.locator('option').filter({hasText: 'Default Theme'})).toHaveCount(1);
        await expect(theme.themeSelect).toHaveValue('default');
    });
});
