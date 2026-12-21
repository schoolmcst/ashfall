/* ================================================================== 1.2.184 (owner: "think of small details that other big games have to make mine feel a lot
   better" -> "do all and add a count down in the game before it starts make it noticeable"). Part A: the countdown, gun feel, your body.
   COUNTDOWN: every match (not LAST TOKE / HORDE / zombies / campaign / range) holds 3 more seconds after the loading screen (or
   the fly-in / class pick) with a big 3 - 2 - 1 - GO in the middle of the screen: ring draining, number punch, beeps rising,
   screen edge pulse, the mode and map above it. Online the class pick closes when the countdown starts. CD_OFF turns it off
   (run.js / mp_lib set it unless CD_ON).
   1 ONE IN THE CHAMBER: a reload before the mag is empty gives magSize + 1 (not shotguns with pellets, launchers, revolvers).
   2 THE OLD MAG FALLS: on your reload the empty mag drops out of the gun into the world, clanks by surface and stays 25 s.
   3 GUN DIPS AT TEAMMATES: aiming at a friend within 7 m lowers the gun and it will not fire.
   4 RAISE: the gun comes up from below the screen after a spawn, the match start and a mantle.
   5 MOUNT: aim at a ledge (window sill, wall top, crate) at chest height while standing still -> MOUNTED: recoil x0.55, no
     sway; a small icon under the crosshair.
   6 WET GUN: in rain or after swimming drops bead on the gun and run back, the gun goes glossy; dries in 20 s.
   14 YOUR LEGS + SHADOW: your own soldier (your look, your gun) stands where you are: it always casts your shadow and you
   see your legs when you look down (S.p184Body).
   15 HANDS ON THE LEDGE: both hands grab the ledge while you mantle.
   16 OUT OF BREATH: after a 3 s+ sprint you pant; aiming right after shakes a little.
   17 PAIN: grunts when hit, a gasp once you drop under 30 hp.
   18 FLASH ARM: a stun you looked at brings your arm up over your eyes.
   window.P84_GET. */
const P84 = { cd: { n: -1, on: false, go: 0, ext: 3 }, mags: [], dip: 0, raise: 0, mount: 0, mountOn: false, wet: 0, drops: [], body: null, bodyG: null,
  mantleH: null, wasMantle: false, sprintT: 0, breath: 0, ph: 0, hurtT: 0, lowSaid: false, arm: null, armT: 0, armD: 1, prevSin: [0, 0] };
if (S.p184Body === undefined) S.p184Body = true;
if (S.p184Cd === undefined) S.p184Cd = true;
try {
  SCHEMA.GAMEPLAY.push({ k: 'p184Cd', t: 'toggle', name: 'MATCH COUNTDOWN', hint: 'A big 3 - 2 - 1 - GO before every match starts' });
  SCHEMA.GAMEPLAY.push({ k: 'p184Body', t: 'toggle', name: 'YOUR LEGS + SHADOW', hint: 'See your own legs when you look down and your shadow on the ground' });
} catch (e) {}

/* ---------- COUNTDOWN */
function p84CdWanted() {
  if (window.CD_OFF || !S.p184Cd || !M || !M.def || G.bench) return false;
  if (M.br || M.hh || ['range', 'camp', 'surv', 'zomb', 'zombies'].includes(M.mode) || (typeof Z !== 'undefined' && Z.on)) return false;
  return true;
}
{ const _h = matchHold; matchHold = function () {
    const r = _h.apply(this, arguments);
    try { P84.cd.on = p84CdWanted(); P84.cd.n = -1; if (P84.cd.on) G.holdT += P84.cd.ext; P84.raise = 0; P84.mid = (P84.mid || 0) + 1; } catch (e) { P84.cd.on = false; }
    return r;
  }; }
