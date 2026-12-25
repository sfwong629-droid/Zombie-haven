"""tools/art/item_art3d.py: turns an item's flat drawing (js/itemicons.js) into a picture with volume, assets/items/art/<id>.webp.

Owner, 25 Dec 2026: "The pictures style is good ... The samurai armor is too icon. Make it looks a little more 3d. The gun should look more 3D too."
Every part of the drawing is blown up like a cushion (or a rounded slab, for metal), laid on the parts under it, turned a little, lit from the
upper left with shadows between the parts, worn and scratched, and outlined in ink again.

  node tools/art/item_parts.js /tmp/parts 960 shotgun samurai
  python3 tools/art/item_art3d.py /tmp/parts assets/items/art shotgun samurai        (needs numpy, scipy, pillow)"""
import base64, json, os, sys, zlib
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve
from PIL import Image

GUNS = {'revolver', 'magnum', 'shotgun', 'smg', 'rifle', 'assault', 'crossbow', 'bow'}
HAND = {'nailbat', 'spear', 'axe', 'sledge', 'katana', 'shovel', 'roadsign', 'spiked'}
CLOTH = {'sup_cloth', 'biker', 'kevlar', 'military', 'plate', 'chef', 'medic', 'mechanic', 'garden', 'hivis', 'skisuit', 'raincoat', 'firecoat', 'hazmat', 'ghillie', 'tactical', 'swatarmor', 'knight', 'samurai'}
WOOD = {'#c68a4d', '#8a5a36', '#8a5a38', '#b87740', '#b8733c', '#8a5230', '#b9814a', '#9c6237', '#6b4e37', '#c0672f', '#96643c', '#7d5130'}
def lin(h): h = h if len(h) == 7 else '#' + ''.join(q * 2 for q in h[1:]); return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def inflate(m):   # the cushion over a mask: the root of the solution of "bend evenly, held at the edge"
    h, w = m.shape; s = max(1, int(np.ceil(max(h, w) / 260))); q = np.pad(m[::s, ::s] > .5, 1); idx = -np.ones(q.shape, int); n = q.sum()
    if n < 4: return m * .6
    idx[q] = np.arange(n); ys, xs = np.nonzero(q); I = [np.arange(n)]; J = [np.arange(n)]; V = [np.full(n, 4.)]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = idx[ys + dy, xs + dx]; k = j >= 0; I.append(np.nonzero(k)[0]); J.append(j[k]); V.append(np.full(k.sum(), -1.))
    u = np.zeros(q.shape); u[q] = spsolve(csr_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(n, n)), np.ones(n))
    u = nd.zoom(u[1:-1, 1:-1], (h / (q.shape[0] - 2), w / (q.shape[1] - 2)), order=1)[:h, :w] * s * s
    d = nd.distance_transform_edt(np.pad(m > .5, 1))[1:-1, 1:-1]; return np.where(m > .5, 1.55 * np.sqrt(np.maximum(u, d * .5)), 0)

def noise(rng, n, sig, stretch=None):
    a = rng.standard_normal((n, n)).astype(np.float32)
    if stretch is None: a = nd.gaussian_filter(a, sig, mode='wrap')
    else:   # drawn out along an angle
        a = nd.rotate(nd.gaussian_filter(a, (sig, sig * stretch[1]), mode='wrap'), -np.degrees(stretch[0]), reshape=False, mode='wrap', order=1)
    return a / (a.std() + 1e-9)

