/**
 * @file dataset/lib/ojs-ops.js
 *
 * The verbs OJS and OPS share but OMP has not: sections (the section grid
 * of Settings → Journal/Server) and galleys, which both apps handle the
 * same way under their own handler names (OJS's article galley grid, OPS's
 * preprint galley grid). Each verb looks its app's names up by `b.app`.
 */
'use strict';
const pkp = require('./pkp.js');

/**
 * The galley grid per app: its component path, the galley form's id, and
 * the `uploaderRoles` the screen hands the file upload wizard it opens for
 * a new galley (OJS's workflow sends 4096; OPS's galley row lists the roles
 * that may upload: manager, site admin, sub editor, assistant, author).
 */
const GALLEYS = {
    ojs: {grid: 'grid/article-galleys/article-galley-grid', formId: 'articleGalleyForm', uploaderRoles: '4096'},
    ops: {grid: 'grid/preprint-galleys/preprint-galley-grid', formId: 'preprintGalleyForm', uploaderRoles: '16-1-17-4097-65536'},
};

function galleys(b) {
    const g = GALLEYS[b.app];
    if (!g) throw new Error(`no galley grid known for ${b.app}`);
    return g;
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

/** A section's id by its title, as the section grid lists it (OPS has no sections API): the id of its row. */
async function sectionId(b, s, title) {
    const grid = (await s.legacyGet(b.component('grid/settings/sections/section-grid/fetch-grid'))).content;
    const words = new RegExp(`(^| )${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`);
    for (const m of grid.matchAll(/<tr\b[^>]*\sid="[^"]*-row-(\d+)"[^>]*>([\s\S]*?)<\/tr>/g)) {
        const plain = pkp.decodeEntities(m[2].replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
        if (words.test(plain)) return Number(m[1]);
    }
    throw new Error(`no section "${title}" in the section grid`);
}

/**
 * Settings → Journal/Server → Sections: edit the section titled `existing`
 * (null: Add Section) with `values` over the form's own (localized fields
 * as {locale: text}), ticking `checkboxes` (labels) and the `editors` (their
 * full names) for the automatic editorial assignment.
 */
async function saveSection(b, s, existing, {editors = [], checkboxes = [], ...values}) {
    const open = existing
        ? `grid/settings/sections/section-grid/edit-section?sectionId=${await sectionId(b, s, existing)}`
        : 'grid/settings/sections/section-grid/add-section?gridId=grid-settings-sections-sectiongrid';
    const flat = {};
    for (const [k, v] of Object.entries(values)) {
        if (v && typeof v === 'object') for (const [locale, text] of Object.entries(v)) flat[`${k}[${locale}]`] = text;
        else flat[k] = v;
    }
    return pkp.legacyForm(s, b.component(open), {
        formId: 'sectionForm',
        values: flat,
        tick: [...checkboxes, ...editors.map((name) => `Assign ${name} as`)],
    });
}

// ---------------------------------------------------------------------------
// Galleys
// ---------------------------------------------------------------------------

/**
 * Galleys → Add galley: the galley form (label, `values`), then the file
 * upload wizard it opens for the new galley: the file with its genre,
 * the metadata step as it comes, finish. Returns the galley's id.
 */
async function addGalley(b, s, submissionId, publicationId, {label, values = {}, fixture, name, genre}) {
    const g = galleys(b);
    const before = new Set((await publicationGalleys(b, s, submissionId, publicationId)).map((x) => x.id));
    await pkp.legacyForm(s, b.component(`${g.grid}/add-galley?submissionId=${submissionId}&publicationId=${publicationId}`), {
        formId: g.formId,
        values: {label, ...values},
    });
    const galley = (await publicationGalleys(b, s, submissionId, publicationId)).find((x) => !before.has(x.id));
    if (!galley) throw new Error('the galley form made no galley');
    await pkp.uploadWizard(b, s, {
        submissionId,
        stageId: 5,
        fileStage: 10,
        assocType: 521,
        assocId: galley.id,
        uploaderRoles: g.uploaderRoles,
        fixture,
        name,
        genre,
    });
    return galley.id;
}

/** The publication's galleys (the publication read). */
async function publicationGalleys(b, s, submissionId, publicationId) {
    return (await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}`))).galleys || [];
}

/** A galley's More Actions → Edit: the galley form with `values` over its own. */
async function editGalley(b, s, submissionId, publicationId, galleyId, values) {
    const g = galleys(b);
    const tab = b.component(`${g.grid}/edit-galley-tab?submissionId=${submissionId}&publicationId=${publicationId}&representationId=${galleyId}`);
    return pkp.legacyForm(s, tab, {formId: g.formId, values});
}

module.exports = {
    sectionId,
    saveSection,
    addGalley,
    publicationGalleys,
    editGalley,
};
