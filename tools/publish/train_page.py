# tools/publish/train_page.py OUT_DIR
# Builds the Last Train's private test page (src/game/19e-train.js): the repo's index.html with the train switched on, and only the files that page asks for
# (the artifact host serves models as base64 .glb.txt). It stores its fight under its own name (01-core.js, ZH_TRAIN), never in the game's town.
import base64, glob, os, re, shutil, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/'; P = os.path.abspath(sys.argv[1]) + '/'
V2 = 'assets/characters/ai3d_v2/'; ZOMBIES = ['walker', 'walker_f', 'runner', 'runner_f', 'crawler', 'crawler_m', 'bloated', 'spitter', 'riot', 'lineman', 'alpha']
glb = [V2 + f for f in ['survivor_m3.glb', 'survivor_f3.glb', 'gear_weapons.glb', 'outfit_kevlar_m3.glb', 'outfit_kevlar_f3.glb', 'armor_medic_m3.glb']] + [V2 + 'zombie_%s.glb' % z for z in ZOMBIES] + sorted(g[len(R):] for g in glob.glob(R + V2 + 'head_*3.glb'))
glb += ['assets/buildings/ai3d/house/house_realtime.glb', 'assets/buildings/ai3d/medic/medical_tent_realtime.glb', 'assets/characters/ai3d_male/realtime/male_lite.glb']
plain = [V2 + 'swing_fix.json', V2 + 'shoulder_fix.json', 'assets/ui/icons.json', 'assets/ui/icons.png', 'assets/ui/train.webp', 'assets/items/items.json', 'assets/items/icons.png', 'assets/story/papers.json', 'css/cozy.css', 'css/glass.css', 'css/phone.css', 'vendor/three/three.module.min.js']
for d in ['assets/audio/*.*', 'assets/fonts/*', 'assets/icon/icon-*.png', 'assets/ui/emotes/*', 'vendor/three/addons/**/*.js']: plain += [g[len(R):] for g in glob.glob(R + d, recursive=True) if os.path.isfile(g)]
plain += ['js/%s.js' % j for j in ['iso', 'world', 'chars', 'icons', 'barks', 'itemicons', 'sound', 'game', 'render3d', 'train3d']]
plain = [f for f in plain if not f.endswith('.zip')]; shutil.rmtree(P, ignore_errors=True)
def out(f): os.makedirs(os.path.dirname(P + f), exist_ok=True); return P + f
for f in plain: shutil.copy(R + f, out(f))
for f in glb: open(out(f + '.txt'), 'w').write(base64.b64encode(open(R + f, 'rb').read()).decode())
h = open(R + 'index.html').read(); a = '<script src="js/iso.js'
assert h.count(a) == 1
h = re.sub(r'<title>.*?</title>', '<title>The Last Train test</title>\n<meta name="claude:search" content="A playable test of a stronghold in a zombie game: lead five survivors through the cars of a dead train in a tunnel, let go of the cars behind you with a lever, and drive the engine out. Phone game with 3D characters.">', h, count=1, flags=re.S)
h = h.replace('<link rel="manifest" href="manifest.webmanifest">\n', ''); V = sys.argv[2] if len(sys.argv) > 2 else 'tr1'; h = re.sub(r'\?v=[\w.]+', '?v=' + V, h)   # a new tag each time it is published: the phone keeps the old files otherwise
h = h.replace(a, '''<script>/* the Last Train's test page */
window.ZH_FORCE3D = true; window.ZH_GLB_TXT = true; window.ZH_TRAIN = true;
/* anything that can't load (a script, a 3D file, no answer for 40 s) says so, and a tap loads the page again */
{ let bad = false, seen = -1, at = performance.now(), el = null; addEventListener('error', (e) => { if (e.target && e.target.tagName === 'SCRIPT') bad = true; }, true);
  const iv = setInterval(() => { const R = window.ZH3D; if (R && R.failed) bad = true; if (window.ZH && R && R.ready && !bad) { clearInterval(iv); if (el) el.remove(); return; }
    const n = performance.getEntriesByType('resource').length + (R && R.loadProgress ? R.loadProgress().done : 0); if (n !== seen) { seen = n; at = performance.now(); } const show = bad || performance.now() - at > 40000;
    if (show && !el) { el = document.createElement('div'); el.textContent = 'Couldn’t load. Tap to try again.'; el.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#1d2628;color:#fff;font:700 18px Manrope,sans-serif'; el.onclick = () => location.reload(); document.body.appendChild(el); }
    else if (!show && el) { el.remove(); el = null; } }, 500); }</script>
''' + a); open(out('index.html'), 'w').write(h)
n = [(os.path.getsize(os.path.join(d, f)), os.path.join(d, f)[len(P):]) for d, _, fs in os.walk(P) for f in fs]; print(len(n), 'files', round(sum(s for s, _ in n) / 1e6, 1), 'MB, largest', max(n))
