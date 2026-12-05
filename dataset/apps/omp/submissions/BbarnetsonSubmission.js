/**
 * @file dataset/apps/omp/submissions/BbarnetsonSubmission.js
 *
 * BbarnetsonSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'bbarnetson',
        givenName: 'Bob',
        familyName: 'Barnetson',
        affiliation: 'Athabasca University',
        country: 'CA',
    },
    title: 'The Political Economy of Workplace Injury in Canada',
    abstract:
        'Workplace injuries are common, avoidable, and unacceptable. The Political Economy of Workplace Injury in Canada reveals how employers and governments engage in ineffective injury prevention efforts, intervening only when necessary to maintain the standard legitimacy. Dr. Bob Barnetson sheds light on this faulty system, highlighting the way in which employers create dangerous work environments yet pour billions of dollars into compensation and treatment. Examining this dynamic clarifies the way in which production costs are passed on to workers in the form of workplace injuries.',
    keywords: ['Business & Economics', 'Political & International Studies'],
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'chapter5.pdf'],
    chapters: [
        {
            title: 'Introduction',
            contributors: ['Bob Barnetson'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Part One. Employment Relationships in Canada',
            contributors: ['Bob Barnetson'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Part Two. Preventing Workplace Injury',
            contributors: ['Bob Barnetson'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Part Three. Critique of OHS in Canada',
            contributors: ['Bob Barnetson'],
            files: ['chapter4.pdf'],
        },
        {
            title: 'Part Four. Political Economy of Preventing Workplace Injury',
            contributors: ['Bob Barnetson'],
            files: ['chapter5.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Submission',
                story: '`bbarnetson` submits through the API path, in no series (so no editor is assigned), with five chapters. Nothing more happens to it.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
            },
        ),
    ],
};
