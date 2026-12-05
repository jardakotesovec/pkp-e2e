/**
 * @file dataset/apps/omp/omp.js
 *
 * OMP's own verbs: series (the series grid of Settings → Press), a role's
 * settings (the roles grid), chapters (the chapter grid of the wizard and
 * the workflow), and the catalog entry's publication formats: the format
 * form, its proof files picked from the submission's files, the approvals
 * and the open access of each proof.
 */
'use strict';
const pkp = require('../../lib/pkp.js');

/**
 * The id a legacy grid's row acts on (the `param` of its actions' URLs,
 * in the row or its controls row), the row picked by the text it shows,
 * as a person picks it. (Row element ids are positions in some grids.)
 */
async function gridRowId(b, s, gridPath, text, param) {
    const grid = (await s.legacyGet(b.component(gridPath))).content;
    const words = new RegExp(`(^| )${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`);
    const rows = [...grid.matchAll(/<tr\b[^>]*\sid="([^"]*-row-\d+)"[^>]*>/g)];
    for (const [i, m] of rows.entries()) {
        const html = grid.slice(m.index, i + 1 < rows.length ? rows[i + 1].index : undefined);
        const controls = grid.indexOf(`id="${m[1]}-control-row"`);
        const actions = controls < 0 ? html : html + grid.slice(controls, grid.indexOf('</tr>', controls));
        const first = html.slice(0, html.indexOf('</td>'));
        const plain = pkp.decodeEntities(first.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
        if (!words.test(plain)) continue;
        const id = actions.match(new RegExp(`[?&;]${param}=(\\d+)`));
        if (!id) throw new Error(`the row "${text}" in ${gridPath} has no ${param}`);
        return Number(id[1]);
    }
    throw new Error(`no row "${text}" in ${gridPath}`);
}

// ---------------------------------------------------------------------------
// Press settings: series, roles
// ---------------------------------------------------------------------------

/** Settings → Press → Series → Add Series: title and path typed, the `editors` (full names) ticked for the automatic assignment. */
async function addSeries(b, s, {title, path, editors = []}) {
    return pkp.legacyForm(s, b.component('grid/settings/series/series-grid/add-series'), {
        formId: 'seriesForm',
        values: {'title[en]': title, path},
        tick: editors.map((name) => `Assign ${name} as`),
    });
}

/**
 * A series' id by its title, as the press settings' series grid lists it
 * (read once with the admin's session and kept: an author's start page
 * offers no series, and the data suite posts its submissions with the
 * series' id).
 */
async function seriesId(b, title) {
    b.data.series = b.data.series || {};
    if (!b.data.series[title]) b.data.series[title] = await gridRowId(b, await b.as('admin'), 'grid/settings/series/series-grid/fetch-grid', title, 'seriesId');
    return b.data.series[title];
}

/** Settings → Users & Roles → Roles → a role's Edit: its form with the boxes in `tick` (labels) ticked. */
async function editUserGroup(b, s, name, {tick = []}) {
    const id = await gridRowId(b, s, 'grid/settings/roles/user-group-grid/fetch-grid', name, 'userGroupId');
    return pkp.legacyForm(s, b.component(`grid/settings/roles/user-group-grid/edit-user-group?userGroupId=${id}`), {formId: 'userGroupForm', tick});
}

// ---------------------------------------------------------------------------
// Chapters
// ---------------------------------------------------------------------------

/**
 * Chapters → Add Chapter: the title typed, the contributors and files
 * (their full names, file names) and the landing page ticked, saved once.
 */
async function addChapter(b, s, submissionId, publicationId, {title, contributors = [], files = [], landingPage = false}) {
    return pkp.legacyForm(s, b.component(`grid/users/chapter/chapter-grid/add-chapter?submissionId=${submissionId}&publicationId=${publicationId}`), {
        formId: 'editChapterForm',
        values: {'title[en]': title},
        tick: [...contributors, ...files, ...(landingPage ? ['Show this chapter on its own page'] : [])],
    });
}

// ---------------------------------------------------------------------------
// The catalog entry: publication formats and their proofs
// ---------------------------------------------------------------------------

/** The publication's formats (the publication read). */
async function publicationFormats(b, s, submissionId, publicationId) {
    return (await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}`))).publicationFormats || [];
}

/**
 * Publication Formats → Add publication format: the format form with the
 * name and `values` typed over its own, `remote` ticks remotely hosted
 * content. Returns the new format's id.
 */
async function addFormat(b, s, submissionId, publicationId, {name, values = {}, remote = false}) {
    const before = new Set((await publicationFormats(b, s, submissionId, publicationId)).map((f) => f.id));
    await pkp.legacyForm(
        s,
        b.component(`grid/catalog-entry/publication-format-grid/edit-format-tab?submissionId=${submissionId}&representationId=&publicationId=${publicationId}`),
        {formId: 'addPublicationFormatForm', values: {'name[en]': name, ...values}, check: remote ? [['remotelyHostedContent', 'on']] : []},
    );
    const format = (await publicationFormats(b, s, submissionId, publicationId)).find((f) => !before.has(f.id));
    if (!format) throw new Error('the format form made no publication format');
    return format.id;
}

/**
 * The format's Select Files: the proof files dialog with "all stages"
 * listed, the first row of each named file ticked, in the order the list
 * shows them (which is the order the server copies them in).
 */
async function selectProofFiles(b, s, submissionId, publicationId, representationId, names) {
    const dialog = (
        await s.legacyGet(
            b.component(
                `grid/catalog-entry/publication-format-grid/select-files?submissionId=${submissionId}&assocType=521&assocId=${representationId}&representationId=${representationId}&publicationId=${publicationId}&stageId=5&fileStage=10`,
            ),
        )
    ).content;
    const grid = (
        await s.legacy(
            b.component(
                `grid/files/proof/manage-proof-files-grid/fetch-grid?submissionId=${submissionId}&stageId=5&fileStage=10&publicationId=${publicationId}&representationId=${representationId}`,
            ),
            {allStages: 'on', clientSubmit: 'true'},
        )
    ).content;
    const rows = [...grid.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => ({
        text: pkp.decodeEntities(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' '),
        box: (m[1].match(/<input\b[^>]*name="selectedFiles\[\]"[^>]*>/) || [])[0],
    }));
    const picked = new Set();
    for (const name of names) {
        const row = rows.find((r) => r.box && r.text.includes(name));
        if (!row) throw new Error(`the proof files list has no "${name}"`);
        picked.add(row);
    }
    const selected = rows.filter((r) => picked.has(r)).map((r) => pkp.decodeEntities(r.box.match(/\svalue="([^"]*)"/)[1]));
    const fields = pkp.formFields(dialog, 'manageProofFilesForm');
    return s.legacy(pkp.formAction(dialog, 'manageProofFilesForm'), [...fields, ...selected.map((id) => ['selectedFiles[]', id]), ['submitFormButton', '']]);
}

/** The format's Complete (approval): the public identifiers dialog, confirmed. */
async function approveFormat(b, s, submissionId, publicationId, representationId) {
    return pkp.legacyForm(
        s,
        b.component(
            `grid/catalog-entry/publication-format-grid/set-approved?representationId=${representationId}&newApprovedState=1&submissionId=${submissionId}&publicationId=${publicationId}`,
        ),
    );
}

/** The format's Available, confirmed. */
async function makeFormatAvailable(b, s, submissionId, publicationId, representationId) {
    return s.legacy(
        b.component(
            `grid/catalog-entry/publication-format-grid/set-available?representationId=${representationId}&newAvailableState=1&submissionId=${submissionId}&publicationId=${publicationId}`,
        ),
    );
}

/** The format's proof files: [{id, name, sourceSubmissionFileId}] (the submission's proof file stage). */
async function proofFiles(b, s, submissionId, representationId) {
    const list = await s.getJson(b.api(`submissions/${submissionId}/files?fileStages=10`));
    return (list.items || list).filter((f) => f.assocType === 521 && f.assocId === representationId);
}

/** A proof file's approval (its public identifiers dialog, confirmed), then its sales type set to open access. */
async function approveProof(b, s, submissionId, publicationId, representationId, fileId) {
    await pkp.legacyForm(
        s,
        b.component(
            `grid/catalog-entry/publication-format-grid/set-proof-file-completion?submissionId=${submissionId}&publicationId=${publicationId}&submissionFileId=${fileId}&approval=1`,
        ),
    );
    return pkp.legacyForm(
        s,
        b.component(
            `grid/catalog-entry/publication-format-grid/edit-approved-proof?submissionFileId=${fileId}&submissionId=${submissionId}&publicationId=${publicationId}&representationId=${representationId}`,
        ),
        {formId: 'approvedProofForm', values: {salesType: 'openAccess'}},
    );
}

module.exports = {
    gridRowId,
    addSeries,
    seriesId,
    editUserGroup,
    addChapter,
    publicationFormats,
    addFormat,
    selectProofFiles,
    approveFormat,
    makeFormatAvailable,
    proofFiles,
    approveProof,
};
