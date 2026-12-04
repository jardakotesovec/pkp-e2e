/**
 * @file dataset/apps/ojs/content/zzedd.js
 *
 * ZzeddSubmission.cy.js: with reviewer suggestions switched on, a
 * submission through the wizard's screens with nine reviewer suggestions
 * (a tenth added, edited and deleted first); sent to review, where the
 * editor adds reviewers from the suggestions and from the reviewer list:
 * new accounts, existing reviewers, existing users enrolled as reviewers.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');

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
    await b.step(`${on ? 'enable' : 'disable'} reviewer suggestions`, 'admin', async (s) => {
        const form = pkp.vueForm(await pkp.pageStateOf(b, s, 'management/settings/workflow'), 'reviewSetup');
        await pkp.submitVueForm(s, form, {reviewerSuggestionEnabled: on});
    });
}

/** The wizard's reviewer suggestion dialog: its form with the person's entries; `suggestionId` for an Edit. */
async function saveSuggestion(b, s, form, submissionId, values, suggestionId = null) {
    const url = b.api(`submissions/${submissionId}/reviewers/suggestions${suggestionId ? `/${suggestionId}` : ''}`);
    let filled = form;
    if (suggestionId) {
        const current = await s.getJson(url);
        filled = {
            ...form,
            fields: form.fields.map((f) => (f.name in current ? {...f, value: current[f.name]} : f)),
        };
    }
    return s.api(suggestionId ? 'PUT' : 'POST', url, pkp.vueFormValues(filled, values), {as: 'form', overrideAlways: true});
}

async function submit(b) {
    await reviewerSuggestions(b, true);
    await pkp.register(b, {
        username: 'zzedd',
        givenName: 'Zayan',
        familyName: 'Zedd',
        affiliation: 'Rajshahi University of Engineering and Technology',
        country: 'BD',
    });
    const {id, publicationId} = await b.step('zzedd starts a submission', 'zzedd', (s) => pkp.startSubmission(b, s, {section: 'Articles', title: TITLE}));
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
    await b.step('zzedd suggests reviewers (one added, edited and deleted first)', 'zzedd', async (s) => {
        const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'reviewerSuggestions');
        const test = await saveSuggestion(b, s, form, id, {
            givenName: {en: 'Test'},
            familyName: {en: 'Suggestion'},
            email: 'testsuggestion@mail.test',
            affiliation: {en: 'Test Affiliation'},
            suggestionReason: {en: '<p>Test suggestion reason</p>'},
        });
        await saveSuggestion(b, s, form, id, {givenName: {en: 'Testing'}, familyName: {en: 'Suggestion 01'}}, test.id);
        await s.api('DELETE', b.api(`submissions/${id}/reviewers/suggestions/${test.id}`), {}, {as: 'none'});
        for (const x of SUGGESTIONS) {
            await saveSuggestion(b, s, form, id, {
                givenName: {en: x.givenName},
                familyName: {en: x.familyName},
                email: x.email,
                affiliation: {en: x.affiliation},
                suggestionReason: {en: REASON},
            });
        }
    });
    await b.step('zzedd saves for later and submits', 'zzedd', async (s) => {
        await pkp.saveForLater(b, s, id);
        await pkp.submitSubmission(b, s, id, {wizard: true});
    });
    b.signOut('zzedd');
}

/** The enroll form's user autocomplete: the user's id for a name. */
async function enrollUserId(b, s, submissionId, reviewRoundId, name) {
    const found = await s.api(
        'POST',
        b.component(
            `grid/users/reviewer/reviewer-grid/get-users-not-assigned-as-reviewers?submissionId=${submissionId}&stageId=3&reviewRoundId=${reviewRoundId}`,
        ),
        {term: name},
        {as: 'form'},
    );
    const hit = (found.content || found).find((u) => u.label.startsWith(`${name} (`));
    if (!hit) throw new Error(`the enroll autocomplete finds no "${name}"`);
    return {userId: hit.value, userId_input: hit.label};
}

async function review(b) {
    // The spec switches the suggestions off and on again before the editor's part.
    await reviewerSuggestions(b, false);
    await reviewerSuggestions(b, true);
    const sub = await b.step('find "Transformative Impact of AI Tools…"', 'dbarnes', (s) => pkp.findSubmission(b, s, 'Zedd', TITLE));
    const id = sub.id;
    await b.step('decision external review', 'dbarnes', (s) => pkp.recordDecision(b, s, id, 'EXTERNAL_REVIEW'));
    const suggestion = async (s, email) =>
        (await s.getJson(b.api(`submissions/${id}/reviewers/suggestions?approved=false`))).items.find((x) => x.email === email).id;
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
            values: await enrollUserId(b, s, id, reviewRoundId, 'Catherine Turner'),
        }),
    );
    await add('add reviewer Aisla McCrae from the list', (s, reviewRoundId) => pkp.assignReviewer(b, s, id, {reviewRoundId, name: 'Aisla McCrae'}));
    await reviewerSuggestions(b, false);
}

module.exports = {
    stages: [
        {name: 'zzedd', run: submit},
        {name: 'zzedd-review', run: review},
    ],
};
