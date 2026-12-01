# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|

| U49 Publish, schedule & versions | The reader page of a published item while its new version is an unpublished draft (U49 Rule 11 and register A6) | The spec contradicts itself: Rule 11 says the page's "Published" date becomes the unpublished draft's creation day, while A6 (Basis: probe, 2026-10-02) says it is the day the page is read; scenario 4's "{today}" holds under either. Settle which one the screen shows (a draft made on one day, the page read on a later day) and fold the other | 2026-12-01 | the readability rewrite of the U49 revision 2026-12-01 (`.reports/U49/persona-rev1201.md`); the sweep's walk read "2026-12-01 — Updated on 2024-12-31" on a draft made and read the same day (`.reports/U49/ccsw1201/`) |
| U28 Reviewers: review (one-click access) | The 3.4 → 3.5 upgrade of a journal or press whose reviewers hold one-click access keys (`access_keys` rows whose `context` is the journal's or press's numeric id, the reviewer branch of `I9197_MigrateAccessKeys`) | Read in the code only, not walked (regression reader rr1201-13259, PR review of pkp-lib#13259): `I9197_MigrateAccessKeys::up()` sets `$invitation->reviewAssignmentId = $accessKey->assoc_id` on the invitation object (a dynamic property; `Invitation` has no `__set`) instead of `getPayload()->reviewAssignmentId`, so the payload lacks it, `invite()` returns false at the `required` validation before the save, and the key row is deleted anyway: every 3.4 one-click reviewer link would stop working at the upgrade, silently. The same line on `main` and 3.5. Walk it with the 3.4 dataset upgraded to 3.5 (`PKP_E2E_DATASET_BRANCH`) after inserting a reviewer access key | 2026-12-01 | `lib/pkp` `classes/migration/upgrade/v3_5_0/I9197_MigrateAccessKeys.php:109` (3.5 `c0a2734ef7`, `main` `3e56836292`) |
