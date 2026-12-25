"""tools/art/iso_clothes.py: the clothes and armour for tools/art/item_iso.py, shaped and coloured after the reworked models people wear."""
import numpy as np
from item_iso import F, lin, smooth, smax, smin, ell, box, rod, frame, oval

def wrap(f, *a, **k): return lambda p: f(p, *a, **k)
def folds(p, k): x, y, z = p; return k * (np.sin(7 * y + 5 * x + 2 * np.sin(3 * z + x)) * .5 + np.sin(11 * y - 6 * z + 3 * np.sin(4 * x)) * .3 + np.sin(4 * y + 9 * z) * .3)

class Suit:
    """a body on the one stance: chest 1.8 wide, shoulders at .86, neck at .8, hem where asked"""
    def __init__(s, wide=0., deep=0., flare=.0, hem=-1.02): s.w, s.d, s.fl, s.hem = wide, deep, flare, hem
    def tor(s, p, off=0.):
        x, y, z = p; a = .80 + s.w + .09 * smooth(y, -.5, .45) - .04 * smooth(-y, .2, .7) + s.fl * np.clip(-y - .2, 0, 2); b = .50 + s.d + .05 * np.exp(-((y - .25) / .4) ** 2) + s.fl * .8 * np.clip(-y - .2, 0, 2); return oval(x, z, a + off, b + off, 2.5) * .85
    slope = staticmethod(lambda p: p[1] - (.86 - .42 * np.clip(np.abs(p[0]) - .30, 0, 1)))
    def hole(s, d, p): return smax(d, -np.maximum(s.neck(p, -.03), .55 - p[1]), .02)   # the neck is open
    def body(s, k=.012): return lambda p: s.hole(smax(smax(s.tor(p) + folds(p, k), s.slope(p), .12), s.hem - p[1], .05), p)
    def cover(s, p, off): return s.hole(smax(smax(s.tor(p, off), s.slope(p) - off, .10), -smax(s.tor(p, -.03), s.slope(p) + .03, .10), .01), p)   # a layer lying over the whole body
    neck = staticmethod(lambda p, off=0.: oval(p[0], p[2] - .02 - .10 * (p[1] - .8), .36 + off + .05 * (p[1] - .8), .33 + off, 2.2))
    def collar(s, h=.98, off=.07, y0=.60): return lambda p: smax(smax(s.neck(p, off), -s.neck(p, -.03)), smax(y0 - p[1], p[1] - h + .10 * p[2], .04), .035)
    def inside(s, y=.62): return lambda p: np.maximum(s.neck(p, .0), np.maximum(.45 - p[1], p[1] - .64))
    def girdle(s, y0, y1, off): return lambda p: smax(smax(s.tor(p, off), -s.tor(p, -.04)), np.abs(p[1] - (y0 + y1) / 2) - (y1 - y0) / 2, .035)
    def plate(s, x, y, w, h, off, k=.05): return lambda p: smax(smax(smax(smax(s.tor(p, off), -s.tor(p, -.03)), np.abs(p[1] - y) - h, k), np.abs(p[0] - x) - w, k), -p[2], .03)
    def pocket(s, x, y, w, h, c, flap, off=.09, btn='#dcd6c6'):
        q = [('pk%g%g' % (x, y), c, 'cloth', s.plate(x, y, w, h, off, .06)), ('pf%g%g' % (x, y), flap, 'cloth', s.plate(x, y + h * .62, w * 1.08, h * .40, off + .045, .04))]
        return q + ([('pb%g%g' % (x, y), btn, 'metal2', s.knob(x, y + h * .45, .045, off + .05))] if btn else [])
    def front(s, x, y, off=0.):   # the point on the body's front at x, y
        z = np.linspace(0, 1.2, 600).astype(F); v = s.tor((np.full(600, x, F), np.full(600, y, F), z), off); return float(z[np.argmax(v > 0)])
    def knob(s, x, y, r, off=.03): c = (x, y, s.front(x, y, off)); return lambda p: ell(p, c, (r, r, r * .6))
    def zipper(s, y0, y1, off=.03, w=.035): return lambda p: smax(smax(s.tor(p, off), -s.tor(p, -.05)), smax(np.abs(p[0]) - w, np.abs(p[1] - (y0 + y1) / 2) - (y1 - y0) / 2, .02), .02)
    def strap(s, side, x=.47, w=.11, off=.055, y0=.35, back=True): return lambda p: smax(s.cover(p, off), smax(np.abs(p[0] - side * x) - w, np.maximum(y0 - p[1], 0 if back else -p[2]), .03), .03)
    # arms
    def arm(s, side): return (side * .93, .46, 0), (side * 1.16, -.22, .02), (side * 1.20, -.90, .20)
    def sleeve(s, side, r=.245, r2=.215, end=.74, k=.014):
        S, E, H = s.arm(side); ax = [H[i] - E[i] for i in range(3)]
        def f(p): q = frame(p, E, ax); return smin(rod(p, S, E, r, r * .95), smax(oval(q[0], q[2], r2 + .02, r2 + .02), np.abs(q[1] - end / 2 + .05) - end / 2 - .05, .05), .10) + folds(p, k)
        return f
    def ring(s, side, y, h, r, k=.05, n=2., inner=.10):
        S, E, H = s.arm(side); ax = [H[i] - E[i] for i in range(3)]
        def f(p): q = frame(p, E, ax); return smax(smax(oval(q[0], q[2], r, r, n), -oval(q[0], q[2], r - inner, r - inner)), np.abs(q[1] - y) - h, k)
        return f
    def glove(s, side, r=.20):
        S, E, H = s.arm(side); c = (H[0], H[1] - .16, H[2] + .06); return lambda p: smin(ell(p, c, (r * .82, r * 1.25, r * 1.1)), rod(p, (H[0] - side * .02, H[1] - .02, H[2] + .14), (H[0] - side * .12, H[1] - .20, H[2] + .28), .075, .06), .06)
    def cap(s, side, c, r, y0, x1):   # a shoulder plate: a bent shell, open below
        def f(p):
            o = side * (p[0] - side * c[0]) - x1; q = (side * c[0], c[1], 0); d = smax(ell(p, q, r), o, .10); d = smax(d, -smax(ell(p, q, [v - .075 for v in r]), o + .075, .10), .02); return smax(d, y0 - p[1] - .10 * np.abs(p[2]) / .4, .03)
        return f
    def pads(s, side, a, b, inside='#3a3733', mat='paint', stud=None):
        q = [('pad0%d' % side, a, mat, s.cap(side, (1.02, .16), (.42, .40, .37), .02, .27)), ('pad1%d' % side, b, mat, s.cap(side, (.99, .34), (.48, .42, .43), .28, .33)), ('padf%d' % side, inside, 'cloth', lambda p: rod(p, (side * .90, .44, 0), (side * 1.10, .05, 0), .27))]
        return q + ([('stud%d%d' % (side, z * 10), stud, 'metal', (lambda z: lambda p: ell(p, (side * 1.315, .40, z), (.035, .045, .045)))(z)) for z in (-.20, .20)] if stud else [])
    def legs(s, c, k=.014, y=-1.46, mat='cloth'): return [('leg%d' % i, c, mat, (lambda i: lambda p: smax(smax(oval(p[0] - i * .425, p[2], .375 + .04 * np.clip(-p[1] - 1, 0, 1), .45, 2.3) + folds(p, k), y - p[1], .05), p[1] + .72, .05))(i)) for i in (-1, 1)] + [('legin%d' % i, '#1c1a19', 'cloth', (lambda i: lambda p: smax(oval(p[0] - i * .425, p[2], .34, .38, 2.3), np.abs(p[1] - y) - .02))(i)) for i in (-1, 1)]
    def hood(s, c, inner):   # thrown back: a thick roll round the neck, deeper behind
        def roll(p): x, y, z = p; q = np.sqrt((x / .50) ** 2 + ((z + .06) / .46) ** 2) + 1e-6; d = (q - 1) * .47; yy = y - .76 - .30 * smooth(-z, -.40, .5); r = .105 + .13 * smooth(-z, -.40, .45); return (np.sqrt(d * d + (yy * .72) ** 2 + 1e-6) - r) * .80 + folds(p, .010)
        def bag(p): return ell(p, (0, .72, -.62), (.52, .42, .26)) + folds(p, .014)
        return [('hood', c, 'cloth', roll), ('bag', c, 'cloth', bag), ('hoodin', inner, 'cloth', lambda p: smax(oval(p[0], p[2] + .06, .42, .38), np.abs(p[1] - .80) - .04))]
    def lapel(s, side, c, y=.18, off=.05, wide=.0, mat='cloth'):   # a turned-down collar: a point lying on the chest, up to the neck
        def f(p):
            x, y1, z = p; X = side * x; d = smax(s.cover(p, off), -.02 - z, .03); d = smax(d, (.05 + (.72 - y1) * .22 - X) * .97, .02); d = smax(d, (y - y1 + np.maximum(X - .16, 0) * (.62 - y) / (.36 + wide)) * .75, .03); return smax(d, X - .52 - wide, .04)
        return ('lap%d' % side, c, mat, f)

