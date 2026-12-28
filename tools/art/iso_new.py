"""tools/art/iso_new.py: the 27 Dec items for tools/art/item_iso.py (Riot Shield, Scythe, Fire Extinguisher, Spiked Jacket), shaped and coloured after tools/art/newgear3d.mjs."""
import numpy as np
from item_iso import F, lin, smooth, smax, smin, ell, box, rod, oval
from iso_weapons import posed, tube, grain, stud
import iso_clothes

def item_shield():
    NAVY, W, H = '#2c3f63', .74, 1.30
    bow = lambda x: -.30 * x * x
    def slab(p, w, h, t, z=0., r=.22): x, y, c = p; q = [np.abs(x) - w + r, np.abs(y) - h + r]; d = np.sqrt(np.maximum(q[0], 0) ** 2 + np.maximum(q[1], 0) ** 2) + np.minimum(np.maximum(q[0], q[1]), 0) - r; return smax(d, np.abs(c - bow(x) - z) - t, .02) * .85
    frame = lambda p: smax(slab(p, W, H, .062), -slab(p, W - .10, H - .10, .3, r=.16), .02)
    pane = lambda p: slab(p, W - .06, H - .06, .016)
    band = lambda p: slab((p[0], p[1] - .22, p[2]), W - .06, .19, .045, .01, .03); bar = lambda p: slab((p[0], p[1] - .22, p[2]), .46, .055, .03, .05, .03)
    q = [('frame', NAVY, 'paint', frame), ('pane', '#a4d8ea', 'glass', pane), ('band', NAVY, 'paint', band), ('bar', '#f0ead8', 'paint', bar), ('grip', '#23262c', 'paint', lambda p: rod(p, (0, -.42, -.24), (0, .42, -.24), .055))]
    for i in (-1, 1):
        q += [('post%d' % i, '#3a4350', 'metal', lambda p, i=i: rod(p, (0, i * .42, -.24), (0, i * .42, 0), .05))] + [('rv%d%d' % (i, j), '#c9ced0', 'metal', lambda p, i=i, j=j: ell(p, (i * .69, j * 1.10, bow(.69) + .06), (.042, .042, .035))) for j in (-1, 1)]
    A, B = np.array([-1.18, -1.22, .30]), np.array([.72, .62, .52]); at = lambda t: tuple(A + (B - A) * t)   # the baton, leaning across the front
    q += [('baton', '#2a2d33', 'paint', lambda p: rod(p, at(.0), at(1.), .080, .086)), ('hand', '#4c545f', 'cloth', lambda p: rod(p, at(.02), at(.22), .104)), ('knob', '#2a2d33', 'paint', lambda p: rod(p, at(.27), at(.29), .125)), ('side', '#2a2d33', 'paint', lambda p: rod(p, at(.31), (at(.31)[0] - .28, at(.31)[1] + .30, at(.31)[2] + .02), .066, .072))]
    return q

def item_scythe():
    def blade(p):   # a long hooked blade: thick along its back, thin at the edge
        a, b, c = p; t = np.clip((.30 - b) / 1.45, 0, 1); back = 1.12 - .10 * t - .62 * t * t; w = .34 * (1 - t ** 1.7) + .05 * np.sin(np.pi * t); th = .040 * np.clip((a - back + w) / .22, .22, 1); return smax(smax(np.maximum(a - back, back - w - a) * .72, np.abs(c) - th, .01), np.maximum(b - .20, -1.17 - b), .02) * .72
    def edge(P, c): a, b, _ = P; t = np.clip((.30 - b) / 1.45, 0, 1); back = 1.12 - .10 * t - .62 * t * t; w = .34 * (1 - t ** 1.7) + .05 * np.sin(np.pi * t); return np.where((a < back - w + .075)[:, None], lin('#dfe4e4'), c)
    P = [(-1.42, -.10), (-.80, .02), (-.10, .10), (.55, .08), (1.02, -.02)]
    pole = lambda p: np.minimum.reduce([rod(p, (*P[i], 0), (*P[i + 1], 0), .070) for i in range(4)])
    q = [('pole', '#b8803f', 'wood', pole, grain), ('blade', '#959da3', 'metal', blade, edge), ('sock', '#565d66', 'metal', lambda p: box(p, (1.0, .0, 0), (.13, .13, .11), .04)), ('end', '#565d66', 'metal', lambda p: rod(p, (-1.46, -.108, 0), (-1.34, -.085, 0), .088))]
    for i, (a, b) in enumerate([(-.88, .005), (-.02, .10)]): q += [('g%d' % i, '#33383f', 'cloth', lambda p, a=a, b=b: rod(p, (a - .13, b - .01, 0), (a + .13, b + .01, 0), .092))]
    q += [('r%d' % i, '#cfd4d5', 'metal', stud(a, b, .11, .032)) for i, (a, b) in enumerate([(.95, .05), (1.06, -.05)])]
    return posed(q, 44, 14, 20, .90)

