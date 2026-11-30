// @ts-check
/**
 * @file playwright/tests/serial/U04-orcid-integration.spec.js
 *
 * ORCID integration — the OMP canonical scenarios that assert on ORCID
 * request EMAIL (spec scenarios 4, with the member-API contributor's "Deny"
 * landing opened from the email's link, and 8, the {OJS OMP}
 * accept-decision leg),
 * scenario 11's absence on a press (it is {OJS OPS}: a press deposits
 * nothing, OMP1, so no re-authorization request leaves it), and scenario 12
 * (an Assistant's "Request verification", read in the mailbox).
 * Every ORCID mailable is queued-job mail and the fleets run with
 * `[queues] job_runner = Off`, so nothing reaches Mailpit until
 * `php lib/pkp/tools/jobs.php run` drains the queue — and that drain pops
 * the SHARED queue, so it must never run while parallel agents seed. Hence
 * the serial project (patterns.md parallel lesson 7).
 * Spec: docs/specs/U04-orcid-integration.md
 *
 * Not covered, by register ID (the parallel suite's header and the spec's
 * Coverage section are the record of everything else left out): A6.
 *
 * Mailpit is shared across fleets and workers: every assertion is scoped by
 * a unique throwaway recipient (the seeded contributor's address carries
 * app + scenario + run), and every silence claim rides on a positive
 * control delivered by the same queue drain.
 */
