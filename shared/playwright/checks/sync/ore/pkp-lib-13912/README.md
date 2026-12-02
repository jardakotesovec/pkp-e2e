# PR review of pkp/pkp-lib#13912 on `ore` (2026-12-02)

pkp-lib#13932 (`c05dcb87d9`, the `HasMetadataBlocks` interface of pkp/pkp-lib#13242 on `ore`) and ojs#6150
(`177c90133c`, `lib/pkp` to it and `plugins/generic/crossref` `4557b97` → `251022b`: `main`'s #13242
metadata block `2eacd68` and #13912's two commits). The checks a plugin pointer moved on `ore` gets
(MAINTENANCE "The ore version"), since `ore`'s pkp-lib and ui-library lack parts of `main`:

- `imports.php <plugin dir>` (from the app root): every `PKP\`/`APP\` name the plugin's PHP imports, resolved
  with the install's autoloader. At the head only `PKP\view\MetadataBlock` and `MetadataBlocksRegistry`
  are missing, both used only inside `registerMetadataBlocks()`, which nothing on `ore` calls; with
  `lib/pkp` at `ore`'s `ac5aefb507` (no #13932) `HasMetadataBlocks` is missing too.
- `walk.js`: the plugin's screens on an `ore` dataset fleet, per screen its console errors and server log
  lines (header). At the head the same as at the tip (`ac5aefb507`, `4557b97`): every screen drawn and
  saved, the Crossmark button on the article page, no "Instantiation of the plugin" line; console only
  the plugin gallery's 500 (no network on the test install). Crossref at the head without #13932:
  "Instantiation of the plugin generic/crossref has failed" (Interface
  `PKP\plugins\interfaces\HasMetadataBlocks` not found) on every request, the plugin gone from Plugins, Registration, Import/Export and the article
  page. So pkp-lib#13932 merges before ojs#6150.
- `../../pkp-lib-13912/drive.php` on the same fleet: the seventeen Crossref cases give `main`'s bytes.
