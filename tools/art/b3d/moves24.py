# moves24.py -- RAW.glb OUTDIR MODE [MODE ...] : new body moves for people and zombies (24 Dec, "Improve how people and zombies move"), made by hand.
# Falls (any two-legged model): fall_front (knees go, then face down), fall_side (drops to its knees, tips over sideways), fall_spin (twisted round by
#   the hit, lands on its front), fall_back (thrown off its feet onto its back).
# Jobs (survivors): work_haul (hand over hand on a rope: the Well), work_radio (one hand on the headset, the other on the dial), work_warm (crouched at
#   a fire, hands out, rubbing them), work_pry (leaning on a crowbar: the Scrapyard), work_sow (kneeling, setting seeds and patting the soil),
#   train_jacks (star jumps: the Running Track).
# Standing about (survivors): idle_look (looks round over each shoulder), idle_stretch (arms up, back arched), idle_scratch (scratches the head).
# Zombies: zombie_drag, a walk with one dead leg hauled along the ground (ground speed DRAG_V at its natural pace).
# Each starts from the model's own first idle pose; the body always rests on the ground (its lowest point is put there on every frame).
# Writes OUTDIR/<model>.<mode>.json for tools/art/inject_clips.mjs. Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, OUT, MODES = a[0], a[1], a[2:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
def upd(): bpy.context.view_layer.update()
sc.frame_set(int(f0)); upd()
REST = {b.name: (b.rotation_quaternion.copy(), b.location.copy()) for b in PB}
ad.action = None
def goto():
    for b in PB: b.rotation_quaternion, b.location = REST[b.name][0].copy(), REST[b.name][1].copy()
    upd()
def wpos(n, tail=False): pb = PB[n]; return W @ (pb.tail if tail else pb.head)
def rot_about(name, q, c):
    pb = PB[name]; M = W @ pb.matrix; pb.matrix = W.inverted() @ Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Translation(-c) @ M; upd()
def aim(name, d):
    d0 = (wpos(name, True) - wpos(name)).normalized(); rot_about(name, d0.rotation_difference(Vector(d).normalized()), wpos(name))
def turn(name, axis, deg):
    if abs(deg) > .005: rot_about(name, Quaternion(Vector(axis), math.radians(deg)), wpos(name).copy())
def two_bone(b1, b2, end, pole):
    h = wpos(b1); l1 = PB[b1].length * SC; l2 = PB[b2].length * SC
    v = end - h; dd = min(max(v.length, abs(l1 - l2) * 1.05), .995 * (l1 + l2)); n = v.normalized()
    x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd); hg = math.sqrt(max(l1 * l1 - x * x, 0)); p = Vector(pole); p = (p - n * p.dot(n)).normalized()
    aim(b1, n * x + p * hg); aim(b2, h + n * dd - wpos(b2))
def shift(d):
    pb = PB['pelvis']; M = pb.matrix.copy(); M.translation = M.translation + W.inverted().to_3x3() @ Vector(d); pb.matrix = M; upd()
def lowest():
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); m = ev.to_mesh(); z = min((ev.matrix_world @ v.co).z for v in m.vertices); ev.to_mesh_clear(); return z
def spline(K, t):   # a smooth curve through the keys that never overshoots them (monotone cubic), so a move flows through its poses
    T = [k[0] for k in K]; n = len(K); t = min(max(t, T[0]), T[-1]); i = next(j for j in range(n - 1) if t <= T[j + 1]); out = []
    h = [T[j + 1] - T[j] for j in range(n - 1)]; u = (t - T[i]) / h[i]
    for c in range(len(K[0][1])):
        y = [k[1][c] for k in K]; d = [(y[j + 1] - y[j]) / h[j] for j in range(n - 1)]
        def m(j):
            if j == 0 or j == n - 1: return 0.
            return 0. if d[j - 1] * d[j] <= 0 else 2 * d[j - 1] * d[j] / (d[j - 1] + d[j])
        a_, b_ = m(i) * h[i], m(i + 1) * h[i]; out.append((2*u**3 - 3*u*u + 1) * y[i] + (u**3 - 2*u*u + u) * a_ + (-2*u**3 + 3*u*u) * y[i + 1] + (u**3 - u*u) * b_)
    return out
