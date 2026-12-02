#!/bin/bash
# buildmin.sh <app dir> <out file> — buildjs.sh's minify pass, output elsewhere
set -u
APP=$1; OUT=$2
R=$(cd "$(dirname "$0")/../../../../.." && pwd)
JAVA=${JAVA:-$(ls -d $R/checkouts/runtimes/jre-dl/*/bin 2>/dev/null)/java}
JAR=$APP/node_modules/google-closure-compiler-java/compiler.jar
[ -e $JAR ] || JAR=$R/checkouts/ojs/node_modules/google-closure-compiler-java/compiler.jar
cd $APP
FILES=$(sed -n '/^[^#]/p' registry/minifiedScripts.txt | tr '\n' ' ' | sed -E 's/ $//;s/(^| )/ --js /g')
$JAVA -jar $JAR --language_in=ECMASCRIPT5 --jscomp_off checkTypes --warning_level DEFAULT $FILES \
  --externs lib/pkp/tools/closure-externs.js --externs lib/pkp/tools/closure-externs-check-only.js --externs lib/pkp/tools/jquery-externs.js \
  --js_output_file "$OUT" 2>&1 | grep -v '^$' | tail -5
