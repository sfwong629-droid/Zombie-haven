// tools/qa/rise_check.js — Video chat, story job 4 (W291): getting up after death, and clearing.
// At three phone sizes, phone look, a new town: the four start as the story says; a day on tins adds 1 and a daily jar takes off 2 and uses a jar;
// someone who dies above the line leaves a body with a marker in town (no walker yet) and the Farewell card offers "See to the body now"; seen to, the body is
// gone after an hour and nothing gets up; not seen to, after 3 hours a walker with their name is inside the walls and a card says so; someone below the
// line stays down and at level 10 the first grave card shows; a person's page shows the bar and the switch from level 10 only; a town from before keeps the
// old rule (dies outdoors, gets up at once). Picture: runs/ui_samples/rise_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'killSurvivor, flOf, flMorning, bodySee, bodyTick, bodyDraw, FL, unitPanel, setEat, closeP, ui' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1500); const cards = async () => { for (let k = 0; k < 5; k++) { await Q.clearCards(p); await p.evaluate(() => { const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await p.waitForTimeout(120); } };
    const by = (nm) => `ZH.S.sv.find((q) => q.name.split(' ')[0] === '${nm}')`;
    let r = await p.evaluate(() => { const S = ZH.S, f = (nm) => ZH.flOf(S.sv.find((q) => q.name.split(' ')[0] === nm)); const o = { on: S.fl, M: f('Marcus'), L: f('Lena'), B: f('Ben'), A: f('Amy') }; S.pickles = 4; S.food = 30; S.tins = 14; ZH.setEat('tins'); const m = S.sv.find((q) => q.name.split(' ')[0] === 'Marcus'); ZH.flMorning(); o.tin = m.fl; m.jar = true; ZH.setEat('none'); ZH.flMorning(); ZH.flMorning(); o.jar = m.fl; o.pk = S.pickles; m.jar = false; return o; });
    ok(r.on && r.M === 85 && r.L === 45 && r.B === 25 && r.A === 30 && r.tin === 86 && r.jar === 82 && r.pk === 2, `${n}: the four start as the story says; tins add 1, a daily jar takes off 2 and uses a jar: ${JSON.stringify(r)}`);
    // a person's page: hidden before level 10, shown from level 10
    await p.evaluate(() => { ZH.S.lvl = 5; ZH.unitPanel(ZH.S.sv.find((q) => q.name.split(' ')[0] === 'Marcus')); }); await p.waitForTimeout(500);
    r = await p.evaluate(() => !!document.querySelector('.flBox')); ok(!r, `${n}: before level 10 the bar is not shown`);
    await p.evaluate(() => { ZH.closeP(); ZH.S.lvl = 10; ZH.unitPanel(ZH.S.sv.find((q) => q.name.split(' ')[0] === 'Marcus')); }); await p.waitForTimeout(600);
    r = await p.evaluate(() => { const x = document.querySelector('.flBox'), s = document.querySelector('.flSw'); if (!x || !s) return null; s.scrollIntoView({ block: 'center' }); const a = x.getBoundingClientRect(), c = s.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' '), s: s.innerText.replace(/\s+/g, ' '), l: Math.min(a.left, c.left), r: Math.max(a.right, c.right), W: innerWidth, h: c.height }; });
    ok(r && /Freshlock ?Past the line/.test(r.t) && /If Marcus dies, Marcus gets up/.test(r.t) && /clear in about 14 days/.test(r.t) && /A jar of pickles a day ?You have 2/.test(r.s) && r.l >= 0 && r.r <= r.W && r.h >= 44, `${n}: from level 10 the page shows the bar and the switch: ${JSON.stringify(r)}`);
    await p.waitForTimeout(250); if (n === 'phone') await p.screenshot({ path: path.join(out, 'rise_b3.png') });
    await p.click('.flSw'); await p.waitForTimeout(200); r = await p.evaluate(() => ({ jar: ZH.S.sv.find((q) => q.name.split(' ')[0] === 'Marcus').jar, on: !!document.querySelector('.flSw.on') })); ok(r.jar && r.on, `${n}: the switch turns the daily jar on: ${JSON.stringify(r)}`);
    await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(300);
    // above the line: a body, a marker, See to the body now on the Farewell card
    r = await p.evaluate(() => { const S = ZH.S, m = S.sv.find((q) => q.name.split(' ')[0] === 'Marcus'); const z0 = S.z.length; ZH.killSurvivor(m, 'fell in the yard'); ZH.bodyDraw(); const e = document.getElementById('eventModal'); return { bodies: (S.bodies || []).length, z: S.z.length - z0, card: e ? e.innerText.replace(/\s+/g, ' ') : '' }; });
    ok(r.bodies === 1 && r.z === 0 && /See to the body now/.test(r.card) && /3 h before it gets up/.test(r.card), `${n}: a death above the line leaves a body, not a walker: ${JSON.stringify(r).slice(0, 400)}`);
    await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((q) => /Later/.test(q.innerText)); if (x) x.click(); }); await p.waitForTimeout(500); await cards(); await p.evaluate(() => ZH.bodyDraw()); await p.waitForTimeout(350);
    r = await p.evaluate(() => { const m = document.querySelector('.bdMk'); if (!m) return null; const q = m.getBoundingClientRect(); return { t: m.innerText.replace(/\s+/g, ' '), l: q.left, r: q.right, t0: q.top, W: innerWidth, H: innerHeight }; });
    ok(r && /3 h left/.test(r.t), `${n}: the body is marked in town with the time left: ${JSON.stringify(r)}`);
    await p.evaluate(() => document.querySelector('.bdMk').click()); await p.waitForTimeout(300);
    r = await p.evaluate(() => { const c = document.getElementById('bdCard'); if (!c) return null; const q = c.getBoundingClientRect(); return { t: c.innerText.replace(/\s+/g, ' '), l: q.left, r: q.right, b: q.bottom, W: innerWidth, H: innerHeight }; });
    ok(r && /Marcus is dead/.test(r.t) && /See to it now/.test(r.t) && /Later/.test(r.t) && r.l >= 0 && r.r <= r.W && r.b <= r.H, `${n}: a tap on the marker opens its card, inside the screen: ${JSON.stringify(r)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'rise_b1.png') });
    await p.click('#bdGo'); await p.waitForTimeout(300);
    r = await p.evaluate(() => { const S = ZH.S, B = S.bodies[0], o = { by: B && B.by }; const z0 = S.z.length; S.hour += 2; ZH.bodyTick(); o.left = S.bodies.length; S.hour += 3; ZH.bodyTick(); o.z = S.z.length - z0; return o; });
    ok(r.by && r.left === 0 && r.z === 0, `${n}: seen to, the body is gone after an hour and nothing gets up: ${JSON.stringify(r)}`);
    // not seen to: gets up after 3 hours, with a name and a card
    r = await p.evaluate(() => { const S = ZH.S, l = S.sv.find((q) => q.name.split(' ')[0] === 'Lena'); l.fl = 90; const z0 = S.z.length; ZH.killSurvivor(l, 'fell in the yard'); const o = { bodies: S.bodies.length }; S.hour += 2; ZH.bodyTick(); o.early = S.z.length - z0; return o; }); await cards();
    ok(r.bodies === 1 && r.early === 0, `${n}: nothing gets up before the three hours: ${JSON.stringify(r)}`);
    r = await p.evaluate(() => { const S = ZH.S, z0 = S.z.length; S.hour += 2; ZH.bodyTick(); ZH.bodyDraw(); const z = S.z[S.z.length - 1], e = document.getElementById('eventModal'); return { z: S.z.length - z0, name: z && z.turned && z.turned.name.split(' ')[0], bodies: S.bodies.length, card: e ? e.innerText.replace(/\s+/g, ' ').slice(0, 260) : '' }; });
    ok(r.z === 1 && r.name === 'Lena' && r.bodies === 0 && /LENA GOT UP/i.test(r.card) && /fight worse against someone they knew/.test(r.card), `${n}: not seen to, they get up inside the walls: ${JSON.stringify(r)}`);
    r = await p.evaluate(() => { ZH.bodyDraw(); return document.querySelectorAll('.bdMk, .bdNm').length; }); ok(r === 0, `${n}: markers and names hide while a card is open: ${r}`);
    await p.waitForTimeout(500); if (n === 'phone') await p.screenshot({ path: path.join(out, 'rise_b2.png') }); await cards(); await p.evaluate(() => ZH.bodyDraw()); await p.waitForTimeout(300);
    r = await p.evaluate(() => [...document.querySelectorAll('.bdNm')].map((x) => x.innerText)); ok(r.includes('Lena'), `${n}: her name is over her head: ${JSON.stringify(r)}`);
    // below the line: stays down; the first grave at level 10
    r = await p.evaluate(async () => { const S = ZH.S, q = S.sv.find((x) => x.name.split(' ')[0] === 'Ben'); const z0 = S.z.length, b0 = S.bodies.length; ZH.killSurvivor(q, 'fell in the yard'); const o = { bodies: S.bodies.length - b0, graves: S.graves, card: document.getElementById('eventModal').innerText.replace(/\s+/g, ' ') }; S.hour += 5; ZH.bodyTick(); o.z = S.z.length - z0; return o; });
    ok(r.bodies === 0 && r.graves === 1 && r.z === 0 && !/See to the body/.test(r.card), `${n}: someone below the line stays down: ${JSON.stringify(r).slice(0, 300)}`);
    await p.waitForTimeout(500); r = ''; for (let k = 0; k < 6 && !/DIDN'T GET UP/i.test(r); k++) { r = await p.evaluate(() => { const e = document.getElementById('eventModal'); return e ? e.innerText.replace(/\s+/g, ' ').slice(0, 200) : ''; }); if (!/DIDN'T GET UP/i.test(r)) { await p.evaluate(() => { const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await p.waitForTimeout(500); } }
    ok(/BEN DIDN'T GET UP/i.test(r) && /dug a grave/.test(r), `${n}: the first grave: ${r}`); if (n === 'phone') { await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'rise_b4.png') }); } await cards();
    // a town from before keeps the old rule
    r = await p.evaluate(() => { const S = ZH.S; S.fl = false; const q = S.sv[0], z0 = S.z.length, b0 = (S.bodies || []).length; q.mode = 'free'; ZH.killSurvivor(q, 'fell in the yard'); return { z: S.z.length - z0, bodies: (S.bodies || []).length - b0 }; });
    ok(r.z === 1 && r.bodies === 0, `${n}: a town from before keeps the old rule: ${JSON.stringify(r)}`);
    await p.close();
  }
  if (!process.env.ONE || process.env.ONE === 'phone') { fs.writeFileSync(path.join(out, 'rsb.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:390px 390px;gap:26px 22px;padding:22px">${[['1 · From the real build: the body, marked, and its card', 1], ['2 · Nobody came in time', 2], ['3 · A person\'s page, from level 10', 3], ['4 · The first grave', 4]].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;min-height:44px">${x[0]}</div><img src="rise_b${x[1]}.png" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 846, h: 1870, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/rsb.html'); await s.waitForTimeout(500); await s.screenshot({ path: path.join(out, 'rise_built_sheet.png') }); fs.unlinkSync(path.join(out, 'rsb.html')); for (const k of [1, 2, 3, 4]) try { fs.unlinkSync(path.join(out, `rise_b${k}.png`)); } catch (e) {} }
  await b.close(); console.log(bad ? `rise_check: ${bad} FAILED` : 'rise_check: all passed'); process.exit(bad ? 1 : 0);
})();
