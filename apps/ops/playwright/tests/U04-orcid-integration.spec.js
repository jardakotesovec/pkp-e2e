// @ts-check
/**
 * @file playwright/tests/U04-orcid-integration.spec.js
 *
 * ORCID integration — OPS suite, one test per canonical scenario the spec
 * runs on a preprint server (vocabulary per the application glossary:
 * "journal" = preprint server, "Journal Manager" = Preprint Server Manager).
 * Parallel-safe scenarios live here (S1–S3, S5–S7, S10, plus the two
 * absence tests for the scenarios OPS cannot run — S8 and S9); the two scenarios that
 * assert on queued-job ORCID email (S4, S11) live in
 * tests/serial/U04-orcid-integration.spec.js — ORCID mail only reaches Mailpit
 * after an explicit queue-worker run, which must never happen while parallel
 * agents seed (patterns.md parallel lesson 7).
 * Spec: docs/specs/U04-orcid-integration.md
 *
 * Not covered, by register ID: A4 🐞, A5 🐞, A8 🐞, A11 🐞, A14 🐞,
 * A15 🐞, A16 🐞, A17 🐞, A18 🐞, A21 🐞, A22 🐞, A23 🐞, A28 🐞, A29 🐞,
 * OPS2 🐞, A3 ❓, A6 ❓, A7 ❓, A19 ❓, A20 ❓, A30 ❓, OPS1 ❓.
 *
 * Every test seeds its own scratch preprint server via the scenario
 * endpoints (publicknowledge and the seeded roster stay untouched); ORCID
 * enablement and iD fixture states use the U4 scenario passthroughs (context
 * `orcid`, users[] `orcid`/`orcidIsVerified`, submission `author`).
 */
