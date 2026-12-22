// tools/qa/crowd_check.js — crowd fight (combat study, 20 Dec; owner 22 Dec: "make it go live"): one Guard alone at night with a pack of 12 horde zombies (and of 4, below the 3D.599 fear fall-back).
// Checks: never more than 3 zombies hitting the Guard at once (the rest wait round them); the Guard steps back ("Giving ground") when 3+ are on them;
// with window.ZH_CROWD = 0 (today's rule) more than 3 do hit at once. Pictures: runs/crowd_look/<arm>_<n>.png (phone size).
// Run: ZH_NOSERVER=1 node tools/qa/crowd_check.js        Exit 0 ok, 1 a check failed.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/crowd_look'); fs.mkdirSync(out, { recursive: true });
async function run(arm, N = 12) { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, dsf: 2, expose: 'mobZombie, isFighter, OPTS, applyLook, saveOpts' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  const dismiss = async () => { for (let i = 0; i < 4; i++) { const g = p.locator('button:visible', { hasText: /Refuse|Not now|Later|Got it/ }); if (await g.count()) await g.first().click().catch(() => {}); else break; await p.waitForTimeout(300); } await Q.clearCards(p); };
  await dismiss();
  await p.evaluate(([arm, N]) => { window.ZH_CROWD = arm === 'today' ? 0 : undefined; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.hour = 22; S.z.length = 0;
    const Wd = window.ZHWorld, Z = Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, cy = Z.y0 + 3;
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); const g = F.find((q) => q.job === 'Guard') || F[0]; window.__g = g;
    for (const q of S.sv) if (q !== g) { if (q.mode === 'down') q.hp = q.max; q.mode = 'away'; q.w = { x: 2, y: 2 }; }   /* everyone else out of the picture */
    S.sv.filter((q) => q !== g).slice(0, 3).forEach((q, i) => { q.mode = 'wait'; q.stateTicks = 1e9; q.w = { x: Z.x0 + 1 + i, y: Z.y1 }; q.hp = q.max = 9999; });   /* three far off, so it is not a last stand */
    g.max = g.hp = 2000; g.w = { x: cx, y: cy }; g.mode = 'free'; g.stateTicks = 0; g.fear = 0; g.thirst = 0; g.hunger = 0; g.fatigue = 0; g.eq = { ...(g.eq || {}), weapon: 'crowbar' };
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const a = rnd() * 6.283, d = 1.5 + rnd() * 1.5; const z = ZH.mobZombie([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); z.w.x = cx + Math.cos(a) * d; z.w.y = cy + Math.sin(a) * d; z.max = z.hp = 2000; z.target = g; z.mode = 'zchase'; }
    window.__mx = 0; window.__gg = 0; const st = ZH.step; ZH.step = function () { const r = st.apply(this, arguments); const n = S.z.filter((z) => z.target === g && z.mode === 'zattack' && Math.hypot(z.w.x - g.w.x, z.w.y - g.w.y) < 1.2).length;   /* winding up a hit right now */ __mx = Math.max(__mx, n); if (g.why === 'Giving ground') __gg++; (window.__tr = window.__tr || []).push(g.mode + ':' + g.why); return r; };
    try { ZH.cam.z = 1.6; ZH.centerOn(cx, cy); } catch (e) {} }, [arm, N]);
  for (let n = 0; n < 4; n++) { await p.waitForTimeout(n ? 3000 : 1500); await dismiss(); await p.evaluate(() => { try { ZH.centerOn(__g.w.x, __g.w.y); } catch (e) {} }); await Q.shot(p, path.join(out, `${arm}${N}_${n}.png`)); }
  await p.evaluate(() => { for (let i = 0; i < 40; i++) ZH.step(30); });   /* a few more game seconds, counted */
  const r = await p.evaluate(() => ({ most: __mx, gg: __gg, hp: Math.round(__g.hp), tr: [...new Set(window.__tr || [])].slice(0, 12) })); r.errs = p.errs.slice(0, 3); await b.close(); return r; }
(async () => { const fix = await run('fix'), today = await run('today'), small = await run('fix', 4); console.log('fix, 4 zombies', JSON.stringify(small)); console.log('fix', JSON.stringify(fix), 'today', JSON.stringify(today)); const bad = [];
  if (fix.most > 3) bad.push(`${fix.most} zombies hit the Guard at once with the fix (at most 3)`);
  if (!(today.most >= 3)) bad.push(`only ${today.most} hit at once with ZH_CROWD = 0: the test crowd did not close in`);
  if (!(small.gg > 0)) bad.push('the Guard never gave ground (4 zombies, below the fear fall-back)');
  if (fix.errs.length || today.errs.length) bad.push('page errors: ' + [...fix.errs, ...today.errs].join(' | '));
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: at most 3 zombies hit one person, the rest wait; the fighter gives ground'); process.exit(bad.length ? 1 : 0); })();
