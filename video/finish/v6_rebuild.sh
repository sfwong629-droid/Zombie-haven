#!/bin/sh
# V6, the cure ending (K4, Lie Down): rebuilds V6_the_cure_lie_down_phone.mp4 from the raw Luma clips.
# The same steps as video/finish/v6.py with finish_lib.finish(..., tv=False, static_tail=0, fade=(0.6,1.0))
# (both kept in the Project under zombie-haven/video/finish/), written out as plain ffmpeg so it runs without the library.
# Raw clips: branch video-raw, video/raw/ (see its LIST.md): V6a hF8hX0Ap, V6b YqqMCoSx, V6c take 2 1VT-FUjv.
# Use: sh video/finish/v6_rebuild.sh <folder with V6a.mp4 V6b.mp4 V6c.mp4> <output folder>
set -e
RAW="$1"; OUT="$2"; mkdir -p "$OUT"
FC='[0:v]trim=0:5.0,setpts=PTS-STARTPTS,fps=24,setsar=1[c0];[1:v]trim=0:5.0,setpts=PTS-STARTPTS,fps=24,setsar=1[c1];[2:v]trim=0:5.0,setpts=PTS-STARTPTS,fps=24,setsar=1[c2];[c0][c1][c2]concat=n=3:v=1[j];[j]fade=t=in:st=0:d=0.6,fade=t=out:st=14.0:d=1.0[fd];[fd]trim=duration=15.0,format=yuv420p[v]'
ffmpeg -v error -y -i "$RAW/V6a.mp4" -i "$RAW/V6b.mp4" -i "$RAW/V6c.mp4" -filter_complex "$FC" -map '[v]' -r 24 -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart "$OUT/V6_the_cure_lie_down_master.mp4"
ffmpeg -v error -y -i "$OUT/V6_the_cure_lie_down_master.mp4" -c:v libx264 -crf 25 -maxrate 1500k -bufsize 3000k -preset slow -pix_fmt yuv420p -movflags +faststart "$OUT/V6_the_cure_lie_down_phone.mp4"
