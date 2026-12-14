// tools/qa/outfit_hands_check.js — 3D.521 (W319; owner, 14 Dec: "What is with the arm?"): the survivor's own hands under outfits without gloves.
// For every gloves:false outfit, a man and a woman, a dark-skinned and a light-skinned survivor:
//   - no outfit triangles left on hand / fingers joints; the survivor's body copy keeps head AND hands (withHands)
//   - the sleeve reaches the wrist: gap along the forearm axis between the sleeve end and the body hand start is small
//   - in the picture the hand patch is the survivor's skin (a dark survivor has no pale hand), and the pixels between forearm and hand are all drawn (no hole)
//   - a gloved outfit (firecoat) keeps its own hands: outfit hand triangles are still there, body is the head-only copy
// Env: ZH_NOSERVER=1 (serves THIS worktree) or a server on :8765; OH_ONLY=jacket,chef to limit. Needs `npm i playwright` available.
// Sheet mode OH_SHEET=<dir>: writes close-up cells (front / 3/4, idle / swing) for the sheet outfits into <dir> (run it from the 'before' and the 'after' tree, then tools/qa/outfit_hands_sheet.py).
const Q = require('./lib'), fs = require('fs'), path = require('path');
const FREE = ['jacket', 'hoodie', 'leather', 'kevlar', 'tactical', 'raincoat', 'hivis', 'chef', 'mechanic', 'garden', 'medic', 'hockey', 'ghillie', 'plate', 'skisuit'];
const SHEET = ['jacket', 'hoodie', 'chef', 'hivis', 'raincoat', 'firecoat'], SKIN2 = ['#f8d8c0', '#efc09e', '#d9a077', '#b07a52', '#85553a', '#5a3826'];
const fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, expose: 'ui' }); await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(3000);
  await p.waitForFunction(() => ZH3D.armorsReady && ZH3D.armorsReady(), null, { timeout: 120000 }); await p.waitForTimeout(5000);
  const snap = (o) => p.evaluate(async ({ sex, sk, armor, weapon, yaw, frames, W, H, half, dy }) => {
    const base = ZH.S.sv[0], s = { ...base, id: 7000 + sk + (sex === 'f' ? 50 : 0), name: 'Test', look: { sex, skin: 0, hair: 0 }, look3: { sk, hr: 1, hs: 0, v: 2 }, eq: { armor, weapon, acc: null } };
    const urls = ZH3D.snapSeq(s, { W, H, half, dy, yaw, frames }), info = ZH3D.snapInfo ? ZH3D.snapInfo() : null, px = [];
    for (const u of urls) { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(im, 0, 0); px.push(Array.from(x.getImageData(0, 0, W, H).data)); }
    return { urls, info, px };
  }, o);
  for (const sex of ['m', 'f']) { await snap({ sex, sk: 0, armor: 'jacket', weapon: null, yaw: 0, frames: [['idle', .35]], W: 64, H: 64, half: .5, dy: .55 }); await p.waitForTimeout(1500); }   // warm-up: the first pictures can come before the models are in
  if (process.env.OH_SHEET) {
    const dir = process.env.OH_SHEET; fs.mkdirSync(dir, { recursive: true });
    for (const [who, sex, sk] of [['M0', 'm', 0], ['F0', 'f', 0]]) { const r = await snap({ sex, sk, armor: 'chef', weapon: null, yaw: -.3, frames: [['idle', .35]], W: 600, H: 600, half: .3, dy: .72 }); fs.writeFileSync(path.join(dir, `${who}_chefhi.png`), Buffer.from(r.urls[0].split(',')[1], 'base64')); }   // close-up of the coat for the despeckle before/after
    if (process.env.OH_CHEFONLY) { await b.close(); return; }
    for (const [who, sex, sk] of [['F5', 'f', 5], ['M0', 'm', 0]]) for (const o of (process.env.OH_LIST ? process.env.OH_LIST.split(',') : SHEET)) for (const [vn, yaw] of [['front', 0], ['q', -.7]]) for (const [pn, weapon, fr] of [['idle', null, [['idle', .35]]], ['swing', 'bat', [['melee_swing_a', .35]]]]) {
      const r = await snap({ sex, sk, armor: o, weapon, yaw, frames: fr, W: 220, H: 280, half: .5, dy: .55 }); fs.writeFileSync(path.join(dir, `${who}_${o}_${vn}_${pn}.png`), Buffer.from(r.urls[0].split(',')[1], 'base64')); }
    await b.close(); return;
  }
  for (const oid of ['firecoat', ...FREE]) { if (process.env.OH_ONLY && !process.env.OH_ONLY.split(',').includes(oid)) continue; const own = oid === 'firecoat';
    for (const sex of ['m', 'f']) for (const sk of [5, 0]) {
      const T = `${sex}${sk} ${oid}: `, r = await snap({ sex, sk, armor: oid, weapon: null, yaw: 0, frames: [['idle', .35]], W: 400, H: 400, half: .5, dy: .55 }), st = r.info.stats;
      if (!st) { ck(false, T + 'outfit stats exist'); continue; }
      if (own) { ck(st.oHand > 0, T + 'gloved outfit keeps its own hand triangles (' + st.oHand + ')'); continue; }
      ck(st.oHand === 0, T + 'no outfit triangles on hand joints (' + st.oHand + ')'); ck(st.bHand > 20, T + "body copy keeps the survivor's own hand triangles (" + st.bHand + ')');
      for (const sd of ['L', 'R']) ck(st.gap[sd] < .2, T + 'sleeve reaches the wrist ' + sd + ': gap ' + (st.gap[sd] * 100).toFixed(1) + '% of forearm');
      const f = r.info.frames[0], px = r.px[0], at = (x, y) => { x = Math.round(x); y = Math.round(y); const i = (y * 400 + x) * 4; return px.slice(i, i + 4); };
      for (const sd of ['L', 'R']) { const h = f[sd], fa = f[sd + 'f']; if (!h || !fa) continue; let m = [0, 0, 0], n = 0;
        for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) { const q = at(h.x + dx, h.y + dy); if (q[3] > 200) { m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; n++; } }
        if (!n) { ck(false, T + 'hand ' + sd + ' is drawn'); continue; } m = m.map((v) => v / n); const own5 = hex(SKIN2[sk]), pale = hex(SKIN2[0]), d = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]), lum = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2];
        const hueOK = sk === 5 ? d(m, own5) < d(m, pale) && lum(m) < .75 * lum(pale) : lum(m) > .4 * lum(pale) && Math.abs(m[0] - m[2]) > 8;   // dark survivor: not pale; light survivor: warm skin colour
        ck(hueOK, T + 'hand ' + sd + ' colour is the survivor\'s skin (' + m.map(Math.round) + ' vs ' + SKIN2[sk] + ')');
        let hole = 0; for (let k = 4; k <= 7; k++) { const x = fa.x + (h.x - fa.x) * k / 8, y = fa.y + (h.y - fa.y) * k / 8; let seen = false; for (let ox = -2; ox <= 2; ox += 2) for (let oy = -2; oy <= 2; oy += 2) if (at(x + ox, y + oy)[3] >= 200) seen = true; if (!seen) hole++; } ck(hole === 0, T + 'no gap between forearm and hand ' + sd + ' in the picture'); }
    } }
  ck(!p.errs.length, 'no page errors' + (p.errs.length ? ' ' + p.errs[0] : '')); await b.close();
  console.log(fails.length ? fails.length + ' FAILED' : 'all ok'); process.exit(fails.length ? 1 : 0);
})();
