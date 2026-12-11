#!/usr/bin/env python3
"""A clip shown as a sponsored post in the phone's feed app (W306, V1).

Owner, 11 Dec, 16:32, on how V1 reaches the player: "I like A" (a sponsored post in a feed).
16:27: "i don't want to shown forever fresh right at the beginning of the game, its too obvious":
the post names the company (Sunnyside Foods), never the tin's brand.

  python3 feedpost.py IN.mp4 OUT.mp4 [--end SECONDS]   (IN is a square clip)

The frame is drawn once (cairo); each frame of the clip is placed in the post's square.
--end adds a held end card inside the square (the advert's own last card), SECONDS long.
"""
import sys, subprocess, math
import numpy as np, cv2, cairocffi as cairo

W, H = 720, 1280
F = 'Inter'
TOP = 64 + 58 + 66          # status strip + app header + post header
SQ = 720                    # the video square
a = sys.argv
IN, OUT = a[1], a[2]
END = float(a[a.index('--end') + 1]) if '--end' in a else 0.0


def txt(c, s, x, y, size, rgb, bold=False, align='l'):
    c.select_font_face(F, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); w = c.text_extents(s)[4]
    if align == 'c': x -= w / 2
    if align == 'r': x -= w
    c.set_source_rgb(*rgb); c.move_to(x, y); c.show_text(s); return w


def rrect(c, x, y, w, h, r):
    c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); c.close_path()


def heart(c, x, y, s):
    c.move_to(x, y + s * 0.3)
    c.curve_to(x, y - s * 0.1, x - s * 0.55, y - s * 0.1, x - s * 0.55, y + s * 0.25)
    c.curve_to(x - s * 0.55, y + s * 0.55, x, y + s * 0.8, x, y + s * 0.95)
    c.curve_to(x, y + s * 0.8, x + s * 0.55, y + s * 0.55, x + s * 0.55, y + s * 0.25)
    c.curve_to(x + s * 0.55, y - s * 0.1, x, y - s * 0.1, x, y + s * 0.3); c.close_path()


def sun_logo(c, cx, cy, r):
    c.set_source_rgb(0.98, 0.93, 0.80); c.arc(cx, cy, r, 0, 2 * math.pi); c.fill()
    c.set_source_rgb(0.95, 0.62, 0.20)
    c.arc(cx, cy + r * 0.25, r * 0.42, math.pi, 2 * math.pi); c.close_path(); c.fill()
    c.set_line_width(r * 0.1)
    for k in range(5):
        an = math.pi + (k + 1) * math.pi / 6
        c.move_to(cx + math.cos(an) * r * 0.55, cy + r * 0.25 + math.sin(an) * r * 0.55)
        c.line_to(cx + math.cos(an) * r * 0.78, cy + r * 0.25 + math.sin(an) * r * 0.78); c.stroke()
    c.set_source_rgb(0.35, 0.55, 0.30); c.rectangle(cx - r * 0.6, cy + r * 0.3, r * 1.2, r * 0.1); c.fill()


