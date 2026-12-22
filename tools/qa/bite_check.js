// tools/qa/bite_check.js — Story build chat: the scene "The first bite" (docs/project/22-STORY-TEXTS.md), started by the town's first bite fever.
// At three phone sizes, phone look, in a new town: the game's lines are the page's, word for word; with one jar of pickles, the first fever at level 2
// plays lines 1 and 2 in order (bubbles over Amy, Marcus and Ben, kept in The Haven with the bitten person's name filled in) and Ben's jar is used;
// the next morning the bitten person says line 3 as their own bubble, Amy answers, and the old notification does not say it a second time; a second
// fever plays nothing; with no pickles only Amy and Marcus speak and nothing follows (a jar given by hand later keeps its notification); a town at
// level 9 plays nothing; when Amy is the one bitten she says nothing from her bed and does not answer herself; a scene already playing is finished first.
// Pictures (phone size, from the real build): runs/ui_samples/scene_bite_town.png (the bubbles) and scene_bite.png (The Haven's thread).
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const doc = fs.readFileSync(path.join(__dirname, '../../docs/project/22-STORY-TEXTS.md'), 'utf8');
function docLines(title) { const i = doc.indexOf('**' + title); if (i < 0) return null; let sec = doc.slice(i); const j = sec.indexOf('\n\n'); if (j > 0) sec = sec.slice(0, j); const L = [];
  for (const row of sec.split('\n').slice(1)) { const re = /(?:💬|✉️) ([\w{}]+)[^:"]*: "([^"]*)"/g; let m; while ((m = re.exec(row))) L.push([m[1], m[2]]); }
  return L; }
const PAGE = docLines('The first bite'); const fill = (L, nm) => L.map((x) => [x[0].split('{bitten}').join(nm), x[1].split('{bitten}').join(nm)]);
const J = JSON.stringify; const nz = (a) => a.map((x) => x.replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').trim());   /* the game swaps some emoji for its own icons (icons.js), which have no text */
// in the page: a clean town at the given level, everyone up and about, no fevers, no scene played yet (the hourly scenes marked as done)
const reset = (p, lv, pickles) => p.evaluate(([lv, pickles]) => { const S = ZH.S; for (const m of document.querySelectorAll('#eventModal .evBox:not(.liveCard) button')) m.click(); S.lvl = lv; S.pickles = pickles; S.sc = { done: { beans: 1, rot: 1 } };
  for (const q of S.sv) { delete q.fever; q.bit = false; q.sleeping = false; if (q.mode === 'useFacility' || q.mode === 'hospital') q.mode = 'free'; q.stateTicks = 0; q.facility = null; q.bark = null; q.barkNext = 0; } const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; }, [lv, pickles]);
// bite the named person (or the first one who is not one of the four) and run the morning; then play whatever scene is playing to its end
const bite = (p, name) => p.evaluate((name) => { const S = ZH.S, q = name ? S.sv.find((x) => x.name.split(' ')[0] === name) : S.sv.find((x) => !/^(Amy|Marcus|Ben|Lena)\b/.test(x.name) && !x.fever && x.hp > 0); if (!q) return null; const n0 = ZH.hv().msgs.length; q.bit = true; S.day++; ZH.feverMorning(); return { n0, id: q.id, nm: q.name.split(' ')[0], fever: !!q.fever, cur: S.sc.cur && S.sc.cur.id, q: S.sc.q || [] }; }, name);
const play = (p, n0) => p.evaluate((n0) => { const S = ZH.S, H = ZH.hv(), said = []; let seen = n0 == null ? H.msgs.length : n0, guard = 0; const take = () => { for (; seen < H.msgs.length; seen++) { const m = H.msgs[seen], q = S.sv.find((x) => x.name.split(' ')[0] === m.w); said.push({ w: m.w, t: m.t, bub: !!(q && q.bark && q.bark.t.toLowerCase() === m.t.toLowerCase()) }); } };
  take(); while (S.sc.cur && guard++ < 400) { ZH.scTick(); take(); } return { said, cur: S.sc.cur, done: S.sc.done, jar: !!S.sc.jar, pk: S.pickles, nf: (document.getElementById('nfBox') || {}).innerText || '' }; }, n0);
const WORDS = (r) => J(r.said.map((x) => [x.w, x.t]));
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  ok(PAGE && PAGE.length === 12, `the page has the scene's twelve lines (five spoken, seven texts since 3D.539): ${J(PAGE)}`);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'SCENES, scStart, scTick, scHour, scStore, hv, showHaven, closeP, fac, ui, feverMorning, feverGive, FEVER, mk, freeFirst, clearSpot' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1200);
    // the words
    let r = await p.evaluate(() => [...ZH.SCENES.bite.L, ...ZH.SCENES.bite2.L].map((l) => [l[1], l[2]]).concat([[ZH.SCENES.bite.L.every((l, i) => l[0] === (i < 3 ? 'say' : 'tx')) && ZH.SCENES.bite2.L.every((l, i) => l[0] === (i < 2 ? 'say' : 'tx')), ZH.SCENES.bite.when() || ZH.SCENES.bite2.when()]]));
    const kinds = r.pop(); ok(J(r) === J(PAGE) && kinds[0] && !kinds[1], `${n}: the game's lines are the page's, word for word, all said in town, none started by the hour:\n     game ${J(r)}\n     page ${J(PAGE)}`);
    // a town with nobody but the four: one more person walks in, so the bitten one is not one of them
    await p.evaluate(() => { const S = ZH.S; S.day = Math.max(S.day, 6); S.hour = 9; const a = S.sv.find((q) => /^Amy\b/.test(q.name)), v = ZH.mk(ZH.freeFirst(), 'Civilian', 1, a.w.x + 1.2, a.w.y + .8, S.sv.length); ZH.clearSpot(v); v.src = 'event'; v.mode = 'free'; S.sv.push(v); }); await p.waitForTimeout(1500);
    r = await p.evaluate(() => ZH.S.sv.map((q) => q.name)); ok(r.some((x) => !/^(Amy|Marcus|Ben|Lena)\b/.test(x)), `${n}: the town has someone who is not one of the four: ${J(r)}`);
    // 1. one jar of pickles, level 2: lines 1 and 2, the jar is used
    await reset(p, 2, 1);
    // for the picture: in the game the lines come seven seconds apart; the check says them in one go, so the three stand apart and no bubble covers another
    if (n === 'phone') { await p.evaluate(() => { const S = ZH.S, at = (nm) => S.sv.find((q) => q.name.split(' ')[0] === nm), a = at('Amy'), put = (q, dx, dy) => { if (q.chatWith) { q.chatWith.chatWith = null; q.chatWith = null; q.faceW = null; q.mode = 'free'; }   /* someone moved in the middle of a chat leaves it first: a chat with no place to stand stopped the town */ q.w = { x: a.w.x + dx, y: a.w.y + dy }; ZH.clearSpot(q); q.pv = { ...q.w }; q.moving = false; q.dest = null; q.path = null; q.target = null; q.stateTicks = 400; }; put(at('Marcus'), 1.7, -1.7); put(at('Ben'), 3.2, 3.2); put(a, 0, 0); }); await p.waitForTimeout(600); }
    let n0, st = await bite(p);
    ok(st && st.fever && st.cur === 'bite', `${n}: the first bite fever starts the scene: ${J(st)}`); if (!st) { await p.close(); continue; }
    const want = fill(PAGE, st.nm); r = await play(p, st.n0);   /* from before the morning: the game's own clock may say the first line before the check does */
    ok(WORDS(r) === J(want.slice(0, 6)), `${n}: lines 1 and 2 are said in order and kept in The Haven, with ${st.nm}'s name: ${J(r.said)}`);
    ok(r.said.length === 6 && r.said.every((x, i) => (i < 3) === x.bub), `${n}: bubbles over Amy, Marcus and Ben (the three texts after them are not spoken): ${J(r.said.map((x) => x.bub))}`);
    ok(r.pk === 0 && r.jar && r.done.bite && !r.cur && await p.evaluate((id) => { const q = ZH.S.sv.find((x) => x.id === id); return !!(q.fever && q.fever.pick); }, st.id), `${n}: Ben's jar is used and the scene is over: ${J({ pk: r.pk, jar: r.jar, done: r.done })}`);
    ok(/has bite fever/.test(r.nf), `${n}: the fever's own notification is still there: ${J(r.nf)}`);
    if (n === 'phone') { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'scene_bite_town.png') }); }
    // the next morning: lines 3 and 4; the notification does not say line 3 a second time
    await p.evaluate(() => { const x = document.getElementById('nfBox'); if (x) x.innerHTML = ''; for (const q of ZH.S.sv) { q.bark = null; q.sleeping = false; } });
    r = await p.evaluate((id) => { const S = ZH.S, q = S.sv.find((x) => x.id === id), n0 = ZH.hv().msgs.length; S.day++; ZH.feverMorning(); return { n0, fever: !!q.fever, cur: S.sc.cur && S.sc.cur.id, nf: (document.getElementById('nfBox') || {}).innerText || '' }; }, st.id);
    ok(!r.fever && r.cur === 'bite2' && !/I feel fine/.test(r.nf), `${n}: the pickles break the fever, the second half starts, and the old notification is not doubled: ${J(r)}`);
    const m0 = r.n0; let up = false; for (let k = 0; k < 60 && !up; k++) { await p.waitForTimeout(250); up = await p.evaluate((id) => { const q = ZH.S.sv.find((x) => x.id === id); q.sleeping = false; return q.mode !== 'hospital' || ZH.hv().msgs.length > 1e9; }, st.id); }
    ok(up, `${n}: ${st.nm} is out of bed by themselves`);
    r = await play(p, m0);
    ok(WORDS(r) === J(want.slice(6)), `${n}: lines 3 and 4 the next morning, ${st.nm}'s own line first: ${J(r.said)}`);
    ok(r.said.length === 6 && r.said.every((x, i) => (i < 2) === x.bub), `${n}: ${st.nm}'s line is their own bubble, and Amy's hers: ${J(r.said.map((x) => x.bub))}`);
    ok(r.done.bite2 && !r.cur && !/I feel fine/.test(r.nf) && await p.evaluate(() => ZH.hv().msgs.filter((m) => m.t === "I feel fine now. I'm starving, though.").length === 1), `${n}: said once, in The Haven only: ${J(r.nf)}`);
    await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(500);
    r = await p.evaluate((k) => { const B = [...document.querySelectorAll('#ib .txB.them')].slice(-k); return { t: B.map((x) => x.innerText), who: [...document.querySelectorAll('#ib .hvWho')].slice(-8).map((x) => x.innerText), in: B.every((x) => { const q = x.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.width > 20 && q.height >= 20; }) }; }, want.length);
    ok(J(nz(r.t)) === J(nz(want.map((x) => x[1]))) && r.in && r.who.includes(st.nm), `${n}: the whole scene reads in The Haven's thread, inside the screen, under the right names: ${J(r)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'scene_bite.png') });
    await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(200);
    // 2. a second fever later: nothing plays
    r = await p.evaluate(() => { const S = ZH.S, q = S.sv.find((x) => /^Lena\b/.test(x.name)), n0 = ZH.hv().msgs.length; S.pickles = 1; q.bit = true; S.day++; ZH.feverMorning(); for (let i = 0; i < 30; i++) ZH.scTick(); return { fever: !!q.fever, cur: S.sc.cur, q: S.sc.q || [], more: ZH.hv().msgs.length - n0, pk: S.pickles }; });
    ok(r.fever && !r.cur && !r.q.length && r.more === 0 && r.pk === 1, `${n}: a second fever plays nothing and takes no jar: ${J(r)}`);
    // 3. no pickles: only Amy and Marcus; nothing the next morning; a jar given by hand later keeps its own notification
    await reset(p, 2, 0); st = await bite(p); r = await play(p, st.n0);
    ok(st.cur === 'bite' && WORDS(r) === J(fill(PAGE, st.nm).slice(0, 2)) && r.said.every((x) => x.bub) && !r.jar && r.done.bite, `${n}: with no pickles only Amy and Marcus speak: ${J(r.said)}`);
    r = await p.evaluate((id) => { const S = ZH.S, q = S.sv.find((x) => x.id === id), n0 = ZH.hv().msgs.length; S.day++; ZH.feverMorning(); const a = { cur: S.sc.cur, d: q.fever && q.fever.d }; S.pickles = 1; const gave = ZH.feverGive('pick', id); document.getElementById('nfBox').innerHTML = ''; S.day++; ZH.feverMorning(); for (let i = 0; i < 30; i++) ZH.scTick(); return { a, gave, fever: !!q.fever, cur: S.sc.cur, b2: !!S.sc.done.bite2, more: ZH.hv().msgs.length - n0, nf: document.getElementById('nfBox').innerText }; }, st.id);
    ok(!r.a.cur && r.a.d === 2 && r.gave && !r.fever && !r.cur && !r.b2 && r.more === 0 && /I feel fine now\. I'm starving, though/.test(r.nf), `${n}: no second half without Ben's jar; a jar given by hand later tells it as before: ${J(r)}`);
    // 4. a town at level 9: nothing plays
    await reset(p, 9, 1); st = await bite(p); r = await play(p, st.n0);
    ok(st.fever && !st.cur && !r.said.length && r.pk === 1 && !r.done.bite && await p.evaluate(() => ZH.S.sc.bid == null), `${n}: a town at level 9 plays nothing: ${J({ st, said: r.said })}`);
    // 5. Amy is the one bitten: she says nothing from her bed, and does not answer herself the next morning
    await reset(p, 3, 1); st = await bite(p, 'Amy'); r = await play(p, st.n0);
    ok(st.cur === 'bite' && WORDS(r) === J(PAGE.slice(1, 6)) && r.pk === 0, `${n}: Amy bitten: Marcus and Ben only: ${J(r.said)}`);
    n0 = await p.evaluate(() => { const S = ZH.S, n0 = ZH.hv().msgs.length; S.day++; ZH.feverMorning(); return n0; });
    up = false; for (let k = 0; k < 60 && !up; k++) { await p.waitForTimeout(250); up = await p.evaluate((id) => { const q = ZH.S.sv.find((x) => x.id === id); q.sleeping = false; return q.mode !== 'hospital'; }, st.id); }
    r = await play(p, n0); ok(up && WORDS(r) === J([['Amy', PAGE[6][1]], PAGE[8], PAGE[9], PAGE[10]]) && r.said[0].bub && r.done.bite2, `${n}: Amy bitten: she says she feels fine, and nobody says "The fever's gone. It's completely gone.": ${J(r.said)}`);
    // 6. another scene is playing when the fever starts: it is finished first, then this one plays
    await reset(p, 1, 0); st = await p.evaluate(() => { const S = ZH.S; delete S.sc.done.beans; const n0 = ZH.hv().msgs.length; ZH.scStart('beans'); ZH.scTick(); const q = S.sv.find((x) => !/^(Amy|Marcus|Ben|Lena)\b/.test(x.name)); q.bit = true; S.day++; ZH.feverMorning(); return { n0, nm: q.name.split(' ')[0], cur: S.sc.cur.id, q: S.sc.q }; });
    r = await play(p, st.n0); const beans = await p.evaluate(() => ZH.SCENES.beans.L.map((l) => [l[1], l[2]]));
    ok(st.cur === 'beans' && J(st.q) === '["bite"]' && WORDS(r) === J(beans.concat(fill(PAGE, st.nm).slice(0, 2))) && r.done.beans && r.done.bite && !r.cur, `${n}: a scene already playing is finished first: ${J({ st, said: r.said.map((x) => x.t) })}`);
    await reset(p, 1, 0);
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close();
  }
  await b.close(); console.log(bad ? `bite_check: ${bad} FAILED` : 'bite_check: all passed'); process.exit(bad ? 1 : 0);
})();
