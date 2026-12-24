// tools/qa/ui_look_mock.js OUT — mock-ups for the 2D look review (Sik Fai, 24 Dec 2026: "review on UI, item look, icon..."). The game's own files are not
// changed: this writes changed copies of js/render3d.js, js/game.js, js/icons.js and css/phone.css into OUT and prints the ZH_OVERRIDE for tools/qa/lib.js, so
//   ZH_OVERRIDE="$(node tools/qa/ui_look_mock.js runs/ui_look)" node tools/qa/menu_shots.js 9 390x844 OUT2 people,build
// takes pictures of the real game with the ideas on. Every replacement must be found, or it stops.
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..'), OUT = process.argv[2] || 'runs/ui_look';
fs.mkdirSync(path.join(ROOT, OUT), { recursive: true });
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), out = [];
const put = (f, t) => { const o = path.join(OUT, path.basename(f)); fs.writeFileSync(path.join(ROOT, o), t); out.push(`${f}=${o}`); };
const swap = (t, a, b) => { if (!t.includes(a)) throw new Error('not found: ' + a.slice(0, 80)); return t.replace(a, () => b); };

/* pictures: drawn at twice the size and shrunk (smooth outline), faces closer, buildings brighter and filling their tile */
let r = rd('js/render3d.js');
r = swap(r, 'const portraits = new Map(); let pRig = null;', `const portraits = new Map(); let pRig = null;
function softShot(cv, W, H, fit) {   // the double-size drawing shrunk to W x H; fit: crop to what is drawn first (a small thing fills its picture)
  let sx = 0, sy = 0, sw = cv.width, sh = cv.height;
  if (fit) { const d = cv.getContext('2d').getImageData(0, 0, sw, sh).data; let x0 = sw, x1 = 0, y0 = sh, y1 = 0; for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 > x0) { const k = Math.max((x1 - x0) / sw, (y1 - y0) / sh, .74) * 1.05, w = sw * k, h = sh * k; sx = (x0 + x1 - w) / 2; sy = (y0 + y1 - h) / 2; sw = w; sh = h; } }
  const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, sx, sy, sw, sh, 0, 0, W, H); return o.toDataURL('image/png');
}
function brighten(d) { for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let k = 0; k < 3; k++) d[i + k] = 255 * Math.pow(d[i + k] / 255, .74); }`);
r = swap(r, 'const W = o.W || 256, H = o.H || 256;\n', 'const W0 = o.W || 256, H0 = o.H || 256, W = o.zt ? W0 : W0 * 2, H = o.zt ? H0 : H0 * 2;\n');
r = swap(r, 'tgt.x = hp.x; tgt.z = hp.z; }\n  c.left = -hw;', 'tgt.x = hp.x; tgt.z = hp.z; tgt.y += o.off || 0; }\n  c.left = -hw;');
r = swap(r, 'const url = R.cv.toDataURL(\'image/png\'); if (!zStandIn)', 'const url = o.zt ? R.cv.toDataURL(\'image/png\') : softShot(R.cv, W0, H0); if (!zStandIn)');
r = swap(r, "snapActor(s, { key: 'bust', half: .46 })", "snapActor(s, { key: 'face', half: .235, off: -.035, noWeapon: true, yaw: -.35, W: 160, H: 160 })");
r = swap(r, 'function thumbOf(g, W, H) {', 'function thumbOf(g, W0, H0) { const W = W0 * 2, H = H0 * 2;');
r = swap(r, 'inkEdge(im.data, W, H, Math.max(2, Math.round(W / 90))); g2.putImageData(im, 0, 0); return R.cv.toDataURL(\'image/png\');', 'brighten(im.data); inkEdge(im.data, W, H, Math.max(2, Math.round(W / 130))); g2.putImageData(im, 0, 0); return softShot(R.cv, W0, H0, true);');
put('js/render3d.js', r);

