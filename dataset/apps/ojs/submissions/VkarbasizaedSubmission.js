/**
 * @file dataset/apps/ojs/submissions/VkarbasizaedSubmission.js
 *
 * VkarbasizaedSubmission.cy.js, submitted through the data suite's API
 * path: through production with a galley, published in Vol. 1 No. 2
 * (2014). (The spec first schedules it in the future issue and publishes,
 * unpublishes and republishes that issue; it ends where this starts: the
 * article in Vol. 1 No. 2, the future issue unpublished, Vol. 1 No. 2
 * current.)
 */
'use strict';
const ojs = require('../ojs.js');
const {submitWithApi, standardWorkflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'vkarbasizaed',
        givenName: 'Vajiheh',
        familyName: 'Karbasizaed',
        affiliation: 'University of Tehran',
        country: 'IR',
    },
    section: 'Articles',
    title: 'Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran',
    abstract:
        'The antimicrobial, heavy metal resistance patterns and plasmid profiles of Coliforms (Enterobacteriacea) isolated from nosocomial infections and healthy human faeces were compared. Fifteen of the 25 isolates from nosocomial infections were identified as Escherichia coli, and remaining as Kelebsiella pneumoniae. Seventy two percent of the strains isolated from nosocomial infections possess multiple resistance to antibiotics compared to 45% of strains from healthy human faeces. The difference between minimal inhibitory concentration (MIC) values of strains from clinical cases and from faeces for four heavy metals (Hg, Cu, Pb, Cd) was not significant. However most strains isolated from hospital were more tolerant to heavy metal than those from healthy persons. There was no consistent relationship between plasmid profile group and antimicrobial resistance pattern, although a conjugative plasmid (>56.4 kb) encoding resistance to heavy metals and antibiotics was recovered from eight of the strains isolated from nosocomial infections. The results indicate multidrug-resistance coliforms as a potential cause of nosocomial infection in this region.',
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Done, published',
                story:
                    '`vkarbasizaed` submits through the API path. `dbarnes` sends it for review to `jjanssen` and `phudson`, accepts it before either responds, ' +
                    'assigns copyeditor `mfritz`, sends it to Production with layout editor `gcox` and proofreader `cturner`, adds a PDF galley ' +
                    'and publishes it in Vol. 1 No. 2 (2014): the second published article.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await standardWorkflow(b, SUBMISSION, {
                    reviewers: ['Julie Janssen', 'Paul Hudson'],
                    copyeditor: 'Maria Fritz',
                    layoutEditor: 'Graham Cox',
                    proofreader: 'Catherine Turner',
                });
                const {id, publicationId} = w;
                await b.step('add galley PDF', 'dbarnes', (s) =>
                    ojs.addGalley(b, s, id, publicationId, {
                        label: 'PDF',
                        fixture: 'dummy.pdf',
                        name: 'article.pdf',
                        genre: 'Article Text',
                    }),
                );
                await b.step('publish in Vol. 1 No. 2 (2014)', 'dbarnes', (s) =>
                    ojs.schedulePublication(b, s, id, publicationId, {
                        versionIsMinor: false,
                        issue: 'Vol. 1 No. 2 (2014)',
                    }),
                );
            },
        ),
    ],
};
