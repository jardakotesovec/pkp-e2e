// @ts-check
/**
 * @file playwright/tests/U76-the-eidos-theme.spec.js
 *
 * The Eidos theme — OMP suite. A press does not install Eidos (the spec's
 * title badge is {OJS}), so the press runs the one scenario written for it,
 * S12 "No Eidos on a press or a preprint server" {OMP OPS}: the absence
 * test with a positive control per assertion (RUNBOOK multi-app rule 3), in
 * the press's own words: the Press Manager's Settings › Website, its
 * "Plugins" list and its "Appearance" › "Theme" tab. S1–S11 are the
 * journal's, in its tree.
 * Spec: docs/specs/U76-the-eidos-theme.md
 *
 * The spec's control is taken on the seeded journal, which the OMP fleet
 * does not serve; that half ("Eidos", unticked, under "Theme Plugins" on the
 * journal's list) is the journal's to read. Here each absence is paired with
 * what the press offers in the same place, read the same way: the "Default
 * Theme" row under the same "Theme Plugins" heading, and the "Default Theme"
 * entry of the same "Theme" list, which is the one chosen.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - none: every register entry is about a journal under Eidos, which a
 *   press does not have.
 *
 * Seeding: none. The seeded press publicknowledge and the seeded Press
 * Manager (`manager.maya`) are read-only.
 *
 * The Plugins list is a legacy grid read once its first row has rendered
 * and jQuery is idle (a server-rendered grid, settled), by locator on the
 * "Theme Plugins" category and on the whole list, the missing "Eidos" row
 * paired with the "Default Theme" row read the same ways. The "Theme" list
 * is read with a web-first assertion on its whole option list once the tab's
 * form is ready, the missing "Eidos" paired with "Default Theme" in that
 * list, which is the chosen one (M4, M6). Waits are web-first (A5). Runs in
 * the parallel `omp` project: nothing here changes the press.
 */
const {test, expect} = require('../support/fixtures.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {whole} = require('../../../../shared/playwright/pages/NavigationChromePages.js');

const PRESS = 'publicknowledge';
/** publicknowledge is bilingual, so its addresses carry the /en prefix. */
const LOCALE = 'en';
const THEMES = 'Theme Plugins';
/** The Eidos plugin's row id and name on a journal's list (screen notes ccK1). */
const EIDOS = {id: 'eidostheme', name: 'Eidos'};
const DEFAULT_THEME = {id: 'defaultthemeplugin', name: 'Default Theme'};

test.describe('The Eidos theme', () => {
    test('S12: no Eidos on a press', async ({asUser}) => {
        const page = await (await asUser('manager.maya')).newPage();

        // "Plugins": Settings › Website › "Plugins" lists "Default Theme"
        // alone under "Theme Plugins" (Purpose, the absence paragraph). The
        // grid is server-rendered and read once ready: the category's rows,
        // and the whole list, by id and by name.
        const plugins = new WebsitePluginsPage(page, `${PRESS}/${LOCALE}`);
        await plugins.goto();
        const list = plugins.list;
        /** A row's name cell by its words (a `has:` locator is built from the page, screen notes ccK2). */
        const rowNamed = (name) => page.locator('td .label', {hasText: name});
        await expect(list.category(THEMES)).toHaveCount(1);
        await expect(list.categoryRows(THEMES).locator('td').first().locator('.label')).toHaveText([whole(DEFAULT_THEME.name)]);
        await expect(list.rowIn(THEMES, EIDOS.id)).toHaveCount(0);
        await expect(list.row(EIDOS.id)).toHaveCount(0);
        await expect(list.pluginRows.filter({has: rowNamed(/Eidos/)})).toHaveCount(0);

        // Control: the "Default Theme" row, read the same ways, is there
        // under the same heading, and ticked (it is the press's theme).
        await expect(list.rowIn(THEMES, DEFAULT_THEME.id)).toHaveCount(1);
        await expect(list.row(DEFAULT_THEME.id)).toHaveCount(1);
        await expect(list.pluginRows.filter({has: rowNamed(/Default Theme/)})).toHaveCount(1);
        await expect(list.box(DEFAULT_THEME.id)).toBeChecked();

        // "Theme": the "Theme" list of Settings › Website › "Appearance" ›
        // "Theme" offers "Default Theme" and nothing else (Purpose, the
        // absence paragraph). The tab's form is read once ready, its whole
        // option list web-first.
        const settings = new WebsiteSettings(page, PRESS, {locale: LOCALE});
        await settings.goto();
        const theme = await settings.open('theme');
        const options = theme.themeSelect.locator('option');
        await expect(options).toHaveText([whole(DEFAULT_THEME.name)]);
        await expect(options.filter({hasText: /Eidos/})).toHaveCount(0);
        await expect(theme.themeSelect.locator('option[value="eidos"]')).toHaveCount(0);
        expect(await theme.themeChoices()).toEqual([DEFAULT_THEME.name]);

        // Control: the same list's "Default Theme", read the same ways, is
        // the entry offered and the one chosen.
        await expect(options.filter({hasText: whole(DEFAULT_THEME.name)})).toHaveCount(1);
        await expect(theme.themeSelect.locator('option[value="default"]')).toHaveCount(1);
        await expect(theme.themeSelect).toHaveValue('default');
    });
});
