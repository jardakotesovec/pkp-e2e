# Harness Guide

This file explains how the Playwright harness is laid out, configured and run.
One pkp-e2e repo covers OJS, OMP and OPS. Everything lives here and runs
against plain app checkouts named in the repo `.env`
(`OJS_ROOT`/`OMP_ROOT`/`OPS_ROOT`). `bin/mount.js` copies the few PHP overlays
into a checkout (see the README). Paths below are relative to the repo root.

Related files: test-authoring rules are in `PRINCIPLES.md`, coding
conventions and pitfalls in `patterns.md`, the seeding API and Mailpit rules
in `scenarios.md`, and the seeded identities in `users.md`; PKP's default
test dataset, which the dataset fleets load for issue reports, in
`dataset.md`.

## Start here

A test author needs four parts of this file: "The two playwright layers",
"The fleets" (down to "The stable lines"), "Runtime model" with its two
variant servers, and "Running". "config.test.inc.php" and "Env vars" are
look-up. Everything else serves other work and is read by heading when a
brief or MAINTENANCE names it: "The stable lines", "Trying a fix" and
"Dataset fleets" (issue reports, regression reads),
"The plugin sandbox" (plugin reviews), "Slots" and "CI" (the session
itself).

## The two playwright layers

Every app has two Playwright layers.

**`apps/<app>/playwright/` holds the app's feature suites.** Every feature
test lives here, even when the scenario is common to all three apps.

```
apps/<app>/playwright/
├── tests/             # Spec files — flat, no subfolder taxonomy
│   └── serial/        # <app>-serial project — globally-scanning specs (queue drains etc.)
├── support/
│   ├── fixtures.js    # App test extension (api alias; feature fixtures land here)
│   ├── legacy.js      # (OJS, OPS) re-exports the shared legacy-jQuery helper
│   └── app.context.js # Capability map + seed.actors archetype map
├── pages/             # App-only POMs
├── fixtures/
│   ├── bootstrap.js   # Static seed for the base context (journal/press/server, 18 users, sections, …)
│   └── files/         # Upload fixtures
```

**`shared/playwright/` holds shared infrastructure only.** Base fixtures,
shared POMs, and the bootstrap and login smoke specs. Two directories are
not infrastructure but live here because they span all three apps: `probe/`
(the probe kit) and `checks/` (the kept claim-check scripts, one directory
per feature, run on demand and never by CI; `briefs/claim-check.md`).

```
shared/playwright/
├── tests/                   # bootstrap.setup.js (setup project), login.spec.js (smoke)
├── support/
│   ├── base-test.js         # The extended `test` fixture — start here
│   ├── auth.js              # ensureAuthStateFor — a session per call via POST _test/session
│   ├── api.js               # pkpApi — test-API client (bootstrap, createContext, createSubmission)
│   ├── mail.js              # pkpMail — Mailpit HTTP API wrapper
│   ├── jobs.js              # runJobs — drain the fleet's queued jobs (serial project only)
│   ├── legacy.js            # waitForJQueryIdle — legacy jQuery surfaces (grids, AjaxModals)
│   ├── motion.js            # disableMotion — animations forced to 0.01ms in every context
│   └── env.js               # loadEnv(appRoot) — .env.playwright parser (shell exports win)
├── pages/                   # BasePage, LoginPage, DashboardPage, EditorialDashboardPage, MySubmissionsPage, WorkflowPage
├── probe/                   # The probe kit (patterns.md "Probe kit"); scripts import it, tests never do
├── checks/<feature>/<chunk>/ # Kept claim-check scripts, re-runnable by a maintenance session (briefs/claim-check.md)
├── data/users.js            # The 18 baseline identities + getPassword()/getEmail()
├── reset.js                 # reset:<app> — drop+recreate DB, wipe files dir and the app's data caches
├── make-test-config.js      # generate config.test.inc.php from the app template (run through bin/with-app.js)
└── config-factory.js        # definePkpConfig({appName, appRoot, basePort}) — all three apps
```

The PHP side has the same split. Shared builders live in
`shared/php/classes/testing/` with the gated controller
`shared/php/api/v1/_test/PKPTestController.php`. Each app adds
`api/v1/_test/{index.php,TestController.php}`, `classes/testing/*` subclasses
and `tools/installTest.php` under `apps/<app>/php/`. `bin/mount.js` copies
all of it into the app checkout at its runtime paths (`lib/pkp/…` and the app
root), and the suite's fixture files
(`apps/<app>/playwright/fixtures/files/`) to `classes/testing/fixtures/`,
where a builder that stores a file the way an upload does reads them
(the submission `galleys[].file` key). Edit here, then re-run mount.

## The fleets

| App | Checkout | Base port | Test DB |
|---|---|---|---|
| OJS | `checkouts/ojs` | 8000 | `ojs_test` |
| OMP | `checkouts/omp` | 8100 | `omp_test` |
| OPS | `checkouts/ops` | 8200 | `ops_test` |

The checkouts are **self-contained clones inside this repo** (gitignored),
provisioned by `npm run fetch-apps` (`bin/fetch-apps.js`) from the pkp
remotes' `main`. The pkp remote is named `upstream` with its push URL
disabled, submodule push URLs included; the `jardakotesovec` fork is
`origin` and the push default, so a branch, rarely needed, can only go to
the fork (RUNBOOK step 10). `fetch-apps --update` moves
an existing checkout to the current upstream `main` and rebuilds the UI
bundle (`js/build.js`) when `lib/ui-library` moved; a bundle older than the
submodule makes retired UI defects reappear.

Every fleet uses fixed port bands above its base port; nothing else may
listen there:

| offset | who | started by |
|---|---|---|
| +0 … +19 | the runner's workers, one `php -S` each | Playwright `webServer` |
| +50 | the probe server (`patterns.md` "Probe kit") | `npm run probe-servers -- --start` |
| +61 … +69 | dataset fleet 1 … 9 ("Dataset fleets") | `npm run fleet-prep -- --dataset n` |
| +70 … +79 | a dataset build 0 … 9 ("Building the dataset") | `npm run dataset-build -- <app> --n n` |
| +80 … +89 | an app's own Cypress run 0 … 9 ("The stable lines") | `npm run cypress -- <app> --n n` |
| +90 | the validation variant (below) | Playwright, or `probe-servers --start` when nothing answers |
| +91 | the reauth variant (below) | Playwright, or `probe-servers --start` when nothing answers |

Test DBs are **PostgreSQL** locally. The harness code itself is
DB-driver-agnostic (PRINCIPLES D8), so Postgres is a local choice, not a
dependency. Postgres-specific defects reproduce in this environment;
MySQL and MariaDB ones on the lines of "Other databases and PHP
versions" below.

Two facts worth knowing before you write a test:

- PDF full-text is **not** indexed on the test installs. A search assertion
  on galley content needs its own indexing arrangements.
- All three apps use the same scenario endpoints and the same
  `publicknowledge` context path.

### The stable lines

Three more sets of checkouts sit beside the `main` ones, one per stable
branch. `stable-3_5_0` serves the daily regression hunt on that branch
(MAINTENANCE "The stable line") and driving 3.5 and `main` side by side.
`stable-3_4_0` and `stable-3_3_0` are an on-request tool, for when the
maintainer asks to walk a particular issue on 3.4 or 3.3 ("walk this
issue on 3.3"); no session drives them as a standing step, and an issue
report's "Affects" for those versions is read from the code otherwise.

`stable-3_5_0` also has a folder of its own, `lines/stable-3_5_0/`, with
the specs, suites, test library and seeding code of the features built
for it (`VERSIONS.md`). `PKP_E2E_LINE=stable-3_5_0 node bin/mount.js`
copies the folder's seeding code into the line's checkouts,
`PKP_E2E_LINE=stable-3_5_0 npm run test:<app>` (and `test:final`) runs
the folder's suite, and one file runs with
`npx playwright test -c lines/stable-3_5_0/<app>.config.js`.
`node bin/line-cut.js` fills the folder. No suite runs on 3.4 or 3.3.

`ore` (pkp/ojs `ore`, OJS only, MAINTENANCE "The ore version") is a line
the same way, with the folder `lines/ore/`:
`npm run fetch-apps -- --line ore ojs` provisions `checkouts/ore/ojs`,
and every command above takes `PKP_E2E_LINE=ore`. Its ports sit where
slots 6 to 8 would (slot 0: 16000), so those slots stay unused while the
line exists.

| Line | Checkouts | Base ports ojs/omp/ops (slot 0) | Test DBs | PHP | Node (JS build) | Overlays |
|---|---|---|---|---|---|---|
| `stable-3_5_0` | `checkouts/stable-3_5_0/<app>` | 9000/9100/9200 | `<app>_test_3_5` | system `php` (8.3) | system (22) | the line folder's own copy (`lines/stable-3_5_0/`) |
| `ore` | `checkouts/ore/ojs` (OJS only) | 16000 | `ojs_test_ore` | system `php` (8.3) | system (22) | the line folder's own copy (`lines/ore/`) |
| `stable-3_4_0` | `checkouts/stable-3_4_0/<app>` | 10000/10100/10200 | `<app>_test_3_4` | `/usr/bin/php8.2` | 16.20.2 | install and user tools only |
| `stable-3_3_0` | `checkouts/stable-3_3_0/<app>` | 11000/11100/11200 | `<app>_test_3_3` | `/usr/bin/php8.2` | 12.22.12 | install and user tools only |

- The registry is `LINES` in `bin/apps.js`. **`PKP_E2E_LINE=<line>` in
  front of any harness command points it at the line** (`mount`,
  `reset:<app>`, `fleet-prep`, `probe-servers`, `bin/probe.js`, the
  Playwright configs); unset means `main`, and `.env` is not involved.
  The port bands (`main` +0, 3.5 +1000, 3.4 +2000, 3.3 +3000, each plus
  the slot's shift, "Slots"), the files dirs (`checkouts/<line>/files/`) and the
  probe servers' pid files (`.reports/servers-<line>/`) are the line's
  own, so every line's servers stay up together. The server logs share
  `apps/<app>/playwright/.server-logs/`, told apart by port.
- `npm run fetch-apps -- --line <line> [--update]` provisions and moves a
  line, same remotes and push rules as `main`'s: the app on the branch
  tip of its `upstream`, its submodules (`lib/pkp`, `lib/ui-library`, the
  plugins) at the pointers that tip records, as for `main`.
- **Runtimes.** pkp tests 3.4 on PHP 8.1 and 8.2 and 3.3 on 7.3 to 8.2
  (the branches' `.github/workflows/stable-3_*.yml`; 3.3's `docs/README.md`
  says "PHP 7.3.x … 8.2.x"), neither on 8.3, so both run on PHP 8.2: the
  sury packages `php8.2-{cli,common,bcmath,bz2,curl,gd,intl,mbstring,opcache,pgsql,readline,soap,xml,zip}`,
  installed system-wide on the VM; `/usr/bin/php` stays 8.3.
  A line's `php` in LINES makes `resolveLine()` put
  `checkouts/runtimes/shims/php8.2/` (a `php` symlink to the binary) first
  on `PATH`, so every child the harness spawns runs on it: the `php -S`
  servers, `installTest.php`, `jobs.php`, composer, the kit's
  `lineUser()`. `PKP_E2E_PHP=php8.3` (a name or a path) tries another
  PHP; a missing binary stops the command with a hint. The JS builds use
  the Node release pkp's workflow for the branch names (16 for 3.4, 12
  for 3.3), which `fetch-apps` downloads once from nodejs.org into
  `checkouts/runtimes/node-v<version>-linux-x64/` and puts on `PATH` for
  `npm ci` and `npm run build` only; the harness and Playwright stay on
  the system Node. `checkouts/` is gitignored, runtimes included. A new
  machine or slot without `php8.2` needs those packages (or a PHP 8.2
  build at `checkouts/runtimes/php8.2/bin/php`, which the lookup takes
  when there is no `php8.2` on `PATH`). A Mac downloads no Node: it
  builds the old lines on the system Node with
  `NODE_OPTIONS=--openssl-legacy-provider`, and its PHP 8.2 is
  Homebrew's keg-only `php@8.2`, linked at
  `checkouts/runtimes/php8.2/bin/php`.
- **`PKP_CONFIG_FILE`.** None of the three branches honours it, so
  `fetch-apps` makes the one-line change `main` carries in the line's
  working tree, re-applied after every `--update`: 3.5 and 3.4 in
  `lib/pkp/classes/config/Config.php`, 3.3 in
  `lib/pkp/classes/config/Config.inc.php` (unnamespaced `Core::`).
  `git status` in the line's `lib/pkp` shows that one file modified; nothing
  else under the line's checkouts is edited (docs/tracking/app-changes.md
  row 14).
