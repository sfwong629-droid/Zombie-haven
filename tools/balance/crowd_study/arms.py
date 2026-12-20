import sys, json
ARMS = {
 'base': {},
 'pickoff': {'pickoff': 1},
 'rally': {'rally': 1},
 'gateposts': {'gateposts': 1},
 'towers': {'gateposts': 1, 'towers': 1},
 'medic': {'medic': 1},
 'giveground': {'giveground': 1},
 'slots': {'slots': 3},
 'slots2': {'slots': 2},
 'slots4': {'slots': 4},
}
a = sys.argv[1]
if a in ARMS: print(json.dumps(ARMS[a]))
else: print(json.dumps({k: 1 for k in a.split('+')} | ({'slots': 3} if 'slots' in a.split('+') else {}) | ({'gateposts':1} if 'towers' in a.split('+') else {})))
