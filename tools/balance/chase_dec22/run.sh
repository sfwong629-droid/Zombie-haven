#!/bin/bash
# usage (from the repo root): tools/balance/chase_dec22/run.sh TOWN ARM SEED DAYS OUTDIR     ARM: new | old
OUT=$5/$1-$2-$3; [ -f $OUT/s$3.jsonl ] && [ $(wc -l < $OUT/s$3.jsonl) -ge $4 ] && exit 0
rm -rf $OUT; mkdir -p $OUT
START=assets/testtowns/$1.json AP_INIT="()=>{ window.__ARM='$2'; return $(sed '1,2d' tools/balance/chase_dec22/init.js); }" timeout 1500 ${PY:-python3} tools/balance/long_study.py $3 $4 1400 $OUT > $OUT.log 2>&1; echo "$1 $2 $3 done"
