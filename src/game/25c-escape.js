/* ---------------- 24 Dec: the escape is played, not only watched (Sik Fai, on the plan "A new first 10 minutes": "Yes, build both parts") ----------------
   Two pieces of play inside the opening's scenes, which keep their order and their words. A shot with play: fn runs fn(C) when its turn comes; that returns a step(dt),
   called every frame until it answers false. No letterbox bars meanwhile (#cutBox.play). Skip works all along.
   - scHold: the camp's gap. Every tap throws a stone: the nearest zombie is hit there and then (a thud, a burst, a splash, it reels back), three hits drop it, and Marcus and
     Lena go for the one you hit while Amy and Ben grab the packs. A tap on nothing kicks up dust, so no tap is ever silent (25 Dec, owner: "I click but there isn't any
     feedback"). It ends when the packs are ready and cannot be lost; nobody has to tap (the two hit whatever comes close).
   - scSearch: the Route 9 truck. Two bats and two jackets, one tap gives them to Marcus and Lena (by itself after SC_WAIT). They keep them in the town (S.escG; S.truck is Greenwater's rescue truck).
   Check: tools/qa/escape_check.js */
const SC_HOLD = { secs: 24, per: .05, posts: { Marcus: [34.3, 4.5], Lena: [34.5, 3.4] }, line: 34.9, car: 35.7, spd: .0085, hits: 3, max: 40, every: 2300, min: 3, soon: 250, far: 36.9, haste: 2, reel: 430, back: .34 }, SC_WAIT = 25000;
/* Skip moves down to the thumb when a played piece starts: whoever was tapping the talk along must not hit it by accident. It takes nothing for the first 1.5 s, nor while that tapping goes on. The question is guarded the same way: a second tap on Skip must not answer it */
let scQuiet = 0; const scSkipHeld = () => { const now = performance.now(); if (!S.cut || !(S.cut.pickFn || document.querySelector('#cutBox.play')) || now >= scQuiet) return false; scQuiet = Math.max(scQuiet, now + 700); return true; };
const scPlayUi = (html) => { const box = document.getElementById('cutBox'); if (!box) return null; scQuiet = performance.now() + 1500; box.querySelectorAll('.ocNote').forEach((e) => e.remove()); box.classList.add('play'); const e = document.createElement('div'); e.className = 'scPl'; e.innerHTML = html; box.appendChild(e); return e; };
function scPlayOff() { const box = document.getElementById('cutBox'); if (box) { box.classList.remove('play'); box.querySelectorAll('.scPl').forEach((e) => e.remove()); } }
const scHcard = (who, t, b) => `<div class="scHc"><div class="lsTop">${hvFace(who, 34)}<span class="lsAsk">${who}: ${esc(t)}</span></div><b class="scDo">${esc(b)}</b></div>`;
function scHold(C) {
  const el = scPlayUi(scHcard('Marcus', 'Hold them at the gap! Amy and Ben need a minute.', 'Tap the zombies to hit them!') + '<i class="scRing"></i><div class="scPk">Packs ready<span><i></i></span></div>'), H = { t: 0, next: 0, made: 0, kills: 0, led: 0, taps: 0, tgt: null }; H.thrown = 0; C.hold = H; if (C.passers) C.passers();
  const two = ['Marcus', 'Lena'].map((n) => ({ q: sceneWho(n), post: { x: SC_HOLD.posts[n][0], y: SC_HOLD.posts[n][1] }, cd: 0, hit: 0, z: null }));
  const live = () => C.zs.filter((z) => z.hp > 0), at = (z) => { try { const p = ZH3D.screenOf(z.w.x, z.w.y, .6); const r = cv.getBoundingClientRect(); return p && { x: r.left + p.x * r.width, y: r.top + p.y * r.height, edge: p.x > .86, on: p.x > .06 && p.x < .94 && p.y > .05 && p.y < .95 }; } catch (e) { return null; } };
  const add = (x, y) => { scWalkers(C, [[x, y]]); const z = C.zs[C.zs.length - 1]; z.hits = SC_HOLD.hits; z.lane = y; z.spd = SC_HOLD.spd * (1 + (H.made % 3) * .12); H.made++; };
  [[36, 5.2], [37, 2.9], [38.1, 5.25]].forEach(([x, y]) => add(x, y));
  if (el) el.addEventListener('pointerdown', (e) => { let best = null, bd = 74; for (const z of live()) { const p = at(z); if (!p) continue; const d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < bd) { bd = d; best = z; } } H.taps++; const p = best && at(best); if (!best) { pop(e.clientX, e.clientY, 'dust'); SFX('click'); return; } H.tgt = best; H.thrown++; hit(best, p); });
  /* the green wreck stands in the road from x 35 on, between y 3.3 and 4.8: whoever changes sides goes round its nose */
  const round = (a, to) => { const m = Math.abs(to.y - a.y) > .4; if (m && a.x > 35.05) return { x: 34.95, y: a.y }; if (m && to.x > 35.05) return { x: 34.95, y: to.y }; return to.x > 35.05 && to.y > 3.3 && to.y < 4.8 ? { x: 35.05, y: to.y } : to; };
  const pop = (x, y, c, t) => { if (!el) return; const b = document.createElement('div'); b.className = 'scPop ' + c; b.style.left = x + 'px'; b.style.top = y + 'px'; b.innerHTML = '<u></u>' + (c === 'dust' ? '' : [0, 1, 2, 3, 4, 5, 6].map((i) => `<i style="transform:rotate(${i * 51 + (H.taps * 23) % 50}deg)"><s></s></i>`).join('')) + (t ? `<b>${t}</b>` : ''); el.appendChild(b); setTimeout(() => b.remove(), 620); };
  const fall = (z, led) => { z.hp = 0; H.kills++; delete z.act; const i = S.z.indexOf(z); if (i >= 0) S.z.splice(i, 1); SFX('kill'); if (H.tgt === z) H.tgt = null; if (led) { H.led++; const b = el && el.querySelector('.scPk'); if (b) { b.classList.remove('up'); void b.offsetWidth; b.classList.add('up'); } } };   /* off the list: it falls where it stands (js/render3d.js). led: the ones the player had a hand in; each brings the packs nearer */
  const reel = (z, back) => { z.hitT = 9; z.hp = Math.max(1, z.hp - 1); const x0 = z.w.x; z.w.x += back; if ((at(z) || {}).edge) z.w.x = x0;   /* never knocked out of the picture */ z.reel = SC_HOLD.reel; z.act = 'jolt'; z.actN = (z.actN || 0) + 1; };
  const hit = (z, p) => { z.hits--; z.mine = 1; reel(z, SC_HOLD.back); SFX('hit'); try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { /* no buzz */ } const down = z.hits <= 0; if (p) pop(p.x, p.y, down ? 'big' : 'hit', down ? 'Down!' : ''); if (down) fall(z, 1); };   /* the player's own hit, in the frame of the tap */
  const strike = (F, z) => { z.hits--; reel(z, .12); SFX('hit'); const p = at(z); if (p && p.on) pop(p.x, p.y, 'hit small'); if (z.hits <= 0) fall(z, z.mine); };
  C.playEnd = () => { for (const F of two) { F.q.target = null; F.q.mode = 'cutIdle'; F.q.moving = false; } };   /* Skip: the packs are ready (sceneSkip) */
  return (dt) => {
    H.t += dt; const L = live(), k = Math.min(1, H.t / 1000 / SC_HOLD.secs + H.led * SC_HOLD.per);
    if ((H.t > H.next + SC_HOLD.every || (L.length < SC_HOLD.min && H.t > H.next + SC_HOLD.soon)) && L.length < 5 && H.made < SC_HOLD.max) { H.next = H.t;   /* never an empty road to tap on */ add(L.length < SC_HOLD.min ? 38.2 : 39.6, [5.25, 2.9, 5.45][H.made % 3]); }   /* two of three come down the near side of the wreck, where they are easy to see */
    for (const z of L) { const near = two.map((F) => F.q).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w))[0], d = dist(near.w, z.w); z.pv = { ...z.w }; if (z.reel > 0) { z.reel -= dt; z.moving = false; z.mode = 'zchase'; if (z.reel <= 0) delete z.act; continue; }   /* knocked back: it needs a moment */
      if (d < .75 || z.w.x <= SC_HOLD.line) { z.moving = false; z.mode = 'zattack'; z.target = near; } else { z.mode = 'zchase'; z.moving = true; const to = d < 2 && z.w.x <= SC_HOLD.car ? round(z.w, near.w) : z.w.x > SC_HOLD.car ? { x: SC_HOLD.car - .1, y: z.lane } : { x: SC_HOLD.line, y: z.lane > 4 ? 4.5 : 3.4 }; stepToward(z, to, z.spd * (z.w.x > SC_HOLD.far || (at(z) || {}).edge ? SC_HOLD.haste : 1) * dt / 16.67)   /* they hurry into the picture, then slow down */; } }
    for (const F of two) { const q = F.q; q.pv = { ...q.w }; F.cd -= dt;
      if (F.hit > 0 && (F.hit -= dt) <= 0 && F.z && F.z.hp > 0 && dist(q.w, F.z.w) < 1.2) strike(F, F.z);
      let z = H.tgt && H.tgt.hp > 0 ? H.tgt : null; if (!z || z.w.x > 36.4) z = L.filter((o) => o.hp > 0 && dist(o.w, F.post) < 1.7).sort((a, b) => dist(a.w, q.w) - dist(b.w, q.w))[0] || z;   /* the one you picked is still far off: whoever is near first */
      const go = z ? { x: Math.min(SC_HOLD.car, z.w.x - .55), y: z.w.y + (F === two[0] ? .22 : -.22) } : F.post, to = round(q.w, go), d = Math.hypot(to.x - q.w.x, to.y - q.w.y);
      if (d > .12 && !(z && dist(q.w, z.w) < .8)) { if (F.cd <= 250) { q.mode = 'cutRun'; q.target = null; q.faceW = null; stepToward(q, round(q.w, go), SC_RUN * 1.15 * dt / 16.67); } }
      else { q.moving = false; if (z && dist(q.w, z.w) < 1.2) { q.target = z; q.mode = 'attack'; if (F.cd <= 0) { F.cd = H.tgt === z ? 480 : 950; F.hit = 240; F.z = z; } } else { q.mode = 'cutIdle'; q.target = null; q.faceW = { x: 40, y: q.w.y }; } } }
    if (el) { el.querySelector('.scPk span i').style.width = Math.round(k * 100) + '%'; const r = el.querySelector('.scRing'), z = (H.tgt && H.tgt.hp > 0 && (at(H.tgt) || {}).on && H.tgt) || L.filter((o) => o.hp > 0 && (at(o) || {}).on).sort((a, b) => a.w.x - b.w.x)[0], p0 = z && at(z), p = p0 && p0.on ? p0 : null; r.style.display = p ? '' : 'none'; r.classList.toggle('set', !!z && z === H.tgt); if (p) { r.style.left = p.x + 'px'; r.style.top = p.y + 'px'; }
      const w = H.kills ? `${H.kills} down. Keep hitting!` : 'Tap the zombies to hit them!', b = el.querySelector('.scDo'); if (b.textContent !== w) b.textContent = w; }
    if (k < 1) return true; for (const F of two) { F.q.target = null; F.q.mode = 'cutIdle'; F.q.moving = false; } scPlayOff(); return false;
  };
}
function truckGive() { if (S.escG) return; S.escG = 1; lesGearGift(); for (const n of ['Marcus', 'Lena']) { const q = sceneWho(n); if (q) for (const id of ['bat', 'jacket']) if ((S.inv || {})[id]) equip(q, id); } SFX('reward'); }
function scSearch(C) {
  const ic = (id) => (window.ZHItemIcons && ZHItemIcons.has(id) ? ZHItemIcons.svg(id, 46) : ''), row = (id, n, v) => `<div class="scIt"><span>${ic(id)}</span><b>${n}</b><small>${v}</small></div>`; let t = 0, done = 0;
  const el = scPlayUi(`<div class="scTr"><h3>In the truck</h3>${row('bat', '2 Baseball Bats', 'ATK ' + ITEMS.bat.atk)}${row('jacket', '2 Work Jackets', 'DEF ' + ITEMS.jacket.def)}<button class="scGo" id="scGive">Give them to Marcus and Lena</button></div>`); SFX('event');
  const give = () => { if (done) return; done = 1; truckGive(); if (el) el.remove(); }; if (C) C.playEnd = give; if (el) el.querySelector('#scGive').onclick = (e) => { e.stopPropagation(); give(); };
  return (dt) => { t += dt; if (!done && (!el || t > SC_WAIT)) give(); if (!done) return true; scPlayOff(); return false; };
}
