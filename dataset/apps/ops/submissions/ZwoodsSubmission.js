/**
 * @file dataset/apps/ops/submissions/ZwoodsSubmission.js
 *
 * ZwoodsSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {posted} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'zwoods',
        givenName: 'Zita',
        familyName: 'Woods',
        affiliation: 'CUNY',
        country: 'US',
    },
    section: 'Preprints',
    title: 'Finocchiaro: Arguments About Arguments',
    abstract: 'None.',
    keywords: ['education', 'citizenship'],
};

module.exports = {stages: [posted(SUBMISSION)]};
