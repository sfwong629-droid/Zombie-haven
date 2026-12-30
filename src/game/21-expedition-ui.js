/* ---- UI ---- */
let expOpen = false; const expSel = { dest: 'houses', risk: 'low', ids: null };
const mmss = (ms) => { { const gm = Math.max(0, Math.ceil(ms / EXP_HMS * 60 - 1e-6)); return (gm >= 60 ? Math.floor(gm / 60) + 'h ' + String(gm % 60).padStart(2, '0') : gm) + 'm'; }  };
function expTripLeft(t, now = (expNow())) { return t.phase === 'back' ? t.backAt - now : t.t0 + t.dur * (1 + EXP_HOME) - now; }   /* until they are home */
/* V3D.18 the exploration bar, redrawn 25 Dec (owner: "What about the bar for expedition? I don't really like that look. Do a rework/ review on it also"): one line
   from the Haven to the place on the map's own sign, a dot for each stop, the squad's faces walking along it, and one time (until they are home). The same line is on
   the trip's page and on the live pill's card, and every place that shows the time counts to the same moment. Before: a small picture of walking people that hung over
   the edge and hid the house and the time, a red X, and two clocks that did not agree */
let expBarT = null;
/* the place is reached at the second stop, where the prize is; the last third of the time they are there, looking round */
const ttAt = (f) => Math.min(1, f * EXP_STAGES / (EXP_STAGES - 1));
function tripPos(t, now = expNow()) { return t.phase === 'out' ? ttAt(Math.max(0, (now - t.t0) / t.dur)) : ttAt(t.backPos ?? 1) * Math.max(0, Math.min(1, (t.backAt - now) / Math.max(1, t.backAt - (t.backFrom ?? t.backAt - 1)))); }
const tripWhere = (t) => (t.phase === 'back' ? 'Walking home' : t.stage >= EXP_STAGES - 1 ? 'Arrived' : 'On the way');
function tripTrack(t) {
  const p = VM_P[t.dest], ic = window.ZHIcons && p ? vmIc(p[2], 20) : (EXP_DEFS[t.dest] || {}).icon || '';
  return `<div class="tt"><i class="ttL"><b></b></i><span class="ttP home">${window.ZHIcons ? vmIc('home', 20) : '🏠'}</span><i class="ttS" data-k="1" style="left:50%"></i><span class="ttP dest">${ic}</span><span class="ttSq">${t.members.slice(0, 4).map((m) => pplFace(m)).join('')}</span></div>`;
}
function ttMove(root, t) {
  const p = tripPos(t) * 100, back = t.phase !== 'out'; root.querySelectorAll('.tt').forEach((e) => { e.classList.toggle('back', back); e.querySelector('.ttSq').style.left = `clamp(46px, ${p}%, calc(100% - 46px))`;   /* never on top of the two signs */ const L = e.querySelector('.ttL b'); L.style.left = back ? p + '%' : 0; L.style.width = (back ? ttAt(t.backPos ?? 1) * 100 - p : p) + '%';
    e.querySelectorAll('.ttS').forEach((s) => s.classList.toggle('done', t.stage >= +s.dataset.k)); e.querySelector('.dest').classList.toggle('done', t.stage >= EXP_STAGES - 1); });
}
function expBar() {
  const t = S.trip; let el = $('expBar'); const tuck = S.expMini && phoneOn();   /* tucked away: the live pill at the top has it alone */
  if (!t || tuck) { if (el) { el.remove(); const h = $('hvHead'); if (h) hvSpot(h); } if (!t && expBarT) { clearInterval(expBarT); expBarT = null; } if (!t) return; }
  if (!tuck) {
    if (!el) { el = document.createElement('div'); el.id = 'expBar'; el.className = 'expBar'; document.body.appendChild(el); el.onclick = () => showExpedition(); }
    const key = t.dest + '|' + t.members.map((m) => m.id).join(',');
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = `${tripTrack(t)}<b class="ebTime"></b>${phoneOn() ? '<button class="ebHide" aria-label="Tuck away"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l6-6 6 6"/></svg></button>' : ''}<div class="ebFx"></div>`;
      const hb = el.querySelector('.ebHide'); if (hb) hb.onclick = (e) => { e.stopPropagation(); S.expMini = true; expBar(); liveUpdate(); }; }
    { const wh = innerWidth + 'x' + innerHeight + (el.offsetHeight ? '' : '-'); if (el.dataset.wh !== wh) { el.dataset.wh = wh; if (phoneOn()) { hvSpot(el); const h = $('hvHead'); if (h) hvSpot(h); } } }
    ttMove(el, t); el.querySelector('.ebTime').textContent = mmss(expTripLeft(t));
    if (t.fx && t.fx.shown !== t.fx.at) { t.fx.shown = t.fx.at; const fx = el.querySelector('.ebFx'); clearTimeout(fx.z); fx.z = setTimeout(() => { fx.innerHTML = ''; }, 2700); fx.innerHTML = `<div class="ebPop ${t.fx.bad ? 'bad' : 'good'}">${window.ZHIcons ? ZHIcons.svg(t.fx.bad ? 'zombie' : 'box', 22) : ''}<span>${t.fx.bad ? 'Trouble' : (t.fx.got || []).map((g) => '+' + g).join(' ')}</span></div>`; }
  }
  if (!expBarT) expBarT = setInterval(expBar, 120);
}
function expTick() {   // called every second: chip on the HUD and the live numbers in the panel
  expBar();
  const t = S.trip, chip = $('tripChip'); if (chip) { chip.style.display = ('none'); if (t) $('tripTime').textContent = (t.phase === 'back' ? '↩ ' : '') + mmss(expTripLeft(t)); }
  if (expOpen && t && $('expTime')) { ttMove($('ib'), t); $('expTime').textContent = mmss(expTripLeft(t)); const st = $('expStage'); if (st) st.textContent = tripWhere(t); }
}
function expPreWhy(ids) {   /* 3D.30: say up front why the squad can't leave, instead of a button that silently does nothing */
  if (expMsg.t && performance.now() - expMsg.at < 5000) return expMsg.t;
  if (S.trip) return 'A squad is already out';
  if (!S.sv.some(expEligible)) return 'Nobody is ready: everyone is hurt, hungry, thirsty or busy';
  if (!ids.length) return 'Tap a survivor to add them to the squad';
  if (S.sv.length - ids.length < EXP_HOME_MIN) return `Keep at least ${EXP_HOME_MIN} survivors at home`;
  return '';
}
function expMsg(t) { expMsg.t = t; expMsg.at = performance.now(); const e = $('expWhy'); if (!e) { say(t); return; } e.textContent = t; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); if ($('sqAll')) { e.classList.remove('good'); setTimeout(sqLine, 5050); } }
/* 3D.362 (owner, 24 Nov, W249 "go next"; the valley map settled in W245 and W247: look C street map, no counts of the dead, few numbers, a
   faction's mood as faces on its card; W270 less reading). Step 1 of 4: Explore opens on a map of the valley in place of the trip list. Every
   place the game knows is a pin where 15-STRONGHOLDS.md 10.10 puts it, coloured by its state (a lead, locked, a stronghold, secured, a season's
   place out of season, a faction town); a tap opens its card (one line of state, what it brings as signs, one button). "Plan a trip ›" opens
   the old planner for that place, which comes back to the map. Not in this step: hiding unscouted places, herds and squads drawn on the map. */
