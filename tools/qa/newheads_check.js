// tools/qa/newheads_check.js — W319 (owner: "Do the next in line"): the 16 newcomer heads (8 men nm1-nm8, 8 women nw1-nw8), made like the founders' heads.
// In a new town: every newcomer wears a newcomer head of their own sex, bound to their own skeleton, the body's own head cut away, no toon hair,
// no gap at the neck (front and side); new arrivals are spread over the 16 heads (least used first) and keep their head (s.headK, saved);
// a hat and outfits (gloved and not) still fit; the founders keep their own heads.
// Env: ZH_NOSERVER=1 (serves THIS worktree) or a server on :8765. NH_SHEET=<dir> writes front/side pictures and portraits for the picture sheet.
const Q = require('./lib'), fs = require('fs'), path = require('path');
const fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const KEYS = []; for (let i = 1; i <= 8; i++) KEYS.push('nm' + i, 'nw' + i);
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, expose: 'mk' }); await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(3000);
  await p.waitForFunction(() => ZH3D.armorsReady && ZH3D.armorsReady(), null, { timeout: 180000 }); await p.waitForTimeout(3000);
  // one newcomer per head (headK set as a save would have it)
  const add = (keys, force) => p.evaluate(({ keys, force }) => { for (const k of keys) { const fem = k[1] === 'w'; let q; for (let t = 0; t < 60; t++) { q = ZH.mk('Newbie', 'Farmer', 1, 12, 12, 7); if ((window.ZHChars.look(q).sex === 'f') === fem) break; } q.id = 900 + ZH.S.sv.length; q.tagK = k + (force ? '' : '_n'); if (force) q.headK = k; ZH.S.sv.push(q); } }, { keys, force });
  await add(KEYS, true); await p.waitForTimeout(4000);
  const info = (tag) => p.evaluate((tag) => { const s = ZH.S.sv.find((q) => q.tagK === tag), a = ZH3D.people().get(s); if (!a) return null; const bs = a.skin[0], own = a.fhead ? a.fhead.skeleton.bones.every((x) => bs.skeleton.bones.includes(x)) : false;
    return { k: a.fhKey || '', sk: s.headK || '', sex: window.ZHChars.look(s).sex, head: !!a.fhead && a.fhead.visible, own, noHead: a.skin.some((n) => n.geometry.userData.noHead), hair: (a.hair || []).length, hasOutfit: !!a.outfit, bodyVis: bs.visible, handsOnly: a.skin.some((n) => n.geometry.userData.withHands) }; }, tag);
  const snapPx = (tag, yaw, W = 300) => p.evaluate(async ({ tag, yaw, W }) => { const s = ZH.S.sv.find((q) => q.tagK === tag), u = ZH3D.snap(s, { clip: () => 'idle', t: .3, yaw, half: .5, dy: .75, W, H: W, key: 'nh' + tag + yaw + Math.random() }), im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return { url: u, px: Array.from(x.getImageData(0, 0, W, W).data) }; }, { tag, yaw, W });
  const neckOK = (r, W = 300) => { let worst = 0; for (const dx of [-6, -3, 0, 3, 6]) { const x0 = W / 2 + dx; let first = -1; for (let y = 0; y < W; y++) if (r.px[(y * W + x0) * 4 + 3] > 128) { first = y; break; } if (first < 0) return 9999;
      let gap = 0; for (let y = first + 74; y < first + 110; y++) if (r.px[(y * W + x0) * 4 + 3] <= 128 && r.px[(y * W + x0 - 1) * 4 + 3] <= 128 && r.px[(y * W + x0 + 1) * 4 + 3] <= 128) gap++; worst = Math.max(worst, gap); } return worst; };
  const sheet = process.env.NH_SHEET; if (sheet) fs.mkdirSync(sheet, { recursive: true });
  for (const k of KEYS) { const i = await info(k); if (!i) { ck(false, k + ' newcomer is drawn'); continue; }
    ck(i.k === k && i.head, k + ' shows its head (' + i.k + ')'); ck(i.sex === (k[1] === 'w' ? 'f' : 'm'), k + ' is on a ' + (k[1] === 'w' ? 'woman' : 'man')); ck(i.own, k + ' head is bound to the survivor\'s own skeleton');
    ck(i.noHead, k + ' body is drawn without its own head'); ck(i.hair === 0, k + ' has no toon hair piece (' + i.hair + ')');
    for (const [vn, yaw] of [['front', 0], ['side', -Math.PI / 2]]) { const r = await snapPx(k, yaw), g = neckOK(r); ck(g <= 1, k + ' no gap at the neck, ' + vn + ' (' + g + ')'); if (sheet) fs.writeFileSync(path.join(sheet, k + '_' + vn + '.png'), Buffer.from(r.url.split(',')[1], 'base64')); } }
  // 16 more arrivals with no head yet: each head is used once more (least used first), each keeps it
  await add(KEYS, false); await p.waitForTimeout(4000);
  const use = await p.evaluate(() => { const c = {}; for (const s of ZH.S.sv.filter((q) => q.id >= 900)) { const a = ZH3D.people().get(s), k = a && a.fhKey; c[k] = (c[k] || 0) + 1; if (s.headK !== k) c.bad = (c.bad || 0) + 1; } return c; });
  ck(KEYS.every((k) => use[k] === 2) && !use.bad, 'new arrivals spread over all 16 heads, two each, and keep them in s.headK (' + JSON.stringify(use) + ')');
  // hats and outfits on a newcomer man and woman
  for (const [k, it] of [['nm3', 'cap'], ['nw2', 'beanie'], ['nm5', 'hardhat'], ['nw6', 'swathelm']]) {
    await p.evaluate(({ k, it }) => { ZH.S.sv.find((q) => q.tagK === k).eq.head = it; }, { k, it }); await p.waitForTimeout(1500);
    /* 24 Dec: the hats are made for the real heads: measured in the head file's own space (head upright), without the see-through visor. eyes = corners of the hat in front of the eyes */
    const h = await p.evaluate((k) => { const s = ZH.S.sv.find((q) => q.tagK === k), a = ZH3D.people().get(s), b = ZH3D.headBrow(k); if (!a || !a.hat) return null; let y0 = 1e9, y1 = -1e9, eyes = 0; const v = new a.hat.position.constructor();
      a.hat.traverse((m) => { if (!m.isMesh || m.material.transparent) return; const Q = m.geometry.attributes.position; for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i); y1 = Math.max(y1, v.y); if (v.z > .06 && Math.abs(v.x) < .07) { y0 = Math.min(y0, v.y); if (v.y < b - .03) eyes++; } } }); return { y0, y1, eyes, b }; }, k);
    ck(h && !h.eyes && h.y0 < h.b + .07 && h.y1 > h.b + .06, k + ' in ' + it + ': on the head, the eyes free (front down to ' + (h ? h.y0.toFixed(3) : '-') + ', brows ' + (h ? h.b.toFixed(3) : '-') + ')');
    if (sheet && h) { const r = await snapPx(k, -0.6); fs.writeFileSync(path.join(sheet, k + '_' + it + '.png'), Buffer.from(r.url.split(',')[1], 'base64')); }
    await p.evaluate((k) => { ZH.S.sv.find((q) => q.tagK === k).eq.head = null; }, k); await p.waitForTimeout(400); }
  for (const [k, o] of [['nm1', 'hoodie'], ['nw4', 'chef'], ['nm7', 'firecoat'], ['nw8', 'knight']]) {
    await p.evaluate(({ k, o }) => { ZH.S.sv.find((q) => q.tagK === k).eq.armor = o; }, { k, o }); await p.waitForTimeout(1500); const i = await info(k);
    ck(i && i.head && i.hasOutfit && i.hair === 0, k + ' in ' + o + ': outfit and head both on, no toon hair'); ck(i && (i.handsOnly || !i.bodyVis), k + ' in ' + o + ': no second head from the body');
    const r = await snapPx(k, 0), g = neckOK(r); ck(g <= 1, k + ' in ' + o + ': no gap at the neck (' + g + ')'); if (sheet) fs.writeFileSync(path.join(sheet, k + '_' + o + '.png'), Buffer.from(r.url.split(',')[1], 'base64'));
    await p.evaluate((k) => { ZH.S.sv.find((q) => q.tagK === k).eq.armor = null; }, k); await p.waitForTimeout(600); }
  // the founders keep their own heads
  const f = await p.evaluate(() => ZH.S.sv.filter((q) => q.id <= 4).map((s) => { const a = ZH3D.people().get(s); return s.name + ':' + (a && a.fhKey); }));
  ck(f.length === 4 && f.every((x) => { const [n, k] = x.split(':'); return n === k; }), 'founders keep their own heads (' + f.join(', ') + ')');
  const pr = await p.evaluate(() => ZH.S.sv.filter((q) => q.tagK && !q.tagK.includes('_')).map((s) => [s.tagK, ZH3D.portrait(s)]));
  ck(pr.length === 16 && pr.every(([, u]) => u && u.length > 2000), 'People portraits drawn for all 16');
  if (sheet) for (const [k, u] of pr) fs.writeFileSync(path.join(sheet, 'portrait_' + k + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  ck(!p.errs.length, 'no page errors' + (p.errs.length ? ' ' + p.errs[0] : ''));
  await b.close(); console.log(fails.length ? fails.length + ' FAILED' : 'all ok'); process.exit(fails.length ? 1 : 0);
})();
