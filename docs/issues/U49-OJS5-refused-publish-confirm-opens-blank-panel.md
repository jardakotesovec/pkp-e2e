# Editor's refused "Confirm" in "Review Publishing Details" opens a second, emptied copy of the panel that keeps coming back

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - 3.5: none (no "Review Publishing Details" panel)
  - 3.4: none (code; no "Review Publishing Details" panel)
  - 3.3: none (code; no "Review Publishing Details" panel)
- **Introduced** `pkp/ui-library#621` for `pkp/pkp-lib#11296`, `pkp/pkp-lib#11366`, `pkp/pkp-lib#11387` · [68972cca81](https://github.com/pkp/ui-library/commit/68972cca811525acfde402dfb675ed2053fd0a9c) · 2025-06-10 · Blesilda Ramirez (blesildaramirez)
- **Upstream** none found (2026-12-02); `pkp/pkp-lib#13584`, about the plain language summary refusal, names the reopening in passing and was closed with only that refusal fixed
- **Tracked in** spec U49 [OJS5](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#ojs5)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-02: a journal that requires a plain language summary no
longer refuses this panel's save (`pkp/pkp-lib#13585`), which is how
this report first reproduced the copy. The Steps now reproduce it with
an issue deleted while the panel is open.

## Summary

When an editor presses "Confirm" in a journal's "Review Publishing
Details" panel and the server refuses the save, the panel reopens
itself: a second copy opens over the one they filled in, with their
choices gone. "Cancel" seems to close both, but the next "Schedule For
Publication" on the same page shows two panels again, both with the
choices empty, the copy on top.

The editor expected to stay in the panel they filled in, with the
reason for the refusal shown. The reason is marked in the first panel,
hidden by the copy, and a passing notice counts "1 error(s)" without
naming it. Filling in the copy again saves the choices, but the copy
stays open on top of the "Schedule For Publication" window, where the
article is published.

The one refusal an editor can meet through the app's pages is an issue
chosen in the panel and deleted, by a colleague or in another tab,
before "Confirm". None comes up in ordinary publishing.

## Impact

- **Lost:** no data: the refused "Confirm" saves nothing, and the
  editor's choices stay in the first panel, under the copy, until the
  page is reloaded.
- **Who:** an editor scheduling or publishing an article. Besides the
  deleted issue, the save is refused for a version with no title in the
  submission's language, which no page is known to leave (the
  submission form, "Title & Abstract" and the change of submission
  language each require it), and for a rule a plugin adds to the
  publication's checks (the bundled plugins' rules do not apply to what
  the panel sends). A lost connection or a server error opens an
  "Error" dialog and the copy as well.
- **Way round:** fill in the copy with an issue that exists and press
  its "Confirm". That saves the stage and the issue but does not yet
  schedule or publish the article; the editor closes the copy to reach
  the "Schedule For Publication" window beneath it and publishes there.
  Reloading the workflow page clears the copies.

Low: nothing is lost, the editor gets past it, and none of the refusals
comes up in ordinary publishing. A refusal that did, such as a required
field the panel does not hold (the plain language summary was one until
`pkp/pkp-lib#13585`), would make it medium.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main`. Its submission 5 "Genetic
  transformation of forest trees" (Production) has no Publication
  Stage, which is why step 3 opens the panel. "Vol. 2 No. 1 (2015)" is
  the journal's one future issue.

Steps:

1. Sign in as `dbarnes`.
2. Open "Genetic transformation of forest trees" (ID 5) from the
   dashboard; "Publication" › "Title & Abstract".
3. Press "Schedule For Publication". The "Review Publishing Details"
   panel opens.
4. "Publication Stage": "Version of Record (VoR)"; "Revision
   Significance": "Major Revision"; "Assign To Future Issue and
   Schedule Only"; "Issue": "Vol. 2 No. 1 (2015)".
5. In a second browser tab, signed in the same: "Issues" › "Future
   Issues", the row "Vol. 2 No. 1 (2015)" › "Delete", "OK".
6. Back in the first tab, press "Confirm".
7. Press "Cancel" once.
8. Press "Schedule For Publication" again.

**Expected:** after step 6 the editor stays in the one panel, with the
choices of step 4 and the refusal's reason under "Issue". Step 7
closes it, and step 8 opens one panel.

**Observed:** after step 6 the notice

```
The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.
```

shows for a moment, and a second "Review Publishing Details" panel
opens over the first, read back from the stored version: "Publication
Stage" and "Revision Significance"
empty, "Assign To Current/Back Issue" checked, "Issue" empty, "Update
Type" "New Version". The first panel underneath still holds the
choices of step 4 and shows "The issue for this publication could not
be found." under "Issue", covered by the copy but for its first
letters. The panel's save answered:

```
PUT /index.php/publicknowledge/api/v1/submissions/5/publications/6 → 400
{"issueId":["The issue for this publication could not be found."]}
```

After step 7 no panel shows. Step 8 opens two "Review Publishing
Details" panels, one over the other, with "Publication Stage",
"Revision Significance" and "Issue" empty in both.

Filling the copy after step 6 with "Version of Record (VoR)", "Major
Revision", "Assign To Current/Back Issue" and "Vol. 1 No. 2 (2014)"
and pressing its "Confirm" saves (200). The first panel closes, but the
copy stays open, filled in, over a new window beneath it (the
"Schedule For Publication" window, read from the code; the walk saw
only its first words). The save stores the stage, the issue and a
ready-to-publish status; publishing is that window's.

Without step 5, the same "Confirm" saves and opens the "Schedule For
Publication" window ("All publication requirements have been met. This
will be published when Vol. 2 No. 1 (2015) is published. Are you sure
you want to schedule this for publication?").

## Cause

ui-library `useWorkflowVersionForm()`
(`src/pages/workflow/composables/useWorkflowVersionForm.js`),
`handleVersionSubmission()`, calls the caller's `onSubmitFn` after the
save whether or not it succeeded. The `if (isSuccess.value)` block
holds `closeDialog(false)` and, outside publish mode, the navigation to
the saved version; the `onSubmitFn` call comes after the block:

```js
await fetch();
await store.triggerDataChange();

