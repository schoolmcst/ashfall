/* ================================================================== 1.2.172 SOUND + LOOK (items 45-50 of the owner's 50)
   45 ZOMBIES MUSIC that builds through each round: a low drone from the start of a round, then a heartbeat kick, then
      ticking hats, then a stab, as the round's zombies get killed off; it drops out between rounds. Setting ZOMBIES MUSIC.
   46 DISTANT GUNFIRE: in multiplayer matches, now and then a far-off fight somewhere outside the map (bursts from 120-220 m).
   47 THE BACK ROOM WINDOW: a barred window on the right wall shows the real time of day (dawn, day, dusk, night with the moon).
   48 BODIES AND DROPPED GUNS sink into the ground with a little dust over their last 1.5 s, instead of vanishing.
   49 RAIN: drips run off roof edges near you, and puddles slowly grow while it rains.
   50 BREATH on the snow maps (you and the bots, a puff every few seconds) and HEAT HAZE on the desert map (shimmer near the ground). */
const P74B = { zbeat: 0, zTot: 0, zRound: -1, zk: 0, gunT: 20, win: null, winHour: -1, drips: [], dripT: 0, breathT: 2, pudK: 1, sinks: 0 };
if (S.zMusic === undefined) S.zMusic = true;
try { const a = SCHEMA.AUDIO; if (a && !a.some(r => r.k === 'zMusic')) a.push({ k: 'zMusic', t: 'toggle', name: 'ZOMBIES MUSIC', hint: 'Music that builds up through each zombies round' }); } catch (e) {}

/* ---------- 45 zombies music */
function p74bZTick(dt) {
  if (!M || M.mode !== 'zomb' || !S.zMusic || G.state !== 'playing' || !actx) { P74B.zk = 0; return; }
  if (Z.round !== P74B.zRound) { P74B.zRound = Z.round; P74B.zTot = Math.max(1, (Z.toSpawn | 0) + enemies.length); }
  const left = (Z.toSpawn | 0) + enemies.filter(e => e.hp > 0 && !e.dog).length, live = Z.active && !(Z.breakT > 0);
  const want = live ? clamp(1 - left / Math.max(1, P74B.zTot), 0, 1) * 0.85 + 0.15 : 0; P74B.zk = lerp(P74B.zk, want, clamp(dt * 0.8, 0, 1));
  const k = P74B.zk, vol = (S.music === undefined ? 1 : (S.music / 100)) * 0.9; if (k < 0.05 || vol <= 0) return;
  if ((P74B.zbeat -= dt) > 0) return; P74B.zbeat = 0.5; P74B.zn = (P74B.zn || 0) + 1; const n = P74B.zn;
  if (n % 8 === 1) tone(55, 4.2, 0.05 * vol * k, 'sawtooth', 54);                       // drone
  if (k > 0.3 && n % 2 === 1) tone(70, 0.22, 0.12 * vol * k, 'sine', 38);                // heartbeat kick
  if (k > 0.3 && n % 4 === 2) tone(66, 0.2, 0.08 * vol * k, 'sine', 40, { delay: 0.18 });
  if (k > 0.55) burst(0.05, 7000, 0.025 * vol * k, 'highpass', { delay: 0.25 });          // hats
  if (k > 0.78 && n % 8 === 5) { tone(220, 0.6, 0.04 * vol, 'square', 208); tone(311, 0.6, 0.03 * vol, 'square', 294); }   // stab
}

/* ---------- 46 distant gunfire */
function p74bGunTick(dt) {
  if (!M || !M.def || !inMatch() || M.mode === 'range' || M.mode === 'camp' || G.state !== 'playing' || !actx) return;
  if ((P74B.gunT -= dt) > 0) return; P74B.gunT = rnd(14, 32);
  const a = rnd(0, TAU), d = rnd(120, 220), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, o = at(x, z, 40); o.vol = (o.vol || 1) * 0.55;
  const auto = Math.random() < 0.6, n = auto ? (4 + Math.random() * 8) | 0 : (1 + Math.random() * 3) | 0, gap = auto ? rnd(0.07, 0.11) : rnd(0.35, 0.7);
  for (let i = 0; i < n; i++) burst(0.18, 900, 0.09, 'lowpass', Object.assign({}, o, { delay: i * gap + rnd(0, 0.02) }));
  if (Math.random() < 0.4) { const d2 = n * gap + rnd(0.4, 1.2); for (let i = 0; i < 3; i++) burst(0.2, 700, 0.07, 'lowpass', Object.assign({}, o, { delay: d2 + i * rnd(0.09, 0.14) })); }   // someone answers
  P74B.lastGun = { d: Math.round(d), n };
}

