// BULK CASES replace the loot boxes: 4 cases on the PACKS tab, a case pays once and gives n packs, guarantees hold, overlay flips, pictures
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, w = t => new Promise(r => setTimeout(r, t)); P.dz = 1000000; P.tok = { std: 2 }; A.openRewards(); await w(200); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); await w(300);
    const o = { cases: [...document.querySelectorAll('[data-act^="rw-bk-"]')].map(b => b.dataset.act), oldBoxes: document.querySelectorAll('.rw-boxes').length, tok: document.querySelectorAll('[data-act^="rw-tok-"]').length };
    for (const id of ['eighth', 'quarter', 'half', 'zip']) { const C = window.BK_GET().BULK.find(c => c.id === id), mins = [];
      for (let k = 0; k < 6; k++) { const dz = P.dz, b0 = P.boxes; document.querySelector('[data-act="rw-bk-' + id + '"]').click(); const R = window.BK_GET().BKV.res; const refunds = R.reduce((a, x) => a + (x.refund || 0), 0);
        o[id] = { n: R.length, paid: dz - P.dz + refunds, boxes: P.boxes - b0 }; mins.push(Math.max(...R.map(x => x.it.r))); document.querySelector('[data-act="rw-bk-close"]').click(); await w(30); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); }
      o[id].bestMin = Math.min(...mins); o[id].want = C.g; }
    return o; });
  console.log(JSON.stringify(r));
  if (r.cases.length !== 4 || r.oldBoxes || !r.tok) throw new Error('cases ' + JSON.stringify(r));
  for (const [id, n, c] of [['eighth', 3, 1200], ['quarter', 7, 2400], ['half', 15, 4500], ['zip', 32, 8000]]) { const x = r[id]; if (x.n !== n || x.paid !== c || x.boxes !== n || x.bestMin < x.want) throw new Error(id + ' ' + JSON.stringify(x)); }
  // pictures: the shelf, then a ZIP opening
  await p.evaluate(() => { document.querySelector('.bk').scrollIntoView(); }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'bulk_shelf.png') });
  await p.evaluate(() => document.querySelector('[data-act="rw-bk-half"]').click()); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'bulk_case.png') });
  await p.evaluate(() => document.querySelector('[data-act="rw-bk-crack"]').click()); await p.waitForTimeout(2200); await p.screenshot({ path: path.join(out, 'bulk_flip.png') });
  const op = await p.evaluate(() => { const o = getComputedStyle(document.getElementById('bkOv')).opacity; document.querySelector('[data-act="rw-bk-crack"]').click(); return o; }); if (op !== '1') throw new Error('case overlay see-through: opacity ' + op);
  await p.waitForFunction(() => document.querySelector('#bkOv.done'), null, { timeout: 240000 }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'bulk_done.png') });
  await p.evaluate(() => { const b = document.querySelector('[data-act="rw-bk-eq"]') || document.querySelector('[data-act="rw-bk-close"]'); b.click(); });
  const gone = await p.evaluate(() => !document.getElementById('bkOv')); if (!gone) throw new Error('overlay stayed');
};
