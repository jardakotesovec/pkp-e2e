# A review form question's answer options are lost after a "Save" refused for an empty question

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: OJS, OMP (code)
- **Introduced** a direct commit (no PR), for PKP bug 8705 · [45e983c0dd](https://github.com/pkp/pkp-lib/commit/45e983c0dd4d906c23235349a0df29a59e90b566) · 2014-05-07 · Jason Nugent (jnugent); on top of [c6c54d1d74](https://github.com/pkp/pkp-lib/commit/c6c54d1d74f322bcbfda9e32b3cd1b9405faf2aa) (2014-03-24, Alec Smecher, asmecher)
- **Upstream** none found (2026-12-01); `pkp/pkp-lib#12822` (open, "Remove ListBuilder code") would replace the options list but does not mention this fault
- **Tracked in** spec U29 [A17](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a17)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A journal or press manager adds "Response Options" to a review form
question of a choice type ("Radio buttons", "Checkboxes" or "Drop-down
box") and presses "Save" with the "Item" box empty. The save is refused
with "A question is required for the form item. (English)", and the
options stay listed. Once the question is typed, "Save" closes the
window with "Your changes have been saved.", but the options added
before the refusal are gone.

On a new question, it is stored with no options and reopens with "No
Items". On an existing question, its stored options are kept and only
the options added or changed before the refusal are lost. Options
added after the last refusal are kept, and so are options saved with
no refusal in between, whatever the order in which the type, the
options and the question were filled in.

The manager's way round is to add the options again once the loss is
noticed. Until then reviewers meet the question with nothing to pick,
and if it is required they cannot submit the review.

## Impact

- **Lost**: the options added or changed before a refused save, in
  every language, with no warning. A required question left with no
  options can never be answered, so a reviewer holding the form cannot
  submit the review.
- **Who**: journal and press managers building or editing a review form
  who press "Save" before typing the question. In the form's "Form
  Items" list a question shows only its text, so the loss shows when
  the question is reopened or the form previewed.
- **Way round**: reopen the question and add the options again. A form
  a reviewer already holds can no longer be edited: the manager makes a
  fixed copy ("Copy"), and the editor moves the reviewer to it through
  "Edit" on the reviewer's row, whose "Review Form" list offers the
  active forms until the review is completed (read in the code).

Medium: typed work is lost silently and the form can reach reviewers
without its options, but only after a refused save, and both the form
and a reviewer already holding it can be put right on screen.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (`publicknowledge`, "Journal of
  Public Knowledge"); OMP the same on "Public Knowledge Press". The
  dataset holds no review form, so step 3 creates one.

Steps:

1. Sign in as `dbarnes`.
2. Open Settings › Workflow › "Review" › "Review Forms"
   (`/index.php/publicknowledge/en/management/settings/workflow`).
3. Press "Create Review Form", type the Title "Peer review ir1201l",
   press "Save".
4. On the new row, open its controls (the arrow) and press "Edit"; in the
   window press "Form Items", then "Create New Item".
5. Choose the Item type "Radio buttons (you can only choose one)".
6. Under "Response Options" press "Add Item", type "Yes", press Enter;
   press "Add Item", type "No", press Enter.
7. Press "Save", the "Item" box still empty.
8. Type the Item "Is the method sound? ir1201l" and press "Save".
9. On the item's row press "Edit".

**Expected**: step 8 stores the question with its two options, and step
9 lists "Yes" and "No" under "Response Options".

**Observed**: step 7 shows the page notice "A question is required for
the form item. (English)"; the window stays open with "Yes" and "No"
listed. Step 8 closes the window with "Your changes have been saved.".
Step 9 shows "Radio buttons (you can only choose one)" with "No Items"
under "Response Options"; the database holds no `possibleResponses`
for the item. For step 8 the server log holds this pair once per lost
option, four lines here (PHP 8.3, the checkout's path shortened):

```
PHP Warning:  Undefined array key "possibleResponse" in lib/pkp/controllers/grid/settings/reviewForms/form/ReviewFormElementForm.php on line 176
PHP Warning:  foreach() argument must be of type array|object, null given in lib/pkp/controllers/grid/settings/reviewForms/form/ReviewFormElementForm.php on line 176
```

Between steps 7 and 8, clicking "Yes" opens its text box, but the box
is disabled: no typing reaches it, so the option cannot be corrected.

The same options saved with the question typed first ("Item", type,
"Yes", "No", one "Save") are kept.

## Cause

The options list in the item window is a listbuilder
(`ReviewFormElementResponseItemListbuilderHandler`, "external" save
type): its rows travel with the item form's own post, as one JSON
field, `possibleResponses`. On the form's submit request,
`ListbuilderHandler.formSubmitHandler_()`
(`lib/pkp/js/controllers/listbuilder/ListbuilderHandler.js`, lines
798-810) writes that field from the rows, then sets `disabled` on every
row box, so that the boxes themselves stay out of the form's post.
`formSubmittedHandler_()` (lines 821-825) takes `disabled` off again,
and it runs on the `formSubmitted` event alone.

The server refuses the item form with `new JSONMessage(false)`
(`ReviewFormElementsGridHandler::updateReviewFormElement()`); the
refusal's text is a separate notification that `Form::validate()`
queues and the page fetches. In
`AjaxFormHandler.handleResponse()`
(`lib/pkp/js/controllers/form/AjaxFormHandler.js`, lines 116-152), a
`false` answer takes the `else` branch (lines 141-144), which
re-enables the "Save" button and nothing else; only the success branch
(lines 124-126) sends `formSubmitted` to the nested widgets. So after
a refusal the window stays open with every row box still disabled.

On the next "Save", `ListbuilderHandler.save()` reads each changed row
(`isModified`) with jQuery's `serializeArray()`
(`buildParamsFromInputs_()`, line 615), which skips disabled boxes. The
field then carries one empty object per row:

```
refused save:  {"deletions":"","changes":[{"newRowId[possibleResponse][en]":"Yes","newRowId[possibleResponse][fr_CA]":""},{…"No"…}],"numberOfRows":2}
next save:     {"deletions":"","changes":[{},{}],"numberOfRows":2}
```

`ReviewFormElementForm::execute()` starts from the question's stored
options and applies the field (`ListbuilderHandler::unpack()`).
`insertEntry()` (line 176) reads `$newRowId['possibleResponse']` from
each empty object: the two warnings above, and nothing added. A
changed row's `rowId` box is disabled too, so its change arrives as one
more empty insertion and the stored text stays. The server then
accepts a choice question with no options, which is a separate defect,
the missing server-side check
([U29 A16](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a16)).

How it came in: on 2014-03-24 c6c54d1d74 made the item form read its
options from this listbuilder's posted field, in a form refused with
`JSONMessage(false)`; that keeps the window open, unlike a refusal that
returns the form's markup, which `handleResponse()` redraws whole. In
that tree `AjaxFormHandler` disables "Save" on submit
(`disableControlsOnSubmit = true`) and has no `else` branch, so after a
refusal "Save" stayed disabled and the losing second save could not be
pressed. 45e983c0dd (2014-05-07) added the `else` branch that
re-enables "Save" and left the listbuilder's rows disabled.

Reach:

- This is the only listbuilder in pkp-lib, OJS, OMP and OPS on `main`
  and on 3.5, 3.4 and 3.3, and the only form widget (`.formWidget`): no
  other screen shows the fault (read in the code).
- An existing question (checked on screen): a radio question saved with
  "Yes" and "No", then given "Maybe" and "No" changed to "No, never",
  its question emptied and the save refused, then saved with the
  question: it reopens with "Yes" and "No". The stored options survive
  and the addition and the change are lost.
- Stored data: nothing to repair. The affected questions cannot be
  found, because a manager can also store an empty choice question on
  purpose (A16).

## Proposed fix

Tell the nested form widgets when a save is refused, as
`AjaxFormHandler` already tells them when it is accepted, and let the
listbuilder take its rows' `disabled` off on either answer. The whole
of
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-options-lost-after-refused-save/fix.diff),
against the app root, the same for OJS and OMP:

```diff
--- a/lib/pkp/js/controllers/form/AjaxFormHandler.js
+++ b/lib/pkp/js/controllers/form/AjaxFormHandler.js
@@ -141,6 +141,11 @@
 		} else {
 			// data was false -- assume errors, re-enable form controls.
 			this.enableFormControls();
+
+			// Notify any nested formWidgets that the submission was refused,
+			// so that they can undo what they did for it.
+			$(this.getHtmlElement()).find('.formWidget')
+					.trigger(new $.Event('formSubmitRefused'));
 		}
 
 		// Trigger the notify user event, passing this
--- a/lib/pkp/js/controllers/listbuilder/ListbuilderHandler.js
+++ b/lib/pkp/js/controllers/listbuilder/ListbuilderHandler.js
@@ -131,6 +131,10 @@
 
 		// Sign up for notification of form submitted.
 		this.bind('formSubmitted', this.formSubmittedHandler_);
+
+		// A refused submission keeps the form open: make the rows usable
+		// again, so that they are read and sent on the next submission.
+		this.bind('formSubmitRefused', this.formSubmittedHandler_);
 	};
 
 
```

The rule broken is the listbuilder's: what it does to its rows for a
submission it must undo when the submission ends, whatever the answer.
Only the form knows of the refusal, so the form passes it on, the same
way and to the same widgets as `formSubmitted`. A new event is needed
because `formSubmitted` also makes the listbuilder reload its rows
from the server (`GridHandler`'s `refreshGridWithFilterHandler_`),
which would wipe the unsaved rows. The event stops at the widget
(`Handler.handleEvent()` stops propagation), so nothing else hears it.

Tried on OJS and OMP `main`: the Steps then stored "Yes" and "No",
and step 9 listed both, with no warning in the server log. Each
neighbour case was walked with the fix in and out:

- An option changed to "Yes, fully" after a refused save is typed and
  stored; without the fix its box takes no typing and both options are
  lost.
- A "Single line text box" question refused, then saved, is listed;
  the same without the fix.
- The existing question above keeps "Yes", "No, never" and "Maybe";
  without the fix it keeps "Yes" and "No".

The refusal itself is unchanged: the window stays open with its
notice.

**Alternatives**

- Take `disabled` off in `formSubmitHandler_()` before `save()` reads the
  rows, in the listbuilder alone: the options would be saved, but the
  rows would stay uneditable between the refusal and the next "Save".
- Make `ReviewFormElementForm::insertEntry()` refuse an empty row: the
  warnings would go, but the browser would still send empty rows, and
  the manager would be refused with nothing on screen to fix.
- The server-side check that a choice question has options (A16's fix)
  stops the question from being stored empty, but after a refusal the
  manager would be refused again, the options still listed and no way
  to send them: it does not replace this fix.

**What goes with it**

- The app's `js/pkp.min.js` is rebuilt with the change
  (`lib/pkp/tools/buildjs.sh`), on `main` as on the stable branches:
  each app tracks the bundle, and installs with `enable_minified` On,
  the default outside development, load it instead of the scripts.
- Backport: the two scripts are identical on 3.5, 3.4 and 3.3, so the
  diff applies as written there.

Small: a few lines in two pkp-lib scripts and a bundle rebuild, with
no data repair.

## Evidence

- A Playwright script that takes the Steps on an install loaded from
  PKP's default test dataset:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-options-lost-after-refused-save/walk.js)
  with its
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-options-lost-after-refused-save/lib.js),
  run with
  `PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js ojs,omp shared/playwright/checks/issues/review-form-options-lost-after-refused-save/walk.js`;
  `MODE=nb` and `MODE=edit` in front run the neighbour cases and the
  existing-question path. It records the `possibleResponses` field
  each "Save" posts, whether the row boxes are disabled, and the
  question's stored `possibleResponses` from
  `review_form_element_settings`.
- Walked 2026-12-01 on PostgreSQL, PHP 8.3, each install freshly loaded
  from pkp/datasets 45d4a191 (2026-11-30); the fix tried on the `main`
  tips:
  - main: OJS 36e281175d, OMP 627e18273 (both lib/pkp 3e56836292,
    lib/ui-library 9d1430bf).
  - stable-3_5_0: OJS 39e61ecc49, OMP ba0940440 (both lib/pkp
    c0a2734ef7, lib/ui-library 2174c7e2). The same result;
    `ListbuilderHandler.js`, `AjaxFormHandler.js`,
    `ReviewFormElementForm.php` and `ReviewFormElementsGridHandler.php`
    are byte-identical to `main`'s.
- 3.4, by code: pkp-lib `stable-3_4_0` at 875733ba76 (OJS 5562ca3959,
  OMP 1234b7fed): the two scripts identical to `main`'s, the refusal as
  `JSONMessage(false)` (`ReviewFormElementsGridHandler.php` line 265),
  the external save type, and the unpack (`ReviewFormElementForm.php`
  line 156).
- 3.3, by code: pkp-lib `stable-3_3_0` at 6ef2dd2cdb (OJS 93dbc583ca,
  OMP b94ac30df): the same scripts, the refusal at
  `ReviewFormElementsGridHandler.inc.php` line 238, the external save
  type, and the unpack at `ReviewFormElementForm.inc.php` line 133.
- The reviewer's way round, read in the code on `main`, 3.5 and 3.3:
  `EditReviewForm::fetch()` lists the context's active forms under
  "Review Form" (with "None" in `editReviewForm.tpl` on `main`) while
  the assignment has no completion date, and `execute()` stores the
  choice; not walked.
- Introduced: `git log -S 'unpack('` on `ReviewFormElementForm` finds
  c6c54d1d74 ("*8594* Improve listbuilder behavior (needs more work)").
  Read at c6c54d1d74, `AjaxFormHandler.js` sets
  `disableControlsOnSubmit = true` and its `handleResponse()` has no
  branch for a `false` answer; 45e983c0dd ("*8705* re-enable form
  controls when a server-side error occurs") added it. The listbuilder
  lines blame to fbe67aa35d (2011-06-13, "*6430* Added external save
  functionality to ListBuilder") and bea2ceafd7 (2012-02-13, "*7092*
  Reactivate listbuilder inputs after form submission is finished").
- Not verified: the reviewer's way round on screen; MySQL (the fault is
  in the page's script).
