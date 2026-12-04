// WEAPON SELECT + GUNSMITH (loadout3.js): open, pick a gun, gunsmith parts (5 max), customize camo, back out; pictures
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', bad = [];
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.style.display = 'none'; window.L3_OPEN('ws', 'p'); });
  await p.waitForTimeout(4000);
  if (!(await p.evaluate(() => !!document.querySelector('#l3 .l3-card')))) bad.push('no weapon list');
  await p.screenshot({ path: path.join(out, 'l3_ws.png') });
  await p.hover('#l3 .l3-card:nth-child(2)'); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'l3_ws_hover.png') });
  await p.evaluate(() => window.L3_ACT('cat:smg')); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'l3_ws_smg.png') });
  await p.evaluate(() => window.L3_ACT('eqgs:marc')); await p.waitForTimeout(3500);
  if (await p.evaluate(() => window.L3_GET().mode) !== 'gs') bad.push('gunsmith did not open');
  await p.screenshot({ path: path.join(out, 'l3_gs.png') });
  await p.evaluate(() => window.L3_ACT('dr:optic')); await p.waitForTimeout(800);
  const it = await p.$$('#l3Dr .l3-it'); if (it[2]) await it[2].hover(); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'l3_gs_optic.png') });
  // equip six parts: the sixth is refused
  const n = await p.evaluate(() => { const A = window.L3_ACT, st = [['optic', 'holo'], ['muzzle', 'comp'], ['barrel', 'long'], ['underbarrel', 'vgrip'], ['magazine', 'extmag'], ['stock', 'tacstock']];
    for (const [s, a] of st) { A('dr:' + s); A('att:' + a); } return window.GB_API.picks('marc'); });
  if (n !== 5) bad.push('picks ' + n);
  await p.waitForTimeout(2000); await p.screenshot({ path: path.join(out, 'l3_gs_full.png') });
  await p.evaluate(() => { window.L3_ACT('tab:cus'); window.L3_ACT('dr:camo'); }); await p.waitForTimeout(800);
  const cm = await p.$$('#l3Dr .l3-it'); if (cm[1]) await cm[1].hover(); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'l3_gs_camo.png') });
  // back: drawer, then the gunsmith
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({ mode: window.L3_GET().mode, scr: document.querySelector('#loadout').classList.contains('l3on') }));
  if (st.mode || st.scr) bad.push('did not close ' + JSON.stringify(st));
  await p.evaluate(() => window.L3_ACT('clear'));
  if (bad.length) throw new Error(bad.join('; '));
  return { ok: 1 };
};
