#!/usr/bin/env python3
"""A film from a flash drive, playing in the phone's video player (W306, V10).

40-VIDEO-STYLE section 7: "A file from a flash drive: the phone's player with the file name and a
scrubber; inside it the film's own look." The film here is a company staff video: a little soft,
faded and grainy, 16:9, shown across the phone with the player around it.

  python3 drivefile.py OUT.mp4 --file NAME --drive LABEL --title "TITLE" --sub "SUBTITLE"
                       --clip A.mp4 [--clip B.mp4 ...] [--cap T0,T1,TEXT ...]

Times in --cap are seconds on the whole film (the title card is first, 1.6 s).
"""
import sys, subprocess, math, os
import numpy as np, cv2, cairocffi as cairo

W, H, FPS = 720, 1280, 24
VW, VH = 720, 405
VY = 330
F = 'Inter'
a = sys.argv
def opt(k, d=None):
    return a[a.index(k) + 1] if k in a else d
def opts(k):
    return [a[i + 1] for i, x in enumerate(a) if x == k]
OUT = a[1]
NAME, DRIVE = opt('--file', 'film.mov'), opt('--drive', 'USB DRIVE')
TITLE, SUB = opt('--title', ''), opt('--sub', '')
CLIPS = opts('--clip')
CAPS = []
for c in opts('--cap'):
    t0, t1, txt = c.split(',', 2); CAPS.append((float(t0), float(t1), txt))
TCARD = 1.6


def text(c, s, x, y, size, rgb, bold=False, align='l', alpha=1.0):
    c.select_font_face(F, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); w = c.text_extents(s)[4]
    if align == 'c': x -= w / 2
    if align == 'r': x -= w
    c.set_source_rgba(*rgb, alpha); c.move_to(x, y); c.show_text(s); return w


def surf_to_bgr(s, w, h):
    return np.frombuffer(s.get_data(), np.uint8).reshape(h, w, 4)[:, :, :3].copy()