function p84CdDom() {
  let o = $('cdOv'); if (o) return o;
  o = document.createElement('div'); o.id = 'cdOv';
  o.innerHTML = `<div class="cd-edge"></div><div class="cd-box"><small class="cd-top">MATCH STARTS IN</small><div class="cd-ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="88"/><circle class="fg" cx="100" cy="100" r="88"/></svg><b class="cd-n">3</b></div><div class="cd-mode"></div><div class="cd-map"></div></div>`;
  document.body.appendChild(o); return o;
}
function p84CdBeep(n) {
  try { if (n > 0) { tone(520 + (3 - n) * 180, 0.16, 0.12, 'square'); tone(260 + (3 - n) * 90, 0.22, 0.08, 'triangle'); burst(0.1, 2400, 0.05, 'highpass'); }
    else { tone(1040, 0.5, 0.13, 'square', 1560); tone(520, 0.6, 0.1, 'sawtooth', 780); burst(0.45, 900, 0.12, 'lowpass'); } } catch (e) {}
  try { rumble(n > 0 ? 0.25 : 0.8, n > 0 ? 0.1 : 0.5, n > 0 ? 90 : 260); } catch (e) {}
}
function p84CdTick() {
  const c = P84.cd, o = $('cdOv');
  const show = c.on && G.holdT > 0 && G.holdT <= c.ext && G.state === 'playing' && !(G.loadT > 0) && !(typeof FLY !== 'undefined' && FLY.on && FLY.t < FLY_T.END);
  if (show) {
    if (curScreen === 'classpick') { try { showScreen(null); lockPointer(); } catch (e) {} }
    const el = p84CdDom(), n = Math.ceil(G.holdT), frac = G.holdT - Math.floor(G.holdT);
    if (n !== c.n) {
      c.n = n; el.querySelector('.cd-n').textContent = n; el.dataset.n = n;
      const m = MAPS[curMap] || {}; el.querySelector('.cd-mode').textContent = M.def.name.replace(/^ONLINE /, ''); el.querySelector('.cd-map').textContent = (m.name || '').toUpperCase();
      el.classList.remove('punch', 'go'); void el.offsetWidth; el.classList.add('show', 'punch'); p84CdBeep(n);
    }
    const fg = el.querySelector('.fg'); if (fg) fg.style.strokeDashoffset = (553 * (1 - (frac || 1))).toFixed(1);
    return;
  }
  if (c.n > 0 && !(G.holdT > 0) && c.on) {   // GO
    c.n = 0; c.go = NOW; const el = p84CdDom(); el.querySelector('.cd-n').textContent = 'GO!'; el.dataset.n = 0; el.classList.remove('punch'); void el.offsetWidth; el.classList.add('show', 'go'); p84CdBeep(0);
    P84.raise = 0.55; setTimeout(() => { const e2 = $('cdOv'); if (e2) e2.classList.remove('show', 'go'); }, 1100);
    try { p84RoundVoice(); } catch (e) {}
  }
  if (o && o.classList.contains('show') && !o.classList.contains('go') && !(G.holdT > 0 && c.on)) o.classList.remove('show', 'punch');
}
// 27: the announcer says the mode once the countdown has gone (built-in voice)
const P84_VOICE = { tdm: 'Team deathmatch. First team to the limit wins.', ffa: 'Free for all. Trust nobody.', snd: 'Search and destroy. One life. Plant it or stop it.', dom: 'Domination. Take the flags and hold them.',
  hp: 'Hardpoint. Get in the zone and stay there.', ctf: 'Capture the flag. Bring theirs home.', kc: 'Kill confirmed. Grab the tags.', gun: 'Gun game. Every kill, a new gun.', inf: 'Contact high. Survive the infected.',
  oic: 'One in the chamber. Make it count.', hso: 'Headshots only. Aim high.', kf: 'Knife fight. Get close.', ss: 'Sharpshooter. Everyone gets the same gun.', hk: 'Hotbox king. Hold the moving zone.',
  hbx: 'Hot box. Small map, no rest.', ph: 'Prop hunt. Hide, or find them.', gf: 'Gunfight. Two on two. No respawns.' };
function p84RoundVoice() {
  if (window.CD_OFF || !M || !M.def || typeof mnuSay !== 'function') return;
  const k = (M.mode || '').replace(/^o(?=[a-z]{2,4}$)/, '').replace(/^hc/, ''), line = (M.hc ? 'Hardcore. ' : '') + (P84_VOICE[k] || (M.def.name.replace(/^ONLINE /, '').toLowerCase() + '. Good luck.'));
  setTimeout(() => { try { if (G.state === 'playing') mnuSay(line); } catch (e) {} }, 900);
}

