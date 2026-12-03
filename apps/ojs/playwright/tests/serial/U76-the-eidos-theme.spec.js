// @ts-check
/**
 * @file playwright/tests/serial/U76-the-eidos-theme.spec.js
 *
 * The Eidos theme — OJS suite, the serial part: scenarios 2, 7 and 11 (all
 * {OJS}). The other scenarios are in ../U76-the-eidos-theme.spec.js, whose
 * header lists what the suite deliberately does not cover.
 * Spec: docs/specs/U76-the-eidos-theme.md
 *
 * Why serial (footnote s1): the category listings and the search index are
 * written by queued jobs the fleets never run on their own, so S2 and S7
 * drain the queue with runJobs() after seeding, which pops the SHARED queue
 * and is safe only in the serial project (patterns.md parallel lesson 7).
 * S11 makes Eidos the site's own theme (the site's Plugins list and
 * "Theme" tab, and `POST site` `title`), which every page of the install
 * reads, so it is `@solo` and puts back "Default Theme", "Eidos" unticked
 * and `title: ""` in a `finally` (scenarios.md "Facts a suite meets").
 *
 * Seeding: scenario endpoints only (footnote s1): scratch journals on Eidos
 * (`plugins: {eidostheme: {enabled: true}}`, `theme: 'eidos'`,
 * `themeOptions`) with throwaway accounts, `issues[]`, `categories[]`,
 * `highlights[]`, announcements, and published submissions. The visitor is
 * a browser context with an empty storage state (parallel lesson 8).
 */
const {test: base, expect} = require('../../support/fixtures.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');
const {ThemeSettings, SitePlugins, EidosSite} = require('../../pages/EidosPages.js');

const T = 30_000;

/** A regular expression for a text as a whole, any run of white space inside it matching any other. */
function whole(text) {
    const esc = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp(`^\\s*${esc}\\s*$`);
}
const EIDOS = {plugins: {eidostheme: {enabled: true}}, theme: 'eidos'};
const PDF = {label: 'PDF', file: 'article.pdf'};
const SUMMARY = 'A journal of coastal studies.';
const DEFAULT_BLOCKS = ['homepage-blocks.announcement', 'homepage-blocks.about', 'homepage-blocks.how-to-submit', 'homepage-blocks.issue-toc'];

/** A visitor: a browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use, testInfo) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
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
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** The visible words of a locator, white space collapsed. */
async function words(locator) {
    return (await locator.innerText()).replace(/\s+/g, ' ').trim();
}

