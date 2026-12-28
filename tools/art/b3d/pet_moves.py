# pet_moves.py -- RAW.glb OUTDIR [clip ...] : what the dog and the cat do while nobody moves (owner, 26 Dec: "Do all of them", idea 7: sit, lie down, sniff,
# growl at zombies, enjoy being petted). Writes OUTDIR/<clip>.json for tools/art/add_moves.mjs. Made by hand, not recordings.
# The spine is turned bone by bone, the legs are solved to where the feet stand, so no foot slides or sinks. Every clip loops. Rig: +X its left, -Y forward, +Z up.
import bpy, sys, os, math, json
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, out, only = a[0], a[1], a[2:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; ao.animation_data.action = None; B = ao.data.bones; PB = ao.pose.bones; W = ao.matrix_world
CAT = 'cat' in os.path.basename(src); FPS = 24; S = .66 if CAT else 1.   # the cat's body is two thirds of the dog's
REST = {b.name: W @ b.matrix_local for b in B}; HEAD = {n: m.translation.copy() for n, m in REST.items()}; Rq = {n: m.to_quaternion() for n, m in REST.items()}
KIDS = {'hips': 'chest', 'chest': 'neck', 'neck': 'head'}; ORDER = ['hips', 'chest', 'neck', 'head', 'tail'] + [p + s for s in ('.L', '.R') for p in ('fupper', 'flower', 'fpaw', 'bthigh', 'bshin', 'bpaw')]
X, Z = Vector((1, 0, 0)), Vector((0, 0, 1)); D = math.radians
def turn(p=0, y=0, r=0): return Quaternion(Z, D(y)) @ Quaternion(X, D(-p)) @ Quaternion(Vector((0, -1, 0)), D(r))   # p: nose up, y: to its left, r: tilt
def knee(h, t, l1, l2, pole):   # the joint of a leg between h and t
    v = t - h; d = min(max(v.length, abs(l1 - l2) * 1.02), .998 * (l1 + l2)); n = v.normalized(); c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); q = (pole - n * pole.dot(n)).normalized(); return h + n * (c * l1) + q * (math.sqrt(max(0, 1 - c * c)) * l1), h + n * d
def pose(P):
    """P: hips (y, z moved), dq per spine bone (turn() in the world, added to its parent's), feet {leg: (y, z moved, pole)}"""
    q, pos = {}, {}; hq = P['hips'][2]; q['hips'] = hq; pos['hips'] = HEAD['hips'] + Vector((P['hips'][3] if len(P['hips']) > 3 else 0, P['hips'][0], P['hips'][1])) * S
    for c, par in (('chest', 'hips'), ('neck', 'chest'), ('head', 'neck'), ('tail', 'hips')): q[c] = P.get(c, Quaternion()) @ q[par]; pos[c] = pos[par] + q[par] @ (HEAD[c] - HEAD[par])
    for s in ('.L', '.R'):
        for u, l, f, par, pole0 in (('fupper', 'flower', 'fpaw', 'chest', Vector((0, 1, .25))), ('bthigh', 'bshin', 'bpaw', 'hips', Vector((0, -1, .3)))):
            y, z, x, tip = P.get(u + s, P.get(u, (0, 0, 0, 0))); h = pos[par] + q[par] @ (HEAD[u + s] - HEAD[par]); t = HEAD[f + s] + Vector((x * (1 if s == '.L' else -1), y, z)) * S; l1 = (HEAD[l + s] - HEAD[u + s]).length; l2 = (HEAD[f + s] - HEAD[l + s]).length
            k, e = knee(h, t, l1, l2, Vector((lambda v: (v[0] * (1 if s == '.L' else -1), v[1], v[2]))(P.get('pole' + u, pole0)))); pos[u + s] = h; pos[l + s] = k; pos[f + s] = e
            q[u + s] = (HEAD[l + s] - HEAD[u + s]).rotation_difference(k - h); q[l + s] = (HEAD[f + s] - HEAD[l + s]).rotation_difference(e - k); q[f + s] = turn(tip)
    return q, pos
