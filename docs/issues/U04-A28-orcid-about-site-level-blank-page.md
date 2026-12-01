# A visitor typing the site-level "What is ORCID?" address gets a blank page

- **Severity** low
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the ORCID Profile plugin's page handles a missing journal)
  - 3.3: none (code; the ORCID Profile plugin's page handles a missing journal)
- **Introduced** `pkp/pkp-lib#9818` for `pkp/pkp-lib#9771` · [c79f538c51](https://github.com/pkp/pkp-lib/commit/c79f538c51e8300366732f993edcd84fa18a18ff) · 2024-06-21 · Erik Hanson (ewhanson)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U04 [A28](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U04-orcid-integration.md#a28)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A visitor who opens the site-level "What is ORCID?" address,
`/index.php/index/en/orcid/about` (`index` in place of a journal's
path), gets a blank page with no header, footer or message, because the
app fails on the server.

Only someone who types or edits the address meets it, and the journal's
own address shows the page.

It happens only while "Enable ORCID functionality site-wide" is
unticked in Administration, which is how an install starts; with it
ticked, the site-level page shows.

## Impact

- **Lost:** nothing stored; the visitor gets an empty page instead of
  the explanation of ORCID.
- **Who:** anyone, signed in or out, who opens the site-level address
  by hand (an edited link, a guess at a site-wide page). No link, email
  or menu leads there.
- **Way round:** the journal's own address shows the page. An install
  that ticks "Enable ORCID functionality site-wide" does not meet it.

Low: it would be medium if a link or an email sent visitors to the
site-level page.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS). OMP and OPS are the
  same.
- Nothing else. The dataset leaves "Enable ORCID functionality
  site-wide" unticked, which step 1 shows.

1. Sign in as `admin`, open Administration › "Site Settings" › "Site
   Setup", open the "ORCID" tab and read "Enable ORCID functionality
   site-wide": unticked. Sign out.
2. Signed out, open the journal's "What is ORCID?" page,
   `/index.php/publicknowledge/en/orcid/about`.
3. In the address, replace `publicknowledge` with `index`:
   `/index.php/index/en/orcid/about`.
4. Sign in as `admin` and open `/index.php/index/en/orcid/about` again.

**Expected**: at steps 3 and 4, the "What is ORCID?" page in the site's
header and footer, with the heading "What is ORCID?" and the sections
"How and why we collect ORCID iDs?" and "Where are ORCID iDs
displayed?", as the journal's address shows it.

**Observed**: at steps 3 and 4 the server answers HTTP 500 and the
browser shows a blank page with an empty tab title: no header, no
footer, no message. The server log (PHP 8.3):

```
PHP Fatal error:  Uncaught Error: Call to a member function getData() on null in lib/pkp/classes/orcid/OrcidManager.php:391
Stack trace:
#0 lib/pkp/classes/orcid/OrcidManager.php(233): PKP\orcid\OrcidManager::getApiType()
#1 lib/pkp/pages/orcid/OrcidHandler.php(134): PKP\orcid\OrcidManager::isMemberApiEnabled()
#2 [internal function]: PKP\pages\orcid\OrcidHandler->about()
```

Control: at step 2 the journal's page answers 200 with the heading
"What is ORCID?", both sections and the trail "Home / What is ORCID?".
With "Enable ORCID functionality site-wide" ticked and saved at step 1
("ORCID API" "Public", any Client ID and Client Secret), step 3 answers
200 with the same page.

## Cause

`OrcidHandler::about()` (`lib/pkp/pages/orcid/OrcidHandler.php` line
134) passes the request's context to
`OrcidManager::isMemberApiEnabled($context)` to decide which "How and
why we collect ORCID iDs?" text to show. At the site level the request
has no context, so it passes `null`.

`isMemberApiEnabled()` reads the API type through the private
`OrcidManager::getApiType()` (`lib/pkp/classes/orcid/OrcidManager.php`
lines 383–395). When the site setting `orcidEnabled` is off and no
context is passed, `getApiType()` takes `$request->getContext()`
instead. At the site level that is `null` too, and line 391 calls
`$context->getData(self::API_TYPE)` on it.

The other getters of the class that read a context setting take
`?Context $context = null`. Two of them, `isEnabled()` and
`getLogLevel()`, read the fallback with `$context?->getData(...)`, so a
missing context gives the default; `getApiType()` does not.

The unguarded read came into pkp-lib with the move of ORCID from the
ORCID Profile plugin into the core application (`pkp/pkp-lib#9771`),
in four methods: `getOrcidUrl()`, `getApiPath()`, `isSandbox()` and
`isMemberApiEnabled()`. `pkp/pkp-lib#10318` later merged the four
copies, unchanged, into `getApiType()`. The plugin's own "What is
ORCID?" handler read the settings of `CONTEXT_ID_NONE` when there was
no journal; the move dropped that case.

Reach:

- With "Enable ORCID functionality site-wide" ticked, `getApiType()`
  reads the site's setting and never reaches line 391: checked on
  screen.
- The other callers of `getApiType()` (through `getOrcidUrl()`,
  `getApiPath()`, `isSandbox()`, `getOauthPath()`) all have a context
  (checked in the code): the registration and profile forms call them
  only when `$request->getContext()` is set; the ORCID actions and jobs
  pass the submission's context; `AcceptInvitationStep::verifyOrcidStep()`
  calls `getOrcidUrl()` with no argument, safe because `getSteps()` is
  given a non-null `Context`; and the citation lookup
  (`classes/citation/externalServices/orcid/Inbound.php`) goes through
  `hasReadCredentials()`, which requires `$context !== null`.
- The same unguarded fallback sits in `getCity()`, `getCountry()`,
  `shouldSendMailToAuthors()`, `getClientId()` and `getClientSecret()`.
  Their callers all have a context (checked in the code); the fix
  leaves them alone (see below).
- The site-level "ORCID Authorization" address
  (`/index.php/index/en/orcid/verify`) also answers 500, for another
  reason: `OrcidHandler::verify()` line 90 (and `updateScope()` line
  161) calls `$request->getContext()->getName(...)` directly. Checked on
  screen. Those pages need a journal to do anything, so they want a
  fix of their own (a 404 without one), not this one.

## Proposed fix

Read the fallback context null-safely in `OrcidManager::getApiType()`,
as `isEnabled()` and `getLogLevel()` already do
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-about-site-level-blank-page/fix.diff)):

