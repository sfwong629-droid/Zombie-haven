"""tools/art/iso_weapons.py: the weapons for tools/art/item_iso.py, shaped and coloured after the reworked models people carry.
Each is built lying flat: a runs along it to the business end, b is its top, c is the side facing you. posed() then tips it so its top and its front end show."""
import numpy as np
from item_iso import F, YAW, ELEV, lin, smooth, smax, smin, ell, box, rod, oval

def posed(parts, roll=42, yaw=26, tip=24, size=1.):
    a, e = np.radians(YAW), np.radians(ELEV); back = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); rt = np.array([np.cos(a), 0, -np.sin(a)]); up = np.cross(back, rt); y, t, r = np.radians([yaw, tip, roll])
    Ry = np.array([[np.cos(y), 0, -np.sin(y)], [0, 1, 0], [np.sin(y), 0, np.cos(y)]]); Rx = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]); Rz = np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]])
    M = (np.stack([rt, up, back], 1) @ Rz @ Rx @ Ry).T.astype(F)   # rows: where a, b, c point in the world
    loc = lambda p: [sum(p[i] * M[j, i] for i in range(3)) / F(size) for j in range(3)]
    return [(q[0], q[1], q[2], (lambda f: lambda p: f(loc(p)) * F(size))(q[3])) + (((lambda f: lambda P, c: f(loc(P), c))(q[4]),) if len(q) > 4 else ()) for q in parts]

WOOD, WALNUT, STEEL, DARK, BLACK, LIGHT = '#b8763a', '#96542a', '#8c9296', '#565b60', '#3b3e42', '#b9bcba'
def grain(P, c, k=1.):   # long grain lines with a few knots
    a, b, z = P; q = b * 1.0 + z * .8 + .05 * np.sin(a * 3 + b * 4) + .025 * np.sin(a * 9 + 2); v = np.sin(q * 46 * k) * .6 + np.sin(q * 91 * k + a * 3) * .4; m = smooth(v, .45, .75) * smooth(np.sin(a * 5 + np.floor(q * 9) * 2.1), -.5, .1); return c * (1 - .30 * m)[:, None] * (1 + .06 * np.sin(q * 17 * k))[:, None]
def tube(a0, a1, b, c, r, k=.02, r2=None, hole=0.):   # a round bar along the weapon with square ends
    def f(p):
        t = np.clip((p[0] - a0) / (a1 - a0), 0, 1); R = r + ((r if r2 is None else r2) - r) * t; q = np.sqrt((p[1] - b) ** 2 + (p[2] - c) ** 2); d = smax(q - R, np.abs(p[0] - (a0 + a1) / 2) - (a1 - a0) / 2, k)
        return smax(d, -np.maximum(q - hole, a1 - .12 - p[0]), .01) if hole else d
    return f
slab = lambda a0, a1, b0, b1, h, r=.03, c=0.: (lambda p: box(p, ((a0 + a1) / 2, (b0 + b1) / 2, c), ((a1 - a0) / 2, (b1 - b0) / 2, h), r))
def poly(pts, h, k=.03, bevel=0.):   # a flat outline given thickness h (a list of a, b), round the way of the clock or not
    P = np.array(pts, float)
    def f(p):
        a, b, c = p; d = np.full(a.shape, 1e9, F); s = np.ones(a.shape, F); n = len(P)
        for i in range(n):
            j = i - 1; ex, ey = P[j] - P[i]; wx, wy = a - P[i][0], b - P[i][1]; t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2); c1, c2, c3 = b >= P[i][1], b < P[j][1], ex * wy > ey * wx; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
        d = np.sqrt(d) * s; return smax(d, np.abs(c) - h, k) if not bevel else smax(smax(d, np.abs(c) - h, k), np.abs(c) * .9 + d * bevel - .012, .01)
    return f
