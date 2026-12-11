#!/usr/bin/env python3
"""V8 shot 3, the street bite, as a layered motion comic (W306).

Two approved ChatGPT pictures:
  A  v8_bite_street.png  the struggle (his head at her neck, her hand shoving his face)
  B  v8_bite_frame2.png  the bite (his teeth in her neck, her hand clawing his head)
Each picture is cut into layers (his head, her head, her hand/arm) that swing from
their own neck or wrist over a filled-in plate. A plays the struggle, then a hard cut
with a jolt and a red flash to B, where he tears at her neck. Camera push-in with
depth, handheld shake, streetlight flicker, phone glow, far zombie walking closer,
blood drips and spatter. 720x1280, 24 fps, 5 s, no sound.

  python3 v8_bite_layers.py WORKDIR OUT.mp4 [--stills DIR]
WORKDIR holds base.png, f2.png (B aligned to A), L/a_*.png and L2/a_*.png.
"""
import math, os, subprocess, sys
import numpy as np, cv2, cairocffi as cairo

WD, OUT = sys.argv[1], sys.argv[2]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
FPS, DUR, OW, OH = 24, 5.0, 720, 1280
N = int(FPS * DUR)
CUT = 1.8                                   # the bite lands here

def load(pic, names, ldir):
    b = cv2.imread(os.path.join(WD, pic)); H, W = b.shape[:2]
    uni = np.zeros((H, W), np.uint8); L = {}
    for k in names:
        a = cv2.imread(os.path.join(WD, ldir, f'a_{k}.png'), 0); uni |= a
        L[k] = cv2.GaussianBlur(a, (5, 5), 0).astype(np.float32) / 255
    # far zombie box joins the hole: he is pasted back walking
    uni[405:560, 425:505] = 255
    plate = cv2.inpaint(b, cv2.dilate(uni, np.ones((15, 15), np.uint8)), 15, cv2.INPAINT_TELEA)
    fz = b[405:560, 425:505].copy()
    d = cv2.absdiff(fz, plate[405:560, 425:505]).max(2).astype(np.float32)
    fza = cv2.GaussianBlur(np.clip((d - 10) / 25, 0, 1), (5, 5), 0)
    return b, plate, L, fz, fza

A = load('base.png', ['zhead', 'whead', 'hand'], 'L')
B = load('f2.png', ['headarm', 'whead'], 'L2')   # his head, her hand and forearm: one piece that bends at her elbow
H, W = A[0].shape[:2]

def place(canvas, src, alpha, ang, dx, dy, pivot):
    M = cv2.getRotationMatrix2D(pivot, ang, 1.0); M[0, 2] += dx; M[1, 2] += dy
    s = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)

def paste(canvas, patch, alpha, cx, bottom, s):
    pw, ph = int(patch.shape[1] * s), int(patch.shape[0] * s)
    p = cv2.resize(patch, (pw, ph)); a = cv2.resize(alpha, (pw, ph))[..., None]
    x0, y0 = int(cx - pw / 2), int(bottom - ph)
    roi = canvas[y0:y0 + ph, x0:x0 + pw].astype(np.float32)
    canvas[y0:y0 + ph, x0:x0 + pw] = (roi * (1 - a) + p.astype(np.float32) * a).astype(np.uint8)

# how much of his head's movement each pixel of the head-and-arm piece takes:
# all of it on his head and her hand, fading along her forearm to none at the elbow
_gx, _gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
_ex, _ey, _wx, _wy = 307., 884., 462., 790.
_ramp = np.clip(((_gx - _ex) * (_wx - _ex) + (_gy - _ey) * (_wy - _ey)) / ((_wx - _ex) ** 2 + (_wy - _ey) ** 2), 0, 1)
_ramp = _ramp * _ramp * (3 - 2 * _ramp)
_hm = cv2.imread(os.path.join(WD, 'L2', 'a_zhead_h.png'), 0).astype(np.float32) / 255
BEND_W = np.maximum(cv2.GaussianBlur(_hm, (0, 0), 12), _ramp).astype(np.float32)

def bend(canvas, src, alpha, ang, dx):
    M = cv2.getRotationMatrix2D((545, 895), ang, 1.0); M[0, 2] += dx
    Mi = cv2.invertAffineTransform(M)
    sx = Mi[0, 0] * _gx + Mi[0, 1] * _gy + Mi[0, 2]
    sy = Mi[1, 0] * _gx + Mi[1, 1] * _gy + Mi[1, 2]
    mx = (_gx + BEND_W * (sx - _gx)).astype(np.float32); my = (_gy + BEND_W * (sy - _gy)).astype(np.float32)
    s = cv2.remap(src, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.remap(alpha, mx, my, cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - a) + s.astype(np.float32) * a).astype(np.uint8)

def noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)

def ease(p): return p * p * (3 - 2 * p)

def jerk(t, hz):
    """a snappy back-and-forth: fast pull, slower return"""
    ph = (t * hz) % 1
    return math.sin(math.pi * min(1, ph / .35)) if ph < .35 else -0.35 * math.sin(math.pi * (ph - .35) / .65)

def overlay(frame, draw):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); draw(cairo.Context(surf))
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H, surf.get_stride() // 4, 4)[:, :W]
    a = buf[:, :, 3:4].astype(np.float32) / 255
    return np.clip(frame.astype(np.float32) * (1 - a) + buf[:, :, :3], 0, 255).astype(np.uint8)

DRIPS = [(520, 905, .2, 120), (560, 915, .7, 160), (600, 925, 1.3, 110), (480, 930, 1.9, 90)]
rng = np.random.default_rng(6)
SPRAY = [(rng.uniform(-1, 1), rng.uniform(-1.3, -0.2), rng.uniform(4, 9)) for _ in range(26)]

