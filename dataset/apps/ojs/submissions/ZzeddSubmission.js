/**
 * @file dataset/apps/ojs/submissions/ZzeddSubmission.js
 *
 * ZzeddSubmission.cy.js: with reviewer suggestions switched on, a
 * submission through the wizard's screens with nine reviewer suggestions;
 * sent to review, where the editor adds reviewers from the suggestions and
 * from the reviewer list: new accounts, existing reviewers, existing users
 * enrolled as reviewers; then the suggestions are switched off.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');

const AUTHOR = {
    username: 'zzedd',
    givenName: 'Zayan',
    familyName: 'Zedd',
    affiliation: 'Rajshahi University of Engineering and Technology',
    country: 'BD',
};
const TITLE = 'Transformative Impact of AI Tools on Modern Education: Opportunities, Challenges, and Future Directions';
const ABSTRACT =
    '<p>The integration of artificial intelligence (AI) tools into educational systems is reshaping pedagogical practices, offering unprecedented opportunities for personalized learning, administrative efficiency, and scalable access to quality education. This study examines the multifaceted impact of AI technologies—such as adaptive learning platforms, automated grading systems, and natural language processing (NLP)-driven tutoring tools—on students, educators, and institutions. By analyzing current applications and case studies, we highlight AI’s capacity to tailor instruction to individual learner needs, reduce educators’ administrative burdens, and provide real-time feedback. Emerging evidence suggests that AI-enhanced tools like virtual tutors and chatbots can bridge gaps in resource-limited settings, fostering inclusivity and engagement.</p>';
const REASON = '<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>';

/** The suggestions in the spec's order: three people with no account, then existing users. */
const SUGGESTIONS = [
    {
        givenName: 'Jhon',
        familyName: 'Doe',
        email: 'jdoe@mailinator.com',
        affiliation: 'Delft University of Technology',
        username: 'jdoe',
    },
    {
        givenName: 'Lisset',
        familyName: 'Von',
        email: 'lvon@mailinator.com',
        affiliation: 'Leiden University',
        username: 'lvon',
    },
    {
        givenName: 'Rajek',
        familyName: 'Sharif',
        email: 'rsharif@mailinator.com',
        affiliation: 'Wageningen University & Research',
        username: 'rsharif',
    },
    {
        givenName: 'Julie',
        familyName: 'Janssen',
        email: 'jjanssen@mailinator.com',
        affiliation: 'Utrecht University',
    },
    {
        givenName: 'Paul',
        familyName: 'Hudson',
        email: 'phudson@mailinator.com',
        affiliation: 'McGill University',
    },
    {
        givenName: 'Sabine',
        familyName: 'Kumar',
        email: 'skumar@mailinator.com',
        affiliation: 'National University of Singapore',
    },
    {
        givenName: 'Stephen',
        familyName: 'Hellier',
        email: 'shellier@mailinator.com',
        affiliation: 'University of Cape Town',
    },
    {
        givenName: 'Catherine',
        familyName: 'Turner',
        email: 'cturner@mailinator.com',
        affiliation: 'Imperial College London',
    },
    {
        givenName: 'Aisla',
        familyName: 'McCrae',
        email: 'amccrae@mailinator.com',
        affiliation: 'University of Manitoba',
    },
];

/** Workflow settings → Review → Setup: the reviewer suggestions switch. */
async function reviewerSuggestions(b, on) {
    await b.step(`${on ? 'enable' : 'disable'} reviewer suggestions`, 'admin', (s) => pkp.setReviewerSuggestions(b, s, on));
}

