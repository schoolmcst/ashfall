// grip and joint check: 6 close views of the rear half of each gun on one sheet (right, left, behind from both sides, below, with the glove on). GUNS=a,b SHOTS=dir TAG=x HQ=1 ATT=slot:id,... -> gc_<tag>_<gun>.jpg
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const guns = (process.env.GUNS || 'rampart').split(','), atts = process.env.ATT ? Object.fromEntries(process.env.ATT.split(',').map(x => x.split(':'))) : null, focus = process.env.FOCUS ? process.env.FOCUS.split(',').map(Number) : null, K = +(process.env.ZOOM || 1);
  await p.waitForFunction(() => window.GV2_GET && window.GV2_GET().scan.value === 1, null, { timeout: 140000 });
  for (const gun of guns) { const u = await p.evaluate(({ gun, atts, focus, K }) => { const A = window.__A, T = THREE, R = A.renderer, W = 900, H = 560, sc = new T.Scene();
    if (!window.__gcEnv) { const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x4a4e55, side: T.BackSide }))); const pm = new T.PMREMGenerator(R); window.__gcEnv = pm.fromScene(es, 0.02).texture; }
    sc.environment = window.__gcEnv; sc.background = new T.Color(0x8d93a0); sc.add(new T.HemisphereLight(0xffffff, 0x9a9ea8, 2.2));
    const cam = new T.PerspectiveCamera(30, W / H, 0.005, 20), key = new T.DirectionalLight(0xffffff, 2.4); sc.add(key);
    const def = A.ARM[gun], g = A.buildGunModel(def, true), st = A.computeStats(def, atts); A.attachVisuals(g, def, atts || false, g.userData.len + st.lenAdd, null); if (g.userData.flash) g.userData.flash.visible = false; sc.add(g); g.updateMatrixWorld(true);
    const hr = (g.userData.anch && g.userData.anch.hand_r) || [0, -0.08, 0.06], c = focus ? new T.Vector3(...focus) : new T.Vector3(0, hr[1] + 0.025, hr[2] - 0.005), sh = document.createElement('canvas'); sh.width = W * 3; sh.height = H * 2; const cx = sh.getContext('2d'); R.setPixelRatio(1); R.setSize(W, H, false);
    const V = [[1.5708, 0, 0.42, 0], [-1.5708, 0, 0.42, 0], [0.75, 0.45, 0.42, 0], [-0.75, 0.45, 0.42, 0], [1.9, -0.6, 0.42, 0], [0.9, 0.15, 0.46, 1]];
    V.forEach(([yaw, pit, d, hand], i) => { g.traverse(o => { if (o.name && /^hand/.test(o.name)) o.visible = !!hand; }); d *= K; cam.position.set(c.x + Math.sin(yaw) * Math.cos(pit) * d, c.y + Math.sin(pit) * d, c.z + Math.cos(yaw) * Math.cos(pit) * d); cam.lookAt(c); key.position.copy(cam.position).add(new T.Vector3(0, 0.6, 0)).sub(c); R.setRenderTarget(null); R.info.reset(); R.render(sc, cam); cx.drawImage(R.domElement, (i % 3) * W, (i / 3 | 0) * H); });
    cx.fillStyle = '#5d626c'; cx.fillRect(W - 1, 0, 3, H * 2); cx.fillRect(2 * W - 1, 0, 3, H * 2); cx.fillRect(0, H - 1, W * 3, 3); cx.fillStyle = '#fff'; cx.font = 'bold 40px sans-serif'; cx.fillText(gun, 14, 44); return sh.toDataURL('image/jpeg', 0.88); }, { gun, atts, focus, K });
    fs.writeFileSync(path.join(process.env.SHOTS || '/tmp', `gc_${process.env.TAG || 'x'}_${gun}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
  return guns.length; };
