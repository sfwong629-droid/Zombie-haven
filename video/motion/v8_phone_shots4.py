#!/usr/bin/env python3
"""V8's three phone shots, fourth try: each picture has its own small movements (W306).

Owner, 11 Dec, 13:57: "you are just flipping between frames now. You need to add some movement to
each frame if needed. for example the hospital scense, you can add some movement to the nurse in
one frame. the zombie hand and head can move in one frame."
Each picture is held for its story beat; inside it the people are clean cut-outs (a cartoon
cut-out model, isnet-anime; heads traced) that turn from their joints over a filled-in plate,
as in V8's approved Hal and street-bite shots. A new picture only at a beat. No bending.
Filmed through phonecam and aired as a viewer video (broadcast.py).

  python3 v8_phone_shots4.py SHOT WORKDIR OUT.mp4 [--stills DIR] [--t0 S] [--rec S]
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

def noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)
def ease(p): return p * p * (3 - 2 * p)

class Pic:
    """a picture, its cut-out layers and the plate behind them"""
    def __init__(self, name, layers):
        self.src = cv2.resize(cv2.imread(os.path.join(WD, name + '.png')), (W, H))
        u = np.zeros((H, W), np.uint8); self.L = {}
        for k, f in layers.items():
            m = cv2.imread(os.path.join(WD, f + '.png'), 0); u |= m
            self.L[k] = cv2.GaussianBlur(m, (5, 5), 0).astype(np.float32) / 255
        self.plate = cv2.inpaint(self.src, cv2.dilate(u, np.ones((11, 11), np.uint8)), 12, cv2.INPAINT_TELEA) if layers else self.src
    def draw(self, moves):
        """moves: list of (layer, angle, dx, dy, pivot, scale), drawn in order"""
        f = self.plate.copy()
        for k, ang, dx, dy, piv, sc in moves:
            M = cv2.getRotationMatrix2D(piv, ang, sc); M[0, 2] += dx; M[1, 2] += dy
            s = cv2.warpAffine(self.src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            a = cv2.warpAffine(self.L[k], M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
            f = (f.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)
        # anything not cut out stays exactly as drawn
        return f

def dim_lights(f, light, v):
    return (f.astype(np.float32) * (1 - (1 - v) * (.45 + .55 * light))[..., None]).astype(np.uint8)

if SHOT == 'hospital':
    DUR, TA, TC, TD = 5.0, 1.6, 3.0, 4.35
    Z1 = Pic('hs_z', {'nurse': 'S_hs_z_nurse'}); Z2 = Pic('hs_z2', {'nurse': 'S_hs_z_nurse'})
    A = Pic('hs_a', {'nurse': 'S_hs_a_nurse', 'hand': 'S_hs_a_hand'})
    C = Pic('hs_c', {'nurse': 'S_hs_c_nurse', 'head': 'S_hs_c_head'})
    gy, gx = np.mgrid[0:H, 0:W]
    LIGHT = np.clip(cv2.GaussianBlur(((gy < 470) & (gx > 420)).astype(np.float32), (0, 0), 35) * 2, 0, 1)
    LT = "ST. MARY'S HOSPITAL · TONIGHT"
    def nurse_shake(t, amp=1.0):    # she trembles, a hand-over-mouth shiver
        return ('nurse', amp * 1.2 * noise(t, 5, 1), amp * 1.6 * noise(t, 7, 2), amp * .8 * noise(t, 6, 3), (610, 745), 1)
    def world(t):
        if t < TA:
            P = Z1 if t < .85 else Z2                        # the bag pushes, then pushes again elsewhere
            f = P.draw([nurse_shake(t)])
        elif t < TC:
            ta = t - TA
            claw = math.sin(2 * math.pi * .9 * ta)           # the fingers reach and curl back, from the wrist
            f = A.draw([nurse_shake(t, 1.3), ('hand', 7 * claw, 0, -3 * max(0, claw), (650, 830), 1 + .03 * max(0, claw))])
        else:
            tc = t - TC
            turn = ease(min(1, tc / .7)); back = ease(min(1, tc / 1.1))
            f = C.draw([('nurse', 1.5 * noise(t, 6, 4), 2 * noise(t, 8, 5) + 3 * back, -5 * back, (590, 745), 1 - .025 * back),
                        ('head', -3.5 * turn + .9 * noise(t, 2.5, 6), -1 * turn, 0, (790, 790), 1)])
        for a0, a1, v in ((.7, .77, .55), (2.4, 2.46, .5), (3.4, 3.52, .35), (3.8, 3.85, .6)):
            if a0 <= t < a1: f = dim_lights(f, LIGHT, v)
        return f
    JOLTS = (TA, TC)
elif SHOT == 'street':
    DUR, TB, TD = 4.6, 2.3, 4.0
    A1 = Pic('st_a', {'pair': 'S_st_a_pair'}); A2 = Pic('st_a2', {'pair': 'S_st_a2_pair'}); B2 = Pic('st_b2', {'pair': 'S_st_b2_pair'})
    B = Pic('st_b', {'z': 'S_st_b_zhead', 'w': 'S_st_b_whead'})
    LT = 'ELM STREET · MINUTES AGO'
    def world(t):
        if t < TB:
            # the struggle: the two of them rock and lurch together, from their feet
            P, piv = (A1, (560, 1080)) if t < .8 else (A2, (560, 1080)) if t < 1.4 else (B2, (580, 1140))
            sw = math.sin(2 * math.pi * 1.6 * t)
            return P.draw([('pair', 2.2 * sw + .6 * noise(t, 4, 1), 3 * sw, 1.5 * abs(sw), piv, 1)])
        tb = t - TB
        tear = math.sin(2 * math.pi * 1.1 * tb) * min(1, tb / .3)
        return B.draw([('w', -4 * tear - 1.5 * math.sin(2 * math.pi * .8 * tb), 0, 0, (625, 880), 1),
                       ('z', 4 * tear, 1.5 * tear, abs(tear), (560, 862), 1)])
    JOLTS = (TB,)
elif SHOT == 'highway':
    DUR, TB, TD = 4.6, 2.7, 4.05
    A1 = Pic('hw_a', {'woman': 'S_hw_a_woman', 'father': 'S_hw_a_father'})
    A2 = Pic('hw_a2', {'woman': 'S_hw_a2_woman', 'father': 'S_hw_a2_father'})
    B = Pic('hw_b', {'head': 'S_hw_b_head'})
    LT = 'ROUTE 9 · THE ROAD OUT OF THE VALLEY'
    def world(t):
        if t < TB:
            # running at the car: the stride changes with each step, and each step bobs and comes closer
            P = A1 if int(t * 2.4) % 2 == 0 else A2
            run = t / TB; ph = (t * 2.4) % 1
            bob = math.sin(math.pi * ph)
            return P.draw([('woman', 2 * math.sin(2 * math.pi * 1.2 * t), -20 * run, -8 * bob + 10 * run, (270, 1180), 1 + .07 * run),
                           ('father', 1.5 * math.sin(2 * math.pi * 1.2 * t + 1), 25 * run, -10 * bob + 14 * run, (700, 1330), 1 + .09 * run)])
        tb = t - TB
        push = math.sin(2 * math.pi * 1.4 * tb)
        return B.draw([('head', 2.5 * noise(tb, 2.2, 3), 2 * noise(tb, 3, 2), 3 * push, (600, 980), 1 + .025 * max(0, push))])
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
