// tools/qa/look2_gallery.js — every building alone (the Build menu's own three-quarter picture), now (1) and with the study's look (2).
// Run: node tools/qa/look2_gallery.js 1|2 -> runs/look2/gal/<type>_<look>.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/look2/gal'); fs.mkdirSync(OUT, { recursive: true });
const LOOK = process.argv[2] || '1';
(async () => { const b = await Q.launch(); const p = await Q.page(b, {});
  await p.addInitScript((lk) => { try { localStorage.setItem('zhLook', lk); } catch (e) {} }, LOOK);
  await Q.newGame(p);
  const list = await p.evaluate(() => { const out = []; const types = Object.keys(window.ZHG.DEFS); for (const t of types) { let u = null; try { u = ZH3D.bthumb(t, 480, 360); } catch (e) { console.error(t, e.message); u = "ERR " + e.message; } out.push([t, u, window.ZHG.DEFS[t].name || t]); } return out; });
  for (const [t, u, n] of list) if (u && u.startsWith('ERR')) console.log('FAIL', t, u); else if (u) fs.writeFileSync(`${OUT}/${t}_${LOOK}.png`, Buffer.from(u.split(',')[1], 'base64'));
  fs.writeFileSync(`${OUT}/names.json`, JSON.stringify(Object.fromEntries(list.map((x) => [x[0], x[2]]))));
  console.log(list.length, list.filter((x) => x[1]).length); await b.close(); })();