test.describe('the Eidos theme (serial)', () => {
    test('S2: choosing and ordering the home page\'s blocks', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const manager = `${tag}mg`;
        const DESCRIPTION =
            'The spring meeting gathered researchers from every coast. Its papers cover tides, storms and dunes. ' +
            'Several of them report long field seasons. Others model the shore with new tools. Together they map a changing coastline.';
        await ojsApi.createContext({
            tag,
            ...EIDOS,
            context: {name: 'Coastal Studies'},
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ana', 'Ruiz', ['author'])],
            categories: [
                {path: 'coasts', title: 'Coasts', description: 'Shores, bays and tides.'},
                {path: 'deserts', title: 'Deserts', description: 'Dry lands.'},
            ],
            highlights: [
                {title: 'Annual Report', description: 'Our year in numbers.', urlText: 'Read the Report', url: 'https://example.org/report'},
                {title: 'Call for Papers', description: 'Send us your work.', urlText: 'Submit Now', url: 'https://example.org/call'},
            ],
            // Six 2024 issues first, then the two of 2025, the last current (footnote s1).
            issues: [
                ...[1, 2, 3, 4, 5, 6].map((n) => ({volume: 2, number: n, year: 2024, published: true, datePublished: `2024-0${n}-15`})),
                {volume: 1, number: 1, year: 2025, published: true, datePublished: '2025-01-15'},
                {volume: 1, number: 2, year: 2025, published: true, datePublished: '2025-06-15', description: DESCRIPTION},
            ],
        });
        const base = {context: tag, submitter: `${tag}au`, submitted: true, published: true, galleys: [PDF]};
        await Promise.all([
            ojsApi.createSubmission({...base, tag: `${tag}s`, title: 'Storm Surges', issue: {volume: 1, number: 2, year: 2025}}),
            ojsApi.createSubmission({...base, tag: `${tag}t`, title: 'Tidal Patterns', dateSubmitted: '2025-03-01', categories: ['coasts']}),
            ojsApi.createSubmission({...base, tag: `${tag}d`, title: 'Coastal Dunes', dateSubmitted: '2025-05-01'}),
        ]);
        // The category listing waits on queued jobs (header, "Why serial").
        runJobs();
        const page = await (await asUser(manager)).newPage();
        const settings = new ThemeSettings(page, tag);
        const home = new EidosSite(visitor, tag);

        // Ticking the blocks, "How to Submit" up twice, its title typed
        // (Rule 2; Fields); reloaded, the list's new order (Rule 13).
        let theme = await settings.goto();
        const blocks = theme.list('homepageBlocks');
        const TICKED = ['Highlights', 'Current Issue (Summary)', 'Latest Publications', 'Latest Publications by Category', 'Search', 'Browse by Category', 'Recent Issues'];
        for (const label of TICKED) await blocks.box(label).check();
        for (let i = 0; i < 2; i++) {
            const before = (await blocks.labels()).indexOf('How to Submit');
            await blocks.upArrow('How to Submit').click();
            await expect.poll(() => blocks.labels().then((l) => l.indexOf('How to Submit')), {timeout: T}).toBe(before - 1);
        }
        await theme.textBox('howToSubmitTitle').fill('Send Us Your Work');
        await theme.save();
        theme = await settings.goto();
        const ORDER = ['How to Submit', 'Latest Announcement', 'About the Journal with Homepage Menu', 'Current Issue (Table of Contents)', ...TICKED];
        await expect.poll(() => theme.list('homepageBlocks').read(), {timeout: T}).toEqual(ORDER.map((label) => ({label, checked: true})));

        // The visitor's home page in that order; "Latest Announcement" leaves
        // no trace (Rules 14, 16, 17, 21).
        await home.goto();
        expect(await home.blockSlugs()).toEqual([
            'how-to-submit',
            'about',
            'issue-toc',
            'highlights',
            'issue-summary',
            'latest-articles',
            'latest-articles-by-category',
            'search',
            'categories',
            'recent-issues',
        ]);
        await expect(home.block('announcement')).toHaveCount(0);
        const howTo = home.block('how-to-submit');
        await expect(howTo.getByRole('heading', {level: 2})).toHaveText(whole('Send Us Your Work'));
        await expect(howTo.getByRole('link')).toHaveText([/^\s*How to Submit\s*$/]);
        const toc = home.block('issue-toc');
        await expect(home.summary('Storm Surges', toc)).toBeVisible();
        await expect(toc.locator('.issue-toc-section-name')).toHaveText(['Articles']);

        // "Highlights", one at a time (Rule 21).
        const slides = home.block('highlights').locator('.swiper-slide');
        await expect(slides).toHaveCount(2);
        await expect(slides.locator('.swiper-slide-title')).toHaveText(['Annual Report', 'Call for Papers']);
        await expect(slides.locator('.swiper-slide-desc')).toHaveText([/Our year in numbers\./, /Send us your work\./]);
        await expect(slides.locator('.swiper-slide-button')).toHaveText([/Read the Report/, /Submit Now/]);
        await expect(slides.nth(0)).toBeInViewport({ratio: 0.5}).catch(() => {});
        const shown = await slides.evaluateAll((s) => s.filter((x) => {
            const r = x.getBoundingClientRect();
            const p = x.closest('.swiper').getBoundingClientRect();
            return r.left >= p.left - 1 && r.right <= p.right + 1;
        }).length);
        expect(shown, 'one highlight at a time').toBe(1);

        // "Current Issue (Summary)" (Rule 17).
        const summary = home.block('issue-summary');
        await expect(summary.locator('.issue-summary-cover')).toBeVisible();
        await expect(summary.locator('img.issue-summary-cover-image')).toHaveCount(0);
        await expect(summary.locator('.issue-summary-vol')).toHaveText(whole('Vol. 1 No. 2'));
        await expect(summary.locator('.issue-summary-year')).toHaveText(whole('2025'));
        const desc = summary.locator('.issue-summary-description');
        await expect(desc).toContainText('The spring meeting gathered researchers from every coast.');
        await expect(desc.locator('p')).toHaveCount(0);
        expect(await desc.evaluate((d) => d.scrollHeight > d.clientHeight + 1), 'the description cut').toBe(true);
        await expect(summary.getByRole('link')).toHaveText([/View Latest Issue/, /View All Issues/]);

        // "Latest Publications": the two issueless articles, newest submitted
        // first; "back issues" opens "All Issues" (Rule 18; Fields).
        const latest = home.block('latest-articles');
        await expect(latest.getByRole('heading', {level: 2})).toHaveText(whole('Latest Publications'));
        await expect(latest.locator('.homepage-block-latest-articles-desc')).toHaveText(whole('Read our most recent articles or browse every article in our back issues.'));
        await expect(home.summaryTitles(latest)).toHaveText(['Coastal Dunes', 'Tidal Patterns']);
        for (const title of ['Coastal Dunes', 'Tidal Patterns']) {
            const item = latest.locator('li').filter({has: visitor.locator('.article-summary-title', {hasText: whole(title)})});
            await expect(item.locator('.article-summary-section')).toHaveText(whole('Articles'));
            await expect(item.locator('.article-summary-authors')).toContainText('Ana Ruiz');
            await expect(item.locator('.galley-link')).toHaveText([/Download/]);
        }
        // Control: "Storm Surges", in an issue, is not listed (Rule 18).
        await expect(home.summary('Storm Surges', latest)).toHaveCount(0);

        // "Latest Publications by Category" (Rule 18).
        const byCategory = home.block('latest-articles-by-category');
        const coastsCard = byCategory.locator('.homepage-block-latest-articles-by-category-list-item').filter({hasText: 'Coasts'});
        await expect(coastsCard.locator('.homepage-block-latest-articles-by-category-article-title')).toHaveText(['Tidal Patterns']);
        await expect(coastsCard.locator('time')).toHaveText(/\w+ \d{1,2}, \d{4}/);
        await expect(coastsCard.getByRole('link', {name: /View all publications in Coasts/})).toHaveText(/View Category/);
        const desertsCard = byCategory.locator('.homepage-block-latest-articles-by-category-list-item').filter({hasText: 'Deserts'});
        await expect(desertsCard).toContainText('Nothing has been published in this category yet.');

        // "Browse by Category" (Rule 20; Fields).
        const browse = home.block('categories');
        await expect(browse.getByRole('heading', {level: 2})).toHaveText(whole('Browse by Category'));
        await expect(browse.locator('.homepage-block-categories-desc')).toHaveText(
            whole('Find articles across our main areas of coverage or browse every article in our back issues.')
        );
        const cards = browse.locator('.homepage-block-categories-list-item');
        await expect(cards.locator('h3')).toHaveText(['Coasts', 'Deserts']);
        await expect(cards.locator('.homepage-block-categories-category-desc')).toHaveText([/Shores, bays and tides\./, /Dry lands\./]);
        await expect(cards.locator('.homepage-block-categories-category-actions')).toHaveText([/View Category/, /View Category/]);

        // "Recent Issues", last, more issues than the row shows (Rule 20):
        // one drawn placeholder per issue, newest first; at 1280 px "Next
        // slide" at the row's right, no "Previous slide", no dots; "Next
        // slide" moves the row on to the issues that did not fit.
        const recent = home.block('recent-issues');
        await expect(recent.getByRole('heading', {level: 2})).toHaveText(whole('Recent Issues'));
        const recentLinks = recent.locator('a.homepage-block-recent-issues-link');
        await expect(recentLinks).toHaveText([
            'Vol. 1 No. 2 (2025)',
            'Vol. 1 No. 1 (2025)',
            ...[6, 5, 4, 3, 2, 1].map((n) => `Vol. 2 No. ${n} (2024)`),
        ].map((t) => whole(t)));
        await expect(recent.locator('img.homepage-block-recent-issues-cover')).toHaveCount(0);
        await visitor.setViewportSize({width: 1280, height: 720});
        await home.stylesApplied();
        const row = recent.locator('.swiper').first();
        /** The indexes of the placeholders wholly inside the row. */
        const inView = () =>
            row.evaluate((sw) => {
                const box = sw.getBoundingClientRect();
                return [...sw.querySelectorAll('.swiper-slide')]
                    .map((s, i) => [i, s.getBoundingClientRect()])
                    .filter(([, r]) => r.left >= box.left - 1 && r.right <= box.right + 1)
                    .map(([i]) => i);
            });
        await expect.poll(inView, {timeout: T}).toContain(0);
        const before = await inView();
        expect(before.length, 'the row does not show all eight').toBeLessThan(8);
        const next = recent.getByRole('button', {name: 'Next slide'});
        await expect(next).toBeVisible();
        const [rowBox, nextBox] = [await home.box(row), await home.box(next)];
        expect(nextBox.x + nextBox.width / 2, '"Next slide" at the row\'s right').toBeGreaterThan(rowBox.x + rowBox.width / 2);
        // "Previous slide" is in the page but not shown: fully transparent
        // (Playwright's visibility counts an opacity-0 box as visible, so
        // the computed opacity is read).
        const previous = recent.locator('button[aria-label="Previous slide"]');
        await expect(previous).toHaveCount(1);
        await expect.poll(() => previous.evaluate((b) => getComputedStyle(b).opacity), {timeout: T}).toBe('0');
        expect(await next.evaluate((b) => getComputedStyle(b).opacity), 'the control: "Next slide" shown').not.toBe('0');
        await expect(recent.locator('.swiper-pagination-bullet').filter({visible: true})).toHaveCount(0);
        await next.click();
        await expect.poll(async () => (await inView()).some((i) => !before.includes(i)), {timeout: T}).toBe(true);

        // "Search": "Dunes" and Enter (Rules 19, 39).
        const search = home.block('search');
        await expect(search.getByRole('heading', {level: 2})).toHaveText(whole('Find an Article'));
        await search.getByPlaceholder('Search by author, title or keyword').fill('Dunes');
        await search.getByPlaceholder('Search by author, title or keyword').press('Enter');
        await expect(visitor).toHaveTitle(/^Search Results: Dunes/);

        // "back issues" opens "All Issues"; the first recent issue opens its page.
        await home.goto();
        await home.block('latest-articles').getByRole('link', {name: 'back issues'}).click();
        await expect(visitor.locator('h1.page-issues-title')).toHaveText(whole('All Issues'));
        await home.goto();
        await home.block('recent-issues').locator('a.homepage-block-recent-issues-link').first().click();
        await expect(home.issueToc.locator('.issue-toc-vol')).toHaveText(whole('Vol. 1 No. 2'));

        // A block unticked, then ticked again: it goes last (Rules 13, 14).
        theme = await settings.goto();
        await theme.list('homepageBlocks').box('Highlights').uncheck();
        await theme.save();
        theme = await settings.goto();
        await expect
            .poll(() => theme.list('homepageBlocks').read(), {timeout: T})
            .toEqual([...ORDER.filter((l) => l !== 'Highlights').map((label) => ({label, checked: true})), {label: 'Highlights', checked: false}]);
        await home.goto();
        await expect(home.block('recent-issues')).toBeVisible();
        await expect(home.block('highlights')).toHaveCount(0);
        await theme.list('homepageBlocks').box('Highlights').check();
        await theme.save();
        await home.goto();
        const slugs = await home.blockSlugs();
        expect(slugs.slice(-2)).toEqual(['recent-issues', 'highlights']);
    });

    test('S7: search, categories and announcements', async ({ojsApi, visitor}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        await ojsApi.createContext({
            tag,
            ...EIDOS,
            context: {name: 'Coastal Studies'},
            themeOptions: {homepageBlocks: [...DEFAULT_BLOCKS, 'homepage-blocks.categories']},
            users: [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ana', 'Ruiz', ['author'])],
            enableAnnouncements: true,
            announcementsIntroduction: 'News from the editors.',
            numAnnouncementsHomepage: 1,
            announcements: [{title: 'Summer Workshop', descriptionShort: 'Join us in July.', description: 'The workshop runs for three days.'}],
            categories: [{path: 'coasts', title: 'Coasts', description: 'Shores, bays and tides.', children: [{path: 'estuaries', title: 'Estuaries'}]}],
        });
        const base = {context: tag, submitter: `${tag}au`, submitted: true, published: true, galleys: [PDF]};
        await Promise.all([
            ojsApi.createSubmission({...base, tag: `${tag}t`, title: 'Tidal Patterns of Coastal Bays', categories: ['coasts']}),
            ojsApi.createSubmission({...base, tag: `${tag}s`, title: 'Storm Surges on Coastal Dunes'}),
        ]);
        // The search index and the category listing wait on queued jobs.
        runJobs();
        const site = new EidosSite(visitor, tag);

        // "Latest Announcement" on the home page; "Read More" (Rules 21, 41).
        await site.goto();
        const latest = site.block('announcement');
        await expect(latest.locator('.announcement-summary-title')).toHaveText(whole('Summer Workshop'));
        await expect(latest.locator('.announcement-summary-date')).toHaveText(/\w+ \d{1,2}, \d{4}/);
        await latest.getByRole('link', {name: 'Read more about Summer Workshop'}).click();
        await expect(site.pageTitle).toHaveText(whole('Summer Workshop'));
        await expect(site.pageContent).toHaveText(whole('The workshop runs for three days.'));

        // The announcements list from the header (Rule 41).
        await site.openFromMenu('Announcements');
        await expect(site.pageTitle).toHaveText(whole('Announcements'));
        await expect(visitor.locator('.page-subtitle')).toHaveText(whole('News from the editors.'));
        const item = visitor.locator('.announcement-summary');
        await expect(item).toHaveCount(1);
        await expect(item.locator('.announcement-summary-title')).toHaveText(whole('Summer Workshop'));
        await expect(item.locator('.announcement-summary-date')).toHaveText(/\w+ \d{1,2}, \d{4}/);
        await expect(item.locator('.announcement-summary-desc')).toHaveText(whole('Join us in July.'));
        await expect(item.locator('.announcement-summary-actions')).toHaveText(whole('Read More'));

        // The search page, no words (Rule 39).
        await site.searchLink.click();
        await expect(visitor.locator('h1.page-search-header-title')).toHaveText(whole('Search'));
        await expect(visitor.locator('.page-search-header-desc')).toHaveText(whole('Search all articles or browse every article in our back issues.'));
        const form = visitor.locator('form.search-form');
        const box = form.getByPlaceholder('Search by author, title or keyword');
        await expect(box).toBeVisible();
        await expect(form.locator('legend')).toHaveText(['Advanced filters', 'Published After', 'Published Before']);
        for (const prefix of ['dateFrom', 'dateTo']) {
            for (const part of ['Year', 'Month', 'Day']) {
                await expect(form.locator(`label[for="${prefix}${part}"]`)).toHaveText(whole(part));
                await expect(form.locator(`select#${prefix}${part}`)).toBeAttached();
            }
        }
        await expect(form.getByRole('button', {name: 'Search', exact: true})).toBeVisible();

        // The search page, results (Rules 23, 39).
        await box.fill('Coastal');
        await form.getByRole('button', {name: 'Search', exact: true}).click();
        await expect(visitor.locator('.page-search-header-results-count')).toHaveText(whole('2 Results'));
        await expect(visitor.locator('.page-search-showing-text')).toHaveText(whole('Showing 1-2 articles matching the phrase Coastal.'));
        const results = visitor.locator('.page-search-results-list > li');
        await expect(results).toHaveCount(2);
        expect((await results.locator('.article-summary-title').allInnerTexts()).map((t) => t.trim()).sort()).toEqual([
            'Storm Surges on Coastal Dunes',
            'Tidal Patterns of Coastal Bays',
        ]);
        for (let n = 0; n < 2; n++) {
            await expect(results.nth(n).locator('.article-summary-authors')).toContainText('Ana Ruiz');
            await expect(results.nth(n).locator('.galley-link')).toHaveText([/Download/]);
        }
        await expect(visitor.getByText('Change Your Search', {exact: true})).toBeVisible();
        const again = visitor.getByRole('button', {name: 'Search again', exact: true});
        await expect(again).toBeVisible();
        expect((await site.box(again)).y).toBeGreaterThan((await site.box(results.last())).y);
        await expect(visitor).toHaveTitle(/^Search Results: Coastal/);

        // The search page, no match (Rule 39).
        await visitor.locator('form.search-form').getByPlaceholder('Search by author, title or keyword').fill('Zebra');
        await again.click();
        await expect(visitor.getByText('No matches were found for the phrase Zebra.')).toBeVisible();
        await expect(visitor.locator('.page-search-results-list > li')).toHaveCount(0);

        // A category's page, from the home page's "Browse by Category" (Rules 20, 40).
        await site.goto();
        const browse = site.block('categories');
        const coasts = browse.locator('.homepage-block-categories-list-item').filter({hasText: 'Coasts'});
        await expect(coasts.locator('.homepage-block-categories-category-desc')).toHaveText(/Shores, bays and tides\./);
        await coasts.getByRole('link', {name: 'View Category'}).click();
        await expect(visitor.locator('h1.page-category-title')).toHaveText(whole('Coasts'));
        await expect(visitor.locator('.page-category-description')).toHaveText(whole('Shores, bays and tides.'));
        await expect(visitor.locator('.page-category-subcategories-title')).toHaveText(whole('Subcategories'));
        await expect(visitor.locator('a.page-category-subcategories-link')).toHaveText(['Estuaries']);
        await expect(visitor.locator('.page-category-items-showing')).toHaveText(whole('Showing 1-1 of 1 articles in this category.'));
        await expect(site.summaryTitles(visitor.locator('.page-category-items'))).toHaveText(['Tidal Patterns of Coastal Bays']);
        // Control: "Storm Surges on Coastal Dunes" is not listed (Rule 40).
        await expect(site.summary('Storm Surges on Coastal Dunes')).toHaveCount(0);

        // A sub-category, empty (Rule 40).
        await visitor.locator('a.page-category-subcategories-link').click();
        await expect(visitor.locator('h1.page-category-title')).toHaveText(whole('Estuaries'));
        const parent = visitor.locator('a.page-category-breadcrumb-item');
        await expect(parent).toHaveText(whole('Coasts'));
        expect((await site.box(parent)).y).toBeLessThan((await site.box(visitor.locator('h1.page-category-title'))).y);
        await expect(visitor.locator('.page-category-empty-text')).toHaveText(whole('Nothing has been published in this category yet.'));
        await expect(visitor.getByRole('link', {name: 'Browse the full archive'})).toBeVisible();
    });

    test('S11: Eidos as the site\'s theme @solo', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s11', testInfo);
        await ojsApi.createContext({tag, context: {name: 'Coastal Studies', description: SUMMARY}, users: [user(`${tag}mg`, 'Mona', 'Manager', ['manager'])]});
        const page = await (await asUser('admin')).newPage();
        const plugins = new SitePlugins(page);
        const settings = new ThemeSettings(page, null);
        try {
            await ojsApi.setSite({title: 'Coastal Network'});

            // The site's "Plugins": tick "Eidos" (Actors row 3).
            await plugins.goto();
            await expect(plugins.categoryHeading('eidostheme')).toContainText('Theme Plugins');
            if (!(await plugins.enabledBox('eidostheme').isChecked())) expect(await plugins.enable('eidostheme')).toBe(200);
            await expect(plugins.enabledBox('eidostheme')).toBeChecked();

            // The site's "Theme": Eidos's fields without the journal-only ones
            // (Rule 57); "Save", reload, "List of Journals", "Save" (Rules 56, 57).
            let theme = await settings.goto();
            await theme.chooseTheme('Eidos');
            const labels = await theme.fieldLabels();
            expect(labels).toEqual(expect.arrayContaining(['Theme', 'Header', 'Homepage Blocks']));
            for (const absent of [
                'Homepage Image Position',
                'Issue Table of Contents',
                'Issue Archives',
                'How to Submit - Title',
                'How to Submit - Text',
                'How to Submit - Button',
                'Article Highlight Metadata',
                'Article Sidebar Metadata',
            ]) {
                expect(labels, `no "${absent}"`).not.toContain(absent);
            }
            await theme.save();
            theme = await settings.goto();
            expect(await theme.chosenTheme()).toBe('Eidos');
            await theme.list('homepageBlocks').box('List of Journals').check();
            await theme.save();

            // The site's home page (Rules 55, 56).
            const site = new EidosSite(visitor, 'index');
            await site.goto('');
            const journals = site.block('contexts');
            const allJournals = journals.getByRole('heading', {name: 'All Journals', exact: true});
            await expect(allJournals).toBeVisible();
            await expect(journals).toContainText('View the latest research from our academic journals or search all journals.');
            const entry = journals.locator('li').filter({has: visitor.locator(`a[href*="/index.php/${tag}"]`)});
            await expect(entry).toHaveCount(1);
            await expect(entry).toContainText('Coastal Studies');
            await expect(entry).toContainText(SUMMARY);
            await expect(entry.getByRole('link', {name: /View/})).toBeVisible();
            const headingY = (await site.box(allJournals)).y;
            expect((await site.box(entry)).y).toBeGreaterThan(headingY);

            // The site's Login and registration: panels (Rules 47, 55).
            await site.pressAccountEntry('Login or Register');
            await expect(site.panelTitle).toHaveText(whole('Login'));
            await expect(visitor.locator('header.header-desktop, header.header-mobile, footer.footer, nav')).toHaveCount(0);
            await site.panelForm.getByRole('link', {name: 'Create Account'}).click();
            await expect(site.panelTitle).toHaveText(whole('Create Account'));
            await expect(site.panelForm).toBeVisible();
            await expect(visitor.locator('header.header-desktop, header.header-mobile, footer.footer, nav')).toHaveCount(0);

            // Control: the journal on the Default Theme keeps it (Rules 1, 55).
            const journal = new EidosSite(visitor, tag);
            await journal.goto();
            await expect(visitor.locator('.pkp_structure_head')).toBeVisible();
            await expect(journal.block('how-to-submit')).toHaveCount(0);
            expect(await words(visitor.locator('body'))).toContain('Coastal Studies');
        } finally {
            // Put the site back: "List of Journals" unticked, "Default Theme",
            // "Eidos" unticked, no name.
            const theme = await settings.goto();
            if ((await theme.chosenTheme()) === 'Eidos') {
                const box = theme.list('homepageBlocks').box('List of Journals');
                if ((await box.count()) && (await box.isChecked())) {
                    await box.uncheck();
                    await theme.save();
                    await settings.goto();
                }
                await theme.chooseTheme('Default Theme');
                await theme.save();
            }
            await plugins.goto();
            if (await plugins.enabledBox('eidostheme').isChecked()) await plugins.disable('eidostheme');
            await ojsApi.setSite({title: ''});
        }
    });
});
