// PR review of pkp/pkp-lib#12681 (pkp-lib#13832 on main, #13833 on stable-3_5_0; ojs#6096,
// #6097): the screen-reader-only copy of a statistics page's chart, a `table.-screenReader`
// in an `.sr-only` box, loses `role="region"` and `aria-live="polite"`, so that a screen
// reader finds it as a table (its table navigation, "T") and no longer reads it out again
// when Views/Files or Daily/Monthly is switched.
//
// Per statistics page of the app (Articles/Preprints/Monographs, the journal's, OJS Issues),
// as admin:
//   t1  the copy's attributes and the ARIA role and name the browser gives it; the
//       accessibility tree of the `.sr-only` box (a table with its caption, its header row)
//   t2  any `aria-live` region still around the copy (its ancestors); the chart's own
//       `aria-hidden`
//   t3  "Monthly" (or "Files"): the copy's caption and first row after the switch
//
// Reset first:  npm run fleet-prep -- --feature rev12681 --dataset 2 --reset --apps ojs,omp,ops
// Run (main):   PROBE_FEATURE=rev12681 PROBE_RUN=pr node bin/probe.js ops shared/playwright/checks/sync/pkp-lib-13832/table.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 in front of both, feature rev12681-3_5.
// Before:       the same with lib/pkp at the branch's pointer, PROBE_RUN=tip.
const { forEachApp, launch, signIn } = require("../../../probe");
const { StatsPage } = require("../../../pages/UsageStatsPages");

forEachApp(async (app) => {
  const run = process.env.PROBE_RUN || "run";
  const kinds =
    app.name === "ojs"
      ? ["articles", "journal", "issues"]
      : ["articles", "journal"];
  const { page, close } = await launch(app);
  const fact = (kind, k, v) =>
    console.log(
      `[t] ${app.name} ${app.line || "main"} ${run} ${kind} ${k}: ${JSON.stringify(v)}`,
    );
  try {
    await signIn(page, "admin");
    for (const kind of kinds) {
      const stats = new StatsPage(page, app.contextPath, kind);
      await stats.goto();
      const copy = page.locator("table.-screenReader").first();
      await copy.waitFor({ state: "attached" });
      fact(
        kind,
        "t1 attributes",
        await copy.evaluate((t) =>
          Object.fromEntries([...t.attributes].map((a) => [a.name, a.value])),
        ),
      );
      fact(
        kind,
        "t1 found as a table",
        await page
          .getByRole("table", { name: /interval|views|downloads/i })
          .count(),
      );
      fact(
        kind,
        "t1 found as a region",
        await page
          .locator("table.-screenReader")
          .and(page.getByRole("region"))
          .count(),
      );
      fact(
        kind,
        "t1 tree",
        (
          await page
            .locator("table.-screenReader")
            .first()
            .locator("..")
            .ariaSnapshot()
        )
          .split("\n")
          .slice(0, 8)
          .join(" | "),
      );
      fact(
        kind,
        "t2 live ancestors",
        await copy.evaluate((t) => {
          const out = [];
          for (let e = t; e; e = e.parentElement)
            if (e.hasAttribute("aria-live"))
              out.push(
                `${e.tagName.toLowerCase()}.${e.className} ${e.getAttribute("role") || ""} ${e.getAttribute("aria-live")}`,
              );
          return out;
        }),
      );
      fact(
        kind,
        "t2 chart aria-hidden",
        await page
          .locator(".pkpStats__graph canvas, .pkpStats__graph svg")
          .first()
          .evaluate(
            (c) =>
              c.closest("[aria-hidden]")?.getAttribute("aria-hidden") ?? null,
          )
          .catch(() => "no chart"),
      );
      const toggle = stats.chartButtons
        .filter({ hasText: /^\s*(Monthly|Files)\s*$/ })
        .first();
      if (await toggle.count()) {
        const label = (await toggle.innerText()).trim();
        if (await toggle.isDisabled()) {
          fact(kind, "t3 " + label, "disabled");
          continue;
        }
        const fetched = stats.timelineFetched().catch(() => null);
        await toggle.click();
        await fetched;
        fact(kind, "t3 after " + label, {
          caption: await copy
            .locator("caption")
            .first()
            .innerText()
            .catch(() => null),
          firstRow: await copy
            .locator("tbody tr")
            .first()
            .innerText()
            .catch(() => null),
          rows: await copy.locator("tbody tr").count(),
        });
      }
    }
  } finally {
    await close();
  }
});
