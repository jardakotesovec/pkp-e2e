/**
 * @file dataset/apps/ojs/content/data.js
 *
 * What the data suite's content specs submit through its API helper
 * (createSubmissionWithApi): each author's registration, the section, the
 * title, abstract and keywords, and the co-authors. The values are the
 * specs' own (cypress/tests/data/60-content/<Name>Submission.cy.js).
 */
'use strict';

module.exports = {
    ccorino: {
        author: {
            username: 'ccorino',
            givenName: 'Carlo',
            familyName: 'Corino',
            affiliation: 'University of Bologna',
            country: 'IT',
        },
        section: 'Articles',
        title: 'The influence of lactation on the quantity and quality of cashmere production',
        abstract:
            'The effects of pressed beet pulp silage (PBPS) replacing barley for 10% and 20% (DM basis) were studied on heavy pigs fed dairy whey-diluted diets. 60 Hypor pigs (average initial weight of 28 kg), 30 barrows and 30 gilts, were homogeneously allocated to three exper- imental groups: T1 (control) in which pigs were fed a traditional sweet whey- diluted diet (the ratio between whey and dry matter was 4.5/1); T2 in which PBPS replaced barley for 10% (DM basis) during a first period (from the beginning to the 133rd day of trial) and thereafter for 20% (DM basis); T3 in which PBPS replaced barley for 20% (DM basis) throughout the experimental period. In diets T2 and T3 feed was dairy whey-diluted as in group T1. No significant (P>0.05) differences were observed concerning growth parameters (ADG and FCR). Pigs on diets contain- ing PBPS showed significantly higher (P<0.05) percentages of lean cuts and lower percentages of fat cuts. On the whole, ham weight losses during seasoning were moderate but significantly (P<0.05) more marked for PBPS-fed pigs as a prob- able consequence of their lower adiposity degree. Fatty acid composition of ham fat was unaffected by diets. With regard to m. Semimembranosus colour, pigs receiving PBPS showed lower (P<0.05) "L", "a" and "Chroma" values. From an economical point of view it can be concluded that the use of PBPS (partially replacing barley) and dairy whey in heavy pig production could be of particular interest in areas where both these by products are readily available.',
        keywords: ['pigs', 'food security'],
    },
    ckwantes: {
        author: {
            username: 'ckwantes',
            givenName: 'Catherine',
            familyName: 'Kwantes',
            affiliation: 'University of Windsor',
            country: 'CA',
        },
        section: 'Articles',
        title: 'The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence',
        abstract:
            'Archival data from an attitude survey of employees in a single multinational organization were used to examine the degree to which national culture affects the nature of job satisfaction. Responses from nine countries were compiled to create a benchmark against which nations could be individually compared. Factor analysis revealed four factors: Organizational Communication, Organizational Efficiency/Effectiveness, Organizational Support, and Personal Benefit. Comparisons of factor structures indicated that Organizational Communication exhibited the most construct equivalence, and Personal Benefit the least. The most satisfied employees were those from China, and the least satisfied from Brazil, consistent with previous findings that individuals in collectivistic nations report higher satisfaction. The research findings suggest that national cultural context exerts an effect on the nature of job satisfaction.',
        keywords: ['employees', 'survey'],
    },
    cmontgomerie: {
        author: {
            username: 'cmontgomerie',
            givenName: 'Craig',
            familyName: 'Montgomerie',
            affiliation: 'University of Alberta',
            country: 'CA',
        },
        section: 'Articles',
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
    },
    ddiouf: {
        author: {
            username: 'ddiouf',
            givenName: 'Diaga',
            familyName: 'Diouf',
            affiliation: 'Alexandria University',
            country: 'EG',
        },
        section: 'Articles',
        title: 'Genetic transformation of forest trees',
        abstract:
            'In this review, the recent progress on genetic transformation of forest trees were discussed. Its described also, different applications of genetic engineering for improving forest trees or understanding the mechanisms governing genes expression in woody plants.',
    },
    dphillips: {
        author: {
            username: 'dphillips',
            givenName: 'Dana',
            familyName: 'Phillips',
            affiliation: 'University of Toronto',
            country: 'CA',
        },
        section: 'Articles',
        title: "Investigating the Shared Background Required for Argument: A Critique of Fogelin's Thesis on Deep Disagreement",
        abstract:
            'Robert Fogelin claims that interlocutors must share a framework of background beliefs and commitments in order to fruitfully pursue argument. I refute Fogelin’s claim by investigating more thoroughly the shared background required for productive argument. I find that this background consists not in any common beliefs regarding the topic at hand, but rather in certain shared pro-cedural commitments and competencies. I suggest that Fogelin and his supporters mistakenly view shared beliefs as part of the required background for productive argument because these procedural com-mitments become more difficult to uphold when people’s beliefs diverge widely regarding the topic at hand.',
    },
    dsokoloff: {
        author: {
            username: 'dsokoloff',
            givenName: 'Domatilia',
            familyName: 'Sokoloff',
            affiliation: 'University College Cork',
            country: 'IE',
        },
        section: 'Articles',
        title: 'Developing efficacy beliefs in the classroom',
        abstract:
            'A major goal of education is to equip children with the knowledge, skills and self-belief to be confident and informed citizens - citizens who continue to see themselves as learners beyond graduation. This paper looks at the key role of nurturing efficacy beliefs in order to learn and participate in school and society. Research findings conducted within a social studies context are presented, showing how strategy instruction can enhance self-efficacy for learning. As part of this research, Creative Problem Solving (CPS) was taught to children as a means to motivate and support learning. It is shown that the use of CPS can have positive effects on self-efficacy for learning, and be a valuable framework to involve children in decision-making that leads to social action. Implications for enhancing self-efficacy and motivation to learn in the classroom are discussed.',
        keywords: ['education', 'citizenship'],
    },
    eostrom: {
        author: {
            username: 'eostrom',
            givenName: 'Elinor',
            familyName: 'Ostrom',
            affiliation: 'Indiana University',
            country: 'US',
        },
        section: 'Articles',
        title: 'Traditions and Trends in the Study of the Commons',
        abstract:
            'The study of the commons has expe- rienced substantial growth and development over the past decades.1 Distinguished scholars in many disciplines had long studied how specific resources were managed or mismanaged at particular times and places (Coward 1980; De los Reyes 1980; MacKenzie 1979; Wittfogel 1957), but researchers who studied specific commons before the mid-1980s were, however, less likely than their contemporary colleagues to be well informed about the work of scholars in other disciplines, about other sec- tors in their own region of interest, or in other regions of the world.',
        keywords: ['Common pool resource', 'common property', 'intellectual developments'],
        contributors: [
            {
                givenName: 'Frank',
                familyName: 'van Laerhoven',
                affiliation: 'Indiana University',
                email: 'fvanlaerhoven@mailinator.com',
                country: 'US',
            },
        ],
    },
    fpaglieri: {
        author: {
            username: 'fpaglieri',
            givenName: 'Fabio',
            familyName: 'Paglieri',
            affiliation: 'University of Rome',
            country: 'IT',
        },
        section: 'Reviews',
        title: 'Hansen & Pinto: Reason Reclaimed',
        abstract: 'None.',
    },
    jnovak: {
        author: {
            username: 'jnovak',
            givenName: 'John',
            familyName: 'Novak',
            affiliation: 'Aalborg University',
            country: 'DK',
        },
        section: 'Articles',
        title: 'Condensing Water Availability Models to Focus on Specific Water Management Systems',
        abstract:
            'The Texas Water Availability Modeling System is routinely applied in administration of the water rights permit system, regional and statewide planning, and an expanding variety of other endeavors. Modeling water management in the 23 river basins of the state reflects about 8,000 water right permits and 3,400 reservoirs. Datasets are necessarily large and complex to provide the decision-support capabilities for which the modeling system was developed. New modeling features are being added, and the different types of applications are growing. Certain applications are enhanced by simplifying the simulation input datasets to focus on particular water management systems. A methodology is presented for developing a condensed dataset for a selected reservoir system that reflects the impacts of all the water rights and accompanying reservoirs removed from the original complete dataset. A set of streamflows is developed that represents flows available to the selected system considering the effects of all the other water rights in the river basin contained in the original complete model input dataset that are not included in the condensed dataset. The methodology is applied to develop a condensed model of the Brazos River Authority reservoir system based on modifying the Texas Water Availability Modeling System dataset for the Brazos River Basin.',
        keywords: ['water'],
    },
    kalkhafaji: {
        author: {
            username: 'kalkhafaji',
            givenName: 'Karim',
            familyName: 'Al-Khafaji',
            affiliation: 'Stanford University',
            country: 'US',
        },
        section: 'Articles',
        title: 'Learning Sustainable Design through Service',
        abstract:
            'Environmental sustainability and sustainable development principles are vital topics that engineering education has largely failed to address. Service-learning, which integrates social service into an academic setting, is an emerging tool that can be leveraged to teach sustainable design to future engineers. We present a model of using service-learning to teach sustainable design based on the experiences of the Stanford chapter of Engineers for a Sustainable World. The model involves the identification of projects and partner organizations, a student led, project-based design course, and internships coordinated with partner organizations. The model has been very successful, although limitations and challenges exist. These are discussed along with future directions for expanding the model.',
        keywords: ['Development', 'engineering education', 'service learning', 'sustainability'],
        contributors: [
            {
                givenName: 'Margaret',
                familyName: 'Morse',
                affiliation: 'Stanford University',
                email: 'mmorse@mailinator.com',
                country: 'US',
            },
        ],
    },
    lchristopher: {
        author: {
            username: 'lchristopher',
            givenName: 'Leo',
            familyName: 'Christopher',
            affiliation: 'Australian National University',
            country: 'AU',
        },
        section: 'Articles',
        title: 'Sodium butyrate improves growth performance of weaned piglets during the first period after weaning',
        abstract:
            'The aim of this study was to assess the influence of long-term fat supplementation on the fatty acid profile of heavy pig adipose tissue. Fifty-four Large White barrows, averaging 25 kg LW, were randomized (matched weights) to one of three isoenergetic diets supplemented with either tallow (TA), maize oil (MO), or rapeseed oil (RO). The fats were supplement- ed at 3% as fed from 25 to 110 kg LW, and at 2.5 % from 110 kg to slaughtering. Following slaughter at about 160 kg LW, backfat samples were collected from ten animals per treatment and analyzed. Fatty acid composition of backfat close- ly reflected the fatty acid composition of the supplemented fats. The backfat of pigs fed TA had the highest saturated fatty acid content (SFA) (P&lt;0.01); those fed MO had the highest content in polyunsaturated fatty acid (PUFA) and the lowest in monounsaturated fatty acid (MUFA) content; those fed RO had the highest content of linolenic acid (C18:3) and cis 11- ecosenoic acid (C20:1). Only MO treatment had an effect on linoleic acid levels and the iodine value (IV) of backfat, result- ing in levels higher than those (IV = 70; C18:2 = 15%) accepted by the Parma Consortium for dry-cured ham. The IV and unsaturation index in both layers of subcutaneous backfat tissue differed significantly between treatments. These results show that long-term dietary supplementation with different fats changes the fatty acid profile of heavy pig adipose tissue. Supplementation with rapeseed oil increases the proportion of “healthy” fatty acids in pig fat, thereby improving the nutritional quality, however the effects on the technological quality of the fat must be carefully assessed.',
        keywords: ['pigs', 'food security'],
    },
    lkumiega: {
        author: {
            username: 'lkumiega',
            givenName: 'Lise',
            familyName: 'Kumiega',
            affiliation: 'University of Cape Town',
            country: 'ZA',
        },
        section: 'Articles',
        title: 'Hydrologic Connectivity in the Edwards Aquifer between San Marcos Springs and Barton Springs during 2009 Drought Conditions',
        abstract:
            'The Edwards Aquifer serves as the primary water supply in South-Central Texas and is the source for several major springs. In developing a plan to protect endangered species immediately downstream of San Marcos Springs, questions have been raised regarding the established concept of a hydrologic divide between the San Antonio and Barton Springs segments of the Edwards Aquifer during drought conditions. To address these questions, a water-level data collection program and a hydrogeologic study was conducted. An analysis of groundwater-level data indicate that a groundwater divide exists in the vicinity of the surface drainage divide between Onion Creek and Blanco River during wet and normal hydrologic conditions. However, analysis of data collected during the 2009 drought suggests that the groundwater divide dissipated and no longer hydrologically separated the two segments. As a result, there is potential for groundwater to flow past San Marcos Springs toward Barton Springs during major droughts. The implications for this have bearings on the management and availability of groundwater in the Edwards Aquifer. Assessments of simulations from a numerical model suggest 5 cfs could be flowing past San Marcos toward Barton springs under drought conditions. The groundwater divide appears to be influenced by recharge along Onion Creek and Blanco River and appears to be vulnerable to extended periods of little or no recharge and extensive pumping in the vicinity of Kyle and Buda. The 2009 data set shows a very low gradient in the potentiometric surface between San Marcos Springs and Kyle with very little variation in levels between drought and non-drought periods. From Kyle toward Barton Springs, the potentiometric surface slopes significantly to the north and has dramatic changes in levels between drought and non-drought periods. The source and nature of the discontinuity of the change in potentiometric gradients and dynamic water level response at Kyle is unknown. Structural influences or hydraulic properties inherent in the aquifer could be the cause of this discontinuity and may also influence the degree of hydrologic connection between San Marcos and Barton Springs. Rapid population growth and increased water demands in the Kyle and Buda areas necessitates a continual groundwater level monitoring program between San Marcos Springs and Buda to provide data for future hydrogeologic and trend analyses.',
        keywords: ['water'],
    },
    pdaniel: {
        author: {
            username: 'pdaniel',
            givenName: 'Patricia',
            familyName: 'Daniel',
            affiliation: 'University of Wolverhampton',
            country: 'GB',
        },
        section: 'Articles',
        title: 'Towards Designing an Intercultural Curriculum: A Case Study from the Atlantic Coast of Nicaragua',
        abstract:
            'One of the challenges still to be met in the 21st century is that of genuinely embracing diversity. How can education help to overcome the barriers that continue to exist between people on the basis of language, culture and gender? This case study takes the Atlantic Coast of Nicaragua as an example of a multilingual/multiethnic region and examines how the community university URACCAN is contributing to the development of interculturality. It describes participatory research that was carried out with university staff and students with the intention of defining an intercultural curriculum and appropriate strategies for delivering such. One model used as a basis for discussions was the Model for Community Understanding from the Wales Curriculum Council, which emphasises the belonging of the individual to different communities or cultures at the same time. Factors supporting the development of an intercultural curriculum include the university’s close involvement with the ethnic communities it serves. However, ethno-linguistic power relations within the region and the country as a whole, still militate against egalitarianism within the university. The research highlights the importance of participatory pedagogy as the basis for promoting interculturality and achieving lasting social transformation.',
        keywords: [
            '21st Century',
            'Diversity',
            'Multilingual',
            'Multiethnic',
            'Participatory Pedagogy',
            'Language',
            'Culture',
            'Gender',
            'Egalitarianism',
            'Social Transformation',
        ],
    },
    rbaiyewu: {
        author: {
            username: 'rbaiyewu',
            givenName: 'Rana',
            familyName: 'Baiyewu',
            affiliation: 'University of Nairobi',
            country: 'KE',
        },
        section: 'Articles',
        title: 'Yam diseases and its management in Nigeria',
        abstract:
            'This review presents different diseases associated with yam and the management strategies employed in combating its menace in Nigeria. The field and storage diseases are presented, anthracnose is regarded as the most widely spread of all the field diseases, while yam mosaic virus disease is considered to cause the most severe losses in yams. Dry rot is considered as the most devastating of all the storage diseases of yam. Dry rot of yams alone causes a marked reduction in the quantity, marketable value and edible portions of tubers and those reductions are more severe in stored yams. The management strategies adopted and advocated for combating the field diseases includes the use of crop rotation, fallowing, planting of healthy material, the destruction of infected crop cultivars and the use of resistant cultivars. With regards to the storage diseases, the use of Tecto (Thiabendazole), locally made dry gins or wood ash before storage has been found to protect yam tubers against fungal infection in storage. Finally, processing of yam tubers into chips or cubes increases its shelf live for a period of between 6 months and one year.',
    },
    rrossi: {
        author: {
            username: 'rrossi',
            givenName: 'Rosanna',
            familyName: 'Rossi',
            affiliation: 'Barcelona University',
            country: 'ES',
        },
        section: 'Articles',
        title: 'Influence of long-term nutrition with different dietary fats on fatty acid composition of heavy pigs backfat',
        abstract:
            'Aim of this research is to provide a general situation of cattle slaughtered in Cameroon, as a representative example for the Central African Sub-region. The quality and safety of beef from the abattoir of Yaoundé, the largest in Cameroon, were considered. From January 2009 to March 2012, the pre-slaughter conditions and characteristics of 1953 cattle carcasses were recorded, as well as the pH of m. longissimus thoracis 24 h after slaughter. From these carcasses, 60 were selected to represent the bulls slaughtered. The quality parameters and composition of m. longissimus thoracis were carried out. The origin of most of the cattle was the Guinea High Savannah (74.6%), and transhumance was the common production system (75.5%). Gudali (45.6%), White Fulani (33.3%) and Red Mbororo (20.3%) breeds were predominant. Carcass weight was affected by rearing system and cattle category, and it markedly varied during year. Considering meat quality, the fat content was low (1.2%) and similar between breeds, moreover Gudali showed the toughest meat. Of the cows slaughtered, 27% were pregnant and the most common abnormal conditions encountered were ectoparasites, fatigue, lameness, fungal-like skin lesions, enlarged lymph nodes, respiratory distress, nodular lesions. More than 20% of the carcasses had some organs condemned, mainly for liver flukes (5.17%), and 1.0% of them were completely condemned due to tuberculosis, that also affected 3.28% of lungs. These data could aid authorities draw up programmes with the aim to strengthen cattle production, improve beef supply, control and prevent the observed diseases, and promote the regional trade.',
        keywords: ['cattle', 'food security'],
    },
    vkarbasizaed: {
        author: {
            username: 'vkarbasizaed',
            givenName: 'Vajiheh',
            familyName: 'Karbasizaed',
            affiliation: 'University of Tehran',
            country: 'IR',
        },
        section: 'Articles',
        title: 'Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran',
        abstract:
            'The antimicrobial, heavy metal resistance patterns and plasmid profiles of Coliforms (Enterobacteriacea) isolated from nosocomial infections and healthy human faeces were compared. Fifteen of the 25 isolates from nosocomial infections were identified as Escherichia coli, and remaining as Kelebsiella pneumoniae. Seventy two percent of the strains isolated from nosocomial infections possess multiple resistance to antibiotics compared to 45% of strains from healthy human faeces. The difference between minimal inhibitory concentration (MIC) values of strains from clinical cases and from faeces for four heavy metals (Hg, Cu, Pb, Cd) was not significant. However most strains isolated from hospital were more tolerant to heavy metal than those from healthy persons. There was no consistent relationship between plasmid profile group and antimicrobial resistance pattern, although a conjugative plasmid (>56.4 kb) encoding resistance to heavy metals and antibiotics was recovered from eight of the strains isolated from nosocomial infections. The results indicate multidrug-resistance coliforms as a potential cause of nosocomial infection in this region.',
    },
    vwilliamson: {
        author: {
            username: 'vwilliamson',
            givenName: 'Valerie',
            familyName: 'Williamson',
            affiliation: 'University of Windsor',
            country: 'CA',
        },
        section: 'Articles',
        title: 'Self-Organization in Multi-Level Institutions in Networked Environments',
        abstract:
            'We compare a setting where actors individually decide whom to sanction with a setting where sanctions are only implemented when actors collectively agree that a certain actor should be sanctioned. Collective sanctioning decisions are problematic due to the difficulty of reaching consensus. However, when a decision is made collectively, perverse sanctioning (e.g. punishing high contributors) by individual actors is ruled out. Therefore, collective sanctioning decisions are likely to be in the interest of the whole group.',
        keywords: ['Self-Organization', 'Multi-Level Institutions', 'Goverance'],
    },
    zwoods: {
        author: {
            username: 'zwoods',
            givenName: 'Zita',
            familyName: 'Woods',
            affiliation: 'CUNY',
            country: 'US',
        },
        section: 'Reviews',
        title: 'Finocchiaro: Arguments About Arguments',
        abstract: 'None.',
    },
};
