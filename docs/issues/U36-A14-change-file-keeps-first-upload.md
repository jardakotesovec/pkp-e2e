# Upload wizard: "Change File" on step 1 uploads the second file but keeps the first, and the list shows both

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS (the file lists, and a new galley's upload)
  - 3.5: OJS, OMP, OPS (the file lists, and a new galley's upload)
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#6292` for `pkp/pkp-lib#6057` · [5f383f87c3](https://github.com/pkp/pkp-lib/commit/5f383f87c30496e3de612aeb1bb2f4f5f80f4629) · 2020-10-19 · Nate Wright (NateWr)
- **Upstream** none found (2026-11-30); history: `pkp/pkp-lib#2794` reported the same symptom in 2017 and was closed with a fix, which the Introduced change undid
- **Tracked in** spec U36 [A14](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U36-submission-files.md#a14)
- **Checked** 2026-11-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-11-30: walked again on `main` and 3.5. The report adds
the "Cancel" and reviewer cases, the editor's delete of a reviewer's
leftover, and the server log line of each refused delete.

## Summary

In step 1 of the upload wizard, a person uploads a new file, then
presses "Change File" and picks another, expecting the second to replace
the first. The second is uploaded, but the first stays: after "Complete"
the list holds both. The first is listed under the file name it was
uploaded with and the component chosen in step 1 (none on a reviewer's
file). "Cancel" after the swap closes the window and removes only the
second file; the first stays listed, with no message. The wizard does
ask the server to remove the first file, but the server refuses it for
every role, and no message shows.

The first file sits on the list as a file of the submission until
someone deletes it there. On "Submission Files" that is in front of the
editors; an author's leftover on "Revisions Uploaded" is among the
revised files the editors read. A reviewer's leftover on step 3's
"Reviewer Files" is listed among the reviewer's files in the editor's
"Read Review" window.

Only a new file is affected. When the upload revises an existing file,
no second row appears. On a preprint server the wizard uploads a new
galley's file, and there the first file stays stored but no screen
shows it.

## Impact

- **Lost**: nothing, and nobody is told that the first file stayed.
- **Who**: anyone who uploads a new file through the wizard and presses
  "Change File" after picking the wrong file: an editor on a stage's
  file list, an author uploading revisions, a reviewer attaching a file
  to the review.
- **Way round**: "Delete" on the first file's row, once someone notices
  it. A reviewer has that "Delete" only until the review is submitted.
  After that the editor can still delete the file, through "Read
  Review" › "Modify Review" (on 3.5, in the "Read Review" window
  itself). The leftover reaches the author only if an editor attaches it
  to a decision email or the review is open.

Medium: the swap looks done and is not, and a file the uploader took
back is shown to the others who read the list, but someone can still
delete it there. The rating rests on the rows left on the workflow's and
the review's file lists. A new galley's leftover cannot be deleted on
screen, but no screen offers it and the public download address refuses
it, so it costs storage only.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`: OJS (the journal
  `publicknowledge`) or OMP (the press `publicknowledge`).
- Two small files on your computer; the steps call them
  `u36c-first.pdf` and `u36c-second.pdf`.

Adding a file to "Submission Files" (OJS, OMP):

1. Sign in as the editor `dbarnes` (password `dbarnesdbarnes`).
2. Open submission 4, "Computer Skill Requirements for New and Existing
   Teachers: Implications for Policy and Practice" (on a press,
   submission 3, "The Political Economy of Workplace Injury in Canada"):
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=4`.
   "Submission Files" lists one file (five on the press).
3. Press "Upload" above "Submission Files". The window "Upload
   Submission File" opens on "1. Upload File".
4. Choose "Article Text" under "Article Component" (on a press, "Book
   Manuscript" under "Submission Component").
5. Press "Upload File" and pick `u36c-first.pdf`. The box reads
   "u36c-first.pdf" with a "Change File" button.
6. Press "Change File" and pick `u36c-second.pdf`. The box now reads
   "u36c-second.pdf".
7. Press "Continue", "Continue" again on "2. Review Details", then
   "Complete".
8. Read "Submission Files", reload the page and read it again.

**Expected**: the list gains one row, "u36c-second.pdf".

**Observed**: the list gains two rows, "u36c-second.pdf" and
"u36c-first.pdf", both "Article Text" ("Book Manuscript" on the press),
before and after the reload. Step 6 showed no message. At that step the
page asked the server to delete the first file and was refused:

```
POST /index.php/publicknowledge/$$$call$$$/api/file/manage-file-api/delete-file?submissionId=4&stageId=1&fileStage=2&suppressNotification=1
id=47&fileId=28&name=u36c-first.pdf&genreId=1&csrfToken=…

200 {"status":false,"content":"The current user is not authorized to access the specified submission file.","elementId":"0","events":[]}
```

The server log gets one line per refused delete (PHP 8.3):

```
PHP Warning:  Undefined array key "submissionFileId" in …/lib/pkp/controllers/api/file/PKPManageFileApiHandler.php on line 54
```

The author `lkumiega` gets the same on submission 13's "Revisions
Uploaded" (opened from "My Submissions", "Upload" above the list,
"Article Text"): both files are listed after "Complete".

"Cancel" after the swap (OJS, OMP): take steps 1 to 6 of "Adding a
file to "Submission Files"", then:

7. Press "Cancel" under the steps. It asks nothing and the window
   closes.
8. Read "Submission Files", reload the page and read it again.

**Expected**: the list as it was before step 3, one file (five on the
press).

**Observed**: the list holds "u36c-first.pdf", "Article Text" ("Book
Manuscript" on the press), beside the dataset's files, before and after
the reload. Step 6 sent the same refused `delete-file`; "Cancel" sent
`cancel-file-upload` for `u36c-second.pdf`, answered `status:true`.

A reviewer's attachment (OJS, OMP):

1. Sign in as the reviewer (the password is the username twice): on a
   journal `jjanssen`, for submission 12, "Sodium butyrate improves
   growth performance of weaned piglets during the first period after
   weaning"; on a press `alzacharia`, for submission 2, "The West and
   Beyond: New Perspectives on an Imagined Region". Both requests are
   not yet answered.
2. Open the review
   (`/index.php/publicknowledge/en/reviewer/submission/12`, on the press
   `…/2`), tick the privacy box if it is shown, press "Accept Review,
   Continue to Step #2", then "Continue to Step #3".
3. Under "Reviewer Files", press "Upload File". The window opens on
   "1. Upload File", with no component list.
4. Press "Upload File" and pick `u36c-first.pdf`, then "Change File" and
   pick `u36c-second.pdf`.
5. Press "Continue", "Continue", then "Complete". Reload the page and
   read "Reviewer Files".
6. Type a comment in the review box, choose "Accept Submission" under
   "Recommendation" (journal only), press "Submit Review" and "OK". The
   page moves on to "4. Completion".
7. Press "3. Download & Review" and read "Reviewer Files".
8. Sign in as `dbarnes`, open the submission and press "Read Review" on
   the reviewer's row. Read "Reviewer Files" and each file's "More
   Actions" menu.
9. Press "Modify Review", then "Modify Review" in the question "Modify
   this review?". In the window that opens, read each file's "More
   Actions" menu.

**Expected**: "Reviewer Files" lists `u36c-second.pdf` alone at steps
5, 7, 8 and 9.

**Observed**: step 5 lists both files, each with an empty "Component"
and the actions "Edit" and "Delete". At step 7 both are still listed,
each with "Edit" alone. At step 8 the "Read Review" window lists both,
each menu offering "More Information" alone. At step 9 each menu
offers "Update File Details", "More Information" and "Delete". Step 4
sent the same refused `delete-file`. [On 3.5 the "Read Review" window
has no "Modify Review"; its "Reviewer Files" list is the one the editor
deletes from (Evidence).]

On a preprint server (the default dataset, OPS `main`), where the wizard
uploads a new galley's file:

1. Sign in as `dbarnes` (password `dbarnesdbarnes`), a manager there.
2. Open preprint 1, "The influence of lactation on the quantity and
   quality of cashmere production", and its "Galleys" page.
3. Press "Add galley", type the label "u36c PDF" and press "Save". The
   window "Upload a File Ready for Publication" opens by itself on
   "1. Upload File".
4. Choose "Preprint Text" under "Preprint Component", then take steps 5
   to 7 of "Adding a file to "Submission Files"".

**Expected**: the galley "u36c PDF" holds one file, `u36c-second.pdf`.

**Observed**: the same refused `delete-file` request at the swap. The
"Galleys" list shows "u36c PDF", which serves `u36c-second.pdf`. No
screen shows `u36c-first.pdf`; that it is still stored for the galley is
read from the database (Evidence).

## Cause

The wizard's delete request names the file in the wrong field.
`FileUploadWizardHandler.prototype.handleRemovedFiles`
(`lib/pkp/js/controllers/wizard/fileUpload/FileUploadWizardHandler.js`,
line 363) posts the first upload's stored answer (`id`, `fileId`,
`name`, `genreId`) to `ManageFileApiHandler` `deleteFile`. That answer
is `storedData`, the copy of the upload's response which
`UploaderHandler.prototype.uploadComplete` keeps on the uploader's file
entry, so it is still at hand when the second pick removes the entry.
`PKPManageFileApiHandler::authorize()` builds its
`SubmissionFileAccessPolicy` from `$args['submissionFileId']`, which the
request does not carry. The policy finds no file and refuses, whoever
asks.

`authorize()` reads the key without a check, so each refusal also
logs PHP's "Undefined array key" warning, and the policy is asked for
submission file 0.

The wizard's "Cancel" request, in the same handler, does it right:
`wizardCancelRequested()` sets `submissionFileId` from `id` first, under
the comment "Authorization policy expects to find the submissionFileId
para". The handler ignores the delete's answer ("There's no error
handling done for the response"), so the refusal is silent.

"Cancel" after a swap leaves the first file for the same reason.
`wizardCancelRequested()` cancels only `uploadedFile_`, which
`handleFileUploaded()` replaced with the second upload: the first was
meant to be gone already, by the delete at the swap.

The submission files refactor of 2020 (`pkp/pkp-lib#6057`) brought the
mismatch. Until then the upload answered `fileId` and `revision`, and
the policy read exactly those two from the request, so the delete
worked. That had been the fix for `pkp/pkp-lib#2794` in 2017. The
refactor changed the answer to `id` and `fileId` and the policy to
`submissionFileId`; "Cancel" was adjusted, the "Change File" delete was
not.

Reach:

- Every place the wizard uploads a new file. On screen: "Submission
  Files" on a journal and a press, an author's "Revisions Uploaded" on a
  journal, a reviewer's "Reviewer Files" on both (and the editor's
  "Read Review", which lists them), and a new galley's upload on a
  preprint server. In the code: the workflow's other file lists, a
  discussion's file, a dependent file and a journal's "Add galley" open
  the same wizard.
- A reviewer's leftover reaches the author only through an editor. The
  decision emails of a review round offer every reviewer file of the
  round under "Review Files" to attach (`InExternalReviewRound::getFileAttachers()`),
  and on an open review that the editor has confirmed the author's
  "Read Review" lists all of the reviewer's files
  (`AuthorOpenReviewAttachmentsGridHandler`). Both checked in the code.
- A new galley's leftover is a stored file tied to the galley that the
  galley does not point at. `PreprintHandler::download()` and
  `ArticleHandler::download()` serve a file id other than the galley's
  own only when it is a dependent or media file of the galley's file,
  so readers cannot fetch it (checked in the code).
- A revision ("If you are uploading a revision of an existing file…", or
  an existing galley's "Change File") sends the same refused request.
  There the first pick stays as one of the file's earlier uploads, in
  its "History", not as a row (on screen, OJS and OMP). That leftover is
  what the open regression report on PR `pkp/pkp-lib#13288` (the fix for
  issue `pkp/pkp-lib#13286`) runs into when "Cancel" follows a second
  pick (spec U36
  [A23](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U36-submission-files.md#a23));
  this report's fix leaves revisions as they are.
- Stored data: each such swap of a new file since 3.3 has left the first
  file as a submission file of its own.

## Proposed fix

A proposal: send `submissionFileId` with the delete, as "Cancel" already
does, and send no delete when the replaced upload was a revision. The
diff is
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/change-file-keeps-first-upload/fix.diff):

```diff
--- a/lib/pkp/js/controllers/wizard/fileUpload/FileUploadWizardHandler.js
+++ b/lib/pkp/js/controllers/wizard/fileUpload/FileUploadWizardHandler.js
@@ -359,7 +359,14 @@
 			if (typeof file[i].storedData === 'undefined') {
 				return;
 			}
+			// A replaced upload that revised an existing file is one of that
+			// file's revisions: deleting it would delete the file being revised.
+			if (typeof file[i].storedData.originalFile !== 'undefined') {
+				continue;
+			}
 			file[i].storedData.csrfToken = this.csrfToken_;
+			// Authorization policy expects to find the submissionFileId param
+			file[i].storedData.submissionFileId = file[i].storedData.id;
 			$.post(this.deleteUrl_, file[i].storedData);
 		}
 	};
```

The skip is needed because `deleteFile` no longer deletes one upload.
Since the refactor it calls `Repo::submissionFile()->delete()`, which
removes the submission file with every earlier upload. For a revision,
`id` is the file being revised, so the bare parameter fix would delete
the original. The upload's answer carries `originalFile` exactly when it
revised a file (`FileUploadWizardHandler::_getUploadedFileInfo()`).

The skip tests `storedData.originalFile`. `handleFileUploaded()` deletes
`originalFile` from the object it receives, but that is a second parse
of the response (`FileUploadFormHandler.handleUploadResponse`), not
`storedData`.

Tried on `main`:

- OJS, OMP and OPS, the Steps: the delete answers `status:true`, the
  list gains only "u36c-second.pdf", and the preprint's galley keeps one
  stored file.
- OJS and OMP, "Cancel" after the swap: the list reads as before the
  window opened.
- OJS and OMP, a reviewer's attachment: "Reviewer Files", before and
  after the submit, and the editor's "Read Review" list only
  "u36c-second.pdf".
- With the fix in, no walk logged the PHP warning.
- OJS, the author's "Revisions Uploaded" (tried 2026-10-02): one row,
  "u36c-second.pdf". The round's status is "revisions submitted" after
  the first upload and at the end, as without the fix.
- OJS and OMP, the swap on a revision of an existing file: with the fix
  applied and with it reverted, the list keeps its number of rows and
  the revised row reads "u36c-second.pdf". With the fix no delete is
  sent.

**Alternatives**

- Reading `id` in `PKPManageFileApiHandler::authorize()` when
  `submissionFileId` is missing: it makes the handler guess for one
  caller, and a revision's first pick would then delete the whole file.
- Dropping a revision's first pick too, by posting `cancelFileUpload`
  for it before the second upload: it races the second upload and
  touches the cancel logic of `pkp/pkp-lib#13286`, so it belongs with
  that work.
- Posting a new file's first pick to `cancelFileUpload` rather than
  `deleteFile`: on `main` it accepts that pick (the file the submission
  file points at, with no earlier revision) and erases its log lines.
  But it ties the swap to the branch of `cancelFileUpload()` that the
  open PRs for `pkp/pkp-lib#13825` change, so the delete is the safer
  choice now (not tried).

**What goes with it**

- The delete that now works is the full `Repo::submissionFile()->delete()`.
  It writes the "file deleted" lines to the activity log, after the
  first upload's own lines and before the second's (on screen: two
  `submission.event.fileDeleted` entries for "u36c-first.pdf"). For a
  review-revision file it also updates the authors' pending-revisions
  notifications and the round's status, and for a copyedit file the
  copyeditor notifications. The second upload then sets them again; the
  round ended "revisions submitted" in the walk. The notifications and
  the Copyediting lists were not looked at.
- The activity log keeps the swapped-away file's lines: its upload and
  the two "file deleted" lines. That is intended, and it differs from
  `pkp/pkp-lib#13286` on purpose. `cancelFileUpload()` now erases a
  cancelled upload's lines (`deleteRevisionLogEntries()`) because that
  upload "should never became part of the file's history". The first
  pick of a new file is different: by the swap it is already a stored,
  logged submission file of its own, and the wizard deletes it for the
  person as the row's "Delete" would, with the same record. The lines
  offer no download, because `EventLogGridRow` drops the link of a
  deleted submission file. With the fix in, "Cancel" after a swap leaves
  four lines for "u36c-first.pdf" and none for the cancelled
  "u36c-second.pdf" (database read). If the team wants a swap to leave
  no trace either, the delete can post to `cancelFileUpload` instead
  (see Alternatives).
- The minified `js/pkp.min.js` of each app is rebuilt, as the 2017 fix
  did.
- Backport: the handler's code is the same on 3.5, 3.4 and 3.3, and all
  three answer `originalFile` for a revision, so the diff is expected
  to apply as written (not tried there).
- Guard: pkp's Cypress tests have no "Change File" step; one in the
  file-upload test would have caught it. This campaign's e2e scenario is
  a **Planned** item in spec U36.

Small: two statements in one JavaScript handler, following the "Cancel"
request beside it, plus the rebuilt bundle; no API, hook or other screen
changes. Leftovers already stored need no repair: those on a list are
ordinary rows a person can delete, and a galley's are left as unused
storage.

## Evidence

- The script
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/change-file-keeps-first-upload/walk.js)
  (helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/change-file-keeps-first-upload/lib.js))
  takes steps 1 to 8 on OJS and OMP and the preprint steps on OPS
  (`MODE=walk`, the default). `MODE=cancel` takes the "Cancel" steps and
  `MODE=reviewer` the reviewer's (OJS, OMP); `MODE=rev` takes the
  author's "Revisions Uploaded" on OJS, and `MODE=nb` the swap on a
  revision of the dataset's own file (OJS, OMP). It records the list,
  the wizard's requests with their answers, the server log's warnings
  and the submission's stored files. Each run starts from an install
  freshly loaded from the default dataset:
  `MODE=<mode> PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/change-file-keeps-first-upload/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Where the walk differs from the Steps: it opens the submission by its
  address, and it hands each file to the upload box's file input
  instead of pressing the button. At the editor's "More Actions" menus
  it reads the items and presses none.
- The stored files, the round's status and the activity log's new lines
  are read from the database (`submission_files` with
  `submission_file_revisions`, `review_rounds.status`, `event_log`). On
  OPS the new galley (id 21) had two `submission_files` rows of the
  proof stage tied to it, `u36c-first.pdf` and `u36c-second.pdf`, and
  `publication_galleys.submission_file_id` named the second; with the
  fix, one, `u36c-second.pdf`.
- The walks ran in Chromium on PHP 8.3 and PostgreSQL (nothing here
  depends on the database). Datasets: pkp/datasets 3e8b70c4
  (2026-11-29). `main` and 3.5 gave the same result in every mode
  walked: "Submission Files", "Cancel" and the reviewer's attachment on
  OJS and OMP, the new galley on OPS. "Revisions Uploaded" and the
  revision's swap were walked on `main` only. The reviewer's steps 7 to
  9 were added after the first reviewer walk, and the reviewer case was
  walked again with them on `main` and 3.5. Step 7 read "Edit" alone on
  both. On 3.5 the "Read Review" window has no "Modify Review" and its
  "Reviewer Files" is a legacy grid whose rows hide their actions behind
  "Settings"; the walk did not open it. That this grid offers "Delete"
  is read in the code (`EditorReviewAttachmentsGridHandler` passes
  `FILE_GRID_DELETE`).
- Branch tips. `main`: OJS 25efce403b, OMP 2b48ef97b1, OPS 6358403396;
  pkp-lib fb33ebb1b7. 3.5: OJS 398e14dd45, OMP 43679571f7, OPS
  699a034124; pkp-lib aa38b5c7bc. 3.4: OJS 86536a32bc, OMP bb23aba92,
  OPS bfb1b1b5e1; pkp-lib 762235e120. 3.3: OJS b33c96cb9b, OMP
  4f6a0189e, OPS 70d4adb3c8; pkp-lib 486ca25dac.
- Code reads. `main` and 3.5: `handleRemovedFiles` posts `storedData`
  with only the CSRF token added, `wizardCancelRequested()` cancels
  `uploadedFile_` alone, and `PKPManageFileApiHandler::authorize()`
  casts `$args['submissionFileId']` unchecked (line 54 on `main`, 55 on
  3.5). 3.4 and 3.3 (`PKPManageFileApiHandler.inc.php` there): the same
  three, and `_getUploadedFileInfo()` answers `id`, `fileId`, `name`,
  `genreId` (plus `originalFile` for a revision), as on `main`. 3.4 and
  3.3 were not walked. On `main`, the editor's "Read Review" files are
  read-only until "Modify Review" (`useReviewDetailsForm.js`,
  `readOnly: inDisplayMode`), and then offer "Delete" to a manager,
  section editor or assistant in the stage (`useFileManagerConfig.js`,
  `REVIEWER_ATTACHMENT_FILES`).
- What changed in the code since 2026-10-02, none of it the delete at
  the swap or the policy's parameter. The `pkp/pkp-lib#13286` commits
  by Touhidur Rahman (authored 2026-09-08 and 2026-09-21, committed
  2026-09-27): 11c86d536f rewrote `cancelFileUpload()` and made
  `FileUploadWizardHandler::uploadFile()` keep a revised file's
  original state in the session; 960cbf5883 added
  `Repo::submissionFile()->deleteRevisionLogEntries()` and dropped the
  download link of a log entry whose file is no longer a revision
  (`EventLogGridRow`); 17a1f01fed made the wizard's confirm step keep
  that session entry, since the wizard can still be cancelled there. df42984b46 (2026-10-27, `pkp/pkp-lib#13637`) added
  `SubmissionFileRepresentationEditablePolicy` to the author's branch
  of `SubmissionFileAccessPolicy`, leaving the file id it is given
  as it was; the walks ran on code that includes it.
- Introduced: `git log -S` on the policy's `$args['submissionFileId']`
  and on the answer's `'id' => $uploadedFile->getId()` both lead to
  5f383f87c3 (and its follow-up 8d03181972); its diff replaces the
  answer's `fileId`/`revision` and the policy's `fileId`-`revision`
  lookup. The delete request itself dates from d2ac5eb089 (2016) and got
  its CSRF token in b80633eab4 (2017, `pkp/pkp-lib#2794`). That it
  worked between 2017 and 3.3 is read from the code and that issue, not
  walked on 3.2.
- Upstream searches (pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library; 2026-10-02 and again 2026-11-30): "Change File" with
  the upload wizard, the refusal's text, `handleRemovedFiles`,
  `FilesRemoved`, `deleteUrl`, `deleteFile` with `submissionFileId`,
  and the symptom's words. `pkp/pkp-lib#2922` (closed) is a corrupted
  galley file after "Change file" and a cancel on 3.0;
  `pkp/pkp-lib#13286` (open) is the cancel of a revision;
  `pkp/pkp-lib#13825` (open, PRs `#13826` to `#13829`) is a cancel of a
  new revision failing with a foreign key error, in
  `cancelFileUpload()`, not this delete.
- Not looked at: a press's publication format files; whether an editor
  can reach a galley's leftover through the REST API; who can delete an
  author's leftover on "Revisions Uploaded"; the editor's actual delete
  of a reviewer's leftover (the walk read the menus only); a decision
  email with the leftover attached, and an open review's author view
  (code only); the alternatives.
