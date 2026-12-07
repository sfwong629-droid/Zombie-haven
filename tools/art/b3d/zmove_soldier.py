# zmove_soldier.py -- RAW.glb MODE OUT.json [WALKER.glb WALKER_DOWN.json] : the Soldiers' moves (new kinds; 14-ZOMBIE-MOVES.md;
# previews for W216 and W239, made by hand, not in the game). Quarantine Command troops on Ration Pack Forever. No guns.
# The male Soldier (zombie_soldier_m):
# MODE barge (clip soldier_barge, 1.6 s, his attack): a shoulder-first barge, the right shoulder tucked forward, a drive from the legs,
#   then the head lunges in for a bite. Starts and ends on today's attack's first pose; feet planted.
# MODE march (clip soldier_march, 1.2 s, a loop of two steps, his walk): in step, knees high, arms swung stiff front and back, upright.
#   On the spot (the game moves him).
# MODE salute (clip soldier_salute, 3.0 s, his extra move, W239): stands to attention, chest up, right hand to the helmet's brim, holds it,
#   snaps it down, then a twitch of the head. Starts and ends on idle; feet planted.
# The female Soldier, the squad's medic (zombie_soldier_f):
# MODE shove (clip soldier_shove, 1.2 s, her attack): a short two-hand shove. Starts and ends on today's attack's first pose.
# MODE tend (clip soldier_tend, 4.6 s, her trick): a walker lies on its back in front of her; she bends, takes it under the arms and drags
#   it back toward her, then crouches and pats it down, chest and sides. The walker is a prop in the preview (propfx.py kind "body",
#   dragged: each sample carries '_loc'). Starts and ends on idle; feet planted.
# MODE bandage (clip soldier_bandage, 3.2 s, her extra move, W239): winds a bandage round her own left forearm, held well out in front,
#   the right hand circling it three times, then pats it and tugs it tight. Starts and ends on idle; feet planted.
# Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, MODE, out = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['zombie_attack' if MODE in ('barge', 'shove') else 'idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
SECS = float(os.environ.get('ZH_SECS', {'barge': 1.6, 'march': 1.2, 'salute': 3.0, 'shove': 1.2, 'tend': 4.6, 'bandage': 3.2}[MODE]))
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
SNAP = {b.name: (b.rotation_quaternion.copy(), b.location.copy(), b.scale.copy()) for b in PB}   # the first pose, put back by hand each frame:
# not every bone has a key in her clips, and a crouch left in an unkeyed bone carried over to the next frames
def reset():
    for b in PB: b.rotation_quaternion, b.location, b.scale = SNAP[b.name]
    upd()
def lerp(a_, b_, x): return a_ * (1 - x) + b_ * x
PROP = None
if MODE == 'barge':      # (w, tuck, drive, bite)
    K = [(0, (0, 0, 0, 0)), (.20, (1, 1, 0, 0)), (.34, (1, 1, -.3, 0)), (.50, (1, 1, 1, 0)), (.62, (1, .6, .8, 1)), (.74, (1, .3, .5, .6)), (1, (0, 0, 0, 0))]
elif MODE == 'march':
    K = [(0, (1,)), (1, (1,))]
elif MODE == 'salute':   # (w, attention, hand up)
    K = [(0, (0, 0, 0)), (.12, (1, 1, 0)), (.24, (1, 1, 1)), (.62, (1, 1, 1)), (.68, (1, 1, 0)), (.82, (1, .6, 0)), (1, (0, 0, 0))]
elif MODE == 'shove':    # (w, draw, push)
    K = [(0, (0, 0, 0)), (.25, (1, 1, 0)), (.45, (1, 0, 1)), (.60, (1, 0, 1)), (1, (0, 0, 0))]
elif MODE == 'bandage':  # (w, arm out, wind, pat)
    K = [(0, (0, 0, 0, 0)), (.12, (1, 1, 0, 0)), (.16, (1, 1, 1, 0)), (.66, (1, 1, 1, 0)), (.72, (1, 1, 0, 1)), (.88, (1, 1, 0, 1)), (1, (0, 0, 0, 0))]
