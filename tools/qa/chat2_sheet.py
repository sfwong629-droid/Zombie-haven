#!/usr/bin/env python3
"""tools/qa/chat2_sheet.py: joins runs/ui_samples/chat2_*.png (made by chat2_check.js) into one labelled sheet, chat2_sheet.png."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'runs', 'ui_samples'))
S = [('chat2_01_open.png', '1 · The chat opens: Ben hands the phone back, the roll call (dots while a text is on its way)'), ('chat2_02_ask.png', '2 · Water: the ask in the chat head, how? and Show me'),
     ('chat2_03_showme.png', '3 · Show me: the ring on Build'), ('chat2_04_walkers.png', '4 · Walkers: Lena\'s "guys", the ask, Marcus answers'),
     ('chat2_05_reactions.png', '5 · A job done: the answers and the thumb under Ben\'s line'), ('chat2_06_app.png', '6 · An app arrives: Lena\'s two texts, the card, Marcus answers'),
     ('chat2_07_morning.png', '7 · The first morning: "we made it." to the kettle')]
S = [(f, t) for f, t in S if os.path.exists(os.path.join(R, f))]
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception: F = ImageFont.load_default()
ims = [Image.open(os.path.join(R, f)).convert('RGB') for f, _ in S]
w, h = ims[0].size; cols = 4; rows = (len(ims) + cols - 1) // cols; pad, lab = 14, 54
sheet = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + lab + pad) + pad), (24, 26, 30)); d = ImageDraw.Draw(sheet)
for i, (im, (f, t)) in enumerate(zip(ims, S)):
    x, y = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + lab + pad)
    words, line, ln = t.split(' '), '', []
    for wd in words:
        if d.textlength(line + ' ' + wd, font=F) > w: ln.append(line); line = wd
        else: line = (line + ' ' + wd).strip()
    ln.append(line)
    for j, l in enumerate(ln[:3]): d.text((x, y + j * 17), l, fill=(214, 226, 160), font=F)
    sheet.paste(im, (x, y + lab))
sheet.save(os.path.join(R, 'chat2_sheet.png')); print('chat2_sheet.png', sheet.size)
