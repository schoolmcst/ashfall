/* ================================================================== 1.2.187 part B: the world reacts (items 19-25).
   19 TYRES: shoot a parked car's tyre and it hisses flat with a jet of air and bits of rubber.
   20 LEAKS: shoot a barrel, a water tank or a tote and it springs a leak: a stream that slows to drips and splashes.
   21 BLASTS SHAKE THE LIGHTS: lamps near an explosion flicker, close ones can blow out, hanging lamps swing.
   22 TVs + MONITORS: shoot a screen and it bursts into static, then goes black and cracked.
   23 RADIOS: a radio on a table plays a tune you can hear across the room; shoot it and it stops.
   24 RATS: rats sit in dark corners and scurry off from footsteps, gunfire or your flashlight.
   25 WALL DUST: bullets into walls leave a little cloud of dust hanging in the air.
   window.P87B_GET. */
const P87B = { leak: [], tv: [], radio: [], tyres: [], drops: [], jets: [], rats: [], flick: [], ratT: 6, dustT: 0, statTex: null, crackMat: null, n: { tyre: 0, leak: 0, tv: 0, radio: 0, rat: 0, flick: 0, dust: 0, lampOut: 0 } };
const _p87bV = new THREE.Vector3(), _p87bN = new THREE.Vector3();
function p87bRec(list, o) { if (typeof P86B === 'undefined' || !P86B.rec) return; o.y = (o.y || 0) + (typeof BUILD_YOFF === 'number' ? BUILD_YOFF : 0); list.push(o); }
/* ---------- recording leak sources and screens while a map builds */
{ const _b = barrelAt; barrelAt = function (x, z, col = 'blue', y = 0) {
    const n0 = barrels.length, r = _b.apply(this, arguments);
    try { if (barrels.length === n0) p87bRec(P87B.leak, { x, z, y, r: 0.34, h: 0.9, kind: col === 'red' || col === 'yellow' ? 'oil' : 'water' }); } catch (e) {}
    return r; }; }
{ const _w = mpdWaterTank; mpdWaterTank = function (x, z, y = 0) { const r = _w.apply(this, arguments); try { p87bRec(P87B.leak, { x, z, y: y + 1.0, r: 0.98, h: 1.5, kind: 'water' }); } catch (e) {} return r; }; }
{ const _t = ibcTote; ibcTote = function (x, z, y = 0, q = 0) { const r = _t.apply(this, arguments); try { p87bRec(P87B.leak, { x, z, y: y + 0.12, r: 0.62, h: 1.0, kind: 'water', box: 1 }); } catch (e) {} return r; }; }
{ const _ba = batchAdd; batchAdd = function (key, geo, matrix) {
    const r = _ba.apply(this, arguments);
    try {
      if (key === 'screen' && typeof P86B !== 'undefined' && P86B.rec && geo && P87B.tv.length < 120) {
        if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox; const s = new THREE.Vector3(); bb.getSize(s); const c = new THREE.Vector3(); bb.getCenter(c);
        const m = matrix || new THREE.Matrix4(); c.applyMatrix4(m);   // batchAdd already lifted BUILD_YOFF in its own copy, the caller's matrix is not lifted
        if (typeof BUILD_YOFF === 'number') c.y += BUILD_YOFF;
        const ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map(v => v.transformDirection(m));
        const dims = [s.x, s.y, s.z], th = dims.indexOf(Math.min(...dims)), other = [0, 1, 2].filter(i => i !== th);
        if (dims[th] < 0.08 && Math.max(dims[other[0]], dims[other[1]]) > 0.12) {
          const n = ax[th].clone(); const up = Math.abs(ax[other[0]].y) > Math.abs(ax[other[1]].y) ? other[0] : other[1], side = up === other[0] ? other[1] : other[0];
          P87B.tv.push({ x: c.x, y: c.y, z: c.z, n, w: dims[side], h: dims[up], th: dims[th], up: ax[up].clone(), dead: 0 });
        }
      }
    } catch (e) {}
    return r; }; }
{ const _c = clearWorld; clearWorld = function () {
    try { P87B.leak.length = 0; P87B.tv.length = 0; P87B.radio.length = 0; P87B.tyres.length = 0; P87B.jets.length = 0; p87bRatsClear(); for (const d of P87B.drops) { d.on = 0; d.m.visible = false; } P87B.flick.length = 0; } catch (e) {}
    return _c.apply(this, arguments); }; }
{ const _l = loadMap; loadMap = function () { const r = _l.apply(this, arguments); try { if (r !== false) { p87bRadios(); for (const t of P87B.tv) t.vend = !!(typeof P86B !== 'undefined' && P86B.vend.some(v => Math.hypot(v.x - t.x, v.z - t.z) < (v.r || 0.7) + 0.9)); P87B.tv = P87B.tv.filter(t => !t.vend); } } catch (e) { reportError(e); } return r; }; }