def guard(a, b, r=.12, w=.028, h=.05): return lambda p: (lambda d: np.sqrt(d * d + np.maximum(np.abs(p[2]) - h, 0) ** 2) - w)(smax(np.abs(np.sqrt((p[0] - a) ** 2 + ((p[1] - b) * 1.1) ** 2) - r), p[1] - b - .06, .02))
trigger = lambda a, b: (lambda p: rod(p, (a, b, 0), (a + .035, b - .12, 0), .028))
stud = lambda a, b, c, r: (lambda p: ell(p, (a, b, c), (r, r, r * .7)))
def spike(o, d, L, r): e = [o[i] + d[i] * L for i in range(3)]; return lambda p: rod(p, o, e, r, .008) * .8
def club(prof): A, R = [np.array(v, float) for v in zip(*prof)]; return lambda p: smax((np.sqrt(p[1] ** 2 + p[2] ** 2) - np.interp(p[0], A, R).astype(F)) * .9, np.abs(p[0] - (A[0] + A[-1]) / 2) - (A[-1] - A[0]) / 2, .06)

def item_nailbat():
    prof = [(-1.25, .115), (-.35, .15), (.2, .235), (.7, .30), (1.0, .29), (1.16, .22), (1.25, .08)]; bat = club(prof); saw = lambda p: -.42 + .07 * np.abs(((np.arctan2(p[1], p[2]) * 1.6) % 1) * 2 - 1)
    q = [('bat', WOOD, 'wood', lambda p: smax(bat(p), saw(p) - p[0], .01), grain), ('grip', '#e3d3ab', 'wood', lambda p: smax(bat(p) + .012, p[0] - saw(p) - .02, .01), lambda P, c: 1 - (1 - grain(P, c)) * .9), ('knob', '#e3d3ab', 'wood', lambda p: ell(p, (-1.27, 0, 0), (.12, .19, .19)))]
    for i, (a, an) in enumerate(((.10, 95), (.45, 80), (.80, 98), (.25, -85), (.62, -95), (.95, -70), (.32, 25), (.68, 5), (1.0, 40), (.55, 48))):
        r = float(np.interp(a, *zip(*prof))); d = (0, np.sin(np.radians(an)), np.cos(np.radians(an))); o = (a, d[1] * (r - .05), d[2] * (r - .05)); e = [o[j] + d[j] * .34 for j in range(3)]; h = [o[j] + d[j] * .35 for j in range(3)]; q += [('n%d' % i, LIGHT, 'metal', (lambda o, e: lambda p: rod(p, o, e, .026))(o, e)), ('h%d' % i, LIGHT, 'metal', (lambda h, d: lambda p: (lambda u: smax(np.sqrt(np.maximum(sum((p[j] - h[j]) ** 2 for j in range(3)) - u * u, 0)) - .062, np.abs(u) - .016, .01))(sum((p[j] - h[j]) * d[j] for j in range(3))))(h, d))]
    return posed(q, 48, 22)

def item_spear():
    q = [('pole', WOOD, 'wood', tube(-1.35, .50, 0, 0, .085, .04), grain), ('head', '#b4b8b6', 'metal', poly([(.55, .07), (.80, .30), (1.45, 0), (.80, -.30), (.55, -.07)], .085, .02, .40)), ('wrap', '#dccba2', 'cloth', lambda p: tube(.32, .72, 0, 0, .135, .05, .115)(p) - .012 * np.abs(np.sin(p[0] * 38)))]
    return posed(q, 46, 20, 24)

def item_axe():
    head = poly([(.46, .10), (.48, .24), (.62, .88), (.76, .80), (.94, .24), (.98, -.16), (1.08, -.40), (1.32, -.60), (1.18, -.78), (.90, -.88), (.62, -.89), (.30, -.82), (.02, -.68), (.28, -.42), (.44, -.14)], .135, .03, 1.3); edge = lambda p: -p[1] - .60 + .13 * ((p[0] - .66) / .55) ** 2
    q = [('haft', '#dba32e', 'paint', lambda p: smax(oval(p[1], p[2], .12, .095, 2.4), np.abs(p[0] + .10) - 1.25, .05)), ('knob', '#c98f22', 'paint', lambda p: ell(p, (-1.33, 0, 0), (.15, .17, .15))), ('head', '#cb3b2a', 'paint', lambda p: smax(head(p), edge(p), .005)), ('edge', '#cfd2ce', 'metal', lambda p: smax(head(p), -edge(p), .005)), ('eye', '#a52f22', 'paint', slab(.50, .92, -.16, .16, .165, .05)), ('pin', LIGHT, 'metal', stud(.71, 0, .17, .055))]
    return posed(q, 48, 22, 24)

