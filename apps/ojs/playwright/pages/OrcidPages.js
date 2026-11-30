/**
 * @file playwright/pages/OrcidPages.js
 *
 * OJS-local Page Objects and helpers for the ORCID integration feature
 * (spec: docs/specs/U04-orcid-integration.md).
 *
 * Surfaces:
 * - OrcidSettingsTab — the "ORCID" tab on Settings → Users & Roles
 *   (form panel #orcidSettings, OrcidSettingsForm).
 * - ProfileIdentityPage — the profile's Identity tab ORCID block
 *   (identityForm.tpl + orcidProfile.tpl: connect button, About link,
 *   verified #orcid-link, the unauthenticated iD link, #deleteOrcidButton).
 * - Contributor-panel helpers — the workflow's Publication → Contributors
 *   list (editable or the author's read-only one) and the contributor
 *   add/edit modal's "ORCID iD" field (FieldOrcid) with its "Request
 *   verification" dialog.
 * - AboutOrcidPage — the public "What is ORCID?" page (`/orcid/about`),
 *   its "How and why" section (public- or member-API text) and the
 *   journal's own footer around it.
 * - OrcidVerifyPage — the public "ORCID Authorization" page
 *   (`/orcid/verify`), opened at the return address an emailed
 *   authorization link names, with ORCID's answer added.
 * - orcidIconKind — tells the solid ORCID icon (verified) from the hollow
 *   one (unauthenticated) by the colour its first shape is filled with.
 *
 * Verbatim strings and DOM anchors were live-confirmed by the U04 probes
 * (2026-08-07); the retained evidence is the U04 spec's footnotes
 * (docs/specs/U04-orcid-integration.md). The read-only list, the request
 * dialog helper and the About page were added on the 2026-09-13 revision;
 * the City box, the tab switch, the refused save, the icon kind, the
 * Delete window, the resend helper and the footer on the 2026-10-26
 * revision (tojs probe, `.reports/U04/screen-notes.md`); the field-silent
 * request and the Delete helper on the 2026-11-06 revision (scenario 12);
 * the tab's "Saved" status on the 2026-11-24 revision (scenario 7);
 * the "ORCID Authorization" page after "Deny" on the 2026-11-30 revision
 * (scenario 4).
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {pressOrcidConnect} = require('../../../../shared/playwright/support/orcid.js');

exports.OrcidSettingsTab = class OrcidSettingsTab extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.panel = page.locator('#orcidSettings');
        this.enableCheckbox = this.panel.getByRole('checkbox', {
            name: 'Enable ORCID functionality',
            exact: true,
        });
        this.apiSelect = this.panel.locator('select[name="orcidApiType"]');
        this.clientIdInput = this.panel.locator('input[name="orcidClientId"]');
        this.clientSecretInput = this.panel.locator('input[name="orcidClientSecret"]');
        this.cityInput = this.panel.locator('input[name="orcidCity"]');
        this.saveButton = this.panel.getByRole('button', {name: 'Save', exact: true});
        // The form's status line beside "Save" ("Saved" after a save;
        // read live 2026-11-24, tojs04 probe).
        this.savedStatus = this.panel.getByRole('status');
        // The form's own refusal: the summary under the fields and the line
        // under each empty required box.
        this.errorSummary = this.panel.getByText(/Please correct \d+ errors?\./);
        this.requiredErrors = this.panel.getByText('This field is required.', {exact: true});
    }

    /** Settings → Users & Roles, tab "ORCID". */
    async goto() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/settings/access'));
        await this.openTab('ORCID');
        await expect(this.enableCheckbox).toBeVisible();
    }

    /**
     * Press another tab of Users & Roles ("Users", "Roles", "Site Access
     * Options", "ORCID") on the page already open, and wait for it to be
     * the selected one.
     *
     * @param {string} name
     */
    async openTab(name) {
        const tab = this.page.getByRole('tab', {name, exact: true});
        await tab.click();
        await expect(tab).toHaveAttribute('aria-selected', 'true');
    }

    /**
     * Press "Save" expecting the form to refuse it in the browser: returns
     * the requests to the context API sent between the press and the
     * refusal's summary (the caller asserts there were none).
     *
     * @returns {Promise<string[]>}
     */
    async saveRefused() {
        const sent = [];
        const listener = (request) => {
            if (request.url().includes('/api/v1/contexts/')) {
                sent.push(`${request.method()} ${request.url()}`);
            }
        };
        this.page.on('request', listener);
        try {
            await this.saveButton.click();
            await expect(this.errorSummary).toBeVisible();
        } finally {
            this.page.off('request', listener);
        }
        return sent;
    }

    /** Save the panel and wait for the context API write to settle. */
    async save() {
        const saved = this.page.waitForResponse(
            (response) => response.url().includes('/api/v1/contexts/') && response.ok()
        );
        await this.saveButton.click();
        await saved;
    }
};

