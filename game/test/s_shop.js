// THE SHOP: every tab, buying (purchase -> confirm), a bundle, a whole pack, browse filters, the old cards still work; pictures
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, SH = A.SHOP_GET(), r = {}, wait = ms => new Promise(q => setTimeout(q, ms)), click = sel => { const e = document.querySelector(sel); if (!e) throw new Error('no ' + sel); e.click(); };
    P.dz = 200000; A.openRewards(); await wait(200);
    r.title = document.querySelector('#rewards .cod-title b').textContent; r.tabs = [...document.querySelectorAll('#shTabs .cod-tab')].map(b => b.textContent);
    r.navTab = [...document.querySelectorAll('[data-act="rewards"]')].map(b => b.textContent).filter(t => t).slice(0, 2);
    r.feat = { hero: !!document.querySelector('.sh-hero'), deals: document.querySelectorAll('.sh-deals .sh-c').length, bundles: document.querySelectorAll('.sh-buns .sh-bun').length, left: document.querySelectorAll('#shLeft .sh-l-card').length, best: !!document.querySelector('#shSide .sh-det'), filterBar: document.querySelectorAll('.sh-fbar select').length };
    // buy a deal: select, purchase, confirm
    const dealBtn = document.querySelector('.sh-deals .sh-c:not(.own) [data-act^="rw-sh-qb-"]'); const id = dealBtn.dataset.act.slice('rw-sh-qb-'.length); const c = A.COS[id], before = P.dz; dealBtn.click(); await wait(50);
    const conf = document.querySelector(`.sh-deals [data-act="rw-sh-qb-${id}"]`).textContent.includes('CONFIRM'); click(`.sh-deals [data-act="rw-sh-qb-${id}"]`); await wait(50);
    r.buy = { kind: c.kind, rarity: c.r, asked: conf, owned: !!P.owned[id], paid: before - P.dz, equipBtn: !!document.querySelector(`[data-act="rw-sh-qe-${id}"]`) };
    click(`#shSide [data-act="rw-sh-qe-${id}"]`); await wait(50); r.buy.equipped = c.kind === 'charm' ? P.chm.all === id : c.kind === 'banner' ? P.banner === id : P.equip.all === id;
    // a bundle
    click('[data-act="rw-sh-tab-bundles"]'); await wait(80); r.bundleCount = document.querySelectorAll('.sh-buns.all .sh-bun').length;
    const bb = document.querySelector('[data-act^="rw-sh-bun-"]'); const bid = bb.dataset.act.slice(10), B = SH.bundles.find(b => b.id === bid); const b0 = P.dz; bb.click(); await wait(50); document.querySelector(`[data-act="rw-sh-bun-${bid}"]`).click(); await wait(50);
    r.bundle = { items: B.items.length, allOwned: B.items.every(c => P.owned[c.id]), paid: b0 - P.dz };
    // the whole featured pack
    click('[data-act="rw-sh-tab-feat"]'); await wait(80); const wb = document.querySelector('[data-act^="rw-sh-whole-"]'); const pid = wb.dataset.act.slice(12), pk = A.COS3_GET().packs.find(q => q.id === pid); const w0 = P.dz, left = A.PK3.left(pk).length;
    wb.click(); await wait(50); document.querySelector(`[data-act="rw-sh-whole-${pid}"]`).click(); await wait(50); r.whole = { pack: pk.name, left, paid: w0 - P.dz, perItem: Math.round((w0 - P.dz) / left), complete: !A.PK3.left(pk).length, master: !!P.owned[pk.fin.id] };
    // browse: weapon skins with search and rarity filter
    click('[data-act="rw-sh-tab-skins"]'); await wait(150); const n0 = document.querySelectorAll('.sh-grid .sh-c').length; click('[data-act="rw-sh-more"]'); await wait(150); const n1 = document.querySelectorAll('.sh-grid .sh-c').length;
    const rs = document.querySelector('[data-shf="RARITY"]'); rs.value = '3'; rs.dispatchEvent(new Event('change')); await wait(100); const leg = [...document.querySelectorAll('.sh-grid .sh-rt')].every(s => s.textContent.startsWith('LEGENDARY'));
    const ps = document.querySelector('[data-shf="SORT"]'); ps.value = 'lo'; ps.dispatchEvent(new Event('change')); await wait(100);
    const q = document.getElementById('shQ'); q.value = 'KUSH'; q.dispatchEvent(new Event('input')); await wait(100); const kush = [...document.querySelectorAll('.sh-grid .sh-c-top b')].every(b => b.textContent.includes('KUSH'));
    r.browse = { first: n0, more: n1, legendaryOnly: leg, search: kush }; SH.rf = null; SH.q = ''; SH.sort = 'rar';
    click('[data-act="rw-sh-tab-charms"]'); await wait(100); r.charms = document.querySelectorAll('.sh-grid .sh-c').length; click('[data-act="rw-sh-tab-banners"]'); await wait(100); r.banners = document.querySelectorAll('.sh-grid .sh-c').length; await wait(2500); r.gunPics = document.querySelectorAll('#rewards img.sh-gun:not(.wait)').length;
    // packs + free still work
    click('[data-act="rw-sh-tab-packs"]'); await wait(100); const sec = s => getComputedStyle(document.querySelector(`.sh-sec[data-sec="${s}"]`)).display !== 'none';
    r.packs = { visible: sec('packs'), stash: !!document.querySelector('#rwBox .stp'), boxes: document.querySelectorAll('[data-act^="rw-box-"]').length, packsFirst: document.querySelector('#rwBox').firstElementChild.classList.contains('stp') }; click('[data-act="rw-sh-tab-bundles"]'); await wait(80); r.packs.eventBundles = document.querySelectorAll('.pk3-c').length;
    click('[data-act="rw-sh-tab-free"]'); await wait(100); r.free = { visible: sec('free'), daily: !!document.querySelector('#rwDaily [data-act="rw-daily"]'), track: document.querySelectorAll('#rwTrack .rw-lv').length };
    const d0 = P.dz; const db = document.querySelector('[data-act="rw-daily"]'); if (!db.disabled) { db.click(); await wait(80); } r.free.dailyPaid = P.dz - d0;
    click('[data-act="rw-sh-tab-feat"]'); await wait(80);
    return r; });
  for (const t of ['feat', 'bundles', 'skins', 'packs', 'free']) { await p.evaluate(t => { document.querySelector(`[data-act="rw-sh-tab-${t}"]`).click(); if (t === 'skins') { const b = document.querySelector('.sh-grid [data-act^="rw-sh-sel-"]'); if (b) b.click(); } }, t); await p.waitForFunction(() => !document.querySelector('#rewards img[data-pk]'), null, { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'shop_' + t + '.png') }); }
  return r;
};
