// node zombie_dump.mjs DIR OUT kind...   DIR/zombie_<kind>.glb -> OUT/<kind>.json (points, picture places, faces, joints, weights) for tools/art/zombie_look.py
// Needs @gltf-transform/core + extensions and meshoptimizer (npm i them outside the repo and run a copy of this file there).
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptDecoder.ready; const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const [, , DIR, OUT, ...KINDS] = process.argv;
for (const k of KINDS) { const d = await io.read(`${DIR}/zombie_${k}.glb`), n = d.getRoot().listNodes().find((x) => x.getName() === 'body'), p = n.getMesh().listPrimitives()[0];
  const get = (s) => { const a = p.getAttribute(s), v = [], e = []; if (!a) return 0; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.push(...e); } return v; };
  fs.writeFileSync(`${OUT}/${k}.json`, JSON.stringify({ p: get('POSITION'), u: get('TEXCOORD_0'), i: [...p.getIndices().getArray()], j: get('JOINTS_0'), w: get('WEIGHTS_0'), b: n.getSkin() ? n.getSkin().listJoints().map((j) => j.getName()) : 0 })); }
