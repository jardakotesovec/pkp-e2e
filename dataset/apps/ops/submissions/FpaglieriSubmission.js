/**
 * @file dataset/apps/ops/submissions/FpaglieriSubmission.js
 *
 * FpaglieriSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {posted} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'fpaglieri',
        givenName: 'Fabio',
        familyName: 'Paglieri',
        affiliation: 'University of Rome',
        country: 'IT',
    },
    section: 'Preprints',
    title: 'Hansen & Pinto: Reason Reclaimed',
    abstract: 'None.',
};

module.exports = {stages: [posted(SUBMISSION, 'Its title holds a bare "&".')]};
