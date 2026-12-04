# The dataset builder

The builder makes PKP's default test dataset (the context
`publicknowledge`, its users, issues and 20 submissions, see
`docs/process/dataset.md`) on a freshly unpacked app, without a browser.
It sends the requests a person's actions on the screens send, in the
order the Cypress data suite (`cypress/tests/data/`) takes them, so the
database it leaves has the same rows under the same IDs as the dataset
pkp's CI builds with Cypress. A full OJS build takes about three
minutes, the installer's part of it nearly one.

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

1. **Same end state, same order, same IDs.** Each action runs as the
   user the suite uses, signed in through the login form, in the
   suite's order. The check is `npm run dataset-compare` against a
   Cypress-built database.
2. **Send what the screen sends.** Field values come from the server's
   own form (the page's Vue state, the legacy form's HTML, the API's
   `_components` forms), changed only where the person types or picks.
   IDs are looked up by name the way the screens look them up (a user
   search, a select's options, an API list), never written in.
   Passwords are the username twice (admin's is `admin`).
3. **Drop the test detours, keep what a person does.** Requests a
   person's work would not send are left out: the suite's validation
   probes (answers 400, `_validateOnly`), reads, polling and Login As.
   But every request that leaves a trace in the database stays, even
   when it looks like a detour (see the next section): rule 1 wins over
   rule 3.
4. **Fail loudly.** No retries, no sleeps, no waiting for anything:
   every answer is checked, and the first unexpected one stops the
   build. At the end the job queue must be empty: the site's Jobs API
   (`/index.php/index/api/v1/jobs/all` and `…/jobs/failed/all`, as the
   admin) must report no job.
5. **Short.** One progress line per step and a total; a few minutes in
   all.

## Differences from the Cypress-built dataset

Left out, since they leave nothing in the database:

- the requests the suite sends to see an error (400 answers, empty
  forms submitted, `_validateOnly` checks before a submit);
- page loads, grid and list fetches, autocomplete and search reads,
  except where a step needs an ID from them;
- polling (notifications, the task list) and the waits around it;
- Login As and its sign-out, which the suite uses to check what a user
  sees.

Kept, though a person would rarely do them, since they leave traces
(event log rows, notifications, new IDs, removed empty settings):

- the author's two Save Order clicks in the contributors list
  (Amwandenga), and the contributor added and deleted;
- the file uploaded and deleted again in the wizard;
- the reviewer suggestion added, edited and deleted (Zzedd), and the
  suggestions switched off and on again;
- the version published, unpublished and published again (Amwandenga),
  the future issue published, unpublished and published again
  (Vkarbasizaed);
- both edits of a participant's permissions (Stephanie Berardo on
  Amwandenga).

Each user signs in once per session in the builder, where the suite
signs in again in nearly every test. Only `users.date_last_login`
records that, and the comparison treats dates as noise.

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
