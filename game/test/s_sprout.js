// GREEN SPROUT: a per-gun emerald + chrome skin, 0.5% of every box roll, never a duplicate, never on ALL WEAPONS, not sold
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, S = window.SPR_GET(), w = t => new Promise(r => setTimeout(r, t)), o = {};
    const it = A.COS.gs_sprout; o.item = !!it && it.sprout === 1 && it.r === 3 && it.name === 'GREEN SPROUT'; o.inPool = A.BOX_POOL.some(c => c.id === 'gs_sprout');
    o.guns = S.guns.length; P.dz = 10000000;
    // natural odds: about 0.5% over many rolls (rollBox is the wrapped one through openBox)
    let hits = 0; const N = 6000; for (let i = 0; i < N; i++) { const b = P.dz; const x = A.openBox('std'); if (x && x.it.id === 'gs_sprout') hits++; } o.rate = hits / N;
    for (const k of Object.keys(P.owned)) if (k.startsWith('gs_sprout@')) delete P.owned[k];
    // forced: every roll is GREEN SPROUT on a new gun until all guns have it, then it stops
    S.SPR.p = 1; const got = []; let dups = 0; for (let i = 0; i < S.guns.length + 5; i++) { const x = A.openBox('std'); if (x.it.id === 'gs_sprout') { got.push(x.gun); if (x.dup) dups++; } }
    o.got = got.length; o.uniq = new Set(got).size; o.dups = dups; o.count = window.SPR_GET().count; o.flatKey = !!P.owned.gs_sprout;
    for (const k of Object.keys(P.owned)) if (k.startsWith('gs_sprout@') && k !== 'gs_sprout@kv47') delete P.owned[k]; S.SPR.p = 0.005;
    o.ownsAk = A.ownsFor('gs_sprout', 'kv47'); o.ownsMarc = A.ownsFor('gs_sprout', 'marc');
    // equip on all: refused, and camoFor only gives it on the AK
    P.equip.all = 'gs_sprout'; P.equip.guns = {}; o.allAk = A.camoFor('kv47'); P.equip.all = null; P.equip.guns = { kv47: 'gs_sprout', marc: 'gs_sprout' }; o.camoAk = A.camoFor('kv47'); o.camoMarc = A.camoFor('marc'); P.equip.guns = {};
    // locker: per-gun info, no EQUIP ON ALL button
    A.openLocker(); await w(200); const L = A.LK || window.LK_GET && window.LK_GET(); if (L) { L.view = 'gun'; L.gun = 'kv47'; L.sel = 'gs_sprout'; window.SPR_LOCKER(); await w(100); }
    o.tag = (document.querySelector('.spr-tag') || {}).textContent || ('NOTAG ' + !!L + ' ' + ((document.getElementById('lkInfo') || {}).innerHTML || '').slice(0, 200)); o.allBtn = !!document.querySelector('[data-act="lk-all"]');
    // the bulk case shelf shows the odds strip
    A.openRewards(); await w(200); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); await w(300); o.odds = (document.querySelector('.spr-odds') || {}).textContent || '';
    // a bulk card for a sprout drop says the gun
    S.SPR.p = 1; delete P.owned['gs_sprout@marc']; document.querySelector('[data-act="rw-bk-eighth"]').click(); await w(100); const R = window.BK_GET().BKV.res; o.bulkSprout = R.filter(x => x.it.id === 'gs_sprout').map(x => x.gun); S.SPR.p = 0.005;
    document.querySelector('[data-act="rw-bk-close"]').click();
    // the material: emerald on the body, chrome on the magazine
    const g = A.buildGunModel(A.ARM.kv47, true); window.SPR_APPLY(g, 'gs_sprout'); let chrome = 0, emer = 0; g.traverse(m => { if (!m.isMesh) return; if (m.material.metalness === 1 && m.material.roughness < 0.1) chrome++; else if (m.material.map) emer++; });
    o.chrome = chrome; o.emer = emer; window.SPR_APPLY(g, null); let left = 0; g.traverse(m => { if (m.isMesh && m.material.metalness === 1 && m.material.roughness < 0.1) left++; }); o.chromeLeft = left;
    return o; });
  console.log(JSON.stringify(r));
  const bad = [];
  if (!r.item || r.inPool) bad.push('item/pool');
  if (r.rate < 0.0015 || r.rate > 0.011) bad.push('rate ' + r.rate);
  if (r.got !== r.guns || r.uniq !== r.guns || r.dups || r.count !== r.guns || r.flatKey) bad.push('forced ' + [r.got, r.uniq, r.dups, r.count, r.flatKey]);
  if (!r.ownsAk || r.ownsMarc || r.camoAk !== 'gs_sprout' || r.camoMarc || r.allAk) bad.push('per gun ' + [r.ownsAk, r.ownsMarc, r.camoAk, r.camoMarc]);
  if (!/NOT UNIVERSAL/.test(r.tag) || r.allBtn) bad.push('locker ' + r.tag + ' ' + r.allBtn);
  if (!/GREEN SPROUT/.test(r.odds)) bad.push('odds');
  if (!r.bulkSprout.length || r.bulkSprout.some(g => !g)) bad.push('bulk ' + r.bulkSprout);
  if (r.chrome < 2 || r.emer < 1 || r.chromeLeft) bad.push('mats ' + [r.chrome, r.emer, r.chromeLeft]);
  if (bad.length) throw new Error(bad.join(' | '));
};
