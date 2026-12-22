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
  await p.evaluate(() => { window.GS_ALL = 1; });
  const n = await p.evaluate(() => { const A = window.L3_ACT, st = [['optic', 'holo'], ['muzzle', 'comp'], ['barrel', 'long'], ['underbarrel', 'vgrip'], ['magazine', 'extmag'], ['stock', 'tacstock']];
    for (const [s, a] of st) { A('dr:' + s); A('att:' + a); } return window.GB_API.picks('marc'); });
  if (n !== 5) bad.push('picks ' + n);
  await p.waitForTimeout(2000); await p.screenshot({ path: path.join(out, 'l3_gs_full.png') });
  await p.evaluate(() => { window.L3_ACT('tab:cus'); window.L3_ACT('dr:camo'); }); await p.waitForTimeout(800);
  const cm = await p.$$('#l3Dr .l3-it'); if (cm[1]) await cm[1].hover(); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'l3_gs_camo.png') });
  // back: drawer, then the gunsmith
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.keyboard.press('Escape'); await p.waitForTimeout(500);   // drawer, gunsmith -> weapon select, out (since 1.2.175)
  const st = await p.evaluate(() => ({ mode: window.L3_GET().mode, scr: document.querySelector('#loadout').classList.contains('l3on') }));
  if (st.mode || st.scr) bad.push('did not close ' + JSON.stringify(st));
  await p.evaluate(() => window.L3_ACT('clear'));
  // 1.2.153: the WEAPONS tab lands on the weapon select; ADVANCED panel; CLASS goes to the class panel
  await p.evaluate(() => window.GB_API.openLo()); await p.waitForTimeout(2500);
  if (await p.evaluate(() => window.L3_GET().mode) !== 'ws') bad.push('WEAPONS tab did not open the weapon select');
  await p.evaluate(() => { if (!window.L3_GET().adv) window.L3_ACT('adv'); }); await p.waitForTimeout(2500);
  if (!(await p.evaluate(() => /ADVANCED STATS/.test((document.querySelector('#l3Adv') || {}).textContent || '')))) bad.push('no advanced panel');
  await p.hover('#l3 .l3-card:nth-child(3)'); await p.waitForTimeout(2000);
  await p.screenshot({ path: path.join(out, 'l3_ws_adv.png') });
  await p.evaluate(() => window.L3_ACT('eqgs:marc')); await p.waitForTimeout(2500);
  await p.evaluate(() => window.L3_ACT('dr:muzzle')); await p.waitForTimeout(600);
  const mz = await p.$$('#l3Dr .l3-it'); if (mz[1]) await mz[1].hover(); await p.waitForTimeout(2000);
  if (!(await p.evaluate(() => /WITH /.test((document.querySelector('#l3Adv .l3-advh') || {}).textContent || '')))) bad.push('advanced panel does not compare the part');
  await p.screenshot({ path: path.join(out, 'l3_gs_adv.png') });
  await p.evaluate(() => { window.L3_ACT('x'); window.L3_ACT('ws'); window.L3_ACT('row:s'); }); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(out, 'l3_ws_sec.png') });
  await p.evaluate(() => { window.L3_ACT('adv'); window.L3_ACT('cls'); }); await p.waitForTimeout(800);
  if (await p.evaluate(() => window.L3_GET().mode) !== 'pk') bad.push('CLASS did not open PERKS & EQUIPMENT');
  await p.evaluate(() => window.L3_ACT('pkold')); await p.waitForTimeout(500);
  if (await p.evaluate(() => window.L3_GET().mode)) bad.push('CLASS OPTIONS did not go back to the class panel');
  if (bad.length) throw new Error(bad.join('; '));
  return { ok: 1 };
};
