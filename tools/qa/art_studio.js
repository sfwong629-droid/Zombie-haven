// tools/qa/art_studio.js: every model of the game alone, each kind at one scale, for a side-by-side art review (26 Dec 2026).
// Run: ZH_NOSERVER=1 node tools/qa/art_studio.js OUT section[,section]   then: python3 tools/qa/art_sheet.py OUT
// sections: buildings (four sides) | props (walls, gate, posts, traps, road) | vehicles | zombies | people | gear | items
// The lists are read from the game, so a new building, zombie or item is covered by itself. What gave no picture is printed as MISSING.
// Writes OUT/<section>/<number>_<name>[~view].png. Changes nothing in the game.
const Q = require('./lib'), fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'runs/art_review'), WANT = (process.argv[3] || 'buildings,props,vehicles,zombies,people,gear,items').split(',');
const ONLY = process.env.ONLY ? new RegExp('^(' + process.env.ONLY + ')$') : null;   /* ONLY='bat|axe': just these */
const KITS = ['toll', 'foundry', 'quar', 'helix', 'hollow', 'green'];
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, look: 'phone', expose: 'VEHK: () => Object.keys(VEH)' });
  await p.route(/js\/render3d\.js/, (r) => { const t0 = fs.readFileSync(path.join(__dirname, '../../js/render3d.js'), 'utf8'), t = t0.replace('window.ZH3D = {', 'window.ZH3D = { thumbOf, zClipOf, vehTown,').replace('let k = keys.length ? keys', 'let k = window.__zk || (keys.length ? keys').replace('* keys.length) | 0] : null; if (keys.length > 1 && fem', '* keys.length) | 0] : null); if (!window.__zk && keys.length > 1 && fem');
    if (!/thumbOf,/.test(t) || !/window\.__zk \|\|/.test(t) || !/!window\.__zk &&/.test(t)) console.log('CHECK: render3d.js has changed; the variants or the vehicles may be wrong'); r.fulfill({ body: t, contentType: 'application/javascript' }); });   /* pictures of a vehicle, and of one named variant of a zombie */
  await Q.newGame(p); await p.evaluate(() => { window.requestAnimationFrame = () => 0; });   /* the town stands still: only the pictures are drawn */
  for (const sec of WANT) {
    const dir = path.join(OUT, sec); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let n = 0; const miss = [];
    const list = await p.evaluate(([sec, KITS]) => { const I = Object.keys(ZH.ITEMS), D = Object.keys(ZH.DEFS).filter((t) => t !== 'house' && t !== 'inn');
      if (sec === 'buildings') return D.map((k) => [k, ZH.DEFS[k].name]);
      if (sec === 'props') return [...Object.keys(ZH.Wd.WALL_DEFS).map((t) => 'wall:' + t), 'road', 'post', 'outpost', ...Object.keys(ZH.TRAP_DEFS).map((t) => 'trap:' + t), 'pet:dog', 'pet:cat'].map((k) => [k, k.replace(/^\w+:/, '')]);
      if (sec === 'vehicles') return [...ZH.VEHK().map((k) => ['veh:' + k, ZH.VEH[k].name]), ['veh:gwtruck', "Greenwater's truck"]];
      if (sec === 'zombies') return ['SURVIVOR', ...ZH3D.zKeysAll()].map((k) => [k, k]);
      if (sec === 'people') return [...ZH.S.sv.map((s, i) => ['sv' + i, s.name]), ...Array.from({ length: 16 }, (_, i) => ['new' + i, (i < 8 ? 'man ' : 'woman ') + (i % 8 + 1)]), ...KITS.map((k) => ['kit' + k, 'raider ' + k]), ['raider', 'raider plain']];
      return I.map((k) => [k, ZH.ITEMS[k].name]); }, [sec, KITS]);
    for (const [k, name] of list) { let got; if (ONLY && !ONLY.test(k)) continue;
      try { got = await p.evaluate(async ([sec, k]) => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, ms = 15000) => { const t = Date.now(); let v; while (!(v = f()) && Date.now() - t < ms) await wait(120); return v; };
        const real = (u) => u && u.length > 1500 ? u : null, o = {}, eq0 = { weapon: null, armor: null, head: null, acc: null };
        const fig = async (s, opt) => { const key = 'studio' + (window.__k = (window.__k || 0) + 1); let last = null; await until(() => { const u = real(ZH3D.snap(s, { key, W: 300, H: 400, half: .85, dy: .72, t: .3, yaw: -.5, elev: 1.6, ...opt })); const same = u && u === last; last = u; return same; }); return last; };
        if (sec === 'buildings') for (const a of [0, 1, 2, 3]) o['side' + a] = await until(() => ZH3D.bview(k, 480, 400, a * Math.PI / 2));
        else if (sec === 'props' || sec === 'vehicles') { const [t, v] = k.split(':');
          if (t === 'pet') return { live: 1 }; if (t === 'veh') { for (const a of [0, 1, 2, 3]) { const g = ['cart', 'gwtruck'].includes(v) ? ZH3D.vehModel(v) : ZH3D.vehTown(v); g.position.set(0, 0, 0); g.rotation.set(0, a * Math.PI / 2, 0); g.visible = true; o['side' + a] = ZH3D.thumbOf(g, 480, 360); } return o; } o.side0 = await until(() => ZH3D.pthumb(k, 480, 360), 3000); }
        else if (sec === 'zombies') { if (k === 'SURVIVOR') o['1front'] = await fig({ job: 'Civilian', eq: eq0 }, { clip: () => 'idle', half: .95, dy: .85 });
          else { window.__zk = k; await ZH3D.zLoad(k); await until(() => ZH3D.zReady(k)); const big = .95; for (const [nm, yaw] of [['1front', -.5], ['2back', 2.6]]) o[nm] = await fig({}, { zt: k, yaw, half: big, dy: .85, clip: () => ZH3D.zClipOf(k, false) }); } }
        else if (sec === 'people') { let s, m; if ((m = /^sv(\d+)/.exec(k))) s = { ...ZH.S.sv[+m[1]], eq: eq0 };
          else if ((m = /^new(\d+)/.exec(k))) { const i = +m[1]; s = { ...ZH.S.sv[0], id: 9e6 + i, name: i < 8 ? 'Finn' : 'Nora', look: null, headK: (i < 8 ? 'nm' : 'nw') + (i % 8 + 1), sex: i < 8 ? 'm' : 'f', eq: eq0 }; }
          else s = { job: 'Raider', eq: { ...eq0, weapon: 'bat', armor: k === 'raider' ? null : k.slice(3) } };
          for (const [nm, yaw] of [['1front', -.5], ['2back', 2.6]]) o[nm] = await fig(s, { yaw, clip: (c) => (c === 'gun' ? 'gun_hold_idle' : c ? 'melee_hold_idle' : 'idle') }); if (!/^kit|^raider/.test(k)) o['3face'] = await fig(s, { half: .42, dy: undefined, elev: .25, W: 300, H: 300, yaw: -.35 }); }
        else if (sec === 'gear') { const it = ZH.ITEMS[k], e = { ...eq0, [it.slot]: k }, F = ZH.S.sv.find((q) => ZH3D.isFem(q)), M = ZH.S.sv.find((q) => !ZH3D.isFem(q)); for (const [nm, s] of [['man', M], ['woman', F]]) if (s) { ZH3D.snap({ ...s, eq: e }, { key: 'warm', W: 60, H: 60, half: 1 }); await wait(250); await until(() => !Object.values(ZH3D.wardrobe()).includes(0), 20000); o[nm] = await fig({ ...s, eq: e }, { clip: (c) => (c === 'gun' ? 'gun_hold_idle' : c ? 'melee_hold_idle' : 'idle') }); } }
        else o['1model'] = await until(() => real(ZH3D.snapItem(k, { W: 360, H: 360, ink: 1 })), 4000);
        return o; }, [sec, k]); } catch (e) { miss.push(k + ' ' + e.message.split('\n')[0].slice(0, 90)); continue; }
      if (got.live) { miss.push(k + ' (picture it on the map)'); continue; }
      const f = String(++n).padStart(3, '0') + '_' + name.replace(/[^\w' ()-]/g, '');
      for (const [v, u] of Object.entries(got)) if (u) fs.writeFileSync(path.join(dir, `${f}~${v}.png`), Buffer.from(u.split(',')[1], 'base64')); else miss.push(k + '~' + v);
      if (sec === 'items') { const a = path.join(__dirname, '../../assets/items/art', k + '.webp'); if (fs.existsSync(a)) fs.copyFileSync(a, path.join(dir, `${f}~2picture.webp`)); else miss.push(k + '~picture'); } }
    console.log(sec, list.length, 'things', fs.readdirSync(dir).length, 'pictures', miss.length ? 'MISSING: ' + miss.join(', ') : ''); }
  console.log('page errors', p.errs.slice(0, 3)); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
