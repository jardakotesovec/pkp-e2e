// @ts-check
/**
 * @file playwright/tests/U49-publish-schedule-and-versions.spec.js
 *
 * Publish, schedule & versions — OJS suite, one test per canonical
 * scenario the app runs: the common scenarios 1–10 and 19, the
 * journal-only scenarios 11–13 and the {OJS OMP} scenarios 17 and 18.
 * Spec: docs/specs/U49-publish-schedule-and-versions.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A5 🐞 (the amendment notice): S5 saves and publishes a summary; its
 *   reader-side rendering is asserted neither way.
 * - A6 🐞 (the day the page is read as the "Published" date): S4 reads the date line
 *   before the draft only; after it, the reader page's title and Versions
 *   list.
 * - A18 🐞 (the upload line nobody made): S4 reads "A new version was
 *   created." only.
 * - OJS2 🐞 (the first "Schedule Only" pick): S11 and S12 schedule on a
 *   journal with a published back issue or through the
 *   Publication-Settings-first route.
 * - OJS4 🐞 (S19's iD is unauthenticated under the default API), OJS5 🐞
 *   (S1's empty Confirm is refused in the panel, never by the server; its
 *   "Cancel" follows no refusal, so no second panel is read).
 * - A10 🐞, A12 🐞, A14–A17 🐞, A13 ❓: French, the programming interface and
 *   cover pictures; nothing here drives them.
 * - A1 ❓ (S4 asserts the participating editor's receipt and the reviewer's
 *   and the manager's silence; the submitting author's copy neither way),
 *   A2 ❓ (S8 asserts
 *   what the screens offer), A3 ❓ (every published version is a Version of
 *   Record; S6's button is matched by regex), A4 ❓ (S6 asserts "Minor
 *   Revision" greyed only), A9 ❓, OJS7 ❓: parked.
 * - A7 ❓, OMP1, OPS1–OPS6: other apps' territory.
 *
 * Seeding: scenario endpoints only. publicknowledge is read-only — S9
 * seeds its own submissions there (one scheduled into the seeded,
 * still-unpublished issue Vol. 2 No. 1 (2015), which stays unpublished);
 * every other test runs on a scratch journal with throwaway users.
 * Submissions that need a review round behind them (S4, S6, S17) are seeded
 * `decisions: ['sendExternalReview', 'accept', 'sendToProduction']` with a
 * reviewer on the round (scenarios.md). Mailpit assertions are scoped by
 * unique throwaway recipients (A8); every mailbox silence is bounded by a
 * "Publication Published" the test itself causes the same way, publishing a
 * second scratch submission on the same journal (to the same address for a
 * scheduling silence, to a spare author's for an opt-out silence; M6); the
 * Tasks silences are settled reads of a Tasks grid paired with a positive
 * read of the same kind (S1's, S3's second submission's notice, or S4's
 * participating editor's);
 * the Activity Log lines are row reads. No
 * hard waits — flows are bounded by API responses and web-first assertions;
 * the one known timing quirk (the occasionally swallowed first press of
 * "Schedule For Publication", spec fn-k) is absorbed by the POM's bounded
 * re-press. Everything runs in the parallel `ojs` project.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {AO} = require('../../../../shared/playwright/support/version-stage.js');
const {
    createIssue,
    publishIssue,
    waitForPublicationSave,
} = require('../pages/PublicationMetadataPages.js');
const {PublishScreen, openTasks, openIssuesTab} = require('../pages/PublishSchedulePages.js');
const {
    EditorialDashboardPage,
} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {ProfilePage} = require('../../../../shared/playwright/pages/ProfilePage.js');
const {SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');

const JOURNAL = 'publicknowledge';
const FIXTURES = path.join(__dirname, '..', 'fixtures', 'files');
const PMUR_REFUSAL =
    'A PMUR version cannot be published without an associated review round. Please assign a review round to this publication version before proceeding.';
const NO_SUMMARIES = "No saved summaries found for this submission's review revisions.";
const DATE_FORMAT = 'The date must be in the format YYYY-MM-DD, such as 2019-01-01.';
const PUBLISHED_ROW = 'A new version of your submission, "Title", was published.';
const IDENTITY_SENTENCE =
    'This metadata was recorded at the time of publication and will not change if the publisher updates its identity settings. To correct it, use the CLI batch tool.';
const ORCID_WARNING_HEAD = 'The following issues were found, but will not prevent publishing';
const ORCID_WARNING = 'Unauthenticated ORCiDs for contributors detected.';
/** ORCID's own example iD (spec fn-s19). */
const EXAMPLE_ORCID = '0000-0002-1825-0097';
/** A scratch journal's published back issue (scenarios.md `issues[]`). */
const BACK_ISSUE = {volume: 1, number: 1, year: 2020};
const BACK_ISSUE_LABEL = /Vol\. 1 No\. 1 \(2020\)/;

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u49${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Today as the app stamps it (the servers run in UTC) and as the runner's clock says. */
function todays() {
    const now = new Date();
    const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return [now.toISOString().slice(0, 10), local];
}

/**
 * Seed a scratch journal with a throwaway manager and author (plus any
 * extra users, and any further context-scenario keys: `issues`, `orcid`,
 * `metadata`, `context`); returns the usernames keyed by their short role.
 */
async function seedJournal(ojsApi, tag, extraUsers = [], contextKeys = {}) {
    await ojsApi.createContext({
        tag,
        ...contextKeys,
        users: [
            {
                username: `${tag}mg`,
                givenName: 'Mona',
                familyName: 'Manager',
                email: `${tag}mg@mail.test`,
                roles: ['manager'],
            },
            {
                username: `${tag}au`,
                givenName: 'Ada',
                familyName: 'Author',
                email: `${tag}au@mail.test`,
                roles: ['author'],
            },
            ...extraUsers,
        ],
    });
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** A throwaway external reviewer's user entry for seedJournal. */
function reviewerUser(tag) {
    return {
        username: `${tag}rv`,
        givenName: 'Rita',
        familyName: 'Reviewer',
        email: `${tag}rv@mail.test`,
        roles: ['externalReviewer'],
    };
}

/**
 * Seed a submission through one external review round (the reviewer
 * accepted), Accept and Send To Production; `published` takes it live.
 */
function seedThroughReview(ojsApi, {tag, context, submitter, reviewer, published = false, participants, issue, datePublished}) {
    return ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
        reviewRounds: [{reviewers: [{username: reviewer, status: 'accepted'}]}],
        ...(participants ? {participants} : {}),
        ...(issue ? {issue} : {}),
        ...(datePublished ? {datePublished} : {}),
        published,
    });
}

/** The anonymous reader page for an article; returns the HTTP status. */
async function readerStatus(page, contextPath, submissionId) {
    const response = await page.goto(
        `/index.php/${contextPath}/article/view/${submissionId}`
    );
    return response ? response.status() : 0;
}

/** The reader page's "Published" date line (its value under the label). */
function readerDateLine(page) {
    return page.locator('.item.published > .sub_item').first().locator('.value');
}

/** An open row menu's item by its exact name (headlessui menuitems at the document root). */
function menuItem(page, name) {
    return page.getByRole('menuitem', {name, exact: true});
}

/** The "A new version of a submission was created" rows in a Tasks grid. */
function newVersionNoticeRows(tasks) {
    return tasks.locator('tr').filter({hasText: 'A new version of a submission was created'});
}

/** A submission's "was published" rows in a Tasks grid. */
function publishedNoticeRows(tasks, title) {
    return tasks.locator('tr').filter({hasText: 'was published'}).filter({hasText: title});
}

/**
 * The mailbox control every silence is bounded by: the manager publishes a
 * second scratch submission immediately (no issue) on the same journal, and
 * its submitter's "Publication Published" is waited for the same way the
 * silent one would be. Returns that mail.
 */
async function publishControl(pub, pkpMail, {submissionId, to, title}) {
    await pub.gotoWorkflow(submissionId);
    await pub.openEntry('Title & Abstract');
    await pub.publish();
    return pkpMail.find({to, subject: 'Publication Published', contains: title});
}