/* ---------- 1 ONE IN THE CHAMBER */
{ const _f = finishReload; finishReload = function () {
    const w = WEAPONS[G.cur], tac = !G.reloadEmpty;
    const r = _f.apply(this, arguments);
    try { const u = gunObjs[G.cur].userData; if (tac && w && u.mag && !(w.pellets > 1) && !w.proj && !u.cyl && !w.ww && w.magSize > 2 && w.ammo === w.magSize && w.reserve > 0 && !(M && M.oic)) { w.ammo++; w.reserve--; } } catch (e) {}
    return r;
  }; }
{ const _s = startReload; startReload = function () {
    const w = WEAPONS[G.cur];
    if (w && w.ammo === w.magSize + 1) return;   // already full with one in the chamber
    const was = G.reloading, r = _s.apply(this, arguments);
    try { if (!was && G.reloading) { P84.magDropped = false; P84.magFull = !G.reloadEmpty; } } catch (e) {}
    return r;
  }; }

/* ---------- 2 THE OLD MAG FALLS */
const _p84v = new THREE.Vector3(), _p84q = new THREE.Quaternion();
function p84MagDrop() {
  const u = gunObjs[G.cur] && gunObjs[G.cur].userData; if (!u || !u.mag || G.noRender) return;
  const m = u.mag.clone(); m.traverse(o => { o.castShadow = true; });
  u.mag.getWorldPosition(_p84v); vmCamera.updateMatrixWorld(); vmCamera.worldToLocal(_p84v); camera.updateMatrixWorld(); camera.localToWorld(_p84v);
  u.mag.getWorldQuaternion(_p84q); m.quaternion.copy(camera.quaternion).multiply(vmCamera.quaternion.clone().invert().multiply(_p84q));
  m.position.copy(_p84v); m.scale.setScalar(1); scene.add(m);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  P84.mags.push({ m, vx: P.vx * 0.6 + fx * 0.3, vy: -0.5, vz: P.vz * 0.6 + fz * 0.3, rx: rnd(-4, 4), rz: rnd(-3, 3), t: 0, rest: false });
  while (P84.mags.length > 14) { const q = P84.mags.shift(); scene.remove(q.m); }
}
function p84MagTick(dt) {
  const w = WEAPONS[G.cur];
  if (G.reloading && w && !P84.magDropped) { const p = 1 - G.reloadT / (G.reloadDur || w.reload); if (p > 0.3) { P84.magDropped = true; try { p84MagDrop(); } catch (e) {} } }
  for (let i = P84.mags.length - 1; i >= 0; i--) {
    const q = P84.mags[i], p = q.m.position; q.t += dt;
    if (!q.rest) {
      q.vy -= 9.8 * dt; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt; q.m.rotation.x += q.rx * dt; q.m.rotation.z += q.rz * dt;
      const fl = groundAt(p.x, p.z, p.y + 0.4) + 0.03;
      if (p.y < fl) { p.y = fl; if (Math.abs(q.vy) > 1) { try { const s = typeof gfSurf === 'function' ? gfSurf(p.x, p.z, p.y) : 'hard', o = at(p.x, p.z, 10);
            if (/metal/.test(s)) { tone(rnd(1400, 1900), 0.09, 0.05, 'triangle', 900, o); tone(rnd(2600, 3200), 0.05, 0.03, 'sine', null, o); } else if (/grass|dirt|sand|snow/.test(s)) burst(0.06, 600, 0.06, 'lowpass', o); else { burst(0.05, 2600, 0.06, 'bandpass', o); tone(rnd(700, 900), 0.06, 0.04, 'triangle', 500, o); } } catch (e) {} }
        q.vy *= -0.25; q.vx *= 0.4; q.vz *= 0.4; q.rx *= 0.3; q.rz *= 0.3;
        if (Math.abs(q.vy) < 0.4) { q.rest = true; q.m.rotation.x = Math.round(q.m.rotation.x / (Math.PI / 2)) * (Math.PI / 2); q.m.rotation.z = Math.PI / 2 * (q.m.rotation.z > 0 ? 1 : -1); } }
    }
    if (q.t > 25 || (M && !inMatch() && M.mode !== 'range')) { scene.remove(q.m); P84.mags.splice(i, 1); }
  }
}

