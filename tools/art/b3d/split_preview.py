# split_preview.py -- RAW.glb OUT.mp4 OUT_sheet.png : the Splitter splitting in half when killed (a preview for W216, made by hand, not in the game).
# His model file is not changed: for the preview the body is copied twice and cut at the stitched seam (x = 0, its middle), each copy on its own
# copy of the skeleton. The move (3.2 s): the killing blow arches him back with both arms flung out; the seam tears and the two halves peel
# apart, each falling outward; each lands crouched on its one leg, then hops forward twice, out of step with the other, its one arm flailing
# for balance. In the game each half would then keep coming as a weak zombie with a hop loop (a game rule, Features chat).
# Renders like animvid.py (Workbench, studio light, the model's own colours, a green ground): a four-view video and a sheet of eight moments.
# Rig: +X its left, -Y forward, +Z up.
import bpy, bmesh, sys, os, math, subprocess, tempfile, shutil
from mathutils import Vector, Matrix, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; src, out, sheet = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type == 'MESH' and (o.name.startswith(('weapon_', 'armor')) or o.name == 'Icosphere'): o.hide_render = True
aoL = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); bodyL = bpy.data.objects['body']
for tr in aoL.animation_data.nla_tracks: tr.mute = True
act = bpy.data.actions['idle']; aoL.animation_data.action = act
try: aoL.animation_data.action_slot = act.slots[0]
except Exception: pass
sc.frame_set(int(act.frame_range[0])); bpy.context.view_layer.update()
for pb in aoL.pose.bones: pb.rotation_mode = 'QUATERNION'
BASE = {pb.name: (pb.matrix.copy()) for pb in aoL.pose.bones}
aoL.animation_data.action = None
for pb in aoL.pose.bones: pb.matrix = BASE[pb.name]
bpy.context.view_layer.update()
# the second half: a copy of the skeleton and the body
aoR = aoL.copy(); aoR.data = aoL.data.copy(); aoR.animation_data_clear(); sc.collection.objects.link(aoR)
bodyR = bodyL.copy(); bodyR.data = bodyL.data.copy(); sc.collection.objects.link(bodyR)
if bodyL.parent == aoL: bodyR.parent = aoR
for m in bodyR.modifiers:
    if m.type == 'ARMATURE': m.object = aoR
for pb in aoR.pose.bones: pb.rotation_mode = 'QUATERNION'; pb.matrix = BASE[pb.name]
bpy.context.view_layer.update()
def cut(ob, keep):   # delete the vertices of the other half (world x), keeping a sliver on the seam
    W = ob.matrix_world; bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep((W @ v.co).x)], context='VERTS'); bm.to_mesh(ob.data); bm.free()
cut(bodyL, lambda x: x >= -.004); cut(bodyR, lambda x: x <= .004)
HALF = {'L': (aoL, bodyL, 1), 'R': (aoR, bodyR, -1)}
A0 = {s: HALF[s][0].matrix_world.copy() for s in 'LR'}
def upd(): bpy.context.view_layer.update()
def wpos(A, n, tail=False): pb = A.pose.bones[n]; return A.matrix_world @ (pb.tail if tail else pb.head)
def turn(A, n, axis, deg, about=None):
    if abs(deg) < .005: return
    pb = A.pose.bones[n]; W = A.matrix_world; c = (about if about is not None else wpos(A, n)).copy()
    T = Matrix.Translation(c) @ Quaternion(Vector(axis), math.radians(deg)).to_matrix().to_4x4() @ Matrix.Translation(-c)
    pb.matrix = W.inverted() @ T @ W @ pb.matrix; upd()
