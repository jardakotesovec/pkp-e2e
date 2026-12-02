# Saving a review form after another manager added one breaks the "Review Forms" list until a reload

- **Severity** low
- **Effort** small
- **Kind** defect
- **Crash** script
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: OJS, OMP (code)
- **Introduced** no PR, for PKP bug 6434 · [8f42c17a3c](https://github.com/pkp/pkp-lib/commit/8f42c17a3c29f9d85f460cd10e5a856027fb8438) · 2012-11-26 · Bruno Beghelli (beghelli)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U29 [A21](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U29-review-setup-and-review-forms.md#a21)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A journal or press manager has Settings › Workflow › "Review" › "Review
Forms" open while another manager, or the same one in another browser
tab, creates a review form. Back on the first page, the manager opens a
form's "Edit", changes its "Title" and presses "Save". The window closes
with "Your changes have been saved." and the row shows the new title.
Then the page's own script fails, with no error shown: the arrow before
each form already listed no longer shows its "Edit", "Copy", "Preview"
and "Delete", and the other manager's form is not listed.

A form's "Copy" and its "Active" tick on such a page fail the same way.
"Create Review Form" and "Delete" do not, and neither does any save on a
page opened after the last form was created.

## Impact

- **Lost**: nothing; the save is stored. Until a reload, the manager
  can no longer edit, copy, preview or delete the forms that were
  listed, and does not see the new one.
- **Who**: a journal or press manager, only when another manager adds
  a form to the same list while it is open, or the same manager does in
  a second tab. That takes two people (or two tabs) on one settings page
  at once, which is rare.
- **Way round**: reload the page; it lists every form with its
  controls.

Low: nothing is lost and one reload ends it. It would be higher if a
save were lost or the reload did not restore the list.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (or `stable-3_5_0`), OJS or OMP,
  freshly loaded. It holds no review form.
- Two browsers (or a browser and a private window), so two managers are
  signed in at once.

Steps:

1. In the first browser, sign in as `rvaca` (Journal manager; Press
   manager on OMP).
2. Open Settings › Workflow, the "Review" tab, side tab "Review Forms".
   The list reads "No Items".
3. Press "Create Review Form", type `Form A u29r1` in "Title" and press
   "Save". The window closes and "Form A u29r1" is listed.
4. In the second browser, sign in as `dbarnes` (Journal editor; Press
   editor on OMP) and open the same page: Settings › Workflow ›
   "Review" › "Review Forms".
5. There, press "Create Review Form", type `Form B u29r1` in "Title"
   and press "Save".
6. Back in the first browser, without reloading, press the arrow before
   "Form A u29r1" (its "Settings"), then "Edit".
7. On the window's "Review Form" tab, change "Title" to
   `Form A u29r1 renamed` and press "Save".
8. Press the arrow before "Form A u29r1 renamed".
9. Reload the page and open "Review" › "Review Forms" again.

**Expected**: step 7 closes the window, shows "Your changes have been
saved." and the row reads "Form A u29r1 renamed"; the list is brought
up to date and lists "Form B u29r1" too. Step 8 shows the row's "Edit",
"Copy", "Preview" and "Delete".

**Observed**: step 7 closes the window, shows "Your changes have been
saved." and the row reads "Form A u29r1 renamed", but "Form B u29r1" is
not listed. The page's request for the saved row answers 200, and the
browser console then shows an uncaught error:

```
GET /index.php/publicknowledge/$$$call$$$/grid/settings/review-forms/review-form-grid/fetch-row?rowId=1  → 200
Uncaught Error: Row with id 2 not found!
```

(2 is the id of "Form B u29r1".) At step 8 the arrow turns, but nothing
shows under the row: no "Edit", "Copy", "Preview" or "Delete". Step 9
lists "Form A u29r1 renamed" and "Form B u29r1", and the arrow shows all
four controls again.

Control: when one manager creates both forms on the one page and then
renames "Form A u29r1" the same way, the row is redrawn, its arrow shows
the four controls and no error is logged.

## Cause

After a save, `ReviewFormGridHandler::updateReviewForm()` (lib/pkp,
`controllers/grid/settings/reviewForms/ReviewFormGridHandler.php` line
363) answers `DAO::getDataChangedEvent($reviewFormId)`: redraw that one
row. The page asks for it through `GridHandler::fetchRow()`
(`classes/controllers/grid/GridHandler.php` lines 795–817), which
returns the row and a `sequenceMap`, so that the page can place it: the
ids of every row the list holds in the database, in order
(`getRowsSequence()`, line 896).

On the page, `GridHandler.replaceElementResponseHandler()`
(`js/controllers/grid/GridHandler.js` line 727) puts the row in and
calls `resequenceRows(sequenceMap)` (line 358). That method moves each
listed `tr` to the end of the table body in turn, and throws
`Row with id … not found!` (line 371) on an id the page does not hold.
A form another manager created after the page loaded is such an id.

Since `sequenceMap` comes from the database, an id the page does not
hold means the page is out of date, not that the answer is wrong. The
method throws instead, halfway through:

- Each `tr` before the unknown id has been moved to the end of the
  table body without its `tr.row_controls`, which now sits above it.
  `updateControlRowsPosition()` (line 375), which would move each
  `tr.row_controls` back under its row, never runs. The arrow opens the
  next sibling `tr` when it is a `.row_controls` (`.next('.row_controls')`,
  source line 286), so it opens nothing. New forms are stored last
  (`ReviewFormForm::execute()` gives them `REALLY_BIG_NUMBER`), so every
  form listed before the other manager's is affected.
- Nothing redraws the list, so the new form stays unlisted.

pkp-lib [8f42c17a3c](https://github.com/pkp/pkp-lib/commit/8f42c17a3c29f9d85f460cd10e5a856027fb8438)
("Handle grid item addition with paging", 2012) added both halves at
once: the `sequenceMap` in `fetchRow()`, so that a redrawn row lands in
its place, and the throw in `resequenceRows()`, which until then
appended an empty set for an unknown id and went on.

Reach:

- The same page: a form's "Copy" (`copyReviewForm()`) and its "Active"
  tick (`activateReviewForm()`, `deactivateReviewForm()`) answer the
  same one-row redraw, so on a list that is out of date they fail the
  same way (code). "Create Review Form" and "Delete" do not: a new
  form's save redraws the whole list (`getDataChangedEvent()` sends no
  id for 0), and a delete is answered with `elementNotFound`, which
  carries no order (code).
- Every other legacy list that redraws one row after an action goes
  through the same two methods: 25 handlers across lib/pkp, OJS, OMP and
  OPS, among them Sections (OJS), Series (OMP), Components, User Roles,
  Navigation Menus and their items, Announcement Types, a review form's
  items, galleys and publication formats, subscriptions and their types
  (OJS), Hosted Journals and a book's chapters. Each fails the same way
  when the page lacks a row the database lists (code).
- A category list (OMP's chapters and representatives, the plugins
  list) sends the order of one category's rows
  (`CategoryGridHandler::getRowsSequence()`, line 309), so a row added
  to that category elsewhere fails the same way (code).
- Lists with paging (User Roles, OJS's subscriptions and subscription
  types, the site administrator's Users list in a journal's settings):
  before the row request, `PagingFeature.refreshGrid()`
  (`js/classes/features/PagingFeature.js` line 75) puts the page shown
  and the page size into its parameters, and `loadData()` reads them
  through `getGridRangeInfo()`, so `sequenceMap` holds that page's rows
  as stored. The same failure comes when a row added elsewhere falls on
  the page shown, and not when it falls on a later page. The paging
  feature's own update of the page links
  (`PagingFeature.replaceElementResponseHandler()`, line 108) runs after
  `resequenceRows()` and is skipped too (code).

## Proposed fix

In `GridHandler.prototype.resequenceRows()`, treat an id the page does
not hold as a sign that the page is out of date, and redraw the whole
list instead of throwing
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-save-stale-list-loses-controls/fix.diff)):

