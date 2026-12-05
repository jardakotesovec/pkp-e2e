/**
 * @file dataset/apps/ojs/submissions/EostromSubmission.js
 *
 * EostromSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'eostrom',
        givenName: 'Elinor',
        familyName: 'Ostrom',
        affiliation: 'Indiana University',
        country: 'US',
    },
    section: 'Articles',
    title: 'Traditions and Trends in the Study of the Commons',
    abstract:
        'The study of the commons has expe- rienced substantial growth and development over the past decades.1 Distinguished scholars in many disciplines had long studied how specific resources were managed or mismanaged at particular times and places (Coward 1980; De los Reyes 1980; MacKenzie 1979; Wittfogel 1957), but researchers who studied specific commons before the mid-1980s were, however, less likely than their contemporary colleagues to be well informed about the work of scholars in other disciplines, about other sec- tors in their own region of interest, or in other regions of the world.',
    keywords: ['Common pool resource', 'common property', 'intellectual developments'],
    contributors: [
        {
            givenName: 'Frank',
            familyName: 'van Laerhoven',
            affiliation: 'Indiana University',
            email: 'fvanlaerhoven@mailinator.com',
            country: 'US',
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Submission',
                story: '`eostrom` submits through the API path, with co-author Frank van Laerhoven. Nothing more happens to it.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
            },
        ),
    ],
};
