/**
 * @file dataset/apps/omp/submissions/MpowerSubmission.js
 *
 * MpowerSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'mpower',
        givenName: 'Michael',
        familyName: 'Power',
        affiliation: 'London School of Economics',
        country: 'CA',
    },
    title: "A Designer's Log: Case Studies in Instructional Design",
    abstract:
        'Books and articles on instructional design in online learning abound but rarely do we get such a comprehensive picture of what instructional designers do, how they do it, and the problems they solve as their university changes. Power documents the emergence of an adapted instructional design model for transforming courses from single-mode to dual-mode instruction, making this designer’s log a unique contribution to the fi eld of online learning.',
    files: ['foreward.pdf', 'preface.pdf', 'cases.pdf', 'conclusion.pdf', 'bibliography.pdf'],
    chapters: [
        {
            title: 'Foreward',
            contributors: ['Michael Power'],
            files: ['foreward.pdf'],
        },
        {
            title: 'Preface',
            contributors: ['Michael Power'],
            files: ['preface.pdf'],
        },
        {
            title: 'The Case Studies',
            contributors: ['Michael Power'],
            files: ['cases.pdf'],
        },
        {
            title: 'Conclusion',
            contributors: ['Michael Power'],
            files: ['conclusion.pdf'],
        },
        {
            title: 'Bibliography',
            contributors: ['Michael Power'],
            files: ['bibliography.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Review, round 1: reviews ready',
                story:
                    '`mpower` submits through the API path, in no series, five chapters. `dbarnes` sends it straight to external review with `agallego`, ' +
                    '`alzacharia` and `gfavio`; `agallego` completes her review (asking for revisions), the other two have not responded.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {
                    external: ['Adela Gallego', 'Al Zacharia', 'Gonzalo Favio'],
                    reviews: [['agallego', 'I recommend that the author revise this submission.']],
                });
            },
        ),
    ],
};
