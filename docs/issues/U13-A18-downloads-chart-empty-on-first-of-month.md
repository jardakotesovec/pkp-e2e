# An item published on the 1st of a month, or dated in a later month, shows an empty "Downloads" chart

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none
  - 3.4: none (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#12930` for `pkp/pkp-lib#12929` · [52f4725a2a](https://github.com/pkp/pkp-lib/commit/52f4725a2abd0e7005109037270e434a84d16ebd) · 2026-06-19 · Bozana Bokan (bozana)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U13 [A18](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U13-article-landing-page-and-reading.md#a18) · spec U69 [A29](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U69-monograph-landing-page.md#a29)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

On the 1st of a month, a reader opens the page of an article, book or
preprint first published that day. The heading "Downloads" stands over
an empty chart frame, with no bars and no month labels. A journal
article whose editor typed a "Publication Date" in a later month before
publishing it shows the same empty chart until the 2nd of that month.
On any other day, an item published that day shows a bar for each month
from January to the current month, each at 0.

Downloads are still counted. The server keeps the chart's figures for
24 hours from the page's first opening, so a chart first drawn empty on
the 1st stays empty into the 2nd. On the 2nd, a
Site Administrator's "Delete Data Caches" brings the months back at
once; pressed on the 1st, it only rebuilds the same empty chart.

The chart is off by default. The default theme shows it only once a
manager picks a bar or line chart under Settings › Website › Appearance
› Theme, "Usage statistics display options".

## Impact

- **Lost**: nothing. Downloads are counted and shown in the Statistics
  pages; the item's page shows an empty frame where its bars would be.
  An article dated in a later month gets no chart until the 2nd of
  that month, so downloads counted before then are missing from its
  page all that time.
- **Who**: readers of the items above, in contexts that show the chart.
  Under OJS's Eidos theme, which has no chart setting, every article
  page has a "Metrics" tab, and there the same items show "Download
  data is not yet available." in place of the chart (read in the
  code).
- **Way round**: none on the 1st itself; from the 2nd, "Delete Data
  Caches", or waiting until the server drops the stored figures. For an article dated in a later
  month, none until the 2nd of that month.

Low: it touches one page element, for items on one day a month or with
a date the "Publication Date" field itself advises against, and the
figures stay in the Statistics pages. It would be medium if ordinary
backdated or same-day articles lost their counted downloads.

## Steps to reproduce

Any day, on a journal:

Preconditions: PKP's default test dataset for `main`, OJS, freshly
loaded.

1. Sign in as `dbarnes`.
2. Settings › Website › Appearance › "Theme": under "Usage statistics
   display options" choose "Use bar type of the chart for usage
   statistics display." and press "Save".
3. Open submission 5, "Genetic transformation of forest trees" (in
   Production). Under Publication, open "Publication Settings". In
   "Issue Assignment" choose "Assign To Current/Back Issue" and the
   issue "Vol. 1 No. 2 (2014)". Type a "Publication Date" in the next
   month (on 2026-12-02: `2027-01-15`), and press "Save".
