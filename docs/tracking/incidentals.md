# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|

| U04 | `/index.php/<context>/orcid/about` (the ORCID "about" page), signed out, OJS, OMP and OPS `main` | The sentence "we display the ORCID iD icon" shows an image fetched from `https://info.orcid.org/wp-content/uploads/2020/12/ORCIDiD_icon16x16.png` (string `orcid.about.display`, `lib/pkp/locale/en/user.po:804`; 3.5 `:801`, code only), so every reader's browser contacts a third party and the icon shows broken where that host is unreachable | 2026-11-30 | U40 claim check I30C (two runs per app, `facts.thirdParty`: 200 from info.orcid.org), kept script `shared/playwright/checks/U40/I30C/i30c.js` |
