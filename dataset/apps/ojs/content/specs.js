/**
 * @file dataset/apps/ojs/content/specs.js
 *
 * The content specs that submit through the data suite's API path
 * (cypress/tests/data/60-content/<Name>Submission.cy.js), one stage each,
 * in the suite's order, each with the description of the submission it
 * makes (`ends`, `story`). Amwandenga, Vkarbasizaed and Zzedd have their
 * own files.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {submitWithApi, editorial, standardWorkflow, spec} = require('./common.js');

const ccorino = spec(
    'ccorino',
    {
        ends: 'Review, round 1: recommendations completed',
        story:
            '`ccorino` submits through the API path. `dbarnes` sends it for review without reviewers, assigns `minoue` as a recommend-only section editor ' +
            'and adds two keywords from the vocabulary; `minoue` recommends Accept. The recommendation waits for a decision.',
    },
    async (b) => {
        await submitWithApi(b, 'ccorino');
        const w = await editorial(b, 'ccorino');
        await w.decision('EXTERNAL_REVIEW');
        await w.participant(3, 'Section editor', 'Minoti Inoue', {
            recommendOnly: true,
        });
        await b.step('add keywords from the vocabulary', 'dbarnes', async (s) => {
            const form = await s.getJson(b.api(`submissions/${w.id}/publications/${w.publicationId}/_components/metadata`));
            const current = form.fields.find((f) => f.name === 'keywords').value.en || [];
            await pkp.submitVueForm(s, form, {
                keywords: {
                    en: [...current, {name: 'Professional Development'}, {name: 'Social Transformation'}],
                },
            });
        });
        await w.decision('RECOMMEND_ACCEPT', {as: 'minoue', inReview: true});
        b.signOut('minoue');
    },
);

const ckwantes = spec(
    'ckwantes',
    {
        ends: 'Copyediting',
        story:
            '`ckwantes` submits through the API path. `dbarnes` sends it for review to `amccrae` and `agallego`, accepts it before either responds ' +
            'and assigns copyeditor `mfritz`.',
    },
    async (b) => {
        await submitWithApi(b, 'ckwantes');
        await standardWorkflow(b, 'ckwantes', {
            reviewers: ['Aisla McCrae', 'Adela Gallego'],
            copyeditor: 'Maria Fritz',
        });
    },
);

const cmontgomerie = spec(
    'cmontgomerie',
    {
        ends: 'Submission',
        story: '`cmontgomerie` submits through the API path, with co-author Mark Irvine and seven keywords. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'cmontgomerie');
    },
);

const ddiouf = spec(
    'ddiouf',
    {
        ends: 'Production',
        story:
            '`ddiouf` submits through the API path. `dbarnes` sends it for review to `phudson` and `agallego`, accepts it before either responds, ' +
            'assigns copyeditor `mfritz`, sends it to Production and assigns layout editor `gcox` and proofreader `cturner`.',
    },
    async (b) => {
        await submitWithApi(b, 'ddiouf');
        await standardWorkflow(b, 'ddiouf', {
            reviewers: ['Paul Hudson', 'Adela Gallego'],
            copyeditor: 'Maria Fritz',
            layoutEditor: 'Graham Cox',
            proofreader: 'Catherine Turner',
        });
    },
);

const dphillips = spec(
    'dphillips',
    {
        ends: 'Production',
        story:
            '`dphillips` submits through the API path. `dbarnes` sends it for review to `jjanssen` and `agallego`, accepts it before either responds, ' +
            'assigns copyeditor `mfritz`, sends it to Production and assigns layout editor `gcox` (no proofreader).',
    },
    async (b) => {
        await submitWithApi(b, 'dphillips');
        await standardWorkflow(b, 'dphillips', {
            reviewers: ['Julie Janssen', 'Adela Gallego'],
            copyeditor: 'Maria Fritz',
            layoutEditor: 'Graham Cox',
        });
    },
);

const dsokoloff = spec(
    'dsokoloff',
    {
        ends: 'Review, round 1: reviews ready',
        story:
            '`dsokoloff` submits through the API path. `dbarnes` sends it for review to `phudson`, `amccrae` and `agallego`; ' +
            '`phudson` completes his review recommending Decline Submission, the other two have not responded.',
    },
    async (b) => {
        await submitWithApi(b, 'dsokoloff');
        const w = await editorial(b, 'dsokoloff');
        await w.decision('EXTERNAL_REVIEW');
        for (const r of ['Paul Hudson', 'Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
        await w.review('phudson', 'Decline Submission');
    },
);

const eostrom = spec(
    'eostrom',
    {
        ends: 'Submission',
        story: '`eostrom` submits through the API path, with co-author Frank van Laerhoven. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'eostrom');
    },
);

const fpaglieri = spec(
    'fpaglieri',
    {
        ends: 'Production',
        story:
            '`fpaglieri` submits to the Reviews section (so its editors are `dbarnes` and `minoue`) through the API path; the title holds a bare "&". ' +
            '`dbarnes` sends it for review to `jjanssen` and `agallego`, accepts it before either responds, assigns copyeditor `svogt`, ' +
            'sends it to Production and assigns layout editor `shellier` and proofreader `skumar`.',
    },
    async (b) => {
        await submitWithApi(b, 'fpaglieri');
        await standardWorkflow(b, 'fpaglieri', {
            reviewers: ['Julie Janssen', 'Adela Gallego'],
            copyeditor: 'Sarah Vogt',
            layoutEditor: 'Stephen Hellier',
            proofreader: 'Sabine Kumar',
        });
    },
);

const jnovak = spec(
    'jnovak',
    {
        ends: 'Review, round 1: reviews ready',
        story:
            '`jnovak` submits through the API path. `dbarnes` sends it for review to `amccrae` and `agallego`, and both complete their reviews: ' +
            '`amccrae` recommends Revisions Required, `agallego` Resubmit for Review. Every review is in, no decision yet.',
    },
    async (b) => {
        await submitWithApi(b, 'jnovak');
        const w = await editorial(b, 'jnovak');
        await w.decision('EXTERNAL_REVIEW');
        for (const r of ['Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
        await w.review('amccrae', 'Revisions Required');
        await w.review('agallego', 'Resubmit for Review');
    },
);

const kalkhafaji = spec(
    'kalkhafaji',
    {
        ends: 'Submission',
        story: '`kalkhafaji` submits through the API path, with co-author Margaret Morse. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'kalkhafaji');
    },
);

const lchristopher = spec(
    'lchristopher',
    {
        ends: 'Review, round 1: waiting for reviews',
        story:
            '`lchristopher` submits through the API path. `dbarnes` sends it for review to `jjanssen`, with the review type Anonymous Reviewer/Disclosed Author, ' +
            'and to `phudson`; neither has responded.',
    },
    async (b) => {
        await submitWithApi(b, 'lchristopher');
        const w = await editorial(b, 'lchristopher');
        await w.decision('EXTERNAL_REVIEW');
        await w.reviewer('Julie Janssen', {
            reviewMethod: 'Anonymous Reviewer/Disclosed Author',
        });
        await w.reviewer('Paul Hudson');
    },
);

const lkumiega = spec(
    'lkumiega',
    {
        ends: 'Review, round 1: revisions requested',
        story:
            '`lkumiega` submits through the API path. `dbarnes` sends it for review to `jjanssen`, `amccrae` and `agallego`, who all complete their reviews ' +
            '(Revisions Required, Revisions Required, Resubmit for Review); then he requests revisions that will not go to a new review round.',
    },
    async (b) => {
        await submitWithApi(b, 'lkumiega');
        const w = await editorial(b, 'lkumiega');
        await w.decision('EXTERNAL_REVIEW');
        for (const r of ['Julie Janssen', 'Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
        await w.review('jjanssen', 'Revisions Required');
        await w.review('amccrae', 'Revisions Required');
        await w.review('agallego', 'Resubmit for Review');
        // Request Revisions: "Revisions will not be subject to a new round of peer reviews."
        await w.decision('PENDING_REVISIONS', {inReview: true});
    },
);

const pdaniel = spec(
    'pdaniel',
    {
        ends: 'Submission',
        story: '`pdaniel` submits through the API path, with ten keywords. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'pdaniel');
    },
);

const rbaiyewu = spec(
    'rbaiyewu',
    {
        ends: 'Production',
        story:
            '`rbaiyewu` submits through the API path. `dbarnes` sends it for review to `phudson` and `amccrae`, accepts it before either responds, ' +
            'assigns copyeditor `svogt`, sends it to Production and assigns layout editor `shellier` (no proofreader).',
    },
    async (b) => {
        await submitWithApi(b, 'rbaiyewu');
        await standardWorkflow(b, 'rbaiyewu', {
            reviewers: ['Paul Hudson', 'Aisla McCrae'],
            copyeditor: 'Sarah Vogt',
            layoutEditor: 'Stephen Hellier',
        });
    },
);

const rrossi = spec(
    'rrossi',
    {
        ends: 'Submission',
        story: '`rrossi` submits through the API path. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'rrossi');
    },
);

const vwilliamson = spec(
    'vwilliamson',
    {
        ends: 'Submission, declined',
        story: '`vwilliamson` submits through the API path, and `dbarnes` declines it at once, before any review: the declined submission.',
    },
    async (b) => {
        await submitWithApi(b, 'vwilliamson');
        const w = await editorial(b, 'vwilliamson');
        await w.decision('INITIAL_DECLINE');
    },
);

const zwoods = spec(
    'zwoods',
    {
        ends: 'Copyediting',
        story:
            '`zwoods` submits to the Reviews section (so its editors are `dbarnes` and `minoue`) through the API path. ' +
            '`dbarnes` sends it for review to `phudson` and `amccrae`, accepts it before either responds and assigns copyeditor `svogt`.',
    },
    async (b) => {
        await submitWithApi(b, 'zwoods');
        await standardWorkflow(b, 'zwoods', {
            reviewers: ['Paul Hudson', 'Aisla McCrae'],
            copyeditor: 'Sarah Vogt',
        });
    },
);

module.exports = {
    ccorino,
    ckwantes,
    cmontgomerie,
    ddiouf,
    dphillips,
    dsokoloff,
    eostrom,
    fpaglieri,
    jnovak,
    kalkhafaji,
    lchristopher,
    lkumiega,
    pdaniel,
    rbaiyewu,
    rrossi,
    vwilliamson,
    zwoods,
};
