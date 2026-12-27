// tools/qa/outfit_check.js — W319: the full outfits (Firefighter coat, Work Jacket, Hoodie, Leather Jacket, Kevlar Vest, Riot Gear, Biker Leathers, Hazmat Suit, Tactical Plate Carrier, SWAT Armor, Military Armor) on a male survivor's own skeleton.
// Serve the repo (python3 -m http.server 8765, or ZH_NOSERVER=1); three.js: npm i three@0.160.0 --no-save in tools/qa.
// Men AND women (OC_SEX=m|f, default both): the woman wears the _f3 file on her own bones; her head and hair stay.
// Per outfit: mesh exists and is bound to the survivor's bones, body geometry is the head-only copy, toon material, no old rigid armour pieces, swaps back, nothing throws.
// Gloves / shoes items: hidden when the outfit has its own (firecoat, riot), still shown when it has not (the other four); a belt is never hidden.
// Pictures at three phone sizes (idle in town, walking, swinging) -> runs/ui_samples/parka_game_sheet.png (rows: outfits, columns: 3 sizes x idle/walk/swing)
const Q = require('./lib'), fs = require('fs'), path = require('path');
const OUT = path.resolve(__dirname, '..', '..', 'runs', 'ui_samples'), TMP = path.join(OUT, 'outfit_tmp'); fs.mkdirSync(TMP, { recursive: true });
const SIZES = [[360, 640], [390, 844], [430, 932]], fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const OUTFITS = [['firecoat', true], ['jacket', false], ['hoodie', false], ['leather', false], ['kevlar', false], ['riot', true], ['biker', true], ['thorns', true], ['bombsuit', true], ['defib', false], ['sheriff', false, true], ['bandolier', false], ['hazmat', true], ['tactical', false, true], ['swatarmor', true], ['military', true], ['raincoat', false, true], ['hivis', false], ['chef', false, true], ['mechanic', false], ['garden', false, true], ['medic', false], ['hockey', false], ['ghillie', false], ['plate', false], ['skisuit', false, true], ['knight', true], ['samurai', true]];   // [id, has its own gloves + boots, (tactical) boots only: a gloves item still shows]   // [armour id, has its own gloves + boots]
(async () => {
  const b = await Q.launch(), shots = [];
  for (const sex of (process.env.OC_SEX || 'mf').split('')) for (const [w, h] of SIZES.filter(([w]) => !process.env.OC_W || process.env.OC_W.split(',').includes(String(w)))) {   /* 3D.520 both sexes */
    const SX = sex === 'f' ? 'F' : 'M';
    const p = await Q.page(b, { w, h, look: '', expose: 'ui' }); await Q.newGame(p); await Q.clearCards(p); await p.waitForFunction(() => !ZH3D.armorsReady || ZH3D.armorsReady(), null, { timeout: 120000 }); await Q.clearCards(p);
    const who = await p.evaluate((sx) => { const S = ZH.S, q = S.sv.find((v) => v.hp > 0 && (sx === 'f') === !!ZH3D.isFem(v)); if (!q) return null; for (const v of S.sv) if (v !== q) v.w = { x: q.w.x + 30, y: q.w.y + 30 }; S.z.length = 0; q.eq = q.eq || {}; q.eq.armor = null; q.eq.weapon = 'bat'; return { id: q.id, name: q.name, founder: !!q.founder }; }, sex);
    ck(!!who, SX + w + ': a ' + (sex === 'f' ? 'female' : 'male') + ' survivor exists'); if (!who) { await p.close(); continue; }
    const get = () => p.evaluate((id) => ZH3D.outfitOf(ZH.S.sv.find((v) => v.id === id)), who.id);
    const look = async (tag) => {
      await p.evaluate(({ id }) => { const q = ZH.S.sv.find((v) => v.id === id); q.mode = 'idle'; q.moving = false; q.path = null; q.target = null; ZH.S.z.length = 0; q.hp = q.max; ZH.cam.z = 5; ZH.centerOn(q.w.x, q.w.y); }, { id: who.id });
      for (let i = 0; i < 4; i++) { await Q.clearCards(p); await p.waitForTimeout(500); }
      await p.evaluate(() => { if (!document.getElementById('ocHide')) { const st = document.createElement('style'); st.id = 'ocHide'; st.textContent = '#eventModal, .liveCard, .newcomer, [class*="wantsIn"], [id*="wants"] { visibility: hidden !important }'; document.head.appendChild(st); } });   // a newcomer / live card must not cover the picture
      const f = path.join(TMP, `${SX}${w}_${tag}.png`); const sp = await p.evaluate((id) => { const q = ZH.S.sv.find((v) => v.id === id); return ZH3D.screenOf(q.w.x, q.w.y, .8); }, who.id), cx = Math.round(sp.x * w), cy = Math.round(sp.y * h), cw = 170, ch = 220;
      await p.screenshot({ path: f, timeout: 200000, clip: { x: Math.max(0, Math.min(w - cw, cx - cw / 2)), y: Math.max(0, Math.min(h - ch, cy - ch / 2)), width: cw, height: ch } }); shots.push({ w, tag: SX + tag, f }); };
    const rendered = {};   // mean colour of the survivor's torso and legs in the walking picture, per armour id
    const poses = async (tag, armor, acc) => { const r = await p.evaluate(async ({ id, armor, acc }) => { const q = ZH.S.sv.find((v) => v.id === id); const s = { ...q, eq: { ...q.eq, armor, acc: acc || null, weapon: 'bat' } };
        const urls = ZH3D.snapSeq(s, { W: 170, H: 220, half: .78, dy: .62, yaw: -.55, frames: [['walk', .2], ['run', .3], ['melee_swing_a', .35]] });
        const im = new Image(); im.src = urls[0]; await im.decode(); const c = document.createElement('canvas'); c.width = 170; c.height = 220; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 90, 170, 90).data; let R = 0, G = 0, B = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; } return { urls, mean: n ? [R / n, G / n, B / n] : null }; }, { id: who.id, armor, acc }); const urls = r.urls; if (!acc) rendered[armor || 'bare'] = r.mean;
      ['walk', 'run', 'swing'].forEach((n, k) => { const f = path.join(TMP, `${SX}${w}_${tag}_${n}.png`); fs.writeFileSync(f, Buffer.from(urls[k].split(',')[1], 'base64')); shots.push({ w, tag: SX + tag + '_' + n, f }); }); };
    const setAcc = async (a, armor) => { await p.evaluate(({ id, a, armor }) => { const q = ZH.S.sv.find((v) => v.id === id); q.eq.acc = a; q.eq.armor = armor; }, { id: who.id, a, armor }); await p.waitForTimeout(1800); return get(); };
    for (const [oid, own, bootsOnly] of OUTFITS) {
      if (process.env.OC_ONLY && !process.env.OC_ONLY.split(',').includes(oid)) continue;
      const T = SX + w + ' ' + oid + ': ';
      await p.evaluate(({ id, oid }) => { const q = ZH.S.sv.find((v) => v.id === id); q.eq.acc = null; q.eq.armor = oid; }, { id: who.id, oid }); await p.waitForTimeout(2500);
      const st = await get();
      ck(st && st.has, T + 'outfit mesh exists on the survivor'); ck(st && st.bound && st.bones >= 19, T + 'bound to a skeleton (' + (st && st.bones) + ' bones)'); ck(st && st.sameSkel, T + "outfit bones are the survivor's own bones");
      { const bd = await p.evaluate((id) => { const a = ZH3D.people().get(ZH.S.sv.find((v) => v.id === id)); return { vis: a.skin[0].visible }; }, who.id);   // 3D.524: a founder has its own head: a gloved outfit hides the body, an ungloved one leaves hands only; a newcomer's body keeps its head (+ hands when ungloved)
        if (who.founder && own) ck(st && !bd.vis, T + 'founder, gloved outfit: the own body is not drawn'); else ck(st && st.headOnly && (who.founder ? st.withHands : true), T + (who.founder ? 'founder: body is hands only (head-only copy)' : 'body geometry is the head-only copy')); } ck(st && st.mat === 'MeshToonMaterial', T + 'toon material (' + (st && st.mat) + ')'); ck(st && !st.arm3d && !st.rigid, T + 'no old rigid armour pieces drawn (arm3d ' + (st && st.arm3d) + ', plates ' + (st && st.rigid) + ')');
      await look(oid + '_idle'); await poses(oid, oid);
      { const lum = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2], t = st && st.texMean, m = rendered[oid];   // the picture must look like the glb's own texture: nothing grey or gold drawn over it
        const ratio = t && m ? lum(m) / lum(t) : 0; ck(ratio > .55 && ratio < 1.3, T + 'rendered colour matches the glb texture (texture lum ' + (t ? lum(t).toFixed(0) : '?') + ', picture lum ' + (m ? lum(m).toFixed(0) : '?') + ', ratio ' + ratio.toFixed(2) + ')'); }
      let o = await setAcc('gloves', oid); const gStat = await p.evaluate((id) => ZH.S.sv.find((v) => v.id === id).eq.acc === 'gloves', who.id);
      ck(gStat, T + 'the gloves item is still equipped (stats count)'); ck(own ? o.has && o.accParts === 0 : o.has && o.accParts > 0, T + (own ? 'gloves item hidden' : 'gloves item still shown') + ' (parts ' + o.accParts + ')');
      o = await setAcc('shoes', oid); ck(own || bootsOnly ? o.has && o.accParts === 0 : o.has && o.accParts > 0, T + (own || bootsOnly ? 'shoes item hidden' : 'shoes item still shown') + ' (parts ' + o.accParts + ')');
      if (!own && oid === 'jacket') await poses(oid + 'S', oid, 'shoes');
      o = await setAcc('belt', oid); ck(o.has && o.accParts > 0, T + 'belt item still shown (parts ' + o.accParts + ')');
      o = await setAcc('gloves', oid); o = await setAcc('gloves', null); ck(o.accParts > 0 && !o.has, T + 'outfit off: gloves item comes back'); await setAcc(null, null);
      const back = await get(); ck(back && !back.has && !back.headOnly, T + 'armour off: outfit gone, full body back');
    }
    { const nid = await p.evaluate((sx) => { for (const nm of ['Tom', 'Zoe', 'Ned', 'Ivy', 'Sam', 'Kate', 'Joe', 'Rose', 'Walt', 'Dana', 'Carl', 'June']) { const q = ZH.mk(nm, 'Farmer', 1, 12, 12, 7); if (ZH3D.isFem(q) !== (sx === 'f')) continue; q.id = 950; ZH.S.sv.push(q); return q.id; } return -1; }, sex); await p.waitForTimeout(2500);
      for (const [oid, gl] of [['firecoat', true], ['hoodie', false]]) { await p.evaluate(({ id, oid }) => { ZH.S.sv.find((v) => v.id === id).eq = { armor: oid }; }, { id: nid, oid }); await p.waitForTimeout(2500);
        const r = await p.evaluate((id) => { const a = ZH3D.people().get(ZH.S.sv.find((v) => v.id === id)); return a ? { vis: a.skin[0].visible, ho: a.skin.some((n) => n.geometry.userData.headOnly), wh: a.skin.some((n) => n.geometry.userData.withHands), nh: a.skin.some((n) => n.geometry.userData.noHead), has: !!a.outfit, fh: !!a.fhead } : null; }, nid);   // 27 Dec: newcomers have a head of their own now too: under a gloved outfit the body hides, as for a founder
        ck(nid > 0 && r && r.has && (r.fh ? r.vis === !gl : r.vis && r.ho && !r.nh && r.wh === !gl), SX + w + ' newcomer in ' + oid + ': body keeps its head' + (gl ? '' : ' and hands') + ' (' + JSON.stringify(r) + ')'); } }
    ck(!p.errs.length, SX + w + ': no page errors' + (p.errs.length ? ' ' + p.errs[0] : '')); await p.close();
  }
  await b.close();
  // the sheet: rows = the five new outfits, columns = per phone size: idle in town, walking, swinging
  const SS = process.env.OC_SHEET === 'f' ? 'F' : 'M';
  if (process.env.OC_SHEET) {
  const p2 = await (await Q.launch()).newPage({ viewport: { width: 1700, height: 1200 } }), cell = 180;
  const rows = OUTFITS.slice(+process.env.OC_FROM || 20).map(([o]) => o).filter((o) => shots.some((x) => x.tag.startsWith(SS + o + '_'))), cells = (o) => SIZES.flatMap(([w]) => [[w, SS + o + '_idle'], [w, SS + o + '_walk'], [w, SS + o + '_swing']]);
  const html = `<body style="margin:0;background:#222;color:#fff;font:13px sans-serif">${rows.map((o) => `<div style="display:flex;gap:4px;margin:4px;align-items:flex-start"><div style="width:60px">${o}</div>${cells(o).map(([w, t]) => { const s = shots.find((x) => x.w === w && x.tag === t); return s ? `<div style="width:${cell}px;height:${Math.round(cell * 1.3) + 16}px;overflow:hidden"><div style="height:16px">${w}px ${t.split('_')[1]}</div><img src="data:image/png;base64,${fs.readFileSync(s.f).toString('base64')}" style="display:block;height:${Math.round(cell * 1.3)}px"></div>` : ''; }).join('')}</div>`).join('')}</body>`;
  await p2.setContent(html); await p2.screenshot({ path: path.join(OUT, 'outfit_check_sheet_' + SS + '.png'), fullPage: true }); await p2.context().browser().close();
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fails.length ? 'FAILED: ' + fails.length : 'ALL OK'); process.exit(fails.length ? 1 : 0);
})();
