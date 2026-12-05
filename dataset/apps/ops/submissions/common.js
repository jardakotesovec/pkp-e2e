/**
 * @file dataset/apps/ops/submissions/common.js
 *
 * What the submissions share: an author registers and submits through the
 * data suite's API path, the editor finds the submission and posts it;
 * `spec` makes such a submission a stage of the script, and `posted` one
 * of the usual shape (submitted, then posted). Each helper takes the
 * submission's data as its file declares it (`SUBMISSION`): the author's
 * registration, the section, the title, abstract and keywords, and the
 * co-authors, with the values of the suite's spec
 * (cypress/tests/data/60-content/<Name>Submission.cy.js).
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {and} = require('../../../lib/describe.js');
const ops = require('../ops.js');

const EDITOR = 'dbarnes';

function short(title) {
    return title.length > 40 ? `${title.slice(0, 37)}…` : title;
}

/**
 * The author registers and submits `d`: the data suite's API path, whose
 * one file is a galley (PDF) named after the title, added through the
 * wizard.
 */
async function submitWithApi(b, d) {
    const key = d.author.username;
    await pkp.register(b, d.author);
    await b.step(`${key} submits "${short(d.title)}"`, key, async (s) => {
        const {id} = await pkp.createSubmissionWithApi(b, s, {
            section: d.section,
            title: d.title,
            abstract: d.abstract,
            keywords: d.keywords,
            addFiles: (as, submissionId, publicationId) => ops.addSubmissionGalley(b, as, submissionId, publicationId, {name: `${d.title}.pdf`}),
            contributors: d.contributors || [],
        });
        await pkp.submitSubmission(b, s, id);
    });
    b.signOut(key);
}

/** The submission as the editor finds it in the dashboard by its author's family name and title: {id, publicationId}. */
async function find(b, familyName, title) {
    const sub = await b.step(`find "${short(title)}"`, EDITOR, (s) => pkp.findSubmission(b, s, familyName, title));
    return {id: sub.id, publicationId: sub.currentPublicationId};
}

/** The editor posts the preprint's current version. */
async function post(b, {id, publicationId}, label = 'post the preprint') {
    await b.step(label, EDITOR, (s) => ops.post(b, s, id, publicationId));
}

/**
 * The submission `d` as a stage of the script, named after its author's
 * username, with the submission it makes (author, title); `ends` and
 * `story` describe it (lib/describe.js).
 */
function spec(d, {ends, story}, run) {
    return {name: d.author.username, story, submission: {author: d.author.username, title: d.title, ends}, run};
}

/**
 * A submission of the usual shape as a stage: the author submits `d`
 * through the API path, with its co-authors, and the editor posts the
 * preprint. `note`: what else sets it apart.
 */
function posted(d, note = '') {
    const key = d.author.username;
    const coAuthors = (d.contributors || []).map((c) => `${c.givenName} ${c.familyName}`);
    return spec(
        d,
        {
            ends: 'Done, published',
            story:
                `\`${key}\` submits through the API path${coAuthors.length ? `, with co-author ${and(coAuthors)}` : ''}, ` +
                `and \`${EDITOR}\` posts it.${note ? ` ${note}` : ''}`,
        },
        async (b) => {
            await submitWithApi(b, d);
            await post(b, await find(b, d.author.familyName, d.title));
        },
    );
}

module.exports = {EDITOR, submitWithApi, find, post, spec, posted};
