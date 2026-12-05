# zmove_lineman.py -- RAW.glb MODE OUT.json : the Lineman's moves (a new kind; 14-ZOMBIE-MOVES.md; previews for W216 and W239, made by hand,
# not in the game). No props: the first versions (tear down a cable, grab a live wire) were turned down, 5 Dec ("there isn't any electrical
# wire around the zombie all the time"), so both moves work with nothing near him.
# MODE wrench (clip lineman_wrench, 2.0 s, its attack): both hands clamp on the target at chest height, shoulder width apart, he braces and
#   wrenches it down to his right, regrips, then tears it down hard to his left (how he pulls down a fence or a cable, done to a person).
#   Starts and ends on today's attack's first pose; feet planted.
# MODE scan (clip lineman_scan, 3.2 s, the extra move, W239: he still goes to the power): taps his hard hat twice, shades his eyes and looks
#   up, traces an overhead line across the sky with a pointing finger from his left to his right, then points ahead and nods.
#   Starts and ends on idle; feet planted.
# v3 options for the attack (owner, 5 Dec, 15:09: the wrench "looks a bit weird still"; it gripped empty air):
# MODE butt (clip lineman_butt, 1.6 s): grabs the target by both shoulders, pulls it in, draws his head back and slams his hard hat into it.
# MODE shake (clip lineman_shake, 1.8 s): grabs the target by both shoulders, shakes it hard side to side, then shoves it away with both hands.
#   Both start and end on today's attack's first pose; feet planted.
# Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, MODE, out = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['zombie_attack' if MODE in ('wrench', 'butt', 'shake') else 'idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
SECS = float(os.environ.get('ZH_SECS', {'wrench': 2.0, 'scan': 3.2, 'butt': 1.6, 'shake': 1.8}[MODE]))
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
if MODE == 'wrench':   # (w, reach, grip, lean, pull, twist, crouch)
    K = [(0, (0, 0, 0, 0, 0, 0, 0)), (.16, (1, 1, 0, 2, 0, 0, .2)), (.22, (1, 1, 1, 4, 0, 0, .4)), (.38, (1, 1, 1, -14, 1, -24, .5)),
         (.48, (1, 1, 1, 2, .2, 0, .5)), (.64, (1, 1, 1, -16, 1.3, 28, .7)), (.76, (1, 1, 1, -12, 1.2, 24, .6)), (.88, (1, .5, 0, -2, .4, 6, .2)), (1, (0, 0, 0, 0, 0, 0, 0))]
    G0 = SM + Vector((0, -.95 * L, -.2 * L))
elif MODE in ('butt', 'shake'):
    if MODE == 'butt':  # (w, reach, grip, pullin, cock, butt, shake, shove)
        K = [(0, (0,) * 8), (.18, (1, 1, 0, 0, 0, 0, 0, 0)), (.24, (1, 1, 1, 0, 0, 0, 0, 0)), (.40, (1, 1, 1, 1, 1, 0, 0, 0)), (.50, (1, 1, 1, 1.1, 0, 1, 0, 0)),
             (.62, (1, 1, 1, 1, 0, .8, 0, 0)), (.80, (1, .6, 0, .3, 0, .1, 0, 0)), (1, (0,) * 8)]
    else:
        K = [(0, (0,) * 8), (.16, (1, 1, 0, 0, 0, 0, 0, 0)), (.22, (1, 1, 1, .3, 0, 0, 0, 0)), (.28, (1, 1, 1, .4, 0, 0, 1, 0)), (.66, (1, 1, 1, .4, 0, 0, 1, 0)),
             (.72, (1, 1, 1, .6, 0, 0, 0, 0)), (.80, (1, 1, 0, 0, 0, 0, 0, 1)), (.88, (1, 1, 0, 0, 0, 0, 0, 1)), (1, (0,) * 8)]
    G0 = SM + Vector((0, -.95 * L, -.12 * L))
else:                  # (w, tap, shade, trace, point)
    K = [(0, (0, 0, 0, 0, 0)), (.10, (1, 1, 0, 0, 0)), (.26, (1, 1, 0, 0, 0)), (.32, (1, 0, 1, 0, 0)), (.54, (1, 0, 1, 0, 0)), (.60, (1, 0, 0, 1, 0)),
         (.80, (1, 0, 0, 1, 0)), (.85, (1, 0, 0, 0, 1)), (.93, (1, 0, 0, 0, 1)), (1, (0, 0, 0, 0, 0))]
