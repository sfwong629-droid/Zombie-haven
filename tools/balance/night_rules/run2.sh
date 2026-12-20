#!/bin/bash
# usage: run.sh TOWN PLAYER ARM SEED DAYS
cd /home/user/adb
T=$1; P=$2; A=$3; SD=$4; D=${5:-8}
case $P in normal) PROF="";; smart) PROF="AP.smart=true;";; esac
case $A in off) FL="window.ZH_NIGHT={hold:0,lone:0,fall:0,scav:0,size:0};window.ZH_CROWD_N=999;";; on) FL="window.ZH_NIGHT=null;window.ZH_CROWD_N=undefined;";; esac
OUT=/home/user/nr/out2/$T-$P-$A-$SD; mkdir -p $OUT
ZROOT=/home/user/frozen2 START=tools/balance/towns_dec19/$T.json AP_INIT="()=>{ $PROF $FL AP.finale=false; $(cat /home/user/nr/init.js); return 'arm $A'; }" timeout 3000 python3 /tmp/runls.py tools/balance/long_study.py $SD $D 2900 $OUT > $OUT.log 2>&1
echo done $T $P $A $SD
