// tools/qa/audio_pack_check.js — the packed music samples sound the same as the old one-note files.
// Loads js/sound.js in a browser, lets it load the packs (SND.bank()), then for every note decodes the old per-note mp3 and compares:
// same length (within 3 ms), correlation > 0.99, small RMS difference. Also checks the old per-note fallback (packs.json missing) fills the same bank.
// Run:  node tools/qa/audio_pack_check.js   (its own little web server; needs playwright: NODE_PATH=/opt/npm-tools/node_modules here)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/blank.html') { r.setHeader('content-type', 'text/html'); return r.end('<html><body></body></html>'); }
  const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = []; let bad = 0;
  for (const mode of ['packs', 'fallback']) {
    const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    if (mode === 'fallback') await p.route('**/packs.json', (r) => r.fulfill({ status: 404, body: '' }));
    await p.goto(base + '/blank.html'); await p.addScriptTag({ url: base + '/js/sound.js' });
    const res = await p.evaluate(async () => {
      const { BANK, KITB, SFXB, INST, KIT, SFXN, NOTES } = await SND.bank(); const ac = new OfflineAudioContext(1, 1, 44100), out = [];
      const orig = async (u) => ac.decodeAudioData(await (await fetch('/assets/audio/' + u)).arrayBuffer());
      const cmp = (key, got, want) => {
        if (!got) return out.push({ key, miss: 1 }); const a = got.getChannelData(0), w = want.getChannelData(0), n = Math.min(a.length, w.length); let ab = 0, aa = 0, ww = 0, dd = 0;
        for (let i = 0; i < n; i++) { ab += a[i] * w[i]; aa += a[i] * a[i]; ww += w[i] * w[i]; dd += (a[i] - w[i]) ** 2; }
        out.push({ key, dms: Math.abs(a.length - w.length) / 44.1, cor: ab / Math.sqrt(aa * ww + 1e-20), rms: Math.sqrt(dd / (ww + 1e-20)) });
      };
      for (const [k, [a, b]] of Object.entries(INST)) for (let o = a; o <= b; o++) for (const [n, off] of NOTES) { const m = 12 * (o + 1) + off, e = BANK[k].find((x) => x.m === m); cmp(`${k}/${n}${o}`, e && e.buf, await orig(`${k}/${n}${o}.mp3`)); }
      for (const k of KIT) cmp('kit/' + k, KITB[k], await orig(`kit/${k}.mp3`));
      for (const k of SFXN) cmp('sfx/' + k, SFXB[k], await orig(`sfx/${k}.mp3`));
      return out;
    });
    const miss = res.filter((r) => r.miss), ok = res.filter((r) => !r.miss), wc = Math.min(...ok.map((r) => r.cor)), wl = Math.max(...ok.map((r) => r.dms)), wr = Math.max(...ok.map((r) => r.rms));
    const flag = ok.filter((r) => r.cor < .99 || r.dms > 3 || r.rms > .2); bad += miss.length + flag.length;
    console.log(`${mode}: ${res.length} notes, missing ${miss.length}, worst correlation ${wc.toFixed(4)}, max length difference ${wl.toFixed(2)} ms, max RMS difference ${(wr * 100).toFixed(1)}% of the note`, flag.length ? JSON.stringify(flag.slice(0, 8)) : '', miss.length ? JSON.stringify(miss.slice(0, 8)) : '');
    await p.close();
  }
  console.log(errs.length ? 'PAGE ERRORS ' + errs : 'no page errors', bad ? 'FAIL' : 'PASS'); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
