/**
 * @file dataset/apps/ops/content/specs.js
 *
 * The content specs that submit through the data suite's API path
 * (cypress/tests/data/60-content/<Name>Submission.cy.js), one function
 * each, in the suite's order. Ckwantes and Cmontgomerie have their own
 * files.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {EDITOR, DATA, submitWithApi, find, submitAndPost} = require('./common.js');

/** Submitted, not posted. */
async function ccorino(b) {
    await submitWithApi(b, 'ccorino');
}

/**
 * Declined. (The spec declines, reverts the decline and declines again;
 * it ends where one decline leaves it.)
 */
async function ddiouf(b) {
    await submitWithApi(b, 'ddiouf');
    const {id} = await find(b, 'Diouf', DATA.ddiouf.title);
    await b.step('decline', EDITOR, (s) => pkp.recordDecision(b, s, id, 'INITIAL_DECLINE'));
}

/** Posted. (The spec then unposts it and posts it again.) */
async function dphillips(b) {
    await submitAndPost(b, 'dphillips');
}

const posted = Object.fromEntries(
    [
        'dsokoloff',
        'eostrom',
        'fpaglieri',
        'jmwandenga',
        'jnovak',
        'kalkhafaji',
        'lchristopher',
        'lkumiega',
        'pdaniel',
        'rbaiyewu',
        'rrossi',
        'vkarbasizaed',
        'vwilliamson',
        'zwoods',
    ].map((key) => [key, (b) => submitAndPost(b, key)]),
);

module.exports = {ccorino, ddiouf, dphillips, ...posted};
