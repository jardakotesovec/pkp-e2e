/**
 * @file dataset/apps/ojs/content/common.js
 *
 * The steps the content specs share: an author registers and submits
 * through the API path, the editor finds the submission and moves it
 * through review, copyediting and production.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const DATA = require('./data.js');

const EDITOR = 'dbarnes';

/**
 * The author registers and submits (`key`: the author's username in
 * data.js): the data suite's API path, its one file named after the title.
 */
async function submitWithApi(b, key) {
    const d = DATA[key];
    await pkp.register(b, d.author);
    await b.step(`${key} submits "${short(d.title)}"`, key, async (s) => {
        const {id} = await pkp.createSubmissionWithApi(b, s, {
            section: d.section,
            title: d.title,
            abstract: d.abstract,
            keywords: d.keywords,
            files: [{fixture: 'dummy.pdf', name: `${d.title}.pdf`, genre: 'Article Text'}],
            contributors: d.contributors || [],
        });
        await pkp.submitSubmission(b, s, id);
    });
    b.signOut(key);
}

function short(title) {
    return title.length > 40 ? `${title.slice(0, 37)}…` : title;
}

/**
 * The editor's view of one submission (`key` in data.js): it finds the
 * submission and offers the workflow verbs for it.
 */
async function editorial(b, key) {
    const d = DATA[key];
    const sub = await b.step(`find "${short(d.title)}"`, EDITOR, (s) => pkp.findSubmission(b, s, d.author.familyName, d.title));
    const id = sub.id;
    const round = (s) => pkp.lastReviewRoundId(b, s, id, 3);
    return {
        id,
        publicationId: sub.currentPublicationId,
        decision: (name, options = {}) =>
            b.step(`decision ${name.toLowerCase().replace(/_/g, ' ')}`, options.as || EDITOR, async (s) =>
                pkp.recordDecision(b, s, id, name, {
                    ...options,
                    reviewRoundId: options.inReview ? await round(s) : null,
                }),
            ),
        reviewer: (name, options = {}) =>
            b.step(`assign reviewer ${name}`, EDITOR, async (s) =>
                pkp.assignReviewer(b, s, id, {
                    reviewRoundId: await round(s),
                    name,
                    ...options,
                }),
            ),
        participant: (stageId, role, name, options = {}) =>
            b.step(`assign ${role.toLowerCase()} ${name}`, EDITOR, (s) => pkp.assignParticipant(b, s, id, stageId, {role, name, ...options})),
        review: (username, recommendation) =>
            b.step(`review: ${recommendation}`, username, async (s) => {
                await pkp.performReview(b, s, id, {recommendation});
                b.signOut(username);
            }),
    };
}

/** Send for review, the reviewers, accept, the copyeditor; then production with its layout editor and proofreader when given. */
async function standardWorkflow(b, key, {reviewers, copyeditor, layoutEditor, proofreader}) {
    const w = await editorial(b, key);
    await w.decision('EXTERNAL_REVIEW');
    for (const r of reviewers) await w.reviewer(r);
    await w.decision('ACCEPT', {inReview: true});
    await w.participant(4, 'Copyeditor', copyeditor);
    if (!layoutEditor) return w;
    await w.decision('SEND_TO_PRODUCTION');
    await w.participant(5, 'Layout Editor', layoutEditor);
    if (proofreader) await w.participant(5, 'Proofreader', proofreader);
    return w;
}

/**
 * A content spec as a stage of the script: `key` (the author's username in
 * data.js) names it, the submission it makes (author, title) is read from
 * data.js; `ends` and `story` describe it (lib/describe.js).
 */
function spec(key, {ends, story}, run) {
    const d = DATA[key];
    return {name: key, story, submission: {author: d.author.username, title: d.title, ends}, run};
}

module.exports = {EDITOR, DATA, submitWithApi, editorial, standardWorkflow, spec};
