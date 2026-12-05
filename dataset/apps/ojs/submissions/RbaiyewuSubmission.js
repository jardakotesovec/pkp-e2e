/**
 * @file dataset/apps/ojs/submissions/RbaiyewuSubmission.js
 *
 * RbaiyewuSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'rbaiyewu',
        givenName: 'Rana',
        familyName: 'Baiyewu',
        affiliation: 'University of Nairobi',
        country: 'KE',
    },
    section: 'Articles',
    title: 'Yam diseases and its management in Nigeria',
    abstract:
        'This review presents different diseases associated with yam and the management strategies employed in combating its menace in Nigeria. The field and storage diseases are presented, anthracnose is regarded as the most widely spread of all the field diseases, while yam mosaic virus disease is considered to cause the most severe losses in yams. Dry rot is considered as the most devastating of all the storage diseases of yam. Dry rot of yams alone causes a marked reduction in the quantity, marketable value and edible portions of tubers and those reductions are more severe in stored yams. The management strategies adopted and advocated for combating the field diseases includes the use of crop rotation, fallowing, planting of healthy material, the destruction of infected crop cultivars and the use of resistant cultivars. With regards to the storage diseases, the use of Tecto (Thiabendazole), locally made dry gins or wood ash before storage has been found to protect yam tubers against fungal infection in storage. Finally, processing of yam tubers into chips or cubes increases its shelf live for a period of between 6 months and one year.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Production',
                story:
                    '`rbaiyewu` submits through the API path. `dbarnes` sends it for review to `phudson` and `amccrae`, accepts it before either responds, ' +
                    'assigns copyeditor `svogt`, sends it to Production and assigns layout editor `shellier` (no proofreader).',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Paul Hudson', 'Aisla McCrae'],
                    copyeditor: 'Sarah Vogt',
                    layoutEditor: 'Stephen Hellier',
                });
            },
        ),
    ],
};
