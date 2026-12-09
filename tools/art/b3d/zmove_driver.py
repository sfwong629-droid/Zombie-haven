# zmove_driver.py -- RAW.glb MODE OUT : the Delivery Driver's moves (a new kind; 14-ZOMBIE-MOVES.md: "Ram: runs the trolley into the
# target"; 09-STORY.md: a Route 9 driver in a Forever Fresh cap and jacket, still pushing a loaded trolley). PREVIEWS, made by hand, not in
# the game. RAW.glb is the model from driver_model.py (the Walker re-dressed, with the trolley as loose objects under 'trolley'). No weapon.
# His two moves follow the pattern of the other new kinds (Hazmat: shove and walk; male Soldier: barge and march): his attack and his walk.
# MODE walk (clip driver_walk, 1.8 s, a loop of two steps): the slow push. He leans his weight on the bar, both hands on the grips, the
#   left leg steps and the right drags, the head lolls; the trolley rolls ahead of him and goes a little further with each step, it weaves
#   a little, a front wheel flutters, the top cases rattle. On the spot (the game moves him and the trolley together).
# MODE ram (clip driver_ram, 1.6 s, its attack): he hauls the trolley back against his belly and rears up, then lunges: a long step with
#   the right foot, the body thrown forward, the arms punched straight, the trolley shot out in front; it stops dead on the target (the
#   stack rocks forward, the top cases jump), he grinds it in, then drags it back and the foot comes home. Starts and ends on the walk's
#   standing hold. The hands never leave the grips.
# MODE turn : no clip; OUT is a PNG, the model's turnaround (front, side, back, three-quarter): above, the model alone in the Walker's
#   idle; below, holding the trolley.
# OUT for walk and ram is the same JSON as the other zmove scripts (fps, frames, seconds, bones) plus "trolley": for every frame the
#   trolley's place and turn, the wheels' spin, and the rock and hop of the load, so the game can play the prop in step.
# Env: PREVIEW = a folder: also renders driver_MODE_sheet.png (eight moments, from the side and from the front) and driver_MODE.mp4
#   (four views side by side); ZH_SECS the length.
# Rig: +X its left, -Y forward, +Z up. The helper functions are those of zmove_hazmat.py.
import bpy, sys, os, math, json, subprocess, tempfile, shutil
from mathutils import Matrix, Vector, Quaternion, Euler
a = sys.argv[sys.argv.index('--') + 1:]; src, MODE, out = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; PB = ao.pose.bones; W = ao.matrix_world; sc = bpy.context.scene
TR = bpy.data.objects['trolley']; LOAD = bpy.data.objects['trolley_load']; TOP = bpy.data.objects['trolley_top']
WHEELS = {n[-2:]: bpy.data.objects[n] for n in ('trolley_wheel_FL', 'trolley_wheel_FR', 'trolley_wheel_BL', 'trolley_wheel_BR')}
FORKS = {n[-2:]: bpy.data.objects[n] for n in ('trolley_fork_FL', 'trolley_fork_FR')}
BAR_Z, GRIP_X, WR = TR.get('bar_z', .50), TR.get('grip_x', .10), TR.get('wheel_r', .031)
for o in [TR, LOAD, TOP] + list(WHEELS.values()): o.rotation_mode = 'XYZ'
LOAD0, TOP0 = LOAD.location.copy(), TOP.location.copy(); WH0 = {k: w.location.copy() for k, w in WHEELS.items()}
ad = ao.animation_data
for tr in ad.nla_tracks: tr.mute = True
base = bpy.data.actions['idle']; ad.action = base
try:
    if base.slots: ad.action_slot = base.slots[0]
except Exception: pass
for pb in PB: pb.rotation_mode = 'QUATERNION'
f0 = base.frame_range[0]; FPS = 30; SC = W.to_scale().x
sc.frame_set(int(f0)); bpy.context.view_layer.update(); BASIS = {pb.name: pb.matrix_basis.copy() for pb in PB}; ad.action = None
SECS = float(os.environ.get('ZH_SECS', {'walk': 1.8, 'ram': 1.6, 'turn': 1.}[MODE]))
def upd(): bpy.context.view_layer.update()
def goto():    # back to the first pose of the idle (kept as plain bone values: with the action left on, a render would put the idle back)
    for pb in PB: pb.matrix_basis = BASIS[pb.name].copy()
    upd()
