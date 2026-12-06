/* ================================================================== 1.2.166 LOADOUT (owner: "think of 20 more" -> "do all", items 1-5)
   1 PLAYSTYLE TAG on the class card (pfStyle: RUSHER / FLANKER / ANCHOR / MARKSMAN / SUPPORT / ALL-ROUNDER, scored from the guns + perks)
   2 COMPARE CLASSES (#pfCmp overlay from the class card: your class beside any other, green = better, LB/RB or the tabs pick the other)
   3 locked parts show a progress bar to their unlock level (gsplus.js drawer note, pfLockHtml)
   4 FAVOURITE GUNS (star on each weapon select card, PROG.favG) + SORT (PROG.l3sort: default / favourites / gun level / kills / newest)
   5 PERK PREVIEWS: a small looping animation in the perk info panel (PF_ANIM: race lanes, spread rings, sound rings, radar, damage bar, throw arc)
   Wraps pkSide / l3Render / l3Act / l3Close / loadoutTab (all loaded before this file). */
const PFC = { cmp: null };
/* ---------- 1 playstyle */
function pfStyle(c) {
  const P = ARM[c.p] || {}, cat = P.cat, pk = [c.k, c.k2, c.k3], has = k => pk.includes(k), sc = { RUSHER: 0, FLANKER: 0, ANCHOR: 0, MARKSMAN: 0, SUPPORT: 0 };
  if (cat === 'smg') { sc.RUSHER += 3; sc.FLANKER += 2; } if (cat === 'sg') sc.RUSHER += 4; if (cat === 'ar') { sc.SUPPORT += 1; sc.ANCHOR += 1; }
  if (cat === 'lmg') { sc.ANCHOR += 3; sc.SUPPORT += 2; } if (cat === 'sr') sc.MARKSMAN += 4; if (cat === 'mr') { sc.MARKSMAN += 3; sc.ANCHOR += 1; }
  if (has('light')) { sc.RUSHER += 2; sc.FLANKER += 1; } if (has('endure')) sc.RUSHER += 2; if (has('ghost')) sc.FLANKER += 3; if (has('dead')) sc.FLANKER += 2;
  if (has('flak')) { sc.ANCHOR += 1; sc.SUPPORT += 1; } if (has('scavenger')) sc.SUPPORT += 1; if (has('hard')) sc.SUPPORT += 2; if (has('steady')) sc.RUSHER += 1;
  if (has('prowl')) { sc.ANCHOR += 1; sc.MARKSMAN += 1; } if (has('iron')) sc.MARKSMAN += 2; if (has('aware')) sc.ANCHOR += 2; if (has('mask')) sc.ANCHOR += 1; if (has('tough')) sc.RUSHER += 1;
  if (c.fu === 'rush') sc.RUSHER += 1; if (c.fu === 'silence') sc.FLANKER += 1; if (c.fu === 'cover') sc.ANCHOR += 1; if (c.fu === 'ammo') sc.SUPPORT += 1;
  const top = Object.entries(sc).sort((a, b) => b[1] - a[1]), [k, v] = top[0];
  if (v - top[1][1] < 1 && v < 5) return { k: 'ALL-ROUNDER', col: '#cfe8c4', why: 'A bit of everything: no fight is a bad fight for it' };
  const why = {
    RUSHER: `${P.name || 'Close-range gun'} and ${has('light') ? 'LIGHTWEIGHT' : has('endure') ? 'ENDURANCE' : 'fast perks'}: built to run in first`,
    FLANKER: `${has('ghost') ? 'SHADOW' : has('dead') ? 'DEAD SILENCE' : 'quiet perks'} keeps you off their radar: go round the side`,
    ANCHOR: `${P.name || 'A steady gun'} and ${has('aware') ? 'AWARENESS' : 'defensive perks'}: hold a lane and let them come`,
    MARKSMAN: `${P.name || 'A long gun'} for picks across the map${has('iron') ? ', IRON SKIN keeps the aim steady' : ''}`,
    SUPPORT: `${has('hard') ? 'HARDWIRED streaks' : 'Ammo and streaks'} for the team: stay behind the push`,
  }[k];
  return { k, col: { RUSHER: '#ff8a4a', FLANKER: '#b88aff', ANCHOR: '#3ab8ff', MARKSMAN: '#ffd24a', SUPPORT: '#7dff9a' }[k], why };
}
const _pfSide = pkSide;
pkSide = function () {
  const r = _pfSide.apply(this, arguments);
  try {
    const c = activeClass(), s = pfStyle(c), h = document.querySelector('#pkClass .pk-ch');
    if (h) h.insertAdjacentHTML('beforeend', `<em class="pf-tag" style="--sc:${s.col}" title="${l3Esc(s.why)}">${s.k}</em><button class="pf-cmpb" data-l3="pfcmp">COMPARE</button><div class="pf-why">${l3Esc(s.why)}</div>`);
    pfAnim();
  } catch (e) { reportError(e); }
  return r;
};
/* ---------- 2 compare classes */
function pfCol(c, o, side) {
  const P = ARM[c.p], Sx = ARM[c.s], b = P ? l3Bars(computeStats(P)) : [0, 0, 0, 0, 0, 0], ob = o && ARM[o.p] ? l3Bars(computeStats(ARM[o.p])) : b, st = pfStyle(c);
  const same = (x, y) => x === y ? ' same' : ' diff';
  const row = (lab, v, ov) => `<div class="pf-r${o ? same(v, ov) : ''}"><span>${lab}</span><b>${l3Esc(v || '—')}</b></div>`;
  return `<div class="pf-col ${side}"><div class="pf-cn">${l3Esc(c.name)}<em class="pf-tag" style="--sc:${st.col}">${st.k}</em></div>` +
    `<div class="pf-gun">${P ? pkThumb(P.id) : ''}<b>${P ? l3Esc(P.name) : ''}</b></div>` +
    L3_BARN.map((n, i) => { const d = b[i] - ob[i], cl = !o || Math.abs(d) < 0.01 ? '' : d > 0 ? ' up' : ' dn';
      return `<div class="pf-bar${cl}"><span>${n}</span><div><i style="width:${(b[i] * 100).toFixed(1)}%"></i></div><small>${Math.round(b[i] * 100)}</small></div>`; }).join('') +
    row('SECONDARY', Sx && Sx.name, o && ARM[o.s] && ARM[o.s].name) +
    PK_SLOTS.map(s => row(s.n, pkName(c, s.k), o && pkName(o, s.k))).join('') + '</div>';
}
function pfCmpRender() {
  let ov = $('pfCmp'); if (PFC.cmp === null) { if (ov) ov.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.id = 'pfCmp'; ($('l3') || document.body).appendChild(ov);
    ov.addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (!b) return; const a = b.dataset.pf; if (a === 'x') pfCmpClose(); else { PFC.cmp = +a; sfx.ui(); pfCmpRender(); } }); }
  if (PFC.cmp === ACTIVE_CLASS) PFC.cmp = (ACTIVE_CLASS + 1) % CLASSES.length;
  const a = activeClass(), b = CLASSES[PFC.cmp];
  ov.innerHTML = `<div class="pf-box"><div class="pf-h"><b>COMPARE CLASSES</b><span>GREEN = BETTER · RED = WORSE · HIGHLIGHT = DIFFERENT</span><button data-pf="x">✕ CLOSE</button></div>` +
    `<div class="pf-pick"><span class="l3-pill">LB</span>${CLASSES.map((k, i) => i === ACTIVE_CLASS ? '' : `<button class="${i === PFC.cmp ? 'on' : ''}" data-pf="${i}">${l3Esc(k.name)}</button>`).join('')}<span class="l3-pill">RB</span></div>` +
    `<div class="pf-cols">${pfCol(a, b, 'l')}<div class="pf-vs">VS</div>${pfCol(b, a, 'r')}</div></div>`;
}
function pfCmpOpen() { PFC.cmp = (ACTIVE_CLASS + 1) % CLASSES.length; sfx.ui(); pfCmpRender(); }
function pfCmpClose() { PFC.cmp = null; pfCmpRender(); try { sfx.ui(); } catch (e) {} }
function pfCmpStep(d) { let i = PFC.cmp; for (let n = 0; n < CLASSES.length; n++) { i = (i + d + CLASSES.length) % CLASSES.length; if (i !== ACTIVE_CLASS) break; } PFC.cmp = i; sfx.ui(); pfCmpRender(); }
/* ---------- 4 favourites + sort */
const PF_SORTS = [['def', 'DEFAULT'], ['fav', 'FAVOURITES'], ['lv', 'GUN LEVEL'], ['kills', 'KILLS'], ['new', 'NEWEST']];
const pfFav = id => !!(PROG.favG && PROG.favG.includes(id));
function pfKills(id) { try { return (PROG.grind && PROG.grind[id] && PROG.grind[id].k) || 0; } catch (e) { return 0; } }
function pfLv(id) { try { return typeof gsLevel === 'function' ? gsLevel(id) : 1; } catch (e) { return 1; } }
function pfSortKey(id) { const i = ARMORY.findIndex(d => d.id === id), s = PROG.l3sort || 'def', f = pfFav(id) ? 1 : 0;
  if (s === 'fav') return [-f, i]; if (s === 'lv') return [-pfLv(id), -f, i]; if (s === 'kills') return [-pfKills(id), -f, i]; if (s === 'new') return [-i]; return [i]; }
