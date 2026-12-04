// close-up pictures of soldiers holding their guns (relaxed + aiming, front / side / three-quarter / back)
// TAG=before|after  MAP=<id>
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', id = process.env.MAP || 'dustwater';
  await p.evaluate(id => {
    const A = window.__A; A.G.noRender = true;
    A.startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: id });
    A.G.spawnProt = 1e9;
  }, id);
  await p.waitForTimeout(3000); if (process.env.MARK) await p.evaluate(() => { window.__MARK = 1; }); if (process.env.POSE) await p.evaluate(v => { window.__POSE = v; }, process.env.POSE);
  const shots = await p.evaluate(tag => {
    const A = window.__A, S = window.SOL_API, rnd = S.renderer(), sc = S.scene(), res = [];
    const all = S.enemies().filter(e => e.entry && e.gunVis), bots = [];
    for (const t of ['scout', 'rifleman', 'heavy']) { const b = all.find(e => e.type === t && !bots.includes(e)); if (b) bots.push(b); }
    for (const e of all) if (bots.length < 3 && !bots.includes(e)) bots.push(e);
    for (const e of S.enemies()) if (!bots.includes(e)) e.group.visible = false;
    if (window.__POSE === 'pistol') { const pi = Object.values(S.ARM()).filter(d => d.cat === 'pi'); bots.forEach((e, i) => { const d = pi[i % pi.length]; e.gunId = d.id; S.gunVis(e, d, {}, null); }); }
    const P = A.P, bx = P.x, bz = P.z;
    const ensure = () => bots.forEach((e, i) => {
      e.group.position.set(bx + (i - 1) * 1.4, A.groundAt ? A.groundAt(bx, bz, 5) : 0, bz - 3); e.group.rotation.set(0, 0, 0);
      e.flinch = 0; e.reloadT = 0; e.crouchK = 0; e.holding = false; if (window.__POSE === 'crouch') { e.holding = true; e.crouchy = true; e.los = true; } if (window.__POSE === 'reload') { e.reloadDur = 2; e.reloadT = 1; e.reloadSnd = true; }
    });
    const views = [['front', 0, 1], ['three', 0.75, 1], ['side', 1.57, 1], ['back', 3.14, 1], ['closeR', 0.9, 0.45], ['closeL', -0.8, 0.45], ['face', 0.35, 0.2], ['face2', -0.5, 0.2]];
    for (const aim of [0, 1]) {
      ensure();
      for (const e of bots) { e.aim = aim; for (let k = 0; k < (window.__POSE === 'crouch' ? 60 : 4); k++) { if (window.__POSE === 'reload') e.reloadT = 1.0 + 0.016; S.anim(e, 0.016, window.__POSE === 'run' ? 4.5 : 0); } e.group.updateMatrixWorld(true); }
      if (window.__MARK) for (const e of bots) { e.group.updateMatrixWorld(true); const r = e.rig;
        for (const [o, c] of [[r.elR, 0xff0000], [r.elL, 0x0000ff]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); m.renderOrder = 999; m.position.copy(o.localToWorld(new THREE.Vector3(0, -0.3, 0))); sc.add(m); }
        const gp = e.gunVis.userData.grips; for (const [k, c] of [['r', 0xffff00], ['l', 0x00ffff], ['butt', 0xff00ff]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); m.renderOrder = 999; m.position.copy(e.gunVis.localToWorld(new THREE.Vector3().fromArray(gp[k]))); sc.add(m); } }
      for (const [vn, ang, d] of views) {
        const e = bots[1], g = e.group, gy = g.position.y;
        const cam = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 200);
        const R = d < 0.3 ? 0.75 : d < 1 ? 1.5 : 4.2; const hy = e.rig.head.getWorldPosition(new THREE.Vector3()).y;
        cam.position.set(g.position.x + Math.sin(ang) * R, d < 0.3 ? hy + 0.05 : gy + (d < 1 ? 1.45 : 1.25), g.position.z + Math.cos(ang) * R);
        cam.lookAt(g.position.x, d < 0.3 ? hy : gy + (d < 1 ? 1.3 : 1.0), g.position.z);
        const W = rnd.domElement.width, H = rnd.domElement.height; rnd.setSize(1280, 720, false); rnd.setViewport(0, 0, 1280, 720); rnd.info.reset(); rnd.clear(); rnd.render(sc, cam);
        res.push([`${tag}_${aim ? 'aim' : 'idle'}_${vn}`, rnd.domElement.toDataURL('image/jpeg', 0.88)]); rnd.setSize(W, H, false); rnd.setViewport(0, 0, W, H);
      }
    }
    return res;
  }, tag);
  for (const [n, u] of shots) fs.writeFileSync(path.join(out, `sol_${n}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
  return shots.map(s => s[0]);
};
