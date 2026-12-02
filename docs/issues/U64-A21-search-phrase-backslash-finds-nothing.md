# Statistics and the dashboard search find nothing for a phrase holding a backslash

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none
  - 3.4: none (code)
  - 3.3: OJS, OMP, OPS (code; an older form of the same gap)
- **Introduced** `pkp/pkp-lib#11578` for `pkp/pkp-lib#8920` · [b44cf277](https://github.com/pkp/pkp-lib/commit/b44cf2779332947932c22bc3e3131d2c1ab09f1e) · 2025-08-01 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U64 [A21](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U64-usage-statistics.md#a21)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

On Statistics › "Articles" ("Monographs", "Preprints"), an editor types
part of a title that holds a backslash, such as `u64r1\`, in "Search by
title, author and ID" and presses Enter. The table reads "No articles
were found with usage statistics matching these parameters." and "0 of
0 articles", although the article's title, `Stats u64r1\",split title`,
holds that text. The dashboard's "Search submissions" box finds nothing
for the same phrase.

The same article is found by `u64r1`, so leaving the backslash out is a
way round. Nothing says the backslash was the cause.

## Impact

- **Lost.** Nothing: the search comes back empty where it should list
  the item.
- **Who.** Editors and managers who search by part of a title, an
  abstract, a keyword or an author's name that holds a backslash inside
  or at the end of a word. A backslash at the start of a word, as in a
  TeX command like `\alpha`, still finds the item, because the
  backslash only drops out of the pattern.
- **Way round.** Search for a word of the title without the backslash.

Low: the task gets done with another word. It would be medium if no
other word could find the item.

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
   that asks.
4. Sign out. Open the article's page
   (`/index.php/publicknowledge/article/view/17`) and press "PDF"
   [press: `/catalog/book/14` and the "PDF" of "Chapter 1: Mind
   Control—Internal or External?"; server: `/preprint/view/2` and
   "PDF"].
5. Have the day's visits counted. The daily "Usage statistics file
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

6. Sign in as `dbarnes` and open Statistics › "Articles"
   ["Monographs", "Preprints"]. In "Search by title, author and ID"
   type `u64r1` and press Enter. Then, in turn, `u64r1\`,
   `u64r1\",split` and `",split`, each followed by Enter.
7. In the dashboard's side menu, type `u64r1` in "Search submissions"
   and press Enter. Then, in turn, `u64r1\`, `u64r1\",split` and
   `stats_u64r1`.

Steps 4 and 5 only give the article a row on Statistics; step 7 needs
neither.

**Expected.** Every phrase that the title holds as typed lists the
article: "1 of 1 articles" on Statistics, "Search Results (1)" on the
dashboard. `stats_u64r1`, which the title does not hold, finds nothing.

**Observed.** On Statistics, `u64r1` and `",split` give "1 of 1
articles" and the article's row; `u64r1\` and `u64r1\",split` give "0
of 0 articles" and "No articles were found with usage statistics
matching these parameters." ("monographs", "preprints" on the press
and the server). The page's own request carries the phrase as typed:

```
GET /index.php/publicknowledge/api/v1/stats/publications?count=30&offset=0&dateStart=2026-11-01&dateEnd=2026-12-01&searchPhrase=u64r1%5C&orderBy=total&orderDirection=DESC   200
```

On the dashboard, `u64r1` gives "Search Results (1)" with submission
17; `u64r1\` and `u64r1\",split` give "Search Results (0)" and "No
Items"; `stats_u64r1` gives "Search Results (1)", because `_` stands for
any one character.

## Cause

`PKP\submission\Collector::getQueryBuilder()` (lib/pkp
`classes/submission/Collector.php`) splits the search phrase on spaces
(line 501) and matches each word against titles, abstracts, keywords,
subjects, disciplines and author names with
`LIKE CONCAT('%', LOWER(?), '%')` (line 673), binding the word as typed
(`->addBinding($keyword)`, lines 700, 716 and 745). In a `LIKE`
pattern the backslash is the escape character, in PostgreSQL and in
MySQL alike, so `u64r1\` becomes the pattern `%u64r1\%`, which asks for
a literal `%` after `u64r1`; `%` and `_` in a word act as wildcards.

Until `pkp/pkp-lib#11578` (Laravel Scout and OpenSearch, for
`pkp/pkp-lib#8920`), the words came from
`SubmissionSearchIndex::filterKeywords()`, which removes punctuation
and symbols, so the bound word never held `\`, `%` or `_`. That change
replaced it with `explode(' ', …)` and kept the `LIKE`, so the raw word
now reaches the pattern. 3.4 and 3.5 still use `filterKeywords()`.

3.3 is an older form of the same gap, not this change: its
`PKPSubmissionQueryBuilder` also split on spaces and escaped `%` and
`_` but not the backslash (`addcslashes($word, '%_')`, from
`pkp/pkp-lib#3807`, 2018). 3.4 moved the collector onto
`filterKeywords()` (`pkp/pkp-lib#8710`, 2023), which hid it; main
brought the raw word back. In 3.3 the statistics search and the
submission lists' search both go through that query builder.

