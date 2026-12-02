#!/usr/bin/env bash
# Kept check of the PR review of pkp/pkp-lib#13912: drive.php on a freshly reset dataset fleet (fleet-prep
# --feature pr13912 --dataset), then validate.php (Crossref's 5.4.0 schema, of the pkp-lib-13807 kit) on every file.
# Usage (from the repo root): shared/playwright/checks/sync/pkp-lib-13912/run.sh <ojs|ops> <label>
# Output: .reports/pr13912/<label>-<app>.json (the cases) and <label>-<app>-valid.json (per file).
set -e
app=$1; label=$2
K=$(cd "$(dirname "$0")" && pwd); R=$(pwd); out=$R/.reports/pr13912
mkdir -p "$out"
npm run --silent reset:$app -- --dataset > "$out/reset-$label-$app.log" 2>&1
(cd checkouts/$app && PKP_CONFIG_FILE=$PWD/config.test.ds1.inc.php php "$K/drive.php" "$PWD" publicknowledge "$out/$label-$app" > "$out/$label-$app.json")
for f in "$out/$label-$app"/*.xml; do
  printf '%s %s\n' "$(basename "$f" .xml)" "$(php "$K/../pkp-lib-13807/validate.php" "$f")"
done > "$out/$label-$app-valid.json"
cat "$out/$label-$app-valid.json" | sed -E 's/"schema":"[^"]*",//'
