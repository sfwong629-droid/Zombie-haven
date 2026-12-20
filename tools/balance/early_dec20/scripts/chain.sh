#!/bin/bash
while pgrep -f "pool.sh /tmp/jobs_l3r1" >/dev/null; do sleep 15; done
WELCOME=true /home/user/bal/pool.sh /tmp/jobs_fresh1 4
WELCOME=true /home/user/bal/pool.sh /tmp/jobs_l3r2 4
