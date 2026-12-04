// @ts-check
/**
 * @file playwright/pages/EidosPages.js
 *
 * OJS-local Page Objects for the Eidos theme (spec:
 * docs/specs/U76-the-eidos-theme.md). OJS alone installs Eidos, so this
 * file lives in the OJS tree. It holds:
 *
 * - `EidosThemeForm`: the "Theme" tab of Settings › Website › Appearance
 *   (and of Administration › Site Settings › Appearance), whatever theme
 *   is chosen: the "Theme" list, the options by their input name, the
 *   orderable box lists through the shared `OrderableList`, the per-language
 *   text boxes, the colour pickers' code boxes, and "Save" bounded by the
 *   theme request (`contexts/{id}/theme`, `site/theme`) and "Saved";
 * - `ThemeSettings`: the settings page that holds the form, journal or site;
 * - `SitePlugins`: Administration › Site Settings › "Plugins", on the shared
 *   `PluginsTab` row helpers;
 * - `EidosSite`: what a visitor reads on a journal (or the site) drawn by
 *   Eidos: the header (desktop and narrow), the account drop-down, the
 *   footer, the home page's blocks, the issue, archive, article, galley,
 *   search, category, announcement and About pages, and the panel pages
 *   (Login, Reset Password, registration, messages).
 *
 * DOM shapes, from the claim check's notes (`.reports/U76/screen-notes.md`)
 * and this suite's probes (2026-12-03): the home page has no `main`, its
 * blocks are `section.homepage-block-<slug>`; the account drop-down (a reka
 * navigation menu) has content only while open; the panel pages are
 * `body.system` with `.system-panel`; the "Theme" tab's fields are Vue
 * options named after the theme option (`header`, `homepageBlocks`, …),
 * text boxes `<option>-<locale>`, colour pickers `.pkpFormField--color`
 * whose first input is the colour's code.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {AppearanceForm, OrderableList, flat} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {whole} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {waitForJQueryIdle} = require('../support/legacy.js');

const T = 30_000;

// ---------------------------------------------------------------------------
// Settings › Website › Appearance › "Theme" (journal or site)
// ---------------------------------------------------------------------------

class EidosThemeForm extends AppearanceForm {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        super(page, 'select[name="themePluginPath"]');
        this.themeSelect = this.form.locator('select[name="themePluginPath"]');
    }

    /** The entries of the "Theme" list, as read. */
    async themeChoices() {
        await expect(this.themeSelect).toBeVisible({timeout: T});
        return (await this.themeSelect.locator('option').allInnerTexts()).map(flat);
    }

    /** The label of the theme the list shows chosen. */
    async chosenTheme() {
        return flat(await this.themeSelect.locator('option:checked').innerText());
    }

    /**
     * Choose a theme in the list ("Eidos", "Default Theme") and wait until the
     * tab shows that theme's fields (Eidos's "Header", the Default Theme's
     * "Typography").
     */
    async chooseTheme(label) {
        await this.themeSelect.selectOption({label});
        const marker = label === 'Eidos' ? 'input[name="header"]' : 'input[name="typography"]';
        await expect(this.form.locator(marker).first()).toBeVisible({timeout: T});
    }

    /** An option's radio or box by its input name and value (`header`, `boxed`). */
    input(name, value) {
        return this.form.locator(`input[name="${name}"][value="${value}"]`);
    }

    /** Choose a radio option by its input name and value. */
    async pick(name, value) {
        await this.input(name, value).check();
    }

    /** The value of the chosen radio of a field by its input name. */
    async chosenValue(name) {
        return this.form.locator(`input[name="${name}"]:checked`).first().getAttribute('value');
    }

    /** An orderable list of boxes (`homepageBlocks`, `highlightArticleMetadata`, `sidebarArticleMetadata`, `shareOptions`). */
    list(name) {
        const field = this.form.locator('fieldset.pkpFormField--options').filter({has: this.page.locator(`input[name="${name}"]`)});
        return new OrderableList(this.page, field);
    }

    /** A per-language text box by its option name (`tagline`, `howToSubmitTitle`). */
    textBox(name, locale = 'en') {
        return this.form.locator(`input[name="${name}-${locale}"]`);
    }

    /** A colour field by its label ("Primary Color"). */
    colourField(label) {
        return this.form.locator('fieldset.pkpFormField--color').filter({has: this.page.locator('legend', {hasText: whole(label)})});
    }

    /** Type a colour's code in a colour field's code box (the picker's first box, "hex") and leave it. */
    async typeColour(label, code) {
        const box = this.colourField(label).locator('input').first();
        await expect(box).toBeVisible({timeout: T});
        await box.click();
        await box.fill(code);
        await box.press('Enter');
        await box.blur();
    }

    /** Press "Save" and wait for the theme request's 200 and "Saved". */
    async save() {
        const answered = this.page.waitForResponse(
            (r) => /\/api\/v1\/(contexts\/\d+|site)\/theme/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.saveButton.click();
        const response = await answered;
        expect(response.status(), 'the theme save answers 200').toBe(200);
        await expect(this.savedStatus).toBeVisible({timeout: T});
        return response;
    }
}

