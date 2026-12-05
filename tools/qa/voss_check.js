// tools/qa/voss_check.js — Video chat, story job 2, change 2 (W291): Dr. Voss's blood sample remembers your answer and shows what each reply gives and costs.
// At three phone sizes, phone look: Helix's thread shows three replies, each with a green "+" line and a red "−" line, inside the screen; Amy's line the first time;
// Give is stored (S.ch.voss, with who), the morning-after line is queued once; asked again the thread says "Last time you gave a sample.";
// Refuse is stored as the newest answer and the first answer stays. Picture: runs/ui_samples/voss_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'STORY, choose, chose, choseN, fac, ui' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1500);
    const ask = async () => { await p.evaluate(() => { const S = ZH.S; S.lvl = 9; S.day = Math.max(S.day, 30); const F = ZH.fac('helix'); F.met = true; F.att = 0; F.taken = false; F.next = 0; const q = S.sv[2]; q.immune = true; F.immune = q.name; q.hp = q.max; ZH.STORY.helix2.run(); }); await p.waitForFunction(() => document.querySelectorAll('.txO').length >= 3, null, { timeout: 15000 }); await p.waitForTimeout(300);
      return p.evaluate(() => { const B = [...document.querySelectorAll('.txO')].map((x) => { const r = x.getBoundingClientRect(), g = x.querySelector('.txG'), l = x.querySelector('.txL'); return { t: x.innerText.replace(/\s+/g, ' '), g: g && getComputedStyle(g).color, l: l && getComputedStyle(l).color, l0: r.left, r0: r.right, b0: r.bottom, t0: r.top }; }); return { B, W: innerWidth, H: innerHeight, who: ZH.S.sv[2].name, ctx: ([...document.querySelectorAll('.txCtx')].pop() || {}).innerText || '' }; }); };
    let r = await ask();
    ok(r.B.length === 3 && /\+ 10 research, 2 medicine/.test(r.B[0].t) && r.B[0].t.includes('− ' + r.who + ' is hurt') && /\+ 60 scrap/.test(r.B[1].t) && /gone for good/.test(r.B[1].t) && /\+ Helix learns nothing/.test(r.B[2].t) && /− No medicine/.test(r.B[2].t), `${n}: each reply shows what it gives and costs: ${JSON.stringify(r.B.map((x) => x.t))}`);
    ok(r.B.every((x) => x.g === 'rgb(139, 226, 143)' && x.l === 'rgb(255, 143, 133)'), `${n}: green for the gain, red for the cost`);
    ok(r.B.every((x) => x.l0 >= 0 && x.r0 <= r.W && x.b0 <= r.H && x.t0 >= 0), `${n}: the replies are inside the screen: ${JSON.stringify(r.B.map((x) => [x.t0, x.b0, r.H]))}`);
    ok(/Amy, from the barn door/.test(r.ctx), `${n}: Amy asks the first time: ${r.ctx}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'voss_built_ask.png') });
    if (n === 'phoneN') await p.screenshot({ path: path.join(out, 'voss_built_small.png') });
    await p.click('.txO[data-i="0"]'); await p.waitForTimeout(600);
    let s = await p.evaluate(() => { const S = ZH.S; return { c: S.ch && S.ch.voss, q: (S.storyQ || []).filter((x) => x.id === 'vossAfter').length, who: S.sv[2].name, hurt: S.sv[2].hp < S.sv[2].max }; });
    ok(s.c && s.c.a === 'give' && s.c.first === 'give' && s.c.n === 1 && s.c.who === s.who && s.q === 1 && s.hurt, `${n}: Give is remembered and the morning-after line is queued: ${JSON.stringify(s)}`);
    await p.waitForTimeout(3500);
    for (let k = 0; k < 6; k++) { await p.evaluate(() => { const x = document.querySelector('#eventModal .txO.txOk, #eventModal .txX, #eventModal button'); if (x) x.click(); }); await p.waitForTimeout(250); }
    r = await ask(); ok(/Last time you gave a sample\./.test(r.ctx) && !/Amy/.test(r.ctx), `${n}: asked again, the thread says what you did last time: ${r.ctx}`);
    await p.click('.txO[data-i="2"]'); await p.waitForTimeout(600);
    s = await p.evaluate(() => { const S = ZH.S; return { c: S.ch.voss, q: (S.storyQ || []).filter((x) => x.id === 'vossAfter').length }; });
    ok(s.c.a === 'refuse' && s.c.first === 'give' && s.c.n === 2 && s.q === 1, `${n}: Refuse is the newest answer, the first stays: ${JSON.stringify(s)}`);
    s = await p.evaluate(() => { let got = ''; const B = window.banner; try { ZH.STORY.vossAfter.run(); } catch (e) { got = 'ERR ' + e.message; } return got + '|' + ([...document.querySelectorAll('#nfBox, .nf')].map((x) => x.innerText).join(' ')); }); ok(!/ERR/.test(s) && /three tubes/.test(s), `${n}: the morning-after line names what happened: ${s.slice(0, 200)}`);
    await p.close();
  }
  if (!process.env.ONE) { fs.writeFileSync(path.join(out, 'vo.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:flex;gap:22px;padding:22px;align-items:flex-start">${[['voss_built_ask.png', 'From the real build: Dr. Voss asks for blood; each reply shows what it gives and costs'], ['voss_built_small.png', 'The same on the smallest phone (shown larger)']].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;width:390px;min-height:66px">${x[1]}</div><img src="${x[0]}" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 846, h: 960, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/vo.html'); await s.waitForTimeout(400); await s.screenshot({ path: path.join(out, 'voss_built_sheet.png') }); fs.unlinkSync(path.join(out, 'vo.html')); }
  await b.close(); console.log(bad ? `voss_check: ${bad} FAILED` : 'voss_check: all passed'); process.exit(bad ? 1 : 0);
})();
