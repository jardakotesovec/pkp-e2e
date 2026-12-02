# Visitors see an announcement title's "&", "<", ">" and quotes as HTML codes in its page's breadcrumb

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the page passes the title once, the breadcrumb escapes it)
- **Introduced** a direct commit, [909d50fe14](https://github.com/pkp/pkp-lib/commit/909d50fe14e3a289999eab482d747826daa53226) ("Escape announcement titles"; [a6dd6e243c](https://github.com/pkp/pkp-lib/commit/a6dd6e243cb1f923070d9eb1eda2c742fb02fd7a) on `stable-3_4_0`, first in 3.4.0-4) · 2023-09-15 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U12 [A24](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U12-announcements.md#a24)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A visitor who opens the page of an announcement titled "Call for papers
& reviewers" expects the breadcrumb's last item to read the title as
typed, as the page's heading does. It reads
`Call for papers &amp; reviewers` instead: each "&", "<", ">", double
and single quotation mark of the title shows there as `&amp;`, `&lt;`,
`&gt;`, `&quot;` and `&#039;`. The page escapes the title twice for the
breadcrumb; the fix takes one escape out and keeps the other.

Every visitor meets it, signed in or not, on every announcement whose
title holds one of those characters, a journal's and the site's own
alike, with the default theme. The title is right everywhere else on
the site, and nothing is lost.

## Impact

- **Lost**: the breadcrumb's last item as readable text; no stored
  data and no link.
- **Who**: every visitor of an announcement whose title holds one of
  the characters. An "&" is common in announcement titles. The default
  theme was walked; the Eidos theme on OJS `main` has no breadcrumb on
  this page, and the themes from the Plugin Gallery were not checked.
- **Way round**: nothing in the app corrects the breadcrumb; a manager
  can only leave the characters out of titles.

Low: a display fault in one breadcrumb.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, the context `publicknowledge`
  (OJS, OMP or OPS). "Enable announcements" is unticked there and the
  context holds no announcement.

Steps:

1. Sign in as `rvaca`.
2. Open Settings › Website › Setup › "Announcements". Tick "Enable
   announcements" and press "Save".
3. Press "Announcements" in the side menu. Press "Add Announcement",
   type `Call for papers & reviewers` in "Title" and press "Save".
4. Press "Add Announcement" again, type
   `Deadline <June> "final" & 'firm'` in "Title" and press "Save".
5. Sign out. On the home page (`/index.php/publicknowledge`) press
   "Announcements" in the header.
6. Press the title "Call for papers & reviewers". Read the breadcrumb
   above the announcement and its heading.
7. Go back to the Announcements page, press the title
   `Deadline <June> "final" & 'firm'` and read the same.

**Expected.** The breadcrumb's last item reads each title as typed, as
the heading does:

```
Home / Announcements / Call for papers & reviewers
Home / Announcements / Deadline <June> "final" & 'firm'
```

**Observed.** The headings read the titles as typed; the breadcrumbs
read:

```
Home / Announcements / Call for papers &amp; reviewers
Home / Announcements / Deadline &lt;June&gt; &quot;final&quot; &amp; &#039;firm&#039;
```

In the page source:

```html
<span aria-current="page">Call for papers &amp;amp; reviewers</span>
<h1> Call for papers &amp; reviewers </h1>
```

## Cause

`lib/pkp/templates/frontend/pages/announcement.tpl` line 16 escapes the
title before handing it to the breadcrumb component:

```smarty
{include file="frontend/components/breadcrumbs_announcement.tpl" currentTitle=$announcement->getLocalizedData('title')|escape}
```

The component, `frontend/components/breadcrumbs_announcement.tpl` line
29, escapes it again:

```smarty
<span aria-current="page">{$currentTitle|escape}</span>
```

Smarty's `escape` encodes an existing entity again, so "&" reaches the
page as `&amp;amp;` and the browser shows `&amp;`. Every breadcrumb
component escapes `currentTitle` itself (pkp-lib `breadcrumbs.tpl` and
`breadcrumbs_catalog.tpl`, OJS `breadcrumbs_issue.tpl` and
`breadcrumbs_article.tpl`), and the pages that include them pass the
raw value (OJS `issue.tpl`, `article.tpl` and `catalogCategory.tpl`,
pkp-lib `navigationMenuItemViewContent.tpl`). The announcement page is
the one that escapes first.

Commit 909d50fe14 ("Escape announcement titles", 2023-09-15) added the
page's `|escape`. The component had escaped `currentTitle` since 2019
(e59b23f255, `pkp/pkp-lib#4273`). The same day, "Apply escaping to
single-text fields" (ojs e9aabeed45, omp a5e53615e) doubled the
category page's breadcrumb escape the same way; `pkp/pkp-lib#10372`
reported that and was fixed in 2024 by dropping the page's `|escape`
(ojs 03971bf79c). An earlier fix of the same kind is
`pkp/pkp-lib#5547` (omp 77b70fac0, 2020, the category and series
breadcrumbs). The announcement page was not changed with either, and
the 2024 announcements rework (c9cda06979, `pkp/pkp-lib#10328`) kept
the line.

Reach:

- The announcement's own page, the one page that includes
  `breadcrumbs_announcement.tpl`: shared pkp-lib code, so the same on
  OJS, OMP and OPS (seen in the browser on all three). None of the apps
  overrides either template.
- The site's own announcements (`index/announcement/view/{id}`, on a
  site hosting two or more contexts): `AnnouncementHandler::view()`
  renders the same `announcement.tpl` for them (code).
