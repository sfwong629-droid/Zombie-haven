# driver_model.py -- WALKER.raw.glb OUT.glb : the Delivery Driver's model for PREVIEWS (a new kind; 14-ZOMBIE-MOVES.md, 09-STORY.md: a Route 9
# driver, one of Marcus's old colleagues, in a Forever Fresh cap and jacket, still pushing a loaded trolley). Not in the game.
# The base is the game's male Walker (assets/characters/ai3d_v2/zombie_walker.glb, opened up first with unmeshopt.mjs): same body, rig,
# clips and rotting skin, re-dressed here in code (no new AI model):
#   - a delivery jacket: a shell of the Walker's own torso and arm faces pushed out a little, skinned with the same weights, with its own
#     texture painted here (the Walker's shading kept, the cloth in the brand's colours: green body, cream sleeves, a dark zip, a chest
#     badge and a "FOREVER FRESH" print on the back). Torn: the right sleeve ends above the elbow, a hole at the belly, a ragged hem.
#   - a stand-up collar and a Forever Fresh cap (dome, peak, button; cream front panel with a green badge), skinned to the chest and head.
#     The Walker's hair tufts that would poke through the cap are cut away.
#   - the trolley, a separate set of objects (root 'trolley': frame, four wheels, 'trolley_load' the lower cases, 'trolley_top' the top
#     cases and the open one with tins), a flat-bed push trolley stacked chest high with cases of Forever Fresh. Its origin is on the
#     ground under the middle of the push bar; the grips are at (+-GRIP_X, 0, BAR_Z) in its own space. No weapon.
# Brand colours: cream and green (10-VIDEO.md: the lorry's "cream-and-green side already matches the tin"; 25-STORY-FILES.md: balloons).
# Rig: +X its left, -Y forward, +Z up; the Walker is 1.0 tall.
import bpy, bmesh, sys, os, math, tempfile
import numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[sys.argv.index('--') + 1:]; src, out = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ao = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['body']; me = body.data
ao.data.pose_position = 'REST'; bpy.context.view_layer.update()
TMP = tempfile.mkdtemp()
GREEN, CREAM, DGREEN, ZIP = (56, 128, 68), (224, 210, 170), (28, 70, 42), (40, 42, 40)
BAR_Z, GRIP_X = .50, .10
def lin(c): return tuple(((x / 255) / 12.92 if x / 255 <= .04045 else ((x / 255 + .055) / 1.055) ** 2.4) for x in c) + (1,)
def font(s):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
    except Exception: return ImageFont.load_default()
def flat(name, c):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.diffuse_color = lin(c)
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = .9; b.inputs['Metallic'].default_value = 0
    return m
def textured(name, pil):
    p = os.path.join(TMP, name + '.png'); pil.save(p); im = bpy.data.images.load(p); im.pack(); im.name = name + '_tex'
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9; b.inputs['Metallic'].default_value = 0
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color']); m.node_tree.nodes.active = t
    return m
def noise(P, f=1.):   # smooth 0..1 blotches from a position
    x, y, z = P[..., 0] * f, P[..., 1] * f, P[..., 2] * f
    return .5 + .25 * np.sin(37 * x + 1.3) * np.sin(41 * y + 2.1) * np.sin(29 * z + .7) + .25 * np.sin(83 * x + 4.1 + 3 * np.sin(31 * z)) * np.sin(71 * y + .3) * np.sin(67 * z + 1.9)