def item_exting():
    RED, BLK = '#cf3a2c', '#2a2d33'; R = .50
    can = lambda p, r, y0, y1, k=.06: smax(np.sqrt(p[0] ** 2 + p[2] ** 2) - r, np.abs(p[1] - (y0 + y1) / 2) - (y1 - y0) / 2, k)
    body = lambda p: smin(can(p, R, -1.15, .52, .10), ell(p, (0, .50, 0), (R, .34, R)), .05)
    def label(P, c):   # a cream band with a flame on it
        x, y, z = P; an = np.arctan2(x, z) - .42; u, v = an * R, y + .28; m = np.abs(y + .28) < .36; c = np.where(m[:, None], lin('#efe6cf'), c); w = np.where(v > -.06, .17 * np.clip(1 - (v + .06) / .34, 0, 1) ** .85, .17 * np.sqrt(np.clip(1 - ((v + .06) / .20) ** 2, 0, 1))); f = (np.abs(u + .055 * np.sin(v * 13)) < w) & (np.abs(v) < .29); return np.where((f & m)[:, None], lin('#e0632c'), c)
    q = [('body', RED, 'paint', body, label), ('foot', BLK, 'paint', lambda p: can(p, .53, -1.22, -1.04, .04)), ('hoop', BLK, 'paint', lambda p: can(p, .525, .16, .24, .02)), ('neck', '#d3a03a', 'metal', lambda p: can(p, .17, .74, 1.02, .03)),
         ('lev', BLK, 'paint', lambda p: rod(p, (-.20, 1.10, 0), (.62, 1.30, .0), .070)), ('grip', BLK, 'paint', lambda p: rod(p, (-.06, 1.00, 0), (.60, .98, 0), .062)), ('pin', '#c9ced0', 'metal', lambda p: np.sqrt((np.sqrt((p[0] + .34) ** 2 + (p[1] - 1.12) ** 2) - .10) ** 2 + p[2] ** 2) - .025), ('gauge', '#efe6cf', 'paint', lambda p: ell(p, (0, .90, .20), (.115, .115, .06)))]
    H = [(-.14, .92, .05), (-.52, 1.02, .16), (-.80, .74, .26), (-.82, .22, .34), (-.78, -.22, .38)]
    q += [('hose', '#30343b', 'cloth', lambda p: np.minimum.reduce([rod(p, H[i], H[i + 1], .070) for i in range(4)])), ('horn', BLK, 'paint', lambda p: rod(p, (-.78, -.28, .38), (-.72, -.86, .42), .095, .195)), ('ring', '#4c545f', 'metal', lambda p: rod(p, (-.782, -.22, .38), (-.776, -.30, .384), .115))]
    return q

