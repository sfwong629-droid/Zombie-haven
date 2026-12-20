// tools/qa/ui_crawl.js LEVEL OUT [sizes] — overnight UI hunt (20 Dec): loads a test town (assets/testtowns/L<LEVEL>.json, through the title's
// Test towns button) in the game's own look (the phone look), and at each phone size opens every screen it can reach: the main view, the menus,
// every More app, then one tap deeper on each row / tab / chip inside each of them (risky buttons skipped: title, load, delete, sell, demolish...),
// then the Test sheet's jumps (boss night, everyone down, raiders, a newcomer, a stronghold) with the main view and Needs you after each.
// On every screen: ui_audit.js's checks (COVERED, NOTAP, SMALL, OFFSCREEN, CLIPPED, OVERLAP, TEXTCUT, NOHANDLER) plus
//   BADTEXT  undefined / NaN / [object / "null" in the words on screen
//   TEXTOFF  words (not a control) drawn past the screen's edge, outside anything that scrolls sideways
//   TXTLAP   two pieces of words drawn over each other
//   STUCK    after closing everything a card, panel or pop-up is still on screen
// A picture of every screen (jpg) and report.json / report.md in OUT. sizes: "390x844,360x640,320x568,393x852" (the default).
// Serve the repo first (ZH_BASE) or set ZH_NOSERVER=1. Slow: about 20 minutes a size in the cloud.
const Q = require('./lib'); const fs = require('fs'), path = require('path'); const { audit, MARK } = require('./ui_audit');
const LV = process.argv[2] || '20', OUT = process.argv[3] || 'runs/ui_crawl_L' + LV;
const SIZES = (process.argv[4] || '390x844,360x640,320x568,393x852').split(',').map((s) => s.split('x').map(Number));
const DEEP = +(process.env.ZH_DEEP || 25);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const RISKY = /title|main menu|quit|new game|delete|erase|\bload\b|import|export|copy text|restart|reset|backup|demolish|dismiss|exile|kick|turn away|sell|abandon|give up|surrender|retire|log ?out|phone look|look\b|reload|update|scrap it|tear down|take down|send away|enter|start practice|start\b|evacuate|retreat now|release|fire\b|let go|clear all|share|download|survivor pictures|music|sound|slow down|1× on|animation tracker|ink outlines|swearing|night lights/i;   /* 20 Dec: the Animation tracker covered every screen after Settings */

