// @ts-check
/**
 * @file playwright/tests/U09-custom-pages-and-blocks.spec.js
 *
 * Custom pages & blocks — OPS suite, one test per canonical scenario the
 * spec runs on a preprint server: the common scenarios 1–6, in the
 * server's own words (Preprint Server Manager, "About the Server"), and
 * scenario 8 {OPS}, the absence of static pages with a positive control
 * per assertion. Scenario 7 is {OJS OMP}: OPS ships no "Static Pages
 * Plugin". Scenario 3's Editor without Settings and its {server}/pages/preview
 * address are {OJS OMP} as well.
 * Spec: docs/specs/U09-custom-pages-and-blocks.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A1 🐞: S4 finds a block's row and its "Sidebar" box by the name the
 *   first save made (the row's id, the box's value) and never reads the
 *   words the list or "Sidebar" show for it, before or after the rename.
 * - A7 🐞: S3 asserts that no preview opens for the Reader and the
 *   signed-out visitor (the preview's empty-title tab title is absent);
 *   it never asserts the blank page or the server's answer.
 * - A4, A13, A15, A16, A17, A18 🐞: no test reaches those states (no
 *   block named with "&" or outside the primary language, no plugin is
 *   unticked, no refused paste, no file over the upload limit).
 * - A3, A11 🐞, A6, A8 ❓: static pages, {OJS OMP}.
 * - A10 🐞 (a "Custom Page" item's dotted "Path") and A19 🐞 (the block
 *   window's "Content" lost on close) reach a server too; no test drives
 *   either state.
 * - A2 ❓: S4's deleted block leaves its stored place; no block is added
 *   after it under the same name.
 * - A5, A9 ❓: not driven.
 *
 * Seeding: scenario endpoints only. S8 reads the seeded server
 * `publicknowledge` as `manager.maya` and changes nothing there; every
 * other scenario runs on a scratch server with a throwaway Preprint Server
 * Manager (footnote y): S3 adds a Reader; S6 seeds English and French
 * under "UI" and "Forms" (`context.supportedLocales`,
 * `supportedFormLocales`) and "Custom Block Manager" enabled (`plugins`),
 * and makes every French "Content" box slow to start in the manager's
 * browser with an init script on that context (footnote y: the 3 s hold
 * of the `load` listeners of `-fr_CA-` frames, as U03 S5), whose count of
 * held frames is the control that it acted at each opening;
 * S4 ticks the plugin on screen, as the scenario does; its page-leave
 * questions are read by the dialog's type (`beforeunload`), never by words
 * the application does not own. Each block lives
 * on its test's own server, chosen while a block could not be deleted on
 * PostgreSQL (A14, retired 2026-11-04). S5's picture files are made in the test (PNG, BMP
 * and a text file; the big ones 1000×650 random-pixel PNGs of about
 * 1906 KB, under the servers' 2 MB upload limit, seed-facts "Install
 * defaults"); its manager is a fresh account, so the whole 5000 KB
 * allowance is free, and the stored files stay on the install. Signed-out
 * reads run in a browser context with an empty storage state (patterns.md,
 * parallel lesson 8); each actor gets its own `asUser` context.
 * Everything runs in the parallel `ops` project.
 */
const zlib = require('zlib');
const {test: base, expect} = require('../support/fixtures.js');
const {NavigationTab, PublicChrome, whole} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {
    CustomPageWindow,
    PluginsTab,
    SidebarSetup,
    PublicContent,
    notices,
    flat,
} = require('../../../../shared/playwright/pages/CustomContentPages.js');

const T = 30_000;

const SERVER = 'publicknowledge';
const ABOUT_SERVER = 'About the Server';
const REQUIRED = 'This field is required.';
const BUILT_IN_NOTE = 'Using paths that are built into the system may cause you to lose access to important functions.';
const NO_TAGS = 'No tags are available.';
const NO_BLOCKS = 'No custom blocks have been created.';
const SHOW_NAME = 'Show the name of this block above the block content.';
const TAGS = [
    'Principal Contact Name ("Site Admin")',
    'Principal Contact Email ("admin@mail.test")',
    'Support Contact Name ("")',
    'Support Contact Phone ("")',
    'Support Contact Email ("")',
];
const TYPES_REFUSED = 'You can only upload the following types of files: gif, jpg, png, webp.';
const NOT_AN_IMAGE = 'The image you uploaded is not valid.';
const EXTENSION_MISMATCH =
    'The file you uploaded did not match the file extension. This can happen when a file has been renamed to an incompatible type, for example changing photo.png to photo.jpg.';
