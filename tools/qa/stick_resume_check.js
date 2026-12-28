// tools/qa/stick_resume_check.js — the page closes while a squad is led with the stick in a stronghold: the fight opens again with the same leader,
// squads and stick, paused; Resume starts it and a drag moves the leader. Opened with "Stick in fights" off, nobody leads and the old buttons are there.
//   NODE_PATH=$(npm root -g) node tools/qa/stick_resume_check.js
const Q = require('./sh_lib'); let bad = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad++; };
(async () => { const b = await Q.launch(), p = await Q.open(b, { look: 'phone', expose: 'ZHL: (c) => eval(c)' }), er = []; p.on('pageerror', (e) => er.push(e.message)); const L = (c) => p.evaluate((x) => ZH.ZHL(x), c);
  await Q.newGame(p); await Q.clearCards(p); await p.evaluate(() => { window.ZH_SH_AUTO = false; });
  await L(`(() => { while (S.sv.length < 9) S.sv.push(mk('Pal' + S.sv.length, 'Guard', 9, 12, 14, S.sv.length)); for (const q of S.sv) { q.max = 900; q.hp = 900; q.mode = 'free'; } S.nextBoss = 99; S.z.length = 0; OPTS.stick = true; startStronghold('clinic', S.sv.slice(0, 5).map((q) => q.id), { quiet: true }); return 1; })()`); await p.waitForTimeout(2500);
  const was = await L(`(() => { const H = S.sh; H.lead = H.units[2].id; H.paused = true; saveGame(true); return JSON.stringify([H.lead, H.units.map((u) => u.sq || 0), H.nSq]); })()`);
  const open = async () => { await p.goto(Q.HOST + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && !document.getElementById('worldLoad') && window.ZH3D && ZH3D.ready, null, { timeout: 120000 }); await L('OPTS.stick = true'); await p.waitForTimeout(2500); };
  await open(); const now = await L(`JSON.stringify(S.sh ? [S.sh.lead, S.sh.units.map((u) => u.sq || 0), S.sh.nSq] : 0)`); ok(now === was, `the same leader and squads (${now})`);
  ok(await L(`S.sh.paused && !!SLT && SLT.real && !!document.querySelector('#sl .stk')`), 'paused, with the stick on the screen');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, type: 'jpeg' });
  const go = p.locator('button:visible', { hasText: 'Resume' }).first(); ok(await go.count() > 0, 'there is a Resume button'); if (await go.count()) await go.click(); await p.waitForTimeout(400); ok(!(await L('S.sh.paused')), 'Resume starts it');
  const w0 = JSON.parse(await L('JSON.stringify(slLead(S.sh).w)')), k = await p.locator('#sl .stk').boundingBox(), x = k.x + k.width / 2, y = k.y + k.height / 2; await p.mouse.move(x, y); await p.mouse.down(); let far = 0; for (const [a, c] of [[0, -40], [40, 0], [0, 40], [-40, 0]]) { await p.mouse.move(x + a, y + c, { steps: 3 }); await p.waitForTimeout(700); far = Math.max(far, await L(`dist(slLead(S.sh).w, ${JSON.stringify(w0)})`)); } await p.mouse.up(); ok(far > .5, `a drag moves the leader (${far.toFixed(2)})`);
  await L(`(() => { OPTS.stick = false; S.sh.paused = true; const H = S.sh; H.lead = H.units[1].id; H.come = true; SLT = null; return 1; })()`); await p.waitForTimeout(600);
  ok(await L(`S.sh.lead == null && !S.sh.come && !!document.querySelector('#shPanel .cbBar') && !document.querySelector('#sl .stk')`), 'opened with the stick off: nobody leads, the old buttons are there');
  ok(!er.length, 'no errors ' + er.slice(0, 2).join(' | ')); await b.close(); console.log(bad ? `${bad} FAILED` : 'PASS'); process.exit(bad ? 1 : 0); })();