goto(); LOW = lowest(); H = wpos('head', True).z - LOW
FOOT = {s: (wpos('foot.' + s), wpos('foot.' + s, True) - wpos('foot.' + s)) for s in 'LR'}; ORDER = [b.name for b in PB]
SG = {'L': 1, 'R': -1}; X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def base_dirs():
    o = []
    for n in ('upperarm', 'forearm'):
        for s in 'LR': o.append(tuple((wpos(n + '.' + s, True) - wpos(n + '.' + s)).normalized()))
    for n in ('thigh', 'shin'):
        for s in 'LR': o.append(tuple((wpos(n + '.' + s, True) - wpos(n + '.' + s)).normalized()))
    return o
B0 = base_dirs()
def bake(mode, secs, fn, loop=False):
    KEY = {b: {'rot': [], 'loc': []} for b in ORDER}; nf = int(round(secs * FPS))
    for i in range(nf + 1):
        goto(); air = fn(i / nf) or 0.
        lo = lowest(); shift((0, 0, LOW + air * H - lo))
        for b in ORDER:
            q = PB[b].rotation_quaternion; KEY[b]['rot'].append([q.x, q.y, q.z, q.w])
            if b == 'pelvis': KEY[b]['loc'].append(list(PB[b].location))
    for b in ORDER:
        R = KEY[b]['rot']
        for i in range(1, len(R)):
            if sum(x * y for x, y in zip(R[i], R[i - 1])) < 0: R[i] = [-x for x in R[i]]
    KEY = {b: v for b, v in KEY.items() if not b.startswith(('weapon_', 'armor_')) and b != 'gun' and not b.endswith(('_tip', '_grip1', '_grip2', '_grip_low'))}
    f = os.path.join(OUT, os.path.basename(src).split('.')[0] + '.' + mode + '.json'); json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': secs, 'bones': KEY, 'wdir': None}, open(f, 'w')); print('MOVE', f, nf)
