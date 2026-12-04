# PR review: pkp/pkp-lib#12679, [A11Y] OJS Reader View - Citation format combo box causes unexpected focus jump and fails to select

- **Reviewed** round 1, 2026-12-04: pkp/citationStyleLanguage [#172](https://github.com/pkp/citationStyleLanguage/pull/172) `6846fc353b` (Godoy0722, two commits on the plugin's `main` tip `f849f00fec`) and pkp/ojs [#6093](https://github.com/pkp/ojs/pull/6093) `05ae0d0092` (the plugin's pointer only, on an older OJS base). OMP and OPS ship the same plugin and have no PR; they were driven with the plugin at the PR head. Asked in the thread by jardakotesovec.
- **Model** claude-opus-5-5

The PR fixes what the issue reports: choosing a format in "More
Citation Formats" used to hide the focused link with the list, so focus
fell to the page body (a screen reader starts again from the top); it
now returns to the button, in OJS, OMP and OPS, from the keyboard and
the mouse. The chosen format is bold in the list and marked
`aria-current`. The "Chicago" link's own address opens a Chicago
citation, so the auditor's "opened the default" in a new tab was not
reproduced (it is the same before the PR).

Kept check: `shared/playwright/checks/sync/citationStyleLanguage-172/walk.js`
(facts in `.reports/sync-csl172/pr/facts-{base,head,fix}-<app>.json`),
on PKP's test dataset, signed out, OJS article 17, OMP book 5, OPS
preprint 2.

## 1. The button no longer reads "More Citation Formats" to assistive technology (medium)

**Steps** (OJS or OMP, PKP's test dataset, the "Citation Style Language" plugin on)

1. Open a published article's page and read the "How to Cite" button's
   accessible name (the browser's accessibility tree, or a screen reader
   tabbing to it).
   Expected: "More Citation Formats", as on screen, perhaps followed by
   the current format. Observed: "Citation Format Selected, APA", at page
   load, before anyone has chosen anything; after choosing Chicago,
   "Citation Format Selected, Chicago". The words on screen are not in
   it (`getByRole('button', {name: 'More Citation Formats'})` finds
   nothing).

Voice-control users say what they see ("click More Citation Formats"),
which no longer matches the button (WCAG 2.5.3 Label in Name, level A);
a screen reader user hears a status, not what the button does.

**Cause** `js/articleCitation.js` `describeSelection()`: sets the
button's `aria-label`, which replaces its text as its name; it runs at
load for the primary format too.

**Fix** Keep the name and give the selection as the button's
description: a hidden `<span id="cslCitationFormatSelected">` after the
button, `aria-describedby="cslCitationFormatSelected"` on it, and
`describeSelection()` writing the span's text (the failure path
restoring it). Tried on OJS, OMP and OPS: the name stays "More
Citation Formats", the description reads "Citation Format Selected,
APA" at load and "… Chicago" after the choice, focus still returns to
the button, a refused fetch puts back "… APA". Diff:
`shared/playwright/checks/sync/citationStyleLanguage-172/fix.diff`.

## 2. On OPS the current format is neither announced nor marked at load (low)

**Steps** (OPS, PKP's test dataset, the plugin on)

1. Open preprint 2's page, then "More Citation Formats".
   Expected: as in OJS and OMP, "APA" (the primary format) bold and
   marked current; the button telling which format is shown.
   Observed: no entry bold or marked; the button says nothing of the
   format, before or after a choice. A chosen format turns bold (the
   script does that), and focus returns to the button as in the other
   apps.

**Cause** OPS's preprint page does not use the plugin's
`citation-block.blade`; it has its own copy of the block in
`templates/frontend/objects/preprint_details.tpl` (line 427 on), which
lacks the PR's `data-selected-label` and `aria-current`.

**Fix** The same two attributes in OPS's template (plus item 1's span
and `aria-describedby`), in an OPS PR beside the plugin's. Tried with
item 1: OPS then matches OJS and OMP. Diff:
`shared/playwright/checks/sync/citationStyleLanguage-172/fix-ops.diff`
(item 1's plugin part plus the OPS template).
