// tools/qa/early_close_check.js: closing or hiding the game while it is still loading must leave the saved town and its day backup alone
// (24 Dec bug hunt: until the menu pictures had loaded, saveGame wrote an empty Day 1 town over both).
// Saves a Day 92 town, opens the game again with its pictures held back, leaves the page during the load (title screen, then ?play=1), and
// compares the two saves. Then it lets the town load and checks that saving works again. Own web server. Exit 0 ok, 1 a check failed.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1', async () => {
  const bad = [], u = `http://127.0.0.1:${srv.address().port}/index.html`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const up = () => p.waitForFunction(() => window.ZHG && document.getElementById('loading') && document.getElementById('loading').style.display === 'none', null, { timeout: 60000 });
  const leave = () => p.evaluate(() => dispatchEvent(new Event('pagehide')));
  const saves = () => p.evaluate(() => ['zombieHavenR1', 'zombieHavenR1_bak'].map((k) => { const d = JSON.parse(localStorage.getItem(k) || 'null'); return d ? `${d.S.townName} day ${d.S.day}, ${d.sv.length} people` : 'none'; }));
  await p.goto(u + '?play=1&nocut=1'); await up(); await p.evaluate(() => { delete ZHG.S.cut; ZHG.S.day = 92; ZHG.S.townName = 'Oldtown'; }); await leave();
  const first = await saves(); if (first.some((s) => !s.startsWith('Oldtown day 92'))) bad.push('the first save did not work: ' + first.join(' | '));
  let hold = true; await c.route(/\.(png|webp|jpg)(\?|$)/, async (r) => { for (let i = 0; hold && i < 100; i++) await new Promise((z) => setTimeout(z, 100)); r.continue().catch(() => {}); });
  for (const q of ['', '?play=1']) { hold = true; await p.goto(u + q, { waitUntil: 'commit' }); await p.waitForFunction(() => !!window.ZHG, null, { timeout: 60000 });
    const loading = await p.evaluate(() => document.getElementById('loading').style.display !== 'none'); if (!loading) bad.push('the game was not still loading, so this proves nothing ' + q);
    await leave(); const now = await saves(); if (now.join() !== first.join()) bad.push(`left while loading (${q || 'title'}): ${now.join(' | ')}`); hold = false; }
  await up(); await p.evaluate(() => { ZHG.S.day = 93; }); await leave(); const after = await saves(); if (!after[0].startsWith('Oldtown day 93')) bad.push('saving after the load does not work: ' + after.join(' | '));
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: leaving while the game loads keeps the town and its backup, and saving works once it is in'); if (errs.length) console.log('page errors:', errs.slice(0, 3)); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
});