# ---------- the Walker's parts ----------
gname = {g.index: g.name for g in body.vertex_groups}
dom = [gname[max(v.groups, key=lambda g: g.weight).group] if v.groups else '' for v in me.vertices]
co = np.array([v.co[:] for v in me.vertices])
EB = {b.name: (np.array(b.head_local[:]), np.array(b.tail_local[:])) for b in ao.data.bones}
def along(bone, p): h, t = EB[bone]; d = t - h; return float(np.dot(p - h, d) / np.dot(d, d))
def hem(p): ang = math.atan2(p[1] - .01, p[0]); return .405 + .014 * math.sin(5 * ang + .6) + .009 * math.sin(11 * ang + 2.)
def in_jacket(f):
    c = np.mean([co[i] for i in f.vertices], axis=0); parts = {dom[i] for i in f.vertices}
    if parts & {'hand.L', 'hand.R', 'fingers.L', 'fingers.R', 'head', 'shin.L', 'shin.R', 'foot.L', 'foot.R'}: return False
    if 'neck' in parts and c[2] > .735: return False
    if parts & {'pelvis', 'thigh.L', 'thigh.R'} and c[2] < hem(c): return False
    if 'forearm.R' in parts or 'upperarm.R' in parts:      # the right sleeve torn off above the elbow
        ang = math.atan2(c[1], c[2])
        if 'forearm.R' in parts or along('upperarm.R', c) > .62 + .10 * math.sin(4 * ang) + .05 * math.sin(9 * ang + 1): return False
    d = c - np.array((.055, -.07, .475))                    # a hole at the belly, on its left
    if np.linalg.norm(d * (1, .5, 1.25)) < .026 + .008 * math.sin(40 * c[0]) * math.sin(55 * c[2]): return False
    return True
keep = [f.index for f in me.polygons if in_jacket(f)]

# ---------- the jacket's texture: the brand's colours over the Walker's own shading ----------
img = bpy.data.images['body_tex']; TW, TH = img.size; src_px = np.array(img.pixels[:], dtype=np.float32).reshape(TH, TW, 4)
lum = src_px[..., :3] @ np.array((.3, .59, .11), dtype=np.float32)
def logo_back():
    im = Image.new('RGBA', (300, 210), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((4, 4, 295, 205), fill=CREAM + (255,), outline=DGREEN + (255,), width=7)
    d.text((150, 78), 'FOREVER', fill=DGREEN + (255,), font=font(46), anchor='mm'); d.text((150, 130), 'FRESH', fill=GREEN + (255,), font=font(54), anchor='mm')
    d.ellipse((132, 22, 168, 46), fill=GREEN + (255,)); d.line((100, 168, 200, 168), fill=DGREEN + (255,), width=5)
    return np.array(im)[::-1].astype(np.float32) / 255
def logo_badge():
    im = Image.new('RGBA', (96, 64), CREAM + (255,)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 95, 63), outline=DGREEN + (255,), width=5)
    d.text((48, 33), 'FF', fill=DGREEN + (255,), font=font(40), anchor='mm'); return np.array(im)[::-1].astype(np.float32) / 255
