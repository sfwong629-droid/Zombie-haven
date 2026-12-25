"""tools/art/iso_older.py: the 18 items that had a flat picture first, for tools/art/item_iso.py, after the reworked models."""
import numpy as np
from item_iso import F, lin, smooth, smax, smin, ell, box, rod, oval
from iso_clothes import Suit, IN
from iso_hats import dome, shell, band, lining, loop, capbase
from iso_weapons import posed, grain, tube, slab, poly, club, stud, guard, trigger, WOOD, DARK, BLACK, LIGHT
from iso_supplies import turned
B = (-1, 1)

# ---- clothes
def item_hoodie():
    s = Suit(.03, .03, hem=-1.02); C, L, D = '#8b8a88', '#9b9a97', '#6f6e6d'; rib = lambda f, n=26: (lambda p: f(p) + .010 * np.sin(np.arctan2(p[2], p[0]) * n))
    q = [('body', C, 'cloth', s.body(.018))] + s.hood(L, '#4d4c4c') + [('hem', D, 'cloth', rib(s.girdle(-1.04, -.88, .03), 40)), ('pk', L, 'cloth', lambda p: smax(s.plate(0, -.54, .56, .27, .065, .05)(p), (np.abs(p[0]) - .40 + (p[1] + .52) * .75) * .8, .04))]
    for i in B:
        z0, z1 = s.front(i * .20, .46, .05), s.front(i * .22, .02, .05); q += [('cd%d' % i, '#e6e0d0', 'cloth', (lambda i, a, b: lambda p: rod(p, (i * .19, .52, a), (i * .22, .02, b), .026))(i, z0, z1)), ('ct%d' % i, '#cfc8b6', 'cloth', (lambda i, b: lambda p: rod(p, (i * .22, .03, b), (i * .225, -.07, b), .042))(i, z1)), ('ey%d' % i, '#b9bcba', 'metal', s.knob(i * .19, .53, .045, .04)), ('arm%d' % i, C, 'cloth', s.sleeve(i, .26, .235, .74, .018)), ('cuff%d' % i, D, 'cloth', s.ring(i, .64, .08, .235))]
    return q

def opened(s, C, D, mat, gap, off=.07):   # a jacket worn open: its two fronts part over the shirt
    g = lambda p: gap[0] + gap[1] * (p[1] + 1) + gap[2] * smooth(p[1], .2, .75)
    return ('coat', C, mat, lambda p: smax(smax(s.cover(p, off), -smax(np.abs(p[0]) - g(p), -p[2], .02), .035), s.hem - .02 - p[1], .04) + .010 * np.sin(7 * p[1] + 4 * p[0] + 2 * np.sin(3 * p[2]))), g

def item_jacket():
    s = Suit(.0, .0, hem=-1.0); C, L, D = '#c99a45', '#d8ad5a', '#a87d33'; coat, g = opened(s, C, D, 'cloth', (.13, .04, .05), .08)
    q = [('tee', '#8d9092', 'cloth', s.body()), ('neck', '#7d8082', 'cloth', s.collar(.84, .02, .66)), ('in', IN, 'cloth', s.inside()), coat, s.lapel(1, L, .30, .13, .02), s.lapel(-1, L, .30, .13, .02), ('col', L, 'cloth', s.collar(.92, .13, .64))] + sum([s.pocket(i * .50, y, .20, h, L, L, .12, '#cf9b35') for i in B for y, h in ((.14, .16), (-.50, .22))], [])
    for i in B:
        q += [('arm%d' % i, C, 'cloth', s.sleeve(i, .26, .235)), ('cuff%d' % i, D, 'cloth', s.ring(i, .60, .09, .265)), ('cb%d' % i, '#cf9b35', 'metal2', (lambda c: lambda p: ell(p, c, (.045, .045, .04)))((i * 1.21, -.80, .47))), ('ht%d' % i, D, 'cloth', (lambda i: lambda p: smax(smax(smax(s.tor(p, .095), -s.tor(p, .02)), smax(np.abs(p[1] + .93) - .07, g(p) - i * p[0], .02), .02), -p[2], .02))(i))]
        q += [('bt%d%d' % (i, j), '#cf9b35', 'metal2', s.knob(i * .235, y, .036, .09)) for j, y in enumerate((.06, -.24, -.54))] if i > 0 else []
    return q

