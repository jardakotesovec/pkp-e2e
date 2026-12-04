// @ts-check
/**
 * @file playwright/tests/U29-review-setup-and-review-forms.spec.js
 *
 * Review setup & review forms — OMP suite, one test per canonical
 * scenario the spec runs on a press (S1–S8, S12 and S13 common; S9 and
 * S10 are the journal's, the "Reviewer Recommendations" tab being
 * journal-only; S11 is the preprint server's), in the press's own
 * context: Press Manager, monograph, External Review (the monograph is
 * seeded there through `skipInternalReview`), the two guideline boxes,
 * the three side tabs (S5 reads the press's tab list, with no "Reviewer
 * Recommendations" tab, OMP1) and a wizard step 3 with no
 * "Recommendation" list.
 * Spec: docs/specs/U29-review-setup-and-review-forms.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A1 🐞, A2 ❓, A3 ❓, A4 ❓, A5 🐞, A8 ❓, A9 🐞, A10 ❓, A16 🐞, A17 🐞, A19 🐞,
 *   A20 ❓, A21 🐞, OMP3 🐞.
 * - A6, A7, A11, A12, A14, A15: all on a journal's "Reviewer
 *   Recommendations", which a press does not have.
 * - OMP4 ✅ retired.
 *
 * Seeding: scenario endpoints only. S1–S8 and S13 run on their own scratch
 * press (`POST scenarios/context`, install defaults unless a `review` /
 * `reviewForms[]` passthrough key names the configured end) with throwaway
 * users whose addresses carry app + test (revu29s1ompw0…@mail.test) and
 * one seeded monograph in External Review round 1; S12 runs read-only on
 * the seeded press with the ready accounts. publicknowledge and the 18
 * seeded users are never changed (A1, A7). The reviewer side runs in its
 * own authenticated context (`asUser`), never a sign-out. Every absence is
 * a settled read paired with a positive control taken the same way (the
 * same window's other control, the same tab strip's other tabs); S1's
 * mailbox silence is bounded by a request email the test itself sends to
 * a spare reviewer (A8). No hard-coded waits (A5).
 */
