# zmove_lineman.py -- RAW.glb MODE OUT.json : the Lineman's moves (a new kind; 14-ZOMBIE-MOVES.md; previews for W216 and W239, made by hand,
# not in the game). Each writes OUT[:-5] + '.prop.json' (kind "cable", propfx.py) so the preview draws the cable he works on.
# MODE tear (clip lineman_tear, 2.4 s, its attack, "tear down"): he reaches out and grips a cable strung from a post in front with both
#   hands, braces, wrenches it back to his right, regrips, then yanks it hard to his left: it tears off the post with a few sparks and the
#   loose end drops. Starts and ends on today's attack's first pose; feet planted.
# MODE zap (clip lineman_zap, 3.0 s, the extra move, W239): grabs the end of a fallen power line hanging in front of him, a shock jolts him all over
#   (sparks at his hand), he lets go, shakes the hand out, rolls his neck and nods: it didn't hurt him (the electric fence doesn't).
#   Starts and ends on idle; feet planted.
# Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, MODE, out = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['zombie_attack' if MODE == 'tear' else 'idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
SECS = float(os.environ.get('ZH_SECS', {'tear': 2.4, 'zap': 3.0}[MODE]))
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
def gnd(p, dz=.012): return Vector((p.x, p.y, base_low + dz * H))
def lerp(a_, b_, x): return a_ * (1 - x) + b_ * x
if MODE == 'tear':     # (w, reach, grip, lean, pull, twist, crouch, torn)
    K = [(0, (0, 0, 0, 0, 0, 0, 0, 0)), (.14, (1, 1, 0, 0, 0, 0, 0, 0)), (.22, (1, 1, 1, 4, 0, 0, .3, 0)), (.30, (1, 1, 1, 6, -.1, 0, .6, 0)),
         (.44, (1, 1, 1, -16, 1, -22, .6, 0)), (.54, (1, 1, 1, 4, .1, 0, .6, 0)), (.68, (1, 1, 1, -24, 1.3, 26, .7, 0)), (.72, (1, 1, 1, -26, 1.4, 28, .7, 1)),
         (.84, (1, .6, 0, -6, .6, 12, .4, 1)), (1, (0, 0, 0, 0, 0, 0, 0, 1))]
    G0 = SM + Vector((0, -.95 * L, -.35 * L)); A0 = G0 + Vector((0, -.42 * H, .03 * H))
    POST = [list(gnd(A0 + Vector((0, -.02 * H, 0)), 0)), list(A0 + Vector((0, -.02 * H, .08 * H)))]
    RL, RR = G0 + Vector((0, -.05 * H, -.06 * H)), G0 + Vector((0, .05 * H, -.09 * H))
else:                  # (w, reach, jolt, shake, roll, nod)
    K = [(0, (0, 0, 0, 0, 0, 0)), (.16, (1, 1, 0, 0, 0, 0)), (.22, (1, 1, 1, 0, 0, 0)), (.48, (1, 1, 1, 0, 0, 0)), (.54, (1, 0, 0, 1, 0, 0)), (.72, (1, 0, 0, 1, 0, 0)),
         (.76, (1, 0, 0, 0, 1, 0)), (.88, (1, 0, 0, 0, 1, 0)), (.92, (1, 0, 0, 0, 0, 1)), (1, (0, 0, 0, 0, 0, 0))]
    E0 = S0['R'] + Vector((-.45 * L, -.60 * L, -.02 * L)); TOP = E0 + Vector((.05 * H, -.25 * H, 1.3 * H))   # a fallen live wire hangs from above, its end in front of his right shoulder
