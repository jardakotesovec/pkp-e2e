/**
 * @file dataset/apps/ojs/submissions/DsokoloffSubmission.js
 *
 * DsokoloffSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, editorial, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'dsokoloff',
        givenName: 'Domatilia',
        familyName: 'Sokoloff',
        affiliation: 'University College Cork',
        country: 'IE',
    },
    section: 'Articles',
    title: 'Developing efficacy beliefs in the classroom',
    abstract:
        'A major goal of education is to equip children with the knowledge, skills and self-belief to be confident and informed citizens - citizens who continue to see themselves as learners beyond graduation. This paper looks at the key role of nurturing efficacy beliefs in order to learn and participate in school and society. Research findings conducted within a social studies context are presented, showing how strategy instruction can enhance self-efficacy for learning. As part of this research, Creative Problem Solving (CPS) was taught to children as a means to motivate and support learning. It is shown that the use of CPS can have positive effects on self-efficacy for learning, and be a valuable framework to involve children in decision-making that leads to social action. Implications for enhancing self-efficacy and motivation to learn in the classroom are discussed.',
    keywords: ['education', 'citizenship'],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Review, round 1: reviews ready',
                story:
                    '`dsokoloff` submits through the API path. `dbarnes` sends it for review to `phudson`, `amccrae` and `agallego`; ' +
                    '`phudson` completes his review recommending Decline Submission, the other two have not responded.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await editorial(b, SUBMISSION);
                await w.decision('EXTERNAL_REVIEW');
                for (const r of ['Paul Hudson', 'Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
                await w.review('phudson', 'Decline Submission');
            },
        ),
    ],
};