B = (-1, 1); IN = '#1c1a19'
stripes = lambda base, bands, axis=1: (lambda P, c: _bands(P, c, bands, axis))
def _bands(P, c, bands, axis):
    for lo, hi, h in bands: m = (P[axis] > lo) & (P[axis] < hi); c = np.where(m[:, None], lin(h), c)
    return c

def item_biker():
    s = Suit(hem=-.98); C, L, M = '#45403d', '#625b56', '#d2cec3'; q = [('body', C, 'leather', s.body(.010)), ('in', '#2c2826', 'cloth', s.inside(.86)), ('belt', '#38332f', 'leather', s.girdle(-.98, -.80, .05)), ('buckle', M, 'metal', s.plate(.10, -.89, .10, .085, .09, .02)), s.lapel(1, L, .06, .05, .06, 'leather'), s.lapel(-1, L, .06, .05, .06, 'leather')]
    def zp(p): x, y, z = p; line = np.where(y > .12, x - .16 - (y - .12) * .55, x - .16); return smax(smax(smax(s.tor(p, .035), -s.tor(p, -.05)), np.abs(line) - .03, .02), smax(np.abs(y + .19) - .60, -z, .02), .02)
    q += [('zip', M, 'metal', zp), ('col', L, 'leather', s.collar(.92, .10, .62))]
    for i in B:
        q += [('arm%d' % i, C, 'leather', s.sleeve(i)), ('cuff%d' % i, L, 'leather', s.ring(i, .62, .10, .255)), ('glove%d' % i, '#38332f', 'cloth', s.glove(i))] + [('elb%d%d' % (i, j), L, 'leather', s.ring(i, .02 + j * .13, .055, .29, .05)) for j in range(3)]
        q += [('sh%d%d' % (i, j), L, 'leather', (lambda i, j: s.cap(i, (.96 + j * .035, .36 - j * .13), (.44, .38, .38), .36 - j * .13, .36))(i, j)) for j in range(3)] + [('pz%d' % i, M, 'metal', (lambda i: lambda p: smax(smax(smax(s.tor(p, .03), -s.tor(p, -.05)), np.abs((p[0] - i * .50) + i * (p[1] + .45) * .3) - .025, .02), np.maximum(np.abs(p[1] + .45) - .16, -p[2]), .02))(i)), ('st%d' % i, M, 'metal', s.knob(i * .30, .52, .04, .06))]
    return q

def item_kevlar():
    s = Suit(); V, G = '#2f3d58', '#7d7872'
    def vest(p): x, y, z = p; d = s.cover(p, .10); d = smax(d, -s.neck(p, .20 + .10 * smooth(z, 0, .3)), .05); d = smax(d, np.abs(x) - .70 - .30 * smooth(-y, -.35, .10), .05); return smax(d, -.92 - y, .05)
    q = [('body', G, 'cloth', s.body()), ('collar', G, 'cloth', s.collar(.86, .05)), ('in', IN, 'cloth', s.inside(.80)), ('vest', V, 'cloth', vest), ('panel', '#38486a', 'cloth', s.plate(0, .12, .44, .26, .15, .06)), ('seam', '#22304a', 'cloth', s.zipper(-.92, -.18, .115, .02))]
    for i in B:
        q += [('arm%d' % i, G, 'cloth', s.sleeve(i)), ('cuff%d' % i, '#6d6863', 'cloth', s.ring(i, .62, .06, .245)), ('tab%d' % i, '#38486a', 'cloth', s.strap(i, .50, .15, .15, .50))]
        for j in (0, 1): q += [('sd%d%d' % (i, j), '#263350', 'cloth', (lambda i, j: lambda p: smax(smax(smax(s.tor(p, .15), -s.tor(p, .02)), np.abs(p[1] + .36 + j * .34) - .11, .03), .40 - i * p[0], .04))(i, j))]
    return q