- **3.5: the `main` overlays.** On the line the install, the bootstrap
  seed and the context, user and submission scenarios work. What the
  seed cannot build there:
  - two seed steps for `main`-only features are skipped behind
    `method_exists` / `class_exists` (the task templates in
    `ContextFactory`, the contributor type and roles in
    `PKPSubmissionScenarioBuilder`);
  - the seeded contributor has no user group (`authors.user_group_id`
    empty), so a Native XML export and an ORCID work deposit of a seeded
    submission fail until its role is set in the Contributors window;
  - a scenario key that reaches another `main`-only class answers 500
    naming it. The submission scenario's `published` key is one: seed
    `decisions: ['skipExternalReview', 'sendToProduction']` and publish
    on screen, as `checks/U63/I09/doaj35.js` `publish35` does;
  - on OMP an approved `publicationFormats` entry answers 500 too: seed
    it `approved: false` and approve the format on screen.

  The suites' page objects follow `main`'s screens. On 3.5 these differ:
  - the submission wizard opens on "Details", then "Upload Files";
  - "Create New Version" is a button in the publication page's header,
    confirmed with "Yes", and the side menu has no version nodes;
  - publishing an OJS article asks for its issue first ("Select an issue
    to schedule for publication");
  - a version is numbered in `publications.version` (`version_stage`,
    `version_major`, `version_minor` on `main`);
  - the publication pages' menu keys are seed-facts.md's;
  - a confirmation whose action the server refuses stays open with "OK"
    and "Cancel" greyed, and only Escape closes it;
  - the "Discussions" grid has no page object: take its helpers (add,
    open, reply, edit participants) from the `lib.js` of a U37 walk (A3,
    A8, A9, A36) under `checks/issues/`.
- **3.4 and 3.3: no `_test` API, no seed.** The overlays are written for
  `main`'s Laravel-routed API, which 3.4 (Slim handlers) and 3.3
  (`import()`, `.inc.php`, no `Repo`) do not have, so `mount` copies only
  `shared/php-lines/<line>/tools/`: `installTest.php` (the `main` install
  tool in the line's shape: a no-op on an installed database, a refusal
  naming `reset:<app>` on a half-installed one where `main`'s drops the
  tables, the same `admin`/`admin` account, locales `en` and `fr_CA` on
  3.4, `en_US` and `fr_CA` on 3.3) and `lineUser.php`
  (one user through the app's own classes, optionally with a role in a
  context). The setup project (so `fleet-prep`) only installs there; the
  install holds `admin` and nothing else, no `publicknowledge`, no
  roster. In a probe script the bag says so (`app.testApi` false,
  `app.primaryLocale`, `app.line`); `signIn()` drops the `/en` locale
  segment the two lines' addresses do not have; `app.api` answers 404.
  The kit stands in with two helpers: `lineScratchContext(app, page)` (the
  page signed in as `admin`) creates an enabled journal, press or server
  through `POST /api/v1/contexts` in the admin's session, the endpoint
  Administration › Hosted Journals › Create posts, so the admin becomes
  one of its managers as through the screens, then a manager of its own
  through `lineUser()`; it returns the path and the manager's username
  and password (the roster rule, the username twice).
  `lineUser(app, {username, contextPath, role})` adds another user (`manager`,
  `subeditor`, `assistant`, `author`, `reviewer`, `reader`). Anything more
  (sections, submissions, a second language on the context) is driven
  through the screens. The check
  `shared/playwright/checks/harness/lines/lines.js` proves it (install,
  reset, servers, admin sign-in, a scratch context, the manager's
  sign-in).
- Known gaps on 3.4 and 3.3: no scenario keys, so every state a walk
  needs beyond a context and its users is built through the screens; the
  validation variant (+90) and the reauth variant (+91) are served, but
  nothing was driven through them;
  `drainJobs()` and the other kit calls that go through `app.api` do not
  work; no mailbox checks were made (the SMTP settings are the generator's,
  untested there).
- `bin/line-range.js` lists a line's commits since a baseline with each
  one's relation to `main` (same patch, adapted backport, stable-only).
- `bin/ore-shared-check.js` compares the pointers ojs `main` and ojs
  `ore` record for the shared submodules (all but `lib/pkp` and
  `lib/ui-library`) and, where `main`'s is ahead, names the classes the
  range's PHP needs that `ore` lacks (MAINTENANCE "The ore version"
  step 5); exit 1 on a find.
- Provisioning and a walk, 3.4 shown (3.3 the same with its own names):

  ```bash
  npm run fetch-apps -- --line stable-3_4_0 [--update]
  PKP_E2E_LINE=stable-3_4_0 npm run mount
  PKP_E2E_LINE=stable-3_4_0 npm run fleet-prep -- --feature issues-3_4 --reset
  PKP_E2E_LINE=stable-3_4_0 PROBE_FEATURE=issues-3_4 PROBE_AGENT=x node bin/probe.js all shared/playwright/checks/harness/lines/lines.js
  ```

- **The lines' own Cypress suites.** pkp's CI runs each branch's Cypress
  data suite (pkp-github-actions `run-data-integration-tests.sh`: a fresh
  install through the installer, then a context, users, issues and
  submissions through the screens). `npm run cypress -- <app>` runs it
  here on the line `PKP_E2E_LINE` names (`main` unset), as a tool for
  reading an upstream CI red on a branch or a PR that touches those
  tests, never as a standing step:

  ```bash
  PKP_E2E_LINE=stable-3_3_0 npm run cypress -- ojs                    # the whole data suite, ~20 min on Electron
  PKP_E2E_LINE=stable-3_3_0 npm run cypress -- ojs --spec cypress/tests/data/10-Installation.spec.js,cypress/tests/data/20-CreateContext.spec.js
  npm run cypress -- ojs --cft 143 --label c143                       # the same on Chrome for Testing 143, for a bisect
  ```

  Each run is its own install: a scratch database `<test db>_cy_<label>`
  on the campaign's role, a `php -S` at +80 (`--n` picks +81 … +89)
  serving the checkout with a config derived from
  `config.TEMPLATE.inc.php` in the run's dir, files, screenshots and
  downloads there too (`.reports/cypress/<line>-<app>-<label>/`,
  `cypress.log` and `server.log` beside them), the line's Node and PHP
  first on `PATH`. The browser is Cypress's bundled Electron unless
  `--browser <path>` names one or `--cft <version|major>` fetches a
  Chrome for Testing build once into `~/.cache/cft/`, wrapped so that
  `--version` prints "Google Chrome N" (Cypress 5.6 reads "for Testing"
  as the version, drops `--proxy-bypass-list`, and the browser never
  connects). The run ends with its browser's process group, server and
  database gone, on a normal end, a signal or `--timeout` (90 min) alike,
  and with the `cypress/logs` and `cypress/screenshots` Cypress writes
  into the checkout removed; `--keep` keeps the database and the server
  for a look. No test lock: like a probe it has its own port and
  database, but it shares the cores. A new machine needs the Cypress
  binaries' libraries,
  `apt install libgtk2.0-0t64 libgtk-3-0t64 libgbm1 libnotify4 libnss3 libxss1 libasound2t64 libxtst6 libxcursor1 libgdk-pixbuf-2.0-0 libpangocairo-1.0-0 xauth xvfb`
  (`npx cypress verify` in a checkout proves it), and
  `/tmp/.X11-unix` for Xvfb (`systemd-tmpfiles --create` makes it).
  The branches pin Cypress 5.6 (3.3), 12 (3.4), 15 (3.5) and 14 (`main`);
  3.3's fails from Chrome 144 on (141–143 and Electron 85 pass).

### Other databases and PHP versions

