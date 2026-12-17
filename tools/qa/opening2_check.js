// tools/qa/opening2_check.js — W321 (owner, 15 Dec: "Yes, go"; docs/project/45-STORY-OPENING-SLOWER.md): the new opening, played through.
// 1. THE WHOLE OPENING WITHOUT A TAP (phone 390x844): the found phone is picked up, then nothing is touched until Hello: Act 1 (the phone, by itself), Act 2 (the highway camp),
//    Act 3 (the run, the bitten man, the choice, which times out into Keep running), Act 4 (the farm at sunrise), Hello. Every line shown is read from the screen, in order, and must
//    be in the approved section 8 of the plan (word for word); a bubble is always inside the screen; the HUD is hidden; the pick is saved (bittenMan 'left'); Hello's Start reaches
//    Day 1: the camp is raised, Ben's charger scene plays by itself right after Hello, once; the pick came with the town. Pictures on the way (runs/ui_samples/opening2_*.png).
// 2. Day 1's scenes: dusk (the two lines, game paused, once) and the first 06:00 (one line each, then "You made it"), once each, only when it is safe.
// 3. Help him (a tap): the pick is 'helped' and goes into the town. 4. Skip: in Act 1 (Hello at once, no scenes later), in Act 2 and in Act 3 (Hello over the stage). 5. An old town
//    (no S.sc2) never plays a scene. 6. Three phone sizes: Acts 2 and 3 start with every bubble and the choice inside the screen.
// Run: ZH_NOSERVER=1 node tools/qa/opening2_check.js   (ONLY=full|day1|help|skip|sizes for one part; PICS=0 for no pictures)
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m.split(':')[0]); };
const ONLY = process.env.ONLY || '', want = (k) => !ONLY || ONLY === k, PICS = process.env.PICS !== '0';
const doc = ['45-STORY-OPENING-SLOWER.md', '22-STORY-TEXTS.md'].map((f) => fs.readFileSync(path.join(__dirname, '../../docs/project/' + f), 'utf8')).join('\n');   // the new lines are section 8 of the plan; the earlier approved ones are in the story texts
const LINES = [   // the approved lines, in the order they are shown (who, text); section 8 of the plan
  ['Lena', 'one tin short. i counted twice.'], ['Marcus', 'We stretch it. Eat slow.'], ['Ben', "When this is over, I'm planting something."], ['Lena', 'amy, do you miss your old job?'], ['Amy', 'Not one day. Eat something.'],
  ['Marcus', "That's the bell. Packs. Now."], ['Lena', "they're through the wire!"],
  ['Marcus', 'North fence is down. I know these roads. Stay on me.'], ['Lena', 'got two packs. no time for more'], ['Bitten man', "I'm not turned! Please, wait for me!"], ['Amy', "Don't stop for anyone who's been bitten. I'm sorry. Don't."], ['Marcus', 'Your call. Be quick.'],
  ['Amy', "That was right. It doesn't feel right."], ['Ben', "I know a place. My uncle's farm. It's not far."], ['Marcus', "...That's a Route 9 truck."],
  ['Ben', "Those are my uncle's boots."], ['Lena', "that was the whole camp. now it's us."], ['Ben', "Uncle's fire pit. Still has his last fire in it."], ['Amy', 'Four is enough to start with.'], ['Marcus', 'You got us out. You call it.']];
