/* ================================================================== 1.2.186 part B: the world reacts.
   7 CAR ALARMS: shoot a parked car and its alarm wails for 8 s with flashing lights; bots near it come to look.
   8 FIRE EXTINGUISHERS hang on walls on every map; shoot one and it bursts into a white cloud you cannot see through.
   9 VENDING MACHINES: a hit breaks the glass and cans roll out.
   10 WATER SPLASHES: bullets into water throw up a splash and a ring.
   11 METAL DENTS: shiny metal gets bright dents instead of dark holes.
   12 CLOUD SHADOWS drift over the ground on day maps.
   13 NIGHT MUZZLE FLASHES: far gunfire lights up on night maps, so you can see fights across the map.
   14 AMBIENT LIFE: a dog barks somewhere, wind gusts blow leaves past you, a gate creaks.
   window.P86B_GET. */
const P86B = { cars: [], vend: [], ext: [], cans: [], rings: [], alarms: [], cloud: null, ambT: 20, extMap: '', dentMat: null, cld: 0 };
function p86bRec(list, x, y, z, r, extra) { if (!P86B.rec) return; list.push(Object.assign({ x, y: (y || 0) + (typeof BUILD_YOFF === 'number' ? BUILD_YOFF : 0), z, r, cd: 0 }, extra || {})); }
{ const _pp = placeProp; placeProp = function (part, matrix) {
    const r = _pp.apply(this, arguments);
    try { if (part === 'car' && r && matrix && matrix.elements) { const e = matrix.elements; p86bRec(P86B.cars, e[12], e[13] - (typeof BUILD_YOFF === 'number' ? BUILD_YOFF : 0), e[14], 2.5, { along: Math.abs(e[0]) > 0.7 }); } } catch (er) {}
    return r;
  }; }
{ const _b = blk; blk = function (x, z, w, d, h, key, o) {
    const r = _b.apply(this, arguments);
    try { if (key === 'car') p86bRec(P86B.cars, x, (o && o.y) || 0, z, Math.max(w, d) / 2 + 0.2, { along: w > d }); } catch (er) {}
    return r;
  }; }
{ const _v = vending; vending = function (x, z, y, face) { const r = _v.apply(this, arguments); try { p86bRec(P86B.vend, x, y || 0, z, 0.7, { face: face || 's' }); } catch (er) {} return r; }; }
{ const _v = vendingPair; vendingPair = function (x, z, y, q) { const r = _v.apply(this, arguments); try { p86bRec(P86B.vend, x, y || 0, z, 1.2, { q: q || 0 }); } catch (er) {} return r; }; }
{ const _c = clearWorld; clearWorld = function () {
    try { P86B.cars.length = 0; P86B.vend.length = 0; P86B.ext.length = 0; P86B.alarms.length = 0; for (const c of P86B.cans) { scene.remove(c.m); } P86B.cans.length = 0; if (P86B.cloud) { scene.remove(P86B.cloud); P86B.cloud = null; } P86B.rec = true; } catch (e) {}
    return _c.apply(this, arguments);
  }; }
{ const _l = loadMap; loadMap = function (id) {
    P86B.rec = true; let r;
    try { r = _l.apply(this, arguments); } finally { P86B.rec = false; }
    try { if (r !== false) { p86bExtinguishers(); p86bClouds(); } } catch (e) { reportError(e); }
    return r;
  }; }