/* ---------- 3 DIP AT TEAMMATES */
function p84DipTick(dt) {
  let want = 0;
  if (M && M.def && (M.def.teams || M.squad > 1) && G.state === 'playing') {
    const ey = P.y + (P.eye || 1.7), cp = Math.cos(P.pitch), fx = -Math.sin(P.yaw) * cp, fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * cp;
    for (const e of enemies) {
      if (!isFriend(e) || e.dead || e.downed || !e.group) continue;
      const g = e.group.position, dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz); if (d > 7 || d < 0.3) continue;
      const dy = g.y + 1.2 - ey, l = Math.hypot(dx, dy, dz), dot = (dx * fx + dy * fy + dz * fz) / l; if (dot < Math.cos(Math.atan(0.5 / l))) continue;
      want = 1; break;
    }
  }
  P84.dip = clamp(P84.dip + (want ? dt * 6 : -dt * 5), 0, 1);
}

/* ---------- 5 MOUNT */
const _p84ray = new THREE.Raycaster();
function p84MountTick(dt) {
  let want = false;
  if (G.adsOn && P.onGround && !P.prone && Math.hypot(P.vx, P.vz) < 0.6 && G.state === 'playing' && !G.reloading) {
    if ((P84.mT = (P84.mT || 0) - dt) <= 0) { P84.mT = 0.12;
      const ey = P.y + (P.eye || 1.7), dx = -Math.sin(P.yaw), dz = -Math.cos(P.yaw), o = new THREE.Vector3(P.x, ey - 0.5, P.z), d = new THREE.Vector3(dx, 0, dz);   // a ledge 0.9-1.5 m up (standing) in reach, open above it
      _p84ray.set(o, d); _p84ray.far = 0.95; let lo = _p84ray.intersectObjects(wallMeshes, false)[0];
      if (!lo) { o.y = ey - 0.78; _p84ray.set(o, d); lo = _p84ray.intersectObjects(wallMeshes, false)[0]; }
      let ok = false; if (lo) { o.y = ey - 0.12; _p84ray.set(o, d); _p84ray.far = 1.3; ok = !_p84ray.intersectObjects(wallMeshes, false).length; }
      P84.mountOk = ok; }
    want = !!P84.mountOk;
  } else P84.mountOk = false;
  if (want && !P84.mountOn) { try { burst(0.06, 900, 0.07, 'lowpass'); tone(180, 0.05, 0.05, 'triangle'); rumble(0.2, 0.1, 60); } catch (e) {} }
  P84.mountOn = want; P84.mount = clamp(P84.mount + (want ? dt * 8 : -dt * 8), 0, 1);
  let ic = $('p84Mount'); if (!ic && want) { ic = document.createElement('div'); ic.id = 'p84Mount'; ic.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 17h18M6 17v-3h12v3M9 14l3-7 3 7" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>MOUNTED</span>'; document.body.appendChild(ic); }
  if (ic) ic.classList.toggle('on', want);
}
{ const _sh = shoot; shoot = function () {
    if (P84.dip > 0.5) { G.fireT = 0.1; return; }
    const p0 = P.pitch, y0 = P.yaw, r = _sh.apply(this, arguments);
    try { if (P84.mount > 0.5) { P.pitch = p0 + (P.pitch - p0) * 0.55; P.yaw = y0 + (P.yaw - y0) * 0.55; G.kick *= 0.6; } } catch (e) {}
    return r;
  }; }

/* ---------- 6 WET GUN */
function p84WetTick(dt) {
  const rain = typeof AMB !== 'undefined' && AMB.kind === 'rain' && !(MAPS[curMap] || {}).indoor, swim = typeof BRI !== 'undefined' && BRI && BRI.swim;
  let under = false; if (rain && (P84.roofT = (P84.roofT || 0) - dt) <= 0) { P84.roofT = 0.5; const o = new THREE.Vector3(P.x, P.y + (P.eye || 1.7), P.z); _p84ray.set(o, new THREE.Vector3(0, 1, 0)); _p84ray.far = 12; P84.roof = !!_p84ray.intersectObjects(wallMeshes, false).length; }
  under = rain && P84.roof;
  if (swim) P84.wet = 1; else if (rain && !under) P84.wet = Math.min(1, P84.wet + dt * 0.25); else P84.wet = Math.max(0, P84.wet - dt / 20);
  const g = gunObjs[G.cur]; if (!g) return;
  if (P84.wetGun !== g) { p84WetReset(); P84.wetGun = g; }
  const k = P84.wet;
  if (k > 0.01 || P84.wetOn) {
    P84.wetOn = k > 0.01;
    g.traverse(o => { if (!o.isMesh || !o.material || o === g.userData.flash || Array.isArray(o.material) || o.material.transparent) return; const m = o.material; if (m.userData.p84r0 === undefined) m.userData.p84r0 = m.roughness; m.roughness = m.userData.p84r0 * (1 - 0.55 * k); });
    if (k > 0.05 && P84.drops.length < 14 && !G.noRender) p84DropAdd(g);
  }
  const w = WEAPONS[G.cur], L = (w && w.len) || 0.7;
  for (let i = P84.drops.length - 1; i >= 0; i--) { const d = P84.drops[i]; d.t += dt;
    d.m.position.z += d.v * dt * (1 + Math.abs(G.kick)); d.m.material.opacity = 0.55 * Math.min(1, k * 2) * Math.min(1, d.t * 3);
    if (d.m.position.z > 0.05 || k < 0.03 || d.t > 6) { d.m.parent && d.m.parent.remove(d.m); P84.drops.splice(i, 1); } }
}
function p84DropAdd(g) {
  const w = WEAPONS[G.cur], L = (w && w.len) || 0.7;
  if (!P84.dropMat) P84.dropMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f0, roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.5, envMapIntensity: 2 });
  if (!P84.dropGeo) P84.dropGeo = new THREE.SphereGeometry(0.0045, 8, 6);
  const m = new THREE.Mesh(P84.dropGeo, P84.dropMat.clone()); m.scale.set(1, 0.7, rnd(1, 2.2));
  m.position.set(rnd(-0.012, 0.012), rnd(0.035, 0.05), -rnd(0.1, L * 0.95)); g.add(m);
  P84.drops.push({ m, t: 0, v: rnd(0.004, 0.02) });
}
function p84WetReset() {
  for (const d of P84.drops) d.m.parent && d.m.parent.remove(d.m); P84.drops = [];
  if (P84.wetGun) P84.wetGun.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.p84r0 !== undefined) o.material.roughness = o.material.userData.p84r0; });
  P84.wetOn = false;
}

