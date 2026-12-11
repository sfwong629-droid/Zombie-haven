#!/usr/bin/env python3
"""V8 shot 1, Hal at the Channel 6 desk, as a layered motion comic (W306).

Three approved ChatGPT pictures of the same shot (B and C aligned to A):
  A  v8_1_hal_desk.png      he reads, scared            0.0 - 3.7 s
  B  v8_1_hal_b_stare.png   papers down, stares at us   3.7 - 6.7 s
  C  v8_1_hal_c_bang.png    a bang off-camera; he snaps round, papers crumpled, light dims  6.7 - 8.0 s
His mouth swaps between ChatGPT mouth shapes (closed, oh, open) in time with his
lines, shown as captions (no voice).
Layers per picture: his head (turns from the neck) and his hands with the papers.
Over it: the ambulance's lights flash on the monitor, the studio light flickers,
a slow push-in, a jolt on the bang. 720x1280, 24 fps, 6 s, no sound.

  python3 v8_hal_layers.py WORKDIR OUT.mp4 [--stills DIR]
WORKDIR holds a.png, b.png, c.png and the masks {a,b,c}_{head,paper}.png.
"""
import math, os, subprocess, sys
import numpy as np, cv2, re, cairocffi as cairo

WD, OUT = sys.argv[1], sys.argv[2]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
FPS, DUR, OW, OH = 24, 8.0, 720, 1280
N = int(FPS * DUR)
T_B, T_C = 3.7, 6.7

def load(k):
    b = cv2.imread(os.path.join(WD, k + '.png')); H, W = b.shape[:2]
    uni = np.zeros((H, W), np.uint8); L = {}
    for n in ('head', 'paper'):
        a = cv2.imread(os.path.join(WD, f'{k}_{n}.png'), 0); uni |= a
        L[n] = cv2.GaussianBlur(a, (5, 5), 0).astype(np.float32) / 255
    plate = cv2.inpaint(b, cv2.dilate(uni, np.ones((13, 13), np.uint8)), 15, cv2.INPAINT_TELEA)
    return b, plate, L

P = {k: load(k) for k in 'abc'}
# mouth shapes: the same picture with only the mouth redrawn (ChatGPT), lined up on the face
MOUTH = {'a': {'open': P['a'][0], 'oh': cv2.imread(os.path.join(WD, 'v_a_oh.png')), 'closed': cv2.imread(os.path.join(WD, 'v_a_closed.png'))},
         'b': {'closed': P['b'][0], 'oh': cv2.imread(os.path.join(WD, 'v_b_mid.png')), 'open': cv2.imread(os.path.join(WD, 'v_b_open.png'))}}

# his lines: (start, end, picture, words); the mouth follows the syllables
LINES = [(0.25, 1.05, 'a', 'Good evening.'),
         (1.35, 3.55, 'a', "We are getting reports from St. Mary's Hospital tonight."),
         (3.95, 5.35, 'b', "We don't know yet what we are seeing."),
         (5.50, 6.65, 'b', 'Police are asking people to stay indoors.')]
def syllables(text):
    out = []
    for w in re.findall(r"[A-Za-z']+", text):
        for v in re.findall(r'[aeiouy]+', w.lower()) or ['a']:
            out.append('oh' if v[0] in 'ou' else 'open')
    return out
SYL = []
for t0, t1, k, text in LINES:
    sy = syllables(text); d = (t1 - t0) / len(sy)
    for n, shape in enumerate(sy):
        SYL.append((t0 + n * d, t0 + n * d + d * .62, shape))
def mouth(t, k):
    rest = 'open' if k == 'a' else 'closed'          # A's face is drawn mid-word; B's is closed
    talking = any(t0 <= t < t1 for t0, t1, kk, _ in LINES if kk == k)
    if not talking:
        return 'closed' if k == 'a' else 'closed'
    for a, b, shape in SYL:
        if a <= t < b: return shape
    return 'closed'
def caption(t):
    for t0, t1, k, text in LINES:
        if t0 - .1 <= t < t1 + .35: return text
    return None
H, W = P['a'][0].shape[:2]
NECK = {'a': (360, 860), 'b': (350, 850), 'c': (400, 845)}
HANDS = {'a': (390, 1320), 'b': (390, 1370), 'c': (350, 1330)}

def place(canvas, src, alpha, ang, dx, dy, pivot):
    M = cv2.getRotationMatrix2D(pivot, ang, 1.0); M[0, 2] += dx; M[1, 2] += dy
    s = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)

def noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)

def ease(p): return p * p * (3 - 2 * p)

gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
def blob(x, y, r): return np.exp(-((gx - x) ** 2 + (gy - y) ** 2) / (2 * r * r)).astype(np.float32)
RED, BLUE = blob(615, 580, 55), blob(895, 610, 60)          # the ambulance's lights on the monitor
MON = np.zeros((H, W), np.float32); MON[285:712, 508:935] = 1
MON = cv2.GaussianBlur(MON, (0, 0), 3)
LAMP = np.clip(blob(430, 130, 90) + blob(400, 420, 230) * .8, 0, 1)   # the studio light and its beam