LB, LG = logo_back(), logo_badge()
BACK = (-.082, .082, .515, .63); BADGE = (.028, .082, .612, .648)     # x0, x1, z0, z1 in the rest pose
def stamp(col, P, m, L, box, flip):
    x0, x1, z0, z1 = box; u = (P[:, 0] - x0) / (x1 - x0); v = (P[:, 2] - z0) / (z1 - z0)
    if flip: u = 1 - u
    ok = m & (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
    if not ok.any(): return
    px = L[(v[ok] * L.shape[0]).astype(int), (u[ok] * L.shape[1]).astype(int)]; al = px[:, 3:4]
    col[ok] = col[ok] * (1 - al) + px[:, :3] * al
def cloth(P, part, ny, sh, orig):   # P n x 3 rest positions, part the face's bone, ny the face normal's y, sh the Walker's shading, orig his colour there
    n = len(P); G, C, D = (np.array(c, dtype=np.float32) / 255 for c in (GREEN, CREAM, DGREEN)); col = np.tile(G, (n, 1))
    if part.startswith(('upperarm', 'forearm')):
        col[:] = C; s = np.array([along('forearm.' + part[-1], p) for p in P]) if part.startswith('forearm') else np.zeros(n)
        col[s > .72] = D                                                   # the cuff
    else:
        col[P[:, 2] < .405 + .045] = D                                     # the ribbed hem
        col[P[:, 2] > .700] = C                                            # the collar's base
        front = np.full(n, ny < -.2)
        col[front & (np.abs(P[:, 0] - .004) < .0055)] = np.array(ZIP, dtype=np.float32) / 255
        stamp(col, P, front, LG, BADGE, False); stamp(col, P, np.full(n, ny > .3), LB, BACK, True)
    grime = 1 - .30 * np.clip(noise(P, 1.) - .45, 0, 1) * 2 - .25 * np.clip((.47 - P[:, 2]) / .08, 0, 1) * noise(P, 2.3)
    col = col * (np.clip(sh, .45, 1.22) * grime)[:, None]
    red = (orig[:, 0] > 1.35 * orig[:, 1]) & (orig[:, 0] > 1.35 * orig[:, 2]) & (orig[:, 0] > .12)   # his blood stains stay
    col[red] = orig[red] * .85
    spl = noise(P + .37, 1.7) > .86                                        # a few dried splashes of his own
    col[spl] = col[spl] * .35 + np.array((.30, .05, .04), dtype=np.float32) * .65
    return np.clip(col, 0, 1)
uvl = me.uv_layers.active.data; me.calc_loop_triangles(); keepset = set(keep)
refs = {}
canvas = np.zeros((TH, TW, 4), dtype=np.float32); canvas[..., :3] = np.array(GREEN, dtype=np.float32) / 255 * .8; canvas[..., 3] = 1
def part_of(f):
    ps = [dom[i] for i in f.vertices]; return max(set(ps), key=ps.count)
shade_ref = {}
for lt in me.loop_triangles:
    if lt.polygon_index not in keepset: continue
    f = me.polygons[lt.polygon_index]; part = part_of(f)
    uv = np.array([uvl[l].uv[:] for l in lt.loops]) * (TW, TH); P3 = np.array([co[i] for i in lt.vertices])
    x0, y0 = np.floor(uv.min(0) - 1.5).astype(int); x1, y1 = np.ceil(uv.max(0) + 1.5).astype(int)
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, TW - 1), min(y1, TH - 1)
    if x1 < x0 or y1 < y0: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    (ax, ay), (bx, by), (cx, cy) = uv; den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-9: continue
    w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / den; w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / den; w2 = 1 - w0 - w1
    eps = 1.6 / max(1., math.sqrt(abs(den))); m = (w0 >= -eps) & (w1 >= -eps) & (w2 >= -eps)
    if not m.any(): continue
    iy, ix = np.nonzero(m); W3 = np.stack([w0[m], w1[m], w2[m]], 1); P = W3 @ P3
    orig = src_px[iy + y0, ix + x0, :3]; l_ = lum[iy + y0, ix + x0]
    if part not in shade_ref:      # the middle brightness of this part of the Walker, so each cloth keeps its folds but not his colours
        vs = [i for i, d_ in enumerate(dom) if d_ == part]; shade_ref[part] = None
        ls = [lum[min(TH - 1, int(uvl[l].uv[1] * TH)), min(TW - 1, int(uvl[l].uv[0] * TW))] for ff in me.polygons if part_of(ff) == part for l in ff.loop_indices]
        shade_ref[part] = float(np.median(ls)) or .2
    canvas[iy + y0, ix + x0, :3] = cloth(P, part, f.normal.y, l_ / shade_ref[part], orig)
jacket_mat = textured('jacket', Image.fromarray((canvas[::-1] * 255).astype(np.uint8), 'RGBA').convert('RGB'))

# ---------- the jacket's shell ----------
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.duplicate(); jk = bpy.context.object; jk.name = 'jacket'
bm = bmesh.new(); bm.from_mesh(jk.data); bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keepset], context='FACES')
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.normal_update()
dl = bm.verts.layers.deform.verify(); gi = {g.name: g.index for g in jk.vertex_groups}
arm_g = [gi[n] for n in ('upperarm.L', 'forearm.L', 'upperarm.R', 'forearm.R')]
for v in bm.verts:
    wa = sum(v[dl].get(g, 0) for g in arm_g); d = .017 * (1 - wa) + .013 * wa
    if v.co.z < .46: d += .008 * (.46 - v.co.z) / .06           # the hem stands off a little
    v.co += v.normal * d