The reach:

- Statistics › "Articles" ("Monographs", "Preprints"):
  `PKPStatsPublicationController::_processSearchPhrase()` asks the
  collector for the published submissions matching the phrase (walked).
- The dashboard's "Search submissions" (walked), and through the same
  `searchPhrase` of the `_submissions` and `submissions` API every
  submission list with a search box (code).
- The readers' site search does not use this collector.
- The same mistake in other searches of lib/pkp (code, not driven).
  Seven calls escape `%` and `_` but not the backslash:
  `user\Collector` (`$word`, the users lists), `institution\Collector`
  (`$word`), `ror\Collector` (`$word`), `announcement\Announcement`
  (`$word`), `search\engines\DatabaseEngine` (`$reviewer`, the public
  search's reviewer filter) and `editorialTask\Template` (`$title` and
  `$tok`). Four bind the word with no escaping at all:
  `emailTemplate\Collector` (lines 184 and 231, the email templates
  search), `PKPContextQueryBuilder` (line 195, the contexts list
  search), `galley\DAO::buildGetExportableQuery()` (`$title` and
  `$author`, lines 311 and 316) and `ControlledVocabEntryMatch`
  (`searchKeyword()`, line 37, the keyword and interest suggestions).

## Proposed fix

Escape `%`, `_` and the backslash in each word before it goes into a
`LIKE` pattern, with the `addcslashes()` the other searches already
use, adding the backslash to its list:

```diff
-                                ->addBinding($keyword)
+                                ->addBinding(addcslashes($keyword, '%_\\'))
```

