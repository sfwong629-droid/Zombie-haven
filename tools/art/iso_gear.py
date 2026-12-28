"""tools/art/iso_gear.py: packs, belts and small things for tools/art/item_iso.py, after the reworked models."""
import numpy as np
from item_iso import F, lin, smooth, smax, smin, ell, box, rod, oval
from iso_weapons import posed, slab, tube, stud, poly
from iso_hats import loop, ring, disc
B = (-1, 1)

def gleam(k0=0., per=99.): return lambda P, c: np.where(((np.abs(P[0] * .75 + P[1] - k0) < .045) | (np.abs(P[0] * .75 + P[1] - k0 - .13) < .018))[:, None], np.minimum(c * .4 + .6, 1), c)

def item_goggles():
    q = [('strap', '#6d4426', 'leather', lambda p: smax(loop(1.05, .92, .035, .13, 0, 2.2)(p), p[2] - .72, .02)), ('br', '#5a5f63', 'metal', lambda p: rod(p, (-.16, .03, .98), (.16, .03, .98), .06)), ('bk', '#cf9b35', 'metal2', lambda p: box(p, (1.04, 0, -.05), (.05, .17, .10), .03))]
    for s in B:
        c = np.array([s * .46, 0, .90]); ax = np.array([s * .26, .0, .965]); ax /= np.linalg.norm(ax)
        def L(p, c=c, ax=ax): u = sum((p[i] - c[i]) * ax[i] for i in range(3)); return u, np.sqrt(np.maximum(sum((p[i] - c[i]) ** 2 for i in range(3)) - u * u, 1e-6))
        q += [('cup%d' % s, '#4a2f1d', 'leather', (lambda L: lambda p: (lambda u, r: smax(r - .37 - .06 * np.clip(-u, 0, .3), np.abs(u + .12) - .17, .05))(*L(p)))(L)), ('rim%d' % s, '#7b8084', 'metal', (lambda L: lambda p: (lambda u, r: smax(np.abs(r - .33) - .075, np.abs(u - .08) - .10, .03))(*L(p)))(L)), ('gl%d' % s, '#5fb4c4', 'paint', (lambda L: lambda p: (lambda u, r: smax(r - .29, np.abs(u - .06 + r * r * .3) - .06, .02))(*L(p)))(L), gleam(s * .345 + .02)), ('sd%d' % s, '#7b8084', 'metal', (lambda s: lambda p: box(p, (s * .88, 0, .66), (.08, .11, .10), .03))(s))]
    return q

def item_glasses():
    T = '#5b3821'; q = [('br', T, 'leather', lambda p: smax(np.sqrt((np.sqrt(p[0] ** 2 + (p[1] + .10) ** 2) - .20) ** 2 + (p[2] - .62) ** 2) - .055, .02 - p[1], .03))]
    for s in B: q += [('rim%d' % s, T, 'leather', (lambda s: lambda p: np.sqrt((np.sqrt((p[0] - s * .58) ** 2 + (p[1]) ** 2) - .40) ** 2 + (p[2] - .62) ** 2) - .075)(s)), ('gl%d' % s, '#b7c6c2', 'paint', disc((s * .58, 0, .62), .38, .018, .01), gleam(s * .435 + .02)), ('arm%d' % s, T, 'leather', (lambda s: lambda p: smin(rod(p, (s * .99, .12, .58), (s * .92, .12, -.72), .055), rod(p, (s * .92, .12, -.72), (s * .86, -.16, -1.0), .055, .07), .04))(s)), ('h%d' % s, '#cf9b35', 'metal2', (lambda s: lambda p: box(p, (s * .99, .12, .60), (.075, .075, .07), .02))(s))]
    return q

