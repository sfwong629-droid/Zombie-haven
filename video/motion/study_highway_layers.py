#!/usr/bin/env python3
"""Study test (W306): the running scene built from layers drawn whole on green.
Layers, back to front: the empty road, the dead, the woman, the father and girl, the car's inside.
Each moves on its own; nothing behind anyone is invented, so no head is ever cut off.
  python3 study_highway_layers.py WORKDIR OUT.mp4 [--stills DIR]
"""
import math, os, sys, subprocess
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from phonecam import PhoneCam
from broadcast import overlay
WD, OUT = sys.argv[1], sys.argv[2]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
W, H, FPS, DUR = 941, 1672, 24, 3.2
place = np.load(os.path.join(WD, 'place.npy'), allow_pickle=True).item()
def load(n):
    rgb = cv2.imread(os.path.join(WD, n + '_rgb.png')); a = cv2.imread(os.path.join(WD, n + '_a.png'), 0).astype(np.float32) / 255
    return rgb, a
BG = cv2.imread(os.path.join(WD, 'bg.png'))
L = {n: load(n) for n in ('dead', 'woman', 'father', 'car')}
def put(c, n, s_extra=1.0, dx=0, dy=0, ang=0):
    rgb, a = L[n]
    if n in place:
        s, cx, cy, tx, ty = place[n]
    else:
        s, cx, cy, tx, ty = 1, 0, 0, 0, 0
    s *= s_extra
    M = cv2.getRotationMatrix2D((float(cx), float(cy)), float(ang), float(s))
    M[0, 2] += tx - cx + dx; M[1, 2] += ty - cy + dy
    r = cv2.warpAffine(rgb, M, (W, H)); al = cv2.warpAffine(a, M, (W, H))[..., None]
    return c * (1 - al) + r.astype(np.float32) * al
def noise(t, f, k): return math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .4
def world(t):
    p = t / DUR
    c = BG.astype(np.float32)
    # the dead shamble forward, a slow lurch
    lur = math.sin(2 * math.pi * 1.1 * t)
    c = put(c, 'dead', 1 + .12 * p, 4 * lur, 30 * p + 3 * abs(lur), 1.5 * lur)
    # the woman runs at the car: a bob each stride, a lean, closer each moment
    st = (t * 2.6) % 1; bob = math.sin(math.pi * st)
    c = put(c, 'woman', 1 + .16 * p, -30 * p, -14 * bob + 40 * p, 3 * math.sin(2 * math.pi * 1.3 * t))
    st2 = (t * 2.4 + .3) % 1; bob2 = math.sin(math.pi * st2)
    c = put(c, 'father', 1 + .22 * p, 40 * p, -16 * bob2 + 60 * p, 2.5 * math.sin(2 * math.pi * 1.2 * t + 1))
    rgb, a = L['car']; a = a[..., None]
    c = c * (1 - a) + rgb.astype(np.float32) * a
    return np.clip(c, 0, 255).astype(np.uint8)
cam = PhoneCam(7)
def frame(t):
    f = cam.film(world, t)
    f = cv2.resize(f, (720, 1279), interpolation=cv2.INTER_AREA); f = cv2.copyMakeBorder(f, 0, 1, 0, 0, cv2.BORDER_REPLICATE)
    return overlay(f, t, 18 + t, 'viewer', 'BREAKING NEWS', 'ROUTE 9 · THE ROAD OUT OF THE VALLEY', None, rec0=7)
if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for k, t in enumerate((.3, 1.2, 2.1, 3.0)): cv2.imwrite(os.path.join(STILLS, f's{k}.png'), frame(t))
    sys.exit(0)
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '720x1280', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', OUT], stdin=subprocess.PIPE)
for i in range(int(FPS * DUR)): ff.stdin.write(frame(i / FPS).tobytes())
ff.stdin.close(); ff.wait()
