#!/usr/bin/env python3
"""V8 shot 1, Hal at the Channel 6 desk, as a layered motion comic (W306).

Three approved ChatGPT pictures of the same shot (B and C aligned to A):
  A  v8_1_hal_desk.png      he reads, scared            0.0 - 2.4 s
  B  v8_1_hal_b_stare.png   papers down, stares at us   2.4 - 4.4 s
  C  v8_1_hal_c_bang.png    a bang off-camera; he snaps round, papers crumpled, light dims  4.4 - 6.0 s
Layers per picture: his head (turns from the neck) and his hands with the papers.
Over it: the ambulance's lights flash on the monitor, the studio light flickers,
a slow push-in, a jolt on the bang. 720x1280, 24 fps, 6 s, no sound.

  python3 v8_hal_layers.py WORKDIR OUT.mp4 [--stills DIR]
WORKDIR holds a.png, b.png, c.png and the masks {a,b,c}_{head,paper}.png.
"""
import math, os, subprocess, sys
import numpy as np, cv2

WD, OUT = sys.argv[1], sys.argv[2]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
FPS, DUR, OW, OH = 24, 6.0, 720, 1280
N = int(FPS * DUR)
T_B, T_C = 2.4, 4.4

def load(k):
    b = cv2.imread(os.path.join(WD, k + '.png')); H, W = b.shape[:2]
    uni = np.zeros((H, W), np.uint8); L = {}
    for n in ('head', 'paper'):
        a = cv2.imread(os.path.join(WD, f'{k}_{n}.png'), 0); uni |= a
        L[n] = cv2.GaussianBlur(a, (5, 5), 0).astype(np.float32) / 255
    plate = cv2.inpaint(b, cv2.dilate(uni, np.ones((13, 13), np.uint8)), 15, cv2.INPAINT_TELEA)
    return b, plate, L

P = {k: load(k) for k in 'abc'}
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
    f = plate.copy()
    if k == 'a':
        # reading: small nervous head shakes, the papers trembling
        ha = 1.2 * noise(t, .8, 1); hy = .8 * math.sin(2 * math.pi * .5 * t)
        pa, px, py = .6 * noise(t, 7, 2), 1.3 * noise(t, 9, 3), 1.0 * noise(t, 8, 4)
    elif k == 'b':
        tb = t - T_B
        # the stare: very still, one hard swallow
        sw = math.exp(-((tb - 1.0) / .18) ** 2)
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
    if 3.55 <= t < 3.62: fl = .55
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
    return f[:OH]

if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for t in (0.5, 2.0, 3.0, 3.6, 4.45, 5.5):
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