def item_thorns():
    dye = {'#45403d': '#7e2b28', '#625b56': '#963a35', '#38332f': '#3a2422'}; q = [(n, dye.get(c, c), m, *r) for n, c, m, *r in iso_clothes.item_biker()]
    for g, (n, c, m, *r) in enumerate(q):
        if n.startswith('glove'): q[g] = (n, '#33302e', m, *r)
    def spike(a, d, L=.34, r=.092): d = np.array(d, float); d /= np.linalg.norm(d); a = np.array(a, float); return lambda p: rod(p, tuple(a), tuple(a + d * L), r, .006)
    S = []
    for i in (-1, 1): S += [((i * 1.10, .74, .05), (i * .55, 1, .1)), ((i * 1.06, .66, .44), (i * .35, .85, .7)), ((i * 1.30, .48, .02), (i, .45, .05)), ((i * 1.26, .30, .26), (i * .9, .15, .5)), ((i * 1.38, -.16, .12), (i, 0, .2)), ((i * 1.42, -.46, .16), (i, -.05, .25))]
    S += [((-.40, .36, .52), (-.15, .15, 1)), ((.46, .36, .50), (.2, .15, 1)), ((-.44, -.10, .56), (-.15, .05, 1)), ((.48, -.12, .54), (.2, .05, 1)), ((-.42, -.52, .56), (-.15, 0, 1)), ((.46, -.54, .54), (.2, 0, 1))]
    return q + [('sp%d' % k, '#c4cacd', 'metal', spike(a, d)) for k, (a, d) in enumerate(S)]

# ---- the second set of 27 Dec: Nail Gun, Harpoon Gun, Air Horn
def item_nailgun():
    YEL, BLK = '#dfa528', '#2a2d33'; from iso_weapons import poly, slab
    q = [('body', YEL, 'paint', slab(-.72, .62, .02, .58, .27, .09)), ('band', BLK, 'paint', slab(-.46, .36, .20, .40, .285, .03)), ('cap', BLK, 'paint', lambda p: rod(p, (-.98, .30, 0), (-.74, .30, 0), .25)), ('nip', '#d3a03a', 'metal', lambda p: rod(p, (-1.22, .30, 0), (-1.0, .30, 0), .065)),
         ('grip', BLK, 'leather', poly([(-.40, .06), (.06, .06), (-.08, -.86), (-.50, -.86)], .15, .06)), ('foot', YEL, 'paint', slab(-.60, .02, -1.02, -.82, .19, .05)), ('trig', '#6a7078', 'metal', lambda p: rod(p, (.16, .02, 0), (.10, -.20, 0), .045)),
         ('nose', '#6a7078', 'metal', poly([(.60, .06), (1.02, .12), (1.06, .42), (.60, .54)], .18, .04)), ('tip', BLK, 'paint', lambda p: rod(p, (1.02, .27, 0), (1.42, .27, 0), .115, .085)), ('nail', '#d8dcdc', 'metal', lambda p: rod(p, (1.40, .27, 0), (1.62, .27, 0), .030, .008)),
         ('mag', '#6a7078', 'metal', poly([(.66, .08), (.96, .12), (.44, -.86), (.16, -.76)], .11, .03))]
    q += [('n%d' % i, '#e0b048', 'metal', (lambda a, b: lambda p: rod(p, (a - .13, b + .03, .10), (a + .13, b - .03, .10), .028))(.70 - i * .095, -.10 - i * .165)) for i in range(5)]
    q += [('s%d' % i, '#cfd4d5', 'metal', lambda p, a=a: ell(p, (a, .48, .27), (.05, .05, .03))) for i, a in enumerate((-.60, .50))]
    return posed(q, 30, 20, 20, .92)

