#!/usr/bin/env python3
"""special_look.py IN.glb DUMP.json OUT.glb kind   repaint a special zombie's own picture, nothing else in the file changes (moves, shape and size stay as they are).

27 Dec 2026, model polish: the dog was one flat grey-brown and the stag one flat red-brown, the two soldiers were one olive from boots to helmet, and the riot
officer was a black shape. DUMP.json: the body's points, picture places and faces (tools/art/zombie_dump.mjs), so a saddle, a pale belly or camouflage can be
drawn on the body in 3D and run across the joins of the picture. The first part is the same as in tools/art/zombie_look.py.
"""
import io, json, struct, sys
import numpy as np
from scipy.ndimage import gaussian_filter, median_filter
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

if KIND == 'dog':        # a shepherd: tan, a dark saddle and ears, a pale belly and cheeks
    sk = np.clip(gaussian_filter(near('#7b7568', .2, .34) * (L > .2) * (L < .6) * (T[..., 0] - T[..., 1] < .10), 3) * 2.2 - .6, 0, 1); T = np.stack([median_filter(T[..., i], 9) for i in range(3)], -1) * sk[..., None] + T * (1 - sk[..., None]); O = T.copy(); y = Q[..., 1]; w = (noise(Q, 9) - .5) * .12
    O = paint(O, sk, '#7b7568', '#b98c55'); O = paint(O, sk * np.clip((y + w - .53) / .03, 0, 1) * (Q[..., 2] < .30), '#7b7568', '#4a4038'); O = paint(O, sk * np.clip((.42 + w - y) / .03, 0, 1) * (y > .30) * (np.abs(Q[..., 0]) < .09), '#7b7568', '#dcc79b')
    O = paint(O, sk * (y > .92), '#7b7568', '#4a4038')
    red = gaussian_filter(((T[..., 0] - T[..., 1] > .10) * (y > .48) * (y < .74) * (Q[..., 2] > .16) * (Q[..., 2] < .36)).astype(np.float32), 3); O = O + (hexc('#4a4038') - O) * np.clip(red * 3 - .3, 0, 1)[..., None]   # the painted collar goes: he wears a real one
    e = np.minimum(np.linalg.norm(Q - [-.053, .775, .39], axis=-1), np.linalg.norm(Q - [.053, .775, .39], axis=-1)); O = O + (hexc('#241d1a') - O) * np.clip((.036 - e) / .004, 0, 1)[..., None]; O = O + (hexc('#f6f3df') - O) * np.clip((.026 - e) / .004, 0, 1)[..., None]   # the dead white eyes
elif KIND == 'stag':     # a darker back, a cream belly and throat, bone antlers, moss growing on it
    sk = near('#8f6d5f', .14, .24); y = Q[..., 1]; w = (noise(Q, 8) - .5) * .12; horn = np.clip((y + w * .2 - .80) / .02, 0, 1)
    O = paint(O, sk, '#8f6d5f', '#a5754c'); O = paint(O, sk * np.clip((y + w - .52) / .03, 0, 1) * (Q[..., 2] < .12), '#8f6d5f', '#6b4a35'); O = paint(O, sk * np.clip((.40 + w - y) / .03, 0, 1) * (y > .26), '#8f6d5f', '#d9c39a')
    O = patches(O, sk * (y > .45) * (y < .66), '#7d9a4a', 9, .66, 3); O = paint(O, sk * horn, '#8f6d5f', '#d8c9a2'); O = patches(O, horn * sk, '#7d9a4a', 14, .64, 5)
elif KIND == 'riot':     # the black shirt and the navy trousers in clear blues, so he is not a hole in the picture
    y = Q[..., 1]; dk = (L > .1) * (L < .36) * (1 - near('#8b9488', .05, .12) * (L > .4)) * (T[..., 0] - T[..., 1] < .06)
    navy = dk * np.clip((T[..., 2] - T[..., 0] - .035) / .03, 0, 1); O = paint(O, dk * (1 - navy), '#3b3c3d', '#56637a'); O = paint(O, navy, '#3b3b4c', '#34487f')
elif KIND in ('soldier_m', 'soldier_f'):   # camouflage: green for one, desert sand for the other
    c = near('#766f3b', .12, .2) * (L > .2) * (L < .56); a, b, d = ('#6f7a3c', '#434f28', '#a89a5a') if KIND == 'soldier_m' else ('#b39a66', '#7c6340', '#d8c696'); boot = (Q[..., 1] < .13)
    O = paint(O, c * ~boot, '#766f3b', a); O = patches(O, c * ~boot, b, 7.5, .56); O = patches(O, c * ~boot, d, 9, .68, 4)
elif KIND == 'leaper':   # the fast one: a bright running vest
    c = near('#6f4a42', .14, .24) * (L > .12) * (L < .45) * (Q[..., 1] > .45) * (Q[..., 1] < .80); O = paint(O, c, '#6f4a42', '#e07a2c')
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
