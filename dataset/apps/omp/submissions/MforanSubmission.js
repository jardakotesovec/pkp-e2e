/**
 * @file dataset/apps/omp/submissions/MforanSubmission.js
 *
 * MforanSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'mforan',
        givenName: 'Max',
        familyName: 'Foran',
        affiliation: 'University of Calgary',
        country: 'CA',
    },
    title: 'Expansive Discourses: Urban Sprawl in Calgary, 1945-1978',
    abstract:
        'A groundbreaking study of urban sprawl in Calgary after the Second World War. The interactions of land developers and the local government influenced how the pattern grew: developers met market demands and optimized profits by building houses as efficiently as possible, while the City had to consider wider planning constraints and infrastructure costs. Foran examines the complexity of their interactions from a historical perspective, why each party acted as it did, and where each can be criticized.',
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
    chapters: [
        {
            title: 'Setting the Stage',
            contributors: ['Max Foran'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Going It Alone, 1945-1954',
            contributors: ['Max Foran'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Establishing the Pattern, 1955-1962',
            contributors: ['Max Foran'],
            files: ['chapter3.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Review, round 1: no reviewers yet',
                story: '`mforan` submits through the API path, in no series, three chapters. `dbarnes` sends it straight to external review and assigns no reviewer.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {external: []});
            },
        ),
    ],
};