def camo(P, c, pal=('#6b4a2c', '#c0aa6c', '#3f4a26')):
    x, y, z = P; a = np.sin(x * 7 + y * 3 + 1) + np.sin(y * 9 - z * 5 + 2) + np.sin(z * 8 + x * 4 - y * 2); b = np.sin(x * 5 - y * 8) + np.sin(z * 9 + y * 4 + 1) + np.sin(x * 6 + z * 5 + 4)
    for m, h in ((a > 1.1, pal[0]), (b > 1.45, pal[1]), (a < -1.35, pal[2])): c = np.where(m[:, None], lin(h), c)
    return c

def carrier(s, C, L, ys=(.42, .26, .10), pouch=(-.30, 0, .30), pc=None, belt=None, y1=-.10):   # a plate carrier: ribs of webbing over a row of pouches
    def vest(p): x, y, z = p; d = s.cover(p, .09); d = smax(d, -s.neck(p, .13), .05); d = smax(d, np.abs(x) - .60 - .40 * smooth(-y, -.45, .05), .05); return smax(d, -.86 - y, .05)
    q = [('vest', C, 'cloth', vest)] + [('rib%d' % k, L, 'cloth', s.plate(0, y, .46, .058, .135, .04)) for k, y in enumerate(ys)]
    for k, x in enumerate(pouch): w = .135; q += [('po%d' % k, pc or L, 'cloth', s.plate(x, y1 - .22, w, .20, .20, .05)), ('pl%d' % k, L, 'cloth', s.plate(x, y1 - .09, w * 1.08, .085, .235, .04)), ('pn%d' % k, '#2f2c28', 'metal2', s.knob(x, y1 - .14, .03, .24))]
    for i in B: q += [('tab%d' % i, L, 'cloth', s.strap(i, .46, .13, .13, .46))]
    return q

def item_military():
    s = Suit(); C, L, D = '#7d8a45', '#8f9c50', '#66733a'; q = [('body', C, 'cloth', s.body(), camo), ('collar', D, 'cloth', s.collar(1.06, .13, .55)), ('in', IN, 'cloth', s.inside(.92))] + carrier(s, C, L) + [('belt', D, 'cloth', s.girdle(-.90, -.72, .13)), ('bk', '#75685a', 'metal2', s.plate(0, -.81, .13, .11, .18, .03)), ('bk2', '#3f3832', 'metal2', s.plate(0, -.81, .06, .045, .20, .02))]
    for i in B: q += s.pads(i, C, L, D, 'cloth') + [('arm%d' % i, C, 'cloth', s.sleeve(i), camo), ('gl%d' % i, D, 'cloth', s.glove(i)), ('cf%d' % i, D, 'cloth', s.ring(i, .62, .08, .255)), ('kn%d' % i, '#b09a62', 'cloth', (lambda c: lambda p: ell(p, c, (.10, .10, .05)))((i * 1.22, -1.02, .43))), ('hip%d' % i, L, 'cloth', (lambda i: lambda p: smax(smax(smax(s.tor(p, .20), -s.tor(p, .05)), np.abs(p[1] + .62) - .16, .05), .62 - i * p[0], .05))(i))]
    return q

def item_plate():
    s = Suit(); Y, W, BR, M = '#dc9f2c', '#e6dcc6', '#a55f2a', '#a8a398'; tread = lambda y0, x0: 0
    def ty(P, c): x, y, z = P; v = (np.abs(((np.abs(z) * 1.0 + y * 1.6) * 3.2) % 1 - .5) < .17); return np.where(v[:, None], lin('#2a231e'), c)
    q = [('body', Y, 'cloth', s.body(.014)), ('collar', '#e8b244', 'cloth', s.collar(.94, .11, .60)), ('in', '#5a4a3a', 'cloth', s.inside(.86)), ('chest', W, 'paint', s.plate(0, .20, .47, .25, .13, .06)), ('slot', '#8f8a80', 'metal', s.plate(.20, .22, .15, .09, .17, .03)), ('slot2', '#3a3733', 'cloth', s.plate(.20, .22, .09, .022, .19, .01)), ('low', '#8d9ba5', 'paint', s.plate(0, -.38, .56, .20, .10, .05))]
    q += [('bl%d' % j, BR, 'cloth', s.girdle(y - .065, y + .065, .15)) for j, y in enumerate((-.14, -.62))] + [('bb%d' % j, M, 'metal', s.plate(x, y, .10, .10, .19, .02)) for j, (x, y) in enumerate(((.26, -.14), (-.26, -.62)))] + [('bh%d' % j, '#4a3a2a', 'cloth', s.plate(x, y, .05, .05, .20, .01)) for j, (x, y) in enumerate(((.26, -.14), (-.26, -.62)))]
    for i in B: q += [('st%d' % i, BR, 'cloth', s.strap(i, .44, .10, .10, .30)), ('sb%d' % i, M, 'metal', s.plate(i * .44, .40, .12, .10, .16, .02)), ('sb2%d' % i, BR, 'cloth', s.plate(i * .44, .40, .06, .05, .17, .01)), ('arm%d' % i, Y, 'cloth', s.sleeve(i)), ('gd%d' % i, '#b9b4a8', 'paint', s.ring(i, .30, .25, .285, .06, 3.))] + [('g%d%d' % (i, j), BR, 'cloth', s.ring(i, y, .045, .31, .02, 3.)) for j, y in enumerate((.17, .43))] + [('ty0%d' % i, '#54483e', 'cloth', s.cap(i, (1.02, .16), (.44, .42, .40), .0, .30), ty), ('ty1%d' % i, '#54483e', 'cloth', s.cap(i, (.99, .34), (.50, .44, .46), .26, .37), ty), ('tf%d' % i, '#3a332c', 'cloth', (lambda i: lambda p: rod(p, (i * .90, .44, 0), (i * 1.10, .05, 0), .27))(i))]
    return q

def item_chef():
    s = Suit(flare=.10, hem=-1.35); W, D = '#f3efe4', '#dcd6c8'; q = [('body', W, 'cloth', s.body(.012)), ('flap', '#f8f5ec', 'cloth', s.plate(.0, .13, .40, .48, .035, .05)), ('collar', D, 'cloth', s.collar(.94, .07, .62)), ('in', '#5a4a3a', 'cloth', s.inside(.86)), ('belt', D, 'cloth', s.girdle(-.52, -.38, .05)), ('knot', W, 'cloth', (lambda z: lambda p: ell(p, (0, -.45, z), (.11, .09, .07)))(s.front(0, -.45, .07)))]
    for i in B: q += [('tie%d' % i, D, 'cloth', (lambda i, z: lambda p: smax(rod(p, (i * .02, -.48, z), (i * .20, -.96, z + .06), .075, .10), np.abs(p[2] - z - .03 - .06 * (-p[1] - .48) / .5) - .03, .02))(i, s.front(0, -.6, .05))), ('arm%d' % i, W, 'cloth', s.sleeve(i, .245, .225)), ('cuff%d' % i, D, 'cloth', s.ring(i, .56, .11, .27, .05))] + [('b%d%d' % (i, j), '#8f897c', 'metal2', s.knob(i * .24, y, .055, .05)) for j, y in enumerate((.42, .13, -.16))]
    return q + [('slit', '#b9b2a2', 'cloth', s.zipper(-1.35, -.60, .012, .012))]

