# One file revised in two windows: one "Cancel" does nothing, and a cancelled upload stays as the file

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP (walked), OPS (code; the same pkp-lib code)
  - 3.5: none (code; "Cancel" restores the file the wizard posts)
  - 3.4: none (code; the same restore)
  - 3.3: none (code; the same restore)
- **Introduced** `pkp/pkp-lib#13288` for `pkp/pkp-lib#13286` · [11c86d536f](https://github.com/pkp/pkp-lib/commit/11c86d536fa291cbadbaa9094c4cb770f5046bdf) · 2026-09-08 · Touhidur Rahman (touhidurabir); merged 2026-09-27 as [f38c4a4a10](https://github.com/pkp/pkp-lib/commit/f38c4a4a10c13a0764a7fd93f0bce1b51d947660)
- **Upstream** none found (2026-12-04); `pkp/pkp-lib#13286` (open) is the change's own issue
- **Tracked in** spec U36 [A24](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U36-submission-files.md#a24); ci-triage row
- **Checked** 2026-09-27 (OJS, OMP) and 2026-09-30 (OJS), each branch's tip then; the Cause's code re-read at `main` on 2026-12-04
- **Model** claude-opus-5-5

## Summary

The same person opens the upload wizard on the same file in two browser
windows: the first uploads a revision, the second then uploads another
revision of the same file. Each "Cancel" is expected to close its window
and, once both are cancelled, leave the file as it was before either
opened.

Instead, "Cancel" in the first window does nothing and shows no
message, and the window stays open, whichever window is cancelled
first. Either way the list ends up showing the first window's revision,
and the Activity Log & Notes window and the file's "History" both keep
its line "A file revision "{file name}" was uploaded…", with a working
"Download".

Both cancels restored the original until the September 2026 change
that made "Cancel" restore a renamed file too.

## Impact

- **Lost**: the file silently keeps an upload its uploader cancelled.
  The original stays in the file's history.
- **Who**: one person with two windows on the same submission (common
  when comparing files) who revises the same file in both and cancels
  both.
- **Way round**: a second press of "Cancel" closes the window; download
  the original from the file's history and upload it again as a
  revision.

Medium: it needs one file revised in two windows at once, which is
unusual, and the window that stays open hints at a failure, but the
file is left as a cancelled upload without a message.

## Steps to reproduce

Preconditions:

- A fresh install of OJS `main` (or OMP); a journal (or press) with an
  Editor and an Author.
- A submission whose "Submission Files" list holds `article.pdf`,
  uploaded by the Author.

1. Window A: as the Editor, open the submission's workflow, "Submission
   Files", "Upload", revise `article.pdf` with `rev-a.pdf`; stay on
   step 1 after the upload finishes.
2. Window B (same browser, same account): open the same workflow,
   "Upload", revise the same file (now listed as `rev-a.pdf`) with
   `rev-b.pdf`; stay on step 1.
3. Press "Cancel" in window B.
4. Press "Cancel" in window A.
5. Reload and read "Submission Files".

**Expected** (as before the change): both windows close and the list
shows `article.pdf`.

**Observed**: window B closes and the list shows `rev-a.pdf`. Window A's
"Cancel" answers `{"status":false,"content":""}`; nothing is shown and
the window stays open. After the reload the list still shows
`rev-a.pdf`, and Activity Log & Notes lists "A file revision "rev-a.pdf"
was uploaded …" with its "Download".

Cancelled in the other order (A first, then B), A's "Cancel" answers
`status:false` and A stays open; a second press closes it without a
request. B's "Cancel" then closes B, and the list reads `rev-a.pdf`.

## Cause

Window B's upload overwrites the one session key per submission file
that `FileUploadWizardHandler::uploadFile()` writes, with the
`rev-a.pdf` state as "the original".

In `PKPManageFileApiHandler::cancelFileUpload()`:

- cancelled second, window A finds no stored state, because B's cancel
  restored `rev-a.pdf` and removed the key
  (`$request->getSession()->remove(…)`, line 122), and returns
  `JSONMessage(false)` (line 131);
- cancelled first, window A's cancel is refused (line 113) because its
  upload is no longer the file's current revision.

The old code restored from the state each wizard posted
(`originalFile`), so the two windows shared nothing. The page script
shows nothing when the cancel answers `status:false`.

Reach:

- every file list that offers "Upload" with a revision (driven on OJS
  and OMP; OPS by the code, the same pkp-lib handlers);
- a galley's "Change File" (not driven);
- the same session key is what fails on a second pick in one window, a
  separate issue report
  (https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/issues/2026-09-27-pkp-lib-13288.md).

## Proposed fix

A proposal, not tried: key the stored state by the wizard run as well
as the file (a token the wizard receives with its first upload and
posts back on cancel), so each window restores what it replaced.

**Alternatives**:

- Fall back to the posted `originalFile` after checking it against the
  file's revisions, as the code before the change did, when no state is
  stored for the file.

**What goes with it**: the page script should show the failure instead
of leaving the window open without a word. A test with two windows on
one file, as the kept check in Evidence does.

Medium: the wizard's page script and two pkp-lib handlers carry the
token, and it is not yet tried.

## Evidence

- **Kept script**: `cancel-picks.js` in
  https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13288/,
  `MODE=s2` (two windows, cancel B then A):
  `PROBE_FEATURE=sync PROBE_AGENT=<agent> MODE=s2 node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13288/cancel-picks.js`.
  It runs on a scratch journal of its own, not the default dataset, and
  records `result-s2-<app>.json` with the file list before and after,
  the cancel responses and the Activity Log rows. Fixed when `cancelA`
  answers `status:true` and the list reads `article.pdf` again.
- **Walks**, 2026-09-27 at OJS `72b85f4ba0`, OMP `3cd59e9443` (lib/pkp
  `26ae6431b5`):
  - B cancelled first (the Steps), OJS, as an Editor: B `status:true`,
    the list "rev-a.pdf"; A `status:false`, the window open. Held on a
    freshly reset OJS the same day.
  - A cancelled first, OJS and OMP, one run each, as the Journal
    Manager: A `status:false` and open, a second press closed it without
    a request, the list "rev-B.pdf"; B `status:true`, the list
    "rev-A.pdf", with its line and "Download" in the Activity Log and
    the file's "History".
  - Again 2026-09-30 at OJS `7ce98ec09e` / lib/pkp `3dc90c81a6`:
    `cancelA` `status:false`.
  - Walked on PostgreSQL; MySQL not checked (the fault is in the
    session, not a query).
- **Before the change**: OJS with lib/pkp at `1ad4a14bb2` on a reset
  database, the same script: both cancels answered `status:true` and
  restored `article.pdf`.
- **Code re-read 2026-12-04**: pkp-lib `main` `1b8e2a4794` (the apps'
  lib/pkp pointer `135bfe35a6`): `uploadFile()` still `put`s the key on
  every upload (`FileUploadWizardHandler.php` lines 447 to 456, from
  `11c86d536f`); `cancelFileUpload()` lines 113, 122 and 131 as above.
  The wizard handler's only later commit, `14be02ceee` (2026-12-03),
  leaves those lines unchanged.
- **Other lines**, read in the code: pkp-lib `stable-3_5_0`
  `aa38b5c7bc`, `stable-3_4_0` `762235e120` and `stable-3_3_0`
  `486ca25dac` have no session key (`getOriginalFileSessionKey`); their
  `cancelFileUpload()` restores the posted `originalFile` after checking
  it against the file's revisions.
- **Steps**: written for a fresh install with a journal of its own, as
  the walks ran; not yet walked on the default dataset.
- **Not driven**: OPS, a galley's "Change File", two different people
  revising one file.
