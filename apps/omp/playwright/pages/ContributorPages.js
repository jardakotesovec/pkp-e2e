// @ts-check
/**
 * @file playwright/pages/ContributorPages.js
 *
 * OMP-local Page Object and flow helpers for Contributors & affiliations
 * (spec: docs/specs/U41-contributors-and-affiliations.md). The shared
 * ContributorsListPanel / ContributorManager component is identical across
 * the apps (same pinned ui-library commit), so an OJS/OPS sibling would
 * match; duplication between app suites is deliberate (PRINCIPLES M1).
 *
 * Surfaces:
 * - ContributorsScreen — the workflow's "Publication: Contributors" screen:
 *   the contributor rows (ListPanel list items with role badges and the
 *   "Primary Contact" badge), the Order / Save Order / Cancel, Preview and
 *   Add Contributor header buttons, the Add ("Add Contributor") / Edit
 *   ("Edit") side panel with the contributor form, the "List of
 *   Contributors" preview modal, the "Delete Contributor" confirmation and
 *   the form's Affiliations sub-table (typed-name path).
 * - stubRegistrySearch — re-exported from FundingPages: routes the
 *   browser-side ROR registry query (api.ror.org, fired straight from the
 *   Affiliations field from four typed characters) to an empty result set,
 *   so no test depends on the public registry. The typed-text option the
 *   tests pick renders independently of the suggestions payload
 *   (Autosuggest `allowCustom`), so the hand-typed path is unchanged.
 * - stubRegistryRecords — the same query answered with given records,
 *   for a registry pick (S4); the server-side record fetch "Add" makes
 *   stays unstubbed. Its controller's failWith(status) makes the search
 *   fail instead (S4's "ROR API Error" leg).
 *
 * Revised 2026-11-12: the CRediT rows by position, Escape on the panel,
 * the page's own reload, the affiliation row's menu read, the registry
 * pick. Revised 2026-11-20: the foot's screen-reader error list, a
 * message under a field, the ordering arrows, the registry's error
 * window and the picked text under "Selected".
 *
 * Note on request bounding: the panel writes ride POST with
 * X-Http-Method-Override (jQuery in the panel, useFetch elsewhere), so
 * add, edit, delete and saveOrder all match `method === 'POST'`; setting
 * the primary contact PUTs (as POST) to the publication itself, not a
 * contributor endpoint.
 *
 * Labels are the live locale strings (lib/pkp/locale/en/*.po); DOM shapes
 * from lib/ui-library src/components/ListPanel/contributors/* and
 * src/components/Form/fields/FieldAffiliations*.vue, confirmed against the
 * running OMP app while this suite was built (2026-08-28).
 */
const {expect} = require('@playwright/test');
const {stubRegistrySearch} = require('./FundingPages.js');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');

exports.stubRegistrySearch = stubRegistrySearch;

/**
 * Answer the Affiliations field's browser-side registry query
 * (api.ror.org) with the given records, `{ror, name, country}`, those
 * whose name's first word the query carries, in the registry's v2 shape
 * the field reads (name, country, the record link). The server-side fetch
 * "Add" makes is not stubbed: on a test install it fails (spec A5).
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ror: string, name: string, country: string}[]} records
 */
exports.stubRegistryRecords = async function stubRegistryRecords(page, records) {
    /** @type {number | null} an HTTP status the registry answers with instead, while set */
    let failure = null;
    await page.route('https://api.ror.org/**', (route) => {
        if (failure !== null) {
            return route.fulfill({
                status: failure,
                contentType: 'application/json',
                headers: {'Access-Control-Allow-Origin': '*'},
                body: '{}',
            });
        }
        const query = decodeURIComponent(route.request().url()).toLowerCase();
        const items = records
            .filter((record) => query.includes(record.name.toLowerCase().split(' ')[0]))
            .map((record) => ({
                id: record.ror,
                names: [{lang: 'en', types: ['ror_display', 'label'], value: record.name}],
                status: 'active',
                locations: [{geonames_details: {country_name: record.country}}],
            }));
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            headers: {'Access-Control-Allow-Origin': '*'},
            body: JSON.stringify({items}),
        });
    });
    return {
        /**
         * Make the registry fail every later search with `status` (429 too
         * many requests, 503 unavailable, 410 deprecated: spec fn s4), or
         * answer with the records again with `null`.
         *
         * @param {number | null} status
         */
        failWith(status) {
            failure = status;
        },
    };
};