const {test, expect} = require('../support/fixtures.js');
const {
    STATUS,
    openEditorial,
    minimumLine,
    expectRoundStatusOpensWith,
    roundStatusBox,
} = require('../pages/ReviewStagePages.js');
const {
    openAddReviewer,
    reviewerListEntry,
    selectButton,
    selectReviewerAndAwaitForm,
    reviewerRow,
    openEditReview,
    cancelEditReview,
    reviewTypeRadio,
    publicVisibilityBox,
    reviewFormSelect,
    reviewFormSelected,
    openReadReview,
    markReviewComplete,
    closeReadReview,
    reviewDetailsText,
    dateAltField,
    isoDate,
    daysFromNow,
} = require('../pages/ReviewerAssignmentPages.js');
const {
    PressReviewSettingsPage,
    DELETE_ITEM,
    PRESS_SIDE_TABS,
    LIBRARY_TAB,
    GUIDELINE_BOXES,
} = require('../pages/ReviewSettingsPages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {waitForJQueryIdle, pastLegacyModalCleanup} = require('../../../../shared/playwright/support/legacy.js');

const PK = 'publicknowledge';
const REFUSED_NOTICE =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';
const DEACTIVATE_FORM = 'Are you sure you wish to deactivate this review form? It will no longer be available for new review assignments.';
const ACTIVATE_FORM = "Are you sure you wish to activate this review form? Once it's assigned to a review you will no longer be able to deactivate it.";
const COPY_FORM = 'Are you sure you wish to create a copy of this review form?';
const DELETE_FORM = 'Are you sure you wish to delete this review form?';
const RADIO_TYPE = 'Radio buttons (you can only choose one)';
const TEXTAREA_TYPE = 'Extended text box';
const TEXTFIELD_TYPE = 'Single line text box';
const PUBLIC_BOX = 'Make reviewer comments publicly visible with published content';
const REMINDER_SLIDERS = [
    'Review Request Response - Before Due Date',
    'Review Request Response - After Due Date',
    'Review Submission - Before Due Date',
    'Review Submission - After Due Date',
];
const NONE_FORM = 'None / Free Form Review';
const ITEM_QUESTION_REQUIRED = 'A question is required for the form item. (English)';
const FIELD_REQUIRED = 'This field is required.';
const DELETE_ITEM_QUESTION = 'Confirm delete of a published form item...';
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const SAVED = 'Your changes have been saved.';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u29${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user's address (the seed's default, `<username>@mail.test`). */
function emailOf(username) {
    return `${username}@mail.test`;
}

/**
 * A scratch press with a manager, an author and one External Reviewer
 * per `reviewers[]` entry (`{status, reviewForm}`; each with a request on
 * the monograph), plus, with `spare`, an External Reviewer with no request
 * (the one Add Reviewer's list still offers), and one monograph in
 * External Review round 1. Returns the names the screens show.
 */
async function seedPress(ompApi, tag, {review, reviewForms, reviewers = [], spare = false} = {}) {
    const manager = `mgr${tag}`;
    const author = `au${tag}`;
    const given = ['Probe', 'Second', 'Third'];
    const seeded = reviewers.map((entry, i) => ({
        username: `rev${i ? i + 1 : ''}${tag}`,
        name: `${given[i]} Reviewer${tag}`,
        email: emailOf(`rev${i ? i + 1 : ''}${tag}`),
        entry,
        givenName: given[i],
    }));
    const spareUser = spare ? {username: `sp${tag}`, name: `Spare Reviewer${tag}`, email: emailOf(`sp${tag}`)} : null;
    const spec = {
        tag,
        users: [
            {username: manager, roles: ['manager']},
            {username: author, roles: ['author']},
            ...seeded.map((r) => ({username: r.username, roles: ['externalReviewer'], givenName: r.givenName, familyName: `Reviewer${tag}`})),
            ...(spareUser ? [{username: spareUser.username, roles: ['externalReviewer'], givenName: 'Spare', familyName: `Reviewer${tag}`}] : []),
        ],
    };
    if (review) spec.review = review;
    if (reviewForms) spec.reviewForms = reviewForms;
    await ompApi.createContext(spec);
    const {submissionId} = await ompApi.createSubmission({
        tag,
        context: tag,
        submitter: author,
        title: `Monograph ${tag}`,
        decisions: ['skipInternalReview'],
        reviewRounds: [{
            stage: 'external',
            reviewers: seeded.map((r) => ({username: r.username, status: r.entry.status, ...(r.entry.reviewForm ? {reviewForm: r.entry.reviewForm} : {})})),
        }],
    });
    return {
        manager,
        author,
        reviewers: seeded.map(({username, name, email}) => ({username, name, email})),
        spare: spareUser,
        submissionId,
    };
}

/**
 * Open the monograph's "Add Reviewer" window and select the reviewer, so
 * the request form (review type, dates, the "Review Form" list) is on
 * screen. Returns the window.
 */
async function openRequestForm(page, tag, submissionId, reviewerName) {
    const workflow = await openEditorial(page, tag, submissionId);
    const addModal = await openAddReviewer(page, workflow);
    await selectButton(reviewerListEntry(addModal, reviewerName)).click();
    // These tests read the request form and close it; none submits it, so
    // readiness is the form's own init signal (the FormHandler renamed the
    // visible date inputs), not the prefilled letter. On a press whose
    // active review form was seeded, the letter's client-side fill loses
    // its race with the editor's init and stays empty (incidentals.md, U27).
    await expect(addModal.getByRole('button', {name: 'Add Reviewer', exact: true})).toBeVisible({timeout: 30_000});
    await expect(addModal.locator('input[name="responseDueDate-removed"]')).toBeAttached({timeout: 30_000});
    return addModal;
}

/** The request form's "Review Form" list (absent while no form is active). */
function reviewFormList(modal) {
    return modal.locator('#regularReviewerForm select[name="reviewFormId"]');
}

/** The request form's review-type radios: the control for the list's absence. */
function reviewMethodRadios(modal) {
    return modal.locator('#regularReviewerForm input[name="reviewMethod"]');
}

/** Close the "Add Reviewer" window (it has no "Cancel"; never Escape). */
async function closeRequestForm(modal) {
    await modal.getByRole('button', {name: /^Close/}).first().click();
    await expect(modal.locator('#regularReviewerForm')).toBeHidden({timeout: 30_000});
}

/** The reviewer's wizard on a press (its editor-only box reads "For editor only"). */
function pressWizard(page, tag) {
    return new ReviewWizardPage(page, tag, {privateBoxLabel: 'For editor only'});
}

/**
 * Walk an accepted request's wizard to step 3 (a seeded acceptance opens
 * on step 1 with "Save and continue"; step 2's "Continue to Step #3").
 */
async function walkToStep3(wizard, submissionId) {
    await wizard.goto(submissionId);
    await wizard.saveAndContinueButton.click();
    await wizard.expectStep(2);
    await wizard.continueToStep3Button.click();
    await wizard.expectStep(3);
}

/** A review-form question's own section on step 3 (sections nest; the last match is the question's). */
/**
 * The Workflow Settings top tab "Submission" (`#submission-button`). Local:
 * the shared page object is another author's this session; proposed for it
 * as `submissionTab`.
 */
function submissionTopTab(page) {
    return page.locator('#submission-button');
}

function formSection(wizard, question) {
    return wizard.step3Form.locator('.section').filter({hasText: question}).last();
}

/**
 * Start recording every page notice the page shows from now on (the
 * toasts at the top right; each kept, with the time it showed, even once
 * it has expired five seconds later). Read with `noticesShownSince`.
 */
async function recordNotices(page) {
    await page.evaluate(() => {
        const shown = [];
        const known = new WeakSet(document.querySelectorAll('.pkpNotification'));
        new MutationObserver(() => {
            document.querySelectorAll('.pkpNotification').forEach((n) => {
                if (!known.has(n)) {
                    known.add(n);
                    shown.push({at: Date.now(), node: n});
                }
            });
        }).observe(document.body, {childList: true, subtree: true});
        // @ts-ignore
        window.__u29Notices = shown;
    });
}

/** The page's clock (the mark `noticesShownSince` reads from). */
function pageNow(page) {
    return page.evaluate(() => Date.now());
}

/** The texts of the notices shown since `from`, and the time since `from`. */
function noticesShownSince(page, from) {
    return page.evaluate((mark) => ({
        elapsed: Date.now() - mark,
        // @ts-ignore
        texts: window.__u29Notices.filter((n) => n.at >= mark).map((n) => {
            // The notice's words, without its "×" "Close" control.
            const copy = n.node.cloneNode(true);
            copy.querySelectorAll('button, a, [role="button"]').forEach((b) => b.remove());
            return copy.textContent.replace(/\s+/g, ' ').trim();
        }),
    }), from);
}

/** Count the POSTs whose address `matches` from now on (`{count}` grows). */
function countSaves(page, matches) {
    const seen = {count: 0};
    page.on('request', (r) => {
        if (r.method() === 'POST' && matches(r.url())) {
            seen.count += 1;
        }
    });
    return seen;
}

test.describe('review setup & review forms', () => {
    test('S1: save the review setup', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s1', testInfo);
        // The Reviewer's request is made before any change (seeded
        // `invited`, at the defaults); the spare reviewer is the request
        // the test sends after the save, the mailbox read's control.
        const {manager, reviewers: [reviewer], spare, submissionId} = await seedPress(ompApi, tag, {
            reviewers: [{status: 'invited'}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const setup = settings.setup;
        await settings.goto('Setup');

        // Control: the install defaults are on screen before the save.
        await expect(setup.modeRadio('Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(setup.checkbox(PUBLIC_BOX)).not.toBeChecked();
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');
        await expect(setup.field('Default Completion Deadline')).toHaveValue('4');
        await expect(setup.field('Minimum Confirmed Reviews Required')).toHaveValue('0');
        for (const label of REMINDER_SLIDERS) {
            await expect(setup.sliderReadout(label)).toHaveText('No reminder set');
        }

        // The edits, then "Save": "Saved" beside the button.
        await setup.modeRadio('Open').check();
        await setup.checkbox(PUBLIC_BOX).check();
        await setup.field('Default Response Deadline').fill('2');
        await setup.field('Minimum Confirmed Reviews Required').fill('1');
        await setup.setSliderByKeyboard('Review Request Response - Before Due Date', 3);
        await expect(setup.sliderReadout('Review Request Response - Before Due Date')).toHaveText('3 days before due date');
        await setup.save();

        // Reload and open "Review" › "Setup" again: every value shows as saved.
        await settings.reloadAndOpen('Setup');
        await expect(setup.modeRadio('Open')).toBeChecked();
        await expect(setup.checkbox(PUBLIC_BOX)).toBeChecked();
        await expect(setup.field('Default Response Deadline')).toHaveValue('2');
        await expect(setup.field('Minimum Confirmed Reviews Required')).toHaveValue('1');
        await expect(setup.slider('Review Request Response - Before Due Date')).toHaveAttribute('aria-valuetext', '3 days before due date');
        await expect(setup.sliderReadout('Review Request Response - Before Due Date')).toHaveText('3 days before due date');

        // The round status box now opens with the minimum line.
        const workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusOpensWith(workflow, 1, minimumLine(1));

        // The earlier request's "Edit" window keeps what it was made with:
        // the anonymous type, the box unticked, the response date four
        // weeks from today. Closed without saving.
        const editModal = await openEditReview(page, reviewerRow(workflow, reviewer.name));
        await expect(reviewTypeRadio(editModal, 'Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(reviewTypeRadio(editModal, 'Open')).not.toBeChecked();
        await expect(publicVisibilityBox(editModal)).not.toBeChecked();
        await expect(dateAltField(editModal, 'responseDueDate')).toHaveValue(isoDate(daysFromNow(28)));
        await cancelEditReview(page, editModal);

        // Add Reviewer: "Open" preselected, the box ticked, the response
        // due date two weeks out (control: the completion deadline left at
        // its default of four weeks). Sent to the spare reviewer, whose
        // request email bounds the mailbox read below.
        const addModal = await openAddReviewer(page, workflow);
        await selectReviewerAndAwaitForm(page, addModal, spare.name);
        await expect(reviewTypeRadio(addModal, 'Open')).toBeChecked();
        await expect(publicVisibilityBox(addModal)).toBeChecked();
        await expect(dateAltField(addModal, 'responseDueDate')).toHaveValue(isoDate(daysFromNow(14)));
        await expect(dateAltField(addModal, 'reviewDueDate')).toHaveValue(isoDate(daysFromNow(28)));
        await addModal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(reviewerRow(workflow, spare.name)).toContainText('Request Sent', {timeout: 30_000});

        // The Reviewer's mailbox: nothing from the save (the spare's
        // request email, sent after it, is the control that bounds the read).
        await pkpMail.expectNone({to: reviewer.email, afterControl: {to: spare.email}});
    });

    test('S2: a refused deadline saves nothing', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const setup = settings.setup;
        await settings.goto('Setup');

        // Letters in the deadline plus a mode change in the same edit.
        await setup.field('Default Completion Deadline').fill('abc');
        await setup.modeRadio('Anonymous Reviewer/Disclosed Author').check();
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This is not a valid integer.', {timeout: 30_000});
        await expect(setup.errorSummary).toContainText('Please correct one error.');
        await expect(setup.jumpToErrorButton).toBeVisible();
        await expect(settings.notice(REFUSED_NOTICE)).toBeVisible({timeout: 30_000});
        await expect(setup.saveButton).toBeDisabled();
        // Control: no "Saved" appeared beside the button.
        await expect(setup.savedStatus).toHaveCount(0);

        // Nothing was saved, not even the mode that passed.
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Completion Deadline')).toHaveValue('4');
        await expect(setup.modeRadio('Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(setup.modeRadio('Anonymous Reviewer/Disclosed Author')).not.toBeChecked();

        // A negative number is refused with the other message.
        await setup.field('Default Completion Deadline').fill('-1');
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This must be at least 0.', {timeout: 30_000});
        await expect(setup.errorSummary).toContainText('Please correct one error.');

        // Control: the same box takes a whole number, with "Saved" and no notice.
        await setup.field('Default Completion Deadline').fill('2');
        await setup.save();
        await expect(settings.notice(REFUSED_NOTICE)).toHaveCount(0);
    });

    test('S3: unsaved edits survive a tab switch, not a reload', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const setup = settings.setup;
        // Any browser prompt (a beforeunload on the reload) would be recorded here.
        const prompts = [];
        page.on('dialog', (dialog) => {
            prompts.push(dialog.type());
            dialog.dismiss().catch(() => {});
        });
        await settings.goto('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');

        // Edit, switch side tabs and come back: no warning, the edit is still there.
        await setup.field('Default Response Deadline').fill('6');
        await settings.openSideTab('Reviewer Guidance');
        await expect(settings.guidance.saveButton).toBeVisible();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.openSideTab('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('6');
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);

        // Through "Submission": still unsaved, press the top tab "Submission"
        // and then "Review": "Review" shows "Setup", no warning, the box still 6.
        const submissionTab = submissionTopTab(page);
        await expect(submissionTab).toHaveText('Submission');
        await submissionTab.click();
        await expect(submissionTab).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(settings.reviewTab).toHaveAttribute('aria-selected', 'false');
        await expect(setup.field('Default Response Deadline')).toBeHidden();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.openReviewTab();
        await expect(settings.sidePanel('Setup')).toBeVisible({timeout: 30_000});
        await expect(settings.sideTab('Setup')).toHaveAttribute('aria-selected', 'true');
        await expect(settings.sideTab('Reviewer Guidance')).toHaveAttribute('aria-selected', 'false');
        await expect(setup.field('Default Response Deadline')).toHaveValue('6');
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        expect(prompts).toEqual([]);

        // A reload drops the edit with no prompt: the saved value is back.
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');
        expect(prompts).toEqual([]);

        // Control: a saved value does survive the reload.
        await setup.field('Default Response Deadline').fill('2');
        await setup.save();
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('2');
    });

    test('S4: guidance reaches the reviewer', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const external = 'Judge the method first.';
        const internal = 'Judge the market first.';
        const policy = 'Declare any funding link.';
        const {manager, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {reviewers: [{status: 'invited'}]});

        // Manager: the external guidelines, the internal ones (the control
        // of the box split, OMP2) and the policy saved on "Reviewer Guidance".
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        await settings.goto('Reviewer Guidance');
        await settings.guidance.typeExternal(external);
        await settings.guidance.typeInternal(internal);
        await settings.guidance.typeInto('competingInterests', policy);
        await settings.guidance.save();

        // External Reviewer: step 1's "Competing Interests" block, its
        // window, then step 2's guidelines — the external text, not the internal.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        await wizard.goto(submissionId);
        const step1 = reviewerPage.locator('#reviewStep1Form');
        await expect(step1).toContainText('Competing Interests');
        await expect(step1.getByText('I do not have any competing interests')).toBeVisible();
        await expect(step1.getByText('I may have competing interests (Specify below)')).toBeVisible();
        await expect(wizard.noCompetingInterestsRadio).toBeChecked();
        await expect(step1).not.toContainText(policy);
        await wizard.competingInterestsLink.click();
        const policyWindow = reviewerPage.getByRole('dialog').filter({hasText: policy});
        await expect(policyWindow).toBeVisible({timeout: 30_000});
        await policyWindow.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(policyWindow).toBeHidden({timeout: 30_000});
        await wizard.accept();
        const step2 = reviewerPage.locator('#reviewStep2Form');
        await expect(step2).toContainText('Reviewer Guidelines');
        await expect(step2).toContainText(external);
        const text = await step2.innerText();
        expect(text.indexOf('Reviewer Guidelines')).toBeLessThan(text.indexOf(external));
        await expect(step2).not.toContainText(internal);
        await expect(step2).not.toContainText('This publisher has not set any reviewer guidelines.');
    });

    test('S5: the guidelines box per app', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const guidance = settings.guidance;
        await settings.goto();

        // The side tabs: a press lists "Setup", "Reviewer Guidance" and
        // "Review Forms" only; no "Reviewer Recommendations" tab, panel or
        // table (OMP1; the three tabs are the control, and "Review" sits
        // between "Submission" and "Press Library" in the top strip, OMP2).
        const topTabs = await settings.topTabNames();
        expect(topTabs.slice(0, 3)).toEqual(['Submission', 'Review', LIBRARY_TAB]);
        await settings.openReviewTab();
        expect(await settings.sideTabNames()).toEqual(PRESS_SIDE_TABS);
        await expect(settings.sideTab('Review Forms')).toBeVisible();
        await expect(settings.sideTab('Reviewer Recommendations')).toHaveCount(0);
        await expect(settings.sidePanel('Reviewer Recommendations')).toHaveCount(0);
        await expect(settings.reviewPanel).not.toContainText('Reviewer Recommendations');
        await expect(page.locator('[data-cy="reviewer-recommendation-manager"]')).toHaveCount(0);

        // A press has two guideline boxes, internal above external, and no
        // bare "Review Guidelines" box (OMP2); both are rich-text boxes.
        await settings.openSideTab('Reviewer Guidance');
        const headings = await guidance.headings();
        expect(headings).toContain(GUIDELINE_BOXES.internal.heading);
        expect(headings).toContain(GUIDELINE_BOXES.external.heading);
        expect(headings).toContain('Competing Interests');
        expect(headings).not.toContain('Review Guidelines');
        expect(headings.indexOf(GUIDELINE_BOXES.internal.heading)).toBeLessThan(headings.indexOf(GUIDELINE_BOXES.external.heading));
        await expect(guidance.internalBody).toBeVisible();
        await expect(guidance.externalBody).toBeVisible();

        // The words in the sentence open the instructions; "Close" closes
        // them, and there is no "OK" (control: "Close" is there). Pressing
        // the words left the box unticked.
        await expect(guidance.anonymizeBox).not.toBeChecked();
        await guidance.anonymizeWords.click();
        const window = guidance.instructionsWindow();
        await expect(window).toBeVisible({timeout: 30_000});
        await expect(window.getByRole('heading', {name: 'How to ensure all files are anonymized'})).toBeVisible();
        await expect(window.getByRole('button', {name: 'Close', exact: true})).toBeVisible();
        await expect(window.getByRole('button', {name: 'OK', exact: true})).toHaveCount(0);
        await window.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(window).toBeHidden({timeout: 30_000});
        await expect(guidance.anonymizeBox).not.toBeChecked();

        // Tick the anonymizing box, save, reload: it stays ticked.
        await guidance.anonymizeBox.check();
        await guidance.save();
        await settings.reloadAndOpen('Reviewer Guidance');
        await expect(guidance.anonymizeBox).toBeChecked();
    });

    test('S6: build a review form and offer it', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const title = 'Method check';
        const question = 'Is the method sound?';
        const scratch = 'Scratch question';
        const reworded = 'Scratch question, reworded';
        // No request is seeded: the reviewer stays in Add Reviewer's list
        // for the "Review Form" reads.
        const {manager, spare: reviewer, submissionId} = await seedPress(ompApi, tag, {spare: true});
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        await expect(forms.noItems).toBeVisible();

        // A refused form: "Save" with "Title" empty leaves the window open
        // with the reason under the box (control: the same window saves
        // once the title is typed, below).
        await forms.openCreateForm();
        await forms.pressFormSave();
        await expect(forms.titleRefusal()).toHaveText(FIELD_REQUIRED, {timeout: 30_000});
        await expect(forms.titleInput).toBeVisible();
        await expect(forms.row(title)).toHaveCount(0);

        // The form: the window closes, the notice, the row with 0 / 0 and no tick.
        await forms.titleInput.fill(title);
        await forms.saveFormWindow();
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        const row = forms.row(title).first();
        await expect(row).toBeVisible({timeout: 30_000});
        expect(await forms.rowCounts(row)).toEqual({inReview: 0, completed: 0});
        await expect(forms.activeBox(row)).not.toBeChecked();

        // "Edit" › "Form Items" reads "No Items"; a refused item: "Save"
        // with nothing filled puts the reason under "Item type"; with a
        // type chosen and "Item" still empty the page notice names the
        // question and nothing sits under the box.
        const controls = await forms.rowControls(row);
        await forms.control(controls, 'Edit').click();
        await expect(forms.windowHeading()).toHaveText('Edit', {timeout: 30_000});
        await forms.openWindowTab('Form Items');
        await expect(forms.itemsGrid().getByText('No Items')).toBeVisible({timeout: 30_000});
        await forms.openCreateItem();
        await forms.pressItemSave();
        await expect(forms.itemTypeRefusal()).toHaveText(FIELD_REQUIRED, {timeout: 30_000});
        await expect(forms.itemForm).toBeVisible();
        await forms.itemTypeSelect.selectOption({label: RADIO_TYPE});
        expect(await forms.saveItemRefused()).toBe(true);
        await expect(page.getByText(ITEM_QUESTION_REQUIRED).first()).toBeVisible({timeout: 30_000});
        await expect(forms.itemQuestionRefusal()).toHaveCount(0);
        await expect(forms.itemForm).toBeVisible();

        // The items: the required radio item with its two options, then a
        // text item under it.
        await forms.saveItem({question, required: true, type: RADIO_TYPE, options: ['Yes', 'No']});
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await forms.openCreateItem();
        await forms.saveItem({question: 'Other remarks', type: TEXTAREA_TYPE});
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');

        // Edit an item: a third item, its "Edit" window headed "Edit", the
        // reworded text saved with the notice and listed. The notices are
        // recorded from here: the reword's, read that way, is the control
        // for the delete's silence below.
        await forms.openCreateItem();
        await forms.saveItem({question: scratch, type: TEXTFIELD_TYPE});
        await expect(forms.itemRows()).toHaveCount(3);
        await forms.openItemEdit(forms.itemRow(scratch));
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await recordNotices(page);
        const rewordAt = await pageNow(page);
        await forms.retypeItem(reworded);
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.itemRow(reworded)).toHaveCount(1);
        await expect(forms.itemRows()).toHaveCount(3);
        await expect.poll(async () => (await noticesShownSince(page, rewordAt)).texts, {timeout: 30_000}).toContain(SAVED);

        // Delete an item: "Delete" asks in the "Confirm" window, "OK"
        // removes the row, two items remain, and no notice shows (bounded
        // by the delete's answer, then held about five seconds, a notice's
        // own life, footnote s6; the reword's notice above is the control).
        const deleteControls = await forms.rowControls(forms.itemRow(reworded));
        await forms.control(deleteControls, 'Delete').click();
        const confirmWindow = page.getByRole('dialog', {name: 'Confirm'});
        await expect(confirmWindow.getByRole('heading', {name: 'Confirm'})).toBeVisible({timeout: 30_000});
        await expect(confirmWindow.getByText(DELETE_ITEM_QUESTION, {exact: true})).toBeVisible();
        const deleteAt = await pageNow(page);
        const deleted = page.waitForResponse((r) => r.url().includes('/delete-review-form-element') && r.request().method() === 'POST');
        await forms.answerConfirm(DELETE_ITEM, 'OK');
        expect((await deleted).status()).toBe(200);
        await expect(forms.itemRow(reworded)).toHaveCount(0, {timeout: 30_000});
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');
        await expect.poll(async () => {
            const seen = await noticesShownSince(page, deleteAt);
            return seen.texts.length ? seen.texts : seen.elapsed >= 5_500;
        }, {timeout: 30_000}).toBe(true);

        // Unsaved changes left (Rules 13a, 14a). The browser's questions
        // are recorded and answered to go on. An item window with "Draft
        // question" typed, left by "Cancel": no question, nothing posted,
        // nothing added. Again with "Single line text box" chosen as well,
        // left by the window's "Close": the question; going on closes it,
        // nothing posted or added, the two items listed.
        const asked = recordBrowserDialogs(page);
        const itemSaves = countSaves(page, (url) => url.includes('/update-review-form-element'));
        await forms.openCreateItem();
        await forms.fillItem({question: 'Draft question'});
        await forms.itemWindow().getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(forms.itemForm).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(page);
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRow('Draft question')).toHaveCount(0);
        // Settled: a question is raised by the press itself, before the
        // window goes; the "Close" below, read the same way, is the control.
        expect(asked.messages).toEqual([]);

        await forms.openCreateItem();
        await forms.fillItem({question: 'Draft question', type: TEXTFIELD_TYPE});
        await forms.closeItemWindow();
        expect(asked.messages).toEqual([UNSAVED_QUESTION]);
        expect(asked.types).toEqual(['confirm']);
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');
        await expect(forms.itemRow('Draft question')).toHaveCount(0);
        expect(itemSaves.count).toBe(0);

        // The "Review Form" tab's "Title" changed to "Method check, draft",
        // unsaved, left by "Form Items": the same question; going on, then
        // the window's "Close" (its question answered to go on as the
        // scenario says; how many times it asks, A19, is not asserted):
        // the window closes, the list still reads "Method check" and
        // nothing was posted. The row's "Edit" pressed once (after the
        // legacy window's clean-up, pitfall 4g) opens the window headed
        // "Edit", whose "Review Form" reads "Method check".
        const formSaves = countSaves(page, (url) => url.includes('/update-review-form') && !url.includes('-element'));
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        await forms.openWindowTab('Form Items');
        expect(asked.messages).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        expect(asked.types).toEqual(['confirm', 'confirm']);
        await expect(forms.itemRows()).toHaveCount(2);
        await forms.closeWindow();
        await expect(forms.formWindow()).toBeHidden();
        await waitForJQueryIdle(page);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        // "Cancel" and Escape on the form (Rules 13, 13a). A changed
        // "Title" left by "Cancel": the window closes with no question
        // (settled: a question is raised by the press itself, before the
        // window goes; the Escape below, read the same way, is the
        // control), nothing posted, the list still "Method check"; "Edit"
        // once reopens it with the saved title. A changed "Title" left by
        // Escape: the question; going on closes the window, nothing
        // posted, the list still "Method check"; "Edit" once reopens it
        // with the saved title.
        await forms.titleInput.fill(`${title}, draft`);
        const askedBeforeCancel = asked.messages.length;
        await forms.cancelFormWindow();
        await waitForJQueryIdle(page);
        expect(asked.messages.slice(askedBeforeCancel)).toEqual([]);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        await forms.titleInput.fill(`${title}, draft`);
        const askedBeforeEscape = asked.messages.length;
        await forms.escapeFormWindow();
        await waitForJQueryIdle(page);
        expect(asked.messages.slice(askedBeforeEscape)).toEqual([UNSAVED_QUESTION]);
        expect(asked.types.slice(askedBeforeEscape)).toEqual(['confirm']);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        // Escape in the "Title" box (Rule 13a): with the cursor in the box,
        // the title unchanged and then changed to "Method check, draft",
        // Escape asks nothing and the window stays open. Settled: the
        // window's Escape handler runs on the key's release, asking (a
        // confirm() answered within the press) and hiding the window at
        // once, its clean-up on a 300 ms page timer; the reads come after
        // that timer (pastLegacyModalCleanup). The control is the heading
        // Escape above, read the same way: it asked and closed.
        const askedBeforeBoxEscape = asked.messages.length;
        await forms.titleInput.click();
        await forms.titleInput.press('Escape');
        await pastLegacyModalCleanup(page);
        expect(asked.messages.slice(askedBeforeBoxEscape)).toEqual([]);
        await expect(forms.formWindow()).toBeVisible();
        await expect(forms.titleInput).toHaveValue(title);
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.press('Escape');
        await pastLegacyModalCleanup(page);
        expect(asked.messages.slice(askedBeforeBoxEscape)).toEqual([]);
        await expect(forms.formWindow()).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);

        // The question declined (Rule 13a): the window's "Close" with
        // "Title" reading "Method check, draft" asks the question; declined,
        // the window stays open with the changed title (read after the
        // clean-up timer a close would start, as above). "Cancel" then
        // closes it with no question, nothing posted, the list still
        // "Method check"; "Edit" once reopens it with the saved title.
        const askedBeforeDecline = asked.messages.length;
        asked.answerNext('dismiss');
        await forms.formWindow().getByRole('button', {name: /^Close/}).first().click();
        await expect.poll(() => asked.messages.slice(askedBeforeDecline), {timeout: 30_000}).toEqual([UNSAVED_QUESTION]);
        expect(asked.types.slice(askedBeforeDecline)).toEqual(['confirm']);
        await pastLegacyModalCleanup(page);
        await expect(forms.formWindow()).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);
        await forms.cancelFormWindow();
        await waitForJQueryIdle(page);
        expect(asked.messages.slice(askedBeforeDecline)).toEqual([UNSAVED_QUESTION]);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        // "Save" on the form (Rule 13): the title unchanged, "Save" closes
        // the window with "Your changes have been saved." (read from the
        // notices shown since the press, since an earlier notice can
        // outlive it, pitfall 19), one save posted, no question, the list
        // still "Method check"; "Edit" once opens the window again.
        const askedBeforeSave = asked.messages.length;
        const saveAt = await pageNow(page);
        expect(await forms.saveAndCloseFormWindow()).toBe(200);
        await expect.poll(async () => (await noticesShownSince(page, saveAt)).texts, {timeout: 30_000}).toContain(SAVED);
        expect(formSaves.count).toBe(1);
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(asked.messages.slice(askedBeforeSave)).toEqual([]);
        await forms.openFormEdit(title);

        // "Preview Form": the tab pressed, the title, the starred question
        // with two radios, the text box; the window's "Close".
        await forms.openWindowTab('Preview Form');
        await expect(forms.previewForm).toBeVisible({timeout: 30_000});
        await expect(forms.previewForm.getByRole('heading', {name: title})).toBeVisible();
        await expect(forms.previewForm).toContainText(`${question}*`);
        await expect(forms.previewRadio('Yes')).toBeVisible();
        await expect(forms.previewRadio('No')).toBeVisible();
        await expect(forms.previewForm).toContainText('Other remarks');
        await expect(forms.previewForm.locator('textarea')).toHaveCount(1);
        await expect(forms.previewForm).not.toContainText(scratch);
        await forms.closeWindow();

        // Leaving the page (Rule 13a): "Edit" once, "Review Form", "Title"
        // changed to "Method check, draft" and left (the form notices a
        // change on blur), then the address of Settings › Website typed
        // with the window open: the browser's own leave-page question (a
        // beforeunload: its type is asserted, its words are the browser's),
        // accepted, and the page is Settings › Website. Reopened, the list
        // still reads "Method check", nothing was posted, and "Edit" once
        // shows the saved title; "Cancel" closes the window with no question.
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        const askedBeforeLeave = asked.messages.length;
        await page.goto(`/index.php/${tag}/management/settings/website`);
        await expect.poll(() => asked.types.slice(askedBeforeLeave), {timeout: 30_000}).toEqual(['beforeunload']);
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/management/settings/website`));
        await expect(page.getByRole('heading', {name: 'Website Settings', exact: true})).toBeVisible({timeout: 30_000});
        await settings.goto('Review Forms');
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(1);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.cancelFormWindow();
        expect(asked.types.slice(askedBeforeLeave)).toEqual(['beforeunload']);
        asked.stop();

        // Inactive: "Add Reviewer" has no "Review Form" list (control: the
        // same form's review type radios are there).
        let modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewMethodRadios(modal).first()).toBeVisible();
        await expect(reviewFormList(modal)).toHaveCount(0);
        await closeRequestForm(modal);

        // Tick "Active" › "OK": the notice, and the list now offers the form.
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(ACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).toBeChecked();
        modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewFormList(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormList(modal).locator('option')).toHaveText([NONE_FORM, title]);
        await expect(reviewFormList(modal).locator('option:checked')).toHaveText(NONE_FORM);
    });

    test('S7: a form in use is frozen', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const title = 'Method check';
        const items = ['Is the method sound?', 'Other remarks'];
        // The Reviewer's open request carries the form; a second Reviewer's
        // free-form review is already submitted (`completed`, no form: on a
        // press it takes no recommendation); a spare reviewer for the Add
        // Reviewer control at the end.
        const {manager, reviewers: [carrier, completed], spare, submissionId} = await seedPress(ompApi, tag, {
            reviewForms: [{
                title,
                elements: [
                    {question: items[0], type: 'radiobuttons', required: true, options: ['Yes', 'No']},
                    {question: items[1], type: 'textarea'},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: title}, {status: 'completed'}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');

        // In Review 1; "Copy" and "Preview" only.
        const row = forms.row(title).first();
        expect(await forms.rowCounts(row)).toEqual({inReview: 1, completed: 0});
        await expect(forms.activeBox(row)).toBeChecked();
        let controls = await forms.rowControls(row);
        await expect(forms.control(controls, 'Copy')).toBeVisible();
        await expect(forms.control(controls, 'Preview')).toBeVisible();
        await expect(forms.control(controls, 'Edit')).toHaveCount(0);
        await expect(forms.control(controls, 'Delete')).toHaveCount(0);

        // "Preview": the window headed "Preview" on "Preview Form", the other two greyed.
        await forms.control(controls, 'Preview').click();
        await expect(forms.windowHeading()).toHaveText('Preview', {timeout: 30_000});
        await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(forms.windowTab('Review Form')).toHaveAttribute('aria-disabled', 'true');
        await expect(forms.windowTab('Form Items')).toHaveAttribute('aria-disabled', 'true');
        await expect(forms.previewForm).toContainText(`${items[0]}*`);
        await forms.closeWindow();

        // "Copy" › "OK": a second, unticked row at the bottom with "Edit" and
        // "Delete", carrying the same items.
        controls = await forms.rowControls(forms.row(title).first());
        await forms.control(controls, 'Copy').click();
        await forms.answerConfirm(COPY_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.row(title)).toHaveCount(2, {timeout: 30_000});
        const copy = forms.rows().last();
        await expect(copy).toContainText(title);
        expect(await forms.rowCounts(copy)).toEqual({inReview: 0, completed: 0});
        await expect(forms.activeBox(copy)).not.toBeChecked();
        const copyControls = await forms.rowControls(copy);
        await expect(forms.control(copyControls, 'Edit')).toBeVisible();
        await expect(forms.control(copyControls, 'Delete')).toBeVisible();
        await forms.control(copyControls, 'Edit').click();
        await expect(forms.windowHeading()).toHaveText('Edit', {timeout: 30_000});
        await forms.openWindowTab('Form Items');
        await expect(forms.itemRows()).toHaveCount(2, {timeout: 30_000});
        await expect(forms.itemRows().nth(0)).toContainText(items[0]);
        await expect(forms.itemRows().nth(1)).toContainText(items[1]);
        await forms.closeWindow();

        // The open request's "Edit" window: "Method check" selected, not
        // the first entry "None / Free Form Review"; closed without saving.
        let workflow = await openEditorial(page, tag, submissionId);
        let editModal = await openEditReview(page, reviewerRow(workflow, carrier.name));
        await expect(reviewFormSelect(editModal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormSelect(editModal).locator('option').first()).toHaveText(NONE_FORM);
        await expect(reviewFormSelected(editModal)).toHaveText(title);
        await cancelEditReview(page, editModal);

        // The completed request's "Edit" window has no "Review Form" list,
        // though the form is active (control: the same window's "Review
        // Type" group, and the other window's list just read).
        editModal = await openEditReview(page, reviewerRow(workflow, completed.name));
        await expect(editModal.getByText('Review Type')).toBeVisible();
        await expect(reviewFormSelect(editModal)).toHaveCount(0);
        await cancelEditReview(page, editModal);

        // Deactivate while carried: the question, "OK", the notice and the
        // tick gone (A2 is passed by: only the scenario's sentence is read).
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(DEACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).not.toBeChecked();

        // The Reviewer's step 3 still shows "Method check" with its items
        // instead of the two free-text boxes.
        const reviewerPage = await (await asUser(carrier.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        await walkToStep3(wizard, submissionId);
        await expect(wizard.step3Form.getByText(title).first()).toBeVisible();
        await expect(formSection(wizard, items[0]).locator('fieldset[role="radiogroup"]')).toBeVisible();
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        await expect(formSection(wizard, items[1]).locator('textarea')).toBeVisible();
        await expect(reviewerPage.locator('iframe[id^="comments"]')).toHaveCount(0);
        await expect(reviewerPage.getByText('For author and editor')).toHaveCount(0);
        await expect(reviewerPage.getByText('For editor only')).toHaveCount(0);

        // Control: the submission's "Add Reviewer" now has no "Review Form"
        // list, the copy being inactive (the review type radios are there).
        const addModal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(reviewMethodRadios(addModal).first()).toBeVisible();
        await expect(reviewFormList(addModal)).toHaveCount(0);
    });

    test('S8: deactivate and delete an unused form', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const title = 'Style check';
        // No request carries the form and none is seeded: the reviewer
        // stays in Add Reviewer's list for the "Review Form" reads.
        const {manager, spare: reviewer, submissionId} = await seedPress(ompApi, tag, {
            reviewForms: [{title, active: true, elements: [{question: 'Is the style consistent?', type: 'textarea'}]}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;

        // Control for the absence below: while the form is active the list
        // is offered, "Style check" under "None / Free Form Review".
        let modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewFormList(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormList(modal).locator('option')).toHaveText([NONE_FORM, title]);
        await closeRequestForm(modal);

        // Untick "Active": the deactivation question, "OK", the notice, the tick gone.
        await settings.goto('Review Forms');
        const row = forms.row(title).first();
        await expect(forms.activeBox(row)).toBeChecked();
        await forms.activeBox(row).click();
        await expect(forms.confirmWindow(DEACTIVATE_FORM)).toBeVisible({timeout: 30_000});
        await forms.answerConfirm(DEACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).not.toBeChecked();

        // With no other active form, "Add Reviewer" has no "Review Form" list.
        modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewMethodRadios(modal).first()).toBeVisible();
        await expect(reviewFormList(modal)).toHaveCount(0);
        await closeRequestForm(modal);

        // "Delete" › "OK": the row is gone.
        await settings.goto('Review Forms');
        const controls = await forms.rowControls(forms.row(title).first());
        await forms.control(controls, 'Delete').click();
        await forms.answerConfirm(DELETE_FORM, 'OK');
        await expect(forms.row(title)).toHaveCount(0, {timeout: 30_000});
        await expect(forms.noItems).toBeVisible({timeout: 30_000});
    });

    test('S12: the other roles are refused the screen', async ({asUser}) => {
        test.slow();
        test.setTimeout(240_000);
        // Read-only on the seeded press: each role's own landing shows the
        // backend sidebar without a "Settings" group (its own group is the
        // control), and the typed Workflow Settings address lands on the
        // refusal.
        const refused = [
            {username: 'sectioneditor.ana', landing: `/index.php/${PK}/dashboard/editorial`},
            {username: 'assistant.rita', landing: `/index.php/${PK}/dashboard/editorial`},
            {username: 'reviewer.julia', landing: `/index.php/${PK}/dashboard/reviewAssignments`},
            {username: 'author.alex', landing: `/index.php/${PK}/dashboard/mySubmissions`},
        ];
        for (const {username, landing} of refused) {
            const page = await (await asUser(username)).newPage();
            const settings = new PressReviewSettingsPage(page, PK);
            await page.goto(landing);
            await expect(settings.sideNav().getByRole('region').first()).toBeVisible({timeout: 30_000});
            await expect(settings.settingsGroup()).toHaveCount(0);
            await expect(settings.settingsWord()).toHaveCount(0);
            await page.goto(settings.url());
            await expect(settings.accessDenied()).toBeVisible({timeout: 30_000});
            await expect(settings.heading).toHaveCount(0);
            await expect(settings.reviewTab).toHaveCount(0);
        }

        // Control: the Press Manager's sidebar has the collapsed "Settings"
        // group, which opened lists "Workflow", leading to the page with
        // its "Review" tab.
        const page = await (await asUser('manager.maya')).newPage();
        const settings = new PressReviewSettingsPage(page, PK);
        await page.goto(`/index.php/${PK}/dashboard/editorial`);
        await expect(settings.settingsGroup()).toBeVisible({timeout: 30_000});
        await expect(settings.sideNav().getByRole('link', {name: 'Workflow', exact: true})).toHaveCount(0);
        await settings.openFromSidebar();
        await expect(settings.reviewTab).toBeVisible();
        await expect(settings.accessDenied()).toHaveCount(0);
    });

    test('S13: a submitted review on a form with an item kept from the author', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s13', testInfo);
        const title = 'Method check';
        const items = ['Is the method sound?', 'Other remarks'];
        const remark = 'The sample is small.';
        const MINIMUM = minimumLine(1);
        // "Minimum Confirmed Reviews Required" at 1, the active form with
        // the second item's "Included in message to author" unticked, and
        // the Reviewer's accepted request carrying the form.
        const {manager, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {
            review: {numReviewsPerSubmission: 1},
            reviewForms: [{
                title,
                elements: [
                    {question: items[0], type: 'radiobuttons', options: ['Yes', 'No']},
                    {question: items[1], type: 'textarea', included: false},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: title}],
        });

        // The form's row before the review: 1 / 0.
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 1, completed: 0});

        // The Reviewer's step 3: the form's items instead of the two
        // free-text boxes; "Yes", the remark, no "Recommendation" list on
        // a press (control: "Submit Review" is there), submit and confirm.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        await walkToStep3(wizard, submissionId);
        await expect(wizard.step3Form.getByText(title).first()).toBeVisible();
        await expect(formSection(wizard, items[0]).locator('fieldset[role="radiogroup"]')).toBeVisible();
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        const remarkBox = formSection(wizard, items[1]).locator('textarea');
        await expect(remarkBox).toBeVisible();
        await expect(reviewerPage.locator('iframe[id^="comments"]')).toHaveCount(0);
        await expect(reviewerPage.getByText('For author and editor')).toHaveCount(0);
        await wizard.formRadio('Yes').check();
        await remarkBox.fill(remark);
        await expect(wizard.submitReviewButton).toBeVisible();
        await expect(wizard.recommendationSelect).toHaveCount(0);
        await wizard.submitReview();
        await wizard.expectCompleted();

        // The form's row after the review: 0 / 1.
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 0, completed: 1});

        // The round status opens with the minimum line; control: with the
        // review submitted and not yet marked complete, the line under it
        // does not read the "confirmed" sentence.
        let workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusOpensWith(workflow, 1, MINIMUM);
        await expect(roundStatusBox(workflow, 1)).toHaveText(new RegExp(`^Round 1 Status\\s+${MINIMUM.replace(/[.]/g, '\\.')}\\s+\\S`));
        await expect(roundStatusBox(workflow, 1).getByText(STATUS.minimumConfirmed, {exact: true})).toHaveCount(0);

        // "Read Review": the row reads "Review Submitted"; the window shows
        // both items with their answers, the unticked one included.
        await expect(reviewerRow(workflow, reviewer.name)).toContainText('Review Submitted');
        let readModal = await openReadReview(page, workflow, reviewer.name);
        await expect(readModal.getByText(items[0]).first()).toBeVisible();
        await expect(readModal.getByText(items[1]).first()).toBeVisible();
        await expect(readModal.getByText(remark).first()).toBeVisible();
        const details = await reviewDetailsText(readModal);
        const firstAt = details.indexOf(items[0]);
        const secondAt = details.indexOf(items[1]);
        expect(firstAt).toBeGreaterThanOrEqual(0);
        expect(details.indexOf('Yes', firstAt)).toBeGreaterThan(firstAt);
        expect(details.indexOf('Yes', firstAt)).toBeLessThan(secondAt);
        expect(details.indexOf(remark, secondAt)).toBeGreaterThan(secondAt);

        // "Mark as Complete" and its confirmation: the round status keeps
        // its first line and the round's own line reads the "confirmed"
        // sentence.
        await markReviewComplete(page, readModal);
        await closeReadReview(page, workflow, readModal, reviewer.name, 'Complete');
        workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusOpensWith(workflow, 1, MINIMUM, STATUS.minimumConfirmed);
    });
});
