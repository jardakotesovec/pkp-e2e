# A category's page keeps listing an article after its new version is taken out of that category

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS (walked, two runs each)
  - `ore`: OJS (code: pkp-lib `ore` `7e01282a4e` carries `ce23e18e83`, the same handler and engine)
  - 3.5: none (code)
  - 3.4: none (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#12199` for `pkp/pkp-lib#8920` · [ce23e18e83](https://github.com/pkp/pkp-lib/commit/ce23e18e832681aadf557dc143ef7f33a249bcbd) · 2026-01-09 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-04)
- **Tracked in** spec U16 [A27](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U16-categories.md#a27) · Temporary: delete once acted on
- **Checked** 2026-12-04, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An editor publishes a new version of an article and takes it out of a
category its earlier version was in. The editor expects the article to
leave that category's page. Instead, once the site's background jobs have run,
the page still lists the article and counts it. The article's own page,
which the listed title opens, names only the new version's categories.

The editor cannot fix this from the new version. The only way to take
the article off the page is to unpublish the earlier version, which
removes that version from the public record.

It needs an article with more than one published version whose
categories differ between versions. Released versions list an article by
its current version's categories alone.

## Impact

- **Lost**: a correct public listing. Visitors browsing a category see,
  and open, an article that no longer claims to belong there. Nobody is
  told: the workflow shows the new version's categories as saved.
- **Who**: visitors of every journal, press and preprint server that
  publishes new versions and changes an item's categories between them.
  The editor or manager who made the change meets it only by opening the
  category page.
- **Way round**: unpublishing the earlier version takes the article off
  the page, at the cost of withdrawing that version. Nothing in the
  current version's settings does it. The wrong listings stay as long as
  the earlier versions stay published.

Medium: a public page lists the wrong items, silently, but only for
articles whose categories changed between published versions, a rarely
met state. It would rise if editors commonly re-categorise items when
publishing a new version.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (`publicknowledge`).
- Two categories, created by `admin` under Settings › Journal ›
  "Categories" › "Add Category": "Oceans" (path `oceans`) and "Rivers"
  (path `rivers`). The dataset has categories, but none holds an
  article.
- `job_runner = On` in `config.inc.php`, as the dataset ships it, so the
  background jobs run on page requests.

Steps:

1. Sign in as `dbarnes` and open submission 5, "Genetic transformation
   of forest trees" (in Production).
2. In the side menu under the publication, open "Publication Settings".
   Under "Categories", choose "Oceans" and press "Save".
3. Press "Schedule For Publication". In "Review Publishing Details" choose
   "Don't Assign To An Issue", press "Confirm", then "Publish".
4. Press "Create New Version". In its window, choose "Version of Record
   (VoR)" under "Publication Stage" if none is chosen, and press
   "Confirm".
5. On the new version's "Publication Settings", press "Remove Oceans",
   choose "Rivers" under "Categories", and press "Save".
6. Press "Publish" and confirm with "Publish".
7. Sign out. Open the journal's "Oceans" category page
   (`/index.php/publicknowledge/catalog/category/oceans`). Until the
   background jobs have run it reads "0 Items"; reload it until it
   does not.
8. On "Oceans", press the article's title.

**Expected** (3.5 and earlier): "Oceans" no longer lists the article and
reads "0 Items"; "Genetic transformation of forest trees" is listed on
"Rivers" only.

**Observed**: "Oceans" still lists the article:

```
Oceans
1 Items
All Items
Genetic transformation of forest trees
1 - 1 of 1 items
```

Its title opens the article's page, whose "Categories" reads "Rivers"
alone; "Rivers" lists the article too. A press ("Catalog Entry", "1
Titles") and a preprint server ("Preprint entry", "Post") show the same.

## Cause

`PKPCatalogHandler::category()` (lib/pkp
`pages/catalog/PKPCatalogHandler.php:76-77`) has asked the search builder
for the category's items since `ce23e18e83`:

```php
$builder = (new SubmissionSearchResult())->builderFromRequest($request, $rangeInfo);
$builder->whereIn('categoryIds', [$category->getId()]);
```

`DatabaseEngine::buildQuery()` (`classes/search/engines/DatabaseEngine.php:155-166`)
turns `categoryIds` into a `whereExists` over all of the submission's
publications: it keeps the submission when any publication with status
published has a `publication_categories` row for the category. That match was
written for the search page (`b44cf27793`). A category page describes
the item as it is now: the article's page and summary show the current
publication.

Before the change, the page listed through the submission `Collector`
(`filterByCategoryIds()`, `classes/submission/Collector.php:759-765` on
`main`), which matches `s.current_publication_id` against
`publication_categories`. That is still the rule everywhere else:
`OpenSearchEngine` indexes only `getCurrentPublication()`'s
`categoryIds`, and 3.4 and 3.3 join on `s.current_publication_id` too. An older issue, `pkp/pkp-lib#5268`
(closed 2019), had the same page listing an article once per version. The
introducing PR's purpose, "Homogenize browse and search interfaces",
does not ask for a change in what a category lists.

Reach:

- The category page of all three apps: one shared handler (walked).
- The search page's `categoryIds[]` URL parameter goes through the same
  filter. The search form offers no category field, so only a hand-made
  address reaches it (code).
- The same `whereExists` matches the search page's section, keyword,
  subject and date-range filters against any published version, where
  `OpenSearchEngine` reads the current one. Not walked; left out of the
  fix below, since what search should match is a separate question.
- The REST API's `categoryIds` filter (`PKPSubmissionController`) uses
  the `Collector` and is unaffected (code).
- No stored data is wrong: `publication_categories` holds what each
  version was given.

## Proposed fix

Match the category filter against the current publication in
`DatabaseEngine::buildQuery()`, as `Collector::filterByCategoryIds()`
does, and take it out of the any-publication `whereExists` (a sketch
against `main`'s `buildQuery()`):

```diff
             ->whereIn('s.submission_id', DB::table('publications')->where('status', PKPPublication::STATUS_PUBLISHED)->select('submission_id'))
+            ->when(is_array($categoryIds), fn ($q) => $q->whereIn(
+                's.current_publication_id',
+                DB::table('publication_categories')->whereIn('category_id', $categoryIds)->select('publication_id')
+            ))
@@
-            ->when($publishedFrom || $publishedTo || is_array($sectionIds) || is_array($categoryIds) || is_array($keywords) || is_array($subjects), fn ($q) => $q->whereExists(
+            ->when($publishedFrom || $publishedTo || is_array($sectionIds) || is_array($keywords) || is_array($subjects), fn ($q) => $q->whereExists(
@@
-                    ->when(is_array($categoryIds), fn ($q) => $q->whereIn(
-                        'p.publication_id',
-                        DB::table('publication_categories')->whereIn('category_id', $categoryIds)->select('publication_id')
-                    ))
```

The engine is where the rule lives, so the category page and the search
page's category parameter both follow it, and the two engines then agree
(`OpenSearchEngine` indexes the current publication's categories). The
earlier version stays reachable from the article's "Versions" list, as on
3.5. Not tried: it was read against the code only.

**Alternatives**

- Go back to the `Collector` in `PKPCatalogHandler::category()`: undoes
  the PR's aim of one browse and search path, and loses the search
  builder's paging and hooks.
- Switch the whole `whereExists` to the current publication
  (`p.publication_id = s.current_publication_id`): also changes the
  search page's section, keyword, subject and date filters, which the
  team should decide on its own.

**What goes with it**

- No data repair, no backport (3.5 and earlier are not affected).
- A test: U16's spec plans the e2e scenario (a new version published
  without a category its earlier version had, then that category's
  page); a unit test of `DatabaseEngine::buildQuery()` with two
  publications would guard the engine.

Small: a few lines in one method, following the `Collector`'s pattern,
and a test.

## Evidence

- Kept script: `shared/playwright/checks/U16/INC1204/inc1204.js` (its
  header says how to run it). Each run creates its own journal, press or
  server with categories "Oceans" and "Rivers", seeds "Leaver Study"
  published in "Oceans", then on screen as the manager presses "Create
  New Version", "Remove Oceans", chooses "Rivers", "Save", publishes
  ("Post" on OPS), drains the jobs and reads the pages as a visitor.
  The command used:
  `bin/app-lock.sh shared ojs -- env PROBE_RUN=r1 PROBE_FEATURE=sync PROBE_AGENT=rr1204b PHASES=seed,version,after node bin/probe.js ojs shared/playwright/checks/U16/INC1204/inc1204.js`
  (omp, ops the same; r2 with `RESEED=1`).
- The walk differs from the Steps: it starts from a scratch context
  seeded through the campaign's scenario endpoint instead of the
  dataset's submission 5, and it drains the jobs instead of reloading.
  Steps 4 to 8 are what it does on screen. Observed is quoted from the
  walk, with the dataset article's title in place of the scratch
  "Leaver Study".
- `main`, PostgreSQL, two runs per app (r1, r2), each on a fresh seed:
  before the jobs "Oceans" and "Rivers" both read "0 Items" ("0 Titles"
  on OMP); after them both read "1 Items" ("1 Titles") and list the
  article. The article's page names "Rivers" alone. The earlier
  version's page names "Oceans" under "This is an outdated version
  published on 2026-12-04. Read the most recent version.". Both
  publications have status 3 (published), the earlier one in `oceans`,
  the current one in `rivers`. No server or page-script errors.
  Run folder `.reports/sync/rr1204b/` (`i4-facts-r{1,2}-{ojs,omp,ops}.json`).
  First seen by U16's incidentals check (`.reports/U16/cc-INC1204.md`,
  slot s1), two runs per app.
- 3.5 by code: the kept script's seed cannot run on `stable-3_5_0`.
  Its published items are seeded without editorial decisions or (for
  "Leaver Study") an issue, which 3.5's publish refuses (400). A
  3.5-shaped seed (`.reports/sync-3_5/rr1204b/seed35.js`) is answered
  500 by the campaign's scenario endpoint, which calls the `main`-only
  `Repository::updateCurrentPublication()`. So 3.5 was read, not
  walked: lib/pkp `26bcb211f1` `pages/catalog/PKPCatalogHandler.php:80-85`
  lists through `Collector::filterByCategoryIds()`, which joins on
  `s.current_publication_id` (`classes/submission/Collector.php:714-719`).
  `ce23e18e83` is not on `stable-3_5_0`. OMP and OPS 3.5 share that
  lib/pkp commit.
- 3.4 by code: pkp-lib `stable-3_4_0` `c24d685cd0`,
  `PKPCatalogHandler::category()` uses `filterByCategoryIds()`, and the
  `Collector` joins `publication_categories` on
  `s.current_publication_id`. 3.3 by code: `stable-3_3_0` `2072cfb77a`,
  `PKPSubmissionQueryBuilder` left-joins `publication_categories` on
  `s.current_publication_id`.
- The trace: `git blame` on the handler's lines 75-77 gives
  `ce23e18e83` ("pkp/pkp-lib#8920 Convert catalog handler to search
  toolset (WIP)"), which replaced the `Collector` call. The engine's
  any-publication category match dates from `b44cf27793`
  (`pkp/pkp-lib#11578`, 2025-08-01, the search page only until
  `ce23e18e83` routed the category page through it). The GitHub API's
  `commits/ce23e18e83/pulls` gives PR `pkp/pkp-lib#12199`, by asmecher,
  merged 2026-01-22. OJS `ore` (lib/pkp `7e01282a4e`) carries
  `ce23e18e83` and the same two files.
- Upstream search 2026-12-04, pkp/pkp-lib issues: "category version",
  "category page", "categories previous version", "category listed
  outdated version", "DatabaseEngine", "catalog category search
  builder". Only `pkp/pkp-lib#5268` (closed 2019) is related.
- Tips: `main` ojs `7e5d178d9d`, omp `78675be0af`, ops `b8ba38ceb1`, all
  with lib/pkp `14be02ceee`. `stable-3_5_0` ojs `bb97599d1b`, omp
  `4c4b102a5a`, ops `01d03d9dec`, lib/pkp `26bcb211f1`. `ore` ojs
  `9ee8911008`.
- Unverified: the dataset Steps were not walked as written (above), and
  the fix was not tried. Not database-dependent (a plain `IN` subquery),
  MySQL not checked.
