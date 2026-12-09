// unmeshopt.mjs IN.glb OUT.glb : undo EXT_meshopt_compression in a game GLB so Blender's bpy module (which has no meshopt library) can open it.
// Offline: uses the decoder already in the repo (vendor/three/addons/libs/meshopt_decoder.module.js), no npm install needed
// (decomp.mjs in tools/art does the same with gltf-transform, when node_modules is there). The file is otherwise unchanged (webp textures stay).
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { MeshoptDecoder } = await import(pathToFileURL(path.join(here, '../../../vendor/three/addons/libs/meshopt_decoder.module.js')).href);
await MeshoptDecoder.ready;
const [inp, out] = process.argv.slice(2); const b = fs.readFileSync(inp);
const jl = b.readUInt32LE(12); const g = JSON.parse(b.subarray(20, 20 + jl).toString('utf8'));
const bin0 = b.subarray(20 + jl + 8, 20 + jl + 8 + b.readUInt32LE(20 + jl));
const parts = []; let off = 0;
for (const bv of g.bufferViews) {
  const e = bv.extensions && bv.extensions.EXT_meshopt_compression; let data;
  if (e) {
    if ((e.buffer || 0) !== 0) throw new Error('compressed data outside the GLB');
    data = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(data, e.count, e.byteStride, bin0.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter || 'NONE');
    delete bv.extensions.EXT_meshopt_compression; if (!Object.keys(bv.extensions).length) delete bv.extensions;
  } else data = bin0.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
  bv.buffer = 0; bv.byteOffset = off; bv.byteLength = data.length; parts.push(Buffer.from(data));
  const pad = (4 - data.length % 4) % 4; if (pad) parts.push(Buffer.alloc(pad)); off += data.length + pad;
}
g.buffers = [{ byteLength: off }];
for (const k of ['extensionsUsed', 'extensionsRequired']) if (g[k]) { g[k] = g[k].filter(x => x !== 'EXT_meshopt_compression'); if (!g[k].length) delete g[k]; }
let js = Buffer.from(JSON.stringify(g), 'utf8'); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
const bin = Buffer.concat(parts); const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const h1 = Buffer.alloc(8); h1.writeUInt32LE(js.length, 0); h1.writeUInt32LE(0x4E4F534A, 4); const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([head, h1, js, h2, bin])); console.log('unmeshopt', inp, '->', out, bin.length, 'bytes');