/* ---------- 19 tyres */
function p87bTyreAt(pt) {
  if (typeof P86B === 'undefined') return null;
  for (const c of P86B.cars) {
    if (pt.y > c.y + 0.75 || pt.y < c.y - 0.1) continue;
    const lx = c.along ? pt.x - c.x : pt.z - c.z, lz = c.along ? pt.z - c.z : pt.x - c.x;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      if (Math.abs(lx - sx * 1.35) < 0.5 && Math.abs(lz - sz * 0.82) < 0.42) { const k = c.x.toFixed(1) + ',' + c.z.toFixed(1) + ',' + sx + sz; if (P87B.tyres.includes(k)) return null; return { c, k, x: c.along ? c.x + sx * 1.35 : c.x + sz * 0.95, z: c.along ? c.z + sz * 0.95 : c.z + sx * 1.35, nx: c.along ? 0 : sz, nz: c.along ? sz : 0 }; }
    }
  }
  return null;
}
function p87bTyre(t, pt) {
  P87B.tyres.push(t.k); P87B.n.tyre++;
  P87B.jets.push({ x: pt.x, y: Math.max(pt.y, t.c.y + 0.2), z: pt.z, nx: t.nx, nz: t.nz, t: 2.6, e: 0 });
  try { const o = at(pt.x, pt.z, 10); burst(0.08, 900, 0.5, 'lowpass', o); burst(2.6, 5200, 0.16, 'highpass', o); burst(2.2, 2600, 0.06, 'bandpass', o); chunks('dust', pt, 6, 2.2, 0.5); } catch (e) {}
  try { if (typeof botsHear === 'function') botsHear(pt.x, pt.z, -1, 14, 'P'); } catch (e) {}
}
function p87bJetTick(dt) {
  for (let i = P87B.jets.length - 1; i >= 0; i--) { const j = P87B.jets[i]; j.t -= dt; if (j.t <= 0) { P87B.jets.splice(i, 1); continue; }
    j.e += dt; const k = j.t / 2.6; if (j.e < 0.05 || G.noRender) continue; j.e = 0;
    puff(j.x + j.nx * 0.1, j.y, j.z + j.nz * 0.1, { color: 0xe8ecee, size: 0.12 + 0.12 * k, grow: 1.6, life: 0.45, vx: j.nx * 3.5 * k + (Math.random() - 0.5), vy: 0.2 + Math.random() * 0.4, vz: j.nz * 3.5 * k + (Math.random() - 0.5), op: 0.3 * k + 0.05, minor: 1 }); }
}

