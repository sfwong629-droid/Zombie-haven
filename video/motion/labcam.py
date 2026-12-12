#!/usr/bin/env python3
"""V26, Helix's lab film "Subject 14": the observation camera's look (W306).

CLIPS-PHONE V26: a cold lab video with the date in the corner; Month 1, Year 6, Year 9, the covered
body whose sheet moves, the lab light goes out. Only the dates and a label on screen; no narrator.

  python3 labcam.py OUT.mp4 M1.mp4 Y6.mp4 Y9_STILL.png END.mp4

Writes a 1280x720 film (24 fps) that drivefile.py then shows in the phone's player.
"""
import sys, os, subprocess, math
import numpy as np, cv2, cairocffi as cairo

W, H, FPS = 1280, 720, 24
OUT, M1, Y6, Y9, END = sys.argv[1:6]
F = 'Inter'
rng = np.random.default_rng(14)


def read(p, t0, t1):
    cap = cv2.VideoCapture(p); out = []
    i = 0
    while True:
        ok, f = cap.read()
        if not ok: break
        t = i / FPS; i += 1
        if t0 <= t < t1: out.append(cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA))
    return out


def still(p, sec):
    f = cv2.resize(cv2.imread(p), (W, H), interpolation=cv2.INTER_AREA)
    return [f] * int(sec * FPS)


# (frames, label, first day, hour, minute)
shots = [
    (read(M1, 0.6, 3.8), 'MONTH 1', 31, 12, 4),
    (read(Y6, 0.4, 3.6), 'YEAR 6', 2214, 12, 7),
    (still(Y9, 2.4), 'YEAR 9', 3301, 12, 2),
    (read(END, 0.0, 5.04), '', 3302, 3, 41),
]


def overlay(label, day, hh, mm, ss, rec_on, label_a):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    c.select_font_face('DejaVu Sans Mono', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    def t(x, y, txt, size, a=0.9, align='l'):
        c.set_font_size(size); w = c.text_extents(txt)[4]
        if align == 'r': x -= w
        if align == 'c': x -= w / 2
        c.set_source_rgba(0, 0, 0, 0.6 * a); c.move_to(x + 2, y + 2); c.show_text(txt)
        c.set_source_rgba(0.92, 0.95, 0.95, a); c.move_to(x, y); c.show_text(txt)
    t(34, 52, 'CAM 2', 30)
    if rec_on:
        c.set_source_rgba(0.9, 0.1, 0.1, 0.95); c.arc(W - 150, 42, 10, 0, 2 * math.pi); c.fill()
    t(W - 130, 52, 'REC', 30)
    t(34, H - 34, 'HELIX · LONG-TERM STUDY · SUBJECT 14', 24, 0.85)
    t(W - 34, H - 34, 'DAY %04d  %02d:%02d:%02d' % (day, hh, mm, ss), 24, 0.85, 'r')
    if label and label_a > 0:
        t(W / 2, 120, label, 56, label_a, 'c')
    buf = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)
    return buf[:, :, :3].astype(np.float32), (buf[:, :, 3:4].astype(np.float32) / 255.0)


def cam_look(f, dark=1.0):
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    g3 = cv2.cvtColor(g, cv2.COLOR_GRAY2BGR).astype(np.float32)
    cold = g3 * np.array([1.06, 1.0, 0.9], np.float32)                    # cold blue-grey
    x = cv2.addWeighted(f.astype(np.float32), 0.25, cold, 0.75, 0) * dark
    x = cv2.GaussianBlur(x, (0, 0), 0.9)
    n = rng.normal(0, 9, (H // 2, W // 2)).astype(np.float32)
    x += cv2.resize(n, (W, H))[:, :, None]
    x[::3] *= 0.93                                                        # faint scan lines
    return x


tmp = OUT[:-4] + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
gi = 0
for si, (frames, label, day, hh, mm) in enumerate(shots):
    n = len(frames)
    last = si == len(shots) - 1
    for i, f in enumerate(frames):
        t = i / FPS
        dark = 1.0
        if last:                                                          # the light goes out: two flickers, then black
            tl = n / FPS - t
            if tl < 1.1: dark = 0.0 if (tl < 0.35 or 0.6 < tl < 0.75) else 0.55
        if si == 2 and rng.random() < 0.08: dark = 0.8                    # Year 9: the light flickers
        x = cam_look(f, dark)
        la = min(1.0, t / 0.2, max(0.0, (1.6 - t) / 0.3)) if label else 0
        sec = int(t) + 11
        ov, al = overlay(label, day, hh, mm, sec, (gi // 12) % 2 == 0, la)
        x = x * (1 - al) + ov * al
        if i < 3 and si > 0: x *= 0.35 + 0.2 * i                          # a short drop-out between recordings
        ff.stdin.write(np.clip(x, 0, 255).astype(np.uint8).tobytes()); gi += 1
    if last:                                                              # hold black, the REC dot still blinking
        for j in range(int(1.0 * FPS)):
            x = np.zeros((H, W, 3), np.float32) + rng.normal(0, 4, (H, W, 1)).astype(np.float32)
            ov, al = overlay('', day, hh, mm, int((n + j) / FPS) + 11, (gi // 12) % 2 == 0, 0)
            x = x * (1 - al) + ov * al
            ff.stdin.write(np.clip(x, 0, 255).astype(np.uint8).tobytes()); gi += 1
ff.stdin.close()
if ff.wait() == 0: os.replace(tmp, OUT)
print('frames', gi, 'dur %.2f' % (gi / FPS))