def item_sledge():
    q = [('haft', WOOD, 'wood', lambda p: smax(oval(p[1], p[2], .105, .09, 2.3), np.abs(p[0] + .15) - 1.15, .04), grain), ('grip', BLACK, 'leather', lambda p: smax(oval(p[1], p[2], .14, .125, 2.3) - .012 * np.sin(p[0] * 40), np.abs(p[0] + 1.12) - .27, .05)), ('head', DARK, 'metal', lambda p: smax(slab(.56, 1.12, -.68, .68, .28, .05)(p), (np.abs(p[0] - .84) + np.abs(p[1]) + np.abs(p[2])) * .6 - .66, .02)), ('f1', '#7b8084', 'metal', slab(.60, 1.08, .64, .74, .24, .04)), ('f2', '#7b8084', 'metal', slab(.60, 1.08, -.74, -.64, .24, .04)), ('top', '#8a5128', 'wood', tube(1.05, 1.17, 0, 0, .10))]
    return posed(q, 46, 24, 24)

def item_katana():
    mid = lambda a: .34 * np.clip((a + .35) / 1.7, 0, 1.1) ** 2
    def blade(p): a, b, c = p; w = .115 * (1 - .15 * np.clip(a, 0, 1.3)) ; v = b - mid(a); d = smax(np.abs(v) - w, np.abs(c) - .045, .01); d = smax(d, np.abs(c) * .9 + np.maximum(-v, 0) * .36 - .042, .01); return smax(smax(d, (a - 1.28) * .7 + (w - v) * .62 - .02, .01), -.36 - a, .01) * .85
    edge = lambda P, c: np.where((P[1] - mid(P[0]) < -.035 + .012 * np.sin(P[0] * 26))[:, None], lin('#eceee9'), c)
    def dia(P, c): u = np.abs(((P[0] + 1.27) / .17) % 1 - .5) * .17 + np.abs(P[1]) * .8; return np.where(((u < .072) & (P[2] > .03))[:, None], lin('#e0d2ae'), c)
    q = [('blade', '#a9aeb0', 'metal', blade, edge), ('collar', '#c79a3e', 'metal2', slab(-.42, -.29, -.12, .13, .06, .02)), ('guard', BLACK, 'metal', lambda p: smax(oval(p[1], p[2], .27, .21, 2.4), np.abs(p[0] + .43) - .04, .03)), ('grip', '#2f323d', 'cloth', lambda p: smax(oval(p[1], p[2], .125, .095, 2.6) + .008 * np.abs(np.sin(p[0] * 18.5)), np.abs(p[0] + .88) - .43, .03), dia), ('cap', BLACK, 'metal', lambda p: smax(oval(p[1], p[2], .14, .11, 2.6), np.abs(p[0] + 1.33) - .06, .04))]
    return posed(q, 50, 18, 20)

def item_shovel():
    def scoop(p): a, b, c = p; bow = .16 * (b / .4) ** 2 - .04; w = .40 * np.sqrt(np.clip(1 - np.clip((a - .72) / .74, 0, 1) ** 2.2, 0, 1)); return smax(smax(np.abs(c - bow) - .030, np.abs(b) - w, .02), np.maximum(.52 - a, a - 1.44), .02) * .62
    q = [('pole', WOOD, 'wood', tube(-1.12, .40, 0, 0, .085, .04), grain), ('scoop', '#a3a7a4', 'metal', scoop), ('sock', '#8d9290', 'metal', lambda p: smin(tube(.18, .56, 0, 0, .125, .04)(p), rod(p, (.5, 0, -.0), (.96, 0, -.03), .11, .03), .05)), ('rv', LIGHT, 'metal', stud(.36, 0, .12, .04)), ('bar', BLACK, 'paint', lambda p: rod(p, (-1.32, -.30, 0), (-1.32, .30, 0), .085)), ('y', BLACK, 'paint', lambda p: smin(rod(p, (-1.05, 0, 0), (-1.30, .22, 0), .065), rod(p, (-1.05, 0, 0), (-1.30, -.22, 0), .065), .03))]
    return posed(q, 46, 16, 26)

