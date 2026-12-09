#!/bin/bash
# build_driver.sh [OUT_DIR] : the Delivery Driver's previews from scratch (nothing goes into the game): opens up the game's Walker
# (unmeshopt.mjs), re-dresses it and builds the trolley (driver_model.py), then renders the turnaround and the two moves (zmove_driver.py).
# Writes driver_turnaround.png, driver_walk_sheet.png, driver_walk.mp4, driver_ram_sheet.png, driver_ram.mp4 and the two clips' JSON
# into OUT_DIR (default: previews/driver beside this script). Needs node, python3 with bpy and PIL, ffmpeg. About five minutes (no GPU).
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="${1:-$HERE/previews/driver}"; T="$(mktemp -d)"; mkdir -p "$OUT"
node "$HERE/unmeshopt.mjs" "$HERE/../../../assets/characters/ai3d_v2/zombie_walker.glb" "$T/walker.raw.glb"
python3 "$HERE/driver_model.py" -- "$T/walker.raw.glb" "$T/zombie_driver.raw.glb" 2>&1 | grep '^DRIVER'
python3 "$HERE/zmove_driver.py" -- "$T/zombie_driver.raw.glb" turn "$OUT/driver_turnaround.png" 2>&1 | grep '^DRIVER'
for m in walk ram; do ( PREVIEW="$OUT" python3 "$HERE/zmove_driver.py" -- "$T/zombie_driver.raw.glb" $m "$OUT/driver_$m.json" 2>&1 | grep '^DRIVER' ) & done; wait
rm -rf "$T"; ls -la "$OUT"
