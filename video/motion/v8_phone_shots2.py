#!/usr/bin/env python3
"""V8's three phone shots, second try (W306).

Owner, 11 Dec, 11:54: "too much zooming in and out and lot of smudge and cut in picture.
zombie are way too detailed. It should match the character. They don't looks like recorded video at all."
  - the pictures are redrawn with the cast sheets attached (the Walker; the highway zombies)
  - no zooming
  - no cut-out layers: every movement is a smooth local bend of the picture (no edges to smudge)
  - filmed through phonecam.PhoneCam (uneven frame rate, shake, grain, bloom, compression)
  - aired by Channel 6 as a viewer video (broadcast.py): REC screen, VIEWER VIDEO, lower third, ticker

  python3 v8_phone_shots2.py SHOT WORKDIR OUT.mp4 [--stills DIR] [--t0 S] [--rec S]
"""
import math, os, subprocess, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from phonecam import PhoneCam
from broadcast import overlay

SHOT, WD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
STILLS = arg('--stills', '')
T0, REC0 = arg('--t0', 0.0), arg('--rec', 14.0)
FPS, OW, OH, W, H = 24, 720, 1280, 941, 1672
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))

def img(n): return cv2.resize(cv2.imread(os.path.join(WD, n + '.png')), (W, H))
def noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)
def ease(p): return p * p * (3 - 2 * p)