def item_leather():
    s = Suit(.0, .0, hem=-.94); C, L, D, M = '#7a4a26', '#8b5830', '#5d3719', '#cfcabd'; coat, g = opened(s, C, D, 'leather', (.12, .05, .05), .08)
    edge = lambda p: smax(smax(smax(s.tor(p, .10), -s.tor(p, .02)), np.abs(np.abs(p[0]) - g(p) - .03) - .024, .01), smax(np.abs(p[1] + .22) - .66, -p[2], .02), .01)
    q = [('tee', '#4b4c4e', 'cloth', s.body()), ('neck', '#3f4042', 'cloth', s.collar(.84, .02, .66)), ('in', IN, 'cloth', s.inside()), coat, ('zip', M, 'metal', edge), s.lapel(1, L, .24, .13, .06, 'leather'), s.lapel(-1, L, .24, .13, .06, 'leather'), ('col', L, 'leather', s.collar(.92, .13, .64)), ('hem', D, 'leather', lambda p: smax(s.girdle(-.98, -.80, .11)(p), -smax(np.abs(p[0]) - g(p), -p[2], .02), .03))]
    for i in B: q += [('arm%d' % i, C, 'leather', s.sleeve(i, .26, .24, .74, .020)), ('cuff%d' % i, D, 'leather', s.ring(i, .62, .09, .265)), ('pz%d' % i, M, 'metal', (lambda i: lambda p: smax(smax(smax(s.tor(p, .10), -s.tor(p, .02)), np.abs((p[0] - i * .56) + i * (p[1] + .42) * .45) - .026, .01), np.maximum(np.abs(p[1] + .42) - .17, -p[2]), .02))(i)), ('yk%d' % i, D, 'leather', (lambda i: lambda p: smax(smax(smax(s.tor(p, .088), -s.tor(p, .02)), np.abs(p[1] - .12) - .012, .005), np.maximum(.34 - i * p[0], -p[2]), .01))(i))]
    return q

# ---- hats
def item_bandana():
    k = dict(h=.86, a=.95, b=1.06); C, D = '#c0352b', '#94281f'
    def dots(P, c):
        a = np.arctan2(P[0], P[2]); e = np.arcsin(np.clip(P[1] / .88, -1, 1)); m = e > 1.42
        for e0, n, ph in ((.34, 9, 0), (.76, 7, .4), (1.14, 4, .2)): u = ((a + ph) / (2 * np.pi / n) + .5) % 1 - .5; m |= np.hypot(u * 2 * np.pi / n * np.cos(e0) * 1.0, e - e0) < .105
        return np.where(m[:, None], lin('#f0e2cb'), c)
    tail = lambda dx, dz, L, w: (lambda p: (lambda x, y, z: smax(smax(np.abs(z - .05 * np.sin(y * 7)) - .030, np.abs(x) - w - .10 * y, .02), np.abs(y - L / 2) - L / 2, .03) * .8)(*(lambda x, y, z: ((x * .5 + z * -.86) - dx * -y, -y, x * .86 + z * .5 - dz * -y))(p[0] - .93, p[1] + .12, p[2] + .42)))
    return [('in', '#6d1d17', 'cloth', lining(-.16, -.05, **k)), ('cloth', C, 'cloth', lambda p: shell(-.20, .07, **k)(p) + .008 * np.sin(p[0] * 9 + p[1] * 6 + 3 * np.sin(p[2] * 3)), dots), ('band', D, 'cloth', lambda p: band(-.10, .12, .035, **k)(p) + .010 * np.sin(p[1] * 40 + 3 * np.sin(np.arctan2(p[2], p[0]) * 3))), ('t1', C, 'cloth', tail(.30, .10, .80, .11)), ('t2', C, 'cloth', tail(-.32, .22, .66, .10)), ('knot', D, 'cloth', lambda p: ell(p, (.98, -.08, -.40), (.15, .15, .19)) + .012 * np.sin(p[1] * 30 + p[2] * 20))]

