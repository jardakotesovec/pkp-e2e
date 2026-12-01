# On the open submission wizard, the side menu's "Start A New Submission" does nothing

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the side menu is plain links)
  - 3.3: none (code; the side menu is plain links)
- **Introduced** `pkp/ui-library#418` for `pkp/pkp-lib#7495` · [619f90a9a3](https://github.com/pkp/ui-library/commit/619f90a9a38cf0e88aab74bd0b081ea4b7ed9f70) · 2024-10-03 · Jarda Kotěšovec (jardakotesovec)
- **Upstream** `pkp/pkp-lib#11579` (open), the same dead entry on the "Submission complete" page that follows "Submit": the same cause, which the fix below also resolves, so this report can go there as a comment
- **Tracked in** spec U21 [A29](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U21-submission-wizard.md#a29)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An author on any step of the submission wizard ("Make a Submission:
Upload Files", for example) who clicks the side menu's "Start A New
Submission" stays where they are: the address, the heading and the step
rail do not change, no dialog appears and the start form does not open.
They expect the "Make a Submission" start form, as the entry opens from
any other screen.

The draft stays as it was. Clicking "My Submissions" first and the entry
there opens the start form, but the page gives no hint of that.

## Impact

- **Lost**: nothing; only the click has no effect.
- **Who**: anyone who wants to start a second submission while one is
  open in the wizard, or who clicks the entry to get out of the wizard.
- **Way round**: "My Submissions" in the side menu, then "Start A New
  Submission" there.

Low: the next submission starts one click later. It would be medium if
users took the dead entry for a broken journal and gave up on the
second submission.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `main` (OMP and OPS the same, with the words
  in brackets), freshly loaded: the submission ids in step 3 are the
  next free ones there.
- Nothing else: step 3 creates one draft.

1. Sign in as `ccorino` (Carlo Corino, Author) [OMP: `aclark`, Arthur
   Clark]. The dashboard opens on "My Submissions".
2. In the side menu click "Start A New Submission". The "Make a
   Submission" start form opens.
3. Type the title "ir1201p sidebar" and select the section "Articles"
   [OMP: leave the submission type as it is; OPS: no section list
   shows, the server's one section is chosen for you]. Tick "Yes, my
   submission meets all of these requirements." and "Yes, I agree to
   have my data collected and stored according to the privacy
   statement.", and click "Begin Submission". The wizard opens on "Make
   a Submission: Upload Files", at
   `/index.php/publicknowledge/en/submission?id=21#files` [OMP `id=19`,
   OPS `id=20`; 3.5: "Make a Submission: Details", at `…#details`].
4. In the side menu click "Start A New Submission". [3.5: the entry
   sits inside the side menu's "My Submissions as Author" group, which
   is folded on the wizard: click "My Submissions as Author" first to
   unfold it.]

**Expected.** The "Make a Submission" start form with "Begin
Submission", as from any other screen. The draft from step 3 stays in
"My Submissions".

**Observed.** Nothing happens. The address stays
`/index.php/publicknowledge/en/submission?id=21#files` [3.5: `…#details`],
the heading "Make a Submission: Upload Files" [3.5: "Make a Submission:
Details"] and the step rail stay up, and three seconds later the page
has not reloaded. No dialog or notice shows, no request fails and the
browser console shows no error.

Control: from "My Submissions", the same entry opens the start form, as
step 2 shows.

## Cause

The side menu decides that a link pointing at the page already on
screen only needs its query parameters copied, and it treats "the same
page" as "the same path".

`useSideMenu()` in ui-library `src/composables/useSideMenu.js` gives
every linked menu item a command. In `mapItems()`:

```js
if (compareUrlPaths(window.location.href, item.link)) {
	// only update query params, without reloading page, important for dashboards
	const parsedUrl = new URL(item.link);
	const params = new URLSearchParams(parsedUrl.search);
	for (const [key, value] of params) {
		queryParams[key] = value;
	}
} else {
	window.location.href = item.link;
}
```

`compareUrlPaths()` compares only the hostname and the path. That suits
the dashboards, whose view links (`dashboard/editorial?currentViewId=active`)
name the view in their own query, so the dashboard switches views
without a reload. But one path, `…/submission`, serves three screens:
`PKPSubmissionHandler::index()` shows the start form without an `id`,
and the wizard or the "Submission complete" page with one. The entry's
link, `…/en/submission` (the `submit` item of `PKPTemplateManager` on
`main`, the `newSubmission` item on 3.5), has no query. So on
`…/submission?id=21` the command copies nothing and never navigates.

Reach:

- The "Submission complete" page, at the same `…/submission?id=…`
  address: the same dead entry (code), as `pkp/pkp-lib#11579` reports.
- The dashboards' views, whose links carry `currentViewId`: switched in
  place, as intended (walked).
- The other linked items (Settings pages, Statistics, DOIs, Tools,
  Administration): their pages have no query, so clicking the item of
  the page already open leaves it in place (read in the code; walked
  only for the start form's own entry).
- On `main`, `SideNav.vue`'s search box also calls `compareUrlPaths()`,
  with the search item's link, which carries `currentViewId=search`; it
  is not affected (code). On 3.5 `compareUrlPaths()` is private to
  `useSideMenu()` and has no other caller.

## Proposed fix

Keep the in-place update for links that name a view in their query, and
let a link without a query stay in place only when the page on screen
has no query either. In ui-library `src/composables/useSideMenu.js`
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/wizard-sidebar-start-does-nothing/fix.diff)):

```diff
+export function isSamePage(currentUrl, link) {
+	if (!compareUrlPaths(currentUrl, link)) {
+		return false;
+	}
+	return new URL(link).search !== '' || new URL(currentUrl).search === '';
+}
 …
-					if (compareUrlPaths(window.location.href, item.link)) {
+					if (isSamePage(window.location.href, item.link)) {
```

It keeps the intent of 619f90a9a3: every dashboard view link carries
`currentViewId`, so the dashboards still switch views without a reload.
On `main`, `compareUrlPaths()` keeps its meaning for the search box.

The same change resolves `pkp/pkp-lib#11579`: the "Submission complete"
page's address also carries `?id=`, so the entry navigates there too
(read in the code; that page was not walked). One PR can close both.

Tried on OJS, OMP and OPS `main`: step 4 opened the start form, with the
draft kept. With the fix in and out alike, `dbarnes` switched the
dashboard from "Assigned to me" to "Active submissions" without a
reload, and clicking the entry on the start form itself left the form
in place.

**Alternatives**

- Compare the whole address, query included. That reloads the dashboard
  on every view switch, which is what the branch was added to avoid.
- Always navigate for links without a query. That also reloads a
  Settings or Statistics page when its own item is clicked, which today
  stays put.
- Give the start form an address of its own (`submission/start`). That
  moves an address that bookmarks and the app's own links use, for a
  fault in the menu.

**What goes with it**

- No stored data, REST API or plugin hook changes.
- Backport: on `stable-3_5_0`, `compareUrlPaths()` is a function inside
  `useSideMenu()`, so the new check goes there as a private function
  rather than an export; the logic is the same.
- Guard: a new vitest file, `src/composables/useSideMenu.test.js`, next
  to `useDate.test.js` and the other composable tests, for
  `isSamePage()`: a dashboard view link on another view, a link without
  a query on `submission?id=21`, and a link without a query on its own
  page.

Small: one check in one composable, following its own `compareUrlPaths()`,
and a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/wizard-sidebar-start-does-nothing/walk.js),
  helpers in `lib.js` beside it. `MODE=walk` (default) takes the Steps;
  `MODE=nb` is the neighbour check of the fix trial. A page marker set
  before each click tells a reload from an in-place change. On an
  install freshly loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/wizard-sidebar-start-does-nothing/walk.js`
- Walked on OJS, OMP and OPS, `main` and `stable-3_5_0`, on PostgreSQL;
  datasets pkp/datasets 45d4a191 (2026-11-30). No request failed, no
  script error and no browser dialog was recorded. MySQL not checked
  (the fault is in the browser).
- Tips: `main` OJS 36e281175d, OMP 627e18273, OPS f1d90ebc59 (lib/pkp
  3e56836292, lib/ui-library 9d1430bf); `stable-3_5_0` OJS 39e61ecc49,
  OMP ba0940440, OPS 36393b60f6 (lib/pkp c0a2734ef7, lib/ui-library
  2174c7e2); `stable-3_4_0` OJS 5562ca3959, pkp-lib 875733ba76,
  ui-library ee684b34; `stable-3_3_0` OJS 93dbc583ca, pkp-lib
  6ef2dd2cdb, ui-library 96959f9e.
- Code reads:
  - `main` and 3.5: ui-library `useSideMenu.js` `mapItems()` and
    `compareUrlPaths()` (the same in OJS, OMP and OPS on each line),
    `SideMenu.vue` (the item's anchor has `@click.prevent`, so the
    browser does not follow the link itself), `useQueryParams.js`;
    lib/pkp `PKPTemplateManager` and `PKPSubmissionHandler::index()`.
    On `main` only, `SideNav.vue`'s `compareUrlPaths()` call.
  - Other pages that keep state in the query. The dashboard adds the
    workflow window's parameters only while that window is open over
    the side menu, and the user comments page adds `commentId` only
    while a comment's window is open, so neither meets a query-less
    menu link of its own path while the menu can be clicked.
  - 619f90a9a3 is in every 3.5 tag from 3_5_0-0; the `…/submission`
    menu item is older.
  - 3.4 and 3.3: lib/pkp `templates/layouts/backend.tpl` renders the
    side menu as plain `<a :href>` links with no script command, and
    ui-library has no `useSideMenu.js`; on 3.3 the wizard lives at
    `submission/wizard`.
- `pkp/pkp-lib#11579`: open, no comments or linked PR, milestone
  3.5.0-x.
- Not driven: the "Submission complete" page, the other side-menu
  items, a role other than Author on the wizard; 3.4 and 3.3.
