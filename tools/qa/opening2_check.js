// tools/qa/opening2_check.js — W321 (owner, 15 Dec: "Yes, go"; docs/project/45-STORY-OPENING-SLOWER.md): the new opening, played through.
// 1. THE WHOLE OPENING WITHOUT A TAP (phone 390x844): the found phone is picked up, then nothing is touched until Hello: Act 1 (the phone, by itself), Act 2 (the highway camp),
//    Act 3 (the run, the bitten man, the choice, which times out into Keep running), Act 4 (the farm at sunrise), Hello. Every line shown is read from the screen, in order, and must
//    be in the approved section 8 of the plan (word for word); a bubble is always inside the screen; the HUD is hidden; the pick is saved (bittenMan 'left'); Hello's Start reaches
//    Nobody jumps: while the picture is not black, no one in a scene moves further in a frame than a run allows (W326: the bitten man used to snap about). Hello's Start reaches
//    Day 1: the camp is raised, Ben's charger scene plays by itself right after Hello, once; the pick came with the town. Pictures on the way (runs/ui_samples/opening2_*.png).
// 2. Day 1's scenes: dusk (texts, no scene) and the first 06:00 (one line each, then "You made it"), once each, only when it is safe.
// 3. Help him (a tap): the pick is 'helped' and goes into the town. 4. Skip: in Act 1 (Hello at once, no scenes later), in Act 2 and in Act 3 (Hello over the stage). 5. An old town
//    (no S.sc2) never plays a scene. 6. Three phone sizes: Acts 2 and 3 start with every bubble and the choice inside the screen.
// Run: ZH_NOSERVER=1 node tools/qa/opening2_check.js   (ONLY=full|day1|help|skip|sizes for one part; PICS=0 for no pictures)
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m.split(':')[0]); };
const ONLY = process.env.ONLY || '', want = (k) => !ONLY || ONLY === k, PICS = process.env.PICS !== '0';
const doc = ['45-STORY-OPENING-SLOWER.md', '22-STORY-TEXTS.md', '56-DIALOGUE-CHECK-22-DEC.md'].map((f) => fs.readFileSync(path.join(__dirname, '../../docs/project/' + f), 'utf8')).join('\n');   // the new lines are section 8 of the plan; the earlier approved ones are in the story texts
const BM = 'Bandaged man', LINES = [   // the lines, in the order they are shown (who, text); sections 8 and 10 of the plan
  [BM, "It's only a scratch, honest. Thank you."], ['Lena', "we're missing a can of food. i counted them twice."], ['Marcus', "Then we make it last. Everyone eats a bit less today."], ['Ben', "When this is over, I'm going to grow so much food we'll never have to count it again."], ['Lena', "Amy, do you ever miss your old job?"], ['Amy', "No. Not even for a day. Now eat, before it gets cold."],
  ['Marcus', "That's the alarm bell! Grab your packs, we're leaving!"],
  ['Marcus', "The north fence is down. I know these roads, so stay close to me."], ['Lena', "i grabbed two packs of food. that's all i could carry"], [BM, "I'm not one of them! Please, wait for me!"], ['Amy', "He's been bitten. I'm sorry, but we can't stop for him."], ['Marcus', "It's your call. Do we stop for him or keep running?"],
  ['Amy', "We had to leave him. I feel awful about it."], ['Marcus', "That's a delivery truck. I used to drive one just like it. There could be anything in the back."], ['Lena', 'ooh, two baseball bats. these are mine now'], ['Marcus', 'And two work jackets. Thick ones. Put one on, Lena.'], ['Ben', "My uncle has a farm near here. We could be safe there."],
  ['Ben', "Those are my uncle's boots. I really thought he'd be here."], ['Ben', "This is my uncle's fire pit. We used to sit out here every summer."], ['Lena', "everyone else from the camp is gone. it's just us now."], ['Amy', "There are five of us. That's enough to start again."], ['Marcus', "You got us out of there. So you tell us what we do next."]];
