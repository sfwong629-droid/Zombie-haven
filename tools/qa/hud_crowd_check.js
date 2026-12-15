// tools/qa/hud_crowd_check.js — W310 (owner, 12 Dec: "Do C"): fewer bars and numbers in a crowd, counted on the real game.
// Loads the level 9 and level 20 test towns (Test towns -> Level N), taps Test -> Boss night, and runs the night to the moment of the fight
// (the first moment with 5 hurt zombies and 5 fighters in a fight; the same moment before and after, because the game's random numbers are
// seeded and the run to that moment is undrawn). Then it plays 45 ticks, one tick per drawn frame (a number's life), and counts what is drawn per frame:
// health bars (zombie bars, fighter bars, level badges on them), damage numbers (all, as the game draws them), crossed-swords bubbles.
// "before" is the game as on origin/art-direction-b (ZH_BEFORE=<git ref>, default origin/art-direction-b), "after" is js/game.js in this folder.
// At three phone sizes (360x740, 390x844, 430x932). Picture at 390x844: runs/ui_samples/hudcrowd_built.png (L9 and L20, before and after, same moment).
// Run: ZH_NOSERVER=1 node tools/qa/hud_crowd_check.js [9] [20]      Exit 0 if after is below before on bars and numbers, and the rules hold; 1 otherwise.
const Q = require('./lib'); const path = require('path'), fs = require('fs'), cp = require('child_process'); const ROOT = path.resolve(__dirname, '../..'), out = path.join(ROOT, 'runs/ui_samples');
const levels = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [9, 20]; const REF = process.env.ZH_BEFORE || 'origin/art-direction-b';
const SIZES = [[360, 740], [390, 844], [430, 932]];
const rep = (t, a, b2) => { if (!t.includes(a)) throw new Error('hud_crowd_check: the game text changed, not found: ' + a.slice(0, 70)); return t.replace(a, b2); };
function gameText(which) { let t = which === 'before' ? cp.execSync(`git -C ${ROOT} show ${REF}:js/game.js`, { maxBuffer: 1 << 28 }).toString() : fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
  t = rep(t, 'window.ZH = { BUILD_TAG,', "window.ZH = { BUILD_TAG, ui, OPTS, applyLook, saveOpts, isFighter, floats, selSet: (s) => { selected = { kind: 'unit', ref: s }; }, selGet: () => selected, ");
  t = rep(t, 'const rnd = () => Math.random();', 'window.__rs = 12345; window.__sr = () => (window.__rs = (window.__rs * 16807) % 2147483647) / 2147483647; const rnd = () => window.__sr();');
  t = rep(t, 'Math.min(100, t - last)', 'Math.min(0, t - last)');   // the game's own clock is stopped; the script steps it
  t = rep(t, 'function hpPill(o, x, y, opt = {}) {', 'function hpPill(o, x, y, opt = {}) { { const c = window.__c; if (c) { c.bars++; if (opt.lv !== undefined) { c.fbars++; if (opt.lv) c.lv++; } else c.zbars++; } }');
  t = rep(t, 'bubble({ x: p.x, y: tagY - 1 }, ic);', "{ if (ic === '⚔️' && window.__c) window.__c.sw++; bubble({ x: p.x, y: tagY - 1 }, ic); }");
  t = rep(t, 'drawSites(); drawBagFx(); for (const f of floats) {', "drawSites(); drawBagFx(); if (window.__c) { window.__c.fr++; for (const f of floats) if (/-\\d+$/.test(f.t) && !/^[+]/.test(f.t)) window.__c.nums++; } for (const f of floats) {");
  return t; }
