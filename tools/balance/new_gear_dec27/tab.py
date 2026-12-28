import json,sys,collections
G=collections.OrderedDict()
for l in open(sys.argv[1]):
    r=json.loads(l); G.setdefault((r['town'],r['cnt'],r['nm']),[]).append(r)
m=lambda L:sum(L)/max(1,len(L))
for k,L in G.items(): print('%-4s %2d %-9s n%3d win %3.0f%% clear %5.1fs taken %4.0f (%3.0f%% of health) down %.2f kills %.1f deal %4.0f'%(*k,len(L),100*m([r['clear'] is not None for r in L]),m([ (r['clear'] or r['t'])/60 for r in L]),m([r['taken'] for r in L]),100*m([r['taken']/r['max'] for r in L]),m([r['down'] for r in L]),m([r['k'] for r in L]),m([r['deal'] for r in L])))
