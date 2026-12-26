#!/bin/bash
# tools/qa/art_review.sh OUT [part ...]: every picture for a full art review of the game, side by side (26 Dec 2026). Changes nothing in the game.
# parts: models | map | places | screens | effects (default: all). Four jobs at a time. Sheets: OUT/sheets. What could not be pictured: grep MISSING OUT/log/*
cd "$(dirname "$0")/../.."; export ZH_NOSERVER=1; OUT=$(realpath -m "${1:-runs/art_review}"); shift; PARTS="${*:-models map places screens effects}"; mkdir -p "$OUT/log"
J=(); add() { J+=("$1|$2"); }
for p in $PARTS; do case $p in
  models) for s in buildings props,vehicles zombies people gear items; do add "$s" "node tools/qa/art_studio.js '$OUT' $s"; done ;;
  map) # every building on the real map beside two people: day, night, half built, burnt, wrecked; and the level 20 town
    add map_day "node tools/qa/bld_sheet.js '$OUT/map_day' all ok"; add map_night "HOUR=22 node tools/qa/bld_sheet.js '$OUT/map_night' all ok"
    for s in site burnt wrecked; do add "map_$s" "node tools/qa/bld_sheet.js '$OUT/map_$s' all $s"; done; add town20 "node tools/qa/look2_town.js 2" ;;
  places) for m in $(grep -oE "^  (clinic|prison|sh_[a-z]+|lab7|records|mast|plant_[a-z]+): *\{" src/game/19*-stronghold*.js | grep -oE "(clinic|prison|sh_[a-z]+|lab7|records|mast|plant_[a-z]+)" | sort -u); do add "place_$m" "NOUI=1 WIDE=2 node tools/qa/sh_art_pics.js '$OUT/strongholds' $m:start"; done
    for c in toll foundry quar helix hollow green; do add "camp_$c" "node tools/qa/camp_pics.js '$OUT/camps' $c $c::gate $c::hall"; done ;;
  screens) for t in 5 12 20; do add "menus_L$t" "node tools/qa/menu_shots.js $t 390x844 '$OUT/menus_L$t' '' 2"; done ;;
  effects) add fx_day "node tools/qa/art_effects.js '$OUT'"; add fx_night "node tools/qa/art_effects.js '$OUT' 23" ;;
esac; done
[ -n "$LIST" ] && { printf '%s\n' "${J[@]}"; exit; }
printf '%s\0' "${J[@]}" | OUT="$OUT" xargs -0 -P 4 -I{} bash -c 'j="$1"; n="${j%%|*}"; eval "${j#*|}" > "$OUT/log/$n.log" 2>&1 || echo "MISSING: stopped early" >> "$OUT/log/$n.log"; echo "done $n"' _ {}
python3 tools/qa/art_sheet.py "$OUT"; grep -h MISSING "$OUT"/log/*.log