def lowest(ob):
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m = ev.to_mesh(); z = min((ev.matrix_world @ v.co).z for v in m.vertices); ev.to_mesh_clear(); return z
def sst(a_, b_, x): t = min(1., max(0., (x - a_) / max(1e-6, b_ - a_))); return t * t * (3 - 2 * t)
def hop(t, c, w): return math.sin(math.pi * (t - c + w / 2) / w) if abs(t - c) <= w / 2 else 0.
H = wpos(aoL, 'head', True).z; SECS = 3.2
HOPS = {'L': (.66, .84), 'R': (.72, .90)}
def pose(t):
    arch = sst(0, .1, t) * (1 - sst(.2, .3, t)); tear = sst(.22, .42, t); settle = sst(.45, .58, t)
    for s in 'LR':
        A, ob, sg = HALF[s]
        for pb in A.pose.bones: pb.matrix = BASE[pb.name]
        A.matrix_world = A0[s]; upd()
        side = 'L' if s == 'L' else 'R'; arm, leg = side, side
        # the blow: arched back, arms flung out, a shudder
        sh = 6 * math.sin(2 * math.pi * 9 * t * SECS) * arch
        turn(A, 'chest', (1, 0, 0), -16 * arch + sh, wpos(A, 'chest')); turn(A, 'head', (1, 0, 0), -22 * arch)
        fl = 65 * arch + (70 + 25 * math.sin(2 * math.pi * 2.2 * t * SECS + (0 if s == 'L' else 1.7))) * tear
        turn(A, 'upperarm.' + arm, (0, 1, 0), -sg * fl); turn(A, 'forearm.' + arm, (1, 0, 0), -30 * tear)
        # crouch before each hop and after landing
        c = .8 * sst(.42, .5, t) * (1 - sst(.55, .62, t))
        hz = 0.; fwd = 0.
        for k, hc in enumerate(HOPS[s]):
            c += sst(hc - .08, hc - .04, t) * (1 - sst(hc - .04, hc - .02, t)) + .6 * sst(hc + .05, hc + .07, t) * (1 - sst(hc + .08, hc + .12, t))
            hz += .10 * H * hop(t, hc, .08); fwd += .11 * H * sst(hc - .04, hc + .04, t)
        c = min(c, 1.)
        turn(A, 'thigh.' + leg, (1, 0, 0), -32 * c); turn(A, 'shin.' + leg, (1, 0, 0), 62 * c); turn(A, 'foot.' + leg, (1, 0, 0), -30 * c)
        turn(A, 'chest', (1, 0, 0), 12 * c, wpos(A, 'chest')); turn(A, 'head', (0, 0, 1), sg * 20 * tear * math.sin(2 * math.pi * 1.3 * t * SECS))
        # the half falls outward from the seam, then balances on its one leg, leaning a little out
        ang = 24 * tear - 14 * settle; piv = wpos(A, 'foot.' + leg); piv.z = 0
        R = Matrix.Translation(piv + Vector((sg * .07 * H * tear, -fwd, hz))) @ Matrix.Rotation(math.radians(sg * ang), 4, 'Y') @ Matrix.Translation(-piv)
        A.matrix_world = R @ A0[s]; upd()
        lo = lowest(ob)
        if hz < .004 * H or lo < 0: A.matrix_world = Matrix.Translation((0, 0, -lo + (hz if hz >= .004 * H else 0))) @ A.matrix_world; upd()
S = int(os.environ.get('SIZE', 320)); FPS = 24
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
sc.render.resolution_x = S; sc.render.resolution_y = S; sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.95, 0.95, 0.95)
bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 0)); pl = bpy.context.object; m = bpy.data.materials.new('g'); m.diffuse_color = (.42, .5, .36, 1); pl.data.materials.append(m); pl.color = (.42, .5, .36, 1)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 50
views = [(1, 0, .12), (.6, -.8, .15), (0, -1, .1), (-.6, .8, .15)]
hc = Vector((0, -.12 * H, .45 * H)); DIST = 2.5 * H
from PIL import Image, ImageDraw, ImageFont
try: FNT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception: FNT = FB = None
tmp = tempfile.mkdtemp(); n = int(SECS * FPS); frames = []; SHEET_AT = [int(n * k / 8) for k in range(8)]; shots = {}
for i in range(n + 1):
    t = i / n; pose(t); ims = []
    for dx, dy, dz in views:
        d = Vector((dx, dy, dz)).normalized(); co.location = hc + d * DIST; co.rotation_euler = (hc - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(tmp, 'v.png'); bpy.ops.render.render(write_still=True); ims.append(Image.open(sc.render.filepath).convert('RGB'))
    if i in SHEET_AT or i == n: shots[i] = (ims[1].copy(), ims[2].copy())
    Wim = Image.new('RGB', (S * len(ims), S + 24), 'white')
    for k, im in enumerate(ims): Wim.paste(im, (S * k, 24))
    D = ImageDraw.Draw(Wim); D.text((6, 5), 'Splitter: split in half when killed   %.2f / %.2f s' % (SECS * t, SECS), fill=(30, 30, 30), font=FNT)
    p = os.path.join(tmp, 'f%04d.png' % i); Wim.save(p); frames.append(p)
seq = os.path.join(tmp, 'seq'); os.makedirs(seq)
for r in range(2):
    for i, p in enumerate(frames): shutil.copy(p, os.path.join(seq, 'g%05d.png' % (r * len(frames) + i)))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(seq, 'g%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-crf', '23', out], check=True)
keysh = SHEET_AT[1:] + [n]; cw = 210; X0 = 170
Sim = Image.new('RGB', (X0 + cw * len(keysh) + 10, 90 + cw * 2), 'white'); D = ImageDraw.Draw(Sim)
D.text((14, 14), 'Splitter: split in half when killed (3.2 s)', fill=(20, 20, 20), font=FB)
D.text((14, 52), 'Two half copies of the model for the preview only; his model file is not changed', fill=(70, 70, 70), font=FNT)
for r, lab in enumerate(('3/4', 'Front')):
    D.text((14, 90 + cw * r + 95), lab, fill=(20, 20, 20), font=FB)
    for k, i in enumerate(keysh): Sim.paste(shots[i][r].resize((cw, cw)), (X0 + cw * k, 90 + cw * r))
Sim.save(sheet); shutil.rmtree(tmp)
print('SPLIT', n + 1, 'frames ->', out, sheet)
