/* Zombie Haven: crowd drawing for big hordes (test only, ?crowd=N; owner, 19 Dec: "I also want to see what 300 zombie or 500 zombie will
   looks like in the game ... figure out a way to make sure it doesn't lag").

   Today every zombie is its own animated model: its own skeleton, its own animation player, its own draw calls in both passes of the ink
   look. That is fine for 30 zombies and too much for 300 or 500. The crowd way:

   1. Pre-recorded poses ("baking"). When a zombie model loads, its walk, run, idle, attack and fall are played once and every pose is saved
      as a still mesh (16 poses for the walk, fewer for the rest). Nothing is animated per zombie any more: a crowd zombie just picks the
      pose for its moment in the clip.
   2. A lighter model for the crowd. The models have about 12,500 points; the crowd copy keeps about a third (meshoptimizer's simplifier,
      vendor/meshopt). At the game's camera distance the difference is hard to see.
   3. Drawn in batches (instancing). All the zombies that show the same pose of the same model are drawn in one go, so 500 zombies cost
      a few dozen draw calls instead of a thousand and more.
   4. Only zombies on screen are added; the blob shadows are one batch too.

   The heavy, fully animated model is kept for the few that need it (bosses, special zombies, and the nearest ones in a fight: "heroes").
   API: bakeModel(src, opts) -> bake; new Crowd(scene) -> begin(), add(bake, clip, t, x, y, z, yaw, scale, tint), end(). */
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptSimplifier } from '../vendor/meshopt/meshopt_simplifier.js';

export const crowdReady = MeshoptSimplifier.ready;

/* which clip of the model each crowd action uses (the first one the model has), how many poses, and whether it loops */
export const CROWD_CLIPS = {
  walk: { names: ['zombie_walk', 'creepy_walk', 'bloated_walk', 'crawl', 'walk'], frames: 16, loop: true },
  run: { names: ['zombie_run', 'naruto_run', 'run'], frames: 12, loop: true },
  idle: { names: ['idle', 'crawl_idle'], frames: 6, loop: true },
  attack: { names: ['zombie_attack', 'punch', 'melee_swing_a'], frames: 12, loop: true },
  die: { names: ['collapse', 'crawl_die'], frames: 12, loop: false }
};

/* bake one model. src: { scene, animations } (a loaded glTF, as the game keeps it in ZSRC). opts.lod: share of triangles kept (1 = all).
   Returns { clips: { walk: { dur, loop, geos: [BufferGeometry...] } ... }, material, verts, tris, ms } */
export function bakeModel(src, opts = {}) {
  const t0 = performance.now(), lod = opts.lod ?? .33, clipsWanted = opts.clips || CROWD_CLIPS;
  const root = SkeletonUtils.clone(src.scene); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
  const bodies = []; root.traverse((n) => { if (n.isSkinnedMesh && !n.userData.hull && n.visible !== false) bodies.push(n); });
  if (!bodies.length) return null;
  const parts = bodies.map((m) => prepPart(m, lod));
  const mixer = new THREE.AnimationMixer(root), out = { clips: {}, parts: parts.length, verts: 0, tris: 0, material: opts.material || bodies[0].material };
  for (const p of parts) { out.verts += p.n; out.tris += p.index.count / 3; }
  for (const [k, cw] of Object.entries(clipsWanted)) {
    const clip = cw.names.map((nm) => src.animations.find((c) => c.name === nm)).find(Boolean); if (!clip) continue;
    mixer.stopAllAction(); const act = mixer.clipAction(clip); act.reset(); act.setLoop(cw.loop ? THREE.LoopRepeat : THREE.LoopOnce); act.clampWhenFinished = true; act.play();
    const n = cw.frames, geos = [];
    for (let f = 0; f < n; f++) {
      const t = cw.loop ? clip.duration * f / n : clip.duration * f / (n - 1) * .999;
      mixer.setTime(t); root.updateMatrixWorld(true);
      geos.push(parts.map((p) => posePart(p)));
    }
    act.stop(); out.clips[k] = { dur: clip.duration, loop: cw.loop, n, geos, name: clip.name };
  }
  for (const p of parts) p.tmp = null;
  out.ms = performance.now() - t0; return out;
}

