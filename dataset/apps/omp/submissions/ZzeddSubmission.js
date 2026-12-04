/**
 * @file dataset/apps/omp/submissions/ZzeddSubmission.js
 *
 * ZzeddSubmission.cy.js: with reviewer suggestions switched on, a
 * monograph through the wizard's screens with nine reviewer suggestions;
 * sent to internal review by mistake and the round cancelled, then sent
 * to external review, where the editor adds reviewers from the
 * suggestions and from the reviewer list: new accounts, existing
 * reviewers, existing users enrolled as reviewers; then the suggestions
 * are switched off.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {editorial, upload} = require('./common.js');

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

/** The suggestions in the spec's order: three people with no account, then existing users. [given, family, username, affiliation] */
const SUGGESTIONS = [
    ['Jhon', 'Doe', 'jdoe', 'Delft University of Technology'],
    ['Lisset', 'Von', 'lvon', 'Leiden University'],
    ['Rajek', 'Sharif', 'rsharif', 'Wageningen University & Research'],
    ['Adela', 'Gallego', 'agallego', 'State University of New York'],
    ['Al', 'Zacharia', 'alzacharia', 'KNUST'],
    ['Graham', 'Cox', 'gcox', 'Duke University'],
    ['Stephen', 'Hellier', 'shellier', 'University of Cape Town'],
    ['Catherine', 'Turner', 'cturner', 'Imperial College London'],
    ['Gonzalo', 'Favio', 'gfavio', 'Madrid'],
].map(([givenName, familyName, username, affiliation]) => ({givenName, familyName, username, affiliation, email: `${username}@mailinator.com`}));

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
                'The reviewer suggestions book. `admin` switches reviewer suggestions on; `zzedd` submits a monograph through the wizard, ' +
                'in no series, with one file, volume editor Nargis Parvin and nine reviewer suggestions: three people without an account ' +
                '(Jhon Doe, Lisset Von, Rajek Sharif) and six users.',
            run: async (b) => {
                await reviewerSuggestions(b, true);
                await pkp.register(b, AUTHOR);
                const {id, publicationId} = await b.step('zzedd starts a monograph', 'zzedd', (s) =>
                    pkp.startSubmission(b, s, {title: TITLE, options: {workType: 'Monograph'}}),
                );
                await b.step('zzedd uploads the file', 'zzedd', async (s) => {
                    await s.get(b.url(`en/submission?id=${id}`));
                    await pkp.uploadSubmissionFile(b, s, id, upload('foreward.pdf'));
                });
                await b.step('zzedd enters the details', 'zzedd', async (s) => {
                    await pkp.submitVueForm(s, pkp.vueForm(await pkp.wizardState(b, s, id), 'titleAbstract'), {abstract: {en: ABSTRACT}});
                });
                await b.step('zzedd adds volume editor Nargis Parvin', 'zzedd', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'contributor');
                    await pkp.addContributor(b, s, form, id, publicationId, {
                        givenName: {en: 'Nargis'},
                        familyName: {en: 'Parvin'},
                        email: 'nparvin@mailinator.com',
                        country: 'BD',
                        contributorRoles: ['Volume editor'],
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
                '`dbarnes` sends it to internal review and cancels that round, then sends it to external review and adds nine reviewers in each ' +
                'way the screen offers: `jdoe` and `lvon` as new accounts made from their suggestions, `agallego` from her suggestion, ' +
                '`alzacharia` and `gfavio` from the reviewer list, `gcox` and `shellier` enrolled as external reviewers from their suggestions, ' +
                '`rsharif` as a new account typed in, `cturner` enrolled from the user list. None has responded; the three new accounts must ' +
                'change their password. `admin` then switches reviewer suggestions off.',
            run: async (b) => {
                const w = await editorial(b, {title: TITLE, author: AUTHOR});
                const id = w.id;
                // Sent to internal review and that round cancelled: the cancelled round
                // is deleted, its decision kept (decision ids and the round's id count it).
                await w.decision('INTERNAL_REVIEW');
                await w.decision('CANCEL_INTERNAL_REVIEW_ROUND', {inReview: 2});
                await w.decision('SKIP_INTERNAL_REVIEW');
                const suggestion = (s, username) => pkp.reviewerSuggestionId(b, s, id, `${username}@mailinator.com`);
                const add = (label, fn) =>
                    b.step(label, 'dbarnes', async (s) => {
                        const reviewRoundId = await pkp.lastReviewRoundId(b, s, id, 3);
                        return fn(s, reviewRoundId);
                    });
                for (const username of ['jdoe', 'lvon']) {
                    await add(`add suggested reviewer ${username} as a new account`, async (s, reviewRoundId) =>
                        pkp.assignReviewer(b, s, id, {
                            reviewRoundId,
                            selectionType: 2,
                            reviewerSuggestionId: await suggestion(s, username),
                            values: {username},
                        }),
                    );
                }
                await add('add suggested reviewer Adela Gallego', async (s, reviewRoundId) =>
                    pkp.assignReviewer(b, s, id, {reviewRoundId, name: 'Adela Gallego', reviewerSuggestionId: await suggestion(s, 'agallego')}),
                );
                await add('add reviewer Al Zacharia from the list', (s, reviewRoundId) => pkp.assignReviewer(b, s, id, {reviewRoundId, name: 'Al Zacharia'}));
                for (const username of ['gcox', 'shellier']) {
                    await add(`enroll suggested reviewer ${username}`, async (s, reviewRoundId) =>
                        pkp.assignReviewer(b, s, id, {reviewRoundId, selectionType: 3, reviewerSuggestionId: await suggestion(s, username)}),
                    );
                }
                const rsharif = SUGGESTIONS[2];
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
                await add('add reviewer Gonzalo Favio from the list', (s, reviewRoundId) =>
                    pkp.assignReviewer(b, s, id, {reviewRoundId, name: 'Gonzalo Favio'}),
                );
                await reviewerSuggestions(b, false);
            },
        },
    ],
};
