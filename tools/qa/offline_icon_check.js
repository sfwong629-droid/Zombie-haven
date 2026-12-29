// tools/qa/offline_icon_check.js SITE_DIR [OLD_SITE_DIR] — the Home Screen icon of the offline copy (owner, 28 Dec: "It shows a Z for the icon").
// The icon must be at both places the site's pages have named since 3D.658: assets/icon/ (from 3D.660) and icon-180.png, icon-512.png (before it). With OLD_SITE_DIR,
// a copy built from a commit before 3D.660, a browser saves the old site, the site is then swapped for the new one, and the page it opens next is checked:
// the icon that page names must be on the site itself (asked for from outside the browser; how iOS picks its icon can't be tested here). Exit 0 ok, 1 a check failed.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const NEW = path.resolve(process.argv[2] || '/tmp/zh-offline'), OLD = process.argv[3] && path.resolve(process.argv[3]), PORT = 8798, BASE = `http://localhost:${PORT}/Zombie-haven/`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let dir = NEW, bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, BASE).pathname).replace('/Zombie-haven/', '') || 'index.html', f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
const hand = (s) => fs.readFileSync(path.join(NEW, `assets/icon/icon-${s}.png`));
const isHand = async (u, s) => { const r = await fetch(u); return r.ok && Buffer.from(await r.arrayBuffer()).equals(hand(s)); };
(async () => {
  for (const [f, s] of [['assets/icon/icon-180.png', 180], ['icon-180.png', 180], ['icon-512.png', 512]]) ok(await isHand(BASE + f, s), `${f} is the green hand`);
  ok(!/\["icon-/.test(fs.readFileSync(path.join(NEW, 'sw.js'), 'utf8')), 'the two old places are not in the list a phone saves');
  if (OLD) { dir = OLD; const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }); let p = await c.newPage(); await p.goto(BASE);
    await p.waitForFunction(() => window.ZH_OFFLINE && ZH_OFFLINE.state === 'ready', null, { timeout: 200000 }); await p.close();
    dir = NEW; p = await c.newPage(); await p.goto(BASE, { waitUntil: 'domcontentloaded' });
    const r = await p.evaluate(() => ({ page: window.ZH_OFFLINE_PAGE, name: document.querySelector('meta[name=apple-mobile-web-app-title]').content, icon: document.querySelector('link[rel=apple-touch-icon]').href }));
    console.log('the page a phone with the old copy opens:', JSON.stringify(r)); ok(await isHand(r.icon, 180), 'the icon that page names is the green hand'); await b.close(); }
  srv.close(); process.exit(bad ? 1 : 0); })();
