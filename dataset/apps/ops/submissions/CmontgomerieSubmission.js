/**
 * @file dataset/apps/ops/submissions/CmontgomerieSubmission.js
 *
 * CmontgomerieSubmission.cy.js: submission 3, submitted through the data
 * suite's API path, posted with a keyword the editor adds, then a second
 * version (Author's Original 2.0) with its own copyright holder, posted
 * too. (The spec posts version 1, unposts it, adds the keyword and posts
 * it again; the builder adds the keyword before the one post.)
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {EDITOR, submitWithApi, find, post, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'cmontgomerie',
        givenName: 'Craig',
        familyName: 'Montgomerie',
        affiliation: 'University of Alberta',
        country: 'CA',
    },
    section: 'Preprints',
    title: 'Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice',
    abstract:
        'The integration of technology into the classroom is a major issue in education today. Many national and provincial initiatives specify the technology skills that students must demonstrate at each grade level. The Government of the Province of Alberta in Canada, has mandated the implementation of a new curriculum which began in September of 2000, called Information and Communication Technology. This curriculum is infused within core courses and specifies what students are “expected to know, be able to do, and be like with respect to technology” (Alberta Learning, 2000). Since teachers are required to implement this new curriculum, school jurisdictions are turning to professional development strategies and hiring standards to upgrade teachers’ computer skills to meet this goal. This paper summarizes the results of a telephone survey administered to all public school jurisdictions in the Province of Alberta with a 100% response rate. We examined the computer skills that school jurisdictions require of newly hired teachers, and the support strategies employed for currently employed teachers.',
    keywords: ['Integrating Technology', 'Computer Skills', 'Survey', 'Alberta', 'National', 'Provincial', 'Professional Development'],
    contributors: [
        {
            givenName: 'Mark',
            familyName: 'Irvine',
            affiliation: 'University of Victoria',
            email: 'mirvine@mailinator.com',
            country: 'CA',
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Done, published (2 versions)',
                story:
                    'The preprint with two versions, both posted. `cmontgomerie` submits through the API path, with co-author Mark Irvine and seven keywords; ' +
                    '`dbarnes` adds the keyword "employees" and posts it, then makes version 2 (Author\'s Original, a major version), ' +
                    'sets its copyright holder to Craig Montgomerie and posts it too.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const {id, publicationId} = await find(b, 'Montgomerie', SUBMISSION.title);
                await b.step('add keyword employees', EDITOR, async (s) => {
                    const form = await s.getJson(b.api(`submissions/${id}/publications/${publicationId}/_components/metadata`));
                    const current = form.fields.find((f) => f.name === 'keywords').value.en || [];
                    await pkp.submitVueForm(s, form, {keywords: {en: [...current, {name: 'employees'}]}});
                });
                await post(b, {id, publicationId}, 'post version 1');
                const v2 = await b.step('create version 2 (Author’s Original, major)', EDITOR, (s) =>
                    pkp.createVersion(b, s, id, publicationId, {versionStage: 'AO', versionIsMinor: false}),
                );
                await b.step('copyright holder of version 2', EDITOR, (s) =>
                    pkp.savePublicationForm(b, s, id, v2.id, 'permissionDisclosure', {copyrightHolder: {en: 'Craig Montgomerie'}}),
                );
                await post(b, {id, publicationId: v2.id}, 'post version 2');
            },
        ),
    ],
};
