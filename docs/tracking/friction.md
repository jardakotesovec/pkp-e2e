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
2026-12-02 · plugin-review · plugin drive (pg-601) · the gallery entry's Install took two retries (it is a link, `a.pkp_linkaction_installPlugin`, inside a `[role=dialog]` whose text also holds the app header, then an OK confirm), Distribution > Archiving's LOCKSS box sits behind a "LOCKSS and CLOCKSS" sub-tab (one retry), and a failed-send check needed the pod's SMTP pointed at a closed port by editing its `config.inc.php` through `php`, with 3.5's `Mailer::send` reporting success anyway · harness.md "The plugin sandbox" naming the gallery's Install link and confirm, the LOCKSS sub-tab, and a sanctioned way to make the pod's mail fail (with the note that 3.5 swallows transport errors)
2026-12-02 · sync · PR review pkp-lib#13933 (bundles) · harness.md "enable_minified = On" says to rebuild js/pkp.min.js with buildjs.sh's compile step, but the VM has no Java: a Temurin 21 JRE was unpacked into checkouts/runtimes/jre-dl/ (gitignored, slot s0 only) and checks/sync/pkp-lib-13934/buildmin.sh wraps the minify pass; a fetch-apps step (or the harness note) providing the JRE for every slot would save the download and the script
2026-12-02 · sync · regression read rr1202b (pkp-lib#13933 round 2, stable-3_4_0) · no base `js/build.js` for OJS 3.4 existed (only OMP/OPS in /tmp/s0-13933/base-build/), so one was synthesised by undoing the PR in the minified head build and validated against OMP/OPS; a TinyMCE handler counter needs `tinymce.on('SetupEditor')` (an editor's own `on` is set before its setup; `AddEditor` and `Editor.prototype` come too late); TinyMCE's link-URL history (`localStorage` key `tinymce-url-history`) left a typeahead over the image button in later dialogs (one rerun); the 3.4 profile tabs are `a[href*="profile-tab/…"]`, and "Public" also matches the journal name link. A kit helper that drives one TinyMCE editor through type/paste/dialogs/undo, and a base-build step in the PR-review prep, would have saved about ten calls.
2026-12-02 · sync · regression read rr1202c (pkp-lib#13933 round 2, stable-3_3_0) · no base `js/build.js` for OJS 3.3 existed, so one was built from a copy (`js/load.js`, `lib/pkp/js`, `lib/ui-library/src`, symlinked `node_modules`, node 12) where vue-cli refuses without a `public/` dir (one retry); the kit's `app.contextTables` names `servers` for OPS, which 3.3 OPS does not have (`journals`), and a `forEachApp` callback that throws with a browser still open hangs the process until `timeout` kills it (two retries) · a kept per-line base-bundle build step (all apps, both bundles) and line-aware `contextTables` in the probe kit
2026-12-03 · U30 · flake diagnostician (u30-submit-response) · the CI sightings could not answer the watch question (was the text in the box?): the failed attempt of an `asUser`-page test leaves an error-context.md with only the failing button's aria line and no page snapshot, and CI traces only the retry, which passed; a local lever run with `--trace on` and a trace-parsing script were needed to read the iframe body · CI keeping the failed attempt's trace (or the error context carrying a snapshot of every open page of the test, iframes included) for a flaky line
