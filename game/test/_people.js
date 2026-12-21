// studio pictures of the soldiers (own little scene, no map). WHAT=pose,face,hand,zomb  SHOTS=dir  GUN=<id>  KEYS=rifleman,scout,heavy
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', what = (process.env.WHAT || 'pose,face,hand,zomb').split(',');
  await p.waitForTimeout(500); await p.evaluate(() => { window.__A.G.noRender = true; });
  await p.evaluate(() => window.GS_EV("['rifleman','scout','heavy'].forEach(k => { hqsGeo(k,0,true); 'dnm'.split('').forEach(q => hqsTex(k,q)); })"));
  await p.waitForFunction(() => window.GS_EV("Object.values(HQS.tex).every(t => t.image.complete && t.image.naturalWidth)"), null, { timeout: 60000, polling: 300 }); await p.waitForTimeout(500);
  const res = await p.evaluate(([what, gun, keys]) => window.GS_EV(`(${String((what, gun, keys) => {
    const out = [], L = (key, look, o) => Object.assign({ key, look: Object.assign({ t: 2, f: 0, h: 0, s: 0, u: -1, w: 0, g: 0, p: 0, a: 0, m: 0, k: 0, v: 0 }, look || {}) }, o || {});
    const sc = new THREE.Scene(); sc.environment = scene.environment; sc.background = new THREE.Color(0x3a4046);
    sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x5a5044, 0.55)); const d1 = new THREE.DirectionalLight(0xfff0dc, 1.7); d1.position.set(2.2, 3.4, 3); d1.castShadow = true; d1.shadow.mapSize.set(2048, 2048); Object.assign(d1.shadow.camera, { left: -4, right: 4, top: 3, bottom: -2 }); d1.shadow.bias = -0.0006; d1.shadow.normalBias = 0.01; sc.add(d1);
    const d2 = new THREE.DirectionalLight(0x9fc8ff, 0.8); d2.position.set(-3, 2, -2.5); sc.add(d2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x4a4a46, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
    const make = (c, x, yaw) => { const rig = cloneSoldier(c.key); rig.root.rotation.order = 'YXZ'; const e = { rig, group: rig.root, aim: c.aim || 0, phase: c.ph || 0.6, phase0: 0.7, flinch: 0, crouchK: c.crouch || 0, holding: !!c.crouch, crouchy: !!c.crouch, los: !!c.crouch, reloadT: 0, flashT: 0, spd: c.sp || 0, type: c.key };
      sc.add(rig.root); rig.root.position.set(x, 0, 0); rig.root.rotation.y = yaw; const def = ARM[c.gun || gun] || ARMORY[0]; e.gunId = def.id; if (!c.zomb) { try { botGunVisual(e, def, c.atts || {}, null); } catch (er) {} splApply(e, c.look, c.key); }
      else { rig.root.traverse(o => { if (o.isMesh && !o.userData.hitbox) o.material = zombMat(o.material); }); rig.gun.visible = false; if (c.bald) hqsShow(rig, 0, false); try { gcZombieEyes(e); } catch (er) {} }
      for (let i = 0; i < 3; i++) { if (c.reload) { e.reloadDur = 2; e.reloadT = 1.016; e.reloadSnd = true; } if (c.zomb) { e.kind = 'walk'; e.lurch = 0.1; e.atkT = 0; animZombie(e, 0.001, c.sp || 1.4); } else animEnemy(e, 0.001, c.sp || 0); } if (c.pose) splPose(e, c.pose, 0.6, 1); if (c.lod) hqsShow(rig, c.lod, rig.hw);
      if (e.p8b) e.p8b.visible = false; rig.root.updateMatrixWorld(true); return e; };
    const cv = document.createElement('canvas'), W = 1800, H = 1000; cv.width = W; cv.height = H; const cx = cv.getContext('2d'), rd = renderer, dom = rd.domElement, ow = dom.width, oh = dom.height; let cam; const pr = rd.getPixelRatio(); rd.setPixelRatio(1);
    const ortho = S0 => S0; const shot = (x, y, w, h, eye, at, fov) => { rd.setRenderTarget(null); rd.setSize(w, h, false); rd.setViewport(0, 0, w, h); cam = new THREE.PerspectiveCamera(fov, w / h, 0.03, 60); cam.position.set(...eye); cam.lookAt(...at); rd.info.reset(); rd.shadowMap.needsUpdate = true; rd.clear(); rd.render(sc, cam); cx.drawImage(dom, x, y); };
    const done = n => out.push([n, cv.toDataURL('image/jpeg', 0.9)]), wipe = es => { for (const e of es) sc.remove(e.group); };
    const K = keys.split(',');
    if (what.includes('pose')) {
      const P = [L(K[0], {}, {}), L(K[1] || K[0], {}, { aim: 1 }), L(K[2] || K[0], {}, {}), L(K[0], {}, { aim: 1 }), L(K[1] || K[0], {}, {}), L(K[2] || K[0], {}, { aim: 1, gun: 'sidearm' })], yaw = [0.5, 1.1, -0.5, -1.0, 2.7, 0.6];
      let es = P.map((c, i) => make(c, (i - 2.5) * 1.15, yaw[i])); shot(0, 0, W, 520, [0, 1.25, 7.6], [0, 1.03, 0], 17.5); wipe(es);
      const Q = [L(K[0], {}, { sp: 2.4 }), L(K[0], {}, { sp: 5 }), L(K[2] || K[0], {}, { crouch: 1, aim: 1 }), L(K[1] || K[0], {}, { reload: 1, aim: 0.3 }), L(K[0], { k: 1 }, {}), L(K[1] || K[0], { p: 1, g: 1 }, { pose: 'wave' }), L(K[2] || K[0], { k: 2, p: 3 }, { aim: 1 })], y2 = [0.8, 0.8, 0.8, 0.5, 2.5, 0.2, 2.2];
      es = Q.map((c, i) => make(c, (i - 3) * 1.0, y2[i])); shot(0, 520, W, 480, [0, 1.25, 7.6], [0, 1.03, 0], 17); wipe(es); done('pose');
    }
    if (what.includes('face')) {
      const F = [{ t: 0 }, { f: 1, t: 1 }, { f: 2, h: 1 }, { f: 3, t: 3, h: 0 }, { f: 4, t: 5 }, { w: 1, t: 1, f: 1 }, { w: 2, f: 2, h: 4, t: 0 }, { w: 3, t: 4 }, { w: 4, f: 3, h: 2 }, { m: 1, w: 2 }, { m: 2, t: 3 }, { a: 1, t: 1, w: 1 }, { a: 2, w: 2, s: 3 }, { a: 3, t: 4, w: 4 }, { g: 1, w: 2 }, { g: 4, f: 4, w: 1 }, { g: 2, m: 0 }, { a: 4, s: 1, w: 4 }];
      F.forEach((l, i) => { const k = K[i % K.length], e = make(L(k, l, { gun: 'sidearm' }), 0, 0.35 * (i % 2 ? -1 : 1)), sl = e.group.scale.y; shot((i % 6) * 300, ((i / 6) | 0) * 333, 300, 333, [0, 1.74 * sl, 1.7], [0, 1.72 * sl, 0], 13.5); wipe([e]); }); done('face');
    }
    if (what.includes('hand')) {
      const gs = [gun, 'kestrel', 'breacher', 'sidearm']; gs.forEach((g, i) => { const e = make(L(K[i % K.length], {}, { gun: g, aim: 1 }), 0, 0), s = e.group.scale.y; shot(i * 450, 0, 450, 500, [-1.6, 1.55 * s, 1.5], [0.0, 1.42 * s, 0.3], 24); shot(i * 450, 500, 450, 500, [1.7, 1.5 * s, 1.5], [0.05, 1.42 * s, 0.3], 24); wipe([e]); }); done('hand');
    }
    if (what.includes('zomb')) { const Z = [L('rifleman', {}, { zomb: 1 }), L('rifleman', {}, { zomb: 1, bald: 1, sp: 2 }), L('rifleman', {}, { zomb: 1, bald: 1 }), L('rifleman', {}, { lod: 0 }), L('rifleman', {}, { lod: 1 }), L('rifleman', {}, { lod: 2 })]; const es = Z.map((c, i) => make(c, (i - 2.5) * 1.05, 0.3)); shot(0, 0, W, 600, [0, 1.3, 7], [0, 1.0, 0], 17); wipe(es);
      const e = make(Z[1], 0, 0.2); shot(0, 600, 400, 400, [0, 1.7, 1.6], [0, 1.65, 0.05], 17); wipe([e]); done('zomb'); }
    rd.setPixelRatio(pr); rd.setSize(ow / pr, oh / pr, false); rd.setViewport(0, 0, ow, oh); return { out, err: HQS.err || null };
  })})(${JSON.stringify(what)}, ${JSON.stringify(gun)}, ${JSON.stringify(keys)})`), [what, process.env.GUN || 'marc', process.env.KEYS || 'rifleman,scout,heavy']);
  for (const [n, u] of res.out) fs.writeFileSync(path.join(out, `ppl_${n}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
  return { n: res.out.map(x => x[0]), err: res.err };
};
