# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|
| U29 | Settings › Workflow › Review › "Review Forms", a form's item window ("Create Item"), signed in as the journal (press) manager on a scratch context | A "Drop-down box" or "Radio buttons" item saves with no "Response Options": "Save" closes the window with "Your changes have been saved." and no warning, and the item reopens with "No Items" under "Response Options"; the reviewer then meets an empty drop-down or no radio button, and the review's XML exports fail (U27's incidental of 2026-11-27). "Checkboxes" read in the code only | 2026-11-27 | U27 claim check I27I on OJS and OMP main, two runs (I27I-7), kept script `shared/playwright/checks/U27/I27I/i27i.js` |
| U13 | An article's landing page with a Creative Commons licence (side column, "License"), as any reader, OJS 3.5 and `main` | Every reader's browser fetches the licence badge from `//i.creativecommons.org/l/<licence>/4.0/88x31.png`: the image is in core's licence texts (`lib/pkp/locale/en/submission.po:1990` and following, the same on `main`, 12 strings), so each page view contacts a third party, and where that host is unreachable the badge shows broken. Core otherwise ships its own assets ("Never use CDN for font/JS assets", pkp/pkp-lib#6478) | 2026-11-27 | A plugin review's drive on the sandbox (OJS 3.5.0.6), publication 1 with the CC BY 4.0 licence URL: 13 `GET http://i.creativecommons.org/l/by/4.0/88x31.png` refused by the drive's guard across the drive, under the Default theme and a child theme alike |

| U61 | Administration › "Delete Template Cache", after a theme plugin's "Upgrade" (Settings › Website › Plugins), OJS, OMP and OPS `main`, as the Site Administrator | Rule 11 says "nothing on the pages changes" after "OK"; after a theme upgrade it does: the public pages go from the replaced version's compiled styles to the new version's (U62 A16) | 2026-11-30 | U62 claim check I30B, two runs per app, kept script `shared/playwright/checks/U62/I30B/theme.js`; folded as U62 A16 (`.reports/U62/fold-log-i30b.md`) |