def item_roadsign():
    from PIL import Image, ImageDraw
    G = {'S': [(1, 1, 0, 1), (0, 1, 0, .5), (0, .5, 1, .5), (1, .5, 1, 0), (1, 0, 0, 0)], 'T': [(0, 1, 1, 1), (.5, 1, .5, 0)], 'O': [(0, 0, 1, 0), (1, 0, 1, 1), (1, 1, 0, 1), (0, 1, 0, 0)], 'P': [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5)]}
    r8 = lambda x, y: np.maximum(np.maximum(np.abs(x), np.abs(y)), (np.abs(x) + np.abs(y)) * .7071)
    ca, sa = np.cos(np.radians(46)), np.sin(np.radians(46)); A0 = .72   # the word reads level although the pole leans
    uv = lambda p: ((p[0] - A0) * ca - p[1] * sa, (p[0] - A0) * sa + p[1] * ca)
    def face(P, c):
        x, y = uv(P); r = r8(x, y); c = np.where((r > .555)[:, None], lin('#efe9da'), c); d = np.full(x.shape, 9., F)
        for i, ch in enumerate('STOP'):
            x0 = -.43 + i * .235
            for (a, b, e, f) in G[ch]: ax, ay, ex, ey = x0 + a * .155, -.155 + b * .31, (e - a) * .155, (f - b) * .31; t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, np.hypot(x - ax - ex * t, y - ay - ey * t))
        return np.where(((d < .036) & (P[2] > .1))[:, None], lin('#f3eee0'), np.where((r > .635)[:, None], lin('#a8abaa'), c))
    def plate(p): x, y = uv(p); return smax(r8(x, y) - .68, np.abs(p[2] - .12) - .04, .015)
    q = [('pole', '#a7aaa8', 'metal', lambda p: smax(slab(-1.45, 1.1, -.085, .085, .055, .03)(p), -smax(np.sqrt((((p[0] + 5) % .24) - .12) ** 2 + p[1] ** 2) - .034, -.02 - p[2]), .005)), ('plate', '#c0352a', 'paint', plate, face)] + [('b%d' % i, '#d5d6d2', 'metal', stud(A0 + (i - .5) * .92 * sa, (i - .5) * .92 * ca, .17, .04)) for i in (0, 1)]
    return posed(q, 46, 14, 20)

def item_spiked():
    prof = [(-1.25, .12), (-.5, .16), (.2, .32), (.75, .42), (1.0, .40), (1.18, .27), (1.25, .10)]; bat = club(prof)
    q = [('club', '#a9682f', 'wood', lambda p: bat(p) + .012 * np.sin(np.arctan2(p[1], p[2]) * 5 + p[0] * 2), lambda P, c: grain(P, c, .7)), ('grip', '#5b3a26', 'leather', lambda p: smax(bat(p) - .035 + .012 * np.abs(np.sin(p[0] * 17 + p[1] * 4)), np.maximum(p[0] + .62, -1.28 - p[0]), .04)), ('band', '#a7abaa', 'metal', lambda p: smax(smax(bat(p) - .035, -bat(p) - .05), np.abs(p[0] - .20) - .13, .02))] + [('r%d' % i, '#d5d6d2', 'metal', (lambda n: lambda p: ell(p, (.20, .355 * np.sin(n), .355 * np.cos(n)), (.05, .05, .05)))(np.radians(an))) for i, an in enumerate((-60, -10, 40, 90))]
    for i, (a, an) in enumerate(((.52, 92), (.86, 78), (.55, -88), (.90, -75), (.55, 38), (.62, -22), (.95, 22), (1.08, 110), (.98, -28))):
        r = float(np.interp(a, *zip(*prof))) - .06; n = np.radians(an); q.append(('s%d' % i, '#c3c6c3', 'metal', spike((a, r * np.sin(n), r * np.cos(n)), (.12, np.sin(n), np.cos(n)), .40, .092)))
    return posed(q, 46, 22, 24)

