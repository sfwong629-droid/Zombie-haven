// tools/qa/dayhorde_check.js — 3D.426, the daytime threat, part 2: the warned daytime horde (W293; owner, 7 Dec: "Yes use 1a").
// The level 9 test town in the phone look, the real game run with ZH.step: at 08:00 on its day the emergency alert says "Day horde · 14:00",
// the side and how many (half the level's boss horde); the live pill counts down; no roamers that day; at 13:00 nobody is gathering and
// nobody sets out; at 14:00 the first group comes from that side and the rest over about an hour, not slowed or weakened by daylight, and
// they close on the town; all of them down: the card "Day horde beaten" with renown and scrap given. Also: one still standing at 20:00 joins
// the night; on the day before a boss night it waits a day; the test town's Day horde jump. Pictures runs/features/dayhorde_alert.png,
// dayhorde_pill.png, dayhorde_arrive.png, dayhorde_won.png. Serve the repo first or set ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'OPTS, applyLook, saveOpts, liveItems, roamOn, tryGather, dhCalled, zPw, townCentre, bossMob, mobCap, scrapCap, DH' }); const res = {}, bad = [];
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.z.length = 0; S.trader = null; S.crisis = null; S.graceUntil = 0; S.nextBoss = S.day + 3; S.bossDay = 0; S.nextDH = S.day; S.dh = null; S.hour = 7; ZH.ui(); });
  await p.waitForTimeout(600); await Q.clearCards(p);
  const modal = () => p.evaluate(() => { const m = document.getElementById('eventModal'); return m ? m.innerText.replace(/\s+/g, ' ').trim() : ''; });
  const closeModal = async () => { for (let i = 0; i < 4; i++) { const x = p.locator('#eventModal button', { hasText: /^(OK|Close)$/ }); if (await x.count()) { await x.first().click().catch(() => {}); await p.waitForTimeout(300); } else break; } };
  const toHour = (h, max = 30000) => p.evaluate(([h, max]) => { let n = 0; while (ZH.S.hour !== h && n < max) { ZH.step(50); n += 50; } return n; }, [h, max]);
  /* 08:00, the warning */
  res.to8 = await toHour(8); await p.waitForTimeout(900); res.alert = await modal(); res.dh = await p.evaluate(() => ({ ...ZH.S.dh, want: Math.round(ZH.bossMob() * ZH.DH.share) }));
  await Q.shot(p, 'runs/features/dayhorde_alert.png');
  await closeModal(); res.pill = await p.evaluate(() => ZH.liveItems().filter((x) => x.k === 'dayhorde').map((x) => x.title + ' · ' + x.sub + ' · ' + x.left.toFixed(1)));
  res.roam = await p.evaluate(() => ZH.roamOn()); res.roamOut = await p.evaluate(() => { ZH.step(200); return ZH.S.z.filter((z) => z.hp > 0 && z.roam).length; });
  await p.evaluate(() => { const i = document.getElementById('lpIsl'); if (i) i.click(); }); await p.waitForTimeout(800); await Q.shot(p, 'runs/features/dayhorde_pill.png'); await p.evaluate(() => { document.body.click(); });
  /* 13:00, everyone in */
  await p.evaluate(() => { const s = ZH.S.sv.find((q) => q.hp > 0 && q.mode !== 'away'); s.gatherAt = 'x'; s.purpose = 'gath-out'; window.__g = s.name; });
  await toHour(13); await p.waitForTimeout(300);
  res.in = await p.evaluate(() => ({ called: ZH.dhCalled(), gathering: ZH.S.sv.filter((q) => q.gatherAt).length, setsOut: ZH.S.sv.filter((q) => q.hp > 0 && q.mode !== 'away').some((q) => ZH.tryGather(q)) }));
  /* 14:00, they come */
  await toHour(14); await p.waitForTimeout(300);
  res.come = await p.evaluate(() => { const S = ZH.S, D = S.dh, Z = S.z.filter((z) => z.dh && z.hp > 0), c = ZH.townCentre(); return { came: D.came, first: Z.length, left: D.left, full: Z.every((z) => ZH.zPw(z) === (z.pw || 1)), d0: Z.reduce((a, z) => a + Math.hypot(z.w.x - c.x, z.w.y - c.y), 0) / Math.max(1, Z.length), side: D.side, pt: D.pt }; });
  await p.evaluate(() => { const S = ZH.S, D = S.dh; S.hour = 14; for (let i = 0; i < 6; i++) ZH.step(100); const c = ZH.townCentre(); const Z = S.z.filter((z) => z.dh && z.hp > 0); if (Z.length) { const m = Z.reduce((a, z) => ({ x: a.x + z.w.x / Z.length, y: a.y + z.w.y / Z.length }), { x: 0, y: 0 }); try { ZH.cam.z = .85; ZH.centerOn(m.x, m.y); } catch (e) {} } ZH.ui(); });
  await p.waitForTimeout(1200); await Q.clearCards(p); await Q.shot(p, 'runs/features/dayhorde_arrive.png');
  res.walk = await p.evaluate(() => { const S = ZH.S, c = ZH.townCentre(); for (let i = 0; i < 12; i++) ZH.step(100); const Z = S.z.filter((z) => z.dh && z.hp > 0); return { n: Z.length, d1: Z.reduce((a, z) => a + Math.hypot(z.w.x - c.x, z.w.y - c.y), 0) / Math.max(1, Z.length), out: S.dh.out, left: S.dh.left }; });
  res.rest = await p.evaluate(() => { const S = ZH.S; let n = 0; while (S.dh.left > 0 && n < 3000) { ZH.step(50); n += 50; } return { ticks: n, out: S.dh.out, left: S.dh.left }; });
  /* all down: the card */
  res.won = await p.evaluate(() => { const S = ZH.S, r0 = S.ren, m0 = S.mat; S.mat = Math.min(S.mat, ZH.scrapCap() - 40); const m1 = S.mat; for (const z of S.z) if (z.dh) z.hp = 0; ZH.step(5); return { over: S.dh.over, ren: S.ren - r0, scrap: S.mat - m1 }; });
  await p.waitForTimeout(900); res.card = await modal(); await Q.shot(p, 'runs/features/dayhorde_won.png'); await closeModal();
  /* still standing at dusk */
  res.dusk = await p.evaluate(() => { const S = ZH.S; S.dh = null; S.hour = 17; const r = ZH.ttJumpRun ? null : null; return null; });
  await p.evaluate(() => { document.getElementById('ttJump') && document.getElementById('ttJump').click(); }); await p.waitForTimeout(500);
  res.jumpRow = await p.locator('[data-ttj="dayhorde"]').count(); if (res.jumpRow) { await p.click('[data-ttj="dayhorde"]'); await p.waitForTimeout(700); await closeModal(); }
  res.dusk = await p.evaluate(() => { const S = ZH.S, D = S.dh; const at = D && D.at; let n = 0; while (S.hour !== 20 && n < 8000) { ZH.step(50); n += 50; } return { at, came: D && D.came, over: D && D.over, dhLeft: S.z.filter((z) => z.dh && z.hp > 0).length, night: S.z.filter((z) => z.mob === false && z.hp > 0 && !z.roam).length }; });
  await closeModal();
  /* blocked the day before a boss night */
  res.block = await p.evaluate(() => { const S = ZH.S; S.dh = null; S.day += 2; S.nextBoss = S.day + 1; S.nextDH = S.day; S.hour = 7; let n = 0; while (S.hour !== 9 && n < 5000) { ZH.step(50); n += 50; } return { dh: !!S.dh, next: S.nextDH - S.day }; });
  console.log(JSON.stringify(res));
  if (!/Day horde · 14:00/.test(res.alert) || !/north|south|east|west/.test(res.alert)) bad.push('the 08:00 alert: ' + res.alert.slice(0, 120));
  if (!res.dh.day || res.dh.n !== res.dh.want) bad.push(`size ${res.dh.n}, wanted ${res.dh.want}`);
  if (!res.pill.length) bad.push('no live pill');
  if (res.roam || res.roamOut) bad.push('roamers still on, or still roaming: ' + res.roamOut);
  if (!res.in.called || res.in.gathering || res.in.setsOut) bad.push('13:00: ' + JSON.stringify(res.in));
  if (!res.come.came || res.come.first < 2 || !res.come.full) bad.push('14:00: ' + JSON.stringify(res.come));
  if (!(res.walk.d1 < res.come.d0 - 2)) bad.push(`they did not close on the town: ${res.come.d0.toFixed(1)} -> ${res.walk.d1.toFixed(1)}`);
  if (res.rest.left !== 0 || res.rest.out !== res.dh.n) bad.push('the rest did not all come: ' + JSON.stringify(res.rest));
  if (!res.won.over || res.won.ren <= 0 || res.won.scrap <= 0 || !/Day horde beaten/.test(res.card)) bad.push('the win: ' + JSON.stringify(res.won) + ' ' + res.card.slice(0, 80));
  if (!res.jumpRow || !res.dusk.came || !res.dusk.over || res.dusk.dhLeft) bad.push('the jump and dusk: ' + JSON.stringify(res.dusk));
  if (res.block.dh || res.block.next !== 1) bad.push('not put off before a boss night: ' + JSON.stringify(res.block));
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : `ok: alert "${res.alert.slice(0, 70)}"; ${res.dh.n} from the ${res.come.side}; first ${res.come.first}, all ${res.rest.out} in ${res.rest.ticks} more ticks; closed ${res.come.d0.toFixed(1)} -> ${res.walk.d1.toFixed(1)} tiles; +${res.won.ren} renown, +${res.won.scrap} scrap; dusk and the boss-day wait right`);
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); process.exit(bad.length ? 1 : 0); })();
