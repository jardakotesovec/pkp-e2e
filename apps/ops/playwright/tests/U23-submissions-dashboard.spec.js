// @ts-check
/**
 * @file playwright/tests/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — OPS suite, one test per canonical
 * scenario the spec runs on a preprint server: common scenarios 1–7, 10–12
 * and 16 in OPS's own vocabulary (Preprint Server Manager, Moderator,
 * "Assigned to Moderator", the single Production stage) plus the
 * OPS-specific scenario 15 (the reduced dashboard). Scenarios 8, 9, 13 and
 * 14 carry badges that exclude a preprint server, as does scenario 11's
 * "Needs editor" bullet; scenario 15 is where OPS asserts the absent views.
 * Spec: docs/specs/U23-submissions-dashboard.md; its Coverage section is
 * the record of everything else left out.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as contract, a ❓ is parked, not a gap; the spec's
 * Coverage section is the record of everything else left out):
 * - A1 🐞, A2 ❓, A3 ❓, A8 ❓, A9 ❓, A10 🐞, A15 🐞, A16 🐞, A17 🐞, A18 ❓,
 *   A19 🐞 (A7, A20, A21 and OMP1 are journal or press only).
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. Tests that assert counts or sidebar badges isolate on
 * scratch preprint servers with throwaway users; S6, S15 and S16 run on
 * publicknowledge and scope every claim by the seed tag through the list's
 * own search, bounded by the heading count. Absence assertions carry
 * same-shape positive controls. Mailbox reads are scoped by the scenario's
 * own throwaway recipients (PRINCIPLES A8) and settled by the scenario's
 * last list read. The decline of S11 is driven on screen (the Production
 * stage's "Decline Submission" wizard opened from inside the panel) because
 * the scenario reads the list's live counts after it. No hard-coded waits:
 * the count reload after a delete inside the panel runs through the app's
 * own five-second throttle and is read by an auto-waited expect, never a
 * reload. Everything runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {DecisionPage} = require('../pages/DecisionPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');

const SERVER = 'publicknowledge';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const BULK_DELETE_CONFIRM =
    'Are you sure you want to delete the selected items? This action cannot be undone. Please confirm to proceed.';
const COLUMNS = ['ID', 'Submissions', 'Stage', 'Days', 'Editorial Activity', 'Actions'];
const DAYS_FILTER = 'Days since last activity';
/** The OPS label of the "Assigned To Editor" filter field (Fields table). */
const ASSIGNED_FILTER = 'Assigned to Moderator';

/** The OPS editorial view roster (spec Rule 2), in sidebar order. */
const OPS_EDITORIAL_VIEWS = [
    'Assigned to me',
    'Active submissions',
    'All in production stage',
    'Scheduled for publication',
    'Published',
    'Declined',
];

/** The {OJS OMP} view entries a preprint server never offers (Rule 2). */
const ABSENT_VIEWS = [
    'Needs editor',
    'All in submission stage',
    'Needs reviews',
    'Awaiting reviews',
    'Reviews submitted',
    'Reviews overdue',
    'Author revisions submitted',
    'All in review stage',
    'All in copyediting stage',
];

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/*
 * Local helpers for the 2026-11-12 revision's new bullets. The shared
 * EditorialDashboardPage is owned by another author this session, so these
 * live here; their proposed POM names are in the revision's return.
 */

/**
 * The page's polite live region while it holds "Loaded" (Rule 5). The
 * backend layout renders two announcer elements (`.announcer`, both
 * `#announcer`); the list's notice lands in one of them, so the match is by
 * its text.
 */
function loadedAnnouncement(page) {
    return page.locator('.announcer').filter({hasText: /^\s*Loaded\s*$/});
}

/** The chips row's "Clear Filters" beside the chips (Rule 6), never the
 * Filters panel's own (the panel renders outside `#app-main`). */
function chipsRowClearFilters(page) {
    return page.locator('#app-main').getByRole('button', {name: 'Clear Filters', exact: true});
}

/** The list's own heading ("{view} ({count})"), read while a panel whose
 * title is a level-1 heading too ("Filters") is open over it: the open
 * panel hides the page behind it from the accessibility tree, so the read
 * is by element, not by role. */
function listHeading(page) {
    return page.locator('h1').filter({hasText: /\(\d+\)/});
}

/** The open Filters panel's own "Clear Filters" at its foot (Rule 8b). */
function panelClearFilters(dash) {
    return dash.filtersModal().getByRole('button', {name: 'Clear Filters', exact: true});
}

/** The open Filters panel's "Days since last activity" slider. */
function daysSlider(dash) {
    return dash.filtersModal().getByRole('slider');
}

/** The label text beside a "Section" checkbox of the open Filters panel. */
function filterCheckboxLabel(dash, label) {
    return dash.filterCheckbox(label).locator('xpath=ancestor::label[1]');
}

/** Every data row's cell text under a column header, in row order. */
async function columnTexts(page, header) {
    const headers = await page.locator('table thead th').allInnerTexts();
    const index = headers.findIndex((h) => new RegExp(`^\\s*${header}\\b`, 'i').test(h));
    expect(index, `column "${header}" among ${JSON.stringify(headers)}`).toBeGreaterThanOrEqual(0);
    return page
        .locator('table tbody tr')
        .evaluateAll((rows, i) => rows.map((r) => (r.children[i] ? r.children[i].innerText.trim() : null)), index);
}