/* icons: the navy parts turn a clear blue (they sank into the dark menus); one sign for food, the carrot (owner, 4 Dec: "It shouldn't be a chicken leg icon") */
let i = rd('js/icons.js'); i = swap(i, "B: '#1F3F66'", "B: '#4A86C5'"); const fresh = i.match(/\n    fresh: (`[^`]*`)/)[1]; i = i.replace(/\n    food: `[^`]*`/, () => '\n    food: ' + fresh); put('js/icons.js', i);

/* the person page: the figure closer; Files: folders with a back and a lighter front */
let g = rd('js/game.js');
g = swap(g, "{ key: 'kneesup', W: 208, H: 256, half: .54, dy: .67 }", "{ key: 'kneesup', W: 280, H: 300, half: .4, off: -.12 }");
g = swap(g, `fill="\${c}"/><path d="M3 13h42v20a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="\${c}" opacity=".78"/></svg>`, `fill="\${c}" style="filter:brightness(.72)"/><path d="M3 15h42v18a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="\${c}"/><path d="M4 16h40" stroke="#fff" stroke-opacity=".45" stroke-width="1.6"/></svg>`);
put('js/game.js', g);

let c = rd('css/phone.css');
c = c.replace(/([^-]color: rgba\(255, 255, 255, )\.(5\d?|6\d?)\)/g, '$1.78)').replace(/-apple-system, ("SF Pro (Text|Display)", )?system-ui/g, 'Manrope, system-ui');
c += `
/* ---- mock-up, 24 Dec: the 2D look ---- */
html.phone { --pg: linear-gradient(180deg, rgba(38, 43, 51, .74), rgba(20, 24, 30, .8)); --pgBlur: blur(10px) saturate(115%);
  --pgEdge: inset 0 1px 0 rgba(255, 255, 255, .3), inset 0 0 0 1px rgba(255, 255, 255, .1), 0 6px 18px rgba(0, 0, 0, .3); }
html.glass.phone #infoPanel { background: linear-gradient(180deg, rgba(39, 44, 53, .93), rgba(22, 25, 31, .96)); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); }
html.phone .srDim, html.phone .ccDim { background: rgba(18, 21, 27, .88); }
html.glass.phone #gauge { background-color: rgba(24, 28, 35, .8) !important; }
html.glass.phone #zoom { background: var(--pg) !important; border-color: transparent !important; }
html.phone .alertPop.phNote { background: rgba(28, 32, 39, .94); }
html.phone body:has(#infoPanel.show) :is(#lmenu, #bottom, #zoom) { opacity: 0 !important; pointer-events: none !important; }
/* faces */
html.phone .phFace { background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--c) 78%, #fff), color-mix(in srgb, var(--c) 82%, #000)); box-shadow: 0 0 0 2px rgba(255, 255, 255, .85), 0 2px 6px rgba(0, 0, 0, .35); }
html.phone .phPoster img { height: 250px; margin-top: 14px; } html.phone .phPn { padding-top: 60px; background: linear-gradient(180deg, transparent, rgba(22, 25, 31, .62) 45%, rgba(22, 25, 31, .96)); }
html.phone .phPn h2 { font-size: 28px; } html.phone .phPn h2 svg { width: 22px !important; height: 22px !important; }
@media (max-height: 640px) { html.phone .phPoster img { height: 184px; margin-top: 0; } html.phone .phPn { padding-top: 40px; } html.phone .phPn h2 { font-size: 24px; } }
/* item tiles: the rarity colours the whole tile, the count sits on its own dark label */
html.phone .phInv .invT { border-radius: 14px; background: radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--rc) 50%, transparent), color-mix(in srgb, var(--rc) 14%, transparent) 78%); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--rc) 80%, transparent); }
html.phone .phInv .invT.empty { background: rgba(0, 0, 0, .16); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .05); } html.glass.phone .phInv .invT .icon { width: 80%; height: 80%; }
html.glass.phone .phInv .invT .n { right: 3px; bottom: 3px; padding: 1px 5px; border-radius: 8px; background: rgba(12, 15, 19, .88); font-size: 11px; line-height: 14px; text-shadow: none; }
/* building pictures stand in a pool of warm light */
html.phone .phApp, html.phone .phHero { background: radial-gradient(ellipse at 50% 66%, rgba(255, 221, 160, .42), rgba(150, 165, 190, .16) 62%, rgba(150, 165, 190, .1)); }
html.phone .phApp img { width: 94%; height: 76px; }
/* one close sign, one badge, room round the search signs */
html.phone .phNote .apX svg, html.phone .phNote .apM svg { display: none; }
html.phone .phNote .apX, html.phone .phNote .apM { position: relative; } html.phone .phNote .apX::after, html.phone .phNote .apM::after { content: ''; position: absolute; left: 50%; top: 50%; width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; rotate: 45deg; background: linear-gradient(#fff, #fff) center / 100% 1.8px no-repeat, linear-gradient(#fff, #fff) center / 1.8px 100% no-repeat; }
html.phone .dkB, html.phone .moTile .moBdg { border: 2px solid #fff; box-sizing: content-box; min-width: 8px; height: 18px; line-height: 18px; }
html.phone .srT .apT svg { width: 68%; height: 68%; }
/* the map: a little calmer, the horde sign clear of the place under it */
html.phone .vmMap > svg { filter: brightness(.9) saturate(1.1); } html.phone .vmHerd { transform: translate(-50%, -100%); }
`;
put('css/phone.css', c); console.log(out.join(','));
