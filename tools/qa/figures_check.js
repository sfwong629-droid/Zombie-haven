// tools/qa/figures_check.js — the figures (owner, 24 Dec: "Review the character and zombies for flaw", then "All of them"; js/render3d.js, "the figures").
// A test town (ZH_TT, default 9), the real game and renderer:
//  1. survivors without armour wear their own clothes, not one shirt colour for each job, and the People page picture is made;
//  2. every hat in the game fits a real head, sits upright on it in any pose, and the hair comes back when it is taken off;
//  3. nobody stands or walks looking at the ground;
//  4. a horde is mixed (clothes and size); the test page's line-up and Denny are not; 5. a dead zombie keeps its clothes, lying and after a reload.
// Pictures runs/ui_samples/figures_*.png. ZH_W and ZH_H set another phone size. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path'), out = path.join(__dirname, '../../runs/ui_samples'), TT = process.env.ZH_TT || '9';
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: +(process.env.ZH_W || 390), h: +(process.env.ZH_H || 844), expose: 'mobZombie, Wd, serialize, bodyAdd, bodies' }); let bad = 0; const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
  const shot = (n) => p.screenshot({ path: path.join(out, `figures_${n}${process.env.ZH_W ? '_' + process.env.ZH_W : ''}.png`), timeout: 200000 });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForTimeout(1200); await p.click(`[data-tt="${TT}"]`, { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length && !document.getElementById('worldLoad') && window.ZH3D && ZH3D.ready, null, { timeout: 200000 });
  await p.waitForTimeout(2000); await Q.clearCards(p); await p.evaluate(async () => { for (const m of ['walker', 'walker_f', 'runner', 'runner_f']) await ZH3D.zLoad(m); });
  await p.waitForFunction(() => ZH3D.armorsReady(), null, { timeout: 90000 });   /* every head is in (the wardrobe); the first wearing is tools/qa/first_wear_check.js */
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(300); await Q.clearCards(p);   /* an open card pauses the game, and everybody's pose with it */
  /* the clock stands still from here; frames are asked for */
  const r = await p.evaluate(async () => { const S = ZH.S, R = {}, all = S.sv.slice(), Z = ZH.Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, cy = Z.y0 - 2; window.requestAnimationFrame = () => 0; S.hour = 11; S.z.length = 0; S.dead = []; S.pets = [];
    const deg = (a, n) => { let h = null, e = null; a.o.updateMatrixWorld(true); a.o.traverse((q) => { if (q.isBone && q.name === n) h = q; }); return h; };
    const L = all.slice(0, 13); S.sv = L; L.forEach((s, i) => { s.mode = 'free'; s.path = null; s.moving = false; s.eq = { weapon: null, armor: null, head: null, acc: null }; s.w = { x: cx - 1.2 + (i % 5) * .6, y: cy - .6 + Math.floor(i / 5) * .6 }; s.show = { clip: 'idle', yaw: .6 }; });
    ZH.cam.z = 3; ZH.centerOn(cx, cy); ZH3D.frame(.1); ZH3D.frame(.1); const A = L.map((s) => ZH3D.actorOf(s));
    R.people = L.length; R.looks = new Set(A.map((a) => a.skin[0].material.uuid)).size; R.heads = A.filter((a) => a.fhead).length; R.pic = (ZH3D.portrait(L[0]) || '').length;
    /* heads: how far the face looks below level, standing and walking */
    const V = A[0].o.position.constructor; const pitch = (a) => { const h = deg(a, 'head'), i = a.fhead.skeleton.bones.indexOf(h), f = new V(0, 0, 1).transformDirection(a.fhead.skeleton.boneInverses[i]).transformDirection(h.matrixWorld); return Math.round(Math.asin(-f.y) * 57.3); };
    const each = (clip) => { L.forEach((s) => { s.show = { clip, yaw: .6 }; }); let w = -99; for (let i = 0; i < 40; i++) { ZH3D.frame(.13); if (i > 25) for (const a of A) if (a.fhead) w = Math.max(w, pitch(a)); } return w; }; R.down = { idle: each('idle'), walk: each('walk') }; R.moving = A.every((q) => q.cur.getEffectiveWeight() > .5);
    /* hats: all of them, put on while walking */
    const H = Object.keys(ZH.ITEMS).filter((k) => ZH.ITEMS[k].slot === 'head'); R.hats = H.length; R.hatBad = []; const hair = (a) => a.fhead.geometry.uuid, h0 = A.map((a) => a.fhead && hair(a));
    for (let i = 0; i < H.length; i += L.length) { L.forEach((s, j) => { s.eq.head = H[(i + j) % H.length]; }); ZH3D.frame(.1); A.forEach((a, j) => { const id = L[j].eq.head; if (!a.hat || !a.hat.userData.fig) { R.hatBad.push(id + ' is not a fitted hat'); return; }
      const h = deg(a, 'head'), k = a.fhead.skeleton.bones.indexOf(h), up = new V(0, 1, 0).transformDirection(a.fhead.skeleton.boneInverses[k]).transformDirection(h.matrixWorld), hu = new V(0, 1, 0).transformDirection(a.hat.matrixWorld); if (up.dot(hu) < .985) R.hatBad.push(id + ' is crooked ' + up.dot(hu).toFixed(2)); }); }
    window.__hat = () => { L.forEach((s) => { s.show = { clip: 'idle', yaw: .6 }; }); ZH3D.frame(.1); }; __hat(); R.shotReady = 1; window.__off = () => { L.forEach((s) => { s.eq.head = null; }); ZH3D.frame(.1); return A.filter((a, i) => a.fhead && (hair(a) !== h0[i] || a.hat)).length; }; window.__c = [cx, cy]; return R; });
  ok(r.looks >= r.people * .7, `own clothes: ${r.looks} different sets on ${r.people} people`); ok(r.heads === r.people, `real heads on ${r.heads} of ${r.people}`); ok(r.pic > 1000, 'a People page picture is made');
  ok(r.moving, 'the poses are playing');
  ok(r.down.idle <= 5 && r.down.walk <= 10, 'nobody looks at the ground: ' + JSON.stringify(r.down)); ok(!r.hatBad.length, `all ${r.hats} hats are fitted and upright ${r.hatBad.slice(0, 5).join('; ')}`);
  await shot('1_people'); const off = await p.evaluate(() => __off()); ok(!off, `hair is back when the hat comes off (${off} wrong)`);
  const h = await p.evaluate(() => { const S = ZH.S, [cx, cy] = __c; S.sv = []; S.z.length = 0; for (let i = 0; i < 30; i++) { const z = ZH.mobZombie([cx, cy]); z.type = i % 3 ? 'walker' : 'runner'; z.w = { x: cx - 2.4 + (i % 6) * .9, y: cy - 2 + Math.floor(i / 6) * .9 }; z.mode = 'walk'; z.show = { act: 'stand', yaw: .6 }; }
    ZH3D.frame(.1); ZH3D.frame(.1); const A = S.z.map((z) => ZH3D.actorOf(z)), o = { mats: new Set(A.map((a) => a.skin[0].material.uuid)).size, lo: Math.min(...A.map((a) => a.vs || 1)), hi: Math.max(...A.map((a) => a.vs || 1)), cv: S.z.filter((z) => z.cv >= 0).length, n: S.z.length };
    window.__m = S.z.map((z, i) => A[i].skin[0].material.uuid); return o; });
  ok(h.mats >= 8 && h.cv === h.n && h.lo >= .925 && h.hi <= 1.075 && h.hi - h.lo > .05, 'a mixed horde: ' + JSON.stringify(h)); await shot('2_horde');
  const z = await p.evaluate(() => { const S = ZH.S, L = S.z.slice(0, 4); L.forEach((q, i) => { S.z[i] = Object.assign({}, q, { cv: undefined, zoo: i < 2, denny: i >= 2 }); }); S.z.length = 4; ZH3D.frame(.1); return S.z.map((q) => (ZH3D.actorOf(q).vs || 1) + ',' + (q.cv || 0)); }); ok(z.every((q) => /^0?1,0$/.test(q)), 'the line-up and Denny as drawn: ' + z.join(' '));
  const d = await p.evaluate(() => { const S = ZH.S, [cx, cy] = __c; S.z.length = 0; S.dead = []; const V = [1, 2, 3, 4, 5, 6]; V.forEach((cv, i) => ZH.bodyAdd({ type: 'walker', w: { x: cx - 2 + i * .8, y: cy }, cv })); const kept = JSON.parse(JSON.stringify(S.dead)).map((q) => q.cv).join(); for (let i = 0; i < 8; i++) ZH3D.frame(.1); return { kept, ...ZH3D.lying(), look: ZH3D.lyingLook() }; });
  ok(d.kept === '1,2,3,4,5,6' && d.frozen === 6 && d.look.mats === 6 && d.look.rest, 'the dead keep their clothes: ' + JSON.stringify(d)); await shot('3_dead');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | ')); console.log(bad ? bad + ' FAILED' : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
