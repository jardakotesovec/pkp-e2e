# The dataset builder

The builder makes PKP's default test dataset (the context
`publicknowledge`, its users, issues and 20 submissions, see
`docs/process/dataset.md`) on a freshly unpacked app, without a browser.
A full OJS build takes about three minutes, the installer's part of it
nearly one.

**Its rule:** reach the state a person meets in the dataset by the
shortest honest path through the app's real endpoints: the requests a
person's actions on the screens send, as the users the Cypress data
suite (`cypress/tests/data/`) uses, in its order, so the users,
settings, issues, submissions and their workflow come out under the
same IDs. It is not a replay of the Cypress requests: what those tests
do only to check a scenario (add something and delete it, publish and
unpublish) is left out.

Node 20, CommonJS, no dependencies. OJS only so far; OMP and OPS get
their own `apps/<app>/`.

## Running it

On this repo's harness, `bin/dataset-build.js` does everything around
the builder: a scratch database and install directory, a `php -S` on its
own port, the run, a `pg_dump` in pkp/datasets layout, the cleanup.

```
npm run dataset-build -- ojs             # build, dump to .reports/dataset-build/…/out, clean up
npm run dataset-build -- ojs --keep      # leave the server and the database up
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

- `build.js`: the command line, the environment, the stage loop.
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
  reviews, versions, publish, the job queue check.
- `apps/ojs/`: OJS. `ojs.js` holds the OJS-only verbs (issues, galleys,
  issue assignment, scheduling); `setup.js` the journal before any
  submission (the suite's `10-ApplicationSetup`); `content/` the 20
  submissions (the suite's `60-content`), one function per spec in
  `specs.js` and its own file for the long ones (`amwandenga.js`,
  `vkarbasizaed.js`, `zzedd.js`); `content/data.js` the authors and
  their submissions' metadata; `script.js` the stages in the suite's
  order.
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
and only these. Everything a person meets is the same: users, journal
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
