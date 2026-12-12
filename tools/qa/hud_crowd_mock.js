// tools/qa/hud_crowd_mock.js — Planning chat, 12 Dec (owner, 14:15: "I feel like the HP and damage number are now too much when there are tons
// of zombies in the map"; 14:21, on a mockup: "Ok go for it").
// Mockup only, nothing built. The real level 9 test town, 100 zombies at the north fence, the same fight drawn three ways:
//   A today: every hurt or fighting zombie has a bar, every hit throws its own number;
//   B proposed: (1) a zombie's bar shows only for 2 seconds after it is hit, or while it is the selected fighter's target; boss and Alpha keep theirs;
//               (2) a hit on a zombie shows a number only if the selected fighter dealt it, or it lands on a boss or Alpha; the hit spark stays;
//               (3) hits on the same zombie, or the same piece of wall, within half a second add up into one number;
//               (4) at most 12 hit numbers on screen, the oldest goes first.
//   C proposed, with the fighters' side too: B, and (5) a fighter's bar shows only once they are hurt, under attack or selected (today: every fighter in a fight);
//               (6) the level badge on the bar only for the selected fighter; (7) no crossed-swords bubble over each fighter, only the selected one's tag.
//   Numbers over your own people are left as today in all three.
// B is made by changing the game's text as the page loads (below); js/game.js itself is not touched.
// Both are stepped by the script at one game tick per drawn frame for the last 45 ticks (a number's life), so the numbers live as long as they do on a phone at 60 frames a second.
// Pictures: runs/ui_samples/hudcrowd_a.png, hudcrowd_b.png, hudcrowd_c.png, hudcrowd_sheet.png.   Run: ZH_NOSERVER=1 node tools/qa/hud_crowd_mock.js [a b c]
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const ROOT = path.resolve(__dirname, '../..'), out = path.join(ROOT, 'runs/ui_samples');
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b', 'c'];
const HELP = `
function MOCKSEL(s) { selected = { kind: 'unit', ref: s }; }
function MOCKCAP() { const nums = floats.filter((q) => q.num); if (nums.length > 12) floats.splice(floats.indexOf(nums[0]), 1); }
function MOCKNUM(z, s, dmg) { const big = z.type === 'boss' || z.type === 'alpha', sel = selected && selected.kind === 'unit' && selected.ref === s; if (!big && !sel) return;
  const o = z._nf; if (o && floats.includes(o) && o.a > 25) { o.n += dmg; o.t = '-' + o.n; return; } const f = { w: { ...z.w }, t: '-' + dmg, col: '#ffe06b', a: 55, n: dmg, num: 1 }; z._nf = f; floats.push(f); MOCKCAP(); }
function MOCKWALL(b, f) { const o = b._nf, d = +f.t.slice(1); if (o && floats.includes(o) && o.a > 15) { o.n += d; o.t = '-' + o.n; return; } f.n = d; f.num = 1; b._nf = f; floats.push(f); MOCKCAP(); }
`;
const rep = (t, a, b2) => { if (!t.includes(a)) throw new Error('hud_crowd_mock: the game text changed, not found: ' + a.slice(0, 60)); return t.replace(a, b2); };
function gameText(k) { let t = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
  t = rep(t, 'window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, banner, ui, mobZombie, OPTS, applyLook, saveOpts, isFighter, MOCKSEL, floats, get mockTick() { return tick; },');
  t = rep(t, 'const floats = [];', 'const floats = [];' + HELP);
  t = rep(t, 'Math.min(100, t - last)', 'Math.min(0, t - last)');   // the game's own clock is stopped; the script steps it
  if (k === 'b' || k === 'c') {
    t = rep(t, 'hitSpark(zm, p); if (!engaged(zm) || zm.cut) return;', "if (zm.hitT > 0) zm._lh = tick; hitSpark(zm, p); if (!(zm._lh > tick - 120 || (selected && selected.kind === 'unit' && selected.ref.target === zm)) || zm.cut) return;");
    t = rep(t, "floats.push({ w: { ...z.w }, t: '-' + dmg, col: '#ffe06b', a: 55 });", 'MOCKNUM(z, s, dmg);');
    t = rep(t, "floats.push({ w: { x: b.x + b.w / 2 + (rnd() - .5) * .6, y: b.y + b.h / 2 }, t: '-' + Math.round(dmg), col: '#ffb27a', a: 45 });", "MOCKWALL(b, { w: { x: b.x + b.w / 2, y: b.y + b.h / 2 }, t: '-' + Math.round(dmg), col: '#ffb27a', a: 45 });"); }
  if (k === 'c') {   // the fighters' side
    t = rep(t, "if (!S.cut && (fighting || s.hp < s.max * .7 || selU", "if (!S.cut && ((fighting && (s.hp < s.max || hit0)) || s.hp < s.max * .7 || selU");
    t = rep(t, "{ lv: s.l || 1 }) - 3 * u; } }", "{ lv: selU ? s.l || 1 : 0 }) - 3 * u; } }");
    t = rep(t, "else if (ic && s.mode !== 'down' && !((s.emo || s.bark)))", "else if (ic && s.mode !== 'down' && !(ic === '⚔️' && !selU) && !((s.emo || s.bark)))"); }
  return t; }
