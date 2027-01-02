const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');   // node tools/audio/render_songs.js '[["sunny",36]]' -> /tmp/out_<mood>.raw
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const ext = path.extname(f); r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' }[ext] || 'application/octet-stream' }); r.end(d); }); }).listen(8765);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.SND && SND.render, null, { timeout: 60000 });
  for (const [mood, sec] of JSON.parse(process.argv[2])) {
    const data = await p.evaluate(async ([m, s]) => { const d = await SND.render([], s + 2, s, m); return Array.from(d); }, [mood, sec]);
    const buf = Buffer.alloc(data.length * 2); data.forEach((v, i) => buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), i * 2));
    fs.writeFileSync(`/tmp/out_${mood}.raw`, buf); console.log(mood, data.length);
  }
  await b.close(); srv.close();
})();
