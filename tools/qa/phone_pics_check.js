// tools/qa/phone_pics_check.js — UI chat, the review of 13 Dec, job 1 (U93; W297, W296): the pictures already in the repo, shown in the game.
// At three phone sizes, phone look:
//  - Files → Phones: every kept phone's tile and the full lock screen show its own picture, assets/phone/lock/<kind>.webp (loaded), for all 16 kinds;
//  - The Haven: the dawn photo ("we made it.") is assets/phone/photo/made_it.webp; Lena's "last week's pile" is burn_pile.webp with its caption;
//    a found phone's card in the chat shows its lock picture;
//  - an item's page: the Crowbar and the Riot Vest show assets/items/art/crowbar.webp and riot.webp; another item (Crossbow) is still its 3D model;
//  - the V4 call (Sunnyside, from the road) shows its three stills in turn: the wall, the billboard, the queue;
//  - ONE YEAR LATER: the four's photo (made_it.webp) is the lock screen's picture; "Name this place": the four's faces (their own 3D portraits) in the circles;
//  - every picture loaded (no broken image), no page errors.
// SHOTS=before takes the same pictures with no checks (run on the build before the change).
// Pictures: runs/ui_samples/pics_<before|after>_<files|phone|haven|crowbar|riot|call|later|hello>_<size>.png; the sheet pics_sheet.png (after, phone size).
// Run: ZH_NOSERVER=1 node tools/qa/phone_pics_check.js   (ONE=phone for one size)
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const MODE = process.env.SHOTS === 'before' ? 'before' : 'after', CHECK = MODE === 'after';
let bad = 0; const ok = (c, m) => { if (!CHECK) return; if (!c) { bad++; console.log('  FAIL ' + m); } };
const imgs = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((i) => ({ src: (i.getAttribute('src') || '').split('?')[0], w: i.naturalWidth, vis: i.getBoundingClientRect().width > 0 })), sel);
const swipe = async (p, w, h) => { await p.mouse.move(w / 2, h - 80); await p.mouse.down(); await p.mouse.move(w / 2, h - 300, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400); };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const shot = async (p, k) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `pics_${MODE}_${k}_${n}.png`), timeout: 200000 }); };
    /* the opening: ONE YEAR LATER, then Hello */
    const t = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG' });
    await t.goto(Q.BASE + '/index.html?3d=1'); await t.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await t.waitForTimeout(900);
    await t.click('#ptPick'); await t.waitForTimeout(500); await t.click('#plFF'); await t.waitForTimeout(900); await t.click('#plVX'); await t.waitForTimeout(400);
    await t.click('#pl6'); await t.waitForTimeout(900); await t.click('#plVX'); await t.waitForTimeout(400); await swipe(t, w, h);
    await t.waitForFunction(() => [...document.querySelectorAll('#plBox img')].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
    let L = await imgs(t, '#plBox .plFour img, #plBox img.plFour');
    ok(L.length === 1 && /assets\/phone\/photo\/made_it\.webp$/.test(L[0].src) && L[0].w > 0 && L[0].vis, `${n}: ONE YEAR LATER shows the four's photo: ${JSON.stringify(L)}`);
    ok(await t.evaluate(() => document.getElementById('plBox').dataset.step === '4' && /ONE YEAR LATER/.test(document.getElementById('plBox').innerText)), `${n}: on ONE YEAR LATER`);
    await shot(t, 'later');
    await t.click('#plSw'); await t.waitForTimeout(500);
    await t.waitForFunction(() => window.ZH3D && ZH3D.ready, null, { timeout: 120000 }).catch(() => {});
    await t.waitForFunction(() => document.querySelectorAll('.hlFour img').length === 4 && [...document.querySelectorAll('.hlFour img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 20000 }).catch(() => {});
    L = await imgs(t, '.hlFour img');
    const fc = await t.evaluate(() => [...document.querySelectorAll('.hlFour span')].map((s) => { const i = s.querySelector('i'), r = i.getBoundingClientRect(), im = i.querySelector('img'), q = im && im.getBoundingClientRect(); return { n: s.innerText.trim(), w: Math.round(r.width), fill: q ? Math.round(q.width) : 0 }; }));
    ok(L.length === 4 && L.every((x) => /^data:image\/png/.test(x.src) && x.w > 0 && x.vis) && fc.map((x) => x.n).join() === 'Marcus,Lena,Amy,Ben' && fc.every((x) => x.w >= 44 && x.fill >= x.w - 2), `${n}: Name this place: the four's faces: ${JSON.stringify({ L: L.map((x) => x.src.slice(0, 22) + ' ' + x.w), fc })}`);
    await shot(t, 'hello');
    ok(!t.errs.length, `${n}: page errors (opening): ${t.errs.join(' | ')}`); await t.close();
    /* in a town */
    const p = await Q.page(b, { w, h, look: '', expose: 'phoneOpen, showPhones, phoneStore, hvLog, showHaven, showInvItem, stashAdd, closeP, lvPlay, lvEnd, PHONE_KIND, ITEM_ART' });
    await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(600); await Q.clearCards(p);
    const K = await p.evaluate(() => Object.keys(ZH.PHONE_KIND));
    await p.evaluate(() => { const st = ZH.phoneStore(); ['bloated', 'walker', 'riot', 'thrower', 'gatling', 'rotbomb'].forEach((k, i) => { st[k] = { d: 1 + i }; }); ZH.showPhones(); });
    await p.waitForFunction(() => [...document.querySelectorAll('.fpTh img')].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
    L = await imgs(p, '.fpTh img');
    ok(L.length === 6 && L.every((x) => /assets\/phone\/lock\/[a-z_]+\.webp$/.test(x.src) && x.w > 0), `${n}: Files → Phones tiles show their pictures: ${JSON.stringify(L)}`);
    await shot(p, 'files');
    await p.evaluate(() => ZH.phoneOpen('bloated', 'files')); await p.waitForTimeout(500);
    L = await imgs(p, '#fpBox .fpWall img'); ok(L.length === 1 && /lock\/bloated\.webp$/.test(L[0].src) && L[0].w > 0 && L[0].vis, `${n}: the Taste Team phone full screen: ${JSON.stringify(L)}`);
    await shot(p, 'phone');
    if (CHECK) {   /* all 16 kinds have their file, and it loads */
      const all = await p.evaluate(async (ks) => { const r = {}; for (const k of ks) r[k] = await new Promise((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth); i.onerror = () => res(0); i.src = `assets/phone/lock/${k}.webp`; }); return r; }, K);
      ok(K.length === 16 && Object.values(all).every((x) => x > 0), `${n}: every found phone's picture loads: ${JSON.stringify(all)}`);
    }
    await p.evaluate(() => { const c = document.getElementById('fpClose'); if (c) c.click(); ZH.closeP(); });
    await p.evaluate(() => { ZH.hvLog('Lena', 'we made it.'); ZH.hvLog('photo', 'dawn'); ZH.hvLog('Marcus', 'night one. done.'); ZH.hvLog('pic', "Lena|last week's pile"); ZH.hvLog('Lena', "burn pile's ready"); ZH.hvLog('Lena', 'the walker by the wall last night had a phone on it'); ZH.hvLog('phone', 'walker|Lena'); ZH.closeP(); ZH.showHaven(); });
    await p.waitForTimeout(600);
    await p.evaluate(() => { const s = [...document.querySelectorAll('#ib, #ib *')].find((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (s) s.scrollTop = s.scrollHeight; const ph = document.querySelector('.hvPhoto'); if (ph) ph.scrollIntoView({ block: 'start' }); });
    await p.waitForFunction(() => [...document.querySelectorAll('.hvPhoto img, .hvPic img, .fpCard img')].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
    const H = { photo: await imgs(p, '.hvPhoto img'), pic: await imgs(p, '.hvPic img'), cap: await p.evaluate(() => [...document.querySelectorAll('.hvPicC')].map((e) => e.innerText)), card: await imgs(p, '.fpCard .fpWall img'), svg: await p.evaluate(() => document.querySelectorAll('.hvPhoto svg').length) };
    ok(H.photo.length === 1 && /photo\/made_it\.webp$/.test(H.photo[0].src) && H.photo[0].w > 0 && !H.svg, `${n}: The Haven: the dawn photo: ${JSON.stringify(H.photo)}`);
    ok(H.pic.length === 1 && /photo\/burn_pile\.webp$/.test(H.pic[0].src) && H.pic[0].w > 0 && H.cap.join() === "last week's pile", `${n}: The Haven: Lena's photo of the pile: ${JSON.stringify({ pic: H.pic, cap: H.cap })}`);
    ok(H.card.length === 1 && /lock\/walker\.webp$/.test(H.card[0].src) && H.card[0].w > 0, `${n}: The Haven: the found phone's card: ${JSON.stringify(H.card)}`);
    await shot(p, 'haven');
    await p.evaluate(() => { ZH.closeP(); ZH.stashAdd('crowbar'); ZH.stashAdd('riot'); ZH.stashAdd('crossbow'); });
    for (const k of ['crowbar', 'riot', 'crossbow']) {
      await p.evaluate((q) => { ZH.closeP(); ZH.showInvItem(q); }, k); await p.waitForTimeout(500);
      const src = await p.evaluate(() => { const i = document.querySelector('#ib img'); return i ? { src: i.getAttribute('src').slice(0, 60), w: i.naturalWidth } : null; });
      if (k === 'crossbow') ok(src && /^data:image/.test(src.src), `${n}: the Crossbow is still its 3D model: ${JSON.stringify(src)}`);
      else { ok(src && src.src === `assets/items/art/${k}.webp` && src.w > 0, `${n}: the ${k} page shows its picture: ${JSON.stringify(src)}`); await shot(p, k); }
    }
    await p.evaluate(() => { ZH.closeP(); ZH.lvPlay('V4', true); }); await p.waitForTimeout(500);
    const cv = async () => p.evaluate(() => [...document.querySelectorAll('#lvBox .lvSt img')].map((i) => (i.classList.contains('on') ? '*' : '') + (i.getAttribute('src') || '').split('/').pop() + ':' + i.naturalWidth));
    const seq = []; let c1 = null; for (let i = 0; i < 30; i++) { const c = await cv(); if (!c1 && c.length) c1 = c; const on = (c.find((x) => x[0] === '*') || '').slice(1).split('.')[0]; if (on && seq[seq.length - 1] !== on) seq.push(on); if (!c.length) break; await p.waitForTimeout(300); }
    ok(c1 && c1.length === 3 && /^\*v4_wall\.webp:\d/.test(c1[0]) && c1.every((x) => !/:0$/.test(x)), `${n}: the V4 call opens on the wall: ${JSON.stringify(c1)}`);
    ok(seq.join() === 'v4_wall,v4_billboard,v4_queue', `${n}: then the billboard, then the queue: ${seq.join()}`);
    await p.evaluate(() => { ZH.closeP(); ZH.lvPlay('V4', true); }); await p.waitForTimeout(3600); await shot(p, 'call');
    ok(!p.errs.length, `${n}: page errors (town): ${p.errs.join(' | ')}`);
    await p.close();
  }
  if (MODE === 'after' && fs.existsSync(path.join(out, 'pics_before_later_phone.png')) && fs.existsSync(path.join(out, 'pics_after_later_phone.png'))) {   /* the sheet: before over after, phone size */
    const K = [['later', 'ONE YEAR LATER'], ['hello', 'Name this place'], ['haven', 'The Haven'], ['files', 'Files → Phones'], ['phone', 'A found phone'], ['call', 'The V4 call'], ['crowbar', 'Crowbar'], ['riot', 'Riot Vest']];
    const row = (m) => `<div style="font-size:22px;margin:14px 0 8px;font-weight:700">${m === 'before' ? 'Before (art-direction-b today)' : 'After (this build)'}</div><div style="display:grid;grid-template-columns:repeat(8,300px);gap:16px">${K.map(([k, c]) => `<div><div style="font-size:15px;margin:0 0 6px;opacity:.85">${c}</div><img src="pics_${m}_${k}_phone.png" width="300" style="border-radius:16px;display:block"></div>`).join('')}</div>`;
    fs.writeFileSync(path.join(out, 'pics_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff;padding:10px 22px 22px">${row('before')}${row('after')}</body>`);
    const s = await Q.page(b, { w: 2580, h: 1520, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/pics_sheet.html'); await s.waitForTimeout(1200); await s.screenshot({ path: path.join(out, 'pics_sheet.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'pics_sheet.html'));
  }
  await b.close(); console.log(!CHECK ? 'phone_pics_check: pictures taken (before)' : bad ? `phone_pics_check: ${bad} FAIL` : 'phone_pics_check: all ok'); process.exit(bad ? 1 : 0);
})();
