# Affiliations and funders picked from the ROR search are saved without a name when the server cannot reach ROR

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS (affiliations; 3.5 has no funders)
  - 3.4: none (code; no ROR search)
  - 3.3: none (code; no ROR search)
- **Introduced** `pkp/pkp-lib#13019` for `pkp/pkp-lib#13018` · [cde76e6bd8](https://github.com/pkp/pkp-lib/commit/cde76e6bd8c367f1661f080bfa945d6164af0a5b) · 2026-07-09 · Bozana Bokan (bozana)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U41 [A5](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U41-contributors-and-affiliations.md#a5), spec U43 [A3](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U43-funding.md#a3)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: walked again on `main` and 3.5; the fault is
unchanged. New since the first walk: the nameless funder's "Edit Funder"
panel offers no box for a name. The name's return, once the install's
copy of the registry gains the organisation, is now seen on screen
rather than only read in the code. The report also adds a second
trigger, the install's own limit on registry lookups, and what happened
before the change that brought the fault in.

## Summary

An editor or author picks an organisation from the ROR search, as a
contributor's affiliation or as a funder. If the journal's own server
cannot reach ROR, pressing "Add" (or picking the funder) shows "An
unexpected error has occurred. Please reload the page and try again."
The entry is added anyway and "Save" succeeds, but it is stored with a
ROR ID and no name.

The contributor form then flags the row in red ("The primary language
English is required"). Neither it nor the funder's "Edit Funder" panel
offers a box for a name. The Funders list and the published page show
a bare ROR logo where the institution or funder name should be.

The name is read from the install's local copy of the ROR registry,
which the install downloads at installation and then refreshes monthly.
On a server without outside internet access that copy is empty, so every
pick ends like this. On a connected server it happens only for an
organisation added to ROR since the last refresh, and only while ROR is
down or busy, or once the install's own limit on ROR lookups is spent
(20 a minute per user, 40 in five minutes for the whole install).

## Impact

- **Lost:** the name is missing, not destroyed: it reappears on the
  contributor form, the Funders list and the published page once the
  local copy gains the organisation. On a server that never reaches
  ROR, that never happens. A Crossref deposit made meanwhile leaves out
  the whole affiliation, its ROR ID too, until the DOI is deposited
  again, on a connected server as well. A nameless funder is deposited
  by its ROR ID alone (both read in the code).
- **Who:** editors and authors adding a ROR affiliation or funder, in
  the workflow or the submission wizard. Always on a server without
  outside internet access; on a connected one, rarely: only for an
  organisation new to ROR since the monthly refresh, while ROR is down
  or busy or the install's lookup limit is spent (read in the code).
  The window's advice to reload and try again does not help while the
  server cannot fetch the organisation (read in the code).
- **Way round:** remove the entry and choose the typed-name option
  instead, which has no ROR link. Both pickers offer it: the first
  suggestion is the typed text itself.

Medium: published pages and Crossref affiliations lose the name, but
there is a way round on screen, and on a connected server, where it is
rare, the name comes back by itself.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`.
- The server cannot reach `api.ror.org`, but the browser can. In
  `config.inc.php`, section `[proxy]`, set
  `http_proxy = "http://127.0.0.1:9"` and
  `https_proxy = "http://127.0.0.1:9"` (a port nothing listens on).
- The two organisations the steps pick are missing from the install's
  ROR cache. The default dataset's cache holds the whole registry,
  because the dataset was built on a connected server. Remove these two,
  as a server that could not download the registry would lack them:

  ```sql
  -- Simon Fraser University; Social Sciences and Humanities Research Council.
  -- Their ror_settings rows are deleted with them (ON DELETE CASCADE).
  DELETE FROM rors WHERE ror IN ('https://ror.org/0213rcc28', 'https://ror.org/04j5jqy92');
  ```

The steps use OJS submission 17, "Antimicrobial, heavy metal resistance
and plasmid profile of coliforms isolated from nosocomial infections in
a hospital in Isfahan, Iran", and its contributor Vajiheh Karbasizaed.
OMP uses submission 14, "From Bricks to Brains: The Embodied Cognitive
Science of LEGO Robots" (Michael Dawson). OPS uses submission 2, "The
Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct
Equivalence" (Catherine Kwantes). All three are published and have one
version.

1. Sign in as `dbarnes`.
2. Open submission 17's workflow
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=17`).
3. Press "Create New Version", choose "Minor Revision" under "Revision
   Significance" and press "Confirm". [3.5: press "Create New Version"
   in the publication page's header, then "Yes".]
4. Under the new version, open "Contributors" and press "Edit" on
   Vajiheh Karbasizaed.
5. Under "Affiliations", type `Simon Fraser University` into the search
   box. Choose the suggestion "Simon Fraser University Canada" that
   carries the ROR logo, not the first option, which is the typed text.
6. Press "Add".
7. Press "OK" on the window that opens, then press "Save".
8. Press "Edit" on Vajiheh Karbasizaed again and read the
   "Affiliations" table. Press "Close".
9. Open "Funding" and press "Add Funder". Type
   `Social Sciences and Humanities Research Council` and choose the
   suggestion "Social Sciences and Humanities Research Council Canada"
   that carries the ROR logo (`https://ror.org/04j5jqy92`). "Social
   Science Research Council" is a different organisation, still in the
   cache. [3.5: there is no "Funding" page; skip steps 9 to 11.]
10. Press "OK" on the window that opens, then press "Save" and read the
    "Funders" table.
11. Open the new row's "More Actions" menu, choose "Edit" and read the
    "Edit Funder" panel. Press "Close".
12. Press "Publish". In "Review Publishing Details" press "Confirm",
    then "Publish" in the confirmation. [OMP: "Publish", then
    "Publish". OPS: "Post", then "Post". 3.5 asks in one window,
    "Schedule For Publication" (OPS: "Post the preprint").]
13. Open the article page
    (`/index.php/publicknowledge/en/article/view/17`; OMP:
    `/catalog/book/14`; OPS: `/preprint/view/2`).

**Expected:** no entry is saved without a name. Either the affiliation
and the funder keep "Simon Fraser University" and "Social Sciences and
Humanities Research Council" on every screen and on the article page, or
the user is told plainly that the organisation cannot be taken from ROR
right now.

**Observed:** step 6 opens a window:

```
Error
An unexpected error has occurred. Please reload the page and try again.
```

The request behind it answers:

```
POST /index.php/publicknowledge/api/v1/rors/
404 {"ror":["The ror you requested was not found."]}
```

The row "Simon Fraser University https://ror.org/0213rcc28" is added
anyway, and "Save" answers 200. The saved contributor returns the
affiliation as `{"ror":"https://ror.org/0213rcc28","name":{"en":"","fr_CA":""}}`.
In step 8 the row reads "The primary language English is required" in
red, followed only by the ROR link. Step 9 opens the same "Error" window
after the same 404. The funder saves (200, `"name":[]`), and its row in
the "Funders" table is a ROR logo with no text. In step 11 the "Edit
Funder" panel shows the field's guidance text, the ROR logo, the link
`https://ror.org/04j5jqy92` and "Delete", with no name and no box to
type one. On the article page the author line reads "University of Tehran ," followed by a ROR logo that
links to `https://ror.org/0213rcc28` and has no text. Under "Funders"
the one entry is a ROR logo with no text. The server logs no error.

A control: the same picks of organisations the cache holds (University
of Ljubljana, Natural Sciences and Engineering Research Council of
Canada) save with their names, with the server still offline.

## Cause

A ROR-backed affiliation or funder gets its name from the install's ROR
cache (the `rors` and `ror_settings` tables), not from its own row. When
an affiliation is saved, `Affiliation\Repository::saveAffiliations()`
(`classes/affiliation/Repository.php`, line 247) drops the name the
form sends whenever a ROR ID is set:

```php
if ($affiliation->getRor() !== null) {
    $affiliation->setName(null);
}
```

`PKPFunderController::add()` and `edit()` do the same for funders
(`api/v1/funders/PKPFunderController.php`, lines 175 and 228:
`'name' => $ror ? [] : (…)`). The name the form sends for a pick is the
ROR record's display name, which `FieldAffiliations.vue`
(`handleAddToNewAffiliationForm()`) and `FieldFunder.vue` fill into the
form's primary language only. On display, the name is looked up in the
cache: the affiliation DAO attaches the cached record
(`affiliation\DAO::fromRow()`), and `Affiliation::getAffiliationName()`
and `getLocalizedName()` read the name from it. A funder's name comes
from `Funder::name()`, which maps the cached record's names. With no
cached record, both come back empty.

Before cde76e6bd8, the cache always held a picked organisation. On
"Add" (and on a funder pick), the browser posts the ROR record it got
from the search to `POST /api/v1/rors`, and `PKPRorController::addOrEdit()`
stored that record. So a pick kept its name even on a server without
internet access, since the browser, not the server, reached ROR; 3.5.0-5,
the last release before the backport, still works this way (code).
cde76e6bd8 (`pkp/pkp-lib#13018`) stopped trusting
the posted record, so that no caller can write made-up names into the
shared cache. `addOrEdit()` now fetches the record from
`https://api.ror.org/v2/organizations/{id}` itself and answers 404 when
that fetch fails (lines 226–262). Two later commits for the same issue,
56581e0d67 and 20433e7edb, added 429 answers: the install's own limit
(lines 208–221), 20 lookups a minute per user and 40 per five minutes
per install, and ror.org's own 429 passed through
(`rorApiRateLimitedResponse()`). The limit counts only organisations the
cache lacks, since a cached one is answered before it, but past it a
connected install with ROR up saves nameless rows too. The save code
was not changed with any of them, so a ROR ID is still saved whether or
not the server could fetch its record.

`FieldAffiliations.vue` and `FieldFunder.vue` send the cache request as
a side effect. `useFetch` shows the generic network error for its 404 or
429, while the row is already in the form and the save goes ahead.

Reach:

- The workflow's "Contributors": walked, all three apps, `main` and
  3.5. The submission wizard's "Contributors" step uses the same
  `ContributorForm` (code).
- The workflow's "Funding" page: walked, all three apps, `main`. The
  wizard's funders section uses the same `FunderEditForm` and API
  (code).
- The published article, book and preprint pages: walked.
- The Crossref deposit (OJS, OPS): `appendAffiliationsNode()` skips an
  affiliation whose name is empty, so its ROR ID is left out too.
  `appendFundrefNode()` deposits a nameless funder by its ROR ID alone,
  with no funder name (code).
- The REST API: a client that posts a ROR ID the cache lacks gets the
  same nameless row (code).
- Native XML import: an `<affiliation>` is linked to a ROR ID only when
  the cache holds a record with that name, and is otherwise saved as a
  typed name (`NativeXmlPKPAuthorFilter`, line 141). A `<rorAffiliation>`
  brings a ROR ID with no name, so it is nameless when the cache lacks
  it (code).

## Proposed fix

Save a ROR ID only once the server holds its record. When it does not,
keep the pick as a typed name without the ROR ID, and tell the user so
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/registry-pick-saves-nameless/fix.diff)):

