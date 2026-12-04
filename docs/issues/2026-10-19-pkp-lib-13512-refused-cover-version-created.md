# A version created through the REST API with a refused cover image is reported as failed, yet created

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the change is not on `stable-3_4_0`)
  - 3.3: none (code; the change is not on `stable-3_3_0`)
- **Introduced** `pkp/pkp-lib#13512` (direct commit, no PR) · [07bc43fe67](https://github.com/pkp/pkp-lib/commit/07bc43fe6732e0da9d486cea432ac9898d0603ab) · 2026-10-16 · Alec Smecher (asmecher); on `stable-3_5_0` as [092ec34b0f](https://github.com/pkp/pkp-lib/commit/092ec34b0ff6242a3fd9c4c63109f7d45096f259) (2026-10-14)
- **Upstream** none found (2026-12-04); `pkp/pkp-lib#13512` (closed) is the change's own issue
- **Tracked in** spec U49 [A12](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#a12) · [ci-triage](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/tracking/ci-triage.md) "Open regressions" row
- **Checked** 2026-10-19, each branch's tip, and again on OJS `main` on 2026-10-21; the Cause's code re-read at `main` on 2026-12-04 (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A program that creates a new version through the REST API and sends
with it a cover image the app refuses (a file that is not a picture,
or a picture whose file name's extension does not match its kind) is
told "There was an error uploading this image." and expects no new
version. Yet the version is created, without the cover: the
workflow's "Publication" menu lists it.

A program that tries again after the error adds one more version each
time. Nothing is lost, and no screen sends a cover with this request.
Until 2026-10-16 (3.5: 2026-10-14) a cover that was not a picture was
dropped and the version created as asked, with no error.

## Impact

- **Lost**: nothing. A version is added that the request was told had
  failed, without its cover image. It is created without the
  `Publication::add` hook running, and without the submission's
  status and current version being updated afterwards.
- **Who**: programs that create versions through the REST API with a
  cover image. No screen sends a cover with this request: "Create New
  Version" calls `POST …/publications/{id}/version`, which takes no
  cover. The editor sees the extra version in the workflow's
  "Publication" menu.
- **Way round**: delete the extra version. A program that retries
  after the 400 adds one more version on each try.

Low: only the REST API reaches it, and nothing is lost. It would be
medium if a known client sent covers with new versions and retried on
errors.

## Steps to reproduce

Preconditions: the default dataset, OJS `main` (also OMP and OPS, and
`stable-3_5_0`). Submission 4, "Computer Skill Requirements for New
and Existing Teachers: Implications for Policy and Practice", has one
version. (OMP: submission 3, "The Political Economy of Workplace
Injury in Canada"; OPS: submission 1, "The influence of lactation on
the quantity and quality of cashmere production".)

1. Sign in as `rvaca` and open any page of the journal's settings,
   for example Settings › Website.
2. In the browser's console, send the request a program would send:
   upload a text file as a temporary file, then create a new version
   with that file as its cover. The body is built from a `GET` of the
   current version (OMP: `const id = 3` and `seriesId` for
   `sectionId`; OPS: `const id = 1` and `versionStage: 'AO'`; 3.5:
   `version: current.version + 1` and no `versionStage`,
   `versionMajor` or `versionMinor`). `version: 2` is there because
   the schema still lists `version` as required on `main`:

   ```js
   const id = 4;
   const api = pkp.context.apiBaseUrl;
   const headers = {'X-Csrf-Token': pkp.currentUser.csrfToken};
   const get = async (route) => (await fetch(api + route, {headers})).json();
   const versions = async () => (await get(`submissions/${id}`)).publications.length;
   const before = await versions();
   const current = await get(`submissions/${id}/publications/${(await get(`submissions/${id}`)).currentPublicationId}`);
   const form = new FormData();
   form.append('file', new File(['plain text, not an image\n'], 'notes.txt', {type: 'text/plain'}));
   const temporaryFile = await (await fetch(api + 'temporaryFiles', {method: 'POST', headers, body: form})).json();
   const response = await fetch(`${api}submissions/${id}/publications`, {
       method: 'POST',
       headers: {...headers, 'Content-Type': 'application/json'},
       body: JSON.stringify({
           version: 2,
           versionStage: 'VoR',
           versionMajor: 2,
           versionMinor: 0,
           sectionId: current.sectionId,
           title: current.title,
           abstract: current.abstract,
           coverImage: {en: {temporaryFileId: temporaryFile.id, altText: ''}},
       }),
   });
   console.log(response.status, await response.json());
   console.log('versions before:', before, 'after:', await versions());
   ```

3. Open submission 4's workflow and its "Publication" menu.

**Expected**: either 200 and one new version without a cover, as
until 2026-10-16, or 400 and no new version.

**Observed**: 400, and the version is created anyway:

```
400 {"coverImage":["There was an error uploading this image."]}
versions before: 1 after: 2
```

The "Publication" menu lists "Version of Record 2.0" under the
original "Unassigned version" (OPS: "Author's Original 2.0"). OMP and
OPS show the same; on OPS the new version's stored cover is the
request's `{"temporaryFileId":…}`, with no file behind it.

Control: the same request with a PNG cover named `cover.png`, or with
no cover, answers 200 and adds one version.

## Cause

`PKP\publication\Repository::add()` (lib/pkp
`classes/publication/Repository.php`) inserts the publication first
(`$this->dao->insert($publication)`, line 373 on `main` today), then
stores its cover through `_saveFileParam()`.

`07bc43fe67` turned that method's quiet `return null` for a temporary
file that is not a picture into a
`throw new StoreTemporaryFileException(…)` (line 1172 today), and
passes `$isImage` on to `moveTemporaryFile()`, which throws for a
picture the name check refuses (`PKPContextService.php` lines
830-831). `PKPSubmissionController::addPublication()` catches the
exception and answers 400, but nothing removes the inserted row. The
rest of `add()` (the `Publication::add` hook,
`Repo::submission()->updateStatus()`, `updateCurrentPublication()`)
never runs for it.

The rule that breaks: a refusal comes before anything is written.
`validate()` already applies it to a missing temporary file
(`ValidatorFactory::temporaryFilesExist()` for `coverImage`).

Reach:

- `addPublication()` is the only caller that passes a new cover to
  `add()`. `Repo::submission()->add()` creates a submission's first
  version without one (code).
- Editing a version (`PUT …/publications/{id}`) moves the files before
  it writes, so a refused cover leaves the version as it was (walked).

## Proposed fix

A proposal, tried (below); the team decides. Refuse the cover in
`validate()`, before anything is inserted, with the rule the store
applies. A new `ValidatorFactory::temporaryFilesAreImages()` sits
beside `temporaryFilesExist()` and follows its shape: a temporary file
that `getImageExtension()` does not know, or that `isValidImage()`
refuses, becomes the field error `api.400.errorUploadingImage`.
`Publication\Repository::validate()` calls it beside the existing
`temporaryFilesExist()` call for `coverImage`:

```php
ValidatorFactory::temporaryFilesAreImages($validator, ['coverImage'], ['coverImage'], $props, $allowedLocales, $user?->getId());
```

A refused cover then answers 400 from validation before anything is
inserted, for adding and for editing alike. The helper and the call
are in
[fix-followup.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/fix-followup.diff),
which also carries the fixes for two neighbouring faults of the same
change (a highlight's picture deleted by a refused replacement, which
uses the same helper; a category picture stored without its
extension), each filed on its own.

Tried on OJS, OMP and OPS `main`: the snippet answers 400 with
`{"coverImage":{"en":["There was an error uploading this image."]}}`
and the versions stay at 1. Neighbour checks in the same trial: the
same request with `cover.png` adds a version with its cover, and with
no cover adds a version; editing a version's cover with `cover.jpg`
still answers 400 and keeps the earlier cover.

**Alternatives**: delete the inserted publication in
`addPublication()`'s `catch`, as `HighlightsController::add()` does
with `getDataObjectId()`. That is three lines, but the version would
still be inserted and removed, and the hooks that watch publications
would see a delete without an add.

**What goes with it**:

- The 400 body nests the message under the language
  (`{"coverImage":{"en":[…]}}`), as the existing "file not found"
  error of the same field already does.
- No data repair beyond deleting versions added this way.
- Backport: the hunk applies to `stable-3_5_0` as written.
- Test: a unit test with a text file as `coverImage`.

Small: a validation helper following an existing pattern and one call
to it, with a unit test.

## Evidence

- Kept script:
  [`shared/playwright/checks/sync/pkp-lib-13512/followup.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/followup.js),
  part `version` (the snippet above, adapted per app and line, and its
  neighbours). Its header says how to run it and when it reads fixed:
  `npm run fleet-prep -- --feature <f> --dataset 1 --reset`, then
  `PROBE_FEATURE=<f> PROBE_AGENT=<id> FOLLOWUP=version node bin/probe.js <ojs|omp|ops|all> shared/playwright/checks/sync/pkp-lib-13512/followup.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It records what
  each step shows and asserts nothing. The fix is
  [`fix-followup.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/fix-followup.diff).
- Walks, 2026-10-19, PostgreSQL, PKP's default dataset
  (pkp/datasets `eaf024c`), each on a freshly loaded install:
  - `main` at the tips (OJS `6b4323ced7`, OMP `5777025bec`, OPS
    `f048e747b4`, lib/pkp `042726ebf6`): as Observed on the three
    apps.
  - `stable-3_5_0` at the tips (OJS `007c2cd0d6`, OMP `2d575f2506`,
    OPS `e737a9e465`, lib/pkp `092ec34b0f`): 400 with versions 1 → 2,
    as on `main`.
  - Before the change: the `main` tips with lib/pkp's
    `6ff76591a9..042726ebf6` reversed, applied through
    `bin/try-fix.js` and removed after: the snippet answered 200 and
    added one version with no cover.
  - Fix: `node bin/try-fix.js apply shared/playwright/checks/sync/pkp-lib-13512/fix-followup.diff ojs omp ops`,
    the dataset reloaded, the script walked on the three apps, then
    `revert`.
- Re-run 2026-10-21: `followup.js` on OJS with `lib/pkp` at pkp-lib
  `main` `7269eaf6f0`: as Observed.
- Code re-read 2026-12-04 at pkp-lib `main` `1b8e2a4794` (OJS
  `6de0514a75`, OMP `6175a0c00`, OPS `9c18fe98d8`): `add()` inserts at
  line 373 and calls `_saveFileParam()` at line 389; the throw is line
  1172 (`07bc43fe67` by `git blame`); `addPublication()` (lines
  1292-1298 of `api/v1/submissions/PKPSubmissionController.php`) still
  only answers 400; `validate()` calls `temporaryFilesExist()` only.
  `stable-3_5_0`: the same insert and throw at the local tip
  `5af8e67ab4`; pkp-lib's commit list for those files on
  `stable-3_5_0` shows no change since 2026-11-01 (GitHub, branch tip
  `24519ed8eb`).
- 3.4 (`origin/stable-3_4_0` `762235e120`) and 3.3 (`486ca25dac`): no
  `pkp/pkp-lib#13512` commit in the log; `_saveFileParam()` returns
  null for a file that is not a picture.
- Introduced: `git blame` on `main`: the `_saveFileParam()` throw and
  the `addPublication()` catch are `07bc43fe67`. No PR: the commit
  went to `main` directly.
- Upstream: searches on 2026-10-19 and 2026-12-04 (pkp/pkp-lib,
  pkp/ojs, pkp/ui-library: `addPublication` cover, cover image version
  created, publication cover temporary file,
  `StoreTemporaryFileException`, `errorUploadingImage`). Nothing
  covers this fault.
- Not checked: MySQL (the fault does not depend on the database).
- Seen in passing, not caused by this change: OPS answers 500 to
  `POST …/publications` with `versionStage: 'VoR'` instead of a
  validation error (spec U49 A14, filed on its own).
