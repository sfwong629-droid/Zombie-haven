/* ---------------- the ending screen (longer game, step 1) ---------------- */
/* Shown when the last stand is won (winGame, 10-enemies-walls.js), in place of the small text card: how many days, who made it, who was lost, and Keep playing.
   S.won.seen: it was closed. A game shut while it stood open shows it again on the next load (endingLoad), as a Farewell card does. The big last night is a later step. */
const endingOn = () => !!$('endBox');
const enHead = (W) => (W.door ? 'The quiet valley.' : W.ln ? 'The whole valley heard it.' : 'The convoy rolls in at dawn.');
const enSay = (W) => (W.ln && !W.door ? [['Lena', 'well. everybody knows now'], ['Amy', 'Good.']].filter(([n]) => !hvGone(n)).concat(W.amy ? [['Moth', "I should have been the one to read it. I'm the one who sold it to you."]] : []) : []);
function showEnding(o = {}) {
  const W = S.won; if (!W || endingOn()) return; closeP(); const kids = S.kids || [], live = [...S.sv, ...trkRide(), ...(S.trip ? S.trip.members : []).filter((m) => !S.sv.includes(m))], four = Object.keys(HV_CAST), rank = (q) => { const i = four.indexOf(q.name.split(' ')[0]); return i < 0 ? 9 : i; }, made = live.slice().sort((a, b) => rank(a) - rank(b)), lost = S.fallen || [];
  const face = (n, pic, cls = '') => `<div class="enP ${cls}">${pic}<span>${esc(n.split(' ')[0])}</span></div>`, ini = (n) => `<b class="enI">${esc(n[0] || '?')}</b>`;
  const st = [['Zombies put down', S.kills || 0], ['Bosses beaten', S.bossKills || 0], ['Buildings', world.buildings.length], ['Score', W.score]].filter((x) => x[1] != null);
  const box = document.createElement('div'); box.id = 'endBox'; box.setAttribute('role', 'dialog');
  box.innerHTML = `<div class="enIn"><div class="enHd"><small>${esc(S.townName || 'The Haven')}</small><h1>Held out for ${W.day} days</h1><p>${enHead(W)}</p>${W.ln && !W.door ? `<p class="enSay">${enSay(W).map(([n, l]) => `<b>${n}</b> ${l}`).join('<br>')}</p>` : ''}</div>`
    + `<h2>Who made it <i>${made.length + kids.length}</i></h2><div class="enG">${made.map((q) => face(q.name, pplFace(q))).join('')}${kids.map((k) => face(k.name, ini(k.name), 'kid')).join('')}</div>`
    + `<h2>Who was lost <i>${lost.length}</i></h2>${lost.length ? `<div class="enL">${lost.map((f) => `<div><b>${esc(f.name)}</b><span>${esc(f.job || '')}${f.day ? ', day ' + f.day : ''}</span></div>`).join('')}</div>` : '<p class="enNo">Nobody.</p>'}`
    + `<div class="enS">${st.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>${o.note ? `<p class="enNo">${esc(o.note)}</p>` : ''}</div><div class="enB"><button class="act go" id="enGo">Keep playing</button></div>`;
  document.body.appendChild(box); modalOpen = true; SFX('reward');
  $('enGo').onclick = () => { W.seen = 1; box.remove(); modalOpen = !!$('eventModal').innerHTML;   /* a card that was open behind it still holds the clock */ saveGame(); ui(); nextEventPopup(); };
}
function endingLoad() { if (S.won && S.won.scr && !S.won.seen) showEnding(); }   /* scr: won with this screen; a town that won before it existed is not stopped by it */
