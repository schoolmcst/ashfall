/* ================================================================== anim221: moving parts and hands (1.2.221)
   GUNS: parts split off in Blender (hq/hqlib.py MOVERS): u.bcg = bolt / carrier that goes back and forth with every shot, u.ch = charging
   handle (only moves when a hand racks it), u.ham / u.ham2 = hammers, u.bolt = the AWM and Remington bolts. A2_G holds each gun's travel.
   A hand goes to the handle on an empty reload and to the bolt after each shot; shells, rounds, a speedloader and the rocket are carried
   in the hand; the old gun goes down before the new one comes up; the fire-mode switch turns the wrist.
   ACTIONS: two arms (A2.L / A2.R) and small props on the gun camera: armor plate, heals, scorestreak tablet, field upgrade, bomb keypad,
   repairs, grabbing, ladder, swimming, zipline, floating in, crawling, driving (hands on the wheel in the world), HORDE building.
   window.A2_GET for tests, A2_OFF turns it all off, A2_FORCE = {k, t, d} holds one action for pictures. */
const A2 = { on: !window.A2_OFF, low: 0, sw: null, act: null, bits: [], crates: [], ph: 0, k: 0, cur: '', err: null, vm: 0 };
// side: which hand works the handle. trav: how far the bolt / handle goes. lock: stays back when empty. at: hand spot when the part is hard to measure
const A2_G = {
  marc: { side: 'L', ch: 0.07 }, striker: { side: 'L', ch: 0.07 }, gale: { side: 'L', ch: 0.07 }, sentinel: { side: 'L', ch: 0.075 },
  kv47: { side: 'R', trav: 0.078 }, hailstorm: { side: 'R', trav: 0.078 }, spectre: { side: 'R', trav: 0.06 }, arbiter: { side: 'R', trav: 0.06 },
  viper: { side: 'L', ch: 0.105, trav: 0.045 }, whisper: { side: 'L', ch: 0.105, trav: 0.045 }, talon: { side: 'L', ch: 0.1, trav: 0.032 }, vanguard: { side: 'L', trav: 0.075 },
  wasp: { side: 'L', trav: -0.08, up: 1 }, kestrel: { side: 'L', ch: 0.05 }, bulwark: { side: 'L', ch: 0.07 }, hornet: { side: 'L', ch: 0.05 }, anvil: { side: 'R', ch: 0.09 }, titan: { side: 'R', ch: 0.09 },
  warden: { side: 'R', trav: 0.075, lock: 1 }, rampart: { side: 'R', trav: 0.052, lock: 1 }, mauler: { side: 'L', ch: 0.09 }, breacher: { pump: 0.065 }, longhorn: { lever: 0.052, load: 'tube', port: [0.012, -0.012, -0.03], n: 5 },
  wraith: { knob: [0.045, -0.012, 0.006], rounds: 4, port: [0.004, 0.034, -0.062] }, hawkeye: { knob: [0.068, -0.013, 0.015] },
  magnum: { load: 'speed', port: [-0.036, -0.002, -0.02] }, coach: { load: 'shells2', port: [0, 0.026, -0.05] }, thumper: { load: 'gren', port: [0.0, 0.02, 0.05], n: 3 }, hellfire: { load: 'rocket' },
};
const a2E = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, a2B = (a, b, c, d, x) => a2E((x - a) / (b - a)) * (1 - a2E((x - c) / (d - c)));
const _a2v = new THREE.Vector3(), _a2w = new THREE.Vector3(), _a2x = new THREE.Vector3();
const _a2q = new THREE.Quaternion(), _a2X = new THREE.Vector3(1, 0, 0);
const A2_M = {};
const a2Mat = (c, o) => { const k = c + JSON.stringify(o || 0); if (A2_M[k]) return A2_M[k]; const q = Object.assign({ roughness: 0.6, metalness: 0 }, o || {}); if (q.emissive !== undefined) q.emissive = new THREE.Color(q.emissive); return A2_M[k] = new THREE.MeshStandardMaterial(Object.assign(q, { color: new THREE.Color(c).convertSRGBToLinear() })); };
const a2Add = (g, geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m; };
const a2Cy = (r0, r1, h, n) => new THREE.CylinderGeometry(r0, r1, h, n || 14);
/* ---------- ammunition: every round points forward (-z), its middle at 0 */
function a2Round(kind) {
  const c = A2_M['r_' + kind]; if (c) return c.clone();
  const g = new THREE.Group(), brass = a2Mat(0xc9a24a, { metalness: 0.9, roughness: 0.3 }), H = Math.PI / 2;
  if (kind === 'shell') { a2Add(g, a2Cy(0.0101, 0.0101, 0.046, 18), a2Mat(0xb01f1c, { roughness: 0.45 }), 0, 0, -0.008, H); a2Add(g, a2Cy(0.0103, 0.0103, 0.016, 18), brass, 0, 0, 0.022, H); a2Add(g, a2Cy(0.0114, 0.0114, 0.002, 18), brass, 0, 0, 0.0305, H); a2Add(g, a2Cy(0.007, 0.0096, 0.002, 12), a2Mat(0x7c1512), 0, 0, -0.0318, H); }
  else if (kind === 'rifle') { a2Add(g, a2Cy(0.0059, 0.0059, 0.046, 16), brass, 0, 0, 0.012, H); a2Add(g, a2Cy(0.0039, 0.0059, 0.007, 16), brass, 0, 0, -0.0145, -H); a2Add(g, a2Cy(0.0006, 0.0039, 0.024, 14), a2Mat(0xb4683c, { metalness: 0.85, roughness: 0.3 }), 0, 0, -0.03, -H); }
  else if (kind === 'gren') { a2Add(g, a2Cy(0.0195, 0.0195, 0.046, 22), brass, 0, 0, 0.03, H); a2Add(g, a2Cy(0.0195, 0.0195, 0.022, 22), a2Mat(0x3c4a2a), 0, 0, -0.004, H); const d = a2Add(g, new THREE.SphereGeometry(0.0195, 18, 10, 0, TAU, 0, Math.PI / 2), a2Mat(0xd0a020, { roughness: 0.4 }), 0, 0, -0.015, -H); d.scale.y = 1.25; }
  else if (kind === 'speed') { const st = a2Mat(0x1a1b1d, { roughness: 0.4, metalness: 0.5 }); a2Add(g, a2Cy(0.0205, 0.0205, 0.012, 24), st, 0, 0, 0.022, H); a2Add(g, a2Cy(0.007, 0.0085, 0.02, 14), st, 0, 0, 0.037, H);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.244, x = Math.cos(a) * 0.016, y = Math.sin(a) * 0.016; a2Add(g, a2Cy(0.0047, 0.0047, 0.032, 12), brass, x, y, 0.002, H); a2Add(g, a2Cy(0.002, 0.0045, 0.012, 12), a2Mat(0xb4683c, { metalness: 0.85, roughness: 0.3 }), x, y, -0.02, -H); } }
  A2_M['r_' + kind] = g; return g.clone();
}
// something small falls off the gun (empties)
function a2Drop(mesh, x, y, z, vx, vy) {
  if (A2.bits.length > 14 || !viewmodel) return; viewmodel.updateMatrixWorld(true); mesh.position.set(x, y, z); viewmodel.localToWorld(mesh.position); vmCamera.worldToLocal(mesh.position); mesh.quaternion.setFromEuler(new THREE.Euler(rnd(-0.6, 0.6), rnd(-0.6, 0.6), 0));
  vmCamera.add(mesh); A2.bits.push({ m: mesh, vx: vx + rnd(-0.1, 0.1), vy: vy + rnd(-0.1, 0.1), vz: rnd(0, 0.2), rx: rnd(-9, 9), t: 0 });
}
function a2Bits(dt) { for (let i = A2.bits.length - 1; i >= 0; i--) { const b = A2.bits[i]; b.t += dt; b.vy -= 5 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.x += b.rx * dt; if (b.t > 0.8) { vmCamera.remove(b.m); A2.bits.splice(i, 1); } } }
/* ---------- the gun */
function a2Mid(o) {   // middle of a part, in its own space
  if (o.userData.a2c) return o.userData.a2c; const b = new THREE.Box3(); o.traverse(q => { if (q.isMesh && q.geometry) { q.geometry.computeBoundingBox(); b.union(q.geometry.boundingBox); } }); return o.userData.a2c = b.getCenter(new THREE.Vector3());
}
const a2HandR = u => u.a2R !== undefined ? u.a2R : (u.a2R = (gunObjs[G.cur] && gunObjs[G.cur].getObjectByName('handR')) || null);
function a2RTo(u, x, y, z, k) {   // the trigger hand reaches a spot on the gun
  const h = a2HandR(u), a = u.hand_r; if (!h || !a) return; h.position.set((x - a[0] - 0.012) * k, (y - a[1] - 0.012) * k, (z - a[2] - 0.012) * k); h.rotation.z = 0; u.a2Rm = k > 0;
}
function a2LTo(u, x, y, z, k, from) {   // the support hand; from = where it would be now
  const h = u.handL || u.handRide; if (!h) return; const a = u.pistol ? [-0.022, -0.062, 0.04] : [u.hand_l[0], u.hand_l[1] - 0.012, u.hand_l[2]], c = h === u.handRide ? h.parent.position : null, b = u.handL ? u.handLBase : null;
  _a2w.set(x - a[0], y - a[1], z - a[2]); if (c) _a2w.sub(c); _a2v.copy(from || b || (c ? _a2x.copy(c).negate() : _a2x.set(0, 0, 0))); h.position.copy(_a2v).lerp(_a2w, k); u.a2Lm = true;
}
function a2Held(u, kind, on, dx, dy, dz) {   // a round in the support hand
  const h = u.handL || u.handRide; if (!h) return; if (u.a2P && u.a2Pk !== kind) { u.a2P.parent && u.a2P.parent.remove(u.a2P); u.a2P = null; }
  if (!on) { if (u.a2P) u.a2P.visible = false; return; }
  if (!u.a2P) { u.a2P = kind === 'shell2' ? (() => { const g = new THREE.Group(); for (const s of [-1, 1]) { const q = a2Round('shell'); q.position.x = s * 0.0115; g.add(q); } return g; })() : a2Round(kind); u.a2Pk = kind; h.add(u.a2P); }
  const a = u.pistol ? [-0.022, -0.062, 0.04] : [u.hand_l[0], u.hand_l[1] - 0.012, u.hand_l[2]]; u.a2P.position.set(a[0] + (dx || 0), a[1] + (dy || 0), a[2] + (dz || 0)); u.a2P.visible = true;
}
const A2_HOLD = 0.026;   // how far over the hand's reference point the fingers hold a round
const a2Belt = (u) => [-0.14, -0.34, 0.06];
// one trip of the support hand: down to the belt, up to the port with something in the fingers, a push. q 0..1
function a2Trip(u, q, kind, port, first, last, push) {
  const b = a2Belt(u), P0 = port, h = u.handL || u.handRide; if (!h) return; const up = a2E((q - 0.42) / 0.36), pu = a2E((q - 0.78) / 0.17);
  if (q < 0.4) { if (first) a2LTo(u, b[0], b[1], b[2], a2E(q / 0.4)); else a2LTo(u, lerp(P0[0], b[0], a2E(q / 0.4)), lerp(P0[1] - A2_HOLD, b[1], a2E(q / 0.4)), lerp(P0[2] + push, b[2], a2E(q / 0.4)), 1); }
  else a2LTo(u, lerp(b[0], P0[0], up), lerp(b[1], P0[1] - A2_HOLD, up), lerp(b[2], P0[2] + 0.05, up) + (push - 0.05) * pu, 1);
  a2Held(u, kind, q > 0.36 && q < 0.95, 0, A2_HOLD, -0.012);
}
function a2Gun(dt) {
  const w = WEAPONS[G.cur], g = gunObjs[G.cur]; if (!w || !g) return; const u = g.userData, C = A2_G[w.def && w.def.id] || {}, t = G.shotT;
  if (u.a2Rm) { const h = a2HandR(u); if (h) { h.position.set(0, 0, 0); } u.a2Rm = false; }
  if (u.a2Lm) { if (u.handRide && !u.handL) u.handRide.position.copy(u.handRide.parent.position).negate(); u.a2Lm = false; }
  const rl = G.reloading, p = rl ? clamp(1 - G.reloadT / (G.reloadDur || w.reload), 0, 1) : 0; let held = false;
  // bolt / carrier with every shot
  if (u.bcg) {
    const d = Math.min(0.1, w.interval * 0.85); let z = 0;
    if (C.pump) z = u.pump ? C.pump * clamp(u.pump.position.z / 0.11, 0, 1) : 0; else if (C.lever) z = u.lever ? C.lever * clamp(-u.lever.rotation.x / 0.9, 0, 1) : 0;
    else if (C.lock && rl && P87.sh && G.reloadEmpty) { z = C.trav * (1 - a2E((0.14 - G.reloadT) / 0.05)); if (G.reloadT < 0.12 && !G.a2ej) { G.a2ej = 1; try { burst(0.04, 1900, 0.2, 'bandpass'); tone(520, 0.04, 0.06, 'square', 300); } catch (e) {} } }   // locked open while the shells go in, then it slams shut
    else if (C.lock && w.ammo === 0 && !rl) z = C.trav * a2E(t / 0.04); else if (!rl && t < d) z = (C.trav || 0.05) * Math.sin(t / d * Math.PI);
    u.bcg.position.z = z;
  }
  if (u.ch) u.ch.position.z = 0;
  // hammers: down on the shot, back again with the cycle
  if (u.ham) {
    const tm = C.lever ? a2E((t - 0.14) / 0.14) : a2E((t - 0.16) / 0.16), id = w.def.id;
    if (id === 'coach') { const n = rl ? (p > 0.94 ? 2 : p > 0.1 ? 0 : w.ammo) : w.ammo; u.ham.rotation.x = n >= 2 ? 0.5 : 0; if (u.ham2) u.ham2.rotation.x = n >= 1 ? 0.5 : 0; }
    else u.ham.rotation.x = rl ? 0.0 : w.ammo > 0 ? (id === 'magnum' ? 0.55 : 0.42) * tm : 0;
    if (id === 'magnum' && u.cyl && !rl) a2Spin(u, w.ammo > 0 ? tm : 0);
  }
  // the trigger hand works the bolt
  if (u.bolt && C.knob) {
    const K = C.knob; let up = 0, back = 0, k = 0;
    if (!rl) { const D = Math.min(0.75, w.interval * 0.7), q = clamp((t - 0.18) / D, 0, 1); up = u.bolt.rotation.z / 1.1; back = (u.bolt.position.z - u.boltZ) / 0.075; k = t < 9 ? a2B(0.06, 0.17, 0.18 + D, 0.18 + D + 0.14, t) : 0; if (q >= 1) up = back = 0; }
    else if (C.rounds) { up = a2B(0.05, 0.1, 0.92, 0.96, p); back = a2B(0.1, 0.16, 0.86, 0.92, p); k = Math.max(a2B(0.0, 0.05, 0.17, 0.22, p), a2B(0.78, 0.85, 0.96, 1, p)); }
    else if (G.reloadEmpty) { up = a2B(0.78, 0.82, 0.93, 0.96, p); back = a2B(0.82, 0.86, 0.88, 0.93, p); k = a2B(0.73, 0.79, 0.96, 1, p); }
    u.bolt.rotation.z = up * 1.1; u.bolt.position.z = u.boltZ + back * 0.075;
    const c = Math.cos(up * 1.1), s = Math.sin(up * 1.1); a2RTo(u, u.bolt.position.x + K[0] * c - K[1] * s, u.bolt.position.y + K[0] * s + K[1] * c, u.bolt.position.z + K[2], k);
    if (rl && C.rounds) { const N = Math.max(1, Math.min(C.rounds, w.magSize - w.ammo)), q = (p - 0.2) / 0.6 * N, i = Math.floor(q); if (q > 0 && i < N) { a2Trip(u, q - i, 'rifle', C.port, i === 0, i === N - 1, 0.015); held = true; } else if (q >= N) a2LTo(u, C.port[0], C.port[1] - A2_HOLD, C.port[2] + 0.015, 1 - a2E((p - 0.8) / 0.1)); }
  }
  if (rl && u.mag && !u.pistol) { const a = Math.sin(p * Math.PI); viewmodel.position.y += 0.155 * a; viewmodel.position.x -= 0.05 * a; viewmodel.position.z -= 0.03 * a; viewmodel.rotation.x += 0.5 * a; viewmodel.rotation.z -= 0.6 * a; viewmodel.rotation.y += 0.12 * a; }   // keep the mag change in view: muzzle up, magazine turned toward you
  else if (rl && u.mag) { const a = Math.sin(p * Math.PI); viewmodel.position.y += 0.1 * a; viewmodel.rotation.x += 0.55 * a; viewmodel.rotation.z -= 0.15 * a; }
  else if (rl && (C.load || C.rounds)) { const a = Math.sin(p * Math.PI), c = { shells2: [0.17, 0.5, -0.1, -0.05], speed: [0.21, 0.75, -0.35, -0.07], gren: [0.17, 0.4, -0.2, -0.05], rocket: [0.1, 0.35, -0.1, 0], tube: [0.17, 0.4, 0.15, -0.06] }[C.load] || [0.13, 0.3, -0.25, -0.04]; viewmodel.position.y += c[0] * a; viewmodel.rotation.x += c[1] * a; viewmodel.rotation.z += c[2] * a; viewmodel.position.x += c[3] * a; }
  if (rl) {
    const E = G.reloadEmpty, q = clamp((p - 0.74) / 0.24, 0, 1), part = u.ch || u.bcg;
    if (E && p > 0.74 && C.side && part && !P87.sh) {   // rack it: reach, pull, let go, back
      const T = u.ch ? C.ch : C.trav, pull = a2B(0.3, 0.5, 0.56, 0.63, q), hp = a2E((q - 0.3) / 0.2), k = a2B(0, 0.28, 0.66, 1, q), m = a2Mid(part), x = part.position.x + m.x, y = part.position.y + m.y, z = m.z + T * hp;
      part.position.z = T * pull; if (u.ch && u.bcg) u.bcg.position.z = (C.trav || 0.04) * pull;
      const b = Math.sin(clamp((p - 0.08) / 0.75, 0, 1) * Math.PI), HL = u.handL; if (HL) HL.position.set(u.handLBase.x, u.handLBase.y - 0.1 * b, u.handLBase.z + (u.magReach || 0.27) * b);
      if (C.side === 'L') a2LTo(u, x, y + (C.up ? 0.02 : 0), z, k, HL ? _a2x.copy(HL.position) : null);
      else { if (HL) HL.position.copy(u.handLBase).lerp(_a2x.copy(HL.position), 1 - a2E(q / 0.3)); a2RTo(u, x + 0.012, y, z, k); }
      viewmodel.rotation.z += (C.side === 'R' ? 0.35 : -0.1) * k; viewmodel.rotation.y += (C.side === 'R' ? 0.18 : -0.12) * k; viewmodel.position.x -= (C.side === 'R' ? 0.03 : 0) * k; viewmodel.position.y += 0.05 * k;
    }
    // tube shotguns: one shell at a time
    if (P87.sh && P87.sh.w === w) {
      const s = P87.sh, el = G.reloadDur - G.reloadT, q2 = clamp(1 - (s.next - el) / s.per, 0, 1), start = el < 0.3, done = w.ammo >= w.magSize || w.reserve <= 0; { const b0 = Math.sin(p * Math.PI), o = a2E(el / 0.25) * a2E(G.reloadT / 0.18); viewmodel.position.y += b0 * 0.12 + 0.05 * o; viewmodel.rotation.x += b0 * 0.35 + 0.16 * o; viewmodel.rotation.z -= b0 * 0.25 + 0.62 * o; viewmodel.position.x -= 0.05 * o; viewmodel.position.z -= 0.03 * o; }
      const port = [0, -0.028, -0.115];
      if (done) a2LTo(u, port[0], port[1] - A2_HOLD, port[2] - 0.02, clamp(G.reloadT / 0.12, 0, 1)); else { a2Trip(u, start ? 0.38 * a2E(el / 0.3) : s.n ? q2 : 0.38 + 0.62 * q2, 'shell', port, start, false, -0.02); held = true; }
    } else if (C.load === 'shells2' || C.load === 'speed') {
      if (p > 0.24 && !G.a2ej) { G.a2ej = 1; const n = C.load === 'speed' ? w.magSize - w.ammo : Math.max(1, 2 - w.ammo); for (let i = 0; i < n; i++) { const m = a2Round(C.load === 'speed' ? 'rifle' : 'shell'); if (C.load === 'speed') { m.scale.setScalar(0.8); m.children[2].visible = false; }   // spent cases: no bullet left in them
        a2Drop(m, C.port[0] + rnd(-0.012, 0.012), C.port[1] + rnd(-0.012, 0.012), C.port[2] + 0.02, C.load === 'speed' ? -0.05 : rnd(-0.2, 0.2), C.load === 'speed' ? -0.3 : 0.35); } try { for (let i = 0; i < Math.min(3, n); i++) tone(rnd(2600, 3600), 0.04, 0.03, 'triangle', 1900, { delay: 0.25 + i * 0.05 }); } catch (e) {} }
      const q3 = clamp((p - 0.16) / 0.5, 0, 1); if (p > 0.16 && p < 0.66) { a2Trip(u, q3, C.load === 'speed' ? 'speed' : 'shell2', C.port, true, true, -0.012); held = true; } else if (p >= 0.66) a2LTo(u, C.port[0], C.port[1] - A2_HOLD, C.port[2] - 0.012, 1 - a2E((p - 0.66) / 0.14));
    } else if (C.load === 'gren' || C.load === 'tube') {
      const N = Math.min(C.n, Math.max(1, w.magSize - w.ammo)), q3 = (p - 0.14) / 0.68 * N, i = Math.floor(q3); if (q3 > 0 && i < N) { a2Trip(u, q3 - i, C.load === 'tube' ? 'rifle' : 'gren', C.port, i === 0, false, -0.01); held = true; } else if (q3 >= N) a2LTo(u, C.port[0], C.port[1] - A2_HOLD, C.port[2] - 0.01, 1 - a2E((p - 0.82) / 0.12));
    } else if (C.load === 'rocket' && u.rocket) {   // a new rocket comes up in the hand and slides in from the front
      const up = a2E((p - 0.3) / 0.25), inn = a2E((p - 0.56) / 0.16); u.rocket.visible = p > 0.3; u.rocket.position.set(-0.1 * (1 - up), -0.34 * (1 - up), -0.34 + 0.34 * inn);
      const k = a2B(0.1, 0.28, 0.76, 0.92, p); a2LTo(u, u.rocket.position.x, u.rocket.position.y + 0.02, -0.3 + u.rocket.position.z, k, u.handLBase); u.a2Rk = 1; if (inn >= 1 && !G.a2ej) { G.a2ej = 1; try { burst(0.05, 900, 0.3, 'lowpass'); tone(420, 0.05, 0.08, 'square', 260); } catch (e) {} }
      viewmodel.position.z += 0.1 * a2B(0.1, 0.3, 0.72, 0.9, p);
    }
  } else { G.a2ej = 0; if (u.a2Rk) { u.rocket.position.set(0, 0, 0); u.a2Rk = 0; } }
  if (rl && u.mag && u.magBase && u.magDir && u.magDir.y > 0.5 && p > 0.1 && p < 0.72) {   // 1.2.222: a magazine that lifts off the top (KESTREL) goes up and comes back in the hand
    { const o = clamp((u.mag.position.y - u.magBase.y) / 0.2, 0, 1); u.mag.position.set(u.magBase.x - 0.13 * o * o, u.magBase.y + 0.075 * a2E(o * 1.6), u.magBase.z + 0.02 * o); }   // up off the gun, then away to the left: not across your eyes
    const m = a2Mid(u.mag), b = a2Belt(u), d = a2B(0.3, 0.35, 0.35, 0.4, p), k = a2B(0.1, 0.2, 0.62, 0.72, p);
    a2LTo(u, lerp(u.mag.position.x + m.x - 0.012, b[0], d), lerp(u.mag.position.y + m.y - 0.016, b[1], d), lerp(u.mag.position.z + m.z - 0.02, b[2], d), k, u.handLBase);
  }
  if (!held && u.a2P) u.a2P.visible = false;
  // 1.2.222: the fingers close as the hand leaves the gun; the revolver's cylinder swings on its crane; sights on break-open barrels tilt with them
  { const h = u.handL || u.handRide; if (h && u.handHome && typeof hndCurl === 'function') { const c = held ? { gren: 0.55, shell2: 0.5, speed: 0.6 }[u.a2Pk] || 1 : C.load === 'rocket' ? 0.4 : 1; hndCurl(h, rl ? a2E((h.position.distanceTo(u.handHome) - 0.015) / 0.07) * c : 0); } }
  if (u.crane) { const a = rl ? u.cyl.rotation.z / 1.3 * 1.82 : 0; u.cyl.position.copy(u.cylP); u.cyl.rotation.z = a; u.crane.rotation.z = a; }
  if (u.brk && u.att) { const r = u.brk.rotation.x; if (r || u.a2Bk) { const P0 = u.brk.position; for (const c of u.att.children) { const o = c.userData.a2o || (c.userData.a2o = { p: c.position.clone(), q: c.quaternion.clone() }); if (o.p.z > P0.z - 0.01) continue; _a2q.setFromAxisAngle(_a2X, r); c.position.copy(o.p).sub(P0).applyQuaternion(_a2q).add(P0); c.quaternion.copy(_a2q).multiply(o.q); } u.a2Bk = r !== 0; } }
  // the wrist turns for the fire-mode switch
  if (A2.fm > 0) { A2.fm = Math.max(0, A2.fm - dt); const k = Math.sin((1 - A2.fm / 0.28) * Math.PI); viewmodel.rotation.z += 0.16 * k; viewmodel.rotation.x += 0.05 * k; viewmodel.position.y -= 0.008 * k; a2RTo(u, u.hand_r ? u.hand_r[0] + 0.004 : 0, u.hand_r ? u.hand_r[1] + 0.03 : 0, u.hand_r ? u.hand_r[2] - 0.004 : 0, 0.35 * k); }
}
function a2Spin(u, k) {   // the revolver's cylinder turns one chamber as the hammer goes back
  if (!u.a2S) { const m = a2Mid(u.cyl), s = new THREE.Group(); s.position.copy(m); for (const c of u.cyl.children.slice()) { c.position.sub(m); s.add(c); } u.cyl.add(s); u.a2S = s; }
  u.a2S.rotation.z = (k - 1) * TAU / 6;
}
// swap: the old gun goes down, then the new one comes up
if (A2.on) { const _s = switchWeapon; switchWeapon = function () {
    const from = gunObjs[G.cur], c0 = G.cur, r = _s.apply(this, arguments);
    try { if (G.cur !== c0) { if (A2.sw) A2.sw.from.visible = false; const to = gunObjs[G.cur]; if (from && to && G.swapT > 0) { A2.sw = { from, to, d: G.swapT, t: 0 }; from.visible = true; to.visible = false; } } } catch (e) {}
    return r;
  }; }