def blood(t):  # t: seconds since the bite
    def d(ctx):
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        for x, y, st, ln in DRIPS:
            if t < st: continue
            L = ln * ease(min(1, (t - st) / 2.0))
            ctx.move_to(x, y); ctx.curve_to(x + 3, y + L * .4, x - 3, y + L * .7, x + 1, y + L)
            ctx.set_source_rgba(.10, .02, .03, .6); ctx.set_line_width(8); ctx.stroke_preserve()
            ctx.set_source_rgba(.52, .05, .06, .95); ctx.set_line_width(5.5); ctx.stroke()
            ctx.arc(x + 1, y + L, 4, 0, 2 * math.pi); ctx.fill()
        if t < .9:  # spatter flying out of the bite
            for vx, vy, r in SPRAY:
                k = t / .9
                px = 545 + vx * 260 * k; py = 895 + vy * 220 * k + 380 * k * k
                ctx.arc(px, py, r * (1 - .5 * k), 0, 2 * math.pi)
                ctx.set_source_rgba(.55, .04, .05, 1 - k * k); ctx.fill()
    return d

gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
depth = np.clip((gy - 450) / 650, 0, 1)
LAMP = np.clip(np.exp(-((gx - 358) ** 2 + (gy - 60) ** 2) / (2 * 70 ** 2)) * .6 +
               np.exp(-((gx - 358) ** 2 + (gy - 230) ** 2) / (2 * 160 ** 2)) * .5, 0, 1).astype(np.float32)
PHONE = np.exp(-((gx - 325) ** 2 + (gy - 1525) ** 2) / (2 * 55 ** 2)).astype(np.float32)

def render(i):
    t = i / FPS
    if t < CUT:
        src, plate, L, fz, fza = A
        f = plate.copy()
        walk = t / DUR
        paste(f, fz, fza, 465 + 6 * math.sin(2 * math.pi * .9 * t), 560 + 55 * walk, 1 + .45 * walk)
        # he pulls back, then lunges at her neck just before the cut
        lunge = ease(min(1, max(0, (t - 1.2) / .6)))
        za = 3.5 * jerk(t, 1.2) * (1 - lunge) - 9 * lunge
        f = place(f, src, L['zhead'], za, -4 * lunge, 4 * lunge, (505, 850))
        f = place(f, src, L['whead'], 3.5 * math.sin(2 * math.pi * 1.3 * t + 1) + 4 * lunge, 0, 0, (630, 865))
        f = place(f, src, L['hand'], -6 * jerk(t + .25, 1.2) * (1 - lunge) + 6 * lunge, 0, 0, (415, 895))
    else:
        tb = t - CUT
        src, plate, L, fz, fza = B
        f = plate.copy()
        walk = t / DUR
        paste(f, fz, fza, 465 + 6 * math.sin(2 * math.pi * .9 * t), 560 + 55 * walk, 1 + .45 * walk)
        # he tears at her neck: hard jerks of the head, her clawing hand rides on it
        tear = jerk(tb, 1.0) * (1 if tb > .4 else tb / .4)
        ha, hx = 6 * tear + 0.8 * noise(tb, 2.5, 1), 2 * tear
        f = bend(f, src, L['headarm'], ha, hx)
        f = place(f, src, L['whead'], -3.5 * tear - 1.5 * math.sin(2 * math.pi * .7 * tb), 0, 0, (650, 880))
        f = overlay(f, blood(tb))
    # phone glow
    g = .5 + .5 * math.sin(2 * math.pi * .8 * t)
    f = np.clip(f.astype(np.float32) + (PHONE * (.10 + .08 * g))[..., None] * np.array([255, 190, 120], np.float32), 0, 255).astype(np.uint8)
    # streetlight flicker
    fl = next((v for a, b, v in ((3.40, 3.55, .45), (3.62, 3.68, .7), (3.76, 3.90, .35)) if a <= t < b), 1)
    if fl < 1:
        f = (f.astype(np.float32) * (1 - (1 - fl) * (.25 + .75 * LAMP))[..., None]).astype(np.uint8)
    # camera: push in with depth, handheld shake, a hard jolt at the bite
    p = ease(t / DUR)
    j = math.exp(-(t - CUT) * 5) if t >= CUT else 0
    s = 1 + p * (.035 + .06 * depth) + .05 * j
    shx = 5 * noise(t, .9, 6) + 10 * j * math.sin(t * 40)
    shy = 4 * noise(t, .7, 7) + 7 * j * math.cos(t * 34)
    ang = math.radians(.5 * noise(t, .5, 8) + 1.2 * j)
    ca, sa = math.cos(ang), math.sin(ang)
    cx, cy = 560, 880
    ux, uy = gx - cx - shx, gy - cy - shy
    mx = (cx + (ca * ux + sa * uy) / s).astype(np.float32)
    my = (cy + (-sa * ux + ca * uy) / s).astype(np.float32)
    f = cv2.remap(f, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # red flash on the bite
    if CUT <= t < CUT + .35:
        k = 1 - (t - CUT) / .35
        f = cv2.addWeighted(f, 1 - .45 * k, np.full_like(f, (20, 10, 150)), .45 * k, 0)
    f = cv2.resize(f, (OW, int(H * OW / W)), interpolation=cv2.INTER_AREA)
    pad = OH - f.shape[0]
    if pad > 0:
        f = cv2.copyMakeBorder(f, pad // 2, pad - pad // 2, 0, 0, cv2.BORDER_REPLICATE)
    return f[:OH]

if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for t in (0.8, 1.7, 1.9, 2.8, 4.0, 4.8):
        cv2.imwrite(os.path.join(STILLS, f'still_{t:.1f}.png'), render(int(round(t * FPS))))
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
