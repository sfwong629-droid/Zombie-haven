// tools/qa/sh_chathead_check.js — 3D.527 (W311; owner, 13 Dec: "7 yes"): inside a stronghold or raid map on the phone, the Haven chat head and the
// Search pill are gone, so the squad's bar is free; they come back in town. Three phone sizes. Picture: runs/ui_samples/sh_chathead.png
const Q = require('./sh_lib'), L = require('./lib'), path = require('path');
(async () => { const b = await L.launch(), bad = []; const vis = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; }, sel);
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]]) {
    const p = await Q.open(b, { w, h, look: '', expose: 'hvSend,hvHead,shPanel' }); await L.newGame(p); await p.evaluate(() => { ZH.S.introOff = true; }); await L.clearCards(p);
    await p.evaluate(() => { ZH.S.hvOff = 0; ZH.hvSend('start'); }); await p.waitForTimeout(600);
    const pre = await p.evaluate(() => { const H = ZH.S.hv; return { cur: H.cur, head: H.head }; });
    if (!await vis(p, '#hvHead')) bad.push(`${n}: the chat head does not show in town (the check cannot see the bug) ${JSON.stringify(pre)}`);
    for (const map of ['sh_autumn', 'raid_helix']) { await L.clearCards(p);
      const r = await Q.practice(p, map, 9, 4, true); if (!r.ok) { bad.push(`${n} ${map}: could not start`); continue; } await p.waitForTimeout(2500); await p.evaluate(() => { ZH.hvHead && 0; });
      await p.waitForTimeout(1500);
      const s = await p.evaluate(() => { const q = (x) => { const e = document.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return c.display === 'none' || !r.width ? null : { t: Math.round(r.top), b: Math.round(r.bottom) }; }; return { head: q('#hvHead'), pill: q('#srPill'), cmd: q('#cmdPill'), bar: q('#shPanel'), dock: q('#lmenu') }; });
      if (s.head) bad.push(`${n} ${map}: the chat head is showing ${JSON.stringify(s)}`); if (s.pill) bad.push(`${n} ${map}: the Search pill is showing`); if (!s.bar) bad.push(`${n} ${map}: no stronghold bar`);
      console.log(n, map, JSON.stringify(s));
      if (n === 'phone' && map === 'sh_autumn') await p.screenshot({ path: path.join(__dirname, '../../runs/ui_samples/sh_chathead.png') });
      await p.evaluate(() => { ZH.S.sh = null; ZH.shPanel && ZH.shPanel(); }); await p.waitForTimeout(800); }
    await p.evaluate(() => { ZH.hvHead && ZH.hvHead(); }); await p.waitForTimeout(800);
    if (!await vis(p, '#hvHead')) bad.push(`${n}: the chat head did not come back in town`);
    if (p.errs.length) { console.log('page errors:', p.errs.slice(0, 3)); bad.push(n + ': page errors'); } await p.close(); }
  console.log(bad.length ? 'FAIL:\n  ' + bad.join('\n  ') : 'ok: no chat head or Search pill inside a stronghold or raid (3 phone sizes); back in town'); await b.close(); process.exit(bad.length ? 1 : 0); })();
