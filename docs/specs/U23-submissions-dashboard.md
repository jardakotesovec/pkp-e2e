---
name: submissions-dashboard
status: verified
---

# Submissions dashboard (editorial)

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

The editorial dashboard is the editorial team's home in the backend. It is
one page per journal that lists the journal's submissions in named *views*,
such as "Active submissions", "Reviews overdue" and "Published". It has a
search box, a filter panel, and one row per submission showing where the
submission stands and what needs doing next. From here a Journal Manager,
Section Editor or assistant can find a submission, read its state at a
glance (stage, days since anything happened, review progress), take the most
common next step right from the row (assign an editor, assign reviewers),
open the full workflow in place, and delete abandoned incomplete submissions
in bulk.

This spec also owns the list machinery every backend submission list shares:
the table, the search, the filter panel, the selection mode for deleting
incomplete submissions, and the open-in-place workflow panel. The author's
own list (*[My Submissions](U22-my-submissions.md)*) and the reviewer's
assignment list ([Reviewer's review](U28-reviewers-review.md)) are separate
features that use this machinery. Their rows, views and permissions are
specified there, not here.

## Actors & permissions

**The editorial roles** on this page are **Site Administrator**, **Journal
Manager**, **Section Editor**, and the assistant-level roles (**Copyeditor**,
**Layout Editor**, **Proofreader**, **Funding Coordinator**; on a preprint
server, which has none of these, **Editorial Board Member**), called "an
assistant" below. Two scopes run through everything (Rule 3). Journal
Managers work **journal-wide**: they see every submission in the journal.
A Site Administrator works journal-wide only while also holding Journal
Manager there (otherwise, Rule 3). Section Editors and assistants work
**assigned-only**: they see and search only the submissions they are
assigned to through one of these roles. Holding Author or Reviewer alongside an
editorial role changes nothing here, except for the conflict rows of
Rule 9a. <sup>b</sup> <sup>c</sup>

| Action | Who may — and when |
|--------|--------------------|
| **Open the editorial dashboard** | • the editorial roles: from the sidebar's "Editor Dashboard" group or by its direct address<br>• a Site Administrator without Journal Manager in the journal: the address opens, scoped as Rule 3 says ⚠ [A9](#a9)<br>• any other signed-in user who types the address: the access-denied page <sup>a</sup> |
| **See a submission listed** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal: every submission in the journal, in whichever views match its state<br>• Section Editor, assistants, and a Site Administrator whose editorial roles in the journal are only these: only submissions they are assigned to (Rule 3) <sup>c</sup> |
| **See the "Needs editor" view** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal, only {OJS OMP} <sup>b</sup> |
| **See the "Declined" view** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal, only. Section Editors and assistants have no view that lists declined submissions ⚠ [A1](#a1) <sup>b</sup> |
| **Open a submission's workflow ("View")** | • every editorial role, on any row listed for them, except a conflict row (Rule 9a) or an incomplete submission's row (Rule 9c) <sup>l</sup> |
| **Filter by "Assigned To Editor"** | • Journal Manager, Site Administrator: the field appears in their Filters panel only (Rule 8). A Site Administrator gets it whatever their role in the journal, also over an assigned-only or empty list [A9](#a9) <sup>i</sup> |
| **Delete incomplete submissions in bulk** | • Journal Manager, and a Site Administrator who also holds Journal Manager in the journal: over any incomplete submission in the journal (Rule 12)<br>• a Site Administrator without Journal Manager there: still offered "More Actions", over the assigned-only or empty list they get [A9](#a9)<br>• Section Editors and assistants get no "More Actions" control here at all. Authors get it on their own list ([→ deleting drafts](U22-my-submissions.md)) <sup>m</sup> |
| **Receive the monthly outstanding-tasks email** | • Journal Manager, Section Editor: active accounts with at least one outstanding item, unless they opted out {OJS OMP} (Side effects) <sup>n</sup> |

## Fields & validation

The page collects no data of its own. Its one form is the **Filters** panel
(Rule 8). Which fields the panel offers depends on the journal's setup and
the account's roles, never on which dashboard page it opens from:

| Field (UI label) | Appears when | Rules |
|------------------|--------------|-------|
| Section {OJS OPS} | the journal has more than one section, inactive ones and those restricted to editors counted ([→ Sections](U17-sections.md#inactive)) | tick one or more sections. All are listed, the inactive and editor-only ones unmarked. Applying one narrows the view to its submissions. A press never offers a series filter ⚠ [OMP1](#omp1) <sup>i</sup> |
| Assigned To Editor (labelled "Assigned to Moderator" on a preprint server {OPS}) | the account holds Journal Manager or Site Administrator | pick one or more people from a suggest list of the journal's Journal Managers and Section Editors. The list offers nothing until a name is typed <sup>i</sup> |
| Categories | the journal has at least one category | pick one or more categories <sup>i</sup> |
| Issues {OJS} | the journal has at least one issue | pick one or more issues <sup>i</sup> |
| Days since last activity | always | a slider from 0 to 180 days with a number box beside it; both show the same value, 0 while no value is applied. The slider moves one day per arrow key and ten per Page Up or Page Down. A number typed in the box moves the slider when the box is left or Enter is pressed, rounded to a whole day and kept between 0 and 180: 999 becomes 180, a negative number or an emptied box 0. "Apply Filters" pressed straight after typing applies the typed number. The field keeps only submissions idle for at least that many days; 0 means no restriction <sup>i</sup> |

## Rules & state

<a id="views-sidebar"></a>
1. **Where it lives.** The backend sidebar shows an **"Editor Dashboard"**
   menu group to every holder of an editorial role. Its entries are the
   dashboard's views, each with a live count badge. Choosing one opens the
   list filtered to that view. At the top of the group sits a search box
   labelled "Search submissions" (Rule 7). The count badge of "Reviews
   overdue" is colored to draw attention, whatever it counts, zero
   included; the other badges are plain {OJS OMP}. Accounts that also hold
   Reviewer or Author see that role's own sidebar group beside this one
   (owned by [Reviewer's review](U28-reviewers-review.md) and
   *[My Submissions](U22-my-submissions.md)*), and "Start A New
   Submission" (owned by *[Submission wizard](U21-submission-wizard.md#ways-in)*).
   <sup>a</sup> <sup>d</sup>
2. **The views.** A view is a named slice of the journal's submissions. One
   submission can sit in several views at once. Which views exist depends
   on the app. A preprint server has no review or copyediting, so it has
   far fewer: <sup>b</sup>

   | View | Lists | OJS | OMP | OPS |
   |------|-------|:---:|:---:|:---:|
   | Assigned to me | submissions still in progress that the signed-in account is assigned to | ✓ | ✓ | ✓ |
   | Active submissions | every submission still awaiting an outcome, incomplete ones included | ✓ | ✓ | ✓ |
   | Needs editor | active submissions with no editor assigned yet (journal-wide accounts only, Rule 3) | ✓ | ✓ | — |
   | All in submission stage | active submissions sitting on the Submission stage | ✓ | ✓ | — |
   | Needs reviews | submissions in review with fewer confirmed reviews than the journal requires | ✓ | ✓ | — |
   | Awaiting reviews | submissions in review with reviews still outstanding | ✓ | ✓ | — |
   | Reviews submitted | submissions in review with at least one review submitted | ✓ | ✓ | — |
   | Reviews overdue | submissions in review with an overdue review request or review | ✓ | ✓ | — |
   | Author revisions submitted | submissions whose authors have delivered requested revisions | ✓ | ✓ | — |
   | All in review stage | active submissions on the Review stage; on a press, both of its review stages under the one entry | ✓ | ✓ | — |
   | All in copyediting stage | active submissions on the Copyediting stage | ✓ | ✓ | — |
   | All in production stage | active submissions on the Production stage | ✓ | ✓ | ✓ |
   | Scheduled for publication | submissions scheduled but not yet published | ✓ | ✓ | ✓ |
   | Published | published submissions | ✓ | ✓ | ✓ |
   | Declined | declined submissions (journal-wide accounts only, Rule 3 ⚠ [A1](#a1)) | ✓ | ✓ | ✓ |

   Every view honors the account's scope (Rule 3): "All in submission
   stage" for a Section Editor means *their* submissions on that stage.
   "Assigned to me" is the landing view. It differs from "Active
   submissions" even for a Journal Manager, because it lists only
   submissions the account is itself assigned to. <sup>b</sup> <sup>c</sup>
<a id="scope"></a>
3. **Scope.** Journal Managers see the whole journal. A Site
   Administrator does so only while also holding Journal Manager there;
   creating a journal makes its creator one, and one with no role there
   cannot be arranged on a test install. Section Editors and assistants
   see only submissions where they are listed as a participant through
   that editorial role, and so does a Site Administrator whose editorial
   roles there are only these, with no "Needs editor" or "Declined" view.
   A Site Administrator left with Reader alone, or with Reviewer alone
   {OJS OMP}, gets a page that lists nothing under an "Error" dialog;
   left with Author alone, one that lists nothing and shows no message
   [A9](#a9). An assignment
   as Author or Reviewer does not surface a submission on *this* dashboard;
   it surfaces on My Submissions or the reviewer's list instead. The scope
   applies uniformly to views, search and counts. <sup>c</sup>
4. **Addresses.** The page's address records the current state: the view,
   the search phrase, any filters, the sort, and an open workflow panel. So
   the page can be bookmarked, shared or reloaded as it was, with two
   exceptions: <sup>e</sup>
   - the pager's current page is never recorded (page 2 cannot be
     bookmarked);
   - an address that names no view, or a view the account's sidebar does
     not offer (a Journal Manager's "Needs editor" opened by a Section
     Editor), opens the landing view, "Assigned to me", and drops the
     search phrase and the filters: the view's full list, no chip, an
     empty search box ⚠ [A18](#a18). <sup>a18</sup>

   The retired submission-list address from older versions,
   `{journal path}/submissions`, forwards to the signed-in account's home
   list. The precedence is owned by
   *[My Submissions](U22-my-submissions.md)*, "Landing". <sup>e</sup>
<a id="table"></a>
5. **The heading and the table.** The heading names the current view with
   its total, for example "Active submissions (10)", and shows a spinner
   while the list loads. The columns are **ID** (sortable), **Submissions**
   (the authors-and-title line), **Stage** (the current stage, or the
   outcome such as "Declined", named in plain text with a small colored dot
   beside it; a review stage adds its round: "Review (Round 1)" on a
   journal, "External Review (Round 1)" or "Internal Review (Round 1)" on
   a press), **Days** (days since the submission's last activity;
   sortable), **Editorial Activity** (Rule 9) and **Actions** ("View",
   Rule 11). An incomplete submission's Stage cell reads "Incomplete". The
   exception is a preprint server, which has no "Incomplete" label: there
   it reads "Production" {OPS}. A sortable header cycles through three
   states as it is clicked: descending, ascending, then unsorted. The
   address records the sort while it is on, descending or ascending. The
   third click, which switches the sort off, takes it out of the address
   and leaves the view and a search phrase there, so a reload then shows
   the default order. <sup>a5</sup> A
   screen reader is never told
   which of these states a header is in ⚠ [A15](#a15). The list pages at
   30 rows; paging a view whose submissions share a submission date and
   time repeats some and skips others {OJS OMP} ⚠ [A16](#a16). Under
   it a line reads "Showing {first} to {last} of {total}": "Showing 1 to
   30 of 31", on page 2 "Showing 31 to 31 of 31", on an empty view
   "Showing 0 to 0 of 0". Beside that line, a view holding more than 30
   rows has pager buttons: "Previous", the page numbers ("1", "2") and
   "Next". "Previous" cannot be pressed on the first page, nor "Next" on
   the last. A screen reader announces "Go to Previous"
   and "Go to Page {n}", but plain "Next" ⚠ [A10](#a10). Which page is
   showing is never part of the address (Rule 4). An empty view shows a
   single "No Items" row. A screen reader hears "Loaded" when a search, a
   sort or a view chosen in the sidebar asks for a new list, and when the
   page opens at its address with no view named, as signing in does. It
   hears it before the rows arrive, and hears nothing when the page opens
   at an address that names its view, as every reload does ⚠ [A19](#a19).
   Nothing of it shows on screen.
   The author's and reviewer's lists reuse this table with their own
   columns (theirs have no "Days"). <sup>f</sup>
<a id="search"></a>
6. **Search within a view.** The search box above the list ("Search
   submissions, ID, authors, keywords, etc.") narrows the *current view*
   when Enter is pressed; typing alone narrows nothing. The heading keeps
   the view's name and the count follows. <sup>g</sup>
   - **A number** lists the submission with that ID, and also every
     submission whose title contains those digits, even inside a longer
     number: for example, "116" lists submission 116, "Report number 116
     on lakes" and "Code 1167 river notes". The sidebar's box (Rule 7)
     matches a number the same way.
   - **The chips.** An active search shows as a chip, "Search: {phrase}",
     above the table, with an X to clear it. "Clear Filters" appears
     beside the chips whenever panel filters are active (Rule 8b).
   - **Switching views** clears the search: the chip goes and the box
     empties. A phrase typed without pressing Enter stays in the box on the
     next view, which shows its full list with no chip.
<a id="search-view"></a>
7. **Global search.** The sidebar's "Search submissions" box searches
   *everything the account can reach*, regardless of state: the whole
   journal for a journal-wide account, and their assigned submissions for
   an assigned-only one (the Rule 3 scope, so a
   submission they merely authored stays out of these results too; My
   Submissions finds it). It is the one place a Section Editor can still
   find a declined or published submission of theirs ⚠ [A1](#a1).
   Submitting it opens the **"Search Results"** view with the phrase as a
   chip. The in-page search box disappears there, because the sidebar box
   owns the phrase. Filters still work on top of the results. The page
   leaves the view only when the phrase and every filter are cleared; it
   then returns to the view the search started from. Clearing the phrase
   alone, with a filter chip still active, stays on "Search Results".
   On an install running in strict mode (Settings bullet 4), every
   search from this box fails ⚠ [A17](#a17). <sup>h</sup>
<a id="filters"></a>
8. **Filters.** The "Filters" button opens a side panel titled "Filters":
   "Close" at its top, the Fields table's fields, and "Clear Filters" and
   "Apply Filters" at its foot. <sup>i</sup>
   - 8a. **Applying.** "Apply Filters" closes the panel, narrows the
     current view, and puts one chip per chosen value above the table,
     each with an X that drops that value alone. Two sections ticked list
     the submissions of both under two chips, "Section: Archive" and
     "Section: Main"; pressing the X on "Section: Archive" leaves only the
     "Section: Main" chip, and the list narrows to that section's
     submissions. Reopening "Filters" shows the applied choices in their
     fields. Filters combine
     with the search phrase. Switching views clears them.
   - 8b. **Clearing and closing.** The panel's own "Clear Filters" only
     empties its fields: the panel stays open, and the list keeps its
     chips and count. "Apply Filters" then drops every filter; "Close"
     keeps them, and the panel reopens showing them. The "Clear
     Filters" beside the chips (Rule 6) drops every filter at once and
     keeps the search phrase with its chip.
   - 8c. **Unapplied changes.** Closing the panel without "Apply Filters"
     drops the changes made in it without asking: the list stays as it
     was and the panel reopens without them.
<a id="activity"></a>
9. **The Editorial Activity cell** tells the team what state the submission
   is in, and offers the next step where there is an obvious one. Exactly
   one of the following renders, checked in this order: <sup>j</sup>
   - 9a. **Conflict rows.** When the signed-in user is on the submission as
     an author (and not through any editorial role), the cell reads "You
     cannot access this submission as a Journal Manager since you are the
     author. To view it, go to \"My Submissions\"". The wording says
     "Journal Manager" whoever is looking, on every app ⚠ [A3](#a3). The
     row offers no buttons at all: no "View", and no activity-cell action
     such as "Assign Editor". The same applies when they are on it as a
     reviewer; the notice then points to "Review Assignments" instead
     {OJS OMP}. Only journal-wide accounts ever see these rows (Rule 3).
     <sup>j</sup>
   - 9b. **Declined**: "Declined during the {stage} stage." A decline on
     the Submission stage reads "Declined during the Submission stage."
     On a preprint server, where the decline is taken on Production, it
     reads "Declined during the Production stage." A review-stage decline
     reads "Declined during the Review stage." on a
     journal, and "Declined during the External Review stage." or
     "Declined during the Internal Review stage." on a press. This shows
     on the "Declined" view, and the row keeps its "View". <sup>j</sup>
   - 9c. **Incomplete submission**: a **"Complete submission"** button. It
     takes the editor into the *author's* submission wizard for that draft
     ⚠ [A2](#a2). The row has no "View". What follows is owned by
     *[Submission wizard](U21-submission-wizard.md)*.
   - 9d. **Submission stage, no editor assigned** {OJS OMP}: an **"Assign
     Editor"** button that opens the "Assign Participant" window (the form
     is owned by [Stage participants](U35-stage-participants.md)). Once an
     editor is assigned, the cell goes quiet. <sup>j</sup>
   - 9e. **In review** {OJS OMP}: the review-round states, in the round's
     own vocabulary. See Rule 10 for the per-reviewer indicators that
     accompany most of them:
     - no reviewers on the current round yet: an **"Assign Reviewers"**
       button that opens the Add Reviewer window
       ([→ finding a reviewer](U27-reviewer-assignment-and-management.md#search));
     - revisions asked of the author: "Revisions requested from author"
       (this round) or "Revisions requested from the author to be taken to
       a new review round" (resubmit). The "Request Revisions" decision's
       "Require New Review Round" choice picks between the two
       ([→ decisions](U26-review-stage-and-rounds.md#decisions));
     - revisions delivered: "Revisions submitted", plus "New review round
       to be created" when they answer a resubmit decision;
     - all reviews confirmed: "All reviews are confirmed and a decision is
       needed." Where the journal counts a minimum, it reads "Minimum
       required number of reviews have been confirmed. A decision is
       needed." instead. A round whose every reviewer was cancelled or
       declined reads the all-confirmed sentence too, though it holds no
       review ⚠ [A20](#a20);
     - otherwise: the per-reviewer indicators alone.
   - 9f. **In review, with recommending editors on board** {OJS OMP},
     checked before 9e.
     - A deciding editor assigned to the submission reads "Recommending
       Editors are tasked to advise the next steps for this submission"
       where 9e would show "Assign Reviewers", the reviewers' indicators
       or the all-confirmed sentence; then "An editorial recommendation has been received" /
       "All editorial recommendations have been received, and a decision
       is required." as recommendations land.
     - A Journal Manager not assigned to the submission reads
       "Recommending Editors are tasked to advise the next steps for this
       submission" too, also with no indicators, once the round has a
       reviewer. While it has none, their cell offers "Assign Reviewers".
     - A recommending editor reads the round as 9e until they record
       theirs: "Assign Reviewers" while it has no reviewers, the
       reviewers' indicators otherwise. Once they have recorded it, the
       cell reads "Recommendation has been made by you."
       ([→ recording one](U26-review-stage-and-rounds.md#recommendations)). <sup>j</sup>
   - 9g. **In copyediting** {OJS OMP}: "Copyedited Files Uploaded: {count}".
   - 9h. **Scheduled into an issue** {OJS}: "To be published in issue
     {issue}".
   - 9i. Otherwise the cell is empty. That is the case for a
     Submission-stage row with its editor assigned, and for most rows on a
     preprint server.
<a id="review-indicators"></a>
10. **Per-reviewer activity indicators** {OJS OMP}. Wherever Rule 9e shows
    them, the cell carries one small round indicator per reviewer on the
    current round, declined and cancelled ones included. For requests and
    ongoing reviews it is a countdown ring with the days left (or overdue).
    An overdue request's ring turns the attention color, the one the
    "Reviews overdue" badge carries (Rule 1); an overdue review shows
    instead as a disc filled with that color, its days inside. The days
    are calendar days in the site's time zone, the one the installation's
    configuration file sets (no screen shows or changes it): a date due
    tomorrow reads 1 at any hour of today, whatever the browser's time
    zone ⚠ [A21](#a21). Once there is an outcome (submitted,
    confirmed, declined, cancelled) it is an icon. Clicking one opens a
    popover with the reviewer's name, the review type, a status sentence,
    and up to three buttons: <sup>k</sup>

    | Reviewer status (popover headline) | Buttons offered |
    |------------------------------------|-----------------|
    | "Awaiting Response from the reviewer" (first request or resent) | "Edit Due Date" · "View details" · "Unassign" |
    | "Review Request overdue by {days} days" | "Edit Due Date" · "View details" · "Unassign" |
    | "Ongoing review - request accepted" | "Edit Due Date" · "View details" · "Cancel Reviewer" |
    | "Review overdue by {days} days" | "Edit Due Date" · "View details" · "Cancel Reviewer" |
    | "Review completed on {date}" | "View unread recommendation" (then "View recommendation" once read; a review window closed within a moment of opening, before its mark as read is saved, can leave "View unread recommendation" until a page reload ⚠ [→ Reviewer assignment & management](U27-reviewer-assignment-and-management.md#a32)) |
    | "Review was confirmed by editor" | "View recommendation" |
    | "Review Request declined on {date}" | "Resend Review Request" · "View details" · "Cancel Reviewer" |
    | "Review request cancelled by editor" | "Reinstate Reviewer" (it opens the window the Reviewers panel's "Reinstate Reviewer" opens) |

    On a journal the completed-review popover also names the reviewer's
    recommendation. A press shows the completed sentence without one.
    An assigned Section Editor gets the same indicators, popovers and
    working buttons as a Journal Manager. An assigned assistant gets the
    same popovers and buttons, but declined and cancelled reviewers show
    no indicator at all for them ⚠ [A7](#a7).
    Every button opens the same window it would open from the workflow's
    Reviewers panel, and the list refreshes afterwards. The flows
    themselves are owned by *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*
    ([deadlines](U27-reviewer-assignment-and-management.md#due-dates),
    [reading and confirming](U27-reviewer-assignment-and-management.md#read-review),
    [unassign vs cancel](U27-reviewer-assignment-and-management.md#unassign)). <sup>k</sup>
<a id="open-in-place"></a>
11. **"View" opens the workflow in place.** The submission's workflow opens
    as a panel over the list. The address records which submission, and
    which of its panels, is open, so the state can be bookmarked or shared,
    and reloading such an address reopens the panel. Closing it returns to
    the list exactly as it was left, refreshed. What the panel contains
    belongs to
    [→ the workflow screen](U24-workflow-screen-and-stage-access.md#workflow-entry)
    and the stage features. <sup>l</sup>
<a id="bulk-delete"></a>
12. **Bulk cleanup of incomplete submissions.** "More Actions" (the "…"
    button above the list) offers **"Delete Incomplete Submissions"**. On
    this dashboard only Journal Managers and Site Administrators get it (a
    Site Administrator whatever their role in the journal [A9](#a9)),
    and it is grayed out while the current page of the list has no
    incomplete rows. Choosing it puts the list in selection mode: a
    checkbox appears on each incomplete row (only those), with
    **"Delete Incomplete Submissions"** and **"Cancel"** buttons above. The delete
    button stays disabled until something is ticked. Pressing it opens the
    "Confirm Delete of Incomplete Submissions" dialog ("Are you sure you
    want to delete the selected items? This action cannot be undone. Please
    confirm to proceed.") with **"Confirm"** and **"Cancel"**. Confirm
    deletes the ticked submissions permanently. Cancel, in the dialog or
    above the list, leaves selection mode with nothing deleted. Changing
    the view, the search or the filters leaves selection mode too: the
    checkboxes and both buttons go, and nothing is deleted. The same
    machinery serves the author's own list with its own permissions
    ([→ deleting drafts](U22-my-submissions.md)). <sup>m</sup>
13. **Counts stay current.** The sidebar badges and the heading's total
    update in place, without a reload, after anything done from this screen
    that changes them: a bulk deletion of incomplete submissions from the
    list (Rule 12), an assignment made from a row, a decision taken in the
    workflow panel before closing it, and a submission deleted from inside
    its workflow panel, after which the badges and the total follow within
    a few seconds. <sup>d</sup>

## Side effects

- The dashboard itself is a read-and-launch surface. Listing, searching and
  filtering send nothing and log nothing. <sup>o</sup>
- Deleting incomplete submissions removes them permanently. There is no
  email and no undo; they vanish from every list, including the authors'
  own.
- Actions launched from rows and popovers (assign editor, assign reviewers,
  edit due date, cancel…) carry the side effects of their owning features
  (*Stage participants*, *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*).
- **The monthly outstanding-tasks email** {OJS OMP}. On the first of each
  month, every active Journal Manager and Section Editor with outstanding
  work gets one email, "Outstanding editorial tasks for {journal}", sent
  from the journal's principal contact. It lists up to 20 of their assigned
  submissions that are waiting on them: a new submission awaiting first
  review; review rounds needing reviewers, awaiting reviews, with reviews
  ready or overdue, or with revisions submitted; and submissions idle for
  30 or more days in copyediting or production. Each links into this
  dashboard, and the email closes with a link to "your submission
  dashboard". An in-app notification is recorded alongside. Nothing is sent
  to editors with nothing outstanding, to accounts that opted out of this
  notification ⚠ [A8](#a8) (the email carries an unsubscribe link), or to
  accounts whose role was removed in the meantime. Assistants and Site
  Administrators (as such) never receive it. A preprint server sends no
  such email, because the monthly task is not scheduled there. <sup>n</sup>

## Settings that modify behavior

- **Reviews required** {OJS OMP}: the journal's required number of reviews
  (configured in review setup;
  [Review setup & review forms](U29-review-setup-and-review-forms.md)) drives
  the "Needs reviews" view and the "Minimum required number of reviews…"
  message (Rule 9e).
- **Notification opt-out**: each editor can block the monthly
  outstanding-tasks email in their profile's notification settings. The
  control there is labelled "Weekly email of outstanding tasks", though the
  email is monthly; a preprint server offers the same control, yet sends
  no such email ⚠ [A8](#a8). <sup>a8</sup>

  The email's own unsubscribe link does the same; no screen sends that
  email on demand. <sup>n</sup>
- **Journal setup**: whether sections, categories and issues exist decides
  which filter fields appear (Fields table). Disabling submissions hides
  the neighboring "Start A New Submission" entry (owned by
  *[Submission wizard](U21-submission-wizard.md)*).
- **The install's strict mode** (the configuration file's "strict"
  option, set in that file only; no screen shows or changes it). Install
  default: Off. On, every search from the sidebar's "Search submissions"
  box fails (Rule 7) [A17](#a17). <sup>a17</sup>

## Cross-feature interactions

- *[My Submissions](U22-my-submissions.md)*: the author's list uses this
  feature's table, search, filters and selection machinery. It owns its own
  views, columns and permissions. Landing precedence and the forward from
  the old address are specified there ("Landing").
- [Reviewer's review](U28-reviewers-review.md): the reviewer's assignment list
  is the page's third face. It uses the same machinery with its own views and
  columns.
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#workflow-entry)*:
  owns everything behind "View". This spec owns only the open-in-place mechanism (Rule 11).
- *[Submission stage](U25-submission-stage.md)*, *[Review stage & rounds](U26-review-stage-and-rounds.md)*,
  *[Reviewer assignment & management](U27-reviewer-assignment-and-management.md)*:
  the states the Stage and Editorial Activity cells report, and the windows
  the row and popover buttons open.
- *[Submission wizard](U21-submission-wizard.md)*: creates the incomplete
  submissions this dashboard lists and cleans up. "Complete submission"
  re-enters it.
- [Stage participants](U35-stage-participants.md): the "Assign Editor" window.

## Canonical scenarios

Scenarios 6, 13, 15 and 16, and scenario 9 on a journal, run on the seeded
journal with ready accounts; the rest run on a scratch journal with
throwaway accounts and scratch submissions (scenario 17 on two, one per
setting end), so the view counts hold only what the scenario built. The
accounts, passwords, mail catcher's address, tooling recipe and each
scenario's starting state are in its footnote.

1. **Land and walk the views**

   Given: Journal Manager, on the journal's login page, the journal holding
   one new submission, one in copyediting {OJS OMP}, one in production and
   one published one.

   - **Landing**: sign in: the editorial dashboard opens in the "Assigned
     to me" view, under the sidebar's "Editor Dashboard" group, which has
     one entry per view with a count badge and the "Search submissions" box
     at its top.
   - **"Loaded"**: on the landing, a screen reader hears "Loaded" (when
     it is heard: [A19](#a19)); the word shows nowhere on the page.
   - **The "Reviews overdue" badge** {OJS OMP}: its count badge is colored
     while it reads 0; the other badges are plain.
   - **The table**: the heading names the view with its count ("Published
     (1)") over the columns "ID", "Submissions", "Stage", "Days",
     "Editorial Activity" and "Actions"; a Stage cell names the stage in
     plain text with a small colored dot beside it.
   - **The views**: open each entry in turn: each opens the list under its
     own heading with its count, the published submission under "Published"
     ("Published (1)") and the others under "Active submissions".
   - **The stage views**: the copyediting submission lists under "All in
     copyediting stage", its activity cell reading "Copyedited Files
     Uploaded: {count}" {OJS OMP}; the production one lists under "All in
     production stage" with an empty activity cell.
   - **Control**: a view whose badge reads 0 shows a single "No Items" row
     under its heading. <sup>s1</sup>

2. **Assigned-only scope**

   Given: Section Editor assigned to one submission, in a journal holding a
   second, unassigned one titled "Unassigned study", a third titled
   "Authored study" that they submitted as an author, and, on a journal or
   press, a fourth titled "Reviewed study" that they are on as a reviewer
   only.

   - **Every view**: walk the "Editor Dashboard" entries: only the assigned
     submission is listed; the unassigned one appears in no view.
   - **Global search**: type Unassigned study into the sidebar's "Search
     submissions" box and submit: "Search Results (0)".
   - **The submission they authored**: it appears in no view either, and
     typing Authored study into "Search submissions" returns "Search
     Results (0)"; their "My Submissions as Author" sidebar group lists it.
   - **The submission they review** {OJS OMP}: the same: no view lists it,
     and typing Reviewed study into "Search submissions" returns "Search
     Results (0)".
   - **Control**: Journal Manager: "Active submissions" lists all four
     (three on a preprint server), and "Assigned to me" only the
     submissions they are themselves assigned to. <sup>s2</sup>

3. **Search within a view**

   Given: Journal Manager, on "Active submissions" of a journal holding
   three active submissions, one of them titled "Search target", and one
   published submission titled "Published study".

   - **The search box**: type target into the box labelled "Search
     submissions, ID, authors, keywords, etc." and press Enter: the list
     narrows to "Search target", the heading keeps the view's name and its
     count follows ("Active submissions (1)"), and the phrase shows as a
     chip above the table.
   - **The chip's X**: press it: the full view is back, the count with it
     ("Active submissions (3)").
   - **A filter on top of the search**: search for target again, press
     "Filters", set "Days since last activity" to 30 and press "Apply
     Filters": the filter's chip joins the search chip, "Clear Filters"
     appears beside them, and the list holds only the rows matching both.
   - **Switching views**: open "Published": both chips are gone and the
     search box is empty; back on "Active submissions", the full view
     shows.
   - **"Clear Filters" beside the chips**: search for target again and
     apply "Days since last activity" at 30 as above; press the "Clear
     Filters" beside the chips: the filter's chip goes, the "Search:
     target" chip stays, and the list holds "Search target" again
     ("Active submissions (1)"); press the search chip's X: the full view
     is back.
   - **A phrase typed without Enter**: type target into the box and do
     not press Enter: the list stays whole ("Active submissions (3)");
     open "Published": the box still holds target, over the view's full
     list ("Published (1)") with no chip; delete target from the box.
   - **Mailbox**: none of the above sent an email; the mail catcher holds
     nothing new.
   - **Control**: type Published study into the in-page search box on
     "Active submissions" and press Enter: "Active submissions (0)"; the
     box narrows the current view and never reaches beyond it. <sup>s3</sup>

4. **Global search**

   Given: Journal Manager, on "Active submissions" of a journal holding one
   declined submission titled "Declined study" and four active ones: one
   titled "Lake survey", whose ID is written {n} below, two whose titles
   hold that ID, "Report number {n} on lakes" and "Code {n}7 river notes"
   (for ID 116, "Code 1167 river notes"), and one titled "Other study".

   - **The sidebar box**: type Declined study into the sidebar's "Search
     submissions" box and submit: the "Search Results" view opens, listing
     the declined submission with its Stage cell reading "Declined", the
     phrase as a chip, and no in-page search box.
   - **Filters on the results**: press "Filters", set "Days since last
     activity" to 30 and press "Apply Filters": the list keeps only the
     results idle for at least 30 days, a filter chip joins the phrase
     chip, and the view is still "Search Results".
   - **Clearing the phrase alone**: press the phrase chip's X: the view
     stays "Search Results", the filter chip still active.
   - **Clearing the filter too**: press "Clear Filters": the page returns
     to "Active submissions", the view the search started from, with its
     in-page search box back above the list.
   - **A number, in either box**: type {n} into the in-page search box and
     press Enter: "Active submissions (3)" lists "Lake survey", "Report
     number {n} on lakes" and "Code {n}7 river notes", and "Other study"
     is gone; press the search chip's X: the full view is back. Type {n}
     into the sidebar's "Search submissions" box and submit: "Search
     Results (3)" lists the same three; press the phrase chip's X: the
     page returns to "Active submissions"; leave its in-page search box
     empty.
   - **Control**: type Declined study into that in-page search box and
     press Enter: "Active submissions (0)"; only the sidebar's search reaches a declined
     submission from here. <sup>s4</sup>

5. **Filter the list**

   Given: Journal Manager, on "Active submissions" of a journal where one
   submission has been idle for 30 days or more and the others are fresh,
   with three sections {OJS OPS}: the default one, "Archive", marked
   inactive and holding one submission, and "Editorials", restricted to
   editors; two categories, "Cat One" and "Cat Two", each holding one
   submission; a Section Editor of the same journal, assigned to one
   submission.

   - **"Filters"**: press it: a side panel titled "Filters" opens with
     "Days since last activity", "Clear Filters" and "Apply Filters"; set
     "Days since last activity" to 30 and press "Apply Filters": the panel
     closes, the list narrows to the idle submission, the heading count
     follows, and a chip for the filter shows above the table with "Clear
     Filters" beside it.
   - **The number box**: press "Filters", type 999 into the number box
     beside "Days since last activity" in place of its value and leave the
     box with Tab: the box reads 180 and the slider stands at 180, its
     right end (Fields); press "Close".
   - **"Clear Filters"**: press it: the full view is back.
   - **Inactive and editor-only sections** {OJS OPS}: press "Filters":
     "Section" lists all three sections, each with its checkbox and
     nothing beside the inactive or the editor-only one to mark it; press
     "Close".
   - **"Section"** {OJS OPS}: press "Filters", tick "Archive" in
     "Section" and press "Apply Filters": the list narrows to the
     submission in that section, with a chip for the filter above the
     table; press "Clear Filters".
   - **"Categories"**: press "Filters", pick "Cat One" in "Categories" and
     press "Apply Filters": the list narrows to the submission in that
     category, with a chip for it above the table.
   - **Two values in one field**: press "Filters", pick "Cat Two" as well,
     and press "Apply Filters": the submissions of both categories are
     listed, under two chips, one per category; press the X on the "Cat
     One" chip: the "Cat Two" chip alone stays, and the list narrows to
     the submission in "Cat Two"; press "Clear Filters".
   - **"Assigned To Editor"**: the manager's panel lists the field (labelled
     "Assigned to Moderator" on a preprint server); its suggest list offers
     nothing until a name is typed; type the Section Editor's name, pick
     them from the list and press "Apply Filters": the list narrows to the
     submission they are assigned to, with a chip for the filter above the
     table.
   - **A chip's X**: with that filter still active, set "Days since last
     activity" to 30 and press "Apply Filters", then press the Days chip's
     X: that chip alone goes, the "Assigned To Editor" chip stays, and the
     list shows the Section Editor's submission again.
   - **Switching views**: with that chip still active, open "Published":
     the chip is gone and the view shows its full list.
   - **The panel's own "Clear Filters", "Close" and unapplied changes**:
     back on "Active submissions", apply the "Assigned To Editor" filter
     for the Section Editor again; press "Filters": the Section Editor
     shows chosen in the field; press the panel's "Clear Filters": the
     field empties, the panel stays open, and the list behind it keeps its
     chip and its count; press "Close": the chip and the count stay, and
     "Filters" reopens with the Section Editor chosen. Set "Days since
     last activity" to 30 and press "Close" without "Apply Filters":
     nothing asks, the list stays as it was with the "Assigned To Editor"
     chip alone, and "Filters" reopens with the slider not at 30. Press
     the panel's "Clear Filters", then "Apply Filters": the chip goes and
     the full view is back.
   - **Control**: Section Editor: open the same panel: there is no
     "Assigned To Editor" field, while "Days since last activity" is there.
     <sup>s5</sup>

6. **Open a submission in place**

   Given: any editorial role, on a view listing a submission.

   - **"View"**: press it on the row: the submission's workflow opens as a
     panel over the list, and the address changes to record which
     submission is open.
   - **Reload**: reload that address: the panel reopens on the same
     submission.
   - **Close**: close the panel: the list is back as it was left, reloaded,
     at the address it had before "View".
   - **Control**: reloading the address after closing brings the bare list,
     no panel. <sup>s6</sup>

7. **Sort and page**

   Given: Journal Manager, on a view with several rows (more than 30 for
   the paging step).

   - **"ID"**: click the header: the rows reorder by ID, descending, and
     the address records the sort; click again: ascending, the address
     following.
   - **A third click on "ID"**: click it once more: the sort is off, and
     the address no longer records it but keeps the view; reload: the rows
     stand in the default order, the one the view showed before the first
     click.
   - **"Days"**: click it twice: the address follows each click as it did
     for "ID", descending, then ascending; every row reads 0 days, so
     order is not judged.
   - **Paging**: pager controls sit under the list; page 2 reads "Showing
     31 to {last} of {total}" (which rows: [A16](#a16)); the address does
     not record the page.
   - **Control**: click "ID" until the rows stand by ID, highest first,
     with the address recording the sort, and reload: the rows come back
     in the same order. <sup>s7</sup>

8. **Triage a new submission** {OJS OMP}

   Given: Journal Manager, on a journal whose only submission is a fresh
   one nobody is assigned to.

   - **"Needs editor"**: the submission lists there, "Needs editor (1)",
     and under "All in submission stage".
   - **"Assign Editor"**: on "Needs editor", the row's activity cell offers
     the button; press it: the "Assign Participant" window opens; assign a
     Section Editor through it and confirm.
   - **Back on the list**: the row has left "Needs editor", whose heading
     reads "Needs editor (0)" and whose badge has moved with it, without a
     reload.
   - **The assigned row**: on "All in submission stage", the row's
     "Assign Editor" button is gone and its activity cell is empty.
   - **Control**: the row still lists under "Active submissions" and "All
     in submission stage". <sup>s8</sup>

9. **Review activity at a glance** {OJS OMP}

   Given: Journal Manager, on "Active submissions"; six submissions in
   review, each in its first round: "Bare study", whose round has no
   reviewers yet; "Pending study", whose round has two review requests
   out, unanswered, and a third reviewer who declined; "Revise study",
   whose author was asked for revisions this round; "Resubmit study",
   asked for revisions to be taken to a new review round; "Accepted
   study", whose single reviewer has accepted; "Overdue study", whose
   round has one review request out, unanswered, and one reviewer who has
   accepted.

   - **No reviewers yet**: "Bare study"'s cell offers "Assign Reviewers";
     press it: the Add Reviewer window opens; close it.
   - **The Stage cell**: "Bare study"'s Stage cell names its round,
     "Review (Round 1)" ("External Review (Round 1)" on a press).
   - **Two requests out**: "Pending study"'s cell shows two countdown
     indicators and an icon for the declined reviewer, and the submission
     lists under "Awaiting reviews".
   - **A popover**: click one countdown indicator: it names the reviewer,
     the review type and "Awaiting Response from the reviewer", with "Edit
     Due Date", "View details" and "Unassign".
   - **The declined reviewer's popover**: click the icon: "Review Request
     declined on {date}", with "Resend Review Request", "View details" and
     "Cancel Reviewer".
   - **"View details"**: press it: the "Review Details: {title}" window
     opens, the one the workflow's Reviewers panel opens for that
     reviewer; close it.
   - **Reviewer**: one of the two accepts the request.
   - **The accepted request**: back on the list, that reviewer's indicator
     is still a countdown ring; its popover reads "Ongoing review - request
     accepted", with "Edit Due Date", "View details" and "Cancel Reviewer".
   - **Reviewer**: the same reviewer submits their review.
   - **The completed review**: that reviewer's indicator is now an icon;
     its popover reads "Review completed on {date}" (on a journal it
     also names the reviewer's recommendation; a press shows the sentence
     without one) with "View unread recommendation"; press it, read the
     review in the window that opens, and close it: reopened, the
     popover offers "View recommendation" ⚠ [→ Reviewer assignment &
     management](U27-reviewer-assignment-and-management.md#a32).
     Open "Reviews submitted": the submission now lists there too.
   - **Revisions asked**: "Revise study"'s cell reads "Revisions requested
     from author" and "Resubmit study"'s "Revisions requested from the
     author to be taken to a new review round".
   - **A cancelled reviewer**: on "Accepted study", click the reviewer's
     countdown ring: its popover reads "Ongoing review - request
     accepted"; press "Cancel Reviewer": the window the workflow's
     Reviewers panel opens for cancelling that reviewer appears; cancel
     the reviewer there
     ([→ unassign vs cancel](U27-reviewer-assignment-and-management.md#unassign)):
     back on the list, the reviewer's indicator is an icon (the sentence
     the cell now shows above it: [A20](#a20)), and its popover reads
     "Review request cancelled by editor" with "Reinstate Reviewer" as its
     only action; press it: the window the Reviewers panel's "Reinstate
     Reviewer" opens appears; close it.
   - **Due tomorrow**: on "Overdue study", click the unanswered request's
     countdown ring and press "Edit Due Date": the window the workflow's
     Reviewers panel opens for editing that reviewer's assignment appears
     ([→ deadlines](U27-reviewer-assignment-and-management.md#due-dates));
     set its "Response Due Date" to tomorrow's date in the site's time
     zone (Rule 10) and save: back on the
     list, the ring reads 1 (late in the site's day, or from a browser in
     another time zone: [A21](#a21)).
   - **A request overdue**: click that ring again, press "Edit Due Date",
     set "Response Due Date" to yesterday's date and save: the ring turns
     the attention color, the one the "Reviews overdue" badge carries, and
     its popover reads "Review Request overdue by {days} days", with "Edit
     Due Date", "View details" and "Unassign".
   - **A review overdue**: on "Overdue study", click the accepted
     reviewer's countdown ring: its popover reads "Ongoing review - request
     accepted"; press "Edit Due Date", set both "Response Due Date" and
     "Review Due Date" to yesterday's date and save: the indicator turns
     into a disc filled with the attention color, its days inside, and its
     popover reads "Review overdue by {days} days", with "Edit Due Date",
     "View details" and "Cancel Reviewer".
   - **"Reviews overdue"**: open it: "Overdue study" is listed.
   - **Control**: on "Pending study", the other reviewer's indicator is
     still a countdown ring whose popover reads "Awaiting Response from the
     reviewer".
     <sup>s9</sup>

10. **The conflict row**

    Given: Journal Manager who also holds the Author role and, on a journal
    or press, the Reviewer role, with one submission they authored, another
    they did not, and, on a journal or press, a third in review that they
    are on as a reviewer.

    - **Their own submission's row**: the activity cell reads "You cannot
      access this submission as a Journal Manager since you are the author.
      To view it, go to \"My Submissions\"" [A3](#a3), and the row offers no
      button at all: no "View" and no "Assign Editor".
    - **"My Submissions as Author"**: that sidebar group lists the same
      submission.
    - **The submission they review** {OJS OMP}: its activity cell carries
      a conflict notice that sends them to "Review Assignments"; judge it
      by that phrase. The row offers no button either.
    - **Control**: the other submission's row keeps its "View".
      <sup>s10</sup>

11. **Declined out of editors' sight**

    Given: Journal Manager, and a Section Editor assigned to one submission
    titled "Declined study"; on a journal or press, a second submission,
    "Review declined study", declined on its review stage (on a press, on
    External Review, beside a third, "Internal declined study", declined
    on Internal Review).

    - **Journal Manager**: on "Active submissions", press "View" on
      "Declined study"'s row and decline the submission from its stage inside the panel (the
      decision belongs to the stage features); close the panel: the
      heading total and the "Declined" badge move without a reload; open
      "Declined": the row is listed with its Stage cell reading "Declined"
      and its activity cell "Declined during the {stage} stage.", and it
      keeps "View".
    - **Declined on a review stage** {OJS OMP}: on "Declined", "Review
      declined study"'s activity cell reads "Declined during the Review
      stage." on a journal, "Declined during the External Review stage."
      on a press, and on a press "Internal declined study"'s reads
      "Declined during the Internal Review stage."; both rows keep "View".
    - **Section Editor**: their "Editor Dashboard" group has no "Declined"
      entry [A1](#a1) and, on a journal or press, no "Needs editor" entry
      either; the submission is gone from every one of their views.
    - **Their global search**: type Declined study into "Search
      submissions" and submit: "Search Results (1)" lists it, with "View".
    - **Deleted inside the panel**: Journal Manager: on "Declined", press
      "View" on "Declined study"'s row, press its stage's "Delete" and confirm (the dialog
      belongs to
      [→ the workflow screen](U24-workflow-screen-and-stage-access.md#delete-dialog)):
      the panel closes on the refreshed list, from which the row is gone,
      and the "Declined" badge and the heading total follow within a few
      seconds, without a reload.
    - **Control**: the Journal Manager's own group offers "Declined" and,
      on a journal or press, "Needs editor". <sup>s11</sup>

12. **Bulk-delete incomplete submissions**

    Given: Journal Manager, on "Active submissions" of a journal holding
    two incomplete submissions by two different authors, titled "Draft
    one" and "Draft two", and one submitted one.

    - **The incomplete rows**: both sit beside the submitted one; each has
      its Stage cell reading "Incomplete" ("Production" on a preprint
      server), offers "Complete submission" [A2](#a2) in its activity cell,
      and has no "View"; the submitted row has "View".
    - **"More Actions"**: open the "…" button above the list and choose
      "Delete Incomplete Submissions": the list enters selection mode, with
      a checkbox on the two incomplete rows only and "Delete Incomplete
      Submissions" and "Cancel" above; the delete button is disabled until
      a row is ticked.
    - **"Cancel"**: tick one row and press "Cancel" above the list:
      selection mode ends with nothing deleted, both incomplete rows still
      listed; choose "Delete Incomplete Submissions" again, tick one row,
      press "Delete Incomplete Submissions" and then "Cancel" in the
      dialog: the same.
    - **A view switch in selection mode**: choose "Delete Incomplete
      Submissions" once more, tick one row and open "Published": selection
      mode has ended, with neither the "Delete Incomplete Submissions" nor
      the "Cancel" button above the list; return to "Active submissions":
      no checkbox shows, so no row is ticked, and both incomplete rows are
      still listed: nothing was deleted.
    - **A new search in selection mode**: choose "Delete Incomplete
      Submissions" again, tick one row, type Draft into the search box and
      press Enter: the list holds "Draft one" and "Draft two" with no
      checkbox, and neither button shows above it: nothing was deleted;
      press the search chip's X.
    - **Delete**: choose "Delete Incomplete Submissions" again, tick both
      and press "Delete Incomplete Submissions": the
      "Confirm Delete of Incomplete Submissions" dialog reads "Are you sure
      you want to delete the selected items? This action cannot be undone.
      Please confirm to proceed."; press "Confirm": both rows are gone, and
      the sidebar badges and the heading total drop without a reload.
    - **"More Actions" afterwards**: with no incomplete row left on the
      page, "Delete Incomplete Submissions" is grayed out.
    - **The author's own list**: signed in as one of the drafts' authors,
      My Submissions no longer lists it, and no email about the deletion
      arrived in their mailbox.
    - **Control**: a Section Editor's dashboard shows no "More Actions"
      button at all. <sup>s12</sup>

App-specific:

13. **Issue filter and scheduled rows** {OJS}

    Given: Journal Manager, with a submission scheduled into an unpublished
    issue and a second, active submission in no issue.

    - **The scheduled row**: its activity cell reads "To be published in
      issue {issue}" and its Stage cell "Scheduled".
    - **The views**: it lists under "Scheduled for publication" and no
      longer under "Active submissions".
    - **"Issues"**: on "Active submissions", press "Filters", tick the
      issue in "Issues" and press "Apply Filters": the active submission,
      in no issue, drops out ("Active submissions (0)") under the issue's
      chip. Open "Scheduled for publication", where the view switch has
      cleared the filter, and apply the same issue filter there: the
      scheduled submission stays listed.
    - **Control**: back on "Active submissions", apply the issue filter
      again, then press "Clear Filters" beside its chip: the active
      submission is back. <sup>s13</sup>

14. **One review view, two review stages** {OMP}

    Given: Press Manager; a monograph in Internal Review and one in
    External Review, no reviewers yet.

    - **"All in review stage"**: lists both.
    - **The internal one's activity cell**: offers "Assign Reviewers", like
      the external one's.
    - **The Stage cells**: the internal one's names its stage and round,
      "Internal Review (Round 1)", and the external one's "External Review
      (Round 1)".
    - **Control**: the sidebar offers no separate entry for either review
      stage. <sup>s14</sup>

15. **The reduced dashboard** {OPS}

    Given: Preprint Server Manager, with a fresh preprint and two
    incomplete ones by different authors.

    - **The sidebar**: the "Editor Dashboard" group offers exactly
      "Assigned to me", "Active submissions", "All in production stage",
      "Scheduled for publication", "Published" and "Declined": no review,
      copyediting or "Needs editor" views.
    - **The fresh preprint's row**: its activity cell is empty.
    - **Bulk cleanup**: the flow of scenario 12 runs the same, the
      incomplete rows' Stage cell reading "Production".
    - **Control**: the fresh preprint's row keeps "View". <sup>s15</sup>

16. **Refused at the address**

    Given: a signed-in user whose only role in the journal is Author.

    - **The address**: type the editorial dashboard's address (the one a
      Journal Manager's "Editor Dashboard" entries open): the access-denied
      page shows, "The current role does not have access to this
      operation."
    - **Control**: Journal Manager: the same address opens the dashboard.
      <sup>s16</sup>

17. **A review confirmed, with and without a minimum** {OJS OMP}

    Given: Journal Manager; two journals, one at the install default of
    "Reviews required" and one where it is set to 1, each holding one
    submission in review whose single reviewer has submitted their review.

    - **Before**: on each journal the row's activity cell shows the
      reviewer's indicator alone, no sentence, and the submission lists
      under "Reviews submitted"; on the journal with the minimum it lists
      under "Needs reviews" too.
    - **Journal Manager confirms**: on the journal with the minimum, click
      the indicator and press "View unread recommendation": the window the
      workflow's Reviewers panel opens for reading the review appears;
      confirm the review there
      ([→ reading and confirming](U27-reviewer-assignment-and-management.md#read-review))
      and close it: the list reloads.
    - **The confirmed review**: the indicator's popover now reads "Review
      was confirmed by editor", with "View recommendation".
    - **With a minimum set**: the activity cell reads "Minimum required
      number of reviews have been confirmed. A decision is needed."
    - **At the default**: the same confirmation on the other journal ends
      with the activity cell reading "All reviews are confirmed and a
      decision is needed."
    - **Control**: on the journal with the minimum, "Needs reviews" no
      longer lists the submission once its review is confirmed.
      <sup>s17</sup>

18. **Recommending editors on board** {OJS OMP}

    Given: a Journal Manager assigned to neither of two submissions in
    review, each with an assigned deciding Section Editor and an assigned
    recommending Section Editor who has recorded nothing: "Recommend bare
    study", whose round has no reviewers, and "Recommend pending study",
    whose round has one review request out, unanswered.

    - **The recommending editor**: signed in as the recommending Section
      Editor, on "Assigned to me": "Recommend bare study"'s activity cell
      offers "Assign Reviewers", and "Recommend pending study"'s shows the
      reviewer's countdown ring, whose popover reads "Awaiting Response
      from the reviewer".
    - **The deciding editor**: signed in as the deciding Section Editor,
      on "Assigned to me": both activity cells read "Recommending Editors
      are tasked to advise the next steps for this submission", with no
      "Assign Reviewers" button and no indicator.
    - **The Journal Manager**: on "Active submissions", "Recommend pending
      study"'s activity cell reads "Recommending Editors are tasked to
      advise the next steps for this submission" too, with no indicator.
    - **Control**: on the same view, "Recommend bare study"'s activity
      cell offers the Journal Manager "Assign Reviewers", its round having
      no reviewer yet. <sup>s18</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - a click on "ID" (or "Days") on "Active submissions" giving that
    column's header `aria-sort` "ascending", then "descending", and
    the other header none ([A15](#a15)): the guard the issue report
    (`docs/issues/U23-A15-dashboard-sorted-header-not-announced.md`)
    proposes, once fixed [report 2026-10-21]
  - the guard for A10 (issue report `docs/issues/U23-A10-pager-next-lacks-spoken-label.md`): on a list with two pages, every pager button carries a "Go to …" name, "Go to Next" included [report 2026-10-04]
- **Nothing new to test**:
  - the "Showing {first} to {last} of {total}" line under the list, and "Previous" and "Next" that cannot be pressed at the ends of the pager (Rule 5)
  - Site Administrator holding Journal Manager in the journal, journal-wide like the Journal Manager (Actors row 2; the Journal Manager's views, scenario 2)
  - a Site Administrator whose editorial roles in the journal are only Section Editor ones, assigned-only like the Section Editor (Rule 3; the Section Editor's views, scenario 2)
  - assistants, a preprint server's Editorial Board Member included, assigned-only like the Section Editor (Actors row 2; the Section Editor's views, scenario 2)
  - an assigned Section Editor getting the same indicators, popovers and buttons (Rule 10; the Journal Manager's, scenario 9)
  - "Loaded" heard after a search, a sort or a view chosen in the sidebar (Rule 5; the same word in the same place as on the landing, scenario 1)
- **Register carries it**:
  - A2 ("Complete submission" landing the editor in the author's wizard)
  - A3 (the conflict notice saying "Journal Manager" whoever is looking)
  - A7 (an assigned assistant seeing no indicator for declined and cancelled reviewers)
  - A8 (the opt-out labelled "Weekly email of outstanding tasks", and offered on a preprint server)
  - A9 (a Site Administrator without Journal Manager in the journal, left with Reader, Reviewer, Author or Section Editor)
  - A10 (the pager's "Next" announced as plain "Next")
  - A15 (no sort state told to a screen reader; Rule 5)
  - A16 (paging repeats and skips submissions sharing one date and time; Rule 5)
  - A17 (strict mode on: the sidebar's search failing; Rule 7, Settings bullet 4)
  - A18 (a search address with no view, or one the account lacks, opening "Assigned to me" without its search; Rule 4)
  - A19 ("Loaded" heard before the rows arrive, and not at all at an address naming its view; Rule 5)
  - A20 (a round whose every reviewer was cancelled or declined reading "All reviews are confirmed and a decision is needed."; Rule 9e)
  - A21 (a countdown ring's days late in the site's day, or read from a browser in another time zone; Rule 10)
  - OMP1 (no series filter on a press)
- **No seed**:
  - "Author revisions submitted" (Rule 2), "Revisions submitted" and "New review round to be created" (Rule 9e): no seed uploads the author's revisions
  - "An editorial recommendation has been received", "All editorial recommendations have been received, and a decision is required." and "Recommendation has been made by you." {OJS OMP} (Rule 9f): no seed records a recommendation
  - the monthly "Outstanding editorial tasks for {journal}" email: its recipients, up to 20 items, links and in-app notification {OJS OMP} (Actors row 8, Side effects)
  - nothing sent to editors with nothing outstanding, to opted-out or removed accounts, to assistants or to Site Administrators (Side effects, Settings)
  - a preprint server sending no monthly email (Side effects)
- **Owned by another feature**:
  - the Reviewer's and Author's sidebar groups beside the editorial one (Rule 1; *Reviewer's review*, scenario 1; *My Submissions*, scenario 3)
  - the old submissions address forwarding to the account's home list (Rule 4; *My Submissions*, "Landing")
  - the side effects of the row and popover actions (Side effects; *Stage participants*; *Reviewer assignment & management*, scenarios 1, 6, 11 and 12)
  - what "Reinstate Reviewer" does once confirmed in its window, the reviewer put back on the round (Rule 10; *Reviewer assignment & management*, scenario 11)
  - disabling submissions hiding "Start A New Submission" (Settings; *Submission wizard*, scenario 7)
  - My Submissions and the reviewer's list reusing the table, search, filters and selection (Cross-feature; *My Submissions*, scenarios 2 and 3; *Reviewer's review*, scenario 1)
  - what "View" opens (Cross-feature; *Workflow screen & stage access*, scenario 1), the "Assign Editor" window (*Stage participants*) and the Add Reviewer window (*Reviewer assignment & management*, scenario 1)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-26), unreviewed unless
an entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A10](#a10) | Paged lists: a screen reader announces the pager's "Next" as plain "Next", unlike its "Go to …" neighbours | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A15](#a15) | A screen reader is never told which column the submissions list is sorted by, or in which direction | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A16](#a16) | Paging a view whose submissions share a submission date and time shows some on several pages and others on none | 🐞 | medium | — |
| [A17](#a17) | With strict mode on, every search from the sidebar's "Search submissions" box fails and shows "Search Results (0)" | 🐞 | low · crash: server | — |
| [A1](#a1) | Section Editors and assistants have no "Declined" view, so a declined submission they are assigned to drops out of every view; in the 3.5 release nothing on the dashboard brings it back | 🐞 | medium | upstream sync (claude), 2026-10-28 — regression report |
| [A7](#a7) | Declined and cancelled reviewers show no activity indicator at all to assigned assistants | 🐞 | medium | user request (claude), 2026-11-25 — regression report |
| [A19](#a19) | On the submissions dashboard a screen reader hears "Loaded" before the list arrives, and nothing on a reload | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A2](#a2) | Editors are offered "Complete submission" on other people's incomplete submissions, landing them in the author's wizard | ❓ | minor | — |
| [A3](#a3) | The author/reviewer conflict notice always says "as a Journal Manager", whoever is looking, on presses and preprint servers too | ❓ | minor | — |
| [A8](#a8) | The profile's opt-out for the monthly outstanding-tasks email is labelled "Weekly email of outstanding tasks", and a preprint server, which sends no such email, offers it too | ❓ | minor | — |
| [A9](#a9) | A Site Administrator without Journal Manager in the journal is let in but listed by their journal role: with Reader or Reviewer only, an "Error" dialog over an empty list; with Author only, an empty list and no message | ❓ | minor | — |
| [A18](#a18) | An address with a search phrase but no view, or a view the account lacks, opens "Assigned to me" with the phrase and filters dropped | ❓ | minor | — |
| [A20](#a20) | A round whose every reviewer was cancelled or declined reads "All reviews are confirmed and a decision is needed." on the dashboard row | ❓ | user-visible | — |
| [A21](#a21) | A countdown ring's days late in the site's day, or from a browser in another time zone, not read since the rule's change merged | ❓ | minor | — |
| [OMP1](#omp1) | A press's filter panel never offers a series filter, however many series exist | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Declined submissions drop out of assigned editors' dashboards** · 🐞 ·
user-visible.
The "Declined" view exists only for journal-wide accounts (Rule 3). A
Section Editor (series editor, moderator) or assistant whose assigned
submission is declined loses it from every view on their dashboard, and
the decision's confirmation tells the manager it was "sent to the
archives". Their sidebar search still finds it (Rule 7), but nothing
tells them so. In the 3.5 release, whose dashboard has no sidebar
search box, nothing on the dashboard brings it back. Until 3.4 the "Archived" tab listed it for
them, and `pkp/pkp-lib#8887`, which introduced the views, scopes every
view but "Assigned to Me" to the editor's own assignments: regression,
not choice (it was a ❓ leaning "intended" until 2026-10-28). The fix
is one role list (Cause in the report). Upstream: `pkp/pkp-lib#13347`.
Basis: probe + code. <sup>a1</sup>
Report: refresh owed — filed 2026-12-04 as pkp-e2e#1149 from a regression report the sync wrote before regressions went through "Issue reports": re-verify end to end, the reporter's walks on the dataset fleets and the fix trial, then the developer and triage reads (2026-12-04)

<a id="a2"></a>
**A2 — "Complete submission" hands an editor the author's wizard** · ❓ ·
minor.
An incomplete submission's row on the editorial dashboard offers "Complete
submission", the same button the author gets. Pressing it opens the
author's submission wizard on someone else's draft, where the editor can
edit and even submit it. Expected: a control suited to a manager, or none.
Question: is it intended that editors complete an author's draft? Lean:
intended but rough. Managers may legitimately finish a stuck draft, and the
page offers no other way in; the row otherwise has no "View" at all.
Basis: probe + code. <sup>a2</sup>

<a id="a3"></a>
**A3 — The conflict notice always says "Journal Manager"** · ❓ · minor.
The notice on a conflict row (Rule 9a) is a fixed sentence: "You cannot
access this submission as a Journal Manager since you are the author…". It
is shown unchanged to a Site Administrator, and on presses and preprint
servers where the role is called Press Manager or Preprint Server Manager.
The reviewer variant has the same fixed wording.
Question: should the notice name the viewer's actual role, or drop the role
mention? Lean: a wording oversight. It is a single shared sentence with no
app-level rewording; harmless, but it reads wrong outside OJS.
Basis: probe + code. <sup>a3</sup>

<a id="a7"></a>
**A7 — Declined and cancelled reviewers vanish for assistants** · 🐞 · user-visible.
On the same submission at the same moment, a Journal Manager's row and an
assigned Section Editor's show an indicator for every reviewer on the
round, declined and cancelled ones included. An assigned assistant sees
indicators only for the others, and nothing marks the omission. On a
round whose only reviewer declined or was cancelled, the assistant's cell
reads "All reviews are confirmed and a decision is needed." with nothing
beneath it ([A20](#a20)). The popovers they do
get carry the editor's full working buttons. Until 3.4 the assistant's
reviewers grid listed every reviewer, and `pkp/pkp-lib#10076` gave the
declined and cancelled ones back to editors only: regression, not choice
(it was a ❓ leaning "omission" until 2026-11-25). One cause with
the reviewer management feature's A6, the workflow's "Reviewers" table; the fix is one role list.
Basis: probe + code. <sup>a7</sup>

<a id="a8"></a>
**A8 — The outstanding-tasks opt-out says "Weekly"** · ❓ · minor.
The profile's notification settings name the opt-out for the
outstanding-tasks email "Weekly email of outstanding tasks", but the email
goes out monthly (Side effects), and nothing else on screen calls it
weekly. A preprint server, which never sends the email, offers the same
opt-out to its Preprint Server Manager and Moderator.
Question: which is wrong, the label or the schedule? Lean: the label. The
task is deliberately registered to run monthly on the 1st, so the label
reads like a leftover from an earlier cadence; on a preprint server the
control opts out of nothing.
Basis: probe + code. <sup>a8</sup>

<a id="a9"></a>
**A9 — A Site Administrator without Journal Manager is let in, then shown nothing** · ❓ · minor.
The dashboard admits any Site Administrator but lists by their roles in
the journal. With Reader as their only role there, the page opens under an
"Error" dialog ("The current role does not have access to this
operation.", "OK") over "Search Results (0)" and one "No Items" row, and
the sidebar's "Editor Dashboard" group lists no views; every view's
address, and one that opens a workflow panel, does the same, and no panel
opens. With Reviewer as their only role {OJS OMP}, the page opens the same
way as with Reader. With Author as their only role, it opens "Search
Results (0)" with one "No Items" row and no message, "More Actions" and
"Filters" still offered, and an "Editor Dashboard" group with no entries
beside "My Submissions as Author". With
Section Editor left instead, "More Actions" and the "Assigned To Editor"
filter stay over an assigned-only list (Rule 3). The same
"Error" follows the Reader-only administrator onto every editorial page
that carries the side menu, since it comes from the "Editor Dashboard"
entry's count ([Reader comments & moderation
A9](U14-reader-comments-and-moderation.md#a9)). Expected: the
journal's submissions, or the access-denied page any Reader gets here.
Question: should the Site Administrator role count on this dashboard
without Journal Manager in the journal? Lean: one of the two gates is
wrong; the page and its controls admit the administrator while the lists
refuse them.
Basis: probe + code. <sup>a9</sup>

<a id="a10"></a>
**A10 — Paged lists: a screen reader announces the pager's "Next" as plain "Next", unlike its "Go to …" neighbours** · 🐞 · low.
Under a list that runs to more than one page, a screen reader announces
the pager's buttons as "Go to Previous", "Go to Page 1", "Go to Page 2"
and plain "Next". Expected: "Go to Next", like its neighbours. Every
button works as labelled, so nothing is lost and no way round is needed;
only the announced name is out of line. The same pager sits under every
paged list of the back office: the dashboards, Users and invitations,
Jobs, Statistics, DOIs, Announcements, Institutions, the press's
Catalog, "Add Reviewer" and Comments. The editorial dashboard shows it
past 30 submissions, the Users list past 25 users.
Basis: probe + code, 2026-10-04. <sup>a10</sup>

<a id="a15"></a>
**A15 — A screen reader is never told which column the submissions list is sorted by, or in which direction** · 🐞 · low.
On the submissions dashboard, a click on the "ID" header sorts the rows
by ID, highest first. A second click sorts them lowest first, and a
third returns the default order. "Days" works the same way. These are
the only two columns that sort. A screen reader is told none of this: in
every state, no header says that the list is sorted by it, or in which
direction. A screen-reader user learns the order only by reading the
rows. The shared table header never sets the sort state, so every list
of the dashboard has it: the editors' views, an author's "My
Submissions" and a reviewer's list.
Basis: probe, 2026-10-21. <sup>a15</sup>

<a id="a16"></a>
**A16 — Paging a view repeats some submissions and skips others** · 🐞 · medium.
A person paging through a view expects to meet each submission once.
When submissions in the view share one submission date and time, as
Native XML imports dated on one day do, some show on two or more
pages and others on none, and nothing on screen says so. On a journal
whose "Active submissions" read "Showing 1 to 30 of 272", its 10 pages
showed 272 rows but only 234 different submissions, one of them on five
pages; on a press, 235 of 272. An editor paging for a submission can
miss it. Seen on a journal and a press; untested on a preprint server,
where no view ran past one page. The Native XML
tool's export list pages the same way
([Import & export A24](U63-import-export.md#a24)).
Basis: probe, 2026-10-04. <sup>a16</sup>

<a id="a17"></a>
**A17 — With strict mode on, every global search fails** · 🐞 · low · crash: server.
On an install whose configuration file has the "strict" option On,
every phrase typed into the sidebar's "Search submissions" box fails on
the server, even one that matches submissions. The page shows "Search
Results (0)" and one "No Items" row, with no message, so the box finds
nothing for anyone. Expected: the matches, as with strict mode Off. The
configuration template ships it Off and no screen offers it. The same
setting also breaks deleting a Submission Library file and a reviewer's
file list ([Submission & Publisher Libraries A5](U39-submission-and-publisher-libraries.md#a5)).
Basis: probe, 2026-10-03. <sup>a17</sup>

<a id="a18"></a>
**A18 — A search address without a usable view opens a different list** · ❓ · minor.
A person who opens a dashboard address carrying a search phrase expects
that search. When the address names no view, or a view the account's
sidebar does not offer, the page opens "Assigned to me" instead and
drops the phrase and any filters without a message: no chip, an empty
search box, and the view's full list. A Journal Manager's "Needs editor"
search link opened by a Section Editor shows the Section Editor's own
assigned submissions, with nothing saying the search was dropped; a
hand-typed address holding only a phrase shows a Journal Manager
"Assigned to me" in full. With a view the account has, the same phrase
and filters are kept.
Question: should such an address keep its search, for instance on the
landing view or under "Search Results"? Lean: 🐞; the address is the
page's record of a search (Rule 4), and dropping it silently shows
submissions the person did not ask for.
Basis: probe, 2026-10-05. <sup>a18</sup>

<a id="a19"></a>
**A19 — On the submissions dashboard a screen reader hears "Loaded" before the list arrives, and nothing on a reload** · 🐞 · low.
A screen-reader user expects to hear "Loaded" once the list's rows are
on screen. After a search, a sort or a view chosen in the sidebar, the
page says "Loaded" the moment it asks for the new list, before the rows
arrive, so the user is told the list is ready while it is still
loading.
When the page opens at an address that already names its view, as every
reload and every bookmarked view does, nothing is said once the list
arrives. Of the ways to open the page, only the address with no view,
where signing in lands, gets "Loaded", and there too before the rows.
The same holds for an author's and a reviewer's lists, which are built
on the same page.
Basis: test run + code, 2026-11-16. <sup>a19</sup>

<a id="a20"></a>
**A20 — A round with only cancelled reviewers claims confirmed reviews** · ❓ · user-visible.
When every reviewer on the current round has been cancelled, the
submission's Editorial Activity cell reads "All reviews are confirmed
and a decision is needed." above the cancelled reviewer's icon, though
no review exists and none was confirmed. Expected, by Rule 9e: the
per-reviewer indicators alone. A round whose reviewers all declined
takes the same sentence, as on the review stage ([Review stage & rounds
A4](U26-review-stage-and-rounds.md#a4)). Seen on a press and on a
journal.
Question: what should the cell say for a round whose reviewers were all
cancelled or declined? Lean: as for A4 of the review stage, "a decision
is needed" can stand, "all reviews are confirmed" is wrong.
Basis: test run + probe + code, 2026-11-12, 2026-11-13 and 2026-11-18. <sup>a20</sup>

<a id="a21"></a>
**A21 — A countdown ring's days late in the day or from another time zone, unread since the change** · ❓ · minor.
Rule 10 says a request or review due tomorrow reads 1 on its countdown
ring at any hour of the site's today, whatever the browser's time zone.
Since the change merged, the ring has been read only early in the site's day, from a browser
in the site's own time zone: a response due tomorrow read 1. Late in the
site's day, and from a browser many hours ahead of or behind the site,
it was last read on the change that brought the rule, before its merge.
Question: does the ring still read 1 for tomorrow late in the site's day
and from a browser in another time zone? Lean: yes, as the reads at the
change itself found.
Basis: probe, 2026-10-08 and 2026-11-18. <sup>a21</sup>

### OMP

<a id="omp1"></a>
**OMP1 — No series filter on a press** · ❓ · minor.
A press's Filters panel never offers a series filter, even when the press
has several series. On a journal or preprint server with more than one
section, the same panel lists the Section field. The omission is
dashboard-wide; the author's list records the same fact
([→ My Submissions](U22-my-submissions.md)).
Question: is the missing series filter a product choice? Lean: intended. A
series, unlike a section, is an optional shelf not every submission has.
Worth a ruling since the shared machinery supports it.
Basis: probe + code. <sup>omp1</sup>

### Retired

<a id="a4"></a>
**A4 — Cancelled-by-editor popover blames the reviewer** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13473, for pkp/pkp-lib#13472).

<a id="a6"></a>
**A6 — The overdue-review popover talks about a response** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13473, for pkp/pkp-lib#13472).

<a id="a5"></a>
**A5 — Submissions dashboard: a sort switched off stays in the address and comes back on reload** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12736).

<a id="a12"></a>
**A12 — In French the dashboard shows raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a13"></a>
**A13 — The recommending editors' line may read a code in French** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a11"></a>
**A11 — One chip per field, or per value?** · ✅ · retired. Settled on screen: one chip per value, each X dropping its own.

<a id="a14"></a>
**A14 — A recommending editor's row before they record** · ✅ · retired. Settled on screen: it reads as Rule 9e.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

<a id="fn-a"></a>
**a — page, ops and role gates.** Page `dashboard`, op `editorial`:
`PKP\pages\dashboard\PKPDashboardHandler` — role assignment
`ROLE_ID_SITE_ADMIN | ROLE_ID_MANAGER | ROLE_ID_SUB_EDITOR |
ROLE_ID_ASSISTANT` → `editorial`; `reviewAssignments` (reviewer) and
`mySubmissions` (author) are the other faces of the same page (their
features' specs). The op sets `DashboardPage::EditorialDashboard` and
`selectedRoleIds` to the four editorial roles; the bare page address (no
op) redirects home. All three app subclasses
(`APP\pages\dashboard\DashboardHandler`) override only `setupIndex()`
(page-init payload: app forms, constants) and `getSubmissionFiltersForm()`
— the op roster, role gates and view logic are uninherited-shared (chain
check 2026-08-26). Client side: `DashboardPage.vue` mounted from
`lib/pkp/templates/dashboard/editors.tpl`; the ui-library pins differ
across the three checkouts by 3 commits touching nothing under
`src/pages/dashboard/` or `src/components/SideNav/` (checked 2026-08-26),
and the pkp-lib pins are identical — positive shared-code evidence for the
client-side claims. Live-probed 2026-08-26 (author leg all three apps,
reviewer leg OJS + OMP): an author-only or reviewer-only account typing
the dashboard address gets the access-denied page — "The current role does
not have access to this operation." Live-probed 2026-09-28 (all three
apps, two runs; Actors row 1, A9): a Site Administrator whose only role in
the journal is Reader is let through the page gate (the site-wide
administrator role satisfies `ROLE_ID_SITE_ADMIN`) but gets the dashboard
under the "Error" dialog with "Search Results (0)" (fn-a9). A Site
Administrator with no role at all in a journal cannot be reached on a test
install: creating a journal enrols its creator as Journal Manager
(`PKPContextService::add()`), and the screens never end a Site
Administrator's last role in a journal.

<a id="fn-b"></a>
**b — the view roster.** `PKP\submission\Repository::getDashboardViews()`
→ `mapDashboardViews()`; a view's role list gates who gets it
(`filterViewsByUserRoles`). Editorial-relevant role lists:
`TYPE_NEEDS_EDITOR` = admin+manager; `TYPE_DECLINED` = admin+manager
(+author — the author's own list); every other editorial view = all four
roles. Labels: `submission.dashboard.view.*` — verbatim strings in the
Rule 2 table ("Assigned to me", "Active submissions", "Needs editor",
"All in submission stage", "Needs reviews", "Awaiting reviews", "Reviews
submitted", "Reviews overdue", "Author revisions submitted" (editorial
label of `revisionsSubmitted`), "All in review stage" (the `reviewAll`
string — rendered both for OJS's `TYPE_REVIEW_EXTERNAL` view and OMP's
`TYPE_REVIEW_ALL`; the `reviewExternal` key "All in peer review" is no
longer used by the map — live-probed 2026-08-26, OJS entry label read
"All in review stage"), "All in copyediting stage", "All in production
stage", "Scheduled for publication", "Published", "Declined"). Slice definitions: status queued
(active views), `isUnassigned` (needs-editor), stage filters,
`numReviewsConfirmedLimit` vs the context's required reviews
(needs-reviews), `awaitingReviews`, `reviewsSubmitted`, `reviewsOverdue`,
`revisionsSubmitted`, status scheduled / declined; the published view
filters by the workflow's done shelf. OMP override
(`omp/classes/submission/Repository.php::mapDashboardViews()`): drops
`TYPE_REVIEW_EXTERNAL`, appends `TYPE_REVIEW_ALL` spanning
internal+external review — the sidebar nevertheless renders the entry in
stage order, between "Author revisions submitted" and "All in copyediting
stage" (live-probed 2026-08-26 on two presses; the sidebar orders entries
independently of the repository's collection order). OPS override passes
a reduced type list: assigned, active, production, scheduled, published,
declined. Roster, order and labels live-probed 2026-08-26 per app and
role: manager rosters match the Rule 2 table (OPS manager = the six
OPS-column entries); Section Editor / Series Editor / Moderator and
assistant rosters match too (the assistant's = the Section Editor's), with
no "Needs editor" and no "Declined" for any of them. View membership of an
incomplete draft, live-probed 2026-08-26: it lists under exactly "Active
submissions", "Needs editor" and "All in submission stage" (OJS + OMP) —
incomplete drafts count into "Needs editor" — and under "Active
submissions" + "All in production stage" on OPS. The review slices,
live-probed 2026-08-26 (OJS + OMP, identical three-state matrix): "Needs
reviews" keeps a submission while a submitted review awaits confirmation
and drops it only once reviews are confirmed; "Awaiting reviews" lists
only outstanding requests; a required-reviews setting of 0 behaves as a
floor of one.
Live-probed 2026-11-18 (OPS `main`, two runs, a scratch server; Actors
preamble): an Editorial Board Member (an assistant-level group, role id
`ROLE_ID_ASSISTANT`, the preprint server's only one in
`registry/userGroups.xml`, with no workflow stage of its own) landed on
`dashboard/editorial?currentViewId=assigned-to-me` with the group
"Assigned to me", "Active submissions", "All in production stage",
"Scheduled for publication" and "Published", each "(0)" with one "No
Items" row (it was assigned to nothing); its "Filters" panel held "Days
since last activity" alone; "More Actions" was absent; a typed
`?currentViewId=needs-editor` or `declined` opened "Assigned to me (0)".
The server's manager had the same five plus "Declined".

<a id="fn-c"></a>
**c — scope.** `getDashboardViews()` computes
`canAccessUnassignedSubmission` = user holds admin or manager among the
page's roles; every view collector then either spans the context or is
`assignedTo($userId, $editorialRoleIds)` — an Author/Reviewer stage
assignment never qualifies on this page. The `assigned` API op enforces
the same (`_submissions/assigned`). `TYPE_ASSIGNED` is `assignedTo` even
for managers — hence "Assigned to me" ≠ "Active submissions". The search
view applies the identical split (fn-h). Live-probed 2026-08-26 on all
three apps: an unassigned submission appeared in none of a Section
Editor's (Series Editor's / Moderator's) views and its global search
returned "Search Results (0)", with a same-session positive control on the
assigned one; a Section Editor who authored a submission with no editorial
assignment found it in no editorial view and not via the editorial global
search (OJS leg), while their "My Submissions as Author" group listed it;
a manager's "Assigned to me" stood empty while "Active submissions"
listed the whole journal. The roles read are the journal's own
(`RoleDAO::getByUserId($userId, $contextId)`), so the site-wide
administrator role never counts toward `canAccessUnassignedSubmission`:
live-probed 2026-09-28 (all three apps, two runs), a Site Administrator
left with only Section Editor (Series Editor, Moderator) in the journal,
their Journal Manager role ended on screen and signed in afresh, got
"Assigned to me (1)" and "Active submissions (1)" (the list from
`_submissions/assigned`), no "Needs editor" and no "Declined" entry, and
a global search returning only the assigned submission; the same journal
before the role was ended showed "Active submissions (2)" and both entries.

<a id="fn-d"></a>
**d — the sidebar.** `PKPTemplateManager::setupBackendPage()`:
`$menu['dashboards']` (label `navigation.dashboards` = "Editor Dashboard",
one submenu entry per view) built for
admin/manager/sub-editor/assistant role holders; `$menu['reviewAssignments']`
/ `$menu['mySubmissions']` for reviewer/author. Count badges fetched
client-side from `_submissions/viewsCount` (`SideNav.vue`); the badge
color flips to the attention variant for view ids
`reviews-overdue` and `reviewer-action-required`
(`ViewsWithAttentionBadge`). Counts refresh via the app store's
`triggerReloadViewsCount` after each list refetch. Live-probed 2026-08-26:
the "Editor Dashboard" group label and the "Search submissions" box render
verbatim (all three apps); "Reviews overdue" shows the attention color at
a count of zero, and an overdue review lists under the view with "Review
overdue by {n} days" in its activity cell (OJS + OMP). Count refresh
live-probed 2026-08-26: within one session, no reload, the sidebar badges
and the heading total moved after a bulk delete and after an editor
assignment made from a row (OJS; the OMP badge movement rechecked and
confirmed the same day). Delete from inside the workflow panel, live-probed
2026-09-02 (OJS, OMP, OPS, `manager.maya`, a declined scratch submission):
`openWorkflowModal()`'s `onClose` calls `fetchSubmissions()`, which triggers
the count reload through a five-second trailing throttle (`appStore.js`);
the browser sent `_submissions/viewsCount` right after the delete and the
sidebar read "6 Declined" → "5 Declined" (OPS "8 Declined" → "7 Declined",
heading "Declined (8)" → "Declined (7)") before any reload. A badge read
inside the throttle window shows the old number for up to five seconds,
which an earlier same-day observation ("4 Declined" beside "Declined (3)")
had taken for a lag until reload. With Reader as a Site Administrator's
only journal role, `_submissions/viewsCount` answers 401 on every
dashboard load, both in the session that ended their Journal Manager role
and after a fresh sign-in (live-probed 2026-09-28, all three apps; fn-a9).

<a id="fn-e"></a>
**e — addresses.** URL query params: `currentViewId`, `searchPhrase`,
filter params, `sortColumn`/`sortDirection`, `workflowSubmissionId` (+
`workflowMenuKey`, the open panel's menu position) — `dashboardPageStore.js` treats the URL as
the source of truth (an unknown `currentViewId` falls back to the first
view, dropping the phrase and filters: fn-a18). Legacy page `submissions`
(`PKP\pages\dashboard\DashboardHandler::index`) redirects through the
role-home logic — live-probed 2026-08-26 on all three apps during the
My Submissions build and re-probed the same day from the editorial side:
signing in as a manager lands on "Assigned to me", and the legacy
`{journal}/submissions` address forwards to `dashboard/editorial`.

<a id="fn-f"></a>
**f — heading, table, columns.** Heading `{currentView.name}
({itemCount})` + spinner (`DashboardPage.vue`). Editorial columns
(`useDashboardConfig.js::getColumns()`, default branch): `id` ("ID",
sortable), `title` ("Submissions"), `stage` ("Stage", label via
`getExtendedStageLabel` with a stage-colored dot rendered beside the
plain-text label — a small `rounded-full` span with a per-stage
background class, live-inspected 2026-08-26: the label sits in no bubble,
and the OPS incomplete row carries the same dot, labelled "Production"), `lastActivity` ("Days", sortable —
`DashboardCellSubmissionDays.vue`, days between `dateLastActivity` and
today), `activity` ("Editorial Activity"), `actions` ("Actions"). Page
size 30 (`PKPDashboardHandler::$perPage`); empty text "No Items"
(`grid.noItems`), "Loading" while fetching. Live-probed 2026-08-26: the
six header labels render identically on all three apps with sort controls
on ID and Days only; the heading carried its count ("Active submissions
(31)"); an empty view kept the full header row over the one "No Items"
row; a 31-row view showed "Previous / 1 / 2 / Next" pager buttons while a
1-row view showed none. The Stage cell of an incomplete submission read
"Incomplete" (OJS + OMP, live-probed 2026-08-26); OPS has no "Incomplete"
label — an incomplete preprint's read "Production". A review row's Stage
cell read "Review (Round 1)" (OJS) and "External Review (Round 1)" /
"Internal Review (Round 1)" (OMP), live-probed 2026-11-18 (two runs,
scratch journal and press).
Sort-cycle and paging address behavior: fn-a5 and
the Rule 4 exceptions (paging XHR carries `offset`/`page` params; the URL
never does). The line under the list is `TablePagination.vue`
(`common.showingXofX`), and the pager (`Pagination.vue`, nav label
`common.pagination.label` = "View additional pages") renders only when
there is more than one page, "Previous" disabled on page 1 and "Next" on
the last. Live-probed 2026-09-28 (all three apps, two runs, 31 active
submissions): "Showing 1 to 30 of 31", after "Next" "Showing 31 to 31 of
31" with the one remaining row, and "Showing 0 to 0 of 0" on an empty
view; "Next" and "Go to Page 2" fetched `offset=30`, "Previous" and "Go
to Page 1" `offset=0`; the address stayed `?currentViewId=active`
throughout and a reload returned to page 1 with 30 rows. The load
notice is `dashboardPageStore.js` calling `announce(t('common.loaded'))`
into the page's `aria-live="polite"` region as a new list is requested,
not once it arrives, and not for the first list (fn-a19).
Live-probed 2026-09-30 (all three apps, two runs): the region held
"Loaded" on arrival and after a search in English (Journal Manager), and
its code (fn-a12) on arrival for the Journal Manager and the Section
Editor and after a search or a sort in French; it was empty on later
reads, and the page's visible text never held it.

<a id="fn-g"></a>
**g — in-page search.** `DashboardControlSearch.vue` (the shared
`Search.vue`, which emits the phrase only on Enter, `@keydown.enter`, or
when cleared), label
`editor.submission.search` = "Search submissions, ID, authors, keywords,
etc."; sets the `searchPhrase` URL param and resets to page 1; the phrase
rides `submissionsQuery` alongside the view's own criteria — it narrows,
never widens. Chips row `DashboardActiveFilters.vue`: search chip with X
(`common.clearSearch`), per-filter chips (`common.filterRemove`), "Clear
Filters" (`common.filtersClear`) when filters are active. View switch
clears phrase and filters (store watcher). Live-probed 2026-08-26 (OJS):
the placeholder renders verbatim; the phrase matched a title, a numeric
submission ID and an author's family name; the chip read "Search:
{phrase}" and its X restored the full view with the heading count
following each way.
Live-probed 2026-10-05 (Rule 6; OJS, OMP and OPS `main`, two runs each,
a scratch Journal Manager and a scratch Section Editor, Series Editor or
Moderator, on scratch journals whose titles and abstracts held no digit
except where named): the box's accessible name and placeholder read
"Search submissions, ID, authors, keywords, etc."; a submission's ID,
with no digit anywhere in its text, listed it alone ("Active submissions
(5)" → "(1)"), also through the address `?currentViewId=active&searchPhrase={ID}`;
another's ID listed it with "Report number {ID} on lakes" and "Code
{ID}7 river notes" ("Active submissions (3)"; OJS 116 / 1167, OMP 110 /
1107, OPS 67 / 677); "20", which no ID or text held, gave "Active
submissions (0)"; "Zephyr" listed only the one submission by that
author. Abstracts holding the digits were not tried. The phrase rode the
view's own criteria in the `_submissions` request (`status[]=1`,
`assignedWithRoles…`, `isUnassigned`): a declined submission's ID on
"Active submissions" gave (0); on "Needs editor" (OJS, OMP) an ID whose
submission had an editor gave "Needs editor (0)"; the Section Editor's
"Assigned to me" gave (1) for an assigned ID and (0) for another.
Committing "study" from page 2 of "Active submissions (32)" landed on
page 1 (30 rows, "1" `aria-current`, `offset=0&page=1`). The chip read
"Search: {phrase}", its X named "Clear search phrase"; the X restored
"Active submissions (5)" with an empty box and address, and a reload of
a searched address kept the chip, the count and the box's text. A view
switch with "Search: Filler" and a Days filter applied gave "Assigned to
me (0)" with no chip, an empty box and neither parameter in the address,
and "Active submissions (32)" on return. An ID typed without Enter, then
"Needs editor" (OPS: "Assigned to me") pressed: the box still held the
ID over "Needs editor (4)" (OPS "Assigned to me (0)") with no chip and
no `searchPhrase`, and still held it back on "Active submissions (5)";
no dialog asked.

<a id="fn-h"></a>
**h — global search and the Search Results view.**
Sidebar item `itemType: 'search'`, label `editor.submission.searchGlobal`
= "Search submissions", prepended to the dashboards group only
(`PKPTemplateManager`); submit sets `searchPhrase` + `currentViewId=search`
(`SideNav.vue::onSearchSubmit`; empty submit clears). The view:
`Repository::getSearchView()` — "Search Results"
(`search.searchResults`), no status/stage filter, manager/admin span the
context, sub-editor/assistant get `assignedTo` with editorial roles;
appended to the page's view list only for the editorial page
(`PKPDashboardHandler::getViews()`), never as a counted menu entry. Store:
`SEARCH_VIEW_ID` — entering saves `_preSearchViewId`; the in-page search
control is filtered out on this view; when phrase and filters are all
empty the store returns to the saved view (or the first). Live-probed
2026-08-26: a manager's search surfaced a declined and a published
submission side by side under "Search Results (2)" (OJS); the in-page
search box was absent on the view and clearing the phrase returned to the
non-default view the search started from (all three apps); clearing the
phrase while a filter chip stayed active kept the "Search Results" view
(OJS).
Live-probed 2026-10-05 (Rule 6's number; OJS, OMP and OPS `main`, two
runs each): a submission's ID gave "Search Results (1)" listing it, and
another's ID "Search Results (3)" with the two titles holding its digits
(fn-g); a declined and an incomplete submission were found by ID too.
The assigned-only Section Editor's search found their assigned
submission by ID and gave "Search Results (0)" for an unassigned one.

<a id="fn-i"></a>
**i — filters.** `PKPSubmissionFilters` (shared):
`addSectionFields()` (skipped when the context has exactly one section;
it counts and lists every section, with no active or editor-only
condition; label `section.section`), `addAssignedTo()` (gated `isManagerOrAdmin()`,
label `editor.submissions.assignedTo` = "Assigned To Editor"; suggest list
from the users API restricted to manager+sub-editor role ids),
`addCategories()` (when any exist), `addDaysSinceLastActivity()`
(`FieldSlider` 0–180, label `submission.list.daysSinceLastActivity`);
the slider's direction live-probed 2026-08-26 (OJS): a value N keeps only
rows with idle days at or above N — a value of 5 against an all-Days-0
list emptied it.
OJS subclass adds `addIssues()` (when any issue exists; label
`issue.issues`); OMP subclass rebuilds the form *without* section fields
(OMP1); OPS subclass = shared set. The same form serves every dashboard
page — the role, not the page, decides the "Assigned To Editor" field
(probed 2026-08-26 on the author's list: a Manager+Author account gets it
there too — recorded in *My Submissions*). Modal
`DashboardModalFilters.vue`: title `common.filter` = "Filters", buttons
"Clear Filters" / "Apply Filters" (`dashboard.applyFilters`); apply emits
the form state into the URL params and closes. Live-probed 2026-08-26 on
the editorial dashboard: the seeded two-section journal's manager panel
listed Section / Assigned To Editor / Issues / Categories / Days since
last activity, labels verbatim; a one-section, no-issues, no-categories
scratch journal reduced to Assigned To Editor + Days since last activity;
a Section Editor's panel had no "Assigned To Editor" (OJS). The suggest
list showed no options until a name was typed, then exactly the journal's
Journal Managers and Section Editors — a Site Administrator appears in it
only through the Journal Manager group it also holds; an assistant and a
reviewer name returned nothing. OPS renders the field's label as
"Assigned to Moderator" (both a two-section scratch server and the seeded
server); a two-series press's panel offered no series or section field
(OMP1, editorial-dashboard leg).
Live-probed 2026-09-29 (Fields row "Section"; OJS and OPS, two runs on
scratch journals, the Journal Manager and an assigned Section Editor or
Moderator): one active section "Open" plus one inactive "Shut", and one
section plus one restricted to editors ("Items can only be submitted by
Editors and Section Editors."; OPS "Items can only be submitted by
Managers and Moderators."), each offered "Section" listing both titles as
plain checkboxes to both accounts; applying "Shut" narrowed "Active
submissions (2)" to its one submission with the chip "Section: Shut";
the default section alone offered no "Section" field. A two-series
press offered none to the Press Manager or the Series Editor (OMP1).
Live-probed 2026-09-29 (Rule 8; all three apps, two runs, the Journal
Manager and an assigned Section Editor, Series Editor or Moderator, each
read on the page and again after a reload): with "Section: Alpha" (OMP:
"Categories: Cat One") applied, reopening "Filters" showed it ticked (OMP:
a "Remove Cat One" chip in the field); the panel's "Clear Filters"
unticked it, sent no request and left the list behind with its chip and
narrowed count; "Close" then kept the chip, the count and the address
parameter (`sectionIds` / `categoryIds`), and the panel reopened ticked;
the panel's "Clear Filters" then "Apply Filters" restored the full view
with no chip and a clean address; the chips row's "Clear Filters" did the
same at once. A tick left unapplied, then "Close": no request, the list
unchanged ("Active submissions (2)", no chip), no browser dialog, and the
panel reopened empty; a reload read the same.
Live-probed 2026-10-05 (Rule 8b, with a search; OJS, OMP and OPS
`main`, two runs each, a scratch Journal Manager, 31 "Filler study"
submissions created that day): "Search: Filler" plus "Days since last
activity" at 1 read "Active submissions (0)" with the chips "Search:
Filler" and "Days since last activity: 1" (its X named "Clear filter:
Days since last activity: 1") and "Clear Filters" beside them, which a
search alone did not show; pressing that "Clear Filters" gave "Active
submissions (31)" with the "Search: Filler" chip alone, the address
keeping `searchPhrase=Filler` and losing `daysInactive`; a reload read
the same.
Two values in one field (Rule 8a; formerly A11): `DashboardActiveFilters.vue`
renders one chip per entry of `activeFiltersList` (field label plus value
label), its X emitting `removeFilter(name, value)`. Live-probed 2026-11-18
(two runs, scratch contexts, the Journal Manager): "Archive" and "Main"
ticked in "Section" (OJS, OPS) read "Active submissions (3)" with the
chips "Section: Archive" and "Section: Main" (their X named "Clear filter:
Section: Archive" and "Clear filter: Section: Main") and both `sectionIds`
in the address; the X of "Section: Archive" left "Active submissions (2)",
the two "Main" submissions, the chip "Section: Main" alone and one
`sectionIds`. "Cat One" and "Cat Two" picked in "Categories" (all three
apps) gave the two chips "Categories: Cat One" and "Categories: Cat Two".
The number box (Fields row "Days since last activity"): pkp/ui-library#998,
for the accessibility issue pkp/pkp-lib#9360 (setting the days took too
long by keyboard and was cumbersome with a screen reader), gave
`FieldSlider` a number box (`input#submissionFilters-daysInactive-input`,
`type=number`, `min=0`, `max=180`, `step=1`) that the `<label>` now
names, so the label names both the slider and the box; the box reaches
the form on `change` (blur or Enter) and PageUp/PageDown on the slider
move 10 steps. Live-probed 2026-11-30 (OJS `main`, `editor.diana` on the
seeded journal; the typed-then-applied legs on OJS, OMP and OPS `main`):
under the label "Days since last activity" the track's ends read "0" and
"180", the box beside it with no value text above it; a fresh panel read
"0" in the box and in the slider's `aria-valuenow` and `aria-valuetext`;
the accessibility tree read `slider "Days since last activity"`, then
`text: 0 180`, then `spinbutton "Days since last activity": "0"`.
Typing left the slider at "0" until the box was left: after Tab, 999 read
"180" in both, -5 read "0", 12.5 read "13", an emptied box "0"; 45 then
Enter moved the slider to "45" at once with the panel still open and the
address unchanged until "Apply Filters". ArrowUp twice inside the box
read "2" in both before leaving it. On the slider, from 0: PageUp "10",
PageUp "20", PageDown "10", ArrowRight "11"; End then PageUp "180"; Home
then PageDown "0"; the box followed every press. 30 typed and "Apply
Filters" pressed at once with the mouse closed the panel with the chip
"Clear filter: Days since last activity: 30" and `daysInactive=30` in the
address, and "Filters" reopened with "30" in the box (all three apps; the
same on "My Submissions" for `author.alex` and, OJS and OMP, on the
reviewer's assignments list). After "Apply Filters" or "Close", the
reopened panel held one box, named by the label, and a press on the label
text focused it (all three apps).

<a id="fn-j"></a>
**j — the activity cell.**
`useDashboardConfigEditorialActivity.js::getEditorialActivityForEditorialDashboard()`,
branches in Rule 9's order: author-conflict alert
`dashboard.noAccessBeingAuthor` (assigned as author AND not assigned via
manager/sub-editor/assistant), reviewer-conflict
`dashboard.noAccessBeingReviewer`; declined status →
`dashboard.declinedDuringStage`; `submissionProgress` → "Complete
submission" (`submission.list.completeSubmission`) → redirect to the
wizard (`submission?id={id}`); Submission stage without `editorAssigned` →
"Assign Editor" (`submission.list.assignEditor`) →
participant-assign side modal; review stages → round-status branches
(strings quoted verbatim in Rule 9e; `REVIEW_ROUND_STATUS_*`), with
`dashboard.assignReviewers` = "Assign Reviewers" on
`PENDING_REVIEWERS`; the deciding-editor collapse to recommendation
messaging applies only when `isCurrentUserDecidingEditor` — true only
when the user is a deciding editor AND recommending editors are assigned
(`submission/maps/Schema.php::getPropertyStages()`) — the collapse maps
the reviewer-side round statuses (pending reviewers, pending / ready /
completed / overdue reviews, returned to review) to
`PENDING_RECOMMENDATIONS`, an alert with no indicators, ahead of the 9e
branches (revision statuses unmapped); recommend-only
branches per `currentUserCanRecommendOnly` / `currentUserRecommendation`
(a recommend-only editor without their own recommendation gets the
recommendation round statuses mapped back to reviews-completed or
pending-reviews, so the 9e branches render; code read 2026-09-30);
`WORKFLOW_STAGE_ID_EDITING` → `dashboard.copyEditedFilesUploaded`;
Production + scheduled + issue label → `dashboard.toBePublishedInIssue`
(the issue condition makes 9h OJS-only in practice); else empty. The
conflict branches suppress "View" and the cell's action buttons alike
(`DashboardCellSubmissionActions.vue::showButton` — editorial page only).
Live-probed 2026-08-26, branch by branch: conflict rows rendered both
fixed sentences verbatim, press included, with no buttons on the row
(OJS + OMP, author and reviewer variants; the Site Administrator's
rows: fn-a3); "Complete submission"
entered the author's wizard (fn-a2); "Assign Editor" opened the "Assign
Participant" window, and after assigning, the cell went quiet, the row
left "Needs editor" and its count dropped (OJS + OMP), while a fresh
preprint's cell stayed empty with no button (OPS control); declined rows
read "Declined during the Review stage." / "Declined during the
Production stage." (OPS) and kept "View"; the 9e revision and
confirmation strings rendered verbatim — a resubmit row stacks "Revisions
submitted" and "New review round to be created" as two lines in one
cell — and the minimum-required sentence replaced the all-confirmed one
once a required-reviews minimum was set (OJS + OMP; the
confirmed-vs-minimum arc OJS); the recommending-editor arc rendered its
five strings byte-identically on journal and press — the closing "All
editorial recommendations have been received…" sentence also shows to an
unassigned journal-wide Journal Manager, not only a deciding editor;
copyediting rows counted uploads (OJS + OMP); a scheduled OJS row read
"To be published in issue {issue}" with a "Scheduled" stage label and no
longer listed under "Active submissions"; production and published rows
on OMP and OPS kept an empty cell (no scheduled state is reachable
through a press's publish screens).
Live-probed 2026-11-18 (two runs each, scratch journals, presses and
servers). Rule 9b: a decline seeded on the review stage read "Declined
during the Review stage." (OJS) and "Declined during the External Review
stage." (OMP), one seeded on OMP's internal review "Declined during the
Internal Review stage."; Submission-stage declines read "Declined during
the Submission stage." (OJS, OMP) and the preprint server's "Declined
during the Production stage."; every declined row kept "View". Rule 9f
(OJS, OMP; three submissions in review, each with an assigned deciding
Section Editor and a recommending Section Editor seeded through
`participants[].recommendOnly`, none recorded: "Recommend bare study" with
no reviewers, "Recommend pending study" with one open request, "Recommend
done study" with one completed review): the deciding Section Editor's
cell read "Recommending Editors are tasked to advise the next steps for
this submission", no indicator, on all three; the recommending one's read
"Assign Reviewers", one "Awaiting Response from the reviewer" ring and
one "Review completed on {date}" icon (formerly A14); an unassigned
Journal Manager's read "Assign Reviewers" on the first and the sentence,
no indicator, on the other two.

<a id="fn-k"></a>
**k — review activity indicators.**
`DashboardCellSubmissionActivityReviews.vue` (one item per assignment in
`getCurrentReviewAssignments` — active assignments of the current round)
→ `ReviewActivityIndicator` + `ReviewActivityIndicatorPopover.vue`;
config per reviewer status in
`useDashboardConfigReviewActivity.js::ConfigPerStatus` — indicator
variant (`displayVariant`: `progress`, a ring with the day count; `fill`,
a filled disc with the day count, for `REVIEW_ASSIGNMENT_STATUS_REVIEW_OVERDUE`
alone; or an icon; `colorVariant` `attention` for the two overdue
statuses, negative for declined/cancelled, success for
received/viewed/complete/thanked), popover title/description keys
(`dashboard.reviewAssignment.status*`), and the three button slots
mapped to Reviewer-manager actions (resend request, edit due date, review
details, cancel, unassign, and reinstate on a cancelled request; "View
recommendation" / "View unread recommendation" open review details). Titles quoted verbatim in the
Rule 10 table; "Unassign" is the popover's label
(`dashboard.reviewAssignment.action.unassignReviewer`) for the same act
the Reviewers panel calls "Unassign Reviewer". The recommendation line in
the completed popover renders only when the journal supplies
recommendation options (OJS; OMP/OPS get the without-recommendation
description). Store handlers (`reviewerAddReviewer`,
`reviewerResendRequest`, `reviewerEditReview`, `reviewerReviewDetails`,
`reviewerCancelReviewer`, `reviewerUnassignReviewer`, `fileUpload`,
`participantAssign`) each refetch the list on close. Indicator looks and
popover texts live-probed 2026-08-26 (OJS + OMP, nine reviewer states per
app): headlines, descriptions, ring/icon variants and colors rendered per
the Rule 10 table, identical across the two apps except the completed
popover's recommendation line — the journal names the recommendation, the
press shows the completed sentence without one; the unread button flipped
to "View recommendation" once the recommendation had been viewed. Popover
buttons live-probed 2026-08-26 (OJS + OMP, every button pressed on each
app): each opened the same side window the workflow's Reviewers panel
opens — "Edit Review", "Review Details: {title}", "Unassign Reviewer",
"Cancel Reviewer", "Resend Review Request" — and the list refetched after
the window closed, including a close without saving. With
pkp/ui-library#853 (issue pkp/pkp-lib#13359; driven
2026-09-23 on OJS at the PR heads `cab09538` and `51f0c727`, before its
merge) the handlers still refetch at every close: `refetchCallback`
ignores the close's `dataChanged` flag, and `openWorkflowModal()`'s
`onClose` always refetches. The review window marks the review read
(`…/consider`) only once it has loaded, and the dashboard's refetch at
the close can go out before that call or alongside it: a window closed
that soon leaves "View unread recommendation" until a page reload (the
kept check `shared/playwright/checks/sync/ui-library-853/stale-read.js`,
which holds that call until the window has closed: one `/_submissions`
reload, the popover still "View unread recommendation", at both heads;
at the tip's lib/ui-library `2034439a` it offered "View
recommendation"). At `51f0c727` scenario 9's earlier test, with no wait
before "Cancel", went red twice in 16 repeats, the list GET 14–25 ms
before the mark;
*[Reviewer assignment & management](U27-reviewer-assignment-and-management.md#a32)*.
The days on the ring and in the sentences: until pkp/ui-library#1012
`getDays()` took `calculateDaysBetweenDates(new Date(), {the due date})`,
whole 24-hour periods from this moment to the start of the due date, one
short as soon as the day had begun; the PR passes `{ignoreTime: true}`,
which takes both sides as days of `pkp.context.timeZone` before
subtracting. Driven 2026-10-08 on OJS and OMP at the PRs' heads
(ui-library `e5880958`, pkp-lib `09f80a196f`), before the merge, on
PKP's default test dataset freshly loaded (the kept check
`shared/playwright/checks/sync/pkp-lib-13473/popovers.js`): a response
due 10 days, 1 day and 0 days ahead read 10, 1 and 0 on the ring and in
"Awaiting response in {days} days", the same from browsers set to
UTC+14 and UTC-11; a review due 7 and 1 days ahead read 7 and 1; the
overdue counts (1, 3 and 7 days back) read as at the bases. Control at
the bases (ui-library `7f5e51ca`, pkp-lib `151e6e9d69`): 9, 0 and 0, and
6 and 0. With the fleet's `time_zone` set to "Pacific/Kiritimati" (the
site a day ahead of the machine), OJS: a response due on the site's
tomorrow read 1 at the heads and 0 at the bases, one due on the site's
today 0 at both, one due on the site's yesterday "overdue by 1 days" at
both. The dashboard's "Days" column calls the function without the
option and is unchanged.
Live-probed 2026-11-18 (OJS and OMP `main`, two runs, a scratch journal
and press, the Journal Manager): the popover's "Edit Due Date" opened
"Edit Review", which took past dates. A response due date set to
tomorrow read 1 on the ring (fn-a21). A response date set to yesterday
gave "Review Request overdue by 1 days" ("This reviewer has not
responded to the review request. A response was due on {date}", "Edit
Due Date" · "View details" · "Unassign"); a review date set to yesterday
on an accepted request gave "Review overdue by 1 days" ("This reviewer
has not completed their review. The review was due on {date}.", "Edit Due
Date" · "View details" · "Cancel Reviewer"); both read -1 in the
attention color, and both submissions listed under "Reviews overdue",
its badge at 2. Test run 2026-11-18 (OMP, scenario 9): the overdue
request's ring carried the attention color on its stroke, while the
overdue review's indicator, its day count inside, carried no ring
stroke in that color (no `stroke-attention`); the run went green once it
accepted `fill-attention` as well, the `fill` variant above. The mapping
file is identical in OJS's and OMP's lib/ui-library. The assigned Section Editor's row carried an indicator
for every reviewer, declined and cancelled ones included; the assigned
Funding Coordinator's did not (fn-a7).

<a id="fn-l"></a>
**l — open in place.** `dashboardPageStore.js::openWorkflowModal()`: side
modal hosting the workflow page; sets `workflowSubmissionId` (+ menu-key
param) in the URL; `onClose` clears them and refetches; a URL carrying
`workflowSubmissionId` auto-opens on load. Live-probed 2026-08-26 on all
three apps from the editorial dashboard (and the same day from the
author's list — same store path): "View" opened the panel in place, the
address gained `workflowSubmissionId` + `workflowMenuKey`, reloading that
address reopened the panel, and closing restored the bare list address.

<a id="fn-m"></a>
**m — bulk delete.** `useDashboardBulkDelete.js`:
`bulkDeleteIsAvailableForUser` = editorial page AND (site admin or
manager); `canBeDeleted` per row = `submissionProgress` AND (admin /
manager, or assigned author — the author leg serves My Submissions).
Entry `DashboardControlBulkActions.vue` ("More Actions" ellipsis; item
disabled while no listed row is deletable), selection-mode buttons
`DashboardControlBulkDeleteButton.vue`, confirm dialog strings
`dashboard.submissions.incomplete.bulkDelete.*` (quoted verbatim in
Rule 12), request = bulk delete on the backend-submissions API
(`_submissions?ids[]`), then refetch; any query change resets the
selection (store watcher). Server side
(`PKPBackendSubmissionsController::bulkDeleteIncompleteSubmissions`):
role gate admin/manager/author, refuses non-incomplete ids, and re-checks
each submission via `Repository::canCurrentUserDelete()` — whose
manager/admin branch is role-only (no stage-assignment condition), so a
preprint-server manager is expected to succeed where the OPS author
cannot (the author-side 🐞 recorded in
*[My Submissions](U22-my-submissions.md)*). Live-probed 2026-08-26: the
full flow ran on OJS — dialog strings verbatim, checkboxes on incomplete
rows only, the delete button disabled until a tick, dialog-Cancel exiting
selection mode entirely, and changing view/search/filters dropping the
selection; the Confirm leg deleted on OMP and on OPS (the preprint-server
manager's delete succeeded, as the role-only branch predicts); a Section
Editor's and an assistant's dashboards rendered no "More Actions" button
at all (OJS + OMP, with the button row's neighboring controls as positive
controls). Live-probed 2026-11-18 (all three apps, two runs): in
selection mode, opening "Published" and returning to "Active submissions
(3)", or committing a search that listed the two drafts, left no checkbox
on any row and no "Delete Incomplete Submissions" button, with both
drafts still listed. The filters leg rests on the 2026-08-26 drive and the same
watcher. The single-row delete endpoint on the
same API is not offered by this page's screens.

<a id="fn-n"></a>
**n — the outstanding-tasks email.** Scheduled task
`PKP\task\EditorialReminders` — registered `monthlyOn(1)` in the OJS and
OMP schedulers (`APP\scheduler\Scheduler`); the OPS scheduler does not
register it (absence = install fact). The task queues one
`PKP\jobs\email\EditorialReminder` job per active manager/sub-editor per
enabled context. The job re-checks role and opt-out
(`NOTIFICATION_TYPE_EDITORIAL_REMINDER` blocked list), collects the
editor's assigned queued submissions, and builds up to 20 outstanding
lines: Submission stage → "waiting initial review"; review-stage round
statuses pending reviewers / pending reviews / reviews ready / reviews
completed / reviews overdue / revisions submitted; copyediting or
production idle > 30 days. Mailable `PKP\mail\mailables\EditorialReminder`
(template key `EDITORIAL_REMINDER`): subject "Outstanding editorial tasks
for {$contextName}", body listing the tasks with links to
`dashboard/editorial`, from the context's principal contact, with an
unsubscribe link (`allowUnsubscribe`) and a paired in-app notification.
Sent only when at least one line exists. No screen triggers the task or
sends the email, so every claim resting on this footnote is read from the
code, the unsubscribe link included.

<a id="fn-o"></a>
**o — the read-and-launch claim.** The send-nothing leg live-probed
2026-08-26 (OJS): the Mailpit total stood at 500 before, during and after
a full session of listing, searching and filtering — nothing sent. The
listing ops are read-only queries on the backend submissions API (fn-a,
fn-m) with no logging step. Live-probed 2026-11-18 (all three apps, two
runs, a scratch context): the context's `event_log` rows for the listed
submissions stood at 14 before and after a pass of search, the search
chip's X, a filter, a view switch and an in-page search, and
Mailpit held nothing new for the Journal Manager or the author.

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** A scratch journal (the suites' choice, so every
badge count is the scenario's own) with a throwaway Journal Manager
(`manager`) and Author (`author`; passwords = username doubled, as for
every throwaway account below), holding one submitted submission, one in
copyediting (`decisions: ['skipExternalReview']`, OJS and OMP), one in
production (`decisions: ['skipExternalReview', 'sendToProduction']` on
OJS and OMP; on OPS the submitted preprint already sits on Production, so
one seed serves both) and one `published: true`, all by the author. Sign
in on the journal's own login page (`{path}/login`): landing on
`dashboard/editorial` "Assigned to me" is the landing rule in
*[My Submissions](U22-my-submissions.md)*, "Landing". The "Reviews
overdue" badge color is the attention variant (fn-d). The copyediting
cell's count is expected at 0, since a seeded submission carries no files
(scenarios.md); the suites match the label and read the number. The
"No Items" control uses whichever view's badge reads 0. The "Loaded" leg
reads the page's polite live region right after the sign-in landing,
whose address names no view (an address naming one stays silent, fn-a19),
and the page's visible text for its absence (fn-f).

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** A scratch journal with a throwaway Journal
Manager, an Author and a Section Editor holding no section assignment (so
a submit auto-assigns nobody) and, on OJS and OMP, the `externalReviewer`
role too. Four submissions by the author: one with
`participants: [{username: <se>, role: 'sectionEditor'}]`, one untouched
("Unassigned study"), one submitted by the Section Editor's own account
("Authored study"), and on OJS and OMP one moved to review with
`reviewRounds: [{reviewers: [{username: <se>, status: 'invited'}]}]`
("Reviewed study"). The negative claims ("appears in no view") are checked
across every sidebar entry plus the global search for the title. Author
and reviewer legs live-probed 2026-08-26 (fn-c).

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A scratch journal; three active submissions
with distinct titles ("Search target" among them) and one `published:
true` ("Published study"), so narrowing is observable against the heading
count. The Days filter at 30 against rows created today keeps no row: the
combined bullet asserts the two chips, "Clear Filters" and an empty list.
The mailbox bullet reads the mail catcher (Mailpit, one shared instance
at `MAILPIT_URL`, default `http://127.0.0.1:8025`) and compares its total
(`messageCount()`) before and after, paired with a positive control the
test sends itself. The chips-row "Clear Filters" leg re-commits the search
and the Days filter at 30 (an empty list, as above) and reads the search
chip alone and "(1)" after the press (fn-i, 2026-10-05). The no-Enter leg
types into the box without Enter, opens "Published" and reads the box's
value, the heading and the absent chip (fn-g, 2026-10-05), then empties the
box so the control starts clean.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** A scratch journal; one submission declined
from the Submission stage (`decisions: ['decline']`, so its activity cell
stays quiet) plus one active as noise; start the search from "Active
submissions" (a non-default view, so the return is observable). The Days
filter at 30 on today's rows empties the results; the filter chip and the
view name are the observables (Rule 7's filters-on-results and
phrase-cleared-alone legs live-probed 2026-08-26, fn-h). The four active
submissions are the number leg's: "Lake survey" seeded first, its ID read
from the seed's answer, then "Report number {ID} on lakes" and "Code
{ID}7 river notes", and "Other study" as the row the number drops; every
title and abstract holds no other digit, as in the probes of fn-g and
fn-h (2026-10-05).

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** A scratch journal; the idle submission
cannot be seeded, because the scenario endpoints cannot backdate last
activity (checked 2026-08-26), so the suites set the slider to 30 against
fresh rows and assert the chip, the narrowing (to no rows) and the
restore; the slider keeps rows idle *at or above* the value (fn-i). The
number-box leg reopens the panel over the applied 30, types 999 over it,
presses Tab and reads the box's value and the slider's `aria-valuenow`,
both "180", then closes the panel unapplied; the box is reached by its
role, `spinbutton`, since the label names the slider and the box alike
(fn-i, 2026-11-30). The
"Section" legs (OJS and OPS) need a three-section scratch context,
`sections: [{abbrev: …}, {abbrev: …, isInactive: true}, {abbrev: …,
editorRestricted: true}]`, the first entry renaming the default section,
with one submission seeded under the second (`section: <abbrev>`). The
two keys are the section window's "Mark this section as inactive…" and
"Items can only be submitted by Editors and Section Editors." (OPS
"…Managers and Moderators.") boxes ticked (scenarios.md `sections[]`; a
probe of the same shape in fn-i, 2026-09-29). OMP seeds the same three
as `series[]` with the same two keys (the series window's boxes,
scenarios.md `series[]`) and one monograph in the inactive series, but
its panel has no series field (OMP1), so no leg reads them on screen.
The "Assigned To Editor" leg
needs the throwaway Section Editor assigned to one submission
(`participants: [{username: <se>, role: 'sectionEditor'}]`); the suggest
list is opened without typing first, then the name is typed and picked.
The chip's-X leg adds the Days filter at 30 on top (the list empties)
and drops the Days chip: the editor's chip and its one row are back. The
"Switching views" bullet opens "Published" with the editor's chip still
active. The panel leg applies the "Assigned To Editor" filter again on
"Active submissions" and reads the panel, the chip and the heading count
after each press (fn-i, 2026-09-29); "not at 30" is the slider's value
read on reopening. The Section Editor's control leg reuses the same
account. The "Categories" legs (all three apps) seed the context's
two categories as
`categories: [{path: 'catone', title: 'Cat One'}, {path: 'cattwo', title: 'Cat Two'}]`
(scenarios.md `categories[]`) and place one fresh submission in each
through the submission's `categories` key, a list of category paths
(scenarios.md, the publication keys); the two chips read "Categories:
Cat One" and "Categories: Cat Two" (fn-i, 2026-11-18).

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** The seeded journal: a scratch submission by
`author.alex`, viewed by `manager.maya` (OMP: `editor.diana`); assert the
address gains the open-panel parameter, survives reload, and is restored
exactly on close.

<a id="fn-s7"></a>
**s7 — scenario 7 seeding.** A scratch journal. For the paging leg, 31+
submissions (builder loop); the sort legs need only a handful with
distinct IDs and idle times. The paging leg may be dropped by the test
authors if seeding cost is prohibitive — sorting is the load-bearing
claim. The Days-*ordering* leg has its own seeding constraint (checked
2026-08-26): the scenario endpoints cannot backdate last activity, so on a
same-day database every row ties at 0 days and reordering by idle time is
not observable — the test may limit the Days assertion to the address
recording the sort and the list refetching, as the paging leg may be
dropped. The third-click leg reads the address (`currentViewId` alone,
no `sortColumn` or `sortDirection`) and, after a reload, compares the
rows with the order read on arrival (fn-a5). The "Days" leg reads the
address after each of its two clicks. The control re-sorts by "ID",
descending, and compares the whole row order before and after the
reload, on submissions seeded so that no two share a submission date and
time (A16).

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** {OJS OMP} A scratch journal; one submission
submitted with no participants beyond the author (`participants: []`), and
a throwaway Section Editor to assign. On OMP the submission stage precedes
internal review as on OJS. "Assign Editor" is pressed on "Needs editor",
whose heading total is read in place, 1 then 0; the empty cell is read on
"All in submission stage", where the row stays listed.

<a id="fn-s9"></a>
**s9 — scenario 9 seeding.** {OJS OMP} Five submissions moved to review
(`decisions: ['sendExternalReview']`): one with `reviewRounds:
[{reviewers: []}]`, one with two reviewers `invited` and a third
`status: 'declined'`, one with `decisions: ['sendExternalReview',
'requestRevisions']`, one with `decisions: ['sendExternalReview',
'resubmit']` (the "Request Revisions" decision with and without "Require
New Review Round"), and one with a single reviewer `status: 'accepted'`
(a cancelled status has no key, scenarios.md, so the editor cancels on
screen). OJS runs it on the seeded journal (`manager.maya`,
`author.alex`, `reviewer.julia` and `reviewer.paul` invited,
`reviewer.amara` declined, `reviewer.adam` accepted); OMP on a scratch press with throwaway
reviewers, since the roster reviewers are not enrolled on a scratch
context. Seed the two open requests as invited, not accepted (observed
2026-08-26): the "Awaiting Response from the reviewer" popover belongs to
an open request — an already-accepted one shows the "Ongoing review -
request accepted" popover instead, which is what the "accepted request"
bullet reads after the reviewer's on-screen accept. The declined
reviewer's icon and popover are the declined row of the Rule 10 table
(fn-k). "View details" opens the "Review Details: {title}" window (fn-k).
The cancel leg presses the popover's "Cancel Reviewer", confirms in the
"Cancel Reviewer" window (fn-k) and reads the cancelled row of the Rule 10
table after the list refetches; the "Reinstate Reviewer" window is opened
and closed unsubmitted (what a reinstatement does is *Reviewer assignment
& management*'s). "Its only action" counts the popover's action buttons:
every popover also renders the review-type badge as a button (seen
2026-11-12, OMP), so a count of all its buttons reads two. The cell's
sentence after the cancel is A20's (fn-a20) and is not asserted.
The reviewer accepts and later completes through their own wizard
([reviewer flows](U28-reviewers-review.md)), the list reloaded after
each.
"Overdue study" holds one reviewer `invited` and one `accepted` (OJS:
`reviewer.paul` and `reviewer.adam`, each also on another submission of
the scenario; OMP: two more throwaway reviewers). No key seeds a due
date (`responseDue` and `reviewDue` are not built, scenarios.md), so the
editor sets the dates on screen in the "Edit Review" window the
popover's "Edit Due Date" opens (fn-k), typed as YYYY-MM-DD relative to
the site's today; the review due date may not precede the response due
date ([→ deadlines](U27-reviewer-assignment-and-management.md#due-dates)),
so the review-overdue leg moves both. The overdue legs, the ring at 1
and "Reviews overdue" were live-probed 2026-11-18 (fn-k); the round in
the Stage cell the same day (fn-f).

<a id="fn-s10"></a>
**s10 — scenario 10 seeding.** A scratch journal; a Manager+Author combo
account (`roles: ['manager', 'author']`, plus `'externalReviewer'` on OJS
and OMP) with one submission it submitted, an unrelated submission as the
positive "View" control, and on OJS and OMP a third moved to review with
the combo account invited as its reviewer (`decisions:
['sendExternalReview'], reviewRounds: [{reviewers: [{username: <combo>,
status: 'invited'}]}]`). The reviewer notice is the second fixed sentence
of fn-j; the test matches it by "Review Assignments", not by its role
wording (A3).

<a id="fn-s11"></a>
**s11 — scenario 11 seeding.** s2's assigned submission, titled "Declined
study", seeded active and declined by the manager on screen, from its
current stage inside the workflow panel opened by "View", so the badge and
total can be read after the panel closes (Rule 13, fn-d). The decision is
the "Decline Submission" wizard on every app: the Submission stage's on OJS
and OMP, the Production stage's on OPS, where a submitted preprint already
sits on Production ([→ Submission stage](U25-submission-stage.md)). Test
run 2026-09-12 on OPS: the wizard opened from inside the panel under the
heading "Decline Submission", and the row's activity cell then read
"Declined during the Production stage." (Rule 9b). The Section Editor checks:
no "Declined" sidebar entry (and on OJS and OMP no "Needs editor" entry —
rosters live-probed 2026-08-26, fn-b), submission absent from all views,
found via global search. The delete leg presses the declined stage's
"Delete" inside the panel and confirms the "Delete" dialog (fn-d,
live-probed 2026-09-02 on all three apps): the count reload runs through
a five-second trailing throttle, so the badge read allows up to five
seconds and never reloads the page. The review-stage declines are
seeded by the author (OJS and OMP): "Review declined study" with
`decisions: ['sendExternalReview', 'decline']` (OMP
`['skipInternalReview', 'decline']`) and, on OMP, "Internal declined
study" with `decisions: ['sendInternalReview', 'decline']`, the decline
resolved to the stage it is taken on (live-probed 2026-11-18, fn-j).

<a id="fn-s12"></a>
**s12 — scenario 12 seeding.** A scratch journal; two incomplete
submissions (`submitted: false`) by two throwaway authors plus one
submitted control. The author leg signs in as one of the two and reads My
Submissions ("Incomplete submissions"; "Active submissions" on OPS) and
the mail catcher (fn-s3 names it) scoped to that author's address, paired
with a positive control. The two "Cancel" legs and the view-switch leg
(fn-m, live-probed 2026-08-26: dialog-Cancel exits selection mode
entirely; a view change drops the selection) run before the delete, each
re-entering selection mode through "More Actions"; after each, both
incomplete rows are asserted still listed. The view-switch and search
legs also read the checkboxes and both buttons gone (fn-m, live-probed
2026-11-18); the two drafts' titles are the ones the search leg types. The grayed entry is read by
reopening "More Actions" on the same page after the deletion. The Section Editor negative leg asserts the "More
Actions" button itself is absent — count 0, not a menu missing one entry
(positive control: the same account sees the button row's other
controls).

<a id="fn-s13"></a>
**s13 — scenario 13 seeding.** {OJS} The seeded journal (`manager.maya`);
a scratch submission scheduled into a created-but-unpublished issue
(schedule path per the production/issue features) plus one active scratch
submission in no issue. Creating the scratch issue: with the default show
volume/number/year/title checkboxes on, all four identification fields
are required (probed 2026-08-26). Seeding caveat (probed 2026-08-26,
deterministic): in the "Schedule For Publication" window, choosing "Assign
To Future Issue and Schedule Only" as the very first issue-assignment pick
produces the publish-immediately confirmation instead of the schedule one
— a defect of the publication-scheduling screens (production-stage
territory, no spec yet). To seed the scheduled state, pick "Assign To
Future Issue and Publish Immediately" first, then switch to "…Schedule
Only": the confirmation then reads "This will be published when {issue}
is published…" and the row schedules correctly. The suites seed the
scheduled article through the scenario tooling instead: `published: true`
into an unpublished issue reaches the scheduled row only with `decisions:
['skipExternalReview', 'sendToProduction']`. Without them it lists under
"Scheduled for publication" with Stage "Submission" and, with no editor
assigned, "Assign Editor" in its activity cell (live-probed 2026-11-18,
two runs: with the decisions, Stage "Scheduled" and "To be published in
issue Vol. 9 No. 2 (2026)").

<a id="fn-s14"></a>
**s14 — scenario 14 seeding.** {OMP} A scratch press; two monographs: one
sent to Internal Review (`decisions: ['sendInternalReview']`, the round's
`stage: 'internal'`), one to External Review (the skip-internal decision);
no reviewers on either round, so both activity cells offer "Assign
Reviewers" (the OMP suite's S14 asserts the button on both rows).

<a id="fn-s15"></a>
**s15 — scenario 15 seeding.** {OPS} The seeded server, `manager.maya`;
one fresh scratch preprint and two incomplete ones for the cleanup leg
(succeeds — fn-m; contrast with the author-side refusal recorded in
*[My Submissions](U22-my-submissions.md)*).

<a id="fn-s16"></a>
**s16 — scenario 16 seeding.** The seeded journal: `author.alex` (Author
only on every app) types `{journal path}/dashboard/editorial`; the control
is `manager.maya` at the same address. Live-probed 2026-08-26 on all three
apps (fn-a): the author-only account got "The current role does not have
access to this operation."

<a id="fn-s17"></a>
**s17 — scenario 17 seeding.** {OJS OMP} Two scratch journals, each with
a throwaway Journal Manager, Author and `externalReviewer`: one created
without a `review` key (the install default, "Minimum Confirmed Reviews
Required" 0, seed-facts.md), one with `review: {numReviewsPerSubmission:
1}` (scenarios.md "Configuring a scratch context"). Each holds one
submission moved to review (`decisions: ['sendExternalReview']`; on OMP
`skipInternalReview` reaches the external stage the same way) with
`reviewRounds: [{reviewers: [{username: <reviewer>, status:
'completed'}]}]`: a submitted, unconfirmed review, whose popover is the
completed row of the Rule 10 table. Confirming is "Mark as Complete" in
the "Review Details: {title}" window the popover's "View unread
recommendation" opens (fn-k;
[→ reading and confirming](U27-reviewer-assignment-and-management.md#read-review)).
The "Needs reviews" membership is asserted only on the journal with the
minimum: at the default the view keeps the row too (fn-b: a setting of 0
behaves as a floor of one), but that is a footnote fact the body does not
state, so no scenario relies on it. Message strings: fn-j (the
minimum-required sentence replaced the all-confirmed one once a minimum
was set, OJS + OMP).

<a id="fn-s18"></a>
**s18 — scenario 18 seeding.** {OJS OMP} A scratch journal (OMP: press)
with a throwaway Journal Manager, Author and `externalReviewer`, and two
throwaway Section Editors (Series Editors on OMP) holding no section
assignment, so a submit auto-assigns nobody. Two submissions by the
author, moved to review (`decisions: ['sendExternalReview']`; on OMP
`skipInternalReview`), each with
`participants: [{username: <decider>, role: 'sectionEditor'}, {username: <recommender>, role: 'sectionEditor', recommendOnly: true}]`
(scenarios.md `participants[]`: the Participants panel then reads "Only
allowed to recommend an editorial decision" under the recommender's
role): "Recommend bare study" with `reviewRounds: [{reviewers: []}]`,
"Recommend pending study" with the reviewer `status: 'invited'`. Neither
editor records a recommendation. Each account signs in on the journal's
own login page; the Journal Manager reads "Active submissions". The
three reads were live-probed 2026-11-18 on OJS and OMP (fn-j), with a
third submission holding a completed review that read the same way.

<a id="fn-a1"></a>
**a1 — A1 evidence.** `TYPE_DECLINED`'s role list is
admin+manager+author; no editorial view type includes declined status for
sub-editor/assistant, and the published view's role list does include
them — the gap is specific to declined. The search view has no status
filter and is available to all four editorial roles (fn-h), which is what
keeps the submission reachable. Live-probed 2026-08-26 on all three apps:
no Section Editor / Series Editor / Moderator or assistant sidebar
offered a "Declined" (or "Needs editor") entry, while a manager's global
search surfaced declined and published rows side by side (fn-h). The last
leg — a Section Editor's own global search returning *their* declined
submission — was observed live 2026-08-26 in the scenario-11 walk (OJS):
the search returned "Search Results (1)" listing the declined submission
with its "Declined" stage label and its "View" button. Re-walked
2026-10-28 on PKP's default dataset, `main` and `stable-3_5_0`, OJS, OMP
and OPS, with a Funding coordinator for the assistant (OJS, OMP): no
"Declined" entry for either, the `main` search finds the submission, and
3.5 has no search box. Introduced by `pkp/pkp-lib#9469` (`aafa2d56e5`,
`0a492918f1`). Kept check
`shared/playwright/checks/sync/pkp-lib-8887/declined-view.js`, fix
`fix.diff` in the same folder. Tracked in ci-triage "Open regressions".
Issue report: [pkp-e2e#1149](https://github.com/jardakotesovec/pkp-e2e/issues/1149) ([docs/issues/2026-10-28-pkp-lib-8887.md](../issues/2026-10-28-pkp-lib-8887.md)).

<a id="fn-a2"></a>
**a2 — A2 evidence.** The `submissionProgress` branch of the editorial
activity composable is identical to the author's ("Complete submission" →
wizard redirect), with no role condition beyond seeing the row; managers
see every incomplete submission journal-wide (fn-c). Live-probed
2026-08-26 (OJS + OMP): a Journal Manager pressing "Complete submission"
on another author's draft landed in that draft's submission wizard and
advanced past its first step on both apps; the final submit was not
driven — the through-to-submission leg rests on the shared code path.

<a id="fn-a3"></a>
**a3 — A3 evidence.** `dashboard.noAccessBeingAuthor` /
`dashboard.noAccessBeingReviewer` are single shared strings naming
"Journal Manager"; no OMP/OPS locale override exists (checked
`{omp,ops}/locale/en`, 2026-08-26). Rendering contexts are limited to
journal-wide accounts (fn-c), so the misnaming shows to Site
Administrators and to OMP/OPS managers. Live-probed 2026-08-26 (OJS +
OMP, author and reviewer variants): both sentences rendered verbatim —
"as a Journal Manager" on the press too — with no trailing period and no
buttons on the row. Live-probed 2026-11-18 (two runs, `admin` holding
Journal Manager and Author, or Journal Manager and Reviewer, in a scratch
journal, press or server): the Site Administrator's own row read "You
cannot access this submission as a Journal Manager since you are the
author. To view it, go to "My Submissions"" (OJS, OMP, OPS) and the
reviewer variant "You cannot access this submission as a Journal Manager
since you are the reviewer. To view it, go to "Review Assignments"" (OJS,
OMP), with no button on the row.

<a id="fn-a5"></a>
**a5 — A5 evidence.** Live-probed 2026-08-26 (OJS, manager, 31-row view;
reproduced twice in separate runs): the third click on a sorted header
fired the list request with no ordering parameter and the rows reverted,
while the address kept `sortColumn`/`sortDirection` unchanged; reloading
that address re-applied the sort. The list client is shared across the
apps (pin evidence in fn-a), so the behavior was not marked per-app.
Retired 2026-10-08: ui-library `7f5e51ca` ("Remove the sort from the
dashboard URL when the sort is switched off", pkp/pkp-lib#12736, merged
into ui-library `main` that day) drops both parameters when the sort is
switched off. Walked 2026-10-08 on OJS, OMP and OPS (ojs `49515c6e3e`,
omp `084a19cc65`, ops `3a40dc2773`, `lib/ui-library` checked out at that
commit and the bundle rebuilt; PKP's default test dataset, freshly
loaded; one run per walk per app; the kept script
`shared/playwright/checks/issues/dashboard-unsort-keeps-sort-in-address/walk.js`).
As `dbarnes` on "Active submissions": the first click on "ID" put
`sortColumn=id&sortDirection=descending` in the address, the second
`ascending`; after the third the query was `currentViewId=active` alone,
the list request carried no ordering and the rows stood in the default
order (OJS 20, 19, 16 …; OMP 18, 17, 16 …), and a reload changed none of
it. On OPS that view held one preprint, so the rows could not change
order; the address and the requests read the same. On My Submissions
(`ccorino`; on OMP `afinkel`) and on the reviewer's list (`jjanssen`,
OJS and OMP) the address held `currentViewId` alone after the third
click and after a reload. A click on "Days" put `lastActivity` in the
address and a click on "ID" after it `id`, and a reload kept that sort;
with the phrase "the" searched, two more clicks on "ID" gave ascending
and then `currentViewId=active&searchPhrase=the`, the sort alone gone.
On that day the three apps' own `lib/ui-library` pointers stood at
`ea5061b0`, one commit before the fix, so an app built from its own
`main` still showed the old behavior. Walked again 2026-10-09 on OJS,
OMP and OPS `main`, their own `lib/ui-library` pointers at `38814ea1`
(which includes the fix), PKP's default test dataset freshly loaded,
the same kept walk, as `dbarnes` on "Active submissions": after the
third click on "ID" and after a reload the address held
`currentViewId=active` alone and the rows stood in the default order
(OJS 20 first, OMP 18 first; OPS one preprint). The fix is in every
app's own build from that day.

<a id="fn-a7"></a>
**a7 — A7 evidence.** Live-probed 2026-08-26 (OJS + OMP, manager vs
assigned Funding Coordinator within the same minute, eight-reviewer
round): the manager's row carried 8 indicators, the assistant's 6 — none
for the declined or the cancelled reviewer. The browser's own traffic
shows why: the manager's list rides the journal-wide submissions op
(`_submissions`), whose item carries all 8 review assignments; the
assigned-user op (`_submissions/assigned`) returns the same item with the
declined and cancelled assignments omitted server-side. The assistant's
popovers offered exactly the editor's button sets, and "Edit Due Date"
opened the full "Edit Review" window live (open only; no assistant-side
save probed). Live-probed 2026-11-18 (OJS and OMP `main`, two runs, a
scratch journal and press, the same submissions read by the Journal
Manager, an assigned Section Editor and an assigned Funding Coordinator):
the Section Editor's row carried every indicator the manager's did
("Pending study" 3, a round whose single reviewer declined 1, a round
whose single reviewer was cancelled 1); the Funding Coordinator's carried
2, 0 and 0, the last two reading "All reviews are confirmed and a
decision is needed." alone (A20). Both got the editor's popover buttons.
The Section Editor's list comes from the same assigned-user request
(fn-c), so the omission follows the assistant's role (code not re-read).
Re-walked 2026-11-25 on PKP's default dataset, `main` and `stable-3_5_0`,
OJS and OMP, with a Funding coordinator: `dbarnes`'s row carried
"Review request cancelled by editor" and "Review Request declined on
…", the Funding coordinator's none. Cause: the role list of
`Schema::canSeeAllReviewAssignments()` (`pkp/pkp-lib#10076`); 3.4's grid
listed every assignment to assistants. Kept check
`shared/playwright/checks/sync/pkp-lib-10076/walk.js`, fix `fix.diff` in
the same folder. Tracked in ci-triage "Open regressions". Issue report: [pkp-e2e#1150](https://github.com/jardakotesovec/pkp-e2e/issues/1150) ([docs/issues/2026-11-25-pkp-lib-10076.md](../issues/2026-11-25-pkp-lib-10076.md)).

<a id="fn-a8"></a>
**a8 — A8 evidence.** Live-probed 2026-08-26 (OJS seeded, an editor's
Profile > Notifications, read-only): the "Editors" group lists "Weekly
email of outstanding tasks" with the "Enable these types of
notifications." / "Do not send me an email for these types of
notifications." checkboxes — the opt-out surface behind fn-n's blocked
list. The schedule is `monthlyOn(1)` (fn-n). The {OJS OMP} scope follows
the email's own; the label was observed on OJS. Live-probed 2026-11-18
(OJS, OMP and OPS `main`, two runs, a scratch context's manager and
Section Editor, Series Editor or Moderator): Profile › Notifications
listed "Weekly email of outstanding tasks" on all three apps, the
preprint server included, whose scheduler never registers the task
(fn-n).

<a id="fn-a9"></a>
**a9 — A9 evidence.** The page gate admits `ROLE_ID_SITE_ADMIN` (fn-a),
and "More Actions" (`bulkDeleteIsAvailableForUser`, fn-m) and the
"Assigned To Editor" field (`isManagerOrAdmin()`, fn-i) follow the
site-wide administrator role, while the views and lists follow the
journal's own roles (fn-c). Live-probed 2026-09-28 (all three apps, two
runs each, the Site Administrator given a second journal role through the
scenario tooling, their Journal Manager role then ended on their edit
page): with Reader left, both in that session and after a fresh sign-in,
`{journal}/dashboard/editorial` answered 200 and was rewritten to
`?currentViewId=search`, `_submissions/viewsCount` and
`_submissions/assigned` answered 401, one "Error" dialog read "The current
role does not have access to this operation." with "OK", and behind it
stood "Search Results (0)", one "No Items" row, "Showing 0 to 0 of 0",
"Filters" (fields "Assigned To Editor", "Assigned to Moderator" on OPS,
and "Days since last activity") and "More Actions" (a grayed "Delete
Incomplete Submissions"); the sidebar's "Editor Dashboard" group had no
entries and its "Search submissions" box was hidden. `?currentViewId=active`
gave the same, and `?workflowSubmissionId={id}` answered `submissions/{id}`
401 under the same dialog with no panel, for an assigned and an unassigned
submission. With Section Editor (Series Editor, Moderator) left, every
request answered 200, the lists were assigned-only (fn-c), and "More
Actions" and the "Assigned To Editor" field stayed. Whether the bulk
delete then reaches incomplete submissions the account cannot list was
not driven. Control: the same journals before the role was ended,
"Active submissions (2)", every request 200. No response of 500 or more
and no page error in any run.
Live-probed 2026-11-18 (two runs each; Author leg OJS, OMP and OPS,
Reviewer leg OJS and OMP; `admin` given Author or Reviewer in a scratch
context, Journal Manager then ended on their edit page, signed in afresh,
then `{journal}/dashboard/editorial` typed): with Author left,
`_submissions/assigned` answered 200 and the page read "Search Results
(0)", one "No Items" row and no dialog, with "More Actions" and "Filters"
present, the "Editor Dashboard" group empty and "My Submissions as
Author" beside it (sign-in had landed on My Submissions). With Reviewer
left, `_submissions/assigned` answered 401 and the "Error" dialog read
"The current role does not have access to this operation." with "OK"
over "Search Results (0)", beside "My Assignments as Reviewer" (sign-in
had landed on the reviewer's list); the console logged the failed 401
load and no script error.

<a id="fn-a10"></a>
**a10 — A10 evidence.** The shared `Pagination.vue` gives "Previous" and
each page number an `aria-label` from `common.pagination.goToPage` ("Go to
{$page}") and gives "Next" none. Live-probed 2026-09-28 (all three apps,
two runs, a 31-row "Active submissions"): the nav "View additional pages"
held buttons named "Go to Previous", "Go to Page 1", "Go to Page 2"
(`aria-current` on the page showing) and "Next"; a button named "Go to
Next" matched nothing. The same component pages the backend's other
tables.
Issue report: [pkp-e2e#901](https://github.com/jardakotesovec/pkp-e2e/issues/901) ([docs/issues/U23-A10-pager-next-lacks-spoken-label.md](../issues/U23-A10-pager-next-lacks-spoken-label.md)).

<a id="fn-a15"></a>
**a15 — A15 evidence.** The shared table's `TableColumn.vue` binds
`aria-sort` to `tableContext.sortDirection`, but `Table.vue` provides
only `sortDescriptor`, so the attribute is never set (code read
2026-10-04). Live-probed 2026-10-04 (OJS, OMP and OPS `main`, PKP's
default test dataset, as `dbarnes` on "Assigned to me" and "Active
submissions"; the kept script
`shared/playwright/checks/issues/dashboard-unsort-keeps-sort-in-address/walk.js`,
which records each header's `aria-sort`): every one of the six headers
had no `aria-sort` on arrival, after the first, second and third click
on "ID" and after a reload, with the fix for A5 in and out. "Days" was
not clicked; it carries the same binding. My Submissions and the
reviewer's list use the same table (code; their headers were not read).
The sort icon's look in each state was not recorded. Read again
2026-10-08 with the merged fix for A5 built in (the walk of fn-a5, all
three apps): no header carried `aria-sort` at any step, this time also
after a click on "Days", and on the headers of My Submissions and (OJS
and OMP) of the reviewer's list.
Issue report: [pkp-e2e#1051](https://github.com/jardakotesovec/pkp-e2e/issues/1051) ([docs/issues/U23-A15-dashboard-sorted-header-not-announced.md](../issues/U23-A15-dashboard-sorted-header-not-announced.md)).

<a id="fn-a16"></a>
**a16 — A16 evidence.** The dashboard asks `api/v1/_submissions` for
`count=30` at an `offset`, with no ordering unless a header is sorted,
so `PKP\submission\Collector::getQueryBuilder()` orders by
`s.date_submitted` DESC and nothing after it; each page is its own
query, and the database may return tied rows in a different order each
time. A Native XML import stores the submission date as a day at
midnight (`NativeXmlSubmissionFilter`), so submissions imported with
dates on one day tie. Live-probed 2026-10-04 (OJS and OMP, `main` and
`stable-3_5_0`, PostgreSQL, PKP's default test dataset loaded fresh,
with the journal's Native XML export imported again until the export
list ran to four pages: 320 submissions on OJS, 306 on OMP; the kept
script
`shared/playwright/checks/issues/export-list-repeats-submissions-across-pages/walk.js`):
"Active submissions" read "Showing 1 to 30 of 272"; "Next" to the last
of 10 pages gave 272 rows, 234 different submission IDs on OJS and 235
on OMP, submission 21 on five pages on both; 3.5 gave the same numbers.
No request failed and the page logged no script error. With the
submission ID added as the Collector's last sort key, the pages showed
272 of 272. OPS: the imported copies of its preprints sit in no
dashboard view, so no view ran past one page; its lists make the same
request (code). My Submissions makes the same request (code; no dataset
author has more than 30 submissions). MySQL was not checked.
Issue report: [pkp-e2e#919](https://github.com/jardakotesovec/pkp-e2e/issues/919) ([docs/issues/U63-A24-export-list-repeats-submissions-across-pages.md](../issues/U63-A24-export-list-repeats-submissions-across-pages.md)), tracked in *[Import & export](U63-import-export.md#a24)* A24.

<a id="fn-a17"></a>
**a17 — A17 evidence.** `PKP\submission\Collector::getQueryBuilder()`'s
keyword search reads the bare global `ASSOC_TYPE_PUBLICATION`, an alias
strict mode does not register, so the list request answers 500 with
`Undefined constant "PKP\submission\ASSOC_TYPE_PUBLICATION"` in the
server log. The bare constant came with pkp-lib 0789f18150
(2026-06-12); `stable-3_5_0` and `stable-3_4_0` do not have it (code).
The configuration template ships `strict = Off`; on `main`, a
configuration file with no `strict` line also runs in strict mode.
Live-probed 2026-10-03 (OJS, OMP and OPS `main`, PKP's default test
dataset with `strict = On` set under `[general]` in
`config.inc.php`, as `dbarnes`, the phrase "cashmere" on OJS and OPS
and "Canada" on OMP; the kept script
`shared/playwright/checks/issues/library-delete-strict-mode-error/walk.js`
with `nb`): "Search Results (0)" and "No Items", no message; with
`Application::ASSOC_TYPE_PUBLICATION` in that line, the same search
listed its matches. The in-page search box was not tried.
Walked again 2026-11-18 (drift sweep; the same script with `nb` on a
dataset fleet reset before each of two runs, OJS, OMP and OPS `main`):
the list request answered 500 with the same message, and the page read
"Search Results (0)" and "No Items" on all three apps in both runs.
Issue report: [pkp-e2e#698](https://github.com/jardakotesovec/pkp-e2e/issues/698) ([docs/issues/U39-A5-library-delete-strict-mode-error.md](../issues/U39-A5-library-delete-strict-mode-error.md)), tracked in *[Submission & Publisher Libraries](U39-submission-and-publisher-libraries.md#a5)* A5.

<a id="fn-a18"></a>
**a18 — A18 evidence.** `dashboardPageStore.js`'s `currentViewId`
computed falls back to the account's first view (`views[0]`, "Assigned
to me") when the address's `currentViewId` is missing or not among the
account's views, and writes that id into the address; the store's
view-change watcher then sees a view change and runs
`clearAllFilters()` and `resetSearchPhrase()`, as on a switch from the
sidebar (code, OJS `main`).
Live-probed 2026-10-05 (OJS, OMP and OPS `main`, two runs each, a
scratch Journal Manager and a scratch Section Editor, Series Editor or
Moderator assigned to two of six digit-free submissions): the manager's
`?searchPhrase={an assigned-to-nobody submission's ID}`, an unknown
`currentViewId`, `?searchPhrase=20`, and
`?searchPhrase=Filler&daysInactive=1` each opened
`?currentViewId=assigned-to-me` reading "Assigned to me (0)", "No
Items", no chip and an empty box; the Section Editor's
`?searchPhrase={an unassigned submission's ID}` and
`?currentViewId=needs-editor&searchPhrase={the same}` opened "Assigned to
me (1)" listing their assigned submission, no chip. Controls the same
runs: with `currentViewId=active` the phrase and the Days filter were
kept ("Active submissions (1)" with the chip), `currentViewId=assigned-to-me`
kept the phrase ("Assigned to me (0)" with the chip), and
`currentViewId=search` kept it under "Search Results". No dialog, notice,
script error or failed request. An earlier sighting on the default
dataset (2026-10-01, OJS and OPS, `?searchPhrase=20` listing other
submissions) fits this fallback; that walk was not repeated.

<a id="fn-a19"></a>
**a19 — A19 evidence.** `dashboardPageStore.js` announces only from its
`watch` on `[submissionsUrl, submissionsQuery, currentPage]`
(`immediate: false`): `announce(t('common.loading'))`, then `await
fetchSubmissions({clearData: true})` and `announce(t('common.loaded'))`.
`fetchSubmissions()` calls `useFetchPaginated`'s `fetch` without
returning its promise, so the `await` does not wait for the request, and
the store's first `fetchSubmissions(false)` at setup sits outside the
watch and announces nothing. An address with no `currentViewId` gets the
landing view's id written after mount, which fires the watch; one that
already names its view does not (code, OJS `main`; the store is
ui-library's, shared by the three apps). Seen 2026-11-12 during the
revision's test runs, two probe runs per app, the polite `#announcer`
region sampled from page load: OPS (scratch Preprint Server Manager)
held "Loaded" after signing in at `…/dashboard/editorial`, stayed empty
for 3 s at `?currentViewId=active` with the list on screen, and after a
search (Enter) and a click on "ID" went to "Loading" and "Loaded" in the
same millisecond, before the list's request answered; OMP (scratch Press
Manager) held "Loaded" after signing in, at the bare
`…/dashboard/editorial` and after "Published" was chosen in the sidebar,
and stayed empty in every read (12 to 15 reads over about 2 s) at
`?currentViewId=active`. OJS was not driven. Scenario 1's leg reads the
region after the sign-in landing, which announces, and stays green.
Issue report: [pkp-e2e#1102](https://github.com/jardakotesovec/pkp-e2e/issues/1102) ([docs/issues/U23-A19-dashboard-loaded-announced-before-list.md](../issues/U23-A19-dashboard-loaded-announced-before-list.md)).

<a id="fn-a20"></a>
**a20 — A20 evidence.** lib/pkp `ReviewRound::determineStatus()` skips
cancelled and declined assignments in its scan of the round's
assignments, so a round holding only such assignments is not empty and
falls through to `REVIEW_ROUND_STATUS_REVIEWS_COMPLETED`, which the
activity cell renders as the all-confirmed sentence (fn-j); neither app
overrides the method (code, OJS and OMP `main`). The review stage's own
status box takes the same status (*Review stage & rounds* f-a4, the
declined case). Seen 2026-11-12 in scenario 9's OMP run (scratch Press
Manager, one run): after "Cancel Reviewer" on the round's single
accepted reviewer, the row's Editorial Activity cell read "All reviews
are confirmed and a decision is needed." above the "Review request
cancelled by editor" indicator. Probed again 2026-11-13 on OJS and OMP
`main` (scratch journal and press, two runs each, claim check K13a of
*Review stage & rounds*): after "Cancel Reviewer" on the round's single
accepted reviewer, the row read "All reviews are confirmed and a
decision is needed." above "Review request cancelled by editor" on both.
Live-probed 2026-11-18 (OJS and OMP `main`, scratch journal and press,
two runs): a round whose single reviewer declined read the sentence above
"Review Request declined on {date}" for the Journal Manager and the
assigned Section Editor; the assigned Funding Coordinator read the
sentence alone, with no indicator (A7), on that round and on the
cancelled one. The suites do not assert the sentence either way.

<a id="fn-a21"></a>
**a21 — A21 evidence.** The rule rests on pkp/ui-library#1012, driven at
its heads on 2026-10-08 before the merge (fn-k): a response due tomorrow
read 1 from browsers set to UTC+14 and UTC-11, and on a site a day
ahead of the machine. Live-probed 2026-11-18 (OJS and OMP `main`, two
runs, a scratch journal and press, browser and site on UTC): a response
due date set to tomorrow through "Edit Due Date" at about 05:05 UTC read
1 on the ring. The late hour of the site's day and a browser in another
time zone were not driven on `main`. Settled by the same read from a
browser set to UTC+14 and to UTC-11, late in the site's day.

<a id="fn-omp1"></a>
**omp1 — OMP1 evidence.** OMP's
`APP\components\forms\dashboard\SubmissionFilters` rebuilds the form
without `addSectionFields()` — dashboard-wide, every page. Live-probed
2026-08-26 (author's-list build): a two-series press offered only
Categories and "Days since last activity"; two-section journal and
preprint-server controls both listed the Section field the same day.
Re-probed the same day on the editorial dashboard: the seeded two-series
press's manager panel offered Assigned To Editor, Categories and "Days
since last activity" — no series or section field.


## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Editorial dashboard | `{journal}/dashboard/editorial` (sidebar "Editor Dashboard") | ROUTE-008 (base); ROUTE-035 (OJS), ROUTE-057 (OMP), ROUTE-074 (OPS) |
| Dashboard page component | in-page (Vue page + Smarty host) | VUE-003, AFFW-067, AFFW-061 |
| Heading, control bars | in-page | AFFW-001..007 |
| In-page search | in-page | AFFW-008; chips AFFW-009..013 |
| Views sidebar + badges | backend sidebar | AFFW-062, AFFW-064, AFFW-066; heading/menu state AFFW-059 |
| Global search box | backend sidebar | AFFW-063; search view enter/leave AFFW-060 |
| Filters panel | side modal | VUE-075, AFFW-051..054 |
| Table, sorting, paging | in-page | AFFW-022, AFFW-024..025, AFFW-058 |
| Editorial columns & cells | in-page | AFFW-028, AFFW-030..034 |
| Activity cell & actions | in-page | AFFW-035..039, AFFW-041, AFFW-047, AFFW-056 |
| Reviewer indicators & popover | in-page | AFFW-042..046 |
| Bulk cleanup | "More Actions" above the list | AFFW-014..021, AFFW-023, AFFW-026 |
| Workflow panel opener | row "View" | AFFW-055 |
| Legacy submissions address | `{journal}/submissions` → forwards home | ROUTE-007 |
| Backend submission lists API | `api/v1/_submissions` (GET /, assigned, reviews, viewsCount; DELETE bulk) | API-006 |
| Outstanding-tasks reminder | email, monthly {OJS OMP} | MAIL-025, JOB-011, JOB-046 |

## Reference — code anchors

- `lib/pkp/pages/dashboard/PKPDashboardHandler.php` — op roster, role
  gates, `getViews()`; app subclasses
  (`{ojs,omp,ops}/pages/dashboard/DashboardHandler.php`) override
  `setupIndex()` / `getSubmissionFiltersForm()` only.
- `lib/pkp/pages/dashboard/DashboardHandler.php` — legacy `submissions`
  page forward.
- `lib/pkp/classes/submission/Repository.php` —
  `getDashboardViews()` / `mapDashboardViews()` / `getSearchView()` /
  `canCurrentUserDelete()`; app overrides in
  `{omp,ops}/classes/submission/Repository.php`.
- `lib/pkp/classes/submission/DashboardView.php` — view types.
- `lib/pkp/classes/template/PKPTemplateManager.php::setupBackendPage()` —
  sidebar menu groups + global-search item.
- `lib/pkp/api/v1/_submissions/PKPBackendSubmissionsController.php` — the
  lists' API (per-op role gates; bulk delete); app subclasses add
  OJS payment / OMP catalog endpoints only.
- `lib/ui-library/src/pages/dashboard/` — `DashboardPage.vue`,
  `dashboardPageStore.js`, `composables/useDashboardConfig.js`,
  `composables/useDashboardConfigEditorialActivity.js`,
  `composables/useDashboardConfigReviewActivity.js`,
  `composables/useDashboardBulkDelete.js`, `components/**`,
  `modals/DashboardModalFilters.vue`;
  `src/components/SideNav/SideNav.vue`.
- `lib/pkp/classes/components/forms/dashboard/PKPSubmissionFilters.php`
  (+ per-app `classes/components/forms/dashboard/SubmissionFilters.php`).
- `lib/pkp/classes/task/EditorialReminders.php`,
  `lib/pkp/jobs/email/EditorialReminder.php`,
  `lib/pkp/classes/mail/mailables/EditorialReminder.php`;
  `{ojs,omp}/classes/scheduler/Scheduler.php` (`monthlyOn(1)`).
