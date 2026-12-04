/**
 * @file dataset/apps/ojs/ojs.js
 *
 * OJS's own verbs: issues (future and back issue grids), sections (the
 * section grid), galleys, and scheduling a publication into an issue.
 */
'use strict';
const pkp = require('../../lib/pkp.js');

/** Issues → Future Issues → Create Issue: the issue form with the given identification. Returns the new issue's id. */
async function createIssue(b, s, {volume, number, year, title = null}) {
    const before = new Set((await s.getJson(b.api('issues?isPublished=0&count=100'))).items.map((i) => i.id));
    await pkp.legacyForm(s, b.component('grid/issues/future-issue-grid/add-issue?gridId=grid-issues-futureissuegrid'), {
        formId: 'issueForm',
        values: {
            volume,
            number,
            year,
            ...(title ? {'title[en]': title} : {}),
        },
        uncheck: title ? [] : ['showTitle'],
    });
    const created = (await s.getJson(b.api('issues?isPublished=0&count=100'))).items.filter((i) => !before.has(i.id));
    if (created.length !== 1) throw new Error(`expected one new future issue, found ${created.length}`);
    return created[0].id;
}

/** The future issue's Publish Issue, confirmed; `notify`: the "send a notification to all users" box (the suite unticks it). */
async function publishIssue(b, s, issueId, {notify = false} = {}) {
    return pkp.legacyForm(s, b.component(`grid/issues/future-issue-grid/publish-issue?issueId=${issueId}`), {
        uncheck: notify ? [] : ['sendIssueNotification'],
    });
}

/** A section's id by its title (the sections API). */
async function sectionId(b, s, title) {
    const items = (await s.getJson(b.api('sections'))).items || [];
    const found = items.find((x) => x.title && Object.values(x.title).includes(title));
    if (!found) throw new Error(`no section "${title}"`);
    return found.id;
}

/**
 * Settings → Journal → Sections: edit the section titled `existing` (null:
 * Add Section) with `values` over the form's own (localized fields as
 * {locale: text}), ticking `checkboxes` (labels) and the `editors` (their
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
    const before = new Set((await publicationGalleys(b, s, submissionId, publicationId)).map((g) => g.id));
    await pkp.legacyForm(s, b.component(`grid/article-galleys/article-galley-grid/add-galley?submissionId=${submissionId}&publicationId=${publicationId}`), {
        formId: 'articleGalleyForm',
        values: {label, ...values},
    });
    const galley = (await publicationGalleys(b, s, submissionId, publicationId)).find((g) => !before.has(g.id));
    if (!galley) throw new Error('the galley form made no galley');
    await pkp.uploadWizard(b, s, {
        submissionId,
        stageId: 5,
        fileStage: 10,
        assocType: 521,
        assocId: galley.id,
        uploaderRoles: 4096,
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
    const tab = b.component(
        `grid/article-galleys/article-galley-grid/edit-galley-tab?submissionId=${submissionId}&publicationId=${publicationId}&representationId=${galleyId}`,
    );
    return pkp.legacyForm(s, tab, {formId: 'articleGalleyForm', values});
}

// ---------------------------------------------------------------------------
// Publication: issue assignment, scheduling
// ---------------------------------------------------------------------------

/** The "Assign to issue" options (Don't Assign…, Assign To Current/Back Issue…). */
async function assignmentOption(b, s, label) {
    const options = await s.getJson(b.api('issues/assignmentOptions'));
    const option = options.find((o) => o.label === label);
    if (!option) throw new Error(`no issue assignment option "${label}"`);
    return option;
}

/** An issue's id by its identification ("Vol. 1 No. 2 (2014)") among published (or future) issues. */
async function issueId(b, s, identification, {published}) {
    const list = await s.getJson(b.api(`issues?isPublished=${published ? 1 : 0}&count=100`));
    const issue = (list.items || []).find((i) => i.identification === identification);
    if (!issue) throw new Error(`no ${published ? 'published' : 'future'} issue "${identification}"`);
    return issue.id;
}

/**
 * Publication → Issue (Publication Settings): the issue form as the
 * workflow builds it — the assignment and issue fields it adds before the
 * section, the server's fields, the review rounds it adds after the update
 * type, the status the assignment gives — with `assignment` (an option's
 * label), `issue` (identification) and `changes` applied.
 */