const VM_W = 360, VM_H = 500;
const VM_P = { houses: [122, 360, 'door'], pharmacy: [132, 430, 'medic'], lumberyard: [146, 236, 'tree'], gasstation: [226, 262, 'fuel'], military: [250, 408, 'ammo'], quarrysite: [140, 66, 'pick'],
  clinic: [236, 362, 'medic'], mall: [322, 380, 'shop'], prison: [184, 452, 'fort'], warehouse: [280, 330, 'box'], sh_spring: [96, 292, 'sprout'], sh_summer: [294, 460, 'fire'], sh_autumn: [64, 122, 'party'], sh_winter: [318, 124, 'snow'],
  raid_toll: [268, 170, 'crown', 'toll'], raid_foundry: [74, 428, 'factory', 'foundry'], raid_quar: [318, 276, 'flag', 'quar'], raid_helix: [186, 104, 'research', 'helix'], raid_hollow: [116, 166, 'candle', 'hollow'], raid_green: [60, 250, 'leaf', 'green'] };
const VM_SHORT = { houses: 'Elm Row', pharmacy: 'Pharmacy', lumberyard: 'Lumber Yard', gasstation: 'Gas Station', military: 'Army post', quarrysite: 'Quarry', clinic: 'Clinic', mall: 'Mall', prison: 'Prison', warehouse: 'Warehouses',
  sh_spring: 'Greenhouse', sh_summer: 'Refinery', sh_autumn: 'Harvest Fair', sh_winter: 'Depot', raid_toll: 'Toll Kings', raid_foundry: 'Foundry', raid_quar: 'Bravo', raid_helix: 'Helix lab', raid_hollow: 'The Hollow', raid_green: 'Greenwater' };
const VM_MOODS = [['angry', 'Enemy'], ['sad', 'Wary'], ['', 'Neutral'], ['happy', 'Friend'], ['allies', 'Ally']];
/* 27 Dec playtest: the map said Friendly where Messages said Neutral, and Hostile about a beaten faction. Both now say what facStand says (what they do to you), with Wary for a cool neutral */
const vmMood = (k) => { const F = fac(k), st = facStand(k); return F.ally ? 4 : st === 'friend' ? 3 : st === 'enemy' ? 0 : F.att > -10 ? 2 : 1; };
const facWord = (k) => { const st = facStand(k); return st && st !== 'beaten' ? VM_MOODS[vmMood(k)][1] : FAC_ST[st]; };
let vmCard = null;
/* 3D.363 (W245: "Yes on hide places"; step 2 of 4): a place stays off the map until the town knows it: a lead pointed there (it stays known after
   the lead goes) or a squad went there; a faction town once met. The unknown part of the valley is fogged, the clear area round the Haven
   growing with every place known. Towns from before this build know every place they could already go to. */
