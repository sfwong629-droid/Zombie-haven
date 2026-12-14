# Gentler one-handed swing wind-up (owner, 14 Dec: "B: out to the side").
# For each survivor file and swing clip: where the right upper arm is raised more than
# MAXA degrees from rest, cap it, rotate it out to the side (bone-local Z, OUTZ degrees)
# and open the forearm by FA. Output: replacement rotation keyframes in glTF node space.
# python3 swingfix.py -- out.json
import bpy, sys, json, struct, math
from mathutils import Quaternion, Euler, Matrix
a = sys.argv[sys.argv.index('--')+1:]; OUT = a[0]
MAXA, OUTZ, FA = 125.0, -40.0, 0.5
HAND = (-60.0, 0.0, 0.0)  # wrist turn so the bat points up and back (owner: "Tilt the bat first")
CLIPS = ['melee_swing_a', 'melee_swing_b', 'melee_swing_c', 'melee_swing_d']
BONES = ['upperarm.R', 'forearm.R', 'hand.R']
A = Matrix.Rotation(math.radians(90), 4, 'X')  # glTF Y-up -> Blender Z-up

def readglb(p):
    b = open(p, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20+L]); off = 20+L; BL = struct.unpack('<I', b[off:off+4])[0]
    return j, b[off+8:off+8+BL]
def acc(j, binb, i):
    ac = j['accessors'][i]; bv = j['bufferViews'][ac['bufferView']]
    n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[ac['type']]; o = bv.get('byteOffset', 0)+ac.get('byteOffset', 0)
    v = struct.unpack_from('<%df' % (ac['count']*n), binb, o)
    return [v[k*n:(k+1)*n] for k in range(ac['count'])] if n > 1 else list(v)
def gq(x): return Quaternion((x[3], x[0], x[1], x[2]))  # glTF xyzw -> Blender wxyz

def fix_pose(q_up, q_fo, q_ha):
    ang = math.degrees(q_up.angle)
    if ang <= MAXA: return q_up, q_fo, q_ha
    s = min(1, (ang-MAXA)/(180-MAXA)*2.5)
    q2 = Quaternion((1, 0, 0, 0)).slerp(q_up, MAXA/ang) @ Euler((0, 0, math.radians(OUTZ*s)), 'XYZ').to_quaternion()
    f2 = Quaternion((1, 0, 0, 0)).slerp(q_fo, 1-(1-FA)*s)
    h2 = q_ha @ Euler([math.radians(x*s) for x in HAND], 'XYZ').to_quaternion()
    return q2, f2, h2

result = {}
for key, path in [('m3', '/home/claude/fire/m3.glb'), ('f3', '/home/claude/fire/fem/f3.glb')]:
    j, binb = readglb(path)
    names = [n.get('name') for n in j['nodes']]
    parent = {}
    for i, n in enumerate(j['nodes']):
        for c in n.get('children', []): parent[c] = i
    def rest_world(i):
        r = gq(j['nodes'][i].get('rotation', [0, 0, 0, 1])).to_matrix().to_4x4()
        return rest_world(parent[i]) @ r if i in parent else r
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    fps = bpy.context.scene.render.fps / bpy.context.scene.render.fps_base
    C = {}
    for bn in BONES:
        Nw = (A @ rest_world(names.index(bn))).to_quaternion()
        Bw = (rig.matrix_world @ rig.data.bones[bn].matrix_local).to_quaternion()
        C[bn] = Nw.inverted() @ Bw
    result[key] = {}
    for clip in CLIPS:
        an = [x for x in j['animations'] if x['name'] == clip]
        if not an: continue
        an = an[0]
        act = [x for x in bpy.data.actions if x.name.startswith(clip)]
        act = [x for x in act if rig.name in x.name or len(act) == 1][0] if act else None
        rig.animation_data_create(); rig.animation_data.action = act
        try: rig.animation_data.action_slot = act.slots[0]
        except Exception: pass
        tracks = {}; maxang = 0; maxerr = 0
        for ch in an['channels']:
            bn = names[ch['target']['node']]
            if bn not in BONES or ch['target']['path'] != 'rotation': continue
            s = an['samplers'][ch['sampler']]
            times = acc(j, binb, s['input']); vals = acc(j, binb, s['output'])
            out = []
            for t, v in zip(times, vals):
                f = t*fps; bpy.context.scene.frame_set(int(math.floor(f)), subframe=f-math.floor(f))
                qu = rig.pose.bones['upperarm.R'].rotation_quaternion.copy()
                qf = rig.pose.bones['forearm.R'].rotation_quaternion.copy()
                qh = rig.pose.bones['hand.R'].rotation_quaternion.copy()
                maxang = max(maxang, math.degrees(qu.angle))
                qo = {'upperarm.R': qu, 'forearm.R': qf, 'hand.R': qh}[bn]
                nu, nf, nh = fix_pose(qu, qf, qh); qn = {'upperarm.R': nu, 'forearm.R': nf, 'hand.R': nh}[bn]
                r = gq(v)
                # check: r should equal R0 · C qo C^-1
                R0 = gq(j['nodes'][names.index(bn)].get('rotation', [0, 0, 0, 1]))
                chk = R0 @ C[bn] @ qo @ C[bn].inverted()
                maxerr = max(maxerr, min((chk - r).magnitude, (chk + r).magnitude))
                rn = r @ C[bn] @ (qo.inverted() @ qn) @ C[bn].inverted()
                rn.normalize(); out.append([rn.x, rn.y, rn.z, rn.w])
            tracks[bn] = {'times': times, 'quats': out}
        changed = maxang > MAXA
        print(key, clip, 'max upper-arm raise %.0f' % maxang, 'check error %.4f' % maxerr, 'CHANGED' if changed else 'unchanged')
        if changed: result[key][clip] = tracks
json.dump({'rule': {'maxRaise': MAXA, 'outZ': OUTZ, 'forearmOpen': FA, 'hand': HAND}, 'tracks': result}, open(OUT, 'w'))
print('wrote', OUT)
