/**
 * @file dataset/apps/omp/submissions/BbeatySubmission.js
 *
 * BbeatySubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const omp = require('../omp.js');
const {EDITOR, submitWithApi, workflow, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'bbeaty',
        givenName: 'Bart',
        familyName: 'Beaty',
        affiliation: 'University of British Columbia',
        country: 'CA',
    },
    series: 'History',
    title: 'How Canadians Communicate: Contexts of Canadian Popular Culture',
    abstract:
        'What does Canadian popular culture say about the construction and negotiation of Canadian national identity? This third volume of How Canadians Communicate describes the negotiation of popular culture across terrains where national identity is built by producers and audiences, government and industry, history and geography, ethnicities and citizenships.',
    keywords: ['Canadian Studies', 'Communication & Cultural Studies'],
    files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'intro.pdf'],
    contributors: [
        {
            givenName: 'Toby',
            familyName: 'Miller',
            affiliation: 'University of Alberta',
            email: 'tmiller@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Ira',
            familyName: 'Wagman',
            affiliation: 'Athabasca University',
            email: 'awagman@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Will',
            familyName: 'Straw',
            affiliation: 'University of Calgary',
            email: 'wstraw@mailinator.com',
            country: 'CA',
        },
    ],
    chapters: [
        {
            title: 'Introduction: Contexts of Popular Culture',
            contributors: ['Bart Beaty'],
            files: ['intro.pdf'],
        },
        {
            title: 'Chapter 1. A Future for Media Studies: Cultural Labour, Cultural Relations, Cultural Politics',
            contributors: ['Toby Miller'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'Chapter 2. Log On, Goof Off, and Look Up: Facebook and the Rhythms of Canadian Internet Use',
            contributors: ['Ira Wagman'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Chapter 3. Hawkers and Public Space: Free Commuter Newspapers in Canada',
            contributors: ['Will Straw'],
            files: ['chapter3.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Production',
                story:
                    '`bbeaty` submits through the API path to the History series (editor `dbarnes`), with three co-authors who each write one of the four chapters. ' +
                    '`dbarnes` sends it to internal review with `amccrae`, then to external review with `alzacharia`, accepts it before either responds, ' +
                    'assigns copyeditor `mfritz`, sends it to Production with layout editor `gcox` and adds a PDF publication format hosted remotely, ' +
                    'with ISBNs and no proof. Not published.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await workflow(b, SUBMISSION, {
                    internal: ['Aisla McCrae'],
                    external: ['Al Zacharia'],
                    accept: true,
                    copyeditor: 'Maria Fritz',
                    layoutEditor: 'Graham Cox',
                });
                await b.step('add publication format PDF (remote)', EDITOR, (s) =>
                    omp.addFormat(b, s, w.id, w.publicationId, {
                        name: 'PDF',
                        remote: true,
                        values: {
                            remoteURL: 'https://file-examples-com.github.io/uploads/2017/10/file-sample_150kB.pdf',
                            isbn13: '978-951-98548-9-2',
                            isbn10: '951-98548-9-4',
                        },
                    }),
                );
            },
        ),
    ],
};
