#!/usr/bin/env bash
# Kept check of the PR review of pkp/pkp-lib#13912: every dataset work's own abstract through the Crossref export
# (drive.php --sweep on a freshly reset dataset fleet), each file validated against Crossref 5.4.0, and per
# abstract its paragraph count and its text with the markup taken out (so base and head compare word for word).
# Usage (from the repo root): shared/playwright/checks/sync/pkp-lib-13912/sweep.sh <ojs|ops> <label>
# Output: .reports/pr13912/sweep-<label>-<app>/w<id>.xml and sweep-<label>-<app>.txt
app=$1; label=$2
K=$(cd "$(dirname "$0")" && pwd); R=$(pwd); out=$R/.reports/pr13912/sweep-$label-$app
mkdir -p "$out"
npm run --silent reset:$app -- --dataset > "$out.reset.log" 2>&1
(cd checkouts/$app && PKP_CONFIG_FILE=$PWD/config.test.ds1.inc.php php "$K/drive.php" "$PWD" publicknowledge "$out" --sweep > "$out.json")
for f in $(ls "$out"/w*.xml | sort -V); do
  v=$(php "$K/../pkp-lib-13807/validate.php" "$f" | python3 -I -c "import json,sys; d=json.load(sys.stdin); print(d['valid'], d['errors'][:2])")
  echo "== $(basename "$f" .xml) valid=$v"
  python3 -I -c "
import re,sys,html
x=open(sys.argv[1]).read()
for lang,a in re.findall(r'<jats:abstract[^>]*xml:lang=\"([^\"]*)\"[^>]*>(.*?)</jats:abstract>', x, re.S):
    print(lang, len(re.findall('<jats:p>', a)), '|', ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', a)).split()))
" "$f"
done > "$out.txt"
echo "valid: $(grep -c 'valid=True' "$out.txt"), invalid: $(grep -c 'valid=False' "$out.txt")"; grep "valid=False" "$out.txt"
