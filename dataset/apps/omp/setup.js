/**
 * @file dataset/apps/omp/setup.js
 *
 * The press before any submission: the press and its settings, a role's
 * self-registration, the editorial team and reviewers (invited),
 * categories and series — the data suite's 10-ApplicationSetup specs, in
 * their order.
 */
'use strict';
const pkp = require('../../lib/pkp.js');
const omp = require('./omp.js');
const {and, user, roster, usernameOf, categoryList} = require('../../lib/describe.js');

const CONTEXT = 'publicknowledge';
const SUMMARY = 'Public Knowledge Press is a publisher dedicated to the subject of public access to science.';
const DESCRIPTION = {
    en: `<p>${SUMMARY}</p>`,
    fr_CA: "<p>Le Press de Public Knowledge est une presse sur le thème de l'accès du public à la science.</p>",
};

/** 40-CreateUsers: invited by admin, in this order (user ids 2…18). fr_CA affiliation: the suite types the country there. */
const USERS = [
    ['rvaca', 'Ramiro', 'Vaca', 'Universidad Nacional Autónoma de México', 'Mexico', 'MX', 'Press manager'],
    ['dbarnes', 'Daniel', 'Barnes', 'University of Melbourne', 'Australia', 'AU', 'Press editor'],
    ['dbuskins', 'David', 'Buskins', 'University of Chicago', 'United States', 'US', 'Series editor'],
    ['sberardo', 'Stephanie', 'Berardo', 'University of Toronto', 'Canada', 'CA', 'Series editor'],
    ['minoue', 'Minoti', 'Inoue', 'Kyoto University', 'Japan', 'JP', 'Series editor'],
    ['jjanssen', 'Julie', 'Janssen', 'Utrecht University', 'Netherlands', 'NL', 'Internal Reviewer'],
    ['phudson', 'Paul', 'Hudson', 'McGill University', 'Canada', 'CA', 'Internal Reviewer'],
    ['amccrae', 'Aisla', 'McCrae', 'University of Manitoba', 'Canada', 'CA', 'Internal Reviewer'],
    ['agallego', 'Adela', 'Gallego', 'State University of New York', 'United States', 'US', 'External Reviewer'],
    ['alzacharia', 'Al', 'Zacharia', 'KNUST', 'Ghana', 'GH', 'External Reviewer'],
    ['gfavio', 'Gonzalo', 'Favio', 'Madrid', 'Spain', 'ES', 'External Reviewer'],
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

/** 50-CreateSeries: [title, path, the editor assigned to it] (series ids 1…5). */
const SERIES = [
    ['Library & Information Studies', 'lis', 'David Buskins'],
    ['Political Economy', 'pe', 'Stephanie Berardo'],
    ['History', 'his', 'Daniel Barnes'],
    ['Education', 'ed', 'Daniel Barnes'],
    ['Psychology', 'psy', 'Daniel Barnes'],
];

async function context(b) {
    // 20-CreateContext "Creates a context"
    const created = await b.step('create the press', 'admin', (s) =>
        pkp.createContext(b, s, {
            name: {
                en: 'Public Knowledge Press',
                fr_CA: 'Press de la connaissance du public',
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
    const press = await b.step('settings wizard: appearance', 'admin', async (s) => {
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
        pkp.submitVueForm(s, pkp.vueForm(press.state, 'searchIndexing'), {
            searchDescription: {en: SUMMARY},
            customHeaders: {en: '<meta name="pkp" content="Test metatag.">'},
        }),
    );
    // "Tests context settings form" (Settings → Press → Masthead): saved as it comes.
    await b.step('press settings: masthead', 'admin', async (s) => {
        const state = await pkp.pageStateOf(b, s, 'management/settings/context');
        await pkp.submitVueForm(s, pkp.vueForm(state, 'masthead'));
    });
    // "Tests contact settings form"
    await b.step('press settings: contact', 'admin', async (s) => {
        const state = await pkp.pageStateOf(b, s, 'management/settings/context');
        await pkp.submitVueForm(s, pkp.vueForm(state, 'contact'), {
            mailingAddress: '123 456th Street\nBurnaby, British Columbia\nCanada',
            supportName: 'Ramiro Vaca',
            supportEmail: 'rvaca@mailinator.com',
        });
    });
    // "Tests role settings"
    await b.step('role Volume editor: self-registration', 'admin', (s) => omp.editUserGroup(b, s, 'Volume editor', {tick: ['Allow user self-registration']}));
}

async function users(b) {
    for (const user of USERS) await pkp.createUserByInvitation(b, 'admin', user);
}

async function categories(b) {
    for (const [title, path, parent] of CATEGORIES) {
        await b.step(`category ${title}`, 'admin', (s) => pkp.addCategory(b, s, {title, path, parent}));
    }
}

async function series(b) {
    for (const [title, path, editor] of SERIES) {
        await b.step(`series ${title}`, 'admin', (s) => omp.addSeries(b, s, {title, path, editors: [editor]}));
    }
}

/** The setup's stages, in the suite's order, each with what it leaves (lib/describe.js). */
const stages = [
    {
        name: 'context',
        story:
            '`admin` creates the press `publicknowledge`, "Public Knowledge Press", in English (primary) and French, French also for forms ' +
            'and submissions; the settings wizard and the press settings give it its description, a search description and a custom meta tag, ' +
            'acronym JPK, a mailing address, and Ramiro Vaca as contact and support. The Volume editor role allows self-registration.',
        run: context,
    },
    {
        name: 'users',
        story: `\`admin\` invites the editorial team and the reviewers, and each accepts through the invitation mail: ${roster(USERS)}. Authors register later, each before their book.`,
        run: users,
    },
    {
        name: 'categories',
        story: `\`admin\` adds ${CATEGORIES.length} categories: ${categoryList(CATEGORIES)}. No book is put in one.`,
        run: categories,
    },
    {
        name: 'series',
        story:
            `\`admin\` adds ${SERIES.length} series, each with its editor, who is assigned to every book submitted in it: ` +
            `${and(SERIES.map(([title, path, editor]) => `${title} (path \`${path}\`, ${user(usernameOf(USERS, editor))})`))}. ` +
            'A book in no series gets no editor; `dbarnes`, the press editor, can work on it all the same.',
        run: series,
    },
];

module.exports = {
    CONTEXT,
    USERS,
    SERIES,
    stages,
};
