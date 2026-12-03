/* ================================================================== THE SHOP (1.2.121, the owner: "make the rewards tab a shop" ->
   "make the shop like in Rainbow 6 but with what we have"). The REWARDS screen is now the SHOP, laid out like a game storefront
   (tabs, a featured page, bundles, browse by type, a detail panel with a big preview and PURCHASE -> CONFIRM), with our own
   items and only DZ (earned by playing; no real money).
   FEATURED: the featured event pack big (BUY / OPEN FREE / BUY THE WHOLE PACK at 20% off), 3 bundles of the day, the DEAL OF
     THE DAY (40% off) and 6 daily deals (all change at midnight).
   PACKS: STASH PACKS + CHANCE BOXES.  BUNDLES: a themed bundle per colour theme (2 camos, a finish, a charm, a banner) at 30% off.
   WEAPON SKINS / CHARMS / BANNERS: every box item, buy it outright (search, rarity filter, 60 at a time).
   FREE: the daily reward and the level rewards.
   Direct prices: 400 / 900 / 1800 / 3500 DZ by rarity (a sure thing costs more than a box roll). */
const SHOP = { tab: 'feat', sel: null, conf: null, q: '', rf: null, n: 60 };
const SH_PRICE = [400, 900, 1800, 3500];
const SH_TABS = [['feat', 'FEATURED'], ['packs', 'PACKS'], ['bundles', 'BUNDLES'], ['skins', 'WEAPON SKINS'], ['charms', 'CHARMS'], ['banners', 'BANNERS'], ['free', 'FREE']];
const shDay = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
const shRng = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function shPrice(c, k) { return Math.round(SH_PRICE[c.r] * (k || 1) / 10) * 10; }
function shShopItems(kind) { return BOX_POOL.filter(c => kind === 'skins' ? (c.kind === 'camo' || c.kind === 'skin') : kind === 'charms' ? c.kind === 'charm' : c.kind === 'banner'); }
// the day's deals: 6 items + the deal of the day, the same for everyone that day
function shDeals() {
  const day = shDay(); if (SHOP.dealDay === day && SHOP.deals) return SHOP.deals; const R = shRng(day * 7919), pool = BOX_POOL.slice(), pick = () => pool.splice((R() * pool.length) | 0, 1)[0];
  const dod = (() => { for (let i = 0; i < 40; i++) { const c = pick(); if (c && c.r >= 2) return c; } return pick(); })(); const list = []; for (let i = 0; i < 6; i++) list.push(pick());
  SHOP.dealDay = day; SHOP.deals = { dod, list }; return SHOP.deals;
}
function shDealK(c) { const d = shDeals(); return d.dod === c ? 0.6 : d.list.includes(c) ? 0.85 : 1; }
// bundles: one per colour theme of the general items
function shBundles() {
  if (SHOP.bundles) return SHOP.bundles; const by = {};
  for (const c of BOX_POOL) { if (!c.c3) continue; const th = c.name.split(' ')[0]; (by[th] = by[th] || []).push(c); }
  SHOP.bundles = Object.keys(by).map(th => { const L = by[th], take = (k, n) => L.filter(c => c.kind === k).sort((a, b) => b.r - a.r).slice(0, n);
    return { id: th.toLowerCase(), name: th + ' BUNDLE', items: [...take('camo', 2), ...take('skin', 1), ...take('charm', 1), ...take('banner', 1)] }; }).filter(b => b.items.length >= 4);
  return SHOP.bundles;
}
function shBundleCost(b) { const L = b.items.filter(c => !PROG.owned[c.id]); return { left: L, cost: Math.round(L.reduce((a, c) => a + shPrice(c), 0) * 0.7 / 10) * 10 }; }
function shPackWhole(p) { const L = pk3Left(p); return { left: L, cost: Math.round(L.length * pk3Cost(p) * 0.8 / 10) * 10 }; }
function shTimer() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = (m - n) / 1000 | 0; return `${(s / 3600) | 0}H ${((s % 3600) / 60) | 0}M`; }
/* ---------- drawing */
const shTile = (c, price, tag) => `<button class="sh-t${PROG.owned[c.id] ? ' own' : ''}${SHOP.sel === c.id ? ' on' : ''}" data-act="rw-sh-sel-${c.id}" style="--rc:${RAR[c.r].col}"><span class="sh-sw" style="background-image:url(${swatchUrl(c.id)})"></span>${tag ? `<em>${tag}</em>` : ''}<b>${c.name}</b><small>${RAR[c.r].name} ${kindName(c)}</small><i>${PROG.owned[c.id] ? 'OWNED' : `${dzIcon()}${price.toLocaleString()}`}</i></button>`;
function shDetail() {
  const c = COS[SHOP.sel]; if (!c) return `<div class="sh-det empty"><small>SELECT AN ITEM</small><p>Pick anything in the shop to see it big, then buy it with DZ.</p></div>`;
  const own = !!PROG.owned[c.id], price = shPrice(c, shDealK(c)), conf = SHOP.conf === c.id;
  return `<div class="sh-det" style="--rc:${RAR[c.r].col}"><small>${RAR[c.r].name} ${kindName(c)}</small><div class="sh-big"><img src="${swatchUrl(c.id)}" alt=""></div><b>${c.name}</b>
${shDealK(c) < 1 && !own ? `<em class="sh-off">${Math.round((1 - shDealK(c)) * 100)}% OFF TODAY</em>` : ''}
${own ? `<button class="btn primary" data-act="rw-sh-eq">EQUIP</button><span class="sh-note">OWNED</span>` : `<button class="btn primary${conf ? ' conf' : ''}" data-act="rw-sh-buy"${PROG.dz < price ? ' disabled' : ''}>${conf ? 'CONFIRM PURCHASE · ' : 'PURCHASE · '}${dzIcon()}${price.toLocaleString()}</button><span class="sh-note">${PROG.dz < price ? `YOU NEED ${(price - PROG.dz).toLocaleString()} MORE DZ` : 'OR TRY YOUR LUCK IN A PACK OR A BOX'}</span>`}</div>`;
}
function shHero() {
  const p = pk3Featured(), w = shPackWhole(p), tok = PROG.pkt | 0, conf = SHOP.conf === 'whole_' + p.id;
  return `<div class="sh-hero" style="--pc:${pkHex(p.tcol)}"><div class="sh-hero-art">${p.items.slice(0, 8).map(c => `<img src="${swatchUrl(c.id)}" alt="">`).join('')}</div>
<div class="sh-hero-t"><small>FEATURED EVENT · 25% OFF</small><b>${p.name}</b><p>${p.items.length - w.left.length} / ${p.items.length} COLLECTED · EVERY PULL IS NEW · FINISH IT FOR ${p.fin.name}</p>
<div class="sh-hero-b">${w.left.length ? `${tok > 0 ? `<button class="btn primary" data-act="rw-pkf-${p.id}">OPEN FREE · ${tok}</button>` : ''}<button class="btn${tok > 0 ? '' : ' primary'}" data-act="rw-pk-${p.id}"${PROG.dz < pk3Cost(p) ? ' disabled' : ''}>BUY A PACK · ${dzIcon()}${pk3Cost(p)}</button>
<button class="btn${conf ? ' conf' : ''}" data-act="rw-sh-whole-${p.id}"${PROG.dz < w.cost ? ' disabled' : ''}>${conf ? 'CONFIRM · ' : 'BUY THE WHOLE PACK · '}${dzIcon()}${w.cost.toLocaleString()}</button>` : '<b class="sh-done">COMPLETE</b>'}<button class="btn" data-act="rw-pks-${p.id}">CONTENTS</button></div></div></div>`;
}
function shBundleHtml(b) {
  const { left, cost } = shBundleCost(b), conf = SHOP.conf === 'bun_' + b.id;
  return `<div class="sh-bun"><div class="sh-bun-art">${b.items.map(c => `<button class="sh-mini${PROG.owned[c.id] ? ' own' : ''}" data-act="rw-sh-sel-${c.id}" style="--rc:${RAR[c.r].col}"><img src="${swatchUrl(c.id)}" alt=""></button>`).join('')}</div><b>${b.name}</b><small>${b.items.length} ITEMS · ${left.length ? `${left.length} TO GET · 30% OFF` : 'ALL OWNED'}</small>
${left.length ? `<button class="btn primary${conf ? ' conf' : ''}" data-act="rw-sh-bun-${b.id}"${PROG.dz < cost ? ' disabled' : ''}>${conf ? 'CONFIRM · ' : 'BUY BUNDLE · '}${dzIcon()}${cost.toLocaleString()}</button>` : '<span class="sh-note">OWNED</span>'}</div>`;
}
function shBrowse(kind) {
  const q = SHOP.q.trim().toUpperCase(), all = shShopItems(kind).filter(c => (!q || c.name.includes(q)) && (SHOP.rf == null || c.r === SHOP.rf)).sort((a, b) => (!!PROG.owned[a.id] - !!PROG.owned[b.id]) || (b.r - a.r) || a.name.localeCompare(b.name)), L = all.slice(0, SHOP.n);
  return `<div class="sh-filt"><input id="shQ" placeholder="SEARCH" value="${SHOP.q.replace(/"/g, '')}" autocomplete="off"><button class="cod-tab${SHOP.rf == null ? ' on' : ''}" data-act="rw-sh-rfa">ALL</button>${[0, 1, 2, 3].map(i => `<button class="cod-tab${SHOP.rf === i ? ' on' : ''}" data-act="rw-sh-rf${i}" style="color:${RAR[i].col}">${RAR[i].name}</button>`).join('')}<em>${all.length} ITEMS · ${all.filter(c => PROG.owned[c.id]).length} OWNED</em></div>
<div class="sh-grid">${L.map(c => shTile(c, shPrice(c, shDealK(c)), shDealK(c) < 1 ? 'DEAL' : '')).join('')}</div>${all.length > L.length ? `<button class="btn sh-more" data-act="rw-sh-more">SHOW MORE · ${all.length - L.length} LEFT</button>` : ''}`;
}
function shLayout() {
  const scr = $('rewards'); if (!scr || $('shMain')) return;
  { // build the shop layout once; the old cards keep their ids so the old code still fills them
    const body = scr.querySelector('.rw-body'); body.className = 'rw-body sh-body';
    body.innerHTML = `<div class="sh-mainwrap"><div id="shMain"></div><div class="sh-sec" data-sec="packs"><div class="rw-card" id="rwBox"></div></div><div class="sh-sec sh-free" data-sec="free"><div class="rw-card" id="rwDaily"></div><div class="rw-card rw-track" id="rwTrack"></div></div></div><div id="shSide"></div>`;
    const t = scr.querySelector('.cod-title'); if (t) t.innerHTML = '<small>DZ · PACKS · BUNDLES · DEALS</small><b>SHOP</b>';
    const top = scr.querySelector('.cod-top'); if (top && !$('shTabs')) top.querySelector('div[style]').outerHTML = '<nav class="cod-nav sh-tabs" id="shTabs"></nav>';
  }
}
function shRender() {
  const scr = $('rewards'); if (!scr) return; shLayout(); const host = $('shMain');
  $('shTabs').innerHTML = SH_TABS.map(([k, n]) => `<button class="cod-tab${SHOP.tab === k ? ' on' : ''}" data-act="rw-sh-tab-${k}">${n}</button>`).join('');
  for (const s of scr.querySelectorAll('.sh-sec')) s.style.display = s.dataset.sec === SHOP.tab ? '' : 'none';
  const pk = scr.querySelector('#rwBox .pk3'); if (pk && pk.parentNode.firstElementChild !== pk) pk.parentNode.prepend(pk);   // packs above the chance boxes
  let h = '';
  if (SHOP.tab === 'feat') { const d = shDeals(), B = shBundles(), R = shRng(shDay()), bun = B.slice().sort(() => R() - 0.5).slice(0, 3);
    h = shHero() + `<div class="sh-row-h"><small>DEAL OF THE DAY · 40% OFF</small><small>DAILY DEALS · 15% OFF · NEW IN ${shTimer()}</small></div><div class="sh-deals">${shTile(d.dod, shPrice(d.dod, 0.6), 'DEAL OF THE DAY')}${d.list.map(c => shTile(c, shPrice(c, 0.85), '15% OFF')).join('')}</div>
<div class="sh-row-h"><small>TODAY'S BUNDLES</small></div><div class="sh-buns">${bun.map(shBundleHtml).join('')}</div>`; }
  else if (SHOP.tab === 'bundles') h = `<div class="sh-row-h"><small>BUNDLES · 2 CAMOS + A FINISH + A CHARM + A BANNER · 30% OFF WHAT YOU DON'T OWN</small></div><div class="sh-buns all">${shBundles().map(shBundleHtml).join('')}</div>`;
  else if (SHOP.tab === 'skins' || SHOP.tab === 'charms' || SHOP.tab === 'banners') h = shBrowse(SHOP.tab);
  host.innerHTML = h; host.style.display = h ? '' : 'none';
  const side = $('shSide'); side.innerHTML = SHOP.tab === 'packs' || SHOP.tab === 'free' ? '' : shDetail(); side.style.display = side.innerHTML ? '' : 'none'; const bd = scr.querySelector('.sh-body'); if (bd) bd.classList.toggle('noside', !side.innerHTML);
  const q = $('shQ'); if (q) { q.oninput = () => { SHOP.q = q.value; SHOP.n = 60; const pos = q.selectionStart; shRender(); const q2 = $('shQ'); q2.focus(); q2.setSelectionRange(pos, pos); }; q.onkeydown = e => e.stopPropagation(); }
}
const _shRender = renderRewards;
renderRewards = function () { shLayout(); const r = _shRender.apply(this, arguments); try { shRender(); } catch (e) { reportError(e); } return r; };
/* ---------- buying */
function shGive(c) { PROG.owned[c.id] = Date.now(); PROG.drops.unshift({ id: c.id, gun: null, dup: false, t: Date.now() }); PROG.drops = PROG.drops.slice(0, 8); }
function shEquip(c) {
  if (c.kind === 'camo' || c.kind === 'skin') { PROG.equip.all = c.id; for (const g in PROG.equip.guns) delete PROG.equip.guns[g]; }
  else if (c.kind === 'charm') { PROG.chm = PROG.chm || { all: null, guns: {} }; PROG.chm.all = c.id; }
  else if (c.kind === 'sticker') { PROG.stk = PROG.stk || { all: null, guns: {} }; PROG.stk.all = c.id; }
  else if (c.kind === 'banner') PROG.banner = c.id;
  saveProg(); try { toast2(c.name + ' EQUIPPED'); renderMenuCard(); } catch (e) {}
}
function shBuy() {
  const c = COS[SHOP.sel]; if (!c || PROG.owned[c.id]) return; const price = shPrice(c, shDealK(c)); if (PROG.dz < price) return;
  if (SHOP.conf !== c.id) { SHOP.conf = c.id; try { sfx.ui(); } catch (e) {} renderRewards(); focusFirst('#shSide [data-act="rw-sh-buy"]'); return; }
  PROG.dz -= price; shGive(c); SHOP.conf = null; saveProg(); try { (c.r >= 2 ? sfx.streak : sfx.ui)(); toast2('PURCHASED · ' + c.name); } catch (e) {} renderRewards(); focusFirst('#shSide [data-act="rw-sh-eq"]');
}
function shBuyBundle(id) {
  const b = shBundles().find(x => x.id === id); if (!b) return; const { left, cost } = shBundleCost(b); if (!left.length || PROG.dz < cost) return;
  if (SHOP.conf !== 'bun_' + id) { SHOP.conf = 'bun_' + id; renderRewards(); focusFirst(`[data-act="rw-sh-bun-${id}"]`); return; }
  PROG.dz -= cost; for (const c of left) shGive(c); SHOP.conf = null; saveProg(); try { sfx.streak(); toast2(b.name + ' · ' + left.length + ' ITEMS ADDED'); } catch (e) {} renderRewards();
}
function shBuyWhole(pid) {
  const p = COS3.packs.find(q => q.id === pid); if (!p) return; const { left, cost } = shPackWhole(p); if (!left.length || PROG.dz < cost) return;
  if (SHOP.conf !== 'whole_' + pid) { SHOP.conf = 'whole_' + pid; renderRewards(); focusFirst(`[data-act="rw-sh-whole-${pid}"]`); return; }
  PROG.dz -= cost; for (const c of left) shGive(c); if (!PROG.owned[p.fin.id]) PROG.owned[p.fin.id] = Date.now(); SHOP.conf = null; saveProg(); try { sfx.streak(); toast2(p.name + ' COMPLETE · ' + p.fin.name + ' UNLOCKED'); } catch (e) {} renderRewards();
}
const _shAct = lockerAct;
lockerAct = function (act) {
  let m = /^rw-sh-tab-(\w+)$/.exec(act); if (m) { SHOP.tab = m[1]; SHOP.conf = null; SHOP.n = 60; try { sfx.ui(); } catch (e) {} renderRewards(); focusFirst('#shTabs .on'); return true; }
  m = /^rw-sh-sel-(.+)$/.exec(act); if (m && COS[m[1]]) { SHOP.sel = m[1]; SHOP.conf = null; try { sfx.ui(); } catch (e) {} renderRewards(); focusFirst('#shSide .btn'); return true; }
  if (act === 'rw-sh-buy') { shBuy(); return true; }
  if (act === 'rw-sh-eq') { const c = COS[SHOP.sel]; if (c && PROG.owned[c.id]) shEquip(c); return true; }
  m = /^rw-sh-bun-(\w+)$/.exec(act); if (m) { shBuyBundle(m[1]); return true; }
  m = /^rw-sh-whole-(\w+)$/.exec(act); if (m) { shBuyWhole(m[1]); return true; }
  m = /^rw-sh-rf(\d|a)$/.exec(act); if (m) { SHOP.rf = m[1] === 'a' ? null : +m[1]; SHOP.n = 60; renderRewards(); return true; }
  if (act === 'rw-sh-more') { SHOP.n += 60; renderRewards(); return true; }
  return _shAct.apply(this, arguments);
};
const _shOpen = openRewards;
openRewards = function () { const r = _shOpen.apply(this, arguments); setTimeout(() => focusFirst('#shTabs .on'), 40); return r; };
(() => { const st = document.createElement('style'); st.textContent = `
#rewards .sh-tabs{flex:1;display:flex;gap:2px;justify-content:center;flex-wrap:wrap}
.sh-body{display:grid!important;grid-template-columns:1fr 300px;gap:14px;align-items:start}.sh-body.noside{grid-template-columns:1fr}.sh-mainwrap{min-width:0;display:flex;flex-direction:column;gap:12px}
.sh-free{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.sh-hero{display:grid;grid-template-columns:1.1fr 1fr;gap:16px;padding:14px;background:linear-gradient(110deg,color-mix(in srgb,var(--pc) 30%,#0c0d0e),#0c0d0e 70%);border:1px solid color-mix(in srgb,var(--pc) 60%,transparent);border-left:4px solid var(--pc)}
.sh-hero-art{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.sh-hero-art img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:3px;box-shadow:0 4px 14px rgba(0,0,0,.5)}
.sh-hero-t{display:flex;flex-direction:column;justify-content:center;gap:6px}.sh-hero-t small{color:var(--pc);letter-spacing:.2em;font-weight:700}.sh-hero-t>b{font-size:38px;letter-spacing:.04em;line-height:1}.sh-hero-t p{font-size:12px;opacity:.8;margin:0}
.sh-hero-b{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.sh-hero-b .btn{font-size:11px}.sh-done{color:#5dff7a;letter-spacing:.1em}
.sh-row-h{display:flex;justify-content:space-between;margin-top:4px}.sh-row-h small{letter-spacing:.15em;opacity:.8}
.sh-deals{display:grid;grid-template-columns:1.6fr repeat(6,1fr);gap:8px}.sh-deals .sh-t:first-child{grid-row:span 1}
.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}
.sh-t{position:relative;display:flex;flex-direction:column;gap:3px;text-align:left;padding:6px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);border-bottom:3px solid var(--rc);color:#fff;cursor:pointer;min-width:0}
.sh-t:hover,.sh-t:focus,.sh-t.on{background:rgba(255,255,255,.08);outline:1px solid var(--rc)}.sh-t.own{opacity:.55}
.sh-sw{display:block;width:100%;aspect-ratio:1;background-size:cover;background-position:center;border-radius:2px;background-color:#0b0c0d}
.sh-t b{font-size:11px;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sh-t small{font-size:9px;color:var(--rc);letter-spacing:.08em}.sh-t i{font-style:normal;font-size:12px;font-weight:700;display:flex;align-items:center;gap:3px}
.sh-t em{position:absolute;top:8px;left:8px;font-style:normal;font-size:9px;font-weight:700;background:#5dff7a;color:#000;padding:1px 5px;letter-spacing:.06em}
.sh-buns{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.sh-buns.all{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.sh-bun{display:flex;flex-direction:column;gap:5px;padding:9px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.1)}.sh-bun>b{letter-spacing:.06em}.sh-bun>small{font-size:10px;opacity:.75;letter-spacing:.08em}
.sh-bun-art{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.sh-mini{padding:0;border:0;border-bottom:2px solid var(--rc);background:none;cursor:pointer}.sh-mini img{width:100%;aspect-ratio:1;object-fit:cover;display:block}.sh-mini.own{opacity:.45}
.sh-filt{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.sh-filt input{background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.18);color:#fff;padding:5px 8px;width:170px;font:inherit;font-size:12px}.sh-filt .cod-tab{font-size:11px;padding:3px 8px}.sh-filt em{font-style:normal;font-size:11px;opacity:.6;margin-left:auto}
.sh-more{align-self:center;margin-top:8px}
#shSide{position:sticky;top:0}.sh-det{display:flex;flex-direction:column;gap:8px;padding:12px;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.12);border-top:3px solid var(--rc,#666)}
.sh-det small{color:var(--rc);letter-spacing:.18em;font-weight:700}.sh-det>b{font-size:22px;letter-spacing:.04em}.sh-big{width:100%;aspect-ratio:1;border:1px solid var(--rc);box-shadow:0 0 30px color-mix(in srgb,var(--rc) 40%,transparent);background:#0b0c0d}.sh-big img{width:100%;height:100%;object-fit:cover}
.sh-det.empty{opacity:.7}.sh-det.empty p{font-size:12px}.sh-note{font-size:10px;opacity:.65;letter-spacing:.08em}.sh-off{font-style:normal;color:#5dff7a;font-weight:700;letter-spacing:.1em;font-size:12px}
.btn.conf{background:#5dff7a!important;color:#000!important}
@media (max-width:1100px){.sh-body{grid-template-columns:1fr}.sh-deals{grid-template-columns:repeat(3,1fr)}.sh-hero{grid-template-columns:1fr}.sh-buns{grid-template-columns:1fr}}`; document.head.appendChild(st); })();
