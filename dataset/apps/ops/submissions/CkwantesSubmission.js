/**
 * @file dataset/apps/ops/submissions/CkwantesSubmission.js
 *
 * CkwantesSubmission.cy.js: submission 2, made through the wizard's
 * screens (a galley, the details with two keywords, a contributor), then
 * posted by the editor.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const ops = require('../ops.js');
const {find, post} = require('./common.js');

const AUTHOR = {
    username: 'ckwantes',
    givenName: 'Catherine',
    familyName: 'Kwantes',
    affiliation: 'University of Windsor',
    country: 'CA',
};
const TITLE = 'The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence';
const ABSTRACT =
    'Archival data from an attitude survey of employees in a single multinational organization were used to examine the degree to which national culture affects the nature of job satisfaction. Responses from nine countries were compiled to create a benchmark against which nations could be individually compared. Factor analysis revealed four factors: Organizational Communication, Organizational Efficiency/Effectiveness, Organizational Support, and Personal Benefit. Comparisons of factor structures indicated that Organizational Communication exhibited the most construct equivalence, and Personal Benefit the least. The most satisfied employees were those from China, and the least satisfied from Brazil, consistent with previous findings that individuals in collectivistic nations report higher satisfaction. The research findings suggest that national cultural context exerts an effect on the nature of job satisfaction.';

module.exports = {
    stages: [
        {
            name: 'ckwantes',
            submission: {author: AUTHOR.username, title: TITLE, ends: 'Done, published'},
            story:
                'The preprint made through the wizard: `ckwantes` adds its PDF galley, two keywords and co-author Urho Kekkonen and submits; ' +
                '`dbarnes` posts it.',
            run: async (b) => {
                await pkp.register(b, AUTHOR);
                const {id, publicationId} = await b.step('ckwantes starts a submission', 'ckwantes', (s) =>
                    pkp.startSubmission(b, s, {section: 'Preprints', title: TITLE}),
                );
                await b.step('ckwantes adds the galley PDF', 'ckwantes', async (s) => {
                    await s.get(b.url(`en/submission?id=${id}`));
                    await ops.addSubmissionGalley(b, s, id, publicationId, {name: `${TITLE}.pdf`});
                });
                await b.step('ckwantes enters the details', 'ckwantes', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'titleAbstract');
                    await pkp.submitVueForm(s, form, {
                        keywords: {en: [{name: 'employees'}, {name: 'survey'}]},
                        abstract: {en: `<p>${ABSTRACT}</p>`},
                    });
                });
                // The suite types "notanemail" first, sees it refused, then types the
                // address after it; no affiliation is typed.
                await b.step('ckwantes adds contributor Urho Kekkonen', 'ckwantes', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'contributor');
                    await pkp.addContributor(b, s, form, id, publicationId, {
                        givenName: {en: 'Urho'},
                        familyName: {en: 'Kekkonen'},
                        email: 'notanemailukk@mailinator.com',
                        country: 'FI',
                        contributorRoles: ['Author'],
                    });
                });
                await b.step('ckwantes submits', 'ckwantes', (s) => pkp.submitSubmission(b, s, id, {wizard: true}));
                b.signOut('ckwantes');
                await post(b, await find(b, AUTHOR.familyName, TITLE));
            },
        },
    ],
};
