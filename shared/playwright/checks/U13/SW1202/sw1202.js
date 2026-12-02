// U13 drift sweep SW1202 (housekeeping 2026-12-02): the entry script. The sweep judged every checklist line of
// docs/specs/U13-article-landing-page-and-reading.md against the kept checks' reruns (K1–K5, I05, I28, H09, I27B)
// and the filed reports' walks, and drove fresh what those outputs did not settle. Each fresh drive is one part
// script beside this one; PART names it (each part seeds its own scratch contexts on the campaign fleets and
// signs in from the roster; record()/shot()/outFile() names carry the part's prefix and PROBE_RUN):
//
//   PART=landing   landing.js   Actors, the landing page's parts, Rules 2–9, 14, 21, side effects (no email)
//   PART=readers   readers.js   the PDF and HTML reader pages, Rule 1, Rules 10–13, Settings 1–3 and 11
//   PART=cite      cite.js      "How to Cite", the "Citation Style Language" window, Rules 15–16, Settings 4–5
//   PART=blocks    blocks.js    the chart, "References", Publication Facts, recommendations, Rules 17–20, 23
//   PART=summary   summary.js   the article summary, Rule 22, Settings 10, the relation notice
//   PART=scenarios scenarios.js the scenario bullets no suite or kept output settled (scenario 4's Author "View")
//
// A part that has nothing to drive on a later build is absent; its file's own header names its phases (PHASES=)
// and any state file it reads (through outFile(), on both sides). Run each part twice, r1 and r2:
//
//   bin/app-lock.sh shared ojs,omp,ops -- env PART=landing PROBE_RUN=r1 PROBE_FEATURE=U13 PROBE_AGENT=ccsw1202 \
//       node bin/probe.js all shared/playwright/checks/U13/SW1202/sw1202.js
//
// Outputs: .reports/U13/ccsw1202/. No assertions: the scripts record, the reader judges.
const path = require('path');
const fs = require('fs');

const part = process.env.PART;
const file = part && path.join(__dirname, `${part}.js`);
if (!file || !fs.existsSync(file)) {
    const parts = fs.readdirSync(__dirname).filter((f) => f.endsWith('.js') && f !== 'sw1202.js').map((f) => f.replace(/\.js$/, ''));
    console.error(`sw1202: set PART to one of: ${parts.join(', ') || '(none written yet)'}`);
    process.exit(2);
}
require(file);