function a2SwapEnd() { const s = A2.sw; if (!s) return; A2.sw = null; if (s.from !== gunObjs[G.cur]) s.from.visible = false; if (s.to === gunObjs[G.cur]) s.to.visible = true; }
function a2Swap(dt) {
  const s = A2.sw; if (!s) return; if (s.to !== gunObjs[G.cur]) { a2SwapEnd(); return; }
  s.t += dt; const base = Math.sin((G.swapT / 0.35) * Math.PI * 0.5) * 0.3, k = s.t / s.d, D = 0.42; viewmodel.position.y += G.swapT > 0 ? base : 0; viewmodel.rotation.x += G.swapT > 0 ? G.swapT * 0.8 : 0;   // undo the old one-way rise
  const o = k < D ? Math.pow(k / D, 2) : 1 - a2E((k - D) / (1 - D)); viewmodel.position.y -= 0.32 * o; viewmodel.rotation.x -= 0.45 * o; viewmodel.rotation.z += (k < D ? 0.4 : -0.3) * o;
  if (s.from.visible && k >= D) { s.from.visible = false; s.to.visible = true; }
  if (k >= 1 || !(G.swapT > 0)) a2SwapEnd();
}
/* ---------- the arms and what they hold */
const A2_P = {
  plate() { const g = new THREE.Group(), s = new THREE.Shape([[-0.075, -0.1], [0.075, -0.1], [0.08, 0.055], [0.045, 0.1], [-0.045, 0.1], [-0.08, 0.055]].map(p => new THREE.Vector2(p[0], p[1]))); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); a2Add(g, geo, a2Mat(0x4f5640, { roughness: 0.85 }), 0, 0, -0.006); a2Add(g, new THREE.BoxGeometry(0.09, 0.03, 0.001), a2Mat(0xb9c0a4, { roughness: 0.8 }), 0, 0.03, 0.0115); for (const y of [-0.03, -0.045, -0.06]) a2Add(g, new THREE.BoxGeometry(0.07, 0.004, 0.001), a2Mat(0x20241a), 0, y, 0.0115); return g; },
  nug() { const g = new THREE.Group(); const R = [[0, 0, 0, 0.017], [0.01, 0.012, 0.004, 0.013], [-0.01, 0.01, -0.004, 0.013], [0.002, 0.024, 0, 0.011], [-0.008, -0.01, 0.006, 0.012], [0.009, -0.009, -0.005, 0.012], [0, 0.034, 0.001, 0.007]]; R.forEach((r, i) => { const m = a2Add(g, new THREE.IcosahedronGeometry(r[3], 1), a2Mat(i % 2 ? 0x5f8a34 : 0x4a742c, { roughness: 0.95, flatShading: true }), r[0], r[1], r[2], i, i * 2); m.scale.y = 1.15; }); for (let i = 0; i < 9; i++) a2Add(g, a2Cy(0.0006, 0.0006, 0.012, 5), a2Mat(0xd8862c), Math.cos(i * 2.4) * 0.016, -0.008 + i * 0.0045, Math.sin(i * 2.4) * 0.014, i, 0, i * 1.7); return g; },
  brownie() { const g = new THREE.Group(), b = a2Mat(0x3a1e10, { roughness: 0.95 }), t = a2Mat(0x55301a, { roughness: 0.8 }); const a = new THREE.Group(), c = new THREE.Group(); for (const [q, x, wd] of [[a, -0.012, 0.05], [c, 0.027, 0.028]]) { a2Add(q, new THREE.BoxGeometry(wd, 0.022, 0.05), b, x, 0, 0); a2Add(q, new THREE.BoxGeometry(wd, 0.004, 0.05), t, x, 0.013, 0); g.add(q); } for (let i = 0; i < 7; i++) a2Add(i < 5 ? a : c, new THREE.SphereGeometry(0.0032, 6, 5), a2Mat(i % 3 ? 0x6b8f3a : 0xc9b08a), -0.03 + i * 0.0105, 0.0155, (i % 3 - 1) * 0.013); g.userData.bite = c; return g; },
  joint() { const g = new THREE.Group(), H = Math.PI / 2; a2Add(g, a2Cy(0.0048, 0.0032, 0.07, 12), a2Mat(0xe9e2cf, { roughness: 0.95 }), 0, 0, -0.02, -H); a2Add(g, a2Cy(0.0031, 0.0031, 0.018, 10), a2Mat(0xc9ad78, { roughness: 0.9 }), 0, 0, 0.022, H); g.userData.ember = a2Add(g, a2Cy(0.0046, 0.005, 0.005, 12), new THREE.MeshStandardMaterial({ color: 0x331008, emissive: new THREE.Color(0xff5a18), emissiveIntensity: 1.5, roughness: 1 }), 0, 0, -0.0565, -H); return g; },
  tablet() { const g = new THREE.Group(); a2Add(g, new THREE.BoxGeometry(0.2, 0.13, 0.012), a2Mat(0x1b1f22, { roughness: 0.5 })); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) a2Add(g, new THREE.BoxGeometry(0.03, 0.026, 0.02), a2Mat(0x3a4a34, { roughness: 0.9 }), x * 0.09, y * 0.055, 0); const c = document.createElement('canvas'); c.width = 256; c.height = 160; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; a2Add(g, new THREE.PlaneGeometry(0.17, 0.106), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0, 0.0068); g.userData.cv = c; g.userData.tx = t; return g; },
  keypad() { const g = new THREE.Group(); a2Add(g, new THREE.BoxGeometry(0.17, 0.025, 0.12), a2Mat(0x35392c, { roughness: 0.85 })); a2Add(g, new THREE.BoxGeometry(0.072, 0.006, 0.026), a2Mat(0x0a0d0a), -0.035, 0.014, -0.036); const c = document.createElement('canvas'); c.width = 128; c.height = 40; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; a2Add(g, new THREE.PlaneGeometry(0.064, 0.02), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), -0.035, 0.0175, -0.036, -Math.PI / 2); g.userData.cv = c; g.userData.tx = t;
    for (let i = 0; i < 12; i++) a2Add(g, new THREE.BoxGeometry(0.014, 0.006, 0.011), a2Mat(i === 11 ? 0x9a2a20 : 0xb9bcae, { roughness: 0.7 }), -0.055 + (i % 3) * 0.02, 0.0145, -0.008 + Math.floor(i / 3) * 0.0145); for (let i = 0; i < 3; i++) a2Add(g, a2Cy(0.013, 0.013, 0.085, 14), a2Mat(0x8c7a55, { roughness: 0.9 }), 0.028 + i * 0.024, 0.017, 0.004, Math.PI / 2); for (const x of [0.02, 0.045, 0.07]) { const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, 0.03, -0.038], [x - 0.02, 0.043, -0.05], [-0.01, 0.022, -0.05]].map(v => new THREE.Vector3(...v))), 14, 0.0014, 6); a2Add(g, q, a2Mat(x < 0.03 ? 0xb02020 : x < 0.06 ? 0x2060b0 : 0xc0a020)); } return g; },
  cutters() { const g = new THREE.Group(); for (const s of [-1, 1]) { a2Add(g, a2Cy(0.005, 0.006, 0.09, 10), a2Mat(0xc03a20, { roughness: 0.6 }), s * 0.011, 0, 0.055, Math.PI / 2, 0, s * -0.12); a2Add(g, new THREE.BoxGeometry(0.008, 0.007, 0.035), a2Mat(0x9a9fa4, { metalness: 0.85, roughness: 0.35 }), s * 0.004, 0, -0.012, 0, s * 0.14); } a2Add(g, a2Cy(0.006, 0.006, 0.01, 12), a2Mat(0x6a6f74, { metalness: 0.85, roughness: 0.4 }), 0, 0, 0.008); return g; },
  hammer() { const g = new THREE.Group(); a2Add(g, a2Cy(0.011, 0.013, 0.24, 12), a2Mat(0x9a6c3c, { roughness: 0.8 }), 0, 0.05, 0); a2Add(g, new THREE.BoxGeometry(0.03, 0.03, 0.09), a2Mat(0x7c8288, { metalness: 0.85, roughness: 0.4 }), 0, 0.17, -0.015); a2Add(g, a2Cy(0.017, 0.017, 0.02, 16), a2Mat(0x7c8288, { metalness: 0.85, roughness: 0.4 }), 0, 0.17, -0.068, Math.PI / 2); return g; },
  bar() { const g = new THREE.Group(), st = a2Mat(0x8a9096, { metalness: 0.85, roughness: 0.4 }); a2Add(g, a2Cy(0.012, 0.012, 0.46, 14), a2Mat(0x1c1d1f, { roughness: 0.9 }), 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) a2Add(g, a2Cy(0.005, 0.005, 0.2, 8), st, s * 0.1, 0.085, 0, 0, 0, s * 1.0); a2Add(g, new THREE.BoxGeometry(0.05, 0.06, 0.03), st, 0, 0.15, 0); return g; },
};
const a2Hand = left => { const g = new THREE.Group(), h = (A2.hr || (A2.hr = makeHandR(-0.009, 0, 0))).clone(); h.scale.set(left ? -0.85 : 0.85, 0.85, 0.85);   /* the left one is the right one mirrored: poses mirror too */ g.add(h); g.visible = false; g.rotation.order = 'YXZ'; return g; };
function a2Build() {
  if (A2.L || typeof vmCamera === 'undefined' || !VM.glove) return !!A2.L;
  A2.L = a2Hand(true); A2.R = a2Hand(false); vmCamera.add(A2.L); vmCamera.add(A2.R); A2.p = {};
  for (const k in A2_P) { const g = A2_P[k](); g.visible = false; g.rotation.order = 'YXZ'; vmCamera.add(g); A2.p[k] = g; }
  return true;
}
// pose helpers: L(x, y, z, pitch, yaw, roll)
const a2L = (x, y, z, rx, ry, rz) => { A2.L.visible = true; A2.L.position.set(x, y, z); A2.L.rotation.set(rx || 0, ry || 0, rz || 0); }, a2R = (x, y, z, rx, ry, rz) => { A2.R.visible = true; A2.R.position.set(x, y, z); A2.R.rotation.set(rx || 0, ry || 0, rz || 0); };
const a2P = (k, x, y, z, rx, ry, rz) => { const g = A2.p[k]; g.visible = true; g.position.set(x, y, z); g.rotation.set(rx || 0, ry || 0, rz || 0); return g; };
function a2Screen(g, kind, k) {
  const n = kind + Math.floor(NOW * 12); if (g.userData.n === n) return; g.userData.n = n; const c = g.userData.cv, x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#04110a'; x.fillRect(0, 0, W, H);
  if (kind === 'bomb') { x.fillStyle = k > 0.97 ? '#ff5a3a' : '#7aff8a'; x.font = 'bold 32px monospace'; x.fillText('4200420'.slice(0, Math.floor(clamp(k, 0, 1) * 7)).padEnd(7, '-'), 2, 31); }
  else { x.strokeStyle = 'rgba(90,255,140,.25)'; x.lineWidth = 1; for (let i = 0; i < W; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i < H; i += 16) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    if (kind === 'build') { x.strokeStyle = '#8effa8'; x.lineWidth = 3; x.strokeRect(70, 60, 116, 70); x.beginPath(); x.moveTo(60, 62); x.lineTo(128, 22); x.lineTo(196, 62); x.stroke(); x.strokeRect(112, 92, 30, 38); }
    else { const a = NOW * 3; x.strokeStyle = '#7aff8a'; x.lineWidth = 2; for (const r of [25, 48, 70]) { x.beginPath(); x.arc(128, 80, r, 0, TAU); x.stroke(); } x.beginPath(); x.moveTo(128, 80); x.lineTo(128 + Math.cos(a) * 70, 80 + Math.sin(a) * 70); x.stroke(); x.fillStyle = '#ff5a3a'; for (const [i, j] of [[90, 60], [160, 96], [146, 40]]) x.fillRect(i, j, 6, 6); if (k > 0.55) { x.fillStyle = '#7aff8a'; x.fillRect(66, 66, 124, 28); x.fillStyle = '#04110a'; x.font = 'bold 20px sans-serif'; x.fillText('CONFIRMED', 70, 87); } } }
  g.userData.tx.needsUpdate = true;
}
const a2Smoke = (n, big) => { try { camera.updateMatrixWorld(); _a2v.set(0, -0.08, -0.5).applyMatrix4(camera.matrixWorld); for (let i = 0; i < n; i++) puff(_a2v.x + rnd(-0.03, 0.03), _a2v.y + rnd(-0.02, 0.02), _a2v.z + rnd(-0.03, 0.03), { color: 0xd8ded8, size: big ? 0.12 : 0.03, grow: big ? 0.8 : 0.2, life: big ? 1.4 : 0.8, vy: 0.25, vx: -Math.sin(P.yaw) * (big ? 0.9 : 0), vz: -Math.cos(P.yaw) * (big ? 0.9 : 0), op: big ? 0.3 : 0.2, minor: 1 }); } catch (e) {} };
/* each action: low = how far the gun goes down, both = the gun's own support hand hides too; fn(e = in/out 0..1, k = progress 0..1, a) */
const A2_ACT = {
  plate: { low: 1, fn(e, k) { const inn = a2E((k - 0.35) / 0.35), y = -0.42 + 0.3 * e - 0.2 * inn, z = -0.42 + 0.16 * inn; a2P('plate', 0.0, y + 0.03, z, -0.35 - 0.35 * inn, 0.06, 0.03); a2R(0.085, y - 0.03, z + 0.03, 0.1 - 0.3 * inn, 0.1, 0.1); a2L(-0.085, y - 0.03, z + 0.03, 0.1 - 0.3 * inn, -0.1, -0.1); if (k > 0.72 && k < 0.95) { const b = Math.sin((k - 0.72) / 0.23 * Math.PI); A2.p.plate.visible = false; a2R(0.05, -0.36 + 0.1 * b, -0.3, -0.2, 0.5, 0.3); } } },
  nug: { low: 1, fn(e, k) { const m = a2B(0.35, 0.6, 0.8, 0.95, k), x = lerp(0.1, 0.02, m), y = lerp(-0.42 + 0.27 * e, -0.17, m), z = lerp(-0.38, -0.2, m); a2R(x, y, z, 0.35 + 0.4 * m, 0.5, 0.2); if (k < 0.78) a2P('nug', x - 0.012, y + 0.045, z - 0.035, 0, k * 2, 0); } },
  brownie: { low: 1, fn(e, k) { const m = Math.max(a2B(0.18, 0.32, 0.4, 0.5, k), a2B(0.6, 0.72, 0.9, 1, k)), x = lerp(0.1, 0.03, m), y = lerp(-0.42 + 0.27 * e, -0.17, m), z = lerp(-0.38, -0.21, m); a2R(x, y, z, 0.3 + 0.35 * m, 0.45, 0.2); if (k < 0.82) { const g = a2P('brownie', x - 0.02, y + 0.045, z - 0.035, 0.2, 0.5, 0); g.userData.bite.visible = k < 0.36; } } },
  joint: { low: 1, fn(e, k) { const m = Math.max(a2B(0.12, 0.22, 0.4, 0.5, k), a2B(0.62, 0.72, 0.84, 0.92, k)), x = lerp(0.11, 0.035, m), y = lerp(-0.42 + 0.28 * e, -0.125, m), z = lerp(-0.38, -0.2, m); a2R(x, y, z, 0.2 + 0.3 * m, 0.45, 0.35); const g = a2P('joint', x - 0.01, y + 0.034, z - 0.03, 0.25, 0.35, 0), lit = k > 0.16; g.userData.ember.material.emissiveIntensity = lit ? 1 + 3.5 * m : 0;
    if (k < 0.2) { a2L(-0.03 - 0.12 * (1 - a2B(0.02, 0.1, 0.16, 0.2, k)), -0.16 - 0.2 * (1 - a2B(0.02, 0.1, 0.16, 0.2, k)), -0.33, 0.4, -0.35, -0.3); } const n = k > 0.5 && k < 0.6 ? 1 : k > 0.92 ? 2 : 0; if (n && A2.jn !== n) { a2Smoke(5, true); } A2.jn = n; if (lit && Math.random() < 0.12) a2Smoke(1); } },
  streak: { low: 0.85, can: 1, fn(e, k) { const y = -0.5 + 0.36 * e, tap = Math.max(a2B(0.3, 0.38, 0.4, 0.46, k), a2B(0.52, 0.6, 0.62, 0.7, k)); const g = a2P('tablet', -0.05, y + 0.03, -0.4, -0.42, 0.12, 0.05); a2Screen(g, 'radar', k); a2L(-0.165, y + 0.01, -0.375, 0.2, -0.25, -0.1); a2R(0.07 - 0.03 * tap, y + 0.005 + 0.012 * tap, -0.33 - 0.045 * tap, 0.55, 0.55, 0.5); } },
  field: { low: 0.8, can: 1, fn(e, k) { const s = a2B(0.2, 0.42, 0.5, 0.7, k); a2R(0.1, -0.44 + 0.26 * e - 0.12 * s, -0.36 - 0.2 * s, -0.35 * s + 0.2, 0.2, 0.1); a2L(-0.1, -0.44 + 0.26 * e - 0.12 * s, -0.36 - 0.2 * s, -0.35 * s + 0.2, -0.2, -0.1); } },
  work: { low: 1, hold: 1, fn(e, k, a) { const y = -0.5 + 0.32 * e, q = NOW * 5.2, j = Math.max(0, Math.sin(q)), i = Math.floor(q / TAU) % 9; const g = a2P('keypad', -0.02, y, -0.4, 0.62, 0.04, 0); a2Screen(g, 'bomb', a.defuse ? 1 - k : k); a2L(-0.125, y + 0.0, -0.375, 0.15, -0.15, -0.15);
    if (a.defuse) { a2P('cutters', 0.045, y + 0.06 - 0.012 * j, -0.41, -0.5, 0.45, 0); a2R(0.085, y + 0.045 - 0.012 * j, -0.33, 0.1, 0.45, 0.3); } else { a2R(0.02 + (i % 3) * 0.016, y + 0.05 - 0.02 * j, -0.325 + Math.floor(i / 3) * 0.012, -0.05, 0.35, 0.35); if (i !== A2.wi && j > 0.8) { A2.wi = i; try { tone(1200 + i * 60, 0.05, 0.04, 'square'); } catch (e2) {} } } } },
  nail: { low: 1, hold: 1, fn(e) { const q = (NOW * 1.9) % 1, s = q < 0.6 ? a2E(q / 0.6) : 1 - Math.pow((q - 0.6) / 0.4, 2), y = -0.46 + 0.3 * e; a2R(0.12, y + 0.06 * s, -0.4 + 0.05 * s, 0.75 * s - 0.35, 0.15, 0); a2P('hammer', 0.108, y + 0.06 * s + 0.01, -0.405 + 0.05 * s, 0.75 * s - 0.55, 0.15, 0); a2L(-0.1, y + 0.03, -0.46, 0.3, -0.25, 0.3); } },
  hands: { low: 0.9, hold: 1, fn(e) { const s = Math.sin(NOW * 6), y = -0.46 + 0.27 * e; a2L(-0.09, y + 0.014 * s, -0.42 - 0.02 * s, -0.15, -0.15, -0.4); a2R(0.09, y - 0.014 * s, -0.42 + 0.02 * s, -0.15, 0.15, 0.4); } },
  grab: { low: 0, can: 1, fn(e, k) { const s = a2B(0, 0.42, 0.5, 1, k); a2L(-0.2 + 0.11 * s, -0.42 + 0.26 * s, -0.26 - 0.3 * s, 0.1, -0.35 * s, -0.5 * s); } },
  build: { low: 1, hold: 1, fn(e) { const y = -0.52 + 0.34 * e, s = A2.hit > 0 ? Math.sin((1 - A2.hit / 0.3) * Math.PI) : 0; const g = a2P('tablet', -0.17, y + 0.02, -0.42, -0.5, 0.35, 0.05); a2Screen(g, 'build', 0); a2L(-0.285, y + 0.0, -0.395, 0.15, -0.05, -0.1); a2R(0.17, y - 0.03 + 0.04 * s, -0.4 - 0.08 * s, 0.15 - 0.35 * s, 0.15, 0); a2P('hammer', 0.158, y - 0.02 + 0.04 * s, -0.405 - 0.08 * s, -0.05 - 0.75 * s, 0.15, 0); } },
  ladder: { low: 1, hold: 1, fn(e) { const q = P.y * 3.4, l = Math.sin(q), r = -l; const f = (s, v) => [s * 0.15, -0.08 + 0.1 * v, -0.4 + 0.05 * Math.max(0, Math.cos(q) * s)]; const A = f(-1, l), B = f(1, r); a2L(A[0], A[1] - 0.3 * (1 - e), A[2], 0.75, 0.0, 1.2); a2R(B[0], B[1] - 0.3 * (1 - e), B[2], 0.75, 0.0, -1.2); } },
  swim: { low: 1, hold: 1, fn(e) { const mv = clamp(Math.hypot(P.vx, P.vz) / 1.5, 0.25, 1), q = (A2.sq = (A2.sq || 0) + (A2.dt || 0) * (2.2 + 2.4 * mv)), out = 0.5 - 0.5 * Math.cos(q), fw = 0.5 + 0.5 * Math.sin(q + 0.6); for (const s of [-1, 1]) (s < 0 ? a2L : a2R)(s * (0.07 + 0.19 * out), -0.15 - 0.03 * out - 0.3 * (1 - e), -0.3 - 0.22 * fw, 0.12, s * -0.5 * out, s * (0.4 - 0.6 * out)); } },
  zip: { low: 1, hold: 1, fn(e) { const s = Math.sin(NOW * 9) * 0.004, y = 0.13 - 0.4 * (1 - e) + s; a2P('bar', 0, y, -0.36, 0.1, 0, s * 3); a2L(-0.15, y - 0.02, -0.35, 1.15, 0, 1.3); a2R(0.15, y - 0.02, -0.35, 1.15, 0, -1.3); } },
  float: { low: 1, hold: 1, fn(e) { const s = Math.sin(NOW * 2.1) * 0.015, d = (kb('crouch') || pad.crouch) ? 1 : 0; A2.fd = lerp(A2.fd || 0, d, 0.08); const f = A2.fd; for (const q of [-1, 1]) (q < 0 ? a2L : a2R)(q * (0.36 - 0.12 * f), -0.17 - 0.08 * f + q * s - 0.3 * (1 - e), -0.44 + 0.16 * f, 0.15, q * -0.75 + q * f * 0.6, q * 0.15); } },
  crawl: { low: 1, hold: 1, fn(e) { const mv = clamp(Math.hypot(P.vx, P.vz) / 0.6, 0, 1), q = (A2.sq = (A2.sq || 0) + (A2.dt || 0) * 4.2 * mv), a = Math.sin(q); a2L(-0.12, -0.17 - 0.25 * (1 - e) + 0.03 * Math.max(0, Math.cos(q)) * mv, -0.4 - 0.1 * a * mv, 0.15, -0.3, 1.35); a2R(0.14, -0.17 - 0.25 * (1 - e) + 0.03 * Math.max(0, -Math.cos(q)) * mv, -0.4 + 0.1 * a * mv, 0.15, 0.3, -1.35); } },
};
// a short action (once). can = firing, aiming or reloading ends it
function a2Do(k, d) { if (!A2.on || G.state !== 'playing' || !playerAlive()) return; if (A2_ACT[k].can && (isFiring() || G.adsOn || G.reloading || G.nadeHold != null)) return; A2.act = { k, t: 0, d }; }
// what the arms should do now: [name, progress 0..1 or -1, extra]
function a2Want() {
  if (window.A2_FORCE) return [A2_FORCE.k, A2_FORCE.t, A2_FORCE];
  if (!M || !playerAlive() || (G.state !== 'playing' && G.state !== 'paused') || M.infMe || (M.ph && phMeProp())) return null;
  if (typeof BRF !== 'undefined' && BRF.float) return ['float', 0]; if (M.br && M.br.phase === -2) return null;
  if (typeof MV2 !== 'undefined' && MV2.zip) return ['zip', 0]; if (typeof BRFG !== 'undefined' && BRFG.climb) return ['ladder', 0]; if (typeof BRI !== 'undefined' && BRI && BRI.swim) return ['swim', 0];
  if (VH.me) return null; if (P.mantle) return null; if (G.downed) return ['crawl', 0];
  if (M.br && typeof BRL !== 'undefined' && BRL.heal && BRL_HEAL[BRL.heal.h]) return [BRL.heal.h, clamp(BRL.heal.t / BRL_HEAL[BRL.heal.h].t, 0, 1)];
  if (M.br && LT.plateT > 0) return ['plate', clamp(1 - LT.plateT, 0, 1)];
  if (M.hh && HH.build) return ['build', 0];
  if (SQ.revT > 0) return null;   // (reviving has its own hands: brextra.js)
  if (kb('use') || pad.use) {
    if (M.mode === 'snd' && M.snd) { const sn = M.snd; if (sn.plant > 0 && !sn.bomb) return ['work', clamp(sn.plant / 4, 0, 1), {}]; if (sn.defuse > 0 && sn.bomb) return ['work', clamp(sn.defuse / 6, 0, 1), { defuse: 1 }]; }
    if (M.mode === 'zomb' && typeof ZSP !== 'undefined' && /^NAILING/.test(G.interactTxt || '')) return ['nail', 0];
    const b = $('ihold'); if (b && b._on && b.lastChild && b.lastChild.firstChild && parseFloat(b.lastChild.firstChild.style.width) > 0) return ['hands', 0];
  }
  const a = A2.act; if (a) { if (a.t >= a.d || (A2_ACT[a.k].can && a.t > 0.05 && (isFiring() || G.adsOn || G.reloading || G.nadeHold != null))) { A2.act = null; return null; } return [a.k, a.t / a.d]; }
  return null;
}
function a2Tick(dt) {
  if (!A2.on || !a2Build()) return; A2.dt = dt; A2.L.visible = A2.R.visible = false; for (const k in A2.p) A2.p[k].visible = false;
  a2Bits(dt); if (A2.hit > 0) A2.hit = Math.max(0, A2.hit - dt); if (A2.act && G.state === 'playing') A2.act.t += dt;
  if (A2.sw && (A2.sw.to !== gunObjs[G.cur] || !inMatch() || !playerAlive())) a2SwapEnd();
  const w = a2Want(), n = w ? w[0] : ''; if (w) { if (A2.cur !== n) { A2.cur = n; A2.k = 0; A2.cn = 0; } A2.last = w; A2.k = window.A2_FORCE ? 1 : Math.min(1, A2.k + dt * 6); } else { A2.k = Math.max(0, A2.k - dt * 6); if (A2.k <= 0) A2.cur = ''; }
  const D = A2_ACT[A2.cur]; A2.low = D ? D.low * a2E(A2.k) : 0;
  if (D && A2.k > 0 && curScreen !== 'menu') D.fn(a2E(A2.k), A2.last[1], A2.last[2] || {});
  // one pair of hands: the gun's own support hand goes away while the other arms are in use
  const g = gunObjs[G.cur], u = g && g.userData, h = u && (u.handL || u.handRide), want = !(D && A2.k > 0.15); if (A2.hid && (A2.hid !== h || want)) { A2.hid.visible = true; A2.hid = null; } if (h && !want && h.visible) { h.visible = false; A2.hid = h; }
  if (!A2.vm && A2.low > 0 && viewmodel) viewmodel.position.y = -0.17 - 0.5 * A2.low;   // (ladder, zipline: the gun code does not run then)
  A2.vm = 0; a2Drive(dt); a2CrateTick(dt);
}
if (A2.on) { const _a = animateViewmodel; animateViewmodel = function (dt) {
    const r = _a.apply(this, arguments);
    try { A2.vm = 1; a2Gun(dt); a2Swap(dt); { const h = typeof UT !== 'undefined' && UT.held && UT.held.visible ? a2E(UT.heldT) : 0; if (h > 0) { viewmodel.position.y -= 0.16 * h; viewmodel.position.x += 0.05 * h; viewmodel.rotation.x -= 0.25 * h; viewmodel.rotation.z -= 0.35 * h; } }   // a grenade in the hands: the gun hangs lower
      if (A2.low > 0) { const k = A2.low; viewmodel.position.y -= 0.42 * k; viewmodel.rotation.x -= 0.7 * k; viewmodel.position.x += 0.04 * k; } } catch (e) { if (!A2.err) { A2.err = String(e && e.stack || e); reportError(e); } }
    return r;
  }; }
{ const _t = tick; tick = function (dt) { const r = _t.apply(this, arguments); try { a2Tick(typeof dt === 'number' ? Math.min(dt, 0.05) : 0.016); } catch (e) { if (!A2.err) { A2.err = String(e && e.stack || e); reportError(e); } } return r; }; }
{ const _l = loadMap; loadMap = function () { const r = _l.apply(this, arguments); try { if (A2.on) { a2Build(); A2.crates.length = 0; if (!A2_M.r_shell) for (const k of ['shell', 'rifle', 'gren', 'speed']) { const g = a2Round(k); g.visible = false; vmCamera.add(g); } } } catch (e) {} return r; }; }
/* ---------- driving: hands on the wheel / the bars, in the world with the vehicle */
function a2Drive() {
  const v = VH.me; if (!v) { if (A2.dh) { for (const h of A2.dh) h.parent && h.parent.remove(h); A2.dh = null; } return; }
  if (A2.dv !== v || !A2.dh) { if (A2.dh) for (const h of A2.dh) h.parent && h.parent.remove(h); A2.dv = v; const W = v.g.userData.wheel; A2.dh = [a2Hand(true), a2Hand(false)]; for (const h of A2.dh) { h.visible = true; h.traverse(o => { if (o.isMesh) o.castShadow = false; }); v.g.add(h); } }
  const [L, R] = A2.dh, st = v.steer || 0;
  if (v.type === 'cart') { const q = A2.wh = lerp(A2.wh || 0, -st * 0.6, 0.2); for (const [h, s] of [[L, -1], [R, 1]]) { const a = q + (s < 0 ? Math.PI - 0.25 : 0.25), x = Math.cos(a) * 0.17, y = Math.sin(a) * 0.17; h.position.set(x, 1.36 + y * 0.54 + 0.012, -0.62 + -y * 0.84 + 0.02); h.rotation.set(0.25, 0, s * -1.0); } }
  else for (const [h, s] of [[L, -1], [R, 1]]) { h.position.set(s * 0.29, 1.165, -0.665); h.rotation.set(0.35 + (s > 0 && v.spd > 1 ? -0.12 : 0), s * -0.12, s * -1.35); }
}
/* ---------- LAST TOKE crates: the lid swings up, the glow goes out, the empty box sinks away */
function a2CrateOpen(c) {
  const g = c && c.g; if (!g) return; if (!A2.on || !g.userData.lid) { if (g.parent) g.parent.remove(g); return; }
  A2.crates.push({ g, t: 0, y: g.position.y }); try { const o = at(g.position.x, g.position.z, 14); burst(0.09, 700, 0.3, 'bandpass', o); tone(260, 0.12, 0.05, 'sawtooth', 340, o); } catch (e) {}
}
function a2CrateTick(dt) {
  for (let i = A2.crates.length - 1; i >= 0; i--) { const c = A2.crates[i], L = c.g.userData.lid, b = c.g.userData.beam; c.t += dt; const k = clamp(c.t / 0.38, 0, 1); L.rotation.x = -1.95 * (1 - Math.pow(1 - k, 3)) + (k >= 1 ? 0.12 * Math.sin((c.t - 0.38) * 16) * Math.exp(-(c.t - 0.38) * 7) : 0); if (b) { b.material.opacity = 0.12 * (1 - k); b.visible = k < 1; }
    if (c.t > 3) c.g.position.y = c.y - (c.t - 3) * 0.6; if (c.t > 4.2 || !c.g.parent) { if (c.g.parent) c.g.parent.remove(c.g); A2.crates.splice(i, 1); } }
}
/* ---------- what sets the short actions off */
if (A2.on) {
  const after = (f, fn) => function () { const s = fn.b ? fn.b() : 0, r = f.apply(this, arguments); try { fn.a(s, r, arguments); } catch (e) {} return r; };
  const cash = () => (G.points | 0) + (typeof LT !== 'undefined' ? LT.cash | 0 : 0), grab = { b: cash, a: s => { if (cash() < s) a2Do('grab', 0.42); } }, always = { a: () => a2Do('grab', 0.42) };
  stkUse = after(stkUse, { b: () => STK.have.length, a: s => { if (STK.have.length < s) a2Do('streak', 0.95); } });
  fuUse = after(fuUse, { b: () => FU.charge, a: s => { if (s >= 1 && FU.charge < 1) a2Do('field', 0.6); } });
  brOpen = after(brOpen, { a: (s, r, a) => { if (a[1] === 'player') a2Do('grab', 0.42); } });
  brlTake = after(brlTake, always); p87FireToggle = after(p87FireToggle, { b: () => P87.fmT, a: s => { if (P87.fmT > s) A2.fm = 0.28; } });
  zombBuyBox = after(zombBuyBox, grab); zombBuyAmmo = after(zombBuyAmmo, grab); zwbBuy = after(zwbBuy, grab); zdBuy = after(zdBuy, grab); ltBuy = after(ltBuy, grab);
  hhCacheOpen = after(hhCacheOpen, always); hhPlotUse = after(hhPlotUse, always); hhPlace = after(hhPlace, { a: (s, r) => { if (r) A2.hit = 0.3; } });
  const _tm = toMenu; toMenu = function () { try { a2SwapEnd(); A2.act = null; A2.k = 0; A2.low = 0; a2Drive(0); } catch (e) {} return _tm.apply(this, arguments); };
}
window.A2_GET = () => A2;
