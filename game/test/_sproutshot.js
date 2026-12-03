// GREEN SPROUT pictures: first person on guns, gun pictures (locker-style) and the swatch
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp';
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, wait = ms => new Promise(r => setTimeout(r, ms)), shots = [];
    A.applyPresetL('ultra'); A.startGame(); A.G.breakT = 1e9; A.G.health = 1e9; await wait(300); A.renderer.setSize(1600, 900, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix();
    for (const e of A.enemies) e.group && (e.group.visible = false);
    for (const [gun, yaw] of [['kv47', 0.6], ['kv47', 2.4], ['spectre', 0.6], ['hawkeye', 1.4]]) {
      A.equipClass({ p: gun, s: 'sidearm', e: 'frag', k: 'none' }); A.G.swapT = 0; await wait(50);
      const g = A.gunObjs[A.G.cur] || A.gunObjs[0]; window.SPR_APPLY(g, 'gs_sprout');
      A.P.yaw = yaw; A.P.pitch = -0.05; for (let i = 0; i < 14; i++) { A.tickL(0.016); A.renderFrame(); }
      shots.push(['fp_' + gun + '_' + yaw, A.renderer.domElement.toDataURL('image/jpeg', 0.92)]); }
    shots.push(['swatch', A.swatchUrl('gs_sprout')]);
    return shots; });
  r.forEach(([k, u]) => fs.writeFileSync(path.join(out, `spr_${k}.${u.startsWith('data:image/png') ? 'png' : 'jpg'}`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(r.map(x => x[0]).join(' '));
};