/* ---------- 4 RAISE + 3 DIP + 5 MOUNT + 15 + 18: the view model */
{ const _a = animateViewmodel; animateViewmodel = function (dt) {
    const r = _a.apply(this, arguments);
    try {
      if (P84.raise > 0) { P84.raise = Math.max(0, P84.raise - dt); const k = Math.pow(P84.raise / 0.55, 2); viewmodel.position.y -= 0.32 * k; viewmodel.rotation.x -= 0.75 * k; viewmodel.rotation.z += 0.35 * k; }
      if (P84.dip > 0) { const k = P84.dip * P84.dip * (3 - 2 * P84.dip); viewmodel.position.y -= 0.1 * k; viewmodel.position.x += 0.02 * k; viewmodel.rotation.x -= 0.62 * k; viewmodel.rotation.y += 0.22 * k; }
      if (P84.mount > 0) viewmodel.position.y -= 0.006 * P84.mount;
      const mh = P.mantle, ak = P84.armT > 0 ? Math.sin(clamp(1 - P84.armT / P84.armD, 0, 1) * Math.PI) : 0;
      if (mh || ak > 0) { viewmodel.position.y -= 0.35 * Math.max(mh ? 1 : 0, ak); viewmodel.rotation.x -= 0.5 * Math.max(mh ? 1 : 0, ak); }
      p84Hands(mh, ak);
    } catch (e) {}
    return r;
  }; }