else:                    # tend: (w, bend, grip, drag, crouch, pat)
    wsrc = a[3] if len(a) > 3 else os.path.join(os.path.dirname(src), 'walker.raw.glb')
    WD = json.load(open(a[4] if len(a) > 4 else os.path.join(os.path.dirname(src), 'walker_down.json')))
    FL = WD['FL']; P = {n: Vector(v) for n, v in WD['pts'][str(FL)].items()}
    OFF0 = Vector((-P['chest'].x, -.70 * H - P['chest'].y, 0)); DRAG = Vector((0, .14 * H, 0))
    K = [(0, (0, 0, 0, 0, 0, 0)), (.14, (1, 1, 0, 0, 0, 0)), (.20, (1, 1, 1, 0, 0, 0)), (.48, (1, 1, 1, 1, 0, 0)), (.54, (1, .6, 0, 1, 0, 0)),
         (.62, (1, 0, 0, 1, 1, 0)), (.66, (1, 0, 0, 1, 1, 1)), (.86, (1, 0, 0, 1, 1, 1)), (.90, (1, 0, 0, 1, .4, 0)), (1, (0, 0, 0, 1, 0, 0))]
    PROP = {'kind': 'body', 'glb': os.path.abspath(wsrc), 'yaw': 90, 'loc': list(OFF0), 'H': H, 'pos': []}