def item_medic():
    s = Suit(); V, L, G = '#7f8a38', '#93a046', '#978d80'
    def vest(p): x, y, z = p; d = s.cover(p, .09); d = smax(d, -s.neck(p, .12), .05); d = smax(d, -smax(np.abs(x) - .08 - (y - .25) * .55, -z, .02), .04); d = smax(d, np.abs(x) - .66 - .34 * smooth(-y, -.35, .10), .05); return smax(d, -.90 - y, .05)
    def cross(P, c): x, y, z = P; X, Y = np.abs(x - .38), np.abs(y - .26); m = ((X < .045) & (Y < .125)) | ((Y < .045) & (X < .125)); return np.where(m[:, None], lin('#cf2f24'), c)
    badge = lambda p: smax(smax(s.tor(p, .115), -s.tor(p, 0)), np.maximum(np.sqrt((p[0] - .38) ** 2 + (p[1] - .26) ** 2) - .185, -p[2]), .02)
    q = [('body', G, 'cloth', s.body()), ('collar', G, 'cloth', s.collar(.86, .05)), ('in', IN, 'cloth', s.inside(.80)), ('vest', V, 'cloth', vest), ('zip', '#a8a398', 'metal', s.zipper(-.88, .20, .12)), ('badge', '#f6f1e4', 'cloth', badge, cross), ('sc', '#6a6e73', 'metal', (lambda z: lambda p: np.abs(np.sqrt((np.abs(p[0] + .36) - .07) ** 2 + (p[1] + .06) ** 2) - .055) + np.maximum(np.abs(p[2] - z) - .03, 0) - .022)(s.front(-.36, -.06, .13)))]
    q += s.pocket(-.46, .24, .11, .14, L, L, .16, '#5a6128') + s.pocket(-.20, .16, .10, .13, L, L, .16, '#5a6128') + s.pocket(.36, -.17, .22, .13, L, L, .17, '#5a6128') + s.pocket(-.52, -.55, .16, .22, L, L, .18, '#5a6128') + s.pocket(-.20, -.52, .13, .20, L, L, .17, '#5a6128') + s.pocket(.22, -.60, .13, .19, L, L, .17, '#5a6128') + s.pocket(.52, -.60, .15, .19, L, L, .18, '#5a6128')
    for i in B: q += [('arm%d' % i, G, 'cloth', s.sleeve(i)), ('cuff%d' % i, '#887e72', 'cloth', s.ring(i, .62, .06, .245))] + [('tb%d%d' % (i, j), L, 'cloth', (lambda i, y: lambda p: smax(s.strap(i, .46, .13, .14, .40)(p), np.maximum(np.abs(p[1] - y) - .07, -p[2]), .03))(i, y)) for j, y in enumerate((.68, .50))]
    return q

def item_mechanic():
    s = Suit(hem=-1.16); C, L = '#36446f', '#42528a'; oil = lambda P, c: np.where(((np.sin(P[0] * 9 + 3) + np.sin(P[1] * 8 + P[0] * 3) + np.sin(P[2] * 9 + P[1] * 2 + 1)) > 2.55)[:, None], lin('#23252c'), c)
    q = [('body', C, 'cloth', s.body(.014), oil), ('shirt', '#f3efe4', 'cloth', lambda p: smax(s.cover(p, .02), np.maximum(np.abs(p[0]) - (p[1] - .30) * .5, -p[2]), .02)), ('in', '#5a4a3a', 'cloth', s.inside(.86)), ('col', L, 'cloth', s.collar(.90, .10, .64)), s.lapel(1, L, .24), s.lapel(-1, L, .24), ('zip', '#c9c4b8', 'metal', s.zipper(-.80, .28, .03)), ('tag', '#f3e9d2', 'cloth', s.plate(.42, .27, .17, .065, .05, .02)), ('waist', L, 'cloth', s.girdle(-.60, -.50, .03))] + s.pocket(.42, .02, .18, .16, L, L, .05, None) + s.pocket(-.42, .06, .18, .18, L, L, .05, None) + s.legs(C)
    for i in B:
        S, E, H = s.arm(i); ax = [E[k] - S[k] for k in range(3)]; q += [('arm%d' % i, C, 'cloth', (lambda S, E, ax: lambda p: smax(rod(p, S, E, .27, .27) + folds(p, .012), frame(p, S, ax)[1] - .60, .04))(S, E, ax)), ('roll%d' % i, L, 'cloth', (lambda S, ax: lambda p: (lambda q: smax(smax(oval(q[0], q[2], .31, .31), -oval(q[0], q[2], .20, .20)), np.abs(q[1] - .54) - .11, .06))(frame(p, S, ax)))(S, ax)), ('hole%d' % i, IN, 'cloth', (lambda S, ax: lambda p: (lambda q: smax(oval(q[0], q[2], .22, .22), np.abs(q[1] - .60) - .02))(frame(p, S, ax)))(S, ax))]
    return q

