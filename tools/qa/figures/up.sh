#!/bin/bash
# up.sh PORT LVL REPO SERVEPORT : start a game and install the stage
P=${1:-9100}; fuser -k $P/tcp 2>/dev/null; cd ${3:-/home/user/zh2}
PORT=$P LVL=${2:-9} REPO=$PWD ZH_BASE=http://localhost:${4:-8765} nohup node /home/user/zh2/tools/qa/figures/game_open.js > /tmp/w/d$P.log 2>&1 &
for i in $(seq 100); do grep -q READY /tmp/w/d$P.log 2>/dev/null && break; sleep 1; done
P=$P /home/user/zh2/tools/qa/figures/ev.sh < /home/user/zh2/tools/qa/figures/stage.js >/dev/null; P=$P /home/user/zh2/tools/qa/figures/ev.sh < /home/user/zh2/tools/qa/figures/st.js
