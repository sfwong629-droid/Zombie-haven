"""tools/art/iso_supplies.py: the eight supplies for tools/art/item_iso.py."""
import numpy as np
from item_iso import F, lin, smooth, smax, smin, ell, box, rod, oval
from iso_weapons import grain
B = (-1, 1)
def turned(c, an, f, tilt=0.):   # a part standing at c, turned about the upright, then leaned
    ca, sa, ct, st = [F(v) for v in (np.cos(np.radians(an)), np.sin(np.radians(an)), np.cos(np.radians(tilt)), np.sin(np.radians(tilt)))]
    def g(p): x, y, z = [p[i] - c[i] for i in range(3)]; x, z = x * ca - z * sa, x * sa + z * ca; return (x * ct + y * st, -x * st + y * ct, z)
    return (lambda p: f(g(p))), (lambda h: lambda P, k: h(g(P), k))
def cyl(r, h, k=.03): return lambda p: smax(np.sqrt(p[0] ** 2 + p[2] ** 2) - r, np.abs(p[1]) - h, k)

def item_sup_wood():
    def end(P, c, y, z): r = np.sqrt((P[1] - y) ** 2 + (P[2] - z) ** 2); m = (np.abs(P[0]) > 1.055); cut = np.where((np.sin(r * 62 + .6 * np.sin(np.arctan2(P[1] - y, P[2] - z) * 3)) > .35)[:, None], lin('#d49a58'), lin('#ffd69b')); return np.where((m & (r < .285))[:, None], cut, grain(P, c, .45))
    q = []
    for i, (y, z, r, s) in enumerate(((-.62, -.70, .34, .0), (-.62, .0, .345, .05), (-.62, .70, .34, -.03), (-.03, -.35, .335, .04), (-.03, .35, .34, -.02), (.55, .0, .33, .03))):
        q.append(('l%d' % i, '#80502c', 'wood', (lambda y, z, r, i: lambda p: smax(np.sqrt((p[1] - y) ** 2 + (p[2] - z) ** 2) - r + .014 * np.sin(np.arctan2(p[1] - y, p[2] - z) * 9 + 2 * np.sin(p[0] * 2 + i)), np.abs(p[0]) - 1.10, .04))(y, z, r, i), (lambda y, z: lambda P, c: end(P, c, y, z))(y, z)))
    T = np.array([(-.62, .70), (.55, .0), (-.62, -.70)])   # two ropes round the whole bundle
    def hull(p):
        d = np.full(p[0].shape, 9., F)
        for i in range(3): a, b = T[i], T[(i + 1) % 3]; e = b - a; t = np.clip(((p[1] - a[0]) * e[0] + (p[2] - a[1]) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(p[1] - a[0] - e[0] * t, p[2] - a[1] - e[1] * t))
        return d
    ins = lambda p: np.abs(hull(p) - .365)
    return q + [('r%d' % s, '#d8c396', 'cloth', (lambda s: lambda p: np.sqrt(ins(p) ** 2 + (p[0] - s * .55) ** 2) - .055 + .010 * np.sin((p[1] + p[2]) * 40 + p[0] * 40))(s)) for s in B]

def item_sup_stone():
    def rock(c, r, seed, n=16):
        g = np.random.default_rng(seed); i = np.arange(n) + .5; u = 1 - 2 * i / n; w = np.sqrt(1 - u * u); N = np.stack([w * np.cos(i * 2.39996), u, w * np.sin(i * 2.39996)], 1) + g.normal(0, .20, (n, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); h = g.uniform(.80, 1.0, n)
        def f(p): x, y, z = [(p[i] - c[i]) / r[i] for i in range(3)]; return (np.max(np.stack([x * F(a) + y * F(b) + z * F(d) - F(e) for (a, b, d), e in zip(N, h)]), 0)) * min(r) * .8
        return f
    spk = lambda P, c: c * (1 + .10 * np.sign(np.sin(P[0] * 41 + 3 * np.sin(P[1] * 23)) * np.sin(P[2] * 37 + 3 * np.sin(P[0] * 19)) - .75))[:, None]
    fl = lambda f: (lambda p: smax(f(p), -.80 - p[1], .03))
    return [('a', '#8f908c', 'cloth', fl(rock((-.42, -.15, .10), (.78, .72, .68), 4)), spk), ('b', '#a09f99', 'cloth', fl(rock((.55, -.35, .30), (.60, .52, .56), 11)), spk), ('c', '#7f817f', 'cloth', fl(rock((.30, .05, -.60), (.66, .80, .55), 23)), spk), ('d', '#a8a69e', 'cloth', fl(rock((-.45, -.66, .98), (.32, .26, .28), 7)), spk), ('e', '#8f908c', 'cloth', fl(rock((.42, -.70, 1.02), (.22, .18, .20), 31)), spk), ('m', '#66793e', 'cloth', lambda p: smax(rock((-.42, -.15, .10), (.78, .72, .68), 4)(p) - .03, (.52 - p[1]) + .10 * np.sin(p[0] * 9) + .06 * np.sin(p[2] * 13), .03))]

def item_sup_fuel():
    C, D = '#c0352a', '#9c2a22'; body = lambda p: smax(box(p, (0, -.10, 0), (.70, .82, .34), .12), (p[0] + p[1] - 1.16) * .7, .06)
    emb = lambda s: (lambda p: smax(smax(body(p) - .035, -body(p) - .06), np.maximum(np.maximum(np.abs((p[0] + s * (p[1] + .22) * .95) * .72) - .055, np.maximum(np.abs(p[0]) - .42, np.abs(p[1] + .22) - .46)), -p[2]), .02))
    a, b = (.52, .62, 0), (.94, 1.06, 0)
    return [('body', C, 'paint', body), ('rim', D, 'paint', lambda p: smax(body(p) - .03, np.abs(p[2]) - .035, .02)), ('x1', D, 'paint', emb(1)), ('x2', D, 'paint', emb(-1)), ('lab', '#ece4cf', 'cloth', lambda p: box(p, (0, -.22, .37), (.26, .15, .03), .02), lambda P, c: np.where(((np.abs(P[1] + .22) < .03) & (np.abs(P[0]) < .17))[:, None], lin('#33302c'), c)), ('hand', D, 'paint', lambda p: np.minimum(smin(rod(p, (-.55, .66, 0), (-.50, .98, 0), .075), rod(p, (-.50, .98, 0), (.12, .98, 0), .085), .05), rod(p, (.12, .98, 0), (.22, .66, 0), .075))), ('neck', '#3b3e42', 'paint', lambda p: rod(p, a, b, .15, .12)), ('col', '#8b9092', 'metal', lambda p: smax(rod(p, a, b, .19, .19), np.abs((p[0] + p[1]) * .7071 - .90) - .05, .02)), ('cap', '#d9a43a', 'paint', lambda p: smax(rod(p, a, (1.08, 1.20, 0), .17, .17), 1.27 - (p[0] + p[1]) * .7071, .03))]

def item_sup_water():
    C, L, W = '#3f8fc4', '#6bb4dd', '#e9ede9'; q = []
    def big(p): return box(p, (0, -.10, 0), (.55, .80, .42), .20)
    def drop(P, c): x, y = P[0], P[1] + .18; r = np.hypot(x, y); m = ((r < .20) | ((y > 0) & (np.abs(x) < .20 * np.clip(1 - y / .46, 0, 1) ** .8))) & (P[2] > .3); return np.where(m[:, None], np.where(((r > .10) & (r < .145) & (x < -.02) & (y < .05))[:, None], lin('#9fd0ea'), lin('#f2f5f1')), c)
    q += [('jug', C, 'paint', lambda p: big(p) + .018 * smooth(np.sin(p[1] * 16), .55, .9) * (np.abs(p[0]) > .30)), ('pan', '#2f78ab', 'paint', lambda p: box(p, (0, -.12, .40), (.35, .48, .045), .05), drop), ('neck', C, 'paint', turned((0, .78, 0), 0, cyl(.20, .16))[0]), ('cap', W, 'paint', turned((0, .99, 0), 0, lambda p: smax(np.sqrt(p[0] ** 2 + p[2] ** 2) - .25 + .012 * np.sin(np.arctan2(p[0], p[2]) * 14), np.abs(p[1]) - .11, .03))[0]), ('hd', '#2f78ab', 'paint', lambda p: np.sqrt((np.sqrt(((p[0] - .38) * 1.1) ** 2 + ((p[1] - .70) * .9) ** 2) - .22) ** 2 + p[2] ** 2) - .07)]
    for i, (x, z, y) in enumerate(((-.88, .30, -.32), (.86, .42, -.32))):
        q += [('b%d' % i, L, 'paint', turned((x, y, z), 0, lambda p: smax(np.sqrt(p[0] ** 2 + p[2] ** 2) - np.where(p[1] > .30, .27 - .30 * np.clip(p[1] - .30, 0, .5), .27) + .02 * smooth(np.sin(p[1] * 22), .6, .95), np.abs(p[1]) - .58, .05) * .9)[0]), ('l%d' % i, W, 'cloth', turned((x, y - .06, z), 0, cyl(.285, .13, .01))[0], lambda P, c: np.where((np.abs(P[1] + .38) < .035)[:, None], lin('#3f8fc4'), c)), ('c%d' % i, W, 'paint', turned((x, y + .64, z), 0, cyl(.145, .09))[0])]
    return q

def item_sup_meds():
    W, R = '#ece8dc', '#c0352a'; cross = lambda P, c: (lambda u, v: np.where((((np.abs(u) < .095) & (np.abs(v) < .27)) | ((np.abs(v) < .095) & (np.abs(u) < .27)))[:, None], lin(R), c))(P[0] + .12, P[1] + .30)
    f, pc = turned((.98, -.32, .50), 0, cyl(.27, .40)); lab, lc = turned((.98, -.36, .50), 0, cyl(.285, .22, .01))
    q = [('box', W, 'paint', lambda p: box(p, (-.12, -.25, 0), (.88, .52, .50), .09)), ('lid', '#f4f1e7', 'paint', lambda p: box(p, (-.12, .27, 0), (.92, .15, .54), .08)), ('bad', '#f7f4ea', 'cloth', lambda p: smax(np.sqrt((p[0] + .12) ** 2 + (p[1] + .30) ** 2) - .36, np.abs(p[2] - .50) - .03, .01), cross), ('hnd', R, 'paint', lambda p: smax(np.sqrt((np.sqrt((p[0] + .12) ** 2 + (p[1] - .40) ** 2) - .27) ** 2 + p[2] ** 2) - .065, .38 - p[1], .02))] + [('la%d' % s, '#9a9e9e', 'metal', (lambda s: lambda p: box(p, (-.12 + s * .60, .16, .54), (.09, .12, .035), .02))(s)) for s in B]
    q += [('bot', '#cf7f2e', 'paint', f), ('bl', '#f4f1e7', 'cloth', lab, lc(lambda p, c: np.where(((np.abs(((p[1] + .22) / .13) % 1 - .5) < .17) & (np.abs(p[1]) < .17) & (np.abs(np.arctan2(p[0], p[2]) - .65) < .60))[:, None], lin('#8b9092'), c))), ('bc', W, 'paint', turned((.98, .15, .50), 0, lambda p: smax(np.sqrt(p[0] ** 2 + p[2] ** 2) - .29 + .012 * np.sin(np.arctan2(p[0], p[2]) * 16), np.abs(p[1]) - .12, .03))[0])]
    pill = lambda a, b, h, n: [('p%s' % n, h, 'paint', lambda p: rod(p, a, b, .135), lambda P, c: np.where((sum((P[i] - (a[i] + b[i]) / 2) * (b[i] - a[i]) for i in range(3)) > 0)[:, None], lin('#f4f1e7'), c))]
    return q + pill((-.62, -.64, 1.02), (-.20, -.64, .90), R, 'a') + pill((.10, -.64, 1.10), (.38, -.64, .86), '#4f8fbf', 'b')

def item_sup_food():
    q = []; W = '#9a6432'
    for j, y in enumerate((-.66, -.32, .02)):
        for s in B: q += [('fz%d%d' % (j, s), W, 'wood', (lambda y, s: lambda p: box(p, (0, y, s * .56), (.92, .145, .05), .03))(y, s), grain), ('fx%d%d' % (j, s), W, 'wood', (lambda y, s: lambda p: box(p, (s * .87, y, 0), (.05, .145, .52), .03))(y, s), lambda P, c: grain([P[2], P[1], P[0]], c))]
    for sx in B:
        for sz in B: q.append(('po%d%d' % (sx, sz), '#7f4f28', 'wood', (lambda x, z: lambda p: box(p, (x, -.32, z), (.115, .56, .10), .03))(sx * .86, sz * .57), lambda P, c: grain([P[1], P[0], P[2]], c)))
    q.append(('dirt', '#4a3524', 'cloth', lambda p: box(p, (0, -.10, 0), (.84, .10, .50), .02)))
    for i, (x, z, t, h) in enumerate(((-.60, .18, 10, .44), (-.22, -.05, -8, .56))):
        f, _ = turned((x, h - .15, z), 0, lambda p: rod(p, (0, -.62, 0), (0, .22, 0), .06, .20) + .014 * smooth(np.sin(p[1] * 24), .7, .95), t); q.append(('ca%d' % i, '#e07b2a', 'cloth', f))
        for j, (dx, dz) in enumerate(((-.20, .02), (.02, -.12), (.20, .05), (.0, .14))): q.append(('cl%d%d' % (i, j), ('#4f8a34', '#5f9c3d')[j % 2], 'cloth', turned((x, h - .15, z), 0, (lambda dx, dz: lambda p: smin(rod(p, (0, .34, 0), (dx, .78, dz), .04, .10), ell(p, (dx * 1.25, .90, dz * 1.2), (.11, .20, .11)), .05))(dx, dz), t)[0]))
    can = lambda P, c: np.where((np.abs(P[1] - .30) < .20)[:, None], np.where((np.abs(P[1] - .30) < .07)[:, None], lin('#f2ead6'), lin('#c0352a')), c)
    q += [('can', '#b9bcba', 'metal', turned((.28, .28, .20), 0, lambda p: smax(np.abs(np.sqrt(p[0] ** 2 + p[2] ** 2) - .0) - .24 - .015 * (np.abs(p[1]) > .24), np.abs(p[1]) - .29, .02))[0], can), ('cab', '#6fa544', 'cloth', lambda p: ell(p, (.58, .20, -.18), (.34, .33, .34)) + .02 * np.sin(np.arctan2(p[0] - .58, p[2] + .18) * 6 + p[1] * 7)), ('cb2', '#8cbd5a', 'cloth', lambda p: smax(ell(p, (.58, .20, -.18), (.375, .355, .375)) + .02 * np.sin(np.arctan2(p[0] - .58, p[2] + .18) * 6 + p[1] * 7), .24 - p[1] + .13 * np.sin(np.arctan2(p[0] - .58, p[2] + .18) * 4), .03))]
    return q

def item_sup_cloth():
    def fold(y, h, w, d, C, col=None, n=0.):   # one folded cloth: soft edges, and the layers showing at the front
        f = lambda p: box((p[0], p[1] + .03 * np.sin(p[0] * 2.3 + n) + .015 * np.sin(p[2] * 5 + n), p[2]), (0, y, 0), (w, h, d), h * .85) + .030 * smooth(np.cos((p[1] - y) / h * 5.2 + .25 * np.sin(p[0] * 3 + n)), .55, 1.) * smooth(np.maximum(np.abs(p[0]) - w + .30, p[2] - d + .30), 0, .15); return ('f%g' % y, C, 'cloth', f) + ((col,) if col else ())
    plaid = lambda P, c: np.where(((np.abs(((P[0] + 5.1) / .36) % 1 - .5) < .07) | (np.abs(((P[2] + 5) / .36) % 1 - .5) < .07) & (P[1] > .5))[:, None], lin('#ecd9bd'), c)
    st = lambda P, c: np.where((np.abs(np.abs(P[0]) - .55) < .07)[:, None], lin('#c8b98f'), c)
    q = [fold(-.62, .24, .98, .70, '#40629a', None, 0), fold(-.17, .20, .93, .66, '#d9cba6', st, 2), fold(.22, .185, .88, .62, '#5d8a5a', None, 4), fold(.60, .20, .84, .60, '#b33a30', plaid, 1)]
    r = lambda p: (np.sqrt((p[1] - .98) ** 2 + (p[2] + .02) ** 2)); T = lambda P, c: np.where((np.abs(np.sin(P[0] * 60)) > .85)[:, None], c * .72, c)
    return q + [('sp', '#d9a43a', 'cloth', lambda p: smax(r(p) - .17 + .01 * np.sin(p[0] * 60), np.abs(p[0] + .10) - .30, .03), T), ('s1', '#a86f3a', 'wood', lambda p: smax(r(p) - .22, np.abs(p[0] + .45) - .05, .02)), ('s2', '#a86f3a', 'wood', lambda p: smax(r(p) - .22, np.abs(p[0] - .25) - .05, .02)), ('ndl', '#c9cbc8', 'metal', lambda p: rod(p, (.42, .82, .28), (.02, 1.12, .20), .022, .012))]

def item_sup_mat():
    def gear(c, r, n, h, ax=2):
        def f(p): u, v, w = p[0] - c[0], p[1] - c[1], p[2] - c[2]; q = np.hypot(u, v); a = np.arctan2(v, u); t = smooth(np.cos(a * n), -.15, .25); d = smax(q - r + .14 * (1 - t), np.abs(w) - h, .03); d = smax(d, .20 * r / .7 - q, .02); return smax(d, -smax(np.abs(q - r * .54) - r * .13, .02 - np.abs(w) + h * .55, .01), .01) * .5
        return f
    q = [('box', '#8a5a30', 'wood', lambda p: box(p, (-.10, -.55, -.10), (.88, .36, .46), .04), grain), ('b1', '#6d7277', 'metal', lambda p: box(p, (-.62, -.55, -.10), (.07, .385, .485), .02)), ('b2', '#6d7277', 'metal', lambda p: box(p, (.42, -.55, -.10), (.07, .385, .485), .02)), ('scrap', '#54575b', 'cloth', lambda p: box(p, (-.10, -.22, -.10), (.80, .08, .38), .02))]
    q += [('gear', '#a3a7a4', 'metal', gear((.42, .02, .55), .62, 10, .11)), ('g2', '#b5803a', 'metal2', gear((-.42, .16, .10), .40, 8, .09)), ('hub', '#5b6065', 'metal', lambda p: smax(np.abs(np.hypot(p[0] - .42, p[1] - .02) - .19) - .05, np.abs(p[2] - .55) - .16, .02))]
    q += [('pipe', '#8b9092', 'metal', lambda p: smax(rod(p, (-.05, -.2, -.30), (.62, 1.02, -.38), .13), (p[0] * .48 + p[1] * .87) - 1.12, .02)), ('ph', '#2a2c2f', 'cloth', lambda p: smax(rod(p, (-.05, -.2, -.30), (.62, 1.02, -.38), .085), np.abs((p[0] * .48 + p[1] * .87) - 1.11) - .022, .01)), ('pc', '#6d7277', 'metal', lambda p: smax(rod(p, (-.05, -.2, -.30), (.62, 1.02, -.38), .17), np.abs((p[0] * .48 + p[1] * .87) - .92) - .08, .03))]
    hexn = lambda x, z, y: (lambda p: smax(smax(np.maximum(np.abs(p[0] - x), np.maximum(np.abs((p[0] - x) * .5 + (p[2] - z) * .866), np.abs((p[0] - x) * .5 - (p[2] - z) * .866))) - .15, np.abs(p[1] - y) - .08, .02), .075 - np.hypot(p[0] - x, p[2] - z), .02))
    return q + [('n1', '#c9cbc8', 'metal', hexn(-.62, .78, -.83)), ('n2', '#b5803a', 'metal2', hexn(-.18, .72, -.83)), ('bolt', '#c9cbc8', 'metal', lambda p: smin(rod(p, (-.72, -.18, .22), (-.88, .42, .16), .06), ell(p, (-.90, .46, .16), (.13, .08, .13)), .02)), ('w', '#c87a3a', 'metal2', lambda p: smax(np.sqrt((np.hypot(p[0] + .02, p[1] + .02) - .26) ** 2 + (p[2] - .22 - .02 * np.sin(p[0] * 9)) ** 2) - .032, -.16 - p[1], .02))]