const HELP = [['Marcus', "Okay, but be quick! Ten seconds, then we have to go!"], ['Amy', "You're the man I bandaged at the camp. Hold still for me."], [BM, "I'm still me, I swear. I've seen people turn, and it doesn't look like this."], ['Amy', "I can't cure a bite. All I can do is wrap it. Keep it clean, alright?"], [BM, "You're the only ones who stopped for me. Now go. I'd only slow you down."], ['Marcus', "Time's up! They're almost here, move!"], ['Marcus', "That's a delivery truck. I used to drive one just like it. There could be anything in the back."]];
const watchJumps = (p) => p.addInitScript(() => { const J = window.__j = { n: 0, bad: [], frozen: 0, note: '' }; let last = new Map(), lb = 1; const f = () => { requestAnimationFrame(f); const S = window.ZH && ZH.S, C = S && S.cut; if (!C || !C.scene) { last = new Map(); return; }   /* W326: every frame, everyone in the scene */
  const e = document.getElementById('scBlk'), bk = e ? +getComputedStyle(e).opacity : 0, now = new Map(); for (const q of [...S.sv.slice(0, 4), ...(C.extras || []), ...(C.zs || [])]) now.set(q, [q.w.x, q.w.y, q.cutName || q.name || 'zombie']);
  if (bk < .95 && lb < .95) for (const [q, a] of now) { const o = last.get(q); if (!o) continue; J.n++; const d = Math.hypot(a[0] - o[0], a[1] - o[1]); const seen = (x, y) => { try { const w = ZH3D.screenOf(x, y, .6); return w.x > -.05 && w.x < 1.05 && w.y > -.1 && w.y < 1.1; } catch (er) { return true; } }; if (d > .3 && (!q.folk || seen(a[0], a[1]) || seen(o[0], o[1])))   /* 27 Dec: the camp's other people wait out of the picture between their runs */ J.bad.push(`${C.scene} ${a[2]} ${d.toFixed(1)}`); }
  const nt = document.querySelector('.ocNote'); if (nt) J.note = nt.innerText.replace(/\s+/g, ' '); const cd = document.querySelector('.ocCard'); if (cd) J.cards = [...new Set([...(J.cards || []), cd.innerText.replace(/\s+/g, ' ')])]; last = now; lb = bk; }; requestAnimationFrame(f); });