```diff
 			if ($row.length == 0) {
-				throw new Error('Row with id ' + id + ' not found!');
+				// The server lists a row this page never received (one added
+				// since the page loaded, by another user or in another tab):
+				// the page is out of date, so redraw the whole grid instead.
+				this.refreshGridHandler();
+				return;
 			}
```

`refreshGridHandler()` with no element id is how the grid handlers
already redraw a whole list on their own (`UserGridHandler.js` line 39,
`StageParticipantGridHandler.js` line 37). It runs the features'
`refreshGrid` hook first, so a list with paging asks for the page it
shows, and `CategoryGridHandler`'s override passes a call without an id
on to the whole-list redraw. It also fires `gridRefreshRequested` and
the grid's change events again, as the row redraw did a moment before.
The fix sits in the one method every legacy list uses to place a
redrawn row, so all the lists under Reach are covered; a page that holds
every row takes the same path as today, with no extra request.

Tried on `main`, on OJS and OMP. With the fix, step 7 is followed by one
whole-list request, the list shows "Form A u29r1 renamed" and "Form B
u29r1", no error is logged, and step 8 shows "Edit", "Copy", "Preview"
and "Delete". Two cases where the page is up to date behaved the same
with the fix and without it: the Control (the renamed row redrawn
alone, no whole-list request, its four controls, no error), and "Order"
then "Cancel ordering", the other caller of `resequenceRows()` (both
forms kept in their order, no error).

**Alternatives**:

- Build the whole-list request in place
  (`$.get(this.fetchGridUrl_, …, this.replaceGridResponseHandler_)`,
  as `insertOrReplaceElement()` at line 405 does for a row with another
  number of columns): it skips the features' `refreshGrid` hook, so a
  list with paging would ask with whatever page parameters were left
  from the last request.
