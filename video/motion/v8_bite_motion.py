#!/usr/bin/env python3
"""V8 shot 3, the street bite, as a motion comic (W306).

Animates the one approved picture (docs/ref/video/shots/v8_3_bite_street.png)
with no AI: smooth local warps for the struggle, a camera push-in with depth,
handheld shake, a streetlight flicker, blood running down her shirt, the phone's
glow, and the far zombie walking closer. Output: 720x1280, 24 fps, 5 s, no sound.

  python3 video/motion/v8_bite_motion.py BASE.png OUT.mp4 [--stills DIR]
"""
import math, subprocess, sys, os
import numpy as np, cv2, cairocffi as cairo

BASE, OUT = sys.argv[1], sys.argv[2]
STILLS = sys.argv[sys.argv.index('--stills') + 1] if '--stills' in sys.argv else None
FPS, DUR, OW, OH = 24, 5.0, 720, 1280
N = int(FPS * DUR)

src = cv2.imread(BASE)
H, W = src.shape[:2]                     # 1670 x 941

# ---- the far zombie: lift him out, fill the road behind him -------------
FZ = (425, 405, 505, 560)                # x0, y0, x1, y1
x0, y0, x1, y1 = FZ
hole = np.zeros((H, W), np.uint8); hole[y0:y1, x0:x1] = 255
bg = cv2.inpaint(src, hole, 9, cv2.INPAINT_TELEA)
patch = src[y0:y1, x0:x1].copy()
diff = cv2.absdiff(patch, bg[y0:y1, x0:x1]).max(axis=2)
alpha = np.clip((diff.astype(np.float32) - 10) / 25, 0, 1)
alpha = cv2.GaussianBlur(alpha, (5, 5), 0)

# ---- grids ---------------------------------------------------------------
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))

def bump(cx, cy, s):
    return np.exp(-((gx - cx) ** 2 + (gy - cy) ** 2) / (2 * s * s)).astype(np.float32)

# regions that move (centre, size)
G_ZHEAD = bump(450, 735, 85)     # his head: tugging at her neck
G_WHEAD = bump(625, 780, 80)     # her head: thrashing
G_HAND  = bump(410, 835, 45)     # her hand shoving his face
G_ARM   = bump(780, 1210, 60)    # her hand on the road: trembling
G_BODY  = bump(560, 960, 260)    # both bodies: a struggling shudder

def noise(t, f, seed):
    """smooth handheld noise, -1..1"""
    return (math.sin(2 * math.pi * f * t + seed) * 0.6 +
            math.sin(2 * math.pi * f * 2.13 * t + seed * 1.7) * 0.3 +
            math.sin(2 * math.pi * f * 3.71 * t + seed * 0.4) * 0.1)

def ease(p):
    return p * p * (3 - 2 * p)

# depth: 0 far (top), 1 near (bottom); the street recedes above y~620
depth = np.clip((gy - 450) / 650, 0, 1)

def warp_maps(t):
    p = ease(t / DUR)
    # local struggle (displacements in source pixels; we sample at pos - d)
    tug = 0.5 + 0.5 * math.sin(2 * math.pi * 2.2 * t)            # bite tug
    dzx = 9 * tug - 3 + 2 * noise(t, 4, 1)
    dzy = 5 * tug + 1.5 * noise(t, 5, 2)
    dwx = 8 * math.sin(2 * math.pi * 2.9 * t + 1.0) + 2 * noise(t, 6, 3)
    dwy = 4 * math.sin(2 * math.pi * 1.4 * t)
    push = 0.5 + 0.5 * math.sin(2 * math.pi * 2.2 * t + math.pi)  # against the tug
    dhx = -9 * push
    dhy = 3 * math.sin(2 * math.pi * 4.4 * t)
    dax = 2.2 * math.sin(2 * math.pi * 7 * t)
    dbx = 2.0 * noise(t, 3.3, 4)
    dby = 1.5 * noise(t, 2.7, 5)
    dx = G_ZHEAD * dzx + G_WHEAD * dwx + G_HAND * dhx + G_ARM * dax + G_BODY * dbx
    dy = G_ZHEAD * dzy + G_WHEAD * dwy + G_HAND * dhy + G_BODY * dby
    # camera: push in with depth (near grows more), handheld shake
    s = 1 + p * (0.035 + 0.06 * depth)
    cx, cy = 540, 880
    shx = 5 * noise(t, 0.9, 6); shy = 4 * noise(t, 0.7, 7)
    ang = math.radians(0.5 * noise(t, 0.5, 8))
    ca, sa = math.cos(ang), math.sin(ang)
    ux, uy = gx - cx - shx, gy - cy - shy
    rx, ry = ca * ux + sa * uy, -sa * ux + ca * uy
    mx = cx + rx / s
    my = cy + ry / s
    # puppet displacement is defined on the picture, sampled at the camera position
    mx2 = mx - cv2.remap(dx, mx, my, cv2.INTER_LINEAR)
    my2 = my - cv2.remap(dy, mx, my, cv2.INTER_LINEAR)
    return mx2, my2, (cx, cy, shx, shy, ca, sa, s)

