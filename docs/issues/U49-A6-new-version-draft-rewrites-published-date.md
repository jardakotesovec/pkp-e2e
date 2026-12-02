# Creating a new version, still unpublished, makes the reader page say "Published {today} — Updated on {real date}"

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the first version is taken by list order, not by date)
- **Introduced** `pkp/ojs#3131`, `pkp/omp#979`, `pkp/ops#158` for `pkp/pkp-lib#5328` · [9fcf842157](https://github.com/pkp/ojs/commit/9fcf84215758ec5d22128d2cb40574bb3a4b4378) · 2021-05-04 · Nate Wright (NateWr)
- **Upstream** `pkp/pkp-lib#13245` (open) reports this fault on OJS's article page and names this cause; it also asks about versions published out of order. Its fix, PR `pkp/ojs#5929` (open, not yet in main), changes the OJS handler on `stable-3_5_0` alone and has no fallback when no version is published. This report adds OMP, OPS and `main` (where OJS's Eidos theme also reads the wrong date), the saved-date behaviour, and a fix for all three apps with that fallback
- **Tracked in** spec U49 [A6](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#a6)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-02: the fault is unchanged on `main` and 3.5. Newly
established: the first date is the day of the visit, not the day the
new version was made; a date saved in the new version's own date box
changes the line (steps 8 to 10); no screen deletes a version, only the
REST API does; on `main`, OJS's new Eidos theme reads the same wrong
value; and `pkp/ojs#5929` was opened as a fix for OJS 3.5.

## Summary

An editor who presses "Create New Version" on a published article, book
or preprint changes its public page at once, before the new version is
published. The date under "Published" ("Posted" on a preprint server)
changes from the real date to "{the day the page is read} — Updated on
{the real date}". The page still shows the old version, and its
"Versions" list gains no entry.

The first date is not the day the draft was created: it is the date of
each visit, so it moves forward every day until the new version is
published.

A date saved in the new version's own publication date box changes the
line while the version stays unpublished. A date earlier than the real
one makes the line read "{the saved date} — Updated on {the real
date}"; the same date or a later one gives back the real date alone;
emptying the box brings the day of the visit back.

## Impact

- **Lost.** The publication date a reader sees on the item's own page,
  and on OJS `main`'s Eidos theme in its "… views and … downloads since
  {date}" line. Listings, search results, feeds, OAI-PMH, the DOI
  deposits, the page's citation tags ("citation_date",
  "DC.Date.created") and "How to cite" keep the real date.
- **Who.** Every reader of a published item for which an editor has
  started a new version and not yet published it, on any install; no
  setting is needed.
- **Way round.** Only for the editor, who is not told. Publishing the
  new version restores the line. No screen deletes a version, but a
  manager or production editor can delete the draft through the REST
  API (`DELETE /api/v1/submissions/{submissionId}/publications/{publicationId}`),
  which restores it too. Saving a date on or after the real one hides
  the fault, but the new version is then published with that date
  unless the editor changes it again.

Medium: the date readers see is wrong, silently, for as long as a new
version stays a draft, which lifts it from low; it stays below high
because the dates indexes read are right. If the citation tags, the
"How to cite" block or the DOI deposits carried the false date, it
would be high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, freshly loaded. The steps use
  one published item per app, each in one version:
  - OJS: submission 17, "Antimicrobial, heavy metal resistance and
    plasmid profile of coliforms isolated from nosocomial infections in
    a hospital in Isfahan, Iran"; reader page
    `/index.php/publicknowledge/article/view/17`.
  - OMP: submission 14, "From Bricks to Brains: The Embodied Cognitive
    Science of LEGO Robots"; reader page
    `/index.php/publicknowledge/catalog/book/14`.
  - OPS: submission 2, "The Facets Of Job Satisfaction: A Nine-Nation
    Comparative Study Of Construct Equivalence"; reader page
    `/index.php/publicknowledge/preprint/view/2`.
- The dataset dates each item the day the dataset was built. Steps 2
  to 4 give it a fixed past date, so that the dates below differ from
  the day of the walk.