def item_hardhat():
    k = dict(h=.94, a=.95, b=1.10); C, L, D = '#eaa31f', '#f7bd3c', '#c98414'
    rib = lambda x, w: (lambda p: smax(smax(smax(dome(p, .075, **k), -dome(p, -.04, **k)), np.abs(p[0] - x) - w, .05), .16 - p[1], .06))
    brim = lambda p: smax(smax(oval(p[0], p[2] - .10 * smooth(p[2], 0, 1), 1.12, 1.30 + .0, 2.1), np.abs(p[1] + .16 + .05 * smooth(p[2], .6, 1.4)) - .045, .04), -dome((p[0], np.minimum(p[1], 0), p[2]), -.06, **k), .02)
    return [('in', '#4a3a1c', 'cloth', lining(-.14, -.08, **k)), ('shell', C, 'paint', shell(-.18, .08, **k)), ('brim', D, 'paint', brim), ('rim', C, 'paint', band(-.05, .055, .035, **k)), ('r0', L, 'paint', rib(0, .125)), ('r1', L, 'paint', rib(-.40, .085)), ('r2', L, 'paint', rib(.40, .085))] + [('s%d' % s, '#3b3e42', 'paint', (lambda s: lambda p: box(p, (s * 1.0, .02, .06), (.05, .08, .14), .03))(s)) for s in B]

def item_cap():
    k, q = capbase('#3c62a4', '#30508c', .94); q = [x if x[0] != 'btn' else ('btn', '#c0352b', 'cloth', lambda p: ell(p, (0, .97, 0), (.16, .11, .16))) for x in q]
    return q + [('ey%d%d' % (s, j), '#28447a', 'cloth', (lambda c: lambda p: ell(p, c, (.06, .05, .06)))((s * .60, .60, z))) for s in B for j, z in enumerate((.36, -.42))]

# ---- weapons and tools
def item_bat():
    prof = [(-1.25, .10), (-.35, .135), (.2, .21), (.7, .275), (1.0, .28), (1.18, .24), (1.27, .13)]; bat = club(prof); saw = lambda p: -.40 + .05 * np.abs(((np.arctan2(p[1], p[2]) * 1.6) % 1) * 2 - 1)
    ring = lambda P, c: np.where((np.abs(P[0] - .28) < .035)[:, None] | (np.abs(P[0] - .40) < .015)[:, None], lin('#7a4a22'), grain(P, c, .8))
    return posed([('bat', WOOD, 'wood', lambda p: smax(bat(p), saw(p) - p[0], .01), ring), ('grip', '#e3d3ab', 'cloth', lambda p: smax(bat(p) - .016 + .012 * np.abs(np.sin(p[0] * 21 + p[1] * 5)), p[0] - saw(p) - .02, .01)), ('knob', '#d3c090', 'wood', lambda p: ell(p, (-1.27, 0, 0), (.11, .185, .185)))], 48, 22)

