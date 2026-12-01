---
name: submission-wizard
status: verified
---

# Submission wizard {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

The submission wizard is how new work enters the journal. A signed-in user
starts on the **Make a Submission** screen and answers a few framing
questions: title, language, section. What the journal asks depends on its
setup. They then land in a guided multi-step wizard: upload files, enter
details, list contributors, answer the editors' questions, then review
everything and submit. The wizard saves the author's work automatically as
they go. It can be left and resumed at any time, its settings (language,
section) can be changed midway, and it can be cancelled outright. Submitting
hands the work to the editorial team and triggers the acknowledgement emails
and editor notifications.

This spec covers the step flow and its gates: starting, filling, saving for
later, changing settings, cancelling and submitting. It also covers the
closing screens (Saved for Later, Submission complete, Submission cancelled).
The file panel and the contributor panel have their own mechanics, described
in *Submission files* and *Contributors & affiliations*. The other embedded
panels likewise belong to their own features (see *Cross-feature
interactions*).

## Actors & permissions

**The submitting author** means the account that started the draft. It holds
an author's assignment on the submission from the moment the draft is
created. A **draft** (also called an *incomplete submission*) is a submission
that has been started but not yet submitted. Site-wide baseline: every action
below requires signing in. A signed-out visitor who reaches a wizard address
gets the Login page.