/* ---------- 20 leaks */
function p87bLeakAt(pt) {
  for (const L of P87B.leak) {
    if (pt.y < L.y - 0.05 || pt.y > L.y + L.h + 0.05) continue;
    const d = L.box ? Math.max(Math.abs(pt.x - L.x), Math.abs(pt.z - L.z)) : Math.hypot(pt.x - L.x, pt.z - L.z);
    if (d < L.r + 0.12) return L;
  }
  return null;
}
function p87bLeak(L, pt, n) {
  L.holes = L.holes || []; if (L.holes.length >= 3) return;
  P87B.n.leak++;
  const nn = n.clone(); nn.y = 0; if (nn.lengthSq() < 0.01) nn.set(pt.x - L.x, 0, pt.z - L.z); nn.normalize();
  const hole = { L, x: pt.x + nn.x * 0.02, y: pt.y, z: pt.z + nn.z * 0.02, nx: nn.x, nz: nn.z, t: 7, e: 0, gy: L.y - (L.box ? 0.12 : L.h === 1.5 ? 1.0 : 0) };
  L.holes.push(hole); P87B.leakHoles = P87B.leakHoles || []; P87B.leakHoles.push(hole);
  if (P87B.leakHoles.length > 6) P87B.leakHoles.shift();
  try { const o = at(pt.x, pt.z, 8); tone(1400, 0.12, 0.08, 'sine', 600, o); burst(0.3, 1800, 0.08, 'bandpass', o); } catch (e) {}
}
function p87bDrop() {
  let d = P87B.drops.find(q => !q.on); if (d) return d;
  if (P87B.drops.length >= 70) return null;
  if (!P87B.dropGeo) { P87B.dropGeo = new THREE.SphereGeometry(0.022, 5, 4); P87B.dropMat = { water: new THREE.MeshStandardMaterial({ color: 0x9cc6d8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.8 }), oil: new THREE.MeshStandardMaterial({ color: 0x1a1408, roughness: 0.1, metalness: 0.4 }) }; }
  d = { m: new THREE.Mesh(P87B.dropGeo, P87B.dropMat.water), on: 0 }; d.m.visible = false; scene.add(d.m); P87B.drops.push(d); return d;
}
function p87bLeakTick(dt) {
  const hs = P87B.leakHoles || [];
  for (let i = hs.length - 1; i >= 0; i--) { const h = hs[i]; h.t -= dt; if (h.t <= 0) { hs.splice(i, 1); continue; }
    if (G.noRender) continue;
    const k = Math.min(1, h.t / 4); h.e += dt; const gap = 0.025 + (1 - k) * 0.4; if (h.e < gap) continue; h.e = 0;
    const d = p87bDrop(); if (!d) continue; const sp = 0.4 + 1.6 * k;
    d.on = 1; d.m.material = P87B.dropMat[h.L.kind] || P87B.dropMat.water; d.m.visible = true; d.m.position.set(h.x, h.y, h.z); d.vx = h.nx * sp; d.vz = h.nz * sp; d.vy = 0.1; d.gy = h.gy; d.kind = h.L.kind;
    if (Math.random() < 0.08) try { const o = at(h.x, h.z, 5); tone(900 + Math.random() * 500, 0.05, 0.02, 'sine', 400, o); } catch (e) {} }
  for (const d of P87B.drops) { if (!d.on) continue;
    d.vy -= 9.8 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt;
    if (d.m.position.y <= d.gy + 0.01) { d.on = 0; d.m.visible = false;
      if (Math.random() < 0.3) puff(d.m.position.x, d.gy + 0.03, d.m.position.z, { color: d.kind === 'oil' ? 0x241a0c : 0xd6e8ee, size: 0.08, grow: 1.4, life: 0.25, op: 0.45, minor: 1 });
      P87B.pool = (P87B.pool || 0) + 1; if (P87B.pool % 40 === 0) try { _p87bV.set(d.m.position.x, d.gy + 0.004, d.m.position.z); addDecal(_p87bV, _p87bN.set(0, 1, 0), d.kind === 'oil' ? 'scorch' : 'hole', 0.5); } catch (e) {} } }
}

/* ---------- 21 blasts shake the lights */
{ const _x = explode; explode = function (p) {
    const r = _x.apply(this, arguments);
    try { if (p) p87bBlast(p); } catch (e) {}
    return r; }; }
function p87bBlast(p) {
  if (typeof GL !== 'undefined') for (const L of GL.lamps) { if (L.p84dead || !L.l) continue; const d = Math.hypot(L.x - p.x, L.z - p.z, (L.y || 0) - (p.y || 0)); if (d > 18) continue;
    if (d < 8 && Math.random() < 0.15 && typeof p84bBreakLamp === 'function') { p84bBreakLamp({ L }); P87B.n.lampOut++; continue; }
    if (!P87B.flick.includes(L)) P87B.flick.push(L); L.p87f = 0.7 + (1 - d / 18) * 0.9; P87B.n.flick++; }
  if (typeof MPL !== 'undefined' && MPL.hangs) for (const h of MPL.hangs) { if (!h.o) continue; const d = Math.hypot(h.o.position.x - p.x, h.o.position.z - p.z); if (d < 12) h.v = (h.v || 0) + (1 - d / 12) * 5 * (Math.random() < 0.5 ? -1 : 1); }
  for (const r of P87B.radio) if (r.on && Math.hypot(r.x - p.x, r.z - p.z) < 3) p87bRadioKill(r);
  for (const rt of P87B.rats) if (rt.on && Math.hypot(rt.m.position.x - p.x, rt.m.position.z - p.z) < 14) p87bRatFlee(rt, p.x, p.z);
}
function p87bFlickTick(dt) {
  for (let i = P87B.flick.length - 1; i >= 0; i--) { const L = P87B.flick[i]; L.p87f -= dt;
    if (L.p84dead) { P87B.flick.splice(i, 1); continue; }
    if (L.p87f <= 0) { if (!L.kind) L.l.intensity = L.i0; P87B.flick.splice(i, 1); continue; }
    L.l.intensity = L.i0 * (Math.random() < 0.45 ? 0.08 : 0.7 + Math.random() * 0.5); }
}