const {test, expect} = require('../support/fixtures.js');
const {
    OrcidSettingsTab,
    ProfileIdentityPage,
    AboutOrcidPage,
    leaveUsersAndRoles,
    expectOrcidIcons,
    openEditorialWorkflow,
    openContributors,
    openContributorEditor,
    orcidField,
    requestVerification,
    REQUEST_QUESTION,
    REQUESTED_TEXT,
    DEPOSIT_SENTENCE,
} = require('../pages/OrcidPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {RegisterPage, RegistrationCompletePage} = require('../pages/RegistrationPages.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {
    STEPS,
    expectWizardOpen,
    expectStep,
    continueTo,
    openContributorEdit,
} = require('../pages/SubmissionWizardPages.js');

/** A seedable test iD (ORCID's own example iD, sandbox-hosted). */
const TEST_ORCID = 'https://sandbox.orcid.org/0000-0002-1825-0097';

const UNVERIFIED_NOTE =
    'This ORCID has not been verified. Please remove this unverified ORCID and request verification from the user/author directly.';

/** Unique per-run tag: single alphanumeric token, carries app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u4${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

// Re-enabled 2026-08-26 (maintainer): the dead-port proxy + sandbox-only dummy
// credentials stand — no real ORCID traffic is possible from these tests
// (see header); S2's popup asserts the sandbox URL only, without driving it,
// and its browser-side requests to ORCID are stubbed (support/orcid.js).
test.describe('ORCID integration', () => {
    test('S1: turning ORCID on adds the profile block; off removes it', {tag: '@smoke'}, async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const manager = `mgr${tag}`;
        // No orcid passthrough here — the settings tab itself is under test.
        await opsApi.createContext({tag, users: [{username: manager, roles: ['manager']}]});

        const managerContext = await asUser(manager);
        const managerPage = await managerContext.newPage();
        const settings = new OrcidSettingsTab(managerPage, tag);
        await settings.goto();
        // The profile's Identity tab, in another browser tab of the same session.
        const profile = new ProfileIdentityPage(await managerContext.newPage(), tag);

        // Off by default; the API/credential fields only appear once ticked.
        await expect(settings.enableCheckbox).not.toBeChecked();
        await expect(settings.apiSelect).toHaveCount(0);
        await settings.enableCheckbox.check();
        await expect(settings.apiSelect).toBeVisible();

        // Credentials empty: "Save" is refused in the page — both boxes
        // flagged, no request sent — and nothing is saved: the Identity tab
        // still shows no ORCID field (Rules 1, 4; Fields "Client ID" /
        // "Client Secret").
        await expect(settings.clientIdInput).toHaveValue('');
        await expect(settings.clientSecretInput).toHaveValue('');
        const sent = await settings.saveRefused();
        await expect(settings.errorSummary).toHaveText(/Please correct 2 errors\./);
        await expect(settings.clientIdError).toHaveText('This field is required.');
        await expect(settings.clientSecretError).toHaveText('This field is required.');
        expect(sent).toEqual([]);
        await profile.goto();
        await expect(profile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(profile.orcidContainer).toHaveCount(0);

        // Credentials filled: "Public Sandbox" and the placeholder pair; the
        // save does not check them against ORCID.
        await settings.apiSelect.selectOption({label: 'Public Sandbox'});
        await settings.clientIdInput.fill('APP-TEST');
        await settings.clientSecretInput.fill('test-secret');
        await settings.save();

        // The profile's Identity tab now offers the connect block (Rule 5) —
        // the positive control for the empty read after the refused save.
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();
        await expect(profile.connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(profile.aboutLink).toBeVisible();

        // A City left unsaved survives a trip to "Roles" and back, and is
        // dropped without a question once the manager leaves Users & Roles
        // for Settings › Server (Rule 1).
        await settings.cityInput.fill('Vancouver');
        await settings.openSiblingTab('Roles');
        await expect(settings.cityInput).toHaveValue('Vancouver');
        const asked = await leaveUsersAndRoles(managerPage, tag);
        expect(asked).toEqual([]);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.cityInput).toHaveValue('');

        // Settings › Website › Plugins, "Installed Plugins": no ORCID row
        // (Rule 16) — read once the list shows a shipped plugin's row.
        const website = new WebsitePluginsPage(managerPage, tag);
        await website.goto();
        await expect(website.innerTabs.filter({hasText: 'Installed Plugins'})).toHaveAttribute('aria-selected', 'true');
        await expect(website.list.row('webfeedplugin')).toBeVisible();
        await expect(website.list.pluginRows.filter({hasText: /ORCID/i})).toHaveCount(0);
        const names = (await website.list.outline()).flatMap((category) => category.names);
        expect(names).toContain('Web Feed Plugin');
        expect(names.filter((name) => /orcid/i.test(name))).toEqual([]);

        // Untick and save (control): the tab kept the saved state, and the
        // Identity tab shows no ORCID field at all (Rule 4).
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await settings.enableCheckbox.uncheck();
        await settings.save();

        await profile.goto();
        await expect(profile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(profile.orcidContainer).toHaveCount(0);
    });

    test('S2: the connect button opens the ORCID sign-in popup', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const author = `aut${tag}`;
        await opsApi.createContext({
            tag,
            users: [{username: author, roles: ['author']}],
            orcid: {},
        });

        const userPage = await (await asUser(author)).newPage();
        const profile = new ProfileIdentityPage(userPage, tag);
        await profile.goto();

        // Pressing the button opens a small popup on an ORCID sandbox sign-in
        // address (Public Sandbox config) while the profile stays put. The
        // test never drives past its address: ORCID's site is answered
        // locally (pressConnect), so the popup does not wait on ORCID.
        const popup = await profile.pressConnect();
        await expect
            .poll(() => popup.url(), {timeout: 15_000})
            .toMatch(/sandbox\.orcid\.org\/[^?]*\?.*client_id=/);
        expect(popup.url()).toContain('authorizeOrcid');
        expect(userPage.url()).toContain('/user/profile');
        await popup.close();
        // The "What is ORCID?" link beside the button is register finding A4
        // (its click opens this same popup) — not asserted here; the page it
        // names is covered by URL in S6.
    });

    test('S3: a verified iD is removed from the profile via Delete', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s3', testInfo);
        const holder = `usr${tag}`;
        const unauth = `una${tag}`;
        await opsApi.createContext({
            tag,
            users: [
                {username: holder, roles: ['author'], orcid: TEST_ORCID, orcidIsVerified: true},
                {username: unauth, roles: ['author'], orcid: TEST_ORCID, orcidIsVerified: false},
            ],
            orcid: {},
        });

        const userPage = await (await asUser(holder)).newPage();
        const profile = new ProfileIdentityPage(userPage, tag);
        await profile.goto();

        // Verified state: the bare-iD link plus Delete; the connect button
        // and the "What is ORCID?" link beside it are gone (Rule 5). The
        // absences are read once the verified link is on screen.
        await expect(profile.orcidLink).toBeVisible();
        await expect(profile.orcidLink).toHaveAttribute('href', TEST_ORCID);
        await expect(profile.orcidLink).not.toContainText('(unauthenticated)');
        await expectOrcidIcons(profile.orcidLink, ['solid']);
        await expect(profile.deleteButton).toBeVisible();
        await expect(profile.connectButton).toHaveCount(0);
        await expect(profile.aboutLink).toHaveCount(0);
        await expect(profile.orcidContainer.getByText('What is ORCID?')).toHaveCount(0);

        // The second user's Identity tab, unauthenticated iD: the iD as a
        // hollow-icon link suffixed "(unauthenticated)" and the "Authorize
        // and Connect your ORCID iD" button (Rule 5) — the positive control
        // for the first tab's missing button and link.
        const unauthPage = await (await asUser(unauth)).newPage();
        const unauthProfile = new ProfileIdentityPage(unauthPage, tag);
        await unauthProfile.goto();
        await expect(unauthProfile.unauthenticatedLink).toBeVisible();
        await expect(unauthProfile.unauthenticatedLink).toHaveAttribute('href', TEST_ORCID);
        await expect(unauthProfile.unauthenticatedLink).toContainText('(unauthenticated)');
        await expect(unauthProfile.unauthenticatedLink.locator('svg')).toHaveCount(1);
        await expectOrcidIcons(unauthProfile.unauthenticatedLink, ['hollow']);
        await expect(unauthProfile.orcidLink).toHaveCount(0);
        await expect(unauthProfile.connectButton).toBeVisible();
        await expect(unauthProfile.connectButton).toContainText('Authorize and Connect your ORCID iD');
        await expect(unauthProfile.aboutLink).toBeVisible();
        await expect(unauthProfile.deleteButton).toHaveCount(0);

        // Delete opens a window titled "Confirm" with the question, "OK" and
        // "Cancel"; "OK" removes the iD at once — no separate save (Rule 6c).
        await profile.deleteButton.click();
        const dialog = profile.deleteWindow;
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('heading', {name: 'Confirm', exact: true})).toBeVisible();
        await expect(dialog.getByRole('button')).toHaveText(['OK', 'Cancel']);
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();

        await expect(profile.connectButton).toBeVisible();
        await expect(profile.orcidLink).toHaveCount(0);

        // Persisted: a fresh load still shows the connect state.
        await profile.goto();
        await expect(profile.connectButton).toBeVisible();
        await expect(profile.connectButton).toContainText('Create or Connect your ORCID iD');
        await expect(profile.deleteButton).toHaveCount(0);
    });

    test('S5: a contributor\'s unauthenticated iD is removed via Delete', async ({asUser, opsApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await opsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            orcid: {},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            author: {orcid: TEST_ORCID, orcidIsVerified: false},
        });

        const managerPage = await (await asUser(manager)).newPage();
        await openEditorialWorkflow(managerPage, tag, submissionId);
        await openContributors(managerPage);
        const modal = await openContributorEditor(managerPage, author);

        // Unauthenticated state: the suffixed iD link, the not-verified
        // warning, and Delete (Fields table; Rule 8c).
        const field = orcidField(modal);
        const idLink = field.getByRole('link', {name: new RegExp(TEST_ORCID.split('/').pop())});
        await expect(idLink).toBeVisible();
        await expect(field).toContainText('(unauthenticated)');
        await expect(field).toContainText(UNVERIFIED_NOTE);
        await expectOrcidIcons(field, ['hollow']);

        await field.getByRole('button', {name: 'Delete', exact: true}).click();
        const dialog = managerPage
            .getByRole('dialog')
            .filter({hasText: 'Are you sure you want to remove this ORCID?'});
        await expect(dialog).toContainText('Delete ORCID');
        const deleted = managerPage.waitForResponse(
            (response) => response.url().includes('/orcid/deleteForAuthor/') && response.ok()
        );
        await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
        await deleted;

        // The field reverts to the no-iD state offering a fresh request.
        await expect(field.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(idLink).toHaveCount(0);
        await expect(field).not.toContainText('(unauthenticated)');
    });

    test('S6: the public ORCID pages render by URL', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const tagOff = makeTag('s6f', testInfo);
        const managerOff = `mgr${tagOff}`;
        // The first preprint server on "Public Sandbox"; the second saved
        // "Member Sandbox" and is then turned off on screen by its manager.
        await opsApi.createContext({tag, orcid: {}});
        await opsApi.createContext({
            tag: tagOff,
            users: [{username: managerOff, roles: ['manager']}],
            orcid: {apiType: 'memberSandbox'},
        });

        // The second server's manager unticks "Enable ORCID functionality"
        // and presses the tab's "Save"; the tab, opened again, keeps it off.
        const managerPage = await (await asUser(managerOff)).newPage();
        const settings = new OrcidSettingsTab(managerPage, tagOff);
        await settings.goto();
        await expect(settings.enableCheckbox).toBeChecked();
        await expect(settings.apiSelect).toHaveValue('memberSandbox');
        await settings.enableCheckbox.uncheck();
        await expect(settings.apiSelect).toHaveCount(0);
        await settings.save();
        await settings.goto();
        await expect(settings.enableCheckbox).not.toBeChecked();
        await expect(settings.apiSelect).toHaveCount(0);

        // Signed-out visitor (the default page carries no session), addresses
        // typed directly — both render inside the preprint server's chrome
        // (Rule 10; Rule 9's failure landing).
        const about = new AboutOrcidPage(page);
        await about.goto(tag);
        await expect(about.header).toContainText(`Scratch context ${tag}`);
        await expect(about.footer).toBeVisible();
        await expect(about.footerBrandLink(tag)).toBeVisible();
        // "Public Sandbox": the "How and why" section has its text but no
        // deposit sentence (Rule 10a); the server-rendered page is settled
        // once its three headings show (goto), and the second server's same
        // read below is the positive control.
        const publicHowAndWhy = await about.howAndWhyText();
        expect(publicHowAndWhy).toContain('correctly identified');
        expect(publicHowAndWhy).not.toContain(DEPOSIT_SENTENCE);

        await page.goto(`/index.php/${tag}/orcid/verify`);
        await expect(page.getByRole('heading', {name: 'ORCID Authorization'})).toBeVisible();
        await expect(
            page.getByText('Your ORCID iD could not be verified. The link is no longer valid.')
        ).toBeVisible();
        // The page's closing contact sentence is register finding A8 🐞 (it
        // says "journal manager" verbatim on a preprint server) — not
        // asserted; see the header.

        // The server that turned ORCID off: its page still renders, inside
        // its own chrome, and its "How and why" section still carries the
        // member-API deposit sentence — the section follows the API last
        // saved (Rule 10a).
        await about.goto(tagOff);
        await expect(about.header).toContainText(`Scratch context ${tagOff}`);
        await expect(about.footerBrandLink(tagOff)).toBeVisible();
        await expect(about.body).toContainText(DEPOSIT_SENTENCE);
        const offHowAndWhy = await about.howAndWhyText();
        expect(offHowAndWhy).toContain('correctly identified');
        expect(offHowAndWhy).toContain(DEPOSIT_SENTENCE);
    });

    test('S7: a preprint server with ORCID off shows none of it', async ({page, asUser, opsApi}, testInfo) => {
        test.slow();
        const tagOff = makeTag('s7f', testInfo);
        const tagOn = makeTag('s7n', testInfo);
        const seedFor = (tag, orcid) =>
            opsApi.createContext({
                tag,
                users: [
                    {username: `mgr${tag}`, roles: ['manager']},
                    {username: `aut${tag}`, roles: ['author']},
                ],
                ...(orcid ? {orcid: {}} : {}),
            });
        await seedFor(tagOff, false);
        await seedFor(tagOn, true);
        const {submissionId: subOff} = await opsApi.createSubmission({
            tag: tagOff, context: tagOff, submitter: `aut${tagOff}`,
        });
        const {submissionId: subOn} = await opsApi.createSubmission({
            tag: tagOn, context: tagOn, submitter: `aut${tagOn}`,
        });

        // Registration page (signed out): no ORCID block on the off server;
        // the enabled server shows it (positive control).
        await page.goto(`/index.php/${tagOff}/user/register`);
        await expect(page.getByRole('button', {name: 'Register', exact: true})).toBeVisible();
        await expect(page.locator('#connect-orcid-button')).toHaveCount(0);
        await page.goto(`/index.php/${tagOn}/user/register`);
        await expect(page.locator('#connect-orcid-button')).toBeVisible();

        // The site-level Register page (the site's own index/user/register,
        // present because the install hosts more than one server): no ORCID
        // block either (Actors row 3), while the enabled server's Register
        // page offers "Create or Connect your ORCID iD" at the top of its
        // form — the button precedes the form's first box in DOM order.
        const register = new RegisterPage(page);
        await register.goto('index');
        await expect(register.heading).toBeVisible();
        await expect(register.contextsLegend).toBeVisible();
        await expect(register.registerButton).toBeVisible();
        await expect(register.form.locator('#connect-orcid-button')).toHaveCount(0);
        await expect(page.locator('#connect-orcid-button')).toHaveCount(0);
        await register.goto(tagOn);
        await expect(register.heading).toBeVisible();
        const onConnect = register.form.locator('#connect-orcid-button');
        await expect(onConnect).toBeVisible();
        await expect(onConnect).toContainText('Create or Connect your ORCID iD');
        await expect(register.givenNameInput).toBeVisible();
        await expect(
            register.form.locator('#connect-orcid-button, input#givenName').first()
        ).toHaveAttribute('id', 'connect-orcid-button');

        // Registering without connecting (Rule 7): the form is U02's, filled
        // with the throwaway username fn-s names; only the completion is
        // asserted, the connect button never pressed (no popup opens) and
        // the form's hidden iD left empty.
        const registrant = `u04s7-${tagOn}`;
        await register.fill({
            givenName: 'Seven',
            familyName: 'Register',
            affiliation: 'Scratch Institute',
            country: 'Canada',
            email: `${registrant}@mail.test`,
            username: registrant,
            password: `${registrant}${registrant}`,
            password2: `${registrant}${registrant}`,
        });
        if (await register.privacyConsentBox.count()) {
            await register.privacyConsentBox.check();
        }
        await expect(register.form.locator('input[name="orcid"]')).toHaveValue('');
        let popupOpened = false;
        page.once('popup', () => {
            popupOpened = true;
        });
        await expect(onConnect).toBeVisible();
        await register.submit();
        await new RegistrationCompletePage(page).expectShown();
        expect(popupOpened).toBe(false);

        // Profile Identity tab: no ORCID field at all on the off server;
        // the connect block on the enabled one (Rules 4–5).
        const offProfile = new ProfileIdentityPage(
            await (await asUser(`aut${tagOff}`)).newPage(), tagOff
        );
        await offProfile.goto();
        await expect(offProfile.form.locator('input[name^="givenName"]')).toBeVisible();
        await expect(offProfile.orcidContainer).toHaveCount(0);
        const onProfile = new ProfileIdentityPage(
            await (await asUser(`aut${tagOn}`)).newPage(), tagOn
        );
        await onProfile.goto();
        await expect(onProfile.connectButton).toBeVisible();

        // Contributor form: no ORCID iD field on the off server; the field
        // with its request control on the enabled one (Rule 8).
        const offManagerPage = await (await asUser(`mgr${tagOff}`)).newPage();
        await openEditorialWorkflow(offManagerPage, tagOff, subOff);
        await openContributors(offManagerPage);
        const offModal = await openContributorEditor(offManagerPage, `aut${tagOff}`);
        await expect(offModal.locator('#contributor-email-control')).toBeVisible();
        await expect(offModal.getByText('ORCID iD')).toHaveCount(0);

        const onManagerPage = await (await asUser(`mgr${tagOn}`)).newPage();
        await openEditorialWorkflow(onManagerPage, tagOn, subOn);
        await openContributors(onManagerPage);
        const onModal = await openContributorEditor(onManagerPage, `aut${tagOn}`);
        await expect(orcidField(onModal).getByRole('button', {name: 'Request verification'})).toBeVisible();
    });

    test('S8 absence {OJS OMP}: no accepting decision exists to trigger the author emails', async ({asUser, opsApi}, testInfo) => {
        // Spec scenario 8 needs the decision Accept (or Skip Review) — the
        // Rule 13 trigger. A preprint server's decision roster has neither
        // (spec footnote f-ops1), so the scenario costs OPS this one absence
        // test: the trigger surface is not offered, each negative bounded by
        // a positive control taken the same way. The toggle the setting rides
        // on is register OPS1 ❓ — its presence/label is not asserted.
        const tag = makeTag('s8', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await opsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            // The Rule 13 setting is seeded ON: even armed, the server offers
            // no decision that could ever fire it.
            orcid: {sendMailToAuthorsOnPublication: true},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = await openEditorialWorkflow(managerPage, tag, submissionId);

        // Positive control (the decision area demonstrably renders): the two
        // decisions a submitted, unposted preprint offers (probe-groupD
        // item 18).
        const actionArea = workflow.locator('[data-cy="workflow-action-items"]');
        await expect(
            actionArea.getByRole('button', {name: 'Post the preprint'})
        ).toBeVisible();
        await expect(
            actionArea.getByRole('button', {name: 'Decline Submission'})
        ).toBeVisible();

        // No accepting decision anywhere in the dialog — neither the review
        // accept nor the skip-review accept (the OJS/OMP button labels).
        await expect(workflow.getByText('Accept Submission')).toHaveCount(0);
        await expect(workflow.getByText('Accept and Skip Review')).toHaveCount(0);
    });

    test('S9 absence {OJS}: no review surface offers "Send Review To ORCID"', async ({asUser, opsApi}, testInfo) => {
        // Spec scenario 9 lives on the Reviewers table of a journal's review
        // stage. OPS installs no review stage, so the scenario costs OPS this
        // one absence test: the row action's surface does not exist, with a
        // positive control per assertion taken through the same dialog.
        const tag = makeTag('s9', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await opsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            // Member API is Rule 12's precondition on a journal — seeded here
            // so the absence is not explained by a lesser configuration.
            orcid: {apiType: 'memberSandbox'},
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = await openEditorialWorkflow(managerPage, tag, submissionId);

        // Positive control: the workflow's own controls render.
        const actionArea = workflow.locator('[data-cy="workflow-action-items"]');
        await expect(
            actionArea.getByRole('button', {name: 'Post the preprint'})
        ).toBeVisible();

        // No reviewers list and no ORCID review action anywhere in the
        // dialog (bounded by the control just rendered).
        await expect(workflow.getByText('Reviewers', {exact: true})).toHaveCount(0);
        await expect(workflow.getByText('Send Review To ORCID')).toHaveCount(0);

        // Positive control for the ORCID half (taken through the same
        // dialog): ORCID is live on this server — the contributor form
        // offers its ORCID iD field with the request control.
        await openContributors(managerPage);
        const modal = await openContributorEditor(managerPage, author);
        await expect(
            orcidField(modal).getByRole('button', {name: 'Request verification'})
        ).toBeVisible();
    });

    test('S10: the Author\'s contributor list offers Edit on a preprint server; the wizard\'s step requests', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const manager = `mgr${tag}`;
        const author = `aut${tag}`;
        await opsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            orcid: {},
        });
        const submittedTitle = `subm${tag}`;
        const draftTitle = `draft${tag}`;
        const {submissionId: submitted} = await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: submittedTitle, submitted: true,
        });
        const {submissionId: draft} = await opsApi.createSubmission({
            tag: `${tag}d`, context: tag, submitter: author, title: draftTitle, submitted: false,
        });

        // The submitted submission, opened from the author's dashboard (My
        // Submissions › "View"): on a preprint server the submitting author
        // may edit their own not-yet-posted preprint's metadata (U41 OPS1),
        // so the Contributors list is NOT the spec's read-only one — the row
        // offers "Edit" and "Delete" beside "Add Contributor", and the
        // contributor form's ORCID iD field with "Request verification" is
        // reached from the dashboard too (T-ops-1, 2026-09-13: the spec's
        // {OJS OMP OPS} bullet holds for journals and presses only). The
        // screen is recorded as it is; nothing is requested here — the
        // wizard's step below is the request the scenario states.
        const authorPage = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(authorPage, tag);
        await mySub.goto();
        const row = await mySub.findRowByTag(submittedTitle);
        await mySub.viewButton(row).click();
        await mySub.expectWorkflowOpen();
        const contributors = new ContributorsScreen(authorPage);
        await contributors.openFromWorkflow();
        await expect(contributors.row(author)).toBeVisible();
        await expect(contributors.previewButton()).toBeVisible();
        await expect(contributors.addContributorButton()).toBeVisible();
        await expect(contributors.rowEditButton(author)).toBeVisible();
        await expect(contributors.rowDeleteButton(author)).toBeVisible();
        const dashboardModal = await openContributorEditor(authorPage, author);
        const dashboardField = orcidField(dashboardModal);
        await expect(dashboardField).toBeVisible();
        await expect(dashboardField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await dashboardModal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(dashboardModal).toHaveCount(0);

        // Back to the dashboard by address (the panel's own Close is U22's;
        // a fresh load is the settled way to leave it here). On a preprint
        // server the draft sits under "Active submissions" with "Complete
        // submission" (U22 OPS1); it reopens the wizard on Upload Files, and
        // "Continue" twice reaches Contributors, whose own contributor opens
        // for editing: the ORCID iD field offers "Request verification";
        // confirming the Rule 8 question flips the field (Actors row 5).
        // The email is queued mail this parallel suite never drains.
        await mySub.goto();
        const draftRow = await mySub.findRowByTag(draftTitle);
        await mySub.completeSubmissionButton(draftRow).click();
        await expectWizardOpen(authorPage);
        expect(authorPage.url()).toContain(`id=${draft}`);
        await expectStep(authorPage, STEPS.files);
        await continueTo(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.contributors);
        const wizardModal = await openContributorEdit(authorPage, author);
        const wizardField = orcidField(wizardModal);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toBeVisible();
        await expect(authorPage.getByRole('dialog').filter({hasText: REQUEST_QUESTION})).toHaveCount(0);
        const dialogText = await requestVerification(authorPage, wizardField);
        expect(dialogText).toContain(REQUEST_QUESTION);
        await expect(wizardField).toContainText(REQUESTED_TEXT);
        await expect(wizardField.getByRole('button', {name: 'Request verification'})).toHaveCount(0);

        // Control: the server Manager, in a browser of their own, opens the
        // submitted submission's Contributors list and edits the same
        // contributor: the ORCID iD field offers "Request verification"
        // (Rule 8) — the positive control for the author's missing field.
        const managerPage = await (await asUser(manager)).newPage();
        await openEditorialWorkflow(managerPage, tag, submitted);
        await openContributors(managerPage);
        const managerModal = await openContributorEditor(managerPage, author);
        await expect(orcidField(managerModal).getByRole('button', {name: 'Request verification'})).toBeVisible();
    });
});
