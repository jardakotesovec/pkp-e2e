/**
 * @file dataset/apps/ojs/setup.js
 *
 * The journal before any submission: the install, the journal and its
 * settings, the editorial team (invited), categories, issues and sections —
 * the data suite's 10-ApplicationSetup specs, in their order.
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const ojs = require('./ojs.js');
const {roster, categoryList} = require('../../lib/describe.js');

const CONTEXT = 'publicknowledge';
const DESCRIPTION = {
    en: '<p>The Journal of Public Knowledge is a peer-reviewed quarterly publication on the subject of public access to science.</p>',
    fr_CA: "<p>Le Journal de Public Knowledge est une publication trimestrielle évaluée par les pairs sur le thème de l'accès du public à la science.</p>",
};

/** 40-CreateUsers: invited by admin, in this order (user ids 2…16). fr_CA affiliation: the suite types the country there. */
const USERS = [
    ['rvaca', 'Ramiro', 'Vaca', 'Universidad Nacional Autónoma de México', 'Mexico', 'MX', 'Journal manager'],
    ['dbarnes', 'Daniel', 'Barnes', 'University of Melbourne', 'Australia', 'AU', 'Journal editor'],
    ['dbuskins', 'David', 'Buskins', 'University of Chicago', 'United States', 'US', 'Section editor'],
    ['sberardo', 'Stephanie', 'Berardo', 'University of Toronto', 'Canada', 'CA', 'Section editor'],
    ['minoue', 'Minoti', 'Inoue', 'Kyoto University', 'Japan', 'JP', 'Section editor'],
    ['jjanssen', 'Julie', 'Janssen', 'Utrecht University', 'Netherlands', 'NL', 'Reviewer'],
    ['phudson', 'Paul', 'Hudson', 'McGill University', 'Canada', 'CA', 'Reviewer'],
    ['amccrae', 'Aisla', 'McCrae', 'University of Manitoba', 'Canada', 'CA', 'Reviewer'],
    ['agallego', 'Adela', 'Gallego', 'State University of New York', 'United States', 'US', 'Reviewer'],
    ['mfritz', 'Maria', 'Fritz', 'Ghent University', 'Belgium', 'BE', 'Copyeditor'],
    ['svogt', 'Sarah', 'Vogt', 'Universidad de Chile', 'Chile', 'CL', 'Copyeditor'],
    ['gcox', 'Graham', 'Cox', 'Duke University', 'United States', 'US', 'Layout Editor'],
    ['shellier', 'Stephen', 'Hellier', 'University of Cape Town', 'South Africa', 'ZA', 'Layout Editor'],
    ['cturner', 'Catherine', 'Turner', 'Imperial College London', 'United Kingdom', 'GB', 'Proofreader'],
    ['skumar', 'Sabine', 'Kumar', 'National University of Singapore', 'Singapore', 'SG', 'Proofreader'],
].map(([username, givenName, familyName, affiliation, countryName, country, role]) => ({
    username,
    email: `${username}@mailinator.com`,
    givenName: {en: givenName, fr_CA: givenName},
    familyName: {en: familyName, fr_CA: familyName},
    affiliation: {en: affiliation, fr_CA: countryName},
    country,
    role,
}));

/** 50-CreateCategories: [title, path, parent title]. */
const CATEGORIES = [
    ['Applied Science', 'applied-science', null],
    ['Computer Science', 'comp-sci', 'Applied Science'],
    ['Computer Vision', 'computer-vision', 'Computer Science'],
    ['Engineering', 'eng', 'Applied Science'],
    ['Social Sciences', 'social-sciences', null],
    ['Sociology', 'sociology', 'Social Sciences'],
    ['Anthropology', 'anthropology', 'Social Sciences'],
];