def sst(a_, b_, x): t = min(1., max(0., (x - a_) / max(1e-6, b_ - a_))); return t * t * (3 - 2 * t)
def wpos(n, tail=False): pb = PB[n]; return W @ (pb.tail if tail else pb.head)
def rot_about(name, q, c):
    pb = PB[name]; M = W @ pb.matrix; T = Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Translation(-c); pb.matrix = W.inverted() @ T @ M; upd()
def aim(name, to):
    d0 = (wpos(name, True) - wpos(name)).normalized(); d1 = (to - wpos(name)).normalized(); rot_about(name, d0.rotation_difference(d1), wpos(name))
def turn(name, axis, deg, about=None):
    if abs(deg) < .005: return
    rot_about(name, Quaternion(Vector(axis), math.radians(deg)), (about if about is not None else wpos(name)).copy())
def two_bone(b1, b2, end, pole):
    h = wpos(b1); l1 = PB[b1].length * SC; l2 = PB[b2].length * SC
    v = end - h; dd = min(max(v.length, abs(l1 - l2) * 1.05), .995 * (l1 + l2)); n = v.normalized()
    x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd); hg = math.sqrt(max(l1 * l1 - x * x, 0)); p = Vector(pole); p = (p - n * p.dot(n)).normalized()
    aim(b1, h + n * x + p * hg); aim(b2, h + n * dd)
def move_pelvis(d):
    pb = PB['pelvis']; M = pb.matrix.copy(); M.translation = M.translation + W.inverted().to_3x3() @ d; pb.matrix = M; upd()
def jit(t, f, ph=0): return math.sin(2 * math.pi * f * t * SECS + ph)
def keys(K, t):
    for (ta, va), (tb, vb) in zip(K, K[1:]):
        if ta <= t <= tb: s_ = sst(ta, tb, t); return [x * (1 - s_) + y * s_ for x, y in zip(va, vb)]
    return list(K[-1][1])
# the ground check leaves out what the hands lead
_gi = {g.index for g in body.vertex_groups if g.name.startswith(('hand.', 'fingers.'))}
_keep = [v.index for v in body.data.vertices if not (v.groups and max(v.groups, key=lambda g: g.weight).group in _gi)]
def lowest():
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); m = ev.to_mesh(); z = min((ev.matrix_world @ m.vertices[i].co).z for i in _keep); ev.to_mesh_clear(); return z
goto(); base_low = lowest(); H = wpos('head', True).z
FOOT = {s: (wpos('foot.' + s), wpos('foot.' + s, True), wpos('shin.' + s) - (wpos('thigh.' + s) + wpos('foot.' + s)) / 2) for s in 'LR'}
FROT = {s: (W @ PB['foot.' + s].matrix).to_3x3().normalized() for s in 'LR'}
def plant2(off, lift, toe=None):   # legs solved to the ankles, each foot moved by off[s], its knee led forward by lift[s]; toe[s] tips the toe down (degrees)
    for s in 'LR':
        an, to, pole = FOOT[s]; an = an + off[s]
        two_bone('thigh.' + s, 'shin.' + s, an, pole + Vector((0, -.3 * lift[s], .2 * lift[s])))
        pb = PB['foot.' + s]; M = W @ pb.matrix; R = FROT[s].to_4x4()
        if toe and toe.get(s): R = Matrix.Rotation(math.radians(toe[s]), 4, 'X') @ R
        R.translation = M.translation; S_ = Matrix.Diagonal(M.to_scale()).to_4x4(); pb.matrix = W.inverted() @ (R @ S_); upd()
def fist(s, w_):   # curl the fingers about the hand's own side axis
    hx = (W @ PB['hand.' + s].matrix).to_3x3().col[0].normalized(); rot_about('fingers.' + s, Quaternion(hx, math.radians(CURL * w_)), wpos('fingers.' + s))