def render(i):
    t = i / FPS
    k = 'a' if t < T_B else 'b' if t < T_C else 'c'
    src, plate, L = P[k]
    if k in MOUTH: src = MOUTH[k][mouth(t, k)]
    f = plate.copy()
    if k == 'a':
        # reading: small nervous head shakes, the papers trembling
        ha = 1.2 * noise(t, .8, 1); hy = .8 * math.sin(2 * math.pi * .5 * t)
        pa, px, py = .6 * noise(t, 7, 2), 1.3 * noise(t, 9, 3), 1.0 * noise(t, 8, 4)
    elif k == 'b':
        tb = t - T_B
        # the stare: very still, one hard swallow
        sw = math.exp(-((tb - .15) / .18) ** 2)
        ha = .4 * noise(t, .5, 5); hy = 4 * sw
        pa, px, py = .2 * noise(t, 6, 6), .6 * noise(t, 8, 7), .5 * noise(t, 7, 8)
    else:
        tc = t - T_C
        # the bang: a jerk round on the cut, then shaking
        j = math.exp(-tc * 6)
        ha = -1.8 * j + .6 * noise(t, 5, 9); hy = -3 * j + .8 * noise(t, 6, 15)
        pa, px, py = 1.0 * noise(t, 11, 10) + 2 * j, 2.4 * noise(t, 13, 11), 2 * noise(t, 12, 12)
    f = place(f, src, L['paper'], pa, px, py, HANDS[k])
    f = place(f, src, L['head'], ha, 0, hy, NECK[k])
    ff = f.astype(np.float32)
    # the ambulance's lights flash, red and blue in turn
    r = max(0, math.sin(2 * math.pi * 1.6 * t)) ** 2; b = max(0, math.sin(2 * math.pi * 1.6 * t + math.pi)) ** 2
    ff += (RED * r * .55)[..., None] * np.array([40, 40, 255], np.float32) * MON[..., None]
    ff += (BLUE * b * .6)[..., None] * np.array([255, 90, 40], np.float32) * MON[..., None]
    ff += ((r * 6 + b * 6) * MON)[..., None] * np.array([1, 1, 1], np.float32) * .0
    # the studio light: steady, a stutter when he stares, flickering after the bang
    fl = 1.0
    if 6.10 <= t < 6.17: fl = .55
    if t >= T_C:
        tc = t - T_C
        fl = .35 if tc < .08 else (.6 + .4 * (0.5 + 0.5 * math.sin(tc * 37) * math.sin(tc * 13)))
    if fl < 1:
        ff *= (1 - (1 - fl) * (.25 + .75 * LAMP))[..., None]
    f = np.clip(ff, 0, 255).astype(np.uint8)
    # camera: a slow push in on him, a little handheld drift, a jolt on the bang
    p = ease(t / DUR)
    j = math.exp(-(t - T_C) * 6) if t >= T_C else 0
    s = 1 + .07 * p + .04 * j
    cx, cy = 360, 760
    shx = 2.5 * noise(t, .4, 13) + 9 * j * math.sin(t * 50)
    shy = 2.0 * noise(t, .35, 14) + 6 * j * math.cos(t * 43)
    M = np.array([[s, 0, cx - s * cx + shx], [0, s, cy - s * cy + shy]], np.float32)
    f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    f = cv2.resize(f, (OW, int(H * OW / W)), interpolation=cv2.INTER_AREA)
    pad = OH - f.shape[0]
    if pad > 0:
        f = cv2.copyMakeBorder(f, pad // 2, pad - pad // 2, 0, 0, cv2.BORDER_REPLICATE)
    f = f[:OH]
    cap = caption(t)
    if cap and not os.environ.get('ZH_NOCAP'): f = draw_caption(f, cap)
    return f

def draw_caption(f, text):
    h, w = f.shape[:2]
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); ctx = cairo.Context(surf)
    ctx.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(34)
    words, lines, cur = text.split(), [], ''
    for wd in words:
        trial = (cur + ' ' + wd).strip()
        if ctx.text_extents(trial)[4] > w - 120 and cur: lines.append(cur); cur = wd
        else: cur = trial
    lines.append(cur)
    y = h - 70 - 44 * (len(lines) - 1)
    for ln in lines:
        x = (w - ctx.text_extents(ln)[4]) / 2
        ctx.move_to(x, y); ctx.text_path(ln)
        ctx.set_source_rgba(0, 0, 0, .9); ctx.set_line_width(6); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke_preserve()
        ctx.set_source_rgb(1, 1, 1); ctx.fill(); y += 44
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(h, surf.get_stride() // 4, 4)[:, :w]
    a = buf[:, :, 3:4].astype(np.float32) / 255
    return np.clip(f.astype(np.float32) * (1 - a) + buf[:, :, :3], 0, 255).astype(np.uint8)

if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for t in (0.5, 2.0, 2.2, 4.3, 4.5, 6.0, 6.8, 7.6):
        cv2.imwrite(os.path.join(STILLS, f'still_{t:.2f}.png'), render(int(round(t * FPS))))
    sys.exit(0)

tmp = OUT + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{OW}x{OH}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                       '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
for i in range(N):
    ff.stdin.write(render(i).tobytes())
ff.stdin.close()
if ff.wait() == 0:
    os.replace(tmp, OUT)