4. Open "Title & Abstract" and press "Schedule For Publication". In
   "Review Publishing Details" keep "Version of Record", press
   "Confirm", then "Publish" ("This will be published immediately in
   Vol. 1 No. 2 (2014).").
5. Log out, sign in as `admin`, open Administration and press "Delete
   Data Caches". This clears an empty chart kept from an earlier try,
   which reloading the dataset does not clear.
6. Log out and open `/index.php/publicknowledge/article/view/5`. The
   page reads "Published 2027-01-15".
7. Look at the "Downloads" section.

**Expected**: a bar chart from January to the current month of this
year, each month at 0, as an article published today shows (on
2026-12-02: "Jan 2026" to "Dec 2026").

**Observed**: the heading "Downloads" over an empty chart frame: a
vertical axis from 0 to 1.0, no bars and no month labels. The page
hands the chart no months (`color` left out):

```js
pkpUsageStats.data.Submission[5] // {data: [], label: "All Downloads", total: 0, ...}
```

No request fails and the browser reports no script error. The same
steps without the typed date (the article dated 2026-12-02) show "Jan
2026" to "Dec 2026" at 0.

On the 1st of a month, all three apps: steps 1, 2, 4, 5, 6 and 7 with
no date typed, on OJS submission 5, OMP book 4 "How Canadians
Communicate: Contexts of Canadian Popular Culture" ("Publish", then
"Publish"; `/catalog/book/4`) and OPS preprint 1 "The influence of
lactation on the quantity and quality of cashmere production" ("Post",
then "Post"; `/preprint/view/1`), show the same empty chart. The 1st
counts in the install's time zone (`config.inc.php`,
`[general] time_zone`): on the 2nd before 12:00 UTC, `time_zone = "Etc/GMT+12"`
gives a day that is still the 1st. A press and a preprint server
schedule an item dated after today instead of publishing it, so the
any-day route is a journal's only. [3.5: the same steps show "Jan" to
"Dec" at 0; there OJS's "Schedule For Publication" asks for the issue
in "Select an issue to schedule for publication", then "Save" and
"Publish".]

## Cause

`ThemePlugin::downloadStatsCacheMiss()` (`lib/pkp/classes/plugins/ThemePlugin.php`)
asks `PKPStatsPublicationService::getTimeline('month', …)` for the
item's downloads by month. It sets `dateStart` to the first version's
`datePublished` and leaves `dateEnd` to `getDefaultArgs()`, which is
yesterday (`date('Y-m-d', strtotime('yesterday'))`).
`PKPStatsServiceTrait::getEmptyTimelineIntervals()` lists every month
from the start's month to the end's month, and none when the start's
month is later. That happens when the first publication is dated today
on the 1st of a month (start this month, end last month). It also
happens when the date is in a later month: OJS's
`Repository::setStatusOnPublish()` keeps a typed `datePublished` and
publishes at once into a published issue, while OMP and OPS schedule
such an item. The timeline then comes back empty, and
`getAllDownloadsStats()` hands the chart `data: []`, with no year in
it.

That empty timeline did no harm until `pkp/pkp-lib#12930` rewrote
`lib/pkp/js/usage-stats-chart.js` for the "All time" toggle. The script
used to draw the last twelve months from the browser's clock, whatever
the data held. Now it builds its months from the years in the data
(`Object.keys(graphData.data)`), January to the current month for each.
With no year, it builds no month, so Chart.js gets no labels and no
values.

`getAllDownloadsStats()` stores the result with
`Cache::remember("downloadStats-{$submissionId}", 60 * 60 * 24, …)`, in
the Laravel cache, which "Delete Data Caches" flushes and a database
reload does not.

Reach:

- The default theme and child themes that keep its item templates:
  `article_details.tpl` (OJS), `monograph_full.tpl` (OMP) and
  `preprint_details.tpl` (OPS) call `displayUsageStatsGraph()` when
  "Usage statistics display options" is not "none" (walked on all
  three apps).
- OJS's Eidos theme (`plugins/themes/eidos`) replaces those templates
  and has no such option. `EidosTheme.php` passes
  `ThemePlugin::getUsageStatsChartData()` to the "Metrics" tab of every
  article page, and its `PkpUsageChart`
  (`lib/ui-library/src/frontend/components/PkpUsageChart/`) shows
  "Download data is not yet available." when the data holds no year
  (`hasData`); with a year it draws a rolling twelve months (read in
  the code, not walked).
- The other `getTimeline()` callers (the stats API, the editorial
  Statistics pages) set both dates themselves and are not affected
  (read in the code).

## Proposed fix

In `ThemePlugin::downloadStatsCacheMiss()`, end the chart's timeline
today and never start it after today, with the date taken from Carbon
so that a test can fix it:

```diff
@@ -21,6 +21,7 @@
 use APP\facades\Repo;
 use APP\statistics\StatisticsHelper;
 use APP\template\TemplateManager;
+use Carbon\Carbon;
 use Exception;
 use Illuminate\Support\Facades\Cache;
 use PKP\config\Config;
@@ -1094,8 +1095,13 @@
             return [];
         }
 
+        // The chart runs from the first publication to the current month. getTimeline() would
+        // otherwise end yesterday, which leaves no month at all when the first publication is
+        // dated today on the 1st of a month, or dated after today.
+        $today = Carbon::today()->toDateString();
+        $params['dateEnd'] = $today;
         if ($earliestDatePublished = $originalPublication->getData('datePublished')) {
-            $params['dateStart'] = $earliestDatePublished;
+            $params['dateStart'] = min(substr($earliestDatePublished, 0, 10), $today);
         }
```

The range belongs to the chart, so the fix goes in the method that
builds the chart's data. The shared `getTimeline()` and its default end
serve the stats API and pages, which choose their own ranges and stay
as they are. Today's downloads are never in the tables (the usage file
loader processes finished days), so no figure changes. The Eidos tab
reads the same data and is covered too.

Tried on `main`, on OJS, OMP and OPS. With the fix, the Steps show "Jan
2026" to "Dec 2026" at 0, and so does the 1st-of-month route on all
three apps. The charts of the dataset's own published items, read on an
ordinary day, are the same with the fix and without it
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/downloads-chart-empty-on-first-of-month/fix.diff)).

**Alternatives**:

- Make `usage-stats-chart.js` fall back to the current year when the
  data holds none. This fixes the default theme's chart but not
  Eidos's, and leaves the server handing an empty timeline.
- Keep `date('Y-m-d')` for the end date. This works the same, but a
  unit test cannot fix `date()`; `Carbon::setTestNow()`, which pkp-lib's
  tests already use, fixes `Carbon::today()`.
- Revert `pkp/pkp-lib#12930`'s month building. This loses the "All
  time" view the change was for.

**What goes with it**:

- No data repair: a stored empty chart expires on its own.
- A unit test with `Carbon::setTestNow('2026-12-01 10:00')`: an item
  first published on 2026-12-01, and one dated 2027-01-15, each get
  the month 2026-12 in `downloadStatsCacheMiss()`'s timeline. That
  method reads the request's context and the submission, so the test
  is a `DatabaseTestCase`. The alternative is to move the range into a
  small method of its own and test that.
- The server's "today" follows the install's time zone and the chart's
  current month the reader's browser, so near a month's end the two
  can differ by a month. The chart then gains or loses its last month
  but is never empty.
- An article dated in a later month shows the months up to today until
  its date passes; after that its chart starts at the typed date, as
  every chart starts at its publication date.

Small: a few lines in one method, and a unit test.

## Evidence

- The kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/downloads-chart-empty-on-first-of-month/walk.js),
  with its helpers in `lib.js` beside it. With no `MODE` it takes steps
  1 to 7 on OJS. `MODE=first` takes the 1st-of-month route on the three
  apps and sets `time_zone` in the install's config first when today is
  not the 1st in UTC. `MODE=nb` reads the dataset's own published items
  (OJS 17, OMP 14, OPS 2) with the install on UTC. Each mode records
  the date line, the data handed to the chart and the labels and bars
  Chart.js drew. Run with
  `PROBE_FEATURE=<dataset fleet's feature> PROBE_AGENT=<run folder> [MODE=first|nb] node bin/probe.js all shared/playwright/checks/issues/downloads-chart-empty-on-first-of-month/walk.js`.
- How the walks reached their dates, on 2026-12-02 (UTC). Any-day
  route: OJS, with the install on UTC and the date typed as
  `2027-01-15` (stored as typed, page "Published 2027-01-15"). 1st
  route: OJS, OMP and OPS between 05:35 and 07:00 UTC, with
  `time_zone = "Etc/GMT+12"`, where the date was 2026-12-01. The
  publish stamped that date and `strtotime('yesterday')` read
  2026-11-30; the browser ran on UTC, in the same month. The CI runs of
  2026-12-01 showed the fault on a real 1st, on the UTC clock.