at the three bindings of `Collector::getQueryBuilder()`;
`addcslashes(…, '%_')` → `addcslashes(…, '%_\\')` at the seven calls
above; and the same `addcslashes(…, '%_\\')` added where the four
unescaped searches build their words or patterns. One diff, against
pkp-lib's root:
[`fix-pkp-lib.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/search-phrase-backslash-finds-nothing/fix-pkp-lib.diff).
Tried on `main` in the three apps: with the diff applied, every phrase
of steps 6 and 7 that the title holds lists the item, and
`stats_u64r1` finds nothing; on the unchanged dataset, the dashboard's
search for words of titles, authors and IDs and the users list's
search for `barnes` gave the same lists with the fix in and out.

**Alternatives:**

- One shared helper (a `LIKE`-escape function in lib/pkp that every
  search calls) instead of the inline `addcslashes()` at sixteen
  places: it keeps the next search from repeating the gap, at the cost
  of a new helper; the team's call.
- Going back to `filterKeywords()`: it would drop the backslash, but
  also every other punctuation mark of the phrase, so `",split` or an
  apostrophe in a name would no longer narrow the search.
- An `ESCAPE` clause naming another escape character: it needs the same
  escaping of that character and of `%` and `_`, for no gain.

**What goes with it:**

- No data repair. The `submissions`, `users`, `emailTemplates` and
  `contexts` API's `searchPhrase` stop reading `%` and `_` as
  wildcards, which no screen asks for.
- Branches (the submission search fault is on main only; the other
  searches need the change on each branch they exist on):
  - `main`: the diff as it stands.
  - `stable-3_5_0`: the backslash added in `user\Collector` (line 738),
    `institution\Collector` (138), `ror\Collector` (141) and
    `announcement\Announcement` (209); escaping added in
    `emailTemplate\Collector`, `PKPContextQueryBuilder`, `galley\DAO`
    and `ControlledVocabEntryMatch`. It has no `DatabaseEngine` or
    `editorialTask\Template` search.
  - `stable-3_4_0`: the backslash added in `user\Collector` (599),
    `institution\Collector` (137), `announcement\Collector` (197) and
    `controlledVocab\ControlledVocabEntryDAO` (231); escaping added in
    `emailTemplate\Collector`, `PKPContextQueryBuilder` and
    `galley\DAO`. It has no `ror\Collector`.
  - `stable-3_3_0`, if the team still backports there: the backslash
    added in `PKPSubmissionQueryBuilder` (400, the submission search
    itself), `PKPUserQueryBuilder` (632), `PKPAnnouncementQueryBuilder`
    (110), `PKPEmailTemplateQueryBuilder` (347 and 423) and
    `ControlledVocabEntryDAO` (201); its other `LIKE` searches were not
    read.
- Guard: lib/pkp has no test of the submission collector's search to
  extend, so a unit test needs its own fixture: a publication whose
  title holds `\`, `%` and `_`, searched for each.

Medium: the change is one call per site, but at sixteen places in
eleven files of lib/pkp, and it changes what four API `searchPhrase`
parameters match.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/search-phrase-backslash-finds-nothing/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/search-phrase-backslash-finds-nothing/walk.js)
  (helpers in `lib.js` beside it), run on an install freshly loaded
  from PKP's default test dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/search-phrase-backslash-finds-nothing/walk.js`
  (3.5: `PKP_E2E_LINE=stable-3_5_0` in front). It takes steps 1 to 7
  through the screens; step 5 is done by `nextDay()` in `lib.js`, which
  does what the shell recipe does. The reader's visits come from a
  browser that names itself as an ordinary desktop browser, since 3.5
  drops a visit from one named "HeadlessChrome". With the argument
  `neighbour` it is the control run: it searches the unchanged dataset
  only, the dashboard for words its titles, authors and IDs hold, and
  Settings › Users & Roles › "Users" for `barnes`.
- The fix trial: the diff applied under each app's `lib/pkp/` with
  `node bin/try-fix.js apply`, the Steps with the fix in, then the
  control run with the fix in and again after `node bin/try-fix.js revert`.
  No run had a failed request or a script error.
- Tips: main OJS
  [1ecda99591](https://github.com/pkp/ojs/commit/1ecda99591ab1ec80e585e1ff776796c56f4f815),
  OMP [66cea36c7a](https://github.com/pkp/omp/commit/66cea36c7aa53934b7af055d114215f7defa0b3b),
  OPS [aa1971d626](https://github.com/pkp/ops/commit/aa1971d6264bb0c19a391ff1ecb1e05a7585a38b)
  (lib/pkp 371581be02); 3.5 OJS
  [39e61ecc49](https://github.com/pkp/ojs/commit/39e61ecc49d2512ea5fa735a22e7d57cbab19be7),
  OMP [ba09404403](https://github.com/pkp/omp/commit/ba09404403ce2e0fe1c3435cbf380b983bcb5451),
  OPS [36393b60f6](https://github.com/pkp/ops/commit/36393b60f60e0b7e669e330db034d2a46f47974d)
  (lib/pkp c0a2734ef7); 3.4 lib/pkp 5b230850d8; 3.3 lib/pkp 53192a9bd9.
  Dataset pkp/datasets f1926a14 (2026-12-02), PostgreSQL, PHP 8.3.
  MySQL not checked.
- 3.5 walked, steps 1 to 6: every phrase, `u64r1\` and `u64r1\",split`
  included, gave "1 of 1". Step 7 cannot be taken on 3.5, whose
  dashboard has no "Search submissions" box in the side menu; its
  submission lists use the same 3.5 collector, which calls
  `filterKeywords()` (`classes/submission/Collector.php` line 433).
- The TeX case in Impact: on PostgreSQL,
  `'title \alpha x' LIKE '%\alpha%'` is true and
  `'x\alpha' LIKE '%x\alpha%'` is false (a `psql` query, not a screen).
- Code reads: 3.4, `origin/stable-3_4_0:classes/submission/Collector.php`
  line 300 (`filterKeywords()`, since `pkp/pkp-lib#8710`'s
  f8d67f86a2, 2023-04-12); 3.3,
  `origin/stable-3_3_0:classes/services/queryBuilders/PKPSubmissionQueryBuilder.inc.php`
  lines 391 to 412 and `PKPStatsPublicationHandler.inc.php`
  `_processSearchPhrase()`; each branch's `addcslashes` calls and
  `LIKE` searches by `grep`. 3.3 not walked.
- Introduced: `git log -S"filterKeywords(\$this->searchPhrase"` on
  `classes/submission/Collector.php` names b44cf277, merged as
  `pkp/pkp-lib#11578`; the binding lines' later blame,
  `pkp/pkp-lib#13080` (2026), only kept them.
- Upstream: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library
  searched by symptom and class names; nothing on this fault.
