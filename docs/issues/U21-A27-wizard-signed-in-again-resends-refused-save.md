# After signing in again in another tab, the submission wizard keeps resending a refused save behind "An unexpected error"

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code; once the form token is an hour old)
  - 3.3: none (code; no autosaving wizard)
- **Introduced** `pkp/ui-library#241` for `pkp/pkp-lib#7191` · [467034aa4](https://github.com/pkp/ui-library/commit/467034aa4171bca0c46fa9e0e4b8b8dcdaa7cee2) · 2022-10-31 · Alec Smecher (asmecher), PR author; commit by Nate Wright (NateWr)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U21 [A27](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U21-submission-wizard.md#a27)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An author has the submission wizard open in one tab. In a second tab of
the same browser they sign out and sign in again. Back in the wizard,
"Continue" still moves on a step, but the server refuses the step's
save. The wizard opens "An unexpected error has occurred. Please reload
the page and try again." and its footer reads "Reconnecting".

It then resends the same save every 4 to 32 seconds for as long as the
tab stays open. Each resend is refused and opens the dialog again. Until
the page is reloaded, nothing typed in it is saved, and both "Save for
Later" buttons stay disabled. The wizard should give the server's
reason ("You may have been logged out") and stop resending.

A reload offers the refused change in "Unsaved Changes", and "Yes" saves
it, so nothing is lost.

## Impact

- **Lost**: the reason. The dialog calls a refusal the server explained
  "unexpected", and "Reconnecting" suggests a network fault that waiting
  will cure, when only a reload will.
- **Who**: anyone making a submission who, in another tab, signs out
  and signs in again while the wizard is open. Read in the code, not walked:
  the same follows when the session ends while the wizard sits open and
  unused past the site's idle limit (`session_lifetime`, seven days by
  default; a site may set hours). The open wizard sends nothing while no
  form has changed, so it does not keep the session alive.
- **Way round**: reload, as the dialog says, and answer "Yes" in
  "Unsaved Changes".

