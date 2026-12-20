#!/bin/bash
# run1.sh TOWN(L3|L9|L15|fresh) PLAYER(idle|normal|smart) SEED DAYS OUTDIR 'BALJSON'
cd /home/user/zombie-haven
T=$1; P=$2; SD=$3; N=$4; OUT=$5; BAL=${6:-{\}}
case $P in idle) PROF="AP.off=new Set(['all']);";; normal) PROF="";; smart) PROF="AP.smart=true;";; esac
INIT=$(cat tools/balance/towns_dec19/apinit_base.js)
mkdir -p $OUT
if [ "$T" != fresh ]; then export START=tools/balance/towns_dec19/$T.json; fi
AP_INIT="()=>{ window.ZH_BAL=Object.assign(window.ZH_BAL||{},$BAL); $PROF AP.welcome=${WELCOME:-false}; AP.finale=false; const r=($INIT)(); (function(){let v=ZH.S.wood||0;window.__wi=0;window.__wo=0;Object.defineProperty(ZH.S,'wood',{get(){return v},set(n){const d=n-v;if(d>0)__wi+=d;else __wo-=d;v=n},configurable:true,enumerable:true});const oe=AP.extra;AP.extra=()=>{const o=oe?oe():{};o.wi=Math.round(__wi);o.wo=Math.round(__wo);__wi=0;__wo=0;return o;}})(); return r; }" timeout 3000 python3 tools/balance/long_study.py $SD $N 2900 $OUT/$T-$P-$SD > $OUT/$T-$P-$SD.log 2>&1