function p84HandMesh(left) {
  const g = new THREE.Group(), sl = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.4, 10), VM.sleeve); sl.rotation.x = Math.PI / 2; sl.position.z = 0.2; g.add(sl);
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.095), VM.glove); g.add(palm);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.017, 0.06), VM.glove); f.position.set(-0.03 + i * 0.02, -0.012, -0.07); f.rotation.x = 0.7; g.add(f); }
  const th = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.05), VM.glove); th.position.set(left ? 0.05 : -0.05, -0.005, -0.02); th.rotation.y = left ? -0.6 : 0.6; g.add(th);
  g.visible = false; vmCamera.add(g); return g;
}
function p84Hands(mh, ak) {
  if (!P84.mantleH) P84.mantleH = [p84HandMesh(true), p84HandMesh(false)];
  if (!P84.arm) { P84.arm = p84HandMesh(true); P84.arm.children[0].scale.set(1.1, 1.4, 1.1); }
  const [L, R] = P84.mantleH;
  if (mh) { const k = clamp(mh.t / (mh.dur || 0.4), 0, 1), up = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5), push = smooth(0.4, 1, k);
    for (const [h, s] of [[L, -1], [R, 1]]) { h.visible = true; h.position.set(s * 0.2, -0.42 + up * 0.26 - push * 0.3, -0.45 + push * 0.12); h.rotation.set(-0.25 - push * 0.6, s * 0.15, 0); } }
  else { L.visible = R.visible = false; }
  if (ak > 0) { P84.arm.visible = true; P84.arm.position.set(-0.08 + 0.02 * ak, -0.5 + ak * 0.42, -0.3); P84.arm.rotation.set(0.9 * ak - 0.2, 0.5, -0.5 * ak); }
  else P84.arm.visible = false;
}
// 4 raise after a spawn / mantle
{ const _r = respawnPlayer; respawnPlayer = function () { const r = _r.apply(this, arguments); try { if (!(G.holdT > 0)) P84.raise = 0.55; P84.breath = 0; P84.sprintT = 0; P84.lowSaid = false; } catch (e) {} return r; }; }

/* ---------- 16 OUT OF BREATH, 17 PAIN */
function p84BreathTick(dt) {
  const sp = Math.hypot(P.vx, P.vz), spr = G.sprintEnd !== undefined && G.time - G.sprintEnd < 0.1 && sp > 5;
  if (spr) P84.sprintT += dt; else { if (P84.sprintT > 3) P84.breath = Math.max(P84.breath, Math.min(5, P84.sprintT * 0.7)); P84.sprintT = 0; }
  if (P84.breath > 0 && G.state === 'playing') {
    P84.breath = Math.max(0, P84.breath - dt);
    if ((P84.bt = (P84.bt || 0) - dt) <= 0) { P84.bt = 0.62 + (5 - P84.breath) * 0.08; const k = Math.min(1, P84.breath / 3);
      try { burst(0.22, 1300, 0.035 * k + 0.008, 'bandpass'); setTimeout(() => { try { burst(0.3, 800, 0.025 * k + 0.006, 'bandpass'); } catch (e) {} }, 260); } catch (e) {} }
    if (G.adsOn) { P84.ph += dt; const k = Math.min(1, P84.breath / 3) * (P84.mount > 0.5 ? 0.2 : 1), a = Math.sin(P84.ph * 2.6) * 0.004 * k, b = Math.sin(P84.ph * 1.7 + 1) * 0.003 * k;
      P.yaw += a - P84.prevSin[0]; P.pitch += b - P84.prevSin[1]; P84.prevSin = [a, b]; } else P84.prevSin = [0, 0];
  }
}
function p84Grunt(big) {
  try { const f = rnd(0.85, 1.15); tone(150 * f, 0.16, 0.06, 'sawtooth', 95 * f); burst(0.12, 700 * f, 0.07, 'bandpass'); if (big) setTimeout(() => { try { tone(120 * f, 0.22, 0.05, 'sawtooth', 80); } catch (e) {} }, 90); } catch (e) {}
}
{ const _hp = hurtPlayer; hurtPlayer = function (dmg) {
    const h0 = G.health, r = _hp.apply(this, arguments);
    try { if (G.health < h0 && G.health > 0) { if (G.time - P84.hurtT > 0.35) { P84.hurtT = G.time; p84Grunt(h0 - G.health > 30); }
        if (G.health < 30 && !P84.lowSaid) { P84.lowSaid = true; setTimeout(() => { try { burst(0.5, 2200, 0.05, 'highpass'); tone(320, 0.4, 0.03, 'sine', 520); } catch (e) {} }, 220); } }
      if (G.health >= 45) P84.lowSaid = false; } catch (e) {}
    return r;
  }; }