/* ---------- 8 extinguishers: on the inside of tall walls, a few per map, same spots every time */
function p86bHash(a, b) { let h = (Math.imul((a * 73) | 0, 0x9E3779B1) ^ Math.imul((b * 97) | 0, 0x85EBCA6B)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D) >>> 0; return (h >>> 0) / 4294967296; }
function p86bExtinguishers() {
  if (window.P86_NOEXT) return;
  const m = MAPS[curMap]; if (!m || m.hbOnly || m.brOnly || curMap === 'crewhouse' || curMap === 'edit_map') return;
  const R = PLAYRECT, cands = [];
  for (const b of boxes) {
    const w = b.maxx - b.minx, d = b.maxz - b.minz, h = b.top - b.bot; if (h < 2.4 || b.bot > 0.4 || Math.min(w, d) > 0.9 || Math.max(w, d) < 3) continue;
    const alongX = w > d, cx = (b.minx + b.maxx) / 2, cz = (b.minz + b.maxz) / 2;
    for (const s of [-1, 1]) {
      const nx = alongX ? 0 : s, nz = alongX ? s : 0, px = alongX ? cx + (p86bHash(cx, cz) - 0.5) * (w - 1.2) : cx + s * (w / 2 + 0.09), pz = alongX ? cz + s * (d / 2 + 0.09) : cz + (p86bHash(cz, cx) - 0.5) * (d - 1.2);
      if (px < R[0] + 2 || px > R[1] - 2 || pz < R[2] + 2 || pz > R[3] - 2) continue;
      let ok = true; try { if (!gridClear(px + nx * 0.7, pz + nz * 0.7, px + nx * 1.8, pz + nz * 1.8, b.bot, b.bot)) ok = false; } catch (e) {}
      if (ok && LAYOUT && LAYOUT.spawn) for (const sp of LAYOUT.spawn) if (Math.hypot(sp.x - px, sp.z - pz) < 4) ok = false;
      if (ok) cands.push({ x: px, z: pz, y: b.bot, nx, nz, k: p86bHash(px * 3.1, pz * 1.7) });
    }
  }
  cands.sort((a, b) => a.k - b.k);
  const pick = []; for (const c of cands) { if (pick.length >= 6) break; if (pick.every(p => Math.hypot(p.x - c.x, p.z - c.z) > 12)) pick.push(c); }
  if (!P86B.extGeo) {
    const body = new THREE.CylinderGeometry(0.075, 0.075, 0.46, 12); body.translate(0, 0.23, 0);
    const top = new THREE.CylinderGeometry(0.03, 0.05, 0.1, 8); top.translate(0, 0.51, 0);
    const hose = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5); hose.rotateZ(0.35); hose.translate(0.09, 0.36, 0.04);
    P86B.extGeo = { body, top, hose, red: new THREE.MeshStandardMaterial({ color: 0xb01a14, roughness: 0.35, metalness: 0.25 }), blk: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 }),
      sign: new THREE.MeshBasicMaterial({ color: 0xd02a22 }) };
  }
  const E = P86B.extGeo;
  for (const p of pick) {
    const g = new THREE.Group(); const b = new THREE.Mesh(E.body, E.red), t = new THREE.Mesh(E.top, E.blk), hs = new THREE.Mesh(E.hose, E.blk); b.castShadow = true; g.add(b, t, hs);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), E.sign); sg.position.set(0, 0.95, -0.075); sg.rotation.y = Math.PI; g.add(sg);
    g.position.set(p.x + p.nx * 0.02, p.y + 0.55, p.z + p.nz * 0.02); g.rotation.y = Math.atan2(p.nx, p.nz); scene.add(g); worldObjs.push(g);
    b.userData.p86ext = true; wallMeshes.push(b);
    P86B.ext.push({ x: g.position.x, y: g.position.y, z: g.position.z, g, b, used: false });
  }
}
function p86bExtBurst(x0) {
  if (x0.used) return; x0.used = true; x0.g.visible = false; const i = wallMeshes.indexOf(x0.b); if (i >= 0) wallMeshes.splice(i, 1);
  const p = { x: x0.x, y: Math.max(0, x0.y - 0.6), z: x0.z };
  try { burst(1.8, 2600, 0.4, 'highpass', at(p.x, p.z, 20)); burst(0.25, 600, 0.5, 'lowpass', at(p.x, p.z, 20)); tone(140, 0.2, 0.2, 'sine', 60, at(p.x, p.z, 20)); } catch (e) {}
  try { smkCloud(p, 'hotbox', false); const c = SMK.clouds[SMK.clouds.length - 1]; if (c) { c.life = 10; c.p86 = 1; for (const s of c.sprites) s.s.material.color.setHex(0xf2f4f6); } } catch (e) {}
  for (let i = 0; i < 10; i++) puff(p.x, p.y + 0.8, p.z, { color: 0xffffff, size: 0.5, grow: 2.4, life: 1.2 + Math.random(), vx: (Math.random() - 0.5) * 6, vy: Math.random() * 2, vz: (Math.random() - 0.5) * 6, op: 0.75 });
  try { chunks('metal', _p86a.set(x0.x, x0.y + 0.3, x0.z), 5, 3, 0.5); } catch (e) {}
  if (typeof botsHear === 'function' && inMatch()) try { botsHear(p.x, p.z, -1, 18, 'P'); } catch (e) {}
}

