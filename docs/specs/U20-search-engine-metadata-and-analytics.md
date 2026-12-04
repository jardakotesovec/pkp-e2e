---
name: search-engine-metadata-and-analytics
status: verified
---

# Search-engine metadata & analytics {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal wants outside services to find its published work and to
measure who reads it. Search engines and scholarly indexes such as
Google and Google Scholar learn about a journal by reading its public
pages, and the application helps them in three ways. The **sitemap** is
a machine-readable list of the journal's public pages, at an address a
manager submits to a search engine. The **search-engine tags** are
lines in each page's hidden header (the part of the page a browser does
not display; a tester reads it in the browser's page source): a short
description of the journal on its home page, any tags the Journal
Manager adds by hand to every public page of the journal, and, on each
published article's page, the bibliographic tags that "Google Scholar Indexing Plugin" and
"Dublin Core Indexing Plugin" write. **Analytics** is Google's tracking
script: with "Google Analytics Plugin" enabled and an "Account number"
saved, every public page of the journal loads it. The Journal Manager
sets this up on Settings › Distribution › "Search Indexing" and in the
three plugins; the Site Administrator can fill the same "Search
Indexing" form from the journal's Settings Wizard. Readers see none of
it on the page itself, unless "Custom Tags" holds text that is not a tag
(Rule 10) or "Description" holds markup (Rule 9): that text shows as a
line at the top of the page. <sup>a</sup>

OPS does not install "Dublin Core Indexing Plugin": a preprint server's
Settings › Website › "Plugins" lists no such plugin, and its preprint
pages carry no Dublin Core tags. Everything below marked {OJS OMP} is
absent there; the sitemap, the other tags and analytics work on a
preprint server as on a journal. <sup>a</sup> <sup>q1</sup>

## Actors & permissions

