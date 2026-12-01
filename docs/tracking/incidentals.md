# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|

| U04 ORCID integration | The site-level address `/index.php/index/en/orcid/verify` (typed, no journal in the path), signed out (default dataset, OJS/OMP/OPS `main`) | Answers 500 with an empty page on all three apps; by the code `OrcidHandler::verify()` reads `$request->getContext()->getName()` with no context (line 90), and `updateScope()` does the same (line 161, code only). The spec's register has no entry for it (A28 is the sibling on `orcid/about`) | 2026-12-01 | issue reporter ir1201i's walk for `docs/issues/U04-A28-orcid-about-site-level-blank-page.md`, `.reports/issues/ir1201i/`; kept script `shared/playwright/checks/issues/orcid-about-site-level-blank-page/walk.js` (its `about` reads only; the `verify` request was seen beside it) |
| U29 Review setup & review forms | Settings › Workflow › "Review" › "Review Forms", a form row's "Edit" pressed right after the form's window was closed with "Close", as `rvaca` (default dataset, OJS and OMP `main`) | A18 no longer shows for a person: with the page's own animations the window opens on every press of "Edit"; the dead press shows only when animations are cut (the kit and the suites), the link being disabled until `ModalHandler.modalClose`'s 300 ms clean-up (patterns.md pitfall 4g), which a person's 450 ms slide-out covers. Retire A18 as a test artefact; Rule 13's sentence and scenario 6's note go with it | 2026-12-01 | issue reporter ir1201m: `shared/playwright/checks/issues/review-form-edit-opens-every-other-time/walk.js` (`MODE=walk` person-paced with the page's animations, `MODE=footnote` the register's evidence), facts in `.reports/issues-ir1201m/ir1201m/a18-facts-{walk,footnote}-<app>.json` |
