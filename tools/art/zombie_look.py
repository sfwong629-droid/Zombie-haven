#!/usr/bin/env python3
"""zombie_look.py IN.glb DUMP.json OUT.glb kind   repaint a zombie's own picture, nothing else in the file changes (moves, shape and size stay as they are).

27 Dec 2026: the Brute, Stalker, Mutant, Thrower and Gatling Boss all had the same grey-green skin on much the same big body, so at town size they
looked like one zombie; each now has a skin colour of its own. The Burnt was plain brown and looked like a tanned walker: now charred, with embers in the
cracks (js/render3d.js makes the ember colour glow). DUMP.json: the body's points, picture places, faces, joints and weights (tools/art/zombie_dump.mjs),
so marks like the cracks can be drawn on the body in 3D and run across the joins of the picture.
"""
import io, json, struct, sys
import numpy as np
from PIL import Image

IN, DUMP, OUT, KIND = sys.argv[1:5]
raw = open(IN, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; G = json.loads(raw[20:20 + n]); B = raw[28 + n:28 + n + struct.unpack('<I', raw[20 + n:24 + n])[0]]
IMG = next(i for i, x in enumerate(G['images'])); view = G['images'][IMG]['bufferView']; bv = G['bufferViews'][view]
im = Image.open(io.BytesIO(B[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB'); S = im.size[0]
T = np.asarray(im).astype(np.float32) / 255
D = json.load(open(DUMP)); P = np.array(D['p'], np.float32).reshape(-1, 3); U = np.array(D['u'], np.float32).reshape(-1, 2) * S; F = np.array(D['i']).reshape(-1, 3)

# where on the body each dot of the picture sits
POS = np.zeros((S, S, 3), np.float32); HIT = np.zeros((S, S), bool)
for a, b, c in F:
    ua, ub, uc = U[a], U[b], U[c]; x0, y0 = np.floor(np.minimum(np.minimum(ua, ub), uc)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(ua, ub), uc)).astype(int) + 1
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, S), min(y1, S); d = (ub[0] - ua[0]) * (uc[1] - ua[1]) - (uc[0] - ua[0]) * (ub[1] - ua[1])
    if x1 <= x0 or y1 <= y0 or abs(d) < 1e-6: continue
    X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); v = ((X - ua[0]) * (uc[1] - ua[1]) - (uc[0] - ua[0]) * (Y - ua[1])) / d; w = ((ub[0] - ua[0]) * (Y - ua[1]) - (X - ua[0]) * (ub[1] - ua[1])) / d
    m = (v >= -.25) & (w >= -.25) & (v + w <= 1.25) & (~HIT[y0:y1, x0:x1] | ((v >= 0) & (w >= 0) & (v + w <= 1)))
    if m.any(): sub = POS[y0:y1, x0:x1]; sub[m] = (P[a] + v[..., None] * (P[b] - P[a]) + w[..., None] * (P[c] - P[a]))[m]; HIT[y0:y1, x0:x1] |= m
lo, hi = P.min(0), P.max(0); H = hi[1] - lo[1]; Q = (POS - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / H   # body heights: feet 0, top of the head 1

rng = np.random.default_rng(5); LAT = rng.random((32, 32, 32), np.float32)
def noise(p, f):   # smooth 3D noise 0..1
    q = p * f + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): r = r + LAT[(i[..., 0] + dx) % 32, (i[..., 1] + dy) % 32, (i[..., 2] + dz) % 32] * (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
    return r
def cracks(p, f):   # distance to the nearest crack: the edges between cells scattered in 3D
    from scipy.spatial import cKDTree
    k = 14; c = (np.stack(np.meshgrid(*[np.arange(-k, k)] * 3, indexing='ij'), -1).reshape(-1, 3) + rng.random((8 * k ** 3, 3))) / f
    w = p + (np.stack([noise(p, 14), noise(p + 3, 14), noise(p + 7, 14)], -1) - .5) * .05; d, _ = cKDTree(c).query(w.reshape(-1, 3), k=2); return (d[:, 1] - d[:, 0]).reshape(p.shape[:2])
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
lum = lambda c: c @ np.array([.3, .59, .11], np.float32)
def near(ref, r0, r1):   # 1 where the picture has this colour, whatever its shade
    c = T / np.maximum(lum(T)[..., None], .04); q = hexc(ref) / lum(hexc(ref)); d = np.linalg.norm(c - q, axis=-1); return np.clip((r1 - d) / (r1 - r0), 0, 1)
def paint(o, mask, ref, to, k=1):   # another colour, the old light and shade kept
    s = np.clip(lum(T) / lum(hexc(ref)), .35, 1.5)[..., None]; return o + (np.clip(hexc(to) * s, 0, 1) - o) * (mask * k)[..., None]
def patches(o, mask, to, f, at, seed=0): m = np.clip((noise(Q + seed, f) - at) / .04, 0, 1) * mask; return o + (hexc(to) - o) * m[..., None]
L = lum(T); O = T.copy()

if KIND == 'brute':      # cold and blue, like someone pulled out of a lake
    sk = near('#7f8470', .16, .24) * (L > .3) * (L < .66); O = paint(O, sk, '#7f8470', '#7391a3'); O = patches(O, sk, '#5d7688', 9, .62)
elif KIND == 'stalker':  # bruise purple: the green tubes stand out
    sk = near('#848e70', .16, .24) * (L > .47) * (L < .68); O = paint(O, sk, '#848e70', '#7d6c91'); O = patches(O, sk, '#625273', 8, .64)
elif KIND == 'mutant':   # skinned: raw red flesh with darker muscle bands
    sk = near('#939071', .17, .26) * (L > .42) * (L < .68); O = paint(O, sk, '#939071', '#ab665c'); band = np.sin((Q[..., 1] * 1 + Q[..., 0] * .6 + noise(Q, 6) * .12) * 95); O = O + (hexc('#8a4a45') - O) * (sk * np.clip((band - .45) / .3, 0, 1) * .75)[..., None]
elif KIND == 'thrower':  # caked in dry clay, the rope pale against it
    sk = near('#a09c7a', .16, .24) * (L > .5) * (L < .72); rope = near('#ae8a66', .2, .3) * (near('#ae8a66', 0, 1) > near('#a09c7a', 0, 1) + .04) * (L > .45) * (L < .66); sk = sk * (1 - rope); O = paint(O, sk, '#a09c7a', '#bd9258'); O = patches(O, sk, '#9c7443', 7, .6); O = paint(O, rope, '#ae8a66', '#e9dfbd')
elif KIND == 'gatling':  # pale as ash, in army trousers
    sk = near('#7f8a70', .09, .14) * (L > .38) * (L < .66); O = paint(O, sk, '#7f8a70', '#c4c3b4'); O = patches(O, sk, '#a3a294', 9, .64)
    gy = near('#5f5f5f', .1, .16) * (L > .28) * (L < .47) * (Q[..., 1] < .5) * (Q[..., 1] > .1); O = paint(O, gy, '#5f5f5f', '#66703f'); O = patches(O, gy, '#3f4a2b', 11, .55); O = patches(O, gy, '#8a8152', 12, .66, 4)
elif KIND.startswith('burnt') or KIND == 'cinder':   # cinder: the fire boss, a Brute; only his picture is written (OUT.webp), the model is the Brute's
    f = KIND == 'burnt_f'; boss = KIND == 'cinder'; hot = ~np.full((S, S), boss) & (T[..., 0] > .62) & (T[..., 0] - T[..., 2] > .32); eye = ~np.full((S, S), boss) & (T[..., 2] >= T[..., 0]) & (L > .45)
    cloth = (near('#a08a7c' if not f else '#ab9286', .07, .11) * (L > .5)) if not f else near('#ab9286', .06, .1) * (L > .56)
    if boss: cloth = np.clip((L - .7) / .08, 0, 1)
    cloth = cloth * (Q[..., 1] > .33) * (Q[..., 1] < .74); O = np.clip(hexc('#6f625b') * (L / .5)[..., None] ** 1.15, 0, 1)   # everything charred, its own light and shade kept
    O = O + (np.clip(hexc('#91867c') * (L / .56)[..., None], 0, 1) - O) * cloth[..., None]                                     # the shirt: ash grey
    O = patches(O, np.ones_like(L), '#4a413d', 7, .56); O = patches(O, np.ones_like(L), '#a39a91', 13, .72, 9)                 # soot, and flakes of ash
    c = cracks(Q, 9); live = np.clip((noise(Q + 5, 4.5) - .5) / .12, 0, 1) * (1 - cloth * .8); w = .0035 + .005 * live
    O = O * (1 - .55 * np.clip((.022 - c) / .014, 0, 1) * live)[..., None]; em = np.clip((w - c) / .0025, 0, 1) * live
    O = O + (hexc('#ff6a14') - O) * em[..., None]; O = O + (hexc('#ffc04a') - O) * (np.clip((w * .35 - c) / .002, 0, 1) * live)[..., None]
    O[hot] = hexc('#ff7a1c'); O[eye] = hexc('#ffd98a') * np.clip(L[eye] / .7, .6, 1)[:, None]
else: sys.exit('no look for ' + KIND)

from scipy.ndimage import distance_transform_edt   # the empty parts of the picture take the nearest body colour, or they bleed in when the game shrinks it for a zombie far away
iy, ix = distance_transform_edt(~HIT, return_distances=False, return_indices=True); O = O[iy, ix]
buf = io.BytesIO(); Image.fromarray((np.clip(O, 0, 1) * 255 + .5).astype(np.uint8)).save(buf, 'WEBP', quality=88, method=6); new = buf.getvalue()
if OUT.endswith('.webp'): open(OUT, 'wb').write(new); print(KIND, len(new)); sys.exit()
if '--png' in sys.argv: Image.fromarray((np.clip(O, 0, 1) * 255).astype(np.uint8)).save(OUT + '.png')
parts, at = [], 0   # the same file with the one picture swapped
order = sorted(range(len(G['bufferViews'])), key=lambda i: (G['bufferViews'][i].get('byteOffset', 0)) if G['bufferViews'][i].get('buffer', 0) == 0 else 1 << 40)
def off(v): e = v.get('extensions', {}).get('EXT_meshopt_compression'); return (e, 'byteOffset', e['byteLength'], e.get('byteOffset', 0)) if e and e['buffer'] == 0 else (v, 'byteOffset', v['byteLength'], v.get('byteOffset', 0)) if v.get('buffer', 0) == 0 else None
for i, (o, k, ln, was) in sorted(((i, off(v)) for i, v in enumerate(G['bufferViews']) if off(v)), key=lambda x: x[1][3]):
    d = new if i == view else B[was:was + ln]; at += (-at) % 8; parts.append((at, d)); o[k] = at
    if i == view: o['byteLength'] = len(d)
    at += len(d)
nb = bytearray(at + (-at) % 4)
for a, d in parts: nb[a:a + len(d)] = d
G['buffers'][0]['byteLength'] = len(nb); G['images'][IMG]['mimeType'] = 'image/webp'; j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(nb)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(nb), b'BIN\0') + bytes(nb)); print(KIND, len(raw), '->', 28 + len(j) + len(nb))
