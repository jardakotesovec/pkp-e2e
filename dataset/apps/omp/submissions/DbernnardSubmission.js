/**
 * @file dataset/apps/omp/submissions/DbernnardSubmission.js
 *
 * DbernnardSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'dbernnard',
        givenName: 'Deborah',
        familyName: 'Bernnard',
        affiliation: 'SUNY',
        country: 'US',
    },
    series: 'Library & Information Studies',
    title: 'The Information Literacy User’s Guide',
    abstract:
        'Good researchers have a host of tools at their disposal that make navigating today’s complex information ecosystem much more manageable. Gaining the knowledge, abilities, and self-reflection necessary to be a good researcher helps not only in academic settings, but is invaluable in any career, and throughout one’s life. The Information Literacy User’s Guide will start you on this route to success.',
    keywords: ['information literacy', 'academic libraries'],
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf'],
    contributors: [
        {
            givenName: 'Greg',
            familyName: 'Bobish',
            affiliation: 'SUNY',
            email: 'gbobish@mailinator.com',
            country: 'US',
        },
        {
            givenName: 'Daryl',
            familyName: 'Bullis',
            affiliation: 'SUNY',
            email: 'dbullis@mailinator.com',
            country: 'US',
        },
        {
            givenName: 'Jenna',
            familyName: 'Hecker',
            affiliation: 'SUNY',
            email: 'jhecker@mailinator.com',
            country: 'US',
        },
    ],
    chapters: [
        {
            title: 'Identify: Understanding Your Information Need',
            contributors: ['Deborah Bernnard'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Scope: Knowing What Is Available',
            contributors: ['Greg Bobish'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Plan: Developing Research Strategies',
            contributors: ['Daryl Bullis'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Gather: Finding What You Need',
            contributors: ['Jenna Hecker'],
            files: ['chapter4.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Internal review, round 1: recommendations completed',
                story:
                    '`dbernnard` submits through the API path to the Library & Information Studies series (editor `dbuskins`), with three co-authors. ' +
                    '`dbarnes` sends it to internal review without reviewers, assigns himself as press editor and `minoue` as a recommend-only series editor; ' +
                    '`minoue` recommends Accept. The recommendation waits for a decision.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await workflow(b, SUBMISSION, {internal: []});
                await w.participant(2, 'Press editor', 'Daniel Barnes');
                await w.participant(2, 'Series editor', 'Minoti Inoue', {recommendOnly: true});
                await w.decision('RECOMMEND_ACCEPT_INTERNAL', {as: 'minoue', inReview: 2});
                b.signOut('minoue');
            },
        ),
    ],
};
