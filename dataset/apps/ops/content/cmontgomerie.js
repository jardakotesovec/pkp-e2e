/**
 * @file dataset/apps/ops/content/cmontgomerie.js
 *
 * CmontgomerieSubmission.cy.js: submission 3, posted with a keyword the
 * editor adds, then a second version (Author's Original 2.0) with its
 * own copyright holder, posted too. (The spec posts version 1, unposts it,
 * adds the keyword and posts it again; the builder adds the keyword
 * before the one post.)
 */
'use strict';
const pkp = require('../../../lib/pkp.js');
const {EDITOR, DATA, submitWithApi, find, post, spec} = require('./common.js');

async function run(b) {
    await submitWithApi(b, 'cmontgomerie');
    const {id, publicationId} = await find(b, 'Montgomerie', DATA.cmontgomerie.title);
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
}

const stage = spec(
    'cmontgomerie',
    {
        ends: 'Done, published (2 versions)',
        story:
            'The preprint with two versions, both posted. `cmontgomerie` submits through the API path, with co-author Mark Irvine and seven keywords; ' +
            '`dbarnes` adds the keyword "employees" and posts it, then makes version 2 (Author\'s Original, a major version), ' +
            'sets its copyright holder to Craig Montgomerie and posts it too.',
    },
    run,
);

module.exports = {stage};