bm.to_mesh(jk.data); bm.free()
jk.data.materials.clear(); jk.data.materials.append(jacket_mat)
try: jk.data.attributes.remove(jk.data.attributes['custom_normal'])
except Exception: pass
for p in jk.data.polygons: p.use_smooth = True

def new_obj(name, verts, faces, mats, fmat=None, smooth=False, group=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.update()
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    for mt in mats: m.materials.append(mt)
    for i, p in enumerate(m.polygons):
        p.use_smooth = smooth
        if fmat: p.material_index = fmat[i]
    if group: o.vertex_groups.new(name=group).add(list(range(len(verts))), 1., 'REPLACE')
    return o
M_GREEN, M_CREAM, M_DGREEN = flat('ff_green', GREEN), flat('ff_cream', CREAM), flat('ff_dgreen', DGREEN)

# ---------- the collar: a stand-up band round the neck, open at the front ----------
V, F = [], []; N = 22
for i in range(N + 1):
    th = math.radians(-90 + 24 + (360 - 48) * i / N)        # from the front round the back to the front again
    for k, (r, z) in enumerate(((1., .712), (1.12, .752))):
        V.append((.064 * r * math.cos(th), .012 + .060 * r * math.sin(th) + (.006 if k else 0), z - (.010 if abs(i - N / 2) > N * .36 else 0) * k))
for i in range(N): F.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
collar = new_obj('collar', V, F, [M_CREAM], smooth=True, group='chest')

# ---------- the cap ----------
hv = co[[i for i, d_ in enumerate(dom) if d_ == 'head']]
CC = Vector((0, .004, .880)); RX, RY, RZ = .146, .149, .126         # the dome's middle (the rim's height: just above the brows) and half sizes
tilt = Matrix.Rotation(math.radians(-3), 4, 'X') @ Matrix.Rotation(math.radians(4), 4, 'Y') @ Matrix.Rotation(math.radians(7), 4, 'Z')   # pushed back and a little askew
capM = Matrix.Translation(CC) @ tilt
V, F, FM = [], [], []; SEG, RNG = 32, 9
for j in range(RNG + 1):
    el = (math.pi / 2) * j / RNG
    for i in range(SEG):
        az = 2 * math.pi * i / SEG; sq = 1 - .10 * math.cos(el) * max(0, -math.sin(az - math.pi / 2 + math.pi / 2))   # near round
        V.append((RX * math.cos(el) * math.cos(az), RY * math.cos(el) * math.sin(az), RZ * (math.sin(el) ** .85)))
for j in range(RNG):
    for i in range(SEG):
        q = (j * SEG + i, j * SEG + (i + 1) % SEG, (j + 1) * SEG + (i + 1) % SEG, (j + 1) * SEG + i); F.append(q)
        FM.append(1 if (SEG * 5 // 8 <= i < SEG * 7 // 8 and j < 6) else 0)      # the cream front panel
n0 = len(V)                                                            # the peak
PU, PV = 12, 4
for iv in range(PV + 1):
    for iu in range(PU + 1):
        u = -1 + 2 * iu / PU; v = iv / PV; az = math.radians(-90 + 62 * u)
        rim = Vector((RX * math.cos(az), RY * math.sin(az), 0))
        V.append((rim.x * (1 - .12 * v), rim.y - v * .125 * (1 - .45 * u * u), .004 - .030 * v - .022 * u * u * v))
for iv in range(PV):
    for iu in range(PU):
        b = n0 + iv * (PU + 1) + iu; F.append((b, b + 1, b + PU + 2, b + PU + 1)); FM.append(3)
V = [capM @ Vector(v) for v in V]
cap = new_obj('cap', V, F, [M_GREEN, M_CREAM, M_DGREEN, M_GREEN], FM, smooth=True, group='head')
def cap_badge():
    im = Image.new('RGB', (128, 80), CREAM); d = ImageDraw.Draw(im); d.ellipse((5, 5, 122, 74), fill=GREEN, outline=DGREEN, width=5)
    d.text((64, 41), 'FF', fill=CREAM, font=font(44), anchor='mm'); return im
V, F, UV = [], [], []; BU, BV = 6, 3                                      # the badge, laid on the front panel
for iv in range(BV + 1):
    for iu in range(BU + 1):
        az = math.radians(-90 + 17 * (-1 + 2 * iu / BU)); el = math.radians(17 + 29 * iv / BV)
        V.append(capM @ (1.025 * Vector((RX * math.cos(el) * math.cos(az), RY * math.cos(el) * math.sin(az), RZ * (math.sin(el) ** .85))))); UV.append((iu / BU, iv / BV))
for iv in range(BV):
    for iu in range(BU): b = iv * (BU + 1) + iu; F.append((b, b + 1, b + BU + 2, b + BU + 1))
badge = new_obj('cap_badge', V, F, [textured('ff_badge', cap_badge())], smooth=True, group='head'); ul = badge.data.uv_layers.new(name='UVMap')
for l in badge.data.loops: ul.data[l.index].uv = UV[l.vertex_index]
bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=.016, location=capM @ Vector((0, 0, RZ)))
btn = bpy.context.object; btn.name = 'cap_button'; btn.data.materials.append(M_DGREEN); btn.vertex_groups.new(name='head').add(list(range(len(btn.data.vertices))), 1., 'REPLACE')
# the hair that would stand out through the cap is cut away
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); inv = capM.inverted(); kill = []
for f in bm.faces:
    if all(dom[v.index] == 'head' for v in f.verts):
        for v in f.verts:
            p = inv @ v.co
            if p.z > -.004 and (p.x / RX) ** 2 + (p.y / RY) ** 2 + (max(p.z, 0) / RZ) ** 2 > .93 ** 2: kill.append(f); break
bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free()
print('DRIVER hair faces cut', len(kill), 'jacket faces', len(keep))

# ---------- one skinned mesh, like the other kinds ----------
bpy.ops.object.select_all(action='DESELECT')
for o in (jk, collar, cap, btn, badge): o.select_set(True)
body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.join()

# ---------- the trolley ----------
def box_mesh(name, boxes, mats):   # boxes: (min, max, material index for the sides, for the top and bottom, turn about Z in degrees, open top)
    V, F, FM, UV = [], [], [], []
    for (lo, hi, ms, mt, rz, opn) in boxes:
        lo, hi = Vector(lo), Vector(hi); c = (lo + hi) / 2; R = Matrix.Rotation(math.radians(rz), 3, 'Z'); n = len(V)
        for z in (lo.z, hi.z):
            for x, y in ((lo.x, lo.y), (hi.x, lo.y), (hi.x, hi.y), (lo.x, hi.y)): V.append(c + R @ (Vector((x, y, z)) - c))
        for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): F.append(tuple(n + k for k in q)); FM.append(ms); UV.append(((0, 0), (1, 0), (1, 1), (0, 1)))
        F.append((n + 3, n + 2, n + 1, n)); FM.append(mt); UV.append(((0, 0),) * 4)
        if not opn: F.append((n + 4, n + 5, n + 6, n + 7)); FM.append(mt); UV.append(((0, 0),) * 4)
    o = new_obj(name, V, F, mats, FM); uvl_ = o.data.uv_layers.new(name='UVMap')
    for p, uv in zip(o.data.polygons, UV):
        for li, t in zip(p.loop_indices, uv): uvl_.data[li].uv = t
    return o
