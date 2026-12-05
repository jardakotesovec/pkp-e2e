/**
 * @file dataset/apps/omp/submissions/AfinkelSubmission.js
 *
 * AfinkelSubmission.cy.js: an edited volume through the wizard's screens
 * (work type, files, details, volume editors and chapter authors,
 * chapters), then sent to external review with two reviewers, one of
 * them by the anonymous-reviewer/disclosed-author method.
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const omp = require('../omp.js');
const {editorial, upload} = require('./common.js');

const AUTHOR = {
    username: 'afinkel',
    givenName: 'Alvin',
    familyName: 'Finkel',
    affiliation: 'Athabasca University',
    country: 'CA',
};
const TITLE = 'The West and Beyond: New Perspectives on an Imagined Region';
const ABSTRACT =
    'The West and Beyond explores the state of Western Canadian history, showcasing the research interests of a new generation of scholars while charting new directions for the future and stimulating further interrogation of our past. This dynamic collection encourages dialogue among generations of historians of the West, and among practitioners of diverse approaches to the past. It also reflects a broad range of disciplinary and professional boundaries, offering new ways to understand the West.';

/** [given name, family name, role]; all in Canada, email the first initial and family name. */
const CONTRIBUTORS = [
    ['Sarah', 'Carter', 'Volume editor'],
    ['Peter', 'Fortna', 'Volume editor'],
    ['Gerald', 'Friesen', 'Chapter Author'],
    ['Lyle', 'Dick', 'Chapter Author'],
    ['Winona', 'Wheeler', 'Chapter Author'],
    ['Matt', 'Dyce', 'Chapter Author'],
    ['James', 'Opp', 'Chapter Author'],
];

const CHAPTERS = [
    {title: 'Critical History in Western Canada 1900–2000', contributors: ['Gerald Friesen'], files: ['chapter1.pdf']},
    {
        title: 'Vernacular Currents in Western Canadian Historiography: The Passion and Prose of Katherine Hughes, F.G. Roe, and Roy Ito',
        contributors: ['Lyle Dick'],
        files: ['chapter2.pdf'],
    },
    {title: 'Cree Intellectual Traditions in History', contributors: ['Winona Wheeler'], files: ['chapter3.pdf']},
    {
        title: 'Visualizing Space, Race, and History in the North: Photographic Narratives of the Athabasca-Mackenzie River Basin',
        contributors: ['Matt Dyce', 'James Opp'],
        files: ['chapter4.pdf'],
    },
];

module.exports = {
    stages: [
        {
            name: 'afinkel',
            submission: {author: AUTHOR.username, title: TITLE, ends: 'Review, round 1: waiting for reviews'},
            story:
                'The edited volume: `afinkel` submits through the wizard, work type Edited Volume, in no series (so no editor is assigned), ' +
                'with two volume editors (Sarah Carter, Peter Fortna), five chapter authors and four chapters, the last by two of them. ' +
                '`dbarnes` sends it straight to external review with `alzacharia`, review type Anonymous Reviewer/Disclosed Author, and `gfavio`; ' +
                'neither has responded.',
            run: async (b) => {
                await pkp.register(b, AUTHOR);
                const {id, publicationId} = await b.step('afinkel starts an edited volume', 'afinkel', (s) =>
                    pkp.startSubmission(b, s, {title: TITLE, options: {workType: 'Edited Volume'}}),
                );
                await b.step('afinkel uploads the files', 'afinkel', async (s) => {
                    await s.get(b.url(`en/submission?id=${id}`));
                    for (const name of ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf']) await pkp.uploadSubmissionFile(b, s, id, upload(name));
                });
                await b.step('afinkel enters the details', 'afinkel', async (s) => {
                    await pkp.submitVueForm(s, pkp.vueForm(await pkp.wizardState(b, s, id), 'titleAbstract'), {abstract: {en: `<p>${ABSTRACT}</p>`}});
                });
                await b.step('afinkel adds the volume editors and chapter authors', 'afinkel', async (s) => {
                    const form = pkp.vueForm(await pkp.wizardState(b, s, id), 'contributor');
                    for (const [givenName, familyName, role] of CONTRIBUTORS) {
                        await pkp.addContributor(b, s, form, id, publicationId, {
                            givenName: {en: givenName},
                            familyName: {en: familyName},
                            email: `${givenName[0].toLowerCase()}${familyName.toLowerCase()}@mailinator.com`,
                            country: 'CA',
                            contributorRoles: [role],
                        });
                    }
                });
                await b.step('afinkel adds the chapters', 'afinkel', async (s) => {
                    for (const chapter of CHAPTERS) await omp.addChapter(b, s, id, publicationId, chapter);
                });
                await b.step('afinkel submits', 'afinkel', (s) => pkp.submitSubmission(b, s, id, {wizard: true}));
                b.signOut('afinkel');

                const w = await editorial(b, {title: TITLE, author: AUTHOR});
                await w.decision('SKIP_INTERNAL_REVIEW');
                await w.reviewer(3, 'Al Zacharia', {reviewMethod: 'Anonymous Reviewer/Disclosed Author'});
                await w.reviewer(3, 'Gonzalo Favio');
            },
        },
    ],
};
