/**
 * @file dataset/apps/ojs/submissions/KalkhafajiSubmission.js
 *
 * KalkhafajiSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'kalkhafaji',
        givenName: 'Karim',
        familyName: 'Al-Khafaji',
        affiliation: 'Stanford University',
        country: 'US',
    },
    section: 'Articles',
    title: 'Learning Sustainable Design through Service',
    abstract:
        'Environmental sustainability and sustainable development principles are vital topics that engineering education has largely failed to address. Service-learning, which integrates social service into an academic setting, is an emerging tool that can be leveraged to teach sustainable design to future engineers. We present a model of using service-learning to teach sustainable design based on the experiences of the Stanford chapter of Engineers for a Sustainable World. The model involves the identification of projects and partner organizations, a student led, project-based design course, and internships coordinated with partner organizations. The model has been very successful, although limitations and challenges exist. These are discussed along with future directions for expanding the model.',
    keywords: ['Development', 'engineering education', 'service learning', 'sustainability'],
    contributors: [
        {
            givenName: 'Margaret',
            familyName: 'Morse',
            affiliation: 'Stanford University',
            email: 'mmorse@mailinator.com',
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
                story: '`kalkhafaji` submits through the API path, with co-author Margaret Morse. Nothing more happens to it.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
            },
        ),
    ],
};
