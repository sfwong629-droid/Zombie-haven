#!/bin/bash
# run.sh hour tag scenes...
cd /tmp/fx; HR=$1; T=$2; shift 2
for s in "$@"; do rm -f out/${T}_${s}_0*.jpg; (cat lib_scenes.js; echo "const [f,a,fr,c,d]=SC['$s'];await H.go('${T}_$s',f.replace('HR','$HR'),a,fr,c,d);") | ./x.sh; python3 sheet.py out/s_${T}_$s.jpg 4 400 out/${T}_${s}_0*.jpg; done
