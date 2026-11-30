# On a review form with a drop-down or radio question saved without options, both XML entries of "Download Review Form" open an "Error" window and no file

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: none (code; 3.4 has no review download)
  - 3.3: none (code; 3.3 has no review download)
- **Introduced** `pkp/pkp-lib#10226` for `pkp/pkp-lib#9873` · [d5d08a789a](https://github.com/pkp/pkp-lib/commit/d5d08a789a7d2a1b0defe13e643c500b828409b8) · 2024-07-01 · RobA (MrRob100)
- **Upstream** none found (2026-11-30); `pkp/pkp-lib#13606` (open) is another fault of the same lines (wrong radio and checkbox answers when the option keys have gaps)
- **Tracked in** U27 [A58](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a58)
- **Checked** 2026-11-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

The app fails on the server when anyone downloads, as XML, a review
made on a form that has a "Drop-down box" or "Radio buttons" question
saved with no "Response Options". The form editor saves such a
question with no warning, the reviewer meets it on step 3 with an
empty drop-down or with no radio button at all, and the review
submits. In the review's "Review Details" window, "Download Review
Form" › "Editor Form Shows All Review Sections (XML)" and "Author-Only
Sections Displayed (XML)" each open an "Error" window holding a
programming error message, and no file arrives, every time.

The two PDF entries of the same menu are no full way round. A form
whose questions are all radio buttons or checkboxes, left unanswered,
gives a PDF laid out as a review written without a form, with no
question in it. Any other form has a stored answer, because a text or
drop-down question always stores one: on 3.5 its PDFs then download
with the questions and answers, and on `main` they fail too, through a
separate fault of the PDF template.

A "Checkboxes" question saved with no options does not stop the XML
download, and neither does a question that has options and that the
reviewer left unanswered.

## Impact

- **Lost**: the XML copy of every review made on such a form (the
  review as a JATS file). Nothing stored is lost: the review reads on
  screen in Review Details.
- **Who**: everyone the export is open to (journal or press managers,
  site administrators, editors, section or series editors, assistants
  with access to the submission), on reviews made with a form that
  holds a drop-down or radio question saved with no options.
- **Way round**: none for the XML. On 3.5 the PDF entries give the
  review as a document when the form has a text or drop-down question;
  otherwise, and on `main`, a PDF comes only without the questions.
  For later reviews the manager can press "Copy" on the form's row,
  add the options in the copy and untick the original's "Active" box;
  the form in use cannot itself be edited.

Medium: the XML export fails every time on these reviews, with no way
round in that format, but only on a form whose manager saved a choice
question without options, and the review stays readable on screen. It
is not low, because the download does not get done.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`: OJS or OMP, the context
  `publicknowledge`.
- The dataset has no review form, so steps 1 to 4 make two, each with
  one question saved with no options, and steps 5 to 7 give them to two
  reviewers who submit.
- On OJS, submission 7, "Developing efficacy beliefs in the
  classroom": Aisla McCrae (`amccrae`) and Adela Gallego (`agallego`)
  have unanswered review requests, and Paul Hudson's review (no form)
  is completed. On OMP, submission 16, "A Designer's Log: Case Studies
  in Instructional Design": Al Zacharia (`alzacharia`) and Gonzalo
  Favio (`gfavio`) have unanswered requests, and Adela Gallego's review
  (no form) is completed.
- A working XML entry writes its file into the install's temporary
  files folder, which the dataset as loaded lacks. Without the folder
  the entry leads to a page reading "You are not authorized to access
  the requested resource." instead of a file (a separate fault, spec
  U27
  [A49](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a49)).
  The first review PDF download creates the folder, so step 9
  downloads one; an install that already has the folder can skip step
  9. The fault reported here shows the same "Error" window with or
  without the folder, because it stops the export before the file is
  written.

Steps (OJS; OMP in brackets):

1. Sign in as `dbarnes` (password `dbarnesdbarnes`). Open Settings ›
   Workflow › "Review" › "Review Forms", press "Create Review Form",
   type the Title "u27hk30a drop-down form" and press "Save".
2. On the form's row press "Edit", open the "Form Items" tab, press
   "Create New Item", type the Item "u27hk30a drop-down question",
   leave "Reviewers required to complete item" unticked and "Included
   in message to author" ticked (as the window opens), choose the Item
   type "Drop-down box", add nothing under "Response Options" and press
   "Save". Close the window.
3. Tick the row's "Active" box and press "OK".
4. Repeat steps 1 to 3 with the Title "u27hk30a radio form", the Item
   "u27hk30a radio question" and the Item type "Radio buttons (you can
   only choose one)".
5. Open the submission's workflow
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=7`,
   16 on OMP). On Aisla McCrae's [Al Zacharia's] row choose "Edit",
   choose "u27hk30a drop-down form" under "Review Form" and press "OK".
   On Adela Gallego's [Gonzalo Favio's] row do the same with
   "u27hk30a radio form".