```diff
--- a/lib/pkp/classes/orcid/OrcidManager.php
+++ b/lib/pkp/classes/orcid/OrcidManager.php
@@ -388,7 +388,8 @@
             if ($context === null) {
                 $context = Application::get()->getRequest()->getContext();
             }
-            $apiType = $context->getData(self::API_TYPE);
+            // A site-level request has no context, hence no API type
+            $apiType = $context?->getData(self::API_TYPE);
         }
 
         return $apiType ?? '';
```

With no context and no site-wide settings the API type is empty, so
`isMemberApiEnabled()` answers false and the page shows the public-API
text, as on a journal that never configured ORCID. The change sits in
the one method every API-type reader goes through, so it covers all of
them. It changes no API response, no hook and no stored data, and the
site-wide path is untouched.

The fix was tried on `main` on the three apps: at steps 3 and 4 the
page answered 200 with the heading "What is ORCID?", both sections, the
trail "Home / What is ORCID?" and the site's header and footer. The
journal's own page, signed out and as `admin`, read the same with the
fix in and out.

**Alternatives**:

- A guard in `OrcidHandler::about()` (`$context && isMemberApiEnabled($context)`):
  it fixes this page alone, and would hide the member-API text ("…
  publication metadata will automatically be pushed to your ORCID
  record") on the site-level page of an install that chooses a member
  API site-wide.
- The same `?->` in `getCity()`, `getCountry()`,
  `shouldSendMailToAuthors()`, `getClientId()` and `getClientSecret()`:
  left out on purpose. They read a journal's own address, mail setting
  and credentials, which mean nothing without a journal, and no caller
  reaches them without one. A null-safe read there would turn a future
  caller's missing context into an empty Client ID sent to ORCID
  instead of an error (and `getCountry()` would need a `?? ''` as well).
- Refusing the site-level address with a 404: it removes a page that
  works today with the site-wide switch on.

**What goes with it**:

- 3.5 has the same code; the diff applies there at an offset of one
  line.
- The browser tab of the fixed page is empty, because the page sets no
  title (a separate report,
  [U04 A15](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U04-A15-orcid-pages-tab-no-page-name.md)).
- A unit test of `OrcidManager::isMemberApiEnabled()` with no context
  and the site setting `orcidEnabled` off. `getApiType()` reads the
  site and the context from `Application::get()->getRequest()`, so the
  test needs a mocked request, with a site-level path and no context;
  `PKPTestCase::mockRequest()` is the existing helper for one. It would be the first
  test of `OrcidManager` in `lib/pkp/tests`. An e2e check of the
  site-level address is the alternative (a **Planned** item in the
  spec).

Small: one operator in one shared method, following the pattern of its
siblings, and a unit test.

## Evidence

- The walk, a Playwright script that takes the Steps on an install
  loaded from PKP's default test dataset:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-about-site-level-blank-page/walk.js),
  run with
  `PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/orcid-about-site-level-blank-page/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `MODE=nb` runs the
  neighbour check (the journal's own page, the site-level
  `orcid/verify`) with the fix in and out; `MODE=sitewide` is the
  control with the site-wide box ticked (placeholder credentials,
  `main` only; it changes the site's settings).
- `fix.diff` paths start at the app root (`a/lib/pkp/…`); in a pkp-lib
  clone apply it with `-p3`.
- Walked 2026-12-01 on PHP 8.3 and PostgreSQL, each install freshly
  loaded from pkp/datasets 45d4a191 (2026-11-30), on `main` and
  `stable-3_5_0`, OJS, OMP and OPS, `sandbox = Off`, the site setting
  `orcidEnabled` 0 in all six. 3.5 showed the same 500 at
  `OrcidManager.php:392`, and its `OrcidHandler::about()` and
  `getApiType()` read as on `main`.
- Branch tips: main OJS 36e281175d, OMP 627e18273, OPS f1d90ebc59
  (lib/pkp 3e56836292); 3.5 OJS 39e61ecc49, OMP ba0940440, OPS
  36393b60f6 (lib/pkp c0a2734ef7); 3.4 OJS 5562ca3959, OMP 1234b7fed,
  OPS ae94f46ceb (lib/pkp 875733ba76); 3.3 OJS 93dbc583ca, OMP
  b94ac30df, OPS 5489f8f980 (lib/pkp 6ef2dd2cdb).
- 3.4 and 3.3 (code): lib/pkp has no `pages/orcid` and no
  `OrcidManager`. OJS and OPS bundle the ORCID Profile plugin
  (pkp/orcidProfile 466a8812c0 on 3.4, 496ca1af31 on 3.3, read on
  raw.githubusercontent.com), whose "What is ORCID?" page is
  `orcidapi/about`. The plugin installs that page only where it is
  enabled, so at the site level the address normally answers "page not
  found"; and its `about()` reads the `CONTEXT_ID_NONE` settings when
  there is no journal (`OrcidProfileHandler.php` on 3.4,
  `pages/OrcidHandler.inc.php` on 3.3), so it would not fail either
  way. OMP bundles no ORCID plugin on 3.4 or 3.3.
- Introduced: `git blame` on `OrcidManager.php` line 391 names
  23ad1b567d (`pkp/pkp-lib#10318`, Taslan Graham, 2024-08-20), which
  merged the four copies into `getApiType()`; at its parent the lines
  (108, 126, 150, 237) blame to c79f538c51, authored 2023-10-06 and
  committed to `main` with `pkp/pkp-lib#9818` on 2024-06-21 (the date
  in the header). ce63868f88 (`pkp/pkp-lib#12058`) added the `?? ''`
  on the return.
- Upstream: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library
  searched by the symptom's words and by `getApiType`,
  `isMemberApiEnabled` and `OrcidHandler about`.
  `pkp/pkp-lib#10856` and `#12058` (closed) fixed a null API type
  returned for a context without ORCID settings, not a missing context;
  `pkp/pkp-lib#13656` (open PR) adds the page's title, not this.
- Unverified: the unit test was not written or run.
