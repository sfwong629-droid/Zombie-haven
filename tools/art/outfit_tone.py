#!/usr/bin/env python3
"""outfit_tone.py IN.glb OUT.glb kind   bring an outfit's own picture up to the colours of its bag picture (assets/items/art). Nothing else in the file changes.

27 Dec 2026, model polish: in the town these nine were darker and greyer than the pictures they are chosen by. The coveralls read as black, the knight as a
grey rag, and the parka, raincoat and army greens as one dark green. Each line: the cloth's colour now, the colour it should have, how near a colour must be;
the picture's own light and shade are kept, and skin, boots and the other cloths are left alone. (Biker, Riot, SWAT and Kevlar: tools/art/outfit_look.py)
"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

LOOK = {
    'leather': [('#61421f', '#80502c', .16)], 'mechanic': [('#1f2c55', '#2b4488', .75)], 'military': [('#5b642c', '#687a40', .16), ('#6a4f30', '#735a38', .12)],
    'parka': [('#1c4040', '#1d5c4b', .30)], 'raincoat': [('#40601e', '#5b9032', .30)], 'knight': [('#84817c', '#b0bdca', .16)],
    'samurai': [('#8a2a28', '#b53a32', .34), ('#33456b', '#44659f', .30)], 'tactical': [('#5f6a2e', '#66764a', .12), ('#9c834b', '#b89a5c', .14)], 'ghillie': [('#66682c', '#6f8036', .14), ('#6c5626', '#94773a', .12)] }
IN, OUT, KIND = sys.argv[1:4]
raw = open(IN, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; G = json.loads(raw[20:20 + n]); B = raw[28 + n:28 + n + struct.unpack('<I', raw[20 + n:24 + n])[0]]
IMG = next(i for i, _ in enumerate(G['images'])); view = G['images'][IMG]['bufferView']; bv = G['bufferViews'][view]
im = Image.open(io.BytesIO(B[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB'); T = np.asarray(im).astype(np.float32) / 255
W = np.array([.3, .59, .11], np.float32); L = T @ W; hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
skin = np.clip((L - .62) / .06, 0, 1) * np.clip((T[..., 0] - T[..., 2] - .15) / .06, 0, 1); chroma = T / np.maximum(L, .05)[..., None]; O = T.copy()
rules = LOOK[KIND]; D = [np.linalg.norm(chroma - hexc(a) / (hexc(a) @ W), axis=-1) for a, _, _ in rules]
for i, (a, to, w) in enumerate(rules):
    m = np.clip((w * 1.5 - D[i]) / (w * .5), 0, 1) * (1 - skin); 
    for j, d in enumerate(D): m = m * (1 if j == i else np.clip((d - D[i]) / .04 + .5, 0, 1))   # the nearer of two cloths wins
    if KIND == 'mechanic': m = np.clip((T[..., 2] - T[..., 0] - .05) / .05, 0, 1) * (1 - skin); m = np.maximum(m, np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))).astype(np.float32) / 255 * (L < .3))   # so dark that its colour is told by blue over red; the black flecks inside the cloth are filled in
    if KIND == 'knight': m = m * np.clip((L - .28) / .1, 0, 1)                                    # the gaps between the plates stay dark
    O = O + (np.clip(hexc(to) * np.clip(L / (hexc(a) @ W), .62 if KIND == 'mechanic' else .35, 1.45)[..., None], 0, 1) - O) * m[..., None]
buf = io.BytesIO(); Image.fromarray((np.clip(O, 0, 1) * 255 + .5).astype(np.uint8)).save(buf, 'WEBP', quality=88, method=6); new = buf.getvalue(); parts, at = [], 0
def off(v): e = v.get('extensions', {}).get('EXT_meshopt_compression'); return (e, e['byteLength'], e.get('byteOffset', 0)) if e and e['buffer'] == 0 else (v, v['byteLength'], v.get('byteOffset', 0)) if v.get('buffer', 0) == 0 else None
for i, (o, ln, was) in sorted(((i, off(v)) for i, v in enumerate(G['bufferViews']) if off(v)), key=lambda x: x[1][2]):   # the same file with the one picture swapped
    d = new if i == view else B[was:was + ln]; at += (-at) % 8; parts.append((at, d)); o['byteOffset'] = at; at += len(d)
    if i == view: o['byteLength'] = len(d)
nb = bytearray(at + (-at) % 4)
for a, d in parts: nb[a:a + len(d)] = d
G['buffers'][0]['byteLength'] = len(nb); G['images'][IMG]['mimeType'] = 'image/webp'; j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(nb)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(nb), b'BIN\0') + bytes(nb)); print(KIND, len(raw), '->', 28 + len(j) + len(nb))
