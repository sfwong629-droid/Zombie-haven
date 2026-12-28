"""tools/art/iso_hats.py: hats and head gear for tools/art/item_iso.py, after the reworked models."""
import numpy as np
from item_iso import F, lin, smooth, smax, smin, ell, box, rod, oval
B = (-1, 1)

def dome(p, off=0., h=1.0, a=1.0, b=1.12, n=0.): x, y, z = p; return ell((x, np.maximum(y, 0), z), (0, 0, 0), (a + off, h + off, b + off)) * .9
shell = lambda y0, t=.08, off=0., **k: (lambda p: smax(smax(dome(p, off, **k), -dome(p, off - t, **k)), y0 - p[1], .04))
band = lambda y, hh, off, t=.10, k=.03, **q: (lambda p: smax(smax(dome(p, off, **q), -dome(p, off - t, **q)), np.abs(p[1] - y) - hh, k))
lining = lambda y0, off=-.07, **k: (lambda p: np.maximum(dome(p, off, **k), y0 - p[1]))
disc = lambda c, r, h, k=.03, ax=2: (lambda p: smax(np.sqrt(sum((p[i] - c[i]) ** 2 for i in range(3) if i != ax)) - r, np.abs(p[ax] - c[ax]) - h, k))
ring = lambda c, r, w, h, k=.02: (lambda p: smax(np.abs(np.sqrt((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2) - r) - w, np.abs(p[2] - c[2]) - h, k))
def loop(a, b, w, h, y=0., n=2., top=None): return lambda p: smax(np.abs(oval(p[0], p[2], a, b, n)) - w, np.abs(p[1] - y - (top(p) if top else 0)) - h, .02)

def item_strawhat():
    S, L = '#e2bf67', '#caa24c'; wv = lambda P, c: c * (1 - .16 * smooth(np.sin((np.sqrt(P[0] ** 2 + P[2] ** 2) + np.maximum(P[1], 0) * 1.0) * 58), .2, .8) - .07 * smooth(np.sin(np.arctan2(P[2], P[0]) * 60), .3, .9))[:, None]
    rad = lambda p: np.sqrt(p[0] ** 2 + (p[2] * .93) ** 2) + 1e-6
    brim = lambda p: (lambda r: smax(np.abs(p[1] + .30 + .16 * (r / 1.45) ** 2 * (1 + .35 * np.sin(np.arctan2(p[2], p[0]) * 2 + .6))) - .045, r - 1.45, .05) * .85)(rad(p))
    crown = lambda p: smax(rad(p) - .70 + .10 * (p[1] + .3), np.maximum(p[1] - .42 + .05 * smooth(.55 - rad(p), 0, .5), -.35 - p[1]), .11)
    return [('brim', S, 'cloth', brim, wv), ('crown', S, 'cloth', crown, wv), ('band', '#b0382a', 'cloth', lambda p: smax(rad(p) - .735 + .10 * (p[1] + .3), np.abs(p[1] + .15) - .115, .03)), ('edge', L, 'cloth', lambda p: np.sqrt((rad(p) - 1.45) ** 2 + (p[1] + .46 + .056 * np.sin(np.arctan2(p[2], p[0]) * 2 + .6)) ** 2) - .05), ('bow', '#c4452f', 'cloth', lambda p: box((p[0], p[1], p[2]), (.735, -.15, .12), (.05, .14, .10), .04))]

def item_bikehelm():
    k = dict(h=.92, a=.92, b=1.18); C, D = '#2f78b3', '#1e3248'
    strip = lambda x, off, w: (lambda p: smax(smax(smax(dome(p, off, **k), -dome(p, -.05, **k)), np.abs(p[0] - x) - w, .03), .12 - p[1], .05))
    q = [('in', '#23262c', 'cloth', lining(-.16, -.09, **k)), ('shell', C, 'paint', shell(-.22, .10, **k)), ('trim', '#e4e0d4', 'paint', band(-.16, .085, .045, **k)), ('peak', D, 'paint', lambda p: smax(smax(ell(p, (0, -.02, 1.12), (.62, .30, .40)), np.abs(p[1] - .02 + .30 * (p[2] - 1.12)) - .035, .02), .95 - p[2], .02))]
    q += [('v%d' % i, D, 'cloth', strip(x, .012, .085)) for i, x in enumerate((-.60, -.28, .28, .60, 0))] + [('r%d' % i, '#3d8cc9', 'paint', strip(x, .075, .062)) for i, x in enumerate((-.44, -.14, .14, .44))]
    for s in B: q += [('s%d%d' % (s, j), '#2a2d33', 'cloth', (lambda s, z: lambda p: rod(p, (s * .88, -.20, z), (s * .72, -.72, .10), .045))(s, z)) for j, z in enumerate((.42, -.34))] + [('t%d' % s, '#2a2d33', 'cloth', (lambda s: lambda p: rod(p, (s * .72, -.72, .10), (s * .10, -1.05, .22), .05))(s))]
    return q + [('clip', '#d2a33a', 'paint', lambda p: box(p, (.0, -1.06, .24), (.15, .07, .06), .03))]

def item_football():
    C = '#8d2b35'
    def sk(p, off=0.): x, y, z = p; return ell((x, np.maximum(y, 0) + np.minimum(y + .25, 0) * .25, z), (0, 0, 0), (.98 + off, 1.0 + off, 1.15 + off)) * .9
    def shell_(p): x, y, z = p; d = smax(sk(p), -sk(p, -.10)); d = smax(d, -.86 - y, .06); return smax(d, -smax(.30 - z + .35 * smooth(-y, .55, .9) * 0, y + .02, .09), .05)
    q = [('in', '#2b2522', 'cloth', lambda p: np.maximum(np.maximum(sk(p, -.10), -.78 - p[1]), -np.maximum(.24 - p[2], p[1] - .02))), ('shell', C, 'paint', shell_), ('st', '#ece4cf', 'paint', lambda p: smax(smax(smax(sk(p, .05), -sk(p, -.05)), np.abs(p[0]) - .115, .03), .10 - p[1], .03))]
    q += [('c%d' % s, '#a3434b', 'cloth', (lambda s: lambda p: ell(p, (s * .80, -.42, .32), (.15, .32, .26)))(s)) for s in B] + [('h%d' % s, '#ece4cf', 'metal', (lambda s: lambda p: smax(np.sqrt((p[1] + .22) ** 2 + (p[2] - .10) ** 2) - .15, np.abs(np.abs(p[0]) - 1.0) - .05, .03) + 0 * s)(s)) for s in B]
    def bar(y, r=.050, z0=.12, out=1.34): return lambda p: smax(np.sqrt((np.abs(oval(p[0], p[2], 1.05, out, 2.6))) ** 2 + (p[1] - y - .05 * (p[2] - .5)) ** 2) - r, z0 - p[2], .03)
    q += [('b%d' % i, '#ece6d8', 'metal', bar(y)) for i, y in enumerate((-.14, -.42, -.70))] + [('v%d' % i, '#ece6d8', 'metal', (lambda x: lambda p: rod(p, (x, -.10, 1.30 - .12 * x * x), (x, -.70, 1.27 - .12 * x * x), .045))(x)) for i, x in enumerate((-.22, .22))]
    return q

def item_headlamp():
    st = lambda P, c: np.where((np.abs(P[1] - .0 - .0) < .035)[:, None], lin('#6b6f78'), c)
    return [('band', '#474a52', 'cloth', loop(1.02, 1.10, .04, .17, 0, 2.2), st), ('over', '#3d4047', 'cloth', lambda p: smax(smax(np.abs(ell(p, (0, .05, 0), (1.03, 1.0, 1.10))) - .035, np.abs(p[0]) - .13, .02), .10 - p[1], .02)), ('plate', '#2f3238', 'paint', lambda p: box(p, (0, 0, 1.17), (.40, .25, .08), .06)), ('lamp', '#c8432c', 'paint', lambda p: box(p, (0, .02, 1.36), (.34, .29, .17), .08)), ('ring', '#d8dad4', 'metal', ring((0, .02, 1.55), .225, .05, .07)), ('lens', '#ffe9a0', 'paint', lambda p: ell(p, (0, .02, 1.53), (.20, .20, .09))), ('btn', '#2f3238', 'paint', lambda p: box(p, (.12, .33, 1.36), (.09, .045, .07), .03)), ('sl', '#8b9092', 'metal', lambda p: box(p, (1.04, 0, .30), (.05, .21, .09), .03))]

def item_gasmask():
    G, D = '#5a5e60', '#3a3d40'
    def face(p): x, y, z = p; d = ell(p, (0, 0, 0), (.80, 1.0, .72)); return smin(d, ell(p, (0, -.50, .42), (.40, .36, .42)), .12)
    q = [('face', G, 'leather', lambda p: smax(face(p), -.25 - p[2], .05)), ('seal', D, 'leather', lambda p: smax(smax(face(p) - .05, -face(p) - .08), np.abs(p[2] + .20) - .10, .04)), ('ridge', D, 'leather', lambda p: smax(smax(face(p) - .035, np.abs(p[0]) - .05, .03), np.maximum(-.05 - p[1], -p[2]), .03))]
    n = np.array([.0, .10, .99])
    for s in B:
        ax = np.array([s * .32, .08, .94]); ax /= np.linalg.norm(ax); c = np.array([s * .37, .22, .60])
        def lens(p, c=c, ax=ax): u = sum((p[i] - c[i]) * ax[i] for i in range(3)); r = np.sqrt(np.maximum(sum((p[i] - c[i]) ** 2 for i in range(3)) - u * u, 1e-6)); return u, r
        q += [('rim%d' % s, D, 'metal', (lambda L: lambda p: (lambda u, r: smax(np.abs(r - .29) - .065, np.abs(u - .06) - .10, .03))(*L(p)))(lens)), ('gl%d' % s, '#86c4bd', 'paint', (lambda L: lambda p: (lambda u, r: smax(r - .27, np.abs(u - .03 + r * r * .4) - .06, .02))(*L(p)))(lens), (lambda L: lambda P, C: (lambda ur, y: np.where(((np.abs(P[0] * .7 + P[1] - (.36 + s * .26)) < .035))[:, None], lin('#d5efe9'), C))(L(P), 0))(lens))]
        a, b = np.array([s * .28, -.52, .66]), np.array([s * .62, -.68, 1.0]); d = (b - a) / np.linalg.norm(b - a)
        def fil(p, a=a, d=d): u = sum((p[i] - a[i]) * d[i] for i in range(3)); return u, np.sqrt(np.maximum(sum((p[i] - a[i]) ** 2 for i in range(3)) - u * u, 1e-6))
        q += [('fa%d' % s, D, 'metal', (lambda L: lambda p: (lambda u, r: smax(r - .17, np.abs(u - .02) - .14, .03))(*L(p)))(fil)), ('fb%d' % s, '#8b9092', 'metal', (lambda L: lambda p: (lambda u, r: smax(r - .245, np.abs(u - .28) - .15, .05))(*L(p)))(fil)), ('fc%d' % s, D, 'metal', (lambda L: lambda p: (lambda u, r: smax(r - .17, np.abs(u - .43) - .02, .01))(*L(p)))(fil)), ('fd%d' % s, '#b0553a', 'paint', (lambda L: lambda p: (lambda u, r: smax(smax(r - .255, .20 - r), np.abs(u - .24) - .035, .01))(*L(p)))(fil))]
        q += [('st%d%d' % (s, j), '#2f3135', 'cloth', (lambda s, y: lambda p: smax(smax(np.abs(ell(p, (0, 0, -.12), (.86, 1.05, .95))) - .03, np.abs(p[1] - y - .15 * p[2]) - .085, .02), np.maximum(p[2] + .12, -s * p[0]), .02))(s, y)) for j, y in enumerate((.40, -.30))]
    return q + [('v', '#8b9092', 'metal', lambda p: smax(np.sqrt(p[0] ** 2 + (p[1] + .50) ** 2) - .17, np.abs(p[2] - .84) - .09, .04)), ('v2', D, 'metal', lambda p: smax(np.sqrt(p[0] ** 2 + (p[1] + .50) ** 2) - .10, np.abs(p[2] - .92) - .03, .02))]

def capbase(C, D, h=.92, camo=None):
    k = dict(h=h, a=.95, b=1.08); seam = lambda P, c: np.where((np.abs(((np.arctan2(P[0], P[2]) / (np.pi / 3)) + .5) % 1 - .5) < .022)[:, None] & (P[1] > -.1)[:, None], c * .62, c)
    visor = lambda p: smax(smax(np.sqrt((p[0] / .80) ** 2 + ((p[2] - .78) / .98) ** 2) * .85 - .85, np.abs(p[1] + .20 + .20 * p[0] ** 2 + .16 * (p[2] - .9)) - .045, .04), .72 - p[2] - 0 * p[0], .02) * .85
    return k, [('in', '#2f2a22', 'cloth', lining(-.24, -.05, **k)), ('crown', C, 'cloth', shell(-.28, .07, **k), seam), ('band', D, 'cloth', band(-.20, .085, .02, **k)), ('visor', D, 'cloth', visor, lambda P, c: np.where((np.abs(((np.sqrt((P[0] / .80) ** 2 + ((P[2] - .78) / .98) ** 2)) * 7) % 1 - .5) < .06)[:, None], c * .74, c)), ('btn', D, 'cloth', lambda p: ell(p, (0, h + .02, 0), (.10, .07, .10)))]

def item_tactcap():
    k, q = capbase('#b7985c', '#99793f'); return q + [('velc', '#59643a', 'cloth', lambda p: smax(smax(smax(dome(p, .045, **k), -dome(p, -.02, **k)), smax(np.abs(p[0]) - .29, np.abs(p[1] - .34) - .17, .03), .02), -p[2], .02), lambda P, c: np.where(((np.abs(P[0]) < .20) & (np.abs(((P[1] - .34) / .09) % 1 - .5) < .2) & (np.abs(P[1] - .34) < .11))[:, None], lin('#c6b581'), c))] + [('ey%d' % s, '#8a6d38', 'cloth', (lambda s: lambda p: ell(p, (s * .58, .62, .36), (.06, .05, .06)))(s)) for s in B]

def item_swathelm():
    k = dict(h=.98, a=1.0, b=1.14); C, D, G = '#474b52', '#2c2f35', '#6a7077'
    sh = lambda p: smax(shell(-.42, .09, **k)(p), -smax(.45 - p[2], p[1] + .16, .08), .05)
    q = [('in', '#1e2024', 'cloth', lambda p: np.maximum(lining(-.36, -.09, **k)(p), -np.maximum(.4 - p[2], p[1] + .14))), ('shell', C, 'paint', sh), ('rim', D, 'cloth', lambda p: smax(sh(p) - .03, p[1] + .30 - .27 * smooth(p[2], .25, .55), .02)), ('rail', D, 'paint', lambda p: smax(smax(smax(dome(p, .07, **k), -dome(p, 0, **k)), np.abs(p[1] - .08) - .07, .03), np.abs(p[2]) - .55, .04)), ('mount', D, 'metal', lambda p: smax(smax(smax(dome(p, .10, **k), -dome(p, -.02, **k)), smax(np.abs(p[0]) - .15, np.abs(p[1] - .46) - .19, .03), .03), -p[2], .02)), ('arm', D, 'metal', lambda p: rod(p, (0, .42, 1.12), (0, .16, 1.32), .075)), ('nv', D, 'paint', lambda p: box(p, (0, .10, 1.34), (.42, .17, .13), .06))]
    for s in B: q += [('tb%d' % s, '#4a4e55', 'metal', disc((s * .215, .10, 1.48), .165, .16)), ('ln%d' % s, '#5fd39a', 'paint', disc((s * .215, .10, 1.635), .12, .02, .01), lambda P, c: np.where((np.abs((P[0] % .43) * .7 + P[1] - .27) < .03)[:, None], lin('#c8f7dd'), c)), ('cup%d' % s, G, 'paint', (lambda s: lambda p: smax(ell(p, (s * 1.02, -.42, -.05), (.20, .32, .30)), .86 - s * p[0], .03))(s)), ('cp%d' % s, D, 'cloth', (lambda s: lambda p: smax(ell(p, (s * .90, -.42, -.05), (.16, .33, .31)), s * p[0] - 1.0, .03))(s)), ('sr%d' % s, D, 'cloth', (lambda s: lambda p: rod(p, (s * .92, -.60, .1), (s * .52, -1.02, .30), .05))(s))]
    return q + [('chin', D, 'cloth', lambda p: rod(p, (-.52, -1.02, .30), (.52, -1.02, .30), .055))]

def item_beanie():
    k = dict(h=1.08, a=.96, b=1.0); an = lambda p: np.arctan2(p[2], p[0]); rib = lambda p, n: np.abs(np.sin(an(p) * n)); C, L = '#b85230', '#d9853c'
    return [('in', '#5a2a1a', 'cloth', lining(-.40, -.06, **k)), ('knit', C, 'cloth', lambda p: shell(-.2, .08, 0., **k)(p) - .025 * rib(p, 14) * smooth(1.0 - p[1], 0, .3)), ('cuff', L, 'cloth', lambda p: smax(smax(dome((p[0], np.minimum(p[1], 0), p[2]), .10, **k) - .025 * rib(p, 17), -dome(p, -.06, **k)), np.abs(p[1] + .24) - .22, .09)), ('pom', '#efe3c8', 'cloth', lambda p: (ell(p, (0, 1.24, 0), (.27, .27, .27)) - .035 * np.sin(p[0] * 24) * np.sin(p[1] * 24 + 1) * np.sin(p[2] * 24 + 2)) * .7)]