def tube(p0, p1, r, n=8):
    p0, p1 = Vector(p0), Vector(p1); d = (p1 - p0).normalized(); s = d.orthogonal().normalized(); t = d.cross(s); V, F = [], []
    for p in (p0, p1):
        for i in range(n): a_ = 2 * math.pi * i / n; V.append(p + r * (math.cos(a_) * s + math.sin(a_) * t))
    for i in range(n): F.append((i, (i + 1) % n, n + (i + 1) % n, n + i))
    F.append(tuple(range(n - 1, -1, -1))); F.append(tuple(range(n, 2 * n))); return V, F
def join_parts(name, parts, mats):   # parts: (verts, faces, material index)
    V, F, FM = [], [], []
    for v, f, mi in parts: n = len(V); V += v; F += [tuple(n + k for k in q) for q in f]; FM += [mi] * len(f)
    return new_obj(name, V, F, mats, FM)
def case_label(blood):
    im = Image.new('RGB', (256, 128), (176, 140, 92)); d = ImageDraw.Draw(im)
    for y in range(0, 128, 7): d.line((0, y, 256, y), fill=(168, 132, 86), width=1)
    d.rectangle((0, 34, 256, 96), fill=GREEN); d.rectangle((0, 34, 256, 39), fill=CREAM); d.rectangle((0, 91, 256, 96), fill=CREAM)
    d.text((128, 56), 'FOREVER FRESH', fill=CREAM, font=font(25), anchor='mm'); d.text((128, 80), 'BEANS  x24', fill=CREAM, font=font(15), anchor='mm')
    d.text((128, 112), 'ROUTE 9', fill=(92, 70, 44), font=font(14), anchor='mm'); d.rectangle((0, 0, 255, 127), outline=(120, 92, 58), width=3)
    if blood:
        for (x, y, r) in ((70, 50, 26), (96, 78, 18), (60, 92, 12), (118, 44, 9), (84, 112, 8)): d.ellipse((x - r, y - r, x + r, y + r), fill=(96, 18, 16))
        for x in (62, 80, 97): d.line((x, 70, x - 4, 127), fill=(96, 18, 16), width=5)
    return im