for i in range(nf + 1):
    t = i / nf; goto(); k = keys(K, t); w = k[0]
    if MODE == 'wrench':
        reach, grip, lean, pull, tw, cr = k[1:]
        move_pelvis(Vector((0, .03 * H * cr, -.06 * H * cr)))
        turn('pelvis', (1, 0, 0), lean * .35 * w, wpos('pelvis')); turn('pelvis', (0, 0, 1), tw * .35 * w, wpos('pelvis')); plant()
        turn('chest', (1, 0, 0), lean * .65 * w, wpos('chest')); turn('chest', (0, 0, 1), tw * .65 * w, wpos('chest'))
        turn('head', (1, 0, 0), -lean * .3 * w); turn('head', (0, 0, 1), -tw * .3 * w)
        if grip > .5: turn('neck', (0, 0, 1), 4 * grip * w * jit(t, 9), wpos('neck'))     # a snarl of effort while he pulls
        Gt = G0 + pull * Vector((0, .30 * L, -.40 * L)) + Vector((tw / 26 * .30 * L, 0, 0))
        for s, sg in (('L', 1), ('R', -1)):
            tg = Gt + Vector((sg * .12 * H, 0, 0))
            arm_to(s, sg, tg, reach * w, Vector((sg * .9, .3, -.4))); claw(s, (1 - grip) * reach * w); fist(s, grip * w)
    elif MODE in ('butt', 'shake'):
        reach, grip, pin, cock, butt, shk, shove = k[1:]
        sh_ = math.sin(2 * math.pi * 4.2 * t * SECS) * shk
        move_pelvis(Vector((0, -.02 * H * butt * w, -.015 * H * butt * w)))   # forward and a little down, so the back leg still reaches its planted foot
        turn('pelvis', (1, 0, 0), (6 * butt - 3 * cock + 6 * shove) * w, wpos('pelvis')); plant()
        turn('chest', (1, 0, 0), (-12 * cock + 26 * butt + 14 * shove) * w, wpos('chest')); turn('chest', (0, 0, 1), 18 * sh_ * w, wpos('chest'))
        turn('neck', (1, 0, 0), (-22 * cock + 24 * butt) * w, wpos('neck')); turn('head', (1, 0, 0), (-10 * cock + 16 * butt) * w)
        turn('head', (0, 0, 1), -14 * sh_ * w); turn('head', (0, 1, 0), 8 * sh_ * w)
        Gt = G0 + Vector((.26 * L * sh_, .30 * L * pin + .08 * L * abs(sh_), 0)) + Vector((0, -.70 * L * shove, .08 * L * shove))
        for s, sg in (('L', 1), ('R', -1)):
            tg = Gt + Vector((sg * .15 * H, 0, 0))
            arm_to(s, sg, tg, reach * w, Vector((sg * .9, .3, -.3))); fist(s, grip * w * .8); claw(s, shove * w)
    else:
        tap, shade, trace, point = k[1:]
        plant()
        if tap > 0:   # two taps on the side of his hard hat
            hh = wpos('head', True) + Vector((-.12 * H, -.02 * H, -.02 * H - .025 * H * abs(math.sin(2 * math.pi * 2 * sst(.10, .26, t)))))
            arm_to('R', -1, hh, tap * w, Vector((-.9, .3, -.2))); fist('R', .5 * tap * w)
            turn('head', (0, 1, 0), -6 * tap * w)
        if shade > 0:  # the flat hand at his brow, looking up and from his left to his right
            ph = sst(.32, .54, t); turn('head', (1, 0, 0), -18 * shade * w); turn('head', (0, 0, 1), (18 - 36 * ph) * shade * w)
            hd, ht = wpos('head'), wpos('head', True); brow = lerp(hd, ht, .55) + Vector((-.03 * H, -.15 * H, 0))
            arm_to('R', -1, brow, shade * w, Vector((-.9, .2, -.1)))
        if trace > 0:  # a pointing finger traces the line overhead, from his left to his right
            a = math.radians(40 - 90 * sst(.60, .80, t)); e = math.radians(48)
            d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
            arm_to('R', -1, S0['R'] + d * L * 1.05, trace * w, Vector((-.9, .2, -.4)))
            turn('head', (1, 0, 0), -22 * trace * w); turn('head', (0, 0, 1), math.degrees(a) * .6 * trace * w)
        if point > 0:  # points ahead, nods
            arm_to('R', -1, S0['R'] + Vector((-.15 * L, -1.0 * L, .05 * L)), point * w, Vector((-.9, .2, -.4)))
            turn('head', (1, 0, 0), 12 * abs(math.sin(2 * math.pi * (t - .85) / .08)) * point * w)
    upd()
    lo = lowest()
    if lo < base_low - .002: move_pelvis(Vector((0, 0, base_low - lo)))
    for b in order:
        q = PB[b].rotation_quaternion; KEY[b]['rot'].append([q.x, q.y, q.z, q.w])
        if b == 'pelvis': KEY[b]['loc'].append(list(PB[b].location))
for b in order:
    for i in range(1, len(KEY[b]['rot'])):
        if sum(x * y for x, y in zip(KEY[b]['rot'][i], KEY[b]['rot'][i - 1])) < 0: KEY[b]['rot'][i] = [-x for x in KEY[b]['rot'][i]]
KEY = {b: v for b, v in KEY.items() if not b.startswith(('weapon_', 'armor_')) and not b.endswith(('_tip', '_grip1', '_grip2', '_grip_low'))}
json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': SECS, 'bones': KEY, 'wdir': None}, open(out, 'w'))
print('LINEMAN', MODE, 'frames', nf, 'seconds', SECS, '->', out)