/* ---------- 7 car alarms */
function p86bCarAt(pt) { for (const c of P86B.cars) if (Math.abs(pt.x - c.x) < (c.along ? 2.3 : 1.05) && Math.abs(pt.z - c.z) < (c.along ? 1.05 : 2.3) && pt.y < c.y + 1.7 && pt.y > c.y - 0.2) return c; return null; }
function p86bAlarm(c) {
  if (c.alarm > 0) { c.alarm = Math.max(c.alarm, 6); return; }
  c.alarm = 8; c.beep = 0; c.ph = 0;
  if (!c.lights && !G.noRender) {
    c.lights = [];
    for (const s of [-1, 1]) for (const f of [-1, 1]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.flash, color: f > 0 ? 0xffb030 : 0xff4a2a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      sp.scale.set(0.9, 0.9, 1); const ax = c.along ? f * 2.15 : s * 0.7, az = c.along ? s * 0.7 : f * 2.15; sp.position.set(c.x + ax, c.y + 0.75, c.z + az); scene.add(sp); worldObjs.push(sp); c.lights.push(sp); }
  }
  P86B.alarms.push(c);
  if (typeof enemies !== 'undefined' && inMatch()) for (const e of enemies) if (e.entry && !e.net && Math.hypot(e.group.position.x - c.x, e.group.position.z - c.z) < 30) try { if (!e.tgt && Math.random() < 0.7) { e.lkp = { x: c.x + rnd(-3, 3), z: c.z + rnd(-3, 3), y: c.y }; e.lkpT = M.t; e.lkpWho = null; } } catch (er) {}
}
function p86bAlarmTick(dt) {
  for (let i = P86B.alarms.length - 1; i >= 0; i--) {
    const c = P86B.alarms[i]; c.alarm -= dt; c.ph += dt; c.beep -= dt;
    const on = c.alarm > 0 && (P86B.lightsOn || (c.ph % 0.7) < 0.35);
    if (c.lights) for (const l of c.lights) l.material.opacity = on ? 0.95 : 0;
    if (c.beep <= 0 && c.alarm > 0) { c.beep = 0.35; const o = at(c.x, c.z, 22); try { tone(on ? 980 : 720, 0.3, 0.09, 'square', on ? 760 : 940, o); } catch (e) {} }
    if (c.alarm <= 0) { if (c.lights) for (const l of c.lights) l.material.opacity = 0; P86B.alarms.splice(i, 1); }
  }
}

