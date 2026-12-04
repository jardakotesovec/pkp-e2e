# On a press or a preprint server, saving a discussion or a reply shows an error and nobody is notified

- **Severity** critical
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OMP, OPS
  - 3.5: none (code; no tasks and discussions API there)
  - 3.4: none (code; OMP and OPS ship the class)
  - 3.3: none (code; OMP and OPS ship the class)
- **Introduced** `pkp/pkp-lib#12323` for `pkp/pkp-lib#12322` · [139bde1e65](https://github.com/pkp/pkp-lib/commit/139bde1e6574f8a55e8c27c4e250d41e7b6bfa1f) · 2026-02-11 · Vitaliy (Vitaliy-1)
- **Upstream** none found (2026-12-04)
- **Tracked in** spec U37 [A1](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U37-tasks-and-discussions.md#a1) · app-changes row 12
- **Checked** 2026-09-04 (walked on `main`), 2026-09-10 (code); the Cause's code re-read at `main` on 2026-12-04 (the commits in Evidence)
- **Model** claude-fable-5-1, parts on claude-opus-5-5

## Summary

On a press or a preprint server, "Save" on a new discussion or task, or
on a reply, on a submission's workflow page shows an error dialog
reading `Class "APP\notification\Notification" not found`. The
discussion or reply is stored and appears once the panel reloads, but
no participant gets a task or an email.

A discussion opened this way goes unread until someone happens to look.
There is no way round short of telling the participants by other means.
A journal is not affected.

## Impact

- **Lost**: the task and the email every participant should get. The
  writer sees an error but the message is stored, so they cannot tell
  whether anyone was told.
- **Who**: every editor, author or reviewer who adds or answers a
  discussion on a press or a preprint server, on every save. An edit on
  Copyediting or Production fails the same way.
- **Way round**: none on screen; the writer has to tell the
  participants outside the app.

Critical: the main way people talk to each other inside a submission
fails on every press and preprint server, and its recipients are never
told.

## Steps to reproduce

Preconditions: the default dataset, OMP or OPS `main`.

1. Sign in as `dbarnes` and open a submission's workflow page: on OMP
   submission 7, "Accessible Elements: Teaching Science Online and at a
   Distance"; on OPS submission 1, "The influence of lactation on the
   quantity and quality of cashmere production".
2. Press "Add discussion".
3. Fill in the subject and the message, choose a participant, and press
   "Save".

**Expected**: the window closes, the discussion appears in the list,
and the participant gets the task and its email.

**Observed**: a dialog reads:

```
Class "APP\notification\Notification" not found
```

The discussion is stored; no task and no email follow. Replying to an
existing discussion fails the same way. The request is
`POST /api/v1/submissions/{id}/tasks`.

## Cause

`lib/pkp/api/v1/submissions/tasks/EditorialTaskController.php` imports
`APP\notification\Notification` (line 21) and uses it in
`notifyParticipants()` (lines 1048–1086) to raise the task
notification and decide on the email. The import came with
[139bde1e65](https://github.com/pkp/pkp-lib/commit/139bde1e6574f8a55e8c27c4e250d41e7b6bfa1f),
"Re-add task related notifications".

Only OJS ships `classes/notification/Notification.php`. OMP and OPS
removed theirs in 2024, when notifications moved to an Eloquent model,
so PHP fails on the first constant the controller reads. Every constant
it reads there (`NOTIFICATION_TYPE_ASSIGN_COPYEDITOR`,
`…_AWAITING_COPYEDITS`, `…_ASSIGN_PRODUCTIONUSER`,
`…_AWAITING_REPRESENTATIONS`, `…_NEW_QUERY`, `NOTIFICATION_LEVEL_TASK`)
is defined on `PKP\notification\Notification`, so the app-level class
adds nothing the controller needs.

Reach:

- every add and reply, and an edit on Copyediting or Production (the
  notice update), since those are the paths that reach
  `notifyParticipants()` (walked on add and reply);
- no other file in lib/pkp imports `APP\notification\Notification` on
  `main` (checked in the code).

## Proposed fix

A proposal; the team decides.

Import the shared class in `EditorialTaskController.php`:

```diff
-use APP\notification\Notification;
+use PKP\notification\Notification;
```

One line in pkp-lib. OJS keeps working, because its subclass only adds
OJS-specific constants the controller does not read.

- **Alternatives**: add an empty
  `APP\notification\Notification extends PKP\notification\Notification` to OMP and OPS, as OJS has. It works
  (the test installs carry it), but it brings back a class both apps
  removed on purpose, in two repos instead of one.
- **What goes with it**: a test that saves a discussion on OMP and OPS
  and checks the participant's task.

Small: one line in pkp-lib, and a test.

## Evidence

- Walked 2026-09-04 on OMP and OPS at the 2026-09-02 pkp tips: "Add" ›
  "Save" and a reply each showed the dialog; the discussion was stored,
  with no Tasks row and no email.
- Re-checked in the code 2026-09-10: omp `14be789b5` and ops
  `9db7bd3d7e` still ship no `classes/notification/Notification.php`.
- Re-read 2026-12-04 at `main`: pkp-lib
  [1b8e2a4794](https://github.com/pkp/pkp-lib/commit/1b8e2a47946e100ce9afc6c84e394722f361f07b)
  still imports `APP\notification\Notification` in
  `EditorialTaskController.php` (line 21; `git blame` gives it to
  `139bde1e65`); omp
  [6175a0c008](https://github.com/pkp/omp/commit/6175a0c008f0682bfe07bd2a2f51f0bcdab6bec5)
  and ops
  [9c18fe98d8](https://github.com/pkp/ops/commit/9c18fe98d85dc544f949c22d59619cb3b9a390af)
  track only `NotificationManager.php` in `classes/notification/`. OMP
  removed its class in `ab69a6907` and OPS in `09c29ef431` (both
  2024-07-29, "Adapt notifications to Eloquent model").
- The introducing change: `139bde1e65` (Vitaliy-1, 2026-02-10), merged
  by `pkp/pkp-lib#12323` on 2026-02-11 (merged by Vitaliy-1).
- The campaign's test installs mount option 2 as an overlay
  ([apps/omp/php/classes/notification/Notification.php](https://github.com/jardakotesovec/pkp-e2e/blob/main/apps/omp/php/classes/notification/Notification.php),
  [apps/ops/php/classes/notification/Notification.php](https://github.com/jardakotesovec/pkp-e2e/blob/main/apps/ops/php/classes/notification/Notification.php)),
  so a walk on them does not show the error; the overlay is removed
  when upstream picks a fix.
- The Steps name dataset submissions at this conversion (2026-12-04);
  the 2026-09-04 walk used "a fresh install with any submission" and a
  Manager account. No kept script.
- 3.5, code only: `stable-3_5_0` has no tasks and discussions API, and
  no lib/pkp file there imports `APP\notification\Notification`. 3.4
  and 3.3: OMP and OPS ship `classes/notification/Notification.php`
  (`.inc.php` on 3.3). Not driven.
