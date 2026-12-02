# Upstream sync, the ore version — last-read `ore` commits

The last commit of each repo's `ore` branch the daily session has read
and carried into the folder `lines/ore/` (`docs/process/MAINTENANCE.md`
"The ore version"). `ore` is the branch the ORE project runs OJS from in
production until the 3.6 stable release; OJS only, temporary. Its suite
is the folder `lines/ore/` on pkp-e2e `main` since 2026-11-12; until
then it was the pkp-e2e branch `ore`, cut from `main` at `2853af70` (the
daily sync of 2026-10-14, which reviewed the three branch-point tips
below) plus the U03 S4 skip of `68975b4f`. `main`'s baselines are in
`upstream-sync.md`.

## Baselines

| Repo | Last-read commit | Date | Read by |
|------|------------------|------|---------|
| ojs | `bd4bcae3d0` | 2026-12-02 | claude (daily upstream session, VM s1) |
| pkp-lib | `92182b1c75` (the branch tip, the merge of pkp/pkp-lib#13918; ojs at its head `ac5aefb507`); ui-library `8b799900` (the branch tip, pkp/ui-library#1059; ojs at it); ojs `plugins/generic/crossref` `4557b97` (`main`'s, read there 2026-11-30); ojs `plugins/generic/jatsTemplate` `d6ff313256` | 2026-12-02 | claude (daily upstream session, VM s1) |

The folder was copied from the pkp-e2e `ore` branch at `918eeb34` (2026-11-12, U14 A6 retired, U30 and U26 follow pkp/ui-library#981), its specs brought to the present template by script: the Planned lists dropped, retired entries one line. CI from the folder at the same OJS commit as the branch's last run, the same counts (run 43259507107 against 43211539187: 543 + 38 + 33 passed, 1 skipped).

## Open

- Phase 1 of the set-up (plan of 2026-10-16), the rest of it:
  `bin/line-range.js --branch ore`, `bin/report-models.mjs` reading
  `docs/reports/ore/`, REPORT.md "Affects" with an `ore` sub-item and
  the ten open regressions marked for it. The ore worktrees beside
  the slot clones went with the switch of 2026-11-12: each slot has
  `checkouts/ore/ojs` as a line (harness.md "The stable lines").
- pkp/pkp-lib#13562 (I9707 maps `supportedDefaultSubmissionLocale`
  by the first context only; the 3.5 repair migration) merged on
  `main` (pkp-lib `91bc3cbb59`, ojs `86b993554f`) and `stable-3_5_0`
  on 2026-11-17 with no `ore` PR. `ore` has the same I9707 block: the
  `main` diffs (pkp-lib#13742, ojs#6041 without the pointer) applied
  cleanly there on 2026-11-06 and read fixed with
  `checks/sync/pkp-lib-13562/walk.js`. When an `ore` port lands, read
  it as `=main`; until then `ore` carries the bug (asked of the
  developer in the thread 2026-11-17).
- **Shared submodule ahead (MAINTENANCE "The ore version" step 5):
  `plugins/generic/crossref` `4557b97..2eacd68`** (crossref-ojs#107,
  pkp/pkp-lib#13242, the Eidos theme's metadata block; ojs `main`
  `1ecda99591`). `CrossrefPlugin implements HasMetadataBlocks`, which
  pkp-lib `ore` (`92182b1c75`) lacks, so the next port that bumps
  `ore`'s crossref pointer drops the plugin on `ore`. Walked 2026-12-02
  (VM s1) on the ore line, U45 + U63: at `4557b97` 26/26 green; at
  `2eacd68` 4 red (U45 S12–S14, U63 S1: "Instantiation of the plugin
  generic/crossref has failed — Interface
  "PKP\plugins\interfaces\HasMetadataBlocks" not found"; journal pages
  200, Crossref gone from the plugin grid, the agency choice and Tools,
  on a fresh install and on one with Crossref already enabled as the
  agency); at `2eacd68` with `main`'s
  `classes/plugins/interfaces/HasMetadataBlocks.php` alone added to
  pkp-lib `ore`, 26/26 green (`MetadataBlock` and the Blade/Vue pieces
  are reached only through `MetadataBlocksRegistry`, which `ore` does
  not have). Raised by @jarda.kotesovec in the thread the same day; the
  team leans to the interface on pkp-lib `ore` over a crossref `ore`
  branch. Leaves when pkp-lib `ore` has the interface (then the bump
  is safe) or `ore` takes a crossref branch.


## Read log

- **2026-12-02 — PR review round 1 of pkp/pkp-lib#13933 into `ore` (VM s0; `main`'s entry in `upstream-sync.md`): pkp-lib #13935 `e232b46fe2` (the `main` diff) and ojs#6155 (the bundle, byte-identical to a rebuild; the committed file was 8 pieces behind its sources). CI 46943038245 3/3 green. Not merged; baselines not advanced.**
- **2026-12-02 — PR review of pkp/pkp-lib#13912 into `ore` (asked in the thread, VM s0; `main`'s half in `upstream-sync.md`): pkp-lib#13932 `c05dcb87d9` (bozana `ore`, on the tip `92182b1c75`: `HasMetadataBlocks` of pkp/pkp-lib#13242, one file) and ojs#6150 `177c90133c` (on the tip `bd4bcae3d0`: `lib/pkp` to `c05dcb87d9`, `plugins/generic/crossref` `4557b97..251022b`, i.e. `main`'s `2eacd68` (#13242, read on `main` 2026-12-02) and #13912's `38bda04`, `251022b`). Not merged; baselines not advanced.**
  - The plugin-pointer checks (MAINTENANCE "The ore version", the maintainer's rule of today): `checks/sync/ore/pkp-lib-13912/imports.php`: at the head only `PKP\view\MetadataBlock` and `MetadataBlocksRegistry` unresolved, used only in `registerMetadataBlocks()`, which nothing on `ore` calls; without #13932 `HasMetadataBlocks` too. `walk.js` on dataset fleet 2 (3.5 dataset upgraded at the checkout), head vs tip (`ac5aefb507`, `4557b97`): Plugins, DOIs Setup and Registration (Crossref, Crossmark), the DOIs page with "Assign DOIs", Import/Export and the article's Crossmark button the same at both, no new console error (only the plugin gallery's 500, no network), no "Instantiation" line. Crossref at the head on `ac5aefb507`: "Instantiation of the plugin generic/crossref has failed" (`HasMetadataBlocks` not found) on every request, the plugin gone from every screen: pkp-lib#13932 merges first.
  - `checks/sync/pkp-lib-13912/drive.php` on the same fleet: the 17 cases give `main`'s bytes, valid against Crossref 5.4.0; the plugin's PHPUnit files pass on `ore`'s pkp-lib (78).
  - CI [46928190457](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46928190457) (`lines/ore/`, OJS at bozana/ojs `177c90133c`): 3/3 green. No companion (`lines/ore/` describes neither element). Security: none routed.
- **2026-12-02 (daily session, VM s1) — ojs `ore` `fa9821b6e2..bd4bcae3d0` (pointer bump `17e8e6121c` + merge, pkp/ojs#6139), pkp-lib `ore` `44666f081c..92182b1c75` (1 + merge, pkp/pkp-lib#13918), ui-library `ore` `8b799900`: no commits. Read in full; baselines advanced.**
  - pkp-lib `ac5aefb507` (merge `92182b1c75`, pkp/pkp-lib#13918, bozana, the `ore` port of pkp/pkp-lib#13895) `=main 501f8145f9` (`git range-diff` `=`; OJS `ore` points at the head `ac5aefb507`, tree-equal to the merge) + ojs `17e8e6121c` → the PR review of 2026-11-27 and its merge entry of 2026-12-01 (`upstream-sync.md`) are the read: no regression, security none. `main` took no pkp-e2e change for it, so nothing to carry into `lines/ore/`.
  - Runs: pkp/ojs hook [46640165319](https://github.com/pkp/ojs/actions/runs/46640165319) at `bd4bcae3d0` green; nightly `ojs-ore` in [46803380453](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46803380453) green. Run at the tip with pkp-e2e `main` `5ce6cb6d`: [46871914041](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46871914041) (`--line ore --ojs-ref ore`) 3/3 green, one retry-green (U56 S2, its radio never read checked; new Flake watch line).
  - Carried findings: no regression confirmed on `main` today. Open rows: no code they rest on moved (FilterHelper only); none re-run.
  - Security: none routed.
- **2026-12-01 (daily session, VM s1) — ojs `ore` `32e5e5546a..fa9821b6e2` (pkp/ojs#6091 `bcdf983c3f`, pointer bumps `650c7453c9` #6131, `2562119865` + merge `cadc76af18` #6135, `9aadf3e231` + merge `fa9821b6e2` #6126), pkp-lib `ore` `d618a7dc4b..44666f081c` (4 + 2 merges), ui-library `ore` `ce1e39f4..8b799900` (1). Read in full; baselines advanced.**
  - pkp/pkp-lib#13530's `ore` port: pkp-lib `f31a8bdf65` (#13824), ui-library `8b799900` (#1059), ojs `bcdf983c3f` (#6091) → `git range-diff` `=` the reviewed heads (commit metadata only). Companion `i13530-ore` fast-forwarded (`763a8d11`), `lines/ore/` U45 OJS9 retired and S2 takes the refused kind (`51efb437`); item 2 of the review shows here too (walked on the campaign install; `main`'s report OJS14 says so, no register entry in `lines/ore/`).
  - pkp-lib `3c30168d6a` (merge `35ee664174`, `=main e3019b8875`, pkp/pkp-lib#13766) + ojs `2562119865` moving `plugins/generic/crossref` `7908654951..4557b97` (`main`'s commit: crossref-ojs#117 pkp/pkp-lib#13591 Crossref half, #121 pkp/pkp-lib#13807, #125 #13766) → `main`'s reads stand (2026-11-05/09/20, 11-18/19, 11-30). Carried into `lines/ore/` (`51efb437`): U45 A18 narrowed to DataCite (pkp/ojs#5977, its OJS half, is `main` only), Rule 33 and the Coverage line with a dated footnote; left out: #13807's Rule 29b/q54 and A30 (the `ore` copy never described the Crossref title and has no A30), `main`'s S13/S16 rewrite (`ore`'s "Submitted" assertions still hold), #13766 (no coverage).
  - pkp-lib `f64539171a` (merge `44666f081c`, pkp/pkp-lib#13892, `=main 2db0a6b5a9`, pkp/pkp-lib#13693) + ojs `9aadf3e231` → the PR review's merge entry of today in `upstream-sync.md` is the read (range-diff `8e93b124b2` = `f64539171a`).
  - pkp-lib `25ad6cda86` (pkp/pkp-lib#13910, `~main 2f2c07fea7`, pkp/pkp-lib#13593's port, taslangraham) + ojs `650c7453c9` → reader rr1201ore (`.reports/sync/rr1201ore/`): the port adds a stamp of every existing response as confirmed to the upgrade migration (answering `main`'s rr13593 hunch for ORE, provided the by-hand run precedes the code). **Regression, `ore` only, reproduced** on two fresh reloads of PKP's 3.5 dataset upgraded at the tip: OJS `ore`'s `upgrade.xml` has no `I13593_…` line, so the columns are missing, every author response leaves the open record and the editor's confirm answers 500; the by-hand migration has no `hasColumn` guard (42701 on a fresh install or a second run). `main` the control (its upgrade adds them). [Report](../reports/ore/2026-12-01-pkp-lib-13910.md), posted tagged (@beaug, @taslan), ci-triage "Open regressions" row, kept checks `checks/sync/ore/pkp-lib-13910/`. No `lines/ore/` test reds on it (a fresh install has the columns).
  - Runs: pkp/ojs hook [46524382617](https://github.com/pkp/ojs/actions/runs/46524382617) at `650c7453c9` green, [46634934448](https://github.com/pkp/ojs/actions/runs/46634934448) at `fa9821b6e2` green; nightly `ojs-ore` in [46569799270](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46569799270) 3/3 green. Gate: [46638228331](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46638228331) (`--line ore`, the `ore` tip, with the carried folder) 3/3 green.
  - Carried findings: today's `main` regression U45 OJS14 is on `ore` too (walked). Open rows: no code they rest on moved; none re-run.
  - Security: 1 read, already covered, none routed.
- **2026-11-30 (daily session, VM s1) — ojs `ore` `3ef13cb7fb..32e5e5546a` (pointer bump `b0e1d83991` + merge, pkp/ojs#6061), pkp-lib `ore` `663955ef34..d618a7dc4b` (1), ui-library `ore` `1358f5e2..ce1e39f4` (1). Read in full; baselines advanced.**
  - pkp-lib `d618a7dc4b` (#13777) `~main fb33ebb1b7` and ui-library `ce1e39f4` (#1054) `~main 4f896fa2` (pkp/pkp-lib#13648, the site's Navigation menu window): `git range-diff` shows the same patch, the only difference a line inside the deleted `NavigationMenuForm.php` (`duplicateTitle` vs `duplicateTitles`). The `main` read of today is the read (reader rr2 also grepped the `ore` callers: the same at both commits): no regression, security none.
  - Carried: U08 A4 retired in `lines/ore/` as on `main` (`fab8a38b`, `e6172838` applied with `git apply --3way`; kept out: `main`'s Planned list, the S2 French initials, Rule 19b/19c, the item counts, A27, which `ore`'s copy lacks); the `ore` U08 serial file on the ore line (reset, `--project=ojs-solo --no-deps`): S8 green, the site's menu window opens. The Open bullet deleted.
  - Runs: pkp/ojs hook [46189352427](https://github.com/pkp/ojs/actions/runs/46189352427) at `32e5e5546a` green; nightly `ojs-ore` (run [46347350333](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46347350333)) 3/3 green. Gate: [46411896015](https://github.com/jardakotesovec/pkp-e2e/actions/runs/46411896015) (`--line ore`, ojs `ore` `32e5e5546a`, pkp-e2e `dab88c46`) 3/3 green.
  - Carried from `main`: no regression confirmed today; open rows unchanged.
  - Security: none routed.
- **2026-11-27 (daily session, VM s1) — ojs `ore` `3ef13cb7fb`, pkp-lib `ore` `663955ef34`, ui-library `ore` `1358f5e2`: no commits since the baselines (`fetch-apps --update` with `PKP_E2E_LINE=ore`, `origin/ore` fetched in the submodules). Baselines stay.**
  - Runs (step 0): the pkp/ojs `ore` hook [45323352439](https://github.com/pkp/ojs/actions/runs/45323352439) green at `3ef13cb7fb`; the nightly `ojs-ore` job of [45934157251](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45934157251) 3/3 green at the same tip (pkp-e2e `5dc2f224`; `lines/ore/` unchanged since), so no dispatch.
  - Carried from `main`: no regression confirmed today; `main`'s range (pkp/pkp-lib#13778, the OPS crossref pointer, pkp/pkp-lib#13527) has no `ore` port. U45 A31's OJS half (pkp/ojs#6107, DataCite) is not on `ore`: a backport candidate, named in the summary. Open regression rows: no code moved; none re-run.
  - Security: none routed.
- **2026-11-26 (daily session, VM s1) — ojs `ore` `3ef13cb7fb`, pkp-lib `ore` `663955ef34`, ui-library `ore` `1358f5e2`: no commits since the baselines (`fetch-apps --update` with `PKP_E2E_LINE=ore`, `origin/ore` fetched in the submodules). Baselines stay.**
  - Runs (step 0): the pkp/ojs `ore` hook [45323352439](https://github.com/pkp/ojs/actions/runs/45323352439) green at `3ef13cb7fb`; the nightly `ojs-ore` job of [45748859940](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45748859940) 3/3 green at the same tip (pkp-e2e `aa70550f`; `main` has since changed only check scripts under `checks/sync/pkp-lib-13860/`), so no dispatch.
  - Carried from `main`: no regression confirmed today; `main`'s one commit (pkp/ojs#6107, DataCite) has no `ore` port. Open regression rows: no code moved; none re-run.
  - Security: none routed.
- **2026-11-25 (daily session, VM s1) — ojs `ore` `3ef13cb7fb`, pkp-lib `ore` `663955ef34`, ui-library `ore` `1358f5e2`: no commits since the baselines (`git ls-remote` against pkp). Baselines stay.**
  - Runs: pkp/ojs `ore` hook [45323352439](https://github.com/pkp/ojs/actions/runs/45323352439) at `3ef13cb7fb` green; nightly `ojs-ore` in [45540076047](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45540076047) (pkp-e2e `0e953f46`) 3/3 green. pkp-e2e `main` has since changed only check scripts and docs (no `lines/ore/`, harness or workflow file), so no dispatch.
  - Carried findings: no regression confirmed on `main` today. Security: none routed.

- **2026-11-24 — PR review of the `ore` PRs of pkp/pkp-lib#13530 (with round 4 of the `main` PRs, `upstream-sync.md`; asked in the thread, VM s2): pkp/pkp-lib#13824 (taslangraham `i13530-ore`, `dcf20f2548` on the tip `663955ef34`), pkp/ui-library#1059 (`cd2f545cb7` on the tip `1358f5e2e6`), pkp/ojs#6091 (`0d3d893227` + the pointer bump `b5e5250efd` on the tip `3ef13cb7fb`, pointing at both heads). Companion `i13530-ore`. Not merged; baselines not advanced.**
  - `~main`: the OJS and ui-library diffs are line for line those of pkp/ojs#6013 and pkp/ui-library#1038; pkp-lib is #13672's code without its `I11332_AddPeerReviewDois` edit, plus the migration `PKP\migration\upgrade\v3_6_0\I13530_RemoveDoiIdFromReviewRoundAuthorResponses`, left out of `upgrade.xml` for ORE to run by hand (the issue says so).
  - PKP's 3.5 dataset upgrades to 3.6.0.0 at the heads and keeps the column with its index and foreign key (ore's `I11332` still adds it). With a response pointing at a DOI, `php lib/pkp/tools/migration.php "…I13530_…" up` drops the column, index and foreign key; a second `up` is a no-op; `down` restores all three; `up` again drops them (`.reports/pr-13530/r4/ore-manual-migration.log`). The DOI row the response pointed at stays in `dois` with no item, as on `main` (no screen lists it).
  - Item 2 of the review shows on `ore` too (the Setup save refused while the stored setting holds `authorResponse`); the fix tried on `ore` gives the same as on `main`.
  - CI [45442321063](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45442321063) from `main`, `--line ore` at `taslangraham/ojs@b5e5250efd` (`--pkp-lib-ref pull/13824/head --ui-library-ref pull/1059/head`): 3/3 green.
- **2026-11-24 (daily session, VM s1) — ojs `ore` `372fc18701..3ef13cb7fb` (1); pkp-lib `ore` `663955ef34`, ui-library `ore` `1358f5e2`: no commits. Read in full; ojs baseline advanced.**
  - ojs `3ef13cb7fb` `=main` `6ce58ddbb2` (pkp/pkp-lib#13744, pkp/ojs#6051) → read by the PR review and walked at the merged `ore` tip by its merge step (`upstream-sync.md`, 2026-11-24), which carried `lines/ore/` U45 the same day.
  - Carried from `main`: the accommodation of pkp/pkp-lib#11972 (`=main` on `ore` since 2026-11-23): `lines/ore/` U41 (Fields rows, A18 retired, the S1 bullets) and U63 (Rules 10a, 12, 12b, 20c, note z, the S4 bullets), with the OJS tests and page objects; left out as `main`-only: U41 Rule 4a and A29–A33, U63 Rule 20b, the Planned lists. `lines/ore/` U04 the same day: the ORCID iD field for a Person only, Rules 8b–8d, 11 and 13 for persons only, the S4, S5, S7 and S8 bullets; `main`'s A25–A27 are the copy's A16–A18 (the copy numbers its own entries); its OJS suite green on the ore line (9 + 1 + 1 passed).
  - Runs: pkp/ojs `ore` hook [45323352439](https://github.com/pkp/ojs/actions/runs/45323352439) at `3ef13cb7fb` green; the gate [45404738768](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45404738768) (`--line ore`, pkp-e2e `99c9fe77`) 3/3 green; after the U04 port, [45415722631](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45415722631) (pkp-e2e `b19f4f26`) 3/3 green.
  - Carried findings: no regression confirmed on `main` today. Security: none routed.

- **2026-11-23 — merge of the PR review of the `ore` ports of pkp/pkp-lib#11972 (pinged in the thread, VM s1): pkp-lib#13865 → `663955ef34`, ui-library#1062 → `1358f5e2`, ojs#6112 → `372fc18701`, each merging the reviewed head. No other commit on the three tips; baselines advanced. `=main` of pkp-lib `19ca682321` + `b18c557ff2` and ui-library `0549a357`: the `lines/ore/` folder takes the same spec edits as `main`'s fold (`upstream-sync.md`).**
- **2026-11-23 — PR review of the `ore` ports of pkp/pkp-lib#11972 (asked in the thread, VM s1): pkp/pkp-lib#13865 (bozana `ore`, `50261bb5ea` + `eb496f125a` on the tip `4b60635195`), pkp/ui-library#1062 (`f57dfe2117` on the tip `b48195c3`), pkp/ojs#6112 (`ba2cddfed2` on the tip `df1583e5f3`: pointers to the two heads and jatsTemplate `d6ff313256`). `git range-diff` against the reviewed `main` commits: pkp-lib `19ca682321` and `b18c557ff2` both `=`, ui-library `0549a357` `=`; the jatsTemplate bump `2e50ada..d6ff313` carries pkp/jatsTemplate#128 (reviewed) and the tree-equal merge of #127; the pkp-lib range between the ojs pointer `b1a1545571` and the tip is the tree-equal merge `4b60635195`. Nothing outstanding. No companion (no `lines/ore/` test changes; no red). Not merged; baselines not advanced.**
  - Driven on the ore fleet at the PR heads (`checks/sync/pkp-lib-13624/` `walk.js`, `same-type.js`, `jats.js`, `import.js`, `PKP_E2E_LINE=ore PROBE_RUN=ore`): every result as on `main` round 3 (markers, email rules, ORCID person-only, the ORCID-off type switch removes the iD and tokens, same-type edits save, JATS without `<email>`, import), no server error logged.
  - CI [45167753203](https://github.com/jardakotesovec/pkp-e2e/actions/runs/45167753203) (`--line ore`, ojs from bozana/ojs at `ba2cddfed2`): 3/3 green.
- **2026-11-20 (daily session, VM s1) — ojs `ore` `df1583e5f3`, pkp-lib `ore` `4b60635195`, ui-library `ore` `b48195c3`: no commits since the 2026-11-19 baselines (`git ls-remote` against pkp). Baselines stay.**
  - Runs: pkp/ojs `ore` hook [44602743271](https://github.com/pkp/ojs/actions/runs/44602743271) at `df1583e5f3` green; the nightly `ojs-ore` job of [44667578790](https://github.com/jardakotesovec/pkp-e2e/actions/runs/44667578790) 3/3 green at the same OJS tip and pkp-e2e `394e759a` (no `lines/ore/` change since), so no dispatch.
  - Carried findings: no regression confirmed on `main` today. U45 A18 retires on `main` today (pkp/pkp-lib#13591 at both tips); `ore` has no port of it (no DataCite port, crossref pointer unmoved), so `lines/ore/` keeps A18. Security: none routed.

- **2026-11-19 — Merge of the PR review of the `ore` port of pkp/pkp-lib#13789 (asked in the thread, VM s2: "merged"): pkp-lib#13841 as `4b60635195`, ojs#6101 as `df1583e5f3` (googleScholar `f92570ef41`), each the merge of the reviewed head on the old `ore` tip, trees equal. Baselines advanced (ojs, pkp-lib): no other `ore` commit since.**
  - The review: the same code as `main`'s merged review (`upstream-sync.md` 2026-11-19), no finding; the unedited `ore` suite red only on U20 S1 at the heads, intended.
  - At the merged `ore` tip, an `ore` dataset fleet from `main`'s dataset: `checks/sync/pkp-lib-13789/walk.js` gave the heads' entries exactly (14 fresh, 13 after `MODE=change`), every entry 200. Companion `13789-ore` (`lines/ore/` U20 spec and OJS test as `main`'s merged companion) fast-forwarded into pkp-e2e `main` after [44602872541](https://github.com/jardakotesovec/pkp-e2e/actions/runs/44602872541) at the merged `ore` tip, 3/3 green; `lines/ore/` U20 OJS2 retired with it.

- **2026-11-19 (daily session, VM s2) — ojs `ore` `37103b950c`, pkp-lib `ore` `5795cb49a3`, ui-library `ore` `b48195c3`: no commits since the 2026-11-18 baselines (`git ls-remote` against pkp). Baselines stay.**
  - Runs: pkp/ojs `ore` hook [44145502210](https://github.com/pkp/ojs/actions/runs/44145502210) at `37103b950c` green; the nightly `ojs-ore` job of [44451259836](https://github.com/jardakotesovec/pkp-e2e/actions/runs/44451259836) 3/3 green at the same OJS tip and pkp-e2e `821c48b5` (no `lines/ore/` change since), so no dispatch.
  - Carried findings: no regression confirmed on `main` today; pkp/pkp-lib#13593 and #13562 still have no `ore` port. Security: none routed.

- **2026-11-18 (daily session, VM s1) — ojs `ore` `4359df21be..37103b950c` (1, pointer bump); pkp-lib `ore` `9353b8232f..5795cb49a3` (1: `=main f74e5044c4`, uploader names include disabled users, same `git patch-id`); ui-library `ore` `b48195c3`: no commits. Read in full; baselines advanced.**
  - Runs: pkp/ojs `ore` hook [44145502210](https://github.com/pkp/ojs/actions/runs/44145502210) at `37103b950c` green; the nightly `ojs-ore` job of [44230290411](https://github.com/jardakotesovec/pkp-e2e/actions/runs/44230290411) 3/3 green at the same OJS tip and pkp-e2e `239e013ee5` (no `lines/ore/` change since), so no dispatch.
  - `5795cb49a3` → `main`'s read of today stands; `main` accommodated nothing for it, so nothing to carry.
  - Carried findings: no regression confirmed on `main` today. pkp/pkp-lib#13593 (merged on `main` today) has no `ore` port yet, asked in the thread.
  - Security: none routed.

- **2026-11-13 (merge step asked in the thread, VM s1) — pkp/pkp-lib#13803's `ore` port: pkp-lib `ore` `356d223ea0..1a48c2f5b9` (2: `71039b4cf5`, the branch commit of pkp/pkp-lib#13602 read this morning as its PR head `356d223ea0`, the same tree; `1a48c2f5b9`, pkp/pkp-lib#13809, ewhanson); ojs `ore` `9dffdeb147..27f8c99480` (1: pkp/ojs#6081, the pointer bump to `9ef8d877b6`, the PR head, the same tree as `1a48c2f5b9`); ui-library `3f904483` unchanged. Not PR-reviewed before the merge; it is `main`'s patch. Read in full; baselines advanced.**
  - pkp-lib `1a48c2f5b9` (`=main e9d749cb30`, pkp/pkp-lib#13804; same patch-id): `returnToDone` guarded by `DecisionWritePolicy` for `RETURN_TO_DONE` in place of `DecisionAllowedPolicy`. `main` filed the fault as U24 A15 and retired it the same day (`10b1c51b`); the ore copy of U24 never carried A15 (filed after the branch point), so nothing retires there: note m gains the `ore` fix sentence.
  - Carried: `main`'s `3340e905` (U24 S8 gains the assigned Section Editor's round trip; `WorkflowPage` `returnToWorkflow()`/`returnToDone()` return the POST) by `git apply --3way --directory=lines/ore`; `WorkflowPage.js` clean; conflicts resolved to ore's suite header (no A15 there), ore's empty Left-out Planned list (a version spec carries none), `main`'s S8 Given, and note s ore's text plus `main`'s 2026-11-13 seed sentence only. Lint (`lint:suite`, `lint-spec` and `--tests` on U24) clean.
  - Local, ore fleet at OJS `27f8c99480` (reset first): U24 13/13 green; control, S8 with `lib/pkp` at `71039b4cf5`: red at the Section Editor's "Return to Done" POST, 401 (pointer restored after).
  - Gate: pkp-e2e `main` `99055a1c` pushed, `node bin/ci.js dispatch --line ore --apps ojs --ojs-ref ore` run [43511544308](https://github.com/jardakotesovec/pkp-e2e/actions/runs/43511544308) at OJS `ore` `27f8c99480`: 3/3 green.
  - Regression none, security none.

- **2026-11-10 (merge step asked in the thread by bozana, VM s1, the ore worktree) — pkp-lib#12899's `ore` port: pkp-lib `ore` `5598f13905..6722bea1ed` (pkp/pkp-lib#13771, bozana, `5f40e69aa9`, merged 13:33 UTC), ojs `ore` `8e022b2591..aa4b02810f` (pkp/ojs#6058, the pointer bump to `5f40e69aa9`). Not PR-reviewed before the merge; it is `main`'s reviewed patch. Baselines advanced; pkp-e2e `ore` `6c860586..d351b5d0`.**
  - Merges: `5f40e69aa9` has the patch-id of `main`'s reviewed head `b11ae35cb6` (and of `main`'s merge `8888001f0a`), the same six files; the merge `6722bea1ed` has its tree. OJS `ore`'s `lib/pkp` is the PR head `5f40e69aa9`, the same tree as the pkp-lib `ore` tip. pkp/pkp-lib#13743 (#12520) still has no `ore` port, so that fault stays on `ore`.
  - Walked at the tip (OJS `aa4b02810f`, `lib/pkp` `5f40e69aa9`), with `main`'s kept scripts copied into the worktree for the run and removed after (`walk.js` with `WALK_DB=ojs_test_s5_ds1` for its one query): on a fresh dataset fleet (`.reports/pr12899o/`) `0a/b-c.12`, `0ab cde12`, `0abcil012`, `0213RCC28`, `0213ICC28` refused `400` by institutions, affiliations, funders and `rors`; `0213rcc28`, `05njb9z20` saved `200`; the author's affiliation put back. `migration.js` on a fresh campaign fleet (`.reports/pr12899om/`): the 16 upgrade-step cases as at `main`'s head.
  - Carried: U66 "ROR" row and f-a5, U41 fn d on pkp-e2e `ore` (`d351b5d0`, spec text only, lint clean; no test file changed, so no run owed). Regression none, security none.

- **2026-11-08 — PR review of pkp/pkp-lib#13715's ore port (asked in the thread, VM s0, the ore worktree): pkp/ui-library#1049 (taslangraham `i13715-ore`, `6ae3836b0c`, one commit on the ui-library `ore` tip `113f3fa269`) and pkp/ojs#6055 (`d2f82b8322`, the `lib/ui-library` bump only, on the OJS `ore` tip `fd1fb1521a`). No unreviewed tip commit carried. Companion `i13715-ore`. Not merged; baselines not advanced.**
  - `git range-diff`: `6ae3836b0c` `=` main's merged `8700ac5d1c` (ui-library#1042, merged 2026-11-08), which `=` the merged head `37897e4ce5`, which `=` the reviewed `ae8e084134` (`upstream-sync.md` 2026-11-04; rebased 2026-11-05, only the author line and the PR number differ). `main`'s verdict holds.
  - Walked on dataset fleet 1 (port 12361), freshly loaded per run: the U30 A5 `walk.js` (steps, neighbour) and `checks/sync/ui-library-1042/extra.js`. Base `fd1fb1521a`: the generic "Error" dialog for every refusal, with no field message. Head `d2f82b8322`, rebuilt: the field messages under "Subject", "Message" and the attachments, and no dialog. The not-ready round's dialog, the `locale` case's generic dialog and the full request's send are unchanged. The checkout was put back at `fd1fb1521a` and rebuilt.
  - Companion `i13715-ore` = `i13602-ore` (`42ecc5b2`) + main's kept check `0d09cc72` (`7382e35f`). It is stacked because pkp-e2e `ore` still reds U22 S4 and U26 S12 against ojs#6044, which is already in the OJS tip. The PR's own check [42507244427](https://github.com/pkp/ojs/actions/runs/42507244427) ran before the companion existed and is red only on those two tests.
  - CI [42510494304](https://github.com/jardakotesovec/pkp-e2e/actions/runs/42510494304) at `i13715-ore` with ojs `d2f82b8322`: 3/3 green. Security: none routed.
  - Later the same day (asked again in a thread, VM s2): ojs#6055 was force-pushed to `d09f1853e8` (18:55 UTC), the same tree (`025984d190`) and parent (`fd1fb1521a`) as `d2f82b8322`, only the committer date differs, so the review stands. ui-library#1049 still `6ae3836b0c`. The PR's own check [42512374205](https://github.com/pkp/ojs/actions/runs/42512374205) at `d09f1853e8` resolved the companion `i13715-ore`: 3/3 green.
  - Pointers: OJS `ore` pins `lib/pkp` `8b8767ae89` and `lib/ui-library` `1cfc58098b`, the pkp-lib#13748 and ui-library#1048 PR heads, on no branch; their squash commits `5598f13905` and `113f3fa269` (the `ore` tips) carry the same trees. ojs#6055 moves `lib/ui-library` off it; if ui-library#1049 is squashed, `6ae3836b0c` is again on no branch unless the pointer is moved to the squash before ojs#6055 merges (as ojs#6026 did on `main`, pointing at `8700ac5d1c`). `lib/pkp` needs a pointer bump to `5598f13905` either way.