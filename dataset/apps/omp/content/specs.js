/**
 * @file dataset/apps/omp/content/specs.js
 *
 * The content specs that submit through the data suite's API path
 * (cypress/tests/data/60-content/<Name>Submission.cy.js), one function
 * each, in the suite's order. Afinkel and Zzedd, which go through the
 * wizard's screens, have their own files.
 */
'use strict';
const omp = require('../omp.js');
const {EDITOR, DATA, submitWithApi, workflow, publishFormat} = require('./common.js');

async function aclark(b) {
    await submitWithApi(b, 'aclark');
    await workflow(b, 'aclark', {external: ['Gonzalo Favio'], accept: true, copyeditor: 'Sarah Vogt'});
}

async function bbarnetson(b) {
    await submitWithApi(b, 'bbarnetson');
}

/** Bbeaty: through both reviews to production, where the editor adds a remotely hosted PDF format. */
async function bbeaty(b) {
    await submitWithApi(b, 'bbeaty');
    const w = await workflow(b, 'bbeaty', {
        internal: ['Aisla McCrae'],
        external: ['Al Zacharia'],
        accept: true,
        copyeditor: 'Maria Fritz',
        layoutEditor: 'Graham Cox',
    });
    await b.step('add publication format PDF (remote)', EDITOR, (s) =>
        omp.addFormat(b, s, w.id, w.publicationId, {
            name: 'PDF',
            remote: true,
            values: {
                remoteURL: 'https://file-examples-com.github.io/uploads/2017/10/file-sample_150kB.pdf',
                isbn13: '978-951-98548-9-2',
                isbn10: '951-98548-9-4',
            },
        }),
    );
}

/** Dbernnard: internal review with the press editor and a recommend-only series editor, who recommends acceptance. */
/**
 * Callan: through both reviews to production and published with a PDF
 * format whose proof is the first file the list shows. The suite then
 * unpublishes and publishes again, which leaves the book as it was:
 * left out.
 */
async function callan(b) {
    await submitWithApi(b, 'callan');
    const w = await workflow(b, 'callan', {
        internal: ['Paul Hudson'],
        external: ['Gonzalo Favio'],
        accept: true,
        copyeditor: 'Sarah Vogt',
        layoutEditor: 'Stephen Hellier',
        proofreader: 'Catherine Turner',
    });
    await publishFormat(b, w, {first: true});
}

async function dbernnard(b) {
    await submitWithApi(b, 'dbernnard');
    const w = await workflow(b, 'dbernnard', {internal: []});
    await w.participant(2, 'Press editor', 'Daniel Barnes');
    await w.participant(2, 'Series editor', 'Minoti Inoue', {recommendOnly: true});
    await w.decision('RECOMMEND_ACCEPT_INTERNAL', {as: 'minoue', inReview: 2});
    b.signOut('minoue');
}

async function dkennepohl(b) {
    await submitWithApi(b, 'dkennepohl');
    await workflow(b, 'dkennepohl', {external: ['Adela Gallego'], accept: true, copyeditor: 'Maria Fritz'});
}

/** Editorial: the editor's own submission, no author account. */
async function editorialNote(b) {
    await submitWithApi(b, 'editorial', {as: EDITOR});
}

async function fperini(b) {
    await submitWithApi(b, 'fperini');
    await workflow(b, 'fperini', {internal: []});
}

async function jbrower(b) {
    await submitWithApi(b, 'jbrower');
}

async function jlockehart(b) {
    await submitWithApi(b, 'jlockehart');
    await workflow(b, 'jlockehart', {
        internal: ['Aisla McCrae'],
        external: ['Adela Gallego', 'Gonzalo Favio'],
        reviews: [
            ['agallego', 'I recommend that the author revise this submission.'],
            ['gfavio', 'I recommend that the author resubmit this submission.'],
        ],
        accept: true,
    });
}

async function lelder(b) {
    await submitWithApi(b, 'lelder');
    await workflow(b, 'lelder', {
        internal: ['Julie Janssen', 'Paul Hudson', 'Aisla McCrae'],
        reviews: [['phudson', 'I recommend declining this submission.']],
    });
}

async function mally(b) {
    await submitWithApi(b, 'mally');
    await workflow(b, 'mally', {
        internal: ['Paul Hudson'],
        external: ['Adela Gallego', 'Al Zacharia', 'Gonzalo Favio'],
        reviews: [
            ['agallego', 'I recommend requiring revisions.'],
            ['gfavio', 'I recommend resubmitting.'],
        ],
        accept: true,
    });
}

/**
 * Mdawson: through both reviews to production and published with a PDF
 * format of six proofs, each chapter's file and the two supplementary
 * files, which the suite picks by the first 40 characters of their names.
 */
async function mdawson(b) {
    await submitWithApi(b, 'mdawson');
    const w = await workflow(b, 'mdawson', {
        internal: ['Julie Janssen'],
        external: ['Al Zacharia'],
        accept: true,
        copyeditor: 'Maria Fritz',
        layoutEditor: 'Graham Cox',
        proofreader: 'Sabine Kumar',
    });
    const d = DATA.mdawson;
    const names = [...d.chapters.map((c) => c.files[0]), ...d.files.filter((f) => typeof f !== 'string').map((f) => f.name.slice(0, 40))];
    await publishFormat(b, w, {names});
}

async function mforan(b) {
    await submitWithApi(b, 'mforan');
    await workflow(b, 'mforan', {external: []});
}

async function mpower(b) {
    await submitWithApi(b, 'mpower');
    await workflow(b, 'mpower', {
        external: ['Adela Gallego', 'Al Zacharia', 'Gonzalo Favio'],
        reviews: [['agallego', 'I recommend that the author revise this submission.']],
    });
}

async function msmith(b) {
    await submitWithApi(b, 'msmith');
    await workflow(b, 'msmith', {internal: ['Julie Janssen', 'Paul Hudson']});
}

module.exports = {
    aclark,
    bbarnetson,
    bbeaty,
    callan,
    dbernnard,
    dkennepohl,
    editorial: editorialNote,
    fperini,
    jbrower,
    jlockehart,
    lelder,
    mally,
    mdawson,
    mforan,
    mpower,
    msmith,
};
