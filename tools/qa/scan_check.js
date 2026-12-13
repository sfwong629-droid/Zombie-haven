// tools/qa/scan_check.js — UI chat, 3D.427 (W282, story job 19; owner, 7 Dec: "Yes scanner looks fine, rules are ok also"). Three sizes:
// the rules (no paper below its level; the next paper of a thread in order; only where the place fits the trip); a trip sends a photo of a
// paper in The Haven with a notification; Scan opens the scanner (the game waits), the yellow frame finds the page and Auto takes it;
// "Saved to Files · The Dawsons · 1 of 6", Open shows the paper; the card then says Scanned; Auto off waits for the shutter; Cancel leaves the
// paper waiting; Auto takes it by itself. Pictures: runs/ui_samples/scan_built_<size>_<chat|cam|done|files>.png, scan_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
(async () => { const b = await Q.launch();
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'cardOpen, NF, BUILD_TAG, paperTrip, paperPick, filesData, fileStore, fileAdd, showHaven, menuPaused, closeP' }); await Q.newGame(p); await p.waitForTimeout(1500); await Q.clearCards(p);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 427, 'build before 3D.427');
    const R = await p.evaluate(async () => { const D = await ZH.filesData(), S = ZH.S, pk = (d) => { const x = ZH.paperPick(D, d); return x ? x.id : null; };
      S.lvl = 1; const lv1 = pk('lumberyard'); S.lvl = 2; const lv2 = pk('lumberyard'); ZH.fileAdd('dawsons', 0); const lv2b = pk('lumberyard'); S.lvl = 3; const lv3 = pk('lumberyard');
      const gas = new Set(); for (let i = 0; i < 40; i++) gas.add(pk('gasstation')); const raid = pk('raid_green');
      delete ZH.fileStore().p['dawsons.0']; S.lvl = 3; return { lv1, lv2, lv2b, lv3, gas: [...gas].sort().join(), raid }; });
    ok(R.lv1 === null && R.lv2 === 'dawsons.0' && R.lv2b === null && R.lv3 === 'dawsons.1', `${n}: levels and order: ${JSON.stringify(R)}`);
    ok(R.gas === 'dawsons.1,route9.0' && R.raid === null, `${n}: the place fits the trip: ${R.gas} / ${R.raid}`);
    await p.evaluate(() => { ZH.S.lvl = 2; ZH.paperTrip('lumberyard', ['Lena', 'Ben'], true); }); for (let k = 0; k < 12 && !(await p.evaluate(() => /The Haven/.test((document.getElementById('nfBox') || {}).innerText || ''))); k++) { await Q.clearCards(p); await p.waitForTimeout(500); }   /* the notification waits for any card on top */
    const N = await p.evaluate(() => ({ card: ZH.cardOpen && ZH.cardOpen(), nfl: ZH.NF && ZH.NF.list.length, nf: (document.getElementById('nfBox') || {}).innerText || '', msgs: ZH.S.hv.msgs.map((m) => m.w + ':' + m.t).join(' / '), w: (ZH.fileStore().w || []).map((x) => x.id).join() }));
    ok(/The Haven/.test(N.nf) && /Lena: sent a photo/.test(N.nf), `${n}: a notification: ${JSON.stringify(N)}`);
    ok(/Lena:back from Lumber Yard/.test(N.msgs) && /paper:dawsons\.0\|Lena/.test(N.msgs) && N.w === 'dawsons.0', `${n}: the photo in The Haven, waiting: ${N.msgs}`);
    await p.evaluate(() => { document.getElementById('nfBox').innerHTML = ''; ZH.showHaven(); }); await p.waitForFunction(() => document.querySelector('#ib [data-pp] [data-scan]'), null, { timeout: 8000 });
    await p.evaluate(() => { const L = document.querySelector('#ib .txList'); if (L) L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(300);
    const C = await p.evaluate(() => { const c = document.querySelector('#ib [data-pp]'), s = c.querySelector('[data-scan]'), r = s.getBoundingClientRect(), ip = document.getElementById('infoPanel').getBoundingClientRect(), cr = c.getBoundingClientRect();
      return { t: c.innerText, bh: r.height, lime: getComputedStyle(s).backgroundColor, inside: cr.left >= ip.left - 1 && cr.right <= ip.right + 1 }; });
    ok(/A paper/.test(C.t) && /a house/.test(C.t) && C.bh >= 44 && /198, 242, 78/.test(C.lime) && C.inside, `${n}: the card, Scan lime and 44 px: ${JSON.stringify(C)}`);
    await p.screenshot({ path: path.join(out, `scan_built_${n}_chat.png`) });
    await p.evaluate(() => { window.__scT = null; new MutationObserver((m, o) => { const t = document.getElementById('scTop'); if (t) { window.__scT = t.textContent; document.getElementById('scAuto').click(); o.disconnect(); } }).observe(document.body, { childList: true }); document.querySelector('#ib [data-scan]').click(); });
    await p.waitForSelector('#scBox.scCam');
    const K = await p.evaluate(() => ({ top: window.__scT, auto: document.getElementById('scAuto').classList.contains('on'), paused: ZH.menuPaused(), btn: [...document.querySelectorAll('#scBox .bot button')].every((e) => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().width >= 44) }));
    ok(/finding the page/.test(K.top) && !K.auto && K.paused && K.btn, `${n}: the scanner, the game waits, buttons 44 px: ${JSON.stringify(K)}`);
    await p.waitForSelector('#scBox.found'); await p.waitForTimeout(1800);
    ok(await p.evaluate(() => !!document.querySelector('#scBox.scCam') && /shutter/.test(document.getElementById('scTop').textContent)), `${n}: Auto off waits for the shutter`);
    await p.screenshot({ path: path.join(out, `scan_built_${n}_cam.png`) });
    await p.evaluate(() => document.getElementById('scShot').click()); await p.waitForSelector('#scBox.scDone', { timeout: 5000 }); await p.waitForTimeout(600);
    const Dn = await p.evaluate(() => ({ t: document.getElementById('scBox').innerText, has: !!ZH.fileStore().p['dawsons.0'], w: (ZH.fileStore().w || []).length, beans: /NO MORE BEANS/i.test(document.querySelector('#scBox .scPg').innerText), btn: [...document.querySelectorAll('#scBox .btns button')].every((e) => e.getBoundingClientRect().height >= 44), tst: (() => { const r = document.querySelector('#scBox .scTst').getBoundingClientRect(); return r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })() }));
    ok(/Saved to Files/.test(Dn.t) && /The Dawsons · 1 of 6/.test(Dn.t) && Dn.has && Dn.w === 0 && Dn.beans && Dn.btn && Dn.tst, `${n}: the shutter took it, saved to Files: ${JSON.stringify(Dn)}`);
    await p.screenshot({ path: path.join(out, `scan_built_${n}_done.png`) });
    await p.evaluate(() => document.getElementById('scOpen').click()); await p.waitForFunction(() => /Paper 1 of 6/.test((document.getElementById('it') || {}).textContent || ''), null, { timeout: 8000 });
    ok(await p.evaluate(() => !document.getElementById('scBox')), `${n}: Open shows the paper`);
    await p.screenshot({ path: path.join(out, `scan_built_${n}_files.png`) });
    await p.evaluate(() => ZH.showHaven()); await p.waitForFunction(() => document.querySelector('#ib [data-pp]'), null, { timeout: 8000 });
    ok(await p.evaluate(() => /Scanned/.test(document.querySelector('#ib [data-pp]').innerText) && !document.querySelector('#ib [data-scan]')), `${n}: the card says Scanned`);
    // a second paper: Auto off waits for the shutter; Cancel leaves it waiting
    await p.evaluate(() => { ZH.S.lvl = 3; ZH.paperTrip('lumberyard', ['Ben'], true); }); await p.waitForTimeout(1200);
    await p.evaluate(() => ZH.showHaven()); await p.waitForFunction(() => document.querySelector('#ib [data-scan]'), null, { timeout: 8000 });
    await p.evaluate(() => document.querySelector('#ib [data-scan]').click()); await p.waitForSelector('#scBox.scCam');
    await p.evaluate(() => document.getElementById('scCancel').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('scBox') && (ZH.fileStore().w || []).length === 1 && (ZH.fileStore().p['dawsons.1'] || {}).u === 1 && !!document.querySelector('#ib [data-scan]')), `${n}: Cancel leaves it waiting (in Files, not scanned: review of 13 Dec, U92)`);
    await p.evaluate(() => document.querySelector('#ib [data-scan]').click());
    await p.waitForSelector('#scBox.scDone', { timeout: 8000 });
    ok(await p.evaluate(() => /2 of 6/.test(document.getElementById('scBox').innerText) && !!ZH.fileStore().p['dawsons.1']), `${n}: Auto takes it by itself`);
    await p.evaluate(() => document.getElementById('scDone').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('scBox') && /The Haven/.test(document.getElementById('ib').innerText)), `${n}: Done goes back to The Haven`);
    await p.close();
  }
  await b.close();
  if (!process.env.ONE) require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks=['chat','cam','done','files'];ims=[Image.open('${out}/scan_built_phone_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),str(i+1),fill=(20,20,20),font=f)
S.save('${out}/scan_built_sheet.png')"`);
  console.log(bad ? `scan_check: ${bad} failed` : 'scan_check: all ok'); process.exit(bad ? 1 : 0);
})();
