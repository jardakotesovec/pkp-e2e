# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|

| U29 Review setup & review forms | Settings › Workflow › "Review" › "Review Forms", a form row's "Edit" pressed right after the form's window was closed with "Close", as `rvaca` (default dataset, OJS and OMP `main`) | A18 no longer shows for a person: with the page's own animations the window opens on every press of "Edit"; the dead press shows only when animations are cut (the kit and the suites), the link being disabled until `ModalHandler.modalClose`'s 300 ms clean-up (patterns.md pitfall 4g), which a person's 450 ms slide-out covers. Retire A18 as a test artefact; Rule 13's sentence and scenario 6's note go with it | 2026-12-01 | issue reporter ir1201m: `shared/playwright/checks/issues/review-form-edit-opens-every-other-time/walk.js` (`MODE=walk` person-paced with the page's animations, `MODE=footnote` the register's evidence), facts in `.reports/issues-ir1201m/ir1201m/a18-facts-{walk,footnote}-<app>.json` |