class ThemeSettings extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string|null} contextPath a journal's path, or null for the site's own settings
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.theme = new EidosThemeForm(page);
    }

    url() {
        return this.contextPath ? `/index.php/${this.contextPath}/management/settings/website` : '/index.php/index/admin/settings';
    }

    /** Open the page (leaving it first, so a reload really happens) on "Appearance" › "Theme"; returns the form, ready. */
    async goto() {
        await this.page.goto('about:blank');
        await this.page.goto(this.url());
        for (const key of ['appearance', 'theme']) {
            const tab = this.page.locator(`[id="${key}-button"]`).first();
            await expect(tab).toBeVisible({timeout: T});
            if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click();
        }
        await expect(this.theme.themeSelect).toBeVisible({timeout: T});
        await this.theme.ready();
        return this.theme;
    }
}

// ---------------------------------------------------------------------------
// Administration › Site Settings › "Plugins"
// ---------------------------------------------------------------------------

class SitePlugins extends PluginsTab {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        super(page, 'index');
    }

    async goto() {
        await this.page.goto('about:blank');
        await this.page.goto('/index.php/index/admin/settings');
        const tab = this.page.locator('[id="plugins-button"]').first();
        await expect(tab).toBeVisible({timeout: T});
        await tab.click();
        await expect(this.row('eidostheme')).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
    }
}

// ---------------------------------------------------------------------------
// The public pages Eidos draws
// ---------------------------------------------------------------------------

