/**
 * @file dataset/apps/omp/submissions/JlockehartSubmission.js
 *
 * JlockehartSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'jlockehart',
        givenName: 'Jonathan',
        familyName: 'Locke Hart',
        affiliation: 'University of Alberta',
        country: 'CA',
    },
    title: 'Dreamwork',
    abstract:
        'Dreamwork is a poetic exploration of the then and there, here and now, of landscapes and inscapes over time. It is part of a poetry series on dream and its relation to actuality. The poems explore past, present, and future in different places from Canada through New Jersey, New York and New England to England and Europe, part of the speaker’s journey. A typology of home and displacement, of natural beauty and industrial scars unfolds in the movement of the book.',
    files: ['intro.pdf', 'poems.pdf'],
    chapters: [
        {
            title: 'Introduction',
            contributors: ['Jonathan Locke Hart'],
            files: ['intro.pdf'],
        },
        {
            title: 'Poems',
            contributors: ['Jonathan Locke Hart'],
            files: ['poems.pdf'],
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
                    '`jlockehart` submits through the API path, in no series, two chapters. `dbarnes` sends it to internal review with `amccrae`, ' +
                    'then to external review with `agallego` and `gfavio`, who both complete their reviews (`agallego` asks for revisions, ' +
                    '`gfavio` for a resubmission); he accepts it and assigns no copyeditor.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await workflow(b, SUBMISSION, {
                    internal: ['Aisla McCrae'],
                    external: ['Adela Gallego', 'Gonzalo Favio'],
                    reviews: [
                        ['agallego', 'I recommend that the author revise this submission.'],
                        ['gfavio', 'I recommend that the author resubmit this submission.'],
                    ],
                    accept: true,
                });
            },
        ),
    ],
};