CURL = float(os.environ.get('ZH_CURL', 70)); ROLL = float(os.environ.get('ZH_ROLL', 0))
def grip_world(sg): return TR.matrix_world @ Vector((sg * GRIP_X, 0, BAR_Z))
def hold(s, sg):   # the hand on its grip: the wrist behind and above the bar, the palm laid over it, the fingers closed round it
    g = grip_world(sg); fwd = (TR.matrix_world.to_3x3() @ Vector((0, -1, 0))).normalized()
    wr = g - fwd * .040 + Vector((0, 0, .022))
    two_bone('upperarm.' + s, 'forearm.' + s, wr, Vector((sg * .9, .45, -.35)))
    aim('hand.' + s, g + fwd * .03 + Vector((0, 0, .016)))
    if ROLL: d = (wpos('hand.' + s, True) - wpos('hand.' + s)).normalized(); rot_about('hand.' + s, Quaternion(d, math.radians(sg * ROLL)), wpos('hand.' + s))
    fist(s, 1.)
    return (wpos('hand.' + s) - wr).length
def set_trolley(st):
    TR.location = (st.get('x', 0), st['y'], 0); TR.rotation_euler = (0, 0, math.radians(st.get('yaw', 0)))
    LOAD.location = LOAD0; LOAD.rotation_euler = (math.radians(st.get('load_rock', 0)), 0, 0)
    TOP.location = TOP0 + Vector((0, st.get('top_slide', 0), st.get('top_hop', 0))); TOP.rotation_euler = (math.radians(st.get('top_rock', 0)), 0, math.radians(st.get('top_yaw', 0)))
    for k, w in WHEELS.items():
        fl = st.get('flutter', 0) if k == 'FL' else 0
        w.rotation_euler = (st.get('spin', 0), 0, math.radians(fl)); w.location = WH0[k]
    upd()
