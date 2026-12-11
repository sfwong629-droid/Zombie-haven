#!/usr/bin/env python3
"""V8's three phone shots, third try: limited animation from pose drawings (W306).

Owner, 11 Dec, 13:08: "these are good camera look wise and zombie wise. but the movement on
the zombie and character still not good. You are still using the effect that seem like a
bubble which doesn't work."
No bending at all. Each moment has two or more drawings of the same frame in different poses
(ChatGPT, the cast attached); the area where they differ is swapped a few times a second, as
limited animation does, and the rest of the picture stays still. Filmed through phonecam and
aired as a viewer video (broadcast.py).

  python3 v8_phone_shots3.py SHOT WORKDIR OUT.mp4 [--stills DIR] [--t0 S] [--rec S]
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

def img(n): return cv2.resize(cv2.imread(os.path.join(WD, n + '.png')), (W, H))

class Poses:
    """drawings of one moment; only where they differ is swapped"""
    def __init__(self, names, keep=None):
        self.ims = [img(n).astype(np.float32) for n in names]
        d = np.zeros((H, W), np.float32)
        for im in self.ims[1:]:
            d = np.maximum(d, np.abs(im - self.ims[0]).max(2))
        m = (cv2.GaussianBlur(d, (0, 0), 2) > 22).astype(np.uint8)
        if len(self.ims) == 1: m[:] = 0
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        keepm = np.zeros_like(m)
        for k in range(1, n):
            if st[k, 4] > 400: keepm[lab == k] = 1        # drop specks (redraw noise)
        if keep is not None:                               # only inside the people's area
            area = np.zeros((H, W), np.uint8); cv2.fillPoly(area, [np.array(keep, np.int32)], 1); keepm &= area
        keepm = cv2.dilate(keepm, np.ones((25, 25), np.uint8))
        self.m = cv2.GaussianBlur(keepm.astype(np.float32), (0, 0), 6)[..., None]
    def at(self, k):
        k = k % len(self.ims)
        if k == 0 or len(self.ims) == 1: return self.ims[0].astype(np.uint8)
        return (self.ims[0] * (1 - self.m) + self.ims[k] * self.m).astype(np.uint8)

def step(t, rate, pattern):
    return pattern[int(t * rate) % len(pattern)]

def dim_lights(f, light, v):
    return (f.astype(np.float32) * (1 - (1 - v) * (.45 + .55 * light))[..., None]).astype(np.uint8)

if SHOT == 'hospital':
    DUR, TA, TC, TD = 5.0, 1.6, 3.0, 4.35
    KZ = [(530, 470), (700, 470), (880, 700), (880, 920), (560, 920), (530, 760)]
    KC = [(530, 460), (720, 460), (900, 560), (920, 1000), (520, 1000), (520, 760)]
    PZ = Poses(['hs_z', 'hs_z2'], KZ); PA = Poses(['hs_a', 'hs_a2'], KZ); PC = Poses(['hs_c', 'hs_c2'], KC)
    gy, gx = np.mgrid[0:H, 0:W]
    LIGHT = np.clip(cv2.GaussianBlur(((gy < 470) & (gx > 420)).astype(np.float32), (0, 0), 35) * 2, 0, 1)
    LT = "ST. MARY'S HOSPITAL · TONIGHT"
    def world(t):
        if t < TA: f = PZ.at(step(t, 2.5, [0, 0, 1, 1, 0, 1]))
        elif t < TC: f = PA.at(step(t - TA, 3, [0, 1, 1, 0, 1, 0]))
        else: f = PC.at(0 if t - TC < .5 else 1)          # he turns to her and stays turned
        for a0, a1, v in ((.7, .77, .55), (2.4, 2.46, .5), (3.4, 3.52, .35), (3.8, 3.85, .6)):
            if a0 <= t < a1: f = dim_lights(f, LIGHT, v)
        return f
    JOLTS = (TA, TC)
elif SHOT == 'street':
    DUR, TB, TD = 4.6, 2.3, 4.0
    # he grabs her, she pushes him off, he gets her neck standing, then she is down under him
    PA = Poses(['st_a', 'st_a2', 'st_b2'], [(250, 560), (830, 560), (830, 1160), (250, 1160)]); PB = Poses(['st_b'])
    LT = 'ELM STREET · MINUTES AGO'
    SEQ = [(0.0, 0), (0.45, 1), (0.8, 0), (1.1, 1), (1.4, 2)]
    def world(t):
        if t < TB:
            k = [p for t0, p in SEQ if t >= t0][-1]
            return PA.at(k)
        return PB.at(0)
    JOLTS = (TB,)
elif SHOT == 'highway':
    DUR, TB, TD = 4.6, 2.7, 4.05
    PA = Poses(['hw_a', 'hw_a2'], [(80, 440), (760, 440), (941, 620), (941, 1370), (60, 1370)]); PB = Poses(['hw_b', 'hw_b2'], [(90, 560), (941, 560), (941, 1360), (90, 1360)])
    LT = 'ROUTE 9 · THE ROAD OUT OF THE VALLEY'
    def world(t):
        if t < TB: return PA.at(step(t, 5, [0, 1]))        # running strides
        return PB.at(step(t - TB, 3, [0, 1, 0, 1, 1]))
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
