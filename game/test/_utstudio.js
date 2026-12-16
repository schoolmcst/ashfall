// utility studio pictures: every equipment model on a grey backdrop (three angles) + one line-up.  KINDS=frag,stun SHOTS=dir TAG=x
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', kinds = (process.env.KINDS || 'frag,semtex,stun,hotbox,skunk,healsmoke,puppet,decoy,sensor,trophy,knife,molotov').split(',');
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  await p.waitForFunction(() => window.UT_MAKE && window.UT_MAKE('frag'), null, { timeout: 30000 });
  const r = await p.evaluate(async ({ kinds }) => { const A = window.__A, T = THREE, R = A.renderer, shots = [], W = 1200, H = 900;
    const sc = new T.Scene();
    { const es = new T.Scene(), box = new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x15171b, side: T.BackSide })); es.add(box);
      const soft = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
      soft(6, 1.2, 0, 4.5, 1, 7); soft(1, 5, 4.5, 1, 2, 4); soft(1.2, 5, -4.5, 1, -2, 3); soft(8, 0.5, 0, -1.5, 4.6, 2); soft(3, 0.4, 2, 2, -4.6, 5);
      const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); } sc.background = new T.Color(0x6d7280);
    sc.add(new T.HemisphereLight(0xe8eeff, 0x40444c, 0.9)); const d1 = new T.DirectionalLight(0xfff4e8, 2.6); d1.position.set(1, 2.2, 2); sc.add(d1); const d2 = new T.DirectionalLight(0xbfd0ff, 1.2); d2.position.set(-2, 1, -1); sc.add(d2);
    const cam = new T.PerspectiveCamera(30, W / H, 0.002, 20), rt = new T.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.encoding = T.sRGBEncoding; const buf = new Uint8Array(W * H * 4);
    const grab = (w = W, h = H) => { if (rt.width !== w || rt.height !== h) rt.setSize(w, h); R.setRenderTarget(rt); R.setClearColor(0x6d7280, 1); R.clear(); R.info.reset && R.info.reset(); R.render(sc, cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); R.setRenderTarget(null);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), img = cx.createImageData(w, h), row = w * 4; for (let y = 0; y < h; y++) img.data.set(b.subarray((h - 1 - y) * row, (h - y) * row), y * row); cx.putImageData(img, 0, 0); return cv.toDataURL('image/jpeg', 0.92); };
    const fit = (o, yaw, pitch, k = 1) => { const box = new T.Box3().setFromObject(o), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()), d = Math.max(sz.x, sz.y, sz.z) * 1.9 * k;
      cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * d, c.y + Math.sin(pitch) * d, c.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(c); };
    for (const k of kinds) { const o = window.UT_MAKE(k); if (!o) { shots.push([k + '_MISSING', '']); continue; } sc.add(o); o.updateMatrixWorld(true);
      const kn = k === 'knife'; if (kn) { o.rotation.y = Math.PI / 2; o.updateMatrixWorld(true); }
      fit(o, 0.75, 0.25); shots.push([k + '_a', grab()]);
      fit(o, -0.6 + (kn ? 0 : Math.PI), 0.12); shots.push([k + '_b', grab()]);
      fit(o, 0.3, 0.9, 0.85); shots.push([k + '_top', grab()]);
      sc.remove(o); }
    // line-up at real size
    const row = new T.Group(); let x = 0; for (const k of kinds) { const o = window.UT_MAKE(k); if (!o) continue; if (k === 'knife') { o.rotation.y = Math.PI / 2; } o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); o.position.x = x - b.min.x; o.position.y = -b.min.y; x += b.max.x - b.min.x + 0.03; row.add(o); }
    sc.add(row); row.position.x = -x / 2; row.updateMatrixWorld(true); const b = new T.Box3().setFromObject(row), c = b.getCenter(new T.Vector3()); cam.aspect = 2.4; cam.updateProjectionMatrix(); cam.fov = 20; cam.updateProjectionMatrix();
    cam.position.set(c.x, c.y + 0.35, c.z + x * 1.7); cam.lookAt(c); shots.push(['lineup', grab(1920, 800)]); sc.remove(row);
    return shots; }, { kinds });
  r.forEach(([k, u]) => { if (u) fs.writeFileSync(path.join(out, `ut_${tag}_${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')); });
  console.log(r.map(x => x[0]).join(' '));
};
