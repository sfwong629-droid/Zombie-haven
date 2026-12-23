#!/bin/bash
# usage (from the repo root): tools/balance/gates_dec23/run.sh TOWN ARM SEED DAYS OUTDIR     ARM: new | old
O=$5/$1-$2-$3; [ -f $O/s$3.jsonl ] && [ $(wc -l < $O/s$3.jsonl) -ge $4 ] && exit 0; rm -rf $O; mkdir -p $O
START=assets/testtowns/$1.json AP_INIT="()=>{ return $(sed '1d' tools/balance/gates_dec23/init.js | sed "s/ARM/$2/g"); }" timeout 1500 ${PY:-python3} tools/balance/long_study.py $3 $4 1400 $O > $O.log 2>&1; echo "$1 $2 $3 done"