/* ---------- 18 FLASH ARM */
{ const _st = stunPlayerAt; stunPlayerAt = function (p) {
    const r = _st.apply(this, arguments);
    try { const fl = $('flashW'), k = fl ? +fl.style.opacity || 0 : 0; if (k > 0.35 && G.state === 'playing') { P84.armD = 0.8 + 1.4 * k; P84.armT = P84.armD; } } catch (e) {}
    return r;
  }; }

/* ---------- 14 YOUR LEGS + SHADOW */
function p84BodyWanted() { return S.p184Body && !G.noRender && M && inMatch() && G.state === 'playing' && !P.prone && !(typeof VH !== 'undefined' && VH.me) && !(typeof BRF !== 'undefined' && BRF.float) && !(G.dc) && !(M.ph && typeof phMeProp === 'function' && phMeProp()); }
function p84BodyBuild() {
  const o = typeof fx180Ghost === 'function' ? fx180Ghost() : null; if (!o) return null;
  o.name = ''; o.p84 = true; scene.add(o.group);
  const mats = new Map(); o.group.traverse(c => { if (!c.isMesh) return; c.castShadow = true; c.frustumCulled = false;
    const src = c.material; if (Array.isArray(src)) return; let inv = mats.get(src); if (!inv) { inv = src.clone(); inv.colorWrite = false; inv.depthWrite = false; mats.set(src, inv); }
    c.userData.p84m = [src, inv]; });
  return o;
}
function p84BodyTick(dt) {
  const want = p84BodyWanted();
  if (!want) { if (P84.body) P84.body.group.visible = false; return; }
  if (!P84.body || P84.bodyFor !== curMap + '|' + G.cur + '|' + P84.mid) { if (P84.body) scene.remove(P84.body.group); P84.body = p84BodyBuild(); P84.bodyFor = curMap + '|' + G.cur + '|' + P84.mid; if (!P84.body) return; }
  const o = P84.body, g = o.group, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  g.visible = true; g.position.set(P.x - fx * 0.14, P.y, P.z - fz * 0.14); g.rotation.y = P.yaw + Math.PI;
  o.holding = true; o.crouchy = P.eye < 1.4; o.los = true; o.aim = G.adsOn ? 1 : 0.6;
  try { animEnemy(o, dt, Math.hypot(P.vx, P.vz)); } catch (e) {}
  const look = P.pitch < -0.55, r = o.rig;
  if (r.hq) { hqsLegs(o, look); if (look) { g.position.x -= fx * 0.1; g.position.z -= fz * 0.1; } } else r.torso.scale.setScalar(look ? 0.001 : 1);
  g.traverse(c => { const m = c.userData.p84m; if (m) c.material = m[look ? 0 : 1]; });
}
{ const _l = typeof leaveGame === 'function' ? leaveGame : null; if (_l) leaveGame = function () { try { if (P84.body) { scene.remove(P84.body.group); P84.body = null; } for (const q of P84.mags) scene.remove(q.m); P84.mags = []; p84WetReset(); P84.cd.on = false; const o = $('cdOv'); if (o) o.classList.remove('show', 'go', 'punch'); } catch (e) {} return _l.apply(this, arguments); }; }

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { p84CdTick(); } catch (e) {}
    try {
      if (M && inMatch() || (M && M.mode === 'range')) {
        if (P84.wasMantle && !P.mantle) P84.raise = 0.4; P84.wasMantle = !!P.mantle;
        if (P84.armT > 0) P84.armT = Math.max(0, P84.armT - dt);
        p84MagTick(dt); p84DipTick(dt); p84MountTick(dt); p84WetTick(dt); p84BreathTick(dt); p84BodyTick(dt);
      } else if (P84.body) P84.body.group.visible = false;
    } catch (e) { if (!P84.err) { P84.err = 1; reportError(e); } }
    return r;
  }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#cdOv{position:fixed;inset:0;z-index:180;pointer-events:none;display:none}#cdOv.show{display:block}
