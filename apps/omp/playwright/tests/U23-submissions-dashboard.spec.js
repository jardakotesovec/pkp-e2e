// @ts-check
/**
 * @file playwright/tests/U23-submissions-dashboard.spec.js
 *
 * U23 — Submissions dashboard (editorial), OMP suite (spec:
 * docs/specs/U23-submissions-dashboard.md). One test per canonical scenario
 * a press runs, in OMP vocabulary (press, monograph, series, Press Manager,
 * Series Editor — glossary substitution): common scenarios 1–12, 16, 17
 * and 18 plus the OMP-specific scenario 14 (one review view over the two
 * review stages). Scenario 13 is OJS-only (issues), scenario 15 OPS-only.
 * What the scenarios leave out is the spec's Coverage section.
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as contract, a ❓ is parked, not a gap; the spec's
 * Coverage section is the record of everything else left out):
 * - A1 🐞, A10 🐞, A15 🐞, A16 🐞, A17 🐞, A19 🐞; A2 ❓, A3 ❓, A7 ❓, A8 ❓,
 *   A9 ❓, A18 ❓, A20 ❓, A21 ❓, OMP1 ❓.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (S6 and S16 ride publicknowledge, S6 with its own tagged
 * monograph). Every other test isolates on a scratch press with throwaway
 * users, since view counts and sidebar badges need a list only the test
 * controls (S17 on two presses, one per end of the press's "Reviews
 * required" setting, seeded through the context's `review` passthrough
 * key; S5's two categories through the context's `categories[]` and the
 * submission's `categories`; S18's recommending Series Editor through
 * `participants[].recommendOnly`). The due dates of S9's "Overdue study"
 * have no seed key and are set on screen through the popover's "Edit Due
 * Date", the leg under test. Mailpit reads (S3, S12) are scoped by the throwaway addresses
 * (PRINCIPLES A8) and settled by the scenario's own list read. The decline
 * of S11 and the review confirmation of S17 are driven on screen (the
 * Submission stage's "Decline Submission" wizard, the "Review Details"
 * window) because the scenarios read the list's live counts after them;
 * the count reload after a delete inside the panel runs through the app's
 * own five-second throttle and is read by an auto-waited expect, never a
 * reload. Waits are event-based (auto-wait on rows, headings, badges, the
 * workflow panel and the list's own reload) — no hard-coded sleeps.
 * Everything runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {topModal, walkDecisionWizard} = require('../pages/ReviewStagePages.js');
const {
    reviewDetailsModal, markReviewComplete, saveEditReview, daysFromNow, isoDate,
} = require('../pages/ReviewerAssignmentPages.js');
const {waitForLegacyFormSettled} = require('../../../../shared/playwright/support/legacy.js');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');

const PK = 'publicknowledge';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const DAYS_FILTER = 'Days since last activity';
const EDITOR_FILTER = 'Assigned To Editor';
const BULK_DELETE_CONFIRM =
    'Are you sure you want to delete the selected items? This action cannot be undone. Please confirm to proceed.';
const AWAITING = /Awaiting Response from the reviewer/;
const ONGOING = /Ongoing review - request accepted/;
const RECOMMENDING =
    'Recommending Editors are tasked to advise the next steps for this submission';
const IN_PAGE_SEARCH_LABEL = 'Search submissions, ID, authors, keywords, etc.';
const ATTENTION = /\bbg-attention\b/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user spec for the context scenario. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** The press's editorial views for a Press Manager, in spec Rule 2 order. */
const MANAGER_VIEWS = [
    'Assigned to me',
    'Active submissions',
    'Needs editor',
    'All in submission stage',
    'Needs reviews',
    'Awaiting reviews',
    'Reviews submitted',
    'Reviews overdue',
    'Author revisions submitted',
    'All in review stage',
    'All in copyediting stage',
    'All in production stage',
    'Scheduled for publication',
    'Published',
    'Declined',
];

/** A Series Editor's roster: the manager's minus "Needs editor"/"Declined". */
const SUB_EDITOR_VIEWS = MANAGER_VIEWS.filter(
    (name) => name !== 'Needs editor' && name !== 'Declined'
);

/** The six column headings of the editorial table (Rule 5). */
const COLUMNS = ['ID', 'Submissions', 'Stage', 'Days', 'Editorial Activity', 'Actions'];

/** Apply the Days filter at 30 through the panel (fresh rows drop out). */
async function applyDaysFilter(dash, days = 30) {
    await dash.openFilters();
    await dash.setDaysSinceLastActivity(days);
    await dash.applyFilters();
}

/**
 * Accept a review request as the signed-in reviewer and stop on step 2,
 * leaving the review under way and not submitted (the reviewer's own
 * wizard, U28); `completeReview` picks it up from there later.
 */
