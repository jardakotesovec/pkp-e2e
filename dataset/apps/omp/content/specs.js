/**
 * @file dataset/apps/omp/content/specs.js
 *
 * The content specs that submit through the data suite's API path
 * (cypress/tests/data/60-content/<Name>Submission.cy.js), one stage each,
 * in the suite's order, each with the description of the book it makes
 * (`ends`, `story`). Afinkel and Zzedd, which go through the wizard's
 * screens, have their own files.
 */
'use strict';
const omp = require('../omp.js');
const {EDITOR, DATA, submitWithApi, workflow, publishFormat, spec} = require('./common.js');

const aclark = spec(
    'aclark',
    {
        ends: 'Copyediting',
        story:
            '`aclark` submits through the API path to the Library & Information Studies series (editor `dbuskins`), three chapters, all his. ' +
            '`dbarnes` sends it straight to external review with `gfavio`, accepts it before he responds and assigns copyeditor `svogt`.',
    },
    async (b) => {
        await submitWithApi(b, 'aclark');
        await workflow(b, 'aclark', {external: ['Gonzalo Favio'], accept: true, copyeditor: 'Sarah Vogt'});
    },
);

const bbarnetson = spec(
    'bbarnetson',
    {
        ends: 'Submission',
        story: '`bbarnetson` submits through the API path, in no series (so no editor is assigned), with five chapters. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'bbarnetson');
    },
);

const bbeaty = spec(
    'bbeaty',
    {
        ends: 'Production',
        story:
            '`bbeaty` submits through the API path to the History series (editor `dbarnes`), with three co-authors who each write one of the four chapters. ' +
            '`dbarnes` sends it to internal review with `amccrae`, then to external review with `alzacharia`, accepts it before either responds, ' +
            'assigns copyeditor `mfritz`, sends it to Production with layout editor `gcox` and adds a PDF publication format hosted remotely, ' +
            'with ISBNs and no proof. Not published.',
    },
    async (b) => {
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
    },
);

/** The suite then unpublishes and publishes again, which leaves the book as it was: left out. */
const callan = spec(
    'callan',
    {
        ends: 'Done, published',
        story:
            '`callan` submits through the API path, in no series, six chapters, all hers. `dbarnes` sends it to internal review with `phudson`, ' +
            'then to external review with `gfavio`, accepts it before either responds, assigns copyeditor `svogt`, sends it to Production ' +
            'with layout editor `shellier` and proofreader `cturner`, adds a PDF publication format with one proof file, approves the format ' +
            'and the proof (open access), makes the format available and publishes the book.',
    },
    async (b) => {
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
    },
);

const dbernnard = spec(
    'dbernnard',
    {
        ends: 'Internal review, round 1: recommendations completed',
        story:
            '`dbernnard` submits through the API path to the Library & Information Studies series (editor `dbuskins`), with three co-authors. ' +
            '`dbarnes` sends it to internal review without reviewers, assigns himself as press editor and `minoue` as a recommend-only series editor; ' +
            '`minoue` recommends Accept. The recommendation waits for a decision.',
    },
    async (b) => {
        await submitWithApi(b, 'dbernnard');
        const w = await workflow(b, 'dbernnard', {internal: []});
        await w.participant(2, 'Press editor', 'Daniel Barnes');
        await w.participant(2, 'Series editor', 'Minoti Inoue', {recommendOnly: true});
        await w.decision('RECOMMEND_ACCEPT_INTERNAL', {as: 'minoue', inReview: 2});
        b.signOut('minoue');
    },
);

const dkennepohl = spec(
    'dkennepohl',
    {
        ends: 'Copyediting',
        story:
            '`dkennepohl` submits through the API path to the Education series (editor `dbarnes`), with four co-authors. ' +
            '`dbarnes` sends it straight to external review with `agallego`, accepts it before she responds and assigns copyeditor `mfritz`.',
    },
    async (b) => {
        await submitWithApi(b, 'dkennepohl');
        await workflow(b, 'dkennepohl', {external: ['Adela Gallego'], accept: true, copyeditor: 'Maria Fritz'});
    },
);

const editorial = spec(
    'editorial',
    {
        ends: 'Submission',
        story:
            'The editor\'s own submission: `dbarnes` submits it himself through the API path, one file, no series, no chapters; ' +
            'it has no author account and he is its only editor. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'editorial', {as: EDITOR});
    },
);

const fperini = spec(
    'fperini',
    {
        ends: 'Internal review, round 1: no reviewers yet',
        story:
            '`fperini` submits through the API path to the Library & Information Studies series (editor `dbuskins`), with four co-authors. ' +
            '`dbarnes` sends it to internal review and assigns no reviewer.',
    },
    async (b) => {
        await submitWithApi(b, 'fperini');
        await workflow(b, 'fperini', {internal: []});
    },
);