/* ---------- 9 vending machines */
function p86bVendAt(pt) { for (const v of P86B.vend) if (Math.hypot(pt.x - v.x, pt.z - v.z) < v.r && pt.y > v.y + 0.2 && pt.y < v.y + 1.95) return v; return null; }
function p86bVendHit(v, pt, n) {
  if (G.time - v.cd < 0.8) return; v.cd = G.time;
  try { burst(0.3, 5200, 0.22, 'highpass', at(pt.x, pt.z, 12)); for (let i = 0; i < 3; i++) tone(2600 + Math.random() * 2400, 0.12, 0.04, 'triangle', 1800, Object.assign(at(pt.x, pt.z, 12), { delay: i * 0.03 })); } catch (e) {}
  try { chunks('spark', pt, 6, 2.5, 0.3); } catch (e) {}
  if (G.noRender) return;
  if (!P86B.canGeo) { P86B.canGeo = new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10); P86B.canMats = [0xc42a2a, 0x2a6ac4, 0x3aa84a, 0xe0b028].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: 0.6, roughness: 0.35 })); }
  const k = 1 + (Math.random() * 3 | 0);
  for (let i = 0; i < k; i++) {
    let c = P86B.cans.find(q => q.t <= 0); if (!c) { if (P86B.cans.length >= 14) c = P86B.cans[0]; else { c = { m: new THREE.Mesh(P86B.canGeo, P86B.canMats[P86B.cans.length % 4]), t: 0 }; c.m.castShadow = true; P86B.cans.push(c); } }
    c.m.position.set(pt.x + n.x * 0.15, Math.max(v.y + 0.5, pt.y - 0.3), pt.z + n.z * 0.15); if (c.m.parent !== scene) scene.add(c.m);
    c.vx = n.x * (1 + Math.random() * 1.5) + (Math.random() - 0.5); c.vz = n.z * (1 + Math.random() * 1.5) + (Math.random() - 0.5); c.vy = 1 + Math.random(); c.t = 20; c.rest = false; c.m.rotation.set(Math.random() * 3, 0, Math.random() * 3);
  }
}
function p86bCanTick(dt) {
  for (const c of P86B.cans) {
    if (c.t <= 0) continue; c.t -= dt; if (c.t <= 0) { scene.remove(c.m); continue; } if (c.rest) continue;
    c.vy -= 14 * dt; c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt;
    let gy = 0; try { gy = groundAt(c.m.position.x, c.m.position.z, c.m.position.y + 0.2); } catch (e) {}
    if (c.m.position.y < gy + 0.035) { c.m.position.y = gy + 0.035; c.m.rotation.x = Math.PI / 2; c.m.rotation.z = Math.atan2(c.vx, c.vz);
      if (c.vy < -1.2) try { tone(1500 + Math.random() * 600, 0.05, 0.03, 'triangle', 0, at(c.m.position.x, c.m.position.z, 8)); } catch (e) {}
      c.vy = -c.vy * 0.25; c.vx *= 0.82; c.vz *= 0.82; c.m.rotation.y += Math.hypot(c.vx, c.vz) * dt * 30;
      if (Math.hypot(c.vx, c.vz) < 0.08 && Math.abs(c.vy) < 0.4) c.rest = true; }
  }
}

/* ---------- 10 water rings + 11 dents */
function p86bRing(x, y, z) {
  if (G.noRender) return;
  let r = P86B.rings.find(q => q.t <= 0);
  if (!r) { if (P86B.rings.length >= 8) r = P86B.rings[0]; else { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 28), new THREE.MeshBasicMaterial({ color: 0xdfeff5, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; r = { m, t: 0 }; P86B.rings.push(r); } }
  r.m.position.set(x, y + 0.02, z); if (r.m.parent !== scene) scene.add(r.m); r.t = r.T = 1.1; r.m.visible = true;
}
function p86bRingTick(dt) { for (const r of P86B.rings) if (r.t > 0) { r.t -= dt; const k = 1 - r.t / r.T; r.m.scale.setScalar(0.08 + k * 0.7); r.m.material.opacity = 0.6 * (1 - k); if (r.t <= 0) { r.m.visible = false; scene.remove(r.m); } } }
function p86bDentMat() {
  if (P86B.dentMat) return P86B.dentMat;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(70,70,74,0.95)'); g.addColorStop(0.25, 'rgba(225,228,232,0.95)'); g.addColorStop(0.5, 'rgba(160,164,170,0.55)'); g.addColorStop(1, 'rgba(120,120,120,0)');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(240,240,245,0.5)'; x.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; x.beginPath(); x.moveTo(32 + Math.cos(a) * 9, 32 + Math.sin(a) * 9); x.lineTo(32 + Math.cos(a) * (16 + Math.random() * 10), 32 + Math.sin(a) * (16 + Math.random() * 10)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  P86B.dentMat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, metalness: 0.8, roughness: 0.3 });
  return P86B.dentMat;
}

