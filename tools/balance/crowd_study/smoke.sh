#!/bin/bash
A=$1; ARMJS=$(python3 /home/user/cr/arms.py "$A"); OUT=/home/user/cr/smoke/$A; rm -rf $OUT; mkdir -p $OUT; cd /home/user/frozen_crowd
ZROOT=/home/user/frozen_crowd START=tools/balance/towns_dec19/L9.json AP_INIT="()=>{ window.ZH_CROWD=$ARMJS; AP.finale=false; $(cat /home/user/cr/init.js); return 'arm $A'; }" timeout 1200 python3 /home/user/cr/runls.py tools/balance/long_study.py 1 2 1100 $OUT > $OUT.log 2>&1
echo smoke $A