- The control under Observed (no typed date) is a walk of the any-day
  route whose step 3 save was refused for want of the issue, so the
  article was published with today's date; steps 4 to 7 ran as
  written. The unfixed 1st-route walks ran before step 5 was added, on
  installs whose reload had emptied the server's cache (the test
  installs' reset clears it; a plain dataset load does not).
- Walked on `main` and 3.5, Chromium on PostgreSQL; datasets
  pkp/datasets f1926a14 (2026-12-02). On `main`: the any-day route on
  OJS, and the 1st route on OJS, OMP and OPS. On 3.5: the 1st route on
  the three apps. There the server hands the same empty data, but the
  chart draws "Jan" to "Dec" at 0 regardless. The any-day route on 3.5
  is read in the code: the same script, so the same twelve months.
- The fix trial, on `main` only, OJS, OMP and OPS:
  `node bin/try-fix.js apply shared/playwright/checks/issues/downloads-chart-empty-on-first-of-month/fix.diff ojs omp ops`.
  With it applied, the script ran with no `MODE` and with
  `MODE=first` and `MODE=nb`, each on a freshly loaded install; then
  `revert` and `MODE=nb` again. With the fix, the any-day route (article
dated 2027-01-15) and the 1st route on the three apps each drew "Jan
2026" to "Dec 2026" at 0, with the data `{"2026": {"12": 0}}`. The
dataset's own items (OJS 17 and OMP 14 dated 2026-12-02, OPS 2 dated
2026-12-01, read on 2026-12-02) gave the same labels and data with the
fix and without it. A first trial of a one-line version (`date('Y-m-d')`
as the end, no clamp on the start) fixed the 1st route the same way.
- Branch tips. `main`: OJS 1ecda99591, OMP 66cea36c7a, OPS aa1971d626,
  each on pkp-lib 371581be02; ui-library b2cc4e3cac. 3.5: OJS
  39e61ecc49, OMP ba09404403, OPS 36393b60f6, each on pkp-lib
  c0a2734ef7. 3.4: OJS 5562ca3959, pkp-lib branch tip 5b230850d8. 3.3:
  OJS 93dbc583ca, pkp-lib branch tip 53192a9bd9; the 3.3 chart lives in
  the usageStats plugin (efdd448, as pinned in the 3.3 checkout).
- Code read for 3.4: `downloadStatsCacheMiss()` has the same
  `dateStart` and default end, so the server hands an empty timeline in
  the same cases. But `js/usage-stats-chart.js` draws the last twelve
  months from the browser's clock (`pkp/pkp-lib#12930` is not on the
  branch). 3.3: `UsageStatsPlugin::_getDownloadStats()` reads the
  metrics without a timeline, and `js/UsageStatsFrontendHandler.js`
  draws the last twelve months the same way.
- Introduced: blame on the month-building lines of
  `js/usage-stats-chart.js` gives 52f4725a2a, merged 2026-07-06. The
  server half dates from 86acb07066 (`pkp/pkp-lib#6782`, 2021-07-16,
  the new usage statistics). It did no harm while the chart drew a
  fixed twelve months.
- Upstream: `pkp/pkp-lib#9777` ("Missing values in frontend download
  stats graph", fixed by `pkp/pkp-lib#9787`) has a different cause (a
  start date not on the first of a month). Searches of pkp-lib, ojs,
  omp, ops and ui-library found nothing on this fault. They used
  symptom words, `downloadStatsCacheMiss`, `getEmptyTimelineIntervals`
  and `usage-stats-chart`.
- Not walked: the Eidos theme's "Metrics" tab; downloads counted for an
  article dated in a later month (Impact, read in the code). MySQL not
  checked: the fault is in PHP's date arithmetic and the chart script,
  not the query.