const {test, expect} = require('../../support/fixtures.js');
const {
    AboutOrcidPage,
    OrcidSettingsTab,
    OrcidVerifyPage,
    deleteOrcid,
    hollowOrcidIcon,
    openContributors,
    openContributorEditor,
    orcidField,
    orcidEmailLinks,
    orcidEmailText,
    requestVerification,
    resendVerification,
    solidOrcidIcon,
    REQUEST_ON_CREATE,
    REQUEST_QUESTION,
    REQUESTED_TEXT,
    RESEND_LINK_TEXT,
    UNVERIFIED_NOTE,
    DENIAL,
} = require('../../pages/OrcidPages.js');
const {ContributorsScreen} = require('../../pages/ContributorPages.js');
const {
    DECISIONS,
    decisionButton,
    openEditorial,
    walkDecisionWizard,
} = require('../../pages/ReviewStagePages.js');
const {publishShownVersion} = require('../../pages/PublicationPages.js');
const {WorkflowPage} = require('../../../../../shared/playwright/pages/WorkflowPage.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

/** The Rule 14 subject lines: public API, member API. */
const SUBJECT_PUBLIC = 'Submission ORCID';
const SUBJECT_MEMBER = 'Requesting ORCID record access';
/** Rule 11's re-authorization request (journals and preprint servers; OMP1). */
const SUBJECT_REAUTHORIZE = 'Requesting updated ORCID record access';

/** The Member API's deposit sentence on the What-is-ORCID page (Rule 10). */
const DEPOSIT_SENTENCE = 'publication metadata will automatically be pushed to your ORCID record';

/** The "ORCID Authorization" page's answers to a "Deny" and to a stale link (Rule 9). */
const DENIED_TEXT = 'You denied access to your ORCID record.';
const STALE_TEXT = 'Your ORCID iD could not be verified. The link is no longer valid.';

/** Unique per-run tag: single alphanumeric token, carries app + scenario. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The principal contact fn-s seeds on scenario 4's presses. */
function principalContact(tag) {
    return {contactName: `ORCID Contact ${tag}`, contactEmail: `contact-${tag}@mail.test`};
}

// Re-enabled 2026-08-26 (maintainer): the dead-port proxy + sandbox-only dummy
// credentials stand — no real ORCID traffic is possible from these tests
// (see header); S2's popup asserts the sandbox URL only, without driving it.
test.describe('ORCID integration (queued email)', () => {
    test('S4: "Request verification" emails the contributor an authorization link @solo', async ({asUser, browser, baseURL, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const tagMember = makeTag('s4m', testInfo);
        // Two presses: the public-API one and the Member Sandbox one, each
        // with a principal contact of its own (the request email's From).
        const seedFor = async (contextTag, orcid) => {
            await ompApi.createContext({
                tag: contextTag,
                context: principalContact(contextTag),
                users: [
                    {username: `mgr${contextTag}`, roles: ['manager']},
                    {username: `aut${contextTag}`, roles: ['author']},
                ],
                orcid,
            });
            const {submissionId} = await ompApi.createSubmission({
                tag: contextTag,
                context: contextTag,
                submitter: `aut${contextTag}`,
                title: `Orcid Book ${contextTag}`,
            });
            return submissionId;
        };
        const submissionId = await seedFor(tag, {}); // Public Sandbox → "Submission ORCID" (Rule 14)
        const memberSubmissionId = await seedFor(tagMember, {apiType: 'memberSandbox'});
        const author = `aut${tag}`;
        const recipient = `${author}@mail.test`; // seeded contributor address
        const memberAuthor = `aut${tagMember}`;
        const memberRecipient = `${memberAuthor}@mail.test`;
        const novaRecipient = `nova-${tag}@mail.test`;

        const managerPage = await (await asUser(`mgr${tag}`)).newPage();
        await openEditorial(managerPage, tag, submissionId);
        await openContributors(managerPage);
        let modal = await openContributorEditor(managerPage, author);

        // No iD → "Request verification"; the confirm dialog carries the
        // Rule 8 question; confirming flips the field to the requested state.
        const field = orcidField(modal);
        const dialogText = await requestVerification(managerPage, field);
        expect(dialogText).toContain(REQUEST_QUESTION);
        expect(dialogText).not.toContain(REQUEST_ON_CREATE);
        await expect(field).toContainText(REQUESTED_TEXT);
        await expect(field.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
        await expect(field.getByText(RESEND_LINK_TEXT)).toBeVisible();

        // Save; the requested state persists on reopen. (The seeded
        // auto-author carries no country and the form requires one — filling
        // it is form furniture, not the behavior under test.)
        await modal.locator('#contributor-country-control').selectOption({label: 'Canada'});
        await modal.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(modal).toHaveCount(0);
        modal = await openContributorEditor(managerPage, author);
        await expect(orcidField(modal)).toContainText(REQUESTED_TEXT);
        await expect(orcidField(modal).getByText(RESEND_LINK_TEXT)).toBeVisible();

        // The saved contributor's email leaves at once (Rule 8): the queue
        // worker runs it (on the fleets only an explicit drain does, and
        // the request job is one per contributor while it waits, lib/pkp
        // SendAuthorMail), so the mailbox holds one "Submission ORCID".
        runJobs();
        await pkpMail.find({to: recipient, subject: SUBJECT_PUBLIC});
        expect(await pkpMail.count({to: recipient, subject: SUBJECT_PUBLIC})).toBe(1);

        // "Resend Verification Email" on the reopened contributor asks the
        // same question; confirming sends the request again (Rule 8), read
        // below as a second "Submission ORCID" in the same mailbox.
        const resendText = await resendVerification(managerPage, orcidField(modal));
        expect(resendText).toContain(REQUEST_QUESTION);
        expect(resendText).not.toContain(REQUEST_ON_CREATE);
        await expect(orcidField(modal)).toContainText(REQUESTED_TEXT);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // The member-API press: the same request on its contributor.
        const memberManagerPage = await (await asUser(`mgr${tagMember}`)).newPage();
        await openEditorial(memberManagerPage, tagMember, memberSubmissionId);
        await openContributors(memberManagerPage);
        const memberModal = await openContributorEditor(memberManagerPage, memberAuthor);
        await requestVerification(memberManagerPage, orcidField(memberModal));
        await expect(orcidField(memberModal)).toContainText(REQUESTED_TEXT);
        await memberModal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(memberModal).toHaveCount(0);

        // The field per contributor type, back on the first press's "Add
        // Contributor" (Fields, contributor's ORCID iD field): no ORCID iD
        // field for "Organization or group" nor "Anonymous", each absence
        // read once the form has redrawn for that type (its own fields in,
        // the person's out); "Person" brings the field back with "Request
        // verification", the positive control taken on the same form.
        const contributors = new ContributorsScreen(managerPage);
        const addDialog = await contributors.openAdd();
        await expect(contributors.typeRadio(addDialog, 'Person')).toBeChecked();
        await contributors.typeRadio(addDialog, 'Organization or group').check();
        await expect(contributors.typeRadio(addDialog, 'Organization or group')).toBeChecked();
        await expect(contributors.field(addDialog, /^Organization Name/)).toBeVisible();
        await expect(contributors.field(addDialog, /^Given Name/)).toHaveCount(0);
        await expect(orcidField(addDialog)).toHaveCount(0);
        await expect(addDialog.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
        await contributors.typeRadio(addDialog, 'Anonymous').check();
        await expect(contributors.typeRadio(addDialog, 'Anonymous')).toBeChecked();
        await expect(contributors.field(addDialog, /^Email/)).toBeVisible();
        await expect(contributors.field(addDialog, /^Organization Name/)).toHaveCount(0);
        await expect(contributors.field(addDialog, /^Given Name/)).toHaveCount(0);
        await expect(orcidField(addDialog)).toHaveCount(0);
        await expect(addDialog.getByRole('button', {name: 'Request verification'})).toHaveCount(0);
        await contributors.typeRadio(addDialog, 'Person').check();
        await expect(contributors.field(addDialog, /^Given Name/)).toBeVisible();
        await expect(orcidField(addDialog)).toHaveCount(1);
        await expect(orcidField(addDialog).getByRole('button', {name: 'Request verification'})).toBeVisible();

        // A contributor being added, on the same form with "Person" chosen:
        // the dialog adds that the email waits for the save (Rule 8).
        await contributors.fillPersonFields(addDialog, {
            given: 'Nova',
            email: novaRecipient,
            country: 'Canada',
        });
        const addField = orcidField(addDialog);
        const addDialogText = await requestVerification(managerPage, addField, {saved: false});
        expect(addDialogText).toContain(REQUEST_QUESTION);
        expect(addDialogText).toContain(REQUEST_ON_CREATE);
        await expect(addField).toContainText(REQUESTED_TEXT);

        // The mail is queued-job mail: drain the queue, then read the
        // contributors' mailboxes (recipient-scoped). The drain delivers the
        // resend and the member press's request; Nova's is still only
        // remembered.
        runJobs();
        const summary = await pkpMail.find({to: recipient, subject: SUBJECT_PUBLIC});
        expect(summary.From.Address).toBe(`contact-${tag}@mail.test`);
        expect(summary.From.Name).toBe(`ORCID Contact ${tag}`);
        const full = await pkpMail.fullMessage(summary.ID);
        const links = orcidEmailLinks(full.HTML);
        expect(links.authorization).toContain('sandbox.orcid.org'); // leads to ORCID's (sandbox) site
        expect(links.about).toContain(`/${tag}/orcid/about`);
        // Recorded, never followed: OAuth cannot complete from this install.
        // The wording (Rule 14a): greeted by name, the title in quotes, the
        // press's default email signature at the close.
        const pressName = `Scratch context ${tag}`;
        const text = orcidEmailText(full.HTML);
        expect(text).toMatch(new RegExp(`^Dear ${author},`));
        expect(text).toContain(
            `You have been listed as an author on a manuscript submission "Orcid Book ${tag}" to ${pressName}.`
        );
        expect(text).toMatch(new RegExp(`This is an automated message from ${pressName}\\.$`));
        // The resend: a second "Submission ORCID" in the same mailbox (Rule 8).
        await expect
            .poll(() => pkpMail.count({to: recipient, subject: SUBJECT_PUBLIC}), {timeout: 20_000})
            .toBe(2);

        // The member-API press's contributor: "Requesting ORCID record
        // access", the same two links, From that press's contact (Rule 14).
        const memberSummary = await pkpMail.find({to: memberRecipient, subject: SUBJECT_MEMBER});
        expect(memberSummary.From.Address).toBe(`contact-${tagMember}@mail.test`);
        expect(memberSummary.From.Name).toBe(`ORCID Contact ${tagMember}`);
        const memberFull = await pkpMail.fullMessage(memberSummary.ID);
        const memberLinks = orcidEmailLinks(memberFull.HTML);
        expect(memberLinks.authorization).toContain('sandbox.orcid.org');
        expect(memberLinks.about).toContain(`/${tagMember}/orcid/about`);
        const memberPressName = `Scratch context ${tagMember}`;
        const memberText = orcidEmailText(memberFull.HTML);
        expect(memberText).toMatch(new RegExp(`^Dear ${memberAuthor},`));
        expect(memberText).toContain(
            `You have been listed as an author on the manuscript submission "Orcid Book ${tagMember}" to ${memberPressName}.`
        );
        expect(memberText).toMatch(new RegExp(`This is an automated message from ${memberPressName}\\.$`));
        expect(await pkpMail.count({to: recipient, subject: SUBJECT_MEMBER})).toBe(0);
        expect(await pkpMail.count({to: memberRecipient, subject: SUBJECT_PUBLIC})).toBe(0);

        // The member-API contributor, "Deny" at ORCID (Rules 2a, 6b, 9):
        // ORCID's own consent screen is never driven (footnote s); the
        // address it returns the browser to on "Deny" is the email link's
        // redirect_uri with ORCID's denial answer added, opened signed out
        // in a browser of the contributor's own, on this worker's server.
        const memberRedirect = new URL(
            /** @type {string} */ (new URL(memberLinks.authorization).searchParams.get('redirect_uri'))
        );
        expect(memberRedirect.pathname).toContain(`/${tagMember}/orcid/verify`);
        expect(memberRedirect.searchParams.get('token')).toBeTruthy();
        const deniedAddress = `${memberRedirect.pathname}${memberRedirect.search}${DENIAL}`;
        const contributorContext = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        try {
            const contributorPage = await contributorContext.newPage();
            const orcidPage = new OrcidVerifyPage(contributorPage);
            const firstStatus = await orcidPage.goto(deniedAddress);
            expect(firstStatus).toBe(200);
            await expect(orcidPage.message).toContainText(DENIED_TEXT);
            await expect(orcidPage.message).not.toContainText(STALE_TEXT);
            // Opened a second time, the same address answers the stale
            // link: the denial voided it (Rule 6b). The denied wording,
            // present on the first read above, is gone from this one.
            const secondStatus = await orcidPage.goto(deniedAddress);
            expect(secondStatus).toBe(200);
            await expect(orcidPage.message).toContainText(STALE_TEXT);
            await expect(orcidPage.message).not.toContainText(DENIED_TEXT);
        } finally {
            await contributorContext.close();
        }

        // Nova's mailbox holds nothing yet: the request waits for the save
        // (the silence is bounded by the two requests the same drain
        // delivered).
        await pkpMail.expectNone({
            to: novaRecipient,
            afterControl: {to: recipient, subject: SUBJECT_PUBLIC},
        });
        await pkpMail.expectNone({
            to: novaRecipient,
            afterControl: {to: memberRecipient, subject: SUBJECT_MEMBER},
        });

        // The What-is-ORCID link in each email: each press's page renders,
        // and the member-API press's "How and why" section differs (Rule 10).
        // Read in a page of its own: the add form stays open behind.
        const about = new AboutOrcidPage(await managerPage.context().newPage());
        await about.goto(links.about);
        const publicHowAndWhy = await about.howAndWhyText();
        await about.goto(memberLinks.about);
        const memberHowAndWhy = await about.howAndWhyText();
        expect(publicHowAndWhy.length).toBeGreaterThan(0);
        expect(memberHowAndWhy.length).toBeGreaterThan(0);
        expect(memberHowAndWhy).toContain(DEPOSIT_SENTENCE);
        expect(publicHowAndWhy).not.toContain(DEPOSIT_SENTENCE);

        // Control: save the new contributor; the next drain delivers Nova's
        // request email (Rule 8).
        await contributors.setRole(addDialog, 'Author', true);
        await contributors.savePanel(addDialog);
        await expect(contributors.row('Nova')).toBeVisible();
        runJobs();
        const novaSummary = await pkpMail.find({to: novaRecipient, subject: SUBJECT_PUBLIC});
        expect(novaSummary.From.Address).toBe(`contact-${tag}@mail.test`);
        const novaFull = await pkpMail.fullMessage(novaSummary.ID);
        expect(orcidEmailLinks(novaFull.HTML).authorization).toContain('sandbox.orcid.org');
    });

    test('S8: accepting a submission emails contributors only while the toggle is on', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tagOn = makeTag('s8n', testInfo);
        const tagOff = makeTag('s8f', testInfo);
        const verified = `ver${tagOn}`; // the second submission's submitter, iD verified (seeded)
        const seedFor = async (tag, sendMail) => {
            await ompApi.createContext({
                tag,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                    ...(tag === tagOn ? [{username: verified, roles: ['author']}] : []),
                ],
                orcid: {sendMailToAuthorsOnPublication: sendMail},
            });
            // Into External Review via the press's skip-internal entry
            // (Rule 13's trigger is the review-stage Accept).
            const {submissionId} = await ompApi.createSubmission({
                tag,
                context: tag,
                submitter: `aut${tag}`,
                decisions: ['skipInternalReview'],
                reviewRounds: [{stage: 'external', reviewers: []}],
            });
            return submissionId;
        };
        const subOn = await seedFor(tagOn, true);
        const subOff = await seedFor(tagOff, false);
        // The toggle-on press's second submission: its submitter's
        // contributor record holds a verified iD with the live access token
        // the OAuth flow stores (the seed's `author` key, 2026-09-13).
        const {submissionId: subVerified} = await ompApi.createSubmission({
            tag: `${tagOn}v`,
            context: tagOn,
            submitter: verified,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: []}],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });

        // Record Accept on the three monographs in review (Rule 13's trigger).
        const accept = async (tag, submissionId) => {
            const managerPage = await (await asUser(`mgr${tag}`)).newPage();
            const modal = await openEditorial(managerPage, tag, submissionId);
            await decisionButton(modal, DECISIONS.accept).click();
            await expect(
                managerPage.getByRole('heading', {level: 1, name: /Accept Submission/})
            ).toBeVisible({timeout: 15_000});
            await walkDecisionWizard(managerPage);
        };
        await accept(tagOn, subOn);
        await accept(tagOn, subVerified);
        await accept(tagOff, subOff);

        // One queue drain delivers everything the three accepts enqueued.
        runJobs();

        // Toggle on: the contributor without a verified iD receives the
        // Rule 14 request email ("Submission ORCID" under the public API),
        // carrying the personal authorization link.
        const onRecipient = `aut${tagOn}@mail.test`;
        const summary = await pkpMail.find({to: onRecipient, subject: SUBJECT_PUBLIC});
        const full = await pkpMail.fullMessage(summary.ID);
        expect(orcidEmailLinks(full.HTML).authorization).toContain('sandbox.orcid.org');

        // A contributor already verified: nothing arrives for the verified
        // submitter's address (Rule 13) — the first submission's email from
        // the SAME drain is the positive control, and the decision's own
        // notify-authors mail the same-recipient one.
        const verifiedRecipient = `${verified}@mail.test`;
        await pkpMail.find({to: verifiedRecipient, contains: 'accepted'});
        await pkpMail.expectNone({
            to: verifiedRecipient,
            subject: SUBJECT_PUBLIC,
            afterControl: {to: onRecipient, subject: SUBJECT_PUBLIC},
        });

        // Toggle off (control): the same accept sends no request email — the
        // silence is bounded by the toggle-on request mail from the SAME
        // drain, and the off-press contributor still got the decision's own
        // notify-authors mail (same-recipient positive control).
        const offRecipient = `aut${tagOff}@mail.test`;
        await pkpMail.find({to: offRecipient, contains: 'accepted'});
        await pkpMail.expectNone({
            to: offRecipient,
            subject: SUBJECT_PUBLIC,
            afterControl: {to: onRecipient, subject: SUBJECT_PUBLIC},
        });
    });

    test('S11 (absence): a press publishing for a contributor verified under the public API sends no re-authorization request', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        // Scenario 11 is {OJS OPS}: a press deposits nothing (OMP1), so the
        // re-authorization request it ends on never leaves a press. The same
        // Given and steps as the spec's (footnote s), on a press; the
        // positive control is a request the same drain delivers from the
        // same press after its switch, "Requesting ORCID record access",
        // which also shows the switch to the member API took.
        const tag = makeTag('s11', testInfo);
        const manager = `mgr${tag}`;
        const first = `aut${tag}`;
        const second = `bau${tag}`;
        await ompApi.createContext({
            tag,
            context: principalContact(tag),
            users: [
                {username: manager, roles: ['manager']},
                {username: first, roles: ['author']},
                {username: second, roles: ['author']},
            ],
            orcid: {}, // Public Sandbox
        });
        // Two monographs not yet published, each by its own contributor
        // whose iD was verified under the public API (the seed stores the
        // public scope on a Public Sandbox press).
        const published = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: first,
            title: `Orcid Book ${tag}`,
            decisions: ['skipExternalReview', 'sendToProduction'],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });
        const {submissionId: unpublishedId} = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: second,
            title: `Orcid Book ${tag}b`,
            decisions: ['skipExternalReview', 'sendToProduction'],
            author: {orcid: TEST_ORCID, orcidIsVerified: true},
        });
        const firstRecipient = `${first}@mail.test`;
        const secondRecipient = `${second}@mail.test`;
        const novaRecipient = `nova-${tag}@mail.test`;

        // The "ORCID" tab: "Member Sandbox" under "ORCID API", saved.
        const managerPage = await (await asUser(manager)).newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.apiSelect).toHaveValue('publicSandbox');
        await settings.apiSelect.selectOption({label: 'Member Sandbox'});
        await settings.save();
        await settings.goto();
        await expect(settings.apiSelect).toHaveValue('memberSandbox');

        // The control's request: a contributor added to the unpublished
        // monograph, its verification requested on the add form and sent
        // with the save (Rule 8), under the member API now (Rule 14).
        await openEditorial(managerPage, tag, unpublishedId);
        await openContributors(managerPage);
        const contributors = new ContributorsScreen(managerPage);
        const addDialog = await contributors.openAdd();
        await contributors.fillPersonFields(addDialog, {given: 'Nova', email: novaRecipient, country: 'Canada'});
        await requestVerification(managerPage, orcidField(addDialog), {saved: false});
        await contributors.setRole(addDialog, 'Author', true);
        await contributors.savePanel(addDialog);
        await expect(contributors.row('Nova')).toBeVisible();

        // Publishing the first monograph on its publication's screen.
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(published.submissionId, {
            menuKey: `publication_${published.publicationId}_titleAbstract`,
        });
        await expect(managerPage.getByRole('heading', {name: 'Publication: Title & Abstract'})).toBeVisible({
            timeout: 30_000,
        });
        await publishShownVersion(managerPage);

        // One drain runs whatever the publish and the request queued.
        runJobs();

        // Control: the added contributor's request arrived, the member-API
        // subject line, from the press's principal contact.
        const control = await pkpMail.find({to: novaRecipient, subject: SUBJECT_MEMBER});
        expect(control.From.Address).toBe(`contact-${tag}@mail.test`);

        // The published monograph's contributor: no re-authorization request
        // (OMP1), nor any other ORCID request; the unpublished one's: none
        // either.
        for (const subject of [SUBJECT_REAUTHORIZE, SUBJECT_MEMBER, SUBJECT_PUBLIC]) {
            await pkpMail.expectNone({
                to: firstRecipient,
                subject,
                afterControl: {to: novaRecipient, subject: SUBJECT_MEMBER},
            });
            await pkpMail.expectNone({
                to: secondRecipient,
                subject,
                afterControl: {to: novaRecipient, subject: SUBJECT_MEMBER},
            });
        }
    });

    test('S12: an Assistant with the Permissions box requests and deletes a contributor\'s iD; one without is offered no Edit', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const author = `aut${tag}`; // the submitter: the contributor with the unauthenticated iD
        const first = `cea${tag}`; // the Assistant whose assignment has the "Permissions" box
        const second = `ceb${tag}`; // the Assistant whose assignment has not
        const plainFamily = `Plain${tag}`; // the contributor without an iD
        const plainRecipient = `plain-${tag}@mail.test`;
        await ompApi.createContext({
            tag,
            users: [
                {username: author, roles: ['author']},
                {username: first, roles: ['copyeditor']},
                {username: second, roles: ['copyeditor']},
            ],
            orcid: {}, // Public Sandbox → "Submission ORCID" (Rule 14)
        });
        // The press's Assistant is a Copyeditor, assigned on the Copyediting
        // stage (the monograph walked there by skipping external review):
        // the stage where this group reaches Publication › Contributors, as
        // the Copyeditor of note f-a5's walk did (footnote s).
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Orcid Book ${tag}`,
            decisions: ['skipExternalReview'],
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
            contributors: [{givenName: 'Nora', familyName: plainFamily, email: plainRecipient}],
            participants: [
                {username: first, role: 'copyeditor', canChangeMetadata: true},
                {username: second, role: 'copyeditor', canChangeMetadata: false},
            ],
        });

        // The first Assistant, the contributor without an iD: "Request
        // verification", its question, "Yes" (Actors row 5). The field's
        // own text after the press is not read (A5): the mailbox is.
        const firstPage = await (await asUser(first)).newPage();
        await openEditorial(firstPage, tag, submissionId);
        const firstList = new ContributorsScreen(firstPage);
        await firstList.openFromWorkflow();
        await expect(firstList.row(plainFamily).getByRole('button', {name: 'Edit', exact: true})).toBeVisible();
        await expect(firstList.row(author).getByRole('button', {name: 'Edit', exact: true})).toBeVisible();
        let modal = await openContributorEditor(firstPage, plainFamily);
        const plainField = orcidField(modal);
        await expect(plainField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        const dialogText = await requestVerification(firstPage, plainField);
        expect(dialogText).toContain(REQUEST_QUESTION);
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);

        // That contributor's mailbox: the request email under the public
        // API, with the personal authorization link (Rules 8, 14).
        runJobs();
        const summary = await pkpMail.find({to: plainRecipient, subject: SUBJECT_PUBLIC});
        const full = await pkpMail.fullMessage(summary.ID);
        expect(orcidEmailLinks(full.HTML).authorization).toContain('sandbox.orcid.org');

        // The first Assistant, the contributor with the unauthenticated iD:
        // the hollow-icon iD link, the note and "Delete" (Actors row 6).
        modal = await openContributorEditor(firstPage, author);
        const authorField = orcidField(modal);
        const idLink = authorField.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        await expect(idLink).toBeVisible();
        await expect(hollowOrcidIcon(authorField)).toBeVisible();
        await expect(solidOrcidIcon(authorField)).toHaveCount(0);
        await expect(authorField).toContainText(UNVERIFIED_NOTE);
        await deleteOrcid(firstPage, authorField);
        // Closed without saving; the workflow loaded afresh, so the reopened
        // form reads the saved state, not the one the browser held (A5).
        await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(modal).toHaveCount(0);
        await openEditorial(firstPage, tag, submissionId);
        await firstList.openFromWorkflow();
        modal = await openContributorEditor(firstPage, author);
        const reopened = orcidField(modal);
        await expect(reopened.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(reopened.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())})).toHaveCount(0);
        await expect(reopened).not.toContainText('(unauthenticated)');
        await expect(hollowOrcidIcon(reopened)).toHaveCount(0);

        // Control: the second Assistant, without the box, on the same list:
        // both contributors listed (and offered "Edit" to the first
        // Assistant above), neither offered "Edit" here, so no ORCID iD
        // field is reached (Actors row 5).
        const secondPage = await (await asUser(second)).newPage();
        await openEditorial(secondPage, tag, submissionId);
        const secondList = new ContributorsScreen(secondPage);
        await secondList.openFromWorkflow();
        await expect(secondList.row(plainFamily)).toBeVisible();
        await expect(secondList.row(author)).toBeVisible();
        await expect(secondList.rows()).toHaveCount(2);
        await expect(secondList.panel().getByRole('button', {name: 'Edit', exact: true})).toHaveCount(0);
    });
});