/* ---------- hitEffects wrapper: the world reacts to the player's bullets */
{ const _h = hitEffects; hitEffects = function (h, enemyHit) {
    const r = _h.apply(this, arguments);
    try {
      if (enemyHit || !h || !h.point) return r;
      const o = h.object, m = o && o.material, ud = (o && o.userData) || {};
      if (ud.p86ext) { const x0 = P86B.ext.find(q => q.b === o); if (x0) p86bExtBurst(x0); return r; }
      if (m === MAT.water) { puff(h.point.x, h.point.y + 0.2, h.point.z, { color: 0xe6f2f6, size: 0.25, grow: 1.2, life: 0.5, vy: 2.8, op: 0.75, minor: 1 }); try { chunks('dust', h.point, 3, 2, 0.4); } catch (e) {} p86bRing(h.point.x, h.point.y, h.point.z); try { burst(0.12, 1400, 0.06, 'bandpass', at(h.point.x, h.point.z, 10)); } catch (e) {} try { const d = decals[(decalIdx - 1 + decals.length) % decals.length]; if (d) d.visible = false; } catch (e) {} return r; }
      if (m && (m === MAT.metal || m.metalness > 0.5) && (m.roughness === undefined || m.roughness < 0.6)) { try { const d = decals[(decalIdx - 1 + decals.length) % decals.length]; if (d) { d.material = p86bDentMat(); d.scale.multiplyScalar(0.9); } } catch (e) {} }
      if (!(typeof P86 !== 'undefined' && P86.inShoot)) return r;
      const c = p86bCarAt(h.point); if (c) p86bAlarm(c);
      const v = p86bVendAt(h.point); if (v) { const n = new THREE.Vector3(0, 0, 1); if (h.face && h.face.normal) n.copy(h.face.normal).transformDirection(o.matrixWorld); p86bVendHit(v, h.point, n); }
    } catch (e) {}
    return r;
  }; }
{ const _x = explode; explode = function (p) {
    const r = _x.apply(this, arguments);
    try { if (p) { for (const c of P86B.cars) if (Math.hypot(c.x - p.x, c.z - p.z) < 7) p86bAlarm(c); for (const x0 of P86B.ext) if (!x0.used && Math.hypot(x0.x - p.x, x0.z - p.z) < 3.5) p86bExtBurst(x0); } } catch (e) {}
    return r;
  }; }

/* ---------- 12 cloud shadows */
function p86bClouds() {
  const m = MAPS[curMap] || {}; if (window.P86_NOCLOUD || (typeof p77IsNight === 'function' && p77IsNight()) || m.indoor || (typeof TERR !== 'undefined' && TERR.on) || G.noRender) return;
  const R = PLAYRECT, w = R[1] - R[0] + 60, d = R[3] - R[2] + 60;
  if (!P86B.cldTex) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { const px = Math.random() * 256, py = Math.random() * 256, rr = 18 + Math.random() * 46; for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rr); g.addColorStop(0, 'rgba(120,124,132,0.55)'); g.addColorStop(1, 'rgba(120,124,132,0)'); x.fillStyle = g; x.fillRect(px + ox - rr, py + oy - rr, rr * 2, rr * 2); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; P86B.cldTex = t;
  }
  const mat = new THREE.MeshBasicMaterial({ map: P86B.cldTex, blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false, premultipliedAlpha: true });
  mat.map.repeat.set(w / 140, d / 140);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); pl.rotation.x = -Math.PI / 2; pl.position.set((R[0] + R[1]) / 2, 0.03, (R[2] + R[3]) / 2); pl.renderOrder = 1; pl.name = 'p86clouds';
  scene.add(pl); worldObjs.push(pl); P86B.cloud = pl;
}

