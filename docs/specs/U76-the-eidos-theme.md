---
name: the-eidos-theme
status: verified
---

# The Eidos theme {OJS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal's managers decide how its public site looks. Besides the
"Default Theme", a journal now ships a second theme, **"Eidos"** ("An
official theme from PKP that is highly configurable."), off until a
manager ticks it on the Plugins list and chooses it under "Theme". Under
Eidos every public page of the journal is drawn anew: a header in one of
three layouts, a footer that also carries the sidebar blocks, and the
journal's colours from one or two chosen colours or a full palette. The
home page is a stack of **blocks** (the latest announcement, the current
issue, the latest articles, a search box, the categories, a "How to
Submit" invitation and others) that the manager picks and orders; the
article page puts the article's details in **tabs** ("Article", "Peer
Review", "Comments", "Metrics", "Metadata") beside a column of chosen
**metadata blocks** (short labelled facts such as the DOI or the
publication date) and "Download", "Cite" and "Share" buttons. Readers
meet the result on the issue and archive pages, search, categories,
announcements, the About pages, and on login and registration, which
Eidos draws as a panel without the header. This spec owns what a
journal looks like under Eidos and the theme's options: what each page
shows and offers, where it differs from the Default Theme, and the pages
Eidos does not draw. What each page's content is (which articles a
search finds, who may register, what a masthead lists) stays with the
feature that owns that page, whose spec describes it under the Default
Theme. Eidos can also draw the site's own pages (the site's home page
and the pages outside any journal). <sup>a</sup>

OMP and OPS do not install Eidos: a press's and a preprint server's
Plugins list holds "Default Theme" alone under "Theme Plugins", and their
"Theme" list offers nothing else. Both carry the shared lists of blocks
Eidos draws from, with no theme that uses them. <sup>a</sup>

## Actors & permissions

Who opens the Settings pages, and what every other role gets there, is set
out in [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access):
the manager-level roles of the journal whose role allows changes to
Settings (the Journal Manager, the Editor and the Production Editor on a
new journal), and the Site Administrator. This spec calls them "whoever
opens the Settings pages". The Plugins list itself, its tick boxes and
who may use them, is [Plugins management](U62-plugins-management.md)'s.
Visitors need no account. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Offer "Eidos" under "Theme"** (tick "Eidos" under "Theme Plugins" on Settings › Website › "Plugins") | • whoever opens the Settings pages; nobody else <sup>b</sup> |
| **Choose "Eidos" for the journal and change its options** (Settings › Website › "Appearance" › "Theme", "Save") | • whoever opens the Settings pages, once "Eidos" is ticked (Rules 1–2)<br>• the Site Administrator also from the journal's Settings Wizard, while "Eidos" is ticked on the site's own Plugins list (Rule 2a) <sup>b</sup> |
| **Make "Eidos" the site's own theme** (Administration › "Site Settings": "Plugins", then "Appearance" › "Theme") | • the Site Administrator alone (Rules 55–57) <sup>b</sup> |
| **See the journal's pages drawn by Eidos** | • any visitor, signed in or not; on a journal that requires visitors to sign in, or that is not enabled, a signed-out visitor gets Eidos's Login page instead (Rule 47; [Journal identity & about pages](U07-journal-identity-and-about-pages.md), Rule 22)<br>• a signed-in Journal Manager gets the same About pages as a visitor, with no "Edit" link to the setting behind the page ⚠ [A41](#a41); the "Information" pages, which Eidos does not draw (Rule 54), keep theirs <sup>b</sup> |
| **See an unpublished version's page with the preview notice** | • the roles [Article landing page & reading](U13-article-landing-page-and-reading.md) names for the preview; the notice is Rule 28 <sup>k</sup> |

## Fields & validation

**"Theme" with "Eidos" chosen** (Settings › Website › "Appearance" ›
"Theme"). Choosing "Eidos" in the "Theme" list replaces the Default
Theme's fields under it at once, before any save, with the fields below,
top to bottom; "Save" stores the choice and every field
([Appearance & theming](U10-appearance-and-theming.md), Rule 2, for
"Saved" and a change left unsaved). A field marked "per language" takes a
value in each form language. The defaults are what a journal shows before
its first save of Eidos. None of the fields refuses a value. <sup>c</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Header" | no | Three choices under "Choose the layout of the logo and navigation menus in the header of your site. The default layouts work for most sites. Only use the One Line option if you have a small number of items in your navigation menu.": "Default" (chosen), "Boxed Layout", "One Line (logo and navigation menu on one line)" (Rule 6) <sup>c</sup> |
| "Homepage Image Position" | no | Four choices under "Choose how to display the Homepage Image on the header of your website. The Homepage Image can be uploaded in the Appearance > Setup settings." (the last words a link to that tab): "Above Header" (chosen), "Behind Header", "Below Header", "Don't show the homepage image in the header" (Rule 8) <sup>c</sup> |
| "Tagline" | no | A text box, per language, under "A short description, motto or title to display beside the journal's logo. This will not be displayed if no logo is uploaded."; empty (Rule 7) <sup>c</sup> |
| "Site Width" | no | Two choices under "Choose how your site should appear when viewed on on very large screens. If you use the Homepage Image in your header, you may want to choose Fixed Width to prevent the image from becoming too large.": "Full Width - The header and footer will as wide as the full width of the screen." (chosen) and "Fixed Width - On very large screens, the header and footer will centered on the screen." (Rule 11) <sup>c</sup> |
| "Issue Table of Contents" | no | Three choices under "Select how to display articles in the issue table of contents.": "Show a link to download galleys.", "Show the article cover image." and "Don't show a link to download galleys or article cover images." (chosen) (Rule 27) <sup>c</sup> |
| "Issue Archives" | no | Three choices under "Select how to display the list of published issues in the archive.": "Show detailed issue summaries with the cover image, volume, number, title, and description. (Default)" (chosen), "Show a gallery of issue cover images." and "Show short issue summaries with the volume, number, and title. (Recommended for large back catalogs.)" (Rule 26) <sup>c</sup> |
| "Homepage Blocks" | no | A list of boxes under "Select which blocks to show on your homepage.", one per block, each row with up and down arrows to order it; which blocks, which are ticked and what the order does: Rules 13–14 <sup>d</sup> |
| "How to Submit - Title", "How to Submit - Text", "How to Submit - Button" | no | Text boxes, per language, under "Change the title for the How to Submit block on the homepage.", "Change the short prompt about making a submission to this journal." and "Change the text on the button to view the submissions page."; in the journal's primary language they hold "Submissions", "Read our author guidelines and learn how to submit to {$journalName}." and "How to Submit" (Rule 16) <sup>c</sup> |
| "Latest Publications - Title", "Latest Publications - Description" | no | Text boxes, per language, under "Change the title shown for the Latest Publications blocks." and "Change the short descripion shown for the Latest Publications blocks."; they hold "Latest Publications" and `Read our most recent articles or browse every article in our <a href='{$url}'>back issues</a>.`, the link's markup shown in the box as typed; on the home page "{$url}" becomes the archive's address and the sentence shows with "back issues" as a link (Rule 18) <sup>c</sup> |
| "Search Block - Title", "Search Block - Description" | no | Text boxes, per language, under "Change the title shown for the Search block." and "Change the short descripion shown for the Search block."; they hold "Find an Article" and "Search our archive of more than {$count} articles." (Rule 19) <sup>c</sup> |
| "Browse By Category - Title", "Browse By Category - Description" | no | Text boxes, per language, under "Change the title shown for the Browse By Category block." and "Change the short descripion shown for the Browse By Category block."; they hold "Browse by Category" and `Find articles across our main areas of coverage or browse every article in our <a href='{$url}'>back issues</a>.`, shown and used as "Latest Publications - Description" is (Rule 20) <sup>c</sup> |
| "Article Highlight Metadata" | no | A list of boxes with up and down arrows under "Select the article metadata that you want to show at the top of the article landing page."; "DOI" ticked; which boxes: Rule 31 <sup>d</sup> |
| "Article Sidebar Metadata" | no | The same list under "Select the article metadata that you want to show in the sidebar on the article landing page."; "Versions", "Published", "Date submitted" and "Peer Review" ticked (Rule 32) <sup>d</sup> |
| "Social Share Options" | no | Eight boxes with up and down arrows under "Choose which options readers should have to share an article from the article landing page. Select none of the options to hide the share button.": "Email", "LinkedIn", "WhatsApp", "Facebook", "Reddit", "X / Twitter", "Telegram", "Copy to clipboard", all ticked (Rule 30) <sup>c</sup> |
| "Base Font", "Headings and Titles Font", "Buttons, Menus and Forms Font" | no | Lists of fonts, shown only while the Google Fonts plugin, which a new install does not carry, is enabled with fonts added; otherwise the tab has no font fields (Rule 11) <sup>c</sup> |
| "Color Options Mode" | no | Two choices under "Most journals should use the simple mode. The advanced mode provides designers with more control, but misuse may cause some text on your site to be inaccessible.": "Simple Mode: Choose one or two colors for your site." (chosen) and "Advanced Mode: Set different colors for headers, footers, buttons, text, links and more." (Rule 10) <sup>c</sup> |
| "Primary Color", "Accent Color" | no | Shown in "Simple Mode" only. Colour pickers with a box for the colour's code, under "The dominant color of your website used for the header background." and "The color used for links and buttons. Choose a dark color that is easy to read against a white background."; "#F4F1EA" and "#2B2B2A" (Rule 10) <sup>c</sup> |
| "Page Background Color", "Page Text Color", "Page Link Color", "Header Background Color", "Header Text Color", "Button Background Color", "Button Text Color", "Block Background Color", "Block Text Color", "Footer Background Color", "Footer Text Color" | no | Shown in "Advanced Mode" only, in that order, colour pickers with no help text; "#FDFBF7", "#2B2B2A", "#2B2B2A", "#F4F1EA", "#FFFFFF", "#FDFBF7", "#F4F1EA", "#F4F1EA", "#FFFFFF", "#F4F1EA", "#FFFFFF" (Rule 10) <sup>c</sup> |

On the site's own "Theme" tab the list is shorter: Rule 57. <sup>u</sup>

**The registration form.** Eidos draws the registration page with the
fields the Default Theme's page has, as a panel (Rule 50): under
"Profile", "Given Name", "Family Name", "Affiliation" and "Country";
under "Login", "Email address", "Username", "Password" and "Repeat
password"; then the reviewing part of Rule 50, on a journal whose
reviewer role allows it, and "Privacy Options" with the consent box and
"Yes, I would like to be notified of new publications and
announcements." (the Default Theme's page puts "Privacy Options" before
the reviewing part). Every field under "Profile" and "Login" but "Family
Name" carries "* Required"; what each accepts and refuses is
[Registration & account validation](U02-registration-and-account-validation.md)'s.
<sup>s</sup>

## Rules & state

**Switching a journal to Eidos**

1. **Offering it.** On a new journal "Eidos" sits unticked under "Theme
   Plugins" on Settings › Website › "Plugins", and the "Theme" list offers
   "Default Theme" alone. Ticked there, "Eidos" joins the "Theme" list
   ([Appearance & theming](U10-appearance-and-theming.md), Rule 4).
   Ticking it changes nothing a visitor sees. <sup>a</sup>
2. **Choosing it.** Choosing "Eidos" under "Theme" shows its fields
   (Fields "Theme" with "Eidos" chosen) at once; "Save" shows "Saved",
   and from their next load every public page of the journal is drawn by
   Eidos (Rules 5–54). The editorial screens (the Dashboard, Settings, a
   workflow) do not change. <sup>c</sup>
   - 2a. **From the Settings Wizard.** The Site Administrator's Settings
     Wizard of a journal (Administration › Hosted Journals, the journal's
     "Settings wizard", "Appearance"; [Appearance & theming](U10-appearance-and-theming.md),
     Rule 34) follows the site's own Plugins list (Administration › "Site
     Settings" › "Plugins"), not the journal's. While "Eidos" is ticked
     there, the Wizard's "Theme" list offers "Eidos", with the shorter
     field list of the site's "Theme" tab (Rule 57). While it is not, the
     Wizard's "Theme" list of a journal on Eidos offers "Default Theme"
     alone with nothing chosen, and "Save" there leaves the journal on
     Eidos. <sup>b</sup>
