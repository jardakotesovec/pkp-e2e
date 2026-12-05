/**
 * @file dataset/apps/omp/submissions/AclarkSubmission.js
 *
 * AclarkSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'aclark',
        givenName: 'Arthur',
        familyName: 'Clark',
        affiliation: 'University of Calgary',
        country: 'CA',
    },
    series: 'Library & Information Studies',
    title: 'The ABCs of Human Survival: A Paradigm for Global Citizenship',
    abstract:
        'The ABCs of Human Survival examines the effect of militant nationalism and the lawlessness of powerful states on the well-being of individuals and local communities―and the essential role of global citizenship within that dynamic. Based on the analysis of world events, Dr. Arthur Clark presents militant nationalism as a pathological pattern of thinking that threatens our security, while emphasizing effective democracy and international law as indispensable frameworks for human protection.',
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
    chapters: [
        {
            title: 'Choosing the Future',
            contributors: ['Arthur Clark'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Axioms',
            contributors: ['Arthur Clark'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Paradigm Shift',
            contributors: ['Arthur Clark'],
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
                    '`aclark` submits through the API path to the Library & Information Studies series (editor `dbuskins`), three chapters, all his. ' +
                    '`dbarnes` sends it straight to external review with `gfavio`, accepts it before he responds and assigns copyeditor `svogt`.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {external: ['Gonzalo Favio'], accept: true, copyeditor: 'Sarah Vogt'});
            },
        ),
    ],
};
