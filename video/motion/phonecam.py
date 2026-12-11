"""What a phone at night does to a picture, so a drawn shot reads as recorded video (W306).

Owner, 11 Dec, 11:54: "They don't looks like recorded video at all."
  - it records at an uneven frame rate in the dark (frames held, a few dropped)
  - a frightened hand: slow drift, small fast tremor, motion blur along it
  - the sensor in low light: grain in brightness and colour, blacks lifted to grey-green
  - lights bloom, the lens darkens at the corners
  - the phone's own sharpening and video compression
No zooming. Use: cam = PhoneCam(seed); frame = cam.film(picture_fn, t)
"""
import math
import numpy as np, cv2

def _noise(t, f, k):
    return (math.sin(2 * math.pi * f * t + k) * .6 + math.sin(2 * math.pi * f * 2.13 * t + k * 1.7) * .3
            + math.sin(2 * math.pi * f * 3.71 * t + k * .4) * .1)

class PhoneCam:
    def __init__(self, seed=1, W=941, H=1672, fps_cap=17.0, shake=1.0):
        self.W, self.H, self.seed, self.fps_cap, self.shake = W, H, seed, fps_cap, shake
        rng = np.random.default_rng(seed)
        # capture times: about 17 a second, uneven
        self.jit = rng.uniform(-.25, .25, 2000)
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        self.vig = (1 - .38 * np.clip(r - .35, 0, 1) ** 1.6).astype(np.float32)[..., None]

    def cap_time(self, t):
        k = int(t * self.fps_cap)
        return (k + .5 + self.jit[k % 2000] * .5) / self.fps_cap

    def pose(self, t, jolt=0.0):
        s = self.shake
        dx = s * (4.5 * _noise(t, .6, 1 + self.seed) + 1.8 * _noise(t, 6.5, 2 + self.seed)) + 14 * jolt * math.sin(t * 57)
        dy = s * (4.0 * _noise(t, .5, 3 + self.seed) + 1.5 * _noise(t, 7.5, 4 + self.seed)) + 11 * jolt * math.cos(t * 49)
        ang = s * (.7 * _noise(t, .4, 5 + self.seed)) + 2.2 * jolt
        return dx, dy, ang

    def film(self, picture, t, jolt_fn=lambda t: 0.0, drop=None, dur=None, scale=1.045):
        """picture(t) -> BGR frame of the drawn world at time t"""
        tc = self.cap_time(t)
        f = picture(tc)
        W, H = self.W, self.H
        dx, dy, ang = self.pose(tc, jolt_fn(tc))
        dx2, dy2, _ = self.pose(tc + 1 / 60, jolt_fn(tc))
        s = scale
        if drop is not None and tc >= drop:
            d = (tc - drop) / (dur - drop)
            ang += 75 * d * d; dy += 1000 * d * d; dx -= 250 * d * d; s += .35 * d
        M = cv2.getRotationMatrix2D((W / 2, H / 2), ang, s); M[0, 2] += dx; M[1, 2] += dy
        f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        # motion blur along the hand's movement
        vx, vy = (dx2 - dx) * 3, (dy2 - dy) * 3
        if drop is not None and tc >= drop: vy += 40 * (tc - drop) / (dur - drop)
        L = int(min(25, max(1, math.hypot(vx, vy))))
        if L > 2:
            k = np.zeros((L, L), np.float32); cv2.line(k, (0, 0), (L - 1, int((L - 1) * min(1, abs(vy) / max(1e-3, abs(vx) + abs(vy))))), 1, 1)
            f = cv2.filter2D(f, -1, k / k.sum())
        ff = f.astype(np.float32)
        # low light: lift the blacks, cool green-grey cast
        ff = ff * .9 + np.array([14, 16, 10], np.float32)
        # bloom around the lights (quarter size)
        sm = cv2.resize(ff, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
        br = np.clip(sm - 185, 0, 255)
        br = cv2.GaussianBlur(br, (0, 0), 9)
        ff += cv2.resize(br, (W, H)) * 1.3
        # vignette
        ff *= self.vig
        # grain: brightness and colour, coarse (the sensor works hard)
        rng = np.random.default_rng(int(tc * 1000) + self.seed)
        n = rng.normal(0, 7, (H // 2, W // 2, 1)).astype(np.float32)
        c = rng.normal(0, 4, (H // 3, W // 3, 3)).astype(np.float32)
        ff += cv2.resize(n, (W, H))[..., None] + cv2.resize(c, (W, H))
        f = np.clip(ff, 0, 255).astype(np.uint8)
        if drop is not None and tc >= drop:
            d = (tc - drop) / (dur - drop)
            f = (f.astype(np.float32) * max(0, 1 - d * 1.3)).astype(np.uint8)
        # the phone's sharpening and its compression
        f = cv2.addWeighted(f, 1.35, cv2.GaussianBlur(f, (0, 0), 1.6), -.35, 0)
        small = cv2.resize(f, (W * 2 // 3, H * 2 // 3), interpolation=cv2.INTER_AREA)
        ok, enc = cv2.imencode('.jpg', small, [cv2.IMWRITE_JPEG_QUALITY, 38])
        f = cv2.resize(cv2.imdecode(enc, cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_LINEAR)
        return f
