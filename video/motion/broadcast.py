#!/usr/bin/env python3
"""The look of where a clip was filmed from, drawn over a finished shot (W306).

Owner, 11 Dec: "there shot need to match where it is suppose to shot from. If its
shotting from someone's phone maybe show the phone UI."

Kinds:
  studio  Channel 6's own feed: LIVE pill, the 6 bug, a lower third, the ticker.
  viewer  a viewer's phone video aired by Channel 6: the phone camera's REC timer and
          frame corners, a VIEWER VIDEO tag, the 6 bug, a lower third, the ticker.
  field   Channel 6 live from the road: LIVE pill, place and time, lower third, ticker.
Captions (what is said) sit between the lower third and the ticker.

  python3 broadcast.py IN.mp4 OUT.mp4 KIND "LOWER THIRD" [--cap t0,t1,text ...] [--t0 SECONDS]
--t0 is where this shot starts inside V8, so the ticker and the REC timer run on across shots.
"""
import math, subprocess, sys
import numpy as np, cv2, cairocffi as cairo

W, H = 720, 1280
F = 'Inter'
TICK = ("POLICE ASK RESIDENTS TO STAY INDOORS  •  ST. MARY'S HOSPITAL CLOSED TO VISITORS  •  "
        "ROUTE 9 TRAFFIC AT A STANDSTILL  •  SCHOOLS CLOSED TOMORROW  •  ")

def text(ctx, s, x, y, size, rgb, weight=cairo.FONT_WEIGHT_BOLD, align='l', outline=0):
    ctx.select_font_face(F, cairo.FONT_SLANT_NORMAL, weight); ctx.set_font_size(size)
    w = ctx.text_extents(s)[4]
    if align == 'c': x -= w / 2
    if align == 'r': x -= w
    ctx.move_to(x, y)
    if outline:
        ctx.text_path(s); ctx.set_source_rgba(0, 0, 0, .9); ctx.set_line_width(outline)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke_preserve(); ctx.set_source_rgb(*rgb); ctx.fill()
    else:
        ctx.set_source_rgb(*rgb); ctx.show_text(s)
    return w

def rrect(ctx, x, y, w, h, r):
    ctx.new_sub_path(); ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0); ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi); ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); ctx.close_path()

def bug(ctx):
    # the 6 in a red circle, top right
    ctx.arc(W - 62, 70, 30, 0, 2 * math.pi); ctx.set_source_rgba(.78, .07, .09, .92); ctx.fill()
    text(ctx, '6', W - 62, 84, 40, (1, 1, 1), cairo.FONT_WEIGHT_BOLD, 'c')

def live(ctx, x=34, y=48):
    rrect(ctx, x, y, 86, 36, 6); ctx.set_source_rgb(.85, .08, .1); ctx.fill()
    text(ctx, 'LIVE', x + 43, y + 26, 22, (1, 1, 1), cairo.FONT_WEIGHT_BOLD, 'c')

def lower_third(ctx, tab, line):
    y = 930
    ctx.rectangle(0, y, 250, 40); ctx.set_source_rgb(.82, .07, .09); ctx.fill()
    text(ctx, tab, 22, y + 29, 22, (1, 1, 1))
    ctx.rectangle(0, y + 40, W, 58); ctx.set_source_rgba(.96, .96, .97, .96); ctx.fill()
    ctx.rectangle(0, y + 98, W, 5); ctx.set_source_rgb(.82, .07, .09); ctx.fill()
    text(ctx, line, 22, y + 80, 27, (.08, .1, .18))

