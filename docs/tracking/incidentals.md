# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|
| U13 | An article's landing page with a Creative Commons licence (side column, "License"), as any reader, OJS 3.5 and `main` | Every reader's browser fetches the licence badge from `//i.creativecommons.org/l/<licence>/4.0/88x31.png`: the image is in core's licence texts (`lib/pkp/locale/en/submission.po:1990` and following, the same on `main`, 12 strings), so each page view contacts a third party, and where that host is unreachable the badge shows broken. Core otherwise ships its own assets ("Never use CDN for font/JS assets", pkp/pkp-lib#6478) | 2026-11-27 | A plugin review's drive on the sandbox (OJS 3.5.0.6), publication 1 with the CC BY 4.0 licence URL: 13 `GET http://i.creativecommons.org/l/by/4.0/88x31.png` refused by the drive's guard across the drive, under the Default theme and a child theme alike |

| U61 | Administration › "Delete Template Cache", after a theme plugin's "Upgrade" (Settings › Website › Plugins), OJS, OMP and OPS `main`, as the Site Administrator | Rule 11 says "nothing on the pages changes" after "OK"; after a theme upgrade it does: the public pages go from the replaced version's compiled styles to the new version's (U62 A16) | 2026-11-30 | U62 claim check I30B, two runs per app, kept script `shared/playwright/checks/U62/I30B/theme.js`; folded as U62 A16 (`.reports/U62/fold-log-i30b.md`) |
| U04 | `/index.php/<context>/orcid/about` (the ORCID "about" page), signed out, OJS, OMP and OPS `main` | The sentence "we display the ORCID iD icon" shows an image fetched from `https://info.orcid.org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png` (string `orcid.about.display`, `lib/pkp/locale/en/user.po:804`; 3.5 `:801`, code only), so every reader's browser contacts a third party and the icon shows broken where that host is unreachable | 2026-11-30 | U40 claim check I30C (two runs per app, `facts.thirdParty`: 200 from info.orcid.org), kept script `shared/playwright/checks/U40/I30C/i30c.js` |