M_CASE, M_CASEB, M_CARD = textured('ff_case', case_label(False)), textured('ff_case_blood', case_label(True)), flat('ff_card', (160, 126, 82))
M_STEEL, M_RUBBER, M_TIN = flat('trolley_steel', (58, 84, 66)), flat('trolley_rubber', (34, 34, 36)), flat('tin_metal', (176, 180, 184))
root = bpy.data.objects.new('trolley', None); bpy.context.scene.collection.objects.link(root); root.empty_display_size = .05
BED0, BED1, BEDZ = -.035, -.445, .085            # the bed runs from just in front of the bar to its nose; its top's height
parts = [tube((sx * .125, .0, BAR_Z), (sx * .125, BED0 - .01, BEDZ - .012), .0095) for sx in (1, -1)]
parts = [(v, f, 0) for v, f in parts] + [tube((-.125, 0, BAR_Z), (.125, 0, BAR_Z), .0105) + (0,)]
parts += [tube((sx * GRIP_X - .028, 0, BAR_Z), (sx * GRIP_X + .028, 0, BAR_Z), .0135) + (1,) for sx in (1, -1)]      # rubber grips
parts += [tube((-.125, BED0 + .01, .30), (.125, BED0 + .01, .30), .007) + (0,)]
frame = join_parts('trolley_frame', parts, [M_STEEL, M_RUBBER])
bedo = box_mesh('trolley_bed', [((-.145, BED1, BEDZ - .022), (.145, BED0, BEDZ), 0, 0, 0, False),
                                ((-.145, BED1 - .012, BEDZ - .022), (.145, BED1, BEDZ + .03), 0, 0, 0, False)], [M_STEEL])      # the bed and a toe board at the nose
for o in (frame, bedo): o.parent = root
WR = .031; wheels = []
for nm, x, y in (('FL', .115, BED1 + .05), ('FR', -.115, BED1 + .05), ('BL', .115, BED0 - .05), ('BR', -.115, BED0 - .05)):
    v, f = tube((-.012, 0, 0), (.012, 0, 0), WR, 12); v2, f2 = tube((-.014, 0, 0), (.014, 0, 0), WR * .45, 8)
    w = join_parts('trolley_wheel_' + nm, [(v, f, 0), (v2, f2, 1)], [M_RUBBER, M_STEEL]); w.location = (x, y, WR); w.parent = root; wheels.append(w)
    v, f = tube((x, y, WR * 2 + .002), (x, y, BEDZ - .02), .012, 6); fk = join_parts('trolley_fork_' + nm, [(v, f, 0)], [M_STEEL]); fk.parent = root
