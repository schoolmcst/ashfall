/* ================================================================== 1.2.188 (owner: "think of more small details that big games have" -> "do all").
   Part A: gun handling + movement + bots.
   1 SLIDE LOCK: the pistol slide already locked back when empty (game1.js); now it clicks onto the slide stop as the last round goes.
   2 SIGHTS IN THE LIGHT: red dots / holo reticles glow brighter in the dark and wash out a little when you face the sun.
   3 SCOPE SHADOW: a dark edge drifts across the scope while you move or sway and clears when you settle.
   4 LASER BEAMS: lasers draw a beam through smoke, rain, snow and dusty rooms - bots carrying lasers too.
   5 HOT BARREL IN THE RAIN: rain hisses and steams on a barrel that has just fired a long burst.
   6 OUT OF AMMO: when the gun is bone dry, pulling the trigger quick-draws the next gun with ammo (half the swap time).
   7 BLAST STAGGER: a big explosion close by makes you stumble (tilt, slowed for a moment).
   8 SOFT BUMPING: walking into a team-mate nudges you both aside.
   9 SLIDE SPARKS: slides throw sparks on metal and dust on everything else, with a scrape that matches the floor.
   10 BOTS OPEN DOORS: bots bang hinged doors open as they walk through.
   11 FLASHED BOTS: a stunned bot covers its eyes and sprays blind.
   12 HAND SIGNALS: a bot team-mate who sees your ping answers with a raised hand and a nod.
   window.P88_GET. */
const P88 = { stag: 0, stagDir: 1, slT: 0, slSnd: 0, beams: [], bmT: 0, hissT: 0, qd: 0, ss: null, ssK: 0, n: { lock: 0, qd: 0, stag: 0, bump: 0, spark: 0, door: 0, blind: 0, sig: 0, hiss: 0, beam: 0 } };
function p88El(id, html, parent) { let d = $(id); if (!d) { d = document.createElement('div'); d.id = id; if (html) d.innerHTML = html; (parent || document.body).appendChild(d); } return d; }

/* ---------- 1 SLIDE LOCK click */
{ const _sh = shoot; shoot = function () {
    const w = WEAPONS[G.cur], a0 = w ? w.ammo : 0, r = _sh.apply(this, arguments);
    try { if (w && a0 > 0 && w.ammo === 0 && w.def && w.def.cat === 'pi' && gunObjs[G.cur] && gunObjs[G.cur].userData.slide) { P88.n.lock++; tone(2400, 0.02, 0.07, 'square', 1500, { delay: 0.05 }); burst(0.03, 4200, 0.06, 'highpass', { delay: 0.055 }); } } catch (e) {}
    return r; }; }

/* ---------- 2 SIGHTS IN THE LIGHT */
const _p88F = new THREE.Vector3(), _p88S = new THREE.Vector3();
function p88Light() {
  const night = (typeof GL !== 'undefined' ? GL.night : 0) || 0, ind = (typeof GL !== 'undefined' ? GL.indoor : 0) || 0;
  let face = 0; try { camera.getWorldDirection(_p88F); _p88S.copy(sun.position).sub(sun.target.position).normalize(); face = Math.max(0, _p88F.dot(_p88S)); face = face * face * (1 - night) * (1 - ind); } catch (e) {}
  return clamp(0.25 + night * 0.75 + ind * 0.35 - face * 0.7, 0, 1);   // 0 = bright sun in the face, 1 = dark
}
function p88Dots() {
  const g = gunObjs[G.cur]; if (!g || !g.userData.dots || !g.userData.dots.length) return;
  const dk = p88Light(), op = 0.62 + 0.38 * dk, sc = 0.9 + 0.35 * dk; P88.dotK = dk;
  for (const m of g.userData.dots) { if (m.material && m.material.transparent) m.material.opacity = op; m.scale.setScalar(sc); }
}

