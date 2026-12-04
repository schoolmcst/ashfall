// numbers: hands vs their grip targets on a bot
module.exports = async p => {
  await p.evaluate(() => { const A = window.__A; A.G.noRender = true; A.startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: 'dustwater' }); A.G.spawnProt = 1e9; });
  await p.waitForTimeout(2000);
  return await p.evaluate(() => {
    const S = window.SOL_API, out = [], f = v => v.toArray().map(x => +x.toFixed(2));
    for (const e of S.enemies().filter(e => e.entry && e.gunVis && e.type === 'heavy').slice(0, 2)) for (const aim of [0, 1]) {
      e.group.position.set(0, 0, 0); e.group.rotation.set(0, 0, 0); e.aim = aim; e.reloadT = 0; S.anim(e, 0.016, 0); e.group.updateMatrixWorld(true);
      const r = e.rig, gp = e.gunVis.userData.grips;
      const hand = r.elR.localToWorld(new THREE.Vector3(0, -0.3, 0)), handL = r.elL.localToWorld(new THREE.Vector3(0, -0.3, 0));
      const gR = e.gunVis.localToWorld(new THREE.Vector3().fromArray(gp.r)), gL = e.gunVis.localToWorld(new THREE.Vector3().fromArray(gp.l)), bt = e.gunVis.localToWorld(new THREE.Vector3().fromArray(gp.butt));
      const sh = r.armR.getWorldPosition(new THREE.Vector3()), shL = r.armL.getWorldPosition(new THREE.Vector3());
      out.push(JSON.stringify({ t: e.type, gun: e.gunId, aim, grips: gp, hand: f(hand), gR: f(gR), handL: f(handL), gL: f(gL), butt: f(bt), sh: f(sh), shL: f(shL), q: f(r.armR.quaternion), el: +r.elR.rotation.x.toFixed(2) }));
    }
    return out;
  });
};
