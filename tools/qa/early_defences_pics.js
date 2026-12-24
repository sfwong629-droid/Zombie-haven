// tools/qa/early_defences_pics.js : pictures of the Camp's own defences for the owner, from the real game: each one in the evening in front of the fence with zombies at it.
// Writes runs/early_defences/<name>.png. ZH_NOSERVER=1 works.
const Q = require('./lib'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, '../../runs/early_defences'); fs.mkdirSync(OUT, { recursive: true });
const one = async (b, only) => { const p = await Q.page(b, { w: 460, h: 460, look: 'phone', dsf: 2, film: true, expose: 'setAt: (x, y, t) => { const e = putEdge("h", x, y, t); e.spk = 1; }, centerOn, cam, logSwing, closeP' }); await Q.newGame(p); await Q.clearCards(p);
  await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important} *{backdrop-filter:none!important} *::before,*::after{display:none!important}' });
  const c = await p.evaluate(() => { window.__film = 1; const S = ZH.S, W = ZH.world, Wd = ZH.Wd, B = Wd.BUILD; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.z.length = 0; S.hour = 10; S.lvl = 3; S.mat = S.wood = 200;
    const free = (x, y) => ZH.trapOkTile(x, y) && Wd.walkable(W, x, y, true); let best = null;
    for (let y = B.y0 - 4; y < B.y1 + 6; y++) for (let x = B.x0 - 4; x < B.x1 + 5; x++) { let n = 0; for (let i = -2; i <= 4; i++) for (let j = -2; j <= 4; j++) if (free(x + i, y + j)) n++; if (free(x, y) && (!best || n > best.n)) best = { x, y, n }; } return best; });
  console.log(JSON.stringify(c));
  const scenes = { decoy: [[.62, .1], [-.6, .25], [.15, .75], [1.3, .9], [-1.1, 1.1]], log: [[.1, .75], [-.6, .8], [.7, .9], [.2, 1.6]], spikes: [[.1, .25], [-.9, 1.0], [.9, 1.2]] };
  for (const [k, zs] of Object.entries(scenes)) { if (k !== only) continue;
    await p.evaluate(([k, zs, c]) => { const S = ZH.S, at = { x: c.x + .5, y: c.y + .5 }; ZH.trapMap().clear(); S.z.length = 0; S.hour = 10; ZH.trapMap().set(c.x + ',' + c.y, { x: c.x, y: c.y, type: k, ch: ZH.TRAP_DEFS[k].ch }); ZH.Wd.bump(ZH.world);
      zs.forEach(([dx, dy], i) => S.z.push({ type: i % 3 === 2 ? 'runner' : 'walker', pw: .01, w: { x: at.x + dx, y: at.y + dy }, hp: 900, max: 900, cool: 0, phase: i * 13, mode: 'zmarch', stateTicks: 0, target: null, path: null, siege: true }));
      const g = S.sv.find((q) => q.job === 'Guard') || S.sv[0]; g.eq = g.eq || {}; g.eq.weapon = 'bat'; for (const q of S.sv) { q.w = { x: ZH.Wd.BUILD.x1 - .5, y: ZH.Wd.BUILD.y1 - .5 }; q.mode = 'away'; } window.__led = () => true;
      ZH.cam.z = 2.4; ZH.centerOn(at.x, at.y + .2); }, [k, zs, c]);
    await p.waitForTimeout(k === 'log' ? 350 : k === 'spikes' ? 900 : 2200); await p.evaluate((c) => { ZH.cam.z = 2.4; ZH.centerOn(c.x + .5, c.y + .7); }, c); await p.waitForTimeout(500); await Q.shot(p, path.join(OUT, k + '.png')); }
  /* Wall Spikes on each wall they fit, with a zombie at the fence; and the Spike Strips in a row in front of it, along the grid */
  if (only === 'spk') { await p.evaluate(() => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, B = Wd.BUILD; for (const q of S.sv) { q.w = { x: B.x0 + 1, y: B.y0 + 1 }; q.mode = 'away'; } ZH.trapMap().clear(); S.z.length = 0; W.edges.clear(); for (let x = B.x0; x <= B.x1; x++) { const o = x - B.x0; ZH.setAt(x, B.y1 + 1, o < 4 ? 'wood' : o < 6 ? 'palisade' : 'metal'); }
    for (const x of [B.x0 + 1, B.x0 + 2, B.x0 + 3]) ZH.trapMap().set(x + ',' + (B.y1 + 2), { x, y: B.y1 + 2, type: 'spikes', ch: 5 }); Wd.bump(W);
    S.z.push({ type: 'walker', pw: .01, w: { x: B.x0 + 1.4, y: B.y1 + 1.4 }, hp: 900, max: 900, cool: 0, phase: 1, mode: 'zmarch', stateTicks: 0, target: null, path: null, siege: true }); ZH.cam.z = 1.9; ZH.centerOn(B.x0 + 4, B.y1 + 1); });
  await p.waitForTimeout(1500); await p.evaluate(() => { ZH.cam.z = 1.9; ZH.centerOn(ZH.Wd.BUILD.x0 + 3, ZH.Wd.BUILD.y1 + 1.6); }); await p.waitForTimeout(500); await Q.shot(p, path.join(OUT, 'spk.png')); }
  console.log(only, p.errs.slice(0, 2)); await p.close(); };
(async () => { const b = await Q.launch(); await Promise.all(['decoy', 'log', 'spikes', 'spk'].map((k) => one(b, k))); await b.close(); })();
