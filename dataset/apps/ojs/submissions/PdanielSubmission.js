/**
 * @file dataset/apps/ojs/submissions/PdanielSubmission.js
 *
 * PdanielSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'pdaniel',
        givenName: 'Patricia',
        familyName: 'Daniel',
        affiliation: 'University of Wolverhampton',
        country: 'GB',
    },
    section: 'Articles',
    title: 'Towards Designing an Intercultural Curriculum: A Case Study from the Atlantic Coast of Nicaragua',
    abstract:
        'One of the challenges still to be met in the 21st century is that of genuinely embracing diversity. How can education help to overcome the barriers that continue to exist between people on the basis of language, culture and gender? This case study takes the Atlantic Coast of Nicaragua as an example of a multilingual/multiethnic region and examines how the community university URACCAN is contributing to the development of interculturality. It describes participatory research that was carried out with university staff and students with the intention of defining an intercultural curriculum and appropriate strategies for delivering such. One model used as a basis for discussions was the Model for Community Understanding from the Wales Curriculum Council, which emphasises the belonging of the individual to different communities or cultures at the same time. Factors supporting the development of an intercultural curriculum include the university’s close involvement with the ethnic communities it serves. However, ethno-linguistic power relations within the region and the country as a whole, still militate against egalitarianism within the university. The research highlights the importance of participatory pedagogy as the basis for promoting interculturality and achieving lasting social transformation.',
    keywords: [
        '21st Century',
        'Diversity',
        'Multilingual',
        'Multiethnic',
        'Participatory Pedagogy',
        'Language',
        'Culture',
        'Gender',
        'Egalitarianism',
        'Social Transformation',
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Submission',
                story: '`pdaniel` submits through the API path, with ten keywords. Nothing more happens to it.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
            },
        ),
    ],
};