const jbrower = spec(
    'jbrower',
    {
        ends: 'Submission',
        story: '`jbrower` submits through the API path, in no series, with nine chapters. Nothing more happens to it.',
    },
    async (b) => {
        await submitWithApi(b, 'jbrower');
    },
);

const jlockehart = spec(
    'jlockehart',
    {
        ends: 'Copyediting',
        story:
            '`jlockehart` submits through the API path, in no series, two chapters. `dbarnes` sends it to internal review with `amccrae`, ' +
            'then to external review with `agallego` and `gfavio`, who both complete their reviews (`agallego` asks for revisions, ' +
            '`gfavio` for a resubmission); he accepts it and assigns no copyeditor.',
    },
    async (b) => {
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
    },
);

const lelder = spec(
    'lelder',
    {
        ends: 'Internal review, round 1: reviews ready',
        story:
            '`lelder` submits through the API path, in no series, with a volume editor (Heloise Emdon) and six co-authors who write ' +
            'the three chapters in pairs. `dbarnes` sends it to internal review with `jjanssen`, `phudson` and `amccrae`; ' +
            '`phudson` completes his review, recommending to decline, the other two have not responded.',
    },
    async (b) => {
        await submitWithApi(b, 'lelder');
        await workflow(b, 'lelder', {
            internal: ['Julie Janssen', 'Paul Hudson', 'Aisla McCrae'],
            reviews: [['phudson', 'I recommend declining this submission.']],
        });
    },
);

const mally = spec(
    'mally',
    {
        ends: 'Copyediting',
        story:
            '`mally` submits through the API path, in no series, with three co-authors. `dbarnes` sends it to internal review with `phudson`, ' +
            'then to external review with `agallego`, `alzacharia` and `gfavio`; `agallego` and `gfavio` complete their reviews ' +
            '(revisions, resubmission), and he accepts it and assigns no copyeditor.',
    },
    async (b) => {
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
    },
);

/**
 * The PDF format's six proofs are each chapter's file and the two
 * supplementary files, which the suite picks by the first 40 characters
 * of their names.
 */
const mdawson = spec(
    'mdawson',
    {
        ends: 'Done, published',
        story:
            '`mdawson` submits through the API path to the Psychology series (editor `dbarnes`), with two co-authors, four chapters ' +
            '(the first with its own landing page) and two supplementary files (of the kinds Table and Other). `dbarnes` sends it to internal review ' +
            'with `jjanssen`, then to external review with `alzacharia`, accepts it before either responds, assigns copyeditor `mfritz`, ' +
            'sends it to Production with layout editor `gcox` and proofreader `skumar`, adds a PDF publication format with six proof files ' +
            '(the chapters\' and the supplementary ones), approves the format and each proof (open access) and publishes the book.',
    },
    async (b) => {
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
    },
);

const mforan = spec(
    'mforan',
    {
        ends: 'Review, round 1: no reviewers yet',
        story: '`mforan` submits through the API path, in no series, three chapters. `dbarnes` sends it straight to external review and assigns no reviewer.',
    },
    async (b) => {
        await submitWithApi(b, 'mforan');
        await workflow(b, 'mforan', {external: []});
    },
);

const mpower = spec(
    'mpower',
    {
        ends: 'Review, round 1: reviews ready',
        story:
            '`mpower` submits through the API path, in no series, five chapters. `dbarnes` sends it straight to external review with `agallego`, ' +
            '`alzacharia` and `gfavio`; `agallego` completes her review (asking for revisions), the other two have not responded.',
    },
    async (b) => {
        await submitWithApi(b, 'mpower');
        await workflow(b, 'mpower', {
            external: ['Adela Gallego', 'Al Zacharia', 'Gonzalo Favio'],
            reviews: [['agallego', 'I recommend that the author revise this submission.']],
        });
    },
);

const msmith = spec(
    'msmith',
    {
        ends: 'Internal review, round 1: waiting for reviews',
        story:
            '`msmith` submits through the API path, in no series, with seven co-authors and six chapters by different contributors. ' +
            '`dbarnes` sends it to internal review with `jjanssen` and `phudson`; neither has responded.',
    },
    async (b) => {
        await submitWithApi(b, 'msmith');
        await workflow(b, 'msmith', {internal: ['Julie Janssen', 'Paul Hudson']});
    },
);

module.exports = {
    aclark,
    bbarnetson,
    bbeaty,
    callan,
    dbernnard,
    dkennepohl,
    editorial,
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