Low: the reload the dialog asks for saves the change. It would be
medium if a reload could lose it. One unconfirmed sighting of that, a
reload made just as a resend went out, is a separate register entry
([U21 A28](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U21-submission-wizard.md#a28)).

## Steps to reproduce

Preconditions: PKP's default test dataset, OJS `main` (the same on OMP
and OPS, and on `stable-3_5_0`). Nothing else. The author is `ccorino`
on the journal and the preprint server, and `aclark` on the press.

1. Sign in as the author.
2. Open "Make a Submission"
   (`/index.php/publicknowledge/en/submission`) and type the title
   "ir1201o signed in again". On the journal choose the section
   "Articles"; on the press leave "Submission Type" at "Monograph"; the
   preprint server asks for no section. Choose "English", tick the
   requirements and privacy boxes, and press "Begin Submission".
3. On "Upload Files" press "Continue", which opens "Details". (On 3.5
   the wizard opens on "Details"; skip this step.)
4. In a second tab of the same browser, open
   `/index.php/publicknowledge/en/submissions`, open the user menu,
   choose "Logout", and sign in again as the same author on the Login
   page. Close that tab.
5. Back in the wizard's tab, without reloading, open the browser's
   network panel. Type "ir1201o abstract typed after signing in again."
   in "Abstract" and press "Continue".
6. Press "OK" in the "Error" dialog, then watch the network panel and
   the page for about 70 seconds, pressing "OK" each time the dialog
   opens again.
7. Reload the page and answer "Yes" in "Unsaved Changes".
8. Reload again and open "Details".

**Expected**: in step 5 the save is refused, since the page still
carries the form token of the session that ended. The wizard shows the
server's reason, "The form could not be submitted. You may have been
logged out. Please reload the page and try again.", and sends the save
no more. In step 7 "Yes" saves the abstract, and step 8 shows it.

**Observed**: in step 5 the wizard moves on to the next step
("Contributors"; "Upload Files" on 3.5), and the save is refused:

```
PUT …/api/v1/submissions/21/publications/22  → 403
{"error":"The form could not be submitted. You may have been logged out. Please reload the page and try again."}

Error
An unexpected error has occurred. Please reload the page and try again.
```

The footer reads "Reconnecting". The same request, with the same
`X-Csrf-Token`, goes out again about 4, 12, 28 and 60 seconds after the
first, and each answers the same 403. The footer shows "Saving" for a
moment and then "Reconnecting" again, and the dialog, closed with "OK",
opens again. Both "Save for Later" buttons stay disabled; "Back",
"Cancel" and "Continue" stay enabled. No page error is logged.

In step 7 "Unsaved Changes" opens ("We found unsaved changes from 1
minute ago. …"), and "Yes" sends the save with the new token (200).
The footer reads "Last saved 4 seconds ago" and both "Save for Later"
buttons are enabled. In step 8 "Abstract" reads "ir1201o abstract
typed after signing in again.", with no "Unsaved Changes" dialog.

## Cause

Every failed wizard save goes through the autosave mixin's `onError`
in ui-library `src/mixins/autosave.js` `_sendAutosave()`. It stores the
payload in the browser, sets `this.isDisconnected = true`, and calls the
wizard's `autosaveErrored()` in
`src/components/Container/SubmissionWizardPage.vue`. That method
returns at once for 0 and 500 (a lost connection or a server failure).
For a 403 it keeps the stored payload, sets `isDisconnected` again and
calls `this.ajaxErrorCallback({})`. Its doc comment states the intent:
"If we get a 403 authorization error, we assume that the user's login
or CSRF token has expired and ask them to reload/login again."

Two things in that branch break the intent:

- `ajaxErrorCallback({})` is passed an empty object instead of the
  response, so the dialog falls back to `common.unknownError`, "An
  unexpected error has occurred…". The wizard's two language-change
  requests pass the response (`error: this.ajaxErrorCallback`) and so
  show the server's text.
- `isDisconnected` turning true starts the mixin's reconnect loop
  (`_runReconnect()`, through the `isDisconnected` watcher). It resends
  the stored payload with `pkp.currentUser.csrfToken`, the token the
  page was loaded with. Each failure doubles the wait while it is under
  30 seconds (4, 8, 16, then 32 seconds) and schedules the next resend,
  so the loop never ends while the tab is open. Only a reload gives the
  page a new token, so every resend is refused, calls
  `autosaveErrored()` again and reopens the dialog. The loop is meant
  for an outage, which a retry can outlast; a refused token cannot be.

The refusal itself is intended. Signing out renews the session's token
(pkp-lib `Validation::logout()`, `$session->invalidate()` then
`$session->regenerateToken()`, since `pkp/pkp-lib#9596`).
`PKP\middleware\ValidateCsrfToken` checks the token on every request to
a route that carries the `has.user` middleware and sends no API token,
and answers a mismatch with 403 `form.csrfInvalid`. The submissions
API's routes carry `has.user` and `has.context`, and the check runs
before `PolicyAuthorizer` in `PKPRoutingProvider::$globalMiddleware`,
so a wizard save with an old token gets this 403 before anything else.

On `main` and 3.5 the token does not expire on its own: it lives as
long as the session. The session ends at sign-out, or after
`session_lifetime` days without a request (`PKPContainer`, in minutes
for Laravel's `lifetime`; seven days by default). A request after that
starts a new session with a new token, so the open wizard's next save
takes the same path (code; not walked).

Reach:

- The wizard is the mixin's only user (searched `lib/ui-library/src`
  and `lib/pkp/js`), and every step's form saves through it, to the
  submission or to the publication (code; the abstract on "Details"
  walked).
- Signing out in the other tab without signing in again renews the
  token the same way (code; not walked).
- The other 403 answers a wizard save could meet on `main` are not
  reached (code). `PKPSubmissionController::edit()` has none.
  `editPublication()` has three: `api.publications.403.submissionsDidNotMatch`
  (the wizard builds the address from its own submission and
  publication), `api.submissions.403.userCantEdit` (a user who may not
  edit is refused earlier by `PublicationCanBeEditedPolicy`, with 401)
  and `api.publication.403.cantEditStatus` (no wizard form sends
  `status`).
- The wizard's other requests meet the old token too, outside the
  autosave (code; not walked): "Submit", the "Review" check and
  "Cancel" put a JSON answer into `this.errors` rather than a dialog, so
  a 403 there shows nothing, and "Save for Later" opens its own dialog
  for a lost connection (`i18nDisconnected`, `i18nUnableToSave`). Not
  covered by this fix.
- 3.4 answers a refused authorization policy with 403 as well
  (`APIRouter::handleAuthorizationFailure()`). The Chapter Author's
  refused save, which on `main` leaves the wizard on "Saving"
  ([U21 A19's report](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U21-A19-wizard-refused-save-hangs-saving.md)),
  is resent in this loop on 3.4 instead (code).

## Proposed fix

Stop resending on a 403, show the server's message, and keep the save
for after the reload. Both changes are in ui-library
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/wizard-signed-in-again-resends-refused-save/fix.diff)):

```diff
--- a/lib/ui-library/src/mixins/autosave.js
+++ b/lib/ui-library/src/mixins/autosave.js
@@ data()
 			isDisconnected: false,
 
+			/**
+			 * Has the server refused an autosave in a way that sending it
+			 * again cannot change (see autosaveErrored)? Then no autosave
+			 * is resent: they are only stored, to be offered after a reload.
+			 */
+			isAutosaveRefused: false,
+
@@ _runReconnect()
-			if (!this.isDisconnected) {
+			if (!this.isDisconnected || this.isAutosaveRefused) {
 				return;
 			}
--- a/lib/ui-library/src/components/Container/SubmissionWizardPage.vue
+++ b/lib/ui-library/src/components/Container/SubmissionWizardPage.vue
@@ autosaveErrored()
-			if (xhr.status !== 403) {
-				let autosaves = this.getLocalStorage(this.autosavesKey);
-				if (autosaves.length) {
-					this.setLocalStorage(
-						this.autosavesKey,
-						autosaves.filter((payload) => payload.id !== autosave.id),
-					);
-				}
+			if (xhr.status === 403) {
+				// Usually this page's login or CSRF token is no longer
+				// accepted. A resend from this page would be refused again,
+				// so stop resending, keep the save to be offered after a
+				// reload, and show the server's message.
+				this.isAutosaveRefused = true;
+				this.ajaxErrorCallback(xhr);
+				return;
+			}
+
+			let autosaves = this.getLocalStorage(this.autosavesKey);
+			if (autosaves.length) {
+				this.setLocalStorage(
+					this.autosavesKey,
+					autosaves.filter((payload) => payload.id !== autosave.id),
+				);
 			}
```

The fix handles every 403 alike. On `main` the client cannot tell a
refused token from another 403: both bodies are
`{"error": "<translated text>"}`, with no key to test. It does not need
to. A 403 is not an outage, and the same request sent again from the
same page is refused again whatever the cause, so stopping the resends
is right for all of them. Keeping the save for the reload is what a
refused token needs, and that is the only 403 a wizard save reaches on
`main` (Cause). For any other 403, the cost is one more refusal, with
the server's message, after the reload's "Yes", instead of a resend
every 32 seconds.

The mixin still sets `isDisconnected` before calling the wizard, and
the wizard sets `isAutosaveRefused` in the same tick, so when the
watcher runs `_runReconnect()` it returns without scheduling a resend.
`isDisconnected` stays true, so `_runAutosaveJobs()` keeps storing later
changes in the browser instead of sending them (the reload offers them
too), and "Save for Later" and "Submit" stay disabled, as they should on
a page that can no longer save. The 0, 500 and 400 paths are unchanged.

The flag is the mixin's and the decision the wizard's, following the
mixin's split. The mixin runs the resend loop, so the switch that stops
it belongs there. Which answers are worth resending is left to the
component: the mixin's documentation names `autosaveErrored()` as the
place to "handle authentication errors, for example if a user has been
logged out" (`src/mixins/autosave.mdx`), and the status rules (what to do
for 0, 500, 403 and every other status) already live in the wizard.

Tried on `main` on OJS, OMP and OPS (2026-12-01). With the fix in, the
refused "Continue" opens "Error" with "The form could not be
submitted. You may have been logged out. Please reload the page and
try again."; no second request goes out in the 70 seconds watched, and
the dialog stays closed after "OK". The reload's "Yes" saves the
abstract (200). A lost connection is still retried and recovers, with
the fix in and out: "Continue" offline shows "Reconnecting", the retry
4 seconds after the browser is back online answers 200, and the footer
reads "Last saved 4 seconds ago" with both "Save for Later" buttons
enabled.

**Alternatives**:

- Only pass `xhr` to `ajaxErrorCallback()`: the dialog gives the right
  reason, but the resends go on and reopen it each time.
- Treat only a refused token this way, told from other 403s: give
  `ValidateCsrfToken`'s answer a key the client can test, as 3.4's
  `ApiCsrfMiddleware` did (`"error": "form.csrfInvalid"` with the text
  in `errorMessage`), or send a cheap request to check the session
  first. Either adds a REST change or a request for a distinction the
  fix does not act on.
- Move the 403 rule into the mixin: it would then judge statuses, which
  it leaves to its users today.
- Refresh the token and retry: no endpoint hands a page a new token, and
  adding one changes what the token protects. `pkp/pkp-lib#12606`
  weighed a token shared between tabs through a cookie and did not take
  it up (closed, not planned).
- Stop the autosave timer and set `isDisconnected` back to false: no
  resend, but the footer returns to "Last saved …" for a change that was
  not saved, and "Save for Later" and "Submit" are enabled only to be
  refused.

**What goes with it**:

- The footer still reads "Reconnecting" with its spinner, now with no
  resend behind it. A line of its own ("Reload the page to continue
  saving", say) needs a branch in pkp-lib
  `templates/submission/wizard.tpl` and a locale key; left out here.
- "Submit", the "Review" check and "Cancel" with an old token show
  nothing (Cause). Passing the response to `ajaxErrorCallback()` there
  when it has an `error` key would show the server's reason; left out
  here.
- [U21 A19's fix](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U21-A19-wizard-refused-save-hangs-saving.md)
  rewrites the same method. On `main` they combine: this diff decides
  the 403, A19's decides the 400 and 401 answers. On 3.4, where a
  refused policy answers 403, the Chapter Author's refusal takes this
  branch: one dialog with the server's reason, no resend, and the
  reload's "Yes" refused once more.
- No stored data to repair, no REST API or plugin hook change.
- Backport: `autosaveErrored()` and `_runReconnect()` are the same on
  `stable-3_5_0` (the diff applies with an offset) and on
  `stable-3_4_0` (a trailing comma differs). On 3.4 the 403's body
  carries the text as `errorMessage`, which `ajaxErrorCallback()` reads
  first.
- Guard: a vitest in ui-library: an autosave answered 403 opens the
  dialog with the response's text, keeps the payload in storage, and
  sends no second request after the reconnect interval. It needs stubs
  for the global `$` and `pkp.currentUser`, and must reset the mixin's
  module-level `isAutosaveRequestPending` and `connectionTimerInterval`
  between cases.

Small: one early return in the wizard and one guard in the mixin, both
in ui-library, plus a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/wizard-signed-in-again-resends-refused-save/walk.js),
  with its helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/wizard-signed-in-again-resends-refused-save/lib.js),
  run with
  `node bin/probe.js all shared/playwright/checks/issues/wizard-signed-in-again-resends-refused-save/walk.js`
  (`MODE=neighbour` in front for the lost-connection check).
- Walked 2026-12-01 on PostgreSQL, PHP 8.3, each install loaded from
  pkp/datasets 45d4a191 (2026-11-30):
  - main: OJS 36e281175d, OMP 627e18273, OPS f1d90ebc59 (lib/pkp
    3e56836292, lib/ui-library 9d1430bf). The buttons' states in
    Observed were read on 3.5 and on `main` with the fix in, where they
    are bound to the same `isDisconnected` flag
    (`lib/pkp/templates/submission/wizard.tpl`).
  - stable-3_5_0: OJS 39e61ecc49, OMP ba0940440, OPS 36393b60f6
    (lib/pkp c0a2734ef7, lib/ui-library 2174c7e2). The same result.
- `main` and 3.5, session lifetime (code): `PKPContainer` sets Laravel's
  session `lifetime` from `session_lifetime` (days, in
  `config.TEMPLATE.inc.php` "Number of days a session remains valid
  while idle", default 7) on both tips; `ValidateCsrfToken` compares
  against `$pkpSession->token()`, which has no expiry of its own.
- 3.4, by code: ui-library `stable-3_4_0` ee684b34 has the same
  `autosaveErrored()` and `_runReconnect()`, and the mixin sends
  `pkp.currentUser.csrfToken` the same way. pkp-lib `stable-3_4_0`
  875733ba76 (OJS 5562ca3959): `Validation::logout()` only unsets the
  user, and `Validation::registerUserSession()` calls
  `getCSRFToken()`, which keeps a token younger than an hour, so
  signing in again does not renew it. `Session::getCSRFToken()`
  replaces a token an hour after it was made, and
  `ApiCsrfMiddleware::_isCSRFValid()` compares against
  `getCSRFToken()`, so a wizard page whose token turns an hour old is
  refused with 403 from then on and takes the same loop.
- 3.3, by code: ui-library `stable-3_3_0` 96959f9e has no
  `src/mixins/autosave.js`; OJS `stable-3_3_0` 93dbc583ca uses the older
  form-by-form wizard, with no autosave.
- Introduced: `git blame` on `autosaveErrored()` and `_runReconnect()`
  stops at 467034aa4, which wrote both (later commits only reformatted:
  7f13651e9, c7cb4e12b); `pkp/ui-library#241` was merged 2022-12-14.
  The token's renewal at sign-out, which the Steps rely on, came with
  pkp-lib 5b34729cfd (`pkp/pkp-lib#9596` for `pkp/pkp-lib#9566`,
  2024-04-17).
- Upstream: searched pkp/pkp-lib, pkp/ui-library, pkp/ojs, pkp/omp and
  pkp/ops for the wizard with "logged out", "Reconnecting", autosave
  with 403 and the CSRF token, and for `autosaveErrored`,
  `_runReconnect`, `isDisconnected`. `pkp/pkp-lib#12606` (closed, not
  planned) is about Laravel 12 renewing the token at every sign-in,
  which would widen the trigger; it names the old token's refusal in
  other tabs, not the wizard's resends.
- Not walked: signing out without signing in again, signing in as
  another account or "Login As" in the other tab, a session ended by
  the idle limit, and "Submit", "Cancel" or "Save for Later" with an
  old token.
