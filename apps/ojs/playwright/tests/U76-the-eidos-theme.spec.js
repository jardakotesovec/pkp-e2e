// @ts-check
/**
 * @file playwright/tests/U76-the-eidos-theme.spec.js
 *
 * The Eidos theme — OJS suite, the parallel part: scenarios 1, 3, 4, 5, 6,
 * 8, 9 and 10 (all {OJS}). Scenarios 2 and 7 (queued jobs) and 11 (the
 * site's own plugins and theme, `@solo`) are in
 * ./serial/U76-the-eidos-theme.spec.js. Scenario 12 is the {OMP OPS}
 * absence; its control (the seeded journal's Plugins list with "Eidos"
 * unticked) is read here, in S1, since the OMP and OPS suites cannot reach
 * the OJS fleet.
 * Spec: docs/specs/U76-the-eidos-theme.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * A1, A3, A4, A9, A10, A18, A22, A23, A34, A38, A39, A60, A61, A63, A66,
 * A68, A69, A70, A72, A73 (each scenario's own "not read" words).
 *
 * Seeding: scenario endpoints only (footnote s1). Every scenario runs on its
 * own scratch journal with throwaway accounts (the username twice as
 * password); a journal "on Eidos" is seeded with
 * `plugins: {eidostheme: {enabled: true}}` and `theme: 'eidos'`, its
 * options through `themeOptions`; S1's journal is switched on screen, as
 * the scenario does. Signed-in actors come from `asUser` (a session minted
 * through the test API, so an Eidos journal's Login panel is never in the
 * way); the visitor is a browser context with an empty storage state
 * (patterns.md parallel lesson 8). S6's second versions are made in the
 * workflow ("Create New Version"), as footnote s1 says. S10 registers on
 * the validation-variant server under the Default Theme, then the Journal
 * Manager chooses "Eidos" on the "Theme" tab, as footnote s1 says. S8's
 * custom page is seeded (`navigationMenuItems[]`).
 */
const {test: base, expect} = require('../support/fixtures.js');
const {PluginsTab} = require('../../../../shared/playwright/pages/CustomContentPages.js');
const {ThemeSettings, EidosSite} = require('../pages/EidosPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {RegisterPage} = require('../pages/RegistrationPages.js');

const T = 30_000;

/** A regular expression for a text as a whole, any run of white space inside it matching any other. */
function whole(text) {
    const esc = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp(`^\\s*${esc}\\s*$`);
}

/** A journal on Eidos (footnote s1). */
const EIDOS = {plugins: {eidostheme: {enabled: true}}, theme: 'eidos'};
const SUMMARY = 'A journal of coastal studies.';
const IMAGE = {file: 'profile-image-400.png'};
const PDF = {label: 'PDF', file: 'article.pdf'};

/** "Homepage Blocks" after the first save of Eidos (Rule 13). */
const DEFAULT_BLOCKS = [
    {label: 'Latest Announcement', checked: true},
    {label: 'About the Journal with Homepage Menu', checked: true},
    {label: 'How to Submit', checked: true},
    {label: 'Current Issue (Table of Contents)', checked: true},
    {label: 'Highlights', checked: false},
    {label: 'Current Issue (Summary)', checked: false},
    {label: 'Latest Publications', checked: false},
    {label: 'Latest Publications by Category', checked: false},
    {label: 'Search', checked: false},
    {label: 'Browse by Category', checked: false},
    {label: 'Recent Issues', checked: false},
];
const ADVANCED_COLOURS = [
    'Page Background Color',
    'Page Text Color',
    'Page Link Color',
    'Header Background Color',
    'Header Text Color',
    'Button Background Color',
    'Button Text Color',
    'Block Background Color',
    'Block Text Color',
    'Footer Background Color',
    'Footer Text Color',
];
const SHARE = ['Email', 'LinkedIn', 'WhatsApp', 'Facebook', 'Reddit', 'X / Twitter', 'Telegram', 'Copy to clipboard'];
const NO_ISSUES = 'This journal has not published any issues.';

/** A visitor: a browser context with no session at all, allowed the clipboard (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use, testInfo) => {
        const context = await browser.newContext({
            baseURL,
            storageState: {cookies: [], origins: []},
            reducedMotion: 'reduce',
            permissions: ['clipboard-read', 'clipboard-write'],
        });
        const page = await context.newPage();
        await use(page);
        // A failed test keeps the visitor's screen too (the fixture page's
        // is the run's error-context.md; the visitor is a context of its own).
        if (testInfo.status !== testInfo.expectedStatus) {
            const shot = await page.locator('body').ariaSnapshot().catch((e) => `(no snapshot: ${e.message})`);
            require('fs').writeFileSync(testInfo.outputPath('visitor-page.aria.yml'), `# ${page.url()}\n${shot}\n`);
        }
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u76${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `users[]`. */
function user(username, givenName, familyName, roles, extra = {}) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles, ...extra};
}

/** A scratch journal with a throwaway Journal Manager `${tag}mg` (and further keys). */
async function seedJournal(ojsApi, tag, {users = [], ...keys} = {}) {
    const answer = await ojsApi.createContext({tag, users: [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), ...users], ...keys});
    return {manager: `${tag}mg`, answer};
}

/** A page of an actor's own signed-in browser context. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Today's date as the journal prints it ("December 3, 2026"), the servers' clock (UTC). */
function todayLong() {
    return new Date().toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'});
}

/** The visible words of a locator, white space collapsed. */
async function words(locator) {
    return (await locator.innerText()).replace(/\s+/g, ' ').trim();
}

/** Whether a's box stands left of b's (same row allowed). */
function leftOf(a, b) {
    return a.x + a.width <= b.x + 1;
}

/** Publish the version the workflow shows (U13's walk): "Publish", its details, "Publish". */
async function publishShownVersion(page, pub) {
    const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
    const panel = await pub.pressPublish({or: confirm});
    if (panel) {
        await pub.fillVersionDetails(panel);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
    }
    await expect(confirm).toBeVisible({timeout: T});
    const published = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.ok(), {timeout: T});
    await confirm.getByRole('button', {name: 'Publish', exact: true}).click();
    await published;
    await expect(page.getByRole('button', {name: 'Unpublish', exact: true})).toBeVisible({timeout: T});
}

