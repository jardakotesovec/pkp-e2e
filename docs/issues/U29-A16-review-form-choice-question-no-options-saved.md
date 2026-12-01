# A review form's choice question saves with no answer options: reviewers get nothing to pick, and a required one blocks the review

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: OJS, OMP (code)
- **Introduced** not traced; present since at least [1db7507965](https://github.com/pkp/pkp-lib/commit/1db7507965de6dad8f7a82b493857bfcde9faffb) (2014-03-21)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U29 [A16](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a16)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A journal or press manager can save a "Radio buttons", "Drop-down box"
or "Checkboxes" question on a review form with no "Response Options":
the window says "Your changes have been saved." and nothing warns. A
reviewer given the form finds the question with no radio button, no
tick box, or a drop-down holding one blank entry.

Left optional, the question cannot be answered and the review is
submitted without it. Marked "Reviewers required to complete item", it
can never be answered: every "Submit Review" is refused, and the
reviewer has no way to complete the review.

## Impact

- **Lost**: no stored data. An optional question's answer is never
  collected. A required question blocks the review until an editor
  moves the reviewer to another form. Nothing tells the editor: the
  reviewer sees only "Please fill in required fields." with no mark on
  any question, and the review stays "not submitted" until the
  reviewer writes to the editor or the due date passes.
- **Who**: reviewers on a journal or press whose form holds such a
  question. The item window marks only "Item" and "Item type" as
  required, so the save goes through whenever "Save" is pressed before
  the options are added. It also goes through after a refused save
  drops the options still listed (spec U29
  [A17](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a17)),
  and when an existing text question is changed to a choice type.
- **Way round**: on the reviewer's row in the workflow, an editor
  presses "Edit" and, under "Review Form", chooses another form or
  "None / Free Form Review". This is offered while the review is not
  submitted, and the reviewer starts the new form unanswered. A form
  already in use cannot be edited, so for later reviewers the manager
  copies it, adds the options to the copy, makes the copy active and
  the original inactive.

Medium: a required question blocks a review, a core task, and the save
that caused it is silent. It takes a choice question saved without
options, and an editor can move the reviewer to another form. It would
be high if managers commonly saved questions this way.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`: OJS or OMP, the context
  `publicknowledge`. The dataset has no review form, so steps 1 to 5
  make one.
- On OJS, submission 12, "Sodium butyrate improves growth performance
  of weaned piglets during the first period after weaning" (review
  round 1): Julie Janssen (`jjanssen`) has an unanswered review request.
  On OMP, submission 17, "Open Development: Networked Innovations in
  International Development" (internal review round 1): Julie Janssen
  likewise.

Steps (OJS; OMP in brackets):

1. Sign in as `dbarnes` (password `dbarnesdbarnes`). Open Settings ›
   Workflow › "Review" › "Review Forms", press "Create Review Form",
   type the Title "ir1201k choice form" and press "Save".
2. On the form's row press "Edit", open "Form Items" and press "Create
   New Item". Type the Item "ir1201k radio question", tick "Reviewers
   required to complete item", choose the Item type "Radio buttons (you
   can only choose one)", add nothing under "Response Options" and press
   "Save".
3. Press "Create New Item" again: Item "ir1201k drop-down question",
   Item type "Drop-down box", the "required" box left unticked, nothing
   under "Response Options", "Save".
4. The same with the Item "ir1201k checkboxes question" and the Item
   type "Checkboxes (you can choose one or more)".
5. On the "ir1201k radio question" row press "Edit" and look under
   "Response Options". Close the item window and the form's window,
   tick the form row's "Active" box and press "OK".
6. Open the submission's workflow
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=12`,
   17 on OMP). On Julie Janssen's row choose "Edit", choose "ir1201k
   choice form" under "Review Form" and press "OK".
7. Sign in as `jjanssen` and open the review
   (`/index.php/publicknowledge/en/reviewer/submission/12`, 17 on OMP).
   Press "Accept Review, Continue to Step #2" (tick the privacy box when
   it shows), then "Continue to Step #3".
8. On OJS choose "Accept Submission" under "Recommendation" [OMP: the
   step has no "Recommendation"]. Press "Submit Review", then "OK".
9. Reload the page and repeat step 8.

**Expected**: steps 2, 3 and 4 each refuse the save and keep the window
open, saying the question needs at least one response option.

