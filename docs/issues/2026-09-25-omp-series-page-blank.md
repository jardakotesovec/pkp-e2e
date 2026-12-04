# A press's series pages show no series name, description or ISSN, and ignore the series' book order

- **Severity** high
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OMP
  - 3.5: none (code; the change is not on the branch)
  - 3.4: none (code; the line reads `fromRow($row)`)
  - 3.3: none (code; the older series DAO)
- **Introduced** a direct commit for `pkp/pkp-lib#13003` · [4c2b5d77b0](https://github.com/pkp/omp/commit/4c2b5d77b07d032331b866c0bf4e3c2371f0b853) · 2026-08-26 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-04)
- **Tracked in** spec U17 [OMP9](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U17-sections.md#omp9)
- **Checked** 2026-09-25; the Cause's code re-read at `main` on 2026-12-04
- **Model** claude-opus-5-5

## Summary

A visitor who opens any series' page on a press sees an empty heading,
an empty last step in the trail, and a browser tab reading only "|
{press name}". The series' description and ISSNs are missing. The
cover image and the list of the series' books still show, but the
books come newest first whatever the series' "Order of monographs"
says.

Nothing is lost from the series itself: the series window still shows
and saves every field, and each book's page still names the series.
But the press has no way on screen to bring the page back, and nothing
tells it the page is broken.

Every series breaks, the seeded "Monographs" as much as a new one.

## Impact

- **Lost**: the series' name, the introduction the press wrote for it
  and its ISSNs, on its public page; and the book order the press
  chose. The cover's text alternative is a single space, so a screen
  reader user learns nothing from it either. Nobody is told.
- **Who**: every reader of every press, on every series page. A reader
  reaches it from the series name under "Series" on a book's page.
- **Way round**: none on screen. The ISSNs still show on each book's
  page under "Series".

High: every press's series pages lose their heading, description and
order, silently, and the press has no way to restore them.

## Steps to reproduce

Preconditions:

- A fresh OMP install with its default languages.
- One press, and a Press Manager account on it.
- Three books whose submissions are ready to publish, titled "Alpha",
  "Mike" and "Zulu".
- A small PNG image for the cover.

1. Sign in as the Press Manager and open Settings › Press › "Series".
2. Press "Add Series". A window headed "Add Series" opens.
3. Fill it in:
   - "Cover Image": upload the PNG.
   - "Prefix": "The". "Title": "Essays". "Subtitle": "Short Pieces".
   - "Description": "Short essays on reading.".
   - "Online ISSN": "0378-5955". "Print ISSN": "2049-3630".
   - "Order of monographs": leave "Title (A-Z)".
   - "Path": "essays".
4. Press "Save". "Your changes have been saved." shows, and the table
   lists "The Essays".
5. For each book, choose "The Essays" under its "Catalog Entry" ›
   "Series" and publish it, with the publication dates "Alpha"
   2025-01-10, "Mike" 2023-01-10 and "Zulu" 2024-01-10.
6. Sign out, then open the series' page,
   `http://{host}/index.php/{press}/catalog/series/essays`.
7. Sign in as the Press Manager again. Open "The Essays" row's "Edit",
   change nothing and press "Save".

**Expected** (the page as `catalogSeries.tpl` builds it): the heading
"The Essays", the trail "Home / The Essays" and the tab title "The
Essays | {press name}". Then "3 Titles", the cover with the text
alternative "The Essays", the description "Short essays on reading.",
"Online ISSN 0378-5955" and "Print ISSN 2049-3630". Under "All Books"
come the books in title order: "Alpha", "Mike", "Zulu". Step 7 saves
quietly.

**Observed**: the page answers 200 with an empty `h1` (a single space),
the trail "Home /" with an empty last step and the tab title "| {press
name}". The main area reads, in order (each book's author and date
lines left out):

```
Home /
3 Titles
[cover image]
All Books
Alpha
Zulu
Mike
```

The cover shows, with the text alternative `" "`. The description block
is empty, and there is no "Online ISSN" or "Print ISSN" line. The books
come newest first. Saving each of the six "Order of monographs" choices
in turn leaves that same list, although the reopened window shows each
choice as saved. The server logs, once per page load and again on the
step 7 save:

```
PHP Warning:  Undefined property: stdClass::$section_id in …/classes/section/DAO.php on line 71
```

Control: each book's page names the series under "Series" as "The
Essays: Short Pieces", links to the series page and shows both ISSNs.
The lookup of the series' own fields is what fails, not the series.

The path check also runs the lookup, with a correct result. "Add
Series" again, type "More essays" in "Title" and "essays" in "Path",
and press "Save". The notice "The series path already exists. Please
enter a unique path." shows, as it should, and the server logs the same
warning on that save. A save with a path no series has logs nothing.

## Cause

OMP `classes/section/DAO.php`, `getByPath()`, line 71:

```php
return $row ? $this->fromRow($row, [$row->section_id], (object) []) : null;
```

