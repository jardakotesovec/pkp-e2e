# The "What is ORCID?" and "ORCID Authorization" pages' browser tab shows only "| {journal name}"

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OPS (code; the bundled ORCID Profile plugin, when enabled; OMP bundles none)
  - 3.3: OJS, OPS (code; the bundled ORCID Profile plugin, when enabled; OMP bundles none)
- **Introduced** not traced; in the ORCID Profile plugin since at least [0d4b7a6555](https://github.com/pkp/orcidProfile/commit/0d4b7a65552be2917dc468b61e9dcb7db9811f34) (2019-02-14). Moved into pkp-lib by [c79f538c51](https://github.com/pkp/pkp-lib/commit/c79f538c51e8300366732f993edcd84fa18a18ff) · `pkp/pkp-lib#9818` for `pkp/pkp-lib#9771` · 2023-10-06 · Erik Hanson (ewhanson)
- **Upstream** `pkp/pkp-lib#13656` (fix in PR, not yet in main, covering the "What is ORCID?" page at the journal and the site level, not "ORCID Authorization")
- **Tracked in** spec U04 [A15](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U04-orcid-integration.md#a15)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: the site-level "What is ORCID?" page has the fault
too (steps 7 to 9); the proposed fix covers it and was tried again. An
open PR, `pkp/pkp-lib#13656`, fixes the "What is ORCID?" page in the
handler and leaves "ORCID Authorization" (Proposed fix).

## Summary

A journal's public pages name themselves in the browser tab before the
journal's name: "About the Journal | Journal of Public Knowledge". Two
ORCID pages do not, signed in or out. On the "What is ORCID?" page and
the "ORCID Authorization" page the tab reads "| Journal of Public
Knowledge", though each page's heading shows its name. The site-level
"What is ORCID?" page, which shows only while "Enable ORCID
functionality site-wide" is ticked, has an empty tab: no page name, and
no journal name to follow it.

Every ORCID email links to "What is ORCID?". ORCID sends the
contributor back to "ORCID Authorization" after they answer an
authorization request. Both journal pages open by their address on
every install, whether or not the journal has ORCID turned on, but
nothing links to them until it does.

The fix is one attribute in each of the two page templates (the
site-level page uses the journal's), the way the other public pages
already pass their title.

## Impact

- **Lost**: no work or data. The browser tab, the window title, the
  history and a bookmark's default name carry no page name and start
  with a stray "|"; on the site-level page they carry no title at all.
  A screen reader announces that title when the page opens.
- **Who**: contributors to a journal, press or preprint server with
  ORCID turned on who follow an ORCID email's "What is ORCID?" link or
  come back from ORCID. The site-level page: only a visitor who types
  its address on an install with the site-wide switch ticked; no link
  leads there.
- **Way round**: the page's own heading.

Low: the page title misleads while the page itself is right, and no
work or data is at stake.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS). OMP and OPS are the same
  with their own names in brackets.
- `[general] sandbox = Off` in `config.inc.php` (the default). With it
  On, `OrcidHandler::verify()` and `updateScope()` return before
  rendering anything, so steps 3 and 6 give a blank page.
- The journal's own ORCID setting ("Enable ORCID functionality" under
  Settings › Users & Roles › "ORCID") stays as the dataset leaves it,
  unticked: both journal pages open by their address either way.
  Opened directly, without a link's token, "ORCID Authorization" shows
  the failure message a used or expired link shows.
- "Enable ORCID functionality site-wide" is unticked in the dataset, and
  step 7 ticks it. Unticked, the site-level "What is ORCID?" address
  fails on the server instead (a separate report,
  [U04 A28](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U04-A28-orcid-about-site-level-blank-page.md)).

Signed out:

1. Open `/index.php/publicknowledge/about` ("About" › "About the
   Journal" [OMP: "About the Press"; OPS: "About the Server"]) and read
   the browser tab.
2. Open `/index.php/publicknowledge/orcid/about` and read the heading,
   the breadcrumb trail and the browser tab.
3. Open `/index.php/publicknowledge/orcid/verify` and read the heading
   and the browser tab.

Signed in:

4. Press "Login" and sign in as `dbarnes`.
5. Open `/index.php/publicknowledge/orcid/about` again and read the
   browser tab.
6. Open `/index.php/publicknowledge/orcid/verify` again and read the
   browser tab.

Site level:

7. Sign out and sign in as `admin`. Open Administration › "Site
   Settings" › "Site Setup" › "ORCID", tick "Enable ORCID functionality
   site-wide", choose "ORCID API" "Public", type any "Client ID" and
   "Client Secret", and press "Save". Sign out. (To undo it afterwards,
   untick the box and press "Save". The API type and credentials typed
   here stay stored, but nothing reads them while the box is unticked,
   so they need not be cleared.)
8. Signed out, open `/index.php/index/en/login` and read the browser
   tab.
9. Open `/index.php/index/en/orcid/about` and read the heading and the
   browser tab.

**Expected**: the browser tab names the page before the journal, as
step 1's does: "What is ORCID? | Journal of Public Knowledge" at steps 2
and 5, "ORCID Authorization | Journal of Public Knowledge" at steps 3
and 6. At step 9 it reads "What is ORCID?", the page's name alone, as
the site's Login page reads "Login".

**Observed**: at steps 2, 3, 5 and 6 the browser tab reads the "|"
separator and the context's name alone:

```
| Journal of Public Knowledge             (OJS)
| Public Knowledge Press                  (OMP)
| Public Knowledge Preprint Server        (OPS)
```

The headings read "What is ORCID?" and "ORCID Authorization". Step 3's
page reads "Your ORCID iD could not be verified. The link is no longer
valid."

At step 9 the page shows in the site's header and footer with the
heading "What is ORCID?" and the breadcrumb trail "Home / What is
ORCID?", and the browser tab is empty: the page's `<title>` holds only
white space.

Control: at step 1 the browser tab reads "About the Journal | Journal of
Public Knowledge" ("About the Press | Public Knowledge Press", "About
the Server | Public Knowledge Preprint Server"); at step 8 it reads
"Login".

## Cause

The frontend header builds the browser tab's title from the page title
its includer passes. `lib/pkp/templates/frontend/components/header.tpl`
line 23 translates `$pageTitle` into `$pageTitleTranslated` when the
includer gives no translated title, and `headerHead.tpl` prints
`{$pageTitleTranslated|strip_tags}`, then `| {context name}` on every
page but the home page. At the site level there is no context, so the
title is the page title alone.

`lib/pkp/templates/frontend/pages/orcidAbout.tpl` and `orcidVerify.tpl`
(line 11 of each) include the header with no `pageTitle`, and
`OrcidHandler::about()`, `verify()` and `updateScope()`
(`lib/pkp/pages/orcid/OrcidHandler.php`) assign none, so
`$pageTitleTranslated` is empty. The same templates already have the
page's name: they pass `orcid.about.title` and `orcid.verify.title` to
the breadcrumb (line 14) and print them as the heading (line 16).

The other public pages set their title one of two ways: in the include,
as `userLogin.tpl` does (`pageTitle="user.login"`), or in the handler,
as `RegistrationHandler` does for `userRegisterComplete.tpl`. The ORCID
templates came from the ORCID Profile plugin, which did neither
(Introduced).

Pages the fault reaches:

- "What is ORCID?" (`orcid/about`): checked on screen.
- The site-level "What is ORCID?" (`/index.php/index/en/orcid/about`),
  which `OrcidHandler::about()` renders from the same template: checked
  on screen with "Enable ORCID functionality site-wide" ticked. The
  site-level "ORCID Authorization" address fails on the server whether
  or not the box is ticked (spec U04
  [A31](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U04-orcid-integration.md#a31)),
  so its title is never reached.
- "ORCID Authorization" from `orcid/verify`: checked on screen (the
  failure message). Its success message, with the ten-second return to
  the home page, renders the same template (checked in the code).
- "ORCID Authorization" from `orcid/updateScope`, the re-authorization
  link's landing, renders the same template (checked in the code).
- Every other frontend page in pkp-lib, OJS, OMP and OPS passes or
  assigns `pageTitle` or `pageTitleTranslated`, except
  `userConfirmActivation.tpl`, whose header include passes no title
  and whose handler assigns none; it gives an unassigned `$pageTitle`
  to its breadcrumb (a separate report,
  [U02 A2](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U02-A2-activation-pages-no-heading.md)).
  The home pages, the site index and OJS's LOCKSS and CLOCKSS pages set
  `pageTitleTranslated` themselves (checked in the code).

## Proposed fix

Pass each page's heading key as its title in the header include
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-pages-tab-no-page-name/fix.diff)):

```diff
--- a/lib/pkp/templates/frontend/pages/orcidAbout.tpl
+++ b/lib/pkp/templates/frontend/pages/orcidAbout.tpl
-{include file="frontend/components/header.tpl"}
+{include file="frontend/components/header.tpl" pageTitle="orcid.about.title"}
--- a/lib/pkp/templates/frontend/pages/orcidVerify.tpl
+++ b/lib/pkp/templates/frontend/pages/orcidVerify.tpl
-{include file="frontend/components/header.tpl"}
+{include file="frontend/components/header.tpl" pageTitle="orcid.verify.title"}
```

The keys are the ones each page already gives its breadcrumb and
heading, so the tab, the breadcrumb trail and the heading read the
same in every language that translates them. One line per template
covers every page that renders it: `about()` at the journal and the
site level, and both `verify()` and `updateScope()`. The templates are
shared by the three apps. The change touches no API, no hook and no
stored data.

The fix was tried on `main` on the three apps. At steps 2, 3, 5 and 6
the browser tab read "What is ORCID? | Journal of Public Knowledge" and
"ORCID Authorization | Journal of Public Knowledge" (the press's and the
server's names on OMP and OPS), and at step 9 "What is ORCID?". The
other public pages' titles did not change.

The open PR `pkp/pkp-lib#13656` assigns
`pageTitle = 'orcid.about.title'` in `OrcidHandler::about()`. That
fixes "What is ORCID?" at the journal and the site level. It leaves
"ORCID Authorization", the `orcidVerify.tpl` line above. The PR came
from a theme whose header is a Blade view. There the missing title
surfaces as a PHP deprecation in the theme's `headerHead.blade`:
`strip_tags(): Passing null to parameter #1 ($string) of type string is deprecated`.
Its description gives no reason for the handler over the include.

A parameter on the include reaches such a header too.
`PKP\core\blade\SmartyTemplate::_subTemplateRender()` (line 83) merges
an `{include}`'s parameters into the Blade view's data, so the header
gets `$pageTitle` either way (checked in the code; no theme shipped
with the apps has a Blade header). So the two fixes are equal for every
theme. If `pkp/pkp-lib#13656` merges first, the `orcidVerify.tpl` line
completes it, and the `orcidAbout.tpl` line is redundant but harmless,
since it names the same key.

**Alternatives**:

- Extending `pkp/pkp-lib#13656` to `verify()` and `updateScope()`,
  which both render `orcidVerify.tpl`: the same result, with two
  assignments for the one page the template line covers.
- A fallback in `headerHead.tpl` that drops the leading "|" when the
  title is empty: it hides the missing name instead of supplying it.

**What goes with it**:

- 3.5 has the same two templates and no Blade layer, and the diff
  applies there as written.
- 3.4 and 3.3 carry the journal pages in the ORCID Profile plugin
  (pkp/orcidProfile `templates/orcidAbout.tpl` and `orcidVerify.tpl`),
  where the same change takes the plugin's keys
  `plugins.generic.orcidProfile.about.title` and
  `plugins.generic.orcidProfile.verify.title`. Neither version has
  "Enable ORCID functionality site-wide" or a site-level ORCID page in
  pkp-lib (checked in the code).
- A check of the browser tab in the e2e tests of the ORCID pages (a
  **Planned** item in the spec).

This is a proposal; the team decides.

Small: one line in each of two shared templates, tried on the three
apps.

## Evidence

- The walk, a Playwright script that takes the Steps on an install
  loaded from PKP's default test dataset:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-pages-tab-no-page-name/walk.js)
  with its helpers in `lib.js` beside it, run with
  `PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> bin/app-lock.sh exclusive ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/issues/orcid-pages-tab-no-page-name/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). It records each
  page's address, HTTP status, browser tab, raw `<title>`, heading and
  breadcrumb trail, and leaves the site's ORCID settings as it found
  them. `MODE=nb` runs the neighbour check alone: signed out, the tabs
  of the journal's other public pages and of the site's index and
  Login pages. Run with the fix in and out on the `main` tips below,
  every page had the same status, tab and heading both times, with no
  server log line.
- `fix.diff` paths start at the app root (`a/lib/pkp/…`); in a pkp-lib
  clone apply it with `-p3`. It applies to the 3.5 templates as written
  (`patch --dry-run`).
- Walked 2026-12-01 on PostgreSQL, each install freshly loaded from
  pkp/datasets
  [45d4a19](https://github.com/pkp/datasets/commit/45d4a191fb4ae4b1d1614a9b3c625e94208fec12)
  (2026-11-30), on `main` and `stable-3_5_0`, OJS, OMP and OPS, with
  `sandbox = Off`, ORCID off in each journal (`orcidEnabled` 0) and the
  site-wide switch off (`site_settings` `orcidEnabled` 0) until step 7.
- Branch tips: main OJS 36e281175d, OMP 627e182738, OPS f1d90ebc59
  (lib/pkp 3e56836292); 3.5 OJS 39e61ecc49, OMP ba09404403, OPS
  36393b60f6 (lib/pkp c0a2734ef7); 3.4 OJS 5562ca3959, OMP 1234b7fed,
  OPS ae94f46ceb (lib/pkp 875733ba76); 3.3 OJS 93dbc583ca, OMP
  b94ac30df, OPS 5489f8f980 (lib/pkp 6ef2dd2cdb). The header include in
  both templates, `header.tpl`, `headerHead.tpl` and the three handler
  methods are unchanged on `main` and 3.5 since 2026-10-07.
- Step 7's note: `OrcidManager::getApiType()`, `getClientId()` and
  `getClientSecret()` read the site's values only while
  `isGloballyConfigured()`, the site's `orcidEnabled`, is on (main,
  code).
- The Blade path (main, code): `PKPTemplateManager` sets
  `SmartyTemplate` as Smarty's template class (line 185), and its
  `_subTemplateRender()` renders an included template that resolves to
  a `.blade` view with `array_merge($this->getTemplateVars(), $data)`,
  `$data` being the include's parameters. pkp-lib, OJS, OMP and OPS
  ship no Blade header, so this was not driven. 3.5 has no
  `classes/core/blade/`.
- 3.4 and 3.3 (code): lib/pkp has no ORCID pages and no site-wide ORCID
  setting (none in `schemas/site.json`); `header.tpl` and
  `headerHead.tpl` build the title the same way. OJS and OPS bundle the
  ORCID Profile plugin, at 466a8812c0 on `upstream/stable-3_4_0` and
  496ca1af31 on `upstream/stable-3_3_0`, the same commit in both apps.
  Its `templates/orcidAbout.tpl` and `orcidVerify.tpl` include the
  header without a title (line 11 at both commits), and its handler's
  `about()` and `orcidVerify()` assign none (`OrcidProfileHandler.php`
  on 3.4, `pages/OrcidHandler.inc.php` on 3.3). The keys
  `plugins.generic.orcidProfile.about.title` and `.verify.title` are in
  the plugin's English locale. There the fault needs the plugin
  enabled. OMP bundles no ORCID plugin on 3.4 or 3.3 (no `orcidProfile`
  submodule). The 3.4 plugin's `about()` falls back to
  `CONTEXT_ID_NONE` without a journal, but its page is registered only
  where the plugin is enabled. Whether an administrator can enable it
  for the site, which would serve the page at the site address, was
  not traced.
- Introduced: in pkp/orcidProfile the templates' history on the
  default branch starts at 0d4b7a6555 ("port PR to stable-3_1_2"),
  which already includes the header without a title; older history was
  not read.
- Upstream: `pkp/pkp-lib#13656` (open since 2026-10-30, against `main`,
  a review asked for on 2026-11-20) also changes `LoginHandler`; its
  ORCID part is the one line in `about()`. `pkp/pkp-lib#13283` (closed,
  a collector for ORCID fixes in 3.5) does not cover the title. Nothing
  else found in pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops, pkp/ui-library
  or pkp/orcidProfile.
- Not driven: the "ORCID Authorization" page's success message and the
  `updateScope` landing (orcid.org is unreachable from the test
  installs); a theme with a Blade header; other languages; MySQL not
  checked (the fault is in a template).