function pfDecorate() {
  const list = document.querySelector('#l3 .l3-list'); if (!list || L3.mode !== 'ws') return;
  const cards = [...list.querySelectorAll('.l3-card')], cnt = list.querySelector('.l3-count');
  for (const b of cards) { const id = b.dataset.l3.slice(3); if (b.querySelector('.pf-star')) continue;
    b.insertAdjacentHTML('beforeend', `<span class="pf-star${pfFav(id) ? ' on' : ''}" data-l3="fav:${id}" title="FAVOURITE">${pfFav(id) ? '★' : '☆'}</span><span class="pf-lv">LV ${pfLv(id)}</span>`); }
  cards.sort((x, y) => { const a = pfSortKey(x.dataset.l3.slice(3)), b = pfSortKey(y.dataset.l3.slice(3)); for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; });
  for (const b of cards) list.insertBefore(b, cnt);
  if (!list.querySelector('.pf-sort')) list.insertAdjacentHTML('afterbegin', `<div class="pf-sort"><span>SORT</span>${PF_SORTS.map(([k, n]) => `<button class="${(PROG.l3sort || 'def') === k ? 'on' : ''}" data-l3="srt:${k}">${n}</button>`).join('')}</div>`);
}
const _pfR = l3Render;
l3Render = function () { const r = _pfR.apply(this, arguments); try { pfDecorate(); } catch (e) { reportError(e); } if (PFC.cmp !== null && L3.mode === 'pk') pfCmpRender(); else if (PFC.cmp !== null) { PFC.cmp = null; pfCmpRender(); } return r; };
const _pfAct = l3Act;
l3Act = function (a, el) {
  const s = String(a), [k, v] = s.split(':');
  if (k === 'fav') { PROG.favG = PROG.favG || []; const i = PROG.favG.indexOf(v); if (i >= 0) PROG.favG.splice(i, 1); else PROG.favG.push(v); try { saveProg(); } catch (e) {} sfx.ui(); l3Render(); return; }
  if (k === 'srt') { PROG.l3sort = v; try { saveProg(); } catch (e) {} sfx.ui(); l3Render(); setTimeout(() => { const f = document.querySelector(`#l3 [data-l3="srt:${v}"]`); if (f) f.focus(); }, 0); return; }
  if (k === 'pfcmp') { pfCmpOpen(); return; }
  return _pfAct.apply(this, arguments);
};
const _pfClose = l3Close;
l3Close = function () { if (PFC.cmp !== null) { pfCmpClose(); return; } return _pfClose.apply(this, arguments); };
const _pfTab = loadoutTab;
loadoutTab = function (dd) { if (curScreen === 'loadout' && PFC.cmp !== null) { pfCmpStep(dd); return; } return _pfTab.apply(this, arguments); };
const _pfThumb = thumbTick;
thumbTick = function () { const r = _pfThumb.apply(this, arguments);
  if (PFC.cmp !== null) for (const el of document.querySelectorAll('#pfCmp [data-l3th]')) if (!el.firstChild) { const th = gunThumb(el.dataset.l3th); if (th) el.innerHTML = `<img src="${th}" alt="">`; }
  return r; };