- `Affiliation\Repository::saveAffiliations()`: when the cache holds the
  ROR record, drop the name as now. When it does not and a name was
  sent, drop the ROR ID and keep the name. When no name was sent, leave
  the row as it is (the `<rorAffiliation>` import).
- `PKPFunderController::add()` and `edit()`: the same rule, in one
  helper, `getRorAndName()`.
- `FieldAffiliations.vue` and `FieldFunder.vue`: when the cache request
  fails, turn the new row into a typed-name row, as the server will save
  it, and say so in place of the generic error. The new string,
  `user.affiliations.error.rorNotFetched` in `locale/en/user.po`: "The
  details of this organization could not be fetched from ROR, so it has
  been added by its name only, without a ROR ID. To link it to ROR,
  remove it and choose it again later."

```diff
             if ($affiliation->getRor() !== null) {
-                $affiliation->setName(null);
+                if (Repo::ror()->getByRor($affiliation->getRor()) !== null) {
+                    $affiliation->setName(null);
+                } elseif (!empty(array_filter((array) $affiliation->getName()))) {
+                    $affiliation->setRor(null);
+                }
             }
```

This keeps the rule of cde76e6bd8: a name shown beside a ROR link comes
only from `api.ror.org`, never from a client. A pick the server cannot
check becomes what the user could have typed, a name with no ROR link,
as the native importer already does for `<affiliation>`. The kept name is the ROR display name in the
primary language only, the same as a typed name.

