# Move a male outfit (fitted on survivor_m3) onto the female survivor_f3.
# python3 fem_fit.py -- male_outfit.blend out.glb [push]
# 1) retarget by bones (same bone names): each vertex follows its weighted bones
#    from the male rest frame to the female rest frame
# 2) shape: push the cloth by how far the female body surface differs from the
#    (retargeted) male body along the male body's normal: chest, hips out, waist in
# 3) keep the outfit's weights, parent to the female rig, export
import bpy, sys, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--')+1:]
SRC, OUT = a[0], a[1]; PUSH = float(a[2]) if len(a) > 2 else 1.0
F3 = '/home/claude/fire/fem/f3.glb'
bpy.ops.wm.open_mainfile(filepath=SRC)
fit = bpy.data.objects['outfit']; mrig = fit.parent
mbody = bpy.data.objects['body']
for o in list(bpy.data.objects):
    if o not in (fit, mrig, mbody): bpy.data.objects.remove(o)
mrig.name = 'rig_m'; mbody.name = 'body_m'
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=F3)
new = [o for o in bpy.data.objects if o not in before]
frig = [o for o in new if o.type == 'ARMATURE'][0]
fbody = [o for o in new if o.type == 'MESH' and o.name.startswith('body')][0]
for o in new:
    if o not in (frig, fbody): bpy.data.objects.remove(o)
frig.name = 'rig'; fbody.name = 'body'

def frame(rig, b):
    bb = rig.data.bones[b]; M = rig.matrix_world @ bb.matrix_local
    return M, bb.length
X = {}
for b in mrig.data.bones:
    if b.name not in frig.data.bones: continue
    Mm, lm = frame(mrig, b.name); Mf, lf = frame(frig, b.name)
    s = lf/lm if lm > 1e-6 else 1.0
    # male world -> bone local (unscaled) -> scale along bone -> female world
    X[b.name] = Mf @ Matrix.Diagonal((s, s, s, 1)) @ Mm.inverted()

def retarget(obj, groupsrc):
    names = {g.index: g.name for g in groupsrc.vertex_groups}
    out = []
    for v in obj.data.vertices:
        p = obj.matrix_world @ v.co; acc = Vector((0, 0, 0)); tw = 0
        for g in v.groups:
            n = names.get(g.group)
            if n in X and g.weight > 0: acc += (X[n] @ p) * g.weight; tw += g.weight
        out.append(acc/tw if tw > 0 else p)
    return out

fo = retarget(fit, fit); mo = retarget(mbody, mbody)
# BVH of the retargeted male body and the female body (world space)
def bvh_from(obj, coords):
    return BVHTree.FromPolygons(coords, [tuple(p.vertices) for p in obj.data.polygons])
fw = [fbody.matrix_world @ v.co for v in fbody.data.vertices]
Bm = bvh_from(mbody, mo); Bf = bvh_from(fbody, fw)
neckz = (frig.matrix_world @ frig.data.bones['neck'].head_local).z
off = []
for p in fo:
    loc, nrm, _, d = Bm.find_nearest(p)
    if loc is None or p.z > neckz: off.append(Vector((0, 0, 0))); continue
    best = None
    for s in (1, -1):
        h = Bf.ray_cast(loc, nrm*s, 0.08)
        if h[0] is not None and (best is None or h[3] < best[1]): best = (h[0], h[3])
    off.append((best[0]-loc)*PUSH if best else Vector((0, 0, 0)))
# smooth the offsets over the outfit's edges so plates stay whole
bm = bmesh.new(); bm.from_mesh(fit.data); bm.verts.ensure_lookup_table()
nb = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]; bm.free()
for _ in range(6):
    off = [ (off[i] + sum((off[j] for j in nb[i]), Vector()))/(1+len(nb[i])) for i in range(len(off))]
# extra shape (owner, 14 Dec: "puff up the chest and butt area"): soft bumps in the female rest frame
import math
SH = float(a[3]) if len(a) > 3 else 1.0
cz = (frig.matrix_world @ frig.data.bones['chest'].head_local).z
pz = (frig.matrix_world @ frig.data.bones['pelvis'].head_local).z
def g(d, r): return math.exp(-(d/r)**2)
for i, p in enumerate(fo):
    q = p + off[i]; e = Vector((0, 0, 0))
    if q.y < 0:   # front: bust, two soft bumps
        for sx in (-1, 1):
            d = math.hypot(q.x - sx*0.055, (q.z - (cz+0.10))*1.1)
            e.y -= 0.022*g(d, 0.06)
    else:         # back: seat
        for sx in (-1, 1):
            d = math.hypot(q.x - sx*0.05, (q.z - (pz-0.01))*1.0)
            e.y += 0.020*g(d, 0.065)
    # hips a little wider, waist a little in
    side = 1 if q.x > 0 else -1
    e.x += side*(0.012*g(q.z-(pz+0.01), 0.05) - 0.008*g(q.z-(cz-0.03), 0.04))*min(1, abs(q.x)/0.06)
    off[i] = off[i] + e*SH
inv = fit.matrix_world.inverted()
for v, p, d in zip(fit.data.vertices, fo, off): v.co = inv @ (p + d)
fit.parent = frig
for m in fit.modifiers:
    if m.type == 'ARMATURE': m.object = frig
bpy.data.objects.remove(mbody); bpy.data.objects.remove(mrig)
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '.blend'))
bpy.ops.object.select_all(action='DESELECT'); fit.select_set(True); frig.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=False, export_skins=True, export_image_format='JPEG', export_jpeg_quality=85)
print('wrote', OUT)