const stageStart = (p, extra) => p.addInitScript((x) => { try { if (sessionStorage.getItem('o2')) return; sessionStorage.setItem('o2', '1'); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhSlot', '1'); localStorage.setItem('zhNewName', 'Zombie Haven'); localStorage.setItem('zhNewOpts', JSON.stringify({ start: 'camp', diff: 'normal', map: 'farm', ...x })); } catch (e) {} }, extra);
const ownClock = (p) => { p._clock = 1; return p.addInitScript(() => { const rp = performance.now.bind(performance), rr = requestAnimationFrame.bind(window); let v = null, r0 = 0, real = true, q = [];   /* no graphics card here: while a scene plays, the check moves the game's clock itself, 33 ms a frame, and draws only the frames it looks at. thaw() gives the clock back */
  performance.now = () => (v == null ? rp() : real ? v + rp() - r0 : v); window.requestAnimationFrame = (f) => (real ? rr(() => (real ? f(performance.now()) : q.push(f))) : q.push(f));
  window.__ck = { freeze() { if (real) { v = performance.now(); real = false; } }, thaw() { if (real) return; r0 = rp(); real = true; const l = q; q = []; l.forEach((f) => requestAnimationFrame(f)); },
    step(n) { const R = window.ZH3D, fr = R && R.frame; for (let k = 0; k < n; k++) { if (R) R.frame = k < n - 1 ? () => {} : fr; v += 33; for (const a of document.getAnimations()) if (a.playState !== 'finished') { a.pause(); const e = a.effect.getComputedTiming().endTime, t = (+a.currentTime || 0) + 33; if (t >= e) a.finish(); else a.currentTime = t; } const l = q; q = []; l.forEach((f) => f(v)); } } }; }); };
const rest = async (p, ms) => { const did = p._clock && await ev(p, (n) => { const C = window.ZH && ZH.S && ZH.S.cut; if (!C || !C.scene || !window.ZH3D || !ZH3D.ready || !ZH3D.people().size) { if (window.__ck) __ck.thaw(); return 0; } __ck.freeze(); __ck.step(n); return 1; }, Math.round(ms / 33)); if (!did) await p.waitForTimeout(ms); };
const ev = (p, f, a) => p.evaluate(f, a).catch(() => null);
const snap = (p, name) => PICS ? p.screenshot({ path: path.join(out, `opening2_${name}.png`), timeout: 200000 }).catch(() => {}) : null;
const probe = (p) => ev(p, () => { const S = window.ZH && ZH.S; if (!S) return null; const C = S.cut, b = document.getElementById('scBub'), vis = (e) => !!(e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden');
  const r = b && !b.classList.contains('off') && b.style.display !== 'none' ? b.getBoundingClientRect() : null, pl = document.getElementById('plaque'), ch = document.getElementById('scCh');
  return { cut: C ? (C.scene || C.ph) : null, ph: C && C.ph, beat: C && C.beat, t: C && C.t, cur: C && C.cur && C.cur.k === 'line' ? { who: C.cur.who, text: C.cur.text.replace('{, me}', ''), shout: !!C.cur.shout } : null, r: r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null, hud: vis(pl), ch: ch ? ch.getBoundingClientRect().bottom : 0, chIn: ch ? [...ch.querySelectorAll('button')].map((e) => { const q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.height >= 44; }).every(Boolean) : null, tick: window.ZH.tick, dead: C && C.zs ? C.zs.length : 0, bm: S.bittenMan, sc2: S.sc2 ? JSON.stringify(S.sc2) : null, day: S.day, hour: S.hour, hello: !!document.getElementById('hlBox'), W: innerWidth, H: innerHeight }; });
const waitProbe = async (p, f, ms, step = 400, each) => { const t0 = Date.now(); for (;;) { const v = await probe(p); if (v && each) await each(v); if (v && f(v)) return v; if (Date.now() - t0 > ms) return null; await rest(p, step); } };
const toHello = async (p) => { await p.waitForFunction(() => document.getElementById('hlBox'), null, { timeout: 60000 }); };
const startTown = async (p) => { await p.click('#hlGo', { noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(350);   /* 3D.542: Hello is one page now (one land, one mode) */ await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && !ZH.S.stageOpen && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); };
(async () => { const b = await Q.launch(); const seenLines = [], pics = {};
  if (want('full')) {
    console.log('-- 1. the whole opening, no tap');
    const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project, morningCard, nightStart, world' }); await watchJumps(p); await ownClock(p);
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
    await p.click('#ptPick'); const t0 = Date.now(); let a1 = { ff: 0, crack: 0, later: 0 };
    // Act 1 (a page of its own), watched until it hands over to the game
    for (;;) { const s = await ev(p, () => { const B = document.getElementById('plBox'); return B ? { ff: !!B.querySelector('#pl6'), crack: !!B.querySelector('.ptCrack.draw'), later: /^365/.test((B.querySelector('.plYd b') || {}).textContent || '') && /by the fire/.test(B.innerText), vid: !!document.getElementById('plVid'), mc: !!B.querySelector('#plMc') } : { gone: 1 }; });
      if (!s || s.gone) break; if (s.ff && !a1.ff && !s.vid) { a1.ff = 1; await p.waitForTimeout(500); await snap(p, 'act1_notifications'); } if (s.crack && !a1.crack) { a1.crack = 1; await p.waitForTimeout(900); await snap(p, 'act1_crack'); } if (s.later && !a1.later) { a1.later = 1; await snap(p, 'act1_later'); } await p.waitForTimeout(350); if (Date.now() - t0 > 400000) break; }
    ok(a1.ff && a1.crack && a1.later, `Act 1 played itself: ${JSON.stringify(a1)}`);
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.stageOpen, null, { timeout: 240000 }); const tAct1 = (Date.now() - t0) / 1000;
    const tk = {}; let taps = 0, last = '', hudSeen = 0, outside = 0, chSeen = 0, shot = {}; const secs = { start: Date.now() };
    const cap = async (k) => { if (shot[k]) return; shot[k] = 1; await rest(p, 500); await snap(p, k); };
    const each = async (v) => { if (v.cut) { if (v.hud) hudSeen++; secs[v.cut] = secs[v.cut] || Date.now(); }
      if (v.cur && v.cur.who + '|' + v.cur.text !== last) { last = v.cur.who + '|' + v.cur.text; seenLines.push([v.cur.who, v.cur.text]); if (v.r && (v.r[0] < 0 || v.r[2] > v.W || v.r[1] < 0 || v.r[3] > v.H)) outside++; }
      if (v.cur && /^It's only a/.test(v.cur.text)) await cap('act2_scratch'); if (v.cur && /^Then we make it last/.test(v.cur.text)) await cap('act2_fire'); if (v.cur && /^That's the alarm bell/.test(v.cur.text)) await cap('act2_bell');
      if (v.cur && /^I'm not one of them/.test(v.cur.text)) await cap('act3_run'); if (v.ch) { chSeen++; tk.dead = v.dead; await cap('act3_choice'); } if (v.cur && /delivery truck/.test(v.cur.text)) await cap('act3_truck');
      if (v.cur && /uncle's boots/.test(v.cur.text)) await cap('act4_boots'); if (v.cur && /^There are five of us/.test(v.cur.text)) await cap('act4_pit'); if (v.hello) await cap('act4_hello'); };
    const h = await waitProbe(p, (v) => v.hello, 900000, 300, each);
    ok(!!h, 'Hello comes by itself at the end of Act 4 (no tap)'); ok(taps === 0 && hudSeen === 0, `no taps, the HUD never showing: HUD seen ${hudSeen}`);
    const got = seenLines.map((l) => l[0] + ': ' + l[1]), exp = LINES.map((l) => l[0] + ': ' + l[1]);
    const nonEmpty = seenLines.filter((l) => l[1]); ok(nonEmpty.map((l) => l[0] + ': ' + l[1]).join('|') === exp.join('|'), `every line shown, in order, once: ${nonEmpty.length} of ${exp.length}\n    got ${JSON.stringify(got.filter((g) => !exp.includes(g)))} extra; missing ${JSON.stringify(exp.filter((g) => !got.includes(g)))}`);
    const nq = (t) => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"'); ok(LINES.every((l) => nq(doc).includes(nq(l[1]))), 'every line is word for word in the plan or the story texts');
    ok(!outside, `every bubble inside the screen: ${outside} outside`);
    const J = await ev(p, () => __j); ok(J && J.n > 2000 && !J.bad.length, `nobody jumps while you can see them (${J && J.n} looks): ${J && [...new Set(J.bad)].slice(0, 6).join(', ')}`); ok(J && /THROUGH THE FENCE run! now!/i.test(J.note), `Lena's warning comes as a text on your phone: ${J && J.note}`);
    ok(J && JSON.stringify(J.cards) === JSON.stringify(['ONE YEAR LATER The highway camp, before sunrise', "BEN'S UNCLE'S FARM Sunrise"]), `each new place says where and when: ${J && JSON.stringify(J.cards)}`); ok(tk.dead === 5, `the dead are behind him at the choice: ${tk.dead}`);
    ok(chSeen > 0, `the two buttons were on screen (${chSeen} looks)`); const pick = await ev(p, () => ZH.S.bittenMan); ok(pick === 'left', `no tap on the choice: Keep running by itself, saved as left: ${pick}`);
    console.log('  measured (wall, slower than a phone): Act 1 ' + Math.round(tAct1) + ' s, Acts 2 to 4 ' + Math.round((Date.now() - secs.start) / 1000) + ' s');
    // Hello, then the real game
    await snap(p, 'hello'); await startTown(p);
    await p.waitForFunction(() => ZH.S.cut && ZH.S.cut.ph === 'build', null, { timeout: 60000 }).catch(() => {});
    const c = await waitProbe(p, (v) => v.cut === 'charger' && v.cur, 120000, 300); ok(!!c, "Ben's charger scene starts by itself right after Hello"); if (c) { await p.waitForTimeout(1200); await snap(p, 'day1_charger'); ok(c.cur.who === 'Ben' && /^My uncle kept an old wind-up charger/.test(c.cur.text), `Ben's approved line: ${c.cur.text}`); ok(!c.hud, 'the HUD is hidden during it'); }
    const d1 = await waitProbe(p, (v) => !v.cut && v.day === 1, 120000, 400);
    ok(!!d1, 'Day 1 begins'); ok(d1 && d1.bm === 'left' && /"charger":1/.test(d1.sc2 || ''), `the pick travelled with the town (bittenMan ${d1 && d1.bm}) and the charger scene is marked done: ${d1 && d1.sc2}`);
    const info = await ev(p, () => ({ name: ZH.S.townName, hq: ZH.world.buildings.some((q) => q.type === 'hq'), save: !!localStorage.getItem('zombieHavenR1') }));
    ok(info && info.hq && info.name === 'The Haven', `the camp is raised: ${JSON.stringify(info)}`);
    // 2. Day 1's other scenes
    console.log('-- 2. Day 1: dusk and the first 06:00');
    await ev(p, () => { ZH.S.z.length = 0; }); await p.waitForTimeout(1500); const quiet = await probe(p);
    await ev(p, () => { ZH.S.hour = 19; ZH.radioHour(); }); await p.waitForTimeout(3500); ok(!(await probe(p)).cut && await ev(p, () => ZH.S.hv.msgs.some((m) => m.w === 'fm') && ZH.S.hv.msgs.some((m) => /^who is this guy/.test(m.t))), 'dusk: no scene (W332), the radio man and the four are texts in The Haven');
    await waitProbe(p, (v) => !v.cut, 90000, 400); await ev(p, () => { ZH.S.hour = 21; }); await p.waitForTimeout(3500); ok(!(await probe(p)).cut, 'dusk plays once');
    await ev(p, () => { ZH.S.z.length = 0; ZH.S.day = 2; ZH.S.hour = 6; ZH.nightStart(); ZH.morningCard(); });
    const dw = await waitProbe(p, (v) => v.cut === 'dawn' && v.cur, 60000, 300); ok(!!dw, 'the first 06:00 plays the four by the fire'); const dl = []; if (dw) { await p.waitForTimeout(500); await snap(p, 'day1_dawn'); await waitProbe(p, (v) => !v.cut, 90000, 300, (v) => { if (v.cur && (!dl.length || dl[dl.length - 1] !== v.cur.who + ': ' + v.cur.text)) dl.push(v.cur.who + ': ' + v.cur.text); }); }
    ok(dl.join('|') === ["Marcus: We made it through the night. Good work, everyone.", "Lena: i normally hate mornings. i'll take this one though", "Amy: Is anyone hurt? Let me take a look at everyone before you eat.", "Ben: The kettle's on. Tea in five minutes!"].join('|'), `one line each: ${dl.join(' | ')}`);
    await p.waitForTimeout(1500); const mc = await ev(p, () => { const m = document.getElementById('eventModal'); return m ? m.innerText.slice(0, 200) : ''; }); ok(/You made it/i.test(mc || ''), `then "You made it": ${(mc || '').replace(/\n/g, ' ').slice(0, 60)}`);
    await ev(p, () => { ZH.S.nightLog = null; ZH.nightStart(); ZH.morningCard(); }); await p.waitForTimeout(2000); ok(!(await probe(p)).cut, 'the 06:00 scene plays once');
    ok(!p.errs.length, 'full: page errors: ' + p.errs.join(' | ')); await p.close();
  }
  if (want('help')) {
    console.log('-- 3. Help him (a tap)');
    const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' }); await stageStart(p, { opening: 1 }); await ownClock(p); await watchJumps(p); await p.goto(Q.BASE + '/index.html?3d=1&play=1');
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); await ev(p, () => { const C = ZH.S.cut; C.ev.length = 0; C.timer = 0; C.cur = null; });   // Act 2 is played through in the full run; here it is cut short
    const ch = await waitProbe(p, (v) => v.ch > 0, 300000, 300); ok(!!ch && ch.chIn, `the two buttons are on screen and 44 px high: ${ch && ch.chIn}`);
    await rest(p, 1100);   /* on the scene's own clock: the buttons don't answer for their first .9 s */ await p.click('#scCh button[data-k="help"]'); const hl = [], hp = await waitProbe(p, (v) => v.cur && /delivery truck/.test(v.cur.text), 300000, 300, (v) => { if (v.cur && v.cur.text && !v.ch && (!hl.length || hl[hl.length - 1] !== v.cur.who + ': ' + v.cur.text)) hl.push(v.cur.who + ': ' + v.cur.text); });
    ok(!!hp && hl.filter((l) => !/^Marcus: It's your call/.test(l)).join('|') === HELP.map((l) => l.join(': ')).join('|'), `Help him: the ten seconds, word for word: ${JSON.stringify(hl)}`); const J = await ev(p, () => __j); ok(J && !J.bad.length, `nobody jumps in the ten seconds either: ${J && [...new Set(J.bad)].slice(0, 6).join(', ')}`);
    ok((await ev(p, () => ZH.S.bittenMan)) === 'helped', 'the pick is saved as helped'); await p.click('#cutSkip'); await toHello(p); await startTown(p);
    ok((await ev(p, () => ZH.S.bittenMan)) === 'helped', 'helped went through Hello into the town'); await p.close();
  }
  if (want('skip')) {
    console.log('-- 4. Skip');
    let p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' }); await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await p.waitForTimeout(500); await p.click('#plSkip'); await p.waitForTimeout(500); ok(await p.evaluate(() => !!document.getElementById('hlName')), 'Skip in Act 1: Hello at once');
    await p.click('#hlGo', { noWaitAfter: true }); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); await p.waitForTimeout(2500); await ev(p, () => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(2500);
    const o = await probe(p); ok(o && !o.cut, `after Skip and Start the camp is up: ${JSON.stringify(o && { cut: o.cut, sc2: o.sc2 })}`); await ev(p, () => { delete ZH.S.sc2; });   /* a town saved before the scenes has no sc2 (Hello's own Skip setup, which also made one, went with 3D.542) */
    await ev(p, () => { ZH.S.z.length = 0; ZH.S.hour = 20; }); await p.waitForTimeout(3500); ok(!(await probe(p)).cut, 'a town without S.sc2 never plays a scene (dusk)'); await p.close();
    for (const where of ['camp', 'run', 'farm']) { p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' }); await stageStart(p, { opening: 1 }); await ownClock(p); await p.goto(Q.BASE + '/index.html?3d=1&play=1');
      await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); for (const to of where === 'camp' ? [] : where === 'run' ? ['run'] : ['run', 'farm']) { await ev(p, () => { const C = ZH.S.cut; C.ev.length = 0; C.timer = 0; C.cur = null; }); await waitProbe(p, (v) => v.cut === to, 60000, 300); }
      await rest(p, 1500); await p.click('#cutSkip'); await p.waitForFunction(() => document.getElementById('hlBox') && ZH.S.cut && ZH.S.cut.ph === 'hello', null, { timeout: 20000 }).catch(() => {}); ok(await p.evaluate(() => !!document.getElementById('hlName') && !document.getElementById('cutBox') && !ZH.S.z.some((z) => z.cut)), `Skip in ${{ camp: 'Act 2', run: 'Act 3', farm: 'Act 4' }[where]}: Hello over the stage, nothing of the scene left`);
      ok(!p.errs.length, 'skip: page errors: ' + p.errs.join(' | ')); await p.close(); }
  }
  if (want('sizes')) {
    console.log('-- 6. three phone sizes');
    for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 360, 640], ['phoneXL', 430, 932]]) { const p = await Q.page(b, { w, h, look: '', expose: 'project' }); await stageStart(p, { opening: 1 }); await ownClock(p); await p.goto(Q.BASE + '/index.html?3d=1&play=1');
      await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); let out1 = 0, n1 = 0;
      await waitProbe(p, (v) => v.cur && /^Then we make it last/.test(v.cur.text), 300000, 300, (v) => { if (v.cur && v.r) { n1++; if (v.r[0] < 0 || v.r[2] > v.W || v.r[1] < 0 || v.r[3] > v.H) out1++; } });
      ok(n1 > 3 && !out1, `${n}: Act 2's bubbles stay on screen (${n1} looks, ${out1} outside)`); await snap(p, `size_${n}_act2`);
      await ev(p, () => { const C = ZH.S.cut; C.ev.length = 0; C.timer = 0; C.cur = null; }); const ch = await waitProbe(p, (v) => v.ch > 0, 300000, 300); ok(!!ch && ch.chIn, `${n}: the choice's buttons are inside the screen`); await snap(p, `size_${n}_choice`);
      ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`); await p.close(); }
  }
  await b.close(); console.log(bad ? `opening2_check: ${bad} FAIL` : 'opening2_check: all ok'); process.exit(bad ? 1 : 0);
})();
