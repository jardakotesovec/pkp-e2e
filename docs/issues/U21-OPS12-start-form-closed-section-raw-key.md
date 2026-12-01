# An author whose section closes while the start form is open reads a raw code on a preprint server

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OPS
  - 3.5: OPS
  - 3.4: OPS (code)
  - 3.3: none (code; the old start form does not refuse a closed section)
- **Introduced** with the new submission wizard, `pkp/pkp-lib#7191`, in two commits by Nate Wright (NateWr): lib/pkp [e79fc21e20](https://github.com/pkp/pkp-lib/commit/e79fc21e20f7c47c194d87e25b23897bbc036e77) (2022-10-18, PR `pkp/pkp-lib#8495`) added the refusals; OPS [8fd2c6d834](https://github.com/pkp/ops/commit/8fd2c6d8341aef30ca36115520f399af1e45494e) (2022-10-19, PR `pkp/ops#411`) left out their texts. Alec Smecher (asmecher) opened both PRs.
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U21 [OPS12](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U21-submission-wizard.md#ops12)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

On a preprint server, when a manager closes the section an author has
chosen while the author's start form is open, "Begin Submission" is
refused with "##api.submission.400.inactiveSection##" under "Section"
and in the form's foot ("Go to Section:
##api.submission.400.inactiveSection##"). A journal reads "This section
is no longer receiving submissions." in both places. A press's start
form offers no series to choose, so a press is not affected.

When the manager restricts the chosen section to Managers and Moderators
instead, the refusal reads "##submission.sectionRestrictedToEditors##"
in the same places.

No draft is made, and after a reload the form no longer offers the
section, so the author can choose another; only the reason is missing.

## Impact

- **Lost**: the reason for the refusal, nothing else.
- **Who**: an author whose chosen section a manager closes or restricts
  in the minutes the start form is open. A server with one section can
  only restrict it, since its last active section cannot be deactivated;
  the form sends that section without showing a choice, so the raw key
  shows only at the foot, as "Go to sectionId:
  ##submission.sectionRestrictedToEditors##".
- **Way round**: reload and choose another section. On a server with
  one section there is none: the reload shows the "Not Allowed" page
  (its explanation, too, a raw key on a preprint server, reported
  apart), and the author can only ask the server's contact, which is
  what the restriction means.

Low: a missing text on a refusal that is otherwise right.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, the preprint server
  `publicknowledge`, whose one section is "Preprints".
- A second active section, which the dataset lacks (a preprint server
  refuses to deactivate its last active section): as `dbarnes`,
  Settings › Server › "Sections", "Create Section", "Section title"
  "ir1201s Posters", "Abbreviation" "IRPOS", "Section URL Path"
  "ir1201s-posters", "Save".

Two browser sessions, the author's and the manager's:

1. Author: sign in as `ccorino` and open "New Submission"
   (`/index.php/publicknowledge/en/submission`).
2. Type "ir1201s Closed meanwhile" in "Title", choose "Preprints" under
   "Section" and tick the confirmation boxes the form offers.
3. Manager, in a second browser: sign in as `dbarnes`, open Settings ›
   Server › "Sections", tick "Inactive" on the "Preprints" row and press
   "OK" in "Confirm" ("Are you sure you wish to deactivate this
   section?").
4. Author: press "Begin Submission".
5. Author: reload the page.

**Expected**: under "Section", "This section is no longer receiving
submissions."; at the form's foot "Please correct one error." with "Go
to Section: This section is no longer receiving submissions."; after
the reload "Preprints" is no longer offered.

**Observed**: under "Section" and at the form's foot:

```
##api.submission.400.inactiveSection##
Please correct one error. Go to Section: ##api.submission.400.inactiveSection##
```

with the notice "The form was not saved because 1 error(s) were
encountered. Please correct these errors and try again." "Begin
Submission" sent `POST /index.php/publicknowledge/api/v1/submissions`,
answered:

```
400 {"sectionId":["##api.submission.400.inactiveSection##"]}
```

After the reload, the form offered no "Section" choice (one section
left open).

With step 3 replaced by "Preprints" › "Edit", "Items can only be
submitted by Managers and Moderators." ticked, "Save", step 4 reads
"##submission.sectionRestrictedToEditors##" in the same two places
(`400 {"sectionId":["##submission.sectionRestrictedToEditors##"]}`).

Control: the same steps on a journal (OJS, closing "Articles" while
"Reviews" stays open) read "This section is no longer receiving
submissions.", and with "Articles" restricted, "Only editorial staff
are allowed to submit to this section."

## Cause

The start form's "Begin Submission" goes to lib/pkp's
`PKPSubmissionController::add()`
([`api/v1/submissions/PKPSubmissionController.php` lines 667–683](https://github.com/pkp/pkp-lib/blob/3e568362925f331bb66681f00c333696b3e08883/api/v1/submissions/PKPSubmissionController.php#L667-L683)).
It refuses the chosen section with one of three texts: a section that
no longer exists with `api.submission.400.sectionDoesNotExist`, an
inactive one with `api.submission.400.inactiveSection`, and one
restricted to editors, for a user who is not one, with
`submission.sectionRestrictedToEditors`.

Only the first is defined in lib/pkp (`locale/en/api.po`). The other
two are defined by each app: OJS and OMP in their own
`locale/en/api.po` ("This section is no longer receiving submissions.")
and `locale/en/submission.po` ("Only editorial staff are allowed to
submit to this section." / "… this series."). OPS defines neither, in
English or any other language. `Locale::translate()` returns a missing
key as `##key##`, and the start form shows the 400's text as it comes.

Both checks came with the new submission wizard: lib/pkp's
e79fc21e20 added them, OJS's 6358d611e3 and OMP's a46e881a3 added the
two texts, and OPS's 8fd2c6d834, the same change for OPS, did not.
[f2f5582288](https://github.com/pkp/pkp-lib/commit/f2f55822885a2143ed78154946e48f42afd3eab9)
(2024, `pkp/pkp-lib#9471`) later added the missing-section check, with
its text in lib/pkp's `locale/en/api.po`, and nested the other two
checks under it unchanged.

Reach:

- The inactive and the restricted refusal on the OPS start form, walked
  on `main` and 3.5. The REST API's `POST /api/v1/submissions` answers
  the same raw keys to any client.
- A section deleted while the form is open is refused with lib/pkp's
  own "The provided section does not exist." on `main` and 3.5 (code).
  On 3.4, which lacks f2f5582288, `add()` calls `getIsInactive()` on the
  null that `Repo::section()->get()` returns, a PHP error, so the
  request should fail on the server (code; that is 3.4's own fault,
  fixed on `main` by f2f5582288 and left out here).
- `submission.sectionNotFound`, the third key OJS and OMP define and
  OPS lacks: `Submission\Repository::validate()` adds it for a
  `sectionId` that does not exist. In `add()` the `sectionDoesNotExist`
  text overwrites it, but `edit()` (`PUT /api/v1/submissions/{id}` with
  a wrong `sectionId`; the schema marks the field `writeOnly`, not
  write-disabled) answers it as it is. No screen sends that request
  (code).
- Other keys of shared code that OPS lacks show on other screens and
  are reported apart: `submission.wizard.notAllowed.description` and
  `submission.wizard.noSectionAllowed.description` (the "Not Allowed"
  page of "New Submission") and `admin.contexts.form.pathRequired`
  (a server path of "0" on Hosted Servers).

## Proposed fix

Give OPS the three texts, worded as OJS words them, in its own
`locale/en/api.po` and `locale/en/submission.po`
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/start-form-closed-section-raw-key/fix.diff),
OPS only):

```diff
--- a/locale/en/api.po
+++ b/locale/en/api.po
@@ -63,3 +63,6 @@
 
 msgid "api.submissionFiles.400.badRepresentationAssocType"
 msgstr "You can not associated a file from this file stage with a galley."
+
+msgid "api.submission.400.inactiveSection"
+msgstr "This section is no longer receiving submissions."
--- a/locale/en/submission.po
+++ b/locale/en/submission.po
@@ -55,6 +55,12 @@
 msgid "submission.sectionOptions"
 msgstr "Section Options"
 
+msgid "submission.sectionNotFound"
+msgstr "The section for this submission could not be found."
+
+msgid "submission.sectionRestrictedToEditors"
+msgstr "Only editorial staff are allowed to submit to this section."
+
 msgid "catalog.browseTitles"
 msgstr "{$numTitles} Items"
 
```

This follows how OJS and OMP hold these keys today, in their own
files. It touches one repository and applies as written to 3.5 and 3.4,
whose OPS files lack the keys too.

Tried on `main`. With the diff applied, the Steps read the Expected
text, and the restricted case reads "Only editorial staff are allowed
to submit to this section." in both places; a manager was still let
through to a restricted section, with the fix in and out. The
`sectionNotFound` text was not driven, since no screen sends it.

**Alternatives**:

- Move `api.submission.400.inactiveSection` into lib/pkp's
  `locale/en/api.po`, beside `api.submission.400.sectionDoesNotExist`.
  The code that uses it is shared and OJS's and OMP's texts are the
  same, so lib/pkp is its natural owner, and
  `lib/pkp/tools/moveLocaleKeysToLib.php` would carry OJS's
  translations (57 languages besides English) to OPS at once. It needs
  commits in lib/pkp, OJS and OMP together. The other two texts stay
  per app, since OMP words them for a series.

**What goes with it**:

- Translations: the fix covers English. OPS's other 17 languages show
  the raw keys until Weblate supplies them, since a missing key does
  not fall back to English.
- The same pass could add the other missing OPS keys named under
  Cause, each in its own report.
- No data repair; an API client sees only the error's text change.
- Guard: a check that every literal key PHP passes to `__()` has an
  English text in each app would catch this whole class; none exists in
  pkp-lib or the apps today.

This is a proposal; the team decides.

Small: three entries in two locale files of one repository, tried.

## Evidence

- The kept script
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/start-form-closed-section-raw-key/walk.js)
  (helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/start-form-closed-section-raw-key/lib.js))
  takes the Steps on OPS and on OJS, the control, on an install freshly
  loaded from the default dataset; the argument `restricted` takes the
  restricted case instead:
  `ONLY=ojs,ops PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/start-form-closed-section-raw-key/walk.js [restricted]`
  (with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Walked on `main` and `stable-3_5_0` on 2026-12-01, in Chromium on
  PostgreSQL, from pkp/datasets 45d4a191 (2026-11-30).
- Branch tips. `main`: OJS 36e281175d, OPS f1d90ebc59, lib/pkp
  3e56836292. `stable-3_5_0`: OJS 39e61ecc49, OPS 36393b60f6, OPS's
  lib/pkp c0a2734ef7. `stable-3_4_0`: OPS ae94f46ceb, pkp-lib
  875733ba76. `stable-3_3_0`: OPS 5489f8f980, pkp-lib 6ef2dd2cdb.
- Code reads. 3.5: `add()` has both calls (lines 628 and 631) and no
  OPS or lib/pkp English file defines any of the three keys. 3.4:
  pkp-lib's `PKPSubmissionHandler::add()` has both calls (lines 492 and
  495) and no missing-section guard, the start form offers a "Section"
  choice when a server has more than one, and neither OPS's nor
  pkp-lib's `locale/en/api.po` and `submission.po` define the keys. 3.3:
  OPS's `SubmissionSubmitStep1Form` offers only active sections and
  checks only that the chosen one exists, so it has no such refusal.
- The one-section case (Impact) is read in the code, not walked: OPS's
  `StartSubmission` sends a lone section as a hidden field; ui-library's
  `FormErrors.vue` labels an error by the field's name when the field is
  not on the form; OPS's `SectionGridHandler::deactivateSection()`
  refuses the last active section; lib/pkp's `getSubmitSections()` drops
  a restricted section for an author, and OPS's
  `SubmissionHandler::start()` then shows the "Not Allowed" page.
- Tracker search (2026-12-01; pkp/pkp-lib, pkp/ops, pkp/ui-library) by
  the keys, "no longer receiving submissions" and the symptom's words:
  nothing about this fault.
- Not driven: OPS in a language other than English; a section deleted
  while the form is open; the `edit()` request.
