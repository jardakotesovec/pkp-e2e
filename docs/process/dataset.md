# The default test dataset

PKP's default test dataset (<https://github.com/pkp/datasets>) is the
install every PKP developer, test server and CI run starts from: one
context per app, in English and French, a roster of editors, reviewers
and authors, and a set of submissions in every stage. pkp's CI rebuilds
it from the apps' Cypress data tests, one dump per app, branch and
database (`<app>/<branch>/<dbms>/`: `database.sql`, `config.inc.php`,
`files/`, `public/`). The team has it; the campaign's own seed
(`publicknowledge` with the roster of `users.md`) they do not. So the
steps of an issue report (`REPORT.md`) start from this dataset, and a
walk that proves them runs on a **dataset fleet**, which holds exactly
what the team's installs hold (harness.md "Dataset fleets").

## Writing steps against it

- Name the dataset once, before the steps: "PKP's default test dataset
  for `main`" (or `stable-3_5_0`), as `npm run fetch-datasets` fetched
  it; the tables below say which pkp/datasets commit they were read from.
- Sign in by username: every user's password is the username twice
  (`dbarnes` / `dbarnesdbarnes`); the site administrator is `admin` /
  `admin`. Pick the user by role from the tables below: `dbarnes` is the
  editor (a manager-level group, so every submission is open to him;
  assigned to all of OJS's, a few of OMP's, none of OPS's), `rvaca` the
  manager, `dbuskins`, `sberardo`, `minoue` section editors (series
  editors, moderators), and each author account owns one submission.
  As on the campaign's fleets (seed-facts.md "Install defaults"), an
  editor or manager lands on the dashboard's "Assigned to me" (empty for
  `rvaca`; "Active submissions" lists every one), the one context leaves
  out the Site Settings tabs a second context brings ("Appearance",
  "Plugins", "Navigation" among them), and DOIs are on for the first kind
  with no prefix and no agency, so the DOIs "Setup" form refuses a save
  until a prefix is set (U09, U19, U45, U54, U57, U63 issue walks);
  "Enable announcements" is unticked in all three apps, so an
  announcement's public page answers 404 until it is ticked (U49 claim
  check I23F, 2026-10-23). A context created on screen is not public
  until its "Enable this … to appear publicly on the site" box is
  ticked, so until then the site's address still redirects to
  `publicknowledge` (U10 claim check I23H, 2026-10-23). No "Publisher
  ID" kind was ever saved (`enablePublisherId` has no row in any app;
  the boxes are on Settings › Workflow › Submission › "Metadata", and one
  "Save" with none ticked stores `[]`), and OJS and OMP hold Static
  Pages' tables with its version 1.2.0.0 current, OPS neither (U44 and
  U62 claim checks I05A, I05B, 2026-11-05).
