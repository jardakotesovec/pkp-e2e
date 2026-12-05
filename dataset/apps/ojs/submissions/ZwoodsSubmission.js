/**
 * @file dataset/apps/ojs/submissions/ZwoodsSubmission.js
 *
 * ZwoodsSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'zwoods',
        givenName: 'Zita',
        familyName: 'Woods',
        affiliation: 'CUNY',
        country: 'US',
    },
    section: 'Reviews',
    title: 'Finocchiaro: Arguments About Arguments',
    abstract: 'None.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Copyediting',
                story:
                    '`zwoods` submits to the Reviews section (so its editors are `dbarnes` and `minoue`) through the API path. ' +
                    '`dbarnes` sends it for review to `phudson` and `amccrae`, accepts it before either responds and assigns copyeditor `svogt`.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Paul Hudson', 'Aisla McCrae'],
                    copyeditor: 'Sarah Vogt',
                });
            },
        ),
    ],
};