Tried on `main` in all three apps. In the walk, "Add" and the funder
pick showed "ROR API Error" with the new message. "Simon Fraser
University" and "Social Sciences and Humanities Research Council" were
stored as typed names without a ROR ID, listed on reopening and printed
on the article page with no ROR link. As a neighbour check, picks of
organisations the cache holds (University of Ljubljana, Natural Sciences
and Engineering Research Council of Canada) behaved the same with the
fix in and out: saved with their ROR IDs and shown with the registry's
names. The server half alone (an API client posting an uncached ROR
ID) was read in the code, not driven: the screens convert the row
first.

**Alternatives:**

- Refuse the pick, with a clear message, when the server cannot fetch
  the record. Dropped: on a server without internet access no ROR pick
  could ever be added, and the user would have to retype the name. The
  API would also have to reject a ROR ID the cache lacks, and a
  contributor or funder that already holds a nameless row could then
  no longer be saved.
- Store the user's name beside the ROR ID, as a fallback while the
  cache lacks the record. Dropped: any client could show a name of its
  choosing beside a real ROR link and deposit it to Crossref, which is
  what `pkp/pkp-lib#13018` closed.
- Store the ROR ID marked as unverified. This needs a new column and
  display and export rules for it.
- Store the posted record in the cache again. This reopens
  `pkp/pkp-lib#13018`.

