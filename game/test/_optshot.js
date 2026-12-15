// close pictures of the optics (1.2.198): ATTS=scope6,reddot,holo,acog4 TAG SHOTS=dir OPTOFF=1 (plain glass)
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', atts = (process.env.ATTS || 'scope6,reddot,holo,acog4').split(','), tag = process.env.TAG || 'x';
  await p.waitForFunction(() => window.GV2_GET && window.GV2_GET().scan.value === 1, null, { timeout: 20000 }).catch(() => {});
  const r = await p.evaluate(({ atts, off }) => window.GS_EV(`(() => { const T = THREE, R = renderer, W = 1200, H = 700, shots = [];
    if (${off}) { VM.lens.onBeforeCompile = () => {}; VM.lens.customProgramCacheKey = () => 'plain'; VM.lens.opacity = 0.1; VM.lens.envMapIntensity = 0.35; VM.lens.needsUpdate = true; }
    const sc = new T.Scene(); { const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x202228, side: T.BackSide })));
      const soft = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
      soft(6, 1.2, 0, 4.5, 1, 7); soft(1, 5, 4.5, 1, 2, 4); soft(1.2, 5, -4.5, 1, -2, 3); soft(3, 0.4, 2, 2, -4.6, 5);
      const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); } sc.background = new T.Color(0x6d7280);
    sc.add(new T.HemisphereLight(0xe8eeff, 0x40444c, 0.9)); const d1 = new T.DirectionalLight(0xfff4e8, 2.6); d1.position.set(1, 2.2, 2); sc.add(d1);
    const cam = new T.PerspectiveCamera(30, W / H, 0.005, 20), rt = new T.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.encoding = T.sRGBEncoding; const buf = new Uint8Array(W * H * 4);
    const grab = () => { R.setRenderTarget(rt); R.setClearColor(0x6d7280, 1); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row); cx.putImageData(img, 0, 0); return cv.toDataURL('image/jpeg', 0.9); };
    for (const a of ${JSON.stringify(atts)}) { const g = hqAtt(a); if (!g) continue; sc.add(g); g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()).length();
      for (const [k, yaw, pit] of [['front', -0.55, 0.25], ['rear', 2.6, 0.22]]) { cam.position.set(c.x + Math.sin(yaw) * Math.cos(pit) * s * 1.1, c.y + Math.sin(pit) * s * 1.1, c.z - Math.cos(yaw) * Math.cos(pit) * s * 1.1); cam.lookAt(c); shots.push([a + '_' + k, grab()]); }
      sc.remove(g); }
    return shots; })()`), { atts, off: process.env.OPTOFF ? 'true' : 'false' });
  r.forEach(([k, u]) => fs.writeFileSync(path.join(out, `op_${tag}_${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(r.map(x => x[0]).join(' '));
};