def item_dogtags():
    def chain(p):   # beads on a hanging loop
        a, b, c = p; t = np.arctan2(a * 1.25, -(b - .62) * .92 + 1e-6); r = np.sqrt((a * 1.25) ** 2 + ((b - .62) * .92) ** 2); R = .95 + .22 * np.exp(-(t / .32) ** 2); u = (t * 9.5) % 1 - .5; d = np.sqrt((r - R) ** 2 + (u * .105) ** 2 + c * c) - .046; return np.minimum(d, np.sqrt((r - R) ** 2 + c * c) - .016) * .72
    def tag(cx, cy, an, z):
        ca, sa = np.cos(np.radians(an)), np.sin(np.radians(an)); uv = lambda p: ((p[0] - cx) * ca + (p[1] - cy) * sa, -(p[0] - cx) * sa + (p[1] - cy) * ca)
        def f(p): u, v = uv(p); q = np.sqrt(np.maximum(np.abs(u) - .13, 0) ** 2 + np.maximum(np.abs(v) - .27, 0) ** 2) - .14; d = smax(q, np.abs(p[2] - z) - .035, .02); d = smin(d, smax(np.abs(q + .035) - .025, np.abs(p[2] - z) - .055, .01), .01); return smax(d, .05 - np.hypot(u, v - .30), .01)
        def txt(P, c): u, v = uv(P); m = (np.abs(u) < .16) & (v < .16) & (v > -.28) & (np.abs(((v + .28) / .11) % 1 - .5) < .2) & (np.sin(u * 60 + np.floor((v + .28) / .11) * 2) > -.5); return np.where(m[:, None], c * .55, c)
        return f, txt
    f1, t1 = tag(-.12, -.86, -16, -.05); f2, t2 = tag(.14, -.92, 15, .07)
    return posed([('chain', '#b9bcba', 'metal', chain), ('t1', '#9b9f9e', 'metal', f1, t1), ('t2', '#c0c3bf', 'metal', f2, t2)], -4, 24, 22)

def pack(C, L, D, S, roll=False):
    body = lambda p: box((p[0] * (1 + .06 * p[1]), p[1], p[2]), (0, -.05, 0), (.66, .92, .36), .20)
    q = [('body', C, 'cloth', lambda p: body(p) + .010 * np.sin(5 * p[1] + 4 * p[0])), ('lid', L, 'cloth', lambda p: smax(body((p[0], p[1], p[2])) - .05, .42 - p[1], .05)), ('hand', S, 'cloth', lambda p: smax(np.sqrt((np.sqrt((p[0]) ** 2 + ((p[1] - .92) * .9) ** 2) - .20) ** 2 + (p[2] + .12) ** 2) - .05, .86 - p[1], .02))]
    for s in B: q += [('st%d' % s, S, 'cloth', (lambda s: lambda p: smax(smax(body(p) - .075, np.abs(p[0] - s * .38) - .075, .02), np.maximum(-.05 - p[2], -.90 - p[1]), .02))(s)), ('sh%d' % s, S, 'cloth', (lambda s: lambda p: smax(smax(np.abs(oval(p[1] - .10, p[2] + .30, .76, .44)) - .05, np.abs(p[0] - s * .40) - .12, .03), p[2] + .26, .03))(s)), ('sp%d' % s, D, 'cloth', (lambda s: lambda p: box(p, (s * .74, -.48, .0), (.17, .36, .26), .10))(s)), ('sf%d' % s, L, 'cloth', (lambda s: lambda p: box(p, (s * .75, -.20, .0), (.19, .11, .28), .06))(s)), ('bk%d' % s, '#cf9b35', 'metal2', (lambda s: lambda p: box(p, (s * .38, .36, .46), (.11, .085, .04), .02))(s))]
    return q

def item_backpack():
    C = '#bd4030'; q = pack(C, '#cd5240', '#a53427', '#7a2a20'); return q + [('pk', '#3f6f9c', 'cloth', lambda p: box(p, (0, -.46, .42), (.46, .36, .16), .10)), ('pf', '#5488b4', 'cloth', lambda p: box(p, (0, -.22, .45), (.49, .13, .17), .06)), ('zip', '#e2b64a', 'metal2', lambda p: box(p, (.0, -.35, .64), (.05, .08, .03), .02)), ('zl', '#7a2a20', 'cloth', lambda p: box(p, (0, .12, .365), (.27, .02, .03), .015))]