/* ---------- 22 screens */
function p87bTvAt(pt) {
  for (const t of P87B.tv) { if (t.dead || t.vend) continue; if (t.vend === undefined) { t.vend = !!(typeof P86B !== 'undefined' && P86B.vend.some(v => Math.hypot(v.x - t.x, v.z - t.z) < (v.r || 0.7) + 0.9)); if (t.vend) continue; } const dx = pt.x - t.x, dy = pt.y - t.y, dz = pt.z - t.z;
    const off = Math.abs(dx * t.n.x + dy * t.n.y + dz * t.n.z); if (off > 0.2) continue;
    const v = dx * t.up.x + dy * t.up.y + dz * t.up.z, hz = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - v * v - off * off));
    if (Math.abs(v) < t.h / 2 + 0.05 && hz < t.w / 2 + 0.05) return t; }
  return null;
}
function p87bStatic() {
  if (!P87B.statTex) { const c = document.createElement('canvas'); c.width = 64; c.height = 48; P87B.statCv = c; P87B.statTex = new THREE.CanvasTexture(c); P87B.statTex.magFilter = THREE.NearestFilter; }
  const c = P87B.statCv, x = c.getContext('2d'), im = x.createImageData(64, 48), a = im.data;
  for (let i = 0; i < a.length; i += 4) { const v = Math.random() * 255 | 0; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
  x.putImageData(im, 0, 0); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, Math.random() * 48 | 0, 64, 3);
  P87B.statTex.needsUpdate = true; return P87B.statTex;
}
function p87bCrack() {
  if (P87B.crackMat) return P87B.crackMat;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#060708'; x.fillRect(0, 0, 128, 128);
  const cx = 50 + Math.random() * 28, cy = 50 + Math.random() * 28; x.strokeStyle = 'rgba(200,215,225,0.55)'; x.lineWidth = 1;
  for (let i = 0; i < 11; i++) { let px = cx, py = cy, a = Math.random() * TAU; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 6; s++) { a += (Math.random() - 0.5) * 0.7; px += Math.cos(a) * (8 + Math.random() * 12); py += Math.sin(a) * (8 + Math.random() * 12); x.lineTo(px, py); } x.stroke(); }
  for (let r = 6; r < 30; r += 9) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.strokeStyle = 'rgba(200,215,225,0.18)'; x.stroke(); }
  x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy, 3, 0, TAU); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  P87B.crackMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.15, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -3 });
  return P87B.crackMat;
}
function p87bTv(t, pt) {
  t.dead = 1; P87B.n.tv++;
  if (!G.noRender) {
    const n = t.n.clone(); if (n.dot(_p87bV.set(P.x - t.x, (P.y + 1.5) - t.y, P.z - t.z)) < 0) n.negate();
    const geo = new THREE.PlaneGeometry(Math.max(0.1, t.w * 0.96), Math.max(0.08, t.h * 0.96));
    const sm = new THREE.MeshBasicMaterial({ map: p87bStatic(), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const pl = new THREE.Mesh(geo, sm); const off = (t.th || 0.02) / 2 + 0.01; pl.position.set(t.x + n.x * off, t.y + n.y * off, t.z + n.z * off);
    pl.up.copy(t.up); pl.lookAt(pl.position.x + n.x, pl.position.y + n.y, pl.position.z + n.z);
    scene.add(pl); worldObjs.push(pl); t.pl = pl; t.st = 1.5;
  }
  try { chunks('spark', pt, 12, 3, 0.4); chunks('metal', pt, 5, 2, 0.4); const o = at(pt.x, pt.z, 6); burst(0.15, 5000, 0.3, 'highpass', o); burst(1.4, 3000, 0.05, 'bandpass', o); tone(15000, 0.4, 0.02, 'sine', 9000, o); } catch (e) {}
}
function p87bTvTick(dt) {
  P87B.stF = (P87B.stF || 0) + 1; let any = false;
  for (const t of P87B.tv) { if (!t.pl || !(t.st > 0)) continue; t.st -= dt; any = true;
    if (t.st <= 0) { t.pl.material.dispose(); t.pl.material = p87bCrack(); try { _p87bV.copy(t.pl.position); chunks('spark', _p87bV, 5, 2, 0.3); } catch (e) {} } }
  if (any && P87B.stF % 3 === 0) p87bStatic();
}

/* ---------- 23 radios */
const P87_TUNES = [[392, 440, 494, 587, 494, 440, 392, 330], [330, 392, 440, 392, 330, 294, 262, 294], [523, 0, 440, 0, 392, 440, 523, 587], [262, 330, 392, 330, 349, 440, 392, 0]];
function p87bRadios() {
  if (typeof MPL === 'undefined' || !MPL.rec || !MPL.rec.tops || window.P87_NORADIO) return;
  const m = MAPS[curMap] || {}; if (m.hbOnly || m.brOnly) return;
  const tops = MPL.rec.tops.slice().filter(t => t[3] > 0.5 && t[4] > 0.35);
  const sp = (LAYOUT && LAYOUT.spawn) || [];
  const cands = tops.filter(t => sp.every(s => Math.hypot(s.x - t[0], s.z - t[1]) > 6)).map(t => ({ t, k: p86bHash(t[0] * 5.3, t[1] * 2.9) })).sort((a, b) => a.k - b.k);
  if (!P87B.radGeo) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#2a2622'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#121010'; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { x.beginPath(); x.arc(8 + i * 5, 10 + j * 7, 1.6, 0, TAU); x.fill(); }
    x.fillStyle = '#c9b98a'; x.fillRect(74, 10, 46, 16); x.fillStyle = '#5a1e10'; x.fillRect(96, 10, 2, 16); x.fillStyle = '#0c0c0c'; x.beginPath(); x.arc(84, 46, 7, 0, TAU); x.arc(108, 46, 7, 0, TAU); x.fill();
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
    P87B.radGeo = { body: new THREE.BoxGeometry(0.34, 0.19, 0.11), ant: new THREE.CylinderGeometry(0.004, 0.004, 0.34, 4), handle: new THREE.BoxGeometry(0.26, 0.02, 0.025),
      face: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), shell: new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.55, metalness: 0.1 }), chrome: new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.2, metalness: 0.9 }) };
  }
  const R = P87B.radGeo;
  for (const c of cands) {
    if (P87B.radio.length >= 2) break; const t = c.t;
    if (P87B.radio.some(r => Math.hypot(r.x - t[0], r.z - t[1]) < 15)) continue;
    const g = new THREE.Group(), mats = [R.shell, R.shell, R.shell, R.shell, R.face, R.shell];
    const body = new THREE.Mesh(R.body, mats); body.position.y = 0.095; body.castShadow = true; body.userData.p87radio = 1;
    const ant = new THREE.Mesh(R.ant, R.chrome); ant.position.set(0.13, 0.33, -0.03); ant.rotation.z = -0.35;
    const hd = new THREE.Mesh(R.handle, R.chrome); hd.position.set(0, 0.2, 0);
    g.add(body, ant, hd); g.position.set(t[0] + (c.k - 0.5) * Math.max(0, t[3] - 0.5) * 0.6, t[2], t[1]); g.rotation.y = Math.floor(c.k * 4) * Math.PI / 2;
    scene.add(g); worldObjs.push(g); g.updateMatrixWorld(true); wallMeshes.push(body);
    P87B.radio.push({ g, body, x: g.position.x, y: t[2], z: g.position.z, on: 1, tune: P87_TUNES[Math.floor(c.k * 97) % P87_TUNES.length], step: 0, tt: 0 });
  }
}
function p87bRadioKill(r) {
  if (!r.on) return; r.on = 0; P87B.n.radio++;
  try { _p87bV.set(r.x, r.y + 0.12, r.z); chunks('spark', _p87bV, 10, 2.5, 0.35); chunks('dust', _p87bV, 4, 1.5, 0.4); const o = at(r.x, r.z, 6); tone(700, 0.35, 0.06, 'square', 90, o); burst(0.2, 2400, 0.2, 'bandpass', o); } catch (e) {}
  r.g.rotation.z = 0.5; r.g.position.y = r.y - 0.03; r.g.children[1].rotation.z = -1.2; r.g.updateMatrixWorld(true);
}
function p87bRadioTick(dt) {
  if (!inMatch() || G.state !== 'playing') return;
  for (const r of P87B.radio) { if (!r.on) continue; r.tt += dt; if (r.tt < 0.26) continue; r.tt = 0;
    const d = Math.hypot(r.x - P.x, r.z - P.z); if (d > 26) continue;
    const f = r.tune[r.step++ % r.tune.length]; if (!f) continue;
    try { const o = at(r.x, r.z, 4); o.vol *= (S.p187Radio === false ? 0 : 0.8) * (typeof P86C !== 'undefined' && o.occ ? 0.6 : 1); tone(f, 0.2, 0.05, 'square', undefined, o); tone(f / 2, 0.24, 0.035, 'triangle', undefined, o); if (r.step % 2 === 0) burst(0.05, 6000, 0.015, 'highpass', o); } catch (e) {} }
}

