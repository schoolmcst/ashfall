/* ================================================================== GUNSMITH PLUS (1.2.155)
   The owner said "do it all" to these follow-ups to the new weapon select / gunsmith (loadout3.js):
   1. SAVED BUILDS: up to 5 named builds per gun (PROG.blds[gun] = [{n, a: {slot: part}}]), a BUILDS drawer in the gunsmith
      (SAVE CURRENT, LOAD, SHARE = a DZB1- code copied, DELETE, PASTE CODE).
   2. TEST FIRE: from the gunsmith, straight into THE STASH YARD with that gun; leaving the match goes back to the gunsmith
      (GS.tf holds the row). The range shows the damage band of the target you aim at (item 11, gsBandTick).
   3. GUN LEVELS: a gun's level comes from its kills (grindStat(gun).k: level L needs 5 * L * (L - 1) / 2 kills, top level
      GS_MAXLV). Every non-factory part has an unlock level (gsPartLv: round robin over the slots, levels 2..GS_TOPPART).
      Locked parts can be previewed but not equipped; parts a player already had on a gun when this version first ran
      stay unlocked (PROG.gsKeep). RANDOM BUILD and loading a build skip locked parts. The header shows the level bar.
   4. PIN: in weapon select PIN (P) keeps a gun; the ADVANCED panel then shows the pinned gun and the hovered (or equipped)
      gun side by side in two columns.
   ================================================================== */
