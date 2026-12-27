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
