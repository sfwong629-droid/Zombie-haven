"""tools/art/iso_kit.py: the 28 Dec things to carry for tools/art/item_iso.py (Alarm Clock, Smoke Bomb, Bag of Marbles, Adrenaline Shot, Camping Lantern, Harmonica,
Metal Detector, Thermos), shaped and coloured after kitProp in js/render3d.js."""
import numpy as np
from item_iso import lin, smax, smin, ell, box, rod
from iso_weapons import posed

RED, STEEL, BRASS, BLK, CREAM = '#cf3a2c', '#c9ced0', '#e0ab3e', '#2a2d33', '#f2ead4'
def can(r, y0, y1, k=.05, r1=None):   # an upright drum, r wide below and r1 above
    r1 = r if r1 is None else r1
    return lambda p: smax((np.sqrt(p[0] ** 2 + p[2] ** 2) - (r + (r1 - r) * np.clip((p[1] - y0) / (y1 - y0), 0, 1))) * .92, np.abs(p[1] - (y0 + y1) / 2) - (y1 - y0) / 2, k)
def disc(x, y, r, z0, z1, k=.03): return lambda p: smax(np.sqrt((p[0] - x) ** 2 + (p[1] - y) ** 2) - r, np.abs(p[2] - (z0 + z1) / 2) - (z1 - z0) / 2, k)   # a drum that faces us
def hoop(x, y, z, R, r, ax=2, half=None):   # a ring in the plane across ax
    def f(p):
        q = [p[0] - x, p[1] - y, p[2] - z]; n = q.pop(ax); d = np.sqrt((np.sqrt(q[0] ** 2 + q[1] ** 2) - R) ** 2 + n ** 2) - r; return d if half is None else smax(d, half * (p[1] - y), .01)
    return f
ROD = lambda a, b, r, r1=None: (lambda p: rod(p, a, b, r) if r1 is None else rod(p, a, b, r, r1))
BALL = lambda c, r: (lambda p: ell(p, c, (r, r, r) if np.isscalar(r) else r))
BOX = lambda c, h, k=.04: (lambda p: box(p, c, h, k))

def item_alarmclock():
    F0 = .30; ticks = lambda P, c: np.where(((P[2] > F0 - .02) & (np.abs(np.hypot(P[0], P[1] + .18) - .62) < .07) & (np.abs(((np.degrees(np.arctan2(P[0], P[1] + .18)) + 15) % 30) - 15) < 3.6))[:, None], lin(BLK), c)
    dn = lambda deg, L, r, z: ROD((0, -.18, z), (np.sin(np.radians(deg)) * L, -.18 + np.cos(np.radians(deg)) * L, z), r)
    q = [('case', RED, 'paint', disc(0, -.18, .90, -.34, .24, .08)), ('rim', BRASS, 'metal', hoop(0, -.18, .24, .84, .085)), ('face', '#fbf6ea', 'paint', disc(0, -.18, .80, .10, F0, .01), ticks), ('hh', BLK, 'paint', dn(-38, .36, .055, .36)), ('mh', BLK, 'paint', dn(212, .54, .040, .38)), ('mid', RED, 'paint', BALL((0, -.18, .40), .085)),
         ('post', STEEL, 'metal', ROD((0, .60, 0), (0, 1.12, 0), .055)), ('ham', STEEL, 'metal', BALL((0, 1.10, 0), (.17, .10, .11))), ('grip', '#8f989f', 'metal', hoop(0, 1.02, -.05, .40, .055, 2, -1))]
    for i in (-1, 1):
        ax = np.array([i * .52, .86, 0]); ax /= np.linalg.norm(ax); c = np.array([i * .56, .66, 0])
        def bell(p, c=c, ax=ax): d = [p[k] - c[k] for k in range(3)]; h = d[0] * ax[0] + d[1] * ax[1]; s = np.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2) - .44; return smax(s, -h, .04)
        q += [('bell%d' % i, '#ecbd4e', 'metal', bell), ('nut%d' % i, '#a87a28', 'metal', BALL(tuple(c + ax * .46), .085)), ('leg%d' % i, BRASS, 'metal', ROD((i * .50, -.86, 0), (i * .74, -1.32, .02), .075, .125))]
    return posed(q, 4, 28, 20, 1.0)