/** Throwaway-user shorthand for scratch-server seeding. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

test.describe('submissions dashboard (editorial)', () => {
    test('S1: land and walk the views', {tag: '@smoke'}, async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // A scratch server so every badge holds only this test's rows: one
        // submitted preprint (on a preprint server it already sits on
        // Production, so one seed serves both the "new" and the
        // "production" object, fn-s1), one posted, one declined.
        const mgr = `${tag}mg`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `acta${tag}`});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `puba${tag}`, published: true});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `decl${tag}`, decisions: ['decline']});

        // Landing: a manager lands on the editorial dashboard, "Assigned to
        // me" view — exercised through the retired submission-list address,
        // which forwards there (Rule 4).
        const page = await (await asUser(mgr)).newPage();
        await page.goto(`/index.php/${tag}/submissions`);
        await page.waitForURL((url) => url.pathname.includes('/dashboard/editorial'), {
            waitUntil: 'commit',
        });
        const dash = new EditorialDashboardPage(page, tag);
        await dash.expectViewHeading('Assigned to me', 0);

        // "Loaded": once the list has loaded, the page's polite live region
        // holds "Loaded" for a screen reader; the word shows nowhere on the
        // page: the region is the one element carrying it, and it is the
        // visually hidden (sr-only, 1×1 px, clipped) announcer (Rule 5,
        // fn-s1).
        const loaded = loadedAnnouncement(page);
        await expect(loaded).toHaveCount(1);
        await expect(loaded).toHaveAttribute('aria-live', 'polite');
        await expect(page.getByText(/\bLoaded\b/)).toHaveCount(1);
        await expect(page.getByText(/\bLoaded\b/)).toHaveClass(/\bsr-only\b/);
        const loadedBox = await loaded.boundingBox();
        expect(loadedBox && loadedBox.width <= 1 && loadedBox.height <= 1).toBe(true);
        await expect(page.getByText('Assigned to me', {exact: true}).first()).toBeVisible(); // positive control for the visible-text read

        // The sidebar's "Editor Dashboard" group, with the "Search
        // submissions" box at its top and one entry per view, each badge
        // carrying its count (Rule 1).
        await expect(dash.menuGroupLink()).toBeVisible();
        await expect(dash.globalSearchBox()).toBeVisible();
        await expect(dash.globalSearchBox()).toHaveAccessibleName(/^Search submissions/);
        const expectedCounts = [
            ['Assigned to me', 0],
            ['Active submissions', 1],
            ['All in production stage', 1],
            ['Scheduled for publication', 0],
            ['Published', 1],
            ['Declined', 1],
        ];
        for (const [name, count] of expectedCounts) {
            await dash.expectViewCount(name, count);
        }

        // The table: the heading names the view with its count ("Published
        // (1)") over the six columns; a Stage cell names the stage in plain
        // text with a small colored dot beside it (Rule 5; "Production" is
        // the preprint server's one stage, read on the active row).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        for (const name of COLUMNS) {
            await expect(dash.columnHeader(name)).toBeVisible();
        }
        await expect(dash.columnHeader('Status')).toHaveCount(0); // positive control for the name match
        const pubRow = dash.row(`puba${tag}`);
        await expect(pubRow).toBeVisible();
        await expect(dash.stageCell(pubRow)).toHaveText(/\S/);
        await expect(dash.stageDot(pubRow)).toBeVisible();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 1);
        const activeRow = dash.row(`acta${tag}`);
        await expect(activeRow).toBeVisible();
        await expect(dash.stageCell(activeRow)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.stageDot(activeRow)).toBeVisible();

        // The views: open each entry in turn — each opens the list under its
        // own heading with its count; a view holding nothing shows a single
        // "No Items" row (Rules 2, 5). The stage view: the production
        // preprint lists under "All in production stage" with an empty
        // activity cell (Rule 9i; its "View" is the cell read's control).
        await dash.openView('All in production stage');
        await dash.expectViewHeading('All in production stage', 1);
        const prodRow = dash.row(`acta${tag}`);
        await expect(prodRow).toBeVisible();
        await expect(dash.stageCell(prodRow)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.activityCell(prodRow)).toHaveText(/^\s*$/);
        await expect(dash.viewButton(prodRow)).toBeVisible();
        await expect(dash.row(`puba${tag}`)).toHaveCount(0);
        await dash.openView('Scheduled for publication');
        await dash.expectViewHeading('Scheduled for publication', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.dataRows()).toHaveCount(1);
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`puba${tag}`)).toBeVisible();
        await expect(dash.row(`acta${tag}`)).toHaveCount(0);
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 1);
        await expect(dash.row(`decl${tag}`)).toBeVisible();
        // Control: the landing view's badge reads 0 and it shows a single
        // "No Items" row under its heading: one data row, that one, and the
        // words once on the page (fn-s1).
        await dash.openView('Assigned to me');
        await dash.expectViewHeading('Assigned to me', 0);
        await dash.expectViewCount('Assigned to me', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.dataRows()).toHaveCount(1);
        await expect(dash.dataRows()).toHaveText([/^\s*No Items\s*$/]);
        await expect(page.getByText('No Items', {exact: true})).toHaveCount(1);
        await expect(dash.row(`acta${tag}`)).toHaveCount(0);
    });

    test('S2: assigned-only scope for Moderators', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        // A scratch server holding three preprints: one with the Moderator
        // assigned, one untouched, one submitted by the Moderator's own
        // account (the submit enrols them as an author, as the wizard does;
        // fn-s2). No reviewer leg: a preprint server has no reviewers.
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Moderator', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `mine${tag}`,
            participants: [{username: mod, role: 'sectionEditor'}],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `other${tag}`});
        await opsApi.createSubmission({tag, context: tag, submitter: mod, title: `own${tag}`});

        // Every view: only the assigned preprint is listed; the unassigned
        // one and the one they authored appear in no view (Rule 3).
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto();
        const modViews = [
            ['Assigned to me', 1],
            ['Active submissions', 1],
            ['All in production stage', 1],
            ['Scheduled for publication', 0],
            ['Published', 0],
        ];
        for (const [name, count] of modViews) {
            await modDash.openView(name);
            await modDash.expectViewHeading(name, count);
            await modDash.expectViewCount(name, count);
            await expect(modDash.row(`other${tag}`)).toHaveCount(0);
            await expect(modDash.row(`own${tag}`)).toHaveCount(0);
            if (count > 0) {
                await expect(modDash.row(`mine${tag}`)).toBeVisible();
            }
        }

        // Global search: Rule 7 applies Rule 3's scope, so the unassigned
        // and the authored preprint each return "Search Results (0)";
        // positive control: the same search finds the assigned one.
        for (const title of [`other${tag}`, `own${tag}`]) {
            await modDash.globalSearch(title);
            await modDash.expectViewHeading('Search Results', 0);
            await expect(modPage.getByText('No Items')).toBeVisible();
            await expect(modDash.row(title)).toHaveCount(0);
        }
        await modDash.globalSearch(`mine${tag}`);
        await modDash.expectViewHeading('Search Results', 1);
        await expect(modDash.row(`mine${tag}`)).toBeVisible();

        // The submission they authored sits under their "My Submissions as
        // Author" sidebar group.
        const modMySub = new MySubmissionsPage(modPage, tag);
        await modMySub.goto();
        await expect(modMySub.menuGroupLink()).toBeVisible();
        await expect(modMySub.row(`own${tag}`)).toBeVisible();
        await expect(modMySub.row(`other${tag}`)).toHaveCount(0);

        // Control: the manager's "Active submissions" lists all three, while
        // their own "Assigned to me" lists only their assignments — none
        // (Rule 2).
        const mgrPage = await (await asUser(mgr)).newPage();
        const mgrDash = new EditorialDashboardPage(mgrPage, tag);
        await mgrDash.goto();
        await mgrDash.expectViewHeading('Assigned to me', 0);
        await mgrDash.expectViewCount('Assigned to me', 0);
        await mgrDash.openView('Active submissions');
        await mgrDash.expectViewHeading('Active submissions', 3);
        for (const title of [`mine${tag}`, `other${tag}`, `own${tag}`]) {
            await expect(mgrDash.row(title)).toBeVisible();
        }
    });

    test('S3: search within a view', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const mgr = `${tag}mg`;
        const author = `${tag}au`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(author, 'Ada', 'Author', ['author']),
            ],
        });
        for (const title of [`arta${tag}`, `artb${tag}`, `artc${tag}`]) {
            await opsApi.createSubmission({tag, context: tag, submitter: author, title});
        }
        await opsApi.createSubmission({tag, context: tag, submitter: author, title: `pubs${tag}`, published: true});

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto('?currentViewId=active');
        await dash.expectViewHeading('Active submissions', 3);

        // The search box narrows the CURRENT view — the heading keeps the
        // view's name, the count follows, and the phrase shows as a chip
        // (Rule 6).
        await expect(dash.searchBox()).toHaveAccessibleName(/Search submissions, ID, authors, keywords, etc\./);
        await dash.searchFor(`arta${tag}`);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`arta${tag}`)).toBeVisible();
        await expect(dash.row(`artb${tag}`)).toHaveCount(0);
        await expect(dash.searchChip(`arta${tag}`)).toBeVisible();

        // The chip's X restores the full view, the count with it.
        await dash.clearSearchChip();
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.row(`artb${tag}`)).toBeVisible();
        await expect(dash.searchChip()).toHaveCount(0);

        // A filter on top of the search: the filter's chip joins the search
        // chip, "Clear Filters" appears beside them, and the list holds only
        // the rows matching both (a 30-day floor on today's rows: none,
        // fn-s3).
        await dash.searchFor(`arta${tag}`);
        await dash.expectViewHeading('Active submissions', 1);
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.searchChip(`arta${tag}`)).toBeVisible();
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(page.getByText('No Items')).toBeVisible();

        // Switching views drops both chips and empties the search box; back
        // on "Active submissions" the full view shows (Rules 6, 8).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`pubs${tag}`)).toBeVisible();
        await expect(dash.searchChip()).toHaveCount(0);
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);
        await expect(dash.searchBox()).toHaveValue('');
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.searchBox()).toHaveValue('');

        // "Clear Filters" beside the chips: with the search and the Days
        // filter at 30 committed again (an empty list), it drops the filter
        // and keeps the search phrase with its chip: the list holds the
        // searched row again (Rules 6, 8b; fn-s3). The chip's X then brings
        // the full view back.
        await dash.searchFor(`arta${tag}`);
        await dash.expectViewHeading('Active submissions', 1);
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await chipsRowClearFilters(page).click();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);
        await expect(dash.searchChip(`arta${tag}`)).toBeVisible();
        await expect(dash.row(`arta${tag}`)).toBeVisible();
        await expect(dash.row(`artb${tag}`)).toHaveCount(0);
        await expect(chipsRowClearFilters(page)).toHaveCount(0);
        await dash.clearSearchChip();
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.searchChip()).toHaveCount(0);

        // A phrase typed without Enter narrows nothing: the list stays whole;
        // on "Published" the box still holds it, over the view's full list
        // with no chip and no phrase in the address (Rule 6; the view's own
        // fetch, read through its heading, bounds the read). Then the box
        // is emptied so the control starts clean (fn-s3).
        const box = dash.searchBox();
        await box.click();
        await box.pressSequentially(`arta${tag}`, {delay: 25});
        await expect(box).toHaveValue(`arta${tag}`);
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.row(`artb${tag}`)).toBeVisible();
        await expect(dash.searchChip()).toHaveCount(0);
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`pubs${tag}`)).toBeVisible();
        await expect(dash.searchBox()).toHaveValue(`arta${tag}`);
        await expect(dash.searchChip()).toHaveCount(0);
        expect(new URL(page.url()).searchParams.get('searchPhrase')).toBeNull();
        expect(new URL(page.url()).searchParams.get('currentViewId')).toBe('published');
        await dash.searchBox().fill('');
        await expect(dash.searchBox()).toHaveValue('');
        await dash.expectViewHeading('Published', 1);
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);

        // Control: the in-page box narrows the current view and never
        // reaches beyond it: the posted preprint's title finds nothing on
        // "Active submissions".
        await dash.searchFor(`pubs${tag}`);
        await dash.expectViewHeading('Active submissions', 0);
        await expect(page.getByText('No Items')).toBeVisible();

        // Mailbox: none of the above sent an email (Side effects). The
        // scenario's recipients are its own throwaway accounts (A8); the
        // heading read above is the settled end of the last action.
        expect(await pkpMail.count({to: `${mgr}@mail.test`})).toBe(0);
        expect(await pkpMail.count({to: `${author}@mail.test`})).toBe(0);
    });

    test('S4: global search finds a declined preprint; a number in either box', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const mgr = `${tag}mg`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // A scratch server, so the plain titles the scenario names are this
        // test's own: one declined preprint and four active ones. "Lake
        // survey" is seeded first and its ID {n} read from the seed's
        // answer; two titles hold that ID ("Report number {n} on lakes",
        // "Code {n}7 river notes"), and "Other study" is the row the number
        // drops. Every title and abstract holds no other digit (fn-s4; the
        // default abstract carries the seed tag, whose random part has
        // digits).
        const ABSTRACT = 'A plain abstract.';
        const seed = (title, extra = {}) =>
            opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title, abstract: ABSTRACT, ...extra});
        await seed('Declined study', {decisions: ['decline']});
        const {submissionId: n} = await seed('Lake survey');
        const REPORT = `Report number ${n} on lakes`;
        const CODE = `Code ${n}7 river notes`;
        await seed(REPORT);
        await seed(CODE);
        await seed('Other study');

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        // Start the search from a non-default view (fn-s4); its in-page
        // search box is the positive control for the box disappearing on
        // Search Results.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.searchBox()).toBeVisible();

        // The sidebar's box searches everything — declined preprints
        // included — and opens the "Search Results" view with the row's
        // Stage cell reading "Declined", the phrase as a chip, and no
        // in-page search box (Rule 7).
        await dash.globalSearch('Declined study');
        await dash.expectViewHeading('Search Results', 1);
        const declRow = dash.row('Declined study');
        await expect(declRow).toBeVisible();
        await expect(dash.stageCell(declRow)).toHaveText(/^\s*Declined\s*$/);
        await expect(dash.searchChip('Declined study')).toBeVisible();
        await expect(dash.searchBox()).toHaveCount(0);

        // Filters on the results: a filter chip joins the phrase chip, the
        // list keeps only the results idle for 30 days or more (none of
        // today's rows), and the view is still "Search Results".
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.searchChip('Declined study')).toBeVisible();
        await dash.expectViewHeading('Search Results', 0);
        await expect(declRow).toHaveCount(0);

        // Clearing the phrase alone: the view stays "Search Results", the
        // filter chip still active.
        await dash.clearSearchChip();
        await expect(dash.searchChip()).toHaveCount(0);
        await dash.expectViewHeading('Search Results');
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.searchBox()).toHaveCount(0);

        // Clearing the filter too: the page returns to "Active submissions",
        // the view the search started from, with its in-page box back.
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Lake survey')).toBeVisible();
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);
        await expect(dash.searchBox()).toBeVisible();

        // A number in the in-page box lists the submission with that ID and
        // every one whose title holds those digits, even inside a longer
        // number; "Other study" drops (Rule 6). The chip's X brings the full
        // view back.
        await dash.searchFor(String(n));
        await dash.expectViewHeading('Active submissions', 3);
        for (const title of ['Lake survey', REPORT, CODE]) {
            await expect(dash.row(title)).toBeVisible();
        }
        await expect(dash.row('Other study')).toHaveCount(0);
        await expect(dash.searchChip(String(n))).toBeVisible();
        await dash.clearSearchChip();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();

        // The sidebar's box matches a number the same way: "Search Results
        // (3)" lists the same three (Rules 6, 7); the phrase chip's X
        // returns the page to "Active submissions", its in-page box empty.
        await dash.globalSearch(String(n));
        await dash.expectViewHeading('Search Results', 3);
        for (const title of ['Lake survey', REPORT, CODE]) {
            await expect(dash.row(title)).toBeVisible();
        }
        await expect(dash.row('Other study')).toHaveCount(0);
        await dash.clearSearchChip();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();
        await expect(dash.searchBox()).toBeVisible();
        await expect(dash.searchBox()).toHaveValue('');

        // Control: only the sidebar's search reaches a declined preprint
        // from here: the in-page box finds nothing.
        await dash.searchFor('Declined study');
        await dash.expectViewHeading('Active submissions', 0);
        await expect(page.getByText('No Items')).toBeVisible();
    });
    test('S5: filter the list; the Moderator panel has no assigned-to field', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const SECTIONS = ['Preprints', 'Archive', 'Editorials'];
        // A three-section server (the first entry renames the default
        // section; "Archive" inactive, "Editorials" restricted to editors,
        // both through the context's section keys, scenarios.md
        // "sections[]"; fn-s5) with the Moderator assigned to one preprint
        // and a second preprint in "Archive"; two categories, "Cat One" and
        // "Cat Two", each holding one more preprint (fn-s5); all four fresh
        // (the idle one cannot be seeded: a 30-day floor leaves nothing,
        // fn-s5), plus one posted, so "Published" has a full list after the
        // view switch.
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        await opsApi.createContext({
            tag,
            sections: [
                {abbrev: 'PRE', title: 'Preprints'},
                {abbrev: 'ARC', title: 'Archive', isInactive: true},
                {abbrev: 'EDI', title: 'Editorials', editorRestricted: true},
            ],
            categories: [{path: 'catone', title: 'Cat One'}, {path: 'cattwo', title: 'Cat Two'}],
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Moderator', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `acta${tag}`,
            participants: [{username: mod, role: 'sectionEditor'}],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `actb${tag}`, section: 'ARC'});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `cata${tag}`, categories: ['catone']});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `catb${tag}`, categories: ['cattwo']});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `pubs${tag}`, published: true});
        const ACTIVE = 4;

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        const dialogs = [];
        page.on('dialog', (dialog) => {
            dialogs.push(dialog.message());
            dialog.dismiss().catch(() => {});
        });
        await dash.goto('?currentViewId=active');
        await dash.expectViewHeading('Active submissions', ACTIVE);

        // "Filters": a side panel titled "Filters" with "Days since last
        // activity", "Clear Filters" and "Apply Filters" (Rule 8).
        let modal = await dash.openFilters();
        await expect(modal.getByText('Filters', {exact: true}).first()).toBeVisible();
        await expect(modal.getByText(DAYS_FILTER)).toBeVisible();
        await expect(modal.getByRole('button', {name: 'Clear Filters', exact: true})).toBeVisible();
        await expect(modal.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();

        // Applying a Days value closes the panel, narrows the view (every
        // row is fresh, so nothing stays), the count follows, and a chip
        // shows above the table with "Clear Filters" beside it.
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(page.getByText('No Items')).toBeVisible();

        // The number box: reopen "Filters" over the applied 30, type 999
        // into the box beside "Days since last activity" and leave it with
        // Tab: the box reads 180 and the slider stands at its right end
        // (Fields; fn-i, fn-s5); "Close" leaves the applied 30 as it was.
        await dash.openFilters();
        await dash.typeDays(999);
        await expect(dash.daysBox()).toHaveValue('180');
        await expect(dash.daysSlider()).toHaveAttribute('aria-valuenow', '180');
        await dash.closeFilters();

        // "Clear Filters" restores the view.
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.row(`actb${tag}`)).toBeVisible();
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);

        // Inactive and editor-only sections: "Section" lists all three, each
        // with its checkbox, and nothing beside the inactive or the
        // editor-only one marks it: each label reads the section's title
        // alone, and the panel names neither state (Fields table; the
        // titles are the positive control). Then "Close".
        modal = await dash.openFilters();
        await expect(modal.getByText('Section', {exact: true})).toBeVisible();
        for (const title of SECTIONS) {
            await expect(dash.filterCheckbox(title)).toBeVisible();
            await expect(dash.filterCheckbox(title)).not.toBeChecked();
            await expect(filterCheckboxLabel(dash, title)).toHaveText(new RegExp(`^\\s*${title}\\s*$`));
        }
        await expect(modal.getByRole('checkbox')).toHaveCount(SECTIONS.length);
        await expect(modal).toContainText('Archive');
        await expect(modal).not.toContainText(/inactive|restricted|editors only|moderators only/i);
        await dash.closeFilters();
        await dash.expectViewHeading('Active submissions', ACTIVE);

        // "Section": tick "Archive" and apply: the list narrows to the
        // preprint in that section, with a chip for the filter above the
        // table (Fields table); "Clear Filters" restores the view.
        await dash.openFilters();
        await dash.filterCheckbox('Archive').check();
        await dash.applyFilters();
        await expect(dash.filterChip('Section: Archive')).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`actb${tag}`)).toBeVisible();
        await expect(dash.row(`acta${tag}`)).toHaveCount(0);
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.filterChip('Section:')).toHaveCount(0);
        await expect(dash.row(`acta${tag}`)).toBeVisible();

        // "Categories": pick "Cat One" and apply: the list narrows to the
        // preprint in that category, with a chip for it above the table
        // (Fields table; the chip reads "Categories: Cat One", fn-s5).
        const catChips = page.getByRole('button', {name: /^Clear filter: Categories: /});
        await dash.openFilters();
        await dash.pickFilterSuggestion('Categories', 'Cat', 'Cat One');
        await dash.applyFilters();
        await expect(dash.filterChip('Categories: Cat One')).toBeVisible();
        await expect(dash.filterChipButton('Categories: Cat One')).toBeVisible();
        await expect(catChips).toHaveCount(1);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`cata${tag}`)).toBeVisible();
        await expect(dash.row(`catb${tag}`)).toHaveCount(0);
        await expect(dash.row(`acta${tag}`)).toHaveCount(0);

        // Two values in one field: pick "Cat Two" as well and apply: the
        // preprints of both categories are listed under two chips, one per
        // category; the "Cat One" chip's X leaves the "Cat Two" chip alone
        // and the list narrows to its preprint (Rule 8a); "Clear Filters".
        await dash.openFilters();
        await expect(dash.filterChoice('Cat One')).toBeVisible(); // the applied pick, shown in the field
        await dash.pickFilterSuggestion('Categories', 'Cat', 'Cat Two');
        await dash.applyFilters();
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.row(`cata${tag}`)).toBeVisible();
        await expect(dash.row(`catb${tag}`)).toBeVisible();
        await expect(dash.row(`acta${tag}`)).toHaveCount(0);
        await expect(dash.row(`actb${tag}`)).toHaveCount(0);
        await expect(catChips).toHaveCount(2);
        await expect(dash.filterChip('Categories: Cat One')).toHaveCount(1);
        await expect(dash.filterChip('Categories: Cat Two')).toHaveCount(1);
        await dash.filterChipButton('Categories: Cat One').click();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(catChips).toHaveCount(1);
        await expect(dash.filterChip('Categories: Cat Two')).toBeVisible();
        await expect(dash.filterChip('Categories: Cat One')).toHaveCount(0);
        await expect(dash.row(`catb${tag}`)).toBeVisible();
        await expect(dash.row(`cata${tag}`)).toHaveCount(0);
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(catChips).toHaveCount(0);
        await expect(dash.row(`cata${tag}`)).toBeVisible();

        // "Assigned to Moderator" (the OPS label of "Assigned To Editor"):
        // the manager's panel lists the field, and its suggest list offers
        // nothing until a name is typed; type the Moderator's name, pick
        // them and apply: the list narrows to the preprint they are
        // assigned to, with a chip for the filter.
        const moderatorChip = `${ASSIGNED_FILTER}: Mira Moderator`;
        const applyModeratorFilter = async ({checkEmptySuggest = false} = {}) => {
            const panel = await dash.openFilters();
            await expect(panel.getByText(ASSIGNED_FILTER)).toBeVisible();
            const assignedField = dash.filterSuggestField(ASSIGNED_FILTER);
            await assignedField.click();
            if (checkEmptySuggest) {
                await expect(dash.suggestOptions()).toHaveCount(0);
            }
            await assignedField.pressSequentially('Mira', {delay: 25});
            await expect(dash.suggestOptions().filter({hasText: 'Mira Moderator'})).toBeVisible();
            await expect(dash.suggestOptions()).toHaveCount(1);
            await dash.pickSuggestOption('Mira Moderator');
            await dash.applyFilters();
            await expect(dash.filterChip(moderatorChip)).toBeVisible();
            await dash.expectViewHeading('Active submissions', 1);
            await expect(dash.row(`acta${tag}`)).toBeVisible();
            await expect(dash.row(`actb${tag}`)).toHaveCount(0);
        };
        await applyModeratorFilter({checkEmptySuggest: true});

        // A chip's X: with that filter still active, add the Days filter at
        // 30 (the list empties), then press the Days chip's X: that chip
        // alone goes, the Moderator's chip stays, and the list shows the
        // Moderator's preprint again.
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.filterChip(moderatorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(page.getByText('No Items')).toBeVisible();
        await dash.filterChipButton(DAYS_FILTER).click();
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);
        await expect(dash.filterChip(moderatorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`acta${tag}`)).toBeVisible();
        await expect(dash.row(`actb${tag}`)).toHaveCount(0);

        // Switching views: with the Moderator's chip still active, open
        // "Published": the chip is gone and the view shows its full list.
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`pubs${tag}`)).toBeVisible();
        await expect(dash.filterChip(moderatorChip)).toHaveCount(0);
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);

        // The panel's own "Clear Filters", "Close" and unapplied changes
        // (Rules 8b, 8c): back on "Active submissions" with the Moderator
        // filter applied again, the panel shows the Moderator chosen.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await applyModeratorFilter();
        modal = await dash.openFilters();
        await expect(modal.getByText('Mira Moderator')).toBeVisible();
        // The panel's "Clear Filters" only empties its fields: the field
        // empties, the panel stays open, and the list behind it keeps its
        // chip and its count.
        await panelClearFilters(dash).click();
        await expect(modal.getByText('Mira Moderator')).toHaveCount(0);
        await expect(modal.getByText(ASSIGNED_FILTER)).toBeVisible(); // the field itself is still there
        await expect(modal.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();
        await expect(dash.filterChip(moderatorChip)).toHaveCount(1);
        await expect(listHeading(page)).toHaveText(/^\s*Active submissions \(1\)\s*$/);
        // "Close" keeps the applied filter: the chip and the count stay, and
        // "Filters" reopens with the Moderator chosen.
        await dash.closeFilters();
        await expect(dash.filterChip(moderatorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`acta${tag}`)).toBeVisible();
        modal = await dash.openFilters();
        await expect(modal.getByText('Mira Moderator')).toBeVisible();
        // Unapplied changes: set Days at 30 and "Close" without applying:
        // nothing asks, the list stays as it was with the Moderator's chip
        // alone, and "Filters" reopens with the slider not at 30.
        await dash.setDaysSinceLastActivity(30);
        await dash.closeFilters();
        await expect(dash.filterChip(moderatorChip)).toBeVisible();
        await expect(dash.filterChip(DAYS_FILTER)).toHaveCount(0);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`acta${tag}`)).toBeVisible();
        await expect(page.locator('[data-cy="active-modal"]')).toHaveCount(0);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        modal = await dash.openFilters();
        await expect(daysSlider(dash)).toHaveAttribute('aria-valuenow', /^\d+$/); // positive control: the slider reads a value
        await expect(daysSlider(dash)).not.toHaveAttribute('aria-valuenow', '30');
        await expect(modal.getByText('Mira Moderator')).toBeVisible();
        // The panel's "Clear Filters", then "Apply Filters": the chip goes
        // and the full view is back.
        await panelClearFilters(dash).click();
        await dash.applyFilters();
        await expect(dash.filterChip(moderatorChip)).toHaveCount(0);
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.row(`actb${tag}`)).toBeVisible();
        await expect(dash.clearFiltersButton()).toHaveCount(0);
        expect(dialogs).toEqual([]);

        // Control: the Moderator's panel has no "Assigned to Moderator"
        // field, while the Days field is there.
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto();
        const modPanel = await modDash.openFilters();
        await expect(modPanel.getByText(DAYS_FILTER)).toBeVisible();
        await expect(modPanel.getByText(ASSIGNED_FILTER)).toHaveCount(0);
        await expect(modDash.filterSuggestField(ASSIGNED_FILTER)).toHaveCount(0);
        await expect(modDash.filterSuggestField('Assigned To Editor')).toHaveCount(0);
        await expect(modDash.filterSuggestField('Categories')).toBeVisible(); // positive control for the suggest-field read
    });
    test('S6: "View" opens the workflow in place and the address follows', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {submissionId} = await opsApi.createSubmission({
            tag, context: SERVER, submitter: 'author.alex', title: `open${tag}`,
        });

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, SERVER);
        await dash.goto();
        await dash.openView('Active submissions');
        const row = await dash.findRowByTag(tag);
        const urlBefore = page.url();

        // "View" opens the workflow as a panel over the list; the address
        // records which submission is open (Rule 11). The panel's header
        // names the submission by its ID and title.
        await dash.viewButton(row).click();
        await dash.expectWorkflowOpen();
        expect(page.url()).toContain(`workflowSubmissionId=${submissionId}`);
        await expect(dash.workflowPanelHeader()).toContainText(`open${tag}`);
        await expect(dash.workflowPanelHeader()).toContainText(String(submissionId));
        const openUrl = page.url();

        // Reloading that address reopens the panel on the same submission:
        // the same address, the same ID and title in its header.
        await page.reload();
        await dash.expectWorkflowOpen();
        expect(page.url()).toBe(openUrl);
        await expect(dash.workflowPanelHeader()).toContainText(`open${tag}`);
        await expect(dash.workflowPanelHeader()).toHaveText(new RegExp(`^\\s*${submissionId}\\b`));

        // Closing returns to the list, reloaded (its submissions fetch
        // answers after the press), at the exact address it left.
        const reloaded = dash.listReload();
        await dash.closeWorkflow();
        expect((await reloaded).ok()).toBe(true);
        await expect(dash.row(tag)).toBeVisible();
        expect(page.url()).toBe(urlBefore);

        // Control: reloading the address after closing brings the bare
        // list, no panel.
        await page.reload();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        await expect(dash.workflowNavEntry()).toHaveCount(0);
    });

    test('S7: sort and page', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const mgr = `${tag}mg`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // 31 preprints: one over the 30-row page size (Rule 5). The paging
        // leg rides the same seeding as the sort legs. Each is received on
        // its own day (`dateSubmitted`, i days back), so no two share a
        // submission date and time (fn-s7, A16) and every order read below
        // is a whole order; the last activity stays today, so every "Days"
        // cell still reads 0.
        const DAY = 24 * 60 * 60 * 1000;
        const today = Date.now();
        const seeded = [];
        for (let i = 1; i <= 31; i++) {
            const dateSubmitted = new Date(today - i * DAY).toISOString().slice(0, 10);
            const {submissionId} = await opsApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title: `t${i}x${tag}`, dateSubmitted,
            });
            seeded.push({submissionId, title: `t${i}x${tag}`});
        }
        const idsDescending = seeded.map((s) => s.submissionId).sort((a, b) => b - a);
        const idsAscending = [...idsDescending].reverse();
        const byIdMax = seeded.find((s) => s.submissionId === idsDescending[0]);
        const byIdMin = seeded.find((s) => s.submissionId === idsAscending[0]);

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto('?currentViewId=active');
        await dash.expectViewHeading('Active submissions', 31);
        await expect(dash.dataRows()).toHaveCount(30);
        // The default order, read on arrival, for the third click's reload.
        const arrivalOrder = await dash.rowIds();
        expect(arrivalOrder).toHaveLength(30);

        // Click "ID": rows order descending and the address records the sort
        // (Rules 4–5).
        await dash.sortBy('ID', 'id', 'descending');
        await dash.expectRowIds(idsDescending.slice(0, 30));
        await expect(dash.dataRows().first()).toContainText(byIdMax.title);

        // Click again: the sort flips to ascending, address following.
        await dash.sortBy('ID', 'id', 'ascending');
        await dash.expectRowIds(idsAscending.slice(0, 30));
        await expect(dash.dataRows().first()).toContainText(byIdMin.title);

        // A third click on "ID" switches the sort off: the address no longer
        // records it but keeps the view; reloaded, the rows stand in the
        // default order, the one read on arrival (Rule 5; the guard of the
        // retired A5; fn-s7).
        await dash.sortButton('ID').click();
        await page.waitForURL(
            (url) =>
                !url.searchParams.has('sortColumn') &&
                !url.searchParams.has('sortDirection') &&
                url.searchParams.get('currentViewId') === 'active',
            {waitUntil: 'commit'}
        );
        await page.reload();
        await dash.expectViewHeading('Active submissions', 31);
        await expect(dash.dataRows()).toHaveCount(30);
        await dash.expectRowIds(arrivalOrder);
        expect(new URL(page.url()).searchParams.has('sortColumn')).toBe(false);

        // "Days", clicked twice: the address follows each click as it did
        // for "ID", descending, then ascending, the view kept; every row
        // reads 0 days, so the order is not judged (fn-s7).
        await dash.sortBy('Days', 'lastActivity', 'descending');
        expect(new URL(page.url()).searchParams.get('currentViewId')).toBe('active');
        await dash.sortBy('Days', 'lastActivity', 'ascending');
        expect(new URL(page.url()).searchParams.get('currentViewId')).toBe('active');
        await dash.expectViewHeading('Active submissions', 31);
        await expect(dash.dataRows()).toHaveCount(30);
        const days = await columnTexts(page, 'Days');
        expect(days).toHaveLength(30);
        expect(days.every((d) => d === '0'), `Days cells: ${JSON.stringify(days)}`).toBe(true);

        // Control: click "ID" until the rows stand by ID, highest first, with
        // the address recording the sort, and reload: the rows come back in
        // the same whole order (fn-s7).
        await dash.sortBy('ID', 'id', 'descending');
        await dash.expectRowIds(idsDescending.slice(0, 30));
        const sortedOrder = await dash.rowIds();
        const sortedUrl = page.url();
        await page.reload();
        await dash.expectViewHeading('Active submissions', 31);
        await expect(dash.dataRows()).toHaveCount(30);
        expect(page.url()).toBe(sortedUrl);
        await dash.expectRowIds(sortedOrder);

        // 31 rows page at 30, with pager controls under the list; page 2
        // shows the rest — and which page is showing is never part of the
        // address (Rule 4; the sort clicks above are the positive control
        // for the address otherwise following the list state).
        await expect(dash.pager()).toBeVisible();
        await expect(page.getByText(/Showing 1 to 30 of 31/)).toBeVisible();
        const urlBeforePaging = page.url();
        await dash.pager().getByRole('button', {name: /Next/}).click();
        await expect(page.getByText(/Showing 31 to \d+ of 31/)).toBeVisible();
        await expect(dash.dataRows()).toHaveCount(1);
        // Descending sort → page 2 holds the lowest ID.
        await expect(dash.dataRows().first()).toContainText(byIdMin.title);
        await dash.expectViewHeading('Active submissions', 31);
        expect(page.url()).toBe(urlBeforePaging);
    });

    test('S10: the conflict row for a manager-author', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        // A Manager+Author combo account with one authored preprint, plus an
        // unrelated preprint as the positive "View" control.
        const combo = `${tag}ma`;
        await opsApi.createContext({
            tag,
            users: [
                user(combo, 'Mel', 'Managerauthor', ['manager', 'author']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: combo, title: `confl${tag}`});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `ctrl${tag}`});

        const page = await (await asUser(combo)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto('?currentViewId=active');
        await dash.expectViewHeading('Active submissions', 2);

        // Their own authored preprint's row shows the conflict notice and
        // offers no buttons at all (Rule 9a; the notice's role wording is
        // open ❓ A3 and deliberately not pinned).
        const conflictRow = dash.row(`confl${tag}`);
        await expect(conflictRow).toContainText('You cannot access this submission');
        await expect(conflictRow).toContainText('My Submissions');
        await expect(conflictRow.getByRole('button')).toHaveCount(0);

        // Ordinary rows around it keep their "View" (positive control).
        await expect(dash.viewButton(dash.row(`ctrl${tag}`))).toBeVisible();

        // The same preprint sits normally under their author list.
        await page.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const mySub = new MySubmissionsPage(page, tag);
        await mySub.expectViewHeading('Active submissions');
        await expect(mySub.menuGroupLink()).toBeVisible();
        const authorRow = mySub.row(`confl${tag}`);
        await expect(authorRow).toBeVisible();
        await expect(mySub.viewButton(authorRow)).toBeVisible();
    });

    test('S11: declined out of the Moderator\'s sight', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        // Two preprints assigned to the Moderator, both seeded active; the
        // manager declines one on screen below (fn-s11), the other is the
        // positive control for the Moderator's views.
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Moderator', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `decl${tag}`,
            participants: [{username: mod, role: 'sectionEditor'}],
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `ctrl${tag}`,
            participants: [{username: mod, role: 'sectionEditor'}],
        });

        // Preprint Server Manager: on "Active submissions", press "View" on
        // the row and decline the preprint from its stage inside the panel
        // (the Production stage's "Decline Submission" wizard, a preprint
        // server's one decision; it belongs to the stage features).
        const mgrPage = await (await asUser(mgr)).newPage();
        const mgrDash = new EditorialDashboardPage(mgrPage, tag);
        await mgrDash.goto();
        await mgrDash.expectViewCount('Declined', 0);
        await mgrDash.openView('Active submissions');
        await mgrDash.expectViewHeading('Active submissions', 2);
        await mgrDash.expectViewCount('Active submissions', 2);
        await mgrDash.viewButton(mgrDash.row(`decl${tag}`)).click();
        await mgrDash.expectWorkflowOpen();
        await mgrDash.declineSubmissionButton().click();
        const decision = new DecisionPage(mgrPage);
        await decision.expectOpen('Decline Submission');
        await decision.completeAll();

        // Close the panel: the heading total and the "Declined" badge move
        // without a reload (Rule 13; the wizard's "View Submission" returns
        // to the view it left, "Active submissions", with the panel open).
        await mgrDash.expectWorkflowOpen();
        await mgrDash.closeWorkflow();
        await mgrDash.expectViewHeading('Active submissions', 1);
        await mgrDash.expectViewCount('Declined', 1);
        await mgrDash.expectViewCount('Active submissions', 1);
        await expect(mgrDash.row(`ctrl${tag}`)).toBeVisible();
        await expect(mgrDash.row(`decl${tag}`)).toHaveCount(0);

        // Open "Declined": the row is listed with its Stage cell reading
        // "Declined", the activity cell "Declined during the {stage}
        // stage." — Production, the preprint server's one stage — and the
        // row keeps its "View" (Rule 9b).
        await mgrDash.openView('Declined');
        await mgrDash.expectViewHeading('Declined', 1);
        const declRow = mgrDash.row(`decl${tag}`);
        await expect(mgrDash.stageCell(declRow)).toHaveText(/^\s*Declined\s*$/);
        await expect(mgrDash.activityCell(declRow)).toHaveText(/^\s*Declined during the Production stage\.\s*$/);
        await expect(mgrDash.viewButton(declRow)).toBeVisible();

        // The Moderator's sidebar has no "Declined" entry (their "Published"
        // entry is the positive control; no "Needs editor" leg — a preprint
        // server has that view for nobody, S15) and the declined preprint
        // is gone from every view of theirs — only the still-active
        // assignment remains.
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto();
        await expect(modDash.viewLink('Published')).toBeVisible();
        await expect(modDash.viewLink('Declined')).toHaveCount(0);
        const modCounts = [
            ['Assigned to me', 1],
            ['Active submissions', 1],
            ['All in production stage', 1],
            ['Scheduled for publication', 0],
            ['Published', 0],
        ];
        for (const [name, count] of modCounts) {
            await modDash.openView(name);
            await modDash.expectViewHeading(name, count);
            await modDash.expectViewCount(name, count);
            await expect(modDash.row(`decl${tag}`)).toHaveCount(0);
            if (count > 0) {
                await expect(modDash.row(`ctrl${tag}`)).toBeVisible();
            }
        }

        // Their global search still finds it, with "View" (Rule 7 — the
        // ⚠ A1 state as the spec currently records it).
        await modDash.globalSearch(`decl${tag}`);
        await modDash.expectViewHeading('Search Results', 1);
        await expect(modDash.row(`decl${tag}`)).toBeVisible();
        await expect(modDash.viewButton(modDash.row(`decl${tag}`))).toBeVisible();

        // Deleted inside the panel: the manager, on "Declined", presses
        // "View" on the row (a declined preprint's panel lands on its
        // "Preprint" pages, so the Production stage is selected first, the
        // U24 OPS fact), presses the stage's "Delete" and confirms the
        // "Delete" dialog (U24's): the panel closes on the refreshed list,
        // from which the row is gone, and the "Declined" badge and the
        // heading total follow within a few seconds (the count reload runs
        // through a five-second trailing throttle, fn-d: the reads below
        // are auto-waited, never a reload).
        await mgrDash.openView('Declined');
        await mgrDash.expectViewHeading('Declined', 1);
        const workflow = new WorkflowPage(mgrPage, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
        await workflow.openFromRow(mgrDash.row(`decl${tag}`));
        await workflow.selectStage('Production');
        await workflow.deleteSubmission({confirm: true});
        await expect(mgrDash.workflowNavEntry()).toHaveCount(0);
        await expect(mgrDash.row(`decl${tag}`)).toHaveCount(0);
        await expect(mgrPage.getByText('No Items')).toBeVisible();
        await mgrDash.expectViewCount('Declined', 0);
        await mgrDash.expectViewHeading('Declined', 0);

        // Control: the manager's own group offers "Declined".
        await expect(mgrDash.viewLink('Declined')).toBeVisible();
    });

    test('S12: bulk-delete incomplete preprints; no "More Actions" for Moderators', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        // Two incomplete preprints by different authors, "Draft one" and
        // "Draft two" (the titles the search leg types), plus one submitted
        // control whose title holds no "Draft" (fn-s12; the manager's
        // Confirm leg succeeds on OPS, fn-m). A scratch server, so the plain
        // titles are this test's own.
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        const authorA = `${tag}aa`;
        const authorB = `${tag}ab`;
        await opsApi.createContext({
            tag,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Moderator', ['sectionEditor']),
                user(authorA, 'Ada', 'Author', ['author']),
                user(authorB, 'Bo', 'Author', ['author']),
            ],
        });
        const DRAFT_ONE = 'Draft one';
        const DRAFT_TWO = 'Draft two';
        const SUBMITTED = 'Submitted study';
        await opsApi.createSubmission({tag, context: tag, submitter: authorA, title: DRAFT_ONE, submitted: false});
        await opsApi.createSubmission({tag, context: tag, submitter: authorB, title: DRAFT_TWO, submitted: false});
        await opsApi.createSubmission({
            tag, context: tag, submitter: authorA, title: SUBMITTED,
            participants: [{username: mod, role: 'sectionEditor'}],
        });

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto('?currentViewId=active');
        await dash.expectViewHeading('Active submissions', 3);

        // The incomplete rows: each has its Stage cell reading "Production"
        // (a preprint server has no "Incomplete" label, Rule 5), offers
        // "Complete submission" (A2: presence only) and has no "View"; the
        // submitted row has "View" (Rule 9c).
        const rowA = dash.row(DRAFT_ONE);
        const rowB = dash.row(DRAFT_TWO);
        const rowKeep = dash.row(SUBMITTED);
        for (const row of [rowA, rowB]) {
            await expect(dash.stageCell(row)).toHaveText(/^\s*Production\s*$/);
            await expect(dash.completeSubmissionButton(row)).toBeVisible();
            await expect(dash.viewButton(row)).toHaveCount(0);
        }
        await expect(dash.viewButton(rowKeep)).toBeVisible();
        await expect(dash.completeSubmissionButton(rowKeep)).toHaveCount(0);

        // "More Actions" → "Delete Incomplete Submissions" puts the list in
        // selection mode: a checkbox on the two incomplete rows only,
        // "Delete Incomplete Submissions" and "Cancel" above, the delete
        // button disabled until a row is ticked (Rule 12).
        await expect(await dash.openMoreActions()).toBeEnabled();
        await dash.bulkDeleteMenuItem().click();
        await expect(dash.bulkDeleteButton()).toBeVisible({timeout: 30_000});
        await expect(dash.bulkDeleteCancelButton()).toHaveText(/^\s*Cancel\s*$/);
        await expect(rowA.getByRole('checkbox')).toBeVisible();
        await expect(rowB.getByRole('checkbox')).toBeVisible();
        await expect(rowKeep.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteButton()).toBeDisabled();

        /** Both incomplete rows are still listed beside the submitted one,
         * their Stage cell reading "Production". */
        const expectNothingDeleted = async () => {
            await dash.expectViewHeading('Active submissions', 3);
            await expect(rowA).toBeVisible();
            await expect(rowB).toBeVisible();
            await expect(rowKeep).toBeVisible();
            await expect(dash.stageCell(rowA)).toHaveText(/^\s*Production\s*$/);
            await expect(dash.stageCell(rowB)).toHaveText(/^\s*Production\s*$/);
        };

        // "Cancel": tick one row and press "Cancel" above the list:
        // selection mode ends (no checkbox, no delete button) with nothing
        // deleted, both incomplete rows still listed.
        await dash.checkRowCheckbox(rowA);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.bulkDeleteCancelButton().click();
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await expectNothingDeleted();

        // … choose "Delete Incomplete Submissions" again, tick one row,
        // press "Delete Incomplete Submissions" and then "Cancel" in the
        // dialog: the same.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.bulkDeleteButton().click();
        const dialog = dash.bulkDeleteConfirmDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog).toContainText(BULK_DELETE_CONFIRM);
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await expectNothingDeleted();

        // A view switch in selection mode: choose "Delete Incomplete
        // Submissions" once more, tick one row and open "Published":
        // selection mode has ended, with neither the "Delete Incomplete
        // Submissions" nor the "Cancel" button above the list; return to
        // "Active submissions": no checkbox shows, so no row is ticked, and
        // both incomplete rows are still listed (fn-s12, fn-m).
        await dash.enterBulkDeleteSelection();
        await expect(dash.selectionCancelButton()).toBeVisible(); // positive control for the button reads
        await dash.checkRowCheckbox(rowA);
        await expect(rowA.getByRole('checkbox')).toBeChecked(); // positive control for the tick
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(dash.selectionCancelButton()).toHaveCount(0);
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await dash.openView('Active submissions');
        await expectNothingDeleted();
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteButton()).toHaveCount(0);

        // A new search in selection mode: choose "Delete Incomplete
        // Submissions" again, tick one row, type Draft into the search box
        // and press Enter: the list holds "Draft one" and "Draft two" with
        // no checkbox, and neither button shows above it: nothing was
        // deleted; the search chip's X brings the full view back.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await expect(rowA.getByRole('checkbox')).toBeChecked(); // positive control for the tick
        await dash.searchFor('Draft');
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.searchChip('Draft')).toBeVisible();
        await expect(rowA).toBeVisible();
        await expect(rowB).toBeVisible();
        await expect(rowKeep).toHaveCount(0);
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(dash.selectionCancelButton()).toHaveCount(0);
        await dash.clearSearchChip();
        await expect(dash.searchChip()).toHaveCount(0);
        await expectNothingDeleted();

        // Delete: choose "Delete Incomplete Submissions" again, tick both
        // and press the button: the confirm dialog reads its sentence;
        // "Confirm" removes both rows, and the badges and the heading total
        // drop without a reload (Rules 12–13).
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.checkRowCheckbox(rowB);
        await dash.bulkDeleteButton().click();
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog).toContainText(BULK_DELETE_CONFIRM);
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect(rowA).toHaveCount(0, {timeout: 30_000});
        await expect(rowB).toHaveCount(0);
        await expect(rowKeep).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await dash.expectViewCount('Active submissions', 1);
        await dash.expectViewCount('All in production stage', 1);

        // "More Actions" afterwards: with no incomplete row left on the
        // page, "Delete Incomplete Submissions" is grayed out (the entry was
        // enabled above, the positive control).
        await expect(await dash.openMoreActions()).toBeDisabled();
        await dash.closeMoreActions();

        // The author's own list: signed in as one of the drafts' authors, My
        // Submissions no longer lists it (on OPS drafts sit under "Active
        // submissions"; positive control: their submitted one is still
        // there), and no email about the deletion arrived in their mailbox
        // (the list read is the settled end of the deletion).
        const authorPage = await (await asUser(authorA)).newPage();
        const mySub = new MySubmissionsPage(authorPage, tag);
        await mySub.goto();
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row(SUBMITTED)).toBeVisible();
        await expect(mySub.row(DRAFT_ONE)).toHaveCount(0);
        expect(await pkpMail.count({to: `${authorA}@mail.test`})).toBe(0);
        expect(await pkpMail.count({to: `${authorB}@mail.test`})).toBe(0);

        // Control: a Moderator's dashboard shows no "More Actions" button at
        // all — the neighboring controls (Filters, the search box) are the
        // positive controls.
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto('?currentViewId=active');
        await expect(modDash.filtersButton()).toBeVisible();
        await expect(modDash.searchBox()).toBeVisible();
        await expect(modDash.moreActionsButton()).toHaveCount(0);
    });

    test('S15 {OPS}: the reduced dashboard', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s15', testInfo);
        // A fresh preprint in the seeded server (its row is both the
        // empty-activity-cell subject and the positive control, its "View")
        // and two incomplete ones by different authors for the cleanup leg
        // (fn-s15).
        await opsApi.createSubmission({tag, context: SERVER, submitter: 'author.alex', title: `abs${tag}`});
        await opsApi.createSubmission({tag, context: SERVER, submitter: 'author.alex', title: `drafta${tag}`, submitted: false});
        await opsApi.createSubmission({tag, context: SERVER, submitter: 'author.bea', title: `draftb${tag}`, submitted: false});

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, SERVER);
        await dash.goto();

        // The sidebar group offers exactly the six OPS views: each named
        // entry is there (positive controls, asserted first so the absences
        // are bounded by a rendered menu), and the group holds six entries
        // in all, nothing beside them…
        await expect(dash.menuGroupLink()).toBeVisible();
        for (const name of OPS_EDITORIAL_VIEWS) {
            await expect(dash.viewLink(name)).toBeVisible();
        }
        await expect(dash.editorialViewLinks()).toHaveCount(OPS_EDITORIAL_VIEWS.length);
        // …and none of the review, copyediting or needs-editor views a
        // journal's manager would have (Rule 2).
        for (const name of ABSENT_VIEWS) {
            await expect(dash.viewLink(name)).toHaveCount(0);
        }

        // The fresh preprint's activity cell is empty: no "Assign Editor",
        // no "Assign Reviewers" — the row's one button is its "View" (Rule
        // 9i; the control).
        await dash.openView('Active submissions');
        await dash.searchFor(tag);
        const row = dash.row(`abs${tag}`);
        await expect(row).toBeVisible({timeout: 30_000});
        await expect(dash.stageCell(row)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.activityCell(row)).toHaveText(/^\s*$/);
        await expect(dash.viewButton(row)).toBeVisible();
        await expect(row.getByRole('button')).toHaveCount(1);
        await expect(dash.assignEditorButton(row)).toHaveCount(0);
        await expect(dash.assignReviewersButton(row)).toHaveCount(0);

        // Bulk cleanup: the flow of scenario 12 runs the same on the seeded
        // server, the incomplete rows' Stage cell reading "Production".
        const rowA = dash.row(`drafta${tag}`);
        const rowB = dash.row(`draftb${tag}`);
        await dash.expectViewHeading('Active submissions', 3);
        for (const draft of [rowA, rowB]) {
            await expect(dash.stageCell(draft)).toHaveText(/^\s*Production\s*$/);
            await expect(dash.completeSubmissionButton(draft)).toBeVisible();
            await expect(dash.viewButton(draft)).toHaveCount(0);
        }
        await dash.enterBulkDeleteSelection();
        await expect(row.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteButton()).toBeDisabled();
        await dash.checkRowCheckbox(rowA);
        await dash.checkRowCheckbox(rowB);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.bulkDeleteButton().click();
        const dialog = dash.bulkDeleteConfirmDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog).toContainText(BULK_DELETE_CONFIRM);
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect(rowA).toHaveCount(0, {timeout: 30_000});
        await expect(rowB).toHaveCount(0);
        await expect(row).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
    });

    test('S16: refused at the address', async ({asUser}) => {
        test.slow();
        // The seeded server's Author-only account (fn-s16) types the
        // editorial dashboard's address by hand: the access-denied page, a
        // plain page, shows its sentence and no dashboard.
        const authorPage = await (await asUser('author.alex')).newPage();
        await authorPage.goto(`/index.php/${SERVER}/dashboard/editorial`);
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
        await expect(authorPage.getByRole('heading', {name: /^Assigned to me/})).toHaveCount(0);
        await expect(authorPage.locator('#app-nav')).toHaveCount(0);
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);

        // Control: the Preprint Server Manager at the same address gets the
        // dashboard.
        const mgrPage = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(mgrPage, SERVER);
        await dash.goto();
        await dash.expectViewHeading('Assigned to me');
        await expect(mgrPage.getByText(ACCESS_DENIED)).toHaveCount(0);
        await expect(dash.menuGroupLink()).toBeVisible();
    });
});
