/**
 * @file dataset/apps/ojs/script.js
 *
 * The OJS dataset, stage by stage, in the order of the data suite's specs
 * (cypress/tests/data/: 10-ApplicationSetup, then 60-content A–Z), so
 * every id comes out as in the dataset that suite built.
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
            run: (b) =>
                pkp.install(b, {
                    adminEmail: 'pkpadmin@mailinator.com',
                    additionalLocales: ['fr_CA'],
                }),
        },
        {name: 'context', run: setup.context},
        {name: 'users', run: setup.users},
        {name: 'categories', run: setup.categories},
        {name: 'issues', run: setup.issues},
        {name: 'sections', run: setup.sections},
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
        ].map((name) => ({name, run: specs[name]})),
        {name: 'vkarbasizaed', run: vkarbasizaed.run},
        {name: 'vwilliamson', run: specs.vwilliamson},
        {name: 'zwoods', run: specs.zwoods},
        ...zzedd.stages,
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
