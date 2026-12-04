// GUNSMITH PLUS (gsplus.js): gun levels + locked parts, saved builds + codes, pin compare, TEST FIRE (+ range band) and back
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', bad = [], info = {};
  await p.setViewportSize({ width: 1600, height: 900 });
  await X(p, () => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.style.display = 'none'; PROG.grind = PROG.grind || {}; PROG.grind.marc = { k: 30, hs: 0, ls: 0, alt: 0, dbl: 0 }; PROG.gsKeep = {}; delete ATTS.marc; window.L3_OPEN('ws', 'p'); });
  await p.waitForTimeout(2500);
  // levels
  info.lv = await X(p, () => { const A = window.GS_API; return [A.level('marc'), A.need(2), A.need(5), A.need(20)]; });
  if (info.lv[0] !== 4) bad.push('level from 30 kills should be 4: ' + info.lv[0]);
  // pin compare
  await p.evaluate(() => { window.L3_ACT('cat:ar'); }); await p.waitForTimeout(500);
  await p.keyboard.press('KeyP'); await p.waitForTimeout(600);
  if (!(await p.evaluate(() => !!window.GS_GET().pin))) bad.push('P did not pin');
  await p.hover('#l3 .l3-card:nth-child(3)'); await p.waitForTimeout(2000);
  if (!(await p.evaluate(() => document.querySelectorAll('#l3Adv .gs-col').length === 2))) bad.push('no side-by-side columns');
  await p.screenshot({ path: path.join(out, 'gs_pin.png') });
  await p.evaluate(() => { window.GS_GET().pin = null; window.L3_ACT('eqgs:marc'); }); await p.waitForTimeout(2500);
  if (!(await p.evaluate(() => /GUN LEVEL 4/.test(document.querySelector('#l3 .gs-lv').textContent)))) bad.push('no level header');
  // locked parts
  await p.evaluate(() => window.L3_ACT('dr:optic')); await p.waitForTimeout(800);
  const lk = await p.evaluate(() => [...document.querySelectorAll('#l3Dr .l3-it.gslk')].map(b => b.dataset.l3h));
  info.locked = lk.length; if (!lk.length) bad.push('no locked optics at level 4');
  await p.screenshot({ path: path.join(out, 'gs_locked.png') });
  if (lk[0]) { await p.click(`#l3Dr [data-l3h="${lk[0]}"]`); await p.waitForTimeout(400);
    if (await X(p, id => (ATTS.marc || {}).optic === id, lk[0])) bad.push('locked part was equipped'); }
  const open = await X(p, () => [...document.querySelectorAll('#l3Dr .l3-it.att:not(.gslk)')].map(b => b.dataset.l3h).filter(id => id !== 'none'));
  if (open[1]) { await p.click(`#l3Dr [data-l3h="${open[1]}"]`); await p.waitForTimeout(400); }
  info.optic = await X(p, () => (ATTS.marc || {}).optic);
  // random never picks a locked part
  const rl = await X(p, () => { const A = window.GS_API, d = ARM.marc; let n = 0; for (let i = 0; i < 20; i++) { window.L3_ACT('rand'); for (const s in ATTS.marc || {}) if (A.locked(d, ATT_BY_ID[ATTS.marc[s]])) n++; } return n; });
  if (rl) bad.push('random build used locked parts ' + rl);
  // builds
  await p.evaluate(() => window.L3_ACT('clear')); await p.click(`#l3 [data-l3="dr:optic"]`); await p.waitForTimeout(300);
  if (open[1]) await p.click(`#l3Dr [data-l3h="${open[1]}"]`); await p.waitForTimeout(300);
  await p.click('#l3 [data-l3="gs:builds"]'); await p.waitForTimeout(500);
  await p.fill('#gsName', 'close quarters'); await p.click('#l3 [data-l3="gs:save"]'); await p.waitForTimeout(400);
  info.builds = await X(p, () => PROG.blds.marc.map(b => [b.n, b.a]));
  if (!info.builds.length || info.builds[0][0] !== 'CLOSE QUARTERS') bad.push('build not saved ' + JSON.stringify(info.builds));
  await p.screenshot({ path: path.join(out, 'gs_builds.png') });
  await p.click('#l3 [data-l3="gs:share:0"]'); await p.waitForTimeout(300);
  const code = await p.evaluate(() => window.GS_GET().last); if (!/^DZB1-/.test(code || '')) bad.push('no code');
  await p.evaluate(() => { window.L3_ACT('clear'); if (window.L3_GET().drawer !== 'builds') window.L3_ACT('gs:builds'); }); await p.waitForTimeout(300);
  await p.fill('#gsPaste', code); await p.click('#l3 [data-l3="gs:paste"]'); await p.waitForTimeout(400);
  if (await X(p, o => (ATTS.marc || {}).optic !== o, info.optic)) bad.push('paste did not load the build');
  await p.click('#l3 [data-l3="gs:builds"]'); await p.waitForTimeout(300); await p.click('#l3 [data-l3="gs:del:0"]'); await p.waitForTimeout(300);
  if (await X(p, () => PROG.blds.marc.length)) bad.push('delete failed');
  // test fire -> range -> band -> back to the gunsmith
  await p.evaluate(() => window.L3_ACT('x'));
  await p.keyboard.press('KeyF'); await p.waitForTimeout(5000);
  info.tf = await X(p, () => ({ mode: M && M.mode, gun: WEAPONS[G.cur] && WEAPONS[G.cur].def.id, tf: window.GS_GET().tf }));
  if (info.tf.mode !== 'range' || info.tf.gun !== 'marc') bad.push('test fire ' + JSON.stringify(info.tf));
  info.band = await X(p, () => { const A = window.__A, e = RG.dummies[0]; if (!e) return 'no dummy'; const pp = e.group.position; A.P.yaw = Math.atan2(-(pp.x - A.P.x), -(pp.z - A.P.z)); A.P.pitch = 0; camera.position.set(A.P.x, A.P.y + A.P.eye, A.P.z); camera.rotation.set(0, A.P.yaw, 0, 'YXZ'); camera.updateMatrixWorld(true);
    const cd = camera.getWorldDirection(new THREE.Vector3()), to = new THREE.Vector3(pp.x, pp.y + 1.2, pp.z).sub(camera.position).normalize(); camera.lookAt(pp.x, pp.y + 1.2, pp.z); camera.updateMatrixWorld(true);
    window.GS_API.band(); return window.GS_GET().band; });
  if (!info.band || !info.band.m) bad.push('no band readout ' + JSON.stringify(info.band));
  await p.screenshot({ path: path.join(out, 'gs_range.png') });
  await X(p, () => window.__A.actions ? window.__A.actions('tomenu') : toMenu()); await p.waitForTimeout(2500);
  info.back = await X(p, () => ({ scr: curScreen, mode: window.L3_GET().mode }));
  if (info.back.scr !== 'loadout' || info.back.mode !== 'gs') bad.push('did not come back to the gunsmith ' + JSON.stringify(info.back));
  if (bad.length) throw new Error(bad.join('; ') + ' ' + JSON.stringify(info));
  return info;
};
