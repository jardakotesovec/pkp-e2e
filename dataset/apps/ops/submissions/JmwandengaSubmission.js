/**
 * @file dataset/apps/ops/submissions/JmwandengaSubmission.js
 *
 * JmwandengaSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {posted} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'jmwandenga',
        givenName: 'John',
        familyName: 'Mwandenga',
        affiliation: 'University of Cape Town',
        country: 'ZA',
    },
    section: 'Preprints',
    title: 'Signalling Theory Dividends: A Review Of The Literature And Empirical Evidence',
    abstract:
        'The signaling theory suggests that dividends signal future prospects of a firm. However, recent empirical evidence from the US and the Uk does not offer a conclusive evidence on this issue. There are conflicting policy implications among financial economists so much that there is no practical dividend policy guidance to management, existing and potential investors in shareholding. Since corporate investment, financing and distribution decisions are a continuous function of management, the dividend decisions seem to rely on intuitive evaluation.',
};

module.exports = {stages: [posted(SUBMISSION)]};
