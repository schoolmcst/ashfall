// TEST APP: all grind camos unlocked; PACK MASTERS row on FEATURED and buying one (the live game shows none of it)
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, wait = ms => new Promise(q => setTimeout(q, ms)), r = {};
    await wait(1200); A.openRewards(); await wait(200); r.liveRow = !!document.querySelector('.sh-masters'); r.liveGold = Object.keys(P.owned).filter(k => k.startsWith('g_gold@')).length;
    window.SH_TESTDZ = 1; await wait(1300); A.openRewards(); await wait(200);
    r.row = document.querySelectorAll('.sh-masters .sh-c').length; r.gold = Object.keys(P.owned).filter(k => k.startsWith('g_gold@')).length; r.nova = Object.keys(P.owned).filter(k => k.startsWith('g_nova@')).length;
    const id = window.SHT_GET().masters()[0], b = () => document.querySelector(`.sh-masters [data-act="rw-sh-qb-${id}"]`); b().click(); await wait(50); b().click(); await wait(50); r.bought = !!P.owned[id];
    document.querySelector('.sh-masters').scrollIntoView(); return r; });
  console.log(JSON.stringify(r));
  await p.waitForFunction(() => !document.querySelector('#rewards img[data-pk]'), null, { timeout: 120000 }).catch(() => {});
  await p.screenshot({ path: out + '/shop_masters.png' });
  if (r.liveRow || r.liveGold || r.row !== 12 || !r.gold || r.gold !== r.nova || !r.bought) throw new Error('masters wrong');
};