def item_pistol():
    grip = poly([(-.78, -.02), (-.20, -.02), (-.28, -.30), (-.48, -1.02), (-1.04, -1.02), (-.90, -.42)], .125, .06); pan = poly([(-.78, -.16), (-.34, -.16), (-.54, -.90), (-.94, -.90), (-.84, -.40)], .155, .05)
    chk = lambda P, c: c * np.where(((np.abs(((P[0] + P[1]) * 11) % 1 - .5) < .10) | (np.abs(((P[0] - P[1]) * 11) % 1 - .5) < .10)), .72, 1.)[:, None]
    q = [('grip', '#3f4347', 'metal', grip), ('pan', '#a35c2b', 'wood', pan, chk), ('mag', '#5b6065', 'metal', slab(-1.02, -.50, -1.12, -1.02, .11, .02)), ('frame', '#4d5156', 'metal', slab(-.80, .66, -.08, .16, .115, .03)), ('slide', '#6a6f74', 'metal', lambda p: smax(slab(-.92, .82, .14, .46, .145, .04)(p), -smax(np.abs(((p[0] + .82) % .085) - .0425) - .018, np.maximum(np.maximum(p[0] + .42, -.84 - p[0]), .125 - np.abs(p[2])), .005), .005)), ('barrel', '#8b9092', 'metal', tube(.60, .90, .30, 0, .085, .02, hole=.05)), ('port', '#24262a', 'cloth', slab(-.12, .24, .30, .475, .10, .02, .06)), ('rs', '#3b3e42', 'metal', slab(-.86, -.74, .44, .54, .07, .02)), ('fs', '#3b3e42', 'metal', slab(.68, .76, .44, .54, .03, .02)), ('ham', '#8b9092', 'metal', poly([(-.90, .20), (-1.04, .38), (-1.12, .32), (-1.0, .14)], .04, .02)), ('guard', '#4d5156', 'metal', guard(-.04, -.20, .20, .035, .04)), ('trig', '#9a9e9e', 'metal', trigger(-.06, -.12)), ('sc', LIGHT, 'metal', stud(-.62, -.24, .16, .04)), ('sc2', LIGHT, 'metal', stud(-.74, -.80, .16, .04)), ('lev', '#8b9092', 'metal', slab(-.44, -.20, .06, .12, .135, .02))]
    return posed(q, 16, 32, 22)

def item_pipe():
    pipe = lambda p: tube(-1.32, 1.0, 0, 0, .125, .02)(p); O = '#8b9092'
    q = [('pipe', '#a9adac', 'metal', lambda p: smax(pipe(p), -np.maximum(np.hypot(p[1], p[2]) - .08, p[0] + 1.2), .01)), ('tape', '#33363e', 'leather', lambda p: smax(pipe(p) - .028 + .014 * np.abs(np.sin(p[0] * 19 + p[1] * 5)), np.abs(p[0] + .72) - .30, .03)), ('elb', '#5b6065', 'metal', lambda p: smin(rod(p, (.98, 0, 0), (1.20, -.02, 0), .165), rod(p, (1.20, -.02, 0), (1.26, -.52, 0), .165), .08)), ('n1', '#6d7277', 'metal', tube(.80, .98, 0, 0, .205, .04)), ('n2', '#6d7277', 'metal', lambda p: smax(np.hypot(p[0] - 1.26, p[2]) - .205, np.abs(p[1] + .52) - .09, .04)), ('hole', '#1f2124', 'cloth', lambda p: smax(np.hypot(p[0] - 1.26, p[2]) - .12, np.abs(p[1] + .60) - .025))]
    return posed(q, 46, 22, 24)

def item_crowbar():
    C = '#b04a2c'; bar = lambda p: smin(smin(rod(p, (-1.05, 0, 0), (.96, 0, 0), .085), rod(p, (.96, 0, 0), (1.09, .14, 0), .082), .03), rod(p, (1.09, .14, 0), (1.07, .48, 0), .082, .075), .03)
    claw = lambda p: smax(poly([(.98, .40), (1.16, .42), (1.04, .78), (.84, .98), (.80, .93), (.92, .70)], .15, .03)(p), .05 * smooth(p[1], .58, .74) - np.abs(p[2]), .01); chis = poly([(-1.0, .08), (-1.0, -.08), (-1.36, -.26), (-1.40, -.18), (-1.10, .06)], .12, .03)
    return posed([('bar', C, 'paint', lambda p: smax(bar(p), oval(p[1] * 0 + 0, p[2], .1, .078), .02)), ('claw', '#a3a7a4', 'metal', claw), ('chis', '#a3a7a4', 'metal', chis), ('tape', '#dccba2', 'cloth', lambda p: smax(np.hypot(p[1], p[2]) - .115 + .014 * np.abs(np.sin(p[0] * 24 + p[1] * 7)), np.abs(p[0] + .30) - .22, .03))], 44, 30, 24)