def player(t, dur):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    c.set_source_rgb(0, 0, 0); c.paint()
    text(c, '9:41', 34, 42, 24, (1, 1, 1), True)
    c.set_source_rgb(1, 1, 1)
    for i in range(4): c.rectangle(560 + i * 11, 40 - 6 - i * 5, 7, 6 + i * 5); c.fill()
    c.rectangle(620, 24, 46, 22); c.set_line_width(2); c.stroke(); c.rectangle(624, 28, 32, 14); c.fill()
    # top bar: back to the drive, the file name
    text(c, '‹', 26, 110, 44, (0.35, 0.65, 1.0))
    text(c, DRIVE, 56, 104, 22, (0.35, 0.65, 1.0))
    text(c, NAME, W / 2, 160, 26, (1, 1, 1), True, 'c')
    text(c, 'Video · from USB drive', W / 2, 192, 20, (0.6, 0.6, 0.6), False, 'c')
    # scrubber
    y = VY + VH + 150
    c.set_source_rgba(1, 1, 1, 0.25); c.rectangle(40, y, W - 80, 5); c.fill()
    k = min(1.0, t / dur)
    c.set_source_rgb(1, 1, 1); c.rectangle(40, y, (W - 80) * k, 5); c.fill()
    c.arc(40 + (W - 80) * k, y + 2.5, 10, 0, 2 * math.pi); c.fill()
    fmt = lambda v: '%d:%02d' % (int(v) // 60, int(v) % 60)
    text(c, fmt(t), 40, y + 40, 20, (0.75, 0.75, 0.75))
    text(c, '-' + fmt(max(0, dur - t)), W - 40, y + 40, 20, (0.75, 0.75, 0.75), False, 'r')
    # controls: back 10, pause, forward 10
    cy = y + 120
    c.set_source_rgb(1, 1, 1)
    c.rectangle(W / 2 - 18, cy - 26, 12, 52); c.fill(); c.rectangle(W / 2 + 6, cy - 26, 12, 52); c.fill()
    for sx in (-1, 1):
        x0 = W / 2 + sx * 170
        c.new_path()
        c.set_line_width(4); c.arc(x0, cy, 26, 0, 2 * math.pi * 0.8) if sx > 0 else c.arc_negative(x0, cy, 26, math.pi, math.pi - 2 * math.pi * 0.8)
        c.stroke(); text(c, '10', x0, cy + 8, 20, (1, 1, 1), True, 'c')
    # captions under the picture
    for t0, t1, s_ in CAPS:
        if t0 <= t < t1:
            al = min(1, (t - t0) / 0.15, (t1 - t) / 0.15)
            words, lines, cur = s_.split(), [], ''
            c.select_font_face(F, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(30)
            for w_ in words:
                tr = (cur + ' ' + w_).strip()
                if c.text_extents(tr)[4] > W - 90: lines.append(cur); cur = w_
                else: cur = tr
            lines.append(cur)
            for i, ln in enumerate(lines):
                text(c, ln, W / 2, VY + VH + 52 + i * 40, 30, (1, 1, 1), True, 'c', al)
    return surf_to_bgr(s, W, H)


def title_card():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, VW, VH); c = cairo.Context(s)
    c.set_source_rgb(0.97, 0.94, 0.86); c.paint()
    cx, cy, r = VW / 2, 140, 60
    if opt('--logo') == 'shield':                                        # Quarantine Command: an olive shield with a star
        c.set_source_rgb(0.90, 0.88, 0.80); c.paint()
        c.move_to(cx - 55, cy - 60); c.line_to(cx + 55, cy - 60); c.line_to(cx + 55, cy + 5)
        c.curve_to(cx + 55, cy + 45, cx + 20, cy + 60, cx, cy + 75); c.curve_to(cx - 20, cy + 60, cx - 55, cy + 45, cx - 55, cy + 5)
        c.close_path(); c.set_source_rgb(0.33, 0.37, 0.22); c.fill()
        c.set_source_rgb(0.95, 0.92, 0.80)
        for k in range(10):
            an = -math.pi / 2 + k * math.pi / 5; rr = 30 if k % 2 == 0 else 12
            (c.move_to if k == 0 else c.line_to)(cx + math.cos(an) * rr, cy + 5 + math.sin(an) * rr)
        c.close_path(); c.fill()
        text(c, TITLE, cx, 268, 44, (0.20, 0.22, 0.14), True, 'c')
        text(c, SUB, cx, 312, 24, (0.33, 0.37, 0.22), True, 'c')
        return surf_to_bgr(s, VW, VH)
    c.set_source_rgb(0.95, 0.62, 0.20); c.arc(cx, cy + 15, r * 0.6, math.pi, 2 * math.pi); c.close_path(); c.fill()
    c.set_line_width(6)
    for k in range(5):
        an = math.pi + (k + 1) * math.pi / 6
        c.move_to(cx + math.cos(an) * r * 0.78, cy + 15 + math.sin(an) * r * 0.78)
        c.line_to(cx + math.cos(an) * r * 1.08, cy + 15 + math.sin(an) * r * 1.08); c.stroke()
    c.set_source_rgb(0.25, 0.45, 0.28); c.rectangle(cx - 80, cy + 22, 160, 8); c.fill()
    text(c, TITLE, cx, 265, 44, (0.20, 0.17, 0.12), True, 'c')
    text(c, SUB, cx, 312, 24, (0.30, 0.48, 0.30), True, 'c')
    return surf_to_bgr(s, VW, VH)


rng = np.random.default_rng(7)
vig = None
def film_look(f):
    global vig
    f = cv2.GaussianBlur(f, (0, 0), 0.8)
    f = cv2.convertScaleAbs(f, alpha=0.86, beta=20)                    # faded, lifted blacks
    f = cv2.addWeighted(f, 0.92, np.full_like(f, (150, 175, 190)), 0.08, 0)   # a little warm cast
    if vig is None:
        yy, xx = np.mgrid[0:VH, 0:VW]
        d = np.sqrt(((xx - VW / 2) / (VW / 2)) ** 2 + ((yy - VH / 2) / (VH / 2)) ** 2)
        vig = np.clip(1 - 0.22 * d ** 2, 0, 1)[:, :, None].astype(np.float32)
    f = (f.astype(np.float32) * vig)
    n = rng.normal(0, 6, (VH // 2, VW // 2, 1)).astype(np.float32)
    f = f + cv2.resize(n, (VW, VH))[:, :, None]
    return np.clip(f, 0, 255).astype(np.uint8)


frames = [title_card()] * int(TCARD * FPS) if TITLE else []
for cl in CLIPS:
    cap = cv2.VideoCapture(cl)
    while True:
        ok, f = cap.read()
        if not ok: break
        frames.append(cv2.resize(f, (VW, VH), interpolation=cv2.INTER_AREA))
n = len(frames); dur = n / FPS
tmp = OUT[:-4] + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
for i, f in enumerate(frames):
    t = i / FPS
    img = player(t, dur)
    img[VY:VY + VH] = f if '--plain' in a else film_look(f)
    ff.stdin.write(img.tobytes())
ff.stdin.close()
if ff.wait() == 0: os.replace(tmp, OUT)
print('frames', n, 'dur %.2f' % dur)
