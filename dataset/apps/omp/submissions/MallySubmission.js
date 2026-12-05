/**
 * @file dataset/apps/omp/submissions/MallySubmission.js
 *
 * MallySubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'mally',
        givenName: 'Mohamed',
        familyName: 'Ally',
        affiliation: 'Athabasca University',
        country: 'CA',
    },
    title: 'Mobile Learning: Transforming the Delivery of Education and Training',
    abstract:
        'This collection is for anyone interested in the use of mobile technology for various distance learning applications. Readers will discover how to design learning materials for delivery on mobile technology and become familiar with the best practices of other educators, trainers, and researchers in the field, as well as the most recent initiatives in mobile learning research. Businesses and governments can learn how to deliver timely information to staff using mobile devices. Professors can use this book as a textbook for courses on distance education, mobile learning, and educational technology.',
    keywords: ['Educational Technology'],
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
    contributors: [
        {
            givenName: 'John',
            familyName: 'Traxler',
            email: 'jtraxler@mailinator.com',
            country: 'GB',
        },
        {
            givenName: 'Marguerite',
            familyName: 'Koole',
            email: 'mkoole@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Torstein',
            familyName: 'Rekkedal',
            email: 'trekkedal@mailinator.com',
            country: 'NO',
        },
    ],
    chapters: [
        {
            title: 'Current State of Mobile Learning',
            contributors: ['John Traxler'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'A Model for Framing Mobile Learning',
            contributors: ['Marguerite Koole'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Mobile Distance Learning with PDAs: Development and Testing of Pedagogical and System Solutions Supporting Mobile Distance Learners',
            contributors: ['Torstein Rekkedal'],
            files: ['chapter3.pdf'],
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
                    '`mally` submits through the API path, in no series, with three co-authors. `dbarnes` sends it to internal review with `phudson`, ' +
                    'then to external review with `agallego`, `alzacharia` and `gfavio`; `agallego` and `gfavio` complete their reviews ' +
                    '(revisions, resubmission), and he accepts it and assigns no copyeditor.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {
                    internal: ['Paul Hudson'],
                    external: ['Adela Gallego', 'Al Zacharia', 'Gonzalo Favio'],
                    reviews: [
                        ['agallego', 'I recommend requiring revisions.'],
                        ['gfavio', 'I recommend resubmitting.'],
                    ],
                    accept: true,
                });
            },
        ),
    ],
};
