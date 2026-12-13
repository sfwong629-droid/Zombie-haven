// tools/qa/review_apps.js BACKUP.json TAG — Planning chat, 13 Dec (owner's review, 00:16). Part 3 of the review's pictures: a saved town (a backup written by
// tools/qa/bug_sweep.py) opened in the real 3D game in the phone look; the town by day and by night, near and far, then every app and its pages.
// Pictures and the words on each: runs/review_13dec/<TAG>_*.jpg, <TAG>_log.json.   Run: ZH_NOSERVER=1 node tools/qa/review_apps.js runs/sweep_13dec/s13_d41.json L4
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/review_13dec');
const BAK = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), TAG = process.argv[3] || 'town'; const log = []; let n = 0;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP, showSurvivors, unitPanel, showTown, showUpgrade, showBuild, showExplore, showInventory, showMessages, showHaven, showThread, showFiles, showMemories, showWallet, showFM, showSettings, showJobs, showLog, showGuide, showMore, showBuildingInfo' });
  const save = JSON.stringify({ ...(BAK.save || BAK), sid: 'import', time: (BAK.save || BAK).time || Date.now() });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, save);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 240000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await Q.clearCards(p); await p.waitForTimeout(1500); await Q.clearCards(p);
  const shot = async (name, wait = 1500) => { n++; const f = `${TAG}_${String(n).padStart(2, '0')}_${name}.jpg`; await p.waitForTimeout(wait); await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 80, timeout: 200000 }).catch((e) => console.log('shot fail', e.message.slice(0, 60)));
    const t = await p.evaluate(() => { const e = document.getElementById('infoPanel'); return e && e.classList.contains('show') ? e.innerText.replace(/\n{2,}/g, '\n').slice(0, 2500) : ''; }).catch(() => ''); log.push({ f, t }); console.log(f, '|', t.replace(/\n/g, ' / ').slice(0, 200)); fs.writeFileSync(path.join(out, TAG + '_log.json'), JSON.stringify(log, null, 1)); };
  const ev = (fn, a) => p.evaluate(fn, a).catch((e) => console.log('  (skipped: ' + e.message.split('\n')[0].slice(0, 90) + ')'));
  const close = () => ev(() => { try { ZH.closeP(); } catch (e) { /* */ } });
  const cards = async () => { await Q.clearCards(p); await ev(() => { const c = document.querySelector('#lootRev button'); if (c) c.click(); const m = document.querySelectorAll('#eventModal button'); if (m.length) m[m.length - 1].click(); }); await p.waitForTimeout(400); await ev(() => { const c = document.querySelector('#lootRev button'); if (c) c.click(); }); };
  const panel = async (name, fn, a) => { await close(); await cards(); await ev(fn, a); await shot(name); const more = await p.evaluate(() => { const e = document.getElementById('ib'); if (!e) return 0; const s = [e, ...e.querySelectorAll('*')].find((x) => x.scrollHeight > x.clientHeight + 200 && getComputedStyle(x).overflowY !== 'visible'); if (!s) return 0; s.scrollTop += s.clientHeight - 60; return 1; }).catch(() => 0); if (more) await shot(name + '_more', 700); };
  console.log('town', JSON.stringify(await p.evaluate(() => ({ day: ZH.S.day, lvl: ZH.S.lvl, people: ZH.S.sv.length, buildings: ZH.world.buildings.length, hour: ZH.S.hour }))));
  const centre = () => ev(() => { const B = (window.ZHWorld || ZH.Wd).BUILD; ZH.centerOn((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2); });
  await ev(() => { ZH.S.hour = 10; ZH.S.z.length = 0; ZH.step(30); ZH.cam.z = 1; }); await centre(); await shot('town_day', 3000);
  await ev(() => { ZH.cam.z = 1.9; const q = ZH.S.sv.find((s) => s.hp > 0 && s.w && s.mode !== 'away'); if (q) ZH.centerOn(q.w.x, q.w.y); }); await shot('town_day_close', 2500);
  await ev(() => { ZH.cam.z = .55; }); await centre(); await shot('town_day_far', 2500);
  await ev(() => { ZH.S.hour = 22; ZH.step(60); ZH.cam.z = 1; }); await centre(); await Q.clearCards(p); await shot('town_night', 3500);
  await ev(() => { ZH.cam.z = 1.9; const z = ZH.S.z.find((q) => q.hp > 0); const q = z || ZH.S.sv.find((s) => s.hp > 0 && s.w); if (q) ZH.centerOn(q.w.x, q.w.y); }); await shot('town_night_close', 2500);
  await ev(() => { ZH.S.hour = 10; ZH.S.z.length = 0; ZH.step(30); ZH.cam.z = 1; }); await centre(); await Q.clearCards(p);
  await panel('people', () => ZH.showSurvivors());
  await close(); await ev(() => ZH.unitPanel(ZH.S.sv[0])); await shot('person');
  { const sel = '#ib .tabs button, #ib [data-tab], #ib .tab, #ib .phSeg button'; const k = await p.evaluate((s) => document.querySelectorAll(s).length, sel); for (let i = 1; i < k && i < 5; i++) { await ev(([s, j]) => document.querySelectorAll(s)[j].click(), [sel, i]); await shot('person_tab' + (i + 1), 900); } }
  await panel('town', () => ZH.showTown());
  { const sel = '#ib .tabs button, #ib [data-tab], #ib .tab, #ib .phSeg button'; const k = await p.evaluate((s) => document.querySelectorAll(s).length, sel); for (let i = 1; i < k && i < 5; i++) { await ev(([s, j]) => document.querySelectorAll(s)[j].click(), [sel, i]); await shot('town_tab' + (i + 1), 900); } }
  await panel('upgrade', () => ZH.showUpgrade());
  await panel('build', () => ZH.showBuild());
  await panel('building', () => { const b = ZH.world.buildings.find((x) => x.type !== 'hq' && x.staff) || ZH.world.buildings[1]; ZH.showBuildingInfo(b); });
  await panel('explore', () => ZH.showExplore());
  await panel('inventory', () => ZH.showInventory());
  await ev(() => { const it = document.querySelector('#ib [data-inv]'); if (it) it.click(); }); await shot('inventory_item', 1500);
  await panel('more', () => ZH.showMore());
  await panel('messages', () => ZH.showMessages());
  await panel('haven_chat', () => ZH.showHaven());
  for (const k of await p.evaluate(() => Object.keys(ZH.S.fac || {}).filter((k) => (ZH.S.fac[k].msgs || []).length))) await panel('thread_' + k, (q) => ZH.showThread(q), k);
  await panel('files', () => ZH.showFiles()); await ev(() => { const r = document.querySelector('#ib .flRow[data-k]'); if (r) r.click(); }); await shot('files_folder', 1500); await ev(() => { const r = document.querySelector('#ib .flRow[data-i], #ib .flPg, #ib .phR[role=button]'); if (r) r.click(); }); await shot('files_paper', 1500);
  await panel('memories', () => ZH.showMemories());
  await panel('wallet', () => ZH.showWallet());
  await panel('radio', () => ZH.showFM());
  await panel('jobs', () => ZH.showJobs());
  await panel('log', () => ZH.showLog());
  await panel('guide', () => ZH.showGuide());
  await panel('settings', () => ZH.showSettings());
  await close(); await ev(() => { const h = document.getElementById('hubBtn') || document.querySelector('[aria-label*="Needs you"]'); if (h) h.click(); }); await shot('needs_you');
  console.log('errs', p.errs.slice(0, 4)); await b.close(); })();
