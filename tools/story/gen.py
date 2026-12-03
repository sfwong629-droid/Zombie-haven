#!/usr/bin/env python3
# tools/story/gen.py — Video chat, 3 Dec (W290): builds the review cards from plain text.
# story.txt -> story_cards.html (P, MORE); choices.txt -> cards.html (P[1], P[2], WHY) and the places' WHY in review_build.py;
# check4.txt -> fresh.html. Then run review_build.py.
import json, re, pathlib
T = pathlib.Path(__file__).parent
J = lambda x: json.dumps(x, ensure_ascii=False)
MARK = {'[new]': '<em class="chg">new</em>', '[changed]': '<em class="chg">changed</em>'}
def title(t):
    for k, v in MARK.items():
        if t.endswith(k): return t[:-len(k)].strip(), ' ' + v
    return t.strip(), ''
# ---- story
tabs, more, cur = {}, {}, None
card = None
def flush():
    global card
    if card:
        c = card; t, m = title(c['t']); more[t] = c.get('M', '')
        l = c.get('L'); n = 'null'
        if l: d, x = l.split(' | ', 1); n = J(['' if d == '-' else d, x])
        tabs[cur]['body'].append('S(' + ','.join([J(t + m), J(c['w']), J(c.get('H', '')), n, J(c.get('G', '')), J(c.get('T', '')), J(c.get('C', '')), J(c.get('k', ''))]) + ')')
    card = None
for ln in (T / 'story.txt').read_text().split('\n'):
    if ln.startswith('== '):
        flush(); p = ln[3:].split(' | '); cur = int(p[0]); tabs[cur] = {'h': p[1], 'sub': p[2] if len(p) > 2 else '', 'body': []}
    elif ln.startswith('R: '):
        t, x = ln[3:].split(' | ', 1); t, m = title(t); tabs[cur]['body'].append('R(' + J(t + m) + ',' + J(x) + ')')
    elif ln.startswith('= '):
        flush(); a, b = ln[2:].split(' | '); tabs[cur]['body'].append(J('<h1 style="padding-top:6px">' + a + '</h1><p class="s">' + b + '</p>'))
    elif ln.startswith('# '):
        flush(); p = ln[2:].split(' | '); card = {'t': p[0], 'w': p[1] if len(p) > 1 else '', 'k': p[2] if len(p) > 2 else ''}
    elif re.match(r'^[HLGTCM]: ', ln): card[ln[0]] = ln[3:]
flush()
P = 'const P={\n'
for n in sorted(tabs):
    tb = tabs[n]
    head = J('<h1>' + tb['h'] + '</h1><p class="s">' + tb['sub'] + '</p>') if n == 0 else 'H(' + str(n) + ',' + J(tb['h']) + ')'
    P += str(n) + ':' + head + '+\n ' + '+\n '.join(tb['body']) + ',\n'
P = P.rstrip(',\n') + '};\n'
p = T / 'story_cards.html'; s = p.read_text()
s = s[:s.index('const P={')] + P + s[s.index("document.getElementById('o').innerHTML"):]
s = re.sub(r'const MORE=.*?;\n', lambda m: 'const MORE=' + J(more) + ';\n', s, count=1, flags=re.S)
s = re.sub(r'· version \d[^·]*·', '· version 5 (3 Dec), after nine checks ·', s)
s = s.replace("${n?`<div class=\"l n", "${n&&n[1]?`<div class=\"l n")
p.write_text(s)
# ---- choices
ct, why, cur, card = {}, {}, None, None
def cflush():
    global card
    if card:
        t, m = title(card['t']); why[t] = card.get('W', '') + ''.join('</div><div class="why"><b>' + lab + '</b>' + card[k] for k, lab in (('P', 'WHO ASKS YOU'), ('S', 'WHAT YOU SEE WITHIN A DAY')) if k in card)
        ct[cur]['body'].append('C(' + ','.join([J(t + m), J(card['w']), J(card['Q'])] + [J(a.split(' | ')) for a in card['A']]) + ')')
    card = None
