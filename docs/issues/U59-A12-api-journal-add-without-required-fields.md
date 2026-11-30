# A program adding a journal through the API without required fields gets a server error, or a journal whose submissions fail

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#7064` for `pkp/pkp-lib#5328` · [1f48f6e414](https://github.com/pkp/pkp-lib/commit/1f48f6e4148b410d9e5b731e17e54a751f5ca3b4) · 2021-06-03 · Nate Wright (NateWr)
- **Upstream** none found (2026-11-30)
- **Tracked in** spec U59 [A12](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U59-hosted-journals.md#a12)
- **Checked** 2026-11-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A program adds a journal through the REST API as the Site
Administrator and leaves out a field the journal form requires. It
expects an error naming that field, as "Create Journal" gives for an
empty one. Instead, the API accepts a request with required fields left
out, and checks only the fields the request carries.

Without "Path" the server fails, with a database error in its answer,
and no journal is stored. Without "Journal Title" the journal is stored
and Administration › "Hosted Journals" lists it as "Untitled". Without
"Principal Contact Name" and "Principal Contact Email address" the
journal is stored with no principal contact, and then every author's
final "Submit" in it ends in a server error: the submission is recorded
as submitted, but the wizard stays on its Review step, and no email
about the submission is sent to the author or the editors.

The journal's manager ends this by setting the principal contact on
screen, and the Site Administrator names an unnamed journal on "Edit".

## Impact

- **Lost**: in a journal with no principal contact, the submission
  acknowledgement and the editors' notice of each new submission, with
  no message saying so; the author sees an error, though the submission
  went through. An unnamed journal loses nothing but its name in the
  lists.
- **Who**: authors of a journal, press or server that a program created
  with `POST /index.php/index/api/v1/contexts` and the Site
  Administrator's API key, leaving the contact out; every submission
  until a contact is set. A journal made with "Create Journal" always
  has one.
- **Way round**: the manager sets the contact under Settings › Journal
  › "Contact" (Settings › Press, Settings › Server). A program avoids
  it all by sending `urlPath`, `name` in the site's primary language,
  `contactName`, `contactEmail`, `primaryLocale` and `supportedLocales`:
  the schema requires all six, though the add currently fills the last
  two from the site.

Medium: in a journal added this way, every submission fails on screen
and nobody is notified of it, but such a journal comes only from a
program leaving the contact out, and its manager can end it on screen.
It would rise if a common provisioning tool were found leaving the
contact out.

## Steps to reproduce

No screen sends a journal add with a field left out, so steps 1–5 are
requests a program sends.

Preconditions:

- PKP's default test dataset for `main` (OJS; OMP and OPS the same,
  with "Press Name" and "Server Title" for "Journal Title"), on
  PostgreSQL.
- `api_key_secret` set to any value in the install's `config.inc.php`
  (section `[security]`); the dataset leaves it empty, and without it no
  API key can be made.
- `admin`'s API key: as `admin`, Profile › "API Key" › "Create API
  Key", and copy the key (`$KEY` below).

Each add is the same request, with the body given in the step:

```
curl -X POST -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  https://<install>/index.php/index/api/v1/contexts --data '<body>'
```

Adding:

1. The control, every required field sent:
   `{"urlPath":"u59hk30cfull","name":{"en":"u59hk30c Full"},"acronym":{"en":"FU"},"contactName":"Daniel Barnes","contactEmail":"dbarnes@mailinator.com","country":"CA","supportedLocales":["en"],"primaryLocale":"en"}`
2. The title sent empty:
   `{"urlPath":"u59hk30cempty","name":{"en":""},"acronym":{"en":"FU"},"contactName":"Daniel Barnes","contactEmail":"dbarnes@mailinator.com","country":"CA","supportedLocales":["en"],"primaryLocale":"en"}`
3. "Path" left out:
   `{"name":{"en":"u59hk30c Full"},"acronym":{"en":"FU"},"contactName":"Daniel Barnes","contactEmail":"dbarnes@mailinator.com","country":"CA","supportedLocales":["en"],"primaryLocale":"en"}`
4. The title left out:
   `{"urlPath":"u59hk30cnoname","acronym":{"en":"FU"},"contactName":"Daniel Barnes","contactEmail":"dbarnes@mailinator.com","country":"CA","supportedLocales":["en"],"primaryLocale":"en"}`
