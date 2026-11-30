// @ts-check
/**
 * @file playwright/tests/serial/U08-navigation-menus-and-site-chrome.spec.js
 *
 * Navigation menus & site chrome — OMP suite, the serial part: S8 (the
 * site's own Navigation tab). The other scenarios and the suite's coverage
 * boundaries are in `../U08-navigation-menus-and-site-chrome.spec.js`.
 * Spec: docs/specs/U08-navigation-menus-and-site-chrome.md
 *
 * Serial project, alone (PRINCIPLES A7, A9): the scenario adds a menu and
 * an item to the site's own menus and renames the site's "Login" item,
 * fleet-global state every test reading a site page (the site's home,
 * Login and Register pages) would see, so it carries `@solo` and runs by
 * itself in the `omp-solo` project after the serial one (harness.md
 * "Project chain"). It removes its "Site links" menu, puts "Login" back
 * and removes its "PKP" item before it returns, and a best-effort restore
 * runs even when the test fails midway (footnote y).
 *
 * Not asserted here, by register ID: A14 ❓, A27 ❓.
 *
 * Seeding: one scratch press through `POST scenarios/context`, so the site
 * hosts two or more presses and offers the "Navigation" side tab (Rule 1b)
 * whatever else the install holds. The visitor is a browser context with
 * an empty storage state (patterns.md, parallel lesson 8).
 */
const {test: base, expect} = require('../../support/fixtures.js');
const {NavigationTab, PublicChrome, EditorialChrome, whole} = require('../../../../../shared/playwright/pages/NavigationChromePages.js');

const SITE = 'index';
const T = 30_000;
const REMOVE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const ITEM_ADDED = 'Navigation menu item was successfully added';
const ITEM_UPDATED = 'Navigation menu item was successfully updated';
const ITEM_REMOVED = 'Navigation menu item was successfully removed';
const MENU_ADDED = 'Navigation menu was successfully added';
const MENU_REMOVED = 'Navigation menu was successfully removed';
const NO_ITEMS_ASSIGNED = 'No items assigned to this menu. Drag items from Unassigned Menu Items.';
const ALL_ASSIGNED = 'All items have been assigned.';
const SITE_MENU = 'Site links';
const APP_NAME = 'Open Monograph Press';
const SITE_ITEMS = ['Register', 'Login', 'admin', 'Dashboard', 'View Profile', 'Administration', 'Logout'];