A = .10 * H
for i in range(nf + 1):
    t = i / nf; goto(); reset(); k = keys(K, t); w = k[0]
    if MODE == 'barge':
        tuck, drive, bite = k[1:]
        move_pelvis(Vector((0, -.03 * H * drive * w, -.03 * H * (tuck + abs(drive)) * .5 * w)))
        turn('pelvis', (0, 0, 1), 10 * tuck * w, wpos('pelvis')); turn('pelvis', (1, 0, 0), 8 * drive * w, wpos('pelvis')); plant()
        turn('chest', (0, 0, 1), 26 * tuck * w, wpos('chest')); turn('chest', (1, 0, 0), 12 * drive * w, wpos('chest'))
        turn('chest', (0, 1, 0), -8 * tuck * w, wpos('chest'))        # the right shoulder dips in front
        turn('neck', (1, 0, 0), 22 * bite * w, wpos('neck')); turn('head', (1, 0, 0), -10 * bite * w); turn('head', (0, 0, 1), -20 * tuck * w)
        arm_to('R', -1, S0['R'] + Vector((-.25 * L, -.35 * L, -.60 * L)), tuck * w, Vector((-.9, .2, -.4))); fist('R', tuck * w)
        arm_to('L', 1, S0['L'] + Vector((.20 * L, -.55 * L, -.40 * L)), tuck * w, Vector((.9, .2, -.4))); fist('L', .7 * tuck * w)
    elif MODE == 'march':
        off, lift = {}, {}
        for s, ph in (('L', 0.), ('R', .5)):
            q = (t + ph) % 1; c = math.cos(2 * math.pi * q); up = max(0., math.sin(2 * math.pi * q))
            off[s] = Vector((0, A * c, .09 * H * up ** .8)); lift[s] = .9 * up
        move_pelvis(Vector((0, 0, -.015 * H + .01 * H * abs(math.cos(2 * math.pi * t))))); plant2(off, lift)
        turn('chest', (1, 0, 0), -4, wpos('chest')); turn('head', (1, 0, 0), -4)
        for s, sg in (('L', 1), ('R', -1)):
            c = math.cos(2 * math.pi * (t + (.5 if s == 'L' else 0)))
            arm_to(s, sg, S0[s] + Vector((sg * .08 * L, -.45 * L * c, -.82 * L + .12 * L * abs(c))), 1., Vector((sg * .4, .3, -1))); fist(s, .6)
    elif MODE == 'salute':
        att, up = k[1], k[2]
        plant(); turn('chest', (1, 0, 0), -7 * att * w, wpos('chest')); turn('head', (1, 0, 0), -6 * att * w)
        for s, sg in (('L', 1), ('R', -1)):      # arms straight down at the sides
            arm_to(s, sg, S0[s] + Vector((sg * .10 * L, .02 * L, -.97 * L)), att * w, Vector((sg * .3, .3, -1)))
        if up > 0:
            hd, ht = wpos('head'), wpos('head', True); brim = lerp(hd, ht, .75) + Vector((-.10 * H, -.10 * H, 0))
            arm_to('R', -1, brim, up * w, Vector((-1, .3, -.3)))
        tw = sst(.84, .88, t) * (1 - sst(.90, .96, t)); turn('head', (0, 0, 1), 14 * tw * w)
    elif MODE == 'shove':
        dr, pu = k[1], k[2]
        turn('pelvis', (1, 0, 0), 8 * pu * w, wpos('pelvis')); plant(); turn('chest', (1, 0, 0), (-4 * dr + 8 * pu) * w, wpos('chest'))
        for s, sg in (('L', 1), ('R', -1)):
            tg = S0[s] + Vector((sg * .10 * L, -(.40 + .62 * pu) * L, -.12 * L + .06 * L * pu))
            arm_to(s, sg, tg, w, Vector((sg * .9, .2, -.6))); claw(s, -.5 * pu * w)
    elif MODE == 'bandage':
        ao, wind, pat = k[1:]
        plant()
        fa = S0['L'] + Vector((-.02 * L, -.95 * L, -.40 * L))                   # her left forearm held well out in front
        arm_to('L', 1, fa, ao * w, Vector((.9, .2, -.6))); turn('hand.L', (0, 1, 0), -40 * ao * w)
        f1, f2 = wpos('forearm.L'), wpos('hand.L'); ax = (f2 - f1).normalized()
        u = sst(.16, .66, t); ang = 2 * math.pi * 3 * u; along = lerp(f1, f2, .35 + .45 * u)
        e1 = ax.cross(Vector((0, 0, 1))).normalized(); e2 = ax.cross(e1).normalized()
        ring = along + (e1 * math.cos(ang) + e2 * math.sin(ang)) * .055 * H
        if ring.y > along.y + .01 * H: ring = along + (e1 * math.cos(ang) - e2 * abs(math.sin(ang))) * .055 * H   # stays on the side away from her
        patp = lerp(f1, f2, .6) + Vector((0, 0, .03 * H + .02 * H * abs(math.sin(2 * math.pi * 3 * sst(.72, .88, t)))))
        tg = ring if wind > 0 else patp
        arm_to('R', -1, lerp(S0['R'] + Vector((-.1 * L, -.3 * L, -.9 * L)), tg, (wind + pat) * w), ao * w, Vector((-.9, .2, -.6)))
        turn('neck', (1, 0, 0), 14 * ao * w, wpos('neck')); turn('head', (1, 0, 0), 10 * ao * w)
    else:
        bend, grip, drag, cr, pat = k[1:]
        off = OFF0 + DRAG * sst(.20, .48, t); pts = {n: v + off for n, v in P.items()}
        lean = 30 * bend - 14 * grip * drag * (1 - cr)
        move_pelvis(Vector((0, .02 * H * grip * drag * w, -(.10 * bend + .22 * cr) * H * w)))
        turn('pelvis', (1, 0, 0), (22 * bend + 20 * cr) * w, wpos('pelvis')); plant()
        turn('chest', (1, 0, 0), (lean + 22 * cr) * w, wpos('chest')); turn('head', (1, 0, 0), (14 * bend + 14 * cr) * w)
        if bend + grip > 0:
            for s, sg in (('L', 1), ('R', -1)):   # under its arms: either side of its chest, at its shoulders
                tg = pts['chest'] + Vector((sg * .10 * H, .03 * H, .05 * H))
                arm_to(s, sg, tg, max(bend, grip) * w, Vector((sg * .7, .3, -.7))); fist(s, .6 * grip * w)
        if pat > 0:
            u = (2.6 * t * SECS) % 1; side = 1 if int(2.6 * t * SECS) % 2 else -1
            tg = pts['chest'] + Vector((side * .08 * H, .02 * H, .07 * H + .03 * H * abs(math.sin(math.pi * u))))
            for s, sg in (('L', 1), ('R', -1)):
                arm_to(s, sg, tg + Vector((sg * .05 * H, 0, 0)), pat * w, Vector((sg * .7, .3, -.7))); claw(s, -.4 * pat * w)
        PROP['pos'].append(dict(WD['basis'][str(FL)], _loc=list(off)))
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
if PROP: json.dump(PROP, open(out[:-5] + '.prop.json', 'w'))
print('SOLDIER', MODE, 'frames', nf, 'seconds', SECS, '->', out)