def pistol(frame, dark, gripc, gmat, sight, big):
    L = 1.18 if big else .98; R = .135 if big else .115; cyl = lambda p: (lambda r, t: smax(smax(r - .25, np.abs(p[0] + .12) - .235, .04), .055 - np.sqrt((r * np.cos((t % (np.pi / 3)) - np.pi / 6) - .275) ** 2 + (r * np.sin((t % (np.pi / 3)) - np.pi / 6)) ** 2) - np.maximum(-.06 - p[0], 0) * .0, .02))(np.sqrt((p[1] - .16) ** 2 + p[2] ** 2) + 1e-6, np.arctan2(p[1] - .16, p[2]) + 10 * np.pi)
    grip = poly([(-.42, .02), (-.80, .05), (-.86, -.22), (-1.06, -.86), (-.98, -.98), (-.60, -.98), (-.52, -.86), (-.44, -.35), (-.36, -.12)], .13, .08)
    q = [('grip', gripc, gmat, (lambda p: grip(p) + .016 * smooth(np.sin(p[1] * 30 + p[0] * 8), .4, .8)) if gmat != 'wood' else grip) + ((lambda P, c: grain(P[1::-1] + [P[2]], c, .8),) if gmat == 'wood' else ()), ('frame', frame, 'metal', poly([(-.80, .06), (-.72, .40), (-.42, .50), (.24, .50), (.24, -.14), (-.38, -.14), (-.46, -.02), (-.62, -.06)], .115, .04)), ('hammer', dark, 'metal', poly([(-.66, .30), (-.90, .56), (-.98, .50), (-.92, .44), (-.74, .20)], .05, .03)), ('cyl', dark, 'metal', cyl), ('barrel', frame, 'metal', tube(.10, L, .27, 0, R, .03, hole=.065)), ('rib', frame, 'metal', slab(.10, L - .03, .36, .47 if big else .44, .055, .02)), ('under', frame, 'metal', (slab(.10, L - .02, .02, .20, .09, .04) if big else tube(.10, L - .28, .10, 0, .065, .03))), ('sight', sight, 'paint', poly([(L - .26, .42), (L - .10, .60), (L - .03, .60), (L - .03, .42)], .038, .02)), ('guard', frame, 'metal', guard(-.14, -.22, .19, .035, .04)), ('trig', dark, 'metal', trigger(-.16, -.14)), ('sc', '#cfd0cb', 'metal', stud(-.52, .18, .115, .04)), ('sc2', '#c79a3e' if big else '#cfd0cb', 'metal2', stud(-.68, -.38, .135, .045))]
    return posed(q, 14, 32, 22)
def item_revolver(): return pistol('#6a6f74', '#4c5054', '#8f5029', 'wood', '#3b3e42', False)
def item_magnum(): return pistol('#b9bcb9', '#9da1a0', '#3a3e4a', 'leather', '#c23a28', True)

def item_smg():
    q = [('barrel', '#75797d', 'metal', tube(.6, 1.32, .14, 0, .085, .02, hole=.05)), ('nut', DARK, 'metal', tube(.70, .86, .14, 0, .135, .03)), ('body', '#4d5156', 'metal', slab(-.75, .74, -.06, .34, .17, .05)), ('top', '#5b6065', 'metal', slab(-.70, .66, .30, .40, .11, .03)), ('port', '#24262a', 'cloth', slab(.02, .36, .10, .24, .185, .02)), ('bolt', '#9a9e9e', 'metal', slab(.06, .20, .12, .22, .195, .015)), ('knob', '#75797d', 'metal', lambda p: smin(ell(p, (.22, .48, 0), (.075, .06, .075)), rod(p, (.22, .36, 0), (.22, .46, 0), .04), .02)), ('s1', '#75797d', 'metal', slab(-.66, -.54, .38, .53, .06, .02)), ('s2', '#75797d', 'metal', slab(.52, .62, .38, .54, .04, .02)), ('grip', '#43474c', 'leather', lambda p: poly([(-.34, .0), (-.04, .0), (-.08, -.76), (-.40, -.72)], .12, .06)(p) + .014 * smooth(np.sin(p[1] * 34), .3, .8)), ('mag', '#5b6065', 'metal', lambda p: poly([(.20, -.0), (.46, .0), (.60, -1.02), (.33, -1.05)], .085, .03)(p) + .012 * smooth(np.sin(p[1] * 26 + 1), .7, .95)), ('well', '#4d5156', 'metal', slab(.14, .50, -.18, .02, .125, .03)), ('guard', '#5b6065', 'metal', guard(.05, -.15, .14, .028, .035)), ('trig', '#9a9e9e', 'metal', trigger(.03, -.08)), ('s3', '#75797d', 'metal', lambda p: np.minimum(rod(p, (-.72, .16, .09), (-1.28, .10, .09), .035), rod(p, (-.72, .16, -.09), (-1.28, .10, -.09), .035))), ('butt', '#43474c', 'leather', lambda p: rod(p, (-1.32, .22, 0), (-1.40, -.36, 0), .085, .10)), ('slot', '#8b9092', 'metal', slab(-.62, -.10, .20, .235, .176, .01))]
    return posed(q, 26, 28, 24)

