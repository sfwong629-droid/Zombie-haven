import bpy,sys,bmesh
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=a[0]); OUT=a[1]
fit=bpy.data.objects['outfit'];rig=fit.parent
ARM=('upperarm','forearm','hand','fingers')
elbow=min((rig.matrix_world@rig.data.bones['forearm.'+s].head_local).z for s in 'LR')
names={g.index:g.name for g in fit.vertex_groups}
def armw(v): return sum(g.weight for g in v.groups if names[g.group].split('.')[0] in ARM)
aw=[armw(v) for v in fit.data.vertices]
bm=bmesh.new(); bm.from_mesh(fit.data); bm.faces.ensure_lookup_table()
kill=[]
for f in bm.faces:
    ws=[aw[v.index] for v in f.verts]
    if max(ws)>0.5 and min(ws)<0.15 and min((fit.matrix_world@v.co).z for v in f.verts)<elbow: kill.append(f)
print('cut faces',len(kill))
bmesh.ops.delete(bm,geom=kill,context='FACES_ONLY'); bm.to_mesh(fit.data); bm.free()
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb','.blend'))
bpy.ops.object.select_all(action='DESELECT'); fit.select_set(True); rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT,use_selection=True,export_animations=False,export_skins=True,export_image_format='JPEG',export_jpeg_quality=85)
