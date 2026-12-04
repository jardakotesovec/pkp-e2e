/**
 * @file dataset/apps/omp/submissions/DkennepohlSubmission.js
 *
 * DkennepohlSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'dkennepohl',
        givenName: 'Dietmar',
        familyName: 'Kennepohl',
        affiliation: 'Athabasca University',
        country: 'CA',
    },
    series: 'Education',
    title: 'Accessible Elements: Teaching Science Online and at a Distance',
    abstract:
        'Accessible Elements informs science educators about current practices in online and distance education: distance-delivered methods for laboratory coursework, the requisite administrative and institutional aspects of online and distance teaching, and the relevant educational theory.',
    keywords: ['Education'],
    files: ['intro.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf'],
    contributors: [
        {
            givenName: 'Terry',
            familyName: 'Anderson',
            affiliation: 'University of Calgary',
            email: 'tanderson@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Paul',
            familyName: 'Gorsky',
            affiliation: 'University of Alberta',
            email: 'pgorsky@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Gale',
            familyName: 'Parchoma',
            affiliation: 'Athabasca University',
            email: 'gparchoma@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Stuart',
            familyName: 'Palmer',
            affiliation: 'University of Alberta',
            email: 'spalmer@mailinator.com',
            country: 'CA',
        },
    ],
    chapters: [
        {
            title: 'Introduction',
            contributors: ['Dietmar Kennepohl'],
            files: ['intro.pdf'],
        },
        {
            title: 'Chapter 1: Interactions Affording Distance Science Education',
            contributors: ['Terry Anderson'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Chapter 2: Learning Science at a Distance: Instructional Dialogues and Resources',
            contributors: ['Paul Gorsky'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Chapter 3: Leadership Strategies for Coordinating Distance Education Instructional Development Teams',
            contributors: ['Gale Parchoma'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Chapter 4: Toward New Models of Flexible Education to Enhance Quality in Australian Higher Education',
            contributors: ['Stuart Palmer'],
            files: ['chapter4.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Copyediting',
                story:
                    '`dkennepohl` submits through the API path to the Education series (editor `dbarnes`), with four co-authors. ' +
                    '`dbarnes` sends it straight to external review with `agallego`, accepts it before she responds and assigns copyeditor `mfritz`.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {external: ['Adela Gallego'], accept: true, copyeditor: 'Maria Fritz'});
            },
        ),
    ],
};
