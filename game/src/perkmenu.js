/* ================================================================== 1.2.165 PERKS & EQUIPMENT in the gunsmith (L3.mode 'pk')
   Owner: "i want the perk menu to be diffrent and apart of the new gunsmith". A full-screen page in the same style as WEAPON SELECT /
   GUNSMITH: class strip (LB/RB), slot column (PERK 1-3, EQUIPMENT, FIELD UPGRADE) with hexagon badges, a grid of badge cards for the
   chosen slot, an info panel (big badge, what it does, which of your classes run it) and a CLASS CARD with the whole class.
   Wraps l3Render / l3Act / l3Hover / l3Close / loadoutTab / thumbTick / renderLoadout (all loaded before this file). */
const PK = { slot: 'k', hov: null };
const PK_SLOTS = [
  { k: 'k', n: 'PERK 1', col: '#3ab8ff', tier: 1 }, { k: 'k2', n: 'PERK 2', col: '#ff5a4a', tier: 2 }, { k: 'k3', n: 'PERK 3', col: '#7dff9a', tier: 3 },
  { k: 'e', n: 'EQUIPMENT', col: '#ffc24a' }, { k: 'fu', n: 'FIELD UPGRADE', col: '#b88aff' },
];
const PK_SVG = {
  scavenger: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 13h16M9 9V5h6v4M12 16v-1"/>',
  light: '<path d="M20 4C11 4 6 10 6 18v2"/><path d="M20 4c0 8-6 13-13 13"/><path d="M10 14l4-4"/>',
  flak: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M12 8l1.2 3 3-.5-2 2.5 2 2.5-3-.5L12 18l-1.2-3-3 .5 2-2.5-2-2.5 3 .5z"/>',
  ghost: '<path d="M6 20V10a6 6 0 0 1 12 0v10l-3-2-3 2-3-2z"/><circle cx="10" cy="11" r="1"/><circle cx="14" cy="11" r="1"/>',
  endure: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/><path d="M6 13h3l1.5-2.5 2 4.5 1.5-2h4"/>',
  quick: '<rect x="9" y="3" width="6" height="11" rx="1"/><path d="M9 14l-1 7h8l-1-7"/><path d="M3 7h4M3 10h4M3 13h3"/>',
  amped: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  hard: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  steady: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  prowl: '<circle cx="12" cy="16" r="3.5"/><circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.5" r="1.8"/><circle cx="14" cy="6.5" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/>',
  tough: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  dead: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
  aware: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.5"/><path d="M10 9.5a2 2 0 0 1 4 0"/><path d="M19.5 5l2-1.5M20 9h2"/>',
  mask: '<path d="M6 8c2-3 10-3 12 0v5c0 4-3 7-6 7s-6-3-6-7z"/><circle cx="9.5" cy="11" r="1.5"/><circle cx="14.5" cy="11" r="1.5"/><rect x="10" y="15" width="4" height="3" rx="1"/>',
  iron: '<path d="M5 4h14v8c0 4-3 7-7 8-4-1-7-4-7-8z"/><path d="M8 8h8M8 11h8"/>',
  frag: '<circle cx="12" cy="14" r="6"/><path d="M10 8V5h4v3M14 5l3-2M9 12h6M9 16h6"/>',
  semtex: '<rect x="5" y="9" width="14" height="10" rx="2"/><path d="M9 9V6h6v3"/><circle cx="12" cy="14" r="2"/><path d="M5 19c1 2 3 2 3 0M16 19c1 2 3 2 3 0"/>',
  stun: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  hotbox: '<path d="M6 16a4 4 0 0 1 1-7.8A5 5 0 0 1 16.5 7 4 4 0 0 1 18 15"/><path d="M5 19h14M8 16h9"/>',
  skunk: '<path d="M12 21v-8"/><path d="M12 13c-1-4-4-6-7-6 0 3 3 6 7 6zM12 13c1-4 4-6 7-6 0 3-3 6-7 6zM12 12c-2-3-2-6 0-9 2 3 2 6 0 9z"/>',
  knife: '<path d="M4 20l9-9"/><path d="M13 11l6-7 1 1-6 8z"/><path d="M6 16l2 2"/>',
  decoy: '<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3" stroke-dasharray="2 2"/>',
  sensor: '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
  trophy: '<path d="M12 3v6"/><circle cx="12" cy="11" r="2"/><path d="M6 21l2-8h8l2 8z"/><path d="M5 6l3 2M19 6l-3 2"/>',
  'fu:cover': '<path d="M4 6h16v13H4z"/><path d="M4 10h16M9 6v13M15 6v13"/>',
  'fu:ammo': '<rect x="3" y="10" width="18" height="10" rx="1"/><path d="M7 10V5M10 10V4M13 10V5M16 10V4"/>',
  'fu:silence': '<path d="M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M4 4l16 16"/>',
  'fu:rush': '<path d="M4 12h10M6 8h8M8 16h6"/><path d="M15 6l5 6-5 6"/>',
};
const PK_TAGS = {
  scavenger: ['AMMO', 'LONG FIGHTS'], light: ['SPEED', 'FLANKING'], flak: ['DEFENCE', 'OBJECTIVES'], ghost: ['STEALTH', 'RADAR'], endure: ['SPEED', 'AGGRESSIVE'],
  quick: ['RELOAD', 'ANY GUN'], amped: ['HANDLING', 'AIM SPEED'], hard: ['STREAKS'], steady: ['HIP FIRE', 'CLOSE RANGE'], prowl: ['AIM MOVE', 'PEEKING'],
  tough: ['HEALTH', 'ANY CLASS'], dead: ['STEALTH', 'SOUND'], aware: ['SOUND', 'DEFENCE'], mask: ['DEFENCE', 'GRENADES'], iron: ['AIM', 'LONG RANGE'],
};
function pkIcon(key, px) { const d = PK_SVG[key] || PK_SVG.tough; return `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; }
function pkBadge(key, col, px, on) { return `<span class="pk-hex${on ? ' on' : ''}" style="--pc:${col};--px:${px}px"><span>${pkIcon(key, Math.round(px * 0.5))}</span></span>`; }
const pkSlot = k => PK_SLOTS.find(s => s.k === k) || PK_SLOTS[0];
function pkOpts(k) {
  if (k === 'e') return Object.keys(EQUIP).filter(x => !EQUIP[x].brOnly).map(x => ({ id: x, icon: x, name: EQUIP[x].name, desc: EQUIP[x].desc, sub: '×' + EQUIP[x].count + ' PER LIFE', tags: [EQUIP[x].sticky ? 'STICKY' : EQUIP[x].fuse ? 'FUSE ' + EQUIP[x].fuse + ' S' : 'THROWN'] }));
  if (k === 'fu') return (typeof FU_ORDER !== 'undefined' ? FU_ORDER : []).map(x => ({ id: x, icon: 'fu:' + x, name: FU_TYPES[x].n, desc: FU_TYPES[x].d.charAt(0).toUpperCase() + FU_TYPES[x].d.slice(1) + '.', sub: 'READY EVERY ' + FU_TYPES[x].cd + ' S', tags: ['KEY T', FU_TYPES[x].cd + ' S'] }));
  const t = pkSlot(k).tier; return Object.keys(PERKS).filter(x => PERKS[x].t === t).map(x => ({ id: x, icon: x, name: PERKS[x].name, desc: PERKS[x].desc, sub: pkSlot(k).n, tags: PK_TAGS[x] || [] }));
}
const pkCur = (c, k) => k === 'fu' ? (c.fu && FU_TYPES[c.fu] ? c.fu : 'cover') : c[k];
function pkName(c, k) { const v = pkCur(c, k); return k === 'e' ? (EQUIP[v] ? EQUIP[v].name : '') : k === 'fu' ? (FU_TYPES[v] ? FU_TYPES[v].n : '') : (PERKS[v] ? PERKS[v].name : ''); }
function pkIconKey(c, k) { const v = pkCur(c, k); return k === 'fu' ? 'fu:' + v : v; }
function pkThumb(id) { const th = gunThumb(id); return `<span class="pk-gun" data-l3th="${id}">${th ? `<img src="${th}" alt="">` : ''}</span>`; }
function pkRender() {
  const lo = $('loadout'); if (!lo) return; lo.classList.add('l3on');
  const h = l3Host(), c = activeClass(), sl = pkSlot(PK.slot), opts = pkOpts(PK.slot), cur = pkCur(c, PK.slot);
  window.L3_CV = null; h.className = 'l3-pk'; h.style.backgroundImage = '';
  h.innerHTML = `<div class="l3-top"><div class="l3-title">PERKS &amp; EQUIPMENT</div><div class="l3-cls">${l3Esc(c.name)}</div>` +
    `<div class="l3-rows"><button class="l3-row" data-l3="row:p">PRIMARY</button><button class="l3-row" data-l3="row:s">SECONDARY</button><button class="l3-row on" data-l3="pkx">PERKS · EQUIPMENT</button><button class="l3-row" data-l3="pkold">CLASS OPTIONS</button></div></div>` +
    `<div class="l3-tabs"><span class="l3-pill">LB</span>${CLASSES.map((k, i) => `<button class="l3-tab${i === ACTIVE_CLASS ? ' on' : ''}" data-l3="pkc:${i}">${l3Esc(k.name)}</button>`).join('')}<span class="l3-pill">RB</span></div>` +
    `<div class="pk-slots">${PK_SLOTS.map(s => `<button class="pk-slot${s.k === PK.slot ? ' on' : ''}" style="--pc:${s.col}" data-l3="pks:${s.k}">${pkBadge(pkIconKey(c, s.k), s.col, 46, s.k === PK.slot)}<span><small>${s.n}</small><b>${l3Esc(pkName(c, s.k))}</b></span></button>`).join('')}</div>` +
    `<div class="pk-main" style="--pc:${sl.col}"><div class="pk-h"><b>${sl.n}</b><span>${PK.slot === 'e' ? 'ONE THROWABLE PER CLASS' : PK.slot === 'fu' ? 'CHARGES DURING THE MATCH · PRESS T' : 'ONE PERK FROM EACH COLOUR'}</span></div>` +
    `<div class="pk-grid">${opts.map(o => `<button class="pk-card${o.id === cur ? ' on' : ''}" data-l3="pko:${o.id}" data-l3h="${o.id}">${pkBadge(o.icon, sl.col, 64, o.id === cur)}<b>${l3Esc(o.name)}</b><small>${o.id === cur ? '● EQUIPPED' : l3Esc(o.sub)}</small><p>${l3Esc(o.desc)}</p></button>`).join('')}</div></div>` +
    `<div class="pk-info" id="pkInfo"></div><div class="pk-card2" id="pkClass"></div>` +
    l3Foot([['ESC', 'WEAPON SELECT'], ['CLICK', 'EQUIP'], ['LB / RB', 'CLASS'], ['1-5', 'SLOT']]);
  pkSide();
}
function pkSide() {
  const c = activeClass(), sl = pkSlot(PK.slot), opts = pkOpts(PK.slot), cur = pkCur(c, PK.slot), o = opts.find(x => x.id === (PK.hov || cur)) || opts[0], info = $('pkInfo');
  if (info && o) {
    const users = CLASSES.filter(k => pkCur(k, PK.slot) === o.id).map(k => k.name);
    info.style.setProperty('--pc', sl.col);
    info.innerHTML = `${pkBadge(o.icon, sl.col, 110, o.id === cur)}<div class="pk-in"><small>${sl.n}</small><div class="l3-name">${l3Esc(o.name)}</div>` +
      `<div class="l3-chips">${o.id === cur ? '<span class="l3-chip on">● EQUIPPED</span>' : '<span class="l3-chip">CLICK TO EQUIP</span>'}${o.tags.map(t => `<span class="l3-chip">${l3Esc(t)}</span>`).join('')}</div>` +
      `<div class="l3-desc">${l3Esc(o.desc)}</div><div class="l3-meta">${users.length ? 'IN YOUR CLASSES: ' + users.map(l3Esc).join(' · ') : 'NONE OF YOUR CLASSES RUN THIS YET'}</div></div>`;
  }
  const cc = $('pkClass'); if (!cc) return;
  const P = ARM[c.p], Sx = ARM[c.s];
  cc.innerHTML = `<div class="pk-ch"><b>${l3Esc(c.name)}</b><span>CLASS CARD</span></div>` +
    `<button class="pk-w" data-l3="row:p"><small>PRIMARY</small><b>${P ? l3Esc(P.name) : ''}</b>${P ? pkThumb(P.id) : ''}</button>` +
    `<button class="pk-w" data-l3="row:s"><small>SECONDARY</small><b>${Sx ? l3Esc(Sx.name) : ''}</b>${Sx ? pkThumb(Sx.id) : ''}</button>` +
    `<div class="pk-row">${PK_SLOTS.map(s => { const prev = s.k === PK.slot && PK.hov && pkOpts(s.k).some(x => x.id === PK.hov); const key = prev ? (s.k === 'fu' ? 'fu:' + PK.hov : PK.hov) : pkIconKey(c, s.k);
      return `<span class="pk-mini${prev ? ' pv' : ''}" title="${s.n}">${pkBadge(key, s.col, 34, s.k === PK.slot)}<i>${s.n.replace('FIELD UPGRADE', 'FIELD')}</i></span>`; }).join('')}</div>`;
}
/* ---------- wiring */
const _pkR = l3Render;
l3Render = function () { if (L3.mode === 'pk') { try { pkRender(); } catch (e) { reportError(e); } return; } return _pkR.apply(this, arguments); };
const _pkHov = l3Hover;
l3Hover = function (k) { if (L3.mode !== 'pk') return _pkHov.apply(this, arguments); if (PK.hov === k) return; PK.hov = k; L3.hov = k; pkSide(); };
function pkOpen(slot) { if (slot) PK.slot = slot; PK.hov = null; L3.mode = 'pk'; L3.drawer = null; L3.hov = null; loPrevW = null; loPreview = null; l3Render(); sfx.ui();
  setTimeout(() => { const f = document.querySelector('#l3 .pk-card.on') || document.querySelector('#l3 .pk-card'); if (f) f.focus(); }, 0); }
const _pkAct = l3Act;
l3Act = function (a, el) {
  const [k, v] = String(a).split(':'), rest = String(a).slice(k.length + 1);
  if (k === 'cls') { pkOpen(); return; }
  if (L3.mode !== 'pk') return _pkAct.apply(this, arguments);
  const c = activeClass();
  if (k === 'pks') { PK.slot = v; PK.hov = null; l3Render(); sfx.ui(); setTimeout(() => { const f = document.querySelector(`#l3 [data-l3="pks:${v}"]`); if (f) f.focus(); }, 0); return; }
  if (k === 'pko') {
    if (PK.slot === 'e') { if (!EQUIP[rest]) return; c.e = rest; }
    else if (PK.slot === 'fu') { if (!FU_TYPES[rest]) return; c.fu = rest; }
    else { if (!PERKS[rest] || PERKS[rest].t !== pkSlot(PK.slot).tier) return; c[PK.slot] = rest; }
    saveClasses(); PK.hov = null; sfx.ui();
    l3Render(); setTimeout(() => { const f = document.querySelector(`#l3 [data-l3="pko:${rest}"]`); if (f) f.focus(); }, 0); return;
  }
  if (k === 'pkc') { selectClassQuiet(+v); return; }
  if (k === 'pkx') return;
  if (k === 'pkold') { L3.mode = 'ws'; _pkClose(); return; }
  if (k === 'row') { L3.mode = 'ws'; }
  return _pkAct.apply(this, arguments);
};
function selectClassQuiet(i) { ACTIVE_CLASS = (i + CLASSES.length) % CLASSES.length; saveClasses(); loPreview = loPrevW = null; loCat = null; PK.hov = null; sfx.ui(); l3Render(); setTimeout(() => { const f = document.querySelector(`#l3 [data-l3="pkc:${ACTIVE_CLASS}"]`); if (f) f.focus(); }, 0); }
const _pkClose = l3Close;
l3Close = function () { if (L3.mode === 'pk') { L3.mode = 'ws'; loRow = 'p'; loCat = null; l3Render(); sfx.ui(); setTimeout(() => { const f = document.querySelector('#l3 .l3-card.on'); if (f) f.focus(); }, 0); return; } return _pkClose.apply(this, arguments); };
const _pkTab = loadoutTab;
loadoutTab = function (dd) { if (curScreen === 'loadout' && L3.mode === 'pk') { selectClassQuiet(ACTIVE_CLASS + dd); return; } return _pkTab.apply(this, arguments); };
addEventListener('keydown', e => {
  if (curScreen !== 'loadout' || L3.mode !== 'pk' || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  const n = /^Digit([1-5])$/.exec(e.code); if (n) { e.preventDefault(); e.stopImmediatePropagation(); l3Act('pks:' + PK_SLOTS[+n[1] - 1].k); }
  else if (e.code === 'KeyV' || e.code === 'KeyG' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
const _pkThumb = thumbTick;
thumbTick = function () {
  if (!(curScreen === 'loadout' && L3.mode === 'pk')) return _pkThumb.apply(this, arguments);
  const t0 = performance.now(); let n = 0; while (THUMB.q.length && n < 2 && (n === 0 || performance.now() - t0 < 8)) { thumbOne(); n++; }
  for (const el of document.querySelectorAll('#l3 [data-l3th]')) if (!el.firstChild) { const th = gunThumb(el.dataset.l3th); if (th) el.innerHTML = `<img src="${th}" alt="">`; }
};
// the old class panel's EQUIPMENT / PERK rows open the new page at that slot
const _pkLo = renderLoadout;
renderLoadout = function () {
  const r = _pkLo.apply(this, arguments);
  try { for (const b of document.querySelectorAll('#loSlots [data-lo-r]')) { const row = b.dataset.loR; if (row === 'e' || PERK_KEYS.includes(row)) { b.onfocus = null; b.onclick = () => pkOpen(row); } } } catch (e) { reportError(e); }
  return r;
};
(function () {
  const st = document.createElement('style');
  st.textContent = `#l3.l3-pk{background:radial-gradient(ellipse at 45% 40%,#18211b 0%,#090c0a 72%)}
#l3.l3-pk:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(160,230,140,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(160,230,140,.035) 1px,transparent 1px);background-size:40px 40px;pointer-events:none}
#l3 .pk-hex{position:relative;display:inline-flex;flex:none;width:var(--px);height:calc(var(--px) * 1.1);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:var(--pc);align-items:center;justify-content:center;opacity:.55;transition:opacity .15s}
#l3 .pk-hex>span{position:absolute;inset:2px;clip-path:inherit;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--pc) 32%,#111 68%),#0b0f0c 80%);display:flex;align-items:center;justify-content:center;color:var(--pc)}
#l3 .pk-hex.on,#l3 button:hover .pk-hex,#l3 button:focus .pk-hex{opacity:1}#l3 .pk-hex.on>span{filter:drop-shadow(0 0 6px var(--pc))}
#l3 .pk-slots{position:absolute;left:3vw;top:18vh;width:21vw;min-width:240px;display:flex;flex-direction:column;gap:8px;z-index:3}
#l3 .pk-slot{display:flex;gap:12px;align-items:center;background:rgba(18,24,20,.8);border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--pc);color:#dfe8dc;text-align:left;padding:8px 12px;cursor:pointer}
#l3 .pk-slot small{display:block;font-size:10px;letter-spacing:.16em;color:var(--pc)}#l3 .pk-slot b{display:block;font-size:14px;letter-spacing:.05em;margin-top:3px}
#l3 .pk-slot.on,#l3 .pk-slot:hover,#l3 .pk-slot:focus{background:rgba(60,90,60,.55);border-color:#cfe8c4;border-left-color:var(--pc);outline:none}
#l3 .pk-main{position:absolute;left:calc(3vw + max(21vw,240px) + 24px);top:18vh;width:34vw;min-width:360px;bottom:9vh;overflow-y:auto;z-index:3;padding-right:6px}
#l3 .pk-h{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:8px;margin-bottom:12px}
#l3 .pk-h b{font:600 22px/1 "Bahnschrift Condensed","Oswald",sans-serif;letter-spacing:.08em;color:var(--pc)}#l3 .pk-h span{font-size:10px;letter-spacing:.16em;opacity:.6}
#l3 .pk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
#l3 .pk-card{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;background:rgba(18,24,20,.8);border:1px solid rgba(255,255,255,.08);color:#dfe8dc;padding:14px 10px 12px;cursor:pointer;min-height:190px}
#l3 .pk-card b{font-size:13px;letter-spacing:.08em;margin-top:6px}#l3 .pk-card small{font-size:9.5px;letter-spacing:.14em;opacity:.6}
#l3 .pk-card p{margin:4px 0 0;font-size:11px;line-height:1.4;opacity:.72;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#l3 .pk-card.on{background:rgba(60,100,58,.5);border-color:var(--pc)}#l3 .pk-card.on small{opacity:1;color:var(--pc)}
#l3 .pk-card:hover,#l3 .pk-card:focus{border-color:#cfe8c4;background:rgba(60,90,60,.55);outline:none;transform:translateY(-2px)}
#l3 .pk-info{position:absolute;right:3vw;top:15vh;width:min(30vw,460px);min-width:300px;display:flex;gap:18px;align-items:flex-start;z-index:3;background:rgba(8,11,9,.82);border:1px solid rgba(255,255,255,.08);border-top:2px solid var(--pc);padding:16px 18px}
#l3 .pk-in{min-width:0}#l3 .pk-in>small{font-size:10px;letter-spacing:.18em;color:var(--pc)}#l3 .pk-info .l3-name{margin:4px 0 10px}
#l3 .pk-card2{position:absolute;right:3vw;bottom:8vh;width:min(30vw,460px);min-width:300px;z-index:3;background:rgba(8,11,9,.82);border:1px solid rgba(255,255,255,.08);padding:12px 16px;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#l3 .pk-ch{grid-column:1/-1;display:flex;align-items:baseline;gap:12px}#l3 .pk-ch b{font-size:15px;letter-spacing:.08em}#l3 .pk-ch span{font-size:9.5px;letter-spacing:.18em;opacity:.55}
#l3 .pk-w{position:relative;height:76px;text-align:left;background:rgba(20,26,22,.8);border:1px solid rgba(255,255,255,.08);color:#dfe8dc;padding:6px 10px;cursor:pointer;overflow:hidden}
#l3 .pk-w small{display:block;font-size:9px;letter-spacing:.16em;opacity:.6}#l3 .pk-w b{font-size:12px;letter-spacing:.06em}
#l3 .pk-w:hover,#l3 .pk-w:focus{border-color:#a6e08c;outline:none}
#l3 .pk-gun{position:absolute;right:6px;bottom:4px;width:70%;height:44px}#l3 .pk-gun img{width:100%;height:100%;object-fit:contain;filter:grayscale(1) brightness(2) contrast(.6);opacity:.8}
#l3 .pk-row{grid-column:1/-1;display:flex;justify-content:space-between;padding-top:4px}
#l3 .pk-mini{display:flex;flex-direction:column;align-items:center;gap:4px}#l3 .pk-mini i{font-style:normal;font-size:8.5px;letter-spacing:.14em;opacity:.6}#l3 .pk-mini.pv .pk-hex{opacity:1;animation:pkPv .9s ease-in-out infinite alternate}
@keyframes pkPv{to{filter:brightness(1.5)}}
@media (max-width:1400px){#l3 .pk-main{width:30vw}#l3 .pk-info,#l3 .pk-card2{width:min(32vw,420px)}#l3 .pk-info .pk-hex{--px:80px!important}}`;
  document.head.appendChild(st);
})();
window.PK_GET = () => PK; window.PK_OPEN = s => { if (curScreen !== 'loadout') openLoadout('menu'); pkOpen(s); };
