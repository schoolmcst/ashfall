const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp';
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, wait = ms => new Promise(r => setTimeout(r, ms)), shots = [];
    A.applyPresetL('ultra'); A.startGame(); A.G.breakT = 1e9; A.G.health = 1e9; await wait(300); A.renderer.setSize(1920, 1080, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix();
    for (const e of A.enemies) e.group && (e.group.visible = false);
    A.equipClass({ p: 'marc', s: 'sidearm', e: 'frag', k: 'none' }); A.G.swapT = 0; await wait(50);
    const g = A.gunObjs[A.G.cur] || A.gunObjs[0]; A.applyCamo(g, 'g_nova'); let m = null; g.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.cosm === 'g_nova') m = o.material; });
    const info = { env: m.envMapIntensity, metal: m.metalness, rough: m.roughness, emI: m.emissiveIntensity, hasEnv: !!m.envMap, col: m.color.getHexString() };
    const snap = async k => { A.P.yaw = 0.6; A.P.pitch = -0.05; for (let i = 0; i < 8; i++) { A.tickL(0.016); A.renderFrame(); } shots.push([k, A.renderer.domElement.toDataURL('image/jpeg', 0.85)]); };
    await snap('base'); const e0 = m.emissiveIntensity; m.emissiveIntensity = 0; await snap('noemis'); m.emissiveIntensity = e0;
    const v0 = m.envMapIntensity; m.envMapIntensity = 0; await snap('noenv'); m.envMapIntensity = v0;
    const mp = m.map; m.map = null; m.color.set(0x000000); m.needsUpdate = true; await snap('black'); 
    return { info, shots }; });
  r.shots.forEach(([k, u]) => fs.writeFileSync(path.join(out, `nd_${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(JSON.stringify(r.info));
};
