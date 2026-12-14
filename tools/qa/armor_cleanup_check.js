// tools/qa/armor_cleanup_check.js — W319 (owner, 14 Dec: "Yes, do it"): the armour list clean-up.
// 1. Builds an OLD save (several removed armours worn by survivors and in the stock, a trip, a trader's stock) and loads it: every removed id must turn into the kept armour in ARMOR_CONVERT.
// 2. No removed id is left in ITEMS, RECIPES, the Armory stock, the trader's stock, or any loot pool in src/ and js/ (text scan).
// 3. The moved effects work on their new items: ghillie hide, plate rubble, hockey wall; hazmat keeps gas, knight bite, samurai charge; the dropped effects are on no armour.
// Serve the repo (python3 -m http.server 8765, or ZH_NOSERVER=1); three.js: npm i three@0.160.0 --no-save in tools/qa.
const Q = require('./lib'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const REMOVED = ['pillow', 'bubblewrap', 'cardboard', 'mattress', 'phonebook', 'tyre', 'barrel', 'ducttape', 'cookware', 'hawaii', 'lifejacket', 'cardoor', 'goalie', 'footpads', 'beekeeper'];
const DROPPED_FX = ['blunt', 'pop', 'rest', 'bounce', 'float', 'aloha', 'clang'];   // regen stays on the Medic Pouch (an accessory), so it is checked on armour only
const fails = []; const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };

// ---- text scan: a removed id as a quoted string anywhere in the game code (the 'barrel' building and the map from old ids are fine)
function scan() {
  const files = fs.readdirSync(path.join(ROOT, 'src/game')).filter((f) => f.endsWith('.js')).map((f) => 'src/game/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js') && f !== 'game.js' && !/\.min\./.test(f)).map((f) => 'js/' + f));
  const hits = [];
  for (const f of files) fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, i) => {
    if (/const ARMOR_CONVERT = /.test(l)) return;
    for (const id of REMOVED) {
      const re = new RegExp("['\"]" + id + "['\"]|(^|[\\s{,])" + id + ": *(\\{|sh\\(|`|')");
      if (!re.test(l)) continue;
      if (id === 'barrel' && !/slot: "armor"|armor_barrel|fx: "rubble"/.test(l) && !/\bpool\b/.test(l)) continue;   // the Rain Barrel building and its icon
      hits.push(f + ':' + (i + 1) + ' ' + id);
    }
  });
  return hits;
}