exports.ProfileIdentityPage = class ProfileIdentityPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.form = page.locator('form#identityForm');
        // The whole ORCID block renders only while ORCID is enabled for the
        // context ({if $orcidEnabled} in identityForm.tpl) — its absence is
        // the Rule 4 assertion.
        this.orcidContainer = this.form.locator('.orcid_container');
        // Same id for the "Create or Connect…" and "Authorize and Connect…"
        // variants (orcidProfile.tpl).
        this.connectButton = this.form.locator('#connect-orcid-button');
        this.aboutLink = this.orcidContainer.getByRole('link', {name: 'What is ORCID?'});
        // Verified state: the bare-iD link with the solid icon.
        this.orcidLink = this.form.locator('#orcid-link');
        // Unauthenticated state: the hollow-icon link suffixed
        // "(unauthenticated)" beside the "Authorize and Connect…" button
        // (orcidProfile.tpl's `$orcid && !$orcidAuthenticated` branch).
        this.unauthenticatedLink = this.orcidContainer.locator('a[target="_blank"]:not(#orcid-link)');
        this.deleteButton = this.form.locator('#deleteOrcidButton');
        // The window "Delete" opens (Rule 6c): titled "Confirm", "OK" and
        // "Cancel".
        this.deleteWindow = page
            .getByRole('dialog')
            .filter({hasText: 'Are you sure you want to remove this ORCID?'});
    }

    /** The profile page opens on the Identity tab. */
    async goto() {
        await this.page.goto(this.contextUrl(this.contextPath, '/user/profile'));
        await expect(this.form).toBeVisible({timeout: 30_000});
    }

    /**
     * Press the connect (or authorize) button and return the popup it opens.
     * ORCID's site is answered locally in this page's context first
     * (shared support/orcid.js): the popup event waits for the popup's first
     * response, which otherwise comes from the real ORCID sandbox.
     *
     * @returns {Promise<import('@playwright/test').Page>}
     */
    async pressConnect() {
        return pressOrcidConnect(this.page, this.connectButton);
    }
};

/** The Publication → Contributors list panel (editable or read-only). */
exports.contributorsPanel = function contributorsPanel(page) {
    return page.locator('.listPanel--contributor');
};

/**
 * Open the workflow's Publication → Contributors panel (the workflow dialog
 * must already be open, e.g. via WorkflowPage.gotoEditorial). The editable
 * panel is settled on its "Add Contributor" button; the author's read-only
 * one (`editable: false`, WorkflowPage.gotoAuthor) has no such button, so
 * it is settled on the list's own rows instead.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{editable?: boolean}} [options]
 */
exports.openContributors = async function openContributors(page, {editable = true} = {}) {
    await page.getByRole('link', {name: 'Contributors', exact: true}).click();
    if (editable) {
        await expect(page.getByRole('button', {name: 'Add Contributor'})).toBeVisible({
            timeout: 30_000,
        });
    } else {
        await expect(exports.contributorsPanel(page).locator('li.listPanel__item').first()).toBeVisible({
            timeout: 30_000,
        });
    }
};

/**
 * The contributor edit side modal, anchored on the contributor form's own
 * given-name control (the workflow page is itself a dialog — pitfall 6).
 *
 * @param {import('@playwright/test').Page} page
 */
exports.contributorEditorModal = function contributorEditorModal(page) {
    return page
        .locator('[data-cy="active-modal"]')
        .filter({has: page.locator('[id^="contributor-givenName"]')});
};

/**
 * Open the contributor edit modal for the list item naming the contributor.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} name contributor display name (or a unique fragment)
 * @returns {Promise<import('@playwright/test').Locator>} the edit modal
 */
exports.openContributorEditor = async function openContributorEditor(page, name) {
    const item = page.locator('.listPanel__item').filter({hasText: name});
    await item.getByRole('button', {name: 'Edit', exact: true}).click();
    const modal = exports.contributorEditorModal(page);
    await expect(modal.locator('[id^="contributor-givenName"]')).toBeVisible({
        timeout: 30_000,
    });
    return modal;
};

