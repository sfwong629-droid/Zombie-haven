// tools/qa/outfit_female_sheet.js (3D.520, W319): in-game pictures of survivors in the full outfits, from the real build (ZH3D.snapSeq).
//  ZH_NOSERVER=1 node tools/qa/outfit_female_sheet.js        -> runs/ui_samples/outfit_female_game.jpg (a woman in every outfit, front + 3/4) and outfit_female_pair.jpg (man and woman, Knight / Samurai / Firefighter / Hoodie, front + side)
const Q = require('./lib'), fs = require('fs'), path = require('path'); const OUT = path.resolve(__dirname, '..', '..', 'runs', 'ui_samples');
const IDS = ['firecoat', 'jacket', 'hoodie', 'leather', 'kevlar', 'riot', 'biker', 'hazmat', 'tactical', 'swatarmor', 'military', 'raincoat', 'hivis', 'chef', 'mechanic', 'garden', 'medic', 'hockey', 'ghillie', 'plate', 'skisuit', 'knight', 'samurai'], PAIR = ['knight', 'samurai', 'firecoat', 'hoodie'];
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, expose: 'ui', look: '' }); await Q.newGame(p); await Q.clearCards(p);
  const pick = (fem) => p.evaluate((fem) => { const q = ZH.S.sv.find((v) => !!ZH3D.isFem(v) === fem); return q ? q.id : null; }, fem), fid = await pick(true), mid = await pick(false); console.log('woman', fid, 'man', mid);
  const snap = (id, oid, yaw, W, H) => p.evaluate(async ({ id, oid, yaw, W, H }) => { const q = ZH.S.sv.find((v) => v.id === id), s = { ...q, eq: { ...q.eq, armor: oid, acc: null, weapon: null, head: null } };
    for (let k = 0; k < 2; k++) { const u = ZH3D.snapSeq(s, { W, H, half: .62, dy: .6, yaw, frames: [['idle', .3]] }); if (k) return u[0]; await new Promise((r) => setTimeout(r, 700)); } }, { id, oid, yaw, W, H });
  const names = await p.evaluate((ids) => Object.fromEntries(ids.map((i) => [i, (ZH.ITEMS && ZH.ITEMS[i] && ZH.ITEMS[i].name) || i])), IDS).catch(() => ({}));
  await p.evaluate(() => { ZH.S.sv.forEach((v) => { v.eq = v.eq || {}; }); });
  const cell = (u, lab) => `<div class=c><img src="${u}"><i>${lab}</i></div>`, css = '<style>body{margin:0;background:#2f353c;color:#fff;font:600 15px system-ui}.g{display:grid;gap:8px;padding:10px}.o{display:flex;background:#3b424a;border-radius:8px;padding:4px}.c{position:relative}.c img{display:block;width:200px;height:260px}.c i{position:absolute;left:6px;top:4px;font-style:normal;opacity:.85}.h{padding:10px 14px 0;font-size:20px}</style>';
  const shotPage = async (html, file, w, q) => { const p2 = await b.newPage({ viewport: { width: w, height: 800 } }); await p2.setContent(css + html); await p2.waitForTimeout(500); await p2.screenshot({ path: path.join(OUT, file), fullPage: true, type: 'jpeg', quality: q || 86 }); await p2.close(); };
  let h = '<div class=h>Women in every full outfit (in-game renderer): front, then three-quarter</div><div class=g style="grid-template-columns:repeat(4,1fr)">';
  for (const o of IDS) { const f = await snap(fid, o, 0, 200, 260), t = await snap(fid, o, -.9, 200, 260); h += `<div class=o>${cell(f, names[o] || o)}${cell(t, '')}</div>`; process.stdout.write('.'); }
  await shotPage(h + '</div>', 'outfit_female_game.jpg', 1840);
  h = '<div class=h>Man and woman side by side (left: man, right: woman), front then side</div><div class=g style="grid-template-columns:repeat(2,1fr)">';
  for (const o of PAIR) { let r = ''; for (const id of [mid, fid]) { r += cell(await snap(id, o, 0, 200, 260), (id === mid ? 'man ' : 'woman ') + (names[o] || o)) + cell(await snap(id, o, -1.4, 200, 260), ''); } h += `<div class=o>${r}</div>`; }
  await shotPage(h + '</div>', 'outfit_female_pair.jpg', 1760);
  await b.close(); console.log('\ndone');
})();
