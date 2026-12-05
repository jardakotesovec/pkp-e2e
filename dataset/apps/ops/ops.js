/**
 * @file dataset/apps/ops/ops.js
 *
 * OPS's own verbs: the submission wizard's files, which in OPS are
 * galleys (Add File: the galley form, then the upload wizard), and
 * posting a preprint. Sections and galleys as such are lib/ojs-ops.js's.
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const {addGalley} = require('../../lib/ojs-ops.js');

/**
 * The wizard's Upload Files → Add File, as the data suite's
 * addSubmissionGalleys does it: a galley labelled PDF, then its file
 * (`dummy.pdf` under `name`) with its genre.
 */
async function addSubmissionGalley(b, s, submissionId, publicationId, {name, fixture = 'dummy.pdf', genre = 'Preprint Text'}) {
    return addGalley(b, s, submissionId, publicationId, {label: 'PDF', fixture, name, genre});
}

/** "Post the preprint" → Post, confirmed: the publish dialog's Post. */
async function post(b, s, submissionId, publicationId) {
    return pkp.publish(b, s, submissionId, publicationId);
}

module.exports = {addSubmissionGalley, post};
