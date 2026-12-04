/**
 * @file dataset/apps/ojs/submissions/CkwantesSubmission.js
 *
 * CkwantesSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'ckwantes',
        givenName: 'Catherine',
        familyName: 'Kwantes',
        affiliation: 'University of Windsor',
        country: 'CA',
    },
    section: 'Articles',
    title: 'The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence',
    abstract:
        'Archival data from an attitude survey of employees in a single multinational organization were used to examine the degree to which national culture affects the nature of job satisfaction. Responses from nine countries were compiled to create a benchmark against which nations could be individually compared. Factor analysis revealed four factors: Organizational Communication, Organizational Efficiency/Effectiveness, Organizational Support, and Personal Benefit. Comparisons of factor structures indicated that Organizational Communication exhibited the most construct equivalence, and Personal Benefit the least. The most satisfied employees were those from China, and the least satisfied from Brazil, consistent with previous findings that individuals in collectivistic nations report higher satisfaction. The research findings suggest that national cultural context exerts an effect on the nature of job satisfaction.',
    keywords: ['employees', 'survey'],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Copyediting',
                story:
                    '`ckwantes` submits through the API path. `dbarnes` sends it for review to `amccrae` and `agallego`, accepts it before either responds ' +
                    'and assigns copyeditor `mfritz`.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Aisla McCrae', 'Adela Gallego'],
                    copyeditor: 'Maria Fritz',
                });
            },
        ),
    ],
};