Y0 = -.235                       # the trolley's place when he stands holding it (its bar that far in front of him)
def pose(t):
    """One moment of the move: sets the body and the trolley; returns the trolley's state."""
    goto()
    if MODE == 'ram':
        K = [(0, (0, 0, 0)), (.26, (1, 0, 0)), (.30, (1, 0, 0)), (.44, (0, 1, 0)), (.62, (0, 1, 1)), (.72, (0, .85, 0)), (.94, (0, 0, 0)), (1, (0, 0, 0))]
        back, thr, grind = keys(K, t)
        if .30 <= t <= .44: u = (t - .30) / .14; thr = u * u; back = 1 - min(1., u * 2.2)     # the shot goes faster and faster, and stops dead
        ti = .44; hit = math.exp(-(t - ti) * SECS * 7) if t >= ti else 0.; ring = hit * math.cos((t - ti) * SECS * 26)
        st = dict(y=Y0 + .050 * back - .185 * thr + .022 * hit * (1 - ring) * .6 - .008 * grind * jit(t, 9),
                  yaw=1.5 * grind * jit(t, 7, 1), load_rock=9 * ring - 2.5 * back * (1 - sst(.2, .3, t)), top_rock=13 * ring, top_hop=.030 * hit * abs(math.sin((t - ti) * SECS * 13)),
                  top_slide=-.022 * (sst(.44, .47, t) - sst(.75, .94, t)), top_yaw=6 * (sst(.44, .47, t) - sst(.75, .94, t)),
                  spin=(-(.050 * back - .185 * thr)) / WR, flutter=25 * ring)
        set_trolley(st)
        step = sst(.30, .43, t) - sst(.72, .92, t); arc = math.sin(math.pi * sst(.30, .43, t)) + .7 * math.sin(math.pi * sst(.72, .92, t))
        move_pelvis(Vector((0, .022 * back - .085 * thr, -.012 * back - .040 * thr)))
        turn('pelvis', (1, 0, 0), 9 - 13 * back + 17 * thr + 2.5 * grind * jit(t, 9), wpos('pelvis'))
        plant2({'L': Vector((0, 0, 0)), 'R': Vector((0, -.150 * step, .045 * arc))}, {'L': 0, 'R': .5 * arc + .3 * step}, {'L': 0, 'R': 0})
        turn('chest', (1, 0, 0), 5 - 6 * back + 10 * thr, wpos('chest'))
        turn('neck', (1, 0, 0), -6 * thr + 6 * back); turn('head', (1, 0, 0), -4 - 10 * back - 16 * thr + 22 * ring * (1 if t < .6 else 0))
        turn('head', (0, 1, 0), 7 * grind * jit(t, 8))
    else:
        p = t if MODE == 'walk' else 0.; c2 = math.cos(2 * math.pi * p); s2 = math.sin(2 * math.pi * p)
        A = .095 * H; dist = 4 * A * p                              # the ground covered so far in the loop
        push = .5 - .5 * math.cos(4 * math.pi * p + .9)              # a shove of the bar with every step
        st = dict(y=Y0 - .012 - .016 * push, x=.004 * s2, yaw=1.6 * math.sin(2 * math.pi * p + .8), spin=dist / WR,
                  flutter=14 * math.sin(6 * math.pi * p), top_hop=.004 * abs(math.sin(4 * math.pi * p + .4)) ** 6, top_rock=.8 * math.sin(4 * math.pi * p), load_rock=.5 * math.sin(4 * math.pi * p + 1))
        if MODE == 'turn': st = dict(y=Y0 - .012)
        set_trolley(st)
        off, lift = {}, {}
        for s, ph, up, amp in (('L', 0., .050, 1.), ('R', .5, .014, .80)):      # the left leg steps, the right drags
            q = (p + ph) % 1; cq = math.cos(2 * math.pi * q); sq = max(0., math.sin(2 * math.pi * q))
            off[s] = Vector((0, A * amp * cq, up * H * sq)); lift[s] = (.28 if s == 'L' else .08) * sq
        if MODE == 'turn': off = {s: Vector((0, 0, 0)) for s in 'LR'}; lift = {'L': 0, 'R': 0}; s2 = 0; c2 = 1
        move_pelvis(Vector((-.016 * H * s2, -.020, -.020 * H + .010 * H * abs(c2))))
        turn('pelvis', (1, 0, 0), 11 + 2.5 * push, wpos('pelvis')); turn('pelvis', (0, 1, 0), 4 * s2, wpos('pelvis')); turn('pelvis', (0, 0, 1), -4 * c2, wpos('pelvis'))
        plant2(off, lift, {'L': 0, 'R': 0})
        turn('chest', (1, 0, 0), 7, wpos('chest')); turn('chest', (0, 1, 0), -5 * s2, wpos('chest')); turn('chest', (0, 0, 1), 3 * c2, wpos('chest'))
        turn('neck', (1, 0, 0), -4); turn('head', (1, 0, 0), -9 + 5 * math.sin(4 * math.pi * p + 1.2)); turn('head', (0, 1, 0), 10 + 6 * s2, wpos('head')); turn('head', (0, 0, 1), 6 * math.sin(2 * math.pi * p + 1.), wpos('head'))
    err = max(hold(s, sg) for s, sg in (('L', 1), ('R', -1)))
    lo = lowest()
    if lo < base_low - .002:
        move_pelvis(Vector((0, 0, base_low - lo))); err = max(hold(s, sg) for s, sg in (('L', 1), ('R', -1)))
    st['reach_err'] = round(err, 4)
    return st

# ---------- pictures (the same look as closeup.py and animvid.py: Workbench, studio light, the model's own colours, a green ground) ----------
def scene_setup(size):
    for o in bpy.data.objects:
        if o.name.startswith('weapon_') or (o.type == 'MESH' and (o.name.startswith('armor') or o.name.startswith('Icosphere'))): o.hide_render = True
    for m in bpy.data.materials:      # flat materials show their own colour
        b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if b and not b.inputs['Base Color'].is_linked: m.diffuse_color = b.inputs['Base Color'].default_value
    sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True; sh.shadow_intensity = .25
    sc.render.resolution_x = sc.render.resolution_y = size; sc.render.film_transparent = False; sc.world = bpy.data.worlds.new('w'); sc.world.color = (.95, .95, .95)
    sc.view_settings.view_transform = 'Standard'
    bpy.ops.mesh.primitive_plane_add(size=10, location=(0, 0, 0)); pl = bpy.context.object; m = bpy.data.materials.new('g'); m.diffuse_color = (.42, .5, .36, 1); pl.data.materials.append(m)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 50; return co
