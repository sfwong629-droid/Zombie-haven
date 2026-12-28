// tools/qa/sh_knockout_check.js [PICDIR] — overnight 20 Dec (owner, 19 Dec: "knockout first"; what it costs: "both"). The knockout, Stronghold test only.
// 1. Stronghold test, practice: the whole squad goes down; the black "Everything went black..." card, then a PRACTICE: KNOCKED OUT card naming who
//    brought them home (a friendly faction's patrol here) and what each would lose; the town is unchanged.
// 2. Stronghold test, a real run from a new town (3 people, two wearing gear): kill a few, carry loot, then everyone to 0 hp with one the last to fall.
//    Nobody dies, everyone home on 20%, one worn non-weapon piece each gone (weapons kept), carried loot dropped, the memory kept, the place locked
//    until the next day (and open again the day after).
// 3. The real game (no ZH_SHLAB): a wipe still gives BACK HOME with today's rules (shTryDay, no knockout, gear kept); practice still PRACTICE OVER.
// Pictures (phone): PICDIR/knockout-fade.png, knockout-card.png, knockout-practice-card.png. Exit 0 ok, 1 a check failed.
const Q = require('./sh_lib'); const path = require('path'), fs = require('fs');
const PIC = process.argv[2] || '/mnt/project-files/pictures/strongholds/overnight/';
(async () => { const b = await Q.launch(); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const modal = (p) => p.evaluate(() => { const m = document.getElementById('eventModal'); return m ? m.innerText : ''; });
  const shot = async (p, f) => { try { fs.mkdirSync(PIC, { recursive: true }); await Q.shot(p, path.join(PIC, f)); } catch (e) { console.log('picture failed', f, e.message); } };
  // 1 + 2: the Stronghold test
  const p = await Q.open(b, { w: 390, h: 844 }); await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p);
  await p.evaluate(() => { const S = ZH.S; S.shCoached = true; S.introOff = true; S.fac = S.fac || {}; S.fac.green = { ...(S.fac.green || {}), met: true, ally: true, att: 70 }; }); await Q.clearCards(p);
  const before = await p.evaluate(() => JSON.stringify({ sv: ZH.S.sv.map((q) => [q.id, q.hp, q.eq]), mat: ZH.S.mat, mem: ZH.S.shMem || null, ko: ZH.S.shKO || null }));
  let r = await Q.practice(p, 'clinic', 6, 4, false, { auto: false }); ok(r.ok, 'practice did not start ' + r.why);
  await p.waitForTimeout(1500); await Q.clearCards(p); await p.waitForTimeout(500); await Q.clearCards(p);
  await p.evaluate(() => { const H = ZH.S.sh; H.units[0].eq.armor = 'kevlar'; H.loot = { mat: 4 }; for (const u of H.units) u.hp = 0; ZH.step(3); });
  await p.waitForTimeout(900); const f1 = await p.evaluate(() => { const e = document.getElementById('shKO'); return e ? e.innerText : ''; });
  ok(/Everything went black/.test(f1) && /PRACTICE/.test(f1), 'practice: no black knockout card: ' + f1);
  await p.waitForTimeout(3200); const c1 = await modal(p); console.log('practice card:', c1.replace(/\n+/g, ' | '));
  ok(/PRACTICE: KNOCKED OUT/.test(c1) && /Nothing was lost/.test(c1), 'practice: no PRACTICE: KNOCKED OUT card');
  ok(/Greenwater Commune patrol/.test(c1), 'practice: a friendly faction should have carried them home');
  ok(/Would lose/.test(c1) && /Kevlar/i.test(c1) && /nothing worn/.test(c1), 'practice: the card does not name what each would lose');
  await shot(p, 'knockout-practice-card.png');
  const after = await p.evaluate(() => JSON.stringify({ sv: ZH.S.sv.map((q) => [q.id, q.hp, q.eq]), mat: ZH.S.mat, mem: ZH.S.shMem || null, ko: ZH.S.shKO || null }));
  ok(before === after, 'practice: the town changed'); await Q.clearCards(p);
  await p.evaluate(() => { ZH.S.fac.green.ally = false; ZH.S.fac.green.att = 10; });   /* no friendly faction for the real run: the last one standing */
  // 2: a real run
  r = await p.evaluate(() => { document.getElementById('infoPanel').classList.remove('show');   /* the practice page is open again after a practice run, and the card waits for it */ const S = ZH.S; S.lvl = 12; S.food = 99; S.water = 99; S.shTryDay = {}; const sq = S.sv.slice(0, 3); sq[0].eq = { ...sq[0].eq, weapon: sq[0].eq.weapon || 'machete', armor: 'kevlar', head: 'swathelm', acc: null }; sq[1].eq = { ...sq[1].eq, armor: null, head: null, acc: 'gloves' }; sq[2].eq = { ...sq[2].eq, armor: null, head: null, acc: null };
    for (const q of sq) { q.max = q.hp = 400; } return ZH.startStronghold('clinic', sq.map((q) => q.id), { quiet: true, auto: false }); });
  ok(r.ok, 'the real Clinic did not start ' + r.why);
  await p.waitForTimeout(1500); await Q.clearCards(p); await p.waitForTimeout(500); await Q.clearCards(p);
  const pre = await p.evaluate(() => { const S = ZH.S, H = S.sh; const kill = H.zs.filter((z) => !z.boss).slice(0, 4); for (const z of kill) z.hp = 0; H.loot = { mat: 6, meds: 3 }; H.items = ['katana']; ZH.step(5);
    const u = H.units, eq = u.map((q) => ({ ...q.eq })); u[1].hp = 0; u[2].hp = 0; ZH.step(2); u[1].downT = 10; u[2].downT = 20; u[0].downT = null;
    return { mat: S.mat, meds: S.meds, ids: u.map((q) => q.id), names: u.map((q) => q.name), eq, nsv: S.sv.length, day: S.day, stash: JSON.stringify(S.stash || S.inv || null) }; });
  await p.evaluate(() => { const H = ZH.S.sh; H.t = Math.max(H.t, 3000); H.units[0].hp = 0; ZH.step(3); });
  await p.waitForTimeout(1000); await shot(p, 'knockout-fade.png');
  const f2 = await p.evaluate(() => { const e = document.getElementById('shKO'); return e ? e.innerText : ''; }); ok(/Everything went black/.test(f2) && !/PRACTICE/.test(f2), 'real: no black knockout card: ' + f2);
  await p.waitForTimeout(3200); const c2 = await modal(p); console.log('real card:', c2.replace(/\n+/g, ' | ')); await shot(p, 'knockout-card.png');
  ok(/KNOCKED OUT/.test(c2) && !/PRACTICE/.test(c2), 'real: no KNOCKED OUT card');
  ok(new RegExp(pre.names[0] + ' was the last one standing').test(c2), 'real: the last one standing was not named');
  const post = await p.evaluate((pre) => { const S = ZH.S; const back = pre.ids.map((id) => S.sv.find((q) => q.id === id)); const eq = back.map((q) => q && { ...q.eq });
    return { all: back.every(Boolean), hp: back.map((q) => q && q.hp / q.max), eq, mat: S.mat, meds: S.meds, nsv: S.sv.length, fallen: (S.fallen || []).length, ko: (S.shKO || {}).clinic, mem: S.shMem && S.shMem.clinic && S.shMem.clinic.dead.length, lock: ZH.expLocked('clinic'), stash: JSON.stringify(S.stash || S.inv || null) }; }, pre);
  console.log('real:', JSON.stringify({ pre: { eq: pre.eq }, post }));
  ok(post.all && post.nsv === pre.nsv + 3 && post.fallen === 0, 'real: someone did not come home');
  ok(post.hp.every((f) => Math.abs(f - .2) < .02), 'real: not everyone on 20% health ' + post.hp);
  const worn = (e) => ['armor', 'head', 'acc'].filter((k) => e[k]).length;
  ok(pre.eq.every((e, i) => worn(post.eq[i]) === Math.max(0, worn(e) - 1) && post.eq[i].weapon === e.weapon), 'real: not exactly one worn non-weapon piece lost each (weapon kept)');
  ok(post.mat === pre.mat && post.meds === pre.meds && post.stash === pre.stash, 'real: the carried loot came home');
  ok(post.mem === 4, 'real: the memory of the dead was not kept ' + post.mem); ok(post.ko === pre.day && /getting over it/.test(post.lock), 'real: the place is not locked: ' + post.lock);
  await Q.clearCards(p);
  const again = await p.evaluate((pre) => { const S = ZH.S; const r1 = ZH.startStronghold('clinic', pre.ids, { quiet: true }); S.day++; const lock = ZH.expLocked('clinic'); const r2 = ZH.startStronghold('clinic', pre.ids, { quiet: true }); if (S.sh) { S.sh = null; } return { r1, lock, r2 }; }, pre);
  ok(!again.r1.ok && /getting over it/.test(again.r1.why), 'real: could go back in the same day'); ok(again.r2.ok && !/getting over/.test(again.lock), 'real: still locked the next day ' + JSON.stringify(again));
  if (p.errs.length) { console.log('page errors (test):', p.errs.slice(0, 5)); bad.push('page errors'); } await p.close();
  // 3: the real game
  const g = await Q.open(b, { w: 390, h: 844 }); await Q.newGame(g); await Q.clearCards(g);
  r = await Q.practice(g, 'clinic', 6, 3); await g.evaluate(() => { for (const u of ZH.S.sh.units) u.hp = 0; ZH.step(3); }); await g.waitForTimeout(800);
  const c3 = await modal(g); ok(/PRACTICE OVER/.test(c3) && !/KNOCKED/.test(c3), 'real game: practice wipe changed: ' + c3); await Q.clearCards(g);
  const rg = await g.evaluate(() => { const S = ZH.S; S.lvl = 12; const sq = S.sv.slice(0, 3); sq[0].eq.armor = 'kevlar'; for (const q of sq) { q.max = q.hp = 400; } const ids = sq.map((q) => q.id); const r = ZH.startStronghold('clinic', ids, { quiet: true }); if (!r.ok) return r; S.sh.loot = { mat: 5 }; const m0 = S.mat; for (const u of S.sh.units) u.hp = 0; ZH.step(3);
    const back = ids.map((id) => S.sv.find((q) => q.id === id)).filter(Boolean); return { ok: true, ko: !!document.getElementById('shKO'), tryDay: (S.shTryDay || {}).clinic === S.day, shKO: S.shKO || null, mat: S.mat - m0, armor: back.some((q) => q.eq.armor === 'kevlar') || (S.fallen || []).length > 0, lock: ZH.expLocked('clinic') }; });
  await g.waitForTimeout(800); const c4 = await modal(g); console.log('real game:', JSON.stringify(rg), '|', c4.replace(/\n+/g, ' | ').slice(0, 160));
  ok(rg.ok && !rg.ko && rg.tryDay && !rg.shKO && rg.mat === 5 && rg.armor && /BACK HOME/.test(c4) && !/KNOCKED/.test(c4), 'real game: a wipe no longer plays by today\'s rules');
  if (g.errs.length) { console.log('page errors (game):', g.errs.slice(0, 5)); bad.push('page errors'); }
  console.log(bad.length ? 'FAIL:\n  ' + bad.join('\n  ') : 'ok: the knockout in the Stronghold test (practice shows it and changes nothing; a real wipe kills nobody, 20% health, one worn piece each, loot dropped, memory kept, locked until tomorrow); the real game is unchanged');
  await b.close(); process.exit(bad.length ? 1 : 0); })();
