_Generated from the scripts by `node dataset/build.js ops --describe --write`; do not edit._

# The OPS dataset

What `node dataset/build.js ops` builds on a fresh OPS install, stage by stage: the setup, then 19 submissions. A submission's ID is its place in the build order; "Ends in" is its stage and status at the end, as `docs/process/dataset.md` words them. Every password is the username twice (`admin`: `admin`). "Through the wizard" means the author went through the submission wizard's screens; "through the API path" means the submission was made in one go, the shortcut the Cypress data suite takes.

## Setup

- **install**: OPS installed with English and French (Canada); the site administrator is `admin`.
- **context**: `admin` creates the preprint server `publicknowledge`, "Public Knowledge Preprint Server", in English (primary) and French, French also for forms and submissions; the settings wizard and the server settings give it its description, a search description and a custom meta tag, acronym JPKPKP, a mailing address, and Ramiro Vaca as contact and support.
- **users**: `admin` invites the server's team, and each accepts through the invitation mail: `rvaca` and `dbarnes` (Preprint Server manager); `dbuskins`, `sberardo` and `minoue` (Moderator). Authors register later, each before their preprint.
- **submission-groups**: `admin` makes `dbuskins` and `sberardo` the moderators of the Preprints section, so both are assigned to every preprint (`minoue` moderates none), and adds 7 categories: Social Sciences, Sociology (under Social Sciences), Anthropology (under Social Sciences), Applied Science, Computer Science (under Applied Science), Computer Vision (under Computer Science) and Engineering (under Applied Science). No preprint is put in one.

## Submissions

| ID | Author | Title | Ends in | What it is |
|---|---|---|---|---|
| 1 | `ccorino` | The influence of lactation on the quantity and quality of cashmere production | Production | `ccorino` submits through the API path, with its PDF galley; nobody posts it. The preprint waiting to be posted. |
| 2 | `ckwantes` | The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence | Done, published | The preprint made through the wizard: `ckwantes` adds its PDF galley, two keywords and co-author Urho Kekkonen and submits; `dbarnes` posts it. |
| 3 | `cmontgomerie` | Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice | Done, published (2 versions) | The preprint with two versions, both posted. `cmontgomerie` submits through the API path, with co-author Mark Irvine and seven keywords; `dbarnes` adds the keyword "employees" and posts it, then makes version 2 (Author's Original, a major version), sets its copyright holder to Craig Montgomerie and posts it too. |
| 4 | `ddiouf` | Genetic transformation of forest trees | Production, declined | `ddiouf` submits through the API path, and `dbarnes` declines it: the declined preprint. |
| 5 | `dphillips` | Investigating the Shared Background Required for Argument: A Critique of Fogelin's Thesis on Deep Disagreement | Done, published | `dphillips` submits through the API path, and `dbarnes` posts it. |
| 6 | `dsokoloff` | Developing efficacy beliefs in the classroom | Done, published | `dsokoloff` submits through the API path, and `dbarnes` posts it. |
| 7 | `eostrom` | Developing efficacy beliefs in the classroom | Done, published | `eostrom` submits through the API path, with co-author Frank van Laerhoven, and `dbarnes` posts it. Its title is that of `dsokoloff`'s preprint, as in the Cypress data suite, so two preprints share a title. |
| 8 | `fpaglieri` | Hansen & Pinto: Reason Reclaimed | Done, published | `fpaglieri` submits through the API path, and `dbarnes` posts it. Its title holds a bare "&". |
| 9 | `jmwandenga` | Signalling Theory Dividends: A Review Of The Literature And Empirical Evidence | Done, published | `jmwandenga` submits through the API path, and `dbarnes` posts it. |
| 10 | `jnovak` | Condensing Water Availability Models to Focus on Specific Water Management Systems | Done, published | `jnovak` submits through the API path, and `dbarnes` posts it. |
| 11 | `kalkhafaji` | Learning Sustainable Design through Service | Done, published | `kalkhafaji` submits through the API path, with co-author Margaret Morse, and `dbarnes` posts it. |
| 12 | `lchristopher` | Sodium butyrate improves growth performance of weaned piglets during the first period after weaning | Done, published | `lchristopher` submits through the API path, and `dbarnes` posts it. |
| 13 | `lkumiega` | Hydrologic Connectivity in the Edwards Aquifer between San Marcos Springs and Barton Springs during 2009 Drought Conditions | Done, published | `lkumiega` submits through the API path, and `dbarnes` posts it. |
| 14 | `pdaniel` | Towards Designing an Intercultural Curriculum: A Case Study from the Atlantic Coast of Nicaragua | Done, published | `pdaniel` submits through the API path, and `dbarnes` posts it. It has ten keywords. |
| 15 | `rbaiyewu` | Yam diseases and its management in Nigeria | Done, published | `rbaiyewu` submits through the API path, and `dbarnes` posts it. |
| 16 | `rrossi` | Influence of long-term nutrition with different dietary fats on fatty acid composition of heavy pigs backfat | Done, published | `rrossi` submits through the API path, and `dbarnes` posts it. |
| 17 | `vkarbasizaed` | Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran | Done, published | `vkarbasizaed` submits through the API path, and `dbarnes` posts it. |
| 18 | `vwilliamson` | Self-Organization in Multi-Level Institutions in Networked Environments | Done, published | `vwilliamson` submits through the API path, and `dbarnes` posts it. |
| 19 | `zwoods` | Finocchiaro: Arguments About Arguments | Done, published | `zwoods` submits through the API path, and `dbarnes` posts it. |