def item_knife():
    b = poly([(-.30, .19), (.70, .20), (1.05, .10), (1.36, -.12), (.95, -.20), (-.26, -.22)], .05, .01, .34); edge = lambda P, c: np.where((P[1] < -.13 + .01 * np.sin(P[0] * 24) - .02 * smooth(P[0], .9, 1.2) + .12 * smooth(P[0], 1.05, 1.36))[:, None], lin('#eceee9'), c)
    g = poly([(-1.30, .16), (-.30, .17), (-.28, -.16), (-.62, -.19), (-.90, -.13), (-1.16, -.20), (-1.36, -.22), (-1.40, .0)], .105, .06)
    return posed([('blade', '#c3c6c3', 'metal', b, edge), ('bol', '#8b9092', 'metal', slab(-.34, -.22, -.20, .19, .095, .03)), ('grip', '#373a45', 'leather', g)] + [('r%d' % i, '#d5d6d2', 'metal', stud(a, .0, .105, .045)) for i, a in enumerate((-.52, -.82, -1.12))], 46, 20, 22)

def item_cleaver():
    b = poly([(-.32, .34), (1.10, .40), (1.16, .30), (1.10, -.56), (-.22, -.56), (-.32, -.20)], .06, .015, .40); edge = lambda P, c: np.where((P[1] < -.42 + .012 * np.sin(P[0] * 21))[:, None], lin('#f0f1ec'), c)
    hole = lambda p: smax(b(p), .085 - np.hypot(p[0] - .90, p[1] - .18), .01)
    return posed([('blade', '#b7bab7', 'metal', hole, edge), ('bol', '#8b9092', 'metal', slab(-.42, -.28, -.02, .32, .10, .03)), ('grip', WOOD, 'wood', poly([(-1.36, .30), (-.40, .30), (-.38, .02), (-.70, -.02), (-1.05, .02), (-1.34, -.06), (-1.42, .10)], .11, .06), grain)] + [('r%d' % i, '#cf9b35', 'metal2', stud(a, .14, .11, .048)) for i, a in enumerate((-.60, -.88, -1.16))], 40, 24, 24)

def item_hatchet():
    h = poly([(.56, .13), (.96, .13), (.98, -.14), (1.10, -.44), (1.22, -.72), (.88, -.80), (.52, -.76), (.60, -.44), (.58, -.14)], .13, .03, .9); e = lambda p: -p[1] - .58 + .06 * ((p[0] - .86) / .35) ** 2
    haft = lambda p: smax(oval(p[1] + .07 * np.sin((p[0] + .3) * 1.9), p[2], .115 + .035 * smooth(-p[0], .9, 1.25), .085, 2.4), np.abs(p[0] + .13) - 1.22, .05) * .95
    return posed([('haft', WOOD, 'wood', haft, grain), ('head', '#a3a7a8', 'metal', lambda p: smax(h(p), e(p), .005)), ('edge', '#e2e5e2', 'metal', lambda p: smax(h(p), -e(p), .005)), ('poll', '#8b9092', 'metal', slab(.58, .96, .06, .24, .13, .04)), ('wedge', '#7a4a22', 'wood', slab(1.02, 1.12, -.035, .035, .05, .01))], 48, 22, 24)

def item_golf():
    return posed([('shaft', '#d0d2cd', 'metal', lambda p: rod(p, (-1.10, .02, 0), (1.0, .02, 0), .045, .060)), ('ferr', '#3b3e42', 'paint', tube(-1.02, -.84, .02, 0, .075, .02)), ('head', '#a9adac', 'metal', lambda p: smax(poly([(-1.02, .10), (-1.02, -.08), (-1.18, -.20), (-1.20, -.70), (-1.38, -.80), (-1.60, -.66), (-1.52, -.10), (-1.30, .10)], .095, .04)(p), -smax(np.abs(((p[0] + 5) % .085) - .0425) - .014, np.maximum(.075 - p[2], p[1] + .20), .005), .006)), ('grip', '#33363e', 'leather', lambda p: rod(p, (.62, .02, 0), (1.38, .02, 0), .085, .105) + .010 * np.abs(np.sin(p[0] * 20 + p[1] * 6)))], 46, 22, 24)