const frame = (p) => p.evaluate(() => new Promise((res) => { ZH.step(1); requestAnimationFrame(() => requestAnimationFrame(res)); }));
async function run(b, which, lvl, [w, h], shot) {
  const p = await Q.page(b, { w, h }); await p.addInitScript(() => { let s = 777; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }); const txt = gameText(which); await p.route(/js\/game\.js/, (r) => r.fulfill({ body: txt, contentType: 'application/javascript' }));
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.evaluate(() => { for (const q of Object.keys(localStorage)) if (q.startsWith('zombieHavenR1_s3')) localStorage.removeItem(q); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click(`[data-tt="${lvl}"]`, { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); ZH.S.z.length = 0; ZH.S.hour = 10; });
  await p.click('#ttJump', { timeout: 20000 }); await p.waitForTimeout(500); await p.click('[data-ttj="boss"]'); await p.waitForTimeout(400); await Q.clearCards(p);
  // the run to the fight, undrawn, in one go (the drawn frames cannot change the seeded random numbers in between)
  const at = await p.evaluate(() => { window.__rs = 12345; const S = ZH.S, dbg = { boss: 0, hurt: 0, fight: 0, z: 0 }, fight = () => S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && ['attack', 'chase', 'recover'].includes(q.mode));
    for (let i = 0; i < 2100; i++) { ZH.step(10); const hurt = S.z.filter((z) => z.hp > 0 && z.hp < z.max).length; dbg.boss = Math.max(dbg.boss, S.z.some((z) => z.type === 'boss' && z.hp > 0) ? 1 : 0); dbg.hurt = Math.max(dbg.hurt, hurt); dbg.fight = Math.max(dbg.fight, fight().length); dbg.z = Math.max(dbg.z, S.z.length); dbg.hour = S.hour; { const fl = fight().length; if (Math.min(hurt, fl) > (dbg.both || 0)) { dbg.both = Math.min(hurt, fl); dbg.bh = hurt; dbg.bf = fl; dbg.bi = i; } } if (hurt >= 5 && fight().length >= 5) {
      const F = fight().filter((q) => q.target && q.target.hp > 0), q = F[0]; ZH.selSet(q); let sx = 0, sy = 0; for (const f of fight()) { sx += f.w.x; sy += f.w.y; } const n = fight().length; ZH.cam.z = 1; ZH.centerOn(sx / n, sy / n);
      return { ticks: i * 10, hurt, fighters: n, alive: S.z.filter((z) => z.hp > 0).length, hour: S.hour, boss: S.z.some((z) => z.type === 'boss' && z.hp > 0) }; } } return { dbg }; });
  if (!at || at.dbg) { await p.close(); return { err: 'no fight moment ' + JSON.stringify(at) }; }
  await Q.clearCards(p); await p.evaluate(() => { const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; ZH.floats.length = 0; });
  const rows = []; for (let i = 0; i < 45; i++) { await p.evaluate(() => { window.__c = { fr: 0, bars: 0, zbars: 0, fbars: 0, lv: 0, nums: 0, sw: 0 }; }); await frame(p); rows.push(await p.evaluate(() => { const c = window.__c; return c.fr ? { bars: c.bars / c.fr, zbars: c.zbars / c.fr, fbars: c.fbars / c.fr, lv: c.lv / c.fr, nums: c.nums / c.fr, sw: c.sw / c.fr } : null; })); }
  const ok = rows.filter(Boolean), avg = (k) => Math.round(ok.reduce((a, r) => a + r[k], 0) / ok.length * 10) / 10, mx = (k) => Math.round(Math.max(...ok.map((r) => r[k])) * 10) / 10;
  const rules = await p.evaluate(() => { const S = ZH.S, sel = ZH.selGet(); const n = ZH.floats.filter((f) => f.num).length; return { numFloats: n, selTarget: !!(sel && sel.ref.target) }; });
  const res = { at, bars: [avg('bars'), mx('bars')], zbars: [avg('zbars'), mx('zbars')], fbars: [avg('fbars'), mx('fbars')], lv: [avg('lv'), mx('lv')], nums: [avg('nums'), mx('nums')], sw: [avg('sw'), mx('sw')], numFloats: rules.numFloats };
  if (shot) { await p.evaluate(() => { window.__c = null; }); await frame(p); await p.screenshot({ path: shot, timeout: 200000 }); }
  if (p.errs && p.errs.length) res.errs = p.errs.slice(0, 2); await p.close(); return res; }
(async () => { const b = await Q.launch(); const all = {}, bad = [];
  for (const lvl of levels) for (const sz of SIZES) for (const which of ['before', 'after']) {
    const shot = sz[0] === 390 ? path.join(out, `hudcrowd_built_${which}_${lvl}.png`) : null; const r = await run(b, which, lvl, sz, shot); all[`L${lvl} ${sz.join('x')} ${which}`] = r; console.log(`L${lvl} ${sz.join('x')} ${which}`, JSON.stringify(r)); }
  for (const lvl of levels) for (const sz of SIZES) { const a = all[`L${lvl} ${sz.join('x')} before`], c = all[`L${lvl} ${sz.join('x')} after`], t = `L${lvl} ${sz.join('x')}`;
    if (a.err || c.err) { bad.push(t + ': ' + (a.err || c.err)); continue; }
    if (!(c.bars[0] < a.bars[0])) bad.push(t + ': bars not fewer'); if (!(c.nums[0] <= a.nums[0])) bad.push(t + ': numbers not fewer'); if (c.nums[1] > 12 + c.fbars[1] + 20) bad.push(t + ': too many numbers'); if (c.numFloats > 12) bad.push(t + ': more than 12 hit numbers'); if (c.sw[0] > 1.01) bad.push(t + ': swords bubbles ' + c.sw[0]); if (c.lv[1] > 1) bad.push(t + ': level badges ' + c.lv[1]); }
  // the picture: L9 and L20, before and after, at the same moment
  const tiles = []; for (const lvl of levels) for (const which of ['before', 'after']) { const f = path.join(out, `hudcrowd_built_${which}_${lvl}.png`); if (fs.existsSync(f)) tiles.push([`Level ${lvl} · ${which}`, f, all[`L${lvl} 390x844 ${which}`]]); }
  const note = (r) => r && r.bars ? `bars ${r.bars[0]} (zombie ${r.zbars[0]}, fighter ${r.fbars[0]}), numbers ${r.nums[0]}, swords ${r.sw[0]}` : '';
  fs.writeFileSync(path.join(out, 'hcb.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(${tiles.length},390px);gap:22px;padding:22px">${tiles.map(([t, f, r]) => `<div><div style="font-size:17px;margin:0 0 4px">${t}</div><div style="font-size:12px;opacity:.7;margin:0 0 8px">${note(r)}</div><img src="${path.basename(f)}" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 22 + tiles.length * 412, h: 1000 }); await s.goto(Q.BASE + '/runs/ui_samples/hcb.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'hudcrowd_built.png') }); fs.unlinkSync(path.join(out, 'hcb.html'));
  for (const f of tiles) fs.unlinkSync(f[1]);
  await b.close(); console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: fewer bars and numbers in a crowd at every size'); process.exit(bad.length ? 1 : 0); })();
