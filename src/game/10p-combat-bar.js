/* ---------------- one combat menu for the town (Take command, 10d) and the strongholds and raids (19) ---------------- */
/* The owner, 25 Dec, on the review of both menus: "Yes, fixes and new functions". From the bottom up, in both places:
     the bar      five or six buttons, an icon over one short word, the count as a badge: no word is ever cut, down to a 320 px phone
     the teams    a chip a team, and All
     the card     only while somebody is picked: who, what they are doing now in one line, the orders (the one they are on lit), then their skills:
                  one button a kind of skill, whoever of the picked has it uses it
     over it      what matters now: Focus the boss, and ⌖ to find the squad again
   Both panels are written as text many times a second and put in place by cbPut, which touches only what changed: a button is never swapped
   for a new one under the player's finger. */
const cbB = (c, ic, t, o = {}) => `<button data-c="${c}" class="cbB${o.cls ? ' ' + o.cls : ''}${o.on ? ' on' : ''}"${o.dis ? ' disabled' : ''}${o.on != null ? ` aria-pressed="${!!o.on}"` : ''}${o.title ? ` title="${esc(o.title)}"` : ''}><span class="ic">${ic}${o.n != null && o.n !== '' ? `<small>${o.n}</small>` : ''}</span><span class="lb">${esc(t)}</span></button>`;
const CB_PAUSE = '<span class="shPz"></span>';   /* drawn, not the emoji: some phones draw that as one thin bar */
const cbMedIcon = () => (window.ZHIcons ? `<span class="zi-t">${ZHIcons.svg('meds', 20)}</span>` : '✚');
const cbPause = (on) => cbB('pause', on ? '▶' : CB_PAUSE, on ? 'Go' : 'Pause', { cls: 'cbPause' + (on ? ' amber' : '') });
const cbHp = (q) => Math.max(0, Math.min(100, Math.round(q.hp / q.max * 100)));
/* the skills of the picked, one button a kind. L: [{ q, A (SH_ABIL entry), left (ticks) }]. Taunt and Aimed Shot are worth doing together; of the
   others one at a time is enough, so the first who is ready does it */
const CB_ALL = { taunt: 1, aim: 1 }, CB_WORD = { taunt: 'Taunt', aim: 'Aimed shot', patch: 'Patch up', search: 'Search', breach: 'Breach', peek: 'Peek', rally: 'Rally' };
function cbSkills(L) { const out = new Map(); for (const e of L) { const g = out.get(e.A.k) || { A: e.A, who: [], left: 1e9 }; g.left = Math.min(g.left, e.left); if (!e.left) g.who.push(e.q); out.set(e.A.k, g); }
  return [...out.values()].map((g) => cbB('skill:' + g.A.k, g.A.icon, CB_WORD[g.A.k] || g.A.name, { dis: !g.who.length, n: g.who.length ? (CB_ALL[g.A.k] && g.who.length > 1 ? g.who.length : '') : Math.ceil(g.left / 60) + 's', title: g.A.desc })).join(''); }
