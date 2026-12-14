import bpy,sys,bmesh
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=a[0])
fit=bpy.data.objects['outfit'];rig=fit.parent
src=bpy.data.batch_remove if False else None
import importlib
# import actions from m3.glb like rshot
bpy.ops.import_scene.gltf(filepath='/home/claude/fire/m3.glb')
act=[x for x in bpy.data.actions if 'melee_swing_a' in x.name][0]
rig.animation_data_create(); rig.animation_data.action=act
try: rig.animation_data.action_slot=act.slots[0]
except Exception: pass
fs=act.frame_range
dg=bpy.context.evaluated_depsgraph_get()
rest=[v.co.copy() for v in fit.data.vertices]
worst={}
for f in range(int(fs[0]),int(fs[1])+1,3):
    bpy.context.scene.frame_set(f); dg=bpy.context.evaluated_depsgraph_get()
    m=fit.evaluated_get(dg).to_mesh()
    for e in fit.data.edges:
        i,j=e.vertices; r=(rest[i]-rest[j]).length
        if r<1e-5: continue
        s=(m.vertices[i].co-m.vertices[j].co).length/r
        if s>3: 
            for k in (i,j): worst[k]=max(worst.get(k,0),s)
    fit.evaluated_get(dg).to_mesh_clear()
print('stretched verts',len(worst))
zs=sorted((fit.matrix_world@fit.data.vertices[k].co).z for k in worst)
if zs: print('z range',zs[0],zs[len(zs)//2],zs[-1])
names={g.index:g.name for g in fit.vertex_groups}
from collections import Counter
c=Counter()
for k in list(worst)[:2000]:
    for g in fit.data.vertices[k].groups:
        if g.weight>0.2: c[names[g.group]]+=1
print(c.most_common(10))
