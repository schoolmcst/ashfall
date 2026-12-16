// gun studio pictures: side-on + a close 3/4 of the receiver on a grey backdrop, plus the gun in first person.
// GUNS=marc,kv47 CAMO=<id> TAG=before FP=1 LEFT=1 (left side views) HANDS=1 (keep the gloves) SHOTS=dir
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', guns = (process.env.GUNS || 'marc').split(','), camo = process.env.CAMO || null, tag = process.env.TAG || 'x', fp = !!process.env.FP, left = !!process.env.LEFT;
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  if (process.env.SCAN === '0') await p.evaluate(() => { window.GV2_GET().scan.value = 0; });
  else await p.waitForFunction(() => window.GV2_GET && window.GV2_GET().scan.value === 1, null, { timeout: 20000 });
  const hands = !!process.env.HANDS, grip = !!process.env.GRIP;
  const r = await p.evaluate(async ({ guns, camo, fp, left, hands, grip }) => { const A = window.__A, T = THREE, R = A.renderer, shots = [], W = 1600, H = 800;
    const sc = new T.Scene();
    { const es = new T.Scene(), box = new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x15171b, side: T.BackSide })); es.add(box);
      const soft = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
      soft(6, 1.2, 0, 4.5, 1, 7); soft(1, 5, 4.5, 1, 2, 4); soft(1.2, 5, -4.5, 1, -2, 3); soft(8, 0.5, 0, -1.5, 4.6, 2); soft(3, 0.4, 2, 2, -4.6, 5);
      const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); } sc.background = new T.Color(0x6d7280);
    sc.add(new T.HemisphereLight(0xe8eeff, 0x40444c, 0.9)); const d1 = new T.DirectionalLight(0xfff4e8, 2.6); d1.position.set(1, 2.2, 2); sc.add(d1); const d2 = new T.DirectionalLight(0xbfd0ff, 1.2); d2.position.set(-2, 1, -1); sc.add(d2);
    const cam = new T.PerspectiveCamera(22, W / H, 0.005, 20), rt = new T.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.encoding = T.sRGBEncoding; const buf = new Uint8Array(W * H * 4);
    const grab = () => { R.setRenderTarget(rt); R.setClearColor(0x6d7280, 1); R.clear(); R.info.reset && R.info.reset(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row); cx.putImageData(img, 0, 0); return cv.toDataURL('image/jpeg', 0.92); };
    for (const gun of guns) { const def = A.ARM[gun], g = A.buildGunModel(def, true), st = A.computeStats(def, null); A.attachVisuals(g, def, false, g.userData.len + st.lenAdd, null);
      if (camo) try { A.applyCamo(g, camo); } catch (e) {}
      if (!hands) g.traverse(o => { if (o.name && /^hand/.test(o.name)) o.visible = false; }); if (g.userData.flash) g.userData.flash.visible = false;
      const holder = new T.Group(); holder.add(g); sc.add(holder); g.updateMatrixWorld(true); const box = new T.Box3(); const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; const own = (bx, o) => { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }; g.traverse(o => { if (o.isMesh && vis(o) && !o.isInstancedMesh && !(o.material && o.material.blending === T.AdditiveBlending)) own(box, o); });
      const c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()); g.position.sub(c); holder.rotation.set(0.05, -Math.PI / 2, 0.0);
      const size = Math.max(sz.z, sz.y * 2); cam.fov = 22; cam.updateProjectionMatrix(); const tf = Math.tan(11 * Math.PI / 180); cam.position.set(0, 0.0, Math.max(size * 1.12, sz.z * 1.18 / (2 * tf * W / H) + sz.x / 2, sz.y * 1.25 / (2 * tf) + sz.x / 2)); cam.lookAt(0, 0, 0); holder.updateMatrixWorld(true);
      shots.push([gun + '_side', grab()]);
      if (left) { holder.rotation.set(0.05, Math.PI / 2, 0); holder.updateMatrixWorld(true); const b2 = new T.Box3(); g.traverse(o => { if (o.isMesh && vis(o) && !o.isInstancedMesh && !(o.material && o.material.blending === T.AdditiveBlending)) own(b2, o); }); holder.position.sub(b2.getCenter(new T.Vector3())); holder.updateMatrixWorld(true); shots.push([gun + '_left', grab()]); holder.position.set(0, 0, 0); }
      const at = (lp, dist, yaw, pitch) => { holder.rotation.set(0, 0, 0); holder.updateMatrixWorld(true); const p = g.localToWorld(new T.Vector3(...lp));
        cam.fov = 30; cam.updateProjectionMatrix(); cam.position.set(p.x + Math.sin(yaw) * Math.cos(pitch) * dist, p.y + Math.sin(pitch) * dist, p.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(p); };
      const L = g.userData.len || 0.5;
      at([0, -0.01, -0.03], Math.max(0.28, L * 0.62), 1.05, 0.28); shots.push([gun + '_close', grab()]);
      at([0, 0.0, -L * 0.82], Math.max(0.22, L * 0.42), 0.55, 0.2); shots.push([gun + '_front', grab()]);
      at([0, -0.03, 0.08], Math.max(0.22, L * 0.45), 2.3, 0.3); shots.push([gun + '_rear', grab()]);
      if (grip) { const hr = (g.userData.anch && g.userData.anch.hand_r) || [0, -0.08, 0.06]; at([0, hr[1] - 0.01, hr[2] - 0.02], 0.3, Math.PI / 2, 0); shots.push([gun + '_grip', grab()]); at([0, hr[1] - 0.01, hr[2] - 0.02], 0.3, 2.2, -0.25); shots.push([gun + '_grip2', grab()]); }
      if (left) { at([0, -0.01, -0.04], Math.max(0.26, L * 0.55), -1.2, 0.2); shots.push([gun + '_lclose', grab()]); }
      sc.remove(holder); }
    if (fp) { A.startGame(); A.G.breakT = 1e9; A.G.health = 1e9; await new Promise(r => setTimeout(r, 300)); A.renderer.setSize(1280, 720, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix();
      for (const e of A.enemies) e.group && (e.group.visible = false);
      for (const gun of guns) { A.equipClass({ p: gun, s: 'sidearm', e: 'frag', k: 'none' }); A.G.swapT = 0; await new Promise(r => setTimeout(r, 60));
        A.P.yaw = 0.6; A.P.pitch = -0.05; for (let i = 0; i < 12; i++) { A.tickL(0.016); A.renderFrame(); }
        shots.push([gun + '_fp', A.renderer.domElement.toDataURL('image/jpeg', 0.9)]); } }
    return shots; }, { guns, camo, fp, left, hands, grip });
  r.forEach(([k, u]) => fs.writeFileSync(path.join(out, `gs_${tag}_${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(r.map(x => x[0]).join(' '));
};