# ---- the rest
def item_belt():
    C, L = '#3d3733', '#c9742e'; w = lambda p, o=0.: smax(np.abs(oval(p[0], p[2], 1.12, .92, 2.3)) - .055 - o, np.abs(p[1]) - .46 - .06 * smooth(-p[2], -.2, .8), .04)
    st = lambda P, c: np.where(((np.abs(np.abs(P[1]) - .36) < .020) & (np.sin((P[0] + P[2]) * 48) > -.35))[:, None], lin(L), np.where((np.abs(np.abs(P[1]) - .12) < .012)[:, None], c * .6, c))
    pst = lambda P, c: np.where(((np.abs(np.maximum(np.abs(P[0]) / 1.32, np.abs(P[1])) - .275) < .018) & (np.sin((P[0] + P[1]) * 48) > -.35))[:, None], lin(L), c)
    q = [('band', C, 'cloth', w, st), ('pad', '#55504b', 'cloth', lambda p: box((p[0], p[1], p[2] + .13 * p[0] ** 2), (0, 0, .99), (.44, .35, .06), .05), pst)]
    for s in B: q += [('tab%d' % s, '#55504b', 'cloth', (lambda s: lambda p: smax(smax(w(p, .035), np.abs(p[1]) - .17, .03), np.maximum(np.abs(s * p[0] - .70) - .20, -p[2]), .03))(s)), ('sl%d' % s, '#b9bcba', 'metal', (lambda s: lambda p: smax(smax(w(p, .06), np.abs(p[1]) - .21, .02), np.maximum(np.abs(s * p[0] - .86) - .045, -p[2]), .02))(s))] + [('rb%d%d' % (s, j), '#2f2a27', 'cloth', (lambda s, z: lambda p: smax(smax(w(p, .03), np.abs(p[2] - z) - .05, .02), .4 - s * p[0], .02))(s, z)) for j, z in enumerate((.10, -.28))]
    return q

def item_charm():
    G = '#cf9b35'
    def chain(p): a, b, c = p; t = np.arctan2(a * 1.25, -(b - .62) * .92 + 1e-6); r = np.hypot(a * 1.25, (b - .62) * .92); R = .92 + .20 * np.exp(-(t / .32) ** 2); u = (t * 8) % 1 - .5; return np.minimum(np.sqrt((r - R) ** 2 + (u * .12) ** 2 + c * c) - .050, np.sqrt((r - R) ** 2 + c * c) - .020) * .72
    def shoe(p): x, y, z = p[0] + .17, p[1] + .98, p[2]; r = np.hypot(x, y * .88); d = smax(np.abs(r - .27) - .085, np.abs(z) - .06, .03); return smax(d, -smax(np.abs(x) - .13, y + .02, .03), .03)
    holes = lambda P, c: (lambda x, y: np.where(((np.abs(np.hypot(x, y * .88) - .275) < .032) & (np.abs(((np.arctan2(x, y) / .55) + .5) % 1 - .5) < .10) & (P[2] > .03))[:, None], lin('#5b4216'), c))(P[0] + .17, P[1] + .98)
    leaf = lambda a: (lambda p: (lambda u, v, w: smin(smin(ell((u, v, w), (-.062, .175, 0), (.080, .092, .045)), ell((u, v, w), (.062, .175, 0), (.080, .092, .045)), .006), ell((u, v, w), (0, .095, 0), (.075, .10, .045)), .03))(p[0] * np.cos(a) - p[1] * np.sin(a), p[0] * np.sin(a) + p[1] * np.cos(a), p[2]))
    clov = lambda p: (lambda q: smin(smin(leaf(.78)(q), leaf(.78 + 1.571)(q), .006), smin(leaf(.78 + 3.142)(q), leaf(.78 + 4.712)(q), .006), .006))((p[0] - .36, p[1] + .93, p[2] - .05))
    big = lambda f: (lambda p: f((p[0] / F(1.35), (p[1] + .62) / F(1.35) - .62, p[2] / F(1.35))) * 1.35)
    bigc = lambda c: (lambda P, k: c((P[0] / 1.35, (P[1] + .62) / 1.35 - .62, P[2] / 1.35), k))
    return posed([('chain', G, 'metal2', chain), ('ring', G, 'metal2', lambda p: np.sqrt((np.hypot(p[0], p[1] + .50) - .085) ** 2 + p[2] ** 2) - .030), ('lk', G, 'metal2', lambda p: np.minimum(rod(p, (-.05, -.57, 0), (-.16, -.68, 0), .028), rod(p, (.05, -.57, 0), (.32, -.74, .03), .026))), ('shoe', G, 'metal2', big(shoe), bigc(holes)), ('clov', '#4f9a3c', 'paint', big(clov)), ('stem', '#3c7a2e', 'paint', big(lambda p: rod(p, (.36, -.95, .05), (.44, -1.30, .05), .026))), ('dot', '#8cc562', 'paint', big(lambda p: ell(p, (.36, -.93, .075), (.035, .035, .02))))], -4, 24, 22)