def build(src, id):
    D = json.load(open(os.path.join(src, id + '.json'))); U = D['unit']; N = 960; rng = np.random.default_rng(zlib.crc32(id.encode()))
    H = np.zeros((N, N), np.float32); C = np.zeros((N, N, 3), np.float32); ID = np.zeros((N, N), np.int32); GL = np.zeros((N, N), np.float32); INKM = np.zeros((N, N), np.float32)
    gun, hand, cloth = id in GUNS, id in HAND, id in CLOTH; sil = np.zeros((N, N), bool); big = noise(rng, N, 26); mid = noise(rng, N, 7); fine = noise(rng, N, 1.3)
    folds = np.abs(noise(rng, N, 13, (np.radians(68), 3.2))); area = sum(1 for p in D['parts'] if p['k'] in 'SR') and max(np.count_nonzero(np.frombuffer(base64.b64decode(p['a']), np.uint8) > 127) for p in D['parts'] if p['k'] in 'SR')
    k = 0
    for p in D['parts']:
        x0, y0, w, h = p['box']; a = np.frombuffer(base64.b64decode(p['a']), np.uint8).reshape(h, w) / 255.; S = (slice(y0, y0 + h), slice(x0, x0 + w)); c = lin(p['c'])
        if p['k'] in 'SR':
            k += 1; m = a > .5; z = inflate(a) / U; metal = c.max() - c.min() < .13 and c.mean() > .2 and not cloth or p['c'] in ('#c9d3da', '#a8b5bf', '#dbe3e8', '#9fadb8', '#b4c0c9', '#9aa7b1', '#e3ae3f')
            if id.startswith('sup_') and id != 'sup_mat': metal = False   # bottles, bandages and stones are not metal
            wood = p['c'] in WOOD and (gun or hand or id in ('sup_food', 'sup_wood')); size = m.sum() / area
            cap = (3.6 if metal else 4.6) if gun else (3.2 if metal and size > .3 else 5.5) if hand else 9 if cloth and size > .5 else 5 if cloth else 11 if size > .5 else 5
            if p['dir'] == '': cap *= .45
            z = cap * np.tanh(z / cap)
            under = H[S]; lay = under > 0; f = nd.gaussian_filter(np.where(m, under, 0), 2.2 * U) / np.maximum(nd.gaussian_filter(m.astype(np.float32), 2.2 * U), .05)
            cov = (lay & m).sum() / max(1, m.sum()); z = z * (.62 if cov > .85 else 1) + np.minimum(f, under.max() if lay.any() else 0) * (1 if cov > .3 else .5) + .35
            if cloth and not metal and size > .12: z = z + (folds[S] - .8) * -.42 * smooth(nd.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1] / U, .5, 4)
            col = np.ones((h, w, 3)) * c; g = col.mean(-1, keepdims=True); col = (g + (col - g) * .86) * (.68 if metal and c.mean() > .7 else .8 if c.mean() > .3 else .92)
            if wood:
                ys, xs = np.nonzero(m); e = np.linalg.eigh(np.cov(np.stack([xs, ys])))[1][:, 1]; gr = noise(rng, N, 1.7, (np.arctan2(e[1], e[0]), 16))[S]; col = col * (1 + .11 * gr[..., None]); col = np.where((gr < -1.5)[..., None], col * .72, col)
            col = col * (1 + .05 * big[S] + .035 * mid[S])[..., None]
            if id == 'sup_stone': col = col * (1 + .09 * fine[S] + .06 * mid[S])[..., None]
            dirt = smooth(big[S] * .7 + mid[S] * .55, 1.15, 1.5)[..., None]; col = col * (1 - dirt * .2) + np.array([.3, .2, .12]) * dirt * .1
            ed = nd.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1] / U
            if metal:   # worn bright along the edges, spots of rust, scratches
                wear = smooth(1.5 - ed + mid[S] * .75, .9, 1.4) * (ed > .55); col = col * (1 - wear[..., None] * .55) + np.array([.82, .85, .86]) * wear[..., None] * .55
                rust = smooth(noise(rng, N, 9)[S] + fine[S] * .25, 1.7, 2.1)[..., None]; col = col * (1 - rust * .55) + np.array([.42, .24, .14]) * rust * .55
            else: wear = smooth(1.2 - ed + mid[S] * .6, 1.0, 1.5) * (ed > .5) * .3; col = col + wear[..., None] * .35
            H[S] = np.where(m, z, H[S]); C[S] = np.where(m[..., None], col, C[S]); ID[S] = np.where(m, k, ID[S]); GL[S] = np.where(m, 1. if metal else .32 if wood or not cloth else .12, GL[S]); INKM[S] = np.where(m, 0, INKM[S]); sil[S] |= m
        else:
            a = a * sil[S]; ink = p['k'] == 'L' and c.mean() < .16
            if p['k'] == 'H': a = a * .4
            col = c * (.82 if c.mean() > .3 else 1); C[S] = C[S] * (1 - a[..., None]) + col * a[..., None]
            H[S] += (-.5 if p['k'] == 'L' and c.mean() < .5 else .3 if p['k'] == 'F' and c.mean() > .3 else -.25 if p['k'] == 'F' else 0) * nd.gaussian_filter(a, .25 * U)
    # scratches
    for i in range(16 if not cloth else 9):
        x, y = rng.integers(N * .12, N * .88, 2); L = rng.uniform(1.5, 5) * U; an = np.radians(rng.uniform(-70, -25)); t = np.linspace(0, 1, int(L * 1.5)); X = (x + np.cos(an) * L * t).astype(int).clip(0, N - 1); Y = (y + np.sin(an) * L * t).astype(int).clip(0, N - 1); s = np.zeros((N, N), np.float32); s[Y, X] = 1
        y1, x1 = max(0, Y.min() - 6), max(0, X.min() - 6); W = (slice(y1, Y.max() + 7), slice(x1, X.max() + 7)); q = np.clip(nd.gaussian_filter(s[W], .8) * 2.4, 0, 1)[..., None] * sil[W][..., None]; C[W] = C[W] * (1 - q * .5) + (np.array([.93, .92, .87]) if i % 3 else np.array([.1, .08, .07])) * q * .5
    H = np.where(sil, np.maximum(nd.gaussian_filter(H, .8), .2), 0)
    return D, U, H, C, ID, GL, sil