**What goes with it:**

- Unit tests: `saveAffiliations()` with an uncached ROR ID and a name
  keeps the name and drops the ROR ID; with a cached one it drops the
  name; with no name it keeps the ROR ID. The same for the funder API.
- No data repair is possible: affected rows store no name.
- 3.5 backport: the affiliation, locale and `FieldAffiliations.vue`
  hunks apply there (the same lines on `stable-3_5_0`).
- The apps: no change by hand. The new key reaches the browser through
  each app's `registry/uiLocaleKeysBackend.json`, which pkp/ojs, pkp/omp
  and pkp/ops ignore in git on `main` and `stable-3_5_0` and regenerate
  from the `t()` calls on every JavaScript build
  (`lib/pkp/tools/i18nExtractKeys.vite.js`). The apps take the fix with
  their usual `lib/pkp` and `lib/ui-library` pointer update.
- Left out: a `<rorAffiliation>` import of an organisation the cache
  lacks carries no name to keep.

Medium: two pkp-lib classes and a locale string, two ui-library
components, in two repos, with unit tests; the apps need only their
pointer update.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/registry-pick-saves-nameless/walk.js)
  (helpers in `lib.js` beside it), run with
  `PROBE_FEATURE=<dataset fleet feature> node bin/probe.js all shared/playwright/checks/issues/registry-pick-saves-nameless/walk.js`
  on an install freshly loaded with the default dataset whose `[proxy]`
  points at a dead port. Its first part copies the dataset's `rors` and
  `ror_settings` rows for the two organisations aside, then deletes
  them from the cache. After step 13 it puts the copied rows back, as
  the monthly `UpdateRorRegistryDataset` task would add them, and reads
  the published page, the Funders list and the contributor form again:
  all three showed "Simon Fraser University" and "Social Sciences and
  Humanities Research Council", the contributor row no longer red.
  `MODE=neighbour` runs the neighbour check on the unchanged dataset
  (OJS submission 7, OMP 1, OPS 1) and reads the stored rows from the
  database.
- Walked 2026-12-01 on `main` (OJS, OMP, OPS) and `stable-3_5_0` (OJS,
  OMP, OPS) on PostgreSQL, with pkp/datasets 45d4a191 (2026-11-30); first
  walked 2026-10-03. The fault does not depend on the database. Where
  the walk differed from the Steps: in step 10 it closed the window by
  a mouse press at the panel's "Save" button instead of "OK"; no
  request went out, and the next "Save" saved as described
  (`COVERED_PRESS=1` repeats that; by default the script presses
  "OK"). The funder suggestion list offered the typed text first, the
  way round Impact names.
