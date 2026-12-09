/* ================================================================== 1.2.171 GUN PLAY + MOVEMENT (items 8-15 of the owner's 50)
   8  LEAN: hold LEAN (Left Alt, rebindable) and you lean round a corner, toward the side you strafe (A / D), right by default.
      The camera (and so your shots) moves up to 0.38 m sideways and tilts; it stops short of walls. Not while sprinting.
   9  TWO-STEP SNIPER ZOOM: scoped in with a sniper or a marksman rifle, INSPECT (F / D-pad down) switches 1x <-> 1.8x.
   10 COOK GRENADES: holding a FRAG before throwing burns its 2.2 s fuse (after the first 0.3 s); a ring by the crosshair shows
      it, and it leaves your hand by itself just before it would go off.
   11 MELEE LUNGE: melee an enemy 2.4-4.5 m in front of you and you lunge at them first.
   12 AMMO BOXES: enemies drop a small ammo box (not in LAST TOKE, HORDE, PROP HUNT, ONE IN THE CHAMBER, knife modes);
      walk over it for one mag on each gun. They go after 25 s.
   13 FALL DAMAGE + LANDING ROLL: a drop of more than 5.5 m hurts; hold CROUCH as you land to roll and take half.
      Not in LAST TOKE (the float, jump pads, balloons) or low gravity.
   14 MUZZLE FLASH by muzzle part: COMPENSATOR flares up, BRAKE 3 side jets, FLASH HIDER small and dim, CHOKE narrow star.
   15 (the impacts on water / metal were already there) RICOCHETS: a shot that grazes metal at a low angle skips off with a
      short tracer and a whine. */
const P72B = { lean: 0, zoom2: false, zk: 1, cookOn: false, lunge: null, boxes: [], peak: null, rollT: 0, padZ: false, inShoot: false, flashTex: {} };
if (DEFAULT_BINDS.lean === undefined) DEFAULT_BINDS.lean = 'AltLeft';
try { const kbs = SCHEMA.KEYBINDS || SCHEMA.CONTROLS; if (kbs && !kbs.some(r => r.a === 'lean')) kbs.push({ a: 'lean', t: 'bind', name: 'LEAN (hold, A / D picks the side)' }); } catch (e) {}
addEventListener('keydown', ev => { if (ev.code === bind('lean') && /^Alt/.test(ev.code) && typeof G !== 'undefined' && G.state === 'playing') ev.preventDefault(); }, true);
addEventListener('keyup', ev => { if (/^Alt/.test(ev.code) && typeof G !== 'undefined' && G.state === 'playing') ev.preventDefault(); }, true);
(function () {
  const st = document.createElement('style');
  st.textContent = `#p72Cook{position:fixed;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;z-index:30;pointer-events:none;display:none}
#p72Cook.on{display:block}#p72Cook circle{fill:none;stroke-width:3}`;
  document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'p72Cook';
  d.innerHTML = '<svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" stroke="rgba(0,0,0,.45)"/><circle id="p72CookR" cx="23" cy="23" r="19" stroke="#ffd04a" stroke-dasharray="119.4" stroke-dashoffset="0" transform="rotate(-90 23 23)"/></svg>';
  document.body.appendChild(d);
})();
const _p72ray = new THREE.Raycaster(), _p72v = new THREE.Vector3(), _p72d = new THREE.Vector3();

/* ---------- 9 the zoom key */
function p72CanZoom2() { const w = WEAPONS[G.cur]; return !!(w && G.scoped && w.def && (w.def.cat === 'sr' || w.def.cat === 'mr')); }
function p72Zoom2Toggle() { P72B.zoom2 = !P72B.zoom2; try { tone(P72B.zoom2 ? 1400 : 1100, 0.04, 0.05, 'square'); } catch (e) {} }
addEventListener('keydown', ev => { if (typeof G === 'undefined' || G.state !== 'playing' || ev.repeat) return; if (ev.code === bind('inspect') && p72CanZoom2()) { ev.stopImmediatePropagation(); ev.preventDefault(); p72Zoom2Toggle(); } }, true);
{ const _as = adsSensMul; adsSensMul = function () { return _as() / (P72B.zk || 1); }; }

