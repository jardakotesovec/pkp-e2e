#!/bin/bash
# verify-app-prs.sh — rebuild each app PR's js/pkp.min.js from its own tree and compare
R=$(cd "$(dirname "$0")/../../../../.." && pwd); O=${OUT:-/tmp/pkp-lib-13934-vapp}; mkdir -p $O
JAVA=${JAVA:-$(ls -d $R/checkouts/runtimes/jre-dl/*/bin 2>/dev/null)/java}
declare -A LIBPR=([main]=13934 [ore]=13935 [stable-3_5_0]=13936 [stable-3_4_0]=13937 [stable-3_3_0]=13938)
declare -A DIR=([main]="" [ore]=ore/ [stable-3_5_0]=stable-3_5_0/ [stable-3_4_0]=stable-3_4_0/ [stable-3_3_0]=stable-3_3_0/)
for spec in ${SPECS:-ojs:6151:main ojs:6155:ore ojs:6152:stable-3_5_0 ojs:6153:stable-3_4_0 ojs:6154:stable-3_3_0 omp:2605:main omp:2606:stable-3_5_0 omp:2607:stable-3_4_0 omp:2608:stable-3_3_0 ops:1540:main ops:1541:stable-3_5_0 ops:1542:stable-3_4_0 ops:1543:stable-3_3_0}; do
  IFS=: read a n l <<< "$spec"; C=$R/checkouts/${DIR[$l]}$a; [ -d $C ] || C=$R/checkouts/${DIR[$l]}ojs
  p=${LIBPR[$l]}; T=$O/$a-$l; rm -rf $T; mkdir -p $T/lib/pkp
  git -C $C fetch -q https://github.com/pkp/$a pull/$n/head 2>/dev/null; H=$(git -C $C rev-parse FETCH_HEAD)
  BASE=$(git -C $C merge-base $H $(git -C $C rev-parse FETCH_HEAD^))
  PTR=$(git -C $C ls-tree $H lib/pkp | awk '{print $3}')
  git -C $C/lib/pkp fetch -q origin pull/$p/head 2>/dev/null; PRH=$(git -C $C/lib/pkp rev-parse FETCH_HEAD)
  git -C $C/lib/pkp cat-file -e $PTR 2>/dev/null || git -C $C/lib/pkp fetch -q origin $PTR 2>/dev/null
  # pointer + the PR's own commit(s) (those on PRH not on its base branch)
  W=$O/wt-$a-$l; rm -rf $W; git -C $C/lib/pkp worktree remove --force $W 2>/dev/null
  git -C $C/lib/pkp worktree add -q --detach $W $PTR 2>/dev/null
  PRC=$(git -C $C/lib/pkp log --format=%H --grep='13933' $PTR..$PRH | tac)
  (cd $W && for c in $PRC; do git -c user.name=x -c user.email=x@x cherry-pick $c >/dev/null 2>&1 || { echo "PICK FAIL $c"; git cherry-pick --abort; }; done)
  git -C $C archive $H js registry | tar -x -C $T
  git -C $W archive HEAD js tools | tar -x -C $T/lib/pkp
  JAR=$C/node_modules/google-closure-compiler-java/compiler.jar
  (cd $T && FILES=$(sed -n '/^[^#]/p' registry/minifiedScripts.txt | tr '\n' ' ' | sed -E 's/ $//;s/(^| )/ --js /g') && \
   $JAVA -jar $JAR --language_in=ECMASCRIPT5 --jscomp_off checkTypes --warning_level DEFAULT $FILES \
     --externs lib/pkp/tools/closure-externs.js --externs lib/pkp/tools/closure-externs-check-only.js --externs lib/pkp/tools/jquery-externs.js \
     --js_output_file $O/$a-$l.rebuilt.min.js 2>&1 | grep -v '^$' | tail -2)
  git -C $C show $H:js/pkp.min.js > $O/$a-$l.pr.min.js
  if cmp -s $O/$a-$l.pr.min.js $O/$a-$l.rebuilt.min.js; then v=IDENTICAL; else v="DIFFERS($(diff <(tr ';' '\n' < $O/$a-$l.pr.min.js) <(tr ';' '\n' < $O/$a-$l.rebuilt.min.js) | grep -c '^[<>]') stmt lines)"; fi
  echo "$a#$n $l head=${H:0:10} ptr=${PTR:0:10} libpr=${PRH:0:10} picked=$(echo $PRC | wc -w) newHook=$(grep -c DOMParser $O/$a-$l.pr.min.js) normalize=$(grep -c 'data&#45;mce' $O/$a-$l.pr.min.js) -> $v"
  git -C $C/lib/pkp worktree remove --force $W
done
echo VERIFY-DONE