function vmKnown() { if (!S.known) { S.known = {}; if ((S.day || 1) > 1 || S.lastTrip) for (const id of Object.keys(VM_P)) if (EXP_DEFS[id] && !VM_P[id][3] && !EXP_DEFS[id].lock()) S.known[id] = 1; } return S.known; }
function vmKnow(id) { if (id && EXP_DEFS[id]) vmKnown()[id] = 1; }
function vmState(id) {   /* what the pin shows: st (colour), tag (a word or two under it) */
  const d = EXP_DEFS[id], fk = VM_P[id][3], lead = (S.leads || []).find((l) => l.dest === id);
  if (fk) { const F = (S.fac || {})[fk]; if (!F || !F.met) return null; if (facStand(fk) === 'beaten') return { st: 'off', tag: 'Beaten', fk }; const m = vmMood(fk); return { st: ['rival', 'wary', 'neutral', 'friend', 'friend'][m], tag: VM_MOODS[m][1], mood: m, fk }; }
  if (!vmKnown()[id] && !lead) return null;   /* 3D.363: not scouted yet */
  if (shSecured(id)) return { st: 'outpost', tag: 'Secured' };
  const lk = d.lock(); if (lk) { const lv = /level (\d+)/i.exec(lk); return id.startsWith('sh_') ? { st: 'off', tag: id.slice(3, 4).toUpperCase() + id.slice(4) } : { st: 'locked', tag: lv ? 'Level ' + lv[1] : (lk.replace(/^Needs (the )?/i, '').length <= 12 ? lk.replace(/^Needs (the )?/i, '') : 'Locked'), why: lk }; }
  if (lead) return { st: 'lead', tag: 'Lead', lead };
  if (d.stronghold) return { st: 'sealed' };
  return { st: 'search' };
}
function vmMapSvg(nKnown, near = []) {
  const W = VM_W, H = VM_H, sm = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
  const curve = (pts) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; d += ` Q${a[0]} ${a[1]} ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`; } const l = pts[pts.length - 1]; return d + ` T${l[0]} ${l[1]}`; };
  const river = [[26, -5], [40, 70], [44, 130], [34, 200], [40, 262], [50, 330], [36, 400], [32, 450], [40, 505]];
  const roads = [{ p: [[180, 318], [204, 290], [226, 262], [244, 222], [268, 170], [290, 110], [314, 42]], w: 7, hw: 1 }, { p: [[180, 318], [210, 340], [236, 362], [250, 408], [276, 428], [302, 440]], w: 4 }, { p: [[180, 318], [182, 390], [184, 452]], w: 4 },
    { p: [[180, 318], [146, 236], [116, 166], [84, 140], [64, 122]], w: 4 }, { p: [[146, 236], [168, 170], [186, 104]], w: 3 }, { p: [[186, 104], [140, 66], [100, 50], [76, 40]], w: 2.5, dash: 1 }, { p: [[180, 318], [120, 284], [60, 250]], w: 4 },
    { p: [[60, 250], [62, 340], [74, 428]], w: 3 }, { p: [[180, 318], [230, 322], [280, 330], [318, 276]], w: 4 }, { p: [[318, 276], [322, 200], [318, 124]], w: 3 }, { p: [[182, 390], [150, 376], [122, 360]], w: 2.5 }, { p: [[280, 330], [322, 380]], w: 2.5 }];
  let r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const blob = (cx, cy, rx, ry, n = 9, j = .22) => { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + (rnd() - .5) * j * 2; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1); } return d + 'Z'; };
  let o = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="display:block"><defs><filter id="vmBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    <pattern id="vmHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f7e3df"/><path d="M0 0 V7" stroke="#efc9c2" stroke-width="2.4"/></pattern></defs><rect width="${W}" height="${H}" fill="#f1efe9"/>`;
  for (const [x, y, rx, ry, a] of [[86, 44, 80, 46, .16], [150, 64, 50, 28, .12], [42, 100, 40, 26, .12], [300, 150, 40, 70, .07], [250, 120, 30, 22, .06]]) o += `<ellipse cx="${x + 8}" cy="${y + 10}" rx="${rx}" ry="${ry}" fill="rgba(60,70,40,${a})" filter="url(#vmBlur)"/><ellipse cx="${x - 6}" cy="${y - 8}" rx="${rx * .7}" ry="${ry * .6}" fill="rgba(255,255,255,${a * 1.6})" filter="url(#vmBlur)"/>`;
  o += `<path d="${blob(96, 52, 86, 44, 12, .12)}" fill="#cfe5c0"/>`;
  for (const [x, y, rx, ry] of [[146, 216, 30, 22], [216, 206, 22, 16], [100, 376, 22, 15], [232, 146, 20, 13], [292, 380, 18, 12], [160, 140, 16, 11], [120, 470, 26, 14], [300, 90, 18, 26]]) o += `<path d="${blob(x, y, rx, ry)}" fill="#bfe0ad"/>`;
  o += `<path d="${blob(80, 106, 32, 20, 8, .1)}" fill="#e3eecb"/>`; for (let a = 0; a < 4; a++) for (let c = 0; c < 6; c++) o += `<circle cx="${60 + c * 6}" cy="${96 + a * 6}" r="1.6" fill="#a6cf8f"/>`;
  o += `<rect x="344" y="0" width="16" height="${H}" fill="url(#vmHatch)"/><path d="${curve(river)}" fill="none" stroke="#9fd0f5" stroke-width="11" stroke-linecap="round"/><ellipse cx="34" cy="490" rx="26" ry="12" fill="#9fd0f5"/><ellipse cx="84" cy="240" rx="9" ry="6" fill="#9fd0f5"/>`;
  for (const [x, y, w, h, kind] of [[180, 318, 52, 44], [60, 250, 30, 24], [74, 428, 34, 22, 'ind'], [268, 170, 28, 22], [318, 276, 24, 30, 'ind'], [186, 104, 30, 18, 'ind'], [116, 166, 30, 22], [314, 42, 58, 34], [226, 262, 14, 10], [280, 330, 34, 22, 'ind'], [128, 372, 30, 20], [236, 362, 22, 16], [184, 452, 30, 22, 'ind'], [250, 408, 18, 12], [322, 380, 20, 14, 'ind']]) {
    const ind = kind === 'ind'; o += `<path d="${blob(x, y, w / 2 + 6, h / 2 + 6, 8, .12)}" fill="${ind ? '#e6e3ee' : '#ebe7e0'}"/>`;
    for (let i = 0, n = Math.round(w * h / (ind ? 110 : 60)); i < n; i++) { const bx = x + (rnd() - .5) * w, by = y + (rnd() - .5) * h, bw = ind ? 6 + rnd() * 8 : 3 + rnd() * 4, bh = ind ? 4 + rnd() * 6 : 3 + rnd() * 3; o += `<rect x="${(bx - bw / 2).toFixed(1)}" y="${(by - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${ind ? '#dcd8e6' : '#e0dbd2'}" stroke="#d2ccc1" stroke-width=".4"/>`; }
    for (let i = -1; i <= 1; i++) o += `<path d="M${x - w / 2} ${y + i * h / 3} H${x + w / 2} M${x + i * w / 3} ${y - h / 2} V${y + h / 2}" stroke="#fff" stroke-width="1.6"/>`;
  }
  for (const rd of roads) { const d = sm(rd.p); if (rd.dash) { o += `<path d="${d}" fill="none" stroke="#a7a29a" stroke-width="1.4" stroke-dasharray="2 3"/>`; continue; } o += `<path d="${d}" fill="none" stroke="${rd.hw ? '#f0b44c' : '#d4d0c8'}" stroke-width="${rd.w + 2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${rd.hw ? '#fde293' : '#fff'}" stroke-width="${rd.w}" stroke-linecap="round" stroke-linejoin="round"/>`; }
  o += `<g transform="translate(296 216)"><rect x="-7" y="-6" width="14" height="12" rx="3" fill="#fff" stroke="#9aa0a6"/><text y="3.5" font-size="8.5" font-weight="800" text-anchor="middle" fill="#3c4043" font-family="Manrope,sans-serif">9</text></g><path d="M344 0 V${H}" stroke="#d93025" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  const lab = (x, y, t, c = '#80868b', rot = 0, sz = 8) => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" font-size="${sz}" letter-spacing="1.6" fill="${c}" font-family="Manrope,sans-serif" font-weight="800" text-anchor="middle" style="paint-order:stroke" stroke="#f1efe9" stroke-width="2.5">${t}</text>`;
  o += lab(146, 22, 'PINE HILLS') + lab(22, 340, 'MILL RIVER', '#5d9bd0', -86) + lab(352, 330, 'CORDON ZONE', '#c5221f', 90, 7) + lab(130, 494, 'SOUTH VALLEY') + lab(250, 132, 'NORTH WOODS', '#7a9a5e', 0, 6.5);
  o += `<g transform="translate(18 18)"><circle r="10" fill="#fff" stroke="#dadce0"/><path d="M0 -7 L3 1 L0 -1 L-3 1 Z" fill="#d93025"/><text y="8" font-size="6" text-anchor="middle" fill="#5f6368" font-family="Manrope,sans-serif" font-weight="800">N</text></g>`;
  if (nKnown !== undefined && nKnown < 10) {   /* 3D.363: fog over what nobody has scouted, clearing as places become known */
    const r = Math.min(95, 30 + nKnown * 7);
    o += `<defs><radialGradient id="vmFog" cx="${180 / W * 100}%" cy="${318 / H * 100}%" r="${r}%"><stop offset="55%" stop-color="#e8e6e1" stop-opacity="0"/><stop offset="85%" stop-color="#e8e6e1" stop-opacity=".95"/><stop offset="100%" stop-color="#e8e6e1" stop-opacity="1"/></radialGradient>
      <pattern id="vmFogDots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="rgba(0,0,0,.07)"/></pattern><mask id="vmFogMask"><rect width="${W}" height="${H}" fill="url(#vmFog)"/></mask></defs>
      <rect width="${W}" height="${H}" fill="url(#vmFog)"/><rect width="${W}" height="${H}" fill="url(#vmFogDots)" mask="url(#vmFogMask)"/>`;
    for (const [x, y, rot] of [[90, 70, -4], [270, 72, 4], [290, 470, 0]]) if (!near.some(([px, py]) => Math.abs(px - x) < 60 && Math.abs(py - y) < 36)) o += lab(x, y, 'NO DATA', '#9aa0a6', rot, 8);   /* never over a known place */
  }
  return o + '</svg>';
}
/* the five mood faces exactly as the owner approved them (W247: set A, Allies = sample 4, two faces together; tools/qa/mood_icons_mock.html, phone_b_mock.js) */
const VM_FACES = (() => { const I = '#2a1d16', st = (f) => `fill="${f}" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"`, f = (c, x) => `<circle cx="24" cy="24" r="19" ${st(c)}/>${x}`;
  return [f('#ff6b4a', `<path d="M12 15 L21 19 M36 15 L27 19" stroke="${I}" stroke-width="3.2" stroke-linecap="round"/><circle cx="18" cy="24" r="2.6" fill="${I}"/><circle cx="30" cy="24" r="2.6" fill="${I}"/><path d="M15 35 Q24 27 33 35" fill="none" stroke="${I}" stroke-width="3.2" stroke-linecap="round"/>`),
    f('#f0a24a', `<path d="M27 15 L35 13" stroke="${I}" stroke-width="2.8" stroke-linecap="round"/><path d="M13 22 H21 M27 22 H35" stroke="${I}" stroke-width="2.8" stroke-linecap="round"/><circle cx="20" cy="24.5" r="2.2" fill="${I}"/><circle cx="34" cy="24.5" r="2.2" fill="${I}"/><path d="M16 33 q4 -3 8 0 t8 0" fill="none" stroke="${I}" stroke-width="2.8" stroke-linecap="round"/>`),
    f('#e8d27a', `<circle cx="18" cy="22" r="2.6" fill="${I}"/><circle cx="30" cy="22" r="2.6" fill="${I}"/><path d="M17 32 H31" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`),
    f('#6fb7ff', `<path d="M13 23 q4 -5 8 0 M27 23 q4 -5 8 0" fill="none" stroke="${I}" stroke-width="2.8" stroke-linecap="round"/><path d="M15 29 Q24 38 33 29" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`),
    `<circle cx="17" cy="27" r="13" ${st('#6fb7ff')}/><circle cx="32" cy="23" r="13" ${st('#3cc6b0')}/><circle cx="13" cy="26" r="1.9" fill="${I}"/><circle cx="20" cy="26" r="1.9" fill="${I}"/><path d="M12 31 Q16.5 35 21 31" fill="none" stroke="${I}" stroke-width="2.2" stroke-linecap="round"/><circle cx="28" cy="21" r="1.9" fill="${I}"/><circle cx="35" cy="21" r="1.9" fill="${I}"/><path d="M27 26 Q31.5 30 36 26" fill="none" stroke="${I}" stroke-width="2.2" stroke-linecap="round"/>`]; })();
