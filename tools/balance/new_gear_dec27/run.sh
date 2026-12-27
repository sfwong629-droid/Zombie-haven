#!/bin/bash
# run.sh: the whole table in results.md, about a minute on four cores
cd "$(dirname "$0")"; bash copy.sh; T=$(mktemp -d); export T
C1='spear=spear/leather,shield3=shield/leather,shield1=shield+spear+spear/leather,scythe=scythe/leather,exting3=exting/leather,exting1=exting+spear+spear/leather'
C2='bat=bat/leather,axe=axe/leather,katana=katana/leather,biker=spear/biker,thorns=spear/thorns,riot=spear/riot'
export NODE_PATH=$(npm root -g); 
printf '%s\n' "L5|$C1" "L5|$C2" "L9|$C1" "L9|$C2" "L12|$C1" "L12|$C2" "L15|$C1" "L15|$C2" | xargs -P4 -d'\n' -I{} bash -c 'IFS="|" read t c <<<"{}"; node arena.js $T/a_$t-${#c}.jsonl $t ${N:-14} "$c" 7'
for t in L5 L9 L12 L15; do cat $T/a_$t-*.jsonl > $T/x.jsonl; python3 tab.py $T/x.jsonl; done