1. Sign in as `dbarnes` and open the submission's workflow,
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=<id>`.
2. Press "Unpublish" (OPS: "Unpost") and the same in the window that
   asks "Are you sure you don't want this to be published?".
3. Under "Publication" ("Preprint" on OPS) open "Publication Settings"
   (OJS), "Catalog Entry" (OMP) or "Preprint entry" (OPS), type
   2024-12-31 in "Publication Date" (OMP: "Date Published", OPS: "Date
   Posted") and press "Save". [3.5: on OJS the page is "Issue" and the
   box "Date Published".]
4. Press "Schedule For Publication" (OJS), "Publish" (OMP) or "Post"
   (OPS), then "Publish" ("Post") in the window that asks.
5. Signed out, open the reader page. Under "Published" ("Posted") it
   reads "2024-12-31" (OMP: "December 31, 2024").
6. As `dbarnes`, under "Publication" ("Preprint"), press "Create New
   Version". The window offers the published version to copy from, its
   stage and "Minor Revision"; keep them and press "Confirm". [3.5: the
   "Create New Version" button on the publication's "Title & Abstract"
   page, then "Yes".]
7. Signed out, open the reader page again.

**Expected:** the line is unchanged, "2024-12-31" (OMP: "December 31,
2024"), as the page still serves the one published version.

**Observed** (walked on 2026-12-02):

```
OJS  Published  2026-12-02 — Updated on 2024-12-31
OMP  Published  December 2, 2026 — Updated on December 31, 2024
OPS  Posted     2026-12-02 — Updated on 2024-12-31
```

The page otherwise still shows version 1.0, and its "Versions" list
holds "2024-12-31 (Version of Record 1.0)" ("Author's Original 1.0" on
OPS) alone.

The new version's own date box, continuing from step 7:

8. As `dbarnes`, open the new version's "Publication Settings" (OJS),
   "Catalog Entry" (OMP) or "Preprint entry" (OPS) page under
   "Publication" ("Preprint"), type 2024-11-30 in its date box and
   press "Save". [3.5: on OJS the page is "Issue".]
9. Signed out, open the reader page.
10. Repeat steps 8 and 9 with 2025-01-31, then with the box emptied.

**Expected:** the line stays "2024-12-31" each time, as the new version
is still unpublished.

**Observed** (walked on 2026-12-02): each save answered with the date
stored, and the workflow kept offering "Publish" ("Post"):

```
saved        OJS, OPS line                         OMP line
2024-11-30   2024-11-30 — Updated on 2024-12-31    November 30, 2024 — Updated on December 31, 2024
2025-01-31   2024-12-31                            December 31, 2024
emptied      2026-12-02 — Updated on 2024-12-31    December 2, 2026 — Updated on December 31, 2024
```


## Cause

The reader page handlers pick the "first" version as the earliest by
date among all of the submission's versions, unpublished ones included,
and a version that was never published has no date:

```php
// ojs pages/article/ArticleHandler.php, ArticleHandler::view()
// (the same in omp CatalogBookHandler::book() and ops PreprintHandler::view())
// Get the earliest published publication
$firstPublication = $article->getData('publications')->reduce(function ($a, $b) {
    return empty($a) || strtotime((string) $b->getData('datePublished')) < strtotime((string) $a->getData('datePublished')) ? $b : $a;
}, 0);
```

[ArticleHandler.php L275–278](https://github.com/pkp/ojs/blob/1ecda99591/pages/article/ArticleHandler.php#L275-L278),
[CatalogBookHandler.php L208–211](https://github.com/pkp/omp/blob/66cea36c7/pages/catalog/CatalogBookHandler.php#L208-L211),
[PreprintHandler.php L188–191](https://github.com/pkp/ops/blob/aa1971d626/pages/preprint/PreprintHandler.php#L188-L191).

`Repository::version()` in pkp-lib copies a version "without the
datePublished", so the new draft's date is null. `strtotime('')` is
`false`, and in PHP `false < 1735603200` is true, so the draft wins the
comparison and becomes `$firstPublication`. The templates
(`article_details.tpl`, `monograph_full.tpl`, `preprint_details.tpl`)
then see that the shown version is not the first and print
`submission.updatedOn` with the draft's date as the first date. That
date is null, and pkp-lib's `date_format` modifier
(`PKPTemplateManager::smartyDateFormat()`, `new Carbon($string)`)
formats null as the current time.

The reduce replaced 3.3's `reset(...->getData('publications'))`, the
first version in list order, when the handlers moved to repositories
(`pkp/pkp-lib#5328`; at those commits the files were still
`ArticleHandler.inc.php`, `CatalogBookHandler.inc.php` and
`PreprintHandler.inc.php`). Its comment states the intent, "the
earliest published publication", but nothing restricts it to published
versions.

Reach:

- Only the visible date lines. `$firstPublication` is assigned by these
  three handlers and read by the three templates and, on OJS `main`, by
  the Eidos theme's metrics block
  ([metrics.blade L14](https://github.com/pkp/ojs/blob/1ecda99591/plugins/themes/eidos/templates/components/metadata-blocks/metrics.blade#L14)),
  which formats its date through the same `smartyDateFormat()` (read in
  the code; the theme was not walked, and the block shows only when the
  views or downloads count is empty). Everything else reads the shown
  or the current version's own date, and creating a version leaves the
  submission's current version on the published one: the issue table of
  contents, catalog and preprint listings and search results, the
  feeds, OAI-PMH, JATS, the DOI deposits (`ArticleCrossrefXmlFilter`
  takes the publication's own `datePublished`), the sitemap and the
  citation tags; "How to cite" takes `getOriginalPublication()`, which
  reads published versions only (read in the code). The page's head
  kept the real date while the line read the day of the visit (seen in
  the browser).
- Every theme that prints the line from `$firstPublication`; the
  default themes were seen in the browser, themes outside the app
  repos were not read.
- Any unpublished version with a date earlier than the first published
  one wins the same way, which is what a date saved in the new
  version's own box does (steps 8 to 10). The comparison is strict, so
  a saved date equal to the real one loses and the line keeps the real
  date (read in the code).
- Not reached: OMP's chapter pages take their first date from
  `getChaptersFirstPublishedDate()`, which reads published versions
  only (read in the code).

## Proposed fix

Recommended: in each of the three handlers, choose the first version
among the published versions only, and fall back to the shown version
when none is published (an editor's preview of a scheduled item)
([fix-ojs.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/new-version-draft-rewrites-published-date/fix-ojs.diff),
[fix-omp.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/new-version-draft-rewrites-published-date/fix-omp.diff),
[fix-ops.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/new-version-draft-rewrites-published-date/fix-ops.diff)):

```diff
-        // Get the earliest published publication
-        $firstPublication = $article->getData('publications')->reduce(function ($a, $b) {
+        // Get the earliest published publication. Only published versions
+        // count: a new version has no date until it is published, and an
+        // empty date would win the comparison.
+        $firstPublication = collect($article->getPublishedPublications())->reduce(function ($a, $b) {
             return empty($a) || strtotime((string) $b->getData('datePublished')) < strtotime((string) $a->getData('datePublished')) ? $b : $a;
-        }, 0);
+        }, 0) ?: $publication;
```

(OMP: `$submission` and `$this->publication`; OPS: `$preprint` and
`$publication`.) The handler is where `$firstPublication` is made, so
every theme gets the right version without a template change.
`getPublishedPublications()` is what the "Versions" list already uses
to mean "published", and the comparison stays what the introducing
change meant: the earliest date among published versions, which is
also what `pkp/pkp-lib#13245` expects for versions published out of
order. It also covers the Eidos metrics block on OJS `main`.

The same reduce is copied into three handlers. A shared method on
`PKPSubmission`, beside `getOriginalPublication()`, would hold the
comparison once, but each handler would still have to call it, so it
touches pkp-lib and the same three handlers. The per-app change is
recommended as the smaller one; the shared method is the better choice
if the team wants themes and plugins to have one call for "the first
published version".

Tried on `main`, all three apps, on 2026-10-02: step 7 read the
unchanged "2024-12-31" ("December 31, 2024"). After the new version was
published, the page read "2024-12-31 — Updated on 2026-10-02" and the
older version's page "2024-12-31", the same with and without the fix.
The handlers have changed since (OJS's for the Eidos theme among
others), but the reduce lines are the same and the three diffs still
apply to `main`; the trial predates Eidos.

**Alternatives:**

- `pkp/ojs#5929` sorts the published versions by date and takes the
  first, the same choice as the recommendation. It has no fallback:
  when no version is published, `$firstPublication` is null, and the
  template calls `getId()` on it whenever the shown version has a date,
  as on an editor's preview of a dated, unpublished first version, and
  on `main` the Eidos metrics block calls `getData()` on it as well
  (read in the code). It covers OJS 3.5 alone; OMP, OPS and `main` need
  the same change.
- `$submission->getOriginalPublication()` in pkp-lib, which "How to
  cite" already uses: one call instead of the reduce, but it takes the
  published version with the lowest ID, not the earliest date, so a
  version published out of order would give a different first date
  from the one the line means. Whether that ID order is a fault of its
  own, for "How to cite" on versions published out of order, was not
  traced.
- Guard the templates against a null first date: each theme, including
  third-party ones, would need it, and the handler would still name a
  draft as the first version.

**What goes with it:**

- Nothing to repair. No API or hook changes.
- A date saved in an unpublished version's own date box no longer
  reaches the line, early or late.
- A version unpublished after a later one was published no longer
  counts as the first, so the later version's page reads its own date
  alone rather than "{the unpublished version's date} — Updated on
  {its date}". That matches what the reader can still open.
- A backport: the changed lines are the same on 3.5 and 3.4. On 3.5 the
  OJS and OMP diffs need `patch` rather than `git apply`, as the
  surrounding lines differ.
- A test: reader page unchanged after "Create New Version".

Medium: each change is one line, but in three handlers in three repos
(four with pkp-lib if the shared method is chosen), each with its own
test; the number of repos is what puts it above small.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/new-version-draft-rewrites-published-date/walk.js)
  takes steps 1 to 7 on OJS, OMP and OPS on an install freshly loaded
  from the default dataset, and with `PHASE=typed`, run next on the
  state they leave, steps 8 to 10:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> [PHASE=typed] node bin/probe.js all shared/playwright/checks/issues/new-version-draft-rewrites-published-date/walk.js`.
  Before step 8 it moves the new version's `created_at` and
  `last_modified` (3.5: `last_modified`, it has no `created_at`) to
  2025-06-01 by SQL, to rule them out as the source of the first date:
  the page still read "2026-12-02 — Updated on 2024-12-31" ("December
  2, 2026 — …").
- Where the walk differed from the Steps: the reader pages are read in
  a fresh signed-out browser while `dbarnes` stays signed in elsewhere.
  On 3.5 the lines read the same; the page shows no "Versions" list
  while one version is published.
- Seen in the browser on other dates: the page's head kept the real
  date with the draft in place on 3.5 (2026-10-02) and on `main`
  (2026-12-02, on a journal, press and server of the campaign's own
  rather than the dataset): OJS `DC.Date.created` and `citation_date`,
  OMP `DC.Date.created` and `citation_publication_date`, OPS
  `citation_online_date`.
- Unverified: the "How to cite" block, read in the code only. That the
  first date moves forward each day was not watched, since a walk
  cannot move the clock; it follows from the backdated read above and
  `smartyDateFormat()`'s `new Carbon($string)`. A saved date equal to
  the real one, read in the code only. That a saved date becomes the
  new version's publication date when it is published is read in the
  code (`Repository::setStatusOnPublish()` in each app keeps a date
  already set). The REST API delete, read in the code only. The Eidos
  theme was not walked.
- Walked on `main` and `stable-3_5_0` (OJS, OMP, OPS), PostgreSQL;
  nothing here depends on the database. Datasets: pkp/datasets fetched
  at f1926a14 (2026-12-02).
- Tips: OJS `main` 1ecda99591, OMP `main` 66cea36c7 and OPS `main`
  aa1971d626 (lib/pkp 371581be02); `stable-3_5_0` OJS 39e61ecc49, OMP
  ba09404403, OPS 36393b60f6 (lib/pkp c0a2734ef7); `stable-3_4_0` OJS
  5562ca3959, OMP 1234b7fed, OPS ae94f46ceb (lib/pkp 5b230850d8);
  `stable-3_3_0` OJS 93dbc583ca, OMP b94ac30df, OPS 5489f8f980 (lib/pkp
  53192a9bd9).
- Code reads: the reduce in the three handlers, the date line in the
  three templates, `smartyDateFormat()` and pkp-lib
  `Repository::version()` (`setData('datePublished', null)`) on `main`,
  3.5 and 3.4, the same on all three; the three 3.3 handlers
  (`reset(...->getData('publications'))`). On `main`: the Google
  Scholar and Dublin Core plugins, the Citation Style Language plugin,
  `PKPSubmission::getOriginalPublication()` (lowest ID among published
  versions), the apps' `Repository::setStatusOnPublish()`, the summary
  templates (`article_summary.tpl`, `monograph_summary.tpl`,
  `preprint_summary.tpl`, each the current version's date), the web
  feed templates, `ArticleCrossrefXmlFilter`, and
  `PKPSubmissionController::deletePublication()` (refuses only a
  published version; production-stage roles). After the walk the
  submissions' current version was still the published one (database
  read). A search of the three app repos and pkp-lib for
  `firstPublication` found the handlers, the templates and, on OJS
  `main`, Eidos's `metrics.blade` (added by 7e31b4ebe5,
  `pkp/pkp-lib#13242`, 2026-12-01). The reduce lines are unchanged
  since the fix trial; the handlers changed around them (OJS
  dde4cc70f4, f854ff8db2, 7e31b4ebe5; OMP 8c807c919, d90afe2c7; OPS
  409a4f19c3), and the diffs pass `git apply --check` on `main`.
- Introduced: `git blame` on the reduce names OJS 9fcf842157
  ("Refactor submissions and publications to use repositories",
  2021-05-04), OMP
  [928796ee85](https://github.com/pkp/omp/commit/928796ee85006797b535312e07e7792f7c5ca740)
  (2021-06-08) and OPS
  [48d5e43981](https://github.com/pkp/ops/commit/48d5e43981216543604b5b2d0a8cfdb500ae7a2a)
  (2021-06-07), both "Refactor publication, submission services to
  repositories". Merged by `pkp/ojs#3131`, `pkp/omp#979` and
  `pkp/ops#158` (2021-06-10); in every release from 3.4.0.
- Upstream: `pkp/ojs#5929` opened 2026-10-13, base `stable-3_5_0`,
  head 575767a61e, read through its diff. Searched 2026-12-02 in
  pkp/pkp-lib, pkp/ojs, pkp/omp and pkp/ops (the issue number,
  `firstPublication`, "Updated on" with new version and date); no OMP
  or OPS PR found.
