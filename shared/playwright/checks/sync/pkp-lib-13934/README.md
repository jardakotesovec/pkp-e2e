# PR review of pkp/pkp-lib#13933 (2026-12-02)

The legacy TinyMCE `GetContent` hook (`SiteHandler.js`) parsed in an inert document with text-node chips,
and plain text left alone: pkp-lib #13934–#13938, ui-library #1069/#1070 (3.4, 3.3), and the apps'
`js/pkp.min.js` (ojs #6151–#6155, omp #2605–#2608, ops #1540–#1543). jardakotesovec.

- `hook-equivalence.js`: the old and the new hook side by side in a bare Chromium page with OJS `main`'s
  jQuery and TinyMCE and the legacy editor's settings, on 18 texts and every GetContent format. No fleet.
  `node shared/playwright/checks/sync/pkp-lib-13934/hook-equivalence.js` (OUT=<json>). Read 2026-12-02:
  108 events, 6 differ, all `format: 'text'` (intended).
- `buildmin.sh <app dir> <out>`: the minify pass of `lib/pkp/tools/buildjs.sh` (no lint), output elsewhere.
  Needs a Java runtime (`checkouts/runtimes/jre-dl/*/bin/java`, a Temurin JRE unpacked there, or `JAVA=`).
- `verify-app-prs.sh`: per app PR, fetches its head, rebuilds `js/pkp.min.js` from its tree with `lib/pkp`
  at the tree's pointer plus the pkp-lib PR's commit (a worktree, nothing checked out in the apps) and
  `cmp`s. Read 2026-12-02: 13 of 13 identical.
