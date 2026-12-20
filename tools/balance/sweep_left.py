# python3 tools/balance/sweep_left.py JOBS.json DONE_DIR OUT.json: the jobs not yet in DONE_DIR/part*.jsonl (to carry on after an interruption)
import json, sys, glob
K = lambda r: (r['map'], r.get('plv'), r['tl'], r['squad'], r['player'], r.get('night'), r['seed'], r.get('k'), json.dumps(r.get('tune'), sort_keys=True))
done = {K(json.loads(l)) for f in glob.glob(sys.argv[2] + '/part*.jsonl') for l in open(f) if l.strip()}
J = [j for j in json.load(open(sys.argv[1])) if K(j) not in done]; json.dump(J, open(sys.argv[3], 'w')); print(len(J), 'left')