def item_harpoon():
    from iso_weapons import poly, slab; WAL = '#8a5a30'; T = .24
    q = [('stock', WAL, 'wood', poly([(-.44, .16), (-.44, -.14), (-.70, -.20), (-1.40, -.46), (-1.46, .04), (-.74, .14)], .12, .06), grain), ('fore', WAL, 'wood', slab(-.50, .52, -.14, .14, .13, .05), grain), ('tube', '#6a7078', 'metal', lambda p: rod(p, (-.46, T, 0), (.98, T, 0), .135)),
         ('trig', '#4d5156', 'metal', lambda p: np.abs(np.sqrt((p[0] + .16) ** 2 + (p[1] + .20) ** 2) - .12) * .7 + np.abs(p[2]) * .7 - .030), ('drum', '#4d5156', 'metal', lambda p: rod(p, (.62, -.14, -.16), (.62, -.14, .16), .20)),
         ('shaft', '#c9ced0', 'metal', lambda p: rod(p, (.98, T, 0), (1.36, T, 0), .042)), ('head', '#c9ced0', 'metal', poly([(1.24, T), (1.34, T + .22), (1.80, T), (1.34, T - .22)], .05, .012, .35)), ('b1', '#c9ced0', 'metal', poly([(1.30, T + .12), (1.12, T + .27), (1.44, T + .16)], .04, .01)), ('b2', '#c9ced0', 'metal', poly([(1.30, T - .12), (1.12, T - .27), (1.44, T - .16)], .04, .01))]
    q += [('h%d' % i, '#d3a03a', 'metal', lambda p, a=a: rod(p, (a - .035, T, 0), (a + .035, T, 0), .155)) for i, a in enumerate((-.32, .24, .84))]
    q += [('r%d' % i, '#efe4c6', 'cloth', lambda p, z=z: np.sqrt((np.sqrt((p[0] - .62) ** 2 + (p[1] + .14) ** 2) - .22) ** 2 + (p[2] - z) ** 2) - .055) for i, z in enumerate((-.10, 0., .10))]
    return posed(q, 38, 24, 24, .92)

def item_airhorn():
    RED = '#cf3a2c'; can = lambda p, r, a, b, k=.05: smax(np.sqrt(p[0] ** 2 + p[2] ** 2) - r, np.abs(p[1] - (a + b) / 2) - (b - a) / 2, k)
    def cone(p): t = np.clip((p[0] - .10) / 1.05, 0, 1); r = .10 + .40 * t ** 1.6; d = np.sqrt((p[1] - .72) ** 2 + p[2] ** 2); return smax(np.abs(d - r) - .030, np.abs(p[0] - .62) - .52, .02) * .8
    def label(P, c): m = np.abs(P[1] + .55) < .26; c = np.where(m[:, None], lin('#efe6cf'), c); an = np.arctan2(P[0], P[2]) * .44; w = (np.abs(P[1] + .55) < .045) & (np.abs(an + .02) < .20) | ((an > .04) & (an < .22) & (np.abs(P[1] + .55) < (.22 - an) * .8)); return np.where(w[:, None], lin(RED), c)
    return [('can', RED, 'paint', lambda p: can(p, .44, -1.25, .12, .09), label), ('neck', '#c9ced0', 'metal', lambda p: can(p, .20, .08, .40, .03)), ('hoop', '#c9ced0', 'metal', lambda p: can(p, .455, -1.28, -1.18, .03)), ('hub', '#2a2d33', 'paint', lambda p: box(p, (-.02, .66, 0), (.24, .27, .21), .07)), ('btn', RED, 'paint', lambda p: ell(p, (-.06, .97, 0), (.15, .10, .13))),
            ('cone', '#e6ae2c', 'paint', cone), ('lip', '#f2c74e', 'paint', lambda p: np.sqrt((np.sqrt((p[1] - .72) ** 2 + p[2] ** 2) - .50) ** 2 + (p[0] - 1.14) ** 2) - .055), ('in', '#4b2f10', 'cloth', lambda p: smax(np.sqrt((p[1] - .72) ** 2 + p[2] ** 2) - .17, np.abs(p[0] - .55) - .05, .02))]