const GS = { pin: null, tf: null, name: '', band: null };
const GS_MAXLV = 20, GS_TOPPART = 12, GS_NB = 5, GS_PRE = 'DZB1-';
const gsNeed = L => 5 * L * (L - 1) / 2;
function gsKills(gun) { try { return (PROG.grind && PROG.grind[gun] && PROG.grind[gun].k) || 0; } catch (e) { return 0; } }
function gsLevel(gun) { const k = gsKills(gun); let L = 1; while (L < GS_MAXLV && k >= gsNeed(L + 1)) L++; return L; }
const GS_PLV = {};
function gsPartLv(def, a) {
  if (!def || !a) return 1;
  let m = GS_PLV[def.id];
  if (!m) {
    m = GS_PLV[def.id] = {}; const per = slotsFor(def).map(s => attFor(def, s).filter(x => x !== stockFor(def, s))), all = [];
    for (let i = 0; per.some(l => l[i]); i++) for (const l of per) if (l[i]) all.push(l[i]);
    all.forEach((x, i) => { m[x.id] = 2 + Math.floor(i * (GS_TOPPART - 1) / Math.max(1, all.length)); });
  }
  return m[a.id] || 1;
}
function gsLocked(def, a) {
  if (!def || !a || a === stockFor(def, a.slot)) return false;
  if (window.GS_ALL) return false;
  const keep = PROG.gsKeep && PROG.gsKeep[def.id]; if (keep && keep.includes(a.id)) return false;
  return gsLevel(def.id) < gsPartLv(def, a);
}
// old saves: whatever is already on a gun stays
(function gsGrandfather() {
  try { if (PROG.gsKeep) return; PROG.gsKeep = {};
    for (const id in ATTS) { const o = ATTS[id]; if (!o || typeof o !== 'object' || !ARM[id]) continue; PROG.gsKeep[id] = Object.values(o).filter(v => typeof v === 'string'); }
    saveProg(); } catch (e) {}
})();
function gsLvHtml(d) {
  const L = gsLevel(d.id), k = gsKills(d.id), a = gsNeed(L), b = gsNeed(L + 1), f = L >= GS_MAXLV ? 1 : (k - a) / (b - a);
  const next = slotsFor(d).flatMap(s => attFor(d, s)).filter(x => gsLocked(d, x)).sort((x, y) => gsPartLv(d, x) - gsPartLv(d, y))[0];
  return `<div class="gs-lv"><b>GUN LEVEL ${L}</b><div><i style="width:${(f * 100).toFixed(1)}%"></i></div><small>${L >= GS_MAXLV ? 'MAX LEVEL' : `${k} / ${b} KILLS`}${next ? ` · NEXT: ${l3Esc(next.name)} AT LEVEL ${gsPartLv(d, next)}` : ' · EVERY PART UNLOCKED'}</small></div>`;
}
/* ---------- saved builds */
const gsBuilds = gun => { PROG.blds = PROG.blds || {}; return PROG.blds[gun] || (PROG.blds[gun] = []); };
function gsCode(gun, a) { return GS_PRE + btoa(unescape(encodeURIComponent(JSON.stringify({ g: gun, a })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function gsReadCode(code) {
  code = String(code || '').trim(); if (!code.toUpperCase().startsWith(GS_PRE)) return null;
  try { let b = code.slice(GS_PRE.length).replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; const o = JSON.parse(decodeURIComponent(escape(atob(b)))); return o && ARM[o.g] && o.a && typeof o.a === 'object' ? o : null; } catch (e) { return null; }
}
// put a build on a gun: parts that do not fit, are locked or go past 5 are skipped; returns [put on, skipped]
function gsApply(def, a) {
  const out = {}; let n = 0, skip = 0;
  for (const s of slotsFor(def)) { const x = a && ATT_BY_ID[a[s]]; if (!x) continue;
    if (x.slot !== s || !(attOK(x, def) || x === stockFor(def, s)) || gsLocked(def, x) || (x !== stockFor(def, s) && n >= GB_PICKS)) { skip++; continue; }
    out[s] = x.id; if (x !== stockFor(def, s)) n++; }
  ATTS[def.id] = out; saveClasses(); WEAPONS.forEach((w, i) => { if (w.def === def && !w.factory) applyLoadout(i); });
  return [n, skip];
}
const gsNow = d => { const o = {}; for (const s of slotsFor(d)) { const a = equipped(d, s); if (a !== stockFor(d, s)) o[s] = a.id; } return o; };
function gsBuildsHtml(d) {
  const L = gsBuilds(d.id);
  return `<div class="l3-dh"><b>SAVED BUILDS</b><span>${L.length} / ${GS_NB} FOR THE ${l3Esc(d.name)}</span><button class="l3-x" data-l3="x" data-close="1">‹ BACK</button></div><div class="l3-items">` +
    `<div class="gs-new"><input id="gsName" maxlength="18" placeholder="NAME THIS BUILD" value="${l3Esc(GS.name)}"><button class="l3-btn" data-l3="gs:save"${L.length >= GS_NB ? ' disabled' : ''}>SAVE CURRENT</button></div>` +
    L.map((b, i) => { const parts = Object.values(b.a || {}).map(id => ATT_BY_ID[id]).filter(Boolean);
      return `<div class="l3-it gs-b" data-l3h="gsb${i}"><b>${l3Esc(b.n)}</b><small>${parts.length} PARTS</small><div class="gs-parts">${parts.map(p => `<span${gsLocked(d, p) ? ' class="lk"' : ''}>${l3Esc(p.name)}</span>`).join('') || '<span>FACTORY</span>'}</div>` +
        `<div class="gs-bb"><button class="l3-btn" data-l3="gs:load:${i}">LOAD</button><button class="l3-btn" data-l3="gs:share:${i}">SHARE</button><button class="l3-btn" data-l3="gs:del:${i}">DELETE</button></div></div>`; }).join('') +
    (L.length ? '' : '<div class="l3-empty">NO SAVED BUILDS YET: PUT PARTS ON, NAME IT, SAVE CURRENT</div>') +
    `<div class="gs-new paste"><input id="gsPaste" placeholder="${GS_PRE}…  PASTE A FRIEND'S BUILD"><button class="l3-btn" data-l3="gs:paste">LOAD CODE</button></div><div class="gs-msg" id="gsMsg"></div></div>`;
}
function gsMsg(t) { const m = $('gsMsg'); if (m) m.textContent = t; try { toast2(t); } catch (e) {} }
/* ---------- test fire */
function gsTestFire() {
  const prim = loRow === 'p' || loRow === 'pa', d = l3Def();
  GS.tf = { row: prim ? 'pa' : 'sa', gun: d.id };
  try { initAudio(); } catch (e) {}
  startRange();
  if (!prim) try { switchWeapon(1); G.swapT = 0; } catch (e) {}
  try { showBanner('TEST FIRE', `${d.name} · LEAVE THE MATCH TO GO BACK TO THE GUNSMITH`); } catch (e) {}
}
const _gsToMenu = toMenu;
toMenu = function () {
  const tf = GS.tf; GS.tf = null; const r = _gsToMenu.apply(this, arguments);
  if (tf) try { openLoadout('menu'); l3Open('gs', tf.row); } catch (e) { reportError(e); }
  return r;
};
// the range: which damage band the target under the crosshair is in
function gsBandTick() {
  let el = $('gsBand');
  const on = M && M.mode === 'range' && G.state === 'playing' && RG.on;
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'gsBand'; ($('hud') || document.body).appendChild(el); }
  const w = WEAPONS[G.cur]; let best = null;
  if (w && w.bands && !w.def.proj && w.def.cat !== 'la') {
    const cd = camera.getWorldDirection(new THREE.Vector3()), cp = camera.getWorldPosition(new THREE.Vector3()), fx = cd.x, fy = cd.y, fz = cd.z;
    for (const e of RG.dummies) { if (!e || !e.group) continue; const p = e.group.position, dx = p.x - cp.x, dy = p.y + 1.2 - cp.y, dz = p.z - cp.z, L = Math.hypot(dx, dy, dz);
      const c = (dx * fx + dy * fy + dz * fz) / L; if (c > 0.993 && (!best || L < best.L)) best = { L, e }; }
  }
  if (!best) { el.style.display = 'none'; GS.band = null; return; }
  const k = gbFallAt(w, best.L), bi = w.bands.findIndex(b => best.L <= b[0]), band = bi < 0 ? w.bands.length - 1 : bi;
  const per = w.def.cat === 'sg' ? w.pellets * (w.def.sgF || 0.7) : 1, n = Math.max(1, Math.ceil(GB_HP / (w.dmg * k * per) - 1e-9));
  GS.band = { m: Math.round(best.L), band, n };
  const html = `<b>${Math.round(best.L)} M</b><span>BAND ${band + 1} / ${w.bands.length}</span><span>${n} ${w.def.cat === 'sg' ? 'SHOT' : 'HIT'}${n === 1 ? '' : 'S'} TO KILL</span><i>${w.bands.map((b, i) => `<em class="${i === band ? 'on' : ''}"></em>`).join('')}</i>`;
  if (el._h !== html) { el._h = html; el.innerHTML = html; } el.style.display = 'flex';
}
const _gsRangeTick = rangeTick;
rangeTick = function (dt) { const r = _gsRangeTick.apply(this, arguments); try { gsBandTick(); } catch (e) {} return r; };
const _gsClearMatch = clearMatch;
clearMatch = function () { const el = $('gsBand'); if (el) el.style.display = 'none'; return _gsClearMatch.apply(this, arguments); };
/* ---------- wrappers on the gunsmith */
const _gsDrawer = l3Drawer;
l3Drawer = function () {
  const dr = $('l3Dr'), d = l3Def();
  if (dr && L3.drawer === 'builds') { dr.innerHTML = gsBuildsHtml(d); return; }
  const r = _gsDrawer.apply(this, arguments);
  if (dr && L3.drawer && !['camo', 'sticker', 'charm'].includes(L3.drawer)) for (const b of dr.querySelectorAll('.l3-it.att[data-l3h]')) {
    const a = ATT_BY_ID[b.dataset.l3h]; if (!gsLocked(d, a)) continue;
    b.classList.add('lock', 'gslk'); b.insertAdjacentHTML('beforeend', typeof pfLockHtml === 'function' ? pfLockHtml(d, a) : `<span class="gs-lock">🔒 UNLOCKS AT GUN LEVEL ${gsPartLv(d, a)}</span>`);
  }
  return r;
};
const _gsRender = l3Render;
l3Render = function () {
  const r = _gsRender.apply(this, arguments);
  try {
    const h = $('l3'); if (!h || !L3.mode) return r; const d = l3Def();
    if (L3.mode === 'gs') {
      const acts = h.querySelector('.l3-acts'); if (acts && !acts.querySelector('[data-l3="gs:builds"]'))
        acts.insertAdjacentHTML('afterbegin', `<button class="l3-btn gs-tf" data-l3="gs:tf">TEST FIRE <em>F</em></button><button class="l3-btn${L3.drawer === 'builds' ? ' on' : ''}" data-l3="gs:builds">BUILDS <em>B</em></button>`);
      const left = h.querySelector('.l3-left'); if (left && !left.querySelector('.gs-lv')) left.insertAdjacentHTML('afterbegin', gsLvHtml(d));
      const ft = h.querySelector('.l3-foot'); if (ft && !ft.querySelector('.gs-fk')) ft.insertAdjacentHTML('afterbegin', '<span class="gs-fk"><em>F</em>TEST FIRE</span><span><em>B</em>BUILDS</span>');
    } else {
      const ft = h.querySelector('.l3-foot'); if (ft && !ft.querySelector('.gs-fk')) ft.insertAdjacentHTML('afterbegin', `<span class="gs-fk"><em>P</em>${GS.pin ? 'UNPIN' : 'PIN TO COMPARE'}</span>`);
    }
    h.classList.toggle('gspin', !!(GS.pin && L3.mode === 'ws' && L3.adv));
  } catch (e) { reportError(e); }
  return r;
};
const _gsSide = l3Side;
l3Side = function () {
  const r = _gsSide.apply(this, arguments);
  try {
    const info = $('l3Info'); if (L3.mode === 'ws' && info && !info.querySelector('.gs-pinb')) {
      const g = loPrevW || l3Def(), on = GS.pin === g.id;
      info.insertAdjacentHTML('beforeend', `<button class="l3-btn wide gs-pinb${on ? ' on' : ''}" data-l3="gs:pin:${g.id}">${on ? '📌 PINNED · CLICK TO UNPIN' : GS.pin ? 'PIN THIS ONE INSTEAD' : 'PIN TO COMPARE'}</button>`);
      if (GS.pin && ARM[GS.pin]) info.insertAdjacentHTML('afterbegin', `<div class="gs-pinned">📌 ${l3Esc(ARM[GS.pin].name)}</div>`);
    }
  } catch (e) { reportError(e); }
  return r;
};
const _gsAdv = l3AdvFill;
l3AdvFill = function () {
  const el = $('l3Adv');
  if (!(el && L3.mode === 'ws' && GS.pin && ARM[GS.pin])) return _gsAdv.apply(this, arguments);
  const pd = ARM[GS.pin], od = loPrevW && loPrevW !== pd ? loPrevW : l3Def() !== pd ? l3Def() : null, ps = computeStats(pd);
  if (!od) { el.innerHTML = `<div class="l3-advh">📌 ${l3Esc(pd.name)}<span>HOVER ANOTHER GUN TO COMPARE</span></div>` + (ps.blast ? '' : dmgRangeHtml(ps, null)) + advStatsHtml(ps, null) + gbStatsHtml(ps, pd); return; }
  const os = computeStats(od), col = (d, s, o) => `<div class="gs-col"><div class="gs-ch">${d === pd ? '📌 ' : ''}${l3Esc(d.name)}</div>${s.blast ? '' : dmgRangeHtml(s, null)}${advStatsHtml(o, s)}${l3BtkLine(s, d) ? `<div class="l3-meta">${l3BtkLine(s, d)}</div>` : ''}</div>`;
  el.innerHTML = `<div class="l3-advh">SIDE BY SIDE<span>GREEN = BETTER THAN THE OTHER</span></div><div class="gs-cols">${col(pd, ps, os)}${col(od, os, ps)}</div>`;
};
const _gsAct = l3Act;
l3Act = function (a, el) {
  const d = l3Def(), p = String(a).split(':');
  if (p[0] === 'att') { const x = ATT_BY_ID[p[1]]; if (x && gsLocked(d, x)) { sfx.click(); try { showBanner('LOCKED', `${x.name} unlocks at gun level ${gsPartLv(d, x)} · ${d.name} is level ${gsLevel(d.id)}`); } catch (e) {} return; } }
  if (p[0] === 'rand') { const r = _gsAct.apply(this, arguments); const o = ATTS[d.id] || {}; let cut = 0; for (const s in o) if (gsLocked(d, ATT_BY_ID[o[s]])) { delete o[s]; cut++; } if (cut) { saveClasses(); WEAPONS.forEach((w, i) => { if (w.def === d && !w.factory) applyLoadout(i); }); l3Render(); } return r; }
  if (p[0] !== 'gs') return _gsAct.apply(this, arguments);
  const k = p[1], i = +p[2], L = gsBuilds(d.id);
  if (k === 'tf') { gsTestFire(); return; }
  if (k === 'builds') { L3.drawer = L3.drawer === 'builds' ? null : 'builds'; L3.hov = null; loPreview = null; l3Render(); sfx.ui(); return; }
  if (k === 'pin') { GS.pin = GS.pin === p[2] ? null : p[2]; if (GS.pin && !L3.adv) { L3.adv = true; try { localStorage.setItem('ashfall.l3adv', '1'); } catch (e) {} } sfx.ui(); l3Render(); return; }
  const nm = $('gsName'); if (nm) GS.name = nm.value;
  if (k === 'save') { if (L.length >= GS_NB) { gsMsg('5 BUILDS MAX: DELETE ONE FIRST'); return; }
    L.push({ n: (GS.name || '').trim().toUpperCase().slice(0, 18) || `BUILD ${L.length + 1}`, a: gsNow(d) }); GS.name = ''; saveProg(); sfx.ui(); l3Render(); gsMsg('BUILD SAVED'); return; }
  if (k === 'load' && L[i]) { const [n, sk] = gsApply(d, L[i].a); sfx.ui(); L3.drawer = null; l3Render(); gsMsg(`${L[i].n} LOADED · ${n} PARTS${sk ? ` · ${sk} SKIPPED (LOCKED)` : ''}`); return; }
  if (k === 'del' && L[i]) { L.splice(i, 1); saveProg(); sfx.ui(); l3Render(); return; }
  if (k === 'share' && L[i]) { const c = gsCode(d.id, L[i].a); try { navigator.clipboard && navigator.clipboard.writeText(c); } catch (e) {} GS.last = c; gsMsg('COPIED: ' + c); return; }
  if (k === 'paste') { const o = gsReadCode(($('gsPaste') || {}).value); if (!o) { gsMsg('THAT IS NOT A BUILD CODE (' + GS_PRE + '…)'); return; }
    if (o.g !== d.id) { gsMsg(`THAT BUILD IS FOR THE ${ARM[o.g].name}: OPEN THAT GUN FIRST`); return; }
    const [n, sk] = gsApply(d, o.a); sfx.ui(); L3.drawer = null; l3Render(); gsMsg(`CODE LOADED · ${n} PARTS${sk ? ` · ${sk} SKIPPED` : ''}`); return; }
};
// the old class panel: locked parts refuse too
const _gsLoRender = renderLoadout;
renderLoadout = function () {
  const r = _gsLoRender.apply(this, arguments);
  try { const d = loDef(loRow); if (d && (loRow === 'pa' || loRow === 'sa')) for (const b of document.querySelectorAll('#loadout [data-lo-a]')) { const a = ATT_BY_ID[b.dataset.loA]; if (!gsLocked(d, a)) continue;
    b.classList.add('gslk'); b.title = `UNLOCKS AT GUN LEVEL ${gsPartLv(d, a)}`; const f = b.onclick; b.onclick = () => { sfx.click(); try { showBanner('LOCKED', `${a.name} unlocks at gun level ${gsPartLv(d, a)}`); } catch (e) {} }; } } catch (e) {}
  return r;
};
addEventListener('keydown', e => {
  if (curScreen !== 'loadout' || !L3.mode || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  if (L3.mode === 'gs' && e.code === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); l3Act('gs:tf'); }
  else if (L3.mode === 'gs' && e.code === 'KeyB') { e.preventDefault(); e.stopImmediatePropagation(); l3Act('gs:builds'); }
  else if (L3.mode === 'ws' && e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); l3Act('gs:pin:' + (loPrevW || l3Def()).id); }
}, true);
(() => {
  const st = document.createElement('style');
  st.textContent = `#l3 .gs-lv{background:rgba(10,14,11,.78);border:1px solid rgba(255,255,255,.07);padding:5px 10px;margin-bottom:6px}
#l3 .gs-lv b{font-size:11px;letter-spacing:.14em;color:#d8f5c8}#l3 .gs-lv div{height:4px;background:rgba(255,255,255,.1);margin:3px 0}#l3 .gs-lv div i{display:block;height:100%;background:linear-gradient(90deg,#5fbf4a,#bff59f)}
#l3 .gs-lv small{font-size:9.5px;letter-spacing:.1em;opacity:.7}
#l3 .l3-it.gslk{opacity:.62}#l3 .gs-lock{display:block;margin-top:5px;font-size:9.5px;letter-spacing:.12em;color:#ffc36a}
#loadout .gslk{opacity:.45}
#l3 .gs-tf{background:#2f6e2a;border-color:#8fe06a}#l3 .l3-btn em{font-style:normal;opacity:.6;margin-left:6px;font-size:9px}
#l3 .gs-new{display:flex;gap:6px;margin:2px 0 10px}#l3 .gs-new input{flex:1;min-width:0;background:rgba(0,0,0,.5);border:1px solid rgba(160,230,140,.3);color:#e8f5e0;font:inherit;font-size:11px;letter-spacing:.1em;padding:6px 8px}
#l3 .gs-new.paste{margin-top:12px}#l3 .gs-msg{font-size:10px;letter-spacing:.1em;color:#9fdc86;word-break:break-all;min-height:14px}
#l3 .gs-b{cursor:default}#l3 .gs-parts{display:flex;flex-wrap:wrap;gap:3px 6px;margin:5px 0;font-size:9.5px;letter-spacing:.06em;color:#bcd6b0}#l3 .gs-parts .lk{color:#ffc36a}
#l3 .gs-bb{display:flex;gap:5px}#l3 .gs-bb .l3-btn{padding:4px 9px;font-size:10px}
#l3 .gs-pinb{margin-top:6px;background:rgba(40,60,90,.6)}#l3 .gs-pinb.on{background:rgba(70,110,170,.75);border-color:#9cc4ff}
#l3 .gs-pinned{font-size:10px;letter-spacing:.14em;color:#9cc4ff;margin-bottom:4px}
#l3.gspin .l3-adv{width:min(660px,41vw);font-size:92%}#l3 .gs-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px}#l3 .gs-col{min-width:0}
#l3 .gs-col svg{max-width:100%}#l3 .gs-ch{font-size:12px;letter-spacing:.12em;color:#e6f5dc;margin:4px 0 6px;font-weight:700}
#gsBand{position:absolute;left:50%;top:calc(50% + 46px);transform:translateX(-50%);display:none;align-items:center;gap:10px;padding:4px 10px;background:rgba(6,10,6,.6);border:1px solid rgba(127,209,107,.35);font-size:11px;letter-spacing:.1em;color:#dfe8d8;white-space:nowrap;pointer-events:none}
#gsBand b{color:#9ef07a}#gsBand i{display:flex;gap:3px}#gsBand em{width:14px;height:5px;background:rgba(255,255,255,.2)}#gsBand em.on{background:#9ef07a}`;
  document.head.appendChild(st);
})();
window.GS_GET = () => GS; window.GS_API = { level: gsLevel, partLv: gsPartLv, locked: gsLocked, need: gsNeed, code: gsCode, read: gsReadCode, apply: gsApply, band: gsBandTick };
window.GS_EV = s => eval(s);   // tests: run code inside the game's scope
