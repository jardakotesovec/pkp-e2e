/**
 * @file dataset/apps/ojs/submissions/LchristopherSubmission.js
 *
 * LchristopherSubmission.cy.js, submitted through the data suite's API
 * path.
 */
'use strict';
const {submitWithApi, editorial, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'lchristopher',
        givenName: 'Leo',
        familyName: 'Christopher',
        affiliation: 'Australian National University',
        country: 'AU',
    },
    section: 'Articles',
    title: 'Sodium butyrate improves growth performance of weaned piglets during the first period after weaning',
    abstract:
        'The aim of this study was to assess the influence of long-term fat supplementation on the fatty acid profile of heavy pig adipose tissue. Fifty-four Large White barrows, averaging 25 kg LW, were randomized (matched weights) to one of three isoenergetic diets supplemented with either tallow (TA), maize oil (MO), or rapeseed oil (RO). The fats were supplement- ed at 3% as fed from 25 to 110 kg LW, and at 2.5 % from 110 kg to slaughtering. Following slaughter at about 160 kg LW, backfat samples were collected from ten animals per treatment and analyzed. Fatty acid composition of backfat close- ly reflected the fatty acid composition of the supplemented fats. The backfat of pigs fed TA had the highest saturated fatty acid content (SFA) (P&lt;0.01); those fed MO had the highest content in polyunsaturated fatty acid (PUFA) and the lowest in monounsaturated fatty acid (MUFA) content; those fed RO had the highest content of linolenic acid (C18:3) and cis 11- ecosenoic acid (C20:1). Only MO treatment had an effect on linoleic acid levels and the iodine value (IV) of backfat, result- ing in levels higher than those (IV = 70; C18:2 = 15%) accepted by the Parma Consortium for dry-cured ham. The IV and unsaturation index in both layers of subcutaneous backfat tissue differed significantly between treatments. These results show that long-term dietary supplementation with different fats changes the fatty acid profile of heavy pig adipose tissue. Supplementation with rapeseed oil increases the proportion of “healthy” fatty acids in pig fat, thereby improving the nutritional quality, however the effects on the technological quality of the fat must be carefully assessed.',
    keywords: ['pigs', 'food security'],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Review, round 1: waiting for reviews',
                story:
                    '`lchristopher` submits through the API path. `dbarnes` sends it for review to `jjanssen`, with the review type Anonymous Reviewer/Disclosed Author, ' +
                    'and to `phudson`; neither has responded.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await editorial(b, SUBMISSION);
                await w.decision('EXTERNAL_REVIEW');
                await w.reviewer('Julie Janssen', {
                    reviewMethod: 'Anonymous Reviewer/Disclosed Author',
                });
                await w.reviewer('Paul Hudson');
            },
        ),
    ],
};
