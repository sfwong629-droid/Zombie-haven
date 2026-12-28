// tools/qa/motion/speed.js [N=200] — what moving the bodies costs in a big fight: N zombies marching close by, a fifth of them being hit, without the
// drawing itself. Prints the milliseconds a frame (the middle one, and the slowest twentieth) and what 40 new zombies at once cost. To compare two
// builds, serve each (python3 -m http.server PORT) and run it with ZH_BASE for one and then the other, more than once.
const F = require('./film.js'), N = +(process.argv[2] || 200);
(async () => { const p = await F.open({ w: 390, h: 844 });
  const r = await p.evaluate(async (N) => { clear(); seed(3); const Z = [], W = Math.ceil(Math.sqrt(N));
    for (let i = 0; i < N; i++) Z.push(zed(i % 3 ? 'walker' : 'runner', (i % W) * .28 - W * .14, Math.floor(i / W) * .28 - W * .14, { cv: i, mode: 'zmarch' }));
    look(0, 0, 1.1); ZH3D.renderer.render = () => {}; const L = [], clock = Performance.prototype.now.bind(performance); let f = 0;
    const run = (n, L) => { for (let k = 0; k < n; k++, f++) { Z.forEach((z, i) => { z.mode = 'zmarch'; z.moving = true; z.hp = z.max; if ((i + f) % 75 < 9) { z.hitT = 9; if ((i + f) % 75 === 0) z.hp = z.max - 1; } else z.hitT = 0; z.w = { x: z.w.x + .002, y: z.w.y }; }); const a = clock(); step(1 / 30); if (L) L.push(clock() - a); } };
    run(30); run(300, L); L.sort((a, b) => a - b); const made = clock(), more = []; for (let i = 0; i < 40; i++) more.push(zed('walker', 9, i * .1, { cv: i })); step(1 / 30);
    return { figures: Z.filter((z) => ZH3D.actorOf(z)).length, middle: +L[L.length >> 1].toFixed(2), slowest20th: +L[Math.floor(L.length * .95)].toFixed(2), fortyNew: +(clock() - made).toFixed(1) }; }, N);
  console.log(JSON.stringify(r), 'page errors:', p.errs.slice(0, 3)); await p.browser_.close(); })().catch((e) => { console.log('ERROR', e.message); process.exit(3); });
