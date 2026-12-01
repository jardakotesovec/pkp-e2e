# Anyone typing the site-level "ORCID Authorization" address gets a blank page

- **Severity** low
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the ORCID Profile plugin's verify page handles a missing journal)
  - 3.3: none (code; as 3.4)
- **Introduced** `pkp/pkp-lib#10346` for `pkp/pkp-lib#10319` · [48d38e0a9a](https://github.com/pkp/pkp-lib/commit/48d38e0a9a288a1b604a763b2d85bf901fd06ebb) · 2024-09-23 · Taslan Graham (taslangraham)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U04 [A31](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U04-orcid-integration.md#a31)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An author whom a journal emails to connect or verify their ORCID iD
signs in at ORCID and is sent back to the journal's "ORCID
Authorization" page (`/index.php/publicknowledge/en/orcid/verify`),
which says whether the iD was verified. The site-level form of that
address, `/index.php/index/en/orcid/verify` (`index` in place of the
journal's path), shows a blank page with no header, footer or message,
because the app fails on the server: the page reads the journal's name,
and at the site level there is no journal.

The same happens with a verification link's parameters added, whether
or not "Enable ORCID functionality site-wide" is ticked in
Administration, and at the site-level form of the scope-update address
(`orcid/updateScope`), where ORCID sends an author back after the
journal asks for wider access to their record.

No link leads to the site-level addresses; only someone who types or
edits one meets the fault.

## Impact

- **Lost:** nothing stored; the person gets an empty page instead of
  the journal page's message that the link is no longer valid.
- **Who:** anyone, signed in or out, who opens a site-level address by
  hand.
- **Way round:** the journal's own address shows the page.

Low: it would be medium if a link or an email sent people to the
site-level address.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS). OMP and OPS are the
  same. The dataset leaves "Enable ORCID functionality site-wide"
  unticked, which step 1 shows.
- In your install's `config.inc.php`, `[general] sandbox = Off` (the
  default). With sandbox On, both addresses return an empty page with
  HTTP 200 and the log line "Application is set to sandbox mode and will
  not interact with the ORCID service": blank as well, but not this
  fault.

Without the site-wide switch:

1. Sign in as `admin`, open Administration › "Site Settings" › "Site
   Setup", open the "ORCID" tab and read "Enable ORCID functionality
   site-wide": unticked. Sign out.
2. Signed out, open the journal's "ORCID Authorization" address,
   `/index.php/publicknowledge/en/orcid/verify`.
3. In the address, replace `publicknowledge` with `index`:
   `/index.php/index/en/orcid/verify`.
4. Open the same address with a stale verification link's parameters:
   `/index.php/index/en/orcid/verify?token=0123456789abcdef0123456789abcdef&state=1&author_id=1`.
5. Open the site-level address of the scope-update link,
   `/index.php/index/en/orcid/updateScope`.
6. Sign in as `admin` and open `/index.php/index/en/orcid/verify`.

With the site-wide switch:

7. Still as `admin`, in Administration › "Site Settings" › "Site
   Setup" › "ORCID", tick "Enable ORCID functionality site-wide",
   choose "ORCID API" "Public", type any Client ID
   (`APP-IR1201Q0000000`) and Client Secret, and press "Save".
8. Open `/index.php/index/en/orcid/verify`.
9. Sign out and open it again.

**Expected**: at steps 3 to 6, 8 and 9, the site's "404 Not Found"
answer (HTTP 404), as for the site-level `/index.php/index/en/orcid`:
the site has no journal, so it has no ORCID authorization to show.

**Observed**: at steps 3 to 6, 8 and 9 the server answers HTTP 500 and
the browser shows a blank page with an empty tab title: no header, no
footer, no message. The server log (PHP 8.3), at steps 3, 4, 6, 8 and
9:

```
PHP Fatal error:  Uncaught Error: Call to a member function getName() on null in lib/pkp/pages/orcid/OrcidHandler.php:90
```

and at step 5 the same error at `OrcidHandler.php:162`.

Control: at step 2 the journal's address answers 200 with the heading
"ORCID Authorization" and "Your ORCID iD could not be verified. The link
is no longer valid. Please contact the journal manager with your name,
ORCID iD, and details of your submission." inside the journal's header
and footer.

## Cause

`OrcidHandler::verify()` (`lib/pkp/pages/orcid/OrcidHandler.php` line
90) assigns the template variable `contextName` from
`$request->getContext()->getName($request->getContext()->getPrimaryLocale())`.
At the site level the request has no context, so `getContext()` returns
`null` and the call fails before anything is shown.
`OrcidHandler::updateScope()` line 162 has the same line.

The handler's policy (`PKPSiteAccessPolicy` with
`SITE_ACCESS_ALL_ROLES`) admits the site level, and nothing in either
method checks for a context first. Only the `[general] sandbox` check
returns earlier.