const vmFace = (k, z) => `<svg class="vmFace" viewBox="0 0 48 48" width="${z}" height="${z}" aria-hidden="true">${VM_FACES[k]}</svg>`;
const vmIc = (n, z) => (window.ZHIcons ? ZHIcons.svg(n, z) : '');
/* 3D.364 (W247 step 3; owner, 25 Nov: "more on to step 3 next"): what is moving in the valley. The squad out on a trip walks the map from the
   Haven to its place and back (a dashed line, a dot with the boot sign and how many go); a tap on it opens the trip. The next boss night's horde
   comes down Route 9, nearer each day, with a word for when ("Horde · 2 days", "Horde · tomorrow", "Horde tonight"). Few numbers, no counts. */
function vmHerdClear() {   /* the horde's sign moves to the nearest spot where it covers no place, name or word */
  const h = $('ib').querySelector('.vmHerd'), m = $('ib').querySelector('.vmMap'); if (!h || !m) return; const M = m.getBoundingClientRect(), box = (e) => e.getBoundingClientRect();
  const P = [...h.children].map(box), O = [...m.querySelectorAll('.vmPin > *, .vmBadge, .vmSquad > *')].map(box); let best = null;
  for (let dx = -96; dx <= 96; dx += 8) for (let dy = -96; dy <= 96; dy += 8) { let hit = 0;
    for (const a of P) { const l = a.left + dx - 2, r = a.right + dx + 2, t = a.top + dy - 2, b = a.bottom + dy + 2; if (l < M.left + 4 || r > M.right - 4 || t < M.top + 4 || b > M.bottom - 4) hit += 1e4; for (const o of O) hit += Math.max(0, Math.min(r, o.right) - Math.max(l, o.left)) * Math.max(0, Math.min(b, o.bottom) - Math.max(t, o.top)); }
    const c = hit * 10 + Math.hypot(dx, dy); if (!best || c < best[0]) best = [c, dx, dy]; }
  h.style.marginLeft = best[1] + 'px'; h.style.marginTop = best[2] + 'px';
}
function vmMoving() {
  const W = VM_W, H = VM_H, pct = (x, y) => `left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%`, lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  let svg = '', html = '';
  const t = S.trip, P = t && VM_P[t.dest];
  if (t && P) { const now = expNow(), home = [180, 318], to = [P[0], P[1]];
    const f = t.phase === 'back' ? tripPos(t, now) : Math.max(.05, tripPos(t, now));
    const at = lerp(home, to, f);
    svg += `<path d="M${home[0]} ${home[1]} L${to[0]} ${to[1]}" stroke="#2b7de9" stroke-width="2.4" stroke-dasharray="5 4" fill="none" stroke-linecap="round" opacity=".85"/>`;
    html += `<button class="vmSquad" id="vmSquad" style="${pct(at[0], at[1])}" aria-label="The squad"><span class="vmDot sq">${vmIc('boot', 16)}<em class="vmN">${t.members.length}</em></span><span class="vmTag t_squad">${t.phase === 'back' ? 'Coming home' : 'Squad'}</span></button>`; }
  const dl = S.nextBoss != null ? S.nextBoss - S.day : 99;
  if (dl >= 0 && dl <= 2 && !S.bossOn) { const path = [[290, 110], [268, 170], [244, 222], [214, 280]], at = path[3 - dl] || path[1], nxt = path[Math.min(3, 4 - dl)] || [200, 300];
    svg += `<defs><marker id="vmArr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#ff7a59"/></marker></defs><path d="M${at[0]} ${at[1]} L${(at[0] + nxt[0]) / 2} ${(at[1] + nxt[1]) / 2}" stroke="#ff7a59" stroke-width="2.4" stroke-dasharray="4 3" fill="none" marker-end="url(#vmArr)"/>`;
    const pin = Object.keys(VM_P).find((k) => EXP_DEFS[k] && Math.hypot(VM_P[k][0] - at[0], VM_P[k][1] - at[1]) < 46 && vmState(k)), hx = pin ? VM_P[pin][0] : at[0] + 18, hy = pin ? VM_P[pin][1] - 50 : at[1] + 12;   /* over a place, the horde stands above its pin, not on its name */
    html += `<div class="vmHerd" style="${pct(hx, hy)}">${vmIc('zombie', 18)}${vmIc('zombie', 15)}${vmIc('zombie', 18)}<span class="vmTag t_rival">${dl === 0 ? 'Horde tonight' : dl === 1 ? 'Horde · tomorrow' : 'Horde · 2 days'}</span></div>`; }
  return { svg: svg ? `<svg class="vmOver" viewBox="0 0 ${W} ${H}" width="100%" height="100%">${svg}</svg>` : '', html };
}
function facActs(k) {   /* 3D.629: what you can do with a faction besides a raid; these rows were in Town › Defense */
  const F = fac(k), row = (t, id, label, can) => `<div class="vmAct"><span>${t}</span><button class="act${can ? ' go' : ''}" id="${id}" ${can ? '' : 'disabled'}>${label}</button></div>`; let h = '';
  if (k === 'quar' && (F.inf || 0) >= 20) h += row(`Infection ${Math.round(F.inf)}%`, 'quarClean', 'Clean up · 💊 3', (S.meds || 0) >= 3);
  if (k === 'green' && pickleOk()) h += row(`Pickles · you have ${Math.floor(S.pickles || 0)}`, 'pkBuy', pickleLeft() > 0 ? `A jar · ${PICKLE_COST.mat} parts` : fwBare() ? 'Cellar emptied' : 'None left today', pickleLeft() > 0 && canPay(PICKLE_COST));
  if (k === 'foundry' && steelOk()) h += row('Foundry gear', 'stBuy', steelWait() ? `In ${steelWait()} day${steelWait() === 1 ? '' : 's'}` : `${steelPrice()} scrap`, !steelWait() && canPay({ mat: steelPrice() }));
  return h;
}
function showValley() {
  expOpen = true; const RING = { friend: '#6fb7ff', neutral: '#e8d27a', wary: '#f0a24a', rival: '#ff7a59', sealed: '#c0392b', outpost: '#4fd1c5', off: '#8a8f94', locked: '#8a8f94', lead: '#f2c94c', search: '#ffffff' };
  const BADGE = { sealed: 'skull', outpost: 'shield', locked: 'lock', off: 'clock', lead: 'search' }, pct = (x, y) => `left:${(x / VM_W * 100).toFixed(2)}%;top:${(y / VM_H * 100).toFixed(2)}%`;
  let pins = `<div class="vmPin home" style="${pct(180, 318)};--r:#fff;--s:calc(40 * 100cqw / 360)"><span class="vmDot">${vmIc('home', 28)}</span><span class="vmName">The Haven</span></div>`;
  const shown = {};
  for (const [id, p] of Object.entries(VM_P)) { if (!EXP_DEFS[id]) continue; const s = vmState(id); if (!s) continue; shown[id] = s;
    const big = s.st !== 'search', sz = big ? 32 : 28, dim = ['off', 'locked'].includes(s.st), badge = s.mood !== undefined ? '' : BADGE[s.st], face = s.mood !== undefined && s.mood !== 2 ? `<em class="vmBadge face">${vmFace(s.mood, 20)}</em>` : '';
    pins += `<button class="vmPin${dim ? ' dim' : ''}${vmCard === id ? ' sel' : ''}" data-vm="${id}" style="${pct(p[0], p[1])};--r:${RING[s.st]};--s:calc(${sz} * 100cqw / 360)" aria-label="${esc(VM_SHORT[id])}"><span class="vmDot">${vmIc(p[2], Math.round(sz * .72))}${badge ? `<em class="vmBadge">${vmIc(badge, 14)}</em>` : face}</span><span class="vmName">${VM_SHORT[id]}</span>${s.tag ? `<span class="vmTag t_${s.st}">${s.tag}</span>` : ''}</button>`; }
  let card = '';
  if (vmCard && shown[vmCard]) { const id = vmCard, s = shown[id], d = EXP_DEFS[id], P = VM_P[id];
    const name = P[3] ? FACTIONS[P[3]].name : d.name, loot = Object.keys(d.loot || {}).map((k) => `<span class="vmRes">${RES_ICON[k] || ''}</span>`).join('');
    const line = P[3] ? (s.tag === 'Beaten' && !(fac(P[3]).flock || []).length ? `Beaten · back on day ${fac(P[3]).goneUntil}` : fac(P[3]).ally ? 'Ally' : (fac(P[3]).flock || []).length ? `They have ${hwNames(fac(P[3]).flock)}` : fac(P[3]).took ? `They have your ${fdNm(fac(P[3]).took)}` : 'Faction town') : s.st === 'lead' ? `Lead · ${EXP_RISK[s.lead.risk].label.toLowerCase()} risk${shProgOf(id) ? ` · ☠ ${shProgOf(id).k} of ${shProgOf(id).n}` : ''}` : s.st === 'locked' ? esc(s.why) : s.st === 'off' ? `${s.tag} only` : s.st === 'outpost' ? 'Secured' : d.stronghold ? (shProgOf(id) ? `No lead yet · ☠ ${shProgOf(id).k} of ${shProgOf(id).n}` : 'Stronghold · no lead yet') : 'No lead yet';
    const go = P[3] ? (expLocked(id) ? '' : `<button class="act go" id="vmGo">Plan a raid ›</button>`) : s.st === 'lead' ? `<button class="act go" id="vmGo">Plan a trip ›</button>` : '';
    const hold = !go ? '' : S.sh && !S.sh.practice ? 'A squad is inside a stronghold. The next one can go when it is home.' : S.trip ? 'A squad is out. The next one can go when it is home.' : d.stronghold && (S.shTryDay || {})[id] === S.day ? 'Beaten back today. Try again tomorrow.' : '';   /* 27 Dec (playtest): the button led to the squad that was out, or to a refusal */
    card = `<div class="vmCard"><div class="vmCH"><span class="vmDot" style="--r:${RING[s.st]};--s:40px">${vmIc(P[2], 28)}</span><div class="vmCT"><b>${esc(name)}</b><small>${line}</small></div><button class="vmX" id="vmX" aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`
      + (s.mood !== undefined ? `<div class="vmMood">${VM_MOODS.map(([i, w], k) => `<span class="${k === s.mood ? 'on' : ''}"><em>${vmFace(k, k === s.mood ? 36 : 28)}</em><small>${w}</small></span>`).join('')}</div>` : '')
      + (loot && !P[3] ? `<div class="vmBrings"><span>Brings</span>${loot}</div>` : '') + (P[3] ? facActs(P[3]) : '') + (hold ? `<div class="sm vmHold">${hold}</div>` : go ? `<div class="vmBtns">${go}</div>` : '') + '</div>'; }
  const nL = (S.leads || []).length;
  const mv = vmMoving();
  $('ib').innerHTML = `<div class="vmWrap"><div class="vmMap">${vmMapSvg(Object.keys(shown).length, Object.keys(shown).map((k) => VM_P[k]))}${mv.svg}<div class="vmPins">${pins}${mv.html}</div>${nL || card ? '' : '<div class="vmNoLead">No searches yet. Most days bring one.</div>'}</div>${card ? `<div class="vmDock">${card}</div>` : ''}`
    + `<div class="vmChips"><button class="vmChip" id="vmLeads">${vmIc('search', 18)}${nL ? `${nL} lead${nL > 1 ? 's' : ''}` : 'No leads yet'}</button>${S.trip ? `<button class="vmChip" id="vmTrip">${vmIc('boot', 18)}Squad out</button>` : S.lastTrip ? `<button class="vmChip" id="vmLast">${vmIc('boot', 18)}Last trip</button>` : ''}</div></div>`;
  showPanel('Explore'); vmHerdClear(); vmSee();
  $('ib').querySelectorAll('[data-vm]').forEach((b) => { b.onclick = () => { vmCard = vmCard === b.dataset.vm ? null : b.dataset.vm; showValley(); }; });
  for (const [id, fn] of [['quarClean', () => quarClean()], ['pkBuy', () => buyPickles()], ['stBuy', () => buySteel()]]) { const b = $(id); if (b) b.onclick = () => { fn(); showValley(); }; }
  { const x = $('vmX'); if (x) x.onclick = () => { vmCard = null; showValley(); }; }
  { const l = $('vmLeads'); if (l && !nL) l.onclick = () => say('No leads yet. New places to search come in the morning and the afternoon, by scouts and the radio.', true); if (l && nL) l.onclick = () => { const ids = (S.leads || []).map((q) => q.dest).filter((q) => VM_P[q]), i = ids.indexOf(vmCard); vmCard = ids[(i + 1) % ids.length] || null; showValley(); }; }
  for (const id of ['vmSquad', 'vmTrip']) { const b = $(id); if (b) b.onclick = () => { expSel.tripView = true; showExpedition(); }; }
  { const l = $('vmLast'); if (l) l.onclick = () => say(`Last trip: ${EXP_DEFS[S.lastTrip.dest].name}${S.lastTrip.lost.length ? ' · lost ' + S.lastTrip.lost.join(', ') : ''}`, true); }
  { const g = $('vmGo'); if (g) g.onclick = () => { const id = vmCard, P = VM_P[id]; if (P[3]) expSel.force = id; else { const ld = (S.leads || []).find((l) => l.dest === id); expSel.lead = ld ? ld.id : null; } expSel.plan = true; expSel.ids = null; expMsg.t = ''; showExpedition(); }; }
}
function vmSee() {   /* the card stays at the foot of the sheet however tall the map is (a laptop's sheet shows part of it); the tapped place moves up from behind it */
  const ib = $('ib'), c = ib.querySelector('.vmCard'), p = ib.querySelector('.vmPin.sel'); if (!c || !p) return; const d = p.getBoundingClientRect().bottom + 10 - c.getBoundingClientRect().top; if (d > 0) ib.scrollTop += d;
  const up = ib.getBoundingClientRect().top + 4 - c.getBoundingClientRect().top; if (up > 0) ib.scrollTop -= up;   /* a phone on its side: the card fills the sheet; its name and X stay in view */
}
function showExplore() { expSel.plan = false; expSel.force = expSel.lead = null; expSel.tripView = false; showExpedition(); }   /* the Explore button and the trip chip: the map first */
const expGoHrs = () => mmss(EXP_HOURS[expSel.risk] * (1 + EXP_HOME) * (expSel.veh && vehReady(expSel.veh) ? VEH[expSel.veh].speed : 1) * EXP_HMS);   /* 27 Dec (playtest): the button said 3 h and the trip's clock started at 2h 36m */   /* there and back, in the vehicle picked */
function showExpedition() {
  endBuildMode(true); closeP(); expOpen = true; $('it').textContent = 'Explore'; const t = S.trip; let cold = '';
  if (phoneOn() && !(t && expSel.tripView) && !expSel.plan && !expSel.force) { if (!t) expSel.tripView = false; return showValley(); }   /* 3D.364: the map comes first even with a squad out; a tap on the squad opens the trip */
  if (t) {
    const d = EXP_DEFS[t.dest];
    const E = t.enc && encDef(t.enc, t), has = Object.entries(t.loot).filter(([, v]) => v).map(([k, v]) => `<span>${RES_ICON[k] || k} ${v}</span>`).concat(pzRest(t).map((id) => `<span>${esc(ITEMS[id].name)}</span>`)).join('');
    $('ib').innerHTML = `<div class="tpHd"><b>${d.icon} ${d.name}</b><span><span id="expStage">${tripWhere(t)}</span> · <b id="expTime">${mmss(expTripLeft(t))}</b></span></div>${tripTrack(t)}`
      + (pzSeen(t) ? `<div class="pzRow${t.prize.won ? ' won' : ''}">${pzPic(t.prize)}<span class="pzTx"><b>${esc(pzName(t.prize))}</b><small>${t.prize.won ? (t.prize.k !== 'person' ? 'They have it' : t.prize.full ? 'No room at home: they went on' : 'Walking with the squad') : t.prize.gone || t.phase === 'back' ? 'Left behind' : 'At the last stop'}</small></span></div>` : '') + tpFaces(t) + (has ? `<div class="tpLoot">${has}</div>` : '')
      + (E ? `<div class="card encCard"><b>${E.title}</b><div class="sm">${E.text}</div>${encButtons(t).map((b, i) => `<button class="act" data-enc="${i}" style="width:100%;margin:4px 0 0">${b.label}</button>`).join('')}</div>` : '')
      + `<details class="tpLog"><summary>What happened</summary><small>${t.log.map(esc).join('<br>')}</small></details>`
      + (t.phase === 'out' ? '<button class="act danger" id="expRecall">Call them home</button><div class="sm">They keep what they have found so far.</div>' : '');
    ttMove($('ib'), t); const rb = $('expRecall'); if (rb) rb.onclick = () => { if (expRecall()) showExpedition(); };
    $('ib').querySelectorAll('[data-enc]').forEach((b) => { const en = t.enc; b.onclick = () => encChoose(en, +b.dataset.enc); });
  } else {
    /* 27 Dec (playtest): a picked place that is shut, or whose lead ran out, says so; the squad was sent to the Abandoned Houses, or to another lead, without a word */
    leadsTidy(); const pick = expSel.force ? { dest: expSel.force } : (S.leads || []).find((l) => l.id === expSel.lead), shut = pick ? (EXP_DEFS[pick.dest] ? expLocked(pick.dest) : 'Closed') : '', gone = !pick && (expSel.plan || !!expSel.lead);
    if (shut || gone) { cold = shut || 'That lead has gone cold.'; expSel.coldAt = performance.now(); expSel.force = expSel.lead = null; expSel.plan = false; if (phoneOn()) { showValley(); say(cold, false, 3500); return; } }   /* said once the panel is up: showPanel clears the line */
    if (expSel.force) { expSel.dest = expSel.force; expSel.risk = 'high'; }   /* 3D.114 a raid picked from the Factions card */
    else {   /* V3D.18: you can only go where a lead points */
      const L = (S.leads || []).filter((l) => EXP_DEFS[l.dest] && !expLocked(l.dest));
      if (!L.length) { $('ib').innerHTML = `<div class="card leadNone"><div class="lnIc">${window.ZHIcons ? ZHIcons.svg('radio', 44) : '📻'}</div><div><b>No leads right now</b><div class="sm">Scouts and the radio bring new places to search in the morning and the afternoon. Each lead lasts about 10 hours.</div></div></div>${S.lastTrip ? `<div class="sm">Last trip: ${EXP_DEFS[S.lastTrip.dest].name}${S.lastTrip.lost.length ? ' · lost ' + S.lastTrip.lost.join(', ') : ''}</div>` : ''}`; showPanel(); if (cold) say(cold, false, 3500); return; }
      if (!L.some((l) => l.id === expSel.lead)) expSel.lead = L[0].id; const ld = L.find((l) => l.id === expSel.lead); expSel.dest = ld.dest; expSel.risk = ld.risk;
    }
    const d = EXP_DEFS[expSel.dest]; if (!d.risks.includes(expSel.risk)) expSel.risk = d.risks[0];
    let ids = (expSel.ids || []).filter((id) => S.sv.some((q) => q.id === id && expEligible(q))); if (!ids.length && !(phoneOn() && expSel.ids && !(expSel.ids || []).length)) ids = phoneOn() ? sqPick(expSel.dest) : expAutoSquad().map((q) => q.id); ids = ids.slice(0, expMax());   /* 24 Dec bug hunt: a raid's squad of 8 stayed picked for a trip of 4 */ expSel.ids = ids;
    const members = ids.map((id) => S.sv.find((q) => q.id === id)).filter(Boolean), pv = expPreview(expSel.dest, expSel.risk, members), rk = EXP_RISK[expSel.risk];
    const ready = S.sv.filter(expEligible);
    const where = (`<div class="sm">Leads</div><div class="lst">${(S.leads || []).map((l) => { const v = EXP_DEFS[l.dest], on = l.id === expSel.lead; return `<div class="card" data-lead="${l.id}" style="${on ? 'border-color:var(--gold)' : ''}"><span style="font-size:28px">${v.icon}</span><div class="sp"><b>${v.name}</b> <span class="sm">${EXP_RISK[l.risk].label} risk · ${expHrs(l.risk)} trip</span><div class="sm">${l.prize && l.prize.again ? 'Still there: ' + esc(pzName(l.prize)) : esc(l.text)} · gone in ${Math.max(1, Math.round(l.untilH - nowH()))} h</div></div>${on ? '<b>✔</b>' : ''}</div>`; }).join('')}</div>`);
    const lootTxt = d.raid ? `up to ${CAMP_CARRY * (members.length || expMax())}` : Object.entries(d.loot || {}).map(([r, [a0, a1]]) => { const m = SH_DEFS[expSel.dest] ? shLootX(expSel.dest, members) : EXP_STAGES * pv.mult; return `${(RES_ICON[r] || RES_NAME[r] || r)} ${Math.round(a0 * m)}–${Math.round(a1 * m)}`; }).join('  ');   /* 27 Dec playtest: a stronghold promised a high-risk trip's loot (48 to 72 medicine) and paid 9; a camp gives what the squad carries out */   /* 3D.41: a rough total for the whole trip */
    const pl = expSel.force ? null : (S.leads || []).find((l) => l.id === expSel.lead), prz = pl && pl.dest === expSel.dest && pl.prize && pl.prize.again ? pl.prize : null;   /* 25 Dec (owner: "Don't put prize on the map"): the squad finds out when they stand in front of it; one they saw and left is known */
    if (phoneOn()) { $('it').textContent = 'Squad'; $('ib').innerHTML = sqHtml(d, expSel.dest, ids, members, pv, lootTxt, prz); sqWire(expSel.dest, ids); }
    else $('ib').innerHTML = (`<div class="card expTop">${prz ? pzRow(prz, 'big') : ''}<div class="etRow"><span class="etN"><b>${ids.length}/${expMax()}</b><small>squad</small></span><button class="act go" id="expGo">${(SH_DEFS[expSel.dest]) ? 'Enter the stronghold' : `Send squad · ${expGoHrs()}`}</button></div>${vehCard()}${EXP_DEFS[expSel.dest].raid ? `<div class="etLine sm">Their camp: pick which buildings to bring down and what to loot. Gear, ammo and the leader are in the middle. Get out through the gate with what you took.</div>` : ''}${(SH_DEFS[expSel.dest]) ? (() => { const pw = shPower(members), pf = shPower(members, true), rc = shRecNow(expSel.dest); return `<div class="etLine"><span class="etK">Power</span> <b style="color:${pw >= rc ? 'var(--good)' : pw >= rc * .85 ? '#c98a1e' : 'var(--bad)'}">${pw}</b> / ${rc} recommended${pf > pw ? ` <small>(${pf} at full health)</small>` : ''} · you watch the fight and give the calls</div>` + shVisitLine(expSel.dest) + shCardLine(expSel.dest); })() : ''}<div class="etLine"><span class="etK">Cost</span> 🥕${pv.need} 💧${pv.need}${pv.short ? ' <span style="color:var(--bad)">(short: riskier)</span>' : ''}</div><div class="etLine"><span class="etK">${prz ? 'Also' : 'Loot'}</span> ${lootTxt || '×' + pv.mult.toFixed(1)}</div>${(SH_DEFS[expSel.dest]) ? '' : tripCheck(expSel.dest, expSel.risk, members, pv)}${ready.length ? '' : '<div class="sm">Nobody is healthy and free right now.</div>'}<div id="expWhy" class="expWhy">${expPreWhy(ids)}</div></div>`
      + where + `<div class="sm">Squad (1–${expMax()}, ${EXP_HOME_MIN} stay home)</div>${pfBar()}<div class="lst">${pfList(S.sv.slice()).map((q) => { const on = ids.includes(q.id), ok = expEligible(q); return `<div class="card" data-s="${q.id}" style="${on ? 'border-color:var(--good)' : ''}${ok || on ? '' : ';opacity:.45'}">${portrait(q)}<div class="sp">${esc(q.name)} ${traitIcon(q)} <span class="sm">${q.job} Lv.${q.l}</span><div class="sm">${ok ? 'Ready' : expBlock(q) || 'Busy'}</div></div>${on ? '<b style="color:var(--good)">✔</b>' : ''}</div>`; }).join('')}</div>`);
    { const D = $('ib').querySelector('.tripChk'); if (D) D.ontoggle = () => { expSel.chk = D.open; }; }
    $('ib').querySelectorAll('[data-lead]').forEach((b) => { b.onclick = () => { expSel.lead = b.dataset.lead; if (expSel.force) { expSel.force = null; expSel.plan = true; }   /* 24 Dec bug hunt: a raid planned before kept the squad's course */ showExpedition(); }; }); pfWire($('ib'), showExpedition);
    $('ib').querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { if (expLocked(b.dataset.d)) { say(expLocked(b.dataset.d)); return; } expSel.dest = b.dataset.d; showExpedition(); }; });
    $('ib').querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { expSel.risk = b.dataset.r; showExpedition(); }; });
    $('ib').querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const id = +b.dataset.s, q = S.sv.find((x) => x.id === id); if (ids.includes(id)) expSel.ids = ids.filter((x) => x !== id); else if (q && expEligible(q) && ids.length < expMax()) expSel.ids = [...ids, id]; else expMsg(q && !expEligible(q) ? `${q.name} can’t go: ${expBlock(q) || 'busy right now'}` : ids.length >= expMax() ? `A squad is at most ${expMax()}` :   /* 3D.473 bug B38: quoted the ordinary trip's 4 for a raid of 6 */ 'That survivor can’t go right now'); if (expSel.ids !== ids) expMsg.t = ''; if (phoneOn()) sqAgain(expSel.ids !== ids); else showExpedition(); }; });
    const redo = () => (phoneOn() ? sqAgain(true) : showExpedition());
    $('ib').querySelectorAll('[data-goal]').forEach((b) => { b.onclick = () => { expSel.goal = b.dataset.goal; showExpedition(); }; }); $('ib').querySelectorAll('[data-veh]').forEach((b) => { b.onclick = () => { expSel.veh = b.dataset.veh || null; redo(); }; }); $('ib').querySelectorAll('[data-vbuild]').forEach((b) => { b.onclick = () => { vehBuildCart(); redo(); }; }); $('ib').querySelectorAll('[data-vfix]').forEach((b) => { b.onclick = () => { vehRepair(b.dataset.vfix); redo(); }; });   /* 3D.109 */
    $('expGo').onclick = () => { if (performance.now() - (expSel.coldAt || -1e9) < 800) return;   /* the second half of a double tap: the planner has just moved on to another lead */ if (!expSel.force && !(S.leads || []).some((l) => l.id === expSel.lead)) { expSel.plan = true; showExpedition(); return; }   /* it ran out while the planner was open */ { const g = $('expGo'), w = tripWarn(expSel.dest, members, pv); if (w && (g.dataset.sure !== w || performance.now() < g.sureAt)) { if (g.dataset.sure !== w) g.sureAt = performance.now() + 800;   /* the second half of a double tap is no answer */ g.dataset.sure = w; g.textContent = w + ' · send anyway?'; g.style.background = '#E5483A'; g.style.color = '#fff'; return; } } const was = S.shOrder; if (phoneOn() && SH_DEFS[expSel.dest] && expSel.ids.length) sqTeams(expSel.ids); const r = startExpedition(expSel.dest, expSel.risk, expSel.ids); if (!r.ok) { S.shOrder = was; expMsg(r.why); return; } if (!expSel.force) { S.leads = (S.leads || []).filter((l) => l.id !== expSel.lead); saveGame(); } closeP(); expSel.ids = null; expSel.force = expSel.lead = null; expSel.plan = false; if (lesExp()) lesPlaced(); };
  }
  showPanel(); if (cold) say(cold, false, 3500);
  if (phoneOn()) { panelBack = () => { expSel.plan = false; expSel.force = null; expSel.tripView = false; showValley(); }; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'Map'; }   /* the planner and the trip go back to the map */   /* 3D.362: the planner goes back to the map */
}
/* V2.9 death and recovery model */
const BLEED_TICKS = { none: 7200, medic: 10800, clinic: 12600, hospital: 14400 };
const CARE_TICKS = { medic: 3600, clinic: 2700, hospital: 1800 };   // the Camp: 1.5 x medic (careTicks)
let BANDAGE_COST = 2, BANDAGE_TICKS = 3600;   /* Field Medicine research: 1 part, longer */
function medTier() { const m = medSite(); return m ? m.type : 'none'; }
function bleedMax() { return Math.round(BLEED_TICKS[medTier()] * DF().bleed * ((window.ZH_BAL || {}).bleed || 1.5)   /* balance study (Nov 8): every long-run death was a bleed-out; the downed hold on 50% longer */ * (medTier() === 'hospital' && anyPowered('hospital') ? 1.4 : 1)); }   /* 3D.77: surgery: a powered Hospital gives the dying 40% longer */
function careTicks(b) { if (b !== undefined && (!b || isCamp(b))) return Math.round(CARE_TICKS.medic * 1.5);   /* 3D.46 camp care: half again as long as a Medical Tent */
  const t = b ? b.type : medTier(), m = b || medSite(), st = m && isWorking(m) ? Math.max(.6, 1 - (stat(m.staff, 'int') - 5) * .03) : 1; return Math.round((CARE_TICKS[t] || CARE_TICKS.medic) * st * (m ? 1 - combos(m).care : 1) * (m && m.unpaid ? 1.4 : 1) * (m && !(isWorking(m) && m.staff && m.staff.job === 'Medic') ? 1.3 : 1) * (m && isWorking(m) && gearFx(m.staff, 'medic') ? .8 : 1)); }   /* 3D.69: care without a Medic on staff is 1.3x slower (was 1.6x in 3D.67: made the Medic too essential) */
