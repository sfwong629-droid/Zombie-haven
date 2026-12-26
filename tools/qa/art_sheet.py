#!/usr/bin/env python3
"""tools/qa/art_sheet.py OUT [section] [cell px]: joins the pictures of OUT/<section>/ into numbered, labelled sheets, OUT/sheets/<section>_<n>.jpg.
File names: 001_Name~view.png; all views of one thing stand side by side, so every sheet compares like with like. Grass-coloured ground, or DARK=1."""
import os, sys, glob, itertools
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None; C = int(sys.argv[3]) if len(sys.argv) > 3 else 220
BG = (38, 44, 58) if os.environ.get('DARK') else (126, 142, 88)
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except OSError: F = ImageFont.load_default(15)
os.makedirs(f'{out}/sheets', exist_ok=True)
for d in sorted(glob.glob(f'{out}/*/')):
    sec = os.path.basename(d[:-1])
    if sec == 'sheets' or (only and sec != only): continue
    files = sorted(f for f in glob.glob(d + '*') if f.lower().endswith(('.png', '.webp', '.jpg')))
    groups = [(k, list(v)) for k, v in itertools.groupby(files, lambda f: os.path.splitext(os.path.basename(f))[0].split('~')[0])]
    if not groups: continue
    views = max(len(v) for _, v in groups); cols = max(1, 1760 // (views * C)); per = cols * max(1, 1500 // (C + 24))
    for s in range(0, len(groups), per):
        g = groups[s:s + per]; rows = -(-len(g) // cols); im = Image.new('RGB', (cols * views * C + (cols - 1) * 8, rows * (C + 24)), BG); dr = ImageDraw.Draw(im)
        for i, (k, v) in enumerate(g):
            x, y = (i % cols) * (views * C + 8), (i // cols) * (C + 24)
            for j, f in enumerate(v):
                a = Image.open(f).convert('RGBA'); a.thumbnail((C, C), Image.LANCZOS); im.paste(a, (x + j * C + (C - a.width) // 2, y + 22 + (C - a.height) // 2), a)
            dr.rectangle([x, y, x + views * C, y + 21], fill=(24, 28, 34)); dr.text((x + 5, y + 2), k.replace('_', ' ', 1), font=F, fill='white')
        im.save(f'{out}/sheets/{sec}_{s // per + 1}.jpg', quality=88)
    print(sec, len(groups), 'things')
