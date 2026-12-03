// the 3 mastery camos on guns in a match (first person) + their swatches
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x';
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  if (process.env.MAP) await p.evaluate(m => { window.MSMAP = m; }, process.env.MAP);
  if (process.env.MC) await p.evaluate(m => { window.MCAMOS = JSON.parse(m); }, process.env.MC);
  const r = await p.evaluate(async () => { const A = window.__A, wait = ms => new Promise(r => setTimeout(r, ms)), shots = [];
    A.applyPresetL('ultra'); A.startGame(); if (window.MSMAP) { A.loadMapL(window.MSMAP); await wait(300); } A.G.breakT = 1e9; A.G.health = 1e9; await wait(300); A.renderer.setSize(1920, 1080, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix();
    for (const e of A.enemies) e.group && (e.group.visible = false);
    for (const [camo, gun] of ((window.MCAMOS || [['g_gold', 'marc'], ['g_diamond', 'marc'], ['g_nova', 'marc'], ['g_gold', 'vec']]))) {
      try { A.equipClass({ p: gun, s: 'sidearm', e: 'frag', k: 'none' }); } catch (e) { A.equipClass({ p: 'marc', s: 'sidearm', e: 'frag', k: 'none' }); } A.G.swapT = 0; await wait(50);
      const g = A.gunObjs[A.G.cur] || A.gunObjs[0]; A.applyCamo(g, camo);
      A.P.yaw = 0.6; A.P.pitch = -0.05; for (let i = 0; i < 12; i++) { A.tickL(0.016); A.renderFrame(); }
      shots.push([camo + '_' + gun, A.renderer.domElement.toDataURL('image/jpeg', 0.9)]); }
    for (const id of ['g_gold', 'g_diamond', 'g_nova']) shots.push(['sw_' + id, A.swatchUrl(id)]);
    return shots; });
  r.forEach(([k, u]) => fs.writeFileSync(path.join(out, `m_${tag}_${k}.${u.startsWith('data:image/png') ? 'png' : 'jpg'}`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(r.map(x => x[0]).join(' '));
};
