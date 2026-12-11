#!/usr/bin/env python3
"""V8 shot 2, St. Mary's corridor, as a layered motion comic (W306). Shaky phone footage.

Three ChatGPT pictures of the same shot (aligned to A):
  Z  the bag zipped shut; a hand presses out from inside      0.0 - 1.5 s
  A  v8_2_hospital.png: the hand claws out through the zip     1.5 - 2.9 s
  C  the bag torn open, the dead man sits up and turns; the nurse screams   2.9 - 4.6 s
Layers: the hand (A), the nurse (Z, A, C), his head and his grip on the rail (C).
The bag bulges (a warp), the corridor lights flicker, the phone shakes, and on her
scream the phone drops: a fast tumble to black. 720x1280, 24 fps, 4.6 s, no sound.

  python3 v8_hospital_layers.py WORKDIR OUT.mp4 [--stills DIR]
"""
import math, os, subprocess, sys
import numpy as np, cv2

WD, OUT = sys.argv[1], sys.argv[2]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
FPS, DUR, OW, OH = 24, 4.6, 720, 1280
N = int(round(FPS * DUR))
T_A, T_C, T_DROP = 1.5, 2.9, 3.95

def load(k, names):
    b = cv2.imread(os.path.join(WD, k + '.png')); H, W = b.shape[:2]
    uni = np.zeros((H, W), np.uint8); L = {}
    for n in names:
        a = cv2.imread(os.path.join(WD, f'{k}_{n}.png'), 0); uni |= a
        L[n] = cv2.GaussianBlur(a, (5, 5), 0).astype(np.float32) / 255
    plate = cv2.inpaint(b, cv2.dilate(uni, np.ones((13, 13), np.uint8)), 15, cv2.INPAINT_TELEA)
    return b, plate, L

P = {'z': load('z', ['nurse']), 'a': load('a', ['nurse', 'hand']), 'c': load('c', ['nurse', 'head', 'grip'])}
H, W = P['a'][0].shape[:2]
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))

def place(canvas, src, alpha, ang, dx, dy, pivot, sc=1.0):
    M = cv2.getRotationMatrix2D(pivot, ang, sc); M[0, 2] += dx; M[1, 2] += dy
    s = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)

def noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)

def ease(p): return p * p * (3 - 2 * p)

BULGE = np.exp(-((gx - 580) ** 2 / (2 * 120 ** 2) + (gy - 960) ** 2 / (2 * 95 ** 2))).astype(np.float32)
def bulge(img, amt):
    # push the bag up toward the camera: the fabric over the hand swells
    my = (gy + amt * BULGE * 26).astype(np.float32)
    mx = (gx + amt * BULGE * (gx - 580) * .06).astype(np.float32)
    out = cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    sh = (BULGE * amt * 18)[..., None]           # a little lighter on top, as the fabric stretches
    return np.clip(out.astype(np.float32) + sh, 0, 255).astype(np.uint8)

LIGHTS = np.zeros((H, W), np.float32)
for (x0, y0, x1, y1) in ((450, 30, 790, 100), (480, 320, 630, 355), (490, 425, 580, 445)):
    LIGHTS[y0:y1, x0:x1] = 1
LIGHTS = np.clip(cv2.GaussianBlur(LIGHTS, (0, 0), 40) * 3, 0, 1)

def render(i):
    t = i / FPS
    k = 'z' if t < T_A else 'a' if t < T_C else 'c'
    src, plate, L = P[k]
    f = plate.copy()
    trem = 1.2 * noise(t, 6, 1)
    if k == 'z':
        f = place(f, src, L['nurse'], .4 * noise(t, 5, 2), trem, 0, (630, 735))
        pulse = max(0, math.sin(2 * math.pi * 1.3 * (t - .1))) ** 1.5
        f = bulge(f, pulse)
    elif k == 'a':
        ta = t - T_A
        f = place(f, src, L['nurse'], .5 * noise(t, 5, 2), trem, 0, (630, 735))
        # the fingers claw: the hand reaches up and curls back
        claw = math.sin(2 * math.pi * 1.1 * ta)
        f = place(f, src, L['hand'], 5 * claw, 0, -6 * max(0, claw), (430, 1140), 1 + .03 * max(0, claw))
    else:
        tc = t - T_C
        # she backs off down the corridor, screaming
        back = ease(min(1, tc / 1.2))
        f = place(f, src, L['nurse'], .8 * noise(t, 7, 3), 1.2 * noise(t, 9, 4), -4 * back, (650, 730), 1 - .02 * back)
        # he turns his head toward her, a twitch in it; his hand tightens on the rail
        turn = ease(min(1, tc / .7))
        f = place(f, src, L['grip'], 1.5 * noise(t, 8, 5), 0, 0, (850, 960))
        f = place(f, src, L['head'], -2.2 * turn + .7 * noise(t, 4, 6), 1 * turn, 0, (450, 830))
    # the corridor lights stutter
    fl = 1.0
    for a0, a1, v in ((0.55, 0.62, .55), (2.2, 2.26, .5), (3.2, 3.32, .35), (3.5, 3.55, .6)):
        if a0 <= t < a1: fl = v
    if fl < 1:
        f = (f.astype(np.float32) * (1 - (1 - fl) * (.45 + .55 * LIGHTS))[..., None]).astype(np.uint8)
    # the phone: a shaky hand, a flinch on each cut, then it drops
    fl_a = math.exp(-(t - T_A) * 8) if t >= T_A else 0
    fl_c = math.exp(-(t - T_C) * 7) if t >= T_C else 0
    shx = 6 * noise(t, 1.3, 7) + 10 * fl_a * math.sin(t * 60) + 16 * fl_c * math.sin(t * 55)
    shy = 5 * noise(t, 1.1, 8) + 8 * fl_a * math.cos(t * 51) + 12 * fl_c * math.cos(t * 47)
    ang = 1.0 * noise(t, .7, 9) + 2.0 * fl_c
    s = 1.04 + .04 * ease(t / DUR) + .03 * fl_c
    if t >= T_DROP:
        d = (t - T_DROP) / (DUR - T_DROP)
        ang += 70 * d * d; shy += 900 * d * d; shx -= 200 * d * d; s += .3 * d
    M = cv2.getRotationMatrix2D((W / 2, H * .55), ang, s); M[0, 2] += shx; M[1, 2] += shy
    f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(12, 12, 14))
    if t >= T_DROP:
        d = (t - T_DROP) / (DUR - T_DROP)
        k_ = int(1 + 30 * d) | 1
        f = cv2.blur(f, (3, k_))                                     # motion blur as it falls
        f = (f.astype(np.float32) * max(0, 1 - d * 1.25)).astype(np.uint8)
    f = cv2.resize(f, (OW, int(H * OW / W)), interpolation=cv2.INTER_AREA)
    pad = OH - f.shape[0]
    if pad > 0:
        f = cv2.copyMakeBorder(f, pad // 2, pad - pad // 2, 0, 0, cv2.BORDER_REPLICATE)
    return f[:OH]

if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for t in (0.3, 1.0, 1.8, 2.5, 3.0, 3.7, 4.2):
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