def frame_layer():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    c.set_source_rgb(1, 1, 1); c.paint()
    # status strip
    txt(c, '9:41', 34, 42, 24, (0.07, 0.07, 0.07), True)
    for i in range(4):
        c.rectangle(560 + i * 11, 40 - 6 - i * 5, 7, 6 + i * 5); c.fill()
    rrect(c, 620, 24, 46, 22, 6); c.set_line_width(2); c.stroke(); c.rectangle(624, 28, 32, 14); c.fill()
    # app header
    txt(c, 'Feed', 30, 64 + 40, 34, (0.07, 0.07, 0.07), True)
    c.set_source_rgb(0.9, 0.9, 0.9); c.rectangle(0, 64 + 57, W, 1); c.fill()
    # post header
    y0 = 64 + 58
    sun_logo(c, 52, y0 + 33, 24)
    c.set_source_rgb(0.85, 0.85, 0.85); c.set_line_width(1.5); c.arc(52, y0 + 33, 24, 0, 2 * math.pi); c.stroke()
    txt(c, 'Sunnyside Foods', 88, y0 + 29, 24, (0.07, 0.07, 0.07), True)
    txt(c, 'Sponsored', 88, y0 + 55, 20, (0.50, 0.50, 0.50))
    for k in range(3):
        c.set_source_rgb(0.2, 0.2, 0.2); c.arc(660 + k * 12, y0 + 33, 3, 0, 2 * math.pi); c.fill()
    # under the video
    y = TOP + SQ
    c.set_source_rgb(0.96, 0.96, 0.96); c.rectangle(0, y, W, 62); c.fill()
    txt(c, 'Learn more', 28, y + 40, 24, (0.13, 0.50, 0.30), True); txt(c, '›', 690, y + 41, 32, (0.13, 0.50, 0.30), True, 'r')
    y += 62
    c.set_source_rgb(0.1, 0.1, 0.1); c.set_line_width(2.5)
    heart(c, 44, y + 22, 30); c.stroke()
    txt(c, '2,481', 72, y + 44, 22, (0.1, 0.1, 0.1))
    rrect(c, 160, y + 20, 30, 24, 10); c.stroke(); c.move_to(168, y + 44); c.line_to(164, y + 52); c.line_to(176, y + 44); c.stroke()
    txt(c, '312', 200, y + 44, 22, (0.1, 0.1, 0.1))
    c.move_to(268, y + 34); c.line_to(296, y + 20); c.line_to(290, y + 48); c.close_path(); c.stroke()
    y += 92
    w = txt(c, 'Sunnyside Foods', 28, y, 22, (0.07, 0.07, 0.07), True)
    txt(c, '  Dinner, sorted. Real food, no fuss.', 28 + w, y, 22, (0.15, 0.15, 0.15))
    y += 38
    w = txt(c, 'jess_k', 28, y, 21, (0.07, 0.07, 0.07), True); txt(c, '  the little one with stew on her face', 28 + w, y, 21, (0.2, 0.2, 0.2))
    y += 34
    w = txt(c, 'dadof3', 28, y, 21, (0.07, 0.07, 0.07), True); txt(c, '  honestly this is every night at ours', 28 + w, y, 21, (0.2, 0.2, 0.2))
    y += 30
    txt(c, 'View all 312 comments', 28, y, 20, (0.55, 0.55, 0.55))
    # next post peeking
    y += 26
    c.set_source_rgb(0.94, 0.94, 0.94); c.rectangle(0, y, W, 10); c.fill()
    c.set_source_rgb(0.55, 0.68, 0.75); c.arc(52, y + 48, 24, 0, 2 * math.pi); c.fill()
    txt(c, 'L', 52, y + 56, 24, (1, 1, 1), True, 'c')
    txt(c, 'lena.r', 88, y + 44, 24, (0.07, 0.07, 0.07), True); txt(c, '2 h', 88, y + 70, 20, (0.5, 0.5, 0.5))
    buf = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, :3].copy()
    return buf


def mute_badge(img):
    x, y = SQ - 64, TOP + SQ - 64
    ov = img.copy(); cv2.circle(ov, (x + 22, y + 22), 22, (0, 0, 0), -1, cv2.LINE_AA)
    img[:] = cv2.addWeighted(ov, 0.55, img, 0.45, 0)
    pts = np.array([[x + 10, y + 17], [x + 16, y + 17], [x + 24, y + 10], [x + 24, y + 34], [x + 16, y + 27], [x + 10, y + 27]], np.int32)
    cv2.fillPoly(img, [pts], (255, 255, 255), cv2.LINE_AA)
    cv2.line(img, (x + 28, y + 16), (x + 36, y + 28), (255, 255, 255), 2, cv2.LINE_AA)
    cv2.line(img, (x + 36, y + 16), (x + 28, y + 28), (255, 255, 255), 2, cv2.LINE_AA)


def end_card():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, SQ, SQ); c = cairo.Context(s)
    c.set_source_rgb(0.98, 0.95, 0.88); c.paint()
    sun_logo(c, SQ / 2, 250, 90)
    txt(c, 'Dinner, sorted.', SQ / 2, 440, 54, (0.20, 0.17, 0.12), True, 'c')
    txt(c, 'Sunnyside Foods', SQ / 2, 500, 28, (0.35, 0.50, 0.30), True, 'c')
    return np.frombuffer(s.get_data(), np.uint8).reshape(SQ, SQ, 4)[:, :, :3].copy()


base = frame_layer()
cap = cv2.VideoCapture(IN); fps = cap.get(cv2.CAP_PROP_FPS) or 24
frames = []
while True:
    ok, f = cap.read()
    if not ok: break
    frames.append(cv2.resize(f, (SQ, SQ), interpolation=cv2.INTER_AREA))
card = end_card()
fade = int(0.4 * fps)
seq = frames + [card] * int(END * fps)
tmp = OUT[:-4] + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
n0 = len(frames)
for i, f in enumerate(seq):
    if END and n0 - fade <= i < n0 + fade:          # crossfade into the end card
        k = (i - (n0 - fade)) / (2 * fade)
        a_ = frames[min(i, n0 - 1)]
        f = cv2.addWeighted(a_, 1 - k, card, k, 0)
    img = base.copy(); img[TOP:TOP + SQ, :] = f
    if i < n0: mute_badge(img)
    ff.stdin.write(img.tobytes())
ff.stdin.close()
if ff.wait() == 0:
    import os; os.replace(tmp, OUT)