5. The principal contact left out:
   `{"urlPath":"u59hk30cnocontact","name":{"en":"u59hk30c Full"},"acronym":{"en":"FU"},"country":"CA","supportedLocales":["en"],"primaryLocale":"en"}`

The lists, as `admin`:

6. Administration › "Hosted Journals".
7. On the `u59hk30cnoname` row, the arrow, then "Settings wizard".
8. Back on "Hosted Journals", the `u59hk30cnoname` row's arrow, then
   "Remove", then "OK".

Submitting, as `admin` (the journals' Journal Manager):

9. Open `https://<install>/index.php/u59hk30cnocontact/en/submission`:
   type a title, choose "Articles" and "English", tick the two boxes,
   "Begin Submission".
10. "Upload Files": upload any file as "Article Text"; "Continue".
    "Details": type an abstract; "Continue" to "Review".
11. "Submit", and "Submit" in the window that asks.
12. Steps 9–11 in `u59hk30cfull`, the control.

**Expected**: step 1 answers 200 and step 2 answers 400. Steps 3, 4 and
5 each answer 400 with "This field is required." under every field left
out, and store nothing, so step 6 lists `u59hk30cfull` beside "Journal
of Public Knowledge" and no other new journal.

**Observed**: step 1 answers 200 and step 2 answers 400
`{"name":{"en":["You must complete this field in English."]}}`. Step 3
answers 500 and stores nothing:

```
500 {"error":"SQLSTATE[23502]: Not null violation: 7 ERROR:  null value in column \"path\" of relation \"journals\" violates not-null constraint\nDETAIL:  Failing row contains (3, null, 10000, en, 1, null). (Connection: pgsql, …, SQL: insert into \"journals\" (\"seq\", \"primary_locale\") values (10000, en))"}
```

The server log carries the same `production.ERROR: SQLSTATE[23502]`
line (`presses` on OMP, `servers` on OPS). Step 4 answers 200 with
`"name":{"en":""}`, and step 5 answers 200 with `"contactName":null`
and `"contactEmail":null`; both journals are stored. Step 6 lists
`u59hk30cnoname` as "Untitled". Step 7 opens its Settings Wizard. Step 8
asks "Are you sure you want to permanently delete and all of its
contents?" (two spaces where the name goes, in the source), and "OK"
removes the journal.

Step 11's `POST /index.php/u59hk30cnocontact/api/v1/submissions/{id}/submit`
answers 500, and the server log reads:

```
production.ERROR: An email must have a "From" or a "Sender" header. {"exception":"[object] (Symfony\\Component\\Mime\\Exception\\LogicException(code: 0): An email must have a \"From\" or a \"Sender\" header. at …/lib/pkp/lib/vendor/symfony/mime/Message.php:132)
```

The wizard stays on "Review", now showing "There are one or more
problems that need to be fixed before you can submit. Please review the
information below and make the requested changes." with no problem
listed, and never shows "Submission complete". The submission is
nevertheless stored as submitted, dated today, and no email about it is
sent. In step 12 the submit answers 200, "Submission complete" shows,
and `admin` receives "A new submission needs an editor to be assigned:
"…"" from Daniel Barnes, the principal contact.

## Cause

`PKPContextService::validate()` (pkp-lib
`classes/services/PKPContextService.php`, lines 297–304) passes its
`$action` (`'add'` or `'edit'`) as the second argument of
`ValidatorFactory::required()`. Since 1f48f6e414 (`pkp/pkp-lib#5328`,
the move to repositories) that argument is "the object being validated
or null if adding an object" (`ValidatorFactory.php`, the docblock at
line 182). `required()` checks every required property only when its
second argument is `null` (lines 200 and 214); given anything else it
treats the request as an edit and checks only the properties the
request carries. The string `'add'` is not `null`, so an add is
validated like an edit and every required property it leaves out
passes.

Before that commit `required()` took the action and compared it with
`VALIDATE_ACTION_ADD`. The commit changed the signature and moved the
announcement, submission and publication repositories to pass their
object, but left `PKPContextService::validate()` passing the action.

What happens next depends on the field. `PKPContextController::add()`
fills `primaryLocale` and `supportedLocales` from the site when the site
has one language, and `PKPContextService::add()` fills them from the
site in any case (lines 526–530), so those two lose nothing. `urlPath`
reaches the insert, where the context table's `path` column is not null.
`name`, `contactName` and `contactEmail` are stored missing.

