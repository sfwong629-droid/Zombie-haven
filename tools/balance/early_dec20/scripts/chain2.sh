#!/bin/bash
while pgrep -f "bal/chain.sh" >/dev/null; do sleep 15; done
WELCOME=true /home/user/bal/pool.sh /tmp/jobs_wood1 4
