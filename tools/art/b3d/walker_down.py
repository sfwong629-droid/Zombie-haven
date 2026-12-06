# walker_down.py -- WALKER.glb OUT.json : samples a walker's `knockdown` clip once, for the Nurse's raise preview (zmove_nurse.py).
# Written separately because importing the walker into the Nurse's own scene disturbed her feet. With the walker turned 90 degrees
# (lying across in front of her) at the origin: per frame the pose (bone: quaternion wxyz, location) and where its chest and hands are,
# and FL, the frame where it lies flattest.
import bpy, sys, json, math
a = sys.argv[sys.argv.index('--') + 1:]; src, out = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
AW = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); sc = bpy.context.scene
kd = bpy.data.actions['knockdown']
for tr in AW.animation_data.nla_tracks: tr.mute = True
AW.animation_data.action = kd
try: AW.animation_data.action_slot = kd.slots[0]
except Exception: pass
for pb in AW.pose.bones: pb.rotation_mode = 'QUATERNION'
AW.rotation_mode = 'XYZ'; AW.rotation_euler = (0, 0, math.radians(90))
k0, k1 = int(kd.frame_range[0]), int(kd.frame_range[1]); R = {'k0': k0, 'k1': k1, 'basis': {}, 'pts': {}}
for F in range(k0, k1 + 1):
    sc.frame_set(F); bpy.context.view_layer.update()
    R['basis'][F] = {pb.name: [list(pb.rotation_quaternion), list(pb.location)] for pb in AW.pose.bones}
    R['pts'][F] = {n: list(AW.matrix_world @ AW.pose.bones[n].head) for n in ('chest', 'hand.L', 'hand.R', 'pelvis')}
span = range(k0, k0 + int(.6 * (k1 - k0)) + 1); R['FL'] = min(span, key=lambda F: R['pts'][F]['chest'][2])
json.dump(R, open(out, 'w')); print('WALKER_DOWN', k0, k1, 'FL', R['FL'], '->', out)
