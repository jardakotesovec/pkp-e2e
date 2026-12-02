# PR review of pkp/pkp-lib#13912 (2026-12-02)

The Crossref file's abstract as JATS paragraphs, lists and formatting, and a review's competing-interests
statement as Crossref face markup: crossref-ojs#128, crossref-ops#85 and the pointer bumps ojs#6148, ops#1538
(`main`); pkp-lib#13932 (the `HasMetadataBlocks` interface) and ojs#6150 (pointers) on `ore`, whose kit is
`../ore/pkp-lib-13912/`. bozana.

- `drive.php` stores twelve abstracts and five statements as the rich-text boxes store them (the issue's
  examples, `<br>`, `&nbsp;`, lists nested and empty, headings and a table, a plain-text abstract with `<`,
  entities, `<script>`), builds the work's and the review's Crossref XML with the plugin's own export
  (validation off) and writes each file. `--sweep`: every published work's own abstract instead.
- `run.sh <app> <label>` resets dataset fleet 1 (`fleet-prep --feature pr13912 --dataset`), runs `drive.php`
  and validates every file against Crossref 5.4.0 (`../pkp-lib-13807/validate.php`); `sweep.sh <app> <label>`
  the same for `--sweep`, with each abstract's text with the markup taken out, so two refs compare word for word.
- Read 2026-12-02 at the heads (crossref-ojs `251022b`, crossref-ops `dba8982`) and at the base (the
  pointers `2eacd68`, `f4bd0f1`, OJS `06ba808e4c`, OPS `aa1971d626`): every file valid at both; the files
  differ only in the two elements; the 19 dataset abstracts keep their text word for word. On `ore` (dataset
  fleet 2, the 3.5 dataset upgraded at ojs#6150's head) the seventeen cases give `main`'s bytes.
- `../pkp-lib-13807/EdgeFaceMarkupTest.php` on the rewritten `appendFaceMarkup()`: titles change only in
  whitespace (`&nbsp;` a space, leading spaces trimmed) and an empty `<b/>` dropped.