/* ---------- 3 SCOPE SHADOW */
function p88Scope(d) {
  const sc = $('scope'); if (!sc) return; const s = p88El('p88Ss', '', sc);
  const on = !!G.scoped; if (!on) { if (P88.ssK) { P88.ssK = 0; s.style.opacity = 0; } return; }
  const sp = Math.hypot(P.vx || 0, P.vz || 0), sw = Math.hypot(G.swayX || 0, G.swayY || 0);
  const want = clamp(sp / 4 * 0.8 + sw * 22 + (P.onGround ? 0 : 0.6), 0, 1); P88.ssK += (want - P88.ssK) * clamp(d * 6, 0, 1);
  const ox = clamp((G.swayX || 0) * 900 + (P.vx || 0) * Math.cos(P.yaw) * 2.2 - (P.vz || 0) * Math.sin(P.yaw) * 2.2, -9, 9) * P88.ssK, oy = clamp(-(G.swayY || 0) * 900 + (P.onGround ? 0 : 4), -9, 9) * P88.ssK;
  s.style.opacity = P88.ssK.toFixed(3); s.style.background = `radial-gradient(circle at ${(50 + ox).toFixed(2)}% ${(50 + oy).toFixed(2)}%,transparent 0,transparent ${(30 - 6 * P88.ssK).toFixed(1)}vmin,rgba(0,0,0,.92) ${(33 - 4 * P88.ssK).toFixed(1)}vmin)`;
}

/* ---------- 4 LASER BEAMS */
function p88Murky(a, b) {
  try { if (typeof AMB !== 'undefined' && /rain|snow|storm|dust|sand/.test(AMB.kind || '') && GL.indoor < 0.5) return 0.55; } catch (e) {}
  try { if (GL.indoor > 0.5 && GA && GA.dust && GA.dust.parent) return 0.35; } catch (e) {}
  try { for (const c of SMK.clouds) { if (c.t > c.life - 1) continue; for (let k = 0; k <= 4; k++) { const u = k / 4, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; if (Math.hypot(x - c.x, z - c.z) < c.R) return 0.9; } } } catch (e) {}
  return 0;
}
function p88Beam(i) {
  if (!P88.beams[i]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.geometry.rotateX(Math.PI / 2); m.geometry.translate(0, 0, 0.5); m.frustumCulled = false; m.visible = false; scene.add(m); P88.beams[i] = m; }
  return P88.beams[i];
}
const _p88A = new THREE.Vector3(), _p88B = new THREE.Vector3(), _p88R = new THREE.Raycaster();
function p88Beams() {
  let n = 0; const put = (a, b, k) => { const m = p88Beam(n++); m.position.copy(a); const L = a.distanceTo(b); if (L < 0.2) { m.visible = false; return; } m.scale.set(1, 1, L); m.lookAt(b); m.material.opacity = 0.32 * k; m.visible = true; P88.n.beam++; };
  try {
    if (typeof laserDot !== 'undefined' && laserDot && laserDot.visible) {
      camera.getWorldDirection(_p88F); _p88A.copy(camera.position).addScaledVector(_p88F, 0.35); _p88S.set(1, 0, 0).applyQuaternion(camera.quaternion); _p88A.addScaledVector(_p88S, 0.09); _p88A.y -= 0.12;
      const k = p88Murky(_p88A, laserDot.position); if (k > 0) put(_p88A, laserDot.position, k);
    }
    if (M && inMatch()) for (const e of enemies) {
      if (n >= 6) break; if (!e.entry || e.hp <= 0 || !e.atts || e.atts.underbarrel !== 'laser' || !e.group.visible) continue;
      const p = e.group.position; if (Math.hypot(p.x - P.x, p.z - P.z) > 45) continue;
      try { enemyMuzzle(e, _p88A); } catch (er) { _p88A.set(p.x, p.y + 1.35, p.z); }
      const yaw = e.group.rotation.y; _p88F.set(Math.sin(yaw), 0, Math.cos(yaw)); if (e.tgt) { const t = e.tgt === 'P' ? { x: P.x, y: P.y + 1.2, z: P.z } : e.tgt.group ? { x: e.tgt.group.position.x, y: e.tgt.group.position.y + 1.2, z: e.tgt.group.position.z } : null; if (t) _p88F.set(t.x - _p88A.x, t.y - _p88A.y, t.z - _p88A.z).normalize(); }
      _p88R.set(_p88A, _p88F); _p88R.far = 40; const h = wallMeshes.length ? _p88R.intersectObjects(wallMeshes, false)[0] : null; _p88B.copy(_p88A).addScaledVector(_p88F, h ? h.distance : 40);
      const k = p88Murky(_p88A, _p88B); if (k > 0) put(_p88A, _p88B, k * 0.8);
    }
  } catch (e) {}
  for (let i = n; i < P88.beams.length; i++) P88.beams[i].visible = false;
}

