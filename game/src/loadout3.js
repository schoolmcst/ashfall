/* ================================================================== WEAPON SELECT + GUNSMITH (1.2.152, our own layout and art)
   Owner: "make the loadout tab look like this (a weapon select: class tabs, a list of guns, the gun on a table, stat bars)
   and a gunsmith where you put camos, charms, stickers and attachments on the gun". Both are full-screen layers inside
   #loadout (#l3ws, #l3gs); the class screen underneath is unchanged and still does the work (ATTS, CLASSES, PROG).
   Clicking PRIMARY / SECONDARY WEAPON opens WEAPON SELECT; clicking the ATTACHMENTS rows (or EQUIP AND OPEN GUNSMITH)
   opens the GUNSMITH: ATTACHMENTS tab = part boxes round the 3D gun (5 max, EQUIPPED n / 5 dots), CUSTOMIZE tab = CAMO /
   STICKER / CHARM. A drawer on the right lists the choices; hovering one previews it on the gun and on the six bars.
   Extras: RANDOM BUILD, DESELECT ALL, bullets-to-kill line, the gun's kills, the workbench (tray, grinder, jar, brass).
   The big 3D picture is the loadout preview (PV in attach.js) drawn into #l3cv (window.L3_CV names the canvas). */
const L3 = { adv: (() => { try { return localStorage.getItem('ashfall.l3adv') === '1'; } catch (e) { return false; } })(), mode: null, tab: 'att', drawer: null, hov: null, bg: null };
const L3_CATS = { primary: ['ar', 'smg', 'sg', 'lmg', 'mr', 'sr'], secondary: ['pi', 'la'] };
const L3_SLOTPOS = { stock: [1, 20], optic: [36, 2], barrel: [58, 6], muzzle: [80, 24], magazine: [34, 80], ammo: [52, 80], underbarrel: [70, 80] };   // our guns point right
const L3_CUSPOS = { camo: [20, 4], sticker: [52, 4], charm: [8, 70] };
const l3Esc = t => String(t == null ? '' : t).replace(/[<>&"]/g, '');
// the six bars, 0..1
function l3Bars(s) {
  if (!s) return [0, 0, 0, 0, 0, 0];
  const acc = clamp(1 - s.adsSpread / 0.0075, 0.05, 1) * 0.6 + clamp(1 - s.spread / 0.075, 0, 1) * 0.4;
  const dmg = clamp(s.dmg * s.pellets / 105, 0.05, 1), rng = clamp((s.eff >= 900 ? 120 : s.eff) / 100, 0.05, 1), rate = clamp(60 / s.interval / 1000, 0.04, 1);
  const mob = clamp((s.move - 0.82) / 0.32 * 0.55 + (1.55 - s.adsTime) / 1.1 * 0.45, 0.05, 1), ctl = clamp(1 - s.recoil / 0.085, 0.05, 1);
  return [acc, dmg, rng, rate, mob, ctl];
}
const L3_BARN = ['ACCURACY', 'DAMAGE', 'RANGE', 'FIRE RATE', 'MOBILITY', 'CONTROL'];
function l3BarsHtml(cur, pv) {
  const a = l3Bars(cur), b = pv ? l3Bars(pv) : a;
  return L3_BARN.map((n, i) => { const lo = Math.min(a[i], b[i]), up = b[i] > a[i] + 0.005, dn = b[i] < a[i] - 0.005;
    return `<div class="l3-bar"><span>${n}</span><div><i style="width:${(lo * 100).toFixed(1)}%"></i>${up ? `<i class="up" style="left:${(a[i] * 100).toFixed(1)}%;width:${((b[i] - a[i]) * 100).toFixed(1)}%"></i>` : dn ? `<i class="dn" style="left:${(b[i] * 100).toFixed(1)}%;width:${((a[i] - b[i]) * 100).toFixed(1)}%"></i>` : ''}</div></div>`; }).join('');
}
function l3BtkLine(s, d) {
  if (!s || !s.bands || d.cat === 'la' || d.proj) return d.cat === 'la' ? 'EXPLOSIVE' : '';
  const n = Math.max(1, Math.ceil(GB_HP / (s.dmg * s.bands[0][1] * (d.cat === 'sg' ? s.pellets * (d.sgF || 0.7) : 1)) - 1e-9));
  return `${n} ${d.cat === 'sg' ? 'SHOT' : 'HIT'}${n === 1 ? '' : 'S'} TO KILL UP CLOSE · ${Math.round(gbTTK(s, n))} MS`;
}
function l3Kills(id) { try { const s = typeof wstat === 'function' ? wstat(id) : null; return s ? (s.kills || s.k || 0) : 0; } catch (e) { return 0; } }
/* ---------- the workbench backdrop (drawn once) */
function l3Bench() {
  if (L3.bg) return L3.bg;
  const W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c100d'); g.addColorStop(0.42, '#141a15'); g.addColorStop(0.43, '#20251f'); g.addColorStop(1, '#0d0f0c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // back wall: pegboard holes and a shelf shadow
  x.fillStyle = 'rgba(0,0,0,.35)'; for (let yy = 30; yy < H * 0.4; yy += 26) for (let xx = 20 + (yy / 26 % 2) * 13; xx < W; xx += 26) { x.beginPath(); x.arc(xx, yy, 2.2, 0, 7); x.fill(); }
  // the bench top: dark wood with grain
  for (let i = 0; i < 160; i++) { const yy = H * 0.43 + r() * H * 0.57; x.strokeStyle = `rgba(${r() < 0.5 ? '255,230,190' : '0,0,0'},${0.02 + r() * 0.04})`; x.lineWidth = 1 + r() * 2; x.beginPath(); x.moveTo(0, yy); for (let xx = 0; xx <= W; xx += 80) x.lineTo(xx, yy + Math.sin(xx * 0.004 + i) * 4); x.stroke(); }
  // a green cutting mat under the gun with a grid and the STASH ARMS print
  x.save(); x.translate(W * 0.6, H * 0.62); x.rotate(-0.04);
  x.fillStyle = '#1d3a26'; x.fillRect(-470, -150, 940, 300); x.strokeStyle = 'rgba(190,240,190,.12)'; x.lineWidth = 1;
  for (let i = -470; i <= 470; i += 30) { x.beginPath(); x.moveTo(i, -150); x.lineTo(i, 150); x.stroke(); } for (let j = -150; j <= 150; j += 30) { x.beginPath(); x.moveTo(-470, j); x.lineTo(470, j); x.stroke(); }
  x.fillStyle = 'rgba(200,250,200,.22)'; x.font = '700 22px "Bahnschrift Condensed","Oswald",sans-serif'; x.fillText('STASH ARMS · BENCH MAT', -450, 136);
  x.restore();
  // brass, a magazine, a rolling tray, a grinder and a jar
  for (let i = 0; i < 9; i++) { const bx = 150 + r() * 260, by = H * 0.74 + r() * 150, a = r() * 6; x.save(); x.translate(bx, by); x.rotate(a); const gb = x.createLinearGradient(0, -6, 0, 6); gb.addColorStop(0, '#f3d27a'); gb.addColorStop(1, '#7a5a1c'); x.fillStyle = gb; x.fillRect(-16, -5, 32, 10); x.fillStyle = '#5c4a3a'; x.fillRect(16, -4, 9, 8); x.restore(); }
  x.save(); x.translate(330, H * 0.6); x.rotate(0.3); x.fillStyle = '#1b1c1e'; x.fillRect(-26, -90, 52, 180); x.fillStyle = '#2a2c2f'; x.fillRect(-22, -86, 44, 20); x.restore();
  x.save(); x.translate(W * 0.13, H * 0.9); x.rotate(-0.12); x.fillStyle = '#2b4d33'; x.fillRect(-150, -60, 300, 120); x.fillStyle = '#21402a'; x.fillRect(-140, -50, 280, 100); x.fillStyle = 'rgba(160,220,140,.3)'; x.font = '700 18px sans-serif'; x.fillText('ROLL RESPONSIBLY', -100, 8); x.restore();
  x.save(); x.translate(W * 0.93, H * 0.86); const gg = x.createRadialGradient(-10, -10, 4, 0, 0, 60); gg.addColorStop(0, '#9b7bd6'); gg.addColorStop(1, '#3d2a63'); x.fillStyle = gg; x.beginPath(); x.arc(0, 0, 58, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.15)'; x.lineWidth = 3; for (let k = 0; k < 12; k++) { x.beginPath(); x.arc(0, 0, 58, k * 0.52, k * 0.52 + 0.2); x.stroke(); } x.restore();
  x.save(); x.translate(W * 0.95, H * 0.5); x.fillStyle = 'rgba(200,230,255,.12)'; x.fillRect(-45, -60, 90, 120); x.fillStyle = '#16233a'; x.fillRect(-48, -78, 96, 22); for (let k = 0; k < 8; k++) { x.fillStyle = `rgba(${90 + r() * 60},${150 + r() * 60},${60 + r() * 40},.85)`; x.beginPath(); x.arc(-26 + r() * 52, 30 - r() * 60, 12 + r() * 6, 0, 7); x.fill(); } x.restore();
  // lamp light from the top right and a vignette
  const lg = x.createRadialGradient(W * 0.62, H * 0.38, 40, W * 0.62, H * 0.5, W * 0.65); lg.addColorStop(0, 'rgba(255,240,210,.16)'); lg.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = lg; x.fillRect(0, 0, W, H);
  return (L3.bg = c.toDataURL('image/jpeg', 0.85));
}
/* ---------- open / close */
function l3Open(mode, row) {
  if (row) loRow = row; L3.mode = mode; L3.drawer = null; L3.hov = null; L3.tab = 'att'; loPrevW = null; loPreview = null;
  try { PV.ins.yaw = 0; PV.ins.pitch = 0; PV.ins.zoom = 1; PV.ins.px = 0; PV.ins.py = 0; } catch (e) {}
  l3Render(); sfx.ui();
}
function l3Close() { if (L3.drawer) { L3.drawer = null; L3.hov = null; l3Render(); sfx.ui(); return; } L3.mode = null; window.L3_CV = null; const el = $('loadout'); if (el) el.classList.remove('l3on'); const h3 = $('l3'); if (h3) h3.innerHTML = ''; renderLoadout(); sfx.ui(); }
function l3Host() {
  let h = $('l3'); if (h) return h;
  h = document.createElement('div'); h.id = 'l3'; $('loadout').appendChild(h);
  h.addEventListener('click', e => { const b = e.target.closest('[data-l3]'); if (b && !b.disabled) l3Act(b.dataset.l3, b); });
  h.addEventListener('mouseover', e => { const b = e.target.closest('[data-l3h]'); if (b) l3Hover(b.dataset.l3h); });
  h.addEventListener('focusin', e => { const b = e.target.closest('[data-l3h]'); if (b) l3Hover(b.dataset.l3h); });
  h.addEventListener('mouseleave', () => l3Hover(null));
  return h;
}
function l3Hover(k) {
  if (L3.hov === k) return; L3.hov = k; const d = l3Def();
  if (L3.mode === 'ws') loPrevW = k && ARM[k] ? ARM[k] : null;
  else if (L3.mode === 'gs' && L3.drawer) loPreview = k && ATT_BY_ID[k] && ATT_BY_ID[k].slot === L3.drawer ? ATT_BY_ID[k] : null;
  l3Side(); l3Want();
}
const l3Def = () => loDef(loRow === 'p' || loRow === 'pa' ? 'p' : 's');
function l3Want() {
  const d = l3Def();
  if (L3.mode === 'ws') PV.want = { def: loPrevW || d };
  else if (L3.drawer === 'camo' && L3.hov) PV.want = { def: d, camo: L3.hov === 'none' ? null : L3.hov };
  else if (L3.drawer === 'sticker' && L3.hov) PV.want = { def: d, stk: L3.hov === 'none' ? null : L3.hov };
  else if (L3.drawer === 'charm' && L3.hov) PV.want = { def: d, chm: L3.hov === 'none' ? null : L3.hov };
  else PV.want = { def: d, ovr: loPreview };
}
/* ---------- render */
function l3Render() {
  const lo = $('loadout'); if (!lo) return;
  if (!L3.mode) { lo.classList.remove('l3on'); window.L3_CV = null; const h = $('l3'); if (h) h.innerHTML = ''; return; }
  lo.classList.add('l3on'); const h = l3Host(), c = activeClass();
  h.className = 'l3-' + L3.mode + (L3.mode === 'gs' && L3.drawer ? ' dr' : ''); h.style.backgroundImage = L3.mode === 'ws' ? `url(${l3Bench()})` : '';
  const prim = loRow === 'p' || loRow === 'pa', d = l3Def();
  if (L3.mode === 'ws') {
    const want = prim ? 'primary' : 'secondary', cats = L3_CATS[want].filter(k => armoryBy(k).length);
    if (!loCat || !cats.includes(loCat)) loCat = d.cat;
    const list = armoryBy(loCat), idx = Math.max(0, list.findIndex(g => g.id === d.id));
    h.innerHTML = `<div class="l3-top"><div class="l3-title">${prim ? 'PRIMARY' : 'SECONDARY'} WEAPON SELECT</div><div class="l3-cls">${l3Esc(c.name)}</div>` +
      `<div class="l3-rows"><button class="l3-row${prim ? ' on' : ''}" data-l3="row:p">PRIMARY</button><button class="l3-row${prim ? '' : ' on'}" data-l3="row:s">SECONDARY</button><button class="l3-row" data-l3="cls">CLASS · PERKS · EQUIPMENT</button></div></div>` +
      `<div class="l3-tabs"><span class="l3-pill">LB</span>${cats.map(k => `<button class="l3-tab${k === loCat ? ' on' : ''}" data-l3="cat:${k}">${CATS[k].name}</button>`).join('')}<span class="l3-pill">RB</span>${l3AdvBtn()}</div>` +
      `<div class="l3-list">${list.map(g => { const th = gunThumb(g.id); return `<button class="l3-card${g.id === d.id ? ' on' : ''}" data-l3="eq:${g.id}" data-l3h="${g.id}"><b>${g.name}</b>${g.id === d.id ? '<i class="l3-dot"></i>' : ''}<span class="l3-sil" data-l3th="${g.id}">${th ? `<img src="${th}" alt="">` : ''}</span></button>`; }).join('')}<div class="l3-count">${idx + 1} / ${list.length}</div></div>` +
      `<div class="l3-info" id="l3Info"></div><canvas id="l3cv" class="l3-cv" data-w="900" data-h="400"></canvas><div class="l3-shadow"></div>` +
      `<div class="l3-bars" id="l3Bars"></div>` + l3Foot([['ESC', 'BACK'], ['CLICK', 'EQUIP'], ['G', 'EQUIP AND OPEN GUNSMITH'], ['DRAG', 'INSPECT']]);
  } else {
    const slots = slotsFor(d), cus = L3.tab === 'cus', n = attPicks(d);
    const boxes = cus ? ['camo', 'sticker', 'charm'].map(k => { const id = k === 'camo' ? camoFor(d.id) : k === 'sticker' ? stickerFor(d.id) : charmFor(d.id), p = L3_CUSPOS[k];
        return `<button class="l3-box${L3.drawer === k ? ' on' : ''}${id ? ' set' : ''}" style="left:${p[0]}%;top:${p[1]}%" data-l3="dr:${k}"><small>${k.toUpperCase()}</small><b>${id && COS[id] ? l3Esc(COS[id].name) : 'NONE'}</b>${id ? '<i class="l3-dot"></i>' : ''}</button>`; }).join('')
      : slots.map(sl => { const a = equipped(d, sl), p = L3_SLOTPOS[sl] || [5, 5], fac = a === stockFor(d, sl), bottom = p[1] > 60;
        return `<button class="l3-box${L3.drawer === sl ? ' on' : ''}${fac ? '' : ' set'}" style="left:${p[0]}%;${bottom ? 'bottom:' + (100 - p[1] - 14) + '%' : 'top:' + p[1] + '%'}" data-l3="dr:${sl}"><small>${SLOT_NAME[sl]}</small><b>${fac ? '' : l3Esc(a.name)}</b>${fac ? '' : '<i class="l3-dot"></i>'}</button>`; }).join('');
    h.innerHTML = `<div class="l3-top"><div class="l3-title">${l3Esc(d.name)}</div><div class="l3-cls">${CATS[d.cat].name} · ${l3Esc(c.name)}</div></div>` +
      `<div class="l3-tabs"><span class="l3-pill">LB</span><button class="l3-tab${cus ? '' : ' on'}" data-l3="tab:att">ATTACHMENTS</button><button class="l3-tab${cus ? ' on' : ''}" data-l3="tab:cus">CUSTOMIZE</button><span class="l3-pill">RB</span>${l3AdvBtn()}</div>` +
      `<div class="l3-stage"><canvas id="l3cv" class="l3-cv" data-w="1100" data-h="460"></canvas>${boxes}</div>` +
      `<div class="l3-left"><div class="l3-eq">EQUIPPED ${n} / ${GB_PICKS} <span>${Array.from({ length: GB_PICKS }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div><div class="l3-bars" id="l3Bars"></div>` +
      `<div class="l3-acts"><button class="l3-btn" data-l3="rand">RANDOM BUILD</button><button class="l3-btn" data-l3="clear">DESELECT ALL</button><button class="l3-btn" data-l3="ws">CHANGE WEAPON</button></div></div>` +
      `<div class="l3-drawer${L3.drawer ? ' open' : ''}" id="l3Dr"></div>` + l3Foot([['ESC', L3.drawer ? 'CLOSE' : 'BACK'], ['CLICK', 'SELECT'], ['Y', 'DESELECT ALL'], ['DRAG', 'INSPECT'], ['SCROLL', 'ZOOM']]);
    l3Drawer();
  }
  if (L3.adv) h.insertAdjacentHTML('beforeend', '<div class="l3-adv" id="l3Adv"></div>');
  h.classList.toggle('adv', !!L3.adv);
  window.L3_CV = 'l3cv'; l3Side(); l3Want();
}
// ADVANCED: the whole stat sheet (damage range, advanced stats, balance) for the gun / the part under the pointer
function l3AdvBtn() { return `<button class="l3-tab l3-advb${L3.adv ? ' on' : ''}" data-l3="adv">ADVANCED <em>V</em></button>`; }
function l3AdvFill() {
  const el = $('l3Adv'); if (!el) return;
  const d = l3Def(); let cur, pv = null, shown = d;
  if (L3.mode === 'ws') { cur = computeStats(d); if (loPrevW && loPrevW !== d) { pv = computeStats(loPrevW); shown = loPrevW; } }
  else { cur = computeStats(d); if (loPreview) pv = computeStats(d, loPreview); }
  const sh = pv || cur;
  el.innerHTML = `<div class="l3-advh">${l3Esc(shown.name)}<span>${pv ? (L3.mode === 'ws' ? 'COMPARED WITH ' + l3Esc(d.name) : 'WITH ' + l3Esc(loPreview.name)) : 'ADVANCED STATS'}</span></div>` +
    (pv ? '<div class="lo-legend"><span class="up">GREEN = BETTER</span><span class="down">RED = WORSE</span></div>' : '') +
    (sh.blast ? '' : dmgRangeHtml(cur, pv)) + advStatsHtml(cur, pv) + gbStatsHtml(sh, shown);
}
function l3Foot(items) { return `<div class="l3-foot">${items.map(([k, t]) => `<span><em>${k}</em>${t}</span>`).join('')}<span class="l3-beta">ASHFALL · BETA</span></div>`; }
// the parts that change on hover: the info block and the bars
function l3Side() {
  try { l3AdvFill(); } catch (e) { reportError(e); }
  const d = l3Def(), bars = $('l3Bars');
  if (L3.mode === 'ws') {
    const g = loPrevW || d, s = computeStats(g), cur = computeStats(d), eq = g.id === d.id, info = $('l3Info');
    if (info) info.innerHTML = `<div class="l3-name">${l3Esc(g.name)}</div><div class="l3-desc">${l3Esc(g.desc)}</div>` +
      `<div class="l3-chips">${eq ? '<span class="l3-chip on">● EQUIPPED</span>' : '<span class="l3-chip">CLICK TO EQUIP</span>'}<span class="l3-chip">${roleOf(g)}</span><span class="l3-chip">${g.burst ? 'BURST' : g.auto ? 'FULL AUTO' : 'SEMI'}</span></div>` +
      `<div class="l3-meta">${l3BtkLine(s, g)}${l3Kills(g.id) ? ` · ${l3Kills(g.id)} KILLS` : ''}</div><button class="l3-btn wide" data-l3="eqgs:${g.id}">EQUIP AND OPEN GUNSMITH</button>`;
    if (bars) bars.innerHTML = l3BarsHtml(cur, eq ? null : s);
  } else if (bars) {
    const cur = computeStats(d), pv = loPreview ? computeStats(d, loPreview) : null;
    bars.innerHTML = l3BarsHtml(cur, pv) + `<div class="l3-meta">${l3BtkLine(pv || cur, d)}</div>`;
  }
}
function l3Drawer() {
  const dr = $('l3Dr'); if (!dr) return; const d = l3Def(), k = L3.drawer;
  if (!k) { dr.innerHTML = ''; return; }
  if (['camo', 'sticker', 'charm'].includes(k)) {
    const cur = k === 'camo' ? camoFor(d.id) : k === 'sticker' ? stickerFor(d.id) : charmFor(d.id), items = gunItems(d.id, k);
    dr.innerHTML = `<div class="l3-dh"><b>${k === 'camo' ? 'CAMOS' : k === 'sticker' ? 'STICKERS' : 'CHARMS'}</b><span>${items.length} OWNED FOR THE ${l3Esc(d.name)}</span><button class="l3-x" data-l3="x" data-close="1">‹ BACK</button></div><div class="l3-items">` +
      `<button class="l3-it${!cur ? ' on' : ''}" data-l3="cos:none" data-l3h="none"><span class="l3-sw none"></span><b>NONE</b></button>` +
      items.map(c => `<button class="l3-it${c.id === cur ? ' on' : ''}" data-l3="cos:${c.id}" data-l3h="${c.id}" style="--rc:${RAR[c.r].col}"><span class="l3-sw" style="background-image:url(${swatchUrl(c.id)})"></span><b>${l3Esc(c.name)}</b><small>${RAR[c.r].name}</small></button>`).join('') +
      (items.length ? '' : '<div class="l3-empty">NOTHING HERE YET: OPEN PACKS IN THE SHOP OR EARN THEM BY PLAYING</div>') + '</div>';
    return;
  }
  const list = attFor(d, k), on = equipped(d, k), full = attPicks(d) >= GB_PICKS && on === stockFor(d, k);
  dr.innerHTML = `<div class="l3-dh"><b>${SLOT_NAME[k]}</b><span>${full ? 'FULL: TAKE A PART OFF FIRST' : 'EVERY PART HAS A PLUS AND A MINUS'}</span><button class="l3-x" data-l3="x" data-close="1">‹ BACK</button></div><div class="l3-items">` +
    list.map(a => { const pc = prosCons(a, d), fac = a === stockFor(d, k), lock = full && !fac;
      return `<button class="l3-it att${a === on ? ' on' : ''}${lock ? ' lock' : ''}" data-l3="att:${a.id}" data-l3h="${a.id}"><b>${l3Esc(a.name)}${a === on ? '<em>EQUIPPED</em>' : fac ? '<em class="f">FACTORY</em>' : ''}</b>` +
        `<div class="l3-pc">${pc.pros.map(p => `<span class="pro">+ ${p}</span>`).join('')}${pc.cons.map(x => `<span class="con">− ${x}</span>`).join('')}</div></button>`; }).join('') + '</div>';
}
/* ---------- actions */
function l3Act(a, el) {
  const c = activeClass(), d = l3Def(), [k, v] = a.split(':');
  if (k === 'cat') { loCat = v; l3Render(); sfx.ui(); return; }
  if (k === 'adv') { L3.adv = !L3.adv; try { localStorage.setItem('ashfall.l3adv', L3.adv ? '1' : ''); } catch (e) {} l3Render(); sfx.ui(); return; }
  if (k === 'row') { loRow = v; loCat = null; loPrevW = null; L3.hov = null; l3Render(); sfx.ui(); return; }
  if (k === 'cls') { L3.drawer = null; l3Close(); return; }
  if (k === 'eq' || k === 'eqgs') { if (loRow === 'p' || loRow === 'pa') c.p = v; else c.s = v; saveClasses(); loPrevW = null; sfx.ui();
    if (k === 'eqgs') { L3.mode = 'gs'; loRow = loRow === 'p' || loRow === 'pa' ? 'pa' : 'sa'; L3.tab = 'att'; L3.drawer = null; }
    l3Render(); setTimeout(() => { const f = document.querySelector(k === 'eqgs' ? '#l3 .l3-box' : `#l3 [data-l3="eq:${v}"]`); if (f) f.focus(); }, 0); return; }
  if (k === 'tab') { L3.tab = v; L3.drawer = null; loPreview = null; l3Render(); sfx.ui(); return; }
  if (k === 'dr') { L3.drawer = L3.drawer === v ? null : v; L3.hov = null; loPreview = null; l3Render(); sfx.ui(); setTimeout(() => { const f = document.querySelector('#l3Dr .l3-it.on') || document.querySelector('#l3Dr .l3-it'); if (f) f.focus(); }, 0); return; }
  if (k === 'x') { L3.drawer = null; L3.hov = null; loPreview = null; l3Render(); sfx.ui(); return; }
  if (k === 'ws') { L3.mode = 'ws'; loRow = loRow === 'pa' ? 'p' : loRow === 'sa' ? 's' : loRow; L3.drawer = null; l3Render(); sfx.ui(); return; }
  if (k === 'att') {
    const na = ATT_BY_ID[v], slot = L3.drawer; if (!na || !slot) return;
    if (na !== stockFor(d, slot) && equipped(d, slot) === stockFor(d, slot) && attPicks(d) >= GB_PICKS) { sfx.click(); try { showBanner('5 ATTACHMENTS MAX', 'take one off first'); } catch (e) {} return; }
    (ATTS[d.id] || (ATTS[d.id] = {}))[slot] = v; saveClasses(); WEAPONS.forEach((w, i) => { if (w.def === d && !w.factory) applyLoadout(i); });
    loPreview = null; L3.hov = null; L3.drawer = null; sfx.ui(); l3Render(); setTimeout(() => { const f = document.querySelector(`#l3 [data-l3="dr:${slot}"]`); if (f) f.focus(); }, 0); return;
  }
  if (k === 'cos') {
    const kind = L3.drawer, slot = kind === 'sticker' ? PROG.stk : kind === 'charm' ? PROG.chm : PROG.equip; if (!slot) return;
    slot.guns = slot.guns || {};
    if (v === 'none') slot.guns[d.id] = 'none';
    else if ((kind === 'camo' ? ownsFor(v, d.id) : PROG.owned[v])) slot.guns[d.id] = v; else return;
    saveProg(); try { refreshHeldCamos(); } catch (e) {} L3.hov = null; sfx.ui(); l3Render(); return;
  }
  if (k === 'rand') {
    const o = {}, sl = slotsFor(d).slice().sort(() => Math.random() - 0.5); let n = 0;
    for (const s2 of sl) { const opts = attFor(d, s2).filter(x => x !== stockFor(d, s2)); if (n < GB_PICKS && opts.length && Math.random() < 0.8) { o[s2] = opts[(Math.random() * opts.length) | 0].id; n++; } }
    ATTS[d.id] = o; saveClasses(); WEAPONS.forEach((w, i) => { if (w.def === d && !w.factory) applyLoadout(i); }); sfx.ui(); l3Render(); try { toast2('RANDOM BUILD: ' + n + ' PARTS'); } catch (e) {} return;
  }
  if (k === 'clear') { delete ATTS[d.id]; saveClasses(); WEAPONS.forEach((w, i) => { if (w.def === d && !w.factory) applyLoadout(i); }); sfx.ui(); l3Render(); return; }
}
/* ---------- wiring: rows open the new screens; back, LB / RB, Y, G; thumbnails */
const _l3Render0 = renderLoadout;
renderLoadout = function () {
  const r = _l3Render0.apply(this, arguments);
  try {
    for (const b of document.querySelectorAll('#loSlots [data-lo-r]')) {
      const row = b.dataset.loR; if (!['p', 's', 'pa', 'sa'].includes(row)) continue;
      b.onclick = () => l3Open(row === 'p' || row === 's' ? 'ws' : 'gs', row);
    }
    if (L3.mode) l3Render(); else { const h3 = $('l3'); if (h3 && h3.firstChild) h3.innerHTML = ''; }
  } catch (e) { reportError(e); }
  return r;
};
const _l3Back = goBack;
goBack = function () { if (curScreen === 'loadout' && L3.mode) { l3Close(); return; } return _l3Back.apply(this, arguments); };
const _l3Tab = loadoutTab;
loadoutTab = function (dd) {
  if (!L3.mode) return _l3Tab.apply(this, arguments);
  if (L3.mode === 'ws') { const cats = L3_CATS[loRow === 'p' ? 'primary' : 'secondary'].filter(k => armoryBy(k).length), i = cats.indexOf(loCat); loCat = cats[(i + dd + cats.length) % cats.length]; }
  else { L3.tab = L3.tab === 'att' ? 'cus' : 'att'; L3.drawer = null; loPreview = null; }
  sfx.ui(); l3Render(); setTimeout(() => { const f = document.querySelector('#l3 .l3-card.on, #l3 .l3-card, #l3 .l3-box'); if (f) f.focus(); }, 0);
};
const _l3Act = actions;
actions = function (a) { if (a === 'lo-reset' && curScreen === 'loadout' && L3.mode === 'gs') { l3Act('clear'); return; } return _l3Act.apply(this, arguments); };
addEventListener('keydown', e => {
  if (curScreen !== 'loadout' || !L3.mode) return;
  if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); l3Close(); }
  else if (e.code === 'KeyV' && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { e.preventDefault(); l3Act('adv'); }
  else if (e.code === 'KeyG' && L3.mode === 'ws') { e.preventDefault(); l3Act('eqgs:' + (loPrevW || l3Def()).id); }
}, true);
const _l3Thumb = thumbTick;
thumbTick = function () {
  if (!(curScreen === 'loadout' && L3.mode === 'ws')) return _l3Thumb.apply(this, arguments);
  const t0 = performance.now(); let n = 0; while (THUMB.q.length && n < 3 && (n === 0 || performance.now() - t0 < 10)) { thumbOne(); n++; }
  for (const el of document.querySelectorAll('#l3 [data-l3th]')) if (!el.firstChild) { const th = gunThumb(el.dataset.l3th); if (th) el.innerHTML = `<img src="${th}" alt="">`; }
};
(function () {
  const st = document.createElement('style');
  st.textContent = `#loadout.l3on>.panel{visibility:hidden}
#l3{position:fixed;inset:0;z-index:60;background:#0b0e0c center/cover no-repeat;color:#e8eee6;font-family:inherit;overflow:hidden}
#l3:empty{display:none}
#l3 .l3-top{position:absolute;left:3vw;top:2.6vh;display:flex;align-items:baseline;gap:18px}
#l3 .l3-title{font:600 clamp(26px,3.2vw,46px)/1 "Bahnschrift Condensed","Oswald","Arial Narrow",sans-serif;letter-spacing:.06em;color:#dfe9dc;border-bottom:2px solid rgba(160,230,140,.5);padding-bottom:6px}
#l3 .l3-cls{font-size:12px;letter-spacing:.2em;opacity:.6}
#l3 .l3-tabs{position:absolute;left:3vw;top:calc(2.6vh + clamp(26px,3.2vw,46px) + 22px);display:flex;gap:4px;align-items:center}
#l3 .l3-pill{font-size:10px;font-weight:700;background:rgba(255,255,255,.14);padding:2px 7px;border-radius:3px;margin:0 6px}
#l3 .l3-tab{background:none;border:0;border-bottom:2px solid transparent;color:#cfd8cc;font-size:11px;font-weight:700;letter-spacing:.12em;padding:7px 12px;cursor:pointer}
#l3 .l3-tab.on,#l3 .l3-tab:focus{background:rgba(120,200,110,.16);border-bottom-color:#9fdc86;color:#fff;outline:none}
#l3 .l3-list{position:absolute;left:3vw;top:18vh;bottom:9vh;width:23vw;min-width:250px;overflow-y:auto;padding-right:6px;border-left:2px solid rgba(255,255,255,.08);padding-left:10px}
#l3 .l3-card{position:relative;display:block;width:100%;height:84px;margin:0 0 8px;background:rgba(20,26,22,.78);border:1px solid rgba(255,255,255,.08);color:#dfe8dc;text-align:left;padding:8px 12px;cursor:pointer}
#l3 .l3-card b{font-size:13px;letter-spacing:.06em}
#l3 .l3-card.on{background:rgba(70,140,70,.5);border-color:#a6e08c}
#l3 .l3-card:hover,#l3 .l3-card:focus{border-color:#cfe8c4;outline:none;background:rgba(60,90,60,.55)}
#l3 .l3-sil{position:absolute;right:10px;bottom:6px;width:58%;height:58px}
#l3 .l3-sil img{width:100%;height:100%;object-fit:contain;filter:grayscale(1) brightness(2.2) contrast(.55);opacity:.85}
#l3 .l3-dot{position:absolute;right:10px;top:9px;width:11px;height:11px;border-radius:50%;background:#9fdc86;box-shadow:0 0 8px #9fdc86}
#l3 .l3-count{font-size:11px;opacity:.5;letter-spacing:.15em;padding:4px 2px}
#l3 .l3-info{position:absolute;left:30vw;top:18vh;width:34vw;max-width:560px}
#l3 .l3-name{font:600 clamp(24px,2.6vw,38px)/1 "Bahnschrift Condensed","Oswald",sans-serif;letter-spacing:.04em}
#l3 .l3-desc{font-size:13px;line-height:1.5;opacity:.8;margin:8px 0 12px;max-width:440px}
#l3 .l3-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
#l3 .l3-chip{font-size:10px;font-weight:700;letter-spacing:.12em;padding:5px 9px;border:1px solid rgba(255,255,255,.18)}
#l3 .l3-chip.on{background:#6fae5a;border-color:#a6e08c;color:#0b130b}
#l3 .l3-meta{font-size:11px;letter-spacing:.1em;opacity:.75;margin:6px 0 10px}
#l3 .l3-btn{background:rgba(20,26,22,.85);border:1px solid rgba(255,255,255,.2);color:#e8eee6;font-size:11px;font-weight:700;letter-spacing:.12em;padding:8px 12px;cursor:pointer}
#l3 .l3-btn:hover,#l3 .l3-btn:focus{border-color:#a6e08c;background:rgba(70,120,60,.6);outline:none}
#l3 .l3-btn.wide{padding:9px 16px}
#l3.l3-ws .l3-cv{position:absolute;right:2vw;top:30vh;width:min(62vw,1000px);height:auto;aspect-ratio:900/400;filter:drop-shadow(0 18px 18px rgba(0,0,0,.6))}
#l3 .l3-shadow{position:absolute;right:8vw;top:66vh;width:46vw;height:5vh;background:radial-gradient(ellipse,rgba(0,0,0,.55),transparent 70%);pointer-events:none}
#l3.l3-ws .l3-bars{position:absolute;left:36vw;bottom:9vh;width:26vw;min-width:260px;background:rgba(10,14,11,.82);border:1px solid rgba(255,255,255,.08);padding:10px 14px}
#l3 .l3-bar{display:grid;grid-template-columns:82px 1fr;gap:10px;align-items:center;font-size:10.5px;letter-spacing:.1em;margin:4px 0}
#l3 .l3-bar div{position:relative;height:4px;background:rgba(255,255,255,.1)}
#l3 .l3-bar i{position:absolute;left:0;top:0;height:100%;background:#e4ece0}#l3 .l3-bar i.up{background:#8fe06a}#l3 .l3-bar i.dn{background:#ff6a50}
#l3 .l3-rows{display:flex;gap:4px;margin-left:14px}#l3 .l3-row{background:rgba(20,26,22,.7);border:1px solid rgba(255,255,255,.16);color:#dfe8dc;font-size:11px;font-weight:700;letter-spacing:.14em;padding:6px 12px;cursor:pointer}
#l3 .l3-row.on{background:#b6f08f;color:#0d140b;border-color:#b6f08f}#l3 .l3-row:hover,#l3 .l3-row:focus{border-color:#b6f08f;outline:none}
#l3 .l3-advb{margin-left:18px;border:1px solid rgba(182,240,143,.4)!important}#l3 .l3-advb em{font-style:normal;font-size:9px;opacity:.6;margin-left:6px;border:1px solid rgba(255,255,255,.35);padding:0 4px}
#l3 .l3-adv{position:absolute;right:2vw;top:15vh;bottom:7vh;width:min(410px,30vw);min-width:300px;overflow-y:auto;background:rgba(8,11,9,.92);border:1px solid rgba(160,230,140,.22);padding:12px 16px;z-index:4;font-size:12px}
#l3 .l3-advh{font-size:18px;font-weight:800;letter-spacing:.06em;margin-bottom:6px}#l3 .l3-advh span{display:block;font-size:10px;font-weight:600;letter-spacing:.16em;opacity:.6}
#l3.adv.l3-ws .l3-cv{right:calc(min(410px,30vw) + 3vw);width:min(44vw,720px);top:36vh}#l3.adv.l3-ws .l3-bars{left:30vw}#l3.adv .l3-stage{right:calc(min(410px,30vw) + 3vw)}
#l3.adv.l3-ws .l3-info{width:min(30vw,440px)}
#l3.dr.adv .l3-adv{right:calc(min(380px,32vw) + 8px);width:300px;min-width:280px;font-size:11px}#l3.dr.adv .l3-stage{right:calc(min(380px,32vw) + 318px)}
#l3 .l3-info,#l3 .l3-list,#l3 .l3-top,#l3 .l3-tabs,#l3.l3-ws .l3-bars,#l3 .l3-left,#l3 .l3-foot{z-index:3}#l3 .l3-info{pointer-events:none}#l3 .l3-info button,#l3 .l3-info a{pointer-events:auto}
#l3 .l3-foot{position:absolute;left:0;right:0;bottom:0;height:5.5vh;min-height:34px;display:flex;gap:20px;align-items:center;padding:0 3vw;background:linear-gradient(transparent,rgba(0,0,0,.7));font-size:11px;letter-spacing:.12em}
#l3 .l3-foot em{font-style:normal;font-weight:700;background:rgba(255,255,255,.16);padding:2px 6px;border-radius:3px;margin-right:6px;font-size:10px}
#l3 .l3-beta{margin-left:auto;opacity:.5}
#l3.l3-gs{background:radial-gradient(ellipse at 50% 45%,#1b231d 0%,#0a0d0b 70%)}
#l3.l3-gs:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(160,230,140,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(160,230,140,.04) 1px,transparent 1px);background-size:40px 40px;pointer-events:none}
#l3 .l3-stage{position:absolute;left:3vw;right:3vw;top:15vh;height:58vh;transition:right .18s ease-out}#l3.dr .l3-stage{right:min(390px,33vw)}#l3.dr .l3-box{min-width:120px}
#l3.l3-gs .l3-cv{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(62vw,1050px);height:auto;aspect-ratio:1100/460;filter:drop-shadow(0 20px 22px rgba(0,0,0,.65))}
#l3 .l3-box{position:absolute;width:17%;min-width:150px;height:48px;text-align:left;background:rgba(18,24,20,.78);border:1px solid rgba(255,255,255,.07);color:#dfe8dc;padding:6px 10px;cursor:pointer;z-index:2}
#l3 .l3-box small{display:block;font-size:11px;letter-spacing:.08em;opacity:.65}
#l3 .l3-box b{display:block;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}
#l3 .l3-box.set small{opacity:1;color:#cfe8c4}
#l3 .l3-box.on,#l3 .l3-box:hover,#l3 .l3-box:focus{background:rgba(70,130,65,.55);border-color:#a6e08c;outline:none}
#l3 .l3-box .l3-dot{top:8px;width:9px;height:9px}
#l3 .l3-left{position:absolute;left:3vw;bottom:8vh;width:24vw;min-width:270px}
#l3 .l3-eq{font-size:13px;letter-spacing:.06em;color:#b6e3a6;margin-bottom:8px;display:flex;align-items:center;gap:10px}
#l3 .l3-eq span{display:flex;gap:6px}#l3 .l3-eq i{width:11px;height:11px;border-radius:50%;border:1px solid #9fdc86}#l3 .l3-eq i.on{background:#9fdc86;box-shadow:0 0 6px #9fdc86}
#l3.l3-gs .l3-bars{background:rgba(10,14,11,.78);border:1px solid rgba(255,255,255,.07);padding:10px 14px}
#l3 .l3-acts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
#l3 .l3-drawer{position:absolute;right:0;top:0;bottom:5.5vh;width:min(380px,32vw);background:rgba(8,11,9,.96);border-left:1px solid rgba(160,230,140,.25);transform:translateX(105%);transition:transform .18s ease-out;z-index:5;display:flex;flex-direction:column}
#l3 .l3-drawer.open{transform:none}
#l3 .l3-dh{padding:18px 16px 10px;border-bottom:1px solid rgba(255,255,255,.08);position:relative}
#l3 .l3-dh b{display:block;font-size:18px;letter-spacing:.1em}#l3 .l3-dh span{font-size:10px;letter-spacing:.12em;opacity:.6}
#l3 .l3-x{position:absolute;right:12px;top:16px;background:none;border:1px solid rgba(255,255,255,.2);color:#ddd;font-size:10px;letter-spacing:.12em;padding:5px 8px;cursor:pointer}
#l3 .l3-items{overflow-y:auto;padding:10px 12px;flex:1}
#l3 .l3-it{display:block;width:100%;text-align:left;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-left:3px solid var(--rc,rgba(255,255,255,.2));color:#e4ebe1;padding:8px 10px;margin:0 0 6px;cursor:pointer;position:relative;min-height:46px}
#l3 .l3-it b{font-size:12px;letter-spacing:.04em;font-weight:600}#l3 .l3-it small{display:block;font-size:9.5px;letter-spacing:.14em;opacity:.6;color:var(--rc)}
#l3 .l3-it em{font-style:normal;font-size:9px;letter-spacing:.14em;color:#9fdc86;margin-left:8px}#l3 .l3-it em.f{color:#aaa}
#l3 .l3-it.on{background:rgba(70,130,65,.35);border-color:#a6e08c}#l3 .l3-it:hover,#l3 .l3-it:focus{background:rgba(90,140,80,.3);outline:none}
#l3 .l3-it.lock{opacity:.45}
#l3 .l3-it .l3-sw{float:left;width:40px;height:40px;margin:-3px 10px 0 -2px;background:#222 center/cover;border-radius:2px}
#l3 .l3-it .l3-sw.none{background:repeating-linear-gradient(45deg,#222 0 6px,#2c2c2c 6px 12px)}
#l3 .l3-pc{margin-top:5px;display:flex;flex-wrap:wrap;gap:3px 10px;font-size:10px;letter-spacing:.04em}#l3 .l3-pc .pro{color:#8fe06a}#l3 .l3-pc .con{color:#ff7a5e}
#l3 .l3-empty{font-size:11px;letter-spacing:.1em;opacity:.6;padding:14px 4px}`;
  document.head.appendChild(st);
})();
window.L3_GET = () => L3; window.L3_OPEN = (m, r) => { if (curScreen !== 'loadout') openLoadout('menu'); l3Open(m, r); }; window.L3_ACT = a => l3Act(a);
const _l3OpenLo = openLoadout;
openLoadout = function () { L3.mode = null; L3.drawer = null; const el = $('loadout'); if (el) el.classList.remove('l3on'); const r = _l3OpenLo.apply(this, arguments);
  if (!window.L3_CLASSIC) try { l3Open('ws', 'p'); setTimeout(() => { const f = document.querySelector('#l3 .l3-card.on'); if (f) f.focus(); }, 0); } catch (e) { reportError(e); }   // 1.2.153: the WEAPONS tab lands on the new weapon select
  return r; };
