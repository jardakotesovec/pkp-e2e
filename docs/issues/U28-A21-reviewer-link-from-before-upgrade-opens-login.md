# A reviewer's one-click link mailed before the upgrade from 3.4 opens the Login page, with no message

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP
  - 3.5: OJS, OMP
  - 3.4: none (code; the links are made there and work there)
  - 3.3: none (code; the links are made there and work there)
- **Introduced** `pkp/pkp-lib#10472` for `pkp/pkp-lib#10459` · [7e3a26ea83](https://github.com/pkp/pkp-lib/commit/7e3a26ea83db5428a8747b7dba574259e749cf98) · 2024-09-26 · Dimitris Efstathiou (defstat)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U28 [A21](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U28-reviewers-review.md#a21)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

With "One-click Reviewer Access" on (Settings › Workflow › Review, the
box "Include a secure link in the email invitation to reviewers."), a
reviewer opens the link in a review request or reminder that the journal
mailed while it still ran 3.4. After the journal's upgrade to 3.5 or
later the link lands on the journal's Login page, with no message about
the link. Signing in there as the reviewer opens their review of the
submission. Links mailed after the upgrade work.

Every such link still in a reviewer's inbox stops working on the day of
the upgrade, and nobody is told: the setting still reads on, the
reviewer's row still reads "Request Sent", and the upgrade reports
nothing. On a journal that has already upgraded the links cannot be
brought back; a fix spares only the journals that upgrade after it.

It needs One-click Reviewer Access on, which is off by default, and
reviews still open at the upgrade, including on installs upgraded
straight from 3.3.

## Impact

- **Lost**: the one-click links mailed before the upgrade. The upgrade
  deletes their keys, so they stay dead on that install even after a
  fix. The reviews and the reviewers' accounts are intact.
- **Who**: reviewers with a review open at the upgrade. It ends by
  itself: each link would have expired the review period plus four
  weeks after it was mailed (eight weeks with the dataset's four-week
  review period).
- **Way round**: the reviewer signs in on the Login page the link opens,
  or resets their password there through "Forgot your password?". On a
  journal already upgraded, the editor can send each such reviewer a
  reminder ("Send Reminder" on their row, offered once the response is
  overdue), whose new link works.

Medium: the review stays reachable from the page the link opens, but
nothing there says why the link failed, and a reviewer who has only ever
used the link must find the password reset alone. It would be high if
the link led nowhere the reviewer could go on from. Released 3.5
versions carry it; the fix rewrites one pkp-lib upgrade step to carry
the keys over, and helps the installs that upgrade after it.

## Steps to reproduce

Preconditions:

- An install of OJS 3.4 (`stable-3_4_0`) holding PKP's default test
  dataset for `stable-3_4_0`, and an OJS `main` tree to upgrade it with.
  On a press, OMP 3.4 and OMP `main` with the press's dataset.
- A mail catcher that shows what the install sends (the dataset's
  `config.inc.php` sends mail by SMTP to `localhost:1025`, where Mailpit
  and MailHog listen).

On the 3.4 install:

1. Sign in as `dbarnes`.
2. Open Settings > Workflow > Review > "Setup", tick "Include a secure
   link in the email invitation to reviewers." under "One-click Reviewer
   Access", and press "Save".
3. Open submission 12, "Sodium butyrate improves growth performance of
   weaned piglets during the first period after weaning", at its
   "Review" stage. On a press: submission 17, "Open Development:
   Networked Innovations in International Development", at "Internal
   Review".
4. Under "Reviewers" press "Add Reviewer", then "Select Reviewer" on
   "Aisla McCrae", then "Add Reviewer" with the message as it is. Her
   row reads "Request Sent".
5. In the mail catcher, open the email to `amccrae@mailinator.com`
   ("Invitation to review"; on a press "Manuscript Review Request") and
   copy its link,
   `/index.php/publicknowledge/reviewer/submission?submissionId=12&reviewId=…&key=…`
   (`submissionId=17` on a press). It points at the install's
   `base_url`; if the upgraded install is served on another host or
   port, change the host to that one.

The upgrade, and the link:

6. Upgrade the install to `main`: a `main` tree (with `composer install`
   run and its JavaScript built) given the 3.4 install's
   `config.inc.php`, database and files directory, then
   `php tools/upgrade.php upgrade`. This is how it was walked; switching
   the 3.4 tree to `main` in place was not walked.
7. In a browser that is not signed in, open the link from step 5.
8. On the page it opens, sign in as `amccrae`.

A quicker route to the same state: after step 2, skip steps 3–5 and
give an open review a key the way 3.4 stores one, a plain `md5()` of the
key, for example for Julie Janssen's open review of submission 12:
`INSERT INTO access_keys (context, key_hash, user_id, assoc_id, expiry_date) VALUES ('1', md5('u28key'), 7, 17, now() + interval '56 days');`
The link is then
`/index.php/publicknowledge/reviewer/submission?submissionId=12&reviewId=17&key=u28key`
and step 8 signs in as `jjanssen`. This route was not walked as SQL; a
key made with 3.4's own `AccessKeyManager::createKey()` writes the same
row and was walked.

**Expected** (step 7): the reviewer's review opens, signed in as Aisla
McCrae, on "1. Request" of "Review: Sodium butyrate improves growth
performance of weaned piglets during the first period after weaning"
(on a press, "Review: Open Development: Networked Innovations in
International Development"), as it would have before the upgrade.

**Observed**: step 6 ends with "Successfully upgraded to version
3.6.0.0" (3.5.0.6 on 3.5) and says nothing about the link. Step 7 lands
on `/index.php/publicknowledge/en/login?source=…`, the page "Login" with
the empty sign-in form and no message. Step 8 then opens the review on
"1. Request". The same on a press.

## Cause

`I9197_MigrateAccessKeys::up()` (pkp-lib
`classes/migration/upgrade/v3_5_0/I9197_MigrateAccessKeys.php`), the 3.5
upgrade step that turns the 3.4 `access_keys` rows into invitations,
writes the review assignment into a property the invitation no longer
has. For each reviewer key it does:

```php
$invitation = new ReviewerAccessInvite();
$invitation->initialize($accessKey->user_id, $accessKey->context, null, null);
$invitation->reviewAssignmentId = $accessKey->assoc_id;   // line 109
$invitation->updatePayload();
```

Since [7e3a26ea83](https://github.com/pkp/pkp-lib/commit/7e3a26ea83db5428a8747b7dba574259e749cf98)
the review assignment lives in the payload object,
`$invitation->getPayload()->reviewAssignmentId`, as
`OneClickReviewerAccess` and `EditorAction` set it. Line 109 creates a
dynamic property instead (`Invitation` has no `__set`), so
`updatePayload()` saves nothing new. `invite()` then validates the
payload against `ReviewerAccessInvite::getValidationRules()`, whose
`reviewAssignmentId` is `required`, and returns `false` before it saves
the key's hash and expiry. The return value is not checked: the step
deletes the `access_keys` row and at the end drops the table.

What is left is one invitation row per reviewer and journal: type
`reviewerAccess`, status `INITIALIZED`, `key_hash` NULL, payload
`{"reviewAssignmentId":null}`, no expiry. `initialize()` saved it before
`invite()` failed, and the next `initialize()` for the same reviewer
deletes the reviewer's earlier `INITIALIZED` rows, so a reviewer with
several keys keeps one such row.

The 3.4 link (`reviewer/submission?…&key=…`) reaches
`ReviewerHandler::authorize()`, in each app's own
`pages/reviewer/ReviewerHandler.php`. Its `key` branch passes the key to
`Repo::invitation()->getByKey()`, which hashes it with `md5()`, as 3.4
did, and looks for a `PENDING`, unexpired invitation with that
`key_hash`. There is none, so the request goes on to the page's ordinary
authorization, which sends a signed-out visitor to the Login page.

The upgrade's output shows no warning. On PHP 8.2 and later line 109
raises `E_DEPRECATED` ("Creation of dynamic property … is deprecated"),
but the walks ran the CLI with its default `error_reporting`, which
leaves deprecations out, so they did not show it; a server set to report
deprecations was not checked.

The change that broke the line, `pkp/pkp-lib#10472`, moved the
invitation's data into payload classes and added the validation to
`invite()`; it updated line 107 of the step but not line 109. Before it,
`ReviewerAccessInvite` declared `public ?int $reviewAssignmentId`, so the
line set a real property.

Reach:

- OJS and OMP run this pkp-lib step from their `upgrade.xml`, in the
  block for installs from 3.1.0.0 to 3.4.9.9, so an install upgraded
  from 3.3 straight to 3.5 or later loses its links too.
- Every reviewer key 3.4 and 3.3 made: the request email
  (`EditorAction::createMail()`; 3.3's `ReviewerForm`), the editor's
  reminder (`OneClickReviewerAccess`; 3.3's `ReviewReminderForm`) and the
  automatic reminders (`ReviewReminder`).
- The step's other branch, the registration keys (`RegisterContext`,
  `RegistrationAccessInvite`), has no validation rules and migrates its
  keys; it is not part of this fault.

## Proposed fix

Write each reviewer key straight into `invitations` as the pending
invitation it was in 3.4: its `md5()` hash, which `getByKey()` already
matches for these links, its own expiry, and status `PENDING`; skip the
keys of reviews that are over. The whole
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/reviewer-link-from-before-upgrade-opens-login/fix.diff):

```diff
--- a/lib/pkp/classes/migration/upgrade/v3_5_0/I9197_MigrateAccessKeys.php
+++ b/lib/pkp/classes/migration/upgrade/v3_5_0/I9197_MigrateAccessKeys.php
@@ -19,6 +19,7 @@
 use Illuminate\Support\Facades\DB;
 use Illuminate\Support\Facades\Schema;
 use PKP\install\DowngradeNotSupportedException;
+use PKP\invitation\core\enums\InvitationStatus;
 use PKP\invitation\invitations\registrationAccess\RegistrationAccessInvite;
 use PKP\invitation\invitations\reviewerAccess\ReviewerAccessInvite;
 use PKP\migration\Migration;
@@ -103,11 +104,34 @@
                     continue;
                 }
 
-                $invitation = new ReviewerAccessInvite();
-                $invitation->initialize($accessKey->user_id, $accessKey->context, null, null);
+                // Keep the key as 3.4 stored it: its MD5 hash, which Repo::invitation()->getByKey()
+                // matches for the links 3.4 mailed, its expiry, and every key of the reviewer (3.4 kept
+                // one per email). invite() would replace the expiry and delete the reviewer's other
+                // keys in the context, so the row is written as the invitation stores it once sent.
+                // A key of a review that is over is not carried over: its link would no longer open it.
+                $reviewAssignment = DB::table('review_assignments')
+                    ->where('review_id', (int) $accessKey->assoc_id)
+                    ->first();
+
+                if ($reviewAssignment && !$reviewAssignment->declined && !$reviewAssignment->cancelled && $reviewAssignment->date_completed === null) {
+                    DB::table('invitations')->insert([
+                        'key_hash' => $accessKey->key_hash,
+                        'type' => ReviewerAccessInvite::INVITATION_TYPE,
+                        'user_id' => $accessKey->user_id,
+                        'expiry_date' => $accessKey->expiry_date,
+                        'payload' => json_encode(['reviewAssignmentId' => (int) $accessKey->assoc_id]),
+                        'status' => InvitationStatus::PENDING->value,
+                        'context_id' => (int) $accessKey->context,
+                        'created_at' => Carbon::now(),
+                        'updated_at' => Carbon::now(),
+                    ]);
+                }
+
+                DB::table('access_keys')
+                    ->where('access_key_id', $accessKey->access_key_id)
+                    ->delete();
 
-                $invitation->reviewAssignmentId = $accessKey->assoc_id;
-                $invitation->updatePayload();
+                continue;
             } else {
                 $this->warnAndDelete(
                     $accessKey,
```

It goes through the query builder rather than the invitation classes,
as the 3.5 step `I12608_RestoreActiveReviewerInvitations` does for the
same table, and so does not depend on what those classes do at upgrade
time (`pkp/pkp-lib#10026`). It keeps what the links had in 3.4: 3.4's
`AccessKeyManager::createKey()` inserted one key per email and never
removed the reviewer's others, each valid to its own expiry, so a
reviewer with links on two reviews keeps both.

A key of a declined, cancelled or completed review is left out, because
3.5 closes such an invitation anyway: a decline marks it `DECLINED`
(`ReviewerAction`, around line 98), submitting the review calls
`finalize()`, which marks it `ACCEPTED` (`PKPReviewerReviewStep3Form`,
around line 272), removing the reviewer marks it `CANCELLED`
(`reviewAssignment\Repository`, around line 302), and
`ReviewAssignmentAccessPolicy` refuses a cancelled assignment.
`I12608` likewise leaves out completed reviews. Keys already expired
can be skipped too (one more condition on `expiry_date`); the tried diff
keeps them as `PENDING` rows that `getByKey()`'s `notExpired()` never
matches, which is harmless but dead data.

Tried on `main`, OJS and OMP: with the fix the upgrade leaves a
`PENDING` invitation with the key's own expiry, and the link from step 5
opens "1. Request" of the review signed out. A link whose key differs in
one character still lands on the Login page, with the fix and without
it.

**Alternatives**:

- Set the payload the way the app does
  (`$invitation->getPayload()->reviewAssignmentId = …`) and keep
  `invite()`. One line, and the links work; `invite()` sends no mail
  here, since `ReviewerAccessInvite` does not use `HasMailable`. But
  `invite()` gives each key a new expiry of the review period plus four
  weeks from the upgrade, which brings expired links back, and deletes
  the reviewer's other pending invitations in the journal, so only the
  last key of each reviewer survives. Its validation also calls
  `Repo::reviewAssignment()->get()` at upgrade time.
- Check the return value of `invite()` and log a warning. It names the
  loss but keeps it.

**What goes with it**:

- No repair for installs already upgraded: the keys were dropped with
  `access_keys`. Removing the `reviewerAccess` rows left `INITIALIZED`
  with a NULL `key_hash` is optional; nothing reads them.
- The same change on `stable-3_5_0`, where the file is identical, so
  installs still on 3.4 or 3.3 upgrade to a 3.5.0-x that keeps their
  links.
- The guard: move the reviewer branch into a method of the step that
  takes one `access_keys` row, and give it a PHPUnit test in pkp-lib
  that, against the test database, passes it a row for an open review
  assignment (`context` the journal id as a string, `key_hash` the
  `md5()` of a known key, an expiry in the future) and asserts that
  `Repo::invitation()->getByKey(<the key>)` returns a `PENDING`
  invitation whose payload holds that review id; plus one row for a
  completed review that yields nothing. Alternatively, the upgrade job
  of pkp's CI could load a 3.4 dataset whose data build turns One-click
  Reviewer Access on before it assigns a reviewer, and check the
  invitation after the upgrade.

Medium: one file in pkp-lib, but an upgrade step whose test needs a
database holding a 3.4 key.

## Evidence

- Kept script:
  [`shared/playwright/checks/issues/reviewer-link-from-before-upgrade-opens-login/walk.js`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/reviewer-link-from-before-upgrade-opens-login/walk.js)
  with its `lib.js`, run with
  `PROBE_FEATURE=issues-u28r9 PROBE_AGENT=u28r9 node bin/probe.js all <script>`
  on the dataset fleets its header prepares. It takes steps 1–5 on the
  3.4 code's screens, step 6 as written, and steps 7–8 on the upgraded
  install; `MODE=nb` opens the link with a changed key (the check of the
  fix's reach). It also reads, as evidence only, the `access_keys` row
  3.4 wrote (one, expiry 56 days ahead) and the `invitations` rows after
  the upgrade (the `INITIALIZED` row of Cause, both apps, both lines;
  with the fix, one `PENDING` row with the review id and the 3.4 expiry).
- Tips walked or read: `main` OJS 1ecda99591, OMP 66cea36c7, pkp-lib
  371581be02; `stable-3_5_0` OJS 39e61ecc49, OMP ba0940440, pkp-lib
  c0a2734ef7 (the step and `ReviewerAccessInvite` unchanged up to the
  branch's tip d83a74de22); the 3.4 installs ran OJS 4b437fd4c3, OMP
  bb23aba92, pkp-lib 1310f00fed (key code unchanged up to pkp's
  `stable-3_4_0` tips OJS 5562ca3959, OMP 1234b7fed, pkp-lib
  5b230850d8); 3.3 read at OJS 93dbc583ca, OMP b94ac30df, pkp-lib
  53192a9bd9. PKP datasets f1926a14. PHP 8.3, PostgreSQL; MySQL not
  checked (the step's queries are not database-specific).
- Code reads for 3.4 and 3.3: both make the keys
  (`AccessKeyManager::createKey()` in pkp-lib, the call sites under
  Cause) and honour them in each app's `ReviewerHandler` (3.4:
  `_validateAccessKey()`, calling `validateKey()`), with no
  `invitations` table.
- Introduced: `git blame` puts line 109 at 011ebb8c2e
  (`pkp/pkp-lib#10013`, 2024-06-04), when `ReviewerAccessInvite` still
  declared the property and `invite()` did not validate (read at the
  parent of 7e3a26ea83, not run); 7e3a26ea83 moved the property into
  `ReviewerAccessInvitePayload` and added the validation. That the step
  worked before 7e3a26ea83 is unverified.
- Upstream search (2026-12-02, pkp/pkp-lib, pkp/ojs, pkp/omp,
  pkp/ui-library; the symptom's words, then `I9197_MigrateAccessKeys`,
  `access_keys`, `reviewAssignmentId`): `pkp/pkp-lib#11194` and
  `pkp/pkp-lib#11645` are other faults of the same step (a string
  context id, foreign keys), both fixed; `pkp/pkp-lib#12608` is about 3.5
  links closing after the first click; `pkp/pkp-lib#10026` asks
  migrations not to use the live classes.
- Links mailed after the upgrade, and the reminder of Impact's way
  round, were walked on OJS 3.5 upgraded from the 3.4 dataset the same
  day (a request and a "Send Reminder" made after the upgrade, each link
  opened signed out onto the review), not by this script and not on
  `main`.
- Not driven: installs upgraded from 3.3; a reminder's link mailed by
  3.4 (the same key, read in the code); the quicker SQL route; MySQL and
  MariaDB; PHP 8.2 with deprecations reported.