- Skip an unknown id and go on: the error and the lost controls go,
  but the list stays out of date, and the new form is missing until a
  reload.
- Answer review-form saves with a whole-list redraw
  (`DAO::getDataChangedEvent()` without an id): fixes this page only
  and leaves the 24 other lists as they are.
- Have the page send the ids it holds with the row request so the
  server can tell: a change to every list's requests for the same
  outcome.

**What goes with it**:

- No stored data is wrong; nothing to repair.
- Backport: `resequenceRows()` reads the same on 3.5, 3.4 and 3.3, and
  the diff applies to each as written (`patch --dry-run`). Those
  branches ship `enable_minified = On` in `config.TEMPLATE.inc.php`, so
  `js/pkp.min.js` must be rebuilt with the change.
- A test: no test opens "Review Forms" today (lib/pkp's and the apps'
  `cypress/`). A Cypress test under lib/pkp's
  `cypress/tests/integration/` fits, signed in as a manager:
  1. Open "Review Forms" and create form A on screen.
  2. Create form B from outside the page:
     `cy.window()` for `pkp.currentUser.csrfToken`, then a `cy.request()`
     POST (form-encoded) to
     `/index.php/publicknowledge/$$$call$$$/grid/settings/review-forms/review-form-grid/update-review-form`
     with `csrfToken=<token>`, `reviewFormId=` (empty, a new form) and
     `title[en]=Form B` (`ReviewFormForm::readInputData()` reads
     `title` and `description`; `title` is required in the primary
     locale).
  3. Without reloading, edit form A's "Title" and save on screen, then
     check both forms are listed and form A's arrow shows "Edit".
  Cypress fails a test on an uncaught page error by default, so
  today's throw fails it at step 3.

Small: a few lines in one pkp-lib method, and one Cypress test.

## Evidence

- The kept script, which takes steps 1 to 9 on an install freshly
  loaded from the default dataset and records, per step, the list's
  rows, the save's and the row request's answers, any whole-list
  request, the page errors and what the arrow shows:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/review-form-save-stale-list-loses-controls/walk.js)
  (helpers in `lib.js` beside it; the argument `neighbour` takes the
  Control and "Order" then "Cancel ordering"). In pkp-e2e:
  `PROBE_FEATURE=<dataset fleet's feature> PROBE_AGENT=<run folder> node bin/probe.js all shared/playwright/checks/issues/review-form-save-stale-list-loses-controls/walk.js`.
- Walked on `main` and 3.5, OJS and OMP, Chromium on PostgreSQL;
  datasets pkp/datasets f1926a14 (2026-12-02). The fix was tried on
  `main` only, applied to OJS and OMP (the same pkp-lib commit).
- Branch tips. `main`: OJS 1ecda99591, OMP 66cea36c7, OPS aa1971d626,
  each on pkp-lib 371581be02; ui-library b2cc4e3c. 3.5: OJS 39e61ecc49,
  OMP ba0940440, each on pkp-lib c0a2734ef7. 3.4: OJS 5562ca3959, OMP
  1234b7fed (both pin pkp-lib 2fe94244a7), pkp-lib branch tip
  5b230850d8. 3.3: OJS 93dbc583ca, OMP b94ac30df (both pin pkp-lib
  1e2d980a67), pkp-lib branch tip 53192a9bd9.
- Code read for 3.4 (`GridHandler.php`) and 3.3 (`GridHandler.inc.php`,
  `ReviewFormGridHandler.inc.php`): the same `sequenceMap` in
  `fetchRow()`, the same throw at both pinned pkp-lib commits and
  branch tips, the same one-row answer to a save, and the page under
  Settings › Workflow › "Review" › "Review Forms"
  (`templates/management/workflow.tpl`). OPS has no "Review" tab under
  Settings › Workflow, so no review forms.
- Upstream: the same error text shows in `pkp/pkp-lib#4319` and
  `pkp/pkp-lib#4318` (2018, a plugin switched on or off). There the
  plugins list sent ids the page could not match to its own rows, a
  different cause, fixed in `pkp/pkp-lib#4322`. `pkp/pkp-lib#8968`
  (representatives not redrawn, fixed by `pkp/pkp-lib#9036`) is another
  cause in a category list.
- Related report: U74 A20
  ([U74-A20-first-representative-not-listed.md](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/U74-A20-first-representative-not-listed.md))
  meets this throw too when a representative is added a second time,
  after a first row request failed on the server. Its cause and fix are
  in `CategoryGridHandler::getRowDataElement()`; with this fix that
  second add would redraw the list instead of throwing.
- Not walked: the walk's list held one form before the other manager's,
  so "every form listed" rests on the code; "Copy", the "Active" tick,
  the other lists under Reach, including the paged ones (on `main` the
  User Roles list has a fault of its own, U54 A1 and A5), and the fix
  on 3.5.