# ---- 27 Dec, four more pieces of armor, shaped and coloured after tools/art/armor3d.mjs: Bomb Suit, Defib Vest, Sheriff's Coat, Bandolier Vest
def item_bombsuit():
    from iso_clothes import Suit, B; s = Suit(wide=.10, deep=.10, hem=-1.30); C, L, D = '#8f8259', '#b0a378', '#6c6245'
    def tube(p):   # the tall collar: low in front, high behind
        x, y, z = p; d = np.sqrt((x / .74) ** 2 + ((z + .02) / .68) ** 2); r = np.abs(d - 1) * .68 - .060; return smax(r, np.maximum(.62 - y, y - (1.16 - .16 * z)), .06) * .9
    q = [('body', C, 'cloth', s.body(.02)), ('tube', C, 'cloth', tube), ('rim', L, 'cloth', lambda p: smax(tube(p) - .03, (1.08 - .16 * p[2]) - p[1], .03)), ('in', '#3a3526', 'cloth', lambda p: smax(oval(p[0], p[2] + .02, .68, .62), np.abs(p[1] - .74) - .05)),
         ('plate', L, 'cloth', s.plate(0, .12, .50, .36, .20, .14)), ('low', L, 'cloth', s.plate(0, -.92, .36, .26, .16, .12)), ('belt', '#5a3d26', 'leather', s.girdle(-.56, -.40, .11)), ('bk', '#c4cacd', 'metal2', s.plate(0, -.48, .14, .12, .17, .03)), ('bk2', '#5a3d26', 'cloth', s.plate(0, -.48, .07, .05, .19, .02))]
    for i in B: q += [('arm%d' % i, C, 'cloth', s.sleeve(i, .31, .27, k=.02)), ('sh%d' % i, L, 'cloth', s.cap(i, (1.04, .22), (.46, .46, .44), .02, .24)), ('gd%d' % i, L, 'cloth', s.ring(i, .22, .24, .33, .10, 2.6)), ('gl%d' % i, D, 'cloth', s.glove(i, .23)), ('st%d' % i, D, 'cloth', s.plate(i * .40, .66, .08, .14, .14, .03))]
    return q

def item_defib():
    from iso_clothes import B; dye = {'#d8ec1c': '#d23a30', '#c4c7c0': '#f2eee4', '#40414a': '#39415a', '#4c4d57': '#454e6a', '#33343c': '#2c3348'}; q = [(n, dye.get(c, c), m, *r) for n, c, m, *r in iso_clothes.item_hivis()]; Z = .80
    bx = lambda x, y, z, w, h, d, r=.04: lambda p: box(p, (x, y, z), (w, h, d), r)
    q += [('case', '#eeb52a', 'paint', bx(0, .06, Z - .10, .46, .33, .17, .09)), ('scr', '#20403c', 'paint', bx(-.12, .09, Z + .08, .26, .20, .02, .03)), ('btn', '#d8352c', 'paint', lambda p: ell(p, (.30, .16, Z + .08), (.085, .085, .05))), ('b2', '#2a2d33', 'paint', bx(.30, -.02, Z + .08, .075, .022, .03, .01)), ('b3', '#2a2d33', 'paint', bx(.30, -.11, Z + .08, .075, .022, .03, .01)),
          ('h1', '#2a2d33', 'paint', lambda p: rod(p, (-.24, .38, Z - .10), (-.24, .52, Z - .10), .045)), ('h2', '#2a2d33', 'paint', lambda p: rod(p, (.24, .38, Z - .10), (.24, .52, Z - .10), .045)), ('h3', '#2a2d33', 'paint', lambda p: rod(p, (-.24, .52, Z - .10), (.24, .52, Z - .10), .055))]
    W = [(-.35, .08), (-.24, .08), (-.19, .20), (-.12, -.05), (-.06, .08), (.10, .08)]; q += [('w%d' % k, '#7fd35a', 'paint', (lambda a, b: lambda p: rod(p, (*a, Z + .11), (*b, Z + .11), .018))(W[k], W[k + 1])) for k in range(5)]
    for i in B: L = [(i * .40, -.18, Z - .12), (i * .60, -.36, Z - .20), (i * .58, -.62, Z - .16)]; q += [('ld%d%d' % (i, k), '#2a2d33', 'cloth', (lambda a, b: lambda p: rod(p, a, b, .035))(L[k], L[k + 1])) for k in (0, 1)] + [('pad%d' % i, '#f2eee4', 'paint', bx(i * .46, -.76, Z - .16, .17, .19, .05, .05)), ('pv%d' % i, '#d8352c', 'paint', bx(i * .46, -.76, Z - .10, .030, .10, .02, .01)), ('ph%d' % i, '#d8352c', 'paint', bx(i * .46, -.76, Z - .10, .10, .030, .02, .01))]
    return q