# ---- falls. A key: pitch (90 = face down, -90 = on its back), roll (to its left), yaw, shift x y, head pitch, air, then the way each limb points:
#      upper arms L R, forearms L R, thighs L R, shins L R (x to its left, y back, z up)
UP = [B0[0], B0[1], B0[2], B0[3], B0[4], B0[5], B0[6], B0[7]]
def fall(keys):
    K = [(t, list(v) + [c for d in dirs for c in d]) for t, v, dirs in keys]
    def fn(t):
        k = spline(K, t); pitch, roll, yaw, sx, sy, hd, air = k[:7]; D = [Vector(k[7 + 3 * i:10 + 3 * i]) for i in range(8)]
        c = wpos('pelvis').copy(); q = Quaternion(Vector(Z), math.radians(yaw)) @ Quaternion(Vector(Y), math.radians(roll)) @ Quaternion(Vector(X), math.radians(pitch)); rot_about('pelvis', q, c); shift((sx * H, sy * H, 0))
        turn('chest', q @ Vector(X), pitch * .06); turn('head', q @ Vector(X), hd)
        yq = Quaternion(Vector(Z), math.radians(yaw))
        for i, n in enumerate(('upperarm.L', 'upperarm.R', 'forearm.L', 'forearm.R', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R')):
            if D[i].length > .05: aim(n, yq @ D[i])
        for i, s in ((2, 'L'), (3, 'R')): aim('hand.' + s, wpos('forearm.' + s, True) - wpos('forearm.' + s))
        return air
    return fn
FALLS = {
 'fall_front': (1.35, [
  (0.00, (0, 0, 0, 0, 0, 0, 0), UP),
  (0.12, (-9, 0, 0, 0, .02, -16, 0), [(.5, -.1, -.8), (-.5, -.1, -.8), (.3, -.6, -.6), (-.3, -.6, -.6), (.1, -.2, -1), (-.1, -.1, -1), (.05, .25, -1), (-.05, .2, -1)]),
  (0.36, (14, 3, 0, 0, -.02, 22, 0), [(.35, .1, -.95), (-.35, .2, -.95), (.3, -.3, -.9), (-.3, -.2, -.95), (.14, -.12, -1), (-.14, -.05, -1), (.05, 1, -.12), (-.05, 1, -.12)]),
  (0.60, (62, 6, 4, 0, -.12, 8, 0), [(.6, -.6, -.5), (-.5, -.2, -.85), (.2, -.9, -.2), (-.2, -.7, -.6), (.14, .55, -.8), (-.14, .6, -.8), (.05, 1, -.05), (-.05, 1, .0)]),
  (0.74, (90, 4, 6, 0, -.2, -4, 0), [(.85, -.6, -.05), (-.9, .25, -.05), (.1, -1, -.05), (-.55, -.85, -.05), (.16, 1, -.08), (-.18, 1, -.06), (.08, .95, .3), (-.1, .9, .42)]),
  (0.86, (88, 4, 7, 0, -.21, -8, 0), [(.85, -.6, .0), (-.9, .25, .0), (.1, -1, .0), (-.55, -.85, .0), (.18, 1, -.05), (-.2, 1, -.04), (.1, 1, .06), (-.1, 1, .1)]),
  (1.00, (90, 4, 7, 0, -.21, -4, 0), [(.85, -.6, -.04), (-.9, .25, -.04), (.1, -1, -.03), (-.55, -.85, -.03), (.18, 1, -.05), (-.2, 1, -.04), (.1, 1, .0), (-.1, 1, .0)])]),
 'fall_side': (1.75, [
  (0.00, (0, 0, 0, 0, 0, 0, 0), UP),
  (0.10, (10, 0, 0, 0, 0, 14, 0), [(.25, -.35, -.9), (-.25, -.35, -.9), (-.35, -.8, -.1), (.35, -.8, -.2), (.1, -.35, -1), (-.1, -.3, -1), (.05, .5, -1), (-.05, .45, -1)]),
  (0.27, (10, 0, 0, 0, -.02, 26, 0), [(.2, -.25, -.95), (-.2, -.25, -.95), (-.5, -.7, .0), (.5, -.7, -.1), (.16, -.12, -1), (-.16, -.12, -1), (.05, 1, -.12), (-.05, 1, -.12)]),
  (0.52, (4, 12, 0, .0, -.02, 32, 0), [(.25, -.15, -.95), (-.22, -.2, -.95), (-.3, -.6, -.5), (.4, -.65, -.3), (.0, -.12, -1), (-.3, -.1, -1), (.05, 1, -.12), (-.05, 1, -.12)]),
  (0.74, (12, 82, 0, .2, -.02, 14, 0), [(.8, -.6, -.1), (.1, -.8, -.4), (.5, -.85, -.05), (.4, -.6, -.6), (-.75, -.6, -.1), (-.8, -.4, .0), (-.2, 1, -.05), (-.3, .95, .05)]),
  (0.84, (10, 88, 0, .22, -.02, 4, 0), [(.8, -.6, .02), (.15, -.85, -.3), (.5, -.85, .0), (.4, -.7, -.5), (-.75, -.62, .0), (-.85, -.4, .12), (-.25, 1, .0), (-.35, .9, .02)]),
  (1.00, (10, 90, 0, .22, -.02, 8, 0), [(.8, -.6, -.02), (.2, -.85, -.35), (.5, -.85, -.01), (.45, -.7, -.45), (-.75, -.62, .0), (-.85, -.42, .06), (-.25, 1, .0), (-.35, .9, .0)])]),
 'fall_spin': (1.3, [
  (0.00, (0, 0, 0, 0, 0, 0, 0), UP),
  (0.16, (-6, -10, 48, -.02, .02, -10, 0), [(.95, .1, -.1), (-.8, -.2, -.5), (.8, -.4, .3), (-.6, -.7, -.1), (.2, -.2, -1), (-.2, .15, -1), (.1, .15, -1), (-.1, .3, -1)]),
  (0.40, (24, -14, 125, -.06, .05, 4, 0), [(.9, .2, .1), (-.9, .1, -.1), (.8, -.4, .2), (-.8, -.4, .1), (.22, -.5, -.85), (-.15, .4, -.9), (.0, .35, -.9), (-.1, .7, -.6)]),
  (0.62, (78, -10, 172, -.1, .12, -12, 0), [(.8, -.6, .0), (-.85, -.5, -.1), (.4, -.9, -.05), (-.3, -.95, -.05), (.3, .85, -.35), (-.2, .95, -.15), (.1, .9, .2), (-.3, .8, .5)]),
  (0.74, (91, -4, 180, -.1, .15, -6, 0), [(.7, -.75, -.02), (-.95, -.15, -.02), (.3, -.95, .02), (-.35, .9, .0), (.38, .95, -.05), (-.15, 1, -.05), (-.25, .95, .18), (-.1, .95, .32)]),
  (0.86, (88, -4, 182, -.1, .155, -8, 0), [(.7, -.75, .0), (-.95, -.15, .0), (.3, -.95, .0), (-.35, .9, .0), (.38, .95, -.04), (-.15, 1, -.04), (-.25, .97, .02), (-.1, 1, .05)]),
  (1.00, (90, -4, 182, -.1, .155, -5, 0), [(.7, -.75, -.03), (-.95, -.15, -.03), (.3, -.95, -.02), (-.35, .9, -.02), (.38, .95, -.04), (-.15, 1, -.04), (-.25, .97, .0), (-.1, 1, .0)])]),
 'fall_back': (1.2, [
  (0.00, (0, 0, 0, 0, 0, 0, 0), UP),
  (0.13, (-22, 0, 0, 0, .1, 22, 0), [(.7, -.7, -.2), (-.7, -.7, -.2), (.4, -.9, .2), (-.4, -.9, .2), (.12, -.5, -.85), (-.12, -.25, -1), (.05, -.15, -1), (-.05, .05, -1)]),
  (0.36, (-70, 4, 0, 0, .3, 20, .05), [(.75, -.6, .3), (-.8, -.45, .4), (.4, -.7, .6), (-.4, -.6, .7), (.15, -.95, .15), (-.15, -.95, -.1), (.05, -.85, -.4), (-.05, -.7, -.65)]),
  (0.52, (-94, 4, 0, 0, .42, -8, 0), [(.8, .5, .2), (-.85, .35, .25), (.5, .75, .3), (-.6, .6, .4), (.18, -.85, .5), (-.18, -.8, .55), (.08, -.95, .1), (-.08, -.95, -.1)]),
  (0.72, (-88, 3, 0, 0, .46, 4, 0), [(.9, .4, .0), (-.95, .2, .0), (.55, .8, .02), (-.75, .65, .02), (.2, -1, .05), (-.25, -.95, .3), (.1, -1, -.05), (-.05, -.8, -.55)]),
  (1.00, (-90, 3, 0, 0, .46, 0, 0), [(.9, .4, -.03), (-.95, .2, -.03), (.55, .8, -.01), (-.75, .65, -.01), (.22, -1, .0), (-.35, -.9, .28), (.12, -1, -.03), (.05, -.8, -.55)])]),
}
# ---- standing and crouching moves: feet planted, each wrist put at a place (x to its left, y forward, z up, in body heights from the middle of the shoulders)
def plant(offs=None):
    for s in 'LR':
        an, d = FOOT[s]; o = Vector((0, 0, 0)) if not offs else Vector(offs[s]) * H; two_bone('thigh.' + s, 'shin.' + s, an + o, Vector((SG[s] * .25, -1, .1))); aim('foot.' + s, d)
def hands(L, R, mid=None):
    m = (wpos('upperarm.L') + wpos('upperarm.R')) / 2
    for s, p in (('L', L), ('R', R)):
        if p is None: continue
        w = p[3] if len(p) > 3 else 1.; n = [b + '.' + s for b in ('upperarm', 'forearm', 'hand')]; q0 = [PB[b].rotation_quaternion.copy() for b in n]
        two_bone(n[0], n[1], m + Vector((p[0], -p[1], p[2])) * H, Vector((SG[s] * .55, .25, -1))); aim(n[2], wpos(n[1], True) - wpos(n[1]))
        for b, q in zip(n, q0): PB[b].rotation_quaternion = q.slerp(PB[b].rotation_quaternion.copy(), w)
        upd()
sin = lambda t, f=1, ph=0: math.sin(2 * math.pi * (f * t + ph)); env = lambda t, r=.14: min(1., max(0., min(t, 1 - t) / r)) ** 2 * (3 - 2 * min(1., max(0., min(t, 1 - t) / r)))
def haul(t):   # two pulls a loop; one hand reaches up the rope while the other draws it down
    ph = sin(t); d = .5 - .5 * math.cos(4 * math.pi * t)
    shift((.0, (.03 + .04 * d) * H, (-.045 - .03 * d) * H)); plant({'L': (.02, -.09, 0), 'R': (-.02, .09, 0)})
    turn('chest', X, -4 - 9 * d + 8); turn('chest', Z, 11 * ph); turn('head', X, 10); turn('head', Z, -7 * ph)
    c = lambda q: (.045, .30 + .03 * q, .06 + .20 * q)
    l, r = c(ph), c(-ph); hands((l[0], l[1], l[2]), (-r[0], r[1], r[2]))
def radio(t):   # leans in, one hand on the headset; the other turns the dial, then taps
    lean = 9 + 3 * sin(t); shift((0, -.01 * H, -.012 * H)); plant(); turn('chest', X, lean); turn('chest', Z, 5 * sin(t, 1, .2)); turn('head', X, 6 + 6 * sin(t, 2)); turn('head', Y, 9)
    k = .5 + .5 * sin(t, 1, .1); tap = max(0, sin(t, 6)) * (t > .55 and t < .9)
    m = (wpos('upperarm.L') + wpos('upperarm.R')) / 2; h = (wpos('head') + wpos('head', True)) / 2 - m
    hands((h.x / H + .13, -h.y / H + .02, h.z / H - .03), (-.10 + .05 * k, .30, -.13 + .03 * tap))
def warm(t):   # crouched low at the fire: palms out, then rubs them together
    rub = env(max(0, min(1, (t - .45) / .45)), .2) if t > .45 else 0
    shift((0, .05 * H, -.25 * H)); plant({'L': (.03, -.06, 0), 'R': (-.03, .05, 0)}); turn('chest', X, 24 + 2 * sin(t)); turn('head', X, -10 + 4 * sin(t, 1, .3)); turn('head', Z, 10 * sin(t))
    r = .025 * sin(t, 9) * rub; o = 1 - rub
    hands((.03 + .08 * o, .30 + .03 * o + r, -.06 + .06 * o), (-.03 - .08 * o, .30 + .03 * o - r, -.06 + .06 * o))
def pry(t):   # both hands on the bar: sets it, leans back with the whole body, it gives
    K = [(0, (0, 0)), (.22, (.12, 0)), (.38, (1, 0)), (.5, (.72, 0)), (.64, (1.12, 0)), (.72, (1.0, 1)), (.84, (.3, 0)), (1, (0, 0))]; p, j = spline(K, t)
    shift((0, (-.05 + .15 * p) * H, (-.10 - .03 * p) * H)); plant({'L': (.03, -.16, 0), 'R': (-.03, .10, 0)}); turn('chest', X, 30 - 34 * p); turn('chest', Z, -6); turn('head', X, -6 + 10 * p)
    hands((.03, .30 - .06 * p, -.24 + .20 * p), (-.05, .24 - .08 * p, -.20 + .17 * p))
def sow(t):   # down on one knee: reaches out, sets a seed, pats the soil three times
    K = [(0, (0, 0)), (.2, (1, 0)), (.35, (1, 0)), (.8, (1, 1)), (1, (0, 0))]; r, _ = spline(K, t); pat = max(0, sin(t, 6)) * (.38 < t < .88)
    shift((0, .0, -.27 * H)); an, d = FOOT['L']; two_bone('thigh.L', 'shin.L', an + Vector((.03, -.15, 0)) * H, Vector((.3, -1, .4))); aim('foot.L', d)
    aim('thigh.R', (-.12, -.12, -1)); aim('shin.R', (-.02, 1, -.16)); aim('foot.R', (0, .75, -.65))
    turn('chest', X, 26 + 16 * r); turn('chest', Z, 10 * r); turn('head', X, 4 - 8 * r)
    hands((.13 - .04 * r, .20, -.26), (-.05, .17 + .13 * r, -.16 - .15 * r + .045 * pat))
def jacks(t):   # two star jumps a loop
    p = .5 - .5 * math.cos(4 * math.pi * t); air = .075 * (4 * ((2 * t) % .5 / .5) * (1 - (2 * t) % .5 / .5)); sq = .03 * (1 - air / .075)
    for s in 'LR': aim('thigh.' + s, (SG[s] * (.06 + .42 * p), -.18 * (1 - air / .075), -1)); aim('shin.' + s, (SG[s] * (.03 + .30 * p), .18 * (1 - air / .075), -1)); aim('foot.' + s, FOOT[s][1])
    g = math.radians(-72 + 150 * p)
    for s in 'LR':
        aim('upperarm.' + s, (SG[s] * math.cos(g), -.1, math.sin(g))); g2 = g + math.radians(16 * p); aim('forearm.' + s, (SG[s] * math.cos(g2), -.12, math.sin(g2))); aim('hand.' + s, (SG[s] * math.cos(g2), -.12, math.sin(g2)))
    turn('head', X, -4); return air
def look(t):
    y, _ = spline([(0, (0, 0)), (.16, (-1, 0)), (.40, (-1, 0)), (.58, (1, 0)), (.84, (1, 0)), (1, (0, 0))], t); w = env(t)
    shift((-.018 * y * H, 0, -.004 * H * w)); plant(); turn('pelvis', Z, 0); turn('chest', Z, 20 * y); turn('head', Z, 34 * y); turn('head', X, -4 * w)
def stretch(t):
    r, b = spline([(0, (0, 0)), (.3, (1, .5)), (.45, (1, 1)), (.68, (1, 1)), (.85, (.3, 0)), (1, (0, 0))], t)
    shift((0, -.015 * b * H, 0)); plant(); turn('chest', X, -11 * b); turn('chest', Y, 8 * sin(t, 1.5) * b); turn('head', X, -13 * b)
    k = r; y = .02 + .16 * math.sin(math.pi * min(1, k)) - .06 * b; x = .17 + .10 * math.sin(math.pi * min(1, k)) - .05 * b; z = -.27 + .85 * k; hands((x, y, z, min(1, 2.5 * k)), (-x, y, z, min(1, 2.5 * k)))
def scratch(t):
    r, _ = spline([(0, (0, 0)), (.25, (1, 0)), (.75, (1, 0)), (1, (0, 0))], t); w = r
    shift((.012 * r * H, 0, 0)); plant(); turn('head', Y, -10 * r); turn('head', X, 8 * r); turn('chest', Z, 5 * r)
    m = (wpos('upperarm.L') + wpos('upperarm.R')) / 2; h = (wpos('head') + wpos('head', True)) / 2 - m; j = .018 * sin(t, 9) * (.28 < t < .72)
    hands(None, (h.x / H - .11, -h.y / H - .02 + j, h.z / H + .07 + j, w))
DRAG_V, DRAG_T = .40, 1.5   # the dragging walk's ground speed (model units a second) and the length of its two steps
def drag(t):   # a zombie's walk with a dead right leg: it lunges onto the left foot, then hauls the right one after it along the ground
    hl = DRAG_V * DRAG_T / 2 * SC; st = .64
    if t < st: ly, lz = -hl * st * (1 - 2 * t / st), 0.
    else: u = (t - st) / (1 - st); e = u * u * (3 - 2 * u); ly, lz = hl * st * (1 - 2 * e), .045 * H * math.sin(math.pi * u)
    a0, sr = .60, .46; w = (t - a0) % 1   # the right foot stands only while the left one swings over
    if w < sr: ry = .05 * H + hl * sr * (-1 + 2 * w / sr)
    else: u = (w - sr) / (1 - sr); e = u * u * (3 - 2 * u); ry = .05 * H + hl * sr * (1 - 2 * e)
    lur = sin(t, 1, -.12); shift((.035 * H * math.cos(2 * math.pi * (t - .32)), -.02 * H * lur, (-.045 + .014 * sin(t, 2, .1)) * H))
    turn('pelvis', Y, -5 * math.cos(2 * math.pi * (t - .32)))
    for s, y, z in (('L', ly, lz), ('R', ry, 0.)):
        an, d = FOOT[s]; two_bone('thigh.' + s, 'shin.' + s, an + Vector(((-.02 if s == 'R' else 0) * H, y - (an.y - wpos('pelvis').y) * .0, z)), Vector((SG[s] * (.25 if s == 'L' else .7), -1, .1)))
        aim('foot.' + s, d if s == 'L' else Quaternion(Vector(Z), math.radians(-32)) @ d)
    turn('chest', X, 13 + 6 * lur); turn('chest', Y, 9 * math.cos(2 * math.pi * (t - .3))); turn('chest', Z, -6 * sin(t)); turn('head', X, -3 - 5 * lur); turn('head', Y, -12)
    turn('upperarm.L', X, -26 - 10 * sin(t, 1, .1)); turn('forearm.L', X, -18); turn('upperarm.R', X, -6 + 9 * sin(t, 1, .3))
OTHER = {'zombie_drag': (DRAG_T, drag), 'work_haul': (1.5, haul), 'work_radio': (3.2, radio), 'work_warm': (3.6, warm), 'work_pry': (2.2, pry), 'work_sow': (2.6, sow), 'train_jacks': (1.3, jacks), 'idle_look': (3.4, look), 'idle_stretch': (2.8, stretch), 'idle_scratch': (2.4, scratch)}
for m in MODES:
    if m in FALLS: secs, keys = FALLS[m]; bake(m, secs, fall(keys))
    else: bake(m, *OTHER[m])