- The browser title is escaped once, by line 12's `|escape` into
  `header.tpl`: the page head (`headerHead.tpl` line 14) prints
  `pageTitleTranslated` through `strip_tags` only (code; seen in the
  browser).
- Other includes pass an escaped value too, all of them into
  `header.tpl`: `catalogCategory.tpl` (OJS, OMP, OPS), OMP
  `catalogSeries.tpl`, OPS `sections.tpl` and the Lens Galley plugin's
  `issueGalley.tpl` and `articleGalley.tpl`. Since the page head does
  not escape again, none of their values is escaped a second time
  (code).

## Proposed fix

Drop the page's `|escape` from the breadcrumb include, so the
component escapes the title once. This is the fix `pkp/pkp-lib#10372`
made for the category page, and it matches how every other page passes
`currentTitle`
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/announcement-breadcrumb-title-html-codes/fix.diff)):

```diff
--- a/lib/pkp/templates/frontend/pages/announcement.tpl
+++ b/lib/pkp/templates/frontend/pages/announcement.tpl
@@ -13,7 +13,7 @@
 
 <div class="page page_announcement">
 
-	{include file="frontend/components/breadcrumbs_announcement.tpl" currentTitle=$announcement->getLocalizedData('title')|escape}
+	{include file="frontend/components/breadcrumbs_announcement.tpl" currentTitle=$announcement->getLocalizedData('title')}
 
 	{* Display book details *}
 	{include file="frontend/objects/announcement_full.tpl"}
```

The `|escape` on line 12's `header.tpl` include stays, since the page
head does not escape `pageTitleTranslated` itself.

Tried on `main` on OJS, OMP and OPS: with it, both breadcrumbs read the
titles as typed and the page source holds them escaped once
(`Call for papers &amp; reviewers`). A title holding a tag,
`<i>u12r9 markup</i> & co`, still shows as text in the breadcrumb, with
no element made from it. The Announcements page's own breadcrumb is
unchanged.

- **Alternatives**: dropping the component's escape instead would make
  `breadcrumbs_announcement.tpl` the one breadcrumb component that
  relies on its caller to escape. A theme that overrides
  `announcement.tpl` and passes the raw title, as 3.3's page does,
  would then print the title as HTML.
- **What goes with it**: no stored data changes. Themes that override
  `breadcrumbs_announcement.tpl` should keep the escape in it, as
  core's does. The diff applies as written on `stable-3_5_0`; on
  `stable-3_4_0` the line reads `getLocalizedTitle()|escape`, and the
  backport drops the same `|escape` there. A regression check: an
  announcement titled with "&", "<" and a quotation mark, its
  breadcrumb read on its page signed out.

