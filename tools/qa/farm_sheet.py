#!/usr/bin/env python3
"""tools/qa/farm_sheet.py: the labelled sheet of the farm pictures (run tools/qa/farm_pics.js first) -> runs/ui_samples/farm_sheet.png"""
import os
from PIL import Image, ImageDraw, ImageFont
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'runs', 'ui_samples')
def font(n):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
ROW1 = [('top', 'The whole map, straight down (Route 9, the ramp, the county road, the farmyard, the fields)', 844), ('map', 'In the game view, zoomed out', 844), ('setup', 'New game: one page, no land, mode or twists', 844)]
ROW2 = [('ramp', 'The ramp, the stop sign and the county road'), ('mailbox', 'The mailbox and the gravel driveway'), ('yard', 'The burned house and the collapsed barn (gutter still on)'), ('yard2', 'The same at the normal zoom'), ('scale', 'Scale: Camp, Tent, Cabin beside the barn ruin'), ('fields', 'The few faint plots')]
def load(n, h=None):
    im = Image.open(os.path.join(D, f'farm_{n}.png')).convert('RGB')
    if h: im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    return im
G, L, TOP = 24, 56, 90
r1 = [(load(n, h), t) for n, t, h in ROW1]; r2 = [(load(n), t) for n, t in ROW2]
W = max(sum(i.width for i, _ in r) + G * (len(r) + 1) for r in (r1, r2)); H = TOP + 844 + L + 844 + L + G
S = Image.new('RGB', (W, H), '#1b2227'); d = ImageDraw.Draw(S)
d.text((G, 20), 'Zombie Haven: the starting map is the farm (3D.544)', fill='#f2e8c8', font=font(36))
for row, y in ((r1, TOP), (r2, TOP + 844 + L)):
    x = G
    for im, t in row:
        d.text((x, y - 36), t[:int(im.width / 7)], fill='#cfe3a0', font=font(13)); S.paste(im, (x, y)); x += im.width + G
S.save(os.path.join(D, 'farm_sheet.png')); print('wrote farm_sheet.png', S.size)
