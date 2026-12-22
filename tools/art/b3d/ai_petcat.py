"""Rig and animate the owner's pet Cat (Tripo GLB, 21 Dec; sheet v2, owner: "redraw" with the tail curved to one side, "go for it")
on the Dog's four-legged rig (ai_dog.py), like ai_petdog.py.
  python3 ai_petcat.py PetCat.glb OUT.glb [tris=12000] [tex=1024] [scale=.62]
Tripo's cat stands off centre (its body centre at x +.043) and its tail curls up and off to the cat's right (-x), so the model is
first moved to x 0 (center()), and the tail is skinned by where it is (everything behind the hips, y > .29) instead of ai_dog's
straight-tail test. Joints measured from this model (raw units): back .455, belly .22, front legs x .075 y -.30, hind legs
x .128 y .25, head at y -.36 z .56, tail from (-.07, .27, .43) to (-.20, .44, .575). Scale .62 puts its back at about 0.7 of the
pet dog's. Clips: idle, walk, run, bite (a swat), collapse; the gallop and the shake are added by the same steps as the dog."""
import bpy, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ai_dog, ai_stag, ai_petdog
K = .62; XOFF = .043; TAIL_Y = .29


def bones(co):
    k = K; zmax = co[:, 2].max(); ymin = co[:, 1].min()
    back, lo, fx, fy, bx, by = .455, .22, .075, -.30, .128, .25
    J = {
        'hips': ((0, by - .03, back - .02), (0, .0, back), None),
        'chest': ((0, .0, back), (0, fy - .02, back + .01), 'hips'),
        'neck': ((0, fy - .02, back + .01), (0, -.36, .56), 'chest'),
        'head': ((0, -.36, .56), (0, -.50, .50), 'neck'),
        'tail': ((-.07, .27, .43), (-.20, .44, .575), 'hips'),
    }
    for side, sg in (('L', 1), ('R', -1)):
        J['fupper.' + side] = ((sg * fx, fy, back - .07), (sg * fx, fy, .20), 'chest')
        J['flower.' + side] = ((sg * fx, fy, .20), (sg * fx, fy + .01, .05), 'fupper.' + side)
        J['fpaw.' + side] = ((sg * fx, fy + .01, .05), (sg * fx, fy - .05, .012), 'flower.' + side)
        J['bthigh.' + side] = ((sg * bx, by - .05, back - .07), (sg * bx, by + .01, .24), 'hips')
        J['bshin.' + side] = ((sg * bx, by + .01, .24), (sg * bx, by, .07), 'bthigh.' + side)
        J['bpaw.' + side] = ((sg * bx, by, .07), (sg * bx, by - .06, .012), 'bshin.' + side)
    J = {n: (tuple(c * k for c in h), tuple(c * k for c in t), p) for n, (h, t, p) in J.items()}
    # ymax is set so ai_dog's straight-tail test (|x| < .035, y > ymax - .1) finds nothing; skin() below handles the tail
    return J, dict(fx=fx * k, bx=bx * k, fy=fy * k, by=by * k, back=back * k, body_lo=lo * k, ymin=ymin, ymax=9, zmax=zmax)


_skin = ai_dog.skin
def skin(o, ao, J, info):
    _skin(o, ao, J, info); G = o.vertex_groups; n = 0
    for v in o.data.vertices:
        if v.co[1] > TAIL_Y * K and v.co[2] > info['body_lo']:
            for g in list(v.groups): G[g.group].remove([v.index])
            G['tail'].add([v.index], 1.0, 'REPLACE'); n += 1
    print('tail vertices', n, flush=True)


def center(src, dst):   # move the cat to x 0 and save a copy (the texture comes along)
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            ob.data.transform(ob.matrix_world); ob.matrix_world.identity(); ob.data.transform(__import__('mathutils').Matrix.Translation((-XOFF, 0, 0)))
    bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_yup=True)


CLIPS = [('idle', ai_petdog.idle, 2.0, True), ('walk', ai_petdog.walk, .8, True), ('run', ai_dog.run, .45, True),
         ('bite', ai_dog.attack, .8, False), ('collapse', ai_dog.collapse, 1.0, False)]

if __name__ == '__main__':
    a = sys.argv[1:]; opt = dict(x.split('=', 1) for x in a if '=' in x); pos = [x for x in a if '=' not in x]
    K = float(opt.get('scale', K)); ai_stag.K = K; ai_stag.bones = bones; ai_dog.bones = bones; ai_dog.CLIPS = CLIPS; ai_dog.skin = skin
    mid = os.path.splitext(os.path.abspath(pos[1]))[0] + '.centred.glb'; center(os.path.abspath(pos[0]), mid)
    ai_stag.main(mid, pos[1], int(opt.get('tris', 12000)), int(opt.get('tex', 1024)), opt.get('blend'))
