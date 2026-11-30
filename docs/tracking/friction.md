# Friction — what made an agent's task harder than it needed to be

What cost a screen-driving agent calls, time or retries that a better
brief, doc, kit, seed or fixture would have saved; that agent appends a row
at the end of its task. The housekeeping session folds the rows and
deletes them under MAINTENANCE "The housekeeping session".

One line per entry, appended at the end, in this shape:

`YYYY-MM-DD · U<nn>, sync or issues · <role and agent id> · <what cost you calls, time or retries> · <what would have helped>`

Facts only, the same quarantine as everywhere else (nothing
security-shaped, no credentials).

## Entries
2026-11-30 · U62 · claim checker ccI30B · the slot s1 OJS checkout carries an untracked `plugins/themes/eidos/` (only `dist/` and `node_modules/`, dated 2026-11-25, no index.php or version.xml), left by an earlier drive: every Plugins page load and every `php lib/pkp/tools/*.php` run wrote a PHP Warning and "Instantiation of the plugin themes/eidos has failed" into the server log and the tool's stderr, which had to be told apart from this drive's own lines; and an OPS seed failed once on the galley fixture name (`article.pdf` exists only on OJS/OMP) · a slot-hygiene check (`git status -- plugins` in `node bin/slot.js status` or fleet-prep) that names untracked plugin folders, and the per-app fixture names listed beside `galleys[]` in scenarios.md
2026-11-30 · U12 · flake diagnostician u12s4 · a `PLAYWRIGHT_LEVER` hold of 45 s on the S4 DELETE turned every post-fix run red on the page object's own 30 s `waitForResponse` (`confirmDelete`), costing a full solo run before the cap was cut to 20 s; and a helper script reading Mailpit at the default `:8025` found no mail because the slot's `.env` sets `MAILPIT_URL` to `:8026` · a line in harness.md "Env vars" beside `PLAYWRIGHT_HOLD_MS` that a hold must stay under the page objects' 30 s request waits (`T`), and the probe kit exporting the resolved Mailpit URL for side scripts
2026-11-30 · U29 · claim checker ccI30A · no page object reads the item window's "Response Options" rows or the reviewer step 3 controls of a review form (each of K5, I27I and I30A re-implements them), and `ReviewSettingsPages.saveItem()` throws on a refused save, so a check that wants the refusal and the next save had to drive the window by hand; a wait loop `until ! ps aux | grep -q "[i]30a.js"` matched its own shell's command line and hung two background waits · `ReviewFormsList.responseOptions()` and `ReviewWizardPage.formControls()` readers, and a line in patterns.md "Probe kit" to wait on the probe's own pid, not a `grep` of the script name
2026-11-30 · U40 · claim checker ccI30C · the brief asks to read the badge's address "from the run record", but the run record keeps only `/api/` and `$$$call$$$` responses and answers of 400 or more, so an outside host's image (301 then 200) is absent from it and shows only as a console error when it fails; i30c.js needed its own context `response`/`requestfailed` listeners and a `route` to log, refuse and stub outside-host requests · a kit option (`launch(app, {outside: "log"|"refuse"})`) that records every request to a host other than the install in the run record and can refuse them, the "no internet" state a reader-side probe needs
2026-11-30 · U04 · OJS test author tojs04r · the brief's feature facts say "S4 runs in the serial project", but the OJS S4 test carries `@solo`, so the serial command runs S8, S11 and S12 only and S4 needs the second (solo) command; working out that the green run is two commands and one combined log took a read of the suite and harness.md "Running" · the rendered brief naming the project the scenario's test actually runs in (`ojs-solo` when its title carries `@solo`), and saying the green log is the two passes concatenated
