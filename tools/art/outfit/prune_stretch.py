import bpy,sys,bmesh
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=a[0]); OUT=a[1]
fit=bpy.data.objects['outfit'];rig=fit.parent
before=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath='/home/claude/fire/m3.glb')
newobjs=[o for o in bpy.data.objects if o not in before]
ARM=('upperarm','forearm','hand','fingers')
names={g.index:g.name for g in fit.vertex_groups}
aw=[sum(g.weight for g in v.groups if names[g.group].split('.')[0] in ARM) for v in fit.data.vertices]
rest=[v.co.copy() for v in fit.data.vertices]
bad=set()
rig.animation_data_create()
for nm in ['melee_swing_a','melee2h_swing_a','work_chop','run','walk']:
    acts=[x for x in bpy.data.actions if nm in x.name]
    if not acts: continue
    act=acts[0]; rig.animation_data.action=act
    try: rig.animation_data.action_slot=act.slots[0]
    except Exception: pass
    f0,f1=map(int,act.frame_range)
    for f in range(f0,f1+1,2):
        bpy.context.scene.frame_set(f); dg=bpy.context.evaluated_depsgraph_get()
        m=fit.evaluated_get(dg).to_mesh()
        for p in fit.data.polygons:
            vs=p.vertices
            if max(aw[i] for i in vs)<0.1: continue
            for k in range(len(vs)):
                i,j=vs[k],vs[(k+1)%len(vs)]; r=(rest[i]-rest[j]).length
                if r>1e-5 and (m.vertices[i].co-m.vertices[j].co).length/r>2.2: bad.add(p.index); break
        fit.evaluated_get(dg).to_mesh_clear()
print('pruned faces',len(bad),'of',len(fit.data.polygons))
bm=bmesh.new(); bm.from_mesh(fit.data); bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[bm.faces[i] for i in bad],context='FACES')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(fit.data); bm.free()
for o in list(bpy.data.objects):
    if o not in (fit,rig) and o.parent is None and o.name not in [x.name for x in bpy.data.objects if x.type=='MESH' and x.parent==rig]:
        pass
rig.animation_data.action=None
for o in newobjs: bpy.data.objects.remove(o,do_unlink=True)
bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb','.blend'))
bpy.ops.object.select_all(action='DESELECT'); fit.select_set(True); rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT,use_selection=True,export_animations=False,export_skins=True,export_image_format='JPEG',export_jpeg_quality=85)