BUTT = [(-.52, .22), (-.52, -.10), (-.70, -.14), (-1.38, -.44), (-1.44, .02), (-1.10, .13), (-.74, .17)]
def butt(c): S = poly(BUTT, .115, .06); return [('stock', c, 'wood', S, grain), ('pad', BLACK, 'leather', lambda p: smax(poly(BUTT, .125, .05)(p) - .012, p[0] + 1.27 + (p[1] + .2) * .13, .02))]

def item_rifle():
    q = butt(WALNUT) + [('fore', WALNUT, 'wood', lambda p: smin(smax(oval(p[1] - .06, p[2], .13, .115, 2.6), np.abs(p[0] - .12) - .62, .06), rod(p, (-.52, .06, 0), (-.30, .06, 0), .12, .12), .05), grain), ('barrel', '#6a6f74', 'metal', tube(-.1, 1.42, .20, 0, .072, .02, hole=.042)), ('muz', '#4c5054', 'metal', tube(1.22, 1.44, .20, 0, .092, .02, hole=.046)), ('body', DARK, 'metal', slab(-.52, .16, .06, .32, .12, .04)), ('port', '#24262a', 'cloth', slab(-.22, .06, .16, .26, .13, .02)), ('bolt', '#b9bcba', 'metal', lambda p: smin(rod(p, (-.36, .20, .10), (-.44, .10, .32), .03), ell(p, (-.45, .09, .34), (.06, .06, .06)), .02)), ('guard', DARK, 'metal', guard(-.30, -.14, .16, .03, .035)), ('trig', '#9a9e9e', 'metal', trigger(-.32, -.06)), ('scope', '#4c5054', 'metal', tube(-.66, .42, .58, 0, .085, .02)), ('oc', '#4c5054', 'metal', tube(-.82, -.48, .58, 0, .135, .04, .115)), ('ob', '#4c5054', 'metal', tube(.18, .62, .58, 0, .11, .04, .165)), ('lens', '#7fc3dc', 'paint', tube(.60, .632, .58, 0, .135, .01)), ('turret', '#6a6f74', 'metal', lambda p: smin(rod(p, (-.12, .60, 0), (-.12, .74, 0), .06), rod(p, (-.12, .58, 0), (-.12, .58, .15), .055), .02)), ('m1', '#6a6f74', 'metal', slab(-.42, -.32, .28, .60, .07, .02)), ('m2', '#6a6f74', 'metal', slab(.02, .12, .24, .60, .07, .02)), ('r1', '#6a6f74', 'metal', tube(-.43, -.31, .58, 0, .11, .02)), ('r2', '#6a6f74', 'metal', tube(.01, .13, .58, 0, .11, .02))]
    return posed(q, 38, 26, 24)