#cdOv .cd-edge{position:absolute;inset:0;box-shadow:inset 0 0 160px 30px rgba(255,170,40,.0);transition:box-shadow .25s}
#cdOv.punch .cd-edge{animation:cdEdge .9s ease-out}#cdOv.go .cd-edge{animation:cdEdgeGo 1s ease-out}
#cdOv .cd-box{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);text-align:center;font-family:var(--fh,Rajdhani,sans-serif);color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.8)}
#cdOv .cd-top{display:block;font-size:15px;letter-spacing:.42em;opacity:.85;margin-bottom:10px;font-weight:700}
#cdOv .cd-ring{position:relative;width:230px;height:230px;margin:0 auto}#cdOv svg{position:absolute;inset:0;transform:rotate(-90deg);filter:drop-shadow(0 0 14px rgba(0,0,0,.6))}
#cdOv circle{fill:rgba(8,10,8,.45);stroke-width:9}#cdOv circle.bg{stroke:rgba(255,255,255,.14)}#cdOv circle.fg{fill:none;stroke:#7dff9a;stroke-dasharray:553;stroke-linecap:round}
#cdOv[data-n="2"] circle.fg{stroke:#ffd24a}#cdOv[data-n="1"] circle.fg{stroke:#ff5a3a}
#cdOv .cd-n{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:150px;font-weight:800;line-height:1;letter-spacing:-.02em}
#cdOv[data-n="1"] .cd-n{color:#ffdfd8}#cdOv.punch .cd-n{animation:cdPunch .9s cubic-bezier(.2,1.4,.4,1)}
#cdOv .cd-mode{margin-top:14px;font-size:30px;font-weight:800;letter-spacing:.16em}#cdOv .cd-map{font-size:14px;letter-spacing:.35em;opacity:.75;margin-top:2px}
#cdOv.go .cd-ring circle{opacity:0}#cdOv.go .cd-n{color:#7dff9a;font-size:170px;animation:cdGo 1.05s ease-out forwards}#cdOv.go .cd-top,#cdOv.go .cd-mode,#cdOv.go .cd-map{animation:cdFade .6s forwards}
@keyframes cdPunch{0%{transform:scale(1.9);opacity:0}25%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes cdGo{0%{transform:scale(.6);opacity:0}15%{transform:scale(1.15);opacity:1}60%{transform:scale(1.25);opacity:1}100%{transform:scale(2.2);opacity:0}}
@keyframes cdFade{to{opacity:0}}@keyframes cdEdge{0%{box-shadow:inset 0 0 160px 40px rgba(255,170,40,.45)}100%{box-shadow:inset 0 0 160px 30px rgba(255,170,40,0)}}
@keyframes cdEdgeGo{0%{box-shadow:inset 0 0 200px 60px rgba(125,255,154,.55)}100%{box-shadow:inset 0 0 200px 40px rgba(125,255,154,0)}}
#p84Mount{position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:6px;color:#fff;font:700 10px/1 var(--fh,sans-serif);letter-spacing:.2em;opacity:0;transition:opacity .15s;pointer-events:none;text-shadow:0 1px 3px #000}
#p84Mount.on{opacity:.85}#p84Mount svg{width:18px;height:18px}body.hcore #p84Mount{display:none}`;
  document.head.appendChild(st);
})();
window.P84_GET = () => P84;
