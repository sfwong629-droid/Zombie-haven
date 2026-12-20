#!/bin/bash
# after.sh PIDPATTERN JOBFILE ENVVARS : wait until no pool.sh running, then run jobfile
while pgrep -f "pool.sh /tmp/jobs" >/dev/null; do sleep 15; done
env $3 /home/user/bal/pool.sh $2 4
