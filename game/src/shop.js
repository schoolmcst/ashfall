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
const SH_PRICE = [400, 900, 1800, 3500, 12000, 25000];
const SH_TABS = [['feat', 'FEATURED'], ['packs', 'PACKS'], ['bundles', 'BUNDLES'], ['skins', 'WEAPON SKINS'], ['charms', 'CHARMS'], ['banners', 'BANNERS'], ['all', 'EVERYTHING'], ['free', 'FREE']];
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
/* ---------- 1.2.122: the marketplace look (the owner sent a dark skin-market picture: sidebar, filter bar, a hero banner, a
   BEST DEAL card, HOT DEALS cards with the weapon wearing the skin, blue BUY buttons, orange discounts). Skins are shown on a
   real gun (gunPic renders it; thumbTick now also runs on this screen and the pictures fill in as they are made). */
const SH_GUNS = () => SHOP.guns || (SHOP.guns = lockerGuns().filter(d => CATS[d.cat] && CATS[d.cat].slot === 'primary').map(d => d.id));
const shHash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
function shPicUrl(c, gun) {
  if (c.kind === 'banner' || c.kind === 'sticker') return { url: swatchUrl(c.id), wide: c.kind === 'banner' };
  const G = SH_GUNS(), g = gun || G[shHash(c.id) % G.length], pic = c.kind === 'charm' ? gunPic(g, null, null, c.id) : gunPic(g, c.id); return { url: pic.url, key: pic.key, ph: swatchUrl(c.id) };
}
const shImg = (c, cls, gun) => { const p = shPicUrl(c, gun); return p.url ? `<img class="${cls}${p.wide ? ' wide' : ''}" src="${p.url}" alt="">` : `<img class="${cls} wait" src="${p.ph}" data-pk="${p.key}" alt="">`; };
const shOff = c => Math.round((1 - shDealK(c)) * 100);
const shPriceHtml = c => { const k = shDealK(c), p = shPrice(c, k); return `${k < 1 ? `<s>${shPrice(c).toLocaleString()}</s>` : ''}<span class="sh-dz">${dzIcon()}${p.toLocaleString()}</span>`; };
function shCard(c, wide) {
  const own = !!PROG.owned[c.id], conf = SHOP.conf === c.id, off = shOff(c);
  return `<div class="sh-c${own ? ' own' : ''}${SHOP.sel === c.id ? ' on' : ''}${wide ? ' w' : ''}" style="--rc:${RAR[c.r].col}"><div class="sh-c-top"><b>${c.name}</b>${off ? `<em>-${off}%</em>` : ''}</div><span class="sh-rt">${RAR[c.r].name} ${kindName(c)}</span>
<button class="sh-c-pic" data-act="rw-sh-sel-${c.id}">${shImg(c, 'sh-gun')}</button><div class="sh-c-bot"><div class="sh-c-pr">${own ? '<span class="sh-own">OWNED</span>' : shPriceHtml(c)}</div>
${own ? `<button class="sh-b ghost" data-act="rw-sh-qe-${c.id}">EQUIP</button>` : `<button class="sh-b ghost" data-act="rw-sh-sel-${c.id}">VIEW</button><button class="sh-b${conf ? ' conf' : ''}" data-act="rw-sh-qb-${c.id}"${PROG.dz < shPrice(c, shDealK(c)) ? ' disabled' : ''}>${conf ? 'CONFIRM' : 'BUY'}</button>`}</div></div>`;
}
const shTile = c => shCard(c);
function shDetail() {
  const c = COS[SHOP.sel] || shDeals().dod; if (!c) return '';
  const own = !!PROG.owned[c.id], price = shPrice(c, shDealK(c)), conf = SHOP.conf === c.id, best = !COS[SHOP.sel];
  return `<div class="sh-det" style="--rc:${RAR[c.r].col}"><div class="sh-det-h"><small>${best ? 'BEST DEAL' : 'SELECTED'}</small>${shOff(c) && !own ? `<em>-${shOff(c)}%</em>` : ''}</div>
<div class="sh-det-pic">${shImg(c, 'sh-gun big')}</div><b>${c.name}</b><span class="sh-rt">${RAR[c.r].name} ${kindName(c)}</span>
<div class="sh-det-pr">${own ? '<span class="sh-own">OWNED</span>' : shPriceHtml(c)}</div>
${own ? `<button class="sh-b full" data-act="rw-sh-qe-${c.id}">EQUIP</button>` : `<button class="sh-b full${conf ? ' conf' : ''}" data-act="rw-sh-qb-${c.id}"${PROG.dz < price ? ' disabled' : ''}>${conf ? 'CONFIRM PURCHASE' : 'BUY NOW'}</button><span class="sh-note">${PROG.dz < price ? `YOU NEED ${(price - PROG.dz).toLocaleString()} MORE DZ` : 'BOUGHT ITEMS ARE YOURS FOR GOOD'}</span>`}</div>`;
}
function shLeft() {
  const tok = PROG.pkt | 0, ch = typeof pk3Chance === 'function' ? pk3Chance() : 2, d = shDeals().dod, F = pk3Featured(), drops = (PROG.drops || []).filter(x => COS[x.id]).slice(0, 4);
  return `<div class="sh-l-card"><small class="sh-l-h">YOUR WALLET</small><div class="sh-wal">${dzIcon()}<b>${(PROG.dz | 0).toLocaleString()}</b></div><span class="sh-note">EARN DZ BY PLAYING · DAILY REWARD ON THE FREE TAB</span></div>
<div class="sh-l-card" style="--rc:${pkHex(F.tcol)}"><small class="sh-l-h hot">STASH PACKS</small><div class="sh-l-pk"><b>${tok}</b><span>TO OPEN</span></div><i class="sh-bar"><u style="width:${ch}%"></u></i><span class="sh-note">NEXT PACK CHANCE ${Math.round(ch * 10) / 10}% · WIN TO ROLL</span><button class="sh-b full" data-act="rw-sh-tab-packs">${tok ? 'OPEN PACKS' : 'GO TO PACKS'}</button></div>
<div class="sh-l-card" style="--rc:${RAR[d.r].col}"><small class="sh-l-h hot">DEAL OF THE DAY</small>${shImg(d, 'sh-gun')}<b class="sh-l-n">${d.name}</b><span class="sh-rt">${RAR[d.r].name} ${kindName(d)}</span><div class="sh-c-pr">${PROG.owned[d.id] ? '<span class="sh-own">OWNED</span>' : shPriceHtml(d)}</div><button class="sh-b full" data-act="rw-sh-sel-${d.id}">VIEW DEAL</button><span class="sh-note">NEW DEALS IN ${shTimer()}</span></div>
${drops.length ? `<div class="sh-l-card"><small class="sh-l-h">LAST PULLS</small>${drops.map(x => { const c = COS[x.id]; return `<div class="sh-l-drop" style="--rc:${RAR[c.r].col}"><img src="${swatchUrl(c.id)}" alt=""><span><b>${c.name}</b><small>${RAR[c.r].name}</small></span></div>`; }).join('')}</div>` : ''}`;
}
function shFilterBar() {
  const opt = (k, list, cur) => `<label class="sh-sel"><small>${k}</small><select data-shf="${k}">${list.map(([v, n]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  return `<div class="sh-fbar"><label class="sh-sel sh-q"><small>SEARCH</small><input id="shQ" placeholder="ITEM NAME" value="${SHOP.q.replace(/"/g, '')}" autocomplete="off"></label>
