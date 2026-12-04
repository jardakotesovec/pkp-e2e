/**
 * @file dataset/apps/ojs/content/vkarbasizaed.js
 *
 * VkarbasizaedSubmission.cy.js: through production with a galley,
 * published in Vol. 1 No. 2 (2014). (The spec first schedules it in the
 * future issue and publishes, unpublishes and republishes that issue;
 * it ends where this starts: the article in Vol. 1 No. 2, the future
 * issue unpublished, Vol. 1 No. 2 current.)
 */
'use strict';
const ojs = require('../ojs.js');
const {submitWithApi, standardWorkflow} = require('./common.js');

const BACK = 'Vol. 1 No. 2 (2014)';

async function run(b) {
    await submitWithApi(b, 'vkarbasizaed');
    const w = await standardWorkflow(b, 'vkarbasizaed', {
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
    await b.step(`publish in ${BACK}`, 'dbarnes', (s) =>
        ojs.schedulePublication(b, s, id, publicationId, {
            versionIsMinor: false,
            issue: BACK,
        }),
    );
}

module.exports = {run};
