// debug: the locker preview picture for a few camos (does each one actually draw?)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const errs = []; p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
  await p.evaluate(() => { const A = window.__A, P = A.PROG, now = Date.now(); for (const id of ['g_gold', 'g_diamond', 'g_nova', 'gs_sprout']) P.owned[id + '@kv47'] = now; P.owned.dragon = now; A.openLocker(); });
  await p.waitForTimeout(300); await p.click('[data-lkgun="kv47"]'); await p.waitForTimeout(300);
  for (const id of ['g_gold', 'g_diamond', 'g_nova', 'gs_sprout', 'dragon']) {
    await p.click(`#lkGrid [data-lk="${id}"]`); await p.waitForTimeout(1500);
    const el = await p.$('#lkPrev'); await el.screenshot({ path: path.join(out, 'prev_' + id + '.png') });
  }
  console.log('ERRS', JSON.stringify(errs.slice(0, 6)));
};
