# zmove_hazmat.py -- RAW.glb MODE OUT.json : the Hazmat's moves (a new kind; 14-ZOMBIE-MOVES.md; previews for W216 and W239, made by hand,
# not in the game). The clean-up crew sent into Sunnyside in the first week, still in the suit. No props.
# MODE shove (clip hazmat_shove, 1.4 s, its attack): a stiff, clumsy two-glove push: the arms come up nearly straight, the whole body tips
#   forward in one piece from the ankles, the gloves shove, the left a beat late, then he wobbles back upright. Starts and ends on today's
#   attack's first pose; feet planted.
# MODE walk (clip hazmat_walk, 1.4 s, a loop of two steps): the stiff walk in the suit: legs swung with little bend at the knee, the body
#   rocking from side to side, the arms held a little out from the body. On the spot (the game moves him); the planted foot slides back.
# MODE scrub (clip hazmat_scrub, 3.2 s, the extra move, W239): the decontamination drill he still remembers: both gloves brush down the
#   front of the suit, chest to thighs, twice, flick the dirt off out to the sides, then pat both thighs. v2: each glove stays on its own
#   side, out from the suit (v1 brushed one arm with the other glove and the arms went through the body). Starts and ends on idle; feet planted.
# Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, MODE, out = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['zombie_attack' if MODE == 'shove' else 'idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
SECS = float(os.environ.get('ZH_SECS', {'shove': 1.4, 'walk': 1.4, 'scrub': 3.2}[MODE]))
def upd(): bpy.context.view_layer.update()
def goto(): sc.frame_set(int(f0)); upd()
def sst(a_, b_, x): t = min(1., max(0., (x - a_) / max(1e-6, b_ - a_))); return t * t * (3 - 2 * t)
def wpos(n, tail=False): pb = PB[n]; return W @ (pb.tail if tail else pb.head)
def rot_about(name, q, c):
    pb = PB[name]; M = W @ pb.matrix; T = Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Translation(-c); pb.matrix = W.inverted() @ T @ M; upd()
def aim(name, to):
    d0 = (wpos(name, True) - wpos(name)).normalized(); d1 = (to - wpos(name)).normalized(); rot_about(name, d0.rotation_difference(d1), wpos(name))
def turn(name, axis, deg, about=None):
    if abs(deg) < .005: return
    rot_about(name, Quaternion(Vector(axis), math.radians(deg)), (about if about is not None else wpos(name)).copy())
def two_bone(b1, b2, end, pole):
    h = wpos(b1); l1 = PB[b1].length * SC; l2 = PB[b2].length * SC
    v = end - h; dd = min(max(v.length, abs(l1 - l2) * 1.05), .995 * (l1 + l2)); n = v.normalized()
    x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd); hg = math.sqrt(max(l1 * l1 - x * x, 0)); p = Vector(pole); p = (p - n * p.dot(n)).normalized()
    aim(b1, h + n * x + p * hg); aim(b2, h + n * dd)
def move_pelvis(d):
    pb = PB['pelvis']; M = pb.matrix.copy(); M.translation = M.translation + W.inverted().to_3x3() @ d; pb.matrix = M; upd()
def lowest():
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); m = ev.to_mesh(); z = min((ev.matrix_world @ v.co).z for v in m.vertices); ev.to_mesh_clear(); return z
def jit(t, f, ph=0): return math.sin(2 * math.pi * f * t * SECS + ph)
def keys(K, t):
    for (ta, va), (tb, vb) in zip(K, K[1:]):
        if ta <= t <= tb: s_ = sst(ta, tb, t); return [x * (1 - s_) + y * s_ for x, y in zip(va, vb)]
    return list(K[-1][1])
# the ground check leaves out what the hands lead (the long arms may swing low)
_gi = {g.index for g in body.vertex_groups if g.name.startswith(('hand.', 'fingers.'))}
_keep = [v.index for v in body.data.vertices if not (v.groups and max(v.groups, key=lambda g: g.weight).group in _gi)]
def lowest():
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); m = ev.to_mesh(); z = min((ev.matrix_world @ m.vertices[i].co).z for i in _keep); ev.to_mesh_clear(); return z
goto(); base_low = lowest(); H = wpos('head', True).z
FOOT = {s: (wpos('foot.' + s), wpos('foot.' + s, True), wpos('shin.' + s) - (wpos('thigh.' + s) + wpos('foot.' + s)) / 2) for s in 'LR'}
LEGS = [n for s in 'LR' for n in ('thigh.' + s, 'shin.' + s, 'foot.' + s)]; ARMS = [n for s in 'LR' for n in ('upperarm.' + s, 'forearm.' + s, 'hand.' + s)]
FROT = {s: (W @ PB['foot.' + s].matrix).to_3x3().normalized() for s in 'LR'}
def plant():   # legs solved to the planted ankles; each foot keeps its whole first-pose turn (a matched direction alone let the boot roll onto its edge)
    for s in 'LR':
        an, to, pole = FOOT[s]; two_bone('thigh.' + s, 'shin.' + s, an, pole)
        pb = PB['foot.' + s]; M = W @ pb.matrix; R = FROT[s].to_4x4(); R.translation = M.translation
        S = Matrix.Diagonal(M.to_scale()).to_4x4(); pb.matrix = W.inverted() @ (R @ S); upd()