def bend(src, moves):
    """moves: (cx, cy, r, dx, dy, ang_deg, scale). Each bends a soft round region; nothing is cut."""
    mx = gx.copy(); my = gy.copy()
    for cx, cy, r, dx, dy, ang, sc in moves:
        w = np.exp(-((gx - cx) ** 2 + (gy - cy) ** 2) / (2 * r * r))
        a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
        px, py = gx - cx, gy - cy
        # where this point came from: undo scale, rotation, then the shift
        ix = (ca * (px - dx) + sa * (py - dy)) / sc
        iy = (-sa * (px - dx) + ca * (py - dy)) / sc
        mx += w * (ix - px); my += w * (iy - py)
    return cv2.remap(src, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

def dim_lights(f, light, v):
    return (f.astype(np.float32) * (1 - (1 - v) * (.45 + .55 * light))[..., None]).astype(np.uint8)

if SHOT == 'hospital':
    DUR, TA, TC, TD = 5.0, 1.6, 3.0, 4.35
    Z, A, C = img('hs_z'), img('hs_a'), img('hs_c')
    LIGHT = np.clip(cv2.GaussianBlur(((gy < 470) & (gx > 420)).astype(np.float32), (0, 0), 35) * 2, 0, 1)
    LT = "ST. MARY'S HOSPITAL · TONIGHT"
    def world(t):
        if t < TA:
            p = max(0, math.sin(2 * math.pi * 1.2 * (t - .2))) ** 1.5
            f = bend(Z, [(700, 790, 55, 0, -14 * p, 0, 1 + .06 * p), (600, 640, 55, 1.2 * noise(t, 6, 1), 0, 0, 1)])
        elif t < TC:
            ta = t - TA; claw = math.sin(2 * math.pi * 1.0 * ta)
            f = bend(A, [(679, 774, 42, 0, -4 * max(0, claw), 9 * claw, 1 + .04 * max(0, claw)), (600, 640, 55, 1.2 * noise(t, 6, 1), 0, 0, 1)])
        else:
            tc = t - TC; turn = ease(min(1, tc / .6)); back = ease(min(1, tc / 1.0))
            f = bend(C, [(760, 690, 80, -4 * turn, 0, -5 * turn + 1.2 * noise(t, 3, 2), 1),
                         (607, 619, 60, 1.5 * noise(t, 7, 3), -5 * back, 0, 1 - .03 * back)])
        for a0, a1, v in ((.7, .77, .55), (2.4, 2.46, .5), (3.4, 3.52, .35), (3.8, 3.85, .6)):
            if a0 <= t < a1: f = dim_lights(f, LIGHT, v)
        return f
    JOLTS = (TA, TC)

elif SHOT == 'street':
    DUR, TB, TD = 5.0, 2.0, 4.4
    A, B = img('st_a'), img('st_b')
    LT = 'ELM STREET · MINUTES AGO'
    def world(t):
        if t < TB:
            sw = math.sin(2 * math.pi * 1.3 * t)
            f = bend(A, [(548, 833, 120, 6 * sw, 2 * noise(t, 3, 1), 3 * sw, 1),
                         (524, 702, 40, 5 * max(0, sw), 2, -6 * sw, 1), (619, 714, 40, 4 * sw, 0, 7 * sw, 1)])
        else:
            tb = t - TB; tear = math.sin(2 * math.pi * 1.0 * tb) * min(1, tb / .3)
            f = bend(B, [(500, 900, 120, 2 * noise(t, 4, 2), 1.5 * noise(t, 3, 3), 1.5 * tear, 1),
                         (476, 833, 38, 4 * tear, 2 * abs(tear), 8 * tear, 1),
                         (595, 845, 36, -3 * tear, -2, -9 * math.sin(2 * math.pi * 1.4 * tb), 1)])
        return f
    JOLTS = (TB,)

elif SHOT == 'highway':
    DUR, TB, TD = 4.6, 2.7, 4.05
    A, B = img('hw_a'), img('hw_b')
    LT = 'ROUTE 9 · THE ROAD OUT OF THE VALLEY'
    def world(t):
        if t < TB:
            run = t / TB
            bF = abs(math.sin(2 * math.pi * 2.0 * t + 1)); bW = abs(math.sin(2 * math.pi * 2.3 * t))
            f = bend(A, [(429, 595, 120, 6 * run, 12 * run + 3 * abs(math.sin(2 * math.pi * 1.5 * t)), 1.5 * noise(t, 2, 1), 1 + .05 * run),
                         (262, 905, 160, -25 * run, -7 * bW + 20 * run, 2 * math.sin(2 * math.pi * 2.3 * t), 1 + .08 * run),
                         (690, 952, 210, 30 * run, -9 * bF + 25 * run, 1.5 * math.sin(2 * math.pi * 2.0 * t + 1), 1 + .10 * run)])
        else:
            tb = t - TB
            push = math.sin(2 * math.pi * 1.5 * tb)
            f = bend(B, [(583, 786, 130, 2 * noise(tb, 3, 2), 2 * push, 2.5 * noise(tb, 2.5, 3), 1 + .03 * max(0, push))])
        return f
    JOLTS = (TB,)
else:
    sys.exit('shot?')

cam = PhoneCam(seed={'hospital': 3, 'street': 5, 'highway': 7}[SHOT])
def jolt(t): return max([math.exp(-(t - j) * 7) * 1.2 if t >= j else 0 for j in JOLTS])
def frame(t):
    f = cam.film(world, t, jolt, TD, DUR)
    f = cv2.resize(f, (OW, int(H * OW / W)), interpolation=cv2.INTER_AREA)
    pad = OH - f.shape[0]
    if pad > 0: f = cv2.copyMakeBorder(f, pad // 2, pad - pad // 2, 0, 0, cv2.BORDER_REPLICATE)
    return overlay(f[:OH], t, T0 + t, 'viewer', 'BREAKING NEWS', LT, None, rec0=REC0, drop=TD)

N = int(round(FPS * DUR))
if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for k in range(6):
        t = (k + .5) * DUR / 6
        cv2.imwrite(os.path.join(STILLS, f'{SHOT}_{k}.png'), frame(t))
    sys.exit(0)
tmp = OUT + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{OW}x{OH}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
                       '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
for i in range(N):
    ff.stdin.write(frame(i / FPS).tobytes())
ff.stdin.close()
if ff.wait() == 0:
    os.replace(tmp, OUT)
