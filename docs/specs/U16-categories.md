---
name: categories
status: verified
---

# Categories

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Categories let a journal offer its published work by topic, beside and
across its sections. A Journal Manager builds the journal's category tree
on Settings › Journal › "Categories": top-level categories and
sub-categories under them, to any depth, each with a name, a path that
becomes its address, and optionally a description, a picture, an order for
its page and editors meant to be assigned automatically to new submissions
made in it ([A13](#a13)). Editors place each version of an article in any
number of categories on the version's Publication Settings page (a
preprint server's "Preprint entry" page, a press's "Catalog Entry" page);
an author may pick categories while submitting when the journal asks for
them. Readers browse by category: every category has a public page
listing the published articles placed in it, reached from the "Browse"
block of the sidebar, from an article's own page and, on a journal with
"Include a listing of categories" ticked (Settings bullet 9) and on a
preprint server, from the home page's row of top-level categories.
Unlike a section, a category is optional and many-to-many: an article
sits in exactly one section and in as many categories as its editors
choose, none at all included. <sup>a</sup>

## Actors & permissions

"Whoever opens the Settings pages" below is the rule
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
sets: a manager-level role with "Permit changes to Settings", and the Site
Administrator on a journal. Every other role (Section Editor, the
assistant roles, Author, Reviewer, Reader) is refused the Settings pages
with the access-denied page. Readers need no account. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Build the category tree** (Settings › Journal › "Categories": "Add Category", a row's "More Actions" › "Add", "Edit" and "Delete Category"; Rules 1–7) | • whoever opens the Settings pages; nobody else <sup>b</sup> |
| **Place a version in categories** (the "Categories" field of the Publication Settings page {OJS}, "Preprint entry" {OPS} or "Catalog Entry" {OMP}; Rule 16) | • whoever the workflow shows that page to and who may edit the version: [Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs) (Rule 10 there) and [Publication metadata](U40-publication-metadata.md#edit-gate) <sup>f</sup> |
| **Pick categories while submitting** (the wizard's "For the Editors" step; "For Readers" on a preprint server) | • the submitting Author, while the journal's "Categories" setting is "Yes" (Settings bullet 1) and it has categories ([Submission wizard](U21-submission-wizard.md#steps)) <sup>f</sup> |
| **Be assigned automatically to a new submission** (Rule 18) | • each user ticked under the category's "Editorial Assignments", when a submission arrives carrying that category, and only on the first journal created; on any other journal or press nobody is assigned [A13](#a13)<br>• on a preprint server: nobody; the window offers no one to tick ⚠ [OPS1](#ops1) <sup>k</sup> |
| **Browse by category** (the category pages, the "Browse" block; Rules 8–15) | • any visitor, signed in or not; on a journal that requires visitors to sign in, a signed-out visitor gets the Login page ([Journal identity & about pages](U07-journal-identity-and-about-pages.md), Rule 22) <sup>g</sup> |
| **Choose what the press's "Browse" block lists** {OMP} (Settings › Website › "Plugins", "Browse Block" › "Settings"; Rule 15) | • whoever opens the Settings pages <sup>h</sup> |

## Fields & validation

**The "Categories" tab** (Settings › Journal › "Categories"; on a press
Settings › Press, on a preprint server Settings › Server). A table headed
"Categories" with the button "Add Category" at its top right and the
columns "Category Name" and "Assigned To" (the names of the editors under
the category's "Editorial Assignments", comma-separated). Each row ends in
a "More Actions" button (three dots) whose menu reads "Add", "Edit" and
"Delete Category", and, when the category has sub-categories, an arrow
that opens and closes them (Rule 3). A journal with no category shows "No
Items" in the table. <sup>c</sup>

**The category window** ("Add Category" from the button or from a row's
"Add"; "Edit Category" from a row's "Edit"). It opens from the right and
holds one form with "Save" at its foot. A save the form refuses behaves as
on Settings › Journal: "This field is required." under each empty required
box, the error count and "Go to" links beside "Save" (see
[Journal identity & about pages](U07-journal-identity-and-about-pages.md),
Fields). A path refused once "Save" is pressed (one already taken) is
shown as Settings › Journal shows a value the journal's records refuse:
the message under "Path"; beside "Save", "Please correct one error." with
"Go to Path: The category path already exists. Please enter a unique
path." and "Jump to next error"; and a notice reading "The form was not
saved because 1 error(s) were encountered. Please correct these errors
and try again." "Save" stays grayed out until "Path" changes. The
window's "Close", and Escape, shut it without a question, whatever was
typed ⚠ [A16](#a16). A journal with a second form language
shows that language's button ("French") at the top and, under "Name" and
"Description", the line "0/2 languages completed"; pressing "French" adds
"Name in French" and "Description in French" under the English boxes.
"Path", "Order of articles" and "Cover Image" have one box. The fields,
top to bottom: <sup>d</sup> <sup>td1</sup> <sup>td17</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name" | yes, in the primary language | Plain text, per language. What the tab, the category's page, the "Browse" block and the pickers show. Two categories may share a name <sup>d</sup> |
| "Path" | yes | Under it: "The category's URL will be: {address}", the journal's address followed by "catalog/category/path" ("preprints/category/path" on a preprint server): the last word stays "path" whatever the box holds, also in "Edit Category" for a saved category ⚠ [A21](#a21). Letters, digits, "-", "_", "." and "/" are accepted; anything else is refused with "The category path must consist of only letters and numbers." ⚠ [A9](#a9). A path another category of the journal already has is refused with "The category path already exists. Please enter a unique path." Whether a path that differs from another only in letter case counts as taken depends on the site's database: on PostgreSQL it is accepted ("ARTS" beside "arts"), and each address opens its own category; on MySQL and MariaDB it is refused with the same message (Rule 5a). A path containing "/" is saved, and every link prints it ("sci%2Fphys"), but following one opens the page of the category whose path is the part before the "/" ("Slashed", path "sci/phys", opens "Science"), or the not-found page of Rule 13 when there is none ⚠ [A8](#a8). What the path does: Rule 5 <sup>d</sup> <sup>td2</sup> <sup>td17</sup> |
| "Description" | no | Formatted text per language with the buttons "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link" and "Blockquote". Shown on the category's page (Rule 9) <sup>d</sup> |
| "Order of articles" ("Order of monographs" on a press, "Order of preprints" on a preprint server) | always has a value | A list under "Choose how to order articles in this category." ("…books…", "…preprints…"): "Title (A-Z)", "Title (Z-A)", "Publication date (oldest first)" and "Publication date (newest first)", the last preselected on a new category; a press adds "Series position (lowest first)" and "Series position (highest first)". What it changes: Rule 10 <sup>d</sup> |
| "Cover Image" | no | An upload box for a .jpg, .png or .gif picture, with its "Alternate text" box once a picture is in; the box works as the upload boxes of [Appearance & theming](U10-appearance-and-theming.md) (Fields) describe. A file of another type is refused as it is dropped ("You can't upload files of this type."); a file named as a picture but holding none is refused at "Save" with "An invalid image was uploaded. Accepted formats are .png, .gif, or .jpg.", after leaving a broken preview ⚠ [A17](#a17). A picture whose data is damaged uploads like a sound one, and "Save" then fails with "An unexpected error has occurred. Please reload the page and try again.": a new category is created without the picture ⚠ [A24](#a24). Shown on the category's page (Rule 12) <sup>d</sup> |
| "Editorial Assignments" {OJS OMP} | no | A group under "Select the editorial users who should be assigned automatically to all new submissions to this category.", with one list of boxes per role that works on the Submission stage at the manager, Section Editor or assistant level and has at least one member (on a journal the lists "Journal editor", "Section editor", "Guest editor" and "Funding coordinator"; on a press "Press editor", "Series editor" and "Funding coordinator"; the Journal Manager, Production Editor and Copyeditor roles are not among them), each list headed by the role's name and each box reading "Assign {name} as {role}". What a tick does: Rule 18. With none of those roles held by anyone, the heading and sentence show with no box under them; a preprint server is always in that state ⚠ [OPS1](#ops1) <sup>k</sup> <sup>td3</sup> |

**The delete dialog** (a row's "More Actions" › "Delete Category"). Headed
"Are you absolutely sure you want to delete "{name}" category?", it reads
"Warning: Deleting this category will remove all {n} sub-categories within
it.", where {n} counts the sub-categories at every level below it (0 for a
category without any), then "This action cannot be undone. Deleting the
category will:" with the two points "Permanently remove all nested
sub-categories" and "Unassign this category from any submissions currently
using it", then "This will not delete the submissions themselves — they
will simply be left without a category." and "To confirm, please type the
name of the category "{name}" below to proceed", a text box with no name
for a screen reader ⚠ [A18](#a18), and the buttons "I understand the
consequences, delete this category" and "Cancel". What the buttons do:
Rule 7. <sup>e</sup>

<a id="category-picker"></a>
**The category picker.** One field, labelled "Categories", serves every
screen that puts an article in categories or narrows a list by them: the
Publication Settings, "Preprint entry" and "Catalog Entry" pages (under the
group "Placement", with the description "Assign categories to help
organize and filter this publication."), the wizard's "For the Editors"
step ("For Readers" on a preprint server;
[Submission wizard](U21-submission-wizard.md#steps)) and the submission
lists' "Filters" window
([Submissions dashboard (editorial)](U23-submissions-dashboard.md)). Each
screen offers it only while the journal has at least one category. It
holds a typing box with the line "Selected: None" (or the chosen
categories) and, under it, the button "Select Categories". In the wizard
the field reads "Select only the categories that are appropriate for your
submission.", and the wizard's "Review" step lists "Categories" with the
chosen names, or "None selected". How it behaves: Rule 16. <sup>f</sup>

**The "Select Categories" window** (the picker's button). It opens from the
right under the heading "Select Categories": a table with the column
"Name" listing every category of the journal as a tree, top-level names in
bold, each with a box, and every branch open; then "Save". <sup>f</sup>
<sup>td4</sup>

**A category's page** (the visitor's side). Top to bottom: <sup>g</sup>

| Part | Shows | Rules |
|------|-------|-------|
| Breadcrumb | "Home", then the parent category when there is one, then the category's name | Rule 11 <sup>g</sup> |
| Heading | the category's name | — <sup>g</sup> |
| Count | "{n} Items" ("{n} Titles" on a press): the published items listed below, over all pages; one item reads "1 Items" ("1 Titles") ⚠ [A19](#a19) | Rule 8 <sup>g</sup> |
| Picture and description | the category's "Cover Image", as a small copy, and its "Description", each only when set | Rule 12 <sup>g</sup> |
| "Subcategories" | a list of links, one per sub-category directly under this one; absent when there is none | Rule 2 <sup>g</sup> |
| "All Items" ("All Books" on a press) | a heading drawn on a press; on a journal and a preprint server only a screen reader hears it. Under it the published items placed in the category, each shown as its summary, then the page links | Rules 8–10 <sup>g</sup> |

**The "Browse" block** (the sidebar; Rules 14, 15). Headed "Browse", with
the line "Categories" and the journal's categories as links under it. A
press's block may also carry "New Releases" and a "Series" list. On a
journal and a preprint server "Browse" is a heading for a screen reader
too; on a press it is drawn like one but read as plain text, so the block
cannot be reached by heading ⚠ [OMP3](#omp3). <sup>h</sup>

## Rules & state

**The tree**

1. **Top-level categories and sub-categories.** "Add Category" at the top
   of the tab makes a top-level category. A row's "More Actions" › "Add"
   makes a sub-category of that row's category; its window is the same
   "Add Category" window and does not name the parent. A sub-category can
   have sub-categories of its own, to any depth. Once saved, a category
   stays where it was made: no window offers a parent, so a category
   cannot be moved under another one or up to the top level ⚠ [A4](#a4).
   <sup>j</sup>
2. **Order.** Every list of categories runs alphabetically by name, in the
   language the page is shown in: the tab, each level of sub-categories,
   the "Browse" block, a category page's "Subcategories" and the "Select
   Categories" window. A category with no name in that language shows its
   name in the journal's primary language and comes after every named
   one, in an order that is not alphabetical and differs from list to
   list (before every named one on MySQL and MariaDB ⚠ [A26](#a26)). A
   journal cannot set its own order. <sup>i</sup> <sup>td5</sup>
3. **The tab's arrows.** The tab opens with only the top-level categories
   showing. A row's arrow shows its direct sub-categories, indented under
   it; pressed again, it hides them along with everything opened below
   them, and opened once more the row shows its sub-categories as they
   were left, an opened one still open. Each level opens separately, and
   a reload closes them all. After a sub-category is saved, its parent's
   row opens so the new row shows. <sup>c</sup> <sup>td1</sup>
   - 3a. **The keyboard and a screen reader.** Only a pointer opens a
     row: Tab reaches each row's arrow after its "More Actions", but Enter
     and Space on it do nothing. For a screen reader every row carries the
     arrow button, named "Expand sub-categories" whether the row is open
     or not, and also on rows with nothing under them, where it does
     nothing ⚠ [A11](#a11). <sup>c</sup> <sup>td1</sup>
4. **Saving a category.** "Save" in the window stores the category, closes
   the window, shows "Category saved" at the top right and refreshes the
   tab. A refused save keeps the window open with the messages of Fields.
   <sup>d</sup>
5. **The path is the address.** A category's page lives at the journal's
   address followed by "catalog/category/" and the path
   ("preprints/category/" on a preprint server). A path is unique within
   the journal; another journal may use the same one. Changing the path
   moves the page: the old address then answers the not-found page of
   Rule 13 (on MySQL and MariaDB not when only the letter case changed,
   Rule 5a), and every link the site prints follows the new path.
   <sup>g</sup>
   - 5a. **Letter case.** Whether letter case tells two paths apart
     depends on the database the site runs on. The test installs run on
     PostgreSQL, so scenario 1's steps on a path in capitals give the
     PostgreSQL answers. <sup>d</sup> <sup>td17</sup>
     - **On a PostgreSQL site** a path is matched letter for letter.
       "ARTS" beside "arts" saves (Fields, "Path"), and each address opens
       its own category. An address that matches a path only when letter
       case is ignored ("category/Arts" while the paths are "arts" and
       "ARTS") answers the not-found page of Rule 13. A path changed only
       in letter case ("science" to "SCIENCE") moves the page like any
       other change.
     - **On a MySQL or MariaDB site** letter case is ignored. "ARTS"
       beside "arts" is refused as taken (Fields, "Path"). A category's
       address opens it in any capitals: "category/ARTS", "category/Arts"
       and "category/aRtS" all open the category whose path is "arts". A
       path changed only in letter case ("science" to "SCIENCE") saves,
       and the old address still opens the category.
6. **Editing.** "Edit" opens the category's window filled with its saved
   values, its editors ticked. Everything the window holds can change;
   the category's place in the tree cannot (Rule 1). <sup>d</sup>
7. **Deleting.** "I understand the consequences, delete this category"
   stays grayed out until the box holds the category's name exactly as
   the tab shows it. Pressed, it deletes the category and every
   sub-category below it, at every level, and removes them from every
   article that was placed in them; the articles themselves stay as they
   are. A second dialog, "Category Deleted", then reads ""{name}" and its
   {n} sub-categories have been successfully deleted." and "All
   submissions previously tagged under these categories are now
   unassigned. You can reassign them from the submission details page.",
   with the button "Back to Categories", and the tab no longer lists them.
   The deleted categories' addresses answer the not-found page of Rule 13.
   "Cancel" closes the first dialog and deletes nothing. <sup>e</sup>
   <sup>td6</sup>

**The category's page**

8. **What the page lists.** The page lists every published article that
   any of its published versions places in this category itself, not
   only its current version (Rule 8b); an article placed only in one of
   its sub-categories is not listed on it ⚠ [A3](#a3). A scheduled
   article {OJS} and a submission still in the workflow are never listed.
   <sup>l</sup> <sup>td14</sup> <sup>td18</sup>
   - 8a. **Joining and leaving.** A published article joins the page once
     the site's background jobs have run after its publication (by hand on
     a test install), the same refresh that makes it findable in search
     ([Search](U15-search.md), Rule 12). Until then it is missing from the
     list and the count ("0 Items" when nothing else is listed), while the
     article's own page already names the category. An unpublished article
     ("Unpublish"; "Unpost" on a preprint server) leaves the page at once.
     <sup>l</sup> <sup>td14</sup>
   - 8b. **An article with several versions.** An article's own page shows
     its current version and names that version's categories, but the
     category pages count every published version. After a new version
     is published without a category its earlier version had ("Create
     New Version";
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     Rule 11), that category's page still lists the article, and the
     summary's title opens the article's page, which names only the new
     version's categories ⚠ [A27](#a27). Only unpublishing the earlier version takes
     the article off that page (Rule 8c). <sup>l</sup> <sup>td18</sup>
   - 8c. **Publishing or unpublishing a version.** Publishing a new
     version of a listed article ("Publish"; "Post" on a preprint server)
     takes the article off the pages of all its categories, its earlier
     version's and its new version's alike ("0 Items" when nothing else
     is listed), until the site's background jobs have run; then it is
     listed on each of them again (Rule 8b). Unpublishing ("Unpublish"; "Unpost") only an
     earlier version, while a later one stays published, takes the
     article off every category page at once, the current version's
     included; once the jobs have run it is listed again, on the current
     version's categories alone. <sup>l</sup> <sup>td18</sup>
9. **Paging, and the empty page.** The list shows as many articles as the
   journal's "Items per page" and then pages: under the list, "{first} -
   {last} of {total} items" and the page numbers, as the lists of
   [Appearance & theming](U10-appearance-and-theming.md) (Rules 29, 30)
   describe; a press's category page shows only its first page
   ([Appearance & theming](U10-appearance-and-theming.md#omp2) records
   it). An empty category still shows "0 Items", then "0 - 0 of 0 items"
   (a screen reader also hears the heading "All Items"); {OMP}: "0
   Titles", the visible heading "All Books", nothing under it. The message
   "Nothing has been published in this category yet." ("No titles have
   been published yet." on a press) never shows ⚠ [A1](#a1).
   <sup>g</sup> <sup>td7</sup> <sup>td8</sup>
   - 9a. **A page number past the last one.** A page the category does
     not have, opened by typing its address (a one-page category's
     address followed by "?categoryPage=2"), should answer the not-found
     page of Rule 13. Instead the category's page opens with no article
     listed ⚠ [A23](#a23). For a category holding one article, a
     journal's and a preprint server's page reads "1 Items" and, where
     the list would be, "26 - 1 of 1 items", a range that starts after
     its end, with no page numbers; {OMP}: "1 Titles", the visible
     heading "All Books", nothing under it. <sup>td16</sup>
10. **The order of the list.** The category's "Order of articles" is meant
    to set the order of this page. It does not: whatever it is set to, the
    page lists the articles in the same order ⚠ [A2](#a2). A press lists
    first every book featured anywhere on the press, in its catalog, a
    series or another category, not only the books featured in this
    category ([Catalog management](U70-catalog-management.md#a10), its
    A10; [Catalog browse](U68-catalog-browse.md), its Rule 14).
    <sup>i</sup> <sup>td9</sup>
11. **The breadcrumb.** "Home" links to the journal's home page and the
    parent's name to the parent's page; the category's own name is not a
    link. Only the nearest parent is named: the page of a third-level
    category skips the top-level one ⚠ [A5](#a5). <sup>g</sup>
    <sup>td10</sup>
12. **The picture.** With a "Cover Image" set, the page shows a copy of
    it, reduced only when larger than 1024 × 1024 pixels on a journal and
    a preprint server (a 400 × 400 picture is kept whole); the theme draws
    it in a narrow column beside the description. <sup>pr13242</sup>
    The picture is not a link: the full-size picture has an address, but
    nothing on the page leads to it ⚠ [A6](#a6). The picture is kept as
    a file named after the category with the picture's own ending
    (".png" for a PNG), and a visitor who saves the full-size picture from
    its address gets that name; the name currently has no ending ⚠
    [A25](#a25). The "Alternate text"
    typed in the window is used nowhere: a screen reader hears "null" for the picture on a journal and
    a preprint server, the category's name on a press ⚠ [A7](#a7). A
    press shows the picture as a journal does, a picture carried over by
    the upgrade from 3.5 included. <sup>g</sup> <sup>td11</sup> <sup>f-omp1</sup>
    - 12a. **A category with no picture.** The small copy's address (the
      footnote gives it), typed for a category with no "Cover Image",
      should answer the not-found page of Rule 13. On a journal, a
      preprint server and a press it never finishes loading: the server
      fails ⚠ [A22](#a22). <sup>td15</sup>
13. **An unknown path.** A category address whose path no category of the
    journal has answers a bare page reading "404 Not Found", with no
    header and no links, as an unknown article's or preprint's address
    does. Letter case counts on PostgreSQL only: there "category/Arts" for
    a category with the path "arts" answers this page, while on MySQL and
    MariaDB it opens that category (Rule 5a).
    <sup>g</sup> <sup>td17</sup>

**The "Browse" block**

14. **On a journal and a preprint server.** Placed in the sidebar
    (Settings bullet 7), the block lists every category of the journal as
    a nested list: the top-level categories, each with its sub-categories
    under it, at every level. Each name links to its category's page. On a
    category's page the block marks that category's link: grayed, with a
    grey bar at its left. While the block is in the sidebar, the last step
    of every page's breadcrumb ("About the Journal", a category's name) is
    drawn the same way; without the block it is plain grey text
    ⚠ [A20](#a20). With no category at all, the block still shows
    "Browse" and the line "Categories", with nothing under it
    ⚠ [A10](#a10). <sup>h</sup> <sup>td12</sup>
15. **On a press** {OMP}. While its "Settings" keep "Categories" ticked
    (Settings bullet 8), the block lists every category of the press as
    links in one alphabetical run: a sub-category is indented one step,
    the same at every depth, and stands where its name falls, not under
    its parent ⚠ [OMP2](#omp2). On a category's page the block marks that
    category's link as a journal's does. With no category the line
    "Categories" is left out. The block's "New Releases" link and "Series"
    list belong to *Catalog browse*. <sup>h</sup> <sup>td12</sup>

**Placing an article in categories**

16. **The picker.** Typing in the box offers the categories whose line of
    parents contains the typed letters, in any case: "sci" offers
    "Applied Science", "Applied Science > Computer Science", "Applied
    Science > Computer Science > Computer Vision" and "Applied Science >
    Engineering". Choosing one adds a chip that reads the same line, with
    a button ("Remove {line}") that removes it again; a category already
    chosen is not offered twice. <sup>f</sup> <sup>td4</sup>
    - 16a. **The window.** "Select Categories" opens its window with the
      chosen categories ticked; ticking and unticking there and pressing
      the window's "Save" replaces the chips with the ticked categories,
      and its "Close" leaves the chips as they were. The window's arrow
      column has a heading only a screen reader reads, the raw code
      "##common.expand##" ⚠ [A12](#a12). <sup>f</sup> <sup>td4</sup>
    - 16b. **Saving the choice.** On the Publication Settings, "Preprint
      entry" and "Catalog Entry" pages the choice is stored only by the
      page's own "Save", and it belongs to the version shown. Moving to
      another page of the version, or reloading, with the choice changed
      and not saved asks nothing and, on return, the field shows the
      version's saved categories again ("Selected: None" when none were
      saved). <sup>f</sup> <sup>td4</sup> <sup>td18</sup>
    - 16c. **An unscheduled article** {OJS}. On a journal with at least
      one issue, the Publication Settings page of an article not yet
      scheduled also holds "Issue Assignment"; with no issue chosen there,
      the page's "Save" is refused ("Please correct one error.", "Go to
      Issue: This field is required.") until an issue or "Don't Assign To
      An Issue" is chosen
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
      Fields). The chosen categories stay on screen meanwhile. On a
      journal with no issue the page has no "Issue Assignment" and its
      "Save" asks for no issue (Rule 15 there). <sup>f</sup>
17. **What placing an article does.** From the page's "Save" on, the
    submission lists' "Categories" filter finds the submission
    ([Submissions dashboard (editorial)](U23-submissions-dashboard.md)).
    The filter finds only submissions placed in the chosen category
    itself: one placed in "Computer Vision" is found under "Computer
    Vision", not under its parent "Applied Science". Once the version is
    published, the article is listed on each of its categories' pages
    (Rule 8) and its own page names the categories, a preprint's page a
    sub-category after its parent ("Computer Science > Computer Vision";
    [Article landing page & reading](U13-article-landing-page-and-reading.md)).
    <sup>f</sup>
18. **"Editorial Assignments".** When a submission arrives carrying a
    category, every user ticked under that category's "Editorial
    Assignments" is meant to be assigned to it in the ticked role,
    alongside the editors of its section; the assignment itself, its email
    and its limits are [Submission wizard](U21-submission-wizard.md)'s and
    [Stage participants](U35-stage-participants.md)'s (Rule 12 there).
    <sup>k</sup>
    - 18a. **Only on the first journal created.** On any other journal
      or press nobody is assigned ⚠ [A13](#a13). With an editor ("Eve
      Editor") ticked, the tab's "Assigned To" reading her name, a
      submission sent through the wizard with the category picked
      ("Categories Arts" on the "Review" step) arrives with the author
      alone among its participants; the ticked editor gets no email, her
      dashboard reading "Assigned to me (0)", and the managers get the
      email "A new submission needs an editor to be assigned: "{title}"".
      On a journal the section's editors are not assigned either.
      <sup>td13</sup>
    - 18b. **Only on arrival.** Only the categories the author picked in
      the wizard count: a category an editor adds later, on the
      Publication Settings page, assigns nobody, and changing the ticks
      changes nothing for submissions already received ⚠ [A14](#a14).
      <sup>k</sup> <sup>td13</sup>

## Side effects

- Saving or deleting a category sends no email and raises no
  notification; the only message is the one on screen (Rules 4, 7).
  <sup>d</sup> <sup>e</sup>
- Deleting a category takes it, and every category below it, off every
  article at once: off the articles' pages, the category pages and the
  submission lists' filter (Rule 7). <sup>e</sup>
- A submission arriving with a category is meant to assign that
  category's "Editorial Assignments" editors and send what an automatic
  assignment sends ([Stage participants](U35-stage-participants.md), Rule
  12); on any journal but the first created it assigns and sends
  nothing (Rule 18a, [A13](#a13)). <sup>k</sup> <sup>td13</sup>
- An article's place on a category page follows the search index's
  background refresh after each publication, a new version's included:
  until it runs, an article whose new version was just published is off
  every category page it was on (Rules 8a, 8c; [Search](U15-search.md), Side effects).
  <sup>l</sup>

## Settings that modify behavior

1. **"Categories"** (Settings › Workflow › Submission › "Metadata", under
   "Should the submitting author be asked to select a category when they
   make a new submission?"; "No, do not show authors this field."). "Yes,
   add a categories field to the submission wizard.": the wizard's "For
   the Editors" step ("For Readers" on a preprint server) offers the
   picker while the journal has a category
   ([Submission wizard](U21-submission-wizard.md)), and the categories
   the author picks are meant to bring their editors (Rule 18,
   [A13](#a13)). <sup>m</sup>
2. **"Editorial Assignments"** {OJS OMP} (a category's window; nothing
   ticked). A ticked user: Rule 18, on the first journal created only
   ([A13](#a13)). <sup>k</sup>
3. **"Order of articles"** (a category's window; "Publication date (newest
   first)"). Another choice: Rule 10. <sup>i</sup>
4. **"Description"** and **"Cover Image"** (a category's window; empty).
   Set: Rules 9 and 12. <sup>d</sup>
5. **"Items per page"** and **"Page links"** (Settings › Website ›
   "Setup" › "Lists"; 25 and 10). Other numbers: Rule 9. <sup>m</sup>
6. **"Cover Image Max Width"**, **"Cover Image Max Height"** {OMP}
   (Settings › Website › "Appearance" › "Advanced"; 106 and 100), with
   the line "Images will be reduced when larger than this size but will
   never be blown up or stretched to fit these dimensions.". They are
   meant to size the small copy of a category's picture made at the
   category's next save, which the press's category page shows (Rule
   12). <sup>m</sup>
7. **"Browse Block"** (Settings › Website › "Plugins"; disabled on a new
   journal and preprint server, enabled on a new press) and its box in
   "Sidebar" (Settings › Website › "Appearance" › "Setup"; unticked).
   Enabled and ticked: Rules 14, 15; placement itself is
   [Appearance & theming](U10-appearance-and-theming.md)'s (Rules 23–25).
   <sup>m</sup>
8. **The press's "Browse Block" "Settings"** {OMP} (the Plugins list's
   "Settings" for "Browse Block", a window with the group "Browse
   Possibilities" and the boxes "New releases", "Categories" and
   "Series"; all three ticked). "Categories" unticked: the block lists no
   categories and leaves out the line "Categories" (Rule 15); the other
   two boxes: *Catalog browse*. With all three unticked, the placed block
   still shows "Browse" with nothing under it ⚠ [OMP4](#omp4).
   <sup>h</sup>
9. **"Include a listing of categories"** {OJS} (Settings › Website ›
   "Appearance" › "Theme", "Journal Content Organization"; unticked on a
   journal). Ticked: the home page's row of top-level categories,
   [Appearance & theming](U10-appearance-and-theming.md) (Rule 15). <sup>m</sup>

## Cross-feature interactions

- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens the Settings pages, and so the "Categories" tab.
- **[Appearance & theming](U10-appearance-and-theming.md)**: the home
  page's row of categories {OJS} (its Rule 15), "Items per page" and
  "Page links" (its Rules 29, 30), where the "Browse" block stands in the
  sidebar (its Rules 23–25), and the upload box of "Cover Image"; its
  OMP2 is a press's category page with no page links.
- **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the "Categories" links on an article's and a preprint's page, and the
  article summary each category page lists (its Rule 22).
- **[Search](U15-search.md)**: the index refresh that also decides when an
  article joins a category page (its Rule 12).
- **[Submission wizard](U21-submission-wizard.md)**: the "For the Editors"
  step's picker ("For Readers" on a preprint server) and the automatic
  assignment on arrival, which fails on every journal but the install's
  first ([its A8](U21-submission-wizard.md#a8), the same fault as
  [A13](#a13) here);
  **[Stage participants](U35-stage-participants.md)**: the email an
  automatic assignment sends.
- **[Submissions dashboard (editorial)](U23-submissions-dashboard.md)**,
  **[My submissions](U22-my-submissions.md)**,
  **[Reviewer's review](U28-reviewers-review.md)**: the "Categories"
  filter of their "Filters" windows, which uses this spec's picker.
- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#publication-tabs)**,
  **[Publication metadata](U40-publication-metadata.md#edit-gate)**,
  **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  who sees and may save the Publication Settings and "Preprint entry"
  pages, and the "Issue Assignment" an unscheduled article's page needs
  before it saves (Rule 16c); *Catalog management*: the press's "Catalog
  Entry" page.
- **[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)**:
  the press's "Category" menu item type and the breadcrumb frame.
- [Catalog browse](U68-catalog-browse.md): a press's "New Releases" and featured
  books on its category pages, and the "Browse" block's "New Releases"
  and "Series".
- [Sections](U17-sections.md): a preprint server's top-level category links
  on its home page and "Archives" page; its OPS5 is the "Archives" page
  typed past its last one, the same fault as [A23](#a23) here.
- [Monograph landing page](U69-monograph-landing-page.md): the category links on a book's
  page.

## Canonical scenarios

Every scenario runs on a scratch journal, press or preprint server with
throwaway accounts; scenario 5 also reads the seeded press. An article a
given names as published was published before the site's background jobs
last ran (Rule 8a), unless the given says otherwise. The accounts, their
passwords and the tooling recipe are in the footnote. <sup>s</sup>

1. **Build the category tree**

   Given: Journal Manager, on a scratch journal with no category, English
   and French as its form languages, an Editor named Eve Editor (on a
   journal or press) and a scratch article in Production, and a visitor,
   signed out, in a second browser.

   - **A journal with no category**: open Settings › Journal ›
     "Categories" (Settings › Press on a press, Settings › Server on a
     preprint server): a table headed "Categories", with "Add Category"
     at its top right and the columns "Category Name" and "Assigned To",
     reads "No Items". Open the article's workflow, then side menu
     "Publication" › the version › "Publication Settings" ("Catalog
     Entry" on a press; "Preprint" › the version › "Preprint entry" on a
     preprint server): the page has no "Categories" field (Fields, the
     tab and the picker).
   - **The window, and a save with nothing typed**: back on the tab,
     press "Add Category": a window titled "Add Category" opens from the
     right with "Save" at its foot, the button "French" at its top and
     the line "0/2 languages completed" under "Name" and under
     "Description". Press "Save": "This field is required." shows under
     "Name" and under "Path", the footer beside "Save" reads "Please
     correct 2 errors." with a "Go to" link for each box (as on Settings
     › Journal, see
     [Journal identity & about pages](U07-journal-identity-and-about-pages.md),
     Fields), and the window stays open (Fields, the category window;
     Rule 4).
   - **The window's fields, in two languages**: press "French": "Name in
     French" and "Description in French" show under the English boxes. Under
     "Path" stands the line "The category's URL will be:" with an address
     ending in "catalog/category/path" ("preprints/category/path" on a
     preprint server). "Order of articles" ("Order of monographs" on a press,
     "Order of preprints" on a preprint server) is set to "Publication date
     (newest first)". "Editorial Assignments" reads "Select the editorial
     users who should be assigned automatically to all new submissions to
     this category." with a list headed "Journal editor" ("Press editor" on a
     press) holding one box, "Assign Eve Editor as Journal editor" ("…as
     Press editor"), unticked; on a preprint server nothing stands under the
     sentence [OPS1](#ops1) (Fields).
   - **A top-level category**: type "Science" in "Name", "Sciences" in
     "Name in French" and "science" in "Path", tick "Assign Eve Editor as
     Journal editor" ("…as Press editor"; not on a preprint server) and
     press "Save": the window closes, "Category saved" shows at the top
     right, and the tab lists "Science", its "Assigned To" reading "Eve
     Editor" on a journal or press (Rule 4; Fields, the tab).
   - **Refused paths**: press "Add Category", type "Arts" in "Name" and
     "science" in "Path" and press "Save": the save is refused with "The
     category path already exists. Please enter a unique path." and the
     window stays open. Change "Path" to "my arts" and press "Save": it
     is refused with "The category path must consist of only letters and
     numbers." [A9](#a9). Change "Path" to "arts" and press "Save": the
     tab lists "Arts" (Fields, "Path"; Rule 4).
   - **A path in capitals**: add "Crafts" with the path "ARTS" the same
     way: on a PostgreSQL site, the test installs' database, it saves,
     beside "Arts" with its path "arts" (Fields, "Path"; Rule 5a).
   - **The same path on MySQL or MariaDB**: on a MySQL or MariaDB site,
     "Crafts" with the path "ARTS" is refused instead, with "The category
     path already exists. Please enter a unique path." under "Path", and
     the window stays open. Change "Path" to "crafts" and press "Save":
     the tab lists "Crafts". The visitor opens the journal's address
     followed by "catalog/category/ARTS" ("preprints/category/ARTS" on a
     preprint server): the page headed "Arts" opens (Fields, the category
     window and "Path"; Rules 4, 5a).
   - **Sub-categories**: on the "Science" row press "More Actions": the
     menu reads "Add", "Edit" and "Delete Category". Press "Add": the
     window is titled "Add Category" and names no parent. Type "Physics"
     in "Name" and "physics" in "Path" and press "Save": the "Science"
     row opens and shows "Physics" indented under it. On the "Physics"
     row press "More Actions" › "Add" and save "Optics" with the path
     "optics": the "Physics" row opens and shows "Optics" under it
     (Rules 1, 3).
   - **The arrows**: reload the page: the tab shows only "Arts",
     "Crafts" and "Science", in that order. Press the arrow on the
     "Science" row: "Physics" alone shows under it. Press the arrow on
     the "Physics" row: "Optics" shows. Press the arrow on the "Science"
     row: "Physics" and "Optics" are hidden. Press it again: "Physics"
     shows, and "Optics" still shows under it (Rules 2, 3).
   - **Edit**: on the "Science" row press "More Actions" › "Edit": the
     "Edit Category" window holds "Science" in "Name", "science" in "Path"
     and, on a journal or press, "Assign Eve Editor as Journal editor"
     ("…as Press editor") ticked; press "French": "Name in French" holds
     "Sciences". Type "Work in the natural sciences." in "Description",
     upload a 400 × 400 PNG in "Cover Image", change "Path" to
     "natural-science" and save: "Category saved" shows (Rules 4, 6).
   - **The visitor's page, with its description and picture**: the visitor
     opens the journal's address followed by
     "catalog/category/natural-science" ("preprints/category/" on a preprint
     server): the breadcrumb reads "Home" then "Science", "Home" a link and
     "Science" not; the page is headed "Science"; it shows a small copy of
     the picture, on a press as on a journal, and "Work in the natural
     sciences."; on a journal and a preprint server the copy is the whole
     400 × 400 picture, drawn no larger; "Subcategories" lists "Physics" alone, as a link
     (Fields, the category's page; Rules 11, 12).
   - **Nothing listed yet**: the same page reads "0 Items" ("0 Titles"
     on a press) and lists no article and none of Rule 9's empty-category
     messages [A1](#a1).
   - **The old address and the address in capitals**: the address ending
     in "category/science" shows a bare page reading "404 Not Found",
     with no header and no links. The address ending in "category/arts"
     opens the page headed "Arts", and, on PostgreSQL, the one ending in
     "category/ARTS" the page headed "Crafts" (Rules 5, 5a, 13; Fields,
     "Path").
   - **A path changed only in letter case, and an address in other
     capitals** (Journal Manager): on the "Science" row press "More
     Actions" › "Edit", change "Path" from "natural-science" to
     "NATURAL-SCIENCE" and press "Save": "Category saved" shows. The
     visitor opens the address ending in "category/NATURAL-SCIENCE": the
     page headed "Science" opens. On a PostgreSQL site the old address,
     ending in "category/natural-science", and the address ending in
     "category/Arts" each show the bare page reading "404 Not Found"; on
     a MySQL or MariaDB site the one ending in "category/natural-science"
     opens the page headed "Science" and the one ending in
     "category/Arts" the page headed "Arts" (Rules 4, 5, 5a, 13).
   - **Control**: the article's "Publication Settings" page ("Catalog
     Entry", "Preprint entry"), reloaded, now holds "Categories" under
     "Placement", with "Selected: None" and the button "Select
     Categories" (Fields, the picker). <sup>s</sup>

2. **Delete a category with sub-categories**

   Given: Journal Manager, on a scratch journal with the categories
   "Arts" and "History" (path "history"), "History" holding "Modern
   History" ("modern-history"), which holds "Cold War" ("cold-war"), the
   article "Empires" published in "History" and the article "Wall
   Posters" published in "Cold War" and "Arts", and a visitor, signed
   out, in a second browser.

   - **The dialog**: open Settings › Journal › "Categories" and, on the
     "History" row, press "More Actions" › "Delete Category": a dialog
     headed "Are you absolutely sure you want to delete "History"
     category?" reads "Warning: Deleting this category will remove all 2
     sub-categories within it.", then "This action cannot be undone.
     Deleting the category will:" with the two points "Permanently remove
     all nested sub-categories" and "Unassign this category from any
     submissions currently using it", then "This will not delete the
     submissions themselves — they will simply be left without a
     category." and "To confirm, please type the name of the category
     "History" below to proceed", a text box [A18](#a18), the button "I
     understand the consequences, delete this category", grayed out, and
     "Cancel" (Fields, the delete dialog).
   - **"Cancel"**: press "Cancel": the dialog closes and the tab still
     lists "History" (Rule 7).
   - **The name typed**: open the dialog again and type "history" in the
     box: the delete button stays grayed out. Change the box to
     "History": the button can be pressed (Rule 7).
   - **Deleted**: press "I understand the consequences, delete this
     category": a second dialog, "Category Deleted", reads ""History"
     and its 2 sub-categories have been successfully deleted." and "All
     submissions previously tagged under these categories are now
     unassigned. You can reassign them from the submission details
     page." with the button "Back to Categories". Press it: the tab lists
     "Arts" and no longer "History" (Rule 7).
   - **The visitor's side**: the visitor opens the article "Empires": it
     still opens and no longer names "History" among its categories;
     "Wall Posters" still opens and names "Arts" alone. The addresses
     ending in "category/history", "category/modern-history" and
     "category/cold-war" each show the bare page reading "404 Not Found"
     (Rules 7, 13; Side effects).
   - **The submission lists' filter**: on the Dashboard's "Active
     submissions", press "Filters", then "Select Categories" under
     "Categories": the window lists "Arts" alone (Side effects).
   - **No email, no notice**: the mail catcher holds no email sent by
     the delete, and the header's Tasks count is what it was before
     (Side effects).
   - **Control**: "Arts", never deleted, still opens for the visitor and
     still lists "Wall Posters" (Rule 7). <sup>s</sup>

3. **Place an article in categories**

   Given: a Section Editor assigned to a scratch article in Production,
   and the Journal Manager, on a scratch journal with the categories
   "Arts" and "Applied Science", "Applied Science" holding "Computer
   Science", which holds "Computer Vision", and "Engineering"; on a
   journal, also one published issue.

   - **The field**: Section Editor: open the article's workflow, then
     side menu "Publication" › the version › "Publication Settings"
     ("Catalog Entry" on a press; "Preprint" › the version › "Preprint
     entry" on a preprint server): under "Placement" stands "Categories"
     with "Assign categories to help organize and filter this
     publication.", a typing box reading "Selected: None" and the button
     "Select Categories" (Fields, the picker).
   - **Typing**: type "sci" in the box: it offers "Applied Science",
     "Applied Science > Computer Science", "Applied Science > Computer
     Science > Computer Vision" and "Applied Science > Engineering".
     Choose "Applied Science > Computer Science > Computer Vision": a chip
     reads the same line, with a button "Remove Applied Science > Computer
     Science > Computer Vision". Type "SCI": the box offers the other
     three lines alone (Rule 16).
   - **Leaving without saving**: open "Title & Abstract" in the side
     menu, then "Publication Settings" ("Catalog Entry", "Preprint
     entry") again: nothing asks, and the field reads "Selected: None"
     (Rule 16b).
   - **The "Select Categories" window**: press "Select Categories": a
     window headed "Select Categories" opens from the right, with a
     column "Name" listing the five categories as a tree, "Applied
     Science" and "Arts" in bold, each category with a box, every branch
     open and nothing ticked. Tick "Computer Vision" and "Arts" and press
     the window's "Save": the field shows two chips, "Arts" and "Applied
     Science > Computer Science > Computer Vision" (Fields, the "Select
     Categories" window; Rule 16a).
   - **The window's "Close"**: press "Select Categories" again: "Arts"
     and "Computer Vision" are ticked. Untick "Arts" and press "Close":
     both chips are still there (Rule 16a).
   - **"Issue Assignment"** {OJS}: press the page's "Save": it is refused
     with "Please correct one error." and "Go to Issue: This field is
     required.", and both chips stay. Choose "Don't Assign To An Issue"
     under "Issue Assignment" (Rule 16c).
   - **Saved**: press the page's "Save", then reload the page: the two
     chips are back (Rule 16b).
   - **A saved category removed, not saved**: press "Remove Arts" on the
     "Arts" chip, open "Title & Abstract" in the side menu, then
     "Publication Settings" ("Catalog Entry", "Preprint entry") again:
     nothing asks, and the field holds both chips again, "Arts" and
     "Applied Science > Computer Science > Computer Vision" (Rule 16b).
   - **The filter** (Journal Manager): on the Dashboard's "Active
     submissions", press "Filters", choose "Arts" under "Categories" and
     apply the filter (see
     [Submissions dashboard (editorial)](U23-submissions-dashboard.md),
     scenario 5): the article is listed. With "Computer Vision" alone it
     is listed; with its parent "Applied Science" alone it is not (Rule
     17).
   - **Control**: the same "Arts" filter, applied before "The field",
     did not list the article (Rule 17). <sup>s</sup>

4. **The author picks categories while submitting**

   Given: Journal Manager and an Author, on a scratch journal with the
   categories "Arts" and "Science" and its "Categories" setting as a new
   journal has it, the Author on the "For the Editors" step ("For
   Readers" on a preprint server) of their own draft.

   - **The setting**: Journal Manager: open Settings › Workflow ›
     Submission › "Metadata": "Categories", under "Should the submitting
     author be asked to select a category when they make a new
     submission?", is set to "No, do not show authors this field."
     (Settings bullet 1).
   - **"Yes"**: choose "Yes, add a categories field to the submission
     wizard." and press "Save" (Settings bullet 1).
   - **The Author's step**: the Author reloads the page: the wizard
     reopens on its first step, "Upload Files"
     ([Submission wizard](U21-submission-wizard.md), Rule 8). The Author
     presses "Continue" through "Details" and "Contributors" back to "For
     the Editors" ("For Readers"): the step now holds "Categories" with
     the line "Select only the categories that are
     appropriate for your submission.", a typing box reading "Selected:
     None" and the button "Select Categories" (Fields, the picker;
     Actors row 3).
   - **A category picked**: type "ar" in the box: it offers "Arts".
     Choose it: a chip reads "Arts", with a button "Remove Arts"
     (Rule 16).
   - **"Review"**: press "Continue": the "Review" step lists
     "Categories" with "Arts" (Fields, the picker).
   - **The editor's side**: the Author submits the draft (see
     [Submission wizard](U21-submission-wizard.md), scenario 2). The
     Journal Manager opens the new submission's workflow, then side menu
     "Publication" › the version › "Publication Settings" ("Catalog
     Entry" on a press; "Preprint" › the version › "Preprint entry" on a
     preprint server): "Categories" holds the chip "Arts" (Rules 16,
     18).
   - **Control**: before the "Save" on Settings, the Author's step had
     no "Categories" field (Settings bullet 1). <sup>s</sup>

5. **A visitor browses by category**

   Given: a visitor, signed out, on a scratch journal whose "Items per
   page" is 2, with the category "Science" holding "Astronomy" and
   "Physics", the articles "Sun Study" and "Moon Study" published in
   "Science", "Alpha Result", "Beta Result" and "Gamma Result" published
   in "Physics", and "Draft Theory" placed in "Physics" but still in the
   workflow; on a press, also the seeded press.

   - **A parent's page**: open the journal's address followed by
     "catalog/category/science" ("preprints/category/science" on a
     preprint server): the breadcrumb reads "Home" then "Science",
     "Home" a link to the journal's home page and "Science" not a link;
     the page is headed "Science"; "Subcategories" lists "Astronomy" and
     then "Physics", each a link; the list below shows "Sun Study" and
     "Moon Study" (Fields, the category's page; Rules 2, 8, 11).
   - **A sub-category's page, over two pages**: press "Physics" under
     "Subcategories": the breadcrumb reads "Home", "Science", "Physics",
     "Science" now a link; the page is headed "Physics", reads "3 Items" and
     has no "Subcategories". The list shows two of the three articles,
     then "1 - 2 of 3 items" and the page numbers; press "2": the list
     shows the third article and "3 - 3 of 3 items" (Fields, the
     category's page; Rules 8, 9, 11).
   - **A press's page** {OMP}: the same page reads "3 Titles", shows the
     heading "All Books" over the first two books and no page numbers
     ([Appearance & theming](U10-appearance-and-theming.md#omp2) records
     the missing pages) (Fields, the category's page; Rule 9).
   - **Back up the breadcrumb**: press "Science" in the breadcrumb:
     "Science"'s page opens again (Rule 11).
   - **An unknown address**: open the journal's address followed by
     "catalog/category/nowhere" ("preprints/category/nowhere"): a bare
     page reads "404 Not Found", with no header and no links (Rule 13).
   - **The seeded press's pages** {OMP}: open the seeded press's address
     followed by "catalog/category/applied-science": the page is headed
     "Applied Science", the breadcrumb reads "Home" then "Applied
     Science", a count ending in "Titles" shows, and "Subcategories"
     lists "Computer Science" and "Engineering" (Rule 9).
   - **Control**: "Draft Theory", placed in "Physics" but still in the
     workflow, is listed on neither page, and "Physics" counts 3
     (Rule 8). <sup>s</sup>

6. **An article joins and leaves a category's page**

   Given: Journal Manager and a visitor, signed out, on a scratch journal
   with the category "Science", in which "Sun Study", "Moon Study" and,
   after the jobs last ran, "Late Study" were published, and the
   category "Oceans", in which "Star Study" was published, with a second
   version of "Star Study", not yet published, placed in "Oceans" like
   the first (a new version that leaves a category is [A27](#a27)).

   - **Before the jobs run**: the visitor opens "Science"'s page (page
     loads run no jobs): it reads "2 Items" ("2 Titles" on a press) and
     lists only "Sun Study" and "Moon Study". The visitor opens "Late
     Study"'s own page: it names "Science" among its categories (Rule 8a).
   - **After the jobs run**: run the site's background jobs (the footnote
     says how); the visitor reloads "Science"'s page: it reads "3 Items"
     ("3 Titles") and lists "Late Study" too (Rule 8a; Side effects).
   - **Unpublished** (Journal Manager): open "Moon Study"'s workflow and
     unpublish it ("Unpublish"; "Unpost" on a preprint server; see
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     scenario 3). The visitor reloads "Science"'s page at once: it reads
     "2 Items" ("2 Titles") and no longer lists "Moon Study" (Rule 8a).
   - **A new version published**: the visitor opens "Oceans"'s page: it
     lists "Star Study". Journal Manager: open "Star Study"'s workflow,
     open its second version from the side menu and publish it
     ("Publish"; "Post" on a preprint server; see
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     scenario 5). The visitor reloads "Oceans"'s page at once: it reads
     "0 Items" ("0 Titles" on a press) and lists no article. Run the
     site's background jobs; the visitor reloads the page: it lists "Star
     Study" again (Rule 8c; Side effects).
   - **The earlier version unpublished** (Journal Manager): open "Star
     Study"'s first version from the side menu and unpublish it
     ("Unpublish"; "Unpost"; see
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     scenario 3), its second version staying published. The visitor
     reloads "Oceans"'s page at once: it reads "0 Items" ("0 Titles") and
     lists no article. Run the site's background jobs; the visitor
     reloads the page: it lists "Star Study" again, placed there now by
     its second version alone (Rules 8, 8c).
   - **Control**: "Sun Study" stayed listed throughout (Rule 8).
     <sup>s</sup>

7. **The "Browse" block on a journal** {OJS OPS}

   Given: Journal Manager, on a scratch journal (preprint server) with
   French among its languages and the categories "Arts" (in French
   "Beaux-arts"), "Zoology" ("Animaux"), "Science" ("Sciences") holding
   "Physics" ("Physique"), which holds "Optics" ("Optique"), and
   "Mathematics", named in English only, and a visitor, signed out, in a
   second browser.

   - **The plugin**: open Settings › Website › "Plugins" › "Installed
     Plugins": "Browse Block" is unticked. Tick it (Settings bullet 7).
   - **Placed**: reload the page and open "Appearance" › "Setup":
     "Sidebar" holds the box "Browse Block", unticked. Tick it and press
     "Save" (Settings bullet 7; see
     [Appearance & theming](U10-appearance-and-theming.md), scenario 4).
   - **The block**: the visitor opens the journal's address followed by
     "catalog/category/arts" ("preprints/category/arts" on a preprint
     server): the sidebar holds a block headed "Browse" with the line
     "Categories" and under it "Arts", "Mathematics", "Science" and
     "Zoology", in that order, "Physics" under "Science" and "Optics"
     under "Physics", each a link; the "Arts" link is grayed, with a grey
     bar at its left (Rules 2, 14).
   - **Another category's link**: press "Optics": its page opens, and the
     block marks the "Optics" link alone (Rule 14).
   - **In French**: open the same address with "fr_CA/" before
     "catalog" ({journal address}/fr_CA/catalog/category/arts): the block
     lists "Animaux", "Beaux-arts" and "Sciences", then "Mathematics"
     last, with "Physique" under "Sciences" (Rule 2).
   - **Control**: before the "Save", the visitor's "Arts" page had no
     "Browse" block (Settings bullet 7). <sup>s</sup>

8. **The press's "Browse" block** {OMP}

   Given: Press Manager, on a scratch press with the categories "Arts"
   and "Science", "Science" holding "Physics", and a visitor, signed
   out, in a second browser.

   - **Placed**: open Settings › Website › "Appearance" › "Setup":
     "Sidebar" holds the box "Browse Block", unticked. Tick it and press
     "Save" (Settings bullet 7).
   - **The block**: the visitor opens the press's address followed by
     "catalog/category/arts": the sidebar's
     "Browse" block holds the line "Categories" and the links "Arts", "Physics" and "Science",
     "Physics" indented one step and not under "Science" [OMP2](#omp2);
     the "Arts" link is grayed, with a grey bar at its left (Rule 15).
   - **Another category's link**: press "Science": its page opens, and
     the block marks the "Science" link (Rule 15).
   - **"Categories" unticked**: open Settings › Website › "Plugins" and
     press "Settings" on the "Browse Block" row: a window holds the group
     "Browse Possibilities" with the boxes "New releases", "Categories"
     and "Series", all three ticked. Untick "Categories" and save the
     window. The visitor reloads the page: the block has no line
     "Categories" and no category link (Settings bullet 8; Rule 15).
   - **Control**: "Arts"'s own page still opens, headed "Arts": only the
     block lost its list (Settings bullet 8). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - {OMP} the press's "Browse" read as a level-2 heading
    ([OMP3](#omp3)): the guard the issue report proposes [report 2026-10-02]
  - {OMP} the press's "Browse" block nesting "Computer Vision" under
    "Computer Science" under "Applied Science" ([OMP2](#omp2)): the guard
    the issue report proposes [report 2026-10-02]
  - {OJS OPS} the breadcrumb's last step without a left border while the
    "Browse" block is placed ([A20](#a20)): the guard the issue report
    proposes [report 2026-10-02]
  - {OJS OPS} a journal or server with no category showing no "Browse"
    block once it is placed ([A10](#a10)): the guard the issue report
    proposes [report 2026-10-02]
  - a category's picture linking to its full-size version and carrying
    its alternate text ([A6](#a6), [A7](#a7)): the guard the issue report
    proposes [report 2026-10-02]
  - a file that is not a picture put in "Cover Image", leaving no preview
    and no request ([A17](#a17)): the guard the issue report proposes [report 2026-10-02]
  - a category's "Order of articles" set to "Title (A-Z)" and "Title
    (Z-A)" over three items, the page following each ([A2](#a2)): the
    guard the issue report proposes [report 2026-10-02]
  - a category's ticked editor assigned to a new submission on a journal
    or press other than the first created ([A13](#a13)): the guard the
    issue report proposes [report 2026-10-02]
  - {OPS} a server's category naming a moderator, and a preprint in it
    assigned to them ([OPS1](#ops1)): the guard the issue report proposes [report 2026-10-02]
  - the delete dialog's confirmation box found by its name
    ([A18](#a18)): the guard the issue report proposes [report 2026-10-02]
  - the "Select Categories" window's column headings read as a screen
    reader hears them ([A12](#a12)): the guard the issue report proposes [report 2026-10-02]
  - a "Categories" tab row opened from the keyboard, its arrow's name
    read before and after ([A11](#a11)): the guard the issue report
    proposes [report 2026-10-02]
  - a category with one item reading "1 Item" ([A19](#a19)): the guard
    the issue report proposes [report 2026-10-02]
  - an empty category's page showing its "Nothing has been published"
    message ([A1](#a1)): the guard the issue report proposes [report 2026-10-02]
  - a category's "Path" with "/" refused on save ([A8](#a8)): the guard
    the issue report proposes [report 2026-10-02]
  - a category's "Name" changed, the window closed without saving, and
    the row and the reopened "Name" checked ([A16](#a16)): the guard the
    issue report proposes [report 2026-10-02]
  - a category's "Path" refused with a message that names the characters
    a saved path may hold ([A9](#a9)): the guard the issue report
    proposes [report 2026-10-13]
  - the small picture's address of a category with no picture
    answering "404 Not Found" ([A22](#a22)): the guard the issue report
    proposes [report 2026-10-13]
  - a PNG whose picture data is cut short, which uploads like a sound
    one (not a file holding no picture, [A17](#a17)), as a category's "Cover
    Image" refused at "Save" with "An invalid image was uploaded.
    Accepted formats are .png, .gif, or .jpg." under "Cover Image", and
    no category created ([A24](#a24)): the guard the issue report
    proposes [report 2026-10-13]
  - {OJS OPS} a PNG saved as a category's "Cover Image", its full-size
    picture's address offering it under a name ending in ".png"
    ([A25](#a25)): the guard the regression report proposes [upstream 2026-10-19]
- **Register carries it**:
  - A2 ("Order of articles" set to another choice, with no effect on the
    page; Rule 10; Settings bullet 3)
  - A3 (an article placed only in a sub-category, missing from the
    parent's page; Rule 8)
  - A5 (a third-level category's breadcrumb, which skips the top level;
    Rule 11)
  - A8 (a path containing "/"; Fields, "Path")
  - A10 (the "Browse" block on a journal or preprint server with no
    category; Rule 14)
  - A11 (the tab's arrows from the keyboard and for a screen reader;
    Rule 3a; scenario 1 presses them with a pointer)
  - A13 (editors ticked under "Editorial Assignments" on any journal or
    press but the first created, where nobody is assigned; Rule 18a)
  - A14 (a category added on the Publication Settings page after the
    submission arrived, or its ticks changed later; Rule 18b)
  - A16 (the window's "Close" or Escape with an unsaved change; Fields,
    the category window)
  - A17 (a file that is not a picture put in "Cover Image"; Fields)
  - A18 (the delete dialog's box for a screen reader; Fields, the delete
    dialog; scenario 2 types in it)
  - A19 (a category with one item, "1 Items"; Fields, the category's
    page; the scenarios keep two items or more on every page they count)
  - A20 (the breadcrumb's grey bar while the "Browse" block is placed;
    Rule 14)
  - A21 (the "Path" help in "Edit Category" for a saved category;
    Fields, "Path"; scenario 1 reads it in "Add Category")
  - A22 (the small copy's address typed for a category with no picture;
    Rule 12a)
  - A23 (a page number typed past a category's last page; Rule 9a)
  - A24 (a damaged PNG as a category's "Cover Image"; Fields, "Cover
    Image")
  - A25 (a category's picture kept without its file ending; Rule 12)
  - A27 (a new version published without a category its earlier version
    had, the article still listed on that category's page; Rule 8b)
  - a press's "Cover Image Max Width" and "Cover Image Max Height"
    changed, and the small copy made to them (Settings bullet 6)
  - OMP3 (the press's "Browse" for a screen reader; Fields, the "Browse"
    block)
  - OMP4 (the press's "Browse" block with all three "Settings" boxes
    unticked; Settings bullet 8)
  - OPS1 ("Editorial Assignments" on a preprint server, with nothing to
    tick; Fields; scenario 1 passes it)
- **No seed**:
  - editors ticked under a category's "Editorial Assignments" assigned
    when a submission arrives in it, on the first journal created
    (Actors row 4; Rule 18; Settings bullet 2): that journal is the
    shared seeded one, which the scenarios only read, and every other
    journal assigns nobody (A13)
- **Owned by another feature**:
  - a save refused after the press, with its "Go to" link, "Jump to next
    error", "Save" grayed out and the notice "The form was not saved…"
    (Fields, the category window; scenario 1 reads the message under
    "Path"; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 3)
  - the roles without the Settings pages refused the "Categories" tab
    (Actors row 1; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - a Site Administrator without a role on a press or preprint server
    (Actors row 1; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md#a1)*, its A1)
  - {OJS} the Publication Settings page on a journal with no issue,
    which has no "Issue Assignment" (Rule 16c; *[Publish, schedule &
    versions](U49-publish-schedule-and-versions.md)*, scenario 13)
  - {OJS} "Include a listing of categories" ticked, the home page's row
    of top-level categories (Settings bullet 9; *[Appearance &
    theming](U10-appearance-and-theming.md)*, scenario 9)
  - {OPS} a preprint server's home-page row of top-level categories
    (Purpose; *Sections*)
  - {OPS} a preprint's page naming a sub-category after its parent (Rule
    17; *[Article landing page &
    reading](U13-article-landing-page-and-reading.md)*, scenario 1)
  - {OMP} a book featured in the press's catalog or a series, not in the
    category, listed first on the category's page (Rule 10; *[Catalog
    management](U70-catalog-management.md#a10)*, its A10)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-25), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A visitor opening an empty category sees "0 Items" and no "Nothing has been published" message | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A2](#a2) | A category's "Order of articles" has no effect: its public page keeps one order whatever is chosen | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | A category's picture is not a link; its full-size version is unreachable from the page | 🐞 | low | issues (claude), 2026-11-10 — re-verified |
| [A7](#a7) | The picture's "Alternate text" is used nowhere; a journal's page describes the picture as "null" | 🐞 | low | issues (claude), 2026-11-10 — re-verified |
| [A8](#a8) | A category path with "/" saves, but the category's links open another category's page or "404 Not Found" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | The path message says "only letters and numbers" while "-", "_", "." and "/" are accepted | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | A journal's "Browse" block with no category shows "Categories" over an empty list | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | On the Categories tab, keyboard users cannot open a category's sub-categories, and the arrows are misnamed | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | A screen reader announces the "Select Categories" window's arrow column as "##common.expand##" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A13](#a13) | A category's "Editorial Assignments" assign nobody on any journal or press but the first created | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A16](#a16) | A name changed and closed without saving comes back in the same category's next "Edit" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A17](#a17) | A file that is not a picture, put in any image upload box, leaves a broken preview and a request for "[object Event]" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A18](#a18) | The box where a manager types a category's name to delete it has no name for a screen reader | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A19](#a19) | A category with one item reads "1 Items" ("1 Titles" on a press) | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A20](#a20) | With the "Browse" block in a journal's sidebar, every page's breadcrumb gets a grey bar | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A22](#a22) | The picture address of a category with no picture never finishes loading | 🐞 | low · crash: server | issues (claude), 2026-11-10 — re-verified |
| [A23](#a23) | A category page number typed past the last page opens an empty page instead of "404 Not Found" | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A24](#a24) | A damaged PNG as a category's "Cover Image" fails "Save" halfway, with "An unexpected error has occurred"; a new category is saved without the picture | 🐞 | medium · crash: server | — |
| [A25](#a25) | A category's picture is stored as a file with no ending ("8-category", not "8-category.png"), and the full-size picture is offered under that name | 🐞 | minor | — |
| [A26](#a26) | On MySQL and MariaDB, a category with no name in the reader's language heads every category list {OJS OMP OPS} | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A27](#a27) | A category's page keeps listing an article whose current version left the category | 🐞 | user-visible | — |
| [OMP2](#omp2) | A press's "Browse" block lists sub-categories in one alphabetical run, not under their parents | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OMP3](#omp3) | A press's "Browse" block title is not a heading, so screen-reader users cannot reach it by heading | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [OMP4](#omp4) | A press's "Browse" block with nothing to list still shows as an empty box | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [OPS1](#ops1) | A preprint server's category offers no moderator to assign automatically, only an empty "Editorial Assignments" | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | A category's page leaves out the articles of its sub-categories | ❓ | minor | — |
| [A4](#a4) | A category cannot be moved to another parent or to the top level | ❓ | minor | — |
| [A5](#a5) | The breadcrumb names only the nearest parent | ❓ | minor | — |
| [A14](#a14) | A category added after a submission arrives brings no editors | ❓ | minor | — |
| [A21](#a21) | The "Path" help ends in the word "path", never in a saved category's own path | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — A visitor opening an empty category sees "0 Items" and no "Nothing has been published" message** · 🐞 · low.
A visitor who opens a category that holds nothing yet should read
"Nothing has been published in this category yet." on a journal or a
preprint server, and "No titles have been published yet." on a press.
Instead a journal's and a preprint server's page shows "0 Items" and
"0 - 0 of 0 items", and a press's page shows "0 Titles" and the heading
"All Books" with nothing under it.
The count line still says the category is empty, so the visitor only
misses the sentence. The fault is in each app's own category page,
which the default theme uses.
Since: 2026-01-09 · Basis: probe, 2026-10-02; the regression, code reading. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — A category's "Order of articles" has no effect: its public page keeps one order whatever is chosen** · 🐞 · medium.
A manager sets "Order of articles" ("Order of monographs" on a press,
"Order of preprints" on a preprint server) to "Title (A-Z)", expecting
the category's page to list its articles alphabetically. The page keeps
the same order whatever the choice. Every choice is ignored, the default
"Publication date (newest first)" included: the page asks the database
for no order at all.
The saved choice stays in the category's settings and every item is
still listed, but readers see the items in an order the journal did not
choose, and the manager is not told. Where the database returns them
oldest submission first, as on the test installs, and items were
published in the order they were submitted, a category at the default
lists its oldest items first, the reverse of its setting, so sites that
never touched the setting see it too.
Since: 2026-01-09 · Basis: probe, 2026-10-02; the regression, code reading. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — Sub-categories' articles stay off the parent's page** · ❓ · minor.
The page of "Applied Science" lists only the articles placed in "Applied
Science" itself; an article placed in its sub-category "Engineering" is
listed on "Engineering"'s page alone, so a parent whose articles all sit
in sub-categories reads "0 Items".
Question: should a category's page also list its sub-categories' articles? Lean: no, the page's own "Subcategories" links lead there, and the behavior predates the nesting of categories (read from the code), so it reads as intent.
Basis: probe, 2026-09-25; its age, code reading. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — A category stays under the parent it was made in** · ❓ · minor.
The category window offers no parent, so a category made at the wrong
level can only be deleted, with every sub-category and article placement
under it, and made again.
The earlier settings screen offered a "Parent Category" choice, unavailable on a category with sub-categories (read from the code).
Question: should the window offer the parent again? Lean: yes; deleting
and re-making a category loses its articles' placements.
Basis: probe, 2026-09-25; the earlier screen, code reading. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — The breadcrumb skips grandparents** · ❓ · minor.
The page of "Computer Vision" (under "Computer Science", under "Applied
Science") reads "Home / Computer Science / Computer Vision"; "Applied
Science" is not named.
Question: should the trail name every level? Lean: yes; categories nest to any depth since 2025 and the trail was written for one level (read from the code).
Basis: probe, 2026-09-25; the trail's history, code reading. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — The category picture is not a link** · 🐞 · low.
The picture on a category's page is meant to open its full-size version;
it is not a link, and nothing on the page leads to the full-size picture,
which answers only at its typed address.
Since: 2018 · Basis: probe, 2026-11-10; its age, code reading. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — The picture's alternate text is ignored** · 🐞 · low.
The window asks for "Alternate text" beside the picture, but no page uses
it: a screen reader hears "null" for the picture on a journal's and a
preprint server's category page, and the category's name on a press's.
Basis: probe, 2026-11-10; that no page at all uses it, code reading. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — A category path with "/" saves, but the category's links open another category's page or "404 Not Found"** · 🐞 · medium.
A manager adds a category with a path holding "/" ("applied-science/u16c4")
and presses "Save". The category is saved, but every link to it opens a
different page: the page of the category whose path is the part before the
"/" ("Applied Science"), or a bare "404 Not Found" when no category has
that path. The category's own page cannot be reached.
Readers who press the category in a list of sub-categories, on a book,
article or preprint page, or in a menu land on the wrong category, and
nobody is told. A press's series path with "/" breaks its links too.
Basis: probe, 2026-10-02. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — The path message understates what a path may hold** · 🐞 · low.
A refused path reads "The category path must consist of only letters and
numbers.", yet "-", "_", "." and "/" are accepted, and accented letters
such as "é" are refused; a manager who trusts the message avoids the
hyphens most readable addresses use. A press's series path gives the
same message for the same pattern (*[Sections](U17-sections.md)* OMP2).
Basis: probe, 2026-10-02. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — A journal's "Browse" block with no category shows "Categories" over an empty list** · 🐞 · low.
When a journal or preprint server has no category and its manager
places the "Browse" block in the sidebar, the block still shows its
heading and the line "Categories", with no link under it. On a press
the line is left out.
Visitors see a heading and a label that lead nowhere; the manager can
take the block out of the sidebar until there is a category.
Basis: probe, 2026-10-02. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — On the Categories tab, keyboard users cannot open a category's sub-categories, and the arrows are misnamed** · 🐞 · medium.
On Settings › Journal (Press, Server) › "Categories", a manager opens a
category's row with the arrow at its right end to reach its
sub-categories. The arrow works only with a mouse: Tab reaches it, but
Enter and Space do nothing. For a screen reader its name is "Expand
sub-categories" whether the row is open or closed. Rows with no
sub-categories also carry an arrow, invisible and named the same: Tab
stops on it, and it does nothing.
A manager who works from the keyboard cannot reach a sub-category's row
on the tab, so cannot edit or delete it, or add a category under it.
A screen reader user is also told the wrong thing about each arrow.
The "Select Categories" window has the same arrows. It opens from the
"Categories" field of the dashboard's "Filters", of a submission's
publication pages and of the submission wizard's "For the Editors" step.
There every row with sub-categories is open when the window opens, so a
keyboard user can still tick any category. But a row closed
with the mouse cannot be opened again from the keyboard, and every arrow
is named "Collapse", open or closed.
Basis: probe, 2026-10-02. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — A screen reader announces the "Select Categories" window's arrow column as "##common.expand##"** · 🐞 · low.
The "Select Categories" window lists the categories in a table whose last
column holds the arrows that open and close each row. A screen reader
announces that column's heading as the raw code "##common.expand##"
instead of a word. On screen the heading is empty.
The window opens from every "Categories" field: the dashboard's
"Filters", a submission's publication pages, and the submission wizard's
"For the Editors" step when the journal asks authors for categories.
Basis: probe, 2026-10-02. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — Category editors are assigned only on the first journal created** · 🐞 · medium.
A manager ticks editors under a category's "Editorial Assignments",
expecting them to be assigned to every new submission that arrives in
that category. On any journal or press but the first created, nobody
is: the submission arrives with the author alone among its participants,
the ticked editor gets no email and never sees it, and the managers get
the needs-an-editor email instead. It is the same fault as the section's
automatic assignment
([Submission wizard A8](U21-submission-wizard.md#a8)), which works on
the first journal created only.
Basis: probe, 2026-10-02. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — A category added after arrival brings no editors** · ❓ · minor.
Where the automatic assignment works (the first journal created,
[A13](#a13)), only the categories on the submission when it arrives
count: a category an editor adds later on the Publication Settings page
assigns nobody, and changing a category's ticks changes nothing for
submissions already received.
No test journal can show it, as every other journal assigns nobody (read from the code).
Question: should a category added later bring its editors? Lean: no; the
assignment happens on arrival, like a section's, and an editor who adds a
category can assign its editors by hand.
Basis: code. <sup>f-a14</sup>

<a id="a16"></a>
**A16 — An unsaved name comes back in the next "Edit"** · 🐞 · medium.
A manager changes a category's "Name" in "Edit Category" and presses
"Close" or Escape: nothing asks, and the tab keeps the old name, so the
change looks discarded. But that category's next "Edit" opens with the
unsaved name ("Path" back to the saved one), also after a switch to
"Masthead" and back, and "Save" there stores it. Another category's
"Edit" and "Add Category" open clean; a reload or leaving the page drops
the change, again without a question. The same fault as
[Institutions A2](U66-institutions.md#a2), whose row shows the unsaved
name as well.
Basis: probe, 2026-09-25; again 2026-09-30 and 2026-10-02. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — A file that is not a picture, put in any image upload box, leaves a broken preview and a request for "[object Event]"** · 🐞 · low.
A manager puts a file that is named as a picture but holds none (a text
file renamed ".png") in an image upload box, such as a category's "Cover
Image". The box takes it as if it were a picture: it shows a broken
picture as the preview and offers "Alternate text" for it, and the
browser asks the server for a page named "[object Event]", which does
not exist. Only "Save" says the file is not a picture: "An invalid image
was uploaded. Accepted formats are .png, .gif, or .jpg."
Every image upload box of the settings and publication forms built on
the shared form library behaves the same way; Cause lists them per app.
Basis: probe, 2026-10-02. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — The box where a manager types a category's name to delete it has no name for a screen reader** · 🐞 · low.
To delete a category, a manager types its name into a box in the
dialog "Are you absolutely sure you want to delete "{name}" category?".
The box has no label, so a screen reader announces only an edit field,
without saying what to type.
The instruction above it ("To confirm, please type the name of the
category … below to proceed") can still be read, so the delete gets
done.
The dialog for deleting a contributor role (Settings › Workflow ›
Submission › "Contributor Roles") has the same unnamed box, on the same
apps and versions.
Basis: probe, 2026-10-02. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — "1 Items"** · 🐞 · low.
A category with one published item reads "1 Items" ("1 Titles" on a
press) where "1 Item" is expected.
Basis: probe, 2026-10-02. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — With the "Browse" block in a journal's sidebar, every page's breadcrumb gets a grey bar** · 🐞 · low.
While the "Browse" block is in the sidebar of a journal or a preprint
server, the last step of every page's breadcrumb ("About the Journal", a
category's name) gets a grey bar at its left and moves right by about
half a letter, the way the block marks the category being viewed. Its
grey colour stays as it was. Without the block the step has no bar.
No released version has it: it came with a change on `main` and would
ship with the next release. Pages work as before; the breadcrumb only
looks like a selected menu entry.
Basis: probe, 2026-10-02. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — The "Path" help ends in the word "path", never in a saved category's own path** · ❓ · minor.
Under "Path" the window reads "The category's URL will be:" with the
journal's address followed by "catalog/category/path"
("preprints/category/path" on a preprint server). In "Add Category" the
word "path" stands in for a path not chosen yet. In "Edit Category" a
manager expects the category's own address ("…/catalog/category/arts"
for the path "arts") and reads the same sample, an address no category
has. Nothing is lost: the box holds the saved path and the page lives
at its own address.
Question: should "Edit Category" show the category's own address?
Lean: yes, a defect, the twin of a press's series window
([Sections](U17-sections.md#omp8), its OMP8); seen in "Add Category",
the "Edit Category" case read from the code.
Basis: probe, 2026-09-25; the edited category, code reading. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — The picture address of a category with no picture never finishes loading** · 🐞 · low · crash: server.
On a journal, a press or a preprint server, a category's picture
address (`…/catalog/thumbnail?type=category&id=2` for its small copy,
`…/fullSize?…` for the full size; `…/preprints/…` on a preprint server),
opened for a category that has no "Cover Image", should answer the bare
"404 Not Found" page. Instead the server fails while answering: it logs
a PHP warning, sends "200 OK" with headers promising 4096 bytes, and
closes the connection without sending any of them. The browser then
keeps the page loading and never shows anything.

No page links to these addresses. A visitor meets one by keeping the
address of a picture the manager has since removed in the category
window, or by typing or bookmarking one. (Rule 12a)
Basis: probe, 2026-11-10. <sup>f-a22</sup>

<a id="a23"></a>
**A23 — A category page number typed past the last page opens an empty page instead of "404 Not Found"** · 🐞 · low.
A visitor who opens a category's page at a page number past its last one
should get the bare "404 Not Found" page. Instead the category's page
opens with its heading and its count and lists no article. For a
category holding one article, opened at page 2 with the default 25 items
per page, a journal and a preprint server show "26 - 1 of 1 items", a
range that starts after the last article; a press shows "1 Titles" and
"All Books" with nothing under it. The page answers "200 OK", so a
search engine that holds the address keeps an empty page in its index.
No link leads to such an address: it is typed, bookmarked, or left
behind when the category lost articles or "Items per page" grew.
Basis: probe, 2026-10-21. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — A damaged PNG as a category's "Cover Image" fails "Save" halfway, with "An unexpected error has occurred"** · 🐞 · medium · crash: server.
A manager picks, as a category's "Cover Image", a PNG whose picture data
is damaged (a broken download, a cut-off export). It uploads like any
picture, but "Save" then fails on the server: the page shows "An
unexpected error has occurred. Please reload the page and try again."
and the window stays open. The save has stopped halfway: after a reload
a new category is in the "Categories" tab without the picture, and an
existing category keeps the picture it had. The manager should read "An
invalid image was uploaded. Accepted formats are .png, .gif, or .jpg."
under "Cover Image", with nothing saved. On 3.5 the window stays open
with no message at all, and an existing category's picture is lost: the
reopened category shows a broken picture. A press's series window fails from
the same cause ([Sections](U17-sections.md#omp10), its OMP10).
Basis: probe, 2026-10-13. <sup>f-a24</sup>

<a id="a25"></a>
**A25 — A category's picture is stored as a file with no ending** · 🐞 · minor.
A manager gives a category a "Cover Image", a PNG for one, and saves:
"Category saved". The picture is kept as a file whose name has no
ending, "8-category" for one, where until 2026-10-16 it was kept as
"8-category.png". Nothing on
screen is lost: "Edit Category" previews the picture, and a journal's
and a preprint server's category page shows its small copy, which keeps
its ending. But the full-size picture's address offers it under the
name with no ending, so a visitor who saves it gets a file that their
computer may not open as a picture. The change meant to check uploaded
pictures, not to rename them: regression, not choice. That is `main`
only; 3.5 saves categories through another window, which keeps the
ending.
Since: 2026-10-16 (pkp/pkp-lib#13512) · Basis: probe, 2026-10-19. <sup>f-a25</sup>
Report: refresh owed — filed 2026-12-04 as pkp-e2e#1167 from a regression report written before regressions went through "Issue reports", converted without a new walk: re-verify end to end, the reporter's walks on the dataset fleets and the fix trial, then the developer and triage reads; filed unassigned, the maintainer assigns it later (its Introduced line names who made the change) (2026-12-04)

<a id="a26"></a>
**A26 — On MySQL and MariaDB, a category with no name in the reader's language heads every category list** {OJS OMP OPS} · 🐞 · low.
On a journal, press or preprint server whose database is MySQL or
MariaDB, a category with no name in the language a page is read in
comes first in every category list. In French, for one, an
English-only "Mathematics" heads the "Browse" block and the manager's
Categories settings tab, above "Animaux", "Beaux-arts" and "Sciences";
an English-only subcategory heads its parent's "Subcategories" the same
way. The expected order is the one PostgreSQL gives: the named
categories alphabetically, then the unnamed ones.
A site reaches this state easily: the category form requires a name in
the primary language only. Every category is still listed and opens.
The fix is a few lines in the one shared query that orders every
category list, hence small.
Since: 2025-05-12 (pkp/pkp-lib#10404) · Basis: probe, 2026-11-16 (MySQL 8.0, MariaDB 10.11). <sup>f-a26</sup>

<a id="a27"></a>
**A27 — A category's page keeps listing an article whose current version left the category** · 🐞 · user-visible.
An editor publishes a new version of an article without a category its
earlier version had, "Oceans" for one, and expects the article to leave
"Oceans"'s page. Once the background jobs have run, the page still
lists the article and counts it, while the article's page,
which the summary's title opens, names only the new version's
categories. A visitor browsing "Oceans" lands on an article that no
longer claims to belong there, and the editor can take it off only by
unpublishing the earlier version. Released versions list an article by
its current version's categories alone: regression, not choice.
Since: 2026-01-09 · Basis: probe, 2026-12-04; the regression, code reading. <sup>f-a27</sup>

### OMP

<a id="omp2"></a>
**OMP2 — A press's "Browse" block lists sub-categories in one alphabetical run, not under their parents** · 🐞 · low.
A journal's "Browse" block nests each sub-category under its parent. A
press's block lists every category in one alphabetical run, each
sub-category indented by the same single step. So "Anthropology" (a
sub-category of "Social Sciences") opens the list, and "Computer Vision"
sits level with "Computer Science", its parent, between it and
"Engineering".
Every category is listed and every link works, but visitors cannot
tell which category a sub-category belongs to, and may take it for part
of the category just above it. Released versions list each parent with
its sub-categories after it; the run is new on `main`.
Basis: probe, 2026-10-02. <sup>f-omp2</sup>

<a id="omp3"></a>
**OMP3 — A press's "Browse" block title is not a heading, so screen-reader users cannot reach it by heading** · 🐞 · low.
On a press, the "Browse" block's title is drawn like a heading, but a
screen reader reads it as plain text, so the block cannot be reached by
heading. A journal's and a preprint server's "Browse" is a heading, as
is the title of every other block in a press's sidebar.
A screen-reader user who jumps from heading to heading never lands on
the block, and has to find its links by reading on or by landmark.
Basis: probe, 2026-10-02. <sup>f-omp3</sup>

<a id="omp4"></a>
**OMP4 — A press's "Browse" block with nothing to list still shows as an empty box** · 🐞 · low.
When a press manager unticks all three checkboxes in the "Browse
Block" settings ("New releases", "Categories" and "Series"), the block
in the sidebar still shows its "Browse" title with nothing under it, on
every page.
The same happens with "New releases" unticked when the checkboxes left
ticked have nothing to list: "Categories" on a press with no category,
"Series" on a press with no series. While "New releases" is ticked, as
it is by default, the block always holds that link. But on a press
whose series are all inactive, the block still shows the line "Series"
with nothing under it; a press with no series leaves that line out
([Catalog browse](U68-catalog-browse.md#a11), its A11).
Basis: probe, 2026-10-04. <sup>f-omp4</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's category offers no moderator to assign automatically, only an empty "Editorial Assignments"** · 🐞 · medium.
A preprint server's manager opens a category to name the moderators who
should be assigned to every new preprint in it. The window shows the
heading "Editorial Assignments" with no box under it, on every preprint
server, whatever its roles and members. A new preprint filed under the
category gets no moderator from it.
So a server cannot route preprints to moderators by subject through its
categories. A server upgraded from 3.4 keeps the category moderators it
saved there, and they are still assigned, until a manager saves that
category's window on 3.5, which removes them without a word; on `main`
such a save keeps them, and with the fix below they show ticked.
Basis: probe, 2026-10-02. <sup>f-ops1</sup>

### Retired

<a id="omp1"></a>
**OMP1 — A press's category page shows a broken-picture mark instead of the category's picture** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13730, pkp/omp#2553).

<a id="omp5"></a>
**OMP5 — A press's category page fails after its catalog or a settings save** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12915).

<a id="a15"></a>
**A15 — Raw codes on the French category screens** · ✅ · retired. Overturned: a missing translation is no finding.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-09-25 at the checkouts' tips: ojs `d9b567efec`, omp
`187f0f40d`, ops `61cd158ce3`, each with lib/pkp `76a315591b` and
ui-library `03d1cee2`; the stable line (`checkouts/stable-3_5_0`) read for
the regressions' "before". Every claim was driven on 2026-09-25 on OJS, OMP
and OPS, on scratch journals, presses and preprint servers with throwaway
accounts (the seeded `publicknowledge` only read), as the notes below
record. The stable line's servers were down that day, so the "before" of A1
and A2 and the earlier "Parent Category" choice of A4 rest on the code
alone.

<a id="fn-a"></a>
**a** — The management tab is lib/pkp's: each app's
`templates/management/context.tpl` mounts `<category-manager>` (ui-library
`src/managers/CategoryManager/CategoryManager.vue`) in the tab `categories`
labelled `grid.category.categories` "Categories", fed by
`ManagementHandler::context()` with `PKP\components\forms\context\CategoryForm`.
The data is `lib/pkp/schemas/category.json` (`contextId`, `parentId`,
`sortOption`, `title`, `description`, `path`, `image`, read-only
`subCategories`, `assignedEditors`); stored in `categories`,
`category_settings` and `publication_categories` (one row per version and
category). Reader side: `PKP\pages\catalog\PKPCatalogHandler::category()`
(OJS and OPS `pages/catalog/index.php`, OPS also `pages/preprints/index.php`;
OMP's `APP\pages\catalog\CatalogHandler` inherits `category()` and
overrides `fullSize()` / `thumbnail()`), each app's
`templates/frontend/pages/catalogCategory.tpl`, and the "Browse Block"
plugin (`plugins/blocks/browse`, OJS and OPS identical, OMP its own).
Placement: the `categoryIds` field of OJS and OPS `IssueEntryForm`, OMP
`CatalogEntryForm`, lib/pkp `ForTheEditors::addCategoryField()` and
`PKPSubmissionFilters::addCategories()`. Automatic assignment:
`SubEditorsDAO::assignEditors()` via the `AssignEditors` listener. The
three apps run the same lib/pkp and ui-library code for the tab, the
window, the API and the picker (no app subclasses `CategoryForm`,
`CategoryCategoryController` or the category repository), so those claims
carry no app marker by the subclass-chain evidence; the reader pages are
app-side template copies (OJS and OPS differ only in class names and the
`preprints` page; OMP's differs, notes g, h).
Live-probed 2026-09-25 (Purpose), OJS, OMP and OPS: an item placed in
"Science" and "Arts" showed "Categories Arts Science" on its page, an
unplaced one no such line; a tree four levels deep was built from the rows'
"Add". The home page's row of top-level categories showed on a scratch
journal with "Include a listing of categories" ticked
(`categoryHeader_categories`) and on a scratch preprint server with no
theme option set (`archiveHeader_categories`), and not on a press.
Automatic assignment: note td13.

<a id="fn-b"></a>
**b** — Settings access: `ManagementHandler::authorize()` adds
`CanAccessSettingsPolicy` (a site administrator, or a `ROLE_ID_MANAGER`
group with `permitSettings`) for every `settings/*` op but announcements
and user comments; the categories API
(`PKP\API\v1\categories\CategoryCategoryController`) adds the same policy
and admits only `ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN` on every route.
The visitor pages: `PKPCatalogHandler::authorize()` adds only
`ContextRequiredPolicy`; the journal-wide sign-in restriction applies as
on every public page (U07 Rule 22).
Live-probed 2026-09-25 (Actors preamble; rows 1, 2, 5, 6), on the seeded
journal, press and server: `admin`, `manager.maya` and `editor.diana` (OJS,
OMP) got the "Categories" tab; `sectioneditor.ana`, `assistant.rita`,
`copyeditor.carla`, `layouteditor.leo`, `reviewer.julia`, `author.alex` and
`reader.rosa` (OPS: the four it enrols) got the access-denied page and no
"Settings" in the side menu; signed out, the Login page. A scratch Editor
whose role lost "Permit changes to Settings" got the access-denied page
(OJS, OMP). The scratch manager and the assigned Section Editor (Series
editor, Moderator) got the entry page with the field and an enabled "Save";
the author's workflow view offers no entry page. A category page opened
signed out and as Reader; on a scratch journal that requires sign-in a
signed-out visitor landed on its Login page. Only a press's Plugins row
"Browse Block" carries "Settings". The Site Administrator holds a manager
role in every context of the test installs, so the administrator without a
role was not separable.

<a id="fn-c"></a>
**c** — The tab: `CategoryManager.vue` (table label
`grid.category.categories`, top button `grid.category.add` "Add Category",
an sr-only last column `manager.category.toggleSubcategories` "Expand or
collapse sub-categories"); columns from `useCategoryManagerConfig.js`:
`grid.category.categoryName` "Category Name", `manager.category.assignedTo`
"Assigned To" (`CategoryManagerCellAssignedTo.vue`, the editors' names
joined by `common.commaListSeparator`), `common.moreActions` "More
Actions" (sr-only header; `CategoryManagerCellMoreActions.vue`, a
`DropdownActions` with `button-variant="ellipsis"`); item actions
`common.add` "Add", `common.edit` "Edit",
`manager.category.deleteCategory` "Delete Category". Rows:
`CategoryTreeRow.vue`, recursive, children rendered only while the id is in
`categoryManagerStore.expanded`; nothing is expanded on load;
`categorySaved()` adds the saved category's `parentId` to the expanded set.
Empty table: `TableBody.vue` `grid.noItems` "No Items". The arrow:
`TableCellTreeExpand.vue` renders a `<button>` on every row, the icon (and
its click handler) only when `isDisplayed`; its sr-only text is
`props.isExpanded.value ? expandLabel : collapseLabel`, and `isExpanded`
is a boolean prop, so `.value` is always undefined and the text is always
`collapseLabel`, which `CategoryTreeRow.vue` passes as
`manager.category.expandSubcategories` "Expand sub-categories" (the two
labels are also passed swapped). The same component in the "Select
Categories" window gets no labels and falls back to `list.collapse`
"Collapse". The scenario API's parity note reads "a row's "Expand
sub-categories"" (scenarios.md, U10 harness 2026-09-24).
Live-probed 2026-09-25 (Fields, the tab; Rules 3, 3a; A11, A15), all three
apps: note td1; "Assigned To" read "Eve Editor, Sam Section" after two
ticks; a manager-alone journal's table read "No Items"; the headers are
upper-cased by the table's style. Opened at
`…/fr_CA/management/settings/context`, the tab printed the keys raw: note
f-a15.

<a id="fn-d"></a>
**d** — The window: `EditCategoryFormModal.vue` (a side modal, title
`grid.category.add` / `grid.category.edit`), the form
`CategoryForm::__construct()`: `title` `grid.category.name` "Name"
(multilingual, required), `path` `grid.category.path` "Path" (required;
description `grid.category.urlWillBe` with a sample URL built for
`catalog/category/path`, OPS `preprints/category/path`), `description`
`grid.category.description` (`FieldPreparedContent`, toolbar "bold italic
superscript subscript | link | blockquote bullist numlist"), `sortOption`
`catalog.sortBy` (OJS "Order of articles", OMP "Order of monographs", OPS
"Order of preprints"; description `catalog.sortBy.categoryDescription`;
options `Repo::submission()->getSortSelectOptions()`: lib/pkp
`catalog.sortBy.titleAsc` / `titleDesc` / `datePublishedAsc` /
`datePublishedDesc`, OMP's override adds `seriesPositionAsc` /
`seriesPositionDesc`; value `getDefaultSortOption()`
`datePublished-DESC`, from `Collector::ORDER_DIR_DESC`, the value every
save answers), `image` `category.coverImage` "Cover Image"
(`FieldUploadImage`, `acceptedFiles` image/jpeg, png, gif, jpg; alt text
`common.altText` "Alternate text"). Validation:
`PKP\category\Repository::validate()` — schema-required `path`, `title`
(primary locale); `CATEGORY_PATH_REGEX` `/^[a-zA-Z0-9\/._-]+$/` else
`grid.category.pathAlphaNumeric`; a path held by another category of the
context (`filterByPaths`, `whereIn('c.path', …)`, compared with the
edited category's own path) `grid.category.pathExists`, the comparison the
database's own: exact on PostgreSQL, without regard to case on MySQL and
MariaDB, whose `categories.path` column has the collation
`utf8mb3_general_ci` (the database created `DEFAULT CHARACTER SET utf8`,
as PKP's CI does), as has the unique index `category_path` (context_id,
path) (note td17); an uploaded image not .jpg/.png/.gif
`form.invalidImage`. No uniqueness rule on the title. Save:
`CategoryCategoryController::saveCategory()` (POST, or PUT
`categories/{id}`), then `categorySaved()` notifies
`manager.category.saved` "Category saved", closes the modal and refetches.
Edit prefill: `getCategoryForm()` `setValues({...category,
...transformAssignedEditorsToSubEditorFields()})`. Nothing in the
controller writes an email, notification or log entry.
The tab's top button saves with `POST
api/v1/categories?parentCategoryId=undefined`, a row's "Add" with the
parent's id; the server stores a top-level category or refuses the form as
for any save. The toolbar string names `bullist numlist`, yet the window
draws no list buttons. Live-probed 2026-09-25 (Fields, the window and its
table; Rules 4, 6; Settings bullets 3, 4), all three apps: the window slid
in from the right with "Save" at its foot; empty "Name" and "Path" gave
"This field is required." under both, "Please correct 2 errors." and two
"Go to" links, with nothing sent; a path the server refused (400) added
"The form was not saved because 1 error(s) were encountered. Please correct
these errors and try again."; "my path" and "café" were refused with the
letters-and-numbers message, "a-b_c.d" and "sci/phys" saved; "arts" was
refused with the taken-path message, "ARTS" beside it saved and each
address opened its own category (PostgreSQL; MySQL and MariaDB: note
td17); "Twin" saved twice (paths twin1, twin2); a
French-only name was refused. The toolbar: "Bold", "Italic", "Superscript",
"Subscript", "Insert/edit link", "Blockquote". "Cover Image" refused a .txt
as it was dropped ("You can't upload files of this type.") and a text file
renamed .png at "Save" (400, `form.invalidImage`), after a preview whose
`src` was "[object Event]" and a GET
`…/management/settings/[object%20Event]` answering 404 (A17); a real .png
saved and reopened with its preview and "Alternate text". "Save" showed
"Category saved" as a notice at the top right, closed the window and
refreshed the tab; "Edit" reopened every saved value, and a name (both
languages), path, description, order, alternate text and an unticked editor
changed in one save all came back changed. "Close" and Escape closed the
window with no dialog (A16). The tab's "Add Category" and a row's "Add"
both open the window titled "Add Category", naming no parent.

<a id="fn-e"></a>
**e** — Delete: `categoryManagerStore.categoryDelete()` opens a dialog with
`CategoryDeleteDialogBody.vue` (title `manager.category.delete.confirmationTitle`,
body `manager.category.delete.message.body` with `subCategoryCount` from
`getSubCategoriesCount()`, which counts every descendant; the confirm
button `manager.category.confirmDelete` is `:disabled="inputValue !==
title"`, `title` being `category.localizedTitle`; `common.cancel`), then
`DELETE categories/{id}` and `openCategoryDeletedDialog()`
(`manager.category.deleted` "Category Deleted",
`manager.category.deleted.description`, `manager.category.backToCategories`).
`Repository::delete()` recurses into sub-categories and removes the image
files; `publication_categories.category_id` cascades on delete, so the
versions lose the category; `subeditor_submission_group` rows of the
deleted category are left behind (nothing shows them).
Live-probed 2026-09-25 (Fields, the delete dialog; Rule 7; Side effects),
all three apps: note td6. The box is a `textbox` with no accessible name
(A18). The dialog also has a "Close" at its top; after "Close" with a name
typed it reopened empty. No email reached the manager's mailbox after a
save or a delete (a "Reset Password" sent right after arrived at once), and
the header's "Tasks" count did not change.

<a id="fn-f"></a>
**f** — The picker: `FieldAutosuggestPreset` `categoryIds` with options
labelled by `Repository::getBreadcrumbs()` (the full chain joined by
`common.categorySeparator` "{$parent} > {$child}"; a category in a circular
chain is dropped and the description gains
`submission.categories.circularReferenceWarning`, a state the screens
cannot make, since none sets a parent after creation) and one vocabulary
(`manager.selectCategories` "Select Categories" for button and modal
title, items from `getCategoryVocabularyStructure()`). Entry pages: label
`submission.submit.placement.categories` "Categories", description
`publication.categories.description`, group `publication.placement`
"Placement", added only `if (!empty($categoryOptions))`. Suggestions:
`FieldAutosuggestPreset::getSuggestions()`, a case-insensitive match on
the label, already-chosen values excluded. The window:
`FieldBaseAutosuggest::handleOpenVocabulary()` opens
`VocabularyModal.vue` with `initiallySelectedItems`; column
`common.name` "Name" (`useVocabularyModalConfig.js`), top level bold
(`VocabularyModalCellName.vue`), every node with children expanded on open
(`vocabularyModalStore.getExpandedableItems()`), `common.save` emits the
ticked items to `setSelected()`. The arrow column's sr-only header is
`t('common.expand')`, a key no locale file defines. Who sees the entry
page and may save it: U24 Rule 10, U40 Rule 2, U49 Actors. The wizard's
field: `ForTheEditors::addCategoryField()`, only with `submitWithCategories`
and at least one category. The dashboard filter:
`PKPSubmissionFilters::addCategories()`, label `category.category`
"Categories". Reader-side use of a version's categories: U13 note (OJS
`article_details.tpl`, OPS `preprint_details.tpl`).
Live-probed 2026-09-25 (Fields, the picker and its window; Rules 16–17;
Actors rows 2, 3), all three apps: note td4. The field sat on the entry
pages under "Placement", on the wizard's last step ("For the Editors"; "For
Readers" on OPS) with the line "Select only the categories that are
appropriate for your submission." and on "Review" ("Categories Arts",
"Categories None selected"), and in "Filters" on the dashboard, "My
Submissions" and the reviewer's list (OJS, OMP); a scratch context with no
category offered it on none of them. With "Categories" at "Yes" and no
category, the wizard showed no field. The filter: "Arts" gave "Active
submissions (0)" before the page's "Save" and "(1)" after, with the chip
"Categories: Arts"; "Computer Vision" found the item placed in it, its
parent "Applied Science" did not ("No Items"). A published item's page
named "Arts" and "Computer Vision" (OJS, OMP) and "Computer Science >
Computer Vision" (OPS). OJS, on a journal with a published issue: an
unscheduled article's Publication Settings page refused "Save" with "Please
correct one error." and "Go to Issue: This field is required." until
"Don't Assign To An Issue" was chosen, then saved (200). Test run
2026-09-25 (Rule 16c), OJS, on scratch journals with no issue: the page's
groups read "Placement", "Publication Timing", "Version and Updates",
"Display" and "Access", with no "Issue Assignment", and "Please correct
one error." never showed after "Save"; the suite seeds a published issue
for scenario 3.

<a id="fn-g"></a>
**g** — The page: `PKPCatalogHandler::category()` finds the category by
`filterByPaths([$args[0]])` in the context (none: `NotFoundHttpException`;
letter case as note d's taken-path check, note td17),
builds `SubmissionSearchResult::builderFromRequest()` with
`whereIn('categoryIds', [id])` (OMP adds `orderBy('featured')`), and
paginates with `getRangeInfo($request, 'category')` (the context's
`itemsPerPage`). Templates: OJS and OPS `catalogCategory.tpl` (header
`pageTitleTranslated` the category title;
`breadcrumbs_catalog.tpl` with `parent=$parentCategory`;
`catalog.browseTitles` "{$numTitles} Items"; the image block; the
sub-category `nav` under `catalog.category.subcategories`
"Subcategories"; `catalog.category.heading` "All Items"; the list with
`article_summary.tpl` / `preprint_summary.tpl` `hideGalleys=true`;
`page_info` and `page_links`); OMP `catalogCategory.tpl`
("{$numTitles} Titles", "All Books" through `monographList.tpl`,
`pagination.tpl` fed by `$prevPage` / `$nextPage`, which nothing assigns
since January 2026, U10 OMP2). Only the direct children are listed
(`filterByParentIds([id])`). The picture: OJS and OPS `<div class="cover"
href="…catalog/fullSize…">` around `<img src="…thumbnail…"
alt="null">`; OMP the same `div`, `alt` the category title. The thumbnail
is made at save by `CategoryCategoryController::generateThumbnail()`
from the context's `coverThumbnailsMaxWidth` / `Height` (100 when unset;
only a press has the settings). OPS's page also answers at
`catalog/category/{path}`; the links it prints use `preprints`. Paths are
written into links through `rawurlencode()` (`PKPPageRouter`), so "/"
becomes "%2F".
Live-probed 2026-09-25 (Fields, the category's page; Rules 5, 9, 11–13),
all three apps: the breadcrumb's current step is text marked as the current
page; "{n} Items" / "{n} Titles" counted every page ("3 Items" on page 1 of
3) and read "1 Items" / "1 Titles" for one item (A19); "Subcategories"
listed direct children only; "All Items" is an `h2` clipped to 1 px on OJS
and OPS, "All Books" drawn on OMP; notes td7, td8, td10, td11. A path
changed from "movable" to "moved": the old address answered 404, the new
one opened, and the "Browse" block, the home row, the item's "Categories"
line, the child's breadcrumb and the parent's "Subcategories" all followed
it; "shared", held by two journals, opened each journal's own category. An
unknown path answered 404 with a bare page reading "404 Not Found" and
nothing else, the page an unknown article or preprint address gives on OJS
and OPS. A signed-in manager saw the same page as a visitor.

<a id="fn-h"></a>
**h** — OJS and OPS `plugins/blocks/browse/BrowseBlockPlugin.php`
(identical but for `$catalogPage`): `getContents()` assigns the
top-level categories with `subCategories` built recursively
(`formatCategoryData()`), `browseBlockSelectedCategory` only when the
request is `<catalogPage>/category`; `templates/block.tpl` prints
`plugins.block.browse` "Browse", then `{if $browseCategories}` the line
`plugins.block.browse.category` "Categories" and the nested lists, the
current link carrying class `current` (an inline style: left border,
padding, grey). `$browseCategories` is a `LazyCollection`, an object, so
`{if}` holds even when it is empty. OMP `plugins/blocks/browse`: a
settings file installed per press (`settings.xml`: `enabled` true,
`browseNewReleases`, `browseCategories`, `browseSeries` all 1),
`getActions()` adds "Settings" (`manager.plugins.settings`) opening
`BrowseBlockSettingsForm` (`templates/settingsForm.tpl`: area
`plugins.block.browse.settings.title` "Browse Possibilities", boxes
`plugins.block.browse.newReleases` "New releases",
`plugins.block.browse.category` "Categories",
`plugins.block.browse.series` "Series"); `getContents()` assigns every
category of the press (`getCollector()->filterByContextIds()`, no parent
filter) as a flat array; `block.tpl` prints one `<ul>` with an `is_sub`
class on sub-categories; an empty array is falsy, so the line is left
out. Default placement: seed-facts (U10 claim check, 2026-09-24): "Browse
Block" disabled on a journal and a server, enabled on a press, no sidebar
box ticked on a new context.
Live-probed 2026-09-25 (Fields, the "Browse" block; Rules 14, 15; Settings
bullets 7, 8), all three apps: note td12. The journal's and the server's
"Browse" is a level-2 heading, the press's a `span.title` read as text
(OMP3). The current link carries a 4 px grey left border with padding, and
while the block is placed the breadcrumb's last step (`li.current`) gets
the same (A20). OMP's block indents every `li.is_sub` one step and marks
the current category; with "New releases", "Categories" and "Series" all
unticked it showed "Browse" alone (OMP4). Thirty top-level categories were
all listed, with no cap.

<a id="fn-i"></a>
**i** — Category order: `PKP\category\Collector::getQueryBuilder()` always
orders by the `title` setting in the current UI locale (`COALESCE(…) ASC`;
a category with no title in that locale sorts last on these PostgreSQL
installs, where NULL follows every value, and sorts first on MySQL and
MariaDB, A26);
the `seq` column (`DAO::resequenceCategories()`) is never read for
ordering. The page's
order: `PKPCatalogHandler::category()` computes `$orderBy` / `$orderDir`
from `getSortOption()` and never uses them; the builder is ordered only
by the request's own `orderBy` / `orderDir` parameters (none on the
category page's links) and, on OMP, by `featured`;
`DatabaseEngine::buildQuery()` with no order leaves the database's.
Before: stable-3_5_0 `PKPCatalogHandler::category()` passed them to
`Repo::submission()->getCollector()->orderBy($orderBy, $orderDir)`.
Changed by pkp/pkp-lib#8920 (lib/pkp `ce23e18e83` 2026-01-09, `d6a9c82dbf`
2026-01-13). OMP's `orderBy('featured')`: `DatabaseEngine` joins
`features` on `submission_id` alone and ranks by `MAX(f.seq)`, so a
book featured in any list (the catalog, a series, another category)
comes first; 3.5's OMP `Collector::getQueryBuilder()` read only the
category's own featured list (the A2 issue report's Cause, 2026-10-02;
3.5 not driven for it).
Live-probed 2026-09-25 (Rules 2, 10; A2): notes td5 and td9.

<a id="fn-j"></a>
**j** — No parent on the form: `CategoryForm` has no parent field;
`saveCategory()` takes `parentCategoryId` from the query string, which
only "Add" from a row sets (`categoryManagerStore.getCategoryForm()`
`setAction(...?parentCategoryId=...)`), and on edit keeps the stored
parent. `parentId` is `writeDisabledInApi`. Nesting depth is unbounded
(`CategoryTreeRow.vue` and the repository recurse). Before:
stable-3_5_0's grid form (`controllers/grid/settings/category/form/CategoryForm.php`)
read and saved `parentId` from a "Parent Category" select of root
categories.
Live-probed 2026-09-25 (Rule 1; A4), all three apps, as manager, Editor
(OJS, OMP) and Site Administrator: six levels (Optics › Lenses › Coatings ›
Films), each indented one step further; "Edit Category" of a top-level
category and of a sub-category offered no parent; the row menu reads only
"Add", "Edit", "Delete Category", and no row is draggable. The stable
line's
`lib/pkp/templates/controllers/grid/settings/category/form/categoryForm.tpl`
draws the "Parent Category" select of the top-level categories, disabled on
a category with sub-categories (`CategoryForm` `cannotSelectChild`); the
stable-line servers were down, so it was not opened.

<a id="fn-k"></a>
**k** — `CategoryForm` builds the "Editorial Assignments" group
(`manager.category.form.assignEditors`,
`manager.categories.form.assignEditors.description`) under `if
(!empty($assignableUserGroups))`, where `$assignableUserGroups` is a
Laravel collection (always non-empty to `empty()`), then one
`FieldOptions` `subEditors[{groupId}]` per user group of
`Category::ASSIGNABLE_ROLES` (manager, sub-editor, assistant) with the
Submission stage and at least one member in the context, labelled with
the group's name, options `manager.sections.form.assignEditorAs`. The
default manager group ("Journal manager", "Press manager") is installed
with no stages (`registry/userGroups.xml` has no `stages` attribute on
it; `UserGroup\Repository::installSettings()` creates stage rows only
from that attribute), so it is never offered. OPS's
default groups have stages 5 and 6 only (`registry/userGroups.xml`), so no
field is added and the group shows empty (group headings render whenever
the group has no `showWhen`, `formHelpers.shouldShowGroup()`). Saving:
`Repository::updateEditors()` into `subeditor_submission_group`
(`ASSOC_TYPE_CATEGORY`). Use: `SubEditorsDAO::assignEditors()`, run once by
the `AssignEditors` listener on submission, merges the section's and the
current publication's `categoryIds` groups; nothing re-runs it when
categories change later. The section path's failure on every journal but
the install's first is the wizard spec's A8; this path shares the same
code after the lookup.
Live-probed 2026-09-25 (Fields "Editorial Assignments"; Settings bullet 2;
OPS1): on a scratch journal whose users held Journal Manager, Editor,
Production Editor, Section Editor, Guest Editor, Funding Coordinator,
Copyeditor, Reviewer, Author and Reader roles, the lists "Journal editor",
"Section editor", "Guest editor" and "Funding coordinator", boxes "Assign
Eve Editor as Journal editor"; on a press "Press editor", "Series editor",
"Funding coordinator"; every box unticked on "Add Category". A
manager-alone journal, and a preprint server with a Moderator and an
Editorial Board Member, showed the heading and sentence with no box. The
assignment itself: note td13.

<a id="fn-l"></a>
**l** — The list comes from the search index: `DatabaseEngine::buildQuery()`
selects from `submissions_fulltext` joined to published publications and
filters `categoryIds` through `publication_categories` of any published
version; `SubmissionSearchResult::newCollection()` drops a submission
whose current publication is not published. Entries are written by
`UpdateSubmissionSearchJob`, queued on publish (U15 note k). Seen
2026-09-24 on all three apps during another feature's claim check
(Appearance & theming, the category page): an item placed in a category showed on the
category's page only after the site's background jobs had run, "0 Items"
until then, while the item's own page already named the category.
Live-probed 2026-09-25 (Rules 8, 8a; Side effects): note td14. The drain
that listed a late item ran one `UpdateSubmissionSearchJob`; an unpublished
item left the page with no job run.
Because the filter takes any published version, an earlier version's
categories still list the article (Rule 8b, A27). Publishing a version,
and unpublishing one, goes through `DatabaseEngine::update()`, which
deletes the submission's `submissions_fulltext` rows before it queues
`UpdateSubmissionSearchJob`, so the article is off every category page
until the job runs (Rule 8c). Live-probed 2026-12-04 (Rules 8–8c; Side
effects): note td18.

<a id="fn-m"></a>
**m** — "Categories" radio: `PKPMetadataSettingsForm`
`submitWithCategories` (label `category.category`, description
`manager.submitWithCategories.description`, options
`manager.submitWithCategories.yes` / `.no`), schema default false.
"Items per page" / "Page links": the context's `itemsPerPage` /
`numPageLinks` (U10 note v). Cover sizes: OMP context
`coverThumbnailsMaxWidth` / `Height` (seed-facts: 106 and 100 on a fresh
press). "Include a listing of categories": the default theme's
`journalContentOrganization` `CATEGORY_LISTING` (U10 note o).
Live-probed 2026-09-25 (Settings bullets 1, 5, 6, 7, 9), all three apps:
the "Categories" group with its question and radios, "No" on a new context
and on the seeded one; "Yes" saved (200, "Saved") turned the field on in a
draft's last step and "No" saved turned it off. Choosing "Yes" and
switching tab, or leaving Settings › Workflow, asked nothing and the page
reopened on "No", the unsaved-change behavior of every Settings page
([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
Rule 5). "Items per page" 25 and "Page links" 10 on a new context. OMP
"Cover Image Max Width" 106 and "Height" 100 with their help line (OJS and
OPS have no such fields); at 50 × 40, with a category saved again, the
press's category page still asked for
`catalog/thumbnail?type=category&id=…`, which answered 200 with an HTML
body, so the small copy's size was unreadable (OMP1). "Include a listing of
categories" unticked on a new journal; ticked and saved, the home page
showed its top-level categories; OMP and OPS have no such box, and a
server's home page shows the row without one. Every Settings › Website
visit logged the Plugin Gallery's `GET
$$$call$$$/grid/plugins/plugin-gallery-grid/fetch-grid` 500 (the Plugins
feature's, not this one's).

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Every scenario runs on its own scratch
context from `POST scenarios/context` (the three apps), with throwaway
`users[]` (password: the username twice): `manager` (the Journal Manager,
Press Manager or Preprint Server Manager) everywhere, and a signed-out
visitor in a second browser context. Categories come from `categories[]`
(`{path, title?, children[]?}`, the path given in each scenario or the
name lower-cased with "-" for spaces; a `title` locale map for a second
language), created as the tab's "Add Category" creates them with "Name"
and "Path" alone. Articles come from `POST scenarios/submission` by a
throwaway `author`, with `categories` (a list of paths; OMP too, the
"Catalog Entry" page's field) and `published: true`, then `runJobs()`
(the serial project) before any category page is read (the index job,
note l). By hand, the jobs run with `php lib/pkp/tools/jobs.php run` from
the application's root, the command `runJobs()` wraps; the test installs
set `[queues] job_runner = Off`, so no page load runs them. Scenario 1:
`context.supportedFormLocales: ['en', 'fr_CA']`
(French also in `supportedLocales`), no `categories[]`, an `editor`
(`givenName` "Eve", `familyName` "Editor") on OJS and OMP, and one submitted item taken to Production
by `decisions` (OJS `['sendExternalReview', 'accept',
'sendToProduction']`, OMP `['skipExternalReview', 'sendToProduction']`,
none on OPS); the picture is the fixture `profile-image-400.png`.
Scenario 1 runs on PostgreSQL on every push, PR and local fleet, and on
MySQL 8.0 and MariaDB 10.11 in the daily configurations run
(`e2e-matrix.yml`) and on the `mysql` and `mariadb` lines
(`PKP_E2E_LINE`); the suites ask `onPostgres`
(`shared/playwright/support/database.js`) and run the database's own
end of "A path in capitals" / "The same path on MySQL or MariaDB", of
the "category/ARTS" read in "The old address and the address in
capitals", and of "A path changed only in letter case, and an address
in other capitals" (Rule 5a, note td17). Off PostgreSQL "Crafts" ends
with the path "crafts".
Scenario 2: the tree `history` › `modern-history` › `cold-war` and
`arts`; "Empires" in `history`, "Wall Posters" in `cold-war` and `arts`;
the mail catcher read for the manager's and the author's addresses.
Scenario 3: a `sectionEditor` (Series Editor on OMP, Moderator on OPS)
in the submission's `participants[]`, the item in Production as in
scenario 1, the tree `arts` and `applied-science` › `computer-science` ›
`computer-vision`, `applied-science` › `engineering`; on OJS also
`issues: [{volume: 1, number: 1, year: 2026, published: true}]`, without
which the page holds no "Issue Assignment" (Rule 16c). Scenario 4: an
`author` with a `submitted: false` draft, moved to
"For the Editors" ("For Readers") by "Continue"; `submitWithCategories`
is not seeded, so the setting arrives at "No" and the manager changes it
on screen. Test run 2026-09-25, all three apps: after the Author's reload
the rail's current step read "1 Upload Files", and on OJS the rail
offered no "For the Editors" to press (steps not yet reached, U21 Rule
8), so "Continue" walks back to the step. Scenario 5: `itemsPerPage: 2`, the tree `science` ›
`astronomy`, `physics`; "Draft Theory" `submitted: true` with
`categories: ['physics']` and no `published`; on OMP the seeded
`publicknowledge` press is only read (its seven categories are in
seed-facts; its counts vary with earlier runs, so no count is read
there). Scenario 6: "Sun Study" and "Moon Study" seeded in `science`
and "Star Study" in `oceans`, and "Star Study"'s second version made
with the header's "Create New Version" (no key makes one, scenarios.md),
which carries the categories over (note td4); then the jobs run, then
"Late Study" seeded without a run; both "Unpublish" presses and the
second version's publish are made on screen, and each "Run the site's
background jobs" step is a `runJobs()`.
Scenario 7 {OJS OPS}: `context.supportedLocales` and
`supportedFormLocales` `['en', 'fr_CA']`, `title` maps `{en, fr_CA}`
("Mathematics" `en` alone); the plugin and the sidebar box ticked on
screen. Scenario 8 {OMP}: the "Browse Block" arrives enabled on a new
press with its three boxes ticked (seed-facts); the sidebar box and the
block's "Settings" are changed on screen. The seeded `publicknowledge`
carries the seven categories of seed-facts on every app and is only
read. The automatic assignment cannot be shown on a scratch context
(A13).
Live-probed 2026-09-25 (Canonical scenarios preamble), all three apps: an
item published into "Physics" read "0 Items" ("0 Titles") on its page
before the queue ran and "1 Items" after.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-25 (Fields, the tab and the window; Rules
3, 3a; A11), all three apps, as Journal Manager on scratch journals: on
load only the top-level rows; "Science"'s arrow showed "Physics" alone,
then "Physics"'s showed "Optics"; "Science" closed hid both and, opened
again, showed both without "Physics" being pressed; a reload closed every
row. Every arrow was named "Expand sub-categories" before and after
opening, with no `aria-expanded`; on "Arts" (no sub-categories) the button
was 0 × 0 with no icon and a click never landed. Tab from a row's "More
Actions" focused its arrow, where Enter and Space changed nothing; a
pointer click then opened the row. A sub-category added under a closed
leaf, under a closed parent and under an open deep parent left the parent
open showing it, with "Category saved". With en and fr_CA form languages
the window showed "French" at the top and "0/2 languages completed" under
"Name" and "Description"; pressing "French" added "Name in French" and
"Description in French"; an edited category with both read "2/2 languages
completed".

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-25 (Fields "Path"; Rule 5; A8, A9), all
three apps: the saves note d records. The "Path" line read "The
category's URL will be: …/index.php/{journal}/en/catalog/category/path"
(OPS "…/preprints/category/path"; no "/en/" on a one-language journal),
keeping the literal "path" while typing. "Slashed" with the path
"sci/phys": its links printed `…/category/sci%2Fphys` and opened
"Science"'s page ("Home / Science"); "Nowhere Slash" with "nosuch/thing"
answered 404 from its link and from the typed address.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-25 (Fields "Editorial Assignments"; OPS1),
OJS, OMP and OPS: note k.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-25 (Fields, the "Select Categories" window;
Rules 16–16c; A12), all three apps, as Editor (OJS, OMP) and an assigned
Moderator (OPS) on the entry page of a submission in Production, and as
manager in "Filters": the field under "Placement" with its description;
"sci" and "SCI" offered "Applied Science", "Applied Science > Computer
Science", "Applied Science > Computer Science > Computer Vision" and
"Applied Science > Engineering", "vis" the Computer Vision line alone,
"zzz" nothing; the chip read the whole line, its button "Remove Applied
Science > Computer Science > Computer Vision"; a chosen category was not
offered again. The window slid in from the right headed "Select
Categories": the column "Name", top-level rows bold, every row with a
box, every branch open, the chosen ones ticked; its arrow column's header
empty on screen and "##common.expand##" in the accessibility tree (A12);
every arrow named "Collapse" before and after a press. Ticking "Arts" and
the window's "Save" gave two chips, unticking one gave one, and the
window's "Close" after a tick left the chips. Leaving for "Title &
Abstract" and back, or reloading, without the page's "Save" showed
"Selected: None" with no question; after "Save" ("Saved", 200) and a
reload the chips were back. A new version carried the categories over; a
change saved on it left the earlier version and the visitor's page as
they were.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-25 (Rule 2), all three apps: "Zoology" seeded
first, "Arts" with "Sculpture" then "Painting", "Mathematics" with an
English name only and French names for the rest. In English every list
read alphabetically (Arts, Delta, Mathematics, Movable, Science, Zoology;
Painting, Sculpture). In French every named category sorted by its French
name (Animaux, Beaux-arts, Delta, Movable, Sciences; Modelage, Peinture),
and "Mathematics" came after all of them, in the tab, the "Browse" block,
the home row and the "Select Categories" window; the categories without a
French name stood in a different order in each of those lists.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-25 (Fields, the delete dialog; Rule 7;
Side effects), all three apps, as manager, Editor (OJS, OMP) and Site
Administrator: "Delta" with "Delta Sub" › "Delta Subsub", a published
item in "Delta", one in "Delta Subsub" and "Arts", a submitted one in
"Delta Sub" (jobs run). The dialog read as Fields quotes it, the count 2
("Physics" 1, a leaf 0); "delta" and "Science " kept the button grayed,
the exact name enabled it; in French the shown French name enabled it
and the English one did not. "Cancel" closed it with no request and the
row stayed. Confirmed: "Category Deleted", ""Delta" and its 2
sub-categories have been successfully deleted.", "Back to Categories".
Afterwards the three addresses answered 404; the "Delta" item's page had
no "Categories" line and the other read "Categories Arts", both still
open; "Arts" still listed its item; the submitted item's entry page read
"Selected: None" (before: "Delta > Delta Sub"); "Filters" offered no
Delta line.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-25 (Rule 9; A1), all three apps: an empty
category read "0 Items" and "0 - 0 of 0 items" (OJS, OPS; the heading
"All Items" clipped to 1 px) and "0 Titles", "All Books" and nothing under
it (OMP); "Nothing has been published in this category yet." and "No
titles have been published yet." never showed. "Items per page" 1 with
three items: "1 - 1 of 3 items 1 2 3 > >>", "2 - 2 of 3 items << < 1 2 3 >
>>", "3 - 3 of 3 items << < 1 2 3"; "Page links" 2: "1 2 > >>"; back at
25, "1 - 3 of 3 items" and no links. OMP: "3 Titles", the first book only,
no page links.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-25 (Rule 9): the seeded press's "Applied
Science" and "Computer Vision" pages and every scratch press's category
page loaded with heading, count, breadcrumb and "Subcategories"; no
connection ended.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-25 (Rule 10; A2), all three apps: "Beta
Item", "Alpha Item" and "Gamma Item" published in that order into
"Ordering" (one publication date); saved at each of the four choices (OMP
also the two series-position choices), the page listed "Beta Item",
"Alpha Item", "Gamma Item" every time. OMP: "Gamma Item" made featured in
the Catalog moved to the top, though featured in no category. Catalog
browse's claim check (2026-09-27, its note td9) saw a book featured in
its series only and one featured in the catalog only listed first as
well; Catalog management's A10 (walked 2026-10-03) owns the order. Why:
note i.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-25 (Rule 11; A5), all three apps: the seeded
"Computer Vision" read "Home / Computer Science / Computer Vision",
"Home" and "Computer Science" as links, the name not; "Applied Science"
read "Home / Applied Science" with "Subcategories" "Computer Science",
"Engineering"; a scratch "Quantum" under "Physics" under "Science" read
"Home / Physics / Quantum".

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-25 (Rule 12; A6, A7, OMP1), all three apps:
a 300 × 200 picture showed as 100 × 67 and a 40 × 40 one at 40 × 40 (OJS,
OPS); pressing it changed nothing; its full-size address, typed, answered
the picture (OJS, OPS). "Alternate text" "A red square" saved and
reopened, yet the image was named "null" (OJS, OPS) and "Pictured", the
category's name (OMP). OMP: a broken-picture mark (0 × 0) with the
category's name beside it; the small and full-size addresses answered 200
with an empty HTML body; the description showed.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-25 (Fields, the "Browse" block; Rules 14,
15; Settings bullets 7, 8; A10, A20, OMP2, OMP3, OMP4), all three apps: on
a scratch journal, server and press with no category, the block enabled
("The plugin "Browse Block" has been enabled.") and ticked on screen
showed "Browse" and "Categories" with an empty list (OJS, OPS), or
"Browse" and "New Releases" (OMP). With "Zoology", "Arts", "Science" ›
"Physics" › "Optics" › "Lasers" and "Science" › "Astronomy" added in that
order: OJS and OPS nested every level in name order, each level indented
further, every link opening its page; on each category's page only that
link was marked, grey with a grey bar; while the block was placed the
breadcrumb's last step got the same bar on every page, and not before
(OMP's breadcrumb unchanged). OMP: one alphabetical run, every
sub-category indented one step, the current category marked;
"Categories" unticked in "Settings" and saved removed the line and the
links from the home page and the category pages, "Cancel" kept the box;
all three boxes unticked left "Browse" alone. Thirty top-level categories
were all listed. A signed-in Reader and the manager saw the same block.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-25 (Actors row 4; Rules 18, 18a; Side
effects; A13), OJS and OMP, two scratch contexts each: "Arts" ticked for
"Eve Editor" and "Sam Section" (then for a Section Editor on no section),
the tab's "Assigned To" reading their names and the window reopening
ticked. The author, with "Categories" at "Yes", submitted through the
wizard choosing "Arts" ("Categories Arts" on "Review"): the submission's
participants listed the author alone, the ticked editor's dashboard read
"Assigned to me (0)" and her mailbox stayed empty, and the managers got
"A new submission needs an editor to be assigned: "{title}""; on OJS the
section's Section Editor was not assigned either. "Arts" added later on a
second submission's entry page, and an editor unticked afterwards,
changed nothing, as nothing is assigned on a scratch context at all. The
seeded journal, the install's first, is shared and was only read, so the
working case and Rule 18b were not driven (A14).

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-25 (Rules 8, 8a; A3), all three apps:
"Physics Only Item" was listed on "Physics" alone and "Science" listed
only its own; "Science Item" left "Science" at "0 Items" before the queue
ran while its own page named "Science"; a later "Late Item" was missing
from the list and from the count ("1 Items") until the jobs ran ("2
Items"). OJS: an article scheduled into a 2030 issue was not listed. A
submission in the workflow was not listed. An article unpublished on
screen ("Unpublish", OPS "Unpost", confirming "Are you sure you don't
want this to be published?" / "…posted?") left the list before any job
ran. The seeded "Applied Science" read "0 Items" while "Engineering"
listed items, on a fleet the suites had published into; on a fresh
fleet, where no seeded item sits in a category (seed-facts "Install
defaults"), both read "0 Items" ("0 Titles"), re-read 2026-12-04 (note
td18).

<a id="fn-td15"></a>
**td15** — Walked 2026-10-02 (Rule 12a; A22), OJS and OPS on `main`,
the default dataset, in passing by the OMP1 issue report's walk
(`shared/playwright/checks/issues/category-picture/walk.js`,
`WALK=nb-template`): "Computer Science", which has no picture, its small
copy's address typed (`…/catalog/thumbnail?type=category&id={id}`, OPS
`…/preprints/thumbnail?…`, `{id}` the category's id). The server log read "Trying to access array
offset on null" (`PKPCatalogHandler.php` line 145, `thumbnail()`) and
the browser never finished loading. `fullSize()` reads the same array
(line 121) and is expected to fail the same way; not typed. A press,
walked 2026-11-05 at the head of pkp/omp#2553 (the OMP1 fix): both
addresses answer "200 OK", "Content-Type: directory", "Content-Length:
4096" and no body, with the same warning at lines 121 and 145; at its
base they answered an empty page. OJS on `main` answered the same that
day.

<a id="fn-td16"></a>
**td16** — Walked 2026-10-02 (Rule 9a; A23), OJS, OMP and OPS on `main`,
the default dataset, signed out, in passing by the A1 issue report's
walk (`shared/playwright/checks/issues/empty-category-no-message/walk.js`,
`WALK=neighbour`, its step "n9 its page 2, past the last one"), with
that report's fix applied and without, the same both times:
"Anthropology" (under "Social Sciences") held one published item, placed
there through the screens by `dbarnes`, with "Items per page" at 25. Its
page listed the item under "1 Items" and "1 - 1 of 1 items" (OMP "1
Titles", "All Books", the book and no paging line).
`…/publicknowledge/en/catalog/category/anthropology?categoryPage=2` (OPS
`…/preprints/category/anthropology?categoryPage=2`) answered 200, titled
"Anthropology | Journal of Public Knowledge" ("… | Public Knowledge
Preprint Server", "… | Public Knowledge Press"), and read "Home / Social
Sciences / Anthropology", the heading "Anthropology", "1 Items", the
heading "All Items" over an empty list and "26 - 1 of 1 items", with no
page links; OMP "1 Titles" and "All Books", nothing under it. No request
failed and the server logs stayed empty. A category of several pages was
not typed past its end, the walk was not repeated at the 2026-10-07
tips, and stable-3_5_0 was not driven.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-11-16 (Fields, the category window and "Path";
Rules 5, 5a, 13; scenario 1), OJS, OMP and OPS, each on PostgreSQL (two
runs), MySQL 8.0.46 (the `mysql` line, two runs) and MariaDB 10.11.19
(the `mariadb` line, two runs), with `shared/playwright/checks/U16/K16c/k16c.js`
on scratch contexts as a throwaway manager; addresses read signed out and
as that manager, the same. PostgreSQL: "Crafts" with "ARTS" and "Weaving"
with "Arts" both saved beside "Arts" (path "arts"), "Edit Category"
reopened "ARTS", and `…/category/arts`, `ARTS` and `Arts` opened "Arts",
"Crafts" and "Weaving"; `aRtS`, `crafts`, `CRAFTS`, `weaving`, `WEAVING`
and `Science` answered the bare 404 page. MySQL and MariaDB: both saves
answered 400 `POST …/api/v1/categories?parentCategoryId=undefined` with
the body
`{"path":["The category path already exists. Please enter a unique path."]}`;
the message under "Path" (box invalid), the footer "Please
correct one error." with "Go to Path: The category path already exists.
Please enter a unique path." and "Jump to next error", "Save" disabled
until "Path" changed, the notice "The form was not saved because 1
error(s) were encountered. Please correct these errors and try again.",
the window open; with "crafts" (and "weaving") the save went through.
`ARTS`, `Arts` and `aRtS` opened "Arts", `CRAFTS` "Crafts". Every
database: "Science" (path "science") edited to "SCIENCE" saved (200,
"Category saved", reopened "SCIENCE"); then on PostgreSQL `science` and
`Science` answered 404 and `SCIENCE` opened "Science", on MySQL and
MariaDB all three opened "Science". An unknown path answered the bare
404 page on every database. The "Go to Path" and "Jump to next error"
buttons were not pressed; links after a case-only change were not read.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-04 (Rules 8–8c, 16b; Side effects; A3,
A27), OJS, OMP and OPS on `main`, two runs each on scratch contexts as a
throwaway manager, pages read signed out, with
`shared/playwright/checks/U16/INC1204/inc1204.js`. "Leaver Study",
published in "Oceans", got a new version ("Create New Version"); on its
entry page ("Publication Settings", "Catalog Entry", "Preprint entry")
"Remove Oceans", "Rivers" chosen, the page's "Save" (200; the chip
"Remove Rivers", also after a reload), then published (OPS posted; 200).
With its `UpdateSubmissionSearchJob` pending, "Oceans" and "Rivers" both
read "0 Items" ("0 Titles"); after the drain both read "1 Items" ("1
Titles") and listed it, the summary's title opening the article's page,
whose category links named "Rivers" alone. The earlier version's page
(`…/version/<publicationId>`) named "Oceans" under "This is an outdated
version published on 2026-12-04. Read the most recent version."; the
workflow's two entry pages showed "Oceans" and "Rivers"; both
publications status 3. The earlier version then unpublished
("Unpublish", OPS "Unpost"; 200; the later one still status 3): with
the job pending, "Oceans" and "Rivers" read "0 Items" and the article's
page named "Rivers"; after the drain "Oceans" read "0 Items" and
"Rivers" "1 Items". Before saving the new version, "Remove Oceans"
pressed, then the side menu's "Title & Abstract" and the entry page
again: no dialog and no window, the field back at "Selected: Oceans"
with its chip. Rules 8 and 8a held again on a scratch "Science" with the
sub-category "Physics": a Physics-only item on "Physics" alone; a late
item missing from list and count ("2 Items") until its one job ran ("3
Items") while its page named "Science"; an item unpublished with its
job pending gone at once; OJS a scheduled item (status 5) and, on every
app, a workflow item absent, their addresses answering "404 Not Found".
The seeded "Applied Science" and "Engineering" read "0 Items" ("0
Titles") on the fresh fleet.

<a id="fn-f-a1"></a>
**f-a1** — `catalogCategory.tpl` (all three apps) tests `{if
empty($results)}`, and `$results` is the `LengthAwarePaginator`
`PKPCatalogHandler::category()` assigns, an object, so `empty()` is never
true; `page_info` on an empty paginator prints `navigation.items` with
`from` 0 ("0 - 0 of 0 items"). Before: stable-3_5_0 assigned
`publishedSubmissions` as an array. Changed by pkp/pkp-lib#8920 (ojs
`606ad4ef0b` 2026-01-09, `13bd3b2eaa` 2026-01-13).
Live-probed 2026-09-25: note td7. The "before" was not opened, the
stable-line servers being down.
Issue report: [pkp-e2e#586](https://github.com/jardakotesovec/pkp-e2e/issues/586) ([docs/issues/U16-A1-empty-category-no-message.md](../issues/U16-A1-empty-category-no-message.md)).

<a id="fn-f-a2"></a>
**f-a2** — Note i. Live-probed 2026-09-25: note td9, the order the items
were published in whatever the choice; whether that is the order Search
gives its results was not compared.
Issue report: [pkp-e2e#597](https://github.com/jardakotesovec/pkp-e2e/issues/597) ([docs/issues/U16-A2-category-order-of-articles-ignored.md](../issues/U16-A2-category-order-of-articles-ignored.md)).

<a id="fn-f-a3"></a>
**f-a3** — Note g (`whereIn('categoryIds', [$category->getId()])`, no
descendants); the same in stable-3_5_0's collector call
(`filterByCategoryIds([$category->getId()])`). Nested categories arrived
with pkp/pkp-lib#10404 (lib/pkp `198595800a`, 2025-05-12).
Live-probed 2026-09-25: note td14; re-held 2026-12-04: note td18.

<a id="fn-f-a4"></a>
**f-a4** — Note j. Live-probed 2026-09-25: note j.

<a id="fn-f-a5"></a>
**f-a5** — `breadcrumbs_catalog.tpl` prints one `$parent` step; its header
comment reads "This only supports one-level of nesting, as does the
category hierarchy data." `PKPCatalogHandler::category()` passes the
direct parent only.
Live-probed 2026-09-25: note td10.

<a id="fn-f-a6"></a>
**f-a6** — Note g: a `div` carries the `href`; there is no `<a>`. The
markup dates from ojs `ea9c1cefd4` (2018-12-17, pkp/pkp-lib#4158).
Live-probed 2026-09-25: note td11.
Issue report: [pkp-e2e#599](https://github.com/jardakotesovec/pkp-e2e/issues/599) ([docs/issues/U16-A6-A7-category-picture-not-link-alt-null.md](../issues/U16-A6-A7-category-picture-not-link-alt-null.md)), shared with [A7](#a7).

<a id="fn-f-a7"></a>
**f-a7** — Note g: OJS and OPS `alt="null"`, OMP
`alt="{$category->getLocalizedTitle()|escape}"`; `image.altText` is saved
by `saveCategory()` and read by no template.
Live-probed 2026-09-25: note td11.
Issue report: [pkp-e2e#599](https://github.com/jardakotesovec/pkp-e2e/issues/599) ([docs/issues/U16-A6-A7-category-picture-not-link-alt-null.md](../issues/U16-A6-A7-category-picture-not-link-alt-null.md)), shared with [A6](#a6); OJS's and OPS's "null" since ojs caa6c07dc7 (2019), a regression.

<a id="fn-f-a8"></a>
**f-a8** — Note d (`/` allowed by `CATEGORY_PATH_REGEX`) and note g: the
link carries "%2F", and `category()` looks up `$args[0]` only, the part
before the first "/" once the address is split.
Live-probed 2026-09-25: note td2.
Issue report: [pkp-e2e#584](https://github.com/jardakotesovec/pkp-e2e/issues/584) ([docs/issues/U16-A8-category-path-slash-wrong-page.md](../issues/U16-A8-category-path-slash-wrong-page.md)).

<a id="fn-f-a9"></a>
**f-a9** — `grid.category.pathAlphaNumeric` against `CATEGORY_PATH_REGEX`
(note d).
Live-probed 2026-09-25: note d ("my path" and "café" refused, "a-b_c.d" and
"sci/phys" saved).
Issue report: [pkp-e2e#483](https://github.com/jardakotesovec/pkp-e2e/issues/483) ([docs/issues/U17-OMP2-path-message-only-letters-and-numbers.md](../issues/U17-OMP2-path-message-only-letters-and-numbers.md)).

<a id="fn-f-a10"></a>
**f-a10** — Note h (`{if $browseCategories}` on a `LazyCollection`).
Live-probed 2026-09-25: note td12.
Issue report: [pkp-e2e#603](https://github.com/jardakotesovec/pkp-e2e/issues/603) ([docs/issues/U16-A10-browse-block-empty-categories-line.md](../issues/U16-A10-browse-block-empty-categories-line.md)).

<a id="fn-f-a11"></a>
**f-a11** — Note c. Live-probed 2026-09-25: note td1; the "Select
Categories" window's arrows: note td4.
Issue report: [pkp-e2e#588](https://github.com/jardakotesovec/pkp-e2e/issues/588) ([docs/issues/U16-A11-category-arrows-keyboard-and-names.md](../issues/U16-A11-category-arrows-keyboard-and-names.md)).

<a id="fn-f-a12"></a>
**f-a12** — Note f (`common.expand`, a key no locale file defines, is the
arrow column's screen-reader-only header). Live-probed 2026-09-25 in all
three apps, the entry pages' and the Filters' window: the drawn header cell
empty, the accessibility tree's column header "##common.expand##". The
"##COMMON.EXPAND##" seen on 2026-09-24 during another feature's check
(Identifiers) was that hidden text read with the table's upper-case style.
Issue report: [pkp-e2e#589](https://github.com/jardakotesovec/pkp-e2e/issues/589) ([docs/issues/U16-A12-select-categories-column-raw-code.md](../issues/U16-A12-select-categories-column-raw-code.md)).

<a id="fn-f-a13"></a>
**f-a13** — `SubEditorsDAO::assignEditors()` through the `AssignEditors`
listener (note k) serves sections and categories alike, so the category
path fails where the section's does (the wizard spec's A8: every context
but the install's first). Live-probed 2026-09-25 (OJS, OMP): note td13. A
preprint server offers no one to tick (OPS1).
Re-walked 2026-10-02 on main (OJS and OMP, a second journal and press made on screen: only the author listed, the managers alerted; the dataset's own journal and press assigned the editor) and on stable-3_5_0 (assigned there); the U21 A8 report's fix tried again, the category path included. Issue report: [pkp-e2e#329](https://github.com/jardakotesovec/pkp-e2e/issues/329) ([docs/issues/U21-A8-section-editors-not-assigned-second-journal.md](../issues/U21-A8-section-editors-not-assigned-second-journal.md)).

<a id="fn-f-a14"></a>
**f-a14** — Note k: `AssignEditors` runs once, on submission, and nothing
re-runs it when categories or ticks change later. Not driven: every scratch
context assigns nobody (A13) and the install's first journal is shared and
only read (note td13), so this entry is a code reading.

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-09-25, all three apps (the press's category
page on OMP only; OJS and OPS showed it translated, "1 titre(s)", "Tous les
titres"): at `…/fr_CA/management/settings/context` the tab, a row's menu,
"Delete Category" and the "Select Categories" window printed
`##grid.category.categoryName##`, `##manager.category.assignedTo##`,
`##common.moreActions##`, `##manager.category.toggleSubcategories##` (the
headers upper-cased by style), `##manager.category.expandSubcategories##`,
`##manager.category.deleteCategory##`,
`##manager.category.delete.confirmationTitle##`,
`##manager.category.delete.message.body##`,
`##manager.category.confirmDelete##`, `##manager.selectCategories##` and
`##list.collapse##`: keys with no fr_CA text.
Re-walked 2026-10-02 on main and stable-3_5_0, all three apps: the press category page's `catalog.browseTitles` and `catalog.category.heading` and the tab's `common.moreActions` are released texts French (Canada) lacks on 3.5 too; the rest (`grid.category.categoryName`, `manager.category.*`, `manager.selectCategories`, `list.collapse`) are main-only texts.

<a id="fn-f-a16"></a>
**f-a16** — Live-probed 2026-09-25, all three apps: "Science" renamed
"Science unsaved" and closed with "Close", and "Zoology" changed and closed
with Escape: no dialog, the tab kept the saved names; the same category's
"Edit" reopened the unsaved name with the saved "Path", also after the
"Masthead" tab and back; "Arts"'s "Edit" and "Add Category" opened with
their own values; after a reload "Edit" showed the saved name. Leaving the
page with the window open and changed asked nothing.
Re-walked 2026-09-30 on main, all three apps, by the issue report's
`shared/playwright/checks/issues/unsaved-name-kept-after-closing-edit-panel/reach.js`
(a dataset category, " Draft" added to its name, the window shut with its
close control, "Edit" and an unchanged "Save"): the row kept the saved
name, the reopened "Name" held the abandoned text, and the save stored
it. Mechanism: `CategoryManager/categoryManagerStore.js`
`getCategoryForm()` fills the form through `useForm`'s `setValues()`
with a shallow copy of the row, so the form's name field is the row's
own per-language object, and `Form.vue::fieldChanged()` writes each
keystroke into it (`field[prop][localeKey] = value`); closing discards
only the form. The row prints the API's `localizedTitle` string, so it
keeps the saved name, unlike Institutions A2. The report's severity,
medium, is the entry's impact.
Issue report: [pkp-e2e#4](https://github.com/jardakotesovec/pkp-e2e/issues/4) ([docs/issues/U66-A2-unsaved-name-kept-after-closing-edit-panel.md](../issues/U66-A2-unsaved-name-kept-after-closing-edit-panel.md)).
Re-walked 2026-10-02 by the issue report's `reach.js` on `main` (all three apps: the reopened "Name" held the abandoned text and an unchanged "Save" stored it) and on stable-3_5_0 (clean: its grid rebuilds "Edit Category" at each opening and asks before closing with a change); the report's "Tracked in" lists A16.

<a id="fn-f-a17"></a>
**f-a17** — Live-probed 2026-09-25, all three apps: note d (the preview's
`src` "[object Event]", a GET `…/management/settings/[object%20Event]`
answering 404, then "Save" refused with `form.invalidImage`).
Issue report: [pkp-e2e#600](https://github.com/jardakotesovec/pkp-e2e/issues/600) ([docs/issues/U16-A17-not-a-picture-broken-preview.md](../issues/U16-A17-not-a-picture-broken-preview.md)).

<a id="fn-f-a18"></a>
**f-a18** — `CategoryDeleteDialogBody.vue` (note e): the input has no
label, `aria-label` or placeholder. Live-probed 2026-09-25, all three apps:
the accessibility tree lists it as a `textbox` with no name.
Issue report: [pkp-e2e#590](https://github.com/jardakotesovec/pkp-e2e/issues/590) ([docs/issues/U16-A18-delete-category-box-unnamed.md](../issues/U16-A18-delete-category-box-unnamed.md)).

<a id="fn-f-a19"></a>
**f-a19** — Note g: `catalog.browseTitles` "{$numTitles} Items" (OMP
"{$numTitles} Titles") has one form for every number. Live-probed
2026-09-25, all three apps: "Physics" and "Quantum", one item each.
Issue report: [pkp-e2e#587](https://github.com/jardakotesovec/pkp-e2e/issues/587) ([docs/issues/U16-A19-one-item-reads-1-items.md](../issues/U16-A19-one-item-reads-1-items.md)), shared with [Catalog browse A1](U68-catalog-browse.md#a1).

<a id="fn-f-a20"></a>
**f-a20** — Note h: the block's inline style for the class `current` also
matches the breadcrumb's last step, `li.current`. Live-probed 2026-09-25,
OJS and OPS: "About the Journal" had no bar before the block was placed and
a 4 px left border in rgb(221, 221, 221) with padding after it, as every
category page's breadcrumb did; OMP's breadcrumb had no bar.
Issue report: [pkp-e2e#604](https://github.com/jardakotesovec/pkp-e2e/issues/604) ([docs/issues/U16-A20-browse-block-restyles-breadcrumb.md](../issues/U16-A20-browse-block-restyles-breadcrumb.md)).

<a id="fn-f-a21"></a>
**f-a21** — Note d: `CategoryForm` builds the description
`grid.category.urlWillBe` from a sample URL for `catalog/category/path`
(OPS `preprints/category/path`). `ManagementHandler` builds one
`CategoryForm` per settings page, and the window reuses it for "Add" and
"Edit", so the server cannot put a category's own path into the help.
Live-probed 2026-09-25: note td2 (the new category's window, the literal
"path" kept while typing). The "Edit Category" case is a code reading,
2026-10-02, by the Sections OMP8 issue report
([docs/issues/U17-OMP8-series-path-help-never-shows-path.md](../issues/U17-OMP8-series-path-help-never-shows-path.md),
Cause, "Reach"), which leaves the category window out of its fix.

<a id="fn-f-a22"></a>
**f-a22** — Note td15: `PKPCatalogHandler::thumbnail()` reads the
category's `image` setting, null for a category with no picture, logs
the PHP warning "Trying to access array offset on null" and sends a
response the browser never completes. A guard that answers
`NotFoundHttpException` when the category has no picture, in
`thumbnail()` and `fullSize()`, would give the 404 (the OMP1 report's
"What goes with it", 2026-10-02).
Issue report: [pkp-e2e#934](https://github.com/jardakotesovec/pkp-e2e/issues/934) ([docs/issues/U16-A22-category-no-picture-address-never-loads.md](../issues/U16-A22-category-no-picture-address-never-loads.md)).

<a id="fn-f-a23"></a>
**f-a23** — Note td16. `PKPCatalogHandler::category()` (note g) takes the
page from `getRangeInfo($request, 'category')`, the `categoryPage` query
variable the page links carry (`smartyPageLinks()`, `name="category"`),
and hands it to `paginate()` without comparing it with the paginator's
`lastPage()`: no `NotFoundHttpException` for a page past the end, on any
of the three apps. OJS's and OPS's `catalogCategory.tpl` then print
`{page_info iterator=$results}`: `PKPTemplateManager::smartyPageInfo()`
computes `from` as (page − 1) × `itemsPerPage` + 1 (26) and `to` as the
smaller of the total and page × `itemsPerPage` (1), and prints
`navigation.items` whenever the paginator has at least one page;
`smartyPageLinks()` prints nothing for a single page. OMP's template
prints no paging line (note g, U10 OMP2). Code read 2026-10-07 at ojs
`3265fdc673`, omp `0c6a3ebed1`, ops `8ae6c68e04`, each with lib/pkp
`f8285b0b8f`. Before, by the code alone: stable-3_5_0's `category()`
reads the page from the address's second part (`…/category/{path}/2`)
and has no past-the-end check either; it hands the template an empty
array, so its page would read "Nothing has been published in this
category yet." under the count, with no range line. The range line came
with pkp/pkp-lib#8920 (note f-a1). The pages that answer 404 past their
end: OJS `IssueHandler::archive()` (pkp/pkp-lib#10596) and OPS
`SectionsHandler::section()` (U17 note q); OPS `PreprintsHandler::index()`
does not (U17 OPS5), nor OMP's catalog and series pages (U68 A10, an open
question there). No issue report covers the category page: U17 OPS5's
report names it as not read.
Issue report: [pkp-e2e#1049](https://github.com/jardakotesovec/pkp-e2e/issues/1049) ([docs/issues/U16-A23-category-page-past-last-not-404.md](../issues/U16-A23-category-page-past-last-not-404.md)).

<a id="fn-f-a24"></a>
**f-a24** — Note d. lib/pkp `Category\Repository::validate()` accepts the
upload on `getimagesize()`, which reads only the picture's header;
`CategoryCategoryController::saveCategory()` stores the category before
`generateThumbnail()` decodes the picture: `imagecreatefrompng()` returns
false on the damaged data and `imagecopyresampled()` throws. An existing
cover survives on `main` only by accident: the controller reads the old
cover only when no new file is sent, so it never deletes the old files.
3.5's grid `CategoryForm` (lib/pkp
`controllers/grid/settings/category/form/CategoryForm.php`) stores the
category, deletes the old files, then fails the same way. Walked
2026-10-13 on PKP's default test dataset as `rvaca`, `main` (OJS, OMP,
OPS) and `stable-3_5_0` (the three; "History" on OPS 3.5), with a 2×3
PNG whose image-data checksum is wrong. On `main`, "Add Category" with
the damaged picture: `POST {context}/api/v1/categories` answered 500
`{"error":"imagecopyresampled(): Argument #2 ($src_image) must be of
type GdImage, false given"}`, the notice "An unexpected error has
occurred. Please reload the page and try again.", the window open; after
a reload the category listed, stored with no `image`. "Applied Science"
given a sound PNG ("Category saved"), then the damaged one: the same 500,
and after a reload its picture still answered 200 image/png. On 3.5 both
saves answered 500 with an empty body, the window open with no notice;
after the reload the new category listed without a picture, and
"Applied Science"'s "Current Image" (`catalog/thumbnail?type=category&id=1`,
`preprints/…` on OPS) answered 200 with an empty body where it had
answered a 97-byte PNG. The server logged at each damaged save
`imagecreatefrompng(): gd-png: fatal libpng error: IDAT: CRC error`, then
the `TypeError` in `CategoryCategoryController.php` (`main`). A damaged
JPG or GIF passes the same header check and fails the same decode
(checked outside the app, not walked). Kept script:
`shared/playwright/checks/issues/series-damaged-cover-save-hangs/walk.js`.
Issue report: [pkp-e2e#952](https://github.com/jardakotesovec/pkp-e2e/issues/952) ([docs/issues/U17-OMP10-series-damaged-cover-save-hangs.md](../issues/U17-OMP10-series-damaged-cover-save-hangs.md)).

<a id="fn-f-a25"></a>
**f-a25** — `CategoryCategoryController::saveCategory()` (lib/pkp
`api/v1/categories/CategoryCategoryController.php`) stores the picture
with `moveTemporaryFile($context, $temporaryFile, $filenameBase, $user)`,
passing neither `$isImage` nor `$extension`. pkp-lib `07bc43fe67` ("Port
image upload checking fixes to main", pkp/pkp-lib#13512, Alec Smecher,
2026-10-16, a direct commit) split `PKPContextService::moveTemporaryFile()`
in two: the non-image branch now takes its extension from
`getDocumentExtension()` alone, which knows no `image/png`, where before
an unknown type fell back to `getImageExtension()`. Between that commit
and `042726ebf6` (the same day, the category call passing a `User`
where the method now takes one) the save answered 500; `042726ebf6`
exposed this. The category picture is the only caller without
`$isImage` or `$extension` in the three apps (code); the thumbnail is
named by the controller's own `generateThumbnail()` and keeps `.png`.
`Category\Repository::validate()` has already checked that the file is
a JPEG, PNG or GIF picture. `stable-3_5_0`, 3.4 and 3.3 save categories
through `controllers/grid/settings/category/form/CategoryForm.php`,
which names the file `<id>-category<image extension>` itself (code).
Live-probed 2026-10-19 on PKP's default dataset (pkp/datasets
`eaf024c`, PostgreSQL), freshly loaded, as `rvaca`, OJS, OMP and OPS
`main` (lib/pkp `042726ebf6`): "Add Category", "Name" "Maps", "Path"
`maps`, `photo.png` as "Cover Image", "Save": 200; `public/journals/1/`
(`presses/1/`, `contexts/1/`) held `8-category` and
`8-category-thumbnail.png`, the stored image read
`"uploadName":"8-category"`; the "Edit Category" preview
(`…/public/journals/1/8-category?…`) showed the picture, and the
category page's thumbnail on OJS and OPS; on OJS
`/index.php/publicknowledge/catalog/fullSize?type=category&id=8`
(OPS `preprints/fullSize`) answered 200 `image/png` with
`Content-Disposition: inline; filename="8-category"`. A PNG named
`photo.jpg` was accepted and stored as `9-category`. OMP's own
`catalog/fullSize` reads another folder ([OMP1](#omp1)). Before, the
`main` tips with lib/pkp `6ff76591a9..042726ebf6` reversed: stored as
`8-category.png`. A fix tried (the controller passing
`extension: $temporaryFileManager->getImageExtension(…)`, as the
thumbnail and the style sheet do): stored as `8-category.png`, the
full-size address naming `filename="8-category.png"`. Kept check
`shared/playwright/checks/sync/pkp-lib-13512/followup.js`, fix
`fix-followup.diff` in the same folder. Tracked in ci-triage "Open
regressions".
Issue report: [pkp-e2e#1167](https://github.com/jardakotesovec/pkp-e2e/issues/1167) ([docs/issues/2026-10-19-pkp-lib-13512-category-picture-no-extension.md](../issues/2026-10-19-pkp-lib-13512-category-picture-no-extension.md)).

<a id="fn-f-omp1"></a>
**f-omp1** — OMP `CatalogHandler::thumbnail()` / `fullSize()` read
`ContextFileManager(press)->getBasePath() . '/categories/' .
thumbnailName` (full size: `name`, the original upload name), where
stable-3_5_0's grid form stored category pictures; the current
`CategoryCategoryController::saveCategory()` moves the upload into the
context's public files as `{id}-category.{ext}` and the thumbnail as
`{id}-category-thumbnail.{ext}` (`PublicFileManager`), which lib/pkp's
`PKPCatalogHandler` reads for OJS and OPS. With no file at the old place,
`downloadByPath()` sends nothing.
Live-probed 2026-09-25: note td11.
Fixed by pkp/omp#2553 (pkp/pkp-lib#13730), whose `CatalogHandler` hands
the category case of both methods to `PKPCatalogHandler`; walked
2026-11-05 at its head `7d5c5ffa2a`, before its merge, on the OMP
dataset fleet: a picture saved through "Edit Category" (100 × 100, both
addresses `image/png`), and a 3.5 press whose "Applied Science" got its
picture through 3.5's form, upgraded to `main` (the migration
`I10404_UpdateCategoryImageNameFields` moves both files from
`files/presses/1/categories/` to `public/presses/1/` and swaps `name` and
`uploadName`): at the base `828150a8fe` the picture is broken and both
addresses answer an empty `text/html`, at the head it draws and both
answer the moved files byte for byte. Kept check
`shared/playwright/checks/sync/omp-2553/upgraded-picture.js`.
The head was force-pushed before the merge (`b5d8dd4d8a`, the same
base, `pages/catalog/CatalogHandler.php` +2/−10; the reviewed
`7d5c5ffa2a` no longer fetchable) and merged 2026-11-06 as `1ac42011ad`
(patch-id the new head's). Walked 2026-11-09 at OMP `d93fcd11a4` on
fresh datasets: a picture saved through "Edit Category" draws and both
addresses answer `image/png`; a 3.5.0-6 press given its picture through
3.5's form, dumped and upgraded (3.5.0.6 → 3.6.0.0) draws it 100 × 100,
both addresses byte-identical to the moved `1-category.png` and
`1-category-thumbnail.png`; an unknown id 404; a category with no
picture still never loads ([A22](#a22)).
Issue report: [pkp-e2e#598](https://github.com/jardakotesovec/pkp-e2e/issues/598), retired with the fix; the report deleted, its walk (`shared/playwright/checks/issues/category-picture/walk.js`, shared with A6, A7 and A17) kept.

<a id="fn-f-omp2"></a>
**f-omp2** — Note h (OMP flat array, `is_sub` one indent step at any depth;
order note i). Live-probed 2026-09-25: note td12.
Issue report: [pkp-e2e#605](https://github.com/jardakotesovec/pkp-e2e/issues/605) ([docs/issues/U16-OMP2-browse-block-flat-category-list.md](../issues/U16-OMP2-browse-block-flat-category-list.md)).

<a id="fn-f-omp3"></a>
**f-omp3** — OMP `plugins/blocks/browse/templates/block.tpl` prints
"Browse" in a `span.title`; OJS and OPS print it in an `h2`. Live-probed
2026-09-25: the accessibility tree read "Browse" as text on a press and as
a level-2 heading on a journal and a server.
Issue report: [pkp-e2e#606](https://github.com/jardakotesovec/pkp-e2e/issues/606) ([docs/issues/U16-OMP3-press-browse-not-a-heading.md](../issues/U16-OMP3-press-browse-not-a-heading.md)).

<a id="fn-f-omp4"></a>
**f-omp4** — Note h. Live-probed 2026-09-25: note td12 (the block's text
"Browse" and no link, in two runs).
Issue report: [pkp-e2e#607](https://github.com/jardakotesovec/pkp-e2e/issues/607) ([docs/issues/U16-OMP4-press-browse-block-empty-box.md](../issues/U16-OMP4-press-browse-block-empty-box.md)).

<a id="fn-f-ops1"></a>
**f-ops1** — Note k. Live-probed 2026-09-25: note k.
Issue report: [pkp-e2e#594](https://github.com/jardakotesovec/pkp-e2e/issues/594) ([docs/issues/U16-OPS1-preprint-category-offers-no-moderator.md](../issues/U16-OPS1-preprint-category-offers-no-moderator.md)).

<a id="fn-f-a26"></a>
**f-a26** — Live-probed 2026-11-13 on the `mysql` line (MySQL 8.0.46, PHP 8.3; OJS `3c99722dc8`, OPS `c74e5bf190`, pkp-lib `ad75b174f0`) and the `mariadb` line (MariaDB 10.11), each from a reset install, with `shared/playwright/checks/issues/category-without-translation-listed-first-mysql/walk.js` on OJS and OPS: a scratch context with English and French, "Arts"/"Beaux-arts", "Zoology"/"Animaux", "Science"/"Sciences" (under it "Physics"/"Physique", "Botany"/"Botanique", "Topology" in English only) and "Mathematics" in English only; "Browse Block" enabled and placed in the sidebar. In French the block read "Mathematics", "Animaux", "Beaux-arts", "Sciences" and the "Sciences" page's "Subcategories" "Topology", "Botanique", "Physique" (PostgreSQL: "Mathematics" and "Topology" last). The configurations run [43340246182](https://github.com/jardakotesovec/pkp-e2e/actions/runs/43340246182) reds OJS and OPS U16 S7 the same way on PHP 8.2 MySQL, PHP 8.2 MariaDB and PHP 8.3 MySQL. Code: `PKP\category\Collector::getQueryBuilder()` left-joins the `title` setting in `Locale::getLocale()` only and orders by `COALESCE(category_settings.setting_value) ASC`, a COALESCE of one argument (no fallback), so a category with no name in that language sorts as NULL: first on MySQL and MariaDB, last on PostgreSQL (note i). Since `198595800a` (pkp/pkp-lib#10404, 2025-05-12); on `ore` too (pkp-lib `356d223ea0`); 3.5 and 3.4 order by `seq` and the tree (code). OMP by code: its lists use the same Collector. Two fixes tried on the `mysql` line (beside the script): `fix.diff`, a category with no name in the language last, which makes every database list as PostgreSQL does (OJS and OPS U16 S7 pass); `fix-shown-name.diff`, sorted by the name shown (the primary language's where the page's is missing), which places "Mathematics" alphabetically on every database and so changes Rule 2 on PostgreSQL too.
Issue report: [pkp-e2e#1098](https://github.com/jardakotesovec/pkp-e2e/issues/1098) ([docs/issues/U16-A26-category-without-translation-listed-first-mysql.md](../issues/U16-A26-category-without-translation-listed-first-mysql.md)).

<a id="fn-f-a27"></a>
**f-a27** — Note l. `PKPCatalogHandler::category()` (lib/pkp, shared by
the three apps) asks the search builder since pkp/pkp-lib#8920 (lib/pkp
`ce23e18e83`, "Convert catalog handler to search toolset", 2026-01-09);
`DatabaseEngine::buildQuery()` keeps a submission when any of its
publications with status published has a `publication_categories` row
for the category. The article's page names the current publication's
categories. stable-3_5_0's category page filtered through the
submission `Collector` (`filterByCategoryIds()`), which matches
`s.current_publication_id` against `publication_categories`, so no
released version has it (code; `main` only). Live-probed 2026-12-04:
note td18. First seen 2026-12-02 on OJS and OPS while driving another
feature (Article landing page & reading).

<a id="fn-pr13242"></a>
**pr13242** — Driven at the PR heads of pkp/pkp-lib#13242 (pkp-lib
`f391a0c79f`, ojs `b1fb93402a`, ops `337b15c469`), before their merge,
2026-11-24: a 400 × 400 PNG as "Cover Image" came back 400 × 400 from
the category's small-copy address on a journal and a preprint server
(drawn 160 × 160 at the suite's window size, 20% of the column), where
`main` reduces it to 100 × 100.
`CategoryCategoryController` now falls back to 1024 instead of 100 when
the context's `coverThumbnailsMaxWidth` / `coverThumbnailsMaxHeight` are
empty. The team called it intended in the PR review's thread the same day.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Categories" tab: table, "Add Category" | Settings › Journal (Press, Server) › "Categories" | AFFM-013, VUE-030 |
| Row "More Actions" › "Add" (sub-category) | same tab | AFFM-014 |
| Row "More Actions" › "Edit" | same tab | AFFM-015 |
| Row "More Actions" › "Delete Category" and its dialogs | same tab | AFFM-016 |
| Row arrows (per row; the atlas's "global toggle" is only the arrow column's hidden heading) | same tab | AFFM-017 |
| "Add Category" / "Edit Category" window | same tab | VUE-054 |
| Categories API (list, add, edit, delete; its `categoryFormComponent` route has no method, see UNASSIGNED) | `api/v1/categories` | API-010 |
| The category record (name, path, description, order, picture, parent) | — | SET-004 |
| A category's page, its picture and small copy | `catalog/category/{path}` (OPS `preprints/category/{path}`), later pages `?categoryPage={n}`, `…/fullSize`, `…/thumbnail` | ROUTE-006, AFFR-072 |
| The home page's row of categories {OJS} | journal home (owned by *Appearance & theming*, its Rule 15) | AFFR-024 |
| "Browse" block {OJS OPS}, press's "Browse" block categories part {OMP} | the sidebar | AFFR-086, PLUG-001 |
| A press's "New Releases" on its category page | category page {OMP} (*Catalog browse*) | AFFR-072 (OMP rows, handed on) |
| A preprint server's category links in its home and "Archives" header | *Sections* (cited) | AFFR-078 |
| "Categories" field and "Select Categories" window | Publication Settings / "Preprint entry" / "Catalog Entry"; wizard "For the Editors" ("For Readers" on OPS); "Filters" | VUE-090 (the window, cited from *Publication metadata*) |

## Reference — code anchors

- Management UI: ui-library `src/managers/CategoryManager/`
  (`CategoryManager.vue`, `CategoryTreeRow.vue`,
  `CategoryManagerCellName.vue`, `CategoryManagerCellAssignedTo.vue`,
  `CategoryManagerCellMoreActions.vue`, `CategoryDeleteDialogBody.vue`,
  `EditCategoryFormModal.vue`, `categoryManagerStore.js`,
  `useCategoryManagerConfig.js`), `src/components/Table/TableCellTreeExpand.vue`;
  each app's `templates/management/context.tpl`;
  `lib/pkp/pages/management/ManagementHandler.php`.
- Form and API: `lib/pkp/classes/components/forms/context/CategoryForm.php`;
  `lib/pkp/api/v1/categories/CategoryCategoryController.php`.
- Model: `lib/pkp/classes/category/` (`Category.php`, `Repository.php`,
  `Collector.php`, `DAO.php`, `maps/Schema.php`);
  `lib/pkp/schemas/category.json`;
  `lib/pkp/classes/migration/install/CategoriesMigration.php`;
  `lib/pkp/classes/context/SubEditorsDAO.php`,
  `lib/pkp/classes/observers/listeners/AssignEditors.php`.
- Picker: ui-library `src/components/Form/fields/FieldAutosuggestPreset.vue`,
  `FieldBaseAutosuggest.vue`, `VocabularyModal/`; OJS and OPS
  `classes/components/forms/publication/IssueEntryForm.php`, OMP
  `classes/components/forms/publication/CatalogEntryForm.php`;
  `lib/pkp/classes/components/forms/submission/ForTheEditors.php`,
  `lib/pkp/classes/components/forms/dashboard/PKPSubmissionFilters.php`;
  `lib/pkp/classes/components/forms/context/PKPMetadataSettingsForm.php`.
- Reader pages: `lib/pkp/pages/catalog/PKPCatalogHandler.php`, OJS and OPS
  `pages/catalog/index.php`, OPS `pages/preprints/index.php`, OMP
  `pages/catalog/CatalogHandler.php`; each app's
  `templates/frontend/pages/catalogCategory.tpl`;
  `lib/pkp/templates/frontend/components/breadcrumbs_catalog.tpl`; OMP
  `templates/frontend/components/monographList.tpl`;
  `lib/pkp/classes/search/SubmissionSearchResult.php`,
  `lib/pkp/classes/search/engines/DatabaseEngine.php`.
- Browse block: each app's `plugins/blocks/browse/` (`BrowseBlockPlugin.php`,
  `templates/block.tpl`; OMP also `BrowseBlockSettingsForm.php`,
  `settings.xml`, `templates/settingsForm.tpl`).
- Locale: lib/pkp `locale/en/manager.po` (`grid.category.*`,
  `manager.category.*`, `manager.categories.*`,
  `manager.submitWithCategories.*`, `manager.selectCategories`), `common.po`
  (`common.categorySeparator`, `catalog.category.noItems`,
  `catalog.category.subcategories`, `catalog.sortBy.*`,
  `category.category`, `category.coverImage`, `navigation.items`); app
  overrides: OJS and OPS `catalog.browseTitles`, `catalog.category.heading`,
  `catalog.sortBy`, `catalog.sortBy.categoryDescription`,
  `grid.category.path`; OMP `catalog.browseTitles`,
  `catalog.category.heading`, `catalog.noTitles`, `catalog.sortBy*`;
  each app's `plugins/blocks/browse/locale/en/locale.po`.