/* ---------- 47 the back room window */
function p74bSky(h) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d');
  const sky = h >= 5 && h < 8 ? ['#2a3a6a', '#e89a6a', '#ffd9a0'] : h >= 8 && h < 17 ? ['#3a7ad0', '#8ec0f0', '#cfe6ff'] : h >= 17 && h < 20 ? ['#2a2050', '#c0506a', '#ffa860'] : ['#03040c', '#0a1030', '#1a2040'];
  const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, sky[0]); g.addColorStop(0.6, sky[1]); g.addColorStop(1, sky[2]); x.fillStyle = g; x.fillRect(0, 0, 256, 192);
  const night = h >= 20 || h < 5;
  if (night) { for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + (i * 37 % 7) / 10})`; x.fillRect((i * 97) % 256, (i * 53) % 120, 1.5, 1.5); } x.fillStyle = '#f0f0e0'; x.beginPath(); x.arc(190, 40, 14, 0, 7); x.fill(); x.fillStyle = sky[0]; x.beginPath(); x.arc(196, 36, 12, 0, 7); x.fill(); }
  else if (h >= 8 && h < 17) { x.fillStyle = 'rgba(255,255,240,.95)'; x.beginPath(); x.arc(60, 40, 16, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; for (const [cx, cy] of [[150, 50], [175, 45], [200, 55]]) { x.beginPath(); x.arc(cx, cy, 16, 0, 7); x.fill(); } }
  else { x.fillStyle = 'rgba(255,200,120,.9)'; x.beginPath(); x.arc(128, 150, 22, 0, 7); x.fill(); }
  x.fillStyle = night ? '#05060a' : '#1a1c22'; for (let i = 0, px = 0; px < 256; i++) { const w = 18 + (i * 29 % 26), hh = 40 + (i * 41 % 70); x.fillRect(px, 192 - hh, w, hh); if (night) { x.fillStyle = '#ffd070'; for (let k = 0; k < 4; k++) if ((i * 7 + k) % 3 === 0) x.fillRect(px + 4 + (k % 2) * 8, 192 - hh + 8 + k * 10, 3, 4); x.fillStyle = '#05060a'; } px += w + 2; }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function p74bWindow() {
  const MD = typeof window.MD_GET === 'function' ? window.MD_GET() : null; if (!MD || !MD.built || !MD.g) return;
  const h = window.P74_HOUR !== undefined ? window.P74_HOUR : new Date().getHours();
  if (!P74B.win) {
    const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g.add(glass); const fm = new THREE.MeshStandardMaterial({ color: 0x2a2c2c, roughness: 0.6, metalness: 0.5 });
    for (const [w, hh, px, py] of [[1.2, 0.06, 0, 0.405], [1.2, 0.06, 0, -0.405], [0.06, 0.87, 0.57, 0], [0.06, 0.87, -0.57, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.06), fm); m.position.set(px, py, 0.02); g.add(m); }
    for (let i = -2; i <= 2; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 6), fm); b.position.set(i * 0.2, 0, 0.05); g.add(b); }
    g.position.set(4.39, 2.05, -3.7); g.rotation.y = -Math.PI / 2; g.traverse(o => o.layers.set(7)); MD.g.add(g); P74B.win = { g, glass };
  }
  if (h !== P74B.winHour) { P74B.winHour = h; const m = P74B.win.glass.material; if (m.map) m.map.dispose(); m.map = p74bSky(h); m.needsUpdate = true; }
}

/* ---------- 48 bodies sink */
{ const _lg = leaveGame; leaveGame = function () { if (P74B.pud) { for (const m of P74B.pud) scene.remove(m); P74B.pud = null; } for (const d of P74B.drips) scene.remove(d.l); P74B.drips.length = 0; return _lg.apply(this, arguments); }; }
{ const _ud = updateDying; updateDying = function (dt) {
  _ud(dt);
  for (const d of dying) {
    const end = d.rd ? 14 : d.e.dog ? 12 : 12, left = end - d.t; if (left > 1.5) continue;
    const root = d.e.group; root.position.y -= dt * 0.55; if (d.rd && d.rd.gun && d.rd.gun.o) d.rd.gun.o.position.y -= dt * 0.4;
    if (!d.p74s) { d.p74s = 1; P74B.sinks++; try { const p = root.position; puff(p.x, p.y + 0.1, p.z, { color: 0x8a8070, size: 0.5, grow: 1.2, life: 1.2, vy: 0.2, op: 0.35, minor: 1 }); } catch (e) {} }
  }
}; }

/* ---------- 49 rain drips + growing puddles */
const P74_DRIP_G = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.16, 0)]);
const P74_DRIP_M = new THREE.LineBasicMaterial({ color: 0xbfd6e8, transparent: true, opacity: 0.6 });
function p74bRainTick(dt) {
  const rain = typeof AMB !== 'undefined' && AMB.kind === 'rain' && G.state === 'playing';
  for (let i = P74B.drips.length - 1; i >= 0; i--) { const d = P74B.drips[i]; d.v += 9.8 * dt; d.l.position.y -= d.v * dt; if (d.l.position.y < d.floor) { try { puff(d.l.position.x, d.floor + 0.02, d.l.position.z, { color: 0xbfd6e8, size: 0.06, grow: 0.6, life: 0.25, op: 0.4, minor: 1 }); } catch (e) {} scene.remove(d.l); P74B.drips.splice(i, 1); } }
  if (!rain) { P74B.pudK = 1; if (P74B.pud) { for (const m of P74B.pud) scene.remove(m); P74B.pud = null; } return; }
  P74B.pudK = Math.min(1.7, P74B.pudK + dt * 0.005); p74bPuddles();
  if ((P74B.dripT -= dt) > 0 || P74B.drips.length > 40) return; P74B.dripT = 0.06;
  // roof edges near me: the top edge of a box 2.5-9 m up, within 10 m
  const bs = boxesNear(P.x + rnd(-8, 8), P.z + rnd(-8, 8)); if (!bs || !bs.length) return;
  const b = bs[(Math.random() * bs.length) | 0]; if (!b || b.top < 2.4 || b.top > 12 || (b.maxx - b.minx) < 1.5) return;
  const side = (Math.random() * 4) | 0, t = Math.random(), x = side < 2 ? lerp(b.minx, b.maxx, t) : side === 2 ? b.minx - 0.05 : b.maxx + 0.05, z = side >= 2 ? lerp(b.minz, b.maxz, t) : side === 0 ? b.minz - 0.05 : b.maxz + 0.05;
  if (Math.hypot(x - P.x, z - P.z) > 12) return;
  const l = new THREE.Line(P74_DRIP_G, P74_DRIP_M); l.position.set(x, b.top, z); scene.add(l); P74B.drips.push({ l, v: 0, floor: groundAt(x, z, b.top - 0.5) }); P74B.dripN = (P74B.dripN || 0) + 1;
}

// the map's puddle spots (p169a MPL.puddles) get a wet sheen that spreads while it rains
let P74_PUD_G = null, P74_PUD_M = null;
function p74bPuddles() {
  if (typeof MPL === 'undefined' || !MPL.puddles || !MPL.puddles.length) return;
  if (!P74B.pud) {
    if (!P74_PUD_G) { P74_PUD_G = new THREE.CircleGeometry(1, 28); P74_PUD_G.rotateX(-Math.PI / 2); P74_PUD_M = new THREE.MeshStandardMaterial({ color: 0x1a2026, roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
    P74B.pud = MPL.puddles.slice(0, 40).map(p => { const m = new THREE.Mesh(P74_PUD_G, P74_PUD_M); m.position.set(p.x, p.y + 0.012, p.z); m.userData.r = p.r; m.renderOrder = 2; scene.add(m); return m; });
  }
  for (const m of P74B.pud) m.scale.setScalar(m.userData.r * 0.7 * P74B.pudK);
}

/* ---------- 50 breath + heat haze */
function p74bAir(dt) {
  if (!M || G.state !== 'playing' || !curMap) return;
  const snow = /whiteout|snow/.test(curMap) || (typeof AMB !== 'undefined' && AMB.kind === 'snow'), desert = /dustwater/.test(curMap);
  if (snow && (P74B.breathT -= dt) <= 0) {
    P74B.breathT = rnd(2.6, 4); const f = new THREE.Vector3(0, -0.12, -0.45).applyQuaternion(camera.quaternion).add(camera.position);
    try { puff(f.x, f.y, f.z, { color: 0xeef4ff, size: 0.12, grow: 0.9, life: 1.1, vy: 0.15, op: 0.22, minor: 1 }); P74B.breaths = (P74B.breaths || 0) + 1; } catch (e) {}
    for (const e of enemies) { if (!e.group || !e.entry || e.entry.alive === false || Math.random() < 0.6) continue; const p = e.group.position; if (Math.hypot(p.x - P.x, p.z - P.z) > 25) continue;
      const fx = Math.sin(e.group.rotation.y), fz = Math.cos(e.group.rotation.y); try { puff(p.x + fx * 0.3, p.y + 1.62, p.z + fz * 0.3, { color: 0xeef4ff, size: 0.1, grow: 0.8, life: 1, vy: 0.12, op: 0.2, minor: 1 }); } catch (er) {} }
  }
  if (desert && typeof GA !== 'undefined' && GA.shim) {   // heat haze: one shimmer source low in front of you, as far off as the ground allows
    const v = GA.shim[3], f = new THREE.Vector3(0, 0, -18).applyQuaternion(camera.quaternion); f.y = 0; const x = camera.position.x + f.x, z = camera.position.z + f.z, p = new THREE.Vector3(x, groundAt(x, z, 50) + 0.4, z).project(camera);
    if (p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2) { v.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, 0.35, 0.35); P74B.haze = true; }
  }
}
{ const _gs = gaShimTick; gaShimTick = function (dt) { const r = _gs.apply(this, arguments); try { p74bAir(0); } catch (e) {} return r; }; }

{ const _tk = tick; tick = function (dt) {
  _tk(dt);
  try { p74bZTick(dt); p74bGunTick(dt); p74bRainTick(dt); if (G.state === 'playing') p74bAir(dt); } catch (e) {}
}; }
setInterval(() => { try { if (typeof curScreen !== 'undefined' && (curScreen === 'menu' || curScreen === 'lobby')) p74bWindow(); } catch (e) {} }, 1000);
window.P74B_GET = () => P74B;