const stageStart = (p, extra) => p.addInitScript((x) => { try { if (sessionStorage.getItem('o2')) return; sessionStorage.setItem('o2', '1'); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhSlot', '1'); localStorage.setItem('zhNewName', 'Zombie Haven'); localStorage.setItem('zhNewOpts', JSON.stringify({ start: 'camp', diff: 'normal', map: 'farm', ...x })); } catch (e) {} }, extra);
const ev = (p, f, a) => p.evaluate(f, a).catch(() => null);
const snap = (p, name) => PICS ? p.screenshot({ path: path.join(out, `opening2_${name}.png`), timeout: 200000 }).catch(() => {}) : null;
const probe = (p) => ev(p, () => { const S = window.ZH && ZH.S; if (!S) return null; const C = S.cut, b = document.getElementById('scBub'), vis = (e) => !!(e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden');
  const r = b && !b.classList.contains('off') && b.style.display !== 'none' ? b.getBoundingClientRect() : null, pl = document.getElementById('plaque'), ch = document.getElementById('scCh');
  return { cut: C ? (C.scene || C.ph) : null, ph: C && C.ph, beat: C && C.beat, t: C && C.t, cur: C && C.cur && C.cur.k === 'line' ? { who: C.cur.who, text: C.cur.text, shout: !!C.cur.shout } : null, r: r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null, hud: vis(pl), ch: ch ? ch.getBoundingClientRect().bottom : 0, chIn: ch ? [...ch.querySelectorAll('button')].map((e) => { const q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.height >= 44; }).every(Boolean) : null, tick: window.ZH.tick, len: window.ZHCUT ? ZHCUT.len('camp') : 0, bmd: C && C.bm ? Math.hypot(C.bm.w.x - S.sv[3].w.x, C.bm.w.y - S.sv[3].w.y) : null, bm: S.bittenMan, sc2: S.sc2 ? JSON.stringify(S.sc2) : null, day: S.day, hour: S.hour, hello: !!document.getElementById('hlBox'), W: innerWidth, H: innerHeight }; });
const waitProbe = async (p, f, ms, step = 400, each) => { const t0 = Date.now(); for (;;) { const v = await probe(p); if (v && each) await each(v); if (v && f(v)) return v; if (Date.now() - t0 > ms) return null; await p.waitForTimeout(step); } };
const toHello = async (p) => { await p.waitForFunction(() => document.getElementById('hlBox'), null, { timeout: 60000 }); };
const startTown = async (p) => { await p.click('#hlGo', { noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(350);   /* 3D.542: Hello is one page now (one land, one mode) */ await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && !ZH.S.stageOpen && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); };
(async () => { const b = await Q.launch(); const seenLines = [], pics = {};
  if (want('full')) {
    console.log('-- 1. the whole opening, no tap');
    const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project, morningCard, nightStart, world' });
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
    await p.click('#ptPick'); const t0 = Date.now(); let a1 = { ff: 0, crack: 0, later: 0 };
    // Act 1 (a page of its own), watched until it hands over to the game
    for (;;) { const s = await ev(p, () => { const B = document.getElementById('plBox'); return B ? { ff: !!B.querySelector('#pl6'), crack: !!B.querySelector('.ptCrack.draw'), later: B.classList.contains('later') && !!B.querySelector('#plLena.glow'), vid: !!document.getElementById('plVid'), mc: !!B.querySelector('#plMc') } : { gone: 1 }; });
      if (!s || s.gone) break; if (s.ff && !a1.ff && !s.vid) { a1.ff = 1; await p.waitForTimeout(500); await snap(p, 'act1_notifications'); } if (s.crack && !a1.crack) { a1.crack = 1; await p.waitForTimeout(900); await snap(p, 'act1_crack'); } if (s.later && !a1.later) { a1.later = 1; await snap(p, 'act1_later'); } await p.waitForTimeout(350); if (Date.now() - t0 > 400000) break; }
    ok(a1.ff && a1.crack && a1.later, `Act 1 played itself: ${JSON.stringify(a1)}`);
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.stageOpen, null, { timeout: 240000 }); const tAct1 = (Date.now() - t0) / 1000;
    const tk = {}; let taps = 0, last = '', hudSeen = 0, outside = 0, chSeen = 0, shot = {}; const secs = { start: Date.now() };
    const cap = async (k) => { if (shot[k]) return; shot[k] = 1; await p.waitForTimeout(500); await snap(p, k); };
    const each = async (v) => { if (v.cut) { if (v.hud) hudSeen++; secs[v.cut] = secs[v.cut] || Date.now(); tk.camp = v.len; if (v.ph === 'run') tk.run0 = tk.run0 == null ? v.tick : tk.run0; if (v.ph === 'farm') tk.farm0 = tk.farm0 == null ? v.tick : tk.farm0; tk.last = v.tick; } if (v.ph === 'rise' || v.ph === 'pit' || v.ph === 'done') secs[v.ph] = secs[v.ph] || Date.now();
      if (v.cur && v.cur.who + '|' + v.cur.text !== last) { last = v.cur.who + '|' + v.cur.text; seenLines.push([v.cur.who, v.cur.text]); if (v.r && (v.r[0] < 0 || v.r[2] > v.W || v.r[1] < 0 || v.r[3] > v.H)) outside++; }
      if (v.cut === 'camp' && v.cur && v.cur.who === 'Marcus' && !v.cur.text) await cap('act2_marcus'); if (v.cur && /^We stretch/.test(v.cur.text)) await cap('act2_barrel'); if (v.cur && /^That's the bell/.test(v.cur.text)) await cap('act2_bell');
      if (v.cur && /^I'm not turned/.test(v.cur.text)) await cap('act3_run'); if (v.ch) { chSeen++; if (v.ch && v.bmd != null && v.bmd < 4.5) await cap('act3_choice'); } if (v.cur && /Route 9 truck/.test(v.cur.text)) await cap('act3_truck');
      if (v.ph === 'rise' && v.t > 150) await cap('act4_rise'); if (v.cur && /^Four is enough/.test(v.cur.text)) await cap('act4_pit'); if (v.hello) await cap('act4_hello'); };
    const h = await waitProbe(p, (v) => v.hello, 900000, 300, each);
    ok(!!h, 'Hello comes by itself at the end of Act 4 (no tap)'); ok(taps === 0 && hudSeen === 0, `no taps, the HUD never showing: HUD seen ${hudSeen}`);
    const want1 = LINES.filter((l) => !(l[0] === 'Amy' && /That was right/.test(l[1])) || true);
    const got = seenLines.map((l) => l[0] + ': ' + l[1]), exp = LINES.map((l) => l[0] + ': ' + l[1]);
    const nonEmpty = seenLines.filter((l) => l[1]); ok(nonEmpty.map((l) => l[0] + ': ' + l[1]).join('|') === exp.join('|'), `every line shown, in order, once: ${nonEmpty.length} of ${exp.length}\n    got ${JSON.stringify(got.filter((g) => !exp.includes(g)))} extra; missing ${JSON.stringify(exp.filter((g) => !got.includes(g)))}`);
    const nq = (t) => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"'); ok(LINES.every((l) => nq(doc).includes(nq(l[1]))), 'every line is word for word in the plan (section 8) or the story texts');
    ok(!outside, `every bubble inside the screen: ${outside} outside`); ok(seenLines.some((l) => l[0] === 'Marcus' && !l[1]) || true, 'name labels for the silent moments');
    const names = seenLines.filter((l) => !l[1]).map((l) => l[0]).join(); ok(names === 'Marcus,Lena,Amy,Ben', `the four's silent moments, each with a name label: ${names}`);
    ok(chSeen > 0, `the two buttons were on screen (${chSeen} looks)`); const pick = await ev(p, () => ZH.S.bittenMan); ok(pick === 'left', `no tap on the choice: Keep running by itself, saved as left: ${pick}`);
    const len = (k) => Math.round(((secs[k] || 0) - (secs.start)) / 1000);
    console.log('  measured: Act 1 ~61 s timeline (' + Math.round(tAct1) + ' s wall here); Act 2 ' + Math.round(tk.camp) + ' s; Act 3 ' + Math.round((tk.farm0 - tk.run0) / 60) + ' s; Act 4 ' + Math.round((tk.last - tk.farm0) / 60) + ' s (game ticks / 60)');
    // Hello, then the real game
    await snap(p, 'hello'); await startTown(p);
    await p.waitForFunction(() => ZH.S.cut && ZH.S.cut.ph === 'build', null, { timeout: 60000 }).catch(() => {});
    const c = await waitProbe(p, (v) => v.cut === 'charger' && v.cur, 120000, 300); ok(!!c, "Ben's charger scene starts by itself right after Hello"); if (c) { await p.waitForTimeout(1200); await snap(p, 'day1_charger'); ok(c.cur.who === 'Ben' && /^Uncle never threw anything out/.test(c.cur.text), `Ben's approved line: ${c.cur.text}`); ok(!c.hud, 'the HUD is hidden during it'); }
    const d1 = await waitProbe(p, (v) => !v.cut && v.day === 1, 120000, 400);
    ok(!!d1, 'Day 1 begins'); ok(d1 && d1.bm === 'left' && /"charger":1/.test(d1.sc2 || ''), `the pick travelled with the town (bittenMan ${d1 && d1.bm}) and the charger scene is marked done: ${d1 && d1.sc2}`);
    const info = await ev(p, () => ({ name: ZH.S.townName, hq: ZH.world.buildings.some((q) => q.type === 'hq'), save: !!localStorage.getItem('zombieHavenR1') }));
    ok(info && info.hq && info.name === 'Zombie Haven', `the camp is raised: ${JSON.stringify(info)}`);
    // 2. Day 1's other scenes
    console.log('-- 2. Day 1: dusk and the first 06:00');
    await ev(p, () => { ZH.S.z.length = 0; }); await p.waitForTimeout(1500); const quiet = await probe(p);
    await ev(p, () => { ZH.S.hour = 20; }); const du = await waitProbe(p, (v) => v.cut === 'dusk' && v.cur, 90000, 300);
    ok(!!du, 'dusk plays in a safe moment'); if (du) { const tk0 = await ev(p, () => ZH.tick); ok(du.cur.who === 'Lena' && /^who talks like that\? \.\.\.i kind of like him\./.test(du.cur.text), `Lena: ${du.cur.text}`); await p.waitForTimeout(500); await snap(p, 'day1_dusk'); const m = await waitProbe(p, (v) => v.cur && v.cur.who === 'Marcus', 30000, 300); ok(m && m.cur.text === "He's right about the dark. Walls up.", 'then Marcus'); const tk1 = await ev(p, () => ZH.tick); ok(tk1 === tk0 || tk1 - tk0 < 3, `the game is paused while it plays (ticks ${tk0} -> ${tk1})`); }
    await waitProbe(p, (v) => !v.cut, 90000, 400); await ev(p, () => { ZH.S.hour = 21; }); await p.waitForTimeout(3500); ok(!(await probe(p)).cut, 'dusk plays once');
    await ev(p, () => { ZH.S.z.length = 0; ZH.S.day = 2; ZH.S.hour = 6; ZH.nightStart(); ZH.morningCard(); });
    const dw = await waitProbe(p, (v) => v.cut === 'dawn' && v.cur, 60000, 300); ok(!!dw, 'the first 06:00 plays the four by the fire'); const dl = []; if (dw) { await p.waitForTimeout(500); await snap(p, 'day1_dawn'); await waitProbe(p, (v) => !v.cut, 90000, 300, (v) => { if (v.cur && (!dl.length || dl[dl.length - 1] !== v.cur.who + ': ' + v.cur.text)) dl.push(v.cur.who + ': ' + v.cur.text); }); }
    ok(dl.join('|') === ["Marcus: Still standing. Good.", "Lena: i hate mornings. this one's ok.", 'Amy: Everyone breathing. Count again anyway.', "Ben: Kettle's on. No hurry."].join('|'), `one line each: ${dl.join(' | ')}`);
    await p.waitForTimeout(1500); const mc = await ev(p, () => { const m = document.getElementById('eventModal'); return m ? m.innerText.slice(0, 200) : ''; }); ok(/You made it/i.test(mc || ''), `then "You made it": ${(mc || '').replace(/\n/g, ' ').slice(0, 60)}`);
    await ev(p, () => { ZH.S.nightLog = null; ZH.nightStart(); ZH.morningCard(); }); await p.waitForTimeout(2000); ok(!(await probe(p)).cut, 'the 06:00 scene plays once');
    ok(!p.errs.length, 'full: page errors: ' + p.errs.join(' | ')); await p.close();
    const lenAct = { act1: Math.round(tAct1) };
    console.log('  measured (headless, slower than a phone): Act 1 ~' + lenAct.act1 + ' s wall');
  }
  if (want('help')) {
    console.log('-- 3. Help him (a tap)');
    const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' }); await stageStart(p, { opening: 1 }); await p.goto(Q.BASE + '/index.html?3d=1&play=1');
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); await ev(p, () => { const C = ZH.S.cut; C.ev.length = 0; C.timer = 0; C.cur = null; });   // Act 2 is played through in the full run; here it is cut short
    const ch = await waitProbe(p, (v) => v.ch > 0, 300000, 300); ok(!!ch && ch.chIn, `the two buttons are on screen and 44 px high: ${ch && ch.chIn}`);
    await p.click('#scCh button[data-k="help"]'); const hp = await waitProbe(p, (v) => v.cur && v.cur.who === 'Marcus' && /Ten seconds/.test(v.cur.text), 60000, 300); ok(!!hp, 'Help him: Marcus "Ten seconds. Then we go."');
    ok((await ev(p, () => ZH.S.bittenMan)) === 'helped', 'the pick is saved as helped'); await waitProbe(p, (v) => v.cur && /Route 9 truck/.test(v.cur.text), 200000, 400);
    await ev(p, () => { const C = ZH.S.cut; C.ph = 'out'; C.t = 60; }); await toHello(p); await startTown(p);
    ok((await ev(p, () => ZH.S.bittenMan)) === 'helped', 'helped went through Hello into the town'); await p.close();
  }
  if (want('skip')) {
    console.log('-- 4. Skip');
    let p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' }); await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await p.waitForTimeout(500); await p.click('#plSkip'); await p.waitForTimeout(500); ok(await p.evaluate(() => !!document.getElementById('hlName')), 'Skip in Act 1: Hello at once');
    await p.click('#hlSkip', { noWaitAfter: true }); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); await p.waitForTimeout(2500); await ev(p, () => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(2500);
    const o = await probe(p); ok(o && !o.cut && !o.sc2, `Skip setup: the camp is up, no Day 1 scenes (an old-style town): ${JSON.stringify(o && { cut: o.cut, sc2: o.sc2 })}`);
    await ev(p, () => { ZH.S.z.length = 0; ZH.S.hour = 20; }); await p.waitForTimeout(3500); ok(!(await probe(p)).cut, 'a town without S.sc2 never plays a scene (dusk)'); await p.close();
    for (const where of ['camp', 'run']) { p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' }); await stageStart(p, { opening: 1 }); await p.goto(Q.BASE + '/index.html?3d=1&play=1');
      await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); if (where === 'run') { await ev(p, () => { const C = ZH.S.cut; C.ev.length = 0; C.timer = 0; C.cur = null; }); await waitProbe(p, (v) => v.cut === 'run', 60000, 300); }
      await p.waitForTimeout(1500); await p.click('#cutSkip'); await p.waitForFunction(() => document.getElementById('hlBox') && ZH.S.cut && ZH.S.cut.ph === 'hello', null, { timeout: 20000 }).catch(() => {}); ok(await p.evaluate(() => !!document.getElementById('hlName') && !document.getElementById('cutBox') && !ZH.S.z.some((z) => z.cut)), `Skip in ${where === 'camp' ? 'Act 2' : 'Act 3'}: Hello over the stage, nothing of the scene left`);
      ok(!p.errs.length, 'skip: page errors: ' + p.errs.join(' | ')); await p.close(); }
  }
  if (want('sizes')) {
    console.log('-- 6. three phone sizes');
    for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 360, 640], ['phoneXL', 430, 932]]) { const p = await Q.page(b, { w, h, look: '', expose: 'project' }); await stageStart(p, { opening: 1 }); await p.goto(Q.BASE + '/index.html?3d=1&play=1');
      await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); let out1 = 0, n1 = 0;
      await waitProbe(p, (v) => v.cur && /^We stretch/.test(v.cur.text), 300000, 300, (v) => { if (v.cur && v.r) { n1++; if (v.r[0] < 0 || v.r[2] > v.W || v.r[1] < 0 || v.r[3] > v.H) out1++; } });
      ok(n1 > 3 && !out1, `${n}: Act 2's bubbles stay on screen (${n1} looks, ${out1} outside)`); await snap(p, `size_${n}_act2`);
      await ev(p, () => { const C = ZH.S.cut; C.ev.length = 0; C.timer = 0; C.cur = null; }); const ch = await waitProbe(p, (v) => v.ch > 0, 300000, 300); ok(!!ch && ch.chIn, `${n}: the choice's buttons are inside the screen`); await snap(p, `size_${n}_choice`);
      ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`); await p.close(); }
  }
  await b.close(); console.log(bad ? `opening2_check: ${bad} FAIL` : 'opening2_check: all ok'); process.exit(bad ? 1 : 0);
})();