The press's series live in the `series` table, whose key is `series_id`
(`$primaryKeyColumn`). `section_id` is the OJS and OPS column name (OJS's
own `classes/section/DAO.php` reads `$row->section_id` from its
`sections` table), and the `series` table has no such column. So
`$row->section_id` is undefined (the warning) and gives `null`.

`EntityDAO::fromRow()` then loads the settings with
`whereIn('series_id', [null])`. That finds no row, so every setting
stays empty: title, prefix, subtitle, description, both ISSNs and
"Order of monographs" (`sortOption`). The columns of the `series` table
itself (id, path, press, image and others) are still set. That is why
the page finds its books by id and shows the cover, while showing none
of the series' text.

`Section::getLocalizedTitle()` joins the empty prefix and title with a
space, which gives the `h1`, the trail step and the cover's `alt` their
single space. With no `sortOption`, `CatalogHandler::series()` falls
back to `ORDERBY_DATE_PUBLISHED`, descending.

Before commit `4c2b5d77b0` the line was `$this->fromRow($row)`, which
loaded the settings by the row's own key. The commit changed
`fromRow()`'s signature for batch loading and passed the ids under the
wrong column name.

Reach, every caller of `getByPath()` through `Repo::section()`:

- `CatalogHandler::series()`, the series page (walked);
- `SeriesForm`'s unique-path check, on every save, the series' own
  unchanged path included, so any save whose path finds a series logs
  the warning; the screen's answer is right (walked);
- the OAI set lookup, the CSV import and the native XML import, which
  use the id only, so for them the warning is the only symptom (read in
  the code, not walked).

## Proposed fix

A proposal; the team decides. Not tried.

Read the key under the DAO's own key column, as `EntityDAO::getMany()`
does (`$row->{$this->primaryKeyColumn}`), so that it cannot drift from
the table again:

```diff
-        return $row ? $this->fromRow($row, [$row->section_id], (object) []) : null;
+        return $row ? $this->fromRow($row, [$row->{$this->primaryKeyColumn}], (object) []) : null;
```

One line, and it covers every caller.

**Alternatives**:

- `[$row->series_id]`: the same result for OMP, but written against the
  table's name, the way the mistake came in.

**What goes with it**: a small test that loads a series by path and
checks its title and sort option; `getByPath()` has no test today. No
stored data is wrong, so no repair. No backport: 3.5 does not carry the
change.

Small: one line in one OMP DAO, and a unit test.

## Evidence

- Kept script:
  [`shared/playwright/checks/U17/K6/k6.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/U17/K6/k6.js),
  run as
  `PROBE_FEATURE=U17 PROBE_AGENT=<agent> PHASES=seed,series,books,page,order,uniq node bin/probe.js omp shared/playwright/checks/U17/K6/k6.js`
  (phase order and state file in its header). The fix holds when the
  page snapshot has a non-empty `h1`, a description and both ISSN
  lines, and when the "Title (A-Z)" order lists Alpha, Mike, Zulu. It
  builds its own scratch press and series ("The K6 Series", subtitle
  "K6 Subtitle") with the steps' values and seeds the three books as
  published rather than publishing them on screen.
- Walks 2026-09-25 on OMP `187f0f40d` (lib/pkp `76a315591b`),
  PostgreSQL: the page as visitor, Reader and Press Manager, in three
  processes; each of the six orders saved, reopened as saved, and the
  page listing Alpha, Zulu, Mike every time; the book pages' "Series"
  with the name, the link and both ISSNs. The seeded press, read only:
  "Monographs" with an empty `h1` and "0 Titles", tab title "| Public
  Knowledge Press". The unique-path check: a save with a taken path and
  a save with the series' own unchanged path each logged the warning;
  saves with new paths logged nothing. MySQL not checked (the wrong
  column name is in PHP, not in the query).
- Code re-read 2026-12-04: OMP `main`
  [`6175a0c008`](https://github.com/pkp/omp/commit/6175a0c008f0682bfe07bd2a2f51f0bcdab6bec5),
  `classes/section/DAO.php` line 71 unchanged, blamed to `4c2b5d77b0`
  (Alec Smecher, authored 2026-08-26, committed 2026-08-27, no PR),
  whose diff changes `fromRow($row)` to
  `fromRow($row, [$row->section_id], (object) [])`. lib/pkp `main`
  `1b8e2a4794`: `EntityDAO::fromRow()` loads settings by `$ids`.
- 3.5 by code: `stable-3_5_0` OMP `9e2a7fd00`, line 71 reads
  `return $row ? $this->fromRow($row) : null;`, and the branch does not
  carry `4c2b5d77b0`. 3.4 by code: `stable-3_4_0` OMP, the same line.
  3.3 by code: `stable-3_3_0` OMP, `SeriesDAO::getByPath()` of the
  older DAO.
- The "before" side was not driven; it rests on the pre-change line.
- Unverified: the warning on the OAI set lookup, the CSV import and the
  native XML import, read in the code only.
