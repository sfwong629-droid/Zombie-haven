#!/bin/bash
# usage: run.sh ROOT TOWN PLAYER ARM SEED DAYS
R=$1; T=$2; P=$3; A=$4; SD=$5; D=${6:-8}
case $P in normal) PROF="";; smart) PROF="AP.smart=true;";; esac
if [ "$A" = rally ] && [ "$SD" -gt 6 ]; then echo "drop $A $SD"; exit 0; fi
ARMJS=$(python3 /home/user/cr/arms.py "$A")
OUT=/home/user/cr/out/$T-$P-$A-$SD; [ -f $OUT/s$SD.jsonl ] && [ $(wc -l < $OUT/s$SD.jsonl) -ge $D ] && { echo skip $OUT; exit 0; }
rm -rf $OUT; mkdir -p $OUT
cd $R
ZROOT=$R START=tools/balance/towns_dec19/$T.json AP_INIT="()=>{ $PROF window.ZH_CROWD=$ARMJS; AP.finale=false; $(cat /home/user/cr/init.js); return 'arm $A'; }" timeout 2400 python3 /home/user/cr/runls.py tools/balance/long_study.py $SD $D 2300 $OUT > $OUT.log 2>&1
echo done $T $P $A $SD $(date +%H:%M)