"Whoever opens the Settings pages" means the manager-level roles with
"Permit changes to Settings", as
[→ settings access](U07-journal-identity-and-about-pages.md#settings-access)
defines them, and the Site Administrator working in the journal. On a
press or a preprint server the Site Administrator opens them only while
holding a manager-level role there; without one, a Settings address
answers the access-denied page, a defect [Journal identity & about
pages](U07-journal-identity-and-about-pages.md#a1) records. The Settings
Wizard's "Search Indexing" tab works for the Site Administrator either
way. Every other role gets the access-denied page ("The current role does
not have access to this operation.") at a Settings address. Search
engines, indexes and visitors need no account. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Read the sitemap** (Rules 1–5) | • any visitor, signed in or not, and any search engine<br>• on a journal that requires sign-in to view the site, or that is not enabled publicly, a signed-out visitor is sent to Login instead (Rule 6) <sup>e</sup> <sup>q8</sup> |
| **Receive a page's search-engine tags and the analytics script** (Rules 7–19) | • whoever can open the page: the tags and the script come with it, and the page's own feature decides who may open it <sup>g</sup> |
| **Edit and save the "Search Indexing" tab** (Settings › Distribution; Rule 24) | • whoever opens the Settings pages; nobody else <sup>b</sup> <sup>c</sup> |
| **Edit and save the same form from the Settings Wizard** (Administration › "Hosted Journals", the journal's row arrow › "Settings wizard", first tab "Journal Settings" ("Setup" on a press, "Server Settings" on a preprint server) › side tab "Search Indexing"; Rule 24) | • the Site Administrator alone <sup>b</sup> <sup>q25</sup> |
| **Enable or disable the three plugins** (Rules 15, 18, 21) | • whoever opens the Settings pages, with each plugin's box on Settings › Website › "Plugins" › "Installed Plugins" under "Generic Plugins"<br>• the Site Administrator, also from the Settings Wizard's "Plugins" tab<br>*Plugins management* owns the list, its confirmations and its messages <sup>a</sup> |
| **Open "Google Analytics Plugin"'s "Settings" window and save it** (Rule 20) | • whoever opens the Settings pages, from "Settings" among the plugin row's actions, offered only while the plugin is enabled<br>• the Site Administrator, also from the Settings Wizard's "Plugins" tab, where the arrow of the enabled plugin's row offers "Settings", "Delete" and "Upgrade"; "Settings" opens the same window, showing the journal's number <sup>d</sup> <sup>q22</sup> |
| **Tick "Google Analytics Plugin" on the site's own Plugins list** (Rule 22) | • the Site Administrator, on Administration › "Site Settings" › "Plugins", a tab that shows while the site hosts two or more journals; the box can be ticked, but no page changes and the row offers no "Settings" ⚠ [A3](#a3) <sup>d</sup> <sup>q24</sup> |

## Fields & validation

**The "Search Indexing" tab** (Settings › Distribution; the Settings
Wizard's side tab of the same name shows the same form). Under the
heading "Search Indexing" the form reads "Help search engines like
Google discover and display your site. You are encouraged to submit
your sitemap.", the word "sitemap" a link that opens the journal's
sitemap (Rule 1) in a new browser tab. Below are two boxes and "Save".
The form saves and reports as every Settings tab does ([Journal
identity & about pages](U07-journal-identity-and-about-pages.md),
"Fields & validation" and Rule 5): <sup>c</sup> <sup>q25</sup>

- "Save" shows "Saved" beside the button. <sup>q25</sup>
- With a second form language, pressing that language's button above
  the form ("French") shows its boxes, "Description in French" and
  "Custom Tags in French". <sup>q25</sup>
- A change typed and not saved stays while moving to another tab of
  Distribution, and is dropped without a question once the page is
  left. <sup>q25</sup>

Nothing typed is refused: empty boxes, a text of any length, quote
marks, markup, or plain words in "Custom Tags" are each saved as typed,
with "Saved". <sup>c</sup> <sup>q25</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Description" | no | One line of text per language, empty on a new journal. Its help icon reads "Provide a brief description (50-300 characters) of the journal which search engines can display when listing the journal in search results." ("…of the press…", "…of the server…"). The length is advice: a 20- or a 400-character text is saved as typed, and the home page's tag holds all of it. Rule 9 <sup>c</sup> <sup>q11</sup> |
| "Custom Tags" | no | A box of several lines per language, empty on a new journal. Its help icon reads "Add custom HTML tags, also known as meta tags, that you would like to be inserted in the head of every page. Consult a technical advisor before adding tags here." Nothing checks what is typed. Rule 10 <sup>c</sup> <sup>q12</sup> |

**The three plugins**, each a row under "Generic Plugins" on Settings ›
Website › "Plugins" › "Installed Plugins" (and on the Settings Wizard's
"Plugins" tab), with its description beside its name: <sup>a</sup>
<sup>q1</sup> <sup>q20</sup>

| Plugin | Description in the list | On a new journal | Apps |
|--------|-------------------------|------------------|------|
| "Dublin Core Indexing Plugin" | "This plugin embeds Dublin Core meta tags in article views for indexing purposes." ("…in monograph views…" on a press) | enabled | OJS OMP <sup>q1</sup> |
| "Google Scholar Indexing Plugin" | "This plugin enables indexing of published content in Google Scholar." | enabled | OJS OMP OPS <sup>q1</sup> |
| "Google Analytics Plugin" | "Integrate OJS with Google Analytics, Google's web site traffic analysis application. …", on a press and a preprint server too ⚠ [A2](#a2) | disabled | OJS OMP OPS <sup>q20</sup> |

**The "Google Analytics Plugin" settings window** (the arrow beside the
plugin's row opens its actions, "Settings" among them, while the plugin
is enabled). The window is titled "Google Analytics Plugin" and opens
with two paragraphs, the first beginning "With this plugin enabled
Google Analytics may be used to collect and analyze web site usage and
traffic.", the second naming a "'Check Status' function" that no screen
offers [A2](#a2). Under them sits the one box, then "Cancel" and "OK",
above "Required fields are marked with an asterisk: *". <sup>d</sup>
<sup>q22</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Account number" | yes | Empty on a new journal; no asterisk marks it. "OK" on an empty box is refused with "This field is required." under the box, and nothing is sent; a box holding only spaces is refused with "Please enter an account number." in the same place and "Errors occurred processing this form" at the top of the window. Either way the window stays open and nothing is saved. A number pasted as Google's snippet writes it, `'G-TEST12345';`, is kept as `G-TEST12345`; `UA-12345-1` and a 252-character value reopen as typed. A value that holds no number once saved, such as `'';`, closes the window as a save does and reopens empty, and no page carries the script. Rules 19, 20 <sup>d</sup> <sup>q22</sup> |

**What the sitemap lists** (Rule 2), in this order. `{journal
address}` is the journal's home page address, such as
`https://example.org/index.php/journal`. <sup>e</sup> <sup>q2</sup>

| Entry | When it is listed | Apps |
|-------|-------------------|------|
| the home page | always | OJS OMP OPS <sup>q2</sup> |
| "Register" | unless the journal's "User Registration" is "The Journal Manager will register all user accounts. …" (Rule 3) | OJS OMP OPS <sup>q5</sup> |
| "Login" | always | OJS OMP OPS <sup>q2</sup> |
| "Announcements", then each announcement's page | while "Enable announcements" is ticked (Rule 3); an expired announcement too [A5](#a5) | OJS OMP OPS <sup>q5</sup> |
| "About the Journal" | while its text is not empty (Rule 3) | OJS OMP OPS <sup>q5</sup> |
| the "Submissions" page of About | always | OJS OMP OPS <sup>q2</sup> |
| "Editorial Masthead" | always | OJS OMP OPS <sup>q26</sup> |
| "Contact" | always (Rule 3) | OJS OMP OPS <sup>q5</sup> |
| each "Custom Page" item's page | always (Rule 3) | OJS OMP OPS <sup>q5</sup> |
| "Search" | always; a press lists no Search page ⚠ [A4](#a4) | OJS OPS <sup>q2</sup> |
| "Current" and "Archive" | once an issue is published, unless "Publishing Mode" says the journal does not publish online (Rule 2b) | OJS <sup>q4</sup> <sup>q26</sup> |
| each published issue's page | the same (Rule 2b) | OJS <sup>q2</sup> |
| each published article's page, followed by its galleys: a PDF galley at its download address, any other at its view page | while the article is published, in a published issue or with "Don't Assign To An Issue" (Rule 2a) | OJS <sup>q3</sup> <sup>q26</sup> |
| "Catalog", then each published book's page, followed by its chapters' pages and its files: a PDF file at its download address, any other at its view page | always; a chapter while "Show this chapter on its own page…" is ticked for it, at the address the book's page links to (Rule 2c); a file while its format is approved and available and the file is open access or priced | OMP <sup>q2</sup> <sup>q26</sup> |
| "New Releases", each series' page, each category's page | always; no category page on a journal or a preprint server [A4](#a4) | OMP <sup>q2</sup> |
| each posted preprint's page, followed by its galleys: a PDF galley at its download address, any other at its view page | always | OPS <sup>q2</sup> <sup>q6</sup> <sup>q26</sup> |

**What "Google Scholar Indexing Plugin" writes** on a published item's
page (Rule 12). Each line is a tag named as below whose content is the
value described. <sup>h</sup> <sup>q14</sup>

| Tag | Its content | Apps |
|-----|-------------|------|
| "gs_meta_revision" | "1.1" | OJS OMP OPS <sup>q14</sup> |
| "citation_journal_title" | the journal's name in its primary language | OJS <sup>q14</sup> |
| "citation_journal_abbrev" | "Journal Abbreviation", or without one "Journal Initials", in the primary language | OJS <sup>q14</sup> |
| "citation_issn" | the "Online ISSN", or without one the "Print ISSN"; on a press the online ISSN of the book's series, when it has one | OJS OMP <sup>q14</sup> |
| "citation_publisher" | the press's or the server's name in its primary language | OMP OPS <sup>q14</sup> |
| "citation_author", "citation_author_institution" | one "citation_author" per contributor, in the list's order, with the full name in the submission's language (the given name alone when the family name was not entered in that language ⚠ [A6](#a6)); after each, one "citation_author_institution" per affiliation | OJS OMP OPS <sup>q14</sup> |
| "citation_title" | the title with its subtitle, in the submission's language | OJS OMP OPS <sup>q14</sup> |
| "citation_language" | the submission language's code, such as "en" | OJS OMP OPS <sup>q14</sup> |
| "citation_date" | the current version's publication date (Rule 12), written "2024/03/05", unless the article's issue has a year that differs from it: then that year | OJS <sup>q14</sup> <sup>q28</sup> |
| "citation_online_date" | the current version's date posted (Rule 12), written "2024/03/05" | OPS <sup>q14</sup> <sup>q28</sup> |
| "citation_publication_date" | the current version's publication date (Rule 12; on a chapter page, Rule 16), written "2024-03-05" | OMP <sup>q14</sup> <sup>q28</sup> |
| "citation_volume", "citation_issue" | the issue's volume and number, each while the issue shows it | OJS <sup>q14</sup> |
| "citation_firstpage", "citation_lastpage" | the first and last page of "Pages"; with no pages, "Article Number" as the first page | OJS <sup>q14</sup> |
| "citation_doi" | the DOI, when the version has one | OJS OMP OPS <sup>q14</sup> |
| "citation_urn" | the URN ([Identifiers](U44-identifiers.md), Side effects) | OJS <sup>q14</sup> |
| "citation_abstract_html_url" | the item page's own address, with no language in it | OJS OPS <sup>q14</sup> |
| "citation_abstract" | the abstract in the submission's language, its formatting removed; an "&" arrives as "&amp;" ⚠ [A7](#a7) | OJS OMP OPS <sup>q14</sup> |
| "citation_keywords" | one per subject, then one per keyword, in the submission's language | OJS OMP OPS <sup>q14</sup> |
| "citation_isbn" | each ISBN of the formats whose files are the whole book | OMP <sup>q14</sup> |
| "citation_pdf_url" | for each PDF galley, its download address; on a press, one for each PDF file of the book (of the chapter, on a chapter's page), its download address | OJS OMP OPS <sup>q14</sup> <sup>q26</sup> |
| "citation_fulltext_html_url" | for each HTML galley, its view address (on a preprint with a "URL Path", an address that ends on "404 Not Found" ⚠ [OPS1](#ops1)); on a press, one for each HTML or XML file of the book (of the chapter, on a chapter's page), its download address | OJS OMP OPS <sup>q14</sup> <sup>q26</sup> |
| "citation_reference" | one per reference of the version | OJS OMP OPS <sup>q14</sup> |

**What "Dublin Core Indexing Plugin" writes** {OJS OMP} on a published
item's page (Rule 12), after a link naming the Dublin Core schema.
"Per language" means one tag for each language the version has a value
in. <sup>i</sup> <sup>q14</sup>

| Tag | Its content | Apps |
|-----|-------------|------|
| "DC.Contributor.Sponsor" | each "Supporting Agencies" term, per language | OJS OMP <sup>q14</sup> |
| "DC.Coverage" | "Coverage", per language | OJS OMP <sup>q14</sup> |
| "DC.Creator.PersonalName" | one per contributor, with the full name in the submission's language, as "citation_author" [A6](#a6) | OJS OMP <sup>q14</sup> |
| "DC.Date.created" | the current version's publication date (Rule 12; on a chapter page, Rule 16), written "2024-03-05" | OJS OMP <sup>q14</sup> <sup>q28</sup> |
| "DC.Date.dateSubmitted" | the day the submission was submitted | OJS OMP <sup>q14</sup> |
| "DC.Date.issued" | the issue's publication date | OJS <sup>q14</sup> |
| "DC.Date.modified" | the day of the version's last change | OJS OMP <sup>q14</sup> |
| "DC.Description" | the abstract, per language, its formatting removed; an "&" arrives as "&amp;" [A7](#a7) | OJS OMP <sup>q14</sup> |
| "DC.Format" | for each galley with a file, the file's type, such as "application/pdf" | OJS <sup>q14</sup> |
| "DC.Identifier" | the item's "URL Path", or without one its number; on a press's file view page, the book's "URL Path" (or its number), the format's number and the file's number, joined by "/" (Rule 17) | OJS OMP <sup>q14</sup> |
| "DC.Identifier.pageNumber", "DC.Identifier.articleNumber" | "Pages" and "Article Number", when set; on a press only "DC.Identifier.pageNumber", only on a chapter's file view page (Rule 17) | OJS OMP <sup>q14</sup> |
| "DC.Identifier.DOI" | the DOI, when the version has one; on a press's file view page, the file's, or without one its chapter's or the book's (Rule 17) | OJS OMP <sup>q14</sup> |
| "DC.Identifier.URN" | the URN ([Identifiers](U44-identifiers.md), Side effects); never on a press's file view page (Rule 17) [OMP7](#omp7) | OJS OMP <sup>q14</sup> |
| "DC.Identifier.URI" | the item page's own address, with no language in it; on a press's file view page, {journal address}/catalog/book/ followed by the three parts of "DC.Identifier", which opens the book's page (Rule 17) [OMP5](#omp5) | OJS OMP <sup>q14</sup> |
| "DC.Language" | the submission language's code | OJS OMP <sup>q14</sup> |
| "DC.Rights" | "Copyright (c) {copyright year} {copyright holder}" when both are set, worded in the interface language (Rule 14); a second one with the license address, when set | OJS OMP <sup>q14</sup> |
| "DC.Source" | the journal's name in its primary language | OJS OMP <sup>q14</sup> |
| "DC.Source.ISSN" | the "Online ISSN", or without one the "Print ISSN"; on a press only on a file's view page, the series' "Online ISSN" alone (Rule 17) | OJS OMP <sup>q14</sup> |
| "DC.Source.Issue", "DC.Source.Volume" | the issue's number and volume, each while the issue shows it | OJS <sup>q14</sup> |
| "DC.Source.URI" | the journal's home page address ⚠ [OJS1](#ojs1) | OJS OMP <sup>q14</sup> |
| "DC.Subject" | one per subject and one per keyword, per language | OJS OMP <sup>q14</sup> |
| "DC.Title", "DC.Title.Alternative" | the title with its subtitle in the submission's language; one alternative per other language the title has | OJS OMP <sup>q14</sup> |
| "DC.Type" | "Text.Serial.Journal" on a journal; on a press "Text.Book" on the book's and the chapters' pages [OMP3](#omp3) and "Text.Chapter" on every file's view page (Rule 17); then "Type", per language | OJS OMP <sup>q14</sup> |
| "DC.Type.articleType" | the title of the article's section | OJS <sup>q14</sup> |

## Rules & state

### The sitemap

1. **Its address.** Every journal has a sitemap at {journal
   address}/sitemap, from the day it is created, with nothing to
   enable. A browser shows it as a page of marked-up text: a list of
   entries, each holding one address and nothing else (no date, no
   priority). The only link to it on any screen is the word "sitemap" on
   the "Search Indexing" tab (Fields). <sup>e</sup> <sup>q2</sup>
2. **Published work only.** The sitemap lists the pages of the Fields
   table "What the sitemap lists". Of the journal's work it lists only
   what is published: a submission still in the workflow, an article
   scheduled in an issue that is not yet published {OJS}, an unpublished
   one and another journal's work never appear. A newly published book
   or preprint is listed at the next load; an unpublished one is gone
   from it. <sup>e</sup> <sup>q2</sup>
   - 2a. {OJS} Every published article is listed, whether it sits in a
     published issue or was published with "Don't Assign To An Issue",
     each followed by its galleys; an article scheduled in an issue that
     is not yet published, or unpublished, is not. <sup>q3</sup>
     <sup>q26</sup>
   - 2b. {OJS} "Current" and "Archive" are listed once the journal has a
     published issue. With "Publishing Mode" set to "OJS will not be
     used to publish the journal's contents online." the sitemap lists
     no "Current", "Archive" or issue page. <sup>q4</sup> <sup>q26</sup>
   - 2c. {OMP} A chapter page is listed at the address the book's page
     links to, which stays the same in every version of the book: after
     "Create New Version", and once the new version is published, the
     entry still opens the chapter. <sup>q26</sup>
   - 2d. An item with several versions is listed as its published
     version reads: its "URL Path", its galleys, chapters and files. A
     new version still in the workflow changes nothing until it is
     published. <sup>q26</sup>
3. **Entries other settings decide.** <sup>e</sup> <sup>q5</sup>
   - "Register" leaves the list while "User Registration" is set to "The
     Journal Manager will register all user accounts. …".
   - "Announcements" and one entry per announcement, an expired one
     included, join it while "Enable announcements" is ticked ⚠
     [A5](#a5).
   - "About the Journal" is listed while its text is not empty.
   - "Contact" is always listed: every journal has a principal contact,
     since Settings › Journal › "Contact" refuses to save an empty "Name"
     ("This field is required."), and a typed "Mailing Address" changes
     nothing.
   - Every "Custom Page" item of the journal's Navigation is listed,
     whether or not a menu shows it.
4. **The addresses.** An item's entry, and its galleys', chapters' and
   files', use its "URL Path" when one is set, as do a galley's, a
   format's and a file's own (a file's "Publisher ID"). A PDF is listed
   at the download address its page's "citation_pdf_url" names (Rule
   12), which carries no language and leads on to the file in the
   visit's language. On a journal with two or more interface languages,
   every other address carries the language the sitemap was read in
   (such as "/en/" after the journal's address), and no other
   language's addresses are listed; the sitemap's own address with no
   language leads on to the sitemap in the visit's language. <sup>e</sup> <sup>q6</sup>
   <sup>q26</sup>
5. **The site's index.** The site's own address {site address}/index/sitemap
   (`{site address}` being the part before the journal's path, such as
   `https://example.org/index.php`) lists the sitemap address of every
   journal enabled publicly on the site, one entry each; a journal not
   enabled is left out. A journal that requires visitors to register and
   log in stays in the index, although its own sitemap sends a
   signed-out reader to Login (Rule 6). <sup>e</sup> <sup>q7</sup>
6. **A journal closed to visitors.** On a journal whose "Site Access
   Options" require visitors to register and log in, or that is not
   enabled publicly, a signed-out visitor or search engine asking for
   the sitemap is sent to Login; the journal's own Reader or manager,
   signed in, gets the sitemap as Rule 2 says. <sup>e</sup> <sup>q8</sup>

### Tags on the journal's pages

7. **The software's name.** Every page, public and editorial, the
   site's own pages included, carries a "generator" tag naming the
   software and its version, such as "Open Journal Systems 3.6.0.0"
   ("Open Monograph Press …", "Open Preprint Systems …"). <sup>g</sup>
   <sup>q9</sup>
8. **Other languages of a page.** On a journal with two or more
   interface languages, every public page carries one "alternate" link
   per language, each pointing to the same page in that language without
   the part of its address after "?" (a search results page's links lead
   to the empty search page), and an "x-default" link to the page's
   address with no language in it. With one interface language there are
   none. The site's own pages carry the same links for the site's
   languages. <sup>g</sup> <sup>q10</sup>
9. **"Description".** The journal's home page, and no other page,
   carries a "description" tag holding the "Description" in the
   interface language the page is read in, or the primary language's
   text when that language's box is empty. With "Description" empty in
   every language there is no such tag. A description holding a double
   quote mark is cut at that mark, and one holding markup such as `<b>`
   ends the tag at the first ">" and shows the rest as text above the
   home page's header ⚠ [A1](#a1). <sup>g</sup> <sup>q11</sup>
10. **"Custom Tags".** Whatever is typed in "Custom Tags" is written,
    exactly as typed, into the hidden header of every public page of the
    journal, in the interface language's box or the primary language's
    as for Rule 9. The editorial pages and the site's own pages never
    carry it. Text that is not a tag is not hidden: a browser shows it
    as a line of text at the top of every public page of the journal,
    above the header. Every line after that text in the hidden header,
    the alternate-language links of Rule 8 and the theme's style sheets
    among them, then belongs to the page itself instead of its hidden
    header (the browser's element inspector shows them in the page's
    body). <sup>g</sup> <sup>q12</sup>
11. **A journal not enabled publicly.** While a journal is not enabled
    publicly, every page of it, public and editorial, carries a "robots"
    tag reading "noindex,nofollow", which asks search engines to leave
    it out. <sup>g</sup> <sup>q13</sup>

### Tags on a published item's page

12. **Where the bibliographic tags go.** While "Google Scholar Indexing
    Plugin" is enabled, the landing page of each published article (on
    a preprint server each posted preprint, on a press each published
    book and each chapter page) carries the tags of the Fields table
    "What "Google Scholar Indexing Plugin" writes"; while "Dublin Core
    Indexing Plugin" is enabled {OJS OMP}, it also carries those of
    "What "Dublin Core Indexing Plugin" writes". The tags describe the
    item's current version, its date included, and follow a change to
    it at the next load. Once a later version is published, the date
    tags ("citation_date" on a journal, "citation_online_date" on a
    preprint server, "citation_publication_date" on a press, and
    "DC.Date.created") carry the later version's day, while the page's
    "Published" line ("Posted" on a preprint server) still reads the
    first date, followed by "— Updated on {the later day}" ⚠
    [A8](#a8); until the later version is published, they keep the
    published version's date. On a journal, "citation_date" reads the
    issue's year instead when it differs from that day (Fields), so an
    article in an issue of an earlier year reads that year. Each plugin
    writes its tags whether or not the other is enabled. On a press,
    each file address the book's and the chapters' pages name in
    "citation_pdf_url" and "citation_fulltext_html_url" answers the
    file itself, with none of the press's pages around it: a browser
    opening a PDF file's address saves the file, and one opening an
    HTML file's address shows the file in the browser while "HTML
    Monograph File" is enabled (Rule 17; a new press has it enabled),
    and saves it like a PDF file while the plugin is disabled. The one
    exception is a file for sale ("Direct Sales"): its address sends a signed-out
    visitor or search engine to the Login page, as the file's own link
    on the book's page does ([Monograph landing
    page](U69-monograph-landing-page.md), its Rule 14).
    <sup>h</sup> <sup>i</sup> <sup>q14</sup> <sup>q27</sup> <sup>q28</sup>
13. **Earlier versions and galleys.** The page of an earlier version
    (its link in the item page's "Versions" list) carries neither
    plugin's tags; it carries a "robots" tag reading "noindex" and a
    "canonical" link to the current version's page instead. A galley's
    view page {OJS OPS} carries no plugin tag, and an earlier version's
    galley page carries the "robots" tag too. On a press, an earlier
    version's file page (a format's link on that version's page)
    carries no tag at all: no Dublin Core tag and no "robots" tag.
    <sup>j</sup> <sup>q15</sup>
14. **Languages of the tags.** The tags speak the version's submission
    language, whatever the interface language, except "DC.Rights", whose
    copyright sentence follows the interface language: "Copyright (c)
    {copyright year} {copyright holder}" in English, "© {copyright holder}
    {copyright year}" in French. Dublin Core also writes the abstract,
    the subjects and keywords, the supporting agencies,
    "Coverage", "Type" and the other titles in each further language the
    version has them in; Google Scholar writes the submission language's
    only. The "Disciplines", "Rights" and "Source" boxes of the version's
    "Metadata" page appear in no tag ("DC.Rights" carries the copyright
    and the license instead).
    <sup>h</sup> <sup>i</sup> <sup>q16</sup>
15. **A plugin disabled.** Unticking "Dublin Core Indexing Plugin"
    {OJS OMP}, "Google Scholar Indexing Plugin" or "Google Analytics
    Plugin" (Fields, "The three plugins"; a preprint server has the last
    two) first asks, in a window headed "Disable", "Are you sure you want
    to disable this plugin?"; "OK" shows "The plugin "{plugin name}" has
    been disabled.". Ticking any of them asks nothing and shows "The
    plugin "{plugin name}" has been enabled.". With either indexing
    plugin disabled, its tags leave every page at the next load and the
    other plugin's stay; enabled again, they return. <sup>a</sup> <sup>q17</sup>
16. **A chapter's page** {OMP}. A chapter page's tags name the chapter:
    its title, its contributors, its abstract, and its publication date
    while the book gives chapters dates of their own (a chapter with no
    date of its own takes the book's). Dublin Core gives the chapter's
    DOI, Google Scholar the book's. "DC.Identifier" and
    "DC.Identifier.URI" still give the book's (its "URL Path" and its
    page's address). "DC.Type" reads "Text.Book", as on the book's page
    [OMP3](#omp3). Keywords, subjects
    and references are the book's. Google Scholar lists the chapter's
    files in place of the book's. <sup>h</sup> <sup>i</sup>
    <sup>q18</sup>
17. **A file's view page** {OMP}. On the book's page or a chapter's, a
    PDF file's link opens the file's view page while "PDF.js PDF
    Viewer" is enabled, and an HTML file's link while "HTML Monograph
    File" is; a new press has both enabled. The view page's address is
    {journal address}/catalog/view/ followed by the book's "URL Path"
    (or its number), the format's "URL Path" (or its number) and the
    file's number, joined by "/". It carries the Dublin Core tags alone.
    A chapter's file is described by its chapter (its title and
    contributors, never the book's abstract), a file for the whole book
    by the book (its title, contributors and abstract). Any other
    file's link, and a PDF or HTML file's link with its viewer plugin
    disabled, downloads the file and opens no page, so no tag describes
    that file. [Monograph landing
    page](U69-monograph-landing-page.md) owns what a file's link opens
    (its Rule 13). The view page's tags:
    <sup>i</sup> <sup>q19</sup>
    - "DC.Identifier" reads the book's "URL Path" (or its number), the
      format's number and the file's number, joined by "/"; it keeps the
      format's number even when the format has a "URL Path";
    - "DC.Identifier.URI" is {journal address}/catalog/book/ followed by
      the same three parts, an address that shows the book's page, not
      the file's ⚠ [OMP5](#omp5);
    - "DC.Identifier.DOI" gives the file's own DOI; without one, a
      chapter's file gives its chapter's, or none when the chapter has
      none (never the book's), and a file for the whole book the book's;
    - no "DC.Identifier.URN": a URN assigned to the file (its window's
      "Identifiers" tab) appears in no tag ⚠ [OMP7](#omp7);
    - "DC.Identifier.ISBN" gives each ISBN of the file's format;
      "DC.Identifier.pageNumber" gives the chapter's "Pages" on a
      chapter's file, when set, and a file for the whole book has none;
    - "DC.Source.ISSN" gives the series' "Online ISSN", none when the
      series has only a "Print ISSN";
    - "DC.Type" reads "Text.Chapter" whether or not the file belongs to a
      chapter ⚠ [OMP3](#omp3).

### Analytics

18. **Off on a new journal.** "Google Analytics Plugin" arrives disabled
    on every new journal, and no page carries Google's script.
    <sup>a</sup> <sup>q20</sup>
19. **On, with an account number.** While the plugin is enabled and an
    "Account number" is saved, every public page of the journal carries
    Google's tracking script with that number: the page source holds
    "https://www.googletagmanager.com/gtag/js?id=" and the number. A
    visitor sees nothing different; the browser requests that address,
    and Google's script, once loaded, reports the visit with a request
    to google-analytics.com carrying the number. The editorial
    pages and the site's own pages never carry it. Enabled
    with no number saved, no page carries it. <sup>k</sup> <sup>q21</sup>
20. **The settings window.** "Settings" is offered only while the plugin
    is enabled. "OK" with a number saves it and closes the window with
    no message; "OK" on an empty box, or on one holding only spaces, is
    refused (Fields). "Cancel" closes the window without a question and
    saves nothing. With a change typed, the window's close button first
    asks "The data on this form has changed. Do you wish to continue
    without saving?", and leaving the page raises the browser's own
    leave-page question; either way nothing is saved. <sup>d</sup>
    <sup>q22</sup>
21. **Disabled again.** Disabling the plugin (with the question of Rule
    15) takes the script off every page at the next load and takes
    "Settings" from its row; the number is kept, and the window shows
    it again once the plugin is enabled.
    <sup>d</sup> <sup>q23</sup>
22. **The site's own pages.** The Site Administrator can tick "Google
    Analytics Plugin" on Administration › "Site Settings" › "Plugins"
    ("The plugin "Google Analytics Plugin" has been enabled.", still
    ticked after a reload), but the site's pages never carry the script,
    and the row's arrow offers only "Delete" and "Upgrade", ticked or
    not: no number can be given for the site ⚠ [A3](#a3). <sup>d</sup>
    <sup>k</sup> <sup>q24</sup>
23. **Its texts.** The plugin's description in the list and its window
    are the same in the three apps and speak of OJS and of a "'Check
    Status' function" (Fields) [A2](#a2). <sup>d</sup>

### Saving the form

24. **"Save".** "Save" on the "Search Indexing" tab stores "Description"
    and "Custom Tags" together and shows "Saved"; the public pages follow
    at their next load (Rules 9, 10). The Settings Wizard's tab edits
    the same journal: a save in either shows in the other at its next
    load. <sup>c</sup> <sup>q25</sup>

## Side effects

- Saving "Search Indexing" shows "Saved" to whoever saved it (Rule 24);
  saving the Google Analytics window shows nothing (Rule 20). No email,
  notification or submission log entry comes from the sitemap, the tags,
  the form or the plugins. Enabling and disabling a plugin show the
  messages of Rule 15, which *Plugins management* owns. <sup>c</sup>
  <sup>q25</sup>
- **Visits reported to Google.** While "Google Analytics Plugin" is on
  with an "Account number" (Rule 19), every visit to a public page of the
  journal makes the visitor's browser request Google's script from
  www.googletagmanager.com, which reports the visit to google-analytics.com
  under that number. <sup>k</sup> <sup>q21</sup>
- **The "Description" elsewhere.** The web feeds' description falls back
  to it ([Web feeds](U18-web-feeds.md)), and so does the announcement
  feed {OJS} ([Announcements](U12-announcements.md)). The LOCKSS and
  CLOCKSS pages {OJS} show it as their "Description" row while the
  matching box is ticked on Settings › Distribution › "Archiving" ›
  "LOCKSS and CLOCKSS"; unticked, their address opens the journal's home
  page ([Archiving & preservation](U67-archiving-preservation.md)). <sup>c</sup>

## Settings that modify behavior

1. **"Description"** (Settings › Distribution › "Search Indexing", or the
   Settings Wizard's tab; default empty). Set: the home page's
   "description" tag (Rule 9). Empty: no such tag. <sup>c</sup>
2. **"Custom Tags"** (the same tab; default empty). Set: written into
   every public page's hidden header (Rule 10). Empty: nothing.
   <sup>c</sup>
3. **"Dublin Core Indexing Plugin"** {OJS OMP} (Settings › Website ›
   "Plugins" › "Installed Plugins" › "Generic Plugins"; default enabled).
   Enabled: the Dublin Core tags (Rules 12, 16, 17). Disabled: none
   (Rule 15). *Plugins management* owns enabling and disabling.
   <sup>a</sup>
4. **"Google Scholar Indexing Plugin"** (the same list; default enabled).
   Enabled: the Google Scholar tags (Rules 12, 16). Disabled: none (Rule
   15). <sup>a</sup>
5. **"Google Analytics Plugin"** (the same list; default disabled).
   Enabled with an "Account number": the tracking script on every public
   page (Rule 19). Disabled: no script, no "Settings" (Rule 21).
   <sup>a</sup>
6. **"Account number"** (the plugin's "Settings" window; default empty).
   Set, with the plugin enabled: the script carries it (Rule 19). Empty,
   or saved with no number in it: no script (Fields).
   <sup>d</sup>
7. **"Users must be registered and log in to view the journal site."**
   ("…view the press site.", "…view the server site.") (Settings › Users
   & Roles › "Site Access Options"; default unticked). Ticked: a
   signed-out visitor asking for the sitemap is sent to Login (Rule 6).
   [Roles configuration](U54-roles-configuration.md) owns the option.
   <sup>e</sup>
8. **"Enable this journal to appear publicly on the site"** ("Enable
   this press to appear publicly on the site", "Enable this preprint
   server to appear publicly on the site") (Administration › "Hosted Journals", the journal's "Edit"; ticked on
   every new journal). Unticked: the journal leaves the site's index
   (Rule 5), a signed-out visitor is sent to Login (Rule 6), and every
   page carries "noindex,nofollow" (Rule 11). *Hosted journals* owns it.
   <sup>e</sup> <sup>g</sup>
9. **"Enable announcements"** (Settings › Website › "Setup" ›
   "Announcements"; default unticked). Ticked: the sitemap lists
   "Announcements" and each announcement (Rule 3).
   [Announcements](U12-announcements.md) owns it. <sup>e</sup>
10. **"User Registration"** (Settings › Users & Roles › "Site Access
    Options"; default "Visitors can register a user account with the
    journal."). "The Journal Manager will register all user accounts. …"
    ("The Press Manager…", "The Server Manager…"): "Register" leaves the
    sitemap (Rule 3). [Roles configuration](U54-roles-configuration.md)
    owns it. <sup>e</sup>
11. **"About the Journal"** (Settings › Journal › "Masthead"; empty on a
    new journal). Set: "About the Journal" joins the sitemap (Rule 3).
    "Contact" is listed whatever the "Contact" tab holds. [Journal
    identity & about pages](U07-journal-identity-and-about-pages.md) owns
    them. <sup>e</sup>
12. **"Custom Page" items** (Settings › Website › "Setup" ›
    "Navigation"; none on a new journal). Each adds its page to the
    sitemap (Rule 3). [Custom pages & blocks](U09-custom-pages-and-blocks.md)
    owns them. <sup>e</sup>
13. **"Publishing Mode"** {OJS} (Settings › Distribution › "Access";
    behaves as open access on a new journal). "OJS will not be used to
    publish the journal's contents online.": no issue or article in the
    sitemap (Rule 2b). [Subscriptions & open access
    control](U51-subscriptions.md) owns it. <sup>e</sup>
14. **The journal's interface languages** (Settings › Website › "Setup"
    › "Languages"; one on a new journal, two on the seeded one). Two or
    more: the sitemap's addresses carry the language (Rule 4) and every
    public page carries the alternate links (Rule 8). *Languages &
    locales* owns them. <sup>e</sup> <sup>g</sup>
15. **"Show this chapter on its own page and link to that page from the
    book's table of contents."** {OMP} (a chapter's window on the
    workflow's "Chapters" page; default unticked). Ticked: the chapter's
    page is listed in the sitemap (Fields) and carries its tags (Rule
    16). *Monograph landing page* owns chapter pages. <sup>e</sup>

## Cross-feature interactions

- [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
  owns who opens the Settings pages, how a Settings tab saves, and the
  About pages and texts the sitemap lists (Rule 3).
- *Hosted journals* owns the Settings Wizard, whose "Search Indexing"
  and "Plugins" tabs serve this feature (Actors rows 4–6), and whether
  a journal is enabled publicly (Rules 5, 6, 11).
- *Plugins management* owns the "Installed Plugins" list, enabling and
  disabling, and the plugin rows' actions (Rules 15, 18, 21).
- [Identifiers](U44-identifiers.md) owns the URN a page's
  "DC.Identifier.URN" and "citation_urn" tags carry.
- [Article landing page & reading](U13-article-landing-page-and-reading.md)
  owns the article and preprint pages the tags ride on, and the
  addresses of a preprint with a "URL Path" (OPS1); [Monograph landing
  page](U69-monograph-landing-page.md) owns the book, chapter and file
  pages and the file downloads (Rules 12, 17); [Galleys](U46-galleys.md)
  owns the galley pages (Rule 13).
- [Publication metadata](U40-publication-metadata.md),
  [Contributors & affiliations](U41-contributors-and-affiliations.md) and
  [Citations & references](U42-citations-and-references.md) own the
  values the tags carry (Fields); *DOIs* owns the DOI.
- [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
  owns publishing and versions, which put an item in the sitemap and
  decide its current version (Rules 2, 12, 13); [Issues](U50-issues.md)
  owns issues and what they show (Rule 2a).
- [Web feeds](U18-web-feeds.md), [Announcements](U12-announcements.md)
  and [Archiving & preservation](U67-archiving-preservation.md) reuse the "Description" (Side effects).
- [Search](U15-search.md) owns the Search page the sitemap lists; this
  spec's "Search Indexing" concerns outside search engines, not the
  journal's own search.
- [Sections](U17-sections.md) owns the series whose pages a press's
  sitemap lists, and the finding on those pages that scenario 2 meets
  ([OMP9](U17-sections.md#omp9)).
- *OAI-PMH* is the other channel through which outside services read the
  journal's metadata; nothing is shared with the tags or the sitemap.
- *Languages & locales* owns the interface languages (Rules 4, 8).

## Canonical scenarios

The scenarios run on scratch journals, presses and preprint servers with
throwaway accounts, a visitor reading the sitemap and the pages' source
signed out in a second browser; scenario 4 reads the seeded journal,
which has two interface languages, and scenario 5 also signs in the
Site Administrator's ready account. The accounts, their passwords and
the tooling recipe are in the footnote. <sup>s</sup>

1. **A new journal's sitemap** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal with nothing published, as it was created.

   - **The "sitemap" link**: open Settings › Distribution › "Search
     Indexing": under the heading "Search Indexing" the form reads "Help
     search engines like Google discover and display your site. You are
     encouraged to submit your sitemap.". Press the word "sitemap": the
     journal's sitemap opens in a new browser tab (Rule 1; Fields, the
     "Search Indexing" tab).
   - **The sitemap**: the visitor opens {journal address}/sitemap,
     {journal address} being the address of the journal's home page: the
     browser shows a page of marked-up text, a list of entries, each
     holding one address and nothing else, with no date and no priority
     (Rule 1).
   - **Its entries**: the list holds, in this order, the home page,
     "Register", "Login", the "Submissions" page of About, "Editorial
     Masthead" and "Contact"; then, on a journal and on a preprint
     server, "Search", a journal with no published issue listing no
     "Current" or "Archive"; on a press "Catalog" and "New Releases"
     [A4](#a4) (Rules 2, 2b, 3; Fields, "What the sitemap lists").
   - **Control**: the list holds no "About the Journal" entry, since a
     new journal's "About the Journal" text is empty (Rule 3; Settings
     bullet 11). <sup>s</sup>

2. **Published work and announcements in the sitemap** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal with "Enable announcements" ticked and the
   announcement "Call for Papers", where the Author Ada Author's article
   "Tidal Patterns" is published (on a journal in the published issue
   Vol. 1 No. 1 (2024); on a press with the publication format "PDF",
   approved and available, holding an open-access PDF file, and two
   chapters, "Chapter One Tides", whose "Show this chapter on its own
   page and link to that page from the book's table of contents." is
   ticked, and "Chapter Two Calm", whose box is unticked, the press
   having the category "Cat One" and the series "Sea Series"), her
   "Draft Study" is submitted and still in the workflow and, on a
   journal, her "Future Tides" is scheduled in the unpublished issue
   Vol. 1 No. 2 (2026); and a second
   scratch journal where the article "Elsewhere" is published, on a
   journal in its own published issue Vol. 1 No. 1 (2024).

   - **Announcements**: the visitor opens {journal address}/sitemap,
     {journal address} being the address of the journal's home page:
     after "Login" it lists "Announcements", then the page of "Call for
     Papers". Follow that entry: it opens the announcement "Call for
     Papers" (Rule 3; Settings bullet 9).
   - **Published work**: on a journal, the page of Vol. 1 No. 1 follows
     "Archive", and the list holds the article's page of "Tidal
     Patterns" (Rules 2a, 2b). On a press, the book's page of "Tidal
     Patterns" follows "Catalog", followed by one chapter page, then the
     download address of its "PDF" file; after "New Releases" come the
     page of "Sea Series", then the page of "Cat One". On a preprint
     server, where "Tidal Patterns" has no galley, the last entry opens
     the preprint's page of "Tidal Patterns" (Rules 2, 4; Fields, "What
     the sitemap lists").
   - **A chapter on its own page** {OMP}: follow the chapter page's
     entry: it opens the page of "Chapter One Tides", the one chapter
     listed; "Chapter Two Calm", whose box is unticked, has no entry
     (Fields, "What the sitemap lists"; Settings bullet 15).
   - **A series** {OMP}: follow the entry after "New Releases": it opens
     the series' page at {journal address}/catalog/series/sea-series,
     which reads "0 Titles", "All Books" and "No titles have been
     published yet.". Its heading and the last step of the trail above
     it are empty, and the browser tab reads only "|" and the press's
     name, so "Sea Series" shows nowhere on the page, a fault
     [Sections](U17-sections.md#omp9) records (Fields, "What the sitemap
     lists").
   - **Not in the sitemap**: no entry opens "Draft Study", none is the
     page of Vol. 1 No. 2 {OJS}, and no address lies under the second
     journal's address (Rule 2).
   - **Unpublished** {OMP OPS}: Journal Manager: open "Tidal Patterns" in
     its workflow and unpublish it, as [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 3 does
     ("Unpost" on a preprint server). The visitor reloads the sitemap:
     the entries of "Tidal Patterns" are gone (Rule 2).
   - **Published again** {OMP OPS}: publish "Tidal Patterns" again, as
     that spec's scenario 10 does. The visitor reloads the sitemap: the
     entry of its page is back (Rule 2).
   - **Control**: the second journal's own sitemap, at its own address,
     lists, on a press and a preprint server, the page of "Elsewhere",
     and on a journal the page of its own Vol. 1 No. 1 (Rule 2).
     <sup>s</sup>

3. **The site's index, and journals closed to visitors** {OJS OMP OPS}

   Given: a visitor, signed out, on a site hosting three scratch journals:
   "Open Waters", open to all; "Members Only", whose Settings › Users &
   Roles › "Site Access Options" have "Users must be registered and log
   in to view the journal site." ("…view the press site.", "…view the
   server site.") ticked, and its Reader; and "Hidden Bay", whose "Enable
   this journal to appear publicly on the site" (Administration ›
   "Hosted Journals", the journal's "Edit") is unticked, and its Journal
   Manager.

   - **The site's index**: open {site address}/index/sitemap, {site
     address} being the part of a journal's address before the journal's
     path (such as https://example.org/index.php): a page of marked-up
     text lists one sitemap address per journal enabled publicly, those
     of "Open Waters" and "Members Only" among them, and none for "Hidden
     Bay" (Rule 5; Settings bullets 7, 8).
   - **A journal that requires sign-in**: open "Members Only"'s sitemap,
     its home page's address followed by "/sitemap": the visitor lands on
     Login (Rule 6; Settings bullet 7).
   - **Its Reader**: sign in there as the Reader of "Members Only" and
     open its sitemap again: the sitemap shows, the journal's home page
     its first entry (Rule 6).
   - **A journal not enabled publicly**: sign out and open "Hidden Bay"'s
     sitemap: the visitor lands on Login, and that page's source carries
     a "robots" tag reading "noindex,nofollow" (Rules 6, 11; Settings
     bullet 8).
   - **Its Journal Manager**: sign in as the Journal Manager of "Hidden
     Bay" and open its sitemap: the sitemap shows, the home page first.
     The source of the journal's home page and of the Dashboard each
     carry the "robots" tag reading "noindex,nofollow" (Rules 6, 11).
   - **Control**: signed out, "Open Waters"'s sitemap opens, the home
     page its first entry (Rules 1, 6). <sup>s</sup>

4. **Two interface languages, and the software's name** {OJS OMP OPS}

   Given: a visitor, signed out, on the seeded journal, whose interface
   languages are English and French, and on a scratch journal with
   English alone.

   - **The English sitemap**: open {journal address}/en/sitemap,
     {journal address} being the address of the seeded journal's home
     page with no language in it: every address listed but a PDF's
     download address carries "/en/" after the journal's address, and
     none carries "/fr_CA/" (Rule 4; Settings bullet 14).
   - **The French sitemap**: open {journal address}/fr_CA/sitemap: every
     address listed but a PDF's download address carries "/fr_CA/", and
     none carries "/en/" (Rule 4).
   - **The alternate links**: open the home page in English,
     {journal address}/en, and view its source: it carries one
     "alternate" link per language, English and French, each pointing to
     the home page in that language, and an "x-default" link to the home
     page's address with no language in it. The source of "About the
     Journal" carries the same three, each pointing to "About the
     Journal" (Rule 8; Settings bullet 14).
   - **The software's name**: the home page's source also carries a
     "generator" tag naming the software and its version, such as "Open
     Journal Systems 3.6.0.0" ("Open Monograph Press …", "Open Preprint
     Systems …"); so do the source of the journal's Login page and of the
     site's home page (Rule 7).
   - **Control**: the scratch journal's home page carries no "alternate"
     link in its source (Rule 8). <sup>s</sup>

5. **"Description" and "Custom Tags" on the journal's pages** {OJS OMP OPS}

   Given: Journal Manager, the Site Administrator, and a visitor, signed
   out, in a second browser, on a scratch journal with English alone
   where the article "Tidal Patterns" is published.

   - **The tab**: open Settings › Distribution › "Search Indexing":
     "Description" and "Custom Tags" are empty, and the help icon of
     "Description" reads "Provide a brief description (50-300 characters)
     of the journal which search engines can display when listing the
     journal in search results." ("…of the press…", "…of the server…")
     (Fields).
   - **Saved**: type "Letters about still water." in "Description"; in
     "Custom Tags" type `<meta name="u20-check" content="custom">` and,
     on a second line, "Plain words"; press "Save": "Saved" shows beside
     the button (Rule 24; Fields).
   - **The home page**: the visitor opens the journal's home page and
     views its source: the hidden header carries a "description" tag
     holding "Letters about still water." and the tag
     `<meta name="u20-check" content="custom">` as typed. On the page
     itself, "Plain words" shows as a line of text at the top, above the
     header, and the browser's element inspector shows the theme's style
     sheets, which follow it in the source, in the page's body instead
     of its hidden header (Rules 9, 10; Settings bullets 1, 2).
   - **Other public pages**: the article's page of "Tidal Patterns" and
     "About the Journal" each carry the "u20-check" tag in their source
     and show "Plain words" at the top, and carry no "description" tag
     (Rules 9, 10).
   - **Pages without them**: Journal Manager: the Dashboard's source
     carries neither the "u20-check" tag nor "Plain words". The visitor
     opens the site's home page, the part of the journal's address
     before the journal's path: its source carries neither of them (Rule
     10).
   - **The Settings Wizard**: Site Administrator: open Administration ›
     "Hosted Journals", press the arrow on the journal's row, then
     "Settings wizard"; on the first tab, "Journal Settings" ("Setup" on
     a press, "Server Settings" on a preprint server), open the side tab
     "Search Indexing": "Description" reads "Letters about still water.".
     Replace it with "Notes on moving water." and press "Save": "Saved"
     shows. Journal Manager: reload Settings › Distribution › "Search
     Indexing": "Description" reads "Notes on moving water.". The visitor
     reloads the home page: its "description" tag holds "Notes on moving
     water." (Rule 24; Actors row 4).
   - **Emptied**: Journal Manager: empty both boxes and press "Save":
     "Saved" shows. The visitor reloads the home page: its source carries
     no "description" tag and no "u20-check" tag, and the page shows no
     "Plain words" (Settings bullets 1, 2).
   - **Control**: before the first "Save", the home page's source carried
     no "description" tag (Rule 9). <sup>s</sup>

6. **The indexing plugins' tags on a published article** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal "Sea Letters" with the initials "SL", whose
   plugins nobody has touched, where the Author Ada Author's article
   "Tidal Patterns", in English, with the abstract "Tides follow the
   moon." and two references, is published with the date 2024-03-05: on
   a journal in the section "Articles" and the published issue Vol. 1
   No. 1 (2024); on a journal and a preprint server with the keyword
   "tides" and a "PDF" galley holding a PDF file; on a press with the
   publication format "PDF", approved and available, holding an
   open-access PDF file, beside a second book, "Sale Tides", whose one
   format, "PDF", approved and available, holds a PDF file for sale
   ("Direct Sales"), and a third, "Tide Tables", published with no
   ISBN and four formats, each approved and available and holding an
   open-access file: "PDF" the PDF file article.pdf, "PDF Two" the PDF
   file replacement.pdf, "HTML" the HTML file article.html and "Notes"
   the Markdown file notes.md.

   - **Google Scholar's tags**: the visitor opens the article's page of
     "Tidal Patterns" and views its source. The hidden header carries
     "gs_meta_revision" "1.1", "citation_title" "Tidal Patterns",
     "citation_author" "Ada Author", "citation_language" "en",
     "citation_abstract" "Tides follow the moon." and two
     "citation_reference" tags. On a journal it also carries
     "citation_journal_title" "Sea Letters", "citation_journal_abbrev"
     "SL", "citation_date" "2024/03/05", "citation_volume" "1" and
     "citation_issue" "1"; on a press and a preprint server
     "citation_publisher" "Sea Letters"; on a press
     "citation_publication_date" "2024-03-05" and one "citation_pdf_url";
     on a preprint server "citation_online_date" "2024/03/05". On a
     journal and a preprint server it carries "citation_keywords"
     "tides", "citation_abstract_html_url" holding the page's own
     address, and one "citation_pdf_url", for the "PDF" galley (Rule 12;
     Fields, "What "Google Scholar Indexing Plugin" writes").
   - **Dublin Core's tags** {OJS OMP}: the same source carries a link
     naming the Dublin Core schema, then "DC.Title" "Tidal Patterns",
     "DC.Creator.PersonalName" "Ada Author", "DC.Date.created"
     "2024-03-05", "DC.Description" "Tides follow the moon.",
     "DC.Source" "Sea Letters" and "DC.Type" "Text.Serial.Journal"
     ("Text.Book" on a press). On a journal it also carries
     "DC.Source.Volume" "1", "DC.Source.Issue" "1", "DC.Subject" "tides",
     "DC.Format" "application/pdf" and "DC.Type.articleType" "Articles"
     (Rule 12; Fields, "What "Dublin Core Indexing Plugin" writes").
   - **No Dublin Core** {OPS}: Journal Manager: open Settings › Website ›
     "Plugins" › "Installed Plugins": "Generic Plugins" lists "Google
     Scholar Indexing Plugin" and no "Dublin Core Indexing Plugin". The
     preprint's page carries its "citation_" tags and no "DC." tag and no
     Dublin Core schema link (Purpose, the absence paragraph).
   - **The PDF address** {OMP}: the visitor opens the address the book
     page's "citation_pdf_url" gives: the browser saves the "PDF"
     format's file, article.pdf (Rule 12).
   - **A file for sale** {OMP}: the visitor opens the book's page of
     "Sale Tides" and views its source: it carries one
     "citation_pdf_url". Open the address it gives: the Login page opens
     (Rule 12).
   - **A book's several files** {OMP}: the visitor opens the book's page
     of "Tide Tables" and views its source: it carries two
     "citation_pdf_url", each a different address, and one
     "citation_fulltext_html_url". Open each address: the two
     "citation_pdf_url" addresses save the PDF files, article.pdf and
     replacement.pdf, one each, and the "citation_fulltext_html_url"
     address shows the HTML file, article.html, in the browser: its
     heading "Article" shows. No tag leads to the "Notes" format's
     notes.md (Rule 12; Fields, "citation_pdf_url",
     "citation_fulltext_html_url").
   - **The book's file page** {OMP}: on the book's page of "Tidal
     Patterns", press the "PDF" format's link: the file's page opens; its
     source carries "DC." tags and no "citation_" tag, and its
     "DC.Identifier" reads the three numbers ending the page's address,
     the book's, the format's and the file's, joined by "/" (Rule 17;
     [OMP3](#omp3), [OMP5](#omp5)).
   - **Dublin Core off** {OJS OMP}: Journal Manager: on Settings ›
     Website › "Plugins" › "Installed Plugins", untick "Dublin Core
     Indexing Plugin": a window headed "Disable" asks "Are you sure you
     want to disable this plugin?". Press "OK": "The plugin "Dublin Core
     Indexing Plugin" has been disabled." shows. The visitor reloads the
     article's page: its source carries no "DC." tag, and the "citation_"
     tags stay; on a press the file's page carries no "DC." tag either
     (Rule 15; Settings bullet 3).
   - **Dublin Core on again** {OJS OMP}: tick "Dublin Core Indexing
     Plugin": nothing is asked, and "The plugin "Dublin Core Indexing
     Plugin" has been enabled." shows. The visitor reloads the article's
     page: the "DC." tags are back (Rule 15).
   - **Google Scholar off**: untick "Google Scholar Indexing Plugin" and
     press "OK" in the "Disable" window: "The plugin "Google Scholar
     Indexing Plugin" has been disabled." shows. The visitor reloads the
     article's page: its source carries no "gs_meta_revision" and no
     "citation_" tag, and on a journal and a press the "DC." tags stay
     (Rule 15; Settings bullet 4).
   - **Google Scholar on again**: tick "Google Scholar Indexing Plugin":
     "The plugin "Google Scholar Indexing Plugin" has been enabled."
     shows. The visitor reloads the article's page: the Google Scholar
     tags are back (Rule 15).
   - **Control**: before the first change, "Generic Plugins" listed
     "Google Scholar Indexing Plugin" ticked, on a journal and a press
     "Dublin Core Indexing Plugin" ticked too, and "Google Analytics
     Plugin" unticked (Fields, the three plugins). <sup>s</sup>

7. **An earlier version's page** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the article "Tidal Patterns" is published
   with the date 2024-03-05 (on a journal in no issue; on a press with
   the publication format "PDF", approved and available, holding an
   open-access PDF file, and the chapter "Chapter One Tides", whose
   "Show this chapter on its own page and link to that page from the
   book's table of contents." ticked).

   - **A new version**: Journal Manager: create a new version of "Tidal
     Patterns", as [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 4 does; on
     the new version's "Title & Abstract" page change "Title" to "Tidal
     Patterns Revisited" and press "Save".
   - **The new version unpublished**: the visitor opens the article's
     page and views its source: the date tags keep the published
     version's date, on a journal "citation_date" "2024/03/05", on a
     preprint server "citation_online_date" "2024/03/05", on a press
     "citation_publication_date" "2024-03-05", and on a journal and a
     press "DC.Date.created" "2024-03-05" (Rule 12; Fields, the date
     rows).
   - **Published**: Journal Manager: publish the new version, as
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
     scenario 5 does.
   - **The current page**: the visitor reloads the article's page and
     views its source: "citation_title" reads "Tidal Patterns
     Revisited", and so does "DC.Title" on a journal and a press (Rule
     12). Its date tags are not read: which day they should now carry
     is an open question, [A8](#a8).
   - **The earlier version's page**: on the article's page, press the
     first version's link under "Versions": its source carries no
     "citation_" tag and no "DC." tag, a
     "robots" tag reading "noindex", and a "canonical" link to the
     current version's page (Rule 13).
   - **The earlier version's file page** {OMP}: on the first version's
     page, press the "PDF" format's link: its source carries no "DC." tag
     and no "robots" tag (Rule 13).
   - **The chapter in the sitemap** {OMP}: the visitor opens {journal
     address}/sitemap, {journal address} being the address of the
     press's home page: the book's page follows "Catalog", and the entry
     after it is the address that "Chapter One Tides" in the table of
     contents of the book's page leads to. Follow the entry: it opens the
     page of "Chapter One Tides" (Rule 2c; Fields, "What the sitemap
     lists").
   - **Control**: before the new version was created, the article's
     page carried "citation_title" "Tidal Patterns" (Rule 12).
     <sup>s</sup>

8. **"Google Analytics Plugin": the number and the script** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the article "Tidal Patterns" is published
   and whose "Google Analytics Plugin" nobody has touched.

   - **Off on a new journal**: open Settings › Website › "Plugins" ›
     "Installed Plugins": under "Generic Plugins", "Google Analytics
     Plugin" is unticked and its row offers no "Settings"; on a journal
     its description reads "Integrate OJS with Google Analytics, Google's
     web site traffic analysis application. …" [A2](#a2). The visitor
     opens the journal's home page: its source holds no
     "googletagmanager" (Rules 18, 20).
   - **Enabled**: tick "Google Analytics Plugin": "The plugin "Google
     Analytics Plugin" has been enabled." shows (Rule 15).
   - **The window**: press the arrow beside the plugin's row, then
     "Settings": a window titled "Google Analytics Plugin" opens, its
     first paragraph beginning "With this plugin enabled Google Analytics
     may be used to collect and analyze web site usage and traffic.",
     then the box "Account number", empty and with no asterisk, then
     "Cancel" and "OK", above "Required fields are marked with an
     asterisk: *" (Fields).
   - **An empty number**: press "OK": "This field is required." shows
     under the box, and the window stays open (Fields; Rule 20).
   - **"Cancel"**: type "G-CANCELLED1" and press "Cancel": the window
     closes with no question. Reopen it: the box is empty (Rule 20).
   - **A number saved**: type `'G-TEST12345';`, as Google's snippet
     writes it, and press "OK": the window closes with no message.
     Reopen it: the box reads `G-TEST12345`; press "Cancel" (Fields;
     Rule 20).
   - **The script**: the visitor reloads the home page, then opens the
     article's page of "Tidal Patterns": each looks as before, and each
     source holds "https://www.googletagmanager.com/gtag/js?id=" and
     "G-TEST12345"; the browser requests
     "https://www.googletagmanager.com/gtag/js?id=G-TEST12345" (Rule 19;
     Side effects).
   - **Pages without it**: Journal Manager: the source of the Dashboard
     and of Settings › Website holds no "googletagmanager"; nor does the
     site's home page, the part of the journal's address before the
     journal's path, which the visitor opens (Rule 19).
   - **Disabled again**: untick "Google Analytics Plugin": the "Disable"
     window asks "Are you sure you want to disable this plugin?". Press
     "OK": "The plugin "Google Analytics Plugin" has been disabled."
     shows, and the row offers no "Settings". The visitor reloads the
     home page: its source holds no "googletagmanager" (Rules 15, 21).
   - **Enabled again**: tick "Google Analytics Plugin", press the arrow
     beside its row, then "Settings": the box reads `G-TEST12345`. The
     visitor reloads the home page: its source holds the script's
     address with "G-TEST12345" again (Rules 19, 21).
   - **Control**: after the first tick and before a number was saved,
     the visitor's home page, reloaded, still held no "googletagmanager"
     (Rule 19). <sup>s</sup>

9. **A chapter's page and a book's file view pages** {OMP}

   Given: a visitor, signed out, on a scratch press whose plugins nobody
   has touched, with the series "Print Series", whose only ISSN is the
   "Print ISSN" "0317-8471", and "Online Series", whose "Online ISSN" is
   "1234-5679", where the Author Ada Author's book "Tidal Patterns", in
   "Print Series", with the "URL Path" "sea-study", the abstract "Tides
   follow the moon." and a second contributor, Ben Writer, is published
   with the publication format "PDF", its "URL Path" "pdf", and the
   format "Chapter PDF", each approved and available and holding an
   open-access PDF file, and with the chapter "Chapter One Tides", by Ada
   Author alone, with the abstract "Tides turn twice a day.", its "Show
   this chapter on its own page and link to that page from the book's
   table of contents." ticked, holding the "Chapter PDF" file; and where
   her book "Coastal Notes", in "Online Series", is published with the
   format "PDF", approved and available, holding an open-access PDF
   file.

   - **The chapter's page**: the visitor opens the book's page of "Tidal
     Patterns" and presses "Chapter One Tides" in its table of contents:
     the chapter's page opens. Its source carries "citation_title"
     "Chapter One Tides", one "citation_author", "Ada Author", and
     "citation_abstract" "Tides turn twice a day."; "DC.Title" "Chapter
     One Tides", one "DC.Creator.PersonalName", "Ada Author", and
     "DC.Description" "Tides turn twice a day."; and the book's
     identifiers: "DC.Identifier" "sea-study" and "DC.Identifier.URI" the
     address of the book's page (Rule 16; Settings bullet 15;
     [OMP3](#omp3)).
   - **The whole book's file page**: back on the book's page, press the
     "PDF" format's link: the file's view page opens at {journal
     address}/catalog/view/sea-study/pdf/ followed by the file's number,
     {journal address} being the address of the press's home page. Its
     source carries "DC.Title" "Tidal Patterns", two
     "DC.Creator.PersonalName", "Ada Author" and "Ben Writer", and
     "DC.Description" "Tides follow the moon."; its "DC.Identifier" reads
     "sea-study/", then a number in place of "pdf" (the format's own
     number), then "/" and the file's number from the page's address;
     and it carries no
     "DC.Source.ISSN", "Print Series" having only a "Print ISSN" (Rule
     17; [OMP3](#omp3), [OMP5](#omp5)).
   - **The chapter's file page**: on the chapter's page, press the
     "Chapter PDF" format's link: the file's view page opens. Its source
     carries "DC.Title" "Chapter One Tides" and one
     "DC.Creator.PersonalName", "Ada Author", no "DC.Description" holding
     "Tides follow the moon.", and no "DC.Source.ISSN" (Rule 17).
   - **A series with an "Online ISSN"**: open the book's page of "Coastal
     Notes" and press its "PDF" format's link: the view page's source
     carries "DC.Source.ISSN" "1234-5679" (Rule 17).
   - **Control**: the book's page of "Tidal Patterns" carries
     "citation_title" "Tidal Patterns" and two "citation_author" tags,
     "Ada Author" and "Ben Writer" (Rule 12). <sup>s</sup>

   A journal and a preprint server have no chapter pages, and a galley's
   view page there carries no plugin tag (Rule 13), so this scenario has
   no analogue there.

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - A1 (a "Description" with a double quote mark: the journal's home page carries the whole text in its description tag; Rule 9) [report 2026-10-03]
  - A5 (an expired announcement: the sitemap lists the unexpired one alone; Rule 3) [report 2026-10-03]
  - A2 (the Plugins list's "Google Analytics Plugin" description on a press and a preprint server, and its "Settings" window's paragraphs, naming no other application and no missing function; scenario 8) [report 2026-10-03]
  - A7 (an abstract holding "&" and "<": "citation_abstract" and "DC.Description" carry the symbols, not their HTML entities; Fields, "citation_abstract") [report 2026-10-03]
  - OMP3 {OMP} (book 14's pages: "DC.Type" "Text.Book" on the book's page and a whole-book file's view page, "Text.Chapter" on a chapter's page and a chapter file's view page; Rule 17) [report 2026-10-03]
  - A6 (an author whose account holds an English name only submits in French: "citation_author" and "DC.Creator.PersonalName" carry the full name; Fields, "citation_author") [report 2026-10-03]
  - OMP5 {OMP} (a book file's view page: "DC.Identifier.URI" names that view page; Rule 17) [report 2026-10-03]
- **Rarely met**:
  - "User Registration" set to "The Journal Manager will register all
    user accounts. …", which takes "Register" out of the sitemap
    (Settings bullet 10; Rule 3): a journal closes registration once,
    when it is set up, not in an ordinary week
  - {OJS} "Publishing Mode" set to "OJS will not be used to publish the
    journal's contents online.", which takes "Current", "Archive" and
    the issue pages out of the sitemap (Settings bullet 13; Rule 2b): a
    journal that does not publish online is rare, and chooses so once
- **Nothing new to test**:
  - {OMP OPS} a book or a preprint with a "URL Path", listed in the
    sitemap by it (Rule 4)
  - a version's other languages in the Dublin Core tags, and "DC.Rights"
    read on a French page (Rule 14)
  - "Description" and "Custom Tags" in a second form language, and a
    page read in a language whose box is empty (Fields; Rules 9, 10)
  - {OJS OPS} a galley's view page, which carries no plugin tag (Rule
    13)
  - the alternate links of a search results page, and of the site's own
    pages (Rule 8)
  - "About the Journal" text set, which adds its entry to the sitemap
    (Settings bullet 11; Rule 3)
  - a "Custom Page" item, which adds its page to the sitemap (Settings
    bullet 12; Rule 3)
  - the Google Analytics window's close button, and leaving the page,
    with a change typed (Rule 20)
  - a box of spaces, or a value with no number in it, in "Account
    number" (Fields)
  - the Editor and the Production Editor on the "Search Indexing" tab
    (Actors row 3): the same tab as scenario 5's Journal Manager
  - the Site Administrator's Google Analytics window from the Settings
    Wizard's "Plugins" tab (Actors row 6): the same window, showing the
    journal's number, as scenario 8's
- **Register carries it**:
  - A1 (a "Description" with a double quote mark or with markup; Rule 9)
  - A3 (the Site Administrator ticking "Google Analytics Plugin" on the
    site's own Plugins list; Actors row 7; Rule 22)
  - A5 (an expired announcement in the sitemap; Rule 3)
  - A6 (a contributor whose names are not entered in the submission's
    language; Fields, "citation_author")
  - A7 (an "&" in the abstract; Fields, "citation_abstract")
  - A8 (a later version published: the date tags carry its day; Rule
    12; Fields, the date rows)
  - OJS1 {OJS} ("DC.Source.URI"; Fields)
  - OMP7 {OMP} (a URN assigned to a book file: its view page's
    "DC.Identifier.URN"; Rule 17)
  - OPS1 {OPS} (a preprint with a "URL Path": the HTML full-text tag;
    Fields, "citation_fulltext_html_url")
- **No seed**:
  - {OMP} the ISBNs of a format (Fields, "citation_isbn"; Rule 17)
  - the DOI tags (Fields, "citation_doi", "DC.Identifier.DOI"), a
    file's view page's included (Rule 17)
  - "Pages", "Coverage", "Type" and the copyright and license tags
    (Fields, the two tag tables)
  - the visit Google's script reports to google-analytics.com once it
    has loaded (Rule 19; Side effects): a test browser never reaches
    Google, so no Google script runs in it
- **Owned by another feature**:
  - the roles without the Settings pages at the tab's address (Actors
    preamble; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - {OMP OPS} the Site Administrator without a manager-level role at the
    tab's address (Actors preamble; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md#a1)*, its register)
  - leaving the "Search Indexing" tab with a change unsaved (Fields;
    *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, Rule 5)
  - {OMP} the series' name on the series' page the sitemap leads to,
    which scenario 2 does not read (Fields, "What the sitemap lists";
    *[Sections](U17-sections.md#omp9)*, its register)
  - {OJS} the LOCKSS and CLOCKSS pages' "Description" row (Side effects;
    [Archiving & preservation](U67-archiving-preservation.md))
  - {OMP} a book file's link that downloads the file instead of opening
    a view page, so no tag describes the file: a file that is neither a
    PDF nor HTML, or "PDF.js PDF Viewer" or "HTML Monograph File"
    disabled (Rule 17; *[Monograph landing
    page](U69-monograph-landing-page.md)*, its Rule 13 and Settings
    bullets 1 and 2)
  - {OMP} the HTML file's address that "citation_fulltext_html_url"
    names, saved instead of shown while "HTML Monograph File" is
    disabled (Rule 12; *[Media files](U47-media-files.md)*, scenario 9)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-26), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Search engines get the home page's "Description" cut at its first double quote mark | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A2](#a2) | "Google Analytics Plugin" tells a press and a preprint server it integrates OJS, and points every manager to a "Check Status" function that does not exist | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A5](#a5) | The sitemap lists expired announcements, whose entries lead to the Announcements list | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A6](#a6) | An author submitting in a language their account has no name in is published under the given name alone | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A7](#a7) | Reference managers and indexes get an abstract's "&" and "<" as "&amp;" and "&lt;" | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [OJS1](#ojs1) | "DC.Source.URI" points to an address that does not exist instead of the journal's home page | 🐞 | minor | — |
| [OMP3](#omp3) | A press's chapter pages tell indexes they are books, and whole-book file pages that they are chapters | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OMP5](#omp5) | A press's book file view page names the book's page as its address in Dublin Core tags | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OMP7](#omp7) | A press's book file view page never names the URN assigned to the file in its Dublin Core tags | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [OPS1](#ops1) | A preprint with a "URL Path" announces an HTML full-text address that ends on "404 Not Found" | 🐞 | high | issues (claude), 2026-10-01 — re-verified |
| [A3](#a3) | The site's own "Google Analytics Plugin" box can be ticked but changes nothing | ❓ | minor | — |
| [A4](#a4) | The three apps' sitemaps list different kinds of listing pages: only a press lists its categories, and a press omits its Search page | ❓ | minor | — |
| [A8](#a8) | After a later version is published, the search-engine tags date the item by that version's day while its page dates it from its first publication | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Search engines get the home page's "Description" cut at its first double quote mark** · 🐞 · medium.
A manager who types a "Description" on Settings › Distribution ›
"Search Indexing" expects search engines to receive the whole text
from the journal's home page. When the text holds an ordinary straight
double quote mark (`"`), the home page's description tag ends at that
mark, and the words after it are dropped from the description. The
form says "Saved" and nothing on the page changes, so the cut goes
unnoticed.

The box is plain text with no formatting editor, but markup can be
typed into it by hand. Typing a description that ends
`"public access to <i>science</i>".` also puts the text
`science"." />` at the top of the home page, above the header.

It applies to the "Description" in every language, on the journal's
(press's, server's) own home page, the one page that carries the tag.
The site's index page never carries it.
Basis: probe, 2026-10-03. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — "Google Analytics Plugin" tells a press and a preprint server it integrates OJS, and points every manager to a "Check Status" function that does not exist** · 🐞 · low.
On a press and a preprint server, the description of "Google Analytics
Plugin" in the Plugins list reads "Integrate OJS with Google Analytics,
…", naming the journal software.

On all three apps, the plugin's "Settings" window warns that "the 'Check
Status' function may not accurately report whether it has detected the
required tracking code". No screen of the app has such a function. The
sentence was written for OJS 2 in 2008, about a link in Google
Analytics' own interface of that time, and carried into the shared
plugin in 2016.

The plugin ships with all three apps and is listed under "Generic
Plugins" on every install, disabled by default, so every manager who
sets it up reads both texts. Most translations repeat them: 33 of the
38 name OJS in the description.
Basis: probe, 2026-10-03. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — The site's Google Analytics box does nothing** · ❓ · minor.
A Site Administrator who ticks "Google Analytics Plugin" on the site's
own Plugins tab gets "The plugin "Google Analytics Plugin" has been
enabled." and the box stays ticked, but nothing changes: the site's
pages never carry the script, and the row offers no "Settings" in which
to give a number (Rule 22).
Question: should the site's Plugins list offer "Google Analytics Plugin"
at all? Lean: no; leave it off that list (or give the site a number and
its pages the script), since a box that is accepted and does nothing
leads the administrator to believe the site's pages are measured.
Basis: probe, 2026-09-26. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — The sitemaps list different listing pages** · ❓ · minor.
Every app has a Search page and category pages, but a journal's and a
preprint server's sitemaps list the Search page and no category page,
while a press's lists its category pages and no Search page; a preprint
server's also leaves out its list of preprints.
Question: should every sitemap list each public listing page its app
has? Lean: yes, the Search page and the category pages in all three
apps, since search engines reach the listed works through them; the
difference follows no product reason.
Basis: probe, 2026-09-26. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — The sitemap lists expired announcements, whose entries lead to the Announcements list** · 🐞 · low.
A journal with announcements switched on expects its sitemap to list
the announcements a visitor can read. The sitemap lists every
announcement the journal has, including those whose expiry date has
passed. Following an expired announcement's entry does not open the
announcement: the app sends the visitor or search engine on to the
"Announcements" list, which no longer shows it.

It shows once an announcement's expiry date has passed, and the
entries grow by one with each announcement that expires.
Basis: probe, 2026-10-03. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — An author submitting in a language their account has no name in is published under the given name alone** · 🐞 · medium.
An author whose account holds their name in English only submits an
item in French. The item they submit, and later the published item,
names them by their given name alone wherever the item's French name
is used: the search engine tags ("citation_author",
"DC.Creator.PersonalName") read "Carlo" instead of "Carlo Corino", and
so does the item's page when a reader views it in French.

In English the wizard, the workflow and the item's page all show the
full name, so the editor who publishes it has no reason to look.

An account registered on an English page holds its name in English
only, so this is the ordinary case for an author who writes in a
journal's second language.
Basis: probe, 2026-10-03. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Reference managers and indexes get an abstract's "&" and "<" as "&amp;" and "&lt;"** · 🐞 · medium.
An editor types an abstract that holds an "&" or a "<", such as "Soil &
water quality improved (P<0.01).". The item's page shows it as typed.
The copy of the abstract that the page gives reference managers and
indexes, in the "citation_abstract" tag (and "DC.Description" on a
journal and a press), reads "Soil &amp; water quality improved
(P&lt;0.01).".

A reader who saves the item to a reference manager such as Zotero gets
the abstract with "&amp;" and "&lt;" in it.

On a press, the book page and each book file's page carry the same
wrong abstract.
Basis: probe, 2026-10-03. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — After a later version is published, the search-engine tags date the item by that version's day while its page dates it from its first publication** · ❓ · minor.
An item first published on 2025-03-15 gets a second version, published
on 2026-12-04. Its page's "Published" line ("Posted" on a preprint
server) reads "2025-03-15 — Updated on 2026-12-04" ("March 15, 2025 —
Updated on December 4, 2026" on a press), but its date tags give the
later day: "citation_online_date" 2026/12/04 on a preprint server,
"citation_publication_date" and "DC.Date.created" 2026-12-04 on a
press, on the book's page and on a chapter page with no date of its
own. On a journal "DC.Date.created" reads 2026-12-04, while
"citation_date" reads "2025" when the article's issue is of 2025, so
the same page gives indexes two different dates; in an issue of 2026
it reads 2026/12/04.
Question: should a versioned item's date tags carry the day it was
first published or the current version's day? Lean: the first
publication's day, which the page itself shows under "Published", and
which keeps the journal's two tags in agreement.
Basis: probe, 2026-12-04. <sup>f-a8</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — "DC.Source.URI" points nowhere** · 🐞 · minor.
An index reading an article page's "DC.Source.URI" expects the journal's
home page address. It gets the journal's address with the journal's
path repeated after it, such as
`https://example.org/index.php/journal/journal`, which answers "404 Not
Found". A press's tag gives its home page correctly.
Since: 2024-04-16 · Basis: probe, 2026-09-26. <sup>f-ojs1</sup>
Report: refresh owed — filed 2026-12-04 as pkp-e2e#1157 from a regression report written before regressions went through "Issue reports", converted without a new walk: re-verify end to end, the reporter's walks on the dataset fleets and the fix trial, then the developer and triage reads; filed unassigned, the maintainer assigns it later (its Introduced line names who made the change) (2026-12-04)

### OMP

<a id="omp3"></a>
**OMP3 — A press's chapter pages tell indexes they are books, and whole-book file pages that they are chapters** · 🐞 · low.
On a press, the Dublin Core tag "DC.Type" does not follow what a page
describes. A chapter's own page reads "Text.Book", although its title,
author and abstract tags are the chapter's. The view page of a file for
the whole book, not assigned to a chapter, reads "Text.Chapter",
although its tags describe the book. That is the in-browser page the
book page's file link opens, not the download.

The book's page ("Text.Book") and a chapter file's view page
("Text.Chapter") are right. Readers see nothing wrong, and the press is
not told. "Dublin Core Indexing Plugin" writes these tags and is enabled
on every new press.
Basis: probe, 2026-10-03. <sup>f-omp3</sup>

<a id="omp5"></a>
**OMP5 — A press's book file view page names the book's page as its address in Dublin Core tags** · 🐞 · low.
An index reading a book file's view page expects its "DC.Identifier.URI"
tag to give that page's own address. The tag holds an address under
"catalog/book" that opens the book's landing page, with the book's own
tags, so the file's view page is never named.

Nothing on screen shows it or changes it. It holds for every published
file a reader can open from a book's page, the whole book's and each
chapter's, while "Dublin Core Indexing Plugin" is enabled, as it is on
every new press.
Basis: probe, 2026-10-03. <sup>f-omp5</sup>

<a id="omp7"></a>
**OMP7 — A press's book file view page never names the URN assigned to the file in its Dublin Core tags** · 🐞 · low.
A press can give each book file its own URN: with the URN plugin's
"Files" option ticked, an editor assigns it on the "Identifiers" tab of
the file's edit window. The press expects the file's view page (the
public page that opens when a reader clicks a PDF or HTML file's link on
the book's or a chapter's page) to name that URN in a
"DC.Identifier.URN" tag, as the book's and a chapter's pages name
theirs. The view page carries no URN tag at all, for a file of the whole
book and for a chapter's file alike. Readers see nothing wrong, and the
press is not told.
Basis: probe, 2026-10-21. <sup>f-omp7</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint with a "URL Path" announces an HTML address that ends on "404 Not Found"** · 🐞 · high.
On a preprint with a "URL Path", "citation_fulltext_html_url" names the
HTML galley's address, which leads on to the preprint's download
address with the galley dropped and ends on "404 Not Found", as the
page's own "HTML" link does; without a "URL Path" the same address
serves the file. [Article landing page &
reading](U13-article-landing-page-and-reading.md#ops2) records the
address fault.
Basis: probe, 2026-10-01. <sup>f-ops1</sup>

### Retired

<a id="ojs2"></a>
**OJS2 — A journal's sitemap lists no article** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13789).

<a id="omp1"></a>
**OMP1 — A book page tells Google Scholar its EPUB, or any file that is not a PDF, is HTML full text** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13789).

<a id="omp2"></a>
**OMP2 — A book with two PDF files for the whole book announces only one of them to Google Scholar** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13789).

<a id="omp4"></a>
**OMP4 — After "Create New Version", a press's sitemap lists the book's chapter pages at addresses that answer "404 Not Found"** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13789).

<a id="omp6"></a>
**OMP6 — Every book file address in the tags fails** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13444).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-09-26 at the checkouts' tips: ojs `d9b567efec`, omp
`187f0f40d`, ops `61cd158ce3`. Every claim was then driven on the three
apps on 2026-09-26, on scratch journals, presses and preprint servers
with throwaway accounts and read-only on `publicknowledge`; the `q` notes
record what the screens showed. Every opening of Settings › Website, the
Settings Wizard or Administration › "Site Settings" also answered 500 on
`GET $$$call$$$/grid/plugins/plugin-gallery-grid/fetch-grid`: the Plugin
Gallery's failure, *Plugins management*'s, not this feature's. The three
plugins are app-side copies in `plugins/generic/`; `googleAnalytics` is
byte-identical in the three apps (`diff -r`, locale files included),
`googleScholar` differs between OJS and OPS only by the OJS article
number branch, and OMP's `googleScholar` and `dublinCoreMeta` are
OMP's own code.

<a id="fn-a"></a>
**a** — Plugins: `DublinCoreMetaPlugin` (OJS, OMP), `GoogleScholarPlugin` (three apps), `GoogleAnalyticsPlugin` (three apps), each `extends GenericPlugin`, category `generic`. Display names `plugins.generic.dublinCoreMeta.name` "Dublin Core Indexing Plugin", `plugins.generic.googleScholar.name` "Google Scholar Indexing Plugin", `plugins.generic.googleAnalytics.displayName` "Google Analytics Plugin"; descriptions `plugins.generic.dublinCoreMeta.description` (OJS "…in article views…", OMP "…in monograph views…"), `plugins.generic.googleScholar.description`, `plugins.generic.googleAnalytics.description` ("Integrate OJS with Google Analytics…" in the three apps' `locale/en/locale.po`). The two indexing plugins declare `getContextSpecificPluginSettingsFile()` → `settings.xml` (`enabled` bool true), which `PluginSettingsDAO::installSettings()` writes for every new context; `googleAnalytics` has no settings file (`version.xml` `lazy-load` 1), so a new context has no `enabled` row. Each registers its hooks only when `getEnabled($mainContextId)`. OPS has no `plugins/generic/dublinCoreMeta`. Seed facts (2026-09-24): a preprint server ships no "Dublin Core Indexing Plugin"; the two indexing plugins arrive ticked on `publicknowledge` and every scratch context. Live-probed 2026-09-26 (Purpose; the plugins table; Rules 15, 18): notes q1, q17, q20.

<a id="fn-b"></a>
**b** — Settings access: `ManagementHandler::distribution()` behind `CanAccessSettingsPolicy` (the Journal identity spec's settings-access note). Settings Wizard: `AdminHandler::wizard()` (site admin only, `admin/contextSettings.tpl`), which builds the same `PKPSearchIndexingForm` against `contexts/{id}` of the chosen context and shows it on the side tab `indexing` (`manager.setup.searchEngineIndexing`) under the top tab `manager.setup` ("Journal Settings", OMP "Setup", OPS "Server Settings"); its "Plugins" tab loads `SettingsPluginGridHandler` for that context. The Appearance-and-theming spec (Rule 34) records the wizard's path and tabs. Live-probed 2026-09-26 (Actors preamble, rows 3–6): notes q22, q25.

<a id="fn-c"></a>
**c** — `PKP\components\forms\context\PKPSearchIndexingForm` (id `searchIndexing`, method PUT to the context API): group `search` labelled `manager.setup.searchEngineIndexing` "Search Indexing" with description `manager.setup.searchEngineIndexing.description` "Help search engines like Google discover and display your site. You are encouraged to submit your <a href="{$sitemapUrl}" target="_blank">sitemap</a>." (app locale files; `$sitemapUrl` is `$router->url($request, $context->getPath(), 'sitemap')`); `FieldText searchDescription` (`common.description` "Description", tooltip `manager.setup.searchDescription.description`, app locale, "journal" / "press" / "server"), `FieldTextarea customHeaders` (`manager.distribution.customHeaders` "Custom Tags", tooltip `manager.distribution.customHeaders.description`), both `isMultilingual`. Schema `lib/pkp/schemas/context.json`: both multilingual strings, `nullable`, no length or content rule. Tab: `lib/pkp/templates/management/distribution.tpl` (OPS `templates/management/distribution.tpl`, the same tab) `<tab id="indexing">`. Consumers of `searchDescription` besides Rule 9: the webFeed templates, OJS `announcementFeed` templates, OJS `templates/gateway/lockss.tpl` and `clockss.tpl`. `manager.setup.searchEngineIndexing.success` (OMP) is read by no code. Live-probed 2026-09-26 (Fields, the tab; Rules 9, 10, 24; Side effects): notes q11, q12, q25. Live-probed 2026-09-26 (Side effects), OJS: with "Letters about still water." saved, the LOCKSS and CLOCKSS pages showed it as their "Description" row once their boxes on Settings › Distribution › "Archiving" › "LOCKSS and CLOCKSS" were ticked and saved; before that both addresses landed on the journal's home page. The web feeds (RSS 2.0, Atom) and the OJS announcement feed carried the "Description" while "Journal Summary" was empty, falling back to English on a French read.

<a id="fn-d"></a>
**d** — `GoogleAnalyticsPlugin::getActions()` adds the `settings` `LinkAction` (`manager.plugins.settings` "Settings", `AjaxModal` titled `getDisplayName()`) only while `getEnabled()`. `manage()` with `verb=settings` builds `GoogleAnalyticsSettingsForm($this, $context->getId())`, with `$context = $request->getContext()`; on the site's Plugins tab no "Settings" was offered at all (A3, note f-a3). The form: `settingsForm.tpl` with `plugins.generic.googleAnalytics.manager.settings.description` (two paragraphs, the second on the "'Check Status' function"), `fbvElement type="text" id="googleAnalyticsSiteId"` labelled `…settings.googleAnalyticsSiteId` "Account number" with no `required` flag (the box carries the class `required`, which the page's own form check reads: an empty box is refused in the browser with "This field is required." and nothing is sent, while a box of spaces passes it and meets the server's check), `{fbvFormButtons}` ("OK", "Cancel") and `common.requiredField`; checks `FormValidator` required (`…googleAnalyticsSiteIdRequired` "Please enter an account number."), `FormValidatorPost`, `FormValidatorCSRF`; `execute()` tidies the value before storing it (note q22), and a value left with nothing is stored empty, which `registerScript()` treats as no number. On success `manage()` returns `JSONMessage(true)` with no `createTrivialNotification()`, unlike the Web Feed plugin's window. Live-probed 2026-09-26 (Actors rows 5, 6; the window; Rules 20, 21; Setting 6): notes q22, q23.

<a id="fn-e"></a>
**e** — `PKP\pages\sitemap\PKPSitemapHandler::index()` (no `authorize()` override, so `PKPHandler::authorize()` applies the site-access checks, and `PKPPageRouter::route()` those for a context that is not enabled, Rule 6): with no context `_createSitemapIndex()` lists `$request->url($context->getPath(), 'sitemap')` for `getContextDAO()->getAll(true)` (enabled contexts); with a context `_createContextSitemap()`, served `application/xml`, `Content-Disposition: inline; filename=sitemap.xml`, each entry `_createUrlTree()` with `loc` only. Shared entries in order: context home; `user/register` unless `disableUserReg`; `login`; `announcement` and `announcement/view/{id}` for every announcement of the context (`Announcement::withContextIds`, no date filter) when `enableAnnouncements`; `about` when `about` is not empty; `about/submissions`; `about/contact` when `mailingAddress` or `contactName`; `{path}` for each `NavigationMenuItem::NMI_TYPE_CUSTOM` item. Subclasses (`APP\pages\sitemap\SitemapHandler`, each overriding `_createContextSitemap()` and calling the parent first): OJS adds `search`, and unless `publishingMode == PUBLISHING_MODE_NONE`, once `filterByPublished(true)` finds an issue, `issue/current` and `issue/archive`, then per published issue (`ORDERBY_PUBLISHED_ISSUES`) `issue/view/{id}`, then every submission with `filterByCurrentPublicationStatus([STATUS_PUBLISHED])` (the collector's `getBestIds()`, its own query selecting the current publication's `url_path`, walked in batches of `SUBMISSIONS_PER_BATCH` 1000, each with one galley-collector `getBestIds()` query joined to `files` for the mimetype) as `article/view/{bestId}` followed by each current-publication galley, `article/download/{bestId}/{bestGalleyId}` built with `urlLocaleForPage: ''` for `application/pdf`, else `article/view/{bestId}/{bestGalleyId}`, then hook `SitemapHandler::createJournalSitemap` (3.5: the submissions per issue, `filterByIssueIds()` + `filterByStatus([STATUS_PUBLISHED])`); OMP adds `catalog`, each book with `filterByCurrentPublicationStatus([STATUS_PUBLISHED])` (3.5: `filterByStatus`), in the same batches, `catalog/book/{bestId}`, the current publication's chapters whose `isPageEnabled` setting or DOI is set (`ChapterDAO::getSourceChapterIdsWithPage()`) as `catalog/book/{bestId}/chapter/{sourceChapterId ?: chapterId}` (the id `CatalogBookHandler::setChapter()` looks up with `getBySourceChapterId()`), files of approved and available formats (`PublicationFormatDAO::getAvailableBestIds()`) with a direct sales price not null (OMP's own submission-file `Collector::filterByHasDirectSalesPrice()`, read with `getBestIds()`), `catalog/download/{bestId}/{formatBestId}/{fileBestId}` (`urlLocaleForPage: ''`) for `application/pdf`, else `catalog/view/…`, the file's best id its `pub-id::publisher-id` when the schema has it, then `catalog/newReleases`, each series `catalog/series/{path}` and each category `catalog/category/{path}`, hook `…createPressSitemap`; OPS adds `search` and each preprint with `filterByCurrentPublicationStatus([STATUS_PUBLISHED])` (3.5: `filterByStatus`), as OJS does its articles, `preprint/view/{bestId}` and its galleys, hook `…createServerSitemap`. pkp-lib `PKPSitemapHandler` adds `about/editorialMasthead` after `about/submissions`. The sitemap as of pkp/pkp-lib#13789 (main pkp-lib#13796, ojs#6077, omp#2577, ops#1508; 3.5 pkp-lib#13802, ojs#6078, omp#2578, ops#1509), read at the PR heads before their merge. `$request->url()` leaves `urlLocaleForPage` null, so `PKPPageRouter::url()` inserts the request's locale for a context with more than one locale (`_getLocaleForUrl()`). Chapter box `publication.chapter.hasLandingPage`. Registration labels `manager.setup.userRegistration`, `…enableUserRegistration`, `…disableUserRegistration` (app locale files). Live-probed 2026-09-26 (Rules 1–6): notes q2–q8.

<a id="fn-g"></a>
**g** — `PKPTemplateManager::initialize()` (`Application::isInstalled()`): `addHeader('searchDescription', '<meta name="description" content="' . $currentContext->getLocalizedData('searchDescription') . '" />')` when the requested page is `''` or `index` and the text is not empty, with no escaping (A1); `addHeader('generator', …)` with contexts `frontend` and `backend`, `__($application->getNameKey())` ("Open Journal Systems", "Open Monograph Press", "Open Preprint Systems") and `getCurrentVersion()->getVersionString(false)` (3.6.0.0 at these tips); `addHeader('customHeaders', $currentContext->getLocalizedData('customHeaders'))` when a context is set; with more than one of the context's (else the site's) supported locales, `language-{locale}` `<link rel='alternate' hreflang='…'>` per locale and `language-xdefault` (`urlLocaleForPage: ''`); with a context that is not enabled, `noindex` `<meta name="robots" content="noindex,nofollow" />` for `frontend` and `backend`. `addHeader()` defaults to the `frontend` context; `frontend/components/headerHead.tpl` prints `{load_header context="frontend"}`, `layouts/backend.tpl` `{load_header context="backend"}`. `getLocalizedData()` falls back through `getBestLocalizedData()` (the requested locale, then the primary one, then the first). Live-probed 2026-09-26 (Rules 7–11): notes q9–q13.

<a id="fn-h"></a>
**h** — Google Scholar: OJS and OPS `GoogleScholarPlugin::submissionView()` on `ArticleHandler::view` and `PreprintHandler::view` (the landing page only, with no galley), returning early when the second request argument is `version`; tags as the Fields table, from `$submission->getCurrentPublication()` and its `locale`: `citation_journal_title`, `citation_journal_abbrev` (`abbreviation`, else `acronym`, primary locale), `citation_issn` (`onlineIssn`, `printIssn`, `issn`) for `ojs2`; `citation_publisher` for `ops`; `citation_author` / `citation_author_institution` per `getAffiliations()` name; `citation_title` `getLocalizedFullTitle($publicationLocale)`; `citation_language`; OJS `citation_date` (`Y/m/d` of `datePublished` unless the issue's year differs, else the issue year, else the issue's date), `citation_volume` / `citation_issue` by `getShowVolume()` / `getShowNumber()`, `citation_firstpage` / `citation_lastpage` from `getStartingPage()` / `getEndingPage()` when `pages`, else `articleNumber` as first page (OJS only); OPS `citation_online_date`; `citation_doi`; `citation_{pubIdType}` per `pubIdPlugins`; `citation_abstract_html_url` (`$submission->getBestId()`, `urlLocaleForPage: ''`); `citation_abstract`; `citation_keywords` for `subjects` then `keywords` of the publication locale; per galley file `citation_pdf_url` (`application/pdf`, `…/download/{id}/{galley}`) or `citation_fulltext_html_url` (`text/html`, `…/view/{id}/{galley}`); `citation_reference` per `citations` (hook `GoogleScholarPlugin::references`). OMP `GoogleScholarPlugin::monographView()` on `CatalogBookHandler::book` (book and chapter pages), skipping any request whose arguments contain `version`: `citation_title` (chapter's on a chapter page), `citation_language`, `citation_publication_date` (`Y-m-d`; the chapter's date when `getEnableChapterPublicationDates()`), authors (`chapterAuthors` on a chapter page) with institutions, `citation_abstract`, `citation_doi` (the publication's), keywords, then for each of `availableFiles` matched to its format: on the book page files with no chapter, `citation_isbn` per identification code `02`/`15`, and `_setFileUrl()`; on a chapter page that chapter's files; then `citation_publisher`, `citation_issn` (series online ISSN), `citation_reference`. `_setFileUrl()` builds `catalog/download/{submission bestId}/{format bestId}/{file bestId}` (`urlLocaleForPage: ''`) and switches on the mimetype: `application/pdf` writes `citation_pdf_url`, `text/xml` and `text/html` `citation_fulltext_html_url`, any other none; it takes `$i` by reference, so each file gets a header name of its own (googleScholar pkp/googleScholar#42, omp#2577, as of pkp/pkp-lib#13789; before it, `case 'text/xml' or 'text/html'` read as `case true` and `$i` by value let one file of a kind win). `availableFiles` comes from the submission file `Collector`, ordered by `created_at` descending, so the last written is the file uploaded first; files sharing a `created_at` come in the database's order. `CatalogBookHandler::book()` puts every format file with a direct-sales price set ("Open Access" or "Direct Sales") in `availableFiles`, so a priced file takes part like a free one. OMP writes no `citation_{pubIdType}` tag (the Identifiers spec, "citation_urn" absent on a book page). Live-probed 2026-09-26 (Rules 12, 14, 16; the Google Scholar table): notes q14, q16, q18.

<a id="fn-i"></a>
**i** — Dublin Core: OJS `DublinCoreMetaPlugin::articleView()` on `ArticleHandler::view` (skipping `version` requests): `schema.DC` link; `DC.Contributor.Sponsor` (`supportingAgencies` per locale), `DC.Coverage`, `DC.Creator.PersonalName` (`getFullName(false, false, $publicationLocale)`), `DC.Date.created` (`datePublished`), `DC.Date.dateSubmitted`, `DC.Date.issued` (issue's `getDatePublished()`), `DC.Date.modified` (`lastModified`), `DC.Description` (abstract per locale, `strip_tags`), `DC.Format` (galley file mimetype), `DC.Identifier` (`urlPath` else id), `DC.Identifier.pageNumber`, `DC.Identifier.articleNumber`, `DC.Identifier.DOI`, `DC.Identifier.{pubIdType}`, `DC.Identifier.URI`, `DC.Language` (`rfc5646`), `DC.Rights` (`submission.copyrightStatement` "Copyright (c) {$copyrightYear} {$copyrightHolder}" when both, and `licenseUrl`), `DC.Source` (name, primary locale), `DC.Source.ISSN`, `DC.Source.Issue` / `DC.Source.Volume`, `DC.Source.URI` (OJS1), `DC.Subject` (subjects, keywords per locale), `DC.Title`, `DC.Title.Alternative`, `DC.Type` `Text.Serial.Journal` and `type` per locale, `DC.Type.articleType` (section title, primary locale). No tag reads `disciplines`, `rights` or `source`. OMP `monographView()` on `CatalogBookHandler::book` (book and chapter pages): the same set without the issue, format, pages, article number, ISSN and article-type tags, chapter values on a chapter page (`chapterAuthors`, chapter abstract, chapter DOI and pub IDs, chapter title), `DC.Source.URI` `url(…, ROUTE_PAGE, $press->getPath())`, `DC.Type` `Text.Book`. OMP `monographFileView()` on `CatalogBookHandler::view` (the inline viewer path of `CatalogBookHandler::download(…, true)`, reached before `PdfJsViewerPlugin`, which registers `Hook::SEQUENCE_LATE`): skips a format of another publication; `DC.Identifier` `{bestId}/{formatId}/{fileId}`, `DC.Identifier.pageNumber` (chapter's or publication's `pages`), `DC.Identifier.DOI` (`$submissionFile->getDoi() ?? ($chapter ? $chapter->getDoi() : $publication->getDoi())`), `DC.Identifier.ISBN` per format code `02`/`15`, `DC.Identifier.{pubIdType}` over `pubIdPlugins` (never assigned on this path, OMP7), `DC.Identifier.URI` `catalog/book/{bestId}/{formatId}/{fileId}`, `DC.Language` scheme `ISO639-1`, `DC.Source.ISSN` (`$series->getOnlineISSN()` only), `DC.Type` `Text.Chapter` always (OMP3); the view page's own address (`templates/frontend/components/downloadLink.tpl`) takes the book's, the format's and the file's `getBestId()`, while `DC.Identifier` uses `$publicationFormat->getId()`. Live-probed 2026-09-26 (Rules 12, 14, 16, 17; the Dublin Core table): notes q14, q16, q18, q19.

<a id="fn-j"></a>
**j** — Versions: OJS `ArticleHandler::view()` and OPS `PreprintHandler::view()`, on the landing branch, add `noindex` `<meta name="robots" content="noindex">` and `canonical` `<link rel="canonical" href="{current page}">` when the requested publication is not the current one, before the plugins' hook; on the galley branch they add `noindex` alone. OMP `CatalogBookHandler::book()` does the same for an earlier version. The plugins' own `version` check returns before writing any tag. Live-probed 2026-09-26 (Rule 13): note q15.

<a id="fn-k"></a>
**k** — `GoogleAnalyticsPlugin::register()` hooks `TemplateManager::display` (not under maintenance); `registerScript()` returns with no context, a router other than the page router, or an empty `googleAnalyticsSiteId`; otherwise `addJavaScript('googleanalytics', …)`, whose default context is `frontend`: a loader that inserts `https://www.googletagmanager.com/gtag/js?id=` + the stored number and calls `gtag('config', …)`. The site's pages have no context, so they never carry it. Live-probed 2026-09-26 (Rules 19, 22; Side effects): notes q21, q24.

<a id="fn-q1"></a>
**q1** — Live-probed 2026-09-26 (Purpose, the absence paragraph; the plugins table), all three apps, on a new scratch context of each, as its manager: under "Generic Plugins" OJS and OMP listed "Dublin Core Indexing Plugin" ticked (OJS "…in article views…", OMP "…in monograph views…"); every app listed "Google Scholar Indexing Plugin" ticked and "Google Analytics Plugin" unticked, with the descriptions the table quotes; OPS listed no Dublin Core row. Signed out, a posted preprint's page source held no "DC." tag and no Dublin Core schema link, and seven "citation_" tags; an OJS article page held 17 "DC." tags, an OMP book page 13.

<a id="fn-q2"></a>
**q2** — Live-probed 2026-09-26 (Rules 1, 2; the sitemap table), all three apps, signed out: `{journal address}/sitemap` answered `application/xml`, shown inline, Chromium printing "This XML file does not appear to have any style information associated with it. The document tree is shown below." above the tree; each entry held its address alone; the entries came in the table's order on every read, on contexts made with nothing enabled too. A submitted item, a scheduled one and a second context's item never appeared. On a press and a preprint server "Unpublish" ("Unpost") on the workflow removed the item at the next load and publishing again restored it. A scan of 14 other editorial, administration and public pages found no other link to the sitemap. OMP: a chapter with "Show this chapter on its own page…" ticked was listed and an unticked one was not; "Not Available" on the format, or "Not Available" in the file's terms, removed the file's entry and "Available" or "Open Access" restored it (the priced end not driven); a file still "Awaiting Approval" on its own row was listed. The seeded press listed "New Releases", both series and all seven categories; the seeded journal and server, holding the same categories, listed none. OPS listed both posted preprints and not the submitted or scheduled one. Test run 2026-11-12 (scenario 2, "A series"), OMP `main`, signed out, on a scratch press: the sitemap's entry after "New Releases", `{journal address}/catalog/series/sea-series`, opened a page at that address whose `h1` and last trail step were empty and whose `<title>` read "| {press name}", above "0 Titles", the heading "All Books" and "No titles have been published yet."; a series holding a published book showed the same empty heading and title above "1 Titles" and the book (the fault of [Sections](U17-sections.md#omp9)).

<a id="fn-q3"></a>
**q3** — Live-probed 2026-11-13 (Rule 2a) on PKP's default test dataset (`shared/playwright/checks/sync/pkp-lib-13789/walk.js`), OJS `main` with pkp/pkp-lib#13796, pkp/ojs#6077 and pkp/googleScholar#42 at their heads, before their merge: the sitemap listed both published articles of Vol. 1 No. 1, submission 1 by its "URL Path" `mwandenga-signalling-theory` (its second version, in the workflow with the path `mwandenga`, not), each followed by its PDF galley's download address; after submission 15 was published with no issue it was listed as `article/view/15`, and after submission 17 was unpublished it was gone. At the tip (ojs `3c99722dc8`, the same database) the sitemap listed the issue's page and no article or galley, as on 2026-09-26 on scratch journals and `publicknowledge`. OJS 3.5 with pkp/ojs#6078 lists the articles through their published issues, and refuses publishing with no issue ("The publication must be assigned to an issue").

<a id="fn-q4"></a>
**q4** — Live-probed 2026-09-26 (Rule 2b; Settings bullet 13), OJS: Settings › Distribution › "Access" offered "The journal will provide open access to its contents.", "The journal will require subscriptions to access some or all of its contents." and "OJS will not be used to publish the journal's contents online.", none selected on a new journal; the third saved removed "Current", "Archive" and the issue's page at the next load, and the first restored them.

<a id="fn-q5"></a>
**q5** — Live-probed 2026-09-26 (Rule 3; Settings bullets 9–12; A5), all three apps, the sitemap read signed out after each save: "Enable announcements" ticked with a current announcement and one that expired on 2020-01-31 listed "Announcements" and both, the expired one's address landing on the "Announcements" list; unticked, all three left. "The Journal Manager will register all user accounts. …" removed "Register", and "Visitors can register…" restored it. A text saved in "About the Journal" added its entry, and the text emptied and saved removed it. A "Custom Page" item placed in no menu was listed after "Contact", and its page opened. "Contact" was listed on every context; Settings › Journal › "Contact" with "Name" emptied refused "Save" with "This field is required." and "Please correct one error.", sending nothing, and a "Mailing Address" saved left the sitemap unchanged.

<a id="fn-q6"></a>
**q6** — Live-probed 2026-09-26 (Rule 4), OMP and OPS: with "URL Path" `sea-study` saved on a book and the book published, its entry and its chapter's and file's entries used `sea-study`; a preprint with the same "URL Path" was listed by its number (`preprint/view/5`), which led on to `preprint/view/sea-study`; listed by its "URL Path" since pkp/pkp-lib#13789 (note q26). On `publicknowledge` (English and French), all three apps: `{journal address}/en/sitemap` listed only "/en/" addresses and `/fr_CA/sitemap` only "/fr_CA/" ones; the address with no language led to the visit's language; a one-language scratch context's addresses carried none.

<a id="fn-q7"></a>
**q7** — Live-probed 2026-09-26 (Rule 5; Settings bullet 8), all three apps: `{site address}/index/sitemap` (served as `sitemap_index.xml`) listed one sitemap address per enabled context and left out a context not enabled; after the Site Administrator unticked "Enable this journal to appear publicly on the site" ("Enable this press…", "Enable this preprint server…") on "Hosted Journals" › "Edit" and saved, that context's entry left at the next load. A context with "Users must be registered and log in to view the journal site." saved stayed listed.

<a id="fn-q8"></a>
**q8** — Live-probed 2026-09-26 (Actors row 1; Rule 6; Settings bullet 7), all three apps: with "Users must be registered and log in to view the journal site." ("…view the press site.", "…view the server site.") ticked on screen, a signed-out read of the sitemap landed on Login with a return address, and on a context not enabled publicly on Login without one; signed in as the closed context's own Reader, and as the not-enabled context's own manager or Reader, the sitemap showed as Rule 2 says.

<a id="fn-q9"></a>
**q9** — Live-probed 2026-09-26 (Rule 7), all three apps: "Open Journal Systems 3.6.0.0", "Open Monograph Press 3.6.0.0" and "Open Preprint Systems 3.6.0.0" on the home, item, list, About, Login and Search pages, the Dashboard, a workflow page, Settings, the site's home and Login pages and Administration.

<a id="fn-q10"></a>
**q10** — Live-probed 2026-09-26 (Rule 8; Settings bullet 14), all three apps: on `publicknowledge` and on a two-language scratch context, English and French reads of every public page carried "en", "fr-CA" and "x-default" links, each to the same page in that language, "x-default" without a language; a search results page (`…/en/search/search?query=water`) linked `…/en/search/search`, `…/fr_CA/search/search` and `…/search/search`. A one-language context and the editorial pages carried none; the site's home and Login pages carried "fr-CA", "en" and "x-default".

<a id="fn-q11"></a>
**q11** — Live-probed 2026-09-26 (Fields, "Description"; Rule 9; A1), all three apps: the help text as quoted. "Letters about still water." saved gave `<meta name="description" content="Letters about still water." />` on the home page (`{journal address}/en` and `…/en/index`) and on no About, item, list, Login or Search page; read in French with the French box empty, the English text; with a French text saved, each language its own; emptied in both, no tag. A 20- and a 400-character text each gave "Saved", the tag holding all 400 characters. `The "Sea" journal` saved and reloaded as typed; the tag read `content="The "Sea" journal"`, which the browser took as "The " with the stray attributes `sea"` and `journal"`, nothing visible; `The "Sea" <b>journal</b> & more` showed `journal & more" />` above the home page's header.

<a id="fn-q12"></a>
**q12** — Live-probed 2026-09-26 (Fields, "Custom Tags"; Rule 10), all three apps: `<meta name="u20-check" content="custom">` and, on a second line, "Plain words", saved ("Saved"; the same after a reload), were printed in the hidden header of every public page read (home, About, item, list, Login, Search) and of no editorial page, Administration page, or site home or Login page. "Plain words" showed as the first line at the top left of each public page, above the header; the three alternate links and four theme style sheets that follow it in the page source sat in the page's body in the element inspector, and back in the hidden header once the box was emptied. Read in French with the French box empty, the pages printed the English box; with a French box saved, the French pages printed only the French one.

<a id="fn-q13"></a>
**q13** — Live-probed 2026-09-26 (Rule 11; Settings bullet 8), all three apps: with "Enable this journal to appear publicly on the site" unticked by the Site Administrator, the context's manager read `<meta name="robots" content="noindex,nofollow" />` on the home, item, Dashboard and Settings pages, and the Login page a signed-out visitor was sent to carried it too; ticked again, the tag was gone at the next load; an enabled context never carried it.

<a id="fn-q14"></a>
**q14** — Live-probed 2026-09-26 (Rule 12; the two tag tables; A6, A7, OMP1, OMP2, OMP6, OPS1), all three apps, signed out (the same tags as the context's Reader and manager), on scratch contexts in English and French: an item with a title and subtitle, two contributors with three affiliations, a marked-up abstract holding "&", subjects, keywords, two references, "Coverage" and "Type", a licence and a DOI prefix set before publishing, "URL Path" `sea-study`; on OJS "Pages" 12-20 in a published issue Vol. 3 No. 7 (2024); on OMP the formats "PDF", "PDF Two", "HTML", "Notes" (a Markdown file) and "Chapter PDF". Every row of the tables held as stated, at both ends where a row names a condition: ISSN none, print or online; "Journal Abbreviation" or initials; volume and number shown or hidden on the issue's "Issue Data"; "Pages" or "Article Number"; a DOI or none; an ISBN-13 on "PDF" or none; the issue's year against the publication date. "DC.Source.URI" read `{journal address}/{journal path}` on OJS, answering 404, and the press's home page on OMP. "citation_urn" and "DC.Identifier.URN" appeared after "Assign" on the item's Identifiers page. The published version's abstract, edited under "Warning: This version has been published. Editing it may impact the published content.", reached "citation_abstract" and "DC.Description" at the next load. An item submitted in French by an author whose names were entered in English: the page showed "Ada Author", both author tags "Ada" (A6). The abstract "The sea & its tides" read `content="The sea &amp;amp; its tides…"` (A7). OMP, no ISBN: one "citation_pdf_url" (the "PDF Two" file) and one "citation_fulltext_html_url" (the Markdown file); with an ISBN-13 on "PDF" alone, still one "citation_pdf_url" (OMP1, OMP2); every file address the tags named answered 500, the server logging "Typed property APP\pages\catalog\CatalogBookHandler::$publication must not be accessed before initialization" (OMP6; fixed 2026-10-05, f-omp6). OPS, on the preprint with a "URL Path": `preprint/view/sea-study/{galley}` redirected to `preprint/download/{number}/{galley}` and then to `preprint/download/sea-study`, the galley dropped, answering "404 Not Found"; without a "URL Path" the same links served the file (OPS1). OJS and OPS PDF addresses answered the file. Re-driven 2026-10-05 on OMP `main` after omp `8c807c919`, two runs, on a scratch press (book 50, with "PDF", "HTML", a Markdown "Notes" file and a "Chapter PDF" on chapter 9's page): the book page's "citation_pdf_url" `…/catalog/download/50/59/194` answered 200 `application/pdf` as an attachment, its "citation_fulltext_html_url" `…/catalog/download/50/61/196` 200 `text/markdown` as an attachment, the chapter page's "citation_pdf_url" `…/catalog/download/50/62/197` 200 `application/pdf`, each the same to a Googlebot and a plain user agent and sent inline with `?inline=1`; typed in the browser, the PDF addresses saved article.pdf (243 bytes) and the Markdown address notes.md (f-omp6). The field's label reads "Journal Initials" since pkp/ojs#5608, seen 2026-10-01 at the PR head `b5504f9f74`, before its merge ("Journal initials" until then).

<a id="fn-q15"></a>
**q15** — Live-probed 2026-09-26 (Rule 13), all three apps: after "Create New Version", a changed title and a publish, the first version's page (`…/version/{id}`, the id its link under "Versions" carries: 14 on OJS and OMP, 13 on OPS) carried no "citation_" or "DC." tag, a "robots" tag "noindex" and a "canonical" link to the current page (with the language in it); the current galley pages {OJS OPS} carried no plugin tag, the earlier version's galley pages the "robots" tag alone. OMP: the earlier version's file pages carried no tag at all; the Markdown file's earlier page and every download answered 500 (OMP6; fixed 2026-10-05, f-omp6). The current version opened at its own `…/version/{id}` address (18 on OJS and OMP, 17 on OPS) carried no plugin tag, "robots" or "canonical"; no page links to that address. On OPS, an earlier version opened by number on a preprint with a "URL Path" ended on "404 Not Found", the fault [Article landing page & reading](U13-article-landing-page-and-reading.md#ops2) records.

<a id="fn-q16"></a>
**q16** — Live-probed 2026-09-26 (Rule 14), all three apps: English and French interfaces gave the same tags, except "DC.Rights", which read "Copyright (c) {year} {journal name}" in English and "© {journal name} {year}" in French (OJS, OMP); Dublin Core wrote the abstract, subjects, keywords, supporting agencies, "Coverage", "Type" and the other title in French too, Google Scholar the submission language's only; an item submitted in French spoke French in either interface. A discipline ("marine science"), a "Rights" and a "Source" value appeared in no tag.

<a id="fn-q17"></a>
**q17** — Live-probed 2026-09-26 (Rule 15; Settings bullets 3, 4), all three apps: unticking asked, in a window headed "Disable", "Are you sure you want to disable this plugin?" (OK, Cancel), then showed "The plugin "…" has been disabled."; ticking asked nothing and showed "…has been enabled.". "Dublin Core Indexing Plugin" off: its tags and the schema link left the article, book, chapter and file pages at the next load and the Google Scholar tags stayed; with "Google Scholar Indexing Plugin" off, the reverse; both on again, every tag returned, in the same counts. OPS: Google Scholar alone, both ends.

<a id="fn-q18"></a>
**q18** — Live-probed 2026-09-26 (Rule 16; Settings bullet 15), OMP: on "Chapter One Tides" (its own page ticked, with its own abstract, contributor and file), the chapter's title, its contributor with his two affiliations and its abstract; "2023-11-02" in both date tags with chapter dates on, the book's "2024-03-05" with them off, and a chapter with no date of its own the book's; "citation_doi" the book's, "DC.Identifier.DOI" the chapter's; "DC.Identifier" and "DC.Identifier.URI" the book's and "DC.Type" "Text.Book"; keywords, subjects and references the book's; "citation_pdf_url" the chapter's own file and none of the book's. Saved unticked, the book page listed the chapter without a link and its address answered "404 Not Found"; ticked, the chapter's page carried its tags.

<a id="fn-q19"></a>
**q19** — Live-probed 2026-09-26 (Rule 17; OMP3, OMP5), OMP: every file page opened from the book page carried Dublin Core tags alone: "DC.Identifier" `sea-study/13/14`, "DC.Identifier.URI" `…/catalog/book/sea-study/13/14`, which opened the book's page with the book's own tags; "DC.Identifier.ISBN" "9780306406157" on the "PDF" file's page once saved; "DC.Identifier.pageNumber" "5-9" on the chapter's file and none on the whole-book files; "DC.Source.ISSN" the series' online ISSN; "DC.Type" "Text.Chapter" on every file page, while the book page read "Text.Book". The pages' viewer showed no file, the download answering 500 and the page script failing with "PDFJS is not defined" (OMP6; fixed 2026-10-05, f-omp6). "DC.Language" used the scheme "ISO639-1" there and "rfc5646" on the book page. Re-driven 2026-10-05 on OMP `main` after omp `8c807c919`, two runs, on a scratch press (book 50): with "PDF.js PDF Viewer" and "HTML Monograph File" enabled, the "PDF" (`…/catalog/view/50/59/194`), "HTML" (`50/60/195`) and "Chapter PDF" (`50/62/197`, from the book's and the chapter's page) links opened view pages answering 200 with "DC." tags and the Dublin Core schema link, no "citation_" tag and no "gs_meta_revision"; "DC.Identifier" `50/59/194`, `50/60/195`, `50/62/197`; "DC.Type" "Text.Chapter" on all three (OMP3); "DC.Identifier.pageNumber" "5-9" on the chapter's file; `…/catalog/book/50/62/197` opened the book's page with "DC.Identifier" "50" and "DC.Type" "Text.Book" (OMP5). The Markdown "Notes" link `…/catalog/view/50/61/196` downloaded notes.md and left the book page on screen. With both viewer plugins unticked on the press, the "PDF", "Chapter PDF" and "HTML" links downloaded article.pdf and article.html the same way; both were ticked again afterwards. Re-driven 2026-10-13 (Rule 17; the Dublin Core table's "DC.Identifier", "DC.Identifier.pageNumber", "DC.Identifier.DOI", "DC.Identifier.URN", "DC.Identifier.URI", "DC.Source.ISSN" rows; OMP3, OMP5, OMP7), OMP `main` on a scratch press (book 19: "PDF" with an ISBN-13, "HTML", a Markdown "Notes", "Chapter PDF" on chapter 1 with "Pages" 5-9, "Chapter Two PDF" on chapter 2 with none, series "Sea Series") and `stable-3_5_0` on PKP's default test dataset (book 14, as its Press Manager), two runs each, signed out. With the book's "URL Path" "sea-study" and the "PDF" format's "URL Path" "pdf" saved, the book page linked `…/catalog/view/sea-study/pdf/146` (main; `sea-study/pdf/108` on 3.5) and the other formats `sea-study/7/149`; those pages answered 200 with "DC.Identifier" `sea-study/4/146` (`sea-study/3/108`). A chapter's file view page carried the chapter's "DC.Title" and its one "DC.Creator.PersonalName" ("Chapter One Tides", "Ada Author"); a whole-book file's the book's title, all its authors and its "DC.Description". "DC.Identifier.ISBN" "9780306406157" on the "PDF" file's page, none on "HTML"; "DC.Identifier.pageNumber" "5-9" on "Chapter PDF" alone. DOIs (Settings › Distribution › "DOIs", prefix 10.1234, "Assign DOIs" on the DOIs page): with "Monographs" alone, whole-book files gave the book's DOI and chapter files none; with "Chapters" added, chapter files gave their chapter's DOI (3.5: only chapter 54, the one with its own page, received one); with "Files" added, every file its own. A series saved with "Online ISSN" "1234-5679" put it in "DC.Source.ISSN" on every view page; with only "Print ISSN" "0317-8471", no ISSN tag. `…/catalog/view/1/1/1` and `…/catalog/book/1` answered "404 Not Found" on OJS and OPS, both lines.

<a id="fn-q20"></a>
**q20** — Live-probed 2026-09-26 (Rule 18), all three apps: "Google Analytics Plugin" unticked on a new context, on `publicknowledge` and on the site's own Plugins list, its description as the plugins table quotes; the home, item and Login pages and the Dashboard held no "googletagmanager".

<a id="fn-q21"></a>
**q21** — Live-probed 2026-09-26 (Rule 19; Side effects), all three apps: ticked with no number saved, no page carried the script. With `G-TEST12345` saved, the home, item, Login, About, list, Search and Register pages carried the loader with "https://www.googletagmanager.com/gtag/js?id=" and the number, signed out, as the Reader and as the manager; the visible text of the page was unchanged; the browser requested `https://www.googletagmanager.com/gtag/js?id=G-TEST12345` and then `https://region1.google-analytics.com/g/collect?…tid=G-TEST12345…`. No script on the Dashboard, Settings, a workflow page, the statistics page, the user's profile, Administration, the site's home and Login pages, or another context's home page.

<a id="fn-q22"></a>
**q22** — Live-probed 2026-09-26, two runs (Actors rows 5, 6; the window; Rule 20; Setting 6), all three apps: unticked, the row had no actions; ticked, its arrow offered "Settings", which opened the window as described, "Account number" with no asterisk. "OK" on the empty box: "This field is required." under the box and no request sent; on a box of spaces: "Please enter an account number." in the same place and "Errors occurred processing this form" at the window's top; the window stayed open and nothing was stored either way. `'G-TEST12345';` and "OK": the window closed with no message and reopened, also after a reload, as `G-TEST12345`; `UA-12345-1` and a 252-character value were stored as typed; `'';` closed the window and reopened empty, with no script on any page. `G-CANCELLED1` and "Cancel": no question, nothing stored. The window's close button after a change asked "The data on this form has changed. Do you wish to continue without saving?", and leaving the page raised the browser's leave question; nothing stored. The Site Administrator on the Settings Wizard's "Plugins" tab got "Settings", "Delete" and "Upgrade" on the ticked row, and "Settings" opened the window showing `G-TEST12345`.

<a id="fn-q23"></a>
**q23** — Live-probed 2026-09-26 (Rule 21), all three apps: unticking asked the question of Rule 15 and then showed "The plugin "Google Analytics Plugin" has been disabled."; the row lost its arrow and "Settings", at once and after a reload; the home and item pages lost the script at the next load; ticked again, "Settings" showed `G-TEST12345` and the script returned.

<a id="fn-q24"></a>
**q24** — Live-probed 2026-09-26, two runs (Actors row 7; Rule 22; A3), all three apps, on sites hosting 12 contexts (a site with one journal was not reached): Administration › "Site Settings" showed "Plugins", with "Google Analytics Plugin" unticked under "Generic Plugins"; ticking it answered "The plugin "Google Analytics Plugin" has been enabled." and it stayed ticked after a reload; its arrow offered "Delete" and "Upgrade" only, ticked or not; the site's home page carried no script, for the Site Administrator and signed out. Restored to unticked, every row's box as before.

<a id="fn-q25"></a>
**q25** — Live-probed 2026-09-26 (Actors preamble, rows 3, 4; Fields, the tab; Rule 24; Side effects), all three apps: the heading, text and help texts as quoted, the "sitemap" link opening `{journal address}/en/sitemap` in a new tab. Distribution's tabs: OJS "License", "DOIs", "Search Indexing", "Payments", "Statistics", "Access", "Archiving"; OMP the first five; OPS "License", "DOIs", "Search Indexing", "Access", "Statistics". Every save showed "Saving" and then "Saved", one save storing both boxes; empty boxes, quote marks, markup and plain words were saved as typed. With English and French, "French" and "English" buttons sat above the form, "French" showing "Description in French" and "Custom Tags in French", each field reading "0/2 languages completed". A change typed and not saved survived a switch to another Distribution tab and back, and was dropped with no question on leaving or reloading the page. The Settings Wizard (Administration › "Hosted Journals", the row's arrow › "Settings wizard"; top tabs "Journal Settings" / "Setup" / "Server Settings", "Plugins", "Users"; side tab "Search Indexing") arrived with the journal's values; its "Save" gave "Saved", and the journal's own tab and home page showed the change. The journal's manager got the access-denied page at the wizard's address. At the tab's address the Site Administrator, the Journal Manager and the Editor (OJS, OMP) opened it; the Section Editor, an assistant, the Reviewer, the Author and the Reader got "The current role does not have access to this operation"; signed out, Login. A Site Administrator whose manager role was removed (the Reader role kept) opened the tab on OJS and got the access-denied page on OMP and OPS, while the wizard's "Save" worked on all three. No email reached the mail catcher, and no notification or activity-log entry followed a save.

<a id="fn-q26"></a>
**q26** — Live-probed 2026-11-13 at the heads of pkp/pkp-lib#13789's PRs, before their merge (`main`: pkp-lib#13796 `f897174fcf`, ojs#6077 `5cc7399191`, omp#2577 `26529ef4f`, ops#1508 `1c9b69faaf`, googleScholar#42 `b645175e70`; `stable-3_5_0`: pkp-lib#13802 `0e516aa368`, ojs#6078 `83dbc2ed20`, omp#2578 `dca7536625`, ops#1509 `beacc5fe51`, googleScholar#43 `efc2c086be`), and again at the later rounds' heads, the same entries on both lines (2026-11-16, `main`: pkp-lib `82c2903aca`, ojs `8f6f16d1cb`, omp `48bf6d99fe`, ops `9aeb9e58bc`; 3.5: pkp-lib `5e70462ba3`, ojs `234e91baa1`, omp `8b1b91a2ef`, ops `c583a9a0c3`; 2026-11-19, `main`: pkp-lib `3ea73a1a7e`, ojs `8f0315d177`, omp `0205259262`, ops `b98043c2c7`; 3.5: pkp-lib `9295edd4f0`, ojs `8d259b4c13`, omp `cf429621ae`, ops `080d12b9de`; googleScholar unchanged), all three apps, on PKP's default test dataset, signed out (`shared/playwright/checks/sync/pkp-lib-13789/walk.js`): every app's sitemap listed `about/editorialMasthead` after `about/submissions`; every entry answered 200, a PDF entry `application/pdf` after a 302 from its address with no language to the visit's language; every "citation_pdf_url" of every listed item page was in the sitemap. OJS: see note q3. OMP: after "Create New Version" on book 14 and the version published, its chapter entry stayed `catalog/book/14/chapter/54` and opened the chapter (the tip listed `…/chapter/72`, "404 Not Found"), the files listed at `catalog/download/14/4/{file}`; the book page tagged both whole-book PDFs (the tip one); the kept walks of the retired OMP1 and OMP2 showed an EPUB untagged beside the HTML file tagged, and two "citation_pdf_url", the file for sale included. OPS: preprint 19's new version published with "URL Path" `nineteen-v2` was listed as `preprint/view/nineteen-v2` followed by `preprint/download/nineteen-v2/21`; every preprint was followed by its PDF galley (the tip: the numbers alone, no galley). The suites' S1 on all three apps, OMP S2 and OJS S4 went red at the heads as these notes say, and green with this spec's tests (CI dispatch at the heads).

<a id="fn-q27"></a>
**q27** — Test run 2026-11-20 (Rule 12; scenario 6, "A book's several files"), OMP `main` at omp `bdfae3fe7`, on scratch press "Sea Letters" with its plugins as a new press has them, signed out in a second browser: the page of "Tide Tables" (formats "PDF", "PDF Two", "HTML", "Notes", no ISBN) carried two "citation_pdf_url", the download addresses of "PDF" and "PDF Two", and one "citation_fulltext_html_url", that of "HTML", none naming "Notes"; typed in, the PDF addresses saved article.pdf and replacement.pdf, while the HTML address started no download in 30 s and showed the file itself, heading "Article", its paragraph and the image "Figure 1", with nothing of the press's pages around it. Mechanism: OMP `HtmlMonographFilePlugin::downloadCallback()` on `CatalogBookHandler::download` echoes `HtmlGalleyHelper::getHTMLContents()` for any `text/html` file and returns, so the file is never sent as an attachment while the plugin is enabled.

<a id="fn-q28"></a>
**q28** — Live-probed 2026-12-04 (Rule 12; Fields, the rows "citation_date", "citation_online_date", "citation_publication_date", "DC.Date.created"; A8), OJS, OMP and OPS on `main`, two runs each seeding afresh, on scratch contexts read signed out and as the context's Reader (the same tags). Item A was published 2025-03-15 (OJS in Vol. 1 No. 1 (2025), issue published 2025-03-01; OMP with chapter dates on, chapter 1 on its own page with no date, chapter 2 on its own page dated 2025-04-01, and the formats "PDF", "HTML", "Notes" (Markdown), "Sold PDF" (Direct Sales, 25) and "Chapter PDF"); OJS item B was published 2026-01-15 in Vol. 1 No. 2 (2026). On each, "Create New Version" was pressed, the new version's title saved with " v2" and the version published on screen on 2026-12-04. With v1 alone the tags read its day (OJS A `citation_date` 2025/03/15, B 2026/01/15). With v2 unpublished every date tag and the title kept v1's. Published, v2's title and day: OJS A `DC.Date.created` 2026-12-04 and `citation_date` "2025", B `citation_date` 2026/12/04; OMP `citation_publication_date` and `DC.Date.created` 2026-12-04 on the book's page and chapter 1's, chapter 2's kept 2025-04-01 (its date copied into v2's chapter); OPS `citation_online_date` 2026/12/04. The page's date line read "2025-03-15 — Updated on 2026-12-04" (OMP "March 15, 2025 — Updated on December 4, 2026"; OJS B "2026-01-15 — Updated on 2026-12-04"), and the "Versions" list "2026-12-04 (Version of Record 1.1)" above "2025-03-15 (Version of Record 1.0)" ("Author's Original" on OPS); in the database v2's `date_published` was 2026-12-04 and v1's 2025-03-15. Mechanism, notes h and i: both plugins read `datePublished` of `getCurrentPublication()`, the latest published version. The published v2's title, edited under "Warning: This version has been published. Editing it may impact the published content.", reached `citation_title` and `DC.Title` at the next load. With "Dublin Core Indexing Plugin" unticked the Google Scholar tags stayed, and the other way round (OJS 13 GS and 19 DC tags, OMP book page 10 and 13). OMP, read on v2: the book page's two `citation_pdf_url` ("Sold PDF", "PDF") and one `citation_fulltext_html_url` ("HTML"), none for "Notes"; the PDF addresses saved article.pdf, the "Sold PDF" address and the format's own link landed on Login; the HTML address showed the file in the browser (no press header or footer, its image loaded) while "HTML Monograph File" was ticked, and with it unticked saved article.html as an attachment (`attachment;filename=article.html`) for a Googlebot client and the browser alike. Kept check `shared/playwright/checks/U20/INC1204/inc1204.js`.

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Scenarios 1 to 8 run on OJS, OMP and OPS and scenario 9 on OMP alone, each on scratch contexts of its own from `POST scenarios/context` (`docs/process/scenarios.md`), with throwaway `users[]` (password: the username twice, `docs/process/users.md`): a `manager` (the Journal Manager, Press Manager or Preprint Server Manager) in scenarios 1, 2 and 5 to 8, an `author` (`givenName` "Ada", `familyName` "Author") who submits every item, and in scenario 3 a `reader` and a `manager`; the Site Administrator of scenario 5 is the installer's `admin` (password `admin`), whom every scratch context enrols as a manager; the visitor is a second browser context, signed out. Items come from `POST scenarios/submission` by the `author`, `published: true`. No scenario passes `plugins`: every context has its plugins as a new context has them (`docs/process/seed-facts.md`: the two indexing plugins ticked, no Dublin Core row on a preprint server, "Google Analytics Plugin" unticked), and scenarios 6 and 8 change them on screen; "Description", "Custom Tags" and the Google Analytics window are typed on their own screens. Scenario 1: the context alone (a scratch context's "About the Journal" text is empty and its principal contact is "Site Admin", seed-facts). Scenario 2: `enableAnnouncements: true` with `announcements: [{title: "Call for Papers"}]`; "Tidal Patterns" published and "Draft Study" `submitted: true`; on OJS `issues: [{volume: 1, number: 1, year: 2024, published: true}, {volume: 1, number: 2, year: 2026}]`, "Tidal Patterns" with `issue` Vol. 1 No. 1, and "Future Tides" `published: true` with `issue` Vol. 1 No. 2, which leaves it scheduled; on OMP `categories: [{path: "cat-one", title: "Cat One"}]`, `series: [{path: "sea-series", title: "Sea Series"}]` and, on "Tidal Patterns", `publicationFormats: [{name: "PDF", file: "article.pdf"}]`, which the key builds approved and available with its file open access, and `chapters: [{title: "Chapter One Tides", page: true}, {title: "Chapter Two Calm"}]`; a second context with "Elsewhere" published (on OJS into its own `issues: [{volume: 1, number: 1, year: 2024, published: true}]`); the unpublish and the second publish are the screens'. Scenario 3: three contexts, `name` "Open Waters", "Members Only" with `restrictSiteAccess: true` and the `reader`, and "Hidden Bay" with `context.enabled: false` and the `manager`. Scenario 4: `publicknowledge`, read signed out (English and French are its interface languages, seed-facts), and a scratch context with its primary language alone. Scenario 5: a scratch context with its primary language alone and "Tidal Patterns" published. Scenario 6: `context` `name` "Sea Letters", `acronym` "SL"; "Tidal Patterns" with `abstract` "Tides follow the moon.", `citationsRaw` of two lines and `datePublished` `2024-03-05`, in the context's own first section ("Articles" on a journal); on OJS and OPS `keywords: ["tides"]` and `galleys: [{label: "PDF", file: "article.pdf"}]` (OPS `preprint.pdf`), on OJS with `issue` into `issues: [{volume: 1, number: 1, year: 2024, published: true}]`; on OMP `publicationFormats: [{name: "PDF", file: "article.pdf"}]` (a press refuses `keywords`), and a second book "Sale Tides" with `publicationFormats: [{name: "PDF", file: "article.pdf", price: "25"}]`, the file's terms "Direct Sales", and a third book "Tide Tables" with `publicationFormats: [{name: "PDF", file: "article.pdf"}, {name: "PDF Two", file: "replacement.pdf"}, {name: "HTML", file: "article.html"}, {name: "Notes", file: "notes.md"}]` (no ISBN: the key leaves a format's other boxes empty) and `mediaFiles: [{file: "figure.png"}]`, the image `article.html` names. Scenario 7: "Tidal Patterns" published with `datePublished` `2024-03-05`, on OJS with no `issue` (a seed without one publishes at once, `docs/process/scenarios.md`), on OMP with the "PDF" format of scenario 6 and `chapters: [{title: "Chapter One Tides", page: true}]`; no key makes a second version, so the new version is the screens' ("Create New Version"). Scenario 8: "Tidal Patterns" published. Scenario 9: no `manager`; `series: [{path: "print-series", title: "Print Series", printIssn: "0317-8471"}, {path: "online-series", title: "Online Series", onlineIssn: "1234-5679"}]` (`series[]` in `docs/process/scenarios.md`); "Tidal Patterns" with `series` "print-series", `urlPath` "sea-study", `abstract` "Tides follow the moon.", `contributors: [{givenName: "Ben", familyName: "Writer", email: …}]`, `publicationFormats: [{name: "PDF", file: "article.pdf", urlPath: "pdf"}, {name: "Chapter PDF", file: "article.pdf"}]` (`publicationFormats[]`, the same file) and `chapters: [{title: "Chapter One Tides", abstract: "Tides turn twice a day.", page: true, authors: [the `author`'s username], files: ["publicationFormats.1"]}]`; "Coastal Notes" with `series` "online-series" and the "PDF" format. The mail catcher is not read: nothing is emailed (Side effects).

<a id="fn-f-a1"></a>
**f-a1** — Note g: the "description" tag is built by string concatenation with no `htmlspecialchars()`, unlike every plugin tag (which escape their content); the context API's `PKPSchemaService::sanitize()` casts to string and strips nothing. A double quote therefore closes the attribute, and a ">" closes the tag, the rest printing as page text. Live-probed 2026-09-26, all three apps: note q11.
Issue report: [docs/issues/U20-A1-home-page-description-cut-at-quote-mark.md](../issues/U20-A1-home-page-description-cut-at-quote-mark.md), filed as [pkp-e2e#663](https://github.com/jardakotesovec/pkp-e2e/issues/663).

<a id="fn-f-a2"></a>
**f-a2** — Notes a, d: `plugins.generic.googleAnalytics.description` and `…manager.settings.description` in `plugins/generic/googleAnalytics/locale/en/locale.po`, identical in the three apps (a shared plugin tree); no code or template offers a "Check Status" action. The `…authorAccount*` strings of the same file are read by no code. Live-probed 2026-09-26, all three apps: notes q1, q20, q22 (the two texts as quoted).
Issue report: [docs/issues/U20-A2-analytics-plugin-texts-name-ojs-and-check-status.md](../issues/U20-A2-analytics-plugin-texts-name-ojs-and-check-status.md), filed as [pkp-e2e#667](https://github.com/jardakotesovec/pkp-e2e/issues/667).

<a id="fn-f-a3"></a>
**f-a3** — Note d: `getEnabled()` of a lazy-load plugin reads the site's own `enabled` row on the site's Plugins tab, so the box keeps its tick; `registerScript()` returns with no context, so the site's pages never carry the script (note k). The draft's reading of the code, that the ticked site row would offer "Settings" and its window fail for want of a journal, did not hold on screen: no "Settings" was offered, so no window opened. Live-probed 2026-09-26, two runs, all three apps: note q24.

<a id="fn-f-a4"></a>
**f-a4** — Note e: each app's `SitemapHandler` adds its own listing pages (OJS `search`, `issue/current`, `issue/archive`; OMP `catalog`, `catalog/newReleases`, series and category pages; OPS `search`). Live-probed 2026-09-26, all three apps: the journal's `catalog/category/applied-science`, the server's `preprints/category/applied-science` and its `preprints` list (headed "Archives") opened and were listed by no sitemap; `{press address}/search` opened "Search" and was not listed; the press listed its series and categories. Note q2.

<a id="fn-f-a5"></a>
**f-a5** — Note e: the announcement entries come from `Announcement::withContextIds` with no date filter, while the announcement's own page sends an expired announcement's reader to the list. Live-probed 2026-09-26, all three apps: note q5.
Issue report: [docs/issues/U20-A5-sitemap-lists-expired-announcements.md](../issues/U20-A5-sitemap-lists-expired-announcements.md), filed as [pkp-e2e#666](https://github.com/jardakotesovec/pkp-e2e/issues/666).

<a id="fn-f-a6"></a>
**f-a6** — Notes h, i: `citation_author` and `DC.Creator.PersonalName` read `getFullName(false, false, $publicationLocale)`, the name in the submission language only, with no fallback; the item's page falls back to the other language. The contributor copied from the submitting author holds the given name in the submission language and not the family name. Live-probed 2026-09-26, all three apps (Dublin Core on OJS and OMP), in either interface language: note q14.
Issue report: [docs/issues/U20-A6-author-tags-given-name-alone-other-language.md](../issues/U20-A6-author-tags-given-name-alone-other-language.md), filed as [pkp-e2e#671](https://github.com/jardakotesovec/pkp-e2e/issues/671).

<a id="fn-f-a7"></a>
**f-a7** — Notes h, i: the tags print `htmlspecialchars(strip_tags($abstract))`, and the stored abstract already holds "&" as `&amp;`, so it is escaped a second time. Live-probed 2026-09-26, all three apps (Dublin Core on OJS and OMP, and on a book file's page): note q14.
Issue report: [docs/issues/U20-A7-abstract-symbols-reach-search-tags-as-codes.md](../issues/U20-A7-abstract-symbols-reach-search-tags-as-codes.md), filed as [pkp-e2e#668](https://github.com/jardakotesovec/pkp-e2e/issues/668).

<a id="fn-f-a8"></a>
**f-a8** — Notes h, i: OJS and OPS `GoogleScholarPlugin::submissionView()`, OMP `GoogleScholarPlugin::monographView()` and both apps' `DublinCoreMetaPlugin` read the date from `$submission->getCurrentPublication()`, the latest published version, and its own `datePublished`; OJS `citation_date` then falls back to the issue's year when it differs from that date's year. Live-probed 2026-12-04, three apps, two runs: note q28. Searched pkp-lib for an issue on which date a versioned item's citation tags should carry ("google scholar version date", "citation_date new version"): none found. Seen first 2026-12-02 on the three apps while checking new versions, an item first published 2025-03-15 whose second version was published 2026-12-02.

<a id="fn-f-ojs1"></a>
**f-ojs1** — Note i: OJS `DublinCoreMetaPlugin` builds `DC.Source.URI` with `$request->getDispatcher()->url($request, ROUTE_PAGE, null, $journal->getPath(), urlLocaleForPage: '')`, the journal's path in the handler slot, so the address is `{journal address}/{journal path}`. Before commit `2c65b53000` "Show locale in url in multilingual contexts" (2024-04-16) it was `$request->url($journal->getPath())`, the home page; OMP's copy passes the path as the context. Live-probed 2026-09-26: the tag read `…/index.php/{path}/{path}` and answered 404; OMP's named the press's home page, 200 (note q14). Issue report: [pkp-e2e#1157](https://github.com/jardakotesovec/pkp-e2e/issues/1157) ([docs/issues/2026-09-26-ojs-dc-source-uri-404.md](../issues/2026-09-26-ojs-dc-source-uri-404.md)).

<a id="fn-f-omp3"></a>
**f-omp3** — Note i: `monographFileView()` always adds `DC.Type` `Text.Chapter`, while `monographView()` adds `Text.Book` on the book's page and on a chapter's page alike (it reads `isChapterRequest` for the other chapter tags). Live-probed 2026-09-26: notes q18, q19. Walked 2026-10-03, OMP `main` and `stable-3_5_0`, on PKP's default test dataset (`shared/playwright/checks/issues/book-file-page-type-chapter/walk.js`): book 14's chapter 1 page (`…/catalog/book/14/chapter/54`) carried "DC.Title" "Chapter 1: Mind Control—Internal or External?" and "DC.Type" "Text.Book"; the whole-book file's view page (`…/catalog/view/14/3/108`) carried the book's title and authors and "DC.Type" "Text.Chapter"; the book's page read "Text.Book" and the chapter file's view page "Text.Chapter".
Issue report: [docs/issues/U20-OMP3-book-file-page-type-chapter.md](../issues/U20-OMP3-book-file-page-type-chapter.md), filed as [pkp-e2e#669](https://github.com/jardakotesovec/pkp-e2e/issues/669).

<a id="fn-f-omp5"></a>
**f-omp5** — Note i: `monographFileView()` builds `DC.Identifier.URI` as `catalog/book/{bestId}/{formatId}/{fileId}`, an address `CatalogBookHandler::book()` answers with the book's page, where the file view is `catalog/view/…`. Live-probed 2026-09-26: note q19.
Issue report: [docs/issues/U20-OMP5-book-file-page-uri-names-book-page.md](../issues/U20-OMP5-book-file-page-uri-names-book-page.md), filed as [pkp-e2e#672](https://github.com/jardakotesovec/pkp-e2e/issues/672).

<a id="fn-f-omp6"></a>
**f-omp6** — Every `GET {press address}/catalog/download/{book}/{format}/{file}`, with or without `?inline=1`, current or earlier version, answered 500, the server logging "Typed property APP\pages\catalog\CatalogBookHandler::$publication must not be accessed before initialization"; the file's view page failed in the browser with "PDFJS is not defined" and "UnexpectedResponseException". The failure is in the book file download, which *Monograph landing page* owns; the tags merely name its addresses. Live-probed 2026-09-26: notes q14, q15, q19. Fixed by omp `8c807c919` (pkp/pkp-lib#13444): `CatalogBookHandler::download()` builds its `UsageEvent` with the local `$publication`. Re-driven 2026-10-05 on OMP `main`, two runs, on a scratch press, signed out (a browser, and a cookie-less client with Googlebot's and a plain user agent) and as the press's Reader: every address the book and chapter pages' "citation_pdf_url" and "citation_fulltext_html_url" give, and every format link's download address, current version and earlier (`…/catalog/download/{book}/version/{publication}/{format}/{file}`), with and without `?inline=1`, answered its file with 200, and no catalog address answered 500. The PDF view page rendered the PDF ("of 1", one page, no error bar), and both its bar's "Download" and the viewer's own "Download" saved article.pdf. Each download wrote a usage line (assocType 515 for a Book or Chapter Manuscript file, 531 for the default "Appendix" component). The page script still logs "PDFJS is not defined" on every PDF view page, which [Monograph landing page](U69-monograph-landing-page.md#a23) A23 records. Kept check `shared/playwright/checks/U20/S05/s05.js`; notes q14, q19.
Issue report: [pkp-e2e#282](https://github.com/jardakotesovec/pkp-e2e/issues/282) (closed 2026-10-05, fixed by omp `8c807c919`).

<a id="fn-f-omp7"></a>
**f-omp7** — Note i: `DublinCoreMetaPlugin::monographFileView()` writes the pub-ID tags in a loop over the `pubIdPlugins` template variable, which `CatalogBookHandler::download()` (the view page's path) never assigns (only `CatalogBookHandler::book()` does), so the loop never runs. Its condition, `$submissionFile->getStoredPubId(…) ?? $chapter ? $chapter->getDoi() : $publication->getStoredPubId(…)`, groups as `($submissionFile->getStoredPubId(…) ?? $chapter) ? … : …`: assigning the variable alone would make the view page of a whole-book file with a stored URN fail with a server error (`getDoi()` on a null chapter), and would give a chapter's file its chapter's DOI under "DC.Identifier.URN"; a fix needs both. The same code is on `stable-3_5_0`. Live-probed 2026-10-13, OMP `main` (scratch press, two runs) and `stable-3_5_0` (PKP's default test dataset, book 14, two runs), with the URN plugin on for "Chapters", "Publication Formats" and "Files" and URNs assigned to chapter 1, a chapter's file and a whole-book file: chapter 1's page carried "DC.Identifier.URN" with the chapter's URN, and every file's view page answered 200 with no "DC.Identifier.URN" tag. Kept check `shared/playwright/checks/U20/H13D/h13d.js`.
Issue report: [pkp-e2e#1050](https://github.com/jardakotesovec/pkp-e2e/issues/1050) ([docs/issues/U20-OMP7-book-file-page-urn-missing.md](../issues/U20-OMP7-book-file-page-urn-missing.md)).

<a id="fn-f-ops1"></a>
**f-ops1** — Note h: OPS `citation_fulltext_html_url` names `preprint/view/{bestId}/{galleyBestId}`; with a "URL Path" set, the redirect to the download address drops the galley. Live-probed 2026-09-26: note q14.
Issue report: [pkp-e2e#203](https://github.com/jardakotesovec/pkp-e2e/issues/203) ([docs/issues/U13-OPS2-OPS3-ops-number-address-url-path.md](../issues/U13-OPS2-OPS3-ops-number-address-url-path.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Search Indexing" tab | Settings › Distribution › "Search Indexing" | AFFM-093 |
| The Settings Wizard's "Search Indexing" side tab | Administration › "Hosted Journals" › "Settings wizard" › first tab › "Search Indexing" | AFFM-200 |
| The journal's sitemap and the site's index (shared entries) | {journal address}/sitemap · {site address}/index/sitemap | ROUTE-025 |
| The journal's sitemap {OJS} | issues, articles, galleys, Search | ROUTE-049 |
| The press's sitemap {OMP} | catalog, books, chapters, files, series, categories | ROUTE-068 |
| The preprint server's sitemap {OPS} | Search, preprints | ROUTE-084 |
| "Dublin Core Indexing Plugin" {OJS OMP}: its row and its tags | Settings › Website › "Plugins" › "Installed Plugins" › "Generic Plugins"; article, book, chapter and file pages | PLUG-014 |
| "Google Analytics Plugin": its row, its "Settings" window, its script | the same list; every public page | PLUG-015 |
| "Google Scholar Indexing Plugin": its row and its tags | the same list; article, preprint, book and chapter pages | PLUG-016 |

## Reference — code anchors

- Form and tabs: `lib/pkp/classes/components/forms/context/PKPSearchIndexingForm.php` · `lib/pkp/pages/management/ManagementHandler.php::distribution()` · `lib/pkp/pages/admin/AdminHandler.php::wizard()` · `lib/pkp/templates/management/distribution.tpl` · `ops/templates/management/distribution.tpl` · `lib/pkp/templates/admin/contextSettings.tpl` · `lib/pkp/schemas/context.json` (`searchDescription`, `customHeaders`)
- Sitemap: `lib/pkp/pages/sitemap/PKPSitemapHandler.php` · `ojs|omp|ops/pages/sitemap/{index,SitemapHandler}.php`
- Head tags: `lib/pkp/classes/template/PKPTemplateManager.php` (`initialize()`, `addHeader()`, `addJavaScript()`) · `lib/pkp/templates/frontend/components/headerHead.tpl` · `lib/pkp/templates/layouts/backend.tpl`
- Versions: `ojs/pages/article/ArticleHandler.php::view()` · `ops/pages/preprint/PreprintHandler.php::view()` · `omp/pages/catalog/CatalogBookHandler.php` (`book()`, `download()`)
- Plugins: `ojs|omp/plugins/generic/dublinCoreMeta/{DublinCoreMetaPlugin.php,settings.xml}` · `ojs|omp|ops/plugins/generic/googleScholar/{GoogleScholarPlugin.php,settings.xml}` · `ojs|omp|ops/plugins/generic/googleAnalytics/{GoogleAnalyticsPlugin,GoogleAnalyticsSettingsForm}.php` · `templates/settingsForm.tpl` · each plugin's `locale/en/locale.po`
- Access: `lib/pkp/classes/handler/PKPHandler.php::authorize()` · `lib/pkp/classes/security/authorization/RestrictedSiteAccessPolicy.php` · `lib/pkp/classes/core/PKPPageRouter.php` (`route()`, `url()`)
- Locale: `ojs|omp|ops/locale/en/manager.po` (`manager.setup.searchEngineIndexing*`, `manager.setup.searchDescription.description`, registration labels) · `lib/pkp/locale/en/{manager,common,submission}.po`
