# A recommendation no screen offers makes the reviewer's step 3 fail with no message, leaving a press's review half submitted

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP (only with a number above 32767)
  - 3.4: OJS, OMP (code; only with a number above 32767)
  - 3.3: OJS, OMP (code; only with a number above 32767)
- **Introduced** not traced; present since at least [29df949036](https://github.com/pkp/pkp-lib/commit/29df949036a8cec69f0213eaf8652878bfefe2b6) (2013-08-14)
- **Upstream** none found (2026-11-30)
- **Tracked in** spec U28 [A19](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U28-reviewers-review.md#a19), [OMP5](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U28-reviewers-review.md#omp5)
- **Checked** 2026-11-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A reviewer's step 3 can be sent with a recommendation that no screen
offers: on a journal, a value that is not in the "Recommendation" list;
on a press, which has no such list, any value. The application then
fails on the server, the step shows no message, and "Save for Later"
and "Submit Review" stay greyed until the page is reloaded.

On a journal, "Submit Review" fails with a value that is not a number,
and nothing is saved. "Save for Later" fails with a number that is not
one of the journal's recommendations: the review text is saved, the
recommendation is not. On a press, "Submit Review" fails with any value,
and "Save for Later" with a number.

On a press, the failed "Submit Review" also leaves the review half
submitted. After a reload the reviewer's page opens on its last step
and tells the reviewer the review was submitted, while the editor's
list still shows the request as accepted, with no review to read. On
3.5 and older the trigger is narrower, a number above 32767, and it
leaves a journal's review half submitted the same way.

Only a page edited in the browser, or a request built outside it, sends
such a value, so no reviewer meets this in ordinary use. The fix checks
the value where the server reads it, in the shared library, and makes
OJS's own check of the value safe for text, so two repositories change.

## Impact

- **Lost**: on a press (and on a journal on 3.5 and older), a review
  the reviewer believes submitted stays unfinished, and neither the
  reviewer nor the editor is told. On a journal on `main`, a press of
  the button is lost, and at "Save for Later" the added value is not
  stored.
- **Who**: a reviewer whose step 3 sends a value its list does not
  hold, by an edited page or a hand-built request.
- **Way round**: on a journal on `main`, reload and choose one of the
  list's entries. Where the review was left half submitted, the
  reviewer opens step 3 again and presses "Submit Review" with nothing
  added; the editor's row offers no "Read Review" until then.

Low: no screen reaches it. It would be high if one did.

## Steps to reproduce

None through the screens alone: the "Recommendation" list only offers
the journal's recommendations, and a press's step 3 has no list. To see
the failure on a test install, the value is put into the page from the
browser's console; every other step is on screen.

Preconditions:

- The default dataset, OJS `main` and OMP `main`. Nothing else is
  needed: Julie Janssen (`jjanssen`) and Paul Hudson (`phudson`) are
  invited reviewers of OJS submission 12 "Sodium butyrate improves
  growth performance of weaned piglets during the first period after
  weaning" and of OMP submission 17 "Open Development: Networked
  Innovations in International Development" (Internal Review), and
  have not answered either request.

On a journal (OJS `main`):

1. Sign in as `jjanssen` and open the review of submission 12
   (`/index.php/publicknowledge/reviewer/submission/12`).
2. Tick the privacy consent, press "Accept Review, Continue to Step #2",
   then "Continue to Step #3".
3. Type "u28hk30d review text" in "For author and editor".
4. In the browser's console, add a value to the "Recommendation" list
   and choose it:
   `const s = document.querySelector('#reviewerRecommendationId'); s.add(new Option('abc', 'abc', true, true));`
5. Press "Submit Review", then "OK".
6. Reload the page. Type the text again, add `99999` to the list as in
   step 4 (`new Option('99999', '99999', true, true)`), and press
   "Save for Later".
7. Reload the page.
8. The control: add `99999` again as in step 6, without typing, press
   "Submit Review", then "OK".

**Expected**: at step 5, the step stays with the notice "Must select a
recommendation associated with journal" and the list back on "Choose
One", as at step 8. At step 6, either "Your changes have been saved."
with the review saved without a recommendation, or a message saying
what is wrong.

**Observed**: at steps 5 and 6 the step shows no notice, no message and
no window, and "Save for Later" and "Submit Review" stay greyed. Each
press answers HTTP 500 to
`POST /index.php/publicknowledge/en/reviewer/saveStep/12?step=3`. The
server log (PHP 8.3, PostgreSQL) reads, at step 5:

```
PHP Fatal error:  Uncaught PDOException: SQLSTATE[22P02]: Invalid text representation: 7 ERROR:  invalid input syntax for type bigint: "abc"
```

and at step 6:

```
PHP Fatal error:  Uncaught PDOException: SQLSTATE[23503]: Foreign key violation: 7 ERROR:  insert or update on table "review_assignments" violates foreign key constraint "review_assignments_reviewer_recommendation_id_foreign"
```

After the reload of step 7, "For author and editor" holds the text
typed at step 6, and the list reads "Choose One". At step 8 the review
is refused as it should be: the step stays with "Must select a
recommendation associated with journal" and the list on "Choose One".

On a press (OMP `main`):

1. Sign in as `jjanssen` and open the review of submission 17
   (`/index.php/publicknowledge/reviewer/submission/17`).
2. Tick the privacy consent, press "Accept Review, Continue to Step #2",
   then "Continue to Step #3".
3. Type "u28hk30d review text" in "For author and editor".
4. In the browser's console, add a recommendation field to the form:
   `const s = document.createElement('select'); s.name = 'reviewerRecommendationId'; s.add(new Option('99999', '99999', true, true)); document.querySelector('#reviewStep3Form').appendChild(s);`
5. Press "Save for Later".
6. Reload the page, add the field again as in step 4, press "Submit
   Review", then "OK".
7. Reload the page.
8. Sign in as `dbarnes`, open the submission's workflow at
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=17`
   (it opens on Internal Review, the submission's current stage), and
   read Julie Janssen's row under the reviewers.

**Expected**: the press asks for no recommendation, so the value is
ignored. At step 5, "Your changes have been saved."; at step 6, step 4
opens with "Review Submitted", and the editor's row shows the review as
submitted, with "Read Review".

**Observed**: at steps 5 and 6 the step shows no notice, no message and
no window, and the two buttons stay greyed. Each press answers HTTP 500
with the foreign key line above. After the reload of step 7 the page
opens on "4. Completion", which reads "Review Submitted" / "Thank you
for completing the review of this submission. Your review has been
submitted successfully. …". At step 8 Julie Janssen's row reads
"Request Accepted" with its review due date, and offers no "Read
Review". The review is not complete: pressing "Submit Review" on step 3
again, with nothing added, completes it. With `abc` in place of `99999`
at step 4, "Save for Later" saves, and "Submit Review" fails the same
way, with the same foreign key line.

On 3.5 (the default dataset, OJS and OMP `stable-3_5_0`) the field is
named `recommendation`: `#recommendation` on a journal,
`s.name = 'recommendation'` on a press. A value that is not a number
does not fail there, so the steps run in another order:

- Journal, as `phudson` on submission 12: steps 1 to 3, then step 6
  without the reload (`99999` at "Save for Later"), then a reload,
  `99999` again, "Submit Review" and "OK", then a reload, and `dbarnes`
  reads Paul Hudson's row as in the press's step 8. Both presses fail
  with `ERROR:  value "99999" is out of range for type smallint` and
  greyed buttons, and the review is left half submitted as on a press:
  the reviewer's page on "4. Completion", the editor's row "Request
  Accepted". Then, as `jjanssen`, steps 1 to 5 (`abc`): the review is
  submitted with no recommendation.
- Press: the steps as on `main`, with the smallint line.

## Cause

`PKPReviewerReviewStep3Form` (`lib/pkp/classes/submission/reviewer/form/PKPReviewerReviewStep3Form.php`)
reads `reviewerRecommendationId` from the request in `readInputData()`
and passes it on as it came. Nothing between the request and the
database checks that it is one of the context's recommendations, or
that the application takes a recommendation at all.

OJS's `ReviewerReviewStep3Form::__construct()`
(`classes/submission/reviewer/form/ReviewerReviewStep3Form.php`) adds
the only check, a `FormValidatorCustom` whose callback passes the
posted string to `ReviewerRecommendation::withRecommendations()`, a
`whereIn` on the `bigint` key. This is the one place the raw string
reaches the database. PostgreSQL refuses a string that is not a number
(SQLSTATE 22P02) before the callback can answer false, so "abc" fails
the request instead of being refused. An empty value fails the same
way, since `FormValidator::getFieldValue()` hands the callback `""`;
the page's own required check keeps "Choose One" from reaching it.

`saveForLater()` stores `(int)` of the value, or null for 0, with no
check. An unknown number fails the foreign key
`review_assignments_reviewer_recommendation_id_foreign` (SQLSTATE
23503). It runs after `saveReviewForm()`, so the review text is
already stored when the request fails.

`execute()` passes the value to `Repo::reviewAssignment()->edit()`,
whose write casts it to an integer (`PKPSchemaService::coerce()` for the
schema's `integer` type, then `DAO::convertToDB()`): a non-number
arrives as 0. On OJS the check above stops unknown values first. OMP
has no step-3 form of its own, its
`Application::hasCustomizableReviewerRecommendation()` answers false,
and a press has no `reviewer_recommendations` rows, so any value,
"abc" included as 0, fails the foreign key. By then `execute()` has
saved the review text and called `updateReviewStepAndSaveSubmission()`,
which stores step 4. The assignment is left at step 4 with no
`dateCompleted`, so the wizard opens on its last step and the editor's
row waits for the review. Everything `execute()` does after the write
is skipped: the editors' notice and email, the removal of the
reviewer's review-assignment task, the `SUBMISSION_LOG_REVIEW_READY`
log entry, and the finalizing of the reviewer's access invitation.

The value has never been checked before it is stored. 3.3, 3.4 and 3.5
cast it with `(int)` into a `smallint` column with no foreign key, and
OJS's check there is `isset()`. A number above 32767 fails the column;
a non-number is stored as 0 and any other number as it comes, both
without an error. pkp/pkp-lib#1660 (2025) made recommendations
per-journal rows behind a foreign key and turned OJS's check into the
query above, so on `main` every value that is not one of the journal's
recommendations fails.

Reach:

- "Submit Review" and "Save for Later" on the reviewer's step 3, OJS
  and OMP (walked); OPS has no review.
- The editor's "Modify Review" checks the value already: `EditReview`
  (`lib/pkp/api/v1/submissions/reviewAssignments/formRequests/EditReview.php`)
  requires an integer among the journal's active recommendations or
  the review's own, and refuses the field where the application has
  none (code).
- OJS `ReviewerGridHandler::reviewRead()` takes the recommendation from
  the request too. No screen on `main` posts to it, and it is reported
  on its own in [U27 A60](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a60)
  (code).

## Proposed fix

Check the value once, where the form reads it, in pkp-lib: keep it only
when it is one of the context's recommendations, and drop it on an
application that takes none. `saveForLater()` and `execute()` then
store a valid id or null. OJS's check needs a change too: for a dropped
value it still receives `""`, since `FormValidator::getFieldValue()`
turns null into an empty string, and that `""` fails the same `bigint`
query (a trial with the pkp-lib part alone showed
`invalid input syntax for type bigint: ""` at "Submit Review"). So the
OJS check tests for a number before it queries. Diffs:
[fix-ojs.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-step3-recommendation-unchecked-server-error/fix-ojs.diff)
(pkp-lib and OJS) and
[fix-omp.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-step3-recommendation-unchecked-server-error/fix-omp.diff)
(the pkp-lib part alone).

```diff
--- a/lib/pkp/classes/submission/reviewer/form/PKPReviewerReviewStep3Form.php
+++ b/lib/pkp/classes/submission/reviewer/form/PKPReviewerReviewStep3Form.php
@@ use statements
 use PKP\submission\reviewAssignment\ReviewAssignment;
+use PKP\submission\reviewer\recommendation\ReviewerRecommendation;
 use PKP\submission\SubmissionCommentDAO;
@@ public function readInputData()
             'reviewerRecommendationId',
             'commentsPrivate'
         ]);
+
+        // Keep the recommendation only when it is one of the context's
+        $this->setData('reviewerRecommendationId', $this->getValidRecommendationId($this->getData('reviewerRecommendationId')));
+    }
+
+    protected function getValidRecommendationId(mixed $reviewerRecommendationId): ?int
+    {
+        if (!Application::get()->hasCustomizableReviewerRecommendation()) {
+            return null;
+        }
+        $reviewerRecommendationId = filter_var($reviewerRecommendationId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
+        if ($reviewerRecommendationId === false) {
+            return null;
+        }
+        return ReviewerRecommendation::query()
+            ->withContextId($this->getReviewSubmission()->getData('contextId'))
+            ->withRecommendations([$reviewerRecommendationId])
+            ->exists()
+                ? $reviewerRecommendationId
+                : null;
     }
@@ public function saveForLater()
-            'reviewerRecommendationId' => (int)$this->getData('reviewerRecommendationId') === 0
-                ? null
-                : (int)$this->getData('reviewerRecommendationId'),
+            'reviewerRecommendationId' => $this->getData('reviewerRecommendationId'),
--- a/classes/submission/reviewer/form/ReviewerReviewStep3Form.php
+++ b/classes/submission/reviewer/form/ReviewerReviewStep3Form.php
-            fn ($reviewerRecommendationId) => ReviewerRecommendation::query()
-                ->withContextId($reviewSubmission->getData('contextId'))
-                ->withRecommendations([$reviewerRecommendationId])
-                ->exists()
+            fn ($reviewerRecommendationId) => ctype_digit((string) $reviewerRecommendationId)
+                && ReviewerRecommendation::query()
+                    ->withContextId($reviewSubmission->getData('contextId'))
+                    ->withRecommendations([(int) $reviewerRecommendationId])
+                    ->exists()
```

The check has the shape of the editor's side: `EditReview` takes an
integer that exists among the context's recommendations, and refuses
the field where `hasCustomizableReviewerRecommendation()` is false.
Unlike `EditReview`, it does not limit the choice to active
recommendations: like today's OJS check it accepts any of the
journal's recommendations, so whether a switched-off one may be
submitted stays an open question ([U28 A20](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U28-reviewers-review.md#a20)).
At "Save for Later" an invalid value is dropped without a word, as
today's code drops 0; refusing it instead would need the save to
validate, which it does not today.

Tried on `main`: with the fix the journal's "abc" and 99999 at "Submit
Review" are refused with "Must select a recommendation associated with
journal", 99999 at "Save for Later" shows "Your changes have been
saved." and stores no recommendation, and the press's "Save for Later"
saves and its "Submit Review" submits the review, which the editor's
row then shows as "Review Submitted". Offered recommendations saved
and submitted on a journal, and a press review without one, behave the
same with the fix in and out.

**Alternatives**:

- Only the OJS check made number-safe: the journal's "Submit Review"
  would be refused, but "Save for Later" and the press would still fail.
- Only `execute()` reordered, so the step is stored after the
  assignment: no half-submitted review, but every failure stays.
- The check in `Repo::reviewAssignment()->edit()`: `edit()` validates
  nothing today and its other callers validate before it, so this would
  be a new pattern.

**What goes with it**:

- `execute()` could store the step together with `dateCompleted` in
  one `edit()`, so any later failure leaves the review on step 3 rather
  than on a "Review Submitted" page. It is not needed for this fault
  once the value is checked, and can be a PR of its own.
- No data repair for the failed writes, which store nothing. A review
  already left half submitted is an assignment at step 4 with no
  `dateCompleted`; its reviewer's "Submit Review" with nothing added
  completes it and runs every step `execute()` skipped. A repair by
  hand would have to do those steps too.
- A backport to 3.5 and older checks against
  `ReviewAssignment::getReviewerRecommendationOptions()` instead of the
  table, and needs another way to tell a press, since those versions
  have no `hasCustomizableReviewerRecommendation()`.
- A unit test of `readInputData()` (an id of the context kept; another
  context's id, an unknown number, a non-number and any value on an
  application without recommendations read as null), and the e2e
  scenario in U28 that walks these steps.

Medium: a few lines each, but in two repos, pkp-lib and OJS, since
OJS's own check must change with the shared form; with a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-step3-recommendation-unchecked-server-error/walk.js)
  with
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-step3-recommendation-unchecked-server-error/lib.js).
  It takes the Steps on an install loaded from the default dataset
  (pkp/datasets 3e8b70c4, 2026-11-29; PHP 8.3, PostgreSQL 18), and
  records each press's posted value, its answer, the server log lines,
  what step 3 shows 2.5 s and 10 s after the press, and the assignment
  as stored:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-step3-recommendation-unchecked-server-error/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5; `MODE=unknown` takes
  the 3.5 journal's `99999` steps as `phudson`; `MODE=abc` takes the
  press's `abc` variant as `phudson`; `MODE=nb` takes the fix trial's
  control paths alone).
- The greyed buttons after a failure were seen in the screenshots of
  the `main` walk, and read 10 s after the press in the 3.5 walks and
  in the first OJS fix trial.
- Fix trial on `main`: `fix-ojs.diff` on OJS and `fix-omp.diff` on OMP,
  each applied, the walk and the control paths run (an offered
  recommendation through "Save for Later", kept after a reload, then
  "Submit Review" with another; a press review saved and submitted
  without one), reverted, and the control paths run again on the
  reverted code, with the same results.
- Branch tips. `main`: OJS 25efce403b, OMP 2b48ef97b1, lib/pkp
  fb33ebb1b7 (both). `stable-3_5_0`: OJS 398e14dd45, OMP 43679571f7,
  lib/pkp aa38b5c7bc. `stable-3_4_0`: OJS 86536a32bc, OMP bb23aba925,
  lib/pkp 762235e120. `stable-3_3_0`: OJS b33c96cb9b, OMP 4f6a0189ee,
  lib/pkp 486ca25dac.
- Code read on `main` and 3.5: `PKPReviewerReviewStep3Form`
  (`readInputData()`, `execute()`, `saveForLater()`),
  `PKPReviewerHandler::saveStep()`, OJS `ReviewerReviewStep3Form`,
  `FormValidator::getFieldValue()`, `FormValidatorCustom::isValid()`,
  `ReviewerRecommendation`'s scopes, `EntityDAO::getPrimaryDbProps()`,
  `PKPSchemaService::coerce()`, `DAO::convertToDB()`,
  `EditReview::rules()`, OMP
  `Application::hasCustomizableReviewerRecommendation()`; on 3.5
  `ReviewsMigration`.
- Code read on 3.4 and 3.3: the same `readUserVars()` of
  `recommendation`, `setRecommendation((int) …)` in `execute()` after
  `updateReviewStepAndSaveSubmission()` and in `saveForLater()`, the
  same `smallInteger` column and OJS's `isset()` check; OMP has no
  step-3 form of its own on either. On 3.3 `execute()` also creates
  the editors' notifications before the failing write.
- Introduced: `git blame` on the store in `saveForLater()` and
  `execute()` on `main` gives 15fbb33feb (pkp/pkp-lib#11390, 2025,
  which only made 0 store null) and c828084afc (pkp/pkp-lib#1660,
  2025, which renamed the field); OJS's query check is d559e53d89
  (pkp/pkp-lib#1660). On `stable-3_3_0` the unchecked
  `setRecommendation((int) $this->getData('recommendation'))` in
  `execute()` blames to 29df949036 (2013-08-14, "let review assignments
  store recommendations if they are provided"), and in `saveForLater()`
  to cb97145b09 (pkp/pkp-lib#5669, 2020). Nothing earlier was read.
- Upstream search (2026-11-30) of pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, issues and PRs, by symptom words, the classes and the
  foreign key's name. Read and not this fault: pkp/pkp-lib#11390 (the
  save-for-later required field), pkp/pkp-lib#11760 (how a refused
  submit shows its errors), pkp/pkp-lib#13653 (OMP's editor "Mark as
  Complete"), pkp/pkp-lib#13296 (a planned reviewer API).
- MySQL and MariaDB not checked. From the code, MySQL compares "abc"
  with a `bigint` as 0 rather than refusing it, so the journal's "abc"
  submit may be refused there rather than fail; the foreign key and
  the half-submitted review do not depend on the database.
- Unverified: the editor's view and email after a 3.5 journal review
  submitted with "abc" (recommendation stored as 0, which names no
  recommendation) were not walked; nor was "abc" on a 3.5 press, which
  the code stores as 0 without an error.
