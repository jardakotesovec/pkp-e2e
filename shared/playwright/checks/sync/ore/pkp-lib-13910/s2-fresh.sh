#!/usr/bin/env bash
# Kept check for pkp/pkp-lib#13910 (the `ore` port of pkp/pkp-lib#13593), rr1201ore S2.
#
# What it shows. On a fresh OJS `ore` install (install.xml creates
# review_round_author_responses.date_confirmed and date_reverted), the by-hand command the
# issue gives ORE,
#   php lib/pkp/tools/migration.php "PKP\migration\upgrade\v3_6_0\I13593_AddDateConfirmedAndDateRevertedToReviewRoundAuthorResponses" up
# is not guarded: it tries to add the columns again. Also records, for contrast, the same
# command for the branch's guarded I13530_ migration (doi_id already absent on a fresh install).
#
# How to run (no server, no fleet: a scratch database and files dir of its own, dropped at the end
# unless --keep):
#   PKP_E2E_LINE=ore bash shared/playwright/checks/sync/ore/pkp-lib-13910/s2-fresh.sh [--keep]
# It derives its config from the ore line's dataset fleet 2 config (checkouts/ore/ojs/config.test.ds2.inc.php,
# written by `fleet-prep --dataset 2`), with its own DB ojs_test_s1_ore_fresh13910, files dir, public
# dir and cache. Output: .reports/sync/rr1201ore/s2-fresh.log.
#
# When it reads fixed: the I13593_ `up` line reads exit=0 with no ERROR, and the columns and any
# existing date_confirmed values are unchanged (a `hasColumn` guard, as I13530_ has).
set -u
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../../../../../.." && pwd)
root=$repo/checkouts/ore/ojs
src=$root/config.test.ds2.inc.php
db=ojs_test_s1_ore_fresh13910
work=$repo/.reports/sync/rr1201ore/work
out=$repo/.reports/sync/rr1201ore/s2-fresh.log
files=$repo/checkouts/ore/files/ojs-test-fresh13910
cfg=$work/config.fresh13910.inc.php
mkdir -p "$work" "$files" "$root/public-fresh13910"
export PGPASSWORD=e2e
q() { psql -h 127.0.0.1 -U e2e -d "$db" -Atc "$1"; }
[ -r "$src" ] || { echo "no $src: run fleet-prep --dataset 2 on the ore line first" >&2; exit 1; }
sed -e "s#^name = .*#name = $db#" \
    -e "s#^path = .*opcache-ds2#path = $root/cache/opcache-fresh13910#" \
    -e "s#^files_dir = .*#files_dir = $files#" \
    -e "s#^public_files_dir = .*#public_files_dir = public-fresh13910#" \
    -e "s#^installed = On#installed = Off#" "$src" > "$cfg"
M13593='PKP\migration\upgrade\v3_6_0\I13593_AddDateConfirmedAndDateRevertedToReviewRoundAuthorResponses'
M13530='PKP\migration\upgrade\v3_6_0\I13530_RemoveDoiIdFromReviewRoundAuthorResponses'
cols() { q "select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_name='review_round_author_responses'"; }
run() { (cd "$root" && PKP_CONFIG_FILE="$cfg" php lib/pkp/tools/migration.php "$1" "$2" 2>&1); }
{
  echo "# $(date -u +%FT%TZ) ojs ore $(git -C "$root" rev-parse --short=10 HEAD) lib/pkp $(git -C "$root/lib/pkp" rev-parse --short=10 HEAD)"
  psql -h 127.0.0.1 -U e2e -d postgres -Atqc "drop database if exists $db" && psql -h 127.0.0.1 -U e2e -d postgres -Atqc "create database $db"
  echo "== fresh install (tools/installTest.php)"
  (cd "$root" && PKP_CONFIG_FILE="$cfg" php tools/installTest.php 2>&1 | tail -3)
  sed -i "s#^installed = Off#installed = On#" "$cfg"
  echo "version: $(q "select major||'.'||minor||'.'||revision||'.'||build from versions where current=1 and product_type='core'")"
  echo "columns: $(cols)"
  echo "== a response row, unconfirmed (so a stamping would show): the install holds no journal, so a"
  echo "   bare journal row, submission and review round carry it"
  jid=$(q "insert into journals (path, seq, primary_locale, enabled) values ('fresh13910', 1, 'en', 1) returning journal_id" | head -1)
  sub=$(q "insert into submissions (context_id, date_last_activity, date_submitted, last_modified, stage_id, status, submission_progress) values ($jid, now(), now(), now(), 3, 1, '') returning submission_id" | head -1)
  rr=$(q "insert into review_rounds (submission_id, stage_id, round, status) values ($sub, 3, 1, 4) returning review_round_id" | head -1)
  q "insert into review_round_author_responses (review_round_id, user_id, created_at, updated_at) values ($rr, 1, now(), now())" >/dev/null
  echo "rows before: $(q "select string_agg(response_id||':'||coalesce(date_confirmed::text,'null'), ',') from review_round_author_responses")"
  echo "== I13593_ up (the issue's by-hand command)"
  o=$(run "$M13593" up); rc=$?
  echo "exit=$rc"; echo "$o" | head -8 | cut -c1-600
  echo "columns after: $(cols)"
  echo "rows after: $(q "select string_agg(response_id||':'||coalesce(date_confirmed::text,'null'), ',') from review_round_author_responses")"
  echo "== contrast: I13530_ up (guarded with hasColumn('doi_id'))"
  o=$(run "$M13530" up); rc=$?
  echo "exit=$rc"; echo "$o" | head -4 | cut -c1-400
} > "$out" 2>&1
cat "$out"
if [ "${1:-}" != --keep ]; then
  psql -h 127.0.0.1 -U e2e -d postgres -Atqc "drop database if exists $db"
  rm -rf "$files" "$root/public-fresh13910" "$root/cache/opcache-fresh13910" "$cfg"
fi
