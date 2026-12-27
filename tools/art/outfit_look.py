#!/usr/bin/env python3
"""outfit_look.py IN.glb OUT.glb kind   repaint an outfit's own picture, nothing else in the file changes (shape, fit and bones stay as they are).

27 Dec 2026: Biker Leathers, Riot Gear, SWAT Armor and the Kevlar Vest were all near-black, so people in armour looked the same. Now: Biker black with red
pads, Riot pale plates over navy, SWAT black with tan pads and pouches, Kevlar blue over a light shirt like its picture. The dark and light parts are told
apart by their brightness. The bag pictures (assets/items/art) go through the same colours:  outfit_look.py IN.webp OUT.webp kind
"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import label

IN, OUT, KIND = sys.argv[1:4]
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
W = np.array([.3, .59, .11], np.float32)
step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)

def picture(im):   # the bag picture (assets/items/art): painted with outlines and light, so only the hue moves; the plates and pads are its lighter parts
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; T = a[..., :3]; L = T @ W; S = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255 @ W
    blue = step(T[..., 2] - T[..., 0], .05, .1)
    def dye(m, ref, to, hi=1.5): return T + (np.clip(hexc(to) * np.clip(L / ref, 0, hi)[..., None], 0, 1) - T) * m[..., None]
    if KIND == 'biker': O = dye(step(S, .27, .31) * (1 - step(L, .62, .7)), .42, '#a3322b')
    elif KIND == 'riot': k = step(S, .24, .32)[..., None]; O = dye(1 - blue, .42, '#8593a3') * k + dye(step(L, .1, .17), .24, '#2c3f66', 1.8) * (1 - k)
    elif KIND == 'swatarmor': O = dye(step(S, .27, .31) * (1 - blue), .42, '#93805a')
    else: sys.exit('its picture is right already')
    return Image.fromarray((np.concatenate([np.clip(O, 0, 1), a[..., 3:]], -1) * 255 + .5).astype(np.uint8), 'RGBA')

def look(im):
    T = np.asarray(im.convert('RGB')).astype(np.float32) / 255; L = T @ W; S = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255; SL = S @ W
    warm = step(S[..., 0] - S[..., 2], .09, .14)                                    # skin, boots: left alone
    def dye(o, m, ref, to, lo=.5, hi=1.6): return o + (np.clip(hexc(to) * np.clip(L / ref, lo, hi)[..., None], 0, 1) - o) * m[..., None]
    O = T.copy(); cloth = 1 - warm
    def solid(m, n):   # only patches of a real size: specks and slivers go back to what is round them
        b, k = label(m > .5); s = np.bincount(b.ravel()); s[0] = 0; m = m * (s[b] >= n); h, k = label(m <= .5); s = np.bincount(h.ravel()); s[0] = 1 << 30; return np.maximum(m, (s[h] < n) * 1.)
    if KIND == 'biker':
        shine = step(L, .36, .44)                                                    # buckles and zips stay steel
        pad = solid(step(SL, .25, .275), 700) * cloth * (1 - shine); O = dye(O, cloth * (1 - pad) * (1 - shine), .2, '#2f2b2e'); O = dye(O, pad, .3, '#a3322b')
    elif KIND == 'riot':
        R = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255; navy = solid(step(R[..., 2] - R[..., 0], .035, .045), 1500); O = dye(O, cloth * (1 - navy), .34, '#8593a3', .72, 1.35); O = dye(O, cloth * navy, .3, '#2c3f66')
    elif KIND == 'swatarmor':
        pad = step(SL, .275, .3) * cloth; O = dye(O, cloth * (1 - pad), .22, '#2b2e33'); O = dye(O, pad, .32, '#93805a')
    elif KIND == 'kevlar':
        navy = solid(step(S[..., 2] - S[..., 0], .055, .07), 600); shirt = step(SL, .315, .34) * (1 - navy) * cloth; O = dye(O, navy, .21, '#3059a0', .72, 1.3); O = dye(O, shirt, .38, '#a39c91')
    else: sys.exit('no look for ' + KIND)
    return Image.fromarray((np.clip(O, 0, 1) * 255 + .5).astype(np.uint8))

if IN.endswith('.webp'): picture(Image.open(IN)).save(OUT, 'WEBP', quality=90, method=6); sys.exit()
raw = open(IN, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; G = json.loads(raw[20:20 + n]); B = raw[28 + n:28 + n + struct.unpack('<I', raw[20 + n:24 + n])[0]]
view = G['images'][0]['bufferView']; bv = G['bufferViews'][view]; at0 = bv.get('byteOffset', 0); buf = io.BytesIO(); im = look(Image.open(io.BytesIO(B[at0:at0 + bv['byteLength']])))
im.save(buf, 'JPEG', quality=90); new = buf.getvalue()
if '--png' in sys.argv: im.save(OUT + '.png')
out = bytearray()
for i, v in sorted(enumerate(G['bufferViews']), key=lambda x: x[1].get('byteOffset', 0)):
    d = new if i == view else B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]; out += b'\0' * (-len(out) % 8); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
out += b'\0' * (-len(out) % 4); G['buffers'][0]['byteLength'] = len(out); j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)); print(KIND, len(raw), '->', 28 + len(j) + len(out))
