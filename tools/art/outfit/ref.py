import bpy,math,mathutils
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='m3.glb')
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name!='body': bpy.data.objects.remove(o)
body=bpy.data.objects['body']; rig=bpy.data.objects['rig']
rig.animation_data_clear() if rig.animation_data else None
for pb in rig.pose.bones: pb.matrix_basis.identity()
sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_WORKBENCH'
sc.render.engine='BLENDER_WORKBENCH'
sh=sc.display.shading; sh.light='FLAT'; sh.color_type='TEXTURE'
sc.render.resolution_x=sc.render.resolution_y=887
sc.render.film_transparent=False
w=bpy.data.worlds.new('w'); sc.world=w; sh.background_type='VIEWPORT'; sh.background_color=(0.83,0.83,0.83)
import bpy_extras
bb=[body.matrix_world@mathutils.Vector(c) for c in body.bound_box]
cz=sum(v.z for v in bb)/8; cx=sum(v.x for v in bb)/8; cy=sum(v.y for v in bb)/8
print('bb', min(v.x for v in bb),max(v.x for v in bb),min(v.y for v in bb),max(v.y for v in bb),min(v.z for v in bb),max(v.z for v in bb))
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=1.3
for name,ang in [('1-front',0),('3-right-side',-90),('4-back',180)]:
    a=math.radians(ang); d=4
    # glTF front faces +Y in blender after import? try -Y camera for front
    cam.location=(cx+d*math.sin(a), cy-d*math.cos(a), cz)
    cam.rotation_euler=(math.radians(90),0,a)
    sc.render.filepath=f'/home/claude/fire/ref-{name}.png'; bpy.ops.render.render(write_still=True)
