#!/bin/bash
# start.sh GAME STATE PORT [LEVEL]: starts the phone in the background and waits for it
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2"; setsid nohup node "$D/drive.js" "$@" > "$2/d.log" 2>&1 < /dev/null &
for i in $(seq 100); do grep -q ready "$2/d.log" && { echo ready; exit 0; }; grep -q "Error" "$2/d.log" && { cat "$2/d.log"; exit 1; }; sleep 1; done; echo "did not start"; exit 1
