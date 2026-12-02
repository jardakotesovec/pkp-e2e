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

## Round 2 (2026-12-02, 3.4 and 3.3)

The 3.4 and 3.3 PRs' new `BeforeSetContent` normalize (U+FEFF removed; `data-mce-`, `mce:protected `, the `s` of
`srcdoc` turned into entities), in the legacy editor and the Vue fields.

- `stable-3_4_0/` (rr1202b) and `stable-3_3_0/` (rr1202c): `extract.py` pulls every rich-text value from the
  line's dataset installs; `equivalence.js` runs each through the line's TinyMCE (5.10.7 / 4.9.11) as each field
  kind sets it up, base handlers against head handlers (set, get, plain text, paste; chips); `walk.js` /
  `walks.js` drive the screens on a dataset fleet with the base bundles served by request interception;
  `s1-signature.js` (3.3) is the e-mail signature with a stray `</div>`. The base `js/build.js` they read from
  `/tmp` is built at the base ui-library (`npm run build`), the base `js/pkp.min.js` is `git show HEAD^:js/pkp.min.js`
  of the app PR.
- Read at the round-2 heads: no stored value of the datasets changes (3.4: OJS 333, OMP 333, OPS 148 distinct
  values, four field kinds; 3.3: 294, 196, 129, three editors); walks equal. Two defects, both fixed in the
  follow-up tried here: the `data-mce-` rule lower-cased `DATA-MCE-` in prose (fix
  `.replace(/(data)-(mce-)/gi, '$1&#45;$2')`), and 3.3's signature lost what followed a stray `</div>` (fix: parse
  `'<!DOCTYPE html><body>' + value` and read `.body`). With the follow-up on OJS: 0 differences, both fixed.
