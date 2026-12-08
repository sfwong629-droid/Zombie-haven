// tools/qa/command_mock.js — Features chat, 8 Dec (Take command; owner, 07:28: "Ok do next"). Mockup only, nothing built.
// Over the real level 9 test town at night in the phone look, with a horde inside the walls: 1A the Take command button as a red pill
// above the dock; 1B or inside the live pill's card; 2 command on: the dock gives way to the raid bar (team chips, Squad, Medkit, Throw,
// Hand back), every fighter ringed with their team letter; 3 one fighter picked: their name and health, Stance, a move marker on the
// ground, a zombie marked to attack, "¼ speed"; 4 Hand back: the bar goes, a notification says they fight on their own.
// Pictures: runs/ui_samples/command_<n>.png and command_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const CSS = `.cm{font-family:-apple-system,"SF Pro Text",system-ui,sans-serif}
.cmPill{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 112px);z-index:9999;display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:24px;background:#d93a2b;color:#fff;font:700 16px -apple-system,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.45),0 0 0 3px rgba(255,255,255,.18)}
.cmPill{white-space:nowrap}.cmPill small{font-weight:600;opacity:.85}.cmHide2 #srPill,.cmHide2 .srPill{display:none!important}
.cmCard{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 40px);z-index:9999;border-radius:30px;background:#000;color:#fff;padding:14px 16px 12px;box-shadow:0 8px 30px rgba(0,0,0,.55)}
.cmCard .r{display:flex;align-items:center;gap:10px}.cmCard .r b{font-size:17px}.cmCard .r i{margin-left:auto;font-style:normal;font-size:22px;font-weight:700;color:#ff6961}
.cmCard small{display:block;color:#aeb4bd;font-size:13px;margin-top:2px}.cmBar{height:6px;border-radius:3px;background:rgba(255,255,255,.16);margin:10px 0}.cmBar u{display:block;height:100%;width:70%;background:#ff6961}
.cmRow{display:flex;gap:8px}.cmB{flex:1;display:flex;align-items:center;justify-content:center;height:42px;border-radius:14px;font-size:15px;font-weight:700}.cmB.go{background:#c6f24e;color:#1d2a05}.cmB.gy{background:rgba(255,255,255,.14);color:#fff}.cmB.red{background:#d93a2b;color:#fff}
.cmDock{position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 8px);z-index:9998;border-radius:26px;padding:10px;background:rgba(24,28,34,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;box-shadow:0 8px 28px rgba(0,0,0,.5);font:600 14px -apple-system,system-ui,sans-serif}
.cmTeams{display:flex;gap:6px;margin-bottom:8px}.cmT{flex:1;display:flex;align-items:center;gap:6px;padding:7px 9px;border-radius:14px;background:rgba(255,255,255,.1);border:2px solid transparent}.cmT b{width:22px;height:22px;border-radius:11px;display:grid;place-items:center;color:#111;font-size:13px}.cmT.on{border-color:#c6f24e}
.cmSel{display:flex;align-items:center;gap:8px;margin-bottom:8px}.cmSel .nm{flex:1}.cmSel .nm em{display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.15);margin-top:4px}.cmSel .nm em b{display:block;height:100%;width:72%;background:#7fd35a;border-radius:3px}
.cmSel button,.cmBtns button{border:0;border-radius:12px;height:40px;padding:0 12px;background:rgba(255,255,255,.14);color:#fff;font:700 14px -apple-system,system-ui,sans-serif}
.cmBtns{display:flex;gap:6px}.cmBtns button{flex:1}.cmBtns button.hb{background:#c6f24e;color:#1d2a05}
.cmRing{position:fixed;z-index:9990;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid var(--c);box-shadow:0 0 8px var(--c);pointer-events:none}
.cmRing b{position:absolute;top:-22px;left:50%;transform:translateX(-50%);width:20px;height:20px;border-radius:10px;background:var(--c);color:#111;font:800 12px system-ui;display:grid;place-items:center}
.cmRing.sel{border-width:4px;width:42px;height:42px;margin:-21px 0 0 -21px;border-color:#c6f24e;box-shadow:0 0 14px #c6f24e}
.cmMove{position:fixed;z-index:9990;width:30px;height:16px;margin:-8px 0 0 -15px;border-radius:50%;border:3px solid #c6f24e}
.cmAtk{position:fixed;z-index:9990;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px dashed #ff6961}
.cmLine{position:fixed;z-index:9989;height:3px;background:repeating-linear-gradient(90deg,#c6f24e 0 8px,transparent 8px 14px);transform-origin:0 50%}
.cmSlow{position:fixed;z-index:9995;right:14px;top:calc(env(safe-area-inset-top) + 44px);padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.7);color:#c6f24e;font:700 13px system-ui}
.cmHide #dock,.cmHide .dock,.cmHide #phDock{visibility:hidden!important}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'banner, ui, mobZombie, closeP, OPTS, applyLook, saveOpts, isFighter' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  /* night, a group inside the north fence, the fighters gathered there */
  const info = await p.evaluate(() => { const S = ZH.S; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.z.length = 0; S.hour = 21;
    const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, x = Math.floor((Z.x0 + Z.x1) / 2), y = Z.y0 + 3;
    for (let i = 0; i < 14; i++) ZH.mobZombie([x - 3 + (i % 7), y - 1 + Math.floor(i / 7)]);
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 6); F.forEach((q, i) => { q.w = { x: x - 3 + i * 1.3, y: y + 4 + (i % 2) }; });
    try { ZH.cam.z = 1.1; ZH.centerOn(x, y + 3); } catch (e) {} ZH.ui(); return { x, y, n: F.length, names: F.map((q) => q.name) }; });
  await p.evaluate(() => { ZH.step(300); const S = ZH.S, F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 6), Z = S.z.filter((z) => z.hp > 0); const all = F.concat(Z.slice(0, 4)); const m = all.reduce((a, o) => ({ x: a.x + o.w.x / all.length, y: a.y + o.w.y / all.length }), { x: 0, y: 0 }); try { ZH.cam.z = 1.15; ZH.centerOn(m.x, m.y); } catch (e) {} }); await p.waitForTimeout(800); await Q.clearCards(p); await p.addStyleTag({ content: CSS });
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });   /* the game waits (as with Control Center open) so the marks stay on people */
  await p.waitForTimeout(2500);
  const shot = (k) => p.screenshot({ path: path.join(out, `command_${k}.png`) });
  const clear = () => p.evaluate(() => { document.querySelectorAll('.cmPill,.cmCard,.cmDock,.cmRing,.cmMove,.cmAtk,.cmLine,.cmSlow').forEach((e) => e.remove()); document.documentElement.classList.remove('cmHide', 'cmHide2'); const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; });
  const add = (h) => p.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), h);
  const proj = () => p.evaluate(() => { const S = ZH.S, keep = S.sh; S.sh = { view: true }; const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 6).map((q) => ({ n: q.name.split(' ')[0], ...ZH3D.shProject(q.w.x, q.w.y, 1.0) })); const Zs = S.z.filter((z) => z.hp > 0).slice(0, 3).map((z) => ZH3D.shProject(z.w.x, z.w.y, .9)); S.sh = keep; return { F, Zs }; });
  const P = await proj(); const col = ['#7cc8ff', '#f7b267'];
  const rings = (sel) => P.F.map((f, i) => `<div class="cmRing ${sel === f ? 'sel' : ''}" style="left:${f.x}px;top:${f.y}px;--c:${col[i % 2]}"><b>${i % 2 ? 'B' : 'A'}</b></div>`).join('');
  const teams = (on) => `<div class="cmTeams"><div class="cmT ${on === 0 ? 'on' : ''}"><b style="background:${col[0]}">A</b>${Math.ceil(P.F.length / 2)} fighters</div><div class="cmT ${on === 1 ? 'on' : ''}"><b style="background:${col[1]}">B</b>${Math.floor(P.F.length / 2)} fighters</div><div class="cmT">All</div></div>`;
  const btns = `<div class="cmBtns"><button>👥 Squad</button><button>✚ Medkit</button><button>💣 Throw</button><button class="hb">Hand back</button></div>`;
  // 1A the button as a pill over the dock
  await clear(); await p.evaluate(() => document.documentElement.classList.add('cmHide2')); await add(`<div class="cmPill">⚔ Take command <small>· ${P.F.length} fighters</small></div>`); await shot('1a');
  // 1B inside the live pill's card
  await clear(); await add(`<div class="cmCard cm"><div class="r"><span style="font-size:22px">🧟</span><div><b>Boss night</b><small>14 inside the north fence · ${P.F.length} fighters</small></div><i>21:00</i></div><div class="cmBar"><u></u></div><div class="cmRow"><div class="cmB gy">Close</div><div class="cmB red">⚔ Take command</div></div></div>`); await shot('1b');
  // 2 command on: the raid bar, every fighter ringed
  await clear(); await p.evaluate(() => document.documentElement.classList.add('cmHide')); await add(rings(null) + `<div class="cmDock cm">${teams(-1)}${btns}</div>`); await shot(2);
  // 3 one fighter picked, a move and an attack order, quarter speed
  await clear(); await p.evaluate(() => document.documentElement.classList.add('cmHide'));
  const f0 = P.F.reduce((a, f) => (Math.abs(f.x - 195) < Math.abs(a.x - 195) ? f : a), P.F[0]), mv = { x: Math.min(300, Math.max(90, f0.x - 60)), y: f0.y + 70 }, z0 = P.Zs[0] || { x: f0.x + 40, y: f0.y - 140 };
  const ang = Math.atan2(mv.y - f0.y, mv.x - f0.x) * 180 / Math.PI, len = Math.hypot(mv.x - f0.x, mv.y - f0.y);
  await add(rings(f0) + `<div class="cmLine" style="left:${f0.x}px;top:${f0.y}px;width:${len}px;transform:rotate(${ang}deg)"></div><div class="cmMove" style="left:${mv.x}px;top:${mv.y}px"></div><div class="cmAtk" style="left:${z0.x}px;top:${z0.y}px"></div><div class="cmSlow">¼ speed</div>` +
    `<div class="cmDock cm"><div class="cmSel"><span class="nm">${f0.n}<em><b></b></em></span><button>⚔ Attack</button><button>✕</button></div>${teams(0)}${btns}</div>`); await shot(3);
  // 4 Hand back
  await clear(); await p.evaluate(() => ZH.banner('⚔ Fighters · They fight on their own again')); await p.waitForTimeout(900); await shot(4);
  const cap = [['1a', '1A · during an attack: Take command, over the dock'], ['1b', '1B · or in the live pill, tapped'], ['2', '2 · command on: the raid bar, fighters ringed by team'], ['3', '3 · one picked: tap ground to move, a zombie to attack'], ['4', '4 · Hand back: they fight on their own again']];
  fs.writeFileSync(path.join(out, 'cm.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:390px 390px;gap:26px 22px;padding:22px">${cap.map(([k, t]) => `<div><div style="font-size:17px;margin:0 0 8px">${t}</div><img src="command_${k}.png" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 846, h: 2720 }); await s.goto(Q.BASE + '/runs/ui_samples/cm.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'command_sheet.png') }); fs.unlinkSync(path.join(out, 'cm.html'));
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); console.log('command_mock: done', JSON.stringify(info), JSON.stringify(P.F.slice(0, 2))); })();
