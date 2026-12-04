/* ================================================================== ROOM LIFE (1.2.155)
   The back room and the lobby feel lived in (owner: "do it all"):
   - THE CAT: a stray (RL.cat) wanders the back-room floor between spots, stops, sits and washes, tail swishing, eyes
     catching the light. It is on the room's layer (MD_L), so it only draws in the menu / lobby.
   - CHANNEL FLIPS: every 9-16 s one camera-feed CRT bursts to static with a click and comes back on another feed
     (mdApplyLights wrapper: it sets cm.snow every frame, so ours goes after it).
   - SQUAD IDLES: in the lobby every soldier now and then checks the mag, shoulders the gun for a second, shifts weight
     or looks back over the shoulder (lrTick wrapper; the reload pose and e.aim drive the hands, so they stay on the gun).
   ================================================================== */
const RL = { cat: null, flipT: 6, flip: null };
const RL_SPOTS = [[-2.3, -2.6], [2.9, -3.1], [1.9, -1.6], [-1.2, -3.6], [3.3, -1.2], [-2.6, -1.0], [0.9, -2.9]];
function rlCatBuild() {
  const g = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ color: 0x2a2522, roughness: 0.95 }), belly = new THREE.MeshStandardMaterial({ color: 0x4a403a, roughness: 0.95 });
  const sp = (r, sx, sy, sz, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m || fur); o.scale.set(sx, sy, sz); o.castShadow = true; return o; };
  const body = new THREE.Group(); body.position.y = 0.2; g.add(body);
  const torso = sp(0.1, 1, 0.95, 2.3); body.add(torso); const chest = sp(0.085, 1, 1, 1, belly); chest.position.set(0, -0.025, 0.14); body.add(chest);
  const head = new THREE.Group(); head.position.set(0, 0.11, 0.24); body.add(head);
  head.add(sp(0.075, 1.1, 0.95, 1)); const muz = sp(0.035, 1.2, 0.8, 0.9, belly); muz.position.set(0, -0.025, 0.06); head.add(muz);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 4), fur); ear.position.set(s * 0.045, 0.07, -0.005); ear.rotation.z = -s * 0.25; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fe060, toneMapped: false })); eye.position.set(s * 0.03, 0.012, 0.066); eye.name = 'eye'; head.add(eye);
  }
  const legs = [];
  for (const [x, z] of [[-0.055, 0.15], [0.055, 0.15], [-0.055, -0.15], [0.055, -0.15]]) {
    const L = new THREE.Group(); L.position.set(x, -0.03, z); body.add(L);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.17, 8), fur); m.position.y = -0.085; m.castShadow = true; L.add(m);
    const paw = sp(0.022, 1, 0.6, 1.3, belly); paw.position.set(0, -0.17, 0.01); L.add(paw); legs.push(L);
  }
  const tail = []; let par = body;
  for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.set(0, i ? 0 : 0.04, i ? 0.05 : -0.22); par.add(s);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014 - i * 0.0012, 0.016 - i * 0.0012, 0.055, 6), fur); m.rotation.x = Math.PI / 2; m.position.z = -0.027; s.add(m); s.position.z = i ? -0.05 : -0.22; tail.push(s); par = s; }
  g.traverse(o => o.layers.set(MD_L)); MD.g.add(g);
  return { g, body, head, legs, tail, torso, x: RL_SPOTS[0][0], z: RL_SPOTS[0][1], yaw: 0, to: 1, st: 'sit', t: 3, ph: 0, sit: 1 };
}
function rlCatTick(dt) {
  if (!RL.cat) RL.cat = rlCatBuild();
  const c = RL.cat; c.t -= dt;
  if (c.st === 'walk') {
    const [tx, tz] = RL_SPOTS[c.to], dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz); let dy = want - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.yaw += dy * Math.min(1, dt * 4);
    const v = 0.42 * Math.max(0.2, Math.cos(dy)); c.x += Math.sin(c.yaw) * v * dt; c.z += Math.cos(c.yaw) * v * dt; c.ph += dt * 9;
    c.sit = Math.max(0, c.sit - dt * 3);
    if (d < 0.12) { c.st = Math.random() < 0.6 ? 'sit' : 'stand'; c.t = 3 + Math.random() * 6; }
  } else {
    c.sit = c.st === 'sit' ? Math.min(1, c.sit + dt * 2) : Math.max(0, c.sit - dt * 3);
    if (c.t <= 0) { let n; do n = (Math.random() * RL_SPOTS.length) | 0; while (n === c.to); c.to = n; c.st = 'walk'; }
  }
  c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.yaw;
  const w = c.st === 'walk' ? 1 : 0, s = c.sit, T = MD.t;
  c.legs.forEach((L, i) => { L.rotation.x = w * Math.sin(c.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 + (i > 1 ? s * -1.3 : s * 0.15); });
  c.body.rotation.x = -s * 0.62; c.body.position.y = 0.2 - s * 0.03 + w * Math.abs(Math.sin(c.ph)) * 0.008; c.body.position.z = -s * 0.04;
  c.head.rotation.x = s * 0.55 + (c.st === 'sit' && Math.sin(T * 0.7) > 0.85 ? 0.45 : 0);   // now and then a wash
  c.head.rotation.y = Math.sin(T * 0.37) * 0.5 * (1 - w);
  c.tail.forEach((sgm, i) => { sgm.rotation.x = (i ? 0.25 : -0.9 + s * 1.2) + Math.sin(T * 1.7 + i * 0.6) * 0.06; sgm.rotation.y = Math.sin(T * (w ? 3 : 1.2) - i * 0.5) * (0.18 + i * 0.04); });
  const blink = (Math.sin(T * 0.9) > 0.985) ? 0.1 : 1; c.head.children.forEach(o => { if (o.name === 'eye') o.scale.y = blink; });
}
/* ---------- channel flips */
function rlFlipTick(dt) {
  if (!MD.cams || MD.cams.length < 2 || MD.intro != null) return;
  if (RL.flip) { RL.flip.t -= dt; if (RL.flip.t <= 0) { const a = RL.flip.cm, b = MD.cams.find(x => x !== a && x.kind === RL.flip.k); if (b) b.kind = a.kind; a.kind = RL.flip.k; RL.flip = null; } return; }
  if ((RL.flipT -= dt) > 0) return;
  RL.flipT = 9 + Math.random() * 7; const cm = MD.cams[(Math.random() * MD.cams.length) | 0];
  let k; do k = (Math.random() * 4) | 0; while (k === cm.kind && MD.cams.length > 1);
  RL.flip = { cm, k, t: 0.35 }; try { tone(1800, 0.03, 0.03, 'square'); } catch (e) {}
}
const _rlLights = mdApplyLights;
mdApplyLights = function (t) { const r = _rlLights.apply(this, arguments); if (RL.flip) RL.flip.cm.snow = true; return r; };
const _rlMdTick = mdTick;
mdTick = function (dt) { const r = _rlMdTick.apply(this, arguments); try { if (MD.on && MD.built && MD.g) { rlCatTick(dt); rlFlipTick(dt); } } catch (e) { reportError(e); } return r; };
/* ---------- squad idles in the lobby */
const RL_IDLE = ['mag', 'shoulder', 'shift', 'look'];
const _rlLr = lrTick;
lrTick = function (dt) {
  try {
    for (const e of LR.sq || []) {
      if (e.idleT == null) e.idleT = 2 + Math.random() * 5;
      e.idleT -= dt;
      if (e.idleT <= 0 && !e.idle) { e.idle = RL_IDLE[(Math.random() * RL_IDLE.length) | 0]; e.idleD = e.idle === 'mag' ? 1.8 : e.idle === 'shoulder' ? 1.6 : 2.4; e.idleP = 0;
        if (e.idle === 'mag') { e.reloadDur = 1.8; e.reloadT = 1.8; e.reloadSnd = true; } }
      if (e.idle) { e.idleP += dt / e.idleD; if (e.idleP >= 1) { e.idle = null; e.aim = 0; e.idleT = 4 + Math.random() * 6; } }
      if (e.idle === 'shoulder') e.aim = Math.sin(Math.min(1, e.idleP) * Math.PI);
    }
  } catch (err) {}
  const r = _rlLr.apply(this, arguments);
  try {
    for (const e of LR.sq || []) { if (!e.idle || !e.rig) continue; const k = Math.sin(Math.min(1, e.idleP) * Math.PI);
      if (e.idle === 'shift') { e.rig.hips.position.x = 0.035 * k; e.rig.hips.rotation.z = -0.05 * k; e.rig.torso.rotation.z = 0.06 * k; }
      if (e.idle === 'look') e.rig.head.rotation.y += 0.85 * k; }
  } catch (err) {}
  return r;
};
window.RL_GET = () => RL;
