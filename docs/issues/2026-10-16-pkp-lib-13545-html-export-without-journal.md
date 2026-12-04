# The Body Text's "HTML" export, called from a command-line tool or a queued job, stops with an error and stores nothing

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS (walked from a command-line tool)
  - 3.5: none (code; no Body Text editor)
  - 3.4: none (code; no Body Text editor)
  - 3.3: none (code; no Body Text editor)
- **Introduced** `pkp/pkp-lib#13545` for `pkp/pkp-lib#13543` · [d830a2a01b](https://github.com/pkp/pkp-lib/commit/d830a2a01b4f51c913803d39a61bfbf6cb62dfc4) · 2026-10-20 · Vitaliy (Vitaliy-1); merged 2026-11-07 as [b793c1688b](https://github.com/pkp/pkp-lib/commit/b793c1688b989cfdd2f75021dd7ada725a7e101d)
- **Upstream** none found (2026-12-04); `pkp/pkp-lib#13543` (closed 2026-11-07) is the change's own issue
- **Tracked in** spec U48 [A24](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U48-jats-and-body-text.md#a24); ci-triage row
- **Checked** 2026-11-09, the merged tips (earlier walk 2026-11-03 at the reviewed head); the Cause's code re-read at `main` on 2026-12-04
- **Model** claude-opus-5-5

## Summary

The export can be called without a web request, as a command-line tool
or a queued job would call it. There the PDF export makes its galley,
with or without a signed-in user, but the HTML export stops with an
error and stores nothing, because no journal is in the request.

No screen reaches it today: only the page's "Export" menu calls the
export, and its requests always carry the journal.

## Impact

- **Lost**: the HTML galley a command-line tool or a queued job meant to
  make; nothing is stored, and the caller gets a `TypeError`.
- **Who**: no one today: only the REST API calls the export, and an API
  request always carries the journal. A plugin, a command-line tool or a
  job that exports the Body Text would meet it on every HTML export.
- **Way round**: none for such a caller; the PDF export works.

Low: a latent defect that no user can reach today.

## Steps to reproduce

None through the screens: no screen or API request reaches the export
without a journal in the request. A command-line tool, a scheduled task
or a queued job calling `Repo::bodyText()->createHtmlFile()` reaches it,
the case the merged commit `6035a6fed8` ("Make user nullable in case of
command line usage") prepared the export for.

**Expected**: from a command-line tool, with or without a signed-in
user, `createHtmlFile()` stores an "HTML" galley (and a revision of it
the second time), as `createPdfGalley()` does.

**Observed**: every `createHtmlFile()` call stops, with the admin
signed in and with no user, and no file is stored:

```
TypeError: PKP\submissionFile\maps\Schema::__construct(): Argument #4 ($context) must be of type PKP\context\Context, null given
  classes/core/MapContainer.php:37
  classes/submissionFile/Repository.php:105
  classes/bodyText/Repository.php:407
```

The same calls of `createPdfGalley()` store a "PDF" galley and, the
second time, a revision of it, with or without a user.

## Cause

`createGalleyFile()` resolves the journal for a request without one
(from the submission's `contextId`) and uses it for the genres and the
file's name. `prepareHtmlImages()`, which the HTML export calls first,
does not get that journal: it builds the submission-file map with
`Repo::submissionFile()->getSchemaMap($submission, [])`
(`classes/bodyText/Repository.php:407`, from `d830a2a01b`).

The map container fills the map's `Context` argument from the request,
which is null outside a web request, and the map's constructor takes
only a `Context`.

Reach:

- the HTML export, every call, with or without figures in the text
  (driven without figures);
- `Repository::map()` (line 47) builds the same map, but only the Body
  Text API reads it, always with a journal (code);
- the PDF export builds no map (driven).

## Proposed fix

Pass the journal `createGalleyFile()` already resolved into
`prepareHtmlImages()`, and build the map with it
([context-fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13545/context-fix.diff)):

```php
$schemaMap = app('maps')->withExtensions(Repo::submissionFile()->schemaMap, [
    'submission' => $submission,
    'genres' => [],
    'context' => $context,
]);
```

Tried before the merge, on code byte for byte the merged file's: the
command-line calls stored an "HTML" galley and a revision of it with the
admin signed in, and an "HTML" galley with no user; the HTML export from
the "Body Text" page, a figure included, and the refusal of another
submission's image were unchanged.

**Alternatives**:

- An optional `Context` on `SubmissionFile\Repository::getSchemaMap()`:
  it would cover every caller, but changes a shared method's signature
  for one caller that has the journal at hand.

**What goes with it**: a unit test calling `createHtmlFile()` with no
context in the request.

Small: one parameter and the map's arguments, in one file.

## Evidence

- **Tips** (2026-11-09): OJS `407246bb8e` (after the merge of
  `pkp/ojs#5946`, `9cab42ec39`, whose tree is the reviewed head
  `969433cad9`), lib/pkp `6035a6fed8` (pkp-lib `main` holds it under
  the merge `b793c1688b`, the same tree), lib/ui-library `8700ac5d1c`.
  OMP `d93fcd11a4` and OPS `40f33453f0` carry the same lib/pkp but
  register no Body Text API (code). Walked on PostgreSQL; MySQL not
  checked (the failure is a PHP type check, which no database changes).
- **Kept script**: `cli.php` in
  https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13545/,
  on an install reset to the default dataset:
  `PKP_CONFIG_FILE=<ojs>/config.test.ds1.inc.php php shared/playwright/checks/sync/pkp-lib-13545/cli.php <ojs root>`.
  A `CommandLineTool` (it signs in the site's first admin; the request
  has no journal) calls `createHtmlFile()` twice on publication 16 and
  `createPdfGalley()` on publication 6, then clears the user and calls
  `createPdfGalley()` twice and `createHtmlFile()` once on publication
  7. It reads fixed when H1, H2 and N3 store an "HTML" galley.
  2026-11-09: the three HTML calls stop with the `TypeError`, the
  `files` row count unchanged; the PDF calls store galleys 4 and 5, the
  second no-user call a revision (2) of galley 5's file, with an empty
  uploader and event-log user.
- **Fix**: `context-fix.diff` was tried on 2026-11-03 (`bin/try-fix.js`,
  reverted after), with `walk.js` and `figure.js` as the neighbour
  check. The merged `classes/bodyText/Repository.php` is byte for byte
  the file it was tried on (`git range-diff`: the last round only
  rebased it). It applies to `main` (`patch --dry-run`). Not re-tried at
  the merged tip.
- **Code re-read 2026-12-04**: pkp-lib `main` `1b8e2a4794` (the apps'
  lib/pkp pointer `135bfe35a6`; OJS `main` `6de0514a75`):
  `classes/bodyText/Repository.php` unchanged since `6035a6fed8`, line
  407 still `getSchemaMap($submission, [])`.
- **Other lines**, read in the code: 3.5 (pkp-lib `stable-3_5_0`
  `aa38b5c7bc`) has no `classes/bodyText`; `stable-3_4_0` and
  `stable-3_3_0` have no `classes/bodyText/Repository.php`. OJS `ore`
  (`9f18cd1d46`, lib/pkp `266505ecd8`, read 2026-12-04) has no
  `pkp/pkp-lib#13543` commit, and its `classes/bodyText/Repository.php`
  no export.
- **Unverified**: an HTML export with a figure from a command-line tool
  under `context-fix.diff`.
- **History**: found in the PR review of `pkp/pkp-lib#13545`
  (2026-10-16 to 2026-11-07, six rounds) and left open at the merge,
  which took the PRs exactly as reviewed in the sixth round; walked
  again at the merged tips on 2026-11-09 with the same result. The
  duplicate galleys from simultaneous exports, found in the same
  review, are their own issue report:
  `docs/issues/2026-10-16-pkp-lib-13545.md`.