def loop(T, n, a=1., ph=0.): return a * math.sin(2 * math.pi * (T * n + ph))   # n whole waves a clip: it closes
def nod(T, a0, a1, b0, b1): s = lambda x: x * x * (3 - 2 * x); return s(min(1, max(0, (T - a0) / (a1 - a0)))) * (1 - s(min(1, max(0, (T - b0) / (b1 - b0)))))
def sit(T):
    pant = 0 if CAT else loop(T, 8, .8); look = 26 * nod(T, .08, .2, .4, .5) - 30 * nod(T, .55, .66, .84, .95); th = 33 if CAT else 40
    return dict(hips=(-.03, -.245 if not CAT else -.235, turn(th + pant * .3)), chest=turn(8), neck=turn(-18 + pant, look * .4), head=turn((-26 if not CAT else -29) + pant * .6, look * .6, look * .15), tail=turn(-34, loop(T, 6 if not CAT else 2, 26 if not CAT else 12)), fupper=(.055 if not CAT else .03, 0, -.025, 0), bthigh=(-.10, -.005, .035, 0))
def lie(T):
    br = loop(T, 2, .006); dz = 14 * nod(T, .3, .5, .72, .9)
    return dict(hips=(0, -.235 + br * .4, turn(2)), chest=turn(3 + br * 100), neck=turn((-16 if not CAT else 4) - dz, 10 * nod(T, .1, .2, .3, .4)), head=turn((-2 if not CAT else -10) - dz * .5, 14 * nod(T, .1, .2, .3, .4)), tail=turn(-22 if not CAT else -66, 18 + loop(T, 1, 9)), fupper=(.0 if CAT else .01, -.012, -.03, 0), bthigh=(-.07, -.012, .03, 0), polefupper=Vector((.25, 1, .0)), polebthigh=Vector((.55, -1, .0)))
def sniff(T):
    q = loop(T, 9, 2.4); sw = loop(T, 1, 20)
    return dict(hips=(0, -.02, turn(-7)), chest=turn(-13, sw * .25), neck=turn(-50 if not CAT else -58, sw * .4), head=turn(6 + q, sw * .35), tail=turn(12, loop(T, 4, 15)), fupper=(-.03, 0, .01, 0), polefupper=Vector((0, 1, .2)))
def growl(T):
    sh = loop(T, 14, .9); w = loop(T, 1, 1.)
    if CAT: return dict(hips=(-.035, .01, turn(26)), chest=turn(-50), neck=turn(2 + w * 2, 0), head=turn(14 + sh), tail=turn(34, loop(T, 7, 6)), fupper=(.07, 0, 0, 0), bthigh=(-.08, 0, 0, 0))   # the arched back
    return dict(hips=(.035, -.015 + w * .004, turn(-8)), chest=turn(-6, 0, 0), neck=turn(-26 + sh, w * 4), head=turn(18 + sh * .7), tail=turn(26, loop(T, 14, 2.5)), fupper=(-.05, 0, .025, 0), bthigh=(.03, 0, .015, 0))
def happy(T):
    w = loop(T, 6, 1.); r = loop(T, 2, 1.)
    return dict(hips=(0, -.012, turn(2, w * (5 if not CAT else 1.5))), chest=turn(3, -w * 3), neck=turn(12 + r * 5, 0), head=turn(14, r * 5, r * 13), tail=turn(22 if not CAT else 60, w * (40 if not CAT else 9)))
CLIPS = {'sit': (sit, 6), 'lie': (lie, 6), 'sniff': (sniff, 3), 'growl': (growl, 2), 'happy': (happy, 2)}
IW = W.to_quaternion().inverted(); sc = W.to_scale()[0]
for name, (fn, secs) in CLIPS.items():
    if only and name not in only: continue
    nf = round(secs * FPS); K = {n: {'rot': [], 'loc': []} for n in ORDER}; low = []
    for i in range(nf + 1):
        q, pos = pose(fn(i / nf))
        for n in ORDER:
            par = B[n].parent; pq = q[par.name] if par else Quaternion(); d = pq.inverted() @ q[n]; r = Rq[n]; b = r.inverted() @ d @ r   # the turn added to its parent, seen from its own rest
            K[n]['rot'].append([round(x, 5) for x in (b.x, b.y, b.z, b.w)])
            if n == 'hips': l = r.inverted() @ (pos[n] - HEAD[n]); K[n]['loc'].append([round(x / sc, 5) for x in l])
        if i % max(1, nf // 6) == 0:
            for n in ORDER: x, y, z, w = K[n]['rot'][-1]; PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = (w, x, y, z)
            PB['hips'].location = K['hips']['loc'][-1]; bpy.context.view_layer.update(); ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = ev.to_mesh(); low.append(round(min((ev.matrix_world @ v.co).z for v in m.vertices), 3)); ev.to_mesh_clear()
    json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': secs, 'bones': K, 'wdir': None}, open(f'{out}/{name}.json', 'w')); print('PET', name, nf, 'lowest', low)