3. **The lists before the first save.** While the journal still uses
   the Default Theme, "Homepage Blocks" lists only the eight blocks that
   do not come from Eidos itself, "Latest Announcement" alone ticked, so
   the three ticked on a new journal that Eidos brings ("How to Submit",
   "About the Journal with Homepage Menu", "Current Issue (Table of
   Contents)") have no box, and "Article Highlight Metadata" and
   "Article Sidebar Metadata" lack "Metrics". After "Save" the tab
   reopens with every block listed (Rule 13) ⚠ [A1](#a1). <sup>d</sup>
4. **Going back.** Choosing "Default Theme" again and saving brings back
   the Default Theme's pages and fields as they were. Eidos's saved
   options stay stored: choosing "Eidos" again shows them as last saved,
   except the lists of Rule 3. Until that choice is saved again,
   "Homepage Blocks" has no box for the blocks Eidos brings, ticked ones
   included, and the metadata lists have no "Metrics"; once it is saved,
   they come back as they were [A1](#a1). <sup>c</sup> <sup>d</sup>

**Every page**

5. **The page frame.** Every page Eidos draws, apart from the panels of
   Rule 47, has a header, the page's content and a footer. A row of skip
   links, shown when the keyboard reaches them, comes first: "Skip to main
   content", "Skip to main navigation menu", "Skip to login and user
   account menu" and "Skip to site footer". On an article's page the
   first press of Tab lands on an invisible stop with no name, and the
   skip links come with the second ⚠ [A54](#a54). The browser's tab
   reads the page's title, " | " and the journal's name. The home page's
   reads "{journal} | {journal}" when it is opened at the journal's own
   address, and the journal's name alone when it is reached through the
   header's logo or "Home" ⚠ [A53](#a53). A title holding "&" or "<"
   shows that character as its code in the tab (`&amp;`, `&lt;`), and an
   announcement's heading does too ⚠ [A13](#a13). <sup>w</sup>
6. **The header's layouts.** From 1200 px wide the header follows
   "Header" (in a narrower window, Rule 9): <sup>e</sup>
   - "Default": the logo, or the journal's name where no logo is set, at
     the left with the account row at the right (Rule 9); under them the
     primary menu with, at its right, the journal's "ISSN", "eISSN" and
     "DOIs" prefix, each where set.
   - "Boxed Layout": the identifiers and the account row on top, a thin
     line, then the logo or name with the primary menu beside it.
   - "One Line": the logo or name, the primary menu and the account row
     on one line, with no identifiers.

   A menu item with sub-items opens them in a drop-down. The header's
   logo ignores its "Alternate text" ⚠ [A11](#a11). <sup>e</sup>
7. **"Tagline".** With a logo set and "Header" on "Default" or "Boxed
   Layout", the tagline shows beside the logo. With no logo, or on "One
   Line", it does not show. <sup>e</sup>
8. **The homepage image in the header.** The "Homepage Image" of Settings
   › Website › "Appearance" › "Setup" shows in the header of every page,
   not only the home page, as "Homepage Image Position" says
   ⚠ [A2](#a2): <sup>e</sup>
   - "Above Header": above the header's rows; on "Boxed Layout" under
     the identifiers and the account row, in place of the thin line.
   - "Behind Header": behind the logo and the account row. On "Boxed
     Layout" that is the whole header; on "Default" the primary menu's
     row stands under the picture, on the page background.
   - "Below Header": under the header.
   - "Don't show the homepage image in the header": the header has no
     picture, and the picture moves into the home page's "About the
     Journal with Homepage Menu" block (Rule 15).

   On "One Line", "Above Header" shows no picture at all ⚠ [A3](#a3).
   With no homepage image set, the choice changes nothing. <sup>e</sup>
9. **The account row and the narrow window.** The header's right offers
   "Search" (the search page, Rule 39) and a person icon that opens a
   drop-down: signed out, "Login or Register" (the Login page); signed in,
   "Logged in as {username}" with "Logout", then the journal's user menu
   ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)).
   On a journal with two or more languages the drop-down starts with the
   languages by name, the current one marked; pressing one reloads the
   page in it. Under 1200 px the header shows the logo or name and a
   menu button; the button opens a panel with a search box ("Search"),
   the primary menu, the same account and language part, and a "Close"
   button for keyboard users. The menu button's hidden label reads as a
   raw text key ⚠ [A9](#a9). <sup>e</sup>
   - 9a. **Opening the drop-downs.** In a wide window the person icon's
     drop-down, and the sub-items of a primary-menu item such as
     "About", open a moment after the pointer comes to rest on them. A
     click within about a third of a second of the pointer's arrival
     leaves the drop-down open; a later click closes the drop-down the
     pointer has just opened, and only a second click opens it again
     ⚠ [A77](#a77). While a page is still loading, the person icon's
     drop-down ("Login or Register" for a visitor) and every sub-menu
     of the primary menu stand open over the top of the page; they
     close once the page has loaded, so on a slow connection a visitor
     sees them open first ⚠ [A78](#a78). <sup>e</sup>
10. **Colours.** In "Simple Mode", "Primary Color" colours the header's
    logo and account row (on "Default" the primary menu's row stays on
    the page background), the footer and the home page's blocks; the text
    on it turns white on a dark colour and near-black on a light one. A
    dark "Accent Color" colours the links and the buttons' text; a light
    one becomes the buttons' background, with the page's text colour on
    it, and the links take the page's text colour. A primary colour
    lighter than the default page background turns the page background
    white. In "Advanced Mode" each
    of the eleven colours colours its own part, unchecked against the
    others; on its defaults the header, block and footer text is white on
    the light "#F4F1EA" and the button text "#F4F1EA" on near-white
    ⚠ [A4](#a4). Every colour applies from the pages' next load.
    <sup>g</sup>
11. **Width and fonts.** "Fixed Width" keeps the header and footer at a
    fixed width in the middle of very large screens; "Full Width" lets
    them run the screen's width. Once the menu of a narrow window (Rule
    9) has been opened and closed, a journal on "Fixed Width" widened
    again shows its header and footer at the screen's full width until
    the page is loaded again ⚠ [A55](#a55). Without the Google Fonts
    plugin every page uses Eidos's own Noto Sans; with it, the three font
    lists set the text, the headings and the buttons, menus and forms.
    <sup>g</sup>
12. **The footer.** Every page's footer shows, in order: the journal's
    name; the "Page Footer" of Settings › Website › "Appearance" ›
    "Setup", or the "Journal Summary" where no page footer is set, in
    full, however long ⚠ [A56](#a56); the "ISSN" and "eISSN",
    each where set; the menu placed in the "policy" area, or "Privacy
    Policy" (the Privacy Statement page) and "Contact" (Rule 44) where no
    menu fills it; the primary menu; the user menu. Under them stand the
    blocks the manager placed in "Sidebar" on Settings › Website ›
    "Appearance" › "Setup", which the Default Theme shows beside the
    content ⚠ [A7](#a7). The last line reads "Hosted using Open Journal
    Systems by Public Knowledge Project.", the two names links to PKP's
    site, beside the OJS mark; no page links to "About this Publishing
    System" ⚠ [A8](#a8). <sup>f</sup>

**The home page**

13. **The blocks offered.** "Homepage Blocks" lists the ticked blocks
    first, in the order the home page shows them, then the unticked ones.
    On a new journal, top to bottom: <sup>d</sup>
    - ticked: "Latest Announcement", "About the Journal with Homepage
      Menu", "How to Submit" and "Current Issue (Table of Contents)";
    - unticked: "Highlights", "Current Issue (Summary)", "Latest
      Publications", "Latest Publications by Category", "Search",
      "Browse by Category" and "Recent Issues".

    A box unticked and saved drops below the ticked ones, so when it is
    ticked again later its block comes last on the home page. A journal
    whose home page showed Highlights under the Default Theme loses them
    until "Highlights" is ticked ⚠ [A14](#a14). <sup>d</sup>
14. **Order and emptiness.** The home page shows the ticked blocks, one
    under the other, in the list's order, and nothing else: no "Additional
    Content" or summary section of its own beyond the blocks (Rule 15). A
    ticked block with nothing to show (no announcement, no issue, no
    category) leaves no trace. With every box unticked, "Save" shows
    "Saved", but the tab reopens with the four default blocks ticked and
    the home page shows them ⚠ [A57](#a57). <sup>h</sup>
15. **"About the Journal with Homepage Menu".** Shows the journal's
    "Additional Content" (Settings › Website › "Appearance" › "Advanced"),
    or its "Journal Summary" where no additional content is set, then the
    menu placed in the "homepage" area, if any. With "Homepage Image
    Position" on "Don't show the homepage image in the header", the
    homepage image stands beside the text. <sup>i</sup>
16. **"How to Submit".** A box headed by "How to Submit - Title", with
    "How to Submit - Text" under it and a button labelled "How to Submit -
    Button" that opens the Submissions page (Rule 43). "{$journalName}" in
    the title or the text is replaced by the journal's name. <sup>i</sup>
17. **"Current Issue (Table of Contents)" and "Current Issue (Summary)".**
    The first shows the current issue's table of contents as the issue
    page does (Rule 22), each article also labelled with its section's
    name, with no "View All Issues" link under it ⚠ [A19](#a19); the
    "Issue Table of Contents" choice applies to it too.
    The second shows the issue's cover, or a drawn placeholder where it
    has none, its "Vol. {n} No. {n}", year and title, its description as
    plain text cut to a few lines with a fade at the bottom, and the
    buttons "View Latest Issue" and "View All Issues". A one-line
    description sits inside the fade and is hard to read ⚠ [A17](#a17).
    Both show nothing on a journal with no published issue.
    <sup>i</sup>
18. **"Latest Publications" and "Latest Publications by Category".** The
    first lists up to nine of the journal's articles published without an
    issue or into an issue not yet published, the most recently submitted
    first, each with its section's name, title, authors and download
    button, under "Latest Publications - Title" and "- Description" (its
    "back issues" link opens the archive). A journal whose articles are
    all in published issues gets no such block ⚠ [A58](#a58). The second
    shows a card per top-level category, each with its three latest
    articles (title and date published) or "Nothing has been published in
    this category yet.", and "View Category", under the same title and
    description. <sup>i</sup>
19. **"Search".** "Search Block - Title" over "Search Block -
    Description" and a search box, "Search by author, title or keyword",
    that opens the search page with the words typed. "{$count}" in the
    description becomes a round number below the journal's count of
    published articles: one less than the count under ten (so "more than
    -1 articles" with none published and "more than 0" with one), the
    count rounded down to its first digit from ten on ("more than 20" for
    25) ⚠ [A16](#a16). <sup>i</sup>
20. **"Browse by Category" and "Recent Issues".** The first lists the
    journal's top-level categories under "Browse By Category - Title" and
    "- Description": up to nine as cards with the category's description
    and "View Category", more than nine as a plain list of names. The
    second shows, under the heading "Recent Issues", the ten most
    recently published issues' covers side by side in a row, newest first
    (a drawn placeholder for an issue without one), each opening its
    issue. A window 1280 px wide shows a little over five of them. While
    more issues are listed than the row shows, "Next slide" stands at the
    row's right and moves the row on to the issues that did not fit;
    while the row shows them all, as it does two, no arrow shows. At
    1280 px the row has no dots under it, and no "Previous slide" shows
    before the row has moved. <sup>i</sup>
21. **"Latest Announcement" and "Highlights".** The first shows one
    announcement, the newest of those the home page lists under
    "Display on Homepage" ([Announcements](U12-announcements.md)), in a
    box with its title, its date and "Read More" (not its short
    description), whatever number that setting holds ⚠ [A15](#a15); with
    announcements off or "Display on Homepage" empty it shows nothing.
    The second shows the journal's highlights
    ([Highlights](U11-highlights.md)) as a slider, one at a time, each
    with its picture, title, description and button; the picture is cut
    to fill its frame, and in a wide window the "previous" arrow and the
    dots sit on it in the block's text colour ⚠ [A18](#a18). <sup>i</sup>

**Issues and the archive**

22. **Pages Eidos draws for an issue.** The issue page shows the issue's
    cover, "Vol. {n} No. {n}", year and title, its full-issue galleys as
    buttons under that heading, each reading its galley's label, such as
    "PDF", which a screen reader announces with the issue's name ("PDF of
    Vol. 1 No. 2 (2025)"), then "Published: {date}", its description cut
    after about ten lines with "Read More" (a shorter one shows whole,
    with no "Read More"), then the articles grouped
    under their sections' names, each article with its title and authors.
    The issue page shows no "DOI" line for an issue that has one
    ⚠ [A20](#a20). <sup>j</sup>
23. **The articles in a listing.** In an issue's table of contents, on the
    home page, a category's page and the search results, an article shows
    its title and its authors, always: no page numbers, and a section set
    to omit author names in tables of contents shows them anyway
    ⚠ [A21](#a21). In the search results every article also carries
    "Download" (Rule 27), whatever "Issue Table of Contents" says.
    <sup>j</sup>
24. **The current issue.** "Current" in the menu opens the current
    issue's page; on a journal with no published issue it reads "No
    Current Issue" with "This journal has not published any issues." in
    a box. A full-issue galley's link does not open the PDF viewer: it
    downloads the file ⚠ [A22](#a22). <sup>j</sup>
25. **The archive.** "Archives" in the menu opens "All Issues": "Showing {start}-{end}
    of {total} issues of {journal}." then one entry per published issue,
    each a link to the issue with "View Issue", and page links ("Back",
    the page numbers, "Next") once the issues fill more than one page
    (Settings › Website › "Setup" › "Lists"). With none published it reads
    "This journal has not published any issues." <sup>j</sup>
26. **"Issue Archives".** The default choice shows each issue with its
    cover (or a drawn placeholder), volume, number, year, title and
    description. "Show a gallery of issue cover images." shows the covers
    in a grid, each with its volume, number, year and title under it and
    no "View Issue". "Show short issue summaries…" shows a narrow list of
    year, volume, number and title with "View Issue". <sup>j</sup>
27. **"Issue Table of Contents".** In an issue's table of contents, on its
    page and in the home page's block, "Show a link to download galleys."
    adds a "Download" to each article: with one galley it opens that
    galley, with more it opens a list of the galleys by label. "Show the
    article cover image." adds the article's own cover beside it; the
    default adds neither. <sup>j</sup>

**The article page**

28. **The top of the page.** The article's title, its authors on one
    line (each verified ORCID iD as a solid icon and each other iD as a
    hollow one, linking to the iD's ORCID page), then "View author roles
    and details", which opens the "Article" tab at "Author Details"
    (Rule 34). The link shows even on an article that lists no author,
    where it leads nowhere ⚠ [A59](#a59). An unpublished version's page,
    opened by those who may preview it (Actors row 5), carries the box
    "This is a preview and has not been published. View submission"
    above, and under it a second box, "This is an outdated version
    published on {today's date}. Read the most recent version."
    ⚠ [A60](#a60). An earlier version's page carries "This is an
    outdated version published on {date}. Read the most recent
    version.", "most recent version" a link to the current one.
    <sup>k</sup>
    - 28a. **During a "Theme" save.** An article's page opened at the
      moment whoever opens the Settings pages of any journal on the
      install, this one or another, presses "Save" on Settings ›
      Website › "Appearance" › "Theme" fails with a server error: the
      browser shows an empty page. Loading it again shows the article
      ⚠ [A76](#a76). <sup>k</sup>
29. **"Download" and "Cite".** With a single galley and nothing else to
    download, "Download" opens that galley; with more (several galleys,
    a "JATS XML" file, supplementary galleys) it opens a list of them by
    label. A galley the reader may not open shows a padlock beside
    "Download" and nothing else, where the Default Theme shows "Requires
    Subscription or Fee" with the galley's label and price ⚠ [A24](#a24).
    "Cite"
    opens a "How to Cite" window with the citation in the journal's
    chosen style, a "Selected format" list of the other styles (ABNT to
    Vancouver) that rewrites the citation in place, and "Copy to
    clipboard", which copies the citation and reads "Copied". "Cite"
    shows only while the citation plugin offers a citation. <sup>k</sup>
30. **"Share".** "Share" opens a list of the boxes ticked under "Social
    Share Options", in their order: each service opens its own sharing
    page in a new tab with the article's title and address, "Email" opens
    a new email, and "Copy to clipboard" copies the address and reads
    "Copied". With every box unticked and saved, the tab reopens with all
    eight ticked and "Share" stays, though the field's help says "Select
    none of the options to hide the share button." [A57](#a57).
    <sup>k</sup>
31. **The metadata blocks offered.** "Article Highlight Metadata" and
    "Article Sidebar Metadata" offer the same boxes. The ticked ones come
    first, in their saved order, as in "Homepage Blocks" (Rule 13); the
    rest follow in this order: "Published", "Versions", "Date
    submitted", "Cover Image", "DOI", "Keywords", "Categories", "Data
    Availability Statement", "Funding Statement", "License", "Peer
    Review", "Pages", "Issue", "Section", "Article Number", one box per
    enabled identifier plugin ("URN") and "Metrics". The Crossref
    plugin's "Crossmark", when on, adds no box to either list and no
    block to the page ⚠ [A62](#a62). A ticked block shows only for an
    article that has its value. Some blocks head their value with
    another word than their box: "Versions" shows as "Version", with a
    "Version history" list of the published versions, which a screen
    reader announces as "Share" ⚠ [A75](#a75); "Peer Review" as
    "Reviewer Recommendations" (Rule 36); "Published" as "Posted", on
    every article, a version of record included ⚠ [A61](#a61).
    <sup>l</sup>
32. **Where they show.** The ticked "Article Highlight Metadata" blocks
    stand under the authors, one per line with the label beside the
    value, in the list's order (in a narrow window, after the sidebar's
    blocks); the ticked "Article Sidebar Metadata" blocks stand in the
    column beside the tabs, under "Download", "Cite" and "Share". The
    "Metrics" block, "{views} views and {downloads} downloads since
    {date}.", shows only for an article whose views or downloads are
    zero, and not for one that has both ⚠ [A26](#a26). <sup>l</sup>
33. **The tabs.** Under the title stand the tabs "Article", "Peer Review",
    "Comments", "Metrics" and "Metadata"; the page opens on "Article".
    "Peer Review" is there while the journal's "Publicly Show Reviewer
    Comments" is on (Settings › Workflow › "Review" › "Setup"), for every
    article, reviewed or not ⚠ [A25](#a25); "Comments" while public
    comments are on, with the number of comments beside it when there are
    any; "Metrics" always, with no setting to remove it ⚠ [A27](#a27).
    Pressing a tab shows it in place and adds its name to the page's
    address ("?section=peer-review"), so the address opens on that tab.
    In a narrow window the tabs shrink to a bar of icons, and "Expand"
    lists every tab by name. <sup>m</sup>
34. **"Article".** In order, each part only where the article has it:
    "Amendment Notice", "Abstract", "Plain Language Summary",
    "References" (cut to a fixed height, with "View all references" to
    open it, when the list is taller) and "Author Details", one entry per
    author with name and ORCID icon, affiliations (linked to ROR where
    known), CRediT roles and biography. "Author Details" shows on every
    article with authors, since each author holds a contributor role
    ("Author" at least); an author with nothing else is listed by name
    alone, and no contributor role is listed ⚠ [A29](#a29). The
    article's funders, which the Default Theme lists, show nowhere on the
    page ⚠ [A28](#a28). <sup>m</sup>
35. **"Metadata" and "Metrics".** "Metadata" shows every metadata block of
    Rule 31 that the article has a value for, whatever is ticked. "Metrics"
    shows a line chart of the article's downloads by month over the last
    twelve months, its line squeezed into the chart's top left corner
    ⚠ [A63](#a63). <sup>m</sup>
36. **"Peer Review".** Lists the reviews the journal made public
    (requests sent with "Publicly Show Reviewer Comments" ticked,
    confirmed with "Mark as Complete"), open or anonymous, round by
    round, newest round first, with "Sort by:" "Review Round" and
    "Reviewer". Each round reads "Round {n}" with the version it
    reviewed; each review a row headed by the reviewer's recommendation
    in the journal's own words ("Accept Submission"), while the sidebar's "Reviewer Recommendations" uses the general
    labels ("Approved") ⚠ [A30](#a30), with "{reviewer} on {date}" under
    it and "View Review" / "Hide Review" to open it. An open review shows
    the date, the reviewer's name, ORCID iD and affiliation, "Cite this
    peer review: {DOI}" where the review has a DOI, the comments or the
    review form's answers (else "No review comments available.") and
    "Competing Interests". The "Cite this peer review" link opens "404
    Not Found" ⚠ [A64](#a64). An anonymous review reads "Anonymous on
    {date}" and shows no name, affiliation or "Competing Interests". A
    round with an author's response ends with an "Author Response" row
    ("View Response"), dated with the round's last review rather than
    the response ⚠ [A33](#a33). Sorted by "Reviewer", anonymous reviews
    share one group with an empty heading ⚠ [A32](#a32). A review's own
    DOI address opens the article on "Article", not at the review
    ⚠ [A31](#a31). An article with no public review reads "Peer review
    data is not yet available." <sup>m</sup>
37. **"Comments".** Holds the article's public comments and the form to
    add one, as [Reader comments & moderation](U14-reader-comments-and-moderation.md)
    describes; signing in from it returns to the "Comments" tab. Every
    comment's date reads as time passed ("11 months ago"), never as a
    date, however old ⚠ [A34](#a34). On an article whose version is an
    "Author's Original" (its version reads "Author's Original 1.0"), the
    page's script fails as the page loads: the "Comments" tab, the
    comments and their form do not show ⚠ [A65](#a65). <sup>m</sup>
    - 37a. **While the comments load.** The comments arrive a moment
      after the page has opened. Until then the panel of a tab reading
      "Comments 2" says "There are no comments on this publication
      yet." and, for a visitor who is not signed in, offers "Sign in to
      leave a comment" twice; then the two comments replace the message
      and the link shows once ⚠ [A79](#a79). <sup>m</sup>
38. **The galley viewers.** A PDF or HTML galley opens on its own page: a
    bar with a back arrow to the article, the article's title and, for a
    PDF, "Download", then the file. The galleys of the current version
    carry "This is an outdated version published on {date}. Read the most
    recent version." and those of an earlier version carry nothing: the
    other way round ⚠ [A23](#a23). An earlier version's page lists its
    galleys under "Download", but "PDF" or "HTML" there opens the
    current version's article page; the earlier version's galleys open
    only when their own address is typed in ⚠ [A66](#a66). <sup>n</sup>

**Search, categories and announcements**

39. **The search page.** "Search" heads the page. With no words it reads
    "Search all articles or browse every article in our back issues.";
    with results, "{n} Results" and "Showing {start}-{end} articles
    matching the phrase {words}." over the list (title and authors), with
    page links when there are more; with none, a box "No matches were
    found for the phrase {words}.". Under them, "Change Your Search" (once
    a search was made) and the form: the box "Search by author, title or
    keyword", "Advanced filters" with "Published After" and "Published
    Before" (each a "Year", "Month" and "Day" list) and "Search" ("Search
    again" after a search). The browser's tab reads "Search Results:
    {words}". Screen readers announce the search box as "{$label}"
    ⚠ [A10](#a10). Which articles are found is
    [Search](U15-search.md)'s. <sup>o</sup>
40. **A category's page.** The category's name, its description and its
    picture (a link to the full-size picture); for a sub-category, a link
    to its parent above the name; "Subcategories" with links where it has
    any; "Showing {start}-{end} of {total} articles in this category." over
    the list, with page links when there are more. A category with
    nothing published reads "Nothing has been published in this category
    yet." with "Browse the full archive". The page's description for
    search engines and link previews carries the category description's
    formatting tags as text (`<p>…</p>`) ⚠ [A67](#a67). Which
    articles a category lists is [Categories](U16-categories.md)'s.
    <sup>o</sup>
41. **Announcements.** "Announcements" heads the list, with the
    journal's introduction under it, then each announcement's title,
    date, short description and "Read More". With none the box shows a raw
    text key [A9](#a9). An announcement's own page shows its title and
    full text (the short description where it has no full text), with no
    date ⚠ [A35](#a35). <sup>p</sup>

**The About pages**

42. **"About the Journal" and "Privacy Statement".** Each shows its
    heading and the text of its setting
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md)).
    A page of the navigation menus' own ("Custom Page") shows its title
    and content the same way. <sup>q</sup>
43. **"Submissions".** With "Disable Submissions" on, everyone, the
    Journal Manager included, reads "This journal is not accepting
    submissions at this time." alone. With every section limited to
    editors, a visitor, a Reader or an Author reads the same, while a
    signed-in Section Editor or Journal Manager gets the whole page, with
    "Make a new submission to the {section} section."
    ([Sections](U17-sections.md#not-accepting) says which sections are
    open to whom). Otherwise the page opens with a box: <sup>q</sup>
    - signed out, "Login or Register to make a submission.", each word a
      link; "Register" opens "404 Not Found", where the Default Theme's
      opens registration ⚠ [A69](#a69);
    - signed in (Reader, Author or Journal Manager alike), "Login or view
      your pending submissions.", "Login" opening "Make a Submission"
      and "view your pending submissions" the submissions list,
      where the Default Theme reads "Make a new submission or view your
      pending submissions." ⚠ [A68](#a68).

    Then come "Author Guidelines", "Submission Preparation Checklist",
    each section's policy under the section's name (signed in, with "Make
    a new submission to the {section} section."), "Copyright Notice" and
    "Privacy Statement", each where set. <sup>q</sup>
44. **"Contact".** "Mailing Address", "Principal Contact" (name,
    affiliation, phone and email, each where set) and "Support Contact"
    (name, phone, email). Each phone shows as a bare number, where the
    Default Theme writes "Phone" before it ⚠ [A70](#a70). With an
    affiliation set, its line shows a piece of the page's own template
    code instead of the affiliation ⚠ [A40](#a40). <sup>q</sup>
45. **"Editorial Masthead".** Each role in the masthead's order, with its
    people: name, the year they started ("(2024 – current)") and
    affiliation; then "View the full editorial history.". With "Enable
    listing of reviewers on the masthead" on, "Peer Reviewers in Previous
    Year" follows, with "The editors express their appreciation of the
    reviewers for {year} listed below." and the reviewers. Every role
    holder carries the solid (verified) ORCID icon, linking to the same
    made-up iD, "https://orcid.org/123454646", whether or not they have
    an iD; each reviewer shows no icon but an empty link to the same
    address, which a screen reader announces as "View {name} ORCID
    profile" ⚠ [A38](#a38). A reviewer in that list who has a verified
    ORCID iD makes the whole page fail with a server error
    ⚠ [A37](#a37). What the masthead lists is
    [Journal identity & about pages](U07-journal-identity-and-about-pages.md)'s.
    <sup>r</sup>
46. **"Editorial History".** "This section lists past contributors." then
    each role with its former members (name, the solid ORCID icon to the
    made-up iD as Rule 45 [A38](#a38), affiliation), with no years
    ⚠ [A39](#a39), then "Details" and the journal's editorial history
    text, where set. <sup>r</sup>

**Login, registration and messages**

47. **The panels.** Login, "Reset Password", registration, its
    completion, account activation and the app's messages are drawn as a
    panel on a plain background, with no header, menus or footer. Under
    the panel's title, Login and registration name the journal as a link
    to its home page ("Sign in to your account at {journal}.", "Sign up
    for a new account at {journal}."); the completion panel ends with
    "⟵ Back to {journal}"; "Reset Password", the activation page and the
    messages name no journal. Two related pages are not panels: the
    form the password-reset email opens ("Reset Password", "New
    password", "Repeat new password", "Save") and an activation link
    opened a second time ("Invitation Unavailable", with "Login" and
    "Register") are drawn as the editorial screens are, the editorial
    header (the dark bar with the journal's name) over the form.
    <sup>s</sup>
48. **Login.** "Login", "Sign in to your account at {journal}.", then
    "Username or Email", "Password" with "Forgot your password?", "Keep me
    logged in" (unticked; the Default Theme's Login page arrives with it
    ticked, a defect [Login & sessions](U01-login-and-sessions.md#a2)
    records), the "Login" button and "Create Account" (absent while
    the journal does not let visitors register). A refused sign-in shows
    its message in red above the fields. The "Password" box tells
    browsers and password managers nothing they recognise, so they may
    not offer the saved password ⚠ [A52](#a52). "Create Account" opens
    registration without the page the visitor came from, so after
    registering they are not taken back to it ⚠ [A45](#a45). With the
    spam check on, no sign-in succeeds (Rule 51). Signing in itself is
    [Login & sessions](U01-login-and-sessions.md)'s. <sup>s</sup>
49. **"Reset Password".** "Enter your account email address below and an
    email will be sent with instructions on how to reset your password.",
    "Registered user's email", the "Reset Password" button and "Create
    Account". The page offers no link back to Login or to the journal; on
    a journal closed to registration it has no "Create Account" either,
    so the page has no link at all ⚠ [A72](#a72). With the spam check
    on, no request goes through (Rule 51). <sup>s</sup>
50. **Registration.** "Create Account", "Sign up for a new account at
    {journal}.", the fields of Fields "The registration form"; on a
    journal whose Reviewer role allows it, "Would you be willing to review
    submissions to this journal?" with the box "Yes, I would like to be
    contacted with requests to review submissions to this journal.";
    ticking it shows "Reviewing interests" under it. Where several
    reviewer roles allow it, each has its own box, "Yes, request the
    {role} role.", which gives that role. Then come the boxes "Yes, I agree to have my data collected and
    stored according to the privacy statement." and "Yes, I would like to
    be notified of new publications and announcements.", and the buttons
    "Create Account" and "Login". A refused field shows its message under
    the field. There is no ORCID button ⚠ [A44](#a44). <sup>s</sup>
51. **The spam check.** No panel shows the spam check (Settings bullet
    23), so with it on nothing it guards goes through: <sup>s</sup>
    - registration (ALTCHA or reCAPTCHA): every "Create Account" is
      refused, and the page comes back with the passwords emptied and no
      message ⚠ [A42](#a42);
    - Login (ALTCHA): the page shows an empty gap where the check
      belongs, and every "Login", the right password included, is
      refused with "You must complete the validation check used to
      prevent spam submissions.", the username kept and the password
      emptied ⚠ [A71](#a71);
    - "Reset Password" (ALTCHA): every request is refused with "Unable
      to complete password reset request because You must complete the
      validation check used to prevent spam submissions.." and no email
      is sent [A71](#a71).
52. **After registering.** The completion panel, "Registration
    complete", reads "Thanks for registering! What would you like to do
    next?" with "View Submissions", "Make a New Submission", "Edit My
    Profile" and "Manage Notifications" (both opening the profile) and
    "⟵ Back to {journal}". "View Submissions" shows for an account that
    holds an editorial or reviewer role in the journal: a registrant who
    ticked the reviewer box sees it, and it opens their review
    assignments; an author or reader does not. Anyone already signed in
    who opens the registration page gets the same panel. <sup>s</sup>
    - 52a. **Activating the account.** With account validation on, the
      activation link opens a panel with an empty title (the browser's
      tab reads "\| {journal}") holding "Confirm and activate your
      account" and "Activate Account". Pressed, it shows "Completed" and
      "Thank you for activating your account. You may now log in using
      the credentials you supplied when you created your account.", with
      no button or link ⚠ [A73](#a73). <sup>s</sup>
53. **Messages.** A message the app shows on its own page (a password
    reset sent, an expired link, registration closed, a refused "Login
    As") is a panel with its title, its text and, where it has one, a
    button back. A message whose text carries formatting shows the
    formatting's tags as text ⚠ [A46](#a46). <sup>s</sup>

**What Eidos does not draw**

54. **Pages with no Eidos design.** The pages Eidos has no design for
    keep the Default Theme's page layout without its look: a static page
    of the Static Pages plugin, "Information" for readers, authors and
    librarians, "About this Publishing System", the subscription pages
    ("Subscriptions", "My Subscriptions" and the purchase pages), the
    manual payment page ("Manual Fee Payment"), the ORCID pages, the
    LOCKSS and CLOCKSS pages, and the masthead's page when "Present a
    masthead based on user enrollments" is off. They open as a bare
    page: an "Open Menu" button that does nothing when pressed, the
    journal's logo at its full size where it has one, the menu as a
    column of links, the content and a large "Platform & workflow by OJS
    / PKP" image, with no header style or layout ⚠ [A5](#a5). Crossref's
    "Cited by", which the Default Theme's article page shows, does not
    show under Eidos, and neither would anything else a plugin adds to
    the Default Theme's article, login, registration, home and issue
    pages ⚠ [A6](#a6). <sup>t</sup>

**The site's own pages**

55. **Eidos for the site.** With "Eidos" ticked on the site's Plugins
    list (Administration › "Site Settings" › "Plugins") and chosen under
    the site's "Theme", the site's home page and its login and
    registration pages are drawn by Eidos ([Site settings](U60-site-settings.md)
    owns the tab). While the site has no name (a new install's state),
    the site's home page and its search page fail with a server error;
    Login and Register still open, Login reading "Sign in to your
    account at ." ⚠ [A47](#a47). <sup>u</sup>
56. **The site's home page.** It offers "Latest Announcement",
    "Highlights", "Latest Publications", "Search", "Recent Issues",
    "About the Site with Homepage Menu" and "List of Journals", the last
    showing "All Journals", "View the latest research from our academic
    journals or search all journals." and each enabled journal's name,
    description and "View". On its default ticks it shows no journal at
    all ⚠ [A48](#a48); with "List of Journals" ticked, "search all
    journals" leads to a page that does not exist ⚠ [A49](#a49), and the
    journals show no thumbnail or "Current Issue" link ⚠ [A50](#a50).
    Ticked, "Latest Publications", "Search" and "Recent Issues" show
    content from every journal ("Find an Article", "Search our archive
    of more than {count} articles."); "Recent Issues" lists each issue
    by "Vol. {n} No. {n} ({year})" alone, naming no journal
    ⚠ [A74](#a74). "Highlights" and "Latest Announcement" show nothing
    while the site has none. <sup>u</sup>
    - 56a. **Search and registration at the site level.** Searching
      from the site offers no journal filter, and its results name no
      journal and no date ⚠ [A36](#a36). With a site "Privacy Statement"
      written (Settings bullet 25), the site-level Register page shows
      no consent box for it, and "Create Account" returns the same page
      with nothing said and no account made ⚠ [A43](#a43). <sup>u</sup>
57. **The site's "Theme" tab.** It lacks "Homepage Image Position",
    "Issue Table of Contents", "Issue Archives", three "How to Submit"
    boxes, both metadata lists and, until first saved, "About the Site
    with Homepage Menu" and "List of Journals" (Rule 3). Its "Browse By
    Category - Title", "- Description" and "Social Share Options" change
    nothing on the site ⚠ [A51](#a51). Unticking every "Social Share
    Options" box and saving shows "Saved" while its script fails
    [A57](#a57). <sup>u</sup>

**For screen readers**

58. **Page structure.** The home page (the journal's and the site's),
    article pages, Login, "Create Account" and "Reset Password" have no
    main region a screen reader can jump to. In a narrow window, every
    page with the header, on a journal with a logo, has two top headings
    (the journal's name, hidden, then the page's own); in a wide window
    the hidden one is not announced ⚠ [A12](#a12). The other two texts
    that show a raw key are a sub-category's link to its parent, for a
    screen reader, and Rule 41's empty announcements box [A9](#a9).
    <sup>x</sup>

## Side effects

None. Choosing Eidos, saving its options and reading its pages send no
email and write no notification; what changes for anyone using the
journal is what the public pages show (Rule 2). <sup>c</sup>

## Settings that modify behavior

Eidos's own fields (Fields "Theme" with "Eidos" chosen), then the settings
of other screens that change its pages.

1. **"Theme"** (Settings › Website › "Appearance" › "Theme"; "Default
   Theme"). "Eidos", once ticked under "Theme Plugins": Rules 1–4.
   <sup>a</sup>
2. **"Header"** (the same tab, with "Eidos" chosen; "Default"). "Boxed
   Layout" or "One Line": Rules 6–8. <sup>c</sup>
3. **"Homepage Image Position"** (the same tab; "Above Header"). Another
   choice: Rule 8; "Don't show…": Rule 15. <sup>c</sup>
4. **"Tagline"** (the same tab; empty). Set, with a logo: Rule 7.
   <sup>c</sup>
5. **"Site Width"** (the same tab; "Full Width…"). "Fixed Width…":
   Rule 11. <sup>c</sup>
6. **"Issue Table of Contents"** (the same tab; "Don't show…"). Galleys or
   covers: Rule 27. <sup>c</sup>
7. **"Issue Archives"** (the same tab; detailed summaries). Gallery or
   short list: Rule 26. <sup>c</sup>
8. **"Homepage Blocks"** (the same tab; four ticked, Rule 13). Other
   boxes, another order: Rules 13–21. Every box unticked is not kept:
   Rule 14 [A57](#a57). <sup>d</sup>
9. **The block texts** ("How to Submit - …", "Latest Publications - …",
   "Search Block - …", "Browse By Category - …"; the same tab; Fields).
   Another text: Rules 16, 18–20. <sup>c</sup>
10. **"Article Highlight Metadata"** and **"Article Sidebar Metadata"**
    (the same tab; "DOI"; "Versions", "Published", "Date submitted", "Peer
    Review"). Other boxes, another order: Rules 31–32. <sup>d</sup>
11. **"Social Share Options"** (the same tab; all eight). Fewer or
    another order: Rule 30. Every box unticked is not kept: Rule 30
    [A57](#a57). <sup>c</sup>
12. **"Color Options Mode"**, **"Primary Color"**, **"Accent Color"** and
    the advanced colours (the same tab; "Simple Mode", "#F4F1EA",
    "#2B2B2A"). Another colour or "Advanced Mode": Rule 10. <sup>g</sup>
13. **The font lists** (the same tab; absent). Present with the Google
    Fonts plugin enabled and fonts added there: Rule 11. <sup>c</sup>
14. **"Logo"** and **"Homepage Image"** (Settings › Website ›
    "Appearance" › "Setup"; empty). A logo replaces the journal's name in
    the header (Rule 6) and lets the tagline show (Rule 7); a homepage
    image shows as Rule 8 says. *Appearance & theming* owns the fields.
    <sup>v</sup>
15. **"Page Footer"**, **"Sidebar"** and **"Additional Content"** (the
    same tabs; empty, no block, empty). Rules 12 and 15. *Appearance &
    theming* owns them. <sup>v</sup>
16. **"Journal Summary"** (Settings › Journal › "Masthead"; empty on a
    new journal). Shown in the footer and the About block where no page
    footer or additional content is set: Rules 12, 15. <sup>v</sup>
17. **"Print ISSN"**, **"Online ISSN"** and the DOI prefix (Settings ›
    Journal › "Masthead"; Settings › Distribution › "DOIs"; empty). Each
    ISSN adds its line to the header and the footer, the DOI prefix to
    the header only: Rules 6, 12. <sup>v</sup>
18. **The menu areas** (Settings › Website › "Setup" › "Navigation"; the
    "primary" and "user" areas filled). Eidos adds "homepage" and
    "policy": Rules 12, 15. *Navigation menus & site chrome* owns the
    menus. <sup>v</sup>
19. **"Publicly Show Reviewer Comments"** (Settings › Workflow › "Review"
    › "Setup"; off). On: the "Peer Review" tab and block, Rules 33, 36.
    *Review setup & review forms* owns it. <sup>v</sup>
20. **"Enable Public Comments"** (Settings › Website › "Content" ›
    "Comments"; off). On: the "Comments" tab, Rules 33, 37.
    *Reader comments & moderation* owns it. <sup>v</sup>
21. **Announcements and "Display on Homepage"** (Settings › Website ›
    "Setup" › "Announcements"; off, empty). On with a number: Rule 21.
    *Announcements* owns them. <sup>v</sup>
22. **"Publishing Mode"** (Settings › Distribution › "Access"; open
    access). Subscriptions: a locked galley shows a padlock beside
    "Download", Rule 29.
    *Subscriptions & open access control* owns it. <sup>v</sup>
23. **The spam check** (the installation's configuration file; off on a
    stock install). On, it guards registration, Login and "Reset
    Password": Rules 48, 49 and 51. <sup>v</sup>
24. **"Crossmark"** (the Crossref plugin's settings under Settings ›
    Distribution › "DOIs"; off). On: no "Crossmark" box or block appears,
    Rule 31 [A62](#a62). *DOIs* owns it. <sup>v</sup>
25. **The site's "Privacy Statement"** (Administration › "Site Settings"
    › "Site Setup" › "Information"; empty). Written: site-level
    registration on Eidos, Rule 56a. *Site settings* owns it.
    <sup>v</sup>

## Cross-feature interactions

- [Appearance & theming](U10-appearance-and-theming.md) owns the "Theme"
  list, the logo, homepage image, page footer, sidebar, additional
  content and the Default Theme's fields; this spec owns Eidos's fields
  and what the pages look like under Eidos.
- [Plugins management](U62-plugins-management.md) owns the Plugins list
  where "Eidos" is ticked, on a journal and on the site.
- [Site settings](U60-site-settings.md) owns the site's "Theme" tab;
  Rules 55–57 say what Eidos draws there.
- The reader features keep their content and rules and describe their
  pages under the Default Theme:
  [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
  (the About pages, the masthead),
  [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
  (the menus and their areas), [Highlights](U11-highlights.md),
  [Announcements](U12-announcements.md),
  [Article landing page & reading](U13-article-landing-page-and-reading.md)
  (whose open peer review the Default Theme never shows; under Eidos the
  "Peer Review" tab shows it, Rule 36),
  [Reader comments & moderation](U14-reader-comments-and-moderation.md),
  [Search](U15-search.md), [Categories](U16-categories.md),
  [Sections](U17-sections.md), [Issues](U50-issues.md),
  [Login & sessions](U01-login-and-sessions.md) and
  [Registration & account validation](U02-registration-and-account-validation.md).
- [Galleys](U46-galleys.md) owns the galleys and their viewers' files;
  [Funding](U43-funding.md) the funders Eidos does not show;
  [DOIs](U45-dois.md) the DOIs and Crossmark;
  [Subscriptions & open access control](U51-subscriptions.md) who may open
  a galley; [Usage statistics](U64-usage-statistics.md) the counts behind
  "Metrics"; [Review setup & review forms](U29-review-setup-and-review-forms.md)
  "Publicly Show Reviewer Comments".

## Canonical scenarios

Scenarios 1 to 10 run on scratch journals with throwaway accounts;
scenario 11 changes the site's own theme as the Site Administrator, and
scenario 12 reads the seeded press and preprint server with a ready
account. The footnote holds the accounts, passwords and tooling recipe.
<sup>s1</sup>

1. **Switching a journal to Eidos and back**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal "Coastal Studies" on the Default Theme, with the
   "Journal Summary" "A journal of coastal studies." and no published
   issue.

   - **"Plugins"**: the Journal Manager opens Settings › Website ›
     "Plugins": "Eidos" sits unticked under "Theme Plugins", and the
     "Theme" list of Settings › Website › "Appearance" › "Theme" offers
     "Default Theme" alone (Rule 1). Tick "Eidos" on "Plugins": the
     visitor's home page, reloaded, still shows no "How to Submit" box
     (Rules 1, 3).
   - **"Theme", before "Save"**: back on "Appearance" › "Theme", the
     "Theme" list now offers "Eidos". Choose it: at once, before any
     save, the tab shows Eidos's fields, "Header" first with "Default"
     chosen, then "Homepage Image Position" with "Above Header" chosen
     (Rule 2; Fields). The block lists are not read before the first
     save [A1](#a1).
   - **"Save"**: press "Save": "Saved" shows (Rule 2). Reload the tab:
     "Homepage Blocks" lists, top to bottom, "Latest Announcement",
     "About the Journal with Homepage Menu", "How to Submit" and "Current
     Issue (Table of Contents)" ticked, then "Highlights", "Current Issue
     (Summary)", "Latest Publications", "Latest Publications by
     Category", "Search", "Browse by Category" and "Recent Issues"
     unticked (Rule 13).
   - **The visitor's home page**: the visitor reloads the journal's home
     page. The header shows "Coastal Studies" at the left and, at the
     right, "Search" and the person icon, with the primary menu under
     them (Rules 6, 9). The first press of Tab shows the first of the
     skip links, which read "Skip to main content", "Skip to main
     navigation menu", "Skip to login and user account menu" and "Skip
     to site footer" (Rule 5). Between the header and the footer
     the page shows "A journal of coastal studies." (the "About the
     Journal with Homepage Menu" block), then the "How to Submit" box,
     headed "Submissions", with "Read our author guidelines and learn how
     to submit to Coastal Studies." and the button "How to Submit", and
     nothing else: the journal has no announcement and no issue (Rules
     13–17, 21).
   - **The footer on its defaults**: the footer reads "Coastal Studies",
     "A journal of coastal studies.", then "Privacy Policy" and
     "Contact", the primary menu and the user menu, and last "Hosted
     using Open Journal Systems by Public Knowledge Project." beside the
     OJS mark, "Open Journal Systems" and "Public Knowledge Project" each
     a link to PKP's site (Rule 12).
   - **"How to Submit"**: the visitor presses the button "How to
     Submit": the "Submissions" page opens with the box "Login or
     Register to make a submission." (Rules 16, 43).
   - **No published issue**: "Current" in the header's menu opens "No
     Current Issue", with "This journal has not published any issues."
     in a box (Rule 24); "Archives" opens "All Issues", reading "This
     journal has not published any issues." (Rule 25).
   - **Nothing sent**: the mail catcher holds no message to the Journal
     Manager's address (Side effects).
   - **Back to "Default Theme"**: the Journal Manager chooses "Boxed
     Layout" under "Header" and presses "Save"; the visitor's reloaded
     home page shows the account row on top, a thin line, then "Coastal
     Studies" with the primary menu beside it (Rule 6). The Journal
     Manager chooses "Default Theme" in the "Theme" list and presses
     "Save": the visitor's reloaded home page has no "How to Submit" box
     (Rules 3, 4).
   - **Eidos again**: the Journal Manager chooses "Eidos" again:
     "Header" shows "Boxed Layout", as last saved (Rule 4); the block
     lists are not read before the save [A1](#a1). Press "Save" and
     reload the tab: "Homepage Blocks" holds "Latest Announcement",
     "About the Journal with Homepage Menu", "How to Submit" and "Current
     Issue (Table of Contents)" ticked again (Rule 4). The visitor's
     reloaded home page shows the "How to Submit" box under the boxed
     header (Rules 4, 6).
   - **Control**: the seeded journal, whose Plugins list leaves "Eidos"
     unticked, still shows its home page with no "How to Submit" box
     (Rule 1). <sup>s1</sup>

2. **Choosing and ordering the home page's blocks**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal on Eidos on its default blocks, with eight
   published issues, none with a cover: "Vol. 1 No. 1 (2025)" and
   "Vol. 1 No. 2 (2025)", the second the current one, with a description
   of several sentences and the article "Storm Surges", and six older
   issues, "Vol. 2 No. 1 (2024)" to "Vol. 2 No. 6 (2024)", published one
   after the other in 2024; the articles "Tidal Patterns" (submitted
   2025-03-01, in the category "Coasts") and "Coastal Dunes" (submitted
   2025-05-01), both published without an issue; a "PDF" galley on each
   article; the top-level categories "Coasts" ("Shores, bays and
   tides.") and "Deserts" ("Dry lands.", with nothing in it); and two
   highlights, "Annual Report" ("Our year in numbers.", button "Read the
   Report") and "Call for Papers" ("Send us your work.", button "Submit
   Now").

   - **Ticking the blocks**: on Settings › Website › "Appearance" ›
     "Theme" the Journal Manager ticks "Highlights", "Current Issue
     (Summary)", "Latest Publications", "Latest Publications by
     Category", "Search", "Browse by Category" and "Recent Issues" under
     "Homepage Blocks", presses the up arrow of "How to Submit" twice,
     types "Send Us Your Work" in "How to Submit - Title" and presses
     "Save": "Saved" (Rule 2; Fields). Reloaded, the list reads "How to
     Submit", "Latest Announcement", "About the Journal with Homepage
     Menu", "Current Issue (Table of Contents)", then the seven blocks
     just ticked in the order above (Rule 13).
   - **The new order, with a block text changed**: the visitor's
     reloaded home page shows the ticked blocks one under the other in
     that order (Rule 14). It opens with the box headed "Send Us Your
     Work" and its "How to Submit" button (Rule 16); "Latest
     Announcement" leaves no trace, the journal having no announcement
     (Rules 14, 21); "Current Issue (Table of Contents)" lists "Storm
     Surges", labelled "Articles" (Rule 17).
   - **"Highlights"**: the highlights show one at a time: "Annual Report"
     with "Our year in numbers." and the button "Read the Report", and
     "Call for Papers" with "Send us your work." and "Submit Now" (Rule
     21). How the arrows and dots read on a picture is not judged
     [A18](#a18).
   - **"Current Issue (Summary)"**: a drawn placeholder for the cover,
     "Vol. 1 No. 2" and 2025, the description as plain text cut to a few
     lines with a fade at the bottom, and the buttons "View Latest Issue"
     and "View All Issues" (Rule 17).
   - **Articles published without an issue**: "Latest Publications"
     shows "Latest Publications" over "Read our most recent articles or
     browse every article in our back issues.", "back issues" a link,
     then "Coastal Dunes" and "Tidal Patterns" in that order, each with
     its section's name, "Articles", its title, its author and a download
     button (Rule 18; Fields). "back issues" opens "All Issues" (Rule 18).
   - **"Latest Publications by Category"**: a card "Coasts" with "Tidal
     Patterns" and its date published, and "View Category"; a card
     "Deserts" reading "Nothing has been published in this category yet."
     (Rule 18).
   - **"Search"**: under "Find an Article", type "Dunes" in "Search by
     author, title or keyword" and press Enter: the search page opens,
     the browser's tab reading "Search Results: Dunes" (Rules 19, 39).
   - **"Browse by Category"**: "Browse by Category" over "Find articles
     across our main areas of coverage or browse every article in our
     back issues.", then the cards "Coasts" with "Shores, bays and
     tides." and "Deserts" with "Dry lands.", each with "View Category"
     (Rule 20; Fields).
   - **"Recent Issues", more issues than the row shows**: last, under
     the heading "Recent Issues", a row of drawn placeholders, one per
     issue, newest first: "Vol. 1 No. 2 (2025)", "Vol. 1 No. 1 (2025)",
     then "Vol. 2 No. 6 (2024)" down to "Vol. 2 No. 1 (2024)". In a window
     1280 px wide the row does not show all eight: "Next slide" stands at
     its right, with no "Previous slide" and no dots. Pressing "Next
     slide" moves the row on to the issues that did not fit. The first
     placeholder opens the page of "Vol. 1 No. 2 (2025)" (Rule 20).
   - **A block unticked, then ticked again**: the Journal Manager
     unticks "Highlights" and presses "Save". Reloaded, the list shows
     "Highlights" below the ticked boxes, and the visitor's home page
     has no highlight (Rules 13, 14). Tick it again and press "Save": the
     visitor's home page shows the highlights last, under "Recent
     Issues" (Rule 13).
   - **Control**: "Storm Surges", published in an issue, is not in
     "Latest Publications" (Rule 18). <sup>s1</sup>

3. **The header, the homepage image and the colours**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal "Coastal Studies" on Eidos with a logo, a
   homepage image, the "Journal Summary" "A journal of coastal
   studies.", the "Print ISSN" 0378-5955, the "Online ISSN" 2049-3630
   and the "Page Footer" "Published by the Coastal Studies Society.";
   and a second scratch journal, "Dry Lands", on Eidos with no logo and
   the "Tagline" "Research from dry lands".

   - **A logo and a homepage image on "Default"**: the visitor's home
     page shows the logo at the left and the account row at the right;
     under them the primary menu, with "ISSN" 0378-5955 and "eISSN"
     2049-3630 at its right; the homepage image above the header's rows
     (Rules 6, 8).
   - **"Page Footer"**: the footer reads "Coastal Studies", then
     "Published by the Coastal Studies Society." where the journal
     summary would stand, then "ISSN" 0378-5955 and "eISSN" 2049-3630
     (Rule 12).
   - **"Tagline" with a logo**: the Journal Manager types "Coastal
     research since 2025" in "Tagline" on Settings › Website ›
     "Appearance" › "Theme" and presses "Save": "Saved". The visitor
     reloads: the tagline stands beside the logo (Rule 7).
   - **"Boxed Layout" and "Behind Header"**: the Journal Manager chooses
     "Boxed Layout" under "Header" and "Behind Header" under "Homepage
     Image Position" and presses "Save". The visitor reloads: "ISSN",
     "eISSN" and the account row on top, then the logo with the
     tagline and the primary menu beside them, the homepage image behind
     the whole header (Rules 6–8).
   - **"One Line" and "Below Header"**: the Journal Manager chooses "One
     Line (logo and navigation menu on one line)" and "Below Header" and
     presses "Save". The visitor reloads: the logo, the primary menu and
     the account row on one line, with no "ISSN", no "eISSN" and no
     tagline, and the homepage image under the header (Rules 6–8). "Above
     Header" is never chosen with "One Line" [A3](#a3).
   - **"Don't show the homepage image in the header"**: the Journal
     Manager chooses it and presses "Save". The visitor reloads: the
     header has no picture, and the home page's "About the Journal with
     Homepage Menu" block shows the homepage image beside "A journal of
     coastal studies." (Rules 8, 15).
   - **"Primary Color" set to a dark colour**: the Journal Manager types
     #1A1A1A in the box of "Primary Color" and presses "Save". The
     visitor reloads: the header's logo and account row and the footer
     stand on #1A1A1A, with white text (Rule 10).
   - **"Advanced Mode"**: the Journal Manager chooses "Advanced Mode: Set
     different colors for headers, footers, buttons, text, links and
     more." under "Color Options Mode": "Primary Color" and "Accent
     Color" leave the tab, and in their place show "Page Background
     Color", "Page Text Color", "Page Link Color", "Header Background
     Color", "Header Text Color", "Button Background Color", "Button Text
     Color", "Block Background Color", "Block Text Color", "Footer
     Background Color" and "Footer Text Color", in that order (Fields).
     Type #0B3D2E in the box of "Footer Background Color" and press
     "Save": the visitor's reloaded footer stands on #0B3D2E (Rule 10).
     The header's and the blocks' colours are not read [A4](#a4).
   - **Control**: the home page of "Dry Lands", which has no logo, shows
     "Dry Lands" in its header and no "Research from dry lands" (Rule 7).
     <sup>s1</sup>

4. **A visitor reads an issue and an article**

   Given: a visitor signed out, on a scratch journal "Coastal Studies" on
   Eidos in English and French, with "Items per page" at 1, article DOIs
   under the prefix 10.1234, and two published issues: "Vol. 1 No. 1
   (2025)", holding "Storm Surges", and the current "Vol. 1 No. 2
   (2025)", with a cover, the description "Papers from the spring
   meeting.", a full-issue "PDF" galley and the article "Tidal Patterns"
   (section "Articles") by Ana Ruiz, whose ORCID iD is verified, and Ben
   Okafor, with the keywords "tides" and "estuaries", two references, a
   "PDF" galley and downloads over the last months.

   - **A signed-out visitor on the home page**: "Current Issue (Table of
     Contents)" lists "Tidal Patterns", labelled "Articles" (Rule 17).
     "DOIs" with 10.1234 stands at the right of the primary menu (Rule
     6).
   - **A journal with two languages**: the person icon's drop-down
     [A77](#a77) starts with the journal's two languages by name,
     English marked as the current one, then "Login or Register".
     Pressing the French one
     reloads the page in French, French now marked; pressing English
     brings English back (Rule 9).
   - **The issue page**: "Current" opens the page of "Vol. 1 No. 2
     (2025)": its cover, "Vol. 1 No. 2" and 2025, the button "PDF" under
     that heading, which a screen reader announces as "PDF of Vol. 1 No.
     2 (2025)", "Published:" with today's date, "Papers from the spring
     meeting." whole with no "Read More", then "Articles"
     with "Tidal Patterns", "Ana Ruiz" and "Ben Okafor" (Rules 22–24).
     The full-issue button is not pressed [A22](#a22).
   - **The archive, paged**: "Archives" opens "All Issues": "Showing 1-1
     of 2 issues of Coastal Studies.", one issue with its cover or a
     drawn placeholder, its volume, number and year, and "View Issue",
     then the page links (Rules 25, 26). "Next" shows "Showing 2-2 of 2
     issues of Coastal Studies." and the other issue (Rule 25).
   - **The article's page**: on the issue's page press "Tidal Patterns":
     the browser's tab reads "Tidal Patterns | Coastal Studies" (Rule
     5). The page shows the title; on one line "Ana Ruiz" with a solid
     ORCID icon, which links to her iD's ORCID page, and "Ben Okafor";
     then "View author roles and details", and the "DOI" block with the
     article's DOI under the authors (Rules 28, 31, 32). Beside the tabs
     stand "Download", "Cite" and "Share", then the "Version" block with
     its "Version history" list and the "Date submitted" block (Rules
     31, 32); the block of the publication date is not read [A61](#a61).
   - **The tabs**: "Article", "Metrics" and "Metadata", with no "Peer
     Review" and no "Comments", the journal showing neither reviews nor
     comments; the page opens on "Article" (Rule 33).
   - **"Article" tab with references and "Author Details"**: "Abstract",
     "References" with the two references, then "Author Details" with
     "Ana Ruiz" and her ORCID icon and "Ben Okafor" by name alone (Rule
     34). "View author roles and details" opens this tab at "Author
     Details" (Rule 28).
   - **A PDF galley's viewer**: "Download" opens the article's one
     galley on its own page: a bar with a back arrow, "Tidal Patterns"
     and "Download", then the PDF; the back arrow returns to the
     article's page (Rules 29, 38). The bar's version notice is not read
     [A23](#a23).
   - **"Cite"**: "Cite" opens "How to Cite" with the citation; choosing
     "Vancouver" in "Selected format" rewrites it in place, and "Copy to
     clipboard" reads "Copied" (Rule 29).
   - **"Share"**: "Share" lists "Email", "LinkedIn", "WhatsApp",
     "Facebook", "Reddit", "X / Twitter", "Telegram" and "Copy to
     clipboard", in that order; "Copy to clipboard" reads "Copied" (Rule
     30).
   - **"Metadata" and "Metrics" tabs**: "Metadata" shows the "Keywords"
     block with "tides" and "estuaries", though neither metadata list
     ticks "Keywords", and the page's address now ends in
     "?section=metadata"; that address, reloaded, opens on "Metadata"
     (Rules 33, 35). "Metrics" shows a line chart of the article's
     downloads by month over the last twelve months (Rule 35); where its
     line sits is not judged [A63](#a63).
   - **A narrow window**: at 390 px wide the header shows "Coastal
     Studies" and a menu button, which opens a panel with a "Search" box,
     the primary menu, the two languages with "Login or Register", and
     "Close", which closes it (Rule 9) [A9](#a9). On the article's page
     the tabs are a bar of icons whose "Expand" lists "Article",
     "Metrics" and "Metadata", and the "DOI" block stands after the
     column's blocks (Rules 32, 33).
   - **Control**: the page of "Vol. 1 No. 1 (2025)" lists "Storm Surges"
     and not "Tidal Patterns" (Rule 22). <sup>s1</sup>

5. **Issue and article display options**

   Given: Journal Manager, and a visitor signed out in a second browser,
   on a scratch journal on Eidos with two published issues, each with a
   cover: "Vol. 1 No. 1 (2025)" and the current "Vol. 1 No. 2 (2025)",
   which holds "Tidal Patterns", with a cover image of its own, the
   keyword "tides" and a "PDF" galley, and "Storm Surges", with a "PDF"
   and an "HTML" galley.

   - **"Issue Table of Contents" on its default**: on the visitor's
     "Current" neither article has a "Download" or a cover beside it
     (Rule 27).
   - **"Issue Table of Contents" on galleys**: the Journal Manager
     chooses "Show a link to download galleys." under "Issue Table of
     Contents" on Settings › Website › "Appearance" › "Theme" and
     presses "Save": "Saved". On the visitor's reloaded issue page each
     article has "Download": that of "Tidal Patterns" opens its PDF on
     its own page, that of "Storm Surges" a list, "PDF" and "HTML" (Rule
     27). The home page's "Current Issue (Table of Contents)" shows the
     same "Download" links (Rules 17, 27).
   - **"Issue Table of Contents" on covers**: the Journal Manager chooses
     "Show the article cover image." and presses "Save": on the visitor's
     reloaded issue page "Tidal Patterns" has its cover beside it, and
     no article has "Download" (Rule 27).
   - **"Issue Archives" on the gallery**: the Journal Manager chooses
     "Show a gallery of issue cover images." under "Issue Archives" and
     presses "Save": the visitor's "Archives" shows the two covers in a
     grid, each with its volume, number and year under it, and no "View
     Issue" (Rule 26).
   - **"Issue Archives" on the short list**: the Journal Manager chooses
     "Show short issue summaries with the volume, number, and title.
     (Recommended for large back catalogs.)" and presses "Save":
     "Archives" shows a narrow list, each issue's year, volume and number
     with "View Issue" (Rule 26).
   - **The metadata lists changed**: the Journal Manager ticks
     "Keywords" under "Article Highlight Metadata", unticks "Date
     submitted" under "Article Sidebar Metadata" and presses "Save". The
     visitor's "Tidal Patterns" shows "Keywords" with "tides" under the
     authors, the label beside the value, and its column beside the tabs
     has no "Date submitted" (Rules 31, 32).
   - **Control**: that column shows no "Keywords" block (Rule 32).
     <sup>s1</sup>

6. **An article's comments, an earlier version and a preview**

   Given: Journal Manager, a Reader, Nora Reed (username "nreed",
   password "nreednreed"), and a visitor signed out in a second browser,
   on a scratch journal on Eidos with "Enable Public Comments" on; the
   published article "Tidal Patterns", with two approved comments by
   Nora Reed; "Storm Surges", published twice, its second version the
   current one; and "Coastal Dunes", published, with a new version made
   and not yet published.

   - **"Comments" tab with public comments on**: the visitor's "Tidal
     Patterns" shows the tabs "Article", "Comments" with 2 beside it,
     "Metrics" and "Metadata" (Rule 33). Pressing "Comments" shows the
     two comments, once they have arrived [A79](#a79), and the form to
     add one (Rule 37;
     [Reader comments & moderation](U14-reader-comments-and-moderation.md));
     how their dates read is not judged [A34](#a34).
   - **Signing in from "Comments"**: Nora Reed, signed out in her own
     browser, opens the same tab, presses its link to sign in, types
     "nreed" in "Username or Email" and "nreednreed" in "Password" and
     presses "Login": she is back on the "Comments" tab (Rule 37).
   - **An earlier version's page**: on "Storm Surges", the "Version"
     block's "Version history" lists the two published versions;
     choosing the first opens its page, carrying "This is an outdated
     version published on {date}. Read the most recent version." with
     the first version's date; "most recent version" opens the current
     version's page (Rules 28, 31). The name a screen reader gives the
     opened list is not read [A75](#a75), and the earlier version's
     galleys are not opened [A66](#a66).
   - **An editor's preview**: the Journal Manager opens "Coastal Dunes"
     from the Dashboard and presses "Preview" in the workflow's header
     ([Article landing page & reading](U13-article-landing-page-and-reading.md)):
     the new version's page opens with the box "This is a preview and
     has not been published. View submission" above it (Actors row 5;
     Rule 28). The box under it is not read [A60](#a60).
   - **Control**: the current version of "Storm Surges" carries no "This
     is an outdated version…" box (Rule 28). <sup>s1</sup>

7. **Search, categories and announcements**

   Given: a visitor signed out, on a scratch journal on Eidos whose
   "Homepage Blocks" also tick "Browse by Category", with announcements
   on, "Display on Homepage" at 1, the introduction "News from the
   editors." and one announcement, "Summer Workshop", with the short description
   "Join us in July." and the text "The workshop runs for three days.";
   the category "Coasts" ("Shores, bays and tides.") and its
   sub-category "Estuaries", with nothing in it; and two published
   articles, each with a "PDF" galley: "Tidal Patterns of Coastal Bays",
   in "Coasts", and "Storm Surges on Coastal Dunes".

   - **Announcements on with "Display on Homepage"**: the home page's
     "Latest Announcement" shows a box with "Summer Workshop", its date
     and "Read More" (Rule 21). "Read More" opens the announcement's
     page: "Summer Workshop" and "The workshop runs for three days."
     (Rule 41).
   - **The announcements list**: the header's "Announcements"
     ([Announcements](U12-announcements.md)) opens the list:
     "Announcements", "News from the editors.", then "Summer Workshop",
     its date, "Join us in July." and "Read More" (Rule 41).
   - **The search page, no words**: "Search" in the header opens the page
     headed "Search", reading "Search all articles or browse every
     article in our back issues.", with the form: "Search by author,
     title or keyword", "Advanced filters" with "Published After" and
     "Published Before", each a "Year", "Month" and "Day" list, and
     "Search" (Rule 39).
   - **The search page, results**: type "Coastal" in "Search by author,
     title or keyword" and press "Search": "2 Results" and "Showing 1-2
     articles matching the phrase Coastal." over the two articles, each
     with its title, its author and "Download"; under them "Change Your
     Search" and the form, its button now "Search again"; the browser's
     tab reads "Search Results: Coastal" (Rules 23, 39). The name a
     screen reader gives the box is not read [A10](#a10).
   - **The search page, no match**: type "Zebra" in place of "Coastal"
     and press "Search again": a box reads "No matches were found for the
     phrase Zebra." (Rule 39).
   - **A category's page**: on the home page, "Browse by Category" shows
     "Coasts" with "Shores, bays and tides." and "View Category" (Rule
     20). "View Category" opens the page of "Coasts": its name, "Shores,
     bays and tides.", "Subcategories" with "Estuaries", and "Showing
     1-1 of 1 articles in this category." over "Tidal Patterns of Coastal
     Bays" (Rule 40).
   - **A sub-category, empty**: "Estuaries" opens its page, a link to
     "Coasts" above its name, reading "Nothing has been published in this
     category yet." with "Browse the full archive" (Rule 40).
   - **Control**: the page of "Coasts" does not list "Storm Surges on
     Coastal Dunes" (Rule 40). <sup>s1</sup>

8. **The About pages and "Submissions"**

   Given: an Author, Pia Moss, and a visitor signed out, on a scratch
   journal "Coastal Studies" on Eidos with the "About the Journal" text
   "Founded by coastal researchers.", the "Privacy Statement" "We keep
   your data safe.", the mailing address "1 Harbour Road, Bergen", the
   principal contact Mara Quinn (555-0100, mara.quinn@mail.test), the
   support contact Sam Lee (555-0199, sam.lee@mail.test), an Editor, Ada
   Lovelace of the University of Bergen, on the masthead, a former
   Section Editor, Ben Carter of the University of Oslo, the section
   "Articles" with the policy "Original research on coasts.", and the
   custom page "Reader Notes" ("Notes for our readers.") at the path
   "reader-notes"; and a second scratch journal on Eidos, "Dry Lands",
   with "Disable Submissions" on, and its Journal Manager.

   - **"About the Journal"**: the header's "About" menu
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md))
     › "About the Journal" shows its heading and "Founded by coastal
     researchers." (Rule 42).
   - **"Privacy Statement"**: the same menu's "Privacy Statement" shows
     its heading and "We keep your data safe." (Rule 42).
   - **A custom page**: the journal's address followed by "reader-notes"
     opens "Reader Notes" with "Notes for our readers." (Rule 42).
   - **"Contact"**: "Mailing Address" with "1 Harbour Road, Bergen";
     "Principal Contact" with "Mara Quinn", 555-0100 and
     mara.quinn@mail.test; "Support Contact" with "Sam Lee", 555-0199
     and sam.lee@mail.test (Rule 44) [A70](#a70).
   - **"Editorial Masthead"**: Ada Lovelace under her role, with the
     current year in "({year} – current)" and "University of Bergen";
     then "View the full editorial history." (Rule 45). The ORCID icons
     are not read [A38](#a38).
   - **"Editorial History"**: "View the full editorial history." opens
     it: "This section lists past contributors.", then Ben Carter under
     his former role, with "University of Oslo" (Rule 46) [A39](#a39).
   - **"Submissions", signed out**: the "About" menu's "Submissions"
     opens with the box "Login or Register to make a submission.", each
     word a link, then "Articles" with "Original research on coasts."
     and no "Make a new submission to the Articles section.", and the
     "Privacy Statement" "We keep your data safe." (Rule 43). "Register"
     is not pressed [A69](#a69).
   - **"Submissions", signed in**: the Author, signed in, opens the same
     page: "Articles" now carries "Make a new submission to the Articles
     section.", and the box's "view your pending submissions" opens her
     submissions list (Rule 43). The box's first link is not read
     [A68](#a68).
   - **"Submissions", not accepting**: on "Dry Lands" the visitor's
     "Submissions" reads "This journal is not accepting submissions at
     this time." alone, and so does its Journal Manager's, signed in
     (Rule 43).
   - **Control**: the "Submissions" page of "Coastal Studies" shows no
     "This journal is not accepting submissions at this time." (Rule 43).
     <sup>s1</sup>

9. **Login, a password reset and registration**

   Given: a Reader, Nora Reed (username "nreed", password "nreednreed",
   email nreed@mail.test), and a visitor signed out, on a scratch
   journal "Coastal Studies" on Eidos, open for registration.

   - **Login**: the person icon › "Login or Register" opens Login as a
     panel with no header, menus or footer: "Login", "Sign in to your
     account at Coastal Studies.", "Coastal Studies" a link to the home
     page, then "Username or Email", "Password" with "Forgot your
     password?", "Keep me logged in" unticked, the "Login" button and
     "Create Account" (Rules 9, 47, 48).
   - **A refused sign-in**: type "nreed" in "Username or Email" and
     "wrong-password" in "Password" and press "Login": the panel shows
     its message in red above the fields (Rule 48).
   - **Signed in: the account drop-down**: type "nreednreed" in
     "Password" and press "Login". On the journal's pages the person
     icon's drop-down now reads "Logged in as nreed" with "Logout", then
     the user menu (Rule 9). Press "Logout".
   - **"Reset Password"**: Login's "Forgot your password?" opens the
     "Reset Password" panel: "Enter your account email address below and
     an email will be sent with instructions on how to reset your
     password.", "Registered user's email", the "Reset Password" button
     and "Create Account" (Rule 49); whether it leads back to Login is
     not read [A72](#a72). Type nreed@mail.test in "Registered user's
     email" and press "Reset Password": a message panel with its title
     and text, with no header, menus or footer (Rules 47, 53).
   - **The form the password-reset email opens**: the mail catcher holds
     an email to nreed@mail.test; its link opens "Reset Password", with
     "New password", "Repeat new password" and "Save", under the
     editorial header, the dark bar with "Coastal Studies", not as a
     panel (Rule 47).
   - **The registration form**: on Login, "Create Account" opens the
     panel "Create Account", "Sign up for a new account at Coastal
     Studies.": under "Profile" "Given Name", "Family Name",
     "Affiliation" and "Country", and under "Login" "Email address",
     "Username", "Password" and "Repeat password", each but "Family
     Name" with "* Required"; then "Would you be willing to review
     submissions to this journal?" with the box "Yes, I would like to be
     contacted with requests to review submissions to this journal.",
     unticked, and no "Reviewing interests"; then "Privacy Options" with
     "Yes, I agree to have my data collected and stored according to the
     privacy statement." and "Yes, I would like to be notified of new
     publications and announcements."; then the buttons "Create Account"
     and "Login" (Fields, "The registration form"; Rule 50).
   - **A refused field**: press "Create Account" with every box empty:
     "Given Name" shows its message under it (Rule 50).
   - **Registration on a journal, the completion panel**: type "Rosa" in
     "Given Name", "Lind" in "Family Name", "University of Oslo" in
     "Affiliation", choose "Norway" in "Country", type
     "rosa.lind@mail.test" in "Email address", "rosalind" in "Username"
     and "Rosa-Lind-2026" in "Password" and "Repeat password", and tick
     the reviewing box: "Reviewing interests" shows under it (Rule 50).
     Tick the privacy box and press "Create Account": the
     panel "Registration complete" reads "Thanks for registering! What
     would you like to do next?" with "View Submissions", "Make a New
     Submission", "Edit My Profile", "Manage Notifications" and "⟵ Back
     to Coastal Studies" (Rule 52). "View Submissions" opens Rosa's
     review assignments (Rule 52).
   - **Registration, signed in**: Rosa, still signed in, opens the
     registration page's address again: the same completion panel (Rule
     52). She presses "Logout" in the person icon's drop-down.
   - **Control**: a second registrant, opening "Create Account" from
     Login and typing "Ivo", "Berg", "University of Oslo", "Norway",
     "ivo.berg@mail.test", "iberg" and "Ivo-Berg-2026" in the same boxes, ticking the privacy box and
     leaving the reviewing box unticked, gets the completion panel with
     no "View Submissions" (Rule 52). <sup>s1</sup>

10. **Activating an account**

    Given: Lena Holm, who registered on a scratch journal "Coastal
    Studies" on Eidos while account validation is on, with her
    activation email in the mail catcher.

    - **Account activation's page**: the email's link opens a panel,
      with no header, menus or footer, holding "Confirm and activate
      your account" and "Activate Account" (Rules 47, 52a). Its title is
      not read [A73](#a73).
    - **"Completed"**: pressing "Activate Account" shows "Completed" and
      "Thank you for activating your account. You may now log in using
      the credentials you supplied when you created your account." (Rule
      52a).
    - **The link opened again**: the same link, opened again, shows
      "Invitation Unavailable" with "Login" and "Register" under the
      editorial header, the dark bar with "Coastal Studies", not as a
      panel (Rule 47).
    - **Control**: the activation panel names no journal (Rule 47).
      <sup>s1</sup>

11. **Eidos as the site's theme**

    Given: Site Administrator, and a visitor signed out in a second
    browser, on an install whose site is named "Coastal Network" and uses
    the Default Theme, with a scratch journal "Coastal Studies" on the
    Default Theme whose "Journal Summary" reads "A journal of coastal
    studies.".

    - **The site's "Plugins"**: the Site Administrator ticks "Eidos"
      under "Theme Plugins" on Administration › "Site Settings" ›
      "Plugins" (Actors row 3).
    - **The site's "Theme"**: on the page's "Appearance" › "Theme" the
      Site Administrator chooses "Eidos": its fields show without
      "Homepage Image Position", "Issue Table of Contents", "Issue
      Archives", three "How to Submit" boxes and both metadata lists
      [A51](#a51). Press "Save", reload the tab, tick "List of Journals"
      under "Homepage Blocks" and save again: "Saved" (Rules 56, 57).
    - **The site's home page**: the visitor opens the install's address
      with no journal in it: under "All Journals" and "View the latest
      research from our academic journals or search all journals.",
      "Coastal Studies" with "A journal of coastal studies." and "View"
      (Rules 55, 56). The page is read only once "List of Journals" is
      ticked [A48](#a48); the "search all journals" link and what the
      journal's entry lacks are not read [A49](#a49) [A50](#a50).
    - **The site's Login and registration**: the person icon › "Login or
      Register" opens the site's Login as a panel with no header, menus
      or footer, and its "Create Account" opens registration as a panel
      too (Rules 47, 55).
    - **Control**: the home page of "Coastal Studies", whose own theme
      is the Default Theme, shows no "How to Submit" box (Rules 1, 55).
      <sup>s1</sup>

12. **No Eidos on a press or a preprint server** {OMP OPS}

    Given: Press Manager (Preprint Server Manager), on the seeded press
    (the seeded preprint server).

    - **"Plugins"**: Settings › Website › "Plugins" lists "Default Theme"
      alone under "Theme Plugins" (Purpose, the absence paragraph).
    - **"Theme"**: the "Theme" list of Settings › Website › "Appearance"
      › "Theme" offers "Default Theme" and nothing else (Purpose, the
      absence paragraph).
    - **Control**: on the seeded journal the Journal Manager's Plugins
      list carries "Eidos", unticked, under "Theme Plugins" (Rule 1).
      <sup>s1</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - menus placed in the "homepage" and "policy" areas, shown in the
    "About the Journal with Homepage Menu" block and the footer
    (Settings bullet 18; Rules 12, 15)
  - the Site Administrator choosing Eidos from a journal's Settings
    Wizard, offered only while "Eidos" is ticked on the site's Plugins
    list (Actors row 2; Rule 2a)
- **Nothing new to test**:
  - the Editor and the Production Editor ticking and choosing Eidos,
    offered what the Journal Manager of scenario 1 is (Actors rows 1–2)
  - an HTML galley's own page, the bar of scenario 4's PDF viewer
    without "Download" (Rule 38)
  - "Submissions" with every section limited to editors, where a
    Section Editor or a Journal Manager gets the page scenario 8's
    signed-in Author gets (Rule 43)
  - "Site Width" on "Fixed Width…", which changes the header's and the
    footer's width on very large screens alone (Settings bullet 5; Rule
    11)
  - "Recent Issues" with every issue in its row, where no arrow shows:
    the row scenario 2 reads, less its "Next slide" (Rule 20)
- **Register carries it**:
  - A1 (the block lists before Eidos's first save and after a return to
    the Default Theme; Rules 3, 4; scenario 1 passes both)
  - A5 (a page Eidos has no design for, such as a static page or
    "Information"; Rule 54)
  - A7 (a "Sidebar" block standing in the footer; Settings bullet 15;
    Rule 12)
  - A9 (the empty announcements box's raw text key; Rule 41)
  - A24 (a locked galley on a journal that requires subscriptions;
    Settings bullet 22; Rule 29)
  - A25 ("Peer Review" on an article never reviewed; Rule 33)
  - A37 ("Editorial Masthead" listing a reviewer with a verified ORCID
    iD; Rule 45)
  - A41 (the signed-in Journal Manager's About pages without "Edit";
    Actors row 4)
  - A42 (registration with the spam check on; Settings bullet 23; Rule
    51)
  - A43 (site-level registration once a site "Privacy Statement" is
    written; Settings bullet 25; Rule 56a)
  - A47 (the site with no name: its home page and search; Rule 55)
  - A51 (the site's "Theme" tab offering options that change nothing;
    Rule 57; scenario 11 passes the tab)
  - A55 (the narrow window's menu opened and closed, then a "Fixed
    Width" page widened; Rule 11)
  - A57 (every box of "Homepage Blocks" or "Social Share Options"
    unticked; Settings bullets 8, 11; Rules 14, 30)
  - A59 (an article with no authors offering "View author roles and
    details"; Rule 28)
  - A62 ("Crossmark" on; Settings bullet 24; Rule 31)
  - A65 (an "Author's Original" article with public comments on; Rule
    37)
  - A66 (an earlier version's "PDF" or "HTML" pressed on its page; Rule
    38; scenario 6 passes the page)
  - A67 (a category's description for search engines; Rule 40)
  - A71 (Login and "Reset Password" with the spam check on; Settings
    bullet 23; Rule 51)
  - A72 ("Reset Password" on a journal closed to registration; Rule 49)
  - A74 (the site's "Recent Issues" and its other journal blocks
    ticked; Rule 56)
  - A76 (an article's page opened while a journal's "Theme" tab is
    saved; Rule 28a)
  - A77 (a click on the person icon or "About" after the pointer has
    rested on it; Rule 9a; scenario 4 opens the person icon's drop-down)
  - A78 (the drop-downs standing open while a page loads; Rule 9a)
  - A79 (the "Comments" panel before its comments arrive; Rule 37a;
    scenario 6 passes it)
- **No seed**:
  - "Publicly Show Reviewer Comments" on, with public reviews, open and
    anonymous, on the "Peer Review" tab: a review confirmed with "Mark
    as Complete" cannot be seeded yet (Settings bullet 19; Rules 33, 36)
  - the font lists, offered only with the Google Fonts plugin, which
    the test installs do not carry (Settings bullet 13; Rule 11)
  - a category's picture on its page (Rule 40)
  - "Author Details" with an author's biography and CRediT roles (Rule
    34)
- **Owned by another feature**:
  - a role with no Settings pages, offered neither "Plugins" nor
    "Theme" (Actors rows 1–2;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 2)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-03), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Before Eidos is first saved, its block lists lack the blocks Eidos brings, three of them ticked by default | 🐞 | minor | — |
| [A3](#a3) | "One Line" with "Above Header" shows no homepage image | 🐞 | minor | — |
| [A4](#a4) | "Advanced Mode" on its defaults puts white text on the light header, blocks and footer | 🐞 | user-visible | — |
| [A5](#a5) | Pages Eidos has no design for open bare: static pages, "Information", subscriptions and others | 🐞 | user-visible | — |
| [A9](#a9) | Three texts show a raw text key: the menu button, a sub-category's parent link, the empty announcements box | 🐞 | minor | — |
| [A10](#a10) | Screen readers announce the search box as "{$label}" | 🐞 | minor | — |
| [A11](#a11) | The header's logo ignores its "Alternate text" | 🐞 | minor | — |
| [A12](#a12) | No main region on the home, article and sign-in pages; two top headings in a narrow window with a logo | 🐞 | minor | — |
| [A13](#a13) | A title with "&" or "<" shows the character's code in the browser's tab and an announcement's heading | 🐞 | minor | — |
| [A16](#a16) | The "Search" block says "more than -1 articles" on a journal with none published | 🐞 | minor | — |
| [A17](#a17) | A short issue description in "Current Issue (Summary)" sits inside the fade and is hard to read | 🐞 | minor | — |
| [A18](#a18) | A highlight's picture is cut to fill its frame; its arrow and dots are hard to see on it | 🐞 | minor | — |
| [A20](#a20) | The issue page shows no DOI for an issue that has one | 🐞 | user-visible | — |
| [A21](#a21) | Listings show no page numbers; tables of contents show authors a section hides | 🐞 | user-visible | — |
| [A22](#a22) | A full-issue PDF downloads instead of opening in the viewer | 🐞 | user-visible · crash: server | — |
| [A23](#a23) | The galley viewers call the current version outdated and say nothing on an old one | 🐞 | user-visible | — |
| [A24](#a24) | A locked galley shows neither its price nor that it needs a subscription or fee | 🐞 | minor | — |
| [A25](#a25) | "Peer Review" and "Reviewer Recommendations" show on every article, reviewed or not | 🐞 | user-visible | — |
| [A26](#a26) | The "Metrics" block shows only when a count is zero | 🐞 | user-visible | — |
| [A31](#a31) | A review's DOI address opens the article on "Article", not at the review | 🐞 | user-visible | — |
| [A32](#a32) | Sorted by reviewer, anonymous reviews fall under one empty heading | 🐞 | minor | — |
| [A33](#a33) | "Author Response" is dated with the round's last review | 🐞 | minor | — |
| [A34](#a34) | Comment dates always read as time passed, never as a date | 🐞 | minor | — |
| [A37](#a37) | "Editorial Masthead" fails when it lists a reviewer with a verified ORCID iD | 🐞 | user-visible · crash: server | — |
| [A38](#a38) | Masthead and history ORCID icons all link to one made-up iD; reviewers get an empty link | 🐞 | user-visible | — |
| [A39](#a39) | "Editorial History" shows no years | 🐞 | user-visible | — |
| [A40](#a40) | "Contact" shows template code in place of the contact's affiliation | 🐞 | user-visible | — |
| [A42](#a42) | With the registration spam check on, registration is refused every time with no message | 🐞 | user-visible | — |
| [A43](#a43) | Site-level registration fails silently once a site privacy statement is written | 🐞 | user-visible | — |
| [A45](#a45) | "Create Account" on the Login page drops the page the visitor came from | 🐞 | minor | — |
| [A46](#a46) | A message page shows its text's formatting tags as text | 🐞 | minor | — |
| [A47](#a47) | The site's home page and search fail while the site has no name | 🐞 | user-visible · crash: server | — |
| [A48](#a48) | The site's home page shows no journals on Eidos's default blocks | 🐞 | user-visible | — |
| [A49](#a49) | The site's "search all journals" link leads to a page that does not exist | 🐞 | minor | — |
| [A52](#a52) | Browsers and password managers may not fill the Login page's "Password" | 🐞 | minor | — |
| [A53](#a53) | The home page's browser tab names the journal twice | 🐞 | minor | — |
| [A54](#a54) | On an article's page the first Tab lands on an invisible stop | 🐞 | minor | — |
| [A55](#a55) | After the narrow window's menu is opened and closed, "Fixed Width" no longer applies | 🐞 | minor | — |
| [A56](#a56) | The footer shows the whole "Journal Summary", however long | 🐞 | minor | — |
| [A57](#a57) | Unticking every box of "Homepage Blocks" or "Social Share Options" brings the defaults back | 🐞 | minor · crash: script | — |
| [A59](#a59) | "View author roles and details" shows on an article with no authors | 🐞 | minor | — |
| [A60](#a60) | A new version's preview also calls itself outdated | 🐞 | minor | — |
| [A61](#a61) | The publication date reads "Posted" on every article | 🐞 | user-visible | — |
| [A63](#a63) | The "Metrics" chart's line is squeezed into its top left corner | 🐞 | user-visible | — |
| [A64](#a64) | "Cite this peer review" leads to "404 Not Found" | 🐞 | user-visible | — |
| [A65](#a65) | On an "Author's Original" article the "Comments" tab never appears | 🐞 | user-visible · crash: script | — |
| [A66](#a66) | An earlier version's "PDF" and "HTML" open the current version's article page | 🐞 | user-visible | — |
| [A67](#a67) | A category page's description for search engines carries formatting tags | 🐞 | minor | — |
| [A68](#a68) | Signed in, the "Submissions" box offers "Login" to make a submission | 🐞 | minor | — |
| [A69](#a69) | Signed out, the "Submissions" box's "Register" leads to "404 Not Found" | 🐞 | user-visible | — |
| [A71](#a71) | With the spam check on, nobody can sign in or reset a password | 🐞 | user-visible | — |
| [A72](#a72) | "Reset Password" offers no way back to Login | 🐞 | minor | — |
| [A73](#a73) | The activation page has an empty title, and "Completed" offers no way on | 🐞 | minor | — |
| [A75](#a75) | Screen readers announce the "Version history" list as "Share" | 🐞 | minor | — |
| [A76](#a76) | An article's page opened during any journal's "Theme" save comes back empty | 🐞 | user-visible · crash: server | — |
| [A78](#a78) | The header's drop-downs stand open while a page loads | 🐞 | minor | — |
| [A79](#a79) | "Comments 2" opens on "There are no comments on this publication yet." until the comments arrive | 🐞 | minor | — |
| [A2](#a2) | The homepage image shows in the header of every page | ❓ | minor | — |
| [A6](#a6) | Crossref's "Cited by" and other plugin additions to the Default Theme's pages do not show | ❓ | user-visible | — |
| [A7](#a7) | The "Sidebar" blocks stand in the footer of every page | ❓ | minor | — |
| [A8](#a8) | No page links to "About this Publishing System" | ❓ | minor | — |
| [A14](#a14) | Highlights leave the home page until "Highlights" is ticked | ❓ | minor | — |
| [A15](#a15) | "Latest Announcement" shows one announcement whatever "Display on Homepage" says | ❓ | minor | — |
| [A19](#a19) | No "View All Issues" under the current issue's table of contents | ❓ | minor | — |
| [A27](#a27) | Every article shows a "Metrics" tab; no setting hides the download figures | ❓ | minor | — |
| [A28](#a28) | The article's funders show nowhere | ❓ | user-visible | — |
| [A29](#a29) | "Author Details" lists no contributor role | ❓ | minor | — |
| [A30](#a30) | Review rows use the journal's wording, the sidebar the general labels | ❓ | minor | — |
| [A35](#a35) | An announcement's page has no date | ❓ | minor | — |
| [A36](#a36) | Site search has no journal filter; its results name no journal or date | ❓ | minor | — |
| [A41](#a41) | A signed-in manager gets no "Edit" link on the About pages | ❓ | minor | — |
| [A44](#a44) | Registration has no ORCID button | ❓ | minor | — |
| [A50](#a50) | The site's journal list has no thumbnails or "Current Issue" links | ❓ | minor | — |
| [A51](#a51) | The site's "Theme" tab offers options that change nothing on the site | ❓ | minor | — |
| [A58](#a58) | "Latest Publications" shows nothing on a journal that publishes by issue | ❓ | minor | — |
| [A62](#a62) | "Crossmark" adds no metadata block | ❓ | minor | — |
| [A70](#a70) | "Contact" shows phone numbers with no "Phone" label | ❓ | minor | — |
| [A74](#a74) | The site's "Recent Issues" names no journal | ❓ | minor | — |
| [A77](#a77) | A click on the person icon or "About" after the pointer rests on it closes the drop-down | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Before Eidos is first saved, its block lists lack the blocks Eidos brings, three of them ticked by default** · 🐞 · minor.
A manager chooses "Eidos" under "Theme" on a journal still using the
Default Theme, or again after a return to the Default Theme. "Homepage
Blocks" lists eight blocks, without "How to
Submit", "About the Journal with Homepage Menu" and "Current Issue (Table
of Contents)", though three of those are what the home page shows once
the choice is saved; "Article Highlight Metadata" and "Article Sidebar
Metadata" lack "Metrics". The manager cannot untick or order those
blocks before the first save and sees a home page they did not choose.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — The homepage image shows in the header of every page** · ❓ · minor.
Under Eidos the "Homepage Image" stands above (or behind, or below) the
header of every page of the journal, articles and About pages included,
as soon as the journal has one, since "Above Header" is the default.
Under the Default Theme it shows on the home page only.
Question: should the homepage image stay on the home page? Lean: yes for
the default; the field's name and the setup tab say "homepage".
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — "One Line" with "Above Header" shows no homepage image** · 🐞 · minor.
With "Header" on "One Line" and "Homepage Image Position" on "Above
Header" (the default), no page shows the homepage image; "Behind Header"
and "Below Header" show it on "One Line" too.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — "Advanced Mode" on its defaults puts white text on the light header, blocks and footer** · 🐞 · user-visible.
A manager who picks "Advanced Mode" and saves without changing a colour
gets white text ("#FFFFFF") on the light "#F4F1EA" of the header, the
home page's blocks and the footer, and buttons whose text is "#F4F1EA" on
the near-white "#FDFBF7": the journal's name, menus and buttons become
hard or impossible to read. The help warns that misuse may hide text;
the defaults themselves do.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — Pages Eidos has no design for open bare: static pages, "Information", subscriptions and others** · 🐞 · user-visible.
A static page, "Information" for readers, authors or librarians, "About
this Publishing System", the subscription pages, the manual payment
page, the ORCID pages, the LOCKSS and CLOCKSS pages and the page for a
masthead turned off open as a bare page: an "Open Menu" button that does
nothing when pressed, the journal's logo at its full size where it has
one, the menu as a column of links, the content and a large "Platform &
workflow by OJS / PKP" image, with no header style and no layout. A
journal switching to Eidos loses the look of every such page, and static
pages are common.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Crossref's "Cited by" and other plugin additions to the Default Theme's pages do not show** · ❓ · user-visible.
With Crossref's "Cited by" on, the Default Theme's article page shows
"Cited by" ("This article has been cited … times according to
Crossref", "View citing articles"); the Eidos article page shows nothing
of it. Nothing else a plugin adds to the Default Theme's article, login,
registration, home and issue pages (the "Recommend Articles by Author"
and "Recommend Similar Articles" lists, a plugin's sign-in buttons or
registration fields) would show under Eidos either. The plugins stay
enabled and silent; a journal relying on them loses them by switching
theme.
Question: should Eidos give plugins the places the Default Theme gives
them? Lean: yes, at least for the login, registration and article page
additions; Eidos's own blocks serve only plugins rewritten for them.
Since: 2026-12-01 (new) · Basis: probe + code. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — The "Sidebar" blocks stand in the footer of every page** · ❓ · minor.
The blocks a manager places in "Sidebar" (a language switcher, a
submission call, a custom block) show at the very bottom of every page,
under the footer's menus, where the Default Theme shows them in a column
beside the content. Nothing is lost, but blocks meant to be seen are not.
Question: is the footer their intended place under Eidos? Lean: yes, as
a design choice, with the "Sidebar" field's help saying so.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — No page links to "About this Publishing System"** · ❓ · minor.
The footer's last line links to PKP's site, where the Default Theme's
footer logo opens the journal's "About this Publishing System" page; no
Eidos page links to it, and the page itself opens bare [A5](#a5).
Question: should the footer link to it? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — Three texts show a raw text key: the menu button, a sub-category's parent link, the empty announcements box** · 🐞 · minor.
In a narrow window the menu button's label, which a screen reader reads
aloud, is a raw text key; a sub-category's link to its parent carries a
raw key as its label for a screen reader; and the announcements page of a
journal with none shows a raw key in place of a sentence. The second and
third keys belong to another theme and exist in no language.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — Screen readers announce the search box as "{$label}"** · 🐞 · minor.
The search page's box is labelled "{$label}" for a screen reader, in
place of "Search".
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — The header's logo ignores its "Alternate text"** · 🐞 · minor.
The "Alternate text" entered with the logo is never used: in a wide
window the logo's link is read as the journal's name and the image has
no alternative text; in a narrow one the image has an empty one beside a
hidden heading with the name.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — No main region on the home, article and sign-in pages; two top headings in a narrow window with a logo** · 🐞 · minor.
A screen-reader user cannot jump to the main content on the journal's
and the site's home page, an article's page, Login, "Create Account" and
"Reset Password", which the Default Theme allows on each. In a narrow
window, every page with the header of a journal with a logo announces
two top headings, the journal's name first, then the page's own.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — A title with "&" or "<" shows the character's code in the browser's tab and an announcement's heading** · 🐞 · minor.
An article titled "Networks & species" reads `Networks &amp; species` in
the browser's tab, bookmarks and search engines' results. An
announcement titled "News & Events <2026>" reads
`News &amp;amp; Events &amp;lt;2026&amp;gt;` there and
`News &amp; Events &lt;2026&gt;` as its heading.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — Highlights leave the home page until "Highlights" is ticked** · ❓ · minor.
A journal with highlights that switches to Eidos loses its slider from
the home page: "Highlights" is not among the blocks ticked by default,
while the Default Theme shows highlights whenever there are any.
Question: should "Highlights" be ticked by default? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — "Latest Announcement" shows one announcement whatever "Display on Homepage" says** · ❓ · minor.
With "Display on Homepage" at 3, the Default Theme's home page lists
three announcements; Eidos's block shows the newest one alone.
Question: is one announcement the block's intended size? Lean: yes, as
its name says; the setting's help could say so.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a15</sup>

<a id="a16"></a>
**A16 — The "Search" block says "more than -1 articles" on a journal with none published** · 🐞 · minor.
The block's "{$count}" is one less than the count of published articles
under ten: a journal with none reads "Search our archive of more than -1
articles." and one with a single article "more than 0 articles".
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — A short issue description in "Current Issue (Summary)" sits inside the fade and is hard to read** · 🐞 · minor.
The fade meant for a description cut at its maximum height is drawn under
every description, so a one-line description sits inside it and is
barely readable.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — A highlight's picture is cut to fill its frame; its arrow and dots are hard to see on it** · 🐞 · minor.
In the "Highlights" block a picture is scaled to fill a frame whose shape
changes with the window, so its edges are cut off (text in the picture
loses letters), and in a wide window the "previous" arrow and the dots,
drawn on the picture in the block's text colour, are barely visible on a
dark picture (in a narrow window they sit below the picture and read
clearly). The highlight's form says nothing of the shape to upload.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — No "View All Issues" under the current issue's table of contents** · ❓ · minor.
The "Current Issue (Table of Contents)" block ends after its last article;
the Default Theme's home page ends the current issue with "View All
Issues". The "Current Issue (Summary)" block has the link.
Question: should the table-of-contents block end with "View All Issues"?
Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — The issue page shows no DOI for an issue that has one** · 🐞 · user-visible.
An issue with a DOI shows "DOI: https://doi.org/…" on its page under the
Default Theme; under Eidos the issue page shows no DOI line.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — Listings show no page numbers; tables of contents show authors a section hides** · 🐞 · user-visible.
In an issue's table of contents (the issue page and the home page's
block) an article of a section set to "Omit author names for section
items from issues' table of contents" still shows its authors, where the
Default Theme hides them. No Eidos listing (a table of contents, a
category's page, the search results) shows an article's page numbers,
where the Default Theme shows them in all of them.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — A full-issue PDF downloads instead of opening in the viewer** · 🐞 · user-visible · crash: server.
On an issue with a full-issue PDF, the galley's link downloads the file,
where the Default Theme opens it in the PDF viewer: the viewer's page
fails on every press, and the file is downloaded in its place.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a22</sup>

<a id="a23"></a>
**A23 — The galley viewers call the current version outdated and say nothing on an old one** · 🐞 · user-visible.
With two published versions, the latest version's PDF and HTML galleys
read "This is an outdated version published on {date}. Read the most
recent version.", and the earlier version's galleys carry no notice. The
article pages themselves are right.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — A locked galley shows neither its price nor that it needs a subscription or fee** · 🐞 · minor.
On a journal that sells articles, a galley the reader may not open shows
a padlock beside "Download" and nothing else: no price and, on screen or
for a screen reader, no "Requires Subscription or Fee", where the
Default Theme shows "Requires Subscription or Fee PDF (CAD 5)".
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a24</sup>

<a id="a25"></a>
**A25 — "Peer Review" and "Reviewer Recommendations" show on every article, reviewed or not** · 🐞 · user-visible.
With the journal's "Publicly Show Reviewer Comments" on, every article
gets the "Peer Review" tab and the sidebar's "Reviewer Recommendations",
including one never reviewed, which reads "Peer review has not been
completed yet." and offers a "peer review record" that says "Peer review
data is not yet available."
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a25</sup>

<a id="a26"></a>
**A26 — The "Metrics" block shows only when a count is zero** · 🐞 · user-visible.
With "Metrics" ticked for the sidebar, an article with 103 views and 54
downloads shows no metrics block, while an article never read shows "0
views and 0 downloads since {date}."
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a26</sup>

<a id="a27"></a>
**A27 — Every article shows a "Metrics" tab; no setting hides the download figures** · ❓ · minor.
Under the Default Theme "Usage statistics display options" keeps the
chart off unless the journal chooses one; Eidos has no such option and
shows every article's downloads by month to every reader (Rule 35).
Question: should Eidos let a journal hide the figures? Lean: yes, with
an option as the Default Theme has.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — The article's funders show nowhere** · ❓ · user-visible.
The Default Theme's article page lists each funder with its ROR link and
its grants; under Eidos neither the "Article" tab, the "Metadata" tab nor
the metadata blocks show funders.
Question: should Eidos show the funders? Lean: yes, as a metadata block.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — "Author Details" lists no contributor role** · ❓ · minor.
The Default Theme prints each author's contributor role ("Author") under
the name; Eidos's "Author Details" counts the roles to decide whether to
show and then lists none.
Question: should "Author Details" list the contributor roles, as "View
author roles and details" promises? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — Review rows use the journal's wording, the sidebar the general labels** · ❓ · minor.
On the "Peer Review" tab each review is headed by the recommendation in
the journal's own words ("Accept Submission", "Resubmit for Review"),
while "Reviewer Recommendations" beside it counts the same reviews under
general labels ("Approved", "Revisions Requested"); one screen names the
same review two ways.
Question: which wording should the review rows use? Lean: the general
labels, as the summary does.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — A review's DOI address opens the article on "Article", not at the review** · 🐞 · user-visible.
The address Crossref registers for a review's DOI names the peer review
record and the review; under Eidos it opens the article on the "Article"
tab with nothing open, since Eidos's tabs read another name in the
address.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — Sorted by reviewer, anonymous reviews fall under one empty heading** · 🐞 · minor.
With "Sort by:" "Reviewer", every anonymous review is grouped under one
heading with no text, as if one reviewer had written them all.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — "Author Response" is dated with the round's last review** · 🐞 · minor.
The "Author Response" row's line "{authors} on {date}" gives the date of
the round's last review, not of the response; the response's own date
shows only once the row is opened.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a33</sup>

<a id="a34"></a>
**A34 — Comment dates always read as time passed, never as a date** · 🐞 · minor.
A comment from last year reads "11 months ago" where it is meant to
switch to a short date after a week.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — An announcement's page has no date** · ❓ · minor.
The Default Theme shows an announcement's date under its title; Eidos's
announcement page shows the title and text alone (the list shows the
date).
Question: should the announcement's page show its date? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a35</sup>

<a id="a36"></a>
**A36 — Site search has no journal filter; its results name no journal or date** · ❓ · minor.
Searching from the site offers the date filters alone, where the Default
Theme adds "By Journal", and each result shows its title and authors with
no journal name, date or pages.
Question: should site-wide search keep the journal filter and the
journal's name? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a36</sup>

<a id="a37"></a>
**A37 — "Editorial Masthead" fails when it lists a reviewer with a verified ORCID iD** · 🐞 · user-visible · crash: server.
With "Enable listing of reviewers on the masthead" on and one of last
year's reviewers holding a verified ORCID iD, the whole "Editorial
Masthead" page fails with a server error instead of showing.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a37</sup>

<a id="a38"></a>
**A38 — Masthead and history ORCID icons all link to one made-up iD; reviewers get an empty link** · 🐞 · user-visible.
On "Editorial Masthead" every role holder, and on "Editorial History"
every former member, carries the solid (verified) ORCID icon linking to
"https://orcid.org/123454646", whether or not they have an iD. Each
reviewer under "Peer Reviewers in Previous Year" has no visible icon but
an empty link to the same address, which a screen reader announces as
"View {name} ORCID profile". The Default Theme shows an icon for a
verified iD alone, linking to that iD.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a38</sup>

<a id="a39"></a>
**A39 — "Editorial History" shows no years** · 🐞 · user-visible.
A board member who served 2023–2025 is listed with no years; the Default
Theme shows "2023 – 2025".
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a39</sup>

<a id="a40"></a>
**A40 — "Contact" shows template code in place of the contact's affiliation** · 🐞 · user-visible.
With a principal contact affiliation set, the "Contact" page's line for
it shows a piece of the page's template code, starting "{!!", where the
affiliation should be.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a40</sup>

<a id="a41"></a>
**A41 — A signed-in manager gets no "Edit" link on the About pages** · ❓ · minor.
Under the Default Theme a signed-in Journal Manager sees "Edit", leading
to the setting behind it, on "About the Journal", "Contact", "Editorial
History", "Announcements" and "Submissions" (four there: the author
guidelines, the checklist, the copyright notice and the privacy
statement), and none on "Editorial Masthead" or "Privacy Statement". No
page Eidos draws offers it; the "Information" pages, which Eidos does
not draw (Rule 54), keep their "Edit".
Question: should Eidos offer the "Edit" links? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a41</sup>

<a id="a42"></a>
**A42 — With the registration spam check on, registration is refused every time with no message** · 🐞 · user-visible.
With ALTCHA or reCAPTCHA on for registration, Eidos's registration page
shows no check; every "Create Account" is refused and the page returns
with the passwords emptied and no message, so nobody can register and
nobody is told why. The Default Theme shows the check and registers.
Since: 2026-12-01 (new) · Basis: probe + code. <sup>f-a42</sup>

<a id="a43"></a>
**A43 — Site-level registration fails silently once a site privacy statement is written** · 🐞 · user-visible.
With a site "Privacy Statement" written (Administration › "Site
Settings" › "Site Setup" › "Information"), the site-level Register page
shows no consent box for it, and "Create Account" returns the same page
with nothing said and no account made; without the statement the same
form creates the account. The Default Theme's page asks for the consent.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a43</sup>

<a id="a44"></a>
**A44 — Registration has no ORCID button** · ❓ · minor.
With ORCID on for the journal, the Default Theme's registration starts
with "Create or Connect your ORCID iD"; Eidos's has no ORCID button.
Question: should registration offer it? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a44</sup>

<a id="a45"></a>
**A45 — "Create Account" on the Login page drops the page the visitor came from** · 🐞 · minor.
A visitor sent to Login from a page that needs an account, who then
presses "Create Account" there, registers without the return address
the Default Theme passes on, so they land on the completion panel
instead of the page they wanted.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a45</sup>

<a id="a46"></a>
**A46 — A message page shows its text's formatting tags as text** · 🐞 · minor.
A message the app shows on its own page whose text carries formatting is
printed with the tags as text: a manager refused "Login As" for a user
they do not administer reads
`<ul> <li>The user is a site administrator</li>…` where the Default Theme shows a list.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a46</sup>

<a id="a47"></a>
**A47 — The site's home page and search fail while the site has no name** · 🐞 · user-visible · crash: server.
With Eidos as the site's theme, the site's home page and its search page
fail with a server error while "Site Name" is empty, the state a new
install is in; Login and Register still open (Login reads "Sign in to
your account at ."). Saving a site name ends it.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a47</sup>

<a id="a48"></a>
**A48 — The site's home page shows no journals on Eidos's default blocks** · 🐞 · user-visible.
Once it shows, the site's home page has a header, an empty body (the
site's "About" text where it has one) and the footer: "List of Journals"
is off by default, and the other default blocks are journal blocks the
site cannot show.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a48</sup>

<a id="a49"></a>
**A49 — The site's "search all journals" link leads to a page that does not exist** · 🐞 · minor.
In the site's "List of Journals" block, "search all journals" in "View
the latest research from our academic journals or search all journals."
leads to an address made of the sentence's own placeholder, not to the
search page.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a49</sup>

<a id="a50"></a>
**A50 — The site's journal list has no thumbnails or "Current Issue" links** · ❓ · minor.
Each journal in "List of Journals" shows its name, description and
"View"; the Default Theme's site page also shows its thumbnail and a
"Current Issue" link.
Question: should the block show them? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a50</sup>

<a id="a51"></a>
**A51 — The site's "Theme" tab offers options that change nothing on the site** · ❓ · minor.
The site's tab offers "Browse By Category - Title", "Browse By Category -
Description" and "Social Share Options", but the site offers no
"Browse by Category" block and has no article pages to share.
Question: should the site's tab leave them out? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a51</sup>

<a id="a52"></a>
**A52 — Browsers and password managers may not fill the Login page's "Password"** · 🐞 · minor.
The Login page's "Password" box carries a fill-in hint browsers do not
recognise, so a browser or password manager may not offer the saved
password there, where it does on the Default Theme's Login page.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a52</sup>

<a id="a53"></a>
**A53 — The home page's browser tab names the journal twice** · 🐞 · minor.
Opened at the journal's own address, the home page's browser tab (and
so its bookmark and search engines' result) reads "{journal} |
{journal}". Reached through the header's logo or "Home", the same page
reads the journal's name alone, as the Default Theme's home page does at
the journal's address.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a53</sup>

<a id="a54"></a>
**A54 — On an article's page the first Tab lands on an invisible stop** · 🐞 · minor.
A keyboard user on an article's page presses Tab and lands on a stop
that is neither visible nor named; the skip links ("Skip to main
content" and the rest) come only with the second press. Every other page
Eidos draws offers them on the first.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a54</sup>

<a id="a55"></a>
**A55 — After the narrow window's menu is opened and closed, "Fixed Width" no longer applies** · 🐞 · minor.
Opening and closing the menu in a narrow window drops the page's "Site
Width" and font settings until the page is loaded again: a journal on
"Fixed Width", whose window is widened again, shows its header and
footer at the screen's full width.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a55</sup>

<a id="a56"></a>
**A56 — The footer shows the whole "Journal Summary", however long** · 🐞 · minor.
Where no "Page Footer" is set, every page's footer shows the whole
"Journal Summary" with no control to shorten it, so a long summary makes
the footer taller than the screen. Eidos marks the text to be cut to a
few lines with a control to show the rest, as it does an issue's
description (Rule 22), but the cut never happens.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a56</sup>

<a id="a57"></a>
**A57 — Unticking every box of "Homepage Blocks" or "Social Share Options" brings the defaults back** · 🐞 · minor · crash: script.
A manager who unticks every "Homepage Blocks" box and presses "Save"
sees "Saved" while the page's script fails behind it; the tab reopens
with the four default blocks ticked, and the home page shows them. The
same save of "Social Share Options" brings all eight back, and "Share"
stays, though the field's help says "Select none of the options to hide
the share button." On the site's "Theme" tab the same save of "Social
Share Options" shows "Saved" with the same script failure.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a57</sup>

<a id="a58"></a>
**A58 — "Latest Publications" shows nothing on a journal that publishes by issue** · ❓ · minor.
The block lists only articles published without an issue or into an
issue not yet published, the most recently submitted first. On a journal
whose articles all appear in published issues it never shows, and an
article submitted long ago but published lately is listed after newer
submissions or left out. The Default Theme's "Include recent most
published articles" builds the same list
([Appearance & theming](U10-appearance-and-theming.md#ojs3), OJS3).
Question: is the block meant for articles published ahead of an issue
alone? Lean: yes; its label and help should say so, and it should run by
publication date.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a58</sup>

<a id="a59"></a>
**A59 — "View author roles and details" shows on an article with no authors** · 🐞 · minor.
On an article that lists no author, the top of the page still offers
"View author roles and details", which opens the "Article" tab at an
"Author Details" the page does not have.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a59</sup>

<a id="a60"></a>
**A60 — A new version's preview also calls itself outdated** · 🐞 · minor.
The preview of an unpublished new version carries, under "This is a
preview and has not been published. View submission", a second box
"This is an outdated version published on {today's date}. Read the most
recent version.": whoever checks the next version is told it is an old
one, published today. The Default Theme's preview carries the preview
box alone.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a60</sup>

<a id="a61"></a>
**A61 — The publication date reads "Posted" on every article** · 🐞 · user-visible.
The "Published" metadata block heads the article's date "Posted" on
every article, a version of record ("Version of Record 1.0") included;
it is meant to read "Published" there and "Posted" only for a version
that is not the version of record.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a61</sup>

<a id="a62"></a>
**A62 — "Crossmark" adds no metadata block** · ❓ · minor.
With the Crossref plugin's "Crossmark" on, neither "Article Highlight
Metadata" nor "Article Sidebar Metadata" offers a "Crossmark" box, and
the article page shows no Crossmark block in the sidebar or the
"Metadata" tab, though the plugin declares one.
Question: should Crossmark show as a metadata block? Lean: yes, as the
plugin declares.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a62</sup>

<a id="a63"></a>
**A63 — The "Metrics" chart's line is squeezed into its top left corner** · 🐞 · user-visible.
The "Metrics" tab's chart of the article's downloads draws its line in
its top left corner, out of scale with the axes that span the whole
chart, whether the tab is pressed or opened by its address; the monthly
figures cannot be read from it.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a63</sup>

<a id="a64"></a>
**A64 — "Cite this peer review" leads to "404 Not Found"** · 🐞 · user-visible.
A public review's "Cite this peer review: {DOI}" link opens a new tab on
the journal's "404 Not Found": it carries the bare DOI, which the
browser reads as an address inside the journal, not as the DOI's own
page.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a64</sup>

<a id="a65"></a>
**A65 — On an "Author's Original" article the "Comments" tab never appears** · 🐞 · user-visible · crash: script.
With public comments on, a reader opening an article whose version is an
"Author's Original" ("Author's Original 1.0") gets a page whose script
fails as it loads: the "Comments" tab, the comments and the form to add
one do not show, so nobody can read or leave a comment there. The
journal's other articles show the tab.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a65</sup>

<a id="a66"></a>
**A66 — An earlier version's "PDF" and "HTML" open the current version's article page** · 🐞 · user-visible.
With two published versions, the earlier version's page lists its
galleys under "Download", but pressing "PDF" or "HTML" there lands on
the current version's article page; the earlier version's galleys open
only when their own address is typed in. The Default Theme opens them
from that page.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a66</sup>

<a id="a67"></a>
**A67 — A category page's description for search engines carries formatting tags** · 🐞 · minor.
The description a category's page gives search engines and link
previews holds the category description's formatting tags as text
(`<p>…</p>`), so a search result or a shared link shows them. The
announcements page's description is plain text.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a67</sup>

<a id="a68"></a>
**A68 — Signed in, the "Submissions" box offers "Login" to make a submission** · 🐞 · minor.
A signed-in Reader, Author or Journal Manager reads "Login or view your
pending submissions." on "Submissions", where the Default Theme reads
"Make a new submission or view your pending submissions."; "Login"
opens "Make a Submission", so the link works but tells someone already
signed in to sign in.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a68</sup>

<a id="a69"></a>
**A69 — Signed out, the "Submissions" box's "Register" leads to "404 Not Found"** · 🐞 · user-visible.
A visitor who presses "Register" in "Login or Register to make a
submission." gets the bare "404 Not Found" page instead of registration;
the Default Theme's link opens registration.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a69</sup>

<a id="a70"></a>
**A70 — "Contact" shows phone numbers with no "Phone" label** · ❓ · minor.
Each contact's phone shows as a bare number ("+1 555 0100"), where the
Default Theme writes "Phone" before it.
Question: should the number carry its label? Lean: yes; a bare number
under a name reads as part of the address.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a70</sup>

<a id="a71"></a>
**A71 — With the spam check on, nobody can sign in or reset a password** · 🐞 · user-visible.
With ALTCHA on (it then guards Login and "Reset Password" as well as
registration), Eidos's Login page shows an empty gap where the check
belongs and refuses every "Login", the right password included, with
"You must complete the validation check used to prevent spam
submissions."; "Reset Password" is refused with "Unable to complete
password reset request because You must complete the validation check
used to prevent spam submissions.." and sends nothing. Nobody can sign
in through the journal's pages. The Default Theme runs the check.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a71</sup>

<a id="a72"></a>
**A72 — "Reset Password" offers no way back to Login** · 🐞 · minor.
Eidos's "Reset Password" page links only to "Create Account": a visitor
who opened it by mistake, or remembered the password, has no link back
to Login or the journal, and on a journal closed to registration the
page has no link at all. The Default Theme's page keeps the header's
menus.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a72</sup>

<a id="a73"></a>
**A73 — The activation page has an empty title, and "Completed" offers no way on** · 🐞 · minor.
The page an account's activation link opens has a panel with no title,
and the browser's tab reads "\| {journal}". After "Activate Account",
the "Completed" panel tells the new user to log in but offers no button
or link to Login or the journal.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a73</sup>

<a id="a74"></a>
**A74 — The site's "Recent Issues" names no journal** · ❓ · minor.
Ticked on the site's home page, "Recent Issues" mixes every journal's
issues and labels each by "Vol. {n} No. {n} ({year})" alone, so several
journals' first issues read "Vol. 1 No. 1 (2025)" one after another with
no way to tell them apart.
Question: should the site's blocks name the journal? Lean: yes.
Since: 2026-12-01 (new) · Basis: probe. <sup>f-a74</sup>

<a id="a75"></a>
**A75 — Screen readers announce the "Version history" list as "Share"** · 🐞 · minor.
On an article's page, pressing "Version history" in the "Version" block
opens the list of published versions in a window that a screen reader
announces as "Share", the "Share" button's name, in place of "Version
history". A screen-reader user is told the share options have opened
and then hears a list of versions.
Since: 2026-12-01 (new) · Basis: test run. <sup>f-a75</sup>

<a id="a76"></a>
**A76 — An article's page opened during any journal's "Theme" save comes back empty** · 🐞 · user-visible · crash: server.
A reader opens an article's page of a journal on Eidos at the moment
whoever opens the Settings pages of any journal on the install, this
one or another, presses "Save" on the "Theme" tab. The page fails with
a server error and the browser shows an empty page; loading it again
shows the article. By the code, any "Save" there does it, a change or
none, and so do a save of the site's own "Theme" tab and
Administration's "Delete Template Cache".
Since: 2026-12-01 (new) · Basis: test run + code. <sup>f-a76</sup>

<a id="a77"></a>
**A77 — A click on the person icon or "About" after the pointer rests on it closes the drop-down** · ❓ · minor.
In a wide window the person icon's drop-down, and a primary-menu
item's sub-items, open a moment after the pointer comes to rest on
them. A visitor who points at the icon and clicks a third of a second
or more later sees the drop-down open and close at once; a second
click opens it. A click right after the pointer arrives, and Enter
pressed on the person icon, leave it open.
Question: should a click on a drop-down the pointer has just opened
close it? Lean: no; a visitor clicks what they want opened, and most
clicks come later than a third of a second after the pointer arrives.
Since: 2026-12-01 (new) · Basis: test run. <sup>f-a77</sup>

<a id="a78"></a>
**A78 — The header's drop-downs stand open while a page loads** · 🐞 · minor.
While a page is still loading, the person icon's drop-down ("Login or
Register" for a visitor) and every sub-menu of the primary menu, such
as "About"'s, stand open over the top of the page, where a visitor
expects them closed until opened; they close once the page has loaded.
On a slow connection a visitor sees the open menus cover the page's
top, then vanish.
Since: 2026-12-01 (new) · Basis: test run. <sup>f-a78</sup>

<a id="a79"></a>
**A79 — "Comments 2" opens on "There are no comments on this publication yet." until the comments arrive** · 🐞 · minor.
On an article with comments, a visitor who presses "Comments" before
the comments have arrived reads "There are no comments on this
publication yet." under a tab that reads "Comments 2", with "Sign in to
leave a comment" twice when signed out. A moment later the two comments
replace the message and the link shows once. On a slow connection the
visitor is told there is nothing to read where there is.
Since: 2026-12-01 (new) · Basis: test run. <sup>f-a79</sup>

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

<a id="fn-a"></a>
**a — the theme.** OJS `plugins/themes/eidos/` (`version.xml`: type
`plugins.themes`, lazy-load, class `EidosTheme`, release 1.0.0.0;
`plugins.themes.eidos.name` "Eidos", `.description` "An official theme
from PKP that is highly configurable."), brought by pkp/pkp-lib#13242
(merged 2026-12-01: pkp-lib `7c9ea6c85a` #13260, ojs `7e31b4ebe5` #5784,
ui-library `b2cc4e3c` #972, crossref-ojs `2eacd68` #107). `EidosTheme`
extends `ThemePlugin` and implements `HasHomepageBlocks` and
`HasMetadataBlocks`; `init()` adds the options (`classes/Options.php`),
the inline colour variables, the Vite assets (`src/main.js` for
`frontend`, `src/system.js` for `system`) and the menu areas `primary`,
`user`, `homepage`, `policy`, and hooks `TemplateManager::display`
(`addTemplateData()`). Its Blade pages override the core `.tpl` pages of
the same path through `ThemePlugin::_overridePluginTemplates()` on
`View::resolveName`. A reset OJS test install has no `enabled` row for
`eidostheme` (U10 note k, 2026-12-02). OMP `03a77bb10` and OPS
`01973ea325` ship `plugins/themes/default` alone; both carry
`classes/view/HomepageBlocksRegistry.php` and
`MetadataBlocksRegistry.php`. Code read 2026-12-03 at OJS `0ff61c9564`
(lib/pkp `1ea917f586`). Live-probed 2026-12-03 (two runs each; Purpose,
Rule 1, Settings bullet 1): on a new OJS journal "Eidos" sits unticked
under "Theme Plugins" with its description and the "Theme" list offers
"Default Theme" alone; ticked ("The plugin "Eidos" has been enabled."),
the list offers both and a visitor's home page keeps the Default Theme's
style sheets. OMP and OPS, `publicknowledge` and the site, as `admin`:
"Default Theme" alone on each Plugins list and in each "Theme" list.

<a id="fn-b"></a>
**b — who.** Settings access: U07's anchor `settings-access`
(`ROLE_ID_MANAGER` of a group with `permitSettings`, and
`ROLE_ID_SITE_ADMIN`). The theme is saved by
`PUT api/v1/contexts/{id}/theme` (`PKPContextController::editTheme()`),
the site's by `PUT index/api/v1/site/theme`. The PR review drove the
pages signed out, as a Reader and as the Journal Manager (2026-10-14, at
the PR heads, not re-checked at the merged code). Live-probed 2026-12-03
(two runs each; Actors rows 1–4, Rule 2a): the Journal Manager, an
Editor, a Production Editor and `admin` each ticked, chose and saved
Eidos ("Saved", kept on reload); a Section Editor and a Reader opening
Settings › Website get "The current role does not have access to this
operation.". The Settings Wizard of a journal on Eidos, with Eidos
unticked on the site's list, offered "Default Theme" alone with nothing
chosen and its "Save" posted `themePluginPath=eidos`; with Eidos ticked
on the site's list it offered "Eidos" with the site tab's fields. Signed
out, a journal requiring sign-in and a disabled journal open Eidos's
Login panel; the Journal Manager of a journal on Eidos finds no "Edit"
on "About the Journal", "Contact", "Submissions", "Editorial History"
and "Editorial Masthead". The tab's save is
`POST …/api/v1/contexts/{id}/theme` with `X-Http-Method-Override: PUT`.

<a id="fn-c"></a>
**c — the options.** `Options::addOptions()` adds, in this order:
`header` (`HEADER_DEFAULT|BOXED|LINE`), `homepageImagePosition` (journal
only; `above|behind|below|none`), `tagline` (multilingual, no default),
`siteWidth` (`full|fixed`), `issueToc` (journal only;
`galleys|covers|none`), `issueArchives` (journal only;
`default|covers|list`), `homepageBlocks` (orderable checkboxes,
`HOMEPAGE_BLOCKS_DEFAULT`), `howToSubmitTitle|Text|Action` (journal
only), `latestArticlesTitle|Description`,
`searchBlockTitle|Description`, `browseByCategoryTitle|Description`,
`highlightArticleMetadata` and `sidebarArticleMetadata` (journal only),
`shareOptions`, the three font selects (only when `getEnabledFonts()`
returns fonts from the `googlefontsplugin` settings, a plugin not in
OJS's tree), `colorMode` and the colours with their `showWhen`. Defaults
of the text options are locale strings stored under the primary locale
only: `navigation.submissions`,
`plugins.themes.eidos.option.howToSubmitText.default`,
`…howToSubmitAction.default`, `submissions.published.latest`,
`submissions.published.latest.description` (`.site` at site level),
`submissions.search.findArticle`,
`submissions.search.searchArchiveCount`, `submissions.browseByCategory`,
`submissions.browseByCategory.description`. Labels and help:
`plugins/themes/eidos/locale/en/locale.po`
(`plugins.themes.eidos.option.*`), with the typos ("on on", "will as
wide", "will centered", "descripion") as shipped. `PKPThemeForm` runs
every enabled theme's `init()` to collect `themeFields`; ui-library's
theme form swaps them on a new choice. No option is validated on save
(`ThemePlugin::saveOption()`). Choosing the theme and saving its options
writes `plugin_settings` rows and the context's `themePluginPath`;
nothing is mailed or logged. Live-probed 2026-12-03 (two runs each;
Fields, Rules 2 and 4, Settings bullets 2–5, 9, 11): every label, help
text, choice, default and the order as the table gives them, the typos
included; the fields swap on the choice, "Save" shows "Saved" and a
reload keeps them; a 600-character "Tagline" and an emptied "How to
Submit - Title" saved, and "not a colour" in a colour box went back to
the colour with no message; the two description boxes hold the link
markup as typed; "Default Theme" chosen again shows its fields as
before; after the save a visitor's home and article pages are drawn by
Eidos while the Dashboard, Settings and a workflow keep their style
sheets. Choosing another theme ("Default Theme" to "Eidos" or back) also
rewrites the journal's stored ORCID client secret (`orcidClientSecret`,
a new stored value of the same length); saving the same theme again
rewrites nothing. Live-probed 2026-12-03 (two runs; Side effects): after
"Eidos" was chosen and saved and "Fixed Width" saved, and six pages read
as a visitor, no email reached the journal's five users or `admin`, no
notification or email-log or event-log row was written, and only
Eidos's own settings, `themePluginPath` and `orcidClientSecret` changed.

<a id="fn-d"></a>
**d — the block lists.** `PKPTemplateManager` holds a
`HomepageBlocksRegistry` and a `MetadataBlocksRegistry` (lib/pkp
`classes/view/`, OJS `classes/view/` subclasses). `registerAll()` adds
the defaults (lib/pkp: `homepage-blocks.announcement` "Latest
Announcement", `.highlights` "Highlights"; OJS: `.issue-summary`
"Current Issue (Summary)", `.latest-articles`,
`.latest-articles-by-category`, `.search`, `.categories`,
`.recent-issues`; metadata: `date-published`, `version`,
`date-submitted`, `cover-image`, `doi`, `keywords`, `categories`,
`data-availability`, `funding-statement`, `license`, `peer-review`, then
OJS `pages`, `issue`, `section`, `article-number`), then one `pubid`
block per enabled `pubIds` plugin, then every non-theme plugin
implementing the interface (CrossrefPlugin's `crossmark`, only with its
`crossmark` setting), then the active theme's (`getActiveTheme()` reads
the context's `themePluginPath`): Eidos's `how-to-submit` ("How to
Submit", journal only), `about` (`…aboutContext` "About the Journal with
Homepage Menu", `…aboutSite` at site), `issue-toc`
(`manager.homepageBlocks.issueToc`, journal only), `contexts` ("List of
Journals", site only) and the metadata block `metrics`. A block with
`forSite: false` is not registered at site level and `forContext: false`
not in a journal. The option lists are built from `get()` inside
`Options::addHomepageBlockOption()` and the two metadata options, so
while the journal's saved theme is the Default Theme Eidos's own blocks
are not in them (Rule 3). Defaults: `HOMEPAGE_BLOCKS_DEFAULT`
(announcement, about, how-to-submit, issue-toc),
`ARTICLE_HIGHLIGHT_METADATA_DEFAULT` (doi),
`ARTICLE_SIDEBAR_METADATA_DEFAULT` (version, date-published,
date-submitted, peer-review). `EidosTheme::getBlocks()` returns the
registered blocks in the saved option's order, dropping ids not
registered. ui-library's `FieldOptions` orders an orderable list's boxes
by the saved value when the tab loads, the unticked ones last, so the
lists show the ticked blocks first (Rules 13, 31). No plugin in OJS's
tree implements `HasHomepageBlocks`, so no plugin's own home page block
could be seen. Live-probed 2026-12-03 (two runs each; Rules 3, 13, 31;
Settings bullets 8, 10): the lists as Rules 3 and 13 give them on five
journals; a re-ticked "About the Journal with Homepage Menu" came last
on the home page; the metadata lists show their ticked boxes first, and
"URN" before "Metrics" with the URN plugin on.

<a id="fn-e"></a>
**e — the header.** `components/header/desktop.blade`,
`desktop-pubids.blade` (`journal.issn` "ISSN",
`metadata.property.displayName.eissn` "eISSN", `manager.dois.title`
"DOIs" with the context's DOI prefix), `utility-menu.blade` (a reka-ui
navigation menu: `common.search` link, the account trigger
`plugins.themes.eidos.account`), `user-options.blade` (locales from
`EidosTheme::getLocales()`, links to `user/setLocale/{locale}`;
`plugins.themes.eidos.loginOrRegister`; `header/logged-in-as.blade`,
`plugins.themes.eidos.loggedInAs` and `user.logOut`, to
`login/signOutAsUser` while impersonating), `mobile.blade` (below the
1200 px breakpoint of `src/css/components/header/*.css`; the button's
label key `plugins.themes.eidos.menu` is in no locale file). The tagline
shows only with `$displayPageHeaderLogo` and `header` in
`default|boxed`. The "Above Header" image is printed for `header`
`default`, and for `boxed` inside its own branch; `line` has no `above`
branch. The logo `<img>` has no `alt` (desktop) or reads the unset key
`alt` (mobile; the stored key is `altText`). Live-probed 2026-12-03 (two
runs each; Rules 6–9, Settings bullet 14): at 1280 px each layout as
Rule 6 gives it, with "ISSN 0378-5955", "eISSN 2049-3630" and "DOIs
10.1234" on "Default" and "Boxed Layout"; "About" opening its sub-items
on hover; the tagline beside the logo on "Default" and "Boxed Layout"
alone, never without a logo; each "Homepage Image Position" as Rule 8
gives it on the home and article pages; signed out the drop-down reads
"English", "français" and "Login or Register", signed in "Logged in as
{username}", "Logout" and the user menu; "français" reloads the page at
`/fr_CA`; at 390 px the menu button's panel holds "Search", the menu,
the account part and "Close".

<a id="fn-f"></a>
**f — the footer.** `components/footer/index.blade`: `$pageFooter`, else
the context's description, inside a `data-reveal` (30) box; the ISSNs;
the `policy` menu, else links to `about/privacy`
(`plugins.themes.eidos.privacyPolicy` "Privacy Policy"; at site level
only with a site privacy statement) and `about/contact` (journal only);
the `primary` and `user` menus; then `@callHook` of
`Templates::Common::Sidebar` (the sidebar blocks). `footer/btm.blade`:
`plugins.themes.eidos.usesOjs` with links to
`https://pkp.sfu.ca/software/ojs` and `https://pkp.sfu.ca`, the OJS mark
linked to the first. No template links to
`about/aboutThisPublishingSystem`. Live-probed 2026-12-03 (two runs
each; Rule 12, Settings bullets 15–16): the footer in Rule 12's order on
the home and article pages, "Privacy Policy" to the Privacy Statement
page and "Contact" to `about/contact`, the last line's links to
`https://pkp.sfu.ca/software/ojs` and `https://pkp.sfu.ca`; a "Page
Footer" replaces the summary.

<a id="fn-g"></a>
**g — colours, width, fonts.** `Options::getCssVariables()` writes an
inline `body {…}` style (contexts `frontend`, `htmlGalley`): in
`default` mode from `primaryColor` and `accentColor` with
`ThemePlugin::isColourDark()`; a primary colour not darker than
`COLOR_PAGE_BACKGROUND` sets `--color-background: #ffffff`; in
`advanced` mode each variable from its own option. `siteWidth` and the
font options become body classes (`site-width-*`, `font-*`);
`components/header/default-fonts.blade` loads Noto Sans when
`usesCustomFonts()` is false. Live-probed 2026-12-03 (two runs each;
Rules 10–11, Settings bullets 12–13): "Primary Color" "#1E1E1E" gives
white text on the logo row, the footer and the blocks, with the
"Default" menu row on the page background; "#FFFFFF" turns the page
white; a light accent fills the buttons; at 2560 px "Full Width" gives a
2560 px header, "Fixed Width" 1792 px, centred; Noto Sans is the only
font, with no font field and no Google Fonts plugin on the install.

<a id="fn-h"></a>
**h — the home page.** OJS `IndexHandler::index()` loads
`homepageBlocks->load($journal)` (each block's loader assigns its data)
before `display()`; `EidosTheme::addTemplateData()` then assigns the
option texts over the loaders' (`latestPublicationsTitle`,
`…Description` with `{$url}` replaced by `issue/archive` (journal) or
`search` (site), `searchBlockDescription` with `{$count}` replaced,
`browseByCategory…`, `showArticleGalleysInToc`,
`showArticleCoversInToc`). `frontend/pages/indexJournal.blade` holds a
hidden `<h1>` and `<x-homepage-blocks />` alone;
`components/homepage-blocks/index.blade` renders
`getBlocks($homepageBlocks, 'homepageBlocks')` as dynamic components.
The current issue is set by `IssueHandler::setupIssueTemplate()` only
when `journalContentOrganization` (an option Eidos lacks, so
`JournalContentOption::default()`) includes the issue, which it does on
a journal with an issue. Live-probed 2026-12-03 (two runs each; Rule
14): the ticked blocks in the list's order after a reorder, the page
holding a hidden heading and the blocks alone; on an empty journal with
every block ticked only "Search", "How to Submit" and the About block
show.

<a id="fn-i"></a>
**i — the blocks.** Eidos `components/homepage-blocks/about.blade`
(`additionalHomeContent`, else `description`; the `homepage` menu; the
homepage image only when `homepageImagePosition` is `none`),
`how-to-submit.blade` (`{$journalName}` replaced; button to
`about/submissions`), `issue-toc.blade` (`components/issue-toc`, heading
level 3); OJS `templates/components/homepage-blocks/`:
`issue-summary.blade` (`components/issue-summary.blade`,
`manager.homepageBlocks.issueSmmary.viewLatest` "View Latest Issue",
`journal.viewAllIssues`), `latest-articles.blade` (nine,
`filterByLatestPublished`), `latest-articles-by-category.blade`
(top-level categories, three each, `catalog.category.noItems`,
`submissions.browseByCategory.viewCategory`), `search.blade`,
`categories.blade` (`maxCategoriesAsBlocks` 9), `recent-issues.blade`
(ten, `common.slide.prev|next`); lib/pkp
`homepage-blocks/announcement.blade` (`$announcements[0]` only) and
`highlights.blade`. The search count rule is the loader's (`$count - 1`
under 10, else floored to its leading digit). The fade
(`issue-summary.css`, `:after` at `top: 100%`) and the highlight's
`object-fit: cover` are the PR review's readings (A17, A18).
`HomepageBlocksRegistry::load()` runs every registered block's loader,
and the "Latest Publications" loader assigns `sections`, which
`article-summary` then prints as a section label in the table of
contents block (Rule 17). `homepage-blocks/announcement.css` hides
`.announcement-summary-desc` (Rule 21). Live-probed 2026-12-03 (two runs
each; Rules 15–21, Settings bullets 9, 21): the About block with the
summary, then "Additional Content", then a "homepage" menu, and the
homepage image beside its text with "Don't show…"; "How to Submit" with
the journal's name in place and its button opening "Submissions"; both
current-issue blocks, their links and nothing on a journal with no
issue; "Latest Publications" as Rule 18 (f-a58); the category cards and
lists; the "Search" sentence for 0 to 35 articles and Enter opening the
search page; "Recent Issues" with ten of eleven issues, newest first;
"Latest Announcement" with title, date and "Read More" alone; the
highlights' slider and its arrows at 390, 1280 and 1440 px. "Recent
Issues" is a Swiper with `slidesPerView: 'auto'`
(`plugins/themes/eidos/src/js/swiper.js`), whose overflow check marks the
arrows and dots `swiper-button-lock` and hides them while every slide
fits. From 1200 px wide, `recent-issues.css` hides the dots
(`.swiper-pagination` `display: none`) and turns a disabled arrow
(`swiper-button-disabled`, the first slide's "Previous slide") to
`opacity: 0`, so that arrow stays in the page, invisible. Test run
2026-12-03 (Rule 20), confirmed on a second run: at 1280 px with two
issues, the list holding the slides "1 / 2" and "2 / 2" and no
"Previous slide" or "Next slide" a reader can reach. Live-probed
2026-12-03 (two runs; Rule 20) at 1280 px with eleven issues: ten
slides, newest first, a little over five covers in view, "Next slide"
at the row's right, no "Previous slide" or dots on screen, and "Next
slide" pressed moving the row.

<a id="fn-j"></a>
**j — issues.** OJS `IssueHandler` with Eidos
`frontend/pages/issue.blade` (`current.noCurrentIssue`,
`current.noCurrentIssueDesc`) and `components/issue-toc.blade` (cover,
identification, `$issueGalleys`, a loop over `$pubIdPlugins`, which the
handler no longer assigns, so no DOI line; `submissions.published`;
description in a `reveal` with `common.readMore`);
`components/article-summary.blade` (title, `getAuthorString(true)`
whatever the section's `hideAuthor`, no pages);
`frontend/pages/issueArchive.blade` (`plugins.themes.eidos.allIssues`,
`…issues.showing`, `issue.viewIssue`,
`components/pagination-custom.blade` with `common.back` and
`help.next`). The full-issue galley: `PdfJsViewerPlugin`'s issue
callback assigns no `$publication` or `$galleyPublication`, which
Eidos's `templates/plugins/generic/pdfJsViewer/templates/display.blade`
reads; the plugin logs "failed to handle the hook
IssueHandler::view::galley" and the file is served for download.
Live-probed 2026-12-03 (two runs each; Rules 22–27, Settings bullets
6–7): the issue page with the full-issue galley as a button under the
heading, a long description cut at 240 px with "Read More" and a
one-line one whole; on the issue page, the home page's block, a category
and the search results every article with title and authors and no
pages, the search results with "Download" under every "Issue Table of
Contents" choice; "No Current Issue" on a journal with none; the
archive's 27 issues on two pages of 25; each "Issue Archives" and "Issue
Table of Contents" choice as Rules 26–27 give them, one galley's
"Download" opening the viewer and two galleys' opening a list. Every page
with an issue's contents logs "Undefined variable $pubIdPlugins" and
"foreach() argument must be of type array|object, null given", and every
galley link "Undefined variable $labelledBy", the page answering 200
with nothing wrong on screen (same runs). The full-issue button's text
is `getGalleyLabel()`, its `aria-label` `submission.representationOfTitle`
with the issue's identification. Test run 2026-12-03 (Rule 22; scenario
4), confirmed on a second run: the full-issue galley labelled "PDF"
showing as the button "PDF", named "PDF of Vol. 1 No. 2 (2025)" for a
screen reader, no "Full Issue PDF" on the page.

<a id="fn-k"></a>
**k — the article page.** OJS `ArticleHandler::view()` with Eidos
`frontend/pages/article.blade`:
`components/article/notice-preview.blade` (`submission.viewingPreview`,
unpublished `status`), `notice-outdated.blade`
(`submission.outdatedVersion`, when the shown publication is not the
current one), `header.blade` (authors, ORCID via
`components/orcid-link.blade`, `?section=article#authors`),
`sidebar.blade` (`components/article/download.blade`, the Cite button
with `PkpCiteBody` when the citation plugin assigned `$citation`,
`components/share-links.blade`), `highlighted-metadata.blade`,
`tabs.blade`. `components/galley-link.blade` reads the price from
`$galleyContext`, never assigned, and would read `purchaseIssueFee`.
Live-probed 2026-12-03 (two runs each; Rules 28–30, Settings bullet 11):
the authors with a solid and an outline ORCID icon, "View author roles
and details" opening `?section=article#authors`; an earlier version's
notice with its own date; "Download" as a link for one galley and a list
("PDF", "HTML"; "PDF", "Data"; "PDF", "JATS XML") for more; "Cite" with
APA and a "Selected format" list from ABNT to Vancouver, absent with the
citation plugin off; "Share" in the field's order, each service in a new
tab, "Email" a new email, "Copy to clipboard" reading "Copied".

<a id="fn-l"></a>
**l — metadata blocks.** lib/pkp
`templates/components/metadata-blocks/*.blade` (each wrapped in `@if` on
its value; `version.blade` heading `admin.version` "Version" and the
`admin.versionHistory` drop-down; `date-published.blade`
`announcement.posted` "Posted" for a version stage other than version of
record; `keywords.blade` heading `article.subject` "Keywords";
`peer-review.blade` heading `manager.reviewerRecommendations`, gated on
the context's `defaultReviewPublicVisibility`); OJS
`templates/components/metadata-blocks/` (`pages`, `issue`, `section`,
`article-number`); Eidos `components/metadata-blocks/metrics.blade`
(`@if (!$metricsViews || !$metricsDownloads)`,
`plugins.themes.eidos.metricsText`; the loader in
`classes/MetadataBlocks.php` sums `metricsByType` but `abstract`).
Live-probed 2026-12-03 (two runs each; Rules 31–32, Settings bullets 10,
24): the boxes as Rule 31 gives them; "Version" with "Version history"
and "Reviewer Recommendations" headings; "Keywords" only on an article
with keywords; the highlighted blocks one per line under the authors,
after the sidebar's at 390 px; the sidebar's in their saved order under
"Download", "Cite" and "Share".

<a id="fn-m"></a>
**m — the tabs.** `components/article/tabs.blade`: `article`;
`peer-review` when `defaultReviewPublicVisibility`; `comments` when
`$enablePublicComments` (count `allCommentsCount`); `metrics` always;
`metadata`. A reka-ui tab root named `section` with `scrollTo`. Tab
bodies: `tab-article.blade` (`submission.files.amendmentNotice`,
`article.abstract`, `submission.plainLanguageSummary`,
`submission.citations` with `plugins.themes.eidos.viewAllReferences`,
`plugins.themes.eidos.authorDetails` and
`components/author-detail.blade`, which prints CRediT roles and no
`getLocalizedContributorRoleNames()`; no funders anywhere),
`tab-metadata.blade` (every registered block), `tab-metrics.blade`
(`pkp-usage-chart`, `ThemePlugin::getUsageStatsChartData()`),
`tab-comments.blade` (`pkp-comments-section`, login URL rewritten to
`?section=comments#add-comment`), `tab-peer-review.blade` with
`peer-review-header.blade` and `peer-review-content.blade` (data from
`OpenReviewComponent`: `SubmissionPeerReviewResource` exposes accepted,
publicly visible, editor-confirmed reviews and drops rounds without one;
the row title is `reviewerRecommendationDisplayText`; the author
response row's subtitle uses the loop's last `$review['dateCompleted']`;
the by-reviewer grouping keys on `reviewerId`). The comment date:
ui-library
`src/frontend/components/PkpCommentsSection/usePkpCommentsStore.js`
compares `getTime() - dateTime.toTimeString()` (NaN) with 605800000.
`SubmissionPeerReviewResource` lists a review whose request was made
public whatever its review type, so anonymous ones are listed too (Rule
36). Live-probed 2026-12-03 (two runs each; Rules 33–36, Settings
bullets 19–20): the tabs for a visitor, a Reader and the Journal Manager
with each setting off and on; "Comments 4" only on an article with
comments; the address's `?section=metadata` reopening "Metadata"; at 390
px five icons and "Expand" listing all five; the "Article" tab in Rule
34's order, "View all references" only at 390 px for eight short
references; "Metadata" with every block the article has a value for; the
"Peer Review" tab on an article with two rounds, open and anonymous
reviews, an author response and review DOIs, every row headed by a
recommendation. No confirmed public review without a recommendation was
reached, so Rule 36 names no other heading for a row.

<a id="fn-n"></a>
**n — the viewers.** Eidos `templates/plugins/generic/pdfJsViewer/templates/display.blade`
and `…/htmlArticleGalley/templates/display.blade` over
`components/layout/galley.blade` (back link
`plugins.themes.eidos.backToTitle`, `common.download` for the PDF). Both
pass `notice` as `!$isLatestPublication ? '' : outdatedVersion`, the
inverse of the article page. On an earlier version's page Eidos's galley
links read `article/view/{id}/{galleyId}`, without the Default Theme's
`/version/{publicationId}/`, and answer 302 to the current article page
(A66). Live-probed 2026-12-03 (two runs; Rule 38): a second version made
with "Create New Version" and published; each galley's bar (the back
arrow, read "Back to {title}", opening the article; the title; "Download"
for the PDF alone, downloading the file), then the file; the notices as
Rule 38 gives them.

<a id="fn-o"></a>
**o — search and categories.** lib/pkp `SearchHandler` and
`PKPCatalogHandler` assign `$results` (a paginator); Eidos
`frontend/pages/search.blade` (`plugins.themes.eidos.search.*`,
`search.searchResults`, skip links) and `components/search-form.blade`
(the hidden label prints the literal `{$label}`; `search.advancedFilters`,
`search.dateFrom` "Published After", `search.dateTo` "Published Before"
through lib/pkp `components/date-select.blade`, `search.searchAgain`;
hooks `Templates::Search::SearchResults::AdditionalFilters` and
`::PreResults`; no `searchableContexts` filter);
`frontend/pages/catalogCategory.blade` (the parent link's `aria-label`
key `plugins.themes.individualizeTheme.backToTitle` is in no locale
file; `catalog.category.subcategories`, `plugins.themes.eidos.category.showing`,
`catalog.category.noItems`, `…category.browseFullArchive`). The
category page's `<meta name="description">` is the stored description
with its tags (A67). Live-probed 2026-12-03 (two runs each; Rules
39–40): the search page with no words, with results over two pages and
with none, its tab title, its form and the box's hidden label; a
category with a description, a picture and a sub-category, the
sub-category and an empty category, top to bottom.

<a id="fn-p"></a>
**p — announcements.** Eidos `frontend/pages/announcements.blade` (the
empty notice prints `plugins.themes.individualizeTheme.announcements.none`,
in no locale file; lib/pkp `components/announcement-summary.blade`) and
`announcement.blade` (title and `description` or `descriptionShort`, no
date). Live-probed 2026-12-03 (two runs; Rule 41): the list under the
introduction with each announcement's title, date, short description and
"Read More"; an announcement's page with no date; the raw key with
announcements on and none.

<a id="fn-q"></a>
**q — About pages.** Eidos `frontend/pages/about.blade`,
`privacy.blade`, `navigationMenuItemViewContent.blade`,
`submissions.blade` (`author.submit.notAccepting`,
`about.onlineSubmissions.*`, `about.authorGuidelines`,
`about.submissionPreparationChecklist`, `about.copyrightNotice`,
`about.privacyStatement`) and `contact.blade` (`common.mailingAddress`,
`about.contact.principalContact`, `about.contact.supportContact`; the
affiliation line opens `{!!` and closes `}}`, so Blade prints it as
text), all over `components/layout/basic.blade`. No template prints the
core `goToEditPage` "Edit" link. Live-probed 2026-12-03 (two runs each;
Rules 42–44, Actors row 4): "About the Journal", "Privacy Statement" and
a custom page, signed out and as a Reader; "Submissions" signed out, as
a Reader, an Author and the Journal Manager, with "Disable Submissions"
on (the one line at every level) and with every section limited to
editors (the one line for a visitor and an Author, the whole page for a
Section Editor and the Journal Manager); "Contact" with every field of
Settings › Journal › "Contact" set, which has no title field; no "Edit"
for the Journal Manager on any Eidos page, and "Edit" on the
"Information" pages, which Eidos does not draw.

<a id="fn-r"></a>
**r — masthead and history.** lib/pkp `AboutContextHandler::editorialMasthead()`
(`dateStart` a year, `reviewers`, `previousYear`, `orcidIcon`) and
`editorialHistory()` (each person
`['user', 'services' => [[dateStart, dateEnd], …]]`). Eidos `frontend/pages/editorialMasthead.blade` (the
reviewer's iD read as `getData('orcid')->getData('orcid')`, a method
call on a string, when the reviewer has an iD and an access token),
`editorialHistory.blade` (reads `dateStart` and `dateEnd` the handler
does not give), `components/masthead-user.blade` 
(`$orcid = 'https://orcid.org/123454646'` overrides the prop; callers pass
`hasVerifiedOrcid="…"` unbound, a non-empty string; reviewers pass none,
so their icon is the unauthenticated one, from an unassigned
`$orcidUnauthenticatedIcon`, which leaves the link empty),
`plugins.themes.eidos.fromUntilCurrent`. "Editorial History" logs
`Undefined array key "dateStart"` and `"dateEnd"` on each load, the page
answering 200. Live-probed 2026-12-03 (two runs; Rules 45–46): "Journal
editor" with "(2024 – current)" and an affiliation, "View the full
editorial history." opening "Editorial History", "Peer Reviewers in
Previous Year" with the listing on and gone with it off; "Editorial
History" with its intro, the former member, "Details" and the text.

<a id="fn-s"></a>
**s — panels.** Eidos `components/system/layout.blade` (no header or
footer; `system` style context) for `frontend/pages/userLogin.blade`
(`plugins.themes.eidos.loginTo`, `user.usernameOrEmail`,
`user.login.forgotPassword`, `user.login.rememberUsernameAndPassword`,
reCAPTCHA and ALTCHA blocks, `plugins.themes.eidos.createAccount`; the
`source` is written to a misspelt `$registerUrlParms`, so the link never
carries it), `userLostPassword.blade` (the same misspelling),
`userRegister.blade` (no captcha, no ORCID include, no form-level error
list; no site consent box `privacyConsent[0]`, which
`RegistrationForm::validate()` requires at the site level whenever the
site has a `privacyStatement`), `userRegisterComplete.blade`,
`userConfirmActivation.blade` and `system-message.blade`
(`PKPTemplateManager::displaySystemMessage()`; `{{ $message }}` escapes
the text, where the core `system-message.tpl` prints it through
`strip_unsafe_html`). `RegistrationForm` adds the ReCaptcha and Altcha
validators from `[captcha]`; the test installs run ALTCHA only on the
validation-variant server (`basePort + 90`). Live-probed 2026-12-03 (two
runs each; Fields "The registration form", Rule 50's reviewer boxes):
the fields as listed, "* Required" on all but "Family Name", then the
reviewing part and "Privacy Options"; with two reviewer roles open the
boxes read "Yes, request the Reviewer role." and "Yes, request the
{role} role." for the second, which gives that role. "Reviewing
interests" is hidden by Eidos's `src/js/system/register.js`
(`initReviewerInterests()`) while no `reviewerGroup` box is ticked. Test
run 2026-12-03 (Rule 50; scenario 9), confirmed on a second run: the
form reading "…review submissions to this journal. Privacy Options…"
with no "Reviewing interests", which showed under the box once it was
ticked. The spam check:
`FormValidatorAltcha::addAltchaJavascript()` adds the widget's script
with `addHeader('altcha', …)` in the default `frontend` context, and
`components/system/layout.blade` loads
`@loadHeader(['context' => 'system'])` alone, so no panel ever shows
the check (A42, A71); with
ALTCHA on, `altcha_on_register`, `altcha_on_login` and
`altcha_on_lost_password` are on by default. Every panel logs "Undefined
variable" warnings for `$error`, `$recaptchaPublicKey`, `$altchaEnabled`
(Login, "Reset Password"), `$description` and `$head`
(`components/system/layout.blade`), the page answering 200 with nothing
wrong on screen. Live-probed 2026-12-03 (two runs each; Rules 47–53):
every panel 480 px wide on a grey background, with no header, menus or
footer; the journal's link under the title of Login and registration,
opening the home page; "⟵ Back to {journal}" ending the completion
panel; no journal link on "Reset Password", the activation page or a
message; the form the reset email opens and an activation link opened
again under the editorial header; Login's fields with "Keep me logged
in" unticked (the Default Theme's ticked) and "Invalid username/email
or password. Please try again." in red; "Reset Password" linking to
"Create Account" alone, and to nothing on a journal closed to
registration; the registration refusals under their fields; the
completion panel for a reviewer registrant ("View Submissions" opening
the review assignments) and a reader (none), and at the registration
address for a signed-in Journal Manager, Section Editor and Reviewer
(with it) and Author and Reader (without); the activation pages of A73;
the four message panels of Rule 53. On the validation-variant server
(ALTCHA on): registration, Login and "Reset Password" on Eidos as Rules
48, 49 and 51 give them, while the Default Theme's pages on the same
server run the check and go through.

<a id="fn-s1"></a>
**s1 — scenario setup.** Scenarios 1 to 10 each run on their own scratch
journals from `POST scenarios/context`, with throwaway `users[]`
(password: the username twice; `manager` in every journal a Journal
Manager acts on). A journal "on Eidos" is seeded with
`plugins: {eidostheme: {enabled: true}}` and `theme: 'eidos'`, plus
`themeOptions` for each option a given names; scenario 1's journal has
neither and is switched on screen. A journal's name is `context.name`,
its "Journal Summary" `context.description`. An Eidos journal's Login
page is Eidos's panel, so a test signs its accounts in through the
site's login (scenarios.md `theme`), except where a scenario signs in on
the panel (scenarios 6 and 9). Articles are scratch submissions from
`POST scenarios/submission` with `published: true` (and `issue`
`{volume, number, year}` where an issue holds them),
`galleys: [{label: 'PDF', file: 'article.pdf'}]` where a galley is
named; issues come from `issues[]` with `published: true`, the last
published one current. Images are the fixture `profile-image-400.png`.
The mail catcher is Mailpit at `MAILPIT_URL`, scoped by recipient. "390
px wide" is a 390 × 844 viewport; colours are read as the computed style
(#1A1A1A is `rgb(26, 26, 26)`). Per scenario: Scenario 1: the control
reads `publicknowledge` signed out (seed facts: "Eidos" unticked there).
Scenario 2: `issues` "Vol. 2 No. 1 (2024)" to "Vol. 2 No. 6 (2024)"
(`datePublished` 2024-01-15 to 2024-06-15, a month apart, listed first),
"Vol. 1 No. 1 (2025)" (`datePublished: '2025-01-15'`) and "Vol. 1 No. 2
(2025)" (`datePublished: '2025-06-15'`, a `description` of five
sentences, listed last so it is current);
"Storm Surges" into the second; "Tidal Patterns"
(`dateSubmitted: '2025-03-01'`, `categories: ['coasts']`) and "Coastal
Dunes" (`dateSubmitted: '2025-05-01'`) without `issue`;
`categories: [{path: 'coasts', title: 'Coasts', description: 'Shores, bays and tides.'}, {path: 'deserts', title: 'Deserts', description: 'Dry lands.'}]`;
`highlights: [{title: 'Annual Report', description: 'Our year in numbers.', urlText: 'Read the Report', url: …}, {title: 'Call for Papers', description: 'Send us your work.', urlText: 'Submit Now', url: …}]`.
The category listing waits on queued jobs, so the test is in the serial
project and calls `runJobs()` after seeding. Scenario 3: `logo` and
`homepageImage` `{file: 'profile-image-400.png'}`,
`printIssn: '0378-5955'`, `onlineIssn: '2049-3630'`, `pageFooter`; the
second journal `themeOptions: {tagline: 'Research from dry lands'}` and
no logo. Scenario 4: `context.supportedLocales: ['en', 'fr_CA']`,
`itemsPerPage: 1`, `enableDois: true`, `doiPrefix: '10.1234'`,
`enabledDoiTypes: ['publication']`, `doiCreationTime: 'publication'`,
`plugins: {citationstylelanguageplugin: {enabled: true}}` (off on a
scratch journal, seed facts); "Vol. 1 No. 2 (2025)" with `coverImage`,
`description` and `galleys: [{label: 'PDF', file: 'article.pdf'}]`;
"Tidal Patterns" submitted by an `author` "Ana" "Ruiz" with
`author: {orcid: …, orcidIsVerified: true}`,
`contributors: [{givenName: 'Ben', familyName: 'Okafor', email: …}]`,
`keywords: ['tides', 'estuaries']`, `citationsRaw` of two lines and
`usage: [{daysAgo: 40, fileViews: [3]}, {daysAgo: 10, fileViews: [2]}]`.
Scenario 5: both issues with `coverImage`; "Tidal Patterns" with the
version's `coverImage` and `keywords: ['tides']`; "Storm Surges" with
`galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}]`.
Scenario 6: `enablePublicComments: true`; `users[]` `reader` "nreed"
("Nora" "Reed"); "Tidal Patterns" with `userComments` of two entries by
"nreed", `approved: true`; the second versions of "Storm Surges" and
"Coastal Dunes" made on screen with the workflow's "Create New Version"
(no key makes one, scenarios.md `galleys[]`), the first then published
there. Scenario 7: `enableAnnouncements: true`,
`announcementsIntroduction`, `numAnnouncementsHomepage: 1`,
`announcements: [{title, descriptionShort, description}]`;
`categories: [{path: 'coasts', title: 'Coasts', description: …, children: [{path: 'estuaries', title: 'Estuaries'}]}]`
and the version's `categories: ['coasts']` on the first article;
`themeOptions.homepageBlocks` the four defaults and "Browse by
Category". The search index and the category listing are written by
queued jobs: the serial project, `runJobs()` after seeding. Scenario 8:
`about`, `privacyStatement`, `mailingAddress`, `context.contactName` and
`contactEmail`, `contactPhone`, `supportName`, `supportEmail`,
`supportPhone`;
`sections: [{abbrev: 'ART', title: 'Articles', policy: 'Original research on coasts.'}]`;
`users[]` `editor` "Ada" "Lovelace" and, with
`roles: ['reader'], pastRoles: [{role: 'sectionEditor'}]`, "Ben"
"Carter", each with an `affiliation`, and `author` "Pia" "Moss"; the
custom page added on screen as `manager` (Settings › Website › Setup ›
"Navigation" › "Add Item", "Custom Page", path `reader-notes`;
scenarios.md "Field shapes not built yet"); the second journal with
`disableSubmissions: true` and its own `manager`. Scenario 9: `users[]`
`reader` "nreed" ("Nora" "Reed"); the typed addresses and usernames
carry the test's tag (`rosa.lind.<tag>@mail.test`, `rosalind<tag>`) so
that runs never collide. Scenario 10: the validation-variant server
(`variants.validation`, harness.md): the journal seeded with the Eidos
plugin enabled and no `theme`; "Lena" "Holm" registers through the
Default Theme's page there (Eidos's registration would be refused by
that server's spam check, A42), the activation email is read from
Mailpit, and `manager` then chooses "Eidos" on the Theme tab before the
link is opened. Scenario 11: `POST site` `title: 'Coastal Network'`, and
the site's Plugins and Theme changed on screen as `admin` (password
`admin`), no key setting them: the test is `@solo` in the serial project
and, in a `finally`, chooses "Default Theme" on the site's Theme tab,
unticks "Eidos" on the site's Plugins list and puts back `title: ""`
(scenarios.md "Facts a suite meets"). The site's home page is
`index.php/index`. Scenario 12: OMP and OPS `publicknowledge` as
`manager.maya` (the Press Manager, the Preprint Server Manager); the
control reads OJS `publicknowledge` as `manager.maya`; passwords as
`docs/process/users.md` gives them.

<a id="fn-t"></a>
**t — pages not drawn.** Core pages Eidos has no Blade for: lib/pkp
`frontend/pages/information.tpl`, `editorialMastheadDisabled.tpl`,
`orcidAbout.tpl`, `orcidVerify.tpl`; OJS `aboutThisPublishingSystem.tpl`,
`subscriptions.tpl`, `userSubscriptions.tpl`,
`purchaseIndividualSubscription.tpl`, `purchaseInstitutionalSubscription.tpl`;
plugin pages (Static Pages `content.tpl`, the manual payment form,
LOCKSS/CLOCKSS). They include the core `frontend/components/header.tpl`
and `footer.tpl`, which Eidos's style sheet does not style. Hooks Eidos
fires: `Templates::Search::SearchResults::AdditionalFilters`,
`::PreResults`, `Templates::Common::Sidebar`,
`Templates::Article::Details::Reference`; not fired:
`Templates::Article::Details` (CrossrefCitedBy, CSL markup, PFL,
Crossmark button), `Templates::Article::Footer::PageFooter`
(RecommendByAuthor, RecommendBySimilarity), `Templates::Article::Main`,
`Templates::Common::Footer::PageFooter`, `Templates::User::Login::*`,
`Templates::User::Register::*`, `Templates::Index::journal`,
`Templates::Issue::Issue::Article`. Live-probed 2026-12-03 (two runs;
Rule 54): on a journal on Eidos with a 400 × 400 logo, the static page,
"Information For Readers", "…Authors" and "…Librarians", "About Open
Journal Systems", ORCID's about and verify pages, the LOCKSS and CLOCKSS
manifests, "Editorial Masthead" with the masthead off, "Subscriptions",
"My Subscriptions", the two purchase pages and "Manual Fee Payment" each
answered 200 with the core markup under Eidos's two style sheets alone:
"Open Menu" first (pressed, nothing changed), the logo at full size, the
menu as a column of links, the content and the "Platform & workflow by
OJS / PKP" image at 300 × 195. With Crossref's "Cited by" ticked and its
credentials set, the Default Theme's article page carries "Cited by" and
the Eidos page nothing of it. "Recommend Articles by Author" and
"Recommend Similar Articles" showed on neither theme's article page (the
first fails on the Default Theme's page itself), so their absence under
Eidos could not be seen.

<a id="fn-u"></a>
**u — the site.** `EidosTheme::contextName(): string` returns
`getSite()->getLocalizedTitle()`, null while the site has no `title` row
(a fresh install, `POST site` `title: ""`), a TypeError inside
`addTemplateData()`. At site level `Options` skips the journal-only
options (fn-c) but keeps `browseByCategory…` and `shareOptions`; the
site registers no `categories` block and has no article page. The
`contexts` block (`components/homepage-blocks/contexts.blade`) passes
`url` to `plugins.themes.eidos.option.homepageBlocks.contexts.desc`,
whose string holds `{{ $searchUrl }}`, so the link's `href` is that text.
The site's default `homepageBlocks` is the journal default, of which
only `announcement` and `about` are registered at site level. With no
site name, the site's search page answers 500 too, logging either the
`contextName()` TypeError or "count(): Argument #1 ($value) must be of
type Countable|array, null given" in `components/header/user-options.blade`;
the home page's log adds "Value of type null is not callable" in
`homepage-blocks/index.blade`. With Eidos only ticked on the site's
Plugins list, not chosen, the site's administration pages already log
"Plugin APP\plugins\themes\eidos\EidosTheme failed to handle the hook
TemplateManager::display" (the same TypeError) and open normally.
Live-probed 2026-12-03 (two runs each; Rules 55–57, Actors row 3): as
`admin`, "Eidos" ticked on the site's Plugins list, chosen under the
site's "Theme" and saved ("Saved"); with no site name the home and
search pages 500, Login and Register 200; with a "Site Name" saved the
home page, Login and Register drawn by Eidos; the site's "Homepage
Blocks", chosen and still unsaved and just after "Save", with
"Latest Announcement" ticked, then "Highlights", "Latest Publications",
"Search" and "Recent Issues" alone; the tab reopened, with "Latest
Announcement" and "About the Site with Homepage Menu" ticked, then
"Highlights", "Latest Publications", "Search", "Recent Issues" and
"List of Journals"; with every block ticked, "Recent
Issues" listing "Vol. 1 No. 1 (2025)" again and again and "Search"
reading "Search our archive of more than 200 articles."; the site's tab
as Rule 57 gives it, "Browse By Category - Title" and "Social Share
Options" changed and saved with nothing changing on the site's pages.

<a id="fn-v"></a>
**v — other screens' settings.** Logo, homepage image, page footer,
sidebar, additional content: U10 Fields; `printIssn`, `onlineIssn`,
`description` (Settings › Journal › "Masthead"); DOI prefix (Settings ›
Distribution › "DOIs"); menu areas (U08);
`defaultReviewPublicVisibility` ("Publicly Show Reviewer Comments",
lib/pkp `PKPReviewSetupForm`); `enablePublicComments`;
`enableAnnouncements` and `numAnnouncementsHomepage`
(`PKPIndexHandler::_setupAnnouncements()`); `publishingMode`;
`[captcha]` in `config.inc.php`; the site's `privacyStatement`; the
Crossref plugin's `crossmark` setting. Live-probed
2026-12-03 (two runs each; Settings bullets 14–16, 18–21, 24): a new
journal's logo, homepage image, page footer, additional content and
summary are empty and no "Sidebar" block is ticked; with Eidos chosen, a
menu's "Active Theme Navigation Areas" offers "primary", "user",
"homepage" and "policy" ("primary" and "user" alone on the Default
Theme); "Publicly Show Reviewer Comments" off removes the "Peer Review"
tab and block, on adds them; "Enable Public Comments" adds "Comments";
announcements are off with no number on a new journal; the Crossref
plugin's `crossmark` setting stored on adds no block (Rule 31).
Live-probed 2026-12-03 (two runs each; Settings bullets 17, 22, 23, 25):
"ISSN 0378-5955", "eISSN 2049-3630" and "DOIs 10.1234" in the header,
the two ISSNs alone in the footer, neither line with all three empty; a
subscription journal's locked galley as A24 gives it; the probe servers
with no spam check, the validation-variant server (`basePort + 90`) with
ALTCHA on registration, Login and "Reset Password"; the test installs'
site with no privacy statement, and registration as Rule 56a gives it
once one is written.

<a id="fn-w"></a>
**w — titles and skip links.** `components/layout/index.blade` appends
`common.titleSeparator` " | " and `$contextName` except on `index`;
pages pass `title="{{ … }}"` (escaped once) and the layouts print
`{{ $title }}` (twice), also `layout/basic.blade`'s `<h1>`,
`layout/galley.blade`, `system/layout.blade` and
`system/form-input.blade`'s labels.
`components/header/skip-links.blade`: `navigation.skip.main`, `.nav`
(twice, one per header), `plugins.themes.eidos.skip.userNav`,
`navigation.skip.footer`. Live-probed 2026-12-03 (two runs each; Rule
5): header, content and footer on the home, article, About,
announcement, announcements and issue pages; the four skip links in
order from the first Tab on all but the article page; inner pages titled
"About the Journal | {journal}".

<a id="fn-x"></a>
**x — screen readers.** `indexJournal.blade` uses a
`<div id="skip-to-main">`, `article.blade` an `<article>`, and
`system/layout.blade` no `<main>`; `layout/basic.blade` and
`catalogCategory.blade` use `<main>`. `header/mobile.blade` prints a
hidden `<h1>` with the journal's name when a logo is set; at 1200 px
and wider that header is out of the accessibility tree. The PR review's
axe-core runs (2026-10-14, PR heads): `landmark-one-main`. Live-probed
2026-12-03 (two runs; Rule 58): no main region on the journal's home
page, an article's page, Login, "Create Account", "Reset Password" and
the site's home page, one on "About the Journal", "All Issues", search,
a category and "Announcements", and one on each of these pages under
the Default Theme; at 1280 px one top heading on each page, at 390 px
two on the home, About, article and archive pages of a journal with a
logo, one on a journal without and on Login.

<a id="fn-f-a1"></a>
**f-a1** — Notes d and c: the option lists come from the registries,
which register the theme's own blocks only for the active (saved) theme.
Live-probed 2026-12-03 (two runs; Rules 3–4): before the first save
eight boxes, "Latest Announcement" alone ticked, and no "Metrics"; after
it eleven boxes and "Metrics"; after a return to the Default Theme,
"Eidos" chosen again showed eight boxes (a ticked "About the Journal
with Homepage Menu" and "How to Submit" gone) until it was saved.

<a id="fn-f-a2"></a>
**f-a2** — `components/header/desktop.blade` prints the homepage image
in every layout from the context's `homepageImage`, on every page using
the default layout. Default `homepageImagePosition` is `above`. The
Default Theme's `indexJournal.tpl` shows it on the home page only (U10
Rule 18). Live-probed 2026-12-03 (two runs): the picture in the header
of the article page as well as the home page, "Above Header" the
default.

<a id="fn-f-a3"></a>
**f-a3** — `desktop.blade`: the first `above` branch requires
`header === 'default'`, the second sits inside the `boxed` branch;
`line` has none. Live-probed 2026-12-03 (two runs): no picture on the
home and article pages with "One Line" and "Above Header"; "Behind
Header" and "Below Header" show it there.

<a id="fn-f-a4"></a>
**f-a4** — `Options::addColorOptions()` advanced defaults:
`headerTextColor`, `blockTextColor`, `footerTextColor` `#FFFFFF` on
backgrounds `#F4F1EA`; `buttonTextColor` `#F4F1EA` on
`buttonBackgroundColor` `#FDFBF7`. Live-probed 2026-12-03 (two runs):
"Advanced Mode" saved on its defaults gives exactly these colours.

<a id="fn-f-a5"></a>
**f-a5** — Note t. Live-probed 2026-12-03 (two runs): every page the
entry names opened bare as note t describes, the logo at full size and
"Open Menu" doing nothing.

<a id="fn-f-a6"></a>
**f-a6** — Note t (hooks fired and not). "Cited by" shows its section
without live Crossref data; only its count stays "--", since the count's
request (`{journal}/api/v1/crossref/citedBy/{id}`) answers 502 on a test
install, which cannot reach Crossref. Live-probed 2026-12-03 (two runs):
"Cited by" on the Default Theme's article page, nothing of it on
Eidos's. The other additions are read from the hooks Eidos does not
fire: the two recommendation lists showed on neither theme's page, and
no bundled plugin adds sign-in buttons or registration fields.

<a id="fn-f-a7"></a>
**f-a7** — Note f: `Templates::Common::Sidebar` is called in the footer.
Live-probed 2026-12-03 (two runs): the "Information" block placed in
"Sidebar" stands under the footer's menus on the home and article pages.

<a id="fn-f-a8"></a>
**f-a8** — Note f. The Default Theme's `footer.tpl` links its logo to
`about/aboutThisPublishingSystem`. Live-probed 2026-12-03 (two runs): no
link to it from the home, article, About, issue, archive, search or
Login page.

<a id="fn-f-a9"></a>
**f-a9** — Notes e, o, p: `plugins.themes.eidos.menu`,
`plugins.themes.individualizeTheme.backToTitle` and
`plugins.themes.individualizeTheme.announcements.none` exist in no
locale file of OJS, lib/pkp or the theme. Live-probed 2026-12-03 (two
runs): `##plugins.themes.eidos.menu##` as the menu button's hidden label
at 390 px, `##plugins.themes.individualizeTheme.backToTitle##` as the
parent link's label on a sub-category,
`##plugins.themes.individualizeTheme.announcements.none##` on the
announcements page of a journal with announcements on and none.

<a id="fn-f-a10"></a>
**f-a10** — Note o: `components/search-form.blade` prints the Smarty
leftover `{$label}` inside the hidden `<label>`. Live-probed 2026-12-03
(two runs): the box's accessible name "{$label}".

<a id="fn-f-a11"></a>
**f-a11** — Note e. Live-probed 2026-12-03 (two runs): with "Alternate
text" stored, the wide header's logo link is named by hidden text
holding the journal's name, its image has no `alt`; the narrow header's
image has `alt=""` beside a hidden top heading with the name.

<a id="fn-f-a12"></a>
**f-a12** — Note x. Live-probed 2026-12-03 (two runs): the main regions
and top headings as note x gives them, against the Default Theme's one
main region on each page.

<a id="fn-f-a13"></a>
**f-a13** — Note w. Live-probed 2026-12-03 (two runs): both titles
stored as typed; the article's tab and the announcement's tab and heading
as the entry quotes them.

<a id="fn-f-a14"></a>
**f-a14** — Note d: `HOMEPAGE_BLOCKS_DEFAULT` lacks `highlights`; the
Default Theme's `indexJournal.tpl` shows highlights whenever there are
any (U11). Live-probed 2026-12-03 (two runs): the Default Theme's home
page listed both highlights; after the switch to Eidos no slider until
"Highlights" was ticked.

<a id="fn-f-a15"></a>
**f-a15** — Note i: lib/pkp `homepage-blocks/announcement.blade` takes
`$announcements[0]`. Live-probed 2026-12-03 (two runs): one
announcement, the newest, with "Display on Homepage" at 3 and at 1; the
Default Theme lists three at 3.

<a id="fn-f-a16"></a>
**f-a16** — Note i: OJS `HomepageBlocksRegistry` search loader,
`if ($count < 10) { $count = $count - 1; }`. Live-probed 2026-12-03 (two
runs): 0, 1, 9, 11, 25 and 35 published articles read "more than -1",
"0", "8", "10", "20" and "30".

<a id="fn-f-a17"></a>
**f-a17** — Note i. Live-probed 2026-12-03 (two runs): a one-line
description inside the fade at 390, 1280 and 1440 px; a long one cut at
152 px of 240 under the fade.

<a id="fn-f-a18"></a>
**f-a18** — `src/css/components/homepage-blocks/highlights.css`
(`object-fit: cover`, `aspect-ratio: 1.5 / 1`, `align-self: stretch`
from 1280 px; `--swiper-theme-color: var(--color-block-text)`). Live-probed
2026-12-03 (two runs): a 1600 × 600 picture with text at its edges shown
at 56–58 % of its width, the edge text lost; at 1280 and 1440 px the arrow
and the dots inside the picture, in the block's near-black text colour;
at 390 px both below the picture; the "Image" field of "Add Highlight"
has no help text.

<a id="fn-f-a19"></a>
**f-a19** — Eidos `homepage-blocks/issue-toc.blade` has no link after
`components/issue-toc`; the Default Theme's `indexJournal.tpl` ends with
`journal.viewAllIssues`. Live-probed 2026-12-03 (two runs): the block
ends after its last article; the Default Theme's home page ends with
"View All Issues".

<a id="fn-f-a20"></a>
**f-a20** — Note j (`$pubIdPlugins` unassigned since DOIs left the
pub-id plugins in 3.4); the Default Theme's `issue_toc.tpl` reads the
issue's `doiObject`. Live-probed 2026-12-03 (two runs): an issue with a
stored DOI shows "DOI: https://doi.org/10.1234/…" under the Default
Theme and no DOI line under Eidos.

<a id="fn-f-a21"></a>
**f-a21** — Note j; the Default Theme's `article_summary.tpl` reads the
section's `hideAuthor` and the publication's `pages`. Live-probed
2026-12-03 (two runs): with a "Reviews" section set to omit author names
and articles with page numbers, the Default Theme shows the pages on the
issue page, the home page, a category and the search results, and hides
the "Reviews" authors on the issue and home pages alone; Eidos shows no
pages and every author.

<a id="fn-f-a22"></a>
**f-a22** — Note j. Live-probed 2026-12-03 (two runs): each press of
the full-issue galley, `{journal}/issue/view/{issue}/{galley}`, answered
302 to the file's download and logged "Plugin
APP\plugins\generic\pdfJsViewer\PdfJsViewerPlugin failed to handle the
hook IssueHandler::view::galley", "Call to a member function
getLocalizedFullTitle() on null" (Eidos's
`pdfJsViewer/templates/display.blade`) and "Undefined variable
$publication"; the Default Theme opens the viewer.

<a id="fn-f-a23"></a>
**f-a23** — Note n. Live-probed 2026-12-03 (two runs): the current
version's PDF and HTML galleys carry the notice, the earlier version's,
opened at their version address, none.

<a id="fn-f-a24"></a>
**f-a24** — Note k (`$galleyContext` never assigned). Live-probed
2026-12-03 (two runs): on a subscription journal, signed out, the one
galley shows "Download" with the padlock icon and no hidden text, and
opens Login when pressed; the Default Theme's article and issue pages
show "Requires Subscription or Fee PDF (CAD 5)".

<a id="fn-f-a25"></a>
**f-a25** — Notes l and m: both test the context's
`defaultReviewPublicVisibility`, not the article's public review rounds.
Live-probed 2026-12-03 (two runs): a never-reviewed article shows the
tab and "Peer review has not been completed yet. View the full peer
review record."; the record reads "Peer review data is not yet
available."

<a id="fn-f-a26"></a>
**f-a26** — Note l: the condition is inverted. Live-probed 2026-12-03
(two runs): 12 views and 5 downloads, no block; 4 and 0, "4 views and 0
downloads since …"; 0 and 0, "0 views and 0 downloads since …".

<a id="fn-f-a27"></a>
**f-a27** — Note m (`metrics` always added); the Default Theme's
`displayStats` option (U10 Rule 9). Live-probed 2026-12-03 (two runs):
the Default Theme's tab ticks "Do not display submission usage
statistics chart for reader." on a new journal; Eidos's tab has no such
field and every article shows "Metrics".

<a id="fn-f-a28"></a>
**f-a28** — Note m: no Eidos template or core metadata block reads the
publication's funders (`submission.funders`, U43); the Default Theme's
`article_details.tpl` lists them. Live-probed 2026-12-03 (two runs): a
funder with a grant listed by the Default Theme ("Funders", the grant
number) and nowhere on the Eidos page.

<a id="fn-f-a29"></a>
**f-a29** — Note m. Live-probed 2026-12-03 (two runs): an author holding
"Author" and "Translator" listed with neither; the Default Theme prints
"Author, Translator"; an author with no biography, affiliation or CRediT
role listed by name alone.

<a id="fn-f-a30"></a>
**f-a30** — Note m (`reviewerRecommendationDisplayText`); the sidebar
block prints `recommendationTypeLabel` (note l). Live-probed 2026-12-03
(two runs): rows headed "Accept Submission", "Revisions Required",
"Resubmit for Review" beside "Approved 2", "Revisions Requested 1".

<a id="fn-f-a31"></a>
**f-a31** — crossref-ojs `filter/PeerReviewCrossrefXmlFilter.php` writes
`…/article/view/{id}?tab=peer-review-record&reviewId={n}`; Eidos's tab
root reads `section`. Live-probed 2026-12-03 (two runs): that address
opens on "Article"; `?section=peer-review` opens on "Peer Review".

<a id="fn-f-a32"></a>
**f-a32** — Note m: anonymous reviews carry no `reviewerId` or name, so
they share one group with an empty `<h3>`. Live-probed 2026-12-03 (two
runs): two anonymous reviewers' rows under one empty heading.

<a id="fn-f-a33"></a>
**f-a33** — Note m. Live-probed 2026-12-03 (two runs): the row reads
"{author} on January 12, 2025", the date of the round's last review; the
opened response is dated February 1, 2025.

<a id="fn-f-a34"></a>
**f-a34** — Note m: `toTimeString()` is text, so the difference is NaN
and the test always false; a week is 604800000 ms. Live-probed
2026-12-03 (two runs): "16 minutes ago", "3 days ago", "10 days ago" and
"1 year ago" for comments up to 365 days old.

<a id="fn-f-a35"></a>
**f-a35** — Note p; the Default Theme's `announcement_full.tpl` prints
the date. Live-probed 2026-12-03 (two runs): Eidos's announcement page
with no date.

<a id="fn-f-a36"></a>
**f-a36** — Notes o and j; the Default Theme's `search.tpl` offers
`searchableContexts` ("By Journal"). Live-probed 2026-12-03 (two runs):
with a site name, the site's search under Eidos offers "Search again"
with the date lists alone, each result reading title and authors.

<a id="fn-f-a37"></a>
**f-a37** — Note r. Live-probed 2026-12-03 (two runs): with a reviewer
holding a verified iD and an access token, `{journal}/about/editorialMasthead`
answered 500 with an empty page, logging "Call to a member function
getData() on string (View: …/editorialMasthead.blade)"; the Default
Theme's page shows, the reviewer with the icon.

<a id="fn-f-a38"></a>
**f-a38** — Note r. Live-probed 2026-12-03 (two runs): an editor with a
verified iD and a board member with none, each with the same solid icon
to `https://orcid.org/123454646`; the reviewer's empty link "View {name}
ORCID profile" to the same address, the log reading "Undefined variable
$orcidUnauthenticatedIcon"; the former member on "Editorial History"
with the same solid icon; the Default Theme's icon beside the verified
editor alone, to her own iD.

<a id="fn-f-a39"></a>
**f-a39** — Note r. Live-probed 2026-12-03 (two runs): a board member
who served 2023–2025 listed with no years; the Default Theme reads
"2023 – 2025".

<a id="fn-f-a40"></a>
**f-a40** — Note q. Live-probed 2026-12-03 (two runs): the line reads
`{!! ViewHelper::sanitizeHtml($contactAffiliation) }}`, signed out and
signed in.

<a id="fn-f-a41"></a>
**f-a41** — Note q. Live-probed 2026-12-03 (two runs): as the Journal
Manager, the Default Theme's "Edit" links as the entry lists them; no
"Edit" on any Eidos page (About, "Contact", "Submissions", "Editorial
Masthead", "Editorial History", "Privacy Statement", "Announcements", a
custom page); "Edit" on the three "Information" pages of a journal on
Eidos.

<a id="fn-f-a42"></a>
**f-a42** — Note s. Live-probed 2026-12-03 (two runs) on the
validation-variant server (ALTCHA on): no check on Eidos's registration
page; "Create Account" with every field right came back as the same
form, passwords emptied, no message and no account, twice in a row; the
Default Theme's page on the same server ran the check and registered.
No test install runs reCAPTCHA: its half is read from the code
(`userRegister.blade` prints no reCAPTCHA).

<a id="fn-f-a43"></a>
**f-a43** — Note s: `RegistrationForm::validate()` requires the site
consent `privacyConsent[0]` at the site level whenever the site has a
`privacyStatement`, whatever `sitewide_privacy_statement` says, and
Eidos's form never prints that box or the error. Live-probed 2026-12-03
(two runs; `sitewide_privacy_statement` Off): with a site privacy
statement, "Create Account" answered 200 with the same page, no notice
and no account; without one, 302 and the account made; the Default
Theme's page shows the site's consent box.

<a id="fn-f-a44"></a>
**f-a44** — Note s; core `userRegister.tpl` includes
`form/orcidProfile.tpl` when `$orcidEnabled`. Live-probed 2026-12-03 (two
runs): with ORCID on, the Default Theme's registration offers "Create or
Connect your ORCID iD"; Eidos's none.

<a id="fn-f-a45"></a>
**f-a45** — Note s (`$registerUrlParms`). Live-probed 2026-12-03 (two
runs): Login reached through the Dashboard's address keeps the `source`
in a hidden field, its "Create Account" opens `{journal}/user/register`
without it, and the registrant lands on "Registration complete"; the
Default Theme's link carries the `source` and lands on the Dashboard.
"Forgot your password?" carries no `source` in either theme.

<a id="fn-f-a46"></a>
**f-a46** — Note s; `manager.people.noAdministrativeRights` (OJS
`locale/en/manager.po`) holds a `<ul>` list, shown by
`LoginHandler::signInAsUser()`. Live-probed 2026-12-03 (two runs): the
refused "Login As" panel with the tags as text; the Default Theme shows
a list.

<a id="fn-f-a47"></a>
**f-a47** — Note u. Live-probed 2026-12-03 (two runs): with no site
name, the site's home page and search answered 500, Login and Register
opened, Login reading "Sign in to your account at ."; a saved "Site
Name" ended it.

<a id="fn-f-a48"></a>
**f-a48** — Note u. Live-probed 2026-12-03 (two runs): on the site's
default blocks, the header, an empty About block and the footer.

<a id="fn-f-a49"></a>
**f-a49** — Note u. Live-probed 2026-12-03 (two runs): the link's
address `%7B%7B%20$searchUrl%20%7D%7D`, "404 Not Found" when pressed.

<a id="fn-f-a50"></a>
**f-a50** — Eidos `homepage-blocks/contexts.blade` against the Default
Theme's `indexSite.tpl`. Live-probed 2026-12-03 (two runs): each
journal's name, description and "View", no image; the Default Theme's
site page shows the journal's thumbnail and "Current Issue".

<a id="fn-f-a51"></a>
**f-a51** — Note u. Live-probed 2026-12-03 (two runs): "Browse By
Category - Title" changed and every "Social Share Options" box unticked,
saved, changed nothing on the site's home or search page.

<a id="fn-f-a52"></a>
**f-a52** — Eidos `frontend/pages/userLogin.blade` gives the password
input `autocomplete="password"`, not a valid token; the valid one is
`current-password`. The PR review's axe-core run flagged it
(`autocomplete-valid`, 2026-10-14, PR heads). Live-probed 2026-12-03 (two
runs): Eidos's `password`, the Default Theme's `current-password`; what
a password manager then offers cannot be seen in a headless browser.

<a id="fn-f-a53"></a>
**f-a53** — Note w: `components/layout/index.blade` appends the
separator and `$contextName` except on the page named `index`, and the
bare journal address does not pass that test. Live-probed 2026-12-03
(two runs): "{journal} | {journal}" at the journal's address, the name
alone at `…/index` (the header's logo and "Home"); the Default Theme's
home page reads the name alone at the journal's address.

<a id="fn-f-a54"></a>
**f-a54** — Live-probed 2026-12-03 (two runs): on an article's page the
first focus stop is an empty, off-screen focus guard of the tabs'
reka-ui component, then the four skip links; on the home page, "About
the Journal", an announcement and an issue the first stop is "Skip to
main content".

<a id="fn-f-a55"></a>
**f-a55** — Note g: `siteWidth` and the fonts are body classes
(`site-width-*`, `font-*`), which the open menu replaces and "Close"
leaves empty. Live-probed 2026-12-03 (two runs): at 2560 px on "Fixed
Width" the header and footer 1792 px wide, centred; after the menu was
opened and closed at 390 px and the window widened to 2560 px, both
2560 px wide.

<a id="fn-f-a56"></a>
**f-a56** — Note f: the summary sits in a `data-reveal` (30) box, the
reveal that cuts an issue's description (note j). Live-probed 2026-12-03
(two runs): a four-paragraph and a fourteen-paragraph summary shown
whole, the second 1880 px tall, with no height limit and no button.

<a id="fn-f-a57"></a>
**f-a57** — Notes c and d: once saved empty, the journal keeps no
`homepageBlocks` (or `shareOptions`) value, so the option falls back to
its default (`HOMEPAGE_BLOCKS_DEFAULT`, all eight share options).
Live-probed 2026-12-03 (two runs each): the save,
`POST …/api/v1/contexts/{id}/theme`, answered 200 with a null value, then
"TypeError: Cannot read properties of null (reading 'includes')" on
Settings › Website (ui-library `FieldOptions`, its `selectedValue`
watcher); the same page error on Administration › "Site Settings" ›
"Theme" (`index/en/admin/settings#appearance`) after a save with every
share box unticked.

<a id="fn-f-a58"></a>
**f-a58** — Note i: the loader filters with `filterByLatestPublished(true)`
(OJS `Collector`: the current publication published, with no issue or
an unpublished one), in the Collector's default `ORDERBY_DATE_SUBMITTED`,
limit 9. Live-probed 2026-12-03 (two runs): 11, then 25, articles
published into the current issue, no block; ten published through
"Publish" › "Don't Assign To An Issue", nine listed; an article
submitted in 2020 and published after a 2026 submission left out, the
2026 one first.

<a id="fn-f-a59"></a>
**f-a59** — Note k (`header.blade` prints the link whenever the authors
list exists, empty or not). Live-probed 2026-12-03 (two runs): an
article with its authors removed shows no names and the link.

<a id="fn-f-a60"></a>
**f-a60** — Note k: `notice-outdated.blade` shows whenever the shown
publication is not the current one, which a preview never is.
Live-probed 2026-12-03 (two runs): as the Journal Manager, an assigned
Section Editor and the submitting author, the preview of a new version
carries both boxes, the second dated the day of the probe; a Reader and
a visitor get "404 Not Found".

<a id="fn-f-a61"></a>
**f-a61** — Note l (`date-published.blade` heads with
`announcement.posted` "Posted" for a version stage other than the version
of record). Live-probed 2026-12-03 (two runs): "Posted" beside "Version
of Record 1.0" and "1.1" on every article; why the version of record is
not told apart was not traced.

<a id="fn-f-a62"></a>
**f-a62** — Note d: `CrossrefPlugin::registerMetadataBlocks()` adds
`crossmark` with its `crossmark` setting on. Live-probed 2026-12-03 (two
runs): with that setting stored on, no "Crossmark" box in either list
and no block on the article, whose page does load Crossref's widget
script; why the block is missing was not traced.

<a id="fn-f-a63"></a>
**f-a63** — Note m (`tab-metrics.blade`, `pkp-usage-chart`,
`ThemePlugin::getUsageStatsChartData()`). Live-probed 2026-12-03 (two
runs): the chart's data held "All Downloads" by month over the last
twelve months (3 in October, 2 in November); the line drawn in the top
left corner at about 3 over January, the axes across the whole box,
both with the tab pressed and opened by its address.

<a id="fn-f-a64"></a>
**f-a64** — Note m (`peer-review-content.blade`). Live-probed 2026-12-03
(two runs): the link's address is the DOI alone (`10.1234/…`), opened
in a new tab as `…/article/view/10.1234/…`, the journal's "404 Not
Found".

<a id="fn-f-a65"></a>
**f-a65** — Note m. Live-probed 2026-12-03 (two runs): signed out, with
public comments on, the page of an article whose version stage is
"Author's Original" logged the page error "Invalid or unexpected token"
as it loaded and showed no "Comments" tab; the journal's Version of
Record articles showed it. The failing script was not traced.

<a id="fn-f-a66"></a>
**f-a66** — Note n. Live-probed 2026-12-03 (two runs): on the earlier
version's page, "PDF" and "HTML" under "Download" pointed at
`article/view/{id}/{galleyId}`, which answered 302 to the current
article page; typed as `article/view/{id}/version/{publicationId}/{galleyId}`
each opened in its viewer with no notice; the Default Theme's links on
the same page carry the version and open the viewer.

<a id="fn-f-a67"></a>
**f-a67** — Note o. Live-probed 2026-12-03 (two runs): a category whose
description was stored as one paragraph has
`<meta name="description" content="<p>…</p>">`, tags included; the
announcements page's description is plain text.

<a id="fn-f-a68"></a>
**f-a68** — Note q. Live-probed 2026-12-03 (two runs): as a Reader, an
Author and the Journal Manager the box reads "Login or view your pending
submissions."; "Login" pressed opens "Make a Submission"
(`{journal}/submission`) and "view your pending submissions"
`{journal}/submissions`; the Default Theme's box reads "Make a new
submission or view your pending submissions.".

<a id="fn-f-a69"></a>
**f-a69** — Note q. Live-probed 2026-12-03 (two runs): signed out, the
box's "Register" links to `{journal}/register`, which answers a bare
"404 Not Found"; the Default Theme's links to `{journal}/user/register`.

<a id="fn-f-a70"></a>
**f-a70** — Note q. Live-probed 2026-12-03 (two runs): the principal and
support contacts' phones as bare numbers ("+1 555 0100"); the Default
Theme's "Contact" reads "Phone +1 555 0100".

<a id="fn-f-a71"></a>
**f-a71** — Note s (the spam check). Live-probed 2026-12-03 (two runs)
on the validation-variant server (ALTCHA on): Eidos's Login had no
widget defined and posted `username` and `password` alone, coming back
to `login/signIn` with the message; "Reset Password" was refused and no
email sent; the Default Theme's Login posted `altcha` and signed in.
OMP's and OPS's Login pages (Default Theme) show the check.

<a id="fn-f-a72"></a>
**f-a72** — Note s. Live-probed 2026-12-03 (two runs): Eidos's "Reset
Password" links to "Create Account" alone, and to nothing on a journal
closed to registration; the Default Theme's page has the header's menus,
the breadcrumb's "Home" and "Register".

<a id="fn-f-a73"></a>
**f-a73** — Note s (`userConfirmActivation.blade`). Live-probed
2026-12-03 (two runs) on the validation-variant server: the activation
link's panel with an empty heading, the tab "| {journal}"; after
"Activate Account" the account enabled and "Completed" with no link.
The Default Theme's activation page showed an empty heading in one run
of two.

<a id="fn-f-a74"></a>
**f-a74** — Note u. Live-probed 2026-12-03 (two runs): with every block
ticked on the site, "Recent Issues" listing "Vol. 1 No. 1 (2025)" again
and again, one per journal, with no journal's name.

<a id="fn-f-a75"></a>
**f-a75** — Note l. The "Version history" window is a reka-ui popover
whose `aria-labelledby` points at `reka-popover-trigger-v-0`, an id
that the "Share" button and the "Version history" button both carry, so
the window takes the first one's name. Test run 2026-12-03 (Rule 31),
and live-probed 2026-12-03 in a second run: "Version history"
[expanded], then a dialog named "Share" holding the versions list and
"Close"; both buttons with that id in the article page's markup.

<a id="fn-f-a76"></a>
**f-a76** — Note k. lib/pkp `PKPContextController::editTheme()` (and
`PKPSiteController::editTheme()`, `AdminHandler::clearTemplateCache()`)
calls `PKPTemplateManager::clearTemplateCache()`, whose Smarty
`clearCompiledTemplate()` empties `cache/t_compile`. `PKPContainer`
gives Blade that same directory for its compiled views (`view.compiled`),
and Laravel writes there the source of every string-rendered component
(`Component::createBladeViewFromString()`). Eidos draws every metadata
block through `<x-dynamic-component>` (`components/article/sidebar.blade`,
`highlighted-metadata.blade`, `tab-metadata.blade`); the home page's
blocks (`homepage-blocks/index.blade`) and the footer's
`Blade::render()` are drawn the same way, not seen failing. A source
deleted between its write and its compile makes
`BladeCompiler::compile()` throw; `CompilerEngine::get()` retries only a
compiled view that vanished. Test run 2026-12-04: in five first attempts
of scenario 6 on CI the visitor's page had an empty body, the worker's
server log reading
`[500] GET /{journal}/article/view/{id} - FileNotFoundException: File does not exist at path …/cache/t_compile/{hash}.blade.php`
in the same second as scenario 5's "Theme" save
(`POST api/v1/contexts/{id}/theme`) on another worker; emptying
`cache/t_compile` while an article page was drawn gave the same log
line three times in three; a run of the suite at eight workers
showed it on the current version's page, `?section=article`,
`?section=comments`, the galley viewer's way back and a preview
(`article/view/{id}/version/{publicationId}`). A fix keeps Blade's
compiled views out of Smarty's compile directory, or clears them in a
way a render in progress survives.

<a id="fn-f-a77"></a>
**f-a77** — Note e. The account trigger and the primary menu are a
reka-ui 2.8.0 navigation menu: `NavigationMenuRoot` opens a trigger's
content 200 ms after the pointer enters it; `NavigationMenuTrigger`
ignores a click within 300 ms of an open the pointer caused
(`hasPointerMoveOpenedRef`, `refAutoReset(false, 300)`) and otherwise
toggles. Test run 2026-12-04 (in two CI first attempts scenario 4's
drop-down stayed closed for 30 s) and probed the same day: the
pointer resting 0, 100 or 250 ms on the person icon, then a click:
open; 400 or 800 ms: closed; focus and Enter: open; "About" open after
a 0 ms rest, closed after 400 ms.

<a id="fn-f-a78"></a>
**f-a78** — Note e. The header is a `data-vue-root` that
`js/build_frontend.js`, loaded at the end of the body, mounts on
DOMContentLoaded (`js/load_frontend.js`, lib/pkp `VueRegistry`); until
then the raw `<navigation-menu-content>` of
`components/header/utility-menu.blade` is drawn, and nothing in
`src/css/components/menu-dropdowns.css` hides it. Test run 2026-12-04:
with the script held 1.5 s and 0.4 s (three runs each) the drop-down's
links stood drawn and were followed before the mount; probed the same
day with the script held 4 s: a second after the page arrived,
"Login or Register" under the person icon and "About"'s sub-items
visible over the page, the trigger not yet mounted; after the script,
the content hidden.

<a id="fn-f-a79"></a>
**f-a79** — Note m. ui-library `PkpCommentsSection.vue` draws its empty
prompt, with `PkpCommentsCta`'s sign-in link, while the store's
`comments` (`usePkpCommentsStore.js`) is still empty; the list fills
when `GET api/v1/comments/public`, sent after the mount, answers. The
tab's count is the page's own (`allCommentsCount`). Test run 2026-12-04:
two CI first attempts of scenario 6 found two "Sign in to leave a
comment" links in the panel; with the comments request held 1.5 s,
three runs in three; probed the same day with it held 3 s:
"Comments 2", "There are no comments on this publication yet." and two
sign-in links, then the two comments and one link.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Tick "Eidos" | Settings › Website › "Plugins", "Theme Plugins" | — |
| Choose "Eidos" and its options | Settings › Website › "Appearance" › "Theme" (`management/settings/website`) | — |
| The site's theme | Administration › "Site Settings" › "Appearance" › "Theme" | — |
| Home page | `{journal}/` | — |
| Issue, current issue, archive | `{journal}/issue/view/{id}`, `issue/current`, `issue/archive` | — |
| Article page and its tabs | `{journal}/article/view/{id}`, `?section=article`, `peer-review`, `comments`, `metrics`, `metadata` | — |
| Galley viewers | `{journal}/article/view/{id}/{galleyId}`, `issue/view/{id}/{galleyId}` | — |
| Search | `{journal}/search/search` | — |
| Category | `{journal}/catalog/category/{path}` | — |
| Announcements | `{journal}/announcement`, `announcement/view/{id}` | — |
| About pages | `{journal}/about`, `about/submissions`, `about/contact`, `about/editorialMasthead`, `about/editorialHistory`, `about/privacy` | — |
| Login, reset, register | `{journal}/login`, `login/lostPassword`, `user/register` | — |
| Theme options API | `PUT {journal}/api/v1/contexts/{id}/theme` | — |

## Reference — code anchors

- Theme: OJS `plugins/themes/eidos/EidosTheme.php`, `classes/Options.php`,
  `classes/HomepageBlocks.php`, `classes/MetadataBlocks.php`,
  `classes/ViteLoader.php`, `locale/en/locale.po`, `src/` (CSS, JS),
  `templates/frontend/pages/*.blade` (22 pages),
  `templates/components/**`, `templates/plugins/generic/{pdfJsViewer,htmlArticleGalley}/templates/display.blade`.
- Shared: lib/pkp `classes/view/{Block,BlocksRegistry,HomepageBlock,HomepageBlocksRegistry,MetadataBlock,MetadataBlocksRegistry}.php`,
  `classes/plugins/interfaces/{HasHomepageBlocks,HasMetadataBlocks}.php`,
  `classes/plugins/ThemePlugin.php`, `classes/template/PKPTemplateManager.php`
  (`displaySystemMessage()`, `getActiveTheme()`, `smartyPathToViewName()`),
  `classes/components/forms/context/PKPThemeForm.php`,
  `classes/components/OpenReviewComponent.php`,
  `templates/components/{homepage-blocks,metadata-blocks}/*.blade`,
  `templates/components/{announcement-summary,date-select}.blade`.
- OJS: `classes/view/{HomepageBlocksRegistry,MetadataBlocksRegistry}.php`,
  `templates/components/{issue-summary,cover-placeholder}.blade`,
  `templates/components/{homepage-blocks,metadata-blocks}/*.blade`,
  `pages/index/IndexHandler.php`, `pages/article/ArticleHandler.php`.
- Plugins: `plugins/generic/crossref/CrossrefPlugin.php`
  (`registerMetadataBlocks()`), `plugins/generic/pdfJsViewer/PdfJsViewerPlugin.php`.
- ui-library: `src/frontend/components/PkpCommentsSection/`.
