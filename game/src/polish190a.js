/* ================================================================== 1.2.190 GROUND TEXTURES, WEATHER UNDER ROOFS, CRATERS (polish190a.js, state P90)
   - MUD / HAY / BARK: MAT.mud, MAT.graveMud, MAT.hay, MAT.deadGrass and MAT.bark were made from TEX.concrete, so once the scanned photos
     loaded (realtex.js swaps the image in place) they all showed the concrete-wall photo. Mud now uses the ground scan (brown mud and
     leaves), hay / dead grass / bark get drawn textures of their own (straw, dry grass, bark) - like snow in 1.2.189.
   - WEATHER UNDER ROOFS: rain / snow / leaves (events2.js AMB points) and the LAST TOKE storm rain fell straight through roofs into
     rooms. Every drop that is under something (the roof height map gfxmat.js builds per map, GM.roof) is moved back up above it.
     Forced weather (custom RULES, zombies storms) no longer rains on indoor maps.
   - CRATERS: a blast near the ground leaves a real crater. On sand / snow / dirt the dug crater (polish189a.js) is scorched black
     with soot; on hard ground (concrete, asphalt, tiles...) a cracked, chipped pit with soot streaks and a bump map (it catches the
     light like a dent), a ring of broken chunks in the ground's own colour, scorch on walls right next to it. The old flat scorch
     disc (always put at y 0, even on roofs and hills) is replaced. Every crater smoulders: smoke wisps for ~9 s, embers for ~3 s.
   window.P90_GET. */
'use strict';
const P90 = { texDone: {}, craters: [], smo: [], rub: null, rubI: 0, rubL: [], suppress: 0, n: { crater: 0, soft: 0, hard: 0, wall: 0, smoke: 0, drop: 0, tex: 0 } };

/* ---------- textures */
function p90Canvas(N, fn) { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; fn(g, N, r); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function p90Wrap(g, N, f) { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); f(); g.restore(); } }
const P90_TEX = {
  // straw: a warm base with hundreds of thin stalks every way, a few dark gaps
  hay: () => p90Canvas(256, (g, N, r) => { g.fillStyle = '#b89a52'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 70; i++) { const x = r() * N, y = r() * N, rr = 6 + r() * 20; g.fillStyle = 'rgba(70,52,20,' + (0.15 + r() * 0.2) + ')'; p90Wrap(g, N, () => { g.beginPath(); g.ellipse(x, y, rr, rr * 0.5, r() * 3, 0, 7); g.fill(); }); }
    for (let i = 0; i < 1300; i++) { const x = r() * N, y = r() * N, a = (r() - 0.5) * 1.4 + (r() < 0.5 ? 0 : Math.PI / 2) * 0.3, L = 8 + r() * 26, l = 120 + r() * 120;
      g.strokeStyle = 'rgba(' + (l | 0) + ',' + ((l * 0.86) | 0) + ',' + ((l * 0.45) | 0) + ',' + (0.5 + r() * 0.5) + ')'; g.lineWidth = 0.6 + r() * 1.4;
      p90Wrap(g, N, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }); } }),
  // dry grass: low brown-olive blades over dirt
  deadGrass: () => p90Canvas(256, (g, N, r) => { g.fillStyle = '#5a5236'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, rr = 8 + r() * 26; g.fillStyle = 'rgba(' + (r() < 0.5 ? '40,34,20' : '110,100,60') + ',' + (0.12 + r() * 0.15) + ')'; p90Wrap(g, N, () => { g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); }); }
    for (let i = 0; i < 1600; i++) { const x = r() * N, y = r() * N, a = -Math.PI / 2 + (r() - 0.5) * 1.6, L = 4 + r() * 12, l = 70 + r() * 90;
      g.strokeStyle = 'rgba(' + ((l * 1.05) | 0) + ',' + ((l * 0.98) | 0) + ',' + ((l * 0.55) | 0) + ',' + (0.45 + r() * 0.5) + ')'; g.lineWidth = 0.5 + r();
      p90Wrap(g, N, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }); } }),
  // bark: vertical ridges and dark furrows
  bark: () => p90Canvas(256, (g, N, r) => { g.fillStyle = '#4a3c30'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 46; i++) { const x = r() * N, w = 3 + r() * 9; g.fillStyle = 'rgba(20,14,10,' + (0.35 + r() * 0.4) + ')'; let xx = x; for (let y = -10; y < N + 10; y += 6) { xx += (r() - 0.5) * 3; p90Wrap(g, N, () => g.fillRect(xx, y, w * (0.4 + r() * 0.6), 7)); } }
    for (let i = 0; i < 500; i++) { const x = r() * N, y = r() * N; g.fillStyle = 'rgba(' + (r() < 0.5 ? '120,104,86' : '30,24,18') + ',' + (0.2 + r() * 0.3) + ')'; g.fillRect(x, y, 1 + r() * 3, 3 + r() * 10); } }),
};
function p90TexFix() {
  if (typeof MAT === 'undefined' || typeof TEX === 'undefined' || !TEX.concrete) return;
  const cm = TEX.concrete.map;
  for (const k of ['mud', 'graveMud']) { const m = MAT[k]; if (!m || m.userData.p90 || m.map !== cm || !TEX.ground) continue;
    m.map = TEX.ground.map; m.bumpMap = TEX.ground.bump || null; m.bumpScale = 0.03; m.normalMap = null; m.roughnessMap = null; m.roughness = 1; m.userData.realTex = false; m.userData.p90 = 1;
    m.color.setHex(k === 'mud' ? 0x9a8470 : 0x6a6250); m.needsUpdate = true; P90.n.tex++;
    try { if (typeof realTexRepatch === 'function') realTexRepatch(); } catch (e) {} }
  for (const k of ['hay', 'deadGrass', 'bark']) { const m = MAT[k]; if (!m || m.userData.p90 || m.map !== cm) continue;
    const t = P90.texDone[k] || (P90.texDone[k] = P90_TEX[k]()); try { t.repeat.copy(cm.repeat); } catch (e) {}
    m.map = t; m.bumpMap = t; m.bumpScale = k === 'bark' ? 0.06 : 0.03; m.normalMap = null; m.roughnessMap = null; m.roughness = 0.97; m.userData.realTex = true; m.userData.p90 = 1;
    m.color.setHex(0xffffff); m.needsUpdate = true; P90.n.tex++; }
}

