"""Makes assets/story/papers.json from docs/project/25-STORY-FILES.md (the twelve file threads, 72 papers; approved 2 Dec).
UI chat, 3D.420 (the Files app); 3D.427 adds each paper's level (l). Each paper: title, where it is found, and its text as small HTML. Run after the page changes."""
import re, json, html, os
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
s = open(os.path.join(R, 'docs/project/25-STORY-FILES.md')).read()
KEYS = ['dawsons', 'route9', 'stmarys', 'parish', 'ch6', 'larder', 'harlan', 'lab7', 'take212', 'c4471', 'free', 'wire']
secs = re.split(r'^## 3[a-m]?\. ', s, flags=re.M)[1:]
def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t); t = re.sub(r'~~(.+?)~~', r'<s>\1</s>', t); t = re.sub(r'\*(.+?)\*', r'<i>\1</i>', t)
    return t
def note(t):
    """27 Dec: under a paper the page also keeps notes for ourselves (the plan, "Owner, 2 Dec: ...", scene numbers), and the game showed them to the player.
    Only what one of the four says about it goes in the game; a faction's words (after "*if X is friendly,*") carry data-f, and showPaper leaves them out unless that faction is friendly."""
    if not re.match(r'(Thread complete\. )?💬', t): return None
    t = re.sub(r'^Thread complete\. ', '', t); t = re.sub(r'" ?\*\(beat\)\* ?"', ' ', t).replace(' (handing it over)', '')
    F = {'Greenwater': 'green', 'Okafor': 'quar'}; parts = []
    for q in t.split(' · '):
        m = re.match(r'\*if (\w+) is friendly,\* (.*)$', q); parts.append(f'<span class="fpNote" data-f="{F[m.group(1)]}">{inline(m.group(2))}</span>' if m else f'<span class="fpNote">{inline(q)}</span>')
    return ''.join(parts)
out = []
for sec in secs:
    m = re.match(r'(?:The sample: thread 1|Thread \d+), "(.*?)"', sec)
    if not m: continue
    th = {'k': KEYS[len(out)], 'n': m.group(1), 'p': []}
    for pm in re.finditer(r'^\*\*☐ Paper (\d) · (.*?)\*\* · (.*?) · \S+(?: \*\((.*?)\)\*)?\s*$', sec, re.M):
        rest = sec[pm.end():].split('\n')[1:]; body = []
        for ln in rest:
            if ln.startswith('**☐') or ln.startswith('## ') or ln.startswith('---') or ln.startswith('### '): break
            if ln.startswith('> **Owner,') or ln.startswith('- *If'): continue
            if ln.startswith('>'): body.append(inline(ln[1:].strip()) or '')
            elif ln.startswith('- '): body += [x for x in [note(ln[2:].strip())] if x]
            elif ln.strip() == '' and body and body[-1] != '': body.append('')
        while body and body[-1] == '': body.pop()
        d = {'t': pm.group(2), 'w': re.sub(r'(, after (C\d+|the (main ending|broadcast))|once .*)$', '', pm.group(3).split(', from level')[0].split(' (')[0]).strip(), 'h': '<br>'.join(body)}
        lv = re.search(r'from level (\d+)', pm.group(3)); d['l'] = int(lv.group(1)) if lv else 21   # 3D.427: the Haven level it can be found from (after the main ending: 21)
        if pm.group(4): d['x'] = pm.group(4)[0].upper() + pm.group(4)[1:]
        th['p'].append(d)
    out.append(th)
assert len(out) == 12 and all(len(t['p']) == 6 for t in out), [(t['n'], len(t['p'])) for t in out]
# 3D.554: one more folder that no trip finds: Denny Marsh (45-STORY-OPENING-SLOWER.md §9). Paper 1 is Path A's, paper 2 Path B's.
# The name tag's words are from the page; the recipe's are a draft (the page names it but does not write it).
out.append({'k': 'denny', 'n': 'Denny Marsh', 'p': [
    {'t': "Denny's name tag", 'w': 'his phone, at the gate', 'h': '<b>DENNY</b><br>Millbrook Elementary · Kitchen<br><br><i class="fpNote">Day 1, the camp road: Denny Marsh</i>', 'l': 3},
    {'t': "Denny's soup recipe", 'w': 'June, from Greenwater', 'h': '<b>School-kitchen soup, for 40</b> <i>(hand-copied, in pencil)</i><br>2 big onions<br>6 carrots, 6 potatoes<br>A cabbage, and whatever is green<br>Water to the line on the big pot<br>Salt at the end, not the start<br>Simmer till the kids come in<br><br>Pea faces optional. They eat more with them.<br>— D.M.', 'l': 5}]})
# 24 Dec, the longer game, step 1: two papers the story hands over (14b-story-levels.js), from 22-STORY-TEXTS.md: "Army rations" and "Ben's loft".
out.append({'k': 'deals', 'n': 'The contracts', 'p': [
    {'t': "The army's contract", 'w': "a dead quartermaster's document case", 'h': '<b>One pack per soldier, per day. Term: ten years.</b>', 'l': 10},
    {'t': 'A growing contract', 'w': "Ben's loft", 'h': "<b>A growing contract</b><br><i>(signed by Ben's uncle, with a note in the same hand)</i><br><br>Gone to Sunnyside to have it out with them. Back Friday.", 'l': 12}]})
p = os.path.join(R, 'assets/story/papers.json'); json.dump(out, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
print(p, os.path.getsize(p), 'bytes,', sum(len(t['p']) for t in out), 'papers')
