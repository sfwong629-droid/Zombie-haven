import sys,json,re
for l in sys.stdin:
    m=re.match(r'(\S+) (\S+) (\S+) (\{.*\}) \[',l)
    if not m: print(l[:200]);continue
    r=json.loads(m[4]);print(m[1],m[2],m[3],r['start'],'lv',' '.join('%s:L%s/p%s/b%s/u%s'%tuple(a) for a in r['lv']),'end',r['end'],'res',r['res'],'shortH',r['short'],'left',r['left'],'dead',r['fallen'],r['err'] or '')