def item_gloves():
    D, L, R = '#50555b', '#686e75', '#c0352b'; out = []
    def glove(m):   # lying with the back of the hand up: a runs to the fingers, b to the thumb side (m turns it into the other hand)
        fy = (-.27, -.09, .09, .27); fl = (.54, .68, .72, .62); q = []
        palm = lambda p: smin(box((p[0], p[1] * (1 + .16 * smooth(-p[0], -.1, .5)), p[2]), (-.09, 0, 0), (.42, .39, .18), .15), ell(p, (.18, 0, .02), (.18, .37, .15)), .08)
        def hand(p):
            p = (p[0], p[1] * m, p[2]); d = palm(p)
            return smin(d, smax(rod(p, (-.18, .28, 0), (.22, .60, .02), .15, .12), p[0] * .78 + p[1] * .62 - .43, .02), .07)
        q.append(('hand', D, 'leather', hand)); q.append(('back', L, 'leather', lambda p: smax(palm((p[0], p[1] * m, p[2])) - .022, smax(np.sqrt((p[0] + .10) ** 2 + (p[1] * .92) ** 2) - .27, .02 - p[2], .02), .02)))
        for k, (y, l) in enumerate(zip(fy, fl)):
            q += [('fg%d' % k, D, 'leather', (lambda y, l: lambda p: smax(rod((p[0], p[1] * m, p[2]), (.16, y, .01), (l + .2, y * 1.16, -.03), .108, .098), p[0] - l, .02))(y, l)), ('hem%d' % k, '#33363a', 'cloth', (lambda y, l: lambda p: smax(np.hypot(p[1] * m - y * 1.13, p[2] + .025) - .116, np.abs(p[0] - l + .01) - .032, .015))(y, l)), ('open%d' % k, '#17181a', 'cloth', (lambda y, l: lambda p: smax(np.hypot(p[1] * m - y * 1.13, p[2] + .025) - .082, np.abs(p[0] - l - .015) - .018))(y, l)), ('kn%d' % k, L, 'leather', (lambda y: lambda p: ell(p, (.27, y * m, .125), (.085, .070, .045)))(y))]
        q += [('cuff', R, 'cloth', lambda p: smax(oval(p[1], p[2], .36 + .05 * smooth(-p[0], .45, .9), .215, 2.6), np.abs(p[0] + .66) - .22, .06)), ('strap', '#94281f', 'cloth', lambda p: smax(oval(p[1], p[2], .385, .245, 2.6), np.abs(p[0] + .56) - .085, .03)), ('tab', '#d8d2c2', 'cloth', lambda p: box(p, (-.56, -.14 * m, .245), (.06, .11, .025), .02)), ('in', '#17181a', 'cloth', lambda p: smax(oval(p[1], p[2], .32, .16, 2.6), np.abs(p[0] + .875) - .02))]
        return q
    from item_iso import YAW, ELEV
    a, e = np.radians(YAW), np.radians(ELEV); back = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); rt = np.array([np.cos(a), 0, -np.sin(a)]); up = np.cross(back, rt)
    for n, (m, roll, u, v, w) in enumerate(((1, 112, -.44, .16, -.22), (-1, 74, .40, -.14, .26))):
        o = rt * u + up * v + back * w
        for x in posed(glove(m), roll, 12, 26): out.append((x[0] + str(n), x[1], x[2], (lambda f, o: lambda p: f([p[i] - F(o[i]) for i in range(3)]))(x[3], o)))
    return out

