/**
 * @file dataset/apps/omp/submissions/common.js
 *
 * What the submissions share: an author registers and submits through the
 * data suite's API path (files, co-authors, chapters), the editor finds
 * the submission and moves it through internal review, external review,
 * copyediting and production, a format's publication, and `spec`, which
 * makes such a submission a stage of the script. Each helper takes the
 * submission's data as its file declares it (`SUBMISSION`): the author's
 * registration, the series (by title), the title, abstract and keywords,
 * the files (genre Book Manuscript unless named), the co-authors (role
 * Author unless named) and the chapters with their contributors and files,
 * with the values of the suite's spec
 * (cypress/tests/data/60-content/<Name>Submission.cy.js).
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const omp = require('../omp.js');

const EDITOR = 'dbarnes';

function short(title) {
    return title.length > 40 ? `${title.slice(0, 37)}…` : title;
}

/** A file of a submission's `files` as the uploader sends it: its name, its genre (Book Manuscript unless named). */
function upload(f) {
    const {name, genre} = typeof f === 'string' ? {name: f, genre: 'Book Manuscript'} : f;
    return {fixture: 'dummy.pdf', name, genre};
}

/**
 * The submission `d` through the data suite's API path: created in its
 * series, the files uploaded, the co-authors added, each chapter saved
 * once with its contributors and files, then submitted; by its author,
 * who registers first, or by `as`.
 */
async function submitWithApi(b, d, {as = d.author.username} = {}) {
    const series = d.series ? await omp.seriesId(b, d.series) : null;
    if (d.author) await pkp.register(b, d.author);
    await b.step(`${as} submits "${short(d.title)}"`, as, async (s) => {
        const {id, publicationId} = await pkp.createSubmissionWithApi(b, s, {
            group: series ? ['seriesId', series] : null,
            title: d.title,
            abstract: d.abstract,
            keywords: d.keywords,
            files: d.files.map(upload),
            contributors: d.contributors || [],
        });
        for (const chapter of d.chapters || []) await omp.addChapter(b, s, id, publicationId, chapter);
        await pkp.submitSubmission(b, s, id);
    });
    b.signOut(as);
}

/**
 * The editor's view of the submission `d` ({title, author: {familyName}}):
 * it finds the submission and offers the workflow verbs for it. Review
 * verbs take the stage (2 internal, 3 external) whose latest round they
 * act in.
 */
async function editorial(b, d) {
    const sub = await b.step(`find "${short(d.title)}"`, EDITOR, (s) => pkp.findSubmission(b, s, d.author ? d.author.familyName : d.title, d.title));
    const id = sub.id;
    const round = (s, stageId) => pkp.lastReviewRoundId(b, s, id, stageId);
    return {
        id,
        publicationId: sub.currentPublicationId,
        decision: (name, options = {}) =>
            b.step(`decision ${name.toLowerCase().replace(/_/g, ' ')}`, options.as || EDITOR, async (s) =>
                pkp.recordDecision(b, s, id, name, {
                    ...options,
                    reviewRoundId: options.inReview ? await round(s, options.inReview) : null,
                }),
            ),
        reviewer: (stageId, name, options = {}) =>
            b.step(`assign ${stageId === 2 ? 'internal ' : ''}reviewer ${name}`, EDITOR, async (s) =>
                pkp.assignReviewer(b, s, id, {
                    reviewRoundId: await round(s, stageId),
                    stageId,
                    name,
                    ...options,
                }),
            ),
        participant: (stageId, role, name, options = {}) =>
            b.step(`assign ${role.toLowerCase()} ${name}`, EDITOR, (s) => pkp.assignParticipant(b, s, id, stageId, {role, name, ...options})),
        // OMP's review form has no recommendation: the comments say it.
        review: (username, comments) =>
            b.step(`review by ${username}`, username, async (s) => {
                await pkp.performReview(b, s, id, {recommendation: null, comments: `<p>${comments}</p>`});
                b.signOut(username);
            }),
    };
}

/**
 * The common workflow of the submission `d`: internal review with its
 * reviewers (or straight to external review when `internal` is absent),
 * external review with its reviewers, the `reviews` written ([username,
 * comments], in the last round), then accept with the copyeditor, then
 * production with its layout editor and proofreader — each part only when
 * given.
 */
async function workflow(b, d, {internal, external, reviews = [], accept = false, copyeditor, layoutEditor, proofreader}) {
    const w = await editorial(b, d);
    if (internal) {
        await w.decision('INTERNAL_REVIEW');
        for (const r of internal) await w.reviewer(2, r);
    }
    if (external) {
        await w.decision(internal ? 'EXTERNAL_REVIEW' : 'SKIP_INTERNAL_REVIEW', {inReview: internal ? 2 : null});
        for (const r of external) await w.reviewer(3, r);
    }
    for (const [username, comments] of reviews) await w.review(username, comments);
    if (accept) await w.decision('ACCEPT', {inReview: 3});
    if (copyeditor) await w.participant(4, 'Copyeditor', copyeditor);
    if (layoutEditor) {
        await w.decision('SEND_TO_PRODUCTION');
        await w.participant(5, 'Layout Editor', layoutEditor);
    }
    if (proofreader) await w.participant(5, 'Proofreader', proofreader);
    return w;
}

/**
 * The catalog entry's PDF format, made ready and published: the format,
 * its proof files picked in the list with all stages shown (`names`, the
 * first row matching each, or the `first` file it shows), the format
 * approved and available, each proof approved and made open access in
 * `names` order, then Publish.
 */
async function publishFormat(b, w, {names = [], first = false}) {
    const {id, publicationId} = w;
    const representationId = await b.step('add publication format PDF', EDITOR, (s) => omp.addFormat(b, s, id, publicationId, {name: 'PDF'}));
    await b.step('select the proof files', EDITOR, (s) => omp.selectProofFiles(b, s, id, publicationId, representationId, first ? [''] : names));
    await b.step('approve the format and make it available', EDITOR, async (s) => {
        await omp.approveFormat(b, s, id, publicationId, representationId);
        await omp.makeFormatAvailable(b, s, id, publicationId, representationId);
    });
    await b.step('approve the proofs, open access', EDITOR, async (s) => {
        const proofs = await omp.proofFiles(b, s, id, representationId);
        const ordered = first ? proofs : names.map((n) => proofs.find((p) => Object.values(p.name).some((x) => x && x.startsWith(n))));
        for (const proof of ordered) await omp.approveProof(b, s, id, publicationId, representationId, proof.id);
    });
    await b.step('publish', EDITOR, async (s) => {
        await s.legacyGet(b.component(`modals/publish/publish/publish?submissionId=${id}&publicationId=${publicationId}`));
        await pkp.publish(b, s, id, publicationId);
    });
}

/**
 * The submission `d` as a stage of the script, named after its author's
 * username, with the submission it makes (author, title); `ends` and
 * `story` describe it (lib/describe.js).
 */
function spec(d, {ends, story}, run) {
    return {name: d.author.username, story, submission: {author: d.author.username, title: d.title, ends}, run};
}

module.exports = {EDITOR, upload, submitWithApi, editorial, workflow, publishFormat, spec};