def item_garden():
    s = Suit(hem=-1.0); D, L = '#54798c', '#668fa3'
    def plaid(P, c): x, y, z = P; w = np.where(np.abs(x) > .80, z * 1.0, x); a = (np.floor(w * 5.2) % 2) + (np.floor(y * 5.2) % 2); return np.where((a == 2)[:, None], lin('#f0c4a6'), np.where((a == 1)[:, None], lin('#d9705a'), lin('#c23f2b')))
    def bib(p): x, y, z = p; d = smax(smax(s.tor(p, .06), -s.tor(p, -.03)), -1.16 - y, .03); return smax(d, np.maximum(y - .34, np.abs(x) - .44 - .50 * smooth(-y, .15, .42)), .05)
    stitch = lambda x0, x1, y: (lambda p: smax(smax(smax(s.tor(p, .068), -s.tor(p, .0)), np.abs(p[1] - y) - .012, .005), np.maximum(np.maximum(np.abs(p[0] - (x0 + x1) / 2) - (x1 - x0) / 2, -p[2]), .5 - np.abs(((p[0] * 11) % 1) * 2 - 1) - .1)))
    q = [('body', '#c23f2b', 'cloth', s.body(), plaid), ('shirt', '#f3efe4', 'cloth', lambda p: smax(s.cover(p, .015), np.maximum(np.abs(p[0]) - (p[1] - .48) * .6, -p[2]), .02)), ('in', '#5a4a3a', 'cloth', s.inside(.86)), ('col', '#c94a34', 'cloth', s.collar(.88, .10, .64)), s.lapel(1, '#cf5540', .36), s.lapel(-1, '#cf5540', .36), ('bib', D, 'cloth', bib), ('pant', D, 'cloth', s.girdle(-1.16, -.42, .06)), ('pk', L, 'cloth', s.plate(0, .06, .24, .19, .095, .04)), ('hem1', '#dbe6e4', 'cloth', stitch(-.40, .40, .29)), ('hem2', '#dbe6e4', 'cloth', stitch(-.22, .22, .20)), ('wb', L, 'cloth', s.girdle(-.52, -.42, .08))] + s.legs(D)
    for i in B: q += [('arm%d' % i, '#c23f2b', 'cloth', s.sleeve(i), plaid), ('cuff%d' % i, '#b03824', 'cloth', s.ring(i, .62, .07, .25)), ('st%d' % i, D, 'cloth', s.strap(i, .36, .085, .06, .22)), ('bk%d' % i, '#cf9138', 'metal2', s.plate(i * .36, .30, .125, .095, .12, .02)), ('bh%d' % i, D, 'cloth', s.plate(i * .36, .31, .06, .045, .135, .01)), ('bn%d' % i, '#e3ae3f', 'metal2', s.knob(i * .36, .17, .05, .10)), ('hp%d' % i, L, 'cloth', (lambda i: lambda p: smax(s.plate(i * .55, -.72, .20, .16, .085, .04)(p), 0 * p[0] - 9))(i))]
    return q

def item_hivis():
    s = Suit(); Y, S_, D = '#d8ec1c', '#c4c7c0', '#40414a'
    def vest(p): x, y, z = p; d = s.cover(p, .07); d = smax(d, -s.neck(p, .06), .04); d = smax(d, -smax(np.abs(x) - .035 - np.maximum(y - .0, 0) * .48, -z, .02), .03); d = smax(d, np.abs(x) - .72 - .30 * smooth(-y, -.35, .10), .05); return smax(d, -.92 - y, .04)
    q = [('body', D, 'cloth', s.body()), ('col', '#4c4d57', 'cloth', s.collar(.90, .10, .62)), s.lapel(1, '#4c4d57', .42), s.lapel(-1, '#4c4d57', .42), ('in', IN, 'cloth', s.inside(.84)), ('vest', Y, 'cloth', vest)]
    band = lambda y: (lambda p: smax(smax(vest(p) - .018, -vest(p) - .05), np.abs(p[1] - y) - .085, .01)); q += [('b%d' % j, S_, 'paint', band(y)) for j, y in enumerate((-.20, -.60))]
    for i in B: q += [('arm%d' % i, D, 'cloth', s.sleeve(i)), ('cuff%d' % i, '#33343c', 'cloth', s.ring(i, .62, .06, .245))]
    return q

def puffy(s, k=.045, n=4.6): return lambda p: smax(smax(s.tor(p) - k * np.abs(np.cos(p[1] * n + .4)), s.slope(p), .12), s.hem - p[1], .08)

def item_skisuit():
    s = Suit(.04, .06, hem=-1.12); C, L, FUR = '#23614e', '#2f7a62', '#dcc290'
    def fur(p): x, y, z = p; q = np.sqrt((x / .66) ** 2 + ((z + .10) / .60) ** 2) + 1e-6; d = (q - 1) * .62; a = np.arctan2(z, x); return (np.sqrt(d * d + (y - .90 - .10 * smooth(-z, -.3, .5)) ** 2 + 1e-6) - .16 - .03 * np.sin(a * 17 + y * 14) - .025 * np.sin(a * 31 - y * 22)) * .7
    fc = lambda P, c: np.where((np.sin(np.arctan2(P[2], P[0]) * 23 + P[1] * 16) > .55)[:, None], lin('#b89a64'), c)
    q = [('body', C, 'cloth', puffy(s))] + s.hood(C, '#12332a')[:1] + [('hoodin', '#12332a', 'cloth', lambda p: smax(oval(p[0], p[2] + .06, .42, .38), np.abs(p[1] - .80) - .04)), ('fur', FUR, 'cloth', fur, fc), ('flap', L, 'cloth', s.plate(0, -.24, .095, .84, .085, .04))] + [('b%d' % j, '#dedacb', 'metal2', s.knob(0, y, .052, .10)) for j, y in enumerate((.42, .12, -.18, -.48, -.78))] + s.pocket(-.48, -.62, .21, .20, L, L, .12) + s.pocket(.48, -.62, .21, .20, L, L, .12)
    for i in B: q += [('arm%d' % i, C, 'cloth', (lambda f: lambda p: f(p) - .035 * np.abs(np.cos(p[1] * 7)))(s.sleeve(i, .26, .235, .74, 0))), ('cuff%d' % i, L, 'cloth', s.ring(i, .64, .06, .265)), ('cd%d' % i, '#e8e0cc', 'cloth', (lambda i, z: lambda p: rod(p, (i * .19, .62, z - .02), (i * .21, .34, z + .10), .018))(i, s.front(.2, .4, .02))), ('ce%d' % i, '#6b5e50', 'cloth', (lambda i, z: lambda p: rod(p, (i * .21, .34, z + .10), (i * .21, .25, z + .10), .035))(i, s.front(.2, .3, .02)))]
    return q

def item_raincoat():
    s = Suit(flare=.12, hem=-1.38); C, L, D = '#588628', '#669a32', '#4b7421'
    q = [('body', C, 'leather', s.body(.012)), ('flap', L, 'leather', s.plate(0, -.33, .10, 1.02, .045, .04))] + s.hood(L, '#2f4a14') + [('b%d' % j, '#efe9da', 'metal2', s.knob(0, y, .058, .06)) for j, y in enumerate((.42, .10, -.22, -.54, -.86, -1.18))] + s.pocket(-.50, -.74, .22, .22, D, L, .07, '#efe9da') + s.pocket(.50, -.74, .22, .22, D, L, .07, '#efe9da')
    for i in B: q += [('arm%d' % i, C, 'leather', s.sleeve(i, .255, .235)), ('cuff%d' % i, D, 'leather', s.ring(i, .60, .09, .27))]
    return q