test.describe('the Eidos theme', () => {
    test('S1: switching a journal to Eidos and back', {tag: '@smoke'}, async ({asUser, ojsApi, visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {context: {name: 'Coastal Studies', description: SUMMARY}});
        const page = await actorPage(asUser, manager);
        const home = new EidosSite(visitor, tag);
        const howToSubmit = home.block('how-to-submit');
        const defaultHeader = visitor.locator('.pkp_structure_head');

        // "Plugins": "Eidos" unticked under "Theme Plugins"; the "Theme" list
        // offers "Default Theme" alone (Rule 1).
        const plugins = new PluginsTab(page, tag);
        await plugins.goto();
        await expect(plugins.row('eidostheme')).toBeVisible();
        await expect(plugins.enabledBox('eidostheme')).not.toBeChecked();
        await expect(plugins.categoryHeading('eidostheme')).toContainText('Theme Plugins');
        const settings = new ThemeSettings(page, tag);
        let theme = await settings.goto();
        expect(await theme.themeChoices()).toEqual(['Default Theme']);

        // Tick "Eidos": the visitor's home page still has no "How to Submit"
        // box (Rules 1, 3); the Default Theme's header is the control.
        await plugins.goto();
        expect(await plugins.enable('eidostheme')).toBe(200);
        await expect(plugins.enabledBox('eidostheme')).toBeChecked();
        await home.goto();
        await expect(defaultHeader).toBeVisible();
        await expect(howToSubmit).toHaveCount(0);

        // "Theme", before "Save": "Eidos" offered; chosen, its fields show at
        // once, "Header" first on "Default", then "Homepage Image Position" on
        // "Above Header" (Rule 2; Fields).
        theme = await settings.goto();
        expect(await theme.themeChoices()).toEqual(expect.arrayContaining(['Eidos', 'Default Theme']));
        await theme.chooseTheme('Eidos');
        const labels = await theme.fieldLabels();
        expect(labels.slice(0, 3)).toEqual(['Theme', 'Header', 'Homepage Image Position']);
        await expect(theme.input('header', 'default')).toBeChecked();
        await expect(theme.input('homepageImagePosition', 'above')).toBeChecked();

        // "Save": "Saved"; reloaded, "Homepage Blocks" on its defaults (Rules 2, 13).
        await theme.save();
        theme = await settings.goto();
        expect(await theme.chosenTheme()).toBe('Eidos');
        await expect.poll(() => theme.list('homepageBlocks').read(), {timeout: T}).toEqual(DEFAULT_BLOCKS);

        // The visitor's home page: the header (Rules 6, 9).
        await home.reload();
        await expect(defaultHeader).toHaveCount(0);
        await expect(home.siteName).toHaveText(whole('Coastal Studies'));
        await expect(home.searchLink).toBeVisible();
        await expect(home.accountButton).toBeVisible();
        const nameBox = await home.box(home.siteName);
        const utilityBox = await home.box(home.utilityMenu);
        const menuBox = await home.box(home.primaryMenu);
        expect(leftOf(nameBox, utilityBox), 'the name at the left, the account row at the right').toBe(true);
        expect(menuBox.y, 'the primary menu under the name and account row').toBeGreaterThanOrEqual(nameBox.y + nameBox.height - 1);

        // The skip links: the first Tab shows the first (Rule 5).
        await expect(home.skipLinks).toHaveText([
            'Skip to main content',
            'Skip to main navigation menu',
            'Skip to login and user account menu',
            'Skip to site footer',
        ]);
        await visitor.keyboard.press('Tab');
        const focused = visitor.locator('a.skip-link:focus');
        await expect(focused).toHaveText(whole('Skip to main content'));
        await expect(focused).toBeVisible();

        // Between header and footer: the summary, then "How to Submit", and
        // nothing else (Rules 13–17, 21).
        expect(await home.blockSlugs()).toEqual(['about', 'how-to-submit']);
        await expect(home.block('about')).toHaveText(new RegExp(SUMMARY.replace('.', '\\.')));
        await expect(howToSubmit.getByRole('heading', {level: 2})).toHaveText(whole('Submissions'));
        await expect(howToSubmit).toContainText('Read our author guidelines and learn how to submit to Coastal Studies.');
        await expect(howToSubmit.getByRole('link')).toHaveText([/^\s*How to Submit\s*$/]);

        // The footer on its defaults (Rule 12).
        const footer = home.footer;
        await expect(footer.locator('.footer-name')).toHaveText(whole('Coastal Studies'));
        await expect(footer.locator('.footer-description')).toHaveText(whole(SUMMARY));
        await expect(footer.locator('.footer-links').getByRole('link')).toHaveText(['Privacy Policy', 'Contact']);
        const footerPrimary = footer.getByRole('navigation', {name: 'Main menu bottom'});
        await expect(footerPrimary.getByRole('link', {name: 'Current', exact: true})).toBeAttached();
        await expect(footerPrimary.getByRole('link', {name: 'Archives', exact: true})).toBeAttached();
        const footerUser = footer.getByRole('navigation', {name: 'Login and user account menu bottom'});
        await expect(footerUser.getByRole('link')).toHaveText(['Register', 'Login']);
        const bottom = footer.locator('.footer-btm');
        await expect(bottom.locator('.footer-btm-text')).toHaveText(whole('Hosted using Open Journal Systems by Public Knowledge Project.'));
        await expect(bottom.locator('a.footer-btm-logo')).toBeVisible();
        await expect(bottom.locator('.footer-btm-text').getByRole('link', {name: 'Open Journal Systems'})).toHaveAttribute('href', /^https:\/\/pkp\.sfu\.ca\//);
        await expect(bottom.locator('.footer-btm-text').getByRole('link', {name: 'Public Knowledge Project'})).toHaveAttribute('href', /^https:\/\/pkp\.sfu\.ca\/?/);
        const order = await footer.evaluate((f) => {
            const all = [...f.querySelectorAll('*')];
            const at = (sel) => all.indexOf(f.querySelector(sel));
            return [at('.footer-name'), at('.footer-description'), at('.footer-links'), at('[aria-label="Main menu bottom"]'), at('[aria-label="Login and user account menu bottom"]'), at('.footer-btm')];
        });
        expect([...order].sort((a, b) => a - b), 'the footer in that order').toEqual(order);
        expect(order.every((i) => i >= 0)).toBe(true);

        // "How to Submit": the "Submissions" page with its box (Rules 16, 43).
        await howToSubmit.getByRole('link', {name: 'How to Submit'}).click();
        await expect(home.pageTitle).toHaveText(whole('Submissions'));
        await expect(home.pageContent.locator('.notice').first()).toHaveText(whole('Login or Register to make a submission.'));

        // No published issue: "Current" and "Archives" (Rules 24, 25).
        await home.openFromMenu('Current');
        await expect(home.pageTitle).toHaveText(whole('No Current Issue'));
        await expect(visitor.locator('main .notice')).toHaveText(whole(NO_ISSUES));
        await home.openFromMenu('Archives');
        await expect(visitor.locator('h1.page-issues-title')).toHaveText(whole('All Issues'));
        await expect(visitor.locator('.notice')).toHaveText(whole(NO_ISSUES));

        // Back to "Default Theme": "Boxed Layout" first (Rule 6).
        theme = await settings.goto();
        await theme.pick('header', 'boxed');
        await theme.save();
        await home.goto();
        expect(await home.headerLayout()).toBe('boxed');
        const boxedUtility = await home.box(home.utilityMenu);
        const boxedName = await home.box(home.siteName);
        const boxedMenu = await home.box(home.primaryMenu);
        expect(boxedUtility.y + boxedUtility.height, 'the account row on top').toBeLessThanOrEqual(boxedName.y + 1);
        expect(leftOf(boxedName, boxedMenu), 'the primary menu beside the name').toBe(true);
        expect(Math.abs(boxedMenu.y + boxedMenu.height / 2 - (boxedName.y + boxedName.height / 2))).toBeLessThan(boxedName.height + 20);
        theme = await settings.goto();
        await theme.chooseTheme('Default Theme');
        await theme.save();
        await home.reload();
        await expect(defaultHeader).toBeVisible();
        await expect(howToSubmit).toHaveCount(0);

        // Eidos again: "Header" kept on "Boxed Layout"; saved, the blocks are
        // the defaults again and the visitor sees them (Rules 4, 6).
        theme = await settings.goto();
        await theme.chooseTheme('Eidos');
        await expect(theme.input('header', 'boxed')).toBeChecked();
        await theme.save();
        theme = await settings.goto();
        await expect
            .poll(() => theme.list('homepageBlocks').read().then((rows) => rows.filter((r) => r.checked).map((r) => r.label)), {timeout: T})
            .toEqual(['Latest Announcement', 'About the Journal with Homepage Menu', 'How to Submit', 'Current Issue (Table of Contents)']);
        await home.reload();
        await expect(howToSubmit).toBeVisible();
        expect(await home.headerLayout()).toBe('boxed');

        // Nothing sent (Side effects): the Journal Manager's address holds no
        // message but the control, a password reset asked for on that
        // address after every step above, which bounds the wait.
        const managerEmail = `${manager}@mail.test`;
        await home.goto('/login/lostPassword');
        await home.panelBox('email').fill(managerEmail);
        await home.panelForm.getByRole('button', {name: 'Reset Password', exact: true}).click();
        await pkpMail.find({to: managerEmail, subject: 'Password Reset Confirmation'});
        expect(await pkpMail.count({to: managerEmail}), 'the control alone reached the Journal Manager').toBe(1);

        // Control: the seeded journal, "Eidos" unticked there, has no "How to
        // Submit" box (Rule 1).
        const seeded = new EidosSite(visitor, 'publicknowledge');
        await seeded.goto('/en');
        await expect(defaultHeader).toBeVisible();
        await expect(seeded.block('how-to-submit')).toHaveCount(0);

        // Scenario 12's control ({OMP OPS} absence, run here since only the
        // OJS fleet has it): the seeded journal's Journal Manager reads
        // "Eidos", unticked, under "Theme Plugins" (Rule 1). Read-only.
        const maya = new PluginsTab(await actorPage(asUser, 'manager.maya'), 'publicknowledge');
        await maya.goto();
        await expect(maya.row('eidostheme')).toBeVisible();
        await expect(maya.enabledBox('eidostheme')).not.toBeChecked();
        await expect(maya.categoryHeading('eidostheme')).toContainText('Theme Plugins');
    });

    test('S3: the header, the homepage image and the colours', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const dry = `${tag}d`;
        const FOOTER = 'Published by the Coastal Studies Society.';
        const [{manager}] = await Promise.all([
            seedJournal(ojsApi, tag, {
                ...EIDOS,
                context: {name: 'Coastal Studies', description: SUMMARY},
                logo: IMAGE,
                homepageImage: IMAGE,
                printIssn: '0378-5955',
                onlineIssn: '2049-3630',
                pageFooter: FOOTER,
            }),
            seedJournal(ojsApi, dry, {...EIDOS, context: {name: 'Dry Lands'}, themeOptions: {tagline: 'Research from dry lands'}}),
        ]);
        const page = await actorPage(asUser, manager);
        const settings = new ThemeSettings(page, tag);
        const home = new EidosSite(visitor, tag);

        // A logo and a homepage image on "Default" (Rules 6, 8).
        await home.goto();
        expect(await home.headerLayout()).toBe('default');
        const logo = await home.box(home.logo);
        const utility = await home.box(home.utilityMenu);
        const menu = await home.box(home.primaryMenu);
        const ids = await home.box(home.pubIds);
        expect(leftOf(logo, utility)).toBe(true);
        expect(menu.y).toBeGreaterThanOrEqual(logo.y + logo.height - 1);
        expect(leftOf(menu, ids), 'the identifiers at the right of the primary menu').toBe(true);
        await expect(home.pubIds).toHaveText(/ISSN\s*0378-5955/);
        await expect(home.pubIds).toHaveText(/eISSN\s*2049-3630/);
        await expect(home.headerImage('above')).toBeVisible();
        expect((await home.box(home.headerImageSlot('above'))).y, 'the image above the header rows').toBeLessThan(logo.y);
        await expect(home.headerImages()).toHaveCount(1);

        // "Page Footer": the name, the footer text where the summary would
        // stand, then the ISSNs (Rule 12).
        const footerText = await words(home.footer);
        expect(footerText).toContain('Coastal Studies');
        expect(footerText).toContain(FOOTER);
        expect(footerText).not.toContain(SUMMARY);
        expect(footerText.indexOf('Coastal Studies')).toBeLessThan(footerText.indexOf(FOOTER));
        expect(footerText).toMatch(new RegExp(`${FOOTER.replace('.', '\\.')}.*ISSN\\s*0378-5955.*eISSN\\s*2049-3630`));

        // "Tagline" beside the logo (Rule 7).
        let theme = await settings.goto();
        await theme.textBox('tagline').fill('Coastal research since 2025');
        await theme.save();
        await home.reload();
        await expect(home.tagline).toHaveText(whole('Coastal research since 2025'));
        expect(leftOf(await home.box(home.logo), await home.box(home.tagline))).toBe(true);

        // "Boxed Layout" and "Behind Header" (Rules 6–8).
        theme = await settings.goto();
        await theme.pick('header', 'boxed');
        await theme.pick('homepageImagePosition', 'behind');
        await theme.save();
        await home.reload();
        expect(await home.headerLayout()).toBe('boxed');
        const bUtility = await home.box(home.utilityMenu);
        const bIds = await home.box(home.pubIds);
        const bLogo = await home.box(home.logo);
        const bMenu = await home.box(home.primaryMenu);
        expect(bIds.y + bIds.height, 'the identifiers on top').toBeLessThanOrEqual(bLogo.y + 1);
        expect(bUtility.y + bUtility.height, 'the account row on top').toBeLessThanOrEqual(bLogo.y + 1);
        await expect(home.tagline).toBeVisible();
        expect(leftOf(bLogo, bMenu), 'the primary menu beside the logo').toBe(true);
        await expect(home.headerImage('behind')).toBeVisible();
        await expect(home.headerImages()).toHaveCount(1);
        const behind = await home.box(home.headerImageSlot('behind'));
        expect(behind.y).toBeLessThanOrEqual(bUtility.y + 1);
        expect(behind.y + behind.height).toBeGreaterThanOrEqual(bLogo.y + bLogo.height - 1);

        // "One Line" and "Below Header" (Rules 6–8).
        theme = await settings.goto();
        await theme.pick('header', 'line');
        await theme.pick('homepageImagePosition', 'below');
        await theme.save();
        await home.reload();
        expect(await home.headerLayout()).toBe('line');
        const lLogo = await home.box(home.logo);
        const lMenu = await home.box(home.primaryMenu);
        const lUtility = await home.box(home.utilityMenu);
        for (const b of [lMenu, lUtility]) {
            expect(Math.abs(b.y + b.height / 2 - (lLogo.y + lLogo.height / 2)), 'on one line with the logo').toBeLessThan(lLogo.height);
        }
        await expect(home.pubIds).toHaveCount(0);
        await expect(home.tagline).toHaveCount(0);
        await expect(home.desktopHeader).not.toContainText('2049-3630');
        await expect(home.headerImage('below')).toBeVisible();
        await expect(home.headerImages()).toHaveCount(1);
        expect((await home.box(home.headerImageSlot('below'))).y, 'the image under the header').toBeGreaterThanOrEqual(lLogo.y + lLogo.height - 1);

        // "Don't show…": no picture in the header; the about block shows it
        // beside the summary (Rules 8, 15).
        theme = await settings.goto();
        await theme.pick('homepageImagePosition', 'none');
        await theme.save();
        await home.reload();
        await expect(home.logo).toBeVisible();
        await expect(home.headerImages()).toHaveCount(0);
        const about = home.block('about');
        await expect(about).toContainText(SUMMARY);
        await expect(about.locator('img')).toBeVisible();

        // "Primary Color" #1A1A1A: the header's rows and the footer on it,
        // with white text (Rule 10).
        theme = await settings.goto();
        await theme.typeColour('Primary Color', '#1A1A1A');
        await theme.save();
        await home.reload();
        expect(await home.backgroundOf(home.utilityMenu)).toBe('rgb(26, 26, 26)');
        expect(await home.backgroundOf(home.logo)).toBe('rgb(26, 26, 26)');
        expect(await home.backgroundOf(home.footer.locator('.footer-name'))).toBe('rgb(26, 26, 26)');
        expect(await home.colourOf(home.footer.locator('.footer-name'))).toBe('rgb(255, 255, 255)');
        expect(await home.colourOf(home.searchLink)).toBe('rgb(255, 255, 255)');

        // "Advanced Mode": the two simple colours leave, the eleven show in
        // order; "Footer Background Color" #0B3D2E (Fields; Rule 10).
        theme = await settings.goto();
        await expect(theme.colourField('Primary Color')).toBeVisible();
        await theme.pick('colorMode', 'advanced');
        await expect(theme.colourField('Primary Color')).toHaveCount(0);
        await expect(theme.colourField('Accent Color')).toHaveCount(0);
        const fieldsAdvanced = await theme.fieldLabels();
        const firstColour = fieldsAdvanced.indexOf('Page Background Color');
        expect(fieldsAdvanced.slice(firstColour, firstColour + ADVANCED_COLOURS.length)).toEqual(ADVANCED_COLOURS);
        await theme.typeColour('Footer Background Color', '#0B3D2E');
        await theme.save();
        await home.reload();
        expect(await home.backgroundOf(home.footer.locator('.footer-name'))).toBe('rgb(11, 61, 46)');

        // Control: "Dry Lands", no logo: its name and no tagline (Rule 7).
        const dryHome = new EidosSite(visitor, dry);
        await dryHome.goto();
        await expect(dryHome.siteName).toHaveText(whole('Dry Lands'));
        await expect(dryHome.logo).toHaveCount(0);
        await expect(visitor.locator('body')).not.toContainText('Research from dry lands');
    });

    test('S4: a visitor reads an issue and an article', async ({ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const ISSUE2 = {volume: 1, number: 2, year: 2025};
        const ORCID = '0000-0002-1825-0097';
        await seedJournal(ojsApi, tag, {
            ...EIDOS,
            context: {name: 'Coastal Studies', supportedLocales: ['en', 'fr_CA']},
            users: [user(`${tag}au`, 'Ana', 'Ruiz', ['author'])],
            itemsPerPage: 1,
            enableDois: true,
            doiPrefix: '10.1234',
            enabledDoiTypes: ['publication'],
            doiCreationTime: 'publication',
            plugins: {...EIDOS.plugins, citationstylelanguageplugin: {enabled: true}},
            issues: [
                {volume: 1, number: 1, year: 2025, published: true},
                {...ISSUE2, published: true, coverImage: IMAGE, description: 'Papers from the spring meeting.', galleys: [PDF]},
            ],
        });
        const [tidal] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}a`,
                context: tag,
                submitter: `${tag}au`,
                title: 'Tidal Patterns',
                submitted: true,
                published: true,
                issue: ISSUE2,
                author: {orcid: `https://orcid.org/${ORCID}`, orcidIsVerified: true},
                contributors: [{givenName: 'Ben', familyName: 'Okafor', email: `${tag}bo@mail.test`}],
                keywords: ['tides', 'estuaries'],
                citationsRaw: 'Ruiz, A. (2020). Tides of the north. Coastal Letters, 3, 1-9.\nOkafor, B. (2021). Estuaries in change. Marine Notes, 7, 10-20.',
                galleys: [PDF],
                usage: [{daysAgo: 40, fileViews: [3]}, {daysAgo: 10, fileViews: [2]}],
            }),
            ojsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: `${tag}au`, title: 'Storm Surges', submitted: true, published: true, issue: {volume: 1, number: 1, year: 2025}}),
        ]);
        const site = new EidosSite(visitor, tag);

        // The home page: the current issue's table of contents, "DOIs" at the
        // right of the primary menu (Rules 6, 17).
        await site.goto('/en');
        const toc = site.block('issue-toc');
        await expect(site.summary('Tidal Patterns', toc)).toBeVisible();
        await expect(toc.locator('.issue-toc-section-name')).toHaveText(['Articles']);
        await expect(site.pubIds).toHaveText(/DOIs\s*10\.1234/);
        expect(leftOf(await site.box(site.primaryMenu), await site.box(site.pubIds))).toBe(true);

        // Two languages in the person icon's drop-down (Rule 9).
        let menu = await site.openAccountMenu();
        await expect(menu.locator('.user-options-language')).toHaveText(['English', 'français']);
        await expect(menu.locator('.user-options-language-selected')).toHaveText(whole('English'));
        await expect(menu.getByRole('link', {name: 'Login or Register'})).toBeVisible();
        const languages = await menu.locator('.user-options-language').evaluateAll((a) => a.map((x) => x.getBoundingClientRect().y));
        const loginY = await menu.getByRole('link', {name: 'Login or Register'}).evaluate((a) => a.getBoundingClientRect().y);
        expect(Math.max(...languages)).toBeLessThan(loginY);
        await menu.getByRole('link', {name: 'français'}).click();
        await expect(visitor.locator('html')).toHaveAttribute('lang', /^fr/);
        menu = await site.openAccountMenu();
        await expect(menu.locator('.user-options-language-selected')).toHaveText(whole('français'));
        await menu.getByRole('link', {name: 'English'}).click();
        await expect(visitor.locator('html')).toHaveAttribute('lang', /^en/);
        menu = await site.openAccountMenu();
        await expect(menu.locator('.user-options-language-selected')).toHaveText(whole('English'));
        await visitor.keyboard.press('Escape'); // lint-ok: escape the account drop-down (a reka navigation menu, no role=menu) closes as a reader closes it

        // The issue page (Rules 22–24).
        await site.goto('/en');
        await site.openFromMenu('Current');
        const issue = site.issueToc;
        await expect(issue.locator('img.issue-toc-cover-image')).toBeVisible();
        await expect(issue.locator('.issue-toc-vol')).toHaveText(whole('Vol. 1 No. 2'));
        await expect(issue.locator('.issue-toc-year')).toHaveText(whole('2025'));
        // The full-issue galley's button reads "PDF" (its name "PDF of Vol. 1
        // No. 2 (2025)"), not "Full Issue PDF" (T-ojs-1,
        // `.reports/U76/test-ojs-findings.md`).
        await expect(issue.locator('.issue-toc-galleys a')).toHaveText([/^\s*PDF\s*$/]);
        await expect(issue.locator('.issue-toc-galleys').getByRole('link', {name: 'PDF of Vol. 1 No. 2 (2025)'})).toBeVisible();
        expect((await site.box(issue.locator('.issue-toc-galleys'))).y, 'under the heading').toBeGreaterThanOrEqual((await site.box(issue.locator('.issue-toc-identification'))).y);
        await expect(issue.locator('.issue-toc-metadata-published')).toHaveText(new RegExp(`^\\s*Published:\\s+${todayLong()}\\s*$`));
        await expect(issue.locator('.issue-toc-description')).toContainText('Papers from the spring meeting.');
        await expect(issue.locator('.issue-toc-description .reveal-link')).toBeHidden();
        await expect(issue.locator('.issue-toc-section-name')).toHaveText(['Articles']);
        const tidalSummary = site.summary('Tidal Patterns', issue);
        await expect(tidalSummary.locator('.article-summary-authors')).toContainText('Ana Ruiz');
        await expect(tidalSummary.locator('.article-summary-authors')).toContainText('Ben Okafor');

        // The archive, paged: one issue a page, in no fixed order (Rules 25,
        // 26; screen notes ccK3).
        await site.openFromMenu('Archives');
        await expect(site.archiveShowing).toHaveText(whole('Showing 1-1 of 2 issues of Coastal Studies.'));
        await expect(site.archiveItems).toHaveCount(1);
        const firstItem = site.archiveItems.first();
        await expect(firstItem.locator('.issue-summary-cover')).toBeVisible();
        await expect(firstItem.locator('.issue-summary-vol')).toHaveText(/^\s*Vol\. 1 No\. [12]\s*$/);
        await expect(firstItem.locator('.issue-summary-year')).toHaveText(whole('2025'));
        await expect(firstItem).toContainText('View Issue');
        await expect(site.pageLink('Goto next page')).toBeVisible();
        const seen = [await words(firstItem.locator('.issue-summary-vol'))];
        await site.pageLink('Goto next page').click();
        await expect(site.archiveShowing).toHaveText(whole('Showing 2-2 of 2 issues of Coastal Studies.'));
        await expect(site.archiveItems).toHaveCount(1);
        seen.push(await words(site.archiveItems.first().locator('.issue-summary-vol')));
        expect(seen.sort()).toEqual(['Vol. 1 No. 1', 'Vol. 1 No. 2']);

        // The article's page, from the issue page (Rules 5, 28, 31, 32).
        await site.openFromMenu('Current');
        await site.summary('Tidal Patterns', site.issueToc).getByRole('link').first().click();
        await expect(visitor).toHaveTitle('Tidal Patterns | Coastal Studies');
        await expect(site.articleTitle).toHaveText(whole('Tidal Patterns'));
        await expect(site.authors).toHaveCount(2);
        await expect(site.authors.nth(0)).toContainText('Ana Ruiz');
        await expect(site.authors.nth(0).locator('a.orcid-link')).toHaveAttribute('href', new RegExp(`orcid\\.org/${ORCID}$`));
        await expect(site.authors.nth(1)).toContainText('Ben Okafor');
        await expect(site.authors.nth(1).locator('a.orcid-link')).toHaveCount(0);
        const authorsRow = await site.authors.evaluateAll((li) => li.map((l) => Math.round(l.getBoundingClientRect().y)));
        expect(new Set(authorsRow).size, 'the authors on one line').toBe(1);
        await expect(visitor.getByRole('link', {name: 'View author roles and details'})).toBeVisible();
        const doi = site.metadataBlock('doi', site.highlighted);
        await expect(doi.locator('.metadata-block-title')).toHaveText(whole('DOI'));
        await expect(doi.getByRole('link')).toHaveText(/^\s*https:\/\/doi\.org\/10\.1234\/\S+\s*$/);
        expect((await site.box(doi)).y).toBeGreaterThan((await site.box(site.authors.first())).y);
        await expect(site.downloadControl).toHaveText(whole('Download'));
        await expect(site.citeButton).toBeVisible();
        await expect(site.shareButton).toHaveText(whole('Share'));
        await expect(site.metadataBlock('version', site.sidebar).getByRole('button', {name: 'Version history'})).toBeVisible();
        await expect(site.metadataBlock('date-submitted', site.sidebar)).toBeVisible();

        // The tabs: no "Peer Review", no "Comments"; "Article" open (Rule 33).
        await expect(site.tabs).toHaveText([/Article/, /Metrics/, /Metadata/]);
        await expect(site.tab('Article')).toHaveAttribute('data-state', 'active');

        // "Article": abstract, references, author details (Rules 28, 34).
        const panel = site.activePanel;
        await expect(panel.locator('.article-section-title')).toHaveText(['Abstract', 'References', 'Author Details']);
        await expect(panel.locator('.article-section-references p')).toHaveText([/Tides of the north/, /Estuaries in change/]);
        const details = panel.locator('.author-detail');
        await expect(details).toHaveCount(2);
        await expect(details.nth(0).locator('.author-detail-name')).toContainText('Ana Ruiz');
        await expect(details.nth(0).locator('a.orcid-link')).toBeVisible();
        await expect(details.nth(1).locator('.author-detail-name')).toHaveText(whole('Ben Okafor'));
        await expect(details.nth(1).locator('a.orcid-link')).toHaveCount(0);
        await visitor.getByRole('link', {name: 'View author roles and details'}).click();
        await expect(visitor).toHaveURL(/[?&]section=article#authors$/);
        await expect(site.tab('Article')).toHaveAttribute('data-state', 'active');
        await expect(visitor.locator('#authors')).toBeInViewport();

        // The galley's viewer and back (Rules 29, 38).
        const articleUrl = visitor.url().replace(/[?#].*$/, '');
        await site.downloadControl.click();
        await expect(site.galleyHeader).toBeVisible();
        await expect(site.galleyHeader).toContainText('Tidal Patterns');
        await expect(site.galleyHeader.locator('a.page-galley-download')).toHaveText(/Download/);
        await expect(site.galleyHeader.locator('a.page-galley-backlink')).toBeVisible();
        await site.galleyHeader.locator('a.page-galley-backlink').click();
        await expect(site.articleTitle).toHaveText(whole('Tidal Patterns'));
        expect(visitor.url().replace(/[?#].*$/, '')).toBe(articleUrl);

        // "Cite" (Rule 29).
        const cite = await site.openCite();
        const apa = await words(cite.locator('.csl-entry'));
        expect(apa).toContain('Tidal Patterns');
        await cite.getByRole('combobox', {name: 'More Citation Formats'}).selectOption({label: 'Vancouver'});
        await expect.poll(() => words(cite.locator('.csl-entry')), {timeout: T}).not.toBe(apa);
        await expect(cite.locator('.csl-entry')).toContainText('Tidal Patterns');
        await cite.getByRole('button', {name: 'Copy to clipboard'}).click();
        await expect(cite.getByRole('alert')).toHaveText(whole('Copied'));
        await cite.getByRole('button', {name: 'Close'}).click();
        await expect(cite).toBeHidden();

        // "Share" (Rule 30).
        await site.shareButton.click();
        const shares = site.shareList.locator('li');
        await expect(shares).toHaveText(SHARE.map((s) => new RegExp(`^\\s*${s.replace(/[/]/g, '\\/')}\\s*$`)));
        await site.shareList.getByRole('button', {name: 'Copy to clipboard'}).click();
        await expect(site.shareList.getByRole('alert')).toHaveText(whole('Copied'));
        await visitor.keyboard.press('Escape'); // lint-ok: escape the "Share" popover (reka, no role=menu) closes as a reader closes it

        // "Metadata" and "Metrics" (Rules 33, 35).
        await site.tab('Metadata').click();
        await expect(visitor).toHaveURL(/\?section=metadata$/);
        const keywords = site.metadataBlock('keywords', site.activePanel);
        await expect(keywords.locator('.metadata-block-title')).toHaveText(whole('Keywords'));
        await expect(keywords.locator('.metadata-block-content')).toContainText('tides');
        await expect(keywords.locator('.metadata-block-content')).toContainText('estuaries');
        await expect(site.metadataBlock('keywords', site.sidebar)).toHaveCount(0);
        await expect(site.metadataBlock('keywords', site.highlighted)).toHaveCount(0);
        // That address, opened again.
        await visitor.goto(visitor.url());
        await expect(site.articleTitle).toHaveText(whole('Tidal Patterns'));
        await expect(site.tab('Metadata')).toHaveAttribute('data-state', 'active');
        await site.tab('Metrics').click();
        await expect(site.activePanel.locator('canvas')).toBeVisible();

        // A narrow window (Rules 9, 32, 33).
        await visitor.setViewportSize({width: 390, height: 844});
        await site.goto('/en');
        await expect(site.mobileName).toHaveText(whole('Coastal Studies'));
        await expect(site.mobileButton).toBeVisible();
        await site.mobileButton.click();
        await expect(site.mobilePanel).toHaveAttribute('data-open', 'true');
        await expect(site.mobilePanel.getByRole('searchbox', {name: 'Search'})).toBeVisible();
        await expect(site.mobilePanel.locator('.header-mobile-primary-menu').getByRole('link', {name: 'Current', exact: true})).toBeVisible();
        await expect(site.mobilePanel.locator('.user-options-language')).toHaveText(['English', 'français']);
        await expect(site.mobilePanel.getByRole('link', {name: 'Login or Register'})).toBeVisible();
        // "Close" is the panel's keyboard way out (it takes focus at the
        // panel's end; the panel's own layer lies over it for a pointer).
        const close = site.mobilePanel.getByRole('button', {name: 'Close'});
        await close.focus();
        await close.press('Enter');
        await expect(site.mobilePanel).toHaveAttribute('data-open', 'false');
        await site.goto(`/en/article/view/${tidal.submissionId}`);
        const tabsIcons = visitor.locator('.article-tabs-popover-trigger');
        await expect(tabsIcons).toBeVisible();
        await tabsIcons.click();
        await expect(visitor.locator('.article-tabs-popover-item-label-text')).toHaveText(['Article', 'Metrics', 'Metadata']);
        await visitor.keyboard.press('Escape'); // lint-ok: escape the tabs' "Expand" popover (reka, no role=menu) closes as a reader closes it
        const lastSide = site.sidebar.locator('.metadata-block').last();
        expect((await site.box(doi)).y, 'the DOI block after the column').toBeGreaterThan((await site.box(lastSide)).y);
        await visitor.setViewportSize({width: 1280, height: 720});

        // Control: "Vol. 1 No. 1 (2025)" lists "Storm Surges", not "Tidal Patterns" (Rule 22).
        await site.goto('/en/issue/archive');
        const other = site.archiveItems.filter({has: visitor.locator('.issue-summary-vol', {hasText: whole('Vol. 1 No. 1')})});
        if (!(await other.count())) await site.pageLink('Goto next page').click();
        await site.archiveItems.first().locator('a.page-issues-item-link').click();
        await expect(site.issueToc.locator('.issue-toc-vol')).toHaveText(whole('Vol. 1 No. 1'));
        await expect(site.summary('Storm Surges', site.issueToc)).toBeVisible();
        await expect(site.summary('Tidal Patterns', site.issueToc)).toHaveCount(0);
    });

    test('S5: issue and article display options', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const ISSUE2 = {volume: 1, number: 2, year: 2025};
        const {manager} = await seedJournal(ojsApi, tag, {
            ...EIDOS,
            context: {name: 'Coastal Studies'},
            users: [user(`${tag}au`, 'Ana', 'Ruiz', ['author'])],
            issues: [
                {volume: 1, number: 1, year: 2025, published: true, coverImage: IMAGE},
                {...ISSUE2, published: true, coverImage: IMAGE},
            ],
        });
        const [tidal, storm] = await Promise.all([
            ojsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: `${tag}au`, title: 'Tidal Patterns', submitted: true, published: true, issue: ISSUE2, coverImage: IMAGE, keywords: ['tides'], galleys: [PDF]}),
            ojsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: `${tag}au`, title: 'Storm Surges', submitted: true, published: true, issue: ISSUE2, galleys: [PDF, {label: 'HTML', file: 'article.html'}]}),
        ]);
        const page = await actorPage(asUser, manager);
        const settings = new ThemeSettings(page, tag);
        const site = new EidosSite(visitor, tag);
        const tidalIn = (scope) => site.summary('Tidal Patterns', scope);
        const stormIn = (scope) => site.summary('Storm Surges', scope);

        // On its default: no "Download", no cover beside either (Rule 27).
        await site.goto('/issue/current');
        await expect(tidalIn(site.issueToc)).toBeVisible();
        await expect(stormIn(site.issueToc)).toBeVisible();
        await expect(site.issueToc.locator('.article-summary-galley-root')).toHaveCount(0);
        await expect(site.issueToc.locator('img.article-summary-cover')).toHaveCount(0);

        // "Show a link to download galleys." (Rules 17, 27).
        let theme = await settings.goto();
        await theme.pick('issueToc', 'galleys');
        await theme.save();
        await site.goto('/issue/current');
        await expect(tidalIn(site.issueToc).locator('a.galley-link')).toHaveText([/Download/]);
        await expect(stormIn(site.issueToc).getByRole('button', {name: 'Download'})).toBeVisible();
        await expect(site.issueToc.locator('img.article-summary-cover')).toHaveCount(0);
        await stormIn(site.issueToc).getByRole('button', {name: 'Download'}).click();
        await expect(visitor.locator('a.galley-link:visible').filter({hasNotText: 'Download'})).toHaveText([/PDF/, /HTML/]);
        await visitor.keyboard.press('Escape'); // lint-ok: escape the "Download" list (reka popover, no role=menu) closes as a reader closes it
        await tidalIn(site.issueToc).locator('a.galley-link').click();
        await expect(site.galleyHeader).toBeVisible();
        await expect(site.galleyHeader).toContainText('Tidal Patterns');
        await site.goto('');
        const homeToc = site.block('issue-toc');
        await expect(tidalIn(homeToc).locator('a.galley-link')).toHaveText([/Download/]);
        await expect(stormIn(homeToc).getByRole('button', {name: 'Download'})).toBeVisible();

        // "Show the article cover image." (Rule 27).
        theme = await settings.goto();
        await theme.pick('issueToc', 'covers');
        await theme.save();
        await site.goto('/issue/current');
        await expect(tidalIn(site.issueToc).locator('img.article-summary-cover')).toBeVisible();
        await expect(site.issueToc.locator('.article-summary-galley-root')).toHaveCount(0);
        await expect(site.issueToc.getByText('Download', {exact: true})).toHaveCount(0);

        // "Issue Archives" on the gallery (Rule 26).
        theme = await settings.goto();
        await theme.pick('issueArchives', 'covers');
        await theme.save();
        await site.goto('/issue/archive');
        await expect(visitor.locator('main.page-issues-covers')).toBeVisible();
        await expect(site.archiveItems).toHaveCount(2);
        await expect(site.archiveItems.locator('img')).toHaveCount(2);
        expect((await site.archiveItems.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).sort()).toEqual([
            expect.stringMatching(/Vol\. 1 No\. 1.*2025/),
            expect.stringMatching(/Vol\. 1 No\. 2.*2025/),
        ]);
        await expect(visitor.locator('main').getByText('View Issue').filter({visible: true})).toHaveCount(0);
        await expect(visitor.locator('main').getByText(/Vol\. 1 No\. 1/).filter({visible: true}).first()).toBeVisible();
        const [c1, c2] = [await site.box(site.archiveItems.nth(0)), await site.box(site.archiveItems.nth(1))];
        expect(Math.abs(c1.y - c2.y), 'the covers side by side in a grid').toBeLessThan(5);

        // "Issue Archives" on the short list (Rule 26).
        theme = await settings.goto();
        await theme.pick('issueArchives', 'list');
        await theme.save();
        await site.goto('/issue/archive');
        await expect(visitor.locator('main.page-issues-list')).toBeVisible();
        await expect(site.archiveItems).toHaveCount(2);
        for (const n of [0, 1]) {
            await expect(site.archiveItems.nth(n)).toContainText('2025');
            await expect(site.archiveItems.nth(n)).toContainText(/Vol\. 1 No\. [12]/);
            await expect(site.archiveItems.nth(n)).toContainText('View Issue');
        }

        // The metadata lists changed (Rules 31, 32).
        theme = await settings.goto();
        await theme.list('highlightArticleMetadata').box('Keywords').check();
        await theme.list('sidebarArticleMetadata').box('Date submitted').uncheck();
        await theme.save();
        await site.goto(`/article/view/${tidal.submissionId}`);
        const kw = site.metadataBlock('keywords', site.highlighted);
        await expect(kw.locator('.metadata-block-title')).toHaveText(whole('Keywords'));
        await expect(kw.locator('.metadata-block-content')).toHaveText(whole('tides'));
        const [kwLabel, kwValue] = [await site.box(kw.locator('.metadata-block-title')), await site.box(kw.locator('.metadata-block-content'))];
        expect(leftOf(kwLabel, kwValue), 'the label beside the value').toBe(true);
        expect((await site.box(kw)).y).toBeGreaterThan((await site.box(site.authors.first())).y);
        await expect(site.metadataBlock('version', site.sidebar)).toBeVisible();
        await expect(site.metadataBlock('date-submitted', site.sidebar)).toHaveCount(0);

        // Control: the column has no "Keywords" block (Rule 32).
        await expect(site.metadataBlock('keywords', site.sidebar)).toHaveCount(0);
        expect(storm.submissionId).toBeGreaterThan(0);
    });
    test('S6: an article\'s comments, an earlier version and a preview', async ({asUser, ojsApi, visitor, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const nreed = `${tag}nr`;
        const {manager} = await seedJournal(ojsApi, tag, {
            ...EIDOS,
            context: {name: 'Coastal Studies'},
            enablePublicComments: true,
            users: [user(`${tag}au`, 'Ana', 'Ruiz', ['author']), user(nreed, 'Nora', 'Reed', ['reader'])],
        });
        const [tidal, storm, dunes] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}a`,
                context: tag,
                submitter: `${tag}au`,
                title: 'Tidal Patterns',
                submitted: true,
                published: true,
                userComments: [
                    {user: nreed, text: 'A first comment on tides.', approved: true},
                    {user: nreed, text: 'A second comment on tides.', approved: true},
                ],
            }),
            ojsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: `${tag}au`, title: 'Storm Surges', submitted: true, published: true}),
            ojsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: `${tag}au`, title: 'Coastal Dunes', submitted: true, published: true}),
        ]);

        // The second versions, made in the workflow (footnote s1): "Storm
        // Surges" published again, "Coastal Dunes" left unpublished.
        const page = await actorPage(asUser, manager);
        const pub = new PublishScreen(page, tag);
        await pub.gotoWorkflow(storm.submissionId);
        await pub.confirmVersionDialog(await pub.openCreateVersionDialog());
        await new WorkflowPage(page, tag).expectVersionLoaded();
        await publishShownVersion(page, pub);
        await pub.gotoWorkflow(dunes.submissionId);
        await pub.confirmVersionDialog(await pub.openCreateVersionDialog());
        await new WorkflowPage(page, tag).expectVersionLoaded();

        // "Comments" with public comments on (Rules 33, 37).
        const site = new EidosSite(visitor, tag);
        await site.goto(`/article/view/${tidal.submissionId}`);
        await expect(site.tabs).toHaveText([/^\s*Article\s*$/, /^\s*Comments\s*2\s*$/, /^\s*Metrics\s*$/, /^\s*Metadata\s*$/]);
        await site.tab('Comments').click();
        const comments = site.activePanel;
        const entries = site.commentEntries;
        await expect(entries).toHaveCount(2);
        await expect(entries.filter({hasText: 'A first comment on tides.'})).toHaveCount(1);
        await expect(entries.filter({hasText: 'A second comment on tides.'})).toHaveCount(1);
        await expect(comments.getByRole('link', {name: 'Sign in to leave a comment', exact: true})).toBeVisible();

        // Signing in from "Comments": back on the tab (Rule 37).
        const noraContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        try {
            const noraPage = await noraContext.newPage();
            const nora = new EidosSite(noraPage, tag);
            await nora.goto(`/article/view/${tidal.submissionId}`);
            await nora.tab('Comments').click();
            // The panel's comments first: until they arrive it offers its
            // sign-in link twice (`EidosSite.commentEntries`).
            await expect(nora.commentEntries).toHaveCount(2);
            await nora.activePanel.getByRole('link', {name: 'Sign in to leave a comment', exact: true}).click();
            await expect(nora.panelTitle).toHaveText(whole('Login'));
            await nora.login(nreed, `${nreed}${nreed}`);
            await expect(noraPage).toHaveURL(new RegExp(`/article/view/${tidal.submissionId}.*section=comments`));
            await expect(nora.tab('Comments')).toHaveAttribute('data-state', 'active');
            const addComment = nora.activePanel.getByRole('group', {name: 'Add a comment'});
            await expect(addComment.getByRole('textbox')).toBeVisible();
            await expect(nora.activePanel.getByRole('button', {name: 'Submit comment'})).toBeVisible();
        } finally {
            await noraContext.close();
        }

        // An earlier version's page (Rules 28, 31).
        await site.goto(`/article/view/${storm.submissionId}`);
        const currentUrl = visitor.url();
        const history = await site.openVersionHistory();
        await expect(history.getByRole('listitem')).toHaveText([/Version of Record 1\.1/, /Version of Record 1\.0/]);
        await history.getByRole('link', {name: 'Version of Record 1.0'}).click();
        await expect(visitor).toHaveURL(new RegExp(`/article/view/${storm.submissionId}/version/\\d+`));
        const notice = visitor.locator('.notice, [role="alert"]').filter({hasText: 'This is an outdated version published on'});
        await expect(notice).toHaveText(new RegExp(`This is an outdated version published on ${todayLong()}\\. Read the most recent version\\.`));
        await notice.getByRole('link', {name: 'most recent version'}).click();
        await expect(site.articleTitle).toHaveText(whole('Storm Surges'));
        expect(visitor.url().replace(/[?#].*$/, '').replace(/\/en(?=\/)/, '')).toBe(currentUrl.replace(/[?#].*$/, '').replace(/\/en(?=\/)/, ''));

        // An editor's preview (Actors row 5; Rule 28).
        await pub.gotoWorkflow(dunes.submissionId);
        await new WorkflowPage(page, tag).expectVersionLoaded();
        await pub.pressPreview();
        const preview = new EidosSite(page, tag);
        await expect(preview.articleTitle).toHaveText(whole('Coastal Dunes'));
        const previewBox = page.locator('.notice, [role="alert"]').filter({hasText: 'This is a preview and has not been published.'});
        await expect(previewBox).toHaveText(/^\s*This is a preview and has not been published\.\s*View submission\s*$/);
        await expect(previewBox.getByRole('link', {name: 'View submission'})).toBeVisible();
        expect((await preview.box(previewBox)).y).toBeLessThan((await preview.box(preview.articleTitle)).y);

        // Control: the current version of "Storm Surges" has no outdated box (Rule 28).
        await site.goto(`/article/view/${storm.submissionId}`);
        await expect(site.articleTitle).toHaveText(whole('Storm Surges'));
        await expect(visitor.getByText('This is an outdated version')).toHaveCount(0);
    });

    test('S8: the About pages and "Submissions"', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const dry = `${tag}d`;
        const PRIVACY = 'We keep your data safe.';
        const NOT_ACCEPTING = 'This journal is not accepting submissions at this time.';
        const MAKE_NEW = 'Make a new submission to the Articles section.';
        const [, {manager: dryManager}] = await Promise.all([
            seedJournal(ojsApi, tag, {
                ...EIDOS,
                context: {name: 'Coastal Studies', contactName: 'Mara Quinn', contactEmail: 'mara.quinn@mail.test'},
                about: 'Founded by coastal researchers.',
                privacyStatement: PRIVACY,
                mailingAddress: '1 Harbour Road, Bergen',
                contactPhone: '555-0100',
                supportName: 'Sam Lee',
                supportEmail: 'sam.lee@mail.test',
                supportPhone: '555-0199',
                sections: [{abbrev: 'ART', title: 'Articles', policy: 'Original research on coasts.'}],
                navigationMenuItems: [{title: 'Reader Notes', path: 'reader-notes', content: 'Notes for our readers.', menu: 'primary'}],
                users: [
                    user(`${tag}ed`, 'Ada', 'Lovelace', ['editor'], {affiliation: 'University of Bergen'}),
                    user(`${tag}bc`, 'Ben', 'Carter', ['reader'], {affiliation: 'University of Oslo', pastRoles: [{role: 'sectionEditor'}]}),
                    user(`${tag}pm`, 'Pia', 'Moss', ['author']),
                ],
            }),
            seedJournal(ojsApi, dry, {...EIDOS, context: {name: 'Dry Lands'}, disableSubmissions: true}),
        ]);
        const site = new EidosSite(visitor, tag);
        const year = String(new Date().getUTCFullYear());

        // "About the Journal" and "Privacy Statement" from the header's
        // "About" menu (Rule 42).
        await site.goto();
        await site.openFromMenu('About the Journal', 'About');
        await expect(site.pageTitle).toHaveText(whole('About the Journal'));
        await expect(site.pageContent).toHaveText(whole('Founded by coastal researchers.'));
        await site.openFromMenu('Privacy Statement', 'About');
        await expect(site.pageTitle).toHaveText(whole('Privacy Statement'));
        await expect(site.pageContent).toHaveText(whole(PRIVACY));

        // A custom page: the journal's address followed by "reader-notes" (Rule 42).
        await site.goto('/reader-notes');
        await expect(site.pageTitle).toHaveText(whole('Reader Notes'));
        await expect(site.pageContent).toHaveText(whole('Notes for our readers.'));

        // "Contact" (Rule 44).
        await site.openFromMenu('Contact', 'About');
        await expect(site.pageTitle).toHaveText(whole('Contact'));
        const contact = site.pageContent;
        await expect(contact.getByRole('heading', {level: 2})).toHaveText(['Mailing Address', 'Principal Contact', 'Support Contact']);
        const contactText = await words(contact);
        expect(contactText).toContain('Mailing Address 1 Harbour Road, Bergen');
        expect(contactText).toContain('Principal Contact Mara Quinn 555-0100 mara.quinn@mail.test');
        expect(contactText).toContain('Support Contact Sam Lee 555-0199 sam.lee@mail.test');

        // "Editorial Masthead" and "Editorial History" (Rules 45, 46).
        await site.openFromMenu('Editorial Masthead', 'About');
        await expect(site.pageTitle).toHaveText(whole('Editorial Masthead'));
        const ada = visitor.locator('.masthead-user').filter({hasText: 'Ada Lovelace'});
        await expect(ada.locator('.masthead-user-date-start')).toHaveText(whole(`(${year} – current)`));
        await expect(ada.locator('.masthead-user-affiliation')).toHaveText(whole('University of Bergen'));
        const adaSection = visitor.locator('.page-masthead-section').filter({has: ada});
        await expect(adaSection.getByRole('heading', {level: 2})).toHaveText(whole('Journal editor'));
        await expect(visitor.locator('.masthead-user').filter({hasText: 'Ben Carter'})).toHaveCount(0);
        const historyLine = site.pageContent.locator('p').filter({hasText: 'View the full'});
        await expect(historyLine).toHaveText(whole('View the full editorial history.'));
        await historyLine.getByRole('link', {name: 'editorial history'}).click();
        await expect(site.pageTitle).toHaveText(whole('Editorial History'));
        await expect(site.pageContent).toContainText('This section lists past contributors.');
        const ben = visitor.locator('.masthead-user').filter({hasText: 'Ben Carter'});
        await expect(ben.locator('.masthead-user-affiliation')).toHaveText(whole('University of Oslo'));
        const historyText = await words(site.pageContent);
        expect(historyText).toMatch(/This section lists past contributors\..*Section editor.*Ben Carter/);
        await expect(visitor.locator('.masthead-user').filter({hasText: 'Ada Lovelace'})).toHaveCount(0);

        // "Submissions", signed out (Rule 43).
        await site.openFromMenu('Submissions', 'About');
        await expect(site.pageTitle).toHaveText(whole('Submissions'));
        const box = site.pageContent.locator('.notice').first();
        await expect(box).toHaveText(whole('Login or Register to make a submission.'));
        await expect(box.getByRole('link')).toHaveText(['Login', 'Register']);
        const submissionsText = await words(site.pageContent);
        expect(submissionsText).toContain('Articles Original research on coasts.');
        expect(submissionsText).not.toContain(MAKE_NEW);
        expect(submissionsText).toContain(`Privacy Statement ${PRIVACY}`);
        // Control: no "not accepting" sentence here (Rule 43).
        expect(submissionsText).not.toContain(NOT_ACCEPTING);

        // "Submissions", signed in as the Author (Rule 43).
        const piaPage = await actorPage(asUser, `${tag}pm`);
        const pia = new EidosSite(piaPage, tag);
        await pia.goto('/about/submissions');
        await expect(pia.pageTitle).toHaveText(whole('Submissions'));
        await expect(pia.pageContent).toContainText(MAKE_NEW);
        await pia.pageContent.getByRole('link', {name: 'view your pending submissions'}).click();
        await expect(piaPage).toHaveURL(/\/dashboard\/mySubmissions/);
        await expect(piaPage.getByRole('navigation', {name: 'Site Navigation'}).getByRole('button', {name: 'My Submissions as Author'})).toBeVisible();

        // "Submissions", not accepting: the visitor and the Journal Manager (Rule 43).
        const dryVisitor = new EidosSite(visitor, dry);
        await dryVisitor.goto('/about/submissions');
        await expect(dryVisitor.pageTitle).toHaveText(whole('Submissions'));
        await expect(dryVisitor.pageContent).toHaveText(whole(NOT_ACCEPTING));
        const dryManagerSite = new EidosSite(await actorPage(asUser, dryManager), dry);
        await dryManagerSite.goto('/about/submissions');
        await expect(dryManagerSite.pageTitle).toHaveText(whole('Submissions'));
        await expect(dryManagerSite.pageContent).toHaveText(whole(NOT_ACCEPTING));
    });

    test('S9: login, a password reset and registration', async ({asUser, ojsApi, visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const nreed = `${tag}nr`;
        const nreedEmail = `${nreed}@mail.test`;
        await seedJournal(ojsApi, tag, {...EIDOS, context: {name: 'Coastal Studies'}, users: [user(nreed, 'Nora', 'Reed', ['reader'])]});
        const site = new EidosSite(visitor, tag);
        const noFrame = async (s) => {
            await expect(s.panel).toBeVisible();
            await expect(s.page.locator('header.header-desktop, header.header-mobile, footer.footer, nav')).toHaveCount(0);
        };

        // Login, from the person icon (Rules 9, 47, 48).
        await site.goto();
        await site.pressAccountEntry('Login or Register');
        await noFrame(site);
        await expect(site.panelTitle).toHaveText(whole('Login'));
        await expect(site.panel.locator('.system-desc')).toHaveText(whole('Sign in to your account at Coastal Studies.'));
        await expect(site.panel.locator('.system-desc').getByRole('link', {name: 'Coastal Studies'})).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}(/en)?/index$`));
        await expect(site.panelForm.getByLabel('Username or Email')).toBeVisible();
        await expect(site.panelForm.getByLabel('Password', {exact: false}).first()).toBeVisible();
        await expect(site.panelForm.getByRole('link', {name: 'Forgot your password?'})).toBeVisible();
        await expect(site.panelForm.getByRole('checkbox', {name: 'Keep me logged in'})).not.toBeChecked();
        await expect(site.panelForm.getByRole('button', {name: 'Login', exact: true})).toBeVisible();
        await expect(site.panelForm.getByRole('link', {name: 'Create Account'})).toBeVisible();
        const labelOrder = await site.panelForm.evaluate((f) => f.innerText.replace(/\s+/g, ' '));
        expect(labelOrder).toMatch(/Username or Email.*Password.*Forgot your password\?.*Keep me logged in.*Login.*Create Account/);

        // A refused sign-in: the message in red above the fields (Rule 48).
        await site.login(nreed, 'wrong-password');
        await expect(site.panelError).toBeVisible();
        const errorColour = await site.backgroundOf(site.panelError);
        const [r, g, b] = (errorColour || '').match(/\d+/g).map(Number);
        expect(r > g + 60 && r > b + 60, `a red box: ${errorColour}`).toBe(true);
        expect((await site.box(site.panelError)).y).toBeLessThan((await site.box(site.panelBox('username'))).y);

        // Signed in: the drop-down's "Logged in as", "Logout", then the user menu (Rule 9).
        await site.panelBox('password').fill(`${nreed}${nreed}`);
        await site.panelForm.getByRole('button', {name: 'Login', exact: true}).click();
        await expect(visitor).not.toHaveURL(/\/login/);
        await site.goto();
        let menu = await site.openAccountMenu();
        const loggedIn = menu.locator('.logged-in-as');
        expect(await words(loggedIn)).toBe(`Logged in as ${nreed} Logout`);
        await expect(loggedIn.getByRole('link', {name: 'Logout'})).toBeVisible();
        const userMenu = menu.locator('.user-options-user-menu');
        await expect(userMenu.getByRole('link').first()).toBeVisible();
        expect((await site.box(userMenu)).y, 'the user menu after').toBeGreaterThan((await site.box(loggedIn)).y);
        await loggedIn.getByRole('link', {name: 'Logout'}).click();
        await site.goto();
        menu = await site.openAccountMenu();
        await expect(menu.getByRole('link', {name: 'Login or Register'})).toBeVisible();

        // "Reset Password" (Rules 47, 49, 53).
        await menu.getByRole('link', {name: 'Login or Register'}).click();
        await site.panelForm.getByRole('link', {name: 'Forgot your password?'}).click();
        await noFrame(site);
        await expect(site.panelTitle).toHaveText(whole('Reset Password'));
        await expect(site.panelForm).toContainText('Enter your account email address below and an email will be sent with instructions on how to reset your password.');
        await expect(site.panelLabel('email')).toContainText("Registered user's email");
        await expect(site.panelForm.getByRole('button', {name: 'Reset Password', exact: true})).toBeVisible();
        await expect(site.panelForm.getByRole('link', {name: 'Create Account'})).toBeVisible();
        await site.panelBox('email').fill(nreedEmail);
        await site.panelForm.getByRole('button', {name: 'Reset Password', exact: true}).click();
        await expect(site.panelForm).toHaveCount(0);
        await noFrame(site);
        await expect(site.panelTitle).not.toHaveText('');
        await expect(site.panel).not.toContainText('Coastal Studies');
        expect((await words(site.panel)).length).toBeGreaterThan((await words(site.panelTitle)).length);

        // The form the email opens: under the editorial header (Rule 47).
        const mail = await pkpMail.find({to: nreedEmail, subject: 'Password Reset Confirmation'});
        const full = await pkpMail.fullMessage(mail.ID);
        const link = ((full.Text || full.HTML).match(/https?:\/\/[^\s<>"']+resetPassword[^\s<>"']*/) || [])[0];
        expect(link, 'the reset link in the email').toBeTruthy();
        await visitor.goto(link.replace(/&amp;/g, '&'));
        await expect(visitor.getByRole('heading', {name: 'Reset Password'}).first()).toBeVisible();
        await expect(visitor.getByLabel('New password', {exact: false}).first()).toBeVisible();
        await expect(visitor.getByLabel('Repeat new password', {exact: false}).first()).toBeVisible();
        await expect(visitor.getByRole('button', {name: 'Save', exact: true})).toBeVisible();
        await expect(site.panel).toHaveCount(0);
        await expect(visitor.locator('header').first()).toContainText('Coastal Studies');

        // The registration form, from Login (Fields; Rule 50).
        await site.goto('/login');
        await site.panelForm.getByRole('link', {name: 'Create Account'}).click();
        await noFrame(site);
        await expect(site.panelTitle).toHaveText(whole('Create Account'));
        await expect(site.panel.locator('.system-desc')).toHaveText(whole('Sign up for a new account at Coastal Studies.'));
        await expect(site.panelForm.locator('legend')).toHaveText([
            'Profile',
            'Login',
            'Would you be willing to review submissions to this journal?',
            'Privacy Options',
        ]);
        const fieldLabels = await site.panelForm.locator('.system-form-label').evaluateAll((ls) =>
            ls.map((l) => ({text: [...l.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(), required: !!l.querySelector('.required')}))
        );
        expect(fieldLabels.slice(0, 8)).toEqual([
            {text: 'Given Name', required: true},
            {text: 'Family Name', required: false},
            {text: 'Affiliation', required: true},
            {text: 'Country', required: true},
            {text: 'Email address', required: true},
            {text: 'Username', required: true},
            {text: 'Password', required: true},
            {text: 'Repeat password', required: true},
        ]);
        await expect(site.panelLabel('givenName')).toContainText('*');
        await expect(site.panelLabel('givenName')).toContainText('Required');
        const reviewing = site.panelForm.getByRole('checkbox', {name: 'Yes, I would like to be contacted with requests to review submissions to this journal.'});
        await expect(reviewing).toBeVisible();
        const consent = site.panelForm.getByRole('checkbox', {name: /^Yes, I agree to have my data collected and stored according to the privacy statement\.?$/});
        await expect(consent).toBeVisible();
        await expect(site.panelForm.getByRole('checkbox', {name: 'Yes, I would like to be notified of new publications and announcements.'})).toBeVisible();
        const formText = await words(site.panelForm);
        expect(formText).toMatch(/Repeat password.*Would you be willing.*Privacy Options.*Yes, I agree.*notified of new publications.*Create Account.*Login/);
        // "Reviewing interests" shows once the reviewing box is ticked, not
        // before (T-ojs-2, `.reports/U76/test-ojs-findings.md`): read below,
        // after the tick.
        await expect(site.panelForm.getByRole('button', {name: 'Create Account', exact: true})).toBeVisible();
        await expect(site.panelForm.getByRole('link', {name: 'Login', exact: true})).toBeVisible();

        // A refused field: "Given Name" shows its message under it (Rule 50).
        // The browser's own required-field check answers, at the box, and
        // nothing is sent.
        const posts = [];
        const onRequest = (r) => r.method() === 'POST' && posts.push(r.url());
        visitor.on('request', onRequest);
        await site.panelForm.getByRole('button', {name: 'Create Account', exact: true}).click();
        await expect.poll(() => site.panelBox('givenName').evaluate((e) => e.validationMessage)).toBe('Please fill out this field.');
        expect(await site.panelBox('givenName').evaluate((e) => e === document.activeElement)).toBe(true);
        await expect(site.panelTitle).toHaveText(whole('Create Account'));
        visitor.off('request', onRequest);
        expect(posts).toEqual([]);

        // Registration, the completion panel (Rule 52).
        const rosa = `rosalind${tag}`;
        await site.panelBox('givenName').fill('Rosa');
        await site.panelBox('familyName').fill('Lind');
        await site.panelBox('affiliation').fill('University of Oslo');
        await site.panelBox('country').selectOption({label: 'Norway'});
        await site.panelBox('email').fill(`rosa.lind.${tag}@mail.test`);
        await site.panelBox('username').fill(rosa);
        await site.panelBox('password').fill('Rosa-Lind-2026');
        await site.panelBox('password2').fill('Rosa-Lind-2026');
        await site.panelForm.getByRole('checkbox', {name: 'Yes, I would like to be contacted with requests to review submissions to this journal.'}).check();
        await expect(site.panelLabel('interests')).toHaveText(whole('Reviewing interests'));
        await expect(site.panelLabel('interests')).toBeVisible();
        expect((await site.box(site.panelLabel('interests'))).y).toBeGreaterThan((await site.box(reviewing)).y);
        await site.panelForm.getByRole('checkbox', {name: /^Yes, I agree to have my data collected/}).check();
        await site.panelForm.getByRole('button', {name: 'Create Account', exact: true}).click();
        // The last line reads "⟵ Back to Coastal Studies", the journal's name its link.
        const COMPLETE = ['View Submissions', 'Make a New Submission', 'Edit My Profile', 'Manage Notifications', 'Coastal Studies'];
        await expect(site.panelTitle).toHaveText(whole('Registration complete'));
        await noFrame(site);
        await expect(site.panel).toContainText('Thanks for registering! What would you like to do next?');
        await expect(site.panel.getByRole('link')).toHaveText(COMPLETE.map((c) => whole(c)));
        expect(await words(site.panel)).toMatch(/⟵\s*Back to Coastal Studies$/);
        await site.panel.getByRole('link', {name: 'View Submissions'}).click();
        await expect(visitor).toHaveURL(/reviewAssignments|reviewer/i);

        // Registration, signed in: the same panel; then "Logout" (Rule 52).
        await site.goto('/user/register');
        await expect(site.panelTitle).toHaveText(whole('Registration complete'));
        await expect(site.panel.getByRole('link')).toHaveText(COMPLETE.map((c) => whole(c)));
        await site.goto();
        await (await site.openAccountMenu()).locator('.logged-in-as').getByRole('link', {name: 'Logout'}).click();
        await site.goto();
        await expect((await site.openAccountMenu()).getByRole('link', {name: 'Login or Register'})).toBeVisible();
        await visitor.keyboard.press('Escape'); // lint-ok: escape the account drop-down (a reka navigation menu, no role=menu) closes as a reader closes it

        // Control: a registrant who does not offer to review gets no "View Submissions" (Rule 52).
        await site.goto('/login');
        await site.panelForm.getByRole('link', {name: 'Create Account'}).click();
        await site.panelBox('givenName').fill('Ivo');
        await site.panelBox('familyName').fill('Berg');
        await site.panelBox('affiliation').fill('University of Oslo');
        await site.panelBox('country').selectOption({label: 'Norway'});
        await site.panelBox('email').fill(`ivo.berg.${tag}@mail.test`);
        await site.panelBox('username').fill(`iberg${tag}`);
        await site.panelBox('password').fill('Ivo-Berg-2026');
        await site.panelBox('password2').fill('Ivo-Berg-2026');
        await site.panelForm.getByRole('checkbox', {name: /^Yes, I agree to have my data collected/}).check();
        await site.panelForm.getByRole('button', {name: 'Create Account', exact: true}).click();
        await expect(site.panelTitle).toHaveText(whole('Registration complete'));
        await expect(site.panel.getByRole('link')).toHaveText(COMPLETE.slice(1).map((c) => whole(c)));
    });

    test('S10: activating an account', async ({asUser, ojsApi, visitor, variants, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const lena = {username: `lenaholm${tag}`, email: `lena.holm.${tag}@mail.test`, password: 'Lena-Holm-2026'};
        // The Eidos plugin ticked and no theme yet (footnote s1); the support
        // contact sends the validation email (patterns.md "Probe kit", gotchas).
        const {manager} = await seedJournal(ojsApi, tag, {
            plugins: EIDOS.plugins,
            context: {name: 'Coastal Studies'},
            supportName: 'Sam Lee',
            supportEmail: `${tag}sup@mail.test`,
        });
        const origin = variants.validation;

        // Lena registers through the Default Theme's page on the
        // validation-variant server.
        const register = new RegisterPage(visitor, tag, {origin});
        await register.goto();
        await register.expectForm();
        await register.fillProfile({givenName: 'Lena', familyName: 'Holm', affiliation: 'University of Oslo', country: 'Norway'});
        await register.fillLogin({email: lena.email, username: lena.username, password: lena.password});
        await register.privacyConsent.check();
        await register.submitWithSpamCheck();
        await expect(visitor.getByRole('heading', {name: 'Registration awaiting verification'})).toBeVisible({timeout: T});
        const summary = await pkpMail.find({to: lena.email, subject: 'Validate Your Account'});
        const full = await pkpMail.fullMessage(summary.ID);
        const link = (((full.Text || full.HTML).match(/https?:\/\/[^\s<>"']+\/invitation\/accept\?[^\s<>"']+/) || [])[0] || '').replace(/&amp;/g, '&');
        expect(link, 'the activation link in the email').toMatch(/invitation\/accept/);

        // The Journal Manager chooses "Eidos" (footnote s1).
        const theme = await new ThemeSettings(await actorPage(asUser, manager), tag).goto();
        await theme.chooseTheme('Eidos');
        await theme.save();

        // The activation page: a panel (Rules 47, 52a).
        const site = new EidosSite(visitor, tag);
        await visitor.goto(link);
        await expect(site.panel).toBeVisible();
        await expect(visitor.locator('header.header-desktop, header.header-mobile, footer.footer, nav')).toHaveCount(0);
        await expect(site.panel).toContainText('Confirm and activate your account');
        const activate = site.panelButton('Activate Account');
        await expect(activate).toBeVisible();
        // Control: the panel names no journal (Rule 47).
        await expect(site.panel).not.toContainText('Coastal Studies');

        // "Completed" (Rule 52a).
        await activate.click();
        await expect(site.panel).toContainText('Completed');
        await expect(site.panel).toContainText(
            'Thank you for activating your account. You may now log in using the credentials you supplied when you created your account.'
        );

        // The link again: "Invitation Unavailable" under the editorial header (Rule 47).
        await visitor.goto(link);
        await expect(visitor.getByText('Invitation Unavailable').first()).toBeVisible();
        await expect(visitor.getByRole('link', {name: 'Login', exact: true}).first()).toBeVisible();
        await expect(visitor.getByRole('link', {name: 'Register', exact: true}).first()).toBeVisible();
        await expect(site.panel).toHaveCount(0);
        await expect(visitor.locator('header').first()).toContainText('Coastal Studies');
    });
});
