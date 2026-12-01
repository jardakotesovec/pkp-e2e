# Closing "Activity Log & Notes" or an item's "Identifiers" tab drops typed text without asking

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code; the notes, the "Identifiers" tabs and the review form window)
  - 3.3: OJS, OMP, OPS (code; the notes, the "Identifiers" tabs and the review form window)
- **Introduced** `pkp/pkp-lib#1648` for `pkp/pkp-lib#1647` · [a90c31b1e8](https://github.com/pkp/pkp-lib/commit/a90c31b1e8164c8a441821181dd47b07e50ef826) · 2016-07-26 · Nate Wright (NateWr), for the notes window's silent close; [ea8d4cda2f](https://github.com/pkp/pkp-lib/commit/ea8d4cda2f959149b9f5471f858f4defef931355) · 2012-07-24 · Jason Nugent (jnugent), no PR (the old tracker's bug 6725), for the close asking only the window's first form and for the question repeated after a tab switch. The close has picked the first form since [fa58d3dc19](https://github.com/pkp/pkp-lib/commit/fa58d3dc190cbfa85efe073d66d0c739a259e401) (2011-12-06), which only unregistered it without asking
- **Upstream** none found (2026-10-04; for the "Identifiers" tabs, 2026-10-19; for the review form window, 2026-12-01)
- **Tracked in** spec U38 [A3](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U38-submission-activity-log-and-notes.md#a3), [A9](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U38-submission-activity-log-and-notes.md#a9), [A10](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U38-submission-activity-log-and-notes.md#a10); spec U44 [A17](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U44-identifiers.md#a17); spec U29 [A19](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a19)
- **Checked** 2026-10-04, 2026-10-19 for the "Identifiers" tabs and 2026-12-01 for the review form window, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-10-19: the item windows' "Identifiers" tabs added (Summary's
third paragraph, Steps 12 to 16, Cause, the fix trial).

Update 2026-12-01: added a manager's review form editor, where "Close"
asks a second time about a "Title" change already discarded at a tab
switch (spec U29 A19). Summary, Impact, Steps 17 to 22, Cause,
Introduced and the fix trial updated.

## Summary

An editor types a note in "Activity Log & Notes" › "Notes" and closes
the window without pressing "Add Note": with "Close" (the arrow at the
window's top left), with Escape, or with a click beside the window.
While the submission has no note, the window asks "The data on this
form has changed. Do you wish to continue without saving?". Once the
submission has a note, it closes at once and the typed text is gone,
with no question.

Two needless questions come as well, after the text is already gone
or discarded. After such a silent close, the next reload or page
change raises the browser's "Leave site?", though nothing is typed.
And on a submission with no note,
after the editor switches to "History" and answers "OK" to discard the
text, "Close" asks the same question again.

The "Identifiers" tab of a galley's window, of "Edit Chapter" and of a
publication format's "Edit" loses typed text on every item: an
identifier typed on that tab and not saved is gone when the window is
closed ("Close", Escape or a click beside it), with no question unless
the window's first tab was changed too, and the next reload raises
"Leave site?". Pressing that first tab instead of closing does ask.

The tab offers a "Publisher ID" box where a manager has ticked that kind
of item under Settings › Workflow › Submission › "Metadata" ›
"Publisher ID", and a URN suffix box (journals and presses) where the
URN plugin is enabled for it with "Enter an individual URN suffix"
chosen. A DOI is not on this tab from 3.4 on; on 3.3 the DOI plugin's
suffix box is, and is lost the same way.

A manager's review form editor (Settings › Workflow › "Review" ›
"Review Forms", a form's "Edit") repeats the question the same way. A
"Title" changed on its "Review Form" tab and not saved makes "Form
Items" ask the question. After "OK", the window's "Close" asks it
again, though the change is already discarded. Nothing is lost there:
"OK" closes the window, the saved title is kept, and the page asks
nothing more.

## Impact

- **Lost:** the text of a note typed and not yet added, or an identifier
  typed on an "Identifiers" tab and not saved, silently. What was saved
  before is kept. The review form editor loses nothing.
- **Who:** editors, section editors and managers who use the
  submission's notes, on every submission that holds at least one note;
  editors and managers who type publisher IDs or URN suffixes for
  galleys, chapters or publication formats, where those boxes are on;
  and managers who change a review form's title and go to "Form Items"
  without saving.
- **Way round:** press "Add Note", or the tab's "Save", before closing.
  The needless questions store nothing wrong, and each comes once:
  answered, it does not return.

Low: a draft internal note or a typed identifier is lost without a
question, and the other symptoms only ask once too often. It would be
medium if the text lost were a core task's, such as a reviewer's review
or a decision's message. The review form editor is the manager's setup
screen, and no reviewer's text is involved.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, freshly loaded.
- The submission used has no note. None of the dataset's submissions
  has one; the steps use OJS submission 4, "Computer Skill
  Requirements for New and Existing Teachers: Implications for Policy
  and Practice"; OMP submission 3, "The
  Political Economy of Workplace Injury in Canada"; OPS submission 1,
  "The influence of lactation on the quantity and quality of cashmere
  production". Step 8 adds the one note the steps need.

Without a note:

1. Sign in as `dbarnes` and open the submission from the dashboard
   (`/index.php/publicknowledge/en/dashboard/editorial`; each app's
   submission is listed under "Active submissions").
2. Press "Activity Log" in the workflow's header. "Activity Log & Notes"
   opens on "History".
3. Open "Notes" ("There are no notes to display."). Type "Draft u38a" in
   the box above "Add Note", and do not press "Add Note".
4. Press "Close". The browser asks "The data on this form has changed.
   Do you wish to continue without saving?". Press "Cancel": the window
   stays open, the text with it.
5. Press "History". The same question; press "OK". "History" opens.
6. Press "Close".
7. Reload the page.

With a note:

8. Press "Activity Log", open "Notes", type "First note u38a" and press
   "Add Note". "Note posted." shows and the note is listed.
9. Type "Draft u38a" in the box, and do not press "Add Note".
10. Press "Close".
11. Reload the page.

**Expected:** at step 6 the window closes without a question, since
the switch in step 5 already discarded the text. At step 10 the question of step 4 comes up; "OK"
closes the window and drops the text. Neither reload asks anything,
since nothing is typed on screen.

**Observed:** at step 6 the browser asks again:

```
The data on this form has changed. Do you wish to continue without saving?
```

"OK" closes the window. At step 10 the window closes at once, without a
question. Reopened, "Notes" lists "First note u38a" and an empty box:
"Draft u38a" is gone. At step 11 the browser asks its own "Leave site?
Changes you made may not be saved." ("Leave" reloads). The reload at
step 7 asks nothing.

On an "Identifiers" tab, from a freshly loaded dataset:

Preconditions: publisher IDs on for the item. As `dbarnes`, Settings ›
Workflow › Submission › "Metadata", under "Publisher ID" tick "Enable for
Galleys" (journal, preprint server) or "Enable for Chapters" and "Enable
for Publication Formats" (press), and "Save". The press's "PDF" format on
submission 4 is a remote one, whose window has no "Identifiers" tab: on
that submission, Publication › "Publication Formats" › "Add publication
format", "Name" `h19n`, "OK".

12. Open the item's window from the workflow's Publication pages:
    - OJS submission 1, "Signalling Theory Dividends" (the workflow opens
      on version 1.1): "Galleys", "PDF Version 2", row menu › "Edit";
    - OPS submission 1, "The influence of lactation on the quantity and
      quality of cashmere production": "Galleys", "PDF", row menu ›
      "Edit";
    - OMP submission 4, "How Canadians Communicate: Contexts of Canadian
      Popular Culture": "Chapters", the title "Introduction: Contexts of
      Popular Culture" ("Edit Chapter"); and, as a second run,
      "Publication Formats", the arrow by `h19n` › "Edit".

    The window opens on its first tab ("Edit Metadata"; the format's
    "Edit"). Wait until that tab's form shows.
13. Press "Identifiers", type `h19n` in "Publisher ID", and do not press
    "Save".
14. Press the window's "Close".
15. Reload the page.
16. Open the same window again and press "Identifiers".

**Expected:** at step 14 the question of step 4; "Cancel" keeps the
window open with `h19n` in the box. The reload at step 15 asks nothing.

**Observed:** at step 14 the window closes at once, with no question. At
step 15 the browser asks "Leave site? Changes you made may not be
saved.". At step 16 "Publisher ID" is empty; nothing was saved. Control:
with `h19n` typed on "Identifiers", pressing the first tab asks "The data
on this form has changed. Do you wish to continue without saving?".

In a review form's window (journals and presses), from a freshly loaded
dataset, which holds no review form (step 18 makes one):

17. Sign in as `rvaca` and go to Settings › Workflow › "Review" ›
    "Review Forms".
18. Press "Create Review Form", type "Method check ir1201n" in "Title"
    and press "Save". The row appears.
19. Open the row's controls (the arrow by the title) and press "Edit".
    The window opens on its "Review Form" tab.
20. Change "Title" to "Method check ir1201n, draft", and do not press
    "Save".
21. Press "Form Items". The question of step 4; press "OK". "Form Items"
    opens ("No Items").
22. Press the window's "Close".

**Expected:** at step 22 the window closes without a question, since
step 21 already discarded the change.

**Observed:** at step 22 the browser asks "The data on this form has
changed. Do you wish to continue without saving?" again. "OK" closes the
window. The row still reads "Method check ir1201n", and so does "Title"
when the form is opened again from a fresh "Review Forms" page, which
loads without a question. Control:
with "Review Form" pressed between steps 21 and 22 (it shows "Method
check ir1201n"), "Close" closes without a question.

## Cause

The window is a legacy page fragment shown in a Vue side panel. Each of
its forms is a `FormHandler` (`lib/pkp/js/controllers/form/FormHandler.js`)
that sets `formChangesTracked` when one of its fields changes, and sends
`formChanged`, which puts an entry in `SiteHandler`'s list for the
browser's page-leave question. On closing, the panel asks the forms through ui-library's
`src/components/Modal/AjaxModalWrapper.vue`:

```js
registerCloseCallback(() => {
	const form = $(contentDiv.value).find('form').first();
	if (form.length == 1) {
		const informationObject = {closePermitted: true};
		form.trigger('containerClose', [informationObject]);
		...
```

Only the first form in the window hears of the close.
`FormHandler.containerCloseHandler()` asks the question when that form
has changes. On "OK" it triggers `unregisterAllForms`, which clears
`SiteHandler`'s list.

The "Notes" tab (`lib/pkp/templates/controllers/informationCenter/notes.tpl`)
lists the notes before the new note's form, and for an editor each note
carries a "Delete" form (`deleteNoteForm-{id}`, `note.tpl`). With no
note, the first form is `newNoteForm`, so closing asks (step 4). With a
note, the first form is the first note's "Delete" form, which never
changes, so the window closes without asking (step 10). Since no
`containerClose` reached `newNoteForm`, nothing unregisters it: the
form's entry stays in `SiteHandler`'s list, and `pageUnloadHandler_()`
raises "Leave site?" at the next reload (step 11). The form came first
until a90c31b1e8 moved it below the list.

The repeated question at step 6 is a second, separate fault, in the
tab switch. `TabHandler.tabsBeforeActivate()`
(`lib/pkp/js/controllers/TabHandler.js`) asks the same question when a
form in the tab being left has `formChangesTracked` set. On "OK" it
triggers `unregisterAllForms` (line 148), which clears `SiteHandler`'s
list, but it leaves each form's `formChangesTracked` set. The window's
tabs keep the content of the tab being left (no `emptyLastTab`), and
reload it when it is opened again. So after the switch, `newNoteForm`
sits in the hidden "Notes" panel with `formChangesTracked` still set.
With no note it is the window's first form, and "Close" asks again
(step 6). Opening "Notes" again loads a fresh form, which ends it.

The form's `formChangesTracked` and `SiteHandler`'s list have disagreed
since ea8d4cda2f (2012). That commit moved the tab switch's check onto
each form's `formChangesTracked`, and made the window's close ask the
first form on the same flag, while "OK" at the switch went on clearing
only `SiteHandler`'s list. Before it, the switch read that list, and
the close only unregistered the first form, without asking (fa58d3dc19,
2011).

Reach:

- A file's "More Information" window (the same templates, through
  `FileInformationCenterHandler`) opens, for a manager, sub-editor or
  assistant, with the History tab's "All events" filter
  (`eventLogFilterForm`, `eventLogGridFilter.tpl`, a `ToggleFormHandler`
  that tracks no changes) as its first form. For them its "Close" never
  asks, with notes or without, and leaves the same stray "Leave site?"
  (checked on screen, all three apps; spec U36 [A18](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U36-submission-files.md#a18)).
  `SubmissionFileEventLogGridHandler::getFilterForm()` gives an author
  no such filter, so an author's file window behaves like the notes
  case (checked in the code).
- "Close", Escape and a click beside the window are one path: the side
  panel (`SideModal.vue`, `handleClose()`) runs the wrapper's close
  callback for each (checked in the code; on screen for the notes, Escape
  with the cursor out of the box too, and for the "Identifiers" tabs
  "Close" only). Escape with the cursor in the box does nothing.
- The tabbed item windows (`TabHandler` without `emptyLastTab`) keep
  the first tab's form in the window when "Identifiers" opens, so it
  stays the first form: `articleGalleyForm` (OJS), `preprintGalleyForm`
  (OPS), `editChapterForm` and `addPublicationFormatForm` (OMP), ahead
  of the tab's `publicIdentifiersForm`, which holds the Publisher ID box
  and each identifier plugin's fields (checked on screen with a
  Publisher ID on `main` and 3.5, all three apps; spec U44
  [A17](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U44-identifiers.md#a17)).
  On 3.3 the DOI plugin's fields join that form (checked in the
  code).
- Every other legacy window opened in a side panel goes through the same
  close check: any whose typed-in form is not its first one drops the
  typing the same way (checked in the code; no other such window was
  walked).
- `tabsBeforeActivate()` serves every legacy tab set (`TabHandler`):
  among them the file metadata window, an issue's window, the review
  form editor and the import/export plugin pages (checked in the code).
  A tab's forms keep `formChangesTracked` set after "OK" in each of
  them. In the review form editor (`editReviewForm.tpl`, no
  `emptyLastTab`) the hidden "Review Form" tab's `reviewFormForm` stays
  the window's first form after the switch to "Form Items", so "Close"
  asks again (steps 17 to 22). Only a window's close check reads the
  flag later, so the repeated question shows in windows only: a tab set
  on a full page, such as the import/export plugins, never asks again.
- 3.4 and 3.3 open these windows through the legacy `AjaxModalHandler`,
  whose `ModalHandler.modalClose()` asks the first form the same way;
  the templates and `TabHandler` are the same there (checked in the
  code).

## Proposed fix

Two changes, proposed as one fix because each one alone leaves a
symptom. In the wrapper, ask the form that holds changes, wherever it
sits. In `TabHandler`, clear `formChangesTracked` on the forms whose
changes a switch has just discarded. With the wrapper change alone, the
hidden "Notes" form, still flagged after a tab switch, would be found
as the changed form on closing, so "Close" after a switch would ask
again whether or not the submission has notes.

```diff
--- a/lib/ui-library/src/components/Modal/AjaxModalWrapper.vue
+++ b/lib/ui-library/src/components/Modal/AjaxModalWrapper.vue
 registerCloseCallback(() => {
-	// eslint-disable-next-line no-unused-vars
-	const form = $(contentDiv.value).find('form').first();
+	// Ask the form that holds unsaved changes, wherever it sits in the window
+	// (the notes window lists a delete form per note above the new note's form);
+	// with none changed, the first form hears of the close as before
+	const forms = $(contentDiv.value).find('form');
+	const changedForms = forms.filter(function () {
+		return (
+			$.pkp.classes.Handler.hasHandler($(this)) &&
+			$.pkp.classes.Handler.getHandler($(this)).formChangesTracked
+		);
+	});
+	const form = (changedForms.length ? changedForms : forms).first();

--- a/lib/pkp/js/controllers/TabHandler.js
+++ b/lib/pkp/js/controllers/TabHandler.js
 			} else {
 				this.trigger('unregisterAllForms');
+				// The changes are discarded (the tab reloads its content when it
+				// is opened again), so its forms no longer hold unsaved data.
+				this.$currentTab_.find('form').each(function() {
+					var handler;
+					if ($.pkp.classes.Handler.hasHandler($(this))) {
+						handler = $.pkp.classes.Handler.getHandler($(this));
+						if (handler.formChangesTracked) {
+							handler.unregisterForm();
+						}
+					}
+				});
 			}
```

The diff against the app root is
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/activity-log-close-drops-typed-note/fix.diff),
and it applies unchanged to all three apps. Both changes follow code
already there. `tabsBeforeActivate()` itself finds a changed form among
all the tab's forms with `Handler.getHandler(...).formChangesTracked`.
`WizardHandler.checkForm_()` calls `unregisterForm()` on a form whose
changes the user has agreed to drop, and the close link
`TabHandler.addTab()` adds to a tab calls it on every form of the tab
it closes. The question, its "OK" and the
`unregisterAllForms` that clears the page-leave list stay in
`FormHandler.containerCloseHandler()`, so the window still asks once.

It was tried on `main` in all three apps. With the fix, step 6 closes
without a question, step 10 asks and "OK" closes, and step 11 reloads
without "Leave site?". The paths the fix must leave alone behaved the
same with the fix and without it: the tab switch still asks and
"Cancel" keeps the text, and a note added with "Add Note" and an
untouched window close without a question.

The same diff was tried on 2026-10-19 on the "Identifiers" tabs, on
`main` in all three apps. With the fix, step 14 asks, "Cancel" keeps
`h19n` in the box and "OK" closes, and the reload at step 15 asks
nothing. Three neighbouring paths behaved the same with the fix and
without it, each reloading without a question afterwards:

- "Identifiers" with nothing typed, then "Close": no question.
- `h19n` typed, the first tab pressed and its question answered "OK",
  then "Close": no question.
- A change on the first tab, then "Close": the question, as before.

On 2026-12-01 the same diff was tried on the review form window, on
`main` for journals and presses. With the fix, step 22 closes without a
question, and the control's "Close" after "Review Form" still asks
nothing. Two neighbouring paths behaved the same with the fix and
without it:

- A changed "Title", then "Close": the question; "OK" closes.
- A changed "Title", "Form Items" answered "Cancel" (the window stays on
  "Review Form" with the change), then "Close": the question again;
  "OK" closes, and the saved title is kept.

**Alternatives:**

- Ask from `SiteHandler`'s page-leave list instead of the forms. That
  list is page-wide, so it cannot tell this window's forms from a form
  changed elsewhere on the page.
- Put the new note's form above the list again. That fixes only this
  window: in the file window the History tab's "All events" filter
  stays first.
- Empty the tab being left (`emptyLastTab`) in this window. That ends
  the repeated question here only, and every other tab set keeps the
  stale flag.

**What goes with it:**

- No stored data to repair, no API or plugin hook touched.
- A legacy window whose second form has changes will now ask on closing.
  That is the intended reach, the file window (U36 A18) included.
- The test: an e2e scenario of the Steps in pkp-e2e (a Planned item in
  spec U38; the kept script below takes them today). A ui-library unit
  test would need a mock of the legacy handler registry
  (`$.pkp.classes.Handler`), which its test setup does not provide.
- Backport: 3.5 takes the diff as it stands. On 3.4 and 3.3 the
  wrapper's change would go into `ModalHandler.modalClose()`, with the
  same `TabHandler` change. That backport has no diff and was not
  tried.

Medium: two separate faults in the change tracking, a few lines each,
but in two repositories (pkp-lib and ui-library), and the change of
close check reaches every legacy window.

## Evidence

- Kept scripts, each taking its Steps on an install loaded with the
  default dataset and reading what the browser asked at each step:
  - notes, steps 1 to 11, signed in as `dbarnes`:
    [shared/playwright/checks/issues/activity-log-close-drops-typed-note/walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/activity-log-close-drops-typed-note/walk.js)
    (helpers in `lib.js` beside it);
  - "Identifiers" tabs, steps 12 to 16 with their preconditions and the
    control:
    [shared/playwright/checks/issues/identifiers-tab-close-drops-typed-value/walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/identifiers-tab-close-drops-typed-value/walk.js)
    (it reads the database only to confirm nothing was saved);
  - review form editor, steps 17 to 22 and the control, signed in as
    `rvaca`:
    [shared/playwright/checks/issues/review-form-close-asks-again/walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-close-asks-again/walk.js).

  Each runs under pkp-e2e's probe runner,
  `node bin/probe.js <apps> <script>`, and has a neighbour mode that
  walks the paths the fix must leave alone.
- Walks, on PKP's default test dataset, PostgreSQL, `main` and 3.5: the
  notes on all three apps (pkp/datasets 566bb1f, 2026-10-03), the
  "Identifiers" tabs on all three apps (eaf024c5, 2026-10-18), the
  review form editor on OJS and OMP (45d4a191, 2026-11-30). Each gave
  the same result on both lines, with no failed request and no script
  error. The browser's questions are the `confirm()` and `beforeunload`
  dialogs the page raised.
- The fix trials: `fix.diff` applied to the `main` checkouts (JavaScript
  rebuilt), the dataset reloaded before each run, then the script, then
  its neighbour mode with the fix and again after reverting it.
- The "Leave site?" at step 15 is the stray page-leave entry, not a
  side effect of the closing: on OJS `main` it came both with the
  reload sent as soon as the window was gone and ten seconds later, and
  not at all with the fix in.
- Tips (2026-10-04; 2026-10-19; 2026-12-01):
  - `main`: pkp-lib 987776cd04 (OJS) and 3dc90c81a6 (OMP, OPS); 042726ebf6; 3e56836292. ui-library 64d67363 and 280f98c5; 99abe252; 9d1430bf.
  - 3.5: pkp-lib 771474347e (OJS) and cf3f984335 (OMP, OPS); 092ec34b0f; c0a2734ef7. ui-library d4e01883; 2576e00a; 2174c7e2.
  - 3.4 (code): pkp-lib 767353f4fe; a71d6bd2ca; 875733ba76. ui-library ee684b34.
  - 3.3 (code): pkp-lib ac3fa73402; 5e84acd11b; 6ef2dd2cdb. ui-library 96959f9e.
- Code reads, on every line unless named: `AjaxModalWrapper.vue` and
  `SideModal.vue` (`main`, 3.5); `ModalHandler.modalClose()` (3.4,
  3.3); `TabHandler.js`, `FormHandler.js` (`containerCloseHandler`,
  `unregisterForm`), `SiteHandler.js` (`unsavedFormElements_`,
  `pageUnloadHandler_`); `notes.tpl`, `note.tpl`, `newNoteForm.tpl`,
  `informationCenter.tpl`; ui-library's `WorkflowPage.vue`
  `openActivity()` and each app's `templates/workflow/workflow.tpl`
  (3.4, 3.3: the "Activity Log" button); the galley windows'
  `editFormat.tpl` (`articleGalleys/` in OJS and in OPS 3.3,
  `preprintGalleys/` in OPS from 3.4), OMP's `editChapter.tpl` and
  `catalogEntry/editFormat.tpl`, `publicIdentifiersForm.tpl` and each
  line's `plugins/pubIds/` (URN in OJS and OMP; on 3.3 the DOI plugin
  in all three apps, OMP's covering chapters and formats through
  `enableChapterDoi` and `enableRepresentationDoi`); OMP's
  `PublicationFormatGridHandler::editFormat()`, which shows
  "Identifiers" only for a format that is not remote, hence the added
  format; `editReviewForm.tpl` (no `emptyLastTab`).
- Introduced: blame on the wrapper's line leads to ui-library bca29726a
  (2023-11-27, the side panel), which copied `ModalHandler.modalClose()`'s
  choice of the window's first form. That choice dates from pkp-lib
  fa58d3dc19 (2011-12-06), where the close only unregistered that form,
  without asking. The question came with ea8d4cda2f (2012-07-24,
  "*6725* use events for tracking form changes, fix in general";
  GitHub names its author jnugent, and it has no PR), which is also
  where `TabHandler`'s `unregisterAllForms` on "OK" (line 148) blames
  to. At its parent the switch asked `SiteHandler.isFormUnsaved()` and
  "OK" cleared that list (`unregisterAllUnsavedFormElements()`); the
  commit made the switch and the close read the form's own
  `formChangesTracked` and left "OK" clearing the list alone. The close
  read the right form in the notes window until a90c31b1e8 moved the
  new note's form below the notes list; before it (pkp-lib 002fb605a8,
  2013) the form came first. GitHub's `commits/a90c31b1e8…/pulls` names
  `pkp/pkp-lib#1648` as its pull request.
- Upstream: pkp/pkp-lib, pkp/ui-library, pkp/ojs, pkp/omp and pkp/ops,
  issues and pull requests, searched by the symptom's words ("note",
  "close", "unsaved", "continue without saving", "data on this form has
  changed", "Leave site", "galley", "chapter", "publication format",
  "identifiers", review form, a warning shown twice) and by
  `containerClose`, `formChangesTracked`, `dataHasChanged`,
  `AjaxModalWrapper`, `registerCloseCallback`, `unregisterAllForms`,
  `TabHandler` and `tabsBeforeActivate`; no match.
  `pkp/pkp-lib#7869` (a multilingual field closing a window on "Save",
  3.3) and `pkp/pkp-lib#4352` (the question at a tab switch repeating
  after "Cancel", closed 2019) are other faults.
- Not driven, and so unverified on screen: 3.4 and 3.3; the other
  legacy windows whose typed-in form is not the first one (the file
  window apart); on the "Identifiers" tabs a URN or DOI suffix (the walk
  types a Publisher ID; they sit in the same form), Escape and a click
  beside the window, and a format file's "Edit a file"; Escape and a
  click beside the review form editor. MySQL not checked; the fault is
  in the browser's script and does not depend on the database.
