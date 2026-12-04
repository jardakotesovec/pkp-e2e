#!/usr/bin/env bash
# PR review of pkp/pkp-lib#13831 (pkp-lib#13836, ui-library#1074, jatsTemplate#129, ojs#6122), OJS, `main`.
# Drives the issue's acceptance criteria against the public peer review API, signed out:
#   GET {journal}/api/v1/peerReviews/open/submissions/{id}/summary  (reviewStatus: what a listing or summary shows)
#   GET {journal}/api/v1/peerReviews/open/submissions/{id}          (reviewRounds: the round-by-round record)
# On PKP's default dataset (dataset fleet 1), submission 10 ("Condensing Water Availability Models…", review
# round 1 = review_round_id 8 on publication 11). Each case rebuilds that submission's review state in the database
# (rounds, assignments, versions, the journal's "Minimum Confirmed Reviews Required"), the fields the screens write:
#   accepted  = date_confirmed (the reviewer's "Accept")
#   submitted = date_completed
#   confirmed = considered 3 + date_considered (the editor's "Mark as Complete")
# All reviews are public (is_review_publicly_visible). Prints one block per case: the summary's reviewStatus and
# each round of the record (status, dates, reviewer names). No assertions; the expected values are in the review's file.
#
#   npm run fleet-prep -- --feature pr13831 --dataset 1 --reset --apps ojs
#   bash shared/playwright/checks/sync/pkp-lib-13836/ac.sh [case ...]
set -u
DB=${DB:-ojs_test_s2_ds1}
BASE=${BASE:-http://127.0.0.1:8661/index.php/publicknowledge/api/v1/peerReviews/open/submissions}
export PGPASSWORD=${PGPASSWORD:-e2e}
SUB=10; PUB=11; R1=8; STAGE=3
q() { psql -h 127.0.0.1 -U e2e "$DB" -At -v ON_ERROR_STOP=1 -c "$1"; }

# reviewer ids on the dataset: phudson 8, jjanssen 7, amccrae 9, agallego 10
reset() { # $1 = minimum reviews; $2 = version stage of publication 11 ('' = none)
  q "delete from review_assignments where submission_id=$SUB;
     delete from review_rounds where submission_id=$SUB and review_round_id<>$R1;
     delete from publication_settings where publication_id in (select publication_id from publications where submission_id=$SUB and publication_id<>$PUB);
     update submissions set current_publication_id=$PUB, status=3 where submission_id=$SUB;
     delete from publications where submission_id=$SUB and publication_id<>$PUB;
     update publications set status=3, date_published='2026-03-01', version_stage=$( [ -n "${2:-}" ] && echo "'$2'" || echo null ), version_major=1, version_minor=0 where publication_id=$PUB;
     update review_rounds set publication_id=$PUB, round=1 where review_round_id=$R1;
     update journal_settings set setting_value='$1' where setting_name='numReviewsPerSubmission' and journal_id=1;" >/dev/null
}
# ra <reviewer> <round id> <round no> <accepted|-> <submitted|-> <confirmed|-> [method 1|2|3, default 3 open]
ra() {
  local acc=null sub=null con=null considered=0
  [ "$4" != - ] && acc="'$4'"; [ "$5" != - ] && sub="'$5'"; [ "$6" != - ] && { con="'$6'"; considered=3; }
  q "insert into review_assignments (submission_id, reviewer_id, review_round_id, stage_id, round, review_method,
       date_assigned, date_notified, date_confirmed, date_completed, date_considered, considered,
       is_review_publicly_visible, reviewer_recommendation_id, date_due, date_response_due)
     values ($SUB, $1, $2, $STAGE, $3, ${7:-3}, '2026-03-02', '2026-03-02', $acc, $sub, $con, $considered,
       true, $( [ "$5" != - ] && echo 1 || echo null ), '2026-04-30', '2026-04-30')" >/dev/null
}
round() { # round <no> <publication id> -> prints the new review_round_id
  q "insert into review_rounds (submission_id, publication_id, stage_id, round, status) values ($SUB, $2, $STAGE, $1, 8) returning review_round_id" | head -1
}
version() { # version <stage> <published 0|1> -> prints the new publication id (a copy of publication 11)
  local id
  id=$(q "insert into publications (access_status, date_published, last_modified, primary_contact_id, section_id, seq, submission_id, status, version_stage, version_minor, version_major, created_at, source_publication_id)
          select access_status, $( [ "$2" = 1 ] && echo "'2026-06-01'" || echo null ), last_modified, primary_contact_id, section_id, seq, submission_id, $( [ "$2" = 1 ] && echo 3 || echo 1 ), '$1', 0, 2, created_at, publication_id from publications where publication_id=$PUB returning publication_id" | head -1)
  q "insert into publication_settings (publication_id, locale, setting_name, setting_value) select $id, locale, setting_name, setting_value from publication_settings where publication_id=$PUB" >/dev/null
  [ "$2" = 1 ] && q "update submissions set current_publication_id=$id where submission_id=$SUB" >/dev/null
  echo "$id"
}
show() {
  echo "  summary: $(curl -s "$BASE/$SUB/summary" | jq -c '.reviewStatus // .')"
  curl -s "$BASE/$SUB" | jq -c '(.reviewRounds // [])[] | {round: .roundNumber, roundId, status, dateInProgress, dateCompleted, reviewers: [.reviews[] | (.reviewerFullName // "anonymous")]}' | sed 's/^/  record: /'
  [ -z "$(curl -s "$BASE/$SUB" | jq -c '(.reviewRounds // [])[]')" ] && echo "  record: no rounds"
  true
}
case_() { echo "== $1: $2"; }

run() {
  case $1 in
  1)  case_ 1 "invited, nobody accepted (min 0)"; reset 0; ra 9 $R1 1 - - -; show ;;
  2)  case_ 2 "one accepted 03-05, nothing complete (min 0)"; reset 0; ra 9 $R1 1 2026-03-05 - -; show ;;
  3)  case_ 3 "min 2: two complete+confirmed (03-10, 03-12), a third accepted and outstanding"; reset 2
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-12 2026-03-12; ra 8 $R1 1 2026-03-06 - -; show ;;
  4a) case_ 4a "min 2: one complete+confirmed, one accepted outstanding"; reset 2
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 - -; show ;;
  4b) case_ 4b "min 3: two complete+confirmed, nothing outstanding (fewer than the minimum)"; reset 3
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-12 2026-03-12; show ;;
  5)  case_ 5 "min 2 met on 03-12, then another reviewer accepts on 03-20"; reset 2
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-12 2026-03-12; ra 7 $R1 1 2026-03-20 - -; show ;;
  6a) case_ 6a "min 0: one complete+confirmed, one submitted but not confirmed"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-12 -; show ;;
  6b) case_ 6b "min 0: both complete+confirmed"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-12 2026-03-14; show ;;
  7a) case_ 7a "round 1 complete; round 2 on the same published version, a reviewer accepted 04-02"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; r2=$(round 2 $PUB); ra 10 "$r2" 2 2026-04-02 - -; show ;;
  7b) case_ 7b "round 1 complete; round 2 opened, a reviewer invited, nobody accepted yet"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; r2=$(round 2 $PUB); ra 10 "$r2" 2 - - -; show ;;
  7c) case_ 7c "round 1 complete; round 2: one review confirmed, one accepted outstanding"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; r2=$(round 2 $PUB); ra 10 "$r2" 2 2026-04-02 2026-04-10 2026-04-10; ra 8 "$r2" 2 2026-04-02 - -; show ;;
  8a) case_ 8a "PMUR 1.0 published, round 1 complete; PMUR 2.0 created (unpublished) with round 2, no reviewer"; reset 0 PMUR
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; v2=$(version PMUR 0); round 2 "$v2" >/dev/null; show ;;
  8b) case_ 8b "as 8a, round 2: a reviewer accepted 04-02"; reset 0 PMUR
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; v2=$(version PMUR 0); r2=$(round 2 "$v2"); ra 10 "$r2" 2 2026-04-02 - -; show ;;
  8c) case_ 8c "as 8a, round 2's only review complete+confirmed 04-10, PMUR 2.0 still unpublished"; reset 0 PMUR
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; v2=$(version PMUR 0); r2=$(round 2 "$v2"); ra 10 "$r2" 2 2026-04-02 2026-04-10 2026-04-10; show ;;
  8d) case_ 8d "as 8c, PMUR 2.0 then published"; reset 0 PMUR
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; v2=$(version PMUR 1); r2=$(round 2 "$v2"); ra 10 "$r2" 2 2026-04-02 2026-04-10 2026-04-10; show ;;
  9a) case_ 9a "Version of Record published (no PMUR); one review confirmed, one accepted and never submitted"; reset 0 VoR
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 - -; show ;;
  9b) case_ 9b "PMUR 1.0 published with the same round, then VoR 2.0 published"; reset 0 PMUR
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 - -; version VoR 1 >/dev/null; show ;;
  10) case_ 10 "min 0: A submitted 03-10 confirmed 03-10; B submitted 03-08 but confirmed 03-15"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-08 2026-03-15; show ;;
  12) case_ 12 "names: open confirmed (amccrae), open submitted unconfirmed (agallego), anonymous confirmed (phudson)"; reset 0
      ra 9 $R1 1 2026-03-05 2026-03-10 2026-03-10; ra 10 $R1 1 2026-03-05 2026-03-11 -; ra 8 $R1 1 2026-03-05 2026-03-12 2026-03-12 2; show ;;
  esac
}
CASES=${*:-1 2 3 4a 4b 5 6a 6b 7a 7b 7c 8a 8b 8c 8d 9a 9b 10 12}
for c in $CASES; do run "$c"; done
