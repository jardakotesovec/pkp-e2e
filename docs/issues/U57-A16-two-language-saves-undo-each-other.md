# Two saves at once on a journal's "Languages" tab: one change is silently undone

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code; a "Forms" tick against a "Submissions" or "Metadata" tick)
  - 3.3: OJS, OMP, OPS (code; the same)
- **Introduced** `pkp/pkp-lib#3931` for `pkp/pkp-lib#3594` · [5f3be929e6](https://github.com/pkp/pkp-lib/commit/5f3be929e69f428774dfd0237f666c356859e2b3) · 2019-01-09 · Nate Wright (NateWr)
- **Upstream** `pkp/pkp-lib#13756` (closed 2026-11-23 with a change to PKP's test setup only; pkp-lib's code is unchanged), the same race met by PKP's own Cypress data build
- **Tracked in** spec U57 [A16](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U57-languages-and-locales.md#a16)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A manager ticks "Forms" for a language on Settings › Website › "Setup"
› "Languages". While that save is still running, someone else (or the
same manager in a second tab) adds a submission language in the
"Add/Remove Languages" window and presses "Save". One of the two
changes is lost: whichever save ends last puts back the other's list as
it was before, so either the added language or the "Forms" tick is
gone after a reload.

Both saves show their notice ("Locale settings saved." for the tick,
"Submission locales updated." for the added language), and nothing
says a change was lost. Making the change again restores it, once
someone notices.

Any two saves of one journal's settings that overlap can undo each
other; the "Forms" tick, which lasts about half a second, is the one a
person can overlap by hand.

## Impact

- **Lost**: one language change: a submission language added, or a
  language made a form language. Nobody is told; the journal goes on
  without it until someone looks at the list again.
- **Who**: journal, press and preprint server managers changing a
  journal's languages, when two changes overlap: two managers at once,
  or one manager working in two tabs. Rare in ordinary use.
- **Way round**: reload the tab after a change and check it held. A
  missing submission language shows when an author cannot choose it; a
  missing form language when the settings forms lack that language's
  boxes.

Medium: a saved change is undone with no notice, and one manager with
two tabs can cause it as well as two managers; it needs two saves within
half a second of each other, which keeps it rare.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS), journal
  (press, server) `publicknowledge`, which has English and French under
  "UI", under "Forms" and on "Submission Languages".
- A web server that runs two PHP requests at once, as Apache or nginx
  with PHP-FPM does.
- Two browsers (or a normal and a private window), called browser A and
  browser B below. Two tabs of one sign-in do the same: sign in once as
  `rvaca` and use the second tab as browser B.

Steps:

1. Browser A: sign in as `rvaca` and open Settings › Website › "Setup" ›
   "Languages".
2. Browser A: under "Website Languages", untick "Forms" on the French
   row. "Locale settings saved." shows. (This only makes the next step's
   tick possible: ticking a language on is the long save.)
3. Browser B: sign in as `admin` and open the same tab.
4. Browser B: under "Submission Languages" press "Add/Remove Languages",
   and in the Add/Remove Languages window tick "[ es ] Spanish" (English
   and French stay ticked). Do not press "Save" yet.
5. Browser A: tick "Forms" on the French row, and at once press "Save"
   in browser B's Add/Remove Languages window.
6. Reload both pages and open "Setup" › "Languages" again.

The two saves must overlap: a round where the "Save" comes after the
tick's notice loses nothing, so repeat steps 2 and 4 to 6 until one
does. On a development install, a `sleep(2);` before the last `edit()`
call in `LanguageGridHandler::saveLanguageSetting()` makes every round
overlap (not walked).

**Expected**: both changes are kept: French ticked under "Forms", and a
"Spanish" row on "Submission Languages".

**Observed** (OJS, OMP and OPS alike): browser A shows "Locale settings
saved." with French ticked under "Forms"; browser B shows "Submission
locales updated." and the window closes. Both saves answered 200. After
the reload neither page has a "Spanish" row, and the journal stores:

```
supportedFormLocales             ["en","fr_CA"]
supportedAddedSubmissionLocales  ["en","fr_CA"]   (Spanish gone)
```

Here the "Add/Remove Languages" save started while the "Forms" save
was running and ended first. When it ends last, the "Forms" tick is
lost instead: on the 3.5 walk of OPS, browser A showed "Locale settings
saved." over an unticked French "Forms" box, and Spanish stayed.

## Cause

`PKPContextService::edit()` (`lib/pkp/classes/services/PKPContextService.php`)
builds the context it writes from the copy its caller passes in, and
hands the whole object to `SchemaDAO::updateObject()`:

```php
$newContext = $contextDao->newDataObject();
$newContext->_data = array_merge($context->_data, $params);
...
$contextDao->updateObject($newContext);
```

`updateObject()` writes every property of the object, not only
`$params`: an `UPDATE` of the primary-table columns, one
`updateOrInsert` per setting row (about 90 rows for the dataset's
journal), then one `DELETE … IN (…)` for every property the object
lacks. It never deletes the missing locales of a multilingual property.
Every caller passes a copy read when its request began (the handlers'
`$request->getContext()`, the API's `$contextService->get($contextId)`),
so a save writes back, besides its own change, the old value of every
other setting. A save whose write ends after another's undoes the
other's change. The rule it breaks: a save changes the settings it was
given and nothing else.

The "Forms" tick makes the window wide.
`LanguageGridHandler::saveLanguageSetting()` first runs
`restoreLocaleDefaults()`, which installs the language's email texts
through `Locale::installLocale()` and then writes the default texts
through `edit()`, a whole-object write from the same old copy. Then
`Repo::reviewerRecommendation()->setLocalizedDataOnNewLocaleAdd()`
runs, and only then the final `edit()` writes `supportedFormLocales`,
again from the copy read at the start: two stale whole-object writes
per tick. Any language change saved in that half second, here
`AddLanguageForm::execute()` writing `supportedAddedSubmissionLocales`,
`supportedSubmissionLocales` and `supportedSubmissionMetadataLocales`,
is written back as it was; when that save's write ends last instead, it
is the "Forms" list that goes back.

The stale final write is also what keeps a text a manager typed:
`restoreLocaleDefaults()` puts the default over the language's
"Privacy Statement" and the other default texts, and the final `edit()`
writes the typed texts back from its old copy (the missing locales are
left alone, so the defaults of empty languages stay). A fix that stops
the stale write must therefore make the tick fill only the empty texts.

Before `pkp/pkp-lib#3594` (3.2.0) each list was saved on its own with
`Context::updateSetting()`, one setting per call, so two overlapping
saves of different lists both held; that change moved every context
save to the schema's whole-object write, which is why this is a
regression.

Reach:

- Every pair of context saves whose requests overlap, on any screen
  (code). Only the "Languages" tab has a save long enough to overlap
  by hand: the "Forms" tick, and the "Submissions" tick when it also
  adds the language to "Metadata" (both run `restoreLocaleDefaults()`),
  against any other save of the journal's settings: "Add/Remove
  Languages", a "Submissions", "Metadata" or "UI" tick, the primary
  language, "Reload defaults", a Settings form. Only "Forms" against
  "Add/Remove Languages" was walked. On 3.4 and 3.3, which have no
  "Add/Remove Languages", the same happens to a "Forms" tick and a
  "Submissions" or "Metadata" tick saved at once.
- One sign-in in two tabs overlaps like two people: the session store
  (Laravel's database driver on `main` and 3.5, `SessionManager`'s own
  database handler on 3.4 and 3.3) takes no lock, so PHP runs both
  requests at once (walked on OJS `main`).
- Two saves of the same list (two "Forms" ticks for two languages)
  would still lose one with the recommended fix, since each handler
  builds the new list from its own copy (code; not walked).
- Other objects saved from a caller's copy (`Repo::publication()->edit()`,
  `Repo::submission()->edit()`, users) are outside this report (code).

## Proposed fix

A proposal; the team decides. Make `edit()` write only what the save
changes, and make the "Forms" and "Submissions" ticks fill only the
empty default texts:
[fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/two-language-saves-undo-each-other/fix.diff).

- `SchemaDAO::updateObject($object, ?array $propNames = null)`: with
  `$propNames`, write (or delete) only those properties' rows and
  primary columns; without it, as today.
- `PKPContextService::edit()`: pass the names of `$params` plus every
  property the `Context::edit` hook changed or removed:

  ```php
  $changed = array_keys($params);
  foreach ($newContext->_data as $name => $value) {
      if (!array_key_exists($name, $context->_data) || $context->_data[$name] !== $value) {
          $changed[] = $name;
      }
  }
  $changed = array_merge($changed, array_keys(array_diff_key($context->_data, $newContext->_data)));
  $contextDao->updateObject($newContext, array_values(array_unique($changed)));
  ```

- `PKPContextService::restoreLocaleDefaults(…, bool $overwrite = true)`:
  read the context afresh after `Locale::installLocale()`, and with
  `$overwrite = false` skip a property that already has a value in that
  language. `LanguageGridHandler::saveLanguageSetting()` passes `false`
  on the "Forms" and the "Submissions" tick; "Reload defaults" keeps
  `true` and still replaces a typed text, as its question says.

This keeps what `pkp/pkp-lib#3594` was for: one schema-driven write,
the `Context::edit` hook still getting the full new context and the
caller's copy. Two saves of different settings that both go through
`edit()` no longer touch each other's rows. One thing a tick leaves
behind changes: today, when the old copy has no value in any language
for a default-text property, the final write deletes the property,
default included; with the fix the default stays.

Known gap: these context saves call `updateObject()` on a whole object
themselves, outside `edit()`, so the diff leaves them able to undo an
overlapping change (each can pass the names it changes, as `edit()`
does):

- `LanguageGridHandler::setContextPrimaryLocale()` (the primary
  language, on the same tab): `edit()` for the two lists, then
  `setPrimaryLocale()` and a whole write of that object.
- `ContextGridHandler::setDataElementSequence()` (Administration,
  journals reordered): the sequence, from the object the grid loaded.
- OJS `Issue\Repository::updateCurrent()` (every issue publication):
  `currentIssueId`, from a fresh read.
- OJS `SubscriptionPolicyForm` and `PaymentTypesForm`: their settings,
  on the request's journal.
- The Crossref (OJS, OPS) and DataCite (OJS) plugins' `setEnabled()`:
  the registration agency, from a fresh read.

Tried on `main` on OJS, OMP and OPS: with the fix in, the Steps keep
both changes. The neighbour check, a French "Privacy Statement" typed
and saved, then French unticked and ticked again under "Forms", then
"Reload defaults" on French, read the same with the fix in and out: the
typed text survived the re-tick, and "Reload defaults" put the French
default back.

**Alternatives**:

- Read the context afresh in `edit()` and merge onto it: tried, and the
  Steps still lost a change on all three apps, since the row-by-row
  write of the whole object is itself long enough for another save to
  interleave.
- Wrap the read and the write in a transaction with a row lock on the
  context: closes the window, also for two saves of one list, at the
  price of a lock every settings save takes.
- Wait for the "Forms" save in the browser before allowing another
  change: covers one tab, not two.
- Leave it to the test suite (what `pkp/pkp-lib#13756` did): managers
  still meet it.

**What goes with it**:

- No data repair: nothing wrong is stored beyond the lost change.
- A caller that changes its copy in memory and calls `edit()` without
  that property in `$params` would no longer save it; none does in
  pkp-lib or the three apps (searched). Both new arguments are optional,
  and `updateObject()` without one writes as today for every other
  schema DAO.
- The same-list race (two "Forms" ticks at once) stays; closing it
  means building the new list from a fresh read in each handler, or the
  lock above.
- Backport: on `stable-3_5_0` the diff applies except one
  `LanguageGridHandler` hunk, whose context line (the reviewer
  recommendation call) 3.5 lacks; the change itself is the same. 3.4
  and 3.3 have the same `edit()`, `updateObject()` and
  `restoreLocaleDefaults()` calls, so it carries over by hand.
- The guard: a unit test of `PKPContextService::edit()` that saves two
  copies of one context with different settings and reads both back,
  and one that a "Forms" tick keeps a typed text and fills an empty
  one; on the e2e side, a Planned scenario under U57 Rule 7a.

Medium: the effort rests on changing the write every context save
shares (about thirty lines in three pkp-lib files, a behaviour callers
and plugins see, two unit tests), plus the direct writes of the known
gap, a line or two each across pkp-lib, OJS (DataCite included) and
the two Crossref plugins' own repositories.

## Evidence

- The kept script walks the Steps; after its path, `tabs` walks them
  with browser B a second tab of browser A's sign-in, and `nb` walks the
  neighbour alone:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/two-language-saves-undo-each-other/walk.js),
  helpers in
  [lib.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/two-language-saves-undo-each-other/lib.js).
  On an install freshly loaded from the default dataset, from a pkp-e2e
  checkout:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/two-language-saves-undo-each-other/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. Browser B presses
  "Save" 150 ms after browser A's "Forms" request is sent (`DELAY_MS`).
  The test installs' server is PHP's built-in one, which with a single
  process queues the two saves and loses nothing, so it was started
  with two workers:
  `npm run probe-servers -- --stop --dataset <n>`, then
  `PHP_CLI_SERVER_WORKERS=2 npm run probe-servers -- --start --dataset <n>`.
