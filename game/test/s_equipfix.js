// 1.2.138: equipping camos from the shop, packs, boxes and EQUIP ON ALL WEAPONS really changes every gun; per-gun camos go on their gun
module.exports = async p => {
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, L = window.LKS_GET(), now = Date.now(), o = {};
    for (const g of ['kv47', 'marc']) for (const id of ['g_gold', 'gs_sprout']) P.owned[id + '@' + g] = now; P.owned.dragon = now; P.owned.cobalt = now;
    const setup = () => { P.equip.all = 'cobalt'; P.equip.guns = { kv47: 'g_gold', marc: 'gs_sprout', vec: 'none' }; };
    // locker EQUIP ON ALL WEAPONS: every gun, even ones wearing a mastery / sprout pick or REMOVE CAMO
    setup(); A.openLocker(); const LK = A.LK; LK.view = 'gun'; LK.gun = 'kv47'; LK.tab = 'camo'; LK.sel = 'dragon'; L.act('lk-all');
    o.lockerAll = ['kv47', 'marc', 'vec'].map(g => A.camoFor(g));
    // shop EQUIP
    setup(); L.shEquip('dragon'); o.shop = ['kv47', 'marc', 'vec'].map(g => A.camoFor(g));
    // shop EQUIP on a per-gun camo: refused, nothing changes
    setup(); L.shEquip('gs_sprout'); o.shopSprout = [P.equip.all, P.equip.guns.kv47, P.equip.guns.marc];
    // pack EQUIP
    setup(); L.pkEquip('dragon'); o.pack = ['kv47', 'marc', 'vec'].map(g => A.camoFor(g));
    // a per-gun item with its gun goes on that gun
    setup(); L.pkEquip('gs_sprout', 'kv47'); o.packSprout = [A.camoFor('kv47'), A.camoFor('marc'), P.equip.all];
    // box EQUIP (normal camo)
    setup(); A.BOXV.res = { it: A.COS.dragon, gun: null, dup: false }; L.act('rw-box-equip'); o.box = ['kv47', 'marc', 'vec'].map(g => A.camoFor(g));
    return o; });
  console.log(JSON.stringify(r));
  const all = a => a.every(x => x === 'dragon'), bad = [];
  if (!all(r.lockerAll)) bad.push('locker all ' + r.lockerAll);
  if (!all(r.shop)) bad.push('shop ' + r.shop);
  if (r.shopSprout.join() !== 'cobalt,g_gold,gs_sprout') bad.push('shop sprout ' + r.shopSprout);
  if (!all(r.pack)) bad.push('pack ' + r.pack);
  if (r.packSprout.join() !== 'gs_sprout,gs_sprout,cobalt') bad.push('pack sprout ' + r.packSprout);
  if (!all(r.box)) bad.push('box ' + r.box);
  if (bad.length) throw new Error(bad.join(' | '));
};