PKP tests the apps on PHP 8.2 and 8.3 with PostgreSQL 16, MySQL 8.0 and
MariaDB 10.11. The fleets above are one of those combinations, PHP 8.3
with PostgreSQL; the daily configurations run on CI covers the others
(MAINTENANCE "The configurations run"). Two lines reproduce on a
machine what that run shows:

| Line | Checkouts | Base ports ojs/omp/ops (slot 0) | Test DBs | Database server |
|---|---|---|---|---|
| `mysql` | `checkouts/mysql/<app>` | 17000/17100/17200 | `<app>_test_my` | MySQL 8.0, a container on 127.0.0.1:3308 |
| `mariadb` | `checkouts/mariadb/<app>` | 18000/18100/18200 | `<app>_test_ma` | MariaDB 10.11, a container on 127.0.0.1:3309 |

- Both are the apps' `main` once more, installed beside the PostgreSQL
  install, and they run `main`'s suite and seeding code: no `lines/`
  folder belongs to them. Everything "The stable lines" says of a line
  holds: `PKP_E2E_LINE=mysql` in front of a harness command
  (`npm run mount`, `reset:<app>`, `fleet-prep`, `probe-servers`,
  `npx playwright test -c configs/<app>.config.js <file>`), and
  `npm run fetch-apps -- --line mysql <app> [--update]` to provision
  one or move it. Provision the app a reproduction needs when it needs
  it, and bring it to the commit the red run tested.
  `probe-servers` starts only the apps the line has a checkout of. A
  probe on these lines takes a feature name of its own
  (`PROBE_FEATURE=cfg-mysql`), because `sync` is often a dataset fleet
  of `main` in the slot and one feature name is one fleet. The kit's
  `sql()` reads the line's own database.
- **The servers** are containers, on docker or podman, whichever
  answers (`PKP_E2E_CONTAINER` names one): one per database for the
  whole machine, the slots told apart by their database names.
  `npm run db -- start mysql` starts it, created on first use, and
  waits until it answers; `fetch-apps` does that itself and creates the
  database as PKP's own CI does (`DEFAULT CHARACTER SET utf8`).
  `npm run db -- status` says what runs. **They run only while a
  reproduction needs them**, for the machine's memory: the session that
  starts one stops it when it is done (`npm run db -- stop`, after its
  own servers: `probe-servers -- --stop`), which keeps the data. The
  stop refuses while an app still holds a connection, another slot's
  for instance, and says how many; `--force` stops anyway.
  `npm run db -- sql mysql "<statement>" [<database>]` runs a statement
  as root, for a look at a table or at `SHOW ENGINE INNODB STATUS`.
  Two runs that seed articles into one line's database at once can
  disturb its full-text index: run full-text checks there one at a time.
  On the VM the bot's service may not start a container itself (it
  runs with "no new privileges", which rootless podman cannot work
  under), so each server is a system service there, `pkp-e2e-mysql`
  and `pkp-e2e-mariadb`, which user e2e may start and stop. The same
  `npm run db` commands drive them, so a session does nothing
  differently; never call `podman` from a session on the VM.
- **PHP.** `PKP_E2E_PHP=php8.2` in front of a harness command runs the
  app on that PHP, on any line and on `main`, the way a line's own
  `php` does ("The stable lines", "Runtimes"). PHP 8.2 with MySQL is
  `PKP_E2E_LINE=mysql PKP_E2E_PHP=php8.2`; PHP 8.2 with PostgreSQL is
  `PKP_E2E_PHP=php8.2` on `main`'s own fleet. Both PHPs need their
  MySQL driver (`php8.2-mysql` and `php8.3-mysql` on the VM), which
  `reset:<app>` uses too, so no MySQL client program is needed.
- A test learns the database from
  `shared/playwright/support/database.js` (`PKP_E2E_DATABASE`, which
  the line and CI set), and asks only where the spec says the app
  answers differently by database (PRINCIPLES D8).
- A scenario build runs in one transaction. On MySQL and MariaDB that
  transaction reads committed rows, as PostgreSQL's does
  (`SeedTransaction`): under those databases' own default, two workers
  seeding at once deadlocked on almost every run. The requests under
  test keep the database's default, so a build step whose app code runs
  a statement no index serves (OMP's chapter save,
  `DAO::updateChapterFiles`) runs through `SeedTransaction::outside()`:
  inside the build, its uncommitted rows meet a request's whole-table
  scan and InnoDB rolls the request back, a 500 on the screen.

### Trying a fix

An issue report's recommended fix is tried before the report goes out
(REPORT.md "Proposed fix"). `bin/try-fix.js` applies it to this slot's
checkouts for the length of a walk and takes it out again:

```bash
node bin/try-fix.js apply shared/playwright/checks/issues/<slug>/fix.diff [ojs] [omp] [ops]
node bin/try-fix.js revert shared/playwright/checks/issues/<slug>/fix.diff [ojs] [omp] [ops]
node bin/try-fix.js status [ojs] [omp] [ops]    # exits 1 while a named app (default: any) holds a fix
```