def item_firecoat():
    s = Suit(.02, .03, .04, -1.12); C, Y, S_, K = '#c8923e', '#f6d822', '#c3c4be', '#3a3532'
    band = lambda y, h, off, v=0.: (lambda p: smax(smax(smax(s.tor(p, off), -s.tor(p, -.05)), np.abs(p[1] - y - v * np.abs(p[0])) - h, .015), -9 + 0 * p[0]))
    q = [('body', C, 'cloth', s.body(.012)), ('collar', '#d6a24c', 'cloth', s.collar(1.02, .12, .55)), ('in', '#6d4d1e', 'cloth', s.inside(.90)), ('y1', Y, 'paint', band(.10, .13, .035, .16)), ('s1', S_, 'paint', band(.10, .045, .05, .16)), ('y2', Y, 'paint', band(-.94, .13, .035)), ('s2', S_, 'paint', band(-.94, .045, .05)), ('flap', '#d09a45', 'cloth', s.plate(0, -.22, .10, .88, .075, .04))] + s.pocket(-.50, -.52, .21, .17, '#bb8534', Y, .10, None) + s.pocket(.50, -.52, .21, .17, '#bb8534', Y, .10, None)
    q += [('y3', Y, 'paint', s.plate(0, .10, .11, .13, .09, .01)), ('s3', S_, 'paint', s.plate(0, .10, .11, .045, .10, .01)), ('y4', Y, 'paint', s.plate(0, -.94, .11, .13, .09, .01)), ('s4', S_, 'paint', s.plate(0, -.94, .11, .045, .10, .01))]
    for i in B: q += [('arm%d' % i, C, 'cloth', s.sleeve(i, .255, .235)), ('ay%d' % i, Y, 'paint', s.ring(i, .47, .14, .27, .02)), ('as%d' % i, S_, 'paint', s.ring(i, .47, .045, .285, .01)), ('gl%d' % i, K, 'cloth', s.glove(i, .22))]
    return q

def item_hazmat():
    s = Suit(.02, .04, hem=-1.16); Y, L, G, K = '#f4c81c', '#f8d43c', '#3a9150', '#38342f'
    q = [('body', Y, 'leather', s.body(.020)), ('flap', '#dcae14', 'leather', s.plate(0, .02, .09, .60, .035, .04))] + s.hood(L, '#2f7a42') + [('belt', K, 'cloth', s.girdle(-.68, -.52, .05)), ('bk', '#57524c', 'metal2', s.plate(0, -.60, .13, .11, .10, .03))] + s.legs(Y, .02, -1.42)
    can = (.56, -.80, s.front(.5, -.75, .12)); q += [('can', '#b1afa9', 'metal2', lambda p: smax(np.sqrt((p[0] - can[0]) ** 2 + (p[2] - can[2]) ** 2) - .19, np.abs(p[1] - can[1]) - .13, .04)), ('canb', '#6d6a66', 'metal', lambda p: smax(np.sqrt((p[0] - can[0]) ** 2 + (p[2] - can[2]) ** 2) - .20, np.abs(p[1] - can[1] - .06) - .025, .02)), ('hose', '#6d6a66', 'cloth', lambda p: rod(p, (can[0], can[1] + .1, can[2]), (can[0] - .05, can[1] + .30, can[2] - .06), .06))]
    for i in B: q += [('arm%d' % i, Y, 'leather', s.sleeve(i, .26, .24, .74, .02)), ('st%d' % i, '#dcae14', 'leather', (lambda i, f: lambda p: smax(f(p) - .012, np.abs(p[2] - .02 - .20 * smooth(-p[1], .2, .9)) - .045 + 0 * p[0], .01))(i, s.sleeve(i, .26, .24, .60, .02))), ('cf%d' % i, '#2f7a42', 'leather', s.ring(i, .60, .10, .275)), ('gl%d' % i, G, 'leather', s.glove(i, .225))]
    return q

def item_ghillie():
    s = Suit(.04, .06, hem=-1.15); PAL = ['#7d8f3c', '#5f7a2c', '#a98f55', '#7f5a30', '#6d7f34', '#94a544', '#c2a86c']
    def leafy(base, ca=1.):   # rows of hanging rags: each row a saw edge over the one below
        def f(p):
            x, y, z = p; a = np.arctan2(z, x) if ca else np.arctan2(z, np.abs(x) - 1.1); n = 13 if ca else 8; row = y / .24 + .0; best = None
            k = np.floor(row); fr = row - k; u = a * n / np.pi / 2 * 2 + (k % 2) * .5; saw = np.abs((u % 1) - .5) * 2; low = fr - saw * .55   # each rag narrows to a point
            return (base(p) - .10 * np.clip(1 - fr, 0, 1) * smooth(low, -.10, .06) * (1 - smooth(y, .68, .82)) - .02) * .55
        return f
    def cols(ca):
        def f(P, c):
            x, y, z = P; a = np.arctan2(z, x) if ca else np.arctan2(z, np.abs(x) - 1.1); n = 13 if ca else 8; k = np.minimum(np.floor(y / .24), 3); u = np.floor(a * n / np.pi / 2 * 2 + (k % 2) * .5); i = ((u * 7 + k * 5 + np.where(x > 0, 0, 3) * (not ca)) % 7).astype(int); return np.array([lin(h) for h in PAL])[i] * (.80 + .20 * ((y / .24) % 1) ** .5)[:, None]
        return f
    q = [('body', PAL[0], 'cloth', leafy(s.body(0)), cols(True)), ('collar', PAL[4], 'cloth', s.collar(.90, .10, .55)), ('in', '#20240f', 'cloth', s.inside(.88))]
    for i in B: q += [('arm%d' % i, PAL[1], 'cloth', leafy(s.sleeve(i, .27, .25, .78, 0), 0), cols(False))]
    return q

