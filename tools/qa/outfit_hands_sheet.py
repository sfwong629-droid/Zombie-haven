#!/usr/bin/env python3
"""tools/qa/outfit_hands_sheet.py BEFORE_DIR AFTER_DIR OUT.jpg: the before/after picture for 3D.521 from the cells outfit_hands_check.js writes (OH_SHEET=dir)."""
import sys, os
from PIL import Image, ImageDraw
B, A, OUT = sys.argv[1:4]
SH = ['jacket', 'hoodie', 'chef', 'hivis', 'raincoat', 'firecoat']; NAME = dict(jacket='Work Jacket', hoodie='Hoodie', chef='Chef', hivis='Hi-Vis', raincoat='Raincoat', firecoat='Firefighter (gloves, unchanged)')
WHO = [('F5', 'dark-skinned woman'), ('M0', 'light-skinned man')]
cols = [('front', 'idle'), ('front', 'swing'), ('q', 'idle'), ('q', 'swing')]
cw, ch, lab = 220, 280, 200
rows = [(w, o) for w, _ in WHO for o in SH]
W = lab + len(cols) * 2 * cw + 12 * 4; H = 40 + len(rows) * ch + 460
im = Image.new('RGB', (W, H), (34, 34, 38)); d = ImageDraw.Draw(im)
d.text((8, 6), 'Survivors own hands under outfits without gloves: BEFORE (left of each pair) | AFTER (right)', fill=(255, 255, 255))
for k, (v, p) in enumerate(cols):
    d.text((lab + k * (2 * cw + 12) + 8, 24), f'{"front" if v == "front" else "3/4"} {p}:  before | after', fill=(200, 200, 200))
for r, (w, o) in enumerate(rows):
    y = 40 + r * ch; d.text((6, y + 8), NAME[o], fill=(255, 255, 255)); d.text((6, y + 24), dict(WHO)[w], fill=(180, 180, 180))
    for k, (v, p) in enumerate(cols):
        for j, D in enumerate((B, A)):
            c = Image.open(os.path.join(D, f'{w}_{o}_{v}_{p}.png')).convert('RGBA'); bg = Image.new('RGBA', c.size, (120, 130, 140, 255)); bg.alpha_composite(c)
            im.paste(bg.convert('RGB'), (lab + k * (2 * cw + 12) + j * cw, y))
y = 40 + len(rows) * ch + 8; d.text((6, y), "Chef's Whites coat, close-up: despeckled (white coat, no dark specks). Before | after, man then woman", fill=(255, 255, 255)); y += 18
for i, who in enumerate(('M0', 'F0')):
    for j, D in enumerate((B, A)):
        c = Image.open(os.path.join(D, f'{who}_chefhi.png')).convert('RGBA'); bg = Image.new('RGBA', c.size, (120, 130, 140, 255)); bg.alpha_composite(c)
        im.paste(bg.convert('RGB').resize((420, 420)), (lab + (i * 2 + j) * 430, y))
im.convert('RGB').save(OUT, quality=88); print(OUT, im.size)
