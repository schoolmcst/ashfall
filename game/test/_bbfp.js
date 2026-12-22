// first-person pictures of a gun: hip, aimed, just fired, reload at a few points. GUNS=crossbow,bongcannon SHOTS=dir TAG=x MAP=<id>
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', guns = (process.env.GUNS || 'crossbow,bongcannon').split(',');
  await p.evaluate(m => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); window.GS_EV('startMatch')('tdm', { map: m }); }, process.env.MAP || 'spire');
  await p.waitForFunction(() => window.GS_EV('G.state') === 'playing', null, { timeout: 90000, polling: 500 }); await p.waitForTimeout(1500);
  const r = await p.evaluate(guns => window.GS_EV(`(${String(guns => {
    G.noRender = true; G.holdT = 0; G.loadT = 0; G.health = G.maxHp = 1e9; for (const e of enemies) { e.group.visible = false; e.reactT = 999; } const o = [], sh = []; renderer.setPixelRatio(1); renderer.setSize(960, 540, false); camera.aspect = 16 / 9; camera.updateProjectionMatrix();
    const snap = n => { renderer.info.reset(); const q = G.noRender; G.noRender = false; renderFrame(); G.noRender = q; sh.push([n, renderer.domElement.toDataURL('image/jpeg', 0.9)]); };
    const step = (n, aim) => { for (let i = 0; i < n; i++) { G.shotT += 0; G.ads = aim; G.adsOn = aim > 0; P.recoilAcc = 0; animateViewmodel(1 / 60, 0, false, false); } };
    for (const id of guns) { equipClass({ p: id, s: 'sidearm', e: 'frag', k: 'none', factory: true }); if (WEAPONS[0].def.id !== id) equipClass({ p: 'marc', s: id, e: 'frag', k: 'none', factory: true }); const i = WEAPONS.findIndex(w => w.def.id === id); G.cur = i; gunObjs.forEach((g, k) => g.visible = k === i); G.swapT = 0; G.reloading = false; G.inspectT = 0; const w = WEAPONS[i];
      w.ammo = w.magSize; step(30, 0); snap(id + '_hip'); step(30, 1); snap(id + '_ads'); w.ammo = 0; G.shotT = 0.05; step(4, 0); snap(id + '_empty');
      G.reloading = true; G.reloadDur = w.reload; G.reloadEmpty = true; for (const t of [0.22, 0.36, 0.6, 0.72]) { G.reloadT = w.reload * (1 - t); step(1, 0); snap(id + '_rl' + t); } G.reloading = false; w.ammo = w.magSize; }
    return { sh, err: window.BB_GET && window.BB_GET().err }; })})(${JSON.stringify(guns)})`), guns);
  for (const [n, u] of r.sh) fs.writeFileSync(path.join(out, `fp_${tag}_${n}.jpg`), Buffer.from(u.split(',')[1], 'base64')); return { n: r.sh.length, err: r.err };
};