async function context(b) {
    // 20-CreateContext "Creates a context"
    const created = await b.step('create the journal', 'admin', (s) =>
        pkp.createContext(b, s, {
            name: {
                en: 'Journal of Public Knowledge',
                fr_CA: 'Journal de la connaissance du public',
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
    const journal = await b.step('settings wizard: appearance', 'admin', async (s) => {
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
        pkp.submitVueForm(s, pkp.vueForm(journal.state, 'searchIndexing'), {
            searchDescription: {
                en: 'The Journal of Public Knowledge is a peer-reviewed quarterly publication on the subject of public access to science.',
            },
            customHeaders: {en: '<meta name="pkp" content="Test metatag.">'},
        }),
    );
    await b.step('settings wizard: journal abbreviation', 'admin', (s) =>
        pkp.submitVueForm(s, pkp.vueForm(journal.state, 'context'), {
            abbreviation: {en: 'publicknowledge'},
        }),
    );
    // "Tests context settings form" (Settings → Journal → Masthead): the
    // values as the suite leaves them (it types onto what is there).
    await b.step('journal settings: masthead', 'admin', async (s) => {
        const state = await pkp.pageStateOf(b, s, 'management/settings/context');
        await pkp.submitVueForm(s, pkp.vueForm(state, 'masthead'), {
            abbreviation: {en: 'publicknowledgeJ Pub Know'},
            acronym: {en: 'JPKJPK'},
            publisherInstitution: 'Public Knowledge Project',
            onlineIssn: '0378-5955',
            printIssn: '0378-5955',
        });
    });
    // "Tests contact settings form"
    await b.step('journal settings: contact', 'admin', async (s) => {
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

async function categories(b) {
    for (const [title, path, parent] of CATEGORIES) {
        await b.step(`category ${title}`, 'admin', (s) => pkp.addCategory(b, s, {title, path, parent}));
    }
}

async function issues(b) {
    await b.step('issue Vol. 1 No. 2 (2014), published', 'admin', async (s) => {
        const id = await ojs.createIssue(b, s, {
            volume: 1,
            number: 2,
            year: 2014,
        });
        await ojs.publishIssue(b, s, id);
    });
    await b.step('issue Vol. 2 No. 1 (2015)', 'admin', (s) => ojs.createIssue(b, s, {volume: 2, number: 1, year: 2015}));
}

async function sections(b) {
    // The policy as the rich text editor hands it over: in a paragraph.
    await b.step('section Articles', 'admin', (s) =>
        ojs.saveSection(b, s, 'Articles', {
            policy: {en: '<p>Section default policy</p>'},
            wordCount: '500',
            editors: ['Daniel Barnes', 'David Buskins', 'Stephanie Berardo'],
        }),
    );
    await b.step('section Reviews', 'admin', (s) =>
        ojs.saveSection(b, s, null, {
            title: {en: 'Reviews'},
            abbrev: {en: 'REV'},
            identifyType: {en: 'Review Article'},
            checkboxes: ['Do not require abstracts'],
            editors: ['Daniel Barnes', 'Minoti Inoue'],
        }),
    );
}

/** The setup's stages, in the suite's order, each with what it leaves (lib/describe.js). */
const stages = [
    {
        name: 'context',
        story:
            '`admin` creates the journal `publicknowledge`, "Journal of Public Knowledge", in English (primary) and French, French also for ' +
            'forms and submissions; the settings wizard and the journal settings give it its description, a search description and a custom ' +
            'meta tag, acronym JPKJPK, publisher Public Knowledge Project, ISSN 0378-5955 (print and online), a mailing address, and Ramiro Vaca ' +
            'as contact and support.',
        run: context,
    },
    {
        name: 'users',
        story: `\`admin\` invites the editorial team, and each accepts through the invitation mail: ${roster(USERS)}. Authors register later, each before their submission.`,
        run: users,
    },
    {
        name: 'categories',
        story: `\`admin\` adds ${CATEGORIES.length} categories: ${categoryList(CATEGORIES)}. No submission is put in one.`,
        run: categories,
    },
    {
        name: 'issues',
        story: '`admin` creates two issues: Vol. 1 No. 2 (2014), published and so the current issue, and Vol. 2 No. 1 (2015), the future issue, never published.',
        run: issues,
    },
    {
        name: 'sections',
        story:
            '`admin` edits the Articles section (a policy, a 500-word limit; editors `dbarnes`, `dbuskins` and `sberardo`) and adds Reviews ' +
            '(abbreviation REV, no abstract required; editors `dbarnes` and `minoue`). A section\'s editors are assigned to every submission made in it.',
        run: sections,
    },
];

module.exports = {
    CONTEXT,
    USERS,
    stages,
};