/* ---------- weather under roofs: the roof height map (highest surface over each cell) */
function p90Roof(x, z) {
  try { const t = GM.roof.value; if (!t || !t.image || !t.image.data) return -999; const R = GM.rect.value, n = t.image.width, u = (x - R.x) / R.z, v = (z - R.y) / R.w;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return -999; const i = ((v * n) | 0) * n + ((u * n) | 0); return t.image.data[i * 4] / 255 * 80 - 10; } catch (e) { return -999; }
}
{ const _p = ambPick; ambPick = function () { const k = _p.apply(this, arguments); try { if (k && (MAPS[curMap] || {}).indoor) return ''; } catch (e) {} return k; }; }
{ const _t = ambTick; ambTick = function (dt) {
    const r = _t.apply(this, arguments);
    try { if (AMB.pts && AMB.kind !== 'haze') { const p = AMB.pts.geometry.attributes.position.array, cy = camera.position.y; let moved = 0;
        for (let j = 0; j < p.length; j += 3) { const h = p90Roof(p[j], p[j + 2]); if (h > -900 && p[j + 1] < h - 0.15) { const top = Math.max(h + 0.3, cy + 20); p[j + 1] = h + 0.3 + Math.random() * Math.max(0.5, top - h - 0.3); moved++; } }
        if (moved) { P90.n.drop += moved; AMB.pts.geometry.attributes.position.needsUpdate = true; } } } catch (e) {}
    return r; }; }
{ const _s = ltStormFx; ltStormFx = function (dt) {
    const r = _s.apply(this, arguments);
    try { if (LT.rain) { const p = LT.rain.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 6) { const h = p90Roof(p[i], p[i + 2]); if (h > -900 && p[i + 4] < h - 0.1) { p[i + 1] = p[i + 4] = -9999; } } } } catch (e) {}
    return r; }; }