6. Sign in as `amccrae` [`alzacharia`] and open the review
   (`/index.php/publicknowledge/en/reviewer/submission/7`, 16 on OMP).
   Press "Accept Review, Continue to Step #2" (tick the privacy box when
   it shows), then "Continue to Step #3". Under "u27hk30a drop-down
   question" the drop-down holds one empty choice. On OJS, choose
   "Accept Submission" under "Recommendation" [OMP: the step has no
   "Recommendation"]. Press "Submit Review", then "OK".
7. Do the same as `agallego` [`gfavio`]. "u27hk30a radio question" has
   no radio button under it.
8. Sign in as `dbarnes` and open the workflow of step 5.
9. Press "Read Review" on Paul Hudson's [Adela Gallego's] row, press
   "Download Review Form", pick "Editor Form Shows All Review Sections
   (PDF)" (the file downloads) and close the window.
10. Press "Read Review" on Aisla McCrae's [Al Zacharia's] row (the
    "Review Details" window opens; 3.5 heads it "Review:" and the title). Press
    "Download Review Form" and pick "Editor Form Shows All Review
    Sections (XML)".
11. Press "OK" on the window that opened, press "Download Review Form"
    and pick "Author-Only Sections Displayed (XML)", then "OK" again.
    Close the window.
12. Repeat steps 10 and 11 on Adela Gallego's [Gonzalo Favio's] row.

**Expected**: steps 10, 11 and 12 each download
`submission_review_7-<review id>.xml` [OMP:
`submission_review_16-<review id>.xml`], listing the question with an
empty answer, and the editor stays in Review Details. The review ids
are the last numbers of the export requests below.

**Observed**: each of the four presses opens a window headed "Error"
over Review Details, reading

```
array_key_exists(): Argument #2 ($array) must be of type array, null given
```

with an "OK" button, and no file arrives. Each press sends the export
request twice, because the page repeats a failed request once on its
own, and both answer 500 with that message:

```
GET /index.php/publicknowledge/api/v1/reviews/7/11/export-xml?authorFriendly=0   500
GET /index.php/publicknowledge/api/v1/reviews/7/11/export-xml?authorFriendly=1   500
GET /index.php/publicknowledge/api/v1/reviews/7/12/export-xml?authorFriendly=0   500
GET /index.php/publicknowledge/api/v1/reviews/7/12/export-xml?authorFriendly=1   500

{"error":"array_key_exists(): Argument #2 ($array) must be of type array, null given"}
```

At each request the server log records the error (PHP 8.3). For the
radio review (11 is the drop-down's, 12 the radio's) a warning comes
first, because that question has no stored answer:

```
PHP Warning: Undefined array key 2 in <install>/lib/pkp/api/v1/reviews/PKPReviewController.php on line 693
production.ERROR: array_key_exists(): Argument #2 ($array) must be of type array, null given {"exception":"[object] (TypeError(code: 0): array_key_exists(): Argument #2 ($array) must be of type array, null given at <install>/lib/pkp/api/v1/reviews/PKPReviewController.php:693)
```

