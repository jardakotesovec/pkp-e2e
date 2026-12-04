/**
 * @file dataset/apps/ops/content/specs.js
 *
 * The content specs that submit through the data suite's API path
 * (cypress/tests/data/60-content/<Name>Submission.cy.js), one stage each,
 * in the suite's order, each with the description of the preprint it
 * makes (`ends`, `story`). Ckwantes and Cmontgomerie have their own files.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {and} = require('../../../lib/describe.js');
const {EDITOR, DATA, submitWithApi, find, submitAndPost, spec} = require('./common.js');

const ccorino = spec(
    'ccorino',
    {
        ends: 'Production',
        story: '`ccorino` submits through the API path, with its PDF galley; nobody posts it. The preprint waiting to be posted.',
    },
    async (b) => {
        await submitWithApi(b, 'ccorino');
    },
);

/** The spec declines, reverts the decline and declines again; it ends where one decline leaves it. */
const ddiouf = spec(
    'ddiouf',
    {
        ends: 'Production, declined',
        story: '`ddiouf` submits through the API path, and `dbarnes` declines it: the declined preprint.',
    },
    async (b) => {
        await submitWithApi(b, 'ddiouf');
        const {id} = await find(b, 'Diouf', DATA.ddiouf.title);
        await b.step('decline', EDITOR, (s) => pkp.recordDecision(b, s, id, 'INITIAL_DECLINE'));
    },
);

/**
 * A spec of the usual shape: the author submits through the API path,
 * with the co-authors data.js gives, and the editor posts the preprint.
 * `note`: what else sets it apart.
 */
function posted(key, note = '') {
    const d = DATA[key];
    const coAuthors = (d.contributors || []).map((c) => `${c.givenName} ${c.familyName}`);
    return spec(
        key,
        {
            ends: 'Done, published',
            story:
                `\`${key}\` submits through the API path${coAuthors.length ? `, with co-author ${and(coAuthors)}` : ''}, ` +
                `and \`${EDITOR}\` posts it.${note ? ` ${note}` : ''}`,
        },
        (b) => submitAndPost(b, key),
    );
}

module.exports = {
    ccorino,
    ddiouf,
    // The spec then unposts it and posts it again.
    dphillips: posted('dphillips'),
    dsokoloff: posted('dsokoloff'),
    eostrom: posted('eostrom', 'Its title is that of `dsokoloff`\'s preprint, as in the Cypress data suite, so two preprints share a title.'),
    fpaglieri: posted('fpaglieri', 'Its title holds a bare "&".'),
    jmwandenga: posted('jmwandenga'),
    jnovak: posted('jnovak'),
    kalkhafaji: posted('kalkhafaji'),
    lchristopher: posted('lchristopher'),
    lkumiega: posted('lkumiega'),
    pdaniel: posted('pdaniel', 'It has ten keywords.'),
    rbaiyewu: posted('rbaiyewu'),
    rrossi: posted('rrossi'),
    vkarbasizaed: posted('vkarbasizaed'),
    vwilliamson: posted('vwilliamson'),
    zwoods: posted('zwoods'),
};
