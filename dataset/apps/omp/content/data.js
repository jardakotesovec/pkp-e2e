/**
 * @file dataset/apps/omp/content/data.js
 *
 * What the data suite's content specs submit through its API helper
 * (createSubmissionWithApi): each author's registration, the series (by
 * title), the title, abstract and keywords, the files (genre Book
 * Manuscript unless named), the co-authors (role Author unless named) and
 * the chapters with their contributors and files. The values are the
 * specs' own (cypress/tests/data/60-content/<Name>Submission.cy.js).
 * Afinkel and Zzedd go through the wizard's screens (their own files);
 * Editorial is submitted by the editor, who does not register.
 */
'use strict';

module.exports = {
    aclark: {
        author: {
            username: 'aclark',
            givenName: 'Arthur',
            familyName: 'Clark',
            affiliation: 'University of Calgary',
            country: 'CA',
        },
        series: 'Library & Information Studies',
        title: 'The ABCs of Human Survival: A Paradigm for Global Citizenship',
        abstract: 'The ABCs of Human Survival examines the effect of militant nationalism and the lawlessness of powerful states on the well-being of individuals and local communities―and the essential role of global citizenship within that dynamic. Based on the analysis of world events, Dr. Arthur Clark presents militant nationalism as a pathological pattern of thinking that threatens our security, while emphasizing effective democracy and international law as indispensable frameworks for human protection.',
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
        chapters: [
            {
                title: 'Choosing the Future',
                contributors: ['Arthur Clark'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Axioms',
                contributors: ['Arthur Clark'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Paradigm Shift',
                contributors: ['Arthur Clark'],
                files: ['chapter3.pdf'],
            },
        ],
    },
    bbarnetson: {
        author: {
            username: 'bbarnetson',
            givenName: 'Bob',
            familyName: 'Barnetson',
            affiliation: 'Athabasca University',
            country: 'CA',
        },
        title: 'The Political Economy of Workplace Injury in Canada',
        abstract: 'Workplace injuries are common, avoidable, and unacceptable. The Political Economy of Workplace Injury in Canada reveals how employers and governments engage in ineffective injury prevention efforts, intervening only when necessary to maintain the standard legitimacy. Dr. Bob Barnetson sheds light on this faulty system, highlighting the way in which employers create dangerous work environments yet pour billions of dollars into compensation and treatment. Examining this dynamic clarifies the way in which production costs are passed on to workers in the form of workplace injuries.',
        keywords: ['Business & Economics', 'Political & International Studies'],
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'chapter5.pdf'],
        chapters: [
            {
                title: 'Introduction',
                contributors: ['Bob Barnetson'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Part One. Employment Relationships in Canada',
                contributors: ['Bob Barnetson'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Part Two. Preventing Workplace Injury',
                contributors: ['Bob Barnetson'],
                files: ['chapter3.pdf'],
            },
            {
                title: 'Part Three. Critique of OHS in Canada',
                contributors: ['Bob Barnetson'],
                files: ['chapter4.pdf'],
            },
            {
                title: 'Part Four. Political Economy of Preventing Workplace Injury',
                contributors: ['Bob Barnetson'],
                files: ['chapter5.pdf'],
            },
        ],
    },
    bbeaty: {
        author: {
            username: 'bbeaty',
            givenName: 'Bart',
            familyName: 'Beaty',
            affiliation: 'University of British Columbia',
            country: 'CA',
        },
        series: 'History',
        title: 'How Canadians Communicate: Contexts of Canadian Popular Culture',
        abstract: 'What does Canadian popular culture say about the construction and negotiation of Canadian national identity? This third volume of How Canadians Communicate describes the negotiation of popular culture across terrains where national identity is built by producers and audiences, government and industry, history and geography, ethnicities and citizenships.',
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
    },
    callan: {
        author: {
            username: 'callan',
            givenName: 'Chantal',
            familyName: 'Allan',
            affiliation: 'University of Southern California',
            country: 'CA',
        },
        title: 'Bomb Canada and Other Unkind Remarks in the American Media',
        abstract: 'Canada and the United States. Two nations, one border, same continent. Anti-American sentiment in Canada is well documented, but what have Americans had to say about their northern neighbour? Allan examines how the American media has portrayed Canada, from Confederation to Obama’s election. By examining major events that have tested bilateral relations, Bomb Canada tracks the history of anti-Canadianism in the U.S. Informative, thought provoking and at times hilarious, this book reveals another layer of the complex relationship between Canada and the United States.',
        keywords: ['Canadian Studies', 'Communication & Cultural Studies', 'Political & International Studies'],
        files: ['prologue.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'epilogue.pdf'],
        chapters: [
            {
                title: 'Prologue',
                contributors: ['Chantal Allan'],
                files: ['prologue.pdf'],
            },
            {
                title: 'Chapter 1: The First Five Years: 1867-1872',
                contributors: ['Chantal Allan'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Chapter 2: Free Trade or "Freedom": 1911',
                contributors: ['Chantal Allan'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Chapter 3: Castro, Nukes & the Cold War: 1953-1968',
                contributors: ['Chantal Allan'],
                files: ['chapter3.pdf'],
            },
            {
                title: 'Chapter 4: Enter the Intellect: 1968-1984',
                contributors: ['Chantal Allan'],
                files: ['chapter4.pdf'],
            },
            {
                title: 'Epilogue',
                contributors: ['Chantal Allan'],
                files: ['epilogue.pdf'],
            },
        ],
    },
    dbernnard: {
        author: {
            username: 'dbernnard',
            givenName: 'Deborah',
            familyName: 'Bernnard',
            affiliation: 'SUNY',
            country: 'US',
        },
        series: 'Library & Information Studies',
        title: 'The Information Literacy User’s Guide',
        abstract: 'Good researchers have a host of tools at their disposal that make navigating today’s complex information ecosystem much more manageable. Gaining the knowledge, abilities, and self-reflection necessary to be a good researcher helps not only in academic settings, but is invaluable in any career, and throughout one’s life. The Information Literacy User’s Guide will start you on this route to success.',
        keywords: ['information literacy', 'academic libraries'],
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf'],
        contributors: [
            {
                givenName: 'Greg',
                familyName: 'Bobish',
                affiliation: 'SUNY',
                email: 'gbobish@mailinator.com',
                country: 'US',
            },
            {
                givenName: 'Daryl',
                familyName: 'Bullis',
                affiliation: 'SUNY',
                email: 'dbullis@mailinator.com',
                country: 'US',
            },
            {
                givenName: 'Jenna',
                familyName: 'Hecker',
                affiliation: 'SUNY',
                email: 'jhecker@mailinator.com',
                country: 'US',
            },
        ],
        chapters: [
            {
                title: 'Identify: Understanding Your Information Need',
                contributors: ['Deborah Bernnard'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Scope: Knowing What Is Available',
                contributors: ['Greg Bobish'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Plan: Developing Research Strategies',
                contributors: ['Daryl Bullis'],
                files: ['chapter3.pdf'],
            },
            {
                title: 'Gather: Finding What You Need',
                contributors: ['Jenna Hecker'],
                files: ['chapter4.pdf'],
            },
        ],
    },
    dkennepohl: {
        author: {
            username: 'dkennepohl',
            givenName: 'Dietmar',
            familyName: 'Kennepohl',
            affiliation: 'Athabasca University',
            country: 'CA',
        },
        series: 'Education',
        title: 'Accessible Elements: Teaching Science Online and at a Distance',
        abstract: 'Accessible Elements informs science educators about current practices in online and distance education: distance-delivered methods for laboratory coursework, the requisite administrative and institutional aspects of online and distance teaching, and the relevant educational theory.',
        keywords: ['Education'],
        files: ['intro.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf'],
        contributors: [
            {
                givenName: 'Terry',
                familyName: 'Anderson',
                affiliation: 'University of Calgary',
                email: 'tanderson@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Paul',
                familyName: 'Gorsky',
                affiliation: 'University of Alberta',
                email: 'pgorsky@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Gale',
                familyName: 'Parchoma',
                affiliation: 'Athabasca University',
                email: 'gparchoma@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Stuart',
                familyName: 'Palmer',
                affiliation: 'University of Alberta',
                email: 'spalmer@mailinator.com',
                country: 'CA',
            },
        ],
        chapters: [
            {
                title: 'Introduction',
                contributors: ['Dietmar Kennepohl'],
                files: ['intro.pdf'],
            },
            {
                title: 'Chapter 1: Interactions Affording Distance Science Education',
                contributors: ['Terry Anderson'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Chapter 2: Learning Science at a Distance: Instructional Dialogues and Resources',
                contributors: ['Paul Gorsky'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Chapter 3: Leadership Strategies for Coordinating Distance Education Instructional Development Teams',
                contributors: ['Gale Parchoma'],
                files: ['chapter3.pdf'],
            },
            {
                title: 'Chapter 4: Toward New Models of Flexible Education to Enhance Quality in Australian Higher Education',
                contributors: ['Stuart Palmer'],
                files: ['chapter4.pdf'],
            },
        ],
    },
    editorial: {
        title: 'Editorial',
        abstract: 'A Note From The Publisher',
        files: ['note.pdf'],
    },
    fperini: {
        author: {
            username: 'fperini',
            givenName: 'Fernando',
            familyName: 'Perini',
            affiliation: 'University of Sussex',
            country: 'CA',
        },
        series: 'Library & Information Studies',
        title: 'Enabling Openness: The future of the information society in Latin America and the Caribbean',
        abstract: 'In recent years, the Internet and other network technologies have emerged as a central issue for development in Latin America and the Caribbean. They have shown their potential to increase productivity and economic competitiveness, to create new ways to deliver education and health services, and to be driving forces for the modernization of the provision of public services.',
        keywords: ['Information', 'society', 'ICT'],
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf', 'chapter5.pdf'],
        contributors: [
            {
                givenName: 'Robin',
                familyName: 'Mansell',
                email: 'rmansell@mailinator.com',
                country: 'GB',
            },
            {
                givenName: 'Hernan',
                familyName: 'Galperin',
                email: 'hgalperin@mailinator.com',
                country: 'AR',
            },
            {
                givenName: 'Pablo',
                familyName: 'Bello',
                email: 'pbello@mailinator.com',
                country: 'CL',
            },
            {
                givenName: 'Eleonora',
                familyName: 'Rabinovich',
                email: 'erabinovich@mailinator.com',
                country: 'AR',
            },
        ],
        chapters: [
            {
                title: 'Internet, openness and the future of the information society in LAC',
                contributors: ['Fernando Perini'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Imagining the Internet: Open, closed or in between?',
                contributors: ['Robin Mansell'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'The internet in LAC will remain free, public and open over the next 10 years',
                contributors: ['Hernan Galperin'],
                files: ['chapter3.pdf'],
            },
            {
                title: 'Free Internet?',
                contributors: ['Pablo Bello'],
                files: ['chapter4.pdf'],
            },
            {
                title: 'Risks and challenges for freedom of expression on the internet',
                contributors: ['Eleonora Rabinovich'],
                files: ['chapter5.pdf'],
            },
        ],
    },
    jbrower: {
        author: {
            username: 'jbrower',
            givenName: 'Jennifer',
            familyName: 'Brower',
            affiliation: 'Buffalo National Park Foundation',
            country: 'CA',
        },
        title: 'Lost Tracks: Buffalo National Park, 1909-1939',
        abstract: 'While contemporaries and historians alike hailed the establishment of Buffalo National Park in Wainwright, Alberta as a wildlife saving effort, the political climate of the early 20th century worked against it. The Canadian Parks Branch was never sufficiently funded to operate BNP effectively or to remedy the crises the animals faced as a result. Cross-breeding experiments with bison and domestic cattle proved unfruitful. Attempts at commercializing the herd had no success. Ultimately, the Department of National Defence repurposed the park for military training and the bison disappeared once more.',
        keywords: ['Biography & Memoir', 'Environmental Studies', 'Political & International Studies'],
        files: [
            'intro.pdf',
            'chapter1.pdf',
            'chapter2.pdf',
            'chapter3.pdf',
            'chapter4.pdf',
            'chapter5.pdf',
            'conclusion.pdf',
            'bibliography.pdf',
            'index.pdf',
        ],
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
    },
    jlockehart: {
        author: {
            username: 'jlockehart',
            givenName: 'Jonathan',
            familyName: 'Locke Hart',
            affiliation: 'University of Alberta',
            country: 'CA',
        },
        title: 'Dreamwork',
        abstract: 'Dreamwork is a poetic exploration of the then and there, here and now, of landscapes and inscapes over time. It is part of a poetry series on dream and its relation to actuality. The poems explore past, present, and future in different places from Canada through New Jersey, New York and New England to England and Europe, part of the speaker’s journey. A typology of home and displacement, of natural beauty and industrial scars unfolds in the movement of the book.',
        files: ['intro.pdf', 'poems.pdf'],
        chapters: [
            {
                title: 'Introduction',
                contributors: ['Jonathan Locke Hart'],
                files: ['intro.pdf'],
            },
            {
                title: 'Poems',
                contributors: ['Jonathan Locke Hart'],
                files: ['poems.pdf'],
            },
        ],
    },
    lelder: {
        author: {
            username: 'lelder',
            givenName: 'Laurent',
            familyName: 'Elder',
            affiliation: 'International Development Research Centre',
            country: 'CA',
        },
        title: 'Connecting ICTs to Development',
        abstract: 'Over the past two decades, projects supported by the International Development Research Centre (IDRC) have critically examined how information and communications technologies (ICTs) can be used to improve learning, empower the disenfranchised, generate income opportunities for the poor, and facilitate access to healthcare in Africa, Asia, Latin America and the Caribbean. Considering that most development institutions and governments are currently attempting to integrate ICTs into their practices, it is an opportune time to reflect on the research findings that have emerged from IDRC’s work and research in this area.',
        keywords: ['International Development', 'ICT'],
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
        contributors: [
            {
                givenName: 'Heloise',
                familyName: 'Emdon',
                email: 'lelder@mailinator.com',
                country: 'CA',
                role: 'Volume editor',
            },
            {
                givenName: 'Frank',
                familyName: 'Tulus',
                email: 'ftulus@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Raymond',
                familyName: 'Hyma',
                email: 'rhyma@mailinator.com',
                country: 'AR',
            },
            {
                givenName: 'John',
                familyName: 'Valk',
                email: 'jvalk@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Khaled',
                familyName: 'Fourati',
                email: 'fkourati@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Jeremy',
                familyName: 'de Beer',
                email: 'jdebeer@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Sara',
                familyName: 'Bannerman',
                email: 'sbannerman@mailinator.com',
                country: 'CA',
            },
        ],
        chapters: [
            {
                title: 'Catalyzing Access through Social and Technical Innovation',
                contributors: ['Frank Tulus', 'Raymond Hyma'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Catalyzing Access via Telecommunications Policy',
                contributors: ['John Valk', 'Khaled Fourati'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Access to Knowledge as a New Paradigm for Research on ICTs and Intellectual Property',
                contributors: ['Jeremy de Beer', 'Sara Bannerman'],
                files: ['chapter3.pdf'],
            },
        ],
    },
    mally: {
        author: {
            username: 'mally',
            givenName: 'Mohamed',
            familyName: 'Ally',
            affiliation: 'Athabasca University',
            country: 'CA',
        },
        title: 'Mobile Learning: Transforming the Delivery of Education and Training',
        abstract: 'This collection is for anyone interested in the use of mobile technology for various distance learning applications. Readers will discover how to design learning materials for delivery on mobile technology and become familiar with the best practices of other educators, trainers, and researchers in the field, as well as the most recent initiatives in mobile learning research. Businesses and governments can learn how to deliver timely information to staff using mobile devices. Professors can use this book as a textbook for courses on distance education, mobile learning, and educational technology.',
        keywords: ['Educational Technology'],
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
        contributors: [
            {
                givenName: 'John',
                familyName: 'Traxler',
                email: 'jtraxler@mailinator.com',
                country: 'GB',
            },
            {
                givenName: 'Marguerite',
                familyName: 'Koole',
                email: 'mkoole@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Torstein',
                familyName: 'Rekkedal',
                email: 'trekkedal@mailinator.com',
                country: 'NO',
            },
        ],
        chapters: [
            {
                title: 'Current State of Mobile Learning',
                contributors: ['John Traxler'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'A Model for Framing Mobile Learning',
                contributors: ['Marguerite Koole'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Mobile Distance Learning with PDAs: Development and Testing of Pedagogical and System Solutions Supporting Mobile Distance Learners',
                contributors: ['Torstein Rekkedal'],
                files: ['chapter3.pdf'],
            },
        ],
    },
    mdawson: {
        author: {
            username: 'mdawson',
            givenName: 'Michael',
            familyName: 'Dawson',
            affiliation: 'University of Alberta',
            country: 'CA',
        },
        series: 'Psychology',
        title: 'From Bricks to Brains: The Embodied Cognitive Science of LEGO Robots',
        abstract: 'From Bricks to Brains introduces embodied cognitive science, and illustrates its foundational ideas through the construction and observation of LEGO Mindstorms robots. Discussing the characteristics that distinguish embodied cognitive science from classical cognitive science, From Bricks to Brains places a renewed emphasis on sensing and acting, the importance of embodiment, the exploration of distributed notions of control, and the development of theories by synthesizing simple systems and exploring their behaviour. Numerous examples are used to illustrate a key theme: the importance of an agent’s environment. Even simple agents, such as LEGO robots, are capable of exhibiting complex behaviour when they can sense and affect the world around them.',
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
    },
    mforan: {
        author: {
            username: 'mforan',
            givenName: 'Max',
            familyName: 'Foran',
            affiliation: 'University of Calgary',
            country: 'CA',
        },
        title: 'Expansive Discourses: Urban Sprawl in Calgary, 1945-1978',
        abstract: 'A groundbreaking study of urban sprawl in Calgary after the Second World War. The interactions of land developers and the local government influenced how the pattern grew: developers met market demands and optimized profits by building houses as efficiently as possible, while the City had to consider wider planning constraints and infrastructure costs. Foran examines the complexity of their interactions from a historical perspective, why each party acted as it did, and where each can be criticized.',
        files: ['chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf'],
        chapters: [
            {
                title: 'Setting the Stage',
                contributors: ['Max Foran'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Going It Alone, 1945-1954',
                contributors: ['Max Foran'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Establishing the Pattern, 1955-1962',
                contributors: ['Max Foran'],
                files: ['chapter3.pdf'],
            },
        ],
    },
    mpower: {
        author: {
            username: 'mpower',
            givenName: 'Michael',
            familyName: 'Power',
            affiliation: 'London School of Economics',
            country: 'CA',
        },
        title: 'A Designer\'s Log: Case Studies in Instructional Design',
        abstract: 'Books and articles on instructional design in online learning abound but rarely do we get such a comprehensive picture of what instructional designers do, how they do it, and the problems they solve as their university changes. Power documents the emergence of an adapted instructional design model for transforming courses from single-mode to dual-mode instruction, making this designer’s log a unique contribution to the fi eld of online learning.',
        files: ['foreward.pdf', 'preface.pdf', 'cases.pdf', 'conclusion.pdf', 'bibliography.pdf'],
        chapters: [
            {
                title: 'Foreward',
                contributors: ['Michael Power'],
                files: ['foreward.pdf'],
            },
            {
                title: 'Preface',
                contributors: ['Michael Power'],
                files: ['preface.pdf'],
            },
            {
                title: 'The Case Studies',
                contributors: ['Michael Power'],
                files: ['cases.pdf'],
            },
            {
                title: 'Conclusion',
                contributors: ['Michael Power'],
                files: ['conclusion.pdf'],
            },
            {
                title: 'Bibliography',
                contributors: ['Michael Power'],
                files: ['bibliography.pdf'],
            },
        ],
    },
    msmith: {
        author: {
            username: 'msmith',
            givenName: 'Matthew',
            familyName: 'Smith',
            affiliation: 'International Development Research Centre',
            country: 'CA',
        },
        title: 'Open Development: Networked Innovations in International Development',
        abstract: 'The emergence of open networked models made possible by digital technology has the potential to transform international development. Open network structures allow people to come together to share information, organize, and collaborate. Open development harnesses this power to create new organizational forms and improve people’s lives; it is not only an agenda for research and practice but also a statement about how to approach international development. In this volume, experts explore a variety of applications of openness, addressing challenges as well as opportunities.',
        keywords: ['International Development', 'ICT'],
        files: ['preface.pdf', 'introduction.pdf', 'chapter1.pdf', 'chapter2.pdf', 'chapter3.pdf', 'chapter4.pdf'],
        contributors: [
            {
                givenName: 'Yochai',
                familyName: 'Benkler',
                email: 'ybenkler@mailinator.com',
                country: 'US',
            },
            {
                givenName: 'Katherine',
                familyName: 'Reilly',
                email: 'kreilly@mailinator.com',
                country: 'CA',
            },
            {
                givenName: 'Melissa',
                familyName: 'Loudon',
                email: 'mloudon@mailinator.com',
                country: 'US',
            },
            {
                givenName: 'Ulrike',
                familyName: 'Rivett',
                email: 'urivett@mailinator.com',
                country: 'SA',
            },
            {
                givenName: 'Mark',
                familyName: 'Graham',
                email: 'mgraham@mailinator.com',
                country: 'GB',
            },
            {
                givenName: 'Håvard',
                familyName: 'Haarstad',
                email: 'hhaarstad@mailinator.com',
                country: 'NO',
            },
            {
                givenName: 'Marshall',
                familyName: 'Smith',
                email: 'masmith@mailinator.com',
                country: 'US',
            },
        ],
        chapters: [
            {
                title: 'Preface',
                contributors: ['Yochai Benkler'],
                files: ['preface.pdf'],
            },
            {
                title: 'Introduction',
                contributors: ['Matthew Smith', 'Katherine Reilly'],
                files: ['introduction.pdf'],
            },
            {
                title: 'The Emergence of Open Development in a Network Society',
                contributors: ['Matthew Smith', 'Katherine Reilly'],
                files: ['chapter1.pdf'],
            },
            {
                title: 'Enacting Openness in ICT4D Research',
                contributors: ['Melissa Loudon', 'Ulrike Rivett'],
                files: ['chapter2.pdf'],
            },
            {
                title: 'Transparency and Development: Ethical Consumption through Web 2.0 and the Internet of Things',
                contributors: ['Mark Graham', 'Håvard Haarstad'],
                files: ['chapter3.pdf'],
            },
            {
                title: 'Open Educational Resources: Opportunities and Challenges for the Developing World',
                contributors: ['Marshall Smith'],
                files: ['chapter4.pdf'],
            },
        ],
    },
};