def item_tactical():
    s = Suit(); T, C, L, K = '#cd9d4b', '#7e8a36', '#93a046', '#45403a'
    q = [('body', T, 'cloth', s.body()), ('col', '#dbae60', 'cloth', s.collar(.90, .08, .62)), ('in', '#5a4a3a', 'cloth', s.inside(.84)), s.lapel(1, '#dbae60', .44, .03), s.lapel(-1, '#dbae60', .44, .03)] + carrier(s, C, L, (.36, .22, .08), (-.32, .0, .32), None, None, -.30)
    q += [('mag%d' % j, K, 'metal2', s.plate(x, -.22, .10, .14, .19, .03)) for j, x in enumerate((-.32, .0))] + [('rad', K, 'paint', s.plate(.33, -.20, .11, .18, .20, .03)), ('ant', '#2a2724', 'cloth', (lambda z: lambda p: rod(p, (.38, -.05, z), (.40, .30, z), .025))(s.front(.38, -.0, .17))), ('rad2', K, 'paint', s.plate(-.40, .50, .09, .13, .16, .03)), ('ant2', '#2a2724', 'cloth', (lambda z: lambda p: rod(p, (-.44, .60, z), (-.46, .92, z), .022))(s.front(-.40, .5, .13)))]
    for i in B: q += [('arm%d' % i, T, 'cloth', s.sleeve(i)), ('cuff%d' % i, '#bd8d3e', 'cloth', s.ring(i, .62, .06, .245)), ('patch%d' % i, '#b08237', 'cloth', (lambda i, f: lambda p: smax(f(p) - .025, np.maximum(np.maximum(np.abs(p[1] - .14) - .15, np.abs(p[2]) - .14), 1. - i * p[0]), .02))(i, s.sleeve(i))), ('sp%d' % i, C, 'cloth', (lambda i: lambda p: smax(smax(smax(s.tor(p, .19), -s.tor(p, .05)), np.abs(p[1] + .55) - .20, .05), .62 - i * p[0], .05))(i))]
    return q

def item_swatarmor():
    s = Suit(); C, L, D = '#4b4845', '#67635f', '#35322f'
    q = [('body', C, 'cloth', s.body()), ('collar', D, 'cloth', s.collar(1.06, .13, .55)), ('in', IN, 'cloth', s.inside(.92))] + carrier(s, C, '#5a5653', (.42, .27, .12), (-.42, -.14, .14, .42), L, None, -.06) + [('belt', '#45423f', 'cloth', s.girdle(-.92, -.74, .12)), ('bk', '#75716c', 'metal2', s.plate(0, -.83, .13, .12, .17, .03)), ('bk2', '#2c2a28', 'cloth', s.plate(0, -.83, .06, .05, .19, .02)), ('groin', '#5a5653', 'paint', lambda p: smax(smax(smax(oval(p[0], p[2], .62, .60), -oval(p[0], p[2], .54, .52)), np.maximum(p[1] + .86, -1.42 - p[1]), .04), np.maximum(np.abs(p[0]) - .34 - (p[1] + 1.42) * .15 + .0, -p[2]) + .22 * smooth(-p[1], 1.15, 1.42), .05))]
    for i in B: q += s.pads(i, C, L, D, 'paint') + [('arm%d' % i, C, 'cloth', s.sleeve(i)), ('el%d' % i, L, 'paint', s.ring(i, .02, .16, .30, .07, 2.6)), ('gd%d' % i, L, 'paint', s.ring(i, .44, .17, .275, .06, 3.)), ('gl%d' % i, D, 'cloth', s.glove(i))]
    return q

def item_knight():
    s = Suit(-.02); A, L, D, K = '#a09a8e', '#b2ac9f', '#8c867a', '#4a4038'; inv = smooth
    def cuirass(p): x, y, z = p; d = smax(s.tor(p, .07) - .07 * np.exp(-(x / .16) ** 2) * smooth(z, .1, .4) * smooth(y, -.5, .1), s.slope(p) + .02, .10); d = smax(d, -s.neck(p, .10), .04); d = smax(d, np.abs(x) - .70 - .3 * smooth(-y, -.3, .1), .05); return smax(d, -.44 - y - .10 * (np.abs(x) < 9) * np.exp(-(x / .25) ** 2), .04)
    mail = lambda P, c: c * (.45 + .75 * (np.sin(np.arctan2(P[2], P[0]) * 46 + np.floor(P[1] * 17) * np.pi) * np.sin(P[1] * 17 * np.pi) > -.15))[:, None]
    q = [('body', K, 'cloth', s.body()), ('cuir', L, 'metal', cuirass), ('gorget', A, 'metal', lambda p: smax(smax(s.cover(p, .12), s.neck(p, .26), .05), np.maximum(-s.neck(p, .02), .52 - p[1]), .03)), ('collar', K, 'cloth', s.collar(1.0, .04, .62)), ('in', IN, 'cloth', s.inside(.88)), ('fauld', A, 'metal', s.girdle(-.62, -.40, .11)), ('fauld2', D, 'metal', s.girdle(-.78, -.58, .08)), ('mail', '#a49e93', 'metal2', lambda p: smax(smax(smax(oval(p[0], p[2], .90, .62), -oval(p[0], p[2], .80, .52)), p[1] + .70, .03), -1.18 - p[1] + .06 * np.sin(np.arctan2(p[2], p[0]) * 12), .03), mail)] + [('rv%d' % j, L, 'metal', s.knob(x, y, .04, .13)) for j, (x, y) in enumerate(((-.55, -.51), (.55, -.51)))]
    for i in B:
        q += [('p%d%d' % (j, i), (D, A, L)[j], 'metal', s.cap(i, (1.02 - j * .025, .06 + j * .14), (.40 + j * .04, .40, .37 + j * .03), -.06 + j * .16, .27 + j * .03)) for j in range(3)] + [('pf%d' % i, K, 'cloth', (lambda i: lambda p: rod(p, (i * .90, .44, 0), (i * 1.12, -.12, 0), .24))(i)), ('arm%d' % i, K, 'cloth', s.sleeve(i, .235, .205)), ('cou%d' % i, L, 'metal', (lambda E: lambda p: smax(ell(p, E, (.31, .24, .31)), 0 * p[0] - 9))(s.arm(i)[1])), ('van%d' % i, A, 'metal', s.ring(i, .34, .17, .255, .05)), ('va2%d' % i, L, 'metal', s.ring(i, .52, .07, .285, .04)), ('gl%d' % i, D, 'metal', s.glove(i, .20))]
    return q

