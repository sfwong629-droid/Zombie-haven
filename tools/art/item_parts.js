// tools/art/item_parts.js: the parts of the item drawings (js/itemicons.js) as pixel masks, for tools/art/item_art3d.py.
// node tools/art/item_parts.js <out folder> <pixels per side> id [id ...]   writes <id>.json (a list of parts: kind, colour, direction, box, alpha as base64)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [out, n, ...ids] = process.argv.slice(2);
/* a few drawings are laid out again for the big picture, in more and smaller pieces than an icon at 32 px could show */
const MORE = () => { const INK = '#1a1f24', S = (d, c, dir = 'd', t = '') => ({ k: 'S', d, c, dir, t }), F = (d, c, t = '') => ({ k: 'F', d, c, t }), L = (d, w, c = INK, t = '') => ({ k: 'L', d, w, c, t });
  const el = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0-${2 * a} 0z`, FLIP = 'translate(64 0) scale(-1 1)', both = (a) => a.concat(a.map((p) => ({ ...p, t: FLIP + (p.t ? ' ' + p.t : '') })));
  const RED = '#c8382b', DEEP = '#a92f25', GOLD = '#e3ae3f', CORD = '#f2c13a', IRON = '#33393f';
  /* one row of lacquered plates between two edges, with its lacing: pairs of yellow cord */
  const row = (x0, x1, y, h, spread, c, t = '', n = 4) => { const w = x1 - x0, out = [S(`M${x0} ${y}Q${(x0 + x1) / 2} ${y + 1.6} ${x1} ${y}L${x1 + spread} ${y + h}Q${(x0 + x1) / 2} ${y + h + 1.8} ${x0 - spread} ${y + h}z`, c, 'v', t)];
    for (let i = 0; i < n; i++) { const x = x0 + w * (i + .5) / n, sag = 1.4 * (1 - Math.abs((i + .5) / n * 2 - 1)); out.push(L(`M${(x - .75).toFixed(2)} ${(y + 1.7 + sag).toFixed(2)}v${(h - 2.7).toFixed(2)}M${(x + .75).toFixed(2)} ${(y + 1.7 + sag).toFixed(2)}v${(h - 2.7).toFixed(2)}`, .85, CORD, t)); } return out; };
  const skirt = (x0, x1, t, c = DEEP) => [2, 1, 0].flatMap((i) => row(x0 - i * .6, x1 + i * .6, 43 + i * 5.6, 7, .8, i % 2 ? RED : c, t, 3)), sode = [3, 2, 1, 0].flatMap((i) => row(2.5 - i * .35, 17 + i * .35, 11.5 + i * 5.7, 7, .5, i % 2 ? DEEP : RED, 'rotate(13 10 12)', 3));
  const samurai = [S(el(32, 9.5, 11, 5), INK, ''), ...both([S('M12 24L6 38l1.500 12 8 1.500 4-12 2-12z', '#2c4675', 'h'), S('M5.500 37l10.500 2.500-1.500 12-8-1.800z', IRON, 'h'), L('M8.500 39.500l-.5 9.500M11.500 40l-1 10', 1.1, '#8794a0')]), ...both(skirt(14.5, 24, 'rotate(9 20 43)')), ...skirt(25.5, 38.5, ''),
    ...[3, 2, 1].flatMap((i) => row(18.6 - i * .1, 45.4 + i * .1, 14 + i * 6, 7.4, .2, i % 2 ? RED : DEEP, '', 6)), S('M18 11C20 16 22 17.500 32 17.500S44 16 46 11l1 11Q32 25 17 22z', RED, 'v'), S('M18 10.500C20 16 22 17.500 32 17.500S44 16 46 10.500l.3 3C44 18.500 42 20 32 20s-12-1.500-14.300-6.500z', GOLD, 'v'), ...both([S('M19.500 6l5 1.500-1 9.500-5-2z', IRON, 'v'), F(el(21.7, 14.3, .8), GOLD)]),
    S(el(32, 27.5, 4.6), GOLD), F([0, 72, 144, 216, 288].map((a) => el(32 + 2.3 * Math.sin(a * Math.PI / 180), 27.5 - 2.3 * Math.cos(a * Math.PI / 180), 1.15)).join(''), '#7c2a20'), ...both(sode), ...both([S('M3.500 9.800Q12 7 20 10.500l-.6 3.200Q11 10.500 2.800 13z', GOLD, 'v', 'rotate(13 10 12)')]),
    S('M16.500 37.500Q32 41 47.500 37.500l.5 5.800Q32 47 16 43.300z', '#2c4675', 'v'), L('M17 40.300Q32 44 47 40.300', .8, '#7f9cc6'), S('M30 42l-6 13 3.500 1.500L33 45zM34 42l5 14-3.500 1-4-12z', CORD, 'h'), S('M31 41.500c-4-5-9-4-9-.5s5 4 9 1.500zM33 41.500c4-5 9-4 9-.5s-5 4-9 1.500z', CORD, 'v'), S(el(32, 41.8, 2.4), CORD)];
  const P = ZHItemIcons.P, SG = 'rotate(-28 32 32)', shotgun = [...P.shotgun, L('M22 37l-1.500 4', 1.6, INK, SG), F(el(77.2, 28, 1.1, 2), INK, SG), F(el(65, 33.500, .9, 1.6), INK, SG), F(el(14.5, 27, .8) + el(32.5, 27, .8) + el(18, 34.500, .8), INK, SG), S('M21 28h7a1.800 1.800 0 0 1 0 3.600h-7z', '#c23b2e', 'v', SG), S('M20.800 28h2.200v3.600h-2.200z', '#e3ae3f', 'v', SG)];
  return { samurai, shotgun }; };
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<body></body>'); await p.addScriptTag({ path: path.join(__dirname, '../../js/itemicons.js') });
  await p.evaluate(`window.MORE = (${MORE.toString()})()`);
  for (const id of ids) { const r = await p.evaluate(([id, N]) => {
    const vb = MORE[id] && id === 'samurai' ? [-6, -2, 76] : /viewBox="([^"]+)"/.exec(ZHItemIcons.svg(id, 64))[1].split(' ').map(Number), k = N / vb[2] * .86, off = N * .07, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); document.body.appendChild(svg);
    const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d', { willReadFrequently: true }), parts = [];
    for (const q of MORE[id] || ZHItemIcons.P[id]) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.appendChild(g); if (q.t) g.setAttribute('transform', q.t); const T = g.transform.baseVal.numberOfItems ? g.transform.baseVal.consolidate().matrix : { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N, N); x.setTransform(k, 0, 0, k, off - vb[0] * k, off - vb[1] * k); x.transform(T.a, T.b, T.c, T.d, T.e, T.f); x.lineJoin = x.lineCap = 'round'; const P = new Path2D(q.d);
      if (q.k === 'S' || q.k === 'F') x.fill(P); else { x.lineWidth = q.w; x.stroke(P); }
      const d = x.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1; for (let i = 0; i < N * N; i++) if (d[i * 4 + 3]) { const X = i % N, Y = (i / N) | 0; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      if (x1 < 0) continue; const w = x1 - x0 + 1, h = y1 - y0 + 1, a = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = d[((j + y0) * N + i + x0) * 4 + 3];
      let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); parts.push({ k: q.k, c: q.k === 'H' ? '#ffffff' : q.c, dir: q.dir || '', w: q.w || 0, box: [x0, y0, w, h], a: btoa(s) }); }
    return { unit: k, turn: 0, parts }; }, [id, +n]); fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(r)); }
  await b.close(); })();
