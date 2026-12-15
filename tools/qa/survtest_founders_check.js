// tools/qa/survtest_founders_check.js — 3D.530 (W319; owner, 15 Dec: "Put the character into the character test in the game"): the four founders on the Survivor test page.
// Home screen -> Tests folder -> Survivor test opens it; Marcus / Lena / Ben / Amy each show their headpiece and no toon hair, outfits and a helmet apply,
// the clip buttons play on them, a newcomer can stand beside (same clothes), Newcomer still works; three phone sizes.
// Env: ZH_NOSERVER=1; SF_OUT=<dir> writes runs/ui_samples/survtest_founders.png (one founder in an outfit + hat) and a picture per size.
const Q = require('./lib'), fs = require('fs'), path = require('path');
const fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const tap = (p, sel) => p.evaluate((sel) => document.querySelector(sel).click(), sel);
const OUT = process.env.SF_OUT || '';
(async () => {
  const b = await Q.launch();
  for (const [w, h] of [[390, 760], [360, 640], [430, 900]]) {
    const p = await Q.page(b, { w, h, look: 'phone', expose: 'SVT_GROUPS' }), T = w + 'x' + h + ': ';
    // from the home screen: Tests folder -> Survivor test
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptBox'), null, { timeout: 90000 }); await p.waitForTimeout(4000);
    await p.evaluate(() => { const B = document.getElementById('ptBox'); B.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); 
    if (!(await p.$('#ptTests'))) { await p.mouse.move(w / 2, h * .42); await p.mouse.down(); await p.waitForTimeout(2500); await p.mouse.up(); await p.waitForTimeout(500); }
    await tap(p, '#ptTests'); await p.waitForTimeout(400);
    const names = await p.evaluate(() => [...document.querySelectorAll('#ptSheet .ptR b')].map((e) => e.innerText)); ck(names.includes('Survivor test'), T + 'the Tests folder lists the Survivor test (' + names + ')');
    await p.evaluate(() => [...document.querySelectorAll('#ptSheet .ptR')].find((e) => /Survivor test/.test(e.innerText)).click());
    await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && document.getElementById('svtNext') && ZH.S.sv.some((q) => q.svt) && ZH3D.pClip(ZH.S.sv.find((q) => q.svt)), null, { timeout: 250000 }); await p.waitForTimeout(3000);
    ck(await p.evaluate(() => /svt=1/.test(location.search)), T + 'the page opened from the Tests folder');
    const st = () => p.evaluate(() => { const q = ZH.S.sv.find((x) => x.svt), a = ZH3D.people().get(q), c = ZH3D.pClip(q), hid = q.eq && q.eq.head; return { name: q.name, founder: q.founder || null, head: !!(a && a.fhead), hname: a && a.fhead && a.fhead.name, hair: a ? (a.hair || []).length : -1, noHead: !!(a && a.skin.some((n) => n.geometry.userData.noHead)), hat: !!(a && a.hat), outKey: a && a.outKey || '', hasOutfit: !!(a && a.outfit), clip: c && c.clip, want: q.show.clip, n: ZH.S.sv.filter((x) => x.svt || x.svt2).length, hid }; });
    const bar = () => p.evaluate(() => { const d = document.getElementById('zooPanel').getBoundingClientRect(); const bad = [...document.querySelectorAll('#zooPanel button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.offsetParent && (r.height < 28) && !e.closest('.zrow'); }).length; return { top: d.top, h: d.height, w: d.width, vw: innerWidth, vh: innerHeight, over: document.getElementById('zooPanel').scrollWidth > d.width + 1, bad }; });
    let L = await bar(); ck(L.h < L.vh * .45 && !L.over && L.w <= L.vw, T + 'the panel is ' + Math.round(L.h) + ' px of ' + L.vh + ' (under 45%) and fits the width'); let s0 = await st(); ck(s0.n === 1 && !s0.head, T + 'it opens on a newcomer, no founder head');
    const names4 = ['Marcus', 'Lena', 'Ben', 'Amy'];
    for (const n of names4) {
      await tap(p, '.zt[data-w="' + n + '"]'); await p.waitForTimeout(w === 390 ? 4500 : 3500); const s = await st();
      ck(s.name === n && s.founder === n && s.head && s.hname === 'headpiece' && s.noHead && s.hair === 0, T + n + ' shows the headpiece, body without its own head, no toon hair (' + JSON.stringify({ f: s.founder, h: s.head, nh: s.noHead, hair: s.hair }) + ')');
      if (w !== 390) continue;
      for (const c of ['run', 'melee_swing_a', 'melee_swing_c', 'melee2h_swing_a', 'work_chop', 'sit']) { await p.evaluate((c) => { const g = ZH.SVT_GROUPS.findIndex((x) => x[1].includes(c)); document.querySelector('.zt[data-g="' + g + '"]').click(); document.querySelector('.zc[data-c="' + c + '"]').click(); }, c); await p.waitForTimeout(600); const k = await st(); ck(k.clip === c && k.head, T + n + ' plays ' + c + (k.clip === c ? '' : ' (got ' + k.clip + ')')); }
    }
    if (w === 390) {
      // Ben: outfit + helmet
      await tap(p, '.zt[data-w="Ben"]'); await p.waitForTimeout(3000);
      const tabs = await p.evaluate(() => [...document.querySelectorAll('.zt[data-g]')].sort((a, b) => a.dataset.g - b.dataset.g).map((e) => e.innerText)); ck(tabs.slice(-2).join() === 'Outfits,Hats', T + 'tabs: ' + tabs.slice(-2) + ' (the two first on the row)'); ck(await p.evaluate(() => [...document.querySelectorAll('.zt[data-g]')].slice(0, 2).map((e) => e.innerText).join() === 'Outfits,Hats'), T + 'Outfits and Hats lead the tab row');
      await tap(p, '.zt[data-g="' + (tabs.length - 2) + '"]'); await p.waitForTimeout(300);
      const arm = await p.evaluate(() => [...document.querySelectorAll('#svtRow .zc')].map((e) => e.dataset.id).filter(Boolean)); ck(arm.length >= 23, T + arm.length + ' outfits listed (23 or more)');
      let bad = [];
      for (const id of arm) { await p.evaluate((id) => document.querySelector('#svtRow .zc[data-id="' + id + '"]').click(), id); await p.waitForTimeout(250); const a = await p.evaluate((id) => { const q = ZH.S.sv.find((x) => x.svt); return q.eq.armor === id && document.querySelector('#svtRow .zc.on').dataset.id === id; }, id); if (!a) bad.push(id); }
      ck(!bad.length, T + 'each outfit button puts its outfit on' + (bad.length ? ' (not: ' + bad + ')' : ''));
      await p.evaluate(() => document.querySelector('#svtRow .zc[data-id="hoodie"]').click()); await p.waitForTimeout(2500); let s = await st(); ck(s.head && s.outKey === 'hoodie' && s.hasOutfit && s.hair === 0, T + 'Ben in the Hoodie: outfit and own head, no toon hair');
      await tap(p, '.zt[data-g="' + (tabs.length - 1) + '"]'); await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('#svtRow .zc[data-id="swathelm"]').click()); await p.waitForTimeout(2500); s = await st(); ck(s.hat && s.hid === 'swathelm' && s.head, T + 'Ben in the SWAT helmet: helmet on, own head');
      // beside
      await tap(p, '#svtBeside'); await p.waitForTimeout(5000);
      const two = await p.evaluate(() => { const A = ZH.S.sv.filter((x) => x.svt || x.svt2), f = A.find((x) => x.svt), n = A.find((x) => x.svt2), a = n && ZH3D.people().get(n); return { n: A.length, nc: !!n && !n.founder, same: !!n && n.eq.armor === f.eq.armor && n.eq.head === f.eq.head, nhead: !!(a && a.fhead), nhat: !!(a && a.hat), clips: A.map((x) => ZH3D.pClip(x) && ZH3D.pClip(x).clip) }; });
      ck(two.n === 2 && two.nc && two.same && !two.nhead && two.nhat && two.clips[0] === two.clips[1], T + 'a newcomer stands beside in the same outfit and helmet, with his own toon head, same clip ' + JSON.stringify(two));
      await tap(p, '.zt[data-w="Amy"]'); await p.waitForTimeout(4500); await tap(p, '.zt[data-g="' + (tabs.length - 2) + '"]'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#svtRow .zc[data-id="knight"]').click());
      await p.evaluate(() => { document.querySelector('.zt[data-g="0"]').click(); document.querySelector('.zc[data-c="idle"]').click(); }); await p.waitForTimeout(3500);
      if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, 'survtest_founders_amy_beside.png') }); }
      // Newcomer still works
      await tap(p, '.zt[data-w=""]'); await p.waitForTimeout(3500); s = await st(); ck(!s.founder && !s.head && s.n === 1, T + 'Newcomer again: no founder head, one person'); await tap(p, '#svtSex'); await p.waitForTimeout(3500); s = await st(); ck(s.n === 1 && !s.head, T + 'the Man/Woman button still works on a newcomer');
      if (OUT) { await tap(p, '.zt[data-w="Marcus"]'); await p.waitForTimeout(3500); await tap(p, '#svtBeside'); await p.waitForTimeout(300); await tap(p, '#svtBeside'); await p.waitForTimeout(3500); await tap(p, '.zt[data-g="' + (tabs.length - 2) + '"]'); await p.evaluate(() => document.querySelector('#svtRow .zc[data-id="jacket"]').click()); await tap(p, '.zt[data-g="' + (tabs.length - 1) + '"]'); await p.evaluate(() => document.querySelector('#svtRow .zc[data-id="cap"]').click()); await tap(p, '.zt[data-g="0"]'); await tap(p, '#svtTurn'); await p.waitForTimeout(3500); await p.screenshot({ path: path.join(OUT, 'survtest_founders_' + w + '.png') }); }
    } else if (OUT) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, 'survtest_founders_' + w + '.png') }); }
    L = await bar(); ck(L.h < L.vh * .5 && !L.over, T + 'the panel still fits at the end (' + Math.round(L.h) + ' of ' + L.vh + ')');
    ck(!p.errs.length, T + 'no page errors' + (p.errs.length ? ': ' + p.errs[0] : '')); await p.close();
  }
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all ok'); process.exit(fails.length ? 1 : 0);
})();
