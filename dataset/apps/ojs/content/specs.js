/**
 * @file dataset/apps/ojs/content/specs.js
 *
 * The content specs that submit through the data suite's API path
 * (cypress/tests/data/60-content/<Name>Submission.cy.js), one function
 * each, in the suite's order. Amwandenga, Vkarbasizaed and Zzedd have
 * their own files.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {submitWithApi, editorial, standardWorkflow} = require('./common.js');

/** Ccorino: review with a recommend-only section editor, keywords picked from the vocabulary, her recommendation. */
async function ccorino(b) {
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
}

async function ckwantes(b) {
    await submitWithApi(b, 'ckwantes');
    await standardWorkflow(b, 'ckwantes', {
        reviewers: ['Aisla McCrae', 'Adela Gallego'],
        copyeditor: 'Maria Fritz',
    });
}

async function cmontgomerie(b) {
    await submitWithApi(b, 'cmontgomerie');
}

async function ddiouf(b) {
    await submitWithApi(b, 'ddiouf');
    await standardWorkflow(b, 'ddiouf', {
        reviewers: ['Paul Hudson', 'Adela Gallego'],
        copyeditor: 'Maria Fritz',
        layoutEditor: 'Graham Cox',
        proofreader: 'Catherine Turner',
    });
}

async function dphillips(b) {
    await submitWithApi(b, 'dphillips');
    await standardWorkflow(b, 'dphillips', {
        reviewers: ['Julie Janssen', 'Adela Gallego'],
        copyeditor: 'Maria Fritz',
        layoutEditor: 'Graham Cox',
    });
}

async function dsokoloff(b) {
    await submitWithApi(b, 'dsokoloff');
    const w = await editorial(b, 'dsokoloff');
    await w.decision('EXTERNAL_REVIEW');
    for (const r of ['Paul Hudson', 'Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
    await w.review('phudson', 'Decline Submission');
}

async function eostrom(b) {
    await submitWithApi(b, 'eostrom');
}

async function fpaglieri(b) {
    await submitWithApi(b, 'fpaglieri');
    await standardWorkflow(b, 'fpaglieri', {
        reviewers: ['Julie Janssen', 'Adela Gallego'],
        copyeditor: 'Sarah Vogt',
        layoutEditor: 'Stephen Hellier',
        proofreader: 'Sabine Kumar',
    });
}

async function jnovak(b) {
    await submitWithApi(b, 'jnovak');
    const w = await editorial(b, 'jnovak');
    await w.decision('EXTERNAL_REVIEW');
    for (const r of ['Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
    await w.review('amccrae', 'Revisions Required');
    await w.review('agallego', 'Resubmit for Review');
}

async function kalkhafaji(b) {
    await submitWithApi(b, 'kalkhafaji');
}

async function lchristopher(b) {
    await submitWithApi(b, 'lchristopher');
    const w = await editorial(b, 'lchristopher');
    await w.decision('EXTERNAL_REVIEW');
    await w.reviewer('Julie Janssen', {
        reviewMethod: 'Anonymous Reviewer/Disclosed Author',
    });
    await w.reviewer('Paul Hudson');
}

async function lkumiega(b) {
    await submitWithApi(b, 'lkumiega');
    const w = await editorial(b, 'lkumiega');
    await w.decision('EXTERNAL_REVIEW');
    for (const r of ['Julie Janssen', 'Aisla McCrae', 'Adela Gallego']) await w.reviewer(r);
    await w.review('jjanssen', 'Revisions Required');
    await w.review('amccrae', 'Revisions Required');
    await w.review('agallego', 'Resubmit for Review');
    // Request Revisions: "Revisions will not be subject to a new round of peer reviews."
    await w.decision('PENDING_REVISIONS', {inReview: true});
}

async function pdaniel(b) {
    await submitWithApi(b, 'pdaniel');
}

async function rbaiyewu(b) {
    await submitWithApi(b, 'rbaiyewu');
    await standardWorkflow(b, 'rbaiyewu', {
        reviewers: ['Paul Hudson', 'Aisla McCrae'],
        copyeditor: 'Sarah Vogt',
        layoutEditor: 'Stephen Hellier',
    });
}

async function rrossi(b) {
    await submitWithApi(b, 'rrossi');
}

async function vwilliamson(b) {
    await submitWithApi(b, 'vwilliamson');
    const w = await editorial(b, 'vwilliamson');
    await w.decision('INITIAL_DECLINE');
}

async function zwoods(b) {
    await submitWithApi(b, 'zwoods');
    await standardWorkflow(b, 'zwoods', {
        reviewers: ['Paul Hudson', 'Aisla McCrae'],
        copyeditor: 'Sarah Vogt',
    });
}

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
