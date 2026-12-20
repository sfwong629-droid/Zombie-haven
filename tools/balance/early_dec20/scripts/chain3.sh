#!/bin/bash
while [ $(pgrep -fc long_study.py) -gt 2 ]; do sleep 10; done
WELCOME=true /home/user/bal/pool.sh /tmp/jobs_final 4
