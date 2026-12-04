# The dataset builder

The builder makes PKP's default test dataset (the context
`publicknowledge`, its users and submissions: OJS's issues and 20
articles, OMP's series and 18 books, OPS's 19 preprints; see
`docs/process/dataset.md`) on a
freshly unpacked app, without a browser. A full OJS or OMP build takes
about three and a half minutes, an OPS build about two, the installer's
part of each nearly one.

**Its rule:** reach the state a person meets in the dataset by the
shortest honest path through the app's real endpoints: the requests a
person's actions on the screens send, as the users the Cypress data
suite (`cypress/tests/data/`) uses, in its order, so the users,
settings, issues, submissions and their workflow come out under the
same IDs. It is not a replay of the Cypress requests: what those tests
do only to check a scenario (add something and delete it, publish and
unpublish) is left out.

Node 20, CommonJS, no dependencies. OJS, OMP and OPS, each in its own
`apps/<app>/`.

## What the dataset holds

One page per app says what each submission is and why it is there:
who submits it and how, what happens to it, where it ends and what sets
it apart, after a list of what the setup stages leave (the context, the
users and their roles, the sections, series, issues and categories).

- OJS: [`apps/ojs/README.md`](apps/ojs/README.md)
- OMP: [`apps/omp/README.md`](apps/omp/README.md)
- OPS: [`apps/ops/README.md`](apps/ops/README.md)

The pages are generated from the scripts: every stage carries a `story`,
and every stage that makes a submission its author, title and final
state. `node dataset/build.js ojs --describe` prints the page, without
an install or any environment variable; adding `--write` rewrites the
committed page. A build stops before its first request while the
committed page differs from what `--describe` prints, so a change to a
stage changes its description in the same commit.

## Running it

On this repo's harness, `bin/dataset-build.js` does everything around
the builder: a scratch database and install directory, a `php -S` on its
own port, the run, a `pg_dump` in pkp/datasets layout, the cleanup.

```
npm run dataset-build -- ojs             # build, dump to .reports/dataset-build/…/out, clean up
npm run dataset-build -- ojs --keep      # leave the server and the database up
npm run dataset-build -- ops             # the same for OPS
```