${opt('TYPE', [['all', 'EVERYTHING'], ['skins', 'WEAPON SKINS'], ['charms', 'CHARMS'], ['banners', 'BANNERS']], /^(skins|charms|banners|all)$/.test(SHOP.tab) ? SHOP.tab : 'all')}${opt('RARITY', [['', 'ANY'], [0, 'COMMON'], [1, 'RARE'], [2, 'EPIC'], [3, 'LEGENDARY']], SHOP.rf == null ? '' : SHOP.rf)}
${opt('PRICE', [['', 'ANY'], [500, 'UNDER 500'], [1000, 'UNDER 1,000'], [2000, 'UNDER 2,000']], SHOP.pmax || '')}${opt('SORT', [['rar', 'RAREST FIRST'], ['lo', 'PRICE LOW-HIGH'], ['hi', 'PRICE HIGH-LOW'], ['az', 'A-Z']], SHOP.sort || 'rar')}</div>`;
}
function shHero() {
  const p = pk3Featured(), w = shPackWhole(p), tok = PROG.pkt | 0, conf = SHOP.conf === 'whole_' + p.id, top = p.items.filter(c => c.kind === 'camo' || c.kind === 'skin').sort((a, b) => b.r - a.r)[0] || p.items[0], G = SH_GUNS();
  return `<div class="sh-hero" style="--pc:${pkHex(p.tcol)}"><div class="sh-hero-bg"></div><div class="sh-hero-pic">${shImg(top, 'sh-gun hero', G[0])}</div>
