// node guns3d.mjs IN.glb OUT.glb      the guns and the melee weapons people hold, made to match their menu pictures (assets/items/art/<id>.webp), put into gear_weapons.glb
// Needs @gltf-transform/core + extensions, meshoptimizer, earcut and sharp (npm i them in a folder outside the repo and run a copy of this file there).
// Every other weapon in the file is left as it is. A gun of the same name (gw_pistol, gw_revolver ...) is replaced. The game puts each one in the hand (render3d.js fitGear).
// Each gun is drawn from the side in its own plane, x along the barrel, y up, z out of its right side, and is one mesh: one shared picture for the worn metal,
// wood and rubber (drawn below, no outside art) times a colour per corner, so a gun costs one draw plus its outline.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import earcut from 'earcut'; import sharp from 'sharp'; import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const [, , IN, OUT] = process.argv;

// ---- the shared picture: four strips, 512 x 64 each: worn metal, wood grain, checkered wood, plain. White is full colour; everything here only darkens it.
let sd = 7; const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296), W = 512, H = 256, SH = 64, px = Buffer.alloc(W * H * 3, 255);
const put = (x, y, c, k) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; for (let j = 0; j < 3; j++) px[i + j] = Math.round(px[i + j] * (1 - k) + c[j] * k); };
const inStrip = (s, y) => y >= s * SH && y < (s + 1) * SH, blob = (s, cx, cy, r, c, k) => { const w = [rnd() * 6, rnd() * 6]; for (let y = cy - r * 2 | 0; y <= cy + r * 2; y++) for (let x = cx - r * 2 | 0; x <= cx + r * 2; x++) { const a = Math.atan2(y - cy, x - cx), q = r * (1 + .35 * Math.sin(a * 3 + w[0]) + .25 * Math.sin(a * 5 + w[1])); if (inStrip(s, y) && Math.hypot(x - cx, y - cy) < q) put(x, y, c, k); } };
for (let y = 0; y < SH; y++) for (let x = 0; x < W; x++) put(x, y, [214, 215, 220], 1);
for (let i = 0; i < 46; i++) blob(0, rnd() * W, rnd() * SH, 1 + rnd() * 2.6, [255, 255, 250], .85); for (let i = 0; i < 20; i++) blob(0, rnd() * W, rnd() * SH, 1 + rnd() * 1.8, [176, 104, 66], .6); for (let i = 0; i < 26; i++) blob(0, rnd() * W, rnd() * SH, 2 + rnd() * 5, [186, 189, 199], .5);
for (let i = 0; i < 16; i++) { let x = rnd() * W, y = rnd() * SH; const l = 6 + rnd() * 12; for (let j = 0; j < l; j++) if (inStrip(0, y - j * .5 | 0)) put(x + j | 0, y - j * .5 | 0, [255, 255, 255], .7); }
for (let y = 0; y < SH; y++) for (let x = 0; x < W; x++) { const v = Math.sin(y * .62 + 2.2 * Math.sin(x * .017 + y * .05) + Math.sin(x * .05) * .5), k = v > .72 ? .74 : v < -.8 ? 1 : .9; put(x, y + SH, [255 * k, 250 * k, 244 * k], 1); }
for (let y = 0; y < SH; y++) for (let x = 0; x < W; x++) { const a = (x + y) % 9 < 1.5 || (x - y + 900) % 9 < 1.5; put(x, y + SH * 2, a ? [150, 140, 134] : [240, 238, 234], 1); }
const PIC = await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toBuffer();
const STRIP = { metal: 0, wood: 1, check: 2, plain: 3 }, PER = 900;   // PER: picture dots per unit of length (a pistol is about .23 long)

// ---- materials: strip, main colour, colour of the bevelled edges (the light worn edges of the pictures)
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const mat = (s, c, e) => ({ s: STRIP[s], c: lin(c), e: lin(e || c) });
const STEEL = mat('metal', '#767c8b', '#cfd1cf'), BRIGHT = mat('metal', '#b9bcc0', '#eeeeea'), SMOKE = mat('metal', '#545a69', '#9ca2ac'), DARK = mat('plain', '#2f3542', '#5b6476'), BLACK = mat('plain', '#15171c', '#22252d'), WOOD = mat('wood', '#a05428', '#cf8346'), OAK = mat('wood', '#b87d3e', '#e2ae68'), CHECK = mat('check', '#a4582a', '#c87c40'),
  NICKEL = mat('metal', '#a3a8b6', '#e9eae8'), PIN = mat('plain', '#dfe1dc'), RED = mat('plain', '#c8322a', '#ee6a52'), BRASS = mat('plain', '#dda83a', '#f4d27a'), LENS = mat('plain', '#4f8fc0', '#9cd0ee');

const sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a), nrm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
class Gun {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; }
  part() { this.u0 = [rnd() * 200 + 6, 0]; }
  v(p, n, m, edge, uv) { const k = this.p.length / 3, y = 3 + Math.max(0, Math.min(1, uv[1])) * (SH - 6); this.p.push(...p); this.n.push(...nrm(n)); this.t.push(Math.max(4, Math.min(W - 4, this.u0[0] + uv[0] * PER * (this.uk || 1))) / W, (m.s * SH + y) / H); this.c.push(...(edge ? m.e : m.c)); return k; }
  tri(...a) { this.i.push(...a); } quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /* a flat shape with bevelled edges: pts counter-clockwise in x, y; th its thickness, b the bevel, z its middle. Where two sides meet at a corner, the small
     folded faces (no size here) open up in the outline, which pushes every corner out along its normal: without them the outline would split there. */
  plate(pts, th, m, { b = .004, z = 0, at = [0, 0], rot = 0, k = 1 } = {}) {
    this.part(); const cs = Math.cos(rot), sn = Math.sin(rot); pts = pts.map(([x, y]) => [at[0] + (x * cs - y * sn) * k, at[1] + (x * sn + y * cs) * k]); let ar = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) pts.reverse();
    const N = pts.length, en = pts.map((p, i) => { const q = pts[(i + 1) % N]; return nrm([q[1] - p[1], p[0] - q[0], 0]); }), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), dy = Math.max(Math.max(...ys) - y0, .045), uv = (p) => [p[0] - x0, (p[1] - y0) / dy], h = th / 2;
    const ins = pts.map((p, i) => { const a = en[(i + N - 1) % N], c = en[i], d = Math.max(.35, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] - (a[0] + c[0]) / d * b, p[1] - (a[1] + c[1]) / d * b]; });
    const corner = pts.map((_, i) => { const a = en[(i + N - 1) % N], c = en[i], soft = a[0] * c[0] + a[1] * c[1] > .8, s = nrm([a[0] + c[0], a[1] + c[1], 0]); return soft ? [s, s] : [a, c]; }), flat = earcut(ins.flat());
    for (const s of [1, -1]) { const nz = [0, 0, s], face = ins.map((p) => this.v([...p, z + s * h], nz, m, 0, uv(p))); for (let i = 0; i < flat.length; i += 3) s > 0 ? this.tri(flat[i] + face[0], flat[i + 1] + face[0], flat[i + 2] + face[0]) : this.tri(flat[i] + face[0], flat[i + 2] + face[0], flat[i + 1] + face[0]);
      const E = pts.map((p, i) => { const q = [...p, z + s * (h - b)]; return corner[i].map((n) => this.v(q, n, m, 1, uv(p))); }), I = ins.map((p) => this.v([...p, z + s * h], nz, m, 1, uv(p)));
      for (let i = 0; i < N; i++) { const j = (i + 1) % N, q = [E[i][1], E[j][0], I[j], I[i]]; s > 0 ? this.quad(...q) : this.quad(...q.reverse()); if (corner[i][0] !== corner[i][1]) { const t = [E[i][0], E[i][1], I[i]]; s > 0 ? this.tri(...t) : this.tri(...t.reverse()); } } }
    const S = pts.map((p, i) => [1, -1].map((s) => corner[i].map((n) => this.v([...p, z + s * (h - b)], n, m, 0, [p[0] - x0, s > 0 ? .1 : .9]))));
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; this.quad(S[i][1][1], S[j][1][0], S[j][0][0], S[i][0][1]); if (corner[i][0] !== corner[i][1]) this.quad(S[i][1][0], S[i][1][1], S[i][0][1], S[i][0][0]); }
    return this; }
  box(cx, cy, w, h, th, m, o = {}) { return this.plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], th, m, { ...o, at: [cx, cy] }); }
  /* a round part: from a to b (3D), rings [how far along 0..1, radius, edge colour?]; m2: the colour of the far end (a dark bore, a lens) */
  rod(a, b, rings, m, { seg = 8, end = null, bore = .62, stripe = 0 } = {}) {
    this.part(); const ax = nrm(sub(b, a)), L = len(sub(b, a)), u = nrm(cross(Math.abs(ax[1]) > .9 ? [1, 0, 0] : [0, 1, 0], ax)), w = cross(ax, u), at = (t, r, q) => { const c = Math.cos(q), s = Math.sin(q); return a.map((v, i) => v + ax[i] * L * t + (u[i] * c + w[i] * s) * r); }, out = (q, sl) => u.map((v, i) => v * Math.cos(q) + w[i] * Math.sin(q) + ax[i] * sl);
    let prev = null; rings.forEach(([t, r, e], k) => { const k0 = rings[k - 1] || rings[k], k1 = rings[k + 1] || rings[k], sl = Math.max(-1, Math.min(1, (k0[1] - k1[1]) / Math.max(1e-4, (k1[0] - k0[0]) * L))) * .7, R = []; for (let i = 0; i <= seg; i++) { const q = (i + .5) / seg * Math.PI * 2; R.push(this.v(at(t, r, q), out(q, sl), m, e || (stripe && i % 2 && t > .1 && t < .9), [t * L, .06 + .88 * i / seg])); } if (prev) for (let i = 0; i < seg; i++) this.quad(prev[i], prev[i + 1], R[i + 1], R[i]); prev = R; });
    for (const s of [0, 1]) { const [t, r] = s ? rings.at(-1) : rings[0], n = ax.map((v) => (s ? v : -v)), disc = (r0, mm, e, off) => { const c = this.v(at(t, 0, 0).map((v, i) => v + n[i] * off), n, mm, e, [0, .5]), R = []; for (let i = 0; i <= seg; i++) { const q = (i + .5) / seg * Math.PI * 2; R.push(this.v(at(t, r0, q).map((v, j) => v + n[j] * off), n, mm, e, [r0 * Math.cos(q) + r0, .5 + .4 * Math.sin(q)])); } for (let i = 0; i < seg; i++) s ? this.tri(c, R[i], R[i + 1]) : this.tri(c, R[i + 1], R[i]); }; disc(r, m, 1, 0); if (s && end) disc(r * bore, end, 0, .0012); }
    return this; }
  pipe(x0, x1, y, r, m, o = {}) { return this.rod([x0, y, o.z || 0], [x1, y, o.z || 0], [[0, r * .82, 1], [Math.min(.2, .004 / (x1 - x0)), r], [1 - Math.min(.2, .004 / (x1 - x0)), r], [1, r * .86, 1]], m, o); }
  pin(x, y, th, r, m = PIN) { return this.rod([x, y, -th / 2 - .003], [x, y, th / 2 + .003], [[0, r * .6], [.03, r], [.97, r], [1, r * .6]], m, { seg: 6 }); }
  guard(cx, cy, rx, ry, m, th = .02, a0 = -Math.PI * .98, a1 = Math.PI * .02, w = .009) { const o = [], n = [], K = 7; for (let i = 0; i <= K; i++) { const a = a0 + (a1 - a0) * i / K; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); n.unshift([cx + (rx - w) * Math.cos(a), cy + (ry - w) * Math.sin(a)]); } this.plate([...o, ...n], th, m, { b: .0025 }); return this.plate([[-.004, .004], [.003, .004], [.008, -.02], [.003, -.021]], .008, BRIGHT, { b: .0015, at: [cx - .002, cy] }); }
}