const cbSkillWho = (L, k) => { const r = L.filter((e) => e.A.k === k && !e.left).map((e) => e.q); return CB_ALL[k] ? r : r.slice(0, 1); };
const cbCard = (o) => `<div class="shSel cbCard"><div class="cbHd"><b data-k="nm">${esc(o.name)}</b>${o.one ? `<em><b data-k="hp" style="width:${cbHp(o.one)}%"></b></em>` : ''}<small data-k="ln">${esc(o.line)}</small><button data-c="clear" class="x" aria-label="Let go">✕</button></div><div class="cbOrd">${o.orders}</div>${o.skills ? `<div class="cbAct a${(o.skills.match(/<button/g) || []).length}">${o.skills}</div>` : ''}</div>`;
/* a row of the Squad list, the same in both places. o: { q, job, team, col, sel, pairOn, tip, A, left, crit, med } */
const cbRow = (o) => { const q = o.q, down = q.hp <= 0; return `<div class="shU cbU${down ? ' down' : ''}${o.sel ? ' sel' : ''}" data-c="sel:${q.id}" data-id="${q.id}"><button data-c="pair:${q.id}" class="shPair${o.pairOn ? ' on' : ''}" style="--tc:${o.col}" title="${o.tip}">${o.team}</button><span class="nm"><span class="nn">${esc(q.name)}</span><small><i data-k="n">${down ? 'down' : `${Math.max(0, Math.ceil(q.hp))}/${q.max}`}</i> · ${esc(o.job)}</small><em><b data-k="hp" style="width:${cbHp(q)}%"></b></em></span><span class="ctl">${o.crit ? `<button data-c="crit:${q.id}" class="crit" title="Critical: tap, then tap again as the ring hits the gold band">✦</button>` : ''}<button data-c="ab:${q.id}" class="ab" ${o.left || down ? 'disabled' : ''} title="${esc(o.A.name + ': ' + o.A.desc)}">${o.A.icon}${o.left ? `<i>${Math.ceil(o.left / 60)}</i>` : ''}</button><button data-c="med:${q.id}" class="med" ${q.hp >= q.max ? 'disabled' : ''} title="Use a medkit on ${esc(q.name)}">💊</button></span></div>`; };
/* put html in the panel's part 'key', touching only what changed: an element that is still there (the same button, row or line) stays the same element,
   with its new words, so a press that is under way is never lost and a scrolled list or skill row stays where it is. What js/icons.js drew over an emoji
   stays too: an element is written again only when its own source changed (_src). */
const CB_LEAF = '[data-c],[data-k]', cbKey = (e) => e.tagName + '|' + (e.dataset.c || e.dataset.k || (e.getAttribute('class') || '').split(' ')[0]), cbMixed = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
function cbMorph(l, e) {   /* l: the live element, e: what it should be */
  const src = e.outerHTML; if (l._src === src) return; l._src = src;
  for (const a of [...l.attributes]) if (!e.hasAttribute(a.name)) l.removeAttribute(a.name); for (const a of e.attributes) if (l.getAttribute(a.name) !== a.value) l.setAttribute(a.name, a.value);
  if (!e.querySelector(CB_LEAF) || cbMixed(e)) { if (l._in !== e.innerHTML) { l._in = e.innerHTML; l.innerHTML = e.innerHTML; } return; }
  l._in = null; cbKids(l, e); }
function cbKids(l, e) {
  const want = [...e.children], keys = new Set(want.map(cbKey)); for (const c of [...l.children]) if (!keys.has(cbKey(c))) c.remove();
  let at = l.firstElementChild; for (const w of want) { const k = cbKey(w); let c = at; while (c && cbKey(c) !== k) c = c.nextElementSibling;
    if (!c) { const n = w.cloneNode(false); l.insertBefore(n, at); cbMorph(n, w); continue; }   /* a new one, before what is still to come */
    while (at !== c) { const x = at; at = at.nextElementSibling; x.remove(); } cbMorph(c, w); at = c.nextElementSibling; }
  while (at) { const x = at; at = at.nextElementSibling; x.remove(); } }
/* while a finger is down on the menu nothing in it moves: a new button or row (Heal comes when somebody is first hurt) would push the pressed one
   away from under it. The menu is written again by the tap itself or by the next look; two seconds at most */
let cbDownT = -1e9; const cbHeld = () => performance.now() - cbDownT < 2000, cbFree = () => { cbDownT = -1e9; };
document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('.shPanel')) cbDownT = performance.now(); }, true);
document.addEventListener('click', cbFree, true); document.addEventListener('pointercancel', cbFree, true); document.addEventListener('pointerup', () => setTimeout(cbFree, 60), true);
function cbPut(el, key, html) { if (cbHeld()) return;
  let d = [...el.children].find((e) => e.dataset.sec === key); if (!d) { d = document.createElement('div'); d.dataset.sec = key; el.appendChild(d); }
  if (d._html === html) return; d._html = html; const t = document.createElement('template'); t.innerHTML = html; cbKids(d, t.content); }
/* a big PAUSED sign just over the bar, in the town as in a stronghold */
function cbPaused(y, hint) { ctx.fillStyle = 'rgba(22,44,80,.46)'; ctx.fillRect(0, 0, VW, VH); ctx.strokeStyle = 'rgba(159,224,255,.75)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, VW - 6, VH - 6); shPauseBadge(y, hint); }