A missing `contactEmail` then breaks the emails the app sends from the
principal contact. `SendSubmissionAcknowledgement::handle()` sets
`->from($context->getData('contactEmail'), …)` (lines 98 and 121);
with `null`, Laravel's `Mailable::setAddress()` adds no address, and
Symfony refuses a message with neither "From" nor "Sender". The
exception leaves the `SubmissionSubmitted` event, which
`Repo::submission()->submit()` raises after storing the submission as
submitted, so the submit request answers 500.

Reach:

- `POST index/api/v1/contexts` is the only add that goes through
  `PKPContextService::validate()` (code). Its other callers are edits
  (`PUT {path}/api/v1/contexts/{id}` and its `theme` and
  `registrationAgency` requests, the payments settings, the site's
  languages grid), which pass `VALIDATE_ACTION_EDIT` and for which
  checking only the fields sent is right.
- The other emails sent from the principal contact fail the same way in
  such a journal (code): the editors' new-submission notice
  (`AssignEditors`, line 109), the reviewer's completed-review notice
  (`PKPReviewerReviewStep3Form`, line 236), the review and editorial
  reminders (`jobs/email/ReviewReminder.php`, `EditorialReminder.php`),
  the publication notice to authors (`NotifyAuthorOnPublication`), the
  ORCID requests, the statistics report and OJS's payment request. They
  go out only where `config.inc.php` sets `default_envelope_sender`
  with `allow_envelope_sender` or `force_default_envelope_sender` On,
  which gives the message a "Sender" (`Mailer::setEnvelopeSenderDefault()`,
  code). The submit was walked on OJS only; OMP's listener is the pkp-lib
  one, and OPS's subclass sets the same "From" (its
  `SendSubmissionAcknowledgement`, line 64) (code).
- The screens cannot store a journal without a contact: Settings ›
  "Contact" requires both fields, and an edit through the API that sends
  them empty is refused (code).
- An unnamed journal is stored enabled when the request does not send
  `enabled` (walked), and the site's home page then lists it with an
  empty name: `indexSite.tpl` prints `getLocalizedName()` with no
  fallback, while "Hosted Journals" falls back to "Untitled"
  (`ContextGridCellProvider`, line 40) (code).
- The other callers of `required()` that pass a constant pass the right
  one: `PKPSiteService::validate()` and `RegistrationAgencySettings`
  pass `VALIDATE_ACTION_EDIT` (the site and agency settings are only
  edited), and `decision\Repository` passes `null` (a decision is only
  added) (code).
- "Journal Initials" (`acronym`) is required by the form only, not by
  the schema, so the API never requires it; that is a separate question
  this fix leaves alone.

## Proposed fix

A proposal; the team decides. In `PKPContextService::validate()`, pass
`null` to `ValidatorFactory::required()` on an add, as the repositories
pass `null` for a new object
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/api-journal-add-without-required-fields/fix.diff)):

```diff
-        // Check required fields
+        // Check required fields: required() takes the object being edited,
+        // null on an add, so that an add refuses a required prop left out
         ValidatorFactory::required(
             $validator,
-            $action,
+            $action === EntityWriteInterface::VALIDATE_ACTION_ADD ? null : $action,
```

It keeps `validate()`'s signature and its `Context::validate` hook,
which plugins and the apps' own `ContextService::validateContext()`
rely on. An edit still passes a non-null value and keeps checking only
the fields it sends.

Tried on `main` on the three apps: with the fix in, steps 3, 4 and 5
answer 400 with "This field is required." under each field left out
and store nothing, and step 6 lists only `u59hk30cfull`. With the fix
in and out alike, an edit of a journal through
`PUT {path}/api/v1/contexts/{id}` sending `acronym` alone answers 200
and keeps the other fields, and "Create Journal" with every field
filled saves and opens the new journal's Settings Wizard.

**Alternatives**:

- Give `validate()` the context being edited, as the repositories'
  `validate(?$object, …)` do: cleaner, but it changes a public method's
  signature and every caller, for the same outcome.
- Check `urlPath` in `PKPContextController::add()`: covers the 500
  only, and leaves the name and contact unchecked.
- Fall back to the site's contact in the mailables: hides the missing
  contact and leaves the journal without one.

**What goes with it**:

- A program that left `primaryLocale` or `supportedLocales` out on a
  multilingual site, relying on the site's defaults, is refused once
  the fix is in, as on 3.3 (seen in the trial); on a single-language
  site the controller still fills them.
