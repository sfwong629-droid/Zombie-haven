# usage: blender python bind.py -- outfit.glb out.glb
# Fit an AI outfit model onto survivor_m3, keep neck-down, copy the body's skin weights, export skinned to the same rig.
import bpy,sys,mathutils,bmesh
a=sys.argv[sys.argv.index('--')+1:]; OUT_IN,OUT=a[0],a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=__import__('os').environ.get('BODY','/home/claude/fire/m3.glb'))
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name!='body': bpy.data.objects.remove(o)
    elif o.type=='EMPTY': bpy.data.objects.remove(o)
body=bpy.data.objects['body']; rig=bpy.data.objects['rig']
for pb in rig.pose.bones: pb.matrix_basis.identity()
rig.animation_data_clear()
bpy.context.view_layer.update()
names=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath=OUT_IN)
new=[o for o in bpy.data.objects if o.name not in names and o.type=='MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in new: o.select_set(True)
bpy.context.view_layer.objects.active=new[0]
if len(new)>1: bpy.ops.object.join()
fit=bpy.context.view_layer.objects.active
for o in list(bpy.data.objects):
    if o.name not in names and o!=fit: bpy.data.objects.remove(o)
fit.parent=None; fit.rotation_mode='XYZ'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def bb(o):
    vs=[o.matrix_world@v.co for v in o.data.vertices]
    return [min(v[i] for v in vs) for i in range(3)],[max(v[i] for v in vs) for i in range(3)]
bmn,bmx=bb(body); fmn,fmx=bb(fit)
print('body',bmn,bmx); print('fit',fmn,fmx)
# Tripo may come in Y-up sideways: if its tallest axis isn't Z, rotate
ext=[fmx[i]-fmn[i] for i in range(3)]
if (__import__('os').environ.get('ROT')=='1') or (ext[1]>ext[0] and __import__('os').environ.get('ROT')!='0'):
    fit.rotation_euler=(0,0,1.5708); bpy.ops.object.transform_apply(rotation=True); fmn,fmx=bb(fit)
# toes point to the front; the body faces -Y
vs=[fit.matrix_world@v.co for v in fit.data.vertices]
h=fmx[2]-fmn[2]
feet=[v for v in vs if v.z<fmn[2]+h*0.03]; shin=[v for v in vs if fmn[2]+h*0.08<v.z<fmn[2]+h*0.15]
cy=sum(v.y for v in shin)/len(shin)
front=min(v.y for v in feet)-cy; back=max(v.y for v in feet)-cy
print('toe check',front,back)
if abs(back)>abs(front):
    fit.rotation_euler=(0,0,3.14159); bpy.ops.object.transform_apply(rotation=True); fmn,fmx=bb(fit)
s=(bmx[2]-bmn[2])/(fmx[2]-fmn[2])
fit.scale=(s,s,s); bpy.ops.object.transform_apply(scale=True); fmn,fmx=bb(fit)
fit.location=((bmn[0]+bmx[0])/2-(fmn[0]+fmx[0])/2,(bmn[1]+bmx[1])/2-(fmn[1]+fmx[1])/2,bmn[2]-fmn[2]); bpy.ops.object.transform_apply(location=True)
# facing check: compare depth centroid of the nose region is hard; print for manual check
print('fit after',bb(fit))
# cut the head: keep below the neck bone + a little (collar)
neck=rig.matrix_world@rig.data.bones['neck'].head_local; head=rig.matrix_world@rig.data.bones['head'].head_local
cut=neck.z+(head.z-neck.z)*float(a[2]) if len(a)>2 else head.z
bm=bmesh.new(); bm.from_mesh(fit.data)
MODE=a[4] if len(a)>4 else 'outfit'
dl=[v for v in bm.verts if (v.co.z>cut if MODE=='outfit' else v.co.z<cut-0.02)]; bmesh.ops.delete(bm,geom=dl,context='VERTS'); bm.to_mesh(fit.data); bm.free()
print('neck',neck.z,'head',head.z,'cut',cut,'verts',len(fit.data.vertices))
# game size: about 16k faces, 1024 texture
TF=int(a[3]) if len(a)>3 else 16000
nf=len(fit.data.polygons)
if nf>TF:
    d=fit.modifiers.new('dec','DECIMATE'); d.ratio=TF/nf
    bpy.context.view_layer.objects.active=fit; bpy.ops.object.modifier_apply(modifier='dec')
for img in bpy.data.images:
    if MODE=="outfit" and img.size[0]>1024: img.scale(1024,1024)
print('faces',len(fit.data.polygons))
# weights from the body
for g in body.vertex_groups: fit.vertex_groups.new(name=g.name)
m=fit.modifiers.new('dt','DATA_TRANSFER'); m.object=body; m.use_vert_data=True; m.data_types_verts={'VGROUP_WEIGHTS'}; m.vert_mapping='POLYINTERP_NEAREST'; m.layers_vgroup_select_src='ALL'; m.layers_vgroup_select_dst='NAME'
bpy.context.view_layer.objects.active=fit; bpy.ops.object.modifier_apply(modifier='dt')
# smooth weights a little so the coat does not tear between legs
bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL',factor=0.5,repeat=4)
bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all()
bpy.ops.object.mode_set(mode='OBJECT')
if MODE!='outfit':
    RAISE=float(__import__('os').environ.get('RAISE','0.035'))
    for v in fit.data.vertices:
        v.co.z+=min(max(v.co.z-cut,0.0),RAISE)
    print('raised',RAISE)
fit.name='outfit' if MODE=='outfit' else 'headpiece'; fit.parent=rig
am=fit.modifiers.new('arm','ARMATURE'); am.object=rig
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb','.blend'))
bpy.ops.object.select_all(action='DESELECT'); fit.select_set(True); rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT,use_selection=True,export_animations=False,export_skins=True,export_image_format='JPEG',export_jpeg_quality=85)
print('wrote',OUT)
