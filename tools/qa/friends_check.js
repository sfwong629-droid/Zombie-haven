// tools/qa/friends_check.js — Video chat, the factions, change 1 (W291): standings, "Friends: N of 5" in Messages, and a page per faction.
// At three phone sizes, phone look: a faction's standing follows its numbers (friend at 50 or as an ally; enemy at its own line or at war; beaten; not met);
// Messages shows the strip with five rings and the count, inside the screen, and a chip on each thread; a ring or a thread's header opens the faction's
// page, with its three boxes, the current one marked NOW, inside the screen. Picture: runs/ui_samples/friends_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'facStand, showMessages, showFaction, showThread, fac, closeP, FAC_FX' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1200);
    let r = await p.evaluate(() => { const S = ZH.S, set = (k, o) => Object.assign(ZH.fac(k), { met: true, ally: false, war: false, goneUntil: 0, msgs: [{ w: k, t: 'Hello from ' + k + '.', d: S.day, h: 9, n: 1 }] }, o); const o = { none: ZH.facStand('green') };
      set('green', { att: 60 }); set('foundry', { att: 10, ally: true }); set('toll', { att: -30 }); set('quar', { att: -40 }); set('helix', { att: -20 });
      Object.assign(o, { green: ZH.facStand('green'), foundry: ZH.facStand('foundry'), toll: ZH.facStand('toll'), quar: ZH.facStand('quar'), helix: ZH.facStand('helix') }); ZH.fac('quar').goneUntil = S.day + 3; o.beaten = ZH.facStand('quar'); ZH.fac('quar').goneUntil = 0; ZH.fac('quar').att = 55; return o; });
    ok(r.none === '' && r.green === 'friend' && r.foundry === 'friend' && r.toll === 'enemy' && r.quar === 'neutral' && r.helix === 'enemy' && r.beaten === 'beaten', `${n}: standings follow the numbers: ${JSON.stringify(r)}`);
    await p.evaluate(() => ZH.showMessages()); await p.waitForTimeout(600);
    r = await p.evaluate(() => { const f = document.querySelector('.fcF'); if (!f) return null; const q = f.getBoundingClientRect(); return { t: f.querySelector('.fcT').innerText.replace(/\s+/g, ' '), dots: [...f.querySelectorAll('.fcDot')].map((x) => x.className.replace('fcDot ', '') + ':' + x.innerText.trim()), l: q.left, r: q.right, W: innerWidth, chips: [...document.querySelectorAll('.msRow .fcSt')].map((x) => x.innerText), wide: (() => { const R = [...f.querySelectorAll('.fcDot')].map((x) => { const g = document.createRange(); g.selectNodeContents(x.lastChild); return g.getBoundingClientRect(); }); return R.every((q, i) => q.left >= 0 && q.right <= innerWidth && (i === 0 || q.left >= R[i - 1].right + 1)); })() }; });
    ok(r && /Friends ?3 of 5/.test(r.t) && r.dots.length === 5 && r.dots[0] === 'friend:Greenwater' && r.dots[2] === 'enemy:Kings' && r.wide && r.l >= 0 && r.r <= r.W, `${n}: Messages shows Friends 3 of 5 with five rings: ${JSON.stringify(r)}`);
    ok(r && r.chips.filter((x) => x === 'Friend').length === 3 && r.chips.filter((x) => x === 'Enemy').length === 2, `${n}: each thread shows its standing: ${JSON.stringify(r && r.chips)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'fr_1.png') });
    await p.click('.fcDot[data-fc="foundry"]'); await p.waitForTimeout(500);
    r = await p.evaluate(() => { const g = document.querySelector('.fcPg'); if (!g) return null; const B = [...g.querySelectorAll('.fcB')].map((x) => { const q = x.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' ').slice(0, 60), now: x.classList.contains('now'), l: q.left, r: q.right }; }); return { h: g.querySelector('.fcH').innerText.replace(/\s+/g, ' '), B, W: innerWidth }; });
    ok(r && /The Foundry/.test(r.h) && /Friend/.test(r.h) && r.B.length === 4 && r.B[0].now && !r.B[1].now && !r.B[2].now && /As your friend ?NOW/.test(r.B[0].t) && r.B.every((x) => x.l >= 0 && x.r <= r.W), `${n}: the Foundry's page marks "as your friend" as now: ${JSON.stringify(r)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'fr_2.png') });
    await p.evaluate(() => ZH.showThread('toll')); await p.waitForTimeout(500);
    r = await p.evaluate(() => { const e = document.querySelector('#txHdGo .fcSt'); return e ? e.innerText : ''; }); ok(/Enemy/.test(r), `${n}: a thread's header shows the standing: ${r}`);
    await p.click('#txHdGo'); await p.waitForTimeout(500);
    r = await p.evaluate(() => { const g = document.querySelector('.fcPg'); return g ? { h: g.querySelector('.fcH').innerText.replace(/\s+/g, ' '), now: [...g.querySelectorAll('.fcB.now')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 40)) } : null; });
    ok(r && /Toll Kings/.test(r.h) && r.now.length === 1 && /As your enemy/.test(r.now[0]), `${n}: the header opens the faction's page: ${JSON.stringify(r)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'fr_3.png') });
    r = await p.evaluate(() => Object.keys(ZH.FAC_FX).every((k) => ['f', 'n', 'e'].every((q) => ZH.FAC_FX[k][q].length >= 1 && ZH.FAC_FX[k][q].every((s) => s[0] && s[1])) && ZH.FAC_FX[k].up && ZH.FAC_FX[k].down)); ok(r, `${n}: every faction has short lines for friend, neutral, enemy and what moves it`);
    await p.close();
  }
  if (!process.env.ONE || process.env.ONE === 'phone') { fs.writeFileSync(path.join(out, 'fr.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:flex;gap:22px;padding:22px;align-items:flex-start">${[['1 · From the real build: Messages', 1], ['2 · A friend\'s page', 2], ['3 · An enemy\'s page', 3]].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;width:390px">${x[0]}</div><img src="fr_${x[1]}.png" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 1258, h: 930, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/fr.html'); await s.waitForTimeout(500); await s.screenshot({ path: path.join(out, 'friends_built_sheet.png') }); fs.unlinkSync(path.join(out, 'fr.html')); for (const k of [1, 2, 3]) try { fs.unlinkSync(path.join(out, `fr_${k}.png`)); } catch (e) {} }
  await b.close(); console.log(bad ? `friends_check: ${bad} FAILED` : 'friends_check: all passed'); process.exit(bad ? 1 : 0);
})();