test.describe('publish, schedule & versions', () => {
    test('S1: publish a submission and see it live', {tag: '@smoke'}, async ({asUser, ojsApi, page, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const authorEmail = `${tag}au@mail.test`;
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            decisions: ['skipExternalReview', 'sendToProduction'],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);

        // A published back issue for the "Assign To Current/Back Issue"
        // pick (fn-s1: use a scratch back issue).
        await createIssue(managerPage, tag, {
            volume: '1',
            number: '1',
            year: '2020',
            title: 'Back issue 2020',
        });
        await publishIssue(managerPage, 'Vol. 1 No. 1 (2020)');

        // Control, before the Confirm: the reader page is not there and the
        // Author's Tasks hold no such notice (the grid renders "No Items").
        expect(await readerStatus(page, tag, submissionId)).toBe(404);
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasksBefore = await openTasks(authorPage);
        await expect(tasksBefore.getByText('No Items').first()).toBeVisible({timeout: 30_000});
        await expect(publishedNoticeRows(tasksBefore, `Submission ${tag}s`)).toHaveCount(0);

        // The Publication area heads "Status: Unscheduled".
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Unscheduled');

        // Control, before the Confirm: the Publication Settings page has no
        // "Identity" group (positive control: the page's "Access" group,
        // which precedes it on a published version, is drawn).
        await pub.openEntry('Publication Settings');
        await expect(pub.entryGroup('Access')).toBeVisible({timeout: 30_000});
        await expect(pub.identityGroup()).toHaveCount(0);
        await pub.openEntry('Title & Abstract');

        // "Schedule For Publication" opens "Review Publishing Details":
        // "Assign To Current/Back Issue" arrives preselected before anything
        // is picked, with the stage, the significance and the issue empty.
        // The dialogs on the page before the panel opens are the count the
        // panel's "Cancel" must return to (no question asked).
        const dialogs = managerPage.getByRole('dialog');
        const dialogNames = () =>
            dialogs.evaluateAll((els) =>
                els.map((e) => {
                    const by = e.getAttribute('aria-labelledby');
                    const labelled = by && document.getElementById(by);
                    return (e.getAttribute('aria-label') || (labelled ? labelled.textContent : '') || '').trim();
                })
            );
        const dialogsBefore = await dialogNames();
        expect(dialogsBefore.length).toBeGreaterThan(0);
        expect(dialogsBefore).not.toContain('Review Publishing Details');
        const stageSelect = (p) => p.locator('select[name="versionStage"]');
        const significanceSelect = (p) => p.locator('select[name="versionIsMinor"]');
        const issueSelect = (p) => p.locator('select[name="issueId"]');
        const firstPanel = await pub.openPublishPanel();
        const firstBackRadio = firstPanel.getByRole('radio', {
            name: 'Assign To Current/Back Issue',
        });
        await expect(firstBackRadio).toBeVisible({timeout: 30_000});
        await pub.awaitAssignmentPreselected(firstPanel);
        await expect(firstBackRadio).toBeChecked();
        await expect(stageSelect(firstPanel)).toHaveValue('');
        await expect(significanceSelect(firstPanel)).toHaveValue('');
        await expect(issueSelect(firstPanel)).toHaveValue('');

        // The panel's "Cancel": with a stage (which fills "Major Revision"
        // by itself, fn-s1) and the back issue chosen, "Cancel" closes the
        // panel and asks nothing: the page holds the dialogs it held before
        // the panel opened (positive control: the same read named the panel
        // while it was open).
        await stageSelect(firstPanel).selectOption('VoR');
        await expect(significanceSelect(firstPanel)).toHaveValue('false');
        await pub.selectIssueOption(firstPanel, BACK_ISSUE_LABEL);
        await expect(issueSelect(firstPanel)).not.toHaveValue('');
        expect(await dialogNames()).toContain('Review Publishing Details');
        await pub.cancelPanel(firstPanel);
        await expect.poll(dialogNames, {timeout: 30_000}).toEqual(dialogsBefore);
        await expect(pub.publishButton()).toBeVisible();

        // Pressed again, the panel opens as it first arrived: the assignment
        // preselected, the stage, the significance and the issue empty.
        const panel = await pub.openPublishPanel();
        const backRadio = panel.getByRole('radio', {
            name: 'Assign To Current/Back Issue',
        });
        await expect(backRadio).toBeVisible({timeout: 30_000});
        await pub.awaitAssignmentPreselected(panel);
        await expect(backRadio).toBeChecked();
        await expect(stageSelect(panel)).toHaveValue('');
        await expect(significanceSelect(panel)).toHaveValue('');
        await expect(issueSelect(panel)).toHaveValue('');

        // An empty Confirm: the panel stays open with "This field is
        // required." under each empty field (the stage, the significance
        // and the issue; nothing else marked) and "Confirm" disabled
        // (Rule 3c).
        const confirmButton = pub.panelConfirmButton(panel);
        await expect(confirmButton).toBeEnabled();
        await confirmButton.click();
        for (const control of ['versionStage', 'versionIsMinor', 'issueId']) {
            await expect(pub.panelFieldErrors(panel, control)).toContainText(
                'This field is required.',
                {timeout: 30_000}
            );
        }
        await expect(pub.panelFieldErrors(panel)).toHaveCount(3);
        await expect(stageSelect(panel)).toBeVisible();
        await expect(confirmButton).toBeDisabled();

        // Picking the back issue alone leaves "Confirm" disabled: read once
        // the pick is in the select, the stage's mark still standing.
        await pub.selectIssueOption(panel, BACK_ISSUE_LABEL);
        await expect(issueSelect(panel)).not.toHaveValue('');
        await expect(pub.panelFieldErrors(panel, 'versionStage')).toContainText(
            'This field is required.'
        );
        await expect(confirmButton).toBeDisabled();

        // The details confirmed: keep the assignment and the issue, choose
        // "Version of Record (VoR)" and "Major Revision": "Confirm" can be
        // pressed again (Rules 3, 3c).
        await pub.fillVersionDetails(panel);
        await expect(backRadio).toBeChecked();
        await expect(issueSelect(panel).locator('option:checked')).toHaveText(BACK_ISSUE_LABEL);
        await expect(confirmButton).toBeEnabled({timeout: 30_000});
        await confirmButton.click();

        // The confirmation window: requirements met, the back-issue
        // sentence, and the whole sentence naming the version (Rule 4).
        const confirmation = pub.confirmationDialog(
            'All publication requirements have been met.'
        );
        await expect(
            confirmation.getByText(/This will be published immediately in .*Vol\. 1 No\. 1 \(2020\)/)
        ).toBeVisible({timeout: 30_000});
        await expect(
            confirmation.getByText('The publication version is "Version of Record 1.0"')
        ).toBeVisible();
        await pub.confirmPublish(confirmation, 'Publish');

        // "Status: Published", Unpublish offered, reader page live.
        await pub.expectStatus('Published');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toBeVisible({timeout: 30_000});
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(
            page.getByRole('heading', {name: `Submission ${tag}s`})
        ).toBeVisible({timeout: 30_000});

        // The "Identity" group: the version's Publication Settings page now
        // ends with it, "Journal Identity", its sentence, and a list
        // opening "Journal Title:" with the journal's name (Fields).
        await pub.openEntry('Publication Settings');
        await expect(pub.identityGroup()).toBeVisible({timeout: 30_000});
        await expect(pub.identityGroup()).toContainText('Journal Identity');
        await expect(pub.identityGroup()).toContainText(IDENTITY_SENTENCE);
        await expect(pub.identityLines().first()).toHaveText(
            `Journal Title: Scratch context ${tag}`
        );

        // Activity log: "The submission was published.", the Done-stage
        // move and the panel Confirm's "Submission metadata updated", all
        // in the manager's name (the seed's own metadata lines are the
        // Author's).
        const log = await pub.openActivityLog();
        await expect(
            log.getByRole('row').filter({hasText: 'The submission was published.'}).first()
        ).toBeVisible({timeout: 30_000});
        await expect(
            log
                .getByRole('row')
                .filter({hasText: 'Mona Manager moved this submission to the Done stage.'})
                .first()
        ).toBeVisible();
        await expect(
            log
                .getByRole('row')
                .filter({hasText: 'Mona Manager'})
                .filter({hasText: 'Submission metadata updated'})
                .first()
        ).toBeVisible();
        await log.getByRole('button', {name: 'Close', exact: true}).first().click();

        // The submitting author gets the "Publication Published" email, sent
        // in the journal's name from its principal contact's address (a
        // scratch journal's: admin@mail.test), not the Journal Manager …
        const mail = await pkpMail.find({
            to: authorEmail,
            subject: 'Publication Published',
            contains: tag,
        });
        expect(mail.Subject).toBe('Publication Published');
        expect(mail.From.Name).toBe(`Scratch context ${tag}`);
        expect(mail.From.Address).toBe('admin@mail.test');

        // … and the "was published" task notice.
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasks = await openTasks(authorPage);
        await expect(publishedNoticeRows(tasks, `Submission ${tag}s`).first()).toBeVisible({
            timeout: 30_000,
        });
    });

    test('S2: a declined submission cannot be published', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            decisions: ['initialDecline'],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Unscheduled');

        // The publish button still opens "Review Publishing Details" and
        // insists on the required version fields: an empty Confirm marks
        // both in place.
        const panel = await pub.openPublishPanel();
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect(
            panel.getByText('This field is required.').first()
        ).toBeVisible({timeout: 30_000});

        // Filled, the Confirm continues to the refused window: the
        // requirements heading, the declined line, and no confirm button
        // at all (positive control for the button scope: the same window
        // carries its Close control, and S1's window shows "Publish").
        await pub.fillVersionDetails(panel);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const refusal = pub.refusalWindow();
        await expect(
            refusal.getByText('A declined submission can not be published.')
        ).toBeVisible({timeout: 30_000});
        await expect(
            refusal.getByRole('button', {name: 'Publish', exact: true})
        ).toHaveCount(0);
        await expect(
            refusal.getByRole('button', {name: 'Schedule For Publication', exact: true})
        ).toHaveCount(0);
        const closeButton = refusal.getByRole('button', {name: /Cancel|Close/}).last();
        await expect(closeButton).toBeVisible();
        await closeButton.click();
        await expect(refusal).toHaveCount(0, {timeout: 30_000});

        // Not published, not scheduled: the readout shows Rule 1's
        // in-between wording (the panel's Confirm saved the stage onto the
        // declined submission — Rule 7), and no Unpublish/Unschedule is
        // offered while the publish button remains.
        await pub.expectStatus('Unpublished');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toHaveCount(0);
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unschedule', exact: true})
        ).toHaveCount(0);

        // Pressing the button again now SKIPS the panel (Rule 3: a saved
        // stage and confirmed issue choice are in place) and opens the
        // refused window directly — proof the panel's Confirm saved onto
        // the declined submission (Rule 7).
        await pub.publishButton().click();
        const refusal2 = pub.refusalWindow();
        const declinedLine2 = refusal2.getByText(
            'A declined submission can not be published.'
        );
        try {
            await expect(declinedLine2).toBeVisible({timeout: 5_000});
        } catch {
            // fn-k: the first press is occasionally swallowed.
            await pub.publishButton().click();
        }
        await expect(declinedLine2).toBeVisible({timeout: 30_000});
        await expect(
            refusal2.getByText('Review Publishing Details')
        ).toHaveCount(0);
    });

    test('S3: unpublish takes the reader page and the task notice down', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        // Scenario 1's published submission, and a second published one by
        // the same Author whose second version is made and published on
        // screen below (fn-s3).
        const [{submissionId}, second] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
                published: true,
            }),
            ojsApi.createSubmission({
                tag: `${tag}t`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}t`,
                published: true,
            }),
        ]);

        // Control: the reader page is live and the author's Tasks carry the
        // "was published" notice before the unpublish.
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasksBefore = await openTasks(authorPage);
        await expect(publishedNoticeRows(tasksBefore, `Submission ${tag}s`).first()).toBeVisible({
            timeout: 30_000,
        });

        // The manager unpublishes through the red dialog.
        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Published');
        await pub.unpublish();
        await pub.expectStatus('Unscheduled');

        // The reader page is gone and the log gained the unpublish line and
        // the return to the workflow, in the manager's name.
        expect(await readerStatus(page, tag, submissionId)).toBe(404);
        const log = await pub.openActivityLog();
        await expect(
            log
                .getByRole('row')
                .filter({hasText: 'The submission was unpublished.'})
                .first()
        ).toBeVisible({timeout: 30_000});
        await expect(
            log
                .getByRole('row')
                .filter({hasText: 'Mona Manager returned this submission to the workflow.'})
                .first()
        ).toBeVisible();
        await log.getByRole('button', {name: 'Close', exact: true}).first().click();

        // The author's task notice naming this submission is gone, read in
        // the same grid that still carries the second submission's notice
        // (the positive control that the grid has loaded its rows).
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasksAfter = await openTasks(authorPage);
        await expect(publishedNoticeRows(tasksAfter, `Submission ${tag}t`).first()).toBeVisible({
            timeout: 30_000,
        });
        await expect(publishedNoticeRows(tasksAfter, `Submission ${tag}s`)).toHaveCount(0);

        // The earlier of two published versions: the second submission
        // gains "Version of Record 1.1" (untouched dialog) and publishes it
        // through the panel, which arrives pre-answered (no issues here).
        await pub.gotoWorkflow(second.submissionId);
        await pub.confirmVersionDialog(await pub.openCreateVersionDialog());
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        const panel = await pub.openPublishPanel();
        await expect(panel.locator('select[name="versionStage"]')).toHaveValue('VoR');
        await expect(panel.locator('select[name="versionIsMinor"]')).toHaveValue('true');
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmation = pub.confirmationDialog('Are you sure you want to publish this?');
        await expect(confirmation.getByText('Version of Record 1.1').first()).toBeVisible({
            timeout: 30_000,
        });
        await pub.confirmPublish(confirmation, 'Publish');
        await pub.expectStatus('Published');

        // "Unpublish" on "Version of Record 1.0": that version alone reads
        // "Status: Unpublished", offering "Preview" and "Publish" (Rule 9a).
        await pub.openVersionEntry('Version of Record 1.0', 'Title & Abstract');
        await pub.expectStatus('Published');
        await pub.unpublishVersion();
        await expect(pub.previewButton()).toBeVisible({timeout: 30_000});
        await expect(
            pub.rightControls().getByRole('button', {name: 'Publish', exact: true})
        ).toBeVisible();
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toHaveCount(0);

        // "Version of Record 1.1" still reads "Status: Published".
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await pub.expectStatus('Published');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toBeVisible();

        // Signed out, the reader page stays live as the later version: its
        // "Versions" list holds "Version of Record 1.1" alone.
        expect(await readerStatus(page, tag, second.submissionId)).toBe(200);
        await expect(page.locator('.sub_item.versions li')).toHaveCount(1, {timeout: 30_000});
        await expect(page.locator('.sub_item.versions li')).toContainText(
            '(Version of Record 1.1)'
        );
    });

    test('S4: create a new version', async ({asUser, ojsApi, page, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const seEmail = `${tag}se@mail.test`;
        const reviewerEmail = `${tag}rv@mail.test`;
        const managerEmail = `${tag}mg@mail.test`;
        const {manager, author} = await seedJournal(ojsApi, tag, [
            {
                username: `${tag}se`,
                givenName: 'Sena',
                familyName: 'Sectioneditor',
                email: seEmail,
                roles: ['sectionEditor'],
            },
            reviewerUser(tag),
        ], {issues: [{...BACK_ISSUE, published: true}]});
        // A submission published before today in the journal's published
        // issue, with an accepted reviewer left on it and a participating
        // Section Editor (fn-s4), through the review round and on to
        // Production so the draft's Preview is offered (Actors row 4); and
        // a second published submission on the same journal.
        const [{submissionId}, other] = await Promise.all([
            seedThroughReview(ojsApi, {
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                reviewer: `${tag}rv`,
                participants: [{username: `${tag}se`, role: 'sectionEditor'}],
                published: true,
                issue: BACK_ISSUE,
                datePublished: '2024-03-05',
            }),
            ojsApi.createSubmission({
                tag: `${tag}o`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}o`,
                published: true,
            }),
        ]);

        // Control: the side menu lists the one published version and the
        // reader page's date line carries no "Updated on".
        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);
        await expect(pub.versionMenuItem('Version of Record 1.0')).toBeVisible({timeout: 30_000});
        await expect(pub.versionMenuItems()).toHaveCount(1);
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(readerDateLine(page)).toHaveText(/\d{4}-\d{2}-\d{2}/, {timeout: 30_000});
        await expect(readerDateLine(page)).not.toContainText('Updated on');

        // The dialog arrives pre-answered: source version, the published
        // version's stage, and "Minor Revision".
        const dialog = await pub.openCreateVersionDialog();
        await expect(
            dialog.locator('select[name="versionSource"] option').filter({
                hasText: 'Version of Record 1.0',
            })
        ).toHaveCount(1);
        await expect(dialog.locator('select[name="versionStage"]')).toHaveValue('VoR');
        await expect(dialog.locator('select[name="versionIsMinor"]')).toHaveValue('true');
        const draftId = await pub.confirmVersionDialog(dialog);

        // The side menu gains "Version of Record 1.1"; its pages open with
        // "Status: Unpublished" and the copied content.
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await pub.expectStatus('Unpublished');
        expect(await pub.richTextContent('titleAbstract-title-control-en')).toBe(
            `Submission ${tag}s`
        );

        // The draft's title gains " (revised)" on its own "Title & Abstract"
        // page, saved ("Saved"), so the reader page below can be told apart
        // from the draft (fn-s4).
        await pub.setRichText('titleAbstract-title-control-en', `Submission ${tag}s (revised)`);
        await pub.save();
        expect(await pub.richTextContent('titleAbstract-title-control-en')).toBe(
            `Submission ${tag}s (revised)`
        );

        // The new version's publish button reads "Publish" (the submission
        // counts as published, Rule 2) and opens "Review Publishing
        // Details" with the copied stage, "Minor Revision" and "Assign To
        // Current/Back Issue" with the published issue chosen (Rule 3b);
        // "Cancel" closes the panel.
        await expect(pub.publishButton()).toHaveText('Publish', {timeout: 30_000});
        const panel = await pub.openPublishPanelExpectingIssueFields();
        await expect(panel.locator('select[name="versionStage"]')).toHaveValue('VoR');
        await expect(panel.locator('select[name="versionIsMinor"]')).toHaveValue('true');
        await expect(
            panel.getByRole('radio', {name: 'Assign To Current/Back Issue'})
        ).toBeChecked({timeout: 30_000});
        await expect(panel.locator('select[name="issueId"] option:checked')).toHaveText(
            BACK_ISSUE_LABEL,
            {timeout: 30_000}
        );
        await pub.cancelPanel(panel);
        await expect(pub.publishPanel()).toBeHidden({timeout: 30_000});
        await pub.expectStatus('Unpublished');

        // Readers still get the old version: the page is live, its title
        // without the draft's " (revised)", and its Versions list shows
        // nothing new (one entry). (Its date line is A6's, unasserted.)
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(
            page.getByRole('heading', {name: `Submission ${tag}s`, exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(page.getByText('(revised)')).toHaveCount(0);
        await expect(page.locator('.sub_item.versions li')).toHaveCount(1);

        // The draft by address: the address the draft's "Preview" opens is
        // the reader page's with "/version/" and the draft's own number; a
        // signed-out reader gets the plain "404 Not Found" page there.
        const previewUrl = await pub.pressPreview();
        expect(previewUrl).toContain(`/article/view/${submissionId}/version/${draftId}`);
        const draftResponse = await page.goto(previewUrl);
        expect(draftResponse && draftResponse.status()).toBe(404);
        await expect(page.locator('body')).toContainText('404 Not Found');
        await expect(page.getByRole('heading', {name: `Submission ${tag}s`})).toHaveCount(0);

        // A version address naming no version: "999999" and "abc" in place
        // of the draft's number, and the second submission's reader page
        // with this draft's number, each answer the plain "404 Not Found"
        // page (Rule 11; positive control: the second submission's own
        // reader page is live).
        expect(await readerStatus(page, tag, other.submissionId)).toBe(200);
        for (const address of [
            `/index.php/${tag}/article/view/${submissionId}/version/999999`,
            `/index.php/${tag}/article/view/${submissionId}/version/abc`,
            `/index.php/${tag}/article/view/${other.submissionId}/version/${draftId}`,
        ]) {
            const response = await page.goto(address);
            expect(response && response.status(), address).toBe(404);
            await expect(page.locator('body'), address).toContainText('404 Not Found');
        }

        // The participating editor gets the email and the task notice; the
        // assigned reviewer and the manager, who holds no stage assignment,
        // get neither: no such email (bounded by the editor's receipt) and
        // no such row in their Tasks (each read once the grid has drawn its
        // rows, the editor's own row being the positive control taken the
        // same way).
        const mail = await pkpMail.find({to: seEmail, contains: tag});
        expect(mail.Subject).toContain('A new version was created');
        await pkpMail.expectNone({
            to: reviewerEmail,
            contains: tag,
            afterControl: {to: seEmail, contains: tag},
        });
        await pkpMail.expectNone({
            to: managerEmail,
            subject: 'A new version was created',
            afterControl: {to: seEmail, contains: tag},
        });
        const sePage = await (await asUser(`${tag}se`)).newPage();
        await sePage.goto(`/index.php/${tag}/dashboard/editorial`);
        const seTasks = await openTasks(sePage);
        await expect(newVersionNoticeRows(seTasks).first()).toBeVisible({timeout: 30_000});
        const reviewerPage = await (await asUser(`${tag}rv`)).newPage();
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const reviewerTasks = await openTasks(reviewerPage);
        await expect(reviewerTasks.locator('tbody tr').first()).toBeVisible({timeout: 30_000});
        await expect(newVersionNoticeRows(reviewerTasks)).toHaveCount(0);
        await managerPage.goto(`/index.php/${tag}/dashboard/editorial`);
        const managerTasks = await openTasks(managerPage);
        await expect(managerTasks.locator('tbody tr').first()).toBeVisible({timeout: 30_000});
        await expect(newVersionNoticeRows(managerTasks)).toHaveCount(0);

        // The Activity Log adds "A new version was created."
        await pub.gotoWorkflow(submissionId);
        const log = await pub.openActivityLog();
        await expect(
            log.getByRole('row').filter({hasText: 'A new version was created.'}).first()
        ).toBeVisible({timeout: 30_000});
    });

    test('S5: publish the new version', async ({asUser, ojsApi, page, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const spareEmail = `${tag}x@mail.test`;
        const {manager, author} = await seedJournal(ojsApi, tag, [
            {
                username: `${tag}x`,
                givenName: 'Xena',
                familyName: 'Spare',
                email: spareEmail,
                roles: ['author'],
            },
        ], {context: {country: 'CA', acronym: 'SCJ'}});
        const authorEmail = `${tag}au@mail.test`;
        // The Author's published submission, and a spare author's
        // unpublished one for the mailbox control (its "Publication
        // Published" arrives with the email left on).
        const [{submissionId}, spare] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
                published: true,
            }),
            ojsApi.createSubmission({
                tag: `${tag}x`,
                context: tag,
                submitter: `${tag}x`,
                title: `Submission ${tag}x`,
            }),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);

        // Create the new version (untouched dialog → Version of Record
        // 1.1) and give it a distinguishable abstract.
        const dialog = await pub.openCreateVersionDialog();
        await pub.confirmVersionDialog(dialog);
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await pub.expectStatus('Unpublished');
        await pub.setRichText(
            'titleAbstract-abstract-control-en',
            `<p>Abstract v2 ${tag}</p>`
        );
        await pub.save();

        // "Insert Content" on the new version's Publication Settings: the
        // submission-language box carries it (one on the page); its side
        // panel reads the empty state; close it.
        await pub.openVersionEntry('Version of Record 1.1', 'Publication Settings');
        await expect(pub.insertContentButton()).toHaveCount(1, {timeout: 30_000});
        const insert = await pub.openInsertContent();
        await expect(insert.getByText(NO_SUMMARIES)).toBeVisible({timeout: 30_000});
        await insert.getByRole('button', {name: 'Close', exact: true}).last().click();
        await expect(insert).toBeHidden({timeout: 30_000});

        // The details: Update Type arrives on "New Version"; choose
        // "Correction", type the summary and save (their reader-side
        // rendering is A5's).
        await expect(pub.updateTypeSelect()).toHaveValue('new_version');
        await pub.updateTypeSelect().selectOption({label: 'Correction'});
        await pub.setRichText(
            'issueEntry-summaryOfChanges-control-en',
            '<p>Figure 2 corrected.</p>'
        );
        await pub.save();

        // The earlier version's identity: the not yet published minor
        // version shows the "Identity" group with the list of "Version of
        // Record 1.0", opening "Journal Title:" with the journal's name.
        await expect(pub.identityGroup()).toBeVisible({timeout: 30_000});
        await expect(pub.identityGroup()).toContainText('Journal Identity');
        await expect(pub.identityLines().first()).toHaveText(
            `Journal Title: Scratch context ${tag}`
        );

        // The email switched off: the Author, on Profile › Notifications
        // under "Submission Events", ticks the row's "Do not send me an
        // email…" box (the box the row offers) and saves.
        const authorPage = await (await asUser(author)).newPage();
        const profile = new ProfilePage(authorPage, tag);
        await profile.goto('notifications');
        const row = profile.notificationRow(PUBLISHED_ROW);
        await expect(row).toBeVisible({timeout: 30_000});
        const pair = profile.notificationPair('notificationPublicationPublished');
        await expect(pair.email).not.toBeChecked();
        await pair.email.check();
        await profile.save();
        await profile.goto('notifications');
        await expect(
            profile.notificationPair('notificationPublicationPublished').email
        ).toBeChecked({timeout: 30_000});

        // Publish: the panel carries the saved Update Type; the window
        // names "Version of Record 1.1".
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        const panel = await pub.openPublishPanel();
        await expect(panel.locator('select[name="versionStage"]')).toHaveValue('VoR');
        await expect(pub.updateTypeSelect(panel)).toHaveValue('correction');
        await expect(pub.issueAssignmentGroup(panel)).toHaveCount(0);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmation = pub.confirmationDialog(
            'Are you sure you want to publish this?'
        );
        await expect(
            confirmation.getByText('Version of Record 1.1').first()
        ).toBeVisible({timeout: 30_000});
        await pub.confirmPublish(confirmation, 'Publish');
        await pub.expectStatus('Published');

        // The reader page serves the new version and its Versions list
        // gains the new entry.
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(page.getByText(`Abstract v2 ${tag}`)).toBeVisible({
            timeout: 30_000,
        });
        await expect(page.locator('.sub_item.versions li')).toHaveCount(2);
        await expect(page.locator('.sub_item.versions')).toContainText(
            '(Version of Record 1.1)'
        );

        // The log adds "A new version was published."
        const log = await pub.openActivityLog();
        await expect(
            log
                .getByRole('row')
                .filter({hasText: 'A new version was published.'})
                .first()
        ).toBeVisible({timeout: 30_000});
        await log.getByRole('button', {name: 'Close', exact: true}).first().click();

        // The notice without the email: the Author's Tasks hold the notice,
        // while no "Publication Published" email arrives for them — bounded
        // by the spare author's own "Publication Published", caused the
        // same way with the email left on (as S1's Author got both).
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasks = await openTasks(authorPage);
        await expect(publishedNoticeRows(tasks, `Submission ${tag}s`).first()).toBeVisible({
            timeout: 30_000,
        });
        const control = await publishControl(pub, pkpMail, {
            submissionId: spare.submissionId,
            to: spareEmail,
            title: `Submission ${tag}x`,
        });
        expect(control.Subject).toBe('Publication Published');
        expect(
            await pkpMail.count({to: authorEmail, subject: 'Publication Published'})
        ).toBe(0);

        // Unpublish the new version: the reader page stays live serving
        // "Version of Record 1.0", its Versions list one entry shorter.
        await pub.gotoWorkflow(submissionId);
        await pub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await pub.unpublishVersion();
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(page.getByText(`Seeded abstract for ${tag}s.`)).toBeVisible({
            timeout: 30_000,
        });
        await expect(page.getByText(`Abstract v2 ${tag}`)).toHaveCount(0);
        await expect(page.locator('.sub_item.versions li')).toHaveCount(1);
        await expect(page.locator('.sub_item.versions')).toContainText(
            '(Version of Record 1.0)'
        );

        // The journal renamed: Settings › Journal › "Masthead", "Renamed
        // Journal" saved (a U07 act; positive control: the reader page's
        // header now carries the new name) …
        const settings = new SettingsPages(managerPage, tag);
        const masthead = await settings.openJournalTab('Masthead');
        await masthead.control('masthead-name-control').fill('Renamed Journal');
        await masthead.save();
        await page.goto(`/index.php/${tag}/article/view/${submissionId}`);
        await expect(page.locator('.pkp_site_name')).toContainText('Renamed Journal', {
            timeout: 30_000,
        });

        // … and "Version of Record 1.0"'s "Identity" list still names the
        // journal by its old name (Fields).
        await pub.gotoWorkflow(submissionId);
        await pub.openVersionEntry('Version of Record 1.0', 'Publication Settings');
        await expect(pub.identityGroup()).toBeVisible({timeout: 30_000});
        await expect(pub.identityLines().first()).toHaveText(
            `Journal Title: Scratch context ${tag}`
        );
        await expect(pub.identityGroup()).not.toContainText('Renamed Journal');
    });

    test('S6: minor and major numbering', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, [reviewerUser(tag)]);
        // The published submission has been through a review round (fn-s6),
        // and a second one, through the same round shape but unpublished,
        // is the review-round control's.
        const [{submissionId}, control] = await Promise.all([
            seedThroughReview(ojsApi, {
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                reviewer: `${tag}rv`,
                published: true,
            }),
            seedThroughReview(ojsApi, {
                tag: `${tag}c`,
                context: tag,
                submitter: author,
                reviewer: `${tag}rv`,
            }),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);

        // Control: the side menu lists the one published version before
        // the first "Create New Version".
        await expect(pub.versionMenuItem('Version of Record 1.0')).toBeVisible({timeout: 30_000});
        await expect(pub.versionMenuItems()).toHaveCount(1);

        // Same stage as the existing version: "Minor Revision" selectable
        // (and preselected) → "Version of Record 1.1".
        const first = await pub.openCreateVersionDialog();
        await expect(first.locator('select[name="versionStage"]')).toHaveValue('VoR');
        await expect(
            first.locator('select[name="versionIsMinor"] option[value="true"]')
        ).toBeEnabled();
        await expect(first.locator('select[name="versionIsMinor"]')).toHaveValue('true');
        await pub.confirmVersionDialog(first);
        await expect(pub.versionMenuItem('Version of Record 1.1')).toBeVisible({
            timeout: 30_000,
        });

        // A stage with no versions: "Minor Revision" greyed, the value
        // forced to Major, and the result is that stage's "1.0". (The
        // silent re-select on the way back is A4's — not asserted.)
        const second = await pub.openCreateVersionDialog();
        await second.locator('select[name="versionStage"]').selectOption('AO');
        await expect(
            second.locator('select[name="versionIsMinor"] option[value="true"]')
        ).toBeDisabled();
        await expect(second.locator('select[name="versionIsMinor"]')).toHaveValue('false');
        await pub.confirmVersionDialog(second);
        await expect(pub.versionMenuItem(`${AO} 1.0`)).toBeVisible({
            timeout: 30_000,
        });

        // A major version in a stage that has versions: "Version of
        // Record" kept and "Major Revision" chosen → "Version of Record
        // 2.0".
        const third = await pub.openCreateVersionDialog();
        await third.locator('select[name="versionStage"]').selectOption('VoR');
        await third.locator('select[name="versionIsMinor"]').selectOption('false');
        await expect(third.locator('select[name="versionIsMinor"]')).toHaveValue('false');
        await pub.confirmVersionDialog(third);
        await expect(pub.versionMenuItem('Version of Record 2.0')).toBeVisible({
            timeout: 30_000,
        });

        // The review round: a "Published Manuscript Under Review" version;
        // on it the publish button (reading "Publish" on this published
        // submission, Rule 2) opens the panel, whose "Associated review
        // round" picker arrives at "Select a review round" with the
        // submission's round listed greyed (it belongs to the version it
        // was opened for); Confirm with the issue fields as they arrive:
        // the window lists the PMUR refusal with no confirm button.
        const fourth = await pub.openCreateVersionDialog();
        await fourth.locator('select[name="versionStage"]').selectOption('PMUR');
        await expect(
            fourth.locator('select[name="versionIsMinor"] option[value="true"]')
        ).toBeDisabled();
        await pub.confirmVersionDialog(fourth);
        await pub.openVersionEntry('Published Manuscript Under Review 1.0', 'Title & Abstract');
        await pub.expectStatus('Unpublished');
        const panel = await pub.openPublishPanel();
        await expect(panel.locator('select[name="versionStage"]')).toHaveValue('PMUR');
        const picker = pub.reviewRoundPicker(panel);
        await expect(picker).toHaveText('Select a review round', {timeout: 30_000});
        const options = await pub.openReviewRoundOptions(panel);
        await expect(options).toHaveCount(1);
        await expect(options.first()).toHaveText(/Round 1 — opened \d{4}-\d{2}-\d{2}/);
        await expect(options.first()).toBeDisabled();
        await pub.closeReviewRoundOptions();
        await expect(picker).toHaveText('Select a review round');
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const refusal = pub.refusalWindow();
        await expect(refusal.getByText(PMUR_REFUSAL)).toBeVisible({timeout: 30_000});
        await expect(refusal.getByRole('button', {name: 'Publish', exact: true})).toHaveCount(0);
        await expect(
            refusal.getByRole('button', {name: 'Schedule For Publication', exact: true})
        ).toHaveCount(0);
        await pub.closeWindow(refusal);
        await pub.expectStatus('Unpublished');

        // Control: on the version the round was opened for (the second
        // submission's own, still unpublished), the panel's picker arrives
        // pre-filled with "Round 1 — opened {date}"; choosing "Published
        // Manuscript Under Review" and leaving the round as it arrives
        // reaches "All publication requirements have been met." and its
        // "Publish"; close that window without confirming.
        await pub.gotoWorkflow(control.submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Unscheduled');
        const controlPanel = await pub.openPublishPanel();
        await expect(pub.reviewRoundPicker(controlPanel)).toHaveText(
            /Round 1 — opened \d{4}-\d{2}-\d{2}/,
            {timeout: 30_000}
        );
        await controlPanel.locator('select[name="versionStage"]').selectOption('PMUR');
        await controlPanel.locator('select[name="versionIsMinor"]').selectOption('false');
        await expect(pub.reviewRoundPicker(controlPanel)).toHaveText(/Round 1 — opened/);
        await controlPanel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const allMet = pub.confirmationDialog('All publication requirements have been met.');
        await expect(
            allMet.getByText('Published Manuscript Under Review 1.0').first()
        ).toBeVisible({timeout: 30_000});
        await expect(allMet.getByRole('button', {name: 'Publish', exact: true})).toBeVisible();
        await expect(allMet.getByText(PMUR_REFUSAL)).toHaveCount(0);
        await pub.closeWindow(allMet);
        await pub.expectStatus('Unpublished');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toHaveCount(0);
    });

    test('S7: the version list and the author\'s view', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            published: true,
        });

        // Two versions: the published 1.0 and an unpublished 1.1.
        const managerPage = await (await asUser(manager)).newPage();
        const managerPub = new PublishScreen(managerPage, tag);
        await managerPub.gotoWorkflow(submissionId);
        const dialog = await managerPub.openCreateVersionDialog();
        await managerPub.confirmVersionDialog(dialog);
        await expect(
            managerPub.versionMenuItem('Version of Record 1.1')
        ).toBeVisible({timeout: 30_000});

        // The author's tracking view lists every version by name; each
        // page heads with the status readout.
        const authorPage = await (await asUser(author)).newPage();
        const authorPub = new PublishScreen(authorPage, tag);
        await authorPub.gotoWorkflow(submissionId, {author: true});
        await expect(
            authorPub.versionMenuItem('Version of Record 1.0')
        ).toBeVisible({timeout: 30_000});
        await expect(
            authorPub.versionMenuItem('Version of Record 1.1')
        ).toBeVisible();
        await authorPub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await authorPub.expectStatus('Unpublished');
        await authorPub.openVersionEntry('Version of Record 1.0', 'Title & Abstract');
        await authorPub.expectStatus('Published');

        // No publish, unpublish or Create-New-Version control anywhere in
        // the author's view (positive control below: the manager's view of
        // the same submission offers Unpublish and Create New Version).
        await expect(
            authorPage.getByRole('button', {name: 'Unpublish', exact: true})
        ).toHaveCount(0);
        await expect(
            authorPage.getByRole('button', {name: 'Publish', exact: true})
        ).toHaveCount(0);
        await expect(
            authorPage.getByRole('button', {name: 'Schedule For Publication', exact: true})
        ).toHaveCount(0);
        await expect(
            authorPage.getByRole('link', {name: 'Create New Version', exact: true})
        ).toHaveCount(0);

        // Control: the Journal Manager, opening the unpublished "Version of
        // Record 1.1" the Author read without controls, is offered the
        // publish button there ("Publish": the submission counts as
        // published, Rule 2), and "Create New Version"; the published 1.0
        // offers "Unpublish".
        await managerPub.gotoWorkflow(submissionId);
        await managerPub.openVersionEntry('Version of Record 1.1', 'Title & Abstract');
        await managerPub.expectStatus('Unpublished');
        await expect(managerPub.publishButton()).toHaveText('Publish', {timeout: 30_000});
        await expect(
            managerPage.getByRole('link', {name: 'Create New Version', exact: true})
        ).toBeVisible();
        await managerPub.openVersionEntry('Version of Record 1.0', 'Title & Abstract');
        await expect(
            managerPub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toBeVisible({timeout: 30_000});
    });

    test('S8: roles without the controls', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, [
            {
                username: `${tag}se`,
                givenName: 'Sena',
                familyName: 'Sectioneditor',
                email: `${tag}se@mail.test`,
                roles: ['sectionEditor'],
            },
            {
                username: `${tag}le`,
                givenName: 'Lena',
                familyName: 'Layouteditor',
                email: `${tag}le@mail.test`,
                roles: ['layoutEditor'],
            },
        ]);
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            decisions: ['skipExternalReview', 'sendToProduction'],
            participants: [
                {username: `${tag}se`, role: 'sectionEditor'},
                {username: `${tag}le`, role: 'layoutEditor'},
            ],
        });

        // An assigned Section Editor and an assigned Assistant: the
        // Publication pages render (status readout as positive control)
        // but carry no publish controls; the Production stage view still
        // shows them a "Schedule For Publication" button that only lands
        // back on the Publication area.
        for (const username of [`${tag}se`, `${tag}le`]) {
            const rolePage = await (await asUser(username)).newPage();
            const rolePub = new PublishScreen(rolePage, tag);
            await rolePub.gotoWorkflow(submissionId);
            await expect(
                rolePage.getByRole('heading', {name: 'Workflow: Production'})
            ).toBeVisible({timeout: 30_000});
            const shortcut = rolePage
                .locator('[data-cy="workflow-action-items"]')
                .getByRole('button', {name: 'Schedule For Publication', exact: true});
            await expect(shortcut).toBeVisible({timeout: 30_000});
            await shortcut.click();
            await expect(
                rolePage.getByRole('heading', {name: 'Publication: Title & Abstract'})
            ).toBeVisible({timeout: 30_000});
            // Landed on the Publication area: no panel opened …
            await expect(rolePage.getByText('Review Publishing Details')).toHaveCount(0);
            // … the readout is there, the controls are not.
            await rolePub.expectStatus('Unscheduled');
            await expect(rolePub.rightControls()).toHaveCount(0);
            await expect(
                rolePage.getByRole('link', {name: 'Create New Version', exact: true})
            ).toHaveCount(0);
        }

        // Positive control: the manager's same Publication page offers the
        // publish button and the Create New Version item.
        const managerPage = await (await asUser(manager)).newPage();
        const managerPub = new PublishScreen(managerPage, tag);
        await managerPub.gotoWorkflow(submissionId);
        await managerPub.openEntry('Title & Abstract');
        await expect(managerPub.publishButton()).toBeVisible({timeout: 30_000});
        await expect(
            managerPage.getByRole('link', {name: 'Create New Version', exact: true})
        ).toBeVisible();
    });

    test('S9: unschedule a scheduled version', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s9', testInfo);
        // Scheduled state seeded on publicknowledge: publishing into the
        // seeded, still-unpublished issue Vol. 2 No. 1 (2015) lands as
        // "Scheduled" (the issue itself stays untouched); a second, plainly
        // published submission is the control's.
        const [{submissionId}, published] = await Promise.all([
            ojsApi.createSubmission({
                tag,
                context: JOURNAL,
                submitter: 'author.alex',
                title: `Submission ${tag}`,
                decisions: ['skipExternalReview', 'sendToProduction'],
                published: true,
                issue: {volume: 2, number: 1, year: 2015},
            }),
            ojsApi.createSubmission({
                tag: `${tag}p`,
                context: JOURNAL,
                submitter: 'author.alex',
                title: `Submission ${tag}p`,
                published: true,
            }),
        ]);

        const managerPage = await (await asUser('manager.maya')).newPage();
        const pub = new PublishScreen(managerPage, JOURNAL);
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Scheduled');

        // The button offered is "Unschedule" (no publish button on a
        // scheduled version); its red dialog asks the scheduled wording.
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unschedule', exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(pub.publishButton()).toHaveCount(0);
        await pub.unschedule();
        await pub.expectStatus('Unscheduled');

        // The Activity Log adds the unpublish line (no unschedule wording
        // exists).
        const log = await pub.openActivityLog();
        await expect(
            log.getByRole('row').filter({hasText: 'The submission was unpublished.'}).first()
        ).toBeVisible({timeout: 30_000});
        await log.getByRole('button', {name: 'Close', exact: true}).first().click();

        // Control: on a published version the same place offers
        // "Unpublish" instead.
        await pub.gotoWorkflow(published.submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Published');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unschedule', exact: true})
        ).toHaveCount(0);
    });

    test('S10: republish with what was kept', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s10', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        // The article to publish, and a second one in Production for the
        // control's first panel (fn-s10).
        const [{submissionId}, second] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
            }),
            ojsApi.createSubmission({
                tag: `${tag}c`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}c`,
                decisions: ['skipExternalReview', 'sendToProduction'],
            }),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await createIssue(managerPage, tag, {
            volume: '9',
            number: '9',
            year: '2099',
            title: 'Future issue 2099',
        });

        // Control: on the journal whose only issue is a future one, the
        // second article's "Schedule For Publication" opens "Review
        // Publishing Details" with no Publication Stage chosen and no
        // "Issue Assignment" checked, read before any pick (Rule 3;
        // Fields; the panel open is bounded by its status fetch, the
        // radios' presence being the positive control); "Cancel" closes it.
        await pub.gotoWorkflow(second.submissionId);
        await pub.openEntry('Title & Abstract');
        const firstPanel = await pub.openPublishPanelExpectingIssueFields();
        await expect(firstPanel.locator('select[name="versionStage"]')).toHaveValue('');
        await expect(firstPanel.locator('input[name="assignment"]').first()).toBeVisible();
        await expect(firstPanel.locator('input[name="assignment"]:checked')).toHaveCount(0);
        await pub.cancelPanel(firstPanel);
        await expect(pub.publishPanel()).toBeHidden({timeout: 30_000});

        // Publish as continuous publication into the future issue with
        // "Version of Record (VoR)". This first publish stamps today
        // (Rule 8), read below on Publication Settings.
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        const panel = await pub.openPublishPanelExpectingIssueFields();
        await pub.fillVersionDetails(panel);
        const continuous = panel.getByRole('radio', {
            name: 'Assign To Future Issue and Publish Immediately',
        });
        await expect(continuous).toBeVisible({timeout: 30_000});
        await continuous.check();
        await pub.selectIssueOption(panel, /Vol\. 9 No\. 9 \(2099\)/);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmation = pub.confirmationDialog(
            'published immediately as continuous publication'
        );
        await pub.confirmPublish(confirmation, 'Publish');
        await pub.expectStatus('Published');
        expect(await readerStatus(page, tag, submissionId)).toBe(200);

        // Unpublish while the issue is still unpublished.
        await pub.unpublish();
        await pub.expectStatus('Unscheduled');
        expect(await readerStatus(page, tag, submissionId)).toBe(404);

        // The entry page: the issue choice and the publication date (today)
        // are still filled; "2030/01/01" is refused with the format
        // message and the kept date stands.
        await pub.openEntry('Publication Settings');
        await expect(
            managerPage.getByRole('radio', {
                name: 'Assign To Future Issue and Publish Immediately',
            })
        ).toBeChecked({timeout: 30_000});
        await expect(
            managerPage.locator('select[name="issueId"] option:checked')
        ).toHaveText(/Vol\. 9 No\. 9 \(2099\)/, {timeout: 30_000});
        await expect(pub.datePublishedInput()).toHaveValue(/^\d{4}-\d{2}-\d{2}$/, {timeout: 30_000});
        const stamped = await pub.datePublishedInput().inputValue();
        expect(todays()).toContain(stamped);
        await pub.datePublishedInput().fill('2030/01/01');
        await pub.saveButton().click();
        await expect(pub.fieldError(DATE_FORMAT)).toBeVisible({timeout: 30_000});
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Publication Settings');
        await expect(pub.datePublishedInput()).toHaveValue(stamped, {timeout: 30_000});

        // The publish button again: "Review Publishing Details" reopens with
        // "Version of Record (VoR)" still in Publication Stage and the kept
        // choice, "Assign To Future Issue and Publish Immediately" with its
        // issue, pre-checked; confirmed untouched, the window names the
        // kept issue outcome, and the choice decides again — straight back
        // to "Published".
        await pub.openEntry('Title & Abstract');
        const panel2 = await pub.openPublishPanelExpectingIssueFields();
        await expect(panel2.locator('select[name="versionStage"]')).toHaveValue('VoR');
        await expect(
            panel2.locator('select[name="versionStage"] option:checked')
        ).toHaveText('Version of Record (VoR)');
        await expect(
            panel2.getByRole('radio', {
                name: 'Assign To Future Issue and Publish Immediately',
            })
        ).toBeChecked({timeout: 30_000});
        await expect(
            panel2.locator('select[name="issueId"] option:checked')
        ).toHaveText(/Vol\. 9 No\. 9 \(2099\)/);
        await panel2.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmation2 = pub.confirmationDialog(
            'published immediately as continuous publication'
        );
        await expect(
            confirmation2.getByText(
                /published immediately as continuous publication even though it is assigned to .*Vol\. 9 No\. 9 \(2099\).* which is not published yet/
            )
        ).toBeVisible({timeout: 30_000});
        await pub.confirmPublish(confirmation2, 'Publish');
        await pub.expectStatus('Published');
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await pub.openEntry('Publication Settings');
        await expect(pub.datePublishedInput()).toHaveValue(stamped, {timeout: 30_000});

        // The issue is still listed under Issues › Future Issues,
        // unpublished, and not under Back Issues (whose empty grid is read
        // once drawn).
        const future = await openIssuesTab(managerPage, tag, 'Future Issues');
        await expect(
            future.locator('tr.gridRow').filter({hasText: 'Vol. 9 No. 9 (2099)'})
        ).toHaveCount(1, {timeout: 30_000});
        const back = await openIssuesTab(managerPage, tag, 'Back Issues');
        await expect(back.getByText('No Items')).toBeVisible({timeout: 30_000});
        await expect(back.locator('tr.gridRow').filter({hasText: 'Vol. 9 No. 9 (2099)'})).toHaveCount(0);
    });

    test('S11: schedule into a future issue', async ({asUser, ojsApi, page, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const authorEmail = `${tag}au@mail.test`;
        // The article to schedule, and a second one by the same Author for
        // the mailbox control (published immediately below).
        const [{submissionId}, control] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
            }),
            ojsApi.createSubmission({
                tag: `${tag}p`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}p`,
            }),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        // A published back issue alongside the future issue: on a journal
        // with no published issues the Publication Settings page's FIRST
        // assignment pick falls into OJS2's trap too (probed 2026-08-29:
        // the saved "Schedule Only" comes back as "Publish Immediately"),
        // so this test runs on the journal shape the scenario's Given
        // holds and leaves the 🐞 unasserted.
        await createIssue(managerPage, tag, {
            volume: '1',
            number: '1',
            year: '2020',
            title: 'Back issue 2020',
        });
        await publishIssue(managerPage, 'Vol. 1 No. 1 (2020)');
        await createIssue(managerPage, tag, {
            volume: '9',
            number: '9',
            year: '2099',
            title: 'Future issue 2099',
        });

        // Publication Settings: the arrival and its refused first save,
        // then "Assign To Future Issue and Schedule Only" plus the issue,
        // saved.
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Publication Settings');
        const scheduleOnlyOnPage = managerPage.getByRole('radio', {
            name: 'Assign To Future Issue and Schedule Only',
        });
        await expect(scheduleOnlyOnPage).toBeVisible({timeout: 30_000});
        // The page arrives on "Assign To Current/Back Issue" with "Issue"
        // empty, so a first save with only "Pages" typed is refused in the
        // page: no publications write leaves the browser (Fields).
        await expect(
            managerPage.getByRole('radio', {name: 'Assign To Current/Back Issue'})
        ).toBeChecked({timeout: 30_000});
        await expect(managerPage.locator('select[name="issueId"]')).toHaveValue('');
        await managerPage.getByLabel('Pages', {exact: true}).fill('11-22');
        const sent = await pub.saveRefusedInPlace(pub.fieldError('This field is required.'));
        expect(sent).toBe(0);
        await expect(managerPage.getByText('Please correct one error.')).toBeVisible();
        // Content-verified save (the U40 S4 idiom): a late async publication
        // refresh can remount the form after the picks, so the save POSTs
        // the OLD assignment (200 + toast, stale DB) and the panel below
        // then opens with the radio unchecked (CI 2026-08-30 and
        // 2026-09-01, retries exhausted). Each bounded attempt redoes
        // radio+issue and passes only when the save response's publication
        // JSON holds the scheduled status and an issue.
        await expect(async () => {
            await scheduleOnlyOnPage.check();
            await pub.selectIssueOption(managerPage, /Vol\. 9 No\. 9 \(2099\)/);
            const saved = waitForPublicationSave(managerPage);
            await pub.saveButton().click();
            const publication = await (await saved).json();
            // 7 = Publication::STATUS_READY_TO_SCHEDULE — what the
            // "Schedule Only" choice commits (IssueAssignment enum).
            expect(publication.status).toBe(7);
            expect(publication.issueId).toBeTruthy();
            // The page shows "Saved" (Fields; the form's footer note lasts
            // five seconds, so it is read with the save it follows).
            await expect(
                managerPage.locator('[role="status"]').filter({hasText: 'Saved'}).first()
            ).toBeVisible({timeout: 5_000});
        }).toPass({intervals: [1_000, 2_000], timeout: 90_000});

        // "Schedule For Publication": the panel opens (no Publication
        // Stage saved yet) with the saved choice pre-checked and its
        // issue pre-picked; fill the remaining required fields and
        // Confirm. The workflow is reloaded first: opening the panel
        // straight after the save races the store's async publication
        // refresh (app-changes row 9 family) and the panel's issue select
        // then never receives the saved issue. The issue assertion also
        // bounds the panel's async issue-options load — an earlier
        // Confirm is refused client-side while the select is still empty.
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        const panel = await pub.openPublishPanelExpectingIssueFields();
        await expect(
            panel.getByRole('radio', {
                name: 'Assign To Future Issue and Schedule Only',
            })
        ).toBeChecked({timeout: 30_000});
        await expect(
            panel.locator('select[name="issueId"] option:checked')
        ).toHaveText(/Vol\. 9 No\. 9 \(2099\)/, {timeout: 30_000});
        await pub.fillVersionDetails(panel);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();

        // The window promises publication when the issue is published and
        // its button reads "Schedule For Publication".
        const confirmation = pub.confirmationDialog('This will be published when');
        await expect(
            confirmation.getByText(/This will be published when .*Vol\. 9 No\. 9 \(2099\)/)
        ).toBeVisible({timeout: 30_000});
        await pub.confirmPublish(confirmation, 'Schedule For Publication');

        // "Status: Scheduled", the reader page stays down, and the
        // dashboard lists it under "Scheduled for publication".
        await pub.expectStatus('Scheduled');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unschedule', exact: true})
        ).toBeVisible({timeout: 30_000});
        expect(await readerStatus(page, tag, submissionId)).toBe(404);

        // Nothing stamped: Publication Settings' "Publication Date" is
        // still empty (its issue choice, saved above, is the positive
        // control of the read).
        await pub.openEntry('Publication Settings');
        await expect(
            managerPage.locator('select[name="issueId"] option:checked')
        ).toHaveText(/Vol\. 9 No\. 9 \(2099\)/, {timeout: 30_000});
        await expect(pub.datePublishedInput()).toHaveValue('');

        // The Activity Log adds "The submission was scheduled for
        // publication."
        const log = await pub.openActivityLog();
        await expect(
            log
                .getByRole('row')
                .filter({hasText: 'The submission was scheduled for publication.'})
                .first()
        ).toBeVisible({timeout: 30_000});
        await log.getByRole('button', {name: 'Close', exact: true}).first().click();

        const dash = new EditorialDashboardPage(managerPage, tag);
        await dash.goto();
        await dash.openView('Scheduled for publication');
        const row = await dash.findRowByTag(`${tag}s`);
        await expect(row).toContainText(`Submission ${tag}s`);

        // Nothing sent: the Author's Tasks hold no notice (the grid reads
        // "No Items"; S1 read the notice the same way), and no
        // "Publication Published" email arrives for the scheduled article,
        // bounded by the same Author's "Publication Published" for a
        // second article the test publishes immediately (S1's immediate
        // publish stamped, sent and filed the same way).
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasks = await openTasks(authorPage);
        await expect(tasks.getByText('No Items').first()).toBeVisible({timeout: 30_000});
        await expect(publishedNoticeRows(tasks, `Submission ${tag}s`)).toHaveCount(0);
        const controlMail = await publishControl(pub, pkpMail, {
            submissionId: control.submissionId,
            to: authorEmail,
            title: `Submission ${tag}p`,
        });
        expect(controlMail.Subject).toBe('Publication Published');
        expect(
            await pkpMail.count({
                to: authorEmail,
                subject: 'Publication Published',
                contains: `Submission ${tag}s`,
            })
        ).toBe(0);
    });

    test('S12: continuous publication warns and publishes; publishing the issue releases the scheduled article', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s12', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const seed = (suffix) =>
            ojsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}${suffix}`,
            });
        const [continuousSub, scheduledSub, issuelessSub, lateSub] = await Promise.all([
            seed('a'),
            seed('b'),
            seed('c'),
            seed('d'),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await createIssue(managerPage, tag, {
            volume: '9',
            number: '9',
            year: '2099',
            title: 'Future issue 2099',
        });

        // Schedule one article into the future issue through the
        // Publication-Settings-first route (the panel's direct first
        // pick is OJS2's 🐞 — untested) …
        await pub.gotoWorkflow(scheduledSub.submissionId);
        await pub.scheduleToFutureIssue(/Vol\. 9 No\. 9 \(2099\)/);
        await pub.expectStatus('Scheduled');
        expect(await readerStatus(page, tag, scheduledSub.submissionId)).toBe(404);

        // … and publish the other immediately as continuous publication:
        // the window spells out that the issue is not published yet.
        // Control for the last leg: with the future issue unpublished the
        // panel offers both "Future Issue" choices.
        await pub.gotoWorkflow(continuousSub.submissionId);
        await pub.openEntry('Title & Abstract');
        const panelA = await pub.openPublishPanelExpectingIssueFields();
        await pub.fillVersionDetails(panelA);
        await expect(panelA.getByRole('radio', {name: /Future Issue/})).toHaveCount(2);
        await expect(
            panelA.getByRole('radio', {name: 'Assign To Future Issue and Schedule Only'})
        ).toBeVisible();
        const continuous = panelA.getByRole('radio', {
            name: 'Assign To Future Issue and Publish Immediately',
        });
        await expect(continuous).toBeVisible({timeout: 30_000});
        await continuous.check();
        await pub.selectIssueOption(panelA, /Vol\. 9 No\. 9 \(2099\)/);
        await panelA.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmation = pub.confirmationDialog(
            'published immediately as continuous publication'
        );
        await expect(
            confirmation.getByText(/even though it is assigned to .*Vol\. 9 No\. 9 \(2099\).* which is not published yet/)
        ).toBeVisible({timeout: 30_000});
        await pub.confirmPublish(confirmation, 'Publish');
        await pub.expectStatus('Published');

        // Live at once, listed with its still-unpublished issue.
        expect(await readerStatus(page, tag, continuousSub.submissionId)).toBe(200);
        await expect(page.locator('.item.issue')).toContainText(
            'Vol. 9 No. 9 (2099)',
            {timeout: 30_000}
        );

        // "Don't Assign To An Issue" on the second: the window reads the
        // issue-less sentence; the reader page is live at once.
        await pub.gotoWorkflow(issuelessSub.submissionId);
        await pub.openEntry('Title & Abstract');
        const panelC = await pub.openPublishPanelExpectingIssueFields();
        await pub.fillVersionDetails(panelC);
        const dontAssign = panelC.getByRole('radio', {name: "Don't Assign To An Issue"});
        await expect(dontAssign).toBeVisible({timeout: 30_000});
        await dontAssign.check();
        await panelC.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmationC = pub.confirmationDialog(
            'published immediately without any issue association'
        );
        await expect(
            confirmationC.getByText('All publication requirements have been met.')
        ).toBeVisible({timeout: 30_000});
        await pub.confirmPublish(confirmationC, 'Publish');
        await pub.expectStatus('Published');
        expect(await readerStatus(page, tag, issuelessSub.submissionId)).toBe(200);
        await expect(page.locator('.item.issue .title')).toHaveCount(0);

        // Publishing the issue (an Issues act) releases the scheduled
        // article.
        await managerPage.goto(`/index.php/${tag}/manageIssues`);
        await publishIssue(managerPage, 'Vol. 9 No. 9 (2099)');
        await pub.gotoWorkflow(scheduledSub.submissionId);
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Published');
        expect(await readerStatus(page, tag, scheduledSub.submissionId)).toBe(200);

        // No future issue left: the third submission's panel offers no
        // "Future Issue" choice, only "Don't Assign To An Issue" and
        // "Assign To Current/Back Issue".
        await pub.gotoWorkflow(lateSub.submissionId);
        await pub.openEntry('Title & Abstract');
        const panelD = await pub.openPublishPanelExpectingIssueFields();
        await pub.awaitAssignmentPreselected(panelD);
        await expect(panelD.getByRole('radio', {name: /Future Issue/})).toHaveCount(0);
        await expect(panelD.locator('input[name="assignment"]')).toHaveCount(2);
        await expect(
            panelD.getByRole('radio', {name: "Don't Assign To An Issue"})
        ).toBeVisible();
        await expect(
            panelD.getByRole('radio', {name: 'Assign To Current/Back Issue'})
        ).toBeVisible();
        await pub.cancelPanel(panelD);
    });

    test('S13: no issues, no choices', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s13', testInfo);
        // A journal with no issues whose settings require a plain language
        // summary (fn-s13), and a submission without one.
        const {manager, author} = await seedJournal(ojsApi, tag, [], {
            metadata: {plainLanguageSummary: 'require'},
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
        });

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');

        // The panel shows no Issue Assignment at all (positive control:
        // its version fields are there; the issueless confirmation window
        // below proves the flow took the no-issue path).
        const panel = await pub.openPublishPanel();
        await pub.fillVersionDetails(panel);
        await expect(panel.locator('input[name="assignment"]')).toHaveCount(0);
        await expect(panel.getByText('Issue Assignment')).toHaveCount(0);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const confirmation = pub.confirmationDialog(
            'published immediately without any issue association'
        );
        await expect(
            confirmation.getByText('All publication requirements have been met.')
        ).toBeVisible({timeout: 30_000});
        await pub.confirmPublish(confirmation, 'Publish');

        // Published immediately, issueless: live reader page with no
        // issue block.
        await pub.expectStatus('Published');
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(
            page.getByRole('heading', {name: `Submission ${tag}s`})
        ).toBeVisible({timeout: 30_000});
        await expect(page.locator('.item.issue .title')).toHaveCount(0);

        // The required summary: nothing on the way checked it (the panel's
        // Confirm above reached the window like any other), and the
        // published version carries none — its Title & Abstract page marks
        // "Plain Language Summary" required (the journal's setting, the
        // positive control) over an empty box (OJS6; Rule 4).
        await pub.openEntry('Title & Abstract');
        const summaryLabel = managerPage.locator(
            'label[for="titleAbstract-plainLanguageSummary-control-en"]'
        );
        await expect(summaryLabel).toContainText('Plain Language Summary', {timeout: 30_000});
        await expect(summaryLabel.locator('.pkpFormFieldLabel__required')).toHaveCount(1);
        expect(await pub.richTextContent('titleAbstract-plainLanguageSummary-control-en')).toBe('');

        // Control: once the journal has an issue, the same panel (on a
        // second submission) carries the "Issue Assignment" choices.
        const second = await ojsApi.createSubmission({
            tag: `${tag}c`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}c`,
        });
        await createIssue(managerPage, tag, {
            volume: '9',
            number: '9',
            year: '2099',
            title: 'Future issue 2099',
        });
        await pub.gotoWorkflow(second.submissionId);
        await pub.openEntry('Title & Abstract');
        const controlPanel = await pub.openPublishPanelExpectingIssueFields();
        await expect(controlPanel.getByText('Issue Assignment')).toBeVisible({timeout: 30_000});
        await expect(controlPanel.locator('input[name="assignment"]')).not.toHaveCount(0);
        await pub.cancelPanel(controlPanel);
    });

    test('S17: a submission still in Review already offers the publish button', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s17', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, [reviewerUser(tag)]);
        const [inReview, inProduction] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}r`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}r`,
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: `${tag}rv`, status: 'accepted'}]}],
            }),
            ojsApi.createSubmission({
                tag: `${tag}p`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}p`,
                decisions: ['skipExternalReview', 'sendToProduction'],
            }),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);

        // The Publication area in Review: the top right already offers
        // "Schedule For Publication" (left unpressed) and no "Preview"
        // among the publishing controls; nor does the workflow window's
        // header offer one on this submission (what the tip shows; the
        // scenario's header sentence is returned as a finding).
        await pub.gotoWorkflow(inReview.submissionId);
        await expect(
            managerPage.getByRole('heading', {name: 'Workflow: Review'})
        ).toBeVisible({timeout: 30_000});
        await pub.openEntry('Title & Abstract');
        await pub.expectStatus('Unscheduled');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Schedule For Publication', exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(pub.rightControls().getByRole('button')).toHaveCount(1);
        await expect(pub.previewButton()).toHaveCount(0);
        await expect(pub.previewButtons()).toHaveCount(0);

        // Control: the Production-stage submission's Publication area
        // offers the same publish button with "Preview" beside it, and the
        // window's header carries its own, separate Preview.
        await pub.gotoWorkflow(inProduction.submissionId);
        await expect(
            managerPage.getByRole('heading', {name: 'Workflow: Production'})
        ).toBeVisible({timeout: 30_000});
        await pub.openEntry('Title & Abstract');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Schedule For Publication', exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(pub.previewButton()).toBeVisible();
        await expect(pub.rightControls().getByRole('button')).toHaveCount(2);
        await expect(pub.previewButtons()).toHaveCount(2);
    });

    test('S18: "Send to Text Editor" only on Word files', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s18', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag);
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            decisions: ['skipExternalReview', 'sendToProduction'],
        });

        // Seeded submissions carry no files: both are uploaded through the
        // "Production Ready Files" list's own upload control.
        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);
        await pub.gotoWorkflow(submissionId);
        await expect(
            managerPage.getByRole('heading', {name: 'Workflow: Production'})
        ).toBeVisible({timeout: 30_000});
        await expect(pub.productionReadyFiles().getByText('No Items')).toBeVisible({
            timeout: 30_000,
        });
        await pub.uploadProductionReadyFile(path.join(FIXTURES, 'article.docx'), 'article.docx');
        await pub.uploadProductionReadyFile(path.join(FIXTURES, 'notes.md'), 'notes.md');

        // The Word row's "More Actions" offers "Send to Text Editor"; its
        // dialog asks which version, "Create New Version" first, then each
        // existing version, none selected as it opens; "Cancel" leaves the
        // file where it is.
        const docxItems = await pub.openProductionReadyFileMenu('article.docx');
        await expect(docxItems).toHaveCount(4);
        for (const item of ['Send to Text Editor', 'Update File Details', 'More Information', 'Delete']) {
            await expect(menuItem(managerPage, item), item).toHaveCount(1);
        }
        await managerPage.getByRole('menuitem', {name: 'Send to Text Editor', exact: true}).click();
        const dialog = pub.sendToTextEditorDialog();
        await expect(
            dialog.getByText('To which version would you like to send this file?')
        ).toBeVisible({timeout: 30_000});
        const picker = pub.sendToVersionPicker(dialog);
        await expect(picker.locator('option').first()).toHaveText('Create New Version');
        await expect(picker.locator('option')).toHaveCount(2);
        await expect(picker.locator('option').nth(1)).toHaveText(/^Unassigned version \(\d{4}-\d{2}-\d{2}\)$/);
        await expect(picker).toHaveValue('');
        await expect(dialog.getByRole('button', {name: 'Confirm', exact: true})).toBeVisible();
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toBeHidden({timeout: 30_000});
        await expect(pub.productionReadyFileRow('article.docx')).toBeVisible();
        await expect(pub.productionReadyFileRow('notes.md')).toBeVisible();
        await expect(
            pub.productionReadyFiles().getByRole('row').filter({hasText: /article\.docx|notes\.md/})
        ).toHaveCount(2);

        // Control: the Markdown row's "More Actions" offers "Update File
        // Details", "More Information" and "Delete" (the positive control
        // of the read) and no "Send to Text Editor": only a Word file is
        // offered it.
        const mdItems = await pub.openProductionReadyFileMenu('notes.md');
        for (const item of ['Update File Details', 'More Information', 'Delete']) {
            await expect(menuItem(managerPage, item), item).toHaveCount(1);
        }
        await expect(mdItems).toHaveCount(3);
        await expect(menuItem(managerPage, 'Send to Text Editor')).toHaveCount(0);
        await pub.closeMenu();
    });

    test('S19: an unauthenticated ORCID iD warns, and the publish goes through', async ({asUser, ojsApi, page}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s19', testInfo);
        // A scratch journal with ORCID enabled (the default Public Sandbox
        // API, dummy credentials) and no issues; two submissions in
        // Production, the first's contributor holding an unauthenticated
        // iD, the second's none (fn-s19).
        const {manager, author} = await seedJournal(ojsApi, tag, [], {orcid: {enabled: true}});
        const [{submissionId}, second] = await Promise.all([
            ojsApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}s`,
                decisions: ['skipExternalReview', 'sendToProduction'],
                author: {orcid: EXAMPLE_ORCID, orcidIsVerified: false},
            }),
            ojsApi.createSubmission({
                tag: `${tag}c`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}c`,
                decisions: ['skipExternalReview', 'sendToProduction'],
            }),
        ]);

        const managerPage = await (await asUser(manager)).newPage();
        const pub = new PublishScreen(managerPage, tag);

        // "Review Publishing Details": the panel shows no "Issue
        // Assignment" (positive control: its version selects are there);
        // "Version of Record" and "Major Revision", Confirm.
        await pub.gotoWorkflow(submissionId);
        await pub.openEntry('Title & Abstract');
        const panel = await pub.openPublishPanel();
        await expect(panel.locator('select[name="versionStage"]')).toBeVisible();
        await expect(pub.issueAssignmentGroup(panel)).toHaveCount(0);
        await expect(panel.locator('input[name="assignment"]')).toHaveCount(0);
        await pub.fillVersionDetails(panel);
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();

        // The warning: the window lists the unauthenticated-iD line under
        // its heading, and under the list still shows the all-met text and
        // its "Publish" button (Rule 4).
        const confirmation = pub.confirmationDialog('Are you sure you want to publish this?');
        await expect(confirmation.getByText(ORCID_WARNING_HEAD)).toBeVisible({timeout: 30_000});
        await expect(confirmation.getByText(ORCID_WARNING)).toBeVisible();
        await expect(
            confirmation.getByText('All publication requirements have been met.')
        ).toBeVisible();
        await expect(
            confirmation.getByRole('button', {name: 'Publish', exact: true})
        ).toBeVisible();
        await expect(
            confirmation.getByText('The following requirements must be met before this can be published.')
        ).toHaveCount(0);

        // Published: the window closes, the head reads "Status: Published"
        // with "Unpublish", no notice repeats the warning, and the reader
        // page is live.
        await pub.confirmPublish(confirmation, 'Publish');
        await expect(confirmation).toHaveCount(0, {timeout: 30_000});
        await pub.expectStatus('Published');
        await expect(
            pub.rightControls().getByRole('button', {name: 'Unpublish', exact: true})
        ).toBeVisible({timeout: 30_000});
        await expect(managerPage.getByText(ORCID_WARNING)).toHaveCount(0);
        expect(await readerStatus(page, tag, submissionId)).toBe(200);
        await expect(
            page.getByRole('heading', {name: `Submission ${tag}s`})
        ).toBeVisible({timeout: 30_000});

        // Control: the second submission, taken the same way to its
        // confirmation window, shows no warning list (the all-met text and
        // "Publish" are the positive control of the read); closed unconfirmed.
        await pub.gotoWorkflow(second.submissionId);
        await pub.openEntry('Title & Abstract');
        const controlPanel = await pub.openPublishPanel();
        await pub.fillVersionDetails(controlPanel);
        await controlPanel.getByRole('button', {name: 'Confirm', exact: true}).click();
        const controlWindow = pub.confirmationDialog('Are you sure you want to publish this?');
        await expect(
            controlWindow.getByText('All publication requirements have been met.')
        ).toBeVisible({timeout: 30_000});
        await expect(
            controlWindow.getByRole('button', {name: 'Publish', exact: true})
        ).toBeVisible();
        await expect(controlWindow.getByText(ORCID_WARNING_HEAD)).toHaveCount(0);
        await expect(controlWindow.getByText(ORCID_WARNING)).toHaveCount(0);
        await pub.closeWindow(controlWindow);
    });
});