/**
 * The "ORCID iD" form field wrapper inside the contributor edit modal.
 *
 * @param {import('@playwright/test').Locator} modal from openContributorEditor
 */
exports.orcidField = function orcidField(modal) {
    return modal.locator('.pkpFormField').filter({hasText: 'ORCID iD'});
};

/** The Rule 8 question every "Request verification" press asks. */
exports.REQUEST_QUESTION =
    'Would you like to send an email to this author requesting they verify their ORCID?';

/** The line the dialog adds on a contributor not yet saved (Rule 8). */
exports.REQUEST_WAITS_FOR_SAVE = 'The email will be sent once the author has been created.';

/** The field's text once a request was confirmed (Rule 8). */
exports.REQUESTED_TEXT = 'ORCID Verification has been requested!';

/**
 * Press the ORCID iD field's "Request verification", answer the dialog's
 * question with "Yes" and wait for the field to report the request. On a
 * saved contributor the press posts `orcid/requestAuthorVerification/…`
 * and the wait is bounded by that response; on a contributor still being
 * added (`saved: false`) nothing is posted until the form's Save, so only
 * the dialog and the field are read.
 *
 * `readField: false` leaves the field's own text unread after the press:
 * the field reads the requested state even when the server refuses the
 * request (register A5), so a test whose claim is the request itself reads
 * the mailbox instead (scenario 12).
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} field from orcidField()
 * @param {{saved?: boolean, readField?: boolean}} [options]
 * @returns {Promise<import('@playwright/test').Locator>} the (closed) dialog
 */
exports.requestVerification = async function requestVerification(
    page,
    field,
    {saved = true, readField = true} = {}
) {
    await field.getByRole('button', {name: 'Request verification'}).click();
    const dialog = page.getByRole('dialog').filter({hasText: exports.REQUEST_QUESTION});
    await expect(dialog).toContainText('Request ORCID verification');
    if (saved) {
        await expect(dialog).not.toContainText(exports.REQUEST_WAITS_FOR_SAVE);
        const requested = page.waitForResponse(
            (response) => response.url().includes('/orcid/requestAuthorVerification/') && response.ok()
        );
        await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
        await requested;
    } else {
        await expect(dialog).toContainText(exports.REQUEST_WAITS_FOR_SAVE);
        await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
    }
    await expect(dialog).toHaveCount(0);
    if (readField) {
        await expect(field).toContainText(exports.REQUESTED_TEXT);
    }
    return dialog;
};

/** The question the field's "Delete" window asks (Rule 8a). */
exports.DELETE_QUESTION = 'Are you sure you want to remove this ORCID?';

/**
 * Press the ORCID iD field's "Delete", check the "Delete ORCID" window's
 * question, answer "Yes" and wait for the `orcid/deleteForAuthor/…` request
 * the press posts. The field's own state afterwards is left unread (a
 * refused delete still shows the iD gone, register A5); the response is
 * returned for the caller to read, and the saved state is read on a
 * reopened form after a fresh load.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} field from orcidField()
 * @returns {Promise<import('@playwright/test').Response>}
 */
exports.deleteOrcid = async function deleteOrcid(page, field) {
    await field.getByRole('button', {name: 'Delete', exact: true}).click();
    const dialog = page.getByRole('dialog').filter({hasText: exports.DELETE_QUESTION});
    await expect(dialog).toContainText('Delete ORCID');
    const deleted = page.waitForResponse((response) =>
        response.url().includes('/orcid/deleteForAuthor/')
    );
    await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
    const response = await deleted;
    await expect(dialog).toHaveCount(0);
    return response;
};

/**
 * Which ORCID icon an `<svg>` is: "solid" (the verified iD's, the green
 * disc) or "hollow" (the unauthenticated iD's, a green ring on white), read
 * from the computed fill of its first shape; any other fill is returned
 * as read. Both the profile's server-rendered icons and the contributor
 * field's Vue icons draw the disc (or the ring's white centre) first.
 *
 * @param {import('@playwright/test').Locator} svg
 * @returns {Promise<string>}
 */
exports.orcidIconKind = async function orcidIconKind(svg) {
    const fill = await svg.evaluate((el) => {
        const shape = el.querySelector('path, circle');
        return shape ? getComputedStyle(shape).fill : '';
    });
    if (fill === 'rgb(166, 206, 57)') {
        return 'solid';
    }
    if (fill === 'rgb(255, 255, 255)') {
        return 'hollow';
    }
    return fill;
};

