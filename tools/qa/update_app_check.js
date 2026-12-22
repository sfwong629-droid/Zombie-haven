// tools/qa/update_app_check.js SITE_DIR — the Update app on the phone look's home screen (owner, 20 Dec: "Can you add an update
// button in this menu? Something I can't get the update button."). Uses a copy of the site built by tools/build/offline.py.
//  - the home screen has an Update app showing the build on the phone, at three phone sizes, inside the screen;
//  - a tap with nothing newer says "Up to date";
//  - a newer build put on the "server": the automatic "Update … ready · Tap to load" chip now shows above the home screen
//    (before, z-index 99 under the home screen's 500 hid it) and the Update app gets a red dot;
//  - a tap on the Update app loads the new build.
// Pictures: runs/ui_samples/u_update_app_<state>.png
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = path.resolve(process.argv[2] || '/tmp/zh-offline'), DIR = '/tmp/zh-offline-updapp', PORT = 8799, BASE = `http://localhost:${PORT}/Zombie-haven/`;
const OUT = path.join(__dirname, '../../runs/ui_samples'); fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(DIR, { recursive: true, force: true }); fs.cpSync(SRC, DIR, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain' };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!u.startsWith('/Zombie-haven/')) { r.writeHead(404); return r.end(); }
  u = u.slice('/Zombie-haven/'.length) || 'index.html';
  const f = path.join(DIR, u);
  if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); fs.createReadStream(f).pipe(r);
}).listen(PORT);
function publishNewer() {
  const sw = fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8'), old = sw.match(/const BUILD = '([^']+)'/)[1], neu = old + '-T';
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').replace(`ZH_OFFLINE_PAGE = '${old}'`, `ZH_OFFLINE_PAGE = '${neu}'`);
  fs.writeFileSync(path.join(DIR, 'index.html'), html);
  const hash = crypto.createHash('md5').update(html).digest('hex').slice(0, 10), bytes = Buffer.byteLength(html);
  fs.writeFileSync(path.join(DIR, 'sw.js'), sw.replace(`const BUILD = '${old}'`, `const BUILD = '${neu}'`).replace(/\["index\.html","[0-9a-f]+",\d+\]/, `["index.html","${hash}",${bytes}]`));
  return { old, neu };
}
const bad = []; const ok = (c, m) => { if (!c) { bad.push(m); console.log('  FAIL ' + m); } };
const home = async (p) => {
  await p.waitForFunction(() => document.getElementById('ptBox'), null, { timeout: 60000 }); await p.waitForTimeout(4000);
  if (await p.evaluate(() => document.getElementById('ptBox').dataset.mode !== 'home')) {
    const v = p.viewportSize(); await p.mouse.move(v.width / 2, Math.round(v.height * .42)); await p.mouse.down(); await p.waitForTimeout(1500); await p.mouse.up(); await p.waitForTimeout(500);
  }
};
const tile = (p) => p.evaluate(() => { const b = document.getElementById('ptUpd'); if (!b) return null; const r = b.getBoundingClientRect();
  return { txt: b.innerText.replace(/\s+/g, ' ').trim(), dot: !!b.querySelector('.ptBadge'), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, h: r.height }; });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(BASE);
  await p.waitForFunction(() => window.ZH_OFFLINE && ZH_OFFLINE.state === 'ready', null, { timeout: 900000, polling: 1000 });
  await p.reload();
  await p.waitForFunction(() => navigator.serviceWorker.controller && window.ZH_OFFLINE && ZH_OFFLINE.state === 'ready', null, { timeout: 60000 });
  await home(p);
  const build = await p.evaluate(() => window.ZH_OFFLINE_PAGE);
  for (const [n, w, h] of [['phoneN', 320, 568], ['phoneXL', 430, 932], ['phone', 390, 844]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);
    const t = await tile(p); ok(t && t.txt === 'Update ' + build && t.inside && t.h >= 44, `${n}: the Update app shows ${build}: ${JSON.stringify(t)}`);
  }
  await p.screenshot({ path: path.join(OUT, 'u_update_app_1_home.png') });
  await p.click('#ptUpd'); await p.waitForFunction(() => /Up to date/.test(document.getElementById('ptUpd').innerText), null, { timeout: 20000 }).catch(() => ok(false, 'a tap with nothing newer does not say Up to date'));
  await p.screenshot({ path: path.join(OUT, 'u_update_app_2_uptodate.png') });
  const { neu } = publishNewer();
  await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 120000; document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForFunction(() => { const c = document.getElementById('zhOffline'); return c && c.style.display !== 'none' && /Tap to load/.test(c.textContent); }, null, { timeout: 120000 }).catch(() => ok(false, 'no automatic Update chip'));
  const vis = await p.evaluate(() => { const c = document.getElementById('zhOffline'), r = c.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === c; });
  ok(vis, 'the automatic Update chip is hidden under the home screen');
  const t2 = await tile(p); ok(t2 && t2.dot && t2.txt.includes(neu + ' ready'), `the Update app shows the new build with a dot: ${JSON.stringify(t2)}`);
  await p.screenshot({ path: path.join(OUT, 'u_update_app_3_ready.png') });
  await Promise.all([p.waitForNavigation({ timeout: 60000 }), p.click('#ptUpd')]).catch(() => ok(false, 'a tap on Update did not reload'));
  await p.waitForFunction(() => window.ZH_OFFLINE_PAGE, null, { timeout: 30000 });
  const now = await p.evaluate(() => window.ZH_OFFLINE_PAGE); ok(now === neu, `the tap loaded ${now}, not ${neu}`);
  await home(p); await p.waitForTimeout(1500);
  const t3 = await tile(p); ok(t3 && t3.txt === 'Update ' + neu && !t3.dot, `after the update: ${JSON.stringify(t3)}`);
  await p.screenshot({ path: path.join(OUT, 'u_update_app_4_after.png') });
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: Update app at three sizes, Up to date, the chip shows above the home screen, a tap loads the new build');
  await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