<div class="sh-hero-t"><small>FEATURED BUNDLE</small><b>${p.name}</b><p>${p.items.length - w.left.length} / ${p.items.length} COLLECTED · EVERY PULL IS NEW · FINISH IT FOR ${p.fin.name}</p><div class="sh-hero-art">${p.items.slice(0, 6).map(c => `<img src="${swatchUrl(c.id)}" alt="">`).join('')}</div></div></div>
<div class="sh-cta" style="--pc:${pkHex(p.tcol)}"><span>${w.left.length ? `ONE PULL <b>${dzIcon()}${pk3Cost(p)}</b> · 25% OFF THIS WEEK · OR GET ALL ${w.left.length} LEFT AT <b>20% OFF</b>` : '<b>COLLECTION COMPLETE</b>'}</span>
<div>${w.left.length ? `<button class="sh-b" data-act="rw-pk-${p.id}"${PROG.dz < pk3Cost(p) ? ' disabled' : ''}>PULL ONE</button><button class="sh-b hot${conf ? ' conf' : ''}" data-act="rw-sh-whole-${p.id}"${PROG.dz < w.cost ? ' disabled' : ''}>${conf ? 'CONFIRM · ' : 'GET THEM ALL · '}${w.cost.toLocaleString()}</button>` : ''}<button class="sh-b ghost" data-act="rw-pks-${p.id}">CONTENTS</button></div></div>`;
}
function shBundleHtml(b) {
  const { left, cost } = shBundleCost(b), conf = SHOP.conf === 'bun_' + b.id, full = Math.round(b.items.filter(c => !PROG.owned[c.id]).reduce((a, c) => a + shPrice(c), 0) / 10) * 10, lead = b.items.find(c => c.kind === 'camo') || b.items[0];
  return `<div class="sh-c sh-bun" style="--rc:${RAR[lead.r].col}"><div class="sh-c-top"><b>${b.name}</b>${left.length ? '<em>-30%</em>' : ''}</div><span class="sh-rt">${b.items.length} ITEMS · ${left.length ? `${left.length} TO GET` : 'ALL OWNED'}</span>
<button class="sh-c-pic" data-act="rw-sh-sel-${lead.id}">${shImg(lead, 'sh-gun')}</button><div class="sh-bun-art">${b.items.map(c => `<button class="sh-mini${PROG.owned[c.id] ? ' own' : ''}" data-act="rw-sh-sel-${c.id}" style="--rc:${RAR[c.r].col}"><img src="${swatchUrl(c.id)}" alt=""></button>`).join('')}</div>
<div class="sh-c-bot"><div class="sh-c-pr">${left.length ? `<s>${full.toLocaleString()}</s><span class="sh-dz">${dzIcon()}${cost.toLocaleString()}</span>` : '<span class="sh-own">OWNED</span>'}</div>${left.length ? `<button class="sh-b${conf ? ' conf' : ''}" data-act="rw-sh-bun-${b.id}"${PROG.dz < cost ? ' disabled' : ''}>${conf ? 'CONFIRM' : 'BUY BUNDLE'}</button>` : ''}</div></div>`;
}
function shBrowse(kind) {
  const q = SHOP.q.trim().toUpperCase(), k = kind === 'all' ? null : kind, src = k ? shShopItems(k) : BOX_POOL.filter(c => c.kind !== 'sticker');
  let all = src.filter(c => (!q || c.name.includes(q)) && (SHOP.rf == null || c.r === SHOP.rf) && (!SHOP.pmax || shPrice(c, shDealK(c)) < SHOP.pmax));
  const pr = c => shPrice(c, shDealK(c)), S = SHOP.sort || 'rar';
  all.sort((a, b) => (!!PROG.owned[a.id] - !!PROG.owned[b.id]) || (S === 'lo' ? pr(a) - pr(b) : S === 'hi' ? pr(b) - pr(a) : S === 'az' ? a.name.localeCompare(b.name) : (b.r - a.r) || a.name.localeCompare(b.name)));
  const L = all.slice(0, SHOP.n);
  return `<div class="sh-row-h"><b>${{ skins: 'WEAPON SKINS', charms: 'CHARMS', banners: 'BANNERS', all: 'EVERYTHING' }[kind] || ''}</b><small>${all.length} ITEMS · ${all.filter(c => PROG.owned[c.id]).length} OWNED</small></div>
