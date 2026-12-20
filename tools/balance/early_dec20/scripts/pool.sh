#!/bin/bash
# pool.sh JOBFILE NPAR : each line = args to run1.sh
cat $1 | xargs -P ${2:-4} -L 1 /home/user/bal/run1.sh
