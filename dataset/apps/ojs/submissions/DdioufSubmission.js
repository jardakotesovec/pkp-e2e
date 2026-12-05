/**
 * @file dataset/apps/ojs/submissions/DdioufSubmission.js
 *
 * DdioufSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'ddiouf',
        givenName: 'Diaga',
        familyName: 'Diouf',
        affiliation: 'Alexandria University',
        country: 'EG',
    },
    section: 'Articles',
    title: 'Genetic transformation of forest trees',
    abstract:
        'In this review, the recent progress on genetic transformation of forest trees were discussed. Its described also, different applications of genetic engineering for improving forest trees or understanding the mechanisms governing genes expression in woody plants.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Production',
                story:
                    '`ddiouf` submits through the API path. `dbarnes` sends it for review to `phudson` and `agallego`, accepts it before either responds, ' +
                    'assigns copyeditor `mfritz`, sends it to Production and assigns layout editor `gcox` and proofreader `cturner`.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Paul Hudson', 'Adela Gallego'],
                    copyeditor: 'Maria Fritz',
                    layoutEditor: 'Graham Cox',
                    proofreader: 'Catherine Turner',
                });
            },
        ),
    ],
};