"OK" returns to Review Details with its "Download Review Form" button.
OMP shows the same with `reviews/16/22` and `reviews/16/23`.

## Cause

`PKPReviewController::generateXML()` (lib/pkp
`api/v1/reviews/PKPReviewController.php`, lines 691 to 693) writes one
`custom-meta` per form question. For a radio or drop-down question it
looks the stored answer up in the question's options:

```php
} elseif (in_array($reviewFormElement->getElementType(), [ReviewFormElement::REVIEW_FORM_ELEMENT_TYPE_RADIO_BUTTONS, ReviewFormElement::REVIEW_FORM_ELEMENT_TYPE_DROP_DOWN_BOX])) {
    $possibleResponses = $reviewFormElement->getLocalizedPossibleResponses();
    $answer = array_key_exists($reviewFormResponses[$elementId], $possibleResponses) ? $possibleResponses[$reviewFormResponses[$elementId]] : '';
```

A choice question saved with no options has no `possibleResponses`
setting at all (`ReviewFormElementForm::execute()` stores what the
"Response Options" list holds and has no check that it holds
anything), so `getLocalizedPossibleResponses()` returns null.
`array_key_exists()` takes only an array as its second argument, so
PHP 8 throws a `TypeError`, the request ends in a 500, and the screen
shows its error window. The throw comes before `$xml->save()` (line
747), so the temporary files folder plays no part.

How it reaches the screens:

- Drop-down question: the empty choice posts an empty value, stored as
  the integer 0 (spec U27
  [A57](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a57)),
  and the lookup in a null fails (seen on screen).
- Radio question: there is no button, so nothing is posted or stored;
  reading the missing answer warns (`Undefined array key`) and the same
  lookup fails (seen on screen).
- Checkboxes: the checkbox branch uses `isset()` on the options and
  does not fail on null options; with no answer stored it warns
  (`foreach() argument must be of type array|object`) and the file
  still downloads (read in the code).
- The author-only file skips a question not "Included in message to
  author" before the lookup, so such a question does not fail it.

Reach, on `main` (read in the code unless marked):

- The reviewer's form `reviewFormResponse.tpl` loops over the null
  options and draws nothing (seen: an empty drop-down, no radio
  button).
- Review Details is built from `ReviewAssignmentController::getReview()`,
  which returns `ReviewResource`; its
  `getReviewFormElementPossibleResponses()` checks `is_array()`, and
  the window shows the question with no answer (seen). `EditReview`
  (the "Modify Review" validation) also checks `is_array()`,
  `SubmissionPeerReviewResource` uses `isset()`, and
  `Repository::formatReviewFormElementResponseForLogEntry()`, which
  writes the activity-log entry when an editor modifies a review,
  reads `?? null` and `?? []`.
- The PDF template `reviewDownload.tpl` loops over the null options in
  its checkbox and radio branches. Its drop-down branch indexes them
  directly (`$possibleResponsesDropdown[$reviewFormResponses[$elementId]]`),
  which PHP reads as null, not an error (the template manager mutes the
  warning while a template runs, `PKPTemplateManager.php:180`): on 3.5 both PDFs
  of the drop-down review downloaded, listing the question with no
  answer (seen). On `main` the template fails earlier, at its first
  comparison with a class constant named by the class's removed global
  name (spec U27
  [A55](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a55),
  its own report), whenever the review has any stored answer. So the
  PDF needs no guard in this fix; A55's fix makes it download.
- `ReviewerComments::getAllReviewerComments()` (the reviews added to a
  decision email) calls `ksort()` on the options of a radio or
  checkbox question, which would fail the same way on null. It skips a
  question with no stored answer, and a radio or checkbox question with
  no options never has a stored answer, since the reviewer has nothing
  to tick; no screen reaches it.
