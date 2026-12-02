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
