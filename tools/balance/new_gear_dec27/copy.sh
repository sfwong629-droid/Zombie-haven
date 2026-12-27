#!/bin/bash
# copy.sh [DIR]: a private copy of the game with the eval hook the fights need; everything but js/game.js is linked
R=$(cd "$(dirname "$0")/../../.." && pwd); D=${1:-/tmp/zh-arena}; rm -rf "$D"; mkdir -p "$D/js"
for f in "$R"/*; do [ "$(basename "$f")" = js ] || ln -s "$f" "$D/"; done
for f in "$R"/js/*; do [ "$(basename "$f")" = game.js ] || ln -s "$f" "$D/js/"; done
sed 's/window\.ZH = {/window.ZHF = (c) => eval(c); window.ZH = {/' "$R/js/game.js" > "$D/js/game.js"
