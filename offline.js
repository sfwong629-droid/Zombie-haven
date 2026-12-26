/* Zombie Haven, offline copy (W275): registers the saver (sw.js) and shows a small chip while the game's files are
   being saved on the phone, then "Offline ready". Only in the offline copy (tools/build/offline.py), never in the artifact. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  const chip = document.createElement('div');
  chip.id = 'zhOffline';
  chip.style.cssText = 'position:fixed;z-index:10000;left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom));'
    + 'background:#1b2530ee;color:#eef5fa;border:1px solid #ffffff40;border-radius:16px;padding:6px 12px;font:600 14px Manrope,Nunito,-apple-system,sans-serif;'
    + 'letter-spacing:0;display:none;pointer-events:none;text-align:center;max-width:90%;line-height:18px';
  const show = (t, ms) => { chip.textContent = t; chip.style.display = 'block'; clearTimeout(chip._t); if (ms) chip._t = setTimeout(() => { chip.style.display = 'none'; }, ms); };
  const page = window.ZH_OFFLINE_PAGE || '';
  // A newer build saved while an older one is running: a chip to tap, never a reload in the middle of play.
  // The Update app on the home screen (owner, 20 Dec: "add an update button in this menu") reads this and is told of changes.
  const U = window.ZH_UPDATE = { page, avail: null, state: 'idle', text: '', run: null };
  const tellUI = (state, text) => { U.state = state; U.text = text || ''; try { dispatchEvent(new Event('zhupdate')); } catch (err) {} };
  const load = () => { try { if (typeof saveGame === 'function') saveGame(); } catch (err) {} location.reload(); };
  const offer = (b) => {
    U.avail = b; tellUI(U.state === 'busy' ? 'busy' : 'ready', b + ' ready');
    if (U.state === 'busy') { tellUI('busy', 'Loading ' + b); load(); return; }   // the player asked for it: load it now
    chip.textContent = '⬆ Update ' + b + ' ready · Tap to load'; chip.style.display = 'block'; chip.style.pointerEvents = 'auto'; clearTimeout(chip._t);
    chip.onclick = () => { try { if (typeof saveGame === 'function') saveGame(); } catch (err) {} location.reload(); };
  };
  const home = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  window.ZH_OFFLINE = { state: 'starting' };
  navigator.serviceWorker.addEventListener('message', (e) => {
    const m = e.data || {};
    if (!m.zhOffline) return;
    window.ZH_OFFLINE = { state: m.zhOffline, build: m.build, done: m.done, total: m.total, why: m.why };
    if (U.state === 'busy' && m.zhOffline === 'saving') { U.last = Date.now(); tellUI('busy', Math.floor(100 * m.done / m.total) + '%'); }
    if (U.state === 'busy' && m.zhOffline === 'failed') { U.fresh(); return; }
    if (m.zhOffline === 'saving' && chip.style.pointerEvents === 'auto') return; // an update is already offered
    if (m.zhOffline === 'saving') show((page && navigator.serviceWorker.controller ? 'Downloading the update · ' : 'Saving the game for offline · ') + Math.floor(100 * m.done / m.total) + '%');
    else if (m.zhOffline === 'failed') show('Offline save stopped (' + (navigator.onLine ? 'try again' : 'no signal') + '). It carries on next time.', 8000);
    else if (m.zhOffline === 'ready') {
      let first = false; try { first = localStorage.getItem('zhOfflineBuild') !== m.build; localStorage.setItem('zhOfflineBuild', m.build); } catch (err) {}
      if (page && m.build !== page) offer(m.build);
      else if (first) show(home() ? '✓ Offline ready · ' + m.build : '✓ Offline ready · Share → Add to Home Screen', 7000);
    }
  });
  addEventListener('load', () => {
    document.body.appendChild(chip);
    navigator.serviceWorker.register('sw.js').then((reg) => {
      if (reg.active && navigator.serviceWorker.controller) reg.active.postMessage('zhOfflineStatus');
      else show('Saving the game for offline…');
      // Look for a new build each time the game is opened or comes back to the front (a Home Screen app is often
      // only resumed, not reopened, so the browser's own check on opening would not run). At most once a minute.
      let lastCheck = Date.now();
      const check = () => { if (!navigator.onLine || Date.now() - lastCheck < 60000) return; lastCheck = Date.now(); reg.update().catch(() => {}); };
      reg.update().catch(() => {});
      // The Update app: ask the site which build it has; if it is newer, download it (showing %) and load it.
      // If the download stops (no news for 25 s, or the saver says it failed), start clean: forget the saved files
      // (never the towns, which live elsewhere) and open the site afresh, which saves the new build again.
      U.fresh = () => { tellUI('busy', 'Starting fresh'); try { if (typeof saveGame === 'function') saveGame(); } catch (err) {}
        Promise.all([reg.unregister().catch(() => {}), caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).catch(() => {})])
          .then(() => { location.replace(location.pathname + '?fresh=' + Date.now()); }); };
      U.run = () => {
        if (U.state === 'busy') return;
        if (U.avail && U.avail !== page) { tellUI('busy', 'Loading ' + U.avail); load(); return; }
        if (!navigator.onLine) { tellUI('idle', 'No signal'); return; }
        tellUI('busy', 'Checking…');
        fetch('sw.js?c=' + Date.now(), { cache: 'no-store' }).then((r) => r.text()).then((t) => {
          const b = (t.match(/const BUILD = '([^']+)'/) || [])[1];
          if (!b) throw new Error('no build');
          if (b === page) { tellUI('idle', 'Up to date'); return; }
          tellUI('busy', 'Getting ' + b); U.last = Date.now(); lastCheck = Date.now();
          reg.update().then(() => { if (reg.active && !reg.installing && !reg.waiting) reg.active.postMessage('zhOfflineStatus'); }).catch(() => U.fresh());
          const watch = setInterval(() => { if (U.state !== 'busy') { clearInterval(watch); return; } if (Date.now() - U.last > 25000) { clearInterval(watch); U.fresh(); } }, 2000);
        }).catch(() => tellUI('idle', navigator.onLine ? 'Try again' : 'No signal'));
      };
      tellUI('idle', '');
      // When the new build takes over, ask it which build it is (in case its own "ready" was missed).
      navigator.serviceWorker.addEventListener('controllerchange', () => { const c = navigator.serviceWorker.controller; if (c) c.postMessage('zhOfflineStatus'); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
      addEventListener('online', check);
    }).catch((err) => { window.ZH_OFFLINE = { state: 'failed', why: String(err) }; });
  });
})();