**Observed**: steps 2, 3 and 4 each close the window with "Your changes
have been saved." and list the item under "Form Items". In step 5,
"Response Options" lists no row. In step 7, "ir1201k radio question" is
marked "*" and has no radio button under it, "ir1201k drop-down
question" is a drop-down whose only entry is blank, and "ir1201k
checkboxes question" has no tick box. In step 8, after "OK", step 3
stays and the page shows:

```
Errors occurred processing this form
Please fill in required fields.
```

No question is marked. A few seconds later both lines are gone again,
and on OJS "Recommendation" reads "Choose One" again. On OMP the second
line reads
`##reviewer.submission.reviewFormResponse.form.responseRequired##`
instead: that is a separate fault, a text the press lacks, already
filed as
[pkp-e2e#601](https://github.com/jardakotesovec/pkp-e2e/issues/601),
and the fix here does not cover it. In step 9 the review opens on "3.
Download & Review", not submitted, and the second submit is refused the
same way. No request failed and the server logged no error.

## Cause

`ReviewFormElementForm` (lib/pkp
`controllers/grid/settings/reviewForms/form/ReviewFormElementForm.php`)
validates only the question (`questionRequired`, line 54) and the item
type (`elementTypeRequired`, line 55). Nothing checks the "Response
Options" list for the three types that need it
(`ReviewFormElement::getMultipleResponsesElementTypes()`). So
`execute()` (lines 152 to 155) unpacks whatever the list posted, an
empty list included, and stores the item with no `possibleResponses`
setting at all.

How it reaches the reviewer (main and 3.5 seen on screen unless
marked):

- `templates/reviewer/review/reviewFormResponse.tpl` loops over the
  null options: no radio button, no tick box, and a `select` with only
  its empty default entry.
- A required radio or checkboxes question posts nothing, and
  `PKPReviewerReviewStep3Form`'s `FormValidatorCustom` on
  `reviewFormResponses` refuses the submit, every time. A required
  drop-down carries the browser's `required` attribute on main and 3.5,
  so the browser stops the submit before it is sent (code). On 3.4 and
  3.3 the attribute is not there, and the same server check refuses it
  (code).
- An optional question with no options is never answered. The required
  check does not look at it, so the review submits (code).
- Downstream, a review made on such a form fails its XML download in
  Review Details when the question is a drop-down or radio question.
  That has its own report, spec U27
  [A58](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U27-reviewer-assignment-and-management.md#a58),
  which makes the export accept the forms already stored this way.
- The item window is the only writer of this state (code). The form
  list's "Copy" copies items as they are, options or none. No REST
  endpoint, import or upgrade writes `possibleResponses`.

## Proposed fix

Refuse the save in `ReviewFormElementForm` with a `FormValidatorCustom`
beside the two existing checks. For a choice type, the options the item
would hold after the save must include at least one non-empty text in
the context's primary language. "After the save" means the stored
options with the posted list's additions, edits and deletions applied.
The unpacking that `execute()` already does moves into one helper,
which both the check and `execute()` call. The
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-choice-question-no-options-saved/fix.diff),
against the app root and the same for OJS and OMP, abridged (the
helper's doc comment and the `.po` hunk are left out here):

```diff
         $this->addCheck(new \PKP\form\validation\FormValidator($this, 'elementType', 'required', 'manager.reviewFormElements.form.elementTypeRequired'));
+        $this->addCheck(new \PKP\form\validation\FormValidatorCustom($this, 'possibleResponses', 'required', 'manager.reviewFormElements.form.possibleResponsesRequired', function () {
+            if (!in_array($this->getData('elementType'), (new ReviewFormElement())->getMultipleResponsesElementTypes())) {
+                return true;
+            }
+            $primaryLocale = Application::get()->getRequest()->getContext()->getPrimaryLocale();
+            foreach ((array) ($this->getProcessedPossibleResponses()[$primaryLocale] ?? []) as $response) {
+                if (trim((string) $response) !== '') {
+                    return true;
+                }
+            }
+            return false;
+        }));
@@ execute()
         if (in_array($this->getData('elementType'), $reviewFormElement->getMultipleResponsesElementTypes())) {
-            $this->setData('possibleResponsesProcessed', $reviewFormElement->getPossibleResponses(null));
-            ListbuilderHandler::unpack($request, $this->getData('possibleResponses'), $this->deleteEntry(...), $this->insertEntry(...), $this->updateEntry(...));
-            $reviewFormElement->setPossibleResponses($this->getData('possibleResponsesProcessed'), null);
+            $reviewFormElement->setPossibleResponses($this->getProcessedPossibleResponses(), null);
@@
+    protected function getProcessedPossibleResponses(): array
+    {
+        $request = Application::get()->getRequest();
+        $reviewFormElementDao = DAORegistry::getDAO('ReviewFormElementDAO'); /** @var ReviewFormElementDAO $reviewFormElementDao */
+        $reviewFormElement = $this->reviewFormElementId ? $reviewFormElementDao->getById($this->reviewFormElementId, $this->reviewFormId) : null;
+        $this->setData('possibleResponsesProcessed', $reviewFormElement?->getPossibleResponses(null));
+        ListbuilderHandler::unpack($request, $this->getData('possibleResponses'), $this->deleteEntry(...), $this->insertEntry(...), $this->updateEntry(...));
+        return (array) $this->getData('possibleResponsesProcessed');
+    }
```

The new English text,
`manager.reviewFormElements.form.possibleResponsesRequired`, reads "At
least one response option in the primary language is required for
this item type." A failed check refuses the save and shows its message
as a page notice, as `questionRequired` does today.

Why it is built this way:

- **The stored options count, not only the posted ones.** When an
  existing item is saved with its options untouched, the list posts no
  rows, and the item must still save.
- **Unpacking twice is safe.** The helper starts from the options read
  from the database on each call, so the check and `execute()` each
  rebuild the same list from the same post. Nothing is written until
  `execute()`.
- **The primary language, not any language.** The question itself is
  required in the primary language (`FormValidatorLocale` on
  `question`), and the primary language is the one a reviewer
  reads when their own language has no options stored at all. The reviewer's own
  language cannot be required, since it is not known when the form is
  saved. A language whose options are all left empty still shows blank
  choices to its readers; that is a translation gap of its own
  (`pkp/pkp-lib#11896`, closed), which this fix does not change.

Tried on `main` in OJS and OMP, on a freshly loaded dataset:

- With the fix, steps 2, 3 and 4 each kept the window open with the
  page notice above, and nothing was stored.
- The fix refuses nothing valid. Two questions were saved: a required
  radio question with the options "Yes" and "No", and a "Single line
  text box" with no options. Then only the radio question's text was
  changed and saved again, and it kept both options. The reviewer
  picked "Yes" and the review was submitted. All of this went the same
  way with and without the fix.

**Alternatives**:

- A check in the window's script only: the server would still accept
  an empty list from any other client. The legacy form's other checks
  are all server-side.
- Guard the reviewer's side instead, by skipping the required check for
  a question with no options: the review could then be submitted, but
  the question would still reach reviewers empty and its answer would
  still be missing.

**What goes with it**:

- Forms already saved this way are not repaired, since no options can
  be invented for them. A form not yet in use can be fixed by editing
  the question and adding options; with the fix, that save requires
  them. A form in use still needs the copy described under Way round.
- A17's refused-save path: after a save is refused for an empty "Item",
  the options still on screen are not posted again. With this fix the
  next save is refused with the new message instead of being stored
  empty, but the manager still has to add the options again until
  A17's own fix lands.
- The diff changes other lines of the same file than the fix for spec
  U29
  [A5](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a5),
  the warning on a change to a text type. The two were not tried
  together.
- Backport: the file is the same on `stable-3_5_0`. On `stable-3_4_0`
  the helper passes `[$this, 'deleteEntry']`-style callables, as that
  branch's `execute()` does. `stable-3_3_0` needs those callables too,
  and a plain null check in place of `?->`, since 3.3 also runs on
  PHP 7.
- Guard: an end-to-end test in the review forms suite that saves a
  choice question with no options and expects the refusal (a
  **Planned** item in spec U29).

Small, and tried: one check and one helper in one pkp-lib class, and
one English string. This is a proposal; the team decides.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-choice-question-no-options-saved/walk.js),
  with its helpers in `lib.js` beside it. It takes steps 1 to 8 on an
  install freshly loaded with the default dataset. It records each
  screen, each item save's answer and notice, what each question offers
  on step 3, the submit's answer, and the step's messages, read every
  half second for five seconds after the submit. Then it reads the
  stored items and the assignment from the database. A second mode
  takes step 9 on the same install. A third mode saves the two valid
  questions described under "Tried on `main`".
- Walks on pkp/datasets 45d4a191, PostgreSQL: `main` and
  `stable-3_5_0` gave the Observed on OJS and OMP. The items were
  stored with no `possibleResponses` row, and the assignment stayed at
  step 3, not completed.
- Tips: `main` OJS
  [36e281175d](https://github.com/pkp/ojs/commit/36e281175d624b98a653556e5aad53d4ef41dc97),
  OMP [627e182738](https://github.com/pkp/omp/commit/627e1827389ccee05a2855a70bbefb783945dce6),
  pkp-lib
  [3e56836292](https://github.com/pkp/pkp-lib/commit/3e568362925f331bb66681f00c333696b3e08883);
  `stable-3_5_0` OJS
  [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7),
  OMP [ba09404403](https://github.com/pkp/omp/commit/ba09404403ce2e0fe1c3435cbf380b983bcb5451),
  pkp-lib
  [c0a2734ef7](https://github.com/pkp/pkp-lib/commit/c0a2734ef77322165a1ccebd2aa28ddcc718662a);
  pkp-lib `stable-3_4_0`
  [875733ba76](https://github.com/pkp/pkp-lib/commit/875733ba760d20de3934fc68877063b72cf26957),
  `stable-3_3_0`
  [6ef2dd2cdb](https://github.com/pkp/pkp-lib/commit/6ef2dd2cdb87425f848f4a3b3966b0266cff212a).
- Code reads:
  - `ReviewFormElementForm.php` is identical on `main` and
    `stable-3_5_0`. On `stable-3_4_0` it is `ReviewFormElementForm.php`
    too, and on `stable-3_3_0` `ReviewFormElementForm.inc.php`. Both
    carry the same two checks and the same unpack in `execute()`.
  - `reviewFormResponse.tpl` on 3.4 and 3.3 loops over the options the
    same way, without the `required` attribute on the drop-down.
  - `PKPReviewerReviewStep3Form` has the same required check on every
    branch. OMP reads the same pkp-lib files.
  - The way round: `EditReviewForm` offers the "Review Form" list only
    while the review is not completed. Answers are stored per question
    (`review_form_responses`), so answers saved for the old form stay
    with its questions and the new form starts empty.
    `ReviewFormElementsGridHandler::updateReviewFormElement()` refuses
    an edit to a form in use.
  - Getting there: the item window's template marks only "Item" and
    "Item type" as required. `execute()` stores whatever the list
    holds when a text question is changed to a choice type.
- Introduced: `git blame` on the check lines leads to `d7e981a507`
  (2021, the namespace move) and `e3f570bc37` (2021). `git log --follow`
  ends at `1db7507965`, "Initial commit of review form elements
  management" (Alec Smecher, 2014-03-21), which already had only the
  question and type checks. OJS 2's
  `classes/manager/form/ReviewFormElementForm.inc.php` had the same two
  from its first commit,
  [37d50a37d2](https://github.com/pkp/ojs/commit/37d50a37d231c92f0f9188377c1631abda7bcb16)
  (2008-06-11).
- Upstream search (2026-12-01) in pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, issues and PRs. First the words a user would type
  ("review form options empty", "radio buttons no options", "required
  item cannot submit", "drop-down empty", "response options"), then
  `ReviewFormElementForm` and `possibleResponses`. Read and set aside,
  as different faults: `pkp/pkp-lib#7954` ("Add Item" failing on `main`
  in 2022, a template error), `pkp/pkp-lib#11896` (options blank in
  another language), `pkp/pkp-lib#11760` (how the reviewer's errors
  are displayed) and `pkp/pkp-lib#13606` (export answers when option
  keys have gaps).
- Not driven:
  - 3.4 and 3.3 (code only).
  - The way round: in step 6 the reviewer row's "Edit" listed "None /
    Free Form Review" and the form, but no switch was made.
  - A required drop-down on its own: it was read in the code for this
    report, and the campaign's earlier walk of spec U29 (2026-11-30)
    saw the browser stop the submit.
  - A review submitted with only optional questions that have no
    options (code).
  - The type change from a text question (code).
  - A save with options in a second language only (code).
  - MySQL: the fault is in PHP validation, not in a query.
- Unverified: why the step 8 message disappears and "Recommendation"
  goes back to "Choose One" after a refused submit. Spec U28
  [A14](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U28-reviewers-review.md#a14)'s
  report covers the box that appears while the reviewer types, not
  this. The cause was not traced for this report, and it may affect
  any required question.