/* the crowd copy of one skinned mesh: simplified triangles, only the points they use */
function prepPart(m, lod) {
  const g = m.geometry, P = g.attributes.position, nv = P.count;
  let idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: nv }, (_, i) => i);
  if (lod < 1) {
    const pos = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); }
    const target = Math.max(300, Math.floor(idx.length * lod / 3) * 3);
    const [res] = MeshoptSimplifier.simplify(idx, pos, 3, target, .02, []); if (res.length >= 300) idx = res;
  }
  const used = new Int32Array(nv).fill(-1), order = []; for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (used[v] < 0) { used[v] = order.length; order.push(v); } }
  const n = order.length, ci = new (n > 65535 ? Uint32Array : Uint16Array)(idx.length); for (let i = 0; i < idx.length; i++) ci[i] = used[idx[i]];
  const N = g.attributes.normal, UV = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const bp = new Float32Array(n * 3), bn = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let j = 0; j < n; j++) { const v = order[j];
    bp[j * 3] = P.getX(v); bp[j * 3 + 1] = P.getY(v); bp[j * 3 + 2] = P.getZ(v);
    if (N) { bn[j * 3] = N.getX(v); bn[j * 3 + 1] = N.getY(v); bn[j * 3 + 2] = N.getZ(v); }
    if (UV) { uv[j * 2] = UV.getX(v); uv[j * 2 + 1] = UV.getY(v); }
    for (let k = 0; k < 4; k++) { si[j * 4 + k] = SI.getComponent(v, k); sw[j * 4 + k] = SW.getComponent(v, k); } }
  return { m, n, bp, bn, si, sw, index: new THREE.BufferAttribute(ci, 1), uv: new THREE.BufferAttribute(uv, 2), tmp: new Float32Array(m.skeleton.bones.length * 16) };
}

const _a = new THREE.Matrix4(), _b = new THREE.Matrix4();
/* the mesh of one part in the pose the model is in now (the same sum the GPU does for a skinned mesh, done once here) */
function posePart(p) {
  const m = p.m, sk = m.skeleton; sk.update(); const nb = sk.bones.length, M = p.tmp;
  for (let j = 0; j < nb; j++) { _a.fromArray(sk.boneMatrices, j * 16); _b.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(_a).multiply(m.bindMatrix); _b.toArray(M, j * 16); }
  const n = p.n, pos = new Float32Array(n * 3), nrm = new Int16Array(n * 3), e = new Float32Array(16);
  for (let v = 0; v < n; v++) {
    e.fill(0); for (let k = 0; k < 4; k++) { const w = p.sw[v * 4 + k]; if (!w) continue; const o = p.si[v * 4 + k] * 16; for (let q = 0; q < 16; q++) e[q] += w * M[o + q]; }
    const x = p.bp[v * 3], y = p.bp[v * 3 + 1], z = p.bp[v * 3 + 2];
    pos[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const a = p.bn[v * 3], b = p.bn[v * 3 + 1], c = p.bn[v * 3 + 2]; let nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz = e[2] * a + e[6] * b + e[10] * c; const l = Math.hypot(nx, ny, nz) || 1;
    nrm[v * 3] = nx / l * 32767; nrm[v * 3 + 1] = ny / l * 32767; nrm[v * 3 + 2] = nz / l * 32767;
  }
  const g = new THREE.BufferGeometry(); g.setIndex(p.index); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true)); g.setAttribute('uv', p.uv);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .6, 0), 1.5); return g;
}