if (isSuccess.value) {
	closeDialog(false);
	if (!modeState.isPublishMode) {
		// go to the new or updated version's page
	}
}

if (typeof onSubmitFn === 'function') {
	onSubmitFn(store.selectedPublication);
}
```

The one caller that passes `onSubmitFn` is
`WorkflowVersionSideModal.vue`, the "Review Publishing Details" panel.
`useWorkflowActions.js` `workflowAssignPublicationStage()` opens it
with `onSubmitFn` set to a callback that re-enters
`workflowAssignToIssueAndScheduleForPublication()`. That function opens
the panel when the version has no `versionStage`, or its status is
neither ready-to-publish nor ready-to-schedule. A refused save leaves
the stored version as it was, so the condition still holds and a new
panel opens in the next side panel level, its fields read from the
stored version.

"Cancel" and `closeDialog` both call
`closeSideModal(WorkflowVersionSideModal)` (`stores/modalStore.js`),
which matches the side panel levels by component only, not by whether
they are open, and closes the lowest match. While a panel lies beneath
the copy, the copy's own "Cancel" and "Confirm" therefore close that
lower panel, and the copy can never close itself. It disappears only
because `ModalManager.vue` draws each level inside the one below;
`closeSideModalById()` does not close the levels above, so it stays
marked open. The next "Schedule For Publication" fills the freed level
with a new panel, and the copy shows again inside it. When the copy's
"Confirm" succeeds, its `closeDialog` closes the first panel and the
callback opens the "Schedule For Publication" window in the freed
level, under the copy.

A refusal of a field the panel does not hold (the title) is named
nowhere, since the panel is built with `showErrorFooter: false`.

Where else the same fault shows:

- A 400 from `Repo::publication()->validate()` opens the copy. Walked:
  OJS `Repository::validate()`'s `issueId` rule, for an issue
  deleted while the panel was open. In the code: the primary-language
  title rule, for a version with no title in the submission's language
  (no screen is known to leave one), and any rule a plugin adds through
  the `Publication::validate` hook (the bundled URN plugin's rule checks
  only a URN the save sends, and the panel sends none).
  `PKPSubmissionController::editPublication()`'s
  other 400, for a property the API may not write
  (`getWriteDisabledErrors()`), is not reached: the panel sends none
  (code).
- Any answer other than 400 or 422 (a 403 or 404 from
  `editPublication()`, a server error, a network failure): `useFetch`
  hands only 400 and 422 back to the form and opens an "Error" dialog
  for the rest, and the copy opens beside it (code).
- A version that was published and then unpublished keeps its stage
  but loses the ready status, so the panel opens for it too; a refused
  save there opens a copy with the stored stage and significance filled
  in (code).
- Each refused "Confirm" adds a panel; the side panel store has five
  levels, and a sixth open does nothing (code).
- "Create New Version" and "Send to Text Editor" use the same composable
  without `onSubmitFn` and are not touched (code).
- OMP and OPS: their "Schedule For Publication" and "Post" open the
  confirmation window directly; the action that opens this panel is in
  `workflowConfigEditorialOJS.js` only (code).

## Proposed fix

Call `onSubmitFn` only after a successful save, beside `closeDialog`,
in `useWorkflowVersionForm()`
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/refused-publish-confirm-opens-blank-panel/fix.diff)):

```diff
 					goToPublicationPage(store, {publicationId: targetPublicationId});
 				}
 			}
