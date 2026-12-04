/**
 * @file dataset/apps/ops/submissions/DdioufSubmission.js
 *
 * DdioufSubmission.cy.js, submitted through the data suite's API path. The
 * spec declines, reverts the decline and declines again; it ends where one
 * decline leaves it.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {EDITOR, submitWithApi, find, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'ddiouf',
        givenName: 'Diaga',
        familyName: 'Diouf',
        affiliation: 'Alexandria University',
        country: 'EG',
    },
    section: 'Preprints',
    title: 'Genetic transformation of forest trees',
    abstract:
        'In this review, the recent progress on genetic transformation of forest trees were discussed. Its described also, different applications of genetic engineering for improving forest trees or understanding the mechanisms governing genes expression in woody plants.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Production, declined',
                story: '`ddiouf` submits through the API path, and `dbarnes` declines it: the declined preprint.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const {id} = await find(b, 'Diouf', SUBMISSION.title);
                await b.step('decline', EDITOR, (s) => pkp.recordDecision(b, s, id, 'INITIAL_DECLINE'));
            },
        ),
    ],
};