/* ---------- 10 cooking */
{ const _nh = nadeHold; nadeHold = function (on) {
  if (!on && G.nadeHold != null) P72B.cook = Math.max(0, G.time - G.nadeHold - 0.3);
  return _nh(on);
}; }
function p72Cookable() { return G.equip === 'frag'; }
{ const _tg = throwGrenade; throwGrenade = function () {
  const n0 = grenadesInFlight.length, cook = P72B.cook || 0; P72B.cook = 0;
  const r = _tg.apply(this, arguments);
  if (cook > 0 && grenadesInFlight.length > n0) { const g = grenadesInFlight[grenadesInFlight.length - 1]; if (g && g.kind === 'frag') g.fuse = Math.max(0.35, g.fuse - cook); }
  return r;
}; }
function p72CookTick() {
  const el = $('p72Cook'); if (!el) return;
  const on = G.state === 'playing' && G.nadeHold != null && p72Cookable() && G.grenades > 0 && G.time - G.nadeHold > 0.3;
  el.classList.toggle('on', on); if (!on) return;
  const fuse = (EQUIP.frag || {}).fuse || 2.2, c = G.time - G.nadeHold - 0.3, k = clamp(c / fuse, 0, 1);
  const r = $('p72CookR'); r.setAttribute('stroke-dashoffset', (119.4 * k).toFixed(1)); r.setAttribute('stroke', k > 0.7 ? '#ff4a3a' : '#ffd04a');
  const tick = Math.floor(c * 2); if (tick !== P72B.cookTick) { P72B.cookTick = tick; try { tone(k > 0.7 ? 1500 : 1100, 0.03, 0.04, 'square'); } catch (e) {} }
  if (c >= fuse - 0.15) nadeHold(false);   // it leaves your hand just before it goes off
}

/* ---------- 11 melee lunge */
{ const _ml = melee; melee = function () {
  try {
    if (G.state === 'playing' && !(G.meleeT > 0) && !(G.swapT > 0) && !(G.throwT > 0)) {
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let best = null, bd = 4.5;
      for (const e of enemies) {
        if (!e.group || e.dead || (e.entry && e.entry.alive === false) || (M && M.def && isFriend(e))) continue;
        const p = e.group.position, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
        if (d <= 2.4 || d > bd || Math.abs(p.y - P.y) > 1.2 || (dx * fx + dz * fz) / (d || 1) < 0.82) continue;
        if (!gridClear(P.x, P.z, p.x, p.z, P.y, P.y)) continue;
        best = e; bd = d;
      }
      if (best) { P72B.lunge = { e: best, t: 0.16 }; try { burst(0.1, 900, 0.18, 'bandpass'); } catch (e) {} }
    }
  } catch (e) {}
  return _ml.apply(this, arguments);
}; }

/* ---------- 12 ammo boxes */
let P72_BOXG = null, P72_BOXM = null, P72_BOXL = null;
function p72BoxOk() { return M && M.def && !M.br && !M.hh && !M.ph && !M.oic && !/knife|kf/.test(M.mode || '') && M.mode !== 'range' && M.mode !== 'camp' && !(typeof rulesNoNades === 'undefined' && false); }
function p72DropBox(x, y, z) {
  if (!P72_BOXG) { P72_BOXG = new THREE.BoxGeometry(0.34, 0.2, 0.22); P72_BOXM = new THREE.MeshStandardMaterial({ color: 0x3d5a2c, roughness: 0.6, metalness: 0.2 }); P72_BOXL = new THREE.MeshStandardMaterial({ color: 0xd9c46a, roughness: 0.4, metalness: 0.6, emissive: 0x332a08 }); }
  const g = new THREE.Group(), b = new THREE.Mesh(P72_BOXG, P72_BOXM); b.position.y = 0.1; g.add(b);
  const s = new THREE.Mesh(P72_BOXG, P72_BOXL); s.scale.set(1.02, 0.18, 1.02); s.position.y = 0.17; g.add(s);
  g.position.set(x, y, z); g.rotation.y = Math.random() * 6.28; scene.add(g);
  P72B.boxes.push({ g, t: 25 }); if (P72B.boxes.length > 12) { const o = P72B.boxes.shift(); scene.remove(o.g); }
}
{ const _mk = matchBotKilled; matchBotKilled = function (e, by) {
  const r = _mk.apply(this, arguments);
  try { if (p72BoxOk() && e && e.group && !e.net && (!M.def.teams || e.team !== M.myTeam)) { const p = e.group.position; p72DropBox(p.x + rnd(-0.3, 0.3), p.y, p.z + rnd(-0.3, 0.3)); } } catch (err) {}
  return r;
}; }
function p72BoxTick(dt) {
  for (let i = P72B.boxes.length - 1; i >= 0; i--) {
    const b = P72B.boxes[i]; b.t -= dt; b.g.rotation.y += dt * 0.8;
    if (b.t < 3) b.g.visible = Math.floor(b.t * 6) % 2 === 0;
    let take = false;
    if (G.state === 'playing' && Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z) < 1.3 && Math.abs(b.g.position.y - P.y) < 1.5) {
      for (const w of WEAPONS) { if (!w || !w.magSize) continue; const mx = w.reserveMax || w.def.reserve * 2; if (w.reserve < mx) { w.reserve = Math.min(mx, w.reserve + w.magSize); take = true; } }
      if (take) { try { popScore('+AMMO', 'p72am'); tone(880, 0.05, 0.05, 'triangle', 1320); } catch (e) {} if (typeof updateHud === 'function') try { updateHud(); } catch (e) {} }
    }
    if (take || b.t <= 0) { scene.remove(b.g); P72B.boxes.splice(i, 1); }
  }
}
function p72BoxClear() { for (const b of P72B.boxes) scene.remove(b.g); P72B.boxes.length = 0; }
{ const _cm = clearMatch; clearMatch = function () { p72BoxClear(); P72B.lunge = null; P72B.zoom2 = false; P72B.zk = 1; P72B.peak = null; return _cm.apply(this, arguments); }; }