def picture(src, out, id):
    D, U, H, C, ID, GL, sil = build(src, id); N = H.shape[0]; M = 1280; gun, hand, cloth = id in GUNS, id in HAND, id in CLOTH
    ys, xs = np.nonzero(sil); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    # the turn: long things roll about their own length so the top shows, and swing a little; clothes and hats turn to three quarters, seen a bit from above
    def rot(ax, deg): ax = np.array(ax, float) / np.linalg.norm(ax); c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg)); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
    if gun or hand:
        e = np.linalg.eigh(np.cov(np.stack([xs - cx, ys - cy])))[1][:, 1]; e = e if e[0] > 0 else -e; R = rot([e[0], e[1], 0], 24 if gun else 16) @ rot([e[1], -e[0], 0], 20 if gun else 12)
    else: R = rot([1, 0, 0], 11) @ rot([0, 1, 0], 25 if cloth else 20)
    # view: x right, y down, z towards the eye; march each ray from the front through the solid |z| < H
    Ri = R.T; Hz = H * U; zmax = Hz.max() + 2; P = np.stack([xs - cx, ys - cy, np.zeros(len(xs))]); ext = np.concatenate([(R @ (P + np.array([[0], [0], [1]]) * s * Hz[ys, xs])) for s in (1, -1)], 1); lo, hi = ext[:2].min(1), ext[:2].max(1); sc = (hi - lo).max() / (M * .93); mc = (lo + hi) / 2
    gx, gy = np.meshgrid((np.arange(M) - M / 2 + .5) * sc + mc[0], (np.arange(M) - M / 2 + .5) * sc + mc[1]); gx, gy = gx.astype(np.float32).ravel(), gy.astype(np.float32).ravel(); T = np.abs(ext[2]).max() + 2
    def at(px, t, prec=False):
        X, Y = gx[px], gy[px]; q = [Ri[i, 0] * X + Ri[i, 1] * Y + Ri[i, 2] * t for i in range(3)]; u, v = q[0] + cx, q[1] + cy; iu, iv = np.clip(np.round(u).astype(np.int32), 0, N - 1), np.clip(np.round(v).astype(np.int32), 0, N - 1); return iu, iv, Hz[iv, iu] - np.abs(q[2])
    alive = np.arange(M * M); hit = np.full(M * M, np.nan, np.float32); step = 1.0
    for t in np.arange(T, -T, -step):
        iu, iv, s = at(alive, t); h = (s > 0) & (Hz[iv, iu] > 0); hit[alive[h]] = t; alive = alive[~h]
    ok = np.nonzero(~np.isnan(hit))[0]; a, b = hit[ok] + step, hit[ok].copy()
    for _ in range(6):
        m = (a + b) / 2; iu, iv, s = at(ok, m); ins = (s > 0) & (Hz[iv, iu] > 0); b = np.where(ins, m, b); a = np.where(ins, a, m)
    iu, iv, _ = at(ok, b); Z = np.full(M * M, -T, np.float32); Z[ok] = b; Z = nd.median_filter(Z.reshape(M, M), 5) / sc; mask = np.zeros(M * M, bool); mask[ok] = True; mask = mask.reshape(M, M)
    def img(A, fill=0): r = np.full((M * M,) + A.shape[2:], fill, np.float32); r[ok] = A[iv, iu]; return r.reshape((M, M) + A.shape[2:])
    col = img(C); idv = nd.median_filter(img(ID).astype(np.int16), 9); gl = img(GL); col = np.stack([nd.gaussian_filter(col[..., i], .6) for i in range(3)], -1)
    # normals from the depth (each smoothed only within the figure)
    def inner(A, s): w = nd.gaussian_filter(mask.astype(np.float32), s); return np.where(mask, nd.gaussian_filter(np.where(mask, A, 0), s) / np.maximum(w, 1e-3), 0)
    Zs = inner(Z, 2.2); Zf = np.where(mask, Zs, nd.grey_dilation(Zs, 5) if False else Zs); dy, dx = np.gradient(Zf); dx, dy = np.where(mask, dx, 0), np.where(mask, dy, 0); nz = 1 / np.sqrt(1 + dx * dx + dy * dy); nx, ny = -dx * nz, -dy * nz
    Lx, Ly, Lz = np.array([-.55, -.68, .62]) / np.linalg.norm([-.55, -.68, .62]); dif = nx * Lx + ny * Ly + nz * Lz
    # shadow: is something nearer the light standing in the way
    sh = np.zeros((M, M), np.float32)
    for i in range(1, 15):
        d = i * 3.2; q = nd.shift(np.where(mask, Z, -1e4), (-Ly * d / .78 , -Lx * d / .78), order=0, cval=-1e4); sh = np.maximum(sh, smooth(q - Z - d * Lz / .78, 1.5, 7) * (1 - i / 22))
    sh = nd.gaussian_filter(sh, 1.6); ao = np.clip((inner(Z, 14) - Z) / 26, 0, 1) * .55 + np.clip((inner(Z, 5) - Z) / 9, 0, 1) * .35
    # light in soft steps, like a painted comic picture
    lit = dif * (1 - .75 * sh) - ao * .55; tone = .46 + .27 * smooth(lit, .12, .24) + .25 * smooth(lit, .40, .54) + .17 * smooth(lit, .83, .93) + .07 * lit
    cool = np.array([.78, .84, 1.06]); warm = np.array([1.05, 1.01, .93]); k = smooth(tone, .55, 1.05)[..., None]; rgb = col * tone[..., None] * (cool * (1 - k) + warm * k) * 1.1
    hv = np.array([Lx, Ly, Lz + 1]); hv /= np.linalg.norm(hv); sp = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1); spec = smooth(sp ** 26, .45, .62) * gl * (1 - sh); rgb += (spec * .34)[..., None] * np.array([1, .98, .92])
    refl = smooth(-lit, -.05, .5) * smooth(nx + ny * .4, .45, .85) * (1 - ao); rgb += (refl * .09)[..., None] * np.array([.6, .75, 1]); g = np.random.default_rng(3).standard_normal((M, M)); rgb *= (1 + .02 * nd.gaussian_filter(g, 1.) * 3)[..., None]
    # ink: between the parts, over steps in depth, and thick round the outside
    e = np.zeros((M, M), bool)
    for ax in (0, 1): e |= (np.roll(idv, 1, ax) != idv) & mask; j = np.abs(np.roll(Z, 1, ax) - Z) > 11; e |= j & mask
    vary = 1 + .3 * nd.gaussian_filter(np.random.default_rng(5).standard_normal((M, M)), 22) * 22 * 1.8; ln = nd.distance_transform_edt(~e); ink = 1 - smooth(ln, 1.9 * np.clip(vary, .7, 1.4), 1.9 * np.clip(vary, .7, 1.4) + 1.3); I = np.array([.105, .075, .062])
    rgb = rgb * (1 - ink[..., None]) + I * ink[..., None]; od = nd.distance_transform_edt(~mask); al = 1 - smooth(od, 6.2, 7.4); solid = nd.gaussian_filter(mask.astype(np.float32), .7)[..., None]; rgb = np.where(mask[..., None], rgb, I) * solid + I * (1 - solid)
    im = np.concatenate([np.clip(rgb, 0, 1) * al[..., None], al[..., None]], -1); im = im.reshape(M // 2, 2, M // 2, 2, 4).mean((1, 3)); im = im[:, :].reshape(160, 4, 160, 4, 4).mean((1, 3)) if id.startswith('sup_') else im   # a supply is a small picture in a row; A = im[..., 3:]; im = np.concatenate([np.where(A > 0, im[..., :3] / np.maximum(A, 1e-4), 0), A], -1)
    Image.fromarray((im * 255 + .5).astype(np.uint8)).save(os.path.join(out, id + '.webp'), quality=86, method=5); print(id, os.path.getsize(os.path.join(out, id + '.webp')) // 1024, 'KB', flush=True)

if __name__ == '__main__':
    for i in sys.argv[3:]: picture(sys.argv[1], sys.argv[2], i)
