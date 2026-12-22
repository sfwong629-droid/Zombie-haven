"""Rig and animate the owner's pet Dog (Tripo GLB, 21 Dec) on the Infected Dog's four-legged rig (ai_dog.py).
  python3 ai_petdog.py PetDog.glb OUT.glb [tris=14000] [tex=1024] [scale=.85]
Same bone names as the Dog. The joints are measured from this model: a farm dog standing square, nose at -Y, its tail held straight
out behind at back height (not hanging like the Infected Dog's). Clips: idle, walk (a calm pet walk, head up, tail wagging),
run (today's trot-gallop; build_petdog.sh swaps in doggallop.py's real gallop), bite (the Dog's lunge), collapse.
The sniff and shake off (zmove_dog.py shake) is added by build_petdog.sh."""
import bpy, os, sys, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ai_dog, ai_stag
K = .85


def bones(co):
    k = K; zmax = co[:, 2].max(); ymin, ymax = co[:, 1].min(), co[:, 1].max()
    def legx(y0, y1, z):
        s = co[(co[:, 1] > y0 * k) & (co[:, 1] < y1 * k) & (np.abs(co[:, 2] - z * k) < .012 * k) & (co[:, 0] > .015 * k)]
        return float(s[:, 0].mean()) / k, float(s[:, 1].mean()) / k
    fx, fyl = legx(-.32, -.10, .17); fxp, fyp = legx(-.32, -.10, .03)
    bx, byl = legx(.12, .34, .17); bxp, byp = legx(.12, .34, .03)
    back = .48; body_lo = .27
    J = {
        'hips': ((0, byl - .03, back), (0, .0, back + .01), None),
        'chest': ((0, .0, back + .01), (0, fyl - .02, back + .03), 'hips'),
        'neck': ((0, fyl - .02, back + .03), (0, -.33, .60), 'chest'),
        'head': ((0, -.33, .60), (0, -.50, .55), 'neck'),
        'tail': ((0, .31, .42), (0, .50, .42), 'hips'),
    }
    for side, sg in (('L', 1), ('R', -1)):
        J['fupper.' + side] = ((sg * fx, fyl - .02, back - .08), (sg * fx, fyl, .22), 'chest')
        J['flower.' + side] = ((sg * fx, fyl, .22), (sg * fxp, fyp + .03, .06), 'fupper.' + side)
        J['fpaw.' + side] = ((sg * fxp, fyp + .03, .06), (sg * fxp, fyp - .04, .015), 'flower.' + side)
        J['bthigh.' + side] = ((sg * bx, byl - .05, back - .08), (sg * bx, byl, .25), 'hips')
        J['bshin.' + side] = ((sg * bx, byl, .25), (sg * bxp, byp + .02, .08), 'bthigh.' + side)
        J['bpaw.' + side] = ((sg * bxp, byp + .02, .08), (sg * bxp, byp - .05, .012), 'bshin.' + side)
    J = {n: (tuple(c * k for c in h), tuple(c * k for c in t), p) for n, (h, t, p) in J.items()}
    # skin(): its 'tail' test is y > ymax - .1 and z < back - .02 and |x| < .035: here the straight tail from y .31 back
    return J, dict(fx=fx * k, bx=bx * k, fy=fyl * k, by=byl * k, back=.48 * k, body_lo=body_lo * k, ymin=ymin, ymax=.41 * k, zmax=zmax)


def walk(t):   # a calm four-beat pet walk: head carried level, small bob, tail up and wagging
    P = ai_dog.gait(t, {'b.L': 0, 'f.L': .25, 'b.R': .5, 'f.R': .75}, 22, 40, spine=1.5, bob=.006, head=2, tailw=22)
    P['neck'] = (-4 + P['neck'][0], 0, 0); P['tail'] = (12, 0, P['tail'][2]); return P

def idle(t):   # breathing, looking about, tail wagging slowly
    P = ai_dog.idle(t); P['neck'] = (-8 + 2 * math.sin(2 * math.pi * t), 0, 6 * math.sin(2 * math.pi * t + 1))
    P['tail'] = (14, 0, 18 * math.sin(4 * math.pi * t)); return P

CLIPS = [('idle', idle, 2.0, True), ('walk', walk, .8, True), ('run', ai_dog.run, .45, True),
         ('bite', ai_dog.attack, .8, False), ('collapse', ai_dog.collapse, 1.0, False)]

if __name__ == '__main__':
    a = sys.argv[1:]; opt = dict(x.split('=', 1) for x in a if '=' in x); pos = [x for x in a if '=' not in x]
    K = float(opt.get('scale', K)); ai_stag.K = K; ai_stag.bones = bones; ai_dog.bones = bones; ai_dog.CLIPS = CLIPS
    ai_stag.main(pos[0], pos[1], int(opt.get('tris', 14000)), int(opt.get('tex', 1024)), opt.get('blend'))
