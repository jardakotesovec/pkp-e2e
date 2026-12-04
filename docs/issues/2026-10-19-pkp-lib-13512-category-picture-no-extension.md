# A manager's category picture is stored as a file with no extension

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none (code; categories are saved by the older `CategoryForm`, which names the file itself)
  - 3.4: none (code; the same)
  - 3.3: none (code; the same)
- **Introduced** `pkp/pkp-lib#13512` (direct commits, no PR) · [07bc43fe67](https://github.com/pkp/pkp-lib/commit/07bc43fe6732e0da9d486cea432ac9898d0603ab) and [042726ebf6](https://github.com/pkp/pkp-lib/commit/042726ebf6da656b4d3485644d644a0a6fc3b48f) · 2026-10-16 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-04); `pkp/pkp-lib#13512` (closed) is the change's own issue
- **Tracked in** spec U16 [A25](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U16-categories.md#a25) · [ci-triage](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/tracking/ci-triage.md) "Open regressions" row
- **Checked** 2026-10-19, `main`'s tips, and again on OJS `main` on 2026-10-21; the Cause's code re-read at `main` on 2026-12-04 (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A manager gives a category a "Cover Image", a PNG for one, and saves:
"Category saved". The picture is kept as a file whose name has no
extension, `8-category` for one, where until 2026-10-16 it was kept as
`8-category.png`.

Nothing on screen is lost: "Edit Category" previews the picture, and
the category page shows its small copy, which keeps its extension. But
the full-size picture's address offers it under the name with no
extension, so a visitor who saves it gets a file their computer may
not open as a picture.

## Impact

- **Lost**: nothing on screen. A reader who saves the full-size
  picture gets a file named `8-category`.
- **Who**: every journal, press or server manager who adds a picture
  to a category.
- **Way round**: none needed.

Low: a wrong file name that nothing on screen relies on today.

## Steps to reproduce

Preconditions: the default dataset, OJS `main` (also OMP and OPS);
`photo.png`, any PNG picture.

1. Sign in as `rvaca` on the journal's login page
   (`/index.php/publicknowledge/login`).
2. Open Settings › Journal › "Categories" (OMP: Settings › Press; OPS:
   Settings › Server) and press "Add Category".
3. Fill in "Name" "Maps" and "Path" `maps`. Under "Cover Image" press
   "Upload File", choose `photo.png`, and press "Save".
4. Look at the journal's public folder, or open the category's
   full-size picture,
   `/index.php/publicknowledge/catalog/fullSize?type=category&id=8`
   (OPS: `preprints/fullSize`).

**Expected**: the picture stored as `8-category.png`, as until
2026-10-16.

**Observed**: `public/journals/1/` holds `8-category` and
`8-category-thumbnail.png`. The category's stored image reads
`"uploadName":"8-category"`. The full-size address answers 200 with
`Content-Type: image/png` and
`Content-Disposition: inline; filename="8-category"`. The "Edit Category" window's preview
(`…/public/journals/1/8-category?…`) and the category page's
thumbnail show the picture.

## Cause

`CategoryCategoryController::saveCategory()` (lib/pkp
`api/v1/categories/CategoryCategoryController.php`, line 200) stores
the picture with
`moveTemporaryFile($context, $temporaryFile, $filenameBase, $user)`, without `$isImage` or `$extension`.

`07bc43fe67` split `PKPContextService::moveTemporaryFile()` into two
branches. The non-image branch now takes its extension from
`getDocumentExtension()` alone:

```php
} else {
    $extension ??= $publicFileManager->getDocumentExtension($temporaryFile->getFileType());   // false for image/png
}
$fileName .= $extension;
```

Before, a type `getDocumentExtension()` did not know fell back to
`getImageExtension()` (`if (!$extension || $isImage)`), so a PNG got
`.png`. Between `07bc43fe67` and `042726ebf6` the same save answered
500, because the controller still passed a user id where the method
now takes a `User`. `042726ebf6` fixed the argument and exposed this.

Reach: the category picture is the only caller of
`moveTemporaryFile()` without `$isImage` or `$extension`, in the three
apps (code). The thumbnail is named by the controller's own
`generateThumbnail()` and keeps `.png`.

## Proposed fix

A proposal, tried (below); the team decides. Pass the picture's
extension, as the thumbnail and the style sheet (`extension: '.css'`)
already do:

```diff
-            $fileName = app()->get('context')->moveTemporaryFile($context, $temporaryFile, $filenameBase, $user);
+            $fileName = app()->get('context')->moveTemporaryFile($context, $temporaryFile, $filenameBase, $user, extension: $temporaryFileManager->getImageExtension($temporaryFile->getFileType()));
```

`PKP\category\Repository::validate()` has already checked that the
file is a JPEG, PNG or GIF picture, so this stores exactly what was
stored before the change, and adds no new refusal. The line is one
hunk of
[fix-followup.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/fix-followup.diff),
which also carries the fixes for two neighbouring faults of the same
change, each filed on its own.

Tried on OJS, OMP and OPS `main`: the picture is stored as
`8-category.png`, the "Edit Category" preview and the category page's
thumbnail show it, and the full-size address names
`filename="8-category.png"`. Neighbour check: a PNG named `photo.jpg`
is still accepted and stored as `9-category.png`, as before the
change, so the fix adds no refusal.

**Alternatives**:

- `isImage: true`. This also applies the name check of
  `FileManager::isValidImage()`. A PNG named `.jpg` would then throw
  from the store, after the controller has already deleted the old
  picture, and the controller does not catch it, so the save would
  answer 500. If the team wants the name check on categories, it
  belongs in `PKP\category\Repository::validate()`, with this line
  kept.
- Restore the image fallback in `moveTemporaryFile()`'s non-image
  branch. That restores the old behaviour for every caller, but it
  hides the missing flag at the one caller that has it wrong.

**What goes with it**: categories saved on `main` since 2026-10-16
keep their extensionless file. It still shows, so a repair is
optional; saving the picture again stores it with its extension. No
backport is needed. Test: an e2e guard in spec U16 (the stored name
ends in the picture's extension).

Small: one argument at one caller.

## Evidence

- Kept script:
  [`shared/playwright/checks/sync/pkp-lib-13512/followup.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/followup.js),
  part `category`. Its header says how to run it and when it reads
  fixed: `npm run fleet-prep -- --feature <f> --dataset 1 --reset`,
  then
  `PROBE_FEATURE=<f> PROBE_AGENT=<id> FOLLOWUP=category node bin/probe.js <ojs|omp|ops|all> shared/playwright/checks/sync/pkp-lib-13512/followup.js`.
  It records what each step shows and asserts nothing. The fix is
  [`fix-followup.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13512/fix-followup.diff).
- Walks, 2026-10-19, PostgreSQL, PKP's default dataset
  (pkp/datasets `eaf024c`), each on a freshly loaded install:
  - `main` at the tips (OJS `6b4323ced7`, OMP `5777025bec`, OPS
    `f048e747b4`, lib/pkp `042726ebf6`): as Observed on the three
    apps (the category page's thumbnail read on OJS and OPS).
  - Before the change: the `main` tips with lib/pkp's
    `6ff76591a9..042726ebf6` reversed, applied through
    `bin/try-fix.js` and removed after: stored as `8-category.png`.
  - Fix: `node bin/try-fix.js apply shared/playwright/checks/sync/pkp-lib-13512/fix-followup.diff ojs omp ops`,
    the dataset reloaded, the script walked on the three apps, then
    `revert`.
  - 3.5 not walked: `stable-3_5_0` has no category API.
- Re-run 2026-10-21: `followup.js` on OJS with `lib/pkp` at pkp-lib
  `main` `7269eaf6f0`: as Observed.
- Code re-read 2026-12-04 at pkp-lib `main` `1b8e2a4794` (OJS
  `6de0514a75`, OMP `6175a0c00`, OPS `9c18fe98d8`): line 200 still
  calls `moveTemporaryFile($context, $temporaryFile, $filenameBase, $user)`
  (`042726ebf6` by `git blame`), and the non-image branch (lines
  833-834) still takes `getDocumentExtension()` alone (`07bc43fe67`).
- 3.5, 3.4, 3.3: categories are saved through
  `controllers/grid/settings/category/form/CategoryForm.php`, which
  names the file `<id>-category<image extension>` itself.
- Introduced: `git blame` on `main`: the split of
  `moveTemporaryFile()` (lines 828-834 of
  `classes/services/PKPContextService.php`) is `07bc43fe67`; the
  category call (line 200) is `042726ebf6`. No PR: both commits went
  to `main` directly.
- Upstream: searches on 2026-10-19 and 2026-12-04 (pkp/pkp-lib,
  pkp/ojs, pkp/ui-library: category image, category image extension,
  `moveTemporaryFile`). Nothing covers this fault.
  `pkp/pkp-lib#13730` (closed 2026-11-08, fixed by `pkp/omp#2553`) was
  OMP's full-size category address reading a wrong folder, a different
  fault; since that fix OMP's full-size address reads the press's
  public folder like OJS and OPS (not walked since).
- Not checked: MySQL (the fault does not depend on the database); how
  Apache or nginx serve the extensionless file (the test server
  sniffed it as a PNG).