def arm_to(s, sg, tgt, w_, pole=None):
    q1 = {n: PB[n].rotation_quaternion.copy() for n in ('upperarm.' + s, 'forearm.' + s, 'hand.' + s, 'fingers.' + s)}
    two_bone('upperarm.' + s, 'forearm.' + s, tgt, pole or Vector((sg * .8, .5, -.3)))
    d = (wpos('forearm.' + s, True) - wpos('forearm.' + s)).normalized(); aim('hand.' + s, wpos('hand.' + s) + d)
    turn('fingers.' + s, (1, 0, 0), 0)
    for n, qa in q1.items(): PB[n].rotation_quaternion = qa.slerp(PB[n].rotation_quaternion.copy(), w_)
    upd()
def fist(s, w_):   # curl the fingers into a fist about the hand's own side axis
    hx = (W @ PB['hand.' + s].matrix).to_3x3().col[0].normalized(); rot_about('fingers.' + s, Quaternion(hx, math.radians(75 * w_)), wpos('fingers.' + s))
def claw(s, w_):   # fingers splayed and hooked
    hx = (W @ PB['hand.' + s].matrix).to_3x3().col[0].normalized(); rot_about('fingers.' + s, Quaternion(hx, math.radians(35 * w_)), wpos('fingers.' + s))
order = [b.name for b in PB]; KEY = {b: {'rot': [], 'loc': []} for b in order}
nf = int(round(SECS * FPS))
L = (PB['upperarm.R'].length + PB['forearm.R'].length) * SC
def front_y(z0, band=.04):   # the front of the body (most forward point) at height z0, near the middle
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); m = ev.to_mesh(); mw = ev.matrix_world
    ys = [(mw @ v.co).y for v in m.vertices if abs((mw @ v.co).z - z0) < band and abs((mw @ v.co).x) < .12]
    ev.to_mesh_clear(); return min(ys)
def plant2(off, lift):   # plant(), each foot moved by off[s] and its knee led forward by lift[s] (the stamping steps)
    for s in 'LR':
        an, to, pole = FOOT[s]; an = an + off[s]
        two_bone('thigh.' + s, 'shin.' + s, an, pole + Vector((0, -.3 * lift[s], .2 * lift[s])))
        pb = PB['foot.' + s]; M = W @ pb.matrix; R = FROT[s].to_4x4(); R.translation = M.translation
        S_ = Matrix.Diagonal(M.to_scale()).to_4x4(); pb.matrix = W.inverted() @ (R @ S_); upd()
def belly(dx, dz):   # a point on the front of the belly within reach: dx to the side, dz below the shoulders (arm lengths; the arms are short)
    z = wpos('upperarm.L').z - dz * L; return Vector((dx * L, front_y(z, .05) + .015, z))
goto(); S0 = {s: wpos('upperarm.' + s) for s in 'LR'}; SM = (S0['L'] + S0['R']) / 2
def lerp(a_, b_, x): return a_ * (1 - x) + b_ * x
if MODE == 'shove':    # (w, arms up, tip, push)
    K = [(0, (0, 0, 0, 0)), (.18, (1, 1, 0, 0)), (.36, (1, 1, -.3, 0)), (.50, (1, 1, 1, 1)), (.62, (1, 1, .8, 1)), (.74, (1, 1, -.25, .3)), (.84, (1, .6, .1, 0)), (1, (0, 0, 0, 0))]
elif MODE == 'scrub':  # (w, brush, flick, pat)
    K = [(0, (0, 0, 0, 0)), (.08, (1, 1, 0, 0)), (.60, (1, 1, 0, 0)), (.65, (1, 0, 1, 0)), (.75, (1, 0, 1, 0)), (.80, (1, 0, 0, 1)), (.92, (1, 0, 0, 1)), (1, (0, 0, 0, 0))]
else:
    K = [(0, (1,)), (1, (1,))]
