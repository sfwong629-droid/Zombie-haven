import bpy,math,mathutils,bmesh,sys
a=sys.argv[sys.argv.index('--')+1:]; BL=a[0]; OUT=a[1]
bpy.ops.wm.open_mainfile(filepath=BL)
keep=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath=__import__('os').environ.get('BODY','/home/claude/fire/m3.glb'))
for A in bpy.data.actions: A.use_fake_user=True
for o in list(bpy.data.objects):
    if o.name not in keep: bpy.data.objects.remove(o)
sc=bpy.context.scene; body=bpy.data.objects['body']; rig=bpy.data.objects['rig']; fit=bpy.data.objects.get('outfit') or bpy.data.objects.get('headpiece')
HEADMODE=fit.name=='headpiece'
EXTRA=a[2] if len(a)>2 else None
if EXTRA:
    k2=set(bpy.data.objects.keys()); bpy.ops.wm.append(filepath=EXTRA+'/Object/headpiece',directory=EXTRA+'/Object/',filename='headpiece')
    hp=bpy.data.objects['headpiece']; hp.parent=rig
    for m in hp.modifiers: m.object=rig
    HEADMODE=False; BOTH=True
else: BOTH=False
# hide body below the cut (keep head/neck)
neck=(rig.matrix_world@rig.data.bones['neck'].head_local).z
hz=(rig.matrix_world@rig.data.bones['head'].head_local).z
CUT=neck+(hz-neck)*0.6
bm=bmesh.new(); bm.from_mesh(body.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if ((v.co.z>CUT+0.004) if HEADMODE else ((v.co.z<neck+0.01) or (BOTH and v.co.z>CUT+0.004)))],context='VERTS'); bm.to_mesh(body.data); bm.free()
sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='TEXTURE'; sh.show_object_outline=True
sh.background_type='VIEWPORT'; sh.background_color=(0.83,0.83,0.83)
sc.render.resolution_x=360; sc.render.resolution_y=420
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=1.45
if not rig.animation_data: rig.animation_data_create()
shots=[('rest',None,0,0),('rest',None,0,-90),('rest',None,0,-35),('walk','walk',0.25,-35),('walk','walk',0.75,-35),('run','run',0.3,-35),('swing','melee_swing_a',0.45,-35),('swing2h','melee2h_swing_a',0.5,-35),('chop','work_chop',0.5,-35),('sit','sit',0.5,-35)]
import os
files=[]
for i,(nm,act,t,ang) in enumerate(shots):
    for tr in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(tr)
    if act:
        A=bpy.data.actions.get(act); rig.animation_data.action=A
        try:
            if A.slots: rig.animation_data.action_slot=A.slots[0]
        except Exception as e: print('slot',e)
        f0,f1=A.frame_range; sc.frame_set(int(f0+(f1-f0)*t))
    else:
        rig.animation_data.action=None
        for pb in rig.pose.bones: pb.matrix_basis.identity()
        sc.frame_set(0)
    bpy.context.view_layer.update()
    r=math.radians(ang); d=4
    cam.location=(d*math.sin(r),-d*math.cos(r),0.6); cam.rotation_euler=(math.radians(90),0,r)
    f=f'/tmp/rs_{i}.png'; sc.render.filepath=f; bpy.ops.render.render(write_still=True); files.append((f,nm))
from PIL import Image, ImageDraw
W=360*5; out=Image.new('RGB',(W,420*2),(210,210,210)); d=ImageDraw.Draw(out)
for i,(f,nm) in enumerate(files):
    im=Image.open(f).convert('RGB'); out.paste(im,((i%5)*360,(i//5)*420)); d.text(((i%5)*360+8,(i//5)*420+6),nm,fill=(0,0,0))
out.save(OUT,quality=88); print('saved',OUT)
