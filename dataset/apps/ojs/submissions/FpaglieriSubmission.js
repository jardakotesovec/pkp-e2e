/**
 * @file dataset/apps/ojs/submissions/FpaglieriSubmission.js
 *
 * FpaglieriSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'fpaglieri',
        givenName: 'Fabio',
        familyName: 'Paglieri',
        affiliation: 'University of Rome',
        country: 'IT',
    },
    section: 'Reviews',
    title: 'Hansen & Pinto: Reason Reclaimed',
    abstract: 'None.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Production',
                story:
                    '`fpaglieri` submits to the Reviews section (so its editors are `dbarnes` and `minoue`) through the API path; the title holds a bare "&". ' +
                    '`dbarnes` sends it for review to `jjanssen` and `agallego`, accepts it before either responds, assigns copyeditor `svogt`, ' +
                    'sends it to Production and assigns layout editor `shellier` and proofreader `skumar`.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Julie Janssen', 'Adela Gallego'],
                    copyeditor: 'Sarah Vogt',
                    layoutEditor: 'Stephen Hellier',
                    proofreader: 'Sabine Kumar',
                });
            },
        ),
    ],
};