def item_shoes():
    G, L, S_, D = '#93b32c', '#b2cf45', '#ece6d6', '#6d8720'; q = []
    wid = lambda z: .30 + .055 * np.exp(-((z - .45) / .35) ** 2) - .045 * np.exp(-((z + .10) / .28) ** 2)
    out = lambda p, o=0.: (lambda z: smax((np.abs(p[0]) - wid(p[2]) - o) * .9, np.hypot(p[0] * .9, np.maximum(np.abs(p[2]) - .62, 0)) - .33 - o, .06))(0)
    top = lambda z: .34 - .30 * smooth(z, -.20, .72) + .09 * smooth(-z, .55, .95)
    for s, (x, z, an) in ((-1, (-.50, -.20, 6)), (1, (.46, .24, 2))):
        T = lambda f, x=x, z=z, an=an: (lambda g: (g[0], g[1]))(turned((x, 0, z), an, lambda p: f((p[0], p[1], p[2] / 1.28))))
        up = lambda p: smax(smax(out(p, -.03) + .20 * np.clip(p[1] - .05, 0, 1), (p[1] - top(p[2])) * .8, .14), -p[1] - .30, .03)
        mouth = lambda p: smax(oval(p[0], p[2] + .46, .16, .29), -.02 - p[1], .04)
        f = lambda n, c, m, g, col=None: q.append((n + str(s), c, m, T(g)[0]) + ((T(g)[1](col),) if col else ()))
        f('up', G, 'cloth', lambda p: smax(up(p), -mouth(p), .03)); f('in', '#3f4a1c', 'cloth', lambda p: smax(mouth(p) + .01, p[1] - .10, .02)); f('sole', S_, 'paint', lambda p: smax(out(p, .03), np.abs(p[1] + .36 - .05 * smooth(np.abs(p[2]), .6, 1.0)) - .115, .05)); f('trd', '#8f897c', 'cloth', lambda p: smax(out(p, .015), np.abs(p[1] + .50 - .05 * smooth(np.abs(p[2]), .6, 1.0)) - .045, .02) + .014 * smooth(np.sin(p[2] * 34), .2, .8))
        f('toe', D, 'cloth', lambda p: smax(up(p) - .022, .62 - p[2] + .20 * np.maximum(p[1], 0), .03)); f('heel', D, 'cloth', lambda p: smax(up(p) - .022, p[2] + .74, .03)); f('side', L, 'cloth', lambda p: smax(smax(up(p) - .020, np.abs((p[2] + .02) + (p[1] + .05) * .9) - .075, .02), smax(np.abs(p[1] + .06) - .19, .18 - np.abs(p[0]), .02), .02)); f('sid2', L, 'cloth', lambda p: smax(smax(up(p) - .020, np.abs((p[2] - .20) + (p[1] + .05) * .9) - .045, .02), smax(np.abs(p[1] + .06) - .19, .18 - np.abs(p[0]), .02), .02))
        f('tong', L, 'cloth', lambda p: smax(smax(np.abs(p[0]) - .115, np.abs(p[1] - top(p[2]) - .02) - .035, .02), np.abs(p[2] - .13) - .36, .03) * .8)
        for j in range(4): z0 = -.10 + j * .145; f('lc%d' % j, '#f2ede0', 'cloth', (lambda z0: lambda p: rod(p, (-.15, float(top(z0)) + .03, z0), (.15, float(top(z0 + .06)) + .03, z0 + .06), .030))(z0))
        for t in B: f('bw%d' % t, '#f2ede0', 'cloth', (lambda t: lambda p: np.sqrt((np.sqrt(((p[0] - t * .13) / 1.3) ** 2 + (p[2] + .12 - t * .02) ** 2) - .07) ** 2 + (p[1] - float(top(-.12)) - .07 + .25 * (p[0] - 0) * t * .6) ** 2) - .024)(t))
    return q