def item_hikerpack():
    q = pack('#437a50', '#549160', '#366442', '#96602f'); return q + [('pk', '#549160', 'cloth', lambda p: box(p, (0, -.46, .42), (.46, .34, .15), .10)), ('pf', '#63a370', 'cloth', lambda p: box(p, (0, -.24, .45), (.49, .13, .16), .06)), ('btn', '#cf9b35', 'metal2', lambda p: ell(p, (0, -.32, .62), (.05, .05, .04))), ('roll', '#c78a49', 'cloth', lambda p: smax(np.sqrt((p[1] - 1.09) ** 2 + (p[2] - .02) ** 2) - .23, np.abs(p[0]) - .92, .06), lambda P, c: np.where(((np.abs(P[0]) > .90) & (np.sin(np.sqrt((P[1] - 1.09) ** 2 + (P[2] - .02) ** 2) * 60 + np.arctan2(P[1] - 1.09, P[2] - .02)) > .35))[:, None], c * .6, c))] + [('rs%d' % s, '#7b4a25', 'cloth', (lambda s: lambda p: smax(np.sqrt((p[1] - 1.09) ** 2 + (p[2] - .02) ** 2) - .265, np.abs(p[0] - s * .48) - .07, .02))(s)) for s in B] + [('rb%d' % s, '#cf9b35', 'metal2', (lambda s: lambda p: box(p, (s * .48, 1.02, .275), (.095, .07, .03), .02))(s)) for s in B]

def beltring(C, buckle='#cf9b35'):
    return [('belt', C, 'leather', loop(1.22, 1.0, .05, .15, 0, 2.3), lambda P, c: np.where((np.abs(np.abs(P[1]) - .115) < .012)[:, None], np.minimum(c * 1.5 + .05, 1), c)), ('bk', buckle, 'metal2', lambda p: box(p, (-.10, 0, 1.02), (.19, .21, .06), .03)), ('bk2', C, 'leather', lambda p: box(p, (-.10, 0, 1.06), (.11, .12, .05), .02)), ('pin', buckle, 'metal2', lambda p: box(p, (-.10, 0, 1.10), (.12, .022, .03), .01))]
def at(x, z, an, f): ca, sa = np.cos(np.radians(an)), np.sin(np.radians(an)); return lambda p: f(((p[0] - x) * ca - (p[2] - z) * sa, p[1], (p[0] - x) * sa + (p[2] - z) * ca))
def pouch(n, x, z, an, c, l, w=.26, h=.32, btn='#cf9b35', y=-.14):
    return [('p%s' % n, c, 'leather', at(x, z, an, lambda p: box(p, (0, y, 0), (w, h, .17), .07))), ('f%s' % n, l, 'leather', at(x, z, an, lambda p: box(p, (0, y + h * .62, .02), (w + .025, h * .42, .18), .05)))] + ([('b%s' % n, btn, 'metal2', at(x, z, an, lambda p: ell(p, (0, y + h * .38, .21), (.045, .045, .035))))] if btn else [])

def item_toolbelt():
    C, L = '#8a5428', '#a4682f'; q = beltring('#9a5f2c') + pouch('a', -.78, .90, -22, C, L) + pouch('b', .56, .98, 20, C, L, .30, .36) + pouch('c', 1.24, .30, 78, C, L) + pouch('d', -1.22, .10, -86, C, L, .24, .30)
    ham = lambda f: at(1.10, -.52, 118, f); q += [('hh', '#b8763a', 'wood', ham(lambda p: rod(p, (0, .40, .10), (0, -.78, .10), .06, .075))), ('hd', '#9a9e9e', 'metal', ham(lambda p: np.minimum(box(p, (-.16, .46, .10), (.17, .095, .095), .03), rod(p, (.0, .47, .10), (.32, .40, .10), .08, .03)))), ('lp', C, 'leather', ham(lambda p: smax(smax(np.sqrt(p[0] ** 2 + (p[2] - .10) ** 2) - .13, .075 - np.sqrt(p[0] ** 2 + (p[2] - .10) ** 2)), np.abs(p[1]) - .10, .02)))]
    sc = lambda f: at(.56, .98, 20, f); return q + [('sd', '#c23a28', 'paint', sc(lambda p: rod(p, (-.13, .18, -.05), (-.15, .52, -.06), .065, .075))), ('wr', '#b9bcba', 'metal', sc(lambda p: smin(rod(p, (.12, .10, -.05), (.14, .40, -.05), .045), smax(np.abs(np.sqrt((p[0] - .145) ** 2 + (p[1] - .50) ** 2) - .08) - .035, np.abs(p[2] + .05) - .035, .02), .03)))]

