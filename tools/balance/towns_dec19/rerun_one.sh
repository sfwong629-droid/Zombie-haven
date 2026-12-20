#!/bin/bash
# job: town player arm
cd /home/user/adb
T=$1; P=$2; A=$3
case $P in idle) PROF="AP.off=new Set(['all']);";; normal) PROF="";; smart) PROF="AP.smart=true;";; esac
case $A in dir) INIT=$(cat tools/balance/towns_dec19/apinit_dir.js);; base) INIT=$(cat tools/balance/towns_dec19/apinit_base.js);; esac
OUT=/tmp/rr/$T-$P-$A
START=tools/balance/towns_dec19/$T.json AP_INIT="()=>{ $PROF AP.finale=false; return ($INIT)(); }" timeout 2400 tools/balance/long_study.py 11 20 2300 $OUT > $OUT.log 2>&1
