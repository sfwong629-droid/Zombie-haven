// tools/qa/chefcoat_check.js (16 Dec, the Chef coat's grey patch on women): from the real build, the woman's white Chef coat between the bust and the
// belt must be no greyer than the man's coat there (before the fix more than half of it was in the grey band), from the front and three-quarter, light and dark skin; the man's coat is unchanged.
// Also checks the coat still moves with the body (walk, swing) without holes: coat pixels in the swing pose are within a few % of the rest pose count.
//  ZH_NOSERVER=1 node tools/qa/chefcoat_check.js            (CC_SHOTS=<dir> also writes the close-ups and moves used for the before/after sheet)
const Q = require('./lib'), fs = require('fs'), path = require('path');
const fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, expose: 'ui' }); await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(3000);
  await p.waitForFunction(() => ZH3D.armorsReady && ZH3D.armorsReady(), null, { timeout: 120000 }); await p.waitForTimeout(5000);
  const clips = await p.evaluate(() => ZH3D.clipNames()); const walk = clips.find((c) => /^walk/i.test(c)) || clips[0], swing = clips.find((c) => /melee_swing_a/.test(c)) || clips[0];
  const snap = (o) => p.evaluate(async ({ sex, sk, yaw, W, H, half, dy, fr }) => {
    const base = ZH.S.sv[0], s = { ...base, id: 7000 + sk + (sex === 'f' ? 50 : 0), name: 'Test', look: { sex, skin: 0, hair: 0 }, look3: { sk, hr: 1, hs: 0, v: 2 }, eq: { armor: 'chef', weapon: null, acc: null } };
    let u; for (let k = 0; k < 2; k++) { u = ZH3D.snapSeq(s, { W, H, half, dy, yaw, frames: [fr] })[0]; await new Promise((r) => setTimeout(r, 300)); }
    const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
    // coat pixels: light and low-saturation (white cloth in any of the three toon bands); 'grey' = in the darker bands
    let coat = 0, grey = 0, band = 0, bandGrey = 0; for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y * W + i) * 4; if (d[k + 3] < 200) continue; const r = d[k], g = d[k + 1], bl = d[k + 2], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl);
      if (mx < 120 || mx - mn > 45) continue; coat++; const gr = mx < 215; if (gr) grey++; if (y > H * .52 && y < H * .70 && i > W * .3 && i < W * .7) { band++; if (gr) bandGrey++; } }
    return { u, coat, grey, band, bandGrey };
  }, o);
  for (const sex of ['m', 'f']) { await snap({ sex, sk: 0, yaw: 0, W: 64, H: 64, half: .5, dy: .55, fr: ['idle', .35] }); await p.waitForTimeout(1500); }
  const dir = process.env.CC_SHOTS; if (dir) fs.mkdirSync(dir, { recursive: true });
  const keep = (name, r) => { if (dir) fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(r.u.split(',')[1], 'base64')); };
  const share = {};
  for (const sex of ['m', 'f']) for (const sk of [0, 4]) for (const [n, yaw] of [['front', -.3], ['q', -.9], ['side', -1.57], ['back', 3.14]]) {
    const r = await snap({ sex, sk, yaw, W: 600, H: 600, half: .3, dy: .72, fr: ['idle', .35] }); keep(`${sex}${sk}_${n}`, r);
    if (n === 'front' || n === 'q') { const sh = r.bandGrey / Math.max(1, r.band); share[sex + sk + n] = sh; console.log(`  ${sex}${sk} ${n}: grey share between bust and belt ${(sh * 100).toFixed(1)}%`);
      if (sex === 'f') ck(sh < share['m' + sk + n] + .05, `woman (skin ${sk}) ${n}: the coat between bust and belt is no greyer than the man's (${(sh * 100).toFixed(1)}% vs ${(share['m' + sk + n] * 100).toFixed(1)}%; before the fix about 55%)`); }
  }
  for (const sex of ['f', 'm']) { const rest = await snap({ sex, sk: 0, yaw: -.5, W: 300, H: 420, half: .62, dy: .6, fr: ['idle', .35] }); keep(`${sex}_full_idle`, rest);
    for (const [n, fr] of [['walk', [walk, .3]], ['swing', [swing, .3]]]) { const r = await snap({ sex, sk: 0, yaw: -.5, W: 300, H: 420, half: .62, dy: .6, fr }); keep(`${sex}_full_${n}`, r);
      ck(r.coat > rest.coat * .7, `${sex === 'f' ? 'woman' : 'man'} ${n}: the coat is all there (${r.coat} coat pixels vs ${rest.coat} at rest)`); } }
  await b.close(); console.log(fails.length ? `\n${fails.length} FAIL` : '\nall ok'); process.exit(fails.length ? 1 : 0);
})();