// ---- parts only the melee weapons use (27 Dec 2026)
const BLADE = mat('metal', '#a4abb6', '#dde0e2'), CORD = mat('plain', '#e9dfc4'), FLETCH = mat('plain', '#c53a2c', '#e8664e'), TAPE = mat('plain', '#d8cdb0', '#f4ecd6'), LEATHER = mat('plain', '#4a2a1c', '#74452e'), YELLOW = mat('wood', '#e2a62c', '#f6cd5c'), PAINT = mat('metal', '#b8321f', '#e06a48'), SIGN = mat('metal', '#c02e24', '#e2583f'), IRON = mat('metal', '#4b515e', '#969ca6'), EDGE = mat('metal', '#dfe3e6', '#ffffff'), WHITE = mat('plain', '#f3f0e6', '#ffffff'), BARK = mat('wood', '#b0632e', '#d98f4d');
class Tool extends Gun {
  /* a blade: stations [x, back, where the grinding starts, edge] (y); thick at the back, nothing at the edge; point: the last station is the tip */
  blade(st, th, m, e = EDGE) {
    this.part(); this.uk = Math.min(1, .5 / (st.at(-1)[0] - st[0][0])); const h = th / 2, x0 = st[0][0], uv = (x, t) => [x - x0, t];
    for (const s of [1, -1]) { const nf = [0, 0, s], ng = nrm([0, -.42, s]), A = st.map((q) => this.v([q[0], q[1], s * h], nf, m, 0, uv(q[0], .1))), B = st.map((q) => this.v([q[0], q[2], s * h], nf, m, 0, uv(q[0], .6))), C = st.map((q) => this.v([q[0], q[2], s * h], ng, e, 0, uv(q[0], .62))), D = st.map((q) => this.v([q[0], q[3], 0], ng, e, 1, uv(q[0], .95)));
      for (let i = 0; i < st.length - 1; i++) for (const [a, b] of [[A, B], [C, D]]) s > 0 ? this.quad(b[i], b[i + 1], a[i + 1], a[i]) : this.quad(a[i], a[i + 1], b[i + 1], b[i]); }
    const T = st.map((q) => [1, -1].map((s) => this.v([q[0], q[1], s * h], [0, 1, 0], m, 1, uv(q[0], s > 0 ? .1 : .3)))); for (let i = 0; i < st.length - 1; i++) this.quad(T[i][0], T[i + 1][0], T[i + 1][1], T[i][1]);
    for (const [q, n] of [[st[0], [-1, 0, 0]], [st.at(-1), [1, 0, 0]]]) { const k = [[q[1], h], [q[2], h], [q[3], 0], [q[2], -h], [q[1], -h]].map(([y, z]) => this.v([q[0], y, z], n, m, 1, uv(q[0], .5))); for (let i = 1; i < 4; i++) n[0] > 0 ? this.tri(k[0], k[i], k[i + 1]) : this.tri(k[0], k[i + 1], k[i]); }
    this.uk = 1; return this; }
  /* a spear head or a shovel: stations [x, half its width, how high the ridge is]; thick in the middle, sharp on both sides; dish: hollow on one side */
  leaf(st, m, e = EDGE, dish = 0) {
    this.part(); const x0 = st[0][0], uv = (x, t) => [x - x0, t]; for (const s of [1, -1]) for (const y of [1, -1]) { const n = nrm([.15, y * .5, s]), A = st.map((q) => this.v([q[0], 0, s * q[2] - dish * q[1]], n, m, 0, uv(q[0], .1))), M = st.map((q) => this.v([q[0], y * q[1] * .72, s * q[2] * .5 - dish * q[1] * .3], n, m, 0, uv(q[0], .7))), N = st.map((q) => this.v([q[0], y * q[1] * .72, s * q[2] * .5 - dish * q[1] * .3], n, e, 0, uv(q[0], .7))), B = st.map((q) => this.v([q[0], y * q[1], 0], nrm([.15, y, s * .6]), e, 1, uv(q[0], .95)));
      for (let i = 0; i < st.length - 1; i++) for (const [a, b] of [[A, M], [N, B]]) s * y < 0 ? this.quad(b[i], b[i + 1], a[i + 1], a[i]) : this.quad(a[i], a[i + 1], b[i + 1], b[i]); }
    const [x, w, h] = st[0], k = [[0, h - dish * w], [w * .72, h * .5 - dish * w * .3], [w, 0], [w * .72, -h * .5 - dish * w * .3], [0, -h - dish * w], [-w * .72, -h * .5 - dish * w * .3], [-w, 0], [-w * .72, h * .5 - dish * w * .3]].map(([y, z]) => this.v([x, y, z], [-1, 0, 0], m, 1, [0, .5])), c = this.v([x, 0, -dish * w * .5], [-1, 0, 0], m, 0, [0, .5]); k.forEach((v, i) => this.tri(c, v, k[(i + 1) % 8]));   /* closed behind */
    return this; }
  shaft(x0, x1, r, m, o = {}) { this.uk = 1; const L = x1 - x0; return this.rod([x0, o.y || 0, 0], [x1, o.y1 ?? o.y ?? 0, 0], o.rings || [[0, r * .8, 1], [.02, r], [.98, r], [1, r * .85, 1]], m, { seg: 8, ...o }); }
  wrap(x0, x1, r, n, m, k = .82) { const R = [[0, r * k, 1]]; for (let i = 0; i < n; i++) R.push([(i + .3) / n, r, 1], [(i + .95) / n, r * k]); R.push([1, r * k]); return this.rod([x0, 0, 0], [x1, 0, 0], R, m, { seg: 7 }); }   /* tape or a ribbed rubber grip */
  spike(a, dir, l, r, m, head = 0) { const d = nrm(dir), b = a.map((v, i) => v + d[i] * l); return head ? this.rod(a, b, [[0, r], [.8, r], [.82, r * 2.5, 1], [1, r * 2.3, 1]], m, { seg: 5 }) : this.rod(a, b, [[0, r], [.25, r * .85, 1], [1, r * .06, 1]], m, { seg: 5 }); }
  flat(q, z, m) { this.part(); for (const s of [1, -1]) { const k = q.map(([u, w]) => this.v([u, w * s, s * z], [0, 0, s], m, 0, [0, .5])); this.quad(...k); } return this; }   /* a painted mark on both faces, readable from both; q in (along, right to left seen from the front) */
}
const BARREL = (g, m) => g.rod([.15, 0, 0], [.545, 0, 0], [[0, .025, 1], [.12, .029], [.45, .046], [.75, .055], [.93, .053], [.985, .040, 1], [1, .022, 1]], m, { seg: 9 }), GRIP = (g) => g.rod([-.125, 0, 0], [-.095, 0, 0], [[0, .022, 1], [.25, .033], [.75, .033], [1, .024]], TAPE, { seg: 9 }).wrap(-.10, .165, .0265, 6, TAPE, .88);