def item_samurai():
    s = Suit(-.02); R, D, E_, BL, K = '#c33527', '#a92f25', '#d98f45', '#4a63a0', '#453a33'
    def lace(n, y0, h, face='tor'):
        def f(P, c):
            x, y, z = P; a = np.arctan2(x, np.maximum(z, .0) + .15) * .8 if face == 'tor' else z * 1.3; v = ((y - y0) / h) % 1; u = (a * n * 1.6) % 1; w = (v - .22) / .56; m = ((np.abs(u - .22 - .56 * w) < .085) | (np.abs(u - .78 + .56 * w) < .085)) & (w > 0) & (w < 1); c = np.where(m[:, None], lin(BL), c); return np.where((v < .10)[:, None], lin(E_), c)
        return f
    row = lambda y, h, off: (lambda p: smax(smax(s.tor(p, off + .05 * np.clip((y + h - p[1]) / (2 * h), 0, 1)), -s.tor(p, -.05)), np.abs(p[1] - y) - h, .02))
    q = [('body', K, 'cloth', s.body()), ('in', '#5a4a3a', 'cloth', s.inside(.86)), ('col', K, 'cloth', s.collar(.94, .07, .60)), ('shirt', '#e9dfca', 'cloth', lambda p: smax(s.cover(p, .02), np.maximum(np.abs(p[0]) - (p[1] - .46) * .55, -p[2]), .02))]
    for j in range(5): y = .40 - j * .19; q += [('r%d' % j, R if j % 2 == 0 else D, 'paint', (lambda f, j: (lambda p: smax(f(p), np.abs(p[0]) - .52 - (.5 if j else 0), .05)))(row(y, .105, .06), j), lace(2.6, y - .105, .21))]
    for j in range(3):
        y = -.72 - j * .20
        for g, a0 in enumerate((0, 1.15, -1.15, 2.3, -2.3, 3.14)): q += [('k%d%d' % (j, g), (D, R, D)[j], 'paint', (lambda y, a0, j: lambda p: (lambda da: smax(smax(smax(oval(p[0], p[2], .92 + .07 * j + .04 * np.clip((y - p[1]) * 5, -1, 1), .62 + .07 * j + .04 * np.clip((y - p[1]) * 5, -1, 1), 2.3), -oval(p[0], p[2], .84 + .07 * j, .54 + .07 * j, 2.3)), np.abs(p[1] - y) - .11, .02), (np.abs(da) - .56) * .7, .02))((np.arctan2(p[0], p[2] * 1.4) - a0 + np.pi) % (2 * np.pi) - np.pi))(y, a0, j), lace(2.6, y - .11, .22))]
    z = s.front(0, -.5, .14); q += [('sash', BL, 'cloth', s.girdle(-.62, -.46, .13)), ('knot', BL, 'cloth', lambda p: ell(p, (0, -.54, z), (.10, .09, .09)))] + [('bow%d' % i, BL, 'cloth', (lambda i: lambda p: smin(ell(p, (i * .19, -.49, z), (.16, .09, .07)), rod(p, (i * .04, -.58, z), (i * .17, -1.06, z + .10), .06, .075), .03))(i)) for i in B] + [('t%d' % i, E_, 'paint', s.strap(i, .42, .12, .07, .42)) for i in B] + [('tk%d' % i, BL, 'cloth', (lambda c: lambda p: ell(p, c, (.09, .06, .06)))((i * .42, .44, s.front(.42, .44, .08)))) for i in B]
    for i in B:
        q += [('arm%d' % i, K, 'cloth', s.sleeve(i)), ('br%d' % i, R, 'paint', s.ring(i, .36, .22, .265, .05, 3.)), ('bt%d' % i, BL, 'cloth', s.ring(i, .24, .035, .29, .02, 3.)), ('bu%d' % i, BL, 'cloth', s.ring(i, .50, .035, .29, .02, 3.))]
        def so(p, i=i, j=0): o = i * (p[0] - i * .92) - .22 - (.62 - p[1]) * .30; return o   # the big shoulder boards hang outwards
        for j in range(4): y = .47 - j * .185; q += [('so%d%d' % (i, j), R if j % 2 == 0 else D, 'paint', (lambda i, y: lambda p: smax(smax(np.abs(so(p, i) - .03 * np.clip((y - p[1]) * 9, -1, 1)) - .035, np.abs(p[1] - y) - .105, .02), np.abs(p[2]) - .40, .03) * .9)(i, y), lace(2.4, y - .105, .21, 'z'))]
        q += [('se%d' % i, E_, 'paint', (lambda i: lambda p: smax(smax(np.abs(so(p, i)) - .06, np.abs(p[1] - .60) - .045, .02), np.abs(p[2]) - .43, .03) * .9)(i)), ('sf%d' % i, R, 'paint', s.cap(i, (.96, .36), (.42, .38, .42), .42, .30), lace(2.4, .46, .21, 'z'))]
    return q

def item_hockey():
    s = Suit(); R, W, G, K = '#c42a22', '#f2efe6', '#8c8780', '#3f3a36'
    chest = lambda p: smax(s.plate(0, .24, .40, .24, .12, .05)(p), (np.abs(p[0]) * .8 - (p[1] - .0) * .5) - .26, .04)
    side = lambda i: (lambda p: smax(smax(smax(smax(s.tor(p, .085), -s.tor(p, -.03)), -p[2] - .1, .03), np.abs(i * p[0] - .60 - .10 * p[1]) - .16 + .10 * smooth(-p[1], .1, .7), .04), np.abs(p[1] + .22) - .42, .05))
    q = [('body', R, 'paint', s.body(.008)), ('col', G, 'cloth', s.collar(.90, .07, .60)), ('in', IN, 'cloth', s.inside(.84)), ('chest', W, 'paint', chest)] + [('ab%d' % j, W, 'paint', s.plate(0, -.10 - j * .20, .19 - .01 * j, .085, .12, .05)) for j in range(3)] + [('belt', K, 'cloth', s.girdle(-.98, -.78, .05)), ('bk', '#a19c92', 'metal', s.plate(0, -.88, .13, .11, .10, .02)), ('bk2', K, 'cloth', s.plate(0, -.88, .07, .05, .11, .01))]
    for i in B: q += [('sd%d' % i, W, 'paint', side(i)), ('pd%d' % i, R, 'paint', s.cap(i, (.99, .26), (.50, .48, .44), .02, .34)), ('pe%d' % i, W, 'paint', (lambda f: lambda p: smax(f(p), p[1] - .13 + .08 * np.abs(p[2]) / .4, .03))(s.cap(i, (.99, .24), (.54, .50, .48), -.06, .38))), ('pt%d' % i, W, 'paint', (lambda i: lambda p: smax(smax(ell(p, (i * .99, .26, 0), (.53, .52, .47)), -ell(p, (i * .99, .26, 0), (.44, .42, .38)), .02), smax(np.abs(i * p[0] - .72) - .09, .15 - p[1], .03), .03))(i)), ('pf%d' % i, G, 'cloth', (lambda i: lambda p: rod(p, (i * .90, .44, 0), (i * 1.10, .05, 0), .27))(i)), ('arm%d' % i, G, 'cloth', s.sleeve(i)), ('gd%d' % i, W, 'paint', s.ring(i, .28, .24, .30, .08, 3.)), ('gs%d' % i, '#35312e', 'cloth', s.ring(i, .28, .05, .315, .02, 3.))]
    return q