A = .11 * H
for i in range(nf + 1):
    t = i / nf; goto(); k = keys(K, t); w = k[0]
    if MODE == 'shove':
        up, tip, push = k[1:]
        lag = sst(.40, .56, t) - sst(.36, .50, t)     # the left glove a beat late
        turn('pelvis', (1, 0, 0), 15 * tip * w, wpos('pelvis')); plant(); turn('chest', (1, 0, 0), 3 * tip * w, wpos('chest'))
        turn('head', (1, 0, 0), -6 * tip * w); turn('neck', (0, 0, 1), 5 * w * jit(t, 3) * sst(.7, .8, t) * (1 - sst(.9, 1, t)), wpos('neck'))
        for s, sg in (('L', 1), ('R', -1)):
            p_ = push - (.6 * lag if s == 'L' else 0)
            tg = S0[s] + Vector((sg * .10 * L, -(.40 + .65 * p_) * L, -.10 * L + .08 * L * p_))   # gloves drawn back to the chest, then shoved out
            arm_to(s, sg, tg, up * w, Vector((sg * .9, .2, -.6))); claw(s, -.5 * up * w)
    elif MODE == 'walk':
        p = t
        off, lift = {}, {}
        for s, ph in (('L', 0.), ('R', .5)):
            q = (p + ph) % 1; c = math.cos(2 * math.pi * q)
            off[s] = Vector((0, A * c, .045 * H * max(0., math.sin(2 * math.pi * q)))); lift[s] = .25 * max(0., math.sin(2 * math.pi * q))
        sw = math.sin(2 * math.pi * p)
        move_pelvis(Vector((-.022 * H * sw, 0, -.012 * H + .008 * H * abs(math.cos(2 * math.pi * p)))))
        turn('pelvis', (0, 1, 0), 5 * sw, wpos('pelvis')); turn('pelvis', (0, 0, 1), -6 * math.cos(2 * math.pi * p), wpos('pelvis'))
        plant2(off, lift)
        turn('chest', (0, 1, 0), -7 * sw, wpos('chest')); turn('chest', (0, 0, 1), 5 * math.cos(2 * math.pi * p), wpos('chest'))
        for s, sg in (('L', 1), ('R', -1)):
            c = math.cos(2 * math.pi * (p + (.5 if s == 'L' else 0)))
            arm_to(s, sg, S0[s] + Vector((sg * .30 * L, -.18 * L + .10 * L * c, -.80 * L)), 1., Vector((sg * .9, .2, .2)))
    else:
        brush, flick, pat = k[1:]
        plant()
        # v2 (5 Dec, owner: "the arm is going through the body"): no arm crosses the body any more; each glove stays on its own
        # side, a hand's width out from the puffy suit
        def front(s, sg, z, out=.11): return Vector((sg * out * H, front_y(z, .09) - .02 * H, z))
        ztop, zlow = wpos('chest').z + .06 * H, (wpos('thigh.L').z + wpos('shin.L').z) / 2
        if brush > 0:   # both gloves brush down the front of the suit, chest to thighs, twice
            u = (2 * sst(.08, .60, t)) % 1; d_ = sst(0, .75, u) if u < .75 else 1 - sst(.75, 1, u)
            for s, sg in (('L', 1), ('R', -1)):
                arm_to(s, sg, front(s, sg, lerp(ztop, zlow, d_)), brush * w, Vector((sg * .9, .2, -.4)))
            turn('chest', (1, 0, 0), 10 * d_ * brush * w, wpos('chest')); turn('head', (1, 0, 0), 18 * brush * w)
        if flick > 0:   # flicks the dirt off both gloves, out to the sides
            for s, sg in (('L', 1), ('R', -1)):
                arm_to(s, sg, S0[s] + Vector((sg * .55 * L, -.35 * L, -.55 * L)), flick * w, Vector((sg * .6, .3, -1)))
                turn('hand.' + s, (1, 0, 0), 35 * flick * w * jit(t, 7, sg)); claw(s, -.6 * flick * w)
        if pat > 0:     # pats both thighs, twice
            u = (2.4 * t * SECS) % 1
            for s, sg in (('L', 1), ('R', -1)):
                tg = front(s, sg, zlow + .03 * H * abs(math.sin(2 * math.pi * u)), .12)
                arm_to(s, sg, tg, pat * w, Vector((sg * .9, .2, -.4)))
            turn('chest', (1, 0, 0), 12 * pat * w, wpos('chest')); turn('head', (1, 0, 0), 14 * pat * w)
    upd()
    lo = lowest()                                    # never below the ground (in the walk too)
    if lo < base_low - .002: move_pelvis(Vector((0, 0, base_low - lo)))
    for b in order:
        q = PB[b].rotation_quaternion; KEY[b]['rot'].append([q.x, q.y, q.z, q.w])
        if b == 'pelvis': KEY[b]['loc'].append(list(PB[b].location))
for b in order:
    for i in range(1, len(KEY[b]['rot'])):
        if sum(x * y for x, y in zip(KEY[b]['rot'][i], KEY[b]['rot'][i - 1])) < 0: KEY[b]['rot'][i] = [-x for x in KEY[b]['rot'][i]]
KEY = {b: v for b, v in KEY.items() if not b.startswith(('weapon_', 'armor_')) and not b.endswith(('_tip', '_grip1', '_grip2', '_grip_low'))}
json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': SECS, 'bones': KEY, 'wdir': None}, open(out, 'w'))
print('HAZMAT', MODE, 'frames', nf, 'seconds', SECS, '->', out)
