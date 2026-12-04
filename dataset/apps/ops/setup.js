/**
 * @file dataset/apps/ops/setup.js
 *
 * The preprint server before any submission: the server and its
 * settings, the editorial team (invited), the Preprints section's
 * moderators and the categories — the data suite's 10-ApplicationSetup
 * specs, in their order.
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const {saveSection} = require('../../lib/ojs-ops.js');
const {roster, categoryList} = require('../../lib/describe.js');

const CONTEXT = 'publicknowledge';
const SUMMARY = 'The Public Knowledge Preprint Server is a preprint service on the subject of public access to science.';
const DESCRIPTION = {
    en: `<p>${SUMMARY}</p>`,
    fr_CA: "<p>Le Serveur de prépublication de la connaissance du public est une service trimestrielle évaluée par les pairs sur le thème de l'accès du public à la science.</p>",
};

/** 40-CreateUsers: invited by admin, in this order (user ids 2…6). fr_CA affiliation: the suite types the country there. */
const USERS = [
    ['rvaca', 'Ramiro', 'Vaca', 'Universidad Nacional Autónoma de México', 'Mexico', 'MX', 'Preprint Server manager'],
    ['dbarnes', 'Daniel', 'Barnes', 'University of Melbourne', 'Australia', 'AU', 'Preprint Server manager'],
    ['dbuskins', 'David', 'Buskins', 'University of Chicago', 'United States', 'US', 'Moderator'],
    ['sberardo', 'Stephanie', 'Berardo', 'University of Toronto', 'Canada', 'CA', 'Moderator'],
    ['minoue', 'Minoti', 'Inoue', 'Kyoto University', 'Japan', 'JP', 'Moderator'],
].map(([username, givenName, familyName, affiliation, countryName, country, role]) => ({
    username,
    email: `${username}@mailinator.com`,
    givenName: {en: givenName, fr_CA: givenName},
    familyName: {en: familyName, fr_CA: familyName},
    affiliation: {en: affiliation, fr_CA: countryName},
    country,
    role,
}));

/** 50-SubmissionGroups "Creates/configures categories": [title, path, parent title], in its order. */
const CATEGORIES = [
    ['Social Sciences', 'social-sciences', null],
    ['Sociology', 'sociology', 'Social Sciences'],
    ['Anthropology', 'anthropology', 'Social Sciences'],
    ['Applied Science', 'applied-science', null],
    ['Computer Science', 'comp-sci', 'Applied Science'],
    ['Computer Vision', 'computer-vision', 'Computer Science'],
    ['Engineering', 'eng', 'Applied Science'],
];

async function context(b) {
    // 20-CreateContext "Creates a context"
    const created = await b.step('create the preprint server', 'admin', (s) =>
        pkp.createContext(b, s, {
            name: {
                en: 'Public Knowledge Preprint Server',
                fr_CA: 'Serveur de prépublication de la connaissance du public',
            },
            acronym: {en: 'JPK'},
            enabled: true,
            supportedLocales: ['en', 'fr_CA'],
            primaryLocale: 'en',
            country: 'IS',
            contactName: 'Ramiro Vaca',
            contactEmail: 'rvaca@mailinator.com',
            urlPath: CONTEXT,
            description: DESCRIPTION,
        }),
    );
    // "Tests the settings wizard": the wizard page, loaded once (its forms
    // carry the locales of that moment: English only).
    const server = await b.step('settings wizard: appearance', 'admin', async (s) => {
        const state = await pkp.pageStateOf(b, s, `admin/wizard/${created.id}`, 'index');
        await pkp.submitVueForm(s, pkp.vueForm(state, 'theme'));
        return {state};
    });
    await b.step('settings wizard: French form and submission locales', 'admin', async (s) => {
        await pkp.saveLanguageSetting(b, s, 'manage-language-grid', 'fr_CA', 'supportedFormLocales');
        await pkp.addSubmissionLanguages(b, s, ['en', 'fr_CA']);
        await pkp.saveLanguageSetting(b, s, 'submission-language-grid', 'fr_CA', 'supportedSubmissionLocales');
    });
    await b.step('settings wizard: search indexing', 'admin', (s) =>
        pkp.submitVueForm(s, pkp.vueForm(server.state, 'searchIndexing'), {
            searchDescription: {en: SUMMARY},
            customHeaders: {en: '<meta name="pkp" content="Test metatag.">'},
        }),
    );
    await b.step('settings wizard: server abbreviation', 'admin', (s) =>
        pkp.submitVueForm(s, pkp.vueForm(server.state, 'context'), {
            abbreviation: {en: 'publicknowledge'},
        }),
    );
    // "Tests context settings form" (Settings → Server → Masthead): the
    // values as the suite leaves them (it types onto what is there).
    await b.step('server settings: masthead', 'admin', async (s) => {
        const state = await pkp.pageStateOf(b, s, 'management/settings/context');
        await pkp.submitVueForm(s, pkp.vueForm(state, 'masthead'), {
            abbreviation: {en: 'publicknowledgePub Know Pre'},
            acronym: {en: 'JPKPKP'},
        });
    });
    // "Tests contact settings form"
    await b.step('server settings: contact', 'admin', async (s) => {
        const state = await pkp.pageStateOf(b, s, 'management/settings/context');
        await pkp.submitVueForm(s, pkp.vueForm(state, 'contact'), {
            mailingAddress: '123 456th Street\nBurnaby, British Columbia\nCanada',
            supportName: 'Ramiro Vaca',
            supportEmail: 'rvaca@mailinator.com',
        });
    });
}

async function users(b) {
    for (const user of USERS) await pkp.createUserByInvitation(b, 'admin', user);
}

/** 50-SubmissionGroups: the Preprints section's moderators, then the categories. */
async function submissionGroups(b) {
    // The policy as the rich text editor hands the installer's text back: in a paragraph.
    await b.step('section Preprints: moderators', 'admin', (s) =>
        saveSection(b, s, 'Preprints', {
            policy: {en: '<p>Section default policy</p>'},
            editors: ['David Buskins', 'Stephanie Berardo'],
        }),
    );
    for (const [title, path, parent] of CATEGORIES) {
        await b.step(`category ${title}`, 'admin', (s) => pkp.addCategory(b, s, {title, path, parent}));
    }
}

/** The setup's stages, in the suite's order, each with what it leaves (lib/describe.js). */
const stages = [
    {
        name: 'context',
        story:
            '`admin` creates the preprint server `publicknowledge`, "Public Knowledge Preprint Server", in English (primary) and French, ' +
            'French also for forms and submissions; the settings wizard and the server settings give it its description, a search description ' +
            'and a custom meta tag, acronym JPKPKP, a mailing address, and Ramiro Vaca as contact and support.',
        run: context,
    },
    {
        name: 'users',
        story: `\`admin\` invites the server's team, and each accepts through the invitation mail: ${roster(USERS)}. Authors register later, each before their preprint.`,
        run: users,
    },
    {
        name: 'submission-groups',
        story:
            '`admin` makes `dbuskins` and `sberardo` the moderators of the Preprints section, so both are assigned to every preprint ' +
            `(\`minoue\` moderates none), and adds ${CATEGORIES.length} categories: ${categoryList(CATEGORIES)}. No preprint is put in one.`,
        run: submissionGroups,
    },
];

module.exports = {
    CONTEXT,
    USERS,
    stages,
};
