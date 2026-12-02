# CSV downloads split a title or name holding a backslash then a double quote, shifting later columns

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code; the users export and the report files, no statistics downloads)
- **Introduced** not traced; present since at least [aafe6ac7](https://github.com/pkp/ojs/commit/aafe6ac72c22e347dda7c3784913e4bd05a3246d) (2008-06-12)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U64 [A20](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U64-usage-statistics.md#a20) · spec U65 [A16](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U65-editorial-statistics.md#a16)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An editor downloads a CSV file from Statistics: "Download Articles" or
"Download Files" on "Articles", "Download Journal" on "Journal", the
users export on "Users", or a report file on "Reports". When a title,
the journal's name or a person's name holds a backslash followed by a
double quote, the file leaves that quote undoubled. A reader that
follows the CSV standard (RFC 4180) then ends the cell at the
backslash, reads the rest of the value as one more cell, and puts every
later cell of that line one column to the right, under the wrong
column name. Expected: the value whole, in its own cell.

Nothing in the file or on screen says a line is shifted, and there is
no way round on screen short of removing the backslash from the value.
The page itself shows the value whole, and a value with a plain double
quote or a comma is written correctly.

## Impact

- **Lost.** The shifted line's figures and fields sit under the wrong
  column names: in "Download Articles" the authors read as the date and
  the date as the total, so a sum over a column counts the wrong cells.
- **Who.** Managers and editors who download statistics or reports,
  and whoever they pass the file to. Few titles and names hold these
  two characters in a row. Names are typed by the account holders
  themselves, so the values are not only ones the editors control; the
  shift stays within that person's own line.
- **Way round.** Edit the value to drop the backslash, or mend the line
  by hand in the file.

Medium: a secondary output is wrong for a few lines, silently. It would
be high if ordinary values were hit.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for OJS `main` (`publicknowledge`). The
  press and the preprint server take the same steps with the words and
  items in brackets.

Steps:

1. Sign in as `dbarnes` and open submission 17, "Antimicrobial, heavy
   metal resistance and plasmid profile of coliforms isolated from
   nosocomial infections in a hospital in Isfahan, Iran" [press: book
   14, "From Bricks to Brains: The Embodied Cognitive Science of LEGO
   Robots"; server: preprint 2, "The Facets Of Job Satisfaction: A
   Nine-Nation Comparative Study Of Construct Equivalence"]. Press
   "Unpublish" ["Unpost"] and confirm with "Unpublish" ["Unpost"].
2. Open "Title & Abstract", replace the Title with
   `Stats u64r1\",split title` and press "Save".
3. Press "Schedule For Publication" ["Publish", "Post"]. On a journal,
   "Review Publishing Details" opens: keep what it preselects and press
   "Confirm". Then press "Publish" ["Publish", "Post"] in the window
   that asks. [3.5: no "Review Publishing Details".]
4. Open Settings › Journal › "Masthead" [Settings › Press, Settings ›
   Server], set the English "Journal Title" ["Press Name", "Server
   Title"] to `Journal of Public Knowledge u64r1\",split` and press
   "Save".
5. Sign out. Open the journal's home page, then the article's page
   (`/index.php/publicknowledge/article/view/17`) and press "PDF"
   [press: `/catalog/book/14` and the "PDF" of "Chapter 1: Mind
   Control—Internal or External?"; server: `/preprint/view/2` and
   "PDF"].
6. Have the day's visits counted. The daily "Usage statistics file
   loader task" counts a day's visits on the next day, and the
   Statistics pages end their ranges at yesterday. To see it the same
   day, take each usage log not yet loaded (`usageEventLogs/` under the
   files directory), date its lines and its name one day back, move it
   into `stage/`, then run the task and the job queue from the
   application's directory:

   ```sh
   cd <files_dir>/usageStats && mkdir -p stage    # files_dir as in config.inc.php
   for f in usageEventLogs/usage_events_*.log; do
     d=$(basename "$f" .log | cut -d_ -f3)
     sed "s/\"time\":\"$(date -d "$d" +%F) /\"time\":\"$(date -d "$d -1 day" +%F) /" "$f" \
       > "stage/usage_events_$(date -d "$d -1 day" +%Y%m%d).log" && rm "$f"
   done
   cd <the application's directory>
   php lib/pkp/tools/scheduler.php test '--name=APP\tasks\UsageStatsLoader'
   php lib/pkp/tools/jobs.php work --stop-when-empty=1
   ```

   [3.5: `php lib/pkp/tools/jobs.php run`, repeated until no job is
   left, in place of the last line.]
7. Sign in as `phudson` [server: `dbuskins`], open the Profile
   ("Identity"), set "Given Name" to `Paul u64r1\",split` [server:
   `David u64r1\",split`] and press "Save". Sign out.
8. Sign in as `dbarnes`. Open Statistics › "Articles" ["Monographs",
   "Preprints"], press "Download Report", then "Download Articles"
   ["Download Monographs", "Download Preprints"]. Press "Download
   Report" again, then "Download Files".
9. Open Statistics › "Journal" ["Press", "Server"], press "Download
   Report", then "Download Journal" ["Download Press", "Download
   Server"].
10. Open Statistics › "Users", press "Export", then the window's
    "Export".
11. Open Statistics › "Reports" and press "Review Report" [press: also
    "Monograph Report"; a preprint server lists no reports].
12. Read each file with Python's `csv` module, which follows RFC 4180,
    printing each line's cell count and cells:

    ```sh
    python3 -c 'import csv,sys; [print(len(r), r) for r in csv.reader(open(sys.argv[1], encoding="utf-8-sig"))]' <file>.csv
    ```

**Expected.** Each line has as many cells as the column-name line, and
the title, the journal's name and the given name are whole in their
own cells, backslash and quote included.

**Observed.** On the journal, each file writes the value with its
double quote left undoubled:

```
Download Articles:  17,"Stats u64r1\",split title",Karbasizaed,2026-12-02,2,1,1,1,0,0,0
Download Files:     17,"Stats u64r1\",split title",41,article.pdf,"Primary File",1
Download Journal:   1,"Journal of Public Knowledge u64r1\",split",15
users export:       8,"Paul u64r1\",split",Hudson,phudson@mailinator.com,,Canada,,…
Review Report:      Review,1,"Developing efficacy beliefs in the classroom",7,phudson,"Paul u64r1\",split",Hudson,,CA,…
```

Read as step 12 reads them, each of these lines has one cell more than
its column names:

| File | Cells (column names) | Read as |
|------|----------------------|---------|
| "Download Articles" | 12 (11) | "Title" `Stats u64r1\`, "Authors" `split title"`, "Date Published" `Karbasizaed`, "Total" `2026-12-02` |
| "Download Files" | 7 (6) | "Article Title" `Stats u64r1\`, "File ID" `split title"`, "File Name" `41` |
| "Download Journal" | 4 (3) | "Title" `Journal of Public Knowledge u64r1\`, "Total" `split"` |
| users export | 28 (27) | "Given Name" `Paul u64r1\`, "Family Name" `split"`, "Email address" `Hudson` |
| "Review Report" | 28 (27) on each of `phudson`'s review lines; 29 on his review of submission 17, where the title splits too | "Given Name" `Paul u64r1\`, "Family Name" `split"` |

The press and the preprint server show the same in each of their files,
and on the press "Monograph Report" splits book 14's line the same way.
Every other line of each file is as wide as its column names.

## Cause

Every CSV writer of the three apps calls PHP's `fputcsv()` with its
default escape character, a backslash. With that default, `fputcsv()`
does not double a double quote that follows a backslash: it writes
`"Stats u64r1\",split title"`. CSV as RFC 4180 defines it has no escape
character: a quote inside a quoted cell is doubled (`""`), and a single
`"` ends the cell. So the reader ends the cell after the backslash and
takes `split title"` as the next cell. PHP's backslash escape is its
own convention, which an empty escape character (`escape: ''`) turns
off; PHP 8.4 deprecates relying on the default.

There is no shared CSV routine: each of these writers calls
`fputcsv()` itself, all with the default escape (lib/pkp at
[371581be02](https://github.com/pkp/pkp-lib/commit/371581be02ac47e2430a8eece95ebc7cc41f450a)):

- lib/pkp `classes/core/PKPRoutingProvider.php`, the `withFile`
  response macro, lines 101, 102 and 106: every statistics download
  ("Download Articles", "Download Files", "Download Timeline",
  "Download Geographic", "Download Journal", OJS "Download Issues") and
  the "Counter R5" files, through `PKPStatsPublicationController`,
  `PKPStatsContextController`, OJS `StatsIssueController` and
  `PKPStatsSushiController` (walked: "Download Articles", "Download
  Files" and "Download Journal").
- lib/pkp `classes/user/Report.php::serialize()`, lines 57 and 61: the
  users export (walked).
- pkp/reviewReport `ReviewReportPlugin.php`, lines 141 and 220 (OJS and
  OMP): "Review Report" (walked).
- OJS `plugins/reports/articles/ArticleReportPlugin.php`, lines 279 and
  325: "Articles Report". Its "Title" does not split today only
  because it writes the quote as `&quot;`, a separate fault (spec U65
  [OJS2](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U65-editorial-statistics.md#ojs2));
  its contributors' names split (code; an earlier check on 2026-11-27
  saw it).
- OJS `plugins/reports/subscriptions/SubscriptionReportPlugin.php`,
  seven calls from line 91: "Subscriptions Report" (code; the same
  earlier check saw the subscriber's name split).
- OMP `plugins/reports/monographReport/MonographReportPlugin.php`,
  line 78, through `SplFileObject::fputcsv()`: "Monograph Report"
  (walked).
- lib/pkp `jobs/notifications/StatisticsReportMail.php`, the monthly
  statistics email's attachment, through `SplFileObject::fputcsv()`.
  It writes role names and figures only, so no value an account enters
  reaches it today (code).

The three apps, lib/pkp and pkp/reviewReport hold no other `fputcsv`
call; OPS has no writer of its own. The lines at the top of the
statistics downloads ("Date Range", the filters, the search phrase)
are written in the browser, a different fault (spec U64
[A8](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U64-usage-statistics.md#a8)).

## Proposed fix

Pass an empty escape character to every CSV writer, so a double quote
is always doubled. The code base already uses the named `escape:`
argument (`ComposerScript` calls
`str_getcsv($languageCsv, ',', escape: '\\')`):

```diff
-                        fputcsv($fp, $row, $responseType['separator']);
+                        fputcsv($fp, $row, $responseType['separator'], escape: '');
```

The same `escape: ''` goes on every `fputcsv()` call listed in the
Cause, and the two `SplFileObject` writers set it once with
`setCsvControl(escape: '')` after opening the file. One diff per
repository, each against that repository's root, so each maps onto one
pull request (plus the submodule bumps in OJS and OMP):

- pkp-lib:
  [`fix-pkp-lib.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/csv-backslash-quote-splits-cell/fix-pkp-lib.diff)
  (`PKPRoutingProvider`, `user\Report`, `StatisticsReportMail`);
- OJS:
  [`fix-ojs.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/csv-backslash-quote-splits-cell/fix-ojs.diff)
  (Articles and Subscriptions reports);
- OMP:
  [`fix-omp.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/csv-backslash-quote-splits-cell/fix-omp.diff)
  (Monograph Report);
- pkp/reviewReport:
  [`fix-reviewReport.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/csv-backslash-quote-splits-cell/fix-reviewReport.diff).

OPS needs only the pkp-lib change. Tried on `main` in the three apps:
with the changes applied, the Steps give every line at the width of
its column names, the title, the journal's name and the given name
whole (`"Stats u64r1\"",split title"` read as
`Stats u64r1\",split title`); and on the unchanged dataset the users
export, "Download Journal" ("Press", "Server"), "Review Report" and
"Monograph Report" are byte for byte the same with the fix in and out.

**Alternatives:**

- A shared CSV writer in lib/pkp that every report calls. It would
  keep the next writer from repeating the default, but it is a new
  pattern across four repositories for a one-argument change; worth it
  only if the team wants one place for the byte-order mark too.
- Stripping or replacing backslashes in the values. It changes the
  data instead of writing it correctly.

**What goes with it:**

- Nothing stored is wrong; files downloaded after the fix are right.
  A value holding a backslash and no quote may now be written without
  surrounding quotes (`a\b` instead of `"a\b"`); a CSV reader reads
  both the same.
- A program that reads these files with PHP's `fgetcsv()` and its
  default escape would now need `escape: ''` too; the apps themselves
  read none of them.
- Branches. `main` and `stable-3_5_0`: the four diffs as they stand
  (they apply to 3.5's pkp-lib, OJS, OMP and pkp/reviewReport
  `stable-3_5_0` with line offsets only). `stable-3_4_0` and
  `stable-3_3_0`, if the team still backports there, need the same
  change written against other files:
  - 3.4: lib/pkp `classes/core/APIResponse.php` (`withCSV()`, three
    calls, in place of `PKPRoutingProvider`), `classes/user/Report.php`
    and `jobs/notifications/StatisticsReportMail.php`; OJS
    `ArticleReportPlugin.php` and `SubscriptionReportPlugin.php`; OMP
    `MonographReportPlugin.php`; pkp/reviewReport
    `ReviewReportPlugin.php`.
  - 3.3: lib/pkp `classes/user/Report.inc.php` and
    `pages/stats/PKPStatsHandler.inc.php` (its own report CSV); OJS
    `ArticleReportPlugin.inc.php`, `SubscriptionReportPlugin.inc.php`,
    `ViewReportPlugin.inc.php` and the COUNTER plugin's
    `LegacyJR1.inc.php`; OMP `MonographReportPlugin.inc.php` and
    `CSVImportExportPlugin.inc.php` (its error file); OPS
    `LegacyJR1.inc.php`; pkp/reviewReport `ReviewReportPlugin.inc.php`.
    3.3 supports PHP 7.3, which refuses an empty escape character
    (allowed from PHP 7.4), and has no named arguments, so the change
    there is positional and needs a PHP 7.4 check.
- Guard: a unit test of `Report::serialize()` with a name holding `\"`,
  reading its output back with `str_getcsv(…, escape: '')` and
  checking the width; the same check fits the `withFile` macro.

Medium: there is no shared CSV routine, so the one argument goes to
about twenty calls in separate writers across pkp-lib, OJS, OMP and
pkp/reviewReport, four pull requests, with no data repair.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/csv-backslash-quote-splits-cell/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/csv-backslash-quote-splits-cell/walk.js)
  (helpers in `lib.js` beside it), run on an install freshly loaded
  from PKP's default test dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/csv-backslash-quote-splits-cell/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). It takes steps 1 to 11
  through the screens; step 6 is done by `nextDay()` in `lib.js`, which
  does what the shell recipe does, and every file is read as step 12
  reads it (Python's `csv`, its default dialect). With the argument
  `neighbour` it is the control run: it downloads, on the unchanged
  dataset, the files of steps 9 to 11 only.
- The fix trial applied, in each app's checkout, the pkp-lib diff under
  `lib/pkp/`, the app's own diff, and the pkp/reviewReport diff under
  `plugins/reports/reviewReport/` (OJS and OMP), with
  `node bin/try-fix.js apply`; then the Steps with the fix in, and the
  control run with the fix in and again after `node bin/try-fix.js revert`.
  No run had a failed request or a script error.
- No spreadsheet program was tried (none is installed on the test
  machine): the readings are Python's `csv` module's. Excel, LibreOffice
  Calc and Google Sheets follow RFC 4180's doubled quote, so they are
  expected to split the line the same way; unverified.
- Tips: main OJS
  [1ecda99591](https://github.com/pkp/ojs/commit/1ecda99591ab1ec80e585e1ff776796c56f4f815),
  OMP [66cea36c7a](https://github.com/pkp/omp/commit/66cea36c7aa53934b7af055d114215f7defa0b3b),
  OPS [aa1971d626](https://github.com/pkp/ops/commit/aa1971d6264bb0c19a391ff1ecb1e05a7585a38b)
  (lib/pkp 371581be02, pkp/reviewReport 4ddc24d); 3.5 OJS
  [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7),
  OMP [ba09404403](https://github.com/pkp/omp/commit/ba09404403ce2e0fe1c3435cbf380b983bcb5451),
  OPS [36393b60f6](https://github.com/pkp/ops/commit/36393b60f60e0b7e669e330db034d2a46f47974d)
  (lib/pkp c0a2734ef7, pkp/reviewReport 844e22e); 3.4 OJS 5562ca3959,
  OMP 1234b7feda, OPS ae94f46ceb (lib/pkp 5b230850d8, pkp/reviewReport
  d27164b); 3.3 OJS 93dbc583ca, OMP b94ac30dfd, OPS 5489f8f980 (lib/pkp
  53192a9bd9, pkp/reviewReport 94dbd1a). Dataset pkp/datasets f1926a14
  (2026-12-02), PostgreSQL, PHP 8.3.
- Walked on main and 3.5. Cell counts per app: "Download Monographs"
  and "Download Preprints" 11 of 10, "Download Files" 7 of 6,
  "Download Press" and "Download Server" 4 of 3, the users export 29 of
  28 (press) and 15 of 14 (server), "Monograph Report" 143 of 142 on
  book 14's line. On 3.5 "Download Articles" has no "JATS" column (11
  of 10) and "Monograph Report" reads 125 of 124.
- Code reads: 3.4, lib/pkp `origin/stable-3_4_0:classes/core/APIResponse.php`
  lines 40 to 44, `classes/user/Report.php` lines 57 and 61, OJS
  `upstream/stable-3_4_0:plugins/reports/articles/ArticleReportPlugin.php`
  and `…/subscriptions/SubscriptionReportPlugin.php`, OMP
  `…/monographReport/MonographReportPlugin.php` line 79,
  pkp/reviewReport `origin/stable-3_4_0:ReviewReportPlugin.php`: every
  call with the default escape. 3.3, `git grep fputcsv` on each
  `stable-3_3_0` branch: the files the Branches bullet lists, all with
  the default; 3.3 has no "Download Report" window.
- Introduced: each writer used PHP's default from its first version:
  the OJS reports plugins with
  [aafe6ac7](https://github.com/pkp/ojs/commit/aafe6ac72c22e347dda7c3784913e4bd05a3246d)
  (2008-06-12, asmecher, through a `String::fputcsv` wrapper), the
  users export with `pkp/pkp-lib#6240` (2020), the statistics downloads
  with the `pkp/pkp-lib#6782` work (2021), moved to
  `PKPRoutingProvider` by
  [71e79e31e3](https://github.com/pkp/pkp-lib/commit/71e79e31e3d5c827e4bfa2443bbe81e5ec4c1dba)
  (`pkp/pkp-lib#7698`, 2023).
- Upstream: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops, pkp/ui-library and
  pkp/reviewReport searched by symptom and class names; nothing on this
  fault.
- Not driven: "Subscriptions Report" and "Articles Report" (code, and
  the 2026-11-27 check), "Download Issues", "Download Geographic", the
  "Counter R5" files and the monthly email's attachment.
