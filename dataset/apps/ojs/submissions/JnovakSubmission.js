/**
 * @file dataset/apps/ojs/submissions/JnovakSubmission.js
 *
 * JnovakSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, editorial, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'jnovak',
        givenName: 'John',
        familyName: 'Novak',
        affiliation: 'Aalborg University',
        country: 'DK',
    },
    section: 'Articles',
    title: 'Condensing Water Availability Models to Focus on Specific Water Management Systems',
    abstract:
        'The Texas Water Availability Modeling System is routinely applied in administration of the water rights permit system, regional and statewide planning, and an expanding variety of other endeavors. Modeling water management in the 23 river basins of the state reflects about 8,000 water right permits and 3,400 reservoirs. Datasets are necessarily large and complex to provide the decision-support capabilities for which the modeling system was developed. New modeling features are being added, and the different types of applications are growing. Certain applications are enhanced by simplifying the simulation input datasets to focus on particular water management systems. A methodology is presented for developing a condensed dataset for a selected reservoir system that reflects the impacts of all the water rights and accompanying reservoirs removed from the original complete dataset. A set of streamflows is developed that represents flows available to the selected system considering the effects of all the other water rights in the river basin contained in the original complete model input dataset that are not included in the condensed dataset. The methodology is applied to develop a condensed model of the Brazos River Authority reservoir system based on modifying the Texas Water Availability Modeling System dataset for the Brazos River Basin.',
    keywords: ['water'],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Review, round 1: reviews ready',
                story:
                    '`jnovak` submits through the API path. `dbarnes` sends it for review to `amccrae` and `agallego`, and both complete their reviews: ' +
                    '`amccrae` recommends Revisions Required, `agallego` Resubmit for Review. Every review is in, no decision yet.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await editorial(b, SUBMISSION);
                await w.decision('EXTERNAL_REVIEW');
                for (const r of ['Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
                await w.review('amccrae', 'Revisions Required');
                await w.review('agallego', 'Resubmit for Review');
            },
        ),
    ],
};
