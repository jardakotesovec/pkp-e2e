/**
 * @file dataset/apps/ojs/submissions/CmontgomerieSubmission.js
 *
 * CmontgomerieSubmission.cy.js, submitted through the data suite's API
 * path.
 */
'use strict';
const {submitWithApi, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'cmontgomerie',
        givenName: 'Craig',
        familyName: 'Montgomerie',
        affiliation: 'University of Alberta',
        country: 'CA',
    },
    section: 'Articles',
    title: 'Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice',
    abstract:
        'The integration of technology into the classroom is a major issue in education today. Many national and provincial initiatives specify the technology skills that students must demonstrate at each grade level. The Government of the Province of Alberta in Canada, has mandated the implementation of a new curriculum which began in September of 2000, called Information and Communication Technology. This curriculum is infused within core courses and specifies what students are “expected to know, be able to do, and be like with respect to technology” (Alberta Learning, 2000). Since teachers are required to implement this new curriculum, school jurisdictions are turning to professional development strategies and hiring standards to upgrade teachers’ computer skills to meet this goal. This paper summarizes the results of a telephone survey administered to all public school jurisdictions in the Province of Alberta with a 100% response rate. We examined the computer skills that school jurisdictions require of newly hired teachers, and the support strategies employed for currently employed teachers.',
    keywords: ['Integrating Technology', 'Computer Skills', 'Survey', 'Alberta', 'National', 'Provincial', 'Professional Development'],
    contributors: [
        {
            givenName: 'Mark',
            familyName: 'Irvine',
            affiliation: 'University of Victoria',
            email: 'mirvine@mailinator.com',
            country: 'CA',
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Submission',
                story: '`cmontgomerie` submits through the API path, with co-author Mark Irvine and seven keywords. Nothing more happens to it.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
            },
        ),
    ],
};