exports.ContributorsScreen = class ContributorsScreen {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {{root?: string}} [options] the panel's root selector; the
     *   default is the workflow's and the wizard's Contributors step
     *   (the same component, `.contributorsListPanel`).
     */
    constructor(page, {root = '.contributorsListPanel'} = {}) {
        this.page = page;
        this.root = root;
    }

    /**
     * From an open workflow dialog (editorial or author view), open the
     * Publication group's "Contributors" entry and wait for the screen
     * heading. The Publication group is expanded by default — clicking
     * "Publication" would COLLAPSE it, so it is only clicked when the
     * entry is hidden.
     */
    async openFromWorkflow() {
        const publicationGroup = this.page.getByRole('link', {
            name: 'Publication',
            exact: true,
        });
        await expect(publicationGroup).toBeVisible({timeout: 30_000});
        const link = this.menuLink();
        if (!(await link.isVisible())) {
            await publicationGroup.click();
        }
        await link.click();
        await expect(
            this.page.getByRole('heading', {name: 'Publication: Contributors'})
        ).toBeVisible({timeout: 30_000});
    }

    /**
     * Reload the page the browser is on (the Contributors page opened by
     * its address, which carries the workflow menu key) and wait for the
     * screen heading and its first row.
     */
    async reload() {
        await this.page.reload();
        await expect(
            this.page.getByRole('heading', {name: 'Publication: Contributors'})
        ).toBeVisible({timeout: 30_000});
        await expect(this.rows().first()).toBeVisible({timeout: 30_000});
    }

    /** The workflow menu's "Contributors" entry (always present). */
    menuLink() {
        return this.page.getByRole('link', {name: 'Contributors', exact: true});
    }

    /** The contributors list panel container. */
    panel() {
        return this.page.locator(this.root);
    }

    /** The emptied list's "No items found." line (Rule 5). */
    emptyMessage() {
        return this.panel().getByText('No items found.', {exact: true});
    }

    /** The contributor rows, in display order. */
    rows() {
        return this.panel().getByRole('listitem');
    }

    /**
     * The rows read by CSS, for a count taken while a side window is open
     * over the list (the panel is aria-hidden beneath it, so a role-based
     * read returns nothing: patterns.md locator pitfalls 4 and 6).
     */
    rowsBehindWindow() {
        return this.panel().locator('.listPanel__item');
    }

    /** The row carrying the given contributor name. */
    row(name) {
        return this.rows().filter({hasText: name});
    }

    /** A role badge on a row (badges are the only exact-text 'Author' etc.). */
    roleBadge(name, role) {
        return this.row(name).getByText(role, {exact: true});
    }

    /** The "Primary Contact" badge on a row (never matches the button). */
    primaryContactBadge(name) {
        return this.row(name).getByText('Primary Contact', {exact: true});
    }

    setPrimaryContactButton(name) {
        return this.row(name).getByRole('button', {
            name: 'Set Primary Contact',
            exact: true,
        });
    }

    orderButton() {
        return this.panel().getByRole('button', {name: 'Order', exact: true});
    }

    saveOrderButton() {
        return this.panel().getByRole('button', {name: 'Save Order', exact: true});
    }

    cancelOrderingButton() {
        return this.panel().getByRole('button', {name: 'Cancel', exact: true});
    }

    previewButton() {
        return this.panel().getByRole('button', {name: 'Preview', exact: true});
    }

    /** A row's ordering-mode arrow, "Increase position of {name}". */
    increasePositionButton(name) {
        return this.panel().getByRole('button', {name: `Increase position of ${name}`, exact: true});
    }

    /** A row's ordering-mode arrow, "Decrease position of {name}". */
    decreasePositionButton(name) {
        return this.panel().getByRole('button', {name: `Decrease position of ${name}`, exact: true});
    }

    addContributorButton() {
        return this.panel().getByRole('button', {name: 'Add Contributor', exact: true});
    }

    /** The Add Contributor side panel (a dialog named by its title). */
    addDialog() {
        return this.page.getByRole('dialog', {name: 'Add Contributor'});
    }

    /** The Edit side panel — its title is just "Edit". */
    editDialog() {
        return this.page.getByRole('dialog', {name: 'Edit', exact: true});
    }

    /** The "List of Contributors" preview modal. */
    previewDialog() {
        return this.page.getByRole('dialog', {name: 'List of Contributors'});
    }

    /** Open the preview modal (it re-fetches the publication first). */
    async openPreview() {
        await this.previewButton().click();
        const dialog = this.previewDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /** A preview table row by its Format cell ("Abbreviated", "Full", …). */
    previewRow(dialog, format) {
        return dialog
            .getByRole('row')
            .filter({has: this.page.getByRole('cell', {name: format, exact: true})});
    }

    /** A preview row's rendered value (the cell after the Format cell). */
    previewValue(dialog, format) {
        return this.previewRow(dialog, format).getByRole('cell').nth(1);
    }

    async closePreview(dialog) {
        await dialog.getByRole('button', {name: 'Close'}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    async openAdd() {
        await this.addContributorButton().click();
        const dialog = this.addDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    async openRowEdit(name) {
        await this.row(name).getByRole('button', {name: 'Edit', exact: true}).click();
        const dialog = this.editDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /** The "Delete Contributor" confirmation dialog. */
    deleteDialog() {
        return this.page.getByRole('dialog', {name: 'Delete Contributor'});
    }

    async openRowDelete(name) {
        await this.row(name).getByRole('button', {name: 'Delete', exact: true}).click();
        const dialog = this.deleteDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /**
     * Confirm an open "Delete Contributor" dialog with its "Delete
     * Contributor" button, bounded by the contributor endpoint answering
     * OK (DELETE travels as POST), and wait for the row to go.
     */
    async confirmDelete(dialog, name) {
        const deleted = this.page.waitForResponse(
            (r) =>
                r.url().includes('/contributors/') &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await dialog.getByRole('button', {name: 'Delete Contributor', exact: true}).click();
        await deleted;
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await expect(this.row(name)).toHaveCount(0, {timeout: 30_000});
    }

    /** Delete a row's contributor: open its dialog and confirm. */
    async deleteContributor(name) {
        const dialog = await this.openRowDelete(name);
        await this.confirmDelete(dialog, name);
    }

    /**
     * A form field's container inside an open panel, by its label text (a
     * `<label>` on a text field, the `<legend>` of an options group such
     * as Contributor Roles or Publication Lists).
     */
    field(dialog, labelRe) {
        return dialog.locator('.pkpFormField').filter({
            has: this.page.locator('.pkpFormFieldLabel, legend').filter({hasText: labelRe}),
        });
    }

    /** The "This field is required." line under a field (Fields & validation). */
    requiredError(dialog, labelRe) {
        return this.field(dialog, labelRe).getByText('This field is required.', {exact: true});
    }

    /** The form foot's "Please correct {n} errors." summary line. */
    errorSummary(dialog) {
        return dialog.getByText(/Please correct (one|\d+) errors?\./);
    }

    /**
     * The foot's "Go to {field}: …" jump link naming a refused field. The
     * label is a string or a RegExp source (the Email field reads "Email"
     * on one install and "Email address" on another, since pkp-lib
     * defines `user.email` in both common.po and user.po).
     */
    jumpLink(dialog, fieldLabel) {
        const label = fieldLabel instanceof RegExp ? fieldLabel.source : fieldLabel;
        return dialog.getByText(new RegExp(`^Go to ${label}:`));
    }

    /**
     * A message shown under a field (the field by its label), such as the
     * server's "This is not a valid email address.".
     */
    fieldError(dialog, labelRe, message) {
        return this.field(dialog, labelRe).getByText(message, {exact: true});
    }

    /**
     * The foot's error list a screen reader reads ("Go to {Field}:
     * {message}" buttons), by the whole button name.
     */
    screenReaderError(dialog, name) {
        return dialog.getByRole('button', {name, exact: typeof name === 'string'});
    }

    /** Every "Go to …" button of the foot's screen-reader list. */
    screenReaderErrors(dialog) {
        return dialog.getByRole('button', {name: /^Go to /});
    }

    /**
     * The drawn size of the foot's screen-reader list (the box holding the
     * "Go to …" buttons), read once a "Go to …" button is in the tree. A
     * list the screen does not show is drawn at most one pixel square.
     *
     * @returns {Promise<{width: number, height: number}>}
     */
    async screenReaderListBox(dialog) {
        const first = this.screenReaderErrors(dialog).first();
        await expect(first).toBeAttached({timeout: 30_000});
        return first.evaluate((button) => {
            const list = button.closest('ul') || button;
            const box = list.getBoundingClientRect();
            return {width: box.width, height: box.height};
        });
    }

    /** The drawn size of an element, for the control beside screenReaderListBox. */
    async drawnBox(locator) {
        await expect(locator).toBeVisible({timeout: 30_000});
        return locator.evaluate((node) => {
            const box = node.getBoundingClientRect();
            return {width: box.width, height: box.height};
        });
    }

    /** The "Jump to next error" control the refused form offers. */
    jumpToNextError(dialog) {
        return dialog.getByText('Jump to next error', {exact: true});
    }

    /** The panel's Save button. */
    saveButton(dialog) {
        return dialog.getByRole('button', {name: 'Save', exact: true});
    }

    /** A "Contributor Type" radio ("Person", "Organization or group", "Anonymous"). */
    typeRadio(dialog, label) {
        return dialog.getByRole('radio', {name: label, exact: true});
    }

    /** The "Include this contributor when identifying authors in lists of publications." box. */
    publicationListsBox(dialog) {
        return dialog.getByRole('checkbox', {
            name: 'Include this contributor when identifying authors in lists of publications.',
        });
    }

    /** Close an open panel without saving (its header "Close"). */
    async closePanel(dialog) {
        await dialog.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /** The TinyMCE body of a rich-text panel field (first = primary language). */
    richBody(dialog, labelRe) {
        return this.field(dialog, labelRe).frameLocator('iframe').first().locator('body');
    }

    /**
     * Type `text` into a rich-text panel field once its TinyMCE is
     * `initialized`: text typed before the init is wiped and never saved
     * (shared/playwright/support/richtext.js).
     */
    async typeRich(dialog, labelRe, text) {
        const frame = this.field(dialog, labelRe).locator('iframe').first();
        await expect(frame).toBeAttached({timeout: 30_000});
        await waitForEditorReady(this.page, await editorIdOf(frame));
        const body = frame.contentFrame().locator('body');
        await body.click();
        await body.fill(text);
    }

    /**
     * Fill the person fields (any subset). Country is picked by its visible
     * option label.
     */
    async fillPersonFields(dialog, {given, family, email, country} = {}) {
        if (given !== undefined) {
            await dialog.locator('input[name^="givenName"]').first().fill(given);
        }
        if (family !== undefined) {
            await dialog.locator('input[name^="familyName"]').first().fill(family);
        }
        if (email !== undefined) {
            await dialog.locator('input[name="email"]').fill(email);
        }
        if (country !== undefined) {
            await this.field(dialog, /^Country/)
                .locator('select')
                .selectOption({label: country});
        }
    }

    /** Tick or untick a contributor-role checkbox by its exact role name. */
    async setRole(dialog, roleName, on = true) {
        const box = dialog.getByRole('checkbox', {name: roleName, exact: true});
        if (on) {
            await box.check();
        } else {
            await box.uncheck();
        }
    }

    /**
     * Press the panel's Save, bounded by the contributors API answering OK
     * (add and edit both travel as POST), and wait for the panel to close.
     */
    async savePanel(dialog) {
        const saved = this.page.waitForResponse(
            (r) =>
                r.url().includes('/contributors') &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await dialog.getByRole('button', {name: 'Save', exact: true}).click();
        await saved;
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Add a person contributor through the panel and wait for the row.
     *
     * @param {{given: string, family?: string, email: string, country?: string, roles?: string[]}} data
     */
    async addContributor({given, family, email, country = 'Canada', roles = ['Author']}) {
        const dialog = await this.openAdd();
        await this.fillPersonFields(dialog, {given, family, email, country});
        for (const role of roles) {
            await this.setRole(dialog, role, true);
        }
        await this.savePanel(dialog);
        const fullName = family ? `${given} ${family}` : given;
        await expect(this.row(fullName)).toBeVisible({timeout: 30_000});
    }

    /**
     * Set a row's contributor as the primary contact, bounded by the
     * publication PUT (as POST) answering OK.
     */
    async setPrimaryContact(name) {
        const saved = this.page.waitForResponse(
            (r) =>
                /\/publications\/\d+$/.test(r.url().split('?')[0]) &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await this.setPrimaryContactButton(name).click();
        await saved;
    }

    // ---- CRediT roles (inside an open Add/Edit panel) ----

    /** The "CRediT roles and the degrees of contribution" table. */
    creditRolesTable(dialog) {
        return dialog.getByRole('table', {
            name: 'CRediT roles and the degrees of contribution',
        });
    }

    /**
     * The table's role rows (the empty table's "No Items" row has no
     * select, so it never counts).
     */
    creditRows(dialog) {
        return this.creditRolesTable(dialog)
            .locator('tbody tr')
            .filter({has: this.page.locator('select')});
    }

    /**
     * A row's "Select a new role (required)" drop-down, by row position:
     * every row's selects share one id and the labels all point at the
     * first row (spec A25), so neither the id nor the label reaches a
     * later row.
     */
    creditRoleSelect(dialog, index) {
        return this.creditRows(dialog).nth(index).locator('select').first();
    }

    /** A row's "Degree" drop-down, by row position (see creditRoleSelect). */
    creditDegreeSelect(dialog, index) {
        return this.creditRows(dialog).nth(index).locator('select').nth(1);
    }

    /**
     * Press "Add Another Role" and wait for the new row. A press issued
     * while the table is still drawing the previous row can draw nothing,
     * so the press is repeated, bounded, only while the count is unchanged.
     */
    async addCreditRow(dialog) {
        const before = await this.creditRows(dialog).count();
        const add = dialog.getByRole('button', {name: 'Add Another Role', exact: true});
        await expect(async () => {
            if ((await this.creditRows(dialog).count()) === before) {
                await add.click({timeout: 2_000});
            }
            await expect(this.creditRows(dialog)).toHaveCount(before + 1, {timeout: 3_000});
        }).toPass({intervals: [500, 1_000], timeout: 30_000});
    }

    /** Press a row's "Remove Role" and wait for the row to go. */
    async removeCreditRow(dialog, index) {
        const before = await this.creditRows(dialog).count();
        await this.creditRows(dialog)
            .nth(index)
            .getByRole('button', {name: 'Remove Role', exact: true})
            .click();
        await expect(this.creditRows(dialog)).toHaveCount(before - 1, {timeout: 30_000});
    }

    /**
     * Shut an open panel with the Escape key (pressed in the field the
     * focus sits in) and wait for it to go.
     */
    async escapePanel(dialog) {
        // lint-ok: escape Rule 4 claims the key; the contributor panel is the top layer and shuts on it
        await this.page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Press "Add Another Role" and pick a role and a degree on the new
     * row (each cell holds a native select; the role's is first).
     */
    async addCreditRole(dialog, role, degree) {
        const rowsBefore = await this.creditRolesTable(dialog).locator('tbody tr select').count();
        await dialog.getByRole('button', {name: 'Add Another Role', exact: true}).click();
        const selects = this.creditRolesTable(dialog).locator('tbody tr select');
        await expect(selects).toHaveCount(rowsBefore + 2, {timeout: 30_000});
        // A new row always arrives set to "Conceptualization" (its own
        // option then reads disabled; spec U41 Fields "CRediT roles"), so
        // the role is picked only when the row does not already hold it.
        const roleSelect = selects.nth(rowsBefore);
        const current = (await roleSelect.locator('option:checked').textContent()) || '';
        if (current.trim() !== role) {
            await roleSelect.selectOption({label: role});
        }
        await expect(roleSelect.locator('option:checked')).toHaveText(role);
        await selects.nth(rowsBefore + 1).selectOption({label: degree});
    }

    // ---- Affiliations (inside an open Add/Edit panel) ----

    /** The Affiliations field container. */
    affiliationsField(dialog) {
        return dialog.locator('.pkpFormField--affiliations');
    }

    /** Type into the institution search box (queries fire from 4 chars). */
    async typeInstitution(dialog, name) {
        const input = this.affiliationsField(dialog).locator(
            'input.pkpAutosuggest__input'
        );
        await input.click();
        await input.pressSequentially(name, {delay: 15});
    }

    /** The institution search box ("Type the institution name in {language}"). */
    affiliationSearchBox(dialog) {
        return this.affiliationsField(dialog).locator('input.pkpAutosuggest__input');
    }

    /**
     * Put `text` into the search box in one step, as a paste does, and
     * wait for the browser's registry query it sends (whatever the answer).
     */
    async pasteInstitution(dialog, text) {
        const box = this.affiliationSearchBox(dialog);
        await expect(box).toBeEnabled({timeout: 30_000});
        const queried = this.page.waitForResponse(
            (r) => r.url().startsWith('https://api.ror.org/'),
            {timeout: 30_000}
        );
        await box.fill(text);
        return queried;
    }

    /** The "ROR API Error" window a failed registry search raises. */
    registryErrorDialog() {
        return this.page.getByRole('dialog', {name: 'ROR API Error'});
    }

    /** The "Remove {text}" button of the entry picked under "Selected". */
    selectedEntryRemoveButton(dialog, text) {
        return this.affiliationsField(dialog).getByRole('button', {
            name: `Remove ${text}`,
            exact: true,
        });
    }

    /** The suggestion list's entry carrying the given text. */
    suggestion(dialog, name) {
        return this.affiliationsField(dialog)
            .locator('li.autosuggest__results-item')
            .filter({hasText: name})
            .first();
    }

    /** The "Add" button that appears once a suggestion is picked. */
    affiliationAddButton(dialog) {
        return this.affiliationsField(dialog).getByRole('button', {
            name: 'Add',
            exact: true,
        });
    }

    /** The affiliation table row carrying the given institution name. */
    affiliationRow(dialog, name) {
        return this.affiliationsField(dialog)
            .getByRole('row')
            .filter({hasText: name});
    }

    /**
     * A typed row's per-language name boxes (visible in edit mode or on a
     * validation error; primary language first).
     */
    affiliationNameBoxes(dialog, name) {
        return this.affiliationRow(dialog, name).locator('input[name="name"]');
    }

    /**
     * Open a typed row's "…" action ("Edit institution name" / "Remove
     * institution"). The menu portals to the document root.
     */
    async openAffiliationRowAction(dialog, name, action) {
        await this.affiliationRow(dialog, name)
            .getByRole('button', {name: 'Click to edit or delete'})
            .click();
        await this.page.getByRole('menuitem', {name: action, exact: true}).click();
    }

    /**
     * Open an affiliation row's expander ("Click to edit or delete"), by
     * the typed name or a row locator, and return its menu items, for a read of what it offers; the caller picks one
     * or presses Escape.
     */
    async openAffiliationRowMenu(dialog, name) {
        const row = typeof name === 'string' ? this.affiliationRow(dialog, name) : name;
        await row.getByRole('button', {name: 'Click to edit or delete'}).click();
        const items = this.page.getByRole('menuitem');
        await expect(items.first()).toBeVisible({timeout: 30_000});
        return items;
    }

    /** A registry suggestion, by its link to the record. */
    registrySuggestion(dialog, ror) {
        return this.affiliationsField(dialog)
            .locator('li.autosuggest__results-item')
            .filter({has: this.page.locator(`a[href="${ror}"]`)});
    }

    /**
     * Type a query into the institution search box, wait for the
     * registry's answer (fired from the browser) and return the suggestion
     * for the given record.
     */
    async searchRegistry(dialog, query, ror) {
        const input = this.affiliationsField(dialog).locator('input.pkpAutosuggest__input');
        await input.click();
        const answered = this.page.waitForResponse(
            (r) => r.url().startsWith('https://api.ror.org/'),
            {timeout: 30_000}
        );
        await input.pressSequentially(query, {delay: 15});
        await answered;
        const suggestion = this.registrySuggestion(dialog, ror);
        await expect(suggestion).toBeVisible({timeout: 30_000});
        return suggestion;
    }

    /**
     * Press "Add" on a picked registry suggestion, bounded by the server's
     * answer to the record fetch the press makes (`POST …/rors`), whatever
     * that answer is.
     */
    async addPickedRegistryEntry(dialog) {
        const fetched = this.page.waitForResponse(
            (r) => /\/api\/v1\/rors\/?(\?|$)/.test(r.url()) && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await this.affiliationAddButton(dialog).click();
        await fetched;
    }

    /** A registry-backed affiliation's row, by its link to the record. */
    registryAffiliationRow(dialog, ror) {
        return this.affiliationsField(dialog)
            .locator('tbody tr')
            .filter({has: this.page.locator(`a[href="${ror}"]`)});
    }

    /**
     * Record a typed (hand-entered) institution: type, pick the typed text
     * itself from the suggestions, press "Add", and wait for its row.
     */
    async addTypedInstitution(dialog, name) {
        await this.typeInstitution(dialog, name);
        await this.suggestion(dialog, name).click();
        await this.affiliationAddButton(dialog).click();
        await expect(this.affiliationRow(dialog, name)).toBeVisible({timeout: 30_000});
    }
};
