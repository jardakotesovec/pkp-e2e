# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|

| U43 Funding | Workflow › Publication › Funders, "Add Funder" panel, signed in as `dbarnes` (default dataset, OJS/OMP/OPS `main`), the ROR registry unreachable, a registry pick the install's copy lacks | Fields "Funder" says the error window "must be closed with "OK" before anything else"; a mouse press where the panel's "Save" sits, with the window open, closed the window and sent no funder request (on all three apps). Contradicts the Fields row's "must be closed with OK"; A3 already reworded | 2026-12-01 | issue reporter ir1201d's refresh walk of `docs/issues/U41-A5-registry-pick-saves-nameless.md`: `shared/playwright/checks/issues/registry-pick-saves-nameless/walk.js` with `COVERED_PRESS=1` |
| U04 ORCID integration | The site-level address `/index.php/index/en/orcid/verify` (typed, no journal in the path), signed out (default dataset, OJS/OMP/OPS `main`) | Answers 500 with an empty page on all three apps; by the code `OrcidHandler::verify()` reads `$request->getContext()->getName()` with no context (line 90), and `updateScope()` does the same (line 161, code only). The spec's register has no entry for it (A28 is the sibling on `orcid/about`) | 2026-12-01 | issue reporter ir1201i's walk for `docs/issues/U04-A28-orcid-about-site-level-blank-page.md`, `.reports/issues/ir1201i/`; kept script `shared/playwright/checks/issues/orcid-about-site-level-blank-page/walk.js` (its `about` reads only; the `verify` request was seen beside it) |