/**
 * The icon before the iD on the contributor's ORCID iD field (the field's
 * label carries a help icon of its own, which this leaves out).
 *
 * @param {import('@playwright/test').Locator} field from orcidField()
 */
exports.orcidFieldIcon = function orcidFieldIcon(field) {
    return field.locator('.pkpIcon--inline svg');
};

/**
 * Press "Resend Verification Email" beside a field that reads "ORCID
 * Verification has been requested!", answer the same question with "Yes"
 * and wait for the request it posts (Rule 8). Returns the dialog's text.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} field from orcidField()
 * @returns {Promise<string>}
 */
exports.resendVerification = async function resendVerification(page, field) {
    await field.getByRole('button', {name: 'Resend Verification Email'}).click();
    const dialog = page.getByRole('dialog').filter({hasText: exports.REQUEST_QUESTION});
    await expect(dialog).toContainText('Request ORCID verification');
    const text = await dialog.innerText();
    const requested = page.waitForResponse(
        (response) => response.url().includes('/orcid/requestAuthorVerification/') && response.ok()
    );
    await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
    await requested;
    await expect(dialog).toHaveCount(0);
    await expect(field).toContainText(exports.REQUESTED_TEXT);
    return text;
};

exports.AboutOrcidPage = class AboutOrcidPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.heading = page.getByRole('heading', {name: 'What is ORCID?'});
        this.howAndWhyHeading = page.getByRole('heading', {name: 'How and why we collect ORCID iDs?'});
        this.displayHeading = page.getByRole('heading', {name: 'Where are ORCID iDs displayed?'});
        this.body = page.locator('.page_message');
        // The journal's own header (its name in the site header) and footer
        // (the footer's "about this publishing system" link, under the
        // journal's own address).
        this.header = page.getByRole('banner');
        this.footer = page.getByRole('contentinfo');
        this.footerBrandLink = this.footer.locator('.pkp_brand_footer a');
    }

    /** The journal's own `/orcid/about` address (Rule 10). */
    url() {
        return this.contextUrl(this.contextPath, '/orcid/about');
    }

    async goto() {
        await this.page.goto(this.url());
        await expect(this.heading).toBeVisible();
    }

    /**
     * Open the page by an address taken from an email (its host is the
     * install's configured base URL, which need not be this worker's server,
     * so only the path is followed, on the worker's own server).
     *
     * @param {string} href
     */
    async gotoLink(href) {
        const link = new URL(href);
        await this.page.goto(`${link.pathname}${link.search}`);
        await expect(this.heading).toBeVisible();
    }

    /**
     * The "How and why we collect ORCID iDs?" section's text: the page's
     * text between its heading and the next one (the public-API branch
     * renders the text bare, the member-API one inside a div, so the read
     * slices the page's own text rather than anchoring on a wrapper).
     */
    async howAndWhyText() {
        await expect(this.howAndWhyHeading).toBeVisible();
        await expect(this.displayHeading).toBeVisible();
        const text = await this.body.innerText();
        const start = text.indexOf('How and why we collect ORCID iDs?');
        const end = text.indexOf('Where are ORCID iDs displayed?');
        expect(start).toBeGreaterThanOrEqual(0);
        expect(end).toBeGreaterThan(start);
        return text.slice(start, end).trim();
    }
};

/** What ORCID appends to the return address when "Deny" is pressed (note s). */
exports.ORCID_DENY_ANSWER = 'error=access_denied&error_description=User%20denied%20access';

exports.OrcidVerifyPage = class OrcidVerifyPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {name: 'ORCID Authorization'});
        this.body = page.locator('.page_message');
    }

    /**
     * Open the address ORCID returns the browser to for an emailed
     * authorization link: the link's `redirect_uri` with ORCID's answer
     * appended (note s). Its host is the install's configured base URL,
     * which need not be this worker's server, so only the path and query
     * are followed, on the worker's own server.
     *
     * @param {string} authLink the email's authorization link (ORCID's sign-in address)
     * @param {string} answer what ORCID appends, e.g. ORCID_DENY_ANSWER
     */
    async gotoReturn(authLink, answer) {
        const redirectUri = new URL(authLink).searchParams.get('redirect_uri');
        expect(redirectUri, 'the authorization link names a redirect_uri').toBeTruthy();
        const target = new URL(/** @type {string} */ (redirectUri));
        expect(target.pathname).toMatch(/\/orcid\/verify$/);
        const joiner = target.search ? '&' : '?';
        await this.page.goto(`${target.pathname}${target.search}${joiner}${answer}`);
        await expect(this.heading).toBeVisible();
    }
};