class EidosSite extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath a journal's path ('index' for the site)
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        // The frame
        this.desktopHeader = page.locator('header.header-desktop');
        this.siteName = this.desktopHeader.locator('.header-desktop-name');
        this.logo = this.desktopHeader.locator('img.header-desktop-logo');
        this.tagline = this.desktopHeader.locator('.header-desktop-tagline');
        this.pubIds = this.desktopHeader.locator('.header-desktop-pubids');
        this.utilityMenu = this.desktopHeader.locator('.header-utility-menu');
        this.accountButton = this.utilityMenu.locator('.header-utility-menu-icon');
        this.searchLink = this.utilityMenu.getByRole('link', {name: 'Search', exact: true});
        this.primaryMenu = this.desktopHeader.locator('.header-desktop-nav-main');
        this.footer = page.locator('footer.footer');
        this.skipLinks = page.locator('nav.skip-links a.skip-link:not(.skip-link-mobile-only)');
        // The narrow header
        this.mobileHeader = page.locator('header.header-mobile');
        this.mobileName = this.mobileHeader.locator('.header-mobile-name');
        this.mobileButton = page.locator('#header-mobile-dropdown-button');
        this.mobilePanel = page.locator('#header-mobile-dropdown');
        // The home page
        this.blocks = page.locator('.homepage-blocks > section.homepage-block');
        // A basic page (About, Contact, …)
        this.pageTitle = page.locator('h1.page-title');
        this.pageContent = page.locator('.page-content');
        // The panel pages
        this.panel = page.locator('.system-panel');
        this.panelTitle = this.panel.locator('h1.system-title');
        this.panelForm = this.panel.locator('form.system-form');
        this.panelError = this.panel.locator('.system-form-error');
    }

    /** A context-relative address ('/issue/archive'). */
    url(pathname = '') {
        return `/index.php/${this.contextPath}${pathname}`;
    }

    /** Open a page of the context and wait for its stylesheets. */
    async goto(pathname = '') {
        await this.page.goto(this.url(pathname));
    }

    /** Reload the page shown. */
    async reload() {
        await this.page.reload();
    }

    // -- the header ---------------------------------------------------------

    /** The header's layout class word: 'default', 'boxed' or 'line'. */
    async headerLayout() {
        const cls = (await this.desktopHeader.getAttribute('class')) || '';
        const m = cls.match(/header-desktop-(default|boxed|line)\b/);
        return m ? m[1] : null;
    }

    /** The homepage image in a header slot ('above', 'behind', 'below'). */
    headerImage(slot) {
        return this.page.locator(`.header-desktop-${slot} img`);
    }

    /**
     * A header slot holding the homepage image ('above', 'behind',
     * 'below'): its box is where the picture shows (the image inside is
     * cropped to it, so the image's own box overflows the slot).
     */
    headerImageSlot(slot) {
        return this.page.locator(`.header-desktop-${slot}`).filter({has: this.page.locator('img')});
    }

    /** Every homepage image a header slot shows. */
    headerImages() {
        return this.page.locator('.header-desktop-above img, .header-desktop-behind img, .header-desktop-below img');
    }

    /**
     * An element's box in page coordinates (the document's, not the
     * viewport's, so a scroll in between never moves it), once the page's
     * style sheets are in.
     */
    async box(locator) {
        await this.stylesApplied();
        await expect(locator).toBeVisible({timeout: T});
        return locator.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return {x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height};
        });
    }

    /**
     * The background colour an element stands on: its own, else the first
     * ancestor's that is not transparent.
     */
    async backgroundOf(locator) {
        await this.stylesApplied();
        return locator.first().evaluate((el) => {
            for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
                const c = getComputedStyle(n).backgroundColor;
                if (c && c !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(c)) return c;
            }
            return null;
        });
    }

    /** An element's text colour. */
    async colourOf(locator) {
        await this.stylesApplied();
        return locator.first().evaluate((el) => getComputedStyle(el).color);
    }

    /**
     * Open a drop-down of the header (a reka navigation-menu trigger: the
     * person icon, a primary-menu parent such as "About") and return once
     * the trigger reads open. Two things stand between a press and an open
     * menu (`.reports/flake-1204/u76-eidos/diagnosis.md`):
     *
     * - until the page's script mounts the header (`data-vue-root`, on
     *   DOMContentLoaded, later than the server's HTML a link-driven load
     *   is first read on), the trigger and its drop-down are the server's
     *   raw markup: the drop-down's content stands drawn, and a press on
     *   the trigger does nothing; the mount then replaces both with a
     *   closed menu. reka's own trigger carries `data-state`, so the
     *   press waits for it;
     * - reka opens the menu 200 ms after the pointer reaches the trigger
     *   and toggles it on a click, ignoring a click within 300 ms of that
     *   hover open: a press that reaches the page later (a loaded runner)
     *   closes the menu the hover opened. The app's own race, so the press
     *   is repeated until the trigger reads open, each one judged after
     *   reka's window.
     */
    async openMenuTrigger(trigger) {
        await expect(trigger).toHaveAttribute('data-state', /^(open|closed)$/, {timeout: T});
        await expect(async () => {
            if ((await trigger.getAttribute('data-state')) !== 'open') await trigger.click();
            await expect(trigger).toHaveAttribute('data-state', 'open', {timeout: 1_000});
        }).toPass({timeout: T});
    }

    /**
     * Open the person icon's drop-down and return its content (reka keeps
     * it only while open, so a reader presses right before reading).
     */
    async openAccountMenu() {
        await this.openMenuTrigger(this.accountButton);
        const content = this.utilityMenu.locator('.menu-dropdowns-content');
        await expect(content).toBeVisible({timeout: T});
        return content;
    }

    /** Press an entry of the person icon's drop-down by its words. */
    async pressAccountEntry(name) {
        const content = await this.openAccountMenu();
        await content.getByRole('link', {name, exact: true}).click();
    }

    /** Open a primary-menu entry, through its sub-menu when it has a parent ("About" › "Contact"). */
    async openFromMenu(label, parent) {
        if (parent) {
            await this.openMenuTrigger(this.primaryMenu.getByRole('button', {name: parent, exact: true}));
            await this.primaryMenu.getByRole('link', {name: label, exact: true}).click();
        } else {
            await this.primaryMenu.getByRole('link', {name: label, exact: true}).click();
        }
    }

    // -- the home page ------------------------------------------------------

    /** The home page's blocks by slug, top to bottom ('about', 'how-to-submit', …). */
    async blockSlugs() {
        await expect(this.page.locator('.page-homepage')).toBeAttached({timeout: T});
        return this.blocks.evaluateAll((sections) =>
            sections.map((s) => ([...s.classList].find((c) => c.startsWith('homepage-block-')) || '').replace('homepage-block-', ''))
        );
    }

    /** A home page block by slug. */
    block(slug) {
        return this.page.locator(`section.homepage-block-${slug}`);
    }

    // -- listings -----------------------------------------------------------

    /** An article summary (issue page, home blocks, category, search) by its title, inside an optional scope. */
    summary(title, scope = this.page) {
        return scope.locator('.article-summary').filter({has: this.page.locator('.article-summary-title', {hasText: whole(title)})});
    }

    /** The article summaries' titles inside a scope, in page order. */
    summaryTitles(scope = this.page) {
        return scope.locator('.article-summary .article-summary-title');
    }

    // -- the issue and archive pages ---------------------------------------

    get issueToc() {
        return this.page.locator('.issue-toc').first();
    }

    /** The archive's "Showing …" line. */
    get archiveShowing() {
        return this.page.locator('.page-issues-showing');
    }

    /** The archive's issue links. */
    get archiveItems() {
        return this.page.locator('.page-issues-items > li');
    }

    /** A page link of a paged list ("Goto next page", "Goto 2"). */
    pageLink(name) {
        return this.page.locator('nav.pagination').getByRole('link', {name, exact: true});
    }

    // -- the article page ---------------------------------------------------

    get articleTitle() {
        return this.page.locator('h1.article-title');
    }

    get authors() {
        return this.page.locator('ul.article-authors > li.article-author');
    }

    get sidebar() {
        return this.page.locator('.article-sidebar');
    }

    get highlighted() {
        return this.page.locator('.article-highlighted-metadata');
    }

    /** A metadata block by id slug ('doi', 'version', 'date-submitted', 'keywords'), inside a scope. */
    metadataBlock(id, scope = this.page) {
        return scope.locator(`.metadata-block-id-${id}`);
    }

    /** The metadata blocks' ids inside a scope, in page order. */
    async metadataIds(scope) {
        return scope.locator('.metadata-block').evaluateAll((blocks) =>
            blocks.map((b) => ([...b.classList].find((c) => c.startsWith('metadata-block-id-')) || '').replace('metadata-block-id-', ''))
        );
    }

    /** The article's tabs (desktop triggers). */
    get tabs() {
        return this.page.locator('.article-tabs-list-triggers [role="tab"]');
    }

    tab(name) {
        return this.page.locator('.article-tabs-list-triggers').getByRole('tab', {name: new RegExp(`^\\s*${name}\\b`)});
    }

    /** The shown tab panel. */
    get activePanel() {
        return this.page.locator('.article-tabs-content[data-state="active"]');
    }

    /** The sidebar's "Download": a link for one galley, a button for several. */
    get downloadControl() {
        return this.sidebar.locator('.article-sidebar-top .article-download-button');
    }

    get citeButton() {
        return this.sidebar.getByRole('button', {name: 'Cite', exact: true});
    }

    get shareButton() {
        return this.sidebar.locator('.article-sidebar-share-button');
    }

    /** The "Share" list, open. */
    get shareList() {
        return this.page.locator('ul.share-links');
    }

    /** Open "Cite" and return its "How to Cite" dialog. */
    async openCite() {
        const dialog = this.page.getByRole('dialog').filter({has: this.page.getByRole('heading', {name: 'How to Cite'})});
        // A press before the page's script has mounted the button is lost
        // without a sound (a page reached by the browser's history): press
        // again until the window shows.
        await expect(async () => {
            if (!(await dialog.isVisible())) await this.citeButton.click();
            await expect(dialog).toBeVisible({timeout: 3_000});
        }).toPass({timeout: T});
        await expect(dialog.locator('.csl-entry')).toBeVisible({timeout: T});
        return dialog;
    }

    /**
     * The shown "Comments" panel's comments. The panel fetches them
     * (`api/v1/comments/public`) only once the page's script has mounted
     * it; until the answer it shows its "no comments" prompt above the
     * "add a comment" one, each with its own "Sign in to leave a comment"
     * link. A reader of the panel waits for its comments before anything
     * else in it.
     */
    get commentEntries() {
        return this.activePanel.getByRole('region', {name: 'Comments'}).getByRole('article');
    }

    /** The "Version" block's "Version history" list, opened; returns its links. */
    async openVersionHistory() {
        await this.metadataBlock('version', this.sidebar).getByRole('button', {name: 'Version history'}).click();
        const list = this.page.locator('.dropdown-content[data-state="open"]').filter({has: this.page.locator('.metadata-versions-list')});
        await expect(list).toBeVisible({timeout: T});
        return list.locator('.metadata-versions-list');
    }

    // -- the galley viewer --------------------------------------------------

    get galleyHeader() {
        return this.page.locator('header.page-galley-header');
    }

    // -- panels -------------------------------------------------------------

    /** A panel form box by its id ('username', 'password', 'email', 'givenName'). */
    panelBox(id) {
        return this.panelForm.locator(`[id="${id}"]`);
    }

    /** A panel form button by its words. */
    panelButton(name) {
        return this.panel.getByRole('button', {name, exact: true}).or(this.panel.getByRole('link', {name, exact: true}));
    }

    /** A panel form field's label by the box id. */
    panelLabel(id) {
        return this.panelForm.locator(`label[for="${id}"]`);
    }

    /** The red message under a panel field (by the box id). */
    panelFieldError(id) {
        return this.panelForm.locator('.system-form-field').filter({has: this.page.locator(`[id="${id}"]`)}).locator('.system-form-field-error');
    }

    /** Fill and send the panel's Login form. */
    async login(username, password) {
        await this.panelBox('username').fill(username);
        await this.panelBox('password').fill(password);
        await this.panelForm.getByRole('button', {name: 'Login', exact: true}).click();
    }
}

module.exports = {EidosThemeForm, ThemeSettings, SitePlugins, EidosSite};
