/**
 * @file dataset/apps/omp/script.js
 *
 * The OMP dataset, stage by stage, in the order of the data suite's specs
 * (cypress/tests/data/: 10-ApplicationSetup, then 60-content A–Z), so
 * every id comes out as in the dataset that suite built.
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const setup = require('./setup.js');
const afinkel = require('./content/afinkel.js');
const specs = require('./content/specs.js');
const zzedd = require('./content/zzedd.js');

const spec = (name) => ({name, run: specs[name]});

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
        {name: 'series', run: setup.series},
        spec('aclark'),
        {name: 'afinkel', run: afinkel.run},
        ...[
            'bbarnetson',
            'bbeaty',
            'callan',
            'dbernnard',
            'dkennepohl',
            'editorial',
            'fperini',
            'jbrower',
            'jlockehart',
            'lelder',
            'mally',
            'mdawson',
            'mforan',
            'mpower',
            'msmith',
        ].map(spec),
        ...zzedd.stages,
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