// ---- the guns
const G = {
  pipe(g) {   /* a steel pipe with black tape, and the heavy corner piece it was unscrewed with */
    g.shaft(-.115, .40, .0225, BRIGHT, { stripe: 1 }).wrap(-.035, .095, .0285, 5, BLACK).rod([.372, 0, 0], [.412, 0, 0], [[0, .030, 1], [.2, .035], [.8, .035], [1, .030]], IRON, { seg: 9 });
    g.rod([.405, .004, 0], [.462, -.012, 0], [[0, .030], [.35, .033], [.8, .033], [1, .024, 1]], IRON, { seg: 9 }).rod([.446, .012, 0], [.424, -.078, 0], [[0, .022, 1], [.2, .032], [1, .030]], IRON, { seg: 9 }).rod([.428, -.066, 0], [.419, -.106, 0], [[0, .031, 1], [.2, .037], [.8, .037], [1, .032, 1]], IRON, { seg: 9, end: BLACK }); },
  knife(g) { g.plate([[-.105, .022], [.075, .026], [.082, -.026], [.045, -.022], [.010, -.028], [-.040, -.021], [-.080, -.032], [-.112, -.024]], .032, DARK, { b: .006 }).pin(-.075, -.003, .034, .007).pin(-.015, -.001, .034, .007).pin(.045, .001, .034, .007).box(.090, -.002, .020, .064, .036, BRIGHT, { b: .004 });
    g.blade([[.098, .030, -.016, -.044], [.24, .032, -.018, -.046], [.29, .030, -.014, -.040], [.335, .015, -.007, -.022], [.372, -.002, -.003, -.004]], .014, BLADE); },
  bat(g) { GRIP(g); BARREL(g, BARK); for (const x of [.312, .330]) g.rod([x, 0, 0], [x + .007, 0, 0], [[0, .0468 + (x - .312) * .11], [1, .0476 + (x - .312) * .11]], LEATHER, { seg: 9 }); },
  nailbat(g) { GRIP(g); BARREL(g, BARK); [[.27, .2], [.31, 2.4], [.34, 4.3], [.38, 1.2], [.41, 3.3], [.44, 5.4], [.475, .3], [.50, 2.2], [.50, 4.2]].forEach(([x, q]) => g.spike([x, .026 * Math.cos(q), .026 * Math.sin(q)], [.1, Math.cos(q), Math.sin(q)], .072, .0062, BRIGHT, 1)); },
  crowbar(g) {   /* chipped red, hexagonal, taped where it is held; a split claw over the top and a flat chisel below */
    g.shaft(-.085, .405, .0225, PAINT, { seg: 6, stripe: 1 }).wrap(.010, .115, .029, 4, TAPE);
    g.rod([.395, -.002, 0], [.462, .048, 0], [[0, .022], [.3, .026, 1], [1, .025]], PAINT, { seg: 6 }).rod([.455, .038, 0], [.462, .098, 0], [[0, .025], [1, .023]], PAINT, { seg: 6 });
    for (const s of [1, -1]) g.rod([.464, .086, s * .008], [.408, .196, s * .020], [[0, .020, 1], [.5, .016], [1, .008, 1]], BRIGHT, { seg: 6 });
    g.rod([-.078, .002, 0], [-.120, -.026, 0], [[0, .022], [1, .020]], PAINT, { seg: 6 }).plate([[-.108, -.010], [-.126, -.036], [-.150, -.056], [-.162, -.046], [-.138, -.014], [-.118, .002]], .034, BRIGHT, { b: .006 }); },
  machete(g) { g.plate([[-.110, .026], [.085, .026], [.090, -.026], [.050, -.022], [.010, -.030], [-.045, -.022], [-.085, -.040], [-.122, -.030]], .034, DARK, { b: .006 }).pin(-.080, -.004, .036, .007).pin(-.015, -.001, .036, .007).pin(.050, .001, .036, .007);
    g.blade([[.088, .026, -.010, -.024], [.18, .028, -.020, -.044], [.33, .040, -.034, -.070], [.45, .060, -.030, -.070], [.525, .076, .000, -.040], [.560, .070, .032, .004]], .013, SMOKE); },
  spear(g) { g.shaft(-.335, .60, .0175, OAK, { seg: 7 }).wrap(.485, .585, .031, 4, TAPE).leaf([[.575, .014, .012], [.598, .066, .016], [.620, .070, .017], [.715, .036, .013], [.810, .001, .001]], BLADE); },
  axe(g) {   /* the fire axe: a yellow handle, a red head with a bright edge, a pick behind it */
    g.shaft(-.125, .500, .0205, YELLOW, { rings: [[0, .024, 1], [.03, .032], [.07, .028], [.10, .0195], [.55, .0195], [.95, .022], [1, .016, 1]] });
    g.plate([[.366, .032], [.370, -.022], [.338, -.098], [.430, -.114], [.496, -.092], [.466, -.022], [.464, .032]], .046, SIGN, { b: .007 }).plate([[.374, .024], [.458, .024], [.394, .150], [.378, .152]], .034, SIGN, { b: .006 }).pin(.418, .000, .046, .010, BRIGHT);
    g.blade([[.318, -.084, -.098, -.132], [.362, -.092, -.110, -.150], [.428, -.096, -.114, -.154], [.482, -.088, -.102, -.136], [.520, -.070, -.080, -.104]], .034, BRIGHT); },
  sledge(g) { g.shaft(-.115, .585, .0195, OAK).wrap(-.125, .045, .0275, 6, BLACK); g.box(.548, 0, .122, .164, .110, IRON, { b: .014 }); for (const s of [1, -1]) g.plate([[-.067, 0], [.067, 0], [.058, s * .034], [-.058, s * .034]], .121, IRON, { b: .013, at: [.548, s * .079] }); g.box(.613, 0, .012, .030, .024, OAK, { b: .003 }); },
  katana(g) { g.rod([-.165, -.004, 0], [.100, 0, 0], [[0, .017, 1], [.04, .024], [.10, .021], [.95, .021], [1, .019]], DARK, { seg: 8 }); for (let i = 0; i < 5; i++) g.plate([[-.016, 0], [0, -.010], [.016, 0], [0, .010]], .0445, WHITE, { b: .001, at: [-.112 + i * .044, -.001] }); g.rod([-.180, -.004, 0], [-.158, -.004, 0], [[0, .021, 1], [.3, .027], [1, .024]], BRASS, { seg: 8 });
    g.rod([.098, 0, 0], [.116, 0, 0], [[0, .040, 1], [.25, .046], [.75, .046], [1, .040, 1]], IRON, { seg: 10 }).box(.130, .002, .032, .044, .024, BRASS, { b: .004 });
    g.blade([[.140, .030, -.004, -.024], [.32, .034, .000, -.022], [.48, .045, .012, -.010], [.62, .063, .032, .012], [.70, .077, .050, .032], [.765, .090, .080, .076]], .015, BLADE); },
  golf(g) { g.shaft(.06, .585, .0095, BRIGHT, { seg: 6 }).wrap(-.105, .095, .0225, 7, BLACK).rod([.560, 0, 0], [.612, .010, 0], [[0, .013, 1], [1, .017]], SMOKE, { seg: 7 });
    g.plate([[.590, -.006], [.622, -.010], [.652, .040], [.655, .112], [.628, .134], [.590, .112], [.578, .050]], .030, BLADE, { b: .006 }); for (let i = 0; i < 4; i++) g.box(.594 + i * .0145, .072, .0045, .060, .032, DARK, { b: .001 }); },
  hatchet(g) { g.rod([-.090, -.010, 0], [.110, .002, 0], [[0, .020, 1], [.06, .025], [.35, .0205], [1, .019]], OAK).rod([.105, .002, 0], [.375, -.002, 0], [[0, .019], [.8, .021], [1, .016, 1]], OAK);
    g.plate([[.262, .040], [.268, -.024], [.246, -.076], [.336, -.082], [.350, -.070], [.338, -.022], [.340, .040]], .046, SMOKE, { b: .008 }); g.blade([[.232, -.060, -.072, -.098], [.265, -.064, -.078, -.110], [.320, -.066, -.080, -.112], [.362, -.056, -.068, -.092]], .034, BRIGHT); },
  cleaver(g) { g.plate([[-.105, .020], [.070, .026], [.088, .022], [.088, -.022], [.030, -.020], [-.040, -.026], [-.085, -.036], [-.115, -.024]], .034, WOOD, { b: .007 }).pin(-.070, -.006, .036, .007, BRASS).pin(-.010, .000, .036, .007, BRASS).pin(.050, .002, .036, .007, BRASS).box(.098, 0, .022, .050, .036, SMOKE, { b: .004 });
    g.blade([[.106, .030, -.030, -.062], [.128, .038, -.056, -.098], [.320, .042, -.054, -.096], [.336, .034, -.050, -.088]], .014, BLADE).pin(.300, .014, .0085, .012, BLACK); },
  shovel(g) { g.shaft(-.095, .53, .0185, OAK).rod([-.100, -.050, 0], [-.100, .050, 0], [[0, .017, 1], [.12, .022], [.88, .022], [1, .017, 1]], BLACK, { seg: 7 }).rod([-.092, 0, 0], [-.040, 0, 0], [[0, .026], [1, .021]], BLACK, { seg: 7 }).rod([.475, 0, 0], [.585, 0, 0], [[0, .0225, 1], [.7, .025], [1, .017]], IRON, { seg: 8 });
    g.leaf([[.550, .070, .013], [.575, .088, .014], [.660, .088, .011], [.725, .068, .008], [.780, .034, .005], [.802, .001, .001]], BLADE, EDGE, .16); },
  roadsign(g) { g.box(.245, 0, .690, .034, .024, STEEL, { b: .005 }); for (let i = 0; i < 9; i++) g.pin(.150 + i * .046, 0, .0195, .0055, BLACK);
    const oct = (r) => Array.from({ length: 8 }, (_, i) => { const q = (i + .5) * Math.PI / 4; return [r * Math.cos(q), r * Math.sin(q)]; }); g.plate(oct(.134), .024, WHITE, { b: .005, at: [.640, 0] }).plate(oct(.117), .031, SIGN, { b: .002, at: [.640, 0] });
    /* STOP, up = away from the hand */ const L = { S: [[0, 1, 0, .2], [0, 1, .4, .6], [0, 1, .8, 1], [0, .28, .5, .9], [.72, 1, .1, .5]], T: [[0, 1, .8, 1], [.36, .64, 0, .9]], O: [[0, .28, 0, 1], [.72, 1, 0, 1], [0, 1, 0, .2], [0, 1, .8, 1]], P: [[0, .28, 0, 1], [0, 1, .8, 1], [0, 1, .38, .58], [.72, 1, .45, .95]] };
    [...'STOP'].forEach((c, i) => L[c].forEach(([a, b, d, e]) => { const w = .037, h = .062, x = .094 - i * .049, q = (u, v) => [.609 + v * h, x - u * w]; g.flat([q(b, d), q(b, e), q(a, e), q(a, d)], .0172, WHITE); })); for (const x of [.545, .735]) g.pin(x, 0, .032, .007, BRIGHT); },
  spiked(g) { g.wrap(-.115, .115, .027, 6, LEATHER).rod([.105, 0, 0], [.560, 0, 0], [[0, .023], [.2, .031], [.42, .046], [.7, .062], [.9, .058], [1, .034, 1]], BARK, { seg: 9 }).rod([.262, 0, 0], [.318, 0, 0], [[0, .046, 1], [.12, .052], [.88, .058], [1, .053, 1]], STEEL, { seg: 9 }); for (let i = 0; i < 4; i++) { const q = i * 1.57 + .8; g.spike([.290, .050 * Math.cos(q), .050 * Math.sin(q)], [0, Math.cos(q), Math.sin(q)], .012, .008, BRIGHT); }
    [[.375, .1], [.385, 2.1], [.39, 4.1], [.445, 1.1], [.45, 3.2], [.455, 5.2], [.515, .2], [.515, 2.3], [.52, 4.2]].forEach(([x, q]) => g.spike([x, .050 * Math.cos(q), .050 * Math.sin(q)], [.25, Math.cos(q), Math.sin(q)], .062, .0155, BRIGHT)); g.spike([.548, 0, 0], [1, 0, 0], .06, .017, BRIGHT); },
  bow(g) {   /* a recurve of rough wood in the front hand, its string towards the archer, an arrow on it */
    for (const s of [1, -1]) { const L = [[.206, .050], [.214, .105], [.200, .175], [.198, .232], [.158, .292], [.108, .338]], R = [.019, .0235, .0225, .021, .0165, .0125]; for (let i = 0; i < 5; i++) g.rod([...[L[i][0], s * L[i][1]], 0], [...[L[i + 1][0], s * L[i + 1][1]], 0], [[0, R[i], i % 2], [1, R[i + 1], !(i % 2)]], BARK, { seg: 7 });
      g.rod([.126, s * .322, 0], [.088, s * .356, 0], [[0, .017], [.3, .020], [1, .016, 1]], DARK, { seg: 7 }).rod([.104, 0, 0], [.104, s * .338, 0], [[0, .0042], [1, .0042]], CORD, { seg: 4 }); }
    g.rod([.206, -.066, 0], [.206, .066, 0], [[0, .023, 1], [.15, .029], [.32, .025], [.5, .030], [.66, .025], [.85, .029], [1, .023, 1]], DARK, { seg: 8 });
    g.rod([.096, .010, .024], [.395, .010, .024], [[0, .0075], [1, .0075]], CORD, { seg: 6 }).leaf([[.385, .008, .008], [.394, .031, .009], [.462, .001, .001]], BRIGHT).plate([[.100, .012], [.160, .012], [.146, .040], [.094, .040]], .006, FLETCH, { b: .001, z: .024 }).plate([[.100, .008], [.160, .008], [.146, -.020], [.094, -.020]], .006, FLETCH, { b: .001, z: .024 }); },
  crossbow(g) {   /* a wooden stock like a rifle's, steel limbs across the front, a loaded bolt and the foot loop */
    g.plate([[-.050, .014], [-.056, -.026], [-.110, -.044], [-.222, -.072], [-.228, .008], [-.120, .016]], .046, WOOD, { b: .010 }).plate([[-.222, -.076], [-.240, -.078], [-.247, .010], [-.227, .011]], .050, DARK, { b: .005 });
    g.plate([[-.064, .018], [-.060, -.030], [.040, -.030], [.080, -.022], [.330, -.020], [.338, .012], [.330, .018]], .050, WOOD, { b: .009 }).plate([[-.030, -.026], [.012, -.026], [.004, -.092], [-.034, -.092]], .036, WOOD, { b: .006 }).guard(.046, -.026, .030, .030, STEEL);
    g.plate([[-.020, .016], [.050, .016], [.044, .040], [-.012, .040]], .040, STEEL, { b: .005 }).box(.316, .010, .050, .050, .060, IRON, { b: .008 });
    for (const s of [1, -1]) { const L = [[.322, 0], [.334, .080], [.312, .150], [.268, .200]], R = [.0185, .017, .0145, .011]; for (let i = 0; i < 3; i++) g.rod([L[i][0], .014, s * L[i][1]], [L[i + 1][0], .014, s * L[i + 1][1]], [[0, R[i], !(i % 2)], [1, R[i + 1], i % 2]], STEEL, { seg: 6 }); g.rod([.274, .014, s * .194], [.254, .014, s * .212], [[0, .014], [1, .012, 1]], DARK, { seg: 6 }).rod([.264, .026, s * .202], [.052, .030, 0], [[0, .0042], [1, .0042]], CORD, { seg: 4 }); }
    g.rod([.056, .036, 0], [.372, .030, 0], [[0, .008], [1, .008]], CORD, { seg: 6 }).leaf([[.0, .008, .008], [.008, .026, .009], [.064, .001, .001]].map(([x, w, h]) => [x + .366, w, h]), BRIGHT); g.plate([[.060, .040], [.122, .038], [.110, .064], [.056, .066]], .007, FLETCH, { b: .001 });
    g.rod([.338, -.012, -.026], [.386, -.014, -.022], [[0, .0065], [1, .0065]], STEEL, { seg: 5 }).rod([.386, -.014, -.024], [.386, -.014, .024], [[0, .0065], [1, .0065]], STEEL, { seg: 5 }).rod([.338, -.012, .026], [.386, -.014, .022], [[0, .0065], [1, .0065]], STEEL, { seg: 5 }); },
  pistol(g) {   /* a steel slide over a dark frame, checkered wood grips with two screws */
    g.plate([[-.030, .040], [.036, .040], [.026, -.082], [-.046, -.082]], .034, DARK).plate([[-.050, -.080], [.030, -.080], [.031, -.094], [-.052, -.094]], .042, STEEL);
    g.plate([[-.022, .024], [.026, .024], [.018, -.070], [-.037, -.070]], .041, CHECK, { b: .003 }).pin(.004, .012, .041, .006).pin(-.010, -.058, .041, .006);
    g.plate([[-.056, .034], [.146, .034], [.152, .058], [-.062, .058]], .044, SMOKE).plate([[-.072, .058], [.160, .058], [.168, .070], [.166, .098], [.156, .104], [-.070, .104], [-.076, .098]], .052, STEEL, { b: .006 });
    for (let i = 0; i < 5; i++) g.box(-.056 + i * .011, .079, .0045, .036, .055, DARK, { b: .001, rot: .16 });
    g.box(.052, .092, .046, .027, .055, BLACK, { b: .002, rot: 0 }).box(.004, .050, .030, .008, .050, PIN, { b: .002 });
    g.box(-.056, .109, .016, .013, .024, DARK, { b: .003 }).box(.142, .109, .012, .013, .012, STEEL, { b: .003 }).plate([[-.070, .072], [-.094, .086], [-.086, .094], [-.068, .088]], .016, STEEL, { b: .002 });
    g.pipe(.160, .182, .082, .0125, STEEL, { end: BLACK }).guard(.060, .036, .034, .036, SMOKE); },
  wheelgun(g, { steel, L, big, grip }) {   /* revolver and magnum: the frame, a grooved cylinder, a round barrel under a rib */
    grip(g); const fr = big ? .054 : .048;
    g.plate([[-.050, .032], [.052, .032], [.074, .044], [.078, .100], [.070, .106], [-.026, .106], [-.052, .090]], fr, steel, { b: .006 });
    g.rod([-.004, .069, 0], [.056, .069, 0], [[0, .031, 1], [.12, .036], [.86, .036], [1, .031, 1]], big ? BRIGHT : STEEL, { seg: 12, stripe: 1 }).pin(-.032, .058, fr, .005);
    g.pipe(.070, L, .078, big ? .019 : .0165, steel, { end: BLACK, seg: 10 }).box((.072 + L - .004) / 2, .098, L - .076, .012, .016, steel, { b: .003 });
    big ? g.plate([[.074, .046], [L - .010, .046], [L - .002, .053], [L - .002, .064], [.074, .064]], .024, steel, { b: .004 }) : g.pipe(.074, L - .026, .053, .009, SMOKE, { seg: 6 });
    g.plate([[-.017, 0], [.012, 0], [.007, .020], [-.001, .020]], .010, big ? RED : DARK, { b: .002, at: [L - .020, .103] });
    g.plate([[-.046, .086], [-.076, .112], [-.068, .119], [-.034, .100]], .016, steel, { b: .003 }).guard(.062, .034, .034, .036, steel); },
  revolver(g) { G.wheelgun(g, { steel: STEEL, L: .166, grip: (q) => { q.plate([[-.048, .034], [.026, .034], [.034, -.002], [.040, -.074], [.026, -.086], [-.040, -.086], [-.052, -.074]], .040, WOOD, { b: .008 }).pin(-.008, -.014, .040, .006); } }); },
  magnum(g) { G.wheelgun(g, { steel: NICKEL, L: .204, big: 1, grip: (q) => { q.plate([[-.044, .034], [.024, .034], [.032, -.086], [-.046, -.086]], .034, BLACK); for (let i = 0; i < 5; i++) q.box(-.007 + i * -.0002, .018 - i * .0235, .078 + i * .001, .0205, .041, DARK, { b: .005, rot: -.03 }); q.pin(-.010, -.030, .041, .006, BRASS); } }); },
  shotgun(g) {   /* a pump shotgun: long barrel over its tube, ribbed wooden pump, one red shell showing in the side */
    g.plate([[-.055, .030], [-.055, -.030], [-.100, -.046], [-.236, -.078], [-.242, .010], [-.120, .020]], .046, OAK, { b: .010 }).plate([[-.236, -.082], [-.254, -.084], [-.262, .012], [-.241, .013]], .050, SMOKE, { b: .005 });
    g.plate([[-.064, -.034], [.078, -.034], [.088, -.022], [.088, .032], [.078, .038], [-.056, .038], [-.066, .024]], .056, STEEL, { b: .007 });
    g.box(.010, .004, .076, .034, .059, BLACK, { b: .002 }).rod([-.012, .004, -.0245], [.040, .004, -.0245], [[0, .0105], [1, .0105, 1]], RED, { seg: 6 }).rod([-.012, .004, .0245], [.040, .004, .0245], [[0, .0105], [1, .0105, 1]], RED, { seg: 6 });
    for (const z of [-.0245, .0245]) g.rod([-.025, .004, z], [-.011, .004, z], [[0, .0115], [1, .0115]], BRASS, { seg: 6 });
    for (const [x, y] of [[-.050, .026], [-.046, -.022], [.074, .026], [.074, -.020]]) g.pin(x, y, .056, .0042, DARK);
    g.pipe(.080, .450, .024, .0165, STEEL, { end: BLACK }).pipe(.080, .356, -.012, .0135, STEEL, { end: BLACK }).box(.438, .044, .012, .010, .010, SMOKE, { b: .002 });
    g.rod([.132, -.010, 0], [.292, -.010, 0], [0, .16, .24, .40, .48, .64, .72, 1].map((t, i) => [t, [.024, .030, .025, .031, .025, .031, .026, .026][i], [1, 0, 0, 0, 0, 0, 0, 1][i]]), OAK, { seg: 8 });
    g.guard(-.022, -.032, .034, .034, STEEL); },
  smg(g) {   /* a small steel box with a wire stock, a stubby barrel, a grip and a long magazine in front of it */
    g.plate([[-.088, -.030], [.142, -.030], [.160, -.012], [.160, .024], [.146, .034], [-.088, .034]], .052, STEEL, { b: .007 }).plate([[-.080, .032], [.146, .032], [.138, .046], [-.080, .046]], .026, STEEL, { b: .004 });
    g.box(-.020, .008, .062, .006, .055, DARK, { b: .001 }).box(.058, .003, .040, .024, .055, BLACK, { b: .002 }).box(.050, .002, .016, .013, .058, BRIGHT, { b: .002 });
    g.box(-.066, .054, .018, .020, .022, SMOKE, { b: .003 }).box(.116, .054, .014, .020, .012, SMOKE, { b: .003 }).rod([.062, .044, 0], [.062, .066, 0], [[0, .005], [.35, .005], [.5, .010, 1], [.8, .010], [1, .005]], BRIGHT, { seg: 6 });
    g.pipe(.156, .178, .006, .021, SMOKE).pipe(.172, .252, .006, .0145, STEEL, { end: BLACK });
    for (const z of [-.014, .014]) g.pipe(-.186, -.080, .014, .0055, STEEL, { seg: 5, z }); g.plate([[-.200, .034], [-.182, .034], [-.180, -.060], [-.196, -.060]], .042, DARK, { b: .006 });
    for (let i = 0; i < 3; i++) g.box(-.022 + i * -.003 + .004, -.040 - i * .023, .044, .024, .036, DARK, { b: .004, rot: -.12 });
    for (let i = 0; i < 5; i++) g.box(.086 + i * .0085, -.040 - i * .0245, .044, .0255, .034, SMOKE, { b: .004, rot: .33 }); g.guard(.034, -.028, .022, .026, STEEL); },
  rifle(g) {   /* a hunting rifle: one wooden stock under the whole gun, a bolt, and the big scope of the picture */
    g.plate([[-.050, .010], [-.058, -.020], [-.110, -.040], [-.240, -.074], [-.246, .004], [-.130, .012], [-.080, .020]], .046, WOOD, { b: .010 }).plate([[-.240, -.078], [-.258, -.080], [-.265, .006], [-.245, .007]], .050, DARK, { b: .005 });
    g.plate([[-.066, .012], [-.062, -.026], [.200, -.030], [.286, -.024], [.298, -.012], [.294, .010]], .046, WOOD, { b: .009 });
    g.plate([[-.060, .000], [.092, .000], [.100, .010], [.100, .036], [.090, .042], [-.054, .042], [-.062, .032]], .050, STEEL, { b: .006 }).box(.030, .022, .056, .018, .053, BLACK, { b: .002 });
    g.pipe(.094, .420, .022, .0135, STEEL).pipe(.408, .462, .022, .0185, SMOKE, { end: BLACK });
    g.rod([-.036, .016, .020], [-.046, .000, .052], [[0, .006], [1, .006]], BRIGHT, { seg: 6 }).rod([-.046, .004, .048], [-.052, -.020, .056], [[0, .005], [.5, .006], [.65, .011, 1], [.9, .011], [1, .006]], PIN, { seg: 6 });
    for (const x of [-.020, .072]) g.plate([[-.011, 0], [.011, 0], [.008, .034], [-.008, .034]], .020, SMOKE, { b: .003, at: [x, .038] }).pipe(x - .010, x + .010, .087, .0225, STEEL);
    g.rod([-.100, .087, 0], [.172, .087, 0], [[0, .024, 1], [.03, .027], [.18, .026], [.24, .0165], [.62, .0165], [.76, .026], [.96, .034], [1, .033, 1]], SMOKE, { seg: 10, end: LENS, bore: .8 });
    g.pipe(.018, .034, .087, .019, DARK, { seg: 8 }).rod([.026, .098, 0], [.026, .124, 0], [[0, .009], [.45, .009], [.55, .012, 1], [1, .011, 1]], STEEL, { seg: 6 }).guard(-.012, -.026, .032, .032, STEEL); },
  assault(g) {   /* wooden stock and ribbed wooden front, a dark grip, a long curved magazine */
    g.plate([[-.060, .022], [-.060, -.020], [-.110, -.034], [-.226, -.070], [-.232, .006], [-.120, .018]], .044, WOOD, { b: .009 }).plate([[-.226, -.074], [-.244, -.076], [-.251, .008], [-.231, .009]], .048, DARK, { b: .005 });
    g.plate([[-.068, -.026], [.118, -.026], [.126, -.016], [.126, .014], [-.068, .014]], .050, STEEL, { b: .005 }).plate([[-.066, .014], [.100, .014], [.104, .026], [.096, .042], [.080, .046], [-.050, .046], [-.066, .034]], .044, STEEL, { b: .010 });
    g.box(-.024, -.012, .062, .007, .054, PIN, { b: .002, rot: .05 }).box(.052, .008, .050, .014, .053, BLACK, { b: .002 }).box(.050, .006, .010, .026, .062, BRIGHT, { b: .003, rot: -.25 });
    g.box(.098, .054, .034, .018, .024, SMOKE, { b: .004 });
    g.rod([.122, .004, 0], [.250, .004, 0], [0, .1, .28, .34, .52, .58, .76, .82, 1].map((t, i) => [t, [.024, .031, .031, .026, .031, .026, .031, .026, .024][i], [1, 0, 0, 0, 0, 0, 0, 0, 1][i]]), WOOD, { seg: 8 });
    g.pipe(.100, .286, .040, .0105, STEEL, { seg: 6 }).pipe(.240, .372, .006, .0115, STEEL).pipe(.352, .398, .006, .0165, STEEL, { end: BLACK });
    g.plate([[-.014, -.006], [.014, -.006], [.010, .064], [.004, .070], [-.010, .064]], .022, SMOKE, { b: .003, at: [.296, .000] }).plate([[-.008, .0], [.008, .0], [-.004, .034], [-.012, .034]], .012, DARK, { b: .002, at: [.306, .052] });
    g.plate([[-.040, -.022], [.000, -.022], [-.008, -.088], [-.044, -.088]], .036, DARK, { b: .005, at: [.006, 0] }).guard(.030, -.024, .026, .028, STEEL);
    let x = .088, y = -.036, a = .18; for (let i = 0; i < 6; i++) { g.box(x, y, .046, .0275, .032, SMOKE, { b: .004, rot: a }); x += Math.sin(a + .06) * .0255; y -= Math.cos(a + .06) * .0255; a += .12; } },
};
// ---- where they sit: the same places as the guns they replace (handheld ones along the hand from the middle of the fist; long ones at the chest, x forward)
const HAND = { o: [-.206, .4287, .008], x: [-.2255, -.9742, 0], y: [0, 0, 1], z: [-.9742, .2255, 0] }, CHEST = { o: [-.0699, .7225, .22], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] };
const FIST = { o: [-.206, .428, .000], x: [0, .0793, .99685], y: [0, .99685, -.0793], z: [-1, 0, 0] };   /* melee: along the closed fist, the cutting edge at -y */
const SEAT = { ...Object.fromEntries('pipe knife bat crowbar nailbat machete spear axe sledge katana golf hatchet cleaver shovel roadsign spiked'.split(' ').map((k) => [k, FIST])), bow: CHEST, crossbow: CHEST, pistol: HAND, revolver: HAND, magnum: HAND, shotgun: CHEST, smg: CHEST, rifle: CHEST, assault: CHEST };

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), doc = await io.read(IN), root = doc.getRoot(), buf = root.listBuffers()[0], scene = root.listScenes()[0];
for (const n of root.listNodes()) if (n.getName().startsWith('gw_') && SEAT[n.getName().slice(3)]) { const m = n.getMesh(); n.dispose(); m.listPrimitives().forEach((p) => { [p.getIndices(), ...p.listAttributes()].forEach((a) => a.listParents().length <= 2 && a.dispose()); p.dispose(); }); m.dispose(); }
for (const m of root.listMaterials()) if (m.getName() === 'g_guns') { m.getBaseColorTexture()?.dispose(); m.dispose(); }
doc.createExtension(EXTTextureWebP).setRequired(true); const tex = doc.createTexture('guns').setImage(PIC).setMimeType('image/webp'), material = doc.createMaterial('g_guns').setBaseColorTexture(tex).setRoughnessFactor(.9).setMetallicFactor(0);
const acc = (type, arr, nz) => doc.createAccessor().setType(type).setArray(arr).setNormalized(!!nz).setBuffer(buf);
for (const [k, S] of Object.entries(SEAT)) { sd = 11 + k.length * 7; const g = new Tool(); G[k](g); const P = new Float32Array(g.p.length), N = new Float32Array(g.n.length), put3 = (A, B, i, o) => { for (let j = 0; j < 3; j++) A[i + j] = o[j] + S.x[j] * B[i] + S.y[j] * B[i + 1] + S.z[j] * B[i + 2]; }; for (let i = 0; i < P.length; i += 3) { put3(P, g.p, i, S.o); put3(N, g.n, i, [0, 0, 0]); }
  const prim = doc.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(g.i))).setAttribute('POSITION', acc('VEC3', P.map((v) => Math.round(v * 8192) / 8192))).setAttribute('NORMAL', acc('VEC3', N.map((v) => Math.round(v * 64) / 64))).setAttribute('TEXCOORD_0', acc('VEC2', new Uint16Array(g.t.map((v) => Math.round(v * 65535))), 1)).setAttribute('COLOR_0', acc('VEC4', new Uint8Array(g.c.flatMap((v, i) => (i % 3 === 2 ? [v, 1] : [v])).map((v) => Math.round(Math.min(1, v) * 255))), 1)).setMaterial(material);
  scene.addChild(doc.createNode('gw_' + k).setMesh(doc.createMesh('gw_' + k).addPrimitive(prim))); console.log(k, g.i.length / 3, 'triangles', g.p.length / 3, 'corners'); }
if (!root.listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) doc.createExtension(EXTMeshoptCompression).setRequired(true); root.listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression').setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUT, doc); console.log('picture', PIC.length, OUT, fs.statSync(IN).size, '->', fs.statSync(OUT).size, 'bytes');