/* ---------- 24 rats */
function p87bRatMesh() {
  if (!P87B.ratGeo) {
    const body = new THREE.SphereGeometry(0.07, 8, 6); body.scale(1, 0.75, 1.7); body.translate(0, 0.055, 0);
    const head = new THREE.ConeGeometry(0.045, 0.1, 7); head.rotateX(Math.PI / 2); head.translate(0, 0.06, 0.15);
    const tail = new THREE.CylinderGeometry(0.008, 0.003, 0.2, 4); tail.rotateX(Math.PI / 2 - 0.25); tail.translate(0, 0.03, -0.19);
    const ear = new THREE.SphereGeometry(0.02, 5, 4); const e1 = ear.clone(); e1.translate(0.03, 0.1, 0.11); const e2 = ear.clone(); e2.translate(-0.03, 0.1, 0.11);
    P87B.ratGeo = { parts: [body, head, e1, e2], tail, fur: new THREE.MeshStandardMaterial({ color: 0x3a332c, roughness: 0.95 }), pink: new THREE.MeshStandardMaterial({ color: 0x8a6a66, roughness: 0.7 }) };
  }
  const R = P87B.ratGeo, g = new THREE.Group();
  for (const p of R.parts) g.add(new THREE.Mesh(p, R.fur)); const tl = new THREE.Mesh(R.tail, R.pink); g.add(tl); g.userData.tail = tl;
  return g;
}
function p87bRatsClear() { for (const r of P87B.rats) { r.on = 0; r.m.visible = false; } }
function p87bSolid(x, z, y) { for (const b of boxesNear(x, z)) if (b.bot < y + 0.12 && b.top > y + 0.05 && x > b.minx - 0.06 && x < b.maxx + 0.06 && z > b.minz - 0.06 && z < b.maxz + 0.06) return true; return false; }
function p87bRatSpot() {
  const cand = [];
  for (let i = 0; i < 24; i++) {
    const b = boxes[(Math.random() * boxes.length) | 0]; if (!b || b.top - b.bot < 1.8 || b.bot > P.y + 1 || b.bot < P.y - 1.2) continue;
    const w = b.maxx - b.minx, d = b.maxz - b.minz, alongX = w > d, s = Math.random() < 0.5 ? -1 : 1;
    const x = alongX ? b.minx + Math.random() * w : (s < 0 ? b.minx - 0.12 : b.maxx + 0.12), z = alongX ? (s < 0 ? b.minz - 0.12 : b.maxz + 0.12) : b.minz + Math.random() * d;
    const dist = Math.hypot(x - P.x, z - P.z); if (dist < 7 || dist > 20) continue;
    let gy; try { gy = groundAt(x, z, b.bot + 0.3); } catch (e) { gy = b.bot; } if (gy === undefined || Math.abs(gy - b.bot) > 0.3) continue;
    const ok = !p87bSolid(x, z, gy);
    if (ok) cand.push({ x, z, y: gy, ax: alongX ? 1 : 0, az: alongX ? 0 : 1, dark: (typeof GL !== 'undefined' && GL.indoor > 0.4) || (typeof p77IsNight === 'function' && p77IsNight()) ? 1 : 0 });
    if (cand.length >= 3) break;
  }
  return cand[0] || null;
}
function p87bRatFlee(r, fx, fz) {
  if (r.flee > 0 || !r.on) return; r.flee = 2.6; P87B.n.rat++;
  const dot = (r.m.position.x - fx) * r.ax + (r.m.position.z - fz) * r.az; r.dir = dot >= 0 ? 1 : -1;
  try { const o = at(r.m.position.x, r.m.position.z, 5); for (let i = 0; i < 3; i++) tone(3200 + Math.random() * 1400, 0.06, 0.04, 'sine', 2400, Object.assign({}, o, { delay: o.delay + i * 0.09 })); burst(0.6, 4000, 0.03, 'highpass', o); } catch (e) {}
}
function p87bRatTick(dt) {
  if (!inMatch() || G.state !== 'playing' || G.holdT > 0 || window.P87_NORATS || G.noRender) return;
  const m = MAPS[curMap] || {}; if (M && (M.mode === 'range' || M.zomb || M.hh)) return;
  P87B.ratT -= dt;
  if (P87B.ratT <= 0) { P87B.ratT = 7 + Math.random() * 9;
    if (P87B.rats.filter(r => r.on).length < 2 && boxes.length) { const s = p87bRatSpot();
      if (s && (s.dark || Math.random() < 0.4)) { let r = P87B.rats.find(q => !q.on); if (!r && P87B.rats.length < 4) { r = { m: p87bRatMesh() }; scene.add(r.m); P87B.rats.push(r); }
        if (r) { r.on = 1; r.flee = 0; r.life = 40; r.m.visible = true; r.m.scale.setScalar(1); r.m.position.set(s.x, s.y, s.z); r.ax = s.ax; r.az = s.az; r.y0 = s.y; r.m.rotation.y = Math.atan2(s.ax, s.az) + (Math.random() < 0.5 ? Math.PI : 0); r.ph = Math.random() * 10; } } } }
  const spd = Math.hypot(P.vx || 0, P.vz || 0), lightOn = typeof P77B !== 'undefined' && P77B.flashOn && P77B.spot && P77B.spot.intensity > 0;
  for (const r of P87B.rats) { if (!r.on) continue; r.ph += dt; r.life -= dt;
    const p = r.m.position, d = Math.hypot(p.x - P.x, p.z - P.z);
    if (r.flee > 0) { r.flee -= dt; const sp = 5.2;
      const nx = p.x + r.ax * r.dir * sp * dt, nz = p.z + r.az * r.dir * sp * dt;
      const blocked = p87bSolid(nx, nz, r.y0);
      if (blocked) r.dir = -r.dir; else p.set(nx, r.y0 + Math.abs(Math.sin(r.ph * 30)) * 0.015, nz);
      r.m.rotation.y = Math.atan2(r.ax * r.dir, r.az * r.dir); if (r.m.userData.tail) r.m.userData.tail.rotation.y = Math.sin(r.ph * 40) * 0.4;
      if (r.flee < 0.5) r.m.scale.setScalar(Math.max(0.01, r.flee / 0.5));
      if (r.flee <= 0) { r.on = 0; r.m.visible = false; }
      continue; }
    // sitting: sniff and twitch
    if (r.m.userData.tail) r.m.userData.tail.rotation.y = Math.sin(r.ph * 3) * 0.3; r.m.children[1].rotation.x = Math.sin(r.ph * 14) > 0.7 ? 0.08 : 0;
    let scare = (d < 4.5 && spd > 1.2 && !(P.crouch && spd < 3)) || d < 1.8;
    if (!scare && lightOn && d < 12) { _p87bV.set(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z).normalize(); camera.getWorldDirection(_p87bN); if (_p87bV.dot(_p87bN) > 0.9) scare = true; }
    if (scare) p87bRatFlee(r, P.x, P.z);
    else if (r.life <= 0 || d > 34) { r.on = 0; r.m.visible = false; }
  }
}

