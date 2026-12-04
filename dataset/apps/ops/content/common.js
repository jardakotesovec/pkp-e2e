/**
 * @file dataset/apps/ops/content/common.js
 *
 * The steps the content specs share: an author registers and submits
 * through the API path, the editor finds the submission and posts it.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const ops = require('../ops.js');
const DATA = require('./data.js');

const EDITOR = 'dbarnes';

function short(title) {
    return title.length > 40 ? `${title.slice(0, 37)}…` : title;
}

/**
 * The author registers and submits (`key`: the author's username in
 * data.js): the data suite's API path, whose one file is a galley (PDF)
 * named after the title, added through the wizard.
 */
async function submitWithApi(b, key) {
    const d = DATA[key];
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

/** A spec of the usual shape: the author submits through the API path, the editor posts the preprint. */
async function submitAndPost(b, key) {
    await submitWithApi(b, key);
    await post(b, await find(b, DATA[key].author.familyName, DATA[key].title));
}

/**
 * A content spec as a stage of the script: `key` (the author's username in
 * data.js) names it, the submission it makes (author, title) is read from
 * data.js; `ends` and `story` describe it (lib/describe.js).
 */
function spec(key, {ends, story}, run) {
    const d = DATA[key];
    return {name: key, story, submission: {author: d.author.username, title: d.title, ends}, run};
}

module.exports = {EDITOR, DATA, short, submitWithApi, find, post, submitAndPost, spec};
