/**
 * @file dataset/apps/omp/submissions/CallanSubmission.js
 *
 * CallanSubmission.cy.js, submitted through the data suite's API path. The
 * suite then unpublishes and publishes again, which leaves the book as it
 * was: left out.
 */
'use strict';
const {submitWithApi, workflow, publishFormat, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'callan',
        givenName: 'Chantal',
        familyName: 'Allan',
        affiliation: 'University of Southern California',
        country: 'CA',
    },
    title: 'Bomb Canada and Other Unkind Remarks in the American Media',
    abstract:
        'Canada and the United States. Two nations, one border, same continent. Anti-American sentiment in Canada is well documented, but what have Americans had to say about their northern neighbour? Allan examines how the American media has portrayed Canada, from Confederation to Obama’s election. By examining major events that have tested bilateral relations, Bomb Canada tracks the history of anti-Canadianism in the U.S. Informative, thought provoking and at times hilarious, this book reveals another layer of the complex relationship between Canada and the United States.',
    keywords: ['Canadian Studies', 'Communication & Cultural Studies', 'Political & International Studies'],
    files: ['prologue.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'epilogue.pdf'],
    chapters: [
        {
            title: 'Prologue',
            contributors: ['Chantal Allan'],
            files: ['prologue.pdf'],
        },
        {
            title: 'Chapter 1: The First Five Years: 1867-1872',
            contributors: ['Chantal Allan'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Chapter 2: Free Trade or "Freedom": 1911',
            contributors: ['Chantal Allan'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Chapter 3: Castro, Nukes & the Cold War: 1953-1968',
            contributors: ['Chantal Allan'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Chapter 4: Enter the Intellect: 1968-1984',
            contributors: ['Chantal Allan'],
            files: ['chapter4.pdf'],
        },
        {
            title: 'Epilogue',
            contributors: ['Chantal Allan'],
            files: ['epilogue.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Done, published',
                story:
                    '`callan` submits through the API path, in no series, six chapters, all hers. `dbarnes` sends it to internal review with `phudson`, ' +
                    'then to external review with `gfavio`, accepts it before either responds, assigns copyeditor `svogt`, sends it to Production ' +
                    'with layout editor `shellier` and proofreader `cturner`, adds a PDF publication format with one proof file, approves the format ' +
                    'and the proof (open access), makes the format available and publishes the book.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await workflow(b, SUBMISSION, {
                    internal: ['Paul Hudson'],
                    external: ['Gonzalo Favio'],
                    accept: true,
                    copyeditor: 'Sarah Vogt',
                    layoutEditor: 'Stephen Hellier',
                    proofreader: 'Catherine Turner',
                });
                await publishFormat(b, w, {first: true});
            },
        ),
    ],
};
