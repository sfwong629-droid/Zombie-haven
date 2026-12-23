// tools/qa/gate_push_check.js — a swarm pushes a gate open when somebody opens it, and people mind the gates (owner, 23 Dec: "if there is a swarm
// of them at that gate, the gate will be pushed open. Update the human behavior to interact with this").
// The level 12 test town (a closed wall with four gates), stepped by hand, no drawing. Zombies are held in place at the gates where a case needs it.
// Set ZH_NOSERVER=1 or serve the repo first. Exit 0 ok, 1 a check failed.
const Q = require('./lib'), fs = require('fs'), path = require('path'), bad = [];
const bak = JSON.parse(fs.readFileSync(path.join(__dirname, '../../assets/testtowns/L12.json'), 'utf8'));
(async () => { const b = await Q.launch(), p = await Q.page(b, { look: '', film: true, expose: 'putEdge, followPath, gpGates, gpCrowd, gateShut, GP, wc, startHide, edgesSave, edgesLoad, enterFree, engage, isFighter, insideBuilding' });
  await p.addInitScript((s) => { try { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); } catch (e) {} }, JSON.stringify({ ...(bak.save || bak), sid: 'import', time: Date.now() }));
  await p.goto(Q.BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && ZH.step, null, { timeout: 300000 }); await p.waitForTimeout(1500);
  const res = await p.evaluate(() => { const S = ZH.S, W = ZH.world, out = {}; window.__film = 1; window.requestAnimationFrame = () => 0; S.introOff = true; ZH.showEventPopup = () => {};
    const G = () => ZH.gpGates(), N = G().find((e) => e.s === 'h' && e.y < 20), c = ZH.wc(N), out1 = (e) => (e.s === 'h' ? { x: 0, y: e.y < 20 ? -1 : 1 } : { x: e.x < 20 ? -1 : 1, y: 0 });
    let pins = [], led = null, opened = [], ours = new Set();   /* ours: only the zombies a case puts there; the town's own waves are taken away */
    const mob = (e, n, d = .5, hp = 1e6, pin = true) => { const m = ZH.wc(e), o = out1(e); for (let i = 0; i < n; i++) { ZH.spawn(1, 1, 'walker'); const z = S.z[S.z.length - 1], j = (i - (n - 1) / 2) * .4; z.hp = z.max = hp; z.mode = 'idle'; z.w = { x: m.x + o.x * d + (o.y ? j : 0), y: m.y + o.y * d + (o.x ? j : 0) }; z.pv = { ...z.w }; ours.add(z); if (pin) pins.push([z, { ...z.w }]); } };
    const reset = (h = 11) => { S.z.length = 0; pins = []; led = null; opened = []; for (const e of W.edges.values()) { e.hp = e.max; e.broken = false; if (e.open) ZH.gateShut(e); e.hold = 0; } let k = 0; for (const s of S.sv) { while (k < 400 && !ZH.Wd.walkable(W, 16 + k % 9, 17 + Math.floor(k / 9), true)) k++; s.w = { x: 16.5 + k % 9, y: 17.5 + Math.floor(k / 9) }; s.pv = { ...s.w }; k++;   /* nobody is left standing in a gateway from the case before: the others stand still while one walks */
      s.hp = s.max; s.fleeT = 0; s.hunger = s.thirst = 20; s.fatigue = 10; for (const k of ['gateW', 'gateT', 'gateGo', 'gateNo', 'target', 'path', 'cmd']) s[k] = null; ZH.enterFree(s, 50); } S.hour = h; S.food = S.water = 300; };
    window.__led = (s) => (led ? led(s) : false);
    const step = (n, each) => { for (let i = 0; i < n; i++) { S.hour = 11; for (let k = S.z.length - 1; k >= 0; k--) if (!ours.has(S.z[k])) S.z.splice(k, 1); for (const [z, w] of pins) { z.w = { ...w }; z.mode = 'idle'; z.target = null; z.stateTicks = 99; z.moving = false; } ZH.step(1); for (const e of G()) if (e.open && !opened.includes(e)) opened.push(e); if (each && each(i)) return i; } return n; };
    const who = () => S.sv.find((s) => s.hp > 0 && !['away', 'errand', 'down', 'hospital'].includes(s.mode) && !ZH.isFighter(s));
    /* one person walks from a to b; the others stand still. Returns what followPath said last, the gate they crossed and how long it took */
    const walk = (a, b, n, o = {}) => { const s = who(); s.w = { ...a }; s.pv = { ...a }; Object.assign(s, o.set || {}); let r = '', gate = null, last = { ...a }; led = (q) => { if (q !== s) { q.moving = false; return true; } r = ZH.followPath(s, b, .02); s.emo = null; return true; };
      const t = step(n, () => { const ax = Math.floor(last.x), ay = Math.floor(last.y), bx = Math.floor(s.w.x), by = Math.floor(s.w.y), e = Wd1(ax, ay, bx, by); if (e && e.type === 'gate') gate = e; last = { ...s.w }; return r === 'arrived' || (r === 'fail' && !o.keep); }); return { r, gate: gate && gate.s + gate.x + ',' + gate.y, t, why: s.why, w: { x: +s.w.x.toFixed(1), y: +s.w.y.toFixed(1) }, s }; };
    const Wd1 = (a, b, c1, d) => ZH.Wd.edgeBetween(W, a, b, c1, d), id = N.s + N.x + ',' + N.y, inP = { x: c.x, y: c.y + 2.5 }, outP = { x: c.x, y: c.y - 2.5 }, farOut = { x: c.x, y: c.y - 6 }, lite = (r) => { const { s, ...q } = r; return q; };
    /* 1 nobody opens it: a swarm at a shut gate stays outside */
    reset(); led = () => true; mob(N, 5); step(200); out.shut = { open: !!N.open, hold: N.hold };
    /* 2 somebody comes in through a swarm: pushed open, they walk in, people get it shut again */
    reset(); mob(N, 4, .8, 60, false); out.push = lite(walk({ x: c.x, y: c.y - 1.4 }, inP, 1200, { set: { hunger: 95 } })); out.push.open = !!N.open; led = () => true; let inN = 0; step(500, () => { inN = Math.max(inN, S.z.filter((z) => z.hp > 0 && z.w.y > c.y + .2).length); return inN >= 3; }); out.push.inside = inN; led = null; const t2 = step(12000, () => !N.open); out.push.shutAfter = t2; out.push.openStill = !!N.open; out.push.zLeft = S.z.filter((z) => z.hp > 0).length;
    /* 3 two strays are not a swarm */
    reset(); mob(N, 2); out.stray = lite(walk({ x: c.x, y: c.y - 1.6 }, inP, 1200)); out.stray.open = opened.length;
    /* 4 a swarm at one gate: they go out by another */
    reset(); led = () => true; mob(N, 4); step(20); out.round = lite(walk(inP, farOut, 12000)); out.round.open = opened.length;
    /* 5 a swarm at every gate: someone inside stays in */
    reset(); led = () => true; for (const e of G()) mob(e, 4); step(20); out.stay = lite(walk(inP, farOut, 3000)); out.stay.open = opened.length;
    /* 6 the same, someone outside and unnoticed: waits, keeps off, then runs in, once */
    out.wait = lite(walk(farOut, inP, 6000, { keep: true })); out.wait.open = opened.length;
    /* 7 the same, starving: no waiting */
    reset(); led = () => true; for (const e of G()) mob(e, 4); step(20); out.hungry = lite(walk(farOut, inP, 3000, { set: { thirst: 95 } }));
    /* 8 the save keeps a pushed gate */
    reset(); N.open = 5; N.openDir = 1; const sv = ZH.edgesSave(); ZH.edgesLoad(JSON.parse(JSON.stringify(sv))); const N2 = ZH.Wd.edgeAt(W, N.s, N.x, N.y); out.save = { open: N2.open, dir: N2.openDir, sealed: null, n: sv.length }; ZH.Wd.bump(W); out.save.sealed = ZH.Wd.perimeter(W).sealed; ZH.gateShut(N2); out.save.sealedAfter = ZH.Wd.perimeter(W).sealed;
    /* 9 the rule off: as before */
    reset(); window.ZH_GATES = 0; mob(ZH.gpGates().find((e) => e.s === 'h' && e.y < 20), 5); out.off = lite(walk({ x: c.x, y: c.y - 1.4 }, inP, 1200)); out.off.open = opened.length; window.ZH_GATES = 1;
    out.id = id; out.stat = S.hbStat; return out; });
  console.log(JSON.stringify(res, null, 1)); const R = res, need = (ok, t) => { if (!ok) bad.push(t); };
  need(!R.shut.open && R.shut.hold >= 3, 'a shut gate opened by itself, or the swarm was not seen'); need(R.push.r === 'arrived' && R.push.open && R.push.inside >= 3, 'the swarm did not push in'); need(!R.push.openStill, 'the pushed gate was never shut');
  need(R.stray.r === 'arrived' && !R.stray.open, 'two strays pushed the gate'); need(R.round.r === 'arrived' && R.round.gate !== R.id && !R.round.open, 'did not go round by another gate'); need(R.stay.r === 'fail' && !R.stay.open, 'opened a gate with a swarm at it from inside');
  need(R.wait.r === 'arrived' && R.wait.t > 700 && R.wait.t < 4000 && R.wait.open === 1, 'waiting outside went wrong'); need(R.hungry.r === 'arrived' && R.hungry.t < R.wait.t, 'a starving person waited'); need(R.save.open && R.save.dir === 1 && !R.save.sealed && R.save.sealedAfter, 'the save or the ring check'); need(R.off.r === 'arrived' && !R.off.open, 'ZH_GATES = 0 still pushes');
  if (p.errs && p.errs.length) bad.push('page errors ' + p.errs.slice(0, 3)); console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: a swarm pushes an opened gate and it is shut again; strays do not; people go round, stay in, or wait and then run'); await b.close(); process.exit(bad.length ? 1 : 0); })().catch((e) => { console.log('FAIL', e); process.exit(1); });
