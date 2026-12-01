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
2026-12-01 · sync · regression reader rr1201ore · the brief said the OJS `ore` pointer did not carry the port (`fa9821b6e2` -> `f64539171a`), corrected mid-task: `f64539171a` sits on top of `25ad6cda86`; a merge-base check cost two calls · the brief's pointer line computed with `git merge-base --is-ancestor <port> <pointer>` rather than a SHA comparison
2026-12-01 · plugin-review · plugin drive pg-600 · harness.md "The gallery path" says an upgrade drive uploads the older release and then upgrades, but once the newer release was installed and deleted its `versions` row (`current` 0) makes core refuse the upload as a downgrade, one retry and a SQL delete; the gallery's Install is an `<a>` link, not a button (one retry); and the pod's start-up lookup of `zenodo.org` (core's `UpdateRorRegistryDataset`) is not in "Core's own traffic", two calls to attribute · harness.md "The plugin sandbox": drive the upgrade before the gallery install (or delete the `versions` row first), name the Install link, and list `zenodo.org` beside `download.db-ip.com`
2026-12-01 · sync · regression reader rr1201-13259 · the brief puts `suspicions.md` in `.reports/sync/{{agent}}/`, but on the 3.5 line the probe outputs land under `.reports/sync-3_5/` (PROBE_FEATURE=sync-3_5) and earlier 3.5 readers used both; two calls to pick the folder · regression-read.md: on a stable line, name `.reports/<PROBE_FEATURE>/{{agent}}/` for the suspicions file too
2026-12-01 · plugin-review · plugin drive (theme, slot 2) · harness.md "Driving the pod's app" says plugin settings written by SQL stay unseen until the `pluginSettings-<context>-<plugin>` entry is forgotten but not how: Administration › "Delete Data Caches" does not forget it (a core pubIds plugin's `enabled` row stayed unseen), two calls before enabling it on screen; and the theme form's save is a POST to `…/contexts/<id>/theme` (method override), so a `PUT` response wait timed out, one retry · a line naming the way to forget the entry (or that toggling the plugin on screen does it), and the theme save's real method in "Driving the pod's app"