/* ---------- 5 HOT BARREL IN THE RAIN */
function p88Hiss(d) {
  if ((P88.hissT -= d) > 0) return; P88.hissT = 0.18;
  let rain = false; try { rain = /rain|storm/.test(AMB.kind || '') && GL.indoor < 0.35; } catch (e) {}
  const heat = typeof GFL !== 'undefined' ? GFL.heat || 0 : 0, recent = typeof GFL !== 'undefined' ? G.time - (GFL.lastShot || -9) : 9;
  if (!rain || heat < 5 || recent > 4 || recent < 0.12) return;
  P88.n.hiss++; const k = clamp(heat / 20, 0.3, 1) * clamp(1 - recent / 4, 0, 1);
  try { burst(0.16, 6200, 0.03 * k, 'highpass'); if (Math.random() < 0.4) tone(rnd(5200, 7400), 0.03, 0.006 * k, 'sine'); } catch (e) {}
  if (!G.noRender) { camera.getWorldDirection(_p88F); _p88S.set(1, 0, 0).applyQuaternion(camera.quaternion); const x = camera.position.x + _p88F.x * 0.7 + _p88S.x * 0.12, y = camera.position.y - 0.12 + _p88F.y * 0.7, z = camera.position.z + _p88F.z * 0.7 + _p88S.z * 0.12;
    puff(x, y, z, { color: 0xe8eef2, size: 0.05, grow: 0.5, life: 0.9, vy: 0.45, vx: rnd(-0.1, 0.1), vz: rnd(-0.1, 0.1), op: 0.3 * k, minor: 1 }); }
}

/* ---------- 6 OUT OF AMMO quick-draw */
function p88QuickDraw() {
  const w = WEAPONS[G.cur]; if (!w || w.ammo > 0 || w.reserve > 0 || G.reloading || G.swapT > 0 || !isFiring()) { if (!isFiring()) P88.qd = 0; return; }
  if (P88.qd) return; P88.qd = 1;
  let j = -1; for (let i = 1; i < WEAPONS.length; i++) { const k = (G.cur + i) % WEAPONS.length, o = WEAPONS[k]; if (o && (o.ammo > 0 || o.reserve > 0)) { j = k; break; } }
  if (j < 0) return;
  switchWeapon(j); G.swapT *= 0.5; G.fireT = Math.min(G.fireT, G.swapT); P88.n.qd++;
  try { popScore('OUT OF AMMO', 'p88oa'); tone(900, 0.04, 0.05, 'square', 600); burst(0.06, 2400, 0.08, 'bandpass', { delay: 0.04 }); } catch (e) {}
}

/* ---------- 7 BLAST STAGGER */
{ const _ex = explode; explode = function (p, src, R = 8) {
    try { if (p && G.state === 'playing' && !(M && M.br && M.br.phase < 0)) { const dp = Math.hypot(P.x - p.x, (P.y + 1) - (p.y || 0), P.z - p.z), reach = Math.max(5, R * 1.25);
      if (dp < reach && dp > 0.3) { let clear = true; try { clear = blastClear(p, P.x, P.y + 1, P.z); } catch (e) {} if (clear) { const k = clamp(1 - dp / reach, 0.2, 1); P88.stag = Math.max(P88.stag, 0.45 + k * 0.5); P88.stagK = Math.max(P88.stagK || 0, k);
        const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw); P88.stagDir = ((P.x - p.x) * rx + (P.z - p.z) * rz) >= 0 ? 1 : -1; P88.n.stag++; } } } } catch (e) {}
    return _ex.apply(this, arguments); }; }
{ const _u = updatePlayer; updatePlayer = function (dt) {
    const r = _u.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      if (P88.stag > 0 && G.state === 'playing') {
        P88.stag = Math.max(0, P88.stag - d); const k = (P88.stagK || 0.5) * Math.min(1, P88.stag / 0.35);
        P.vx *= 1 - clamp(d * 9 * k, 0, 0.9); P.vz *= 1 - clamp(d * 9 * k, 0, 0.9);
        camera.rotateZ(Math.sin(P88.stag * 9) * 0.05 * k * P88.stagDir + 0.04 * k * P88.stagDir); camera.rotateX(-0.02 * k * Math.sin(P88.stag * 7));
        if (P88.stag <= 0) P88.stagK = 0;
      }
      p88Bump(d); p88Slide(d);
    } catch (e) {}
    return r; }; }

