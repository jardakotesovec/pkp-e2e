# Keywords: text erased before suggestions appear opens a list, and leaving the field adds a keyword nobody chose

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code; the list opens, nothing is added)
  - 3.3: OJS, OMP, OPS (code; the list opens, nothing is added)
- **Introduced** `pkp/ui-library#88` for `pkp/pkp-lib#5865` · [d0ffc05ab4](https://github.com/pkp/ui-library/commit/d0ffc05ab4ae7f06e8d2ab82f30ffb8a5ea9a7a3) · 2020-05-13 · Nate Wright (NateWr)
- **Upstream** none found (2026-12-02)
- **Tracked in** spec U40 [A23](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U40-publication-metadata.md#a23)
- **Checked** 2026-12-02, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An editor or author types into Keywords (or another term list) and
erases the text before its suggestions appear. A moment later a
suggestion list opens under the empty field anyway, its first entry
highlighted. Text erased within a quarter second brings every keyword
on the journal's, press's or server's published items; text erased
while its suggestions load brings the suggestions for the erased text.

Leaving the field then adds the highlighted keyword as a chip that
nobody chose: Tab, a click elsewhere on the page and Enter all do it.
Save stores it, on a published version too. The chip's × removes it
before Save.

It needs published items that carry keywords. Text erased after its
suggestions have shown closes the list, as it should. The fix is a few
lines in one shared ui-library component.

## Impact

- **Lost**: a correct keyword list. A keyword nobody chose is saved
  with the item, on a published article, book or preprint too, and
  nobody is told.
- **Who**: editors on Publication › Metadata and authors in the
  submission wizard's "Details" step, in journals, presses and preprint
  servers whose published items carry keywords. It takes text erased
  before its suggestions appear, such as a mistyped letter deleted at
  once. Where no published item has keywords, the list stays empty and
  nothing is added. On 3.4 and 3.3, read in the code and not run, the
  list opens the same way but nothing picks from it.
- **Way round**: removing the stray chip with its × before Save; an
  editor who does not notice it has none.

Medium: an ordinary Tab can put a wrong keyword on a published item's
record, but only after an erase timed before the suggestions appear,
and the chip is on screen before Save. A trigger that needs no timing
would make it high.

## Steps to reproduce

Preconditions: PKP's default test dataset for `main`. Keywords are on
in all three apps, and published items carry keywords: the journal's
"Professional Development" and "Social Transformation"; the press's
"Canadian Studies" and three more; 35 on the preprint server, starting
with "employees".

1. Sign in as `dbarnes`.
2. Open submission 4, "Computer Skill Requirements for New and Existing
   Teachers: Implications for Policy and Practice" (OMP: 3, "The
   Political Economy of Workplace Injury in Canada"; OPS: 1, "The
   influence of lactation on the quantity and quality of cashmere
   production"), at
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=4`
   (or with its "View" under "Active submissions": `dbarnes` lands on
   "Assigned to me", which does not list OMP 3 or OPS 1).
3. In the side menu, open "Publication" › "Metadata".

Erased at once:

4. Click into "Keywords", type `t` and press Backspace within a quarter
   second.
5. Wait a second without typing.
6. Press Tab. (Enter, or a click on the page's heading, does the same.)

Erased while the suggestions load:

7. Reload the page and open "Metadata" again (the chip from step 6 was
   not saved).
8. Open the browser's Network tab. Click into "Keywords" and type
   `social` (OMP: `canadian`). As soon as the request
   `vocabs?…&term=social` (OMP: `term=canadian`) appears, and before
   the list shows a suggestion, press Ctrl+A and Delete. (An erase
   before the request appears gives step 5's result instead.)
9. Wait a second.

On a published item:

10. Open submission 17, "Antimicrobial, heavy metal resistance and
    plasmid profile of coliforms isolated from nosocomial infections in
    a hospital in Isfahan, Iran" (OMP: 14, "From Bricks to Brains: The
    Embodied Cognitive Science of LEGO Robots"; OPS: 2, "The Facets Of
    Job Satisfaction: A Nine-Nation Comparative Study Of Construct
    Equivalence") › "Publication" › "Metadata". The page reads
    "Warning: This version has been published. Editing it may impact
    the published content."
11. Take steps 4 to 6, then click "Save".

**Expected**: after steps 5 and 9 the field is empty and no list shows
under it; steps 6 and 11 add no keyword, and the published version's
keywords stay as they were.

**Observed**: after step 5 a list is open under the empty field with
every keyword on a published item, the first highlighted: OJS
"Professional Development", "Social Transformation"; OMP "Canadian
Studies", "Communication & Cultural Studies", "Political &
International Studies", "Psychology"; OPS all 35, "employees" first.
The field sent one lookup, after the erase, with an empty term (OJS):

```
GET /index.php/publicknowledge/api/v1/vocabs?vocab=submissionKeyword&submissionId=4&term=&locale=en  200
[{"name":"Professional Development"},{"name":"Social Transformation"}]
```

Step 6 adds the highlighted keyword as a chip and closes the list:
"Remove Professional Development" (a second chip of a keyword
submission 4 already has), OMP "Remove Canadian Studies", OPS "Remove
employees". After step 9 the list under the empty field holds the
erased word's suggestion, highlighted: "Social Transformation" (OMP
"Canadian Studies"; OPS "Social Transformation").

At step 11 Save answers 200 and the published version keeps the chip:
OJS submission 17, which had no English keywords, now has
"Professional Development"; OMP book 14 has "Psychology" and "Canadian
Studies" instead of "Psychology" alone. On OPS the highlighted "employees"
was already on preprint 2, so the stored list is unchanged. No error on
screen, in the browser console or in the server's answers.

Control: `social` typed, left until "Social Transformation" shows under
it, then erased with Ctrl+A and Delete: the list closes and stays
closed.

## Cause

`FieldControlledVocab.vue` in lib/ui-library (the component behind every
term list) fills its list in two debounced steps of 250 ms. Each change
of the field's text runs `getSuggestions()` from `FieldBaseAutosuggest`'s
`inputValue` watcher. It schedules `loadSuggestions()`, which sends
`GET …/vocabs?vocab=…&term=<the field's text>`, and `setSuggestions()`,
which filters the answer by the field's text. The lookup's success
callback schedules `setSuggestions()` once more, to run 250 ms after the
answer. Both read `this.inputValue` when they run, not when they were
scheduled.

While a lookup is in flight (`suggestionsLoading`), `getSuggestions()`
returns before scheduling anything. Its empty-field branch comes first:

```js
getSuggestions() {
	if (!this.inputValue) {
		this.suggestions = [];
		return;
	}
	if (this.suggestionsLoading) {
		return;
	}
```

The branch empties the list but cancels neither pending call. A
`loadSuggestions()` due after the erase (step 4) asks with `term=`
empty, which the server answers with every keyword on a published item
of the context. A `setSuggestions()` due after the erase, whether a
keystroke before the erase scheduled it or the answer to a lookup sent
before the erase did (step 8), filters with the empty field. The
filter's first condition keeps every entry when the field is empty:

```js
this.suggestions = this.allSuggestions.filter(
	(suggestion) =>
		!this.inputValue ||
		(this.inputValue !== suggestion.value.name &&
			suggestion.value.name.match(regex)),
);
```

So the rule `getSuggestions()` applies, an empty field shows no list, is
undone a quarter second later. `Autosuggest.vue`'s headlessui combobox
(@headlessui/vue 1.7.23) stays open after the emptying keystroke,
highlights the first option, and picks the highlighted option on Enter,
on Tab and when the field loses focus to the rest of the page. With
text in the field its first option is that text; with the field empty
it is a suggestion, which is how a keyword nobody chose is added.

Reach:

- Subjects, Disciplines and Supporting Agencies, and the submission
  wizard's "Details" step, use the same component (code, not run).
- 3.4 and 3.3 (code): the same empty-field branch and filter. The
  vocabulary is fetched once, without a term, and vue-autosuggest shows
  the list whenever it has entries after a keystroke, so the list opens
  the same way. vue-autosuggest highlights nothing until an arrow key
  and ignores Tab and blur, so nothing is added there.
- `FieldBaseAutosuggest.getSuggestions()` (the user, submission and
  issue pickers: the dashboard's filters, OMP's catalog "Add Entry")
  reads the field when its debounce fires, so an erase before the lookup
  is safe; its answer is applied without reading the field again, so an
  answer arriving after the erase can still fill the list (code, not
  run).
- Not this fault: the list never leaves out keywords already on the
  field (`FieldSelectUsers.setSuggestions()` does leave out chosen
  users), so any pick of such a keyword, on purpose or as here, adds a
  second identical chip; Save stores the keyword once (OPS, step 11).

## Proposed fix

A proposal for the team to weigh: make both debounced calls read the
field when they run, in `FieldControlledVocab.vue`.
`setSuggestions()` empties the list and returns when the field is
empty, and its filter drops the `!this.inputValue ||` condition;
`loadSuggestions()` sends no lookup when the field is empty by the time
it fires.
[`fix.diff`](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/term-field-emptied-reopens-suggestions/fix.diff)
is written against the app root (`lib/ui-library/src/…`); in a
pkp/ui-library checkout apply it with `patch -p3`.

```diff
 		loadSuggestions: debounce(function (successCallback) {
+			// The field may have been emptied since this lookup was asked for
+			if (!this.inputValue) {
+				return;
+			}
 			this.suggestionsLoading = true;
@@
 		setSuggestions: debounce(function () {
+			// An emptied field shows no list, even when this runs after the
+			// field was emptied (a late lookup answer or an earlier keystroke)
+			if (!this.inputValue) {
+				this.suggestions = [];
+				return;
+			}
@@
-					!this.inputValue ||
-					(this.inputValue !== suggestion.value.name &&
-						suggestion.value.name.match(regex)),
+					this.inputValue !== suggestion.value.name &&
+					suggestion.value.name.match(regex),
```

The check sits in the one method that writes the list, so a
`setSuggestions()` scheduled by a keystroke before the erase and one
scheduled by an answer after it are both covered. It follows
`FieldBaseAutosuggest.getSuggestions()`, whose debounced body already
reads the field when it runs and empties the list when the field is
empty. With no option in the list, Tab, Enter and a click elsewhere have
nothing to pick.

Tried on OJS, OMP and OPS `main`. With the fix in, every step shows
Expected: no list after steps 5 and 9, no lookup after the quick erase,
nothing added by Tab, Enter or the click, and the published version's
keywords unchanged after step 11's Save. The field's nearby behaviour
was the same with the fix in and out: a word typed right after a quick
erase still gets its suggestions, Enter still adds the typed word, a
word erased after its list has shown still closes the list, and a word
shortened with Backspace still gets the shorter word's suggestions.

**Alternatives**:

- Debounced functions per field, created in `created()`
  (`this.loadSuggestions = debounce(…)`), so that `getSuggestions()`
  could cancel both pending calls with the `debounce` package's
  `clear()`. Today one debounced function serves every term field on the
  page (it is created once, in the component's options), so a keystroke
  in one field within 250 ms of another's drops the other's pending call
  (code, not run), and Vue's bound methods do not expose `clear()`. Per
  field functions would fix that too, and are worth doing. They do not
  replace the check: a lookup already sent when the field is emptied
  still answers and schedules `setSuggestions()` (step 8). They are also
  the larger change to carry to 3.5, 3.4 and 3.3, where the check is a
  few lines.
- Closing the combobox on an empty field in `Autosuggest.vue`: hides the
  list, but it would still hold every entry and open again at the next
  focus or keystroke.

**What goes with it**:

- 3.5: the `setSuggestions()` part alone. 3.5's `value` watcher calls
  `loadSuggestions()` on purpose with an empty field to rebuild the chips
  (`main` replaced that in
  [7611b0b8](https://github.com/pkp/ui-library/commit/7611b0b8b88a69dd58c855a8c453d87b301ada72),
  `pkp/ui-library#973`), so the `loadSuggestions()` check would break it
  there. 3.4 and 3.3 take the same check at the top of their
  `setSuggestions()`.
- `FieldBaseAutosuggest.getSuggestions()`'s success callback could drop
  an answer when the field is empty by then
  (`if (!self.inputValue) return;`); not part of the tried diff.
- The guard: ui-library has no component tests (no `@vue/test-utils`
  and no DOM environment in its vitest set-up), so the natural guard is
  an end-to-end test in the apps' suites that types a letter, erases it
  within 250 ms, presses Tab and expects no list and no new chip. A
  vitest unit test is possible without a DOM: call the component's
  `methods` on a plain object holding `inputValue`, `suggestions` and
  `allSuggestions`, with `$.ajax` mocked and fake timers.

Small: a few lines in one component, and one test.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/term-field-emptied-reopens-suggestions/walk.js)
  with its `lib.js`, run on an install freshly reset to the default
  dataset (pkp/datasets f1926a14, 2026-12-02, PostgreSQL):
  `[MODE=walk|leave|nb] node bin/probe.js all shared/playwright/checks/issues/term-field-emptied-reopens-suggestions/walk.js`.
  `walk` takes steps 1 to 9 with Enter at step 6, and the control;
  `leave` takes steps 1 to 6 with Tab, then with a click on the page's
  heading, then steps 10 and 11 with Tab, reading the stored keywords
  before and after; `nb` checks the field's nearby behaviour. The fix
  was tried with `walk`, `leave` and `nb` on the patched code and `nb`
  on the reverted code. The script opens the workflow by its address (step 2) and
  reloads it the same way (step 7); at step 8 it erases the moment the
  `term=` request goes out.
- Tips walked: `main` OJS 1ecda99591, OMP 66cea36c7, OPS aa1971d626,
  lib/pkp 371581be02, lib/ui-library b2cc4e3c; `stable-3_5_0` OJS
  39e61ecc49, OMP ba0940440, OPS 36393b60f6, lib/pkp c0a2734ef7,
  lib/ui-library 2174c7e2. 3.5 was walked with `walk` (steps 1 to 9,
  Enter at step 6) and showed the same on all three apps; its
  `FieldControlledVocab.vue` differs from `main` only in the `value`
  watcher, and it ships the same @headlessui/vue 1.7.23. Tab, the click
  and steps 10 and 11 were walked on `main` only.
- 3.4 and 3.3, read in the code: lib/ui-library `origin/stable-3_4_0`
  (ee684b34) and `origin/stable-3_3_0` (96959f9e), the ui-library
  commits that OJS, OMP and OPS pin on `stable-3_4_0` and
  `stable-3_3_0`: `FieldControlledVocab.vue` (the same empty-field
  branch and filter, one lookup without a term on the first keystroke),
  `FieldBaseAutosuggest.vue` and vue-autosuggest 2.2.0 (the list shows
  while it has entries after a keystroke; Enter picks only an option
  chosen with an arrow key; Tab and blur pick nothing). lib/pkp's
  metadata form uses the component on both branches.
- Introduced: `git blame` on `main` gives the empty-field branch and the
  filter to d0ffc05ab (`pkp/ui-library#88`, merged 2020-06-10, the 3.3
  backend UI refactor), which also made `setSuggestions()` debounced.
  8bb12380 (2020-11-27, `pkp/pkp-lib#6378`) rewrote the filter into its
  present form and kept what it lets through on an empty field. Later
  changes widened what the call after the erase shows: the Vue 3
  migration's headlessui combobox (7f13651e, `pkp/ui-library#286`,
  2023-10-02) highlights and picks the first option; the lookup by term
  (dd359831, `pkp/ui-library#493`, 2025-02-13) sends a lookup after the
  erase with an empty term. The pick on Tab and on leaving the field is
  @headlessui/vue's own (1.7.16 and 1.7.17).
- Upstream: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library,
  issues and PRs, searched 2026-12-02 by the symptom's words and by
  `FieldControlledVocab`, `getSuggestions` and `setSuggestions`. Read and
  not the same fault: `pkp/pkp-lib#9328` (the list stays open after
  Tab), `pkp/pkp-lib#10056` (a keyword of only a space),
  `pkp/ui-library#973` (the chips rebuilt from the value).
- A context whose published items carry no keywords was not walked; the
  vocabulary controller's `withContextIdAndPublishedPublications()`
  answers an empty list there (code). MySQL not checked (the fault is in
  the browser).
