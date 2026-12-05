/**
 * @file dataset/apps/omp/submissions/LelderSubmission.js
 *
 * LelderSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'lelder',
        givenName: 'Laurent',
        familyName: 'Elder',
        affiliation: 'International Development Research Centre',
        country: 'CA',
    },
    title: 'Connecting ICTs to Development',
    abstract:
        'Over the past two decades, projects supported by the International Development Research Centre (IDRC) have critically examined how information and communications technologies (ICTs) can be used to improve learning, empower the disenfranchised, generate income opportunities for the poor, and facilitate access to healthcare in Africa, Asia, Latin America and the Caribbean. Considering that most development institutions and governments are currently attempting to integrate ICTs into their practices, it is an opportune time to reflect on the research findings that have emerged from IDRC’s work and research in this area.',
    keywords: ['International Development', 'ICT'],
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
    contributors: [
        {
            givenName: 'Heloise',
            familyName: 'Emdon',
            email: 'lelder@mailinator.com',
            country: 'CA',
            role: 'Volume editor',
        },
        {
            givenName: 'Frank',
            familyName: 'Tulus',
            email: 'ftulus@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Raymond',
            familyName: 'Hyma',
            email: 'rhyma@mailinator.com',
            country: 'AR',
        },
        {
            givenName: 'John',
            familyName: 'Valk',
            email: 'jvalk@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Khaled',
            familyName: 'Fourati',
            email: 'fkourati@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Jeremy',
            familyName: 'de Beer',
            email: 'jdebeer@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Sara',
            familyName: 'Bannerman',
            email: 'sbannerman@mailinator.com',
            country: 'CA',
        },
    ],
    chapters: [
        {
            title: 'Catalyzing Access through Social and Technical Innovation',
            contributors: ['Frank Tulus', 'Raymond Hyma'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Catalyzing Access via Telecommunications Policy',
            contributors: ['John Valk', 'Khaled Fourati'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Access to Knowledge as a New Paradigm for Research on ICTs and Intellectual Property',
            contributors: ['Jeremy de Beer', 'Sara Bannerman'],
            files: ['chapter3.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Internal review, round 1: reviews ready',
                story:
                    '`lelder` submits through the API path, in no series, with a volume editor (Heloise Emdon) and six co-authors who write ' +
                    'the three chapters in pairs. `dbarnes` sends it to internal review with `jjanssen`, `phudson` and `amccrae`; ' +
                    '`phudson` completes his review, recommending to decline, the other two have not responded.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {
                    internal: ['Julie Janssen', 'Paul Hudson', 'Aisla McCrae'],
                    reviews: [['phudson', 'I recommend declining this submission.']],
                });
            },
        ),
    ],
};
