// tools/qa/sh_lib.js — 3D.276 (Strongholds chat): start-up for the stronghold map checks.
// Serves the repo from disk inside the browser (no web server needed), starts a new game, and exposes the map code on window.ZH.
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const ROOT = process.env.ZH_ROOT || path.join(__dirname, '..', '..'), HOST = 'http://zh.test';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const EXPOSE = 'shTeams, shTeamPick, shMoveTo, shCall, shSolidPush, SH_SOLID, shOpen, shStoryLocks, shCardLine, shThrow, shDoorW, shAct, shEnd, expLocked, shMemSave, shSecured, shMakePlan, shPlanCheck, SH_PLANS, shTaskState, shThingSpot, shRoomAt, shWorld, shUseAI, campBuild, CAMP_PLAN, campSize, campCheck, campFall, campAlarm';
async function open(b, { w = 390, h = 844, expose = '', look = 'glass' } = {}) {
  const p = await Q.page(b, { w, h, look }); await p.addInitScript(() => { window.ZH_SH_AUTO = true; });   /* 3D.329 the checks drive the old self-led squad; a check of the player-led one passes { auto: false } */
  await p.route(HOST + '/**', (r) => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); let body = fs.readFileSync(f);
    if (u.pathname.endsWith('/js/game.js')) body = body.toString('utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ' + EXPOSE + (expose ? ', ' + expose : '') + ',');
    r.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
  p.__base = HOST; return p; }
async function newGame(p) { const r = await Q.newGame(p, HOST); await p.evaluate(() => { if (window.ZH) ZH.S.introOff = true; window.__card = async () => { document.getElementById('infoPanel').classList.remove('show'); for (let k = 0; k < 10 && !document.getElementById('eventModal').textContent; k++) await new Promise((r) => setTimeout(r, 400)); }; }); return r; }   /* the starting screen changes often (3D.402 phone look, 3D.403 prologue, 3D.404 Hello): one way in, kept in lib.js. No "NEW: WALKER" cards: they can stand before the result card a check reads; __card waits for that card (after a practice run the practice page opens again, and a card waits while a page is open) */
/* a practice run with a ready-made squad; strong: everyone very hard to kill (to check a map can be finished) */
function practice(p, map, lv, n = 6, strong = false, extra = {}) { return p.evaluate(([map, lv, n, strong, extra]) => { const S = ZH.S; if (S.sh) { S.sh = null; } document.getElementById('infoPanel').classList.remove('show');
  const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer', 'Guard', 'Police Officer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun', 'katana', 'rifle'];
  const sq = []; for (let i = 0; i < n; i++) { const q = ZH.mk('Test' + i, jobs[i], Math.min(12, lv), 0, 0, i); q.eq = { weapon: wp[i], armor: null, head: null, acc: null }; q.ammo = 99; q.id = 80000 + i; if (strong) { q.max = q.hp = 99999; } sq.push(q); }
  S.sv.push(...sq); const r = ZH.startStronghold(map, sq.map((q) => q.id), { practice: true, lv, quiet: true, ...extra }); S.sv = S.sv.filter((q) => !sq.includes(q)); if (strong && S.sh) for (const u of S.sh.units) { u.max = u.hp = 99999; }
  return r; }, [map, lv, n, strong, extra]); }
module.exports = { ...Q, open, newGame, practice, HOST };