- Tips: `main` OJS 36e281175d, OMP 627e182738, OPS f1d90ebc59 (lib/pkp
  3e56836292, lib/ui-library 9d1430bf); `stable-3_5_0` OJS 39e61ecc49,
  OMP ba09404403, OPS 36393b60f6 (lib/pkp c0a2734ef7, lib/ui-library
  2174c7e2).
- Code since the first walk: lib/pkp abe5d81425 (`pkp/pkp-lib#13495`)
  adds an ownership check for existing affiliation IDs ahead of the
  name drop in `saveAffiliations()`, which moved the line from 244 to
  247; 221fec03de (`pkp/pkp-lib#12520`) changes how the cached
  record's name is picked per locale; b11ae35cb6 (`pkp/pkp-lib#12899`)
  widens the ROR ID pattern. None changes what happens when the cache
  lacks the record; 3.5 has the same three (1fdd5f582e, 7df8c6abac,
  003c0ec503). `fix.diff` applies unchanged to `main`
  (`git apply --check`), and its affiliation, locale and
  `FieldAffiliations.vue` hunks to 3.5. The trial (2026-10-03) was not
  repeated.
- 3.5 code: `addOrEdit()` has the same server-side fetch (backport
  3d831ba3cc, PR `pkp/pkp-lib#13020`, merged 2026-07-11),
  `saveAffiliations()` the same name drop, and `FieldAffiliations.vue`
  the same request. There are no funders (no `api/v1/funders`). The
  backport shipped in 3.5.0-6 (pkp-lib tag `3_5_0-6`, 2026-10-31).
- 3.4 and 3.3 (code): lib/pkp `stable-3_4_0` 875733ba76 and
  `stable-3_3_0` 6ef2dd2cdb. Neither has `api/v1/rors`, a `rors` table
  or `classes/affiliation`. An
  affiliation is a plain multilingual `affiliation` string in
  `schemas/author.json`, and there are no core funders.
- Introduced: `git blame` on `addOrEdit()`'s fetch gives cde76e6bd8
  (PR `pkp/pkp-lib#13019`, merged 2026-07-10). Its diff replaces the
  upsert of the posted record with the fetch from `api.ror.org`. The
  name drop it exposed is older: `saveAffiliations()` since d7c67a46fe
  (`pkp/pkp-lib#7135`, 2025-01-31) and the funder API since d50c812aaf
  (`pkp/pkp-lib#12392`, 2026-07-06). Before cde76e6bd8,
  `addOrEdit()` upserted the posted record
  (`Repo::ror()->updateOrInsert()`); pkp-lib tag `3_5_0-5` still has
  that code and lacks the backport 3d831ba3cc, which tag `3_5_0-6`
  carries.
- Upstream: pkp/pkp-lib, pkp/ojs and pkp/ui-library were searched on
  2026-10-03 by symptom words (ROR affiliation or funder name empty or
  missing, ROR offline or unreachable, "unexpected error" on an
  affiliation) and by `PKPRorController`, `saveAffiliations` and
  `getAffiliationName`; again on 2026-12-01 in pkp/pkp-lib and
  pkp/ui-library (ROR affiliation or funder name, unreachable, proxy,
  `PKPRorController`, `saveAffiliations`, `FieldAffiliations`).
- Read in the code, not walked: an empty cache after an install that
  cannot download the registry (`install.xml` runs
  `Installer::updateRorRegistryDataset()`, which ignores the task's
  failure); the 429 trigger (`addOrEdit()` lines 208–221, constants
  at lines 48–65); the Crossref deposits (`appendAffiliationsNode()`,
  `appendFundrefNode()` in OJS's `ArticleCrossrefXmlFilter` and OPS's
  `PreprintCrossrefXmlFilter`); a retry after reload repeating the same
  server-side fetch; the locale key list regenerated on build
  (`registry/uiLocaleKeysBackend.json` matched by each app's
  `.gitignore`, `i18nExtractKeys.vite.js` scanning `t()` calls).
