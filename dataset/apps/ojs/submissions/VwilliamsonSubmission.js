/**
 * @file dataset/apps/ojs/submissions/VwilliamsonSubmission.js
 *
 * VwilliamsonSubmission.cy.js, submitted through the data suite's API
 * path.
 */
'use strict';
const {submitWithApi, editorial, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'vwilliamson',
        givenName: 'Valerie',
        familyName: 'Williamson',
        affiliation: 'University of Windsor',
        country: 'CA',
    },
    section: 'Articles',
    title: 'Self-Organization in Multi-Level Institutions in Networked Environments',
    abstract:
        'We compare a setting where actors individually decide whom to sanction with a setting where sanctions are only implemented when actors collectively agree that a certain actor should be sanctioned. Collective sanctioning decisions are problematic due to the difficulty of reaching consensus. However, when a decision is made collectively, perverse sanctioning (e.g. punishing high contributors) by individual actors is ruled out. Therefore, collective sanctioning decisions are likely to be in the interest of the whole group.',
    keywords: ['Self-Organization', 'Multi-Level Institutions', 'Goverance'],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Submission, declined',
                story: '`vwilliamson` submits through the API path, and `dbarnes` declines it at once, before any review: the declined submission.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await editorial(b, SUBMISSION);
                await w.decision('INITIAL_DECLINE');
            },
        ),
    ],
};
