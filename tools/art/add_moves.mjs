// node add_moves.mjs IN.glb OUT.glb [name=clip.json ...] [ground=clip:heights.json ...]
// Puts new moves into a finished character GLB of the game and leaves everything already in it as it is (inject_clips.mjs + compress_glb.mjs would
// resample and reorder the whole file). A clip.json holds each bone's turn from its rest, per frame (tools/art/b3d/moves24.py, zmove_*.py); a clip of
// that name already in the file is replaced. ground: a clip that floats is let down; heights.json has { clip: [[seconds, lowest point], ...] }.
// Keys that a straight line between their neighbours gives anyway are dropped, bones that never leave their rest are left out.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [, , IN, OUT, ...rest] = process.argv, doc = await io.read(IN), root = doc.getRoot(), buf = root.listBuffers()[0];
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => qmul(qmul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3);
const lerp = (a, b, k) => { const o = a.map((x, i) => x + (b[i] - x) * k); if (a.length < 4) return o; const l = Math.hypot(...o); return o.map((x) => x / l); };
const off = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
function thin(V, tol) { const keep = [0]; let from = 0; for (let j = 2; j < V.length; j++) { let ok = true; for (let i = from + 1; i < j && ok; i++) ok = off(V[i], lerp(V[from], V[j], (i - from) / (j - from))) <= tol; if (!ok) { keep.push(j - 1); from = j - 1; } } keep.push(V.length - 1); return keep; }
const clip = (n) => root.listAnimations().find((a) => a.getName() === n), nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
function track(anim, node, path, times, V, tol) { const K = thin(V, tol), acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  const s = doc.createAnimationSampler().setInterpolation('LINEAR').setInput(acc('SCALAR', Float32Array.from(K, (i) => times[i]))).setOutput(acc(path === 'rotation' ? 'VEC4' : 'VEC3', Float32Array.from(K.flatMap((i) => V[i])))); anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s)); }
for (const [name, file] of rest.map((x) => x.split('='))) {
  if (name === 'ground') { const [c, f] = file.split(':'), H = JSON.parse(fs.readFileSync(f))[c], ch = clip(c).listChannels().find((x) => x.getTargetNode().getName() === 'pelvis' && x.getTargetPath() === 'translation'), s = ch.getSampler(), t = s.getInput().getArray(), v = s.getOutput().getArray();
    const V = H.map(([tm, h]) => { let i = 0; while (i < t.length - 2 && t[i + 1] < tm) i++; const k = Math.min(1, Math.max(0, (tm - t[i]) / ((t[i + 1] - t[i]) || 1))), j = Math.min(i + 1, t.length - 1), p = [0, 1, 2].map((q) => v[i * 3 + q] + (v[j * 3 + q] - v[i * 3 + q]) * k); p[1] -= h; return p; });
    ch.dispose(); s.dispose(); track(clip(c), nodes.get('pelvis'), 'translation', H.map((h) => h[0]), V, 1e-3); console.log('let down', c, H[0][1].toFixed(3)); continue; }
  const C = JSON.parse(fs.readFileSync(file)), old = clip(name); if (old) { for (const c of old.listChannels()) c.dispose(); for (const s of old.listSamplers()) s.dispose(); }
  const anim = old || doc.createAnimation(name), times = Array.from({ length: C.frames + 1 }, (_, i) => i / C.fps); let last = 0;
  for (const [bn, b] of Object.entries(C.bones)) { const nd = nodes.get(bn); if (!nd) throw new Error('no bone ' + bn); const r0 = nd.getRotation(), t0 = nd.getTranslation();
    const R = b.rot.map((q) => qmul(r0, q)); for (let i = 1; i < R.length; i++) if (R[i].reduce((a, x, k) => a + x * R[i - 1][k], 0) < 0) R[i] = R[i].map((x) => -x);
    const used = root.listAnimations().some((a) => a !== anim && a.listChannels().some((c) => c.getTargetNode() === nd && c.getTargetPath() === 'rotation')); if (used || R.some((q) => off(q, r0) > 1e-4 && off(q, r0.map((x) => -x)) > 1e-4)) track(anim, nd, 'rotation', times, R, 4e-3);
    if (b.loc.length) track(anim, nd, 'translation', times, b.loc.map((l) => qrot(r0, l).map((x, i) => x + t0[i])), 2e-3); last++; }
  console.log(old ? 'replaced' : 'added', name, C.frames + 1, 'frames', last, 'bones'); }
if (!root.listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUT, doc); console.log(OUT, fs.statSync(IN).size, '->', fs.statSync(OUT).size, root.listAnimations().length, 'clips');
