---
name: galleys
status: verified
---

# Galleys {OJS OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A galley is the file a reader opens from a published article: the PDF,
the HTML full text, a data set. On a journal the Layout Editor, or a
Journal Manager or Editor, builds an article's galleys once it is ready
for publication: each galley gets a label (usually the file format, such
as "PDF"), a language, and either a file uploaded to it or the address of
a copy hosted elsewhere, and the galleys are put in the order readers will
see them. On a preprint server the Author usually adds the galleys while
submitting, and the Author, a Moderator or the Preprint Server Manager
adjusts them on the preprint's "Galleys" page afterwards. This spec
describes that page and the window its galleys are edited in. <sup>a</sup>

A press installs no galleys: the side menu of a monograph's publication
lists "Publication Formats" and no "Galleys". A press's publication
formats belong to *Publication formats & proof terms* {OMP}. <sup>a</sup>

## Actors & permissions

Everything happens on the publication's **"Galleys" page**: workflow ›
side menu › "Publication" (on a preprint server "Preprint") › the version
› "Galleys". Who is offered the page at all is the workflow screen's rule
([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)):
editorial roles whose role reaches Production, and the Author on their
own submission. The rows below say what each of them is offered once
there. **Manage the galleys** means the whole set: "Add galley", "Order",
and the row menu's "Edit", "Change File" and "Delete". The assignment's
**"Permissions" box** is the one in the participant's assignment that
allows changes to the publication ([Stage participants](U35-stage-participants.md)); **may edit the
preprint** is the publication's edit gate
([→ edit gate](U40-publication-metadata.md#edit-gate)). A Site
Administrator manages the galleys in every journal or preprint server
where they can open the workflow, whatever their role there.
<sup>a</sup> <sup>b</sup> <sup>c</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the "Galleys" page and its list** | • everyone the side menu offers the page ([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)). They all see the same list (Fields) <sup>a</sup> |
| **Manage the galleys** ("Add galley", "Order", "Edit", "Change File", "Delete") | • Journal: the Journal Manager, Editor, Production Editor and Site Administrator, and every Section Editor, Guest Editor, Layout Editor, Designer, Indexer or Proofreader who reaches the page. The assignment's "Permissions" box plays no part [OPS1](#ops1) <sup>b</sup> <sup>q2</sup><br>• Journal: the Author never; their list has no "Order", no "Add galley" and no row menu <sup>b</sup> <sup>q1</sup><br>• Preprint server: the Preprint Server Manager and the Site Administrator, always <sup>c</sup><br>• Preprint server: a Moderator is offered the whole set. Once the preprint is posted, every assigned Moderator may use it. Before posting, a Moderator whose "Permissions" box is unticked gets "Edit" read-only, a new galley's "Save" refused, "Save Order" ignored and "Delete" refused with "An unexpected error has occurred. Please reload the page and try again." (the galley stays); only "Change File" works ⚠ [OPS2](#ops2) <sup>c</sup> <sup>q3</sup><br>• Preprint server: the Author, while they may edit the preprint (before posting, and only while the Author role's "Permit submission metadata edit." is on, as installed; Settings bullet 4) [OPS1](#ops1). "Change File" works only on a galley whose file they uploaded themselves ⚠ [OPS3](#ops3) <sup>c</sup> |
| **View a galley read-only** (row menu "View") | • Preprint server: the Author, whenever they may not edit the preprint: after posting, or with the edit permission off. "View" is then the row menu's only item, and "Order" and "Add galley" are gone (Rule 7) <sup>c</sup> <sup>q4</sup><br>• Journal: never offered; the Author has no row menu |
| **"More Information"** (row menu) | • the editorial roles of the row "Manage the galleys", on a galley that has a file. Never the Author, not even a preprint's Author who may edit it. The window it opens is *[Submission files](U36-submission-files.md#more-information)*' <sup>a</sup> |
| **Set a galley's identifiers** (the window's "Identifiers" tab) | • Owned by *[Identifiers](U44-identifiers.md)*, which names who may save the tab. On a preprint server that never saved its "Publisher ID" settings, the tab's form fails on the server when its address is opened ([→ Identifiers, OPS1](U44-identifiers.md#ops1)) |

## Fields & validation

<a id="galleys-page"></a>
**The "Galleys" page.** It opens under the heading "Publication: Galleys"
("Preprint: Galleys" on a preprint server) with one table headed
"Galleys". An "Order" button sits above the table, shown to those who
manage the galleys and only while the list has at least one galley (Rule
8). An "Add galley" button sits below it, for the same people. A list
with no galley shows the single line "No Items". <sup>d</sup> <sup>q5</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Name** | — | An icon for the file's type, then the galley's label. While the galley has a file and is not remote, the label is a link that downloads the file. A remote galley (Rule 4), even one that keeps a file from before (Rule 4b), and a galley whose upload was never finished (Rule 2b) show the label as plain text, behind the icon of a galley without a file. On a journal, a galley made by the Body Text's "Export" ([→ JATS & Body Text](U48-jats-and-body-text.md#export)) shows "Generated from text editor" after its label, and "Revision N" once its file has a second version, as in "HTML Generated from text editor Revision 2". <sup>d</sup> <sup>q1</sup> <sup>q20</sup> |
| **Language** | — | The name of the galley's language, such as "English". <sup>d</sup> |
| **More Actions** | — | The "…" button at the end of the row, which opens the row menu: "Edit" or "View", "Change File", "More Information" and "Delete", as Actors offers them; a remote galley's row has no "Change File" and no "More Information" (Rule 4). A row with nothing to offer has no button. <sup>d</sup> |

<a id="galley-window"></a>
**The "Create New Galley" window and the "Edit Metadata" tab.** "Add
galley" opens a window titled "Create New Galley"; a row's "Edit" opens
the same fields in the "Edit Metadata" tab of the galley's window (Rule
6). <sup>e</sup> <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Galley Label** | Yes | Help: "Typically used to identify the file format (e.g. PDF, HTML, etc.)." Any text. Empty, "Save" is refused under the box with "This field is required." and nothing is sent. <sup>f</sup> <sup>q6</sup> |
| **Language** | Yes | A list of the journal's submission languages (Settings bullet 3), plus the submission's own languages and the galley's current one if they are not among them. A new galley arrives on the journal's primary language, whatever the submission's language. <sup>f</sup> <sup>q11</sup> |
| **This galley will be available at a separate website.** | No | A box. Ticking it shows "URL of remotely-hosted content" and hides "URL Path", emptying it; unticking it hides the address box and empties it (Rule 4). <sup>f</sup> |
| **URL of remotely-hosted content** | No | Shown only while the box above is ticked. Any text is kept, whether or not it is a web address ⚠ [A6](#a6). <sup>f</sup> <sup>q9</sup> |
| **URL Path** | No | Help: "An optional path to use in the URL instead of the ID." Shown only while the box above is unticked. Refusals in Rule 5; what it changes for readers in Side effects. <sup>g</sup> |
| **Dependent Files** | — | Only in an HTML galley's "Edit" window, never in "Create New Galley": the list of images and style sheets the page needs, described in *[Submission files](U36-submission-files.md#dependent-files)*. <sup>f</sup> |
| **Save** / **Cancel** | — | "Save" stores the fields and closes the window (Rules 2, 4, 6); "Cancel" closes it and stores nothing. A read-only window greys "Save" and has no "Cancel" (Rule 7). <sup>f</sup> |

**The delete dialog.** Titled "Delete", with the text "Are you sure you
wish to delete this item? This action cannot be undone." and the buttons
"OK" and "Cancel" (Rule 9). <sup>k</sup>

## Rules & state

1. **What a galley is.** A galley has a label, a language, and either a
   file uploaded to it or the address of a copy hosted elsewhere. It
   belongs to one version of the publication: the "Galleys" page lists
   the galleys of the version chosen in the side menu, in their saved
   order (Rule 8). <sup>a</sup> <sup>d</sup>
<a id="add-galley"></a>
2. **Adding a galley.** "Add galley" opens "Create New Galley" (Fields).
   "Save" creates the galley, closes the window, and at once opens the
   upload wizard titled "Upload a File Ready for Publication" for the new
   galley's file; a remote galley gets no wizard (Rule 4). The wizard's
   first step asks for the file's component, as any first upload does
   ([→ the upload wizard](U36-submission-files.md#upload-wizard)). After
   "Complete" the list shows the new row, its label a link to the file.
   <sup>e</sup> <sup>q6</sup>
   - 2a. **"Cancel"** in "Create New Galley" closes it and adds nothing,
     without asking. The window's header "Close" asks first when a field
     was changed (Rule 6a). On 3.5 every header "Close" of this window
     also makes the page's script fail (an error in the browser's
     console), with nothing amiss on screen ⚠ [A9](#a9). <sup>e</sup>
     <sup>h</sup>
   - 2b. **The wizard left unfinished.** The galley exists from the
     moment "Save" was pressed. Closing or cancelling the wizard before a
     file is uploaded leaves a row whose label is plain text and whose menu
     offers "Edit", "Change File" and "Delete" but no "More Information".
     "Change File" then starts the same first upload, and so does "Edit" ›
     "Save" (Rule 6c). <sup>e</sup> <sup>q7</sup>
3. **Replacing the file.** A row's "Change File" opens the upload wizard
   on the galley's current file; what the wizard shows and what "Cancel"
   and "Close" do there is
   *[Submission files](U36-submission-files.md#cancel-restore)*' (its Rule
   9a). After "Complete" the galley's link downloads the new file, and
   the label is unchanged. Once the version is published, readers get the
   new file at once, with one exception: on a journal, a reader who is
   not signed in keeps getting an HTML galley's old file for up to a day,
   while a signed-in reader gets the new one ⚠ [OJS3](#ojs3).
   <sup>e</sup>
4. **Remote galleys.** A **remote galley** is one saved with "This galley
   will be available at a separate website." ticked: it points readers to
   the address in "URL of remotely-hosted content", and the list shows
   no file for it. Its "Save" in "Create New Galley" closes the window
   and the list shows its row; no upload wizard follows. The row's label
   is plain text, and its menu offers "Edit" and "Delete" only, so no
   file can be added to it. Its "Edit" shows the box ticked and the
   address. <sup>f</sup> <sup>p</sup> <sup>q8</sup>
   - 4a. **A remote galley made local.** On a remote galley without a
     file, unticking the box in its "Edit" and pressing "Save" empties
     the address and opens the upload wizard at once, as for any galley
     without a file (Rule 6c). After the wizard's "Cancel" the row offers
     "Edit", "Change File" and "Delete", like any galley whose upload was
     never finished (Rule 2b). <sup>e</sup> <sup>q8</sup>
   - 4b. **A galley with a file made remote.** In its "Edit", ticking
     the box, typing an address and pressing "Save" closes the window
     with no upload wizard. The row then reads as any remote galley's:
     its label plain text behind the icon of a galley without a file, its
     menu "Edit" and "Delete" only. The galley keeps its file all the
     same: unticking the box in "Edit" again and pressing "Save" closes
     the window with no upload wizard, and the label is again a link that
     downloads the same file, behind that file's icon, with the menu
     "Edit", "Change File", "More Information" and "Delete". While the
     box is ticked, readers are sent to the address, not to the file
     (Side effects). <sup>d</sup> <sup>p</sup> <sup>q8</sup>
5. **URL Path is checked on "Save".** An empty box is fine. The window
   stays open, nothing is saved, and the reason replaces the help line
   under the box when the path: <sup>g</sup> <sup>q10</sup>
   - is only digits: "The URL path can not be a number.";
   - holds anything but letters and digits joined by single dots, dashes
     or underscores (a space, a "/", a leading or doubled dash): "This may
     only contain letters, numbers, dashes, underscores and periods.";
   - is already the path of another galley of the same version: "The URL
     path has already been used and can not be used again." A galley of
     another version, or of another article, may use the same path.

   Nothing shows at the top right while the window is open. Each refused
   "Save" shows its reason there later, as a red notice: after the next
   "Save" that succeeds, or, if the window is closed without one, on the
   next page that loads ⚠ [A8](#a8). <sup>g</sup>
6. **Editing a galley.** The row menu's "Edit" opens the galley's window,
   headed "Upload a File Ready for Publication" although nothing is
   uploaded there ⚠ [A1](#a1). Its tabs are "Edit Metadata" (Fields) and,
   while the journal gives galleys an identifier (Settings bullets 1 and
   2), "Identifiers", whose contents are
   *[Identifiers](U44-identifiers.md)*'. "Save" stores the tab's fields,
   closes the window, and the row shows the new label and language at
   once. The save shows no notice of its own; a "URL Path" refused
   before it shows its reason as a red notice now (Rule 5, [A8](#a8)).
   <sup>h</sup>
   - 6a. **Leaving with unsaved changes.** After a field on "Edit
     Metadata" is changed, moving to the other tab or pressing the
     window's header "Close" first asks "The data on this form has changed. Do you wish to
     continue without saving?". "OK" drops the change and switches the
     tab or closes the window; "Cancel" stays where it was. "Create New Galley"'s header "Close"
     asks the same. The form's own "Cancel" closes without asking and
     stores nothing. Straight after a refused "Save" (Rule 5), no field
     changed since, the header "Close" of either window closes it without
     asking, although the boxes still hold the refused values.
     <sup>h</sup>
   - 6b. **Leaving the "Identifiers" tab with a typed value.** A move to
     "Edit Metadata" asks the question of Rule 6a. The window's header
     "Close" asks nothing: it closes the window at once, and the typed
     box is empty when the tab is opened again
     ⚠ [→ Identifiers A17](U44-identifiers.md#a17). <sup>h</sup>
   - 6c. **A galley without a file.** On a galley that has no file and
     no remote address (Rule 2b), "Save" closes the window and opens the
     upload wizard "Upload a File Ready for Publication" at its first
     step, as "Add galley" does (Rule 2). The wizard's "Cancel" closes it,
     and the row shows the saved label at once. A galley with a file, or
     a remote galley left remote, gets no wizard. <sup>e</sup> <sup>h</sup>
7. **The read-only window.** On a preprint server, "View" opens the same
   window headed "View Galley", with every field greyed out, "Save"
   greyed out and no "Cancel"; its "Identifiers" tab is read-only as
   well. A Moderator refused editing (Actors) gets the same read-only
   fields under the heading "Upload a File Ready for Publication".
   <sup>i</sup> <sup>q3</sup> <sup>q4</sup>
<a id="order"></a>
8. **Ordering.** The list's order is the order readers see (Side
   effects). <sup>j</sup>
   - 8a. **Ordering mode.** "Order" relabels itself "Save Order", and each
     row's "…" button gives way to an up arrow and a down arrow. The up
     arrow of the first row and the down arrow of the last do nothing.
     The arrows carry no name a screen reader can announce ⚠ [A5](#a5).
     There is no "Cancel": "Add galley" stays below the list. <sup>j</sup>
   - 8b. **"Save Order"** stores the order shown, leaves ordering mode,
     and the list keeps that order after a reload. <sup>j</sup>
   - 8c. **Leaving without saving.** Opening another page before "Save
     Order" keeps the earlier order. <sup>j</sup> <sup>q12</sup>
   - 8d. **A new galley** has no place of its own. Until an order is
     saved it may land at the end of the list or at the top; after an
     order has been saved it lands next to the first galley. "Order" ›
     "Save Order" fixes its place. <sup>j</sup> <sup>q12</sup>
   - 8e. **An edit before any order is saved.** While no order has ever
     been saved, "Edit" › "Save" on a galley moves it to the end of the
     list ⚠ [A7](#a7). <sup>j</sup> <sup>q12</sup>
9. **Deleting a galley.** The row menu's "Delete" opens the delete
   dialog (Fields). "OK" closes it and removes the row, with no notice;
   the galley's file and its dependent files are deleted with it.
   "Cancel" closes the dialog and changes nothing. <sup>k</sup>
   <sup>q13</sup>
10. **Publishing changes nothing on this page.** Once the version is
    published (posted), the list, "Order", "Add galley" and every row
    action stay as they were, and the galley's window still saves; only
    who may use them on a preprint server changes (Actors). Every change
    reaches readers at once (Side effects), except a journal's HTML
    galley file replaced with "Change File", which reaches readers who
    are not signed in up to a day late (Rule 3, [OJS3](#ojs3)).
    <sup>l</sup> <sup>q14</sup>
<a id="versions"></a>
11. **A new version starts with copies of the galleys.** "Create New
    Version"
    ([→ Publish, schedule & versions](U49-publish-schedule-and-versions.md),
    its Rule 11) gives the new version a copy of each galley with the
    same label, language, URL path, remote address and order. Each copy
    is then changed or deleted on the new version's "Galleys" page
    without touching the earlier version's list. The copy is not given a
    file of its own, though: it opens the same stored file as the galley
    it was copied from, and "Change File" on either one replaces the
    file of both, the published version's reader download included
    ⚠ [A4](#a4). Deleting the earlier version's galley also reaches the
    copy, which uses its file. On a preprint server the row goes and the copy's
    label turns plain text. On a journal the row goes, but a window
    titled "Error" opens and the copy's label stays a link that no
    longer downloads ⚠ [OJS1](#ojs1). <sup>m</sup> <sup>q15</sup>
12. **The stage does not matter.** The page, its list and every action
    are the same whichever stage the submission is on; a galley can be
    built while the article is still in Review, by whoever the side menu
    offers the page to. <sup>n</sup> <sup>q16</sup>

## Side effects

- **The journal's Production notice.** On a journal, adding a galley, or
  deleting the version's last one, changes the assigned editors' notice
  on the Production entry
  ([→ Production stage, notices](U33-production-stage.md#notices)). A
  preprint server has no such notice. <sup>o</sup>
- **What readers see.** Once the version is published, the article's
  page lists its galleys as links by label, in the order of Rule 8, with
  the galley's language added in brackets when it is not the language
  the reader is browsing in. A galley's reader address ends in its URL
  Path instead of its number when one is set. A remote galley's link
  opens the remote address. On a journal, a reader who is not signed in
  gets an HTML galley's full text as it was stored at the first visit by
  anyone not signed in, for up to a day. A file replaced in that time
  reaches them late ([OJS3](#ojs3)), and one crafted visit can decide
  what the stored copy holds for every later signed-out reader
  ⚠ [OJS2](#ojs2). Which
  galleys the page lists, and under which heading, is *Article landing
  page & reading*'s. <sup>p</sup> <sup>q17</sup>
- **Files deleted.** Deleting a galley deletes its file and the file's
  dependent files (Rule 9). <sup>k</sup>
- **No email, no notice of its own.** Adding, editing, ordering or
  deleting a galley sends no email and shows no notice of its own. An
  add or an edit saved after a refused "URL Path" shows that refusal's
  message as a red notice (Rule 5, [A8](#a8)). <sup>o</sup>
  <sup>q18</sup>
- **Activity Log.** A galley's upload writes the same lines as any file
  upload, into the submission's Activity Log and into the file's "More
  Information" history
  ([→ Submission files](U36-submission-files.md#more-information)).
  Deleting a galley writes 'A file "{file name}" was deleted for
  submission {number} by {username}.' into the Activity Log for its file
  and for each dependent file. Changing a label or the order writes
  nothing. <sup>o</sup> <sup>q18</sup>
- **DOIs.** A journal that gives galleys DOIs assigns them to a version's
  galleys when the version is published (*DOIs*). <sup>o</sup>
- **Search.** A galley's text is never searched
  ([→ Search, A11](U15-search.md#a11)).

## Settings that modify behavior

1. **"Enable for Galleys"** under "Publisher ID" (Settings › Workflow ›
   Submission › "Metadata"). Unticked on a new journal or preprint
   server: the galley's window has the "Edit Metadata" tab alone. Ticked:
   the window gains the "Identifiers" tab (Rule 6), described in
   *[Identifiers](U44-identifiers.md)*. <sup>q</sup>
2. **{OJS} The "URN" plugin with "Galleys" ticked** (Settings › Website ›
   "Plugins", the "URN" row's "Settings"). Off on a new journal. On with
   "Galleys" ticked: the galley's window gains the "Identifiers" tab, as
   in bullet 1. A preprint server installs no URN plugin. <sup>q</sup>
3. **The journal's submission languages** (Settings › Website › Setup ›
   "Languages", the "Submission Languages" list's "Submissions" column).
   A new journal has its primary language alone there, and the
   "Language" list offers that one language. Another language joins the
   "Language" list (Fields) once it is added with "Add/Remove Languages"
   (it arrives with "Submissions" unticked) and then ticked under
   "Submissions". <sup>q</sup> <sup>q11</sup>
4. **{OPS} "Permit submission metadata edit." for the Author role**
   (Settings › Users & Roles › Roles, the Author role's "Edit"). Ticked on
   a new preprint server: the Author manages the galleys of their own
   unposted preprint (Actors). Unticked before the Author submits: the
   Author still adds galleys in the submission wizard's "Upload Files"
   step ("Add File"), and once the preprint is submitted their rows on
   the "Galleys" page offer "View" only (Rule 7). On a journal it changes
   nothing on this page. <sup>q</sup> <sup>q19</sup>

## Cross-feature interactions

- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs)**:
  who is offered the "Galleys" page, and the page heading and frame.
- **[Publication metadata](U40-publication-metadata.md#edit-gate)**: the
  edit gate a preprint server applies to galleys (Actors).
- **[Submission files](U36-submission-files.md)**: the upload wizard that
  "Add galley" and "Change File" open (its Rules 5 and 9a), the "More
  Information" window (its Rule 13) and the "Dependent Files" list (its
  Rule 11).
- **[Identifiers](U44-identifiers.md)**: the "Identifiers" tab of the
  galley's window, and what a new version's galley copy keeps of it.
- **[Production stage](U33-production-stage.md#notices)**: the journal's
  Production notice that galleys clear and bring back.
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  publishing, and "Create New Version", whose copies Rule 11 describes.
- **[Submission wizard](U21-submission-wizard.md)**: a preprint server's
  "Upload Files" step, where the Author adds the first galleys through
  its own "Add File", on the older galley list that [A1](#a1) compares
  against.
- **[Stage participants](U35-stage-participants.md)**: the assignment's
  "Permissions" box (Actors).
- **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the reader's article page and the galley links on it (Side effects).
- **[DOIs](U45-dois.md)**: galley DOIs.
- **[Issues](U50-issues.md)**: an issue's own galleys, a different form on
  the Issues page.
- **[Search](U15-search.md#a11)**: galley text is not searched.

## Canonical scenarios

Scenarios 1, 5 and 6 run on the seeded journal, press and preprint
server with ready accounts, the others on a scratch journal or
preprint server with throwaway accounts. The footnote holds
accounts, passwords, mail catcher's address and tooling recipe. <sup>s</sup>

1. **Build a galley and its file**

   Given: Journal Manager, on a scratch article with no galley that is
   still in Review (a scratch preprint, on a preprint server).

   - **An empty page, the article still in Review**: open the article's
     workflow, then side menu "Publication" ("Preprint" on a preprint
     server) › the version › "Galleys":
     the page is headed "Publication: Galleys" ("Preprint: Galleys" on a
     preprint server), its table "Galleys" reads "No Items", "Add
     galley" sits below it, and there is no "Order" (Fields, the
     "Galleys" page; Rule 12).
   - **"Create New Galley"**: press "Add galley": a window titled
     "Create New Galley" shows "Galley Label" with the help "Typically
     used to identify the file format (e.g. PDF, HTML, etc.).",
     "Language" set to "English", the box "This galley will be available
     at a separate website." unticked, and "URL Path" with the help "An
     optional path to use in the URL instead of the ID." Tick the box:
     "URL of remotely-hosted content" appears and "URL Path" goes.
     Untick it: the address box goes and "URL Path" is back (Fields).
   - **"Close" and "Cancel"**: type "Draft" in "Galley Label" and press
     the window's header "Close": it asks "The data on this form has
     changed. Do you wish to continue without saving?". Press "Cancel":
     the window stays, "Draft" still typed. Press the form's "Cancel":
     the window closes without asking, and the list still reads "No
     Items" (Rules 2a, 6a).
   - **"Close" after a refused "Save"**: press "Add galley", type
     "Draft" in "Galley Label" and "123" in "URL Path", and press "Save":
     "The URL path can not be a number." shows under "URL Path" in place
     of its help line, the window stays open, and the boxes still read
     "Draft" and "123". Press the window's header "Close" with nothing
     changed since: the window closes without asking, and the list still
     reads "No Items" (Rules 5, 6a). The red notice repeating that
     refusal, which shows at the top right later in the scenario, is
     [A8](#a8), neither a pass nor a fail here.
   - **"Galley Label" left empty**: press "Add galley", then "Save" with
     the label empty: "This field is required." shows under the box and
     the window stays open (Fields).
   - **"Add galley" with a file**: type "PDF" in "Galley Label" and press
     "Save": the window closes and the upload wizard "Upload a File Ready
     for Publication" opens, its first step asking for the file's
     component. Choose "Article Text" ("Preprint Text"), attach
     "article.pdf" ("preprint.pdf") and go on to "Complete" (see
     *[Submission files](U36-submission-files.md#upload-wizard)*): the
     list shows the row "PDF" with "English", and pressing the label
     "PDF" downloads "article.pdf" ("preprint.pdf") (Rule 2; Fields,
     Name).
   - **The row menu**: press the "PDF" row's "…" button: it offers
     "Edit", "Change File", "More Information" and "Delete" (Fields, More
     Actions; Actors rows 2 and 4).
   - **A galley left without a file**: press "Add galley", type "HTML" in
     "Galley Label", press "Save", then the wizard's "Cancel": the list shows a row
     "HTML" whose label is plain text and whose menu offers "Edit",
     "Change File" and "Delete", with no "More Information". Its "Change
     File" opens the upload wizard at the same first step, asking for the
     component; close it with its "Cancel". Open its "Edit", replace the
     label with "HTML2" and press "Save": the window closes and the upload
     wizard opens at the same first step; close it with its "Cancel": the
     row reads "HTML2", its label still plain text (Rules 2b, 6c).
   - **A remote galley, then made local**: press "Add galley", type
     "Remote" in "Galley Label", tick "This galley will be available at
     a separate website.", type "https://example.org/paper" in "URL of
     remotely-hosted content" and press "Save": the window closes, no
     upload wizard opens, and the list shows a row "Remote" whose label
     is plain text and whose menu offers "Edit" and "Delete" (Rule 4).
     Open its "Edit", untick the box and press "Save": the window closes
     and the upload wizard opens at the same first step, asking for the
     component; close it with its "Cancel": the "Remote" row's menu
     offers "Edit", "Change File" and "Delete" (Rule 4a).
   - **"Change File"**: on the "PDF" row press "Change File", attach
     "replacement.pdf" and go on to "Complete": the row still reads
     "PDF", and its link now downloads "replacement.pdf" (Rule 3).
   - **Control**: the page now shows "Order" above the list, which the
     empty list did not (Fields, the "Galleys" page). <sup>s</sup>

2. **Edit, order and delete galleys**

   Given: Journal Manager, on a scratch journal whose submission
   languages are English and French (Canada), with a scratch submission
   in English that carries two galleys with files, "PDF" and "HTML", both
   in English.

   - **The "Language" list with a second submission language**: open the
     submission's workflow, then side menu "Publication" › the version ›
     "Galleys", and the "PDF" row's "Edit": "Galley Label" holds "PDF", and "Language" holds "English" and offers
     "English" and "French (Canada)" (Fields, Language; Settings
     bullet 3).
   - **Leaving with unsaved changes**: replace the label with "PDF draft"
     and press the window's header "Close": it asks "The data on this
     form has changed. Do you wish to continue without saving?". Press
     "OK": the window closes and the row still reads "PDF". Open "Edit"
     again, replace the label with "PDF draft" and press the form's
     "Cancel": the window closes without asking, and the row still reads
     "PDF" (Rule 6a).
   - **Edit and save**: open "Edit" again, replace the label with "PDF2",
     choose "French (Canada)" in "Language" and press "Save": the window
     closes, no upload wizard opens, and the row reads "PDF2" and "French
     (Canada)" at once, with no notice (Rules 6, 6c).
   - **"URL Path" refusals**: open the "PDF2" row's "Edit", type "pdf" in
     "URL Path" and press "Save": the window closes. Open the "HTML" row's
     "Edit" and press "Save" with each of these in "URL Path": "123"
     shows "The URL path can not be a number." under the box in place of
     its help line; "my galley" shows "This may only contain letters,
     numbers, dashes, underscores and periods."; "pdf" shows "The URL
     path has already been used and can not be used again."; each time
     the window stays open. Type "pdf_v1.x" and press "Save": the window
     closes (Rule 5). The red notices that show at the top right as the
     window closes, one for each refusal, are [A8](#a8), neither a pass
     nor a fail here.
   - **Ordering mode**: press "Order": it now reads "Save Order", each
     row's "…" button gives way to an up arrow and a down arrow, there is
     no "Cancel", and "Add galley" stays below the list. The first row's
     up arrow and the last row's down arrow move nothing (Rule 8a).
   - **Leaving without saving**: press the first row's down arrow: the
     two rows swap. Open "Title & Abstract" from the side menu and come
     back to "Galleys": the rows are in their earlier order (Rule 8c).
   - **"Save Order"**: press "Order", the first row's down arrow and
     "Save Order": the button reads "Order" again and the rows show their
     "…" buttons. Reload the page: the swapped order stays (Rule 8b).
   - **"Delete", then "Cancel"**: on the "HTML" row press "Delete": a
     window titled "Delete" asks "Are you sure you wish to delete this
     item? This action cannot be undone." with "OK" and "Cancel". Press
     "Cancel": the window closes and the row stays (Rule 9).
   - **"Delete", then "OK"**: press "Delete" again, then "OK": the row
     goes, with no notice (Rule 9).
   - **The Activity Log**: open the workflow header's "Activity Log": it
     reads 'A file "article.html" was deleted for submission {number} by
     {username}.' ("preprint.html" on a preprint server), {username}
     being the Journal Manager's (Side effects).
   - **No email**: the mail catcher holds no email to the scratch
     journal's accounts from any of these actions (Side effects).
   - **Control**: the "PDF2" row's link still downloads "article.pdf"
     ("preprint.pdf") (Rule 9). <sup>s</sup>

3. **A published version's galleys, its readers and a new version**

   Given: Journal Manager, on a scratch journal whose submission
   languages are English and French (Canada), with a published scratch
   article in English that carries three galleys: "PDF" (a file,
   English), "HTML" (a file, French (Canada)) and "Remote" (English,
   hosted at "https://example.org/paper").

   - **The published version's page**: open the article's workflow,
     then side menu "Publication" › the published version › "Galleys":
     "Order" sits above the list and "Add galley" below it, and the
     "PDF" row's menu offers "Edit", "Change File", "More Information"
     and "Delete" (Rule 10).
   - **The remote galley**: the "Remote" row's label is plain text and
     its menu offers "Edit" and "Delete", with no "Change File" and no
     "More Information". Its "Edit" shows "This galley will be available
     at a separate website." ticked, "URL of remotely-hosted content"
     holding "https://example.org/paper", and no
     "URL Path". Untick the box: the address box goes and "URL Path"
     appears. Tick it again: the address box is back, empty. Press the
     form's "Cancel" and open "Edit" again: the box is ticked and the
     address reads "https://example.org/paper" (Rules 4, 6a; Fields).
   - **A URL Path and an order on the published version**: open the
     "PDF" row's "Edit", type "pdf" in "URL Path" and press "Save": the
     window closes. Press "Order", arrange the rows as "Remote", "PDF",
     "HTML" with the arrows and press "Save Order" (Rules 8b, 10).
   - **The reader's page**: open the published article's page on the
     journal's public site: its galley links read "Remote", "PDF" and
     "HTML (French (Canada))", in that order. The "PDF" link's address
     ends in "pdf" and the "HTML" link's in a number; the "Remote" link
     opens "https://example.org/paper" (Side effects, "What readers
     see").
   - **A change reaches readers at once**: on "Galleys" open the "PDF"
     row's "Edit", replace the label with "PDF (corrected)" and press
     "Save". Reload the article's page: the link reads "PDF (corrected)"
     (Rule 10).
   - **The new version's copies**: press "Create New Version" in the side
     menu and confirm the dialog unchanged (see
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*,
     scenario 4). The new version's "Galleys" page (side menu › the new
     version › "Galleys") lists "Remote", "PDF
     (corrected)" and "HTML" in that order, with the same languages. The
     "Remote" row's "Edit" holds "https://example.org/paper", and the
     "PDF (corrected)" row's "Edit" holds "pdf" in "URL Path" (Rule 11).
   - **Changing the copies**: on the new version open the "PDF
     (corrected)" row's "Edit", replace the label with "PDF v2" and press
     "Save": the window closes,
     the path "pdf" accepted though the published version's galley has
     it. Delete "Remote" with "Delete" › "OK": the row goes (Rules 5,
     11).
   - **The earlier version untouched**: choose the published version in
     the side menu, then "Galleys": it still lists "Remote", "PDF
     (corrected)" and "HTML", in that order (Rules 1, 11).
   - **Control**: the article's page still reads "Remote", "PDF
     (corrected)" and "HTML (French (Canada))" (Rule 11; Side effects).
     <sup>s</sup>

4. **The Layout Editor builds, the Author reads** {OJS}

   Given: a Layout Editor and a Section Editor assigned to a scratch
   article in Production, the Section Editor's "Permissions" box
   unticked, and the article's Author.

   - **The Layout Editor**: open the article's workflow, then side menu
     "Publication" › the version › "Galleys": it reads "No Items", with "Add galley" below. Press "Add galley", type "PDF"
     in "Galley Label", press "Save", choose "Article Text" as the
     component, attach "article.pdf" and go on to "Complete": the row
     "PDF" appears with "English", "Order" shows above the list, and the
     row's menu offers "Edit", "Change File", "More Information" and
     "Delete" (Actors row 2; Rule 2).
   - **The Section Editor without "Permissions"**: the Section Editor
     opens the same page and the "PDF" row's "Edit", replaces the label
     with "PDF (final)" and presses "Save": the window closes and the row
     reads "PDF (final)" (Actors row 2; [OPS1](#ops1)).
   - **The Author**: the Author opens the article with "View" on My
     Submissions, then side menu "Publication" › the version ›
     "Galleys": the row "PDF (final)" with "English", its label
     downloading "article.pdf"; there is no "Order", no "Add galley" and
     no "…" button on the row (Actors rows 2–4).
   - **Control**: the Layout Editor's page, opened the same way, showed
     "Order", "Add galley" and the row's "…" button (Actors row 2).
     <sup>s</sup>

5. **No galleys on a press** {OMP}

   Given: Press Manager, with a scratch monograph on the seeded press.

   - **The publication's side menu**: open the monograph's workflow,
     then side menu "Publication" › the version: its pages include no
     "Galleys" (Purpose).
   - **Control**: the same list of pages offers "Publication Formats"
     (Purpose). <sup>s</sup>

6. **The preprint's Author before and after posting** {OPS}

   Given: an Author with two preprints on the seeded preprint server, one
   not yet posted with no galley and one posted that carries a galley
   "PDF", and the Preprint Server Manager.

   - **The Author, before posting**: the Author opens the unposted
     preprint with "View" on My Submissions, then side menu "Preprint" ›
     the version › "Galleys": it reads "No Items", with "Add galley"
     below. Press "Add galley", type "PDF" in "Galley Label", press
     "Save", choose "Preprint Text" as the component, attach
     "preprint.pdf" and go on to "Complete": the row "PDF" appears, its
     label downloading "preprint.pdf", and "Order" shows above the list
     (Actors row 2; Rule 2).
   - **The Author's row menu**: the row's "…" button offers "Edit",
     "Change File" and "Delete", and no "More Information" (Actors rows 2
     and 4).
   - **"Change File" on the Author's own galley**: press "Change File",
     attach "replacement.pdf" and go on to "Complete": the "PDF" link now
     downloads "replacement.pdf" (Actors row 2; Rule 3).
   - **"Edit"**: open "Edit", replace the label with "PDF (author)" and
     press "Save": the row reads "PDF (author)" (Actors row 2; Rule 6).
   - **The Author, after posting**: on the posted preprint's "Galleys"
     page there is no "Order" and no "Add galley", and the "PDF" row's
     menu offers only "View". "View" opens a window headed "View Galley"
     with every field greyed out, "Save" greyed out and no "Cancel"
     (Actors row 3; Rule 7).
   - **Control**: the Preprint Server Manager opens the posted preprint's
     "Galleys" page: it shows "Order" and "Add galley", and the "PDF"
     row's menu offers "Edit", "Change File", "More Information" and
     "Delete" (Actors row 2; Rule 10). <sup>s</sup>

7. **A Moderator's galleys and the "Permissions" box** {OPS}

   Given: a Moderator assigned to three preprints on a scratch preprint
   server, each carrying a galley "PDF": two not yet posted, the
   assignment's "Permissions" box ticked on one and unticked on the
   other, and one posted, with the box unticked.

   - **"Permissions" ticked, before posting**: open the first preprint's
     workflow, then side menu "Preprint" › the version › "Galleys", and
     the "PDF" row's "Edit"; replace the label with "PDF2" and press
     "Save": the window closes and the row reads "PDF2" (Actors row 2).
   - **"Permissions" unticked, before posting**: on the second preprint
     the "PDF" row's "Edit" opens the window with every field greyed out,
     "Save" greyed out and no "Cancel" (Actors row 2; Rule 7;
     [OPS2](#ops2)).
   - **"Permissions" unticked, after posting**: on the posted preprint
     open the "PDF" row's "Edit", replace the label with "PDF posted" and
     press "Save": the window closes and the row reads "PDF posted"
     (Actors row 2; Rule 10).
   - **Control**: the first preprint's "Edit" window, opened the same
     way, let its fields be changed and had "Save" and "Cancel" (Actors
     row 2). <sup>s</sup>

8. **The Author role without "Permit submission metadata edit."** {OPS}

   Given: an Author and the Preprint Server Manager, on a scratch
   preprint server whose Author role has "Permit submission metadata
   edit." unticked.

   - **A galley added in the submission wizard**: the Author starts a
     new submission; on the wizard's "Upload Files" step they press "Add
     File", give the galley the label "PDF", upload "preprint.pdf" (see
     *[Submission wizard](U21-submission-wizard.md)*, scenario 15) and
     submit (Settings bullet 4).
   - **The "Galleys" page after submitting**: the Author opens the
     preprint with "View" on My Submissions, then side menu "Preprint" ›
     the version › "Galleys": the row "PDF" is listed, there is no
     "Order" and no "Add galley", and the row's menu offers only "View"
     (Actors row 3; Rule 7; Settings bullet 4).
   - **Control**: the Preprint Server Manager opens the same page: it
     shows "Order" and "Add galley", and the "PDF" row's menu offers
     "Edit", "Change File", "More Information" and "Delete" (Actors
     row 2). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - the guard for OPS2 (issue report
    `docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md`):
    before posting, a Moderator whose assignment has "Permissions" unticked
    edits a galley, adds one, saves an order and deletes one, and each
    change holds after a reload (or, if the team rules the box binds,
    the page offers that Moderator "View" only) [report 2026-10-02]
  - the guard for OPS3 (issue report
    `docs/issues/U46-OPS3-author-galley-change-file-refused.md`): before
    posting, the Author offered the galleys sees "Change File" on a galley
    whose file they uploaded and not on one whose file the Preprint Server
    Manager uploaded [report 2026-10-02]
  - the guard for A7 (issue report
    `docs/issues/U46-A7-galley-format-moves-in-list-when-saved.md`): with no
    order ever saved, "Edit" › "Save" on the first of three galleys leaves
    the list and the public page in the order the galleys were added [report 2026-10-02]
  - the guard for A4 (issue report
    `docs/issues/U46-A4-OJS1-new-version-galley-shares-published-file.md`):
    after "Create New Version", "Change File" on the new version's galley
    leaves the published version's download unchanged, and deleting the
    published version's galley leaves the copy's file downloading [report 2026-10-02]
  - the guard for A5 (issue report
    `docs/issues/U46-A5-ordering-arrows-unnamed.md`): in ordering mode each
    galley row's up and down arrows carry names that say the direction and
    the galley [report 2026-10-02]
  - the guard for A1 (issue report
    `docs/issues/U46-A1-galley-edit-window-upload-heading.md`): a galley's
    "Edit" window is headed "Edit a Layout Galley", and "Change File" keeps
    "Upload a File Ready for Publication" [report 2026-10-02]
  - the guard for A6 (issue report
    `docs/issues/U46-A6-remote-galley-address-not-checked.md`): "Save" in a
    galley's window with "This galley will be available at a separate
    website." ticked and "www.example.org" in the address refuses the
    address, and a full "https://" address saves [report 2026-10-02]
  - the guard for A8 (issue report
    `docs/issues/U09-A11-static-page-refusal-repeated-after-save.md`):
    after two refused "URL Path" values in a galley's "Edit" window, the
    save of a good one shows no notice at the top right [report 2026-10-12]
  - a galley with a file made remote, then local again: in its "Edit",
    the box ticked with an address and "Save" open no upload wizard and
    leave the label plain text and the menu "Edit" and "Delete"; the box
    unticked and "Save" open none either and give back the label's link
    to the same file and the menu "Edit", "Change File", "More
    Information" and "Delete" (Rule 4b; Fields, "Name" and "More
    Actions") [upstream 2026-12-04]
- **Nothing new to test**:
  - a new galley's place in the list, before and after a saved order
    (Rule 8d)
  - the header "Close" straight after a refused "Save" in a galley's
    "Edit" window, which closes it without asking as "Create New
    Galley"'s does in scenario 1 (Rule 6a)
  - the unsaved-changes question on a switch to the "Identifiers" tab,
    which needs galley identifiers switched on (Rule 6a; Settings
    bullets 1 and 2)
  - the Production Editor, Designer, Indexer and Proofreader, offered
    what the Layout Editor of scenario 4 is, and a Guest Editor with
    "Permissions" unticked, offered what the Section Editor of scenario
    4 is (Actors row 2)
  - a Site Administrator whatever their role in the journal or preprint
    server, offered what the Journal Manager of scenario 1 is (Actors,
    opening paragraph; Actors row 2)
- **Register carries it**:
  - OPS2 (a Moderator without "Permissions" offered "Edit", "Add
    galley", "Save Order" and "Delete" that do not hold, while "Change
    File" works; Actors row 2; scenario 7 passes it)
  - OPS3 (the preprint's Author offered "Change File" on a galley whose
    file someone else uploaded; Actors row 2)
  - A6 (any text kept as the remote address; Fields, the galley window)
  - A1 (the "Edit" window headed as an upload; Rule 6)
  - A7 (an edit moving a galley to the end of the list before any order
    is saved; Rule 8e)
  - A8 (a refused "URL Path" coming back as a red notice at the next
    save, or on the next page when the window is closed instead; Rule 5;
    scenario 2 passes it)
  - A9 (on 3.5, the page's script failing at the header "Close" of
    "Create New Galley"; Rule 2a)
  - A5 (the ordering arrows unnamed for screen readers; Rule 8a)
  - A4 (a new version's copy sharing the published galley's file;
    Rule 11)
  - A4 and OJS1 (deleting the published version's galley after a new
    version copied it; Rule 11)
  - OJS2 (an HTML galley's copy for signed-out readers made by one
    crafted visit; Side effects, "What readers see")
  - OJS3 (a journal's HTML galley file replaced with "Change File",
    still old for readers who are not signed in; Rules 3, 10)
- **Owned by another feature**:
  - the roles the side menu does not offer the page (Actors row 1;
    *Workflow screen & stage access*, scenario 4)
  - the "Identifiers" tab of the galley's window (Actors row 5; Rule 6;
    *Identifiers*, scenarios 1 and 7)
  - a value typed on the "Identifiers" tab, then a switch to "Edit
    Metadata" or the header "Close" (Rule 6b; *Identifiers*, its
    register A17)
  - "Enable for Galleys" ticked (Settings bullet 1; *Identifiers*,
    scenario 1)
  - the "URN" plugin with "Galleys" ticked {OJS} (Settings bullet 2;
    *Identifiers*, scenarios 4 and 5)
  - the journal's Production notice (Side effects; *Production stage*,
    scenario 6)
  - the "Dependent Files" list of an HTML galley (Fields, the galley
    window; *Submission files*, scenario 5)
  - the galleys the Body Text's "Export" menu makes {OJS}, their
    "Generated from text editor" and "Revision N" marks in the list, and
    a new version's copy of them (Fields, "Name"; *[JATS & Body
    Text](U48-jats-and-body-text.md#export)*, its Rule 24 and Planned
    items; pkp/pkp-lib#13543)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-24), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A galley's "Edit" window is headed "Upload a File Ready for Publication", though it uploads nothing | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | Changing the file of a new version's galley replaces the file readers download from the published version | 🐞 | high · crash: server · crash: script | issues (claude), 2026-10-02 — re-verified |
| [A5](#a5) | The ordering arrows have no names for screen readers | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | A galley's separate-website box keeps an address typed without "https://", and readers' link lands on "404 Not Found" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Until an order is saved, editing a galley moves it to the end of the list | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | A good "Save" in the galley window shows an earlier refused "URL Path" as a red notice | 🐞 | low | issues (claude), 2026-10-12 — re-verified |
| [A9](#a9) | On 3.5, closing the "Create New Galley" or "Select an issue" window with its header "Close" logs a script error | 🐞 | low · crash: script | issues (claude), 2026-10-29 — re-verified |
| [OJS1](#ojs1) | Deleting a published galley that a new version copied fails with an error | 🐞 | high · crash: server · crash: script | issues (claude), 2026-10-02 — re-verified |
| [OJS2](#ojs2) | One crafted visit decides what an HTML galley shows every later signed-out reader for a day, including markup that runs on the journal's site | 🐞 | user-visible | — |
| [OPS2](#ops2) | Before posting, a Moderator without "Permissions" cannot edit, add, reorder or delete the galleys the page offers | 🐞 | medium | issues (claude), 2026-10-29 — re-verified |
| [OPS3](#ops3) | A preprint's Author is offered "Change File" on every galley and refused on files others uploaded | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OJS3](#ojs3) | A replaced HTML galley file reaches readers who are not signed in up to a day late | ❓ | user-visible | — |
| [OPS1](#ops1) | A preprint's Author manages the galleys while they may edit the preprint; a journal's Author never does | ✅ | — | issue report (claude), 2026-10-02 — rescoped to the Author |

### All apps

<a id="a1"></a>
**A1 — A galley's "Edit" window is headed "Upload a File Ready for Publication", though it uploads nothing** · 🐞 · low.
On a journal's or preprint server's "Galleys" page, a galley's "Edit"
opens a window headed "Upload a File Ready for Publication", the same
heading as the upload window that "Change File" opens. The window edits
the galley's label, language, address and URL Path and uploads nothing,
so the heading tells the editor they are in the wrong place. The older
galley list, which a preprint server's submission wizard still shows,
heads the same window "Edit a Layout Galley". Since: 2024-09-19 (the
rebuilt workflow's galley list) · Basis: probe, 2026-10-02.
<sup>f-a1</sup>

<a id="a4"></a>
**A4 — Changing the file of a new version's galley replaces the file readers download from the published version** · 🐞 · high · crash: server · crash: script.
After "Create New Version", the new version's galley opens the same
stored file as the published version's galley it was copied from. An
editor who uses "Change File" on the new version's galley, expecting to
prepare the next version, immediately replaces the file readers download
from the published version. Deleting the published version's galley
reaches the copy too. On a journal installed fresh since 3.3, the app
fails: a window titled "Error" opens, the galley is gone anyway, and the
new version's galley keeps a link that no longer downloads. On a journal
upgraded to 3.4 or later, and on a preprint server, the delete goes
through without a word and takes the new version's file with it. Nothing
on screen says the two versions share a file. An editor who knows can
delete the copied galley and add a new one with "Add galley", which
gives the new version a file of its own. Basis: probe, 2026-10-02.
<sup>f-a4</sup>

<a id="a5"></a>
**A5 — The ordering arrows are unnamed** · 🐞 · low.
In ordering mode each galley row shows an up and a down arrow that carry
no text and no label, so a screen reader announces two unnamed buttons
per row, with nothing to say which galley they move or in which
direction. The Contributors list's arrows read "Increase position of
{name}" and "Decrease position of {name}".
Basis: probe, 2026-10-02. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — A galley's separate-website box keeps an address typed without "https://", and readers' link lands on "404 Not Found"** · 🐞 · medium.
An editor adds a galley with "This galley will be available at a
separate website." ticked and types the address without "https://", such
as "www.example.org". "Save" keeps whatever is typed, with no message,
although the galley's field is meant to hold a web address. Once the
article or preprint is published, readers who press the galley's link
land on the journal's or server's own "404 Not Found" page instead of
the remote copy, and nobody on the editorial side is told. From 3.5 on,
an editor can correct the address in the published galley's "Edit"
window; on 3.4 and 3.3 that window is view-only once the item is
published, so the editor has to unpublish or create a new version first.
A press's publication format window, which has the same address box,
refuses such an address before saving. Basis: probe, 2026-10-02.
<sup>f-a6</sup>

<a id="a7"></a>
**A7 — An edit moves a galley to the end of the list** · 🐞 · medium.
An editor who has never pressed "Save Order" expects the "Galleys" list
to keep its order when a galley is edited. Instead "Edit" › "Save" moves
the edited galley to the end: Alpha, Beta, Gamma become Beta, Gamma,
Alpha1 once Alpha's label is changed. The same looseness puts a new
galley at the end of the list or at the top (Rule 8d). Once an order is
saved, an edit keeps the galley's place.
Basis: probe, 2026-10-02. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — A good "Save" in the galley window shows an earlier refused "URL Path" as a red notice** · 🐞 · low.
A "Save" in a galley's "Edit" window that is refused for its "URL Path"
shows the reason under the box, as it should, and nothing at the top
right. Once the editor corrects the path and saves, the window closes
and the galley is saved, but a red notice at the top right now repeats
the earlier refusal ("The URL path can not be a number."), as if this
save had failed. Each refused "Save" leaves a notice of its own, and all
of them show together after the good save. If the editor leaves the
window after a refusal instead, with "Cancel" or the header "Close", the
notice shows once on the next page that loads, such as the dashboard.
"Create New Galley" does the same, its notice showing over the upload
wizard that opens. Nothing is stored wrong. Expected: the reason shows
when the "Save" is refused, and a save that succeeds shows no error. The
fault and its fix are the static page window's
([→ Custom pages & blocks, A11](U09-custom-pages-and-blocks.md#a11)).
Basis: probe, 2026-10-09. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — On 3.5, closing the "Create New Galley" or "Select an issue" window with its header "Close" logs a script error** · 🐞 · low · crash: script.
On 3.5, an editor who opens "Add galley" on a journal's or preprint
server's "Galleys" page and leaves the "Create New Galley" window by its
header "Close" gets an uncaught JavaScript error in the browser's
console, whether or not anything was typed. On a journal, the same
happens when the "Select an issue to schedule for publication" window is
left by its header "Close", opened from "Schedule For Publication" or
from "Assign to Issue".
The page keeps working and nothing is lost: the window closes, nothing
is saved, and the window opens again at once. "Create New Galley"'s own
"Cancel" closes it without the error.
Basis: probe, 2026-10-29; issue report walk, 2026-10-29. <sup>f-a9</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — Deleting a published galley that a new version copied fails** · 🐞 · high · crash: server · crash: script.
After "Create New Version", an editor who deletes the published
version's galley ("Delete" › "OK") expects the row to go. The app fails
instead: a window titled "Error" reads "An unexpected error has
occurred. Please reload the page and try again." The galley is gone from
the published version anyway, and readers lose its link. The new
version's copy keeps its label as a link, and pressing it opens a "404
Not Found" page instead of downloading the file (on 3.5 a server error).
This is a journal installed fresh; on a journal upgraded to 3.4 or
later, as on a preprint server, the delete goes through without a word
and takes the copy's file with it ([A4](#a4)). A published galley that
no version copied, and the copy itself, delete cleanly.
Basis: probe, 2026-10-02. <sup>f-ojs1</sup>

<a id="ojs2"></a>
**OJS2 — One crafted visit decides what an HTML galley shows every later signed-out reader for a day, including markup that runs on the journal's site** · 🐞 · user-visible.
Signed-out readers of a published HTML galley are served a copy the
journal keeps for a day, made at the first signed-out visit. Where the
configuration file's list of allowed host names is empty, that visit
can be crafted: sent by hand, its host header names another site. That
host value goes unescaped into the copy's image and file addresses, so
later signed-out readers that day get images from that site, or markup
carried in the value running in the article page's galley frame on the
journal's own site. Signed-in visitors always get the galley fresh, so
the editorial side does not see it; "Change File" does not clear the
copy. The test install, like any the installer set up, lists its own
host there and refuses another with a bare page reading "Server host
not allowed"; the list is empty where the file came from the app's
template or an older version. Expected: every reader gets the galley
as the journal published it. Security: unreleased.
Since: 2026-07-13 · Basis: probe, 2026-10-13. <sup>f-ojs2</sup>
Report: paused — written and read 2026-10-15, held for the maintainer's call on one paragraph before it is published (2026-10-15)

<a id="ojs3"></a>
**OJS3 — A replaced HTML galley file reaches readers who are not signed in up to a day late** · ❓ · user-visible.
On a journal, the first visit to a published HTML galley by a reader
who is not signed in stores the page that reader got, and every later
reader who is not signed in gets that stored page for the next 24
hours. "Change File" does not replace it. After an editor replaces the
file, signed-in visitors (editors and readers alike) see the new file
at once, while everyone else keeps seeing the old one until 24 hours
after that first visit. A galley nobody had read signed out shows the
new file at once. Administration › "Delete Data Caches" (Site
Administrator) ends the stored page; the button is always on the
Administration page, though its description presents it as a tool for
development. Expected: a replaced file
reaches every reader at once, as every other change on the "Galleys"
page does (Rule 10). A preprint server serves the new file at once.
Question: should a replaced galley file reach every reader at once?
Lean: yes; the page is stored for speed, but nothing on the
"Galleys" page clears it, so a corrected galley reaches most readers
only the next day.
Since: 2026-07-13 · Basis: probe, 2026-10-15. <sup>f-ojs3</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint's Author manages the galleys while they may edit the preprint** · ✅ · intended divergence.
On a preprint server the galleys are the Author's to manage while they
may edit the preprint (before posting, with "Permissions" ticked on
their assignment); otherwise they get "View" only (Actors row 3). On a
journal the galleys are production work: the Author never changes them,
and every role that reaches the "Galleys" page may, whatever its
"Permissions" box. Intended: the preprint server has no layout staff,
and its Author was given the galleys deliberately. The Moderator is not
part of this difference. The development team's stated rule for the
page is that the Preprint Server Manager and the Moderators may change
the galleys at any time, as a journal's editorial roles do. A Moderator
held back by an unticked "Permissions" box before posting is therefore
the defect in [OPS2](#ops2), not an intended rule.
Since: 2026-07-27 (the Author's offer) · Basis: commit, 2026-09-24.
Re-checked: issue report (claude), 2026-10-02 — rescoped (the
Moderator's half, once read as intended, moved to OPS2). <sup>f-ops1</sup>

<a id="ops2"></a>
**OPS2 — Before posting, a Moderator without "Permissions" cannot edit, add, reorder or delete the galleys the page offers** · 🐞 · medium.
On a preprint server, a Moderator whose assignment on the preprint has
"Permissions" unticked (the box that allows changes to the
publication) is offered the whole "Galleys" page before the preprint is
posted: "Add galley", "Order", and "Edit", "Change File", "More
Information" and "Delete" on each galley. Four of them fail. "Edit"
opens the galley's window with every field and "Save" greyed out. A new
galley's "Save" greys the "Create New Galley" window out, shows no
message and adds nothing; at the next page load a notice reads "This
galley can not be edited because it has already been published." "Save
Order" puts the old order back at once, with no message. "Delete" shows
"An unexpected error has occurred. Please reload the page and try
again." and the galley stays.
"Change File" works for the same Moderator, and once the preprint is
posted everything on the page does.
Basis: probe, 2026-10-02; issue report refresh walk, 2026-10-29.
<sup>f-ops2</sup>

<a id="ops3"></a>
**OPS3 — A preprint's Author is offered "Change File" on every galley and refused on files others uploaded** · 🐞 · low.
On a preprint server, the Author who may edit their preprint (their
assignment has "Permissions" ticked, as installed, and the preprint is
not yet posted) is offered "Change File" on every galley. On a galley
whose file someone else uploaded (the Preprint Server Manager, a
Moderator), it opens "Upload a File Ready for Publication" showing only
"The current role does not have access to this operation.", and the
galley keeps its old file. On a galley whose file the Author uploaded,
"Change File" works. Nothing is lost, and the galley's file can still be
replaced another way. Basis: probe, 2026-10-02. <sup>f-ops3</sup>

### Retired

<a id="a2"></a>
**A2 — "Close" drops unsaved changes without asking** · ✅ · retired. Overturned: not a bug.

<a id="a3"></a>
**A3 — An editor saving a galley at a separate website is asked for a file and offered "Change File"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12226).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-09-24 at the checkouts' tips: ojs `71bb244152`, ops
`07141ae4df`, omp `a36551804`, each on lib/pkp `25182919bf` and
ui-library `1afd40a9`. The ui-library's `managers/GalleyManager/` is one
shared copy; the server side is two app-side copies (OJS
`controllers/grid/articleGalleys/`, OPS `controllers/grid/preprintGalleys/`),
diffed line by line: they differ only where notes b, c, e and f say.
Every claim was then driven on 2026-09-24 on scratch journals and
preprint servers, as the roles each note names, with a scratch press as
the control for OMP's absence; notes q1 to q19 held the author's open
questions before the drive and now record what the screens showed.

<a id="fn-a"></a>
**a** — The page: `workflowConfigEditorialOJS.js` and
`workflowConfigAuthorOJS.js` `PublicationConfig.galleys` mount
`GalleyManager` with `canCurrentUserEditPublication:
permissions.canEditPublication` (the publication's
`canCurrentUserChangeMetadata`); OPS inherits both through
`useWorkflowConfigOPS()`'s `deepMerge` and overrides neither. The menu
item `galleys` (`submission.layout.galleys` "Galleys") is pushed by
`useWorkflowNavigationConfig{OJS,OPS}.js` under `canAccessProduction` in
the editorial view and unconditionally in the author view; OMP's
navigation has no `galleys` item (its `WorkflowPageOMP.vue` imports the
component but no OMP config mounts it; U36's probe of 2026-09-23 saw
"Publication Formats" and no "Galleys" on a press). "More Information":
`useGalleyManagerConfig.getItemActions()` adds `galleyMoreInfo` only when
`galley.submissionFileId` is set and the action is permitted; the Author's
action lists never include it. The window is
`FileInformationCenterHandler::viewInformationCenter` at the Production
stage, titled `informationCenter.informationCenter` + ": " + the label.
On `stable-3_5_0` the row menu has no "More Information": read
2026-11-05 on PKP's default test dataset as the manager `dbarnes`, two
runs, OJS submission 17 and OPS preprint 1, a galley with a file offered
"Edit", "Change File" and "Delete", while `main` offered "More
Information" as well in the same runs (3.5's `GalleyManager` has no
`galleyMoreInfo` action; kept check
`shared/playwright/checks/U45/I05A/i05a.js`, `PART=u46`).

<a id="fn-b"></a>
**b** — Journal gate. Client: `getGalleyManagerConfiguration()` gives
`ROLE_ID_SUB_EDITOR`, `ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN` and
`ROLE_ID_ASSISTANT` every action but `galleyView`, and `ROLE_ID_AUTHOR`
`galleyList` alone outside OPS; `getManagerConfig()` keeps an action when
`hasCurrentUserAtLeastOneAssignedRoleInStage(submission, PRODUCTION,
roles)` (the stage's `currentUserAssignedRoles`, which carries a manager's
role unassigned). Server: `ArticleGalleyGridHandler` grants the edit
operations to the same four roles and never to `ROLE_ID_AUTHOR`;
`canEdit()` is `canUserAccessStage(PRODUCTION)`, with no publication
status and no metadata permission in it, so every role that passes
`WorkflowStageAccessPolicy(PRODUCTION)` gets an editable form. OJS roles
whose default stage set includes Production (`registry/userGroups.xml`):
Editor, Production Editor, Section Editor, Guest Editor (manager or
sub-editor level), Designer, Indexer, Layout Editor, Proofreader
(assistant level). U44's drive of 2026-09-24 saw an assigned Section
Editor save a galley's "Identifiers" tab with "Permissions" unticked.
Site Administrator: live-probed 2026-09-24 on OJS and OPS, `admin`
whose only role in the context was Copyeditor (OJS) or Editorial Board
Member (OPS), the manager role removed on screen, got "Order", "Add
galley" and the full row menu; "Edit" › "Save" held and "Add galley" ›
"Save" reached the upload wizard, on OPS before and after posting.

<a id="fn-c"></a>
**c** — Preprint server gate. Client: `getAuthorActions()` returns, on
OPS, every action but "More Information" and "View" when
`canCurrentUserEditPublication`, else `galleyList` + `galleyView`
(ui-library `e26e36b6`, 2026-07-27, pkp/pkp-lib#13039); the editorial
roles get the journal's set whatever their assignment. Server:
`PreprintGalleyGridHandler` grants every operation to
`ROLE_ID_MANAGER`, `ROLE_ID_SUB_EDITOR`, `ROLE_ID_ASSISTANT` and
`ROLE_ID_AUTHOR`; its `canEdit()` is true for a site administrator,
then, on a published version, only for a manager or sub-editor, then
for a submission not yet submitted, then when
`Repo::submission()->canEditPublication()` holds. OPS's Author group has
`permitMetadataEdit="true"` and its Moderator (sub-editor) group too
(`registry/userGroups.xml`); OPS has no assistant group with a stage.
`canEdit()` feeds `editGalleyTab`/`updateGalley` (the form's
`$isEditable`), `initFeatures()` (ordering) and, since
pkp/pkp-lib#13637 (OPS `ff72e607ef`, 3.5 `ef55e33bcd`, 2026-10-27),
`deleteGalley` and `clearPubId`; not `addGalley`'s form. The refused
delete was live-probed 2026-10-29 (note f-ops2). U44's drive of
2026-09-24 saw a Moderator with "Permissions" unticked get the
"Identifiers" tab read-only before posting, and the Author's row menu read "View" after posting.

<a id="fn-d"></a>
**d** — `GalleyManager.vue` (`PkpTable`, label
`submission.layout.galleys` "Galleys"; top controls
`GalleyManagerSortButton`, bottom controls `GalleyManagerActionButton`
`grid.action.addGalley` "Add galley"); columns from
`useGalleyManagerConfig.getColumns()`: `common.name` "Name"
(`GalleyManagerCellName.vue`: `FileTypeIcon` by
`galley.file.documentType`, the label in an `<a target="_blank">` to
`galley.file.url` when present, plain text otherwise), `common.language`
"Language" (`GalleyManagerCellLanguage.vue`:
`submission.metadataLocales[galley.locale]`), and a screen-reader-only
`common.moreActions` "More Actions" column whose `DropdownActions`
renders only when `itemActions.length`. Empty body: `TableBody.vue`
`grid.noItems` "No Items". scenarios.md's parity note of 2026-09-23: a
galley row reads "<label> <language>". At the PR head `6811f1fdca` of
pkp/ui-library#1076 (pkp/pkp-lib#12226, with pkp/ojs#6191), before its
merge, the cell gives a galley with a `urlRemote` no `documentType`
(the icon of a galley without a file) and no link, whatever `file` it
keeps, and hides its `galley.generatedFrom` badges ("Generated from
text editor", "Revision N"); `useGalleyManagerConfig.getItemActions()`
leaves "More Information" off it, as "Change File" (note e). The
badges' case is read in the code, not driven: the Body Text's "Export"
never updates a remote galley (`lib/pkp/classes/bodyText/Repository.php`
matches only a galley without `urlRemote`, so it makes a new one), so
a remote galley carries them only when one the export made is switched
to remote in "Edit".

<a id="fn-e"></a>
**e** — Adding: `galleyManagerStore.galleyAdd()` →
`useGalleyManagerActions.galleyAdd()` opens the legacy `addGalley`
operation titled `submission.layout.newGalley` "Create New Galley"; on
close, `openUploadWizardIfNeeded()` reads `closeData.dataChanged[0]`
(the id that `updateGalley` returns through
`DAO::getDataChangedEvent($galley->getId())`), fetches the
publication's galleys and, for a galley with neither `urlRemote` nor
`submissionFileId`, calls `galleyChangeFile()`, which opens
`FileUploadWizardHandler::startWizard` titled `submission.upload.proof`
"Upload a File Ready for Publication" with `fileStage` proof, the galley
as association, and `revisedFileId` + `revisionOnly` only when the galley
already has a `submissionFileId`; otherwise the wizard's
`SubmissionFilesUploadForm` requires a component
(`submission.upload.noGenre` "Missing or invalid component!"). The
wizard's close runs `triggerDataChange()`, reloading the list. The
galley row is inserted by the form's `execute()` before the wizard
opens. The check on `urlRemote` and the file is the legacy grid's
`fetchRow()` check, restored by pkp/ui-library#1072
(pkp/pkp-lib#12226), read at the PR head `6f38a30f0d` before its merge;
before it, any `dataChanged[0]` opened the wizard. The same PR has
`useGalleyManagerConfig.getItemActions()` leave "Change File" off a
galley with a `urlRemote`. OPS's legacy
grid titles the same operation `common.addFile` "Add File" (the
submission wizard's list); the workflow page uses the ui-library's
"Add galley" / "Create New Galley" on both apps.

<a id="fn-f"></a>
**f** — The form: `ArticleGalleyForm` / `PreprintGalleyForm` and
`articleGalleyForm.tpl` / `preprintGalleyForm.tpl` (identical but for
ids): `submission.layout.galleyLabel` "Galley Label" (required, help
`submission.layout.galleyLabelInstructions`), `common.language`
"Language" (select from the context's
`getSupportedSubmissionLocaleNames()` + the submission's
`getPublicationLanguageNames()` + the galley's own, sorted by locale
code, preselected `$locale|default:$formLocale`; live-probed 2026-09-24,
note q11: a new galley preselects the context's primary language,
whatever the submission's language, in the English and the French
interface alike), the checkbox
`submission.layout.galley.remotelyHostedContent` "This galley will be
available at a separate website." with `submission.layout.galley.remoteURL`
"URL of remotely-hosted content", `publication.urlPath` "URL Path" (help
`publication.urlPath.description`), the dependent-files grid when
`Repo::submissionFile()->supportsDependentFiles()` holds for the galley's
file, and `fbvFormButtons` "Save"/"Cancel" with `submitDisabled` and
`hideCancel` both bound to `$formDisabled`. The toggling is
`RepresentationFormHandler.js` (`toggleRemote_()` empties `urlPath` on
tick and `urlRemote` on untick; `#remote` shown only for a remote galley
on load). Server checks: label required (OJS message
`editor.issues.galleyLabelRequired` "An issue galley label is
required."; OPS `editor.submissions.galleyLabelRequired`, a key with no
English text), a locale among the submission's publication languages,
CSRF; the template marks the label `required`, so the client check
("This field is required.") fires first. `urlRemote` gets no check in
the form; the schema's `url` rule (`schemas/galley.json`) is applied only
by the API. The tab handler's changed-data check (`form.dataHasChanged`)
runs on a tab switch; the header "Close" asks the same question
(note h).

<a id="fn-g"></a>
**g** — `ArticleGalleyForm::validate()` (OPS copy identical): digits only
→ `publication.urlPath.numberInvalid` "The URL path can not be a
number."; `Repo::galley()->getByUrlPath($path, $publication)` finding
another galley of the same publication →
`publication.urlPath.duplicate` "The URL path has already been used and
can not be used again."; the regex `^[a-zA-Z0-9]+([.\-_][a-zA-Z0-9]+)*$`
→ `validator.alpha_dash_period` "This may only contain letters, numbers,
dashes, underscores and periods.". A refused save re-renders the form
with the field error in place of the box's help line; no notice shows
while the window is open (live-probed 2026-09-24, note q10). The
refusal is also stored for the user as a form-error notification
(`Form::validate()`), which the page fetches and shows as a red notice
at the next successful save or page load, because
`AjaxFormHandler.handleResponse()` fires `notifyUser` from the form it
has just replaced and `articleGalleyForm.tpl` / `preprintGalleyForm.tpl`
has no in-place message box (note f-a8). Live-probed 2026-10-09 (Rule
5), OJS and OPS, two runs each: "123", "a/b" and a path another galley
of the version had were each refused with the message under the box and
no notice and no notification request while the window stayed open;
after a refusal, "Cancel" and a reload, the reopened "URL Path" was
empty.

<a id="fn-h"></a>
**h** — Editing: `galleyEdit()` opens the legacy `editGalley` operation
titled `submission.upload.proof`; `editGalley()` renders
`editFormat.tpl`, a tab set with `grid.action.editMetadata` "Edit
Metadata" (`editGalleyTab`) and, when `enableIdentifiers` (publisher IDs
on for `galley`, or a pub-id plugin with
`isObjectTypeEnabled('Representation')`), `submission.identifiers`
"Identifiers". `updateGalley()` answers with a data-changed event; the
list reloads through `triggerDataChange()`; no notification is sent.
Since pkp/ui-library#1072 (pkp/pkp-lib#12226) the "Edit" window's close
runs the same `openUploadWizardIfNeeded()` as "Add galley" (note e);
"View" does not. Driven 2026-12-03 (Rules 2b, 6c), OJS and OPS
`main` with `lib/ui-library` at the PR head `6f38a30f0d`, before its
merge, on PKP's default dataset as `dbarnes`, kept check
`shared/playwright/checks/sync/ui-library-1072/edit.js`: a galley added
without a file and left so, renamed "Bare renamed" in "Edit" › "Save",
got the wizard at "1. Upload File" (tabs "1. Upload File", "2. Review
Details", "3. Confirm"), and after its "Cancel" the list read "Bare
renamed"; a remote galley saved unchanged, and a galley with a file
saved and renamed "PDF renamed", got no wizard and the list showed the
new label. At `main`'s ui-library `c72c154f` (OJS) the renamed galley
without a file got no wizard.
Live-probed 2026-09-24 (Rules 2a, 6a), OJS and OPS: after a typed
label, or the remote box ticked, the header "Close" asked the same
question as a tab switch, in "Edit" and in "Create New Galley"; "OK"
closed the window with nothing sent and the old label kept. The form's
"Cancel" closed without asking and sent nothing. Rule 6's "Save"
showed the new label ("PDF2") and language ("French (Canada)") at once,
with no notice 3 seconds later; no "Save" had been refused before it
(after one, note f-a8). Live-probed 2026-10-09 (Rule 6's "Save"; Rule
6a's last sentence), OJS and OPS: an "Edit" saved with the path "ctl1" and no refusal before it
showed no notice, at the save and after a reload (two runs each). After
"123" was refused in "Edit", the header "Close" closed the window with
no question, the box still reading "123" (OJS three runs, OPS two);
control, two runs each: a path typed and not saved, the header "Close"
asked the question and "OK" closed the window. A field changed
again after the refusal, then "Close", was not driven. Live-probed
2026-10-29 (Rules 2a, 6a), OJS and OPS, `main` and `stable-3_5_0`, two
runs each, on the dataset's submission 5 (OJS: `dbarnes` Editor,
`dbuskins` Section Editor, `gcox` Layout Editor) and 1 (OPS: `dbarnes`
Preprint Server Manager, `dbuskins` Moderator with "Permissions"
ticked): in "Create New Galley", "Close" with nothing changed closed
the window without asking; after "Galley Label" was changed it asked
the question and "OK" closed it; "Cancel" with a typed label closed it
without asking; nothing was added each time. "Galley Label" "cc29e
refused" with "URL Path" "123" › "Save" was refused under the box with
"The URL path can not be a number."; the header "Close" then closed the
window at once with no question, both boxes still filled, and the
reload showed that refusal as a red notice ([A8](#a8)). Live-probed
2026-10-09 (Rule 6b; Identifiers A17), OJS and OPS, `main` and
`stable-3_5_0`, two runs or more each, as the manager of a scratch
journal and preprint server on the galley "PDF" of an unpublished
submission: with a Publisher ID (OJS, OPS) or a URN suffix (OJS) typed
on "Identifiers" and not saved, the header "Close" raised no question
and the reopened tab's box was empty; a switch to "Edit Metadata"
raised the question, and so did "Close" after a changed galley label.

<a id="fn-i"></a>
**i** — `galleyView()` opens the same `editGalley` operation titled
`submission.layout.viewGalley` "View Galley" (the app's locale); the
form arrives with `$formDisabled` true because `canEdit()` is false,
which greys every field and "Save" and hides "Cancel", and a forced save
is refused with `galley.cantEditPublished` "This galley can not be
edited because it has already been published.".

<a id="fn-j"></a>
**j** — `GalleyManagerSortButton.vue`: `grid.action.order` "Order" /
`grid.action.saveOrdering` "Save Order", shown by `getTopItems()` when
the action is permitted and `galleys.value.length`;
`GalleyManagerCellActions.vue` swaps the row's `DropdownActions` for
`TableCellOrder` (two icon-only `<button>`s, `ChevronUp` /
`ChevronDown`, no text or aria-label) while `sortingEnabled`;
`useOrdering()` works on a copy, `moveUp()`/`moveDown()` stop at the
ends, `saveSorting()` posts the id list to the legacy `saveSequence`
and leaves ordering mode; its `cancelSorting()` is not wired to any
control. The server stores the order through `OrderGridItemsFeature`,
which `initFeatures()` adds only when `canEdit()`; without it
`saveSequence` answers success and stores nothing. The list is read
with `Collector::getMany()` ordered by `seq` alone. Every new galley,
seeded or added on screen, is stored at position 0 (read in the database
on 2026-09-24), and a saved order numbers the galleys from 0, so
galleys sharing a position come in whatever order the database returns
(Rules 8d, 8e).

<a id="fn-k"></a>
**k** — `galleyDelete()`: `openDialog` titled `common.delete` "Delete",
message `common.confirmDelete`, actions `common.ok` "OK" (warnable) and
`common.cancel` "Cancel"; "OK" posts `deleteGalley`, which checks the
CSRF token (on a preprint server also `canEdit()`, note c), calls `Repo::galley()->delete()` (deleting every
submission file associated with the galley, whose own deletion takes its
dependent files), deletes the galley's notifications and, on a journal
in Copyediting or Production, updates the production notices.

<a id="fn-l"></a>
**l** — ui-library `2a64c475` (2025-05-28, pkp/pkp-lib#10263 "Relax
editing metadata on published/posted materials") removed
`actionsRequiresUnpublishedState` (add, change file, delete, sort
withheld on a published version); OJS `canEdit()` ignores the status;
OPS `canEdit()` narrows a published version to managers, sub-editors and
the site administrator. Seen in passing on 2026-09-23 on OJS and OPS: a
published (posted) version's galley menu still offered "Edit", "Change
File", "More Information" and "Delete", and the "Edit" window kept its
fields and "Save" enabled.

<a id="fn-m"></a>
**m** — OJS and OPS `classes/publication/Repository::version()` clone
each galley with a new id and publication id and keep
`submissionFileId` (clearing `doiId` only for a major version with DOI
versioning on); lib/pkp `Repository::version()` copies the JATS file
(`versionSubmissionFile()`) and the media files as new submission files,
not the galley files. `SubmissionFilesUploadForm::execute()` revises by
editing the same submission-file row (`fileId`, name, uploader), so both
galleys serve the new file; `Repo::galley()->delete()` deletes files by
`assocId` = the galley's id, which the copy's file row carries only for
the original galley.

<a id="fn-n"></a>
**n** — The grid's `WorkflowStageAccessPolicy` asks for access to the
Production stage, not for the submission to be there; the page itself
follows the side menu's rules (note a). The notice update in `deleteGalley()`
and `updateGalley()` runs only when the submission sits in Copyediting
or Production.

<a id="fn-o"></a>
**o** — No `Mail::send`, `SubmissionLog` or `EventLog` call in either
grid handler or form; `DAO::getDataChangedEvent()` carries no
notification. Notices: `NOTIFICATION_TYPE_ASSIGN_PRODUCTIONUSER` and
`NOTIFICATION_TYPE_AWAITING_REPRESENTATIONS` (OJS), the latter alone
(OPS, which shows no notice box). DOIs: `Repository::publish()` mints a
galley DOI through `Repo::doi()->mintGalleyDoi()` for each galley
without one when galley DOIs are enabled.

<a id="fn-p"></a>
**p** — Reader side (not this spec's screen): `ArticleHandler` /
`PreprintHandler` split a published version's galleys into primary and
supplementary by the file's component, skip a galley with neither a
file nor `urlRemote`, and redirect a remote galley's view and download
to `urlRemote` before any file is read; `frontend/objects/galley_link.tpl`
builds the address from `Galley::getBestGalleyId()` (the URL Path when
set, else the id) and the text from `getGalleyLabel()`, which appends
" ({language name})" when the galley's locale differs from the page's.

<a id="fn-q"></a>
**q** — Settings. Bullet 1: each app's `MetadataSettingsForm`
`enablePublisherId` value `galley` (U44's Settings). Bullet 2: the URN
plugin's `isObjectTypeEnabled('Representation')`, `enableRepresentationURN`
(OJS and OMP only; OPS has no `plugins/pubIds`). Bullet 3:
`PKPContextService::add()` sets `supportedSubmissionLocales` to the
default submission locale when none is given; the form's language list
reads it (note f). Bullet 4: the role's `permitMetadataEdit`, copied
into each new stage assignment as `canChangeMetadata` (U40's edit gate).

<a id="fn-s"></a>
**s** — Scenario seeding. Scenarios 1, 5 and 6 run on the seeded
journal, press and preprint server (`publicknowledge`, primary language
English) with ready accounts, passwords as users.md gives them:
`manager.maya` (scenarios 1 and 5, and scenario 6's control) and
`author.alex` (scenario 6, the submitter; the seeded preprint server
keeps the Author role's "Permit submission metadata edit." ticked, as
installed). Scenarios 2, 3, 4, 7 and 8 run on their own scratch context
from `POST scenarios/context`, with throwaway `users[]` (password: the
username twice): `manager` and `author` everywhere, plus `layoutEditor`
and `sectionEditor` (scenario 4, OJS) and `sectionEditor`, the
Moderator (scenario 7, OPS). Scenarios 2 and 3 seed
`context.supportedSubmissionLocales: ['en', 'fr_CA']` (Settings
bullet 3); scenario 8 seeds `roles: {author: {permitMetadataEdit:
false}}` (Settings bullet 4). Scratch submissions come from `POST
scenarios/submission`: galleys from `galleys[]`, each `{label, locale,
file}` or `{label, locale, urlRemote}`, `file` the app's fixture
(`article.pdf`, `article.html` on OJS; `preprint.pdf`, `preprint.html`
on OPS), scenario 3's "HTML" with `locale: 'fr_CA'` and "Remote" with
`urlRemote: 'https://example.org/paper'`; a published or posted version
from `published: true`; the stage from `decisions` (scenario 1 on OJS
`['sendExternalReview']`, scenario 4 `['sendExternalReview', 'accept',
'sendToProduction']`; scenario 2 seeds none); assignments from
`participants[]` with `canChangeMetadata` (`false` for scenario 4's
Section Editor and for scenario 7's second and third preprints). Each
seeded galley's file is uploaded as `admin`, so the Author's "Change
File" in scenario 6 runs on the galley the Author adds on screen (OPS3),
and seeded galleys all share one position, so no scenario reads a list's
order before an order is saved (A7). No key sets a galley's URL Path
(typed on screen) or makes a second version: scenario 3 uses "Create New
Version". Scenario 5's monograph is a scratch submission of the seeded
press, which has none; `galleys` on OMP is refused ("OMP has
publication formats, not galleys"). The replacement file is the fixture
`replacement.pdf`. Mail is read in the mail catcher (Mailpit,
`http://127.0.0.1:8025`), scoped by the scratch context's addresses; a
seeded submission's own emails never reach it. In the scenarios
{number} is the submission's number and {username} the signed-in
account's username.

<a id="fn-q1"></a>
**q1** — Live-probed 2026-09-24 (Actors rows 2–3; Fields, Name), OJS:
the Author's "Galleys" page, empty or filled, had no "Order", no "Add
galley" and no row button, also on a journal whose Author role had
"Permit submission metadata edit." ticked. Pressing the "PDF" label
downloaded the file and left an empty new tab, for the Author as for the
Journal Manager (OJS and OPS); nothing refused it.

<a id="fn-q2"></a>
**q2** — Live-probed 2026-09-24 (Actors row 2), OJS: the Journal
Manager, the unassigned Editor, the assigned Production Editor, Section
Editor and Guest Editor (both with "Permissions" unticked), Layout
Editor, Designer, Indexer, Proofreader and `admin` each got "Order",
"Add galley" and the row menu "Edit", "Change File", "More Information",
"Delete" ("Edit", "Change File", "Delete" on a remote galley; "Edit",
"Delete" since pkp/pkp-lib#12226, note q8), and each
one's "Edit" › "Save" held after a reload. The Section Editor, the
Layout Editor and the Production Editor also added a galley with a file,
saved an order, changed a file and deleted a galley; each held after a
reload. An assigned Copyeditor, whose role has no Production stage, got
no "Galleys" in the side menu.

<a id="fn-q3"></a>
**q3** — Live-probed 2026-09-24 (Actors row 2; Rule 7; OPS2), OPS, in
four runs across two sessions: a Moderator with "Permissions" unticked
on an unposted preprint was offered "Order", "Add galley" and "Edit",
"Change File", "More Information", "Delete". "Edit" opened "Upload a
File Ready for Publication" with every field and "Save" greyed and no
"Cancel". "Add galley" › "HTML2" › "Save" sent one save, then showed the
window with every control greyed and no message; no galley was added.
"Order" › down arrow › "Save Order" put the old order back at once and
after a reload. "Change File" with `replacement.pdf` › "Complete" served
the new file; "Delete" › "OK" removed the row. Once the preprint was
posted, the same Moderator's "Edit" › "Save" stored "PDF posted" and the
whole set held. Control: a Moderator with "Permissions" ticked had the
whole set before posting.

<a id="fn-q4"></a>
**q4** — Live-probed 2026-09-24 (Actors row 3; Rule 7), OPS: after
posting, and before posting with the Author role's permission unticked,
the Author's page had no "Order" and no "Add galley", and the row menu
read "View" alone. "View" opened "View Galley" with every field greyed,
"Save" greyed and no "Cancel", and only the "Edit Metadata" tab at the
install defaults; with "Enable for Galleys" ticked, its "Identifiers"
tab was read-only too, with its "Save" greyed.

<a id="fn-q5"></a>
**q5** — Live-probed 2026-09-24 (Fields, the "Galleys" page), OJS and
OPS: the heading read "Publication: Galleys" / "Preprint: Galleys"
(shown in capitals), above one table captioned "Galleys". With no galley
the table read "No Items", "Order" was absent and "Add galley" present,
for every editorial role and for the preprint's Author before posting;
the journal's Author got neither button.

<a id="fn-q6"></a>
**q6** — Live-probed 2026-09-24 (Rule 2; Fields), OJS and OPS: "Create
New Galley" showed the Galley Label (with its help and asterisk),
Language, the remote box and URL Path. "Save" with the label empty
showed "This field is required." under the box and sent nothing. "PDF" ›
"Save" opened "Upload a File Ready for Publication" (steps "1. Upload
File", "2. Review Details", "3. Confirm"), step 1 asking "Select article
component" (OJS) or "Select preprint component" (OPS). After "Complete"
the row read "PDF | English", its label a link serving the file, with
the menu "Edit", "Change File", "More Information", "Delete".

<a id="fn-q7"></a>
**q7** — Live-probed 2026-09-24 (Rule 2b), OJS and OPS: closing the
upload wizard with its header "Close", or with its "Cancel", before
uploading left an "Unfinished" row with a plain-text label and the menu
"Edit", "Change File", "Delete". "Change File" on it opened step 1 with
the component list.

<a id="fn-q8"></a>
**q8** — Live-probed 2026-09-24 (Rule 4), OJS and OPS: ticking
the box hid "URL Path" and emptied it, "Edit" showed the box ticked and
the address, and once published the reader's "Remote" link redirected
to https://example.org/paper. Driven 2026-12-03 (Rules 4, 4a), OJS and
OPS `main` with `lib/ui-library` at the PR head `6f38a30f0d`
(pkp/ui-library#1072, pkp/pkp-lib#12226), before its merge, on PKP's
default dataset as `dbarnes` (OJS submission 5, OPS preprint 1; kept
check `shared/playwright/checks/sync/ui-library-1072/edit.js`, and A3's
report walk, deleted with the report on 2026-12-04 and kept in git): "Create
New Galley" with the box ticked and an address › "Save" closed with no
window after it, the galley stored with its address and no file; the
row's label was plain text and its menu read "Edit", "Delete". On OPS
the preprint, then posted, listed the remote galley, whose link
answered a redirect (302) to the address. A galley with a file added
the same way still got the upload wizard, and its row kept "Change
File" and "More Information". "Edit" on a remote galley › "Save" with
the box still ticked opened no wizard; with the box unticked it opened
the wizard at "1. Upload File", the stored address was emptied, and
after the wizard's "Cancel" the menu read "Edit", "Change File",
"Delete". The same checks at `main`'s ui-library `c72c154f`, before
the change (OJS), opened the wizard after the remote "Save", offered
"Change File" on the remote row, and opened no wizard after the
remote galley was made local. Driven 2026-12-04 (Rule 4b; Fields,
"Name" and "More Actions"), OJS and OPS `main` with `lib/ui-library` at
the PR head `6811f1fdca` (pkp/ui-library#1076, pkp/pkp-lib#12226),
before its merge, on PKP's default dataset as `dbarnes` (OJS
submission 5, OPS preprint 1; kept check
`shared/playwright/checks/sync/ui-library-1076/switch.js`): a galley
"Switch p2" added with a PDF read as a link, with the menu "Edit",
"Change File", "More Information", "Delete". Its "Edit" with the box
ticked, an address and "Save" closed with no window after it; the row's
label was plain text, its icon the same as that of "Bare p2", a galley
left without a file, and its menu read "Edit", "Delete", while the
galley stayed stored with the address and its file. On OPS the
preprint, then posted, sent the signed-out reader's "Switch p2" link to
the address (302). Unticked again in "Edit" › "Save": no window after
it, the address emptied, the label a link to the same file, the PDF
icon back, and the menu "Edit", "Change File", "More Information",
"Delete". The same check at the branch's ui-library `79e0e0f9`
(pkp/ui-library#1072 merged), before the change, OJS and OPS: the
remote row kept its link to the file and the PDF icon, its menu "Edit",
"More Information", "Delete".

<a id="fn-q9"></a>
**q9** — Live-probed 2026-09-24 (Fields; A6), OJS and OPS:
"www.example.org" and "example" were saved in "Create New Galley" and in
"Edit", and "Edit" reopened with "example". Once published, the reader's
link redirected to the bare text under the article's own address
(`…/article/view/508/example`, OPS `…/preprint/view/297/example`),
which showed the journal's or server's "404 Not Found".

<a id="fn-q10"></a>
**q10** — Live-probed 2026-09-24 (Rule 5), OJS and OPS: "123" gave the
number message; "my galley", "pdf-", "-pdf", "pdf--x" and "a/b" gave the
letters message; "pdf_v1.x" and an empty box were accepted; "pdf" on a
second galley of the same version gave the duplicate message. Each
refusal kept the window open and showed the message under the box in
place of the help line, with nothing at the top of the window. Another
article's galley accepted "pdf", and so did a new version's copy, which
arrived already carrying it.

<a id="fn-q11"></a>
**q11** — Live-probed 2026-09-24 (Fields, Language; Settings bullet 3),
OJS and OPS: a new context offered "English" alone. French (Canada),
added with "Add/Remove Languages", arrived unticked and joined the list
once ticked under "Submissions"; unticked again, an English submission's
"Create New Galley" offered English alone, while a French galley's
"Edit" and a French submission still offered French. A French (Canada)
submission in an English-primary context preselected "English", in the
English and the French interface; with French primary, English and
French submissions both preselected "French (Canada)". A galley saved in
French read "French (Canada)" in its row.

<a id="fn-q12"></a>
**q12** — Live-probed 2026-09-24 (Rules 8a–8e; A7), OJS and OPS: with
"PDF" moved down, opening "Metadata" and coming back, or reloading,
showed PDF, HTML again, out of ordering mode, with no question. Before
any saved order a new "XML" landed last on OJS and first on OPS; on a
published version a new "HTML" did the same, and on OPS new galleys
landed last in four other runs. After a saved order, a new "EPUB"
landed second on both apps. With no order saved, Alpha, Beta, Gamma
became Beta, Gamma, Alpha1 after Alpha's "Edit" › "Save", and each
further edit moved its galley to the end the same way. The reader's
page was not read in that state.

<a id="fn-q13"></a>
**q13** — Live-probed 2026-09-24 (Rule 9; Side effects), OJS and OPS:
"Cancel" changed nothing, also after a reload. "OK" removed the row with
no notice. The preview's "PDF" reader address and its download, served
before, answered "not found" (404) afterwards. An HTML galley's
dependent image, served before, stopped downloading once the galley was
deleted, and the Activity Log recorded its deletion.

<a id="fn-q14"></a>
**q14** — Live-probed 2026-09-24 (Rule 10), OJS and OPS: on a published
(posted) version, the Journal Manager, Section Editor and Layout Editor
(OJS) and the Preprint Server Manager and assigned Moderator (OPS) kept
"Order", "Add galley" and the full row menu, and the "Edit" window kept
its fields and "Save" enabled. "Edit" › "PDF (corrected)" › "Save"
showed "PDF (corrected)" on the article page opened at once; a saved
order and an added galley also showed there at once.

<a id="fn-q15"></a>
**q15** — Live-probed 2026-09-24 (Rules 1, 11; A4; OJS1), OJS and OPS:
version 1 was set to Remote, HTML (French (Canada)), PDF (with a URL
Path), in that order. "Create New Version" gave version 1.1 the same
three rows, order, languages, URL Path and address; relabelling and
deleting on 1.1, or adding an "EPUB" there, left version 1's list as it
was. The copy's label link carried the same file: "Change File" on the
copy made both versions and the published reader download serve
`replacement.pdf`, and "Change File" on the published galley did the
same for the copy. Deleting the copy, or a published galley no version
copied, left everything else intact. Deleting the published galley
after the copy was made: on OPS the row went and the copy's label turned
plain text with "Edit", "Change File", "Delete"; on OJS see note f-ojs1.
The JATS XML (OJS) and media files were copied as files of their
own.

<a id="fn-q16"></a>
**q16** — Live-probed 2026-09-24 (Rule 12), OJS: on an article in Review
and one in Submission, the unassigned Editor and the assigned Section
Editor got "Galleys" with "No Items" and "Add galley", and completed
"Add galley" › "PDF" › "Save" › the wizard's "Complete". Control: an
unassigned Layout Editor typing the page's address got an "Error" window
reading "The current role does not have access to this operation." A
preprint server's only stage is Production.

<a id="fn-q17"></a>
**q17** — Live-probed 2026-09-24 (Side effects, What readers see), OJS
and OPS: the links read by label in list order. On the English page the
French galley read "HTML (French (Canada))"; on the French page the
others read "PDF (anglais)" and "Remote (anglais)" and the French one
"HTML". The HTML galley's address ended in "/html-fr", the others in
their number; the remote galley's view and download redirected to its
address.

<a id="fn-q18"></a>
**q18** — Live-probed 2026-09-24 (Side effects), OJS and OPS: adding,
editing, ordering and deleting galleys sent no email to any user of the
context (control: the on-screen publish delivered "Publication
Published" to the Author) and showed no notice. The Activity Log gained
the upload's 'Revision "article.pdf" was uploaded for file {number}.'
and 'The metadata for file "article.pdf" was edited by {username}.'
lines and the delete's 'A file "article.pdf" was deleted for submission
{number} by {username}.', naming the account's username; a label or
order change added none.

<a id="fn-q19"></a>
**q19** — Live-probed 2026-09-24 (Settings bullet 4), OPS: with the
Author role's permission unticked before submitting, the Author added a
PDF galley in the submission wizard's "Upload Files" step with "Add
File"; once submitted, their rows read "View" only, with no "Add galley"
and no "Order". On a journal with it ticked, the Author still had no
controls.

<a id="fn-q20"></a>
**q20** — Live-probed 2026-11-11 (Fields, Name), OJS, two runs, `dbarnes` on PKP's default dataset, on published submission 17 whose dataset galley "PDF" was uploaded on "Galleys": after the Body Text's first "Export to HTML" the row's name read "HTML Generated from text editor", after the second "HTML Generated from text editor Revision 2", and after "Create PDF" "PDF Generated from text editor", while the uploaded galley read "PDF". On the new version "Create New Version" made, the first export there already read "HTML Generated from text editor Revision 2", the copied file counting as the first. The marks show only on a galley the export stored (its `generatedFrom` "editor"), "Revision N" from its file's revision count (code read with pkp/pkp-lib#13543, merged 2026-11-07).

<a id="fn-f-a1"></a>
**f-a1** — `useGalleyManagerActions.galleyEdit()` titles the modal
`submission.upload.proof`; the legacy `ArticleGalleyGridRow` /
`PreprintGalleyGridRow` titled it `submission.layout.editGalley` "Edit a
Layout Galley" (or "View Galley"). `GalleyManager.vue` first appears in
ui-library `f77229c3` (2024-09-19, "Initial Workflow side modal
implementation"). Live-probed 2026-09-24 on OJS and OPS: every "Edit"
was headed "Upload a File Ready for Publication", for the Journal
Manager, Section Editor, Layout Editor, the Moderator and the preprint's
Author; an HTML galley's window carried the "Dependent Files" list with
its own "Upload File". A preprint server's submission wizard, which
still shows the legacy grid, headed its "Edit" "Edit a Layout Galley"
and its add window "Add File".
Issue report: [pkp-e2e#622](https://github.com/jardakotesovec/pkp-e2e/issues/622) ([docs/issues/U46-A1-galley-edit-window-upload-heading.md](../issues/U46-A1-galley-edit-window-upload-heading.md)).

<a id="fn-f-a4"></a>
**f-a4** — Note m. The earlier version's galley file keeps
`assocId` = the earlier galley. Live-probed 2026-09-24 (note q15).
Issue report: [pkp-e2e#618](https://github.com/jardakotesovec/pkp-e2e/issues/618) ([docs/issues/U46-A4-OJS1-new-version-galley-shares-published-file.md](../issues/U46-A4-OJS1-new-version-galley-shares-published-file.md)).

<a id="fn-f-a5"></a>
**f-a5** — `TableCellOrder.vue` (note j). The Contributors list's
arrows carry screen-reader text (*Contributors & affiliations*, Rule
6). Live-probed 2026-09-24 on OJS and OPS: the galley arrows read as
`button: img` in the accessibility tree; the Contributors arrows as
"Increase position of Ava Author" / "Decrease position of Ava
Author".
Issue report: [pkp-e2e#619](https://github.com/jardakotesovec/pkp-e2e/issues/619) ([docs/issues/U46-A5-ordering-arrows-unnamed.md](../issues/U46-A5-ordering-arrows-unnamed.md)).

<a id="fn-f-a6"></a>
**f-a6** — `ArticleGalleyForm` / `PreprintGalleyForm` add no check for
`urlRemote`; `schemas/galley.json` gives it `validation: ["url"]`, used
by `Repo::galley()->validate()`, which the grid never calls.
Live-probed 2026-09-24 (note q9).
Issue report: [pkp-e2e#624](https://github.com/jardakotesovec/pkp-e2e/issues/624) ([docs/issues/U46-A6-remote-galley-address-not-checked.md](../issues/U46-A6-remote-galley-address-not-checked.md)).

<a id="fn-f-a7"></a>
**f-a7** — Note j: every galley shares position 0 until an order is
saved, so the database's own order decides the list. Live-probed
2026-09-24 (note q12) on OJS and OPS, the same on both.
Issue report: [pkp-e2e#617](https://github.com/jardakotesovec/pkp-e2e/issues/617) ([docs/issues/U46-A7-galley-format-moves-in-list-when-saved.md](../issues/U46-A7-galley-format-moves-in-list-when-saved.md)).

<a id="fn-f-a8"></a>
**f-a8** — Note g: `ArticleGalleyGridHandler::updateGalley()` /
`PreprintGalleyGridHandler::updateGalley()` answer a refusal with the
form drawn again, and the stored form-error notification waits until
the page's next notification request (the mechanism is *Custom pages &
blocks*' note f-a11). Live-probed 2026-10-09 (Rules 5, 6; Side
effects), OJS and OPS, two runs each (OJS a third), on scratch contexts
with scratch users, kept script
`shared/playwright/checks/U46/I09/i09.js`. In "Edit": "123" refused,
then "pdf2" saved, showed one red notice "The URL path can not be a
number." at the top right as the window closed, none after a reload,
and the reopened window held "pdf2"; "a/b" and a used path refused,
then "html2" saved, showed the letters message and the duplicate message
as two notices at once. "123" refused, then "Cancel": no notice until
the page was reloaded, which showed it once, and the dashboard opened
after it showed none. "123" refused, then the header "Close": no
notice until the dashboard was opened, which showed it once, and none
after its reload. "Create New Galley": "123" refused, then "new1" saved,
showed the notice with the upload wizard open, and none after the
wizard's "Cancel" and a reload. The same refusal and good save showed
the notice for the Journal Manager, an assigned Section Editor and an
assigned Layout Editor (OJS) and for the Preprint Server Manager, an
assigned Moderator and the Author of an unposted preprint (OPS). No
notification request was sent at a refusal; the request after the good
save, or the page load, returned one `notifyFormError` notification per
refusal, titled "Errors occurred processing this form" (the notice
shows its text alone). No request failed. OMP control: a monograph's
Publication menu listed "Publication Formats" and no "Galleys".
Not driven: whether "Save Order" or a confirmed "Delete" after a
refusal and "Cancel" also shows the waiting notice; `stable-3_5_0`.
Issue report: [pkp-e2e#367](https://github.com/jardakotesovec/pkp-e2e/issues/367) ([docs/issues/U09-A11-static-page-refusal-repeated-after-save.md](../issues/U09-A11-static-page-refusal-repeated-after-save.md)).

<a id="fn-f-a9"></a>
**f-a9** — Live-probed 2026-10-29 (Rule 2a), `stable-3_5_0` (OJS
`851416bc2d`, OPS `bd0ef09fd6`, ui-library `a12b7523`) and `main` (OJS
`7705b2aeb8`, OPS `815fbaad1b`, ui-library `b44825b0`), PKP's default
dataset, two runs each, with the accounts of note h, and on OPS also
`dbuskins` with "Permissions" unticked (OPS2's walk, after a refused
"Save"). On 3.5 each header "Close" of "Create New Galley" (unchanged;
changed, then "OK"; after "URL Path" "123" was refused) raised one
uncaught page error,
`Cannot read properties of undefined (reading 'dataChanged')`, at
`…/dashboard/editorial?workflowSubmissionId=…&workflowMenuKey=publication_galleys`:
9 per OJS run, 6 per OPS run. "Cancel" raised none, no request failed,
and on `main` no close raised any. OMP control: book 4's "Publication
Formats" › "Add publication format" › header "Close" raised none on
either line. Mechanism: 3.5's `modalStore.js` `closeSideModalById`
hands `onClose` the `returnData` it was given, which a header "Close"
leaves undefined, and the callback of
`useGalleyManagerActions.galleyAdd()` reads `closeData.dataChanged[0]`
(note e). The `3_5_0-5` tag's ui-library (`ac2dabbc`) has the same two
lines, so released 3.5 carries the fault. On `main` the store always
hands `onClose` `{dataChanged: …}` (ui-library `1afd40a9`,
pkp/ui-library#853, 2026-09-24). A fix on 3.5: read
`closeData?.dataChanged?.[0]` in the callback, or give the store
`main`'s shape.
Issue report: [pkp-e2e#1078](https://github.com/jardakotesovec/pkp-e2e/issues/1078) ([docs/issues/U46-A9-galley-window-close-script-error.md](../issues/U46-A9-galley-window-close-script-error.md)).

<a id="fn-f-ojs1"></a>
**f-ojs1** — Live-probed 2026-09-24 (note q15), twice on OJS: the
delete request answered a server error (500 on
`…/grid/article-galleys/article-galley-grid/delete-galley`; the server
log read a database refusal on deleting the shared file,
`publication_galleys_submission_file_id_foreign`), then the page's
script failed ("Cannot read properties of null (reading 'status')").
The copy's label link, `…/api/file/file-api/download-file`, answered
500 ("File N is not a revision of submission file M" in the server log),
and its menu still offered "More Information". OPS ran the same steps
with no error. Controls on both apps: a published galley no version
copied, and the copy itself, deleted cleanly.
Issue report: [pkp-e2e#618](https://github.com/jardakotesovec/pkp-e2e/issues/618) ([docs/issues/U46-A4-OJS1-new-version-galley-shares-published-file.md](../issues/U46-A4-OJS1-new-version-galley-shares-published-file.md)).

<a id="fn-f-ojs2"></a>
**f-ojs2** — `HtmlArticleGalleyPlugin::articleDownloadCallback()` serves
a signed-out request `Cache::remember('htmlArticleGalley-' .
$galley->getId(), 60 * 60 * 24, …)`: keyed on the galley id alone, a
day long; a signed-in request always calls
`HtmlGalleyHelper::getHTMLContents()`. That method rewrites each
dependent and publication media file's reference with `$request->url(…)`
and writes the result into `src`/`href`/`data`/`url(…)` unescaped;
`PKPRequest::getServerHost()` takes `X-Forwarded-Host` before `Host`,
so a quote in the header's value ends the attribute and the rest of
the value lands in the copy as markup. Nothing calls `Cache::forget`
for the key, so a new file does not clear it. With `[general]
allowed_hosts` set, `AllowedHostsPolicy::callOnDeny()` answers a
foreign host 400 with the bare page `<h1>400 Server host not allowed</h1>` before the plugin
runs; `PKPInstall` writes the install's own host there,
`config.TEMPLATE.inc.php` ships it empty. The test install's configs
set it: the harness writes `["127.0.0.1","127.0.0.1:<port>"]`
(`make-test-config.js`, and `dataset.js` over the dataset's own
`["localhost"]`), so a check there empties it in the fleet's
`config.inc.php` first. With `[security]
filter_galley_html` On (Off in the template) the sanitizer runs before
the copy is stored; not read further. Introduced by ojs `04ff2f998c`
(Alec Smecher, 2026-07-13, pkp/pkp-lib#12752 "Cache HTML body for users
who are not logged in"); `stable-3_5_0`'s plugin has no `Cache::` call,
so 3.5 and earlier do not have the fault. Live-probed in the
maintainer's own session, 2026-10-12/13, OJS `main` (ojs `1b0f84edae`,
lib/pkp `3bcc0a0cb2`), with `allowed_hosts` empty: one signed-out
request sent by hand for the galley's download address (the one the
reader page's frame loads) while no copy was held, with an
`X-Forwarded-Host` naming another host, filled the copy (a browser's
address bar cannot set that header); every later signed-out reader got
the planted markup, and a harmless marker ran in
the article page's unsandboxed, same-origin galley frame; a plain host
name instead pointed every image at that host. Code re-read 2026-10-13
on OJS `main` (ojs `7c6fba2064`, lib/pkp `f4c2578c94`), unchanged; not
re-driven here. Fix proposed with the row: key the copy on the host
too, or build the addresses from the configured base URL, escape them,
and clear the copy when the galley's file changes. The same copy keeps
a file replaced with "Change File" from signed-out readers until it
expires, driven 2026-10-15 (note f-ojs3). Security-shaped and
unreleased: its issue report carries "- **Security** unreleased"
(REPORT.md).

<a id="fn-f-ojs3"></a>
**f-ojs3** — The copy of note f-ojs2: `HtmlArticleGalleyPlugin::articleDownloadCallback()`
stores a signed-out request's page with `Cache::remember('htmlArticleGalley-'
. $galley->getId(), 60 * 60 * 24, …)`, so the day runs from the first
signed-out read, not from the change; a signed-in request always reads
the file. Nothing calls `Cache::forget` for the key ("Change File"
revises the same submission file, so the galley id and the key stay);
`AdminHandler::clearDataCache()` ("Delete Data Caches", whose group the
Administration page describes as "Delete cache files from the system.
This should only be done in development environments.") flushes the
store. Introduced by ojs `04ff2f998c` (2026-07-13, pkp/pkp-lib#12752);
`stable-3_5_0`'s plugin has no `Cache::` call, so 3.5 and earlier serve
the new file at once (code read, not driven). A preprint server's HTML
galley is a download, with no such copy. Live-probed 2026-10-15 (Rules
3, 10; Side effects, "What readers see"), on `main` with PKP's default
test dataset, four OJS runs and two OPS runs, kept script
`shared/playwright/checks/U35/H15/h15.js` (`PHASE=galley`): the Editor
added two HTML galleys, "A" and "B", whose file read "VERSION-ONE", to
the dataset's published article. A signed-out reader pressed "A" on the
article page and its reader page's frame showed VERSION-ONE, twice; the
stored copy then existed, expiring 24 hours after that read. "Change
File" on both galleys uploaded "VERSION-TWO"; the galley stayed the
same submission file with a new stored file, and the Editor's row link
downloaded VERSION-TWO. Signed-out reads of "A" in fresh browsers, at
once and again on a second visit, still showed VERSION-ONE, and the
stored copy still held it with its expiry unchanged. Signed in, the
Editor and an Author with no part in the article got VERSION-TWO. "B",
never read signed out before the change, showed VERSION-TWO to a
signed-out reader. In runs 3 and 4 the Site Administrator then pressed
"Delete Data Caches": the copy was gone and the next signed-out read of
"A" showed VERSION-TWO. OPS control: an HTML galley on the dataset's
posted preprint gave a signed-out reader a download, and the first
signed-out download after "Change File" was VERSION-TWO. No request
failed in any run. The media-file side of the same copy is
*[Media files](U47-media-files.md#ojs1)*' OJS1.

<a id="fn-f-ops1"></a>
**f-ops1** — Notes b, c and l: OPS `PreprintGalleyGridHandler::canEdit()`
(`7d9c84e9b6`, 2025-05-28, pkp/pkp-lib#10263; `ab4b990d96`, 2026-09-08,
pkp/pkp-lib#13109) and ui-library `e26e36b6` (2026-07-27,
pkp/pkp-lib#13039: "galleys should be editable by author in OPS if he got
the permission"), against OJS's stage-access `canEdit()`. The
Moderator's half, re-read on 2026-10-02 in the code and the pkp issues
(OPS `main` and 3.5, not driven): ui-library `f9aca59b` (2025-01-06,
pkp/ui-library#478 for pkp/pkp-lib#10760, whose notes read "Edit actions
are available for editorial roles when the publication is not
published") gave the page's editorial roles every action whatever the
publication's edit permission, and a comment of 2026-07-27 on
pkp/pkp-lib#13039 states "Editorial roles can edit galleys anytime
(including publication is published)". The server's
`canEditPublication()` branch before posting dates from
pkp/pkp-lib#5750 (2020), when the legacy grid offered such a Moderator
"View" alone. The issue report recommends that the server follow the
page.
Issue report: [pkp-e2e#613](https://github.com/jardakotesovec/pkp-e2e/issues/613) ([docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md](../issues/U46-OPS2-moderator-galleys-offered-then-refused.md)).

<a id="fn-f-ops2"></a>
**f-ops2** — Note c: the client offers a sub-editor every action
whatever `canCurrentUserEditPublication`; the server's `canEdit()` then
disables the form, refuses `updateGalley` for a new galley with
`galley.cantEditPublished`, and leaves the ordering feature out, so
`saveSequence` answers success and stores nothing (note j);
`deleteGalley` refuses with `galley.cantEditPublished`, which the page
shows as its generic "Error" dialog, while the upload wizard asks
`canEditRepresentations()`. Live-probed 2026-09-24 (note q3): the
refused new galley's window showed no message, neither the
`galley.cantEditPublished` text nor any other. Re-walked 2026-10-29
(Actors row 2), OPS `main` and `stable-3_5_0`, two runs each, as
`dbuskins` (Moderator, "Permissions" unticked) on the dataset's
unposted submission 1: "Delete" › "OK" opened a dialog headed "Error"
reading "An unexpected error has occurred. Please reload the page and
try again."; after a reload the row was still listed and the galley
still stored. The `delete-galley` request answered 200 with
`status: false` and "This galley can not be edited because it has
already been published.". "Change File" stored and downloaded the
replacement file; "Edit", a new galley's "Save" and "Save Order" did
as note q3 says.
Issue report: [pkp-e2e#613](https://github.com/jardakotesovec/pkp-e2e/issues/613) ([docs/issues/U46-OPS2-moderator-galleys-offered-then-refused.md](../issues/U46-OPS2-moderator-galleys-offered-then-refused.md)).

<a id="fn-f-ops3"></a>
**f-ops3** — Note c: the Author's row menu offers "Change File" from
the edit permission alone; the refusal comes from the upload wizard.
Live-probed 2026-09-24, OPS, three runs: "Change File" on a seeded
galley (its file uploaded as `admin`) and on a galley the Preprint
Server Manager added on screen opened the wizard showing only "The
current role does not have access to this operation.", and the galley
still served `preprint.pdf`. Control: on a galley the Author added,
"Change File" with `replacement.pdf` › "Complete" served the new
file.
Issue report: [pkp-e2e#614](https://github.com/jardakotesovec/pkp-e2e/issues/614) ([docs/issues/U46-OPS3-author-galley-change-file-refused.md](../issues/U46-OPS3-author-galley-change-file-refused.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Galleys" page, its list and columns | workflow › "Publication" / "Preprint" › version › "Galleys" | AFFW-419 · VUE-040 |
| "Order" / "Save Order" | above the list | AFFW-524 |
| "Add galley" → "Create New Galley" | below the list | AFFW-525 · GRID-068 · GRID-101 |
| Up and down arrows | the list in ordering mode | AFFW-526 |
| The label's file link | a row's "Name" | AFFW-527 |
| Row "Edit" / "View" | a row's "…" menu | AFFW-528 |
| Row "Change File" | a row's "…" menu | AFFW-529 |
| Row "More Information" | a row's "…" menu | AFFW-530 |
| Row "Delete" and its dialog | a row's "…" menu | AFFW-531 |
| Galley window tabs "Edit Metadata", "Identifiers" {OJS} | row "Edit" | AFFW-735 · AFFW-736 |
| "Edit Metadata" form, "Save" / "Cancel" {OJS} | the window's first tab | AFFW-737 |
| Remote-content box and address {OJS} | the same tab | AFFW-738 |
| "Dependent Files" list {OJS} | the same tab, an HTML galley | AFFW-739 |
| Galley window tabs {OPS} | row "Edit" / "View" | AFFW-752 |
| "Edit Metadata" form, "Save" / "Cancel", remote box, "Dependent Files" {OPS} | the window's first tab | AFFW-753 |
| The galley's stored fields | — | SET-030 · SET-042 |

The legacy galley grids' own rendering (their list, row menu and "Add
galley" link) is reached by no current screen on a journal; on a
preprint server it survives only as the submission wizard's "Upload
Files" list (*Submission wizard*). Recorded in UNASSIGNED.md.

## Reference — code anchors

- Vue page: `lib/ui-library/src/managers/GalleyManager/` — `GalleyManager.vue`, `GalleyManagerCellName.vue`, `GalleyManagerCellLanguage.vue`, `GalleyManagerCellActions.vue`, `GalleyManagerSortButton.vue`, `GalleyManagerActionButton.vue`, `galleyManagerStore.js`, `useGalleyManagerActions.js`, `useGalleyManagerConfig.js`; `lib/ui-library/src/composables/useOrdering.js`; `lib/ui-library/src/components/Table/TableCellOrder.vue`, `TableBody.vue`
- Workflow mounts: `lib/ui-library/src/pages/workflow/composables/useWorkflowConfig/workflowConfigEditorialOJS.js`, `workflowConfigAuthorOJS.js`, `useWorkflowConfigOPS.js`; `useWorkflowNavigationConfig/useWorkflowNavigationConfig{OJS,OPS}.js`; `useWorkflowPermissions.js`
- Legacy grids and forms: `ojs/controllers/grid/articleGalleys/{ArticleGalleyGridHandler,ArticleGalleyGridRow,ArticleGalleyGridCellProvider}.php`, `form/ArticleGalleyForm.php`; `ops/controllers/grid/preprintGalleys/{PreprintGalleyGridHandler,PreprintGalleyGridRow,PreprintGalleyGridCellProvider}.php`, `form/PreprintGalleyForm.php`; `templates/controllers/grid/{articleGalleys,preprintGalleys}/editFormat.tpl`, `form/{articleGalleyForm,preprintGalleyForm}.tpl`; `lib/pkp/js/controllers/grid/representations/form/RepresentationFormHandler.js`; `lib/pkp/classes/controllers/grid/feature/OrderGridItemsFeature.php`
- Model: `lib/pkp/classes/galley/{Galley,Repository,Collector,DAO}.php`; `ojs/schemas/galley.json`, `ops/schemas/galley.json`; `ojs|ops/classes/publication/Repository.php` (`version()`, `delete()`, DOI minting)
- Upload: `lib/pkp/controllers/wizard/fileUpload/form/SubmissionFilesUploadForm.php` (revision path)
- Reader: `ojs/pages/article/ArticleHandler.php`, `ops/pages/preprint/PreprintHandler.php`, `templates/frontend/objects/galley_link.tpl`; the HTML reader's signed-out copy (OJS2): `ojs/plugins/generic/htmlArticleGalley/HtmlArticleGalleyPlugin.php`, `classes/HtmlGalleyHelper.php`; `lib/pkp/classes/core/PKPRequest.php` (`getServerHost()`), `lib/pkp/classes/security/authorization/AllowedHostsPolicy.php`
- Unreached: `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php` (`representationsGridUrl`), `ojs|ops/pages/authorDashboard/AuthorDashboardHandler.php` and `ops/pages/workflow/WorkflowHandler.php` (`_getRepresentationsGridUrl()`)