/* ---------- the shot hook: 19 20 22 23 25 */
{ const _h = hitEffects; hitEffects = function (h, enemyHit) {
    const r = _h.apply(this, arguments);
    try {
      if (enemyHit || !h || !h.point) return r;
      const mine = typeof P86 !== 'undefined' && P86.inShoot, pt = h.point, o = h.object;
      _p87bN.set(0, 1, 0); if (h.face && h.face.normal && o) _p87bN.copy(h.face.normal).transformDirection(o.matrixWorld);
      if (mine && o && o.userData && o.userData.p87radio) { const rr = P87B.radio.find(q => q.body === o); if (rr) p87bRadioKill(rr); return r; }
      if (mine) {
        const t = p87bTyreAt(pt); if (t) p87bTyre(t, pt);
        const L = p87bLeakAt(pt); if (L) p87bLeak(L, pt, _p87bN);
        const tv = p87bTvAt(pt); if (tv) p87bTv(tv, pt);
        for (const rt of P87B.rats) if (rt.on && Math.hypot(rt.m.position.x - pt.x, rt.m.position.z - pt.z) < 8) p87bRatFlee(rt, pt.x, pt.z);
      }
      // 25: hanging wall dust (walls and floors that are not metal, water or glass)
      const m = o && o.material;
      if (S.p187Dust !== false && !G.noRender && Math.abs(_p87bN.y) < 0.6 && !(m && (m === MAT.water || m.metalness > 0.5 || m.transparent))) {
        const now = performance.now(); if (now - P87B.dustT > 110) { P87B.dustT = now; P87B.n.dust++;
          puff(pt.x + _p87bN.x * 0.2, pt.y, pt.z + _p87bN.z * 0.2, { color: 0xa69e8e, size: 0.32, grow: 0.55, life: 2.6, vx: _p87bN.x * 0.12, vy: -0.04, vz: _p87bN.z * 0.12, op: 0.22, minor: 1 }); }
      }
    } catch (e) {}
    return r; }; }