def item_smokebomb():
    band = lambda P, c: np.where((np.abs(P[1] + .02) < .19)[:, None], lin('#e9ebe2'), np.where((np.abs(P[1] + .42) < .085)[:, None], lin('#8b5bb0'), c))
    q = [('can', '#8d9c78', 'paint', can(.56, -1.24, .50, .08), band), ('foot', '#66745a', 'paint', can(.585, -1.30, -1.14, .03)), ('top', '#66745a', 'paint', can(.56, .46, .72, .05, .36)), ('neck', STEEL, 'metal', can(.20, .70, 1.10, .03)), ('cap', STEEL, 'metal', BOX((.02, 1.16, 0), (.26, .09, .16), .04)),
         ('lev', '#d6dde2', 'metal', lambda p: np.minimum(box(p, (.40, 1.20, 0), (.34, .045, .13), .02), box((p[0] - .10 * (p[1] - 1.2), p[1], p[2]), (.74, .60, 0), (.045, .62, .13), .02))), ('pin', '#8f989f', 'metal', ROD((-.40, 1.02, .02), (.26, 1.02, .02), .035)), ('ring', BRASS, 'metal', hoop(-.62, .90, .06, .24, .050))]
    return posed(q, 10, -24, 14, .96)

def item_marbles():
    body = lambda p: smin(ell(p, (0, -.42, 0), (.98, .82, .80)), can(.60, .10, .46, .06)(p), .22)
    fold = lambda p: body(p) + .020 * np.sin(np.arctan2(p[0], p[2]) * 9) * np.clip((p[1] + .3) * 1.6, 0, 1)
    q = [('bag', '#9a6231', 'leather', fold), ('lip', '#b0773f', 'leather', lambda p: smax(np.abs(np.sqrt(p[0] ** 2 + p[2] ** 2) - .66 - .03 * np.sin(np.arctan2(p[0], p[2]) * 9)) - .07, np.abs(p[1] - .52) - .12, .05)), ('in', '#3b2617', 'cloth', can(.60, .40, .50, .02)), ('cord', '#efe0bd', 'cloth', hoop(0, .28, 0, .645, .060, 1))]
    for k, (c, x, y, z, r) in enumerate([('#3f9be0', -.36, .72, .16, .27), ('#e24a3b', .06, .80, .26, .29), ('#58b84a', .42, .70, .10, .26), ('#9a5cd0', -.12, .78, -.28, .28), ('#f2c23c', .28, .80, -.26, .27)]):
        a = np.array([.5, .3, .8]); q.append(('m%d' % k, c, 'paint', BALL((x, y, z), r), (lambda x, y, z, r: lambda P, col: np.where((np.abs(np.sin(3.2 * ((P[0] - x) * .8 + (P[1] - y) * .5 + .25 * np.sin(7 * (P[2] - z))) / r)) < .20)[:, None], lin('#fbf6ea'), col))(x, y, z, r)))
    for i in (-1, 1): q += [('t%d' % i, '#efe0bd', 'cloth', ROD((i * .06, .24, .68), (.10 + i * .20, -.20, .86), .036)), ('b%d' % i, RED, 'paint', BALL((.10 + i * .22, -.28, .87), .085))]
    return q + [('l0', '#3f9be0', 'paint', BALL((-.98, -1.12, .52), .19)), ('l1', '#f2c23c', 'paint', BALL((.98, -1.14, .50), .17))]

