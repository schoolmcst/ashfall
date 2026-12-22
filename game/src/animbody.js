/* ================================================================== animbody: what soldiers do with their bodies (1.2.221)
   Poses on top of the normal animation, all absolute (animEnemy sets every bone again next frame) and skipped with it (e._anSk):
   kneeling with both hands at work (bots planting, defusing, reviving), sitting at the wheel of the cart / on the bike, climbing a
   ledge, crawling while downed, floating in, eating a heal, tucked legs in the air, swimming. e.abK[name] = how far in (0..1).
   window.AB_OFF turns it off, AB_FORCE = name forces one pose on every bot (pictures). */
const AB = { on: !window.AB_OFF && typeof HQS !== 'undefined', err: null };
const _abM = new THREE.Matrix4(), _abT = new THREE.Vector3(), _abP = new THREE.Vector3(), _abQ1 = new THREE.Quaternion(), _abQ2 = new THREE.Quaternion(), _abQ3 = new THREE.Quaternion(), _abF = new THREE.Vector3(), _abU = new THREE.Vector3(), _abS = new THREE.Vector3(), _abB = new THREE.Matrix4();
const abOk = e => AB.on && e && e.group && e.rig && e.rig.hq && HQS.ready && !e._anSk;
// a wrist to a spot in the soldier's own space (x left, y up, z forward), blended by k. s = -1: the trigger side
function abHand(e, s, x, y, z, k, px, py, pz) {
  if (k <= 0.001) return; const r = e.rig, arm = s < 0 ? r.armL : r.armR, el = s < 0 ? r.elL : r.elR, h = s < 0 ? r.handL : r.handR;
  _abQ1.copy(arm.quaternion); _abQ2.copy(el.quaternion); _abQ3.copy(h.quaternion);
  _abT.set(x, y, z).applyMatrix4(_abM); _abP.set(px === undefined ? s * 0.6 : px, py === undefined ? -1 : py, pz === undefined ? -0.3 : pz);
  arm.quaternion.set(0, 0, 0, 1); el.quaternion.set(0, 0, 0, 1); hqsIK(arm, el, _abT, _abP); h.quaternion.set(0, 0, 0, 1);
  if (k < 1) { arm.quaternion.copy(_abQ1.slerp(arm.quaternion, k)); el.quaternion.copy(_abQ2.slerp(el.quaternion, k)); h.quaternion.copy(_abQ3.slerp(h.quaternion, k)); }
}
const abSpace = e => { const r = e.rig; r.root.updateMatrixWorld(true); _abM.copy(r.torso.matrixWorld).invert().multiply(r.root.matrixWorld); };   // the soldier's own space -> chest space
function abLeg(r, side, hip, out, knee, foot, k) { const l = side < 0 ? r.legL : r.legR, n = side < 0 ? r.knL : r.knR, f = side < 0 ? r.footL : r.footR; l.rotation.x = lerp(l.rotation.x, hip, k); l.rotation.z = lerp(0, -side * out, k); n.rotation.x = lerp(n.rotation.x, knee, k); if (foot !== null) f.rotation.x = lerp(f.rotation.x, foot, k); }
// the gun hangs across the back, muzzle down
function abSling(e, k) {
  const r = e.rig; if (!r.gun || k < 0.5) return; const z = hqsBack(r.hq);
  _abF.set(0.42, -0.9, 0).normalize(); _abU.set(0, 0, -1); _abS.crossVectors(_abU, _abF).normalize(); r.gun.quaternion.setFromRotationMatrix(_abB.makeBasis(_abS, _abU, _abF)); r.gun.position.set(-0.08, 0.42, z - 0.055);
}
function abK(e, n, want, dt, sp) { const K = e.abK || (e.abK = {}); const v = K[n] || 0; return K[n] = clamp(v + clamp((want ? 1 : 0) - v, -dt * (sp || 4), dt * (sp || 4)), 0, 1); }
const abE = x => x * x * (3 - 2 * x);
function abKneel(e, k0, d) {   // one knee down, both hands busy low in front
  const r = e.rig, k = abE(k0), q = NOW * 5 + (e.phase0 || 0); r.hips.position.y = lerp(r.hips.position.y, 0.53, k); r.hips.position.z = 0;
  r.torso.rotation.set(lerp(r.torso.rotation.x, 0.55, k), lerp(r.torso.rotation.y, 0, k), 0); r.head.rotation.set(lerp(r.head.rotation.x, 0.22, k), lerp(r.head.rotation.y, 0, k), 0);
  abLeg(r, 1, -1.5, 0.12, 1.62, 0.0, k); abLeg(r, -1, 0.12, 0.05, 1.68, 0.6, k); abSpace(e);
  abHand(e, -1, -0.1 + Math.sin(q) * 0.035, 0.36 + Math.max(0, Math.sin(q * 1.3)) * 0.05, d, k); abHand(e, 1, 0.1 + Math.cos(q * 0.8) * 0.03, 0.36 + Math.max(0, Math.cos(q * 1.1)) * 0.04, d - 0.02, k); abSling(e, k);
}
function abDrive(e, v, dt) {   // sitting in the vehicle, hands on the wheel or the bars
  const r = e.rig, cart = v.type === 'cart', g = e.group, st = clamp(v.steer || 0, -1, 1);
  g.position.set(v.x, v.y, v.z); g.rotation.set(-v.pitch, v.yaw + Math.PI, -v.lean); e.abV = 1;
  try { animEnemy(e, dt, 0); } catch (er) {} if (!abOk(e)) return;
  r.hips.position.y = cart ? 1.0 : 1.08; r.hips.position.z = cart ? -0.3 : -0.22; r.torso.rotation.set(cart ? 0.02 : 0.42, 0, 0); r.head.rotation.set(cart ? 0 : -0.35, -st * 0.25, 0);
  if (cart) { abLeg(r, 1, -1.38, 0.08, 1.15, 0.1, 1); abLeg(r, -1, -1.4, 0.06, 1.0, 0.25, 1); } else { abLeg(r, 1, -1.05, 0.26, 1.35, -0.1, 1); abLeg(r, -1, -1.05, 0.26, 1.35, -0.1, 1); }
  abSpace(e);
  if (cart) { const a = -st * 0.6; for (const s of [-1, 1]) { const q = a + (s < 0 ? 0.2 : Math.PI - 0.2), x = Math.cos(q) * 0.17, y = Math.sin(q) * 0.17; abHand(e, s, -x, 1.36 + y * 0.54, 0.6 + y * 0.84 - 0.06, 1, s * 0.8, -0.8, -0.2); } }   // (the soldier faces the other way round than the model)
  else for (const s of [-1, 1]) abHand(e, s, s * 0.31, 1.18, 0.6, 1, s * 1, 0.1, -0.2);
  abSling(e, 1);
}
function abClimb(e, dt) {   // hands on the edge, pull up, one knee over
  const c = e.climb, r = e.rig; try { animEnemy(e, dt, 0); } catch (er) {} if (!abOk(e) || !c) return; const k = clamp(c.t / c.dur, 0, 1), up = abE(clamp(k / 0.65, 0, 1)), g = e.group.position, ledge = c.y1 - g.y + 0.04, o = 1 - abE(clamp((k - 0.8) / 0.2, 0, 1)), n = abE(clamp(k / 0.12, 0, 1)) * o;
  const fz = clamp(Math.hypot(c.x1 - g.x, c.z1 - g.z) * 0.75, 0.12, 0.5); r.torso.rotation.set(lerp(r.torso.rotation.x, 0.1 + 0.55 * up, n), 0, 0); r.head.rotation.x = lerp(r.head.rotation.x, -0.35 + 0.2 * up, n); const m = Math.sin(k * 9);
  abLeg(r, 1, -1.5 * up, 0.1, 1.6 * up, null, n); abLeg(r, -1, -0.5 - 0.4 * m, 0.05, 0.9 + 0.3 * m, null, n); abSpace(e); for (const s of [-1, 1]) abHand(e, s, s * 0.24, clamp(ledge, 0.05, 1.95), fz, n, s, -0.3, -0.5); abSling(e, n);
}
function abCrawl(e, dt, mv) {   // downed: face down and dragging along with the arms, or lying on the back when still
  const r = e.rig, g = e.group; try { animEnemy(e, dt, 0); } catch (er) {} if (!abOk(e)) return; if (r.flash) r.flash.visible = false;
  const lift = e.revLift !== undefined, k = abE(abK(e, 'cr', mv && !lift, dt, 3)); e.abPh = (e.abPh || 0) + dt * 4.2 * (mv ? 1 : 0); const q = e.abPh, a = Math.sin(q), b = Math.cos(q);
  if (!lift) { g.rotation.x = k > 0.5 ? 1.36 : -1.25; if ((k > 0.5) !== !!e.abFd) { e.abFd = k > 0.5; if (!mv) g.rotation.y += Math.PI; } }   // rolls over
  r.hips.position.set(0, 0.98, 0); r.torso.rotation.set(0, 0, 0);
  if (e.abFd && !lift) { r.torso.rotation.set(-0.22, 0, a * 0.12); r.head.rotation.set(-0.75, 0, a * 0.1); abLeg(r, 1, -0.15 - 0.45 * Math.max(0, a), 0.25, 0.25 + 0.8 * Math.max(0, a), 0.5, 1); abLeg(r, -1, -0.05, 0.12, 0.12, 0.6, 1); abSpace(e); abHand(e, -1, -0.2, 1.72 + 0.16 * a, 0.17 + 0.05 * Math.max(0, b), 1, -1, 0, 0.1); abHand(e, 1, 0.2, 1.72 - 0.16 * a, 0.17 + 0.05 * Math.max(0, -b), 1, 1, 0, 0.1); }
  else { const br = Math.sin(NOW * 2.4) * 0.015; r.torso.rotation.set(0.1 + br, 0, 0); r.head.rotation.set(0.25, Math.sin(NOW * 0.9 + (e.phase0 || 0)) * 0.25, 0); abLeg(r, 1, -0.75, 0.12, 1.25, 0.3, 1); abLeg(r, -1, -0.12, 0.16, 0.2, 0.4, 1); abSpace(e); abHand(e, 1, 0.02, 1.2 + br, 0.24, 1, 1, -0.4, 0.2); abHand(e, -1, -0.42, 1.02, 0.04, 1, -1, -0.2, -0.4); }
  if (r.gun) { r.gun.position.set(0.02, 0.1, hqsBack(r.hq) - 0.02); abSling(e, e.abFd ? 1 : 0); if (!e.abFd) { _abF.set(0, 1, 0); _abU.set(1, 0, 0); _abS.crossVectors(_abU, _abF); r.gun.quaternion.setFromRotationMatrix(_abB.makeBasis(_abS, _abU, _abF)); r.gun.position.set(-0.42, 0.0, -0.02); } }   // (on the back: it lies beside them)
}
function abFloat(e, dt) {   // arms out like wings, legs trailing
  const F = e.brFloat, r = e.rig; if (!F || F.wait) return; try { animEnemy(e, dt, 0); } catch (er) {} if (!abOk(e)) return; const s = Math.sin(NOW * 2 + (e.phase0 || 0)) * 0.05, agl = e.group.position.y - groundAt(e.group.position.x, e.group.position.z, e.group.position.y), d = clamp((agl - 5) / 9, 0, 1);
  r.torso.rotation.set(0.55 * d + 0.05, 0, 0); r.head.rotation.set(-0.4 * d, 0, 0); abLeg(r, 1, 0.25 * d - 0.25 * (1 - d), 0.18, 0.5, 0.5, 1); abLeg(r, -1, 0.4 * d - 0.35 * (1 - d), 0.18, 0.35 + s, 0.5, 1); abSpace(e); for (const q of [-1, 1]) abHand(e, q, q * 0.68, 1.36 + 0.12 * (1 - d) + q * s, 0.12 + 0.2 * d, 1, q * 0.2, -1, -0.6); abSling(e, 1);
}
const abBusy = e => { const f = window.AB_FORCE; if (f) return f; if (e.entry && M && e.team !== undefined) { if (M.mode === 'snd' && e.act > 0.05 && !e.tgt) return 'kneel'; if (e.abRevT && NOW - e.abRevT < 0.6) return 'kneel'; if (e.healT > 0 && !e.tgt && M.br) return 'heal'; } return ''; };
if (AB.on) {
  const _an = animEnemy; animEnemy = function (e, dt) {
    const r = _an.apply(this, arguments); if (!abOk(e) || e.utW || e.abIn) return r;
    try {
      if (e.net && VH.list.length) { const v = VH.list.find(q => q.driver && q.driver.bot === e); if (v) { e.abIn = 1; abDrive(e, v, dt); e.abIn = 0; return r; } }
      if (e.abV && !e.veh) { e.abV = 0; e.group.rotation.x = e.group.rotation.z = 0; }
      const R = e.rig, b = abBusy(e), kn = abK(e, 'kn', b === 'kneel', dt), he = abK(e, 'he', b === 'heal', dt); R.legL.rotation.z = R.legR.rotation.z = 0;
      const p = e.group.position, vy = e.abY === undefined || dt <= 0 ? 0 : (p.y - e.abY) / dt; e.abY = p.y; const sea = M && M.br && TERR.on && typeof BRI_SEA !== 'undefined' && TH(p.x, p.z) < BRI_SEA - 0.25 && p.y < BRI_SEA + 0.15;
      const air = abK(e, 'air', b === 'air' || (Math.abs(vy) > 3.2 && Math.abs(vy) < 30 && !e.climb && !sea && e.lod !== 2), dt, 7), sw = abK(e, 'sw', b === 'swim' || sea, dt, 3);
      if (air > 0.01 && kn < 0.01) { const k = abE(air); abLeg(R, 1, -0.75, 0.05, 1.15, 0.4, k); abLeg(R, -1, -0.15, 0.05, 0.7, 0.5, k); R.torso.rotation.x += 0.12 * k; }
      if (sw > 0.01) { const k = abE(sw), q = NOW * 3.4 + (e.phase0 || 0), o = 0.5 - 0.5 * Math.cos(q), f = 0.5 + 0.5 * Math.sin(q + 0.6), kick = Math.sin(q * 2.2); R.torso.rotation.set(lerp(R.torso.rotation.x, 0.75, k), 0, 0); R.head.rotation.set(-0.6 * k, 0, 0); abLeg(R, 1, 0.45 + 0.3 * kick, 0.08, 0.35, 0.6, k); abLeg(R, -1, 0.45 - 0.3 * kick, 0.08, 0.35, 0.6, k); abSpace(e); for (const s of [-1, 1]) abHand(e, s, s * (0.12 + 0.4 * o), 1.2 - 0.08 * o, 0.45 + 0.3 * f, k, s, 0, -0.2); abSling(e, k); }
      else if (kn > 0.01) abKneel(e, kn, 0.42);
      else if (he > 0.01) { const k = abE(he), m = 0.5 + 0.5 * Math.sin(NOW * 3); abSpace(e); abHand(e, 1, 0.06, lerp(1.32, 1.6, m), lerp(0.32, 0.17, m), k, 1, -0.6, -0.1); R.head.rotation.x += 0.1 * k * (1 - m); }
    } catch (er) { if (!AB.err) { AB.err = String(er && er.stack || er); reportError(er); } }
    return r;
  };
  const _vb = vhBotDrive; vhBotDrive = function (e, dt) { const r = _vb.apply(this, arguments); try { if (r && e.veh && e.rig && e.rig.hq) { e.abIn = 1; abDrive(e, e.veh, dt); e.abIn = 0; } } catch (er) { e.abIn = 0; } return r; };
  const _vx = vhBotExit; vhBotExit = function (e) { try { if (e && e.abV) { e.abV = 0; e.group.rotation.x = e.group.rotation.z = 0; e.rig.hips.position.z = 0; } } catch (er) {} return _vx.apply(this, arguments); };
  const _mc = mvBotClimb; mvBotClimb = function (e, dt) { const r = _mc.apply(this, arguments); try { if (r && e.climb && e.rig && e.rig.hq) { e.abIn = 1; abClimb(e, dt); e.abIn = 0; } } catch (er) { e.abIn = 0; } return r; };
  const _sd = sqBotDowned; sqBotDowned = function (e, dt) { const p = e.group.position, x = p.x, z = p.z, r = _sd.apply(this, arguments); try { if (r && !e.carried && e.rig && e.rig.hq) { e.abIn = 1; abCrawl(e, dt, Math.hypot(p.x - x, p.z - z) > dt * 0.2); e.abIn = 0; } } catch (er) { e.abIn = 0; } return r; };
  const _su = sqBotUp; sqBotUp = function (e) { e.abFd = false; if (e.abK) e.abK.cr = 0; return _su.apply(this, arguments); };
  const _bf = brfBot; brfBot = function (e, dt) { const r = _bf.apply(this, arguments); try { if (r && e.brFloat && e.rig && e.rig.hq) { e.abIn = 1; abFloat(e, dt); e.abIn = 0; } } catch (er) { e.abIn = 0; } return r; };
  const _sg = sqBotGoal; sqBotGoal = function (e) {   // close enough to pick someone up: kneel beside them
    const r = _sg.apply(this, arguments);
    try { if (r) { const g = e.group.position; let t = null; if (e.team === M.myTeam && G.downed && Math.hypot(P.x - g.x, P.z - g.z) < 1.7) t = P; for (const o of enemies) if (!t && o !== e && o.downed && o.team === e.team && Math.hypot(o.group.position.x - g.x, o.group.position.z - g.z) < 1.7) t = o.group.position; if (t) e.abRevT = NOW; } } catch (er) {}
    return r;
  };
}
window.AB_GET = () => AB;
