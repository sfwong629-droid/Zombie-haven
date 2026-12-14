// tools/qa/outfit_check.js — W319: the Firefighter Turnout Gear outfit on a male survivor's own skeleton.
// Serve the repo (python3 -m http.server 8765, or ZH_NOSERVER=1); three.js: npm i three@0.160.0 --no-save in tools/qa.
// Checks: outfit mesh exists and is bound to the survivor's bones, body geometry is the head-only copy, it swaps back, nothing throws.
// Pictures at three phone sizes (idle, walking, swinging, and bare for comparison) -> runs/ui_samples/fire2_sheet.png (3D.509: plus the gloves / shoes item cases)
const Q = require('./lib'), fs = require('fs'), path = require('path');
const OUT = path.resolve(__dirname, '..', '..', 'runs', 'ui_samples'), TMP = path.join(OUT, 'fire_outfit_tmp'); fs.mkdirSync(TMP, { recursive: true });
const SIZES = [[360, 640], [390, 844], [430, 932]], fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
(async () => {
  const b = await Q.launch(), shots = [];
  for (const [w, h] of SIZES) {
    const p = await Q.page(b, { w, h, look: '', expose: 'ui' }); await Q.newGame(p); await Q.clearCards(p);
    const who = await p.evaluate(() => { const S = ZH.S, q = S.sv.find((v) => v.hp > 0 && !ZH3D.isFem(v)); if (!q) return null; for (const v of S.sv) if (v !== q) v.w = { x: q.w.x + 30, y: q.w.y + 30 }; S.z.length = 0; q.eq = q.eq || {}; q.eq.armor = null; q.eq.weapon = 'bat'; return { id: q.id, name: q.name }; });
    ck(!!who, w + ': a male survivor exists'); if (!who) { await p.close(); continue; }
    const look = async (tag) => {
      await p.evaluate(({ id }) => { const q = ZH.S.sv.find((v) => v.id === id); q.mode = 'idle'; q.moving = false; q.path = null; q.target = null; ZH.S.z.length = 0; q.hp = q.max; ZH.cam.z = 5; ZH.centerOn(q.w.x, q.w.y); }, { id: who.id });
      for (let i = 0; i < 4; i++) { await Q.clearCards(p); await p.waitForTimeout(500); }
      const f = path.join(TMP, `${w}_${tag}.png`); const sp = await p.evaluate((id) => { const q = ZH.S.sv.find((v) => v.id === id); return ZH3D.screenOf(q.w.x, q.w.y, .8); }, who.id), cx = Math.round(sp.x * w), cy = Math.round(sp.y * h), cw = 170, ch = 220;
      await p.screenshot({ path: f, timeout: 200000, clip: { x: Math.max(0, Math.min(w - cw, cx - cw / 2)), y: Math.max(0, Math.min(h - ch, cy - ch / 2)), width: cw, height: ch } }); shots.push({ w, tag, f }); };
    // walking and swinging: the game's own survivor render (same bones, clips, toon material and ink), as the portraits and the gear board use
    const poses = async (tag, armor, acc) => { const urls = await p.evaluate(({ id, armor, acc, w }) => { const q = ZH.S.sv.find((v) => v.id === id); const s = { ...q, eq: { ...q.eq, armor, acc: acc || null, weapon: 'bat' } };
        return ZH3D.snapSeq(s, { W: 170, H: 220, half: .78, dy: .62, yaw: -.55, frames: [['walk', .2], ['run', .3], ['melee_swing_a', .35]] }); }, { id: who.id, armor, acc, w });
      ['walk', 'run', 'swing'].forEach((n, k) => { const f = path.join(TMP, `${w}_${tag}_${n}.png`); fs.writeFileSync(f, Buffer.from(urls[k].split(',')[1], 'base64')); shots.push({ w, tag: tag + '_' + n, f }); }); };
    await look('bare');
    await p.evaluate((id) => { ZH.S.sv.find((v) => v.id === id).eq.armor = 'firecoat'; }, who.id); await p.waitForTimeout(2500);
    const st = await p.evaluate((id) => ZH3D.outfitOf(ZH.S.sv.find((v) => v.id === id)), who.id);
    if (w === SIZES[0][0]) {
      ck(st && st.has, 'outfit mesh exists on the survivor'); ck(st && st.bound && st.bones >= 19, 'outfit is bound to a skeleton (' + (st && st.bones) + ' bones)'); ck(st && st.sameSkel, "outfit bones are the survivor's own bones");
      ck(st && st.headOnly, 'body geometry is the head-only copy'); ck(st && st.mat === 'MeshToonMaterial', 'outfit has the toon material (' + (st && st.mat) + ')'); console.log('   tris: ' + JSON.stringify(st && st.tris));
    }
    await look('idle'); await poses('fire', 'firecoat'); await poses('bare', null);
    // 3D.509: an outfit with its own gloves / boots hides the gloves / shoes item's look (stats still count); without it they show; a belt is never hidden
    const setAcc = async (a, armor) => { await p.evaluate(({ id, a, armor }) => { const q = ZH.S.sv.find((v) => v.id === id); q.eq.acc = a; q.eq.armor = armor; }, { id: who.id, a, armor }); await p.waitForTimeout(1800); return p.evaluate((id) => ZH3D.outfitOf(ZH.S.sv.find((v) => v.id === id)), who.id); };
    let o = await setAcc('gloves', 'firecoat'); ck(o.has && o.accParts === 0 && o.accId === null, w + ': coat + gloves item: the item look is hidden (parts ' + o.accParts + ')');
    const gStat = await p.evaluate((id) => { const q = ZH.S.sv.find((v) => v.id === id); return q.eq.acc === 'gloves'; }, who.id); ck(gStat, w + ': the gloves item is still equipped (its stats still count)');
    await look('idleG');
    o = await setAcc('shoes', 'firecoat'); ck(o.has && o.accParts === 0, w + ': coat + shoes item: the item look is hidden (parts ' + o.accParts + ')');
    o = await setAcc('belt', 'firecoat'); ck(o.has && o.accParts > 0, w + ': coat + belt item: still shown (parts ' + o.accParts + ')');
    await poses('fireG', 'firecoat', 'gloves'); await poses('fireS', 'firecoat', 'shoes');
    o = await setAcc('gloves', null); ck(!o.has && o.accParts > 0, w + ': no coat + gloves item: shown (parts ' + o.accParts + ')');
    await poses('bareG', null, 'gloves');
    o = await setAcc('shoes', null); ck(!o.has && o.accParts > 0, w + ': no coat + shoes item: shown (parts ' + o.accParts + ')');
    await poses('bareS', null, 'shoes');
    o = await setAcc('gloves', 'firecoat'); o = await setAcc('gloves', null); ck(o.accParts > 0, w + ': coat taken off again: gloves item comes back'); await setAcc(null, null);
    await p.evaluate((id) => { ZH.S.sv.find((v) => v.id === id).eq.armor = null; }, who.id); await p.waitForTimeout(2500);
    const back = await p.evaluate((id) => ZH3D.outfitOf(ZH.S.sv.find((v) => v.id === id)), who.id);
    if (w === SIZES[0][0]) { ck(back && !back.has && !back.headOnly, 'armour off: outfit gone, full body back'); }
    ck(!p.errs.length, w + ': no page errors' + (p.errs.length ? ' ' + p.errs[0] : '')); await p.close();
  }
  await b.close();
  // the sheet: rows = phone sizes, columns = bare, idle, walking, swinging (cropped to the middle where the survivor stands)
  const p2 = await (await Q.launch()).newPage({ viewport: { width: 1900, height: 900 } }), cell = 200;
  const rows = SIZES.map(([w]) => shots.filter((s) => s.w === w)), tags = ['bare', 'idle', 'idleG', 'fire_walk', 'fire_swing', 'fireG_walk', 'fireS_swing', 'bareG_walk', 'bareS_swing'];
  const html = `<body style="margin:0;background:#222;color:#fff;font:14px sans-serif">${rows.map((r, i) => `<div style="display:flex;gap:6px;margin:6px">${tags.map((t) => { const s = r.find((x) => x.tag === t); return s ? `<div style="width:${cell}px;height:${Math.round(cell * 1.2) + 18}px;overflow:hidden"><div style="height:18px">${SIZES[i][0]}px ${t}</div><img src="data:image/png;base64,${fs.readFileSync(s.f).toString('base64')}" style="display:block;height:${cell * 1.2}px;image-rendering:auto"></div>` : ''; }).join('')}</div>`).join('')}</body>`;
  await p2.setContent(html); await p2.screenshot({ path: path.join(OUT, 'fire2_sheet.png') }); await p2.context().browser().close();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fails.length ? 'FAILED: ' + fails.length : 'ALL OK'); process.exit(fails.length ? 1 : 0);
})();
