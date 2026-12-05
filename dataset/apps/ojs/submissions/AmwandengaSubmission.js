/**
 * @file dataset/apps/ojs/submissions/AmwandengaSubmission.js
 *
 * AmwandengaSubmission.cy.js: submission 1, made through the wizard's
 * screens, reviewed, accepted, published in Vol. 1 No. 2, and a second
 * version, published and unpublished again.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const ojs = require('../ojs.js');

const AUTHOR = {
    username: 'amwandenga',
    givenName: 'Alan',
    familyName: 'Mwandenga',
    affiliation: 'University of Cape Town',
    country: 'ZA',
};
const TITLE = 'Signalling Theory Dividends: A Review Of The Literature And Empirical Evidence';
const ABSTRACT =
    'The signaling theory suggests that dividends signal future prospects of a firm. However, recent empirical evidence from the US and the Uk does not offer a conclusive evidence on this issue. There are conflicting policy implications among financial economists so much that there is no practical dividend policy guidance to management, existing and potential investors in shareholding. Since corporate investment, financing and distribution decisions are a continuous function of management, the dividend decisions seem to rely on intuitive evaluation.';

const FILES = [
    {fixture: 'dummy.pdf', name: `${TITLE}.pdf`, genre: 'Article Text'},
    {
        fixture: 'dummy.odt',
        name: 'structured-interview-guide.odt',
        genre: 'Other',
    },
    {
        fixture: 'dummy.ods',
        name: 'response-evaluation-all-team-members-draft-after-edits-final-version-final.ods',
        genre: 'Data Set',
    },
    // dummy.xlsx under a .pdf name: the browser types an upload by its name
    {
        fixture: 'dummy.xlsx',
        name: 'signalling-theory-dataset.pdf',
        genre: 'Data Set',
    },
    {
        fixture: 'dummy.docx',
        name: 'author-disclosure-form.docx',
        genre: 'Other',
    },
];

/** The submission, as the editor finds it. */
async function submission(b) {
    const s = await b.as('dbarnes');
    const sub = await pkp.findSubmission(b, s, 'Mwandenga', 'Signalling Theory Dividends');
    return {id: sub.id, publicationId: sub.currentPublicationId};
}