module.exports = {
    stages: [
        {
            name: 'zzedd',
            submission: {author: AUTHOR.username, title: TITLE, ends: 'Review, round 1: waiting for reviews'},
            story:
                'The reviewer suggestions submission. `admin` switches reviewer suggestions on; `zzedd` submits through the wizard with co-author ' +
                'Nargis Parvin and nine reviewer suggestions: three people without an account (Jhon Doe, Lisset Von, Rajek Sharif) and six users.',
            run: async (b) => {
                await reviewerSuggestions(b, true);
                await pkp.register(b, AUTHOR);
                const {id, publicationId} = await b.step('zzedd starts a submission', 'zzedd', (s) =>
                    pkp.startSubmission(b, s, {section: 'Articles', title: TITLE}),
                );
                await b.step('zzedd uploads the file', 'zzedd', async (s) => {
                    await s.get(b.url(`en/submission?id=${id}`));
                    await pkp.uploadSubmissionFile(b, s, id, {
                        fixture: 'dummy.pdf',
                        name: `${TITLE}.pdf`,
                        genre: 'Article Text',
                    });
                });
                await b.step('zzedd enters the details', 'zzedd', async (s) => {
                    await pkp.submitVueForm(s, pkp.vueForm(await pkp.wizardState(b, s, id), 'titleAbstract'), {abstract: {en: ABSTRACT}});
                });
                await b.step('zzedd adds contributor Nargis Parvin', 'zzedd', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'contributor');
                    await pkp.addContributor(b, s, form, id, publicationId, {
                        givenName: {en: 'Nargis'},
                        familyName: {en: 'Parvin'},
                        email: 'nparvin@mailinator.com',
                        country: 'BD',
                        contributorRoles: ['Author'],
                    });
                });
                await b.step('zzedd suggests 9 reviewers', 'zzedd', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'reviewerSuggestions');
                    for (const x of SUGGESTIONS) {
                        await pkp.saveReviewerSuggestion(b, s, form, id, {
                            givenName: {en: x.givenName},
                            familyName: {en: x.familyName},
                            email: x.email,
                            affiliation: {en: x.affiliation},
                            suggestionReason: {en: REASON},
                        });
                    }
                });
                await b.step('zzedd submits', 'zzedd', (s) => pkp.submitSubmission(b, s, id, {wizard: true}));
                b.signOut('zzedd');
            },
        },
        {
            name: 'zzedd-review',
            story:
                '`dbarnes` sends it for review and adds nine reviewers in each way the screen offers: `jdoe` and `lvon` as new accounts made from ' +
                'their suggestions, `jjanssen` from her suggestion, `phudson` and `amccrae` from the reviewer list, `skumar` and `shellier` ' +
                'enrolled as reviewers from their suggestions, `rsharif` as a new account typed in, `cturner` enrolled from the user list. ' +
                'None has responded; the three new accounts must change their password. `admin` then switches reviewer suggestions off.',
            run: async (b) => {
                const sub = await b.step('find "Transformative Impact of AI Tools…"', 'dbarnes', (s) => pkp.findSubmission(b, s, 'Zedd', TITLE));
                const id = sub.id;
                await b.step('decision external review', 'dbarnes', (s) => pkp.recordDecision(b, s, id, 'EXTERNAL_REVIEW'));
                const suggestion = (s, email) => pkp.reviewerSuggestionId(b, s, id, email);
                const add = (label, fn) =>
                    b.step(label, 'dbarnes', async (s) => {
                        const reviewRoundId = await pkp.lastReviewRoundId(b, s, id, 3);
                        return fn(s, reviewRoundId);
                    });
                const [jdoe, lvon, rsharif] = SUGGESTIONS;
                for (const x of [jdoe, lvon]) {
                    await add(`add suggested reviewer ${x.givenName} ${x.familyName} as a new account`, async (s, reviewRoundId) =>
                        pkp.assignReviewer(b, s, id, {
                            reviewRoundId,
                            selectionType: 2,
                            reviewerSuggestionId: await suggestion(s, x.email),
                            values: {username: x.username},
                        }),
                    );
                }
                await add('add suggested reviewer Julie Janssen', async (s, reviewRoundId) =>
                    pkp.assignReviewer(b, s, id, {
                        reviewRoundId,
                        name: 'Julie Janssen',
                        reviewerSuggestionId: await suggestion(s, 'jjanssen@mailinator.com'),
                    }),
                );
                await add('add reviewer Paul Hudson from the list', (s, reviewRoundId) => pkp.assignReviewer(b, s, id, {reviewRoundId, name: 'Paul Hudson'}));
                for (const x of ['skumar@mailinator.com', 'shellier@mailinator.com']) {
                    await add(`enroll suggested reviewer ${x.split('@')[0]}`, async (s, reviewRoundId) =>
                        pkp.assignReviewer(b, s, id, {
                            reviewRoundId,
                            selectionType: 3,
                            reviewerSuggestionId: await suggestion(s, x),
                        }),
                    );
                }
                await add('create reviewer Rajek Sharif from the list', (s, reviewRoundId) =>
                    pkp.assignReviewer(b, s, id, {
                        reviewRoundId,
                        selectionType: 2,
                        values: {
                            'givenName[en]': rsharif.givenName,
                            'familyName[en]': rsharif.familyName,
                            username: rsharif.username,
                            email: rsharif.email,
                            'affiliation[en]': rsharif.affiliation,
                        },
                    }),
                );
                await add('enroll reviewer Catherine Turner from the list', async (s, reviewRoundId) =>
                    pkp.assignReviewer(b, s, id, {
                        reviewRoundId,
                        selectionType: 3,
                        values: await pkp.enrollUserId(b, s, id, reviewRoundId, 'Catherine Turner'),
                    }),
                );
                await add('add reviewer Aisla McCrae from the list', (s, reviewRoundId) => pkp.assignReviewer(b, s, id, {reviewRoundId, name: 'Aisla McCrae'}));
                await reviewerSuggestions(b, false);
            },
        },
    ],
};
