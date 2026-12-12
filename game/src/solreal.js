/* ================================================================== REAL SOLDIERS (1.2.153)
   HOLD: every soldier (bots, online players, lobby squads) now holds the gun like a person. srGrips (called from
   botGunVisual) finds where the first-person hands sit on each gun (pistol grip, handguard / pump / support hand) and
   the end of the stock. srSeat replaces seatGun: the stock goes in the shoulder pocket (aiming: level, cheek on the
   stock; relaxed: low ready, muzzle down), pistols out at arm's length; then both arms are solved with two-bone IK
   (srIK) onto the grip and the handguard, elbows down and out. Reloads move the support hand to the magazine.
   BODY: srDress (a skinify wrapper, so it runs while the templates are built) adds a face (nose, brows, cheeks, jaw,
   lips, ears, stubble), gloved hands with fingers, collar, shoulder seams, elbow + knee pads, boot laces and soles,
   pouches, a radio, a helmet cover band + NVG mount, and rounded muscle-shaped sleeves over the blocky limbs. */
const SR = { on: true, L1: 0.28, L2: 0.3, tR: new THREE.Vector3(), tL: new THREE.Vector3(), mag: new THREE.Vector3(), gL0: new THREE.Vector3() };
const _srA = new THREE.Vector3(), _srB = new THREE.Vector3(), _srC = new THREE.Vector3(), _srD = new THREE.Vector3(), _srE = new THREE.Vector3();
const _srF = new THREE.Vector3(), _srU = new THREE.Vector3(), _srS = new THREE.Vector3(), _srM = new THREE.Matrix4(), _srM2 = new THREE.Matrix4();
const _srQ = new THREE.Quaternion(), _srX = new THREE.Vector3(), _srY = new THREE.Vector3(), _srZ = new THREE.Vector3();
// grip points of a bot gun, in the merged gun's own frame (the holder's)
function srGrips(g, holder, L) {
  holder.updateMatrixWorld(true);
  const ctr = nm => {
    const h = g.getObjectByName(nm); if (!h) return null;
    const b = new THREE.Box3(); let n = 0;
    h.traverse(o => { if (o.isMesh && o.material === VM.glove) { b.expandByObject(o); n++; } });
    if (!n) h.traverse(o => { if (o.isMesh) { b.expandByObject(o); n++; } });
    return n ? b.getCenter(new THREE.Vector3()).toArray().map(v => +v.toFixed(4)) : null;
  };
  const box = new THREE.Box3();
  g.traverse(o => { if (!o.isMesh || (o.material && o.material.blending === THREE.AdditiveBlending)) return; for (let p = o; p; p = p.parent) if (!p.visible) return; box.expandByObject(o); });
  let r = ctr('handR'), l = ctr('handL');
  const z0 = box.min.z, z1 = box.max.z, len = z1 - z0;
  if (!r) r = [0, box.min.y + (box.max.y - box.min.y) * 0.3, z0 + len * 0.3];
  if (!l || Math.hypot(l[0] - r[0], l[1] - r[1], l[2] - r[2]) < 0.03) l = l && L < 0.4 ? l : [0, r[1] + 0.02, z0 + len * 0.62];
  return { r, l, butt: [0, (box.min.y + box.max.y) / 2 + 0.01, z0 + 0.015], top: box.max.y, len };
}
// two-bone IK: arm bone (child of torso) + elbow bone; T and pole in torso space
function srIK(arm, el, T, pole) {
  const S = arm.position, L1 = SR.L1, L2 = SR.L2;
  const d = _srA.copy(T).sub(S); let dist = d.length(); if (dist < 1e-4) return;
  d.multiplyScalar(1 / dist); dist = clamp(dist, 0.1, L1 + L2 - 0.004);
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const pp = _srB.copy(pole).addScaledVector(d, -pole.dot(d)); if (pp.lengthSq() < 1e-6) pp.set(0, -1, 0); pp.normalize();
  const E = _srC.copy(S).addScaledVector(d, L1 * cosA).addScaledVector(pp, L1 * sinA);
  const up = _srD.copy(E).sub(S).normalize();
  const f = _srE.copy(S).addScaledVector(d, dist).sub(E).normalize();
  _srY.copy(up).negate();
  _srZ.copy(f).addScaledVector(_srY, -f.dot(_srY)); if (_srZ.lengthSq() < 1e-6) _srZ.set(0, 0, 1); _srZ.normalize();
  _srX.crossVectors(_srY, _srZ);
  _srM.makeBasis(_srX, _srY, _srZ); arm.quaternion.setFromRotationMatrix(_srM);
  el.rotation.set(-Math.acos(clamp(f.dot(up), -1, 1)), 0, 0);
}
const SR_DEF = { r: [0, -0.07, 0.08], l: [0, -0.02, 0.46], butt: [0, 0, -0.28], top: 0.07, len: 0.98 };
const _srPoleR = new THREE.Vector3(0.75, -1, -0.35), _srPoleL = new THREE.Vector3(-0.35, -1, -0.15);
function srSeat(e) {
  const r = e.rig; if (!r || !r.gun || !r.elR || !r.elL || !r.torso) return;
  const vis = e.gunVis, gp = vis && vis.userData.grips || SR_DEF, a = clamp(e.aim || 0, 0, 1);
  const def = e.gunId && typeof ARM !== 'undefined' ? ARM[e.gunId] : null, pistol = !!(def ? def.cat === 'pi' : (vis && gp.len < 0.42));
  const tw = Math.abs(r.armR.position.x) / 0.27 || 1;
  // 1.2.155 moves: run = gun carried across the chest at a sprint, sw = a weapon swap (gun dips out of sight and back),
  // wall = the muzzle would go into a wall (high port), kick = the shot that just went off (solplus.js sets spd / swapT / wallK)
  const run = pistol ? 0 : clamp(((e.spd || 0) - 3.2) / 1.4, 0, 1) * (1 - a) * (e.reloadT > 0 ? 0 : 1);
  const sw = e.swapT > 0 ? Math.sin(clamp(e.swapT / 0.6, 0, 1) * Math.PI) : 0, wall = clamp(e.wallK || 0, 0, 1) * (1 - sw), kick = clamp((e.flashT || 0) / 0.06, 0, 1) * (pistol ? 1 : 0.6);
  // blade the body into the gun (support shoulder forward), more when aiming
  if (!e.srNoBlade) { const bl = 1 - 0.6 * run; r.torso.rotation.y += (pistol ? 0.04 * a : 0.07 + 0.11 * a) * bl; r.head.rotation.y -= (pistol ? 0 : 0.07 + 0.12 * a) * bl;   /* 1.2.190: was 0.16 + 0.22 a: with the base 0.18 a the upper body twisted ~37 deg off the legs */ }
  // forward / up of the body (root space) in torso space
  r.root.updateMatrixWorld(true);
  _srM.copy(r.torso.matrixWorld).invert(); _srM2.multiplyMatrices(_srM, r.root.matrixWorld);
  let pitch = pistol ? lerp(-0.85, 0.02, a) : lerp(-0.46, 0.0, a) + (e.reloadT > 0 ? 0.25 : 0);
  pitch = lerp(lerp(lerp(pitch, 0.3, run), 1.0, wall), -1.15, sw) + kick * 0.09;
  const yawIn = pistol ? 0 : lerp(lerp(0.12, 0.05, a), 0.95, run);   // muzzle a little across the body (right across it at a run)
  const F = _srF.set(-Math.sin(yawIn) * Math.cos(pitch), Math.sin(pitch), Math.cos(yawIn) * Math.cos(pitch)).transformDirection(_srM2);
  const U0 = _srU.set(0, 1, 0).transformDirection(_srM2);
  const Sd = _srS.crossVectors(U0, F).normalize(), U = _srA.crossVectors(F, Sd).normalize();
  _srM.makeBasis(Sd, U, F); r.gun.quaternion.setFromRotationMatrix(_srM);
  if (e.gunCant) r.gun.rotateZ(e.gunCant);
  r.gun.updateMatrix();
  const vp = vis ? vis.position : _srB.set(0, 0, 0);
  // anchor: stock in the shoulder pocket, or the pistol grip out in front of the eyes
  if (pistol) {
    const anc = _srC.set(lerp(0.1, 0.07, a) * tw, lerp(0.22, 0.6, a) - 0.12 * sw, lerp(lerp(0.3, 0.5, a), 0.22, wall) - 0.03 * kick);
    const gR = _srD.fromArray(gp.r).add(vp).applyQuaternion(r.gun.quaternion);
    r.gun.position.copy(anc).sub(gR);
  } else {
    const anc = _srC.set(lerp(lerp(0.15, 0.14, a) * tw, 0.04 * tw, run), lerp(lerp(0.44, 0.56, a), 0.4, run) - 0.14 * sw, lerp(lerp(0.17, 0.15, a), 0.24, run) - 0.05 * wall - 0.035 * kick);
    const bt = _srD.fromArray(gp.butt).add(vp).applyQuaternion(r.gun.quaternion);
    r.gun.position.copy(anc).sub(bt);
  }
  r.gun.updateMatrix();
  const hR = _srE.fromArray(gp.r).add(vp).applyMatrix4(r.gun.matrix);
  const tR = SR.tR.copy(hR);
  const tL = SR.tL.fromArray(gp.l).add(vp).applyMatrix4(r.gun.matrix);
  if (e.reloadT > 0 && e.reloadDur) {   // support hand to the magazine and back
    const p = clamp(1 - e.reloadT / e.reloadDur, 0, 1), k = Math.sin(p * Math.PI);
    const mag = SR.mag.set(0, -0.16, 0.12).applyQuaternion(r.gun.quaternion).add(hR);
    tL.lerp(mag, k);
  }
  // the support hand slides back along the handguard until the arm reaches it (never closer than 14 cm to the grip)
  const reach = (SR.L1 + SR.L2) * 0.97, sL = r.armL.position;
  if (tL.distanceTo(sL) > reach) {
    const gL0 = SR.gL0.copy(tL); let lo = 0, hi = 1;
    const span = gL0.distanceTo(tR), tMax = span > 0.15 ? 1 - 0.14 / span : 0;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; tL.copy(gL0).lerp(tR, m * tMax); if (tL.distanceTo(sL) > reach) lo = m; else hi = m; }
    tL.copy(gL0).lerp(tR, hi * tMax);
  }
  srIK(r.armR, r.elR, tR, _srPoleR);
  srIK(r.armL, r.elL, tL, _srPoleL);
  // cheek on the stock while aiming
  if (!pistol) { r.head.rotation.x += 0.16 * a; r.head.rotation.z = -0.14 * a; } else r.head.rotation.z = 0;
}
const _srSeat0 = seatGun;
seatGun = function (e) { if (!SR.on) return _srSeat0(e); try { srSeat(e); } catch (err) { _srSeat0(e); } };
/* ---------- BODY: srDress runs on each soldier template just before it is skinned */
const SR_SKIN = { rifleman: 0xc79a78, scout: 0xb98a68, heavy: 0xa97c5c };
function srLathe(prof, seg, sx, sz) {   // prof: [[y, r], ...] bottom to top
  const g = new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r, y)), seg || 14);
  if (sx || sz) g.scale(sx || 1, 1, sz || 1);
  return g;
}
function srFist(sx, k) {   // gloved fist round the end of the forearm (forearm local, hand at y -0.3)
  const v = CELL, out = [], G = v.glove;
  out.push(Pt(Cy(0.039 * k, 0.041 * k, 0.05, 12), G, 0, -0.245, 0));                       // cuff
  out.push(Pt(Sp(1, 12, 9), G, 0, -0.295, 0.004, 0, 0, 0, 0.037 * k, 0.05 * k, 0.026 * k)); // palm + back of the hand
  for (let f = 0; f < 4; f++) {                                                          // four curled fingers
    const fx = (-0.024 + f * 0.016) * k, len = [0.03, 0.033, 0.031, 0.026][f] * k;
    out.push(Pt(Cy(0.0085 * k, 0.009 * k, len, 6), G, fx, -0.338 * k, 0.012, Math.PI / 2 - 0.35, 0, 0));
    out.push(Pt(Cy(0.008 * k, 0.0085 * k, len * 0.85, 6), G, fx, -0.333 * k, 0.034 * k, 0.45, 0, 0));
    out.push(Pt(Sp(0.0095 * k, 6, 5), G, fx, -0.343 * k, 0.0));                             // knuckle
  }
  out.push(Pt(Cy(0.0095 * k, 0.011 * k, 0.045 * k, 6), G, -sx * 0.03 * k, -0.3, 0.026, 0.9, 0, sx * 0.5));   // thumb over the fingers
  out.push(Pt(Bx(0.05 * k, 0.012, 0.03 * k), v.vest, 0, -0.268, -0.02 * k));                 // knuckle guard strap
  return out;
}
function srDress(root, key) {
  const v = CELL, mat = SOLD.mats[key], heavy = key === 'heavy', scout = key === 'scout', k = heavy ? 1.08 : scout ? 0.96 : 1;
  const swap = (bone, name, parts) => {
    const b = root.getObjectByName(bone); if (!b) return;
    let grp = b.children.find(c => !c.isBone && c.name === name && !(c.userData && c.userData.hitbox));
    if (grp) { for (const m of grp.children.slice()) if (m.isMesh) grp.remove(m); } else { grp = new THREE.Group(); grp.name = name; b.add(grp); }
    grp.add(seg1(parts, null, mat).children[0]);
  };
  const add = (bone, name, parts) => { const b = root.getObjectByName(bone); if (!b) return; const g = seg1(parts, name, mat); b.add(g); };
  for (const side of ['L', 'R']) {
    const sx = side === 'R' ? 1 : -1;
    // upper arm: deltoid, biceps, a seam and a flag patch on the outside
    swap('arm' + side, 'upper', [
      Pt(srLathe([[-0.3, 0.046 * k], [-0.26, 0.05 * k], [-0.19, 0.056 * k], [-0.12, 0.06 * k], [-0.05, 0.064 * k], [-0.01, 0.063 * k], [0.03, 0.05 * k], [0.055, 0.02 * k], [0.06, 0.001]], 16, 1, 1.08), v.cloth, 0, 0, 0),
      Pt(Cy(0.058 * k, 0.058 * k, 0.012, 16), v.cloth, 0, -0.2, 0),
      Pt(Bx(0.012, 0.055, 0.05), v.vest, sx * 0.062 * k, -0.085, 0, 0, 0, sx * 0.08),
      Pt(Bx(0.008, 0.016, 0.034), v.goggle, sx * 0.066 * k, -0.1, 0, 0, 0, sx * 0.08),
    ]);
    // forearm, elbow pad, glove
    const fore = [
      Pt(srLathe([[-0.24, 0.037 * k], [-0.2, 0.04 * k], [-0.13, 0.046 * k], [-0.06, 0.05 * k], [-0.01, 0.049 * k], [0.03, 0.04 * k], [0.05, 0.02 * k]], 16, 1.08, 0.94), v.cloth, 0, 0, 0),
      Pt(Sp(0.05 * k, 12, 10), v.cloth, 0, 0, 0),
      Pt(Sp(1, 10, 8), v.vest, 0, -0.005, -0.03, 0, 0, 0, 0.052 * k, 0.05, 0.03),
      Pt(Cy(0.051 * k, 0.051 * k, 0.014, 12), v.goggle, 0, -0.05, 0),
      ...srFist(sx, k),
    ];
    if (side === 'L') fore.push(Pt(Cy(0.042 * k, 0.042 * k, 0.018, 12), v.goggle, 0, -0.222, 0), Pt(Bx(0.024, 0.008, 0.022), v.helm, 0, -0.222, 0.042 * k));   // wristwatch
    swap('elbow' + side, 'fore', fore);
    // thigh: muscle, cargo pocket, knee seam; holster on the right
    const thigh = [
      Pt(srLathe([[-0.47, 0.058 * k], [-0.4, 0.063 * k], [-0.3, 0.071 * k], [-0.18, 0.08 * k], [-0.08, 0.087 * k], [-0.01, 0.086 * k], [0.02, 0.07 * k]], 16, 1, 1.06), v.cloth, 0, 0, 0),
      Pt(Bx(0.03, 0.12, 0.1), v.cloth, sx * 0.08 * k, -0.23, 0.005), Pt(Bx(0.034, 0.024, 0.105), v.vest, sx * 0.082 * k, -0.168, 0.005),
      Pt(Cy(0.088 * k, 0.088 * k, 0.03, 16), v.vest, 0, -0.035, 0, 0, 0, 0),
    ];
    if (side === 'R' && !scout) thigh.push(Pt(Bx(0.045, 0.17, 0.085), v.goggle, 0.09 * k, -0.15, -0.01), Pt(Bx(0.05, 0.035, 0.09), v.pack, 0.09 * k, -0.075, -0.01), Pt(Cy(0.082 * k, 0.082 * k, 0.025, 16), v.goggle, 0, -0.2, 0));
    swap('leg' + side, 'thigh', thigh);
    // shin with a calf, knee pad, bloused trousers, boot with sole, heel, toe cap and laces
    const laces = []; for (let i = 0; i < 4; i++) laces.push(Pt(Bx(0.045, 0.006, 0.008), v.vest, 0, -0.395 - i * 0.018, 0.066 + i * 0.012, -0.5));
    swap('knee' + side, 'shin', [
      Pt(srLathe([[-0.31, 0.047 * k], [-0.24, 0.05 * k], [-0.16, 0.058 * k], [-0.09, 0.063 * k], [-0.03, 0.059 * k], [0.01, 0.057 * k], [0.04, 0.045 * k]], 16, 1, 1.1), v.cloth, 0, 0, -0.006),
      Pt(Sp(1, 12, 9), v.vest, 0, -0.025, 0.05, 0, 0, 0, 0.058 * k, 0.07, 0.035), Pt(Cy(0.06 * k, 0.06 * k, 0.016, 14), v.goggle, 0, -0.07, 0),
      Pt(srLathe([[-0.33, 0.06 * k], [-0.3, 0.064 * k], [-0.28, 0.058 * k]], 16), v.cloth, 0, 0, 0),
      Pt(srLathe([[-0.47, 0.058 * k], [-0.41, 0.057 * k], [-0.34, 0.055 * k], [-0.31, 0.052 * k]], 16, 1, 1.08), v.boot, 0, 0, 0),
      Pt(Sp(1, 14, 10, 0, TAU, 0, Math.PI * 0.55), v.boot, 0, -0.48, 0.045, 0, 0, 0, 0.054 * k, 0.07, 0.13),
      Pt(Bx(0.104 * k, 0.024, 0.255), v.goggle, 0, -0.493, 0.045), Pt(Bx(0.098 * k, 0.03, 0.07), v.goggle, 0, -0.485, -0.045),
      Pt(Sp(1, 10, 6, 0, TAU, 0, HALF), v.goggle, 0, -0.475, 0.13, 0, 0, 0, 0.05 * k, 0.035, 0.05),
      ...laces,
    ]);
  }
  // head: brow, nose, cheekbones, jaw, chin, ears (skin, skinned); helmet rails + NVG mount
  const hp = [
    Pt(Bx(0.084, 0.013, 0.02), v.skin, 0, 0.006, 0.106),
    Pt(Bx(0.018, 0.04, 0.024), v.skin, 0, -0.03, 0.114, -0.3), Pt(Sp(1, 8, 6), v.skin, 0, -0.052, 0.124, 0, 0, 0, 0.015, 0.012, 0.014),
    Pt(Sp(1, 8, 6), v.skin, -0.01, -0.055, 0.118, 0, 0, 0, 0.009, 0.008, 0.009), Pt(Sp(1, 8, 6), v.skin, 0.01, -0.055, 0.118, 0, 0, 0, 0.009, 0.008, 0.009),
    Pt(Sp(1, 8, 6), v.skin, 0, -0.106, 0.092, 0, 0, 0, 0.026, 0.017, 0.016),
    Pt(Sp(1, 8, 6), v.skin, -0.11, -0.03, 0.0, 0, 0, 0, 0.01, 0.024, 0.017), Pt(Sp(1, 8, 6), v.skin, 0.11, -0.03, 0.0, 0, 0, 0, 0.01, 0.024, 0.017),
  ];
  if (!scout) hp.push(Pt(Bx(0.01, 0.018, 0.1), v.goggle, -0.151, 0.06, 0.0), Pt(Bx(0.01, 0.018, 0.1), v.goggle, 0.151, 0.06, 0.0),
    Pt(Bx(0.034, 0.028, 0.014), v.goggle, 0, 0.105, 0.15, -0.5), Pt(Cy(0.153, 0.153, 0.016, 24), v.goggle, 0, 0.05, 0));
  add('head', 'srHead', hp);
  // torso: collar, radio + antenna, a dump pouch and a grenade on the vest
  add('torso', 'srBody', [
    Pt(Cy(0.072, 0.082, 0.04, 16), v.cloth, 0, 0.6, 0), Pt(Bx(0.05, 0.09, 0.04), v.pack, -0.14 * k, 0.4, 0.17), Pt(Cy(0.004, 0.004, 0.24, 5), v.goggle, -0.12, 0.66, -0.22),
    Pt(Bx(0.06, 0.08, 0.05), v.pack, 0.2 * k, 0.12, -0.08), Pt(Sp(0.028, 8, 6), v.helm, -0.2 * k, 0.16, 0.09), Pt(Cy(0.008, 0.008, 0.03, 6), v.goggle, -0.2 * k, 0.19, 0.09),
  ]);
  // the face's own colours (eyes, iris, lips, brows, stubble): a small vertex-coloured mesh on the head bone
  const head = root.getObjectByName('head');
  if (head) {
    const L = h => new THREE.Color(h).convertSRGBToLinear(), skin = L(SR_SKIN[key] || 0xc79a78), dark = skin.clone().multiplyScalar(0.45), lip = skin.clone().lerp(L(0x7a3e3a), 0.5);
    const parts = [], P = (g, col, x, y, z, rx, ry, rz, a, b, c) => parts.push({ g, col, m: mat4(x, y, z, rx || 0, ry || 0, rz || 0, a || 1, b === undefined ? (a || 1) : b, c === undefined ? (a || 1) : c) });
    for (const s of [-1, 1]) {
      P(Sp(1, 10, 8), L(0xcfc8bb), s * 0.033, -0.012, 0.101, 0, 0, 0, 0.0135, 0.0085, 0.008);
      P(Sp(1, 8, 6), L(0x2e2216), s * 0.033, -0.012, 0.108, 0, 0, 0, 0.006, 0.006, 0.003);
      P(Bx(0.036, 0.007, 0.012), L(0x241b13), s * 0.033, 0.0045, 0.117, 0, 0, -s * 0.12);
      P(Bx(0.03, 0.006, 0.01), skin.clone().multiplyScalar(0.7), s * 0.033, -0.003, 0.107, 0.3);
    }
    P(Bx(0.034, 0.006, 0.01), lip, 0, -0.078, 0.112); P(Bx(0.028, 0.006, 0.01), lip.clone().multiplyScalar(0.8), 0, -0.085, 0.11);
    if (!heavy) P(new THREE.SphereGeometry(1, 18, 8, Math.PI / 2 - 1.1, 2.2, 2.0, 0.85), dark, 0, 0.0, 0.009, 0, 0, 0, 0.1145, 0.122, 0.12);
    const pos = [], nor = [], col = [], idx = []; let base = 0;
    for (const p of parts) {
      const g = p.g.clone(); g.applyMatrix4(p.m); const pa = g.attributes.position.array, na = g.attributes.normal.array;
      for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) col.push(p.col.r, p.col.g, p.col.b);
      const ia = g.index.array; for (let i = 0; i < ia.length; i++) idx.push(ia[i] + base); base += pa.length / 3;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    SR.faceMat = SR.faceMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
    const face = new THREE.Mesh(geo, SR.faceMat); face.name = 'srFace'; face.castShadow = false; head.add(face);
  }
}
const _srSkinify = skinify;
skinify = function (root, key) { if (SR.on) try { srDress(root, key); } catch (e) { reportError(e); } return _srSkinify.apply(this, arguments); };
window.SOL_API = { anim: (e, dt, sp) => animEnemy(e, dt, sp), seat: e => seatGun(e), clone: k => cloneSoldier(k), enemies: () => enemies, scene: () => scene, renderer: () => renderer, make: (t, x, z) => makeEnemy(t, x, z), gunVis: (e, d, a, c) => botGunVisual(e, d, a, c), ARM: () => ARM, SR };