const ALLOWANCE = /^You do not have enough space in your user directory\. The file you are uploading is \d+kb and you have \d+kb remaining\.$/;

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u9${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch server with a throwaway Preprint Server Manager (and any further users and keys). */
async function seedServer(opsApi, tag, extra = {}) {
    const {users = [], ...rest} = extra;
    const answer = await opsApi.createContext({
        tag,
        users: [{username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']}, ...users],
        ...rest,
    });
    return {manager: `${tag}mg`, name: `Scratch context ${tag}`, answer};
}

/** A page of an actor's own signed-in browser context. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/**
 * S6's "every French 'Content' box taking about 3 seconds to start"
 * (footnote y; the retired A20's snippet, as U03 S5's
 * `holdFrenchEditorFrames()`), added to the manager's browser context as an
 * init script. It holds the `load` listeners of every formatted-text frame
 * whose id holds `-fr_CA-` for 3 seconds and changes nothing else;
 * `window.__u09HeldFrames` counts the frames it held on the page, the
 * control that the hold acted.
 */
function holdFrenchEditorFrames() {
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
        if (type === 'load' && this instanceof HTMLIFrameElement && /-fr_CA-/.test(this.id) && typeof fn === 'function') {
            const frame = this;
            window.__u09HeldFrames = (window.__u09HeldFrames || 0) + 1;
            return add.call(
                this,
                type,
                (event) => {
                    const late = new Proxy(event, {
                        get: (e, k) =>
                            k === 'composedPath'
                                ? () => [frame]
                                : k === 'target' || k === 'currentTarget'
                                  ? frame
                                  : typeof e[k] === 'function'
                                    ? e[k].bind(e)
                                    : e[k],
                    });
                    setTimeout(() => fn.call(frame, late), 3000);
                },
                opts
            );
        }
        return add.call(this, type, fn, opts);
    };
}

/** How many French frames the slow-start script has held on this page so far (a navigation starts it at 0). */
async function heldFrenchFrames(page) {
    return page.evaluate(() => window.__u09HeldFrames || 0);
}

/** Whether a formatted-text box's editor has started (TinyMCE `initialized`); no editor yet is not started. */
async function editorStarted(page, box) {
    const id = await box.id();
    return page.evaluate((i) => {
        const editor = window.tinymce && window.tinymce.get(i);
        return Boolean(editor && editor.initialized);
    }, id);
}

/**
 * The English "Content" box beside a slow French one (the retired A20's
 * guard): pressed right after its window opened and, with `text`, typed
 * into (`RichTextBox.type`, which fails a covered or stuck box with words
 * naming it); without, pressed and focused. Then, at that moment: the
 * French editor not started yet (the control that the press fell inside
 * the hold), the window's opening held a new French frame, and no
 * "Loading..." throbber over the English box, its press not intercepted.
 */
async function expectEnglishBoxBesideSlowFrench(page, english, french, heldBefore, {text, label}) {
    if (text) {
        await english.type(text);
    } else {
        await english.reveal();
        await english.clickBody();
        await english.expectFocused();
    }
    expect(await editorStarted(page, french), `${label}: the French "Content" editor had not started yet at the press`).toBe(false);
    expect(await heldFrenchFrames(page), `${label}: the opening held a new French frame`).toBeGreaterThan(heldBefore);
    const throbber = (await english.container()).locator('.tox-throbber');
    await expect(throbber, `${label}: the English box's throbber is in place`).toHaveCount(1);
    await expect(throbber, `${label}: no "Loading..." throbber over the English box`).toBeHidden();
    expect(await english.stuck(), `${label}: the English editor is not stuck`).toBe(false);
}

/** A server-relative address. */
function address(contextPath, pathname, locale = '') {
    return `/index.php/${contextPath}${locale ? `/${locale}` : ''}${pathname}`;
}

/** A bare "404 Not Found" page: the status, the words, no server header. */
async function expectBare404(page, url) {
    const response = await page.goto(url);
    expect(response && response.status()).toBe(404);
    await expect(page.locator('body')).toHaveText(/^\s*404 Not Found\s*$/);
    await expect(page.locator('header.pkp_structure_head')).toHaveCount(0);
}

/**
 * Run a legacy form's save and wait for the notice fetch every such save
 * ends with (`AjaxFormHandler` triggers "notifyUser", which fetches the
 * pending notices), so a read of the notice area after it is settled.
 */
async function withNoticeFetch(page, action) {
    const fetched = page.waitForResponse((r) => /fetch-?notification/i.test(r.url()), {timeout: T});
    const result = await action();
    await fetched;
    return result;
}

/** Wait for a notice at the top right that an action raises (armed before the action). */
async function noticeDuring(page, text, action) {
    const seen = expect(notices(page).filter({hasText: text}).first()).toBeVisible({timeout: T});
    seen.catch(() => {});
    await action();
    await seen;
}

// ---------------------------------------------------------------------------
// Local helpers for S4's ways out of the block window and its "Delete"
// (proposed for shared/playwright/pages/CustomContentPages.js:
// BlockWindow.pressShade(), BlockWindow.openProfileFromTopBar(),
// BlockManager.openDelete(name), BlockManager.deleteDialog())
// ---------------------------------------------------------------------------

const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const DELETE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';

/**
 * Run an action while every browser question it raises (a `confirm`, a
 * page-leave `beforeunload`) is recorded as {type, message} and answered
 * ("accept" for OK / Leave, "dismiss" for Cancel / Stay). The answer is
 * given inside the handler, so the action that raised the question returns.
 */
async function answeringQuestions(page, answer, action) {
    const asked = [];
    const handler = (dialog) => {
        asked.push({type: dialog.type(), message: dialog.message()});
        (answer === 'accept' ? dialog.accept() : dialog.dismiss()).catch(() => {});
    };
    page.on('dialog', handler);
    try {
        await action();
    } finally {
        page.off('dialog', handler);
    }
    return asked;
}

/**
 * A press on the page beside the open windows: the shade (`div.DialogOverlay`)
 * each side window lays over the page, at its left edge, where neither
 * window's panel lies (screen notes ccI09). The click's hit check proves
 * the shade took it.
 */
async function pressShade(page) {
    const shade = page.locator('div.DialogOverlay:visible').last();
    await expect(shade).toBeVisible({timeout: T});
    await shade.click({position: {x: 6, y: 450}});
}

/** "Edit Profile" in the initials button's menu at the block window's top. */
async function profileFromWindow(block, username) {
    await block.root.getByRole('button', {name: username}).first().click();
    const link = block.root.getByRole('link', {name: 'Edit Profile', exact: true});
    await expect(link).toBeVisible({timeout: T});
    await link.click();
}

/** A block row's arrow, then "Delete": the "Delete" window. */
async function openDelete(page, blocks, name) {
    const row = blocks.row(name);
    await expect(row).toHaveCount(1, {timeout: T});
    const id = await row.getAttribute('id');
    await row.locator('a.show_extras').click();
    const link = page.locator(`[id="${id}-control-row"]`).getByRole('link', {name: 'Delete', exact: true});
    await expect(link).toBeVisible({timeout: T});
    await link.click();
    const dialog = page.getByRole('dialog').filter({hasText: DELETE_QUESTION}).last();
    await expect(dialog).toBeVisible({timeout: T});
    return dialog;
}

// ---------------------------------------------------------------------------
// Picture files, made in the test
// ---------------------------------------------------------------------------

function crc32(buf) {
    let table = crc32.table;
    if (!table) {
        table = crc32.table = Array.from({length: 256}, (_, n) => {
            let c = n;
            for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            return c >>> 0;
        });
    }
    let crc = 0xffffffff;
    for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

/** A w×h RGB PNG: a gradient seeded by `seed`, or random pixels (stored, not compressed). */
function png(w, h, {seed = 0, random = false} = {}) {
    const chunk = (type, data) => {
        const len = Buffer.alloc(4);
        len.writeUInt32BE(data.length);
        const td = Buffer.concat([Buffer.from(type), data]);
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(crc32(td));
        return Buffer.concat([len, td, crc]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0);
    ihdr.writeUInt32BE(h, 4);
    ihdr[8] = 8;
    ihdr[9] = 2;
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
        const o = y * (w * 3 + 1);
        for (let x = 0; x < w * 3; x++) raw[o + 1 + x] = random ? (Math.random() * 256) | 0 : (x * 7 + y * 3 + seed) & 0xff;
    }
    const idat = zlib.deflateSync(raw, {level: random ? 0 : 9});
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/** A w×h 24-bit BMP picture. */
function bmp(w, h) {
    const row = Math.ceil((w * 3) / 4) * 4;
    const size = 54 + row * h;
    const b = Buffer.alloc(size);
    b.write('BM', 0);
    b.writeUInt32LE(size, 2);
    b.writeUInt32LE(54, 10);
    b.writeUInt32LE(40, 14);
    b.writeInt32LE(w, 18);
    b.writeInt32LE(h, 22);
    b.writeUInt16LE(1, 26);
    b.writeUInt16LE(24, 28);
    b.writeUInt32LE(row * h, 34);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b[54 + y * row + x * 3] = 200;
    return b;
}

test.describe('custom pages & blocks', () => {
    test('S1: a custom page, from the item window to the visitor', {tag: '@smoke'}, async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, name} = await seedServer(opsApi, tag);
        const page = await actorPage(asUser, manager);
        const nav = new NavigationTab(page, tag);
        const reader = new PublicContent(visitor);
        const chrome = new PublicChrome(visitor, tag);

        // The item window: "Add item", "Custom Page", the title, the path
        // and the text with a tag's code typed as text (Rule 28).
        await nav.goto();
        await nav.addItem();
        const item = new CustomPageWindow(page);
        await item.titleInput('en').fill('Our page');
        await item.chooseType('Custom Page');
        await item.pathInput.fill('our-page');
        const content = item.content('en');
        await content.type('Welcome to our page. Write to {$contactName} at ');

        // "Insert Tag": the five contact tags with their values; the chosen
        // one sits at the end of the text as a grey label (Rule 4).
        await content.openTagMenu();
        await expect(content.menuItems()).toHaveText(TAGS);
        await content.chooseMenuItem('Principal Contact Email ("admin@mail.test")');
        await expect.poll(() => content.tags()).toHaveLength(1);
        const [chosen] = await content.tags();
        expect(chosen.text).toBe('Principal Contact Email ("admin@mail.test")');
        expect(chosen.color).toBe('rgb(119, 119, 119)');
        expect(chosen.last).toBe(true);

        // Preview: a new tab at "about:blank", the heading and the text with
        // both tags replaced, inside the server's header and footer; the
        // window still open with the typed texts, nothing saved (Rules 7, 28).
        const preview = await item.preview();
        expect(preview.url()).toBe('about:blank');
        const shown = new PublicContent(preview);
        await expect(shown.pageTitle).toHaveText('Our page');
        await expect.poll(() => shown.bodyText()).toBe('Our page Welcome to our page. Write to Site Admin at admin@mail.test');
        await expect(shown.header).toBeVisible();
        await expect(shown.footer).toBeVisible();
        await preview.close();
        await expect(item.form).toBeVisible();
        await expect(item.titleInput('en')).toHaveValue('Our page');
        await expect(item.pathInput).toHaveValue('our-page');
        expect(flat(await content.text())).toContain('Welcome to our page. Write to {$contactName} at');
        expect(await content.tags()).toHaveLength(1);
        // Nothing saved: the items table behind the window lists the
        // installed items and no "Our page".
        await expect(nav.rows('items').first()).toBeAttached();
        await expect(nav.row('items', 'Our page')).toHaveCount(0);

        // Saved, in no menu (Rule 1): the item is listed, and no menu of the
        // reloaded tab holds it.
        const saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();
        await nav.goto();
        await expect(nav.row('items', 'Our page')).toHaveCount(1);
        await expect.poll(async () => (await nav.menus()).some((menu) => /\bAbout\b/.test(menu.items))).toBe(true);
        for (const menu of await nav.menus()) expect(menu.items).not.toContain('Our page');

        // The visitor's page: header, breadcrumbs, heading, the text with
        // the tag's value, footer; the tab's title (Rules 1, 2, 4, 28).
        await reader.goto(address(tag, '/our-page'));
        expect(await chrome.trail()).toEqual(['Home', 'Our page']);
        await expect(reader.pageTitle).toHaveText('Our page');
        expect(await reader.bodyText()).toBe('Our page Welcome to our page. Write to Site Admin at admin@mail.test');
        await expect(reader.footer).toBeVisible();
        await expect(visitor).toHaveTitle(`Our page | ${name}`);

        // Control, while the page stands: the Preprint Server Manager,
        // signed in, sees the same page with no "Edit" link, where "About
        // the Server" offers the manager one (Rule 2).
        const managerView = new PublicContent(await (await asUser(manager)).newPage());
        await managerView.goto(address(tag, '/about'));
        await expect(managerView.page.locator('a.cmp_edit_link')).not.toHaveCount(0);
        await managerView.goto(address(tag, '/our-page'));
        await expect(managerView.pageTitle).toHaveText('Our page');
        expect(await managerView.bodyText()).toBe('Our page Welcome to our page. Write to Site Admin at admin@mail.test');
        await expect(managerView.page.locator('a.cmp_edit_link')).toHaveCount(0);

        // Moved: a new "Path" moves the page; the old address answers a bare
        // "404 Not Found" (Rule 5).
        const edit = new CustomPageWindow(page);
        await nav.editItem('Our page');
        await edit.pathInput.fill('our-new-page');
        const moved = await edit.save();
        expect(moved.body && moved.body.status).toBe(true);
        await expect(edit.form).toBeHidden();
        await reader.goto(address(tag, '/our-new-page'));
        await expect(reader.pageTitle).toHaveText('Our page');
        await expectBare404(visitor, address(tag, '/our-page'));

        // Removed: its address answers a bare "404 Not Found" (Rule 5).
        await nav.openRemove('items', 'Our page');
        await nav.removeDialogButton('OK').click();
        await expect(nav.row('items', 'Our page')).toHaveCount(0);
        await expectBare404(visitor, address(tag, '/our-new-page'));
    });

    test("S2: a custom page on a built-in page's address", async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedServer(opsApi, tag);
        const page = await actorPage(asUser, manager);
        const nav = new NavigationTab(page, tag);
        const chrome = new PublicChrome(visitor, tag);
        const reader = new PublicContent(visitor);
        await chrome.goto();

        // The item at "about": the window's note warns of built-in paths
        // (Rule 6).
        await nav.goto();
        await nav.addItem();
        const item = new CustomPageWindow(page);
        await item.titleInput('en').fill('About us');
        await item.chooseType('Custom Page');
        await item.pathInput.fill('about');
        await item.content('en').type('About replacement.');
        expect(await item.text()).toContain(BUILT_IN_NOTE);
        const saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();

        // The header's "About" › "About the Server" opens the custom page;
        // so does {server}/about (Rule 6).
        await chrome.reload();
        await chrome.pointAt('primary', 'About');
        await chrome.submenuLink('primary', 'About', ABOUT_SERVER).click();
        await expect(reader.pageTitle).toHaveText('About us');
        expect(await reader.bodyText()).toBe('About us About replacement.');
        await reader.goto(address(tag, '/about'));
        await expect(reader.pageTitle).toHaveText('About us');
        expect(await reader.bodyText()).toBe('About us About replacement.');

        // An address under it: the server's contact page (Rule 6a).
        await reader.goto(address(tag, '/about/contact'));
        await expect(reader.pageTitle).toHaveText('Contact');

        // Control: "Editorial Masthead" still opens (Rule 6a).
        await reader.goto(address(tag, '/about/editorialMasthead'));
        await expect(reader.pageTitle).toHaveText('Editorial Masthead');
    });

    test("S3: a preview's address typed by hand", async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager, name} = await seedServer(opsApi, tag, {
            users: [{username: `${tag}rd`, givenName: 'Rita', familyName: 'Reader', email: `${tag}rd@mail.test`, roles: ['reader']}],
        });
        const navPreview = address(tag, '/navigationMenu/preview');
        // The preview page with nothing typed: its tab reads "| {server name}".
        const emptyPreviewTitle = new RegExp(`^\\s*\\|\\s*${name}\\s*$`);
        const anyEmptyPreviewTitle = /^\s*\|/;

        // Control first, the same read: the Preprint Server Manager at the
        // typed address gets the server's page with no title and no content
        // (Actors row 2).
        const mgr = new PublicContent(await actorPage(asUser, manager));
        await mgr.goto(navPreview);
        await expect(mgr.page).toHaveTitle(emptyPreviewTitle);
        await expect(mgr.pageTitle).toHaveText('');
        expect(await mgr.bodyText()).toBe('');

        // The Reader: no preview opens (Actors row 2; A7).
        const readerPage = await actorPage(asUser, `${tag}rd`);
        await readerPage.goto(navPreview);
        await expect(readerPage).not.toHaveTitle(anyEmptyPreviewTitle);

        // Signed out: the same (Actors row 2; A7).
        await visitor.goto(navPreview);
        await expect(visitor).not.toHaveTitle(anyEmptyPreviewTitle);
    });

    test('S4: a custom block, from the plugin to the sidebar', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {manager} = await seedServer(opsApi, tag);
        const page = await actorPage(asUser, manager);
        const plugins = new PluginsTab(page, tag);
        const sidebar = new SidebarSetup(page, tag);
        const home = new PublicContent(visitor);
        const homeUrl = address(tag, '');
        await home.goto(homeUrl);

        // The plugin: ticked, its arrow offers "Manage Custom Blocks" at once,
        // which opens the window with the empty list (Rule 17).
        await plugins.goto();
        await expect(plugins.enabledBox('customblockmanagerplugin')).not.toBeChecked();
        await noticeDuring(page, 'The plugin "Custom Block Manager" has been enabled.', () => plugins.enable('customblockmanagerplugin'));
        let blocks = await plugins.openBlockManager();
        await expect(blocks.heading).toHaveText('Custom Block Manager');
        await expect(blocks.listHeading).toHaveText('Custom Blocks');
        await expect(blocks.columnHeaders.filter({hasText: 'Block Name'})).toHaveCount(1);
        await expect(blocks.addLink).toBeVisible();
        await expect(blocks.emptyRow).toHaveText(whole(NO_BLOCKS));

        // The block window: "Block Name", "Content", "Show Name" unticked,
        // "Save" and "Cancel"; its "Insert Tag" offers no tag (Fields; Rule 28).
        let block = await blocks.addBlock();
        await expect(block.heading).toHaveText('Add Block');
        await expect(block.nameInput('en')).toBeVisible();
        await expect(block.showNameBox).not.toBeChecked();
        await expect(block.showNameLabel()).toHaveText(whole(SHOW_NAME));
        await expect(block.saveButton).toBeVisible();
        await expect(block.cancelLink).toBeVisible();
        const blockContent = block.content('en');
        await blockContent.openTagMenu();
        await expect(blockContent.menu()).toHaveText(whole(NO_TAGS));
        await blockContent.closeMenu();

        // No name: refused under the box, nothing sent (Rule 26).
        const sent = await block.saveRefused(block.nameInput('en'), REQUIRED);
        expect(sent).toBe(false);

        // Left with "Cancel": closed at once, no question, the list still
        // empty (Rule 30a).
        await block.typeName('en', 'Draft');
        const asked = [];
        const recordQuestion = (dialog) => {
            asked.push(dialog.message());
            dialog.accept().catch(() => {});
        };
        page.on('dialog', recordQuestion);
        await block.cancel();
        await expect(block.form).toBeHidden();
        page.off('dialog', recordQuestion);
        expect(asked).toEqual([]);
        await expect(blocks.emptyRow).toHaveText(whole(NO_BLOCKS));
        await expect(blocks.rows).toHaveCount(0);

        // Left by a press beside it: the "Block Name" box left first (the
        // heading pressed; with the caret still in the box the press closes
        // the window with no question, T-omp-1 / T-ops-1), the browser's
        // confirm; "Cancel" keeps the window and "Draft"; a second press,
        // "OK", closes the block window alone, the manager window still open
        // on the empty list (Rules 30, 30a).
        block = await blocks.addBlock();
        await block.typeName('en', 'Draft');
        await block.blur();
        let questions = await answeringQuestions(page, 'dismiss', () => pressShade(page));
        expect(questions).toEqual([{type: 'confirm', message: UNSAVED_QUESTION}]);
        await expect(block.form).toBeVisible();
        await expect(block.nameInput('en')).toHaveValue('Draft');
        questions = await answeringQuestions(page, 'accept', async () => {
            await pressShade(page);
            await expect(block.form).toBeHidden({timeout: T});
        });
        expect(questions).toEqual([{type: 'confirm', message: UNSAVED_QUESTION}]);
        await expect(blocks.heading).toHaveText('Custom Block Manager');
        await expect(blocks.grid).toBeVisible();
        await expect(blocks.emptyRow).toHaveText(whole(NO_BLOCKS));
        await expect(blocks.rows).toHaveCount(0);

        // Left by a reload, then by "Edit Profile": the box left (the
        // heading pressed), each way off the page raises the browser's own
        // page-leave question (a `beforeunload` dialog: its type is read,
        // never words of the application's); left, nothing is stored
        // (Rules 30b, 30c).
        block = await blocks.addBlock();
        await block.typeName('en', 'Draft');
        await block.blur();
        questions = await answeringQuestions(page, 'accept', () => page.reload());
        expect(questions.map((q) => q.type)).toEqual(['beforeunload']);
        await plugins.goto();
        blocks = await plugins.openBlockManager();
        await expect(blocks.emptyRow).toHaveText(whole(NO_BLOCKS));
        await expect(blocks.rows).toHaveCount(0);
        block = await blocks.addBlock();
        await block.typeName('en', 'Draft');
        await block.blur();
        questions = await answeringQuestions(page, 'accept', async () => {
            await profileFromWindow(block, manager);
            await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: T});
        });
        expect(questions.map((q) => q.type)).toEqual(['beforeunload']);
        await plugins.goto();
        blocks = await plugins.openBlockManager();
        await expect(blocks.emptyRow).toHaveText(whole(NO_BLOCKS));
        await expect(blocks.rows).toHaveCount(0);

        // Added: the window closes, no notice at the top right (the plugin's
        // notice, read the same way, was the control), one row; the visitor's
        // home page shows no block yet (Rules 18, 18a).
        block = await blocks.addBlock();
        await block.typeName('en', 'Our Partners');
        await block.content('en').type('Partner list. Write to {$contactName}.');
        expect(await withNoticeFetch(page, () => block.save())).toBe(200);
        await expect(block.form).toBeHidden();
        await expect(blocks.rows).toHaveCount(1);
        await expect(blocks.row('our-partners')).toHaveCount(1);
        await expect(notices(page, {except: 'has been enabled'})).toHaveCount(0);
        await home.goto(homeUrl);
        await expect(home.customBlocks).toHaveCount(0);

        // Placed: "Sidebar" lists the block unticked; ticked and saved, the
        // visitor's home page shows the content with the tag's code as typed,
        // the name a heading for screen readers only; "About the Server"
        // shows it too (Rules 18, 19, 20, 28).
        await sidebar.goto();
        await expect(sidebar.box('our-partners')).toHaveCount(1);
        await expect(sidebar.box('our-partners')).not.toBeChecked();
        await sidebar.place('our-partners', true);
        await home.goto(homeUrl);
        await expect(home.block('our-partners')).toBeVisible();
        await expect(home.blockContent('our-partners')).toHaveText('Partner list. Write to {$contactName}.');
        await expect(home.blockHeading('our-partners')).toHaveText('Our Partners');
        expect(await home.screenReaderOnly(home.blockHeading('our-partners'))).toBe(true);
        await expect(home.block('our-partners').getByRole('heading', {name: 'Our Partners', level: 2})).toHaveCount(1);
        await home.goto(address(tag, '/about'));
        await expect(home.pageTitle).toHaveText(ABOUT_SERVER);
        await expect(home.blockContent('our-partners')).toHaveText('Partner list. Write to {$contactName}.');

        // Renamed, name shown: "Edit" opens a window headed "Edit"; the
        // visitor reads "Friends" above the content (Rules 20, 22).
        await plugins.goto();
        blocks = await plugins.openBlockManager();
        block = await blocks.editBlock('our-partners');
        await expect(block.heading).toHaveText('Edit');
        await block.nameInput('en').fill('Friends');
        await block.setShowName(true);
        expect(await block.save()).toBe(200);
        await expect(block.form).toBeHidden();
        await home.goto(homeUrl);
        await expect(home.blockHeading('our-partners')).toHaveText('Friends');
        await expect(home.blockHeading('our-partners')).toBeVisible();
        expect(await home.screenReaderOnly(home.blockHeading('our-partners'))).toBe(false);
        await expect(home.blockContent('our-partners')).toHaveText('Partner list. Write to {$contactName}.');

        // The same name twice: a second row, its name followed by a run of
        // letters and digits (Rule 23).
        block = await blocks.addBlock();
        await block.typeName('en', 'Our Partners');
        await block.content('en').type('Second list.');
        expect(await block.save()).toBe(200);
        await expect(block.form).toBeHidden();
        await expect(blocks.rows).toHaveCount(2);
        const names = await blocks.rowNames();
        expect(names).toContain('our-partners');
        expect(names.filter((n) => n !== 'our-partners')).toEqual([expect.stringMatching(/^our-partners[0-9a-z]+$/)]);
        const second = names.find((n) => n !== 'our-partners');

        // Deleted: the second block placed shows "Second list." too; its
        // row's "Delete" asks in a window headed "Delete"; "OK" closes it
        // and the row leaves the list, one row left; the visitor's sidebar
        // loses "Second list." and keeps "Friends"; "Sidebar" no longer
        // lists it (Rules 14, 19, 20, 24).
        await sidebar.goto();
        await expect(sidebar.box(second)).not.toBeChecked();
        expect(await sidebar.place(second, true)).toBe(200);
        await home.goto(homeUrl);
        await expect(home.blockContent(second)).toHaveText('Second list.');
        await expect(home.blockHeading('our-partners')).toHaveText('Friends');
        await plugins.goto();
        blocks = await plugins.openBlockManager();
        const confirmDelete = await openDelete(page, blocks, second);
        await expect(confirmDelete.getByRole('heading', {level: 2})).toHaveText('Delete');
        await expect(confirmDelete).toContainText(DELETE_QUESTION);
        await expect(confirmDelete.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await expect(confirmDelete.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        const deleted = page.waitForResponse((r) => /delete-?custom-?block/i.test(r.url()), {timeout: T});
        await confirmDelete.getByRole('button', {name: 'OK', exact: true}).click();
        expect((await deleted).status()).toBe(200);
        await expect(confirmDelete).toBeHidden({timeout: T});
        await expect(blocks.row(second)).toHaveCount(0);
        await expect(blocks.rows).toHaveCount(1);
        await expect(blocks.row('our-partners')).toHaveCount(1);
        await home.goto(homeUrl);
        await expect(home.blockHeading('our-partners')).toHaveText('Friends');
        await expect(home.block(second)).toHaveCount(0);
        await expect(home.sidebar).not.toContainText('Second list.');
        await expect(home.customBlocks).toHaveCount(1);
        await sidebar.goto();
        await expect(sidebar.box('our-partners')).toBeChecked();
        await expect(sidebar.box(second)).toHaveCount(0);

        // Control: unticked and saved (a save that goes through the deleted
        // block's stored place, A2), the visitor's home page shows no block
        // (Rule 19).
        expect(await sidebar.place('our-partners', false)).toBe(200);
        await home.goto(homeUrl);
        await expect(home.customBlocks).toHaveCount(0);
        await expect(home.header).toBeVisible();
    });

    test('S5: pictures in a page, refused files and the allowance', async ({asUser, opsApi, visitor, baseURL}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const {manager} = await seedServer(opsApi, tag);
        const page = await actorPage(asUser, manager);
        const nav = new NavigationTab(page, tag);
        const reader = new PublicContent(visitor);

        const first = png(120, 80, {seed: 0});
        const second = png(90, 60, {seed: 90});
        const big = [png(1000, 650, {random: true}), png(1000, 650, {random: true}), png(1000, 650, {random: true})];
        const file = (name, buffer, mimeType = 'image/png') => ({name, mimeType, buffer});

        // The picture window: "Insert/Edit Image" with "General" and "Upload";
        // "Upload" offers "Browse for an image" and "Drop an image here"
        // (Rule 29).
        await nav.goto();
        await nav.addItem();
        const item = new CustomPageWindow(page);
        await item.titleInput('en').fill('Pictures');
        await item.chooseType('Custom Page');
        await item.pathInput.fill('pictures');
        const content = item.content('en');
        let win = await content.openImageWindow();
        await expect(win.title).toHaveText('Insert/Edit Image');
        expect(await win.tabNames()).toEqual(['General', 'Upload']);
        await win.openTab('Upload');
        await expect(win.browseButton).toBeVisible();
        await expect(win.root).toContainText('Drop an image here');

        // Uploaded: the first "Test Image_1.png" goes into "Content" (Rule 29).
        let answer = await win.upload(file('Test Image_1.png', first));
        expect(answer.status).toBe(200);
        await win.expectSourceFilled();
        await win.save();
        await expect.poll(() => content.pictures()).toHaveLength(1);
        expect((await content.pictures())[0]).toMatch(/\/public\/site\/images\/[^/]+\/test-image-1\.png$/);

        // Refused, each with its message in the small window; after "OK"
        // nothing is inserted (Rule 29).
        for (const [f, message] of [
            [file('photo.bmp', bmp(60, 40), 'image/bmp'), TYPES_REFUSED],
            [file('notes.png', Buffer.from('This is a text file, not a picture.\n')), NOT_AN_IMAGE],
            [file('photo.jpg', png(70, 50, {seed: 7}), 'image/jpeg'), EXTENSION_MISMATCH],
        ]) {
            await content.caretToEnd();
            win = await content.openImageWindow();
            answer = await win.upload(f);
            expect(answer.status).not.toBe(200);
            await expect(win.alert).toContainText(message);
            await win.dismissAlert();
            await win.cancel();
            expect(await content.pictures()).toHaveLength(1);
        }

        // The same name again, another picture: "Content" holds both
        // (Rules 29, 29b).
        await content.caretToEnd();
        win = await content.openImageWindow();
        answer = await win.upload(file('Test Image_1.png', second));
        expect(answer.status).toBe(200);
        await win.expectSourceFilled();
        await win.save();
        await expect.poll(() => content.pictures()).toHaveLength(2);

        // The allowance: "big-1.png" uploaded and left with "Cancel" is not
        // in the text; "big-2.png" goes in; "big-3.png" is refused for the
        // space left (Rule 29a; Side effects).
        await content.caretToEnd();
        win = await content.openImageWindow();
        answer = await win.upload(file('big-1.png', big[0]));
        expect(answer.status).toBe(200);
        await win.expectSourceFilled();
        await win.cancel();
        expect(await content.pictures()).toHaveLength(2);
        await content.caretToEnd();
        win = await content.openImageWindow();
        answer = await win.upload(file('big-2.png', big[1]));
        expect(answer.status).toBe(200);
        await win.expectSourceFilled();
        await win.save();
        await expect.poll(() => content.pictures()).toHaveLength(3);
        await content.caretToEnd();
        win = await content.openImageWindow();
        answer = await win.upload(file('big-3.png', big[2]));
        expect(answer.status).not.toBe(200);
        await expect(win.alert).toContainText('You do not have enough space in your user directory.');
        expect(flat(await win.alert.locator('.tox-dialog__body').innerText())).toMatch(ALLOWANCE);
        await win.dismissAlert();
        await win.cancel();
        const inText = await content.pictures();
        expect(inText).toHaveLength(3);
        expect(inText.some((src) => /big-1\.png$/.test(src))).toBe(false);

        // Saved and read: the page shows the two "Test Image_1.png" pictures
        // and "big-2.png" (Rule 29).
        const saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();
        await reader.goto(address(tag, '/pictures'));
        await expect(reader.pictures).toHaveCount(3);
        await expect.poll(async () => (await reader.pictureStates()).every((p) => p.loaded)).toBe(true);
        const srcs = (await reader.pictureStates()).map((p) => p.src.replace(/^.*\//, ''));
        expect(srcs[0]).toBe('test-image-1.png');
        expect(srcs[1]).toMatch(/^test-image-1-[0-9a-f]{32}\.png$/);
        expect(srcs[2]).toBe('big-2.png');

        // The stored first picture, at the site's address, is the first file,
        // not the second (Rule 29b); "big-1.png", in no text, is stored too
        // (Side effects).
        const images = `${baseURL}/public/site/images/${manager}`;
        let response = await visitor.goto(`${images}/test-image-1.png`);
        expect(response && response.status()).toBe(200);
        expect(Buffer.compare(await response.body(), first)).toBe(0);
        response = await visitor.goto(`${images}/big-1.png`);
        expect(response && response.status()).toBe(200);
        expect(Buffer.compare(await response.body(), big[0])).toBe(0);

        // Control: "big-2.png", the size of the refused "big-3.png", was
        // accepted before it (Rule 29a).
        expect(big[1].length).toBe(big[2].length);
        response = await visitor.goto(`${images}/big-2.png`);
        expect(Buffer.compare(await response.body(), big[1])).toBe(0);
    });

    test('S6: a server in two languages', async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager} = await seedServer(opsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            plugins: {customblockmanagerplugin: {enabled: true}},
        });
        // Every French "Content" box slow to start in the manager's browser,
        // from its first page on (footnote y).
        const managerContext = await asUser(manager);
        await managerContext.addInitScript(holdFrenchEditorFrames);
        const page = await managerContext.newPage();
        const nav = new NavigationTab(page, tag, {locale: 'en'});
        const reader = new PublicContent(visitor);
        const french = address(tag, '/our-page', 'fr_CA');
        const english = address(tag, '/our-page', 'en');

        // The boxes: an English and a French "Title" and "Content" (Settings
        // bullet 4).
        await nav.goto();
        let held = await heldFrenchFrames(page);
        await nav.addItem();
        let item = new CustomPageWindow(page);
        await item.chooseType('Custom Page');
        const langs = await item.languages();
        expect(langs.titles.sort()).toEqual(['title[en]', 'title[fr_CA]']);
        expect(langs.contents.sort()).toEqual(['content[en]', 'content[fr_CA]']);

        // The English "Content" box beside a slow French one, from "Add
        // item": pressed and typed into while the French box is still
        // starting, so before "Title" and "Path" (the retired A20; Settings
        // bullet 4).
        await expectEnglishBoxBesideSlowFrench(page, item.content('en'), item.content('fr_CA'), held, {text: 'Welcome.', label: '"Add item"'});
        await expect.poll(() => item.content('en').text()).toBe('Welcome.');

        // The boxes (cont.): the English "Title" and "Path"; the English
        // texts alone saved, the French boxes left empty.
        await item.titleInput('en').fill('Our page');
        await item.pathInput.fill('our-page');
        await item.blur();
        let saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();

        // French visitor, English texts (Rule 3).
        await reader.goto(french);
        await expect(reader.pageTitle).toHaveText('Our page');
        expect(await reader.bodyText()).toBe('Our page Welcome.');

        // The English "Content" box beside a slow French one, from "Edit":
        // it holds "Welcome." and takes the click while the French box is
        // still starting (the retired A20).
        held = await heldFrenchFrames(page);
        await nav.editItem('Our page');
        item = new CustomPageWindow(page);
        await expectEnglishBoxBesideSlowFrench(page, item.content('en'), item.content('fr_CA'), held, {label: '"Edit"'});
        expect(await item.content('en').text()).toBe('Welcome.');

        // French texts added, in the same window: the French visitor reads
        // them (Rule 3).
        await item.typeTitle('fr_CA', 'Notre page');
        await item.content('fr_CA').type('Bienvenue.');
        await item.blur();
        saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();
        await reader.goto(french);
        await expect(reader.pageTitle).toHaveText('Notre page');
        expect(await reader.bodyText()).toBe('Notre page Bienvenue.');

        // The block's primary name: English and French boxes (Settings
        // bullet 4).
        const plugins = new PluginsTab(page, tag, {locale: 'en'});
        await plugins.goto();
        const blocks = await plugins.openBlockManager();
        held = await heldFrenchFrames(page);
        const block = await blocks.addBlock();

        // The English "Content" box beside a slow French one, in "Add
        // Block": pressed and typed into while the French box is still
        // starting, so before the "Block Name" refusal (the retired A20).
        await expectEnglishBoxBesideSlowFrench(page, block.content('en'), block.content('fr_CA'), held, {text: 'Partner list', label: '"Add Block"'});
        await expect.poll(() => block.content('en').text()).toBe('Partner list');

        // The block's primary name (cont.): the French name alone is refused
        // under the English box (Rule 26).
        await expect(block.nameInput('en')).toHaveCount(1);
        await expect(block.nameInput('fr_CA')).toHaveCount(1);
        await expect(block.form.locator('textarea[name="blockContent[en]"]')).toHaveCount(1);
        await expect(block.form.locator('textarea[name="blockContent[fr_CA]"]')).toHaveCount(1);
        await block.typeName('fr_CA', 'Nos partenaires');
        expect(await block.saveRefused(block.nameInput('en'), REQUIRED)).toBe(false);

        // The block in two languages, named, placed: with "Nos partenaires"
        // and "Partner list" still in the window, the French visitor reads
        // "Nos partenaires" above "Liste des partenaires" (Rules 20, 21).
        await expect(block.nameInput('fr_CA')).toHaveValue('Nos partenaires');
        expect(await block.content('en').text()).toBe('Partner list');
        await block.nameInput('en').fill('Our Partners');
        await block.content('fr_CA').type('Liste des partenaires');
        await block.setShowName(true);
        expect(await block.save()).toBe(200);
        await expect(block.form).toBeHidden();
        const sidebar = new SidebarSetup(page, tag, {locale: 'en'});
        await sidebar.goto();
        await sidebar.place('our-partners', true);
        await reader.goto(french);
        await expect(reader.blockHeading('our-partners')).toHaveText('Nos partenaires');
        await expect(reader.blockHeading('our-partners')).toBeVisible();
        await expect(reader.blockContent('our-partners')).toHaveText('Liste des partenaires');

        // Control: the page in English, with the English block (Rules 3, 21).
        await reader.goto(english);
        await expect(reader.pageTitle).toHaveText('Our page');
        expect(await reader.bodyText()).toBe('Our page Welcome.');
        await expect(reader.blockHeading('our-partners')).toHaveText('Our Partners');
        await expect(reader.blockContent('our-partners')).toHaveText('Partner list');
    });

    test('S8: no static pages on a preprint server', async ({asUser}) => {
        const page = await actorPage(asUser, 'manager.maya');
        const plugins = new PluginsTab(page, SERVER, {locale: 'en'});
        const tabs = plugins.websiteTabs();

        // The tabs: Settings › Website holds no "Static Pages" top tab; the
        // control, read the same way, is its "Plugins" tab (Purpose).
        await plugins.goto();
        await expect(tabs.filter({hasText: /^\s*Plugins\s*$/})).toHaveCount(1);
        await expect(tabs.first()).toBeVisible();
        await expect(tabs.filter({hasText: 'Static Pages'})).toHaveCount(0);
        await expect(page.locator('#staticPages-button')).toHaveCount(0);

        // The Plugins list, loaded (the "Custom Block Manager" row is on
        // screen): no "Static Pages Plugin" row, no "Static Pages" anywhere
        // in the list (Purpose).
        await expect(plugins.row('customblockmanagerplugin')).toBeVisible();
        await expect(plugins.row('staticpagesplugin')).toHaveCount(0);
        await expect(plugins.grid).not.toContainText('Static Pages');

        // Control: the same list holds "Custom Block Manager" under
        // "Generic Plugins" (Purpose; Rule 17).
        await expect(plugins.row('customblockmanagerplugin').locator('td').first()).toHaveText(/^\s*Custom Block Manager\s*$/);
        await expect(plugins.grid).toContainText('Custom Block Manager');
        await expect(plugins.categoryHeading('customblockmanagerplugin')).toHaveText(/^\s*Generic Plugins\s*$/);
    });
});
