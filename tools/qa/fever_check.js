// tools/qa/fever_check.js — Video chat, story job 3 (W291): bite fever.
// At three phone sizes, phone look: a bitten person starts a fever the next morning (in bed, a notification, counted in the army's tally); their page shows
// "Bite fever · Day 1 of 3" with Give a jar of pickles and Give medicine, inside the screen; pickles cost a jar and break it the next morning; with nothing,
// the day counts up and on the third morning they wake or don't (both forced here); medicine costs one and halves the odds; the immune one never takes it;
// no fevers before day 3; only a zombie up close can bite (3D.422). Picture: runs/ui_samples/fever_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'feverMorning, feverRoll, feverGive, infectionNow, unitPanel, fac, ui, FEVER, closeP' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1500);
    let r = await p.evaluate(() => { const S = ZH.S, q = S.sv[3]; S.day = 6; const roll = (hb) => { q.hitBy = hb; let k = 0; for (let i = 0; i < 400; i++) if (ZH.feverRoll(q)) k++; return k; }; const o = { none: roll(null), raider: roll({ k: 'raider', h: true, d: 1, t: 1e12 }), far: roll({ k: 'thrower', h: false, d: 4.5, t: 1e12 }), old: roll({ k: 'walker', h: false, d: 1, t: -1e9 }) }; q.hitBy = { k: 'walker', h: false, d: 1, t: 1e12 }; return o; });
    ok(r.none === 0 && r.raider === 0 && r.far === 0 && r.old === 0, `${n}: only a zombie up close can bite: not a raider, not from a distance, not an old blow: ${JSON.stringify(r)}`);
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv[3]; S.day = 2; let early = 0; for (let i = 0; i < 400; i++) if (ZH.feverRoll(q)) early++; S.day = 6; let hit = 0; for (let i = 0; i < 4000; i++) if (ZH.feverRoll(q)) hit++; q.immune = true; let im = 0; for (let i = 0; i < 400; i++) if (ZH.feverRoll(q)) im++; q.immune = false; return { early, hit, im }; });
    ok(r.early === 0 && r.im === 0 && r.hit > 300 && r.hit < 500, `${n}: 1 in 10 (3D.432; was 1 in 4), never before day 3, never the immune one: ${JSON.stringify(r)}`);
    await p.evaluate(() => { ZH.S.day = 6; }); await p.waitForTimeout(n === 'phone' ? 6000 : 1500); await p.evaluate(() => { const x = document.getElementById('nfBox'); if (x) x.innerHTML = ''; });
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv[3]; S.pickles = 2; S.meds = 2; const h0 = ZH.infectionNow().hurt; q.bit = true; ZH.feverMorning(); return { f: q.fever, mode: q.mode, why: q.why, hurt: ZH.infectionNow().hurt - h0, nf: (document.getElementById('nfBox') || {}).innerText || '', name: q.name.split(' ')[0] }; });
    ok(r.f && r.f.d === 1 && r.mode === 'hospital' && /Bite fever/.test(r.why) && r.hurt === 1 && new RegExp(r.name + ' has bite fever').test(r.nf), `${n}: the fever starts the next morning: in bed, a notification, one more in the army's tally: ${JSON.stringify(r)}`);
    await p.waitForTimeout(700); if (n === 'phone') await p.screenshot({ path: path.join(out, 'fever_b1.png') });
    await p.evaluate(() => { const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; ZH.unitPanel(ZH.S.sv[3]); }); await p.waitForTimeout(700);
    r = await p.evaluate(() => { const x = document.querySelector('.fvBox'); if (!x) return null; x.scrollIntoView({ block: 'center' }); const B = [...document.querySelectorAll('.fvB')].map((e) => { const q = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' '), l: q.left, r: q.right, h: q.height }; }); const q = x.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' '), l: q.left, r: q.right, W: innerWidth, B }; });
    ok(r && /Bite fever ?Day 1 of 3/.test(r.t) && /Can't work or fight/.test(r.t) && /1 in 3 don't wake/.test(r.t) && r.l >= 0 && r.r <= r.W, `${n}: the page shows the fever: ${JSON.stringify(r && r.t)}`);
    ok(r && r.B.length === 2 && /Give a jar of pickles · you have 2/.test(r.B[0].t) && /Give medicine · 1 in 6 instead · you have 2/.test(r.B[1].t) && r.B.every((x) => x.l >= 0 && x.r <= r.W && x.h >= 44), `${n}: two buttons, easy to hit, inside the screen: ${JSON.stringify(r && r.B)}`);
    await p.waitForTimeout(300); if (n === 'phone') await p.screenshot({ path: path.join(out, 'fever_b2.png') });
    await p.click('.fvB[data-fv="med"]'); await p.waitForTimeout(300);
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv[3]; return { med: q.fever.med, meds: S.meds, t: document.querySelector('.fvBox').innerText.replace(/\s+/g, ' '), nb: document.querySelectorAll('.fvB').length }; });
    ok(r.med && r.meds === 1 && /1 in 6 don't wake/.test(r.t) && r.nb === 1, `${n}: medicine costs one and halves the odds: ${JSON.stringify(r)}`);
    await p.click('.fvB[data-fv="pick"]'); await p.waitForTimeout(300);
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv[3]; const o = { pick: q.fever.pick, pk: S.pickles, t: document.querySelector('.fvBox').innerText.replace(/\s+/g, ' '), nb: document.querySelectorAll('.fvB').length }; S.day++; ZH.feverMorning(); o.after = !!q.fever; o.nf = (document.getElementById('nfBox') || {}).innerText || ''; q.stateTicks = 0; return o; });
    ok(r.pick && r.pk === 1 && /should break by morning/.test(r.t) && r.nb === 0 && !r.after && /I feel fine\. Starving, though/.test(r.nf), `${n}: a jar of pickles breaks it the next morning: ${JSON.stringify(r)}`);
    await p.waitForTimeout(700); if (n === 'phone') { await p.evaluate(() => { try { ZH.closeP(); } catch (e) {} }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'fever_b3.png') }); }
    // with nothing: the day counts up; on the third morning they wake (forced) ...
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv[2], R = Math.random; const n0 = S.sv.length; q.bit = true; S.day++; ZH.feverMorning(); const d1 = q.fever.d; S.day++; ZH.feverMorning(); const d2 = q.fever && q.fever.d; ZH.FEVER.die = 0; S.day++; ZH.feverMorning(); const o = { d1, d2, alive: S.sv.includes(q), fever: !!q.fever, n: S.sv.length - n0 }; ZH.FEVER.die = 1 / 3; return o; });
    ok(r.d1 === 1 && r.d2 === 2 && r.alive && !r.fever && r.n === 0, `${n}: with nothing it runs three mornings, and some wake: ${JSON.stringify(r)}`);
    // ... or don't (forced)
    for (let k = 0; k < 4; k++) { await Q.clearCards(p); await p.waitForTimeout(100); }
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv[1], nm = q.name.split(' ')[0]; const n0 = S.sv.length; q.bit = true; S.day++; ZH.feverMorning(); S.day++; ZH.feverMorning(); ZH.FEVER.die = 1; S.day++; ZH.feverMorning(); ZH.FEVER.die = 1 / 3; const m = document.getElementById('eventModal'); return { gone: !S.sv.includes(q), n: S.sv.length - n0, card: m ? m.innerText.replace(/\s+/g, ' ').slice(0, 220) : '', nm, fallen: (S.fallen || []).slice(-1)[0] }; });
    ok(r.gone && r.n === -1 && new RegExp(r.nm + " didn't wake\\. Bite fever, the third morning").test(r.card) && /A jar of pickles breaks it overnight/.test(r.card) && r.fallen && /bite fever/.test(r.fallen.cause), `${n}: or they don't wake: ${JSON.stringify(r)}`);
    await p.waitForTimeout(500); if (n === 'phone') await p.screenshot({ path: path.join(out, 'fever_b4.png') });
    await p.close();
  }
  if (!process.env.ONE || process.env.ONE === 'phone') { fs.writeFileSync(path.join(out, 'fvb.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:390px 390px;gap:26px 22px;padding:22px">${[['1 · From the real build: the morning after a bite', 1], ['2 · Their page: the fever and what you can do', 2], ['3 · Next morning, with pickles', 3], ['4 · The third morning, with nothing (1 in 3)', 4]].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;min-height:44px">${x[0]}</div><img src="fever_b${x[1]}.png" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 846, h: 1890, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/fvb.html'); await s.waitForTimeout(500); await s.screenshot({ path: path.join(out, 'fever_built_sheet.png') }); fs.unlinkSync(path.join(out, 'fvb.html')); for (const k of [1, 2, 3, 4]) try { fs.unlinkSync(path.join(out, `fever_b${k}.png`)); } catch (e) {} }
  await b.close(); console.log(bad ? `fever_check: ${bad} FAILED` : 'fever_check: all passed'); process.exit(bad ? 1 : 0);
})();