- The diff is relative to the app root with `a/` `b/` prefixes
  (`a/lib/pkp/classes/…`), applied with GNU `patch` because `lib/pkp` and
  `lib/ui-library` are submodules. A diff touching `lib/ui-library/` or
  `js/` runs `npm run build` on apply and on revert (the line's Node).
  `apply` applies the one diff whole to every app named, so a fix whose
  files differ per app (an app's own classes, a plugin one app does not
  ship) is one `fix-<app>.diff` per app root, each applied to its app
  alone. Write a diff from the committed files (`git show HEAD:<path>`
  copies, never the working tree, where another reporter's fix may be
  applied) with `diff -u --label a/<path> --label b/<path>`, whose
  headers carry no timestamps.
- A marker, `.pkp-e2e-fix.json` in the app root, records the diff and the
  files' hashes before and after; `revert` checks both and removes a
  file the diff created, and `mount` and `fetch-apps` refuse to run while
  a marker is there. `apply` refuses before patching any app when one of
  them holds a fix; `revert` given the diff reverts only that diff's
  marker (without it, whatever is applied); `status` exits 1 while a fix
  is applied, so `status && …` gates a chain; and `bin/probe.js` names a
  fix applied, reverted or swapped while it ran.
  `PKP_E2E_LINE=<line>` in front tries it on a stable line's checkouts.
- Every fleet of the slot, campaign and dataset alike, serves the patched
  code while it is applied: one fix at a time, under the slot's lock on
  the app checkouts (`bin/app-lock.sh`, MAINTENANCE "Issue reports" step
  3). No server restart is needed: `try-fix` waits out opcache's 2 s
  revalidation before it returns.
- A fix to install-time data (a `registry/` file: email or task
  templates) does not show on a loaded dataset: replay its install step
  under the fleet's `PKP_CONFIG_FILE`
  (`lib/pkp/tools/installEmailTemplate.php`) or read it on a context
  created after the apply. A migration's fix shows on an older dataset
  loaded with `PKP_E2E_DATASET_BRANCH`, which runs the upgrade ("Dataset
  fleets", the reset).
- A diff's unit test (REPORT.md "Proposed fix", the guard) runs in the
  app checkout against a dataset fleet's install:
  `PKP_CONFIG_FILE=$PWD/config.test.ds<n>.inc.php php lib/pkp/lib/vendor/bin/phpunit -c lib/pkp/tests/phpunit.xml --do-not-cache-result --filter <Test> <file>`
  (`--do-not-cache-result` keeps the checkout clean). The result line
  comes first; a fatal at shutdown reading `config.inc.php` after it is
  the queue provider's, not the test's. To show the test fails on
  today's code, apply the diff and put the code file back from
  `git show HEAD:<path>` for that run, all under the exclusive lock.

### Dataset fleets

An issue report's steps start from PKP's default test dataset
(<https://github.com/pkp/datasets>), which every PKP developer's install
holds; the campaign's seed they do not have. A **dataset fleet** is an
install loaded from that dataset, served beside the campaign fleet of the
same checkout, so a kept walk drives exactly what the team's installs
hold. `docs/process/dataset.md` lists what the dataset contains (users,
roles, submissions), generated from the dumps. Opt-in: the suites, CI,
`reset:<app>` without the flag and the campaign's fleets are unchanged.

```bash
npm run fetch-datasets [-- --update]                     # checkouts/datasets/: main + stable-3_5_0, pgsql only
npm run fetch-datasets -- --line stable-3_4_0 [--line stable-3_3_0]   # add an old line's dumps (kept on later --update)
npm run fleet-prep -- --feature issues --dataset --reset            # main: load, then the server; .reports/issues/fleet.json
#   a number another feature prepared last (under 4 h ago) is refused: take another, or --take once its agent is done
PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-3_5 --dataset --reset
PROBE_FEATURE=issues PROBE_AGENT=ir1 node bin/probe.js all my-walk.js   # fleet.json says dataset: the script drives it
npm run reset:ojs -- --dataset [n]                      # reload one app's dataset fleet (no server start)
npm run probe-servers -- --status --dataset [n]          # its server; --start / --stop as for the probe servers
npm run dataset-facts -- --write                         # regenerate dataset.md's tables from the dumps
```

- **The fetch.** A shallow (`--depth 1`), blobless, sparse clone of
  pkp/datasets into the gitignored `checkouts/datasets/`, holding only
  `tools/` and `<app>/<branch>/pgsql/`: 181 MB for `main` and
  `stable-3_5_0` (each dump about 27 MB, `.git` 12 MB), 190 MB with 3.4
  and 3.3 added (their dumps are under 1 MB). `--update` moves it to the
  datasets' current `main` (pkp's CI regenerates the dumps, the `main`
  one from the app tips) and prunes the old objects.
- **What a dataset fleet is.** Dataset fleet `n` (1–9; `--dataset` alone
  is 1) of an app on a slot and line has its own server at **base port +
  60 + n** (8061 for OJS on `main`, 9061 on 3.5, plus the slot's shift), database
  `<campaign db>_ds<n>` (`ojs_test_ds1`, `ojs_test_3_5_ds1`), files dir
  `checkouts[/<line>]/files/<app>-test-ds<n>`, public dir
  `<app root>/public-ds<n>` (relative in the config, since `php -S` serves
  it), Laravel cache `cache/opcache-ds<n>` and config
  `config.test.ds<n>.inc.php`. Only the checkout's code is shared with the
  campaign fleet. Its server is one `php -S` process, which answers one
  request at a time, so a race between two browsers cannot show on it:
  a walk that needs two requests at once restarts it with
  `PHP_CLI_SERVER_WORKERS=2` in front of
  `npm run probe-servers -- --start --dataset <n>` (after `--stop`).
- **The reset** (`shared/playwright/dataset.js`): the config is the
  dataset's own `config.inc.php` with the harness's keys patched in
  (`base_url`, `allowed_hosts`, a session cookie of its own, the
  campaign's DB role and the fleet's DB name, files and public dirs, the
  cache path, SMTP to this slot's Mailpit, the dead-port `[proxy]`);
  everything else stays the team's: the dataset's `app_key`;
  `enable_minified` Off on `main` but On in the stable-3_5_0 dataset, so
  a `lib/pkp/js/` fix tried there sets it Off after each reset; and
  `job_runner` and `task_runner` On, so jobs run at page loads with the
  request's context, not as the suites' `runJobs()` runs them (the job
  tool, no context), and can record otherwise: a claim a suite reads
  after jobs is walked with `job_runner = Off` in the fleet's config and
  the kit's `drainJobs()` too.
  Every reset writes the config afresh, so a walk that needs another
  value (`strict = On`, a short `session_lifetime`, an `api_key_secret`,
  empty in the dataset; a `[general] time_zone` such as `Etc/GMT+12`,
  the one way to put the app's day behind the machine's for a fault
  bound to a date) sets it in `config.test.ds<n>.inc.php` after
  each reset, and the Steps name the setting as the team sets it in
  `config.inc.php`.
  `database.sql` is a `pg_dump --clean` dump owned by `<app>-ci`: the
  load leaves out the leading drops and the `OWNER TO` lines and runs the
  rest in one transaction with `ON_ERROR_STOP`, so it lands whole or
  stops naming the failing statement; the fleet's role owns everything.
  `files/` and `public/` are copied over emptied dirs; the fleet's cache,
  its compiled stylesheets (named after its base URL) and the legacy
  `cache/fc-*.php` files are cleared. Then the schema: the loaded
  `versions` row against the checkout's `dbscripts/xml/version.xml`; a
  lagging dataset gets the app's own `php tools/upgrade.php upgrade`
  (logged to `.reports/datasets/upgrade-<line>-<app>-ds<n>.log`, said in
  the output), and the columns are compared with the campaign's fresh
  install of the tip, a note naming any difference (a schema change
  merged without a version bump).
  `PKP_E2E_DATASET_BRANCH=stable-3_5_0` loads another branch's dataset
  (pkp's own `loaddb.sh <branch>`) and so exercises the upgrade;
  `stable-3_3_0` works too, on `main` and on 3.5. Before an upgrade from
  a dataset older than 3.4 the reset removes the dataset's own usage
  event log, which would stop the 3.4 pre-flight check, and says so.
- **The kit on a dataset fleet.** `bin/probe.js` reads
  `.reports/<PROBE_FEATURE>/fleet.json`: a dataset fleet's sets
  `PKP_E2E_DATASET` (and `PKP_E2E_LINE`, which may be left out), so the
  bag's `baseURL`, `port`, `configFile` and `db` (hence `sql()`) are the
  dataset fleet's and `app.dataset` is its number (null on a campaign
  fleet). `signIn(page, '<username>')` signs in a dataset user as it does
  a roster one: the password rule is the same (the username twice,
  `admin`/`admin`). A walk that starts in the back office passes
  `{contextPath: 'publicknowledge'}`: the site login lands an editor or
  manager on the journal's reader home (no side menu, no "Tasks"). The
  dataset's contexts are bilingual (en, fr_CA): a multilingual field
  draws a box per language, so a page-object locator written on the
  English-only campaign seed (`input[name^="name"]`,
  `iframe[id^="biography"]`) matches two there and fails strict mode;
  scope it to the locale (patterns.md pitfall 11a for a Vue form's
  French boxes). `app.variant()` throws (no validation server); the
  runner's worker ports and the setup project are never involved, and
  `app.users` is still the campaign roster, which the dataset does not
  hold.
- **The overlays on a dataset fleet.** The server runs with the
  checkout's `TEST_API_KEY`, so on `main` and 3.5 the `_test` API
  answers there too: `app.api.createContext({tag, users})` builds a
  scratch context with its own manager beside `publicknowledge` (proven
  on the three apps of both lines), and `drainJobs()` reads its queue.
  The mounted files add an API namespace and builder classes; nothing
  the screens show changes. Never call `app.api.bootstrap()` or a
  scenario that names the roster (`manager.maya`, …) or the seed's
  sections on a dataset fleet: the first writes the campaign seed into
  the dataset, the others fail for want of it. 3.4 and 3.3 have no
  `_test` API; `lineScratchContext()` and `lineUser()` work there as on
  the campaign fleet.
- **Two reporters.** A walk changes the dataset (a decision, a new user),
  and the next walk's steps start from a freshly loaded one, so a walk
  resets its fleet first (`fleet-prep --dataset n --reset`, about 10 s
  for three apps; no test lock is taken, a load weighs what a probe
  does). Reporters never share a fleet number: the first uses `issues`
  (`--feature issues --dataset 1`), a second `--feature issues-b --dataset 2`, and so on
  up to 9 per slot and line, each with its own database and server; a
  reset of fleet 1 never touches fleet 2. The feature names the fleet
  file (`.reports/<feature>/fleet.json`), so a dataset fleet takes a
  feature of its own (`sync-<agent>`, `issues-<agent>`); `fleet-prep`
  refuses one whose file holds a campaign fleet.
  The dataset users' addresses (`<username>@mailinator.com`) are the
  same in the three apps and every fleet of the slot mails the one
  Mailpit, so a mailbox read goes through `app.mail` with a `since` or
  through `app.fleetMail` (patterns.md "Probe kit").
- **Proof**: `shared/playwright/checks/harness/dataset/dataset.js`
  signs in as `dbarnes`, records the dashboard and one submission's
  workflow, then `admin` on Administration (`scratch` as its argument
  adds the `_test` scratch context), on every app and line.

### Building the dataset

PKP's default test dataset (`dataset.md`) was built by the apps' Cypress
data suites. `dataset/` holds its replacement for `main`: a builder that
makes the same context, users and submissions through the app's own
endpoints (the REST API and the screens' form endpoints), with no
browser, no database access and none of the `_test` API. It is not a
test and no suite depends on it. `dataset/README.md` is its guide: the
rules, how it is organised, and what differs from the Cypress-built
dataset.

```bash
npm run dataset-build -- ojs                  # build, dump to .reports/dataset-build/main-ojs-run/out, clean up
npm run dataset-build -- omp --label x --keep # its own label; leave the server and the database up
npm run dataset-compare -- ojs --a db:<reference> --b dump:.reports/dataset-build/main-ojs-run/out/ojs/main/pgsql
```

- **A build** (`bin/dataset-build.js`) is its own install on the slot's
  checkout: database `<test db>_build_<label>`, a `php -S` at **base
  port + 70 + n**, mail to the slot's Mailpit (the users accept their
  invitations through the link in the mail), `public-build<n>/` in the
  app root, run directory `.reports/dataset-build/<line>-<app>-<label>/`.
  The dump lands in pkp/datasets layout under
  `<run dir>/out/<app>/<branch>/pgsql/` (`database.sql`, `files/`,
  `public/`, `config.inc.php`). The run ends with its server stopped and
  its database and public directory removed; `--keep` keeps them. No
  test lock: like a probe it has its own port and database.
- **The comparison** (`bin/dataset-compare.js`) reads two datasets, each
  a live database (`db:<name>`, never written) or a dump
  (`dump:<directory>`, loaded into a scratch database), and prints the
  tables whose rows differ after the noise is taken out (dates relative
  to each side's build day, hash salts, tokens, the install's address),
  then the difference between the two sides' `dataset.md` tables. IDs
  are compared as they are. Exit 0 when nothing differs.

### The plugin sandbox

A third-party plugin's code (MAINTENANCE "Plugin review") runs only
here, never in a slot's checkout and never as the bot's own user, whose
home holds every credential. The sandbox exists on the VM alone; on the
Mac a plugin is only read.

- **The walls.** A rootless Podman pod owned by the user `e2e-plugin`,
  which has no credentials, cannot read `/home/e2e`, and cannot log in
  (sshd, cron and at refuse it). Inside the pod the app runs as uid 33
  with every capability dropped, and its only mount is the review's own
  copy of the app (the harness's `.env*` and test configs left out); its
  database role is no superuser. Every outbound packet of `e2e-plugin`
  and of its subuids, which a process that left its container would run
  as, is logged and dropped by the host (nft table `plugin_sandbox`, log
  `/var/log/plugin-egress.log`, which only the kernel and the helper
  write), the host's own services on loopback included; the host's
  resolver is hidden from the user, and its system bus from the pod.
  The pod's only resolver logs each name looked up and answers none.
- **Its limits.** The sandbox user's home is a 20 GB disk of its own,
  root-owned except where Podman, the work copies and the pod's output
  live, and `~/.config`, which root empties around each session; its
  processes share 6 GB of memory, 4 CPUs and 4096 tasks, and
  each container has its own cap. Its systemd session runs only during a
  review: `up` starts it (never while the egress rule is not loaded),
  `down` stops it, which ends every process the user has.
- **The app.** OJS on `stable-3_5_0`: the line checkout with the
  harness's overlays left out, loaded with PKP's dataset for the line
  (`admin` / `admin` and the dataset's users, docs/process/dataset.md),
  at `http://127.0.0.1:19000`, Mailpit at `:19025`. One pod at a time,
  machine-wide; the ports sit above every slot's and line's band.
- **The claim.** The sandbox serves one review at a time, slots
  included, and the dispatcher keeps which (`/run/plugin-sandbox.claim`,
  root's): a review's first `allow` or `up` takes it, its `down` gives it
  back. While another review holds it, `allow`, `up`, `php`, `snapshot`,
  `logs`, `down` and the canary are refused with the holder's name, so no
  session removes another's pod or allowances; `status` names the holder
  (`claim: pg-549`). A review whose `up` failed still holds it and
  downs it. Only an abandoned review's claim is freed by `down <its id>`,
  after `node bin/slot.js status` shows no session working on it.
- **The browser** that drives the app runs as the bot, outside the wall
  (the maintainer accepted that): the drive makes every context with
  `newGuardedContext` from `sandbox/drive-guard.js`, which refuses and
  logs a page's request to any host but the pod's two ports. The refusal
  sits in the context's proxy (a dead port, the pod's ports bypassed),
  because a route alone sees only the first request of a redirect chain.
  Its `readNotices(page)` keeps the text of every trivial notification
  ("Plugin installed", a settings save), which the page's next
  `fetchNotification` hands out once and a later DOM read misses.
- **A plugin's row in Settings › Website › "Plugins"**: the grid's id
  carries a random suffix, so find the row by the plugin's name
  (`getName()`, mostly the lower-cased class name, though
  `Dc11MetadataPlugin` keeps its case): `tr[id$="-row-<class>"]`, e.g.
  `…-settingsplugingrid-category-themes-row-<class>`; its "Settings"
  and "Delete" links sit in a separate control row
  (`tr[id$="-row-<class>-control-row"]`), shown only after the row's
  `a.show_extras` is clicked. The tab's grids load after the "Plugins"
  tab is clicked (`getByRole('tab', {name: 'Plugins', exact: true})`),
  not from a `#plugins` hash; the gallery's rows are
  `tr[id*="plugingallery"]`, and the hidden Installed Plugins rows match
  a bare text filter first, so add `:visible`. Take the
  settings link as `a[href*="verb=settings"]`: a text match on "Settings"
  finds the row's `hide_extras` toggle first. The settings window is a
  `[role=dialog]`.

```bash
node bin/plugin-fetch.js <gallery PR> pg-<PR>        # download, MD5, unpack safely, compare with the tagged source → .reports/plugin-review/pg-<PR>/integrity.md
node bin/plugin-sandbox.js stage pg-<PR> --package <file> --gallery .reports/plugin-review/pg-<PR>/plugins.xml
node bin/plugin-sandbox.js allow pg-<PR> <host>…     # only hosts the request named; before `up`
node bin/plugin-sandbox.js up pg-<PR>
node bin/plugin-sandbox.js snapshot pg-<PR> <label>  # file hashes, row counts, the watched tables
node bin/plugin-sandbox.js diff pg-<PR> <from> <to>
node bin/plugin-sandbox.js logs pg-<PR>               # DNS, requests, PHP errors, kept in the sandbox user's home
node bin/plugin-sandbox.js show pg-<PR> <file>        # php-error.log, requests.log (an uncaught exception's 500 lands here only), dns.log, db.log, upgrade.log
node bin/plugin-sandbox.js egress pg-<PR>             # drops, allowances and names since the stage
node bin/plugin-sandbox.js down pg-<PR>               # logs, removes the pod, withdraws every allowance, stops the user's processes
node bin/plugin-sandbox.js purge pg-<PR>              # after the report
node bin/plugin-sandbox.js canary                     # the acceptance test of the walls
```

- **The gallery path.** `--gallery` takes the PR's `plugins.xml`; the
  app's Plugin Gallery reads it from the pod, and a release whose MD5 is
  a staged package's is served from the pod, so "Install" takes the
  app's own path, MD5 check included, without leaving the machine.
  The gallery lists only a product's newest compatible release
  (`PluginGalleryDAO::_compatibleFromElement`), so an upgrade drive
  installs the older release through Installed Plugins › "Upload A New
  Plugin" with its staged package, then upgrades from the gallery. On the
  dataset's one-journal site Administration shows no site Plugins page
  (`AdminHandler::siteSettingsAvailability`): the site grid is fetched at
  `index/$$$call$$$/grid/admin/plugins/admin-plugin-grid/fetch-grid`, and
  a plugin's "Delete" is offered to `admin` only. A theme's upgrade
  leaves the replaced version's compiled stylesheet in
  `cache/<context>-stylesheet-<hash>.css` (core clears it only on its
  own triggers, U62), so a theme's "after" shots follow Administration ›
  "Delete Template Cache", a button that asks through a native `confirm()`.
- **Allowing a host** opens it for a few hours (`--hours`, default 4):
  its public addresses go into the rule, its name into the pod's
  `/etc/hosts`, and the call into the log. `down` withdraws every
  allowance, even when removing the pod fails; a private or loopback
  address, or one of this machine's own, is never opened.
- **Core's own traffic.** OJS itself looks up `download.db-ip.com` (the
  usage statistics' geo database), `zenodo.org` (the ROR registry,
  `UpdateRorRegistryDataset`, at the pod's start) and `pkp.sfu.ca`: every Administration
  page runs the version check (`AdminHandler::initialize` →
  `VersionCheck`, `ojs-version.xml`), and so does Settings › Journal
  (`ManagementHandler.php:177`), with "Failed to retrieve the latest
  version info" in the PHP log at the same second. Both stay dropped and
  are reported as
  core's, not the plugin's. So are `setup.sh`'s self-test drops (1.1.1.1:443,
  three connections of five SYNs, one per uid), logged whenever setup runs.
  A name or address the canary run also shows is core's, not the plugin's.
- **Driving the pod's app.** Installed Plugins' "Enabled" box re-renders
  its row, so Playwright's `check()` reports no change: click it and read
  the row; switching it off first asks "Are you sure you want to disable
  this plugin?". Plugin settings written by SQL stay unseen until the
  `pluginSettings-<context>-<plugin>` cache entry is forgotten
  (patterns.md "Probe kit", `sql`). A PHP snippet through `php` needs a
  command-line tool instance for its router (as `tools/jobs.php` makes),
  since a bare `tools/bootstrap.php` makes every localized getter throw;
  and `jobs.php run` returns while a retried job waits out its backoff,
  so each retry is one more run. A table is read with
  `plugin-sandbox.js sql <review> "<one statement>"`, as the app's own
  role: rows tab-separated, or the database's error.
- **The canary** (`sandbox/canary/probe.php`) tries the ways out a
  plugin could: the bot's files, `/etc/shadow`, DNS over the pod's
  resolver, pasta's and an outside one, HTTP by name and by address, the
  host's Postgres, SSH and Mailpit, this machine's own addresses, the
  database role running a program, a write outside its folder, and a
  PHP log replaced by a symlink. Re-run
  it after any change to `sandbox/` or the VM.
- **The bot's door** is the socket `/run/plugin-sandbox.sock` (root's,
  the bot's group, mode 0660): for each connection systemd starts a root
  dispatcher that runs either the helper `/usr/local/sbin/plugin-egress`
  or `/srv/plugin-sandbox/bin/pod.sh` as `e2e-plugin`, nothing else,
  from one line of at most 4 KB, never through a shell; its unit hides
  every home from it. The reply ends with the request's own random id,
  so nothing the pod prints passes for the dispatcher. Not sudo: the
  bot's unit sets `NoNewPrivileges`, which closes sudo to every bot
  session. What the pod writes is read only through the socket, as the
  sandbox user, never through a symlink (`show`).
- **The VM setup** is root's: `sudo bash sandbox/vm/setup.sh`, idempotent
  and refused while a pod is up, makes the user, its disk, `/srv/plugin-sandbox`,
  the rule, its log, the helper, the socket and its dispatcher, and
  builds the images (bases and pulls pinned by digest; `up` checks the
  ids setup recorded) with the rule lifted for the build alone, then
  checks that the user and its subuids reach nothing. It also gives the
  bot's unit `UMask=0027` and a private `/tmp`, effective at its next
  restart. `pod.sh`, the helper and the dispatcher are installed
  root-owned, so a change to any of them takes a setup re-run
  (`--no-build` skips the images).

## Slots (parallel sessions)

Up to three sessions work on the VM at once, each in its own **slot**: a
full clone of this repo with its own `checkouts/` (every line), databases,
Mailpit and API key. Only Postgres, the cores and `origin` are shared.

| slot | clone | ports ojs/omp/ops (the stable lines: +1000 3.5, +2000 3.4, +3000 3.3) | DBs (plus `_3_5`, `_3_4`, `_3_3`) | Mailpit (SMTP) | `TEST_API_KEY` |
|---|---|---|---|---|---|
| 0 | `/home/e2e/pkp-e2e` | 8000/8100/8200 (9000…, 10000…, 11000…) | `<app>_test` | 8025 (1025), systemd | `playwright-test-key` |
| 1 | `/home/e2e/pkp-e2e-s1` | 8300/8400/8500 (9300…, 10300…, 11300…) | `<app>_test_s1` | 8026 (1026) | `playwright-test-key-s1` |
| 2 | `/home/e2e/pkp-e2e-s2` | 8600/8700/8800 (9600…, 10600…, 11600…) | `<app>_test_s2` | 8027 (1027) | `playwright-test-key-s2` |

- **Identity.** `PKP_E2E_SLOT=<n>` in the clone's `.env` makes it slot n
  (`resolveSlot()` in `bin/apps.js`): every port shifted by
  `slotPortShift(n)`, +n×300 for slots 0–2 and the same again 4000 higher
  for each three numbers above them (clear of the lines' +1000, +2000, +3000 and of the
  +0…+91 bands; the `ore` line's +8000 takes the place of slots 6 to 8; `slot.js` keeps a literal copy), DB suffix `_s<n>`, Mailpit
  8025+n / SMTP 1025+n, the key suffix `-s<n>`. `fetch-apps` bakes them
  into each checkout's `.env.playwright` and `config.test.inc.php`. Unset
  is slot 0, CI's values. The per-slot key is a tripwire: a run that adopts
  another slot's leftover server (`reuseExistingServer`) gets 401 on its
  first seed instead of writing into another slot's database.
- **The private security repo.** `/home/e2e/pkp-e2e-sec`, the
  `../pkp-e2e-sec` of every slot, is one clone they share (its
  `security_policy.md` is the rule for anything security-shaped). The
  SessionStart hook pulls it when it is clean and says so; a session
  pulls with `--rebase` before writing there and pushes before it ends,
  staging its own paths by name (never `git add -A`: another slot's file
  may sit in the tree, not yet verified). Another session's files there
  are left alone, and they never block a slot: the slot's own work in
  this repo is what is checked. If the hook reports it
  missing, clone it there (the VM's GitHub token reaches it).
- **Kept checks** name their database `dbName(app.name)` (`bin/apps.js`) or
  the probe kit's `app.db`, never a literal `<app>_test`, which is slot 0's.
- **Mailpit.** Slot 0's is the systemd service. Slot n's is started on
  demand, detached, by any Playwright config load or probe that finds it
  silent (`shared/playwright/mailpit.js`; its database is
  `~/.local/state/mailpit/mailpit-s<n>.db`). The roster's addresses are
  fixed, so two slots on one Mailpit would read each other's mail.
- **The test lock.** Every Playwright run (the config takes it at load),
  `test:<app>`, `test:final` and `fleet-prep` take one machine-wide lock
  (`shared/playwright/test-lock.js`): shared among one slot's runs, so a
  session's three test authors (RUNBOOK step 8) still run side by side,
  though two runs of one app take turns (they share its worker servers),
  and exclusive against other slots, because concurrent fleets on these
  cores turn the suites flaky. Slots take turns in request order: a run
  joins its slot's hold only while no other slot has a run that asked
  earlier. Whole suites run on CI ("CI", `bin/ci.js`), so a hold lasts
  minutes, not the hour one app's full local run takes. A waiting run prints who holds it (
  `node shared/playwright/test-lock.js status`). It is a kernel `flock` owned by
  one small holder process per slot, released once the slot's last run
  exits, a crash or a kill included. Probes (`bin/probe.js`, the probe
  servers) take no lock. Off on CI, without `flock(1)` (macOS) and with
  `PKP_E2E_LOCK=off`. A run can wait behind another slot's final, so a
  session starts runs in the background with its keepalive armed (RUNBOOK
  "Keep the thread ticking").
- **The slot registry** (`bin/slot.js`; state in `~/.pkp-e2e-slots/`,
  `slots.json` lists the clones, `registry.json` the holders). The bot
  (claude-threads with a local patch, `~/.pkp-e2e-slots/claude-threads/`)
  calls `acquire` when a thread starts or resumes and `release` when its
  session pauses or ends. A new session takes the free slot used longest
  ago. A pausing session's slot is freed only when its clone is clean:
  nothing uncommitted, untracked, stashed or unpushed in this repo (the
  app checkouts do not count). Otherwise it stays **blocked** for that
  thread and the bot mentions the owner there; the slot frees when the
  thread resumes and finishes, or with `node bin/slot.js free <n>`. A
  session that cannot leave this clone, or its own work in
  `../pkp-e2e-sec`, committed and pushed at its end says in its thread what is left and why, tagging the thread's
  owner, as the bot does, and also @blessie while @jarda.kotesovec is
  away. A
  resumed thread returns to its own slot, or, when another session holds
  it, starts fresh in a free one with the thread's messages.
  `node bin/slot.js status` shows all of it.
- **The SessionStart hook** (`.claude/settings.json` → `bin/slot.js hook`)
  tells every session its slot, ports and checkout state, and a resumed one
  what moved since its pause. A manual `claude` started in a free slot
  registers itself, so the bot does not place a thread on top of it.
  It also puts `bin/commit-msg.js` in place as the clone's commit-msg
  hook, which writes a pkp issue or PR in a commit message without the
  owner (`pkp-lib#13447`), so a pkp-e2e commit puts no "referenced" line
  on pkp's issue.
- **Feature claims.** `node bin/slot.js claim U<nn>` (RUNBOOK step 1)
  refuses a feature another slot's session holds; a claim lapses when its
  session's slot is freed, and a session drops one early with
  `node bin/slot.js unclaim U<nn>`.
- **A session never runs `acquire`, `release`, `reconcile` or `free`.**
  They are the bot's and the operator's, and `slot.js` refuses them
  inside a Claude session: a release from the session frees the slot
  under its own feet. `PKP_E2E_SLOT_FORCE=1` in front overrides, when
  the operator asks a session to do it.
- **Cleanup is per slot.** Kill by this clone's paths or ports, never a
  broad `pkill php` or `pkill chrome`. The bot's `release` (a pause or an
  end, free or blocked), `reconcile` and `free` stop every `php -S`
  serving from the slot's clone, its restart loop included
  (`stopSlotServers()` in `bin/slot.js`): the probe, validation and
  dataset servers are kept between scripts on purpose and stop only
  there, so a resumed session starts them again (
  `probe-servers --start`, `fleet-prep --dataset n`). The slot's browsers go with them:
  a `chrome`, `Cypress`, its crashpad handler or an `Xvfb` whose working
  directory lies in the clone, which a run killed mid-way leaves behind.
  The VM's hourly `e2e-orphan-sweep.timer`
  (`sudo bin/orphan-sweep.sh --install`) is the net under it: such a
  browser older than two hours that no process owns any more (parent pid
  1) is killed and logged as `orphan-sweep`.
- **Provisioning a slot**: clone `origin` to `/home/e2e/pkp-e2e-s<n>`, write
  `.env` with `PKP_E2E_SLOT=<n>` and the relative `<APP>_ROOT`s (`.env.example`),
  `npm ci`, `npm run fetch-apps -- --reference /home/e2e/pkp-e2e` (borrows
  slot 0's objects), the same with `--line stable-3_5_0` (and
  `stable-3_4_0`, `stable-3_3_0` when the slot needs them), `npm run mount`
  for every line, `npm run fetch-apps -- --line ore ojs` for the `ore`
  line, then add the clone to `~/.pkp-e2e-slots/slots.json`.

## Runtime model

- **One `php -S` server per Playwright worker**, at
  `basePort + parallelIndex`. `php -S` serves one request at a time, so a single server
  would serialize the suite. Playwright's `webServer` array owns the servers'
  lifetime. The ready probe is a static file, so a server counts as up before
  the DB is installed. Each server runs with `max_execution_time=120` and
  inside a small restart loop, so a crashed `php -S` respawns within a second
  instead of stranding its worker for the rest of the run. Playwright
  stops them when a run ends, fails or takes a Ctrl-C, and the config makes
  a SIGTERM to the runner (a stopped background task, a timeout) exit
  through the same teardown. Only a SIGKILLed run leaves them serving,
  until the slot's release ("Slots"); a run in the meantime adopts them.
  CI's servers keep a PHP file they have compiled for up to 2 s (OPcache
  revalidation); the VM's run without it, so a test that rewrites a PHP
  file under a running server (a plugin's new version) reads the change
  in a bounded retry, or it passes here and reads the old code on CI.
- **Worker count**: `PLAYWRIGHT_WORKERS`, or auto-detect when unset. The
  auto-detect uses the performance-core count where the OS exposes it (Apple
  Silicon sysctl, Intel hybrid sysfs), otherwise every CPU core, with a
  minimum of 2. The measured knee is one worker per fast core: the P-cores
  on the Mac, 8 on the 8-core VM, 4 on CI's 4-vcpu runners, which pin
  the env var explicitly.
- **Server output** goes to
  `apps/<app>/playwright/.server-logs/server-<port>.log` (request log plus
  PHP warnings); the probe servers' is `server-<port>-probe.log` beside it,
  a dataset fleet's `server-<port>-ds<n>.log`.
  Look there when debugging server-side errors (a 500 a probe's traffic
  shows); it carries only the request line of a 500 (`[500]: POST …`),
  whose exception sits in the app's own log under the fleet's files dir,
  `logs/app-<date>.log` (`checkouts/files/<app>-test/` on `main`), where
  the ORCID log (`OrcidManager`) and the queued jobs write too; a
  dataset fleet's config logs to `errorlog`, so its exceptions are in its
  own server log. The kit's `serverLog(app)` reads the probe server's or
  dataset fleet's log from a mark (patterns.md "Probe kit"); every agent
  on that fleet writes to it. A server
  adopted through `reuseExistingServer` (a stray one on a worker port)
  keeps logging wherever it was started.
- **Project chain**: `setup → {shared, <app>} → <app>-serial → <app>-solo`.
  The setup project probes `GET /api/v1/_test/bootstrap`. Warm, it is a no-op
  in under a second. Cold, it installs the schema through
  `tools/installTest.php` and seeds. The serial project runs after everything
  else and holds only globally-scanning specs and queue drains; it uses up to
  four workers, since its specs seed their own scratch contexts and
  `runJobs()` waits until the shared queue is empty, reserved jobs included
  (the U61 testing queue, `queuedTestJob`, which no drain runs, left out:
  scenarios.md "POST scenarios/job").
  A test that asserts "still nothing, until the jobs run" cannot share the
  queue with other tests' drains: it carries `@solo` in its title and runs
  alone in the solo project, last.
  In one invocation a single red in `shared` or `<app>` would skip every
  serial and solo test, so `npm run test:<app>` runs the chain as three
  passes, with a fleet reset before the serial one ("Running"). So
  serial and solo specs seed what they need and never read what the app
  pass left.
- **Animations are globally disabled** (`reducedMotion: 'reduce'` plus the
  `motion.js` CSS in every context). `trace: 'on-first-retry'` records nothing
  while retries are 0. Turn retries on when hunting a failure.
- **One shared DB and files dir per fleet** behind all its worker servers.
  Isolation comes from data namespacing with unique tags, not from separate
  databases. See `patterns.md` tag conventions.

### The validation-variant server

Some behaviors are config keys with no per-entity switch: email validation
(`[email] require_validation`) and the ALTCHA spam check on registration
(`[captcha] altcha`, `altcha_on_register`). PRINCIPLES.md D9 forbids editing
the running config, so each fleet also starts **one fixed extra server at
`basePort + 90`** (8090 for OJS, 8190 for OMP, 8290 for OPS; workers never
reach that offset) that serves the same install through a second config
file. It shares the fleet's DB, files dir and Mailpit; only the config
differs, so users, journals and mail created there are the ordinary seeded
ones.

- The file is `config.test.validation.inc.php` next to the default config.
  `config-factory.js` regenerates it on every Playwright config load from
  the default file, flipping `require_validation = On`, `altcha = on`,
  `altcha_hmackey` (a fixed test key) and `altcha_on_register = on`, and
  re-pointing `base_url` to the variant port. `base_url` matters: the app
  builds the activation link in the validation email from it, and a link to
  worker 0's server would land on a config that says validation is off.
  Never edit the file by hand; it follows the default config, which CI
  generates fresh each run.
- Tests reach it through the `variants` fixture:
  `await page.goto(`${variants.validation}/index.php/publicknowledge/user/register`)`.
  Only explicit navigation goes there. `baseURL`, `storageState`, `asUser`
  and `pkpApi` stay on the worker's own server, so a test on the variant
  logs in through the UI itself.
- Its log is `.server-logs/server-<port>-validation.log`. For poking around
  by hand, `npm run probe-servers -- --start` brings it up when nothing
  answers on its port.

### The reauth-variant server

`[security] password_timeout` puts a Site Administrator's "Confirm Access"
gate in front of Administration: the password asked again, valid for that
many minutes (renewed by each Administration request inside the window),
and an Administration page left open past it refused on its next save
("Your access to Administration has expired…"). It is off (0) in the
default test config and has no per-entity switch, so (D9) each fleet also
starts **one fixed server at `basePort + 91`** (8091 for OJS, 8191 for OMP,
8291 for OPS on slot 0; 8391/8491/8591 on s1), built exactly like the
validation variant: the same install, DB, files dir and Mailpit, its own
config file.

- The file is `config.test.reauth.inc.php`, regenerated by
  `config-factory.js` (`VARIANTS.reauth`) on every Playwright config load
  from the default one with `password_timeout = 1` (one minute) and
  `base_url` re-pointed to the variant port (the Confirm Access form and
  the redirects after it are built from it). `probe-servers --start`
  writes it the same way before starting the server, so a probe works
  before the first Playwright run after a checkout. CI derives it from
  the `config.test.inc.php` `make-test-config.js` generates, at its own
  base port (+91 is clear of every CI worker).
- Tests reach it as `variants.reauth`, probes as `app.variant('reauth')`,
  and sign in through its own Login page
  (`${variants.reauth}/index.php/index/en/login`); a `storageState` or
  `asUser` session belongs to the worker's server. Cookies ignore the
  port, so a test that uses both servers keeps them in separate browser
  contexts.
- Only `admin` meets the gate; every other role is turned away from
  Administration by its ordinary role gate on both servers. On the
  default server Administration never asks (its `admin/confirmAccess`
  address sends straight on to Administration).
- What the gate does there, on all three apps: Administration ›
  Hosted Journals opens
  `admin/confirmAccess?source=<the interrupted page>`, headed "Confirm Access", "Signed in as {name}. Please enter your
  password to continue.", "Password", "Cancel", "Submit"; the password
  lands back on the interrupted page; inside the window `admin/confirmAccess`
  alone sends to Administration. Before confirming, `admin/confirmAccess`
  alone (no `source`) sends to the user's home: the site's homepage
  (`index/index`) with a second context hosted, the seeded context's own
  homepage when it is the only enabled one.
- The window is wall time: a test that crosses it waits it out (a minute
  and a few seconds). Each test signs in afresh
  on the variant, so one test's confirmed window never opens another's.
- Its log is `.server-logs/server-<port>-reauth.log`.

## config.test.inc.php — the local test config

Each app has a local, gitignored `config.test.inc.php`. The app reads it
through the `PKP_CONFIG_FILE` env var, which is the whole switch between the
dev install and the test install. Generate it from the app's own template with
`node bin/with-app.js <app> shared/playwright/make-test-config.js > "$APP_ROOT/config.test.inc.php"` (the env inputs are
documented in `shared/playwright/make-test-config.js`; CI uses the same
generator), or write it by hand. Besides its own Postgres `<app>_test` DB and
files dir it must carry:

- `allowed_hosts` pinned to `127.0.0.1` (plus the fleet's port)
- `installed_locales = en,fr_CA`. The bilingual base context needs it.
- `[schedule] task_runner = Off` and `[queues] job_runner = Off`. Nothing
  queued or scheduled runs on its own. Serial specs invoke the runners
  explicitly (see the parallel lesson on runners in `patterns.md`).
- `[proxy] http_proxy/https_proxy = http://127.0.0.1:9`, a dead local port.
  PKP wires `[proxy]` into Guzzle and Laravel HTTP, so every server-side
  outbound HTTP call fails fast. Tests never reach real external services,
  and a hung outbound call cannot stall a single-threaded worker server.
  SMTP to Mailpit is unaffected; an HTTP call from the app's code to a
  stand-in on 127.0.0.1 goes to the dead proxy like any other (`no_proxy`
  in the environment is not read), so a PHP driver that needs one points
  `Config::getData()['proxy']` at its own stub in its process, as
  `checks/sync/pkp-lib-13475/lookups.php` does. An agency export
  ("Export DOIs" for Crossref or DataCite) stops for the same reason, at
  the schema fetch, with an "Error" window or a 400 "An XML validation
  error occurred": read what an export or a deposit would carry with a
  read-only CLI call that builds the XML with validation off, as
  `checks/sync/pkp-lib-13460/deposit-lists.php --xml` does on OJS, and
  say in a report's Steps that the file came from that read. Do not remove
  it, and re-add it by hand on new machines. There is no OS-level firewall
  and no DTD mirror.
- `[database] persistent = On`. The fleet's `php -S` servers keep their
  PDO connection between requests, so `npm run reset:<app>` drops the
  database with `dropdb --force` (the idle backends are terminated; the
  servers reconnect).
- `public_files_dir = public`, relative to the app root as the template
  says; the generator refuses an absolute `TEST_PUBLIC_FILES_DIR`, which
  breaks picture uploads through a formatted-text box. A suite that
  reads the value from the config resolves it against `PKP_APP_ROOT`.
- `enable_minified = On`. Backend pages then load the app's committed
  `js/pkp.min.js` instead of about 107 separate scripts, so a `lib/pkp/js/`
  fix reaches the fleets and CI only once that bundle is rebuilt with it (a
  dataset fleet on `main` runs the sources). To rebuild, run the final
  compile step of `lib/pkp/tools/buildjs.sh` directly; its lint gate blocks
  on old style nits.

Never delete `config.test.inc.php` on its own, because the template resets
`installed=Off`. `npm run reset:<app>` is the sanctioned way to wipe an
install, and it refuses any DB whose name lacks "test".

**Always drive the fleets through `127.0.0.1`, never `localhost`.** A page
request carrying `Host: localhost` ends in a bare 400. The 400 comes after the
locale 302, so the first response looks fine and only the followed redirect
fails. The `_test` API answers on either host, which makes the mistake harder
to spot: seeding succeeds and the browser step dies.

## Env vars (`.env.playwright`; shell exports win)

- `PKP_CONFIG_FILE`: absolute path to `config.test.inc.php`
- `PLAYWRIGHT_BASE_PORT` / `PLAYWRIGHT_WORKERS`: worker 0's port, and the
  worker count (unset = auto-detect, see above). A second runner beside
  the session's own takes a base whose whole band (+0 … +91) is clear of
  every slot and line ("Slots"): 13000, 13100 and 13200
  for OJS, OMP and OPS, plus 300 times the slot's number.
- Flake-hunting levers (`shared/playwright/support/throttle.js`): opt-in,
  never in CI or a final. Each acts on every context the fixtures open
  (`page`'s, `asUser()`'s and a test's own `browser.newContext()`).

  | Variable | What it does |
  |---|---|
  | `PLAYWRIGHT_CPU_THROTTLE=<n>` | Runs every page's main thread n times slower (Chromium only). A short probe at 6 reproduces a loaded CI runner's jank; a long scenario at 2–4 only runs into its own timeouts. |
  | `PLAYWRIGHT_RAF_HOLD_MS=<ms>` | Defers every `requestAnimationFrame` callback, for a race in the frame or two after a click, which the throttle and `--trace on` both hide. |
  | `PLAYWRIGHT_HOLD_URL=<regex>` with `PLAYWRIGHT_HOLD_MS=<ms>` | Holds every request whose address matches before it goes out. |
  | `PLAYWRIGHT_IFRAME_HOLD=<regex>` with `PLAYWRIGHT_IFRAME_HOLD_MS=<ms>` | Hands every "load" listener of an iframe whose id matches its event that much later, so one TinyMCE editor finishes its set-up after the others (`-fr_CA-` for a legacy form's second language). |
  | `PLAYWRIGHT_LEVER=<module>` | Calls that module's export (`async (context) => {}`) with every context, in every worker: a lever placed relative to the test's own actions, without editing a test. |

- `TEST_API_KEY`: enables and gates `/api/v1/_test/*`. The namespace answers
  404 unless the var is in the server's environment, and 403 unless the
  request's `X-Test-Key` header matches.
- `MAILPIT_URL`: the Mailpit HTTP API (default `http://127.0.0.1:8025`).
  Mailpit is one shared instance across every worker and all three fleets
  (`brew services start mailpit`); its recipient addresses are scoped per
  app, so two runs of the same app must never overlap (MAINTENANCE
  "Session hygiene"). The instance keeps at most 500 messages, and on a
  busy day it sits at that cap, so a "no email was sent" reading counts the
  messages to a fresh recipient, never the total.

## Running

All commands run from the pkp-e2e root. `ojs` below stands for any of
`ojs`/`omp`/`ops`:

```bash
npx playwright install chromium      # one-time, installs Chromium
npm run test:ojs -- --project=setup  # seed the test DB (cold ~1-3 min; warm <1s no-op)
npm run test:ojs                     # full run for one fleet: reset, the three passes (app, serial, solo), reset before serial
npm run test:ojs -- --project=ojs    # only the app project (name varies per app); a --project is one plain invocation
npm run test:ojs -- --ui             # Playwright UI mode — best for iterating (one plain invocation)
PWDEBUG=1 npm run test:ojs           # step-through
npm run reset:ojs                    # nuke the test DB and the app's data caches (forces cold bootstrap next run)
npm run probe-servers -- --start|--status|--stop [--app ojs]   # detached probe servers at base+50 (and the variants at +90, +91)
npm run fleet-prep -- --feature U03 [--reset] [--apps ojs,omp]  # per app: reset?, setup project, probe server; .reports/U03/fleet.json (a subset run keeps the other apps' entries)
npm run test:final -- --feature U03 [--apps ojs] [--grep @smoke] # the suites one after another; logs in .reports/U03/final-run-<app>.log
npx playwright test -c configs/ojs.config.js apps/ojs/playwright/tests/U03-user-profile.spec.js   # one spec by path (an agent's green run)
npx playwright test -c configs/ojs.config.js --project=ojs-serial --no-deps apps/ojs/playwright/tests/serial/U05-notifications-center-and-email-preferences.spec.js   # one serial spec alone, on a warm install
```

`npm run test:<app>` without a `--project` (`bin/test-app.js`) runs three
Playwright passes, in order and always all three, and exits non-zero if
any failed (Project chain above). The caller's args (`--reporter`,
`--grep`, `--trace`, `--workers`, file filters) go to every pass, and
every pass takes `--pass-with-no-tests`; a run in which no pass ran a
test fails. Each pass writes its own output folder, `<out>/app`,
`<out>/serial` and `<out>/solo`, where `<out>` is the caller's
`--output` or `apps/<app>/playwright/test-results/`, because a run
empties its output folder first and one folder lost the earlier passes'
error contexts. A `test-app: pass n/3 (…)` line opens and closes each
pass in the console. A `--project`, `--ui` or `--list` makes it one plain
`playwright test` invocation, as before.

A whole-suite run resets the fleet before the app pass, so it starts
from a fresh install as a CI shard does and what filtered runs, probes
and claim checks left does not pile up, and again between the app pass
and the serial pass (`reset.js`, then the setup project, quietly; one
`test-app: … fleet reset` line each, about 8 s). So a whole-suite run
must not share its fleet with another runner. A run with a filter (file or folder names, `--grep`,
`--grep-invert`, `--last-failed`, `--only-changed`) skips both resets,
because filtered runs are the ones that share a fleet (a test author
beside the harness agent); `--no-reset` skips them on a whole-suite run
too. Two runs of one app at once share its worker servers as well, and
the run that started them stops them when it ends, so the other fails
mid-run ("An unexpected error has occurred"): the test lock queues a
slot's second run of an app until the first ends, so just start it. The app pass's database is gone after the run; its error contexts
and traces stay in `<out>/app`.

Start every run in the background with its output in a file, never under
a shell `timeout` or a `tail` pipe: a run may first wait in the test lock
("Slots"), and its four-minute budget (the waiting agent's prompt cache)
starts at its first test. Wait on the background task's own completion
notice or poll the file for the summary line, never `pgrep -f` on a string
the waiting loop's own command line carries. Whole-suite runs are CI's (`node bin/ci.js`,
"CI"); `test:<app>` and `test:final` serve work on the local runtime
itself (MAINTENANCE "Session hygiene").

In a plain `npx playwright test` command:

- a serial spec selected by path alone runs its dependency projects
  (`setup`, `shared`, the app project) in full first; add
  `--project=<app>-serial --no-deps` on a warm install to run it alone;
- its `@solo` tests need a second command,
  `--project=<app>-solo --no-deps`; the config refuses a `--no-deps`
  command that selects the solo project beside any other;
- a serial file whose every test is `@solo` answers "No tests found" in
  the serial command, so it runs in the solo command alone;
- a suite id as the filter (`U12`) also matches `tests/serial/U12-…` and
  pulls in the whole chain: an app suite's regression run names
  `--project=<app>`.

`fleet-prep` and `test:final` run the apps one after another and leave
`PLAYWRIGHT_WORKERS` to the environment. A slot has one database and one
probe server per app, whatever `--feature` names (dataset fleets apart),
so a `--reset` there or `reset:<app>` drops the data under every agent
driving that app: prepare every fleet a session needs before its first
agent starts, and never reset an app another agent is on (a probe in
flight answers 500 "database … does not exist").
Probe servers may stay up during a
run; nothing else may listen on a worker port, because the run adopts a
server it finds there (`reuseExistingServer`).

Long-lived DBs accumulate state that pollutes COUNT assertions and tag
searches. After a reset, the first run can die on a webServer start race, so
relaunch it. A killed run's php servers are adopted by the next run
("Runtime model"); its chromium is not, so kill the chromium under this
run's node process before re-running, never a broad `pkill` ("Slots":
other slots run beside it).

## CI

- `.github/workflows/e2e.yml` runs the three-app matrix on every push and
  PR of this repo, and nightly against the apps' `main`. Its
  `workflow_dispatch` form takes `ojs_ref`, `omp_ref` and `ops_ref`, so a
  branch of this repo can be run against a pinned app commit:
  `gh workflow run e2e.yml --ref <branch> -f ojs_ref=<sha>`; a PR head on
  a contributor's fork needs `-f ojs_repo=<fork>/ojs` beside it, and
  `-f apps=ojs` runs only that app. Every dispatch is its own concurrency
  group (two slots dispatch from the same commit); a push cancels only
  the same branch's older push run, except on `main`, where every commit
  runs.
  `-f pkp_lib_ref=` and `-f ui_library_ref=` (a full sha or
  `pull/<n>/head`, fetched from pkp/pkp-lib and pkp/ui-library) pin every
  app's `lib/pkp` and `lib/ui-library` before the installs, whatever the
  app commit's pointers say: a PR review's merge result when an app PR
  carries no submodule bump or an app has no PR of its own (the job
  summary names the pinned commits). App repo checks never pin: their PRs
  carry the submodule bumps.
  `gh` works on this repo and on the pkp org.
- **`node bin/ci.js` is how a session uses CI**, the home of every
  whole-suite run: `watch` waits for the push run of `HEAD` (or `--sha`,
  or a run id), `dispatch` starts `e2e.yml` from `--ref <branch>` with
  `--<app>-ref`, `--<app>-repo`, `--pkp-lib-ref`, `--ui-library-ref` and
  `--apps` and waits for it, `summary <run-id>` reports a finished one.
  It prints a line as each job ends, then every failed and flaky test per
  app from the job logs and the run's URL; exit 0 green, 1 red, 2 no run
  or timed out (`--timeout <min>`, default 120). Run it in the background
  under the keepalive. A branch name with `/` gets no push run, and
  neither does a push touching only `docs/`, `*.md` files or
  `shared/playwright/checks/` (`e2e.yml` `paths-ignore`): `dispatch` runs
  such a branch when a suite run is wanted.
- `.github/workflows/e2e-matrix.yml` is the daily configurations run
  (00:37 UTC, and on dispatch): the three suites on the PHP and
  database combinations PKP tests on beside the usual one, 36 jobs.
  `node bin/ci.js matrix [<run-id> …]` lists what failed in the latest
  one (or the runs named) per configuration, set against the latest
  nightly and the known rows of ci-triage (MAINTENANCE "The
  configurations run"). One configuration alone is a dispatch of
  `e2e.yml`: `node bin/ci.js dispatch --php 8.2 --database mysql`
  (`-f php_version=` and `-f database=`: `pgsql`, `mysql` or
  `mariadb`), from any branch and with every other option. Its jobs
  are named `e2e (<app>, php 8.2, mysql) n/3` and its artifacts end in
  `-php8.2-mysql`; a red MySQL or MariaDB job prints the server's log,
  with every deadlock, in the step "Database log".
- `.github/workflows/run-app.yml` is the reusable job. Each app repo's
  `e2e-tests.yml` calls it on every push and PR with `app_ref` set to the
  commit under test; it runs this repo's `main` unless `e2e_ref` is given.
  The hooks also pass `companion_branch`, the PR's branch name: when a
  pkp-e2e branch of the same name exists, the suite runs from it instead
  (MAINTENANCE "A developer's PR fails the suite"). Pushing such a branch
  can print the ruleset's "Bypassed rule violations" notice ("Cannot
  force-push to this branch", "creations being restricted"): that is not a
  refusal, and `git ls-remote origin <branch>` shows the new head.
- CI runs each app as three shards (one job each with its own services
  and install, check names `e2e (<app>) n/3`) at `PLAYWRIGHT_WORKERS=4`
  and `--retries=1`. A shard runs three passes, because Playwright shards
  only the projects named on the command line and runs their dependency
  projects in full on every shard:
  `--shard=n/3 --project=shared --project=<app>` (setup runs as their dependency), then
  `--project=<app>-serial --no-deps`, then `--project=<app>-solo --no-deps`, both sharded and
  `--pass-with-no-tests` (the passes `npm run test:<app>` runs locally,
  "Running"). Between the first and the second, `reset.js` and the setup
  project (unsharded) give the serial and solo passes a fresh install, as
  locally. The shard count is set in `run-app.yml` alone,
  and the app hooks follow it since they call that workflow at `main`.
- Each pass is split by time, not by count: the reporter
  `shared/playwright/timed-shards.js` packs the pass's tests longest-first
  onto the least-loaded shard by their CI duration in
  `shared/playwright/timings/<app>.json` (a test without one weighs the
  pass's median), and every shard excludes the tests that are not its own
  (a `timed shards:` line opens each pass in the log). Every shard
  uploads its fresh durations as
  `timings-<app>-<n>`; `npm run shard-timings [-- <run-id> ...]` (default:
  the three latest green `main` runs) writes their median back into
  `timings/`. `PKP_E2E_TIMED_SHARDS=0` restores Playwright's split. A
  CLI `--reporter` drops the reporter, and with it both halves.
  Failure artifacts are per shard (`playwright-artifacts-<app>-<n>`) and
  include `.server-logs/`; each pass writes `test-results/{app,serial,solo}/`,
  and a green shard with a flaky test uploads them too, so a flake's failed
  attempt leaves its `error-context.md`, beside an `asUser-page-<n>.aria.yml`
  for every page of an `asUser()` context (iframes included), which the
  error context does not snapshot.
- The latest run of `e2e-tests.yml` on an app repo's `main` is the
  authoritative "is the app's tip red?" answer:
  `gh run list -R pkp/<app> --workflow e2e-tests.yml --branch main`, then
  `--log-failed` and `gh run download` on the run (ci-triage "Where to
  look"). Without a token
  `https://api.github.com/repos/pkp/<app>/actions/workflows/e2e-tests.yml/runs?branch=main&per_page=5`
  still lists the runs with their head SHAs.

## Verify before trusting

File paths, selectors and schema fields cited across these docs are
snapshots, and UIs drift faster than docs.