def item_sheriff():
    dye = {'#588628': '#965c2d', '#669a32': '#ad6f3a', '#4b7421': '#7a4822', '#2f4a14': '#4a2c14'}; q = [(n, dye.get(c, c), m, *r) for n, c, m, *r in iso_clothes.item_raincoat()]
    from iso_clothes import Suit; s = Suit(flare=.12, hem=-1.38); zf = s.front(.46, .28, .06)
    from iso_weapons import poly; T = [(np.sin(k * np.pi / 5) * r, np.cos(k * np.pi / 5) * r) for k in range(10) for r in ((.31, .14)[k % 2],)]; flat = poly(T, .055, .02)
    star = lambda p: np.minimum(flat((p[0] - .47, p[1] - .22, p[2] - zf - .05 + .12 * (p[0] - .47))), np.minimum.reduce([ell((p[0] - .47 - x, p[1] - .22 - y, p[2] - zf - .05 + .12 * (p[0] - .47)), (0, 0, 0), (.05, .05, .06)) for x, y in T[::2]]))
    q = [e for e in q if not e[0].startswith('b2')] + [('belt', '#33271f', 'leather', s.girdle(-.50, -.32, .07)), ('bk', '#e8b53a', 'metal', s.plate(0, -.41, .17, .15, .13, .03)), ('bk2', '#33271f', 'leather', s.plate(0, -.41, .09, .07, .155, .02)), ('star', '#f0bd3c', 'metal', star)]
    return q

