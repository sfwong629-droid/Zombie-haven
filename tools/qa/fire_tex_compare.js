// tools/qa/fire_tex_compare.js OLD.glb — 3D.510: the coat close-up in the game with the old and the current outfit glb -> runs/ui_samples/fire2_zoom_{before,after}.png
const Q = require('./lib'), fs = require('fs'), path = require('path');
const OUT = path.resolve(__dirname, '..', '..', 'runs', 'ui_samples'), OLD = process.argv[2], NEW = path.resolve(__dirname, '..', '..', 'assets/characters/ai3d_v2/outfit_firecoat_m3.glb');
(async () => {
  const b = await Q.launch();
  for (const [tag, f] of [['before', OLD], ['after', NEW]]) {
    const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'ui' });
    await p.route(/outfit_firecoat_m3\.glb/, (r) => r.fulfill({ body: fs.readFileSync(f), contentType: 'model/gltf-binary' }));
    await Q.newGame(p); await Q.clearCards(p);
    const id = await p.evaluate(() => { const q = ZH.S.sv.find((v) => v.hp > 0 && !ZH3D.isFem(v)); q.eq = q.eq || {}; q.eq.armor = 'firecoat'; q.eq.weapon = null; return q.id; }); await p.waitForTimeout(2500);
    const urls = await p.evaluate((id) => { const q = ZH.S.sv.find((v) => v.id === id); return ZH3D.snapSeq({ ...q }, { W: 340, H: 340, half: .3, dy: .5, yaw: -.35, frames: [['idle', .2]] }); }, id);
    fs.writeFileSync(path.join(OUT, `fire2_zoom_${tag}.png`), Buffer.from(urls[0].split(',')[1], 'base64')); await p.close();
  }
  await b.close(); console.log('done');
})();