Elsewhere (pkp's CI, a laptop) run the builder against an app that is
served but not yet installed, with the environment pkp's CI exports for
its Cypress data run:

```
BASE_URL=http://127.0.0.1:8000 DBTYPE=PostgreSQL DBHOST=localhost \
DBNAME=ojs-ci DBUSERNAME=ojs-ci DBPASSWORD=ojs-ci FILESDIR=/tmp/files \
MAIL_URL=http://127.0.0.1:1080 node dataset/build.js ojs
```

- `BASE_URL`: the app's address.
- `DBTYPE`: the installer's database driver, by its label or value
  (`PostgreSQL`, `MySQLi`).
- `DBHOST`, `DBNAME`, `DBUSERNAME`, `DBPASSWORD`: the database the
  installer fills.
- `FILESDIR`: the files directory the installer is given.
- `MAIL_URL`: the mail catcher's HTTP address, Mailpit or Sendria. The
  users accept their invitations through the link in the mail, as in the
  suite. Nothing is deleted there, so a shared catcher is fine.

The app must send its mail to that catcher and run its jobs at the end
of each request (the default `job_runner`), as on pkp's CI.

`node dataset/build.js ojs --list` names the stages; `--from <stage>`
and `--to <stage>` run a slice of them, for development against an
install whose database already holds the stages before (keep a
`pg_dump` per stage and restore it before each try: a stage is not
idempotent).

The output is one line per step, with the user it runs as and its
time, a `== <stage>` line per stage and a total. The first fault stops
the build with exit 1 and prints the step, the request, what was sent
and the answer.

## How it is organised

- `build.js`: the command line, the environment, the stage loop, the
  check that the overview pages are current.
- `lib/describe.js`: the overview page of an app (`--describe`) from
  its script's stages: the setup stages' stories, then one table row per
  submission, numbered in build order.
- `lib/session.js`: one person's browser: a cookie jar, the CSRF token,
  and the three ways the screens write. The REST API (JSON, or
  form-encoded like jQuery's `$.param`; PUT and DELETE as POST with
  `X-Http-Method-Override`, as the UI sends them), the legacy
  `$$$call$$$` handlers (JSON answer with a `status`), and plain page
  forms. Also the HTML form reader (`formFields`) that yields what a
  browser would submit, defaults included.
- `lib/mail.js`: reads the catcher (Mailpit or Sendria), read-only.
- `lib/pkp.js`: the `Builder` (sessions per user, `b.step()`) and the
  verbs the three apps share: install, sign in, create a context,
  invite and accept, register, submit through the wizard or the API
  path, upload, contributors, decisions, participants, reviewers,
  reviewer suggestions, reviews, versions, publish, the job queue check.
- `lib/ojs-ops.js`: the verbs OJS and OPS share but OMP has not: the
  section grid and galleys (OJS's article galley grid, OPS's preprint
  galley grid), each looking up its app's handler by `b.app`.
- `apps/ojs/`: OJS. `ojs.js` holds the OJS-only verbs (issues, issue
  assignment, scheduling); `setup.js` the journal's setup stages before
  any submission (the suite's `10-ApplicationSetup`); `submissions/`
  the 20 submissions (the suite's `60-content`), one file per spec,
  named after it (`AmwandengaSubmission.js` for
  `AmwandengaSubmission.cy.js`); `script.js` the stages, with the
  submission files listed in the suite's order; `README.md` the
  generated overview page.
- A submission's file reads top to bottom: the author and the
  submission's metadata, then its stage or stages, each with its name,
  its story, the facts the overview needs and its steps. What several
  submissions share (the API path's submit, the editor's workflow
  verbs, `spec`, which makes a stage of such a submission) is in
  `submissions/common.js`; what only one does stays in its own file.
- `apps/ops/`: OPS, organised the same way. `ops.js` holds the OPS-only
  verbs (the submission wizard's files, which in OPS are galleys;
  posting); `setup.js` the server's setup stages (context,
  users, the Preprints section's moderators, categories);
  `submissions/` the 19 preprints, `CkwantesSubmission.js` the one
  made through the wizard's screens, `CmontgomerieSubmission.js` the
  one with two versions; `submissions/common.js` also has `posted`, the
  stage of a preprint that is submitted and then posted.
- `apps/omp/`: OMP, organised the same way. `omp.js` holds the OMP-only
  verbs (series, a role's settings, chapters, publication formats with
  their proofs and approvals); `setup.js` the press's setup stages
  (context, users, categories, series); `submissions/` the 18 books,
  `AfinkelSubmission.js` and `ZzeddSubmission.js` the two made through
  the wizard's screens, `EditorialSubmission.js` the one the editor
  submits; `submissions/common.js` also has the internal review and a
  format's publication.
- `files/`: the upload fixtures (the suite's dummy files).

## The rules

1. **Same final state.** Each action runs as the user the suite uses,
   signed in through the login form, in the suite's order, so what a
   person meets in the dataset has the IDs and values of the
   Cypress-built one. The check is `npm run dataset-compare` against a
   Cypress-built database; its differences are the ones listed below.
2. **Send what the screen sends.** Field values come from the server's
   own form (the page's Vue state, the legacy form's HTML, the API's
   `_components` forms), changed only where the person types or picks.
   IDs are looked up by name the way the screens look them up (a user
   search, a select's options, an API list), never written in.
   Passwords are the username twice (admin's is `admin`).
3. **The shortest path.** Requests the final state does not need are
   left out: the suite's validation probes (answers 400,
   `_validateOnly`), reads, polling, Login As, and every sequence whose
   effects cancel out or are overwritten later (see the next section).
4. **Fail loudly.** No retries, no sleeps, no waiting for anything:
   every answer is checked, and the first unexpected one stops the
   build. At the end the job queue must be empty: the site's Jobs API
   (`/index.php/index/api/v1/jobs/all` and `…/jobs/failed/all`, as the
   admin) must report no job.
5. **Short.** One progress line per step and a total; a few minutes in
   all.

## Differences from the Cypress-built dataset

`npm run dataset-compare` against a Cypress-built database shows these,
and only these, per app.

### OJS

Everything a person meets is the same: users, journal
settings, sections, categories, issues, submissions and their
publications and versions, decisions, participants and their
permissions, review rounds, review assignments, reviewer suggestions,
files and galleys, with the same values; the IDs are the same except
for authors, files and reviewer suggestions, as listed below.

Not sent at all, since they leave nothing in the database: the
requests the suite sends to see an error (400 answers, `_validateOnly`
checks), page loads and list reads not needed for an ID, polling, Login
As. Each user signs in once, where the suite signs in again in nearly
every test; only `users.date_last_login` records that.

Left out, since their effects cancel out or are overwritten later, with
what that changes:

- **Submission 1 (Amwandenga), the wizard.** The suite uploads a sixth
  file, `delete-this-file.pdf`, and deletes it: every submission file
  after it has an ID one lower (`submission_files`, `files`, the file
  revisions and settings, review files, galleys, the file events). The
  suite adds a contributor "Fake Author Name" and deletes it: every
  author after it has an ID one lower (`authors`, their settings,
  affiliations and CRediT roles, each publication's primary contact).
  The suite reorders the contributors twice with Save Order, ending in
  the order they were added: without it, Amina Mansour keeps the empty
  biography, organization name and preferred name settings that Save
  Order removes (six `author_settings` rows of empty strings). The
  suite's Save for Later before Submit is left out too.
- **Submission 1, the editor's part.** The author's save of the title
  form with nothing changed is left out (one "metadata updated" event).
  Stephanie Berardo's permissions are set in one edit (recommend only,
  no metadata edits) instead of two (one event fewer). Version 1 is
  published once instead of published, unpublished and published again:
  no Unpublish and second Publish decision or events for that round
  trip, and the journal-name settings the second publish rewrote keep
  their first IDs. Version 2 is still published and unpublished, since that
  leaves it "Unpublished" with a publication date rather than never
  published.
- **Submission 17 (Vkarbasizaed).** The suite schedules the article in
  the future issue Vol. 2 No. 1 (2015), publishes that issue,
  unpublishes it, publishes it again, takes the article out of it,
  publishes the article in Vol. 1 No. 2 (2014), unpublishes the future
  issue and makes Vol. 1 No. 2 current again. The builder publishes the
  article in Vol. 1 No. 2 (2014). The future issue was therefore never
  published: it has no publication date and no copy of the journal's
  name, ISSNs and publisher in `issue_settings` (seven rows the
  issue's publication writes); the article has one Publish decision
  instead of three Publish and two Unpublish, and fewer events.
- **Submission 20 (Zzedd).** The suite adds a reviewer suggestion "Test
  Suggestion", edits it and deletes it before the nine that stay: the
  nine have IDs one lower (`reviewer_suggestions` 1–9 instead of 2–10,
  and their settings). The suite switches the journal's reviewer
  suggestions off and on again between submission and review; the
  builder switches them on once before the submission and off once at
  the end. Save for Later before Submit is left out.

Knock-on effects of the above: `event_log` has 25 rows fewer (and its
settings 47); notifications and the search index (`submissions_fulltext`)
hold the same rows under other IDs, since fewer were created and
deleted on the way; the keywords' `controlled_vocab_entries` have other
IDs (each save of a publication's metadata writes them anew); no
`data_object_tombstones` were made and removed again. The mail log is
the same apart from the editor order below.

The six task notifications "assign a copyeditor" and "assign a
production user" of Daniel Barnes on submissions 3, 5, 6, 9, 15 and 19
are unread in the builder's dataset and read in the Cypress one: the
suite opens the workflow page after the decision, whose notification
area marks them read; the builder opens no pages.

**The automatic editor assignment.** On submit, OJS assigns the
section's editors (`SubEditorsDAO::getBySubmissionGroupIds`, a join of
`subeditor_submission_group` with `users` without `ORDER BY`). The order
of the new `stage_assignments` rows, and with it the editor
notifications and the "assigned as an editor" mails, follows whichever
plan PostgreSQL picks: a nested loop over the section's editors gives
them by user ID, a hash join gives the physical order of the `users`
rows, which every sign-in rewrites. Which plan is picked depends on the
table statistics, which autovacuum refreshes when it gets round to it.
So the Cypress-built dataset is not stable here either: in the reference
the order changes from submission to submission (users 4, 3, 5 on
submission 3; 3, 4, 5 on 7 and 8; 4, 5, 3 on most others; 6 before 3 on
19). The builder's runs vary the same way, mostly by user ID, and two
runs differ from each other too. Same rows, same users, other IDs for
those rows and for the notifications and mails that follow from them
(and the recipients' order within a mail). A builder cannot pin this
down; an `ORDER BY` in the app's query would.

### OMP

Everything a person meets is the same: users, press settings and the
Volume editor role's self-registration, series and their editors,
categories, books and their publications, chapters with their authors,
files and landing pages, publication formats with their proofs,
approvals and open access, decisions, participants and their
permissions, review rounds, review assignments, reviewer suggestions,
keywords and the mail log, with the same values; the IDs are the same
except for authors, files, the decisions after Callan's, reviewer
suggestions and log rows, as listed below. The series editors'
automatic assignment at submit runs the same unordered query as OJS's
editors (see "The automatic editor assignment" above); in the
reference and in the builder's runs so far they came in the same order.

Not sent at all, as for OJS: the requests the suite sends to see an
error, page loads and list reads not needed for an ID, Save for Later,
and the repeated sign-ins. The suite saves each of the 71 chapters
twice: first its title and contributors, then again with its files
ticked. The builder ticks both in the Add Chapter form and saves once;
the chapter's rows come out the same (its settings are rewritten in
place), only the notification each save makes and deletes again is
gone.

Left out, since their effects cancel out or are overwritten later, with
what that changes:

- **Submission 2 (Afinkel), the wizard.** The suite uploads a fifth
  file, `delete-this-file.pdf`, and deletes it: every submission file
  after it has an ID one lower (`submission_files`, `files`, the file
  revisions and settings, review files and review round files, the
  file events). The suite adds a contributor "Fake Author Name" and
  deletes it: every author after it has an ID one lower (`authors`,
  their settings, affiliations and CRediT roles, chapter authors, each
  publication's primary contact). The suite reorders the contributors
  twice with Save Order, ending in the order they were added: without
  it, Sarah Carter keeps the empty biography, organization name and
  preferred name settings that Save Order removes (six `author_settings`
  rows of empty strings).
- **Submission 5 (Callan).** Published once instead of published,
  unpublished and published again: no Unpublish and second Publish
  decisions (the reference's 13 and 14, so every later decision has an
  ID two lower), no events for them, and no tombstone made and removed
  again.
- **Submission 18 (Zzedd).** The suite adds a reviewer suggestion "Test
  Suggestion", edits it and deletes it before the nine that stay: the
  nine have IDs one lower (`reviewer_suggestions` 1–9 instead of 2–10,
  and their settings). The suite switches the press's reviewer
  suggestions off and on again between submission and review; the
  builder switches them on once before the submission and off once at
  the end.

Kept, though it looks like a detour: on Zzedd the editor sends the book
to internal review and cancels that round before sending it to external
review. The cancelled round is deleted, but its decision stays and its
ID is spent: without the detour the external round would be 20 instead
of 21 and the last two decisions would have other IDs.

Knock-on effects of the above: `event_log` has 10 rows fewer (and its
settings 38): the six of `delete-this-file.pdf` (upload, revision,
two edits, two deletions) and Callan's Unpublish, second Publish and
their two decisions; notifications and the search index
(`submissions_fulltext`) hold the same rows under other IDs; the
keywords' `controlled_vocab_entries` have other IDs.

Three notifications are unread in the builder's dataset and read in the
Cypress one, since the suite opens the pages that mark them read and
the builder opens none: Daniel Barnes's "assign a copyeditor" on
submission 7, and the press's "a format needs approval" on submission 4
and "visit the catalog" on submission 5.

### OPS

Everything a person meets is the same: users, server settings, the
Preprints section and its moderators, categories, submissions and their
publications and versions, participants and their permissions, files
and galleys, keywords, notifications and the search index, with the
same values; the IDs are the same except for authors, decisions and log
rows, as listed below. The moderators' automatic assignment at submit
runs the same unordered query as OJS's editors (see "The automatic
editor assignment" above); in the reference and in the builder's runs so
far both moderators came by user ID.

Not sent at all, as for OJS: the requests the suite sends to see an
error, page loads and list reads not needed for an ID, Save for Later,
and the repeated sign-ins.

Left out, since their effects cancel out or are overwritten later, with
what that changes:

- **Every submission's galley file.** The suite's Continue in the file
  upload wizard saves the file's metadata twice with the same values;
  the builder saves it once: 19 "file edited" events fewer, each logged
  on the submission and on the file (38 `event_log` rows and their 228
  settings).
- **Submission 2 (Ckwantes), the wizard.** The suite adds a
  contributor "Fake Author Name" and deletes it: every author after it
  has an ID one lower (`authors`, their settings, affiliations and
  CRediT roles, each publication's primary contact). The suite reorders
  the contributors twice with Save Order, ending in the order they were
  added: without it, Urho Kekkonen keeps the empty biography,
  organization name and preferred name settings that Save Order removes
  (six `author_settings` rows of empty strings).
- **Submission 3 (Cmontgomerie).** The suite posts version 1, unposts
  it, adds the keyword "employees" and posts it again; the builder adds
  the keyword and posts once: no Unpost and second Post, nor their two
  decisions ("returned to the workflow", "moved to done") and four
  events. Version 2 is made, edited and posted as in the suite.
- **Submission 4 (Ddiouf).** The suite declines, reverts the decline
  and declines again; the builder declines once: no Revert Decline and
  second Decline, nor their two decisions, two mails to the author ("We
  have reversed the decision…", the second "Your submission has been
  declined") and two events. The submission is declined either way.
- **Submission 5 (Dphillips).** Posted once instead of posted, unposted
  and posted again: as submission 3, two decisions and four events
  fewer.

Knock-on effects of the above: `edit_decisions` has six rows fewer and
the later ones other IDs; `event_log` has 48 rows fewer (and its
settings 234); `email_log` and `email_log_users` two fewer;
notifications and the search index (`submissions_fulltext`) hold the
same rows under other IDs; the keywords' `controlled_vocab_entries`
have other IDs.
