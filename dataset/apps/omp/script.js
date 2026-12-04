/**
 * @file dataset/apps/omp/script.js
 *
 * The OMP dataset, stage by stage, in the order of the data suite's specs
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
            story: 'OMP installed with English and French (Canada); the site administrator is `admin`.',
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
            require('./submissions/AclarkSubmission.js'),
            require('./submissions/AfinkelSubmission.js'),
            require('./submissions/BbarnetsonSubmission.js'),
            require('./submissions/BbeatySubmission.js'),
            require('./submissions/CallanSubmission.js'),
            require('./submissions/DbernnardSubmission.js'),
            require('./submissions/DkennepohlSubmission.js'),
            require('./submissions/EditorialSubmission.js'),
            require('./submissions/FperiniSubmission.js'),
            require('./submissions/JbrowerSubmission.js'),
            require('./submissions/JlockehartSubmission.js'),
            require('./submissions/LelderSubmission.js'),
            require('./submissions/MallySubmission.js'),
            require('./submissions/MdawsonSubmission.js'),
            require('./submissions/MforanSubmission.js'),
            require('./submissions/MpowerSubmission.js'),
            require('./submissions/MsmithSubmission.js'),
            require('./submissions/ZzeddSubmission.js'),
        ].flatMap((submission) => submission.stages),
    ],
    finish: async (b) => {
        const read = await pkp.checkJobQueue(b);
        console.log(`  (read ${read.join(' and ')})`);
    },
};
