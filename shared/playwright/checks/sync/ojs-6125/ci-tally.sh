#!/bin/bash
# For each ojs-main workflow run on main since a date: per job, Chrome version and TaskTemplates outcome.
out=/tmp/s2-tally/jobs.tsv; : > $out
for r in $(gh run list -R pkp/ojs --branch main --workflow ojs-main --limit 100 --created ">=2026-10-15" --json databaseId --jq '.[].databaseId' 2>/dev/null); do
  for j in $(gh run view -R pkp/ojs $r --json jobs --jq '.jobs[]|select(.name|test("test"))|.databaseId' 2>/dev/null); do
    log=$(gh run view -R pkp/ojs --job $j --log 2>/dev/null | sed 's/\x1b\[[0-9;]*m//g; s/\^\[\[[0-9;]*m//g')
    br=$(grep -m1 -oE "Browser: +[A-Za-z]+ [0-9]+" <<<"$log" | awk '{print $NF}')
    ran=$(grep -cE "Running: +TaskTemplates.cy.js" <<<"$log")
    lines=$(grep -oE "TaskTemplates.cy.js:[0-9]+:[0-9]+\)" <<<"$log" | grep -vE ":38:|:2[0-9]:|:4[0-9]:" | sort -u | tr '\n' ' ')
    res=$(grep -A40 -E "Running: +TaskTemplates.cy.js" <<<"$log" | grep -m2 -oE "[0-9]+ (passing|failing)" | tr '\n' ' ')
    date=$(grep -m1 -oE "20[0-9]{2}-[0-9]{2}-[0-9]{2}" <<<"$log")
    printf "%s\t%s\t%s\tchrome=%s\tran=%s\t%s\t%s\n" "$date" "$r" "$j" "$br" "$ran" "$res" "$lines" >> $out
  done
done
echo done