def item_bandolier():
    dye = {'#2f3d58': '#a9854c', '#38486a': '#ba9760', '#22304a': '#6d5230', '#263350': '#94733f', '#7d7872': '#7f3d32', '#6d6863': '#6c3229'}; q = [(n, dye.get(c, c), m, *r) for n, c, m, *r in iso_clothes.item_kevlar()]
    from iso_clothes import Suit; s = Suit()
    for g, k in enumerate((1, -1)):
        a, b = np.array([-.62 * k, .70]), np.array([.60 * k, -.66]); u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]]) * k; off = .19 + .08 * g
        q.append(('belt%d' % g, '#5a3d26', 'leather', (lambda a, v, off: lambda p: smax(smax(smax(smax(s.tor(p, off), -s.tor(p, .02)), s.slope(p) - off, .03), np.abs((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) - .155, .02), np.maximum(-p[2], -.80 - p[1]), .02))(a, v, off)))
        for j in range(9):
            c = a + (b - a) * (.10 + j * .098); z = s.front(c[0], min(c[1], .5), off + .01); m, e = c - v * .17, c + v * .17; n = c - v * .05
            q += [('br%d%d' % (g, j), '#dca63c', 'metal', (lambda m, n, z: lambda p: rod(p, (*m, z), (*n, z), .062))(m, n, z)), ('sh%d%d' % (g, j), '#b8322a', 'cloth', (lambda n, e, z: lambda p: rod(p, (*n, z), (*e, z), .056))(n, e, z))]
    return q

def item_chainsaw():
    from iso_weapons import poly, slab; ORG, BLK, Y = '#df651f', '#2a2d33', -.02
    q = [('body', ORG, 'paint', slab(-1.02, .10, -.40, .42, .40, .14)), ('cap', BLK, 'paint', slab(-.86, -.10, .34, .60, .26, .08)), ('side', '#4a515b', 'metal', lambda p: rod(p, (-.44, .04, .34), (-.44, .04, .47), .27)), ('hub', '#f0ead8', 'paint', lambda p: rod(p, (-.44, .04, .44), (-.44, .04, .53), .085)),
         ('trig', '#6a7078', 'metal', lambda p: rod(p, (-1.20, .00, 0), (-1.24, -.14, 0), .045)), ('guard', BLK, 'paint', poly([(.06, .30), (.24, .44), (.18, .86), (.06, .86), (.08, .52), (-.04, .42)], .36, .05)), ('dog', '#6a7078', 'metal', poly([(.08, -.34), (.34, -.26), (.14, -.18), (.34, -.10), (.08, -.02)], .12, .02))]
    H = [(-1.00, .30), (-1.30, .20), (-1.48, -.04), (-1.42, -.32), (-1.20, -.42), (-.98, -.34)]; q += [('h%d' % i, BLK, 'leather', (lambda a, b: lambda p: rod(p, (*a, 0), (*b, 0), .085))(H[i], H[i + 1])) for i in range(5)]
    L = [(-.22, -.24, .46), (-.28, .46, .50), (-.34, .84, .36), (-.36, .92, 0), (-.34, .84, -.36), (-.28, .46, -.50)]; q += [('l%d' % i, '#33383f', 'leather', (lambda a, b: lambda p: rod(p, a, b, .070))(L[i], L[i + 1])) for i in range(5)]
    bar = lambda w, h: lambda p: smax(np.sqrt(np.maximum(np.abs(p[0] - .74) - .70, 0) ** 2 + (p[1] - Y) ** 2) - w, np.abs(p[2]) - h, .012)
    q += [('chain', '#4a515b', 'metal', bar(.245, .045)), ('bar', '#c3c9cb', 'metal', bar(.180, .062))]
    for i in range(11):
        x = .16 + i * .125
        for s in (1, -1): q.append(('t%d%d' % (i, s), '#e3e6e6', 'metal', poly([(x - .045, Y + s * .22), (x + .045, Y + s * .22), (x + .030 * s, Y + s * .325)], .040, .008)))
    for i, a in enumerate((-60, 0, 60)): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); q.append(('e%d' % i, '#e3e6e6', 'metal', (lambda c, s: lambda p: box(p, (1.44 + c * .27, Y + s * .27, 0), (.045, .045, .038), .01))(c, s)))
    q += [('s%d' % i, '#cfd4d5', 'metal', (lambda a, b: lambda p: ell(p, (a, b, .40), (.05, .05, .03)))(a, b)) for i, (a, b) in enumerate([(-.90, .30), (-.90, -.28), (-.02, -.28)])]
    return posed(q, 24, 16, 20, .84)

def item_iceaxe():
    from iso_weapons import poly; RED, BLK = '#cf3a2c', '#2a2d33'
    q = [('shaft', RED, 'paint', lambda p: rod(p, (-1.0, 0, 0), (.96, 0, 0), .082)), ('grip', BLK, 'leather', lambda p: rod(p, (-.98, 0, 0), (-.22, 0, 0), .112)), ('spike', '#c9ced0', 'metal', lambda p: rod(p, (-1.06, 0, 0), (-1.50, 0, 0), .085, .012)), ('sock', '#6a7078', 'metal', lambda p: box(p, (1.02, 0, 0), (.17, .16, .13), .05)),
         ('pick', '#c3c9cb', 'metal', poly([(1.14, -.10), (1.09, -.48), (.92, -.84), (.60, -1.16), (.76, -.84), (.82, -.70), (.77, -.64), (.88, -.54), (.83, -.46), (.92, -.36), (.88, -.10)], .055, .015, .25)), ('neck', '#c3c9cb', 'metal', poly([(.90, .10), (1.14, .10), (1.20, .60), (.86, .60)], .065, .02)), ('adze', '#d5dadb', 'metal', poly([(.78, .56), (1.27, .56), (1.31, .68), (.74, .68)], .22, .03)), ('riv', '#e8ecec', 'metal', lambda p: ell(p, (1.02, 0, .13), (.055, .055, .035)))]
    q += [('r%d' % i, '#33383f', 'leather', (lambda a: lambda p: rod(p, (a - .02, 0, 0), (a + .02, 0, 0), .128))(a)) for i, a in enumerate((-.86, -.70, -.54, -.38))] + [('y%d' % i, '#e2ad33', 'paint', (lambda a: lambda p: rod(p, (a - .05, 0, 0), (a + .05, 0, 0), .092))(a)) for i, a in enumerate((.20, .50))]
    return posed(q, 46, 16, 20, .92)

