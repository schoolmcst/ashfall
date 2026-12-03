// GREEN SPROUT studio pictures: a gun side-on on a grey backdrop (like the owner's reference). GUNS=kv47,spectre CAMO=gs_sprout
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', guns = (process.env.GUNS || 'kv47').split(','), camo = process.env.CAMO || 'gs_sprout';
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async ({ guns, camo }) => { const A = window.__A, T = THREE, R = A.renderer, shots = [], W = 1400, H = 800;
    const sc = new T.Scene();
    { const es = new T.Scene(), box = new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x101216, side: T.BackSide })); es.add(box);
      const soft = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
      soft(6, 1.2, 0, 4.5, 1, 9); soft(1, 5, 4.5, 1, 2, 5); soft(1.2, 5, -4.5, 1, -2, 4); soft(8, 0.5, 0, -1.5, 4.6, 2.5); soft(3, 0.4, 2, 2, -4.6, 6);
      const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); } sc.background = new T.Color(0x8a8f9c);
    sc.add(new T.HemisphereLight(0xe8eeff, 0x40444c, 1.2)); const d1 = new T.DirectionalLight(0xffffff, 3); d1.position.set(1, 2, 2); sc.add(d1); const d2 = new T.DirectionalLight(0xbfd0ff, 1.5); d2.position.set(-2, 1, -1); sc.add(d2);
    const cam = new T.PerspectiveCamera(22, W / H, 0.01, 20), rt = new T.WebGLRenderTarget(W, H); rt.texture.encoding = T.sRGBEncoding; const buf = new Uint8Array(W * H * 4);
    for (const gun of guns) { const def = A.ARM[gun], g = A.buildGunModel(def, true), st = A.computeStats(def, null); A.attachVisuals(g, def, false, g.userData.len + st.lenAdd, null); window.SPR_APPLY(g, camo);
      g.traverse(o => { if (o.name && /^hand/.test(o.name)) o.visible = false; }); if (g.userData.flash) g.userData.flash.visible = false;
      const holder = new T.Group(); holder.add(g); sc.add(holder); g.updateMatrixWorld(true); const box = new T.Box3(); g.traverse(o => { if (o.isMesh && o.visible && !(o.material && o.material.blending === T.AdditiveBlending)) box.expandByObject(o); });
      const c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()); g.position.sub(c); holder.rotation.set(0.12, -Math.PI / 2 + 0.45, 0.18);
      const size = Math.max(sz.z, sz.y * 2); cam.position.set(0, 0.02, size * 1.55); cam.lookAt(0, 0, 0);
      R.setRenderTarget(rt); R.setClearColor(0x8a8f9c, 1); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); sc.remove(holder);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row); cx.putImageData(img, 0, 0);
      shots.push([gun, cv.toDataURL('image/jpeg', 0.92)]); }
    return shots; }, { guns, camo });
  r.forEach(([k, u]) => fs.writeFileSync(path.join(out, `studio_${camo}_${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(r.map(x => x[0]).join(' '));
};
