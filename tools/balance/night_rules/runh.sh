#!/bin/bash
# usage: runh.sh TOWN PLAYER ARM SEED DAYS   (horde study, 20 Dec; fighters as today: night rules and size-up off)
cd /home/user/adb
T=$1; P=$2; A=$3; SD=$4; D=${5:-8}
case $P in normal) PROF="";; smart) PROF="AP.smart=true;";; esac
case $A in
  base) H="null";;
  cap) H="{cap:.6}";;
  aggro) H="{aggro:.5}";;
  waves) H="{waves:700}";;
  station) H="{station:1}";;
  capX) H="{cap:.3}";;
  aggroX) H="{aggro:.2}";;
  combo) H="{station:1,aggro:.5,waves:700}";;
esac
FL="window.ZH_NIGHT={hold:0,lone:0,fall:0,scav:0,size:0};window.ZH_CROWD_N=999;window.ZH_HORDE=$H;"
OUT=/home/user/nr/hz/$T-$P-$A-$SD; mkdir -p $OUT; rm -f $OUT/*
ZROOT=/home/user/frozen3 START=tools/balance/towns_dec19/$T.json AP_INIT="()=>{ $PROF $FL AP.finale=false; $(cat /home/user/nr/init.js); return 'arm $A'; }" timeout 3000 python3 /tmp/runls.py tools/balance/long_study.py $SD $D 2900 $OUT > $OUT.log 2>&1
echo done $T $P $A $SD