/* ---------- 13 night muzzle flashes far away */
{ const _bs = botShoot; botShoot = function (e, t, dist) {
    const r = _bs.apply(this, arguments);
    try { if (!G.noRender && e && e.group && typeof p77IsNight === 'function' && p77IsNight()) { const gx = e.group.position.x, gz = e.group.position.z, d = Math.hypot(gx - P.x, gz - P.z);
      if (d > 30) { const fy = Math.sin(e.group.rotation.y), fz = Math.cos(e.group.rotation.y); puff(gx + fy * 0.7, e.group.position.y + 1.4, gz + fz * 0.7, { flash: 1, color: 0xffc070, size: 0.5 + d / 70, life: 0.07, op: 1 }); } } } catch (er) {}
    return r;
  }; }

/* ---------- 14 ambient life */
function p86bAmb(dt) {
  if (!inMatch() || G.state !== 'playing' || G.holdT > 0) return;
  P86B.ambT -= dt; if (P86B.ambT > 0) return; P86B.ambT = 20 + Math.random() * 22;
  const m = MAPS[curMap] || {}; if (m.indoor || (typeof GL !== 'undefined' && GL.indoor > 0.4)) return;
  const k = Math.random(), a = Math.random() * TAU, dd = 25 + Math.random() * 25, x = P.x + Math.cos(a) * dd, z = P.z + Math.sin(a) * dd, o = at(x, z, 30);
  P86B.lastAmb = k < 0.36 ? 'dog' : k < 0.76 ? 'gust' : 'gate';
  try {
    if (P86B.lastAmb === 'dog') { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const oo = Object.assign({}, o, { delay: o.delay + i * (0.32 + Math.random() * 0.1) }); oo.vol *= 0.55; tone(520, 0.09, 0.12, 'sawtooth', 300, oo); burst(0.1, 900, 0.08, 'bandpass', oo); } }
    else if (P86B.lastAmb === 'gust') {
      burst(2.6, 520, 0.09, 'lowpass', { bus: 'amb' }); burst(1.8, 1600, 0.03, 'bandpass', { bus: 'amb', delay: 0.4 });
      if (!G.noRender) { const wx = Math.cos(a + Math.PI), wz = Math.sin(a + Math.PI); for (let i = 0; i < 8; i++) { const sx = P.x - wx * 6 + (Math.random() - 0.5) * 8, sz = P.z - wz * 6 + (Math.random() - 0.5) * 8; puff(sx, P.y + 0.2 + Math.random() * 0.6, sz, { color: 0xb0a080, size: 0.3, grow: 1.4, life: 1.4, vx: wx * 6, vz: wz * 6, vy: 0.4, op: 0.18, minor: 1 }); }
        try { chunks('leaf', _p86a.set(P.x - wx * 4, P.y + 1, P.z - wz * 4), 8, 3, 1.6); } catch (e) {} }
    } else { const oo = Object.assign({}, o); oo.vol *= 0.7; tone(180, 1.1, 0.05, 'sawtooth', 260, oo); tone(330, 0.8, 0.025, 'sawtooth', 210, Object.assign({}, oo, { delay: oo.delay + 0.3 })); }
  } catch (e) {}
}

{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { const d = Math.min(dt || 0, 0.1); p86bAlarmTick(d); p86bCanTick(d); p86bRingTick(d); p86bAmb(d);
      if (P86B.cloud && P86B.cloud.material.map) { P86B.cld += d; P86B.cloud.material.map.offset.set(P86B.cld * 0.006, P86B.cld * 0.0025); } } catch (e) { if (!P86B.err) { P86B.err = 1; reportError(e); } }
    return r;
  }; }
{ const _s = startMatch; startMatch = function () {
    try { for (const x0 of P86B.ext) if (x0.used) { x0.used = false; x0.g.visible = true; if (!wallMeshes.includes(x0.b)) wallMeshes.push(x0.b); } for (const c of P86B.alarms) { c.alarm = 0; if (c.lights) for (const l of c.lights) l.material.opacity = 0; } P86B.alarms.length = 0;
      for (const c of P86B.cans) { c.t = 0; scene.remove(c.m); } P86B.ambT = 20 + Math.random() * 15; } catch (e) {}
    return _s.apply(this, arguments);
  }; }
window.P86B_GET = () => P86B;