(async () => {
  const hits = scan(); ck(!hits.length, 'no removed armour id left as a quoted id in src/ or js/ (' + (hits.slice(0, 6).join('; ') || 'none') + ')');
  const models = REMOVED.filter((id) => fs.existsSync(path.join(ROOT, 'assets/characters/ai3d_v2/armor_' + id + '_m3.glb')));
  ck(!models.length, 'no model file left for a removed armour (' + (models.join(', ') || 'none') + ')');
  let tt = 0; for (const f of fs.readdirSync(path.join(ROOT, 'assets/testtowns'))) if (f.endsWith('.json')) { const t = fs.readFileSync(path.join(ROOT, 'assets/testtowns', f), 'utf8'); for (const id of REMOVED) if (new RegExp('"' + id + '"').test(t) && id !== 'barrel') tt++; }
  console.log('info test towns: ' + tt + ' removed armour ids stored (converted on load)');

  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, expose: 'ITEMS, applySave, gearFx, RECIPES, ARMORY_STOCK, ARMOR_CONVERT, traderStock, itemOf, saveGame' });
  p.on('pageerror', (e) => ck(false, 'page error ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
  await Q.newGame(p); await Q.clearCards(p);

  // ---- static state of the lists
  const st = await p.evaluate((P) => {
    const I = ZH.ITEMS, o = {};
    o.inItems = P.REMOVED.filter((id) => I[id]);
    o.recipes = Object.values(ZH.RECIPES).flat().filter((id) => P.REMOVED.includes(id) || !I[id]);
    o.armory = Object.values(ZH.ARMORY_STOCK).flat().filter((id) => P.REMOVED.includes(id) || !I[id]);
    const ts = []; for (let i = 0; i < 400; i++) for (const e of ZH.traderStock()) if (e.k === 'item') ts.push(e.id); o.trader = [...new Set(ts)].filter((id) => P.REMOVED.includes(id) || !I[id]);
    o.map = ZH.ARMOR_CONVERT; o.badTarget = Object.entries(ZH.ARMOR_CONVERT).filter(([, v]) => !I[v] || I[v].slot !== 'armor').map(([k]) => k);
    o.dropped = Object.keys(I).filter((id) => I[id].slot === 'armor' && P.DROPPED_FX.concat(['regen']).includes(I[id].fx));
    o.fx = { ghillie: I.ghillie.fx, plate: I.plate.fx, hockey: I.hockey.fx, hazmat: I.hazmat.fx, knight: I.knight.fx, samurai: I.samurai.fx, skisuit: I.skisuit.fx };
    o.armorCount = Object.keys(I).filter((id) => I[id].slot === 'armor').length;
    return o;
  }, { REMOVED, DROPPED_FX });
  ck(!st.inItems.length, 'no removed id in ITEMS (' + (st.inItems.join(',') || 'none') + ')');
  ck(!st.recipes.length, 'every crafting-list id exists and none is removed (' + (st.recipes.join(',') || 'ok') + ')');
  ck(!st.armory.length, 'Armory stock has no removed or unknown id (' + (st.armory.join(',') || 'ok') + ')');
  ck(!st.trader.length, 'trader stock (400 rolls) has no removed or unknown id (' + (st.trader.join(',') || 'ok') + ')');
  ck(Object.keys(st.map).sort().join() === REMOVED.slice().sort().join(), 'the conversion map covers exactly the 15 removed ids');
  ck(!st.badTarget.length, 'every conversion target is a kept armour (' + (st.badTarget.join(',') || 'ok') + ')');
  ck(!st.dropped.length, 'no armour carries a dropped effect (' + (st.dropped.join(',') || 'none') + ')');
  ck(st.fx.ghillie === 'hide' && st.fx.plate === 'rubble' && st.fx.hockey === 'wall', 'hide, rubble and wall moved to Ghillie Suit, Scrap Plate, Sports Pads (' + JSON.stringify(st.fx) + ')');
  ck(st.fx.hazmat === 'gas' && st.fx.knight === 'bite' && st.fx.samurai === 'charge', 'gas stays on Hazmat, bite on Knight, charge on Samurai');
  console.log('info armours left: ' + st.armorCount);

  // ---- an old save: removed armours worn and in the stock, in a trip and in the trader's stock; written out with the real saver, then edited like an old build would have saved it
  const key = await p.evaluate(() => { ZH.saveGame(true); for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); try { const d = JSON.parse(localStorage.getItem(k)); if (d && d.S && Array.isArray(d.sv) && d.sv.length) return k; } catch (e) {} } return null; });
  ck(!!key, 'found the save slot in localStorage'); if (!key) { await b.close(); process.exit(1); }
  const old = await p.evaluate((k) => localStorage.getItem(k), key), d = JSON.parse(old);
  const wear = ['cardboard', 'goalie', 'beekeeper', 'cardoor', 'footpads', 'pillow', 'tyre', 'hawaii'];
  d.sv.forEach((s, i) => { s.eq = s.eq || {}; s.eq.armor = wear[i % wear.length]; }); const worn = d.sv.map((s) => s.eq.armor);
  d.S.inv = d.S.inv || {}; for (const id of REMOVED) d.S.inv[id] = (d.S.inv[id] || 0) + 2; d.S.inv.hazmat = 1;
  d.S.trip = d.S.trip || null; const w0 = d.sv[0].w; d.S.trader = { human: true, mode: 'arrive', w: { ...w0 }, home: { ...w0 }, goal: { ...w0 }, path: null, ex: [0, 0, 0, 0, 0, 0], stock: [{ k: 'item', id: 'mattress', cost: { mat: 5 } }, { k: 'item', id: 'barrel', cost: { mat: 9 } }] };
  d.S.hold = { items: ['lifejacket', 'knife'] };
  const res = await p.evaluate(({ raw, wear }) => {
    const ok = ZH.applySave(raw, false, false); const S = ZH.S, o = { ok: !!ok };
    o.worn = S.sv.map((s) => s.eq && s.eq.armor); o.itemOk = S.sv.every((s) => !s.eq || !s.eq.armor || !!ZH.ITEMS[s.eq.armor]);
    o.inv = { ...S.inv }; o.trader = S.trader && S.trader.stock.map((e) => e.id); o.hold = S.hold && S.hold.items;
    o.fxOnCardboard = S.sv.map((s, i) => [wear[i % wear.length], s.eq && s.eq.armor, ZH.gearFx(s, 'hide'), ZH.gearFx(s, 'wall'), ZH.gearFx(s, 'rubble'), ZH.gearFx(s, 'gas')]);
    return o;
  }, { raw: JSON.stringify(d), wear });
  ck(res.ok, 'the old save loads');
  const MAP = st.map;
  ck(res.worn.every((a, i) => a === MAP[worn[i]]), 'every worn removed armour became its mapped kept armour (' + worn.map((w, i) => w + '>' + res.worn[i]).join(' ') + ')');
  ck(res.itemOk, 'every survivor wears an item that exists');
  ck(!REMOVED.some((id) => res.inv[id]), 'no removed id left in the stock (' + REMOVED.filter((id) => res.inv[id]).join(',') + ')');
  const exp = {}; for (const id of REMOVED) { const t = MAP[id]; exp[t] = (exp[t] || 0) + 2; } exp.hazmat = (exp.hazmat || 0) + 1;
  ck(Object.keys(exp).every((k) => res.inv[k] === exp[k]), 'stock counts were merged into the kept armours (' + Object.keys(exp).map((k) => k + ' ' + res.inv[k] + '/' + exp[k]).join(', ') + ')');
  ck(res.trader && res.trader.join() === 'hockey,plate', 'trader stock converted (' + res.trader + ')');
  ck(res.hold && res.hold.join() === 'hazmat,knife'.replace('hazmat', MAP.lifejacket), 'item list in a hold converted (' + res.hold + ')');
  const cb = res.fxOnCardboard.find((r) => r[0] === 'cardboard'), gl = res.fxOnCardboard.find((r) => r[0] === 'goalie'), cd = res.fxOnCardboard.find((r) => r[0] === 'cardoor'), bk = res.fxOnCardboard.find((r) => r[0] === 'beekeeper');
  if (cb) ck(cb[2] === true, 'the cardboard wearer is now a Ghillie Suit wearer and has hide'); if (gl) ck(gl[3] === true, 'the goalie wearer has wall (Sports Pads)');
  if (cd) ck(cd[4] === true, 'the car door wearer has rubble (Scrap Plate)'); if (bk) ck(bk[5] === true, 'the beekeeper wearer has gas (Hazmat Suit)');

  await b.close();
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nall ok'); process.exit(fails.length ? 1 : 0);
})();
