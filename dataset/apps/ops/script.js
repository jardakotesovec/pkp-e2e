/**
 * @file dataset/apps/ops/script.js
 *
 * The OPS dataset, stage by stage, in the order of the data suite's specs
 * (cypress/tests/data/: 10-ApplicationSetup, then 60-content A–Z), so
 * every id comes out as in the dataset that suite built.
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const setup = require('./setup.js');
const ckwantes = require('./content/ckwantes.js');
const cmontgomerie = require('./content/cmontgomerie.js');
const specs = require('./content/specs.js');

module.exports = {
    init: (b) => {
        b.context = setup.CONTEXT;
    },
    stages: [
        {
            name: 'install',
            run: (b) =>
                pkp.install(b, {
                    adminEmail: 'pkpadmin@mailinator.com',
                    additionalLocales: ['fr_CA'],
                }),
        },
        {name: 'context', run: setup.context},
        {name: 'users', run: setup.users},
        {name: 'submission-groups', run: setup.submissionGroups},
        {name: 'ccorino', run: specs.ccorino},
        {name: 'ckwantes', run: ckwantes.run},
        {name: 'cmontgomerie', run: cmontgomerie.run},
        ...[
            'ddiouf',
            'dphillips',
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
        ].map((name) => ({name, run: specs[name]})),
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