The line came with the ORCID brand guidelines change
(`pkp/pkp-lib#10319`), which added the journal's name to the success
message (`orcid.verify.success.redirect`, "You will now be automatically
directed back to {$contextName}."). `pkp/pkp-lib#10819` copied the
block into the new `updateScope()`.

Neither method can serve a site-level request even with that line
made null-safe. `VerifyIdentityWithOrcid` stores `$request->getContext()`
in a non-nullable `Context` property, so a site-level request whose
token matched an author would fail there. And the links that lead to
these pages (from the verification request email and the scope-update
email) are built with the submission's journal.

Reach:

- The site-level "What is ORCID?" page (`about`) fails for another
  reason, in `OrcidManager::getApiType()`, and is reported on its own
  ([A28](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U04-orcid-integration.md#a28)).
- The handler's fourth operation, `authorizeOrcid`, was not checked at
  the site level, and the fix leaves it alone.
- Other page handlers in `lib/pkp/pages` read `$request->getContext()->`
  without a check. In the stats and management handlers those reads sit
  behind `ContextAccessPolicy`, so the site level never reaches them.
  The dashboard, reviewer and submission handlers were not checked.

## Proposed fix

In `OrcidHandler::verify()` and `updateScope()`, answer "not found" when
the request has no context, and read the name from that checked context
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-verify-site-level-blank-page/fix.diff)):

```php
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

    public function verify(array $args, Request $request): void
    {
        // An ORCID authorization belongs to a context's author; the site level has none
        $context = $request->getContext();
        if (!$context) {
            throw new NotFoundHttpException();
        }
        // … the sandbox check, unchanged …
        $templateMgr->assign([
            // …
            'contextName' => $context->getName($context->getPrimaryLocale()),
        ]);
```

and the same two changes in `updateScope()`. A 404 is what the page
handlers already answer for an address with nothing behind it
(`PKPHandler::index()`, `ArticleHandler`, `IssueHandler`). The
journal's address keeps its page, its messages and the journal's name
in the success message.

The fix was tried on `main` on the three apps: at steps 3 to 6, 8 and 9
the site answered 404 "404 Not Found", with nothing in the server log.
The journal's own `verify` (bare and with a stale link's parameters)
and `updateScope`, signed out and as `admin`, read the same with the
fix in and out, and the site-level "What is ORCID?" page still answered
500, as without the fix.

**Alternatives**:

- `ContextRequiredPolicy` in `authorize()` for the two operations, as
  `AboutContextHandler` and `InformationHandler` do. On a page, its
  refusal (`PKPPageRouter::handleAuthorizationFailure()`) sends a
  signed-out visitor to the sign-in page first, then to the
  authorization page with "You cannot call this operation without a
  context (press, journal, conference, etc).". That is a detour for
  someone who followed an edited link, but a fair choice if the team
  wants one mechanism for every journal-only page.
- `$request->getContext()?->getName(…)`, or the site's name in its
  place: the site-level page would show "The link is no longer valid"
  and "contact the journal manager", and a matching token would still
  fail in `VerifyIdentityWithOrcid`.

**What goes with it**:

- The diff applies to 3.5 unchanged.
- A regression test: an e2e check that the site-level `orcid/verify`
  and `orcid/updateScope` answer 404 (a **Planned** item in the spec).
  A unit test would need a dispatched page request, which
  `lib/pkp/tests` has no helper for.

Small: one check in each of two methods of one handler, and an e2e
test.

## Evidence

- The walk, a Playwright script that takes the Steps on an install
  loaded from PKP's default test dataset:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/orcid-verify-site-level-blank-page/walk.js),
  run with
  `PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/orcid-verify-site-level-blank-page/walk.js`.
- `fix.diff` paths start at the app root (`a/lib/pkp/…`); in a pkp-lib
  clone apply it with `-p3`.
- Walked 2026-12-01 on PHP 8.3 and PostgreSQL, each install freshly
  loaded from pkp/datasets 45d4a191 (2026-11-30), on `main` and
  `stable-3_5_0`, OJS, OMP and OPS, `sandbox = Off`. 3.5 showed the
  same 500s at the same lines; its `OrcidHandler.php` is identical to
  `main`'s.
- Branch tips: main OJS 36e281175d, OMP 627e18273, OPS f1d90ebc59
  (lib/pkp 3e56836292); 3.5 OJS 39e61ecc49, OMP ba0940440, OPS
  36393b60f6 (lib/pkp c0a2734ef7); 3.4 OJS 5562ca3959, OMP 1234b7fed,
  OPS ae94f46ceb (lib/pkp 875733ba76); 3.3 OJS 93dbc583ca, OMP
  b94ac30df, OPS 5489f8f980 (lib/pkp 6ef2dd2cdb).
- 3.4 and 3.3 (code): lib/pkp has no `pages/orcid`. OJS and OPS bundle
  the ORCID Profile plugin (pkp/orcidProfile 466a8812c0 on 3.4,
  496ca1af31 on 3.3, read on raw.githubusercontent.com), whose verify
  page is `orcidapi/orcidVerify`; its handler reads the
  `CONTEXT_ID_NONE` settings when there is no journal
  (`OrcidProfileHandler.php` lines 215–216 on 3.4,
  `pages/OrcidHandler.inc.php` lines 195–196 on 3.3), and the plugin
  installs the page only where it is enabled. OMP bundles no ORCID
  plugin on 3.4 or 3.3.
- Introduced: `git blame` on `OrcidHandler.php` line 90 names
  48d38e0a9a (Taslan Graham, authored 2024-08-28, merged with
  `pkp/pkp-lib#10346` on 2024-09-23); line 162 names 5fafc6ffbb
  (`pkp/pkp-lib#10872` for `pkp/pkp-lib#10819`, Erik Hanson,
  2025-01-23). Before 48d38e0a9a the site-level address did not work
  either: `verify()` passed a missing author to `VerifyAuthorWithOrcid`,
  whose constructor takes a non-nullable `Author` (read at
  48d38e0a9a^).
- Upstream: searched pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library by the symptom's words and by `OrcidHandler`,
  `contextName` and `updateScope`.
- Unverified: the sandbox-On answer (read in the code, not walked).