def item_pitchfork():
    q = [('pole', '#b8803f', 'wood', lambda p: rod(p, (-1.70, 0, 0), (.62, 0, 0), .072), grain), ('end', '#565d66', 'metal', lambda p: rod(p, (-1.74, 0, 0), (-1.58, 0, 0), .098)), ('sock', '#6a7078', 'metal', lambda p: rod(p, (.42, 0, 0), (.84, 0, 0), .105, .072))]
    for i, y in enumerate((-.48, -.16, .16, .48)):
        P = [(.80, y * .15, 0), (.92, y * .82, .02), (1.10, y, .06), (1.45, y * 1.03, .09), (1.86, y * .98, .02)]
        q.append(('t%d' % i, '#b9c0c3', 'metal', (lambda P: lambda p: np.minimum.reduce([rod(p, P[k], P[k + 1], *((.052, .052) if k < 3 else (.052, .010))) for k in range(4)]))(P)))
    return posed(q, 45, 12, 22, .84)

def item_flaregun():
    from iso_weapons import poly, slab; ORG, BLK = '#df651f', '#2a2d33'
    q = [('grip', BLK, 'leather', poly([(-.34, .06), (.20, .06), (.06, -.98), (-.52, -.98)], .16, .07)), ('body', ORG, 'paint', poly([(-.46, .02), (.42, .02), (.56, .14), (.56, .66), (-.38, .66), (-.56, .48)], .23, .07)), ('tube', ORG, 'paint', tube(.46, 1.34, .38, 0, .29, .03, None, .18)), ('mouth', ORG, 'paint', tube(1.10, 1.40, .38, 0, .36, .04, None, .20)),
         ('hole', '#17181b', 'cloth', lambda p: rod(p, (1.10, .38, 0), (1.34, .38, 0), .19)), ('gd', ORG, 'paint', lambda p: np.abs(np.sqrt((p[0] - .30) ** 2 + (p[1] + .12) ** 2) - .22) * .8 + np.abs(p[2]) * .5 - .045), ('trig', '#6a7078', 'metal', lambda p: rod(p, (.26, .02, 0), (.20, -.20, 0), .045)), ('hammer', '#4a515b', 'metal', poly([(-.44, .54), (-.70, .76), (-.60, .86), (-.32, .64)], .08, .02)),
         ('flare', '#cf3a2c', 'paint', lambda p: rod(p, (-.18, .82, 0), (.36, .82, 0), .125)), ('fcap', '#e0b048', 'metal', lambda p: rod(p, (-.30, .82, 0), (-.16, .82, 0), .135)), ('clip', '#4a515b', 'metal', slab(.00, .10, .60, .96, .15, .03))]
    q += [('b%d' % i, BLK, 'paint', tube(a - .05, a + .05, .38, 0, .315, .02)) for i, a in enumerate((.66, .90))] + [('g%d' % i, '#454b55', 'leather', slab(-.36 - i * .035, .08 - i * .035, -.24 - i * .20, -.17 - i * .20, .178, .02)) for i in range(4)] + [('s%d' % i, '#cfd4d5', 'metal', (lambda a, b: lambda p: ell(p, (a, b, .23), (.05, .05, .03)))(a, b)) for i, (a, b) in enumerate([(-.26, .20), (.36, .20)])]
    return posed(q, 24, 24, 18, 1.0)
