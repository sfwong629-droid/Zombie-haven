/* chase study (22 Dec): close the town's ring (the test towns have holes, and with a hole nothing changes), a gate in the middle of each side,
   every piece at the kind the town's level affords; count the pieces that break each day and the hours with a way in. __ARM: 'new' or 'old' (ZH_CHASE = 0). */
(() => { if (__ARM === 'old') window.ZH_CHASE = 0; AP.finale = false; const W = ZH.world, Wd = ZH.Wd, B = Wd.BUILD, S = ZH.S, kind = S.lvl >= 12 ? 'metal' : S.lvl >= 6 ? 'palisade' : 'wood';
  const mx = Math.floor((B.x0 + B.x1) / 2), my = Math.floor((B.y0 + B.y1) / 2);
  const put = (s, x, y, gate) => { const k = s + x + ',' + y; const type = gate ? 'gate' : kind, d = Wd.WALL_DEFS[type]; const e = { s, x, y, type, hp: d.hp, max: d.hp, broken: false, edge: true }, m = Wd.edgeMid(e); e.cx = m.x; e.cy = m.y; W.edges.set(k, e); };
  W.edges.clear(); for (let x = B.x0; x <= B.x1; x++) { put('h', x, B.y0, x === mx); put('h', x, B.y1 + 1, x === mx); } for (let y = B.y0; y <= B.y1; y++) { put('v', B.x0, y, y === my); put('v', B.x1 + 1, y, y === my); } Wd.bump(W);
  const C = { broke: 0, open: 0, h: 0, night: 0, nopen: 0 }, was = new Set(), oh = AP.hour, ot = AP.tick;
  AP.tick = function () { for (const e of W.edges.values()) { if (e.broken) { if (!was.has(e)) { was.add(e); C.broke++; } } else was.delete(e); } return ot.apply(this, arguments); };
  AP.hour = function () { const n = S.hour >= 20 || S.hour < 6, o = [...W.edges.values()].some((e) => e.broken); C.h++; if (o) C.open++; if (n) { C.night++; if (o) C.nopen++; } return oh.apply(this, arguments); };
  AP.extra = () => { const o = { ...C }; for (const k in C) C[k] = 0; return o; }; return __ARM + ' ' + kind + ' sealed ' + Wd.perimeter(W).sealed; })()