/* ---------- 3 locked part progress */
function pfLockHtml(d, a) {
  const lv = gsPartLv(d, a), k = gsKills(d.id), need = gsNeed(lv), f = clamp(k / Math.max(1, need), 0, 1), left = Math.max(0, need - k);
  return `<span class="gs-lock">LOCKED · GUN LEVEL ${lv} · ${left} MORE KILL${left === 1 ? '' : 'S'}</span><span class="pf-lk"><i style="width:${(f * 100).toFixed(1)}%"></i></span>`;
}
/* ---------- 5 perk previews */
// [kind, label, base, with]: race = time bars (lower is faster), shake = crosshair, rings = sound, radar, dmg = damage taken bar, arc = thrown
const PF_ANIM = {
  light: ['race', 'MOVE SPEED', 1, 1 / 1.07], endure: ['race', 'SPRINT TO FIRE', 1, 0.6], prowl: ['race', 'AIMED MOVE', 1, 1 / 1.35], quick: ['race', 'RELOAD', 1, 0.8],
  amped: ['race', 'WEAPON SWAP', 1, 0.65], hard: ['race', 'STREAK POINTS', 1, 1 / 1.2], tough: ['race', 'HEALTH BACK', 5, 3], scavenger: ['race', 'AMMO REFILL', 1, 0.5],
  steady: ['shake', 'HIP-FIRE SPREAD', 1, 0.75], iron: ['shake', 'FLINCH WHEN HIT', 1, 0.3], dead: ['rings', 'YOUR FOOTSTEPS', 1, 0.15], aware: ['rings', 'ENEMY FOOTSTEPS', 1, 1.7],
  ghost: ['radar', 'ON ENEMY RADAR', 1, 0], flak: ['dmg', 'BLAST DAMAGE', 1, 0.65], mask: ['dmg', 'STUN EFFECT', 1, 0.35],
};
function pfAnimHtml(id) {
  const fu = PK.slot === 'fu', a = PF_ANIM[id] || ['arc', fu ? 'FIELD UPGRADE' : PK.slot === 'e' ? 'THROW' : 'EFFECT', 1, 1], [kind, lab, b, w] = a, col = pkSlot(PK.slot).col;
  const lane = (n, k, on) => `<div class="pf-ln${on ? ' on' : ''}"><small>${n}</small><div><i style="animation-duration:${(1.4 * k).toFixed(2)}s"></i></div></div>`;
  let body = '';
  if (kind === 'race') body = lane('WITHOUT', b / Math.max(b, w) * (b === 5 ? 1.6 : 1), 0) + lane('WITH', w / Math.max(b, w) * (b === 5 ? 1.6 : 1), 1);
  else if (kind === 'shake') body = `<div class="pf-two"><span><i class="pf-x" style="--s:${b}"></i><small>WITHOUT</small></span><span class="on"><i class="pf-x" style="--s:${w}"></i><small>WITH</small></span></div>`;
  else if (kind === 'rings') body = `<div class="pf-two"><span><i class="pf-rg" style="--s:${Math.min(1.4, b)}"></i><small>WITHOUT</small></span><span class="on"><i class="pf-rg" style="--s:${Math.min(1.4, w)}"></i><small>WITH</small></span></div>`;
  else if (kind === 'radar') body = `<div class="pf-two"><span><i class="pf-rd"><em></em></i><small>WITHOUT</small></span><span class="on"><i class="pf-rd off"><em></em></i><small>WITH</small></span></div>`;
  else if (kind === 'dmg') body = `<div class="pf-ln"><small>WITHOUT</small><div><i class="dm" style="--w:${b * 100}%"></i></div></div><div class="pf-ln on"><small>WITH</small><div><i class="dm" style="--w:${w * 100}%"></i></div></div>`;
  else body = `<div class="pf-arc${fu ? ' fu' : ''}"><i></i><em></em></div>`;
  return `<div class="pf-anim" style="--pc:${col}"><b>${lab}</b>${body}</div>`;
}
function pfAnim() {
  const info = $('pkInfo'); if (!info) return; const c = activeClass(), cur = pkCur(c, PK.slot), id = PK.hov || cur, inn = info.querySelector('.pk-in');
  if (inn && !inn.querySelector('.pf-anim')) inn.insertAdjacentHTML('beforeend', pfAnimHtml(id));
}
(function () {
  const st = document.createElement('style');
  st.textContent = `#l3 .pf-tag{font-style:normal;font-size:10px;letter-spacing:.16em;padding:3px 8px;border:1px solid var(--sc);color:var(--sc);background:color-mix(in srgb,var(--sc) 14%,transparent)}
#l3 .pk-ch .pf-cmpb{margin-left:auto;font:600 10px/1 var(--fb,sans-serif);letter-spacing:.14em;padding:5px 10px;background:rgba(40,60,44,.8);border:1px solid rgba(180,240,170,.35);color:#dfe8dc;cursor:pointer}
#l3 .pk-ch .pf-cmpb:hover,#l3 .pk-ch .pf-cmpb:focus{border-color:#cfe8c4;background:rgba(70,110,70,.7);outline:none}
#l3 .pk-ch{flex-wrap:wrap}#l3 .pf-why{flex-basis:100%;font-size:10.5px;letter-spacing:.04em;opacity:.65;margin-top:-4px}
#l3 .l3-card .pf-star{position:absolute;right:8px;top:6px;font-size:16px;line-height:1;color:#8a9a88;cursor:pointer;z-index:2;padding:2px 4px}
#l3 .l3-card .pf-star.on{color:#ffd24a;text-shadow:0 0 6px rgba(255,210,74,.6)}#l3 .l3-card .pf-star:hover{color:#ffe9a0}
#l3 .l3-card .pf-lv{position:absolute;left:12px;bottom:6px;font-size:9px;letter-spacing:.14em;opacity:.55;z-index:2}
#l3 .pf-sort{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:0 0 8px}#l3 .pf-sort span{font-size:9px;letter-spacing:.16em;opacity:.55;margin-right:4px}
#l3 .pf-sort button{font-size:9px;letter-spacing:.12em;padding:4px 7px;background:rgba(20,26,22,.78);border:1px solid rgba(255,255,255,.1);color:#cfdccb;cursor:pointer}
#l3 .pf-sort button.on{background:rgba(70,140,70,.5);border-color:#a6e08c;color:#fff}#l3 .pf-sort button:hover,#l3 .pf-sort button:focus{border-color:#cfe8c4;outline:none}
#l3 .pf-lk{display:block;height:3px;margin-top:4px;background:rgba(255,255,255,.12)}#l3 .pf-lk i{display:block;height:100%;background:linear-gradient(90deg,#c98a2a,#ffc36a)}
#pfCmp{position:absolute;inset:0;z-index:20;background:rgba(4,7,5,.82);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(3px)}
#pfCmp .pf-box{width:min(1100px,92vw);max-height:90vh;overflow:auto;background:#0b100c;border:1px solid rgba(180,240,170,.18);border-top:2px solid #7dff9a;padding:18px 22px;color:#dfe8dc}
#pfCmp .pf-h{display:flex;align-items:baseline;gap:16px}#pfCmp .pf-h b{font:600 24px/1 var(--fh,sans-serif);letter-spacing:.08em}#pfCmp .pf-h span{font-size:10px;letter-spacing:.14em;opacity:.55}
#pfCmp button{font:600 11px/1 var(--fb,sans-serif);letter-spacing:.12em;padding:6px 12px;background:rgba(20,26,22,.85);border:1px solid rgba(255,255,255,.12);color:#dfe8dc;cursor:pointer}
#pfCmp button:hover,#pfCmp button:focus,#pfCmp button.on{border-color:#a6e08c;background:rgba(70,140,70,.5);outline:none}#pfCmp .pf-h button{margin-left:auto}
#pfCmp .pf-pick{display:flex;gap:6px;align-items:center;margin:14px 0}#pfCmp .l3-pill{font-size:9px;padding:3px 6px;border:1px solid rgba(255,255,255,.25);border-radius:9px;opacity:.6}
#pfCmp .pf-cols{display:grid;grid-template-columns:1fr 50px 1fr;gap:10px}#pfCmp .pf-vs{align-self:center;text-align:center;font:700 22px var(--fh,sans-serif);opacity:.4}
#pfCmp .pf-col{background:rgba(18,24,20,.8);border:1px solid rgba(255,255,255,.07);padding:12px 14px}
#pfCmp .pf-cn{display:flex;gap:10px;align-items:center;font:600 18px/1 var(--fh,sans-serif);letter-spacing:.06em;margin-bottom:8px}
#pfCmp .pf-tag{font-style:normal;font-size:9.5px;letter-spacing:.16em;padding:3px 7px;border:1px solid var(--sc);color:var(--sc)}
#pfCmp .pf-gun{position:relative;height:74px;margin-bottom:8px;border-bottom:1px solid rgba(255,255,255,.06)}#pfCmp .pf-gun b{position:absolute;left:0;top:0;font-size:12px;letter-spacing:.08em}
#pfCmp .pk-gun{position:absolute;right:0;bottom:2px;width:75%;height:60px}#pfCmp .pk-gun img{width:100%;height:100%;object-fit:contain;filter:grayscale(1) brightness(2) contrast(.6);opacity:.85}
#pfCmp .pf-bar{display:grid;grid-template-columns:90px 1fr 30px;gap:8px;align-items:center;font-size:9.5px;letter-spacing:.12em;margin:4px 0}
#pfCmp .pf-bar div{height:5px;background:rgba(255,255,255,.08)}#pfCmp .pf-bar i{display:block;height:100%;background:#cfe8c4}
#pfCmp .pf-bar.up i{background:#5fdc6a}#pfCmp .pf-bar.up small{color:#5fdc6a}#pfCmp .pf-bar.dn i{background:#ff5a4a}#pfCmp .pf-bar.dn small{color:#ff5a4a}
#pfCmp .pf-r{display:flex;justify-content:space-between;gap:10px;font-size:11px;padding:5px 6px;margin-top:4px;border-left:2px solid transparent}
#pfCmp .pf-r span{font-size:9.5px;letter-spacing:.14em;opacity:.6}#pfCmp .pf-r.diff{background:rgba(255,210,74,.08);border-left-color:#ffd24a}
#l3 .pf-anim{margin-top:12px;padding:8px 10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06)}#l3 .pf-anim>b{display:block;font-size:9.5px;letter-spacing:.16em;color:var(--pc);margin-bottom:6px}
#l3 .pf-ln{display:grid;grid-template-columns:58px 1fr;gap:8px;align-items:center;margin:4px 0}#l3 .pf-ln small{font-size:8.5px;letter-spacing:.14em;opacity:.55}#l3 .pf-ln.on small{opacity:1;color:var(--pc)}
#l3 .pf-ln div{height:6px;background:rgba(255,255,255,.07);overflow:hidden}#l3 .pf-ln div i{display:block;height:100%;width:0;background:#8a9a88;animation:pfRace linear infinite}#l3 .pf-ln.on div i{background:var(--pc)}
#l3 .pf-ln div i.dm{width:var(--w);animation:pfDm 1.6s ease-out infinite}
@keyframes pfRace{0%{width:0}85%{width:100%}100%{width:100%}}@keyframes pfDm{0%{width:0}40%{width:var(--w)}100%{width:var(--w)}}
#l3 .pf-two{display:flex;gap:24px;justify-content:center}#l3 .pf-two>span{display:flex;flex-direction:column;align-items:center;gap:4px;width:70px}#l3 .pf-two small{font-size:8.5px;letter-spacing:.14em;opacity:.55}#l3 .pf-two .on small{opacity:1;color:var(--pc)}
#l3 .pf-x{position:relative;width:46px;height:46px}#l3 .pf-x:before{content:"";position:absolute;left:50%;top:50%;width:calc(36px * var(--s));height:calc(36px * var(--s));border:2px solid #8a9a88;border-radius:50%;transform:translate(-50%,-50%);animation:pfShake .35s ease-in-out infinite alternate}
#l3 .on .pf-x:before{border-color:var(--pc)}@keyframes pfShake{from{margin-left:calc(-3px * var(--s))}to{margin-left:calc(3px * var(--s))}}
#l3 .pf-rg{position:relative;width:46px;height:46px}#l3 .pf-rg:before,#l3 .pf-rg:after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;border:2px solid #8a9a88;border-radius:50%;transform:translate(-50%,-50%) scale(1);animation:pfRing 1.4s ease-out infinite}
#l3 .pf-rg:after{animation-delay:.7s}#l3 .on .pf-rg:before,#l3 .on .pf-rg:after{border-color:var(--pc)}@keyframes pfRing{to{transform:translate(-50%,-50%) scale(calc(7 * var(--s)));opacity:0}}
#l3 .pf-rd{position:relative;width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.25);overflow:hidden;background:conic-gradient(from 0deg,rgba(125,255,154,.35),transparent 25%);animation:pfSpin 2s linear infinite}
#l3 .pf-rd em{position:absolute;left:62%;top:30%;width:7px;height:7px;border-radius:50%;background:#ff5a4a;animation:pfBlip 2s linear infinite}#l3 .pf-rd.off em{display:none}
@keyframes pfSpin{to{background:conic-gradient(from 360deg,rgba(125,255,154,.35),transparent 25%)}}@keyframes pfBlip{0%,20%{opacity:0}25%{opacity:1}70%{opacity:.2}100%{opacity:0}}
#l3 .pf-arc{position:relative;height:46px}#l3 .pf-arc i{position:absolute;left:6%;bottom:6px;width:8px;height:8px;border-radius:50%;background:var(--pc);animation:pfThrow 1.6s cubic-bezier(.3,.6,.6,1) infinite}
#l3 .pf-arc em{position:absolute;right:10%;bottom:2px;width:10px;height:10px;border-radius:50%;border:2px solid var(--pc);opacity:0;animation:pfBoom 1.6s ease-out infinite}
#l3 .pf-arc.fu i{left:46%;animation:pfPulse 1.6s ease-in-out infinite}#l3 .pf-arc.fu em{right:auto;left:calc(46% - 1px);animation-delay:.3s}
@keyframes pfThrow{0%{left:6%;bottom:6px;opacity:1}50%{bottom:38px}80%{left:84%;bottom:4px;opacity:1}81%,100%{opacity:0;left:84%;bottom:4px}}
@keyframes pfBoom{0%,78%{opacity:0;transform:scale(.5)}82%{opacity:1}100%{opacity:0;transform:scale(4)}}@keyframes pfPulse{50%{transform:scale(1.6)}}`;
  document.head.appendChild(st);
})();
window.PF_GET = () => PFC; window.PF_STYLE = c => pfStyle(c || activeClass());