def ticker(ctx, t):
    y = 1212
    ctx.rectangle(0, y, W, 50); ctx.set_source_rgba(.05, .09, .22, .95); ctx.fill()
    ctx.save(); ctx.rectangle(118, y, W - 118, 50); ctx.clip()
    ctx.select_font_face(F, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(22)
    tw = ctx.text_extents(TICK)[4]
    x = 118 + 20 - (t * 90) % tw
    for k in range(3):
        text(ctx, TICK, x + k * tw, y + 33, 22, (1, 1, 1))
    ctx.restore()
    ctx.rectangle(0, y, 118, 50); ctx.set_source_rgb(.82, .07, .09); ctx.fill()
    text(ctx, '6 NEWS', 59, y + 33, 22, (1, 1, 1), cairo.FONT_WEIGHT_BOLD, 'c')

def caption(ctx, s):
    ctx.select_font_face(F, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(31)
    words, lines, cur = s.split(), [], ''
    for wd in words:
        tr = (cur + ' ' + wd).strip()
        if ctx.text_extents(tr)[4] > W - 90 and cur: lines.append(cur); cur = wd
        else: cur = tr
    lines.append(cur)
    y = 1088 + (0 if len(lines) > 1 else 22)
    for ln in lines:
        text(ctx, ln, W / 2, y, 31, (1, 1, 1), cairo.FONT_WEIGHT_BOLD, 'c', outline=6); y += 42

def phone_ui(ctx, t, rec_s):
    # the phone camera's own screen, as it was recorded and aired
    for (x, y, dx, dy) in ((40, 150, 1, 1), (W - 40, 150, -1, 1), (40, 880, 1, -1), (W - 40, 880, -1, -1)):
        ctx.move_to(x, y + dy * 46); ctx.line_to(x, y); ctx.line_to(x + dx * 46, y)
        ctx.set_source_rgba(1, 1, 1, .85); ctx.set_line_width(3); ctx.stroke()
    s = int(rec_s)
    lab = '%02d:%02d:%02d' % (s // 3600, s // 60 % 60, s % 60)
    rrect(ctx, W / 2 - 92, 112, 184, 40, 20); ctx.set_source_rgba(0, 0, 0, .55); ctx.fill()
    if int(t * 2) % 2 == 0:
        ctx.arc(W / 2 - 66, 132, 8, 0, 2 * math.pi); ctx.set_source_rgb(1, .18, .18); ctx.fill()
    text(ctx, lab, W / 2 + 12, 141, 23, (1, 1, 1), cairo.FONT_WEIGHT_BOLD, 'c')
    # the battery, low, top left of the phone's frame
    ctx.rectangle(56, 174, 34, 16); ctx.set_source_rgba(1, 1, 1, .85); ctx.set_line_width(2); ctx.stroke()
    ctx.rectangle(90, 179, 3, 6); ctx.fill()
    ctx.rectangle(59, 177, 7, 10); ctx.set_source_rgb(1, .3, .25); ctx.fill()

def viewer_tag(ctx):
    rrect(ctx, 34, 48, 196, 36, 6); ctx.set_source_rgb(1, .8, .1); ctx.fill()
    text(ctx, 'VIEWER VIDEO', 132, 74, 21, (.05, .05, .05), cairo.FONT_WEIGHT_BOLD, 'c')

def overlay(frame, t, tglob, kind, lt_tab, lt_line, cap, rec0=0, drop=None):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(surf)
    if kind == 'viewer':
        if drop is None or t < drop: phone_ui(ctx, t, rec0 + t)
        viewer_tag(ctx)
    else:
        live(ctx)
    bug(ctx)
    if kind == 'field':
        text(ctx, 'ROUTE 9 · 11:48 PM', 134, 74, 21, (1, 1, 1), cairo.FONT_WEIGHT_BOLD, outline=5)
    lower_third(ctx, lt_tab, lt_line)
    if cap: caption(ctx, cap)
    ticker(ctx, tglob)
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H, surf.get_stride() // 4, 4)[:, :W]
    a = buf[:, :, 3:4].astype(np.float32) / 255
    return np.clip(frame.astype(np.float32) * (1 - a) + buf[:, :, :3], 0, 255).astype(np.uint8)

if __name__ == '__main__':
    a = sys.argv
    IN, OUT, KIND, LT = a[1], a[2], a[3], a[4]
    tab = 'BREAKING NEWS'
    caps = []; t0 = 0.0; rec0 = 0; drop = None
    i = 5
    while i < len(a):
        if a[i] == '--cap': x, y, s = a[i + 1].split(',', 2); caps.append((float(x), float(y), s)); i += 2
        elif a[i] == '--t0': t0 = float(a[i + 1]); i += 2
        elif a[i] == '--rec': rec0 = float(a[i + 1]); i += 2
        elif a[i] == '--drop': drop = float(a[i + 1]); i += 2
        elif a[i] == '--tab': tab = a[i + 1]; i += 2
        else: i += 1
    cap_ = cv2.VideoCapture(IN); fps = cap_.get(cv2.CAP_PROP_FPS)
    tmp = OUT + '.part.mp4'
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                           '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                           '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    n = 0
    while True:
        ok, fr = cap_.read()
        if not ok: break
        t = n / fps
        c = next((s for x, y, s in caps if x <= t < y), None)
        ff.stdin.write(overlay(fr, t, t0 + t, KIND, tab, LT, c, rec0, drop).tobytes()); n += 1
    ff.stdin.close()
    if ff.wait() == 0:
        import os; os.replace(tmp, OUT)
