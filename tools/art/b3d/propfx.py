# propfx.py -- an optional loose prop for preview renders (animvid.py, closeup.py): PROP = path of a JSON {"r": radius, "pos": [[x, y, z] or null, ...]},
# the prop's world place sampled evenly over the clip (null hides it). Made for the Thrower's rock: a lumpy grey-brown stone made here in code.
# With "kind": "balloon" (the Fizzbomb's extra move) each sample is {knot, ax, s} or null, and red shreds fly for a few frames after the pop.
# With "kind": "stream" (the Bile Spewer) each sample is {m: mouth, d: direction, v: speed, a: 0..1 how much} or null: a falling arc of
# yellow-green blobs from the mouth, splashing flat where it meets the ground. v2 (4 Dec): one continuous wobbling tube, droplets and a puddle.
import os, json, random, math, bpy
from mathutils import Vector, Quaternion
def _mat(o, c):
    m = bpy.data.materials.new('p'); m.diffuse_color = c; o.data.materials.append(m); o.color = c
def make_balloon(d):   # the Fizzbomb's balloon (kind "balloon"): knot at the origin, the body along +Z, radius 1; red, with a tied knot
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=1, location=(0, 0, 1.18)); o = bpy.context.object
    for v in o.data.vertices:
        if v.co.z < 0: f = 1 + .35 * v.co.z; v.co.x *= max(.25, f); v.co.y *= max(.25, f)    # a teardrop: narrower toward the knot
    for v in o.data.vertices: v.co.z = 1.18 + (v.co.z - 1.18) * 1.12
    for f in o.data.polygons: f.use_smooth = True
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.16, radius2=.05, depth=.22, location=(0, 0, .11)); k = bpy.context.object
    bpy.ops.mesh.primitive_torus_add(major_radius=.09, minor_radius=.05, location=(0, 0, .02)); r = bpy.context.object
    for x in (k, r): x.select_set(True)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); _mat(o, (.86, .1, .12, 1))
    bits = []
    for i in range(12):   # the pop: red shreds flying out
        bpy.ops.mesh.primitive_plane_add(size=1); b = bpy.context.object; _mat(b, (.86, .1, .12, 1)); b.hide_render = True; bits.append(b.name)
    o['_bits'] = json.dumps(bits); o['_pos'] = json.dumps(d['pos']); o['_kind'] = 'balloon'; return o
def place_balloon(o, u):
    pos = json.loads(o['_pos']); i = min(len(pos) - 1, max(0, int(round(u * (len(pos) - 1))))); q = pos[i]; bits = [bpy.data.objects[n] for n in json.loads(o['_bits'])]
    for b in bits: b.hide_render = True
    if q is None:   # just popped: shreds for a few frames after the last frame it was whole
        last = next((j for j in range(i, -1, -1) if pos[j] is not None), None)
        if last is None or i - last > 5: o.hide_render = True; return
        q = pos[last]; o.hide_render = True; c = Vector(q['knot']) + Vector(q['ax']) * q['s'] * 1.2; e = (i - last) / 5; rnd = random.Random(7)
        for b in bits:
            dv = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.6, 1))).normalized()
            b.hide_render = False; b.location = c + dv * q['s'] * (1.1 + 2.2 * e) - Vector((0, 0, .05 * e * e)); b.scale = [q['s'] * .45 * (1 - .5 * e)] * 3
            b.rotation_euler = (rnd.uniform(0, 6), rnd.uniform(0, 6), rnd.uniform(0, 6))
        return
    o.hide_render = False; s = q['s']; zs = s * (1 + 1.6 * max(0., 1 - s / .12))   # a limp balloon is long and thin
    o.location = Vector(q['knot']); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(q['ax'])); o.scale = (s, s, zs)
NB = 22
def make_stream(d):   # the Bile Spewer's stream (kind "stream", v2): one continuous tube along the arc (a curve with a bevel, its thickness wobbling
    # and tapering), droplets flung off it, and a splash puddle that spreads where it lands (owner, 4 Dec: the beads "doesn't look good")
    m = bpy.data.materials.new('bile'); m.diffuse_color = (.72, .82, .1, 1)
    cu = bpy.data.curves.new('streamc', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(NB - 1)
    tube = bpy.data.objects.new('stream', cu); bpy.context.scene.collection.objects.link(tube); tube.data.materials.append(m); tube.color = (.72, .82, .1, 1)
    bl = []
    for i in range(36):   # 18 droplets, 18 puddle pieces
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=1); b = bpy.context.object
        b.data.materials.append(m); b.color = (.72, .82, .1, 1); b.hide_render = True; bl.append(b.name)
    tube['_bl'] = json.dumps(bl); tube['_pos'] = json.dumps(d['pos']); tube['_kind'] = 'stream'; tube['_r'] = d.get('r', .03); tube.hide_render = True; return tube