async function acceptReviewRequest(page, contextPath, submissionId) {
    await page.goto(`/index.php/${contextPath}/en/reviewer/submission/${submissionId}`);
    const acceptButton = page
        .getByRole('button', {name: /Accept Review, Continue to Step #2/})
        .filter({visible: true});
    await expect(acceptButton).toBeVisible({timeout: 30_000});
    const consent = page.locator('input[type="checkbox"][name="privacyConsent"]').filter({visible: true});
    if (await consent.count()) {
        await consent.check();
    }
    await acceptButton.click();
    await expect(
        page.getByRole('button', {name: 'Continue to Step #3'}).filter({visible: true})
    ).toBeVisible({timeout: 30_000});
}

/**
 * Submit a review the signed-in reviewer accepted on screen earlier: a
 * fresh load of the reviewer's wizard then lands on step 2 ("Guidelines",
 * "Continue to Step #3"), a landing U27's `completeReview` does not handle
 * (it expects the invited request or a seeded accept on step 1). Step 3's
 * "For author and editor" comment is filled and the review submitted and
 * confirmed, as `completeReview` does.
 */
async function submitAcceptedReview(page, contextPath, submissionId, comment) {
    await page.goto(`/index.php/${contextPath}/en/reviewer/submission/${submissionId}`);
    const toStep3 = page.getByRole('button', {name: 'Continue to Step #3'}).filter({visible: true});
    await expect(toStep3).toBeVisible({timeout: 30_000});
    await toStep3.click();
    const commentsFrame = page.locator('iframe[id^="comments-"]').first();
    const commentsBody = commentsFrame.contentFrame().locator('body');
    await expect(commentsBody).toBeVisible({timeout: 30_000});
    // Type only once the editor is `initialized`: earlier text is wiped by
    // its late content style sheets (shared/playwright/support/richtext.js).
    await waitForEditorReady(page, await editorIdOf(commentsFrame));
    // Click in and blur after so TinyMCE syncs its backing textarea.
    await commentsBody.click();
    await commentsBody.fill(comment);
    await expect(commentsBody).toContainText(comment);
    await page.getByRole('heading', {name: /^Review:/}).first().click();
    await page.getByRole('button', {name: 'Submit Review'}).click();
    await expect(page.getByText('Are you sure you want to submit this review?')).toBeVisible({
        timeout: 30_000,
    });
    await page.getByRole('button', {name: 'OK'}).click();
    await expect(page.getByText('Review Submitted')).toBeVisible({timeout: 30_000});
}

/**
 * Close the "Review Details: {title}" window through its footer "Cancel"
 * (the same window the workflow's Reviewers panel opens, U27).
 */
async function closeReviewDetails(details) {
    await details.getByRole('button', {name: 'Cancel', exact: true}).click();
    await expect(details).toBeHidden({timeout: 30_000});
}

/**
 * The page's polite live region while it holds `text` (Rule 5's "Loaded",
 * fn-f). The page carries two `#announcer` regions, one of them always
 * empty, so the match is by politeness and content (local helper; proposed
 * shared name: `EditorialDashboardPage.liveRegion(text)`).
 */
function liveRegionSaying(page, text) {
    return page
        .locator('[aria-live="polite"]')
        .filter({hasText: new RegExp(`^\\s*${text}\\s*$`)});
}

/**
 * The list's heading read while the Filters panel is open: the panel
 * hides the page behind it from the accessibility tree, so the role-based
 * `heading()` finds only the panel's own; this reads the content area's
 * `h1` by element (proposed shared name:
 * `EditorialDashboardPage.headingBehindPanel()`).
 */
function headingBehindPanel(dash) {
    return dash.contentArea().locator('h1').first();
}

/** The open Filters panel's own "Clear Filters" (Rule 8b; the chips row
 * carries a namesake, `dash.clearFiltersButton()`; proposed shared name:
 * `EditorialDashboardPage.panelClearFiltersButton()`). */
function panelClearFilters(dash) {
    return dash.filtersModal().getByRole('button', {name: 'Clear Filters', exact: true});
}

/** Every reviewer indicator of a row, whatever its status (the popover
 * buttons of the activity cell; proposed shared name:
 * `EditorialDashboardPage.allActivityIndicators(row)`). */
function allIndicators(row) {
    return row.locator('button[id^="headlessui-popover-button"]');
}

/** The legacy "Edit Review" window (form#editReviewForm) a popover's "Edit
 * Due Date" opens, the window the workflow's Reviewers panel opens for
 * editing the assignment (proposed shared name:
 * `EditorialDashboardPage.editReviewWindow()`). */
function editReviewWindow(page) {
    return page.getByRole('dialog').filter({has: page.locator('form#editReviewForm')});
}

/**
 * Calendar-pick a date into one of the "Edit Review" window's date boxes
 * and check the hidden value the form posts. The day is found by CSS, not
 * by role: from the second such window on one page the shared jQuery
 * calendar carries `aria-hidden="true"` (the side modal hides what lies
 * outside it), so `pickDate()`'s role lookup finds no day link there
 * (proposed: `ReviewerAssignmentPages.pickDate` gains this fallback).
 */
async function pickCalendarDate(page, scope, fieldName, date) {
    await scope.locator(`input[name="${fieldName}-removed"]`).first().click();
    const dp = page.locator('#ui-datepicker-div');
    await expect(dp).toBeVisible({timeout: 10_000});
    await dp.locator('select.ui-datepicker-year').selectOption(String(date.getFullYear()));
    await dp.locator('select.ui-datepicker-month').selectOption(String(date.getMonth()));
    await dp
        .locator(`td:not(.ui-datepicker-other-month) a[data-date="${date.getDate()}"]`)
        .click({timeout: 20_000});
    await expect(
        scope.locator(`input[type="hidden"][name="${fieldName}"]`).first()
    ).toHaveValue(isoDate(date));
}

/**
 * Press "Edit Due Date" in the row's open popover, move the named due
 * dates (`responseDueDate`, `reviewDueDate`) by a calendar pick and save;
 * resolves once the window has closed and the list has refetched (Rule 10:
 * "the list refreshes afterwards").
 */
async function editDueDates(dash, row, dates) {
    const page = dash.page;
    await dash.activityPopover(row).getByRole('button', {name: 'Edit Due Date', exact: true}).click();
    const window = editReviewWindow(page);
    await expect(window.locator('form#editReviewForm')).toBeVisible({timeout: 30_000});
    await waitForLegacyFormSettled(page, window);
    for (const [field, date] of dates) {
        await pickCalendarDate(page, window, field, date);
    }
    const reloaded = dash.listReload();
    await saveEditReview(window);
    await reloaded;
    await expect(window).toHaveCount(0, {timeout: 30_000});
    await dash.closeActivityPopover(row);
}

/** The "My Submissions as Author" group's view entry in the sidebar, scoped
 * by its dashboard/mySubmissions href (the editorial group carries
 * namesakes; proposed shared name: `MySubmissionsPage.groupViewLink(name)`). */
function authorViewLink(page, name) {
    return page
        .locator('#app-nav a[href*="dashboard/mySubmissions"]')
        .filter({has: page.getByText(name, {exact: true})});
}

/** `YYYY-MM-DD`, `days` days before today (the seed's `dateSubmitted`). */
function daysAgo(days) {
    const d = new Date(Date.now() - days * 86_400_000);
    return d.toISOString().slice(0, 10);
}

test.describe('Submissions dashboard — editorial (U23)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: land and walk the views', {tag: '@smoke'}, async ({page, ompApi}, testInfo) => {
        const tag = makeTag('s1', testInfo);
        const mg = `${tag}mg`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // One submitted monograph nobody is assigned to (it populates the
        // active/needs-editor/submission-stage views), one in copyediting,
        // one in production and one published (fn-s1).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `walk${tag}`,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `copy${tag}`,
            decisions: ['skipExternalReview'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `prod${tag}`,
            decisions: ['skipExternalReview', 'sendToProduction'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `pub${tag}`, published: true,
        });

        // Landing: sign in on the press's login page: the Press Manager
        // lands on the editorial dashboard, "Assigned to me" view, under
        // the sidebar's "Editor Dashboard" group with the "Search
        // submissions" box at its top (Rule 1).
        await page.goto(`/index.php/${tag}/login`);
        const login = new LoginPage(page);
        await login.signIn(mg, getPassword(mg));
        await page.waitForURL((url) => url.pathname.includes('/dashboard/editorial'), {
            waitUntil: 'commit',
        });
        const dash = new EditorialDashboardPage(page, tag);
        await dash.expectViewHeading('Assigned to me', 0);
        await expect(dash.menuGroupLink()).toBeVisible();
        await expect(dash.globalSearchBox()).toBeVisible();

        // "Loaded": once the list has loaded, the page's polite live region
        // tells a screen reader "Loaded" (Rule 5, fn-f); the word shows
        // nowhere on the page: the region is the one node holding it, and
        // it is clipped to nothing (the visible heading above is the
        // positive control for what the page does show).
        const loaded = liveRegionSaying(page, 'Loaded');
        await expect(loaded).toHaveCount(1, {timeout: 30_000});
        await expect(page.getByText('Loaded', {exact: true})).toHaveCount(1);
        await expect(loaded).toHaveCSS('position', 'absolute');
        await expect(loaded).toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');
        await expect(loaded).toHaveCSS('width', '1px');
        await expect(dash.heading()).not.toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');

        // The "Reviews overdue" badge is colored (the attention variant,
        // fn-d) while it reads 0; the other badges are plain — a zero one
        // and a non-zero one read the same way as the controls (Rule 1).
        await dash.expectViewCount('Reviews overdue', 0);
        await expect(dash.viewBadge('Reviews overdue')).toHaveClass(ATTENTION);
        await dash.expectViewCount('Needs reviews', 0);
        await expect(dash.viewBadge('Needs reviews')).not.toHaveClass(ATTENTION);
        await dash.expectViewCount('Active submissions', 3);
        await expect(dash.viewBadge('Active submissions')).not.toHaveClass(ATTENTION);

        // The table: the heading names the view with its count ("Published
        // (1)") over the six columns; a Stage cell names the stage in plain
        // text with a colored dot beside it (Rule 5).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        for (const column of COLUMNS) {
            await expect(dash.columnHeader(column)).toBeVisible();
        }
        await expect(page.getByRole('columnheader')).toHaveCount(COLUMNS.length);
        await expect(dash.columnHeader('Status')).toHaveCount(0); // positive control for the name match
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        const active = dash.row(`walk${tag}`);
        await expect(dash.stageCell(active)).toHaveText(/^\s*Submission\s*$/);
        await expect(dash.stageDot(active)).toBeVisible();

        // The views: each entry opens the list under its own heading with
        // its count; badges carry the same numbers (Rules 1–2). "Needs
        // editor" is pinned to its own badge: which of the seeded rows count
        // as editor-less is the seed's, not the scenario's, claim.
        const expectedCounts = new Map([
            ['Active submissions', 3],
            ['Needs editor', null],
            ['All in submission stage', 1],
            ['All in copyediting stage', 1],
            ['All in production stage', 1],
            ['Published', 1],
        ]);
        for (const name of MANAGER_VIEWS) {
            const pinned = expectedCounts.has(name) ? expectedCounts.get(name) : 0;
            const count = pinned === null ? await dash.readViewCount(name) : pinned;
            await dash.expectViewCount(name, count);
            await dash.openView(name);
            await dash.expectViewHeading(name, count);
            if (name === 'Published') {
                await expect(dash.row(`pub${tag}`)).toBeVisible();
                await expect(dash.row(`walk${tag}`)).toHaveCount(0);
            }
            if (name === 'Active submissions') {
                for (const title of [`walk${tag}`, `copy${tag}`, `prod${tag}`]) {
                    await expect(dash.row(title)).toBeVisible();
                }
                await expect(dash.row(`pub${tag}`)).toHaveCount(0);
            }
        }

        // Control: a view whose badge reads 0 shows a single "No Items" row
        // (Rule 5) — "Declined" is the last one walked and holds nothing.
        await expect(page.getByText('No Items')).toBeVisible();
        await expect(dash.row(`walk${tag}`)).toHaveCount(0);
        await expect(dash.dataRows()).toHaveCount(1);

        // The stage views: the copyediting monograph under "All in
        // copyediting stage", its activity cell reading "Copyedited Files
        // Uploaded: {count}" (a seeded monograph carries no files, so the
        // label is matched and the number read — fn-s1); the production one
        // under "All in production stage" with an empty activity cell
        // (Rules 9g, 9i).
        await dash.openView('All in copyediting stage');
        await dash.expectViewHeading('All in copyediting stage', 1);
        const copyRow = dash.row(`copy${tag}`);
        await expect(copyRow).toBeVisible();
        await expect(dash.stageCell(copyRow)).toHaveText(/^\s*Copyediting\s*$/);
        await expect(dash.activityCell(copyRow)).toHaveText(/^\s*Copyedited Files Uploaded: \d+\s*$/);
        await expect(dash.row(`prod${tag}`)).toHaveCount(0);
        await dash.openView('All in production stage');
        await dash.expectViewHeading('All in production stage', 1);
        const prodRow = dash.row(`prod${tag}`);
        await expect(prodRow).toBeVisible();
        await expect(dash.stageCell(prodRow)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.activityCell(prodRow)).toHaveText(/^\s*$/);
        await expect(dash.row(`copy${tag}`)).toHaveCount(0);
    });

    test('S2: assigned-only scope', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                // The Series Editor holds Author and Reviewer too (fn-s2),
                // with no series assignment, so a submit auto-assigns nobody.
                user(se, 'Sana', 'Series', ['sectionEditor', 'author', 'externalReviewer']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // One monograph with the Series Editor assigned, one untouched, one
        // they submitted themselves, one they are on as a reviewer only.
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `asg${tag}`,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `una${tag}`,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: se, title: `aut${tag}`,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rev${tag}`,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [{username: se, status: 'invited'}]}],
        });

        // Every view: the Series Editor's views hold only the assigned
        // monograph (Rules 2–3): badge counts across the whole roster…
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        for (const name of SUB_EDITOR_VIEWS) {
            const count = ['Assigned to me', 'Active submissions', 'All in submission stage']
                .includes(name) ? 1 : 0;
            await seDash.expectViewCount(name, count);
        }
        // …no "Needs editor" (or "Declined") entry at all, while the
        // neighboring entries render (Actors table / Rule 2).
        await expect(seDash.viewLink('Needs editor')).toHaveCount(0);
        await expect(seDash.viewLink('Declined')).toHaveCount(0);
        await expect(seDash.viewLink('Active submissions')).toBeVisible();

        // …and walked, each view lists the assigned one at most; the other
        // three appear in none (the heading count bounds each absence).
        for (const name of SUB_EDITOR_VIEWS) {
            await seDash.openView(name);
            const count = ['Assigned to me', 'Active submissions', 'All in submission stage']
                .includes(name) ? 1 : 0;
            await seDash.expectViewHeading(name, count);
            if (count) {
                await expect(seDash.row(`asg${tag}`)).toBeVisible();
            }
            for (const other of ['una', 'aut', 'rev']) {
                await expect(seDash.row(`${other}${tag}`)).toHaveCount(0);
            }
        }

        // Global search: the unassigned one is out of reach (Rule 7), with
        // the assigned title as the positive control taken the same way.
        await seDash.globalSearch(`una${tag}`);
        await seDash.expectViewHeading('Search Results', 0);
        await seDash.globalSearch(`asg${tag}`);
        await seDash.expectViewHeading('Search Results', 1);
        await expect(seDash.row(`asg${tag}`)).toBeVisible();

        // The submission they authored: not in the global search either,
        // while their "My Submissions as Author" group lists it.
        await seDash.globalSearch(`aut${tag}`);
        await seDash.expectViewHeading('Search Results', 0);
        const mySub = new MySubmissionsPage(sePage, tag);
        await expect(mySub.menuGroupLink()).toBeVisible();
        await mySub.goto();
        await expect(mySub.row(`aut${tag}`)).toBeVisible();
        await expect(mySub.row(`una${tag}`)).toHaveCount(0);

        // The submission they review: the same.
        await seDash.goto();
        await seDash.globalSearch(`rev${tag}`);
        await seDash.expectViewHeading('Search Results', 0);

        // Control: the Press Manager's "Active submissions" lists all four,
        // and their own "Assigned to me" stays empty (Rules 2–3).
        const mgPage = await (await asUser(mg)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewHeading('Assigned to me', 0);
        await mgDash.expectViewCount('Active submissions', 4);
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 4);
        for (const title of ['asg', 'una', 'aut', 'rev']) {
            await expect(mgDash.row(`${title}${tag}`)).toBeVisible();
        }
    });

    test('S3: search within a view', async ({asUser, ompApi, pkpMail}, testInfo) => {
        const tag = makeTag('s3', testInfo);
        const mg = `${tag}mg`;
        const au = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(au, 'Ada', 'Author', ['author']),
            ],
        });
        for (const title of [`finda${tag}`, `findb${tag}`, `findc${tag}`]) {
            await ompApi.createSubmission({
                tag, context: tag, submitter: au, title,
            });
        }
        await ompApi.createSubmission({
            tag, context: tag, submitter: au, title: `pub${tag}`, published: true,
        });

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);

        // The search box, labelled "Search submissions, ID, authors,
        // keywords, etc." in full (read while empty: a typed phrase adds
        // its clear control to the name), narrows the current view; the
        // heading keeps the view's name and the count follows; the phrase
        // shows as a chip (Rule 6).
        await expect(
            page.getByRole('searchbox', {name: IN_PAGE_SEARCH_LABEL, exact: true})
        ).toBeVisible();
        await expect(dash.searchBox()).toHaveCount(1);
        await dash.searchFor(`finda${tag}`);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`finda${tag}`)).toBeVisible();
        await expect(dash.row(`findb${tag}`)).toHaveCount(0);
        await expect(dash.searchChip(`finda${tag}`)).toBeVisible();
        await expect(dash.searchChipClearButton()).toBeVisible();

        // The chip's X restores the full view.
        await dash.searchChipClearButton().click();
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.row(`findb${tag}`)).toBeVisible();
        await expect(dash.searchChip()).toHaveCount(0);

        // A filter on top of the search: the filter's chip joins the search
        // chip, "Clear Filters" appears beside them, and the list holds only
        // the rows matching both — none, since today's rows are not idle
        // (Rules 6, 8; fn-s3).
        await dash.searchFor(`finda${tag}`);
        await dash.expectViewHeading('Active submissions', 1);
        await applyDaysFilter(dash);
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.row(`finda${tag}`)).toHaveCount(0);
        await expect(dash.searchChip(`finda${tag}`)).toBeVisible();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();

        // Switching views clears the phrase and the filter: open
        // "Published": both chips are gone and the search box is empty;
        // back on "Active submissions", the full view shows (Rules 6, 8).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`pub${tag}`)).toBeVisible();
        await expect(dash.searchChip()).toHaveCount(0);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);
        await expect(dash.searchBox()).toHaveValue('');
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.row(`finda${tag}`)).toBeVisible();
        await expect(dash.row(`findb${tag}`)).toBeVisible();
        await expect(dash.row(`findc${tag}`)).toBeVisible();

        // "Clear Filters" beside the chips: with the search and the Days
        // filter at 30 committed again (an empty list), it drops the
        // filter's chip and keeps "Search: …" with its narrowing (Rule 8b,
        // fn-s3); the search chip's X then brings the full view back.
        await dash.searchFor(`finda${tag}`);
        await dash.expectViewHeading('Active submissions', 1);
        await applyDaysFilter(dash);
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await dash.clearFiltersButton().click();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);
        await expect(dash.searchChip(`finda${tag}`)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`finda${tag}`)).toBeVisible();
        await expect(dash.row(`findb${tag}`)).toHaveCount(0);
        await dash.searchChipClearButton().click();
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.searchChip()).toHaveCount(0);

        // A phrase typed without Enter: the list stays whole, no chip and
        // no phrase in the address (Rule 6); on "Published" the box still
        // holds it, over the view's full list with no chip (fn-g); the box
        // is emptied again so the control starts clean.
        await dash.searchBox().click();
        await dash.searchBox().pressSequentially(`finda${tag}`, {delay: 25});
        await expect(dash.searchBox()).toHaveValue(`finda${tag}`);
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.row(`findb${tag}`)).toBeVisible();
        await expect(dash.searchChip()).toHaveCount(0);
        await expect(page).not.toHaveURL(/searchPhrase=/);
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`pub${tag}`)).toBeVisible();
        await expect(dash.searchBox()).toHaveValue(`finda${tag}`);
        await expect(dash.searchChip()).toHaveCount(0);
        await expect(page).not.toHaveURL(/searchPhrase=/);
        await dash.searchBox().fill('');
        await expect(dash.searchBox()).toHaveValue('');
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);

        // Control: the in-page box narrows the current view and never
        // reaches beyond it: the published monograph is not found here.
        await dash.searchFor(`pub${tag}`);
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.row(`pub${tag}`)).toHaveCount(0);
        await expect(dash.dataRows()).toHaveCount(1);
        await expect(page.getByText('No Items')).toBeVisible();

        // Mailbox: none of the above sent an email (Side effects) — the
        // list read above is the settled point; the throwaway addresses
        // scope the read (PRINCIPLES A8).
        expect(await pkpMail.count({to: `${mg}@mail.test`})).toBe(0);
        expect(await pkpMail.count({to: `${au}@mail.test`})).toBe(0);
    });

    test('S4: global search', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s4', testInfo);
        const mg = `${tag}mg`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // The scratch press isolates the list, so the titles are the
        // spec's own: no title or abstract holds a digit but the number
        // leg's (fn-s4; the seed tag carries digits, so it stays out of
        // them). One declined monograph, then "Lake survey" (its ID is {n}),
        // the two titles holding {n}, and "Other study", which {n} drops.
        const ABSTRACT = 'A plain abstract without numbers.';
        const seed = (title, extra = {}) =>
            ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title, abstract: ABSTRACT, ...extra,
            });
        await seed('Declined study', {decisions: ['initialDecline']});
        const lake = await seed('Lake survey');
        const n = String(lake.submissionId);
        const report = `Report number ${n} on lakes`;
        const code = `Code ${n}7 river notes`;
        await seed(report);
        await seed(code);
        await seed('Other study');

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();

        // Start from a non-default view (fn-s4): "Active submissions" —
        // where the declined monograph is not listed, and the in-page
        // search box renders (the positive control for its absence below).
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Declined study')).toHaveCount(0);
        await expect(dash.row('Lake survey')).toBeVisible();
        await expect(dash.searchBox()).toBeVisible();

        // The sidebar box finds the declined monograph on the "Search
        // Results" view, its Stage cell reading "Declined", the phrase as a
        // chip, and no in-page search box (Rule 7).
        await dash.globalSearch('Declined study');
        await dash.expectViewHeading('Search Results', 1);
        const declined = dash.row('Declined study');
        await expect(declined).toBeVisible();
        await expect(dash.stageCell(declined)).toHaveText(/Declined/);
        await expect(dash.searchChip('Declined study')).toBeVisible();
        await expect(dash.searchBox()).toHaveCount(0);

        // Filters on the results: the Days filter at 30 keeps only results
        // idle that long (none today), a filter chip joins the phrase chip,
        // and the view is still "Search Results".
        await applyDaysFilter(dash);
        await dash.expectViewHeading('Search Results', 0);
        await expect(dash.row('Declined study')).toHaveCount(0);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.searchChip('Declined study')).toBeVisible();

        // Clearing the phrase alone: the view stays "Search Results", the
        // filter chip still active.
        await dash.searchChipClearButton().click();
        await expect(dash.searchChip()).toHaveCount(0);
        await dash.expectViewHeading('Search Results');
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.searchBox()).toHaveCount(0);

        // Clearing the filter too: the page returns to "Active submissions",
        // the view the search started from, with its in-page box back.
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);
        await expect(dash.searchBox()).toBeVisible();

        // A number, in the in-page box: {n} lists "Lake survey" and the two
        // titles holding the digits, "Code {n}7 …" included, and "Other
        // study" is gone (Rule 6); the chip's X brings the full view back.
        await dash.searchFor(n);
        await dash.expectViewHeading('Active submissions', 3);
        for (const title of ['Lake survey', report, code]) {
            await expect(dash.row(title)).toBeVisible();
        }
        await expect(dash.row('Other study')).toHaveCount(0);
        await expect(dash.searchChip(n)).toBeVisible();
        await dash.searchChipClearButton().click();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();

        // …and in the sidebar's box: "Search Results (3)", the same three;
        // the phrase chip's X returns the page to "Active submissions" with
        // its in-page box empty (Rules 6–7).
        await dash.globalSearch(n);
        await dash.expectViewHeading('Search Results', 3);
        for (const title of ['Lake survey', report, code]) {
            await expect(dash.row(title)).toBeVisible();
        }
        await expect(dash.row('Other study')).toHaveCount(0);
        await expect(dash.row('Declined study')).toHaveCount(0);
        await dash.searchChipClearButton().click();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.searchChip()).toHaveCount(0);
        await expect(dash.searchBox()).toHaveValue('');

        // Control: only the sidebar's search reaches a declined monograph
        // from here.
        await dash.searchFor('Declined study');
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.row('Declined study')).toHaveCount(0);
        await expect(dash.emptyState()).toBeVisible();
    });

    test('S5: filter the list', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Series', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
            // The given's three sections, as a press's series: one plain,
            // "Archive" inactive and "Editorials" closed to authors
            // (scenarios.md `series[]`). The two "Section" bullets are
            // {OJS OPS}: a press's panel offers no series field (OMP1,
            // parked), so nothing here reads them on screen.
            series: [
                {path: 'main', title: 'Main'},
                {path: 'archive', title: 'Archive', isInactive: true},
                {path: 'editorials', title: 'Editorials', editorRestricted: true},
            ],
            // The given's two categories, each holding one monograph
            // (fn-s5).
            categories: [{path: 'catone', title: 'Cat One'}, {path: 'cattwo', title: 'Cat Two'}],
        });
        // The Series Editor assigned to one monograph, a second active one
        // nobody is assigned to (so the editor filter's narrowing is
        // observable; it sits in the inactive "Archive" series), and a
        // published one for the view switch (fn-s5).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `days${tag}`,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `other${tag}`, series: 'archive',
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `pub${tag}`, published: true,
        });
        // One fresh monograph in each category (fn-s5).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `cone${tag}`, categories: ['catone'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `ctwo${tag}`, categories: ['cattwo'],
        });
        const ALL = 4;

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ALL);

        // "Filters": a side panel titled "Filters" with "Days since last
        // activity", "Clear Filters" and "Apply Filters" (Rule 8). Set the slider to 30 and
        // apply: the panel closes, the fresh monographs (0 idle days) drop
        // out, the heading count follows, and the filter's chip shows with
        // "Clear Filters" beside it (fn-s5).
        let modal = await dash.openFilters();
        await expect(modal.getByRole('heading', {name: 'Filters'}).first()).toBeVisible();
        await expect(modal.getByText(DAYS_FILTER)).toBeVisible();
        await expect(modal.getByRole('button', {name: 'Clear Filters', exact: true})).toBeVisible();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.row(`days${tag}`)).toHaveCount(0);
        await expect(page.getByText('No Items')).toBeVisible();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();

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
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.row(`days${tag}`)).toBeVisible();
        await expect(dash.row(`other${tag}`)).toBeVisible();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);

        // "Categories": pick "Cat One" and apply: the list narrows to the
        // monograph in that category, under its chip (Fields table, Rule
        // 8a; the chip reads "Categories: Cat One", fn-s5).
        const pickCategory = (name) => dash.pickFilterSuggestion('Categories', 'Cat', name);
        await dash.openFilters();
        await pickCategory('Cat One');
        await dash.applyFilters();
        await expect(dash.filterChip('Categories: Cat One')).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`cone${tag}`)).toBeVisible();
        await expect(dash.row(`ctwo${tag}`)).toHaveCount(0);
        await expect(dash.row(`days${tag}`)).toHaveCount(0);

        // Two values in one field: pick "Cat Two" as well and apply: the
        // monographs of both categories, under two chips, one per
        // category; the X on "Cat One" leaves the "Cat Two" chip alone and
        // the list narrows to its monograph; "Clear Filters" (Rule 8a).
        await dash.openFilters();
        await expect(dash.filterChoice('Cat One')).toBeVisible();
        await pickCategory('Cat Two');
        await dash.applyFilters();
        await expect(dash.filterChip('Categories: Cat One')).toBeVisible();
        await expect(dash.filterChip('Categories: Cat Two')).toBeVisible();
        await expect(dash.filterChipButton('Categories:')).toHaveCount(2);
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.row(`cone${tag}`)).toBeVisible();
        await expect(dash.row(`ctwo${tag}`)).toBeVisible();
        await expect(dash.row(`days${tag}`)).toHaveCount(0);
        await dash.filterChipButton('Categories: Cat One').click();
        await expect(dash.filterChip('Categories: Cat One')).toHaveCount(0);
        await expect(dash.filterChip('Categories: Cat Two')).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`ctwo${tag}`)).toBeVisible();
        await expect(dash.row(`cone${tag}`)).toHaveCount(0);
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.filterChip('Categories:')).toHaveCount(0);
        await expect(dash.row(`cone${tag}`)).toBeVisible();

        // "Assigned To Editor": the manager's panel lists the field; its
        // suggest list offers nothing until a name is typed (Fields table);
        // type the Series Editor's name, pick them and apply: the list
        // narrows to the monograph they are assigned to, with a chip for
        // the filter above the table.
        modal = await dash.openFilters();
        const editorField = dash.filterSuggestField(EDITOR_FILTER);
        await expect(editorField).toBeVisible();
        await editorField.click();
        await expect(editorField).toBeFocused();
        await expect(dash.suggestOptions()).toHaveCount(0);
        await editorField.pressSequentially('Sana', {delay: 25});
        await expect(dash.suggestOptions().filter({hasText: 'Sana Series'})).toBeVisible();
        await expect(dash.suggestOptions()).toHaveCount(1);
        await dash.pickSuggestOption('Sana Series');
        await dash.applyFilters();
        const editorChip = `${EDITOR_FILTER}: Sana Series`;
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`days${tag}`)).toBeVisible();
        await expect(dash.row(`other${tag}`)).toHaveCount(0);

        // A chip's X: with that filter still active, add the Days filter at
        // 30 (the list empties), then press the Days chip's X: that chip
        // alone goes, the editor's chip stays, and the list shows the
        // Series Editor's monograph again.
        await applyDaysFilter(dash);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(page.getByText('No Items')).toBeVisible();
        await dash.filterChipButton(DAYS_FILTER).click();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`days${tag}`)).toBeVisible();
        await expect(dash.row(`other${tag}`)).toHaveCount(0);

        // Switching views: with the editor's chip still active, open
        // "Published": the chip is gone and the view shows its full list.
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(`pub${tag}`)).toBeVisible();
        await expect(dash.filterChip(editorChip)).toHaveCount(0);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);

        // The panel's own "Clear Filters", "Close" and unapplied changes
        // (Rules 8a–8c, fn-s5): back on "Active submissions", the editor
        // filter applied again shows chosen when "Filters" reopens.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ALL);
        await dash.openFilters();
        await dash.filterSuggestField(EDITOR_FILTER).click();
        await dash.filterSuggestField(EDITOR_FILTER).pressSequentially('Sana', {delay: 25});
        await dash.pickSuggestOption('Sana Series');
        await dash.applyFilters();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await dash.openFilters();
        await expect(dash.filterChoice('Sana Series')).toBeVisible();
        // The panel's "Clear Filters" empties the field only: the panel
        // stays open, and the list behind it keeps its chip and its count.
        await panelClearFilters(dash).click();
        await expect(dash.filterChoice('Sana Series')).toHaveCount(0);
        await expect(dash.filterSuggestField(EDITOR_FILTER)).toBeVisible();
        await expect(panelClearFilters(dash)).toBeVisible();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await expect(headingBehindPanel(dash)).toHaveText(/^\s*Active submissions \(1\)\s*$/);
        // "Close" keeps the applied filter: the chip and the count stay,
        // and "Filters" reopens with the Series Editor chosen.
        await dash.closeFilters();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`days${tag}`)).toBeVisible();
        await dash.openFilters();
        await expect(dash.filterChoice('Sana Series')).toBeVisible();
        // Unapplied changes: the slider set to 30, then "Close": nothing
        // asks (no browser dialog), the list stays as it was with the
        // editor's chip alone, and the panel reopens with the slider not
        // at 30.
        const dialogs = [];
        page.on('dialog', (d) => {
            dialogs.push(d.message());
            d.dismiss().catch(() => {});
        });
        await dash.setDaysSinceLastActivity(30);
        await dash.closeFilters();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toHaveCount(0);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`days${tag}`)).toBeVisible();
        await expect(page).not.toHaveURL(/daysInactive=/);
        await dash.openFilters();
        await expect(dash.filterChoice('Sana Series')).toBeVisible();
        await expect(dash.filtersModal().getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
        expect(dialogs).toEqual([]);
        // The panel's "Clear Filters", then "Apply Filters": the chip goes
        // and the full view is back.
        await panelClearFilters(dash).click();
        await expect(dash.filterChoice('Sana Series')).toHaveCount(0);
        await dash.applyFilters();
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.filterChip(editorChip)).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);
        await expect(dash.row(`other${tag}`)).toBeVisible();

        // Control: a Series Editor's panel has no "Assigned To Editor"
        // field, with the neighboring field as the positive control
        // (Rule 8).
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        const seModal = await seDash.openFilters();
        await expect(seModal.getByText(DAYS_FILTER)).toBeVisible();
        await expect(seModal.getByText(EDITOR_FILTER)).toHaveCount(0);
        await expect(seDash.filterSuggestField(EDITOR_FILTER)).toHaveCount(0);
    });

    test('S6: open a monograph in place', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        const {submissionId} = await ompApi.createSubmission({
            tag, context: PK, submitter: 'author.alex', title: `open${tag}`,
            series: 'monographs',
        });

        const page = await (await asUser('editor.diana')).newPage();
        const dash = new EditorialDashboardPage(page, PK);
        await dash.goto();
        const row = await dash.findRowByTag(tag);
        const urlBefore = page.url();

        // "View" opens the workflow as a panel over the list; the address
        // records which submission is open (Rule 11).
        await dash.viewButton(row).click();
        await dash.expectWorkflowOpen();
        expect(page.url()).toContain(`workflowSubmissionId=${submissionId}`);
        const urlOpen = page.url();

        // Reload: the recorded address reopens the panel on the same
        // monograph, its number in the panel's header (Rule 11).
        const workflow = new WorkflowPage(page, PK);
        await workflow.expectOpen(submissionId);
        await page.goto(urlOpen);
        await dash.expectWorkflowOpen();
        await workflow.expectOpen(submissionId);
        expect(page.url()).toContain(`workflowSubmissionId=${submissionId}`);

        // Close: the list is back as it was left, reloaded (its submissions
        // fetch answers as the panel closes), at the address it had before
        // "View".
        const reloaded = dash.listReload();
        await dash.closeWorkflow();
        expect((await reloaded).ok()).toBe(true);
        await expect(dash.row(tag)).toBeVisible();
        expect(page.url()).toBe(urlBefore);

        // Control: reloading the address after closing brings the bare
        // list, no panel.
        await page.goto(page.url());
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
        await expect(dash.row(tag)).toBeVisible();
        await expect(page.getByRole('heading', {name: /^Workflow:/})).toHaveCount(0);
        expect(page.url()).not.toContain('workflowSubmissionId');
    });

    test('S7: sort and page', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s7', testInfo);
        const mg = `${tag}mg`;
        const ROWS = 31; // one page of 30 plus one, for the paging leg (fn-s7)
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // Each monograph gets a submission day of its own (`dateSubmitted`),
        // so the view's default order (newest submission first) has no ties
        // and the third click's "default order" is one known list; the last
        // activity stays today, so every row reads 0 days (fn-s7). "ida" is
        // seeded first and "idc" last, so their IDs are the two ends; by
        // submission day "idb" leads, then "ida", the fillers, and "idc",
        // the oldest, alone on page 2 — an order neither ID sort gives. The
        // fillers are seeded in small concurrent batches (the worker's
        // server takes them one at a time either way; the batch only keeps
        // it from idling between seeds).
        const seed = (title, days) =>
            ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title, dateSubmitted: daysAgo(days),
            });
        const first = await seed(`ida${tag}`, 3);
        await seed(`idb${tag}`, 2);
        const fillers = Array.from({length: ROWS - 3}, (unused, i) => `fill${i}${tag}`);
        const BATCH = 4;
        for (let i = 0; i < fillers.length; i += BATCH) {
            await Promise.all(
                fillers.slice(i, i + BATCH).map((title, j) => seed(title, 4 + i + j))
            );
        }
        const last = await seed(`idc${tag}`, 4 + fillers.length);
        expect(last.submissionId).toBeGreaterThan(first.submissionId);
        const titles = [`ida${tag}`, `idb${tag}`, `idc${tag}`, ...fillers];
        const defaultFirstPage = [`idb${tag}`, `ida${tag}`, ...fillers];

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ROWS);
        const firstDataRow = dash.firstDataRow();
        /** The page's rows as their seeded titles, top to bottom. */
        const order = () =>
            dash.dataRows().evaluateAll(
                (rows, all) => rows.map((r) => all.find((t) => r.innerText.includes(t)) || r.innerText),
                titles
            );
        /** Every row's "Days" cell (the third `td`: ID, Stage, Days, …). */
        const days = () =>
            dash.dataRows().evaluateAll((rows) => rows.map((r) => r.querySelectorAll('td')[2].innerText.trim()));
        const showing = page.getByText(/^\s*Showing \d+ to \d+ of \d+\s*$/);

        // The order on arrival, the default one the third click returns to.
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(order, {timeout: 30_000}).toEqual(defaultFirstPage);

        // "ID": the first click sorts descending — the highest ID rises to
        // the top and the address records the sort (Rules 4–5); the second
        // flips it to ascending, the address following.
        await dash.sortButton('ID').click();
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await expect(firstDataRow).toContainText(`idc${tag}`);
        await dash.sortButton('ID').click();
        await expect(page).toHaveURL(/sortDirection=ascending/);
        await expect(firstDataRow).toContainText(`ida${tag}`);

        // A third click on "ID": the sort is off, and the address no longer
        // records it but keeps the view (the guard of the retired A5,
        // fn-a5); reloaded, the rows stand in the order read on arrival.
        await dash.sortButton('ID').click();
        await expect(page).not.toHaveURL(/sortColumn=|sortDirection=/);
        await expect(page).toHaveURL(/[?&]currentViewId=active(&|$)/);
        await expect(firstDataRow).toContainText(`idb${tag}`);
        await page.goto(page.url());
        await dash.expectViewHeading('Active submissions', ROWS);
        await expect(page).not.toHaveURL(/sortColumn=|sortDirection=/);
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(order, {timeout: 30_000}).toEqual(defaultFirstPage);

        // "Days", clicked twice: the address follows each click as it did
        // for "ID", descending, then ascending; every row reads 0 days, so
        // the order is not judged (fn-s7).
        await dash.sortButton('Days').click();
        await expect(page).toHaveURL(/sortColumn=lastActivity/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await dash.expectViewHeading('Active submissions', ROWS);
        await dash.sortButton('Days').click();
        await expect(page).toHaveURL(/sortColumn=lastActivity/);
        await expect(page).toHaveURL(/sortDirection=ascending/);
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(days, {timeout: 30_000}).toEqual(Array(30).fill('0'));

        // Paging: pager controls sit under the list; page 2 reads "Showing
        // 31 to 31 of 31" with the one row left, and the address does not
        // record the page (Rules 4–5; the sort parameters above are the
        // positive control for what the address does record).
        await dash.sortButton('ID').click();
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await expect(firstDataRow).toContainText(`idc${tag}`);
        await expect(dash.pager()).toBeVisible();
        await expect(showing).toHaveText(/Showing 1 to 30 of 31/);
        const urlPage1 = page.url();
        await dash.pagerPageButton(2).click();
        await expect(dash.dataRows()).toHaveCount(1);
        await expect(showing).toHaveText(/Showing 31 to 31 of 31/);
        await expect(firstDataRow).toContainText(`ida${tag}`);
        await dash.expectViewHeading('Active submissions', ROWS);
        expect(page.url()).toBe(urlPage1);
        await expect(page).not.toHaveURL(/[?&](page|offset|currentPage)=/);
        await dash.pagerPageButton(1).click();
        await expect(dash.dataRows()).toHaveCount(30);
        await expect(showing).toHaveText(/Showing 1 to 30 of 31/);

        // Control: "ID" clicked until the rows stand by ID, highest first,
        // with the address recording the sort (above), and reloaded: the
        // whole first page comes back in the same order ("idc" first, "ida"
        // on page 2); no two monographs share a submission date (A16).
        const sorted = await order();
        expect(sorted[0]).toBe(`idc${tag}`);
        await page.goto(page.url());
        await dash.expectViewHeading('Active submissions', ROWS);
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(order, {timeout: 30_000}).toEqual(sorted);
    });

    test('S8: triage a new monograph', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s8', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Series', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `tri${tag}`,
        });

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();

        // "Needs editor": the fresh monograph lists there, "Needs editor
        // (1)", and under "All in submission stage" (Rule 2).
        await dash.expectViewCount('Needs editor', 1);
        await dash.expectViewCount('All in submission stage', 1);
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', 1);
        await expect(dash.row(`tri${tag}`)).toBeVisible();
        await dash.openView('Needs editor');
        await dash.expectViewHeading('Needs editor', 1);
        const row = dash.row(`tri${tag}`);
        await expect(row).toBeVisible();

        // "Assign Editor": on "Needs editor", the row's activity cell offers
        // the button (Rule 9d); press it: the "Assign Participant" window
        // opens; assign a Series Editor through it and confirm.
        await expect(dash.assignEditorButton(row)).toBeVisible();
        // A mark on the open document: a reload would drop it.
        await page.evaluate(() => { window.u23NoReload = true; });
        await dash.assignEditorButton(row).click();
        const dlg = topModal(page);
        await expect(dlg.getByText('Assign Participant').first()).toBeVisible({
            timeout: 20_000,
        });
        await expect(dlg.getByRole('heading', {name: 'Locate a User'})).toBeVisible();
        await dlg.getByRole('combobox').first().selectOption({label: 'Series editor'});
        await dlg.getByRole('textbox', {name: 'Search User By Name'}).fill('Series');
        await dlg.getByRole('button', {name: 'Search', exact: true}).click();
        await expect(dlg.getByText('Sana Series')).toBeVisible({timeout: 20_000});
        await dlg.getByRole('radio').first().check();
        await dlg.getByRole('button', {name: 'OK', exact: true}).click();

        // Back on the list: without a reload (no navigation is made), the
        // row has left "Needs editor", whose heading reads "Needs editor
        // (0)" and whose badge has moved with it (Rule 13).
        await expect(row).toHaveCount(0, {timeout: 30_000});
        await dash.expectViewHeading('Needs editor', 0);
        await dash.expectViewCount('Needs editor', 0);
        await expect(dash.emptyState()).toBeVisible();
        expect(await page.evaluate(() => window.u23NoReload === true)).toBe(true);

        // The assigned row: on "All in submission stage", the "Assign
        // Editor" button is gone and the activity cell is empty (Rules 9d,
        // 9i; the row's "View" is the positive control for the read).
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', 1);
        await expect(row).toBeVisible();
        await expect(dash.viewButton(row)).toBeVisible();
        await expect(dash.assignEditorButton(row)).toHaveCount(0);
        await expect(dash.activityCell(row)).toHaveText(/^\s*$/);

        // Control: the row still lists under "Active submissions" and "All
        // in submission stage".
        await dash.expectViewCount('Active submissions', 1);
        await dash.expectViewCount('All in submission stage', 1);
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', 1);
        await expect(dash.row(`tri${tag}`)).toBeVisible();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`tri${tag}`)).toBeVisible();
    });

    test('S9: review activity at a glance', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s9', testInfo);
        const mg = `${tag}mg`;
        const r1 = `${tag}ra`;
        const r2 = `${tag}rb`;
        const r3 = `${tag}rc`;
        const r4 = `${tag}rd`;
        const r5 = `${tag}re`;
        const r6 = `${tag}rf`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
                user(r1, 'Rita', 'Rana', ['externalReviewer']),
                user(r2, 'Rein', 'Remo', ['externalReviewer']),
                user(r3, 'Dana', 'Dekl', ['externalReviewer']),
                user(r4, 'Cora', 'Canc', ['externalReviewer']),
                user(r5, 'Olga', 'Ovreq', ['externalReviewer']),
                user(r6, 'Otto', 'Ovrev', ['externalReviewer']),
            ],
        });
        // Six monographs in external review round 1 (fn-s9): "Bare study"
        // with no reviewers yet…
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rva${tag}`,
            decisions: ['skipInternalReview'],
        });
        // …"Pending study", with two review requests out and a third
        // reviewer who declined…
        const withReviewers = await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rvb${tag}`,
            decisions: ['skipInternalReview'],
            reviewRounds: [{
                stage: 'external',
                reviewers: [
                    {username: r1, status: 'invited'},
                    {username: r2, status: 'invited'},
                    {username: r3, status: 'declined'},
                ],
            }],
        });
        // …"Revise study", with revisions requested this round, and
        // "Resubmit study", with revisions to be taken to a new round…
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rvc${tag}`,
            decisions: ['skipInternalReview', 'requestRevisions'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rvd${tag}`,
            decisions: ['skipInternalReview', 'resubmit'],
        });
        // …and "Accepted study", whose single reviewer has accepted (the
        // cancel leg's; a cancelled status has no key, so the editor
        // cancels on screen, fn-s9).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rve${tag}`,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [{username: r4, status: 'accepted'}]}],
        });
        // …and "Overdue study", with one request out, unanswered, and one
        // reviewer who has accepted; their dates are moved on screen below
        // (no seed key carries a due date, fn-s9).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `rvf${tag}`,
            decisions: ['skipInternalReview'],
            reviewRounds: [{
                stage: 'external',
                reviewers: [
                    {username: r5, status: 'invited'},
                    {username: r6, status: 'accepted'},
                ],
            }],
        });
        const IN_REVIEW = 6;

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('All in review stage');
        await dash.expectViewHeading('All in review stage', IN_REVIEW);
        /** Re-list the review view after the reviewer acted in their own
         * session: a fresh page load, because clicking the view already
         * open refetches nothing. */
        const relist = async () => {
            await dash.goto();
            await dash.openView('All in review stage');
            await dash.expectViewHeading('All in review stage', IN_REVIEW);
        };

        // No reviewers yet: the first row's cell offers "Assign Reviewers"
        // (read before it is pressed), which opens the Add Reviewer window,
        // read by its "Add Reviewer" heading; close it (Rule 9e).
        const bare = dash.row(`rva${tag}`);
        await expect(dash.assignReviewersButton(bare)).toBeVisible();
        await expect(allIndicators(bare)).toHaveCount(0);
        await dash.assignReviewersButton(bare).click();
        const addModal = topModal(page);
        await expect(
            addModal.getByRole('heading', {name: 'Add Reviewer'})
        ).toBeVisible({timeout: 20_000});
        await expect(
            addModal.getByRole('heading', {name: 'Locate a Reviewer'})
        ).toBeVisible({timeout: 20_000});
        await addModal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(
            page.getByRole('heading', {name: 'Locate a Reviewer'})
        ).toHaveCount(0, {timeout: 20_000});

        // The Stage cell: "Bare study"'s names its stage and round,
        // "External Review (Round 1)" (Rule 5).
        await expect(dash.stageCell(bare)).toHaveText(/^\s*External Review \(Round 1\)\s*$/);

        // Two requests out: the second row's cell shows two countdown
        // indicators and an icon for the declined reviewer, and the
        // submission lists under "Awaiting reviews" (Rules 2, 10);
        // "Reviews submitted" holds nothing yet.
        const busy = dash.row(`rvb${tag}`);
        const awaiting = dash.activityIndicator(busy, AWAITING);
        await expect(awaiting).toHaveCount(2);
        await expect(dash.activityIndicator(bare, AWAITING)).toHaveCount(0);
        const declined = dash.activityIndicator(busy, /Review Request declined on/);
        await expect(declined).toHaveCount(1);
        await expect(allIndicators(busy)).toHaveCount(3);
        // Two countdown rings with their days, one icon (Rule 10).
        for (const ring of [awaiting.first(), awaiting.last()]) {
            await expect(dash.indicatorRingDays(ring)).toHaveText(/^\s*-?\d+\s*$/);
            await expect(dash.indicatorIcon(ring)).toHaveCount(0);
        }
        await expect(dash.indicatorIcon(declined)).toHaveCount(1);
        await expect(dash.indicatorRingDays(declined)).toHaveCount(0);
        await dash.expectViewCount('Reviews submitted', 0);
        await dash.openView('Awaiting reviews');
        await expect(dash.row(`rvb${tag}`)).toBeVisible();
        await expect(dash.row(`rva${tag}`)).toHaveCount(0); // no reviewers, nothing awaited
        await dash.openView('All in review stage');
        await dash.expectViewHeading('All in review stage', IN_REVIEW);

        // A popover: it names the reviewer, the review type and the status,
        // with "Edit Due Date", "View details" and "Unassign" (Rule 10).
        await awaiting.first().click();
        const popover = dash.activityPopover(busy);
        await expect(popover).toContainText('Awaiting Response from the reviewer');
        await expect(popover.getByText(/Rana|Remo/).first()).toBeVisible();
        await expect(popover).toContainText('Anonymous Reviewer/Anonymous Author');
        await expect(popover.getByRole('button', {name: 'Edit Due Date', exact: true})).toBeVisible();
        await expect(popover.getByRole('button', {name: 'View details', exact: true})).toBeVisible();
        await expect(popover.getByRole('button', {name: 'Unassign', exact: true})).toBeVisible();
        await expect(popover.getByRole('button', {name: 'Cancel Reviewer', exact: true})).toHaveCount(0);
        await dash.closeActivityPopover(busy);

        // The declined reviewer's popover: "Review Request declined on
        // {date}", with "Resend Review Request", "View details" and "Cancel
        // Reviewer" (the declined row of the Rule 10 table).
        await declined.click();
        const declinedPopover = dash.activityPopover(busy);
        await expect(declinedPopover).toContainText(/Review Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(declinedPopover).toContainText('Dekl');
        await expect(declinedPopover.getByRole('button', {name: 'Resend Review Request', exact: true})).toBeVisible();
        await expect(declinedPopover.getByRole('button', {name: 'View details', exact: true})).toBeVisible();
        await expect(declinedPopover.getByRole('button', {name: 'Cancel Reviewer', exact: true})).toBeVisible();
        await expect(declinedPopover.getByRole('button', {name: 'Unassign', exact: true})).toHaveCount(0);
        await dash.closeActivityPopover(busy);

        // "View details": the window the workflow's Reviewers panel opens
        // for that reviewer appears; close it: the list reloads (Rule 10).
        await awaiting.first().click();
        await popover.getByRole('button', {name: 'View details', exact: true}).click();
        const details = reviewDetailsModal(page);
        await expect(details).toBeVisible({timeout: 20_000});
        await expect(details.getByText(/Rana|Remo/).first()).toBeVisible();
        let reloaded = dash.listReload();
        await closeReviewDetails(details);
        await reloaded;
        await dash.expectViewHeading('All in review stage', IN_REVIEW);
        await expect(dash.activityIndicator(dash.row(`rvb${tag}`), AWAITING)).toHaveCount(2);
        await dash.closeActivityPopover(dash.row(`rvb${tag}`));

        // Reviewer: one of the two accepts the request (the reviewer's own
        // wizard, U28).
        const reviewerPage = await (await asUser(r2)).newPage();
        await acceptReviewRequest(reviewerPage, tag, withReviewers.submissionId);

        // The accepted request: back on the list, that reviewer's indicator
        // is still a countdown ring; its popover reads "Ongoing review -
        // request accepted", with "Edit Due Date", "View details" and
        // "Cancel Reviewer" (positive control for the change: the awaiting
        // indicators are down to one).
        await relist();
        const busyAccepted = dash.row(`rvb${tag}`);
        const accepted = dash.activityIndicator(busyAccepted, /Ongoing review - request accepted/);
        await expect(accepted).toHaveCount(1);
        await expect(dash.activityIndicator(busyAccepted, AWAITING)).toHaveCount(1);
        await expect(dash.indicatorRingDays(accepted)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorIcon(accepted)).toHaveCount(0);
        await accepted.click();
        const acceptedPopover = dash.activityPopover(busyAccepted);
        await expect(acceptedPopover).toContainText('Ongoing review - request accepted');
        await expect(acceptedPopover).toContainText('Remo');
        await expect(acceptedPopover.getByRole('button', {name: 'Edit Due Date', exact: true})).toBeVisible();
        await expect(acceptedPopover.getByRole('button', {name: 'View details', exact: true})).toBeVisible();
        await expect(acceptedPopover.getByRole('button', {name: 'Cancel Reviewer', exact: true})).toBeVisible();
        await expect(acceptedPopover.getByRole('button', {name: 'Unassign', exact: true})).toHaveCount(0);
        await dash.closeActivityPopover(busyAccepted);

        // Reviewer: the same reviewer submits their review.
        await submitAcceptedReview(reviewerPage, tag, withReviewers.submissionId, `Review comment ${tag}`);

        // The completed review: that reviewer's indicator is now an icon
        // whose popover reads "Review completed on {date}" — on a press
        // without a recommendation (the popover's own completion sentence
        // is the positive control) — with "View unread recommendation".
        await relist();
        const busyAfter = dash.row(`rvb${tag}`);
        const done = dash.activityIndicator(busyAfter, /Review completed on/);
        await expect(done).toHaveCount(1);
        await expect(dash.indicatorIcon(done)).toHaveCount(1);
        await expect(dash.indicatorRingDays(done)).toHaveCount(0);
        await expect(dash.activityIndicator(busyAfter, /Ongoing review - request accepted/)).toHaveCount(0);
        await done.click();
        let completedPopover = dash.activityPopover(busyAfter);
        await expect(completedPopover).toContainText(/Review completed on \d{4}-\d{2}-\d{2}/);
        await expect(completedPopover).toContainText(/The review was completed on \d{4}-\d{2}-\d{2}/);
        await expect(completedPopover).toContainText('Remo');
        await expect(completedPopover).not.toContainText('with the following recommendation');
        await expect(completedPopover).not.toContainText('Accept Submission');
        const unread = completedPopover.getByRole('button', {name: 'View unread recommendation', exact: true});
        await expect(unread).toBeVisible();
        await expect(
            completedPopover.getByRole('button', {name: 'View recommendation', exact: true})
        ).toHaveCount(0);

        // Press it, read, and close the window that opens: reopened, the
        // popover offers "View recommendation". The window marks the review
        // read once it has loaded; closed before that mark lands, the list
        // keeps "View unread recommendation" (U27 ⚠ A32), so the reader
        // waits for it.
        const marked = page.waitForResponse(
            (r) => /\/reviewAssignments\/\d+\/consider$/.test(r.url()) && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await unread.click();
        await expect(details).toBeVisible({timeout: 20_000});
        expect((await marked).ok()).toBe(true);
        reloaded = dash.listReload();
        await closeReviewDetails(details);
        await reloaded;
        await expect(busyAfter).toBeVisible({timeout: 30_000});
        await dash.closeActivityPopover(busyAfter);
        await dash.activityIndicator(busyAfter, /Review completed on/).click();
        completedPopover = dash.activityPopover(busyAfter);
        await expect(
            completedPopover.getByRole('button', {name: 'View recommendation', exact: true})
        ).toBeVisible();
        await expect(
            completedPopover.getByRole('button', {name: 'View unread recommendation', exact: true})
        ).toHaveCount(0);
        await dash.closeActivityPopover(busyAfter);

        // Open "Reviews submitted": the monograph now lists there too (the
        // other rows, with no review in, are the control).
        await dash.expectViewCount('Reviews submitted', 1);
        await dash.openView('Reviews submitted');
        await dash.expectViewHeading('Reviews submitted', 1);
        await expect(dash.row(`rvb${tag}`)).toBeVisible();
        await expect(dash.row(`rva${tag}`)).toHaveCount(0);
        await dash.openView('All in review stage');
        await dash.expectViewHeading('All in review stage', IN_REVIEW);

        // Revisions asked: the third row's cell reads "Revisions requested
        // from author" and the fourth's "Revisions requested from the
        // author to be taken to a new review round" (Rule 9e).
        const revReqCell = dash.activityCell(dash.row(`rvc${tag}`));
        await expect(revReqCell).toContainText('Revisions requested from author');
        await expect(revReqCell).not.toContainText('new review round');
        await expect(dash.activityCell(dash.row(`rvd${tag}`))).toContainText(
            'Revisions requested from the author to be taken to a new review round'
        );

        // A cancelled reviewer: on "Accepted study", the reviewer's
        // countdown ring opens "Ongoing review - request accepted"; its
        // "Cancel Reviewer" opens the "Cancel Reviewer" window of the
        // workflow's Reviewers panel (U27), where the reviewer is cancelled;
        // back on the refetched list the indicator is an icon whose popover
        // reads "Review request cancelled by editor" with "Reinstate
        // Reviewer" as its only button, and that opens the Reviewers
        // panel's "Reinstate Reviewer" window, closed unsent (Rule 10).
        const acceptedRow = dash.row(`rve${tag}`);
        const ongoing = dash.activityIndicator(acceptedRow, /Ongoing review - request accepted/);
        await expect(ongoing).toHaveCount(1);
        await expect(dash.indicatorRingDays(ongoing)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorIcon(ongoing)).toHaveCount(0);
        await ongoing.click();
        const ongoingPopover = dash.activityPopover(acceptedRow);
        await expect(ongoingPopover).toContainText('Ongoing review - request accepted');
        await expect(ongoingPopover).toContainText('Canc');
        await ongoingPopover.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
        const cancelWindow = page.getByRole('dialog', {name: 'Cancel Reviewer'});
        await expect(cancelWindow).toBeVisible({timeout: 20_000});
        await expect(cancelWindow.getByText('Choose a predefined message to use')).toBeVisible();
        await expect(
            cancelWindow.frameLocator('iframe[id^="personalMessage"]').locator('body')
        ).toContainText(/\w/, {timeout: 20_000});
        reloaded = dash.listReload();
        await cancelWindow.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
        await expect(cancelWindow).toBeHidden({timeout: 30_000});
        await reloaded;
        await dash.closeActivityPopover(acceptedRow);
        const cancelled = dash.activityIndicator(acceptedRow, /Review request cancelled by editor/);
        await expect(cancelled).toHaveCount(1, {timeout: 30_000});
        await expect(ongoing).toHaveCount(0);
        await expect(dash.indicatorIcon(cancelled)).toHaveCount(1);
        await expect(dash.indicatorRingDays(cancelled)).toHaveCount(0);
        await cancelled.click();
        const cancelledPopover = dash.activityPopover(acceptedRow);
        await expect(cancelledPopover).toContainText('Review request cancelled by editor');
        await expect(cancelledPopover).toContainText('Canc');
        const reinstate = cancelledPopover.getByRole('button', {name: 'Reinstate Reviewer', exact: true});
        await expect(reinstate).toBeVisible();
        // Its only action: besides it the popover holds just the review
        // type, which every popover renders as a button of its own.
        await expect(cancelledPopover.getByRole('button')).toHaveText([
            'Anonymous Reviewer/Anonymous Author',
            'Reinstate Reviewer',
        ]);
        await reinstate.click();
        const reinstateWindow = page.getByRole('dialog', {name: 'Reinstate Reviewer'});
        await expect(reinstateWindow).toBeVisible({timeout: 20_000});
        await expect(
            reinstateWindow.getByRole('button', {name: 'Reinstate Reviewer', exact: true})
        ).toBeVisible();
        await reinstateWindow.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(reinstateWindow).toBeHidden({timeout: 30_000});
        await dash.closeActivityPopover(acceptedRow);
        await expect(cancelled).toHaveCount(1);

        // Due tomorrow: on "Overdue study", the unanswered request's ring
        // opens its popover; "Edit Due Date" opens the "Edit Review" window
        // of the workflow's Reviewers panel (U27); its "Response Due Date"
        // set to tomorrow and saved, the list refetches and the ring reads
        // 1 (Rule 10; the late hour and other browser time zones: A21).
        const overdueRow = dash.row(`rvf${tag}`);
        const request = dash.activityIndicator(overdueRow, AWAITING);
        await expect(request).toHaveCount(1);
        await expect(allIndicators(overdueRow)).toHaveCount(2);
        await request.click();
        await expect(dash.activityPopover(overdueRow)).toContainText('Ovreq');
        await editDueDates(dash, overdueRow, [['responseDueDate', daysFromNow(1)]]);
        await expect(request).toHaveCount(1);
        await expect(dash.indicatorRingDays(request)).toHaveText(/^\s*1\s*$/);
        await expect(dash.indicatorOverdueColor(request)).toHaveCount(0);

        // A request overdue: "Edit Due Date" again, "Response Due Date" set
        // to yesterday: the ring takes the overdue color, and its popover
        // reads "Review Request overdue by {days} days" with "Edit Due
        // Date", "View details" and "Unassign".
        await request.click();
        await editDueDates(dash, overdueRow, [['responseDueDate', daysFromNow(-1)]]);
        const lateRequest = dash.activityIndicator(overdueRow, /Review Request overdue by/);
        await expect(lateRequest).toHaveCount(1);
        await expect(request).toHaveCount(0);
        await expect(dash.indicatorRingDays(lateRequest)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorOverdueRing(lateRequest).first()).toBeAttached();
        await lateRequest.click();
        const latePopover = dash.activityPopover(overdueRow);
        await expect(latePopover).toContainText(/Review Request overdue by \d+ days/);
        await expect(latePopover).toContainText('Ovreq');
        await expect(latePopover.getByRole('button', {name: 'Edit Due Date', exact: true})).toBeVisible();
        await expect(latePopover.getByRole('button', {name: 'View details', exact: true})).toBeVisible();
        await expect(latePopover.getByRole('button', {name: 'Unassign', exact: true})).toBeVisible();
        await expect(latePopover.getByRole('button', {name: 'Cancel Reviewer', exact: true})).toHaveCount(0);
        await dash.closeActivityPopover(overdueRow);

        // A review overdue: the accepted reviewer's ring opens "Ongoing
        // review - request accepted" (its ring not yet in the overdue
        // color, the control for the color read); both dates set to
        // yesterday: the indicator takes the overdue color (a disc filled
        // with it, its days inside, where an overdue request's ring is
        // stroked with it), and its popover reads "Review overdue by
        // {days} days" with "Edit Due Date",
        // "View details" and "Cancel Reviewer".
        const underway = dash.activityIndicator(overdueRow, ONGOING);
        await expect(underway).toHaveCount(1);
        await expect(dash.indicatorOverdueColor(underway)).toHaveCount(0);
        await underway.click();
        await expect(dash.activityPopover(overdueRow)).toContainText('Ongoing review - request accepted');
        await expect(dash.activityPopover(overdueRow)).toContainText('Ovrev');
        await editDueDates(dash, overdueRow, [
            ['responseDueDate', daysFromNow(-1)],
            ['reviewDueDate', daysFromNow(-1)],
        ]);
        const lateReview = dash.activityIndicator(overdueRow, /Review overdue by/);
        await expect(lateReview).toHaveCount(1);
        await expect(underway).toHaveCount(0);
        await expect(dash.indicatorRingDays(lateReview)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorOverdueDisc(lateReview).first()).toBeAttached();
        await expect(dash.indicatorOverdueRing(lateReview)).toHaveCount(0);
        await lateReview.click();
        const lateReviewPopover = dash.activityPopover(overdueRow);
        await expect(lateReviewPopover).toContainText(/Review overdue by \d+ days/);
        await expect(lateReviewPopover).toContainText('Ovrev');
        await expect(lateReviewPopover.getByRole('button', {name: 'Edit Due Date', exact: true})).toBeVisible();
        await expect(lateReviewPopover.getByRole('button', {name: 'View details', exact: true})).toBeVisible();
        await expect(lateReviewPopover.getByRole('button', {name: 'Cancel Reviewer', exact: true})).toBeVisible();
        await expect(lateReviewPopover.getByRole('button', {name: 'Unassign', exact: true})).toHaveCount(0);
        await dash.closeActivityPopover(overdueRow);

        // "Reviews overdue": open it: "Overdue study" is listed (the
        // other rows, none overdue, are the control).
        await dash.expectViewCount('Reviews overdue', 1);
        await dash.openView('Reviews overdue');
        await dash.expectViewHeading('Reviews overdue', 1);
        await expect(dash.row(`rvf${tag}`)).toBeVisible();
        await expect(dash.row(`rvb${tag}`)).toHaveCount(0);
        await dash.openView('All in review stage');
        await dash.expectViewHeading('All in review stage', IN_REVIEW);

        // Control: the other reviewer's indicator is still a countdown ring
        // whose popover reads "Awaiting Response from the reviewer".
        const stillAwaiting = dash.activityIndicator(busyAfter, AWAITING);
        await expect(stillAwaiting).toHaveCount(1);
        await expect(dash.indicatorRingDays(stillAwaiting)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorIcon(stillAwaiting)).toHaveCount(0);
        await stillAwaiting.click();
        await expect(dash.activityPopover(busyAfter)).toContainText('Awaiting Response from the reviewer');
        await expect(dash.activityPopover(busyAfter)).toContainText('Rana');
        await expect(dash.activityPopover(busyAfter).getByRole('button', {name: 'Unassign', exact: true})).toBeVisible();
        await dash.closeActivityPopover(busyAfter);
    });

    test('S10: the conflict row', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s10', testInfo);
        const ma = `${tag}ma`;
        await ompApi.createContext({
            tag,
            users: [
                // The combo account holds Manager, Author and Reviewer
                // (fn-s10).
                user(ma, 'Mona', 'Managerauthor', ['manager', 'author', 'externalReviewer']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // Their own monograph, another author's as the control row, and a
        // third in review with the combo account invited as its reviewer.
        await ompApi.createSubmission({
            tag, context: tag, submitter: ma, title: `own${tag}`,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `oth${tag}`,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `revd${tag}`,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [{username: ma, status: 'invited'}]}],
        });

        const page = await (await asUser(ma)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.gotoView('active');
        await dash.expectViewHeading('Active submissions', 3);

        // Their own row shows the conflict notice and offers no buttons at
        // all — no "View", no "Assign Editor" (Rule 9a; the notice's fixed
        // role wording is register ❓ A3 and is not asserted).
        const own = dash.row(`own${tag}`);
        await expect(own).toContainText('You cannot access this submission');
        await expect(own).toContainText('go to "My Submissions"');
        await expect(own.getByRole('button')).toHaveCount(0);
        await expect(dash.viewButton(own)).toHaveCount(0);
        await expect(dash.assignEditorButton(own)).toHaveCount(0);

        // The submission they review: its activity cell carries a conflict
        // notice that sends them to "Review Assignments" (judged by that
        // phrase, A3), and the row offers no button either: no "View", no
        // "Assign Reviewers" and no reviewer indicator.
        const revd = dash.row(`revd${tag}`);
        await expect(revd).toContainText('You cannot access this submission');
        await expect(revd).toContainText('Review Assignments');
        await expect(revd).not.toContainText('My Submissions');
        await expect(dash.viewButton(revd)).toHaveCount(0);
        await expect(dash.assignReviewersButton(revd)).toHaveCount(0);
        await expect(revd.getByRole('button')).toHaveCount(0);

        // The ordinary row beside them keeps both (positive controls).
        const oth = dash.row(`oth${tag}`);
        await expect(dash.viewButton(oth)).toBeVisible();
        await expect(dash.assignEditorButton(oth)).toBeVisible();

        // "My Submissions as Author": that sidebar group lists the same
        // monograph: its "Active submissions" entry, reached from the
        // sidebar (not by address), counts one and opens the author's
        // list holding it, with "View" (the other author's monograph stays
        // out of it, the control).
        const mySub = new MySubmissionsPage(page, tag);
        await expect(mySub.menuGroupLink()).toBeVisible();
        const authorActive = authorViewLink(page, 'Active submissions');
        if (!(await authorActive.isVisible())) {
            await mySub.menuGroupLink().click();
        }
        await expect(authorActive).toHaveText(/^\s*1\s*Active submissions\s*$/, {timeout: 30_000});
        await authorActive.click();
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/, {timeout: 30_000});
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row(`own${tag}`)).toBeVisible();
        await expect(mySub.viewButton(mySub.row(`own${tag}`))).toBeVisible();
        await expect(mySub.row(`oth${tag}`)).toHaveCount(0);
    });

    test("S11: declined out of the Series Editor's sight", async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s11', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Series', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // The Series Editor's assigned monograph, seeded active and
        // declined on screen below (fn-s11), plus a second assigned, active
        // one as the positive control for their views.
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `dcl${tag}`,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `live${tag}`,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        // "Review declined study", declined on External Review, and
        // "Internal declined study", declined on Internal Review, the
        // decline resolved to the stage it is taken on (fn-s11).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `xrej${tag}`,
            decisions: ['skipInternalReview', 'decline'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `irej${tag}`,
            decisions: ['sendInternalReview', 'decline'],
        });

        // Press Manager: on "Active submissions", press "View" on the row
        // and decline the monograph from its Submission stage inside the
        // panel (the "Decline Submission" wizard belongs to U25: a
        // full-page flow ending in a completion panel whose "View
        // Submission" returns to the view left, panel open).
        const mgPage = await (await asUser(mg)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewCount('Declined', 2);
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 2);
        await mgDash.expectViewCount('Active submissions', 2);
        await mgDash.viewButton(mgDash.row(`dcl${tag}`)).click();
        await mgDash.expectWorkflowOpen();
        await mgDash.workflowDialog().getByRole('button', {name: 'Decline Submission', exact: true}).click();
        await expect(
            mgPage.getByRole('heading', {level: 1, name: /^Decline Submission/})
        ).toBeVisible({timeout: 30_000});
        await walkDecisionWizard(mgPage);
        await mgPage.getByRole('link', {name: /^View Submission/}).first().click();

        // Close the panel: the heading total and the "Declined" badge move
        // without a reload (Rule 13).
        await mgDash.expectWorkflowOpen();
        await mgDash.closeWorkflow();
        await mgDash.expectViewHeading('Active submissions', 1);
        await mgDash.expectViewCount('Declined', 3);
        await mgDash.expectViewCount('Active submissions', 1);
        await expect(mgDash.row(`live${tag}`)).toBeVisible();
        await expect(mgDash.row(`dcl${tag}`)).toHaveCount(0);

        // Open "Declined": the row is listed with its Stage cell reading
        // "Declined", its activity cell naming the stage by its plain name,
        // and the row keeping "View" (Rules 2, 9b).
        await mgDash.openView('Declined');
        await mgDash.expectViewHeading('Declined', 3);
        const row = mgDash.row(`dcl${tag}`);
        await expect(row).toBeVisible();
        await expect(mgDash.stageCell(row)).toHaveText(/^\s*Declined\s*$/);
        await expect(mgDash.activityCell(row)).toHaveText(/^\s*Declined during the Submission stage\.\s*$/);
        await expect(mgDash.viewButton(row)).toBeVisible();

        // Declined on a review stage: on "Declined", "Review declined
        // study"'s activity cell reads "Declined during the External Review
        // stage." and "Internal declined study"'s "Declined during the
        // Internal Review stage."; both rows keep "View" (Rule 9b).
        const extRow = mgDash.row(`xrej${tag}`);
        const intRow = mgDash.row(`irej${tag}`);
        await expect(mgDash.activityCell(extRow)).toHaveText(
            /^\s*Declined during the External Review stage\.\s*$/
        );
        await expect(mgDash.activityCell(intRow)).toHaveText(
            /^\s*Declined during the Internal Review stage\.\s*$/
        );
        await expect(mgDash.viewButton(extRow)).toBeVisible();
        await expect(mgDash.viewButton(intRow)).toBeVisible();

        // Series Editor: their group has no "Declined" entry (register 🐞
        // A1's plain claim) and no "Needs editor" entry, and the monograph
        // is gone from every one of their views (Rule 2; the other
        // assigned one is the positive control)…
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        await expect(seDash.viewLink('Declined')).toHaveCount(0);
        await expect(seDash.viewLink('Needs editor')).toHaveCount(0);
        await expect(seDash.viewLink('Active submissions')).toBeVisible();
        for (const name of SUB_EDITOR_VIEWS) {
            const count = ['Assigned to me', 'Active submissions', 'All in submission stage']
                .includes(name) ? 1 : 0;
            await seDash.expectViewCount(name, count);
            await seDash.openView(name);
            await seDash.expectViewHeading(name, count);
            await expect(seDash.row(`dcl${tag}`)).toHaveCount(0);
            if (count) {
                await expect(seDash.row(`live${tag}`)).toBeVisible();
            }
        }

        // …while their global search still finds it, with "View" (Rule 7).
        await seDash.globalSearch(`dcl${tag}`);
        await seDash.expectViewHeading('Search Results', 1);
        await expect(seDash.row(`dcl${tag}`)).toBeVisible();
        await expect(seDash.viewButton(seDash.row(`dcl${tag}`))).toBeVisible();

        // Deleted inside the panel: Press Manager: on "Declined", press
        // "View" on the row, press its stage's "Delete" and confirm the
        // "Delete" dialog (U24's): the panel closes on the refreshed list,
        // from which the row is gone, and the "Declined" badge and the
        // heading total follow within a few seconds (the count reload runs
        // through a five-second trailing throttle, fn-d: the reads below
        // are auto-waited, never a reload).
        await mgDash.openView('Declined');
        await mgDash.expectViewHeading('Declined', 3);
        const workflow = new WorkflowPage(mgPage, tag);
        await workflow.openFromRow(mgDash.row(`dcl${tag}`));
        await workflow.deleteSubmission({confirm: true});
        await expect(mgDash.workflowDialog()).toHaveCount(0);
        await expect(mgDash.row(`dcl${tag}`)).toHaveCount(0);
        await expect(mgDash.row(`xrej${tag}`)).toBeVisible();
        await mgDash.expectViewCount('Declined', 2);
        await mgDash.expectViewHeading('Declined', 2);

        // Control: the Press Manager's own group offers "Declined" and
        // "Needs editor".
        await expect(mgDash.viewLink('Declined')).toBeVisible();
        await expect(mgDash.viewLink('Needs editor')).toBeVisible();
    });

    test('S12: bulk-delete incomplete monographs', async ({asUser, ompApi, pkpMail}, testInfo) => {
        const tag = makeTag('s12', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        const aa = `${tag}aa`;
        const ab = `${tag}ab`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Series', ['sectionEditor']),
                user(aa, 'Ada', 'Author', ['author']),
                user(ab, 'Bea', 'Author', ['author']),
            ],
        });
        // Two incomplete monographs by different authors, titled as the
        // given has them (the scratch press isolates the titles, and the
        // search leg types "Draft"), + one submitted.
        await ompApi.createSubmission({
            tag, context: tag, submitter: aa, title: 'Draft one', submitted: false,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: ab, title: 'Draft two', submitted: false,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: aa, title: `bdc${tag}`,
        });

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);

        // The incomplete rows: each has its Stage cell reading "Incomplete",
        // offers "Complete submission" (Rule 9c; register ❓ A2, offered but
        // never pressed) and has no "View"; the submitted row has "View".
        const rowA = dash.row('Draft one');
        const rowB = dash.row('Draft two');
        const submitted = dash.row(`bdc${tag}`);
        for (const row of [rowA, rowB]) {
            await expect(dash.stageCell(row)).toHaveText(/Incomplete/);
            await expect(dash.completeSubmissionButton(row)).toBeVisible();
            await expect(dash.viewButton(row)).toHaveCount(0);
        }
        await expect(dash.stageCell(submitted)).toHaveText(/Submission/);
        await expect(dash.viewButton(submitted)).toBeVisible();
        await expect(dash.completeSubmissionButton(submitted)).toHaveCount(0);

        // "More Actions" → "Delete Incomplete Submissions": selection mode,
        // a checkbox on the two incomplete rows only, "Delete Incomplete
        // Submissions" and "Cancel" above, the delete button disabled until
        // a row is ticked (Rule 12).
        await expect(await dash.openMoreActions()).toBeEnabled();
        await dash.bulkDeleteMenuItem().click();
        await expect(dash.bulkDeleteButton()).toBeVisible({timeout: 30_000});
        await expect(rowA.getByRole('checkbox')).toBeVisible();
        await expect(rowB.getByRole('checkbox')).toBeVisible();
        await expect(submitted.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteCancelButton()).toHaveText(/^\s*Cancel\s*$/);
        await expect(dash.bulkDeleteButton()).toBeDisabled();

        /** Both incomplete rows are still listed beside the submitted one. */
        const expectNothingDeleted = async () => {
            await dash.expectViewHeading('Active submissions', 3);
            await expect(rowA).toBeVisible();
            await expect(rowB).toBeVisible();
            await expect(submitted).toBeVisible();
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

        /** The selection-mode "Cancel" above the list, by name (the
         * sibling locator `bulkDeleteCancelButton()` hangs on the delete
         * button, so it cannot read the pair's absence). */
        const cancelAbove = dash.selectionCancelButton();

        // A view switch in selection mode: choose "Delete Incomplete
        // Submissions" once more, tick one row and open "Published":
        // selection mode has ended, with neither the "Delete Incomplete
        // Submissions" nor the "Cancel" button above the list; return to
        // "Active submissions": no checkbox shows, so no row is ticked,
        // and both incomplete rows are still listed (Rule 12).
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await expect(rowA.getByRole('checkbox')).toBeChecked(); // positive control for the tick
        await expect(cancelAbove).toBeVisible(); // positive control for the pair's absence
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 0);
        await expect(dash.emptyState()).toBeVisible();
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(cancelAbove).toHaveCount(0);
        await expect(dash.moreActionsButton()).toBeVisible();
        await dash.openView('Active submissions');
        await expectNothingDeleted();
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(cancelAbove).toHaveCount(0);

        // A new search in selection mode: choose "Delete Incomplete
        // Submissions" again, tick one row, type Draft into the search box
        // and press Enter: the list holds "Draft one" and "Draft two" with
        // no checkbox, and neither button shows above it: nothing was
        // deleted; press the search chip's X (Rule 12).
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await expect(rowA.getByRole('checkbox')).toBeChecked();
        await expect(cancelAbove).toBeVisible();
        await dash.searchFor('Draft');
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.searchChip('Draft')).toBeVisible();
        await expect(rowA).toBeVisible();
        await expect(rowB).toBeVisible();
        await expect(submitted).toHaveCount(0);
        await expect(page.getByRole('checkbox')).toHaveCount(0);
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(cancelAbove).toHaveCount(0);
        await dash.searchChipClearButton().click();
        await expectNothingDeleted();
        await expect(page.getByRole('checkbox')).toHaveCount(0);

        // Delete: choose "Delete Incomplete Submissions" again, tick both
        // and press the button: the confirm dialog reads its sentence;
        // "Confirm" removes both rows, and the badges and the heading total
        // drop in place (Rules 12–13).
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
        await expect(submitted).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await dash.expectViewCount('Active submissions', 1);
        await dash.expectViewCount('Needs editor', 1);

        // "More Actions" afterwards: with no incomplete row left on the
        // page, "Delete Incomplete Submissions" is grayed out (Rule 12; the
        // entry was enabled above, the positive control).
        await expect(await dash.openMoreActions()).toBeDisabled();
        await dash.closeMoreActions();

        // The author's own list: signed in as one of the drafts' authors,
        // My Submissions no longer lists it (their submitted monograph is
        // the positive control), and no email about the deletion arrived
        // (Side effects; the list read is the settled point, the throwaway
        // address the scope, PRINCIPLES A8).
        const aaPage = await (await asUser(aa)).newPage();
        const mySub = new MySubmissionsPage(aaPage, tag);
        await mySub.goto();
        await mySub.expectViewCount('Incomplete submissions', 0);
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 0);
        await expect(mySub.row('Draft one')).toHaveCount(0);
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row(`bdc${tag}`)).toBeVisible();
        await expect(mySub.row('Draft one')).toHaveCount(0);
        expect(await pkpMail.count({to: `${aa}@mail.test`})).toBe(0);
        expect(await pkpMail.count({to: `${ab}@mail.test`})).toBe(0);

        // Control: a Series Editor's dashboard shows no "More Actions"
        // button at all, with the neighboring controls as positive
        // controls (Rule 12 / fn-s12).
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        await expect(seDash.filtersButton()).toBeVisible();
        await expect(seDash.searchBox()).toBeVisible();
        await expect(seDash.moreActionsButton()).toHaveCount(0);
    });

    test('S14: one review view, two review stages', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s14', testInfo);
        const mg = `${tag}mg`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // One monograph in Internal Review, another in External Review, no
        // reviewers on either round (fn-s14).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `int${tag}`,
            decisions: ['sendInternalReview'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `ext${tag}`,
            decisions: ['skipInternalReview'],
        });

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();

        // "All in review stage" spans both review stages (Rule 2 /
        // scenario 14) — one entry, both monographs.
        await dash.expectViewCount('All in review stage', 2);
        await dash.openView('All in review stage');
        await dash.expectViewHeading('All in review stage', 2);
        const internal = dash.row(`int${tag}`);
        const external = dash.row(`ext${tag}`);
        await expect(internal).toBeVisible();
        await expect(external).toBeVisible();

        // The Stage cells: the internal one's names its stage and round,
        // "Internal Review (Round 1)", and the external one's "External
        // Review (Round 1)" (Rule 5).
        await expect(dash.stageCell(internal)).toHaveText(/^\s*Internal Review \(Round 1\)\s*$/);
        await expect(dash.stageCell(external)).toHaveText(/^\s*External Review \(Round 1\)\s*$/);

        // The internal one's activity cell offers "Assign Reviewers", like
        // the external one's (Rule 9e).
        await expect(dash.assignReviewersButton(internal)).toBeVisible();
        await expect(dash.assignReviewersButton(external)).toBeVisible();

        // Control: the sidebar offers no separate entry for either review
        // stage, while the neighboring entries render.
        await expect(dash.viewLink('All in review stage')).toBeVisible();
        await expect(dash.viewLink('All in copyediting stage')).toBeVisible();
        for (const absent of ['All in internal review stage', 'All in external review stage',
            'Internal Review', 'External Review', 'All in peer review']) {
            await expect(dash.viewLink(absent)).toHaveCount(0);
        }
        await expect(dash.sideNav().locator('a[href*="dashboard/editorial"]')
            .filter({hasText: /review stage/i})).toHaveCount(1);
    });

    test('S16: refused at the address', async ({asUser}) => {
        // The address: a signed-in Author-only account types the editorial
        // dashboard's address: the access-denied page shows (Actors row 1;
        // fn-s16).
        const authorPage = await (await asUser('author.alex')).newPage();
        await authorPage.goto(`/index.php/${PK}/dashboard/editorial`);
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
        await expect(authorPage.getByRole('heading', {name: /^Assigned to me/})).toHaveCount(0);
        await expect(authorPage.locator('#app-nav')).toHaveCount(0);

        // Control: a Press Manager at the same address opens the dashboard.
        const managerPage = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(managerPage, PK);
        await dash.goto();
        await dash.expectViewHeading('Assigned to me');
        await expect(dash.menuGroupLink()).toBeVisible();
        await expect(managerPage.getByText(ACCESS_DENIED)).toHaveCount(0);
    });

    test('S17: a review confirmed, with and without a minimum', async ({asUser, ompApi}, testInfo) => {
        const MINIMUM_SENTENCE =
            'Minimum required number of reviews have been confirmed. A decision is needed.';
        const ALL_CONFIRMED_SENTENCE = 'All reviews are confirmed and a decision is needed.';
        // Two scratch presses, one at the install default of "Reviews
        // required" (no `review` key) and one with the minimum set to 1
        // through the context's passthrough key; each holds one monograph
        // in external review whose single reviewer has submitted their
        // review (fn-s17).
        const seedPress = async (suffix, contextExtras) => {
            const tag = makeTag(`s17${suffix}`, testInfo);
            const mg = `${tag}mg`;
            const reviewer = `${tag}rv`;
            await ompApi.createContext({
                tag,
                ...contextExtras,
                users: [
                    user(mg, 'Mira', 'Manager', ['manager']),
                    user(`${tag}au`, 'Ada', 'Author', ['author']),
                    user(reviewer, 'Rita', 'Rana', ['externalReviewer']),
                ],
            });
            await ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title: `done${tag}`,
                decisions: ['skipInternalReview'],
                reviewRounds: [{stage: 'external', reviewers: [{username: reviewer, status: 'completed'}]}],
            });
            const page = await (await asUser(mg)).newPage();
            const dash = new EditorialDashboardPage(page, tag);
            return {tag, page, dash};
        };
        const withMinimum = await seedPress('m', {review: {numReviewsPerSubmission: 1}});
        const atDefault = await seedPress('d', {});

        /**
         * Confirm the row's submitted review from its popover: "View unread
         * recommendation" opens the "Review Details: {title}" window the
         * workflow's Reviewers panel opens; "Mark as Complete" there (U27,
         * once the window has settled), then close it: the list reloads.
         * Returns after the popover is dismissed.
         */
        const confirmReview = async ({page, dash, tag}) => {
            const row = dash.row(`done${tag}`);
            const completed = dash.activityIndicator(row, /Review completed on/);
            await expect(completed).toHaveCount(1);
            await completed.click();
            const popover = dash.activityPopover(row);
            await expect(popover).toContainText(/Review completed on \d{4}-\d{2}-\d{2}/);
            await popover.getByRole('button', {name: 'View unread recommendation', exact: true}).click();
            const details = reviewDetailsModal(page);
            await expect(details).toBeVisible({timeout: 30_000});
            await expect(
                details.getByRole('button', {name: 'Modify Review', exact: true})
            ).toBeEnabled({timeout: 30_000});
            await markReviewComplete(page, details);
            const refetch = dash.listReload();
            await closeReviewDetails(details);
            await refetch;
            await expect(row).toBeVisible({timeout: 30_000});
            await dash.closeActivityPopover(row);
        };

        /** The confirmed review's popover reads "Review was confirmed by
         * editor", with "View recommendation" (the confirmed row of the
         * Rule 10 table); the done mark is gone. */
        const expectConfirmedPopover = async ({dash, tag}) => {
            const row = dash.row(`done${tag}`);
            const confirmed = dash.activityIndicator(row, /Review was confirmed by editor/);
            await expect(confirmed).toHaveCount(1);
            await expect(dash.activityIndicator(row, /Review completed on/)).toHaveCount(0);
            await confirmed.click();
            const popover = dash.activityPopover(row);
            await expect(popover).toContainText('Review was confirmed by editor');
            await expect(popover.getByRole('button', {name: 'View recommendation', exact: true})).toBeVisible();
            await expect(
                popover.getByRole('button', {name: 'View unread recommendation', exact: true})
            ).toHaveCount(0);
            await dash.closeActivityPopover(row);
        };

        // Before: on each press the row's activity cell shows the
        // reviewer's indicator alone, no sentence, and the monograph lists
        // under "Reviews submitted"; on the press with the minimum it lists
        // under "Needs reviews" too.
        for (const press of [withMinimum, atDefault]) {
            const {dash, tag} = press;
            await dash.goto();
            await dash.expectViewCount('Reviews submitted', 1);
            await dash.openView('Reviews submitted');
            await dash.expectViewHeading('Reviews submitted', 1);
            const row = dash.row(`done${tag}`);
            await expect(row).toBeVisible();
            await expect(dash.activityIndicator(row, /Review completed on/)).toHaveCount(1);
            await expect(dash.activityCell(row)).not.toContainText('decision is needed');
            await expect(dash.activityCell(row)).not.toContainText('confirmed');
        }
        await withMinimum.dash.expectViewCount('Needs reviews', 1);
        await withMinimum.dash.openView('Needs reviews');
        await withMinimum.dash.expectViewHeading('Needs reviews', 1);
        await expect(withMinimum.dash.row(`done${withMinimum.tag}`)).toBeVisible();

        // Press Manager confirms, on the press with the minimum.
        await withMinimum.dash.openView('Active submissions');
        await withMinimum.dash.expectViewHeading('Active submissions', 1);
        await confirmReview(withMinimum);

        // The confirmed review: the popover now reads "Review was confirmed
        // by editor", with "View recommendation".
        await expectConfirmedPopover(withMinimum);

        // With a minimum set: the activity cell reads the minimum-required
        // sentence (Rule 9e).
        const minRow = withMinimum.dash.row(`done${withMinimum.tag}`);
        await expect(withMinimum.dash.activityCell(minRow)).toContainText(MINIMUM_SENTENCE);
        await expect(withMinimum.dash.activityCell(minRow)).not.toContainText(ALL_CONFIRMED_SENTENCE);

        // At the default: the same confirmation on the other press ends
        // with the all-confirmed sentence.
        await atDefault.dash.openView('Active submissions');
        await atDefault.dash.expectViewHeading('Active submissions', 1);
        await confirmReview(atDefault);
        await expectConfirmedPopover(atDefault);
        const defRow = atDefault.dash.row(`done${atDefault.tag}`);
        await expect(atDefault.dash.activityCell(defRow)).toContainText(ALL_CONFIRMED_SENTENCE);
        await expect(atDefault.dash.activityCell(defRow)).not.toContainText(MINIMUM_SENTENCE);

        // Control: on the press with the minimum, "Needs reviews" no longer
        // lists the monograph once its review is confirmed (positive
        // control: "Reviews submitted" still does).
        await withMinimum.dash.expectViewCount('Needs reviews', 0);
        await withMinimum.dash.openView('Needs reviews');
        await withMinimum.dash.expectViewHeading('Needs reviews', 0);
        await expect(withMinimum.dash.row(`done${withMinimum.tag}`)).toHaveCount(0);
        await expect(withMinimum.page.getByText('No Items')).toBeVisible();
        await withMinimum.dash.openView('Reviews submitted');
        await withMinimum.dash.expectViewHeading('Reviews submitted', 1);
        await expect(withMinimum.dash.row(`done${withMinimum.tag}`)).toBeVisible();
    });
    test('S18: recommending editors on board', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s18', testInfo);
        const mg = `${tag}mg`;
        const de = `${tag}de`;
        const rc = `${tag}rc`;
        const rv = `${tag}rv`;
        // A scratch press with a Press Manager assigned to nothing, and two
        // Series Editors holding no series assignment, so a submit
        // auto-assigns nobody: the deciding one and the recommending one
        // (fn-s18).
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(de, 'Dora', 'Decider', ['sectionEditor']),
                user(rc, 'Remy', 'Recommender', ['sectionEditor']),
                user(rv, 'Rita', 'Rana', ['externalReviewer']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // Two monographs in external review, each with the deciding Series
        // Editor and the recommend-only one assigned, neither having
        // recorded anything: "Recommend bare study", no reviewers, and
        // "Recommend pending study", one request out, unanswered.
        const team = [
            {username: de, role: 'sectionEditor'},
            {username: rc, role: 'sectionEditor', recommendOnly: true},
        ];
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: 'Recommend bare study',
            decisions: ['skipInternalReview'],
            participants: team,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: 'Recommend pending study',
            decisions: ['skipInternalReview'],
            participants: team,
            reviewRounds: [{stage: 'external', reviewers: [{username: rv, status: 'invited'}]}],
        });

        // The recommending editor, on "Assigned to me": "Recommend bare
        // study"'s cell offers "Assign Reviewers", and "Recommend pending
        // study"'s shows the reviewer's countdown ring, whose popover reads
        // "Awaiting Response from the reviewer" (Rule 9f, read as 9e).
        const rcPage = await (await asUser(rc)).newPage();
        const rcDash = new EditorialDashboardPage(rcPage, tag);
        await rcDash.goto();
        await rcDash.expectViewHeading('Assigned to me', 2);
        const rcBare = rcDash.row('Recommend bare study');
        const rcPending = rcDash.row('Recommend pending study');
        await expect(rcDash.assignReviewersButton(rcBare)).toBeVisible();
        await expect(rcDash.activityCell(rcBare)).not.toContainText(RECOMMENDING);
        const rcRing = rcDash.activityIndicator(rcPending, AWAITING);
        await expect(rcRing).toHaveCount(1);
        await expect(allIndicators(rcPending)).toHaveCount(1);
        await expect(rcDash.indicatorRingDays(rcRing)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(rcDash.indicatorIcon(rcRing)).toHaveCount(0);
        await expect(rcDash.activityCell(rcPending)).not.toContainText(RECOMMENDING);
        await rcRing.click();
        await expect(rcDash.activityPopover(rcPending)).toContainText('Awaiting Response from the reviewer');
        await expect(rcDash.activityPopover(rcPending)).toContainText('Rana');
        await rcDash.closeActivityPopover(rcPending);

        // The deciding editor, on "Assigned to me": both cells read the
        // recommending sentence, with no "Assign Reviewers" button and no
        // indicator (each row's "View" is the positive control for the
        // row's buttons being read).
        const dePage = await (await asUser(de)).newPage();
        const deDash = new EditorialDashboardPage(dePage, tag);
        await deDash.goto();
        await deDash.expectViewHeading('Assigned to me', 2);
        for (const title of ['Recommend bare study', 'Recommend pending study']) {
            const row = deDash.row(title);
            await expect(deDash.activityCell(row)).toHaveText(new RegExp(`^\\s*${RECOMMENDING}\\s*$`));
            await expect(deDash.viewButton(row)).toBeVisible();
            await expect(deDash.assignReviewersButton(row)).toHaveCount(0);
            await expect(allIndicators(row)).toHaveCount(0);
        }

        // The Press Manager, on "Active submissions": "Recommend pending
        // study"'s cell reads the same sentence, with no indicator.
        const mgPage = await (await asUser(mg)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewHeading('Assigned to me', 0);
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 2);
        const mgPending = mgDash.row('Recommend pending study');
        await expect(mgDash.activityCell(mgPending)).toHaveText(new RegExp(`^\\s*${RECOMMENDING}\\s*$`));
        await expect(allIndicators(mgPending)).toHaveCount(0);
        await expect(mgDash.assignReviewersButton(mgPending)).toHaveCount(0);

        // Control: on the same view, "Recommend bare study"'s cell offers
        // the Press Manager "Assign Reviewers", its round having no
        // reviewer yet.
        const mgBare = mgDash.row('Recommend bare study');
        await expect(mgDash.assignReviewersButton(mgBare)).toBeVisible();
        await expect(mgDash.activityCell(mgBare)).not.toContainText(RECOMMENDING);
    });
});
