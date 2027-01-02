// tools/qa/denny_check.js — 3D.554 "The bitten man returns: Denny Marsh" (45-STORY-OPENING-SLOWER.md §9; owner, 16 Dec: "Yes, as drafted").
// The lines first (the Walker's hairnet and Denny's Greenwater figure come later):
//  - Path A (S.bittenMan 'left'): at level 3 or 4 the first Walker put down in town at night drops his phone, always, and only once; the morning
//    after, Lena's photo and the five texts, then his phone in the chat with Look (not the usual "had a phone on it" texts); looking at it brings
//    "this was his", Amy, Ben, and Marcus said aloud in town, not in the chat; Denny's name tag goes in Files; "Who it was" still counts 16.
//  - Path A never happens after Help him, below level 3, by day, or for a Runner.
//  - Path B (S.bittenMan 'helped'): level 4, Greenwater met, Lena's photo of him at the well and the five texts; two days on at level 5, June's
//    thank-you in her thread with Come and cook / Stay where you're safe; Come brings Denny Marsh, a Cook, to the Haven the next morning
//    ("Hello. Is anyone hungry?" / "you have no idea"); Stay gives June's next-morning text and a jar every 3 levels; the recipe in Files.
// Pictures (390x844): runs/ui_samples/denny_01_morning.png, denny_02_phone.png, denny_03_well.png, denny_04_thanks.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  const fresh = async () => { const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'dennyTag, scHour, scTick, scStore, SCENES, phoneDrop, phonePickUp, phoneOpen, phoneStore, phonesN, fileStore, showHaven, closeP, fac, dennyHour, ui, NF, hvFlush' });
    await Q.newGame(p); await p.evaluate(() => { const S = ZH.S; S.hvOff = 0; S.sc2 = null; S.sc = null; S.hv = null; S.denny = null; S.phones = []; S.introOff = true; ZH.NF.list.length = 0; }); return p; };
  const texts = (p) => p.evaluate(() => ZH.S.hv.msgs.map((m) => m.w + ': ' + m.t));
  const play = (p) => p.evaluate(() => { if (ZH.S.hv && ZH.S.hv.pend && ZH.S.hv.pend.length) ZH.hvFlush(); for (let k = 0; k < 400; k++) { const C = ZH.S.sc; if (!C || !C.cur) { ZH.scHour(); if (!ZH.S.sc || !ZH.S.sc.cur) break; } ZH.scTick(); } });   /* the scene's lines without the waits */
  const shot = async (p, f) => { await Q.clearCards(p); await p.waitForTimeout(250); await Q.shot(p, path.join(out, f)); };
  const btns = async (p) => { for (let k = 0; k < 60; k++) { if (await p.evaluate(() => document.querySelectorAll('#eventModal .txO').length)) return; await p.waitForTimeout(300); } };   /* June's texts land one by one */
  const okBtn = async (p) => { await btns(p); await p.evaluate(() => { const b = [...document.querySelectorAll('#eventModal .txO')].find((x) => /^OK/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(800); };   /* the thread's OK after an answer */
  const walker = (p, o) => p.evaluate((o) => { const S = ZH.S, q = S.sv[0], z = { type: o.type || 'walker', hp: 1, w: { x: q.w.x + .5, y: q.w.y + .5 } }; S.z = S.z.filter((x) => !x.denny); S.z.push(z); ZH.dennyTag(z); const tagged = !!z.denny; z.hp = 0; S.z.splice(S.z.indexOf(z), 1); ZH.phoneDrop(z); return tagged; }, o || {});   /* 3D.556: a Walker comes in (tagged at night), then is put down in town */

  /* Path A */
  let p = await fresh();
  await p.evaluate(() => { const S = ZH.S; S.bittenMan = 'left'; S.day = 5; S.lvl = 3; S.hour = 22; });
  await walker(p, { type: 'runner' }); ok(await p.evaluate(() => !ZH.S.denny), 'A: a Runner is not Denny');
  await p.evaluate(() => { ZH.S.hour = 14; }); await walker(p); ok(await p.evaluate(() => !ZH.S.denny), 'A: not by day');
  await p.evaluate(() => { ZH.S.hour = 22; ZH.S.lvl = 2; }); await walker(p); ok(await p.evaluate(() => !ZH.S.denny), 'A: not below level 3');
  await p.evaluate(() => { ZH.S.lvl = 3; ZH.S.phones = []; }); await walker(p);
  let a = await p.evaluate(() => ({ d: ZH.S.denny, ph: ZH.S.phones.map((x) => x.k) }));
  ok(a.d && a.d.k === 'A' && a.d.d === 5 && a.ph.join() === 'denny', `A: the first Walker at night drops his phone: ${JSON.stringify(a)}`);
  await walker(p); ok(await p.evaluate(() => ZH.S.phones.filter((x) => x.k === 'denny').length === 1), 'A: only once');
  await p.evaluate(() => { ZH.S.hour = 3; ZH.scHour(); }); ok(await p.evaluate(() => !ZH.S.sc.cur), 'A: nothing in the night itself');
  await p.evaluate(() => { ZH.S.day = 6; ZH.S.hour = 7; ZH.phonePickUp(); }); ok(await p.evaluate(() => !ZH.S.hv || !ZH.S.hv.msgs.some((m) => /had a phone/.test(m.t))), 'A: not the usual "had a phone on it" texts');
  await play(p); let T = await texts(p);
  const A1 = ["pic: Lena|one of the zombies last night had a hairnet on. it just stopped at the gate and looked at us", "Amy: I know who that is. It's the man from the road. I bandaged him at the camp, and he thanked me.", "Amy: I saw the bite that night at the camp, and I didn't tell anyone until we were on the road.", "Marcus: It wouldn't have changed anything, Amy. We all had to run.", "Ben: He kept calling after us. I could hear him all the way down the road.", "Lena: i heard him too. i'd still run if it happened again. i just feel horrible about it", "Marcus: We all do. Let's give him a proper burial.", 'phone: denny|Lena'];
  ok(JSON.stringify(T.slice(-8)) === JSON.stringify(A1), `A: scene 1 the morning after: ${JSON.stringify(T.slice(-8))}`);
  a = await p.evaluate(() => ({ st: ZH.phoneStore().denny, ground: ZH.S.phones.length, n: ZH.phonesN() }));
  ok(a.st && a.st.u && !a.ground && a.n === 0, `A: his phone is in Files, not on the ground, and not one of the 16: ${JSON.stringify(a)}`);
  await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400);
  ok(await p.evaluate(() => /Denny Marsh/.test(document.querySelector('#ib .fpCard').innerText)), 'A: the chat card says Denny Marsh');
  await shot(p, 'denny_01_morning.png');
  await p.evaluate(() => document.querySelector('#ib .fpCard .scGo').click()); await p.waitForTimeout(400);
  a = await p.evaluate(() => document.getElementById('fpBox').innerText); ok(/400 trays done/.test(a) && /Who it was · 0 of 16/.test(a), `A: his lock screen: ${a.replace(/\n/g, ' | ')}`);
  await shot(p, 'denny_02_phone.png');
  await p.evaluate(() => document.getElementById('fpClose').click());
  await play(p); T = await texts(p);
  ok(JSON.stringify(T.slice(-3)) === JSON.stringify(["pic: Lena|this was on his phone", "Amy: That's Millbrook Elementary. He must have cooked for the whole school.", "Ben: He fed four hundred kids a day, and he ended up on a road with nothing to eat."]), `A: scene 2 when the phone is looked at: ${JSON.stringify(T.slice(-4))}`);
  ok(!T.some((t) => /his place at the fire/.test(t)), "A: Marcus's line is not in the chat");
  ok(await p.evaluate(() => !!ZH.fileStore().p['denny.0'] && !!ZH.S.sc.done.dennyA2), "A: Denny's name tag in Files");
  await p.close();

  /* Path A never after Help him */
  p = await fresh(); await p.evaluate(() => { const S = ZH.S; S.bittenMan = 'helped'; S.day = 5; S.lvl = 3; S.hour = 22; }); await walker(p);
  ok(await p.evaluate(() => !ZH.S.denny || ZH.S.denny.k !== 'A'), 'A: not after Help him');
  /* Path B */
  await p.evaluate(() => { const S = ZH.S; S.lvl = 4; S.hour = 10; S.day = 9; const F = ZH.fac('green'); F.met = true; F.att = 30; });
  await play(p); T = await texts(p);
  const B1 = ["pic: Lena|look who's at Greenwater! it's the man we helped on the road", "Amy: He's alive? With that fever, he should have died days ago.", "Marcus: How did he survive it?", "Lena: June says it was the pickles. he ate a whole jar of them", "Ben: Pickles! What did I say!", "Amy: I really didn't believe it. I'm sorry, Ben."];
  ok(JSON.stringify(T.slice(-6)) === JSON.stringify(B1), `B: scene 1, the man at the well: ${JSON.stringify(T.slice(-6))}`);
  await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400); await shot(p, 'denny_03_well.png'); await p.evaluate(() => ZH.closeP());
  await p.evaluate(() => { ZH.S.day = 10; ZH.S.lvl = 5; }); await play(p); ok(await p.evaluate(() => !document.querySelector('#eventModal .txBox')), 'B: not the next day');
  await p.evaluate(() => { ZH.S.day = 11; }); await play(p); await btns(p);
  a = await p.evaluate(() => { const m = document.querySelector('#eventModal'); return { txt: m.innerText, bs: [...m.querySelectorAll('.txO')].map((x) => x.innerText.split('\n')[0]) }; });
  ok(/he cooks for everyone/.test(a.txt) && /lady who bandaged his arm/.test(a.txt) && /here.s my soup recipe/.test(a.txt) && a.bs.includes('Come and cook for us.') && a.bs.includes("Stay where you're safe."), `B: the thank-you in June's thread: ${JSON.stringify(a)}`);
  await shot(p, 'denny_04_thanks.png');
  await p.evaluate(() => [...document.querySelectorAll('#eventModal .txO')].find((x) => /Come and cook/.test(x.innerText)).click()); await p.waitForTimeout(3000); await okBtn(p);
  a = await p.evaluate(() => ({ d: ZH.S.denny, f: !!ZH.fileStore().p['denny.1'], cook: ZH.S.sv.some((q) => q.name === 'Denny Marsh') }));
  ok(a.d.pick === 'come' && a.f && !a.cook, `B: Come: the recipe now, Denny tomorrow: ${JSON.stringify(a)}`);
  await p.evaluate(() => { ZH.S.day = 12; ZH.S.hour = 7; }); await play(p); await Q.clearCards(p); await play(p); T = await texts(p);
  a = await p.evaluate(() => { const q = ZH.S.sv.find((x) => x.name === 'Denny Marsh'); return q && { job: q.job, age: q.age }; });
  ok(a && a.job === 'Cook' && a.age === 47, `B: Denny Marsh, a Cook, 47: ${JSON.stringify(a)}`);
  ok(JSON.stringify(T.slice(-2)) === JSON.stringify(["Denny: Hello! I'm Denny. Is anyone hungry?", "Lena: always. please come in"]), `B: the next morning: ${JSON.stringify(T.slice(-2))}`);
  await p.close();

  /* Path B, Stay */
  p = await fresh(); await p.evaluate(() => { const S = ZH.S; S.bittenMan = 'helped'; S.lvl = 5; S.hour = 10; S.day = 11; const F = ZH.fac('green'); F.met = true; F.att = 30; S.denny = { k: 'B', b1: 8 }; S.sc = { done: { dennyB1: 8 } }; });
  await play(p); await btns(p);
  await p.evaluate(() => [...document.querySelectorAll('#eventModal .txO')].find((x) => /Stay where/.test(x.innerText)).click()); await p.waitForTimeout(3000); await okBtn(p);
  await p.evaluate(() => { ZH.S.day = 12; ZH.S.hour = 7; }); await play(p); await p.waitForTimeout(2500);
  a = await p.evaluate(() => (ZH.fac('green').msgs || []).map((m) => m.t)); ok(a.some((t) => /Denny's staying with us/.test(t)), `B: Stay: June's text the next morning: ${JSON.stringify(a.slice(-3))}`);
  await Q.clearCards(p);
  a = await p.evaluate(() => { const S = ZH.S, n0 = S.pickles || 0; ZH.dennyHour(); const n1 = S.pickles || 0; S.lvl = 8; ZH.dennyHour(); ZH.dennyHour(); return [n0, n1, S.pickles || 0, S.sv.some((q) => q.name === 'Denny Marsh')]; });
  ok(a[1] === a[0] && a[2] === a[0] + 1 && !a[3], `B: Stay: a jar every 3 levels, and no cook: ${JSON.stringify(a)}`);
  await p.close();
  await b.close(); console.log(bad ? `denny_check: ${bad} FAILED` : 'denny_check: ok'); process.exit(bad ? 1 : 0);
})();
