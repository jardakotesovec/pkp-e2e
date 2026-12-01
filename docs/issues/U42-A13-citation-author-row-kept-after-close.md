# "Edit citation" keeps an author row added or deleted before "Close", and the next "Save" stores it

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none (code; references are one free-text box, no data citations, no Funding page)
  - 3.4: none (code; the same free-text box)
  - 3.3: none (code; the same free-text box)
- **Introduced** PR `pkp/ui-library#629`, with the companion PR `pkp/pkp-lib#11427` (no issue linked) · [01208ab2](https://github.com/pkp/ui-library/commit/01208ab2d902a5275913f4f527e33017a174e661) · 2025-06-25 · GaziYucel (GaziYucel); the grant rows from `pkp/ui-library#813` for `pkp/pkp-lib#12392` · [32636ed8c](https://github.com/pkp/ui-library/commit/32636ed8c21c4a8e066579e9dda6185b3ff960bc) · 2026-05-09 · Antti-Jussi Nygård (ajnyga)
- **Upstream** none found (2026-12-01)
- **Tracked in** spec U42 [A13](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U42-citations-and-references.md#a13) · spec U43 [A15](https://github.com/jardakotesovec/pkp-e2e/blob/main/docs/specs/U43-funding.md#a15)
- **Checked** 2026-12-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

Update 2026-12-01: the submission wizard's Funding section, read in
the code before, was walked (steps 18 to 25) and keeps an abandoned
grant row the same way. Two readings are corrected: the JATS output,
which since 2026-10-20 leaves a nameless author out (Impact, Cause);
and the fix, which on a press or a preprint server has to land with the
wizard refresh fix of
[pkp-e2e#873](https://github.com/jardakotesovec/pkp-e2e/issues/873),
or a grant deleted and saved in the wizard comes back on the next save
(Proposed fix).

## Summary

In "Edit citation" (the References page with metadata lookup on), an
editor presses "Add" under "Author Information", types a name, and
leaves with "Close", expecting nothing kept, as happens to every other
box of the panel. On the next "Edit" the panel shows an author row with
empty boxes, and "Save" for any other change stores an author with no
name. A reference with an identifier and a title then counts as already
looked up: its row shows the title in place of its text, and its menu
no longer offers "Reprocess".

Deleting a row and leaving with "Close" works the same way: the row is
missing from the next "Edit", and the next "Save" deletes it for good.
The same happens to a data citation's "Creators" in "Edit Data
Citation" and to a funder's grants in "Edit Funder", on the Funding
page and in the submission wizard's Funding section.

It happens only when the same item is opened and saved again before
the page loads its list afresh; a reload, and on most pages any other
save, throws the abandoned change away. The reference case needs
metadata lookup on and the creators case data citations on, both off in
a new install; the grants case needs no setting changed, since a new
install shows the Funding page and asks for funders in the wizard.

## Impact

- **Lost**: the abandoned change is saved with no message. A deleted
  author, creator or grant is gone; a deleted grant also drops from the
  article's page and from the funding data of its JATS XML and DOI
  deposits. A blank author makes the JATS XML give the reference as its
  separate fields (here a DOI, a title and a volume) instead of its
  text, so the authors the text named are missing.
- **Who**: editors, and authors allowed to edit the publication, on
  Publication › "References", "Data" and "Funding"; submitting authors
  in the wizard's Funding section. Only when they reopen the same item
  and save it before a reload, before any other save on the page (in
  the wizard of a press or a preprint server, only a reload counts),
  and, while a reference's lookup is still running, within seven
  seconds.
- **Way round**: before "Save" the reopened panel shows the rows as
  they will be saved. A blank row is plain to see and can be deleted; a
  deleted row is simply missing, so only someone who remembers it types
  it in again. After the save, deleting a blank author and saving makes
  the reference unstructured again, with "Reprocess" back; a deleted
  author, creator or grant can only be typed in again from its source.

Medium: what the user abandoned is saved silently, and a deleted
author, creator or grant is lost for good; it would be high if it did
not take the same item reopened and saved before the page loads its
list afresh.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS).
- Metadata lookup and data citations on (both off in the dataset):
  sign in as `dbarnes` (password `dbarnesdbarnes`), go to Settings ›
  Workflow › "Submission" › "Metadata". Under "References", tick
  "Enable references structuring and metadata lookup". Under "Data
  Citations", tick "Enable data citation metadata" and choose "Do not
  request data citation metadata from the author during submission.".
  Press "Save".

The submission per app: OJS 4, "Computer Skill Requirements for New and
Existing Teachers: Implications for Policy and Practice"; OMP 3, "The
Political Economy of Workplace Injury in Canada"; OPS 1, "The influence
of lactation on the quantity and quality of cashmere production".

A reference's author, added and abandoned:

1. As `dbarnes`, open the submission
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=<id>`).
2. In the side menu under "Publication" ("Preprint" on OPS), choose
   "References".
3. Type `Lovelace A. u42r4 Notes on the analytical engine. 1843.` in
   "References" and press "Add". (On an install that reaches Crossref,
   wait for the lookup to settle; if it added authors, delete them in
   step 4.)
4. On the new row, press "More Actions" and choose "Edit". Type
   `10.1234/u42r4` in "DOI" and `u42r4 Notes on the analytical engine`
   in "Title", and press "Save". The row still shows its text, and its
   menu offers "Edit", "Delete" and "Reprocess".
5. Choose "Edit" again. Under "Author Information" press "Add" (before
   typing in any author box), type `Ada` in the new row's first box,
   and press "Close" (the arrow at the top left of the panel).
6. Right away, choose "Edit" again and look at "Author Information".

   While the box above the table reads "Processing references - 0/1",
   the lookup of step 3 has not finished, and the page fetches the
   references again every seven seconds, which drops the row left in
   step 5; on an install that cannot reach Crossref it read so through
   the whole walk, and step 6 followed step 5 within two seconds. Once
   the lookup has finished there is no hurry.
7. Type `12` in "Volume" and press "Save".
8. Reload the page, open "References" again and open the row's "More
   Actions"; then choose "Edit".

A reference's author, deleted and abandoned (from a freshly loaded
dataset, steps 1 to 3 first):

9. On the new row, choose "Edit". Type `10.1234/u42r4` in "DOI"; under
   "Author Information" press "Add", type `Ada` and `Lovelace` in the
   first two boxes, and press "Save".
10. Choose "Edit", press "Delete" on the author's row, and press
    "Close".
11. Choose "Edit" again, type `7` in "Volume", and press "Save".

A data citation's creator, added and abandoned:

12. Choose "Data" in the side menu and press "Add Data Citation". Type
    `u42r4 Dataset` in "Title", choose "Supporting data without
    specifying whether they were generated or analyzed (supporting)."
    in "Relationship type", and press "Save".
13. On its row, press "More Actions" and choose "Edit". Under
    "Creators" press "Add", type `Ada`, and press "Close".
14. Choose "Edit" again, type `u42r4 repo` in "Repository", and press
    "Save".

A funder's grant, deleted and abandoned:

15. Choose "Funding" in the side menu and press "Add Funder". Type
    `u42r4 Funder` in "Funder" and choose the typed name from the list.
    Under "Funder Grants" press "Add", type `u42r4-1` in "Grant
    Number", and press "Save".
16. On the funder's row, press "More Actions" and choose "Edit". Press
    "Delete" on the grant's row, and press "Close".
17. Choose "Edit" again and press "Save".

A funder's grant in the submission wizard (from a freshly loaded
dataset, which asks for funders at submission):

18. Sign in as an author: `ccorino` (password `ccorinoccorino`) on OJS
    and OPS, `afinkel` on OMP. Open "New Submission"
    (`/index.php/publicknowledge/en/submission`), type the title
    `ir1201e Wizard grants`, tick the boxes, keep the first choice of
    any question not yet answered, and press "Begin Submission".
19. Press "Continue" until "Details".
20. In the "Funding" section press "Add Funder", type `ir1201e Funder`
    and choose the typed name from the list. Under "Funder Grants"
    press "Add", type `ir1201e-1` in "Grant Number", and press "Save".
21. Reload the page and press "Continue" until "Details" again. (On OMP
    and OPS the funders table shows a new funder only after a reload,
    a separate fault.)
22. On the funder's row, press "More Actions" and choose "Edit". Under
    "Funder Grants" press "Add", then press "Close".
23. Choose "Edit" again, look at "Funder Grants", and press "Close".
24. Choose "Edit" again, press "Delete" on the `ir1201e-1` row, and
    press "Close".
25. Choose "Edit" again and press "Save".

**Expected.** "Close" drops what was changed, as it drops a typed DOI.
At step 6 "Author Information" holds no row, and after steps 7 and 8
the reference has its volume and no author, its row unchanged (text,
"Reprocess" in the menu). Step 11 keeps Ada Lovelace, step 14 stores no
creator, and step 17 keeps the grant. In the wizard, step 23 shows the
one grant `ir1201e-1`, and step 25 keeps it.

**Observed.** The same on the three apps:

- Step 6: the author row is back, with three empty boxes. Step 7 stores
  it as `authors` `[[]]`, an author with no fields. After the reload
  the row reads "10.1234/u42r4 u42r4 Notes on the analytical engine"
  with an expander, its menu holds "Edit" and "Delete" only, and "Edit"
  still shows the empty row. The box above the table still reads
  "Processing references - 0/1" (the lookup of step 3, unfinished).
- Step 11: "Edit" opens with no author, and the save stores `authors`
  `[]`.
- Step 14: "Edit" opens with an empty creator row, and the save stores
  `authors` `[[]]` on the data citation.
- Step 17: "Edit" opens with no grant row, and the save stores `grants`
  `[]`.
- Step 23: "Funder Grants" holds `ir1201e-1` and an empty row. Step 25:
  "Edit" opens with the empty row only, and the save stores `grants`
  `[]`: the blank row is dropped and the grant is gone.

Control: a number typed over `u42r4-1` in "Edit Funder" (instead of
step 16's delete) is dropped by "Close", as expected; the next "Edit"
reads `u42r4-1`.

## Cause

`FieldAuthors.vue` (`lib/ui-library/src/components/Form/fields/`) adds
and deletes a row by changing the array it was given, in place:

```js
const currentValue = computed({
	get: () => props.value,
	set: (newVal) => emit('change', props.name, 'value', newVal),
});

function deleteRow(index) {
	currentValue.value.splice(index, 1);
}

function addRow() {
	currentValue.value.push(rowDataModel());
}
```

`push` and `splice` change `props.value` itself and never call the
setter, so no `change` is emitted. That array is not a copy:
`citationEditCitation()` (`useCitationManagerActions.js`) fills the
form with `setValues(citation)`, and `useForm.setValue()` assigns the
reference's own `authors` array, the one the page holds in
`publication.citations`, as the field's value. So an added or deleted
row is made in the page's copy of the reference.

"Close" only closes the panel. `citationEditCitation()` reuses the same
form object for every "Edit" without cloning it, and the next "Edit"
fills it again from the page's copy, which now holds the change. The
data citation and funder panels clone their form, but fill it the same
way, with the `authors` or `grants` array of the item in the page's
list.

Typing works differently. `updateRow()` builds a new array and assigns
it, which emits `change`: from then on the field holds the form's own
array, which the next "Edit" throws away (data citation, funder) or
refills (citation). So the added row comes back without the typed
"Ada", and an "Add" or "Delete" made after any typing in the same table
is dropped by "Close" as well.

The page's copy is replaced when the page fetches the publication (for
funders, the submission) again: on a reload; after every save, delete,
reprocess or add on the page; and every seven seconds while metadata
lookup is on and any reference's requested lookup has not finished
(`citationManagerStore.js`). The wizard of a press or a preprint server
does not fetch after a save
([pkp-e2e#873](https://github.com/jardakotesovec/pkp-e2e/issues/873)),
so there only a reload replaces it. An "Edit" of the same item before
the copy is replaced shows the change, and its "Save" sends it.

On the server, the blank author arrives as three empty strings.
`PKPBaseController::convertStringsToSchema()` turns each into null, and
`PKPSchemaService::sanitize()` (through `coerce()`, on the
`EntityDAO` update) leaves an unset property out, so the author is
stored as an empty object: `authors` `[[]]`. `Citation::isStructured()`
counts a reference as structured when its `authors` list is not empty,
whatever the authors hold. A blank grant row never reaches the
database: `PKPFunderController::edit()` drops a row with no number, DOI
or name.

Reach:

- "Edit citation", adding a row and deleting one (walked on the three
  apps).
- "Edit Data Citation", "Creators" (`dataCitationEditDataCitation()`):
  adding a row (walked on the three apps); deleting one (code). "Add
  Data Citation" starts from an empty form and is not affected (code).
- "Edit Funder", "Funder Grants" (`FieldFunderGrants.vue`, the same two
  functions, filled by `useFunderManagerActions.js` from the funder's
  `grants`): a grant deleted and abandoned is deleted by the next save
  (walked on the three apps); a grant row added and abandoned comes back
  empty (walked on the three apps).
- The submission wizard's Details step holds the same data citation and
  funder panels (`templates/submission/wizard.tpl`), filled the same
  way: a grant row added and a grant deleted there, each left with
  "Close", are kept and saved (walked on the three apps, as a submitting
  author on a new submission); the creators case there (code). On a
  press or a preprint server, where the wizard's list is not fetched
  after a save, the same in-place add also loses a grant added and
  saved: the next "Edit" before a reload shows an empty row in its
  place, and that panel's "Save" stores the grants without it (walked
  on OMP and OPS; OJS keeps it).
- What a saved change does downstream (code): OJS's JATS template
  plugin writes a structured reference as `<element-citation>` and an
  unstructured one as `<mixed-citation>` with its text
  (`ArticleBack`); `appendAuthors()` skips an author with neither name
  and leaves out a `<person-group>` with nobody in it (since
  jatsTemplate 9d789ad, `pkp/pkp-lib#13563`, 2026-10-20). So a
  reference made structured by a blank author is written with its DOI,
  title and volume and no authors, and a blank data citation creator
  leaves no trace. A deleted grant drops out of the article page's
  funding block (`article_details.tpl`), the JATS front matter
  (`ArticleFront`) and the Crossref and DataCite deposits, which all
  read the saved `grants`. The Crossref deposit's citation list
  (`ArticleCrossrefXmlFilter::appendStructuredCitationElements()`, line
  749) reads `$authors[0]['givenName']` without `??`, which logs a PHP
  warning for a blank author. The article page lists references by
  their text, so an author change does not show there.
- Not affected (code): `FieldCreditRoles.vue` and
  `FieldAffiliations.vue` also change their arrays in place, but the
  contributor form fetches the contributor afresh for every "Edit"
  (`ContributorsListPanel.vue`).

## Proposed fix

Recommended (a proposal; the team decides): in `FieldAuthors.vue` and
`FieldFunderGrants.vue`, make `addRow()` and `deleteRow()` assign a new
array, as `updateRow()` in the same files already does and as
`FieldAffiliations.vue` deletes a row. The change then goes through
`change` into the form's own value, and the page's copy is never
touched
([fix.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/citation-author-row-kept-after-close/fix.diff),
in `lib/ui-library`):

```diff
 function deleteRow(index) {
-	currentValue.value.splice(index, 1);
+	currentValue.value = currentValue.value.filter((_, i) => i !== index);
 }
 
 function addRow() {
-	currentValue.value.push(rowDataModel());
+	currentValue.value = [...currentValue.value, rowDataModel()];
 }
```

The same two lines in each file. A field component should not write
into its props: `FieldBase` assigns `currentValue` for the same reason,
so that the change event is emitted.

One place relies on the in-place change today: the wizard of a press or
a preprint server, whose funders list is not fetched after a save
([pkp-e2e#873](https://github.com/jardakotesovec/pkp-e2e/issues/873)).
There the in-place delete keeps the stale list in step with a saved
delete. With this fix alone, a grant deleted and saved in that wizard is
back in the next "Edit", and that panel's "Save" stores it again. So on
OMP and OPS this fix lands with or after #873's (the wizard subclasses
running the parent's `setup()`); the two together are
[fix-with-wizard-refresh.diff](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/citation-author-row-kept-after-close/fix-with-wizard-refresh.diff).

Tried on `main`. With this fix, steps 5 to 8 leave the reference
without an author and unstructured, with "Reprocess" in its menu; step
17 keeps the grant, a grant row added and left with "Close" does not
come back, and in the wizard step 23 shows the one grant and step 25
keeps it. With both fixes, a grant deleted and saved in the wizard, or
added and saved, then edited and saved again before a reload, is saved
as last left on all three apps; with this fix alone, OMP and OPS
brought the deleted grant back. With and without the fix, two authors
added and saved are kept, one of them deleted and saved is removed, a
data citation added with a named creator keeps it, and a funder saved
with two grants keeps one after the other is deleted and saved.

**Alternatives**

- Clone the listed item before `setValues()` in the three edit
  actions: it covers these callers only, and any other form that passes
  a listed item's array into these fields would still be changed.
- Land this fix alone: it stops the abandoned changes everywhere, but
  in the wizard of a press or a preprint server it brings back a grant
  deleted and saved, as above.
- Refuse or drop a nameless author on the server, or have
  `isStructured()` ignore one: a useful guard (below), but the panels
  would still bring back an abandoned row and still save a deletion.

**What goes with it**

- A row added on purpose and saved empty is still stored as an author
  with no name. `PKPCitationController::edit()` could drop it, as
  `PKPFunderController::edit()` drops a blank grant, or
  `Citation::isStructured()` could ignore it, as the JATS writer
  already does.
- References and data citations already saved with a blank author keep
  it until someone deletes the row and saves. No data repair is
  proposed; a migration could remove `authors` entries with no name.
- Guard: a ui-library unit test that mounts each field and checks that
  "Add" and "Delete" emit `change` and leave the `value` prop untouched,
  or the e2e check in Evidence.

Small: both introducing changes wrote the same two lines into the two
row-list fields that every affected panel shares, so one pattern fixes
all three panels and the wizard; on OMP and OPS it waits for #873's
fix, whose effort is that report's.

## Evidence

- Kept script:
  [walk.js](https://github.com/jardakotesovec/pkp-e2e/blob/main/shared/playwright/checks/issues/citation-author-row-kept-after-close/walk.js)
  (helpers in `lib.js` beside it). It takes the Steps as `dbarnes` (and
  the wizard's steps as the authors they name) on PKP's default dataset
  (pkp/datasets 45d4a191, 2026-11-30) and reads the stored values from
  the database after each save. Its argument picks the part: `steps`
  (steps 1–8), `reach` (steps 9–14), `funding` (steps 15–17, a grant
  row added and abandoned, and the control), `wizard` (steps 18–25),
  `wresave` (a grant deleted and saved, then added and saved, in the
  wizard, each followed by "Edit" and "Save" before a reload), and `nb`
  and `nbf`, the checks run with and without the fix. The
  Funder box's registry search is answered with no match, so the typed
  name is the only choice, as for a funder the registry does not know.
  Each part starts from a freshly loaded dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/citation-author-row-kept-after-close/walk.js [steps|reach|funding|wizard|nb|nbf]`.
- The dataset runs its job runner, so the lookup of step 3 was
  requested; the walk's install could not reach Crossref, the lookup
  never finished ("Processing references - 0/1" from step 4 to step 8),
  so the seven-second refetch ran throughout, and the reference stayed
  unstructured until step 7's save. A walk on an install whose lookup
  finishes was not made.
- Tips walked, on PostgreSQL (the fault does not depend on the
  database):
  - main, 2026-12-01: OJS 36e281175d, OMP 627e18273 and OPS f1d90ebc59
    (pkp-lib 3e56836292, ui-library 9d1430bf), every part; with
    `fix.diff`, `wizard`, `funding`, `wresave` and `nbf` (`nbf` also
    without); with `fix-with-wizard-refresh.diff`, `wresave` and
    `wizard`. Steps 5 to 8 with the fix were walked on 2026-10-04 (OJS
    ff004d0973, OMP 3b0ecf794c, OPS c8af945bb7).
  - 3.5, 2026-12-01: OJS 39e61ecc49, OMP ba0940440 and OPS 36393b60f6
    (pkp-lib c0a2734ef7, ui-library 2174c7e2). The script stops where
    the surface is missing: Settings › Workflow › "Metadata" has no
    "Enable references structuring and metadata lookup" box, and the
    wizard's "Details" step holds "Submission Details" and a free-text
    "References" box, with no Funding section. The 3.5 Publication
    pages were not opened; that sub-item rests on the code read below.
- Code reads:
  - main, 2026-12-01: `git log 64d67363..9d1430bf` on the two fields,
    `useForm.js` and the three managers: no change to the code the
    Cause names. The citation changes since (`pkp/pkp-lib#13308`, a
    "Reprocess" item for a failed lookup; `isStructured` no longer
    writable through the API) leave steps 1 to 8 as observed.
    `wizard.tpl` mounts `funder-manager`, whose edit action
    (`fundersEditFunder()`) fills the panel from the listed funder's
    `grants`, as on the Funding page; `funderManagerStore.js` lists
    `submission.funders`. `citationManagerStore.js` (the seven-second
    refetch and `isFinished`). jatsTemplate d0c5e61:
    `ArticleBack::appendAuthors()` and the `isStructured` branch,
    `ArticleFront` (grants). `PKPBaseController::convertStringsToSchema()`,
    `PKPSchemaService::sanitize()` and `coerce()`, `EntityDAO::update()`,
    `PKPFunderController::edit()`; OJS `article_details.tpl`, the
    Crossref and DataCite filters (`grants`).
  - main, 2026-10-04: `FieldAuthors.vue`, `FieldFunderGrants.vue`,
    `FieldBase.vue`, `useForm.js` (`setValues`, `setValue`),
    `useCitationManagerActions.js`, `citationManagerStore.js`,
    `useDataCitationManagerActions.js`, `useFunderManagerActions.js`,
    `ContributorsListPanel.vue`, `FieldCreditRoles.vue`,
    `FieldAffiliations.vue`; pkp-lib `Citation.php`,
    `PKPCitationController::edit()`, `citation.json`,
    `dataCitation.json`, `templates/submission/wizard.tpl`; OJS
    `ArticleBack.php`, `ArticleCrossrefXmlFilter.php`.
  - Introduced: `git log` on `FieldAuthors.vue` gives 01208ab2 (the
    file's first version, with `addRow()` and `deleteRow()` as they
    are), then c2f8e07d and 00fc98d6 (`pkp/pkp-lib#10692`, which put the
    field in "Edit citation" and left both functions unchanged).
    `commits/01208ab2/pulls` names `pkp/ui-library#629`, whose
    description holds no issue; the pkp-lib side (`FieldAuthors.php`)
    is `pkp/pkp-lib#11427`. `FieldFunderGrants.vue` came with
    32636ed8c. The `isStructured()` rule counting `authors` came with
    4730f6707e (`pkp/pkp-lib#10692`, 2025-09-16).
  - 3.5 (the tips above), 3.4 (pkp-lib 875733ba76, ui-library
    ee684b34) and 3.3 (pkp-lib 6ef2dd2cdb, ui-library 96959f9e), read
    2026-12-01: no `FieldAuthors`, `FieldFunderGrants`,
    `CitationManager`, `FunderManager` or data citations, and no
    funders section in 3.5's `wizard.tpl`; `PKPCitationsForm` is one
    `FieldTextarea` `citationsRaw`.
- Upstream search (2026-10-04, again 2026-12-01): pkp/pkp-lib,
  pkp/ui-library and pkp/ojs, issues and pull requests, open and
  closed, by the symptom's words (funder, grant, close, citation
  author) and by `FieldFunderGrants` and `FieldAuthors`. Nearest,
  not the same fault: `pkp/pkp-lib#12658` (an emptied setting not
  deleted on the server, closed) and `pkp/pkp-lib#13238` (the fields'
  PHP default values).
- Not driven: the JATS, Crossref and DataCite output (the walks made
  no export or deposit). Unverified: whether the JATS template plugin
  is on in a new install (it is on in the default dataset).