def cam_point(x, y, cam):
    """where a picture point lands on screen (approximate inverse, scale at that depth)"""
    cx, cy, shx, shy, ca, sa, _ = cam
    return x, y  # used only for the far zombie, set below with its own depth

# ---- drawing helpers (cairo, antialiased) --------------------------------
def overlay_cairo(frame, draw):
    h, w = frame.shape[:2]
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    ctx = cairo.Context(surf)
    draw(ctx)
    buf = np.frombuffer(surf.get_data(), np.uint8).reshape(h, surf.get_stride() // 4, 4)[:, :w]
    a = buf[:, :, 3:4].astype(np.float32) / 255.0
    rgb = buf[:, :, :3].astype(np.float32)          # premultiplied BGR
    out = frame.astype(np.float32) * (1 - a) + rgb
    return np.clip(out, 0, 255).astype(np.uint8)

DRIPS = [(512, 858, 0.4, 70), (530, 862, 1.2, 95), (548, 866, 2.3, 60)]  # x, y, start, length

def draw_blood(t):
    def d(ctx):
        for (x, y, st, ln) in DRIPS:
            if t < st: continue
            k = min(1.0, (t - st) / 2.2)
            L = ln * ease(k)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.move_to(x, y); ctx.curve_to(x + 2, y + L * 0.4, x - 2, y + L * 0.7, x + 1, y + L)
            ctx.set_source_rgba(0.10, 0.02, 0.03, 0.6); ctx.set_line_width(7); ctx.stroke_preserve()
            ctx.set_source_rgba(0.50, 0.07, 0.08, 0.95); ctx.set_line_width(5); ctx.stroke()
            ctx.arc(x + 1, y + L, 3.4, 0, 2 * math.pi)
            ctx.set_source_rgba(0.50, 0.07, 0.08, 0.95); ctx.fill()
    return d

def flicker(t):
    # the streetlight stutters around 2.9-3.4 s
    for a, b, v in ((2.90, 3.05, 0.45), (3.12, 3.18, 0.7), (3.26, 3.40, 0.35)):
        if a <= t < b: return v
    return 1.0

LAMP = bump(358, 60, 70) * 0.6 + bump(358, 230, 160) * 0.5      # the lamp and its cone
LAMP = np.clip(LAMP, 0, 1)

def render(i):
    t = i / FPS
    p = ease(t / DUR)
    # far zombie walks closer: grows and comes down the road, slight sway
    walk = t / DUR
    zs = 1 + 0.45 * walk
    zx = (x0 + x1) / 2 + 6 * math.sin(2 * math.pi * 0.9 * t)
    zy_bottom = y1 + 55 * walk
    pic = bg.copy()
    pw, ph = int((x1 - x0) * zs), int((y1 - y0) * zs)
    pp = cv2.resize(patch, (pw, ph), interpolation=cv2.INTER_LINEAR)
    pa = cv2.resize(alpha, (pw, ph), interpolation=cv2.INTER_LINEAR)[..., None]
    sway = int(2 * math.sin(2 * math.pi * 1.8 * t))
    X0 = int(zx - pw / 2); Y0 = int(zy_bottom - ph) + sway
    roi = pic[Y0:Y0 + ph, X0:X0 + pw].astype(np.float32)
    pic[Y0:Y0 + ph, X0:X0 + pw] = (roi * (1 - pa) + pp.astype(np.float32) * pa).astype(np.uint8)
    # the couple stays on top of the road where the far zombie passes (he is far behind)
    # blood drips (on the picture, so they move with her)
    pic = overlay_cairo(pic, draw_blood(t))
    # phone glow pulse (on the picture)
    g = 0.5 + 0.5 * math.sin(2 * math.pi * 0.8 * t)
    glow = bump(325, 1525, 55) * (0.10 + 0.08 * g)
    pic = np.clip(pic.astype(np.float32) + glow[..., None] * np.array([255, 190, 120], np.float32), 0, 255).astype(np.uint8)
    # streetlight flicker (on the picture)
    f = flicker(t)
    if f < 1:
        dark = 1 - (1 - f) * (0.25 + 0.75 * LAMP)
        pic = (pic.astype(np.float32) * dark[..., None]).astype(np.uint8)
    # camera + struggle
    mx, my, cam = warp_maps(t)
    out = cv2.remap(pic, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    out = cv2.resize(out, (OW, int(H * OW / W)), interpolation=cv2.INTER_AREA)
    pad = OH - out.shape[0]
    if pad > 0:
        out = cv2.copyMakeBorder(out, pad // 2, pad - pad // 2, 0, 0, cv2.BORDER_REPLICATE)
    return out[:OH]

if STILLS:
    os.makedirs(STILLS, exist_ok=True)
    for t in (0.5, 1.6, 3.0, 4.8):
        cv2.imwrite(os.path.join(STILLS, f'still_{t:.1f}.png'), render(int(t * FPS)))
    sys.exit(0)

tmp = OUT + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24',
                       '-s', f'{OW}x{OH}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264',
                       '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', tmp],
                      stdin=subprocess.PIPE)
for i in range(N):
    ff.stdin.write(render(i).tobytes())
ff.stdin.close()
if ff.wait() == 0:
    os.replace(tmp, OUT)