def item_assault():
    def mag(p): a, b, c = p; q = np.sqrt((a - 1.30) ** 2 + (b + .12) ** 2); d = smax(np.abs(q - 1.05) - .15, np.abs(c) - .085, .03); d = smax(d, np.maximum(b + .02, -b - .92 + (a - .3) * .45), .03); return smax(d, a - .95, .02) + .012 * smooth(np.sin(np.arctan2(b + .12, a - 1.3) * 42), .6, .9)
    q = butt(WALNUT) + [('fore', WALNUT, 'wood', lambda p: smax(oval(p[1] - .10, p[2], .15, .13, 2.8) + .014 * smooth(np.sin(p[0] * 34), .5, .85), np.abs(p[0] - .62) - .27, .05), grain), ('barrel', '#6a6f74', 'metal', tube(.3, 1.44, .12, 0, .058, .02, hole=.03)), ('muz', '#4c5054', 'metal', tube(1.24, 1.46, .12, 0, .082, .02, hole=.036)), ('gas', '#6a6f74', 'metal', tube(.30, 1.02, .27, 0, .055, .02)), ('blk', '#4c5054', 'metal', slab(.94, 1.06, .06, .34, .06, .02)), ('fs', '#4c5054', 'metal', poly([(1.10, .10), (1.13, .46), (1.19, .46), (1.23, .10)], .035, .02)), ('body', DARK, 'metal', slab(-.56, .36, -.05, .24, .13, .03)), ('cover', '#6a6f74', 'metal', lambda p: smax(oval(p[1] - .20, p[2], .155, .125, 2.4), np.abs(p[0] + .16) - .38, .05)), ('rs', '#4c5054', 'metal', slab(.16, .36, .30, .40, .06, .02)), ('port', '#24262a', 'cloth', slab(-.18, .14, .14, .22, .135, .02)), ('bolt', '#b9bcba', 'metal', lambda p: rod(p, (.02, .19, .10), (.02, .19, .24), .035)), ('sel', '#8b9092', 'metal', lambda p: rod(p, (-.36, .10, .14), (-.10, .04, .14), .022)), ('mag', '#4c5054', 'metal', mag), ('grip', '#43474c', 'leather', poly([(-.46, .0), (-.24, .0), (-.36, -.52), (-.60, -.48)], .095, .05)), ('guard', '#6a6f74', 'metal', guard(-.10, -.13, .16, .026, .035)), ('trig', '#9a9e9e', 'metal', trigger(-.14, -.05))]
    return posed(q, 34, 26, 24)

def item_bow():
    from functools import reduce
    pts = [(-1.30, -.52), (-1.20, -.18), (-.86, .20), (-.34, .36), (.34, .36), (.86, .20), (1.20, -.18), (1.30, -.52)]; R = [.045, .06, .075, .085, .085, .075, .06, .045]
    limb = lambda p: reduce(lambda x, y: smin(x, y, .05), [rod(p, (*pts[i], 0), (*pts[i + 1], 0), R[i], R[i + 1]) for i in range(7)])
    Y = -.47; q = [('limb', WOOD, 'wood', limb, lambda P, c: grain([P[1], P[0] * .5 + P[1], P[2]], c, .7)), ('str', '#e8dfc6', 'cloth', lambda p: np.minimum(rod(p, (-1.29, Y, 0), (0, Y, 0), .018), rod(p, (0, Y, 0), (1.29, Y, 0), .018))), ('grip', '#373a45', 'leather', lambda p: smax(np.sqrt((p[1] - .36) ** 2 + p[2] ** 2) - .125 + .012 * np.abs(np.sin(p[0] * 22)), np.abs(p[0]) - .26, .04))] + [('t%d' % i, '#373a45', 'leather', (lambda s: lambda p: rod(p, (s * 1.275, -.42, 0), (s * 1.305, -.54, 0), .065))(s)) for i, s in enumerate((-1, 1))]
    q += [('shaft', '#d9c698', 'wood', lambda p: rod(p, (0, Y - .22, 0), (0, .95, 0), .034)), ('tip', '#b4b8b6', 'metal', lambda p: poly([(-.15, .90), (0, 1.26), (.15, .90), (0, .97)], .05, .015, .4)(p))] + [('f%d' % i, '#c23a28', 'cloth', (lambda s: lambda p: poly([(s * .02, Y - .20), (s * .13, Y - .26), (s * .13, Y - .02), (s * .02, Y + .10)], .014, .01)(p))(s)) for i, s in enumerate((-1, 1))] + [('f3', '#e8dfc6', 'cloth', lambda p: smax(smax(np.abs(p[0]) - .014, np.abs(p[1] - Y + .10) - .13, .01), np.maximum(-p[2], p[2] - .13), .01))]
    return posed(q, -52, 16, 24)

