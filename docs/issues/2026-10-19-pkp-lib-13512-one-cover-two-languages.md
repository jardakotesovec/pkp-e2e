# Saving one cover picture under two languages through the REST API fails with a server error

- **Severity** low
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the change is not on `stable-3_4_0`)
  - 3.3: none (code; the change is not on `stable-3_3_0`)
- **Introduced** `pkp/pkp-lib#13512` (direct commit, no PR) · [07bc43fe67](https://github.com/pkp/pkp-lib/commit/07bc43fe6732e0da9d486cea432ac9898d0603ab) · 2026-10-16 · Alec Smecher (asmecher); on `stable-3_5_0` as [092ec34b0f](https://github.com/pkp/pkp-lib/commit/092ec34b0ff6242a3fd9c4c63109f7d45096f259) (2026-10-14)
- **Upstream** none found (2026-12-04); `pkp/pkp-lib#13512` (closed) is the change's own issue
- **Tracked in** spec U49 [A15](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#a15) · [ci-triage](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/tracking/ci-triage.md) "Open regressions" row
- **Checked** 2026-10-21, each branch's tip; the Cause's code re-read at `main` on 2026-12-04 (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

The server fails when a program saves a version's "Cover Image"
through the REST API and names the same uploaded picture under two
languages. The program expects the picture saved under both, or
refused. Instead the request answers a server error; the version's
cover stays as it was, but a copy of the picture stays unused in the
journal's public folder.

Sent with a new version, the error comes after the version is
created, so a version is added that the program was told had failed.
No screen sends one picture under two languages: the "Cover Image"
field uploads a file per language. Until 2026-10-16 (3.5: 2026-10-14)
the same request saved the first language's cover and dropped the
second without a word.

## Impact

- **Lost**: nothing that was stored. Edited this way, a version keeps
  the cover it had. Created this way, a new version is added anyway,
  and the request is reported as failed.
- **Who**: programs that save a cover image through the REST API and
  reuse one uploaded picture for two languages, on a journal, press or
  server with more than one language.
- **Way round**: upload the picture once per language. The copy left
  in the public folder, which nothing points to, can be deleted by
  hand.

Low: only the REST API reaches it, and nothing stored is lost.

## Steps to reproduce

Preconditions: the default dataset, OJS `main` (also OMP and OPS, and
`stable-3_5_0`). The journal has English and French; submission 5,
"Genetic transformation of forest trees", has an unpublished version
(publication 6) with no cover. (OMP: submission 4, publication 4; OPS:
submission 1, publication 1.)

1. Sign in as `rvaca` and open any page of the journal's settings,
   for example Settings › Website.
2. In the browser's console, upload one PNG as a temporary file and
   save it as the version's cover in both languages:

   ```js
   const api = pkp.context.apiBaseUrl;
   const headers = {'X-Csrf-Token': pkp.currentUser.csrfToken};
   const canvas = Object.assign(document.createElement('canvas'), {width: 400, height: 400});
   const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
   const form = new FormData();
   form.append('file', new File([png], 'cover.png', {type: 'image/png'}));
   const temporaryFile = await (await fetch(api + 'temporaryFiles', {method: 'POST', headers, body: form})).json();
   const cover = {temporaryFileId: temporaryFile.id, altText: ''};
   const response = await fetch(`${api}submissions/5/publications/6`, {
       method: 'PUT',
       headers: {...headers, 'Content-Type': 'application/json'},
       body: JSON.stringify({coverImage: {en: cover, fr_CA: cover}}),
   });
   console.log(response.status);
   ```

3. Read the version back
   (`await (await fetch(api + 'submissions/5/publications/6', {headers})).json()`,
   its `coverImage`) and list the journal's public folder
   (`public/journals/1/`).

**Expected**: either 200 with the picture stored for both languages,
or 400 naming the problem, and no file left behind.

**Observed**: 500. The version has no cover, as before, and
`submission_5_6_coverImage_en.png` is in the journal's public folder
with nothing pointing to it. The server log shows a PHP error raised
while building `StoreTemporaryFileException`. Sent as
`POST …/submissions/5/publications` (a new version with this cover),
the answer is also 500, and the version is created: versions 1 → 2,
the new version's `coverImage` the request's `{"temporaryFileId":…}`
under both languages, and another orphan copy on disk.

Control: the PNG under English only answers 200 and is stored; two
PNGs, one per language, answer 200 and both are stored.

## Cause

`Publication\Repository::edit()` and `add()` call `_saveFileParam()`
once per language. `validate()` checks each language's
`temporaryFileId` (`ValidatorFactory::temporaryFilesExist()`) before
either call, so one file named twice passes.

The first language's `moveTemporaryFile()` moves the file into the
public folder and deletes the temporary file. For the second language,
`getFile()` returns null, and `07bc43fe67` made that case
`throw new StoreTemporaryFileException($temporaryFile, …)`
(`classes/publication/Repository.php`, line 1172 on `main` today). The
constructor is typed `TemporaryFile`, so passing null raises a PHP
error, which the controllers' `catch (StoreTemporaryFileException)`
does not catch. Before the change, `_saveFileParam()` returned null
for a missing file.

Reach: the context's multilingual pictures move one temporary file
per language the same way (code; not walked).

## Proposed fix

A proposal, tried (below); the team decides. Refuse a temporary file
named under more than one language in
`ValidatorFactory::temporaryFilesExist()`, so the request answers 400
before anything is moved:

```php
$seenTemporaryFileIds = [];
foreach ($allowedLocales as $localeKey) {
    // … the existing checks …
    $temporaryFileId = (int) $props[$uploadProp][$localeKey]['temporaryFileId'];
    if (in_array($temporaryFileId, $seenTemporaryFileIds)
        || !$temporaryFileManager->getFile($temporaryFileId, $userId)) {
        $validator->errors()->add($uploadProp . '.' . $localeKey, __('common.noTemporaryFile'));
    }
    $seenTemporaryFileIds[] = $temporaryFileId;
}
```

It is in
[fix-one-file-two-languages.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/fix-one-file-two-languages.diff).
Tried on OPS `main` (lib/pkp `042726ebf6`): the `PUT` and the `POST`
answer 400
`{"coverImage":{"fr_CA":["The file you uploaded could not be found. Please try to upload it again."]}}`, no file is left behind,
and the `POST` adds no version. The controls in the same trial (one
PNG under English only; two PNGs, one per language) still store their
covers.

**Alternatives**: check for a missing file before the exception in
`_saveFileParam()` and raise one that takes no file. That turns the
500 into a 400, but only after the first language's copy is moved,
so the stray file and the created version stay.

**What goes with it**:

- The helper also guards the context's multilingual pictures (not
  walked).
- The message is the existing "file not found" one; a message of its
  own would need a new locale key.
- Not tried together with the fix for the refused-cover version
  (`fix-followup.diff`); the two touch different lines.
- Test: a unit test of `temporaryFilesExist()` with one file under two
  languages, or the e2e scenario in spec U49.

Small: four lines in one helper.

## Evidence

- Kept check:
  [`shared/playwright/checks/U49/H21/h21.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/U49/H21/h21.js),
  phase `cover`: the steps' `PUT`, a control with one PNG under
  English only, a control with two PNGs, and the `POST` with one PNG
  under both languages. It keeps a server error's kind, not its text.
  Run after `npm run fleet-prep -- --feature <f> --dataset <n> --reset`
  with
  `PHASE=cover PROBE_FEATURE=<f> PKP_E2E_DATASET=<n> PROBE_AGENT=<id> PROBE_RUN=r1 node bin/probe.js <ojs|omp|ops> shared/playwright/checks/U49/H21/h21.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It reads fixed
  when the `PUT` and the `POST` answer 400, no copy is left in the
  public folder, and the `POST` adds no version.
- Walks, 2026-10-21, PostgreSQL, PKP's default dataset, each on a
  freshly loaded install, two runs per line:
  - At the tips: OJS `main` `3109a59114` with `lib/pkp` at pkp-lib
    `main` `7269eaf6f0`, OMP `5777025bec` and OPS `f048e747b4`
    (`lib/pkp` `042726ebf6`): the `PUT` 500, the cover unchanged, the
    English copy left; the `POST` 500 and versions 1 → 2; controls
    200.
  - `stable-3_5_0`: OJS `1e78ca0c2b` (`lib/pkp` `68512b5fda`) the
    same; OMP and OPS on the same line the same (the spec's probe of
    that day, lib/pkp `68512b5fda`).
  - Before the change: OPS with `lib/pkp` checked out at `6ff76591a9`
    (the parent of `07bc43fe67`): the `PUT` 200, English stored,
    French dropped; the `POST` 200, versions 1 → 2.
  - Fix: `node bin/try-fix.js apply shared/playwright/checks/sync/pkp-lib-13512/fix-one-file-two-languages.diff ops`,
    the dataset reloaded, `h21.js` walked, then `revert`.
- Code re-read 2026-12-04 at pkp-lib `main` `1b8e2a4794` (OJS
  `6de0514a75`, OMP `6175a0c00`, OPS `9c18fe98d8`):
  `temporaryFilesExist()` still checks each language's file on its
  own, with no check for a file named twice; `_saveFileParam()` still
  throws with `$temporaryFile` null when `getFile()` finds nothing
  (line 1170 tests `!$temporaryFile`, line 1172 throws, `07bc43fe67`
  by `git blame`); the `StoreTemporaryFileException` constructor still
  takes `TemporaryFile $temporaryFile`, not nullable.
  `stable-3_5_0`: the same at the local tip `5af8e67ab4`; pkp-lib's
  commit list for those files on `stable-3_5_0` shows no change since
  2026-11-01 (GitHub, branch tip `24519ed8eb`).
- 3.4 (`origin/stable-3_4_0` `762235e120`) and 3.3 (`486ca25dac`): no
  `pkp/pkp-lib#13512` commit in the log; `_saveFileParam()` returns
  null for a missing file.
- Upstream: searches on 2026-10-19 and 2026-12-04 (pkp/pkp-lib,
  pkp/ojs, pkp/ui-library: cover image same file locales,
  `temporaryFileId` two locales, `StoreTemporaryFileException`).
  Nothing covers this fault.
- Not checked: MySQL (the fault does not depend on the database); the
  exact PHP error line (the kept check keeps the error's kind only).