/* ---------- 8 SOFT BUMPING */
function p88Bump(d) {
  if (G.state !== 'playing' || !M || !inMatch()) return;
  for (const e of enemies) {
    if (!e.entry || e.net || e.hp <= 0 || e.downed || !isFriend(e)) continue;
    const p = e.group.position, dx = p.x - P.x, dz = p.z - P.z, L = Math.hypot(dx, dz); if (L > 0.72 || L < 0.001 || Math.abs(p.y - P.y) > 1.2) continue;
    const push = (0.72 - L) * 0.5, nx = dx / L, nz = dz / L;
    P.x -= nx * push * 0.6; P.z -= nz * push * 0.6; p.x += nx * push * 1.2; p.z += nz * push * 1.2;
    try { resolve(p, 0.4, p.y); } catch (er) {}
    if (!e.p88bt || M.t - e.p88bt > 1.2) { e.p88bt = M.t; P88.n.bump++; try { burst(0.07, 900, 0.05, 'bandpass'); } catch (er) {} }
  }
}

/* ---------- 9 SLIDE SPARKS */
function p88Slide(d) {
  if (!((P.slideT || 0) > 0) || !P.onGround || G.state !== 'playing') { P88.slSurf = null; return; }
  const sp = Math.hypot(P.vx, P.vz); if (sp < 3) return;
  if (!P88.slSurf) { try { P88.slSurf = gfSurf(P.x, P.z, P.y); } catch (e) { P88.slSurf = 'x'; } }
  const metal = P88.slSurf === 'metal', wood = P88.slSurf === 'wood';
  if ((P88.slSnd -= d) <= 0) { P88.slSnd = 0.1; try { burst(0.13, metal ? 4200 : wood ? 900 : 1800, (metal ? 0.07 : 0.05) * clamp(sp / 7, 0.4, 1), 'bandpass'); if (metal) tone(rnd(3000, 4200), 0.05, 0.012, 'triangle'); } catch (e) {} }
  if ((P88.slT -= d) > 0 || G.noRender) return; P88.slT = 0.05; P88.n.spark++;
  const bx = P.x - (P.vx / sp) * 0.2, bz = P.z - (P.vz / sp) * 0.2;
  if (metal) { try { chunks('spark', new THREE.Vector3(bx, P.y + 0.05, bz), 3, 2.6, 0.12); } catch (e) {} }
  else puff(bx + rnd(-0.15, 0.15), P.y + 0.05, bz + rnd(-0.15, 0.15), { color: wood ? 0x8a7458 : 0xa09684, size: 0.18, grow: 1.1, life: 0.8, vy: 0.3, vx: -P.vx * 0.08, vz: -P.vz * 0.08, op: 0.32, minor: 1 });
}

/* ---------- 10 BOTS OPEN DOORS */
function p88BotDoors(d) {
  if (typeof MPL === 'undefined' || !MPL.doors || !MPL.doors.length || !M) return;
  for (const o of MPL.doors) {
    if ((o.p88k || 0) > 0) { o.p88k -= d; continue; }
    for (const e of enemies) {
      if (!e.group || e.hp <= 0 || e.dead) continue; const p = e.group.position; if (Math.abs(p.y - o.y) > 1.5) continue;
      const dist = Math.hypot(p.x - o.cx, p.z - o.cz); if (dist > 1.1) continue;
      const mv = Math.hypot(p.x - (e._p88x === undefined ? p.x : e._p88x), p.z - (e._p88z === undefined ? p.z : e._p88z)); if (mv < 0.02) continue;
      o.v -= e.zombie ? 5 : 8; o.p88k = 1.6; P88.n.door++;
      try { const s = at(o.cx, o.cz, 12); burst(0.1, 600, 0.22, 'lowpass', s); tone(170, 0.14, 0.08, 'square', 80, s); } catch (er) {}
      break;
    }
  }
  for (const e of enemies) if (e.group) { e._p88x = e.group.position.x; e._p88z = e.group.position.z; }
}

