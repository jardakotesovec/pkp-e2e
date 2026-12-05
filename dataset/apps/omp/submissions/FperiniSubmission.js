/**
 * @file dataset/apps/omp/submissions/FperiniSubmission.js
 *
 * FperiniSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'fperini',
        givenName: 'Fernando',
        familyName: 'Perini',
        affiliation: 'University of Sussex',
        country: 'CA',
    },
    series: 'Library & Information Studies',
    title: 'Enabling Openness: The future of the information society in Latin America and the Caribbean',
    abstract:
        'In recent years, the Internet and other network technologies have emerged as a central issue for development in Latin America and the Caribbean. They have shown their potential to increase productivity and economic competitiveness, to create new ways to deliver education and health services, and to be driving forces for the modernization of the provision of public services.',
    keywords: ['Information', 'society', 'ICT'],
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'chapter5.pdf'],
    contributors: [
        {
            givenName: 'Robin',
            familyName: 'Mansell',
            email: 'rmansell@mailinator.com',
            country: 'GB',
        },
        {
            givenName: 'Hernan',
            familyName: 'Galperin',
            email: 'hgalperin@mailinator.com',
            country: 'AR',
        },
        {
            givenName: 'Pablo',
            familyName: 'Bello',
            email: 'pbello@mailinator.com',
            country: 'CL',
        },
        {
            givenName: 'Eleonora',
            familyName: 'Rabinovich',
            email: 'erabinovich@mailinator.com',
            country: 'AR',
        },
    ],
    chapters: [
        {
            title: 'Internet, openness and the future of the information society in LAC',
            contributors: ['Fernando Perini'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Imagining the Internet: Open, closed or in between?',
            contributors: ['Robin Mansell'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'The internet in LAC will remain free, public and open over the next 10 years',
            contributors: ['Hernan Galperin'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Free Internet?',
            contributors: ['Pablo Bello'],
            files: ['chapter4.pdf'],
        },
        {
            title: 'Risks and challenges for freedom of expression on the internet',
            contributors: ['Eleonora Rabinovich'],
            files: ['chapter5.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Internal review, round 1: no reviewers yet',
                story:
                    '`fperini` submits through the API path to the Library & Information Studies series (editor `dbuskins`), with four co-authors. ' +
                    '`dbarnes` sends it to internal review and assigns no reviewer.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {internal: []});
            },
        ),
    ],
};
