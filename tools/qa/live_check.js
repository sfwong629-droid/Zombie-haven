// tools/qa/live_check.js — UI chat, 3D.455 (W282 way 3, the squad's live video call; owner, 8 Dec: "Yes that ok next"). Three sizes:
// liveCall('V4') rings over the town (A; the game waits; Decline and Answer 44 px+); answered, full screen (B: LIVE, Marcus, the time, the
// captions in order); small (C: a window over the town, the game goes on; a tap makes it big); at the end it is kept in The Haven (D, Amy's line after, Watch plays it again as VIDEO); a declined call is "Missed video call"; a second call can't ring over the
// first; with a clip file the call plays it. Pictures: runs/ui_samples/live_built_<size>_<A|B|C|D>.png, live_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
const big = (sel) => `[...document.querySelectorAll('${sel}')].every((e) => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 44 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })`;
(async () => { const b = await Q.launch();
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, liveCall, lvPlay, lvOpen, LIVE_CALLS, showHaven, menuPaused, closeP' }); await Q.newGame(p); await p.waitForTimeout(1500);
    for (let k = 0; k < 6; k++) { await Q.clearCards(p); await p.waitForTimeout(200); }
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 455, 'build before 3D.455');
    ok(await p.evaluate(() => ZH.LIVE_CALLS.V4.len === 8), `${n}: V4 is 8 s`);
    await p.evaluate(() => { ZH.LIVE_CALLS.V4.len = 14; });   /* room for the pictures in the stand-in's time */
    ok(await p.evaluate(() => ZH.liveCall('V4') === true && ZH.liveCall('V4') === false), `${n}: it rings, and a second can't ring over it`);
    const A = await p.evaluate(`({ t: document.getElementById('lvBox').innerText, ring: document.getElementById('lvBox').classList.contains('lvRing'), paused: ZH.menuPaused(), btn: ${big('#lvBox .lvBtns button')}, face: !!document.querySelector('#lvBox .hvF') })`);
    ok(A.ring && /The Haven · Live video/.test(A.t) && /Marcus/.test(A.t) && /Decline/.test(A.t) && /Answer/.test(A.t) && A.paused && A.btn && A.face, `${n}: ringing: ${JSON.stringify(A)}`);
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `live_built_${n}_A.png`) });
    await p.evaluate(() => document.getElementById('lvYes').click()); await p.waitForSelector('#lvBox.lvFull');
    await p.waitForFunction(() => /You seeing this/.test((document.getElementById('lvCap') || {}).innerText || ''), null, { timeout: 4000 });
    await p.waitForFunction(() => /Dinner is served at six/.test((document.getElementById('lvCap') || {}).innerText || ''), null, { timeout: 6000 });
    const B = await p.evaluate(`({ t: document.getElementById('lvBox').innerText, paused: ZH.menuPaused(), tm: document.getElementById('lvT').textContent, btn: ${big('#lvBox .lvCtl button')}, by: /the loudspeaker/.test(document.getElementById('lvCap').innerText) })`);
    ok(/LIVE/.test(B.t) && /Marcus/.test(B.t) && /0:0[3-7]/.test(B.tm) && B.paused && B.btn && B.by, `${n}: full screen: ${JSON.stringify(B)}`);
    await p.screenshot({ path: path.join(out, `live_built_${n}_B.png`) });
    await p.evaluate(() => document.getElementById('lvSmall').click()); await p.waitForTimeout(300);
    const C = await p.evaluate(() => { const r = document.getElementById('lvBox').getBoundingClientRect(); return { pip: document.getElementById('lvBox').classList.contains('lvPip'), paused: ZH.menuPaused(), w: r.width, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, t: document.getElementById('lvBox').innerText }; });
    ok(C.pip && !C.paused && C.w < w / 2 && C.on && /Marcus/.test(C.t), `${n}: small over the town: ${JSON.stringify(C)}`);
    await Q.clearCards(p); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, `live_built_${n}_C.png`) });
    await p.evaluate(() => document.getElementById('lvBox').click()); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.getElementById('lvBox').classList.contains('lvFull') && ZH.menuPaused()), `${n}: a tap makes it big`);
    await p.waitForFunction(() => !document.getElementById('lvBox'), null, { timeout: 15000 });
    const D = await p.evaluate(() => ({ calls: !!(ZH.S.calls && ZH.S.calls.V4), msgs: ZH.S.hv.msgs.slice(-2).map((m) => m.w + ':' + m.t).join(' / '), open: ZH.lvOpen() }));
    ok(D.calls && /call:V4 \/ Amy:They're still eating it/.test(D.msgs) && !D.open, `${n}: kept in The Haven: ${JSON.stringify(D)}`);
    for (let k = 0; k < 4; k++) { await Q.clearCards(p); await p.waitForTimeout(200); }
    await p.evaluate(() => ZH.showHaven()); await p.waitForFunction(() => document.querySelector('#ib [data-lv]'), null, { timeout: 6000 });
    await p.evaluate(() => { const L = document.querySelector('#ib .txList'); if (L) L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(300);
    const Dc = await p.evaluate(`(() => { const c = document.querySelector('#ib [data-lv]'), ip = document.getElementById('infoPanel').getBoundingClientRect(), r = c.getBoundingClientRect(); return { t: c.innerText, btn: ${big('#ib [data-lv] button')}, inside: r.left >= ip.left - 1 && r.right <= ip.right + 1 }; })()`);
    ok(/Video call/.test(Dc.t) && /0:14/.test(Dc.t) && /Sunnyside, from the road/.test(Dc.t) && /Watch/.test(Dc.t) && Dc.btn && Dc.inside, `${n}: the card: ${JSON.stringify(Dc)}`);
    await p.screenshot({ path: path.join(out, `live_built_${n}_D.png`) });
    await p.evaluate(() => document.querySelector('#ib [data-lv]').click()); await p.waitForSelector('#lvBox.lvFull');
    ok(await p.evaluate(() => /VIDEO/.test(document.getElementById('lvBox').innerText) && !/LIVE/.test(document.getElementById('lvBox').innerText)), `${n}: Watch plays it again as VIDEO`);
    await p.evaluate(() => document.getElementById('lvEnd').click()); await p.waitForFunction(() => document.querySelector('#ib [data-lv]'), null, { timeout: 6000 });
    ok(await p.evaluate(() => ZH.S.hv.msgs.filter((m) => m.w === 'call').length === 1), `${n}: watching again adds nothing`);
    // declined: missed
    await p.evaluate(() => { ZH.closeP(); ZH.liveCall('V4'); document.getElementById('lvNo').click(); ZH.showHaven(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => /call me back/i.test(ZH.S.hv.msgs.slice(-2)[0].t) && [...document.querySelectorAll('#ib [data-lv]')].some((c) => /Missed video call/.test(c.innerText) && /Watch/.test(c.innerText))), `${n}: declined, a missed call`);
    if (n === 'phone') {   // with a clip file the call plays it
      await p.evaluate(() => { ZH.closeP(); ZH.LIVE_CALLS.V4.src = 'assets/video/V8_channel6_day_one_phone.mp4'; ZH.liveCall('V4'); document.getElementById('lvYes').click(); });
      await p.waitForFunction(() => { const v = document.querySelector('#lvBox video'); return v && v.currentTime > .5; }, null, { timeout: 10000 }).catch(() => {});
      ok(await p.evaluate(() => { const v = document.querySelector('#lvBox video'); return !!v && v.currentTime > .5; }), `${n}: plays the clip file`);
      await p.evaluate(() => { const e = document.getElementById('lvEnd'); if (e) e.click(); ZH.LIVE_CALLS.V4.src = null; });
    }
    await p.close();
  }
  await b.close();
  if (!process.env.ONE) require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks='ABCD';ims=[Image.open('${out}/live_built_phone_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/live_built_sheet.png')"`);
  console.log(bad ? `live_check: ${bad} failed` : 'live_check: all ok'); process.exit(bad ? 1 : 0);
})();