for ln in (T / 'choices.txt').read_text().split('\n'):
    if ln.startswith('== '): cflush(); p = ln[3:].split(' | '); cur = int(p[0]); ct[cur] = {'h': p[1], 'body': []}
    elif ln.startswith('# '): cflush(); p = ln[2:].split(' | '); card = {'t': p[0], 'w': p[1], 'A': []}
    elif ln.startswith('A: '): card['A'].append(ln[3:])
    elif re.match(r'^[QWPS]: ', ln): card[ln[0]] = ln[3:]
cflush()
for ln in (T / 'more.txt').read_text().split('#choices')[1].strip().split('\n'):
    k, v = ln.split(' :: ', 1); why.setdefault(k, v)
p = T / 'cards.html'; s = p.read_text()
a, b = re.search(r"1:['\"]<h1>Your choices", s).start(), re.search(r"3:['\"]<h1>Friends", s).start()
blk = ''
for n in (1, 2):
    blk += str(n) + ':' + J('<h1>' + ct[n]['h'] + '</h1><p class="s">Every choice gives something and costs something. Version 5: each card now says who asks you, and what you see within a day.</p>') + '+KEY+\n ' + '+\n '.join(ct[n]['body']) + ',\n'
s = s[:a] + blk + s[b:]
s = re.sub(r'const WHY=.*?;const wk', lambda m: 'const WHY=' + J(why) + ';const wk', s, count=1, flags=re.S)
s = s.replace('const C=(t,lv,q,a,b)=>', 'const C=(t,lv,q,...xs)=>').replace('<div class="ab">${[a,b].map(', '<div class="ab${xs.length>2?\' one\':\'\'}">${xs.map(')
if '.ab.one' not in s: s = s.replace('.an{font-size:26px', '.ab.one{grid-template-columns:1fr}.ab.one>div+div{border-left:0;border-top:2px solid #e3e8ef}\n.an{font-size:26px')
p.write_text(s)
p = T / 'review_build.py'; s = p.read_text()
s = re.sub(r'const WHY=.*?;const wk', lambda m: 'const WHY=' + J(why).replace('\\', '\\\\') + ';const wk', s, count=1, flags=re.S)
p.write_text(s)
# ---- the story against the game (W291): gamecheck.txt -> fresh.html
finds = []
for blk in (T / 'gamecheck.txt').read_text().split('\n@ '):
    blk = blk.lstrip('@ ').strip()
    if not blk: continue
    h, rest = blk.split('\n', 1); sev, ttl = h.split(' | ', 1)
    finds.append((sev, ttl) + tuple(re.search(r'^' + k + r': (.*)$', rest, re.M).group(1) for k in 'SGF'))
GL = {'wrong': 'to put right', 'have': 'already there', 'missing': 'to build', 'differs': 'to decide', 'balance': 'balance'}
GH = {'have': 'Already in the game', 'missing': 'In the story, not in the game', 'differs': 'Where the story and the game disagree', 'balance': 'Do the consequences really bite?'}
p = T / 'fresh.html'; s = p.read_text(); head = s[:s.index('const LAB=')]
out = head + 'const LAB=' + J(GL) + ";\nconst F=(t,sev,a,b,c)=>`<div class=\"card\"><div class=\"hd ${(sev==='differs'||sev==='wrong')?'big':''}\" ${sev==='have'?'style=\"background:#1f5c3d\"':''}><i></i>${t}<small>${LAB[sev]}</small></div><div class=\"bd\"><div class=\"l h w\"><b>THE STORY SAYS</b>${a}</div><div class=\"l r w\"><b>THE GAME TODAY</b>${b}</div><div class=\"l g w\"><b>WHAT TO DO</b>${c}</div></div></div>`;\n"
out += 'const P={1:' + J((T / 'gamecheck_intro.html').read_text())
last = None
for f in finds:
    if f[0] != last and f[0] in GH: last = f[0]; out += '+\n ' + J('<h1 style="font-size:24px!important;padding-top:4px">' + GH[f[0]] + ' (' + str(sum(1 for x in finds if x[0] == f[0])) + ')</h1>')
    out += '+\n F(' + ','.join(J(x) for x in (f[1], f[0], f[2], f[3], f[4])) + ')'
out += '};\n</script></body></html>\n'
p.write_text(out)
print('story cards', sum(len(t['body']) for t in tabs.values()), 'choices', sum(len(t['body']) for t in ct.values()), 'log', len(finds))
