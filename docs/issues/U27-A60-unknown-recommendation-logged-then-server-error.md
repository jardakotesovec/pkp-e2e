# Editor's unknown reviewer recommendation is logged as set, then fails on the server

- **Severity** low
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** commit pushed without a PR, for `pkp/pkp-lib#1178` · [c7ddcbe9cd](https://github.com/pkp/ojs/commit/c7ddcbe9cd3772461297644a7e6999b5149a9246) · 2016-04-14 · Bozana Bokan (bozana)
- **Upstream** none found (2026-11-30)
- **Tracked in** U27 [A60](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a60)
- **Checked** 2026-11-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An editor's request sets a reviewer's recommendation to a number the
journal does not have, and the server answers with an error (HTTP 500).
Before it fails, the submission's Activity Log has already recorded
that the editor set the recommendation on the reviewer's behalf.
Nothing is stored, so the log reports a change that never happened.

A value that is not a number behaves differently on each version:

- On `main` it fails on the server too, and adds no log row.
- On 3.5 it does not fail. It erases the review's recommendation, marks
  the review complete, and adds the same log row, which names no
  recommendation.
- On 3.4 and 3.3 (read in the code) it fails on the server after
  writing the log row, as an unknown number does, and erases nothing.

This is the request the Reviewers table's "Read Review" window posts
on 3.5 and older, where the window lists only valid recommendations.
On `main` that window is gone and no screen posts the request, but the
app still answers it. So an editor meets this only with a request
built by hand. A press handles the same request without a
recommendation and only marks the review complete.

## Impact

- **Lost**: an accurate Activity Log, since a row records a
  recommendation change that was not made. On 3.5, a non-numeric value
  also loses the reviewer's recommendation, and no row says it was
  erased.
- **Who**: OJS editors (and, in the code, assistants with access to
  the review stage, whom the row then calls "the editor"), only with a
  hand-built request.
- **Way round**: none is needed in ordinary use, because every screen
  offers only valid recommendations.

Low: no screen reaches it, and on `main` the only wrong record is a
log row. It would be medium if a screen sent such values.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for OJS `main`, the journal
  `publicknowledge`. Nothing needs to be set up beyond it.
- Submission 7, "Developing efficacy beliefs in the classroom", in
  Review, round 1, with Paul Hudson's review completed ("Decline
  Submission").

Steps:

1. Sign in as `dbarnes` (password `dbarnesdbarnes`).
2. Open "Developing efficacy beliefs in the classroom"
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=7`).
   In "Reviewers", press "Read Review" on Paul Hudson's row. On `main`
   the button opens the "Review Details" window [3.5: the older window
   titled "Review: …"]. It reads "Recommendation: Decline Submission".
   Press "Cancel".
3. Press the header's "Activity Log". Its newest row reads "The round 1
   review assigned to Paul Hudson for submission 7 has been completed."
   Close it.
4. Open the browser's developer console and paste this, with VALUE
   `99999`, a recommendation number the journal does not have [3.5:
   FIELD `recommendation`, the field 3.5's "Read Review" window posts]:

   ```js
   (async () => {
     const SUBMISSION = 7, REVIEWER = 'Paul Hudson';
     const FIELD = 'reviewerRecommendationId';   // 3.5: 'recommendation'
     const VALUE = '99999';                      // step 6: 'abc'
     const api = pkp.context.apiBaseUrl.replace(/\/$/, '');
     const sub = await (await fetch(`${api}/submissions/${SUBMISSION}`)).json();
     const ra = sub.reviewAssignments.find((r) => r.reviewerFullName === REVIEWER);
     const round = sub.reviewRounds.find((r) => r.id === ra.roundId);
     const url = `${api.replace(/\/api\/v1$/, '')}/$$$call$$$/grid/users/reviewer/reviewer-grid/review-read`
       + `?submissionId=${SUBMISSION}&reviewAssignmentId=${ra.id}&stageId=${round.stageId}&reviewRoundId=${round.id}`;
     const body = new URLSearchParams({csrfToken: pkp.currentUser.csrfToken, [FIELD]: VALUE});
     const r = await fetch(url, {method: 'POST', body});
     console.log(r.status, (await r.text()).slice(0, 300));
   })();
   ```

5. Reload the page. Read Paul Hudson's row and his "Read Review"
   window, then the "Activity Log".
6. Paste the snippet again with VALUE `abc`, and reload as in step 5.

Press control (OMP `main`, the same dataset): sign in as `dbarnes`,
open submission 16, "A Designer's Log: Case Studies in Instructional
Design", and run steps 4 to 6 with `SUBMISSION = 16` and
`REVIEWER = 'Adela Gallego'` (FIELD unchanged; a press ignores it).

**Expected**: both requests are refused, or the value is ignored,
without a server error. The review keeps "Decline Submission", and the
Activity Log gains no row about the recommendation.

**Observed** (`main`): both requests answer `500` with an empty body.
Step 4's server log, PHP 8.3:

```
PHP Fatal error: Uncaught PDOException: SQLSTATE[23503]: Foreign key violation: 7 ERROR: insert or update on table "review_assignments" violates foreign key constraint "review_assignments_reviewer_recommendation_id_foreign"
```

Step 6's:

```
PHP Fatal error: Uncaught TypeError: PKP\submission\reviewAssignment\ReviewAssignment::setReviewerRecommendationId(): Argument #1 ($reviewerRecommendationId) must be of type int, string given, called in …/controllers/grid/users/reviewer/ReviewerGridHandler.php on line 41
```

After step 5 the row and the window still read "Decline Submission",
but the Activity Log has a new top row:

> The recommendation for the round 1 review of submission 7 has been
> set by the editor, Daniel Barnes, on behalf of the reviewer, Paul
> Hudson.

Step 6 adds no row.

**Observed** (3.5): step 4 answers `500` after logging the same row:

```
PHP Fatal error: Uncaught PDOException: SQLSTATE[22003]: Numeric value out of range: 7 ERROR: value "99999" is out of range for type smallint
```

Step 6 answers `200`. The row then reads "Complete" with "Thank
Reviewer" and "Revert Decision" and shows no recommendation; the stored
recommendation is `0` (none). The Activity Log has a second row with
the same text as step 4's.

Control: on the press both requests answer `200`, the value is
ignored, and the review is marked complete, which is the shared
request's purpose.

## Cause

OJS overrides the grid's `reviewRead()` operation to let an editor set
the recommendation on the reviewer's behalf
(`controllers/grid/users/reviewer/ReviewerGridHandler.php`, `reviewRead()`,
lines 32 to 66 on `main`). It takes `reviewerRecommendationId` from the
request as it comes (line 38), puts it on the review assignment
unchecked (line 41), and writes the "set by proxy" event to the log
(line 63). Only after that does it call
`PKPReviewerGridHandler::reviewRead()`, which stores the assignment.
So a value the database or the setter refuses fails after the log row
is written, and nothing checks that the value is one of the journal's
recommendations.

The two failures on `main` come from pkp/pkp-lib#1660, which made
recommendations per-journal rows: the setter now takes an `int` (the
TypeError) and the column is a foreign key (the violation). On 3.5 and
older the column is a `smallint` and the setter is untyped, so 99999
overflows the column. A non-number then depends on the store: 3.5
stores "abc" as `0` (walked), while 3.4's and 3.3's
`ReviewAssignmentDAO` binds the raw value, which PostgreSQL refuses
(code).

Since pkp/pkp-lib#13156 (2026-08-27) replaced the "Read Review" window
with the Review Details windows, no screen on `main` posts to
`review-read`. Their "Modify Review" saves through `EditReview`
(`lib/pkp/api/v1/submissions/reviewAssignments/formRequests/EditReview.php`),
which requires an integer that exists among the journal's active
recommendations or is the review's own, and logs each changed part.
The OJS commit of that change removed `readReview.tpl` but left this
override.

Reach:

- OMP's `ReviewerGridHandler` is empty and OPS has no review stage.
- The reviewer's "Submit Review" checks the recommendation against the
  journal's (OJS `classes/submission/reviewer/form/ReviewerReviewStep3Form.php`,
  lines 34 to 43, a `FormValidatorCustom` on
  `ReviewerRecommendation::query()->withContextId()`), and so does
  "Modify Review" (`EditReview`); both refuse an unknown value (read in
  the code; "Modify Review" also tried on screen).
- Stored data: on `main` a failed request leaves only the false log
  row. On 3.5 a non-numeric value leaves a review with no
  recommendation (walked).

## Proposed fix

A proposal: on `main`, delete OJS's `ReviewerGridHandler::reviewRead()`
override, leaving the class empty like OMP's
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/unknown-recommendation-logged-then-server-error/fix.diff)):

```diff
 class ReviewerGridHandler extends PKPReviewerGridHandler
 {
-    /**
-     * @copydoc PKPReviewerGridHandler::reviewRead()
-     */
-    public function reviewRead($args, $request)
-    {
-        …
-    }
 }
```

Six of the seven `use` lines go with it; only
`PKP\controllers\grid\users\reviewer\PKPReviewerGridHandler` stays.
Recording a recommendation for the reviewer now lives in "Modify
Review", which validates the value and logs the change, so the
override is only an unchecked second path to the same column, kept
after the window that used it was removed.

Tried on `main`, OJS: with the fix in, both requests of the Steps
answer `200`, "Decline Submission" stays, no "set by the editor" row
is logged, and the review is marked complete ("Editor Daniel Barnes
has confirmed a review …"), as on a press. As a check that nothing
else moved, "Modify Review" changing the recommendation to "Accept
Submission" saved and logged "The following was modified in this
review: Reviewer Recommendation." the same way with the fix in and
out.

**Alternatives**:

- Keep the override but validate the value the way `EditReview` does:
  keeps a write path no screen uses, and a second copy of the rule to
  keep in step.
- Remove the whole legacy `reviewRead` operation from
  `PKPReviewerGridHandler`: the larger clean-up the rework left (its
  role lists, the author's denied operations), better taken with the
  grid's other unused operations.

**What goes with it**:

- 3.5, 3.4 and 3.3: the "Read Review" window still posts this request
  there, so a backport keeps the override and changes it in two ways.
  First, cast the value to `int` and accept it only when it is a key of
  `ReviewAssignment::getReviewerRecommendationOptions()` other than the
  empty "Choose One" key (on those lines recommendations are app-wide
  constants). Second, write the log row only once the value has been
  stored. Calling `parent::reviewRead()` first is not enough: the
  parent can decline the request and return `JSONMessage(false)`
  without throwing, so the override must judge from the parent's
  outcome (for example, re-read the assignment and log only when its
  recommendation changed).
- No data repair: on `main` the only trace is a log row. Reviews on 3.5
  whose recommendation was wiped this way cannot be told apart from
  reviews with none.
- The guard: an e2e check that sends the Steps' request and expects no
  server error and no log row.

Small: one method deleted in one OJS file, with one e2e check.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/unknown-recommendation-logged-then-server-error/walk.js),
  helpers in `lib.js` beside it. It signs in as `dbarnes`, reads the
  row, the "Read Review" window and the "Activity Log", runs the Steps'
  console snippet unchanged in the page (99999, then "abc"), and
  reads all three again after each, with the server log and the stored
  row. `MODE=nb` is the fix trial's "Modify Review" check. Run on an
  install freshly loaded with the default dataset:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/unknown-recommendation-logged-then-server-error/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Walked 2026-11-30 on OJS and OMP, `main` and `stable-3_5_0`, each
  install freshly loaded with the default dataset (pkp/datasets
  3e8b70c4), PostgreSQL, PHP 8.3. Tips:
  OJS `main` 25efce403b (lib/pkp fb33ebb1b7, lib/ui-library e005c8fa),
  OMP `main` 2b48ef97b (lib/pkp fb33ebb1b7); OJS `stable-3_5_0`
  398e14dd45 (lib/pkp aa38b5c7bc, lib/ui-library 2174c7e2), OMP
  `stable-3_5_0` 43679571f (lib/pkp aa38b5c7bc).
- Where the walk differed from the Steps: the script ran the snippet
  through Playwright rather than the console. On `main` OMP it missed
  the "Activity Log" after the sends; the stored log held no "set by
  proxy" row. On 3.5 OMP the on-screen log showed only "Editor Daniel
  Barnes has confirmed a review".
- Fix trial, `main`, OJS: `node bin/try-fix.js apply …/fix.diff ojs`,
  the walk, then `MODE=nb` with the fix in and again after `revert`.
- 3.5 code (`stable-3_5_0`): the same override reads `recommendation`
  and calls the untyped `setRecommendation()`; `review_assignments.recommendation`
  is `smallInteger` (`lib/pkp/classes/migration/install/ReviewsMigration.php`
  line 61); `readReview.tpl` posts the `recommendation` select of
  `templates/reviewer/review/reviewerRecommendations.tpl`.
- 3.4 and 3.3 code (`git show upstream/stable-3_4_0:…` at 86536a32bc
  and `upstream/stable-3_3_0:…` at b33c96cb9b; lib/pkp
  `origin/stable-3_4_0` 762235e120, `origin/stable-3_3_0` 486ca25dac):
  the same override, logging before `parent::reviewRead()`; the column
  is `smallInteger`, and `ReviewAssignmentDAO::updateObject()` binds
  `getRecommendation()` uncast (3.4 line 469, 3.3 line 402), so on
  PostgreSQL 99999 and "abc" both fail after the log row and nothing
  is stored. Not walked.
- Introduced: `git blame` on lines 38 to 41 points at d559e53d89f
  (pkp/pkp-lib#1660, 2025-03-21, Touhidur Rahman), which only renamed
  the field and the setter; `git log -L` reaches c7ddcbe9cd, which
  added the override with the raw value and the log before the store.
  The commit has no PR (GitHub's `commits/…/pulls` is empty, and the
  first merge after it is an unrelated PR).
- Upstream search (pkp/pkp-lib, pkp/ojs, pkp/ui-library; the symptom's
  words, `reviewRead`, `reviewRecommendationSetByProxy`,
  `setReviewerRecommendationId`, the foreign key's name):
  `pkp/pkp-lib#9194` (an undefined constant in the same method, OJS
  3.3, closed) and `pkp/pkp-lib#8005` (no log of an editor's change)
  are other faults.
- MySQL not checked. On `main` the TypeError and the foreign key fail
  on any database. On 3.5 and older the outcome rests on the
  `smallint` column: MySQL 8.0 in strict mode would refuse 99999 and
  "abc" as PostgreSQL does, and without strict mode might store a
  clipped or zero value. Unverified.
- Assistants: the grid's constructor gives `reviewRead` to
  `ROLE_ID_ASSISTANT` too (lib/pkp `PKPReviewerGridHandler.php` lines
  106 to 123 on `main`); read in the code, not walked.