/* ---------- the player each frame: lean, zoom, lunge, falls */
{ const _up = updatePlayer; updatePlayer = function (dt) {
  const air0 = !P.onGround;
  const r = _up(dt);
  try {
    const playing = G.state === 'playing' && !G.downed;
    // 13 falls
    const noFall = !playing || (M && (M.br || (M.feat && M.feat.lowgrav))) || (typeof VH !== 'undefined' && VH.me) || P.mantle || (typeof moversRiding === 'function' && moversRiding()) || G.holdT > 0;
    if (noFall) P72B.peak = null;
    else if (!P.onGround) P72B.peak = P72B.peak == null ? P.y : Math.max(P72B.peak, P.y);
    else if (air0 && P72B.peak != null) {
      const drop = P72B.peak - P.y; P72B.peak = null;
      if (drop > 5.5) {
        const roll = kb('crouch') || pad.crouch; let dmg = (drop - 5.5) * 16 + 10; if (roll) { dmg *= 0.5; P72B.rollT = 0.55; }
        P72B.lastFall = { drop, dmg, roll: !!roll }; hurtPlayer(dmg, P.x, P.z, false); try { sfx.thud({ vol: 1 }); } catch (e) {} G.shake = Math.max(G.shake, 0.03);
      }
    } else P72B.peak = null;
    // 11 lunge
    const L = P72B.lunge;
    if (L) {
      L.t -= dt; const p = L.e.group.position, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (L.t <= 0 || d < 1.4 || !playing) P72B.lunge = null;
      else { const step = Math.min(d - 1.4, 22 * dt), ox = P.x, oz = P.z; P.x += dx / d * step; P.z += dz / d * step; resolve(P, 0.4, P.y, true); camera.position.x += P.x - ox; camera.position.z += P.z - oz; }
    }
    // 8 lean
    const w = WEAPONS[G.cur], want = playing && !r.sprint && !P.slideT && kb('lean') ? ((kb('left') && !kb('right')) ? -1 : 1) : 0;
    P72B.lean = lerp(P72B.lean, want, clamp(dt * 10, 0, 1));
    if (Math.abs(P72B.lean) > 0.01) {
      const side = Math.sign(P72B.lean); let reach = 0.38;
      _p72d.set(Math.cos(P.yaw) * side, 0, -Math.sin(P.yaw) * side); _p72ray.set(camera.position, _p72d); _p72ray.far = 0.62;
      const h = _p72ray.intersectObjects(wallMeshes, false)[0]; if (h) reach = Math.max(0, Math.min(reach, h.distance - 0.24));
      const off = reach * Math.abs(P72B.lean); camera.position.addScaledVector(_p72d, off); camera.position.y -= 0.06 * Math.abs(P72B.lean);
      camera.rotation.z -= 0.13 * P72B.lean;
    }
    // 13 roll
    if (P72B.rollT > 0) { P72B.rollT -= dt; const k = Math.sin(clamp(1 - P72B.rollT / 0.55, 0, 1) * Math.PI); camera.position.y -= 0.6 * k; camera.rotation.x -= 0.5 * k; }
    // 9 zoom
    if (!p72CanZoom2()) P72B.zoom2 = false;
    try { const g = pad.gp, b = !!(g && g.buttons[13] && g.buttons[13].pressed); if (b && !P72B.padZ && p72CanZoom2()) p72Zoom2Toggle(); P72B.padZ = b; } catch (e) {}
    P72B.zk = lerp(P72B.zk, P72B.zoom2 ? 1.8 : 1, clamp(dt * 14, 0, 1)); if (Math.abs(P72B.zk - 1) < 0.003) P72B.zk = 1;
    if (P72B.zk !== 1) { camera.fov = camera.fov / P72B.zk; camera.updateProjectionMatrix(); P72B.fovSet = true; }
    else if (P72B.fovSet) { P72B.fovSet = false; camera.fov = adsFovFor(w, baseFov) * G.ads + baseFov * (1 - G.ads); camera.updateProjectionMatrix(); }
  } catch (e) {}
  return r;
}; }

