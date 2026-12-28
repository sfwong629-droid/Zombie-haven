/* ---- 28 Dec: the sound of everything that drives, and of Helix's soldiers (Sik Fai: "I think there maybe sound missed form all the new features like car and catapult").
   Nothing here changes the game: ten times a second it looks at what is on the move and tells js/sound.js. An engine runs as long as it is told about, so a pause, a cutscene or a
   squad in a stronghold is quiet by itself. Crashes, doors rammed in and the like are played where they happen, with SFX. ---- */
const VEH_ENG = { car: 'car', pickup: 'truck', van: 'truck', moto: 'moto' };
const VHEAR = { next: 0, tick: -1, S: null, D: null, G: null, gph: '', leg: '', R: null, rleg: '', ri: 0, boots: 0, radio: 0, garage: 0 };
const vhGear = (v) => (v < .03 ? 0 : v < .4 ? .2 + v * 2 : v < .75 ? .6 + (v - .4) * 1.2 : Math.min(1.1, .7 + (v - .75) * 1.4));   /* how hard the engine works at a part of its top speed: up through three gears */
function vhEngine(id, kind, w, h) { const e = hearAt(w); if (e.d < 3.4) SND.engine(id, kind, h, Math.min(1, 1.35 - e.d * .35) * (e.d > 1 ? .9 : 1), e.pan); }   /* heard coming before it is seen */
function vhBike(t) { if (!(t.rev > 0)) return GT.off ? 0 : vhGear(t.v / MTC.v); const k = t.rev % 66; return k < 26 ? 1.15 : .15; }   /* Rev: blips of the throttle, one after the other */
function vehHear(t) {
  if (t < VHEAR.next) return; VHEAR.next = t + 100; if (!window.SND || !SND.engine || titleOn || S.cut || (S.sh && S.sh.view) || VHEAR.tick === tick) return; VHEAR.tick = tick;
  const D = S.drive && S.drive.path && S.drive.path.length > 1 ? S.drive : null, G = GT && GT.t && GT.t.w ? GT : null, T = S.ftk && S.ftk.w && S.ftk.k !== 'hollow' ? S.ftk : null, R = S.truck, fresh = VHEAR.S !== S, go = (k, w) => { if (VEH_ENG[k]) SFX(VEH_ENG[k] + '_start', w); }, home = (k) => (k === 'moto' ? 'moto_home' : 'veh_home');
  if (!fresh) {   /* what began or ended since the last look; a town just opened makes none of these sounds */
    if (D && D !== VHEAR.D && !D.back && D.i < 8 && !D.on) go(D.k, driveAt(D)); if (G && ['out', 'drive'].includes(G.ph) && !['out', 'drive', 'in'].includes(VHEAR.gph)) go(G.k, G.t.w);
    const o = VHEAR.D; if (o && o !== D && o.back && o.i >= o.path.length - 1.01) SFX(home(o.k), driveAt(o)); if (VHEAR.G && !G && VHEAR.gph === 'in') SFX(home(VHEAR.G.k), VHEAR.G.t.w);
    if (T && (T.leg === 'go' && VHEAR.leg !== 'go' || T.leg === 'out' && VHEAR.leg === 'stop')) SFX('truck_start', T.w); if (R && R.path && R === VHEAR.R && R.leg !== VHEAR.rleg) SFX(R.leg === 'stop' ? 'truck_stop' : 'truck_start', truckAt()); }   /* R: Greenwater's truck that fetches the fallen */
  VHEAR.S = S; VHEAR.D = D; VHEAR.G = G; VHEAR.gph = G ? G.ph : ''; VHEAR.leg = T ? T.leg : ''; const rolls = R && R === VHEAR.R && R.i !== VHEAR.ri; VHEAR.R = R; VHEAR.rleg = R ? R.leg : ''; VHEAR.ri = R ? R.i : 0;
  if (D && VEH_ENG[D.k]) vhEngine('drive', VEH_ENG[D.k], driveAt(D), vhGear(D.v / DRV.v));
  if (G && ['drive', 'out', 'in'].includes(G.ph)) { const m = G.k === 'moto'; vhEngine('gt', VEH_ENG[G.k] || 'truck', G.t.w, m ? vhBike(G.t) : vhGear(Math.abs(G.t.v) / GTC.v)); }
  if (T && (T.leg === 'in' || T.leg === 'out' || T.leg === 'go')) vhEngine('ftk', 'truck', T.w, T.leg === 'go' ? 0 : vhGear(T.v / FTK.v));
  if (R && R.path) { const a = truckAt(); if (a) vhEngine('green', 'truck', a, !rolls ? 0 : vhGear((R.leg === 'in' ? TRUCK.inSpd : TRUCK.outSpd) / TRUCK.inSpd * .8)); }
  if (S.hx && S.hx.on) { const L = S.z.filter((z) => z.hxT && z.hp > 0 && !z.escaped && z.moving), n = L.length && L.reduce((a, z) => (hearAt(z.w).d < hearAt(a.w).d ? z : a));   /* the soldiers nearest to what you look at */
    if (L.length > 1 && t > VHEAR.boots && hearAt(n.w).d < 1.8) { VHEAR.boots = t + 2000; SFX('boots', n.w); } if (L.length && t > VHEAR.radio) { if (VHEAR.radio) SFX('radio_talk', n.w); VHEAR.radio = t + 9000 + Math.random() * 9000; } } else VHEAR.radio = 0;
  if (t > VHEAR.garage) { const k = S.hour >= 6 && S.hour < 21 && vehHome().find((q) => vehOf(q).restoring > 0), s = k && vehSpot(k); if (s && hearAt(s).d < .9) { SFX('garage', s); VHEAR.garage = t + 14000 + Math.random() * 12000; } else VHEAR.garage = t + 1000; } }   /* a vehicle being restored: somebody at work on it, now and then, while you look at its Garage */

