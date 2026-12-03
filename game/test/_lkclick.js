// debug: pick camos in the locker with real mouse clicks, equip them, check what sticks (selection, equip, preview, held gun)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.evaluate(() => { const A = window.__A, P = A.PROG, gun = 'kv47', now = Date.now();
    for (const id of ['g_gold', 'g_diamond', 'g_nova', 'g_m3', 'gs_sprout']) P.owned[id + '@' + gun] = now;
    for (const c of A.COSM.filter(c => (c.kind === 'camo' || c.kind === 'skin') && !c.secret && !c.grind && !c.sprout).slice(0, 12)) P.owned[c.id] = now;
    A.openLocker(); });
  await p.waitForTimeout(400);
  await p.click('[data-lkgun="kv47"]'); await p.waitForTimeout(400);
  const log = [];
  const ids = await p.evaluate(() => [...document.querySelectorAll('#lkGrid [data-lk]')].map(b => b.dataset.lk).filter(Boolean));
  for (const id of ids.slice(0, 9)) {
    await p.click(`#lkGrid [data-lk="${id}"]`); await p.waitForTimeout(250);
    const a = await p.evaluate(() => ({ sel: window.__A.LK.sel, on: (document.querySelector('#lkGrid .lk-t.on') || {}).dataset?.lk, btn: (document.querySelector('[data-act="lk-apply"]') || {}).textContent, dis: (document.querySelector('[data-act="lk-apply"]') || {}).disabled }));
    const b = await p.$('[data-act="lk-apply"]'); if (b && !a.dis) { await b.click(); await p.waitForTimeout(250); }
    const c = await p.evaluate(gun => { const A = window.__A; return { eq: A.PROG.equip.guns[gun], camoFor: A.camoFor(gun), pv: A.PV.want && A.PV.want.camo, eqTile: (document.querySelector('#lkGrid .lk-t.eq') || {}).dataset?.lk }; }, 'kv47');
    log.push([id, a, c]);
  }
  await p.screenshot({ path: path.join(out, 'lkclick.png') });
  console.log(JSON.stringify(log, null, 0)); console.log('ERRS', JSON.stringify(errs.slice(0, 10)));
};
