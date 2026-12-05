/**
 * @file dataset/apps/omp/submissions/MsmithSubmission.js
 *
 * MsmithSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'msmith',
        givenName: 'Matthew',
        familyName: 'Smith',
        affiliation: 'International Development Research Centre',
        country: 'CA',
    },
    title: 'Open Development: Networked Innovations in International Development',
    abstract:
        'The emergence of open networked models made possible by digital technology has the potential to transform international development. Open network structures allow people to come together to share information, organize, and collaborate. Open development harnesses this power to create new organizational forms and improve people’s lives; it is not only an agenda for research and practice but also a statement about how to approach international development. In this volume, experts explore a variety of applications of openness, addressing challenges as well as opportunities.',
    keywords: ['International Development', 'ICT'],
    files: ['preface.pdf', 'introduction.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf'],
    contributors: [
        {
            givenName: 'Yochai',
            familyName: 'Benkler',
            email: 'ybenkler@mailinator.com',
            country: 'US',
        },
        {
            givenName: 'Katherine',
            familyName: 'Reilly',
            email: 'kreilly@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Melissa',
            familyName: 'Loudon',
            email: 'mloudon@mailinator.com',
            country: 'US',
        },
        {
            givenName: 'Ulrike',
            familyName: 'Rivett',
            email: 'urivett@mailinator.com',
            country: 'SA',
        },
        {
            givenName: 'Mark',
            familyName: 'Graham',
            email: 'mgraham@mailinator.com',
            country: 'GB',
        },
        {
            givenName: 'Håvard',
            familyName: 'Haarstad',
            email: 'hhaarstad@mailinator.com',
            country: 'NO',
        },
        {
            givenName: 'Marshall',
            familyName: 'Smith',
            email: 'masmith@mailinator.com',
            country: 'US',
        },
    ],
    chapters: [
        {
            title: 'Preface',
            contributors: ['Yochai Benkler'],
            files: ['preface.pdf'],
        },
        {
            title: 'Introduction',
            contributors: ['Matthew Smith', 'Katherine Reilly'],
            files: ['introduction.pdf'],
        },
        {
            title: 'The Emergence of Open Development in a Network Society',
            contributors: ['Matthew Smith', 'Katherine Reilly'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Enacting Openness in ICT4D Research',
            contributors: ['Melissa Loudon', 'Ulrike Rivett'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Transparency and Development: Ethical Consumption through Web 2.0 and the Internet of Things',
            contributors: ['Mark Graham', 'Håvard Haarstad'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Open Educational Resources: Opportunities and Challenges for the Developing World',
            contributors: ['Marshall Smith'],
            files: ['chapter4.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Internal review, round 1: waiting for reviews',
                story:
                    '`msmith` submits through the API path, in no series, with seven co-authors and six chapters by different contributors. ' +
                    '`dbarnes` sends it to internal review with `jjanssen` and `phudson`; neither has responded.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {internal: ['Julie Janssen', 'Paul Hudson']});
            },
        ),
    ],
};
