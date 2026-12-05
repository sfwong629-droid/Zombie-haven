# zmove_bilespewer.py -- RAW.glb MODE OUT.json : the Bile Spewer's moves (a new kind; 14-ZOMBIE-MOVES.md; previews for W216 and W239, made by hand,
# not in the game). Each writes OUT[:-5] + '.prop.json' (kind "stream") so the preview draws the bile (propfx.py).
# MODE spray (clip bilespewer_spray, 2.2 s, its attack): he bends double with both hands on his belly, heaves twice, then a stream of bile
#   pours from his mouth and is swept from his right to his left and back while he heaves; he straightens. The stream starts at about
#   0.75 s. Starts and ends on today's attack's first pose; feet planted.
# MODE gurgle (clip bilespewer_gurgle, 2.8 s, the extra move, W239): his belly rumbles: both hands rub it, two hiccups jolt him, then a
#   burp throws his head forward with a small splash. Starts and ends on idle; feet planted.
# Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, MODE, out = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['zombie_attack' if MODE == 'spray' else 'idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
SECS = float(os.environ.get('ZH_SECS', {'spray': 2.2, 'gurgle': 2.8}[MODE]))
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
if MODE == 'spray':    # (w, bend, hands on belly, heave, pour)
    K = [(0, (0, 0, 0, 0, 0)), (.14, (1, 1, 1, 0, 0)), (.30, (1, 1, 1, 1, 0)), (.34, (1, 1, 1, 1, 1)), (.80, (1, 1, 1, 1, 1)), (.86, (1, .8, .7, 0, 0)), (1, (0, 0, 0, 0, 0))]
else:                  # (w, rub, hiccups, burp)
    K = [(0, (0, 0, 0, 0)), (.10, (1, 1, 0, 0)), (.40, (1, 1, 0, 0)), (.46, (1, .6, 1, 0)), (.66, (1, .6, 1, 0)), (.72, (1, .4, 0, 1)), (.86, (1, .4, 0, 1)), (1, (0, 0, 0, 0))]
# the mouth, found once on the rest pose: the front-most point of the head near its middle, kept in head space
goto()
_HM = (W @ PB['head'].matrix); _hz0, _hz1 = wpos('head').z, wpos('head', True).z
_dg = bpy.context.evaluated_depsgraph_get(); _ev = body.evaluated_get(_dg); _me = _ev.to_mesh()
_cand = [(_ev.matrix_world @ v.co) for v in _me.vertices]
_cand = [p for p in _cand if abs(p.x) < .03 * H and _hz0 + .15 * (_hz1 - _hz0) < p.z < _hz0 + .5 * (_hz1 - _hz0)]
_ev.to_mesh_clear()
_mw = min(_cand, key=lambda p: p.y) if _cand else wpos('head') + Vector((0, -.08 * H, .03 * H))
MOUTH = _HM.inverted() @ (_mw + Vector((0, -.01 * H, 0))); FWD = _HM.to_3x3().inverted() @ Vector((0, -1, -.35)).normalized()
STREAM = []; PEAK = 0.
for i in range(nf + 1):
    t = i / nf; goto(); k = keys(K, t); w = k[0]
    if MODE == 'spray':
        bend, hb, heave, pour = k[1], k[2], k[3], k[4]
        hv = heave * (.5 + .5 * math.sin(2 * math.pi * 3.2 * t * SECS)) * (1 - .4 * pour)
        move_pelvis(Vector((0, .05 * H * bend, -.06 * H * bend))); plant()
        turn('chest', (1, 0, 0), (38 * bend + 10 * hv) * w, wpos('chest')); turn('neck', (1, 0, 0), (-18 * bend - 6 * hv) * w, wpos('neck'))
        sweep = 32 * math.sin(2 * math.pi * (t - .34) / .46) if pour > 0 else 0
        turn('neck', (0, 0, 1), sweep * .55 * pour * w, wpos('neck')); turn('head', (0, 0, 1), sweep * .45 * pour * w)
        turn('head', (1, 0, 0), 8 * pour * w)
        for s, sg in (('L', 1), ('R', -1)):
            bel = wpos('chest') + Vector((sg * .07 * H, -.12 * H, -.10 * H - .03 * H * hv))
            arm_to(s, sg, bel, hb * w, Vector((sg * .9, .2, -.3))); claw(s, .5 * hb * w)
        amt = pour * w
    else:
        rub, hic, burp = k[1], k[2], k[3]
        j = 0.
        for c0 in (.48, .58): j += max(0., 1 - abs(t - c0) / .03)
        bp = max(0., 1 - abs(t - .76) / .06)
        move_pelvis(Vector((0, 0, .015 * H * j))); plant()
        turn('chest', (1, 0, 0), (6 * rub + 10 * j * hic + 22 * bp * burp) * w, wpos('chest'))
        turn('head', (1, 0, 0), (-14 * j * hic + 18 * bp * burp - 10 * burp * (1 - bp)) * w)
        for s, sg in (('L', 1), ('R', -1)):
            ang = 2 * math.pi * 1.6 * t * SECS + (0 if s == 'L' else math.pi)
            bel = wpos('chest') + Vector((sg * .06 * H + .03 * H * math.cos(ang), -.13 * H, -.12 * H + .03 * H * math.sin(ang)))
            arm_to(s, sg, bel, rub * w, Vector((sg * .9, .2, -.3)))
        amt = burp * w * bp * .45
    upd()
    lo = lowest()
    if lo < base_low - .002: move_pelvis(Vector((0, 0, base_low - lo)))
    HMt = W @ PB['head'].matrix
    # once out, the bile never goes back in (owner, 5 Dec: "he was able to suck it back up somehow"): past the peak the stream keeps its
    # length and breaks off at the mouth instead, its last part falling to the puddle ('cut' 0..1)
    PEAK = max(PEAK, amt); cut = 0.
    if PEAK > .05 and amt < PEAK: cut = min(1., 1 - amt / PEAK) ** .7
    STREAM.append({'m': list(HMt @ MOUTH), 'd': list((HMt.to_3x3() @ FWD).normalized()), 'v': 2.3 if MODE == 'spray' else 1.1, 'a': round(min(1., PEAK), 3), 'cut': round(cut, 3)}
                  if PEAK > .02 and cut < .98 else None)
    for b in order:
        q = PB[b].rotation_quaternion; KEY[b]['rot'].append([q.x, q.y, q.z, q.w])
        if b == 'pelvis': KEY[b]['loc'].append(list(PB[b].location))
for b in order:
    for i in range(1, len(KEY[b]['rot'])):
        if sum(x * y for x, y in zip(KEY[b]['rot'][i], KEY[b]['rot'][i - 1])) < 0: KEY[b]['rot'][i] = [-x for x in KEY[b]['rot'][i]]
KEY = {b: v for b, v in KEY.items() if not b.startswith(('weapon_', 'armor_')) and not b.endswith(('_tip', '_grip1', '_grip2', '_grip_low'))}
json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': SECS, 'bones': KEY, 'wdir': None}, open(out, 'w'))
json.dump({'kind': 'stream', 'r': .045 * H, 'pos': STREAM}, open(out[:-5] + '.prop.json', 'w'))
print('BILE', MODE, 'frames', nf, 'seconds', SECS, '->', out, 'mouth', tuple(round(x, 3) for x in _mw))