<div class="sh-grid">${L.map(c => shCard(c)).join('')}</div>${all.length > L.length ? `<button class="sh-b ghost sh-more" data-act="rw-sh-more">SHOW MORE · ${all.length - L.length} LEFT</button>` : ''}`;
}
function shLayout() {
  const scr = $('rewards'); if (!scr || $('shMain')) return;
  const body = scr.querySelector('.rw-body'); body.className = 'rw-body sh-body';
  body.innerHTML = `<aside id="shLeft"></aside><div class="sh-mainwrap"><div id="shMain"></div><div class="sh-sec" data-sec="packs"><div class="rw-card" id="rwBox"></div></div><div class="sh-sec sh-free" data-sec="free"><div class="rw-card" id="rwDaily"></div><div class="rw-card rw-track" id="rwTrack"></div></div></div><div id="shSide"></div>`;
  const t = scr.querySelector('.cod-title'); if (t) t.innerHTML = '<small>DZ · PACKS · BUNDLES · DEALS</small><b>SHOP</b>';
  const top = scr.querySelector('.cod-top'); if (top && !$('shTabs')) top.querySelector('div[style]').outerHTML = '<nav class="cod-nav sh-tabs" id="shTabs"></nav>';
  scr.classList.add('sh-scr');
}
function shRender() {
  const scr = $('rewards'); if (!scr) return; shLayout(); const host = $('shMain');
  $('shTabs').innerHTML = SH_TABS.map(([k, n]) => `<button class="cod-tab${SHOP.tab === k ? ' on' : ''}" data-act="rw-sh-tab-${k}">${n}</button>`).join('');
  for (const s of scr.querySelectorAll('.sh-sec')) s.style.display = s.dataset.sec === SHOP.tab ? '' : 'none';
  const pk = scr.querySelector('#rwBox .stp'); if (pk && pk.parentNode.firstElementChild !== pk) pk.parentNode.prepend(pk);
  let h = '';
  if (SHOP.tab === 'feat') { const d = shDeals(), B = shBundles(), R = shRng(shDay()), bun = B.slice().sort(() => R() - 0.5).slice(0, 3);
    h = shFilterBar() + shPrimeHtml() + shMastersHtml() + `<div class="sh-toprow"><div class="sh-herowrap">${shHero()}</div></div>
<div class="sh-row-h"><b class="hot">HOT DEALS</b><small>15% OFF · NEW IN ${shTimer()}</small></div><div class="sh-deals">${d.list.map(c => shCard(c)).join('')}</div>
<div class="sh-row-h"><b>TODAY'S BUNDLES</b><small>30% OFF WHAT YOU DON'T OWN</small></div><div class="sh-buns">${bun.map(shBundleHtml).join('')}</div>`; }
  else if (SHOP.tab === 'bundles') h = `<div class="sh-row-h"><b class="hot">EVENT BUNDLES</b><small>12 THEMED COLLECTIONS · PULL ONE ITEM AT A TIME OR GET THEM ALL</small></div>${pk3Html()}<div class="sh-row-h"><b>THEME BUNDLES</b><small>2 CAMOS + A FINISH + A CHARM + A BANNER · 30% OFF WHAT YOU DON'T OWN</small></div><div class="sh-buns all">${shBundles().map(shBundleHtml).join('')}</div>`;
  else if (/^(skins|charms|banners|all)$/.test(SHOP.tab)) h = shFilterBar() + shBrowse(SHOP.tab);
  host.innerHTML = h; host.style.display = h ? '' : 'none';
  $('shLeft').innerHTML = shLeft();
  const side = $('shSide'), showSide = SHOP.tab !== 'packs' && SHOP.tab !== 'free'; side.innerHTML = showSide ? shDetail() : ''; side.style.display = showSide ? '' : 'none';
  scr.querySelector('.sh-body').classList.toggle('noside', !showSide);
  const q = $('shQ'); if (q) { q.oninput = () => { SHOP.q = q.value; SHOP.n = 60; if (SHOP.tab === 'feat') SHOP.tab = 'all'; const pos = q.selectionStart; shRender(); const q2 = $('shQ'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } }; q.onkeydown = e => e.stopPropagation(); }
  for (const s of scr.querySelectorAll('[data-shf]')) s.onchange = () => { const v = s.value, k = s.dataset.shf; if (k === 'TYPE') { SHOP.tab = v; SHOP.kind = v; } if (k === 'RARITY') SHOP.rf = v === '' ? null : +v; if (k === 'PRICE') SHOP.pmax = v ? +v : 0; if (k === 'SORT') SHOP.sort = v; if (SHOP.tab === 'feat') SHOP.tab = 'all'; SHOP.n = 60; shRender(); };
}
// the gun pictures fill in as they are rendered
const _shThumb = thumbTick;
thumbTick = function () { if (curScreen !== 'rewards') return _shThumb.apply(this, arguments); const t0 = performance.now(); let n = 0; while (THUMB.q.length && n < 4 && (n === 0 || performance.now() - t0 < 12)) { thumbOne(); n++; }
  if (n) for (const im of document.querySelectorAll('#rewards img[data-pk]')) { const u = THUMB.cache[im.dataset.pk]; if (u) { im.src = u; im.removeAttribute('data-pk'); im.classList.remove('wait'); } } };