function extra() {   /* runs in the page: words-only checks */
  const VW = innerWidth, VH = innerHeight, out = [];
  const shown = (e) => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } return true; };
  const name = (e) => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; const c = (typeof e.className === 'string' ? e.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2); if (c.length) s += '.' + c.join('.'); return s; };
  const leaves = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = n.textContent.trim(); if (!t) continue; const e = n.parentElement; if (!e || /SCRIPT|STYLE|NOSCRIPT/.test(e.tagName) || e.closest('.__aud')) continue; const rg = document.createRange(); rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter((r) => r.width > 1 && r.height > 1); if (!rs.length) continue; if (!shown(e)) continue; leaves.push({ n, e, t, rs }); }
  const seen = new Set(); const add = (kind, e, t, extra, r) => { const k = kind + '|' + name(e) + '|' + t.slice(0, 30); if (seen.has(k)) return; seen.add(k); out.push({ kind, el: `${name(e)} "${t.slice(0, 40)}"`, extra, box: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : [0, 0, 0, 0] }); };
  const onTop = (L, r) => { const x = Math.min(Math.max((r.left + r.right) / 2, 0), VW - 1), y = Math.min(Math.max((r.top + r.bottom) / 2, 0), VH - 1); const h = document.elementFromPoint(x, y); return h && (h === L.e || L.e.contains(h) || h.contains(L.e)); };
  for (const L of leaves) {
    if (/\bundefined\b|\bNaN\b|\[object|(^|\s)null(\s|$)|Infinity/.test(L.t)) add('BADTEXT', L.e, L.t, 'words: ' + L.t.slice(0, 80), L.rs[0]);
    for (const r of L.rs) { if (r.bottom < 0 || r.top > VH) continue; if (r.right > VW + 1 || r.left < -1) { let sc = false; for (let a = L.e; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/auto|scroll/.test(cs.overflowX)) { sc = true; break; } if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const ar = a.getBoundingClientRect(); if (ar.right <= VW + 1 && ar.left >= -1) { sc = true; break; } } } if (!sc && onTop(L, { left: Math.max(r.left, 0), right: Math.min(r.right, VW), top: r.top, bottom: r.bottom })) add('TEXTOFF', L.e, L.t, `${Math.round(r.left)} to ${Math.round(r.right)} on a ${VW} px screen`, r); } }
  }
  const vis = leaves.filter((L) => L.rs.some((r) => r.bottom > 0 && r.top < VH && r.right > 0 && r.left < VW && onTop(L, r)));
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const A = vis[i], B = vis[j]; if (A.e === B.e || A.e.contains(B.e) || B.e.contains(A.e)) continue;
    for (const a of A.rs) for (const b of B.rs) { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 4 && h > Math.min(a.height, b.height) * 0.35) { const x = Math.max(a.left, b.left) + w / 2, y = Math.max(a.top, b.top) + h / 2; const hh = document.elementFromPoint(x, y); add('TXTLAP', A.e, A.t, `drawn over "${B.t.slice(0, 30)}" (${name(B.e)}) by ${Math.round(w)}x${Math.round(h)} px; on top: ${hh ? name(hh) : '?'}`, a); } } }
  return out;
}
function stuck() {   /* runs in the page after everything is closed */
  const vis = (e) => { if (!e) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight; };
  const out = []; const ip = document.getElementById('infoPanel'); if (ip && ip.classList.contains('show') && vis(ip)) out.push('infoPanel "' + (document.getElementById('it') || {}).textContent + '"');
  document.querySelectorAll('#eventModal > *').forEach((e) => { if (vis(e)) out.push('eventModal ' + (e.className || e.tagName) + ' "' + e.innerText.replace(/\s+/g, ' ').slice(0, 50) + '"'); });
  const ap = document.getElementById('alertPop'); if (ap && vis(ap) && ap.classList.contains('show')) out.push('alertPop');
  return out;
}
const sig = () => { const ip = document.getElementById('infoPanel'), em = document.getElementById('eventModal'); const o = ip && ip.classList.contains('show') ? ((document.getElementById('it') || {}).textContent || '') + '|' + (document.getElementById('ib') || {}).innerText : ''; return (o + '|' + (em ? em.innerText : '') + '|' + [...document.querySelectorAll('.phSeg .on, .on[data-tab], .phChips .on')].map((e) => e.textContent).join(',')).replace(/\d+/g, '#').replace(/\s+/g, ' ').slice(0, 600); };
function targets() {   /* runs in the page: things to tap one level down, inside the open panel or card */
  const roots = [document.getElementById('ib'), document.getElementById('eventModal'), document.querySelector('#alertPop.show'), document.querySelector('.ttSheet, #ttSheet')].filter(Boolean);
  const vis = (e) => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const out = []; for (const R of roots) for (const e of R.querySelectorAll('button, [onclick], [data-tt], [data-tab], [role=button], .moApp, .phRow, .row, a[href]')) { if (!vis(e) || e.disabled) continue; if (e.closest('.ph')) continue; const t = (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 50); out.push(t || e.tagName + '#' + e.id + '.' + e.className); }
  return out;
}
(async () => { fs.mkdirSync(OUT, { recursive: true });
  let b, p; const boot = async () => { b = await Q.launch(); p = await Q.page(b, { w: SIZES[0][0], h: SIZES[0][1], look: 'glass', expose: 'OPTS, showGuide, showLog, showJobs, showSettings, showMore, radio, applyLook, saveOpts, ttSheet, showWallet, showFiles, showFM, showMemories, showTrader, showCC, showValley, phoneOn' });
  await p.addInitScript(MARK);
  if (process.env.ZH_INSETS) {   /* 20 Dec: the owner's iPhone, faked as in insets_check.js (notch 59 px, home bar 34 px, iOS's short 100dvh) */
    const fake = (t) => t.replace(/env\(\s*safe-area-inset-top\s*(,[^)]*)?\)/g, '59px').replace(/env\(\s*safe-area-inset-bottom\s*(,[^)]*)?\)/g, '34px').replace(/env\(\s*safe-area-inset-(left|right)\s*(,[^)]*)?\)/g, '0px').replace(/100dvh/g, 'calc(100dvh - 59px)');
    const EXP = 'OPTS, showGuide, showLog, showJobs, showSettings, showMore, radio, applyLook, saveOpts, ttSheet, showWallet, showFiles, showFM, showMemories, showTrader, showCC, showValley, phoneOn';
    await p.route(/\.css(\?|$)/, async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: fake(await res.text()) }); });
    await p.route(/js\/game\.js/, async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: fake(await res.text()).replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ' + EXP + ',') }); });
    await p.route(/index\.html|\/(\?|$)/, async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: fake(await res.text()) }); }); }
  await p.goto(Q.BASE + '/index.html?3d=1'); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message.slice(0, 120)));
  await p.waitForSelector('#tTT', { state: 'attached', timeout: 150000 }); await p.waitForTimeout(4000); await p.evaluate(() => document.getElementById('tTT').click()); await p.waitForSelector(`[data-tt="${LV}"]`, { timeout: 60000 }); await p.waitForTimeout(800); await p.evaluate((lv) => document.querySelector(`[data-tt="${lv}"]`).click(), LV);   /* 3D.585: the title's Test towns button is hidden behind the phone title's Tests sheet: click it in the page */
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 200000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 120000 }).catch(() => {});
  await p.waitForTimeout(3000); for (let i = 0; i < 4; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((b) => /no more tips/i.test(b.textContent)); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(400); }
  await p.evaluate(() => { ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); }); await p.waitForTimeout(1500);   /* the title's Test towns button shows only in the Glass look's title; the game itself is played in the phone look */
  log('town', JSON.stringify(await p.evaluate(() => ({ b: ZH.BUILD_TAG, lvl: ZH.S.lvl, day: ZH.S.day, pop: ZH.S.sv.length, phone: ZH.phoneOn() }))));
  }; await boot();   /* 20 Dec: boot again if the page dies (a page sometimes closes itself after many menus) */
  const ev = (fn, a) => p.evaluate(fn, a).catch((e) => log('  (skipped: ' + e.message.split('\n')[0].slice(0, 100) + ')'));
  const close = async () => { await ev(() => { try { ZH.closeP(); } catch (e) {} try { if (window.ZH3D && ZH3D.track && ZH3D.track.on) { const t = document.getElementById('stTrack'); if (ZH3D.trackPanel) ZH3D.trackPanel(false); ZH3D.track.on = false; const tp = document.getElementById('trkPanel') || document.querySelector('#trkRows') && document.querySelector('#trkRows').parentElement; if (tp) tp.style.display = 'none'; } } catch (e) {} const x = document.querySelector('#alertPop .apX'); if (x) x.click(); document.querySelectorAll('#eventModal .evX').forEach((x) => x.click()); for (let i = 0; i < 40; i++) { const mx = document.querySelector('#eventModal .mmX'); if (!mx) break; mx.click(); }   /* 20 Dec: a Memories week has its own ✕ (.mmX); weeks opened one after another queued up behind it */ const cc = document.getElementById('ccBox'); if (cc) cc.remove();   /* and the Control Center has none of the usual closes */ const ts = document.getElementById('ttSheet'); if (ts) ts.remove(); }); await p.waitForTimeout(400); await Q.clearCards(p); await p.waitForTimeout(200); };
  const all = [], seen = new Set(); let shotN = 0;
  const capture = async (W, H, nm, force) => { const s = await p.evaluate(sig).catch(() => ''); const key = W + 'x' + H + '|' + s; if (!force && seen.has(key)) return false; seen.add(key);
    const iss = [...(await p.evaluate(audit).catch((e) => [{ kind: 'ERR', el: e.message.slice(0, 80), extra: '', box: [0, 0, 0, 0] }])), ...(await p.evaluate(extra).catch(() => []))];
    shotN++; const f = `${W}x${H}_${String(shotN).padStart(3, '0')}_${nm.replace(/[^a-z0-9]+/gi, '_').slice(0, 50)}`;
    if (iss.length) await p.evaluate((iss) => { for (const [i, it] of iss.entries()) { const d = document.createElement('div'); d.className = '__aud'; Object.assign(d.style, { position: 'fixed', left: it.box[0] + 'px', top: it.box[1] + 'px', width: it.box[2] + 'px', height: it.box[3] + 'px', outline: '2px solid ' + (/TXTLAP|TEXTOFF|BADTEXT/.test(it.kind) ? 'magenta' : 'red'), zIndex: 99999, pointerEvents: 'none', font: '700 10px sans-serif', color: '#fff' }); d.textContent = i + 1; document.body.appendChild(d); } }, iss).catch(() => {});
    await p.screenshot({ path: path.join(OUT, f + '.jpg'), type: 'jpeg', quality: 70, timeout: 200000 }).catch(() => {}); await ev(() => document.querySelectorAll('.__aud').forEach((d) => d.remove()));
    for (const [i, it] of iss.entries()) all.push({ screen: nm, size: W + 'x' + H, shot: f, n: i + 1, ...it });
    log(f, iss.length, iss.filter((x) => !/COVERED/.test(x.kind)).map((x) => x.kind).join(',')); fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(all, null, 1)); return true; };
  const tapDeep = async (W, H, nm, open) => { await close(); await open(); await p.waitForTimeout(900); await capture(W, H, nm, true); const T = await p.evaluate(targets).catch(() => []);
    let done = 0; for (let i = 0; i < T.length && done < DEEP; i++) { if (RISKY.test(T[i])) continue; await close(); await open(); await p.waitForTimeout(700);
      const ok = await p.evaluate(([i, t]) => { const roots = [document.getElementById('ib'), document.getElementById('eventModal'), document.querySelector('#alertPop.show'), document.querySelector('.ttSheet, #ttSheet')].filter(Boolean); const vis = (e) => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
        const L = []; for (const R of roots) for (const e of R.querySelectorAll('button, [onclick], [data-tt], [data-tab], [role=button], .moApp, .phRow, .row, a[href]')) { if (!vis(e) || e.disabled || e.closest('.ph')) continue; L.push(e); } const e = L[i]; if (!e) return false; const tt = (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 50); if (tt && tt !== t) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, [i, T[i]]).catch(() => false);
      if (!ok) continue; await p.waitForTimeout(900); await Q.clearCards(p).catch(() => {}); if (await capture(W, H, nm + ' > ' + T[i])) done++;
      const gone = await p.evaluate(() => !window.ZH || !ZH.S || !ZH.S.testTown || !!document.querySelector('#slots:not([style*="none"])') && getComputedStyle(document.getElementById('slots')).display !== 'none').catch(() => true); if (gone) { log('LEFT THE TOWN after', nm, '>', T[i]); return 'gone'; } }
    await close(); const st = await p.evaluate(stuck).catch(() => []); if (st.length) { all.push({ screen: nm, size: W + 'x' + H, shot: '', n: 0, kind: 'STUCK', el: st.join('; '), extra: 'still on screen after closing', box: [0, 0, 0, 0] }); log('STUCK', nm, st); } };
  const ROOTS = [
    ['main_view', async () => {}],
    ['people', () => ev(() => ZH.showSurvivors())],
    ['survivor', () => ev(() => ZH.unitPanel(ZH.S.sv.find((q) => q.hp > 0) || ZH.S.sv[0]))],
    ['survivor_down', () => ev(() => { const q = ZH.S.sv.find((q) => q.hp <= 0); if (q) ZH.unitPanel(q); })],
    ['town', () => ev(() => ZH.showTown())],
    ['upgrade', () => ev(() => ZH.showUpgrade())],
    ['build', () => ev(() => ZH.showBuild())],
    ['building_placed', () => ev(() => { const B = ZH.world.buildings.filter((x) => x.type !== 'camp' && !x.site); ZH.showBuildingInfo(B[Math.floor(B.length / 2)] || B[0]); })],
    ['building_workshop', () => ev(() => { const B = ZH.world.buildings.find((x) => /workshop|workbench|lab/i.test(x.type)); if (B) ZH.showBuildingInfo(B); })],
    ['building_camp', () => ev(() => { const B = ZH.world.buildings.find((x) => /camp|lodge|hall/i.test(x.type)); if (B) ZH.showBuildingInfo(B); })],
    ['explore', () => ev(() => ZH.showExpedition())],
    ['needs_you', () => ev(() => { const a = document.getElementById('alertBtn'); if (a) a.click(); })],
    ['inventory', () => ev(() => ZH.showInventory('gear'))],
    ['inventory_sup', () => ev(() => ZH.showInventory('sup'))],
    ['more', () => ev(() => ZH.showMore())],
    ['guide', () => ev(() => ZH.showGuide())],
    ['jobs', () => ev(() => ZH.showJobs())],
    ['log', () => ev(() => ZH.showLog())],
    ['settings', () => ev(() => ZH.showSettings())],
    ['messages', () => ev(() => ZH.showMessages())],
    ['wallet', () => ev(() => ZH.showWallet())],
    ['files', () => ev(() => ZH.showFiles())],
    ['radio_fm', () => ev(() => ZH.showFM(null))],
    ['memories', () => ev(() => ZH.showMemories())],
    ['trader', () => ev(() => ZH.showTrader())],
    ['control_center', () => ev(() => ZH.showCC())],
    ['test_sheet', () => ev(() => ZH.ttSheet('jump'))],
    ['test_tools', () => ev(() => ZH.ttSheet('tools'))],
    ['radio_msg', () => ev(() => ZH.radio('dj', 'A long enough test line to fill the capsule and the card and see whether anything overlaps the close button on a small phone.'))],
    ['choice_card', () => ev(() => ZH.showEventPopup({ x: true, title: '🚨 CAR ALARM', text: 'The dead are close to this wreck. Its alarm still works: set it off and up to 6 nearby zombies shamble over to it.', buttons: [{ label: '🚨 Set it off' }, { label: 'Mark for salvage' }] }))],
  ];
  for (const [W, H] of SIZES) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(1500); await close(); log('== size', W, H);
    for (const [ri, [nm, open]] of ROOTS.entries()) { if (ri < +(process.env.ZH_FROM || 0)) continue;
      if (p.isClosed() || !(await p.evaluate(() => 1).catch(() => 0))) { log('page died: booting again before', nm); all.push({ screen: nm, size: W + 'x' + H, shot: '', n: 0, kind: 'CRASH', el: 'page closed', extra: 'the page died before this screen', box: [0, 0, 0, 0] }); await b.close().catch(() => {}); await boot(); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(1500); await close(); }
      const r = await tapDeep(W, H, nm, open).catch((e) => log('root failed', nm, e.message.slice(0, 120))); if (r === 'gone') break; }
    for (const j of ['boss', 'down', 'roam', 'dayhorde', 'raid', 'guest', 'strong']) { await close(); const m = await p.evaluate((j) => ZH.ttJump(j), j).catch((e) => 'ERR ' + e.message.slice(0, 60)); log('jump', j, String(m).slice(0, 80)); await p.waitForTimeout(2500); await capture(W, H, 'jump_' + j + '_main', true);
      await tapDeep(W, H, 'jump_' + j + '_needs', () => ev(() => { const a = document.getElementById('alertBtn'); if (a) a.click(); })).catch(() => {}); await Q.clearCards(p).catch(() => {}); }
  }
  const by = {}; for (const it of all) { const k = it.kind + '|' + it.el + '|' + String(it.extra).replace(/\d+/g, '#'); (by[k] = by[k] || { kind: it.kind, el: it.el, extra: it.extra, where: [] }).where.push(`${it.shot || it.screen} #${it.n}`); }
  const rows = Object.values(by).sort((a, c) => a.kind.localeCompare(c.kind) || c.where.length - a.where.length);
  fs.writeFileSync(path.join(OUT, 'report.md'), `# UI crawl, test town L${LV}, ${new Date().toISOString().slice(0, 16)}, ${await p.evaluate(() => ZH.BUILD_TAG).catch(() => '?')}\n\n${all.length} findings, ${rows.length} different, ${shotN} screens.\n\n| Kind | Element | Detail (first seen) | Where |\n|---|---|---|---|\n` + rows.map((r) => `| ${r.kind} | ${String(r.el).replace(/\|/g, '/')} | ${String(r.extra).replace(/\|/g, '/')} | ${r.where.slice(0, 5).join('; ')}${r.where.length > 5 ? ` (+${r.where.length - 5})` : ''} |`).join('\n') + '\n');
  log('done', all.length, 'findings', rows.length, 'different', shotN, 'screens; errors:', JSON.stringify(p.errs.slice(0, 5))); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