def item_adrenaline():   # lying along x, the cap on the right
    lab = lambda P, c: np.where(((P[2] > .10) & (np.abs(P[1]) < .21) & (np.abs(P[0] + .12) < .58))[:, None], np.where((((P[0] + .12 - .9 * P[1]) > -.20) & ((P[0] + .12 - .9 * P[1]) < .02) & (P[1] > -.02) | ((P[0] + .12 - .9 * P[1]) > -.02) & ((P[0] + .12 - .9 * P[1]) < .20) & (P[1] < .02))[:, None], lin(RED), lin('#fbf6ea')), c)
    tube = lambda a, b, r, k=.05: lambda p: smax(np.sqrt(p[1] ** 2 + p[2] ** 2) - r, np.abs(p[0] - (a + b) / 2) - (b - a) / 2, k)
    q = [('body', '#f0bd28', 'paint', tube(-.92, .78, .33, .06), lab), ('band', BLK, 'paint', tube(-.80, -.70, .345, .02)), ('cap', '#3568b8', 'paint', tube(.74, 1.42, .365, .10)), ('tip', '#e4502f', 'paint', lambda p: smax(np.sqrt(p[1] ** 2 + p[2] ** 2) - (.20 + .12 * np.clip((p[0] + 1.32) / .4, 0, 1)), np.abs(p[0] + 1.12) - .22, .05)), ('nose', '#8f989f', 'metal', tube(-1.46, -1.30, .09, .02))]
    q += [('r%d' % i, '#28508f', 'paint', tube(a - .03, a + .03, .382, .015)) for i, a in enumerate((.92, 1.08, 1.24))]
    return posed(q, 48, 16, 18, .96)

def item_lantern():
    drop = lambda x, y, w, h: np.abs(x) - w * np.sqrt(np.clip(y / h, 0, 1)) * np.clip(1 - y / h, 0, 1) ** .8 * 1.9   # a flame, y from its foot
    def flame(P, c):
        x, y = P[0] + .06 * np.sin(5 * P[1]), P[1] + .78; f = P[2] > .1; g = np.hypot(P[0] / .62, (P[1] + .28) / .62)[:, None]
        c = lin('#fff3c4') + (lin('#ffc452') - lin('#fff3c4')) * np.clip(g * 1.1 - .15, 0, 1); c = np.where((f & (drop(x, y, .30, 1.02) < 0))[:, None], lin('#ff9a26'), c); return np.where((f & (drop(x, y - .02, .17, .62) < 0))[:, None], lin('#fffbe6'), c)
    q = [('base', '#3f7a4b', 'paint', can(.80, -1.34, -.92, .07, .66)), ('hoop', BRASS, 'metal', can(.68, -.94, -.80, .03)), ('glass', '#ffd978', 'paint', lambda p: smax(ell(p, (0, -.18, 0), (.66, .78, .66)), np.abs(p[1] + .20) - .62, .04), flame),
         ('lid', '#3f7a4b', 'paint', can(.76, .42, .68, .05, .46)), ('top', '#2f5f39', 'paint', can(.36, .66, .90, .04, .28)), ('knob', '#2f5f39', 'paint', BALL((0, .94, 0), (.20, .10, .20))), ('bail', '#8f989f', 'metal', lambda p: smax(np.sqrt((np.sqrt((p[0] / .92) ** 2 + (p[1] - .52) ** 2) - .78) ** 2 + p[2] ** 2) - .045, .46 - p[1], .02)), ('wood', '#b8803f', 'wood', ROD((-.20, 1.29, 0), (.20, 1.29, 0), .085)),
         ('key', RED, 'paint', disc(.86, -1.10, .12, -.05, .05)), ('kk', STEEL, 'metal', ROD((.60, -1.10, 0), (.84, -1.10, 0), .035))]
    for i in range(4): a = np.radians(38 + 90 * i); x, z = np.sin(a) * .70, np.cos(a) * .70; q.append(('w%d' % i, '#8f989f', 'metal', ROD((x, -.86, z), (x, .46, z), .040)))
    return posed(q, 0, 0, 12, .98)