Small: one escape removed from one line of a shared template.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/announcement-breadcrumb-title-html-codes/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/announcement-breadcrumb-title-html-codes/walk.js)
  (helpers in `lib.js` beside it), run on an install freshly loaded
  from PKP's default test dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/announcement-breadcrumb-title-html-codes/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). It takes steps 1 to 7
  through the screens and reads each announcement page's breadcrumb,
  heading and browser title as shown, then the page source of the same
  address. `WALK=neighbour` in front runs the extra check of the fix
  trial alone: steps 1 to 3 with the title `<i>u12r9 markup</i> & co`,
  then that announcement's page signed out.
- Tips: main OJS
  [1ecda99591](https://github.com/pkp/ojs/commit/1ecda99591ab1ec80e585e1ff776796c56f4f815),
  OMP [66cea36c7](https://github.com/pkp/omp/commit/66cea36c7aa53934b7af055d114215f7defa0b3b),
  OPS [aa1971d626](https://github.com/pkp/ops/commit/aa1971d6264bb0c19a391ff1ecb1e05a7585a38b),
  lib/pkp [371581be02](https://github.com/pkp/pkp-lib/commit/371581be02ac47e2430a8eece95ebc7cc41f450a);
  3.5 OJS [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7),
  OMP [ba0940440](https://github.com/pkp/omp/commit/ba09404403ce2e0fe1c3435cbf380b983bcb5451),
  OPS [36393b60f6](https://github.com/pkp/ops/commit/36393b60f60e0b7e669e330db034d2a46f47974d),
  lib/pkp [c0a2734ef7](https://github.com/pkp/pkp-lib/commit/c0a2734ef77322165a1ccebd2aa28ddcc718662a);
  3.4 OJS 5562ca3959, OMP 1234b7feda, OPS ae94f46ceb, lib/pkp
  [5b230850d8](https://github.com/pkp/pkp-lib/commit/5b230850d8310d002fddd37b6da46901cc90f3a1);
  3.3 OJS 93dbc583ca, OMP b94ac30dfd, OPS 5489f8f980, lib/pkp
  [53192a9bd9](https://github.com/pkp/pkp-lib/commit/53192a9bd940529d47474efbc41b3808438a5d6f).
  Dataset pkp/datasets f1926a14 (2026-12-02), PostgreSQL, PHP 8.3.
- Code reads: `announcement.tpl` lines 12 and 16 and
  `breadcrumbs_announcement.tpl` line 29 in lib/pkp on each branch;
  the apps' own `templates/` on each branch (`upstream/stable-3_4_0`,
  `upstream/stable-3_3_0` in the app checkouts) hold no copy of either
  file. `headerHead.tpl` line 14; `AnnouncementHandler::view()` (the
  site's announcements match `assocId` null with no context);
  every `{include}` in the OJS, OMP, OPS and pkp-lib templates, plugins
  included, that passes a value through `|escape` (the list in the
  Cause). Eidos:
  `plugins/themes/eidos/templates/frontend/pages/announcement.blade`
  passes the title to `x-layout.basic`, which has no breadcrumb; how
  that layout prints a title holding "&" was not checked.
- Introduced: `git log -S"getLocalizedTitle()|escape}"` on
  `announcement.tpl` finds 909d50fe14 for the breadcrumb include (and
  4ec0d60c8a, 2019, for the header include, which is right); today's
  line blames to c9cda06979, which renamed `getLocalizedTitle()` to
  `getLocalizedData('title')`. The GitHub API lists no PR for
  909d50fe14 or a6dd6e243c. The category change is ojs e9aabeed45
  (`stable-3_4_0`: 580edcc33b) and omp a5e53615e (440fc7f45); the
  `pkp/pkp-lib#10372` comment names ojs cd1b7b512d, omp c3cd4117b2 and
  ops 7acd68a580 as its 3.4 fix.
- Upstream: searched pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library for an announcement breadcrumb, an announcement title
  with "&amp;" or an ampersand, `breadcrumbs_announcement`,
  `announcement.tpl` with `currentTitle`, double-escaped breadcrumbs
  and announcement titles. `pkp/pkp-lib#10372`, `#5547`, `#5559` and
  `#1373` are breadcrumb double escapes on other pages, closed;
  `pkp/pkp-lib#12625` (open) lists missing escapes, not this one.
- Not driven: the site's own announcements; the Eidos theme; themes
  from the Plugin Gallery.
