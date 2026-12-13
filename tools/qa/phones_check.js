// tools/qa/phones_check.js — UI chat, 3D.428 (W282, found phones, "Who it was"; owner, 8 Dec: "Do what you suggested for the phone"). Three sizes:
// the rules (not before day 3; one phone per kind; one lying at a time; no phone on a raider or a kind with none); the phone in town (A), a tap
// opens its lock screen (C: No service, the time it stopped, the last text it sent; the game waits); Close leaves it lying, Keep puts it in
// Files; not tapped by 06:00 it comes in The Haven (B) with a notification and Look, and is in Files at once (review of 13 Dec, U92); Files → Phones (E) shows the kept ones and "?".
// Pictures: runs/ui_samples/phones_built_<size>_<A|B|C|E>.png, phones_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
const btn44 = (sel) => `[...document.querySelectorAll('${sel}')].every((e) => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; })`;
(async () => { const b = await Q.launch();
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, NF, phoneDrop, phonePickUp, phoneOpen, showPhones, showFiles, showHaven, fileStore, menuPaused, saveGame, closeP' }); await Q.newGame(p); await p.waitForTimeout(1500); await Q.clearCards(p);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 428, 'build before 3D.428');
    const R = await p.evaluate(() => { const S = ZH.S, at = { ...S.sv[0].w }, z = (type, x) => ({ type, hp: 0, w: { ...at }, ...x }), rnd = Math.random; Math.random = () => 0;
      S.day = 1; ZH.phoneDrop(z('walker')); const early = (S.phones || []).length;
      S.day = 5; ZH.phoneDrop(z('raider')); ZH.phoneDrop(z('dog')); ZH.phoneDrop(z('walker', { human: true })); const none = (S.phones || []).length;
      ZH.phoneDrop(z('walker')); ZH.phoneDrop(z('runner')); const one = S.phones.map((q) => q.k).join(); Math.random = rnd; return { early, none, one }; });
    ok(R.early === 0 && R.none === 0 && R.one === 'walker', `${n}: the rules: ${JSON.stringify(R)}`);
    for (let k = 0; k < 20 && !(await p.evaluate(() => !!document.querySelector('#fpMks .fpMk'))); k++) { await Q.clearCards(p); await p.waitForTimeout(300); }   /* a card on top hides the markers */
    const M = await p.evaluate(() => { const m = document.querySelector('#fpMks .fpMk'), r = m.getBoundingClientRect(); return { t: m.innerText, w: r.width, h: r.height, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
    ok(/A phone · Walker/.test(M.t) && M.w >= 44 && M.h >= 44 && M.on, `${n}: the phone in town: ${JSON.stringify(M)}`);
    for (let k = 0; k < 6; k++) { await Q.clearCards(p); await p.waitForTimeout(250); }
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `phones_built_${n}_A.png`) });
    const tapMk = async () => { for (let k = 0; k < 20; k++) { if (await p.evaluate(() => { const m = document.querySelector('#fpMks .fpMk'); if (m) m.click(); return !!m; })) return; await Q.clearCards(p); await p.waitForTimeout(300); } };
    await tapMk(); await p.waitForSelector('#fpBox');
    const C = await p.evaluate(`({ t: document.getElementById('fpBox').innerText, paused: ZH.menuPaused(), btn: ${btn44('#fpBox .fpBb button')}, mk: (document.getElementById('fpMks') || {}).innerHTML || '' })`);
    ok(/No service/.test(C.t) && /\d\d:\d\d/.test(C.t) && /To Mum/.test(C.t) && /beans beans beans/.test(C.t) && /Found phone/.test(C.t) && /Walker · it's locked/.test(C.t) && /Keep/.test(C.t) && C.paused && C.btn, `${n}: its lock screen: ${JSON.stringify(C)}`);
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `phones_built_${n}_C.png`) });
    await p.evaluate(() => document.getElementById('fpClose').click()); await p.waitForTimeout(500);
    await Q.clearCards(p); await p.waitForTimeout(400); ok(await p.evaluate(() => !document.getElementById('fpBox') && ZH.S.phones.length === 1 && !!document.querySelector('#fpMks .fpMk')), `${n}: Close leaves it lying`);
    await tapMk(); await p.waitForSelector('#fpBox');
    await p.evaluate(() => document.getElementById('fpKeep').click()); await p.waitForTimeout(200);
    const K = await p.evaluate(() => ({ t: document.getElementById('fpBox').innerText, kept: !!ZH.fileStore().ph.walker, lying: ZH.S.phones.length }));
    ok(/Kept in Files/.test(K.t) && /Who it was · 1 of 16/.test(K.t) && K.kept && K.lying === 0, `${n}: Keep: ${JSON.stringify(K)}`);
    await p.evaluate(() => document.getElementById('fpDone').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.getElementById('fpBox') && !document.querySelector('#fpMks .fpMk')), `${n}: Done, the marker gone`);
    // not tapped by 06:00: it comes in The Haven
    await p.evaluate(() => { const S = ZH.S, rnd = Math.random; Math.random = () => 0; ZH.phoneDrop({ type: 'screamer', hp: 0, w: { ...S.sv[0].w } }); Math.random = rnd; S.phones[0].d = S.day - 1; S.hour = 7; });
    for (let k = 0; k < 12 && !(await p.evaluate(() => /The Haven/.test((document.getElementById('nfBox') || {}).innerText || ''))); k++) { await Q.clearCards(p); await p.waitForTimeout(400); }
    const B = await p.evaluate(() => ({ nf: (document.getElementById('nfBox') || {}).innerText || '', msgs: ZH.S.hv.msgs.slice(-3).map((m) => m.w + ':' + m.t).join(' / '), lying: ZH.S.phones.length }));
    ok(/sent a photo/.test(B.nf) && /phone:screamer/.test(B.msgs) && /had a phone on it/.test(B.msgs) && B.lying === 0, `${n}: picked up at dawn: ${JSON.stringify(B)}`);
    await p.evaluate(() => { document.getElementById('nfBox').innerHTML = ''; ZH.showHaven(); }); await p.waitForFunction(() => document.querySelector('#ib [data-ph]'), null, { timeout: 6000 });
    await p.evaluate(() => { const L = document.querySelector('#ib .txList'); if (L) L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(300);
    const H = await p.evaluate(`(() => { const c = document.querySelector('#ib [data-ph]'), ip = document.getElementById('infoPanel').getBoundingClientRect(), r = c.getBoundingClientRect(); return { t: c.innerText, btn: ${btn44('#ib [data-ph] button')}, lime: getComputedStyle(c.querySelector('button')).backgroundColor, inside: r.left >= ip.left - 1 && r.right <= ip.right + 1 }; })()`);
    ok(/A phone/.test(H.t) && /Screamer/.test(H.t) && /Look/.test(H.t) && H.btn && /198, 242, 78/.test(H.lime) && H.inside, `${n}: the card in The Haven: ${JSON.stringify(H)}`);
    await p.screenshot({ path: path.join(out, `phones_built_${n}_B.png`) });
    await p.evaluate(() => document.querySelector('#ib [data-ph] button').click()); await p.waitForSelector('#fpBox');
    ok(await p.evaluate(() => /one more take of the jingle/.test(document.getElementById('fpBox').innerText)), `${n}: Look opens it`);
    ok(await p.evaluate(() => /In Files/.test(document.getElementById('fpBox').innerText) && !document.getElementById('fpKeep')), `${n}: review of 13 Dec (U92): a phone from The Haven is already in Files, no Keep`);
    await p.evaluate(() => document.getElementById('fpClose').click());
    await p.waitForFunction(() => document.querySelector('#ib [data-ph]'), null, { timeout: 6000 });
    ok(await p.evaluate(() => /Kept/.test(document.querySelector('#ib [data-ph]').innerText)), `${n}: back in The Haven, the card says Kept`);
    // Files → Phones
    await p.evaluate(() => { ZH.closeP(); ZH.showFiles(); }); await p.waitForFunction(() => /Who it was · 2 of 16/.test((document.getElementById('ib') || {}).innerText || ''), null, { timeout: 6000 });
    await p.evaluate(() => [...document.querySelectorAll('#ib .flRow[data-m]')].find((r) => r.dataset.m === 'Phones').click()); await p.waitForSelector('#ib .fpGrid');
    await p.waitForTimeout(400);
    const E = await p.evaluate(() => { const T = [...document.querySelectorAll('#ib .fpT')], k = T.filter((t) => t.dataset.k), th = k[0].querySelector('.fpTh').getBoundingClientRect(), L = k[0].querySelector('.fpL').getBoundingClientRect();
      return { title: document.getElementById('it').textContent, n: T.length, kept: k.map((t) => t.querySelector(':scope > b').textContent).join(), miss: T.length - k.length, fit: Math.abs(L.width - th.width) < 3, cnt: document.querySelector('#ib .flCount').textContent }; });
    ok(E.title === 'Phones' && E.kept === 'Walker,Screamer' && E.miss >= 3 && E.fit && /2 of 16/.test(E.cnt), `${n}: Files → Phones: ${JSON.stringify(E)}`);
    await p.screenshot({ path: path.join(out, `phones_built_${n}_E.png`) });
    await p.evaluate(() => document.querySelector('#ib .fpT[data-k]').click()); await p.waitForSelector('#fpBox');
    ok(await p.evaluate(() => /Who it was · a fridge door/.test(document.getElementById('fpBox').innerText) && !document.getElementById('fpKeep')), `${n}: a kept phone opens with who it was`);
    await p.evaluate(() => document.getElementById('fpClose').click()); await p.waitForSelector('#ib .fpGrid');
    ok(await p.evaluate(() => { ZH.saveGame(); return Object.keys(localStorage).some((k) => /"ph":\{"walker"/.test(localStorage.getItem(k) || '')); }), `${n}: kept in the save`);
    await p.close();
  }
  await b.close();
  if (!process.env.ONE) require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks='ACBE';ims=[Image.open('${out}/phones_built_phone_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/phones_built_sheet.png')"`);
  console.log(bad ? `phones_check: ${bad} failed` : 'phones_check: all ok'); process.exit(bad ? 1 : 0);
})();