def item_harmonica():
    holes = lambda P, c: np.where(((P[2] > .30) & (np.abs(P[1]) < .095) & (np.abs(P[0]) < 1.16) & (np.abs(((P[0] + 1.16) % .232) - .116) < .080))[:, None], lin('#2b1713'), c)
    q = [('comb', '#a5332b', 'paint', BOX((0, 0, 0), (1.42, .17, .36), .07), holes)]
    for i, c in ((1, '#d8dfe4'), (-1, '#c3ccd2')): q += [('cov%d' % i, c, 'metal', lambda p, i=i: smax(ell(p, (0, i * .15, -.02), (1.30, .30, .42)), np.maximum(-(i * p[1] - .15), np.abs(p[0]) - 1.18), .05)), ('sc%d' % i, BRASS, 'metal', BALL((i * 1.31, .17, .10), (.06, .04, .06)))]
    q.append(('line', '#8f989f', 'metal', lambda p: smax(ell(p, (0, .15, -.02), (1.315, .315, .435)), np.maximum(np.abs(p[0]) - .52, np.abs(p[1] - .30) - .030), .01)))
    return posed(q, 14, 18, 34, .98)

def item_detector():
    P0, P1 = (-.92, -1.02, .30), (.92, .92, -.10); at = lambda t: tuple(np.array(P0) + (np.array(P1) - np.array(P0)) * t)
    flat = lambda R, r, y: lambda p: np.sqrt((np.sqrt((p[0] - P0[0]) ** 2 + (p[2] - P0[2]) ** 2) - R) ** 2 + (p[1] - y) ** 2) - r
    q = [('coil', '#33373d', 'paint', flat(.50, .105, -1.16)), ('coil2', '#e88a26', 'paint', flat(.25, .065, -1.15)), ('bar', '#33373d', 'paint', BOX((P0[0], -1.15, P0[2]), (.50, .045, .06), .02)), ('hub', '#33373d', 'paint', BALL((P0[0], -1.08, P0[2]), .12)), ('pole', STEEL, 'metal', ROD(at(.01), at(.86), .060)), ('col', '#e88a26', 'paint', ROD(at(.40), at(.47), .092)),
         ('grip', '#33373d', 'leather', ROD(at(.84), at(1.0), .105)), ('arm', '#33373d', 'paint', lambda p: np.sqrt((np.sqrt((p[0] - 1.02) ** 2 + (p[1] - 1.14) ** 2) - .24) ** 2 + (p[2] + .10) ** 2) * 1. - .060)]
    c = np.array(at(.70)); u = np.array([1.84, 1.94, 0]) / np.hypot(1.84, 1.94); v = np.array([-u[1], u[0], 0]); loc = lambda p: ((p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1], (p[0] - c[0]) * v[0] + (p[1] - c[1]) * v[1], p[2] - c[2] - .12); B = lambda o, h, k: lambda p: box(loc(p), o, h, k)
    return posed(q + [('case', '#e88a26', 'paint', B((0, 0, 0), (.32, .27, .17), .07)), ('scr', '#a5ea7a', 'paint', B((.08, 0, .16), (.15, .19, .03), .02)), ('k1', BLK, 'paint', B((-.19, .10, .17), (.045, .045, .03), .02)), ('k2', BLK, 'paint', B((-.19, -.10, .17), (.045, .045, .03), .02))], 0, -8, 14, .98)

def item_thermos():
    wrap = lambda P, c: np.where((np.abs(P[1] + .28) < .30)[:, None], np.where((np.abs(P[1] + .28) < .075)[:, None], lin(RED), lin('#f0e4c8')), c)
    q = [('body', '#3a6f94', 'paint', can(.52, -1.30, .46, .08), wrap), ('foot', STEEL, 'metal', can(.535, -1.36, -1.20, .03)), ('neck', STEEL, 'metal', can(.52, .44, .66, .04, .44)), ('cup', RED, 'paint', can(.47, .62, 1.30, .07, .42)), ('lip', '#e2574a', 'paint', can(.49, .60, .72, .03)), ('ear', RED, 'paint', lambda p: smax(np.sqrt((np.sqrt((p[0] - .46) ** 2 + (p[1] - .96) ** 2) - .22) ** 2 + p[2] ** 2) - .065, .40 - p[0], .02))]
    return posed(q, 10, -20, 14, .98)
