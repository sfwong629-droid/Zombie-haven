// tools/qa/motion/speed.js [N=200] — what the movement ideas cost in a big fight: N zombies marching close by, a fifth of them being hit,
// all ideas off against all on, in turns, without the drawing itself (the picture has the same figures either way). Prints ms a frame.
// Serve the repo first (python3 -m http.server 8765).
const F = require('./film.js'), N = +(process.argv[2] || 200);
(async () => { const p = await F.open({ w: 390, h: 844 }); await F.clips(p, process.env.CLIPS ? process.env.CLIPS.split(',') : []);
  const r = await p.evaluate(async (N) => { for (const k of ['walker', 'walker_f', 'runner', 'runner_f']) for (const c of ['zombie_walk', 'zombie_drag']) ZMOVE.mirror(k, c); clear(); seed(3); const Z = [], W = Math.ceil(Math.sqrt(N));
    for (let i = 0; i < N; i++) Z.push(zed(i % 3 ? 'walker' : 'runner', (i % W) * .28 - W * .14, Math.floor(i / W) * .28 - W * .14, { cv: i, mode: 'zmarch' }));
    look(0, 0, 1.1); ZH3D.renderer.render = () => {}; const out = { off: [], on: [] }, clock = Performance.prototype.now.bind(performance); let f = 0;
    const run = (n, L) => { for (let k = 0; k < n; k++, f++) { Z.forEach((z, i) => { z.mode = 'zmarch'; z.moving = true; z.hp = z.max; if ((i + f) % 75 < 9) { z.hitT = 9; if ((i + f) % 75 === 0) z.hp = z.max - 1; } else z.hitT = 0; z.w = { x: z.w.x + .002, y: z.w.y }; }); const a = clock(); step(1 / 30); if (L) L.push(clock() - a); } };
    for (let q = 0; q < 8; q++) for (const v of q % 2 ? ['on', 'off'] : ['off', 'on']) { ZMOVE.set(v === 'on' ? { hit: 1, fall: 1, atk: 1, crowd: 1, smooth: 1, jobs: 1 } : {}); run(8); run(40, out[v]); }
    const st = (L) => { L.sort((a, b) => a - b); return { middle: +L[L.length >> 1].toFixed(2), slowest20th: +L[Math.floor(L.length * .95)].toFixed(2) }; }; return { figures: Z.filter((z) => ZH3D.actorOf(z)).length, off: st(out.off), on: st(out.on) }; }, N);
  console.log(JSON.stringify(r), 'page errors:', p.errs.slice(0, 3)); await p.browser_.close(); })().catch((e) => { console.log('ERROR', e.message); process.exit(3); });