/* ---------- craters */
// pit textures: colour + alpha (soot, cracks, chipped rim) and a height picture for the bump map
function p90CraterTex(seed) {
  const N = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, col = mk(), hgt = mk(), g = col.getContext('2d'), h = hgt.getContext('2d');
  let sd = 1234 + seed * 777; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, C = N / 2;
  h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, N, N);
  // soot: radial falloff + streaks thrown outward
  let gr = g.createRadialGradient(C, C, 0, C, C, C); gr.addColorStop(0, 'rgba(12,10,8,0.95)'); gr.addColorStop(0.35, 'rgba(16,13,10,0.8)'); gr.addColorStop(0.7, 'rgba(22,18,14,0.35)'); gr.addColorStop(1, 'rgba(22,18,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, r0 = 30 + r() * 20, r1 = r0 + 30 + r() * 70, w = 2 + r() * 7; g.strokeStyle = 'rgba(10,8,6,' + (0.15 + r() * 0.35) + ')'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.stroke(); }
  // the pit: an uneven edge
  const pts = []; const PR = 40 + r() * 6; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, rr = PR * (0.82 + r() * 0.32); pts.push([C + Math.cos(a) * rr, C + Math.sin(a) * rr]); }
  const poly = (x, fill) => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fillStyle = fill; x.fill(); };
  // chipped rim of fresh grey aggregate round the pit (raised in the height map)
  for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, rr = PR * (0.95 + r() * 0.5), x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr, s = 1.5 + r() * 4.5, l = 110 + r() * 70;
    g.fillStyle = 'rgba(' + (l | 0) + ',' + ((l * 0.97) | 0) + ',' + ((l * 0.92) | 0) + ',' + (0.35 + r() * 0.5) + ')'; g.fillRect(x - s / 2, y - s / 2, s, s); h.fillStyle = 'rgb(' + (170 + r() * 60 | 0) + ',0,0)'; h.fillRect(x - s / 2, y - s / 2, s, s); }
  poly(g, 'rgba(26,22,18,0.98)');
  gr = h.createRadialGradient(C, C, 0, C, C, PR * 1.1); gr.addColorStop(0, 'rgb(20,20,20)'); gr.addColorStop(0.75, 'rgb(80,80,80)'); gr.addColorStop(1, 'rgb(150,150,150)'); h.save(); poly(h, gr); h.restore();
  // broken gravel in the pit
  for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * PR * 0.9, x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr, s = 1 + r() * 4, l = 30 + r() * 50;
    g.fillStyle = 'rgba(' + (l | 0) + ',' + ((l * 0.92) | 0) + ',' + ((l * 0.85) | 0) + ',0.9)'; g.fillRect(x, y, s, s); h.fillStyle = 'rgb(' + (40 + r() * 60 | 0) + ',0,0)'; h.fillRect(x, y, s, s); }
  // cracks running out of the pit
  for (let i = 0; i < 11; i++) { let a = r() * Math.PI * 2, rr = PR * 0.9, x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr; const L = 30 + r() * 70; g.strokeStyle = 'rgba(8,6,5,0.85)'; h.strokeStyle = 'rgb(50,50,50)';
    for (const x2 of [g, h]) { x2.lineWidth = 1 + r() * 1.6; x2.beginPath(); x2.moveTo(x, y); }
    let px = x, py = y; for (let s = 0; s < L; s += 6) { a += (r() - 0.5) * 0.7; px += Math.cos(a) * 6; py += Math.sin(a) * 6; g.lineTo(px, py); h.lineTo(px, py); if (r() < 0.12) { g.moveTo(px, py); h.moveTo(px, py); } } g.stroke(); h.stroke(); }
  // the height map's alpha does not matter; fade the colour edge to nothing
  const t = new THREE.CanvasTexture(col), b = new THREE.CanvasTexture(hgt); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return { t, b };
}
function p90CraterMat(i) {
  P90.cmats = P90.cmats || []; if (P90.cmats[i]) return P90.cmats[i]; const T = p90CraterTex(i);
  const m = new THREE.MeshStandardMaterial({ map: T.t, bumpMap: T.b, bumpScale: 0.09, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  return P90.cmats[i] = m;
}
const _p90Rc = new THREE.Raycaster(), _p90O = new THREE.Vector3(), _p90D = new THREE.Vector3(0, -1, 0), _p90M = new THREE.Matrix4(), _p90Q = new THREE.Quaternion(), _p90S = new THREE.Vector3(), _p90P = new THREE.Vector3(), _p90E = new THREE.Euler();
// the ground's colour under a point (its material x texture average)
function p90GroundCol(x, y, z) {
  try { _p90O.set(x, y + 0.6, z); _p90Rc.set(_p90O, _p90D); _p90Rc.far = 1.5; const L = typeof p89Floors === 'function' ? p89Floors() : wallMeshes; const h = _p90Rc.intersectObjects(L, false)[0];
    if (h && h.object.material) { const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material; return typeof p89bTexCol === 'function' ? p89bTexCol(m) : m.color.getHex(); } } catch (e) {}
  return 0x77746e;
}
function p90RubbleInit() {
  if (P90.rub) return; const g = new THREE.DodecahedronGeometry(1, 0); const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  P90.rub = new THREE.InstancedMesh(g, m, 240); P90.rub.instanceMatrix.setUsage(THREE.DynamicDrawUsage); P90.rub.count = 0; P90.rub.frustumCulled = false; P90.rub.castShadow = true; P90.rub.receiveShadow = true; P90.rub.name = 'p90rub';
  const c = new THREE.Color(1, 1, 1); for (let i = 0; i < 240; i++) P90.rub.setColorAt(i, c); scene.add(P90.rub);
}
function p90Rim(x, y, z, rr, col) {
  if (G.noRender) return; p90RubbleInit(); if (!P90.rub.parent) scene.add(P90.rub); const c = new THREE.Color(col), n = 10 + (Math.random() * 6 | 0);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = rr * (0.75 + Math.random() * 0.6), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; let py = y; try { py = groundAt(px, pz, y + 0.4); } catch (e) {} if (Math.abs(py - y) > 0.3) continue;
    const s = 0.04 + Math.random() * 0.09, k = P90.rubI++ % 240; _p90E.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); _p90Q.setFromEuler(_p90E); _p90S.set(s * (1 + Math.random() * 0.8), s * 0.6, s); _p90P.set(px, py + s * 0.35, pz);
    _p90M.compose(_p90P, _p90Q, _p90S); P90.rub.setMatrixAt(k, _p90M); const cc = c.clone().multiplyScalar(0.75 + Math.random() * 0.5); P90.rub.setColorAt(k, cc); P90.rubL[k] = NOW + 90; }
  P90.rub.count = Math.min(240, Math.max(P90.rub.count, P90.rubI)); P90.rub.instanceMatrix.needsUpdate = true; if (P90.rub.instanceColor) P90.rub.instanceColor.needsUpdate = true;
}
// soot on soft ground: the dug height-field tiles (polish189a.js) get a burn layer the skin draws black
function p90Burn(x, z, R) {
  if (typeof P89 === 'undefined' || typeof p89Tile !== 'function') return 0; const T = P89.T, c = T / P89.N, W = P89.N + 1; let n = 0;
  for (let tx = Math.floor((x - R) / T); tx <= Math.floor((x + R) / T); tx++) for (let tz = Math.floor((z - R) / T); tz <= Math.floor((z + R) / T); tz++) {
    const t = p89Tile(tx, tz, true); if (!t) continue; if (!t.burn) t.burn = new Float32Array(W * W); let q0 = 1e9, q1 = -1, r0 = 1e9, r1 = -1;
    for (let r = 0; r <= P89.N; r++) { const wz = tz * T + r * c; if (Math.abs(wz - z) > R) continue; for (let q = 0; q <= P89.N; q++) { const wx = tx * T + q * c, d = Math.hypot(wx - x, wz - z) / R; if (d >= 1) continue;
      const nz = 0.75 + 0.25 * Math.sin(wx * 7.1 + wz * 3.3) * Math.sin(wx * 2.3 - wz * 5.7), ang = Math.atan2(wz - z, wx - x), streak = 0.65 + 0.35 * Math.sin(ang * 13 + x);
      const v = Math.min(1, (1 - d * d) * nz * (d > 0.45 ? streak : 1) * 1.15); const i = r * W + q; if (v > t.burn[i]) { t.burn[i] = v; n++; q0 = Math.min(q0, q); q1 = Math.max(q1, q); r0 = Math.min(r0, r); r1 = Math.max(r1, r); } } }
    if (q1 >= 0) p89Mark(t, q0, q1, r0, r1); }
  return n;
}
function p90HardCrater(x, y, z, rr) {
  if (G.noRender) return; const i = P90.n.hard % 3; let c = P90.craters.find(q => !q.m.visible);
  if (!c) { if (P90.craters.length < 14) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, p90CraterMat(i)); m.renderOrder = 2; m.receiveShadow = true; m.name = 'p90crater'; scene.add(m); c = { m }; P90.craters.push(c); } else { c = P90.craters.reduce((a, b) => (a.t0 < b.t0 ? a : b)); } }
  if (!c.m.parent) scene.add(c.m); c.m.material = p90CraterMat(i); c.m.material.opacity = 1; c.m.visible = true; c.m.position.set(x, y + 0.012, z); c.m.rotation.y = Math.random() * TAU; const s = rr * 2.9; c.m.scale.set(s, 1, s); c.t0 = NOW; c.op = 1;
  if (c.m.material.opacity !== 1) c.m.material.opacity = 1;
}
// scorch the walls right beside a blast
function p90WallScorch(p) {
  if (typeof addDecal !== 'function') return; const o = new THREE.Vector3(p.x, p.y + 0.7, p.z); let n = 0;
  for (let k = 0; k < 8 && n < 3; k++) { const a = k / 8 * TAU + 0.2, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); _p90Rc.set(o, d); _p90Rc.far = 2.2;
    const h = _p90Rc.intersectObjects(wallMeshes, false)[0]; if (!h || !h.face) continue; const nn = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (Math.abs(nn.y) > 0.4) continue;
    P90.suppress = 0; addDecal(h.point, nn, 'scorch', 1.6 + (2.2 - h.distance) * 0.6); n++; P90.n.wall++; }
}
function p90Crater(p, R) {
  if (!M || S.p189Sand === false && S.p189Debris === false) return; let gy = p.y; try { gy = groundAt(p.x, p.z, p.y + 0.4); } catch (e) {}
  if (p.y - gy > 1.3) return;   // air burst
  try { if (typeof p88cWaterY === 'function') { const wy = p88cWaterY(p.x, p.z); if (isFinite(wy) && wy > gy - 0.05 && Math.abs(wy - p.y) < 1.2) return; } } catch (e) {}
  const rr = clamp((R || 8) * 0.17, 0.85, 1.9); P90.n.crater++;
  const soft = typeof p89On === 'function' && p89On() && typeof p89Kind === 'function' && p89Kind(p.x, p.z) && Math.abs(gy - p89Base(p.x, p.z)) < 0.1;
  if (soft) { p90Burn(p.x, p.z, rr * 1.9); P90.n.soft++; }
  else { // flat hard ground only (stairs / ledges would leave a disc in the air)
    let flat = true; for (const [dx, dz] of [[rr, 0], [-rr, 0], [0, rr], [0, -rr]]) { let h = gy; try { h = groundAt(p.x + dx, p.z + dz, gy + 0.4); } catch (e) {} if (Math.abs(h - gy) > 0.12) { flat = false; break; } }
    if (flat) { p90HardCrater(p.x, gy, p.z, rr); P90.n.hard++; p90Rim(p.x, gy, p.z, rr * 0.55, p90GroundCol(p.x, gy, p.z)); } else { P90.suppress = 0; try { addDecal(new THREE.Vector3(p.x, gy, p.z), new THREE.Vector3(0, 1, 0), 'scorch', 3.2); } catch (e) {} } }
  try { p90WallScorch({ x: p.x, y: gy, z: p.z }); } catch (e) {}
  P90.smo.push({ x: p.x, y: gy, z: p.z, t: 0, life: 8 + Math.random() * 3, nt: 0, r: rr });
  if (P90.smo.length > 10) P90.smo.shift();
}
function p90SmokeTick(d) {
  for (let i = P90.smo.length - 1; i >= 0; i--) { const s = P90.smo[i]; s.t += d; if (s.t > s.life) { P90.smo.splice(i, 1); continue; } if ((s.nt -= d) > 0) continue; const k = 1 - s.t / s.life; s.nt = 0.18 + (1 - k) * 0.35;
    const a = Math.random() * TAU, rr = Math.random() * s.r * 0.6;
    try { puff(s.x + Math.cos(a) * rr, s.y + 0.15, s.z + Math.sin(a) * rr, { color: 0x3e3a36, size: 0.5 + Math.random() * 0.4, grow: 1.6, life: 2.6 + Math.random(), vy: 0.35 + Math.random() * 0.3, vx: (Math.random() - 0.5) * 0.3 + 0.15, vz: (Math.random() - 0.5) * 0.3, op: 0.18 + 0.22 * k, minor: 1 }); P90.n.smoke++;
      if (s.t < 3 && Math.random() < 0.7) puff(s.x + Math.cos(a) * rr * 0.6, s.y + 0.05, s.z + Math.sin(a) * rr * 0.6, { fire: 1, size: 0.07 + Math.random() * 0.06, grow: -0.02, life: 0.5 + Math.random() * 0.6, vy: 0.4 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4, op: 0.9, minor: 1 }); } catch (e) {} }
}
function p90CraterTick() {
  for (const c of P90.craters) { if (!c.m.visible) continue; const age = NOW - c.t0; if (age > 95) { c.m.visible = false; continue; } if (age > 85) { if (c.m.material.opacity !== 1) {} c.m.scale.multiplyScalar(0.995); } }
  if (P90.rub && P90.rub.count) { let ch = false; for (let k = 0; k < P90.rub.count; k++) if (P90.rubL[k] && NOW > P90.rubL[k]) { P90.rubL[k] = 0; _p90M.makeScale(0, 0, 0); P90.rub.setMatrixAt(k, _p90M); ch = true; } if (ch) P90.rub.instanceMatrix.needsUpdate = true; }
}
function p90Clear() {
  for (const c of P90.craters) c.m.visible = false; P90.smo.length = 0;
  if (P90.rub) { for (let k = 0; k < 240; k++) { _p90M.makeScale(0, 0, 0); P90.rub.setMatrixAt(k, _p90M); P90.rubL[k] = 0; } P90.rub.count = 0; P90.rubI = 0; P90.rub.instanceMatrix.needsUpdate = true; }
}
// the old flat scorch disc of explosionFx (always at y 0) is replaced by the crater above
{ const _ad = addDecal; addDecal = function (point, normal, kind) { if (P90.suppress && kind === 'scorch') { P90.suppress = 0; return; } return _ad.apply(this, arguments); }; }
{ const _ef = explosionFx; explosionFx = function (p) { P90.suppress = M && inMatchLike() ? 1 : 0; try { return _ef.apply(this, arguments); } finally { P90.suppress = 0; } }; }
{ const _x = explode; explode = function (p, src, R) {
    const r = _x.apply(this, arguments);
    try { if (p && M) p90Crater(p, R); } catch (e) {}
    return r; }; }

/* ---------- hooks */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { p90TexFix(); } catch (e) {}
    try { const d = Math.min(dt || 0, 0.1); if (P90.smo.length) p90SmokeTick(d); if ((P90.ct = (P90.ct || 0) - d) <= 0) { P90.ct = 0.5; p90CraterTick(); } } catch (e) {}
    return r; }; }
{ const _lm = loadMap; loadMap = function () { const r = _lm.apply(this, arguments); try { p90TexFix(); p90Clear(); if (P90.rub && !P90.rub.parent) scene.add(P90.rub); for (const c of P90.craters) if (!c.m.parent) scene.add(c.m); } catch (e) {} return r; }; }
{ const _sm = startMatch; startMatch = function () { try { p90Clear(); } catch (e) {} return _sm.apply(this, arguments); }; }
window.P90_GET = () => P90;
