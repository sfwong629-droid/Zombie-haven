// tools/qa/early_defences_pics.js : pictures of the Camp's own defences for the owner, from the real game: each one in the evening in front of the fence with zombies at it.
// Writes runs/early_defences/<name>.png. ZH_NOSERVER=1 works.
const Q = require('./lib'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, '../../runs/early_defences'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: 460, h: 460, look: 'phone', dsf: 2, film: true, expose: 'centerOn, cam, logSwing, closeP' }); await Q.newGame(p); await Q.clearCards(p);
  await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important} *::before,*::after{display:none!important}' });
  const c = await p.evaluate(() => { window.__film = 1; const S = ZH.S, W = ZH.world, Wd = ZH.Wd, B = Wd.BUILD; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.z.length = 0; S.hour = 10; S.lvl = 3; S.mat = S.wood = 200;
    const free = (x, y) => ZH.trapOkTile(x, y) && Wd.walkable(W, x, y, true); let best = null;
    for (let y = B.y0 - 4; y < B.y1 + 6; y++) for (let x = B.x0 - 4; x < B.x1 + 5; x++) { let n = 0; for (let i = -2; i <= 4; i++) for (let j = -2; j <= 4; j++) if (free(x + i, y + j)) n++; if (free(x, y) && (!best || n > best.n)) best = { x, y, n }; } return best; });
  console.log(JSON.stringify(c));
  const scenes = { decoy: [[.62, .1], [-.6, .25], [.15, .75], [1.6, .9], [-1.5, 1.1]], bags: [[.2, 1.0], [-.7, 1.1], [1.0, 1.5]], log: [[.1, .75], [-.6, .8], [.7, .9], [.2, 1.6]], spikes: [[.1, .25], [-.9, 1.0], [.9, 1.2]] };
  for (const [k, zs] of Object.entries(scenes)) {
    await p.evaluate(([k, zs, c]) => { const S = ZH.S, at = { x: c.x + .5, y: c.y + .5 }; ZH.trapMap().clear(); S.z.length = 0; S.hour = 10; ZH.trapMap().set(c.x + ',' + c.y, { x: c.x, y: c.y, type: k, ch: ZH.TRAP_DEFS[k].ch }); ZH.Wd.bump(ZH.world);
      zs.forEach(([dx, dy], i) => S.z.push({ type: i % 3 === 2 ? 'runner' : 'walker', pw: .01, w: { x: at.x + dx, y: at.y + dy }, hp: 900, max: 900, cool: 0, phase: i * 13, mode: 'zmarch', stateTicks: 0, target: null, path: null, siege: true }));
      const g = S.sv.find((q) => q.job === 'Guard') || S.sv[0]; g.eq = g.eq || {}; g.eq.weapon = 'bat'; if (k === 'bags') { g.w = { x: at.x + .1, y: at.y - .55 }; g.mode = 'free'; } for (const q of S.sv) if (q !== g || k !== 'bags') { q.w = { x: ZH.Wd.BUILD.x0 + 1.5, y: ZH.Wd.BUILD.y0 + 1.5 }; q.mode = 'away'; } window.__led = () => true;
      ZH.cam.z = 2.4; ZH.centerOn(at.x, at.y + .2); }, [k, zs, c]);
    await p.waitForTimeout(k === 'log' ? 500 : k === 'spikes' ? 900 : 2200); await p.evaluate((c) => { ZH.cam.z = 2.4; ZH.centerOn(c.x + .5, c.y + .7); }, c); await p.waitForTimeout(500); await Q.shot(p, path.join(OUT, k + '.png')); }
  console.log(p.errs.slice(0, 2)); await b.close(); })();
