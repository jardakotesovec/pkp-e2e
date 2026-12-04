/**
 * @file dataset/apps/ops/script.js
 *
 * The OPS dataset, stage by stage, in the order of the data suite's specs
 * (cypress/tests/data/: 10-ApplicationSetup, then 60-content A–Z), so
 * every id comes out as in the dataset that suite built. Each stage
 * carries its `story`, and each that makes a submission its `submission`
 * (lib/describe.js; `--describe` prints them, README.md beside this file).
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
            story: 'OPS installed with English and French (Canada); the site administrator is `admin`.',
            run: (b) =>
                pkp.install(b, {
                    adminEmail: 'pkpadmin@mailinator.com',
                    additionalLocales: ['fr_CA'],
                }),
        },
        ...setup.stages,
        specs.ccorino,
        ckwantes.stage,
        cmontgomerie.stage,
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
        ].map((name) => specs[name]),
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