def place_stream(o, u):
    pos = json.loads(o['_pos']); n = len(pos); i = min(n - 1, max(0, int(round(u * (n - 1))))); q = pos[i]; bl = [bpy.data.objects[nm] for nm in json.loads(o['_bl'])]
    for b in bl: b.hide_render = True
    o.hide_render = True
    if not q or q['a'] <= 0:   # no stream now: the puddle stays where the last one landed
        last = next((pos[j] for j in range(i, -1, -1) if pos[j] and pos[j]['a'] > .25 and pos[j].get('cut', 0) > 0), None)
        if last is None: return
        q = dict(last); q['_puddle_only'] = True
    m, dd, v, a = Vector(q['m']), Vector(q['d']).normalized(), q.get('v', 1.6), q['a']; r = o['_r']; g = Vector((0, 0, -4.9)); ph = u * 40
    pts, T = [], None
    bz = dd.z * v; sg_ = (bz + math.sqrt(bz * bz + 4 * 4.9 * max(.01, m.z))) / (2 * 4.9)   # when the arc meets the ground
    for k in range(NB):
        c_ = q.get('cut', 0.) if not q.get('_puddle_only') else 0.; L_ = sg_ * 1.02 if (c_ > 0 or q.get('_puddle_only')) else .5 * max(.15, a)
        s_ = L_ * (c_ + (1 - c_) * k / (NB - 1)); p = m + dd * v * s_ + g * s_ * s_
        if p.z <= .004: p.z = .004; T = p; pts.append(p); break
        pts.append(p)
    while len(pts) < NB: pts.append(pts[-1].copy())
    only = q.get('_puddle_only', False)
    sp = o.data.splines[0]
    for k, p in enumerate(pts):
        f = k / (NB - 1); wob = 1 + .28 * math.sin(ph * 1.7 + k * 1.3) + .15 * math.sin(ph * 3.1 - k * 2.1)
        sp.points[k].co = (p.x, p.y, p.z, 1); sp.points[k].radius = r * (.45 + .45 * a) * (.45 + 1.1 * min(1., f * 2.2) - .35 * f) * wob
    o.hide_render = only
    rnd = random.Random(int(u * 997) + 7)
    for k in range(0 if only else (18 if a > .25 else 6)):   # droplets flung off the stream
        b = bl[k]; f = rnd.uniform(.05, .9); idx = min(len(pts) - 1, int(f * (len(pts) - 1))); p = pts[idx]
        off = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.6, 1))) * r * rnd.uniform(1.5, 4)
        b.hide_render = False; b.location = p + off; w = r * rnd.uniform(.25, .55); b.scale = (w, w, w * 1.6)
    if T is not None:
        grow = 1. if only else min(1., a * 1.4)
        for k in range(18):   # the puddle: flat, uneven blobs round where it lands, and a few splashes jumping up
            b = bl[18 + k]; ang = k * 2.4 + rnd.uniform(-.3, .3)
            if k < 13:
                d_ = r * rnd.uniform(.5, 4.2) * grow; b.location = T + Vector((math.cos(ang) * d_, math.sin(ang) * d_ * 1.2, .002)); w = r * rnd.uniform(1.3, 2.8) * (.5 + .5 * grow); b.scale = (w, w * rnd.uniform(.8, 1.4), w * .12)
            elif only: continue
            else:
                h = abs(math.sin(ph * 2.3 + k)) * r * 4; d_ = r * rnd.uniform(1, 3); b.location = T + Vector((math.cos(ang) * d_, math.sin(ang) * d_, h)); w = r * .35; b.scale = (w, w, w * 1.4)
            b.hide_render = False
def make_cable(d):   # the Lineman's cable (kind "cable"): a black tube through the sample's points, an optional wooden post, and sparks
    # (each sample {p: points, s: spark point or null, sa: 0..1, post: [bottom, top] or null}; the number of points stays the same)
    n = len(d['pos'][0]['p']); m = bpy.data.materials.new('cable'); m.diffuse_color = (.07, .07, .08, 1)
    cu = bpy.data.curves.new('cablec', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = d.get('r', .01); cu.bevel_resolution = 3; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(n - 1); sp.use_endpoint_u = True; sp.order_u = 3; cu.resolution_u = 8
    o = bpy.data.objects.new('cable', cu); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m); o.color = (.07, .07, .08, 1)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=1, depth=1); po = bpy.context.object; mp = bpy.data.materials.new('post')
    mp.diffuse_color = (.36, .25, .15, 1); po.data.materials.append(mp); po.color = (.36, .25, .15, 1); po.hide_render = True
    sl = []
    for i in range(14):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); b = bpy.context.object; ms = bpy.data.materials.new('spark')
        ms.diffuse_color = (1, .93, .35, 1); b.data.materials.append(ms); b.color = (1, .93, .35, 1); b.hide_render = True; sl.append(b.name)
    o['_post'] = po.name; o['_sl'] = json.dumps(sl); o['_pos'] = json.dumps(d['pos']); o['_kind'] = 'cable'; o['_H'] = d.get('H', 1.); return o