- The fix:
  `node bin/try-fix.js apply shared/playwright/checks/issues/two-language-saves-undo-each-other/fix.diff ojs omp ops`,
  then the Steps, and `nb` with the fix in and out. With the fix in,
  both saves are shorter (the "Forms" save 0.14 to 0.35 s against 0.47
  to 0.69 s before, "Add/Remove Languages" 0.07 s against 0.16 to
  0.21 s), so on OPS the 150 ms delay no longer overlapped them; OPS
  was walked again with `DELAY_MS=0` (overlap 41 ms, both kept). OJS
  overlapped 55 ms, OMP 5 ms. The fresh-read alternative was tried the
  same way: Spanish lost on OJS and OMP, the "Forms" tick on OPS.
- The walks ran in Chromium on PostgreSQL, each on a freshly loaded
  dataset (pkp/datasets f1926a14, 2026-12-02), one round per app and
  version. 3.5: Spanish lost on OJS and OMP, the "Forms" tick on OPS.
  The `tabs` walk (OJS `main`, one sign-in as `rvaca`): the two saves
  overlapped 312 ms and Spanish was lost.
- Branch tips. `main`: OJS 1ecda99591, OMP 66cea36c7, OPS aa1971d626,
  pkp-lib 371581be02. 3.5: OJS 39e61ecc49, OMP ba0940440, OPS
  36393b60f6, pkp-lib c0a2734ef7. 3.4: pkp-lib 5b230850d8. 3.3: pkp-lib
  53192a9bd9.