async function savePublicationIssue(b, s, submissionId, publicationId, {assignment, issue = null, changes = {}}) {
    const form = await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}/_components/issue`));
    const publication = await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}`));
    const status = await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}/issueAssignmentStatus`));
    const option = assignment
        ? await assignmentOption(b, s, assignment)
        : (await s.getJson(b.api('issues/assignmentOptions'))).find((o) => o.value === status.assignmentType);
    const chosenIssue = issue ? await issueId(b, s, issue, {published: option.isPublished === 1}) : option.isPublished === null ? '' : publication.issueId;
    const submission = await pkp.getSubmission(b, s, submissionId);
    const values = pkp.vueFormValues(form, changes);
    const reviewRoundIds = (submission.reviewRounds || []).filter((r) => r.publicationId === publicationId).map((r) => r.id);
    const data = {assignment: option.value, issueId: chosenIssue ?? ''};
    for (const [k, v] of Object.entries(values)) {
        data[k] = v;
        if (k === 'updateType') data.reviewRoundIds = reviewRoundIds.length ? reviewRoundIds : '';
    }
    data.status = [3, 5].includes(publication.status) ? '' : option.status;
    return s.api('PUT', form.action, data, {as: 'form', overrideAlways: true});
}

/**
 * Schedule For Publication / Publish (the publish dialog's version form):
 * the version stage and significance, the issue assignment (`assignment`,
 * an option's label) with its issue and the status it gives, the review
 * rounds, update type and summary as the dialog holds them. Then the
 * dialog's Publish (which schedules when the issue is not published).
 */
async function schedulePublication(
    b,
    s,
    submissionId,
    publicationId,
    {versionStage = 'VoR', versionIsMinor, assignment = 'Assign To Current/Back Issue', issue},
) {
    const publication = await s.getJson(b.api(`submissions/${submissionId}/publications/${publicationId}`));
    const submission = await pkp.getSubmission(b, s, submissionId);
    const option = await assignmentOption(b, s, assignment);
    const id = await issueId(b, s, issue, {
        published: option.isPublished === 1,
    });
    const reviewRoundIds = (submission.reviewRounds || []).filter((r) => r.publicationId === publicationId).map((r) => r.id);
    const body = {
        versionStage,
        versionIsMinor: String(versionIsMinor),
        issueId: id,
        status: option.status,
        reviewRoundIds: reviewRoundIds.length ? reviewRoundIds : '',
        updateType: publication.updateType,
        summaryOfChanges: publication.summaryOfChanges || {},
    };
    await s.api('PUT', b.api(`submissions/${submissionId}/publications/${publicationId}`), body, {as: 'json'});
    await s.legacyGet(b.component(`modals/publish/publish/publish?submissionId=${submissionId}&publicationId=${publicationId}`));
    return pkp.publish(b, s, submissionId, publicationId);
}

/** Back Issues → Unpublish Issue, confirmed. */
async function unpublishIssue(b, s, issue) {
    const id = await issueId(b, s, issue, {published: true});
    return s.legacy(b.component(`grid/issues/back-issue-grid/unpublish-issue?issueId=${id}`));
}

/** Back Issues → Current Issue, confirmed. */
async function setCurrentIssue(b, s, issue) {
    const id = await issueId(b, s, issue, {published: true});
    return s.legacy(b.component(`grid/issues/back-issue-grid/set-current-issue?issueId=${id}`));
}

/** An issue's table of contents → an article's Remove, confirmed. */
async function removeFromIssue(b, s, submissionId, issue, {published = true} = {}) {
    const id = await issueId(b, s, issue, {published});
    return s.legacy(b.component(`grid/toc/toc-grid/remove-article?articleId=${submissionId}&issueId=${id}`));
}

module.exports = {
    createIssue,
    publishIssue,
    sectionId,
    saveSection,
    addGalley,
    editGalley,
    publicationGalleys,
    savePublicationIssue,
    schedulePublication,
    issueId,
    unpublishIssue,
    setCurrentIssue,
    removeFromIssue,
    assignmentOption,
};