- A drop-down that has options and that the reviewer left on its empty
  choice is stored as 0, the first option's key, and exports as that
  option. That is A57's fault, in its own report, and this fix leaves
  it as it is.

## Proposed fix

Read a missing answer as null and missing options as an empty list in
`generateXML()`, as
`Repository::formatReviewFormElementResponseForLogEntry()` does for the
same data (`?? null`, `?? []`), so an unanswered or option-less
question exports an empty `meta-value`. The diff below is abridged
(the `elseif` line is shortened); the linked
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-choice-no-options-xml-error-window/fix.diff)
is complete:

```diff
                 $elementId = $reviewFormElement->getId();
+                $response = $reviewFormResponses[$elementId] ?? null;
+                $possibleResponses = $reviewFormElement->getLocalizedPossibleResponses() ?? [];
                 if ($reviewFormElement->getElementType() == ReviewFormElement::REVIEW_FORM_ELEMENT_TYPE_CHECKBOXES) {
                     $results = [];
-                    foreach ($reviewFormResponses[$elementId] as $index) {
-                        if (isset($reviewFormElement->getLocalizedPossibleResponses()[$index])) {
-                            $results[] = $reviewFormElement->getLocalizedPossibleResponses()[$index];
+                    foreach ((array) $response as $index) {
+                        if (isset($possibleResponses[$index])) {
+                            $results[] = $possibleResponses[$index];
                         }
                     }
                     $answer = implode(', ', $results);
                 } elseif (in_array(…RADIO_BUTTONS, …DROP_DOWN_BOX])) {
-                    $possibleResponses = $reviewFormElement->getLocalizedPossibleResponses();
-                    $answer = array_key_exists($reviewFormResponses[$elementId], $possibleResponses) ? $possibleResponses[$reviewFormResponses[$elementId]] : '';
+                    $answer = $response !== null && isset($possibleResponses[$response]) ? $possibleResponses[$response] : '';
                 } else {
-                    $answer = $reviewFormResponses[$elementId];
+                    $answer = (string) $response;
                 }
```

The same lines also stop the PHP warnings that every unanswered
checkbox, radio or text question writes to the log today.

Tried on `main` in OJS and OMP, on a freshly loaded dataset: steps 10
to 12 each downloaded the review's XML file, listing the question with
an empty `meta-value`, the editor stayed in Review Details, and the
server log stayed empty. To check that it reaches no further, the same
two forms were made with two options per question and the reviewers
chose the second: with the fix in and out, all four XML files
downloaded the same size and read that option under the question.

**Alternatives**:

- Refuse, in the form editor, to save a "Drop-down box", "Radio
  buttons" or "Checkboxes" question with no option. New questions would
  no longer reach this state, and reviewers would no longer meet an
  empty drop-down, but every form already saved that way would still
  fail its XML. It is a product decision for the form editor, so it
  could go with this fix but cannot replace it.
- Guard only the `array_key_exists()` call with `is_array()`. It stops
  the crash and leaves the missing-answer warnings in the same lines.

**What goes with it**:

- `ReviewerComments::getAllReviewerComments()` could take the same
  `?? []` before its `ksort()`; no screen reaches it today.
- `pkp/pkp-lib#13606` changes the same lookup (it maps stored positions
  to option keys); whichever of the two changes merges second must keep
  the other's lines.
- Backport: the diff applies to `stable-3_5_0` as written.
- Test: a unit test of `generateXML()` with a radio and a drop-down
  question without options, answered and not, or an end-to-end test
  that downloads both XML entries of such a review.

