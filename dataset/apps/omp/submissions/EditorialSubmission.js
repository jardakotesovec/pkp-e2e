/**
 * @file dataset/apps/omp/submissions/EditorialSubmission.js
 *
 * EditorialSubmission.cy.js, submitted through the data suite's API path
 * by the editor, who does not register: it has no author account, so its
 * stage is written out rather than made by `spec`.
 */
'use strict';
const {EDITOR, submitWithApi} = require('./common.js');

const SUBMISSION = {
    title: 'Editorial',
    abstract: 'A Note From The Publisher',
    files: ['note.pdf'],
};

module.exports = {
    stages: [
        {
            name: 'editorial',
            story:
                "The editor's own submission: `dbarnes` submits it himself through the API path, one file, no series, no chapters; " +
                'it has no author account and he is its only editor. Nothing more happens to it.',
            submission: {author: EDITOR, title: SUBMISSION.title, ends: 'Submission'},
            run: async (b) => {
                await submitWithApi(b, SUBMISSION, {as: EDITOR});
            },
        },
    ],
};