- On an add, an empty `name` in the site's primary language is refused
  with "This field is required." instead of "You must complete this
  field in English.", the message every other add gives. The "Create
  Journal" window never sends an empty title: it refuses one in the
  browser, with the fix in and out, also when the title is typed in
  French only with French as the primary language.
- Journals already stored without a contact keep failing submissions
  until their manager sets one; no migration can supply it. An upgrade
  check that names such journals to the Site Administrator would find
  them.
- Backport: the same line on 3.5 and 3.4.
- Test: a unit test in `lib/pkp/tests` of
  `PKPContextService::validate('add', …)` with `urlPath`, `name` and
  `contactEmail` left out, expecting an error on each. It needs no new
  fixture: `validate()` reads the site through the request in one of
  its checks (line 349), which `PKPTestCase::mockRequest()` provides on
  the installed test database pkp-lib's unit tests already run on; the
  apps' `validateContext()` read the request only for a thumbnail the
  test does not send. A test of `ValidatorFactory::required()` alone
  (`null` against an object) needs not even that, but would not have
  caught this call.

Small: one line, and a unit test on the existing test setup.

## Evidence

- The script
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/api-journal-add-without-required-fields/walk.js)
  (helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/api-journal-add-without-required-fields/lib.js))
  takes steps 1–8 on OJS, OMP and OPS, and also sends two adds the Steps
  leave out, without `primaryLocale` and without `supportedLocales`
  (200, the site's values taken; 400 with the fix in). Its argument
  `contact` takes steps 1, 5 and 9–12 on OJS; `neighbour` gives the
  trial's neighbour checks:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/api-journal-add-without-required-fields/walk.js [neighbour|contact]`
  (with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5). The fix was
  applied with
  `node bin/try-fix.js apply shared/playwright/checks/issues/api-journal-add-without-required-fields/fix.diff <app>`
  and taken out with `revert`.
- The walks ran on PHP 8.3 and PostgreSQL, with `[email]` as the
  dataset's `config.inc.php` leaves it (no envelope sender). The 500 of
  step 3 is a not-null violation, so its wording is the database's;
  MySQL and MariaDB not checked, though the column is not null there
  too. Datasets: pkp/datasets 3e8b70c4 (2026-11-29).
- 3.5 was walked to step 7 on the three apps with the same results.
  Step 8's question on 3.5 is read in the code: `ContextGridRow` builds
  it from the same `admin.contexts.confirmDelete` with
  `getLocalizedName()`. Steps 9–12 were walked on OJS `main` only.
- Branch tips. `main`: OJS 25efce403b, OMP 2b48ef97b1, OPS 6358403396;
  pkp-lib fb33ebb1b7. 3.5: OJS 398e14dd45, OMP 43679571f, OPS
  699a034124; pkp-lib aa38b5c7bc. 3.4, as `upstream/stable-3_4_0` in
  the `main` app checkouts and `origin/stable-3_4_0` in their `lib/pkp`
  (fetched 2026-11-30): OJS 86536a32bc, OMP bb23aba925, OPS bfb1b1b5e1;
  pkp-lib 762235e120. 3.3, the same way: OJS b33c96cb9b, OMP
  4f6a0189ee, OPS 70d4adb3c8; pkp-lib 486ca25dac.
- Code reads. 3.5: the same call at lines 294–301. 3.4: the same call
  in `PKPContextService.php` (line 284) and `required()` with `$object`
  (line 281), called from `PKPContextHandler::add()` (line 338). 3.3:
  `required()` still takes `$action` and compares it with
  `VALIDATE_ACTION_ADD` (`ValidatorFactory.inc.php`, lines 261–294),
  so a left-out required field is refused there. On every line the
  apps' `ContextService::validateContext()` adds no required check:
  OJS and OPS check the thumbnail's uploaded file, OJS and OMP the
  custom DOI suffix patterns; the apps' `schemas/context.json` add no
  `required` entry.
- Introduced: blame on the call's `$action` line gives e3f570bc37
  (2021-04-20, reformatting); `required()`'s signature changed from
  `$action` to `$object` in 1f48f6e414, merged by `pkp/pkp-lib#7064`
  for `pkp/pkp-lib#5328`, first in the 3.4.0 release candidates.
- Upstream search (2026-11-30): pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by the symptom's words and by
  `ValidatorFactory::required` and `PKPContextService::validate`:
  nothing about this fault.
- Unverified: the site's home page entry of an unnamed journal (code
  only), and the other emails sent from the principal contact (code
  only).
