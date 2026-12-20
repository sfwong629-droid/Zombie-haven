#!/bin/bash
# tools/balance/sweep_run.sh JOBS.json OUT_DIR [WORKERS]: sh_sweep.js on WORKERS cores at once (default 4); env ZH_TUNE passes through
J=$1; O=$2; N=${3:-4}; mkdir -p $O; D=$(dirname "$0")
for i in $(seq 0 $((N-1))); do node $D/${SWEEP:-sh_sweep.js} $J $O/part$i.jsonl $i $N > $O/log$i.txt 2>&1 & done; wait; cat $O/part*.jsonl > $O/all.jsonl; wc -l $O/all.jsonl
