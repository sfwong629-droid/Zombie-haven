// tools/qa/sh_papers_check.js — 3D.526 (W311; owner, 13 Dec: "7 yes"): winning a stronghold (or getting out of a camp) hands out its papers like a trip.
// Harvest Fair -> Take 212, in order; Helix field lab -> Lab 7 night logs; a place with no paper hands out none; practice hands out none; level counts.
const Q = require('./sh_lib'), L = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.open(b, { look: '', expose: 'showHaven' }); await L.newGame(p); await p.evaluate(() => { ZH.S.introOff = true; }); const bad = [];
  const files = () => p.evaluate(() => Object.keys(ZH.S.files && ZH.S.files.p || {}).sort());
  const run = async (map, o) => { await Q.clearCards(p); await p.evaluate(() => { ZH.S.sh = null; ZH.S.shTryDay = {}; });
    const r = await Q.practice(p, map, 9, 4, true, { practice: !!o.practice, ...(o.extra || {}) }); if (!r.ok) { bad.push(`${map}: could not start (${JSON.stringify(r).slice(0, 80)})`); return; }
    await p.evaluate((o) => { const H = ZH.S.sh; H.practice = !!o.practice; H.alarm = true; if (H.camp && !H.goal) H.goal = 'loot'; if (o.winOnExit) H.winOnExit = 1; ZH.shEnd(!!o.won, !!o.fled); }, o); await p.waitForTimeout(1500); await Q.clearCards(p); };
  await p.evaluate(() => { ZH.S.lvl = 20; ZH.S.day = 10; });
  console.log('phone on:', await p.evaluate(() => document.documentElement.classList.contains('phone')));
  let f0 = await files();
  await run('sh_autumn', { practice: true, won: true }); let f = await files(); if (f.length !== f0.length) bad.push('a practice win handed out a paper');
  await run('sh_autumn', { won: false, fled: false }); f = await files(); if (f.length !== f0.length) bad.push('a lost stronghold handed out a paper');
  const bf = () => p.evaluate(() => ((ZH.S.hv && ZH.S.hv.msgs) || []).filter((m) => /^back from The Harvest Fair/i.test(m.t)).length); const b0 = await bf();
  await run('sh_autumn', { won: true }); if ((await bf()) - b0 !== 1) bad.push('one Fair win should send exactly one "back from" line, got ' + ((await bf()) - b0));
  f = await files(); const t1 = f.filter((x) => x.startsWith('take212.') && !f0.includes(x)); if (t1.join() !== 'take212.0') bad.push('first Fair win should give take212.0, got ' + t1);
  await run('sh_autumn', { won: true }); f = await files(); if (f.filter((x) => x.startsWith('take212.')).join() !== 'take212.0,take212.1') bad.push('second Fair win should add take212.1 (thread order), got ' + f.filter((x) => x.startsWith('take212.')));
  const w = await p.evaluate(() => ((ZH.S.files || {}).w || []).map((x) => x.id)); if (!w.includes('take212.1')) bad.push('the paper is not waiting for its Scan: ' + w);
  const log = await p.evaluate(() => JSON.stringify((ZH.S.hv && ZH.S.hv.msgs || []).slice(-6))); if (!/paper/.test(log)) bad.push('no paper photo in The Haven thread');
  await run('raid_helix', { won: true }); f = await files(); const lab = f.filter((x) => x.startsWith('lab7.')); if (lab.join() !== 'lab7.0') bad.push('Helix win should give lab7.0, got ' + lab);
  await run('raid_helix', { won: false, fled: true }); f = await files(); if (!f.includes('lab7.1')) bad.push('getting out of the Helix camp should give lab7.1');
  const before = f.length; await run('prison', { won: true }); f = await files(); if (f.length !== before) bad.push('prison (no paper tied to it) handed out papers: ' + f);
  /* level counts: a level 1 haven gets nothing it has not reached */
  await p.evaluate(() => { ZH.S.lvl = 1; }); const n1 = (await files()).length; await run('sh_autumn', { won: true }); const n2 = (await files()).length; if (n2 !== n1) { const l = await p.evaluate(() => Object.keys(ZH.S.files.p).filter((x) => x.startsWith('take212'))); console.log('level-1 haven take212 after win:', l); bad.push('a paper above the Haven level was handed out'); }
  /* the picture and the one-line rule: a clean thread, one win, one "back from" line */
  await p.evaluate(() => { ZH.S.lvl = 20; ZH.S.shTryDay = {}; ZH.S.hv.msgs = []; const F = ZH.S.files; for (const k of Object.keys(F.p)) if (k.startsWith('take212.')) delete F.p[k]; F.w = []; });
  await run('sh_autumn', { won: true }); await p.waitForTimeout(2500); for (let i = 0; i < 4; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => /^collect$/i.test(b.textContent.trim())); if (x) x.click(); }); await p.waitForTimeout(500); } await Q.clearCards(p);
  if ((await bf()) !== 1) bad.push('one Fair win should send exactly one "back from" line, got ' + (await bf()));
  const tl = await p.evaluate(() => ZH.S.hv.msgs.filter((m) => /trophy/.test(m.t)).length); await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(1200);
  await p.screenshot({ path: require('path').join(__dirname, '../../runs/ui_samples/sh_papers.png') });
  if (p.errs.length) { console.log('page errors:', p.errs.slice(0, 5)); bad.push('page errors'); }
  console.log(bad.length ? 'FAIL:\n  ' + bad.join('\n  ') : 'ok: strongholds hand out their own papers, in order, level reached; practice, defeat and other places hand out none'); await b.close(); process.exit(bad.length ? 1 : 0); })();