/* the batches: one InstancedMesh per model, clip, pose and part, made when first needed, grown when full */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
export class Crowd {
  constructor(scene, opts = {}) {
    this.scene = scene; this.buckets = new Map(); this.live = []; this.cap = opts.cap || 32; this.shadowGeo = opts.shadowGeo || null; this.shadowMat = opts.shadowMat || null; this.n = 0;
    this.castShadow = !!opts.castShadow;
    if (this.shadowGeo) { this.sh = new THREE.InstancedMesh(this.shadowGeo, this.shadowMat, 64); this.sh.frustumCulled = false; this.sh.count = 0; this.sh.userData.crowd = true; scene.add(this.sh); this.shN = 0; }
  }
  bucket(bake, clip, f, part) {
    const key = bake; let bb = this.buckets.get(key); if (!bb) this.buckets.set(key, bb = {});
    const k = clip + '|' + f + '|' + part; let b = bb[k];
    if (!b) { b = bb[k] = { mesh: null, n: 0, geo: bake.clips[clip].geos[f][part], mat: bake.material }; this.grow(b, this.cap); }
    if (b.n >= b.mesh.instanceMatrix.count) this.grow(b, b.mesh.instanceMatrix.count * 2);
    return b;
  }
  grow(b, cap) {
    const old = b.mesh, m = new THREE.InstancedMesh(b.geo, b.mat, cap); m.frustumCulled = false; m.castShadow = this.castShadow; m.receiveShadow = true; m.userData.crowd = true; m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _c.setRGB(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array.subarray(0, old.instanceMatrix.array.length)); m.instanceColor.array.set(old.instanceColor.array); this.scene.remove(old); old.dispose(); }
    this.scene.add(m); b.mesh = m;
  }
  begin() { for (const bb of this.buckets.values()) for (const k in bb) bb[k].n = 0; this.n = 0; this.shN = 0; }
  /* t: time into the clip in seconds; (x, y, z): where its feet are; tint: [r, g, b] multiplier or null */
  add(bake, clip, t, x, y, z, yaw, scale = 1, tint = null) {
    const c = bake.clips[clip] || bake.clips.walk || bake.clips.idle; if (!c) return; clip = bake.clips[clip] ? clip : bake.clips.walk ? 'walk' : 'idle';
    let f = c.loop ? Math.floor(((t / c.dur) % 1 + 1) % 1 * c.n) : Math.min(c.n - 1, Math.floor(Math.max(0, t / c.dur) * (c.n - 1) + .5)); if (!(f >= 0)) f = 0;
    _q.setFromAxisAngle(_up, yaw); _s.setScalar(scale); _p.set(x, y, z); _m.compose(_p, _q, _s);
    const parts = c.geos[f].length;
    for (let i = 0; i < parts; i++) { const b = this.bucket(bake, clip, f, i); b.mesh.setMatrixAt(b.n, _m); b.mesh.setColorAt(b.n, tint ? _c.setRGB(tint[0], tint[1], tint[2]) : _c.setRGB(1, 1, 1)); b.n++; }
    if (this.sh) { if (this.shN >= this.sh.instanceMatrix.count) { const o = this.sh, m = new THREE.InstancedMesh(this.shadowGeo, this.shadowMat, o.instanceMatrix.count * 2); m.frustumCulled = false; m.userData.crowd = true; m.instanceMatrix.array.set(o.instanceMatrix.array); this.scene.remove(o); o.dispose(); this.scene.add(m); this.sh = m; }
      _q.identity(); _p.set(x, y + .02, z); _m.compose(_p, _q, _s); this.sh.setMatrixAt(this.shN++, _m); }
    this.n++;
  }
  end() {
    let calls = 0;
    for (const bb of this.buckets.values()) for (const k in bb) { const b = bb[k], m = b.mesh; m.count = b.n; m.visible = b.n > 0; if (b.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; calls++; } }
    if (this.sh) { this.sh.count = this.shN; this.sh.visible = true; this.sh.instanceMatrix.needsUpdate = true; if (this.shN) calls++; }   /* always visible: the game's ink pass lists see-through things to leave out only while they are visible */
    this.calls = calls; return calls;
  }
  setVisible(v) { for (const bb of this.buckets.values()) for (const k in bb) bb[k].mesh.visible = v && bb[k].n > 0; if (this.sh) this.sh.visible = v && this.shN > 0; }
}
