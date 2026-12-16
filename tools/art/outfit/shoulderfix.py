# Level the survivors' shoulders (owner, 15 Dec: "whats with the imbalance should also?").
# The rest pose is symmetric, but the idle-type clips (idle, carry/gun/melee holds, talk, wave) roll the chest 3 degrees to one side,
# so the left shoulder stands up to 3.5 cm lower than the right; the walks do it by 0.5 cm.
# For every key of the chest track in the clips below this finds the roll delta (about the pelvis's Z axis, the front-to-back axis) that makes the two upper-arm joints
# the same height: chest' = Rz(delta) * chest. Idle-type clips are levelled at every key ("level"); walks/runs only lose their mean tilt ("mean": one delta for the whole clip, the sway stays).
# Everything that hangs off the chest keeps its own world orientation: neck' = chest'^-1 * chest * neck, and in "keep" clips both upper arms too (the arms hang where they did, hands and held
# weapons stay put). In the "follow" clips (carry: the crate is on the chest; gun holds: the rifle is) the arms turn with the chest so the hands stay on the prop.
# idle and talk also get one small turn of both upper arms (armRoll) so the two arms hang the same distance from the body.
# The game applies this at load in applyShoulderFix (js/render3d.js), after the swing fix. Output: assets/characters/ai3d_v2/shoulder_fix.json
#   {rule, tracks: {m3|f3: {clip: {mode, arms, armRoll, times (chest keys), roll (radians)}}}}; the script prints shoulder heights and arm gaps before / after from a forward-kinematics of the whole skeleton.
# python3 tools/art/outfit/shoulderfix.py      (needs node with the gltf-transform packages of tools/art; DECOMP=<path of a decomp.mjs that can run> overrides; numpy)
import json, struct, math, subprocess, tempfile, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'assets/characters/ai3d_v2/shoulder_fix.json')
LEVEL = ['idle', 'carry_idle', 'gun_hold_idle', 'melee_hold_idle', 'melee2h_hold_idle', 'spear_hold_idle', 'talk', 'wave']
MEAN = ['walk', 'walk_f', 'run', 'jog', 'melee_hold_walk', 'gun_hold_walk', 'melee_hold_jog', 'gun_hold_jog']
FOLLOW = ['carry_idle', 'gun_hold_idle', 'gun_hold_walk', 'gun_hold_jog']   # the prop sits on the chest bone
GAP = ['idle']   # clips whose two arms are made to hang the same distance from the body
MODELS = [('m3', 'survivor_m3.glb'), ('f3', 'survivor_f3.glb')]

def readglb(p):
    b = open(p, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); off = 20 + L; BL = struct.unpack('<I', b[off:off + 4])[0]
    return j, b[off + 8:off + 8 + BL]
def acc(j, binb, i):
    ac = j['accessors'][i]; bv = j['bufferViews'][ac['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[ac['type']]; o = bv.get('byteOffset', 0) + ac.get('byteOffset', 0)
    v = np.frombuffer(binb, dtype='<f4', count=ac['count'] * n, offset=o).astype(np.float64)
    return v.reshape(ac['count'], n) if n > 1 else v
# quaternions as (x, y, z, w)
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])
def qinv(a): return np.array([-a[0], -a[1], -a[2], a[3]])
def qrz(d): return np.array([0, 0, math.sin(d / 2), math.cos(d / 2)])
def qslerp(a, b, t):
    d = float(np.dot(a, b))
    if d < 0: b = -b; d = -d
    if d > 0.9995: r = a + (b - a) * t; return r / np.linalg.norm(r)
    th = math.acos(d); return (a * math.sin((1 - t) * th) + b * math.sin(t * th)) / math.sin(th)
def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def sample(times, vals, t, quat):
    if t <= times[0]: return vals[0]
    if t >= times[-1]: return vals[-1]
    i = int(np.searchsorted(times, t, side='right')) - 1; u = (t - times[i]) / (times[i + 1] - times[i])
    return qslerp(vals[i], vals[i + 1], u) if quat else vals[i] + (vals[i + 1] - vals[i]) * u

class Rig:
    def __init__(self, path):
        self.j, self.b = readglb(path); j = self.j; self.names = [n.get('name') for n in j['nodes']]; self.par = {}
        for i, n in enumerate(j['nodes']):
            for c in n.get('children', []): self.par[c] = i
        self.idx = {n: i for i, n in enumerate(self.names)}; self.anim = {}
        for an in j['animations']:
            d = {}
            for ch in an['channels']:
                s = an['samplers'][ch['sampler']]
                if an['name'] in LEVEL + MEAN: assert s.get('interpolation', 'LINEAR') == 'LINEAR', (an['name'], s.get('interpolation'))
                d[(ch['target']['node'], ch['target']['path'])] = (acc(j, self.b, s['input']), acc(j, self.b, s['output']))
            self.anim[an['name']] = d
    def chain(self, i):
        c = [i]
        while c[-1] in self.par: c.append(self.par[c[-1]])
        return c[::-1]
    def local(self, i, clip, t, over):
        n = self.j['nodes'][i]; r = np.array(n.get('rotation', [0, 0, 0, 1]), float); p = np.array(n.get('translation', [0, 0, 0]), float); an = self.anim[clip]
        if (i, 'rotation') in an: r = sample(*an[(i, 'rotation')], t, True)
        if (i, 'translation') in an: p = sample(*an[(i, 'translation')], t, False)
        if over and i in over: r = over[i](t, r)
        return p, r
    def world(self, name, clip, t, over=None):
        R = np.eye(3); P = np.zeros(3); Q = np.array([0, 0, 0, 1.])
        for i in self.chain(self.idx[name]):
            p, r = self.local(i, clip, t, over); P = P + R @ p; Q = qmul(Q, r); R = qmat(Q)
        return P, Q
    def dz(self, clip, t, over=None):   # left upper-arm joint height minus the right one
        return self.world('upperarm.L', clip, t, over)[0][1] - self.world('upperarm.R', clip, t, over)[0][1]


