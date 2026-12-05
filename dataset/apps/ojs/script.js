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
        // One file per submission, named after its spec (cypress/tests/data/60-content/<Name>Submission.cy.js),
        // in the suite's order: the order gives the submissions their IDs.
        ...[
            require('./submissions/AmwandengaSubmission.js'),
            require('./submissions/CcorinoSubmission.js'),
            require('./submissions/CkwantesSubmission.js'),
            require('./submissions/CmontgomerieSubmission.js'),
            require('./submissions/DdioufSubmission.js'),
            require('./submissions/DphillipsSubmission.js'),
            require('./submissions/DsokoloffSubmission.js'),
            require('./submissions/EostromSubmission.js'),
            require('./submissions/FpaglieriSubmission.js'),
            require('./submissions/JnovakSubmission.js'),
            require('./submissions/KalkhafajiSubmission.js'),
            require('./submissions/LchristopherSubmission.js'),
            require('./submissions/LkumiegaSubmission.js'),
            require('./submissions/PdanielSubmission.js'),
            require('./submissions/RbaiyewuSubmission.js'),
            require('./submissions/RrossiSubmission.js'),
            require('./submissions/VkarbasizaedSubmission.js'),
            require('./submissions/VwilliamsonSubmission.js'),
            require('./submissions/ZwoodsSubmission.js'),
            require('./submissions/ZzeddSubmission.js'),
        ].flatMap((submission) => submission.stages),
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
