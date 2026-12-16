#!/usr/bin/env python3
"""tools/qa/chefcoat_sheet.py BEFORE_DIR AFTER_DIR OUT.jpg: the before/after picture for the Chef coat fix from the cells chefcoat_check.js writes (CC_SHOTS=dir)."""
import sys, os
from PIL import Image, ImageDraw
B, A, OUT = sys.argv[1:4]; BG = (120, 130, 140, 255)
def cell(D, f, s):
    c = Image.open(os.path.join(D, f + '.png')).convert('RGBA'); bg = Image.new('RGBA', c.size, BG); bg.alpha_composite(c); return bg.convert('RGB').resize(s)
rows = [('Woman, close-up', ['f0_front', 'f0_q', 'f0_side', 'f4_front'], (330, 330)), ('Woman: stand, walk, swing', ['f_full_idle', 'f_full_walk', 'f_full_swing'], (236, 330))]
W = 4 * 340 + 10; H = sum(2 * (s[1] + 34) for _, _, s in rows) + 10
im = Image.new('RGB', (W, H), (34, 34, 38)); d = ImageDraw.Draw(im); y = 6
for lab, fs, s in rows:
    for j, (D, tag, col) in enumerate(((B, 'BEFORE', (255, 190, 120)), (A, 'AFTER', (160, 230, 140)))):
        d.text((10, y + 6), f'{tag}: {lab}', fill=col, font_size=22); y += 34
        for i, f in enumerate(fs): im.paste(cell(D, f, s), (10 + i * (s[0] + 10), y))
        y += s[1]
im.save(OUT, quality=88); print(OUT, im.size)
