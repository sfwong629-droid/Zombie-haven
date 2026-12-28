"""tools/art/item_iso.py: item pictures as real solids, seen by one fixed isometric camera, painted like the shotgun, assets/items/art/<id>.webp.

Owner, 25 Dec 2026: "I want an isometric 3D view of the item in the art style similar to the shotgun ... I don't want it to look flatten".
Each item is a list of solid parts (signed distance functions) shaped and coloured after the reworked 3D model. x: to the right as you face
the item, y: up, z: towards its front.   python3 tools/art/item_iso.py <out folder> <pixels, 1280 for the real thing> riothelm army riot
(needs numpy, scipy, pillow)"""
import os, sys, zlib
import numpy as np
from scipy import ndimage as nd
from PIL import Image

YAW, ELEV = 38, 27   # the one camera
F = np.float32
def lin(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], F) / 255
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- solids
def smax(a, b, k=.03): h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * .25
def smin(a, b, k=.03): return -smax(-a, -b, k)
def ell(p, c, r): x, y, z = [(p[i] - c[i]) / r[i] for i in range(3)]; k0 = np.sqrt(x * x + y * y + z * z) + 1e-6; k1 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) + 1e-6; return k0 * (k0 - 1) / k1
def box(p, c, b, r=.03): q = [np.abs(p[i] - c[i]) - b[i] + r for i in range(3)]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def rod(p, a, b, ra, rb=None):   # a round bar between two points, thinner or thicker at the far end, with round ends
    rb = ra if rb is None else rb; d = [b[i] - a[i] for i in range(3)]; q = [p[i] - a[i] for i in range(3)]; t = np.clip(sum(q[i] * d[i] for i in range(3)) / sum(v * v for v in d), 0, 1); return np.sqrt(sum((q[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def frame(p, c, ax):   # the point in a frame at c whose y runs along ax
    ax = np.array(ax, float); ax /= np.linalg.norm(ax); s = np.cross(ax, [0, 0, 1.]); s /= np.linalg.norm(s); f = np.cross(s, ax); q = [p[i] - c[i] for i in range(3)]; return [sum(q[i] * F(v[i]) for i in range(3)) for v in (s, ax, f)]
def oval(x, z, a, b, n=2.): q = ((np.abs(x) / a) ** n + (np.abs(z) / b) ** n + 1e-9) ** (1 / n); return (q - 1) * np.minimum(a, b)

def item_riothelm():
    NAVY, WHITE, PAD, STEEL = '#35435f', '#e9e2d0', '#23262d', '#9aa6af'
    def skull(p, off=0.):   # a dome on top, straight sides under it
        x, y, z = p; return ell((x, np.maximum(y, 0) + 0, z), (0, 0, 0), (1 + off, 1.02 + off, 1.16 + off))
    def shell(p): x, y, z = p; d = smax(skull(p), -skull(p, -.09)); d = smax(d, -y - .78, .05); return smax(d, -smax(.42 - z, y - .10, .08), .05)
    def lining(p): x, y, z = p; d = np.maximum(skull(p, -.09), -skull(p, -.17)); d = np.maximum(d, -y - .70); return np.maximum(d, -np.maximum(.36 - z, y - .05))
    def band(p): return smax(smax(skull(p, .055), -skull(p, -.02)), np.abs(p[1] - .13) - .10, .035)
    def ridge(p): return smax(smax(skull(p, .075), -skull(p, -.02)), smax(np.abs(p[0]) - .17, .26 - p[1], .04), .05)
    def trim(p): x, y, z = p; d = smax(skull(p, .04), -skull(p, -.10)); return smax(d, np.abs(y + .72) - .06, .03)
    def visor(p): x, y, z = p; d = np.abs(skull(p, .13)) - .022; d = smax(d, np.maximum(y - .16, -y - .80), .04); return smax(d, smin(.30 - z, np.sqrt((y + .02) ** 2 + (z - .02) ** 2) - .21, .05), .04)   # the pane ends in an arm that reaches back to the hinge
    def edge(p): x, y, z = p; d = np.abs(skull(p, .13)) - .045; return smax(smax(d, np.abs(y + .78) - .035, .02), .28 - z, .03)
    disc = lambda s, r, h: (lambda p: smax(np.sqrt((p[1] - .0) ** 2 + (p[2] - .02) ** 2) - r, np.abs(p[0] - s * 1.12) - h, .04))
    cup = lambda s: (lambda p: ell(p, (s * .98, -.44, -.22), (.16, .30, .32)))
    out = [('shell', NAVY, 'paint', shell), ('lining', PAD, 'cloth', lining), ('cupL', NAVY, 'paint', cup(-1)), ('cupR', NAVY, 'paint', cup(1)), ('trim', PAD, 'cloth', trim), ('band', WHITE, 'paint', band), ('ridge', NAVY, 'paint', ridge)]
    for s in (-1, 1): out += [('disc%d' % s, '#4a5870', 'paint', disc(s, .23, .10)), ('bolt%d' % s, STEEL, 'metal', disc(s, .10, .145))]
    return out + [('edge', NAVY, 'cloth', edge), ('visor', '#a9dbe8', 'glass', visor)]

def item_army():
    GREEN, DARK, TAN, STRAP = '#7f8c42', '#4a5329', '#d8bd80', '#7a6a44'
    def pot(p, off=0.):
        x, y, z = p; fl = .15 * smooth(-y, .02, .42) ** 1.4; front = .10 * smooth(z, .5, 1.2) * smooth(-y, .05, .4); s = 1 / (1 + fl + front); return ell((x * s, np.maximum(y, 0), z * s), (0, 0, 0), (1 + off, .94 + off, 1.17 + off)) * .8
    def shell(p): x, y, z = p; return smax(smax(pot(p), -pot(p, -.08)), -y - .40 + .05 * np.abs(z), .06)
    def rim(p): x, y, z = p; return smax(smax(pot(p, .03), -pot(p, -.10)), np.abs(y + .385 - .05 * np.abs(z)) - .035, .03)
    def band(p): x, y, z = p; return smax(smax(pot(p, .045), -pot(p, -.03)), np.abs(y + .07) - .085, .03)
    def lining(p): return np.maximum(pot(p, -.08), -p[1] - .34)
    def buckle(p): return smax(smax(pot(p, .085), -pot(p, 0)), smax(np.abs(p[0]) - .13, np.maximum(np.abs(p[1] + .07) - .13, -p[2]), .03), .03)
    def loop(p): x, y, z = p; q = np.sqrt((x / .90) ** 2 + ((y + .36) / .92) ** 2) + 1e-6; d = np.abs(q - 1) * .90 - .028; zz = z - .10 - .22 * smooth(-y, .4, 1.3); return smax(smax(d, np.abs(zz) - .085, .02), y + .36, .02)
    def cup(p): x, y, z = p; q = np.sqrt((x / .90) ** 2 + ((y + .36) / .92) ** 2) + 1e-6; d = np.abs(q - 1) * .90 - .055; zz = z - .10 - .22 * smooth(-y, .4, 1.3); return smax(smax(d, np.abs(zz) - .15, .04), np.abs(x) - .30, .05)
    def slide(p): return box(p, (-.80, -.80, .24), (.07, .055, .13), .02)
    rivet = lambda c: (lambda p: ell(p, c, (.05, .05, .05)))
    return [('lining', '#3a3324', 'cloth', lining), ('shell', GREEN, 'paint', shell), ('rim', DARK, 'paint', rim), ('band', DARK, 'cloth', band), ('buckle', TAN, 'metal2', buckle), ('loop', STRAP, 'cloth', loop), ('cup', '#5e4f31', 'cloth', cup), ('slide', '#b9b3a0', 'metal', slide), ('rv1', '#a9ad86', 'metal', rivet((.99, .13, .22))), ('rv2', '#a9ad86', 'metal', rivet((.93, .13, -.45)))]

def item_riot():
    GREY, LIGHT, DARKG, NAVY, STEEL = '#6b675e', '#7f7b70', '#4a4841', '#454a60', '#9c988c'
    def torso(p, off=0.):
        x, y, z = p; a = .80 + .10 * smooth(y, -.5, .45) - .05 * smooth(-y, .2, .7) + .03 * smooth(-y, .8, 1.1); b = .50 + .06 * np.exp(-((y - .25) / .4) ** 2); return oval(x, z, a + off, b + off, 2.5) * .85
    slope = lambda p: p[1] - (.86 - .42 * np.clip(np.abs(p[0]) - .30, 0, 1))   # the shoulders fall away from the neck
    def body(p): return smax(smax(torso(p), slope(p), .12), -p[1] - 1.02, .04)
    neck = lambda p, off=0.: oval(p[0], p[2] - .02 - .10 * (p[1] - .8), .36 + off + .05 * (p[1] - .8), .33 + off, 2.2)
    def collar(p): return smax(smax(neck(p, .07), -neck(p, -.03)), smax(-(p[1] - .60), p[1] - 1.00 + .10 * p[2], .04), .035)
    def inside(p): return np.maximum(neck(p, -.02), np.maximum(-(p[1] - .5), p[1] - .90))
    def plate(y0, y1, w, off, side=0, back=False):   # a curved plate lying on the body
        def f(p):
            x, y, z = p; d = smax(torso(p, off), -torso(p, -.02)); d = smax(d, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2, .05); d = smax(d, np.abs(x - side) - w, .05); return smax(d, z if back else -z, .03)
        return f
    def chest(p): x, y, z = p; d = smax(torso(p, .10), -torso(p, -.02)); d = smax(d, smax(y - .60 + .0 * x, -y - .02, .05), .05); d = smax(d, (np.abs(x) * .86 + (y - .20) * .5) - .60, .05); return smax(smax(d, np.abs(x) - .64, .05), -z, .03)
    def girdle(y0, y1, off): return lambda p: smax(smax(torso(p, off), -torso(p, -.02)), np.abs(p[1] - (y0 + y1) / 2) - (y1 - y0) / 2, .035)
    def strap(s): return lambda p: smax(smax(smax(torso(p, .055), slope(p) - .075, .10), -smax(torso(p, -.03), slope(p) + .02, .10)), smax(np.abs(p[0] - s * .47) - .11, .35 - p[1], .03), .03)
    parts = [('body', DARKG, 'cloth', body), ('inside', '#1c1a19', 'cloth', inside), ('collar', GREY, 'cloth', collar), ('girdle', DARKG, 'cloth', girdle(-.98, -.84, .05)),
             ('chest', LIGHT, 'paint', chest)] + [('b%d%d' % (i, s), GREY, 'paint', plate(y0, y1, .285, .085, s * .305)) for i, (y0, y1) in enumerate(((-.38, -.06), (-.76, -.42))) for s in (-1, 1)]
    for s in (-1, 1):
        parts.append(('strap%d' % s, DARKG, 'cloth', strap(s)))
        for i, y in enumerate((-.22, -.59)): parts += [('sd%d%d' % (i, s), DARKG, 'cloth', (lambda s, y: lambda p: smax(smax(smax(torso(p, .05), -torso(p, -.02)), np.abs(p[1] - y) - .075, .02), -(s * p[0] - .60), .02))(s, y)), ('bk%d%d' % (i, s), STEEL, 'metal', (lambda s, y: lambda p: smax(smax(smax(torso(p, .10), -torso(p, 0)), np.abs(p[1] - y) - .105, .02), smax(np.abs(np.arctan2(p[2] / .5, s * p[0] / .8) - .42) * .75 - .085, -s * p[0], .02), .02))(s, y))]
        S, E, H = (s * .93, .46, 0), (s * 1.16, -.22, .02), (s * 1.18, -.86, .20); ax1, ax2 = [E[i] - S[i] for i in range(3)], [H[i] - E[i] for i in range(3)]
        parts.append(('arm%d' % s, NAVY, 'cloth', (lambda S, E: lambda p: rod(p, S, E, .245, .225))(S, E)))
        parts.append(('fore%d' % s, NAVY, 'cloth', (lambda E, H, ax: lambda p: (lambda q: smax(oval(q[0], q[2], .215, .215) , np.abs(q[1] - .34) - .40, .05))(frame(p, E, ax)))(E, H, ax2)))
        parts.append(('guard%d' % s, GREY, 'paint', (lambda E, ax: lambda p: (lambda q: smax(smax(oval(q[0], q[2], .285, .285, 3.), -oval(q[0], q[2], .19, .19)), np.abs(q[1] - .30) - .27, .07))(frame(p, E, ax)))(E, ax2)))
        parts.append(('gband%d' % s, DARKG, 'cloth', (lambda E, ax: lambda p: (lambda q: smax(smax(oval(q[0], q[2], .305, .305, 3.), -oval(q[0], q[2], .19, .19)), np.abs(q[1] - .30) - .045, .02))(frame(p, E, ax)))(E, ax2)))
        def cap(c, r, y0, x1, s=s):   # a shoulder plate: a bent shell with a flattened outer face, open below
            def f(p): d = smax(ell(p, c, r), s * (p[0] - c[0]) - x1, .10); d = smax(d, -smax(ell(p, c, [v - .075 for v in r]), s * (p[0] - c[0]) - x1 + .075, .10), .02); return smax(d, y0 - p[1] - .10 * np.abs(p[2]) / .4, .03)
            return f
        parts += [('pad0%d' % s, GREY, 'paint', cap((s * 1.02, .16, 0), (.42, .40, .37), .02, .27)), ('pad1%d' % s, LIGHT, 'paint', cap((s * .99, .34, 0), (.48, .42, .43), .28, .33)), ('padf%d' % s, DARKG, 'cloth', (lambda s: lambda p: rod(p, (s * .90, .44, 0), (s * 1.10, .05, 0), .27))(s))]
        for z in (-.20, .20): parts.append(('stud%d%d' % (s, z * 10), STEEL, 'metal', (lambda s, z: lambda p: ell(p, (s * 1.315, .40, z), (.035, .045, .045)))(s, z)))
    return parts

ITEMS = {k[5:]: v for k, v in list(globals().items()) if k.startswith('item_')}

def noise(rng, n, sig): a = nd.gaussian_filter(rng.standard_normal((n, n)).astype(F), sig, mode='wrap'); return a / a.std()

def trace(parts, px, X, Y, cam, T0, T1, eps):   # walk every ray to the nearest part; gives depth and which part
    fw, rt, up = cam; n = len(px); t = np.full(n, T0, F); who = np.full(n, -1, np.int16); alive = np.arange(n)
    for _ in range(90):
        P = [X[alive] * rt[i] + Y[alive] * up[i] + t[alive] * fw[i] for i in range(3)]; best = np.full(len(alive), 9, F); w = np.zeros(len(alive), np.int16)
        for k, q in enumerate(parts): d = q[3](P).astype(F); m = d < best; best[m] = d[m]; w[m] = k
        t[alive] += np.maximum(best * .82, eps * .4); h = best < eps; who[alive[h]] = w[h]; alive = alive[~h & (t[alive] < T1)]
        if not len(alive): break
    return t, who

def surface(parts, M, ext, cam, ctr):
    g = (np.arange(M) - M / 2 + .5) / M * ext * 2; X, Y = np.meshgrid(g + ctr[0], -g + ctr[1]); X, Y = X.astype(F).ravel(), Y.astype(F).ravel(); fw, rt, up = cam; s = 8; Mc = M // s
    c = np.arange(M * M).reshape(M, M)[s // 2::s, s // 2::s].ravel(); t, who = trace(parts, c, X[c], Y[c], cam, -4, 4, ext * 2 / M * s * .75); near = nd.binary_dilation((who >= 0).reshape(Mc, Mc), iterations=2)   # where there is anything at all
    t0 = nd.minimum_filter(np.where(who >= 0, t, 9).reshape(Mc, Mc), 5); px = np.nonzero(np.kron(near, np.ones((s, s), bool)).ravel())[0]
    t, who = trace(parts, px, X[px], Y[px], cam, np.float32(max(-4, t0.min() - .3)), 4, ext * 2 / M * .5); h = who >= 0; px, t, who = px[h], t[h], who[h]; P = [X[px] * rt[i] + Y[px] * up[i] + t * fw[i] for i in range(3)]; N = np.zeros((len(px), 3), F); e = .006
    for k, q in enumerate(parts):
        m = who == k
        if m.any():
            Q = [v[m] for v in P]
            for i in range(3): a = list(Q); b = list(Q); a[i] = a[i] + F(e); b[i] = b[i] - F(e); N[m, i] = q[3](a) - q[3](b)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; return px, t, who, P, N

def paint(parts, M, ext, cam, ctr, seed):
    px, t, who, P, N = surface(parts, M, ext, cam, ctr); fw, rt, up = cam; k = M / 1280; rng = np.random.default_rng(seed); sc = M / (ext * 2)
    full = lambda v, fill=0.: (lambda a: (a.__setitem__(px, v), a.reshape((M, M) + np.shape(v)[1:]))[1])(np.full((M * M,) + np.shape(v)[1:], fill, F))
    mask = full(np.ones(len(px), F)) > 0; Z = full(-t * sc, -1e4); idv = full(who.astype(F), -1).astype(np.int16); nx, ny, nz = full(N @ rt.astype(F)), full(-(N @ up.astype(F))), full(-(N @ fw.astype(F)))
    col = np.zeros((len(px), 3), F); mat = np.zeros(len(px), np.int8); MATS = ['cloth', 'paint', 'metal', 'metal2', 'glass', 'leather', 'wood']
    for i, q in enumerate(parts):
        m = who == i
        if m.any(): c = np.repeat(lin(q[1])[None], m.sum(), 0); col[m] = q[4]([v[m] for v in P], c) if len(q) > 4 else c; mat[m] = MATS.index(q[2])
    col, mat = full(col), full(mat.astype(F)).astype(int); metal, painted = (mat == 2) | (mat == 3), mat == 1; g = col.mean(-1, keepdims=True); col = (g + (col - g) * .9) * .84
    big, mid, fine = noise(rng, M, 26 * k), noise(rng, M, 7 * k), noise(rng, M, 1.4 * k); col = col * (1 + .022 * big + .016 * mid)[..., None]
    # worn edges: bright where the surface turns outwards sharply, on paint and metal
    inner = lambda A, s: (lambda w: np.where(mask, nd.gaussian_filter(np.where(mask, A, 0), s) / np.maximum(w, 1e-3), 0))(nd.gaussian_filter(mask.astype(F), s))
    turn = np.zeros((M, M), F)
    for r in (3 * k, 6 * k): r = max(1, int(round(r))); same = (np.roll(idv, r, 1) == idv) & (np.roll(idv, -r, 1) == idv) & (np.roll(idv, r, 0) == idv) & (np.roll(idv, -r, 0) == idv); turn = np.maximum(turn, np.where(same, (np.roll(nx, -r, 1) - np.roll(nx, r, 1)) + (np.roll(ny, -r, 0) - np.roll(ny, r, 0)), 0))
    rim = smooth(nd.gaussian_filter(turn, 1.6 * k), .20, .50); worn = rim * smooth(mid * .4 + big * .8, -1.0, -.2)
    hard = (metal | painted); col = col * (1 - (worn * hard * .55)[..., None]) + np.array([.80, .81, .78], F) * (worn * hard * .55)[..., None]; col = col * (1 + (rim * ~hard * .22)[..., None])
    near = smooth(-nd.distance_transform_edt(~((rim > .5) & hard)), -26 * k, -6 * k); chip = smooth(big * .5 + mid * .75 + fine * .12 + near * .75, 1.95, 2.1) * hard * .6; col = col * (1 - chip[..., None]) + np.array([.62, .61, .57], F) * chip[..., None]; rust = smooth(noise(rng, M, 10 * k) + fine * .25 + near * .5, 2.5, 2.75) * hard * .55; col = col * (1 - rust[..., None]) + np.array([.42, .24, .14], F) * rust[..., None]
    for _ in range(12):   # scratches
        x, y = rng.integers(M * .15, M * .85, 2); L = rng.uniform(20, 60) * k; an = np.radians(rng.uniform(-70, -25)); u = np.linspace(0, 1, int(L * 2) + 2); s = np.zeros((M, M), F); s[(y + np.sin(an) * L * u).astype(int).clip(0, M - 1), (x + np.cos(an) * L * u).astype(int).clip(0, M - 1)] = 1; s = np.clip(nd.gaussian_filter(s, .9 * k) * 2.6 * k, 0, 1) * mask * hard; col = col * (1 - s[..., None] * .45) + np.array([.9, .89, .84], F) * s[..., None] * .45
    Lv = np.array([-.62, -.62, .60]); Lx, Ly, Lz = Lv / np.linalg.norm(Lv); dif = nx * Lx + ny * Ly + nz * Lz; sh = np.zeros((M, M), F)
    for i in range(1, 17): d = i * 4.2 * k; q = nd.shift(Z, (-Ly * d / .8, -Lx * d / .8), order=0, cval=-1e4); sh = np.maximum(sh, smooth(q - Z - d * Lz / .8, 2 * k, 8 * k) * (q - Z < 170 * k) * (1 - i / 26))
    sh = nd.gaussian_filter(sh, 1.4 * k); ao = np.clip((inner(Z, 16 * k) - Z) / (34 * k), 0, 1) * .5 + np.clip((inner(Z, 5 * k) - Z) / (10 * k), 0, 1) * .3
    lit = dif * (1 - .7 * sh) - ao * .5; tone = .47 + .26 * smooth(lit, .10, .20) + .24 * smooth(lit, .42, .52) + .16 * smooth(lit, .84, .92) + .06 * lit; w = smooth(tone, .55, 1.05)[..., None]; rgb = col * tone[..., None] * (np.array([.78, .84, 1.06], F) * (1 - w) + np.array([1.05, 1.01, .93], F) * w) * 1.12
    hv = np.array([Lx, Ly, Lz + 1]); hv /= np.linalg.norm(hv); sp = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1); gloss = np.where(metal, .42, np.where(painted, .26, np.where(mat == 5, .16, .0))); wob = .02 * mid + .02 * big; streak = smooth(sp ** 22 + wob, .50, .60) * (1 - smooth(sp ** 22 + wob, .70, .78)) * smooth(-nx + ny * .2 + .02 * big, .28, .36) + smooth(sp ** 160 + wob, .60, .75) * .55 * metal; streak = streak * (metal | (mat == 5)); rgb += (streak * gloss * (1 - sh))[..., None] * np.array([1, .98, .92], F)
    rgb += (smooth(-lit, -.05, .5) * smooth(nx + ny * .4, .45, .85) * (1 - ao) * .10)[..., None] * np.array([.6, .75, 1], F); return rgb, mask, idv, Z, nx, ny, nz, sh

def picture(out, id, M=1280):
    parts = ITEMS[id](); a, e = np.radians(YAW), np.radians(ELEV); back = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); rt = np.array([np.cos(a), 0, -np.sin(a)]); cam = (-back, rt, np.cross(back, rt)); seed = zlib.crc32(id.encode())
    _, t, who, P, _ = surface(parts, 192, 2.9, cam, (0, 0)); u, v = sum(P[i] * rt[i] for i in range(3)), sum(P[i] * cam[2][i] for i in range(3)); ctr = ((u.min() + u.max()) / 2, (v.min() + v.max()) / 2); ext = max(u.max() - u.min(), v.max() - v.min()) / 2 * 1.075
    glass = [q for q in parts if q[2] == 'glass']; solid = [q for q in parts if q[2] != 'glass']; k = M / 1280; rgb, mask, idv, Z, *_ = paint(solid, M, ext, cam, ctr, seed)
    def ink(rgb, mask, idv, Z):
        ed = np.zeros((M, M), bool)
        for ax in (0, 1): ed |= (np.roll(idv, 1, ax) != idv) & mask; ed |= (np.abs(np.roll(Z, 1, ax) - Z) > 14 * k) & mask
        vary = np.clip(1 + .5 * noise(np.random.default_rng(5), M, 22 * k), .75, 1.4); q = (1 - smooth(nd.distance_transform_edt(~ed), 1.9 * k * vary, (1.9 * vary + 1.4) * k))[..., None]; return rgb * (1 - q) + np.array([.105, .075, .062], F) * q
    rgb = ink(rgb, mask, idv, Z)
    if glass:   # the pane is laid over what is behind it: blue, with two clean gleams
        px, t, who, P, N = surface(glass, M, ext, cam, ctr); G = np.zeros(M * M, bool); G[px] = True; Zg = np.full(M * M, -1e4, F); Zg[px] = -t * M / (ext * 2); G, Zg = G.reshape(M, M), Zg.reshape(M, M); front = G & (Zg > Z - 1); nrm = np.zeros((M * M, 3), F); nrm[px] = N; nrm = nrm.reshape(M, M, 3); nx, ny = nrm @ rt.astype(F), -(nrm @ cam[2].astype(F))
        x, y = np.full(M * M, 9, F), np.full(M * M, 9, F); an = np.arctan2(P[0], P[2]); x[px] = an; y[px] = P[1]; x, y = x.reshape(M, M), y.reshape(M, M); face = np.abs(nx * rt[2] * 0 + (nrm @ back.astype(F)))
        c = lin(glass[0][1]) * (.62 + .30 * smooth(-nx - ny * .6, -.5, .7))[..., None]; al = .60 + .30 * (1 - face); gle = ((np.abs(x - .25 + y * .35) < .085) | (np.abs(x - .47 + y * .35) < .03)) & (np.abs(y + .32) < .36); c = np.where(gle[..., None], c * .45 + .52, c); al = np.where(gle, np.maximum(al, .8), al)
        rgb = np.where(front[..., None], np.where(mask[..., None], rgb, .12) * (1 - al[..., None]) + c * al[..., None], rgb); idv = np.where(front, 90, idv); Z = np.where(front, Zg, Z); mask = mask | front; ed = front & ~nd.binary_erosion(front, iterations=max(1, int(2.6 * k))); rgb = np.where(ed[..., None], np.array([.105, .075, .062], F), rgb); rim = front & ~nd.binary_erosion(front, iterations=max(1, int(7 * k))) & ~ed; rgb = np.where(rim[..., None], rgb * .6 + .34, rgb)
    od = nd.distance_transform_edt(~mask); al = 1 - smooth(od, 6.4 * k, 7.6 * k); s = nd.gaussian_filter(mask.astype(F), .7 * k)[..., None]; I = np.array([.105, .075, .062], F); rgb = np.where(mask[..., None], rgb, I) * s + I * (1 - s)
    im = np.concatenate([np.clip(rgb, 0, 1) * al[..., None], al[..., None]], -1); q = max(1, M // 640); im = im.reshape(M // q, q, M // q, q, 4).mean((1, 3)); A = im[..., 3:]; im = np.concatenate([np.where(A > 0, im[..., :3] / np.maximum(A, 1e-4), 0), A], -1)
    f = os.path.join(out, id + '.webp'); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f, quality=86, method=5); print(id, os.path.getsize(f) // 1024, 'KB', flush=True)

if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.modules['item_iso'] = sys.modules['__main__']
    for name in ('iso_clothes', 'iso_hats', 'iso_weapons', 'iso_gear', 'iso_supplies', 'iso_older', 'iso_new', 'iso_kit'):
        try: m = __import__(name)
        except ModuleNotFoundError: continue
        ITEMS.update({k[5:]: v for k, v in vars(m).items() if k.startswith('item_')})
    for i in sys.argv[3:]: picture(sys.argv[1], i, int(sys.argv[2]))