A proposal. Small: a few lines in one method, tried, plus the test.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-choice-no-options-xml-error-window/walk.js)
  with its helpers in `lib.js` beside it. It takes steps 1 to 12 on an
  install freshly loaded with the default dataset, records each screen,
  the export requests and their answers, the "Error" window's text and
  the server log at each press, and reads the stored options and
  answers afterwards. Run it, after a reset of the install to the
  dataset, with
  `PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/review-form-choice-no-options-xml-error-window/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `MODE=nb` runs alone
  the check that the fix reaches no further (the same forms with two
  options per question, the reviewers choosing the second). `MODE=pdf`,
  run right after the steps with no reset, downloads both PDF entries
  of the two form reviews and reads their text. The fix trial applied
  the diff with
  `node bin/try-fix.js apply shared/playwright/checks/issues/review-form-choice-no-options-xml-error-window/fix.diff ojs omp`,
  then ran a reset and the walk, a reset and `MODE=nb`, then `revert`
  with the same arguments, a reset and `MODE=nb` again.
- Walks: pkp/datasets 3e8b70c4, PostgreSQL. `main` gave the Observed
  above on both apps; its only server errors were the eight export
  requests per app. 3.5 gave the same on both apps, and its `MODE=pdf`
  run downloaded all four PDFs per app: the drop-down review's listed
  "u27hk30a drop-down question" with no answer and the recommendation;
  the radio review's read "Reviewer Comments For author and editor
  None" with no question. The database read after the walk on `main`
  showed both questions with no `possibleResponses` setting, the
  drop-down review's answer stored as `int` 0 and no answer stored for
  the radio review. MySQL was not checked; the fault is a PHP type
  error, not a query.
- Not walked: Checkboxes with no option and a radio question beside
  other questions (read in the code, above); the Section or Series
  editor and the assistant downloading (the route and the failing lines
  are the same); the PDFs of these reviews on `main`, which an earlier
  check walked on a scratch journal and press on 2026-11-27 (the
  drop-down form's failed, the radio form's downloaded laid out as a
  free-form review's; spec U27 footnote
  [f-a58](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#fn-a58)).
  The copy-and-deactivate way round is read in the code
  (`ReviewFormGridRow` offers "Copy" on a form in use;
  `deactivateReviewForm()` has no in-use check) and in the spec's U29
  rules, not walked here.
- Tips walked or read: OJS `main` 25efce403b and OMP `main` 2b48ef97b,
  both with lib/pkp fb33ebb1b7 and ui-library e005c8fa; OJS
  `stable-3_5_0` 398e14dd45 and OMP `stable-3_5_0` 43679571f, both
  with lib/pkp aa38b5c7bc and ui-library 2174c7e2; lib/pkp
  `stable-3_4_0` 762235e120 and `stable-3_3_0` 486ca25dac.
- 3.5 code (lib/pkp `stable-3_5_0`): `generateXML()` has the same
  lookup (lines 612 to 614) and `ReviewFormElementForm::execute()` the
  same save; d5d08a789a is on the branch and in every 3.5 release tag
  from `3_5_0-0` to `3_5_0-6`.
- 3.4 and 3.3 code (lib/pkp `origin/stable-3_4_0`,
  `origin/stable-3_3_0`): no `generateXML()`, no export route in
  `api/v1/reviews/`; the review XML download does not exist there.
- Introduced: `git blame` on lines 691 to 693 gives d5d08a789a
  ("download review label added", RobA, 2024-07-01), which wrote
  `generateXML()`; `git log -L` on the lines finds no earlier commit.
  The commit is part of `pkp/pkp-lib#10226` ("Download reviews from
  modal"), for `pkp/pkp-lib#9873` ("Download reviews").
- Upstream search (2026-11-30), pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by symptom words (review form XML export error,
  drop-down or radio buttons with no options, "Download Review Form")
  and by `PKPReviewController`, `generateXML`, `export-xml`,
  `getLocalizedPossibleResponses`, `possibleResponses` and
  `array_key_exists`: `pkp/pkp-lib#13606` (open) is wrong answers from
  option positions in the same lookup; `pkp/pkp-lib#11896` (closed) is
  options left blank in another language; `pkp/pkp-lib#7954` (closed)
  a failure adding options in the form editor; none is this fault.