(async () => { const b = await Q.launch(); const info = {};
  for (const k of want) { const p = await Q.page(b, { w: 390, h: 844 }); const txt = gameText(k); await p.route(/js\/game\.js/, (r) => r.fulfill({ body: txt, contentType: 'application/javascript' }));
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }).catch(async () => { console.log('no #tTT', await p.evaluate(() => document.body.innerText.slice(0, 300)), p.errs); });
    await p.evaluate(() => { for (const q of Object.keys(localStorage)) if (q.startsWith('zombieHavenR1_s3')) localStorage.removeItem(q); });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
    await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.hour = 21; S.z.length = 0;
      const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, top = Z.y0; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); F.forEach((q, i) => { q.w = { x: cx - 4 + (i % 8) * 1.1, y: top + 1.6 + Math.floor(i / 8) }; q.hp = q.max; });
      const per = 10, sp = .5; for (let i = 0; i < 100; i++) { const r = Math.floor(i / per), c = i % per; const z = ZH.mobZombie([cx, top - 2]); z.w.x = cx + (c - (per - 1) / 2) * sp + (rnd() - .5) * .35; z.w.y = top - .6 - r * sp - rnd() * .3; z.mode = 'walk'; z.stateTicks = 0; }
      if (F[3] || F[0]) ZH.MOCKSEL(F[3] || F[0]); ZH.cam.z = 1.05; ZH.centerOn(cx, top - .6); ZH.ui(); window.__f = F.length; });
    // run the fight fast and undrawn until it is well under way, then clear the numbers and play 120 ticks at one tick per drawn frame
    const stat = () => p.evaluate(() => { const S = ZH.S; return { fl: ZH.floats.length, nums: ZH.floats.filter((f) => /^[-+]\d+$/.test(f.t)).length, hurt: S.z.filter((z) => z.hp > 0 && z.hp < z.max).length, alive: S.z.filter((z) => z.hp > 0).length }; });
    for (let i = 0; i < 40; i++) { await p.evaluate(() => ZH.step(30)); const st = await stat(); if (i % 5 === 0) console.log(k, 'fast', i * 30, JSON.stringify(st)); if (st.hurt >= 14 || st.alive < 88) break; }
    // 75 more ticks undrawn, noting when each zombie was last hit (for B's 2-second rule), then 45 ticks drawn one by one
    await Q.clearCards(p); await p.evaluate(() => { for (let i = 0; i < 75; i++) { ZH.step(1); const t = ZH.mockTick; ZH.S.z.forEach((z) => { if (z.hitT > 0) { z._lh = t; z.hitT = 0; } }); } ZH.floats.length = 0; });
    const t0 = Date.now(); for (let i = 0; i < 45; i++) await p.evaluate(() => new Promise((res) => { ZH.step(1); requestAnimationFrame(() => requestAnimationFrame(res)); }));
    await Q.clearCards(p); await p.evaluate(() => { const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE; ZH.centerOn((Z.x0 + Z.x1) / 2, Z.y0 - .6); const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; });
    for (let i = 0; i < 3; i++) await p.evaluate(() => new Promise((res) => { ZH.step(1); requestAnimationFrame(() => requestAnimationFrame(res)); }));
    info[k] = await stat(); info[k].secs = Math.round((Date.now() - t0) / 1000); await p.screenshot({ path: path.join(out, `hudcrowd_${k}.png`), timeout: 200000 });
    if (p.errs && p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await p.close(); console.log('shot', k, JSON.stringify(info[k])); }
  const cap = { a: 'A · today', b: 'B · zombie side (1 to 4)', c: 'C · B and the fighters\' side (5 to 7)' };
  fs.writeFileSync(path.join(out, 'hc.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(3,390px);gap:22px;padding:22px">${Object.keys(cap).filter((k) => fs.existsSync(path.join(out, `hudcrowd_${k}.png`))).map((k) => `<div><div style="font-size:17px;margin:0 0 8px">${cap[k]}</div><img src="hudcrowd_${k}.png" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 1258, h: 930 }); await s.goto(Q.BASE + '/runs/ui_samples/hc.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'hudcrowd_sheet.png') }); fs.unlinkSync(path.join(out, 'hc.html'));
  await b.close(); console.log('hud_crowd_mock: done', JSON.stringify(info)); })();