def place_cable(o, u):
    pos = json.loads(o['_pos']); i = min(len(pos) - 1, max(0, int(round(u * (len(pos) - 1))))); q = pos[i]; H = o['_H']
    for k, p in enumerate(q['p']): o.data.splines[0].points[k].co = (p[0], p[1], p[2], 1)
    po = bpy.data.objects[o['_post']]
    if q.get('post'):
        a, b = Vector(q['post'][0]), Vector(q['post'][1]); po.location = (a + b) / 2; po.scale = (.03 * H, .03 * H, (b - a).length); po.hide_render = False
    else: po.hide_render = True
    rnd = random.Random(i * 7 + 1)
    for b in [bpy.data.objects[n] for n in json.loads(o['_sl'])]:
        b.hide_render = True
        if q.get('s') and q.get('sa', 0) > .05 and rnd.random() < .4 + .6 * q['sa']:
            d_ = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.6, 1))) * .10 * H * q['sa']
            b.location = Vector(q['s']) + d_; s_ = .009 * H * rnd.uniform(.6, 1.6); b.scale = (s_, s_, s_); b.hide_render = False
def make_body(d):   # the Nurse's fallen walker (kind "body"): another model, imported, lying in front, posed bone by bone per sample
    # (each sample {bone: [quaternion wxyz, location]}; d: glb, yaw in degrees, loc)
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=d['glb'])
    new = set(bpy.data.objects) - before; aw = next(o for o in new if o.type == 'ARMATURE')
    if aw.animation_data:
        aw.animation_data.action = None
        for tr in aw.animation_data.nla_tracks: tr.mute = True
    for o in new:
        if o.type == 'MESH' and (o.name.startswith('weapon_') or o.name.startswith('armor')): o.hide_render = True
    for pb in aw.pose.bones: pb.rotation_mode = 'QUATERNION'
    aw.rotation_mode = 'XYZ'; aw.rotation_euler = (0, 0, math.radians(d.get('yaw', 0))); aw.location = Vector(d['loc'])
    aw['_pos'] = json.dumps(d['pos']); aw['_kind'] = 'body'; return aw
def place_body(o, u):
    pos = json.loads(o['_pos']); i = min(len(pos) - 1, max(0, int(round(u * (len(pos) - 1))))); q = pos[i]
    for pb in o.pose.bones:
        if pb.name in q: pb.rotation_quaternion = Quaternion(q[pb.name][0]); pb.location = Vector(q[pb.name][1])
    if '_loc' in q: o.location = Vector(q['_loc'])          # a body that is dragged (the female Soldier's tend)
def make():
    p = os.environ.get('PROP')
    if not p: return None
    d = json.load(open(p))
    if d.get('kind') == 'balloon': return make_balloon(d)
    if d.get('kind') == 'stream': return make_stream(d)
    if d.get('kind') == 'cable': return make_cable(d)
    if d.get('kind') == 'body': return make_body(d)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=d.get('r', .05)); o = bpy.context.object; rnd = random.Random(3)
    for v in o.data.vertices: v.co *= 1 + rnd.uniform(-.22, .18)
    o.scale = (1.15, 1, .85); m = bpy.data.materials.new('rock'); m.diffuse_color = (.45, .41, .36, 1); o.data.materials.append(m); o.color = (.45, .41, .36, 1)
    for f in o.data.polygons: f.use_smooth = False
    o['_pos'] = json.dumps(d['pos']); return o
def place(o, u):
    if o is None: return
    if o.get('_kind') == 'balloon': return place_balloon(o, u)
    if o.get('_kind') == 'stream': return place_stream(o, u)
    if o.get('_kind') == 'cable': return place_cable(o, u)
    if o.get('_kind') == 'body': return place_body(o, u)
    pos = json.loads(o['_pos']); i = min(len(pos) - 1, max(0, int(round(u * (len(pos) - 1))))); q = pos[i]
    if q is None: o.hide_render = True
    else: o.hide_render = False; o.location = Vector(q); o.rotation_euler = (u * 9, u * 5, 0)
