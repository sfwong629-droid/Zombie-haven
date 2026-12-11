#!/usr/bin/env python3
"""V8's three phone shots, filmed from where a real person could be (W306).

Owner, 11 Dec, 11:16: "it looks like the person is filiming right next to the zombie body
bag, same with the bite and the other one"; 11:28: "that make sense".

  hospital  behind a half-open door:  bag shut, pushing -> the hand claws out -> he sits up, she screams -> the phone drops
  street    from a window across the street:  he grabs her -> the bite (wide) -> the phone zooms in on the bite -> drops
  highway   from a stuck car:  the family runs past the bonnet -> a dead man slams into the windscreen

Every picture is an approved ChatGPT picture from the same spot, aligned to the first;
the parts that move are layers. Handheld phone shake, zoom and focus hunting are the
camera's. 720x1280, 24 fps, no sound. The news framing is added when V8 is joined.

  python3 v8_phone_shots.py SHOT WORKDIR OUT.mp4 [--stills DIR]
"""
import math, os, subprocess, sys
import numpy as np, cv2, cairocffi as cairo

SHOT, WD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
FPS, OW, OH = 24, 720, 1280
W, H = 941, 1672
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))

def img(n): return cv2.resize(cv2.imread(os.path.join(WD, n + '.png')), (W, H))
def mask(n): return cv2.GaussianBlur(cv2.imread(os.path.join(WD, n + '.png'), 0), (5, 5), 0).astype(np.float32) / 255
def plate(src, names):
    u = np.zeros((H, W), np.uint8)
    for n in names: u |= cv2.imread(os.path.join(WD, n + '.png'), 0)
    return cv2.inpaint(src, cv2.dilate(u, np.ones((13, 13), np.uint8)), 15, cv2.INPAINT_TELEA)

def place(canvas, src, alpha, ang, dx, dy, pivot, sc=1.0):
    M = cv2.getRotationMatrix2D(pivot, ang, sc); M[0, 2] += dx; M[1, 2] += dy
    s = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)

def bend(canvas, src, alpha, weight, ang, dx, pivot):
    """move a piece by its weight: 1 moves fully with (ang, dx) about pivot, 0 stays (an arm bending to the elbow)"""
    M = cv2.getRotationMatrix2D(pivot, ang, 1.0); M[0, 2] += dx
    Mi = cv2.invertAffineTransform(M)
    sx = Mi[0, 0] * gx + Mi[0, 1] * gy + Mi[0, 2]; sy = Mi[1, 0] * gx + Mi[1, 1] * gy + Mi[1, 2]
    mx = (gx + weight * (sx - gx)).astype(np.float32); my = (gy + weight * (sy - gy)).astype(np.float32)
    s = cv2.remap(src, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.remap(alpha, mx, my, cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)

def noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)
def ease(p): return p * p * (3 - 2 * p)

def camera(f, t, s=1.0, cx=W / 2, cy=H / 2, shake=1.0, jolt=0.0, drop=None, dur=None, ang0=0.0):
    """a phone in a frightened hand: drift, tremor, a flinch (jolt), and the drop"""
    shx = shake * (7 * noise(t, .8, 1) + 2.5 * noise(t, 7, 2)) + 16 * jolt * math.sin(t * 57)
    shy = shake * (6 * noise(t, .7, 3) + 2.0 * noise(t, 8, 4)) + 12 * jolt * math.cos(t * 49)
    ang = ang0 + shake * (1.1 * noise(t, .5, 5)) + 2.5 * jolt
    if drop is not None and t >= drop:
        d = (t - drop) / (dur - drop)
        ang += 75 * d * d; shy += 1000 * d * d; shx -= 250 * d * d; s += .35 * d
    M = cv2.getRotationMatrix2D((cx, cy), ang, s); M[0, 2] += shx + (W / 2 - cx) * 0; M[1, 2] += shy
    f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(10, 10, 12))
    if drop is not None and t >= drop:
        d = (t - drop) / (dur - drop)
        f = cv2.blur(f, (3, int(1 + 34 * d) | 1))
        f = (f.astype(np.float32) * max(0, 1 - d * 1.3)).astype(np.uint8)
    return f

def zoom_to(f, s, cx, cy):
    """the phone's own digital zoom on a point"""
    M = np.array([[s, 0, W / 2 - s * cx], [0, s, H / 2 - s * cy]], np.float32)
    return cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

