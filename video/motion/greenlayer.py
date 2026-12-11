"""Layers drawn on flat green, keyed out and placed by Claude (W306 study).

Owner, 11 Dec, 14:16: "the zombie head keep getting cut off. Think of a solution for this.
Do a study of what can work." Cutting people out of a finished picture leaves holes that must be
guessed; drawing each layer whole on green means nothing behind anyone is ever invented.
"""
import numpy as np, cv2

def key_green(img, soft=1.5):
    """alpha from a flat green background: 1 where the drawing is, 0 where it is green"""
    f = img.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    greenness = g - np.maximum(r, b)                      # how much greener than the other two
    a = np.clip(1 - (greenness - 40) / 60, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), soft)
    # keep the biggest pieces only (stray green-edge specks out)
    m = (a > .5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    if n > 1:
        big = st[1:, 4].max()
        for k in range(1, n):
            if st[k, 4] > .02 * big: keep[lab == k] = 1
    a *= cv2.dilate(keep, np.ones((5, 5), np.uint8)).astype(np.float32)
    # take the green spill off the edges
    spill = np.clip(g - np.maximum(r, b), 0, None) * (1 - a) * 0 + np.clip(g - (r + b) / 2 - 10, 0, None) * (a < .98)
    f[..., 1] -= spill * .8
    return np.clip(f, 0, 255).astype(np.uint8), a

def put(canvas, rgb, a, ang=0.0, dx=0.0, dy=0.0, pivot=(0, 0), sc=1.0):
    H, W = canvas.shape[:2]
    M = cv2.getRotationMatrix2D(pivot, ang, sc); M[0, 2] += dx; M[1, 2] += dy
    s = cv2.warpAffine(rgb, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    al = cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
    return (canvas.astype(np.float32) * (1 - al) + s.astype(np.float32) * al).astype(np.uint8)