# the load: cases of Forever Fresh, two by two, three layers, then the top ones (one open, tins showing)
CW, CD, CHt = .134, .196, .112; import random; rnd = random.Random(9)
def cases(layers, z0, which=None, top=False):
    bx = []
    for L_ in layers:
        for ix in (0, 1):
            for iy in (0, 1):
                if which and (ix, iy) not in which: continue
                x = (-CW if ix else 0) + rnd.uniform(-.004, .004); y = BED0 - .012 - CD * (iy + 1) + rnd.uniform(-.004, .004); z = z0 + L_ * CHt
                blood = (iy == 1 and L_ >= 1 and ix == 0) or (top and iy == 1)
                bx.append(((x + .002, y + .002, z), (x + CW - .002, y + CD - .002, z + CHt - .003), 1 if blood else 0, 2, rnd.uniform(-3.5, 3.5) * (2.2 if top else 1), False))
    return bx
load = box_mesh('trolley_load', cases((0, 1, 2), BEDZ), [M_CASE, M_CASEB, M_CARD]); load.parent = root
ZT = BEDZ + 3 * CHt
tb = cases((0,), ZT, {(0, 1), (1, 0)}, True)
ox, oy = -CW + .004, BED0 - .012 - 2 * CD + .006                       # the open case at the nose, on his right
tb.append(((ox, oy, ZT), (ox + CW - .006, oy + CD - .008, ZT + CHt * .8), 0, 2, 5, True))
topo = box_mesh('trolley_top', tb, [M_CASE, M_CASEB, M_CARD])
tparts = []
def tin(c, lying=False):
    r, h = .021, .052; ax = Vector((1, .25, 0)).normalized() if lying else Vector((0, 0, 1)); c = Vector(c)
    for (a0, a1, rr, mi) in ((0, h, r, 2), (.012, h - .012, r + .0012, 1), (.019, h - .019, r + .002, 0)): v, f = tube(c + ax * a0, c + ax * a1, rr, 10); tparts.append((v, f, mi))
for i in range(2):
    for j in range(3): tin((ox + .034 + .058 * i, oy + .036 + .054 * j, ZT + CHt * .8 - .040))
tin((.03, BED0 - .012 - CD * .55, ZT + .021), True)                    # one loose tin on the lower case behind
tins = join_parts('trolley_tins', tparts, [M_GREEN, M_CREAM, M_TIN])
bpy.ops.object.select_all(action='DESELECT'); tins.select_set(True); topo.select_set(True); bpy.context.view_layer.objects.active = topo; bpy.ops.object.join()
topo.parent = root
for o in (load, topo):           # their origins at the middle of their base, so they can rock and hop
    zb = min(v.co.z for v in o.data.vertices); c = Vector((0, (BED0 + BED1) / 2, zb))
    o.data.transform(Matrix.Translation(-c)); o.location = c
root.location = (0, -.215, 0)    # where he holds it when standing
root['bar_z'] = BAR_Z; root['grip_x'] = GRIP_X; root['wheel_r'] = WR

ao.data.pose_position = 'POSE'; bpy.context.view_layer.update()
bpy.ops.object.select_all(action='SELECT')
kw = dict(filepath=out, export_format='GLB', export_animations=True, export_extras=True, export_yup=True)
try: bpy.ops.export_scene.gltf(export_image_format='WEBP', **kw)
except Exception as e: print('DRIVER webp export failed (%s), plain export' % e); bpy.ops.export_scene.gltf(**kw)
print('DRIVER model ->', out, os.path.getsize(out), 'bytes')