| Action | Who may — and when |
|--------|--------------------|
| **Open the Make a Submission start screen** | • any signed-in user, whatever their roles. The screen itself then decides whether they may proceed (Rule 3) <sup>c</sup> |
| **Start a submission** (press "Begin Submission") | • Author: with their existing role<br>• Journal Manager: with their existing role. On a journal or press only while an author-role group allows self-registration (Rule 3) [A25](#a25); a Preprint Server Manager either way<br>• an Editor who is also an Author: under the role they pick in "Submit As" (Rule 4a). On a preprint server a Preprint Server Manager who is also an Author picks the same way [OPS1](#ops1)<br>• a Section Editor who is also an Author: only as Author. "Submit As" also offers "Section editor", but "Begin Submission" refuses it ⚠ [A14](#a14). On a preprint server a Moderator who is also an Author is not offered the Moderator role and submits as Author<br>• Section Editor with no other role: admitted, but silently enrolled in an author-role group, as in Rule 3a, and their submission is made under that new role instead of their editorial one ⚠ [A9](#a9). A pure Site Administrator likely gets the same treatment; this is unverified, and recorded as an open question ([A9](#a9)). On a preprint server a Moderator with no other role is enrolled on merely opening the start screen [OPS2](#ops2).<br>• any other signed-in user: admitted while an author-role group allows self-registration (Rule 3), and enrolled on "Begin Submission" in an author-role group, not always "Author" (Rule 3a) [A23](#a23). Otherwise they get the "Not Allowed" page. On a preprint server the enrolment happens on merely opening the start screen, so that page shows only on their first visit ⚠ [OPS2](#ops2) <sup>c</sup> |
| **Open a draft's wizard** (fill, autosave, change settings, save for later, submit) | • the submitting author: their own draft. On a press, a submission made in the "Chapter Author" role opens, but none of its saves goes through (Rule 9b) [OMP4](#omp4)<br>• Journal Manager; Site Administrator: any draft in the journal<br>• assigned Section Editor: drafts a Journal Manager has assigned them to as a participant, through the Participants panel on the draft's workflow screen (see *Stage participants*) <sup>f</sup> |
| **Cancel a draft** (the footer "Cancel" control, Rule 16) | • the submitting author; Journal Manager; Site Administrator. Only they are shown the control. Behind the scenes the deletion is refused for anyone else; that is a safeguard, not a testable step, because no other role has a control to press. On a preprint server the author's own cancel is refused too ⚠ [OPS3](#ops3) <sup>o</sup> |
| **See the Saved for Later / Submission complete / Submission cancelled screens** | • whoever may open the underlying submission. The cancelled screen names no submission and shows for anyone signed in <sup>n</sup> |
| **Reach the wizard from the reader site** ("Make a Submission" block, {OJS OMP}) | • any visitor, once a Journal Manager has enabled the block (Rule 1). It links to the journal's submissions information page, which in turn leads to the wizard <sup>a</sup> |

## Fields & validation

These are the fields of the start form (Rule 4). Later steps embed forms
owned by other features (see *Cross-feature interactions*). What the wizard
itself enforces before submission is Rule 13.

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Before you begin | — | Informational text. Shown only when the journal has configured start-of-submission guidance. |
| Title | Yes | One-line rich text. It becomes the submission's title. |
| Submission Language | Yes | Radio list. Shown only when the journal accepts submissions in more than one language. |
| Section {OJS OPS} | Yes | Radio list. Shown only when the author has more than one section open to them; with one open section it is chosen silently (Rule 4). Selecting a section with a policy shows that policy under the list. A press asks for Submission Type instead [OMP1](#omp1). |
| Submission Type {OMP} | Yes | "Monograph: Authors are associated with the book as a whole." or "Edited Volume: Authors are associated with their own chapter." [OMP1](#omp1) |
| Submission Checklist {OJS OPS} · Submission Requirements {OMP} | Yes | The journal's checklist with one confirmation box: "Yes, my submission meets all of these requirements." Shown only when a checklist is configured. <sup>d</sup> |
| Submit As | Yes | Radio list of the roles the user may submit under. Shown only when the user holds two or more roles with submission access. Which roles it lists, which one it preselects and its description: Rule 4a. <sup>d</sup> |
| Privacy Consent | Yes | "Yes, I agree to have my data collected and stored according to the privacy statement." Shown only when a privacy statement is configured. |
| Copyright (Review step) | No, but Submit stays disabled until ticked (Rule 14) | "Yes, I agree to the copyright statement." Shown on the Review step only when the journal has a copyright notice. The submission check never flags it, yet "Submit" does not enable while it is unticked (Rule 14). |

## Rules & state

1. <a id="ways-in"></a>**Ways in.** Signed in, the dashboard sidebar offers
   "Start A New Submission", which opens the **Make a Submission** start
   screen, except from inside the wizard, where pressing it leaves the
   open step on screen ⚠ [A29](#a29). On the reader site of a journal or
   press, the "Make a Submission" sidebar block links to the journal's
   submissions information page, whose own controls lead to the same
   screen. That block is installed with the
   app but switched off until a Journal Manager enables the plugin and
   places the block in the sidebar. A preprint server does not install this
   block. Old bookmarked wizard addresses from earlier versions forward to
   the current wizard. <sup>a</sup>
2. **Open or closed.** When the journal has stopped accepting submissions,
   the sidebar's "Start A New Submission" entry disappears. The start screen
   is still reachable at its own address, for example from a bookmark kept
   from when submissions were open, but it shows only the notice "This
   journal is not accepting submissions at this time. Visit the workflow
   settings to allow submissions." ⚠ [A3](#a3). Starting a new submission is
   refused. An already-started draft, however, can still be opened, filled
   and submitted ⚠ [A1](#a1). <sup>b</sup>
3. **Start-screen gates.** The start screen turns a user away with a
   "Not Allowed" page in two cases:
   - *No role that may submit.* None of their roles works in the
     Submission stage (a tick in that column of Settings › Users & Roles
     › "Roles", as an Editor's and a Section Editor's role has), and no
     author-role group of the journal permits self-registration:
     "You are not allowed to submit to this journal because authors must
     be registered by the editorial staff…". A preprint server asks
     instead whether they hold a manager or author role there, and shows
     the page only on a first visit, which enrols them anyway (Rule 3a).
     On a journal or press this catches a Journal Manager with no other
     role (their stock role works in no stage), although a submission
     they start goes through, made in the manager role ⚠ [A25](#a25).
   - *Every section closed* {OJS OPS}. Every section is closed to them:
     "…submissions to all sections of this journal have been deactivated
     or restricted…". A section is closed when it has been deactivated,
     or when it is restricted to editorial roles and the user is not a
     Site Administrator, Journal Manager, Editor, Production Editor,
     Section Editor or Guest Editor.

   On a preprint server either explanation renders as a raw locale code
   under the heading ⚠ [OPS7](#ops7). The gate weighs the author-role
   groups (Rule 3a) as a set: a press ships two that allow
   self-registration, "Author" and "Chapter Author", so switching it off
   on "Author" alone leaves the way in open; the page appears only once
   it is off on both {OMP}. On a journal or preprint server only "Author"
   does. <sup>c</sup>
3a. **The role a user without one is given.** A user with no submitting
    role who passes the gates (Rule 3) gets no "Submit As". Pressing
    "Begin Submission" enrolls them in one of the journal's author-role
    groups, self-registering or not (as installed, "Author" and
    "Translator" on a journal; "Author", "Chapter Author", "Translator"
    and "Volume editor" on a press), and the submission is made in it.
    No rule decides which one. On PostgreSQL (other databases untested):
    - While the Author role has never been edited, it is "Author".
    - Once a Journal Manager has saved a change to the Author role
      (Settings › Users & Roles › "Roles", "Edit", "OK"), even one saved
      back in a second "Edit", it is "Translator" on a journal and
      "Chapter Author" on a press. Once "Chapter Author" has been edited
      too, it can be any of the press's author roles: "Translator",
      "Volume editor" and "Author" have been seen ⚠ [A23](#a23). A
      submission made as "Chapter Author" cannot be saved (Rule 9b)
      [OMP4](#omp4).

    A preprint server has one author-role group, "Author". Merely
    opening the start screen enrolls in it every user who holds no
    manager or author role there and is not a Site Administrator, a
    Moderator included, self-registration or not ⚠ [OPS2](#ops2).
    <sup>c</sup>
4. **The start form.** The screen is headed "Make a Submission" and carries
   the start form (fields above), ending in the primary button
   "Begin Submission". Only sections open to the author (Rule 3) are
   offered. When exactly one is open, it is applied without being shown.
   A press asks for the Submission Type instead of a section
   [OMP1](#omp1). Leaving the screen before pressing "Begin Submission"
   asks nothing, even with a title typed. In a window as narrow as a
   phone's, the "Title" box gets no width, so no title can be typed and
   the form cannot be sent ⚠ [A22](#a22). <sup>d</sup>
4a. **"Submit As".** The list offers the user's roles with submission
    access, and the first one listed is selected when the form opens.
    - No app fixes the order of the list, so which role is preselected
      depends on the install. On the seeded journal, press and server the
      editorial role is listed first and selected; on a scratch journal
      or preprint server "Author" was listed first ⚠ [A21](#a21).
    - On a journal or press the stock Journal Manager role has no
      submission access, so a Journal Manager who is also an Author gets
      no choice. A preprint server's manager role has it: a Preprint
      Server Manager who is also an Author is offered "Author" and
      "Preprint Server manager" [OPS1](#ops1).
    - A Section Editor who is also an Author is offered "Section editor"
      ("Series editor" on a press), which "Begin Submission" refuses
      [A14](#a14). A preprint server does not offer its Moderator role.
    - The description reads "Select the role that best describes your
      contribution to this submission." With a manager-level editorial
      role among the options ("Journal editor", "Press editor",
      "Preprint Server manager") it adds "Select an editorial role if you
      want to edit and publish this submission yourself."
    <sup>d</sup>
5. **Begin Submission creates the draft.** Pressing "Begin Submission"
   creates the submission immediately, with the entered title, the chosen
   language, section or type, and the chosen submitting role. It then opens
   the wizard at its first step. The draft already carries a submission
   date, the moment it was created, until "Submit" replaces it (Rule 14)
   ⚠ [A26](#a26). When submitting in an author-role group, the
   author is also placed on the submission's Contributors list, as its
   primary contact, whether or not the author's profile carries an
   affiliation (an empty affiliation is a legitimate profile state).
   Submitting under an editorial role chosen in "Submit As" makes the
   submitter the submission's only participant, in that role, with no
   Author entry, and leaves the Contributors list empty (Rule 12b). The
   button shows a spinner while the wizard loads. <sup>e</sup>
5a. **A refused "Begin Submission".** In two cases "Begin Submission"
    makes no draft and the start form stays as filled:
    - The browser has signed in afresh in another tab since the form
      opened (signed out and back in there). The notice "The form could
      not be submitted. You may have been logged out. Please reload the
      page and try again." shows for a few seconds. A reload empties the
      form.
    - {OJS OPS} The section picked was deactivated while the form was
      open.
      "This section is no longer receiving submissions." shows under
      "Section", the foot of the form reads "Please correct one error."
      with "Go to Section: This section is no longer receiving
      submissions.", and the notice "The form was not saved because 1
      error(s) were encountered. Please correct these errors and try
      again." shows. A reload no longer offers the section. On a
      preprint server both places read
      "##api.submission.400.inactiveSection##" instead ⚠ [OPS12](#ops12).
    <sup>e</sup>
6. **A draft persists until submitted or cancelled.** The draft appears on
   the author's My Submissions list as an incomplete submission, with
   "Complete submission" in its row (see *My Submissions*). On a preprint
   server the row's stage reads "Production", not "Incomplete"
   ⚠ [→ My Submissions OPS1](U22-my-submissions.md#ops1). "Complete
   submission" opens the draft's wizard address, which has no "#…" part.
   The link on the Saved for Later screen and in its email (Rule 10) is
   the same address, and can be bookmarked from there. A submitted submission's wizard
   address shows the "Submission complete" screen instead (Rule 15).
   <sup>f</sup>
6a. **Where a draft reopens.** The wizard address opens an unfinished
    draft at the step "Save for Later" last recorded:
    - "Save for Later" records the furthest step the draft had reached,
      whichever step it is pressed on. A draft that reached "Review" and
      was saved from "Details" reopens on "Review".
    - A wizard reopened at the recorded step counts every step up to it
      as reached, so "Save for Later" pressed on "Upload Files" in that
      visit records the same step again ("Review" in the example above).
    - Moving between steps does not record the step reached, so a draft
      never saved for later reopens at the first step, "Upload Files".
    - Inside the wizard the address bar ends in the open step
      ("…#contributors"). Loading an address with that "#…" part, by a
      reload or from a bookmark taken from the address bar, opens
      "Upload Files" whatever step the draft recorded, with every later
      step unreached in the step rail. "Save for Later" pressed after
      that records "Upload Files", and the draft reopens there from then
      on ⚠ [A24](#a24).
    <sup>f</sup>
7. <a id="steps"></a>**The steps.** The wizard's step rail shows, in order:
   **Upload Files**, **Details**, **Contributors**, **For the Editors**
   (titled **For Readers** on a preprint server [OPS1](#ops1)), and
   **Review**. When the journal asks authors to suggest reviewers, a
   **Reviewer Suggestions** step sits before Review {OJS OMP}. What each
   step carries:
   - *Upload Files*: the submission file panel (see *Submission files*).
     Each file is labeled with a file type. On a preprint server this step
     manages the preprint's galleys, the files readers will get, through
     its own "Files" panel: "Add File" first asks for the galley's label,
     then the upload asks for the file's Preprint Component before
     accepting the file [OPS1](#ops1). On a draft that already had a
     galley when the wizard was opened, a further galley's upload window
     stays open after uploading, and "Files" lists the new label
     without a file until a reload ⚠ [OPS8](#ops8). Pressing the list's
     "Order" puts a drag handle on each galley and offers "Done" and
     "Cancel ordering". The author drags the galleys into a new order, and
     "Done" saves it: the list keeps it after a reload. "Cancel
     ordering" leaves the order as it was.
     <sup>[fn-ops11](#fn-ops11)</sup>
   - *Details*: title and abstract. The title arrives pre-filled from the
     start form. Keywords, a plain language summary, a references box,
     data citations, a data availability statement, and a Funders list
     and a funding statement (under one "Funding" heading) appear only
     when the journal's setup asks for them. On a press this
     step also lists the book's Chapters [OMP1](#omp1).
   - *Contributors*: the contributors panel (see *Contributors &
     affiliations*). A submitter who chose "Author" is already listed
     (Rule 5).
   - *For the Editors*: the descriptive metadata the journal asks
     authors for (subjects, disciplines, supporting agencies, coverage,
     rights, source, type). An item switched on with "Do not request…"
     chosen ("Do not request subjects from the author during
     submission.") is not shown. The step also carries categories when
     the journal lets authors pick them, and a comments box, which is
     always present:
     "Comments for the Editor" on a journal, "Cover Note to Editor" on a
     press, "Comments for the Moderator" on a preprint server. A press adds
     an optional Series choice here [OMP1](#omp1).
     A preprint server adds a License choice and a required "Relation
     status" question [OPS1](#ops1).
   - *Reviewer Suggestions* {OJS OMP}: the suggestions panel (see
     *Reviewer suggestions*). Present only when enabled.
   - *Review*: Rules 12 to 12b.
   Above the rail the wizard names the submission (number, contributors,
   title, as they are filled in). On a journal or preprint server with
   more than one open section or more than one submission language it
   also states what is being submitted, for example "Submitting to the Articles
   section in English.", with a "Change" control (Rule 11). A press states
   the work type instead ("Submitting a Monograph."). <sup>g</sup>
8. **Moving between steps.** "Continue" advances one step. "Back" returns
   one step and is absent on the first step. Completed and current steps
   can be reopened directly from the step rail; a move by "Continue" or
   from the rail saves the step being left (Rule 9). Steps not yet
   reached are not clickable there. Each step change updates the browser
   tab title ("Make a Submission: {step}") and the address bar, so the browser's own
   Back button also steps backwards through the wizard. Editing just the
   "#…" part of the address on an open wizard, though, opens any step, even
   ahead of progress. The submission check (Rule 12) runs only when Review
   opens this way. Reloading, or pasting an address with a "#…" part into
   a new tab, opens "Upload Files" instead, whatever step the "#…" part
   names (Rule 6a) [A24](#a24). <sup>h</sup>
8a. **A narrow window.** In a window too narrow for the full step rail
    (narrower than about 1070 pixels), the rail should collapse to
    "{n}/{total} steps" with a "Show all steps" control. Narrowing a
    window with the wizard already open does collapse it. A wizard opened
    or reloaded in a narrow window, though, often keeps the full rail
    running past the right edge, and the page scrolls sideways
    ⚠ [A10](#a10):
    - On a journal or press, every load at phone width (375 to 540
      pixels) keeps the full rail, and so do some loads at 700 to 900
      pixels. A load at 600 pixels collapses.
    - A preprint server collapses on every load, at every width.

    The "Make a Submission" start screen before the wizard has a
    narrow-window fault of its own (Rule 4, [A22](#a22)).
    <sup>h</sup>
9. <a id="autosave"></a>**Autosave.** The wizard saves the author's
   changes by itself, never keystroke by keystroke:
   - *Moving to another step*, by "Continue" or from the step rail, saves
     the changes made on the step being left at once, even straight
     after typing.
   - *Staying on a step*, the wizard saves on a timer instead. A change
     is saved once a minute has passed since the last save, the time the
     footer gives as "Last saved" (counted from the page load while
     nothing has been saved), not a minute after typing stops. Text typed
     straight after opening the wizard is saved about a minute after the
     opening; text typed 40 seconds after opening it, about 20 seconds
     after the typing. Text typed once that minute has run out is saved
     within a second of its first key, while it is still being typed, so
     only its first letters go then and the rest a minute later
     ⚠ [A18](#a18). A step with no change sends nothing.
   - *The footer* flashes "Saving" while a save runs and then ticks "Last
     saved {n} seconds ago". It already shows a "Last saved" time on
     first arriving, before any save has actually run ⚠ [A4](#a4).
   - *Leaving the wizard* for another address (My Submissions, say) sends
     nothing and asks nothing. A change typed within a minute of the last
     save is lost: reopened, the draft shows the old text, with no
     "Unsaved Changes" dialog ⚠ [A15](#a15). A change typed after that
     minute keeps only what the timer had already sent, often just its
     first letters [A18](#a18).
   <sup>i</sup>
9a. **A lost connection.** The wizard notices a lost connection only
    when a save fails. The footer then switches to "Reconnecting", unsent
    changes are kept in the browser, and both "Save for Later" buttons
    and "Submit" are disabled while the wizard retries on its own at
    growing intervals. Reconnection sends the kept text and re-enables the
    buttons. "Back", "Cancel" and "Continue" never disable. With nothing
    unsaved the wizard never notices the outage: nothing changes on screen
    and "Submit" stays enabled while the network is down. Reopening a
    wizard for which the browser still holds unsaved changes opens an
    "Unsaved Changes" dialog. It offers to restore them ("Yes") or discard
    them ("No, discard unsaved changes"). Whether a reload that lands
    while a retry is being sent keeps the change is not settled
    ⚠ [A28](#a28). <sup>i</sup>
9b. **A save the server refuses.** The server refuses a step's save,
    whether sent by the timer or by "Continue", in these cases:
    - a plain language summary longer than the section's word limit
      (Rule 13) ⚠ [A16](#a16);
    - on a preprint server, a "DOI of the published preprint" typed
      without its web address
      [→ Preprint relations A7](U75-preprint-relations.md#a7);
    - on a press, every save of a submission made in the "Chapter Author"
      role (Rule 3a), the title sent from the start screen included
      ⚠ [OMP4](#omp4).
    <sup>[fn-a19](#fn-a19)</sup>
9c. **After a refused save.** Whatever field was refused, the wizard
    hangs ⚠ [A19](#a19):
    - "Continue" still moves on one step. An "Error" dialog opens, "An
      unexpected error has occurred. Please reload the page and try
      again.", which does not name the field.
    - The footer shows "Reconnecting" and, about four seconds later,
      "Saving" for good, whether or not "OK" is pressed. No retry is
      sent, and nothing changed later in that visit is sent either.
    - Both "Save for Later" buttons and "Submit" stay disabled; "Back"
      and "Cancel" stay enabled. On "Review", "Checking your submission"
      never clears.
    - After a reload, every field the refused save sent shows what it
      held before ("Details" sends title, keywords, abstract and summary
      in one save [A16](#a16)). "Unsaved Changes" offers only changes
      made after the refusal, and "Yes" sends them.
    <sup>[fn-a19](#fn-a19)</sup>
9d. **After signing in afresh in another tab.** Once the browser has
    signed in afresh in another tab (signed out and back in there), the
    server refuses every save from a wizard page opened before. The
    wizard does not hang, but the save never goes through ⚠ [A27](#a27):
    - "Continue" still moves on one step, and the "Error" dialog "An
      unexpected error has occurred. Please reload the page and try
      again." opens.
    - The footer reads "Reconnecting". Over the 90 seconds watched, the
      wizard resends the save four times, about 4, 8, 16 and 32 seconds
      apart; each is refused, and the dialog, once closed with "OK",
      opens again.
    - Both "Save for Later" buttons and "Submit" stay disabled; "Back"
      and "Cancel" stay enabled.
    - A reload opens "Unsaved Changes", and "Yes" sends the kept change,
      ticked categories included.
    <sup>[fn-a27](#fn-a27)</sup>
10. **Save for Later.** "Save for Later" is offered in the header and the
    footer. It finishes any saves in flight, records the furthest step the
    draft has reached (Rule 6a), and lands on the **Saved for Later**
    screen. That screen shows a link back
    into the wizard, labeled with the draft's contributors and title, and
    the note "We have emailed a copy of this link to you at {email}." The
    email with the resume link goes to the signed-in user who pressed the
    button ⚠ [A2](#a2). If saving fails, a "Disconnected" dialog explains
    that the draft could not be saved. <sup>j</sup>
11. <a id="reconfigure"></a>**Change Submission Settings.** The "Change"
    control beside the "Submitting to…" line opens the **Change Submission
    Settings** panel. It offers the submission language (when more than one
    is supported), plus the section on a journal or preprint server, or the
    Submission Type on a press [OMP1](#omp1). Saving applies the change and
    reloads the wizard so every step reflects it. A section change can
    change what the Details step requires (Rule 13). A language change
    saves the language only; the Review step then asks for the new
    language's title, metadata and contributor names. A typed institution
    name, the one copied from the author's profile included, needs the new
    language too: the contributor's "Edit" window refuses to save their
    given name in the new language until the institution's name in that
    language is typed as well, so the author fills in both in the one
    window [A13](#a13).
    With only one language
    and one open section, no "Submitting to…" line or "Change" control
    appears at all. The exception is a press, where the work-type line and
    its "Change" control always remain, because the type can always be
    changed [OMP1](#omp1). <sup>k</sup>
12. <a id="review-step"></a>**The Review step.** Entering Review checks the
    whole submission. "Checking your submission" overlays the panels while
    the check runs. The step then shows one summary panel per earlier step:
    Files (summarizing Upload Files), Details, Contributors, For the
    Editors, Reviewer Suggestions when that step is present (Rule 7)
    {OJS OMP}, and the app-specific panels (a License panel on a preprint
    server [OPS1](#ops1); Chapters on a press [OMP1](#omp1)). On a
    preprint server the Files panel lists the galleys, but only those
    uploaded since the wizard page was last opened or reloaded
    ⚠ [OPS9](#ops9), and in the order they were uploaded: a new order
    saved with "Order" on "Upload Files" does not show there
    ⚠ [OPS11](#ops11). <sup>[fn-ops11](#fn-ops11)</sup> When several
    submission languages are supported, the Details and For the Editors
    panels each appear once per language.
    <sup>l</sup>
12a. **"Edit" on a panel.** Each panel has an "Edit" button that jumps
     back to its step. On a preprint server the "License" and "Relation
     status" panels' "Edit" does nothing: the wizard stays on "Review"
     ⚠ [→ Preprint relations A11](U75-preprint-relations.md#a11). The
     "For Readers" panel's "Edit" opens the step that holds both.
     <sup>l</sup>
12b. **Problems and the confirmation.** Problems are announced in a banner
     ("There are one or more problems that need to be fixed before you can
     submit…") and repeated on the specific item, for example a missing
     abstract on the Details panel. An empty Contributors panel reads "No
     contributors have been added for this submission." as a note, not a
     problem: on its own it raises no banner and "Submit" stays enabled.
     A submission started in an editorial role reaches Review that way
     (Rule 5). When the journal has a copyright notice, a final
     "Confirmation" section asks the author to tick the copyright
     agreement. <sup>l</sup>
13. <a id="submit-gates"></a>**What must be complete to submit.** The check
    behind Rule 12 requires the following in every app: a title in the
    submission language; every contributor's name present in the submission
    language, and likewise any affiliation without a registry identifier
    (how an affiliation gets one is the Contributors panel's affair, see
    *Contributors & affiliations*); every metadata item the journal's setup
    marks *required* (keywords, references, and so on); and a file of every
    file type marked *required to submit* ("A file of the {type} type must
    be uploaded…"). On a journal and a preprint server the section adds its
    own demands: an abstract unless the section waives abstracts, and the
    section's abstract word limit ("The abstract is too long…"). The
    same limit caps the plain language summary (see
    [Publication metadata](U40-publication-metadata.md)), but a summary
    over it never reaches this check: its save is refused on the way
    (Rule 9b) [A16](#a16). A press
    requires an abstract only if its setup says so. A submission whose
    section has since closed is blocked with the section-closed message
    (Rule 17). Submitting the same draft twice, say from a second browser
    tab left on Review, is refused. But the refusal ("This submission has
    already been submitted…") never reaches the screen: the author sees
    only the generic problems banner with nothing flagged below it
    ⚠ [A6](#a6). <sup>m</sup>
14. **Submitting.** On the Review step the primary button reads "Submit".
    It stays disabled until the check passes, every confirmation box is
    ticked, and no failed save has left the wizard "Reconnecting" or hung
    on "Saving" (Rules 9a, 9c). Pressing it asks for confirmation. On a
    journal: "The submission, {title}, will be submitted to {journal} for
    editorial review. Are you sure you want to complete this submission?"
    On a preprint server it ends "…a moderator will review the preprint
    before posting it online.", or, for whoever submitted as "Preprint
    Server manager" or an author a screening plugin lets post
    [OPS1](#ops1), "…you will be able to review your submission and post
    it online." Once confirmed, the draft is submitted to the Submission
    stage (a preprint server's single stage), its submission date becomes
    the moment of submitting [A26](#a26), the side effects fire
    (*Side effects*), and a ticked copyright agreement is recorded in the
    submission's activity log. <sup>m</sup>
15. **Submission complete.** After submitting, the author lands on
    "Submission complete". The screen says the journal has been notified
    and a confirmation email sent. It says so even when no email went out:
    when the journal's acknowledgement setting is off, and when the
    submitter chose an editorial role in "Submit As" ⚠ [A7](#a7). Three
    links are offered: "Review this submission" (the submission's workflow,
    in the author's own view for authors), "Create a new submission", and
    "Return to your dashboard". This same screen answers the wizard address
    of any submitted submission, so a stale wizard bookmark shows it rather
    than an error. On a preprint server the screen has two variants.
    Viewers who cannot post read that a moderator will review and post the
    preprint. Those who can post are invited to post it themselves
    [OPS1](#ops1). The variant follows whoever is looking, not who
    submitted: a manager opening another author's submitted wizard address
    is thanked for "your" preprint and invited to post it ⚠ [OPS4](#ops4).
    <sup>n</sup>
16. **Cancelling.** The wizard footer offers "Cancel" (as a link-style
    control) to the submitting author, a Journal Manager and a Site
    Administrator only. It opens the dialog "Cancel submission", which
    reads "Are you sure you wish to cancel this submission? This will
    delete the submission and all associated data. This action cannot be
    undone." with "OK" / "Cancel". Confirming deletes the draft permanently
    and lands on "Submission cancelled", which offers "Create a new
    submission" and "Return to your dashboard". Nothing is emailed. The
    deleted draft's wizard address afterwards answers only a bare
    page-not-found error, without the journal's design. On a preprint
    server the submitting author's own "Cancel" does not work: confirming
    closes the dialog and nothing else happens. The draft survives, and no
    message explains why ⚠ [OPS3](#ops3). A manager's cancel works there.
    Cancelling is only for drafts. A submitted submission's wizard shows no
    such control; its deletion is the editorial team's (see *Submission
    stage*). <sup>o</sup>
17. <a id="section-closed"></a>**A section that closes mid-draft**
    {OJS OPS}. If the draft's section is deactivated, or restricted to
    editors, after the draft was started, a non-editor reopening the wizard
    gets a "Section Closed" page instead: "{journal} is not accepting
    submissions to the {section} section. If you need help recovering your
    submission, please contact {contact}." The same closure blocks the
    final submit (Rule 13). An editor-only restriction does not block a
    Site Administrator, Journal Manager or Section Editor: their own
    draft's wizard opens and "Review" raises no section complaint.
    Deactivation blocks them like anyone else: reopening their own draft
    in a deactivated section shows the "Section Closed" page, so the
    submit check is never reached. A press has no section at intake,
    so this rule has no press analogue [OMP1](#omp1).
    <sup>p</sup>

## Side effects

All effects fire at the moment of submission (Rule 14) unless noted.

- **Acknowledgement to the submitting author.** Sent when the journal's
  submission-acknowledgement setting is on (a fresh journal defaults to
  emailing all authors) and the submitter chose "Author". A submitter who
  chose an editorial role in "Submit As" gets none [A7](#a7). Per setup,
  the journal's contact can be copied and extra copy addresses added. Both ride as blind copies on the
  submitting author's message only, never as visible copies. A journal or preprint
  server takes several extra addresses separated by commas; a press refuses
  such a list with "This is not a valid email address.", though its own
  help text invites one, so a press copies one extra address only
  ⚠ [OMP2](#omp2). On a preprint server, submitters who
  may post their own preprint are meant to get a variant acknowledgement
  saying they can post it. In practice no acknowledgement reaches them at
  all ⚠ [OPS5](#ops5). <sup>q</sup>
- **Acknowledgement to the other contributors.** When the setting is "all
  authors", every contributor with an email who is not a submitting author
  gets a separate acknowledgement. <sup>q</sup>
- **Section editors are assigned and notified.** The journal's setup can
  pre-assign editorial users per section. Those editors are assigned to
  the new submission and emailed, and it appears on their Dashboard and
  in the submission's Participants list. The assignment
  email itself belongs to *Stage participants*. On any journal created
  after the install's first, the assignment silently fails: nobody is
  assigned or emailed, and the needs-an-editor path below fires instead
  ⚠ [A8](#a8). <sup>q</sup>
- **Editors already on the submission are emailed too.** An editor on the
  submission before it is submitted gets the same email, "You have been
  assigned as an editor on a submission to {journal}", at that moment:
  a Section Editor a Journal Manager added to the draft, and an Editor
  who submitted in that role. A preprint server sends it to neither
  ⚠ [OPS10](#ops10). <sup>q</sup>
- **Managers are told when nobody was assigned automatically.** If the
  section's setup assigned no editor, every Journal Manager, Editor and
  Production Editor gets a task notification ("A new article has been
  submitted to which an editor needs to be assigned.", worded per app)
  and the "needs an editor" email, unless they have unsubscribed from
  that email. Editors already on the submission do not count: the alert
  still goes out when a Section Editor is on the draft or the submitter
  chose an editorial role, and reaches the submitting Editor too
  ⚠ [A17](#a17). The email keeps its journal wording even on a preprint
  server ⚠ [OPS6](#ops6). <sup>q</sup>
- **Activity log.** A "submission submitted" entry always. A "copyright
  agreed" entry when the copyright box was ticked (Rule 14); that entry's
  text currently opens with a raw "{$filename}" placeholder ⚠ [A5](#a5).
  <sup>q</sup>
- **The comments box becomes a discussion.** Text entered in the For the
  Editors step's comments box opens as a discussion on the submission,
  titled as the box is (Rule 7), and the discussion's participants are
  emailed the comment under that same title regardless of the
  acknowledgement setting. Who the participants are is
  the discussion's affair (see *Tasks & discussions*, which owns it and
  the notification email). The one case verified here: with no editor yet
  assigned, the submitting author is the only participant and so receives
  a copy of their own comment. <sup>q</sup>
- **Editorial task templates run.** Any task templates configured for the
  first workflow stage are instantiated on the new submission (see *Tasks &
  discussions*). <sup>q</sup>
- **{OPS} DOIs are assigned.** A preprint server configured to register
  DOIs mints them for the new preprint and its galleys at submission.
  <sup>q</sup>
- **On Save for Later** (Rule 10): the resume-link email goes to the user
  who pressed the button ⚠ [A2](#a2). <sup>j</sup>
- **On Cancel** (Rule 16): the draft and everything attached to it are
  deleted. No email is sent and no log entry survives. <sup>o</sup>

## Settings that modify behavior

All of these are journal-level settings. The intake screens where most of
them live are the subject of *Submission intake configuration*.

- **Accepting / not accepting submissions**: the switch in the journal's
  workflow settings. Switched off, it closes the front door (Rule 2).
- **Start-of-submission guidance, checklist, privacy statement**: each
  configured, or not, in the journal's setup. Configured, they add the
  "Before you begin" text, the Submission Requirements confirmation, and
  the Privacy Consent confirmation to the start form (Rule 4);
  unconfigured, the start form has none of them. A site-wide
  configuration option can substitute the site's privacy statement for the
  journal's.
- **Supported submission languages**: more than one adds the Submission
  Language choice (Rule 4) and the "Submitting to…" line with its "Change"
  control (Rule 11). It also makes the Review step show one Details panel
  and one For the Editors panel per language (Rule 12).
- **Sections** {OJS OPS}: each section's *deactivated* and *restricted to
  editors* flags gate intake (Rules 3, 5a, 17). Its *abstract not
  required* and *abstract word limit* settings shape the Details step's
  demands (Rule 13); the word limit also caps a plain language summary,
  whose save it refuses (Rule 9b). More than one open section adds the
  "Section" choice to the start form (Rule 4) and the "Submitting to…"
  line with its "Change" control (Rule 11). See *Sections*.
- **Metadata asked of authors**: each metadata item the journal's setup
  sets to "ask" or "require" during submission adds its field to the
  Details or For the Editors step (Rule 7). Setting it to "require" makes
  it a submit blocker (Rule 13). Setting the plain language summary
  (Settings › Workflow › Submission › "Metadata") to "require" blocks only
  the submit: the start page's title and every step's save go through
  while the summary is still empty [A20](#a20).
  The install default asks for keywords and references without
  requiring them, so a fresh journal's Details step
  already shows a "Keywords" field, not marked required, and a references
  box.
- **References, data citations, data availability, funders**: the same
  ask/require pattern. They add their sections to the Details step
  (Rule 7).
- **Categories**: "let authors pick categories" plus at least one category
  adds the category picker to For the Editors (Rule 7).
- **Reviewer suggestions** {OJS OMP}: the review settings' "Reviewer
  Suggestion at Submission" toggle adds the Reviewer Suggestions step and
  the Review step's suggestions panel (Rule 7). Turning it off removes
  both. A preprint server has no review settings to offer it. <sup>g</sup>
- **File types marked "required to submit"**: become submit blockers
  (Rule 13). They are configured with the journal's file components (see
  *Submission intake configuration*).
- **Submission acknowledgement**: the "Submission Confirmation" choice on
  the workflow settings' Emails screen: off / submitting author only / all
  authors (the default), plus the copy-to-contact and extra-copy-address
  options (see *Side effects*). Once "Do not send an email." is saved,
  reopening the screen shows none of the three options selected, though
  the off choice stays in force ⚠ [A12](#a12).
- **Copyright notice**: adds the copyright confirmation to the Review step
  (Rules 12b, 14); without one, Review has no Confirmation section.
- **{OPS} Author screening**: by default preprint authors cannot post
  their own preprints. A screening plugin can grant it, which switches the
  confirmation message, the completion screen and the acknowledgement email
  to their can-post variants [OPS1](#ops1).

## Cross-feature interactions

- **Submission files**: the Upload Files step's panel: upload, file type
  prompt, revise, remove. This spec owns only the step's presence and the
  required-file submit gate (Rule 13).
- **Contributors & affiliations**: the Contributors step's panel. This
  spec owns the step, the submitter's auto-listing (Rule 5) and the
  name-language submit gate (Rule 13).
- **Citations & references / Funding**: the references, data-citations and
  funders sections embedded in the Details step.
- **[Publication metadata](U40-publication-metadata.md)**: the meaning of
  the Details / For the Editors metadata fields, and the plain language
  summary sharing the abstract's word limit. The wizard owns only which
  fields appear, which block submission, and what a refused save does
  (Rules 9b, 9c).
- **Reviewer suggestions**: the suggestions panel and what editors later
  do with them. The wizard owns the step's presence gate.
- **Sections**: section configuration (deactivated, editor-restricted,
  abstract policy) whose effects gate this feature.
- **Submission intake configuration**: the settings screens behind most of
  "Settings that modify behavior".
- **My Submissions**: where drafts are listed and resumed from, and the
  entry route into a submitted submission's workflow.
- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#workflow-entry)**:
  where "Review this submission" lands. It is also the home of the submissions interface this wizard
  drives (its create, save-for-later and submit operations are part of that
  feature's interface family). The submission record those operations read
  and write is defined once, in the shared submission definition homed
  there. <sup>r</sup>
- **Submission stage**: where the submitted submission arrives on a
  journal or press. *Production stage* and *Publish, schedule & versions*
  cover a preprint server's post-submission path.
- **Stage participants**: the editor-assigned email sent at submission to
  the editors on the submission.
- **Tasks & discussions**: the comments-for-editor discussion and the
  auto-created tasks.

## Canonical scenarios

Scenarios 1 to 4, 6, 14 and 15 run on the seeded journal with ready
accounts, as do the assigned-editor half of scenario 11 and the
two install-default bullets of scenario 17; the drafts and submissions are
scratch, and so is the section that waives abstracts in scenario 6 on a
preprint server. The others change a journal setting, a section or a
language, so they run on a scratch journal with throwaway accounts, and
scenario 10's second contributor and copy addresses are throwaway too.
The accounts, their passwords, the mail catcher's address and the tooling
recipe are in the footnote. <sup>s</sup>

1. **Start a submission**

   Given: Author, signed in, on the dashboard.

   - **The start screen**: choose "Start A New Submission" in the sidebar:
     the "Make a Submission" screen shows the start form. Type Wizard start
     in "Title", tick the Submission Checklist and Privacy Consent boxes,
     and pick a Section on a journal or preprint server, or a Submission
     Type on a press, if offered.
   - **Leaving with a title typed**: before pressing "Begin Submission",
     open My Submissions from the sidebar: it opens with nothing asked on
     the way out. Choose "Start A New Submission" again and fill the start
     form the same way, Wizard start in "Title".
   - **"Begin Submission"**: press it: the wizard opens on the "Upload
     Files" step, with the new submission's number shown above the heading.
   - **Signed in afresh in another tab**: open My Submissions from the
     sidebar, then choose "Start A New Submission" in the sidebar
     ([A29](#a29)), and fill the start form the same way, with Signed in
     elsewhere in "Title". In a second browser tab, sign out and sign back in; then,
     back on the first tab, press "Begin Submission": the notice "The form
     could not be submitted. You may have been logged out. Please reload
     the page and try again." shows for a few seconds, and the form stays
     as filled. Reload the page: the form is empty. Open My Submissions:
     it lists no draft titled Signed in elsewhere.
   - **No affiliation**: an Author whose profile carries no affiliation
     starts a draft the same way: the wizard opens on "Upload Files", and
     its "Contributors" step already lists them, as primary contact.
   - **Preprint server** {OPS}: Preprint Server Manager, under Settings ›
     Website › Plugins: no "Make a Submission" block plugin is listed, and
     the reader site's sidebar offers no such block.
   - **Control**: Journal Manager on a journal or press, under Settings ›
     Website › Plugins: the "Make a Submission" block plugin is listed,
     switched off. <sup>s</sup>

2. **Fill every step and submit**

   Given: Author, on a fresh draft, at its "Upload Files" step.

   - **Upload Files**: upload one file and press "Continue".
   - **Details**: the title arrives pre-filled; type "An abstract for the
     wizard scenario." as the abstract if the section demands one, and
     press "Continue".
   - **"Back" and the step rail**: on "Contributors" press "Back":
     "Details" shows again, and the browser tab title reads "Make a
     Submission: Details", the address bar's "#…" part changing with the
     step. Press "Back" once more: "Upload Files" shows again and offers
     no "Back" of its own. In the step rail, "Details", already reached,
     reopens directly; "Review", not yet reached, is not clickable.
     Reopen "Details" from the rail and press "Continue".
   - **Contributors**: the step already lists you; press "Continue".
   - **For the Editors**: press "Continue".
   - **Review**: "Checking your submission" clears with no banner. Tick the
     copyright confirmation box if the step shows one (scenario 16) and
     press "Submit": on a journal the dialog reads
     "The submission, {title}, will be submitted to {journal} for editorial
     review. Are you sure you want to complete this submission?"; confirm
     it. The "Submission complete" screen appears with the links "Review
     this submission", "Create a new submission" and "Return to your
     dashboard".
   - **Mailbox**: the acknowledgement email arrives in your mailbox.
   - **"Review this submission"**: press it: the submission's workflow
     opens, and its activity log holds a "submission submitted" entry.
   - **The wizard address after submitting**: open the draft's wizard
     address again: the "Submission complete" screen shows, with no
     "Cancel" control.
   - **The comments box**: on a second draft, in a section with no editor
     assigned, type "Please note the data set is under embargo." in the
     For the Editors step's comments box ("Comments for the Editor" on a
     journal, "Cover Note to Editor" on a press, "Comments for the
     Moderator" on a preprint server's For Readers step) and submit the
     draft the same way: the submission's workflow shows the comment as a
     discussion titled as the box is, and a copy of the comment, under the
     same title, arrives in your mailbox, you being its only participant.
   - **Control**: a draft not yet submitted answers its wizard address with
     the wizard itself, "Cancel" in its footer. <sup>s</sup>

3. **Save for later and resume**

   Given: Author, on the "Details" step of their own draft, no later step
   reached yet.

   - **Autosave**: straight after opening the wizard, type Autosave check
     in "Title" and stop: the footer, which already reads "Last saved…" on
     arriving [A4](#a4), flashes "Saving" about a minute after the wizard
     opened, as it reaches "Last saved 1 minute ago", and then ticks "Last
     saved {n} seconds ago".
   - **A change typed between saves**: when the footer reads "Last saved
     40 seconds ago", type "Typed between saves." in the abstract and
     stop: "Saving" flashes about 20 seconds after the typing, as the
     footer reaches "Last saved 1 minute ago", not a minute after the
     typing. Then leave the step untouched: the footer passes "Last saved
     1 minute ago" again without flashing "Saving", a step with no change
     sending nothing.
   - **"Save for Later"**: press it: the "Saved for Later" screen shows a
     link back into the wizard, labeled with the draft's contributors and
     title, and the note "We have emailed a copy of this link to you at
     {email}."
   - **Mailbox**: the email with that link arrives. <sup>s</sup>
   - **Signed out**: sign out and open the emailed link: the Login page
     shows.
   - **Resume**: sign in <sup>s</sup> and open the emailed link or the
     draft from My Submissions: the wizard reopens on "Details", the furthest
     step the draft had reached, with "Autosave check" in "Title".
   - **Saved from an earlier step**: on a second, fresh draft, press
     "Continue" until "Review", reopen "Details" from the step rail and
     press "Save for Later". Open My Submissions from the sidebar and
     press the draft's "Complete submission": the wizard reopens on
     "Review", the furthest step the draft had reached, not on
     "Details". Reopen "Upload Files" from the step rail, press "Save for
     Later" again and reopen the draft from My Submissions the same way:
     it reopens on "Review" again.
   - **Control**: a third draft, moved to "Details" by "Continue" and never
     saved for later, reopens from My Submissions at "Upload Files".
     <sup>j</sup>

4. **Cancel a draft**

   Given: Author on their own draft; Journal Manager and a Section Editor
   assigned as a participant, each on another author's draft.

   - **The author's own draft**: in the wizard footer press "Cancel": the
     "Cancel submission" dialog reads "Are you sure you wish to cancel this
     submission? This will delete the submission and all associated data.
     This action cannot be undone." Confirm with "OK": the "Submission
     cancelled" screen appears, offering "Create a new submission" and
     "Return to your dashboard", and the draft is gone from My Submissions.
     On a preprint server this bullet passes only for a manager: the
     author's own confirmation closes the dialog and nothing else happens
     [OPS3](#ops3).
   - **Journal Manager on another author's draft**: open its wizard: the
     footer offers "Cancel"; press it and confirm with "OK": "Submission
     cancelled" appears.
   - **The deleted draft's address**: open the wizard address that draft
     had, noted from the address bar before cancelling: only a bare
     page-not-found error shows, without the journal's design.
   - **Mailboxes**: no email arrives, in the author's mailbox or the
     Journal Manager's.
   - **Control**: the Section Editor assigned as a participant to another
     author's draft, opening its wizard, gets "Save for Later" and
     "Continue" but no "Cancel" control. <sup>o</sup> <sup>f</sup>

5. **Change settings midway**

   Given: Author, whose profile carries a typed affiliation, on a draft
   they started as Author in a journal with two open sections and two
   submission languages, and a second journal with one submission
   language and one open section.

   - **The header**: above the step rail the wizard reads "Submitting to
     the {section} section in {language}." with a "Change" control beside
     it.
   - **"Change Submission Settings"**: press "Change": the panel offers the
     section and the language; pick the other section and the other
     language and save: the wizard reloads and the line now names the new
     section and language. On a press the panel offers the Submission Type
     and the language instead [OMP1](#omp1).
   - **Review, one panel per language**: press "Continue" until "Review":
     the Details and For the Editors panels each appear twice, once per
     language.
   - **Review, the new language's values**: on the same "Review", the
     problems banner appears; the Details panel asks for the title in the
     new language, and the Contributors panel for your given name in it:
     "The given name is missing in {new language} for one or more of the
     contributors.", with no complaint about the affiliation copied from
     your profile [A13](#a13). "Submit" is disabled.
   - **Review, the given name typed**: press the Contributors panel's
     "Edit", open your entry's "Edit" window, type your given name in the
     new language and press "Save": the window stays open and refuses,
     with "Please provide affiliation name in the submission primary
     locale." under "Affiliations" [A13](#a13). Nothing is saved. Press
     the window's "Close", then "Continue" until "Review": the
     Contributors panel still names only the missing given name, with no complaint
     about the affiliation, and "Submit" is still disabled.
   - **One section, one language: the start form**: on the second
     journal, open "Make a Submission": the start form shows no
     "Submission Language" list and, on a journal or preprint server, no
     "Section" list either; type Single section in "Title" and press
     "Begin Submission": the wizard opens on "Upload Files", no section
     having been asked for. A press asks for the Submission Type as always
     [OMP1](#omp1).
   - **One section, one language: the wizard header**: above the step
     rail no "Submitting to…" line and no "Change" control appear. On a
     press the work-type line and its "Change" control remain
     [OMP1](#omp1).
   - **Control**: the first journal's draft, reopened from My Submissions,
     still names the new section and language. <sup>k</sup>

6. **Validation blocks an empty submission**

   Given: Author, on a fresh draft, nothing filled in, in a section that
   requires an abstract ("Articles" on the seeded journal).

   - **Straight to Review**: press only "Continue" until "Review": after
     "Checking your submission", the banner "There are one or more problems
     that need to be fixed before you can submit…" appears, with the
     missing items called out on their panels: the required file type on
     Files ("A file of the {type} type must be uploaded…"), the abstract on
     Details (not on a press, Rule 13). "Submit" is disabled.
   - **"Edit"**: press the Files panel's "Edit": the wizard jumps back to
     "Upload Files"; upload a file of the required type and return to
     "Review": the file's complaint is gone.
   - **A contributor named in another language only**: on a second draft,
     whose second contributor has a name in another of the journal's
     languages and none in the submission language, reach "Review": the
     banner appears, the Contributors panel carries the complaint, and
     "Submit" is disabled.
   - **A section that waives abstracts**: on a third draft, in a section
     that does not require an abstract ("Reviews" on the seeded journal),
     leave the abstract empty and reach "Review": the Details panel raises
     no abstract complaint. A press has no section at intake and requires
     an abstract only if its setup says so [OMP1](#omp1).
   - **Control**: with every item fixed, the banner is gone and "Submit" is
     enabled, any copyright box ticked (scenario 2). <sup>l</sup>

7. **The journal stops accepting submissions**

   Given: Journal Manager and Author, on a journal accepting submissions.

   - **The bookmark**: Author: bookmark the "Make a Submission" start
     screen while submissions are open.
   - **Closing**: Journal Manager: switch off accepting submissions in the
     journal's workflow settings.
   - **The sidebar and the bookmark**: Author: the sidebar no longer offers
     "Start A New Submission", and opening the bookmarked start screen
     shows only the notice "This journal is not accepting submissions at
     this time. Visit the workflow settings to allow submissions."
     [A3](#a3).
   - **Control**: Journal Manager: switch accepting submissions back on:
     the author's sidebar entry returns. <sup>b</sup>

8. **A draft outlives the closing**

   Given: Author and Journal Manager, the Author with a draft started
   while submissions were open.

   - **Closing**: Journal Manager: switch off accepting submissions.
   - **The draft**: Author: reopen the draft: the wizard still opens, and
     completing it still submits [A1](#a1).
   - **Control**: on the same closed journal the author's sidebar offers no
     "Start A New Submission" (scenario 7). <sup>b</sup>

9. **A user with no role submits**

   Given: a Journal Manager, an Editor, a Section Editor with no other
   role and an Author of the journal, and two signed-in users with no role
   in it (for example a Reviewer of another journal on the same site, or
   a bare reader account), on a journal whose roles have never been
   edited (Rule 3a).

   - **The start screen**: the first user: open "Make a Submission", type
     No role in "Title" and press "Begin Submission": the wizard opens on
     its first step, "Upload Files".
   - **The account afterwards**: it holds the journal's Author role. On a
     preprint server the enrolment happens on merely opening the start
     screen [OPS2](#ops2).
   - **Self-registration off**: Journal Manager: turn off self-registration
     on every author-role group (on a press that means both Author and
     Chapter Author; turning off Author alone leaves the way in open
     {OMP}).
   - **The roles that may submit**: with self-registration still off, the
     Editor, the Section Editor and the Author each open "Make a
     Submission": each gets the start form, ending in the "Begin
     Submission" button, not the "Not Allowed" page. A preprint server has
     no Editor, and its Moderator with no other role is not one of these
     roles: opening the screen enrolls them as Author [OPS2](#ops2). There
     the Author and the Preprint Server Manager open it and get the start
     form.
   - **Control**: the second user, opening "Make a Submission": the "Not
     Allowed" page with "You are not allowed to submit to this journal
     because authors must be registered by the editorial staff…"; on a
     preprint server the explanation is a raw locale code [OPS7](#ops7).
     <sup>c</sup>

10. **All contributors are acknowledged**

    Given: Author and Journal Manager, on a journal whose "Submission
    Confirmation" is all authors, the default.

    - **A second contributor**: Author: add a second contributor with a
      distinct email on the "Contributors" step, then submit: two
      acknowledgement emails arrive, one in your mailbox, one in the other
      contributor's.
    - **Copies**: Journal Manager: on the workflow settings' Emails screen,
      switch on the copy to the journal's contact and add an extra copy
      address. Author: submit another such draft: your acknowledgement is
      blind-copied to the journal's contact and to the extra address,
      neither showing as a visible copy; the other contributor's message
      goes to them alone.
    - **Submitting author only**: Journal Manager: set "Submission
      Confirmation" to submitting author only. Author: submit another such
      draft: one email, in your mailbox; none reaches the other
      contributor.
    - **Off**: Journal Manager: set it to off. Author: submit: no
      acknowledgement arrives, though "Submission complete" still says a
      confirmation email was sent [A7](#a7).
    - **Control**: under all authors, a submission whose only contributor
      is you produces one acknowledgement. <sup>q</sup>

11. **Editors learn of the new submission**

    Given: Author and Journal Manager, on a journal with one section that
    has a section editor assigned to it and a second section that has
    none.

    - **The section with an editor**: Author: submit a fresh submission to
      it. Section Editor: the assignment email arrives, the submission is
      on your Dashboard, and the submission's Participants panel lists you.
      On any journal created after the install's first this half fails:
      the editor is never assigned [A8](#a8).
    - **The section with none**: Author: submit a fresh submission to it.
      Journal Manager: the "needs an editor" email arrives (keeping its
      journal wording on a preprint server [OPS6](#ops6)) and the header
      Tasks panel shows "A new article has been submitted to which an
      editor needs to be assigned." (worded per app).
    - **Control**: the Journal Manager's mailbox holds no "needs an editor"
      email for the first submission, the one that got its editor.
      <sup>q</sup>

App-specific:

12. **Closed and restricted sections** {OJS OPS}

    Given: Journal Manager and Author, on a journal with several open
    sections, one with an abstract word limit of 10 words and one with a
    section policy; the Journal Manager has a complete draft in the section
    to be restricted and one in the section to be deactivated.

    - **Restricting and deactivating**: Journal Manager: restrict one
      section to editors and deactivate another.
    - **The start form**: Author: "Make a Submission" no longer offers
      either section, while a Journal Manager is still offered the
      restricted one, not the deactivated one.
    - **A section's policy**: Author: on "Make a Submission", pick the
      section that has a policy: the policy shows under the "Section"
      list.
    - **The picked section closed while the form is open**: Author: on
      that start form, type Closed meanwhile in "Title", with the
      section that has a policy still picked, and tick any confirmation
      box offered. Journal Manager, in a separate browser session
      (Rule 5a): deactivate that section. Author: press
      "Begin Submission": "This section is no longer receiving
      submissions." shows under "Section", the foot of the form reads
      "Please correct one error." with "Go to Section: This section is no
      longer receiving submissions.", and the notice "The form was not
      saved because 1 error(s) were encountered. Please correct these
      errors and try again." shows; the form stays as filled. On a
      preprint server both places read a raw locale code
      [OPS12](#ops12); the rest holds. Reload the
      page: the start form no longer offers that section. Open My
      Submissions: it lists no draft titled Closed meanwhile.
    - **Word limit**: Author: on a draft in the section with the word
      limit, on "Details", type "This abstract has more words than the
      section allows, fourteen of them in all." as the abstract and reach
      "Review": the Details panel reports "The abstract is too long…" and
      "Submit" is disabled.
    - **A draft's section closes**: Journal Manager: deactivate the section
      of an existing draft of the author's. Author: reopening the draft
      gets the "Section Closed" page: "{journal} is not accepting
      submissions to the {section} section. If you need help recovering
      your submission, please contact {contact}."
    - **An editor's draft**: Journal Manager: on their own draft in the
      restricted section, the wizard opens rather than the "Section Closed"
      page, "Review" raises no section complaint and "Submit" is enabled;
      on their own draft in the deactivated section, reopening it shows
      the same "Section Closed" page the author gets, and the wizard never
      opens.
    - **Every section closed**: Journal Manager: deactivate the remaining
      open sections too. Author: "Make a Submission" shows the "Not
      Allowed" page with "…submissions to all sections of this journal have
      been deactivated or restricted…"; on a preprint server the
      explanation is a raw locale code [OPS7](#ops7).
    - **Control**: Journal Manager: reactivate a deactivated section: the
      author's start form opens again, that section applied unshown
      (Rule 4). A press has no section at
      intake, so this scenario has no press analogue [OMP1](#omp1)
      (scenario 14). <sup>p</sup>

13. **Suggest reviewers when asked** {OJS OMP}

    Given: Journal Manager and Author, on a journal with "Reviewer
    Suggestion at Submission" off.

    - **The setting**: Journal Manager: switch on "Reviewer Suggestion at
      Submission" in the review settings.
    - **The wizard**: Author: a new draft's wizard shows the "Reviewer
      Suggestions" step before "Review", and the Review step gains a
      suggestions panel ("No reviewers have been suggested for this
      submission." while empty).
    - **Control**: with the setting off, and on a preprint server always,
      no such step appears. <sup>g</sup>

14. **Submit a monograph or an edited volume** {OMP}

    Given: Author, on a press that has series.

    - **The start form**: it asks for the Submission Type; choose "Edited
      Volume…" and press "Begin Submission": the wizard header reads
      "Submitting an Edited Volume." and "Change" offers the type switch.
    - **Details**: the step lists Chapters whichever type is chosen; switch
      back to "Monograph" through "Change": only the header line changes,
      and the Chapters section stays.
    - **For the Editors**: the step offers an optional Series choice
      ("None" preselected) [OMP1](#omp1).
    - **Control**: a journal's start form asks for a Section and no
      Submission Type (scenario 1). <sup>g</sup>

15. **Submit a preprint** {OPS}

    Given: Author and Preprint Server Manager, on the seeded preprint
    server.

    - **Upload Files**: Author: press "Add File", type PDF as the Galley
      Label, and upload the file, picking its Preprint Component when
      asked.
    - **"Order"**: add a second galley the same way, labelled Appendix.
      Press "Order" on "Files": each galley gets a drag handle, and
      "Done" and "Cancel ordering" are offered. Drag Appendix above PDF
      and press "Done": "Files" lists Appendix first. Reload the page:
      the wizard reopens on "Upload Files", Appendix still first. Press
      "Order" again, drag PDF above Appendix and press "Cancel ordering":
      Appendix stays first.
    - **For Readers**: the fourth step, "For Readers", asks for the
      License and the required "Relation status" answer. There is no
      Reviewer Suggestions step.
    - **Submitting**: "Submit" is enabled despite the reload
      [OPS9](#ops9); its dialog says a moderator will review the preprint
      before posting, and "Submission complete" repeats it.
    - **Control**: the Preprint Server Manager, submitting as "Preprint
      Server manager" in "Submit As": the dialog and completion screen
      say they can post it [OPS1](#ops1), and no acknowledgement email
      arrives [OPS5](#ops5).
      <sup>m</sup> <sup>q</sup>

16. **The copyright confirmation**

    Given: Author, on a complete draft in a journal with a copyright
    notice, at its "Review" step.

    - **"Confirmation"**: the check passes with no banner, and a final
      "Confirmation" section asks you to tick "Yes, I agree to the
      copyright statement."; "Submit" stays disabled while it is unticked.
    - **Submitting**: tick it, press "Submit" and confirm the dialog:
      "Submission complete" appears. Press "Review this submission": the
      submission's activity log holds the "submission submitted" entry and
      a "copyright agreed" entry, whose text opens with a raw "{$filename}"
      placeholder [A5](#a5).
    - **Control**: on a journal without a copyright notice, "Review" has no
      "Confirmation" section and "Submit" enables once the check passes
      (scenario 2). <sup>s</sup>

17. **Required metadata blocks the submit**

    Given: Author, on a complete draft in a journal whose setup requires
    keywords and the plain language summary during submission, asks for
    subjects and a data availability statement without requiring them,
    keeps references at the install default, and lets authors pick
    categories and has a category.

    - **Saves before the summary is typed**: on the same journal, open
      "Make a Submission", type Summary required in "Title", tick any
      confirmation box offered and press "Begin Submission". On the new
      draft's "Details", type "A reference for the wizard scenario." in
      the references box, leave the plain language summary empty and
      press "Continue": no "Error" dialog opens. Reload the page: the
      wizard reopens on "Upload Files"; press "Continue": "Details" shows
      Summary required in "Title" and the reference in the references
      box.
    - **"Details"**: on the complete draft the step shows a "Keywords"
      field; leave it empty, and the plain language summary too, and
      reach "Review": the problems banner (scenario 6) appears, the
      Details panel carries the keywords complaint and the summary's, and
      "Submit" is disabled.
    - **The summary typed**: press the Details panel's "Edit", type
      "A summary for readers." in the plain language summary and return to
      "Review": the summary's complaint is gone, the keywords complaint
      stays, and "Submit" is still disabled.
    - **"Edit"**: press the Details panel's "Edit", type wizard in
      "Keywords" and return to "Review": the complaint is gone and "Submit"
      is enabled.
    - **Asked, not required**: "Details" also shows a data availability
      statement, and "For the Editors" a field for subjects; with both left
      empty, "Review" raises no complaint about either and "Submit" stays
      enabled.
    - **The category picker**: on the same draft, "For the Editors" also
      shows the category picker.
    - **Keywords at the install default**: on a journal at the install
      default, which asks for keywords without requiring them, "Details"
      shows a "Keywords" field not marked required, and "Review" passes
      with it empty.
    - **Categories not offered to authors**: on that same journal, which
      has categories but does not let authors pick them, "For the
      Editors" shows no category picker.
    - **Switched on, not requested; no category**: on a second scratch
      journal, whose setup switches subjects on with "Do not request
      subjects from the author during submission." chosen, and lets
      authors pick categories but has no category, "For the Editors"
      shows neither a field for subjects nor the category picker.
    - **Control**: on that second scratch journal, whose setup also does
      not ask for keywords (its keywords item is switched off, since the
      seeded journal asks for them by install default), "Details" shows no
      "Keywords" field and "Review" passes without one. <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - with "Do not send an email." saved, the completion screen making no email claim (A7; the guard its issue report names) [report 2026-10-01]
  - a Title typed after a quiet minute on "Details" saved whole, not cut after its first letters (A18; the guard its issue report names) [report 2026-10-01]
  - the footer blank on opening a draft until the first real save, with no "Last saved" time from the page load (A4; the guard its issue report names) [report 2026-10-01]
  - a preprint author cancelling their own draft from the wizard, "Submission cancelled" shown and the draft gone from My Submissions {OPS} (OPS3; the guard its issue report names) [report 2026-10-01]
  - a preprint draft reloaded with a galley: "Review" listing it, and a second galley uploading to its end {OPS} (OPS8, OPS9; the guard their issue report names) [report 2026-10-01]
  - scenario 11's automatic assignment on a journal, press or server other than the install's first, its configured editor assigned and emailed and no needs-an-editor alert (A8; the guard its issue report names) [report 2026-10-01]
  - an author's plain language summary over the section's word limit saved on "Details" and reported on "Review", with "Submit" disabled until it is shortened (A16; the guard its issue report names) [report 2026-10-01]
- **Rarely met**:
  - a lost connection ("Reconnecting", the disabled "Save for Later" and "Submit", the retry, the "Unsaved Changes" dialog; Rule 9a): a dropped connection is an accident, not a state an author meets in an ordinary week of submitting
  - Submit As offered to a user with two submitting roles, with the editorial-role hint, and a submission made in an editorial role: its only participant, the Contributors note, the editor-assigned email to the submitter (Rules 4a, 5, 12b; Side effects): a second role with submission access is a grant few authors hold
  - a Section Editor already on the draft emailed at the submit (Side effects, "Editors already on the submission are emailed too"): a Journal Manager seldom adds an editor before the author has submitted
- **Nothing new to test**:
  - old bookmarked wizard addresses forwarding to the current wizard (Rule 1): a bookmark from an earlier version is one few authors keep
  - editing the "#…" part of the address to open a step ahead (Rule 8): an author does not edit the address by hand
  - the "Disconnected" dialog when a save fails (Rule 10): a failed save is the dropped connection above
  - a change saved by a step change straight after typing (Rule 9): scenario 3 reads the timer's save, and the move's save is the same request
  - Site Administrator opening any draft and offered "Cancel" (Actors rows 3–4; the Journal Manager's offer, scenario 4)
  - every other role, with no "Cancel" control to press (Actors row 4; the Section Editor's screen, scenario 4)
  - the closing screens shown to whoever may open the submission, the cancelled screen naming nothing (Actors row 5)
  - a screening plugin granting can-post {OPS} (Settings, "Author screening"; the manager's variants, scenario 15's control)
  - disciplines, supporting agencies, coverage, rights, source and type at their "ask" end (Settings, "Metadata asked of authors"; the same field pattern as subjects, scenario 17)
- **Register carries it**:
  - A2 (the resume-link email going to a Journal Manager who pressed "Save for Later")
  - A6 (submitting the same draft twice)
  - A9 (a Section Editor or Site Administrator pressing "Begin Submission")
  - A10 (the step rail on a wizard opened or reloaded in a narrow window)
  - A12 (the Emails screen showing no acknowledgement option after off is saved)
  - A14 (a Section Editor who is also an Author choosing "Section editor" in "Submit As")
  - A15 (leaving the wizard within a minute of the last save)
  - A16 (a plain language summary over the section's word limit)
  - A17 (the "needs an editor" alert with an editor already on the submission)
  - A18 (a change typed more than a minute after the last save, saved cut after its first letters)
  - A19 (the wizard hung on "Saving" after any save the server refuses, and the reload's "Unsaved Changes" after it)
  - A21 (the order of the "Submit As" roles, and so the role preselected)
  - A22 (the start screen's "Title" box at phone width)
  - A23 (a user with no submitting role starting a submission after the Author role was edited, and "OK" with nothing changed leaving "Author" in place)
  - A24 (a reload, or a bookmark taken from the address bar, opening a saved draft on "Upload Files", and "Save for Later" pressed there)
  - A25 (a Journal Manager with no other role opening "Make a Submission" with self-registration off on every author-role group, and a start form they loaded earlier)
  - A26 (a draft's submission date, read in the statistics reports before and after "Submit")
  - A27 (a step's save after signing in afresh in another tab, its retries and the reload's "Unsaved Changes")
  - A28 (a reload while the wizard is resending a save)
  - A29 (the sidebar's "Start A New Submission" pressed on the open wizard)
  - OMP2 (a second copy address on a press)
  - OMP4 (a submission made as "Chapter Author" on a press, its refused saves and the hang)
  - OPS2 (a Moderator with no other role opening the start screen on a preprint server)
  - OPS4 (a manager reading another author's completion screen)
  - OPS8 (a further galley on a draft that already listed one when the wizard was opened)
  - OPS9 (the Review step's "Files" panel after a reload)
  - OPS10 (a Moderator already on a preprint at its submission)
  - OPS11 (the Review step's "Files" panel after "Order" on "Upload Files")
  - OPS12 (the start form's reason for a section closed while it was open, on a preprint server)
- **No seed**:
  - a journal with a task template for the first workflow stage (Side effects, "Editorial task templates run")
  - a preprint server configured to register DOIs {OPS} (Side effects, "DOIs are assigned")
  - the site-wide substitution of the site's privacy statement (Settings, "Start-of-submission guidance, checklist, privacy statement")
  - the "Before you begin" guidance, and the start form with no checklist or privacy statement configured (Settings, "Start-of-submission guidance, checklist, privacy statement"); no scenario key sets or clears them
  - the reader-site "Make a Submission" block once enabled {OJS OMP} (Actors row 6, Rule 1); no scenario key enables a plugin or places a sidebar block
  - a press whose setup requires an abstract (Rule 13); no scenario key sets it
  - a Journal Manager unsubscribed from the "needs an editor" email (Side effects); no scenario key sets a user's email opt-outs
- **Owned by another feature**:
  - the Upload Files panel and its file types (*Submission files*)
  - the contributors panel (*Contributors & affiliations*)
  - typing a contributor's given name and institution name in the new language together, in the one "Edit" window, after a language change, which clears the complaints Rule 11 raises (*Contributors & affiliations*, scenario 4)
  - the references and data-citations sections, and their appearance at the "ask" end (*Citations & references*)
  - the Funders list, and its appearance at the "ask" end (*Funding*, scenario 2)
  - the meaning of the Details and For the Editors metadata fields (*Publication metadata*)
  - the suggestions panel (*Reviewer suggestions*)
  - the "Relation status" and "License" panels' "Edit" on a preprint server's Review step (*Preprint relations*, A11)
  - section configuration (*Sections*)
  - the intake screens (*Submission intake configuration*)
  - the drafts list and the way into a submitted submission (*My Submissions*)
  - where "Review this submission" lands (*Workflow screen & stage access*)
  - the submission's arrival on its stage (*Submission stage*)
  - the assignment email (*Stage participants*)
  - the discussion's participants and the tasks (*Tasks & discussions*)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-25; additions
2026-08-26, 2026-09-07, 2026-09-28, 2026-09-30, 2026-10-01, 2026-10-05, 2026-10-19, 2026-10-21, 2026-11-13, 2026-11-23 and 2026-11-27), unreviewed unless an entry notes otherwise; the team settles
them on spec review. The summary is sorted 🐞 → ❓ → ✅ and the entries below
are the source; badges, Impact and Basis:
[Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A4](#a4) | Submission wizard footer says "Last saved 3 seconds ago" on every page load, when nothing was saved | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A5](#a5) | The activity log's copyright-agreement entry opens with a raw "{$filename}" placeholder instead of the author's name | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A6](#a6) | Submitting a draft again from a second tab shows a problems banner with nothing to fix | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A7](#a7) | The completion screen claims a confirmation email was sent when none was: acknowledgements off, or an editorial-role submitter | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A8](#a8) | On every journal, press or server but the install's first, a section's or category's configured editors are never assigned | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A10](#a10) | Submission wizard opened in a narrow window can keep its full row of steps, running past the window's edge | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A12](#a12) | After "Do not send an email." is saved, the Emails settings show no Submission Confirmation option selected | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A14](#a14) | A section editor who is also an author is offered "Submit As: Section editor", and "Begin Submission" refuses it | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A16](#a16) | In the submission wizard, a plain language summary over the word limit is refused with an unexplained "Error" | 🐞 | medium · crash: script | issues (claude), 2026-10-22 — re-verified |
| [A18](#a18) | Submission wizard saves a field cut off mid-typing when the author starts typing after a quiet minute | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A19](#a19) | After the server refuses one save, the submission wizard hangs on "Saving" and the author cannot submit | 🐞 | medium · crash: script | issues (claude), 2026-10-22 — re-verified |
| [A21](#a21) | "Submit As" preselects another role for an editor who is also an author once their editorial role is saved | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A22](#a22) | On a phone, "Make a Submission" squeezes the "Title" box to nothing, so no submission can be started | 🐞 | medium | issues (claude), 2026-10-15 — re-verified |
| [A23](#a23) | Once a manager edits the Author role, a user with no role who starts a submission is made "Translator" on a journal, "Chapter Author" on a press | 🐞 | minor | — |
| [A24](#a24) | Submission wizard: a reload opens a draft on its first step with the later steps locked, and "Save for Later" there forgets the step reached | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A25](#a25) | A journal or press manager is turned away from "Make a Submission" once no author role allows self-registration | 🐞 | medium | issues (claude), 2026-11-23 — re-verified |
| [A27](#a27) | After signing in again in another tab, the submission wizard keeps resending a refused save behind "An unexpected error" | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A29](#a29) | On the open submission wizard, the side menu's "Start A New Submission" does nothing | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [OMP2](#omp2) | A press refuses the comma-separated "Notify Anyone" list its own help text asks for | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OMP4](#omp4) | On a press, a submission made as "Chapter Author" cannot be saved: the title is lost, every save is refused and the wizard hangs | 🐞 | user-visible · crash: script | — |
| [OPS3](#ops3) | A preprint author cannot delete their own draft: the wizard's "Cancel" does nothing and My Submissions refuses it | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [OPS5](#ops5) | A can-post preprint submitter gets no acknowledgement email at all | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OPS7](#ops7) | A signed-in user who may not submit to a preprint server reads a raw translation key instead of the reason | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OPS8](#ops8) | A further galley on a reloaded draft gets stuck in its upload window and shows no file until a reload | 🐞 | medium · crash: script | issues (claude), 2026-10-01 — re-verified |
| [OPS9](#ops9) | The Review step's "Files" panel says "No files have been uploaded" for galleys the draft already had when the page loaded | 🐞 | medium · crash: script | issues (claude), 2026-10-01 — re-verified |
| [OPS11](#ops11) | After "Order" on a preprint's "Upload Files", the Review step's "Files" panel lists the galleys in their old order | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [OPS12](#ops12) | An author whose section closes while the start form is open reads a raw code on a preprint server | 🐞 | low | issues (claude), 2026-12-01 — re-verified |
| [A1](#a1) | Closing submissions does not stop drafts already started; they can still be filled and submitted | ❓ | latent | — |
| [A2](#a2) | The save-for-later confirmation email goes to whoever pressed the button, not to the submitting author | ❓ | latent | — |
| [A3](#a3) | The submissions-closed notice shown to would-be authors ends with an instruction meant for managers | ❓ | minor | — |
| [A9](#a9) | Pressing "Begin Submission" silently enrolls a pure Section Editor as Author, and probably a pure Site Administrator too | ❓ | latent | — |
| [A15](#a15) | Leaving the wizard within a minute of the last save drops the change without a question | ❓ | minor | — |
| [A17](#a17) | "Needs an editor" goes out for a submission that already has an editor on it | ❓ | minor | — |
| [A26](#a26) | A draft carries a submission date from the moment it was started, and the statistics reports list it under "Date submitted" | ❓ | minor | — |
| [A28](#a28) | A reload that lands while the wizard is resending a save may lose that change, with no "Unsaved Changes" | ❓ | minor | — |
| [OPS2](#ops2) | A preprint server enrolls a visitor with no role, or a Moderator, as Author on merely opening the start screen | ❓ | latent | — |
| [OPS4](#ops4) | The preprint completion screen thanks the viewer, not the submitter | ❓ | latent | — |
| [OPS6](#ops6) | The "needs an editor" email keeps its journal wording on a preprint server | ❓ | minor | — |
| [OPS10](#ops10) | A Moderator already on a preprint is not emailed when it is submitted | ❓ | minor | — |
| [A13](#a13) | Changing the submission language inside the wizard leaves every language-bound value, the copied contributor affiliation and given name included, to be filled for the new language before submitting | ✅ | — | @jarda.kotesovec 2026-09-12 · intended |
| [OMP1](#omp1) | A press submits by work type (Monograph / Edited Volume), with no section at intake and an optional Series later | ✅ | — | — |
| [OPS1](#ops1) | A preprint server's wizard is galley-based and single-stage: license & relation questions, moderation-aware messaging, can-post variants | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — Closed submissions do not stop an in-progress draft** · ❓ · latent.
Turning off "accepting submissions" removes the sidebar entry and blocks the
start screen (Rule 2). But an author with a draft already underway can still
open it, keep filling it, and submit it. The closure is never checked once
the draft exists.
Question: is a closure meant to let started drafts finish, or should resume
and submit be blocked too? Lean: letting drafts finish is defensible and
probably intended, but the asymmetry deserves a ruling. Basis: code
inspection + probe. <sup>[b](#fn-b)</sup>

<a id="a2"></a>
**A2 — Save-for-later email goes to the presser, not the owner** · ❓ · latent.
"Save for Later" emails the resume link to the signed-in user who pressed
the button. When that is the submitting author, the ordinary case, this is
right. When a Journal Manager saves an author's draft for later, the manager
gets the email and the author is never told. The Saved for Later screen even
says so: its link names the author, while the note reads that the copy was
emailed "to you at" the manager's own address.
Question: should the resume-link email always go to the submitting author?
Lean: yes. The link is the author's way back in, and the current behavior
reads as an oversight. Basis: probe. <sup>[j](#fn-j)</sup>

<a id="a3"></a>
**A3 — The closed-journal notice speaks to the wrong audience** · ❓ · minor.
With submissions disabled, anyone opening the start screen, including a
plain author, reads "This journal is not accepting submissions at this
time. Visit the workflow settings to allow submissions." The second sentence
is an instruction only a manager can follow. It is plain text, not a link,
even for the manager.
Question: should authors get a message without the settings instruction?
Lean: yes. One string serves two audiences; split it. Basis: probe.
<sup>[b](#fn-b)</sup>

<a id="a4"></a>
**A4 — Submission wizard footer says "Last saved 3 seconds ago" on every page load, when nothing was saved** · 🐞 · low.
Each time the submission wizard's page loads, the footer reads "Last
saved 3 seconds ago" after three seconds and goes on counting, though
nothing has been saved since the page opened. This happens for a new
draft, a draft reopened from the submissions list and a reload. The
time shown is the page load. The draft's real last save may be minutes
or days older.
The false time stays until the wizard's first real save of the visit.
That save comes when the author changes a field: a minute after the
page opened at the earliest, or at once if they then move to another
step. Until then the footer gives a save time while the author's typing
is not yet saved.
Basis: probe, 2026-10-01. <sup>[i](#fn-i)</sup>

<a id="a5"></a>
**A5 — The activity log's copyright-agreement entry opens with a raw "{$filename}" placeholder instead of the author's name** · 🐞 · low.
When an author completes a submission with the copyright box ticked, the
activity log's agreement entry opens with a raw placeholder: "{$filename}
(ccorino) agreed to the copyright terms for submission.", with the
author's username in the brackets where their name should come first.
It shows on every journal, press or preprint server that sets a
copyright notice, since only then does the last step of the submission
form ask authors to agree. The sentence is built each time the log is
shown, so a corrected text also repairs the entries already stored.
Basis: probe, 2026-10-01. <sup>[m](#fn-m)</sup>

<a id="a6"></a>
**A6 — Submitting a draft again from a second tab shows a problems banner with nothing to fix** · 🐞 · low.
An author has the same draft open in two browser tabs. They submit it
from one tab, then press "Submit" in the other, which was left on the
"Review" step. That tab stays on "Review" under "There are one or more
problems that need to be fixed before you can submit…", with nothing
flagged on any panel and "Submit" now disabled. The app's own refusal,
"This submission has already been submitted. Please visit your
submissions dashboard to view it.", never appears.
The submission went in once, from the first tab, but the author is told
to fix problems that do not exist. Reloading the tab shows "Submission
complete". The same empty banner meets an author whose section a
manager closes to authors while the draft is on "Review"; there a
reload shows the "Section Closed" page and its reason.
Basis: probe, 2026-10-01. <sup>[m](#fn-m)</sup>

<a id="a7"></a>
**A7 — The completion screen claims an email that was never sent** · 🐞 · low.
After submitting, the "Submission complete" screen tells the submitter
"…you've been emailed a confirmation for your records." It says so
whether or not an email went out: when the journal's "Submission
Confirmation" setting is "Do not send an email.", and when an editor
submitted under their editorial role ("Journal editor", "Press editor"),
who gets no confirmation at all, a fault of its own shared with
[OPS5](#ops5). The submission itself is complete; a submitter who looks
for the confirmation finds nothing and may wonder whether it went
through. On a preprint server the claim appears only in the message for
submitters a moderator must review, so it shows there when
confirmations are off.
Basis: probe, 2026-10-01. <sup>[q](#fn-q)</sup>

<a id="a8"></a>
**A8 — On every journal, press or server but the install's first, a section's or category's configured editors are never assigned** · 🐞 · medium.
A journal can name editors under a section's "Editorial Assignments", a
press under a series', a preprint server under a section's, and a journal
or press also under a category's, so that they are assigned to every new
submission in it. On any journal, press or server but the first one
created on the install, this assigns nobody. The submission arrives with no editor, the
configured editor is never emailed and never sees it, and the managers
get the "needs an editor" alert instead.
The submission is not lost, but on such a journal every submission waits
until a manager assigns the editor by hand. On the install's first journal
the same setup works, which hides the fault from a quick check.
Basis: probe, 2026-10-01. <sup>[q](#fn-q)</sup>

<a id="a9"></a>
**A9 — Starting a submission quietly turns a Section Editor into an Author** · ❓ · latent.
The start screen admits a user whose only role is Section Editor on the
strength of that editorial role. But pressing "Begin Submission" enrolls
them in an author-role group (Rule 3a), without asking, and without the
self-registration check the ordinary sign-up path applies. The submission
is made under that new role, with the section editor auto-listed as its
contributor and primary contact (Rule 5). A pure Site Administrator
likely gets the same treatment. That half is unverified: confirming it
would permanently change the roles of the one seeded administrator account
the whole test install depends on, so it awaits a check with a disposable
administrator.
Question: should starting a submission change a section editor's (or
administrator's) roles? Lean: unintended. The start screen offers the
editorial role, but the creation step recognizes only manager and author
roles, and the developers already track the gap behind that mismatch.
Basis: probe + code inspection (Section Editor); code inspection only
(Site Administrator). <sup>[fn-a9](#fn-a9)</sup>

<a id="a10"></a>
**A10 — Submission wizard opened in a narrow window can keep its full row of steps, running past the window's edge** · 🐞 · low.
When the submission wizard is opened or reloaded in a window too narrow for
its row of five steps, the row should shrink to "1/5 steps" with a "Show
all steps" button. Often it does not: the full row stays and runs past the
right edge, and the page scrolls sideways. On a journal or press this
happens on every load at phone width; the row needs a window about 1070
pixels wide, and some loads at tablet and small-laptop widths keep it too.
The steps still work, reached by scrolling sideways. Reloading brings the
fault back. A preprint server escapes on `main` only because its first step
finishes loading a moment after the page, and that late change makes the
wizard check the width again.
Basis: probe, 2026-10-01. <sup>[h](#fn-h)</sup>

<a id="a12"></a>
**A12 — After "Do not send an email." is saved, the Emails settings show no Submission Confirmation option selected** · 🐞 · low.
A manager picks "Do not send an email." under "Submission Confirmation"
on the workflow settings' Emails screen and saves. When the screen is
opened again, none of the three options is selected. A journal upgraded
from 3.3 with the acknowledgement email disabled opens the same way, and
its "Manage Emails" list still shows the acknowledgement email.
No acknowledgement goes out, and saving the screen again keeps it off.
But the screen no longer says that acknowledgements are off, and an
empty group is not something the screen shows otherwise: a new journal
starts at "Send an email to all authors.".
Basis: probe, 2026-10-01. <sup>[fn-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — Changing the language mid-wizard asks for the new language's values, the copied affiliation included** · ✅ · intended.
The Details step's "Change" lets the author switch the submission
language after the draft exists. The change saves the language and
nothing else, and the wizard leans on the Review step's check for what the
new language still lacks: the title, the required metadata, each
contributor's given name and each typed institution's name. The
contributor record copied from the author's profile is one of those
values: after a change to French (Canada), the contributor's "Edit"
window on the Contributors step reads "The primary language French (Canada) is required" under
Affiliations. Review asks for the given name first: while it is missing
in French (Canada), Review's Contributors panel reads only "The given name is
missing in French (Canada) for one or more of the contributors." Typing
that given name alone does not get past it: the "Edit" window's "Save"
is refused with "Please provide affiliation name in the submission
primary locale." under Affiliations, nothing is saved, and Review still
names only the given name. The window saves the new given name only
together with the institution's French (Canada) name. Review's own
sentence for the institution, "The affiliation name is missing in French
(Canada) for one or more affiliations for one or more of the
contributors.", shows only for a contributor whose given name was
already there in French (Canada). A
registry-picked institution has no per-language name and is exempt, which
is why authors whose profile text matched a registry record never saw the
prompt while the profile copy still linked such matches; since
2026-09-12 the copy is always a typed name (pkp/pkp-lib#13317), so they
see it like everyone else. Copying values into a new language happens
only on the workflow's language change after submission.
Since: 2026-09-12 · Basis: probe; test run, 2026-11-12. <sup>[fn-a13](#fn-a13)</sup>

> **Reviewed — @jarda.kotesovec, 2026-09-12**: ✅ intended (was ❓). The
> wizard's language change relies on validation and the author updates
> the inputs for the new language; the copy-over belongs to the
> post-submission language change.

<a id="a14"></a>
**A14 — A section editor who is also an author is offered "Submit As: Section editor", and "Begin Submission" refuses it** · 🐞 · low.
A user who is both a Section Editor and an Author gets "Submit As" with
"Author" and "Section editor" ("Series editor" on a press). Choosing
"Section editor" and pressing "Begin Submission" keeps them on the form
with "You are not allowed to submit in this user role." under "Submit
As", and no submission is created. The offer is what is wrong: the
server refuses a section editor's role for submitting, as 3.4's did, and
before 3.5 the form never offered it.
An Editor who is also an Author is not affected: "Journal editor" ("Press
editor") is offered and accepted. A preprint server never offers its
Moderator role, so it is not affected either. The same gap turns a
Section Editor with no other role into an Author [A9](#a9).
Basis: probe, 2026-10-01. <sup>[fn-a14](#fn-a14)</sup>

<a id="a15"></a>
**A15 — Leaving the wizard drops a change made within a minute of the last save** · ❓ · minor.
An author who changes the Title on "Details" and then opens another
address (My Submissions, a bookmark) is not asked whether to leave.
Nothing is saved when the change comes within a minute of the last save
(the time the footer gives as "Last saved"): reopened, the draft's header
and "Details" show the old title, also after a reload, and no "Unsaved
Changes" dialog offers the change back. This holds on a first visit to
"Details" and on a return from "Review". A step change would have saved
it (Rule 9). A change typed after that minute is partly kept: the timer
sends its first letters at once [A18](#a18).
Question: should leaving the wizard with an unsaved change save it, or
ask first? Lean: one or the other. A step change saves the text and a
lost connection keeps it in the browser, so this is the one way out that
drops it silently.
Basis: probe. <sup>[fn-a15](#fn-a15)</sup>

<a id="a16"></a>
**A16 — In the submission wizard, a plain language summary over the word limit is refused with an unexplained "Error"** · 🐞 · medium · crash: script.
In a section with an abstract word limit, an author whose plain language
summary runs over that limit cannot save the "Details" step. When they
press "Continue", the wizard opens an "Error" dialog that names no field
("An unexpected error has occurred. Please reload the page and try
again."). Every change on "Details" since its last save is lost, the
abstract included. The wizard's script then fails in the browser, and
the wizard stays on "Saving" until the page is reloaded [A19](#a19). The only hint
is a small warning mark beside "Word Count: 20/10" under the summary. An
abstract over the same limit gets the same mark, but it is saved, and
"Review" says what to fix ("The abstract is too long…") before "Submit"
is allowed. The limit applying to the summary is intended. The fault is
that a save of a submission still in progress is refused. Editing the
summary after submission is not affected: the editors' form refuses a
long summary and names the field. The fault is on `main` only, in no
release yet (the summary is new in `main`), so it can be fixed before
the next release.
Basis: probe, 2026-10-22. <sup>[fn-a16](#fn-a16)</sup>

<a id="a17"></a>
**A17 — "Needs an editor" goes out for a submission that already has one** · ❓ · minor.
When a submission arrives, the alert considers only the editors the
section's setup assigns automatically. A submission with a Section Editor already on the draft, or one submitted
by an Editor in that role, still sends every Journal Manager, Editor and
Production Editor "A new submission needs an editor to be assigned:
\"{title}\"", the submitting Editor included. The managers are
asked to assign an editor that the submission's Participants list
already shows.
Question: should the alert count the editors already on the submission?
Lean: yes. The email's own text says no editor is assigned, which is
false here.
Basis: probe. <sup>[fn-a17](#fn-a17)</sup>

<a id="a18"></a>
**A18 — Submission wizard saves a field cut off mid-typing when the author starts typing after a quiet minute** · 🐞 · medium.
The submission wizard saves the author's changes on a timer. It saves a
change once a minute has passed since its last save, or since the page
opened if it has not saved anything yet. When that minute is already
over as the author starts typing, the timer saves the field at once,
after its first letter or two, and saves the rest only a minute later.
Meanwhile the box shows the whole text and the footer reads "Last saved
0 seconds ago", so nothing tells the author that the draft holds only
the first letters. If they leave the page within that minute, by
closing the tab, following a link, going Back or reloading, the draft
keeps the cut text. No question is asked on leaving, and no "Unsaved
Changes" dialog appears on return.
Any field in the wizard's forms can be cut this way, whenever the
author spends more than a minute on a step before typing
([A15](#a15)).
Basis: probe, 2026-10-01. <sup>[fn-a18](#fn-a18)</sup>

<a id="a19"></a>
**A19 — After the server refuses one save, the submission wizard hangs on "Saving" and the author cannot submit** · 🐞 · medium · crash: script.
When the server refuses one of a step's saves, whatever the field, the
wizard shows its "Error" dialog. Four seconds later, unless another
change is already waiting to be sent, the page's own script fails in the
browser. From then on the footer reads "Saving", nothing more is sent,
both "Save for Later" buttons and "Submit" stay disabled, and "Review"
never gets past "Checking your submission". The wizard should instead
stay connected: show the refusal, keep "Last saved …", and save the
author's next change. The author's only way on is to reload the page.
The reload drops the refused change, and offers what was typed after it
in an "Unsaved Changes" dialog. "Yes" sends it again; when it holds a
form the server still refuses, the wizard hangs again. A lost connection
or a server failure is retried and recovers; only a refusal hangs.
Reading the server's checks on a submission still being made finds these
refusals; the abstract's required text and word limit, for instance, are
checked only once the submission is sent: - `main` only, journals and
preprint servers: the plain language summary is longer than the
section's abstract word limit; - preprint servers, `main`, 3.5 and 3.4:
"DOI of the published preprint" is typed without its web address, or
"Other license URL" holds something that is not a web address; -
presses, `main` and 3.5: any save of a submission made as "Chapter
Author". ([A16](#a16), [→ Preprint relations
A7](U75-preprint-relations.md#a7), [OMP4](#omp4).)
Basis: probe, 2026-10-22. <sup>[fn-a19](#fn-a19)</sup>

<a id="a21"></a>
**A21 — "Submit As" preselects another role for an editor who is also an author once their editorial role is saved** · 🐞 · low.
"Make a Submission" asks a user who holds more than one submitting role
to choose one under "Submit As", and selects the role it lists first.
No app decides that order: the roles come out as the database returns
them. An editor who is also an author sees "Journal editor" ("Press
editor", "Preprint Server manager") listed first and selected, until a
manager changes an option of that editorial role in Settings › Users &
Roles › "Roles", even if they change it straight back. From then on
"Author" is listed first and selected, for every user who holds both
roles.

The user can always choose the other role. But which role is selected
for them depends on the install's history, not on a rule: two installs
with the same roles can differ, and one install's default changes when
a manager saves a role option that has nothing to do with submitting.

This happens on PostgreSQL, which stores a saved role again at the end
of its table.
Basis: probe, 2026-10-15. <sup>[fn-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — On a phone, "Make a Submission" squeezes the "Title" box to nothing, so no submission can be started** · 🐞 · medium.
An author who opens "Make a Submission" on a phone finds the "Title" box
squeezed to no width: it cannot be tapped and nothing can be typed in it.
Pressing "Begin Submission" then only shows "Please correct one error."
with "This field is required." under Title, so no submission can be
started at that width. The other forms of the back office squeeze their
boxes the same way, the wizard's "Details" step and the journal settings
among them.

A window 600 pixels wide or more (a tablet, a computer, most phones
turned sideways) gives the boxes their width back. In 3.5 the page
scrolled sideways to them instead.

It affects users who hold a role in the journal, press or server, since
only they get the side menu that takes most of a phone's width. A
signed-in user with no role on a journal or press gets no side menu and
a usable start screen; a preprint server makes such a user an Author as
the screen opens, so they get the side menu and the empty box too.
Basis: probe, 2026-10-15. <sup>[fn-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — Once a manager edits the Author role, a user with no role who starts a submission is made "Translator" on a journal, "Chapter Author" on a press** · 🐞 · minor.
A user with no submitting role who presses "Begin Submission" should
become an author of the journal, and on a journal or press whose Author
role has never been edited they become "Author" (Rule 3a). Once a
Journal Manager has saved a change to the Author role, even ticking
"Consider role in masthead list", "OK", then unticking it, "OK", the
same press of "Begin Submission" makes them "Translator" on a journal,
a role the journal does not open to self-registration, and "Chapter
Author" on a press. Once "Chapter Author" has been edited as well, a
press gives any of its author roles: "Translator", "Volume editor" and
"Author" have all been seen. Pressing "OK" in the role's "Edit" window
without changing anything does not do it. Nothing
on screen tells the user; the new role shows in the user's row on
Settings › Users & Roles › "Users".
On a journal the submission goes ahead under "Translator". On a press
it cannot be saved at all [OMP4](#omp4).
As with [A21](#a21), no app decides the order: the user gets whichever
author-role group the database returns first; on PostgreSQL, the only
database tried, a role saved again moves to the end of its table. A
preprint server has a single author-role group, so it is not affected.
Basis: probe, 2026-10-19 and 2026-11-23. <sup>[fn-a23](#fn-a23)</sup>
Report: paused — written 2026-10-21, held until a related item is settled before it is published (2026-10-21)

<a id="a24"></a>
**A24 — Submission wizard: a reload opens a draft on its first step with the later steps locked, and "Save for Later" there forgets the step reached** · 🐞 · low.
Inside the submission wizard the address bar ends in the open step, for
example "…#contributors". When an author reloads the page, or opens
such an address from a bookmark, the wizard opens on its first step
("Upload Files") instead of the step the address names, even when that
is the step the draft reached. Every later step in the step rail is
plain text that cannot be clicked.
If the author then presses "Save for Later", the draft records the
first step, and "Complete submission" on My Submissions reopens it
there from then on. The draft's files and fields are kept. The
browser's Back button, or "Continue" up to the step, gets the author
back, and a "Save for Later" from there records it again.
"Complete submission" opens the wizard without a step in its address,
so it reopens at the recorded step.
Basis: probe, 2026-11-16. <sup>[fn-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — A journal or press manager is turned away from "Make a Submission" once no author role allows self-registration** · 🐞 · medium.
On a journal or press where "Allow user self-registration" is off on
every author role, a Journal Manager (Press Manager) with no other role
who opens "Make a Submission" gets the "Not Allowed" page: "You are not
allowed to submit to this journal because authors must be registered by
the editorial staff." The dashboard's "Start A New Submission" still
leads there.

The manager is allowed to submit: a start form they loaded before the
change still creates the submission, in the manager role. Giving the
manager the Author role lets them in, as an author. Ticking
self-registration on an author role again does too, but while it is on,
any registered user can start a submission.

Editors, Section Editors, Authors and every other role that works in the
submission stage still get the form, and so does a site administrator
who is a manager there. A preprint server's manager is not affected.
Basis: probe + walk, 2026-11-23. <sup>[fn-a25](#fn-a25)</sup>

<a id="a26"></a>
**A26 — A draft reads as submitted from the moment it was started** · ❓ · minor.
From "Begin Submission" on, a draft carries a submission date, the
moment it was created (Rule 5). The wizard, My Submissions and the
workflow screen show no date. On a journal the "Articles Report" and on
a press the "Monograph Report" (Statistics › "Reports") list the draft
under "Date submitted" with that date and time to the second, and
"Submission" under "Status" (see
[Editorial statistics](U65-editorial-statistics.md)), and the
dashboard's "Needs editor" view lists the draft as "Incomplete" (see
[Submissions dashboard](U23-submissions-dashboard.md)). "Submit"
replaces the date with the moment of submitting (Rule 14). A preprint
server's "Reports" offers no such report.
Question: should a draft carry a submission date? Lean: no. The step
that creates a submission means to leave a draft undated, and "Needs
editor" leaves out undated submissions, so an undated draft would not be
listed there.
Basis: probe + code inspection, 2026-11-23. <sup>[fn-a26](#fn-a26)</sup>

<a id="a27"></a>
**A27 — After signing in again in another tab, the submission wizard keeps resending a refused save behind "An unexpected error"** · 🐞 · low.
An author has the submission wizard open in one tab. In a second tab of
the same browser they sign out and sign in again. Back in the wizard,
"Continue" still moves on a step, but the server refuses the step's
save. The wizard opens "An unexpected error has occurred. Please reload
the page and try again." and its footer reads "Reconnecting".
It then resends the same save every 4 to 32 seconds for as long as the
tab stays open. Each resend is refused and opens the dialog again. Until
the page is reloaded, nothing typed in it is saved, and both "Save for
Later" buttons stay disabled. The wizard should give the server's
reason ("You may have been logged out") and stop resending.
A reload offers the refused change in "Unsaved Changes", and "Yes" saves
it, so nothing is lost.
Basis: probe, 2026-12-01. <sup>[fn-a27](#fn-a27)</sup>

<a id="a28"></a>
**A28 — A reload that lands while the wizard is resending a save may lose that change** · ❓ · minor.
While the wizard is resending a save that failed or was refused (Rules
9a, 9d), a reload should open "Unsaved Changes" with the kept change.
Once, on a press, a reload made when the next resend was due opened no
dialog, and after a second reload the comment typed on "For the Editors"
was gone. Every other reload, on all three apps, kept the change.
Question: does a reload that lands while a resend is on its way lose the
change? Lean: yes, a defect. The wizard takes the change out of the
browser's store while it resends it and puts it back only when that
resend fails, which a reload cuts short.
Basis: probe, 2026-11-27 (seen once); code. <sup>[fn-a28](#fn-a28)</sup>

<a id="a29"></a>
**A29 — On the open submission wizard, the side menu's "Start A New Submission" does nothing** · 🐞 · low.
An author on any step of the submission wizard ("Make a Submission:
Upload Files", for example) who clicks the side menu's "Start A New
Submission" stays where they are: the address, the heading and the step
rail do not change, no dialog appears and the start form does not open.
They expect the "Make a Submission" start form, as the entry opens from
any other screen.
The draft stays as it was. Clicking "My Submissions" first and the entry
there opens the start form, but the page gives no hint of that.
Basis: test run, 2026-12-01 (OJS, OMP); code (OPS). <sup>[fn-a29](#fn-a29)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Intake by work type, series later** · ✅ · intended divergence.
A press's start form asks for the Submission Type, "Monograph: Authors are
associated with the book as a whole." or "Edited Volume: Authors are
associated with their own chapter.", instead of a section. Nothing at
intake filters by series. The wizard header states the type ("Submitting a
Monograph."), "Change Submission Settings" offers the type and language, and
an optional Series choice (default "None") sits in the For the Editors step.
The Details step additionally lists the book's Chapters, and the Review step
summarizes them. Chapter management itself belongs to
*Chapters & work type* {OMP}. Basis: code inspection; the press replaces the
section machinery by design. <sup>[fn-omp1](#fn-omp1)</sup>

<a id="omp2"></a>
**OMP2 — A press refuses the comma-separated "Notify Anyone" list its own help text asks for** · 🐞 · low.
On the workflow settings' Emails screen, the help under the "Notify
Anyone" box reads "Separate multiple email addresses with a comma.
Example: one@example.com,two@example.com". On a press, saving two
addresses that way is refused with "This is not a valid email address.",
and nothing on the screen is saved until the box holds one address. A
journal and a preprint server accept the list.
So a press can copy the submission acknowledgement to only one extra
address, though its own screen says otherwise.
Basis: probe, 2026-10-01. <sup>[fn-omp2](#fn-omp2)</sup>

<a id="omp4"></a>
**OMP4 — On a press, a submission made as "Chapter Author" cannot be saved: the title is lost, every save is refused and the wizard hangs** · 🐞 · user-visible · crash: script.
A submitter whose submission is made in the "Chapter Author" role
expects to fill the wizard in like any author. Instead nothing they
enter is kept. The title typed on "Make a Submission" is lost without a
message: the wizard opens on "Upload Files" headed "{number} / {family
name}" with no title. On "Details", a title typed and "Continue" moves
on to "Contributors" but opens the "Error" dialog "An unexpected error
has occurred. Please reload the page and try again.", the footer reads
"Reconnecting", then "Saving" for good as the page's own script fails,
and the wizard hangs as [A19](#a19) describes: on "Review" "Checking
your submission" never clears, and both "Save for Later" buttons and
"Submit" stay disabled. After a reload the draft opens on "Upload
Files" with no title and no "Unsaved Changes" dialog, and every later
save is refused the same way, so the submission can never be completed.
Two users end up in that role: a user with no submitting role, once a
manager has edited the Author role ([A23](#a23)), and a user whose only
author-role group on the press is "Chapter Author". A press's
"Author" and "Translator" are not affected.
Basis: probe, 2026-10-19. <sup>[fn-omp4](#fn-omp4)</sup>

### OPS

<a id="ops1"></a>
**OPS1 — The preprint wizard is galley-based and moderation-aware** · ✅ · intended divergence.
On a preprint server the Upload Files step manages the preprint's galleys
(what readers will download) rather than workflow files. Its panel is
titled "Files", and "Add File" asks for a galley label and then the file's
Preprint Component. The Review step's matching panel is also titled
"Files". The fourth step is titled "For Readers", with "Comments for the
Moderator" as its comments box, and adds a License choice and a required
"Relation status" question. There is no Reviewer Suggestions step. Because
posting is the only editorial act, the messaging branches on whether the
user may post: the submit confirmation says a moderator will review the
preprint (or that the submitter can post it), "Submission complete" carries
the matching text (shown to whoever views it ⚠ [OPS4](#ops4)), and the
acknowledgement email has a can-post variant, which in practice never
arrives ⚠ [OPS5](#ops5). By default only moderators and managers may post;
a screening plugin can extend it to authors. "Submit As" offers exactly
the roles a submission can be made under, the manager's and the
Author's, so a Preprint Server Manager who is also an Author may submit
as either, and a Moderator is never offered their role. Basis: code
inspection + probe; a deliberate single-stage design. <sup>[fn-ops1](#fn-ops1)</sup>

<a id="ops2"></a>
**OPS2 — Enrolment as Author happens on opening the start screen** · ❓ · latent.
On a journal or press, a roleless signed-in user is enrolled in an
author-role group (Rule 3a) only when their submission is created, and
opening the start screen changes nobody's roles. On a preprint server a
user who holds no manager or author role there and is not a Site
Administrator (a user with no role, or a Moderator) is enrolled as
Author on opening the "Make a Submission" screen, self-registration or
not, even when that visit shows "Not Allowed" (Rule 3). Backing out
leaves the Author role on their account.
Question: should merely viewing the start screen change a user's roles?
Lean: no. Enrol at creation, as the other apps do. Basis: probe.
<sup>[c](#fn-c)</sup>

<a id="ops3"></a>
**OPS3 — A preprint author cannot delete their own draft: the wizard's "Cancel" does nothing and My Submissions refuses it** · 🐞 · medium.
On a preprint server, an author who presses "Cancel" in the submission
wizard and confirms "Cancel submission" sees the dialog close and
nothing else. The draft is not deleted, the wizard stays open, and no
message says why. Deleting the draft from My Submissions with "Delete
Incomplete Submissions" fails too, with the error "You do not have
permission to delete this submission.", although the screen offered the
deletion.
Only a server manager can delete the draft for the author.
Basis: probe, 2026-10-04. <sup>[o](#fn-o)</sup>

<a id="ops4"></a>
**OPS4 — The completion screen thanks whoever is looking at it** · ❓ · latent.
A preprint's "Submission complete" screen picks its message by the viewer's
posting rights, not the submitter's. A manager opening another author's
submitted wizard address reads "Thank you for submitting your preprint. You
can now post your preprint publicly." They are thanked and invited to post
a preprint someone else submitted, and the author-facing links (Review this
submission, Create a new submission, Return to your dashboard) are absent
from this variant.
Question: should the completion screen address the submitter rather than
the viewer? Lean: yes for the thank-you wording; offering a capable viewer
the post-it-now link is defensible. Basis: probe. <sup>[n](#fn-n)</sup>

<a id="ops5"></a>
**OPS5 — No acknowledgement email for a can-post submitter** · 🐞 · low.
A Preprint Server Manager who submits their own preprint under their
own role gets no confirmation email. A plain author submitting under the
same conditions gets "Thank you for your submission to …". The server
has a confirmation written for submitters who may post without
moderation, and it never reaches them; any copies to the primary contact
or other addresses are lost with it. It is the same fault as an
editorial-role submitter's missing confirmation on a journal or press
[A7](#a7).
Basis: probe, 2026-10-01. <sup>[q](#fn-q)</sup>

<a id="ops6"></a>
**OPS6 — The needs-an-editor email speaks journal language on a preprint server** · ❓ · minor.
When a preprint arrives with no moderator assigned, the manager's task
entry is preprint-worded ("A new preprint has been submitted to which a
moderator needs to be assigned."), but the accompanying email is the
journal template: "there is no editor assigned … assigning an editor under
the Participants section".
Question: should the email use preprint-server wording, as the matching
task entry does? Lean: yes. The pair is inconsistent on the same event.
Basis: probe. <sup>[q](#fn-q)</sup>

<a id="ops7"></a>
**OPS7 — A signed-in user who may not submit to a preprint server reads a raw translation key instead of the reason** · 🐞 · low.
A signed-in user who opens "New Submission" on a preprint server and
may not submit there gets the "Not Allowed" heading with a raw locale
code where the explanation and the server's contact link should be:
"##submission.wizard.notAllowed.description##" when authors must be
registered by the staff, and
"##submission.wizard.noSectionAllowed.description##" when every section
is closed to authors. A journal and a press show the proper text, in
every language that has it.
Both cases follow a deliberate setting: by default the "Author" role
allows self-registration and every section is open. The user can find
the contact on the server's "About" page. OPS lacks the two texts the
journal and the press define.
Basis: probe, 2026-10-01. <sup>[c](#fn-c)</sup>

<a id="ops8"></a>
**OPS8 — A further galley on a reloaded draft gets stuck in its upload window and shows no file until a reload** · 🐞 · medium · crash: script.
When the wizard is opened on a draft that already has a galley (resumed
after "Save for Later", or simply reloaded), adding a further galley
breaks the page's own script in the browser. The "Add File" window,
where the author typed the galley's label, stays open under "Upload a
File Ready for Publication". After the author picks the file, that
window stops at a blank "2. Review Details" step that cannot be
continued, and cancelling it leaves the new galley listed without a
file. What is stored is complete: the galley, its label and language,
and its file under the file's own name, which a reload shows. A draft's
first galley, and a second one added before the draft is first
reloaded, upload normally. The same page fault is [OPS9](#ops9).
Basis: probe, 2026-10-01. <sup>[fn-ops8](#fn-ops8)</sup>

<a id="ops9"></a>
**OPS9 — "Review" says no files were uploaded for a galley already on the draft** · 🐞 · medium · crash: script.
When the wizard is opened on a draft that already has a galley (resumed
later, or reloaded), the Review step's "Files" panel reads "No files
have been uploaded for this submission.", although "Upload Files" lists
the galley, no problem is raised and "Submit" is enabled. Only a galley
uploaded since the page was loaded is listed ("PDF Preprint Text"). The
author's last look before submitting tells them their file is missing.
A moderator gets the submission with every galley. The same page fault
breaks a further galley's upload [OPS8](#ops8).
Basis: probe, 2026-10-01. <sup>[fn-ops9](#fn-ops9)</sup>

<a id="ops10"></a>
**OPS10 — A Moderator already on a preprint is not told it was submitted** · ❓ · minor.
On a journal or press an editor already on the submission when it is
submitted gets "You have been assigned as an editor on a submission to
{journal}" at that moment (Side effects). On a preprint server neither a
Moderator added to the draft by a Preprint Server Manager nor a
submitter who chose "Preprint Server manager" gets any such email.
Question: should a preprint server tell the Moderators already on a
preprint that it has been submitted? Lean: yes. The journal and the
press send it for the same event.
Basis: probe. <sup>[fn-ops10](#fn-ops10)</sup>

<a id="ops11"></a>
**OPS11 — After "Order" on "Upload Files", the Review step lists the galleys in their old order** · 🐞 · low.
On a preprint server an author starts a new submission and, without
reloading, uploads two galleys on "Upload Files", presses "Order",
drags the second above the first, presses "Done" and goes on to
"Review". Its "Files" panel still lists them in upload order. Checked
apart, "Files" on "Upload Files" keeps the new order after a reload, so
the order is saved; a reload before "Review" empties that panel
[OPS9](#ops9). So the last screen before "Submit" shows the author an
order that is not the one saved; only that summary is wrong. A press's
chapters go stale on "Review" the same way
([→ Chapters & work type A13](U72-chapters-work-type.md#a13)).
Basis: probe, 2026-10-21. <sup>[fn-ops11](#fn-ops11)</sup>

<a id="ops12"></a>
**OPS12 — An author whose section closes while the start form is open reads a raw code on a preprint server** · 🐞 · low.
On a preprint server, when a manager closes the section an author has
chosen while the author's start form is open, "Begin Submission" is
refused with "##api.submission.400.inactiveSection##" under "Section"
and in the form's foot ("Go to Section:
##api.submission.400.inactiveSection##"). A journal reads "This section
is no longer receiving submissions." in both places. A press's start
form offers no series to choose, so a press is not affected.
When the manager restricts the chosen section to Managers and Moderators
instead, the refusal reads "##submission.sectionRestrictedToEditors##"
in the same places.
No draft is made, and after a reload the form no longer offers the
section, so the author can choose another; only the reason is missing.
Basis: probe, 2026-12-01. <sup>[fn-ops12](#fn-ops12)</sup>

### Retired

<a id="a11"></a>
**A11 — No profile affiliation, no submission: the wizard's start 500s** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13265).

<a id="a20"></a>
**A20 — Requiring a plain language summary made the submission wizard refuse saves of other fields** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13585).

<a id="omp3"></a>
**OMP3 — "Submit As" lists its roles in a changing order** · ✅ · retired. Not reproduced.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

<a id="fn-a"></a>
**a** — Ways in. Sidebar entry: `PKPTemplateManager::setupBackendPage()`
`$menu['submit']` (label `dashboard.startNewSubmission`), guarded by
`!$context->getData('disableSubmissions')` (AFFW-065). Reader block:
`MakeSubmissionBlockPlugin` (`plugins/blocks/makeSubmission`, PLUG-005),
template links to `about/submissions` (AFFR-092); the plugin ships in OJS
and OMP only — OPS has no `makeSubmission` block directory, and live
(2026-08-25) no plugin-grid row and nothing submission-shaped among its
sidebar options. Live-probed 2026-08-25 (OJS + OMP): the plugin is listed
**disabled** in Settings → Website → Plugins; after enabling it, Appearance
→ Setup → "Sidebar" offers ""Make a Submission" Block" — ticked, the reader
sidebar shows the "Make a Submission" block whose link lands on the
"Submissions" page (`about/submissions`). Page handler:
`PKP\pages\submission\PKPSubmissionHandler`
(ROUTE-027; ops `index`, `saved`, `cancelled`, and the deprecated `wizard`
op which `redirectUrl`s to `Repo::submission()->getUrlSubmissionWizard()` —
live-probed 2026-08-25: bare `/submission/wizard` lands on the start
screen; with a valid own draft's `submissionId` it lands in that draft's
wizard at its first step),
subclassed without new ops by each app's
`APP\pages\submission\SubmissionHandler` (ROUTE-051/070/086). Role
assignment on the handler: Author, Sub-editor (Section Editor), Manager,
Site Admin. Legacy "New Submission" button on the old submissions list
panel (AFFW-068, `SubmissionsListPanel.vue`
`submission.submit.newSubmissionSingle`): the panel's only remaining
server-side mount is the Native XML import/export plugin's submission
picker. Live-probed 2026-08-25 as the manager on all three apps: that
screen's export panel shows no such button anywhere (OJS tab "Export
Articles", OMP "Export", OPS "Export Preprints") —
`PKPNativeImportExportPlugin` blanks the panel's `addUrl` and the button
renders only when one is set, so it cannot appear on this mount by
construction. Dead-in-context; not documented as a body rule.

<a id="fn-b"></a>
**b** — Open/closed. Menu guard as in note a. Start screen:
`lib/pkp/templates/submission/start.tpl` shows the notification
`manager.setup.disableSubmissions.notAccepting` when
`$currentContext->getData('disableSubmissions')` (AFFW-070), else the start
form (AFFW-071). API guard: `PKPSubmissionController::add()` returns 403
with `author.submit.notAccepting` when `disableSubmissions` — creation only;
neither `PKPSubmissionHandler::showWizard()` nor
`PKPSubmissionController::submit()` re-checks the setting (basis of A1; the
notice string's manager-facing tail is A3). Live-probed 2026-08-25 on all
three apps: with the box checked, the sidebar entry disappears and the
typed `/submission` address shows only the notice, worded per app ("This
journal is not accepting submissions at this time. Visit the workflow
settings to allow submissions." — press/server on OMP/OPS); the identical
text shows to a plain author and to the manager, and "Visit the workflow
settings" is plain text, not a link (A3). Re-enabling restored the sidebar
entry and the start form. A1 live-probed 2026-08-25 (scratch journal,
"Disable Submissions" ticked in Settings → Workflow): a draft started
beforehand still opened as the normal wizard with no closure notice, was
filled, and submitted through to "Submission complete" — while the same
author's start screen carried only the not-accepting notice.

<a id="fn-c"></a>
**c** — Start gates. Wizard page authorization for a new submission adds
only `UserRequiredPolicy` and marks role assignments checked
(`PKPSubmissionHandler::authorize()`), so any signed-in user reaches the
start screen. OJS/OPS `SubmissionHandler::start()` shows
`submission.wizard.notAllowed[.description]` when
`getSubmitUserGroups()` is empty and `submission.wizard.noSectionAllowed.description`
when `getSubmitSections()` is empty; OMP checks only user groups (no
sections at intake). Shared `PKPSubmissionHandler::getSubmitUserGroups()`:
site admins → their manager/admin groups; others → their active groups with
submission-stage access; fallback → the context's author-role groups with
`permitSelfRegistration` — any one opens the gate; OMP seeds TWO
self-registering author-role groups out of the box (`Author` and
`Chapter Author`, OMP `registry/userGroups.xml`), where OJS and OPS seed
one (display only — enrolment happens in
`PKPSubmissionController::add()`, whose fallback,
`UserGroup::withContextIds()->withRoleIds(Role::ROLE_ID_AUTHOR)->first()`,
enrols into the first author-role group the database returns, with no
`ORDER BY` (on PostgreSQL the storage order, which a saved role option
changes) and *without* re-checking `permitSelfRegistration` — Rule 3a,
A23, note fn-a23; the same fallback catches editorial roles the gate
admits — note fn-a9). OPS overrides
`getSubmitUserGroups()` and calls `Repo::userGroup()->assignUserToGroup()`
directly while rendering the start page (basis of OPS2). Editor-restricted
sections admit `PKPSection::getEditorRestrictedRoles()` = Site Admin,
Manager, Sub-editor, matched by role (`isEditor()`), so every group
with the manager role (OJS registry: Journal manager, Journal editor,
Production editor) or the sub-editor role (Section editor, Guest
editor) passes; Rule 3 names them. Section closure roster:
`Repo::section()` collector `excludeInactive()` +
`getEditorRestricted()` in `getSubmitSections()`. Live-probed 2026-08-25:
a signed-in user with no role in the journal reaches the start form; on
OJS the Users list showed no enrolment after the visit and an "Author" row
only after "Begin Submission", while on OPS the same check showed the
"Author" row after the bare page open, before anything was pressed (OPS2).
With the Author role's "Allow user self-registration" box unchecked, the
same kind of user instead got the "Not Allowed" page, body verbatim: "You
are not allowed to submit to this journal because authors must be
registered by the editorial staff. If you believe this is an error, please
contact Site Admin." (the site contact's display name) — the verbatim body
is OJS-probed. Suite runs 2026-08-26: on OMP, unchecking the box on the
Author group alone left the start form reachable — the roleless user came
through the press's second self-registering group, Chapter Author — and
the "Not Allowed" page appeared only with self-registration off on both
groups (the group-set gate). On OPS the page's heading showed but the
explanation beneath it rendered as the literal
`##submission.wizard.notAllowed.description##`: OPS's app locale files
define neither `submission.wizard.notAllowed.description` nor
`submission.wizard.noSectionAllowed.description` — OJS defines both, and
OMP defines the one (`notAllowed.description`) its handler uses
(rechecked against the checkouts 2026-08-26; OPS7). Section roster the
same day: the author's radio offered only the open sections; a Journal
Manager was additionally offered the editor-restricted one; the deactivated
section was offered to no one.
The page's roster is the account's groups with a Submission-stage row
(`withStageIds([WORKFLOW_STAGE_ID_SUBMISSION])` in
`getSubmitUserGroups()`), which the stock manager group lacks, while
`PKPSubmissionController::add()` accepts any of the user's manager or
author groups (its stage filter is commented out pending
pkp/pkp-lib#10929), so for a manager the page and the request disagree
(Rule 3, A25, note fn-a25). Live-probed 2026-11-23 (Rules 3, 3a; OPS2),
two runs per app on OJS, OMP and OPS `main`, scratch contexts with
throwaway users, kept script `shared/playwright/checks/U21/I21/i21.js`:
with every author-role group as installed, merely opening the start
page added "Author" to a roleless Reader ("Author, Reader") and to a
Moderator with no other role ("Author, Moderator") on OPS, while on OJS
and OMP the same visits left a Reader and a Section (Series) editor
with their roles unchanged. OPS's `getSubmitUserGroups()` override
lists only the user's manager, site-admin and author groups, so by the
code any other role is enrolled the same way. With "Allow user
self-registration" off on every author-role group, a Journal (Press)
editor and a Section (Series) editor with no other role, and an Author,
still got the start form on OJS and OMP, and a roleless Reader got the
"Not Allowed" page (OPS: OPS7's raw key). On OPS, with "Author"'s
self-registration off, that first visit already enrolled the roleless
Reader and a Moderator with no other role ("Author, Reader", "Author,
Moderator"), and their second visit got the start form, in both runs:
the override assigns the author group before it looks for a
self-registering one, and returns none (Rules 3, 3a; OPS2).
OPS7 issue report: [pkp-e2e#332](https://github.com/jardakotesovec/pkp-e2e/issues/332) ([docs/issues/U21-OPS7-preprint-not-allowed-page-raw-key.md](../issues/U21-OPS7-preprint-not-allowed-page-raw-key.md)).

<a id="fn-d"></a>
**d** — Start form. Shared `PKP\components\forms\submission\StartSubmission`
(VUE-023 hosts it): intro (`beginSubmissionHelp`), locale radio when
`getSupportedSubmissionLocaleNames() > 1`, required rich-text `title`,
checklist confirm (`submissionChecklist` → one `submissionRequirements`
checkbox), `userGroupId` "Submit As" radio when ≥2 qualifying groups
(qualifying = groups with submission-stage access where such stages exist),
privacy consent (`privacyStatement`, or the site's when
`sitewide_privacy_statement` config is set). OJS/OPS subclass adds
`sectionId` radio when >1 open section (hidden field when exactly 1) with
per-section policy text via `showWhen`; OMP subclass adds the `workType`
radio (Monograph / Edited Volume). The OPS copy is a fork of the OJS
subclass (identical logic, `author.submit.serverSectionDescription`
description) — forked-copy rule: shared claims need the cross-app probe.
Live-probed 2026-08-25, all three apps: field roster and order as the
table states; the checklist fieldset is titled "Submission Checklist" on
OJS and OPS but "Submission Requirements" on OMP; with a single submission
language no Submission Language radio appears anywhere; selecting a
section renders its policy text beneath the radio list. "Submit As"
(same day, OJS): a "Journal manager"+Author account got no radio — the
stock Journal manager group carries no stage assignment, leaving one
eligible group — while a "Journal editor"+Author account got the fieldset
"Submit As", description verbatim: "Select the role that best describes
your contribution to this submission. Select an editorial role if you want
to edit and publish this submission yourself."
Live-probed 2026-09-28 (two runs per app, scratch contexts with
throwaway users; Rule 4a, Actors "Start a submission"): the
roster is `getSubmitUserGroups()` — on OJS and OMP the user's groups with
submission-stage access, so a sub-editor group qualifies and the stock
manager group (no stage) does not; OPS overrides it with the user's
manager, site-admin and author groups. OJS offered "Author" + "Section
editor" and "Author" + "Journal editor"; OMP "Author" + "Series editor"
and "Author" + "Press editor"; OPS offered no fieldset to a Moderator +
Author (submitted as Author) and "Author" + "Preprint Server manager" to
a manager + Author, while a Journal/Press manager + Author got none on
OJS and OMP. The first radio was the checked one in every visit. The
fieldset's description read only "Select the role that best describes
your contribution to this submission." beside "Section editor" or
"Series editor", and added "Select an editorial role if you want to edit
and publish this submission yourself." beside "Journal editor", "Press
editor" and "Preprint Server manager". Refusal: note fn-a14; order:
note fn-a21.
Live-probed 2026-10-05 (Rule 4, leaving), two runs per app on OJS, OMP
and OPS `main` and on `stable-3_5_0`: an Author at 1280px typed a title
on the start form and went to My Submissions; no dialog opened and the
page landed on `dashboard/mySubmissions?currentViewId=active`. Narrow
window: note fn-a22.

<a id="fn-e"></a>
**e** — Creation. `StartSubmissionForm.vue` strips `title` from the
submission payload (AFFW-073), POSTs to the submissions API, then saves
`title` against `publications[0]` and redirects to
`submission.urlSubmissionWizard` keeping the spinner (AFFW-074/075).
`PKPSubmissionController::add()`: validates section
(exists/active/editor-restricted) and `userGroupId` against the submitter's
groups; picks the Author-role group by default when none was chosen; creates
submission + first publication; `Repo::stageAssignment()->build()` assigns
the submitter (metadata-edit allowed while a draft); when submitting under
an Author group (`roleId === ROLE_ID_AUTHOR`, so any author-role group,
"Translator" included), creates the contributor from the user's profile
and makes it the publication's primary contact.
`Repo::submission()->add()` stamps
`dateSubmitted` unless the object carries a `submissionProgress`, and
`PKPSubmissionController::add()` builds it without one, so every draft
has a submitted date from its creation (Rule 5, A26, note fn-a26).
Live-probed 2026-09-28 (Rule 5's editorial-role sentence): a user who
chose "Journal editor", "Press editor" or "Preprint Server manager"
submitted with the Participants list, read by the submitter and by a
Journal Manager, holding only themself in that role, and the
Contributors step empty; the same users choosing "Author" were listed as
"Author".
Refusals (Rule 5a). `PKPSubmissionController::add()` refuses a section
that is gone, inactive or editor-restricted with a 400 on `sectionId`
(`api.submission.400.inactiveSection`; OPS: fn-ops12), which the start
form shows as a field error; the API's form-token check answers 403
`{"error":"The form could not be submitted. You may have been logged
out. Please reload the page and try again."}`, which the form shows as
a passing notice. Live-probed 2026-11-27, two runs per app on OJS, OMP
and OPS `main`, scratch contexts, kept script
`shared/playwright/checks/U21/I27F/i27f.js`, as the Author: with the
start form filled, a second page of the same browser signed out and in
again (the page's token changed), and "Begin Submission" answered 403
on all three, with no navigation, no field error and no dialog, the
notice above, and no draft in the database; a reload showed the form
empty. On OJS and OPS, a section ("Alpha") picked on the filled form
and then marked inactive (`sections.is_inactive = 1`, as the section
window's "Mark this section as inactive…" stores it): 400, the reason
under "Section" and as "Go to Section: …" at the foot after "Please
correct one error.", the notice "The form was not saved because 1
error(s) were encountered. …", no draft, and after a reload no "Section"
choice at all (one section left open). No server error and no page
error in any run.

<a id="fn-f"></a>
**f** — Draft state and access. `submissionProgress` (submission schema,
note r) holds `start` or the current step id; empty = submitted.
`PKPSubmissionHandler::index()` routes: no id → start; `submissionProgress`
non-empty → wizard; else → complete screen. Existing-submission access is
`SubmissionAccessPolicy` (the workflow's role × assignment gate — Manager
and Site Admin unassigned, Author/Sub-editor by assignment). Live-probed
2026-08-25 (OJS): a Journal Manager typing another author's draft address
got the full wizard, footer "Cancel" included; a Section Editor assigned as
participant got the wizard with "Save for Later" and "Continue" but no
"Cancel"; an unassigned Section Editor and a different Author were both
turned away with the denial page, verbatim "The current role does not have
access to this operation." The assignment route, probed the same day: the
editorial dashboard row for an incomplete submission offers only "Complete
submission" (no workflow opener), but the workflow screen still opens at
its typed address (`/dashboard/editorial?workflowSubmissionId={id}`),
where the "Participants / Assign" panel's legacy "Assign Participant"
modal (role filter, name search, per-user radio) assigned the Section
Editor to the draft.
Resume step: `SubmissionWizardPage.vue` `created()` opens the step matching
`submission.submissionProgress`, which only `saveForLater` updates
(note j), when the address carries no hash; with one it opens Upload
Files (note fn-a24). `saveForLater()` sends the last entry of
`startedSteps`: the `currentStepIndex` watcher adds every step up to the
one opened, so that entry is the furthest step opened since the page
loaded, and a wizard opened at the recorded step starts with every step
up to it. Live-probed 2026-08-25: pressing Continue fires no write (request
log empty across two step advances), and a plain reload reopened the
wizard at Upload Files with the later steps no longer marked reached.
Live-probed 2026-11-13 (Rules 6, 6a, 10; OJS, OMP, OPS, two runs each,
scratch contexts, as the submitting Author): the My Submissions row read
"{id} Author — {title} Incomplete Complete submission" on OJS and OMP and
"{id} Author — {title} Production Complete submission" on OPS, and
"Complete submission" opened the bare wizard address in the same tab.
Saved from "Details" after reaching "Review", the PUT carried
`step=review` and the draft reopened on "Review" (My Submissions and the
bare address); reopened there and saved again from "Upload Files",
still `step=review`, reopening on "Review". Walked to "For the Editors"
("For Readers" on OPS), "Back" twice to "Details", a new Title typed and
the footer "Save for Later" pressed at once: `step=editors`, reopening
on that step with the new Title kept. Saved on "Contributors" as the
furthest step: `step=contributors`, reopening on "Contributors" from My
Submissions, the bare address, the Saved for Later link and the mail
link. Walked to "Contributors" by Continue and left for My Submissions,
never saved: reopened on "Upload Files", the later rail entries plain
text. A seeded submitted submission's wizard address, bare and with
`#details`, showed "Submission complete" and no step rail.

<a id="fn-g"></a>
**g** — Steps. `PKPSubmissionHandler::getSteps()`: files, details,
contributors, editors, reviewerSuggestions (only when
`reviewerSuggestionEnabled`), review. Details step
(`getDetailsStep()`): `Details` form (title required; keywords when the
`keywords` setting is request/require; abstract with section word
limit/requirement passed by the OJS/OPS handlers; a press passes no section
args), `PKPCitationsForm` when `citations` request/require, data sections
(`dataCitations` manager section, `PKPDataAvailabilityForm`) under one
"Data" heading, `funders` section and `PKPFundingStatementForm` under one
"Funding" heading. The funding statement came over from `ForTheEditors`
with pkp/pkp-lib#13375; at the PR head `5034b4aa64` (pkp-lib#13446 with
ui-library#1005), before its merge, a regression read drove it on OJS on
2026-10-06: the statement at require, left empty, put "This field is
required." over the Review step's "Details" panel line and inline on
the Details field, "Submit" disabled; typed in Details, it autosaved,
showed on the Review panel and was stored with the submission; "For the
Editors" then held the comments box alone. For the Editors
(`getEditorsStep()`): `ForTheEditors` form (metadata fields become
required when their setting is `METADATA_REQUIRE`; `categoryIds` when
`submitWithCategories` + categories exist) + `CommentsForTheEditors`
(`submission.submit.coverNote` "Comments for the Editor"). OMP adds the
chapters grid section to Details (`ChapterGridHandler`; chapter atoms belong
to *Chapters & work type*) and the `seriesId` radio in its
`ForTheEditors`. OPS replaces the files step with the galleys template
section (`PreprintGalleyGridHandler` grid, AFFW-125) and splices License
(`LicenseUrlForm`) and Relation (`RelationForm`, first field required) into
the editors step. Header line: `getSubmittingTo()` — OJS/OPS section and/or
language sentence (only when >1 of either), OMP work-type sentence
(AFFW-077/079). Section types and template hooks: wizard.tpl
(AFFW-081..088); per-app page components `SubmissionWizardPage[OMP|OPS].vue`
(VUE-029; OPS variant tracks galleys via `galley:*` events, AFFW-112).
Live-probed 2026-08-25: step rail verbatim on OJS/OMP "1 Upload Files ·
2 Details · 3 Contributors · 4 For the Editors · 5 Review"; OPS's fourth
entry reads "4 For Readers" and its comments box "Comments for the
Moderator". Same day: ticking the review settings' "Reviewer Suggestion at
Submission" checkbox ("Allow authors to suggest potential reviewers at
submission process") inserted "5 Reviewer Suggestions" between For the
Editors and Review plus a Review-step "Reviewer Suggestions" panel ("No
reviewers have been suggested for this submission." while empty);
unticking removed both; the OPS workflow settings offer no Review tab at
all. Suite runs 2026-09-07: on OMP the comments box is titled "Cover Note
to Editor" (the press's own `submission.submit.coverNote` string) with the
same help text, and the discussion row and the mailed copy carry that
title; OJS's read "Comments for the Editor" and OPS's "Comments for the
Moderator" the same way. Same day, the install default: a fresh
context's Settings → Workflow → Submission › Metadata screen reads
`keywords` and `citations` at "request" on OJS, OMP and OPS, and the
seeded context's Details step showed "Keywords" (help "Keywords are
typically one- to three-word phrases…", no "Required" mark) between
"Title" and "Abstract * Required" on all three.
Live-probed 2026-11-27, two runs per app on OJS, OMP and OPS `main`,
scratch contexts (kept script `shared/playwright/checks/U21/I27F/i27f.js`):
with `subjects` at `enable` ("Do not request subjects from the author
during submission.") and the other six items at `request`, "For the
Editors" ("For Readers") listed Disciplines, Supporting Agencies,
Coverage, Rights, Source and Type and no Subjects; with all seven at
the install default, none of them. "Categories" ("Select only the categories that are appropriate
for your submission. Selected: None", "Select Categories") showed with
`submitWithCategories` on and two categories, and not with it off and
a category, nor on with no category. Header line: two open sections and
one language read "Submitting to the Alpha section." / "Submitting to
the Articles section." with "Change" (OJS, OPS); with one section left
open and one language, no such line.

<a id="fn-h"></a>
**h** — Navigation. Footer buttons `common.continue` / `common.back` /
`form.submit` (AFFW-093, 097); step rail `<steps>` with
`submission.wizard.completeSteps`, `common.showingSteps`,
`common.showAllSteps` (AFFW-080). Hash history:
`openStep`/`addHistory`/`openUrlHash` push `#stepId` and reopen on
`hashchange` (AFFW-101; `Page.vue` registers the listener). Live-probed
2026-08-25: hash, tab title and the browser Back button track every step
change; no Back button on step 1. Unreached rail entries render as plain
text (no button) and clicking them does nothing; a fragment-only address
edit on the open wizard fires `hashchange` and opens any step id — earlier
steps then show as completed, and validation runs only when the opened
step is Review — while a full page load with any hash opens Upload Files
and rewrites the hash to `#files`, `#review` included (`created()` opens
`steps[0]` whenever `location.hash` is set, and the step watcher rewrites
it before `openUrlHash()` reads it). The 2026-08-25 probe read that as
the resume step, which it is for a draft never saved for later;
re-probed 2026-11-13 on a draft with a recorded step, the load opened
Upload Files too (A24, note fn-a24).
Tab title: `submission.wizard.titleWithStep`. Narrow-window collapse
(Rule 8a, A10) live-probed 2026-08-26, fresh browser contexts sized
before load: a fresh load at 480px or 375px renders no collapse and the
document scrolls sideways (scrollWidth 1056 against a 375px viewport,
step buttons laid out past the right edge) on OJS and, at 375px, on OMP;
OPS collapses at 375px (scrollWidth 558); the OJS loads tried at 600 to
1024px that day collapsed (`.pkpSteps--collapsed`, "1/5 steps" + "Show
all steps"). The same OJS page resized 1440→375 *without* reload
collapses correctly; reloading at that width breaks it again —
reproduced in both orders, twice. Width checks 2026-10-01 (the issue
report's `diag.js`, reloads at 375 to 1200px on `main`, PKP's default
dataset): the wrapper gets the window's width less 368px and the steps
need 702px (682px on OPS), so the rail fits from about 1070px (1050px
on OPS); OJS and OMP stayed uncollapsed on every load from 375 to 540px
(three loads each at 375) and at 700 and 900px, OJS at 800px on one
load of two, and both collapsed at 600px on every load; OPS collapsed
at every width. `Steps.vue` runs its first width check in `mounted()`,
before the child steps render, so it measures an empty row; only a later
size change (OPS's "Upload Files" filling in after "Loading") makes it
check again. On `stable-3_5_0` the same day OJS stayed uncollapsed at
1024 and 1050px on every load and OPS at 1024px on three loads of four.
A10 issue report: [pkp-e2e#316](https://github.com/jardakotesovec/pkp-e2e/issues/316) ([docs/issues/U21-A10-phone-wizard-step-rail-not-collapsed.md](../issues/U21-A10-phone-wizard-step-rail-not-collapsed.md)).

<a id="fn-i"></a>
**i** — Autosave. `autosave` mixin: a 500 ms job timer
(`_runAutosaveJobs()`); once more than 60 s have passed since
`lastSavedTimestamp` (set at page load, then to each successful save's
queue time) it queues the forms changed since (`staleForms`,
`SubmissionWizardPage.addAutosaves()`); an unchanged step sends nothing;
failed saves park in browser localStorage and flip
`isDisconnected` (footer `common.saving` / `common.reconnecting` /
`common.lastSaved`, AFFW-094); reconnect retries back off 4 s → 30 s. Save
buttons disable on `isDisconnected` (AFFW-078, 096); submit enablement
requires `!isAutosaving && !isDisconnected` (note m). Restore dialog on
load when stored autosaves exist: `common.unsavedChanges` title,
`common.unsavedChangesMessage`, `common.yes` / `common.discardChanges`
(AFFW-108). A save answered 403 (a stale form token) is kept in
localStorage like a lost connection's and resent with the same token,
under the generic "Error" dialog (Rule 9d, note fn-a27).
Live-probed 2026-08-25: the save fired ≈55 s after typing stopped, with no
per-keystroke request; the footer flashed "Saving" for ~300 ms, then
"Last saved 0 seconds ago", the relative time ticking every ~3 s
("… 57 seconds ago" → "Last saved 1 minute ago"). On first arriving at a
step the footer already read "Last saved 3 seconds ago" although no save
request had been made in the session — the counter starts from page load
(A4). Live-probed 2026-09-30 (Rule 9, A15, A18; three apps, two runs
each): typed 2–6 s after the load, saved 51–58 s after typing (the ≈55 s
above); typed 40 s in, 17–20 s after; typed 75 s in, within a second,
mid-typing; a second change 20 s after a save, 37 s after typing (60.5 s
after that save). The "Saving" came as the footer reached "Last saved 1
minute ago". No request in 75 s on an unchanged "Upload Files" or in
40–75 s on an unchanged "Details"; "Continue" and the rail sent the typed
Title 0.1–0.5 s after the press. Offline live-probed 2026-08-25 (network-level offline emulation, two
sittings): typing offline leaves the ticker counting until the queued save
fails; the footer then flashes "Saving" and settles on "Reconnecting", both
"Save for Later" buttons and (on Review) "Submit" carry `disabled`, while
Back, Cancel and Continue never do; failed retries came at growing gaps
(4/8/16 s). Back online, the next retry succeeded, the footer returned to
"Last saved …", the buttons re-enabled, and the offline-typed text was on
the server at the next fresh open. Control the same day: on Review with
nothing unsaved, ~110 s offline changed nothing — no request attempted,
Submit still enabled. Restore dialog verbatim: title "Unsaved Changes",
message "We found unsaved changes from 20 seconds ago. This can happen if
you lose connection to the server while working. Restoring those changes
may overwrite any changes you have made since then. Would you like to
restore those changes now?" ("20 seconds ago" is a live relative time);
"Yes" restored the text, which a later autosave sent; "No, discard unsaved
changes" left only the last server-saved content.
Live-probed 2026-09-28, two runs per app on all three (Rules 8 and 9):
a draft walked to "Review" by "Continue", "Details" reopened from the
rail, its Title typed or its References box filled, then "Review"
reopened from the rail (0 s or 1.5 s after the last keystroke, or with no
pause) or by "Continue", and "Submit" pressed at once: 42 submits, each
kept the change. Every move sent one `PUT …/publications/{id}` (200)
before the Review check's `_validateOnly` request; "Review", the submit
dialog, the author's workflow header and the Journal Manager's
"References" page all showed the change, and no late autosave or 401
followed. The rail back to "Upload Files" saved the same way. The
2026-08-25 observation in note f (no write on "Continue") was a step with
nothing changed. An untouched step sent its timer save 58.7–59.7 s after
typing stopped. Leaving: note fn-a15.
A4 issue report: [pkp-e2e#324](https://github.com/jardakotesovec/pkp-e2e/issues/324) ([docs/issues/U21-A4-wizard-footer-claims-save-on-load.md](../issues/U21-A4-wizard-footer-claims-save-on-load.md)).

<a id="fn-j"></a>
**j** — Save for later. `SubmissionWizardPage.saveForLater()` flushes
autosaves then PUTs `…/saveForLater` with the furthest started step
(AFFW-102); failure dialog `common.disconnected` /
`submission.wizard.unableToSave` (AFFW-103).
`PKPSubmissionController::saveForLater()` writes `submissionProgress` and
sends `SubmissionSavedForLater` (MAIL-053, key `SUBMISSION_SAVED_FOR_LATER`,
seeded in all three apps' `registry/emailTemplates.xml`; excluded from the
OPS mailable-management map but still sent) — `recipients([$request->getUser()])`,
the basis of A2. Saved screen: `saved.tpl` (AFFW-131) — heading
`submission.wizard.saved`, resume link, `submission.wizard.saved.emailConfirmation`.
Live-probed 2026-08-25 on all three apps (scratch contexts): the Saved for
Later screen and the email — subject "Resume your submission to {context}" —
arrived identically worded on OJS, OMP and OPS (settling the OPS caveat:
hidden from OPS email management, still sent); the mail's only submission
link is the plain wizard address, and following it reopened the wizard at
the step recorded — the resume step travels with the draft, not the link.
Manager run the same day (A2): the manager saving another author's draft
got the sole email, the author got none, and the screen's note read "We
have emailed a copy of this link to you at {the manager's address}." while
its link named the author.
Re-probed 2026-11-13 on OJS, OMP and OPS, two runs each (scratch
contexts): two enabled "Save for Later" buttons on every step, one in
the header and one in the footer, each landing on
`…/submission/saved?id={id}` (the same after a reload); the screen read
"Your submission details have been saved in our system, but it has not
yet been submitted for consideration. You can return to complete your
submission at any time by following the link below.", one link
"Author — {title}" to the bare wizard address, and "We have emailed a
copy of this link to you at {the presser's address}.", identically on
all three. A Title typed on "Details" and the footer button pressed at
once: the link already named the new title. The A2 split held (the
Journal Manager saving the Author's draft got the one mail, the Author
none; the Author's "Complete submission" then reopened at the step the
manager recorded). With the `…/saveForLater` request aborted, a
"Disconnected" dialog read "An error was encountered and we were unable
to save your submission. You may have been disconnected." with one
"OK"; after it the wizard stayed on its step, both buttons enabled, and
the draft had recorded nothing.

<a id="fn-k"></a>
**k** — Reconfigure. "Change" opens `ReconfigureSubmissionModal` (VUE-081,
title `submission.wizard.changeSubmission`) hosting the per-app
`ReconfigureSubmission` form: shared base adds `locale` when >1 submission
language; OJS/OPS add `sectionId` (+ per-section policy text) when >1 open
section — the OPS copy is again a fork of the OJS subclass; OMP adds
`workType`. `SubmissionWizardPage.reconfigureSubmission()` splits values by
`reconfigureSubmissionProps` (OJS/OPS `locale`; OMP `locale`,`workType`) and
`reconfigurePublicationProps` (OJS/OPS `sectionId`; OMP none), PUTs
submission then publication, and reloads the page (AFFW-098..100). No
`$submittingTo` string → no line and no Change control (wizard.tpl guard,
AFFW-079). Live-probed 2026-08-25 (OJS, two open sections + two languages):
"Change" opened "Change Submission Settings" with the language and section
choices; saving reloaded the wizard, the "Submitting to…" line named the
new section and language, and the new section's abstract requirement and
word cap applied to the Details step immediately (reverting on switching
back). Single-configuration control the same day: on a one-language,
one-section scratch journal and preprint server the wizard rendered no
"Submitting to…" line and no "Change" control anywhere, while a matching
scratch press kept "Submitting a Monograph. Change" — the work type stays
reconfigurable. OMP and OPS reconfigure fork controls: notes fn-omp1 /
fn-ops1.

<a id="fn-l"></a>
**l** — Review step. Entering the last step runs `validate()` — a
`_validateOnly` PUT to the submit endpoint; `errors` map back onto the
step forms and the banner `submission.wizard.errors` (AFFW-089, 106, 109).
Overlay `submission.wizard.validating` while autosaving/validating
(AFFW-091). Review panels: `review-details.tpl` one panel per locale, title
& abstract always, keywords / plain-language summary / data availability
only when their setting is request/require (AFFW-113..115);
`review-editors.tpl` metadata items each gated by their setting, categories
when enabled, comments (AFFW-116..118) — also one panel per locale:
live-probed 2026-08-26 (scratch journal, English + French (Canada)
submission languages), Review panel headings verbatim "Files, Details
(English), Details (French (Canada)), Contributors, For the Editors
(English), For the Editors (French (Canada))"; `review-files.tpl` file list with
genre badge and `errors.files` notifications (AFFW-119);
`review-contributors.tpl` with `submission.wizard.noContributors` empty
warning (AFFW-120); `review-reviewer-suggestions.tpl` (AFFW-121); field
renderer `review-publication-field.tpl` with `common.noneProvided`
(AFFW-122). OPS: `review-galleys.tpl` (`author.submit.noFiles` when empty,
AFFW-126) + `review-license.tpl` (AFFW-127); the OPS relation panel and OMP
chapters panel render on the same hook; *Preprint relations* and
*Chapters & work type* own their atoms. Confirmation section:
`ConfirmSubmission` form — one
`confirmCopyright` checkbox only when the context has a `copyrightNotice`
(AFFW-092). Live-probed 2026-08-25 (scratch journal): an empty draft
walked to Review on "Continue" alone; the "Checking your submission"
overlay showed while the check ran; banner verbatim "There are one or more
problems that need to be fixed before you can submit. Please review the
information below and make the requested changes."; the Files panel
complained "You must upload at least one Article Text file." and the
Abstract item "This field is required."; the auto-listed submitter meant
no contributors complaint; "Submit" carried `disabled`; each panel's
"Edit" reopened the step that owns it. Copyright probed both ways the same
day: with the journal's Copyright Notice empty (Settings → Workflow →
"Author Guidance"), Review showed no Confirmation section and Submit
enabled without any tick; with a notice saved, Review gained the bottom
section "Confirmation — Please confirm the following before you submit."
with the box "Yes, I agree to the copyright statement.", and Submit stayed
disabled until it was ticked. On OPS the files review panel is titled
"Files", its galley row reads label + component ("PDF Preprint Text"),
and the empty complaint is "You must upload at least one Preprint Text
file."
Live-probed 2026-09-28, two runs per app (Rules 12a, 12b): a submission
started in an editorial role reached "Review" with "No contributors have
been added for this submission." on the Contributors panel, no banner,
"Submit" enabled, and the submit completed, on all three apps. On OPS the
"License" and "Relation status" panels' "Edit" left the step at "5
Review" and the address at `#review`, with no script error and no
dialog, while "For Readers" "Edit" opened "4 For Readers" (`#editors`);
the cause, a step id missing from both panels' templates, is in the
*Preprint relations* spec's note f-a11. The OPS Files panel after a
reload: note fn-ops9.

<a id="fn-m"></a>
**m** — Submit gates and the submit action. Enablement:
`canSubmit = !isAutosaving && !isDisconnected && isValid && isConfirmed`
(every checkbox in the confirmation form ticked — AFFW-107); the footer
primary button disables on the last step otherwise (AFFW-097). Server
check `Repo::submission()->validateSubmit()` (shared): not already
submitted (`submission.wizard.alreadySubmitted`), title in submission
locale, contributor given/organization names + non-ROR affiliation names in
submission locale, every `Context::getRequiredMetadata()` item, required
genres (`GenreDAO::getRequiredToSubmit()` →
`submission.files.required.genre[s]`), plain-language summary when
`METADATA_REQUIRE`. OJS and OPS overlay (forked copies — cross-app probe
required): section abstract requirement + abstract/plain-language word
limits. `PKPSubmissionController::submit()` additionally rejects an
inactive or editor-restricted section
(`submission.wizard.sectionClosed.message`). Confirm dialog:
`submission.wizard.confirmSubmit` (OJS/OMP), OPS
`submission.wizard.confirmSubmit[.canPublish]` branching on
`Repo::publication()->canCurrentUserPublish()` (AFFW-104;
`SubmissionHandler::getConfirmSubmitMessage()` OPS override). On success:
`Repo::submission()->submit()` clears `submissionProgress`, stamps
`dateSubmitted` again, replacing the draft's creation time (A26), fires the `SubmissionSubmitted` event, opens the
comments-for-editors discussion, auto-creates stage task templates;
`confirmCopyright` adds the `SUBMISSION_LOG_COPYRIGHT_AGREED` event-log
entry with the notice text. Submit dialog live-probed 2026-08-25, verbatim
per app — OJS/OMP: "The submission, {title}, will be submitted to
{context} for editorial review. Are you sure you want to complete this
submission?"; OPS plain author: "Are you sure you want to submit {title}
to {server}? Once you submit, a moderator will review the preprint before
posting it online."; OPS can-post submitter: "…Once you submit, you will
be able to review your submission and post it online." OPS's
`canCurrentUserPublish()` answers no for a user with an Author stage
assignment on the submission unless a `Publication::canAuthorPublish`
hook (a screening plugin) says yes, and yes for anyone else, so the
can-post text goes to a submitter who submitted in the manager role
(scenario 15's control).
Validation live-probed 2026-08-25: against a 50-word section cap, the
Details counter read "Word Count: 60/50" and the Review complaint was
verbatim identical on OJS and OPS — "The abstract is too long. It should
be 50 words or less. It is currently 60 words long."; on a scratch press
the Abstract field carried no "Required" marker and an empty abstract
raised no complaint (the otherwise-empty monograph's only complaint:
"You must upload at least one Book Manuscript file."). Double-submit the
same day (two tabs, one author): the second tab's confirm drew the server
refusal — 400, "This submission has already been submitted. Please visit
your submissions dashboard to view it." in the browser's own traffic —
while the screen showed only the generic problems banner with zero item
complaints, no toast and no dialog (A6; the `submissionProgress` error key
has no panel mapping in the Review step's error display). Activity log the
same day (manager's Activity Log & Notes, History tab): "Article
submitted" beside the copyright entry rendered verbatim "{$filename}
({username}) agreed to the copyright terms for submission." — the
`{$filename}` token literal (A5). The copyright box must be re-ticked on
every fresh visit to Review (test-authoring note).
A6 issue report: [pkp-e2e#326](https://github.com/jardakotesovec/pkp-e2e/issues/326) ([docs/issues/U21-A6-double-submit-empty-problems-banner.md](../issues/U21-A6-double-submit-empty-problems-banner.md)).
A5 issue report: [pkp-e2e#325](https://github.com/jardakotesovec/pkp-e2e/issues/325) ([docs/issues/U21-A5-copyright-agreed-log-raw-placeholder.md](../issues/U21-A5-copyright-agreed-log-raw-placeholder.md)).

<a id="fn-n"></a>
**n** — Complete/terminal screens. `complete.tpl` (OJS/OMP, AFFW-129):
heading `submission.submit.submissionComplete`, text
`submission.submit.whatNext.description`, links `whatNext.review`
(→ `getWorkflowUrl()`: author-assigned users → the author workflow url,
others → editorial), `whatNext.create`, `whatNext.return`. OPS
`complete.tpl` (AFFW-130) branches on
`Repo::publication()->canCurrentUserPublish()`:
`submission.submit.complete.canNotPost` + the three links, or
`…canPost` with the workflow link inline. `cancelled.tpl` (AFFW-132):
heading `submission.wizard.submissionCancelled` + create/return links; the
`cancelled` op requires no submission id. The wizard address of a submitted
submission reaches `complete()` via `index()` routing (note f).
Live-probed 2026-08-25, all three apps: complete-screen body verbatim on
OJS "The journal has been notified of your submission, and you've been
emailed a confirmation for your records. Once the editor has reviewed the
submission, they will contact you." (press-worded on OMP); OPS
cannot-post variant "Thank you for submitting your preprint. The server
has been notified of your submission and you have been emailed a
confirmation for your records. Once the moderator has reviewed your
submission, they will post your preprint or contact you." The author's
"Review this submission" opened My Submissions with that submission's
workflow view; a manager typing the same address got the screen with the
link pointing at the editorial dashboard instead; re-typing the wizard
address re-answered with the same screen, no "Cancel" anywhere on it.
OPS4 observation, same day: the `canCurrentUserPublish()` branch keys on
the current user, so a manager at another author's submitted address read
the can-post text "Thank you for submitting your preprint. You can now
post your preprint publicly." with the single inline link "post your
preprint" and none of the three standard links.

<a id="fn-o"></a>
**o** — Cancel. Footer `#cancelSubmission` link-button shown when
`$canCancelSubmission` (AFFW-095): `showWizard()` sets it for context
Managers / Site Admins and for users holding an author-group stage
assignment on the submission. Dialog `submission.wizard.submissionCancel` /
`submission.wizard.cancel.confirmation`, `common.ok` + `common.cancel`,
negative style; DELETE to the backend submissions endpoint, redirect to the
cancelled screen (AFFW-105). Server guard
`Repo::submission()->canCurrentUserDelete()`: Manager (context) or Site
Admin, or an Author with a submission-stage author assignment while
`submissionProgress` is non-empty — i.e. drafts only for authors. No
mailable is dispatched on the path. Live-probed 2026-08-25: dialog wording
identical on all three apps; on OJS and OMP confirming landed on the
"Submission cancelled" screen and the draft left the author's list, and
re-typing the deleted draft's wizard address answered a bare "404 Not
Found" page without app chrome. OPS3, two independent runs the same day:
the OPS author's confirm fired the delete, the server refused it (403,
payload "You do not have permission to delete this submission."), nothing
showed on screen and the draft survived; the OPS manager's cancel on
another draft succeeded through the same flow. Mechanism: OPS drafts sit
on the Production stage, so the author never holds the *submission-stage*
author assignment `canCurrentUserDelete()` demands — the footer's
`$canCancelSubmission` check does not mirror it.
OPS3 issue report: [pkp-e2e#331](https://github.com/jardakotesovec/pkp-e2e/issues/331) ([docs/issues/U21-OPS3-author-cancel-draft-does-nothing.md](../issues/U21-OPS3-author-cancel-draft-does-nothing.md)).

<a id="fn-p"></a>
**p** — Section closed mid-draft. `PKPSubmissionHandler::showWizard()`
checks the draft's section: `getIsInactive()`, or `getEditorRestricted()`
and the user not in `getEditorRestrictedRoles()` → the message page
`submission.wizard.sectionClosed[.message]` replaces the wizard. The same
pair of conditions re-checked at submit (note m). OMP publications carry no
section at intake, so the rule is OJS/OPS (and their handler/repository
copies are forks — cross-app probe). Live-probed 2026-08-25 (scratch
contexts): deactivating the draft's section, and separately restricting it
to editors, each replaced the author's wizard with a reader-frontend
"Section Closed" page, body verbatim "{journal} is not accepting
submissions to the {section} section. If you need help recovering your
submission, please contact Site Admin." (the site contact's display name)
— byte-identical text across both closure kinds, and identically worded on
OJS and OPS (the fork holds); the manager opened the same draft's wizard
unblocked in the editors-only case. OMP absence control the same day: no
section field anywhere in the monograph wizard — the start form has none
and "Change Submission Settings" held only the two Submission Type
choices. Suite runs 2026-09-07 (OJS and OPS): a manager reopening their
own draft in a section deactivated after the draft was started got the
"Section Closed" page (heading "Section Closed", the same body, the
manager signed in) and never the wizard; in the editors-only case their
wizard opened, Review raised no section complaint and "Submit" was
enabled. `showWizard()` sends everyone to the page on `getIsInactive()`
alone; only the editor-restricted branch is role-gated, so the submit-time
re-check is unreachable for a deactivated section.

<a id="fn-q"></a>
**q** — Submit-time side effects (listeners on the `SubmissionSubmitted`
event; all auto-discovered in the three apps unless noted).
`SendSubmissionAcknowledgement` (per-app subclass of the shared listener):
gated on the `submissionAcknowledgement` context setting; sends
`SubmissionAcknowledgement` (MAIL-049, key `SUBMISSION_ACK`) to users with
author stage assignments, bcc per `copySubmissionAckPrimaryContact` /
`copySubmissionAckAddress`; when the setting is `allAuthors`, sends
`SubmissionAcknowledgementOtherAuthors` (MAIL-051 — dispatched directly,
sharing key `SUBMISSION_ACK_NOT_USER` with the registered-but-not-dispatched
`SubmissionAcknowledgementNotAuthor`, MAIL-050) to contributors with emails
who are not submitters. Setting sweep live-probed 2026-08-25 (OJS scratch
journal; Settings → Workflow → Emails, panel "New Submission"): the
"Submission Confirmation" radios read "Send an email to all authors."
(checked by default on a fresh journal), "Send an email to the submitting
author only.", "Do not send an email."; on the default, the submitter's
acknowledgement (subject "Thank you for your submission to {journal}")
arrived, a second contributor received the distinct co-author message
(subject "Submission confirmation", "You have been named as a co-author on
a submission to…"), and a "Notify Anyone" address arrived only as Bcc on
the submitter's message (suite runs 2026-09-07, OMP and OPS: with "Notify
Primary Contact" on and a "Notify Anyone" address set, the submitter's
message carried exactly the contact and that address as Bcc and nothing
as Cc, and the co-author's message carried neither; OJS by the shared
listener, whose OJS run read the two addresses in Cc-or-Bcc without
telling them apart); with "Do not send an email." nothing arrived —
the needs-editor mail bounding the wait — while the completion screen
still read "…you've been emailed a confirmation for your records." (A7).
An OMP end-to-end control the same day mirrored the OJS fan-out exactly
(acknowledgement + needs-editor, nothing else). OPS all-authors control
(suite runs 2026-08-26): the co-author message arrived under the seeded
OPS template's subject "Submission Acknowledgement" — where OJS's reads
"Submission confirmation" — with the same named-as-co-author body
(app-worded subject, not a divergence entry). OPS subclass swaps in
`SubmissionAcknowledgementCanPost` (MAIL-074, key
`SUBMISSION_ACK_CAN_POST`) when every submitter passes
`canCurrentUserPublish()` (default: authors cannot — only the
`Publication::canAuthorPublish` hook grants it). OPS5, live-probed
2026-08-25 (scratch server): a manager submitting their own preprint
received no acknowledgement of any kind — Mailpit held only the two
needs-editor notifications — while a plain author's acknowledgement
("Thank you for your submission to {server}") arrived under the same
conditions minutes earlier (the synchronous-send control); the can-post
swap path evidently sends nothing on this build. `AssignEditors`:
`SubEditorsDAO::assignEditors()` assigns section/series-configured editors,
creates `NOTIFICATION_TYPE_SUBMISSION_SUBMITTED` (NOTIF-012) for each and
the editor-assigned email (owned by *Stage participants*); with no
assignment it creates `NOTIFICATION_TYPE_EDITOR_ASSIGNMENT_REQUIRED` task
notifications for Managers and sends `SubmissionNeedsEditor` (MAIL-052, key
`SUBMISSION_NEEDS_EDITOR`, unsubscribable per user; seeded in all three
apps). A8 live-probed 2026-08-25: on two scratch journals a section's
configured Section Editor ("Editorial Assignments — Select the editorial
users who should be assigned automatically to all new submissions to this
section.", checkbox persisted on the section form) was never assigned — no
assignment email, nothing on their dashboard, needs-editor fired instead —
while on the seeded first journal the same flow assigned and emailed all
three configured editors with no needs-editor mail. Mechanism:
`assignEditors()` builds `$userGroupIds` from the user-group collection's
array indexes (`$userGroups->keys()`), not its group ids, then filters
assignments against them — any context whose group ids exceed its group
count loses every assignment; the first context's low ids coincide with
the indexes, masking the fault. Even in the working case no distinct
"new submission submitted" notification surfaced anywhere probed (Tasks
panel, dashboard, workflow view) — the assigned editor observably gets the
assignment email, the submission on their editorial dashboard, and their
Participants entry. Needs-editor path live-probed the same day on all
three apps: every Manager (including the auto-enrolled admin) received
the email — subject "A new submission needs an editor to be assigned:
\"{title}\"", body ending "…assigning an editor under the Participants
section.", identical journal-worded template on OPS too (OPS6) — plus a
Tasks-panel row, app-worded: "A new article|monograph|preprint has been
submitted to which an editor|moderator needs to be assigned."
Comments-discussion email live-probed
2026-08-26 (OJS scratch journal, acknowledgement setting "Do not send an
email.", no editor assigned): after submitting with a comment in the box,
the mail catcher held exactly one author-bound message — subject "Comments
for the Editor", From and To both the author's own address, body the
comment text — and no acknowledgement (the needs-editor mail to the
manager bounding the wait); the discussion's only participant being the
submitting author, the author was emailed their own comment.
`LogSubmissionSubmitted`: event-log entry
`submission.event.submissionSubmitted`. `UpdateAuthorStageAssignments` /
`RestrictAuthorAssignment`: author metadata-edit rights drop to the group's
configured default once submitted. OPS `AssignDOIsOnSubmission`:
`Repo::submission()->createDois()`.
Editors already on the submission, the needs-an-editor condition and
the editorial-role submitter, live-probed 2026-09-28, two runs per app
(scratch contexts with two Journal Managers and throwaway users). After
`assignEditors()` has assigned the section's editors, it emails
`EditorAssigned` to every manager or sub-editor assignment on the
submission whose group has access to the Submission stage; the
`AssignEditors` listener sends the needs-an-editor mail whenever
`assignEditors()` itself assigned nobody, whoever else is already on
the submission. A draft carrying a Section/Series Editor put on it
through the scenario tooling's `participants[]`, submitted by its
Author: on OJS and OMP the editor got "You have been assigned as an
editor on a submission to {journal}" and the Participants list kept the
editor and the Author; on OPS the Moderator, listed before and after
the submit, got nothing. OPS groups carry only the Production stages
(`registry/userGroups.xml` stages 5,6), so the Submission-stage filter
matches no moderator there (OPS10). The same filter would also skip
moderators the section assigns automatically; that case was not driven. The control draft with no editor sent no such email. Both
Journal Managers and `admin` (a Journal Manager of every scratch
context) got "A new submission needs an editor to be assigned:
\"{title}\"" in both cases, on all three apps (A17). A throwaway
Editor + Author submitting as "Journal editor" (OJS) or "Press editor"
(OMP) got that assignment email and the needs-an-editor email, and no
acknowledgement, while the completion screen read "…you've been emailed a
confirmation for your records." (A7); the same user type submitting as
"Author" got "Thank you for your submission to {journal}". On OPS the
"Preprint Server manager" submitter got only the needs-an-editor email
(the can-post case, OPS5).
A7 issue reports: [pkp-e2e#328](https://github.com/jardakotesovec/pkp-e2e/issues/328) ([docs/issues/U21-A7-completion-screen-claims-unsent-confirmation.md](../issues/U21-A7-completion-screen-claims-unsent-confirmation.md)) (the screen's claim) and [pkp-e2e#327](https://github.com/jardakotesovec/pkp-e2e/issues/327) ([docs/issues/U21-A7-OPS5-editorial-submitter-no-acknowledgement.md](../issues/U21-A7-OPS5-editorial-submitter-no-acknowledgement.md)) (the editorial-role submitter, with OPS5).
OPS5 issue report: [pkp-e2e#327](https://github.com/jardakotesovec/pkp-e2e/issues/327) ([docs/issues/U21-A7-OPS5-editorial-submitter-no-acknowledgement.md](../issues/U21-A7-OPS5-editorial-submitter-no-acknowledgement.md)).
A8 issue report: [pkp-e2e#329](https://github.com/jardakotesovec/pkp-e2e/issues/329) ([docs/issues/U21-A8-section-editors-not-assigned-second-journal.md](../issues/U21-A8-section-editors-not-assigned-second-journal.md)).

<a id="fn-r"></a>
**r** — Schema. The submission record itself is defined in the shared
submission schema `lib/pkp/schemas/submission.json` (SET-025, 32 props —
notably `submissionProgress`, note f), overlaid per app:
`ojs…/schemas/submission.json` (SET-034: e.g. `sectionId` routing prop,
`scheduledIn`), `omp…` (SET-039: `workType`, audience props, …), `ops…`
(SET-045: `sectionId`, `stageId` tweaks). The wizard and its endpoints read
and write through this schema; the endpoint family itself (create,
save-for-later, submit, delete) belongs to the submissions interface homed
in *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*
(rider both ways).

<a id="fn-a9"></a>
**fn-a9** — A9. Live-probed 2026-08-26 (OJS scratch journal): a user whose
only role was Section editor pressed "Begin Submission" (no "Submit As"
fieldset offered); the wizard opened, the Contributors step showed the
submitter auto-listed as "Author — Primary Contact", and the manager's
Users grid afterwards listed the account with both roles, "Section editor
Author". Control the same day: a Journal-manager-only account began a
submission with no enrolment (Contributors "No items found.", Users grid
unchanged — the row's manager half holds). Mechanism (shared pkp-lib, so
all three apps; probed on OJS): `PKPSubmissionController::add()` builds
its submit-as roster from the user's context groups
`withRoleIds([ROLE_ID_MANAGER, ROLE_ID_AUTHOR])` only — sub-editor groups
are never eligible, and the submission-stage filter is commented out
pending pkp/pkp-lib#10929 — so a pure Section Editor hits the empty-roster
fallback, which enrols into the first author-role group the database
returns without re-checking `permitSelfRegistration` (note c; which
group that is after a saved Author role: A23, driven 2026-11-23 for a
Section Editor: "Translator" on OJS in two runs; on OMP with "Author"
and "Chapter Author" saved, "Volume editor" in one run and "Author" in
the other, note fn-a23). A pure Site Administrator's admin group
is site-level while the roster is context-scoped, so the same fallback
should fire — not driven: the only site administrator on a test install is
the seeded `admin` account every suite depends on, and the probe would
permanently add an Author role to it.

<a id="fn-a12"></a>
**fn-a12** — Emails screen after "Do not send an email.". The off end of
`submissionAcknowledgement` is stored as no row, and the "Submission
Confirmation" radio group renders no option checked for a missing value;
the next save posts the group unselected, so the state survives. Seen
2026-09-07 while building the scenario tooling (OJS, by hand): Settings →
Workflow → Emails reopened after saving "Do not send an email." listed
"Send an email to all authors.", "Send an email to the submitting author
only." and "Do not send an email." all unchecked, and the acknowledgement
stayed off. The form is the shared lib/pkp Emails settings form, so OMP
and OPS are expected to match; not reopened there.
Issue report: [pkp-e2e#318](https://github.com/jardakotesovec/pkp-e2e/issues/318) ([docs/issues/U21-A12-emails-confirmation-off-shows-unselected.md](../issues/U21-A12-emails-confirmation-off-shows-unselected.md)).

<a id="fn-a13"></a>
**fn-a13** — Language change and the copied contributor. The wizard's
"Change Submission Settings" form PUTs `submissions/{id}`
(`PKPSubmissionController::edit()`), which saves the new `locale` and
nothing else; only the workflow's `changeLocale` route calls
`copyMultilingualData()`. `Repo::affiliation()->migrateUserAffiliation()`
fills the submission locale from the profile's default-locale text at
draft creation only (pkp/pkp-lib#13317, issue #13274; before it a profile
text with an exact registry match became a `ror` link with no name, which
`validateSubmit()` skips). Driven 2026-09-12 on OJS at the ojs PR head
`75df364d49` / pkp-lib `3f82add062`, before the merge (kept as
`checks/sync/pkp-lib-13317/wizard-locale-change.js`): scratch journal en +
fr_CA, two authors with the English profile text "Registry University …"
and a cached registry record planted under exactly that text; drafts
started in en carried the text as `name.en` with `ror` null; "Change" →
French (Canada) → Save answered 200 and left `submissions.locale` =
`fr_CA` with the affiliation and the given name still `{en}`; the Edit
panel's Affiliations table read "The primary language French (Canada) is
required / 1 of 2 languages completed / Type the institution name in
French (Canada)"; Review showed the problems banner with "The given name
is missing in French (Canada) for one or more of the contributors." for
the author whose given name was en only and "The affiliation name is
missing in French (Canada) for one or more affiliations for one or more of
the contributors." for the one with both. The same run without a registry
record at the OJS tip `cea48a066b` (before the PR) showed the same two
messages, so the limitation predates the PR for typed text; the same
planting at pkp-lib `b48c22ca06` stored the `ror` and no name, the
population the PR moves. Not driven on OMP or OPS (their checkouts lack
the change; the wizard code is shared). Ruled expected by
@jarda.kotesovec in the session's thread, 2026-09-12. The two messages of
that drive came from two authors, the one with the affiliation message
already holding both given names. `validateSubmit()` checks the authors
in order and `break`s out of the whole authors loop after the
`missingContributorLanguage` error, so the author missing a given name,
and every author after them, has no affiliation checked (nor a later
author's name); the affiliation loop's own `break` leaves only that
author's affiliations. Test run 2026-11-12 on all three apps (scenario 5;
a single contributor, the Author, whose profile affiliation was typed in
English and stored as an English name with no `ror`): after "Change" to
French (Canada), Review's Contributors panel read "The given name is
missing in French (Canada) for one or more of the contributors." and
nothing about the affiliation. The contributor's Edit window read "The
primary language French (Canada) is required" under Affiliations on OJS
and OPS (OJS also "1 of 2 languages completed"); on OMP it was read
before the change only, listing the copied affiliation. In the same runs
the given name "Adèle" typed in French (Canada) in that window, a country
picked first, and "Save" pressed: `POST …/contributors/{id}` answered 400
on all three apps, the window stayed open with "Please provide affiliation
name in the submission primary locale." under Affiliations (OJS and OMP
also "Type the institution name in French (Canada) * Required" on the
copied row, the foot "Please correct one error." with "Go to Affiliations:
[object Object]", U41 A7), and Review's Contributors panel afterwards read
"The given name is missing in French (Canada) for one or more of the
contributors." alone, "Submit" disabled. The refusal is the contributor
form's own affiliation check in lib/pkp (*Contributors & affiliations*,
the Affiliations field), so "The affiliation name is missing…" on Review
needs a contributor whose given name in the new language was saved
before the change, as in the 2026-09-12 drive. The suites assert the
400, the open window with that message, and Review's given-name sentence
alone with "Submit" disabled.

<a id="fn-a14"></a>
**fn-a14** — A14. The start form offers the user's groups with
submission-stage access (note fn-d), which include a sub-editor group,
while `PKPSubmissionController::add()` accepts only the user's manager
and author groups (the roster behind A9, note fn-a9) and answers any
other with 400 `{"userGroupId":["You are not allowed to submit in this
user role."]}` (`api.submissions.400.invalidSubmitAs`), shown as the
field's error. Live-probed 2026-09-28, two runs each on OJS and OMP
(scratch context, a throwaway Section editor + Author, "Series editor"
on the press): "Section editor"/"Series editor" picked, "Begin
Submission" left the start form in place with the error under "Submit
As", and no draft was created; "Author" picked, the same user submitted
normally. OPS control: a Moderator + Author got no "Submit As" and
submitted as Author.
Issue report: [pkp-e2e#319](https://github.com/jardakotesovec/pkp-e2e/issues/319) ([docs/issues/U21-A14-section-editor-submit-as-refused.md](../issues/U21-A14-section-editor-submit-as-refused.md)).

<a id="fn-a15"></a>
**fn-a15** — A15. Live-probed 2026-09-28, two runs per app on all three:
a draft's Title changed on "Details", on the first visit and on a return
from "Review", then My Submissions opened by address about 3.5 s later.
No dialog opened and no request was sent on leaving. Reopened, the
wizard's header and "Details" held the old title, the same after a
reload, and no "Unsaved Changes" dialog appeared either time. Control
the same runs: the rail back to "Upload Files" before leaving saved the
change (note i). Live-probed 2026-09-30, two runs per app on all three:
the Title typed 2–7 s after the page load and My Submissions opened by
address 1.5 s later; no request and no dialog on leaving, the seeded
title on reopening and after a reload, no "Unsaved Changes" dialog.
Typed 70 s after the load instead: note fn-a18.

<a id="fn-a16"></a>
**fn-a16** — A16. The save is the step's `PUT
…/submissions/{id}/publications/{publicationId}`; the server applies the
section's word limit to `plainLanguageSummary` as it does to the
abstract (*Publication metadata*) and answers 400
`{"plainLanguageSummary":{"en":["The plain language summary is too
long. It should be 10 words or less. It is currently 20 words long."]}}`,
which the wizard shows only as its generic error. Live-probed
2026-09-28, three runs on OJS and two on OPS (scratch context, plain
language summary enabled, a section with a 10-word limit, a draft in
it): a 20-word summary typed on "Details" ("Word Count: 20/10") drew the
400 from the timer save (58.7–59.7 s) or at once on "Continue" (the step
still advanced); then the "Error" dialog, the footer "Reconnecting" and
then "Saving" for good; one request in 20 s, no retry. The switch to
"Saving" comes with the page error about 4 s after the 400, whether or
not "OK" is pressed (live-probed 2026-10-01, note fn-a19). "Review"
listed "Plain Language Summary / None provided" under "Checking your
submission", "Submit" disabled. On reload the summary was empty; an
"Unsaved Changes" dialog came first after a timer save (OJS 3 of 3, OPS
2 of 2) and after "Continue" on OPS (2 of 2) but not on OJS (0 of 3);
the drive answered it "No, discard unsaved changes" before reading
"Details", and never pressed "Yes".
Crash: the page error "Cannot read properties of undefined (reading
'url')" about 4 s after the 400, in every over-limit drive (OJS 6 of 6,
OPS 4 of 4). Control: a 10-word summary saved (200, "Last saved…"),
showed on "Review" and survived a reload.
Issue report: [pkp-e2e#320](https://github.com/jardakotesovec/pkp-e2e/issues/320) ([docs/issues/U21-A16-plain-summary-over-word-limit-refused.md](../issues/U21-A16-plain-summary-over-word-limit-refused.md)).

<a id="fn-a17"></a>
**fn-a17** — A17. `AssignEditors` sends the needs-an-editor mail and task
whenever `assignEditors()` assigned nobody itself; existing assignments
are not consulted. It sends them to every user of the context's
manager-level groups (`filterByRoleIds([ROLE_ID_MANAGER])`): the
"Journal editor" and "Production editor" accounts get the task and the
email as the "Journal manager" does, live-probed in *Notifications center
& email preferences* (U05 note e). Live-probed 2026-09-28, two runs per app on all
three: note q (a Section/Series Editor or Moderator on the draft, and
the "Journal editor", "Press editor" or "Preprint Server manager"
submitter, who received the email too).

<a id="fn-a18"></a>
**fn-a18** — A18. The job timer (note i) runs every 500 ms and, once
more than 60 s have passed since `lastSavedTimestamp`, queues every form
in `staleForms` with its values at that tick; a form changed after the
minute is stale from its first input, so the next tick sends what the box
holds then. Live-probed 2026-09-30, two runs per app on all three (a
seeded draft per case, the Author): the Title typed at 250 ms a key from
75 s after the load was saved 0.5–0.8 s after the first key carrying
"A", "Au" or "" (OPS, one run: the emptied box), and whole 60.5 s later;
after 75 s on "Upload Files", then "Details", the save 0.5–1.0 s after
the first key carried "Auto", "Autosav", "Autosave check ra" or a title
cut near its end (OJS one run whole), and a reload showed that title;
typed 70 s after the load (0.2–0.4 s of typing) and My Submissions opened,
nothing was sent on leaving and no dialog opened, and on reopening and
reload "Details" read "Autosave check leavelate" and a longer cut (OMP),
"Au" and "Autosave check lea" (OPS), the full title on OJS in both runs.
OMP typed as fast in one run and was cut, so whole or cut follows where
the typing falls against the 500 ms tick, not the app. No response of
400 or more, no page error, no browser dialog.
Issue report: [pkp-e2e#321](https://github.com/jardakotesovec/pkp-e2e/issues/321) ([docs/issues/U21-A18-wizard-saves-late-typing-cut.md](../issues/U21-A18-wizard-saves-late-typing-cut.md)).

<a id="fn-a19"></a>
**fn-a19** — Rules 9b and 9c, A19. ui-library `SubmissionWizardPage.vue`
`autosaveErrored()` drops the refused save from the browser store for
any status but 0, 500 and 403 and opens the dialog; the autosave
mixin's `onError` has already set `isDisconnected`, so `_runReconnect()`
calls `_sendAutosave(undefined)` about 4 s later, which sets
`isAutosaving` and throws on `payload.url`; neither flag is cleared, and
"Save for Later", `canSubmit` and the Review check all wait on them.
Live-probed 2026-10-01, two
runs per app on all three (the Author of a seeded draft on scratch
contexts; kept script `shared/playwright/checks/U21/I01/i01.js`), 36
refused saves: a step's `PUT …/publications/{id}` answered 400 by a
Playwright route on a Title change (fault injection, three apps), the
server's 400 `plainLanguageSummary: This field is required.` (A20 before pkp/pkp-lib#13585,
three apps) and OPS's 400 "This is not a valid URL." for a bare DOI.
Every one: the step advanced; the "Error" dialog; the footer
"Reconnecting", then "Saving" 4.1–5.3 s after the 400, at the page error
"Cannot read properties of undefined (reading 'url')", with the dialog
still open; no request in the next 25 s; both "Save for Later" and
"Submit" disabled, "Back" and "Cancel" enabled; "Checking your
submission" on "Review". A new Title typed on "Details" afterwards (and
on OPS the full DOI address typed into the same box) with "Continue"
sent nothing. After a reload "Unsaved Changes" ("We found unsaved
changes from 18 seconds ago. …") offered that later change; "Yes" sent
it (200), "Submit" enabled, and on OPS "Review" read "This preprint has
been published."; the refused change was never offered. With nothing
changed after the refusal (OJS, OMP), the reload opened no dialog and
the Title read as before. Controls the same runs (Rule 9a): a 500 from
the route and an aborted request on the same save gave "Reconnecting",
a retry 4.1–4.7 s later answering 200, "Last saved 4 seconds ago", the
buttons enabled, and the Title kept after a reload.
Issue report: [pkp-e2e#322](https://github.com/jardakotesovec/pkp-e2e/issues/322) ([docs/issues/U21-A19-wizard-refused-save-hangs-saving.md](../issues/U21-A19-wizard-refused-save-hangs-saving.md)).

<a id="fn-a21"></a>
**fn-a21** — A21. `PKPSubmissionHandler::getSubmitUserGroups()` (and
OPS's `SubmissionHandler` override, note fn-ops1) reads the user's
groups with no `ORDER BY`, and the start form's radio lists them as
read and checks the first (note fn-d), so the order is the database's.
Live-probed 2026-10-01 on OJS, OMP and OPS `main`, PostgreSQL, PKP's
default dataset (pkp/datasets 27f1204): the Site Administrator gave
`dbarnes` the Author role; three visits per app listed the editorial
role first and checked, every visit ("Journal editor", "Press editor",
"Preprint Server manager"). The A14 issue walk the same day on that
dataset listed "Section editor" ("Series editor" on OMP) first and
checked for `dbuskins` given Author. A scratch press re-driving note
fn-omp3 (a Series editor + Author and a Press editor + Author, four
visits each) kept one order on every visit. Scratch contexts on
2026-09-28 listed "Author" first on OJS (six visits) and OPS (four):
note fn-omp3.
Issue report: [pkp-e2e#986](https://github.com/jardakotesovec/pkp-e2e/issues/986) ([docs/issues/U21-A21-submit-as-role-order-not-fixed.md](../issues/U21-A21-submit-as-role-order-not-fixed.md)).

<a id="fn-a22"></a>
**fn-a22** — A22. First seen 2026-10-01 while walking A10, whose issue
report starts the submission in a wider window for this reason.
Live-probed 2026-10-05, two runs per app on OJS, OMP and OPS `main` and
two on `stable-3_5_0` (scratch contexts with throwaway users; kept
script `shared/playwright/checks/U21/I05/i05.js`, viewport set before
the page load). At 375px on `main`, for an Author, a Journal/Press/
Preprint Server manager and a Reader: the side menu (`.app__body >
nav`) 336px, `#app-main` 39px, the Title editor
(`#startSubmission-title-control_ifr`) 0px wide; a click on it timed
out and nothing was typed; document scrollWidth 540. With both boxes
ticked, "Begin Submission" sent no request and the form showed "Please
correct one error.", the error list's button "Go to Title: This field
is required." (its click timed out too), "Jump to next error", and
"Begin Submission" disabled; the address stayed on the `submission`
page. Author at 600 / 768 / 1024 / 1280px: Title box 180 / 348 / 508 /
476px, typing landed every time; the side menu stayed 336px at every
width, with no toggle in the header. A user with no role in the
context: no side menu, `#app-main` 375px, box 291px, typing landed on
OJS and OMP; on OPS the bare visit added an Author role row dated at
the visit (OPS2, read in the database afterwards) and the side menu
and 0px box showed on the first load. `stable-3_5_0`, the same roles:
side menu 336px and `#app-main` 39px, but the box 153px wide, typing
landed, and "Begin Submission" at 375px opened the wizard (POST
`/api/v1/submissions` 200). No crashes, dialogs or notices in any run.
Issue report: [pkp-e2e#992](https://github.com/jardakotesovec/pkp-e2e/issues/992) ([docs/issues/U21-A22-phone-start-screen-title-box-no-width.md](../issues/U21-A22-phone-start-screen-title-box-no-width.md)).

<a id="fn-a23"></a>
**fn-a23** — Rule 3a, A23. A user with no submission-stage group gets
no "Submit As" (note fn-d), so "Begin Submission" sends no `userGroupId`
and `PKPSubmissionController::add()` takes its fallback (note c), an
unordered `first()` over the context's `ROLE_ID_AUTHOR` groups.
`UserGroupForm::execute()` writes a role's options as columns of its
`user_groups` row, and PostgreSQL writes an updated row at the end of
the table (as for A21). Live-probed 2026-10-19, two runs each on OJS and
OMP `main` (ojs 6b4323ced7, omp 5777025be, lib/pkp 042726ebf6),
PostgreSQL, PKP's default dataset (pkp/datasets eaf024c5) reset before
each run; kept script `shared/playwright/checks/U21/H19/h19.js`. Each
user a dataset user with no submitting role (Reviewer, Internal or
External Reviewer, Proofreader); the role read in the user's "Roles"
cell on Settings › Users & Roles › "Users" as `rvaca` on a fresh load,
and in the database. Fresh dataset: `jjanssen` pressing "Begin
Submission" (no "Submit As" shown) became "Author" on both apps, and so
did `phudson` sending the same request from the session with no group.
After `rvaca` pressed "Edit" › "OK" on "Author" with nothing changed:
`amccrae` became "Author", and the role stayed at `ctid` (0,14) on OJS,
(0,13) on OMP, and in its place on the "Roles" list. After "Consider
role in masthead list" was ticked, "OK", then unticked, "OK" (three
"Your changes have been saved." notices, the option read back unticked,
"Author" at the bottom of the "Roles" list after a reload): `agallego`
became "Translator" on OJS (and `cturner`, by the session's request)
and "Chapter Author" on OMP (and `alzacharia`); OJS "Author" moved from
(0,14) to (0,21), while "Translator" (0,15) is stored with
self-registration off. On OMP, the same change and change-back on
"Chapter Author" then gave `gfavio` "Translator"; OMP "Author" (0,13) →
(0,22), "Chapter Author" (0,14) → (0,24), "Translator" (0,15), and
"Volume editor" (0,20), already stored last in the dataset, never
picked. OJS saves under "Translator" answered 200 and the title was
stored; OJS's run records hold no crash, dialog or response of 400 or
more. OPS not driven: its `getSubmitUserGroups()` override and the
fallback pick from a server's one author-role group (code read).
`stable-3_5_0` not driven: the two `first()` calls are the same there
(code read, `PKPSubmissionController::add()`,
`PKPSubmissionHandler::getSubmitUserGroups()`). MySQL and MariaDB not
walked. A21's issue report names this fallback under its Reach and
leaves it out of its fix
([docs/issues/U21-A21-submit-as-role-order-not-fixed.md](../issues/U21-A21-submit-as-role-order-not-fixed.md)).
Live-probed 2026-11-23 (Rule 3a's third bullet), two runs each on OJS
and OMP `main`, each on a new scratch context, kept script
`shared/playwright/checks/U21/I21/i21.js`: a Section (Series) editor
with no other role pressed "Begin Submission" (answered 200) after
"Allow user self-registration" had been saved off on "Author" (on OMP
on "Author" and "Chapter Author"). The account then held "Section
editor, Translator" on OJS in both runs, and on OMP "Series editor,
Volume editor" in one run and "Author, Series editor" in the other.

<a id="fn-a24"></a>
**fn-a24** — `SubmissionWizardPage.vue` `created()` opens the step
matching `submission.submissionProgress` only when `window.location.hash`
is empty; with any hash it opens `steps[0]`. The `currentStepIndex`
watcher then rewrites the hash to `#files` (`addHistory()`) and fills
`startedSteps` up to that step alone, so `saveForLater()` sends
`step=files`. OMP's and OPS's `SubmissionWizardPageOMP.vue` /
`SubmissionWizardPageOPS.vue` extend it. Live-probed 2026-11-13 on OJS,
OMP and OPS, two runs each, scratch contexts, as the submitting Author:
a draft saved for later on "Contributors" (`step=contributors`), opened
at its bare address (landing on "…#contributors"), then reloaded: "Upload
Files", the only reached entry in the rail. The same draft opened at its
address plus `#details`, reloaded, then opened plus `#review`: "Upload
Files" each time, the hash rewritten to `#files`. The header "Save for
Later" pressed there sent `step=files` (answered 200), and My
Submissions' "Complete submission" and the bare address then reopened
on "Upload Files", the later rail entries plain text. Before that,
"Complete submission", the Saved for Later screen's link and the mail's
link each opened the bare address and reopened on "Contributors". No
response of 500 or more and no page error in any run.
Issue report: [pkp-e2e#1101](https://github.com/jardakotesovec/pkp-e2e/issues/1101) ([docs/issues/U21-A24-wizard-reload-opens-first-step.md](../issues/U21-A24-wizard-reload-opens-first-step.md)).

<a id="fn-a25"></a>
**fn-a25** — A25. Mechanism: note c (the page's Submission-stage roster
against `PKPSubmissionController::add()`'s manager-or-author roster).
OPS's `getSubmitUserGroups()` override lists the manager's group, so a
Preprint Server Manager always gets the form. Live-probed 2026-11-23,
two runs per app on OJS, OMP and OPS `main`, scratch contexts with
throwaway users, kept script `shared/playwright/checks/U21/I21/i21.js`.
A Journal (Press) manager with no other role got the start form, with
no "Submit As", while the author-role groups were as installed; with
"Allow user self-registration" unticked on "Author" (on a press on
"Author" and "Chapter Author") the page read "Not Allowed", "You are not
allowed to submit to this journal because authors must be registered by
the editorial staff. If you believe this is an error, please contact I21
Contact." (the context's contact; "press" on OMP), on a second visit
too. On a press with "Author" alone closed the manager still got the
form; ticked again, the form came back. A start form loaded while the
groups were open, pressed after they were closed in a second tab: the
screen's `POST submissions` (keys `submissionRequirements`,
`privacyConsent`, `sectionId` on OJS, `workType` on OMP) answered 200,
the wizard opened on "Upload Files", the draft's stage assignment was
"Journal manager" ("Press manager") and the account's roles stayed
unchanged. With the groups closed the manager's dashboard sidebar
offered "Start A New Submission", which landed on the same page, its
links "Contact" and the contact's mail address. The Preprint Server
manager got the form at both ends. No response of 500 or more and no
page error in any run.
Issue report: [pkp-e2e#1109](https://github.com/jardakotesovec/pkp-e2e/issues/1109) ([docs/issues/U21-A25-manager-turned-away-from-make-submission.md](../issues/U21-A25-manager-turned-away-from-make-submission.md)).

<a id="fn-a26"></a>
**fn-a26** — A26. Mechanism: note e (`Repo::submission()->add()`'s
check for `submissionProgress` never holds for an API-built draft) and
note m (`submit()` stamps the date again). The editorial "Needs editor"
view's collector filter (`Collector::filterByisUnassigned`) leaves out
rows with no `dateSubmitted`. The wizard's `autosaveSucceeded()` tells
a submission answer from a publication answer by `dateSubmitted` being
set, so a fix that leaves drafts undated must change that test too.
Live-probed 2026-11-23, two runs per app on OJS, OMP and OPS `main`,
scratch contexts, kept script `shared/playwright/checks/U21/I21/i21.js`,
as the submitting Author and a Journal Manager: the answer to the
screen's `POST submissions` read `dateSubmitted` equal to the creation
second with `submissionProgress` "start"; the same date was in the
wizard page's embedded state (also when reopened), in the Author's and
the manager's workflow `GET …/submissions/{id}`, in the editorial
dashboard's `_submissions` list reads, and in the database row. After
"Submit" every one of them read the submit second (OJS r1 04:20:18 →
04:20:48; OMP r1 04:23:06 → 04:23:36; OPS r1 04:31:37 → 04:32:07).
Statistics › "Reports": the "Articles Report" (OJS) and "Monograph
Report" (OMP) listed the draft with "Status" "Submission" and "Date
submitted" the creation time, to the second ("2026-11-23 04:20:18" on
OJS r1), and after the submit the submit time ("2026-11-23 04:20:48").
"Needs editor" (OJS, OMP) read "Needs editor (1)" with the draft's
stage "Incomplete". My Submissions, the dashboards' "Days" column and
the workflow screen showed no submitted date.

<a id="fn-a27"></a>
**fn-a27** — Rule 9d, A27. ui-library `SubmissionWizardPage.vue`
`autosaveErrored()` keeps a save answered 0, 500 or 403 in localStorage
(note fn-a19) and calls `ajaxErrorCallback({})`, so the generic "Error"
dialog opens and the server's 403 text never shows; the autosave
mixin's `_runReconnect()` resends with the page's
`pkp.currentUser.csrfToken`, which signing in afresh in another page of
the browser has replaced, so every resend answers 403 again.
Live-probed 2026-11-27, two runs per app on OJS, OMP and OPS `main`,
scratch contexts with "let authors pick categories" on and two
categories, kept script `shared/playwright/checks/U21/I27F/i27f.js`, as
the submitting Author: on "For the Editors" ("For Readers" on OPS) a
comment typed, once with no category ticked and once with "Category A"
ticked; a second page of the same browser signed out and in again (the
page's token changed); "Continue". The step's save
(`PUT …/submissions/{id}` for the comment, `PUT …/publications/{id}`
for a category and OPS's relation status) answered 403 `{"error":"The
form could not be submitted. You may have been logged out. Please reload
the page and try again."}`, then four resends about 4, 12, 28 and 60 s
after the first, each 403, and none more before the reload about 91 s
after it. The step moved to "5 Review" with "Error An
unexpected error has occurred. Please reload the page and try again."
open; the footer read "Reconnecting" at 6, 15 and 36 s, "Save for
Later" and "Submit" disabled, "Back" and "Cancel" enabled; the dialog,
closed with "OK" at about 3 s, was open again at 36 s. A reload opened
"Unsaved Changes" ("We found unsaved changes from 1 minute ago…"),
"Yes" sent the save, 200, and a second reload showed the comment and
"Category A" kept (but one OMP run: A28). No server error and no page
error in any run.
Issue report: [pkp-e2e#1127](https://github.com/jardakotesovec/pkp-e2e/issues/1127) ([docs/issues/U21-A27-wizard-signed-in-again-resends-refused-save.md](../issues/U21-A27-wizard-signed-in-again-resends-refused-save.md)).

<a id="fn-a28"></a>
**fn-a28** — A28. The autosave mixin's `_getNextAutosave()` removes the
payload from localStorage before a resend and `autosaveErrored()` puts
it back only in the request's error callback, which a page unload
cancels. Live-probed 2026-11-27 (the runs of note fn-a27): on OMP, run
r1 without a category, the reload went out about 32 s after the fourth
resend, when the next was due; it opened no "Unsaved Changes" and no
save was sent, and the second reload showed "Comments for the Editor"
empty. OMP's r2 and an OMP-only r3, and every OJS and OPS run, restored
the change. What would settle it: a reload timed while one resend is
held pending (a Playwright route holding that one PUT), then the
Unsaved Changes read.

<a id="fn-a29"></a>
**fn-a29** — Rule 1, A29. ui-library `src/composables/useSideMenu.js`
`mapItems()` gives a linked side-menu item a command that calls
`compareUrlPaths(window.location.href, item.link)` (host and path only);
when they match it copies the link's query into the page's query
params and never sets `window.location`. The wizard's address
`…/{context}/en/submission?id={id}#{step}` and the entry's link
`…/{context}/en/submission` share the path, so the press stays on the
page. The file is identical in OJS, OMP and OPS `main`. Test run
2026-11-27, the U21 suites' scenario 1, as the submitting Author right
after "Begin Submission": OJS, two runs: after the press the heading
"Make a Submission: Upload Files" was still up and no navigation came
within 30 s; the sidebar link's address was `…/publicknowledge/en/submission`.
OMP, three runs: the address read `…/en/submission?id=114#files` before
and 3 s after the press, no dialog and no browser dialog, the step rail
still shown; a wait of 30 s for the start form timed out. OPS not driven;
its suite, like the other two, reaches the start form through My
Submissions. The run logs record no server error and no page error.
Issue report: [pkp-e2e#1128](https://github.com/jardakotesovec/pkp-e2e/issues/1128) ([docs/issues/U21-A29-wizard-sidebar-start-does-nothing.md](../issues/U21-A29-wizard-sidebar-start-does-nothing.md)).

<a id="fn-omp1"></a>
**fn-omp1** — OMP divergence points: `StartSubmission` (OMP) adds
`workType`; `SubmissionHandler::getSubmittingTo()` returns the work-type
sentence; `ReconfigureSubmission` (OMP) offers `workType` + locale;
`getReconfigureSubmissionProps()` = `[locale, workType]`, publication props
empty; `ForTheEditors` (OMP) adds `seriesId` (options from
`getSubmitSeries()` — active, non-editor-restricted series — plus "None");
`getDetailsStep()` (OMP) appends the chapters grid section and review
panel. OMP has no `validateSubmit` override — no abstract requirement or
word limit at intake (press abstracts are governed by its own metadata
settings only; live-confirmed 2026-08-25, note m). Live-probed 2026-08-25: "Change Submission Settings"
offered only the Submission Type pair (plus "Submission Language" on a
bilingual scratch press), never a series; the "Series" radio ("None"
preselected, then the press's series) sat on the For the Editors step; and
the Details step's "Chapters" section ("Add Chapter" grid) showed for BOTH
work types — switching Edited Volume → Monograph changed only the header
line ("Submitting a Monograph. Change").

<a id="fn-omp2"></a>
**fn-omp2** — "Notify Anyone" on a press. `omp/schemas/context.json`
validates `copySubmissionAckAddress` as one `email_or_localhost` value;
OJS and OPS validate each comma-separated part. Seen 2026-09-07 while
building the scenario tooling, through the settings form's own validation:
"one@… , two@…" was refused on the press with "This is not a valid email
address." and accepted on OJS and OPS; the box's help text read "Separate
multiple email addresses with a comma. Example:
one@example.com,two@example.com" on all three apps.
Issue report: [pkp-e2e#330](https://github.com/jardakotesovec/pkp-e2e/issues/330) ([docs/issues/U21-OMP2-press-refuses-notify-anyone-list.md](../issues/U21-OMP2-press-refuses-notify-anyone-list.md)).

<a id="fn-omp3"></a>
**fn-omp3** — OMP3. `getSubmitUserGroups()` (note c) reads the user's
groups with no ordering, and the start form's radio lists them as read
and checks the first. Live-probed 2026-09-28, two runs (scratch press):
run 1 listed "Series editor" first and checked on the second visit of
the Series editor + Author user (the first visit had "Author" first), and
"Press editor" first and checked for the Press editor + Author user; run
2 listed "Author" first for both. OJS (six visits) and OPS (four) listed
"Author" first every time.
Not seen again 2026-10-01, when the order held across visits on every
app: note fn-a21.

<a id="fn-omp4"></a>
**fn-omp4** — Rule 9b, OMP4. `PublicationWritePolicy` adds
`StageRolePolicy` for author roles, and OMP's `registry/userGroups.xml`
gives "Chapter Author" `stages="4,5,6"`, without the Submission stage,
so every `PUT …/submissions/{id}/publications/{id}` from a submitter in
that group answers 401. `PKPSubmissionController::add()` picks the
submitter's group without regard to the Submission stage (its
`withStageIds([WORKFLOW_STAGE_ID_SUBMISSION])` is commented out, "To be
resolved in pkp/pkp-lib#10929"). The refusals then hang the wizard as
note fn-a19 describes. Live-probed 2026-10-19 on OMP `main` (tips as
note fn-a23), PKP's default dataset on PostgreSQL: the drafts A23 left
in "Chapter Author" (`agallego`, `alzacharia`; reopened in two further
runs by the kept script `shared/playwright/checks/U21/H19/chapter-author.js`)
and users given "Chapter Author" by the Site Administrator (`skumar`,
`cturner`, `svogt`, `mfritz`, two runs;
`shared/playwright/checks/U21/H19/chapter-author-holder.js`). On all six
drafts started from the page, the title's `PUT` answered 401 right
after the `POST` that created the submission answered 200, with no
notice; the wizard opened on "Upload Files" headed "{id} / {family
name}". "Details", a title typed, "Continue": 401, the step on
"Contributors", the "Error" dialog, the footer "Reconnecting" then
"Saving", and the page error "Cannot read properties of undefined
(reading 'url')" on `submission?id=<n>#contributors` after each refused
save. "Review": "Checking your submission", "Save for Later" and
"Submit" disabled, "Back" and "Cancel" enabled. After a reload: "Upload
Files", no "Unsaved Changes" dialog, and the stored title still empty.
No response of 500 or more. A user who ticks "Chapter Author" on their
own profile's "Roles" tab (offered there unticked) would hold the same
group; not walked. Controls: OJS and OMP saves under "Author" and
"Translator", which carry the Submission stage, answered 200 and the
titles were stored (note fn-a23).

<a id="fn-ops1"></a>
**fn-ops1** — OPS divergence points: `SubmissionHandler` (OPS)
`getFilesStep()` swaps in the galleys template section backed by the legacy
preprint-galley grid and tracks state in `SubmissionWizardPageOPS.vue`;
`getEditorsStep()` splices `LicenseUrlForm` + required `RelationForm`;
`getConfirmSubmitMessage()` / `complete()` /
`SendSubmissionAcknowledgement` (OPS) branch on
`Repo::publication()->canCurrentUserPublish()` (authors granted only via
the `Publication::canAuthorPublish` hook — screening plugins);
reviewer-suggestion settings are part of the review settings OPS does not
install, so the step's enabling flag stays off. The OPS start/reconfigure
section forms and the `validateSubmit` overlay are forked copies of OJS's;
fork-probed 2026-08-25 on a scratch server: the start form's "Section"
radio (description verbatim "Preprints must be submitted to one of the
server's sections."), the section-only "Change Submission Settings" panel,
and a section switch applying the new section's abstract requirement and
word cap ("Abstract * Required  Word Count: 0/100") all behaved as on OJS.
The For Readers step carried the "License" radio (six Creative Commons
options plus "Other license URL") and the "Relation status" field, marked
required ("Please indicate if this preprint has been published or
submitted for publication elsewhere."). Files step live-probed 2026-08-25
(author, seeded server): panel "Files" with an "Add File" control — not
"Add galley" — opening the "Add File" modal: "Galley Label *" ("Typically
used to identify the file format (e.g. PDF, HTML, etc.)."), Language, a
separate-website checkbox and "URL Path"; saving the label auto-opens the
legacy "Upload a File Ready for Publication" wizard, which demands a
"Preprint Component" (Preprint Text, Research Instrument, …, Other)
before the file — uploading without one raised "Errors occurred processing
this form / Missing or invalid component!", with the component chosen the
same upload passed. Review panel afterwards titled "Files", galley row
"PDF Preprint Text" (note l for the empty-state complaint).
The OPS `SubmissionHandler::getSubmitUserGroups()` override lists the
user's manager, site-admin and author groups (note c), the same set
`PKPSubmissionController::add()` accepts, so a Moderator is never
offered and a Preprint Server Manager + Author is. Live-probed
2026-09-28, two runs (note fn-d): the manager + Author got "Author"
(checked) and "Preprint Server manager" with the editorial-role hint, and
submitting as "Preprint Server manager" left them the only participant,
in that role, with no contributors.

<a id="fn-ops8"></a>
**fn-ops8** — OPS8. The wizard's galley list is kept by
`SubmissionWizardPageOPS.vue` (note g). Live-probed 2026-09-28, two runs
(author on a scratch server): three drafts per run whose galley was on
them when the page loaded, one resumed after "Save for Later", one built
with a galley by the scenario tooling, one uploaded and then reloaded.
On each, "Add File" › label "HTML" › "Save" kept the label window open
behind "Upload a File Ready for Publication" and raised the page error
"this.galleys.push is not a function"; the component and the file were
accepted, and when the file finished uploading "this.galleys.map is not
a function" followed; the "2. Review Details" step stayed blank and its
"Continue" could not be pressed. The "Files" list then held the new label with no
file. Controls: a draft's first galley, and a second added in the same
visit, completed with no page error. Walked again 2026-10-01 (OPS `main`
c8af945bb7, PKP's default dataset, the issue report's `walk.js`): after
cancelling the stuck windows "Files" showed "HTML" as plain text with no
file link; after a reload "HTML" linked to "preprint.html", so the
galley, its label and its file were all stored, and "Review" still read
"No files have been uploaded for this submission.". The "also after a
reload" seen on 2026-09-28 did not hold.
Issue report: [pkp-e2e#333](https://github.com/jardakotesovec/pkp-e2e/issues/333) ([docs/issues/U21-OPS8-OPS9-preprint-reloaded-draft-galley-list.md](../issues/U21-OPS8-OPS9-preprint-reloaded-draft-galley-list.md)).

<a id="fn-ops9"></a>
**fn-ops9** — OPS9. Review panel `review-galleys.tpl` (note l).
Live-probed 2026-09-28, two runs (scratch server): a galley uploaded in
the visit showed on "Review" as "PDF Preprint Text"; after a reload,
"Review" read "No files have been uploaded for this submission." with
"Submit" enabled while "Upload Files" still listed the galley. The same
text showed on the first "Review" of all 14 drafts built with a galley
by the scenario tooling, each of which passed the check. Re-read
2026-10-21 on PKP's default dataset, two runs each on OPS `main`
`f048e747b4` and `stable-3_5_0` `5eca7fd603` (note fn-ops11's drive):
after a reload, with "Upload Files" listing the two galleys "Poster"
and "PDF", "Review" read "No files have been uploaded for this
submission." on `main` and "Poster Preprint Text", "PDF Preprint Text"
on 3.5, so the report's "3.5: none" holds.
Issue report: [pkp-e2e#333](https://github.com/jardakotesovec/pkp-e2e/issues/333) ([docs/issues/U21-OPS8-OPS9-preprint-reloaded-draft-galley-list.md](../issues/U21-OPS8-OPS9-preprint-reloaded-draft-galley-list.md)).

<a id="fn-ops10"></a>
**fn-ops10** — OPS10. Mechanism and the 2026-09-28 drive: note q (the
Submission-stage filter on the editor-assigned email matches no OPS
group).

<a id="fn-ops11"></a>
**fn-ops11** — OPS11 and Rule 7's "Order". On "Upload Files" the
legacy preprint-galley grid (`PreprintGalleyGridHandler` with
`OrderGridItemsFeature`) saves an order with `save-sequence`, which
answers only `dataChanged`: the grid redraws, but no galley event
reaches `SubmissionWizardPageOPS.vue`, whose `galleys` copy (drawn by
`review-galleys.tpl`, note l) follows `galley:added` (pushed at the
end), `galley:edited` and `galley:deleted` alone. The same cause as
[Chapters & work type A13](U72-chapters-work-type.md#a13), whose issue
report ([docs/issues/U72-A13-wizard-review-chapters-old-order.md](../issues/U72-A13-wizard-review-chapters-old-order.md))
names the galleys in its reach but not in its Affects. Live-probed
2026-10-21, two runs each on OPS `main` `f048e747b4` (lib/pkp
`042726ebf6`, ui-library `99abe252`) and `stable-3_5_0` `5eca7fd603`
(lib/pkp `68512b5fda`), PKP's default dataset, `ccorino`: "New
Submission", "Add File" "PDF" then "Poster", each a PDF as "Preprint
Text"; "Review" "Files" read "PDF Preprint Text", "Poster Preprint
Text". "Order" showed the drag handles with "Done" and "Cancel
ordering"; "Poster" dragged above "PDF" and "Done" answered 200
`{"status":true,…"events":[{"name":"dataChanged"}]}`, and "Upload
Files" read "Poster", "PDF", also after a reload. "Review", reached by
the step rail with no reload, still read "PDF", then "Poster", on both
lines. After a reload and "Continue" to "Review": `main` "No files have
been uploaded for this submission." (OPS9), 3.5 "Poster Preprint
Text", "PDF Preprint Text". "Order", "Cancel ordering" with no drag left
"Poster", "PDF". No page error and no server error in any run.
Issue report: [pkp-e2e#1019](https://github.com/jardakotesovec/pkp-e2e/issues/1019) ([docs/issues/U72-A13-wizard-review-chapters-old-order.md](../issues/U72-A13-wizard-review-chapters-old-order.md)), joined 2026-10-21.

<a id="fn-ops12"></a>
**fn-ops12** — OPS12. lib/pkp's `PKPSubmissionController::add()`
answers an inactive section with `__('api.submission.400.inactiveSection')`,
a key OJS and OMP define in their own `locale/en/api.po` and OPS does
not; the same cause as OPS7 (note c). Two issue reports elsewhere list
the key from a code search without a screen:
[docs/issues/U59-OPS1-preprint-server-path-zero-raw-code.md](../issues/U59-OPS1-preprint-server-path-zero-raw-code.md)
and
[docs/issues/U17-A9-sections-interface-refusals-raw-codes.md](../issues/U17-A9-sections-interface-refusals-raw-codes.md).
Live-probed 2026-11-27, two runs on OPS `main` (note e's refusal
drive): the 400 body read
`{"sectionId":["##api.submission.400.inactiveSection##"]}`, and the
start form showed the raw key under "Section" and as "Go to Section:
##api.submission.400.inactiveSection##" at its foot; OJS's runs read
"This section is no longer receiving submissions." in both places.
Issue report: [pkp-e2e#1129](https://github.com/jardakotesovec/pkp-e2e/issues/1129) ([docs/issues/U21-OPS12-start-form-closed-section-raw-key.md](../issues/U21-OPS12-start-form-closed-section-raw-key.md)).

<a id="fn-s"></a>
**s** — Scenario seeding. Use the seeded context (`publicknowledge`) and
roster accounts (passwords = username doubled); the mail catcher is
Mailpit, one shared instance at `MAILPIT_URL` (default
`http://127.0.0.1:8025`, scenarios.md), read by recipient address, never
by position (PRINCIPLES A8); drafts and submissions are
scratch, created through the UI or the scenario submission endpoint
(`submitted: false` for drafts). Scenarios 1–4, 6, 14, 15 and the
assigned-editor half of 11: `author.alex` (or the app's author roster
account). 1's no-affiliation bullet: a throwaway Author whose profile
`affiliation` is empty; 1's plugin bullets: `manager.maya` reads Settings →
Website → Plugins (a journal or press lists the "Make a Submission" block
disabled; OPS lists none); 1's signed-in-afresh bullet: a second page
in the same browser context signs out and back in as the same account
before the first page's "Begin Submission". 2's comments bullet needs a section with no
assigned editor (a scratch journal's section) and reads the discussion on
the workflow screen at `/dashboard/editorial?workflowSubmissionId={id}` and
the copy in the mail catcher; 2's log bullet reads the activity log there.
3 reads the mail catcher for the resume link and opens it signed out;
its between-saves bullet runs on the page's own clock (installed before
the wizard loads), moved to 40 seconds after the first save before the
typing and on from there, so the save is read against the last save and
not against the typing. 3's saved-from-an-earlier-step bullet walks a
second scratch draft through the UI and reopens it only through My
Submissions' "Complete submission", never by a reload or a typed "#…"
address, which open "Upload Files" (A24). 4
needs `sectioneditor.ana` assigned to the draft's submission for the
control (the scenario builder's `participants[]` passthrough, or manually
as `manager.maya` through the workflow screen's Participants panel — note
f) and `manager.maya` for the manager's cancel; 4's deleted-address bullet
re-types the cancelled draft's `submission?id={id}` address. 5: a scratch
journal with two open sections and two submission languages (the context
builder's `sections[]` and `supportedSubmissionLocales` passthroughs), its
throwaway Author's profile carrying a typed affiliation (no registry
identifier) that reaches the draft's Contributors as Rule 5's copy. Both
routes give that copy: OMP and OPS start the draft through the start
form (run 2026-11-12: OMP's Contributors step listed the affiliation,
OPS stored it as an English name with no `ror`); OJS seeds it with the
submission scenario builder as the Author in the Author role, whose
contributor entry comes from the `newAuthorFromUser()` call the start
form makes (run
2026-11-12: the stored affiliation held the profile text in English, no
`ror`, and the Contributors step's Edit window asked for its French
name). The builder route was not run on OMP or OPS; the call is shared
lib/pkp code. A builder-seeded draft's Review shows no affiliation
complaint while the given name is missing (Rule 11), which is no sign
that the copy is absent. The contributor's "Edit" window requires a
country, which the users builder does not seed (a profile made by
registering always has one), so 5's given-name bullet picks "Canada"
there before "Save"; with the country empty "Save" sends nothing and the
form's one error is "Go to Country: This field is required." 5's one-section bullets: a second scratch
journal at the builder's defaults (no `sections[]`, no `supportedSubmissionLocales`: one section,
one submission language; a scratch press at the same defaults for the
press half). 6's
contributor bullet: a scratch submission whose second contributor carries a
name in the second language only (a builder recipe to settle at test time;
a missing key goes back to the harness step); 6's waived-abstract bullet:
OJS the seeded `REV` "Reviews" section (`abstractsNotRequired`), OPS a
scratch server with a section seeded `abstractsNotRequired: true` (the
seeded server's one section requires an abstract), OMP any draft (the
press asks no abstract at intake). 7–8, 11–13: `manager.maya`
flips `disableSubmissions`, section flags (`editorRestricted`,
`isInactive`, the section form's word count for 12's word-limit bullet)
and "Reviewer Suggestion at Submission" (Settings → Workflow → Review) on a
scratch journal; 12's policy bullet: one of the open scratch sections
seeded with a `policy`, which 12's closed-meanwhile bullet then flips
`isInactive` on while the author's start form is open. 9: a scratch journal with a throwaway Journal
Manager, two scratch users with no role in it, and for the roles bullet
one throwaway account each in its `users[]` with the role key `editor`,
`sectionEditor` or `author`, no other (OPS: `author` and `manager`). 10 sets
Workflow → Emails' "Submission Confirmation" (all authors, submitting
author only, off; the copy to the contact; an extra copy address) on a
scratch journal, with throwaway contributor and copy addresses for
mail-catcher scoping. 15's order bullet: a second galley uploaded in the
same visit as the first (OPS8 breaks one added after a reload). 16: a
scratch journal with a copyright notice (the context's
`copyrightNotice`); 17: a scratch journal seeded
`metadata: {keywords: 'require', subjects: 'request', dataAvailability: 'request', plainLanguageSummary: 'require'}`
(`citations` left at the fresh context's `request`), with
`submitWithCategories: true` and one `categories[]` entry, its
saves-before-the-summary bullet on a second draft started there through
the start form, and for the not-requested bullet and the control a second one with
`metadata: {keywords: 'off', subjects: 'enable'}`,
`submitWithCategories: true` and no `categories[]` (the seeded
context asks for keywords by install default, so its Details step shows
the field; run 2026-09-07 on all three apps), with a throwaway Author on
each; 17's install-default bullets: the seeded context as `author.alex`,
which has categories and `submitWithCategories` at the fresh context's
"No" (the keywords bullet may also run on a scratch one with no
`metadata` key, which has no category). Never mutate the
shared roster or seeded sections — scratch sections/users for every
closure test.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Sidebar "Start A New Submission" | dashboard sidebar → `submission` page | AFFW-065 |
| Reader "Make a Submission" block {OJS OMP} | reader sidebar block → about/submissions | AFFR-092 · PLUG-005 |
| Start screen | `/submission` (no id) | AFFW-069..075 · VUE-023 |
| Wizard | `/submission?id={id}` (+ `#step`) | AFFW-077..110, 112..122, 125..127 · VUE-029, VUE-081 |
| Saved for Later | `/submission/saved?id={id}` | AFFW-131 |
| Submission complete | `/submission?id={id}` (submitted) | AFFW-129 (OJS OMP) · AFFW-130 (OPS) |
| Submission cancelled | `/submission/cancelled` | AFFW-132 |
| Deprecated wizard op | `/submission/wizard[?submissionId=]` → redirect | ROUTE-027 |
| Legacy list-panel button (dead — never renders on its one remaining mount) | Native XML plugin submission picker | AFFW-068 |

## Reference — code anchors

- `lib/pkp/pages/submission/PKPSubmissionHandler.php` — routing, start/wizard/saved/cancelled/complete, steps, gates (ROUTE-027)
- `{ojs,omp,ops}/pages/submission/SubmissionHandler.php` — per-app start checks, steps, submitting-to, reconfigure props (ROUTE-051/070/086)
- `lib/pkp/classes/components/forms/submission/{StartSubmission,ReconfigureSubmission,ConfirmSubmission,CommentsForTheEditors,ForTheEditors}.php` + per-app subclasses (OJS↔OPS forks for Start/Reconfigure)
- `lib/pkp/classes/components/forms/publication/Details.php` — wizard Details form
- `lib/ui-library/src/components/Container/{StartSubmissionPage,SubmissionWizardPage,SubmissionWizardPageOMP,SubmissionWizardPageOPS}.vue` (VUE-023/029) · `pages/submissionWizard/ReconfigureSubmissionModal.vue` (VUE-081) · `mixins/autosave.js`
- `lib/pkp/templates/submission/{start,wizard,complete,saved,cancelled}.tpl` + `review-*.tpl`; `omp…/templates/submission/{chapters,review-chapters}.tpl`; `ops…/templates/submission/{galleys,review-galleys,review-license,complete}.tpl`
- `lib/pkp/api/v1/submissions/PKPSubmissionController.php` — add / saveForLater / submit / delete (API family owned by *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*)
- `lib/pkp/classes/submission/Repository.php` — `validateSubmit()`, `submit()`, `canCurrentUserDelete()`; OJS/OPS `validateSubmit()` overlays (forked)
- `lib/pkp/classes/observers/listeners/{SendSubmissionAcknowledgement,AssignEditors,LogSubmissionSubmitted,UpdateAuthorStageAssignments,RestrictAuthorAssignment}.php` + per-app subscribers; `ops…/classes/observers/listeners/AssignDOIsOnSubmission.php`
- `lib/pkp/classes/context/SubEditorsDAO.php::assignEditors()` — auto-assignment + NOTIF-012
- `lib/pkp/schemas/submission.json` (SET-025) + app overlays (SET-034/039/045)
- Divergence points checked: per-app `SubmissionHandler` overrides as noted; OJS↔OPS forked start/reconfigure/validate code (chain cannot vouch — probes); OMP lacks a `validateSubmit` override (positive chain evidence)