- Code reads. `main`: `PKPContextService::edit()` and
  `restoreLocaleDefaults()`, `SchemaDAO::updateObject()` and
  `_getPrimaryDbProps()`, `LanguageGridHandler::saveLanguageSetting()`
  and `setContextPrimaryLocale()`,
  `ManageLanguageGridHandler::reloadLocale()`, `LanguageGridRow`
  ("Reload defaults" for the Site Administrator),
  `AddLanguageForm::execute()`, `PKPContainer` (the session store),
  every `edit()` and `restoreLocaleDefaults()` caller in pkp-lib and
  the three apps (`PKPContextController`,
  `PKPBackendPaymentsSettingsController`, `AdminLanguageGridHandler`,
  `PKPContextService::add()`), none of which changes its copy in memory
  before `edit()`, and every direct `updateObject()` of a context in
  pkp-lib, the three apps and their bundled plugins (the known gap).
  3.5: the same files; `edit()` identical, `saveLanguageSetting()` and
  `AddLanguageForm` the same, `SchemaDAO::updateObject()` the same
  row-by-row write (only its `encrypt` argument differs), the same
  database session store. 3.4 and 3.3 (`origin/stable-3_4_0`,
  `origin/stable-3_3_0` of pkp-lib, shared by the three apps): the same
  `array_merge($context->_data, $params)` in `edit()`, the same
  `restoreLocaleDefaults()` before the final `edit()` in
  `saveLanguageSetting()`, no `AddLanguageForm`, `SessionManager`
  registering its own database handler with `session_set_save_handler()`.
- Introduced: `git blame` on the merge line gives e3f570bc37 (the PSR-12
  reformat, pkp-lib#5678); blame at its parent gives 5f3be929e6,
  "pkp/pkp-lib#3594 Add entity schema and Vue.js forms for context and
  site", merged in PR pkp-lib#3931 (first in 3.2.0-0).
- Upstream search 2026-12-02: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library, by symptom words and by `saveLanguageSetting`,
  `AddLanguageForm`, `restoreLocaleDefaults` and `PKPContextService`
  edit. `pkp/pkp-lib#13756` is the only match: the same cause found
  through PKP's Cypress data setup (its reporter proposed writing only
  `$params`, or reloading the context in a transaction), closed by
  pkp/ojs#6104, pkp/omp#2590 and pkp/ops#1522, which wait for the save
  in the test, the maintainer writing "I'm not 100% convinced about
  making an infrastructural change when the cause is a test race
  condition".
- Unverified: the same-list race, the Settings forms' race and the
  known-gap saves were not walked; MySQL not checked (the fault does
  not depend on the database).
