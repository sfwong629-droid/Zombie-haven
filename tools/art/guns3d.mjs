// node guns3d.mjs IN.glb OUT.glb      the guns people hold, made to match their menu pictures (assets/items/art/<gun>.webp), put into gear_weapons.glb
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
  v(p, n, m, edge, uv) { const k = this.p.length / 3, y = 3 + Math.max(0, Math.min(1, uv[1])) * (SH - 6); this.p.push(...p); this.n.push(...nrm(n)); this.t.push(Math.max(4, Math.min(W - 4, this.u0[0] + uv[0] * PER)) / W, (m.s * SH + y) / H); this.c.push(...(edge ? m.e : m.c)); return k; }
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

// ---- the guns
const G = {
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
const SEAT = { pistol: HAND, revolver: HAND, magnum: HAND, shotgun: CHEST, smg: CHEST, rifle: CHEST, assault: CHEST };

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), doc = await io.read(IN), root = doc.getRoot(), buf = root.listBuffers()[0], scene = root.listScenes()[0];
for (const n of root.listNodes()) if (n.getName().startsWith('gw_') && SEAT[n.getName().slice(3)]) { const m = n.getMesh(); n.dispose(); m.listPrimitives().forEach((p) => { [p.getIndices(), ...p.listAttributes()].forEach((a) => a.listParents().length <= 2 && a.dispose()); p.dispose(); }); m.dispose(); }
for (const m of root.listMaterials()) if (m.getName() === 'g_guns') { m.getBaseColorTexture()?.dispose(); m.dispose(); }
doc.createExtension(EXTTextureWebP).setRequired(true); const tex = doc.createTexture('guns').setImage(PIC).setMimeType('image/webp'), material = doc.createMaterial('g_guns').setBaseColorTexture(tex).setRoughnessFactor(.9).setMetallicFactor(0);
const acc = (type, arr, nz) => doc.createAccessor().setType(type).setArray(arr).setNormalized(!!nz).setBuffer(buf);
for (const [k, S] of Object.entries(SEAT)) { sd = 11 + k.length * 7; const g = new Gun(); G[k](g); const P = new Float32Array(g.p.length), N = new Float32Array(g.n.length), put3 = (A, B, i, o) => { for (let j = 0; j < 3; j++) A[i + j] = o[j] + S.x[j] * B[i] + S.y[j] * B[i + 1] + S.z[j] * B[i + 2]; }; for (let i = 0; i < P.length; i += 3) { put3(P, g.p, i, S.o); put3(N, g.n, i, [0, 0, 0]); }
  const prim = doc.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(g.i))).setAttribute('POSITION', acc('VEC3', P.map((v) => Math.round(v * 8192) / 8192))).setAttribute('NORMAL', acc('VEC3', N.map((v) => Math.round(v * 64) / 64))).setAttribute('TEXCOORD_0', acc('VEC2', new Uint16Array(g.t.map((v) => Math.round(v * 65535))), 1)).setAttribute('COLOR_0', acc('VEC4', new Uint8Array(g.c.flatMap((v, i) => (i % 3 === 2 ? [v, 1] : [v])).map((v) => Math.round(Math.min(1, v) * 255))), 1)).setMaterial(material);
  scene.addChild(doc.createNode('gw_' + k).setMesh(doc.createMesh('gw_' + k).addPrimitive(prim))); console.log(k, g.i.length / 3, 'triangles', g.p.length / 3, 'corners'); }
if (!root.listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) doc.createExtension(EXTMeshoptCompression).setRequired(true); root.listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression').setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUT, doc); console.log('picture', PIC.length, OUT, fs.statSync(IN).size, '->', fs.statSync(OUT).size, 'bytes');
