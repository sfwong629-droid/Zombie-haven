// tools/qa/me_check.js — 3D.562 (owner, 17 Dec: "We should ask for the player's name also"): picking up the phone asks "Whose phone is this?" once;
// the name is kept (OPTS.me); lines with {, me} use it (Lena's "run, Sam! now!", Marcus's "You got us out of there, Sam. So you tell us what we do next." in the chat); Skip leaves
// the lines as they were. Pictures: runs/ui_samples/me_ask.png, me_lena.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
process.env.ZH_ASKME = '1';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m); };
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'meSub, meName, hvLog' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(800);
  await p.click('#ptPick'); await p.waitForSelector('#meIn', { timeout: 10000 }); await p.fill('#meIn', 'Sam'); await p.waitForTimeout(300); await Q.shot(p, path.join(out, 'me_ask.png'));
  await p.click('#meOk'); await p.waitForTimeout(600);
  const o = await p.evaluate(() => JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}')); ok(o.me === 'Sam' && o.meAsked, 'the name is kept: ' + JSON.stringify({ me: o.me, asked: o.meAsked }));
  ok(await p.evaluate(() => !!document.getElementById('plBox')), 'then the prologue plays');
  await p.waitForFunction(() => { const N = document.querySelector('#plBox .plNight'); return N && /i think lol/.test(N.innerText); }, null, { timeout: 200000 }); await p.waitForTimeout(400);
  const night = await p.evaluate(() => document.querySelector('#plBox .plNight').innerText); ok(/passed out on route 9/.test(night) && /so what's your name\?\s+Sam/.test(night) && /you make five/.test(night) && /Lena/.test(night), 'the first night: Lena found you: ' + night.replace(/\n/g, ' | ').slice(0, 200)); await Q.shot(p, path.join(out, 'me_night.png'));
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && ZH.S.cut.scene === 'camp', null, { timeout: 200000 }); await p.evaluate(() => { const C = ZH.S.cut, k = C.ev.findIndex((e) => e.k === 'line' && /^That's the alarm bell/.test(e.text)); C.ev.splice(0, k); C.timer = 0; C.cur = null; });   /* W326: her warning arrives as a text during the camp scene, after the bell */
  await p.waitForSelector('.ocNote', { timeout: 60000 }); await p.waitForTimeout(700); const lena = await p.evaluate(() => document.querySelector('.ocNote').innerText); ok(/run, Sam! now!/.test(lena), 'Lena: ' + lena.replace(/\n/g, ' | ')); await Q.shot(p, path.join(out, 'me_lena.png'));
  const subs = await p.evaluate(() => [ZH.meSub("You got us out of there{, me}. So you tell us what we do next."), ZH.meSub("It's your call{, me}. Do we stop for him or keep running?")]); ok(subs[0] === 'You got us out of there, Sam. So you tell us what we do next.' && subs[1] === "It's your call, Sam. Do we stop for him or keep running?", JSON.stringify(subs));
  const q = await Q.page(b, { w: 390, h: 844, look: '', expose: 'meSub' }); await q.goto(Q.BASE + '/index.html?3d=1'); await q.waitForFunction(() => window.ZH && ZH.meSub, null, { timeout: 90000 });
  ok(await q.evaluate(() => ZH.meSub("You got us out of there{, me}. So you tell us what we do next.")) === "You got us out of there. So you tell us what we do next.", 'no name: the line as it was');
  ok(!p.errs.length, 'no page errors ' + p.errs.join(' | '));
  await b.close(); console.log(bad ? 'me_check: ' + bad + ' FAILED' : 'me_check: ok'); process.exit(bad ? 1 : 0); })();
