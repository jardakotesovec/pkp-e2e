/**
 * @file dataset/apps/ojs/submissions/DphillipsSubmission.js
 *
 * DphillipsSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'dphillips',
        givenName: 'Dana',
        familyName: 'Phillips',
        affiliation: 'University of Toronto',
        country: 'CA',
    },
    section: 'Articles',
    title: "Investigating the Shared Background Required for Argument: A Critique of Fogelin's Thesis on Deep Disagreement",
    abstract:
        'Robert Fogelin claims that interlocutors must share a framework of background beliefs and commitments in order to fruitfully pursue argument. I refute Fogelin’s claim by investigating more thoroughly the shared background required for productive argument. I find that this background consists not in any common beliefs regarding the topic at hand, but rather in certain shared pro-cedural commitments and competencies. I suggest that Fogelin and his supporters mistakenly view shared beliefs as part of the required background for productive argument because these procedural com-mitments become more difficult to uphold when people’s beliefs diverge widely regarding the topic at hand.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Production',
                story:
                    '`dphillips` submits through the API path. `dbarnes` sends it for review to `jjanssen` and `agallego`, accepts it before either responds, ' +
                    'assigns copyeditor `mfritz`, sends it to Production and assigns layout editor `gcox` (no proofreader).',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Julie Janssen', 'Adela Gallego'],
                    copyeditor: 'Maria Fritz',
                    layoutEditor: 'Graham Cox',
                });
            },
        ),
    ],
};