def solve(f, lo=-0.4, hi=0.4):   # root of f on [lo, hi] by bisection (f is monotone there)
    flo = f(lo)
    for _ in range(50):
        mid = (lo + hi) / 2; fm = f(mid)
        if (fm > 0) == (flo > 0): lo, flo = mid, fm
        else: hi = mid
    return (lo + hi) / 2

def gap(rig, clip, t, o):   # how far the left hand hangs out from its shoulder minus the same for the right (sideways, metres)
    w = lambda n: rig.world(n, clip, t, o)[0]
    return (w('hand.L')[0] - w('upperarm.L')[0]) - (w('upperarm.R')[0] - w('hand.R')[0])

def overrides(rig, clip, times, roll, arms, arm_roll):
    """node index -> f(t, original local rotation) of the corrected clip (what the game builds as new keys)."""
    ci, ni, li, ri = rig.idx['chest'], rig.idx['neck'], rig.idx['upperarm.L'], rig.idx['upperarm.R']; an = rig.anim[clip]; ct, cq = an[(ci, 'rotation')]
    d = lambda t: float(np.interp(t, times, roll)); qc = lambda t: sample(ct, cq, t, True)
    new_c = lambda t: qmul(qrz(d(t)), qc(t)); keep = lambda t: qmul(qinv(new_c(t)), qc(t))
    o = {ci: lambda t, r: new_c(t), ni: lambda t, r: qmul(keep(t), r)}
    if arms == 'keep':
        for i in (li, ri): o[i] = (lambda t, r: qmul(qrz(arm_roll), qmul(keep(t), r)))
    return o

def main():
    result = {}; tmp = tempfile.mkdtemp()
    for key, fn in MODELS:
        dec = os.path.join(tmp, key + '.glb'); subprocess.run(['node', os.environ.get('DECOMP') or os.path.join(ROOT, 'tools/art/decomp.mjs'), os.path.join(ROOT, 'assets/characters/ai3d_v2', fn), dec], check=True, capture_output=True, cwd=ROOT)
        rig = Rig(dec); ci = rig.idx['chest']; ni = rig.idx['neck']; result[key] = {}
        for clip in LEVEL + MEAN:
            if clip not in rig.anim: print(key, clip, 'missing'); continue
            an = rig.anim[clip]
            if (ci, 'rotation') not in an or (ni, 'rotation') not in an: print(key, clip, 'no chest/neck track: skipped'); continue
            ct = an[(ci, 'rotation')][0]; dur = float(max(ct[-1], an[(ni, 'rotation')][0][-1])); ts = np.linspace(0, dur, 49)[:-1]
            dz_with = lambda t, dl: rig.dz(clip, t, {ci: lambda tt, r: qmul(qrz(dl), r)})
            if clip in LEVEL: roll = [solve(lambda dl, t=t: dz_with(t, dl)) for t in ct]; mode = 'level'
            else: dl = solve(lambda dl: float(np.mean([dz_with(t, dl) for t in ts]))); roll = [dl] * len(ct); mode = 'mean'
            arms = 'follow' if clip in FOLLOW else 'keep'; arm_roll = 0.0
            def gaps(ar):
                o = overrides(rig, clip, ct, roll, arms, ar); g = []
                for t in ts:
                    g.append(gap(rig, clip, t, o))
                return float(np.mean(g))
            if clip in GAP: arm_roll = solve(gaps, -0.2, 0.2)
            # report: shoulder height difference and arm-gap difference, original vs corrected (cm), mean and worst over the clip
            o = overrides(rig, clip, ct, roll, arms, arm_roll); o0 = {}
            rep = []
            for lab, oo in (('before', o0), ('after', o)):
                dzs = [rig.dz(clip, t, oo) * 100 for t in ts]; gp = []
                for t in ts:
                    gp.append(gap(rig, clip, t, oo) * 100)
                hq = [rig.world('head', clip, t, oo)[1] for t in ts]; rep.append((np.mean(dzs), np.max(np.abs(dzs)), np.mean(gp), hq))
            hd = max(2 * math.degrees(math.acos(min(1, abs(float(np.dot(a, b)))))) for a, b in zip(rep[0][3], rep[1][3]))
            result[key][clip] = {'mode': mode, 'arms': arms, 'armRoll': round(arm_roll, 5), 'times': [round(float(x), 6) for x in ct], 'roll': [round(float(x), 5) for x in roll]}
            print('%s %-18s %-5s %-6s roll %.1f..%.1f deg armRoll %.2f deg | shoulders L-R mean/worst %.1f/%.1f -> %.1f/%.1f cm | arm gap L-R mean %.1f -> %.1f cm | head turned %.2f deg' % (key, clip, mode, arms, math.degrees(min(roll)), math.degrees(max(roll)), math.degrees(arm_roll), rep[0][0], rep[0][1], rep[1][0], rep[1][1], rep[0][2], rep[1][2], hd))
    json.dump({'rule': {'axis': 'pelvis Z', 'levels': LEVEL, 'means': MEAN, 'follow': FOLLOW, 'gap': GAP, 'note': 'chest = Rz(roll) * chest; neck (and keep-mode upper arms) = chest_new^-1 * chest * child; armRoll: Rz(armRoll) * upper arm'}, 'tracks': result}, open(OUT, 'w'), separators=(',', ':'))
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')

if __name__ == '__main__': main()