/* ---------- 14 muzzle flash shapes */
function p72FlashTex(kind) {
  if (P72B.flashTex[kind]) return P72B.flashTex[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.globalCompositeOperation = 'lighter';
  const glow = (r, a) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,250,220,${a})`); g.addColorStop(0.35, `rgba(255,190,90,${a * 0.7})`); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  const jet = (ang, len, wid, a) => { x.save(); x.rotate(ang); const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(255,245,210,${a})`); g.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -wid); x.quadraticCurveTo(len * 0.5, -wid * 0.6, len, 0); x.quadraticCurveTo(len * 0.5, wid * 0.6, 0, wid); x.fill(); x.restore(); };
  if (kind === 'comp') { glow(26, 0.9); jet(-Math.PI / 2, 60, 11, 0.95); jet(-Math.PI / 2 - 0.35, 44, 7, 0.6); jet(-Math.PI / 2 + 0.35, 44, 7, 0.6); }
  else if (kind === 'brake') { glow(24, 0.9); jet(0, 60, 9, 0.9); jet(Math.PI, 60, 9, 0.9); jet(-Math.PI / 2, 34, 7, 0.6); }
  else if (kind === 'hider') { glow(16, 0.45); for (let i = 0; i < 4; i++) jet(i * Math.PI / 2 + 0.78, 20, 4, 0.35); }
  else if (kind === 'choke') { glow(18, 0.9); for (let i = 0; i < 6; i++) jet(i * Math.PI / 3, 34, 4, 0.7); }
  const t = new THREE.CanvasTexture(c); P72B.flashTex[kind] = t; return t;
}
function p72FlashKind(def) {
  let id = ''; try { const a = equipped(def, 'muzzle'); id = a ? a.id : ''; } catch (e) {}
  return id === 'comp' ? 'comp' : id === 'brake' ? 'brake' : id === 'flashhider' ? 'hider' : id === 'choke' ? 'choke' : '';
}
{ const _sh = shoot; shoot = function () {
  P72B.inShoot = true; let r;
  try { r = _sh.apply(this, arguments); } finally { P72B.inShoot = false; }
  try {
    const w = WEAPONS[G.cur], u = gunObjs[G.cur] && gunObjs[G.cur].userData, f = u && u.flash; if (!f) return r;
    if (!f.userData.p72o) f.userData.p72o = f.material.map;
    const k = p72FlashKind(w.def), map = k ? p72FlashTex(k) : f.userData.p72o;
    if (f.material.map !== map) { f.material.map = map; f.material.needsUpdate = true; }
    if (k === 'comp' || k === 'brake') f.material.rotation = 0;
    if (k === 'hider') f.scale.multiplyScalar(0.6);
  } catch (e) {}
  return r;
}; }

/* ---------- 15 ricochets */
{ const _he = hitEffects; hitEffects = function (h, enemyHit) {
  const r = _he.apply(this, arguments);
  try {
    if (!enemyHit && P72B.inShoot && h && h.object && h.face) {
      const m = h.object.material, metal = m === MAT.metal || (m && m.metalness > 0.5);
      if (metal) {
        const n = _p72v.copy(h.face.normal).transformDirection(h.object.matrixWorld), d = _p72d.set(0, 0, -1).applyQuaternion(camera.quaternion), dn = d.dot(n);
        if (Math.abs(dn) < 0.34 && Math.random() < 0.7) {
          const rx = d.x - 2 * dn * n.x, ry = d.y - 2 * dn * n.y, rz = d.z - 2 * dn * n.z, L = rnd(5, 11);
          addTracer(h.point.clone(), new THREE.Vector3(h.point.x + rx * L, h.point.y + ry * L + rnd(0, 0.4), h.point.z + rz * L), 0.09, 0.012);
          chunks('spark', h.point, 5, 4, 0.3); P72B.rics = (P72B.rics || 0) + 1;
          try { tone(rnd(2400, 3200), 0.22, 0.035, 'sine', rnd(900, 1300)); } catch (e) {}
        }
      }
    }
  } catch (e) {}
  return r;
}; }

{ const _tk = tick; tick = function (dt) { _tk(dt); try { p72CookTick(); if (P72B.boxes.length) p72BoxTick(dt); } catch (e) {} }; }
window.P72B_GET = () => P72B;
