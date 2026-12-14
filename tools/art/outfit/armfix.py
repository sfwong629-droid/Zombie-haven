# Strip arm weights from outfit parts that hang beside the arm but are not on it
# (skirt panels, tassets). blender -b file.blend -P armfix.py -- out.glb [ratio]
import bpy, sys
from mathutils import Vector
from mathutils.geometry import intersect_point_line
a = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=a[0])
OUT = a[1]; K = float(a[2]) if len(a) > 2 else 1.5
fit = bpy.data.objects['outfit']; rig = fit.parent
body = [o for o in bpy.data.objects if o.type == 'MESH' and o is not fit][0]
ARM = ['upperarm', 'forearm', 'hand', 'fingers']
mw = rig.matrix_world
def segs(side):
    out = []
    for n in ARM:
        b = rig.data.bones.get(n+'.'+side)
        if b: out.append((n+'.'+side, mw @ b.head_local, mw @ b.tail_local))
    return out
S = {s: segs(s) for s in 'LR'}
elbow_z = min((mw @ rig.data.bones['forearm.'+s].head_local).z for s in 'LR')
def dist(p, side):
    best = 9
    for _, h, t in S[side]:
        q, f = intersect_point_line(p, h, t); f = min(max(f, 0), 1)
        best = min(best, (p - (h + (t-h)*f)).length)
    return best
def armgroups(o, side):
    return {o.vertex_groups[n+'.'+side].index for n in ARM if (n+'.'+side) in o.vertex_groups}
# arm radius from the body: how far its arm-weighted skin sits from the bones
rad = {}
for s in 'LR':
    ids = armgroups(body, s); ds = []
    for v in body.data.vertices:
        if any(g.group in ids and g.weight > 0.5 for g in v.groups):
            ds.append(dist(body.matrix_world @ v.co, s))
    ds.sort(); rad[s] = ds[int(len(ds)*0.95)]
print('elbow_z', elbow_z, 'arm radius', rad)
# non-arm source: nearest body vertex with no arm weight
nb = [(body.matrix_world @ v.co, v) for v in body.data.vertices
      if not any(body.vertex_groups[g.group].name.split('.')[0] in ARM and g.weight > 0.05 for g in v.groups)]
from mathutils.kdtree import KDTree
kd = KDTree(len(nb))
for i, (p, _) in enumerate(nb): kd.insert(p, i)
kd.balance()
kda = KDTree(len(body.data.vertices))
for v in body.data.vertices: kda.insert(body.matrix_world @ v.co, v.index)
kda.balance()
def onarm(p, side):
    _, i, _ = kda.find(p); bv = body.data.vertices[i]
    return sum(g.weight for g in bv.groups if body.vertex_groups[g.group].name in [n+'.'+side for n in ARM]) > 0.5
fixed = 0
for v in fit.data.vertices:
    p = fit.matrix_world @ v.co
    if p.z > elbow_z: continue
    for s in 'LR':
        ids = armgroups(fit, s)
        aw = [g for g in v.groups if g.group in ids and g.weight > 0]
        if not aw or (dist(p, s) <= rad[s]*K and onarm(p, s)): continue
        for g in aw: fit.vertex_groups[g.group].remove([v.index])
        if sum(g.weight for g in v.groups) < 0.05:
            _, i, _ = kd.find(p); src = nb[i][1]
            for g in src.groups:
                if g.weight > 0: fit.vertex_groups[body.vertex_groups[g.group].name].add([v.index], g.weight, 'REPLACE')
        fixed += 1
print('fixed verts', fixed)
bpy.context.view_layer.objects.active = fit
bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all()
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '.blend'))
bpy.ops.object.select_all(action='DESELECT'); fit.select_set(True); rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=False, export_skins=True, export_image_format='JPEG', export_jpeg_quality=85)
print('wrote', OUT)