const sorted = (list) => [...list].sort();

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({
            baseURL,
            storageState: {cookies: [], origins: []},
            reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u8${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Rename a site item back (best effort, for the restore). */
async function renameItem(nav, from, to) {
    const item = await nav.editItem(from);
    await item.titleInput().fill(to);
    const saved = await item.save();
    await expect(item.form).toBeHidden();
    return saved;
}

test.describe('navigation menus & site chrome (the site)', () => {
    test("S8: the site's own Navigation tab @solo", async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        await ompApi.createContext({tag: makeTag('8', testInfo)});
        const page = await (await asUser('admin')).newPage();
        const nav = new NavigationTab(page, SITE, {locale: 'en'});
        const site = new PublicChrome(visitor, SITE, {locale: 'en'});
        await site.goto();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

        let renamed = false;
        let added = false;
        let menuAdded = false;
        try {
            // The tab: the same two tables; "User Navigation Menu" alone and
            // its seven items, no "Search" (Rules 1b, 2, 10).
            await nav.goto();
            await expect(nav.tableHeading('menus')).toHaveText(whole('Navigation'));
            await expect(nav.tableHeading('items')).toHaveText(whole('Navigation Menu Items'));
            await expect.poll(() => nav.rowTitles('menus')).toEqual(['User Navigation Menu']);
            await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(SITE_ITEMS));
            await expect(nav.row('items', 'Search')).toHaveCount(0);

            // The dark bar of a site with no name: at its left, after the
            // switcher, "Open Monograph Press" as plain text, not a link
            // (Rule 27a; footnote y, a fresh fleet's site has no name).
            const ed = new EditorialChrome(page);
            await ed.waitReady();
            const siteName = ed.bar.locator('.app__contextTitle');
            await expect(siteName).toHaveText(whole(APP_NAME));
            expect(await siteName.evaluate((e) => !!e.closest('a') || !!e.querySelector('a')), 'the name is no link').toBe(false);
            await expect(ed.bar.getByRole('link', {name: APP_NAME})).toHaveCount(0);
            await expect(ed.contextTitle).toHaveCount(0);
            expect(await ed.switcherButton.evaluate((b, name) => !!(b.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING), await siteName.elementHandle())).toBe(true);

            // The menu kept: "Remove" asks; "Cancel": the row stays (Rules 1b, 9).
            await nav.openRemove('menus', 'User Navigation Menu');
            await expect(nav.removeDialog()).toContainText(REMOVE_QUESTION);
            await nav.removeDialogButton('Cancel').click();
            await expect(nav.removeDialog()).toHaveCount(0);
            await expect(nav.row('menus', 'User Navigation Menu')).toHaveCount(1);

            // The "Add Menu" window: "Title", the areas "None" (chosen),
            // "primary" and "user", the assigned panel's text, the site's
            // seven items unassigned, "Cancel" and "Save" (Rule 1b; Fields).
            const add = await nav.addMenu();
            await expect(add.heading).toHaveText(whole('Add Menu'));
            await expect(add.titleInput).toBeVisible();
            await expect(add.titleInput).toHaveValue('');
            await expect(add.root.getByText('Active Theme Navigation Areas', {exact: true}).first()).toBeVisible();
            await expect(add.areaSelect.locator('option')).toHaveText([whole('None'), whole('primary'), whole('user')]);
            await expect(add.areaSelect.locator('option:checked')).toHaveText(whole('None'));
            await expect(add.root.getByText('Assigned Menu Items', {exact: true}).first()).toBeVisible();
            await expect(add.root.getByText('Unassigned Menu Items', {exact: true}).first()).toBeVisible();
            await expect.poll(async () => sorted(await add.titles('unassigned'))).toEqual(sorted(SITE_ITEMS));
            expect(await add.read('assigned')).toEqual({items: [], text: NO_ITEMS_ASSIGNED});
            await expect(add.cancelButton).toBeVisible();
            await expect(add.saveButton).toBeVisible();

            // A site menu added: "Site links" saved; the window closes, the
            // notice, "Navigation" lists it beside "User Navigation Menu" (Rule 1b).
            await add.titleInput.fill(SITE_MENU);
            await nav.noticeDuring(MENU_ADDED, () => add.save());
            menuAdded = true;
            await expect(add.editor).toBeHidden();
            await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(sorted([SITE_MENU, 'User Navigation Menu']));

            // The installed menu's "Edit": its title, the seven items
            // assigned, "All items have been assigned."; "Cancel" closes it
            // at once, no "Warning" (Rules 1b, 6).
            const menuControls = await nav.openRowControls('menus', 'User Navigation Menu');
            const edit = await nav.openMenuWindowBy(menuControls.getByRole('link', {name: 'Edit', exact: true}));
            await expect(edit.heading).toHaveText(whole('Edit'));
            await expect(edit.titleInput).toHaveValue('User Navigation Menu');
            await expect.poll(async () => sorted(await edit.titles('assigned'))).toEqual(sorted(SITE_ITEMS));
            expect(await edit.read('unassigned')).toEqual({items: [], text: ALL_ASSIGNED});
            await edit.cancelButton.click();
            await expect(edit.editor).toBeHidden();
            await expect(edit.warningDialog).toHaveCount(0);
            await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(sorted([SITE_MENU, 'User Navigation Menu']));

            // The site menu removed: "Remove", "OK"; the notice, "User
            // Navigation Menu" alone again (Rules 1b, 9).
            await nav.openRemove('menus', SITE_MENU);
            await nav.noticeDuring(MENU_REMOVED, () => nav.removeDialogButton('OK').click());
            await expect(nav.row('menus', SITE_MENU)).toHaveCount(0);
            menuAdded = false;
            await expect.poll(() => nav.rowTitles('menus')).toEqual(['User Navigation Menu']);

            // An item added: "PKP", "Remote URL", https://pkp.sfu.ca; the
            // notice, "PKP" listed (Rules 1b, 11; A14 not read).
            const item = await nav.addItem();
            await expect(item.heading).toHaveText(whole('Add item'));
            await item.titleInput().fill('PKP');
            await item.chooseType('Remote URL');
            await item.urlInput().fill('https://pkp.sfu.ca');
            const saved = await item.save();
            expect(saved.body && saved.body.status).toBe(true);
            added = true;
            await expect(item.form).toBeHidden();
            await expect(nav.notice(ITEM_ADDED)).toBeVisible();
            await expect(nav.row('items', 'PKP')).toHaveCount(1);

            // Control, while "PKP" exists: the site's home page shows no
            // "PKP" link, the item belonging to no menu, and no primary menu
            // (Rules 2, 11).
            await site.reload();
            await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
            await expect(site.header.getByRole('link', {name: 'PKP', exact: true})).toHaveCount(0);
            await expect(site.primaryTopLinks).toHaveCount(0);

            // An item renamed: "Login" to "Sign in"; the visitor's site home
            // page shows "Sign in" where "Login" was (Rules 11, 18).
            const login = await nav.editItem('Login');
            await expect(login.heading).toHaveText(whole('Edit'));
            await login.titleInput().fill('Sign in');
            const renamedAnswer = await login.save();
            expect(renamedAnswer.body && renamedAnswer.body.status).toBe(true);
            renamed = true;
            await expect(login.form).toBeHidden();
            await expect(nav.notice(ITEM_UPDATED)).toBeVisible();
            await site.reload();
            await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Sign in')]);

            // "Login" put back the same way.
            const back = await renameItem(nav, 'Sign in', 'Login');
            expect(back.body && back.body.status).toBe(true);
            renamed = false;
            await site.reload();
            await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

            // An item removed: "PKP", "Remove", "OK"; the notice, "PKP" gone (Rule 13).
            await nav.openRemove('items', 'PKP');
            await nav.removeDialogButton('OK').click();
            await expect(nav.notice(ITEM_REMOVED)).toBeVisible();
            await expect(nav.row('items', 'PKP')).toHaveCount(0);
            added = false;
            await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(SITE_ITEMS));

            // The Site Administrator on the site's home page, in a wide
            // window: the username carries no number; pressed, its list
            // opens, and "Dashboard" in it carries no number either (Rule
            // 19c; A27, the hidden number's address, not read).
            expect(page.viewportSize().width).toBeGreaterThanOrEqual(1024);
            const own = new PublicChrome(page, SITE, {locale: 'en'});
            await own.goto();
            const username = own.topLink('user', /^\s*admin\b/);
            await expect(username).toBeVisible();
            await expect.poll(async () => (await username.innerText()).trim(), {message: 'the username shows no number'}).toBe('admin');
            await expect(own.taskCount(username).filter({visible: true})).toHaveCount(0);
            await own.pressTop('user', /^\s*admin\b/);
            await expect(own.submenu('user', /^\s*admin\b/)).toBeVisible();
            const dashboard = own.submenuLink('user', /^\s*admin\b/, /^\s*Dashboard\b/);
            await expect(dashboard).toBeVisible();
            await expect.poll(async () => (await dashboard.innerText()).trim(), {message: '"Dashboard" shows no number'}).toBe('Dashboard');
            await expect(own.taskCount(dashboard).filter({visible: true})).toHaveCount(0);
        } finally {
            // Best-effort restore of the site's items, whatever failed above.
            if (renamed || added || menuAdded) {
                await nav.goto().catch(() => {});
                if (menuAdded && (await nav.row('menus', SITE_MENU).count().catch(() => 0))) {
                    await nav.openRemove('menus', SITE_MENU).catch(() => {});
                    await nav.removeDialogButton('OK').click({timeout: T}).catch(() => {});
                    await expect(nav.row('menus', SITE_MENU)).toHaveCount(0, {timeout: T}).catch(() => {});
                }
                if (renamed && (await nav.row('items', 'Sign in').count().catch(() => 0))) {
                    await renameItem(nav, 'Sign in', 'Login').catch(() => {});
                }
                if (added && (await nav.row('items', 'PKP').count().catch(() => 0))) {
                    await nav.openRemove('items', 'PKP').catch(() => {});
                    await nav.removeDialogButton('OK').click({timeout: T}).catch(() => {});
                }
            }
        }
    });
});
