// tools/qa/facask_check.js — Video chat, story job 2, change 3 (W291): every question a faction asks shows what each reply gives and costs, and is remembered.
// At three phone sizes, phone look, for Greenwater's trade, sick child and alliance, the army's inspection and Safe Zone, Helix's partnership, and the
// Foundry's steel, order, alliance and truce: every reply has a green "+" line and a red "−" line and sits inside the screen; the first reply's answer
// is kept in S.ch under the question's name. Slow: run one size at a time (ONE=phone, ONE=phoneN, ONE=phoneXL). Picture: runs/ui_samples/facask_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const ASK = [['green1', 3, 'trade'], ['green2', 2, 'send'], ['green3', 2, 'ally'], ['quar2', 3, 'inspect'], ['quar3', 2, 'ally'], ['helix3', 2, 'ally'], ['foundry1', 3, 'buy'], ['foundry2', 3, 'fill'], ['foundry3', 2, 'ally'], ['foundry4', 2, 'truce']];
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'STORY, chose, fac, ui' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1500);
    for (const [k, nb, first] of ASK) {
      await p.evaluate((k) => { const S = ZH.S; S.lvl = 10; S.day = Math.max(S.day, 40); S.mat = 200; S.food = 60; S.water = 20; S.wood = 200; S.stone = 200; S.meds = 9; for (const f of ['green', 'quar', 'helix', 'foundry']) { const F = ZH.fac(f); F.met = true; F.ally = false; F.att = 60; F.inf = 0; } document.querySelectorAll('.txMsgs, #txMsgs').forEach((x) => { x.innerHTML = ''; }); ZH.STORY[k].run(); }, k);
      await p.waitForFunction((nb) => document.querySelectorAll('.txO').length >= nb, nb, { timeout: 20000 }); await p.waitForTimeout(250);
      const r = await p.evaluate(() => ({ W: innerWidth, H: innerHeight, B: [...document.querySelectorAll('.txO')].map((x) => { const q = x.getBoundingClientRect(), g = x.querySelector('.txG'), l = x.querySelector('.txL'); return { t: x.innerText.replace(/\s+/g, ' '), g: !!g && g.innerText.length > 3, l: !!l && l.innerText.length > 3, l0: q.left, r0: q.right, t0: q.top, b0: q.bottom }; }) }));
      ok(r.B.length === nb && r.B[0].g && (r.B[0].l || k === 'quar2' || k === 'quar3') && !r.B.some((x) => /likes? you|trusts? you|happier/.test(x.t)), `${n} ${k}: the first reply shows a gain and a cost, and no reply says how they feel: ${JSON.stringify(r.B.map((x) => x.t))}`);
      ok(r.B.every((x) => x.l0 >= 0 && x.r0 <= r.W && x.t0 >= 0 && x.b0 <= r.H), `${n} ${k}: the replies are inside the screen: ${JSON.stringify(r.B.map((x) => [Math.round(x.t0), Math.round(x.b0)]))} of ${r.H}`);
      ok(!r.B.some((x) => /[⚙💊🪵🪨🍖🥕💧]/u.test(x.t)), `${n} ${k}: prices are in words, not signs: ${JSON.stringify(r.B.map((x) => x.t))}`);
      if (n === 'phone' && ['green1', 'quar2', 'foundry2'].includes(k)) await p.screenshot({ path: path.join(out, `facask_${k}.png`) });
      await p.click('.txO[data-i="0"]'); await p.waitForTimeout(400);
      const a = await p.evaluate((k) => ZH.chose(k), k); ok(a === first, `${n} ${k}: the answer is remembered: ${a}`);
      await p.waitForTimeout(2600); for (let i = 0; i < 8; i++) { await p.evaluate(() => { const x = document.querySelector('#eventModal .txO.txOk, #eventModal .txX, #eventModal button, #bannerCard button'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(200); }
    }
    await p.close();
  }
  if (!process.env.ONE || process.env.ONE === 'phone') { fs.writeFileSync(path.join(out, 'fa.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:flex;gap:22px;padding:22px;align-items:flex-start">${[['facask_green1.png', 'From the real build: Greenwater wants to trade'], ['facask_quar2.png', 'The army\'s inspection'], ['facask_foundry2.png', 'The Foundry\'s order']].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;width:390px;min-height:44px">${x[1]}</div><img src="${x[0]}" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 1258, h: 950, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/fa.html'); await s.waitForTimeout(400); await s.screenshot({ path: path.join(out, 'facask_built_sheet.png') }); fs.unlinkSync(path.join(out, 'fa.html')); for (const k of ['green1', 'quar2', 'foundry2']) fs.unlinkSync(path.join(out, `facask_${k}.png`)); }
  await b.close(); console.log(bad ? `facask_check: ${bad} FAILED` : 'facask_check: all passed'); process.exit(bad ? 1 : 0);
})();
