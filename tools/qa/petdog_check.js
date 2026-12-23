// tools/qa/petdog_check.js — the 3D pet dog (owner, 20 Dec: "Can you make a dog pet in tripo also. We should replace the pixel one in the game").
// The level 9 test town, the real game and renderer, on three phone sizes (360x740, 390x844, 430x932):
//  1. a survivor given a dog gets the 3D dog (assets/characters/ai3d_v2/pet_dog.glb) and the pixel dog is no longer drawn for them;
//  2. the dog walks or gallops while its owner moves and stands (idle, now and then the sniff and shake) while they stand;
//  3. a cat stays the pixel cat; a dog whose owner goes inside a building is hidden with them.
// Pictures runs/ui_samples/petdog_<w>.png and, at 390 wide, petdog_before.png (the pixel dog, the 3D one hidden). ZH_NOSERVER=1 to serve
// itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path'), fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples'); fs.mkdirSync(out, { recursive: true });
// 21 Dec: the 3D cat too (owner: "do a cat 3D and model too"): the same owner walks and runs with a dog, then with a cat (pictures petcat_*).
const SIZES = [[360, 740], [390, 844], [430, 932]];
// any card on screen holds the town still (the sim speed drops to 0), so the dog's owner can't walk: close them all, live cards too
const cards = (p) => p.evaluate(() => { for (let k = 0; k < 6; k++) { const bs = [...document.querySelectorAll('#eventModal button')].filter((b) => b.offsetParent && !b.disabled); if (!bs.length) break; (bs.find((b) => /refuse|decline|got it|ok|later|no more|close/i.test(b.textContent + ' ' + (b.getAttribute('aria-label') || ''))) || bs[bs.length - 1]).click(); } });
(async () => { const b = await Q.launch(); const bad = [], res = {};
  for (const [w, h] of SIZES) {
    const p = await Q.page(b, { w, h, expose: 'OPTS, applyLook, saveOpts, insideBuilding, petPos, Wd' }); const r = res[w] = {};
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
    r.set = await p.evaluate(() => { const S = ZH.S; S.hour = 12; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.z.length = 0;
      const out = S.sv.filter((q) => q.hp > 0 && q.mode !== 'away' && !ZH.insideBuilding(q)); const d = out[0], c = out[1]; if (!d || !c) return null;
      for (const q of S.sv) if (q.pet) q.pet = null; d.pet = { kind: 'dog', name: 'Rex' }; c.pet = { kind: 'cat', name: 'Miso' };
      const B = ZH.world.buildings, clear = (x, y) => B.every((b) => x < b.x - 3 || x > b.x + b.w + 2 || y < b.y - 3 || y > b.y + b.h + 2); let spot = null;
      for (let r = 0; r < 30 && !spot; r++) for (let a = 0; a < 16 && !spot; a++) { const x = Math.round(d.w.x + r * Math.cos(a * .39)), y = Math.round(d.w.y + r * Math.sin(a * .39)); if (x > 3 && y > 3 && x < 60 && y < 60 && clear(x, y) && clear(x + 4, y)) spot = { x: x + .5, y: y + .5 }; }
      spot = spot || { ...d.w }; window.__spot = spot; d.mode = 'idle'; d.path = null; d.w = { ...spot }; d.__hold = { ...spot };
      window.__holdT = setInterval(() => { d.w.x = d.__hold.x; d.w.y = d.__hold.y; d.moving = false; }, 16);
      try { ZH.cam.z = 4; ZH.centerOn(spot.x + .2, spot.y); } catch (e) {} window.__dogOwner = d; window.__catOwner = c; ZH.ui(); return { dog: d.name, cat: c.name, spot }; });
    if (!r.set) { bad.push(w + ': no two survivors outdoors to give the pets to'); await p.close(); continue; }
    for (const kind of ['dog', 'cat']) {
    await p.evaluate((k) => { const d = window.__dogOwner; d.pet = { kind: k, name: k === 'dog' ? 'Rex' : 'Socks' }; d.__hold = { ...window.__spot }; }, kind);
      await p.waitForFunction((k) => { const a = ZH3D.petActor(window.__dogOwner); return a && a.kind === k; }, kind, { timeout: 60000 }).catch(() => {});
      const follow = () => p.evaluate(() => { const d = window.__dogOwner; try { ZH.centerOn(d.w.x + .2, d.w.y); } catch (e) {} });
      const clips = new Set(), K = kind, tag = 'pet' + kind, look = async () => { await cards(p); await follow(); const a = await p.evaluate(() => { const a = ZH3D.petActor(window.__dogOwner); return a ? { c: a.name, mov: a.isMov() } : null; }); if (a) clips.add(a.c); return a; };
      // walk: the owner strolls 4 tiles at about 1.2 tiles a second, then runs back at about 4 tiles a second
      for (const [v, dir] of [[.2, 1], [.7, 1], [1.6, -1]]) {   // 23 Dec: a stroll (the walk), an ordinary walk (the dog trots), a run (the gallop); a survivor walks about .7 tiles a second
        await p.evaluate(([v, dir]) => { const d = window.__dogOwner, t0 = performance.now(), x0 = d.__hold.x; window.__moveT = setInterval(() => { const k = Math.min(4, (performance.now() - t0) / 1000 * v); d.__hold.x = x0 + dir * k; }, 16); }, [v, dir]);
        for (let i = 0; i < (v < .5 ? 14 : v < 1 ? 12 : 7); i++) { await p.waitForTimeout(250); await look(); if (v > .5 && v < 1 && i === 8) await cards(p), await p.screenshot({ path: path.join(out, `${tag}_walk_${w}.png`) }); }
        await p.evaluate(() => clearInterval(window.__moveT)); }
      r[K] = { clips: [...clips] }; r.clips = r[K].clips; r.shown = await p.evaluate(() => ({ dog: ZH3D.petShown(window.__dogOwner), cat: ZH3D.petShown(window.__catOwner), pets: ZH3D.petActor(window.__dogOwner) ? 1 : 0 }));
      if (!r.shown.dog && !(await p.evaluate(() => ZH.insideBuilding(window.__dogOwner)))) bad.push(w + ': the dog owner is outside but no 3D dog is shown');
      if (!r.shown.cat) bad.push(w + ': the second survivor\'s cat is not shown in 3D');
      if (!r.clips.includes('walk')) bad.push(w + ': the 3D ' + K + ' did not walk with its owner: ' + r.clips);
      if (K === 'dog' && !r.clips.includes('trot')) bad.push(w + ': the 3D dog did not trot beside its walking owner: ' + r.clips);
      if (!r.clips.includes('run')) bad.push(w + ': the 3D ' + K + ' did not run when its owner ran: ' + r.clips);
      // still: stop the owner, the dog settles to idle
      // the pet trails its owner and may still be catching up when they stop (slow frames in the test browser): give it up to 12 s to settle
      await p.waitForFunction(() => { const a = ZH3D.petActor(window.__dogOwner); return a && /^(idle|shake)$/.test(a.name); }, null, { timeout: 12000, polling: 250 }).catch(() => {}); await follow(); await p.waitForTimeout(400);
      r[K].still = r.still = await p.evaluate(() => { const a = ZH3D.petActor(window.__dogOwner); return a ? a.name : null; });
      if (r.still && !/^(idle|shake)$/.test(r.still)) bad.push(w + ': with its owner standing still the dog should stand (idle or shake), got ' + r.still);
      await cards(p); await follow(); await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, `${tag}_${w}.png`) });
      if (w === 390) { await p.evaluate(() => { const a = ZH3D.petActor(window.__dogOwner); if (a) a.show(false); const f = ZH3D.petShown; ZH3D.petShown = () => false; window.__restore = f; }); await p.waitForTimeout(800); await cards(p); await p.screenshot({ path: path.join(out, tag + '_before.png') }); await p.evaluate(() => { ZH3D.petShown = window.__restore; const a = ZH3D.petActor(window.__dogOwner); if (a) a.show(true); }); }
    }
    // inside: hidden
    r.inside = await p.evaluate(async () => { clearInterval(window.__holdT); const d = window.__dogOwner; let got = null;
      for (const bd of ZH.world.buildings) { const dp = ZH.Wd.doorPoint(bd); d.mode = 'hiding'; d.hideAt = bd; d.w = { x: dp.x, y: dp.y }; if (ZH.insideBuilding(d)) { got = bd; break; } }
      if (!got) return 'no building'; d.__hold = { ...d.w }; window.__holdT = setInterval(() => { d.w.x = d.__hold.x; d.w.y = d.__hold.y; d.mode = 'hiding'; d.hideAt = got; }, 16);
      for (let t = 0; t < 30 && ZH3D.petShown(d); t++) await new Promise((r) => setTimeout(r, 200)); return { inside: ZH.insideBuilding(d) ? 1 : 0, shown: ZH3D.petShown(d) ? 1 : 0, b: got.type }; });
    if (!r.inside || !r.inside.inside) bad.push(w + ': could not put the dog owner inside a building to test hiding: ' + JSON.stringify(r.inside));
    if (r.inside && r.inside.inside && r.inside.shown) bad.push(w + ': a dog whose owner is inside should be hidden');
    /* owner, 23 Dec: "Yes to pet eating ration": each pet, with an owner or waiting for one, eats half a ration (a quarter food, a quarter water) */
    r.ration = await p.evaluate(() => { const S = ZH.S, d = window.__dogOwner, keep = [S.pets, S.sv.map((q) => q.pet)]; S.pets = []; S.sv.forEach((q) => { q.pet = null; });
      const a = ZH.rationNeed(); d.pet = { kind: 'dog', name: 'Rex' }; S.pets = [{ kind: 'cat', name: 'Socks' }]; const b = ZH.rationNeed(), n = ZH.petCount();
      S.pets = keep[0]; S.sv.forEach((q, i) => { q.pet = keep[1][i]; }); return { n, food: +(b.f - a.f).toFixed(3), water: +(b.w - a.w).toFixed(3), tin: +(a.f / a.w).toFixed(3) }; });
    if (r.ration.n !== 2 || Math.abs(r.ration.water - .5) > .001 || Math.abs(r.ration.food - .5 * r.ration.tin) > .001) bad.push(w + ': two pets should add half a ration each day: ' + JSON.stringify(r.ration));
    await p.evaluate(() => clearInterval(window.__holdT)); await p.close();
  }
  console.log(JSON.stringify(res)); console.log(bad.length ? 'FAILED\n - ' + bad.join('\n - ') : 'petdog_check ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