-		}
 
-		if (typeof onSubmitFn === 'function') {
-			onSubmitFn(store.selectedPublication);
+			// Only a saved version moves the flow on; a refused save keeps
+			// this form open with its values and the server's errors.
+			if (typeof onSubmitFn === 'function') {
+				onSubmitFn(store.selectedPublication);
+			}
 		}
```

A refused save then returns its errors to the form, which marks the
fields it holds and keeps the editor's choices, as the panel already
does for a field left empty. On any other answer `useFetch` returns no
validation errors, so the form neither marks nor closes: the "Error"
dialog opens and the panel stays with its choices (code). The success
path is unchanged: `closeDialog` closes the panel and the callback
opens the confirmation window. The composable is the layer that knows
whether the save succeeded, so every caller is covered, as
`closeDialog` already is.

Applied to `main` and walked: with the fix, step 6 leaves one panel open with the
choices of step 4 kept, "The issue for this publication could not be
found." under "Issue" and the same notice; step 7 closes it and step 8
opens one panel. Without step 5, the same "Confirm" still saves and
opens the "Schedule For Publication" window, with the fix in and out.

**Alternatives:**

- Have the callback in `workflowAssignPublicationStage()` check that
  the publication now has a stage: a refused save of a version that
  already had a stage would pass that check, and the composable would
  still call back on a refusal for the next caller.
- Close the first panel before the callback reopens it: the editor
  would still lose their choices and the field's error.
- Make `closeSideModalById()` close the levels above the one it closes:
  worth doing for the stale copy, but the copy should not open at all.

**What goes with it:**

- With the fix, a refusal of a field the panel does not hold still
  shows only the passing notice; `showErrorFooter: true` would list it
  in the panel's footer.
- Guard: a unit test of `useWorkflowVersionForm` in ui-library whose
  save answers 400 and whose `onSubmitFn` must not be called. It would
  be the composable's first test, with `useWorkflowStore`, `useFetch`,
  `useApp` and `pkp.const` mocked, beside the existing
  `useForm.test.js` and `modalStore.test.js`.

Small: one call moved in one composable, and its first unit test.

## Evidence

- Kept script that takes the Steps through the screens on an install
  loaded from PKP's default test dataset:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/refused-publish-confirm-opens-blank-panel/walk.js)
  (helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/refused-publish-confirm-opens-blank-panel/lib.js)),
  run with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/refused-publish-confirm-opens-blank-panel/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). Step 5 runs in a
  second tab of the same browser. `WALK_MODE=copy` fills the copy and
  confirms it (Observed's way on); `WALK_MODE=neighbour` takes the
  same panel and choices without step 5 (the success path the fix must
  keep). The script reads every panel's selects, the marks shown
  and the panel's save request. No page script error and no server
  error in any run.
- The fix was tried with `node bin/try-fix.js apply <fix.diff> ojs`
  (which rebuilds the JavaScript): the steps and the success path with
  the fix in, the success path again after the revert.
- Walked 2026-12-02 on PostgreSQL, each install freshly loaded from
  pkp/datasets
  [f1926a14](https://github.com/pkp/datasets/commit/f1926a14e721161ff3998c8e652d95f2aea07c0d)
  (2026-12-02), `ojs/main/pgsql` and `ojs/stable-3_5_0/pgsql`, no
  upgrade needed:
  - main: OJS [1ecda99591](https://github.com/pkp/ojs/commit/1ecda99591ab1ec80e585e1ff776796c56f4f815)
    (lib/pkp [371581be02](https://github.com/pkp/pkp-lib/commit/371581be02ac47e2430a8eece95ebc7cc41f450a),
    lib/ui-library [b2cc4e3cac](https://github.com/pkp/ui-library/commit/b2cc4e3cacb8740e97ca95258998c54aebde4a6e)).
  - 3.5: OJS [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7)
    (lib/pkp [c0a2734ef7](https://github.com/pkp/pkp-lib/commit/c0a2734ef77322165a1ccebd2aa28ddcc718662a),
    lib/ui-library [2174c7e22f](https://github.com/pkp/ui-library/commit/2174c7e22ff7e6d80426458fce8c41a6a55fad7b)).
    Step 3 opens "Select an issue to schedule for publication" (the
    legacy assign-to-issue form, "Vol. 2 No. 1 (2015)" and "Vol. 1 No.
    2 (2014)" offered), not the panel, so steps 4 to 8 cannot be taken.
    In the code, `workflowAssignToIssueAndScheduleForPublication()`
    opens that form and the confirmation window only on its success;
    there is no `useWorkflowVersionForm.js` and no
    `WorkflowVersionSideModal.vue`.
- Code reads:
  - `main`: ui-library `useWorkflowVersionForm.js`,
    `WorkflowVersionSideModal.vue`, `useWorkflowActions.js`
    (`workflowAssignPublicationStage`,
    `workflowAssignToIssueAndScheduleForPublication`),
    `useWorkflowPublicationFormIssue.js`, `useWorkflowPermissions.js`,
    `useForm.js`, `modalStore.js` (`closeSideModal`,
    `closeSideModalById`); pkp-lib
    `PKPSubmissionController::editPublication()` and `changeLocale()`,
    `publication/Repository::validate()`, `ValidatorFactory::required()`,
    `submission/Repository::canEditPublication()`, the URN plugin's
    `Publication::validate` hook; OJS `publication/Repository::validate()`
    and `IssueGridHandler::deleteIssue()`.
  - 3.4 (code): OJS `upstream/stable-3_4_0`
    [5562ca3959](https://github.com/pkp/ojs/commit/5562ca39593a382c713b6ff42f54720a860c2749),
    ui-library `origin/stable-3_4_0`
    [ee684b341b](https://github.com/pkp/ui-library/commit/ee684b341bacfcdd330b95073394a1fbf34a1f4f):
    no `src/pages/workflow/` composable and not
    [68972cca81](https://github.com/pkp/ui-library/commit/68972cca811525acfde402dfb675ed2053fd0a9c);
    publishing runs through the legacy assign-to-issue and publish
    forms, with no version panel.
  - 3.3 (code): OJS `upstream/stable-3_3_0`
    [93dbc583ca](https://github.com/pkp/ojs/commit/93dbc583cab80752a632aa626299648929cd7034),
    ui-library `origin/stable-3_3_0`
    [96959f9ed4](https://github.com/pkp/ui-library/commit/96959f9ed4e7357c0eede0179add0e9728e1f708):
    the same as 3.4.
- Introduced: `git blame` on the `onSubmitFn` call at the main tip
  still names
  [68972cca81](https://github.com/pkp/ui-library/commit/68972cca811525acfde402dfb675ed2053fd0a9c)
  (`pkp/ui-library#621`, "[Versioning]"), which added the composable,
  the panel and the re-entering callback; the save then went to
  `…/version`. [be23860556](https://github.com/pkp/ui-library/commit/be23860556943edc3bc9180282e3377e784fded9)
  (`pkp/ui-library#683`, `pkp/pkp-lib#9295`, continuous publication)
  moved the publish-mode save to `PUT …/publications/{id}` with the
  issue and status, and added the status condition to the reopening.
- The refusals a screen can bring to this save: of what the panel sends
  (stage, significance, issue, status, review rounds, update type,
  summary of changes), only the issue can be refused, when it no longer
  exists; the title rule reads the stored title, which the dataset's
  versions all have in English, and the submission form, "Title &
  Abstract" (`TitleAbstractForm`) and the change of submission language
  (`ChangeSubmissionLanguageMetadataForm`) each mark it required
  (code). Searched the `validate()` rules of
  pkp-lib, OJS and the bundled plugins for others.
- Upstream search, 2026-12-02: pkp/pkp-lib, pkp/ojs and pkp/ui-library
  for "Review Publishing Details", the publish panel opening twice,
  schedule for publication with a deleted issue, "publication stage"
  with modal, "The issue for this publication could not be found",
  `onSubmitFn`, `useWorkflowVersionForm` and `WorkflowVersionSideModal`.
  `pkp/pkp-lib#13584` (closed 2026-10-21 by `pkp/pkp-lib#13585`)
  calls the reopening "a fault of its own"; `pkp/pkp-lib#12409` (the panel shown
  for an already established version) is a different fault.
- MySQL not checked; the fault is in the browser code.
- Unverified: the window that opens under the copy after the copy's
  "Confirm" shows only its first letters ("All p") beside the copy; that
  it is the "Schedule For Publication" window, that the copy's "Cancel"
  then closes the copy (the lowest level holding the panel), and that
  the save leaves the article unpublished (`editPublication()` refuses
  a publishing status) are read in the code. The
  other refusals (the title, a plugin's rule, a 403, a server
  error) and the copy for a version that already has a stage are read
  in the code, not walked; so is the page reload that clears the copies
  (the panels are kept in the page's script state).
