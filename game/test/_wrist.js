// close pictures of the wrists (both, two sides, three bodies) and the four glasses. SHOTS=dir
const fs = require('fs'), path = require('path');
module.exports = async p => {
  await p.waitForTimeout(500); await p.evaluate(() => { window.__A.G.noRender = true; });
  await p.evaluate(() => window.GS_EV("['rifleman','scout','heavy'].forEach(k => { hqsGeo(k,0,true); 'dnm'.split('').forEach(q => hqsTex(k,q)); })"));
  await p.waitForFunction(() => window.GS_EV("Object.values(HQS.tex).every(t => t.image.complete && t.image.naturalWidth)"), null, { timeout: 60000, polling: 300 }); await p.waitForTimeout(500);
  const res = await p.evaluate(() => window.GS_EV(`(${String(() => {
    const sc = new THREE.Scene(); sc.environment = scene.environment; sc.background = new THREE.Color(0x3a4046); sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x5a5044, 0.55));
    const d1 = new THREE.DirectionalLight(0xfff0dc, 1.7); d1.position.set(2.2, 3.4, 3); sc.add(d1); const d2 = new THREE.DirectionalLight(0x9fc8ff, 0.8); d2.position.set(-3, 2, -2.5); sc.add(d2);
    const rd = renderer, dom = rd.domElement, pr = rd.getPixelRatio(), ow = dom.width, oh = dom.height; rd.setPixelRatio(1); rd.setSize(400, 400, false);
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1200; const cx = cv.getContext('2d'), out = [];
    const make = (key, g, aim) => { const rig = cloneSoldier(key), e = { rig, group: rig.root, aim, phase: 0.6, phase0: 0.7, flinch: 0, crouchK: 0, reloadT: 0, flashT: 0, spd: 0, type: key }; sc.add(rig.root); e.gunId = 'marc'; botGunVisual(e, ARM.marc, {}, null); splApply(e, { t: 2, f: 0, h: 0, s: 0, u: -1, w: g ? 3 : 0, g, p: 0, a: 0, m: 0, k: 0, v: 0 }, key); for (let i = 0; i < 3; i++) animEnemy(e, 0.001, 0); if (e.p8b) e.p8b.visible = false; rig.root.updateMatrixWorld(true); return e; };
    const shot = (x, y, eye, at, fov) => { rd.setRenderTarget(null); rd.setViewport(0, 0, 400, 400); const c = new THREE.PerspectiveCamera(fov, 1, 0.02, 60); c.position.copy(eye); c.lookAt(at); rd.info.reset(); rd.clear(); rd.render(sc, c); cx.drawImage(dom, x, y); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    ['rifleman', 'scout', 'heavy'].forEach((k, r) => { const e = make(k, 0, 1); [['handL', -0.5, 0.25], ['handL', 0.45, 0.3], ['handR', 0.5, 0.25], ['handR', -0.45, 0.3]].forEach(([b, dx, dy], i) => { const w = e.rig[b].getWorldPosition(V()); shot(i * 400, r * 400, w.clone().add(V(dx, dy, i % 2 ? 0.35 : -0.35)), w, 22); }); sc.remove(e.group); });
    out.push(['wrist', cv.toDataURL('image/jpeg', 0.92)]);
    cx.clearRect(0, 0, 1600, 1200); [1, 2, 3, 4].forEach((g, i) => { const e = make('rifleman', g, 1); e.rig.head.updateMatrixWorld(); [0.05, 0.6, 1.4].forEach((a, r) => { const h = e.rig.head.localToWorld(V(0, 0.02, 0)), f = e.rig.head.localToWorld(V(0, 0.02, 1)).sub(h), y = Math.atan2(f.x, f.z) + a; shot(i * 400, r * 400, h.clone().add(V(Math.sin(y), 0.08, Math.cos(y))), h, 17); }); sc.remove(e.group); });
    out.push(['glasses', cv.toDataURL('image/jpeg', 0.92)]); rd.setPixelRatio(pr); rd.setSize(ow / pr, oh / pr, false); rd.setViewport(0, 0, ow, oh); return out; })})()`));
  for (const [n, u] of res) fs.writeFileSync(path.join(process.env.SHOTS || '/tmp', `ppl_${n}.jpg`), Buffer.from(u.split(',')[1], 'base64')); return res.map(x => x[0]);
};
