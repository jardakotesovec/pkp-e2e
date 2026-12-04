---
name: reviewer-assignment-and-management
status: verified
---

# Reviewer assignment & management {OJS OMP}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Once a submission is in a review round, someone has to find the reviewers,
invite them, keep them on schedule, and read what they send back. That work
happens in the "Reviewers" panel on the review stage. An editor searches the
journal's reviewer pool, or creates a brand-new reviewer account, or enrolls
an existing user. They set the deadlines, the review type and the files the
reviewer may see. Then they follow each invitation through its life: they
remind an overdue reviewer, record a response the reviewer gave by email,
read the finished review in its Review Details window, rate it, mark it
complete, or even modify what the reviewer wrote, or submit a review on the
reviewer's behalf. They thank the reviewer,
or unassign and later reinstate them. This spec covers that panel and every
window it opens. The round machinery around it (round numbers, the status
box, the decision buttons) is the neighboring feature
[→ round machinery](U26-review-stage-and-rounds.md#rounds). What the reviewer
themself sees and does is the *Reviewer's review* feature. How review
defaults and forms are configured is *Review setup & review forms*.

OPS does not install a review stage or any reviewer role. A preprint server's
workflow goes straight from submission to Production, no "Reviewers" panel
exists on any screen, and its role settings offer no reviewer group. The
absence of the stage itself is documented with
[→ the review stage](U26-review-stage-and-rounds.md#rounds). The same
deliberate absence covers the review emails: OPS ships no reviewer-flow
email templates at all. An earlier reading of one missing template as a
latent fault is retired [OPS1](#ops1). <sup>p</sup>

On a press, everything in this file runs twice. The Internal Review stage and
the External Review stage each carry their own Reviewers panel with the same
controls. The reviewer pool differs by stage: searching the Add Reviewer
window offers the press's Internal Reviewers on the internal stage and its
External Reviewers on the external stage [OMP1](#omp1). The window's opening,
unsearched list does not apply that split, and a reviewer of the other stage
picked from it is added to the round all the same ⚠ [OMP2](#omp2).
<sup>o</sup>

## Actors & permissions

The Reviewers panel renders on the editorial view of the review stage. Who
can open that stage at all is
[→ stage access](U24-workflow-screen-and-stage-access.md#stage-access).
Within the panel, "review managers" below means:
Journal Manager, Editor, and an assigned Section Editor or Guest Editor. A
Site Administrator takes part through whatever journal role grants them
stage access. Holding no role in the journal, they are refused at the
workflow screen itself ([A3](#a3), retired) <sup>a</sup>. A review manager
who is themself a reviewer of the submission is kept off every stage of it,
so they never see the panel, their own row included
([→ a reviewing manager's access](U24-workflow-screen-and-stage-access.md#a4)).
On the seeded installs the one assistant-level group the stage's assignment
dialog offers for this stage is Funding Coordinator. The Author reaches the same workflow screen for their
own submission, but while reviews are underway they get no Reviewers panel at
all: no table, no reviewer identities. Whether and when a reduced read-only
list of completed reviews appears is owned by
[→ reading reviews as the author](U26-review-stage-and-rounds.md#author-read-review).

| Action | Who may — and when |
|--------|--------------------|
| **See the Reviewers panel and its rows** | • Review managers and assistant-level participants: every round of the stage<br>• Author: no panel while reviews are underway. Any reduced list of completed reviews belongs to the neighboring feature (see the preamble) <sup>a</sup> |
| **See declined and cancelled rows** | • Review managers only. An assistant-level participant's table silently omits those rows ⚠ [A6](#a6) <sup>a</sup> |
| **Add a reviewer** (search & select, "Add Reviewer") | • Review managers: on any round, including past rounds, using the search, the filters, the list's further pages and the selection<br>• Assistant-level participants: on any round, including past rounds, but only by selecting from the list as the window opens. The search, the filters and the list's further pages answer "Error" / "The current role does not have access to this operation." / "OK" ⚠ [A51](#a51)<br>• The past-round oddity is recorded with the [→ round machinery](U26-review-stage-and-rounds.md#rounds) <sup>a</sup> |
| **"Create New Reviewer" / "Enroll Existing User"** | • Journal Manager, Editor, assigned Section Editor and Guest Editor: the two links inside the Add Reviewer window. A Site Administrator's access runs through such a journal role (see the preamble)<br>• Assistant-level participants: the two links never appear <sup>a</sup> |
| **Manage an assignment** (row actions: "Read Review", "Send Reminder", "Thank Reviewer", "Revert Decision", and the menu's "Review Details", "Edit", "Unassign Reviewer"/"Cancel Reviewer", "Email Reviewer", "History", "Resend Review Request", "Log Response", "Reinstate Reviewer") | • Review managers and assistant-level participants, depending on the assignment's state. Rule 3 says when each action appears and in which order the menu lists them; the operations are Rules 12–21; the Email Reviewer window is described under Fields<br>• Inside the Review Details window (Rules 14a–14d): the rating stars and "Mark as Complete" work for both groups. Saving in "Modify Review" is a review manager's. An assistant-level participant is offered the button, its dialog and the edit window all the same, but "Save Changes" answers "Error" / "The current role does not have access to this operation." / "OK" and nothing is saved ⚠ [A31](#a31) <sup>a</sup> |
| **"Editorial Notes"** | • Site Administrator, Journal Manager, Editor, Section Editor, Guest Editor: about a user holding a Reviewer role. They never meet their own row, because a reviewer of the submission is kept off its stages (see the preamble)<br>• Assistant-level participants: the entry is absent <sup>l</sup> |
| **"Login As" the reviewer** | • Whoever may impersonate that reviewer. The row entry appears only then. The rule is [→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate) <sup>l</sup> |
| **Author on the workflow screen** | • None of the above. An assigned Author gets none of these entries, even when they also hold an editorial role on the submission, because the panel itself is absent (see the preamble). The server-side refusals behind that, including the read operations for anonymous review types, are recorded in the footnote <sup>a</sup> |

## Fields & validation

**Add Reviewer window** (title "Add Reviewer"; opened by the panel's "Add
Reviewer" button). Its upper half is the reviewer search (Rules 5–8). Once a
reviewer is chosen, the name and email address are shown with a "Change" link
back to the search. The window's "Cancel" closes it at once, even with a
reviewer chosen and the "Review Due Date" changed: nothing asks and no
reviewer is added. The "Close" in its top bar does the same with only a
reviewer chosen. After a change to the "Review Due Date" (no other field
tried), "Close" first asks "The data on this form has changed. Do you wish
to continue without saving?". Answered "Cancel", the question leaves the
window open with the changed date. Answered "OK", it closes the window,
and the Reviewers panel, on the page and after a reload, shows no row for
that reviewer. <sup>d</sup>
The lower half holds the request form shared by all three add modes:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Reviewer selection | yes | The request form below, and its submit button, stay hidden until a reviewer is chosen. The window offers no way to submit without one <sup>d</sup> |
| "Choose a predefined message to use, or fill out the form below." | no | Email template chooser. It renders on every add, even with no alternate request templates to offer, as a one-option select ("Review Request") ⚠ [A19](#a19). When alternates do exist, all of them are listed ([A5](#a5), retired; the access check it questioned was reverted upstream) <sup>d</sup> |
| "Email to be sent to reviewer" | no | Rich-text request letter, prefilled from the chosen template. Placeholders for name, deadlines and the review link are filled at send time. Effectively required: submitting with the letter emptied fails with no on-screen feedback of any kind, yet still creates the assignment and sends the reviewer the request email with a subject and no text ⚠ [A18](#a18) <sup>d</sup> |
| "Do not send email to Reviewer." | no | Checkbox. Skips the request email; the assignment is still created <sup>d</sup> |
| "Response Due Date" / "Review Due Date" (under "Important Dates") | yes | Date pickers, prefilled per the journal's review setup (Rule 9). The permanent guidance "Review due date must be greater or equal to response due date." shows here and in the Edit window. Inverted dates are refused with a notice at the top right, "There was an error adding the reviewer as review due date must be equal or greater than responde due date." ⚠ [A45](#a45), gone by itself within seconds; the window stays open and nothing is added. The pickers, shared with the Edit and Resend windows, take calendar picks or a date typed in the YYYY-MM-DD format (e.g. 2026-08-02). Of the windows holding these dates ("Add Reviewer", a reviewer row's "Edit", and "Edit Due Date" in a dashboard indicator's popover), the first opened on a page lets a screen reader reach the calendar; in every later one opened on the same page without a reload, in any order, the calendar is hidden from screen readers, though the date box stays reachable ⚠ [A54](#a54). The Resend window's pickers were not read for this. A date typed in another format looks accepted, but the date the box held before is silently saved ("11/12/2030" shows as "11122030"). In the Edit window's "Review Due Date" an impossible date is saved as its text read one key earlier, whatever the box held: "2030-02-30" as 2030-02-03 ⚠ [A16](#a16). They also accept past dates without any warning ⚠ [A17](#a17) <sup>f</sup> |
| "Files To Be Reviewed" | no | Collapsed file list with one checkbox per file of the round, all ticked by default. The inline warning "No Files Selected" appears here only when the round has no files at all. Unticking every box triggers no warning in this window (Rule 11) <sup>d</sup> |
| "Review Type" | yes | Radio group "Anonymous Reviewer/Anonymous Author", "Anonymous Reviewer/Disclosed Author", "Open". Preselected per the journal's review setup <sup>d</sup> |
| "Public Visibility" | no | Checkbox "Publicly Show Reviewer Comments". Preselected per the journal's public-visibility default. Ticked, it adds a sentence to the "Mark this review as complete?" dialog (Rule 14a) and a confirmation before a completed review is modified (Rule 14b) <sup>d</sup> |
| "Review Form" | no | Select, shown only when the journal has active review forms. Default "None / Free Form Review". A section may designate a default form (Rule 10) <sup>d</sup> |

**Create New Reviewer mode** (link "Create New Reviewer" inside the Add
Reviewer window) adds account fields above the shared form:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Given name | yes | Required in the site's primary language <sup>e</sup> |
| Family name | no | A family name in a language requires a given name in that language <sup>e</sup> |
| Affiliation | no | Free text <sup>e</sup> |
| "Reviewing Interests" | no | Tag field over the site-wide interests vocabulary. Suggestions appear while typing <sup>e</sup> |
| Username | yes | Hint: "The username must contain only lowercase letters, numbers, and hyphens/underscores.". A duplicate is refused with the toast "The selected username is already in use by another user.". "Suggest" fills a lowercase proposal from the given name <sup>e</sup> |
| Email | yes | Must be a valid address. A duplicate is refused with the toast "The selected email address is already in use by another user." <sup>e</sup> |
| Reviewer role select | yes | Shown only when more than one reviewer group serves the stage. Otherwise the single group is used silently <sup>e</sup> |
| "Appear on the masthead" checkbox | — | Shown ticked and disabled only while the masthead is based on enrollments and "Enable listing of reviewers on the masthead" is ticked; absent otherwise, as on a new journal or press (pkp/pkp-lib#13370, 2026-10-23). Informational only <sup>e</sup> |

**Enroll Existing User mode** (link "Enroll Existing User"; the form is
headed "Enroll an Existing User as Reviewer"):

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Search By Name" (user autocomplete) | yes | Searches users already enrolled in the journal who hold no reviewer role of any kind. On a press, membership in either stage's reviewer group excludes the user on both stages. A name that matches no such user, a reviewer's name included, lists a single suggestion, "No Matches", which can be picked like a name. Picked, it fills the box with "No Matches", and "Add Reviewer" then fails ⚠ [A50](#a50). "Add Reviewer" with the box empty is refused on the spot: the generic "This field is required." shows under the box, above its "Search By Name" label. A name typed and left without picking a suggestion is cleared when the box loses focus, so it is refused the same way. Picking a user clears the message and the submit succeeds ([A14](#a14), retired) <sup>e</sup> |
| Reviewer role select | yes | Always shown. Even a single reviewer group renders as a one-option select, unlike Create New Reviewer, which then hides it <sup>e</sup> |
| "Appear on the masthead" checkbox | — | As in Create New Reviewer: shown ticked and disabled only while reviewers are listed on the masthead, absent otherwise <sup>e</sup> |

**Closing the enroll form.** With a name typed in "Search By Name" but not
picked, the window's top "Close" first asks "The data on this form has
changed. Do you wish to continue without saving?", where the reviewer
search just closes. "OK" closes it, nobody added (a picked user or "Cancel"
not tried). <sup>e</sup>

**Edit Review window** (row action "Edit"; title "Edit Review"): the two due
dates, "Review Type" radios, "Public Visibility" checkbox, the "Files To Be
Reviewed" file list, and the "Review Form" select. The select is offered only
while the review has not been submitted. Here, and only here, the "No Files
Selected" warning reacts to the checkboxes, appearing and disappearing as
boxes are ticked and unticked (Rule 11). Saving with the review due date
before the response due date is refused under the same date rule as at add
time, with the same notice [A45](#a45): the window stays open and the
dates are not changed. Its "Cancel" closes the window at once, even with a due
date changed: nothing asks, nothing is saved, and "Edit" opened again shows
the old date. Its top "Close" asks first after a change to the review due
date, the "Review Type" or the "Public Visibility" box (no other control
tried): "The data on this form has changed. Do you wish to continue
without saving?". Answered "Cancel", the question leaves the window open
with the change in place. Answered "OK", it closes the window and saves
nothing: the row is unchanged, and "Edit" opened again, on the same page or
after a reload, shows the old values. With nothing changed, "Close" closes
at once. <sup>g</sup>

**Send Review Reminder window** (row action "Send Reminder"; window title
"Review Reminder"): the reviewer's name and address (read-only); a template
chooser ("Choose a predefined message to use, or fill out the form below.")
preset to the reminder template and listing it with any alternates, where
picking one refills the message below; the editable message; and a read-only
"Review Schedule" block of three dates. While the reviewer has not responded
the dates are "Editor's Request", "Response Due Date" and "Review Due Date".
Once they have responded, "Response Due Date" gives way to "Review Acceptance
Date". The review due date shows in both variants. Submit button "Send
Reminder". <sup>h</sup>

**Thank Reviewer window** (row action "Thank Reviewer"): the reviewer's name
(read-only), a prefilled thank-you message, and the "Do not send email to
Reviewer." checkbox. Submit "Thank Reviewer". <sup>j</sup>

**Unassign/Cancel window** (row action "Unassign Reviewer" while the request
is unanswered, "Cancel Reviewer" once it is answered): the same template chooser as the reminder
window, here preset to the unassign or cancel notice template; the prefilled
notice message; and the "Do not send email to Reviewer." checkbox. The submit
button reads "Unassign Reviewer" or "Cancel Reviewer" to match (Rule 17).
**Reinstate Reviewer window**: the same shape, chooser included, with the
submit "Reinstate Reviewer" ([A20](#a20), retired: the shipped script bundle
briefly opened these windows, Send Reminder included, without their message
editor).
**Resend Review Request window** (on a declined row; no template chooser):
the message "Email to be sent to reviewer", the "Do not send email to
Reviewer." checkbox, and under "Important Dates" fresh "Response Due Date"
and "Review Due Date" pickers; the buttons are "Cancel" and "Resend Review
Request". Each picker is preset from its own configured interval, exactly
as at add time ([A9](#a9), retired) (Rule 19). The window shows no date
guidance sentence, but the same date rule applies: a review due date
before the response due date is refused with the notice of the Add
Reviewer window [A45](#a45) and a browser alert as well, and the window
stays open ⚠ [A46](#a46). <sup>k</sup>

**Closing the Thank Reviewer and Unassign Reviewer windows.** Their
"Close" (top right) closes the window at once after a change to the
message alone: nothing asks, and the window opened again shows the
prefilled message without the change ⚠ [A43](#a43). With "Do not send email
to Reviewer." ticked as well, "Close" in Thank Reviewer first asks "The
data on this form has changed. Do you wish to continue without saving?",
and "Cancel" keeps the window with the changed message.

**Email Reviewer window** (row action "Email Reviewer"): "To" (read-only,
showing the reviewer's name), Subject and Body. Both are marked required,
but only the subject is enforced ⚠ [A13](#a13). With both empty, the one
error shown is "This field is required." under Subject. Submit button
"Send Email". <sup>l</sup>

**Editorial Notes window** (row action "Editorial Notes"): one rich-text
field holding the notes kept about this reviewer, under the guidance "Record
notes about this reviewer that you would like to make visible to other
administrators, managers and all editors. Notes will be visible for future
review assignments." ⚠ [A4](#a4). **Log Response window** (row
action "Log Response"): one required radio, "Reviewer has accepted the
invitation to review" / "Reviewer has declined the invitation to review",
under the prompt "Record the response on behalf of the reviewer". Submit
"Log Response". <sup>k</sup> <sup>l</sup>

## Rules & state

1. **One table per round.** The "Reviewers" panel lists the selected round's
   review assignments. Each row is one reviewer of that round. There are five
   columns: "Reviewer" (full name), "Reviewer status", "Type" (review-type
   icons), "Actions" (the state's primary button or buttons, Rule 3) and
   "More Actions" (the ellipsis menu holding the remaining row actions). The
   same reviewer may sit on several rounds; each round shows only its own
   row. <sup>a</sup>
2. <a id="statuses"></a> **The status column.** Each row's status is
   recomputed from the assignment's real state every time the screen loads:

   | Status reads | When | Second line |
   |---|---|---|
   | "Request Sent" | Invitation out, no response, the response date today or later and the review date after today | none. The "Response due: {date}" line is missing here, though the date is set ⚠ [A7](#a7) |
   | "Request Accepted" | Reviewer accepted, the review date after today | "Review due: {date}" |
   | "Overdue" (red) | No response to a first request, and the response date has passed (a response date is in time all day) | "Response due: {date}" |
   | "Overdue" (red) | Accepted, and the review date is today or earlier: the row is already overdue on its review date ⚠ [→ Reviewer's review A18](U28-reviewers-review.md#a18) | "Review due: {date}" |
   | "Overdue" (red) | No response yet, the response date not passed, and the review date is today. This happens only when both dates fall on today, since the review date cannot come before the response date ⚠ [→ Reviewer's review A18](U28-reviewers-review.md#a18) | "Review due: {date}" |
   | "Request Declined" | Reviewer declined (hover: "The reviewer declined this review request.") | — |
   | "Request Resent" | Request re-sent after a decline, no response yet, even once its response date has passed ⚠ [A47](#a47) | "Response due: {date}", but the date shown is the review deadline ⚠ [A2](#a2) |
   | "Review Submitted" | Review in, no editor has opened it yet ([A10](#a10), retired: opening now marks it viewed); also after "Revert Decision" on a "Complete" row (Rule 16) | reviewer's recommendation {OJS} |
   | "Review Viewed" | An editor opened the review (Rule 14a); also after "Revert Decision" on a "Reviewer Thanked" row (Rule 16) | reviewer's recommendation {OJS} |
   | "Complete" | An editor marked the review complete (Rule 14a) | reviewer's recommendation {OJS} |
   | "Reviewer Thanked" | Thank-you sent or recorded; also a second "Mark as Complete" on a reverted, previously thanked review (Rule 16) | reviewer's recommendation {OJS} |
   | "Request Cancelled" | Assignment cancelled (hover: "The editor cancelled this review request.") | — |

   A "Competing Interests" badge is appended while the review carries a
   declared interest, the reviewer's or one an editor entered (Rule 14b),
   and stays once the policy that asked for it is emptied (Settings). An
   answer of "I do not have any competing interests" shows none.
   On a press, no recommendation line ever shows, because a press's review
   collects none [OMP1](#omp1). <sup>b</sup>
3. **What each status admits.** The row's offered actions follow the status.
   "Send Reminder" is the "Actions" button only in the "Overdue" states.
   "Read Review" is the button in "Review Submitted" and "Review Viewed".
   "Thank Reviewer" and "Revert Decision" are the buttons in "Complete", and
   "Revert Decision" alone in "Reviewer Thanked". The other states get no
   "Actions" button. The "More Actions" menu of a non-cancelled row offers,
   in order: "Review Details" (the same window the "Read Review" button
   opens, Rule 14a), "Edit", the unassign entry ("Unassign Reviewer" while
   the request is unanswered, "Cancel Reviewer" once it is answered, Rule
   17), "Email Reviewer", "History", then "Login As" and "Editorial Notes"
   per the Actors table, "Resend Review Request" only on "Request
   Declined", "Log Response" only while the request is unanswered, and
   "Send Review To ORCID" when the reviewer has an authenticated ORCID iD
   (Rule 23). A request the reviewer never answered counts as answered from
   the moment an editor submits a review for them in "Modify Review" (Rule
   14d): the row then offers "Cancel Reviewer" and no "Log Response". On a
   cancelled row, "Reinstate Reviewer" stands in place of the first three
   entries; the rest of the menu is unchanged. <sup>a</sup>
4. **The round's status line follows this table.** Adding reviewers,
   receiving reviews and confirming reviews move the round status box
   described in
   [→ the round status](U26-review-stage-and-rounds.md#round-status). This
   spec never restates those sentences.
5. <a id="search"></a> **Finding a reviewer.** The Add Reviewer window opens
   on "Locate a Reviewer": a searchable list of every user holding a
   reviewer role for the stage. On a press the opening, unsearched list does
   not honor the stage split, and a reviewer of the other stage selected
   from it is added ⚠ [OMP2](#omp2). Past 30 entries the list
   is paged behind a "View additional pages" bar. Each entry shows the name,
   affiliation and ORCID iD. The iD is a link showing the iD URL; an
   unauthenticated iD carries the suffix "(unauthenticated)" and an outline
   ORCID logo, an authenticated one the bare URL and the solid logo. The
   entry also shows the count of completed reviews ("0" for a reviewer never
   assigned), a "{N} active" badge only while the reviewer has at least one
   active review (a never-assigned reviewer's entry carries none), "Reviewer
   rating: {N}" stars, days since the last assignment, and reviewing
   interests. The days read "{N} days ago" from two days on, "Yesterday"
   for one day and also for a reviewer assigned today ⚠ [A36](#a36), and
   "Never assigned" for a reviewer never assigned. The entry expands to
   full statistics, always shown: active reviews, "Reviews completed",
   "Review requests declined", "Review requests cancelled", "Days since
   last review assigned", "Average days to complete review". For a
   reviewer never assigned, "Days since last review assigned" carries no
   figure. "Reviewing Interests",
   "Editorial Notes" (when the viewer may read them) and "Biography" appear
   only when there is data; an empty section is omitted, not shown blank.
   <sup>c</sup>
6. **Search aids.** There is a name search box and a "Filters" sidebar with
   five slider controls: "Rated at least" (stars), "Reviews completed",
   "Days since last review assigned" (range), "Active reviews currently
   assigned" (range), "Average days to complete review". Each slider sits
   disabled until its per-filter enable button is pressed; pressing the same
   button again clears the filter and disables the slider. While "Reviews
   completed" is enabled, a name search for a reviewer never assigned
   answers "No items found." ⚠ [A28](#a28). Who may use the search,
   the filters and the "View additional pages" bar of Rule 5 is Actors
   row 3; an assistant-level participant is refused all three
   [A51](#a51). Above the list,
   the submission's author names with affiliations are shown so the editor
   can spot conflicts: the first four in bold, the rest collapsed behind a
   "Show All {N} Authors" / "Show Less" toggle. A reviewer whose affiliation
   matches an author's (case-insensitively) is badged "Same institution as
   author". <sup>c</sup>
7. **Locks and notices in the list.**
   - A reviewer already on this round is dimmed with "This reviewer has
     already been assigned to this review round." and cannot be selected
     again.
   - A user who can see the author's identity is locked. That means anyone
     with any assignment on the submission, and every Journal Manager and
     Site Administrator. The lock reads "This reviewer is locked because they
     have been assigned a role which allows them to view the author's
     identity. Anonymous peer review can not be guaranteed. Would you like to
     unlock this reviewer anyway?" with an "Unlock" link. Unlocking frees the
     Select button for that entry. <sup>c</sup>
8. **Later rounds.** From Round 2 on, reviewers who completed a review in the
   previous round are hoisted to the top of the list and flagged "This
   reviewer completed a review in the last round.". Their button reads
   "Reassign" instead of "Select Reviewer". The request email for any
   assignment on a later round defaults to the subsequent-round request
   template, sent as "Request to review a revised submission" (Side
   effects). <sup>c</sup> <sup>d</sup>
9. <a id="due-dates"></a> **Deadlines.** Every request carries a response due
   date (the date to accept or decline by) and a review due date. The
   defaults come from the journal's review setup, as weeks from today for
   each. When unset, the install falls back to 3 weeks for the response and
   4 for the review; the numbers belong to *Review setup & review forms*.
   The review due date may not precede the response due date: "Add
   Reviewer", "Edit" and "Resend Review Request" refuse such a pair with a
   notice and accept equal dates (Fields). Nothing warns against a date
   already past ⚠ [A17](#a17).
   <sup>f</sup>
10. **Review type, visibility, form.** Each assignment carries its own review
    type (the three-way anonymity choice), a public-visibility flag, and
    optionally one of the journal's review forms. The defaults come from the
    review setup and, for the form, from the submission's section. The type
    gates the author's access to the finished review
    ([→ reading as the author](U26-review-stage-and-rounds.md#author-read-review)).
    What the reviewer wizard shows is the *Reviewer's review* feature. The
    form can be changed (Edit window) only until the review is submitted;
    afterwards the selector disappears. <sup>d</sup> <sup>g</sup>
11. **File access.** The reviewer sees exactly the round files ticked in the
    "Files To Be Reviewed" list, at add time and at any later "Edit".
    Editing replaces the whole selection with the current checkboxes. Which
    files populate that list is the round's Files for Review set
    ([→ Files for Review](U26-review-stage-and-rounds.md#review-files)). The
    "No Files Selected" warning appears in the Add window only when the
    round's list is empty. Only the Edit window shows and hides it reactively
    as boxes are ticked and unticked. Either way nothing blocks saving: an
    assignment can be created or saved with no files granted at all.
    <sup>d</sup> <sup>g</sup>
12. **Editing notifies the reviewer.** Saving the Edit window with a changed
    due date or review type puts a "Review assignment updated." task in the
    reviewer's own list and emails them ([A11](#a11), retired) ⚠ [A12](#a12)
    (Side effects). An edit that changes only files or visibility sends
    nothing. <sup>g</sup>
13. <a id="reminders"></a> **Reminders.** "Send Reminder" exists only while a
    row shows "Overdue". An editor cannot send the reminder form to an
    on-schedule reviewer; the free-form "Email Reviewer" window has no such
    gate. Sending stamps a dated "Reviewer Reminded" milestone into the
    row's History (Rule 21).
    The reviewer's subsequent response erases that line ⚠ [A15](#a15).
    Separately, the install sends automatic reminder emails around each
    deadline. Their day-offsets are configured in *Review setup & review
    forms*, and each automatic send also lands in History. <sup>h</sup>
14a. <a id="read-review"></a> **The Review Details window.** "Read Review",
    or the menu's "Review Details", opens a side window titled "Review
    Details: {submission title}". The same window also opens from the
    submissions dashboard list's
    [→ review activity indicators](U23-submissions-dashboard.md#review-indicators):
    their popover's "View details" button (review not yet submitted) or
    "View unread recommendation" button (review submitted) leads here, and
    both entry paths show the same window, {OJS} recommendation included
    ([A25](#a25), retired: the popover path once dropped it). The rest of
    this rule is the window of a submitted review; what it shows on a
    request with no review yet is Rule 14c. The window
    shows the reviewer's name. It shows a
    guidance paragraph that still tells the editor they "may upload the file
    below", though the window offers no upload control ⚠ [A22](#a22).
    The window then shows the "Download Review Form" menu (Rule 15), and a
    summary block with a dated line naming the most advanced step the
    assignment has reached (at the end of this rule) and {OJS}
    "Recommendation: {label}". Where the journal has a competing-interests
    policy (Settings), or the review carries an answer given while it had
    one, a "Competing Interests" group follows the summary block. Its
    "Declaration" reads "I do not have any competing interests", or "I may
    have competing interests" followed by "Competing Interests" and the
    statement. Where nothing was answered, "Declaration" reads "-": on a
    request not yet reviewed (Rule 14c), and on a review an editor
    submitted without recording an answer (Rule 14d). Without a
    policy and without an answer the group is absent. Next come the
    "Reviewer Comments": the review form answers, or "For author and editor" and,
    separately, the editor-only comments, headed "For editor" {OJS} /
    "For editor only" {OMP}. A "Drop-down box" question the reviewer left
    blank reads there as the question's first option ⚠ [A57](#a57). It
    shows the "Reviewer Files" the reviewer attached, read-only. {OJS} It also shows a
    display-only "Reviewer Recommendation" group, so the recommendation
    appears twice, under two labels ⚠ [A23](#a23). Last comes a "Reviewer
    rating" star row ("No rating" or 1–5, under "Rate the quality of the
    review provided. This rating is not shared with the reviewer."). The
    footer buttons are "Cancel", "Modify Review" (Rule 14b) and "Mark as
    Complete". Merely opening the window marks a submitted review viewed,
    as soon as the window has loaded the review ([A10](#a10), retired: the
    label now means what it says). The row behind it reads "Review Viewed"
    once the window closes, when the table reloads, and stays there. A
    window closed within a moment of opening, before the mark is saved,
    can leave the row at "Review Submitted" until the page is reloaded
    ⚠ [A32](#a32). Clicking a
    rating star saves immediately, with the toast "Reviewer rating saved",
    and the rating persists across close and reopen. A star pressed while
    the window is still marking the review viewed is saved, toast
    included, but the stars can then fall back to "No rating" until the
    window is opened again ⚠ [A21](#a21).
    On a submitted review "Mark as Complete" is enabled; the message that
    keeps it disabled belongs to a request with no review (Rule 14c).
    Pressing it asks "Mark this review as complete?" with the text "You can
    still modify this review after marking it as complete. You will have
    the opportunity to thank the reviewer in the next step.". When the
    assignment's "Publicly Show Reviewer Comments" box is ticked (Edit
    window), that text opens with "This review will be made publicly
    visible alongside the article.". {OMP} A press shows the same words,
    though the published book's page never shows the review
    ⚠ [→ Monograph landing page A26](U69-monograph-landing-page.md#a26).
    "Cancel" in the dialog changes
    nothing. Confirming shows "The review has been marked as complete.".
    The row turns "Complete" (with the recommendation
    under the status {OJS}) and offers "Thank Reviewer" and "Revert
    Decision"; a review thanked before a revert turns "Reviewer Thanked"
    instead (Rule 16). In the still-open window "Mark as Complete" goes
    disabled and "Modify Review" stays available.

    The dated line reads "{step}: {date and time}" and names the most
    advanced step the assignment has reached, ranked in this fixed order
    (a priority order, not the latest date):
    - "Reviewer Thanked", once the review is thanked (Rule 16) and while it
      is marked complete; "Revert Decision" hides it until the review is
      marked complete again.
    - "Review Completed", while the review is marked complete.
    - "Review Submitted".
    - "Request Accepted" or "Request Declined".
    - "Reviewer Reminded", once a reminder was sent (Rule 13).
    - "Request Sent".

    A reviewer who accepted and was then reminded (scenario 7's overdue
    review) reads "Request Accepted: …", because "Request Accepted" ranks
    above "Reviewer Reminded". After a second reminder a "Reviewer
    Reminded" line carries the latest reminder's date (Rule 21).
    A review thanked, taken back and marked complete again, either in this
    window or by a review decision whose "Notify Reviewers" step thanks the
    reviewer, still names the first thank and its date: "Revert Decision"
    takes back only the completion, and the thank, already sent, stands
    ([A33](#a33), retired).
    <sup>i</sup>
14b. **Modifying a review.** "Modify Review" first asks "Modify this
    review?" with the text "You are about to modify the review submitted by
    {reviewer name}. All modifications will be recorded in the activity
    log." and the buttons "Modify Review" and "Cancel". It then opens a
    second side window, "Modify Review", stacked over the first. That
    window names the submission, repeats "You are modifying a submitted
    review. All modifications will be recorded in the activity log." and
    {OJS} shows a "Submitted recommendation:" line. These are editable
    there:
    - The "For author and editor" comment, under the note "If this is an
      open peer review, this comment will also appear publicly alongside
      the article.". When the assignment carries a review form, the form
      stands in place of both comment blocks: its title, the line "The
      questions this journal asks reviewers to answer." (a press prints
      "this journal" too ⚠ [OMP6](#omp6)) and each question as an editable
      field, a required one marked "* Required". "Save Changes" with a
      required question empty is refused on screen, with "This field is
      required." under the question, and nothing is saved.
    - The "Reviewer Files": the "Upload" control lives here, not in the
      view window. It opens a three-step upload window ("1. Upload File",
      "2. Review Details", "3. Confirm"). Once that completes, the file is
      in "Reviewer Files" at once and stays whether or not the edit window
      is saved: after "Cancel", which then asks nothing, the view window
      lists it (Side effects).
    - {OJS} A required "Recommendation" select, preset to the submitted
      recommendation (below for one the journal has since switched off).
    - The competing-interests answer, where the journal has a
      competing-interests policy or the review already carries an answer:
      a "Competing Interests" group, "Declaration" with the radios "I do
      not have any competing interests" and "I may have competing
      interests (Specify below)"; the second opens a "Competing Interests"
      box for the statement. The reviewer's answer is preset. On a request
      with no answer neither radio is ticked, and a save that leaves both
      unticked records no answer. A saved change shows in the view window
      at once and adds or removes the row's badge (Rule 2).

    {OJS} The "Recommendation" select lists the journal's active
    recommendations as they stood when the workflow page loaded (the
    "Activate" tick on Settings › Workflow › Review › "Reviewer
    Recommendations",
    [→ reviewer recommendations](U29-review-setup-and-review-forms.md#recommendations)).
    One other than the review's own switched off after that stays listed;
    a save with it chosen is refused. The page notice reads "The form was
    not saved because 1 error(s) were encountered. Please correct these
    errors and try again.", "The submitted reviewer recommendation ID is
    not a valid for this Context." shows under "Recommendation", and the
    window's summary reads "Please correct one error. Go to Recommendation: …". The window
    stays open, nothing is saved, and "Save Changes" stays disabled until
    a field changes; a listed choice then saves and closes the window.
    <sup>i</sup>

    {OJS} When the review's own recommendation was switched off before the
    workflow page loaded, the window still reads "Submitted
    recommendation: {label}", but the select opens with nothing chosen and
    does not list it; a save with only the comment changed goes through
    and keeps it ⚠ [A59](#a59). <sup>[f-a59](#fn-a59)</sup> {OJS} The old
    "Read Review" request `…/reviewer-grid/review-read`, which no screen
    sends, fails on the server with a value that is not one of the
    journal's recommendations, or not a number ⚠ [A60](#a60); the
    footnote gives it, sent by hand. <sup>[f-a60](#fn-a60)</sup>

    The editor-only comment is editable nowhere. It stays display-only in
    both windows, in both apps. "Cancel" returns to the view window. With
    anything changed (a comment typed, the competing-interests answer
    changed or {OJS} another "Recommendation" chosen), a dialog titled
    "Warning" first asks "The data on this form has changed. Do you wish
    to continue without saving?" with "Yes" and "No". "Yes" drops the
    change, and the window opened again shows the comment as it was; "No"
    leaves the edit window open with the change kept. "Save Changes" saves
    and closes the edit window with no notice, and the view window refreshes showing "Last modified by {user
    full name}" under its title along with the edited values. There is no
    further confirmation, with one exception: a review already marked
    complete whose assignment has "Publicly Show Reviewer Comments" ticked
    (Edit window) gets the dialog "Save changes to this review?" / "This
    review is publicly visible. Saving your changes will update it
    immediately on the public article page. All modifications will be
    recorded in the activity log." with "Save Changes" and "Cancel".
    "Cancel" there saves nothing and leaves the edit window open; "Save
    Changes" saves and closes it. Before the review is marked complete, the
    same ticked box asks nothing. Each save that changes a value lands
    attributed in the submission's activity log, one row for each part
    it changed: the comment, {OJS} the recommendation, the
    competing-interests answer, the review form's answers; a save that
    changes nothing leaves no row (Side effects). On
    a request whose review is not submitted, the save submits the review
    for the reviewer (Rule 14d).
    <sup>i</sup>
14c. <a id="no-review-window"></a> **The window on a request with no
    review.** "Review Details" sits in the menu of every row that is not
    cancelled (Rule 3), so the window also opens on a request whose review
    is not submitted: unanswered, accepted, declined or re-sent. Opening it
    changes nothing on the row. The dated line (Rule 14a) reads:
    - "Request Sent: …" on an unanswered request. A "Request Resent" row
      reads it too, with the date of the first request, not the resend's
      ⚠ [A42](#a42).
    - "Reviewer Reminded: …" once an unanswered request was sent a
      reminder.
    - "Request Accepted: …" on an accepted request.
    - "Request Declined: …" on a declined request.

    "For author and editor" and the editor-only block each read "-",
    "Reviewer Files" reads "No Items", {OJS} the "Reviewer Recommendation"
    group reads "Recommendation -", and a review form's questions show
    unanswered. Where the "Competing Interests" group shows (Rule 14a), its
    "Declaration" reads "-". The "Download Review Form" menu, the rating row
    and the three footer buttons are all there, and a star saves with
    "Reviewer rating saved" although nothing was reviewed. "Modify Review"
    is enabled in each of these states (Rule 14d). "Mark as Complete" sits
    disabled beside "This review is incomplete and cannot be marked as
    complete yet." in each of them, with or without a review form, because
    nothing was submitted. The reviewer's request stays open: signed in,
    the reviewer still finds it with "Respond to request" (unanswered) or
    "Finish review" (accepted).

    Once the reviewer of an accepted request has pressed "Save for Later"
    on step 3 of their review, the window shows that unsent draft in place
    of the "-": the comment typed in "For author and editor", {OJS}
    "Recommendation {the one picked}", and the "Declaration" the reviewer
    gave on step 1. The dated line still reads "Request Accepted: …", and
    "Mark as Complete" stays disabled with the same message.
    <sup>i</sup>
14d. <a id="submit-for-reviewer"></a> **Submitting a review for the
    reviewer.** On a request whose review is not submitted, "Modify Review"
    is how an editor submits the review for the reviewer. The dialog
    and the window read as in Rule 14b, "the review submitted by
    {reviewer name}" and "a submitted review" included, and nothing on them
    says that the save submits anything ⚠ [A29](#a29); {OJS} the "Submitted
    recommendation:" line is absent and the "Recommendation" select opens
    empty. Where the reviewer saved a draft (Rule 14c), the edit window
    opens with the draft's comment, "Declaration" and {OJS} recommendation
    filled in. On an unanswered, accepted or "Request Resent" row, every
    "Save Changes" that goes through ({OJS}: one with a "Recommendation",
    which the save requires; {OMP}: one with or without anything entered)
    does this:
    - The row turns "Review Submitted" ({OJS}: with the recommendation
      picked) with "Read Review", and its menu becomes an answered
      request's (Rule 3).
    - The view window reads "Review Submitted: {the moment of the save}"
      under "Last modified by {user full name}", with what the editor
      entered, and "-" in a comment block left empty.
    - The request counts as accepted on the reviewer's behalf, and an
      acceptance the reviewer had already given keeps its date. The row's
      "History" (Rule 21) then lists "Request Accepted: {the moment of the
      save}" on a request that was not answered, and the reviewer's own
      acceptance date on an accepted one, above "Review Submitted". The
      reviewer is no longer asked to accept or decline: their list shows
      the review as submitted, and "View" opens it read-only on "4. Completion"
      ([→ after a submitted review](U28-reviewers-review.md#save-submit)).
    - No acceptance email goes out and no acceptance is logged (Side
      effects).

    {OJS} The save needs a "Recommendation". With none picked it is refused
    on screen, with "This field is required." under the select and the
    summary "Please correct one error. Go to Recommendation: This field is
    required."; nothing is saved, and "Save Changes" stays disabled until
    the select changes.

    On a press, a request without a review form (Rule 14b) requires
    nothing, and any save submits the review: pressed as the window opens,
    after a comment typed and deleted again, or with only the
    competing-interests answer recorded ⚠ [A52](#a52). The row turns
    "Review Submitted" with "Read Review", with the "Competing Interests"
    badge when the answer declares one, and the view window reads "-" in
    both comment blocks. <sup>[f-a40](#fn-a40)</sup>
    <sup>[f-omp5](#fn-omp5)</sup>

    On a request holding the reviewer's draft (Rule 14c), a save with
    nothing changed submits the draft as the reviewer's review, in both
    apps. Neither this save nor a press's save with nothing entered adds a
    row to the activity log ([A53](#a53), Side effects).

    A "Request Declined" row offers the button, the dialog and the window
    too, but the save is refused with "This review not editable because it
    was declined." ⚠ [A30](#a30); once the request is re-sent (Rule 19) it
    goes through. Changing an already submitted review (Rule 14b) moves
    none of this: it keeps the reviewer's own submission date.
    <sup>i</sup>
15. **Downloading a review.** The Review Details window's "Download Review
    Form" menu offers four exports: "Author-Only Sections Displayed" and
    "Editor Form Shows All Review Sections", each as PDF or XML. The
    author-only variants omit the editor-only comments and show the
    reviewer anonymized. On a review made with a review form, they also
    leave out every question not marked "Included in message to author"
    ([→ form items](U29-review-setup-and-review-forms.md#items)). A
    free-form review's four files download through the browser, and so
    do the XML files of a review made with a review form, except on a
    form with a choice question saved without options and on a fresh
    install (both below). <sup>i</sup>

    On a review the reviewer submitted through their own wizard on a
    form with a text or drop-down question, answered or left blank, both
    PDF entries fail: an "Error" window opens over Review Details with an
    "OK" button, and no file arrives ⚠ [A55](#a55). "OK" returns to
    Review Details, where the XML entries still download, even on a fresh
    install (read in the code). On a form whose every question has
    "Included in message to author" unticked, only "Editor Form Shows All
    Review Sections (PDF)" fails; the author-only PDF downloads, with no
    question in it. A review with no answer saved on its form downloads
    both PDFs laid out as a free-form review's, "None" under each comment
    block: one seeded as completed, and one the reviewer submitted with
    the form's only question, a "Radio buttons" one, left blank
    ⚠ [A56](#a56).
    <sup>[f-a55](#fn-a55)</sup> <sup>[f-a56](#fn-a56)</sup>

    A form can hold a "Drop-down box" or "Radio buttons" question saved
    with no "Response Options"
    ([→ form items](U29-review-setup-and-review-forms.md#items)). On a
    review made with such a form, both XML entries fail every time: an
    "Error" window opens over Review Details with a programming error
    message and "OK", and no file arrives ⚠ [A58](#a58). "OK" returns to
    Review Details. The PDFs fail as above when the question is a
    drop-down; when it is a radio question and the form's only one, they
    download as a free-form review's. <sup>[f-a58](#fn-a58)</sup>

    On an install where nobody has yet downloaded a review PDF or
    uploaded a library file, an email attachment, a plugin or import file, or an
    image (a logo or image on Settings › Website; a category, highlight,
    announcement or OJS issue cover image), both XML entries fail every
    time (a fresh install, or PKP's default test dataset as loaded): the
    browser leaves the workflow for a page reading
    `{"error":"You are not authorized to access the requested resource."}`
    and no file arrives ⚠ [A49](#a49). The first such download or upload,
    by anyone, makes both work for the whole install; a submission file
    does not, from the submission wizard, a workflow file list, a
    reviewer's files or a revision. Only the library and workflow-list
    uploads were driven, the rest read in the code. <sup>i</sup>
    <sup>[f-a49](#fn-a49)</sup>
16. **Thanking, and taking it back.** "Thank Reviewer" sends the
    acknowledgement, or only records it when the skip box is ticked. The row
    turns "Reviewer Thanked" and the on-screen notice reads "Thank you email
    sent to reviewer." or "Review marked as acknowledged. Email not sent.".
    "Revert Decision" asks "Unconsider this Review". Confirming returns a
    "Complete" row to "Review Submitted" and a "Reviewer Thanked" row to
    "Review Viewed", with no notice either way. The acknowledgement itself
    survives the revert: "Mark as Complete" on that "Review Viewed" row
    turns it "Reviewer Thanked" straight away, with "Revert Decision" alone
    and no second "Thank Reviewer": the revert takes back only the
    completion ([A27](#a27), retired). The review content is untouched; the
    activity log gains "{editor} has marked the round {n} review for
    submission {number} as unconsidered.". <sup>j</sup>
17. <a id="unassign"></a> **Unassign vs Cancel.** While the request is
    unanswered, the entry reads "Unassign Reviewer", and removing them
    deletes the row outright. The notice reads "Reviewer removed." and
    nothing of the invitation remains on the round. Once it is answered, by
    the reviewer's accept or decline or by an editor submitting the review
    for them (Rule 14d), the entry reads "Cancel Reviewer". Cancelling
    shows the notice "Reviewer cancelled.". The row then stays, as
    "Request Cancelled", and only review managers keep seeing it
    ⚠ [A6](#a6). Both windows offer the notice email, each with its own
    template chooser and a skip box (Fields). <sup>k</sup>
18. **Reinstate.** "Reinstate Reviewer" on a cancelled row restores the
    assignment to the state its dates imply (accepted, overdue, submitted…),
    with an optional notice email. The notice reads "Reviewer reinstated."
    <sup>k</sup>
19. **Resend after a decline.** "Resend Review Request" on a declined row
    asks the reviewer to reconsider, with fresh response and review due dates
    (Fields) and an optional email. The notice reads "Request to reconsider
    the review assignment was sent." The row becomes "Request Resent" until
    the reviewer responds again ⚠ [A2](#a2). Its menu again offers "Unassign
    Reviewer" and "Log Response", because the request counts as unanswered
    once more. <sup>k</sup>
20. **Logging a response.** When a reviewer answers by email instead of
    clicking, "Log Response" records the acceptance or decline on their
    behalf. The row moves to "Request Accepted" or "Request Declined"
    exactly as if the reviewer had clicked. The reviewer receives no email,
    and the assigned editors get the same response notification a real
    reviewer click sends, with its From header set to the reviewer's own
    address. The entry exists only while the invitation is unanswered.
    <sup>k</sup>
21. <a id="history"></a> **History.** "History" opens a side modal titled
    "History" listing the assignment's dated milestones, one line each,
    "{milestone}: {date and time}" with the milestone in bold, oldest
    first. The milestones are:
    - "Request Sent"
    - "Reviewer Reminded"
    - "Request Accepted" or "Request Declined"
    - "Review Submitted"
    - "Review Completed", the moment the review was marked complete
    - "Reviewer Thanked"

    A milestone the assignment has not reached is left out. The assignment
    keeps one reminder date, overwritten by each reminder, so a reviewer
    reminded twice shows one "Reviewer Reminded" line carrying the latest
    reminder's date. The reviewer's
    response erases the "Reviewer Reminded" line ⚠ [A15](#a15). After
    "Revert Decision" the list ends at "Review Submitted": the "Review
    Completed" and "Reviewer Thanked" lines are gone, although the
    thank-you email went out: History shows only the dates the
    assignment currently tracks as reached, by design until a full event
    log replaces it ([A35](#a35), retired). Marked complete again, the
    review lists the first "Reviewer Thanked" date again, followed by the
    new "Review Completed" one.
    <sup>l</sup>
22. **Editorial Notes.** "Editorial Notes" opens the notes editors keep
    about a reviewer. Its guidance text names the audience: "administrators,
    managers and all editors" (Fields). The notes belong to the person, not
    the assignment: the same text appears, and is overwritten, wherever that
    reviewer is opened, on any submission ⚠ [A4](#a4). The reviewer never
    sees them. They also surface read-only in the reviewer search (Rule 5)
    for those allowed. <sup>l</sup>
23. **ORCID deposit.** A row whose reviewer has an authenticated ORCID iD
    offers "Send Review To ORCID", with the confirm "Send this review to the
    reviewer's ORCID?". The action is intended for completed reviews but is
    offered in every state ⚠ [A1](#a1). Confirming a completed review's
    deposit sends the review to the reviewer's ORCID record. The ORCID
    plumbing is the *ORCID integration* feature. <sup>i</sup>

## Side effects

- **Adding a reviewer** → the row appears with the notice "{name} was
  assigned to review this submission and sent an email notification.", or
  "{name} was assigned to review this submission and was not sent an email
  notification." with the skip box. The reviewer
  gets a "Review pending." task in their own task list. Unless skipped, they
  also get the request email (subject "Invitation to review" {OJS} /
  "Manuscript Review Request" {OMP}, or "Request to review a revised
  submission" on later rounds), sent under the acting editor's name. When
  the journal has reviewer one-click access enabled, the email carries a
  sign-in-free review link. The landing is the *Reviewer's review* feature;
  the invitation record is
  [→ user invitations](U06-user-invitations.md#invitation-states). The
  assignment is logged in the submission's activity log. <sup>m</sup>
- **Creating a new reviewer** → a user account is created with a generated
  password. Unless the skip box is ticked, a welcome email ("Registration as
  Reviewer…") carries the username and that password. The account must
  change its password at first sign-in
  ([→ forced password change](U01-login-and-sessions.md)). The new account
  joins the chosen reviewer group and its masthead list. <sup>e</sup>
- **Enrolling an existing user** → the user gains the chosen reviewer role
  permanently. No separate email is sent beyond the request itself.
  <sup>e</sup>
- **Editing an assignment** (date or type changed) → the reviewer task
  "Review assignment updated." plus the change-notice email. The email
  reports the just-saved deadlines (it long reported the pre-edit ones;
  [A11](#a11), retired: fixed upstream). Its unsubscribe link opens a page
  that does not offer this email type ⚠ [A12](#a12). <sup>g</sup>
- **Manual reminder** → the reminder email (subject "A reminder to please
  complete your review"), a "Notification sent." notice to the editor, a
  "Reviewer Reminded" date in History (erased once the reviewer responds
  ⚠ [A15](#a15)), and an activity-log entry. <sup>h</sup>
- **Automatic reminders** → the overdue-response and overdue-review reminder
  emails go out from the journal's principal contact when the configured
  day-offsets are reached (the clocks are in *Review setup & review forms*).
  Each send stamps the History "Reviewer Reminded" date and the activity
  log. A reviewer response resets the reminder bookkeeping. That is the
  same reset that erases the History "Reviewer Reminded" milestone
  ⚠ [A15](#a15). <sup>h</sup>
- **Marking a review complete** (Rule 14a) → the submission's activity
  log gains "Editor {editor} has confirmed a review for the round {n}
  review for submission {number}.", and the review is deposited to the
  reviewer's authenticated ORCID record, if any (the consent flow belongs
  to *ORCID integration*). The reviewer's submit already cleared their "Review
  pending." task (*Reviewer's review*). <sup>i</sup>
- **Modifying a review** (Rule 14b) → each save leaves one attributed
  activity-log row for each part it changed, whatever changed within that
  part: "The following was modified in this review: Comments." for the
  comment, {OJS} "…Reviewer Recommendation." for the recommendation,
  "…Reviewer Competing Interests." for the competing-interests answer
  (the declaration and its statement together) and "…Review Form." for
  the review form's answers (one row however many questions changed).
  Each ends 'Select
  "View changes" to see a detailed summary of all modifications.'. The
  Comments row's "Settings" arrow holds that one action, "View changes",
  which opens a "View Review" window with "Updated Comments" over
  "Previous Comments": the new text, then the old. On a competing-interests
  row it shows "Updated Competing Interests" over "Previous Competing
  Interests", each "Competing Interests declared: YES" over "Competing
  Interests: {statement}", even for an answer of "I do not have any
  competing interests", whose statement is empty ⚠ [A39](#a39). What
  "View changes" shows for a changed review-form answer is open
  ⚠ [A48](#a48). A file added through the window's "Upload"
  is logged at once, saved or not, as 'Revision "{file}" was uploaded for
  file {N}.' under the editor's name. {OJS} Changing the recommendation on
  the reviewer's behalf runs through this window. <sup>i</sup>
- **Submitting a review for the reviewer** (Rule 14d) → the same rows
  under the editor's name, one for each part the save changed: {OJS} a
  recommendation picked alone leaves only "…Reviewer Recommendation.". A
  save that changes nothing leaves no row at all, although it submits the
  review: the only trace is the row's "History" ⚠ [A53](#a53). No
  "accepted" line is logged for the reviewer, no acceptance email goes to
  the assigned editors, and the reviewer is sent nothing.
  <sup>i</sup>
- **Thanking** → the acknowledgement email (unless skipped) and the
  "Reviewer Thanked" date in History. <sup>j</sup>
- **Unassigning/cancelling** → the notice email (unless skipped). Both
  notices arrive under the subject "Your review for "{title}" has been
  cancelled"; the unassign notice's own subject, "Your reviewer assignment
  for "{title}" has been removed", is never the one sent, though its body
  is the removal text ("…you have been removed from the reviewer assignment
  for "{title}"…") ⚠ [A26](#a26). On a press that body ends with the
  press's name, as a journal's ends with the journal's ([OMP3](#omp3),
  retired). The reviewer's "Review pending." task is removed. The action
  is logged. The reviewer also leaves the submission's
  discussions: their "Details" no longer list them, even when one
  participant remains. A reviewer still holding an accepted request on
  another round stays; which others count is open ⚠ [A38](#a38)
  ([→ leaving the submission leaves its items](U37-tasks-and-discussions.md#leaving)).
  A place the reviewer holds on a stage's Participants panel stays.
  <sup>k</sup>
- **Reinstating / resending** → the respective email (unless skipped; the
  reinstate notice asks "Can you still review something for {journal}?")
  and a line in the submission's activity log. The resend's line reads
  "Resent the request to review in round {n} to {reviewer} for submission
  {$submissionid}.", with that placeholder printed literally where the
  submission's number belongs ⚠ [A37](#a37). The resend email asks the
  reviewer to "accept or decline the request by {date}", and that date is
  the response date the request had before the resend, not the "Response
  Due Date" picked in the window ⚠ [A44](#a44). <sup>k</sup>
- **Logging a response** → the same emails and bookkeeping as the reviewer's
  own accept or decline (owned by the *Reviewer's review* feature).
  <sup>k</sup>
- **Adding a suggested reviewer** → when the added or enrolled reviewer
  matches one of the author's reviewer suggestions, the suggestion is marked
  approved and disappears from the suggestions panel (the panel is the
  *Reviewer suggestions* feature). <sup>m</sup>

## Settings that modify behavior

All of these live on other features' screens. They are listed here for their
effect on this panel. The configuration surfaces belong to *Review setup &
review forms* unless said otherwise. <sup>n</sup>

- **Default review type**: preselects the "Review Type" radios.
- **Weeks to respond / weeks to complete**: the due-date defaults (Rule 9).
- **Automatic reminder day-offsets**: arm the automatic reminder emails
  (Rule 13).
- **Reviewer one-click access**: adds the sign-in-free keyed link to request
  and reminder emails. With it on, the editor-facing preview shows the link
  as a placeholder rather than the live address, and each sent reminder
  mints a fresh keyed link of its own. <sup>h</sup>
- **Public visibility default**: preselects the "Public Visibility" box.
- **"Competing Interests"** (Settings › Workflow › Review, "Reviewer
  Guidance"; empty at install): with a policy text there, the reviewer is
  asked about competing interests, a declared one badges the row (Rule 2),
  the Review Details window shows the answer (Rule 14a) and "Modify
  Review" lets an editor change it (Rule 14b). Emptied, new reviewers are
  not asked and a review never answered shows none of it; an answer given
  while a policy was set keeps its badge and its group, and stays
  editable.
- **Review forms**: populate the "Review Form" selects. A section's default
  form preselects it (section configuration is *Sections* territory).
- **Reviewer suggestions enabled** (workflow settings): the Add Reviewer
  window can be opened from a suggestion, arriving with that person
  preselected or prefilled. The suggestions panel itself is the *Reviewer
  suggestions* feature. <sup>d</sup>

## Cross-feature interactions

- **Review stage & rounds**: the stage screen, round machinery, round
  status box, Files for Review, and the author's read-only reviewers list.
  This spec owns everything inside the Reviewers panel and its windows.
- **Reviewer's review**: the reviewer's own experience, meaning the request
  landing, accept/decline, the wizard, and one-click access. Log Response
  (Rule 20) drives that feature's accept/decline path from the editor's
  side, and a review an editor submits for the reviewer (Rule 14d) ends it
  on that feature's completion step.
- **Review setup & review forms**: every default named in Settings, the
  reminder clocks, and review-form authoring.
- **Reviewer suggestions**: the suggestions panel and its "add" entry into
  this feature's window.
- **User invitations**: the invitation record behind one-click review
  links.
- **Sign-in & sessions**: "Login As" on a reviewer row, and the forced
  password change a created reviewer account goes through.
- **Users management**: the reviewer role memberships this feature creates
  (Create/Enroll) are otherwise managed there.
- **Editorial decision recording**: decisions close rounds. Nothing in this
  panel records a decision.
- **ORCID integration**: the review deposit behind Rule 23.
- **Tasks & discussions**: the reviewer's "Review pending." task cleanup on
  unassignment. An unassigned or cancelled reviewer also leaves the
  submission's discussions (Side effects); the rule is
  [→ leaving the submission leaves its items](U37-tasks-and-discussions.md#leaving).

## Canonical scenarios

Scenarios 2, 3, 4, 5, 6, 7, 9, 10, 11, 16, 20 and 21 run on a scratch
journal with throwaway accounts: a Journal Manager who also holds the
Reviewer role and a reviewer pool past thirty (2), a fresh address (3), a
user to enroll (4), an editor whose notices no other test reads (5),
reviewers whose mailbox and task list are read (6, 7, 9, 11), an active
review form (9, 10), a recommendation switched off (16), a review setup
of the journal's own (20) and a competing-interests policy (21). Every
other scenario, scenario 16 on a press and scenario 20's control, runs on
the seeded journal with ready accounts and scratch submissions. Each email
is read in the mailbox of the
address it was sent to. The accounts, the passwords and the tooling recipe
are in the footnote. <sup>s</sup>

1. **Invite a reviewer**

   Given: Editor, on a round with review files, with two Reviewers of the
   journal not yet invited.

   - **"Add Reviewer"**: press it: the window opens on "Locate a Reviewer"
     with no request form and no submit button below the list. Search the
     first reviewer by name and press "Select Reviewer": the name and email
     address show with a "Change" link, and the request form appears below
     them with the prefilled request letter and the two due dates
     ("Response Due Date", "Review Due Date"), preset from the journal's
     review setup.
   - **"Change"**: press it: the search shows again. Select the same
     reviewer again.
   - **"Close" with a reviewer picked**: press "Close" in the window's top
     bar: the window closes at once, nothing asks, and no row is added.
     Press "Add Reviewer" again and select the first reviewer.
   - **"Close" after a date change**: set "Review Due Date" a week after
     its preset date, by the calendar or by typing it as YYYY-MM-DD in the
     date box (this step does not check the calendar's screen-reader
     exposure, which this second window on the page lacks ⚠ [A54](#a54)). Press the window's
     top "Close": it asks "The data on this form has changed. Do you wish
     to continue without saving?". Press "Cancel": the window stays open
     with the changed date. Press "Close" again, then "OK": the window
     closes and the Reviewers panel shows no row for the reviewer, also
     after a page reload. Press "Add Reviewer" again and select the first
     reviewer.
   - **The add**: press "Add Reviewer": the notice reads "{name} was
     assigned to review this submission and sent an email notification."
     and the row reads "Request Sent" (its "Response due:" line is missing
     ⚠ [A7](#a7)). The reviewer's mailbox holds the request email
     ("Invitation to review" {OJS} / "Manuscript Review Request" {OMP}),
     sent under the Editor's name, and the submission's activity log
     records the assignment. Verify that the email's body holds the
     letter's text: a request submitted with the letter emptied creates
     the row without any feedback and sends an email with a subject and no
     text ⚠ [A18](#a18).
   - **"Editorial Notes"**: open the row's "More Actions" menu: it lists,
     in order, only "Review Details", "Edit", "Unassign Reviewer", "Email
     Reviewer", "History", "Login As", "Editorial Notes" and "Log Response".
     Press "Editorial Notes": the window shows one text field under the guidance
     "Record notes about this reviewer that you would like to make visible
     to other administrators, managers and all editors. Notes will be
     visible for future review assignments." ⚠ [A4](#a4).
   - **"Do not send email to Reviewer."**: add the second reviewer the same
     way with that box ticked: the notice reads "{name} was assigned to
     review this submission and was not sent an email notification." and
     the row reads "Request Sent".
   - **Control**: the second reviewer's mailbox holds no request email.
     <sup>s</sup>

2. **The list warns before anonymity breaks**

   Given: Journal Manager holding no Reviewer role, on a round with one
   reviewer invited, on a journal with over thirty Reviewers, one also a
   Journal Manager, the rest never assigned.

   - **The opening list**: press "Add Reviewer": the submission's author is
     named in bold above the list, the "Filters" sidebar offers the five
     sliders "Rated at least", "Reviews completed", "Days since last review
     assigned", "Active reviews currently assigned" and "Average days to
     complete review", each slider disabled until the enable button beside
     it is pressed, and the list shows 30 entries above a "View additional
     pages" bar. Press the enable button beside "Reviews completed": that
     slider is enabled (a name search made while it stays enabled drops the
     never-assigned reviewers ⚠ [A28](#a28)). Press the same button again,
     now reading "Clear filter: Reviews completed": the slider is disabled
     again. Search one of the never-assigned reviewers by name: the entry
     shows the name, the completed count "0" and "Never assigned", with no
     "{N} active" badge.
   - **A locked entry**: in "Locate a Reviewer", search the manager-reviewer
     by name: the entry is locked with "This reviewer is locked because they
     have been assigned a role which allows them to view the author's
     identity. Anonymous peer review can not be guaranteed. Would you like
     to unlock this reviewer anyway?" and no Select button. Press "Unlock":
     the "Select Reviewer" button appears. Select them and press "Add
     Reviewer": their row reads "Request Sent".
   - **An already-assigned entry**: open "Add Reviewer" again and search
     the first reviewer: the entry is dimmed with "This reviewer has already
     been assigned to this review round." and cannot be selected.
   - **Control**: the signed-in manager owns no row: "More Actions" on the
     first reviewer's row offers "Editorial Notes". <sup>s</sup>

3. **Create a brand-new reviewer**

   Given: Journal Manager, in the Add Reviewer window of a round, with a
   fresh email address.

   - **"Create New Reviewer"**: choose it: the account fields appear above
     the request form, with no "Appear on the masthead" box (reviewers are
     not listed on a new journal).
     Type "Petra" as the given name and the fresh address in Email, then
     press "Suggest" beside Username: a lowercase username appears.
   - **Duplicates refused**: replace the username with the Journal Manager's
     own username and press "Add Reviewer": the toast "The selected username
     is already in use by another user." appears. Restore the suggested
     username, replace the email with the Journal Manager's own address and
     press "Add Reviewer": the toast "The selected email address is already
     in use by another user." appears.
   - **The add**: restore the fresh address and press "Add Reviewer": the
     row reads "Request Sent", and the journal's users list shows the new
     account with the Reviewer role.
   - **The new account's mailbox**: holds the welcome email ("Registration
     as Reviewer…") with the username and a password, and the request
     email.
   - **First sign-in**: sign in with that password: the "Change Password"
     form opens ([→ sign-in flows](U01-login-and-sessions.md)).
   - **Control**: the create form shows no reviewer role select, one
     reviewer group serving the stage. <sup>s</sup>

4. **Enroll an existing user**

   Given: Journal Manager, in the Add Reviewer window of a round, with an
   Author of the journal who holds no reviewer role.

   - **The enroll form's "Close"**: choose "Enroll Existing User", type the
     Author's name into "Search By Name" without picking a suggestion, and
     press the window's top "Close": it asks "The data on this form has
     changed. Do you wish to continue without saving?". Press "OK": the
     window closes and no row is added. Press the panel's "Add Reviewer"
     again.
   - **"Enroll Existing User"**: choose it: the form is headed "Enroll an
     Existing User as Reviewer" with "Search By Name", a one-option
     reviewer role select, and no "Appear on the masthead" box. Press "Add
     Reviewer" with the field empty: "This field is required." shows under
     the box.
   - **A name typed, not picked**: type the Author's name and click outside
     the box without picking a suggestion: the name is cleared. Press "Add
     Reviewer": "This field is required." shows under the box again.
   - **The pick**: type the Author's name and pick them: the message
     clears. Press "Add Reviewer": the row reads "Request Sent".
   - **The users list**: the journal's users list shows the user now also
     holds the Reviewer role.
   - **Control**: typing the name of an existing reviewer into the same
     autocomplete finds no one: the list offers only "No Matches"
     ([A50](#a50)). <sup>s</sup>

5. **Deadlines are validated**

   Given: Editor, in the Add Reviewer window of a round with no files, with
   a reviewer selected.

   - **"Files To Be Reviewed"**: the list is empty and shows the inline
     warning "No Files Selected".
   - **Inverted dates**: set "Review Due Date" before "Response Due Date",
     press "Add Reviewer" and look at once: a notice at the top right, gone
     by itself within seconds, reads "There was an error adding the
     reviewer as review due date must be equal or greater than responde
     due date." [A45](#a45); no assignment is created and the window stays
     open.
   - **Control**: set "Review Due Date" to the same day as "Response Due
     Date" and press "Add Reviewer": the row appears.

6. **Edit an assignment, reviewer is told**

   Given: Editor, on a round with two review files and a "Request Sent"
   row, whose Reviewer is ready to sign in.

   - **"Edit", the dates**: open the row's "Edit": the "Edit Review" window
     shows the guidance "Review due date must be greater or equal to
     response due date.". Set "Review Due Date" before "Response Due Date",
     save and look at once: the notice "There was an error adding the
     reviewer as review due date must be equal or greater than responde
     due date." refuses it at the top right [A45](#a45) and the window
     stays open. Set "Review Due Date" a week after the original date and
     save.
   - **The reviewer's side**: Reviewer: sign in: the header's Tasks panel
     holds "Review pending." and "Review assignment updated." for the
     submission, and the mailbox holds the change notice.
   - **"Close" with a change**: Editor: open "Edit" again, set "Review Due
     Date" two weeks after the original date and press the window's top
     "Close": it asks "The data on this form has changed. Do you wish to
     continue without saving?". Press "Cancel": the window stays open with
     the new date in place. Press "Close" again, then "OK": the window
     closes and the row is unchanged. Open "Edit" again: it shows the date
     saved before. Press "Close" with nothing changed: the window closes at
     once.
   - **"Files To Be Reviewed"**: open "Edit" again and untick every file:
     "No Files Selected" appears. Tick the first file back: the warning
     disappears. Save.
   - **The reviewer's files**: Reviewer: "Respond to request" opens step 1:
     "Review Files" lists the first file alone.
   - **Control**: the reviewer's mailbox holds no second change notice and
     the Tasks panel no second "Review assignment updated.": a files-only
     edit sends nothing. <sup>s</sup>

7. **Remind an overdue reviewer**

   Given: Editor, on a round with three reviewers: one whose response date
   has passed without an answer, one who accepted and whose review date
   has passed, and one still on schedule, its review date after today.

   - **The overdue row**: reads "Overdue" in red with "Response due:
     {date}", and its button reads "Send Reminder".
   - **"Review Reminder"**: press "Send Reminder": the window shows the
     reviewer's name and address, the template chooser preset to the
     reminder template, the message, and the "Review Schedule" dates
     "Editor's Request", "Response Due Date" and "Review Due Date". Press
     "Send Reminder": the notice "Notification sent." appears and the
     reviewer's mailbox holds "A reminder to please complete your review".
   - **"History"**: open the row's "History": the "History" modal lists
     "Request Sent: {date and time}" and "Reviewer Reminded: {date and
     time}". Check it before the reviewer responds, because their response
     erases the "Reviewer Reminded" line ⚠ [A15](#a15).
   - **The overdue review**: the accepted reviewer's row reads "Overdue" in
     red with "Review due: {date}", and its button reads "Send Reminder".
     Press it: this time the "Review Schedule" dates are "Editor's
     Request", "Review Acceptance Date" and "Review Due Date". Press "Send
     Reminder" in the window: the notice "Notification sent." appears and
     the accepted reviewer's mailbox holds "A reminder to please complete
     your review".
   - **"Email Reviewer"**: on the on-schedule row open "Email Reviewer":
     "To" shows the reviewer's name. Type "A question about your review" in
     Subject and "Will you meet the review date?" in Body, then press "Send
     Email": the reviewer's mailbox holds that email.
   - **Control**: the on-schedule row, reading "Request Sent", offers no
     "Send Reminder" button. <sup>s</sup>

8. **Log a response on the reviewer's behalf**

   Given: Editor, on a "Request Sent" row.

   - **"Log Response"**: open it, choose "Reviewer has accepted the
     invitation to review", and press "Log Response": the row reads
     "Request Accepted" with "Review due: {date}".
   - **Control**: the "Log Response" entry is gone from that row's menu
     afterwards.

9. **Read, rate, mark complete, thank**

   Given: Editor, on a round of a journal with an active review form, where
   one Reviewer has submitted a review with both comment blocks and a second
   Reviewer's request, with no review form, is unanswered; both Reviewers
   are ready to sign in.

   - **"Read Review"**: the row reads "Review Submitted". Press "Read
     Review": the "Review Details: {submission title}" window opens and
     shows "Review Submitted: {date and time}" and the reviewer's comments
     split into "For author and editor" / "For editor" ({OMP}: "For editor
     only").
   - **"Reviewer rating"**: once the window has settled ⚠ [A21](#a21),
     click a star under "Reviewer rating": the toast "Reviewer rating
     saved" appears.
   - **The row after the window closes**: press "Cancel": the row reads
     "Review Viewed" ⚠ [A32](#a32), also after a page reload. Press "Read
     Review" again: the star is still selected.
   - **"Edit" after submission**: open the row's "Edit": the window offers
     no "Review Form" select.
   - **The unanswered row**: the second reviewer's row ("Request Sent") has
     no button where the first row shows "Read Review"; its "Edit" still
     offers the "Review Form" select.
   - **Review Details on the unanswered request**: open the second
     reviewer's "More Actions" › "Review Details": the dated line reads
     "Request Sent: {date and time}", and "Mark as Complete" sits disabled
     beside "This review is incomplete and cannot be marked as complete
     yet.". Press "Cancel": the second reviewer's row still reads "Request
     Sent".
   - **"Mark as Complete"**: in "Read Review" press it and confirm "Mark
     this review as complete?": the toast "The review has been marked as
     complete." appears; in the still-open window "Mark as Complete" is
     disabled and "Modify Review" stays available; the row turns
     "Complete" and offers "Thank Reviewer" and "Revert Decision".
   - **Review Details on "Complete"**: press "Cancel" in the window, then
     open the row's "More Actions" › "Review Details": the dated line reads
     "Review Completed: {date and time}". Press "Cancel": the submission's
     activity log lists "…has confirmed a review…".
   - **The reviewer's side**: Reviewer: sign in: the Tasks panel holds no
     "Review pending." for the submission.
   - **"Thank Reviewer"**: Editor: press it, then "Thank Reviewer" in the
     window: the notice reads "Thank you email sent to reviewer.", the row
     reads "Reviewer Thanked", and the thank-you is in the reviewer's
     mailbox. The row's "History" lists "Request Sent", "Request
     Accepted", "Review Submitted", "Review Completed" and "Reviewer
     Thanked", each followed by its date and time.
   - **Review Details on "Reviewer Thanked"**: open the row's "More
     Actions" › "Review Details": the dated line reads "Reviewer Thanked:
     {date and time}". Note the date and time, then press "Cancel".
   - **"Revert Decision"**: press it and confirm "Unconsider this Review":
     the row returns to "Review Viewed" with no notice. "Read Review" shows
     the comments unchanged and the dated line "Review Submitted: {date
     and time}", and the activity log lists "…as unconsidered.". The row's
     "History" ends at "Review Submitted", with no "Review Completed" and
     no "Reviewer Thanked" line.
   - **Marked complete again**: press "Read Review", then "Mark as
     Complete" and confirm: the row reads "Reviewer Thanked" at once and
     offers "Revert Decision" alone, with no "Thank Reviewer". Press
     "Cancel", then open the row's "More Actions" › "Review Details": the
     dated line reads "Reviewer Thanked:" with the date and time noted
     before the revert. The row's "History" lists that "Reviewer Thanked"
     date again, followed by the new "Review Completed" one.
   - **The second reviewer's review**: Reviewer (the second): sign in: their
     request for the submission still offers "Respond to request". Accept
     the request and submit a review.
   - **"Revert Decision" on "Complete"**: Editor: that row reads "Review
     Submitted". Press its "Read Review", then "Mark as Complete" and
     confirm: the row reads "Complete". Press "Revert Decision" and confirm
     "Unconsider this Review": the row returns to "Review Submitted" with
     no notice, and "Read Review" shows the comments unchanged.
   - **"Close" in "Thank Reviewer"**: press that row's "Read Review", then
     "Mark as Complete" and confirm: the row reads "Complete" and offers
     "Thank Reviewer". Press "Thank Reviewer", type "Many thanks." at the
     end of the message, tick "Do not send email to Reviewer." and press
     "Close" at the top right: it asks "The data on this form has changed.
     Do you wish to continue without saving?". Press "Cancel": the window
     stays open with the changed message.
   - **Thank without email**: with "Do not send email to Reviewer." ticked,
     press "Thank Reviewer" in the window: the notice reads "Review marked
     as acknowledged. Email not sent." and the row reads "Reviewer
     Thanked".
   - **Control**: the second reviewer's mailbox holds no thank-you, while
     the first reviewer's holds one. <sup>s</sup>

10. **Download the review**

    Given: Editor, in the "Review Details" window of a submitted review
    made without a review form, with both comment blocks, on a round where
    a second Reviewer submitted a review on a review form of two text
    questions: "Strengths", ticked "Included in message to author" and
    answered "A clear argument.", and "Concerns", not ticked and answered
    "Check the sample size.".

    - **"Download Review Form"**: open it and fetch "Author-Only Sections
      Displayed (PDF)" and "Editor Form Shows All Review Sections (PDF)":
      both download.
    - **The author-only file**: omits the editor-only remarks and shows the
      reviewer anonymized.
    - **The review form's XML files**: press "Cancel", then the second
      Reviewer's "Read Review" in the Reviewers panel. Open "Download Review Form" and fetch
      "Author-Only Sections Displayed (XML)" and "Editor Form Shows All
      Review Sections (XML)": both download. The author-only file lists
      "Strengths" with "A clear argument." and leaves out "Concerns"; the
      full file lists both questions with their answers. The XML files are
      fetched after the first review's PDFs, because on a fresh install both
      XML entries fail until a review PDF is downloaded ⚠ [A49](#a49);
      this review's PDF entries are not pressed, because on a review made
      with a review form they fail ⚠ [A55](#a55).
    - **Control**: the first review's full PDF file carries both comment
      blocks and the reviewer's name.

11. **Unassign before, cancel after**

    Given: Editor, on a round with two reviewers: one invited and
    unanswered, and one who accepted and is also listed on the stage's
    Participants panel as a Funding Coordinator; the unanswered Reviewer is
    ready to sign in.

    - **"Unassign Reviewer"**: on the unanswered row the menu entry reads
      "Unassign Reviewer". Open it: the window shows the template chooser
      above the notice and the "Do not send email to Reviewer." box. Press
      "Unassign Reviewer": the notice reads "Reviewer removed." and the row
      is gone.
    - **The unassigned reviewer's side**: their mailbox holds the removal
      notice ("…you have been removed from the reviewer assignment for
      "{title}"…"), under the subject "Your review for "{title}" has been
      cancelled" ⚠ [A26](#a26) ({OMP}: its last words name the press).
      Reviewer: sign in: the Tasks panel holds no "Review pending." for
      the submission.
    - **"Cancel Reviewer"**: Editor: on the accepted row the same menu entry
      reads "Cancel Reviewer". The window opens with its template chooser
      above the notice. Press "Cancel Reviewer": the notice reads "Reviewer
      cancelled.", the row stays as "Request
      Cancelled" (hover: "The editor cancelled this review request."), its
      menu offers "Reinstate Reviewer" in place of "Review Details", "Edit"
      and the cancel entry, and the reviewer's mailbox holds "Your review
      for "{title}" has been cancelled".
    - **Participants**: the stage's Participants panel still lists the
      cancelled reviewer as a Funding Coordinator.
    - **"Reinstate Reviewer"**: press it, then "Reinstate Reviewer" in the
      window: the notice reads "Reviewer reinstated.", the row returns to
      its dated state ("Request
      Accepted" or "Overdue"), and the reviewer's mailbox holds the
      reinstate notice ("Can you still review something for {journal}?").
    - **Control**: the reinstated row's menu again offers "Review Details",
      "Edit" and "Cancel Reviewer", with no "Reinstate Reviewer" entry.
      <sup>s</sup>

12. **Decline, then ask again**

    Given: Editor, on a round whose Reviewer declined the request.

    - **The declined row**: reads "Request Declined" (hover: "The reviewer
      declined this review request."), and its menu offers "Resend Review
      Request" and no "Log Response".
    - **"Resend Review Request"**: open it: the message, the "Do not send
      email to Reviewer." box and fresh "Response Due Date" and "Review Due
      Date" pickers, each preset from its own configured interval as at add
      time. Note the preset "Review Due Date".
    - **Inverted dates**: set "Review Due Date" before "Response Due Date"
      and press "Resend Review Request": the notice "There was an error
      adding the reviewer as review due date must be equal or greater than
      responde due date." shows at the top right [A45](#a45), a browser
      alert as well ⚠ [A46](#a46), and the window stays open.
    - **The resend**: set "Review Due Date" back to its preset date and
      press "Resend Review Request": the notice reads "Request to reconsider
      the review assignment was sent.", the row reads "Request Resent" (its
      "Response due:" line prints the review deadline ⚠ [A2](#a2)), and the
      reviewer's mailbox holds the reconsider request.
    - **Control**: the resent row's menu again offers "Unassign Reviewer"
      and "Log Response". <sup>s</sup>

App-specific:

13. **Two review stages, two reviewer pools** {OMP}

    Given: Press Editor, on a monograph in Internal Review, with an Internal
    Reviewer, an External Reviewer and an Author of the press.

    - **Internal Review's "Add Reviewer"**: search the Internal Reviewer by
      name: found. Search the External Reviewer by name: "No items found.".
      Assert through the search, because the window's opening, unsearched
      list does not apply the split ⚠ [OMP2](#omp2).
    - **Internal Review's "Enroll Existing User"**: type the External
      Reviewer's name into "Search By Name": no one is found, the list
      offers only "No Matches". Type the Author's name instead: found.
    - **External Review's "Add Reviewer"**: record "Send to External
      Review", press "Add Reviewer" there and repeat: now the External
      Reviewer is found and the Internal one is not [OMP1](#omp1).
    - **External Review's "Enroll Existing User"**: type the Internal
      Reviewer's name: only "No Matches" is offered.
    - **Control**: in the same form, the Author's name is still found.
      <sup>o</sup> <sup>s</sup>

14. **The recommendation runs through the table** {OJS}

    Given: Editor, on a "Complete" row of a journal (the end of scenario
    9's "Mark as Complete"), with a second Reviewer's submitted review
    unread.

    - **The status cell**: shows the reviewer's recommendation under
      "Complete".
    - **"Review Details"**: the window displays it read-only, on its
      "Recommendation:" line and again in the "Reviewer Recommendation"
      group ⚠ [A23](#a23). The Editor changes it through "Modify Review"
      (scenario 16).
    - **The dashboard's "View unread recommendation"**: on the submissions
      dashboard list, click the second Reviewer's indicator in the
      submission's entry
      ([→ review activity indicators](U23-submissions-dashboard.md#review-indicators))
      and press "View unread recommendation" in its popover: the "Review
      Details: {submission title}" window opens, the same window the
      Reviewers panel opens, with the second Reviewer's recommendation on
      its "Recommendation:" line.
    - **Control** {OMP}: a press's submitted review shows no recommendation
      in the Reviewers panel's "Review Details" or, once "Complete", its
      status cell [OMP1](#omp1).

15. **No reviewer surfaces on a preprint server** {OPS}

    Given: Preprint Server Manager, on any preprint's workflow.

    - **The workflow screen**: no "Reviewers" panel exists on any of its
      screens.
    - **Users & Roles**: offers no reviewer group to assign.
    - **Email templates**: the server's email templates (Settings ›
      Workflow › Emails) hold no reviewer-flow template: no review request,
      no reminder, no cancel notice.
    - **Control**: the same workflow screen offers the Production stage's
      own controls, so the screen itself is working. <sup>p</sup>

16. **The editor modifies a submitted review**

    Given: Editor, in the "Review Details" window of a submitted review
    with both comment blocks ({OJS}: and a Journal Manager of the journal
    ready to sign in).

    - **"Modify Review"**: press it: the dialog "Modify this review?" reads
      "You are about to modify the review submitted by {reviewer name}. All
      modifications will be recorded in the activity log.". Confirm: the
      "Modify Review" window opens stacked over the first, naming the
      submission ({OJS}: with a "Submitted recommendation:" line).
    - **"Cancel"**: with nothing typed, press it: the "Modify Review"
      window closes and the view window shows again. Press "Modify Review"
      and confirm again.
    - **A recommendation switched off meanwhile** {OJS}: Journal Manager,
      in a second browser: on Settings › Workflow › Review › "Reviewer
      Recommendations", switch off a recommendation other than the
      review's own with its "Activate" tick
      ([→ reviewer recommendations](U29-review-setup-and-review-forms.md#recommendations)).
      Editor: in the still-open "Modify Review" window the
      "Recommendation" select still lists it. Choose it and press "Save
      Changes": the save is refused. The page notice reads "The form was
      not saved because 1 error(s) were encountered. Please correct these
      errors and try again.", "The submitted reviewer recommendation ID is
      not a valid for this Context." shows under "Recommendation", and the
      window's summary reads "Please correct one error. Go to
      Recommendation: …". The window stays open, nothing is saved, and
      "Save Changes" stays disabled until a field changes.
    - **"Save Changes"**: replace the "For author and editor" comment with
      "Revised by the editor." ({OJS}: also pick a different
      "Recommendation", not the one switched off) and press "Save
      Changes": the edit window closes, and the view window shows "Last modified by {name}" under its title
      with the edited text ({OJS}: and the new recommendation; a press has
      no recommendation field [OMP1](#omp1)).
    - **The activity log**: lists "The following was modified in this
      review: Comments." ({OJS}: and a second row, "…Reviewer
      Recommendation.") attributed to the Editor. Open the Comments row's
      "Settings" arrow: "View changes" is its one action.
    - **Control**: the "For editor" ({OMP}: "For editor only") comment
      offers no edit control in either window. <sup>s</sup>

17. **The Author sees no Reviewers panel**

    Given: Author, whose submission is in review with a reviewer's request
    underway.

    - **The review stage**: open the submission from My Submissions and
      its review stage: no "Reviewers" panel, no table, no "Add Reviewer"
      and no reviewer identity anywhere on the screen.
    - **Control**: Editor: the same submission's review stage lists the
      reviewer's row in the "Reviewers" panel. <sup>s</sup>

18. **An assistant-level participant's panel**

    Given: Funding Coordinator, assigned to the review stage of a
    submission whose round has one reviewer invited, with a second Reviewer
    of the journal not yet invited; the journal's four reviewers are too
    few to page the opening list (Rule 5).

    - **The panel**: the "Reviewers" panel lists the row with its five
      columns: "Reviewer", "Reviewer status", "Type", "Actions" and "More
      Actions".
    - **"Add Reviewer"**: press it: the window opens on "Locate a
      Reviewer" with no "Create New Reviewer" and no "Enroll Existing
      User" link.
    - **The row menu**: open the row's "More Actions" menu: it holds no
      "Editorial Notes" entry.
    - **The add from the opening list**: press "Add Reviewer" again and,
      without searching, press "Select Reviewer" on the second Reviewer's
      entry in the list as it opens, then press "Add Reviewer": the notice
      reads "{name} was assigned to review this submission and sent an
      email notification.". Reload the page: the second Reviewer's row
      reads "Request Sent", and their mailbox holds the request email
      ("Invitation to review" {OJS} / "Manuscript Review Request" {OMP}).
      The pick is made from the opening list because this role's search,
      filters and further pages are refused ⚠ [A51](#a51).
    - **Control**: Editor: on the same submission the Add Reviewer window
      offers both links and the row's menu offers "Editorial Notes".
      <sup>s</sup>

19. **A later round's request**

    Given: Editor, on Round 2 of a submission whose only Round 1 reviewer's
    review was marked complete, with a second Reviewer of the journal never
    assigned.

    - **Round 2's panel**: lists no reviewer, while "Review Round 1" still
      lists the completed reviewer's row alone.
    - **"Add Reviewer" on Round 2**: press it: the Round 1 reviewer sits at
      the top of the list, flagged "This reviewer completed a review in the
      last round.", with the button "Reassign".
    - **"Reassign"**: press it and, with the request letter prefilled, press
      "Add Reviewer": the row reads "Request Sent" on Round 2, and the
      reviewer's mailbox holds "Request to review a revised submission".
    - **Control**: the second reviewer's entry carries no flag and its
      button reads "Select Reviewer". <sup>s</sup>

20. **The journal's review setup presets the request**

    Given: Editor, on a round of a journal whose review setup allows one
    week to respond and two to complete, defaults the review type to
    "Open" and reviewer comments to publicly shown, with a Reviewer of the
    journal not yet invited.

    - **The request form**: press "Add Reviewer", search the reviewer by
      name and press "Select Reviewer": "Response Due Date" is preset to
      the date one week from today and "Review Due Date" to the date two
      weeks from today, "Open" is the selected "Review Type", and
      "Publicly Show Reviewer Comments" is ticked.
    - **The add**: press "Add Reviewer": the row reads "Request Sent". Open
      the row's "Edit": the "Edit Review" window shows "Open" selected and
      "Publicly Show Reviewer Comments" ticked.
    - **Control**: Editor, on the seeded journal: the Add Reviewer window,
      with a reviewer selected, presets both dates four weeks from today,
      selects "Anonymous Reviewer/Anonymous Author" and leaves "Publicly
      Show Reviewer Comments" unticked. <sup>s</sup>

21. **A journal that asks about competing interests**

    Given: Journal Manager, on a round of a journal whose "Competing
    Interests" policy is set, where one Reviewer submitted a review
    answering "I do not have any competing interests", a second and a third
    Reviewer's requests are unanswered, and a fourth Reviewer accepted the
    request answering "I do not have any competing interests" on step 1 of
    their review, then typed "The methods need a second look." in "For
    author and editor" on step 3 ({OJS}: and picked a "Recommendation") and
    pressed "Save for Later".

    - **The submitted review**: its row reads "Review Submitted" with no
      "Competing Interests" badge. Press "Read Review": a "Competing
      Interests" group follows the summary block, its "Declaration"
      reading "I do not have any competing interests".
    - **"Modify Review", a declared interest**: press "Modify Review" and
      confirm "Modify this review?": the "Modify Review" window's
      "Competing Interests" group offers "Declaration" with "I do not have
      any competing interests" ticked and "I may have competing interests
      (Specify below)". Choose the second: a "Competing Interests" box
      opens. Type "I co-authored a paper with the author." into it and
      press "Save Changes": the view window's "Declaration" reads "I may
      have competing interests", followed by "Competing Interests" and "I
      co-authored a paper with the author.".
    - **The row and the activity log**: press "Cancel": the row carries the
      "Competing Interests" badge. The submission's activity log lists
      "The following was modified in this review: Reviewer Competing
      Interests." attributed to the Journal Manager.
    - **A press's unanswered request** {OMP}: open the third Reviewer's
      "More Actions" › "Review Details", press "Modify Review", confirm,
      and press "Save Changes" with nothing entered: the "Modify Review"
      window closes. Press "Cancel": the row, "Request Sent" before, reads
      "Review Submitted" with "Read Review" and no "Competing Interests"
      badge.
    - **A journal's unanswered request, a recommendation alone** {OJS}:
      open the third Reviewer's "More Actions" › "Review Details", press
      "Modify Review" and confirm: the "Modify Review" window shows no
      "Submitted recommendation:" line and the "Recommendation" select is
      empty. Press "Save Changes": the save is refused, with "This field is
      required." under the select and the summary "Please correct one
      error. Go to Recommendation: This field is required.", and "Save
      Changes" stays disabled until the select changes. Pick a
      "Recommendation" and, with nothing else entered, press "Save
      Changes": the "Modify Review" window closes. Press "Cancel": the row, "Request Sent" before, reads "Review
      Submitted" with the recommendation picked and "Read Review". The
      submission's activity log lists "The following was modified in this
      review: Reviewer Recommendation." attributed to the Journal Manager,
      and no "The following was modified in this review: Comments." row.
    - **A reviewer's saved draft**: open the fourth Reviewer's "More
      Actions" › "Review Details": the dated line reads "Request Accepted:
      {date and time}", "For author and editor" reads "The methods need a
      second look.", {OJS} the "Reviewer Recommendation" group reads
      "Recommendation {the one picked}", the "Competing Interests" group's
      "Declaration" reads "I do not have any competing interests", and
      "Mark as Complete" sits disabled beside "This review is incomplete and
      cannot be marked as complete yet.". Press "Modify Review" and confirm:
      the "Modify Review" window opens with "The methods need a second
      look." in "For author and editor", "I do not have any competing
      interests" ticked and {OJS} that recommendation selected. Press "Save
      Changes" with nothing changed: the view window reads "Review
      Submitted: {date and time}" under "Last modified by {the Journal
      Manager's name}". Press "Cancel": the row, "Request Accepted"
      before, reads "Review Submitted" ({OJS}: with the recommendation)
      with "Read Review".
    - **The unanswered request**: open the second Reviewer's "More Actions"
      › "Review Details": its "Competing Interests" group's "Declaration"
      reads "-". Press "Cancel".
    - **The policy emptied**: on Settings › Workflow › Review, "Reviewer
      Guidance", empty "Competing Interests" and save it. Back on the
      submission's review stage, the first Reviewer's row still carries the
      "Competing Interests" badge, and its "Review Details" still shows the
      "Competing Interests" group with the statement.
    - **The answer still editable**: press "Modify Review" and confirm: the
      "Competing Interests" group is still offered. Choose "I do not have
      any competing interests" and press "Save Changes": the view window's
      "Declaration" reads "I do not have any competing interests". Press
      "Cancel": the row's "Competing Interests" badge is gone, and the
      activity log lists one more "The following was modified in this
      review: Reviewer Competing Interests." row.
    - **Control**: the second Reviewer's "Review Details" now shows no
      "Competing Interests" group: without a policy and without an answer
      the group is absent. <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - the guard for A16 (issue report
    `docs/issues/U13-OJS8-impossible-typed-date-saved-wrong.md`): a review
    due date typed in another format ("11/12/2030") in the "Edit" and "Add
    Reviewer" windows, or a day the month does not have (February 30) in
    the "Edit" window, is refused with a message beside the box, and the
    stored date is unchanged [report 2026-10-03]
  - the guard for A7 (issue report
    `docs/issues/U27-A7-request-sent-row-no-response-due.md`): an unanswered
    row reads "Request Sent" with "Response due:" and the response date,
    with the response and review dates set apart [report 2026-10-03]
  - the guard for A2 (issue report
    `docs/issues/U27-A2-request-resent-row-shows-review-deadline.md`): a
    resent request with two different dates reads "Response due:" with the
    response date [report 2026-10-03]
  - the guard for A15 (issue report
    `docs/issues/U27-A15-reviewer-response-erases-reminder-history.md`):
    after a reminder and then the reviewer's response, the assignment's
    History still reads "Reviewer Reminded" with its date [report 2026-10-03]
  - the guard for A18 (issue report
    `docs/issues/U27-A18-emptied-request-letter-half-adds-reviewer.md`): an
    "Add Reviewer" with the request letter emptied is refused with a
    message, and no row is added and no email is sent [report 2026-10-03]
  - the guard for A22 (issue report
    `docs/issues/U27-A22-review-details-guidance-promises-upload.md`): the
    Review Details window on a submitted review: every control its guidance
    names (today "Mark as Complete" and "upload the file below") is in
    that window [report 2026-10-03]
  - the guard for OMP6 (issue report
    `docs/issues/U27-OMP6-press-review-form-line-says-this-journal.md`): on
    a press, the Review Details window with a review form reads the form
    line without "journal" [report 2026-10-03]
  - the guard for A39 (issue report
    `docs/issues/U27-A39-competing-interests-no-reads-declared-yes.md`): a
    competing-interests answer changed to a statement and back reads
    "declared: NO" for "I do not have any competing interests" in each "View
    changes" [report 2026-10-03]
  - the guard for A26 (issue report
    `docs/issues/U27-A26-unassign-notice-cancel-subject.md`): an unanswered
    reviewer removed with "Unassign Reviewer" gets the notice under its own
    subject, "Your reviewer assignment for "{title}" has been removed" [report 2026-10-03]
  - the guard for A12 (issue report
    `docs/issues/U27-A12-review-change-email-unsubscribe-ignored.md`): a
    reviewer who unsubscribes through the "Your review assignment has been
    changed" email is not sent it after the next "Edit" save, and the
    profile's "Notifications" tab lists it [report 2026-10-03]
  - the guard for A30 (issue report
    `docs/issues/U27-A30-A31-modify-review-offered-then-refused.md`): the
    Review Details window of a "Request Declined" row shows "Modify Review"
    disabled with the reason beside it, and a Funding coordinator assigned
    to the stage is not shown "Modify Review" [report 2026-10-03]
  - the guard for A13 (issue report
    `docs/issues/U27-A13-email-reviewer-sends-empty-body.md`):
    "Email Reviewer" sent with a Subject and an empty Body is refused with
    "Please provide the email body text.", and no email reaches the
    reviewer [report 2026-10-03]
  - the guard for A51: an assigned Funding Coordinator's search in the Add
    Reviewer window lists the matching reviewer, or the window offers that
    role no search, filters or further pages (Actors row 3, Rules 5, 6):
    waits for the fix [incidental 2026-11-16]
  - the guard for A54 (issue report
    `docs/issues/U27-A54-later-date-window-calendar-hidden-screen-reader.md`):
    three date windows opened in turn on one page (a row's "Edit", closed
    without its calendar opened; another row's "Edit"; "Add Reviewer"), and
    the calendar's days, "Prev", "Next" and the month and year lists are in
    the last two windows' accessibility trees: waits for the fix [report 2026-11-19]
  - the guard for A55: on a review the reviewer submitted on a review
    form, "Editor Form Shows All Review Sections (PDF)" and "Author-Only
    Sections Displayed (PDF)" each download a file with the form's
    questions and answers (Rule 15): waits for the fix [incidental 2026-11-23]
  - the guard for A57: a "Drop-down box" question left blank on the
    reviewer's submit reads unanswered in the Review Details window and in
    the XML exports (Rules 14a, 15): waits for the fix [incidental 2026-11-23]
  - the guard for A58: on a review whose form has a "Drop-down box" or
    "Radio buttons" question saved with no "Response Options", "Editor
    Form Shows All Review Sections (XML)" and "Author-Only Sections
    Displayed (XML)" each download a file (Rule 15): waits for the fix [incidental 2026-11-27]
  - the guard for A60 {OJS}: the older review-read request sent with a recommendation the journal does not have, and with one that is not a number, answers without a server error and adds no Activity Log row (Rule 14b): waits for the fix [report 2026-11-30]
- **Rarely met**:
  - submitting a review for the reviewer on a "Request Resent" row, on an accepted row holding no draft, or with a comment entered, and the row's menu, the reviewer's side and the missing acceptance email after any such save (Rule 14d, Side effects): an editor enters a review on a reviewer's behalf in a rare week
  - the Review Details window on a reminded, an accepted or a declined request with no review: "Reviewer Reminded:", "Request Accepted:" or "Request Declined:", and the empty blocks (Rule 14c): an editor opens the window to read a review, and on a request that has none only in a rare week
  - "Save changes to this review?" before modifying a complete review whose assignment has "Publicly Show Reviewer Comments" ticked, and the sentence the same box adds to "Mark this review as complete?" (Rules 14a, 14b): an editor completes or modifies a publicly shown review in a rare week
  - "Send Review To ORCID" with "Send this review to the reviewer's ORCID?" for a reviewer with an authenticated iD (Rules 3, 23): met only on a journal with ORCID enabled and a reviewer who linked an iD
  - the one-click placeholder in the editor's preview and a fresh keyed link per reminder (Settings, Rule 13): one-click access is off by default, and an editor with it on reads past the placeholder and never compares two reminders' links
  - "Editorial Notes" read-only in the reviewer search (Rules 5, 22): read there only after someone saved a note on that reviewer, a rare week
  - the reviewer search entry expanded to its full statistics (Rule 5): opened only when an editor weighs candidates, not on every add
  - the ORCID iD link styles in the reviewer search (Rule 5): shown only on a journal with ORCID enabled and reviewers who linked an iD
  - narrowing the reviewer search with a "Filters" slider (Rule 6): a pool of a page or two is read whole, never narrowed
  - the "{N} active" badge on a reviewer with a review underway (Rule 5): read only when an editor weighs a busy reviewer against a free one, not on every add
- **Nothing new to test**:
  - the "Reviewing Interests" tag field of Create New Reviewer (Fields): filled only when an editor creates an account with interests to record
  - the chooser's refill on a pick (Fields): needs an alternate template a journal seldom adds
  - the blank list sections omitted (Rule 5): seen only in an expanded entry
  - "Modify Review" on a review with a review form: the questions editable, an empty required one refused (Rule 14b): the comment's path is the one scenario 16 walks
  - a file added through "Upload" in "Modify Review", kept and logged without a save (Rule 14b, Side effects): an editor attaches a file for a reviewer in a rare week
  - the unsaved-changes "Warning" on leaving "Modify Review" with something changed, a comment typed or {OJS} another recommendation chosen, and "No" keeping the change (Rule 14b): a close control
  - "View changes" opened to its "View Review" window (Side effects): scenario 16 reads the action, not the window behind it
  - "Cancel" in the Add Reviewer window with a reviewer chosen and its "Review Due Date" changed, and in the "Edit Review" window with a due date changed, closing without a question (Fields): a close control
  - the second ends of covered controls: an edit changing only the review type (Rule 12), the XML exports of a review made without a review form (Rule 15), a logged decline (Rule 20)
  - "Mark as Complete" disabled beside "This review is incomplete and cannot be marked as complete yet." on a declined, a re-sent or a review-form request with no review, and an accepted request's reviewer still offered "Finish review" (Rule 14c): the same message and the same open request scenarios 9 and 21 read on an unanswered and an accepted one
  - "Resend Review Request" accepting a review due date equal to the response due date (Rule 9): the same date rule scenario 5 presses in "Add Reviewer"
  - the press's Internal Review stage running scenarios 1–12 as External Review does (Purpose; scenario 13 covers what differs)
- **Register carries it**:
  - A6 (an assistant-level participant's table omitting declined and cancelled rows; Actors row 2, Rule 17)
  - A4 (one shared note per reviewer, rewritten from any submission; Rule 22)
  - A19 (the template chooser as a one-option select on every add; Fields)
  - A18 (an emptied request letter: the row created with no feedback and no email; Fields)
  - A16 (a typed date in another format, or one that does not exist, looking accepted while another date is saved; Fields)
  - A17 (past dates accepted without a warning; Fields, Rule 9)
  - A13 (Email Reviewer sending with an empty body; Fields)
  - A7 (a "Request Sent" row without its "Response due:" line; Rule 2)
  - A2 (a "Request Resent" row's "Response due:" line showing the review deadline; Rule 2)
  - A1 (the ORCID entry offered in every state; Rule 23)
  - OMP2 (the press's opening list ignoring the stage split, and the other stage's reviewer added from it; Rule 5)
  - A22 (the window's guidance promising an upload control; Rule 14a)
  - A23 (the recommendation shown twice, under two labels; Rule 14a)
  - A21 (a rating star pressed early saved while the open window can fall back to "No rating"; Rule 14a)
  - A12 (the change notice's unsubscribe page omitting the type; Side effects)
  - A15 (the reviewer's response erasing the "Reviewer Reminded" milestone; Rules 13, 21)
  - A26 (the unassign notice arriving under the cancel notice's subject; Side effects)
  - A28 (a never-assigned reviewer dropping out of the search while "Reviews completed" is enabled; Rule 6)
  - A29 ("Modify Review" worded as an edit on a request with no review; Rule 14d)
  - A30 ("Modify Review" offered on a declined request and its save refused; Rule 14d)
  - A31 (an assistant-level participant offered "Modify Review" and refused on "Save Changes"; Actors row 5)
  - A32 (a Review Details window closed within a moment of opening, before the mark is saved, leaving the row "Review Submitted"; Rule 14a)
  - OMP6 (the review-form block saying "this journal" on a press; Rule 14b)
  - A36 (a reviewer assigned today reading "Yesterday" in the reviewer search; Rule 5)
  - A37 (the resend's activity-log line printing "{$submissionid}"; Side effects)
  - A39 ("View changes" reading "Competing Interests declared: YES" for an answer of no competing interests; Side effects)
  - A43 ("Thank Reviewer" and "Unassign Reviewer" closing unasked after a change to the message alone; Fields)
  - A44 (the resend email naming the request's old response date; Side effects)
  - A45 (the inverted-date notice speaking of "adding the reviewer" in the "Edit" and "Resend Review Request" windows, and misspelling "response"; Fields)
  - A46 (the "Resend Review Request" refusal adding a browser alert, with no guidance sentence in its window; Fields)
  - A47 (a re-sent request past its response date never reading "Overdue", with no "Send Reminder"; Rule 2)
  - A48 (a review-form answer written as markup in the "View changes" window of a review-form change; Side effects)
  - A49 (both XML exports leading to an error page and no file until Rule 15's first download or upload; Rule 15)
  - A50 (the "No Matches" suggestion picked in "Enroll Existing User" and "Add Reviewer" failing on the server, the window hanging on a spinner; Fields)
  - A51 (an assistant-level participant's search, filters and further pages refused in the Add Reviewer window; Actors row 3)
  - A42 (a re-sent request's window naming the first request's date; Rule 14c)
  - A52 (a press's save recording only the competing-interests answer submitting an empty review; Rule 14d)
  - A53 (a review submitted for the reviewer with nothing changed leaving no activity-log row; Side effects)
  - A54 (the due-date calendar hidden from screen readers from the second date window opened on one page; Fields)
  - A55 (both PDF entries failing with an "Error" window on a review made with a review form; Rule 15)
  - A56 (a review on a form with no answer saved, a blank submit of a radio-only form included, exporting its PDFs as a free-form review's; Rule 15)
  - A57 (a drop-down question left blank reading as its first option; Rule 14a)
  - A58 (both XML entries failing with an "Error" window on a form with a choice question saved without options; Rule 15)
  - A59 ({OJS} the required "Recommendation" opening empty when the review's own recommendation is switched off, and the save keeping it; Rule 14b)
  - A60 ({OJS} the older recommendation request no screen sends failing on a recommendation the journal does not have, after logging it as set; Rule 14b)
- **No seed**:
  - the automatic reminder emails from the principal contact at the configured day-offsets, with their "Reviewer Reminded" and log stamps (Rule 13, Side effects, Settings)
  - a section's default "Review Form" preselected in the Add Reviewer window (Rule 10, Settings): the seed sets no default review form on a section
  - the reviewer role select when more than one reviewer group serves the stage (Fields): the seed creates no second reviewer group
  - "Show All {N} Authors" over the reviewer search (Rule 6): the seed builds no submission with more than four contributors
  - the "Same institution as author" badge (Rule 6): seeded accounts and contributors carry no affiliation
- **Owned by another feature**:
  - a review manager who is also a reviewer of the submission opening its review stage: the no-access box on every stage, so their own row's menu is never reached (Actors preamble and row 6; *Workflow screen & stage access*, its finding A4)
  - a row already reading "Overdue" with "Send Reminder" on its review due date, accepted or, with both dates today, unanswered (Rules 2, 3; *Reviewer's review*, its finding A18)
  - {OMP} "Mark this review as complete?" promising the review "alongside the article" on a press whose book page never shows it (Rule 14a; *Monograph landing page*, its finding A26)
  - "Login As" on a reviewer row (Actors row 7; *Sign-in & sessions*)
  - the ORCID deposit itself, from the menu entry and on completion (Rule 23, Side effects; *ORCID integration*)
  - the round status box, adds on a past round and the review type gating the author's access (Rules 4, 10, Actors row 3; *Review stage & rounds*)
  - the 3- and 4-week fallback when the review setup is unset (Rule 9; *Review setup & review forms*)
  - a logged response's emails and bookkeeping (Rule 20, Side effects; *Reviewer's review*)
  - the invitation record behind the request (Side effects; *User invitations*)
  - adding a suggested reviewer, and the window opened from a suggestion (Side effects, Settings; *Reviewer suggestions*)
  - the one-click keyed link in request and reminder emails (Settings; *Reviewer's review*)
  - an unassigned or cancelled reviewer leaving the submission's discussions (Side effects; *Tasks & discussions*, scenario 11)
  - the reviewer's own file listed under "Reviewer Files", read-only, in the Review Details window (Rule 14a; *Reviewer's review*, scenario 7)
  - new reviewers no longer asked about competing interests once the "Competing Interests" policy is emptied (Settings; *Reviewer's review*, scenario 13)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-02), unreviewed unless an
entry notes otherwise; the team settles them on spec review. The summary is
sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact and
Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A reviewer's row offers "Send Review To ORCID" before the review is submitted, and pressing it does nothing | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A2](#a2) | A reviewer's "Request Resent" row reads "Response due:" with the review deadline, not the response deadline | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A7](#a7) | Editors see no "Response due" date on a reviewer's "Request Sent" row in the Reviewers table | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A12](#a12) | A reviewer who unsubscribes through the "Your review assignment has been changed" email keeps getting it | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A13](#a13) | Email Reviewer with an empty Body sends the reviewer a blank email and leaves the window stuck | 🐞 | medium · crash: server | issues (claude), 2026-10-03 — re-verified |
| [A15](#a15) | A reviewer's response erases "Reviewer Reminded" from the assignment's History and the Review Report | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A16](#a16) | A due date typed in another format, or one that does not exist, looks accepted on screen, but another date is saved | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A18](#a18) | An editor who empties the review request letter gets no answer, while a blank invitation goes to the reviewer | 🐞 | medium · crash: server | issues (claude), 2026-10-03 — re-verified |
| [A19](#a19) | "Add Reviewer" shows a message chooser with one option, "Review Request", on every add | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A21](#a21) | A rating star pressed just after the Review Details window opens is saved, yet the open window can fall back to "No rating" | 🐞 | user-visible | @beaug 2026-08-29 · risk accepted |
| [A22](#a22) | The Review Details window tells the editor to "upload the file below", but it has no upload control | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OMP2](#omp2) | {OMP} A press's "Add Reviewer" list opens with both review stages' reviewers, and the other stage's reviewer can be added | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A26](#a26) | A reviewer removed with "Unassign Reviewer" gets the email under the subject "Your review … has been cancelled" | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A30](#a30) | "Modify Review" is offered on a "Request Declined" row, and its "Save Changes" is refused with "This review not editable because it was declined." | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A31](#a31) | An assistant-level participant is offered "Modify Review", and "Save Changes" answers "The current role does not have access to this operation." | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [OMP6](#omp6) | {OMP} On a press, the Review Details windows introduce a review form with "The questions this journal asks reviewers to answer." | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A32](#a32) | A Review Details window closed within a moment of opening, before its mark as viewed is saved, can leave the row "Review Submitted", and the dashboard's "View unread recommendation", until a page reload | 🐞 | minor | @blessie 2026-09-24 · risk accepted, not fixing |
| [A36](#a36) | "Add Reviewer" list says "Yesterday" for a reviewer who was sent a request today | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A37](#a37) | After "Resend Review Request", the activity log prints "{$submissionid}" where the submission's number belongs | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A39](#a39) | The activity log's "View changes" reads "Competing Interests declared: YES" for a reviewer who declared none | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A43](#a43) | "Thank Reviewer" and "Unassign Reviewer" close without asking after a change to the message alone, and the change is lost | 🐞 | medium | — |
| [A44](#a44) | The "Resend Review Request" email gives the reviewer the old response date, not the one the editor just picked | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A45](#a45) | Inverted review due dates: the refusal says "adding the reviewer" in Edit and Resend, and misspells "response" everywhere | 🐞 | low | issues (claude), 2026-10-13 — re-verified |
| [A46](#a46) | "Resend Review Request" with the review due date before the response date shows a "Please try again" alert, and the window never states the date rule | 🐞 | low | issues (claude), 2026-10-13 — re-verified |
| [A47](#a47) | A late, unanswered re-sent review request is not marked "Overdue" and offers no "Send Reminder" | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A49](#a49) | Both XML entries of "Download Review Form" open a "not authorized" page until a review PDF is downloaded | 🐞 | medium | issues (claude), 2026-10-15 — re-verified |
| [A50](#a50) | An editor who picks "No Matches" in "Enroll Existing User" gets a server error and a window stuck on a spinner | 🐞 | medium · crash: server | issues (claude), 2026-10-23 — re-verified |
| [A51](#a51) | A Funding coordinator's search, filters and "Next" in the Add Reviewer window are refused | 🐞 | medium | issues (claude), 2026-11-16 — re-verified |
| [A54](#a54) | From the second date window opened on a page, screen readers cannot reach the date calendar | 🐞 | medium | issues (claude), 2026-11-19 — re-verified |
| [A55](#a55) | On a review with answers saved on a review form, both PDF entries of "Download Review Form" open an "Error" window and no file | 🐞 | medium · crash: server | issues (claude), 2026-11-30 — re-verified |
| [A57](#a57) | A drop-down question the reviewer left blank reads as its first option in Review Details and the XML exports | 🐞 | medium | issues (claude), 2026-11-27 — re-verified |
| [A58](#a58) | On a review form with a drop-down or radio question saved without options, both XML entries of "Download Review Form" open an "Error" window and no file | 🐞 | medium · crash: server | issues (claude), 2026-11-30 — re-verified |
| [A60](#a60) | {OJS} Editor's unknown reviewer recommendation is logged as set, then fails on the server | 🐞 | low · crash: server | issues (claude), 2026-11-30 — re-verified |
| [A6](#a6) | Declined and cancelled rows are silently hidden from assistant-level participants, so the same table shows different reviewers per role | 🐞 | medium | user request (claude), 2026-11-25 — regression report |
| [A4](#a4) | Editorial Notes are one shared note per reviewer; editing them on one submission silently rewrites them everywhere | ❓ | user-visible | — |
| [A17](#a17) | The due-date pickers accept dates already past without any warning | ❓ | minor | — |
| [A23](#a23) | {OJS} The Review Details window shows the recommendation twice, under two different labels | ❓ | minor | — |
| [A28](#a28) | With the "Reviews completed" slider enabled, a name search for a reviewer never assigned answers "No items found." | ❓ | minor | — |
| [A29](#a29) | On a request with no review, "Modify Review" still speaks of "the review submitted by {reviewer name}", and nothing says that "Save Changes" submits the review for the reviewer | ❓ | user-visible | — |
| [A38](#a38) | Whether a request only sent, a completed review or {OMP} a request on the other review stage keeps a cancelled or unassigned reviewer in the submission's discussions is unsettled | ❓ | minor | — |
| [A42](#a42) | On a "Request Resent" row, the Review Details window reads "Request Sent:" with the first request's date, not the resend's | ❓ | minor | — |
| [A48](#a48) | A review-form answer written as markup may run as script when "View changes" opens the review-form change | ❓ | user-visible | — |
| [A52](#a52) | {OMP} On a press, recording only a reviewer's competing-interests answer in "Modify Review" submits an empty review in their name | ❓ | user-visible | — |
| [A53](#a53) | A review submitted for the reviewer with nothing changed leaves no row in the activity log | ❓ | user-visible | — |
| [A56](#a56) | A review on a form with no answer saved exports its PDFs as a free-form review's, reading "None" for both comment blocks | ❓ | minor | — |
| [A59](#a59) | {OJS} "Modify Review" opens with the required "Recommendation" empty when the review's own recommendation has been switched off, yet the save keeps it | ❓ | minor | — |
| [OMP1](#omp1) | A press's review runs without reviewer recommendations, and with a per-stage reviewer pool (Internal vs External Reviewers) | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — A reviewer's row offers "Send Review To ORCID" before the review is submitted, and pressing it does nothing** · 🐞 · low.
A reviewer row whose reviewer has an authenticated ORCID iD shows "Send
Review To ORCID" in its menu in every state, including before the
reviewer has even responded. The action only makes sense for a completed
review. The entry shows on declined and cancelled requests too, which
will never have a review. Pressed early, it asks "Send this review to
the reviewer's ORCID?", and "OK" closes the question with no message;
nothing is sent, and nothing says so. Once the review is submitted, the
entry starts the deposit on a journal that uses ORCID's member API,
which also sends a confirmed review on its own. A press never sends
reviews to ORCID, so there the entry does nothing in any state. The fix
is one condition on the menu entry. Basis: probe, 2026-10-03.
<sup>[f-a1](#fn-a1)</sup>

<a id="a2"></a>
**A2 — A reviewer's "Request Resent" row reads "Response due:" with the review deadline, not the response deadline** · 🐞 · low.
After an editor resends a review request to a reviewer who declined, the
reviewer's row in the Reviewers table reads "Request Resent" and
"Response due: {date}", but the date is the review deadline set in the
same window, not the response deadline. With a response due in two weeks
and a review in six, the row gives the six-week date as the day the
reviewer must answer by, until the reviewer answers. Only this row is
wrong: the reviewer's own list and the automatic response reminder count
from the response deadline. The real date is in the row's "Edit" window.
Basis: probe, 2026-10-03. <sup>[f-a2](#fn-a2)</sup>

<a id="a4"></a>
**A4 — Editorial Notes are one note per reviewer, everywhere** · ❓ ·
user-visible.
The "Editorial Notes" window is opened from one submission's reviewer row,
but the note it edits belongs to the reviewer as a person. The same text
shows for that reviewer on every other submission, and saving here
overwrites what a colleague wrote there. The window does name its audience
and future use: "Record notes about this reviewer that you would like to
make visible to other administrators, managers and all editors. Notes will
be visible for future review assignments.". It never says the note is one
shared text across submissions.
Question: is a single cross-submission note the intended design? Lean: the
storage is clearly deliberate (the search list shows the same note, and the
guidance promises future visibility), but the silent cross-submission
overwrite deserves a word in the window.
Basis: live probe (a note written on one submission read back verbatim from
another) + code reading (the note is stored on the user account, not the
assignment). <sup>[f-a4](#fn-a4)</sup>

<a id="a6"></a>
**A6 — Assistant-level participants see a shorter reviewers table** · 🐞 ·
user-visible.
For a review manager the table keeps declined and cancelled rows visible,
with their tooltips and the resend and reinstate entries. An assistant-level
participant assigned to the stage gets the same table with those rows
silently omitted ("No Items" when every reviewer declined or was
cancelled), while "Add Reviewer" stays. Nothing indicates rows are
missing, so two people looking at "the same" round see different
reviewer counts. Until 3.4 the reviewers grid listed every assignment to
assistants and gave them every row action but creating and enrolling
reviewers; `pkp/pkp-lib#10076` gave the rows back to editors only:
regression, not choice (it was a ❓ leaning "intended" until
2026-11-25). One cause with the submissions dashboard's A7; the fix is one role list.
Basis: probe + code.
<sup>[f-a6](#fn-a6)</sup>
Report: refresh owed — filed 2026-12-04 as pkp-e2e#1150 from a regression report the sync wrote before regressions went through "Issue reports": re-verify end to end, the reporter's walks on the dataset fleets and the fix trial, then the developer and triage reads (2026-12-04)

<a id="a7"></a>
**A7 — Editors see no "Response due" date on a reviewer's "Request Sent" row in the Reviewers table** · 🐞 · low.
When an editor has invited a reviewer who has not answered yet, the
reviewer's row in the submission's Reviewers table reads "Request Sent"
and nothing else. The "Response due: {date}" line under it is missing,
though the date is set and the row's "Edit" window shows it. An accepted
row prints "Review due: {date}" there, and a request past its response
date "Response due: {date}". The editor has to open "Edit" on each row
to see by when a reviewer should answer. Basis: probe, 2026-10-03.
<sup>[f-a7](#fn-a7)</sup>

<a id="a12"></a>
**A12 — A reviewer who unsubscribes through the "Your review assignment has been changed" email keeps getting it** · 🐞 · medium.
When an editor changes a reviewer's due dates or review type, the
reviewer gets "Your review assignment has been changed", whose footer
says "You can unsubscribe from this email at any time." The link opens
an "Unsubscribe" page that does not list this email. Pressing
"Unsubscribe" there reads "You have been unsubscribed … We'll no longer
send you those emails", and the next change sends the email again. The
profile's "Notifications" tab has no row for it either. The code that
sends the email does skip a reviewer who has opted out of it, but no
screen can record that choice. Basis: probe, 2026-10-03.
<sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — Email Reviewer with an empty Body sends the reviewer a blank email and leaves the window stuck** · 🐞 · medium · crash: server.
The "Email Reviewer" window opens with an empty Body and marks both
Subject and Body as required, but only the Subject is checked. When an
editor writes a Subject and sends, the reviewer receives a blank email,
and the server then fails. The window stays open, says nothing, and its
"Send Email" button stays greyed out. The editor cannot tell that the
email went out, and it is missing from the submission's email log.
Closing the window and sending again sends the reviewer another blank
email. With both fields empty, the only error shown is "This field is
required." under Subject. The Body never shows one. Basis: probe,
2026-10-03.
<sup>[f-a13](#fn-a13)</sup>

<a id="a15"></a>
**A15 — A reviewer's response erases "Reviewer Reminded" from the assignment's History and the Review Report** · 🐞 · low.
Sending a reminder stamps a dated "Reviewer Reminded" milestone into the
assignment's History. Once the reviewer responds, the line is gone. When
the reviewer accepts or declines, the app clears the assignment's stored
reminder date. That clearing is what lets the automatic reminder about
the review go out later, but the History reads the same date, so its
line disappears, and the Review Report's "Date Reminded" column goes
empty for that reviewer. It happens to reminders the editor sends and to
automatic ones alike. The assignment keeps one reminder date, the
latest; a reminder about the review sent after the response stamps it
again and shows. The fix keeps the date through the response; dates
already cleared cannot be brought back. Basis: probe, 2026-10-03.
<sup>[f-a15](#fn-a15)</sup>

<a id="a16"></a>
**A16 — A due date typed in another format, or one that does not exist, is silently saved as another date** · 🐞 · medium.
The due-date pickers (the Add, Edit and Resend windows share the widget)
accept a date typed in the YYYY-MM-DD format (e.g. 2026-08-02): it saves
and flows downstream. A date typed in another format only looks
accepted: "11/12/2030" shows as "11122030", the window silently saves
and closes, and the date the box held before is stored, so the
editor's correction does not happen. In the Edit window, an impossible
"2030-02-30" typed in "Review Due Date" is stored as 2030-02-03, what
its text read one key earlier, whatever the box held, and the reviewer
is emailed "Submit Review By: 2030-02-03". The editor expects the
window to refuse the date.
Basis: probe, 2026-10-01 and 2026-10-03.
Re-checked: claim check (claude), 2026-08-02 — rescoped (a correctly
formatted typed date is accepted end-to-end; only wrong-format input is
discarded). <sup>[f-a16](#fn-a16)</sup>

<a id="a17"></a>
**A17 — Past due dates pass without a warning** · ❓ · minor.
The same pickers accept dates already in the past with no warning or
confirmation. A saved past date immediately renders the row "Overdue".
Question: should the screen warn? Lean: arguably intentional, since this is
the only screen route to backdating a deadline, but a warning would cost
nothing.
Basis: live probe. <sup>[f-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — An editor who empties the review request letter gets no answer, while a blank invitation goes to the reviewer** · 🐞 · medium · crash: server.
An editor adds a reviewer with the request letter ("Email to be sent to
reviewer") emptied. The server fails: the window stays open, "Add
Reviewer" stays greyed out, and nothing on screen says what happened.
Yet the reviewer is added and sits at "Request Sent", and receives the
review request email ("Invitation to review" in a journal) with a
subject and no text: no link, no due dates, no message. The assignment
shares none of the round's review files with the reviewer, and the email
is missing from the submission's email log. Basis: probe, 2026-10-03.
<sup>[f-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — "Add Reviewer" shows a message chooser with one option, "Review Request", on every add** · 🐞 · low.
When an editor picks a reviewer in the "Add Reviewer" window, the
request form shows "Choose a predefined message to use, or fill out the
form below." over a drop-down whose only option is "Review Request". The
chooser is meant for journals and presses that have written their own
versions of the review request email (a manager adds them as extra
templates of the "Review Request" email, under Settings › Workflow ›
Emails). Without such templates, the default, it should not appear, yet
it does on every add. Nothing is lost: the letter is filled from "Review
Request" and sent as usual. Where templates have been added, the chooser
lists them and works. The other two ways to add a reviewer, "Create New
Reviewer" and "Enroll Existing User", show no chooser in this case.
Basis: probe, 2026-10-03. <sup>[f-a19](#fn-a19)</sup>

<a id="a21"></a>
**A21 — An early rating shows "No rating" after it is saved** · 🐞 ·
user-visible.
On the opening that marks a submitted review viewed (Rule 14a), the
"Reviewer rating" stars can be pressed before that mark has been saved,
even once "Modify Review" is enabled. A star pressed then is saved and
"Reviewer rating saved" appears, but if the mark completes after the save,
the stars fall back to "No rating", with no message. The editor sees the
rating gone although it is stored: pressing "Cancel" and opening the
window again shows the star selected. A star pressed after the mark has
completed stays selected. The window offers no signal that the mark is
done, and the gap widens on a slow connection or a busy server.
Since: 2026-08-29 (the modify-reviews rework) · Basis: probe + code
reading. <sup>[f-a21](#fn-a21)</sup>

> **Reviewed — @beaug, 2026-08-29**: confirmed 🐞, risk accepted. Ruling: the
> entry stands and no fix is planned; the impact is low, since a failed
> early click is recoverable by clicking again. The maintainer will attempt
> a manual repro under network throttling. The mechanism was re-confirmed
> in code at that day's main tip (claude).

<a id="a22"></a>
**A22 — The Review Details window tells the editor to "upload the file below", but it has no upload control** · 🐞 · low.
An editor who opens a reviewer's "Review Details" window (from "Read
Review" or the row's menu) is told under the reviewer's name that, for a
review received elsewhere, they "may upload the file below". The window
has no upload control. Uploading a reviewer's file is offered only in
the "Modify Review" window, which opens from the "Modify Review" button
and which the sentence does not mention. On 3.5 the older window showed
the same sentence with an "Upload File" link right beneath it. The new
window moved the upload into the "Modify Review" window and kept the
sentence, so the fix is a reword pointing there, not a control to
restore. Since: 2026-08-29 (the rework kept the legacy window's text) ·
Basis: probe, 2026-10-03. <sup>[f-a22](#fn-a22)</sup>

> **Reviewed — @beaug, 2026-08-29**: confirmed 🐞 (the wording was called
> out before). Ruling: an upstream ticket to investigate is to follow. The
> string was re-confirmed unchanged at that day's main tip (claude).

<a id="a23"></a>
**A23 — The recommendation shows twice, under two labels** · ❓ · minor.
On a journal, the Review Details window prints the reviewer's
recommendation twice: once as the summary line "Recommendation: {label}"
and again in the display-only "Reviewer Recommendation" group further
down. It is the same value under two headings.
Question: is the duplication intended? Lean: an artifact of composing the
new window from stock blocks; one of the two would do. A press shows
neither ([OMP1](#omp1)).
Since: 2026-08-29 (the modify-reviews rework) · Basis: probe.
<sup>[f-a23](#fn-a23)</sup>

<a id="a26"></a>
**A26 — A reviewer removed with "Unassign Reviewer" gets the email under the subject "Your review … has been cancelled"** · 🐞 · low.
An editor who removes a reviewer who has not yet answered, with
"Unassign Reviewer", sends the reviewer an email whose subject reads
"Your review for "{title}" has been cancelled", the subject of the
"Review Cancel" email. The text under it is the removal notice ("…you
have been removed from the reviewer assignment for "{title}"…"). The
subject of the "Reviewer Unassign" email, "Your reviewer assignment for
"{title}" has been removed", is never sent. So the subject tells the
reviewer their review was cancelled, while the text says they were
removed from the assignment. A manager who edits the subject of
"Reviewer Unassign" under Settings › Workflow › Emails sees the edit
ignored. The removal itself and the notice's text are right. Basis:
probe, 2026-10-03. <sup>[f-a26](#fn-a26)</sup>

<a id="a28"></a>
**A28 — "Reviews completed" hides the never-assigned reviewers** · ❓ · minor.
In "Locate a Reviewer", once the "Reviews completed" slider is enabled, at
its lowest value and nothing else changed, a name search for a reviewer
who was never assigned answers "No items found.". Clearing the filter
brings the entry back. An editor narrowing the list by completed reviews
loses the newcomers without a word.
Question: should a count filter admit reviewers with no review history, or
is dropping them the design? Lean: a defect, because the slider's lowest
value reads as "any number" and the same list shows those reviewers the
moment the filter is cleared; seen once per app, so it stays a question
until the search is re-driven with the slider enabled.
Basis: test run. <sup>[f-a28](#fn-a28)</sup>

<a id="a29"></a>
**A29 — "Modify Review" reads as an edit where it submits a review** · ❓ ·
user-visible.
On a request with no review (unanswered, accepted, re-sent or declined) the
dialog still reads "You are about to modify the review submitted by
{reviewer name}. …" and the window "You are modifying a submitted review.
…", although no review exists; {OJS} only the "Submitted recommendation:"
line is missing. Nothing on either screen says that "Save Changes" will
submit a review in the reviewer's name and end their request (Rule 14d).
On a press any save does so, with nothing entered too, and on a request
holding the reviewer's saved draft the save submits a draft the reviewer
had not sent.
Question: should the texts, and the button, say what they do when there is
no review to modify? Lean: yes. Submitting for the reviewer is the designed
behavior (pkp/pkp-lib#13337), but it reads as an edit, and an editor who
saves a note there has closed the reviewer's request.
Since: 2026-08-29 (the modify-reviews rework opened the window on every
row) · Basis: probe. <sup>[f-a29](#fn-a29)</sup>

<a id="a30"></a>
**A30 — "Modify Review" on a declined request is offered, then refused** · 🐞 · low.
On a "Request Declined" row the Review Details window offers an enabled
"Modify Review", and the dialog and the edit window open as on any other
row. "Save Changes" is refused only after the editor has entered the
review: the notice reads "The form was not saved because 1 error(s) were
encountered. Please correct these errors and try again." and the window's
error summary "Please correct one error. Go to error: This review not
editable because it was declined.". There is nothing to correct. Nothing is
saved, the window stays open, the row stays "Request Declined", and leaving
asks the unsaved-changes warning (Rule 14b). The button should sit disabled
with that reason beside it, as "Mark as Complete" does on an unanswered
request (Rule 14c), or the message should name the way forward: once the
request is re-sent with "Resend Review Request", the same save goes through.
Since: 2026-08-29 (the modify-reviews rework) · Basis: probe, 2026-10-03.
<sup>[f-a30](#fn-a30)</sup>

<a id="a31"></a>
**A31 — An assistant-level participant is offered a "Modify Review" they cannot save** · 🐞 · low.
A Funding Coordinator assigned to the stage gets the same Review Details
window as a review manager, "Modify Review" enabled. The dialog opens, and
the edit window opens with its fields, the competing-interests answer
(Rule 14b) included, and takes entries; "Save Changes" then answers "Error" /
"The current role does not have access to this operation." / "OK". Nothing
is saved, the row is unchanged, and leaving asks the unsaved-changes
warning (Rule 14b). The refusal is right and the offer is not: the button
should not be shown to a role that may not save.
Since: 2026-08-29 (the modify-reviews rework) · Basis: probe, 2026-10-03.
<sup>[f-a31](#fn-a31)</sup>

<a id="a32"></a>
**A32 — A review window closed quickly can leave the review unread on screen** · 🐞 · minor.
Opening a submitted review's Review Details window marks the review
viewed as soon as the window has loaded it, and the table behind it
reloads when the window closes (Rule 14a). An editor who closes the
window within a moment of opening it can still see "Review Submitted" in
the workflow's Reviewers row, or "View unread recommendation" in the
submissions dashboard's popover. Closed before the window has loaded the
review (about a fifth of a second on a quick server, longer on a slow
connection), the mark is sent only after the close: the Reviewers table
does not reload at all, and the dashboard's list reloads before the mark.
Closed later, while the mark is being saved, the table or list reloads
at the close but can read the review before the mark is saved. A page
reload shows "Review Viewed" and "View recommendation": the review was
marked, only the screen missed it. Expected, as before this change, the
row to read "Review Viewed" and the popover to offer "View
recommendation" once the mark is saved.
Since: pkp/ui-library#853 (`cab09538`, narrowed at `51f0c727`; merged
2026-09-24 as `1afd40a9`; issue pkp/pkp-lib#13359) · Basis: probe. <sup>[f-a32](#fn-a32)</sup>

> **Reviewed — @blessie, 2026-09-24**: confirmed 🐞, risk accepted.
> Ruling: not worth fixing; a person rarely closes the window that fast,
> and a reload shows the right state. A test that expects "Review Viewed"
> or "View recommendation" waits for the mark as viewed to be saved
> before it closes the window, as scenario 9 of the submissions dashboard
> does.

<a id="a36"></a>
**A36 — "Add Reviewer" list says "Yesterday" for a reviewer who was sent a request today** · 🐞 · low.
In the "Add Reviewer" window's list, each reviewer's entry says how long
ago they were last sent a review request. A reviewer sent one today
reads "Yesterday", and expanded, 0 for "Days since last review
assigned". An editor cannot tell a reviewer invited minutes ago from one
invited the day before. Only today's entries carry a wrong word. The
other entries count whole 24-hour periods rather than calendar days, so
"Yesterday" covers 24 to 48 hours back and "{N} days ago" can be one day
short of the calendar. Nothing is lost: the editor only judges how
recently a reviewer was asked by a wrong day. Fixing it touches both
pkp-lib (a new "Today" label) and ui-library (the count). Basis: probe,
2026-10-03. <sup>[f-a36](#fn-a36)</sup>

<a id="a37"></a>
**A37 — After "Resend Review Request", the activity log prints "{$submissionid}" where the submission's number belongs** · 🐞 · low.
After "Resend Review Request" on a declined row, the submission's
activity log gains "Resent the request to review in round 1 to
{reviewer} for submission {$submissionid}.", with the placeholder
printed literally where the submission's number belongs. The lines of
the same log about the assignment and the decline print the number.
"Resend Review Request" is offered only on a declined row. Only the log
line is affected: the email the reviewer receives is a different text,
which names the submission by its title. 34 of the translated languages
print the same placeholder, among them French, the default test
dataset's second language. The fix is a one-placeholder correction of
this text in each language file that has the typo. Basis: probe,
2026-10-03. <sup>[f-a37](#fn-a37)</sup>

<a id="a38"></a>
**A38 — Which other requests keep a removed reviewer in discussions** · ❓ ·
minor.
A reviewer whose request is cancelled or unassigned leaves the
submission's discussions, and one still holding an accepted request on
another round stays (Side effects, "Unassigning/cancelling"). Whether a
request only sent, a submitted or completed review (a completed round 1
review when the round 2 request is cancelled), or {OMP} a request on the
other review stage keeps them there too has not been seen on screen.
Question: which of the reviewer's other requests should keep them in the
discussions? Lean: any request not declined or cancelled, a completed
review included, since that reviewer may still be asked about it there.
Basis: code. <sup>[f-a38](#fn-a38)</sup>

<a id="a39"></a>
**A39 — The activity log's "View changes" reads "Competing Interests declared: YES" for a reviewer who declared none** · 🐞 · low.
When an editor changes a reviewer's competing-interests answer in the
"Modify Review" window, the submission's "Activity Log" gets a line
saying the review's competing interests were modified. Its "View
changes" reads "Competing Interests declared: YES", with an empty
statement under it, for an answer of "I do not have any competing
interests". A stated interest reads "declared: YES" as well. So a change
from no interests to a statement reads as one declared interest
replacing another, and a change back reads as an interest still
declared. The Review Details window shows the current answer correctly;
the log records the opposite of what the reviewer answered. It happens
on a journal or press whose Settings › Workflow › "Review" › "Reviewer
Guidance" has a "Competing Interests" text, the setting that makes
reviewers answer the question. Since: pkp/pkp-lib#13369 (issue
pkp/pkp-lib#13291, 2026-09-23), on screen since pkp/ui-library#993
(issue pkp/pkp-lib#13282, 2026-09-29) · Basis: probe, 2026-10-03.
<sup>[f-a39](#fn-a39)</sup>

> **Reviewed — @beaug, 2026-09-30**: confirmed 🐞. Ruling: valid; checked
> by hand in the activity log, which reads "Competing Interests Declared:
> YES" whatever the answer is changed to.

<a id="a42"></a>
**A42 — The Review Details window on a re-sent request names the first request's date** · ❓ · minor.
On a "Request Resent" row, the window's dated line (Rule 14a) reads
"Request Sent: {the date of the first request}", the same date as before
the decline, although the request went out again with the resend. The
rest of the window reads as on an unanswered request (Rule 14c). An editor
checking when the reviewer was last asked reads the old date.
Question: should the dated line name the resend? Lean: yes, "Request
Sent: {the moment of the resend}", as the request is out again (Rule 19).
Basis: probe, 2026-11-16. <sup>[f-a42](#fn-a42)</sup>

<a id="a43"></a>
**A43 — "Thank Reviewer" and "Unassign Reviewer" drop a changed message without asking** · 🐞 · medium.
An editor adds a line to the message in the "Thank Reviewer" or
"Unassign Reviewer" window and presses "Close". The window closes at
once with no question, and opened again it shows the prefilled message
without the line. The same window asks "The data on this form has
changed. Do you wish to continue without saving?" when "Do not send
email to Reviewer." is ticked as well, so only a change to the message
goes unprotected. The editor expects the same question before the
message is lost. It is one fault of the shared form code, which never
counts text typed into a box with formatting buttons as a change; the
same loss in the static page, custom block and issue windows, on the
Profile page and in a reviewer's own review is reported with it
([Custom pages & blocks A19](U09-custom-pages-and-blocks.md#a19)).
Basis: probe, 2026-11-16. <sup>[f-a43](#fn-a43)</sup>

<a id="a44"></a>
**A44 — The "Resend Review Request" email gives the reviewer the old response date, not the one the editor just picked** · 🐞 · medium.
"Resend Review Request" on a declined reviewer's row offers new
"Response Due Date" and "Review Due Date" fields, preset to today plus
the journal's or press's default response and review times. Its email
asks the reviewer to "accept or decline the request by {date}", but that
date is the response date the request had before the resend, not the one
in the window. With "Response Due Date" set to 2026-10-20, the email
read "by 2026-11-09".

The preset dates are new ones, so even an editor who changes nothing
sends a date the request no longer has. Nobody is warned. The default
email names no review date, so only the response date is wrong.

It happens on every resend of a declined request. When the old response
date has already passed, as for a request declined long ago, the email
asks for an answer by a date already gone.
Basis: probe, 2026-10-13. <sup>[f-a44](#fn-a44)</sup>

<a id="a45"></a>
**A45 — Inverted review due dates: the refusal says "adding the reviewer" in Edit and Resend, and misspells "response" everywhere** · 🐞 · low.
An editor picks a review due date earlier than the response due date,
then presses "Add Reviewer" in the "Add Reviewer" window, "OK" in
"Edit", or "Resend Review Request" in the "Resend Review Request"
window. Each refuses with the same notice: "There was an error adding
the reviewer as review due date must be equal or greater than responde
due date." In "Add Reviewer" the only fault is the typo "responde". In
"Edit" and "Resend Review Request" the reviewer is already on the round
and nothing is being added, so the notice also names the wrong action.
The refusal itself is right.
Basis: probe, 2026-10-13. <sup>[f-a45](#fn-a45)</sup>

<a id="a46"></a>
**A46 — "Resend Review Request" with the review due date before the response date shows a "Please try again" alert, and the window never states the date rule** · 🐞 · low.
In the "Resend Review Request" window, an editor who sets the review due
date before the response due date and presses "Resend Review Request"
gets two messages. A short-lived notice at the top right of the page
refuses the dates. A browser alert also opens: "There was an error
requesting the reviewer to reconsider the review invitation. Please try
again." "Try again" suggests a temporary failure, but the only problem
is the dates. Unlike "Add Reviewer" and "Edit", this window never shows
the guidance "Review due date must be greater or equal to response due
date.", so the editor learns the rule only when the request is refused.
Basis: probe, 2026-10-13. <sup>[f-a46](#fn-a46)</sup>

<a id="a47"></a>
**A47 — A late, unanswered re-sent review request is not marked "Overdue" and offers no "Send Reminder"** · 🐞 · medium.
An editor resends a review request that the reviewer declined, and the
reviewer then lets the new response date pass without answering. The
reviewer's row in "Reviewers" still reads "Request Resent", in plain
text, with no "Send Reminder" on the row or in its "More Actions" menu.
The round's status still reads "Awaiting responses from reviewers." A
request that was never re-sent and is late in the same way reads
"Overdue" in red and offers "Send Reminder".

So the editor is not told that this reviewer is late, and has to write
to them with "Email Reviewer" instead of sending the reminder.

Once the reviewer accepts, the row behaves normally again: a missed
review date shows "Overdue" as for any other request.
Basis: probe, 2026-10-13. <sup>[f-a47](#fn-a47)</sup>

<a id="a48"></a>
**A48 — A review-form answer written as markup may run as script when "View changes" opens the review-form change** · ❓ · user-visible.
When an editor changes a reviewer's review-form answer in "Modify
Review", the change is logged with its own "View changes". Its window
lists the form's questions under "Updated Form Responses" and again
under "Previous Form Responses", each with its answer in a read-only
field. Expected: each answer shows as the text that was typed. The
window turns tags typed as character references (an answer typed as
`&lt;b&gt;x&lt;/b&gt;`, not `<b>x</b>`) back into real tags and prints
them unescaped: in an answer, a question or a checkbox's label. So an
answer written that way could leave its field and run a script in the
browser of the Journal Manager or Section Editor who opens the window.
The reviewer writes the previous answer and the editor the new one.
Question: does such an answer's script run when the window opens?
Lean: yes; nothing between the saved answer and the window escapes it.
Security: unreleased.
Since: 2026-08-20 · Basis: code, 2026-10-13. <sup>[f-a48](#fn-a48)</sup>

<a id="a49"></a>
**A49 — Both XML entries of "Download Review Form" open a "not authorized" page until a review PDF is downloaded** · 🐞 · medium.
An editor opens a review's "Review Details" window, presses "Download
Review Form" and picks "Editor Form Shows All Review Sections (XML)" or
"Author-Only Sections Displayed (XML)". Instead of a file, the browser
leaves the workflow for a page reading
`{"error":"You are not authorized to access the requested resource."}`,
however often the entry is pressed.

It happens until the install's temporary files folder exists. The first
review PDF downloaded by anyone, on any review, creates it and makes
both XML entries work from then on, but nothing on screen says so.

Uploading a logo, an email attachment or a library file creates the
folder too; submission and review files do not. So a new journal or
press whose only uploads so far are submissions and reviews meets it
at its first XML review download, and so does PKP's default test
dataset as loaded.
Basis: probe, 2026-10-15. <sup>[f-a49](#fn-a49)</sup>

<a id="a50"></a>
**A50 — An editor who picks "No Matches" in "Enroll Existing User" gets a server error and a window stuck on a spinner** · 🐞 · medium · crash: server.
When an editor enrolls "No Matches" as a reviewer, the app fails on the
server. "Enroll Existing User" searches only people in the journal who
are not yet reviewers. A name that finds nobody, a reviewer's name
included, gets a single suggestion, "No Matches", and the editor can
pick it, by a click or by Arrow Down and Enter, like a name. "Add
Reviewer" then fails on the server: the window stays open with a spinner
beside a greyed-out "Add Reviewer", nothing on screen says what
happened, and after a reload the Reviewers panel shows that nobody was
added.
The editor expected either that "No Matches" could not be picked or that
the form would say a user is needed, as it does when the box is empty.
The editor has to leave the window, and a request letter they had already
written is lost with it.
Basis: probe, 2026-10-23. <sup>[f-a50](#fn-a50)</sup>

<a id="a51"></a>
**A51 — A Funding coordinator's search, filters and "Next" in the Add Reviewer window are refused** · 🐞 · medium.
A Funding coordinator assigned to a submission is offered "Add
Reviewer", and a reviewer chosen from the list the window first shows
is added. Every way of changing that list is refused with "Error" /
"The current role does not have access to this operation." / "OK":
Enter in "Search", "Clear search phrase", a filter's "Add filter" and
"Clear filter" buttons, and "Next". After "OK" the controls no longer
match the list: the box keeps the typed name, the filter button still
shows the filter as applied, and the page bar reads page 2, over the
list the window first showed.
So the coordinator can choose only among the first 30 entries, the
reviewers with the oldest accounts; anyone registered later cannot be
reached on screen.
It happens on every review round, past rounds included, and on a
press's Internal Review, for any assistant role with review-stage
access; Funding coordinator is the one default role of that kind.
Since: 2018-01 (the same on 3.5, 3.4 and 3.3) · Basis: probe, 2026-11-16. <sup>[f-a51](#fn-a51)</sup>

<a id="a52"></a>
**A52 — On a press, recording only a reviewer's competing interests submits an empty review in their name** · ❓ · user-visible.
{OMP} An editor on a press who opens "Modify Review" on an unanswered or
accepted request only to record the reviewer's competing-interests
answer, and presses "Save Changes", submits the review for the reviewer:
the row turns "Review Submitted" with the "Competing Interests" badge,
both comment blocks read "-", and the reviewer's list reads "Review
submitted on {date}". Nothing on screen warns of it ([A29](#a29)).
pkp/pkp-lib#13466 called this a defect ([A40](#a40), retired);
pkp/pkp-lib#13653 brought it back on purpose (Rule 14d).
Question: should a save that records only the declaration submit the
review? Lean: no, as pkp/pkp-lib#13466 judged: a declaration is not a
review, and the reviewer loses a request they may still be working on.
Since: 2026-11-14 (pkp/pkp-lib#13653) · Basis: probe, 2026-11-16. <sup>[f-a52](#fn-a52)</sup>

<a id="a53"></a>
**A53 — A review submitted for the reviewer with nothing changed leaves no trace in the activity log** · ❓ · user-visible.
A "Save Changes" in "Modify Review" that changes nothing but submits the
review adds no row to the submission's activity log, although the dialog
said "All modifications will be recorded in the activity log.". It
happens on a press, pressed as the window opens on an unanswered or
accepted request, and in both apps on a request holding the reviewer's
saved draft (Rule 14d). The only trace is the row's "History", whose
"Review Submitted" line carries the save's minute, so an editor reading
the log cannot tell that someone else entered the review.
Question: should a review submitted on the reviewer's behalf be logged as
such? Lean: yes; the review changed hands, which is what the log is for.
Since: 2026-11-14 (pkp/pkp-lib#13653) · Basis: probe, 2026-11-16. <sup>[f-a53](#fn-a53)</sup>

<a id="a54"></a>
**A54 — From the second date window opened on a page, screen readers cannot reach the date calendar** · 🐞 · medium.
A Journal Manager or an assigned Section Editor opens a window with a
date box: "Add Reviewer", "Edit" in a reviewer row's "More Actions", or
"Edit Due Date" in the popover of a review activity indicator on the
submissions dashboard. They close it and open another such window on the
same page without reloading. In the first window, a screen reader
reaches the calendar that opens under a date box. In the second window
and every later one, the calendar is hidden from screen readers, though
it is on screen and takes a mouse click.
The page has one calendar for all its date boxes, so any date window
opened later on the page loses it, not only the reviewer windows: in
OJS also the issue's "Date published" and the subscription dates, in OMP
a chapter's "Date published". The "Resend Review Request" window uses
the same calendar but was not checked on screen.
A screen-reader user can still type the date into the box, which is
announced as "Response Due Date" with its current value ("2026-12-16")
and nothing about the format. A date typed in another format is
silently dropped and the box's earlier date is saved. A keyboard user
without a screen reader is not affected: the calendar's keys (Ctrl with
the arrow keys moves the day, Enter picks it) work from the date box in
every window.
The silently dropped date is [A16](#a16).
Since: 2025-07 (`main`, and 3.5 from 3.5.0-2; not 3.4 or 3.3) · Basis: probe, 2026-11-19. <sup>[f-a54](#fn-a54)</sup>

<a id="a55"></a>
**A55 — On a review with answers saved on a review form, both PDF entries of "Download Review Form" open an "Error" window and no file** · 🐞 · medium · crash: server.
The app fails on the server when anyone downloads, as a PDF, a review
whose reviewer saved an answer on a review form. In the review's
"Review Details" window, "Download Review Form" › "Editor Form Shows
All Review Sections (PDF)" and "Author-Only Sections Displayed (PDF)"
open an "Error" window with an "OK" button, and no file arrives, every
time.

Any saved answer is enough, whatever the question's type. A text or
drop-down question saves one even when the reviewer leaves it blank,
so nearly every review made on a form is affected. Only when every
question of the form has "Included in message to author" unticked does
the author-only PDF download. A free-form review's PDFs download.

"OK" returns to Review Details, where the answers can be read on
screen and the two XML entries download. The XML entries fail too,
through a separate fault, when whoever built the form saved a
drop-down or radio question with no options, which the form editor
allows without a warning
⚠ [A58](#a58).
No released version has the fault yet.

Since: 2025-07-07 (`main`; 3.5 walked: not affected) · Basis: probe + walk, 2026-11-30. <sup>[f-a55](#fn-a55)</sup>

<a id="a56"></a>
**A56 — A review on a form with no answer saved exports its PDFs as a free-form review's** · ❓ · minor.
A review on a review form with no answer saved downloads both PDF
entries, but they read as a free-form review's: "Reviewer Comments",
"For author and editor" "None" and, in the full PDF, "For editor"
{OJS} / "For editor only" {OMP} "None". Its XML files and its Review
Details window list the form's questions, unanswered. A reader of the
PDF cannot tell that a form was used. A reviewer's own submit reaches
the state: on a form whose only question is a "Radio buttons" one,
submitted with it left blank, nothing is saved. So does a review
seeded as completed on a form. A reviewer's own submit on a form with
a text or drop-down question saves answers even when they are left
blank, and meets [A55](#a55) instead.
Question: should the PDF of a review on a form with nothing answered
list the form's questions unanswered, as the XML files and the window
do? Lean: yes, now that a reviewer's own blank submit reaches the
state.
Basis: probe, 2026-11-27. <sup>[f-a56](#fn-a56)</sup>

<a id="a57"></a>
**A57 — A drop-down question the reviewer left blank reads as its first option in Review Details and the XML exports** · 🐞 · medium.
A reviewer leaves an optional "Drop-down box" question of the review
form blank and submits the review. The question's first option is
recorded as their answer: the editor's Review Details window shows it
under the question, and so do both XML exports, so the editor reads an
answer the reviewer never gave.

The blank is saved in the database as the first option, not only shown
that way, so every review already submitted this way holds it. Nobody is told.
A blank radio-button or checkbox question stays blank.

A new review form question is optional until its "Required" box is
ticked, so any drop-down question left optional is affected.
([→ the reviewer's step 3](U28-reviewers-review.md#step-3))
Basis: probe, 2026-11-27. <sup>[f-a57](#fn-a57)</sup>

<a id="a58"></a>
**A58 — On a review form with a drop-down or radio question saved without options, both XML entries of "Download Review Form" open an "Error" window and no file** · 🐞 · medium · crash: server.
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
The form editor's save is described in Review setup & review forms ([→ form items](U29-review-setup-and-review-forms.md#items)).

Basis: probe, 2026-11-30. <sup>[f-a58](#fn-a58)</sup>

<a id="a59"></a>
**A59 — {OJS} "Modify Review" opens with the required "Recommendation" empty when the review's own recommendation has been switched off, yet the save keeps it** · ❓ · minor.
A reviewer recommended "Accept Submission", and the journal then
switched that recommendation off. In "Modify Review" the window reads
"Submitted recommendation: Accept Submission", but the required
"Recommendation" select shows nothing chosen and lists only the active
recommendations. "Save Changes" with only the comment changed goes
through with no message, and the review keeps "Accept Submission": the
row and the Review Details window still read it. The editor sees a
required field left empty that the save does not need, and once
another recommendation is chosen, the review's own cannot be chosen
back.
Question: should the select list the review's own recommendation while
it is switched off? Lean: yes; the reviewer's own list on step 3 keeps a
switched-off recommendation the review already carries
([→ reviewer recommendations](U29-review-setup-and-review-forms.md#recommendations)),
and the save keeps it already, so only the window disagrees.
Basis: probe, 2026-11-27. <sup>[f-a59](#fn-a59)</sup>

<a id="a60"></a>
**A60 — {OJS} Editor's unknown reviewer recommendation is logged as set, then fails on the server** · 🐞 · low · crash: server.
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

Basis: probe, 2026-11-30. <sup>[f-a60](#fn-a60)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Per-stage reviewer pools, no recommendations** · ✅ · intended
divergence.
A press runs this feature on both of its review stages, each with its own
reviewer pool. Searching the Add Reviewer list on Internal Review finds the
users holding the Internal Reviewer role, and on External Review those with
External Reviewer. The window's opening, unsearched list does not yet apply
that split; that defect is OMP2. A press's review also collects no reviewer
recommendation, so the status cell's recommendation line and the Review
Details windows' recommendation displays and select simply do not exist
there. The author-facing side of that
same absence is recorded with the review stage (its finding "No reviewer
recommendation on a press").
Basis: live probe (the searched pool split, with positive and negative
controls on both stages; the read-review window verified without a
recommendation control) + code (the press disables reviewer recommendations
by design, since the 2026-08-25 rebase explicitly, via
`Application::hasCustomizableReviewerRecommendation()` returning `false`,
and scopes reviewer groups per stage). The author-side counterpart was
live-probed 2026-07-31 under the review-stage feature. Re-driven in the
claim check (2026-08-02): the search split held with positive and negative
controls in both directions on both stages, and the read-review window
again rendered no recommendation control. Re-probed 2026-08-29 on the
reworked Review Details windows: no recommendation group, line or select
anywhere, and "Mark as Complete" enabled immediately, no gate.
<sup>[f-omp1](#fn-omp1)</sup>

<a id="omp2"></a>
**OMP2 — A press's "Add Reviewer" list opens with both review stages' reviewers, and the other stage's reviewer can be added** · 🐞 · medium.
On a press, the "Add Reviewer" window of Internal Review opens on a list
of every reviewer of the press, External Reviewers included, and
External Review's window likewise lists the Internal Reviewers. The
entries do not say which stage a reviewer belongs to. Searching the list
keeps to the stage's own reviewers. An editor who picks from the list as
it opens can add a reviewer of the other stage: the reviewer is added to
the round, sent the request and given the round's files, and nothing
warns the editor. The press's split between its internal and external
reviewers does not hold. Searching instead of picking avoids it. Basis:
probe, 2026-10-03. <sup>[f-omp2](#fn-omp2)</sup>

<a id="omp6"></a>
**OMP6 — On a press, the Review Details windows introduce a review form with "The questions this journal asks reviewers to answer."** · 🐞 · low.
On a press, when a reviewer's request carries a review form, the
editor's "Review Details" window and the "Modify Review" window over it
introduce the form's questions with a line that calls the press a
journal. Only editors see these windows; the reviewer's own review pages
do not show the line. The line shows when the review form has no
description of its own, which is how a new form is created unless the
manager types one. Basis: probe, 2026-10-03.
<sup>[f-omp6](#fn-omp6)</sup>

### OPS

### Retired

<a id="a3"></a>
**A3 — The "role-less site admin" was a Journal Manager** · ✅ · retired. Not reproduced.

<a id="a5"></a>
**A5 — Alternate templates listed under the wrong access check** · ✅ · retired. Gone: the feature was reverted upstream (pkp/pkp-lib#10403).

<a id="a9"></a>
**A9 — The Resend window presets dates correctly** · ✅ · retired. Not reproduced.

<a id="a10"></a>
**A10 — "Review Viewed" does not mean viewed** · ✅ · retired. Fixed upstream.

<a id="a11"></a>
**A11 — The change notice tells the reviewer the old deadlines** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13162).

<a id="a14"></a>
**A14 — The enroll "required" error is ordinary validation** · ✅ · retired. Not reproduced.

<a id="a20"></a>
**A20 — Four dialogs lose their editor under minified scripts** · ✅ · retired. Fixed upstream.

<a id="ops1"></a>
**OPS1 — The missing unassign template is deliberate** · ✅ · retired. Overturned: not a bug.

<a id="a8"></a>
**A8 — Inverted due dates are refused without a word** · ✅ · retired. Overturned: not a bug.

<a id="a24"></a>
**A24 — A modification save completes an incomplete review** · ✅ · retired. Overturned: not a bug.

<a id="a25"></a>
**A25 — The dashboard popover's window drops the recommendation** · ✅ · retired. Fixed upstream (pkp/ui-library#971).

<a id="a27"></a>
**A27 — A re-completed review skips "Complete" once it was thanked** · ✅ · retired. Ruled intended.

<a id="a33"></a>
**A33 — Review Details names an older thank as the latest step** · ✅ · retired. Ruled intended.

<a id="a34"></a>
**A34 — "Reviewer Reminded" is untranslated in other languages** · ✅ · retired. Overturned: not a bug.

<a id="a35"></a>
**A35 — History drops the thank after "Revert Decision"** · ✅ · retired. Ruled intended.

<a id="a40"></a>
**A40 — On a press, recording a reviewer's competing interests in "Modify Review" submitted an empty review for them** · ✅ · retired. Superseded by A52: pkp/pkp-lib#13653 brought it back by design.

<a id="a41"></a>
**A41 — The log rows of a review submitted with no comment** · ✅ · retired. Settled on screen: a save logs only the fields it changed.

<a id="omp5"></a>
**OMP5 — A press accepted an empty save as the reviewer's review** · ✅ · retired. Ruled intended upstream: since pkp/pkp-lib#13653 any save submits an unsubmitted review.

<a id="omp3"></a>
**OMP3 — A press's reviewer removal and cancel emails print "{$journalName}" where the press's name belongs** · ✅ · retired. Fixed upstream (pkp/omp#2563, for pkp/pkp-lib#13646).

<a id="omp4"></a>
**OMP4 — On a press, "Mark as Complete" closed a review request that had no review** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13653: pkp/pkp-lib#13664, pkp/ui-library#1036, pkp/pkp-lib#13665, pkp/ui-library#1037, pkp/ojs#6010).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

<a id="fn-a"></a>
**a** — Panel: lib/ui-library `managers/ReviewerManager/ReviewerManager.vue`
(VUE-046) mounted by the external-review block of
`workflowConfigEditorialOJS.js` (both apps — OMP defines no external-review
override; its internal-review block mounts the same component, atoms
AFFW-486, 488..501). Columns/top button:
`useReviewerManagerConfig.js::getColumns/getTopItems` (redacted author
variant drops status/actions columns and the Add button — the author view is
owned by review-stage-and-rounds, GRID-053/AFFW-487). Server ops:
`PKPReviewerGridHandler` (lib/pkp classes/controllers/grid/users/reviewer/) —
role map: manager, site admin, sub-editor = all ops; assistant = all minus
`createReviewer`, `enrollReviewer`, `gossip`; stage gate
`WorkflowStageAccessPolicy` + `ReviewRoundRequiredPolicy` /
`ReviewAssignmentRequiredPolicy`. Author denial:
`authorize()` blocks `_getAuthorDeniedOps()` (all mutating ops) for any user
with an author assignment on the submission — even one who also holds an
editorial role — and `_getAuthorDeniedAnonymousOps()` (reviewHistory,
reviewRead, sendEmail, gossip; the roster still lists `readReview`, an op
the 2026-08-29 modify-reviews rework deleted along with `readReview.tpl`
and `ReadReviewHandler.js`, so that entry is inert — code-read at lib/pkp
pkp/pkp-lib#13156) when the review method is anonymous/double-anonymous.
App chains: OJS `ReviewerGridHandler` still overrides `reviewRead`
(recommendation-by-proxy on the legacy op — the Vue windows no longer post
to it, note i; GRID-086; sent directly 2026-11-27 it fails on an unknown
or non-numeric recommendation, finding A60, note f-a60); OMP's subclass is EMPTY (GRID-098) —
shared-behavior evidence. Row-menu roster and order (Rule 3):
`useReviewerManagerConfig.js::getItemActions`, code-read 2026-08-29 at the
same rework and probed live the same day on both apps — the primary
"Read Review" button on submitted/viewed rows and the menu's "Review
Details" both open the Review Details window (note i); on a cancelled row
the reinstate entry replaces the Review Details/Edit/unassign block while
the unconditional entries (Email Reviewer, History, and the gated ones)
still append. Declined/cancelled row visibility:
`PKP\submission\maps\Schema::getPropertyReviewAssignments()` skips
declined/cancelled rows unless `canSeeAllReviewAssignments()` — manager,
sub-editor or site admin among the user's roles at that stage (finding A6).
Assignment data shape: `reviewAssignment.json` schema (SET-020), serialized
per row incl. `canLoginAs`, `canGossip`, `reviewerHasOrcid`,
`competingInterests`. Live-probed 2026-08-02 (OJS + OMP, all round types):
the table's five column headers read "Reviewer" · "Reviewer status" ·
"Type" · "Actions" · "More Actions". Also live-probed 2026-08-02: the
submitting author's workflow view of a round with an active assignment
rendered no Reviewers panel at all — no table, no "Add Reviewer", no
reviewer identities (the reduced completed-reviews list is asserted with
review-stage-and-rounds); and the assistant-level participant's shortened
table is finding A6's live half (note f-a6). Claim check 2026-08-02, acting
as a Section Editor (Series Editor on the press): panel and rows, per-state
row menus, a completed add, both create/enroll links offered and the
Editorial Notes guidance verbatim — all as written; no "Login As" entry
appeared in any of that editor's row menus, consistent with the
impersonation rule. Site-admin gate: a genuinely role-less Site
Administrator is stopped by the stage-access check before the screen
renders (note f-a3); the seeded `admin` is enrolled as Journal Manager in
every journal of the test install, so any earlier full-surface "site admin"
observation was a manager observation. Claim check 2026-09-17 (OJS + OMP scratch contexts, after
pkp/pkp-lib#13338): the row menus re-read at three levels, Journal Manager,
an assigned Section Editor (Series Editor on the press) and an assigned
Funding Coordinator, in the states request sent, accepted, declined,
submitted, viewed, complete and cancelled — the order as in Rule 3, "Login
As" for the manager only, "Editorial Notes" for the manager and the
Section Editor, the Funding Coordinator's table without the declined row
(finding A6). The unassign entry and "Log Response" key on the assignment's
`dateConfirmed` (`getItemActions`), which `editReview` stamps since
pkp/pkp-lib#13338 (note f-a24): after an editor's "Save Changes" on an
unanswered request both apps' rows offered "Cancel Reviewer" and no "Log
Response". Inside the Review Details window the Funding Coordinator's star
saved with its toast and their "Mark as Complete" on a submitted review
turned the row "Complete"; their "Modify Review" save was refused (finding
A31, note f-a31). Driven 2026-11-16 (Actors row 3; OJS + OMP, two runs
each, note f-a51): the assigned Section Editor (Series Editor) and the
Journal editor (Press editor) searched (200, the one match listed), filtered
and paged the Add Reviewer list and added a reviewer, with the notice and
the row after a reload, on the current round, on round 1 of a submission
on round 2 and on OMP's Internal Review; the Funding Coordinator added only
by selecting from the opening list (finding A51), and their window carried
no "Create New Reviewer" and no "Enroll Existing User". OPS, the same day:
a manager's workflow of a preprint lists "Workflow", "Production",
"Preprint" and the publication entries, no review entry and no "Add
Reviewer". Still undriven: a Guest Editor
actor, a Section Editor completing create/enroll (the links are offered;
completion was probed as a manager), and a cancelled row viewed as a
Section Editor (code lean: the same visibility branch admits sub-editors).

<a id="fn-b"></a>
**b** — Status machine: `ReviewAssignment::getStatus()` (order: declined →
cancelled → request-resent → due-date arithmetic → thanked/complete/viewed/
received). Since the 2026-08-29 modify-reviews rework the viewed state is
set by opening the Review Details window — the PUT `…/consider` fired on
open (note i); re-driven live 2026-08-29 on both apps: opening flipped a
"Review Submitted" row to "Review Viewed" without a reload and the status
survived one. With pkp/ui-library#853 (driven 2026-09-23 at the PR heads
`cab09538` and `51f0c727`, before its merge) the row catches up when the
window closes instead, through the table's reload (Rule 14a, note f-a32). Cell rendering:
`useReviewerManagerConfig.js::getCellStatusItems` — titles quoted in Rule 2
from `editor.review.requestSent` "Request Sent", `.requestAccepted`,
`common.overdue`, `editor.review.requestDeclined`(+`.tooltip`),
`.requestCancelled`(+`.tooltip`), `.reviewSubmitted`, `.reviewViewed`,
`common.complete`, `editor.review.reviewerThanked`,
`editor.review.ReviewerResendRequest` "Request Resent"; sub-lines
`editor.review.responseDue` "Response due: {$date}" / `.reviewDue` "Review
due: {$date}" (the Request Sent cell renders no sub-line live — finding
A7); badge `reviewer.competingInterests`. Overdue math
(`ReviewAssignment::getStatus()`): a response is overdue once its date has
ended, from the next day on; a review is overdue from the start of its due
date (`$reviewDueTime < strtotime('tomorrow')`, the date's 23:59:59 against
tomorrow's midnight), and an unanswered request whose review date is today
reads "Overdue" / "Review due: {date}" by the same test; both dates fall
back to end-of-day when no time is stored. The same code is on
stable-3_5_0, unchanged since the early review-assignment port. Recommendation line: `getRecommendationString()` resolves
against the journal's recommendation roster passed only by the OJS dashboard
(`DashboardHandler::setupIndex`, `pageInitConfig['recommendations']`); OMP
passes none (note f-omp1). Live-probed 2026-08-02: all eleven statuses
driven on OJS with titles, second lines, red "Overdue" styling and both
hover tooltips as quoted (a five-state OMP spot-check matched; the two
deviations are findings A7 and A2). The "Competing Interests" badge
renders from the assignment's `competingInterests` when it is non-empty
(`useReviewerManagerConfig.js`). Driven 2026-09-29 (OJS and OMP, two runs
each; contexts with a policy, without one, and with the policy emptied
mid-run): it showed for the reviewer's statement and for one an editor
entered in "Modify Review", not for "I do not have any competing
interests" (through the wizard or seeded), went when an editor set the
answer back to that, and stayed after the policy was emptied, where an
editor's new statement on a review answered "I do not have…" added it.
The same runs read the status table as quoted in Rule 2: an invited
request whose response date (two days back) and review date (one day
back) had both passed read "Overdue" / "Response due: {response date}",
and an accepted one with a past review date "Overdue" / "Review due:
{date}". Driven 2026-10-07 (Rules 2, 3, 13; OJS and OMP main, two runs
each, as a Journal Manager or Press Manager and as the assigned Section
Editor or Series Editor, read as landed and after a reload; dates set in
the row's "Edit" window, which stores no time): an accepted request due
today and an unanswered one whose response and review dates were both
today read "Overdue" in red with "Review due: {today}" and "Send
Reminder", and the unanswered one kept "Unassign Reviewer" and "Log
Response" in its menu; an unanswered request with its response date today
and its review date two weeks out read "Request Sent", an accepted one due
tomorrow "Request Accepted", neither with "Send Reminder"; a response and
a review due yesterday read as above. The reminder sent from both
due-today rows showed "Notification sent." and a "Reviewer Reminded" line
in History, and the row still read "Overdue". The reviewer's side of the
same boundary is the *Reviewer's review* finding A18, driven 2026-10-05.
Kept script `shared/playwright/checks/U27/I07/i07.js`, phase `due`.

<a id="fn-c"></a>
**c** — Search surface: legacy form template `advancedSearchReviewerForm.tpl`
mounts `AdvancedSearchReviewerContainer.vue` (VUE-016; AFFW-621, 213–214) →
`SelectReviewerListPanel.vue` (AFFW-215, 217..220) and
`SelectReviewerListItem.vue` (AFFW-221..224). Data:
`AdvancedSearchReviewerForm::fetch()` builds
`PKPSelectReviewerListPanel` — apiUrl `users/reviewers` (the endpoint is the
users API's reviewers listing, owned by *Users management*; API-047 rider),
filters exactly as Rule 6 (`reviewer.list.filterRating` "Rated at least",
`.completedReviews`, `.daysSinceLastAssignmentDescription`,
`.activeReviewsDescription`, `.averageCompletion`), item labels
`reviewer.list.*` quoted in Rules 5–8 (`currentlyAssigned`, `warnOnAssign`,
`warnOnAssignUnlock` "Unlock", `reviewerSameInstitution`,
`assignedToLastRound`, `reassign` "Reassign", `neverAssigned`, `biography`,
`empty` "No reviewers found", filter
`showOnlyReviewersFromPreviousRound` "Assigned to Earlier Round"). Lock
roster (`warnOnAssignment`): all user ids with any stage assignment on the
submission + every manager/site-admin (comment: cannot guarantee anonymous
review); unlock is client-side per item (`isWarningBypassed`). Same-
institution badge: client-side affiliation string match against the
publication's author affiliations. Last-round list: assignments of round
N-1 with status complete/thanked. Author list aid: `submissionAuthorList`
labels, collapse guard `authorCount > 4` (AFFW-213/214). Interests roster
for the tag field and display: the site-wide interests vocabulary, served by
the interests lookup (API-048; mounted ojs+omp — OPS mounts only the generic
vocab controller, an install fact consistent with the absence paragraph).
Live-probed 2026-08-02 (OJS + OMP): the five filters and their strings as
quoted, each slider disabled until its per-filter enable button is pressed;
pagination past 30 entries (30 per page, "View additional pages"); expanded
entries omit the interests/notes/biography sections entirely when empty;
the author list bolds the first four names behind "Show All {N} Authors" /
"Show Less"; the same-institution badge fired on a live case-insensitive
affiliation match; round 2 hoisted the last-round reviewer to the top with
the notice and "Reassign" button. The locale string "Assigned to Earlier
Round" (`reviewer.list.showOnlyReviewersFromPreviousRound`) is wired to no
control — neither the Vue panel nor the PHP filter config references it, and
the live Filters sidebar shows exactly the five sliders; an orphaned string,
recorded here rather than in the register. ORCID display top-up probe
2026-08-07 (OJS; scratch journal, scratch reviewer with a DB-seeded `orcid`
user setting — no seeded reviewer carries an iD): with `orcidIsVerified`
unset, the entry rendered the iD as a new-tab link reading
"https://orcid.org/0000-0002-1825-0097 (unauthenticated)" — the
`orcid.unauthenticated` suffix appended by
`Identity::getOrcidDisplayValue()` — beside the outline (hollow) ORCID
logo (`OrcidUnauthenticated` icon); with `orcidIsVerified` set, the same
entry showed the bare iD URL, no suffix, beside the solid green logo
(`Orcid` icon). Both icons are decorative SVGs with no accessible name, so
the "(unauthenticated)" suffix is the only textual marker
(`SelectReviewerListItem.vue`: `item.orcid` → link, `item.orcidIsVerified`
→ icon, `item.orcidDisplayValue` → visible text). Test run 2026-09-13
(OJS and OMP, scenario 2, one run each): a never-assigned reviewer's entry
read the name, the completed count "0" and "Never assigned", with no
"active" text anywhere in it — `SelectReviewerListItem.vue` renders the
active badge only while `item.reviewsActive` is non-zero (`v-if=
"item.reviewsActive && canSelect"`), so "{N} active" is a conditional
badge, not a headline every entry shows; the earlier "0 active" reading
never appears. Neither suite asserts the badge either way. The count
filter's exclusion of never-assigned reviewers is finding A28 (note
f-a28). Driven 2026-09-28 (OJS and OMP, two runs each, browser and server
at UTC, 06:04–06:29; entries read in another journal's window and in the
assigning journal's own): a reviewer whose request was sent that morning
read "Yesterday" collapsed and "0" under "Days since last review assigned"
expanded (finding A36, note f-a36); one whose last review was backdated a
day read "Yesterday" and 1; two days, "2 days ago" and 2; a reviewer never
assigned "Never assigned", with no figure under "Days since last review
assigned".

<a id="fn-d"></a>
**d** — Add form shell: `ReviewerForm` (defaults: review method from context
`defaultReviewMode`, else double-anonymous; visibility from
`getDefaultReviewPublicVisibility()`; section review form via
`section->getReviewFormId()`); footer template `reviewerFormFooter.tpl`
(AFFW-634..641; labels quoted in Fields:
`stageParticipants.notify.chooseMessage`,
`editor.review.personalMessageToReviewer`, `editor.review.skipEmail`,
`editor.review.importantDates`(+`.notice`), `submission.task.responseDueDate`,
`editor.review.reviewDueDate`, `editor.submissionReview.restrictFiles`
"Files To Be Reviewed" / `.hide`, `.reviewType`, `.publicVisibility`,
`manager.setup.reviewOptions.publicReviewerComments.show`,
`submission.reviewForm`, `editor.submission.noReviewerFilesSelected`
"No Files Selected"); file list = `LimitReviewFilesGridHandler` (GRID-026)
over the round's review-file stage. Selection validation
`editor.review.mustSelect` "You must select a reviewer"
(AdvancedSearchReviewerForm) is a server-side backstop only — live-probed
2026-08-02: the request form and its submit button stay hidden until a
reviewer is chosen, so the screen cannot trip the message. Selected-reviewer
sub-form `advancedSearchReviewerAssignmentForm.tpl` (AFFW-623/624; "Change"
link = `manager.reviewerSearch.change`; since the 2026-08-25 rebase it also
renders `#selectedReviewerEmail` beside the name — dev-team#178). Execute path:
`EditorAction::addReviewer()` — duplicate-in-round and has-reviewer-role
checks (`_isValidReviewer`), assignment stamped notified/new, ticked files
granted per assignment (`ReviewFilesDAO::grant`), trivial notice
`notification.addedReviewer`/`.addedReviewerNoEmail`. Template roster:
round 1 default REVIEW_REQUEST, later rounds default
REVIEW_REQUEST_SUBSEQUENT, both plus all their alternates (unconditionally
since the 2026-08-25 rebase — finding A5, retired); the `hasCustomTemplates = count > 1` chooser gate
is meant to hide the chooser with only one template, but the unconditional
subsequent-template append always satisfies it, so the chooser always
renders (finding A19, note f-a19). The empty-letter failure mode of the
same form is finding A18 (note f-a18). Files-warning wiring: the
change-driven show/hide of `noFilesWarning` exists only in the Edit
window's handler (`EditReviewFormHandler.js`); the Add window's handler
(`AdvancedReviewerSearchHandler.js`) has no reference to it — live-probed
2026-08-02 (claim check): untick-all in Add showed no warning and saved
(row created, zero grants), while the warning rendered in Add over a
zero-file round, and the Edit window showed/hid it reactively. Suggestion
entry: `reviewerSuggestionId` prefills
selection (search), or name/email/affiliation (create), or user (enroll) —
`getReviewerForm()`; approval side effect note m. Driven 2026-09-28 (OJS
and OMP, two runs each, on a journal with an active review form and on
one without): "Cancel" pressed with a reviewer selected closed the window
with no browser or window dialog and no request sent; the same drive
timed the request letter's fill (note f-a18). Driven 2026-10-15 (OJS, PKP's
default test dataset, the Journal editor, two runs): a reviewer searched
and picked with "Select Reviewer", nothing typed in the letter, then the
window's top-bar "Close" closed it at once, with no browser dialog, no
question and no notice. OMP was not driven (the searched reviewer was
already on the round); both apps run the same lib/pkp and ui-library
commits (`b17fadae59`, `47b565cb`) for this window. Kept script
`shared/playwright/checks/U27/H15/h15.js`, phase `rawkey`. Driven
2026-11-18 (OJS and OMP `main`, scratch contexts, the Journal Manager or
Press Manager and an assigned Section Editor or Series Editor, two runs
per app; kept script `shared/playwright/checks/U27/I18/i18.js`): with a
reviewer picked alone, the top "Close" closed the window with no dialog.
With a reviewer picked and "Review Due Date" moved by a calendar pick
from 2026-12-16 to 2026-12-28, "Close" raised the browser's own
`confirm()` with the text of `form.dataHasChanged`, as the Edit window's
"Close" does (note g); dismissed, the window stayed
open with 2026-12-28; accepted, it closed. "Cancel" after the same change
closed the window with no dialog. After each, the picked reviewer had no
row on the page or after a reload.

<a id="fn-e"></a>
**e** — `CreateReviewerForm`: validators quoted in Fields (username unique +
alphanumeric via `FormValidatorUsername`, email valid + unused, given name
required in site primary locale, family-name-needs-given-name custom check,
user group required); template `createReviewerForm.tpl` (AFFW-626..630;
"Suggest" button → username suggestion op; user-group select rendered only
with >1 reviewer group for the stage — `getUserGroupsByStage`; masthead
checkbox disabled+checked). Account creation: generated password
(`Validation::generatePassword()`), `mustChangePassword` set (the forced
change itself is *Sign-in & sessions*'), interests stored via the user-
interests repository, group joined with masthead flag on. Welcome mail
`ReviewerRegister` (MAIL-038, key REVIEWER_REGISTER) carrying the password;
reply-to = journal principal contact; skipped by `skipEmail`.
`EnrollExistingReviewerForm`: autocomplete op
`getUsersNotAssignedAsReviewers` (excludes holders of any reviewer group in
the context); validation: `FormValidator` required on `userId` and
`userGroupId` only; `isValidUserAndGroup` (user exists, has no reviewer
role, group is a reviewer group of this context) runs in `execute()`
after `(int)` casts and throws `invalid user or userGroup ID` (an
uncaught 500, A50) rather than refusing the form;
`GridHandler::noAutocompleteResults()` answers `[{label: 'No Matches',
value: ''}]`, and jQuery UI fills the empty value from the label, so
`AutocompleteHandler.itemSelected` writes "No Matches" into the hidden
`userId` (main and `stable-3_5_0` identical); template
`enrollExistingReviewerForm.tpl` (AFFW-631..633). Live-probed 2026-08-02
(OJS + OMP, plus a two-group OJS scratch journal): the create-mode group
select is hidden with one reviewer group and shown with two; the enroll
form is headed "Enroll an Existing User as Reviewer" and always renders the
group select; the "Appear on the masthead" checkbox was present, ticked and
disabled in both modes (since pkp/pkp-lib#13370's second part, merged
2026-10-23, it shows only while the masthead is based on enrollments and
reviewers are listed, both modes; walked on OJS and OMP, `main` and
stable-3_5_0, by that PR review); duplicate username/email refusals surface as toasts
(strings quoted in Fields); "Suggest" filled "petra" from given name Petra;
the enroll autocomplete lists only users already enrolled in the context
and excludes holders of ANY of its reviewer groups — on an OMP internal
round, External Reviewers were excluded too; the empty-submit validation
message is the generic "This field is required." and clears on pick
(retired finding A14, note f-a14) — claim check 2026-08-02: an enroll
driven end-to-end on a scratch journal granted the role and produced a
"Request Sent" row. Same probe: the welcome mail carried
the username and generated password and first sign-in landed on the "Change
Password" screen; an enrolled user held the reviewer role permanently
afterwards (visible in the journal's users list). Live-probed
2026-10-23 (OJS and OMP `main`, OJS `stable-3_5_0`; PKP's default test
dataset, the Journal editor or Press editor, two runs per app and line;
note f-a50): the enroll form's frame as above, the select's one option
"Reviewer" on OJS and "External Reviewer" on OMP's External Review; an
empty "Add Reviewer" showed "This field is required." between the box
and its "Search By Name *" label, which the legacy form prints below the
field, with no request sent; a name typed and left unpicked was cleared
on blur and refused the same way; a user picked after the refusal
cleared the message and the add saved; with a name typed and unpicked,
the top "Close" asked the question quoted in Fields, and "OK"
closed the window (no Add Reviewer window left). The existing reviewer's
name ("Janssen") listed only "No Matches".

<a id="fn-f"></a>
**f** — Due dates: `HasReviewDueDate` trait — context
`numWeeksPerResponse`/`numWeeksPerReview`, fallbacks 3/4 weeks, both
end-of-day today-based. Validators: both dates required
(`editor.review.errorAddingReviewer`), review ≥ response
(`FormValidatorDateCompare`, message
`editor.review.errorAddingReviewer.dateValidationFailed` — "…must be equal
or greater than responde due date", typo as shipped, finding A45). The
refusal shows that message as a page notice (live-probed 2026-10-05, OJS
and OMP, main and stable-3_5_0; the 2026-08-02 reading of a silent refusal
is retired finding A8, note f-a8; control: equal dates on the same path
succeed). The same pair guards the Edit and Resend windows (finding A46
for the Resend window's extra alert). Defaults live-probed 2026-08-02: each
date arrived as today + its own configured week count, independently (2/6
weeks on a scratch journal, 4/8 cross-check on the baseline; the 3/4-week
unset fallback was not exercised). The pickers' wrong-format-input discard
and missing past-date guard are findings A16/A17 (notes f-a16, f-a17).

<a id="fn-g"></a>
**g** — `EditReviewForm` (template `editReviewForm.tpl`, AFFW-642..644):
review-form select rendered only while `!getDateCompleted()`; execute
revokes all file grants then re-grants the ticked ones; a change to either
due date or the review method creates the reviewer task
NOTIFICATION_TYPE_REVIEW_ASSIGNMENT_UPDATED (NOTIF-048, task level; text
`notification.type.reviewAssignmentUpdated` "Review assignment updated.")
and sends `EditReviewNotify` (MAIL-026, key REVIEW_EDIT) with
`allowUnsubscribe`, suppressed when the reviewer blocked that notification
type's emails; changing only files/visibility/form skips both. Live-probed
2026-08-02 (OJS, two independent runs; also on OMP via a calendar-driven
due-date edit, claim check): the sent change notice carried the
pre-change dates — the mail was composed before the edit was applied
(finding A11, retired: since the 2026-08-25 rebase the mailable is built
from a post-edit re-fetch, pkp/pkp-lib#13162); the email type is offered
neither on the profile's notification
settings nor on the unsubscribe page its footer links to (finding A12).
Driven 2026-09-28 (OJS and OMP, two runs each): "Cancel" in "Edit Review"
with the review due date retyped closed the window with no dialog and no
request; reopened after a reload, "Edit" showed the old date. Driven
2026-09-29 (OJS; OMP on both review stages; as the Journal Manager and as
an assigned Section Editor, Series Editor on the press; two runs each),
on accepted rows: the top "Close" raised the browser's own `confirm()`
with `form.dataHasChanged` (lib/pkp `FormHandler`
`containerCloseHandler()`) after a ticked
"Publicly Show Reviewer Comments" box, a retyped review due date or
another review type, never on an untouched form. Dismissed, the window
stayed open with the change; accepted, it closed with no request, and the
row, "Edit" reopened on the page and after a reload, and
`review_assignments` (`is_review_publicly_visible`, the due date) kept the
old values. "Cancel" with the box ticked asked nothing and sent nothing.

<a id="fn-h"></a>
**h** — Manual reminder: Vue guard statuses RESPONSE_OVERDUE/REVIEW_OVERDUE
(AFFW-488); form `ReviewReminderForm` (template `reviewReminderForm.tpl`,
AFFW-646..648; schedule readout branches on `getDateConfirmed()`; since
pkp/pkp-lib#13035 — folded 2026-08-27 — the dialog renders the template
chooser and attaches the shared `ReviewerActionFormHandler` in place of the
retired `ReviewReminderFormHandler`, note k), mailable
`ReviewRemind` (MAIL-042, key REVIEW_REMIND), editor sender; stamps
`dateReminded`; success notice `notification.sentNotification`; event log
`submission.event.reviewer.reviewerReminded`. The template-body preview op
masks the one-click URL variable so editors never see a live reviewer link
(`fetchReviewerActionTemplateBody`, the same op the chooser's re-fetch
uses — note k; previously `fetchReviewReminderTemplateBody`). Automatic
reminders: scheduled task
`PKP\task\ReviewReminder` (JOB-054, owned by *Review setup & review forms* —
clock thresholds `numDaysBefore/AfterReviewResponseReminderDue`,
`numDaysBefore/AfterReviewSubmitReminderDue`) dispatches one queued job per
due assignment — `PKP\jobs\email\ReviewReminder` (JOB-012) sending
`ReviewResponseRemindAuto` (MAIL-046, key REVIEW_RESPONSE_OVERDUE_AUTO) or
`ReviewRemindAuto` (MAIL-043, key REVIEW_REMIND_AUTO) from the journal's
principal contact, with one-click link when enabled; stamps
`dateReminded` + `reminderWasAutomatic`, email-logged and event-logged
(`reviewerRemindedAuto`). A reviewer response resets both reminder fields
(`ReviewerAction::confirmReview`), re-arming the automatic clock for the
next phase — the reset that also erases the History reminder line,
observed live (finding A15, note f-a15). The automatic clocks themselves
cannot run in this environment (`task_runner` off); their behavior stands
on this code basis. Live-probed 2026-08-02 (OJS + OMP; claim check re-drove
the manual path as a Section Editor — the overdue row's Actions button
reads "Send Reminder" and a "Request Sent" row's menu offers no reminder
entry): window title
"Review Reminder"; the "Review Schedule" readouts as in Fields ("Editor's
Request" · "Response Due Date" · "Review Due Date", the response field
giving way to "Review Acceptance Date" once confirmed); toast "Notification
sent."; reminder subject "A reminder to please complete your review".
One-click access (scratch journal): the request email carried a keyed
invitation URL that landed a fresh logged-out browser authenticated on the
reviewer request page; the sent reminder resolved the preview's placeholder
to a fresh keyed URL of its own (new id and key); edit-change notices
carried plain links even with one-click on.

<a id="fn-i"></a>
**i** — Review Details windows (the 2026-08-29 modify-reviews rework,
pkp/pkp-lib#13156 — it deleted the legacy grid `readReview` op,
`readReview.tpl` and `ReadReviewHandler.js`): lib/ui-library
`managers/ReviewerManager/` — `ReviewDetailsModal.vue` (view; title key
`editor.review.reviewDetails`), `ReviewDetailsEditModal.vue` (modify),
`ReviewDetailsRating.vue`, composables `useReviewDetails`,
`useReviewDetailsForm`, `useReviewAssignment`, `useReviewContent`
(comments split `submission.comments.canShareWithAuthor` "For author and
editor" / `.cannotShareWithAuthor` "For editor only"). API
(`submissions/{submissionId}/reviewAssignments/{reviewAssignmentId}`,
`ReviewAssignmentController`): GET/PUT on the assignment — a star click
PUTs `{quality}` at once, toast "Reviewer rating saved" (the early-click
race is finding A21, note f-a21); PUT `…/consider`, fired on window open
(marks viewed) and by "Mark as Complete" (sets considered, stamps the
consideration date, clears the reviewer's "Review pending." task
(NOTIF-019), logs `log.review.reviewConfirmed`, and triggers the ORCID
deposit `SendReviewToOrcid` — consent/config is the ORCID feature);
GET/PUT `…/review` behind "Save Changes" (`editReview`; on a request with
no review it stamps `dateCompleted`, `dateConfirmed` and `step` 4, Rule
14d, note f-a24). The UI sends each PUT
as a POST carrying `X-Http-Method-Override: PUT`. Since pkp/ui-library#853
(`51f0c727`, merged 2026-09-24 as `1afd40a9`) the window no longer reloads the Reviewers
table itself after the mark; `useReviewAssignment.js` sets the window's
`dataChanged` flag (`markDataChanged?.()`) just before sending the mark,
and the table's `onClose` reloads at the close when it is set
(note f-a32). Labels:
`editor.review.markAsComplete` "Mark as Complete", `common.saveChanges`
"Save Changes", `editor.review.reviewLastModifiedBy` "Last modified by
{$username}"; guidance `editor.review.readConfirmation`, upstream-tagged
fuzzy (finding A22, note f-a22). Mark-as-Complete gate: the recommendation half is OJS-only
(`isOJS()`-guarded in `useReviewDetails`), the review-form half runs on
both apps. Both strings driven 2026-09-17: the no-recommendation string
(`editor.review.confirmReview.missingRecommendation`) on OJS, beside the
disabled button of an unanswered, an accepted and a declined request, at
the three levels of note a; the incomplete-review string on OMP, on an
unanswered request carrying a review form with one required question, the
button enabling once the answer was saved through "Modify Review". On OJS
the same form request showed the recommendation message, and the second
string was not met there: the reviewer's wizard and "Modify Review" both
require the answers, so a review that has a recommendation never has an
unanswered required question. Private comment: the modify form's
`canEditPrivateComment` parameter is passed true by no caller — the
editor-only block is display-only cross-app (code-read 2026-08-29, not a
press divergence). Save-confirm dialog: "Save changes to this review?"
driven 2026-09-17 on OJS and OMP scratch contexts at their defaults
(review type "Anonymous Reviewer/Anonymous Author", no journal-wide
setting touched). With the assignment's own "Publicly Show Reviewer
Comments" box ticked in the Edit window, a save before "Mark as Complete"
asked nothing; after it the dialog showed as quoted in Rule 14b, its
"Cancel" sent no request and left the edit window open, its "Save Changes"
saved and closed it. The same box put "This review will be made publicly
visible alongside the article." at the head of the "Mark this review as
complete?" text (control without the box: the two sentences of Rule 14a).
Driven again 2026-10-07 (OJS and OMP main, two runs each, on scratch
contexts with the journal-wide public setting off, the box ticked by a
Journal Manager or Press Manager; completed once by that manager and once
by the assigned Section Editor or Series Editor, with an unticked
control): the same sentence, "alongside the article" on the press too;
the dialog's "Cancel" sent nothing; confirming showed "The review has been
marked as complete.", the row read "Complete" with "Thank Reviewer" and
"Revert Decision" (the recommendation under it on OJS only), also after a
reload, and the open window's "Mark as Complete" went disabled with
"Modify Review" enabled. The published book's page never shows such a
review (*Monograph landing page* finding A26). Kept script
`shared/playwright/checks/U27/I07/i07.js`, phase `complete`.
Activity log: attributed modification entries
(`SUBMISSION_LOG_REVIEW_REVIEWER_COMMENTS_MODIFIED`,
`…REVIEWER_RECOMMENDATION_MODIFIED`, `…REVIEWER_FORM_RESPONSE_MODIFIED`),
each with a "View changes" action behind the legacy grid row's "Settings"
expander (`a.show_extras`); driven 2026-09-17 on both apps, it opened the
"View Review" window with "Updated Comments" over "Previous Comments"
(opened from a Comments row). Rows per save, read the same day: on OJS each
of three saves that entered a comment and a recommendation (on a submitted
review by the Journal Manager; on unanswered requests by the Journal
Manager and by the Section Editor) left two rows, a Comments row and a Reviewer Recommendation
row, each with its own "Settings" arrow; on OMP every row read Comments.
{OJS} recommendation: shown on the
info line and in the "Reviewer Recommendation" group (finding A23, note
f-a23); editable only in the modify window's required select
(`reviewerRecommendationId`). Legacy anchors the rework retired: the
{OJS} `reviewerRecommendations.tpl` capture (AFFW-664) and {OMP} empty
override (AFFW-665) no longer render in an editor window — the per-app
gate is `hasCustomizableReviewerRecommendation()` (note f-omp1) — and
the legacy `reviewRead` grid op (GRID-086) remains in code with no window
posting to it (note a; no run of 2026-11-27 sent it, and sent directly it
is finding A60, note f-a60). Downloads (Rule 15): "Download Review Form" menu
labels `editor.review.download`, `editor.review.authorOnly` (PDF/XML),
`editor.review.allSections` (PDF/XML) → reviews API `export-pdf`/
`export-xml` with `authorFriendly`, then the temporary-file download op
(the `reviews` endpoints are owned by *Author response to reviews*;
API-032 rider); export rendering `reviewDownload.tpl` (AFFW-668) drops
the private-comments block in author-friendly mode. Live-probed
2026-08-02 from the legacy window: author-friendly variants anonymize the
reviewer — "Reviewer: C" in the PDF, `<anonymous/>` in the JATS XML (all
four variants fetched on OJS, one on OMP; every variant saves under the
same filename; the menu renders for free-form reviews too — not gated on
a review form). Re-checked 2026-08-29 from the new window: the same four
exports offered under the same menu button. Live-probed 2026-10-15 (OJS
and OMP, PKP's default test dataset, the Journal editor or Press editor,
two runs each): the four entries read "Author-Only Sections Displayed
(PDF)", "Author-Only Sections Displayed (XML)", "Editor Form Shows All
Review Sections (PDF)", "Editor Form Shows All Review Sections (XML)";
the PDF saves as `submission_review_{submission}-{review}.pdf`, the XML
as `….xml`; the XML entries' failure before the first temporary file is
finding A49, and what ends it (a review PDF or a library upload, not a
submission-file upload) was re-driven 2026-10-19 (note f-a49).
Live-probed 2026-11-23 (Rule 15; OJS and OMP `main`, a scratch journal
and press, two runs each, the Journal editor or Press editor): the same
four entries on every review; on a free-form review the full PDF read
both comment blocks and the reviewer's name, the author-only one
"Reviewer: {letter}" (the reviewer's place among the submission's
assignments) and no editor block, and the author-only XML carried
`<anonymous/>`. On a review made with a review form the XML files list
each question with its answer; on a form whose only item is not
included in the message to author, the author-only XML has no
`custom-meta` for it and the author-only PDF no question, while the
full XML lists it with the answer (`generateXML()` and the template
skip `getIncluded()`-false elements when author-friendly). An XML
export of a review with an unanswered checkbox, radio or text item
writes PHP warnings to the server log ("Undefined array key …",
"foreach() argument must be of type array|object, null given", in
`PKPReviewController::generateXML()` at the checkbox and
radio/drop-down branches): 3 per press on a wizard submit left blank, 7
on a review with nothing saved; the file still downloads, and nothing
answered 500 or more. That holds for choice items that have options
(driven again 2026-11-27: the "Undefined array key …" warning for a
blank radio item, the file downloaded); a "Drop-down box" or "Radio
buttons" item saved with no options makes both XML exports answer 500
instead (finding A58, note f-a58). The form review PDFs are A55 and A56. Kept script
`shared/playwright/checks/U27/I27/i27.js`. Live
probe 2026-08-29 (OJS
scratch journal + OMP publicknowledge press, manager role; apps ojs
0471e029b9 / omp d34542e83, lib/pkp 13b621e42): window contents, dialog
and toast texts, the live row flips (Viewed on open, Complete on
mark-as-complete, surviving reload), rating persistence across
close/reopen, "Last modified by {name}" after a save, the stacked Modify
Review window, and the OMP absences — all as written in Rules 14a/14b.
ORCID row action guard bug: finding A1 (note f-a1). Test run 2026-09-12 (OMP, scenario 9, one run): the reviewer's Tasks
panel read "No Items" right after their own "Submit Review", before any
editor had opened the review — `PKPReviewerReviewStep3Form::execute()`
deletes the reviewer's REVIEW_ASSIGNMENT task on submit, and
`reviewConfirmed()`'s own delete of the same task then finds nothing left;
the clearing belongs to the reviewer's submit (*Reviewer's review*). Both
suites read the panel after "Mark as Complete" and find no "Review
pending.", which still holds. Claim check 2026-09-17 (OJS + OMP, scratch
contexts, Journal Manager and an assigned Section Editor or Series Editor;
apps at the pkp/pkp-lib#13338 pointers, lib/pkp `2dbdd585a6`; every fact
seen in at least two runs per app). Rule 14b: the dialog's two buttons; the
unsaved-changes "Warning" with "Yes" and "No" after typing, and the comment
as it was on reopening; the three-step "Upload" window, the file listed in
the view window after "Cancel" with no dialog, and its 'Revision "{file}"
was uploaded for file {N}.' log line under the editor's name; with a review
form, the form's title, the fixed line "The questions this journal asks
reviewers to answer." (`editor.review.reviewerForm.description.default`)
on both apps (finding OMP6) and the questions as fields, an empty required one refused
on screen with no request sent; a successful save shows no notice. Rule
14c: the window opened from the "Review Details" entry of an unanswered, an
accepted and a declined request, "Notified:" / "Confirmed:" / "Confirmed:",
both comment blocks "-", "No Items", {OJS} "Recommendation -", a star
saving with its toast, the row unchanged on close. Driven again
2026-11-16 after pkp/pkp-lib#13653 (pkp/ui-library#1036, pkp/pkp-lib#13664,
pkp/ui-library#1037, pkp/pkp-lib#13665, pkp/ojs#6010; pkp-lib `3ed5d1c3b3`,
ui-library `836c01b5`), two runs per app on a freshly reset copy of PKP's
default test dataset, OJS submission 12 and OMP submission 17, no review
form: on Paul Hudson's unanswered request and Julie Janssen's accepted one
both apps' footers showed "Mark as Complete" disabled beside "This review
is incomplete and cannot be marked as complete yet." (OJS too, where the
recommendation message stood before), the row and the stored assignment
unchanged, and each reviewer's list still offered "Respond to request" /
"Finish review", with nothing under "Completed". `useReviewDetails.js`
(`confirmBlockedMessage`) now answers `editor.review.confirmReview.incomplete`
for any assignment without `dateCompleted`, before the {OJS}
`missingRecommendation` check and the review-form check. Driven
2026-11-16 on scratch contexts (two runs per app): the declined, the
reminded, the re-sent and the review-form requests of both apps show the
same disabled button and message. Not driven after the change: where the
recommendation message still shows (the code: a completed review with no
recommendation, OJS only). The same day, Rules 14c, 14d and the log rows
of Side effects (OJS and OMP scratch contexts, the Journal editor or Press
editor and an assigned Section Editor or Series Editor, two runs per
app): a reviewer who accepted on screen and pressed "Save for Later" on
step 3 left the window reading "Request Accepted: …" over the draft's
"Declaration" ("I do not have any competing interests"), comment and {OJS}
"Recommendation Revisions Required", "Mark as Complete" disabled with the
incomplete message, and "Modify Review" opening with them preset; one
activity-log row per changed field under the editor's name, "The
following was modified in this review: Comments." / "…Reviewer
Recommendation." / "…Reviewer Competing Interests." / "…Review Form.":
{OJS} a recommendation saved alone, or with a comment typed and deleted,
left only "…Reviewer Recommendation."; a comment with a recommendation
left two rows; a review-form answer left "…Review Form." ({OJS} with
"…Reviewer Recommendation."); a save that changed nothing left none
(finding A53). No "has been accepted" line and no "Review accepted: …"
email for a reviewer submitted for, while a control reviewer's on-screen
accept sent one to the assigned Section Editor or Series Editor. Back
in the 2026-09-17 claim check, Rule 14d: after "Save Changes" on an
unanswered request the assignment the window refetches read
`dateConfirmed` = `dateCompleted` = the save's second and `step` 4 (before:
null, null, 1), the row and menu as written, the same for the Section
Editor; {OJS} with no "Recommendation" picked no request was sent, both
messages showed and "Save Changes" sat disabled until the select changed.
The reviewer's side, read the same day on both apps (it belongs to
*Reviewer's review*): absent from "Action Required by me", "Review
submitted on {date}" with "View" under "All assignments" and "Completed",
the review page on "4. Completion" with its discussions panel loaded, step
1 with no accept or decline and a disabled "Save and continue", step 3
holding the editor's text with "Save for Later" and "Submit Review"
disabled. Read on OMP only, on the shared lib/pkp path (no app override of
the controller): an accepted reviewer's `dateConfirmed` unchanged across
the save; a "Request Resent" row turning "Review Submitted" with "Cancel
Reviewer" and no "Log Response"; a save on an already submitted review
leaving both dates and `step` as they were; the mail catcher holding no
"Review accepted: …" message for the reviewer the editor submitted for,
and no message to that reviewer, while a control reviewer's on-screen
accept produced one to the assigned editor; the activity log with "has been
accepted" lines for the reviewers who accepted themselves and none for that
reviewer. Mechanism: the acceptance email, its email-log entry and
`SUBMISSION_LOG_REVIEW_ACCEPT` live in `ReviewerAction::confirmReview`,
which `editReview` never calls. The kept acceptance date was read from the
assignment's data that day, and on the row's "History" on 2026-09-29
(below).
The dated line (Rules 14a, 14c), since pkp/ui-library#987 with
pkp/pkp-lib#13346 (issue pkp/pkp-lib#13263): driven 2026-09-24 on OJS
at the PR head `26a5efcb74` (pkp-lib) / `ad0fdd33` (ui-library), before its merge, one scratch submission with one reviewer per
state. Invited: `Request Sent: 2026-09-24 06:10 AM`; made overdue by
"Edit", then "Send Reminder": `Reviewer Reminded: 2026-09-24 06:10 AM`;
declined: `Request Declined: 2026-09-24 06:10 AM`; accepted: `Request
Accepted: …`; submitted: `Review Submitted: …`; marked complete: `Review
Completed: …`; thanked with the email skipped: `Reviewer Thanked: …`;
marked complete, then "Revert Decision": `Review Submitted: …`. The
window's own fetch of the assignment carried `declined`, `considered`,
`dateConsidered`, `dateAcknowledged`, `dateNotified` and `dateReminded`,
and the line is drawn from it, not from the table's summary; no request
answered 400 or above and no console error was logged. Mechanism:
`ReviewDetailsInfo.vue` `latestActivity` takes the first non-empty entry
in the fixed order of Rule 14a, the thank only while `considered` is not
`REVIEW_ASSIGNMENT_UNCONSIDERED` (finding A33); before the change the
order was submitted, confirmed, reminded, notified, assigned (note
f-a29), so the "Notified:" / "Confirmed:" readings above are that
earlier wording. OMP carries the same component (its suite green that
day; the window's line not driven there). Two readings of Rule 14a follow
from that order and the stored data, read from the code on 2026-09-24 and
not driven: an accepted, then reminded reviewer reads "Request Accepted:
…" (accepted ranks above reminded), and after a second reminder the
"Reviewer Reminded" line carries the latest date, because the review
assignment has one `date_reminded` column, set by each reminder, manual
or automatic (note l).
Driven 2026-09-28 (OJS and OMP, two runs each; scratch contexts, one
with a "Competing Interests" policy and an active review form, one with
neither; the Editor and an assigned Section or Series Editor). "Reviewer
Files": a file the reviewer uploaded on step 3 of their wizard was listed
(number, name, date) on every read taken after the window's own files
request (`…/files/review/{assignmentId}?fileStages=5`) had answered, 44
of 44 openings; that request answered 0.17–0.72 s after the click, and
"No Items" was read only before it. "Download Review Form": the same four
entries on a free-form review, a form-based one, the declared-interests
one and a seeded free-form one.
Competing interests (Rules 2, 14a–14d, Settings), since ui-library
`19802b78` (pkp/ui-library#993) with pkp-lib `c4303c66af`
(pkp/pkp-lib#13394, issue pkp/pkp-lib#13282), which removed the
"Competing Interests" block ("No competing interests were disclosed.")
from `ReviewDetailsInfo.vue`: the answer is a form group of
`useReviewDetailsForm.js` (`addCompetingInterestsFields`, radio
`competingInterestOption`, rich text `competingInterests`), shown when
`isCompetingInterestsRequested` (the page config's `publicationSettings`,
`Context::isReviewCompetingInterestRequired()`) or the assignment's
`competingInterestsDeclared` is set; display mode prints
`editor.review.competingInterests.hasCompetingInterests` "I may have
competing interests" and hides the radio of an unanswered assignment
("Declaration" "-"). The PUT `…/review` carries `competingInterests` (""
for no interests) only once a radio is ticked; pkp-lib `46ac5ea933`
(pkp/pkp-lib#13388, issue pkp/pkp-lib#13291) refuses it with 422 when the
context has no policy and the assignment no answer, and refuses
`comments` on a review-form review; the window sends neither (read from
its own traffic, 2026-09-29: `reviewFormResponses` and never `comments`
on a form review, no `competingInterests` on a context without a
policy). A change logs `SUBMISSION_LOG_REVIEW_REVIEWER_COMPETING_INTERESTS_MODIFIED`.
Driven 2026-09-29 (OJS and OMP, two runs each; contexts with a policy,
without one, and with the policy emptied on screen mid-run; the Editor,
an assigned Section or Series Editor and an assigned Funding
Coordinator, and from the dashboard popover): the group sat between the
"Download Review Form" menu and "Reviewer Comments" (after the summary
block), read "I do not have any competing interests" for a review
answered so through the wizard and for a seeded `completed` one, "I may
have competing interests" with the statement for a declared one, and
"Declaration -" on an unanswered, an accepted and a declined request and
on a review an editor submitted without an answer; "No competing
interests were disclosed." showed in no window, and the context without a
policy showed no group in either window. "Modify Review": the reviewer's
answer preset, neither radio ticked on an unanswered request; a statement
saved showed in the view window and badged the row on the same page and
after a reload, and set back to "I do not have…" removed the badge; the
log row "…Reviewer Competing Interests." attributed to the Editor or the
Section Editor, its "View changes" as in finding A39; a radio change
alone asked the unsaved-changes "Warning" on leaving, and on a complete,
publicly shown review "Save changes to this review?". With the policy
emptied (the box saved empty, "Saved"), new reviewers' step 1 offered no
radios, reviews answered before kept their badge and group, and an
editor's changes to them saved (200). The History of a review an editor
submitted for the reviewer (Rule 14d), read on screen the same day:
"Request Accepted: {save time}" on an unanswered and a re-sent request
and on one carrying a required review form, the seeded acceptance time on
two accepted ones.
Driven 2026-11-27 (Rule 14b; OJS and OMP `main`, ojs `d37c63cc7c` / omp
`39fc76c2b`, lib/pkp `44b36bf802`, ui-library `0549a357`; a scratch
journal and a scratch press, two runs each, the Journal Manager or Press
Manager and the assigned Section Editor or Series Editor). Every OJS
"Modify Review" read "Submitted recommendation: Accept Submission", also
with that recommendation switched off; the OMP window held no
recommendation word. With the recommendation active the select was
preset to it and listed the journal's six active ones. At each level one
recommendation ("See Comments", "Resubmit Elsewhere") was unticked under
"Activate" on Settings › Workflow › Review › "Reviewer Recommendations",
with no page notice, while the edit window stayed open on the workflow
page: the select still listed it, and "Save Changes" with it chosen sent
the PUT `…/review`, answered 422 with `{"reviewerRecommendationId":["The
submitted reviewer recommendation ID is not a valid for this
Context."]}` (`api.submissions.reviews.422.invalidRecommendation`); the
notice, the field message and the summary showed as quoted in Rule 14b,
the window stayed open, the stored recommendation was unchanged and
"Save Changes" was disabled until the select changed. Another listed
choice then saved (200) and closed the window, and after a reload the
view window read it under "Last modified by {name}". Mechanism: the
window lists the `recommendations` the workflow page was given, filtered
to active ones (`useReviewDetailsForm.js`, `recommendationOptions`), and
the server's `EditReview` form request accepts an active recommendation
or the assignment's own (`Rule::exists` on `reviewer_recommendations`),
which is finding A59 (note f-a59). After another recommendation was
chosen, "Cancel" asked the "Warning" with "Yes" / "No", and "No" left
the window open with the choice kept; on OMP the same after typing.
Every control save closed the window with no notice on both apps (on OMP
the save sends `reviewerRecommendationId: null`, 200). Kept script
`shared/playwright/checks/U27/I27I/i27i.js` (`PARTS=modify`).

<a id="fn-j"></a>
**j** — `ThankReviewerForm` (template `thankReviewerForm.tpl`, AFFW-645):
mailable `ReviewAcknowledgement` (MAIL-034, key REVIEW_ACK), stamps
`dateAcknowledged` (status → Thanked), notices
`notification.reviewerThankedEmail` / `notification.reviewAcknowledged`
(skip variant). Revert: confirm dialog (AFFW-490/506; title
`editor.review.unconsiderReview` "Unconsider this Review", body
`…unconsiderReviewText`) → op `unconsiderReview` sets considered =
UNCONSIDERED (status falls back to Received, or Viewed when previously
thanked — `getStatus()` branch), logs `log.review.reviewUnconsidered`;
review content and note history untouched (handler comment). Live-probed
2026-08-02 (OJS): revert returned a "Complete" row to "Review Submitted"
and a "Reviewer Thanked" row to "Review Viewed", with no toast either way;
both thank notices verbatim, and the thank-you-mail / suppressed-mail
controls both passed. Claim check 2026-08-02: the same journey re-driven as
a Section Editor on OJS and on the OMP twin — both revert directions
identical; the OMP thank mail "Thank you for your review" arrived under the
acting editor's name. Test run 2026-09-12 (OJS and OMP, scenario 9, one run each): a second
"Mark as Complete" on the reverted, previously thanked row landed straight
on "Reviewer Thanked" (finding A27, note f-a27).

<a id="fn-k"></a>
**k** — Unassign/cancel (machinery reworked upstream by pkp/pkp-lib#13035,
folded on the 2026-08-27 upstream-rebase check): abstract `ClearReviewForm`
over `ReviewerNotifyActionForm`, concrete `UnassignReviewerForm` (before a
response; template `unassignReviewerForm.tpl`, AFFW-649/650; op unchanged)
and new `CancelReviewForm` (after one; op `updateCancelReview`, template
`reviewCancelForm.tpl`) — replacing the old single form whose submit label
switched on `dateConfirmed`. Execute unchanged: no
response → assignment DELETED; responded → flagged cancelled with date;
either way the reviewer's task row (NOTIF-019) is deleted, the notice mail
goes unless skipped — unassign sends `ReviewerUnassign` (MAIL-041), since
the rework on its own key REVIEWER_UNASSIGN (template installed by
migration `I12903_ReviewerUnassignEmailTemplate`, registered in ojs+omp
upgrade.xml) with a new email log event type REVIEWER_UNASSIGN
(0x40000010); cancel sends the new mailable `ReviewCancel`, which took over
key REVIEW_CANCEL with its subject changed to the one quoted in Side
effects — notices `notification.removedReviewer`/`.cancelledReviewer`, log
`log.review.reviewCleared`. Template chooser (the Unassign, Cancel,
Reinstate and Send Reminder dialogs alike): `ReviewerNotifyActionForm`
lists the action's default template plus its alternates (email-template
Collector `alternateTo`); a pick re-fetches the body via AJAX op
`fetchReviewerActionTemplateBody`, wired by the new JS handler
`ReviewerActionFormHandler` (replacing `ReviewReminderFormHandler` — the
once-stale committed `pkp.min.js` consequence is retired finding A20, note
f-a20). Discussions: `updateClearReview()`
calls `Repository::removeParticipantFromSubmissionTasks()` when the
reviewer holds no other active assignment on the submission
(pkp/pkp-lib#12359, 2026-02-19; *Tasks & discussions* note ac), which
takes them off every discussion and task of the submission; stage
assignments are untouched. Driven 2026-09-28 (OJS and OMP, two runs
each): on a round with three reviewers, each sharing a review-stage
discussion with the Editor, "Unassign Reviewer" on the invited one
("Reviewer removed.") and "Cancel Reviewer" on an accepted one
("Reviewer cancelled.", the row "Request Cancelled") left each of their
discussions' "Details" listing the Editor alone, on the same page and
after a reload; the untouched reviewer stayed on theirs. Reinstate: `ReinstateReviewerForm`
(AFFW-651) clears the cancelled flags, mail `ReviewerReinstate` (MAIL-039,
key REVIEW_REINSTATE), notice `notification.reinstatedReviewer`, log
`log.review.reviewReinstated`. Resend: `ResendRequestReviewerForm`
(AFFW-652; live-probed 2026-08-02 on a distinct-interval journal: each
picker arrives preset from its own interval, as at add time — the
once-recorded collapse is retired finding A9, note f-a9) clears declined,
sets
`requestResent`, nulls `dateConfirmed`, sets both dates; mail
`ReviewerResendRequest` (MAIL-040, key REVIEW_RESEND_REQUEST), notice
`notification.reviewerResendRequest`; status REQUEST_RESEND until the next
response; event log `log.review.reviewerResendRequest` (finding A37,
note f-a37). Log Response: side modal `WorkflowLogResponseModal.vue` (VUE-067,
AFFW-501/505) posting the log-response form (radio labels quoted in Fields
from `editor.review.logResponse.form.*`) to the reviews API `confirmReview`
op (API-032 rider) → `ReviewerAction::confirmReview` — acts only while
`dateConfirmed` is null; stamps the response, resets reminder bookkeeping,
sends the editor-side response acknowledgement mails owned by the
*Reviewer's review* feature, declines also void the one-click invitation.
Vue action guard `!reviewAssignment.dateConfirmed` (AFFW-501). Live-probed
2026-08-02 (OJS, OMP where noted): notices as quoted; after a resend the
row's menu again offered "Unassign Reviewer" and "Log Response"; the
unassigned reviewer's own dashboard lost the assignment (before/after, both
apps). Mail split re-probed 2026-08-27 (OMP, full
unassign→cancel→reinstate flow with the minified bundle off — note f-a20):
cancel subject received verbatim `Your review for "{title}" has been
cancelled` (previously "Request for Review Cancelled") and reinstate
subject "Can you still review something for {journal}?"; the unassign
subject `Your reviewer assignment for "{title}" has been removed` stands on
the installed template, its wording verified identical in ojs and omp
locale/en/emails.po. Log
Response (both apps): accept → "Request Accepted", decline → "Request
Declined", no mail to the reviewer, and the assigned editors received the
same response mails a real reviewer click sends, From set to the reviewer's
address. Test run 2026-09-12 (OJS and OMP, scenario 11): the unassigned
reviewer's message arrived under the cancel subject with the unassign body
(finding A26, note f-a26), and on the press with its `{$journalName}`
uncompiled (finding OMP3, note f-omp3; retired 2026-11-09).

<a id="fn-l"></a>
**l** — Email: `EmailReviewerForm` (template `emailReviewerForm.tpl`,
AFFW-653; subject/body validators `email.subjectRequired`/
`email.bodyRequired`, but live-probed 2026-08-02 on OJS and OMP only the
subject's error renders — as "This field is required." — and a subject-only
submit sends with an empty body, finding A13; "To" shows the reviewer's
name — the earlier username reading came from throwaway accounts whose name
equals their username (claim check 2026-08-02, seeded "Paul Reviewer");
submit button "Send Email"), plain mailable from/reply-to the acting
editor, email-logged. History: op `reviewHistory` → `workflow/reviewHistory.tpl`
(AFFW-498/708) listing the dated milestones quoted in Rule 21, sorted by
date, blanks skipped. Label keys until pkp/pkp-lib#13346:
`common.assigned/notified/reminder/confirm|declined/completed/acknowledged`,
shown "{date} {label}"; since it, `editor.review.*` keys
(`editor.review.reviewerReminded`, `editor.review.reviewerThanked`, …)
shown "{label}{semicolon} {date}", "Assigned" dropped, "Review Completed"
reading `dateConsidered` and "Reviewer Thanked" `dateAcknowledged` only
while `considered` is not `REVIEW_ASSIGNMENT_UNCONSIDERED` (finding A35).
PHP's stable sort over an array built in lifecycle order keeps equal
timestamps as Accepted, Submitted, Completed, Thanked. Gossip: op guarded by
`Repo::user()->canCurrentUserGossip()` — viewer must hold manager, site
admin or sub-editor in the context, target must hold a reviewer role, never
self; assistants additionally lack the op in the role map (note a); form
`ReviewerGossipForm` (template `reviewerGossipForm.tpl`, AFFW-654) reads and
writes the user-level gossip field (finding A4). Login As: row entry on
`canLoginAs` (AFFW row action; the flag and flow are
[→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate));
confirm text `grid.user.confirmLogInAs`. Live-probed 2026-08-02 (OJS +
OMP): History opens as a side modal titled "History"; milestones observed
verbatim "Assigned · Notified · Confirm · Completed · Acknowledged", dated
"YYYY-MM-DD hh:mm AM/PM", blanks omitted (the bare-verb "Confirm" is as
shipped). The row-menu entry is labeled "Editorial Notes" — the internal
name "gossip" never appears on screen; the window's guidance text is quoted
in Fields, and a note written on one submission was read back verbatim from
another (finding A4). Driven 2026-09-24 on OJS at the PR head `26a5efcb74` (pkp-lib) / `ad0fdd33` (ui-library), before its merge (Rule 21):
each line reads "{Label}: {date and time}" with the label bold, e.g.
`Request Sent: 2026-09-24 06:10 AM`; per state, invited `Request Sent`;
reminded `Request Sent`, `Reviewer Reminded`; declined `Request Sent`,
`Request Declined`; accepted `Request Sent`, `Request Accepted`; submitted
adds `Review Submitted`; marked complete adds `Review Completed`; thanked
adds `Reviewer Thanked`; marked complete, then reverted, ends at `Review
Submitted`. No "Assigned" line. Both suites asserted the scenario 7 and 9
labels green the same day (OJS and OMP). A second reminder was read from
the code on 2026-09-24, not driven with two reminders: the review
assignment has one `date_reminded` column, which the manual reminder
(`ReviewReminderForm`) and the automatic one (`jobs/email/ReviewReminder`)
each set to the current date, so History's one "Reviewer Reminded" line
carries the latest reminder's date.

<a id="fn-m"></a>
**m** — Add-reviewer side effects: task NOTIFICATION_TYPE_REVIEW_ASSIGNMENT
(NOTIF-019, task level, text `notification.type.reviewAssignment` "Review
pending.", linking to the reviewer's submission page); request mail
round 1 `ReviewRequest` (MAIL-044, key REVIEW_REQUEST), later rounds
`ReviewRequestSubsequent` (MAIL-045, key REVIEW_REQUEST_SUBSEQUENT), sender
= acting editor, body = the edited personal message; with
`reviewerAccessKeysEnabled` a `ReviewerAccessInvite` invitation is created
and its one-click URL substituted into the mail (invitation lifecycle
[→ user invitations](U06-user-invitations.md#invitation-states); the landing is
the *Reviewer's review* feature). Event log `log.review.reviewerAssigned`;
email log records the request (the request/subsequent event-type switch
compares the round number against an unrelated status constant that happens
to equal 1 — behaviorally correct today, footnote-only). Suggestion
approval: after any successful add, a pending suggestion matching the
reviewer's email (or the one the window was opened from) is marked approved
with reviewer attached — the panel is the *Reviewer suggestions* feature.
Live-probed 2026-08-02 (OJS + OMP): success notices verbatim, skip-email
suppressed the mail (positive and negative controls), sender = the acting
editor; request subjects "Invitation to review" (OJS) / "Manuscript Review
Request" (OMP), and "Request to review a revised submission" with the
reconsider wording for the subsequent-round template. Claim check
2026-08-02: a UI-added reviewer's own Tasks list showed "Review pending."
with the submission title (OMP). Test run 2026-09-12 (OJS and OMP, scenario 1): the skip-email notice
reads the full sentence "{name} was assigned to review this submission and
was not sent an email notification." (`notification.addedReviewerNoEmail`);
the shorter quote the spec once carried never appears.

<a id="fn-n"></a>
**n** — Settings inventory (config surfaces owned elsewhere): context data
`defaultReviewMode`, `numWeeksPerResponse`, `numWeeksPerReview`,
`numDaysBefore/AfterReviewResponseReminderDue`,
`numDaysBefore/AfterReviewSubmitReminderDue`, `reviewerAccessKeysEnabled`,
default public visibility, review forms + section default
(`section.reviewFormId`), `reviewerSuggestionEnabled`, `competingInterests`
(the "Competing Interests" policy text; empty at install, seed-facts.md).

<a id="fn-o"></a>
**o** — OMP parameterization: `APP\controllers\grid\users\reviewer\
ReviewerGridHandler` (omp-main) is an empty subclass (GRID-098);
`workflowConfigEditorialOMP.js` mounts ReviewerManager on the internal stage
(no `recommendations` prop) and inherits the OJS external-review block
through the config deep-merge. Stage split: reviewer groups are fetched per
stage (`getUserGroupsByStage`), and the seeded press assigns the Internal
Reviewer group to Internal Review and External Reviewer to External Review;
file grants use the internal-review file stage on the internal stage. The
recommendation absence: OMP's dashboard passes no recommendation roster,
and `Application::hasCustomizableReviewerRecommendation()` returns `false`
in OMP against OJS's `true` — since the 2026-08-29 rework that flag (with
the `isOJS()` completeness-gate guard) is what keeps every recommendation
block and the Mark-as-Complete gate out of the Vue Review Details windows
(note f-omp1; the legacy template overrides AFFW-664/665 are retired with
the read window, note i).
Live-probed 2026-08-02: the stage split held for the searched roster —
positive and negative name searches on both stages, and the underlying
reviewers listing filtered per stage — while the window's opening list
showed both groups on either stage (finding OMP2, note f-omp2); the OMP
read-review window rendered no recommendation control, re-verified
2026-08-29 on the reworked windows.

<a id="fn-p"></a>
**p** — OPS absence, install facts: the preprint server's stage roster is
Production only and it seeds no reviewer user groups (glossary roles table:
no reviewer keys in the OPS group roster); no workflow config block mounts a
ReviewerManager; the OPS `vocabs` API entry point mounts only the generic
vocabulary controller, not the reviewer-interests one (API-048). The
review-stage absence itself is owned by *Review stage & rounds* (its
scenario 14); scenario 15 here probes only the reviewer-specific surfaces.
Live-probed 2026-08-02: no Reviewers panel anywhere on a preprint's
workflow (stage tree: Production only), no Reviewer role in the Roles list,
a "Reviewer" role filter returning zero users, with Production's own
controls rendering as the positive control. One install nuance: the generic
"Create New Role" permission-level list still offers "Reviewer" — an
application-level enum; no reviewer group is seeded and none is reachable.

<a id="fn-s"></a>
**s** — Scenario seeding. The seeded journal or press is `publicknowledge`;
roster accounts sign in with the username doubled as the password:
`editor.diana` is the Editor, `manager.maya` the Journal Manager,
`assistant.rita` the Funding Coordinator, `author.alex` the Author, and
`reviewer.julia`, `reviewer.paul`, `reviewer.amara` and `reviewer.adam` the
Reviewers (OMP splits julia/paul as External and amara/adam as Internal
Reviewers). Submissions are scratch, built through `POST
scenarios/submission` (scenarios.md) with `decisions:
['sendExternalReview']` (OMP: `['skipInternalReview']` with
`reviewRounds[].stage: 'external'`) for a submission in Round 1 and
`reviewRounds[].reviewers[]` for the reviewer state (`invited`, `accepted`,
`declined`, `completed`); the seed carries no files, so review files are
uploaded through the round's Files for Review panel first; a reviewer
named in the seed leaves the Add Reviewer search, so a scenario that adds
through the screen keeps a spare reviewer out of the seed. Scratch journals
come from `POST scenarios/context` with throwaway `users[]` (role keys
`manager`, `editor`, `author`, `externalReviewer`, `funding`); the mail catcher is
Mailpit, read by the recipient's address and, for a roster reviewer,
scoped by the scratch submission's title. Overdue rows are produced with a
passed due date rather than waited for. Per scenario: 1 seeds no reviewer
and adds two roster reviewers on screen; `editor.diana` manages the journal
and the roster reviewers hold roles in it alone, so their rows offer
"Login As" ([→ who may impersonate whom](U01-login-and-sessions.md#who-may-impersonate),
read on the same journal's Reviewers table in that spec's scenario 8), and
no account on the test install holds an authenticated ORCID iD (note
f-a1), so no row offers "Send Review To ORCID". 2: a scratch journal with a
throwaway `manager`, an `author`, a user holding `['externalReviewer',
'manager']`, a second `externalReviewer` seeded `invited`, and thirty more
throwaway `externalReviewer` accounts never assigned, so the opening list
pages and one of them is the entry read. 3: a scratch
journal; the fresh address is a throwaway mailbox never used before. 4: a
scratch journal with a throwaway `author` to enroll and an
`externalReviewer` for the control. 5: a scratch journal (OMP: press)
with a throwaway `editor` (OMP: a throwaway `manager`), an `author` who
submits, and a throwaway `externalReviewer` kept out of the round's seed;
the seed carries no files, so nothing is uploaded. The inverted-date
refusal's notice is a form-error notice the app hands to whichever of the
signed-in account's pages loads next, so on the seeded journal a parallel
test signed in as the same roster editor can take it before the scenario
looks. 6: a scratch
journal with a throwaway `externalReviewer` seeded
`invited`, two files uploaded to the round before the edit; the files are
read on the reviewer's step 1, which lists them before any answer while
"Restrict File Access" is off, the scratch journal's install default
(seed-facts.md; *Reviewer's review*, its Rule 7). 7: a scratch
journal with three throwaway reviewers, two seeded `invited` and one
`accepted`; one invited reviewer is given a past response date through
the Edit window (the screen's only route to backdating, finding A17), and
the accepted one past response and review dates the same way. 8: a
roster reviewer seeded `invited`. 9: a
scratch journal with `reviewForms[]` holding one active form, a throwaway
reviewer seeded `accepted` who submits the review on their own screen with
both comment blocks, and a second throwaway reviewer seeded `invited`
without a review form, whose request's Review Details is opened. 10: a
scratch journal with `reviewForms[]` holding one active form of two
`smalltextfield` elements, the second `included: false`, and two
throwaway `externalReviewer` accounts seeded `accepted`, each submitting
the review on their own screen: the first without a review form, filling
both comment blocks (a review seeded `completed` with `comments` carries
the "For author and editor" block only, and no seed key sets the
editor-only one), the second with `reviewForm` naming the form, answering
both questions (a review seeded `completed` on a form saves no answers,
finding A56). 16: on a press, a roster reviewer seeded `completed` with
`comments`; on a journal, a scratch journal, because the Journal Manager
switches off one of its recommendations, a setting every test on
`publicknowledge` shares: a throwaway `manager`, `editor`, `author` and
`externalReviewer`, the reviewer seeded `accepted` and submitting the
review on their own screen with both comment blocks and "Accept
Submission", the default recommendation (a review seeded `completed`
carries the "For author and editor" block only, as in 10), and the
Journal Manager signed in in a second browser context beside the
Editor's, after the Editor's workflow page has loaded. 11: a
scratch journal with two throwaway reviewers, one seeded `invited`, the
other holding `['externalReviewer', 'funding']`, seeded `accepted` and
assigned to the stage through `participants[]` as `funding`. 12: a roster
reviewer seeded `declined`. 13: a monograph seeded `decisions:
['sendInternalReview']` with `reviewRounds[].stage: 'internal'`; "Send to
External Review" recorded on screen. 14: 9's end state, plus a second reviewer seeded `completed` (the
unread review opened from the dashboard); the press control
on a monograph with a `completed` reviewer. 15: any seeded preprint. 17:
`author.alex` submits, `reviewer.julia` seeded `invited`. 18:
`assistant.rita` assigned through `participants[]` as `funding`,
`reviewer.julia` seeded `invited`, `reviewer.paul` kept out of the seed
as the second Reviewer the Coordinator adds from the opening list. 19: `reviewer.julia` seeded `completed`
on Round 1, "Mark as Complete" pressed in her Review Details window and
"Create New Review Round" recorded on screen (the wizard belongs to
*Review stage & rounds*); `reviewer.paul` is the never-assigned control.
20: a scratch journal created with the `review` passthrough
(`numWeeksPerResponse: 1`, `numWeeksPerReview: 2`, `defaultReviewMode:
'open'`, `defaultReviewPublicVisibility: true`; scenarios.md "Configuring
a scratch context") and a throwaway `externalReviewer` kept out of the
round's seed; the control is a scratch submission on `publicknowledge`
with a spare roster reviewer, the seeded journal being at the install
defaults (seed-facts.md: both deadlines 4 weeks, "Anonymous
Reviewer/Anonymous Author", "Publicly Show Reviewer Comments" off).
21: a scratch journal (OMP: press) created with the `review` passthrough
setting `competingInterests` to a policy text, a throwaway
`externalReviewer` seeded `completed` (which records the "I do not have
any competing interests" answer, scenarios.md `reviewRounds[]`), a
second and a third seeded `invited` (the third for the bullet of each app
that submits a review for the reviewer), and a fourth seeded `invited`
who signs in, accepts on step 1 with "I do not have any competing
interests", types the comment on step 3, {OJS} picks a recommendation, and
presses "Save for Later" (the wizard is *Reviewer's review*; no scenario
key seeds a draft); the policy is emptied on screen in "Reviewer
Guidance" (the screen is *Review setup & review forms*).
Claim check 2026-08-02: scenario 1 driven end-to-end as a Section
Editor (previously covered by other roles); scenarios 8–14 re-driven as a
Section Editor on OJS with OMP twins for 9, 13 and 14; scenario 15 stands
on the earlier OPS probe of the same date. Upstream-sync probe 2026-08-29
(modify-reviews rework; OJS scratch journal + OMP publicknowledge press,
manager role): scenarios 9, 10 and 14 re-driven on the reworked Review
Details windows, and scenario 16 driven end-to-end on both apps. Test run 2026-09-12 (OJS and OMP): scenario 2's own-row read was
dropped, because the manager-reviewer opening the editorial dashboard met
"You don't currently have access to that stage of the workflow." with no
panel on both apps (the reviewing-manager finding of *Workflow screen &
stage access*, its A4); scenario 9's "Thank without email" runs on the
second reviewer after their own accept and submit (the OMP suite; the OJS
suite leaves that bullet undriven, since its earlier shape on the reverted
row met finding A27); scenario 11 reads the removal notice by recipient
and title (OJS) or body (OMP), never by subject (finding A26). Test run
2026-09-13 (OJS and OMP): scenario 2's never-assigned entry is read after
"Reviews completed" is cleared on the OMP suite, while the OJS suite still
searches with the slider enabled (finding A28, note f-a28); neither
asserts the "{N} active" badge either way (note c). Claim check 2026-09-17
(OJS and OMP, after pkp/pkp-lib#13338): scenario 16 re-driven as a scratch
journal's Journal Manager on a review submitted through the reviewer's own
screens with both comment blocks, a file and {OJS} "Revisions Required";
every bullet held, "Cancel" with nothing typed asking nothing, and "View
changes" sitting behind the log row's "Settings" arrow. Test run
2026-11-12 (OJS and OMP): scenario 5 runs on the scratch journal (press)
above rather than with `editor.diana` on `publicknowledge`, and every
bullet held there. Test run 2026-11-23 (OJS and OMP): scenario 10 runs on
the scratch journal (press) above, its first reviewer submitting through
their own screens with both comment blocks, the second on the two-question
form; the first review's window showed both blocks, both of its PDF files
and both of the second review's XML files downloaded, and every bullet
held on both apps. Test run 2026-11-27 (OJS): scenario 16 runs on the
scratch journal above, its reviewer submitting through their own screens
with both comment blocks and "Accept Submission"; the refused save, the
saved edit and the "For editor" comment's missing edit control showed as
the scenario reads, and every bullet held.

<a id="fn-a1"></a>
**f-a1** — `useReviewerManagerConfig.js::getItemActions`: the guard reads
`reviewAssignment.reviewerHasOrcid && pkp.const.
REVIEW_ASSIGNMENT_STATUS_COMPLETE` — the second operand is the constant
itself (truthy, value 8), not a comparison with `statusId`, so only the
ORCID half gates. `reviewerHasOrcid` requires `orcidIsVerified` on the
reviewer account (note a). The deposit endpoint itself
(`reviews/…/sendToOrcid`) was not exercised. Live check 2026-08-02 (OJS,
three states including "Complete"): with no reviewer holding an ORCID, the
entry appeared in no menu — the with-ORCID display stays code-based. Claim
check 2026-08-02: the guard re-read verbatim at the same site
(`useReviewerManagerConfig.js:385–388`, constant compare, always truthy)
and the deposit call re-confirmed in the confirm path
(`PKPReviewerGridHandler::reviewConfirmed` → `SendReviewToOrcid`,
PKPReviewerGridHandler.php:818); attaching an iD still needs the external
OAuth flow no screen here provides. Settling observation unchanged.
Issue report: [pkp-e2e#684](https://github.com/jardakotesovec/pkp-e2e/issues/684) ([docs/issues/U27-A1-send-review-to-orcid-offered-before-complete.md](../issues/U27-A1-send-review-to-orcid-offered-before-complete.md)).

<a id="fn-a2"></a>
**f-a2** — `getCellStatusItems`, case REQUEST_RESEND: `message:
t('editor.review.responseDue', {date: formatShortDate(reviewAssignment.
dateDue)})` — the label key is response-due, the value passed is `dateDue`
(the review deadline); every other state pairs the label with its own date.
Live-confirmed 2026-08-02 (OJS): with response due 2026-08-20 and review
due 2026-09-10 set in the Resend window, the resent row's cell read
"Response due: 2026-09-10". Re-driven in the claim check (2026-08-02, as a
Section Editor) with a second distinct pair — response +10 days / review
+20 days — and the cell again printed the review date under the
response-due label.
Issue report: [pkp-e2e#681](https://github.com/jardakotesovec/pkp-e2e/issues/681) ([docs/issues/U27-A2-request-resent-row-shows-review-deadline.md](../issues/U27-A2-request-resent-row-shows-review-deadline.md)).

<a id="fn-a3"></a>
**f-a3** — Disproof live-probed 2026-08-02 (claim check, OJS): a throwaway
account holding ONLY the site-level administrator group opened the workflow
URL and was refused with the Error dialog "The current role does not have
access to this operation." — no Workflow heading rendered; positive
control: the same account rendered the full Administration page.
Methodology note, worth keeping: the seeded `admin` account is enrolled as
Journal Manager in every journal of this install (its user-group rows
include each journal's manager group), so the earlier "site admin was
offered both links and completed an add" observations — made with `admin` —
were observations of a Journal Manager. The handler's role map does admit
ROLE_ID_SITE_ADMIN to `createReviewer`/`enrollReviewer`, but the
stage-access policy stops a role-less site admin before any panel op is
reachable.

<a id="fn-a4"></a>
**f-a4** — `ReviewerGossipForm::execute()` writes `User::setGossip()` — a
field of the user record, no submission or assignment key. The reviewer
search list serves the same field per user (`gossipLabel`, note c), which is
also why the search shows it identically everywhere. Live-probed 2026-08-02
(OJS): a note saved on one submission's row was read back verbatim from
another submission's row for the same reviewer, and read-only in the search
expander; the window's guidance text is quoted in the entry and was
re-observed verbatim as a Section Editor in the claim check (2026-08-02;
the cross-submission overwrite was not re-driven).

<a id="fn-a5"></a>
**f-a5** — `AdvancedSearchReviewerForm::getEmailTemplates()`: the alternate
loop tests `isTemplateAccessibleToUser($user, $subsequentTemplate, …)` for
every `$alternateTemplate`; the base-class loop for the first-round template
(`ReviewerForm::getEmailTemplates()`) correctly tests each alternate.
Re-verified in the claim check (2026-08-02): both loops re-read, the wrong
variable still in place. The chooser's always-rendering is the separate
finding A19 (note f-a19). Update 2026-08-25 (rebase check): the pkp/pkp-lib
#10403 revert deletes `isTemplateAccessibleToUser()` and both loops' access
filtering entirely — the alternates are now appended unconditionally in
`ReviewerForm::getEmailTemplates()` and `AdvancedSearchReviewerForm`; A5
retired as moot.

<a id="fn-a6"></a>
**f-a6** — `Schema::getPropertyReviewAssignments()` skips rows with
declined/cancelled set unless `canSeeAllReviewAssignments()` grants
manager/sub-editor/site-admin at the assignment's stage (note a). The
legacy grid ops still authorize assistants for `reinstateReviewer` etc., but
the Vue table is the only current surface and it never receives the rows.
Live-probed 2026-08-02 (OJS + OMP): the manager control saw active,
declined and cancelled rows; the assistant-level participant's table showed
only the active row, and its row menu lacked "Login As" and "Editorial
Notes".
Re-walked 2026-11-25 on PKP's default dataset, `main` and `stable-3_5_0`,
OJS and OMP, with a Funding coordinator: `dbarnes` saw "Request
Cancelled" and "Request Declined" rows, the Funding coordinator "No
Items"; with the role added to `canSeeAllReviewAssignments()` she saw
both rows with "More Actions" and the author's view stayed the same.
3.4 and 3.3 (code): `PKPReviewerGridHandler::loadData()` lists every
assignment, and the constructor authorizes `ROLE_ID_ASSISTANT`. Kept
check `shared/playwright/checks/sync/pkp-lib-10076/walk.js`, fix
`fix.diff` in the same folder. Tracked in ci-triage "Open regressions".
Issue report: [pkp-e2e#1150](https://github.com/jardakotesovec/pkp-e2e/issues/1150) ([docs/issues/2026-11-25-pkp-lib-10076.md](../issues/2026-11-25-pkp-lib-10076.md)).

<a id="fn-a7"></a>
**f-a7** — Live-probed 2026-08-02 (OJS + OMP): every fresh invitation's
status cell rendered the title alone; the response due date was set and
visible in the Edit window. An earlier code reading placed the
`editor.review.responseDue` sub-line here (note b); the live cell never
shows it.
Issue report: [pkp-e2e#680](https://github.com/jardakotesovec/pkp-e2e/issues/680) ([docs/issues/U27-A7-request-sent-row-no-response-due.md](../issues/U27-A7-request-sent-row-no-response-due.md)).

<a id="fn-a8"></a>
**f-a8** — Originally live-probed 2026-08-02 (OJS + OMP): review date set
before the response date, submit — no toast and no inline error read, the
window open and no row. Retired on the claim check of 2026-10-05 (OJS and
OMP, `main` ojs `ff004d0973` / omp `3b0ecf794` and `stable-3_5_0` ojs
`c1cee76b95` / omp `9c5e24246`, as a scratch Journal/Press Manager and as
a participating Section/Series Editor, two runs each): "Add Reviewer"
(`update-reviewer`), "Edit" (`update-review`) and "Resend Review Request"
(`update-resend-request-reviewer`) each answered 200 with `status: false`,
and the page notice "There was an error adding the reviewer as review due
date must be equal or greater than responde due date." appeared 2–29 ms
after the answer, read again on the settled screen; the window stayed
open, no review_assignments row was added and an edited row's stored
dates did not change. Equal dates then saved in all three windows. A walk
of 2026-10-03 (OJS and OMP, main and 3.5) had seen the same notice. The 2026-08-02 read most likely came after the notice
had gone.

<a id="fn-a9"></a>
**f-a9** — Disproof live-probed 2026-08-02 (claim check; OJS scratch
journal with intervals set to 2/6 weeks): the Resend pickers arrived preset
response +2 weeks and review +6 weeks — each from its own interval, exactly
as a new request's (note f). Code agrees: `ResendRequestReviewerForm` takes
its defaults from the same due-dates trait as the Add form. Recorded so the
entry doesn't come back: the original observation ran where the two
intervals were equal, making "both preset to the response interval"
indistinguishable from correct behavior.

<a id="fn-a12"></a>
**f-a12** — Live-probed 2026-08-02 (OJS; shared forms): the
assignment-changed email type appears neither in the profile's notification
settings roster nor on the unsubscribe page the email's footer links to.
Re-driven in the claim check (2026-08-02) by fetching the actual
unsubscribe link out of a live change notice: the page lists eleven email
types (issues, submissions, discussions, announcements, tasks, statistics)
— the changed-assignment type absent. The suppression guard itself: note g.
Issue report: [pkp-e2e#699](https://github.com/jardakotesovec/pkp-e2e/issues/699) ([docs/issues/U27-A12-review-change-email-unsubscribe-ignored.md](../issues/U27-A12-review-change-email-unsubscribe-ignored.md)).

<a id="fn-a13"></a>
**f-a13** — Live-probed 2026-08-02 (OJS + OMP; the OMP subject-only send
was the claim check's, delivered with an empty body): a subject-only submit
delivered a
mail with an empty body on both apps; a both-empty submit showed "This
field is
required." under Subject only — the body's error node never renders
(note l).
Issue report: [pkp-e2e#728](https://github.com/jardakotesovec/pkp-e2e/issues/728) ([docs/issues/U27-A13-email-reviewer-sends-empty-body.md](../issues/U27-A13-email-reviewer-sends-empty-body.md)).

<a id="fn-a14"></a>
**f-a14** — Disproof live-probed 2026-08-02 (claim check; OJS, the sequence
driven in both orders): zero "This field is required." messages before or
after picking a user; submitting with the field empty produced the generic
message, picking a user then cleared it, and the subsequent submit
succeeded (row "Request Sent"). The earlier observation's screen state
matches the empty-submit-then-pick order — the post-submit message was read
as a post-pick one.

<a id="fn-a15"></a>
**f-a15** — Settled 2026-08-02 (claim check, OJS; the entry's own recipe
run exactly): reminder sent → History read "Assigned / Notified / Reminder"
(the stamp verbatim "2026-08-02 01:53 PM Reminder" on the same-day probe);
an acceptance logged on the same row → History read "Assigned / Notified /
Confirm" — the Reminder milestone gone and the reminder stamp cleared.
The two earlier conflicting observations are both explained: one read
History before the response, one after. Mechanism: the response path resets
both reminder fields (note h), erasing the line. Since pkp/pkp-lib#13346
(driven 2026-09-24 on OJS at the PR head `26a5efcb74` (pkp-lib) / `ad0fdd33` (ui-library), before its merge) the line reads
`Reviewer Reminded: {date and time}`; the reset that erases it is
untouched by that change (code-read, not re-driven after a response).
Issue report: [pkp-e2e#682](https://github.com/jardakotesovec/pkp-e2e/issues/682) ([docs/issues/U27-A15-reviewer-response-erases-reminder-history.md](../issues/U27-A15-reviewer-response-erases-reminder-history.md)).

<a id="fn-a16"></a>
**f-a16** — Rescoped by the claim check, live-probed 2026-08-02 (OJS + OMP;
the Add, Edit and Resend windows share the picker widget): a date typed in
the field's own Y-m-d format synced to the hidden field while typing,
survived save and reopen, and appeared in downstream mails (typed
2026-10-11, end-to-end); input in another format — typed 10/20/2026 — left
the visible field showing "10202026" while the hidden field silently kept
the prior value, which was what the form submitted. The earlier
"calendar picks only" reading was over-broad; the wrong-format half of the
symptom stands. Re-driven 2026-09-28 (Edit window; OJS and OMP, two runs
each; the Editor and an assigned Section or Series Editor): a date typed
from the keyboard as YYYY-MM-DD saved, read back on the row ("Review due:
{date}") and in "Edit" on the same page and after a reload, and reached
the change notice ("*Submit Review By:* {date}"); typed as MM/DD/YYYY it
showed "11122026" and kept the old date (the save answered 200, nothing
sent). A date set with a script's `fill()` behaves like the wrong format,
which is how an earlier "typed dates are not saved" reading arose.
Walked 2026-10-01 (OJS and OMP, `main` and `stable-3_5_0`, `dbarnes` on
Julie Janssen's row of the dataset's submission 12, on OMP 17, both dates
2026-10-30): "2030-02-30" typed key by key into the Edit window's "Review
Due Date" and "OK" closed the window with no message (the save answered
200); "Edit" opened again read 2030-02-03, "Response Due Date" unchanged.
On `main` (OJS and OMP) the reviewer's change notice ("Your review
assignment has been changed for {journal}") read "Submit Review By:
2030-02-03"; the 3.5 walk did not read the mail. The hidden
field holds the last text that read as a date while the keys were typed
(jQuery UI's `_doKeyUp` updates the `altField` only on a parse), and
`FormHandler.prototype.submitHandler_` checks only an emptied box. By the
code, not walked: the same for "Response Due Date" and the Resend
window's pickers. Kept script:
`shared/playwright/checks/issues/impossible-typed-date-saved-wrong/walk.js`.
Issue report: [pkp-e2e#230](https://github.com/jardakotesovec/pkp-e2e/issues/230) ([docs/issues/U13-OJS8-impossible-typed-date-saved-wrong.md](../issues/U13-OJS8-impossible-typed-date-saved-wrong.md)).

<a id="fn-a17"></a>
**f-a17** — Live-probed 2026-08-02 (OJS + OMP): past response and review
due dates saved through the Edit window with no warning — the probes'
overdue rows were produced exactly this way; only the review-after-response
comparison guards the pair (note f).

<a id="fn-a18"></a>
**f-a18** — Live-probed 2026-08-02 (claim check; OJS + OMP, once per app on
scratch submissions, the letter cleared through the screen): the form's
POST returned HTTP 500 with an empty body and nothing surfaced — no error,
no toast, no error page; after reload the panel showed the reviewer at
"Request Sent" with a fully functional row menu, and the mail catcher held
zero request mails for the probe's tag (positive control: a normal add
delivered "Invitation to review"). Mechanism lean: the assignment row is
written before the mailable is composed; the empty body throws during mail
composition, after the DB writes, outside any transaction. The empty
letter without a clearing (measured 2026-09-28, OJS and OMP, two runs
each, with and without an active review form): "Select Reviewer" copies
the template into the letter's TinyMCE client-side, and a press before
that editor has initialised, 60–177 ms after the search box shows, leaves
the letter empty for good; a press after it filled the letter 8 times of
8 per app. No person presses that fast.
The issue report's walk (2026-10-03, OJS and OMP, `main` and
`stable-3_5_0`, PKP's default test dataset) found the reviewer's mailbox
holding the request email with an empty body (HTML `" \r\n"`, no text
part); the 2026-08-02 read of zero request mails is superseded.
Issue report: [pkp-e2e#685](https://github.com/jardakotesovec/pkp-e2e/issues/685) ([docs/issues/U27-A18-emptied-request-letter-half-adds-reviewer.md](../issues/U27-A18-emptied-request-letter-half-adds-reviewer.md)).

<a id="fn-a19"></a>
**f-a19** — Live-probed 2026-08-02 (claim check; OJS with two acting roles
and OMP, baseline contexts DB-checked to hold zero alternates of the
request template): the chooser section and its one-option select ("Review
Request") rendered on every baseline add. Mechanism:
`AdvancedSearchReviewerForm::getEmailTemplates()` appends the
subsequent-round request template unconditionally on every round, so the
count-based chooser gate (note d) always passes; the subsequent entry then
drops out of the rendered select, leaving a single visible option. Adjacent
to finding A5, retired 2026-08-25 — no alternate access check remains
(note f-a5); the unconditional append this note describes is unchanged.
Issue report: [pkp-e2e#722](https://github.com/jardakotesovec/pkp-e2e/issues/722) ([docs/issues/U27-A19-reviewer-template-chooser-nothing-to-choose.md](../issues/U27-A19-reviewer-template-chooser-nothing-to-choose.md)).

<a id="fn-a20"></a>
**f-a20** — Live-probed 2026-08-27 (OMP, fresh reset, `enable_minified =
On` — the apps' production default and the test config): the Unassign and
Send Reminder dialogs rendered without their TinyMCE message iframe — the
editor never initializes. Cause verified in all three apps' checkouts
(lib/pkp 774240665; ojs 014c084231, omp d0226ccac, ops 5b7157a984):
`registry/minifiedScripts.txt` now lists `ReviewerActionFormHandler.js`,
but the committed `js/pkp.min.js` was not recompiled — the compiled bundle
contains zero occurrences of `ReviewerActionFormHandler` (control: the
retired `ReviewReminderFormHandler` string still appears in it), so
`$.pkp.controllers.grid.users.reviewer.form.ReviewerActionFormHandler` is
undefined at attach time. With `enable_minified = Off` the full
unassign→cancel→reinstate flow ran end to end (the mail capture in note k).
App-side packaging defect (a `pkp.min.js` recompile ships the fix);
reported upstream 2026-08-27. Update 2026-08-27 (same day): fixed
upstream — each app recompiled its committed `pkp.min.js` (commits
"pkp/pkp-lib#12903 Update pkp.min.js": ojs fcf2f00807, omp aba3ce08b, ops
3829458df3; checkout HEADs ojs fcf2f00807, omp 244a04311, ops 94f6bbc59a,
lib/pkp a9767b7f14 — the #13035 merge). The same grep now finds
`ReviewerActionFormHandler` twice in each bundle, matching the control.
Re-probed on fresh resets with `enable_minified = On`: scenarios 7 and 11
green on OJS and OMP (template chooser present in the unassign/cancel/
reinstate windows; the new cancel subject received). A20 retired. OPS's
registry is unchanged at ops 94f6bbc59a (note f-ops1) — OPS1 was itself
overturned the same day: the absence is OPS's deliberate baseline.

<a id="fn-a21"></a>
**f-a21** — Live-probed 2026-08-29 (OJS): a star clicked immediately after
the window opened flashed selected, then reverted, in one run of four;
that sighting was read as nothing saved, without reopening the window.
Clicks after the window settled saved every time (toast "Reviewer rating
saved", value persisted across close and reopen). Driven 2026-09-29 (OMP,
two of two runs, a newly submitted review, as the Press Manager), with the
answer to the on-open PUT `…/consider` held 4 s in the browser after the
server had answered: "5 out of 5 stars" pressed after "Modify Review"
enabled sent PUT `{quality}` (200), "Reviewer rating saved" showed and the
five stars stayed selected until the held answer arrived, then the radios
read "No rating"; "Cancel" and "Read Review" again showed 5 stars. Control
without the hold (the mark answered before the save's own reload of the
assignment): the five stars stayed. Mechanism, code-read at that
day's tip (lib/ui-library): `useReviewDetails` runs
`loadReviewAssignment().then(markViewedIfNew)`; `markViewedIfNew()` in
`useReviewAssignment` acts only on a completed, not yet considered
assignment and replaces `reviewAssignment` with the PUT's answer, which
carries the quality from before the press; `ReviewDetailsRating.vue`
watches the whole assignment and resets the radios to that quality. The
suite's bounded re-press in the rating helper absorbs the flip and never
asserts it. OJS runs the same lib/ui-library window; its 2026-08-29
sighting is the same revert. Not reproduced without a hold on 2026-09-29
(OJS and OMP, two runs each): a star pressed 36–63 ms after the window
showed, "Modify Review" still disabled, saved with its toast and stayed
selected 2.5 s after the window settled and on reopening, four of four;
the entry stands on the held-answer runs above until the maintainer's
throttled repro.

<a id="fn-a22"></a>
**f-a22** — `editor.review.readConfirmation` still carries the legacy
window's wording — "…you may upload the file below and then press 'Mark
as Complete'…" as displayed — and the same rework's commit
(pkp/pkp-lib#13156) tagged the key fuzzy, flagging the text for review.
Live-probed 2026-08-29 (OJS + OMP): the view window renders no upload
control anywhere; the "Upload" control exists only in
`ReviewDetailsEditModal.vue` (Rule 14b).
Issue report: [pkp-e2e#686](https://github.com/jardakotesovec/pkp-e2e/issues/686) ([docs/issues/U27-A22-review-details-guidance-promises-upload.md](../issues/U27-A22-review-details-guidance-promises-upload.md)).

<a id="fn-a23"></a>
**f-a23** — Live-probed 2026-08-29 (OJS): "Recommendation: {label}" in
the window's info block and the same value again in the display-only
"Reviewer Recommendation" group below the comments. OMP renders neither
(note f-omp1).

<a id="fn-a24"></a>
**f-a24** — `ReviewAssignmentController::editReview` (lib/pkp
`api/v1/submissions/reviewAssignments/`) sets `dateCompleted` to the
current date when the assignment carries none, as part of a modification
save; since pkp/pkp-lib#13338 (lib/pkp `2dbdd585a6`, 2026-09-16, closing
pkp/pkp-lib#13337; on the OJS, OMP and OPS pointers 2026-09-17) the same
branch also sets `step` to 4 and, when it is empty, `dateConfirmed`. The
entry's premise, code-read 2026-08-29, was that the Review Details window
and its "Modify Review" open only from rows in the submitted and viewed
states. Driven 2026-09-17 on OJS and OMP, that is wrong: the row menu's
"Review Details" opens the window on every row that is not cancelled, and
"Modify Review" is enabled there at all three levels of note a. The issue
states the intention in its own words: an editor can submit a review on
the reviewer's behalf (since pkp/pkp-lib#13156); once that happens the
reviewer is no longer offered the decline and can open the review and read
what was submitted for them, read-only; the review is treated as accepted
on the reviewer's behalf, a reviewer who already accepted keeps the
original acceptance date, no acceptance email goes to the editor, and a
change to an already submitted review affects none of this. Retired
2026-09-17 as the designed behavior, which Rule 14d now states (evidence in
note i); what the screens leave open is findings A29, A30, OMP4 and OMP5
(OMP5 retired 2026-10-07 by pkp/pkp-lib#13467, OMP4 2026-11-16 by
pkp/pkp-lib#13653).

<a id="fn-a26"></a>
**f-a26** — Test run 2026-09-12 (OJS and OMP, scenario 11): the message
to the unassigned throwaway reviewer read subject `Your review for
"{title}" has been cancelled` over the `emails.reviewerUnassign.body` text,
both read from Mailpit the same day. Mechanism:
`PKPReviewerGridHandler::updateClearReview()` fetches the email template by
`ReviewCancel::getEmailTemplateKey()` for the Unassign and the Cancel form
alike, and `createMail()` sets the mailable's subject from that template,
so `ReviewerUnassign`'s own REVIEWER_UNASSIGN subject (installed by
`I12903_ReviewerUnassignEmailTemplate`, note k) never reaches the mail. The
suites match the removal mail by recipient and title (OJS) or body (OMP)
and assert the subject neither way. Driven 2026-10-05 (OJS and OMP, main,
two runs each) with the interface in French: the unassign mail carried
the French cancellation subject, "Annulation de la demande d'évaluation"
(OJS) / "Annulation de la requête d'évaluation" (OMP), over the English
Reviewer Unassign body; on main the French Reviewer Unassign template
ships with an empty subject and body (a new template whose translation
has not arrived yet).
Issue report: [pkp-e2e#689](https://github.com/jardakotesovec/pkp-e2e/issues/689) ([docs/issues/U27-A26-unassign-notice-cancel-subject.md](../issues/U27-A26-unassign-notice-cancel-subject.md)).

<a id="fn-a27"></a>
**f-a27** — Test run 2026-09-12 (OJS and OMP, scenario 9, one run each):
after "Revert Decision" the row read "Review Viewed"; confirming a second
"Mark as Complete" left it at "Reviewer Thanked" with "Revert Decision"
alone, no "Complete" state in between. Mechanism, note j: `unconsiderReview`
resets only the considered flag, `dateAcknowledged` is never cleared, and
`ReviewAssignment::getStatus()` ranks a set acknowledged date above a
completed one, so the acknowledgement wins again on re-confirm. Neither
suite asserts the path (the register carries it). Driven 2026-09-24 on OJS
at the PR head `26a5efcb74` (pkp-lib) / `ad0fdd33` (ui-library), before its merge: after the second "Mark as Complete" History listed
`Reviewer Thanked: 2026-09-24 06:10 AM` and then `Review Completed:
2026-09-24 06:12 AM`; between the revert and that completion it listed
neither (findings A33, A35).

<a id="fn-a28"></a>
**f-a28** — Test run 2026-09-13 (scenario 2, one run per app). OMP: the
suite's name search for a throwaway never-assigned reviewer, made after
pressing "Add filter: Reviews completed" with the slider at its minimum,
ended on "No items found." with the "Clear filter: Reviews completed"
button showing; the same search after clearing the filter found the entry
(the suite now clears first). OJS: the suite searches with the filter still
enabled and passes, yet the screen it recorded that day read the same way
— the search box holding the name, "Clear filter: Reviews completed"
shown, the list "No items found." — once the filtered list had loaded; the
assertion had matched the entry before that load, so the pass is a race,
not a journal difference. Mechanism lean: the reviewers listing's
completed-reviews clause compares the count against a per-reviewer
statistics row a never-assigned reviewer does not have
(`lib/pkp/classes/user/Collector.php`, the completed-reviews `when`
clause), so the comparison fails for them at any value. Not re-driven;
neither suite asserts the filtered result.

<a id="fn-a29"></a>
**f-a29** — Driven 2026-09-17 (OJS + OMP, scratch contexts): on an
unanswered, an accepted and a declined request, and on an unanswered one
carrying a review form, the dialog read "Modify this review? You are about
to modify the review submitted by {reviewer name}. All modifications will
be recorded in the activity log." and the edit window "You are modifying a
submitted review. …" over "Notified:" or "Confirmed:"; {OJS} no "Submitted
recommendation:" line and an empty required select. The declined request's
"Confirmed: {date and time}" line showed in both windows on both apps. The
texts are the rework's own (pkp/pkp-lib#13156, keys
`editor.review.modifyReview.confirmMessage` and `.description`), written
for a submitted review. The date line is `ReviewDetailsInfo.vue`'s latest
activity, the first date set among submitted, confirmed, reminded,
notified and assigned; a decline stamps `dateConfirmed` too, hence
"Confirmed:". By the same code a reminded, unanswered request would read
"Reminded:" (code-read, not driven). The date-line half was fixed by
pkp/ui-library#987 with pkp/pkp-lib#13346 (issue pkp/pkp-lib#13263):
driven 2026-09-24 on OJS at the PR head `26a5efcb74` (pkp-lib) / `ad0fdd33` (ui-library), before its merge, a declined request reads
`Request Declined: 2026-09-24 06:10 AM` and a reminded, unanswered one
`Reviewer Reminded: 2026-09-24 06:10 AM` (note i); the entry keeps the
"Modify Review" wording half. Driven again 2026-11-16 (OJS and OMP `main`,
pkp-lib `3ed5d1c3b3`, scratch contexts, two runs per app): the same
dialog and window texts on unanswered, accepted, declined, re-sent,
reminded and review-form requests; {OJS} the "Recommendation" select
empty, except on an accepted request holding the reviewer's "Save for
Later" draft, where it opened on the draft's "Revisions Required" with the
draft's comment and declaration; on a press every save there submitted
the review (notes f-omp5, f-a52), and on the draft a save with nothing
changed submitted the draft (note f-a53).

<a id="fn-a30"></a>
**f-a30** — Driven 2026-09-17 (OJS + OMP, every run): on a "Request
Declined" row "Modify Review" was enabled, the dialog and window opened,
and "Save Changes" showed the notice and the error summary quoted in the
entry; the browser's save call answered 422 with `{"error":"This review not
editable because it was declined."}` and the assignment read unchanged.
`EditReview::prepareForValidation` refuses declined and cancelled
assignments, while `ReviewDetailsModal.vue` disables the button only while
the review loads. After "Resend Review Request" the same save went through
and the row read "Review Submitted" (OMP, the same day).
Issue report: [pkp-e2e#702](https://github.com/jardakotesovec/pkp-e2e/issues/702) ([docs/issues/U27-A30-A31-modify-review-offered-then-refused.md](../issues/U27-A30-A31-modify-review-offered-then-refused.md)).

<a id="fn-a31"></a>
**f-a31** — Driven 2026-09-17 (OJS + OMP): a throwaway Funding Coordinator
assigned to the stage opened the Review Details window of a submitted
review with all three footer buttons enabled; "Modify Review", its dialog
and the edit window opened; "Save Changes" showed the "Error" dialog quoted
in the entry and the review read unchanged; "Cancel" then asked the
unsaved-changes warning. `ReviewAssignmentController` registers GET/PUT on
the assignment, `…/consider` and GET `…/review` for manager, sub-editor,
site admin and assistant roles, and PUT `…/review` (`editReview`) for the
first three only; the view window's button reads no role. The same account
saved a star ("Reviewer rating saved") and marked the review complete (row
"Complete"). Driven 2026-09-29 (OJS + OMP, two runs each, a context with a
"Competing Interests" policy): the Funding Coordinator's view window showed
the "Competing Interests" group with "Modify Review" enabled, the edit
window offered the competing-interests radios, and "Save Changes" answered
401 with the same "Error" dialog; "Cancel" asked the unsaved-changes
warning and the row was unchanged.
Issue report: [pkp-e2e#702](https://github.com/jardakotesovec/pkp-e2e/issues/702) ([docs/issues/U27-A30-A31-modify-review-offered-then-refused.md](../issues/U27-A30-A31-modify-review-offered-then-refused.md)).

<a id="fn-a32"></a>
**f-a32** — `useReviewDetails.js` used to reload the opener once the mark
answered (`loadReviewAssignment().then(async () => { if (await
markViewedIfNew()) onDataChangedFn(); })`); pkp/ui-library#853 (issue
pkp/pkp-lib#13359) removes that (`loadReviewAssignment().then(markViewedIfNew)`,
the `onDataChangedFn` prop gone) and relies on the modal store's
`dataChanged` flag. At the PR's earlier head `cab09538`, `useFetch` set
the flag through `modalStore.markModalDataChanged()` only when the
`…/consider` call had answered; `closeSideModalById()` reads the flag at
the moment of closing, so a mark answering after the close flagged a
window already closed and the Reviewers table's `onClose`
(`triggerDataChange`) returned without reloading. The dashboard passes
its unconditional `refetchCallback`, which reloads at every close and can
go out before the mark (in a failing trace the `_submissions` GET at
+0 ms, the `…/consider` POST at +18 ms). Driven 2026-09-23 on OJS at
`cab09538`, before its merge, with the kept check
`shared/playwright/checks/sync/ui-library-853/stale-read.js`, which holds
the `…/consider` call until the window has closed: from the workflow, the
row read "Review Submitted" after "Cancel" with no GET sent after it, and
"Review Viewed" after a reload; from the dashboard, `/_submissions`
reloaded once and the popover still offered "View unread recommendation".
The same check at the tip's lib/ui-library `2034439a`, on the same
database: the row read "Review Viewed" right after "Cancel", and the
popover offered "View recommendation". The OJS PR check of pkp/ojs#5444
(run 35770880623) was red on *Submissions dashboard*'s scenario 9 for the
same race, and the same test went red once in eight repeats at
`cab09538`. OMP shares the window and gets the change with its next
submodule update. Written up for the team in
`docs/reports/2026-09-23-ui-library-853.md` (a temporary report, deleted
once addressed; git history keeps it). At the PR head `51f0c727`, before
its merge (driven 2026-09-23 on OJS on a fresh reset with lib/ui-library
at `51f0c727`): `useReviewAssignment.js` calls `markDataChanged?.()` just
before sending the mark (POST `…/reviewAssignments/{id}/consider`), so a
window closed while that call is in flight is flagged and the Reviewers
table reloads at the close. Two gaps remain. (a) That reload runs
alongside the mark and can read the review before it is saved:
`stale-read.js`, holding the call until after the close, still read
stale on both surfaces (the workflow refetched `/submissions/{id}`, its
files, tasks and participants, and the row still read "Review
Submitted"; the dashboard reloaded `/_submissions` and the popover still
offered "View unread recommendation"). (b) A window closed before the
call is even sent (within about 0.2 s of opening, before the assignment
has loaded) is not flagged: the workflow table does not reload, and the
dashboard's unconditional reload runs before the call. In real
conditions: the earlier form of *Submissions dashboard* scenario 9's
test, with no wait before "Cancel", repeated 16 times at `51f0c727`, went
red twice; both traces show the list GET 14–25 ms before the mark's
POST. A page reload shows "Review Viewed" and "View recommendation".

<a id="fn-a36"></a>
**f-a36** — Driven 2026-09-28 (OJS and OMP, two runs each; browser and
server at UTC, drives 06:04–06:29 UTC, so no day boundary was near): a
throwaway reviewer invited that morning on one scratch journal read "1
active … 0 · Yesterday" collapsed and "0" under "Days since last review
assigned" expanded, in the other journal's Add Reviewer window and in the
assigning journal's own; a reviewer whose completed review was backdated
one day read "Yesterday" and 1, one backdated two days "2 days ago" and
2. The press's Internal Review opening list likewise showed every
reviewer assigned that morning as "Yesterday". Mechanism:
`SelectReviewerListItem.vue` `daysSinceLastAssignmentLabelCompiled`
prints `reviewer.list.daysSinceLastAssignment` ("{$days} days ago") only
for a figure above 1, and `reviewer.list.daySinceLastAssignment`
("Yesterday") for any figure of 1 or less, 0 included; the figure is the
whole days since `dateLastReviewAssignment`, floored at 0, so the hour
does not matter.
Issue report: [pkp-e2e#724](https://github.com/jardakotesovec/pkp-e2e/issues/724) ([docs/issues/U27-A36-reviewer-assigned-today-reads-yesterday.md](../issues/U27-A36-reviewer-assigned-today-reads-yesterday.md)).

<a id="fn-a37"></a>
**f-a37** — Driven 2026-09-28 (OJS and OMP, two runs each, as the Editor
on a declined row): after the window's "Resend Review Request" the notice
read "Request to reconsider the review assignment was sent.", the row
"Request Resent · Response due: …", and the Activity Log's top line
"Resent the request to review in round 1 to {reviewer} for submission
{$submissionid}.", while the assignment and decline lines below it read
the submission's number. Mechanism: the string
`log.review.reviewerResendRequest` in lib/pkp `locale/en/submission.po`
names `{$submissionid}`, while `ResendRequestReviewerForm::execute()`
logs the parameter as `submissionId`, so the lower-case placeholder finds
no value.
Issue report: [pkp-e2e#683](https://github.com/jardakotesovec/pkp-e2e/issues/683) ([docs/issues/U27-A37-resend-request-log-raw-submission-placeholder.md](../issues/U27-A37-resend-request-log-raw-submission-placeholder.md)).

<a id="fn-a38"></a>
**f-a38** — Driven: *Tasks & discussions* note td13 and its kept check
`shared/playwright/checks/U37/K7/k7.js` (phase leave2, OJS and OMP): a
reviewer with accepted requests on rounds 1 and 2 stayed in the discussion
after the round 2 cancel and left after the round 1 cancel. Not driven: a
request only sent, a submitted or completed review, a press's other review
stage. Code-read 2026-09-28 (rewrite, no drive):
`PKPReviewerGridHandler::updateClearReview()` calls
`removeParticipantFromSubmissionTasks()` only when the review-assignment
Collector with `filterByActive(true)` finds none for the reviewer on the
submission; `isActive` keeps assignments neither declined nor cancelled
that are on the submission's current stage, or completed while the
submission is not published. On that reading a completed review keeps the
reviewer until publication, a request only sent keeps them, and on a press
a not-completed request on the other review stage does not.

<a id="fn-a39"></a>
**f-a39** — Driven 2026-09-29 (OJS + OMP, two runs each, the Editor, a
context with a "Competing Interests" policy): a review answered "I do not
have any competing interests" through the wizard, changed in "Modify
Review" to a statement: "View changes" on the new log row showed Updated
"Competing Interests declared: YES" / "Competing Interests: {statement}"
over Previous "Competing Interests declared: YES" / "Competing Interests:"
empty; set back to "I do not have…", Updated read "declared: YES" with an
empty statement. Code-read the same day (lib/pkp):
`ReviewAssignmentController` logs the new answer always with
`submission.event.review.competingInterestsWithDeclaration` ("declared:
YES") and the previous one by the stored `competingInterestsDeclared`
flag, which records that the question was answered, not which answer;
"Competing Interests declared: NO"
(`…competingInterestsWithNoDeclaration`) prints only for a previous state
never answered.
Issue report: [pkp-e2e#688](https://github.com/jardakotesovec/pkp-e2e/issues/688) ([docs/issues/U27-A39-competing-interests-no-reads-declared-yes.md](../issues/U27-A39-competing-interests-no-reads-declared-yes.md)).

<a id="fn-a40"></a>
**f-a40** — Driven 2026-09-29 (a context with a "Competing Interests"
policy, the Editor, an accepted request, two runs per app). OMP: only
"I may have competing interests (Specify below)" ticked and a statement
typed; the save sent `{"competingInterests": "<p>…</p>", "comments": ""}`
and answered 200; the row read "Review Submitted" with "Read Review" and
the "Competing Interests" badge, its menu without "Log Response", and
History "Review Submitted: {save time}". OJS: the same entry sent no
request, "This field is required." showed under the empty
"Recommendation", and the row stayed "Request Accepted". The journal's
save with a recommendation picked was not driven with the answer; it is
the save of Rule 14d.
Fixed by pkp/pkp-lib#13467 (`editReview()` compares the box with
`$oldComments ?? ''`, so an empty box against no stored comment is not an
edit; the issue report's proposed fix), with pkp/ojs#5905 the pointer
bump: walked 2026-10-07 at the PR head `b08afde8b5`, before its merge, on
the default dataset (the issue report's steps and neighbours,
`.reports/sync-13466/`). OMP: Al Zacharia's declaration-only save on
submission 2 answered 200, the row stayed "Request Sent" with the
"Competing Interests" badge, "Review Details" showed the declaration, and
his list still read "Respond to request"; Julie Janssen's accepted request
on submission 17 stayed "Request Accepted" with the badge; a comment typed
on Gonzalo Favio's request still submitted the review; emptying Paul
Hudson's submitted comment on submission 12 still cleared it; a comment
typed and deleted on Jhon Doe's request on submission 18 left it "Request
Sent". OJS: the declaration-only save still asked for the
"Recommendation"; a comment with a recommendation still submitted, and
emptying a submitted comment still cleared it. Control at the tip
`f8285b0b8f` on a fresh reset: the declaration-only and the typed-and-deleted
saves each turned the row "Review Submitted", and Al Zacharia's list read
"Review submitted on 2026-10-07".
Issue report: pkp-e2e#720, closed at the merge (the report and its walk deleted; git keeps them).
Reversed by pkp/pkp-lib#13653 (pkp/pkp-lib#13664, pkp-lib `3ed5d1c3b3`,
merged 2026-11-14), which completes the review on every save while
`dateCompleted` is empty (note f-omp5): driven 2026-11-16, the press's
declaration-only save submits the review again, now by design (finding
A52, note f-a52).

<a id="fn-a42"></a>
**f-a42** — Driven 2026-11-16 (OJS and OMP `main`, pkp-lib
`3ed5d1c3b3`, ui-library `836c01b5`; scratch contexts, the Journal editor
or Press editor, two runs per app): a request declined, then re-sent
with "Resend Review Request" minutes after the first request; the row's
"Review Details" read "Request Sent: {the first request's minute}", with
"-" in both comment blocks, "No Items", {OJS} "Recommendation -", "Modify
Review" enabled and "Mark as Complete" disabled beside "This review is
incomplete and cannot be marked as complete yet."; the stored
`date_notified` was unchanged by the resend. Mechanism: the resend
(`ResendRequestReviewerForm`, note k) clears `declined` and nulls
`dateConfirmed` but stamps no new send date, and the window's line takes
the first non-empty entry of Rule 14a's order from its own fetch (note
i), which is the old `dateNotified`.

<a id="fn-a43"></a>
**f-a43** — Walked 2026-10-01 (OJS and OMP, `main` and `stable-3_5_0`,
`dbarnes`; the dataset's submission 7, Review round 1, on OMP submission
12, Internal Review round 1): on Aisla McCrae's "Request Sent" row,
"Unassign Reviewer", " u09ir9 extra line" added at the end of the
message, the panel's "Close": no question, and the window opened again
read the template's text. The same on Paul Hudson's row after "Mark as
Complete", in "Thank Reviewer". Control: the line plus "Do not send email
to Reviewer." ticked made "Close" ask, and "Cancel" kept the panel with
the line. Mechanism: `$.pkp.controllers.form.FormHandler` learns of a
change only from a DOM `change` on an `:input`; the TinyMCE editor's
only hook, `tinyMCEInitHandler_()`, copies the text on `blur` and reports
no change, so `containerCloseHandler()` finds no `formChangesTracked`.
Thank Reviewer runs on `AjaxFormHandler`, Unassign on
`ReviewerActionFormHandler`. By the code, not walked: the same in "Send
Reminder", "Resend Review Request", "Cancel Reviewer", "Reinstate
Reviewer" and a participant's "Notify". Kept script:
`shared/playwright/checks/issues/static-page-content-change-lost-on-close/review.js`.
Issue report: [pkp-e2e#375](https://github.com/jardakotesovec/pkp-e2e/issues/375) ([docs/issues/U09-A19-static-page-content-change-lost-on-close.md](../issues/U09-A19-static-page-content-change-lost-on-close.md)).

<a id="fn-a44"></a>
**f-a44** — Walked 2026-10-03 (OJS `main`, `dbarnes`, the dataset's
submission 12, after `jjanssen` declined): "Resend Review Request" with
"Response Due Date" 2026-10-17 and "Review Due Date" 2026-11-14 picked
from the calendars; the resend email in the mail catcher read "by 2026-10-30", the request's response date
before the resend. Mechanism: `ReviewerNotifyActionForm::initData()`,
which `ResendRequestReviewerForm` inherits, fills the
`REVIEW_RESEND_REQUEST` template's variables (`{$responseDueDate}`
among them) into `personalMessage` with `Mail::compileParams()` when the
window opens, from the assignment as it stands; `execute()` stores the
picked dates and sends the message as it was filled in. A press runs the same
lib/pkp form and template, with no override in OMP (read in the code
2026-10-05). Seen during the walk behind the A2 issue report
([docs/issues/U27-A2-request-resent-row-shows-review-deadline.md](../issues/U27-A2-request-resent-row-shows-review-deadline.md)),
which names it as a separate fault; that walk read the stored dates
(the two picked) on 3.5.
Issue report: [pkp-e2e#958](https://github.com/jardakotesovec/pkp-e2e/issues/958) ([docs/issues/U27-A44-resend-email-names-old-response-date.md](../issues/U27-A44-resend-email-names-old-response-date.md)).

<a id="fn-a45"></a>
**f-a45** — Live-probed 2026-10-05 (OJS and OMP, main and
stable-3_5_0, manager and sub-editor level, two runs each): the notice
quoted in the entry is `editor.review.errorAddingReviewer.dateValidationFailed`
(note f), shown unchanged by "Add Reviewer", "Edit" and "Resend Review
Request" after an inverted pair; the misspelling is in the shipped en
locale on both lines.
Issue report: [pkp-e2e#959](https://github.com/jardakotesovec/pkp-e2e/issues/959) ([docs/issues/U27-A45-inverted-review-dates-notice-says-adding.md](../issues/U27-A45-inverted-review-dates-notice-says-adding.md)).

<a id="fn-a46"></a>
**f-a46** — Live-probed 2026-10-05 (OJS and OMP, main and
stable-3_5_0, manager and sub-editor level, two runs each): the Resend
form posts to `update-resend-request-reviewer`, which answers 200 with
`status: false` and the content "There was an error requesting the
reviewer to reconsider the review invitation. Please try again."; the
page shows it through a native `alert()` about 130–145 ms after the
date-validation notice (note f-a45). The window reads "Email to be sent
to reviewer", "Do not send email to Reviewer.", "Important Dates" with the
two pickers, and "Cancel" / "Resend Review Request", with no guidance
sentence; "Add Reviewer" and "Edit" show it in the same runs.
Issue report: [pkp-e2e#960](https://github.com/jardakotesovec/pkp-e2e/issues/960) ([docs/issues/U27-A46-resend-inverted-dates-try-again-alert.md](../issues/U27-A46-resend-inverted-dates-try-again-alert.md)).

<a id="fn-a47"></a>
**f-a47** — Mechanism: `ReviewAssignment::getStatus()` returns
REQUEST_RESEND while the request is flagged re-sent and unconfirmed,
before it compares any due date (note b's order), so the due-date
arithmetic that yields the overdue states is never reached; the cell's
"Send Reminder" follows the overdue states only (Rule 3). Live-probed
2026-10-05 (OJS and OMP, main and stable-3_5_0, two runs each, re-read
after a reload): four re-sent requests (default dates; response date
yesterday and review date three weeks out, picked in the Resend window;
default dates then the response date moved to yesterday through "Edit";
response and review dates both in the past) all read "Request Resent"
with no red styling and no button, review_assignments `request_resent=1`
with no confirmation date, and their menu read "Review Details", "Edit",
"Unassign Reviewer", "Email Reviewer", "History", "Login As", "Editorial
Notes", "Log Response". Control: a first request moved to yesterday
through "Edit" read "Overdue" in red with "Response due: {date}" and
"Send Reminder". First read in the code 2026-10-03, while tracing
finding A2.
Issue report: [pkp-e2e#961](https://github.com/jardakotesovec/pkp-e2e/issues/961) ([docs/issues/U27-A47-resent-request-never-overdue.md](../issues/U27-A47-resent-request-never-overdue.md)).

<a id="fn-a48"></a>
**f-a48** — Code read 2026-10-13, lib/pkp `f4c2578c94` (OJS `7c6fba2064`
and OMP `eb93813147` share it); the review-form path not walked:
`ReviewAssignmentController` logs
`SUBMISSION_LOG_REVIEW_REVIEWER_FORM_RESPONSE_MODIFIED` (message
`submission.event.review.field.modified.formResponse`, "The following
was modified in this review: Review Form. …") with the old and new
answers as JSON when "Modify Review" changes a form answer;
`EventLogGridRow` gives that row the `ReviewChangeLinkAction` ("View
changes", window "View Review").
`SubmissionReviewEventLogGridHandler::formatReviewFormText()` puts
`PKPString::html2text($answer)` straight into
`<textarea readonly …>…</textarea>` or an input's `value="…"`;
`formatReviewFormOptions()` does the same for checkbox and radio labels,
and `formatReviewFormResponses()` for the question text (twice).
`html2text()` is `html_entity_decode(strip_tags(…), ENT_COMPAT)`, so
real tags are dropped but `&lt;`, `&gt;` and `&quot;` come back as
`<`, `>` and `"`, enough to close the textarea or the attribute. The
comments and competing-interests windows pass `stripUnsafeHtml()`
instead; dropdown labels do too. Live 2026-10-13 (OJS and OMP, two runs
each): a Journal Manager's and a Section Editor's "View changes" windows
render the op's returned text as HTML, but the dataset's reviews carry no
review form, so no review-form change was made. Settled by: a review form
with a text field and a textarea on a review, the reviewer's answer
holding entity-spelled markup with a harmless console marker, an editor's
"Modify Review" changing it, a Journal Manager opening "View changes",
read twice. Since: the review-change log, pkp/pkp-lib#13192 (2026-08-20).
`stable-3_5_0` has no `SubmissionReviewEventLogGridHandler` and no
`ReviewChangeLinkAction`, so no release carries it. OPS has no review
stage.

<a id="fn-a49"></a>
**f-a49** — Live-probed 2026-10-15 (OJS and OMP, PKP's default test
dataset for `main` as loaded, the Journal editor or Press editor, two
runs each, each order on a freshly reset install; lib/pkp `b17fadae59`
in both apps). The files folder held no `temp` folder at the start. With
none, "Editor Form Shows All Review Sections (XML)" pressed twice and
then "Author-Only Sections Displayed (XML)": `GET
…/api/v1/reviews/{submission}/{review}/export-xml?authorFriendly=0|1`
answered 200 with a temporary file id, then the page navigated to
`…/api/v1/reviews/{submission}/exports/{id}`, which answered 403 with
`api.403.unauthorized`; no download event, and still no `temp` folder.
The server log at each press: `PHP Warning: DOMDocument::save(<files>/temp/submission_review_10-15.xml):
Failed to open stream: No such file or directory` (in
`PKPReviewController`) and `filesize(): stat failed …` (in
`TemporaryFileManager`). "Editor Form Shows All Review Sections (PDF)"
then downloaded `submission_review_{submission}-{review}.pdf` and the
`temp` folder existed; the XML entry then downloaded
`submission_review_{submission}-{review}.xml`. Control, PDF first on a
fresh reset: the PDF downloaded and both XML entries after it. No
response of 500 or more and no page error in any run. Mechanism:
`PKPReviewController::generatePDF()` writes through
`FileManager::writeFile()`, which creates the missing folder;
`generateXML()` calls `DOMDocument::save()` on
`TemporaryFileManager::getBasePath()` directly, which does not, and both
then register the path with `createTempFileFromExisting()` whatever was
written; `getExportedFile()` answers 403 when
`TemporaryFileManager::downloadById()` fails. The XML export arrived
with the review download (pkp-lib `d5d08a789a`, 2024-07-01);
`stable-3_5_0` has the same `$xml->save()` call (read in the code, not
walked). Kept script `shared/playwright/checks/U27/H15/h15.js`,
`PHASES=dl`, `ORDER=xml-first|pdf-first`. Submission-file upload
against library upload, live-probed 2026-10-19 (OJS `main`, ojs
`6b4323ced7` / lib/pkp `042726ebf6`, and `stable-3_5_0`, ojs
`007c2cd0d6` / lib/pkp `092ec34b0f`; PKP's default test dataset as
loaded, the Journal editor, submission 10; two runs each with the
submission upload first, one more on `main` with the library upload
first; every run from a freshly reset install with no `temp` folder):
a PDF uploaded through the Submission stage's "Submission Files" ›
"Upload" wizard (`file-upload-wizard/upload-file` 200) and completed
was listed after a reload, yet left no `temp` folder, and the XML entry
answered 403 before and after it with the same log lines; a Publisher
Library "Add a file" upload (`library-file-admin-grid/upload-file` 200)
created `temp` as soon as the file was up, before its "OK", and the
XML entry then downloaded `submission_review_10-15.xml` (`…/exports/{id}`
200, `attachment`). Library first, the later submission upload left
`temp` untouched and the XML still downloaded. Each refused XML press
leaves a `temporary_files` row of size 0. Not driven, read in the code:
the image, logo, email-attachment, plugin and import uploads go through
`TemporaryFileManager::handleUpload()` as the library upload does; the
submission wizard's, reviewers' and revision files go through
`app()->get('file')->add()` from PHP's upload as the workflow wizard
does; OMP runs the same lib/pkp code. Kept script
`shared/playwright/checks/U27/H19/h19.js`, `ORDER=sub|lib`.
Issue report: [pkp-e2e#998](https://github.com/jardakotesovec/pkp-e2e/issues/998) ([docs/issues/U27-A49-review-form-xml-download-error-page.md](../issues/U27-A49-review-form-xml-download-error-page.md)).

<a id="fn-a50"></a>
**f-a50** — Live-probed 2026-10-23 (OJS and OMP `main`, OJS
`stable-3_5_0` the same; PKP's default test dataset, the Journal editor
or Press editor, OJS submission 12 in Review and OMP submission 2 in
External Review, round 1; two runs per app and line). The autocomplete
`GET …/reviewer-grid/get-users-not-assigned-as-reviewers` answered
`{"status":true,"content":[{"label":"No Matches","value":""}]}` for a
string nobody has ("Zqxwvu") and for a dataset reviewer's family name
("Janssen"; on OMP an Internal Reviewer only, searched on External
Review). Picking the entry wrote "No Matches" into the box and into the
hidden `userId`, and leaving the box kept both. "Add Reviewer" sent
`POST …/$$$call$$$/grid/users/reviewer/reviewer-grid/enroll-reviewer`,
which answered 500 with an empty body, twice per run; the server log
read `PHP Fatal error: Uncaught Exception: invalid user or userGroup ID`
in `EnrollExistingReviewerForm.php` (`execute()`). Read 5 s later: the
window open, a spinner beside the disabled "Add Reviewer", no field
message, no notice; after a reload the Reviewers panel was unchanged.
No page script error. Mechanism (main and 3.5 identical, note e): the
form's only checks are `FormValidator` "required" on `userId` and
`userGroupId`; `isValidUserAndGroup()` runs in `execute()` after `(int)`
casts and throws; `GridHandler::noAutocompleteResults()` answers the
entry with an empty `value`, jQuery UI's autocomplete fills an empty
`value` from the label, and `AutocompleteHandler.itemSelected` writes it
into the hidden field. Control, every run: a copyeditor of the dataset
picked and submitted saved (200; the notice "{name} was assigned to
review this submission and sent an email notification." and a "Request
Sent" row, kept after a reload). OPS has no review stage (no "Reviewers"
panel, no "Add Reviewer" on a preprint). Kept script
`shared/playwright/checks/U27/I23A/i23a.js`.
Issue report: [pkp-e2e#1068](https://github.com/jardakotesovec/pkp-e2e/issues/1068) ([docs/issues/U27-A50-enroll-reviewer-no-matches-hangs.md](../issues/U27-A50-enroll-reviewer-no-matches-hangs.md)).

<a id="fn-a51"></a>
**f-a51** — Driven 2026-11-16 (OJS and OMP `main`, pkp-lib `3ed5d1c3b3`,
ojs `925ed49f3b`, omp `92dd31031`, ui-library `836c01b5`; two independent
runs per app, each on its own scratch journal or press). Accounts: a
throwaway Funding Coordinator assigned to the stage, the one default
assistant-level group the stage's "Assign" roster offers (OJS: "Journal
editor", "Section editor", "Guest editor", "Funding coordinator",
"Translator", "Author"; OMP: "Press editor", "Series editor", "Funding
coordinator", "Author", "Volume editor", "Translator"; a Copyeditor, Layout
Editor or Proofreader placed on the submission is refused the stage), with
an assigned Section Editor (Series Editor) and a Journal editor (Press
editor) as the controls. On the current round, on round 1 of a submission
on round 2 (opened by its `workflowMenuKey=workflow_3_<round 1 id>`
address, heading "Workflow: Review (Round 1)" / "Workflow: External Review
(Round 1)") and on OMP's Internal Review round, the Coordinator's Enter in
"Search" sent `GET api/v1/users/reviewers?…searchPhrase=<name>…`, which
answered 401 and opened the "Error" dialog; so did "Clear search phrase"
(`searchPhrase` empty), "Add filter: Rated at least" (`reviewerRating=3`),
its "Clear filter", and "Next" on a context with 31 spare reviewers
(`offset=30`). A name typed without Enter sent nothing and left the list
as it was. After "OK" the search box held the typed name over the opening
list; after "Next" the bar read "2" current, "Previous" enabled, "Next"
disabled, over Pat01–Pat30 Pagerly; the filter's state was read from the
page (`Clear filter: Rated at least`), the snapshot under the open dialog
carrying nothing of the window behind it. A reviewer selected from the
opening list, then "Add Reviewer": the legacy `update-reviewer` POST
answered 200 with the notice, and after a reload the row read "Request
Sent", on all three round kinds. Controls, the same steps for the Section
Editor and the Journal editor: 200 throughout, the search listing the one
match, "Rated at least" reading "No items found." for never-rated
reviewers and "Clear filter" restoring the list, "Next" showing the 31st
entry. The run records hold six 401s on the reviewers listing per OJS run
and seven per OMP run (the Internal Review search), all the
Coordinator's, no 5xx and no page error. Mechanism:
`PKPUserController::getGroupRoutes()` (lib/pkp `api/v1/users/`) admits
`reviewers` only for `ROLE_ID_SITE_ADMIN`, `ROLE_ID_MANAGER` and
`ROLE_ID_SUB_EDITOR`, since the listing was added in 2018-01, the same on
`stable-3_5_0` and in `PKPUserHandler` on `stable-3_4_0` and
`stable-3_3_0` (code read 2026-11-16); `PKPReviewerGridHandler` gives
`ROLE_ID_ASSISTANT` the add operations, since 2015 (note a). Kept
script `shared/playwright/checks/U27/K16a/k16a.js` (parts `add`, `past`,
`page`, `int`); the 2026-11-13 sighting's script
`shared/playwright/checks/U26/K13b/k13b.js` (part `fc`) ran twice per app
the same day with the same result.
Issue report: [pkp-e2e#1105](https://github.com/jardakotesovec/pkp-e2e/issues/1105) ([docs/issues/U27-A51-assistant-add-reviewer-search-refused.md](../issues/U27-A51-assistant-add-reviewer-search-refused.md)).

<a id="fn-a52"></a>
**f-a52** — Driven 2026-11-16 (OJS and OMP `main`, pkp-lib `3ed5d1c3b3`,
ui-library `836c01b5`; scratch contexts with a "Competing Interests"
policy, the Journal editor or Press editor, two runs per app). OMP, on an
unanswered and on an accepted request: "I may have competing interests
(Specify below)" ticked, "I co-authored a paper with the author." typed,
nothing else; the save sent `{"competingInterests":"<p>…</p>","comments":""}`
and answered 200; the row read "Review Submitted" with "Read Review" and
the "Competing Interests" badge, the view window "-" in both comment
blocks, the refetched assignment `dateCompleted` set and `step` 4, the
activity log one "…Reviewer Competing Interests." row, and the
reviewer's list "Review submitted on {date}" under "All assignments" and
"Completed", nothing under "Action Required by me". OJS control: the same
entry sent no request, "This field is required." showed under the empty
"Recommendation", and the row stayed "Request Sent". Mechanism: note
f-omp5. pkp/pkp-lib#13466's description reads "Submitting competing
interests for a yet-to-be-completed review will result in an empty review
being submitted."; pkp/pkp-lib#13664's review thread weighed the save
with nothing changed and a journal reviewer's saved draft ("Treating any
save on an unsubmitted review as a submission avoids this issue in both
apps"), not a declaration alone. The fix and its reversal: note f-a40.

<a id="fn-a53"></a>
**f-a53** — Driven 2026-11-16 (as note f-a52, two runs per app), the
submission's activity log read before and after each save. OMP: "Save
Changes" as the window opened on an unanswered and an accepted request,
after a comment typed and deleted on each, and by the assigned Series
Editor on an unanswered one; each sent `{"comments":""}`, answered 200,
turned the row "Review Submitted" and added no log row. History read
"Request Sent", "Request Accepted" and "Review Submitted", the last two at
the save's minute on an unanswered request, and the assignment's
`last_modified_by_id` named the editor. Both apps, a reviewer's draft: the
reviewer accepted on screen with "I do not have any competing interests",
typed a comment on step 3, {OJS} picked "Revisions Required", and pressed
"Save for Later"; the editor's "Save Changes" with nothing changed sent the
draft back ({OJS} `{"reviewerRecommendationId":…,"competingInterests":"","comments":"<p>…</p>"}`),
answered 200, turned the row "Review Submitted" ({OJS} "Review Submitted
Revisions Required") and added no log row. Mechanism: `editReview()` writes
a log row only inside each field's own change check (comments,
recommendation, competing interests, review-form answers); its completion
branch logs nothing. Controls the same day: every save that changed a
field left that field's row (note i).

<a id="fn-a54"></a>
**f-a54** — Live-probed 2026-11-18 (OJS and OMP `main`, scratch contexts,
the Journal Manager or Press Manager and an assigned Section Editor or
Series Editor, two runs per app; kept script
`shared/playwright/checks/U27/I18/i18.js`). Each level opened windows
one after another on one page, each closed by "Cancel" or by "Close"
answered "OK", in three sequences: "Edit Due Date" three times from the
dashboard popover; on the workflow, the row's "Edit" twice, then "Add
Reviewer"; on a fresh workflow page, "Add Reviewer", then the row's
"Edit". In the first window of each page `#ui-datepicker-div` had
no `aria-hidden` and exposed 31 day links, "Prev"/"Next" and the
comboboxes "Select month"/"Select year" (Chromium's accessibility tree:
33 links, 2 comboboxes, a table). In every later window it carried
`aria-hidden="true"` and `data-aria-hidden="true"`: an empty
`ariaSnapshot()`, pruned from the accessibility tree (`ariaHiddenElement`,
a day `ariaHiddenSubtree`), while the date box read as textbox "Response
Due Date" / "Review Due Date". The mark was gone after each close and
back at the next open. A day clicked in the hidden calendar still set the
visible box and the posted field (2026-12-16 to 2026-12-27 or
2026-12-28); the first such click logged Chromium's console warning
"Blocked aria-hidden on an element because its descendant retained
focus…" (a warning, no page error; no response of 400 or more in any
run). The windows were left unsaved and the rows kept 2026-12-16.
Mechanism: the page holds one jQuery UI calendar, `#ui-datepicker-div`,
appended to the body when the page's first date box is set up
(`$.pkp.controllers.form.FormHandler`, its `.datepicker` init), which
happens only once the first window is open. Each side window
(`lib/ui-library/src/components/Modal/SideModal.vue`, reka-ui
`DialogRoot`) marks every body child outside itself `aria-hidden` with
`data-aria-hidden` when it opens, and lifts the mark when it closes; from
the second window on, the calendar is one of those children. The
"Resend Review Request" window's pickers were not driven.
Issue report: [pkp-e2e#1106](https://github.com/jardakotesovec/pkp-e2e/issues/1106) ([docs/issues/U27-A54-later-date-window-calendar-hidden-screen-reader.md](../issues/U27-A54-later-date-window-calendar-hidden-screen-reader.md)).

<a id="fn-a55"></a>
**f-a55** — Live-probed 2026-11-23 (Rule 15; OJS and OMP `main`, ojs
`1e1d3fc49b` / omp `bdfae3fe7`, lib/pkp `3ea73a1a7e` in both; a scratch
journal and a scratch press, two runs each; the Journal editor or Press
editor, and for the full PDF also the assigned Section editor or Series
editor). Five reviews in round 1 of one submission: on a form "I27 All"
with one item of each of the six types the form editor offers, all
included in the message to author, one answered in full through the
reviewer's wizard and one submitted there with every item left blank;
on a form "I27 Hidden" with one "Single word text box" item not
included, one answered; one seeded `completed` on "I27 All" (f-a56);
one free-form. Both PDF entries failed on the answered and the blank
reviews, the full PDF on the "I27 Hidden" one, whose author-only PDF
downloaded reading only the title, "Reviewer: {letter}", "Completed",
{OJS} the recommendation and "Review Files". Each failed press sent
`GET …/api/v1/reviews/{submission}/{review}/export-pdf?authorFriendly=0|1`,
which answered 500, twice about 50 ms apart (the client retries a failed
GET once); an "Error" dialog opened over Review Details with "OK"; no
download, no page notice, no browser dialog. After "OK" the window was
back with "Download Review Form", and its "Editor Form Shows All Review
Sections (XML)" downloaded right after. The free-form review's four
entries all downloaded. Mechanism: `PKPReviewController::generatePDF()`
renders `reviewDownload.tpl`, which, when `$reviewFormResponses` is not
empty, compares each element's type with
`ReviewFormElement::REVIEW_FORM_ELEMENT_TYPE_*` under the class's bare
name; lib/pkp `1810f38f34` (pkp/pkp-lib#11601, 2025-07-07, "Remove
class and constant aliases") removed the global `ReviewFormElement`
alias on `main`, and `stable-3_5_0` keeps its `class_alias` in
`ReviewFormElement.php` (read in the code, not walked). An author-only
export skips a non-included element (`{continue}`) before that
comparison, which is why the "I27 Hidden" author-only PDF renders.
`generatePDF()` builds mPDF, whose cache makes `temp/mpdf` and its
parents, before rendering, so a failed press creates the temporary
files folder (A49); not driven, the fleet had it. Kept script
`shared/playwright/checks/U27/I27/i27.js` (`PHASES=err` for the dialog
and its "OK").
Issue report: [pkp-e2e#1112](https://github.com/jardakotesovec/pkp-e2e/issues/1112) ([docs/issues/U27-A55-review-form-pdf-download-error-window.md](../issues/U27-A55-review-form-pdf-download-error-window.md)).

<a id="fn-a56"></a>
**f-a56** — Live-probed 2026-11-23 (Rule 15; the runs of f-a55, two per
app): the review seeded `completed` on "I27 All" through the scenario
API, with no `review_form_responses` rows. Both PDFs downloaded and
read "Reviewer Comments For author and editor None For editor None"
({OMP} "… For editor only None"), the author-only one with no editor
block and "Reviewer: C"; its XML files and its Review Details window
listed the six questions unanswered. The wizard's submit with every
item left blank stored a row for each of the three text items and the
drop-down (f-a57) and failed as A55. Mechanism: `reviewDownload.tpl`
takes its free-form branch (`editor.review.reviewerComments`,
`common.none`) whenever `$reviewFormResponses` is empty, whatever form
the assignment carries. Kept script as f-a55. Driven 2026-11-27 (the
runs of f-a58, two per app): a reviewer's wizard submit on a form whose
only item is a "Radio buttons" item with options, left blank, posted
nothing for it and stored no response; both PDFs downloaded reading
"Reviewer Comments For author and editor None For editor None" ({OMP}
"… For editor only None"), the author-only one "Reviewer: {letter}" and
no editor block, while both XML files listed the question with an empty
value and Review Details showed nothing under it. The same for a radio
item with no options (its XML fails, f-a58). Not driven: a form of only
checkboxes, which also post nothing when left blank (read in the code).

<a id="fn-a57"></a>
**f-a57** — Live-probed 2026-11-23 (Rule 14a; the runs of f-a55, two
per app): on "I27 All", whose drop-down item lists "I27 Drop Low" first,
the reviewer's wizard submitted with every item left blank ({OJS} with
"Accept Submission"). Review Details then read "I27 Q drop-down I27 Drop
Low" and the full XML `<meta-value>I27 Drop Low</meta-value>`; the
stored response has `response_type` `int` and value `0`. The checkbox
and radio items left blank stored nothing and read unanswered.
Mechanism: the select posts its empty default, and
`Repo::reviewAssignment()->saveReviewFormResponse()`
(`classes/submission/reviewAssignment/Repository.php`) stores a
drop-down answer as `int`, so `""` becomes `0`, the first option;
`stable-3_5_0` makes the same cast in
`PKPReviewerReviewStep3Form::execute()` (read in the code, not walked).
Kept script as f-a55.
Issue report: [pkp-e2e#1113](https://github.com/jardakotesovec/pkp-e2e/issues/1113) ([docs/issues/U27-A57-review-form-blank-drop-down-reads-first-option.md](../issues/U27-A57-review-form-blank-drop-down-reads-first-option.md)).

<a id="fn-a58"></a>
**f-a58** — Live-probed 2026-11-27 (Rule 15; OJS and OMP `main`, ojs
`d37c63cc7c` / omp `39fc76c2b`, lib/pkp `44b36bf802`; a scratch journal
and a scratch press, two runs each; the Journal Manager or Press Manager
and the assigned Section Editor or Series Editor). Forms made on screen:
"I27I Drop none" with one optional "Drop-down box" item and "I27I Radio
none" with one optional "Radio buttons" item, each saved with no
response options ("Your changes have been saved.", no warning, the item
reopening with "No Items" under "Response Options"; no
`possibleResponses` setting stored); controls "I27I With opts" (a
drop-down and a radio item with options) and "I27I Radio opts". The
reviewer's step 3 showed an empty select and no radio button, and the
submit with everything blank went through. Each XML entry on the two
no-options reviews, at both levels, sent `GET
…/api/v1/reviews/{submission}/{review}/export-xml?authorFriendly=0|1`,
answered 500 with `{"error":"array_key_exists(): Argument #2 ($array)
must be of type array, null given"}` twice per press (the client retries
a failed GET once); the "Error" window read "array_key_exists():
Argument #2 ($array) must be of type array, null given" over "OK", no
file arrived within 4 s and no page notice showed, and after "OK"
Review Details was open again. The drop-down form's PDFs failed as A55;
the radio form's PDFs downloaded laid out as a free-form review's
(f-a56). Both controls' XML entries downloaded. Mechanism:
`PKPReviewController::generateXML()` reads the element's localized
possible responses, null when none were saved, and passes them to
`array_key_exists()` in its radio/drop-down branch, an uncaught
TypeError. Kept script `shared/playwright/checks/U27/I27I/i27i.js`
(`PARTS=forms`).
Issue report: [pkp-e2e#1117](https://github.com/jardakotesovec/pkp-e2e/issues/1117) ([docs/issues/U27-A58-review-form-choice-no-options-xml-error-window.md](../issues/U27-A58-review-form-choice-no-options-xml-error-window.md)).

<a id="fn-a59"></a>
**f-a59** — Live-probed 2026-11-27 (Rule 14b; the runs of f-a58, OJS,
the Journal Manager): a review seeded with "Accept Submission", then
"Accept Submission" unticked under "Activate" on Settings › Workflow ›
Review › "Reviewer Recommendations" before the workflow page was
loaded. "Modify Review" read "Submitted recommendation: Accept
Submission"; the select had value "" and no option chosen, its options
"Revisions Required", "Resubmit for Review" and "Decline Submission"
(the active ones). "Save Changes" after an edit to the comment sent
the PUT `…/review` with `reviewerRecommendationId` of "Accept
Submission", answered 200, and closed the window with no notice; after
a reload the row read "Accept Submission" and the view window
"Recommendation: Accept Submission", and the stored value was
unchanged. Mechanism: the select's value is the assignment's
`reviewerRecommendationId` while its options are the active
recommendations only (`useReviewDetailsForm.js`), and the server's
`EditReview` accepts the assignment's own recommendation whatever its
status. Kept script as f-a58 (`PARTS=modify`).

<a id="fn-a60"></a>
**f-a60** — Live-probed 2026-11-27 (note a; OJS and OMP `main` as in
f-a58, a scratch journal and press, two runs per app, the Journal
Manager or Press Manager, on a completed review with "Decline
Submission"): no run's record lists a request to `review-read`. Sent
directly, `POST
…/$$$call$$$/grid/users/reviewer/reviewer-grid/review-read` with
`reviewerRecommendationId` 99999 and "abc". On OJS both answered 500:
99999 with an uncaught PDOException, SQLSTATE 23503, the foreign key
`review_assignments_reviewer_recommendation_id_foreign`; "abc" with an
uncaught TypeError, `ReviewAssignment::setReviewerRecommendationId()`
takes an int. Nothing was stored, and the row and Review Details read
"Review Submitted" and "Decline Submission" as before. For 99999 one
`log.review.reviewRecommendationSetByProxy` event was stored ("The
recommendation for the round {$round} review of submission
{$submissionId} has been set by the editor, {$editorName}, on behalf of
the reviewer, {$reviewerName}."; read from the stored events, not on
screen); for "abc", none. Mechanism: OJS `ReviewerGridHandler::reviewRead()`
writes the event before `PKPReviewerGridHandler::reviewRead()` stores
the value. On OMP, whose subclass is empty, both answered 200, the value
was ignored, and the op marked the review considered: the row read
"Complete" with "Thank Reviewer" and "Revert Decision", Review Details
"Review Completed: …", one `log.review.reviewConfirmed` event. Kept
script as f-a58 (`PARTS=legacy`).
Issue report: [pkp-e2e#1116](https://github.com/jardakotesovec/pkp-e2e/issues/1116) ([docs/issues/U27-A60-unknown-recommendation-logged-then-server-error.md](../issues/U27-A60-unknown-recommendation-logged-then-server-error.md)).

<a id="fn-omp1"></a>
**f-omp1** — Mechanism in notes b, i, o: recommendation roster passed only
by `ojs-main DashboardHandler`; the authoritative per-app switch is
`Application::hasCustomizableReviewerRecommendation()` — `true` in OJS,
`false` in OMP (code-read 2026-08-29) — which the Review Details windows
and the OJS-only Mark-as-Complete gate follow (`isOJS()`, note i; probed
2026-08-29: OMP button enabled at once, no recommendation surface;
2026-09-17: the review-form half of the gate does run on OMP, note i);
reviewer groups resolved per stage via
`getUserGroupsByStage($contextId, $stageId, ROLE_ID_REVIEWER)`. The
author-side absence and the empty "Recommendation:" letter label are
recorded in review-stage-and-rounds (its own register), probed live
2026-07-31.

<a id="fn-omp2"></a>
**f-omp2** — Live-probed 2026-08-02 (OMP, both stages; re-driven in the
claim check the same day): the opening roster
listed Internal and External Reviewers alike on an internal and an external
round; name searches filtered correctly per stage (positive and negative
controls), as did the underlying reviewers listing queried per stage.
Mechanism: the server-rendered panel builds its initial list without the
review-stage filter that its own request parameters carry
(`PKPSelectReviewerListPanel`); the search's refetch goes through the
reviewers listing, which applies it. Driven 2026-09-28 (OMP, two runs;
Internal Review, Round 1, as the Press Editor): the opening list showed a
person holding only External Reviewer beside an Internal Reviewer; a
search for him answered "No items found." while the Internal Reviewer
was found; after a reopen, "Select Reviewer" on him in the opening list
and "Add Reviewer" showed "{name} was assigned to review this submission
and sent an email notification." under the heading "Internal Review
(Round 1)", the add request answering 200 with `status: true`; his row
read "Request Sent" on the same page and after a reload, and signed in as
him, his list showed "Please accept or decline this request by …" with
"Respond to request", the review page opening on "1. Request".
Issue report: [pkp-e2e#723](https://github.com/jardakotesovec/pkp-e2e/issues/723) ([docs/issues/U27-OMP2-press-add-reviewer-list-both-stages.md](../issues/U27-OMP2-press-add-reviewer-list-both-stages.md)).

<a id="fn-omp3"></a>
**f-omp3** — Test run 2026-09-12 (scenario 11; the two messages read from
Mailpit the same day): the OMP message's body read `… in {$journalName}.`
verbatim, while the OJS message read the scratch journal's name in that
place. The template text was the same in both apps' own `locale/en/emails.po`
(`emails.reviewerUnassign.body`, the 2026-08 unassign template of note k):
it named `{$journalName}`, the journal-only variable, where the app-neutral
context-name variable belongs, so a press left the placeholder as typed.
Retired 2026-11-09: fixed by `pkp/omp#2563` (`main`, merge `f81f129c82`,
patch `14f4d2670a`, the reviewed head `8eff1e8c2c` unchanged; with the
pointer bump to pkp-lib `8c3971dd1e`, `pkp/pkp-lib#13768`), whose OMP
`emails.reviewCancel.body` and `emails.reviewerUnassign.body` use
`{$contextName}`; `stable-3_5_0` (`pkp/omp#2529`, merge `ae1d900d35`)
never had the fault. Walked that day at the merge commit on a freshly
loaded PKP dataset fleet, OMP
(`checks/sync/pkp-lib-13646/side.sh main merged`; the same kit read the base and the PR head on 2026-11-06, the
head already storing `{$contextName}` in both emails and the base
`{$journalName}`): after the upgrade 3.5.0.6 → 3.6.0.0, whose
`I12903_ReviewerUnassignEmailTemplate` installs both, the stored English
"Review Cancel" and "Reviewer Unassign" texts carry `{$contextName}` and
no `{$journalName}`; a fresh install takes the new text. PKP's `main`
dataset dump was built before the fix, so a fleet loaded from it still
stores the old text until PKP rebuilds the dump.
Issue report: [pkp-e2e#690](https://github.com/jardakotesovec/pkp-e2e/issues/690), retired with the fix; the report and its walk deleted. The team's copy `pkp/pkp-lib#13646` (2026-10-28).

<a id="fn-omp5"></a>
**f-omp5** — Driven 2026-09-17 (OMP, three runs): "Save Changes" pressed
in the just-opened "Modify Review" window of an unanswered request, nothing
typed: the save call answered 200, the window closed, the row read "Review
Submitted" with "Read Review" and the menu of an answered row, the view
window "Last modified by {name}", "Review Submitted: …" and "-" in both
blocks; the assignment read both dates = the save's second and `step` 4.
OJS control: the same press sent no request, "This field is required."
under the empty "Recommendation".
Settled by pkp/pkp-lib#13467 (note f-a40): driven 2026-10-07 on OMP
submission 17, Paul Hudson's unanswered request, "Save Changes" in the
just-opened window: at the PR head `b08afde8b5` the save sent
`{"comments":""}`, answered 200, the window closed and the row stayed
"Request Sent", with no comment row stored; at the tip `f8285b0b8f` the
same save turned it "Review Submitted" with both dates set and `step` 4.
Reversed by pkp/pkp-lib#13653 (pkp/pkp-lib#13664, pkp-lib `3ed5d1c3b3`,
merged 2026-11-14; ui-library `836c01b5`): `ReviewAssignmentController::editReview()`
now completes the review when `$isReviewUpdated || !$reviewAssignment->getDateCompleted()`,
under the comment "Saving stands in for the reviewer's submit". Driven
2026-11-16 (OMP, scratch press, the Press editor and an assigned Series
Editor, two runs; OJS control on a scratch journal): "Save Changes" as the
window opened on an unanswered and an accepted request, and after a
comment typed and deleted on each, sent `{"comments":""}`, answered 200
and turned the row "Review Submitted" with "Read Review"; the refetched
assignment read `dateCompleted` = the save's second and `step` 4, the view
window "Last modified by {name}" over "Review Submitted: …" with "-" in
both comment blocks, and the reviewer's list "Review submitted on {date}"
under "All assignments" and "Completed". OJS: the same presses sent no
request and showed "This field is required." under the empty
"Recommendation"; the row stayed "Request Sent" or "Request Accepted".

<a id="fn-omp6"></a>
**f-omp6** — Seen 2026-09-05 in the view window of a form-based review on a
press and driven 2026-09-17 (OMP) in both windows of a request carrying a
review form: the block's title is the form's own, the line under it the
fixed string "The questions this journal asks reviewers to answer."
(`editor.review.reviewerForm.description.default`, lib/pkp
`locale/en/editor.po`), shared by OJS and OMP with no press override.
Issue report: [pkp-e2e#687](https://github.com/jardakotesovec/pkp-e2e/issues/687) ([docs/issues/U27-OMP6-press-review-form-line-says-this-journal.md](../issues/U27-OMP6-press-review-form-line-says-this-journal.md)).

<a id="fn-ops1"></a>
**f-ops1** — Code+registry inspection 2026-08-27 (pkp/ops main
5b7157a984): of the pkp/pkp-lib#13035 companion changes, OPS took only the
`registry/minifiedScripts.txt` swap — its `registry/emailTemplates.xml` has
no `REVIEWER_UNASSIGN` entry, `locale/en/emails.po` carries no
`emails.reviewerUnassign.*` / `emails.reviewCancel.*` keys, and
`dbscripts/xml/upgrade.xml` lacks the `I12903_ReviewerUnassignEmailTemplate`
migration (ojs and omp carry all three). `ReviewerNotifyActionForm::
initData()` calls `Repo::emailTemplate()->getByKey($contextId,
'REVIEWER_UNASSIGN')` and immediately calls `->getData('key')` and
`->getLocalizedData('body')` on the result, so the missing template yields
a null-method fatal before the unassign window renders. Not live-probed —
no OPS screen reaches the window on a default install (absence note p).
Overturned 2026-08-27 (maintainer ruling, interactive session + registry
check at ops 94f6bbc59a): OPS has never shipped reviewer-flow email
templates — its `registry/emailTemplates.xml` contains no `REVIEW_REQUEST`,
`REVIEW_REMIND` or `REVIEW_CANCEL` either (a single `REVIEW*` hit, the
author-response round template, vs 19 `REVIEW*` registrations in OJS's) —
so the #12903 app-side companion (template + locale + migration) was never
applicable to OPS's baseline; the only piece OPS needed, the
`minifiedScripts.txt` swap, it received. Ruling: OPS has no review
process, so `REVIEWER_UNASSIGN` cannot be relevant there; the earlier
"latent fault" framing measured OPS against the OJS/OMP baseline instead
of its own.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Reviewers panel | workflow → Review → Review Round {N} → "Reviewers" | VUE-046 · AFFW-486, 488..501, 503 |
| Add Reviewer window | Reviewers panel → "Add Reviewer" | AFFW-621..624 · VUE-016 · AFFW-213..215, 217..224 |
| Create New Reviewer | Add Reviewer window → link | AFFW-626..630 · MAIL-038 |
| Enroll Existing User | Add Reviewer window → link | AFFW-631..633 |
| Shared request form footer | all three add modes | AFFW-634..641 · GRID-026 |
| Default (fallback) add form | add modes without a search surface | AFFW-625 |
| Edit Review window | row menu → "Edit" | AFFW-642..644 · GRID-026 · MAIL-026 · NOTIF-048 |
| Send Reminder window | row button (overdue only) | AFFW-646..648 · MAIL-042 |
| Automatic reminder emails | scheduled, per due assignment | JOB-012 · MAIL-043, 046 |
| Review Details window (view · modify) | row button "Read Review" / row menu → "Review Details"; "Modify Review" inside | AFFW-655..663 · VUE-068 · AFFW-504, 657 |
| Review export (download) | Review Details → "Download Review Form" | AFFW-668 |
| {OJS} recommendation control | Review Details window (display) · Modify Review (select) | AFFW-664 · GRID-086 |
| {OMP} recommendation absence | Review Details windows | AFFW-665 · GRID-098 |
| Thank Reviewer window | row button | AFFW-645 · MAIL-034 |
| Revert / ORCID confirm dialogs | row actions | AFFW-490, 506 |
| Unassign / Cancel window | row menu | AFFW-649..650 · MAIL-041 |
| Reinstate window | row menu (cancelled rows) | AFFW-651 · MAIL-039 |
| Resend Request window | row menu (declined rows) | AFFW-652 · MAIL-040 |
| Email Reviewer window | row menu | AFFW-653 |
| Editorial Notes window | row menu → "Editorial Notes" | AFFW-654 |
| Log Response side modal | row menu | AFFW-501, 505 · VUE-067 |
| History side modal | row menu → "History" | AFFW-498, 708 |
| Reviewer task ("Review pending.") | reviewer's task list | NOTIF-019 |
| Reviewer interests lookup | create form + search list | API-048 |
| Assignment data shape | review assignments on the submission payload | SET-020 |
| Request emails | keys REVIEW_REQUEST / REVIEW_REQUEST_SUBSEQUENT | MAIL-044, 045 |

## Reference — code anchors

- `lib/pkp/classes/controllers/grid/users/reviewer/PKPReviewerGridHandler.php` — the remaining legacy window ops (the `readReview` op is deleted), role map, author denial
- `lib/pkp/api/v1/submissions/reviewAssignments/ReviewAssignmentController.php` — Review Details endpoints: assignment fetch/rating, consider (viewed / mark as complete), review fetch/modify
- `ojs-main/controllers/grid/users/reviewer/ReviewerGridHandler.php` (recommendation by proxy) · `omp-main/…/ReviewerGridHandler.php` (empty)
- `lib/pkp/controllers/grid/users/reviewer/form/` — `ReviewerForm`, `AdvancedSearchReviewerForm`, `CreateReviewerForm`, `EnrollExistingReviewerForm`, `EditReviewForm`, `ReviewReminderForm`, `ThankReviewerForm`, `ClearReviewForm`, `UnassignReviewerForm`, `CancelReviewForm`, `ReinstateReviewerForm`, `ResendRequestReviewerForm`, `EmailReviewerForm`, `ReviewerGossipForm`, `traits/HasReviewDueDate`
- `lib/pkp/classes/submission/action/EditorAction.php` — assignment creation + request mail
- `lib/pkp/classes/submission/reviewAssignment/ReviewAssignment.php` — status machine; `lib/pkp/schemas/reviewAssignment.json`
- `lib/pkp/classes/submission/maps/Schema.php::getPropertyReviewAssignments()` — row serialization and visibility
- lib/ui-library `src/managers/ReviewerManager/` — table, cells, actions, log-response modal; `ReviewDetailsModal.vue` / `ReviewDetailsEditModal.vue` / `ReviewDetailsRating.vue` + `useReviewDetails` / `useReviewDetailsForm` / `useReviewAssignment` / `useReviewContent` — the Review Details view & modify windows
- lib/ui-library `src/components/ListPanel/users/SelectReviewerListPanel.vue` · `SelectReviewerListItem.vue` + `lib/pkp/classes/components/listPanels/PKPSelectReviewerListPanel.php` — reviewer search
- `lib/pkp/classes/submission/reviewer/ReviewerAction.php` — response recording (log response)
- `lib/pkp/jobs/email/ReviewReminder.php` (send) · `lib/pkp/classes/task/ReviewReminder.php` (clock, owned by review setup)
- `lib/pkp/classes/mail/mailables/` — `ReviewRequest`, `ReviewRequestSubsequent`, `ReviewerRegister`, `EditReviewNotify`, `ReviewRemind`, `ReviewRemindAuto`, `ReviewResponseRemindAuto`, `ReviewAcknowledgement`, `ReviewerUnassign`, `ReviewCancel`, `ReviewerReinstate`, `ReviewerResendRequest`
- `lib/pkp/api/v1/vocabs/PKPInterestController.php` — interests lookup
