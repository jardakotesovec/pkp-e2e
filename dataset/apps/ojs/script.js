/**
 * @file dataset/apps/ojs/script.js
 *
 * The OJS dataset, stage by stage, in the order of the data suite's specs
 * (cypress/tests/data/: 10-ApplicationSetup, then 60-content A–Z), so
 * every id comes out as in the dataset that suite built. Each stage
 * carries its `story`, and each that makes a submission its `submission`
 * (lib/describe.js; `--describe` prints them, README.md beside this file).
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const setup = require('./setup.js');
const amwandenga = require('./content/amwandenga.js');
const specs = require('./content/specs.js');
const vkarbasizaed = require('./content/vkarbasizaed.js');
const zzedd = require('./content/zzedd.js');

module.exports = {
    init: (b) => {
        b.context = setup.CONTEXT;
    },
    stages: [
        {
            name: 'install',
            story: 'OJS installed with English and French (Canada); the site administrator is `admin`.',
            run: (b) =>
                pkp.install(b, {
                    adminEmail: 'pkpadmin@mailinator.com',
                    additionalLocales: ['fr_CA'],
                }),
        },
        ...setup.stages,
        ...amwandenga.stages,
        ...[
            'ccorino',
            'ckwantes',
            'cmontgomerie',
            'ddiouf',
            'dphillips',
            'dsokoloff',
            'eostrom',
            'fpaglieri',
            'jnovak',
            'kalkhafaji',
            'lchristopher',
            'lkumiega',
            'pdaniel',
            'rbaiyewu',
            'rrossi',
        ].map((name) => specs[name]),
        vkarbasizaed.stage,
        specs.vwilliamson,
        specs.zwoods,
        ...zzedd.stages,
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