module.exports = {
    stages: [
        {
            name: 'amwandenga',
            submission: {author: AUTHOR.username, title: TITLE, ends: 'Done, published (2 versions)'},
            story:
                'The fullest submission: published, with a second, unpublished version. `amwandenga` submits through the wizard with five files ' +
                '(article text, data sets, other files) and co-author Amina Mansour.',
            run: async (b) => {
                await pkp.register(b, AUTHOR);
                const sub = await b.step('amwandenga starts a submission', 'amwandenga', (s) => pkp.startSubmission(b, s, {section: 'Articles', title: TITLE}));
                const {id, publicationId} = sub;
                await b.step('amwandenga uploads 5 files', 'amwandenga', async (s) => {
                    await s.get(b.url(`en/submission?id=${id}`));
                    for (const f of FILES) await pkp.uploadSubmissionFile(b, s, id, f);
                });
                await b.step('amwandenga enters the details', 'amwandenga', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'titleAbstract');
                    await pkp.submitVueForm(s, form, {
                        abstract: {en: `<p>${ABSTRACT}</p>`},
                    });
                });
                await b.step('amwandenga adds contributor Amina Mansour', 'amwandenga', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'contributor');
                    await pkp.addContributor(b, s, form, id, publicationId, {
                        givenName: {en: 'Amina'},
                        familyName: {en: 'Mansour'},
                        email: 'notanemailamansour@mailinator.com',
                        country: 'BB',
                        contributorRoles: ['Author'],
                    });
                });
                await b.step('amwandenga submits', 'amwandenga', (s) => pkp.submitSubmission(b, s, id, {wizard: true}));
                b.signOut('amwandenga');
            },
        },
        {
            name: 'amwandenga-review',
            story:
                '`dbarnes` sends it for review to `jjanssen`, `amccrae` and `agallego` and accepts it before any of them responds; ' +
                'he assigns copyeditor `svogt`, sends it to Production and assigns layout editor `shellier` and proofreader `skumar`.',
            // Review, acceptance, copyediting and production assignments.
            run: async (b) => {
                const {id} = await b.step('find the submission', 'dbarnes', () => submission(b));
                await b.step('send for review', 'dbarnes', (s) => pkp.recordDecision(b, s, id, 'EXTERNAL_REVIEW'));
                const round = await b.step('find the review round', 'dbarnes', (s) => pkp.lastReviewRoundId(b, s, id, 3));
                for (const name of ['Julie Janssen', 'Aisla McCrae', 'Adela Gallego']) {
                    await b.step(`assign reviewer ${name}`, 'dbarnes', (s) => pkp.assignReviewer(b, s, id, {reviewRoundId: round, name}));
                }
                await b.step('accept', 'dbarnes', (s) => pkp.recordDecision(b, s, id, 'ACCEPT', {reviewRoundId: round}));
                await b.step('assign copyeditor Sarah Vogt', 'dbarnes', (s) =>
                    pkp.assignParticipant(b, s, id, 4, {
                        role: 'Copyeditor',
                        name: 'Sarah Vogt',
                    }),
                );
                await b.step('send to production', 'dbarnes', (s) => pkp.recordDecision(b, s, id, 'SEND_TO_PRODUCTION'));
                await b.step('assign layout editor Stephen Hellier', 'dbarnes', (s) =>
                    pkp.assignParticipant(b, s, id, 5, {
                        role: 'Layout Editor',
                        name: 'Stephen Hellier',
                    }),
                );
                await b.step('assign proofreader Sabine Kumar', 'dbarnes', (s) =>
                    pkp.assignParticipant(b, s, id, 5, {
                        role: 'Proofreader',
                        name: 'Sabine Kumar',
                    }),
                );
            },
        },
        {
            name: 'amwandenga-edit',
            story:
                'He edits the publication: the title becomes prefix "The", title "Signalling Theory Dividends" and a subtitle; two keywords, ' +
                'pages 71-98 and a URL path; a second author, Nicolas Riouf; a PDF galley.',
            // The editor edits the publication: title and abstract, keywords, license, issue settings, a contributor, a galley.
            run: async (b) => {
                const {id, publicationId} = await b.step('find the submission', 'dbarnes', () => submission(b));
                await b.step('edit title and abstract', 'dbarnes', (s) =>
                    pkp.savePublicationForm(b, s, id, publicationId, 'titleAbstract', {
                        prefix: {en: 'The'},
                        title: {en: 'Signalling Theory Dividends'},
                        subtitle: {en: 'A Review Of The Literature And Empirical Evidence'},
                        abstract: {en: `<p>${ABSTRACT}</p>`},
                    }),
                );
                await b.step('add keywords', 'dbarnes', (s) =>
                    pkp.savePublicationForm(b, s, id, publicationId, 'metadata', {
                        keywords: {
                            en: [{name: 'Professional Development'}, {name: 'Social Transformation'}],
                        },
                    }),
                );
                await b.step('save permissions and disclosure', 'dbarnes', (s) => pkp.savePublicationForm(b, s, id, publicationId, 'permissionDisclosure'));
                await b.step('set pages and url path, no issue', 'dbarnes', (s) =>
                    ojs.savePublicationIssue(b, s, id, publicationId, {
                        assignment: "Don't Assign To An Issue",
                        changes: {pages: '71-98', urlPath: 'mwandenga-signalling-theory'},
                    }),
                );
                await b.step('add contributor Nicolas Riouf', 'dbarnes', async (s) => {
                    const form = pkp.vueForm(await pkp.pageStateOf(b, s, `dashboard/editorial?workflowSubmissionId=${id}`), 'contributor');
                    await pkp.addContributor(b, s, form, id, publicationId, {
                        givenName: {en: 'Nicolas'},
                        familyName: {en: 'Riouf'},
                        email: 'nriouf@mailinator.com',
                        country: 'ZA',
                        contributorRoles: ['Author'],
                    });
                });
                await b.step('add galley PDF', 'dbarnes', (s) =>
                    ojs.addGalley(b, s, id, publicationId, {
                        label: 'PDF',
                        fixture: 'dummy.pdf',
                        name: 'article.pdf',
                        genre: 'Article Text',
                    }),
                );
            },
        },
        {
            name: 'amwandenga-author',
            story: 'He lets `amwandenga` change the metadata.',
            // The Edit of the author's assignment.
            run: async (b) => {
                const {id} = await b.step('find the submission', 'dbarnes', () => submission(b));
                await b.step('let Alan Mwandenga change the metadata', 'dbarnes', async (s) => {
                    const assignmentId = await pkp.stageAssignmentId(b, s, id, 5, 'Alan Mwandenga');
                    await pkp.assignParticipant(b, s, id, 5, {
                        assignmentId,
                        canChangeMetadata: true,
                    });
                });
            },
        },
        {
            name: 'amwandenga-publish',
            story: 'He publishes it in Vol. 1 No. 2 (2014).',
            run: async (b) => {
                const {id, publicationId} = await b.step('find the submission', 'dbarnes', () => submission(b));
                await b.step('publish in Vol. 1 No. 2 (2014)', 'dbarnes', (s) =>
                    ojs.schedulePublication(b, s, id, publicationId, {
                        versionIsMinor: false,
                        issue: 'Vol. 1 No. 2 (2014)',
                    }),
                );
            },
        },
        {
            name: 'amwandenga-version',
            story:
                'He makes version 2 (a minor version), retitled "The Signalling Theory Dividends Version 2", the author renamed "Mwandenga Version 2", ' +
                'the galley relabelled "PDF Version 2"; he publishes it and unpublishes it again, so version 1 stays the published one.',
            // Version 1.1: new title, contributor name, galley, url path; published, then unpublished.
            run: async (b) => {
                const {id, publicationId} = await b.step('find the submission', 'dbarnes', () => submission(b));
                const v2 = await b.step('create a new version', 'dbarnes', (s) => pkp.createVersion(b, s, id, publicationId, {versionIsMinor: true}));
                await b.step('retitle version 2', 'dbarnes', (s) =>
                    pkp.savePublicationForm(b, s, id, v2.id, 'titleAbstract', {
                        title: {en: 'The Signalling Theory Dividends Version 2'},
                    }),
                );
                await b.step('rename Alan Mwandenga in version 2', 'dbarnes', async (s) => {
                    const form = pkp.vueForm(await pkp.pageStateOf(b, s, `dashboard/editorial?workflowSubmissionId=${id}`), 'contributor');
                    const alan = v2.authors.find((a) => a.fullName === 'Alan Mwandenga');
                    await pkp.editContributor(b, s, form, id, v2.id, alan.id, {
                        familyName: {en: 'Mwandenga Version 2'},
                    });
                });
                await b.step('edit the galley of version 2', 'dbarnes', async (s) => {
                    const galley = (await ojs.publicationGalleys(b, s, id, v2.id)).find((g) => g.label === 'PDF');
                    await ojs.editGalley(b, s, id, v2.id, galley.id, {
                        label: 'PDF Version 2',
                        urlPath: 'pdf',
                    });
                });
                await b.step('set the url path of version 2', 'dbarnes', (s) =>
                    ojs.savePublicationIssue(b, s, id, v2.id, {
                        assignment: 'Assign To Current/Back Issue',
                        issue: 'Vol. 1 No. 2 (2014)',
                        changes: {urlPath: 'mwandenga'},
                    }),
                );
                // Published and unpublished again: that leaves the version "Unpublished"
                // (status 1, with a publication date) rather than never published.
                await b.step('publish version 2', 'dbarnes', (s) =>
                    ojs.schedulePublication(b, s, id, v2.id, {
                        versionIsMinor: true,
                        issue: 'Vol. 1 No. 2 (2014)',
                    }),
                );
                await b.step('unpublish version 2', 'dbarnes', (s) => pkp.unpublish(b, s, id, v2.id));
            },
        },
        {
            name: 'amwandenga-permissions',
            story: 'Last, `sberardo` becomes recommend-only, without the right to edit the metadata.',
            run: async (b) => {
                const {id} = await b.step('find the submission', 'dbarnes', () => submission(b));
                await b.step('make Stephanie Berardo recommend-only, no metadata edits', 'dbarnes', async (s) => {
                    const assignmentId = await pkp.stageAssignmentId(b, s, id, 5, 'Stephanie Berardo');
                    await pkp.assignParticipant(b, s, id, 5, {
                        assignmentId,
                        recommendOnly: true,
                        canChangeMetadata: false,
                    });
                });
            },
        },
    ],
};