def item_medpouch():
    R, L = '#b52f27', '#cf443a'; cr = lambda x, z, an, y, k=1.: (lambda P, c: (lambda u, v: np.where((((np.abs(u) < .035 * k) & (np.abs(v) < .10 * k)) | ((np.abs(v) < .035 * k) & (np.abs(u) < .10 * k)))[:, None], lin('#cf2f24'), c))((P[0] - x) * np.cos(np.radians(an)) - (P[2] - z) * np.sin(np.radians(an)), P[1] - y))
    q = beltring('#3f3d3b') + pouch('a', .50, 1.02, 18, R, L, .36, .38, None) + pouch('b', 1.26, .20, 82, R, L, .32, .36) + pouch('c', -.86, .84, -28, R, L, .24, .30)
    return q + [('bd', '#f4efe2', 'cloth', at(.50, 1.02, 18, lambda p: smax(np.sqrt(p[0] ** 2 + (p[1] + .26) ** 2) - .165, np.abs(p[2] - .17) - .03, .02)), cr(.50, 1.02, 18, -.26, 1.15)), ('bn', '#cf9b35', 'metal2', at(.50, 1.02, 18, lambda p: ell(p, (0, .0, .22), (.045, .045, .035)))), ('bnd', '#efe8d6', 'cloth', at(-.86, .84, -28, lambda p: smax(np.sqrt(p[0] ** 2 + (p[2]) ** 2) - .14, np.abs(p[1] - .20) - .10, .04)))]

def item_watch():
    st = lambda p, off=0.: smax(np.abs(np.sqrt((p[0] / .98) ** 2 + ((p[2]) / .80) ** 2) - 1) * .80 - .045 - off, np.abs(p[1]) - .30 + .10 * smooth(-p[2], -.3, .9), .03)
    def face(P, c):
        x, y = P[0], P[1]; r = np.hypot(x, y); a = np.arctan2(x, y); tick = (r > .33) & (r < .42) & (np.abs(((a / (np.pi / 6)) + .5) % 1 - .5) < .10); big = (r > .29) & (r < .42) & (np.abs(((a / (np.pi / 2)) + .5) % 1 - .5) < .055)
        h1 = (np.abs(x - y * .0) < .024) & (y > -.05) & (y < .28); u, v = x * np.cos(2.2) - y * np.sin(2.2), 0; d2 = np.abs(x * np.cos(np.radians(120)) - y * np.sin(np.radians(120))); al = x * np.sin(np.radians(120)) + y * np.cos(np.radians(120)); h2 = (d2 < .028) & (al > -.04) & (al < .21); return np.where((tick | big | h1 | h2)[:, None], lin('#33302c'), c)
    q = [('strap', '#7c4a25', 'leather', st, lambda P, c: np.where((np.abs(np.abs(P[1]) - .22) < .013)[:, None], lin('#c99a5e'), c)), ('case', '#c9972f', 'metal2', disc((0, 0, .86), .60, .13, .06)), ('bez', '#e0b048', 'metal2', ring((0, 0, .99), .535, .065, .05, .03)), ('face', '#efe8d6', 'cloth', disc((0, 0, .985), .48, .02, .01), face), ('hub', '#c23a28', 'paint', lambda p: ell(p, (0, 0, 1.0), (.045, .045, .03))), ('crown', '#c9972f', 'metal2', lambda p: smax(np.sqrt(p[1] ** 2 + (p[2] - .86) ** 2) - .10 + .01 * np.sin(np.arctan2(p[1], p[2] - .86) * 10), np.abs(p[0] - .66) - .09, .02))] + [('lug%d%d' % (s, t), '#c9972f', 'metal2', (lambda s, t: lambda p: box(p, (s * .60, t * .25, .72), (.10, .06, .14), .03))(s, t)) for s in B for t in B]
    return q