- Name a submission by its ID and title ("open submission 7,
  'Developing efficacy beliefs in the classroom'"), and the context by its
  path, `publicknowledge` in all three apps. "(2 versions)" in the tables
  may mean an unpublished latest version beside the published one (OJS
  submission 1's 1.1), and the workflow opens on the latest: a step on the
  published version picks it in the Publication menu ("All Versions" on
  3.5) (U13, U19, U44 issue walks).
- The dataset's PDF galleys and formats hold one line of text, "Dummy
  document", so the PDF reader's search, text layer and selection can
  be probed on them; the campaign fixture `article.pdf` holds no text
  (U13 H09, 2026-11-09).
- Two facts no table shows. OMP book 4's only publication format, "PDF",
  is remotely hosted, so its window has no "Identifiers" tab: a walk that
  needs one adds a format on screen. And every account's password is
  stored at bcrypt cost 12 in the `main` and `stable-3_5_0` dumps, at
  cost 10 in the `stable-3_4_0` ones: a finding about an install upgraded
  from 3.4 (a password re-saved at the first sign-in) loads that line's
  dump with `PKP_E2E_DATASET_BRANCH=stable-3_4_0`, upgraded on reset
  (U44 A16, U01 A15 issue walks, 2026-10-19).
- Name screens and buttons, not the fleet's addresses: the team's install
  runs on its own host and port. A path after `index.php/` is fine
  (`/index.php/publicknowledge/en/dashboard/editorial`).
- A step that changes the data (a decision, an assignment, a new user)
  changes it for the next walk too: steps start from a freshly loaded
  dataset, and a walk resets its fleet first (harness.md "Dataset
  fleets").
- A form with fields in two languages shows the English ones alone; the
  French fields appear once the button reading "French" above the form
  is pressed (`.pkpFormLocales__locale`), so a step names that press and
  the button as the screen words it, "French", not "Français" (U10 issue
  walk).
- Mail: every dataset user's address is `<username>@mailinator.com`
  (`pkpadmin@mailinator.com` for `admin`), the same in all three apps, so
  a mailbox read on a slot's Mailpit is scoped by recipient and time, not
  by app. The dataset's own config runs the job runner and the scheduled
  tasks on web requests (`job_runner = On`, `task_runner = On`), as a
  team install does and unlike the campaign fleets, so mail a job sends
  goes out without `drainJobs()`.
- Submission IDs and names come from the Cypress data build, whose order
  has been stable; the dump is regenerated, so a report names the date of
  the commit its walk loaded (`fleet.json` records it).

The tables are generated from the dumps, never written by hand:
`npm run dataset-facts -- --write` (after `npm run fetch-datasets --
--update`) rewrites the part between the markers. "Editors" are the
managers and section editors assigned to the submission ("(recommend
only)" after one assigned "Only allowed to recommend"), "Author
accounts" the authors with an account on it, "Other participants" the
assistants, each with the role it was assigned in (a stage's windows
offer only the roles that stage has, so a Copyeditor is not offered at
Production); a press's series carry their path; reviewer states
are the assignment's (`not responded` means not yet accepted or declined).
The dataset's titles hold no tags or entities: "Hansen & Pinto: Reason
Reclaimed" is stored with a bare "&", so a walk about a title's HTML
saves its own from a "Title" box. PKP rebuilds the dumps from the app
tips, so their dates follow the build day (the 2026-12-02 copy dates
OJS articles 1 and 17's published versions and its review due dates
from it) and so does the OPS home page's list of the ten latest
preprints: a walk reaches an item by its address or "Archives", never
by its place in a dated list, and backdates what it needs old.

<!-- dataset-facts:start -->
Generated by `npm run dataset-facts -- --write` from pkp/datasets f1926a14 (2026-12-02), the `pgsql` dumps.

## The `main` dataset

### OJS: `publicknowledge`, "Journal of Public Knowledge"

Acronym JPKJPK; languages en, fr_CA (primary en); sections Articles (ART), Reviews (REV); issues 1: Vol. 1 No. 2 (2014), published, current; 2: Vol. 2 No. 1 (2015), unpublished. 39 users, 20 submissions.

| Username | Name | Roles |
|---|---|---|
| `admin` | admin admin | Site administrator, Journal manager |
| `rvaca` | Ramiro Vaca | Journal manager |
| `dbarnes` | Daniel Barnes | Journal editor |
| `dbuskins` | David Buskins | Section editor |
| `sberardo` | Stephanie Berardo | Section editor |
| `minoue` | Minoti Inoue | Section editor |
| `jjanssen` | Julie Janssen | Reviewer |
| `phudson` | Paul Hudson | Reviewer |
| `amccrae` | Aisla McCrae | Reviewer |
| `agallego` | Adela Gallego | Reviewer |
| `mfritz` | Maria Fritz | Copyeditor |
| `svogt` | Sarah Vogt | Copyeditor |
| `gcox` | Graham Cox | Layout Editor |
| `shellier` | Stephen Hellier | Reviewer, Layout Editor |
| `cturner` | Catherine Turner | Reviewer, Proofreader |
| `skumar` | Sabine Kumar | Reviewer, Proofreader |
| `amwandenga` | Alan Mwandenga | Author, Reader |
| `ccorino` | Carlo Corino | Author, Reader |
| `ckwantes` | Catherine Kwantes | Author, Reader |
| `cmontgomerie` | Craig Montgomerie | Author, Reader |
| `ddiouf` | Diaga Diouf | Author, Reader |
| `dphillips` | Dana Phillips | Author, Reader |
| `dsokoloff` | Domatilia Sokoloff | Author, Reader |
| `eostrom` | Elinor Ostrom | Author, Reader |
| `fpaglieri` | Fabio Paglieri | Author, Reader |
| `jnovak` | John Novak | Author, Reader |
| `kalkhafaji` | Karim Al-Khafaji | Author, Reader |
| `lchristopher` | Leo Christopher | Author, Reader |
| `lkumiega` | Lise Kumiega | Author, Reader |
| `pdaniel` | Patricia Daniel | Author, Reader |
| `rbaiyewu` | Rana Baiyewu | Author, Reader |
| `rrossi` | Rosanna Rossi | Author, Reader |
| `vkarbasizaed` | Vajiheh Karbasizaed | Author, Reader |
| `vwilliamson` | Valerie Williamson | Author, Reader |
| `zwoods` | Zita Woods | Author, Reader |
| `zzedd` | Zayan Zedd | Author, Reader |
| `jdoe` | Jhon Doe (must change password) | Reviewer |
| `lvon` | Lisset Von (must change password) | Reviewer |
| `rsharif` | Rajek Sharif (must change password) | Reviewer |

| ID | Title | Stage, status | Editors | Author accounts | Other participants | Reviewers (round, state) |
|---|---|---|---|---|---|---|
| 1 | Signalling Theory Dividends | Done, published (2 versions) | dbarnes, dbuskins, sberardo (recommend only) | amwandenga | shellier (Layout Editor), skumar (Proofreader), svogt (Copyeditor) | jjanssen r1 not responded, amccrae r1 not responded, agallego r1 not responded |
| 2 | The influence of lactation on the quantity and quality of cashmere production | Review, round 1: recommendations completed | dbarnes, dbuskins, minoue (recommend only), sberardo | ccorino |  |  |
| 3 | The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence | Copyediting | dbarnes, dbuskins, sberardo | ckwantes | mfritz (Copyeditor) | amccrae r1 not responded, agallego r1 not responded |
| 4 | Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice | Submission | dbarnes, dbuskins, sberardo | cmontgomerie |  |  |
| 5 | Genetic transformation of forest trees | Production | dbarnes, dbuskins, sberardo | ddiouf | cturner (Proofreader), gcox (Layout Editor), mfritz (Copyeditor) | phudson r1 not responded, agallego r1 not responded |
| 6 | Investigating the Shared Background Required for Argument: A Critique of Fogelin's Thesis on Deep Disagreement | Production | dbarnes, dbuskins, sberardo | dphillips | gcox (Layout Editor), mfritz (Copyeditor) | jjanssen r1 not responded, agallego r1 not responded |
| 7 | Developing efficacy beliefs in the classroom | Review, round 1: reviews ready | dbarnes, dbuskins, sberardo | dsokoloff |  | phudson r1 completed, amccrae r1 not responded, agallego r1 not responded |
| 8 | Traditions and Trends in the Study of the Commons | Submission | dbarnes, dbuskins, sberardo | eostrom |  |  |
| 9 | Hansen & Pinto: Reason Reclaimed | Production | dbarnes, minoue | fpaglieri | shellier (Layout Editor), skumar (Proofreader), svogt (Copyeditor) | jjanssen r1 not responded, agallego r1 not responded |
| 10 | Condensing Water Availability Models to Focus on Specific Water Management Systems | Review, round 1: reviews ready | dbarnes, dbuskins, sberardo | jnovak |  | amccrae r1 completed, agallego r1 completed |
| 11 | Learning Sustainable Design through Service | Submission | dbarnes, dbuskins, sberardo | kalkhafaji |  |  |
| 12 | Sodium butyrate improves growth performance of weaned piglets during the first period after weaning | Review, round 1: waiting for reviews | dbarnes, dbuskins, sberardo | lchristopher |  | jjanssen r1 not responded, phudson r1 not responded |
| 13 | Hydrologic Connectivity in the Edwards Aquifer between San Marcos Springs and Barton Springs during 2009 Drought Conditions | Review, round 1: revisions requested | dbarnes, dbuskins, sberardo | lkumiega |  | jjanssen r1 completed, amccrae r1 completed, agallego r1 completed |
| 14 | Towards Designing an Intercultural Curriculum: A Case Study from the Atlantic Coast of Nicaragua | Submission | dbarnes, dbuskins, sberardo | pdaniel |  |  |
| 15 | Yam diseases and its management in Nigeria | Production | dbarnes, dbuskins, sberardo | rbaiyewu | shellier (Layout Editor), svogt (Copyeditor) | phudson r1 not responded, amccrae r1 not responded |
| 16 | Influence of long-term nutrition with different dietary fats on fatty acid composition of heavy pigs backfat | Submission | dbarnes, dbuskins, sberardo | rrossi |  |  |
| 17 | Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran | Done, published | dbarnes, dbuskins, sberardo | vkarbasizaed | cturner (Proofreader), gcox (Layout Editor), mfritz (Copyeditor) | jjanssen r1 not responded, phudson r1 not responded |
| 18 | Self-Organization in Multi-Level Institutions in Networked Environments | Submission, declined | dbarnes, dbuskins, sberardo | vwilliamson |  |  |
| 19 | Finocchiaro: Arguments About Arguments | Copyediting | dbarnes, minoue | zwoods | svogt (Copyeditor) | phudson r1 not responded, amccrae r1 not responded |
| 20 | Transformative Impact of AI Tools on Modern Education: Opportunities, Challenges, and Future Directions | Review, round 1: waiting for reviews | dbarnes, dbuskins, sberardo | zzedd |  | jdoe r1 not responded, lvon r1 not responded, jjanssen r1 not responded, phudson r1 not responded, skumar r1 not responded, shellier r1 not responded, rsharif r1 not responded, cturner r1 not responded, amccrae r1 not responded |

### OMP: `publicknowledge`, "Public Knowledge Press"

Acronym JPK; languages en, fr_CA (primary en); series Library & Information Studies (path `lis`), Political Economy (path `pe`), History (path `his`), Education (path `ed`), Psychology (path `psy`). 38 users, 18 submissions.

| Username | Name | Roles |
|---|---|---|
| `admin` | admin admin | Site administrator, Press manager |
| `rvaca` | Ramiro Vaca | Press manager |
| `dbarnes` | Daniel Barnes | Press editor |
| `dbuskins` | David Buskins | Series editor |
| `sberardo` | Stephanie Berardo | Series editor |
| `minoue` | Minoti Inoue | Series editor |
| `jjanssen` | Julie Janssen | Internal Reviewer |
| `phudson` | Paul Hudson | Internal Reviewer |
| `amccrae` | Aisla McCrae | Internal Reviewer |
| `agallego` | Adela Gallego | External Reviewer |
| `alzacharia` | Al Zacharia | External Reviewer |
| `gfavio` | Gonzalo Favio | External Reviewer |
| `mfritz` | Maria Fritz | Copyeditor |
| `svogt` | Sarah Vogt | Copyeditor |
| `gcox` | Graham Cox | External Reviewer, Layout Editor |
| `shellier` | Stephen Hellier | External Reviewer, Layout Editor |
| `cturner` | Catherine Turner | External Reviewer, Proofreader |
| `skumar` | Sabine Kumar | Proofreader |
| `aclark` | Arthur Clark | Author, Reader |
| `afinkel` | Alvin Finkel | Author, Reader |
| `bbarnetson` | Bob Barnetson | Author, Reader |
| `bbeaty` | Bart Beaty | Author, Reader |
| `callan` | Chantal Allan | Author, Reader |
| `dbernnard` | Deborah Bernnard | Author, Reader |
| `dkennepohl` | Dietmar Kennepohl | Author, Reader |
| `fperini` | Fernando Perini | Author, Reader |
| `jbrower` | Jennifer Brower | Author, Reader |
| `jlockehart` | Jonathan Locke Hart | Author, Reader |
| `lelder` | Laurent Elder | Author, Reader |
| `mally` | Mohamed Ally | Author, Reader |
| `mdawson` | Michael Dawson | Author, Reader |
| `mforan` | Max Foran | Author, Reader |
| `mpower` | Michael Power | Author, Reader |
| `msmith` | Matthew Smith | Author, Reader |
| `zzedd` | Zayan Zedd | Author, Reader |
| `jdoe` | Jhon Doe (must change password) | External Reviewer |
| `lvon` | Lisset Von (must change password) | External Reviewer |
| `rsharif` | Rajek Sharif (must change password) | External Reviewer |

| ID | Title | Stage, status | Editors | Author accounts | Other participants | Reviewers (round, state) |
|---|---|---|---|---|---|---|
| 1 | The ABCs of Human Survival: A Paradigm for Global Citizenship | Copyediting | dbuskins | aclark | svogt (Copyeditor) | gfavio r1 not responded |
| 2 | The West and Beyond: New Perspectives on an Imagined Region | Review, round 1: waiting for reviews |  | afinkel |  | alzacharia r1 not responded, gfavio r1 not responded |
| 3 | The Political Economy of Workplace Injury in Canada | Submission |  | bbarnetson |  |  |
| 4 | How Canadians Communicate: Contexts of Canadian Popular Culture | Production | dbarnes | bbeaty | gcox (Layout Editor), mfritz (Copyeditor) | amccrae r1 not responded, alzacharia r1 not responded |
| 5 | Bomb Canada and Other Unkind Remarks in the American Media | Done, published |  | callan | cturner (Proofreader), shellier (Layout Editor), svogt (Copyeditor) | phudson r1 not responded, gfavio r1 not responded |
| 6 | The Information Literacy User’s Guide | Internal review, round 1: recommendations completed | dbarnes, dbuskins, minoue (recommend only) | dbernnard |  |  |
| 7 | Accessible Elements: Teaching Science Online and at a Distance | Copyediting | dbarnes | dkennepohl | mfritz (Copyeditor) | agallego r1 not responded |
| 8 | Editorial | Submission | dbarnes |  |  |  |
| 9 | Enabling Openness: The future of the information society in Latin America and the Caribbean | Internal review, round 1: no reviewers yet | dbuskins | fperini |  |  |
| 10 | Lost Tracks: Buffalo National Park, 1909-1939 | Submission |  | jbrower |  |  |
| 11 | Dreamwork | Copyediting |  | jlockehart |  | amccrae r1 not responded, agallego r1 completed, gfavio r1 completed |
| 12 | Connecting ICTs to Development | Internal review, round 1: reviews ready |  | lelder |  | jjanssen r1 not responded, phudson r1 completed, amccrae r1 not responded |
| 13 | Mobile Learning: Transforming the Delivery of Education and Training | Copyediting |  | mally |  | phudson r1 not responded, agallego r1 completed, alzacharia r1 not responded, gfavio r1 completed |
| 14 | From Bricks to Brains: The Embodied Cognitive Science of LEGO Robots | Done, published | dbarnes | mdawson | gcox (Layout Editor), mfritz (Copyeditor), skumar (Proofreader) | jjanssen r1 not responded, alzacharia r1 not responded |
| 15 | Expansive Discourses: Urban Sprawl in Calgary, 1945-1978 | Review, round 1: no reviewers yet |  | mforan |  |  |
| 16 | A Designer's Log: Case Studies in Instructional Design | Review, round 1: reviews ready |  | mpower |  | agallego r1 completed, alzacharia r1 not responded, gfavio r1 not responded |
| 17 | Open Development: Networked Innovations in International Development | Internal review, round 1: waiting for reviews |  | msmith |  | jjanssen r1 not responded, phudson r1 not responded |
| 18 | Transformative Impact of AI Tools on Modern Education: Opportunities, Challenges, and Future Directions | Review, round 1: waiting for reviews |  | zzedd |  | jdoe r1 not responded, lvon r1 not responded, agallego r1 not responded, alzacharia r1 not responded, gcox r1 not responded, shellier r1 not responded, rsharif r1 not responded, cturner r1 not responded, gfavio r1 not responded |

### OPS: `publicknowledge`, "Public Knowledge Preprint Server"

Acronym JPKPKP; languages en, fr_CA (primary en); sections Preprints (PRE). 25 users, 19 submissions.

| Username | Name | Roles |
|---|---|---|
| `admin` | admin admin | Site administrator, Preprint Server manager |
| `rvaca` | Ramiro Vaca | Preprint Server manager |
| `dbarnes` | Daniel Barnes | Preprint Server manager |
| `dbuskins` | David Buskins | Moderator |
| `sberardo` | Stephanie Berardo | Moderator |
| `minoue` | Minoti Inoue | Moderator |
| `ccorino` | Carlo Corino | Author, Reader |
| `ckwantes` | Catherine Kwantes | Author, Reader |
| `cmontgomerie` | Craig Montgomerie | Author, Reader |
| `ddiouf` | Diaga Diouf | Author, Reader |
| `dphillips` | Dana Phillips | Author, Reader |
| `dsokoloff` | Domatilia Sokoloff | Author, Reader |
| `eostrom` | Elinor Ostrom | Author, Reader |
| `fpaglieri` | Fabio Paglieri | Author, Reader |
| `jmwandenga` | John Mwandenga | Author, Reader |
| `jnovak` | John Novak | Author, Reader |
| `kalkhafaji` | Karim Al-Khafaji | Author, Reader |
| `lchristopher` | Leo Christopher | Author, Reader |
| `lkumiega` | Lise Kumiega | Author, Reader |
| `pdaniel` | Patricia Daniel | Author, Reader |
| `rbaiyewu` | Rana Baiyewu | Author, Reader |
| `rrossi` | Rosanna Rossi | Author, Reader |
| `vkarbasizaed` | Vajiheh Karbasizaed | Author, Reader |
| `vwilliamson` | Valerie Williamson | Author, Reader |
| `zwoods` | Zita Woods | Author, Reader |

| ID | Title | Stage, status | Editors | Author accounts | Other participants | Reviewers (round, state) |
|---|---|---|---|---|---|---|
| 1 | The influence of lactation on the quantity and quality of cashmere production | Production | dbuskins, sberardo | ccorino |  |  |
| 2 | The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence | Done, published | dbuskins, sberardo | ckwantes |  |  |
| 3 | Computer Skill Requirements for New and Existing Teachers: Implications for Policy and Practice | Done, published (2 versions) | dbuskins, sberardo | cmontgomerie |  |  |
| 4 | Genetic transformation of forest trees | Production, declined | dbuskins, sberardo | ddiouf |  |  |
| 5 | Investigating the Shared Background Required for Argument: A Critique of Fogelin's Thesis on Deep Disagreement | Done, published | dbuskins, sberardo | dphillips |  |  |
| 6 | Developing efficacy beliefs in the classroom | Done, published | dbuskins, sberardo | dsokoloff |  |  |
| 7 | Developing efficacy beliefs in the classroom | Done, published | dbuskins, sberardo | eostrom |  |  |
| 8 | Hansen & Pinto: Reason Reclaimed | Done, published | dbuskins, sberardo | fpaglieri |  |  |
| 9 | Signalling Theory Dividends: A Review Of The Literature And Empirical Evidence | Done, published | dbuskins, sberardo | jmwandenga |  |  |
| 10 | Condensing Water Availability Models to Focus on Specific Water Management Systems | Done, published | dbuskins, sberardo | jnovak |  |  |
| 11 | Learning Sustainable Design through Service | Done, published | dbuskins, sberardo | kalkhafaji |  |  |
| 12 | Sodium butyrate improves growth performance of weaned piglets during the first period after weaning | Done, published | dbuskins, sberardo | lchristopher |  |  |
| 13 | Hydrologic Connectivity in the Edwards Aquifer between San Marcos Springs and Barton Springs during 2009 Drought Conditions | Done, published | dbuskins, sberardo | lkumiega |  |  |
| 14 | Towards Designing an Intercultural Curriculum: A Case Study from the Atlantic Coast of Nicaragua | Done, published | dbuskins, sberardo | pdaniel |  |  |
| 15 | Yam diseases and its management in Nigeria | Done, published | dbuskins, sberardo | rbaiyewu |  |  |
| 16 | Influence of long-term nutrition with different dietary fats on fatty acid composition of heavy pigs backfat | Done, published | dbuskins, sberardo | rrossi |  |  |
| 17 | Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran | Done, published | dbuskins, sberardo | vkarbasizaed |  |  |
| 18 | Self-Organization in Multi-Level Institutions in Networked Environments | Done, published | dbuskins, sberardo | vwilliamson |  |  |
| 19 | Finocchiaro: Arguments About Arguments | Done, published | dbuskins, sberardo | zwoods |  |  |

## What differs in the `stable-3_5_0` dataset

- OJS submission 1: state on 3.5 "Production, published (2 versions)", on main "Done, published (2 versions)"
- OJS submission 17: state on 3.5 "Production, published", on main "Done, published"
- OMP submissions 5, 14: state on 3.5 "Production, published", on main "Done, published"
- OPS submissions 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19: state on 3.5 "Production, published", on main "Done, published"
- OPS submission 3: state on 3.5 "Production, published (2 versions)", on main "Done, published (2 versions)"

<!-- dataset-facts:end -->

Not in the generated tables: on the OMP `main` dataset, book 5's only file belongs to a chapter, so its page has no side-column file list; book 14 has chapter files and two supplementary ones ("Table", "Other") in its side column. Both books' only version is dated the dataset's build day.