/* bots' shots scare rats too */
{ const _bs = botShoot; botShoot = function (e) {
    const r = _bs.apply(this, arguments);
    try { if (e && e.group) for (const rt of P87B.rats) if (rt.on && Math.hypot(rt.m.position.x - e.group.position.x, rt.m.position.z - e.group.position.z) < 9) p87bRatFlee(rt, e.group.position.x, e.group.position.z); } catch (er) {}
    return r; }; }

if (S.p187Dust === undefined) S.p187Dust = true; if (S.p187Radio === undefined) S.p187Radio = true;
try { DEFAULTS.p187Dust = true; DEFAULTS.p187Radio = true;
  SCHEMA.GAMEPLAY.push({ k: 'p187Dust', t: 'toggle', name: 'WALL DUST', hint: 'Bullets into walls leave a little cloud of dust hanging in the air' });
  SCHEMA.AUDIO.push({ k: 'p187Radio', t: 'toggle', name: 'RADIOS ON MAPS', hint: 'Radios on tables play a tune you can shoot off' }); } catch (e) {}

{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { const d = Math.min(dt || 0, 0.1); p87bJetTick(d); p87bLeakTick(d); p87bFlickTick(d); p87bTvTick(d); p87bRadioTick(d); p87bRatTick(d); } catch (e) { if (!P87B.err) { P87B.err = 1; reportError(e); } }
    return r; }; }
{ const _s = startMatch; startMatch = function () {
    try {
      P87B.tyres.length = 0; P87B.jets.length = 0; P87B.leakHoles = []; for (const L of P87B.leak) L.holes = [];
      for (const L of P87B.flick) if (L.l && !L.kind) L.l.intensity = L.i0; P87B.flick.length = 0;
      for (const t of P87B.tv) { t.dead = 0; if (t.pl) { scene.remove(t.pl); const i = worldObjs.indexOf(t.pl); if (i >= 0) worldObjs.splice(i, 1); t.pl.geometry.dispose(); t.pl = null; } }
      for (const r of P87B.radio) { r.on = 1; r.step = 0; r.g.rotation.z = 0; r.g.position.y = r.y; r.g.children[1].rotation.z = -0.35; r.g.updateMatrixWorld(true); }
      p87bRatsClear(); P87B.ratT = 6;
    } catch (e) {}
    return _s.apply(this, arguments); }; }
window.P87B_GET = () => P87B;
