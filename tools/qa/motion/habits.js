// tools/qa/motion/habits.js — a contact sheet of each zombie's own idle habit (26 Dec), eight moments each, in the game's renderer.
// node tools/qa/motion/habits.js OUT.jpg [model,by,comma | all] [zoom]
const F = require('./film'); const ALL = 'gatling,screamer,dog,runner,runner_f,crawler,crawler_m,burnt,burnt_f,brute,alpha,butcher,spitter,thrower,riot,sporehead,rotbomb,lasher,stalker,mutant,stag,leaper,digger,splitter,bilespewer,lineman,listener,hazmat,nurse,soldier_m,soldier_f';
(async () => {
  const [out, want = 'all', Z = '4.2'] = process.argv.slice(2), p = await F.open({ w: 230, h: 230 }), L = (want === 'all' ? ALL : want).split(','), rows = [];
  await p.evaluate(() => { const R = ZH3D.renderer, rr = R.render; window.quiet = (v) => { R.render = v ? () => {} : rr; }; quiet(true); });
  for (const k of L) {
    await p.evaluate((k) => { clear(); zed('walker', 0, 0, { mk: k }); step(.05); }, k); await p.waitForFunction(() => { step(.03); const a = ZH3D.actorOf(ZH.S.z[0]); return a && a.src; }, null, { timeout: 20000, polling: 150 }).catch(() => {});
    rows.push([k, await p.evaluate(([k, Z]) => { const z = ZH.S.z[0], a = ZH3D.actorOf(z), o = []; if (!a) return ['ERR no body']; if (a.src.zkey !== k) return ['ERR ' + a.src.zkey]; look(0, 0, Z, 14); a.yaw = .55; for (let i = 0; i < 20; i++) step(.03); for (let i = 0; i < 60 && !a.hb; i++) { a.hbW = 99; step(.02); } if (!a.hb) return ['ERR no habit, plays ' + a.name]; const c = a.name, D = a.cur.getClip().duration, N = Math.round(D * 30); for (let i = 1; i <= N; i++) { const s = [0, 1, 2, 3, 4, 5, 6, 7].some((q) => i === Math.round((q + .7) / 8 * N)); if (s) quiet(false); step(1 / 30); if (s) { o.push(pic(.88)); quiet(true); } } for (let i = 0; i < 15; i++) step(.03); o.c = 1; return [...o, c + ' ' + D.toFixed(1) + 's, then ' + a.name]; }, [k, +Z])]);
  }
  for (const [k, o] of rows) console.log(k, o[0].startsWith('ERR') ? o[0] : o.pop());
  const html = '<body style="margin:0;background:#222;color:#fff;font:700 15px sans-serif">' + rows.map(([k, o]) => `<div style="position:relative;display:flex;gap:1px;margin-bottom:2px"><b style="position:absolute;background:#000a;padding:1px 5px">${k}</b>${o.map((d) => `<img width=230 height=230 src="${d}">`).join('')}</div>`).join('') + '</body>';
  const q = await p.browser_.newPage({ viewport: { width: 1850, height: 100 } }); await q.setContent(html); await q.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 85 }); console.log(rows.length, 'rows', p.errs || ''); await p.browser_.close(); process.exit(rows.some(([, o]) => o[0].startsWith('ERR')) || (p.errs || []).length ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