VIEWS = {'side': (1, 0, .1), 'front': (0, -1, .1), 'q': (.6, -.8, .22), 'back': (0, 1, .1), 'bq': (-.6, .8, .22), 'top': (.35, -.55, .75)}
def shot(co, view, path, hc, dist):
    d = Vector(VIEWS[view]).normalized(); co.location = hc + d * dist; co.rotation_euler = (hc - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
def font(s):
    from PIL import ImageFont
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
    except Exception: return ImageFont.load_default()

if MODE == 'turn':
    from PIL import Image, ImageDraw
    S = 420; co = scene_setup(S); tmp = tempfile.mkdtemp(); vs = ('front', 'side', 'back', 'q')
    sheet = Image.new('RGB', (S * 4, S * 2 + 70), 'white'); D = ImageDraw.Draw(sheet)
    D.text((14, 10), 'Delivery Driver: the model (preview, not in the game)', fill=(20, 20, 20), font=font(26))
    D.text((14, 44), 'the Walker re-dressed: Forever Fresh cap and jacket (cream and green), torn; below, with his trolley of cases', fill=(70, 70, 70), font=font(15))
    goto()
    for o in bpy.data.objects:
        if o.name.startswith('trolley'): o.hide_render = True
    for i, v in enumerate(vs): p = os.path.join(tmp, 'a%d.png' % i); shot(co, v, p, Vector((0, 0, .50)), 1.75); sheet.paste(Image.open(p).convert('RGB'), (S * i, 70))
    for o in bpy.data.objects:
        if o.name.startswith('trolley'): o.hide_render = False
    st = pose(0.); print('DRIVER turn reach error', st['reach_err'])
    if os.environ.get('ZH_CLOSE'):    # a check picture of the hands on the bar: ZH_CLOSE = out.png
        sc.render.resolution_x = sc.render.resolution_y = 640
        for i, v in enumerate(('q', 'bq', 'side', 'top')): shot(co, v, os.environ['ZH_CLOSE'] + '_%d.png' % i, Vector((0, -.2, .5)), .75)
        sc.render.resolution_x = sc.render.resolution_y = S
    for i, v in enumerate(vs): p = os.path.join(tmp, 'b%d.png' % i); shot(co, v, p, Vector((0, -.28, .46)), 2.25); sheet.paste(Image.open(p).convert('RGB'), (S * i, 70 + S))
    for i, lab in enumerate(('front', 'side', 'back', 'three-quarter')): D.text((S * i + 10, 76), lab, fill=(40, 40, 40), font=font(15))
    sheet.save(out); shutil.rmtree(tmp); print('DRIVER turnaround ->', out, os.path.getsize(out)); sys.exit(0)

order = [b.name for b in PB]; KEY = {b: {'rot': [], 'loc': []} for b in order}; TRK = []
nf = int(round(SECS * FPS)); PREV = os.environ.get('PREVIEW')
if PREV:
    os.makedirs(PREV, exist_ok=True); VS = int(os.environ.get('SIZE', 300)); co = scene_setup(VS); tmp = tempfile.mkdtemp()
    HC = Vector((0, -.36, .47)); DIST = 1.8; VID = ('side', 'q', 'front', 'bq')
    ST = [0, .14, .27, .37, .45, .52, .74, .92] if MODE == 'ram' else [i / 8 for i in range(8)]     # the sheet's eight moments
    SI = [int(round(x * nf)) for x in ST]
worst = 0
for i in range(nf + 1):
    t = i / nf; st = pose(t); worst = max(worst, st['reach_err'])
    for b in order:
        q = PB[b].rotation_quaternion; KEY[b]['rot'].append([q.x, q.y, q.z, q.w])
        if b == 'pelvis': KEY[b]['loc'].append(list(PB[b].location))
    TRK.append({k: round(v, 5) for k, v in st.items()})
    if PREV and i < nf:
        for v in VID: shot(co, v, os.path.join(tmp, '%s_%03d.png' % (v, i)), HC, DIST)
for b in order:
    for i in range(1, len(KEY[b]['rot'])):
        if sum(x * y for x, y in zip(KEY[b]['rot'][i], KEY[b]['rot'][i - 1])) < 0: KEY[b]['rot'][i] = [-x for x in KEY[b]['rot'][i]]
KEY = {b: v for b, v in KEY.items() if not b.startswith(('weapon_', 'armor_')) and not b.endswith(('_tip', '_grip1', '_grip2', '_grip_low'))}
json.dump({'fps': FPS, 'frames': nf, 'stride': None, 'seconds': SECS, 'bones': KEY, 'wdir': None, 'trolley': TRK}, open(out, 'w'))
print('DRIVER', MODE, 'frames', nf, 'seconds', SECS, 'worst hand-to-grip miss', worst, '->', out)
if PREV:
    from PIL import Image, ImageDraw
    cw = 250; X0 = 190; rows = (('from the side', 'side'), ('from the front', 'q'))
    title = {'walk': 'Delivery Driver: the push (his walk)', 'ram': 'Delivery Driver: Ram (his attack)'}[MODE]
    sub = {'walk': 'clip driver_walk, %.1f s, a loop of two steps: leaning on the bar, the left leg steps, the right drags; on the spot' % SECS,
           'ram': 'clip driver_ram, %.1f s: hauls the trolley back, lunges and shoots it out, it stops dead on the target, he drags it back' % SECS}[MODE]
    sheet = Image.new('RGB', (X0 + cw * 8 + 10, 96 + cw * len(rows)), 'white'); D = ImageDraw.Draw(sheet)
    D.text((14, 14), title + '  (preview, not in the game)', fill=(20, 20, 20), font=font(28)); D.text((14, 56), sub, fill=(70, 70, 70), font=font(17))
    for r, (lab, v) in enumerate(rows):
        y = 96 + cw * r; D.text((12, y + 100), lab, fill=(20, 20, 20), font=font(18)); D.text((12, y + 126), 'driver_' + MODE, fill=(110, 110, 110), font=font(13))
        for k, fi in enumerate(SI):
            im = Image.open(os.path.join(tmp, '%s_%03d.png' % (v, min(fi, nf - 1)))).convert('RGB').resize((cw, cw), Image.LANCZOS); sheet.paste(im, (X0 + cw * k, y))
            if r == 0: D.text((X0 + cw * k + 8, y + 6), '%.2f s' % (min(fi, nf - 1) / FPS), fill=(60, 60, 60), font=font(13))
    sp = os.path.join(PREV, 'driver_%s_sheet.png' % MODE); sheet.quantize(colors=255, method=Image.MEDIANCUT, dither=Image.NONE).save(sp, optimize=True)
    print('DRIVER sheet ->', sp, os.path.getsize(sp))
    for i in range(nf):      # the four views side by side, then the clip played three times (the ram with a short rest between)
        row = Image.new('RGB', (VS * len(VID), VS), 'white')
        for k, v in enumerate(VID): row.paste(Image.open(os.path.join(tmp, '%s_%03d.png' % (v, i))).convert('RGB'), (VS * k, 0))
        ImageDraw.Draw(row).text((8, 6), title, fill=(30, 30, 30), font=font(15)); row.save(os.path.join(tmp, 'row_%03d.png' % i))
    lst = os.path.join(tmp, 'list.txt'); rest = int(.5 * FPS) if MODE == 'ram' else 0
    with open(lst, 'w') as f:
        for _ in range(3):
            for i in range(nf): f.write("file 'row_%03d.png'\nduration %.5f\n" % (i, 1 / FPS))
            for _r in range(rest): f.write("file 'row_000.png'\nduration %.5f\n" % (1 / FPS))
    vp = os.path.join(PREV, 'driver_%s.mp4' % MODE)
    r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'fps=%d,format=yuv420p' % FPS, '-c:v', 'libx264', '-crf', '27', '-movflags', '+faststart', vp], cwd=tmp)
    print('DRIVER video ->', vp, os.path.getsize(vp) if os.path.exists(vp) else 'FAILED', r.returncode)
    shutil.rmtree(tmp)
