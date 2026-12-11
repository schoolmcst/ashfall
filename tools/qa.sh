#!/bin/bash
# Run the whole QA suite (game/test/qa_*.js), JOBS at a time, and print one table.
#   tools/qa.sh                 every qa_*.js test
#   tools/qa.sh modes guns      only qa_modes.js and qa_guns.js
#   QUICK=1 tools/qa.sh         shorter runs (fewer seconds per mode, fewer builds per gun, 2 minutes of monkey)
#   tools/qa.sh modes s_boot mp_allmodes   existing s_* / mp_* tests can be mixed in (they pass on NO ERRORS)
#   JOBS=2 tools/qa.sh          how many browsers at once (default 3; this container slows down a lot past 3)
# Logs go to game/test/qa_out/<name>.log; the table also goes to game/test/qa_out/report.txt.
# Exit code 0 only when every test printed "QA ALL OK" and the page had NO ERRORS.
cd "$(dirname "$0")/.." || exit 1
bash game/build.sh > /dev/null || { echo "BUILD FAILED"; exit 1; }
OUT=game/test/qa_out; mkdir -p "$OUT"
JOBS=${JOBS:-3}
if [ $# -gt 0 ]; then NAMES="$*"; else NAMES=$(ls game/test/qa_*.js | sed 's#.*/qa_##; s#\.js$##' | grep -v '^lib$'); NAMES="lint $(echo $NAMES | tr ' ' '\n' | grep -v '^lint$' | tr '\n' ' ')"; fi
if [ -n "$QUICK" ]; then export SIM=${SIM:-20} BUILDS=${BUILDS:-0} MIN=${MIN:-2} MAXB=${MAXB:-25} CASES=${CASES:-garbage,wrongtypes}; fi
export COMPACT=1
start=$(date +%s)
# a name like s_boot or mp_allmodes runs that existing test (s_* through run.js, mp_* on its own); it passes on NO ERRORS
run() { local n=$1 t0=$(date +%s); (cd game/test && case $n in lint) node qa_lint.js ;; mp_*) timeout ${QA_TIMEOUT:-3600} node $n.js ;; s_*) timeout ${QA_TIMEOUT:-3600} node run.js $n.js ;; *) timeout ${QA_TIMEOUT:-3600} node run.js qa_$n.js ;; esac > "../../$OUT/$n.log" 2>&1); echo "$n $(( $(date +%s) - t0 ))" > "$OUT/$n.time"; }
for n in $NAMES; do
  while [ "$(jobs -rp | wc -l)" -ge "$JOBS" ]; do sleep 2; done
  echo "running qa_$n ..."; run "$n" &
done
wait
{
  printf '%-10s %-6s %5s %5s %6s  %s\n' TEST RESULT OK FAIL SECS 'FIRST FAILURES'
  bad=0
  for n in $NAMES; do
    L="$OUT/$n.log"; ok=$(grep -c '^ok ' "$L"); fl=$(grep -c '^FAIL ' "$L"); secs=$(cut -d' ' -f2 "$OUT/$n.time" 2>/dev/null)
    if { grep -q 'QA ALL OK' "$L" || [[ $n == s_* || $n == mp_* ]]; } && grep -q '^NO ERRORS' "$L"; then res=PASS; else res=FAIL; bad=1; fi
    first=$(grep -m2 '^FAIL ' "$L" | cut -c6-90 | tr '\n' ';'); grep -q '^ERRORS' "$L" && first="$first page: $(grep -A1 '^ERRORS' "$L" | tail -1 | cut -c1-80)"
    printf '%-10s %-6s %5s %5s %6s  %s\n' "$n" "$res" "$ok" "$fl" "$secs" "$first"
  done
  echo "total $(( $(date +%s) - start )) s · logs in $OUT/"
} | tee "$OUT/report.txt"
exit $bad