CABLE = []; DROP = None
for i in range(nf + 1):
    t = i / nf; goto(); k = keys(K, t); w = k[0]; spark = None
    if MODE == 'tear':
        reach, grip, lean, pull, tw, cr, torn = k[1:]
        move_pelvis(Vector((0, .03 * H * cr, -.06 * H * cr)))
        turn('pelvis', (1, 0, 0), lean * .35 * w, wpos('pelvis')); turn('pelvis', (0, 0, 1), tw * .35 * w, wpos('pelvis')); plant()
        turn('chest', (1, 0, 0), lean * .65 * w, wpos('chest')); turn('chest', (0, 0, 1), tw * .65 * w, wpos('chest'))
        turn('head', (1, 0, 0), -lean * .35 * w); turn('head', (0, 0, 1), -tw * .3 * w)
        Gt = G0 + pull * Vector((0, .40 * L, -.12 * L)) + Vector((tw / 26 * .22 * L, 0, 0))
        for s, sg, dy, rest in (('L', 1, -.05, RL), ('R', -1, .05, RR)):
            tg = lerp(rest, Gt + Vector((0, dy * H, 0)), grip)
            arm_to(s, sg, tg, reach * w, Vector((sg * .9, .3, -.4))); fist(s, grip * w)
    else:
        reach, jolt, shake, roll, nod = k[1:]; j = jolt * w
        move_pelvis(Vector((0, 0, -.012 * H * j * (1 + jit(t, 12))))); plant()
        turn('chest', (1, 0, 0), 5 * j * jit(t, 13), wpos('chest')); turn('chest', (0, 0, 1), 6 * j * jit(t, 11, .5), wpos('chest'))
        turn('chest', (0, 1, 0), -6 * reach * w, wpos('chest'))                      # leans a little into the reach
        turn('neck', (1, 0, 0), (-10 * j + 9 * j * jit(t, 14, 1)), wpos('neck')); turn('head', (0, 0, 1), 8 * j * jit(t, 10, 2))
        arm_to('R', -1, E0 + Vector((.01 * H * jit(t, 15), 0, .008 * H * jit(t, 13, .3))) * j, reach * w, Vector((-.9, .3, -.4)))
        claw('R', reach * w)
        arm_to('L', 1, S0['L'] + Vector((.85 * L, -.15 * L, -.15 * L + .06 * L * jit(t, 12, .7))), j, Vector((.2, .3, -1))); claw('L', -1.2 * j)
        if shake > 0:
            arm_to('R', -1, S0['R'] + Vector((-.15 * L, -.6 * L, -.55 * L)), shake * w, Vector((-.9, .3, -.3)))
            turn('hand.R', (1, 0, 0), 40 * shake * w * jit(t, 6)); turn('forearm.R', (0, 0, 1), 10 * shake * w * jit(t, 6, .4))
            turn('head', (1, 0, 0), 16 * shake * w); turn('head', (0, 0, 1), -12 * shake * w)
        if roll > 0:
            ang = 2 * math.pi * sst(.76, .88, t)
            turn('neck', (0, 1, 0), 20 * math.sin(ang) * roll * w, wpos('neck')); turn('neck', (1, 0, 0), 12 * (1 - math.cos(ang)) * .5 * roll * w, wpos('neck'))
        if nod > 0: turn('head', (1, 0, 0), 12 * abs(math.sin(2 * math.pi * (t - .88) / .08)) * nod * w)
        if j > .05: spark = (wpos('fingers.R'), j)
    upd()
    lo = lowest()
    if lo < base_low - .002: move_pelvis(Vector((0, 0, base_low - lo)))
    # the cable's points for this frame (prop "cable")
    if MODE == 'tear':
        hL, hR = wpos('fingers.L'), wpos('fingers.R')
        if torn > 0 and DROP is None and grip < .99: DROP = (hL.copy(), hR.copy())
        f = sst(.70, .86, t); A = lerp(A0, gnd(A0 + Vector((.08 * H, .2 * H, 0))), f)
        if grip > .99 or DROP is None: PL, PR = lerp(RL, hL, grip), lerp(RR, hR, grip)
        else: d_ = sst(.74, .9, t); PL, PR = lerp(DROP[0], gnd(DROP[0]), d_), lerp(DROP[1], gnd(DROP[1]), d_)
        if torn > 0 and t < .80: spark = (lerp(A0, A, .2), 1 - sst(.70, .80, t))
        mid = (A + PL) / 2 - Vector((0, 0, .03 * H * (1 - .8 * pull * grip) + .08 * H * f))
        t1 = PR + Vector((-.22 * H, .10 * H, -.24 * H)); t1.z = max(t1.z, base_low + .012 * H); t2 = gnd(PR + Vector((-.40 * H, .25 * H, 0)))   # the slack falls to his right, clear of his legs
        P = [A, mid, PL, PR, t1, t2]; post = POST
    else:
        hR = wpos('fingers.R'); g = sst(.17, .22, t) * (1 - sst(.47, .52, t))   # the line dips only while his hand is on it
        END = lerp(E0 + Vector((.02 * H * math.sin(9 * t), .015 * H * math.cos(7 * t), 0)), hR, g)   # it sways a little when free
        P = [lerp(TOP, END, f_) + Vector((0, .05 * H * math.sin(math.pi * f_), 0)) for f_ in (0, .3, .6, .85, 1)]; post = None
    CABLE.append({'p': [[round(c, 4) for c in p] for p in P], 's': list(spark[0]) if spark else None, 'sa': round(spark[1], 3) if spark else 0, 'post': post})
    for b in order:
        q = PB[b].rotation_quaternion; KEY[b]['rot'].append([q.x, q.y, q.z, q.w])
        if b == 'pelvis': KEY[b]['loc'].append(list(PB[b].location))
for b in order:
    for i in range(1, len(KEY[b]['rot'])):
        if sum(x * y for x, y in zip(KEY[b]['rot'][i], KEY[b]['rot'][i - 1])) < 0: KEY[b]['rot'][i] = [-x for x in KEY[b]['rot'][i]]
KEY = {b: v for b, v in KEY.items() if not b.startswith(('weapon_', 'armor_')) and not b.endswith(('_tip', '_grip1', '_grip2', '_grip_low'))}
json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': SECS, 'bones': KEY, 'wdir': None}, open(out, 'w'))
json.dump({'kind': 'cable', 'r': .016 * H, 'H': H, 'pos': CABLE}, open(out[:-5] + '.prop.json', 'w'))
print('LINEMAN', MODE, 'frames', nf, 'seconds', SECS, '->', out)
