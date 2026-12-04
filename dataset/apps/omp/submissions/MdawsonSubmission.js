/**
 * @file dataset/apps/omp/submissions/MdawsonSubmission.js
 *
 * MdawsonSubmission.cy.js, submitted through the data suite's API path.
 * The PDF format's six proofs are each chapter's file and the two
 * supplementary files, which the suite picks by the first 40 characters of
 * their names.
 */
'use strict';
const {submitWithApi, workflow, publishFormat, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'mdawson',
        givenName: 'Michael',
        familyName: 'Dawson',
        affiliation: 'University of Alberta',
        country: 'CA',
    },
    series: 'Psychology',
    title: 'From Bricks to Brains: The Embodied Cognitive Science of LEGO Robots',
    abstract:
        'From Bricks to Brains introduces embodied cognitive science, and illustrates its foundational ideas through the construction and observation of LEGO Mindstorms robots. Discussing the characteristics that distinguish embodied cognitive science from classical cognitive science, From Bricks to Brains places a renewed emphasis on sensing and acting, the importance of embodiment, the exploration of distributed notions of control, and the development of theories by synthesizing simple systems and exploring their behaviour. Numerous examples are used to illustrate a key theme: the importance of an agent’s environment. Even simple agents, such as LEGO robots, are capable of exhibiting complex behaviour when they can sense and affect the world around them.',
    keywords: ['Psychology'],
    files: [
        'chapter1.pdf',
        'chapter2.pdf',
        'chapter3.pdf',
        'chapter4.pdf',
        {
            name: 'Segmentation of Vascular Ultrasound Imag.pdf',
            genre: 'Other',
        },
        {
            name: 'The Canadian Nutrient File: Nutrient Val.pdf',
            genre: 'Table',
        },
    ],
    contributors: [
        {
            givenName: 'Brian',
            familyName: 'Dupuis',
            affiliation: 'Athabasca University',
            email: 'bdupuis@mailinator.com',
            country: 'CA',
        },
        {
            givenName: 'Michael',
            familyName: 'Wilson',
            affiliation: 'University of Calgary',
            email: 'mwilson@mailinator.com',
            country: 'CA',
        },
    ],
    chapters: [
        {
            title: 'Chapter 1: Mind Control—Internal or External?',
            contributors: ['Michael Dawson'],
            files: ['chapter1.pdf'],
            landingPage: true,
        },
        {
            title: 'Chapter 2: Classical Music and the Classical Mind',
            contributors: ['Brian Dupuis'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'Chapter 3: Situated Cognition and Bricolage',
            contributors: ['Michael Wilson'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'Chapter 4: Braitenberg’s Vehicle 2',
            contributors: ['Michael Dawson'],
            files: ['chapter4.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Done, published',
                story:
                    '`mdawson` submits through the API path to the Psychology series (editor `dbarnes`), with two co-authors, four chapters ' +
                    '(the first with its own landing page) and two supplementary files (of the kinds Table and Other). `dbarnes` sends it to internal review ' +
                    'with `jjanssen`, then to external review with `alzacharia`, accepts it before either responds, assigns copyeditor `mfritz`, ' +
                    'sends it to Production with layout editor `gcox` and proofreader `skumar`, adds a PDF publication format with six proof files ' +
                    "(the chapters' and the supplementary ones), approves the format and each proof (open access) and publishes the book.",
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
                const w = await workflow(b, SUBMISSION, {
                    internal: ['Julie Janssen'],
                    external: ['Al Zacharia'],
                    accept: true,
                    copyeditor: 'Maria Fritz',
                    layoutEditor: 'Graham Cox',
                    proofreader: 'Sabine Kumar',
                });
                const names = [
                    ...SUBMISSION.chapters.map((c) => c.files[0]),
                    ...SUBMISSION.files.filter((f) => typeof f !== 'string').map((f) => f.name.slice(0, 40)),
                ];
                await publishFormat(b, w, {names});
            },
        ),
    ],
};