/* ---------- 11 FLASHED BOTS + 12 HAND SIGNALS (poses) */
{ const _ae = animEnemy; animEnemy = function (e, dt, sp) {
    _ae.apply(this, arguments);
    try { const r = e.rig; if (!r || e.zombie || e.dog) return;
      const fl = e.stunT > 0 && e.hp > 0 ? 1 : 0; e.p88fk = (e.p88fk || 0) + (fl - (e.p88fk || 0)) * Math.min(1, dt * 8);
      if (e._anSk) return;   // 1.2.190: no pose on frames the animation was skipped (it would pile up)
      if (e.p88fk > 0.02) { const k = e.p88fk; if (r.armL) r.armL.rotation.x -= 1.5 * k; if (r.elL) r.elL.rotation.x -= 1.2 * k; if (r.head) { r.head.rotation.x += 0.35 * k; r.head.rotation.y += Math.sin(NOW * 9 + (e.phase0 || 0)) * 0.25 * k; } if (r.torso) r.torso.rotation.x += 0.18 * k; }
      if (e.p88sig > 0) { e.p88sig -= dt; const k = Math.sin(clamp(1 - e.p88sig / 1.3, 0, 1) * Math.PI); if (r.armL) { r.armL.rotation.x -= 2.4 * k; r.armL.rotation.z -= 0.3 * k; } if (r.elL) r.elL.rotation.x -= 0.4 * k; if (r.head) r.head.rotation.x += Math.sin(k * Math.PI * 2) * 0.22 * k; }
    } catch (er) {}
  }; }
function p88Blind(d) {
  if (!M || !inMatch()) return;
  for (const e of enemies) {
    if (!e.entry || e.net || e.hp <= 0 || !(e.stunT > 0) || e.downed) continue;
    if ((e.p88bl = (e.p88bl || 0) - d) > 0) continue; e.p88bl = rnd(0.12, 0.3);
    if (Math.random() < 0.45) continue;
    const from = new THREE.Vector3(); try { enemyMuzzle(e, from); } catch (er) { from.set(e.group.position.x, e.group.position.y + 1.3, e.group.position.z); }
    const yaw = e.group.rotation.y + rnd(-0.9, 0.9), to = from.clone().add(new THREE.Vector3(Math.sin(yaw) * 30, rnd(-2, 6), Math.cos(yaw) * 30));
    try { if (!e.stealth) addTracer(from, to, 0.05, 0.02); e.rig.flash.visible = !e.stealth; e.flashT = 0.06; sfx.enemy(at(e.group.position.x, e.group.position.z, 20)); } catch (er) {}
    P88.n.blind++;
  }
}
{ const _pa = pingAdd; pingAdd = function (o, who, quiet) {
    const p = _pa.apply(this, arguments);
    try { if (p && who === 'me' && M && inMatch()) { let best = null, bd = 30; for (const e of enemies) { if (!e.entry || e.net || !isFriend(e) || e.hp <= 0 || e.downed || e.tgt) continue; const q = e.group.position, dd = Math.hypot(q.x - P.x, q.z - P.z); if (dd < bd) { let ok = true; try { ok = gridClear(q.x, q.z, P.x, P.z, q.y, P.y); } catch (er) {} if (ok) { bd = dd; best = e; } } }
        if (best) { best.p88sig = 1.3; P88.n.sig++; try { const s = at(best.group.position.x, best.group.position.z, 10); tone(520, 0.06, 0.04, 'triangle', 640, Object.assign({}, s, { delay: (s.delay || 0) + 0.25 })); } catch (er) {} } } } catch (er) {}
    return p; }; }

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      if (M && G.state === 'playing') { p88QuickDraw(); p88Hiss(d); p88BotDoors(d); p88Blind(d); }
      if (M && !G.noRender) { p88Dots(); p88Scope(d); p88Beams(); }
    } catch (e) { if (!P88.err) { P88.err = 1; reportError(e); } }
    return r; }; }
{ const _l = leaveGame; leaveGame = function () {
    try { P88.stag = 0; P88.stagK = 0; P88.qd = 0; for (const b of P88.beams) b.visible = false; const s = $('p88Ss'); if (s) s.style.opacity = 0; P88.ssK = 0; } catch (e) {}
    return _l.apply(this, arguments); }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p88Ss{position:absolute;inset:0;pointer-events:none;opacity:0}
.pop.p88oa,#pop .p88oa{color:#ffb36a}`;
  document.head.appendChild(st);
})();
window.P88_GET = () => P88;
