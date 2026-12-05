/**
 * @file dataset/apps/omp/submissions/JbrowerSubmission.js
 *
 * JbrowerSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {submitWithApi, spec} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'jbrower',
        givenName: 'Jennifer',
        familyName: 'Brower',
        affiliation: 'Buffalo National Park Foundation',
        country: 'CA',
    },
    title: 'Lost Tracks: Buffalo National Park, 1909-1939',
    abstract:
        'While contemporaries and historians alike hailed the establishment of Buffalo National Park in Wainwright, Alberta as a wildlife saving effort, the political climate of the early 20th century worked against it. The Canadian Parks Branch was never sufficiently funded to operate BNP effectively or to remedy the crises the animals faced as a result. Cross-breeding experiments with bison and domestic cattle proved unfruitful. Attempts at commercializing the herd had no success. Ultimately, the Department of National Defence repurposed the park for military training and the bison disappeared once more.',
    keywords: ['Biography & Memoir', 'Environmental Studies', 'Political & International Studies'],
    files: ['intro.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'chapter5.pdf', 'conclusion.pdf', 'bibliography.pdf', 'index.pdf'],
    chapters: [
        {
            title: 'Introduction',
            contributors: ['Jennifer Brower'],
            files: ['intro.pdf'],
        },
        {
            title: 'CHAPTER ONE: Where the Buffalo Roamed',
            contributors: ['Jennifer Brower'],
            files: ['chapter1.pdf'],
        },
        {
            title: 'CHAPTER TWO: Bison Conservation and Buffalo National Park',
            contributors: ['Jennifer Brower'],
            files: ['chapter2.pdf'],
        },
        {
            title: 'CHAPTER THREE: A Well-Run Ranch',
            contributors: ['Jennifer Brower'],
            files: ['chapter3.pdf'],
        },
        {
            title: 'CHAPTER FOUR: Zookeepers and Animal Breeders',
            contributors: ['Jennifer Brower'],
            files: ['chapter4.pdf'],
        },
        {
            title: 'CHAPTER FIVE: "Evolving the Arctic Cow"',
            contributors: ['Jennifer Brower'],
            files: ['chapter5.pdf'],
        },
        {
            title: 'CONCLUSION: The Forgotten Park',
            contributors: ['Jennifer Brower'],
            files: ['conclusion.pdf'],
        },
        {
            title: 'Bibliography',
            contributors: ['Jennifer Brower'],
            files: ['bibliography.pdf'],
        },
        {
            title: 'Index',
            contributors: ['Jennifer Brower'],
            files: ['index.pdf'],
        },
    ],
};

module.exports = {
    stages: [
        spec(
            SUBMISSION,
            {
                ends: 'Submission',
                story: '`jbrower` submits through the API path, in no series, with nine chapters. Nothing more happens to it.',
            },
            async (b) => {
                await submitWithApi(b, SUBMISSION);
            },
        ),
    ],
};