const _shRender = renderRewards;
renderRewards = function () { shLayout(); const r = _shRender.apply(this, arguments); try { shRender(); } catch (e) { reportError(e); } return r; };
/* ---------- buying */
function shGive(c) { PROG.owned[c.id] = Date.now(); PROG.drops.unshift({ id: c.id, gun: null, dup: false, t: Date.now() }); PROG.drops = PROG.drops.slice(0, 8); }
function shEquip(c) {
  if (c.kind === 'camo' || c.kind === 'skin') { if (!equipCamoAll(c.id)) { try { toast2('EQUIP ' + c.name + ' ON ITS GUN IN THE LOCKER'); } catch (e) {} return; } }
  else if (c.kind === 'charm') { PROG.chm = PROG.chm || { all: null, guns: {} }; PROG.chm.all = c.id; }
  else if (c.kind === 'sticker') { PROG.stk = PROG.stk || { all: null, guns: {} }; PROG.stk.all = c.id; }
  else if (c.kind === 'banner') PROG.banner = c.id;
  saveProg(); try { refreshHeldCamos(); toast2(c.name + ' EQUIPPED'); renderMenuCard(); } catch (e) {}
}
function shBuy() {
  const c = COS[SHOP.sel]; if (!c || PROG.owned[c.id] || (c.r >= 4 && !shPrimeLive(c))) return; const price = shPrice(c, shDealK(c)); if (PROG.dz < price) return;
  if (SHOP.conf !== c.id) { SHOP.conf = c.id; try { sfx.ui(); } catch (e) {} renderRewards(); focusFirst(`[data-act="rw-sh-qb-${c.id}"]`); return; }
  PROG.dz -= price; shGive(c); SHOP.conf = null; saveProg(); try { (c.r >= 2 ? sfx.streak : sfx.ui)(); toast2('PURCHASED · ' + c.name); } catch (e) {} renderRewards(); focusFirst(`#shSide [data-act="rw-sh-qe-${c.id}"]`);
  if (c.secret) try { playSecretReveal(c.id, () => focusFirst(`#shSide [data-act="rw-sh-qe-${c.id}"]`)); } catch (e) {}   // a PRIME bought in the shop gets its reveal video, like a box drop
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
  m = /^rw-sh-qb-(.+)$/.exec(act); if (m && COS[m[1]]) { if (SHOP.sel !== m[1]) { SHOP.sel = m[1]; SHOP.conf = null; } shBuy(); return true; }
  m = /^rw-sh-qe-(.+)$/.exec(act); if (m && COS[m[1]] && PROG.owned[m[1]]) { SHOP.sel = m[1]; shEquip(COS[m[1]]); renderRewards(); return true; }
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
#rewards.sh-scr{--sh-bg:#0e1218;--sh-pan:#151b24;--sh-pan2:#1b2230;--sh-line:#263042;--sh-blue:#2f7cf6;--sh-hot:#ff7a1a;background:radial-gradient(ellipse at 50% -10%,#1a2232,#0b0e13 70%)}
#rewards .sh-tabs{flex:1;display:flex;gap:2px;justify-content:center;flex-wrap:wrap}#rewards .sh-tabs .cod-tab.on{color:#fff;box-shadow:inset 0 -2px 0 var(--sh-blue)}
.sh-body{display:grid!important;grid-template-columns:250px minmax(0,1fr) 290px;gap:14px;align-items:start}.sh-body.noside{grid-template-columns:250px minmax(0,1fr)}
.sh-mainwrap{min-width:0;display:flex;flex-direction:column;gap:12px}#shMain{display:flex;flex-direction:column;gap:12px}
.sh-free{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#shLeft{display:flex;flex-direction:column;gap:10px;position:sticky;top:0}
.sh-l-card{background:var(--sh-pan);border:1px solid var(--sh-line);border-radius:4px;padding:10px;display:flex;flex-direction:column;gap:6px}
.sh-l-h{font-size:10px;letter-spacing:.2em;opacity:.65;font-weight:700}.sh-l-h.hot{color:var(--sh-hot);opacity:1}
.sh-wal{display:flex;align-items:center;gap:6px}.sh-wal b{font-size:24px}.sh-l-pk{display:flex;align-items:baseline;gap:8px}.sh-l-pk b{font-size:30px;color:#5dff7a}.sh-l-pk span{font-size:11px;letter-spacing:.1em;opacity:.7}
.sh-bar{display:block;height:4px;background:#0b0e13;border-radius:2px}.sh-bar u{display:block;height:100%;background:#5dff7a;border-radius:2px}.sh-l-n{font-size:13px}
.sh-l-drop{display:flex;gap:8px;align-items:center;border-left:2px solid var(--rc);padding-left:6px}.sh-l-drop img{width:34px;height:34px;object-fit:cover;border-radius:3px}.sh-l-drop span{display:flex;flex-direction:column;font-size:11px;min-width:0}.sh-l-drop small{color:var(--rc);font-size:9px;letter-spacing:.1em}
.sh-fbar{display:flex;gap:8px;background:var(--sh-pan);border:1px solid var(--sh-line);border-radius:4px;padding:8px 10px;flex-wrap:wrap}
.sh-sel{display:flex;flex-direction:column;gap:2px;flex:1;min-width:110px}.sh-sel small{font-size:9px;letter-spacing:.18em;opacity:.55}.sh-q{flex:2}
.sh-sel select,.sh-sel input{background:var(--sh-bg);border:1px solid var(--sh-line);border-radius:3px;color:#fff;padding:6px 8px;font:inherit;font-size:12px;letter-spacing:.04em}
.sh-hero{position:relative;display:grid;grid-template-columns:1.3fr 1fr;min-height:230px;border-radius:4px 4px 0 0;overflow:hidden;border:1px solid var(--sh-line);border-bottom:0}
.sh-hero-bg{position:absolute;inset:0;background:radial-gradient(circle at 30% 55%,color-mix(in srgb,var(--pc) 55%,transparent),transparent 60%),radial-gradient(circle at 75% 20%,color-mix(in srgb,var(--sh-hot) 30%,transparent),transparent 55%),linear-gradient(120deg,#10141c,#0b0d12)}
.sh-hero-pic{position:relative;display:flex;align-items:center;justify-content:center;padding:10px}.sh-gun.hero{width:100%;max-width:440px;filter:drop-shadow(0 16px 30px rgba(0,0,0,.7))}
.sh-hero-t{position:relative;display:flex;flex-direction:column;justify-content:center;gap:6px;padding:16px}.sh-hero-t small{color:var(--pc);letter-spacing:.25em;font-weight:700;font-size:11px}.sh-hero-t>b{font-size:40px;line-height:1;letter-spacing:.03em}.sh-hero-t p{font-size:11px;opacity:.75;margin:0;letter-spacing:.04em}
.sh-hero-art{display:flex;gap:4px;margin-top:6px}.sh-hero-art img{width:38px;height:38px;object-fit:cover;border-radius:3px;border:1px solid rgba(255,255,255,.15)}
.sh-cta{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--sh-pan2);border:1px solid var(--sh-line);border-top:2px solid var(--pc);border-radius:0 0 4px 4px;padding:8px 12px;font-size:11px;letter-spacing:.06em}.sh-cta b{color:var(--sh-hot);display:inline-flex;align-items:center;gap:3px}.sh-cta>div{display:flex;gap:6px;flex-wrap:wrap}
.sh-row-h{display:flex;align-items:baseline;justify-content:space-between;margin-top:2px}.sh-row-h b{letter-spacing:.12em;font-size:14px}.sh-row-h b.hot{color:var(--sh-hot)}.sh-row-h b.hot::before{content:'🔥 '}.sh-row-h small{font-size:10px;opacity:.6;letter-spacing:.12em}
.sh-deals{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.sh-deals .sh-c-pic{height:120px}.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.sh-c{position:relative;display:flex;flex-direction:column;gap:4px;background:var(--sh-pan);border:1px solid var(--sh-line);border-radius:4px;padding:8px;min-width:0;transition:border-color .15s,transform .15s}
.sh-c:hover,.sh-c.on{border-color:var(--rc);transform:translateY(-2px)}.sh-c.own{opacity:.6}
.sh-c-top{display:flex;justify-content:space-between;gap:6px;align-items:flex-start}.sh-c-top b{font-size:12px;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sh-c-top em,.sh-det-h em{font-style:normal;font-size:10px;font-weight:800;background:var(--sh-hot);color:#1a0b00;padding:1px 5px;border-radius:2px;flex:none}
.sh-rt{font-size:9px;letter-spacing:.12em;color:var(--rc);font-weight:700}
.sh-c-pic{display:flex;align-items:center;justify-content:center;height:92px;padding:0;border:0;border-radius:3px;cursor:pointer;background:radial-gradient(ellipse at 50% 60%,color-mix(in srgb,var(--rc) 28%,#1b2230),#10141b 70%);border-bottom:2px solid var(--rc)}
.sh-gun{max-width:100%;max-height:100%;object-fit:contain}.sh-gun.wait{width:60px;height:60px;object-fit:cover;border-radius:4px;opacity:.6;max-height:60px}.sh-gun.wide{width:100%;height:auto;max-height:70px;object-fit:cover}
.sh-c-bot{display:flex;align-items:center;gap:5px;margin-top:2px;flex-wrap:wrap}.sh-c-pr{flex:1 0 100%;display:flex;align-items:baseline;gap:6px;min-width:0;margin-bottom:2px}.sh-c-bot .sh-b{flex:1}
.sh-c-pr s,.sh-det-pr s{font-size:10px;opacity:.45}.sh-dz{display:inline-flex;align-items:center;gap:3px;font-weight:800;font-size:14px;color:#fff}.sh-own{font-size:11px;letter-spacing:.12em;color:#5dff7a;font-weight:700}
.sh-b{background:var(--sh-blue);color:#fff;border:0;border-radius:3px;padding:6px 10px;font:inherit;font-size:11px;font-weight:700;letter-spacing:.08em;cursor:pointer;white-space:nowrap}
.sh-b:hover,.sh-b:focus{filter:brightness(1.2);outline:2px solid #fff3}.sh-b:disabled{opacity:.35;cursor:default}.sh-b.ghost{background:transparent;border:1px solid var(--sh-line);color:#cfd6e2}.sh-b.hot{background:var(--sh-hot);color:#1a0b00}.sh-b.full{width:100%;padding:9px}
.sh-b.conf{background:#5dff7a!important;color:#062010!important}.sh-more{align-self:center;margin-top:6px}
.sh-buns{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.sh-buns.all{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
.sh-bun-art{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}.sh-mini{padding:0;border:0;border-bottom:2px solid var(--rc);background:none;cursor:pointer}.sh-mini img{width:100%;aspect-ratio:1;object-fit:cover;display:block;border-radius:2px}.sh-mini.own{opacity:.4}
#shSide{position:sticky;top:0}.sh-det{display:flex;flex-direction:column;gap:7px;padding:12px;background:var(--sh-pan);border:1px solid var(--sh-line);border-top:3px solid var(--rc);border-radius:4px}
.sh-det-h{display:flex;justify-content:space-between;align-items:center}.sh-det-h small{font-size:10px;letter-spacing:.22em;color:var(--sh-hot);font-weight:700}
.sh-det-pic{display:flex;align-items:center;justify-content:center;height:150px;border-radius:3px;background:radial-gradient(ellipse at 50% 60%,color-mix(in srgb,var(--rc) 32%,#1b2230),#10141b 70%)}.sh-gun.big{max-height:140px}
.sh-det>b{font-size:19px;letter-spacing:.03em}.sh-det-pr{display:flex;flex-direction:column}.sh-det-pr .sh-dz{font-size:22px}.sh-note{font-size:9px;opacity:.55;letter-spacing:.1em}
#rewards .rw-card{background:var(--sh-pan);border-color:var(--sh-line)}
@media (max-width:1250px){.sh-body,.sh-body.noside{grid-template-columns:minmax(0,1fr)}#shLeft{position:static;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.sh-hero{grid-template-columns:1fr}.sh-buns{grid-template-columns:1fr}}`; document.head.appendChild(st); })();
/* ---------- TEST APP only (owner asked): endless DZ. The live game (channel not 'test') never runs this. */
function shTestDz() { const A = window.ASHFALL_APP; return !!((A && A.channel === 'test') || window.SH_TESTDZ); }
setInterval(() => { try { if (shTestDz() && PROG.dz < 900000000) { PROG.dz = 999999999; saveProg(); } } catch (e) {} }, 1000);
/* ---------- TEST APP only (owner asked): a PRIME camo for sale for 5 minutes. The clock starts the first time the shop is
   opened in this launch; after 5 minutes the offer is gone until the app is started again. */
const SHP = { id: null, end: 0, dur: 5 * 60 * 1000 };
window.SHP_GET = () => ({ S: SHP, COS });
function shPrimeLive(c) { return shTestDz() && SHP.id === c.id && Date.now() < SHP.end; }
function shPrimeHtml() {
  if (!shTestDz()) return '';
  if (!SHP.id) { const L = COSM.filter(c => c.r === 5 && c.kind === 'camo'), F = L.filter(c => !PROG.owned[c.id]), P = F.length ? F : L; if (!P.length) return ''; SHP.id = P[(Math.random() * P.length) | 0].id; SHP.end = Date.now() + SHP.dur; }
  const c = COS[SHP.id], left = SHP.end - Date.now(); if (!c || left <= 0) return '';
  return `<div class="sh-prime"><div class="sh-prime-h"><b>LIMITED · PRIME</b><span>TEST APP ONLY</span><em id="shPrimeT">${shPrimeClock()}</em></div><div class="sh-prime-c">${shCard(c, true)}</div></div>`;
}
function shPrimeClock() { const s = Math.max(0, Math.ceil((SHP.end - Date.now()) / 1000)); return `ENDS IN ${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; }
setInterval(() => { try { if (!SHP.id || curScreen !== 'rewards' || SHOP.tab !== 'feat') return; const t = $('shPrimeT');
  if (Date.now() >= SHP.end) { if (t || document.querySelector('.sh-prime')) { if (SHOP.sel === SHP.id) SHOP.sel = null; renderRewards(); } return; } if (t) t.textContent = shPrimeClock(); } catch (e) {} }, 1000);
{ const st = document.createElement('style'); st.textContent = `.sh-prime{margin:0 0 12px;padding:10px 12px;border-radius:8px;border:1px solid #ffd84a;background:linear-gradient(90deg,rgba(255,216,74,.16),rgba(20,26,44,.9) 60%);box-shadow:0 0 18px rgba(255,216,74,.25)}
.sh-prime-h{display:flex;align-items:center;gap:12px;margin-bottom:8px}.sh-prime-h b{color:#ffd84a;letter-spacing:.14em}.sh-prime-h span{font-size:11px;opacity:.7;letter-spacing:.1em}
.sh-prime-h em{margin-left:auto;font-style:normal;font-weight:700;color:#fff;background:#ff7a1a;padding:3px 10px;border-radius:4px;letter-spacing:.08em}.sh-prime-c .sh-c{max-width:420px}`; document.head.appendChild(st); }
/* ---------- TEST APP only (owner asked): every weapon-grind camo unlocked on every gun, and the 12 event-pack MASTER
   finishes for sale on FEATURED (normally you only get one by finishing its pack). */
function shMastersHtml() { if (!shTestDz() || typeof COS3 === 'undefined' || !COS3.packs) return '';
  return `<div class="sh-row-h"><b>PACK MASTERS</b><small>TEST APP ONLY · NORMALLY EARNED BY FINISHING A PACK</small></div><div class="sh-deals sh-masters">${COS3.packs.map(p => shCard(p.fin)).join('')}</div>`; }
function shTestGrind() { if (!shTestDz() || SHP.grindDone || typeof grindGuns !== 'function') return 0; let n = 0;
  for (const d of grindGuns()) for (const id of ['g_m0', 'g_m1', 'g_m2', 'g_m3', 'g_m4', 'g_m5', 'g_m6', 'g_m7', 'g_gold', 'g_diamond', 'g_nova']) { const k = grindKey(id, d.id); if (!PROG.owned[k]) { PROG.owned[k] = Date.now(); n++; } }
  SHP.grindDone = true; if (n) saveProg(); return n; }
setInterval(() => { try { shTestGrind(); } catch (e) {} }, 1000);
window.SHT_GET = () => ({ grind: shTestGrind, masters: () => COS3.packs.map(p => p.fin.id) });