def phone_look(f, t, grain=6, soft=0.0, seed=0):
    if soft > 0:
        f = cv2.addWeighted(f, 1 - soft, cv2.GaussianBlur(f, (0, 0), 2.2), soft, 0)
    rng = np.random.default_rng(int(t * 1000) + seed)
    n = rng.normal(0, grain, (H // 2, W // 2, 1)).astype(np.float32)
    n = cv2.resize(n, (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
    return np.clip(f.astype(np.float32) + n, 0, 255).astype(np.uint8)

def rain_on_glass(f, t, seed, n=26, alpha=.35):
    """drops running down the window or windscreen"""
    rng = np.random.default_rng(seed)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(surf)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for k in range(n):
        x = rng.uniform(40, W - 40); y0 = rng.uniform(-200, H); sp = rng.uniform(120, 420); ln = rng.uniform(30, 90)
        y = (y0 + sp * t) % (H + 200) - 100
        ctx.move_to(x, y - ln); ctx.line_to(x + rng.uniform(-6, 6), y)
        ctx.set_source_rgba(.85, .9, 1, alpha); ctx.set_line_width(rng.uniform(2, 4)); ctx.stroke()
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H, surf.get_stride() // 4, 4)[:, :W]
    a = buf[:, :, 3:4].astype(np.float32) / 255
    return np.clip(f.astype(np.float32) * (1 - a) + buf[:, :, :3], 0, 255).astype(np.uint8)

def flicker(f, t, cuts, light):
    fl = 1.0
    for a0, a1, v in cuts:
        if a0 <= t < a1: fl = v
    if fl < 1: f = (f.astype(np.float32) * (1 - (1 - fl) * (.45 + .55 * light))[..., None]).astype(np.uint8)
    return f

def blob(x, y, rx, ry=None): return np.exp(-((gx - x) ** 2 / (2 * rx * rx) + (gy - y) ** 2 / (2 * (ry or rx) ** 2))).astype(np.float32)

# ---------------------------------------------------------------- the hospital
if SHOT == 'hospital':
    DUR, TA, TC, TD = 5.0, 1.6, 3.0, 4.35
    Z, A, C = img('hs_z'), img('hs_a'), img('hs_c')
    PZ, PA = plate(Z, ['hs_nurse']), plate(A, ['hs_nurse', 'hs_hand'])
    PC = plate(C, ['hs_c_head', 'hs_c_grip', 'hs_c_nurse'])
    NU, HA = mask('hs_nurse'), mask('hs_hand')
    CH, CG, CN = mask('hs_c_head'), mask('hs_c_grip'), mask('hs_c_nurse')
    BUL = blob(700, 790, 60, 40)
    LIGHT = np.clip(cv2.GaussianBlur(((gy < 470) & (gx > 450)).astype(np.float32), (0, 0), 35) * 2, 0, 1)
    def render(t):
        if t < TA:
            f = place(PZ, Z, NU, .4 * noise(t, 5, 1), 1.0 * noise(t, 6, 2), 0, (610, 745))
            p = max(0, math.sin(2 * math.pi * 1.2 * (t - .2))) ** 1.5
            my = (gy + p * BUL * 14).astype(np.float32)
            f = cv2.remap(f, gx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        elif t < TC:
            ta = t - TA
            f = place(PA, A, NU, .5 * noise(t, 5, 1), 1.0 * noise(t, 6, 2), 0, (610, 745))
            claw = math.sin(2 * math.pi * 1.0 * ta)
            f = place(f, A, HA, 7 * claw, 0, -3 * max(0, claw), (680, 830))
        else:
            tc = t - TC
            back = ease(min(1, tc / 1.0))
            f = place(PC, C, CN, .7 * noise(t, 7, 3), 1.0 * noise(t, 9, 4), -3 * back, (590, 740), 1 - .02 * back)
            f = place(f, C, CG, 1.2 * noise(t, 8, 5), 0, 0, (570, 930))
            turn = ease(min(1, tc / .6))
            f = place(f, C, CH, -3 * turn + .8 * noise(t, 4, 6), -2 * turn, 0, (790, 770))
        f = flicker(f, t, ((.7, .77, .55), (2.4, 2.46, .5), (3.4, 3.52, .35), (3.8, 3.85, .6)), LIGHT)
        jolt = max(math.exp(-(t - TA) * 8) if t >= TA else 0, math.exp(-(t - TC) * 7) if t >= TC else 0)
        # the phone zooms in a little on the trolley once the hand is out
        s = 1.04 + .10 * ease(min(1, max(0, (t - TA) / 1.2)))
        f = camera(f, t, s, 640, 820, 1.0, jolt, TD, DUR)
        return phone_look(f, t, 5, .15)

# ---------------------------------------------------------------- the street
elif SHOT == 'street':
    DUR, TB, TZ, TC, TD = 5.0, 1.4, 2.6, 3.0, 4.4
    A, B, C = img('st_a'), img('st_b'), img('st_c')
    PA = plate(A, ['st_a_pair']); PR = mask('st_a_pair')
    PC = plate(C, ['st_c_head', 'st_c_her']); CH, CHer = mask('st_c_head'), mask('st_c_her')
    ex, ey, wx, wy = 324., 718., 464., 618.
    ramp = np.clip(((gx - ex) * (wx - ex) + (gy - ey) * (wy - ey)) / ((wx - ex) ** 2 + (wy - ey) ** 2), 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp) * blob((ex + wx) / 2, (ey + wy) / 2, 120)
    WEI = np.maximum(cv2.GaussianBlur(CH, (0, 0), 10), ramp).astype(np.float32)
    ARM = np.clip(CH + (ramp > .02).astype(np.float32) * cv2.GaussianBlur((blob((ex + wx) / 2, (ey + wy) / 2, 90) > .3).astype(np.float32), (0, 0), 4), 0, 1)
    def render(t):
        if t < TB:
            f = place(PA, A, PR, 1.6 * math.sin(2 * math.pi * 1.4 * t) + .6 * noise(t, 5, 1), 2 * noise(t, 3, 2), 0, (520, 1060))
            f = camera(f, t, 1.0, W / 2, H / 2, 1.0, 0)
        elif t < TC:
            f = B.copy()
            if t >= TZ:
                # the phone zooms in on them
                z = ease((t - TZ) / (TC - TZ)); f = zoom_to(f, 1 + 1.4 * z, 470 - 20 * z, 760)
                f = cv2.GaussianBlur(f, (0, 0), .3 + 2.2 * math.sin(math.pi * z))
            jolt = math.exp(-(t - TB) * 7)
            f = camera(f, t, 1.0, W / 2, H / 2, 1.0, jolt)
        else:
            tc = t - TC
            tear = math.sin(2 * math.pi * 1.0 * tc) * (1 if tc > .3 else tc / .3)
            f = bend(PC, C, ARM, WEI, 3.5 * tear + .6 * noise(t, 2.5, 3), 1.5 * tear, (600, 790))
            f = place(f, C, CHer, -2.5 * tear - 1.0 * math.sin(2 * math.pi * .7 * tc), 0, 0, (720, 800))
            # focus hunts after the zoom, then settles
            soft = max(0, .7 * math.exp(-tc * 3) * (.5 + .5 * math.sin(tc * 14)))
            if soft > .02: f = cv2.addWeighted(f, 1 - soft, cv2.GaussianBlur(f, (0, 0), 3), soft, 0)
            f = camera(f, t, 1.03, W / 2, H / 2, 1.4, math.exp(-tc * 8) * .6, TD, DUR)
        f = rain_on_glass(f, t, 11, 22, .28)
        return phone_look(f, t, 6 if t < TC else 9, .1)

# ---------------------------------------------------------------- the highway
elif SHOT == 'highway':
    DUR, TB = 4.6, 2.7
    A, B = img('hw_a'), img('hw_b')
    PA = plate(A, ['hw_father', 'hw_woman', 'hw_dead'])
    FA, WO, DE = mask('hw_father'), mask('hw_woman'), mask('hw_dead')
    PB = plate(B, ['hw_b_head']); BH = mask('hw_b_head')
    def render(t):
        if t < TB:
            # they run toward the car: bobbing strides, coming closer, then past the bonnet
            run = t / TB
            f = place(PA, A, DE, .8 * noise(t, 2, 1), 10 * run, 14 * run + 3 * abs(math.sin(2 * math.pi * 1.5 * t)), (390, 700), 1 + .10 * run)
            f = place(f, A, WO, 2 * math.sin(2 * math.pi * 2.2 * t), -40 * run * run, -6 * abs(math.sin(2 * math.pi * 2.2 * t)) + 30 * run, (270, 1150), 1 + .16 * run)
            f = place(f, A, FA, 1.5 * math.sin(2 * math.pi * 2.0 * t + 1), 70 * run * run, -8 * abs(math.sin(2 * math.pi * 2.0 * t + 1)) + 40 * run, (640, 1300), 1 + .2 * run)
            f = camera(f, t, 1.02, W / 2, H / 2, .9, 0)
        else:
            tb = t - TB
            # he hits the glass: a hard jolt, then his face pushing and jerking at the glass
            f = place(PB, B, BH, 2 * noise(tb, 3, 2), 0, 2 * noise(tb, 4, 3), (580, 1000), 1 + .015 * math.sin(2 * math.pi * 1.6 * tb))
            f = camera(f, t, 1.02, W / 2, H / 2, 1.3, math.exp(-tb * 6) * 1.6, 3.95, DUR)
        f = rain_on_glass(f, t, 23, 30, .32)
        return phone_look(f, t, 6, .12)
else:
    sys.exit('shot?')

def out(f):
    f = cv2.resize(f, (OW, int(H * OW / W)), interpolation=cv2.INTER_AREA)
    pad = OH - f.shape[0]
    if pad > 0: f = cv2.copyMakeBorder(f, pad // 2, pad - pad // 2, 0, 0, cv2.BORDER_REPLICATE)
    return f[:OH]

N = int(round(FPS * DUR))
if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for k in range(8):
        t = (k + .5) * DUR / 8
        cv2.imwrite(os.path.join(STILLS, f'{SHOT}_{k}.png'), out(render(t)))
    sys.exit(0)
tmp = OUT + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{OW}x{OH}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                       '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
for i in range(N):
    ff.stdin.write(out(render(i / FPS)).tobytes())
ff.stdin.close()
if ff.wait() == 0:
    os.replace(tmp, OUT)
