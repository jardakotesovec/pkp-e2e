/**
 * @file dataset/apps/ojs/content/vkarbasizaed.js
 *
 * VkarbasizaedSubmission.cy.js: through production with a galley,
 * scheduled in the future issue Vol. 2 No. 1 (2015), which is published,
 * unpublished and published again; the article is taken out of it and
 * published in Vol. 1 No. 2 (2014); the future issue is unpublished and
 * Vol. 1 No. 2 (2014) made the current issue again.
 */
'use strict';
const ojs = require('../ojs.js');
const {submitWithApi, standardWorkflow} = require('./common.js');

const FUTURE = 'Vol. 2 No. 1 (2015)';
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
    await b.step(`schedule in ${FUTURE}`, 'dbarnes', (s) =>
        ojs.schedulePublication(b, s, id, publicationId, {
            versionIsMinor: false,
            assignment: 'Assign To Future Issue and Schedule Only',
            issue: FUTURE,
        }),
    );
    await b.step(`publish issue ${FUTURE}`, 'dbarnes', async (s) => ojs.publishIssue(b, s, await ojs.issueId(b, s, FUTURE, {published: false})));
    await b.step(`unpublish issue ${FUTURE}`, 'dbarnes', (s) => ojs.unpublishIssue(b, s, FUTURE));
    await b.step(`publish issue ${FUTURE} again`, 'dbarnes', async (s) => ojs.publishIssue(b, s, await ojs.issueId(b, s, FUTURE, {published: false})));
    await b.step(`remove the article from ${FUTURE}`, 'dbarnes', (s) => ojs.removeFromIssue(b, s, id, FUTURE));
    await b.step(`publish in ${BACK}`, 'dbarnes', (s) =>
        ojs.schedulePublication(b, s, id, publicationId, {
            versionIsMinor: false,
            issue: BACK,
        }),
    );
    await b.step(`unpublish issue ${FUTURE}`, 'dbarnes', (s) => ojs.unpublishIssue(b, s, FUTURE));
    await b.step(`make ${BACK} the current issue`, 'dbarnes', (s) => ojs.setCurrentIssue(b, s, BACK));
}

module.exports = {run};