def item_crossbow():
    def prod(p): a, b, c = p; z = np.abs(c); mid = .84 - .42 * np.clip(z / 1.0, 0, 1.2) ** 1.7; w = .085 - .035 * np.clip(z, 0, 1); return smax(smax(np.abs(a - mid) - w * .75, np.abs(b - .10) - w, .03), z - 1.0, .03) * .75
    stock = lambda p: smin(slab(-.55, 1.0, -.06, .15, .105, .05)(p), poly([(-.45, .14), (-.45, -.08), (-.70, -.12), (-1.34, -.36), (-1.38, .10)], .10, .05)(p), .06)
    q = [('stock', WALNUT, 'wood', stock, grain), ('pad', BLACK, 'leather', lambda p: smax(stock(p) - .015, p[0] + 1.24, .02)), ('prod', '#5b6065', 'metal', prod), ('lash', '#373a45', 'leather', slab(.70, .92, -.09, .19, .16, .04)), ('str', '#e8dfc6', 'cloth', lambda p: rod((p[0], p[1], np.abs(p[2])), (-.10, .19, 0), (.43, .12, .96), .017)), ('bolt', '#c9cbc8', 'metal', lambda p: rod(p, (-.10, .205, 0), (1.12, .205, 0), .032)), ('tip', '#c9cbc8', 'metal', lambda p: rod(p, (1.08, .205, 0), (1.34, .205, 0), .075, .006) * .8), ('fl', '#c23a28', 'cloth', lambda p: np.minimum(smax(smax(np.abs(p[2]) - .10, np.abs(p[1] - .21) - .014, .01), np.abs(p[0] - .06) - .12, .01), smax(smax(np.abs(p[2]) - .012, np.abs(p[1] - .26) - .07, .01), np.abs(p[0] - .06) - .12, .01))), ('nut', '#8b9092', 'metal', slab(-.24, -.08, .12, .24, .07, .03)), ('grip', WALNUT, 'wood', poly([(-.50, -.0), (-.28, -.0), (-.38, -.46), (-.62, -.42)], .09, .05), grain), ('guard', '#5b6065', 'metal', guard(-.14, -.13, .15, .026, .035)), ('trig', '#9a9e9e', 'metal', trigger(-.18, -.06)), ('stir', '#5b6065', 'metal', lambda p: smax(np.sqrt((np.sqrt((p[0] - 1.10) ** 2 + p[2] ** 2) - .17) ** 2 + (p[1] - .04) ** 2) - .032, .98 - p[0], .02))]
    return posed(q, 40, 24, 46)

def item_machete():
    B = [(-.42, .13), (.2, .21), (.9, .36), (1.24, .46), (1.36, .20), (1.24, -.06), (.9, -.24), (.4, -.28), (-.1, -.22), (-.42, -.13)]; blade = poly(B, .05, .012, .30); G = poly([(-1.38, .02), (-1.30, .15), (-.90, .16), (-.45, .17), (-.42, -.15), (-.62, -.17), (-.80, -.13), (-1.0, -.17), (-1.18, -.14), (-1.40, -.22), (-1.46, -.08)], .10, .06)
    low = lambda P: np.interp(P[0], [-.42, -.1, .4, .9, 1.24, 1.36], [-.13, -.22, -.28, -.24, -.06, .2]); edge = lambda P, c: np.where(((P[1] - low(P)) < .085 + .01 * np.sin(P[0] * 19))[:, None], lin('#a9aca2'), c)
    q = [('blade', '#6f736b', 'metal', blade, edge), ('grip', '#373a45', 'leather', G)] + [('r%d' % i, '#cfd2ce', 'metal', stud(a, 0, .10, .048)) for i, a in enumerate((-.58, -.88, -1.18))]
    return posed(q, 46, 18, 20)