def item_kneepads():
    q = []
    for s, (x, z) in ((-1, (-.62, -.10)), (1, (.62, .30))):
        T = lambda f, x=x, z=z: (lambda p: f((p[0] - x, p[1], p[2] - z)))
        q += [('w%d' % s, '#96602f', 'cloth', T(lambda p: smax(np.abs(oval(p[0], p[2], .44, .42)) - .055, np.abs(p[1]) - .56, .06))), ('t0%d' % s, '#7b4a25', 'cloth', T(lambda p: smax(np.abs(oval(p[0], p[2], .48, .46)) - .045, np.abs(p[1] - .30) - .10, .02))), ('t1%d' % s, '#7b4a25', 'cloth', T(lambda p: smax(np.abs(oval(p[0], p[2], .48, .46)) - .045, np.abs(p[1] + .30) - .10, .02))), ('sh%d' % s, '#565b60', 'paint', T(lambda p: smax(smax(ell(p, (0, 0, .30), (.52, .62, .40)), p[2] * 0 - p[2] + .16, .04), np.abs(p[1]) - .46, .10))), ('in%d' % s, '#7e8488', 'paint', T(lambda p: smax(smax(ell(p, (0, 0, .30), (.57, .67, .45)), smax(np.abs(p[0]) - .26, np.abs(p[1]) - .26, .08), .04), -p[2] + .2, .02)))] + [('g%d%d' % (s, j), '#565b60', 'paint', T((lambda y: lambda p: smax(smax(ell(p, (0, 0, .30), (.59, .69, .48)), smax(np.abs(p[0]) - .17, np.abs(p[1] - y) - .028, .02), .02), -p[2] + .2, .02))(y))) for j, y in enumerate((-.11, 0, .11))] + [('r%d%d' % (s, j), '#b9bcba', 'metal', T((lambda a, b: lambda p: ell(p, (a, b, .56), (.045, .045, .05)))(a, b))) for j, (a, b) in enumerate(((-.34, .33), (.34, .33), (-.34, -.33), (.34, -.33)))]
    return q

def item_walkie():
    dots = lambda P, c: np.where((np.hypot(((P[0] + 5) % .13) - .065, ((P[1] + 5) % .13) - .065) < .036)[:, None], lin('#1f2124'), c)
    scr = lambda P, c: np.where((((np.abs(P[1] - .34) < .035) & (np.sin(P[0] * 40) > -.4)) | ((np.abs(P[1] - .22) < .03) & (np.abs(P[0] + .12) < .13)))[:, None], lin('#37592a'), c)
    q = [('body', '#5a5e63', 'paint', lambda p: box((p[0] * (1 + .05 * p[1]), p[1], p[2]), (0, -.25, 0), (.52, .88, .27), .10)), ('side', '#3b3e42', 'leather', lambda p: box((p[0], p[1], p[2]), (0, -.30, -.05), (.555, .62, .16), .06)), ('bez', '#33363a', 'paint', lambda p: box(p, (0, .28, .27), (.40, .24, .035), .04)), ('scr', '#93cf6b', 'cloth', lambda p: box(p, (0, .28, .305), (.33, .17, .015), .01), scr), ('spk', '#6d7277', 'paint', lambda p: box(p, (0, -.62, .27), (.38, .37, .035), .05), dots), ('ant', '#33363a', 'leather', lambda p: rod(p, (.30, .55, -.02), (.30, 1.55, -.02), .095, .07)), ('an2', '#4c5054', 'metal', lambda p: smax(np.sqrt((p[0] - .30) ** 2 + (p[2] + .02) ** 2) - .13, np.abs(p[1] - .68) - .08, .02)), ('kn', '#c8432c', 'paint', lambda p: smax(np.sqrt((p[0] + .10) ** 2 + (p[2]) ** 2) - .11, np.abs(p[1] - .71) - .08, .03)), ('kn2', '#8b9092', 'metal', lambda p: smax(np.sqrt((p[0] + .36) ** 2 + (p[2]) ** 2) - .085, np.abs(p[1] - .69) - .07, .03)), ('ptt', '#c8432c', 'paint', lambda p: box(p, (.56, .05, .02), (.05, .20, .10), .04))]
    q += [('b%d' % i, c, 'paint', (lambda x: lambda p: box(p, (x, -.10, .28), (.085, .05, .04), .03))(x)) for i, (x, c) in enumerate(((-.25, '#b9bcba'), (0, '#b9bcba'), (.25, '#93cf6b')))]
    return q
