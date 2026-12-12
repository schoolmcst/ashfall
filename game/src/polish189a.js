/* ================================================================== 1.2.189 SAND, SNOW AND DIRT (polish189a.js, state P89)
   Soft ground you can dig into. On sand (dustwater, beaches), snow (whiteout, winter STASH ISLAND) and dirt/grass (ridgeline, smokeout,
   greenhouse yards, the island inland) the ground is a height field that really changes:
   - tiles of 8 m x 8 m with 96 x 96 cells (8.3 cm) are made where something touches the ground (max P89_MAXT, oldest dropped);
   - footsteps press dents (snow packs down, sand pushes a little rim up), slides plough a groove, hard landings, bullets dig pits,
     blasts dig craters, bodies leave a print, golf carts / bikes leave tyre tracks, grenades thud in and stop;
   - SAND FLOWS: every 1/20 s cells steeper than the angle of repose (sand 33 deg, dirt 45, snow 60) pour material downhill, so a
     fresh crater slumps into a bowl;
   - GRAINS: InstancedMesh of 700 grains / clods / snow lumps thrown by hits, blasts, sprinting, sliding and tyres; they fly with
     gravity and drag and land back INTO the height field (the material is kept);
   - you sink a bit in a crater (camera), sand and deep snow slow you a little, wind blows sand / snow streaks along the ground.
   Drawn as a see-through skin over the map's own ground: alpha and shade come from how far the ground was moved and its slope.
   Setting GRAPHICS > SAND & SNOW PHYSICS (S.p189Sand). window.P89_GET / P89_KIND / P89_H / P89_STAMP. */
'use strict';
const P89 = { tiles: new Map(), T: 8, N: 96, kc: new Map(), floors: null, gr: [], grI: 0, grains: null, steps: new Map(), simT: 0, drawT: 0, bodies: [],
  streaks: null, st: [], err: 0, n: { step: 0, slide: 0, pit: 0, crater: 0, body: 0, tyre: 0, nade: 0, land: 0, grain: 0, landed: 0, slump: 0, slow: 0 } };
const P89_MAXT = 28;
if (S.p189Sand === undefined) S.p189Sand = true;
try { if (!SCHEMA.GRAPHICS.find(r => r.k === 'p189Sand')) SCHEMA.GRAPHICS.push({ k: 'p189Sand', t: 'toggle', name: 'SAND & SNOW PHYSICS', hint: 'Sand, snow and dirt dent under feet, craters slump, grains fly and land, tyre tracks' }); } catch (e) {}
const P89_K = { // repose (steepest stable slope, rise per metre), colour, grain colour, footprint depth, rim share, slow
  sand: { rep: 0.65, col: 0xc9a46c, gc: 0xb8955c, foot: 0.045, rim: 0.5, slow: 0.07, dust: 0xc8b088 },
  snow: { rep: 1.7, col: 0xeef3fa, gc: 0xf6f9ff, foot: 0.1, rim: 0.12, slow: 0.11, dust: 0xffffff },
  mud: { rep: 1.6, col: 0x3c2e20, gc: 0x2e2216, foot: 0.05, rim: 0.6, slow: 0.09, dust: 0x5a4a38 },
  dirt: { rep: 1.0, col: 0x5e4a34, gc: 0x4a3a28, foot: 0.022, rim: 0.4, slow: 0.02, dust: 0x8a7a60 },
};
function p89On() { return S.p189Sand !== false && !!M && !(M.mode === 'camp' && false); }

/* ---------- what is the ground made of at (x, z): 'sand' | 'snow' | 'dirt' | '' (1 m cells, cached) */
function p89Base(x, z) { return TERR.on ? TH(x, z) : 0; }
function p89Floors() {
  if (P89.floors) return P89.floors; const L = []; const bb = new THREE.Box3();
  scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible || o.name === 'p86clouds' || o.name === 'p88ripples') return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.transparent || m.colorWrite === false) return;
    if (!o.geometry) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (bb.min.y > (TERR.on ? 80 : 0.6)) return;
    // flat ground pieces, or the ground materials themselves (a merged batch of walls would make every ray slow)
    if (!TERR.on && bb.max.y - bb.min.y > 0.5 && !/sand|snow|ground|mud|dirt|soil|grass|turf|hay|leaf|asphalt|stone|concrete|tile|paving|cobble|road|floor/i.test(gfMatKey(m))) return; L.push(o); });
  return P89.floors = L;
}
const _p89Rc = new THREE.Raycaster(), _p89O = new THREE.Vector3(), _p89Dn = new THREE.Vector3(0, -1, 0);
function p89KindOfKey(k, x, z) {
  if (/sand/i.test(k)) return 'sand'; if (/snow/i.test(k)) return 'snow'; if (/^(ground|mud|dirt|soil|grass|turf|hay|leaf)/i.test(k)) return p89Wet() || /^mud/i.test(k) ? 'mud' : 'dirt';
  if (!k && TERR.on) return (typeof isleWinter === 'function' && isleWinter()) ? 'snow' : TH(x, z) < 1.6 ? 'sand' : 'dirt';
  return '';
}
// dirt is mud on wet maps and in the rain
function p89Wet() { try { return !!((typeof MPD_CFG !== 'undefined' && MPD_CFG[curMap] && MPD_CFG[curMap].wet) || (typeof AMB !== 'undefined' && AMB.kind === 'rain')); } catch (e) { return false; } }
function p89Kind(x, z) {
  const key = Math.floor(x) * 8192 + Math.floor(z); let k = P89.kc.get(key); if (k !== undefined) return k;
  k = ''; try { const base = p89Base(x, z); if (groundAt(x, z, base + 0.3) <= base + 0.05) { _p89O.set(Math.floor(x) + 0.5, base + 0.5, Math.floor(z) + 0.5); _p89Rc.set(_p89O, _p89Dn); _p89Rc.far = 1.2;
      const h = _p89Rc.intersectObjects(p89Floors(), false)[0]; if (h && h.point.y < base + 0.2) { const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material; k = p89KindOfKey(gfMatKey(m), x, z); } else if (!h && TERR.on) k = p89KindOfKey('', x, z); } } catch (e) { k = ''; }
  if (P89.kc.size > 30000) P89.kc.clear(); P89.kc.set(key, k); return k;
}


/* ---------- snow keeps its own texture: MAT.snow shared TEX.concrete's image, so once the scanned photos loaded (realtex.js swaps the
   image in place) the snow on whiteout / winter STASH ISLAND turned into a reddish concrete-wall photo. A drawn snow canvas instead. */
function p89SnowTex() {
  if (P89.snowTex) return P89.snowTex; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#f2f5f9'; g.fillRect(0, 0, N, N); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const x = r() * N, y = r() * N, rr = 2 + r() * 14, a = 0.025 + r() * 0.05; g.fillStyle = r() < 0.5 ? 'rgba(150,170,195,' + a + ')' : 'rgba(255,255,255,' + (a * 2) + ')'; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + ox, y + oy, rr * 1.6, rr, r() * 3, 0, 7); g.fill(); } }
  for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.5 + r() * 0.5) + ')'; g.fillRect(r() * N, r() * N, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  try { const like = MAT.snow && MAT.snow.map; if (like) t.repeat.copy(like.repeat); } catch (e) {}
  return P89.snowTex = t;
}
function p89SnowFix() {
  try { const m = MAT.snow; if (!m || m.userData.p89snow) return; if (typeof TEX === 'undefined' || !TEX.concrete || m.map !== TEX.concrete.map) return;
    m.map = p89SnowTex(); m.normalMap = null; m.roughnessMap = null; m.roughness = 0.82; m.userData.realTex = true; m.userData.p89snow = true; m.color.setHex(0xf4f7fa); m.needsUpdate = true; P89.snowFixed = 1; } catch (e) {}
}

/* ---------- tiles */
function p89Tile(tx, tz, make) {
  const key = tx * 4096 + tz; let t = P89.tiles.get(key); if (t || !make) { if (t) t.last = NOW; return t; }
  if (P89.tiles.size >= P89_MAXT) { let old = null; for (const q of P89.tiles.values()) if (!old || q.last < old.last) old = q; if (old) p89TileDrop(old); }
  const N = P89.N, V = (N + 1) * (N + 1), T = P89.T, c = T / N; t = { key, tx, tz, h: new Float32Array(V), base: new Float32Array(V), soft: new Uint8Array(V), kv: new Float32Array(V), kind: '', act: 0, dirty: false, last: NOW, mesh: null, kinds: {} };
  const KC = []; for (let zz = 0; zz <= T; zz++) for (let xx = 0; xx <= T; xx++) KC.push(p89Kind(tx * T + xx + 0.5, tz * T + zz + 0.5));
  for (let r = 0; r <= N; r++) for (let q = 0; q <= N; q++) { const i = r * (N + 1) + q, x = tx * T + q * c, z = tz * T + r * c; t.base[i] = TERR.on ? TH(x, z) : 0;
    const k = KC[Math.min(T, Math.floor(r * c)) * (T + 1) + Math.min(T, Math.floor(q * c))]; if (k) { t.soft[i] = 1; t.kv[i] = P89_K[k].rep * c; t.kinds[k] = (t.kinds[k] || 0) + 1; } }
  let best = 0; for (const k in t.kinds) if (t.kinds[k] > best) { best = t.kinds[k]; t.kind = k; }
  P89.tiles.set(key, t); return t;
}
function p89TileDrop(t) { if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); } P89.tiles.delete(t.key); }
function p89Mat(kind) {
  P89.mats = P89.mats || {}; if (P89.mats[kind]) return P89.mats[kind]; const K = P89_K[kind];
  const m = new THREE.MeshStandardMaterial({ color: K.col, roughness: kind === 'snow' ? 0.75 : 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sa;\nvarying vec2 vSa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSa = sa;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSa;')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * (1.0 - vSa.y), opacity );')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= clamp(vSa.x, 0.0, 0.92);');
  };
  m.customProgramCacheKey = () => 'p89soft_' + kind; return P89.mats[kind] = m;
}
function p89Mesh(t) {
  if (t.mesh || G.noRender || !t.kind) return; const N = P89.N, T = P89.T; const g = new THREE.PlaneGeometry(T, T, N, N); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { pos.setX(i, pos.getX(i) + t.tx * T + T / 2); pos.setZ(i, pos.getZ(i) + t.tz * T + T / 2); }
  g.setAttribute('sa', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  t.mesh = new THREE.Mesh(g, p89Mat(t.kind)); t.mesh.frustumCulled = false; t.mesh.renderOrder = 1; t.mesh.receiveShadow = true; t.mesh.name = 'p89soft'; t.mesh.matrixAutoUpdate = false; t.mesh.updateMatrix(); scene.add(t.mesh);
}
// PlaneGeometry rotated: row r of the plane runs -z..+z after rotateX(-90)? rotateX(-PI/2) maps plane +y (row 0) to -z, so vertex index r*(N+1)+q is at z = -T/2 + r*c. Same layout as t.h.
function p89Mark(t, q0, q1, r0, r1) { t.dirty = true; const R = t.rect; if (!R) t.rect = [q0, q1, r0, r1]; else { R[0] = Math.min(R[0], q0); R[1] = Math.max(R[1], q1); R[2] = Math.min(R[2], r0); R[3] = Math.max(R[3], r1); } }
// only the changed patch is rewritten (rows r0..r1 are one block of the buffers); normals from the height differences (a flat grid)
function p89Draw(t) {
  const fresh = !t.mesh; p89Mesh(t); if (!t.mesh) return; const N = P89.N, W = N + 1, h = t.h, b = t.base, g = t.mesh.geometry, pos = g.attributes.position, sa = g.attributes.sa, nor = g.attributes.normal, c = P89.T / N, snow = t.kind === 'snow';
  const R = fresh || !t.rect ? [0, N, 0, N] : t.rect, q0 = Math.max(0, R[0] - 1), q1 = Math.min(N, R[1] + 1), r0 = Math.max(0, R[2] - 1), r1 = Math.min(N, R[3] + 1);
  const pa = pos.array, aa = sa.array, na = nor.array; const bu = t.burn;
  for (let r = r0; r <= r1; r++) for (let q = q0; q <= q1; q++) { const i = r * W + q, v = h[i]; pa[i * 3 + 1] = b[i] + v + 0.012;
    const ql = q > 0 ? i - 1 : i, qr = q < N ? i + 1 : i, rd = r > 0 ? i - W : i, ru = r < N ? i + W : i;
    const dx = (b[qr] + h[qr] - b[ql] - h[ql]) / ((qr - ql) * c || c), dz = (b[ru] + h[ru] - b[rd] - h[rd]) / (((ru - rd) / W) * c || c), nl = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
    na[i * 3] = -dx * nl; na[i * 3 + 1] = nl; na[i * 3 + 2] = -dz * nl;
    const sl = (Math.abs(h[qr] - h[ql]) + Math.abs(h[ru] - h[rd])) / c;
    aa[i * 2] = t.soft[i] ? Math.min(0.92, (v < 0 ? -v : v * 0.35) * (snow ? 12 : 22) + sl * 1.2) : 0; aa[i * 2 + 1] = v < 0 ? Math.min(snow ? 0.3 : 0.45, -v * (snow ? 3.5 : 7)) : 0;
    if (bu && bu[i] > 0.01 && t.soft[i]) { aa[i * 2] = Math.max(aa[i * 2], bu[i] * 0.9); aa[i * 2 + 1] = Math.max(aa[i * 2 + 1], bu[i] * 0.8); } }   // 1.2.190 blast soot (polish190a.js p90Burn)
  const o = r0 * W, n = (r1 - r0 + 1) * W;
  pos.updateRange.offset = o * 3; pos.updateRange.count = n * 3; nor.updateRange.offset = o * 3; nor.updateRange.count = n * 3; sa.updateRange.offset = o * 2; sa.updateRange.count = n * 2;
  if (fresh) { pos.updateRange.count = nor.updateRange.count = sa.updateRange.count = -1; pos.updateRange.offset = nor.updateRange.offset = sa.updateRange.offset = 0; }
  pos.needsUpdate = nor.needsUpdate = sa.needsUpdate = true; t.dirty = false; t.rect = null;
}
// height change at a world point (all tiles that hold it), used by stamps and landing grains
function p89Add(x, z, dv) { const T = P89.T, c = T / P89.N, tx = Math.floor(x / T), tz = Math.floor(z / T), t = p89Tile(tx, tz, true); const q = Math.round((x - tx * T) / c), r = Math.round((z - tz * T) / c), i = r * (P89.N + 1) + q; if (!t.soft[i]) return; t.h[i] = clamp(t.h[i] + dv, -0.6, 0.4); t.act = Math.max(t.act, 0.5); p89Mark(t, q, q, r, r); }
function p89H(x, z) { const T = P89.T, c = T / P89.N, t = P89.tiles.get(Math.floor(x / T) * 4096 + Math.floor(z / T)); if (!t) return 0; const fx = (x - t.tx * T) / c, fz = (z - t.tz * T) / c, q = Math.floor(fx), r = Math.floor(fz), W = P89.N + 1; if (q < 0 || r < 0 || q >= P89.N || r >= P89.N) return 0;
  const a = t.h[r * W + q], b = t.h[r * W + q + 1], cc = t.h[(r + 1) * W + q], d = t.h[(r + 1) * W + q + 1], u = fx - q, v = fz - r; return (a * (1 - u) + b * u) * (1 - v) + (cc * (1 - u) + d * u) * v; }
/* stamp: an ellipse (rx along the direction yaw, rz across) pressed `dep` deep; `rim` of the pushed material goes round the edge */
function p89Stamp(x, z, rx, rz, yaw, dep, rim) {
  if (!p89On()) return 0; const kind = p89Kind(x, z); if (!kind) return 0;
  const T = P89.T, c = T / P89.N, W = P89.N + 1, R = Math.max(rx, rz) * 1.7, ca = Math.cos(yaw), sa = Math.sin(yaw), steep = rx > 0.6 && rz > 0.6;
  for (let tx = Math.floor((x - R) / T); tx <= Math.floor((x + R) / T); tx++) for (let tz = Math.floor((z - R) / T); tz <= Math.floor((z + R) / T); tz++) {
    const t = p89Tile(tx, tz, true); const q0 = Math.max(0, Math.floor((x - R - tx * T) / c)), q1 = Math.min(P89.N, Math.ceil((x + R - tx * T) / c)), r0 = Math.max(0, Math.floor((z - R - tz * T) / c)), r1 = Math.min(P89.N, Math.ceil((z + R - tz * T) / c));
    for (let r = r0; r <= r1; r++) for (let q = q0; q <= q1; q++) { const i = r * W + q; if (!t.soft[i]) continue; const dx = tx * T + q * c - x, dz = tz * T + r * c - z;
      // yaw 0 faces -z: the long axis is (sin yaw, cos yaw)
      const u = (dx * sa + dz * ca) / rx, v = (dx * ca - dz * sa) / rz, d = Math.sqrt(u * u + v * v);
      if (d < 1) { const f = steep ? 1 - d * d * d * d : 1 - d * d, want = -dep * f; if (t.h[i] > want) t.h[i] = Math.max(want, t.h[i] - dep * f * 0.85); }
      else if (d < 1.7 && rim) t.h[i] = Math.min(0.4, t.h[i] + rim * Math.sin((d - 1) / 0.7 * Math.PI) * 0.5); }
    t.act = Math.max(t.act, dep > 0.08 ? 2 : 0.4); p89Mark(t, q0, q1, r0, r1); }
  return kind;
}

/* ---------- sand flows: angle of repose */
function p89Slump(t) {
  const N = P89.N, W = N + 1, h = t.h, s = t.soft, kv = t.kv; let moved = 0, a0 = N, a1 = 0, b0 = N, b1 = 0;
  for (let pass = 0; pass < 2; pass++) for (let r = 1; r < N; r++) for (let q = 1; q < N; q++) { const i = r * W + q; if (!s[i]) continue; const hv = h[i], rep = kv[i];
    for (let k = 0; k < 4; k++) { const j = k === 0 ? i + 1 : k === 1 ? i - 1 : k === 2 ? i + W : i - W; if (!s[j]) continue; const d = hv - h[j] - rep; if (d > 0.002) { const m = d * 0.22; h[i] -= m; h[j] += m; moved += m; if (q < a0) a0 = q; if (q > a1) a1 = q; if (r < b0) b0 = r; if (r > b1) b1 = r; } } }
  if (moved > 0.0005) { p89Mark(t, Math.max(0, a0 - 1), Math.min(N, a1 + 1), Math.max(0, b0 - 1), Math.min(N, b1 + 1)); P89.n.slump++; } return moved;
}

/* ---------- grains */
function p89GrainsInit() {
  if (P89.grains) return; const g = new THREE.TetrahedronGeometry(0.03, 0); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  P89.grains = new THREE.InstancedMesh(g, m, 700); P89.grains.count = 0; P89.grains.frustumCulled = false; P89.grains.castShadow = false; P89.grains.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(700 * 3), 3); scene.add(P89.grains);
  for (let i = 0; i < 700; i++) P89.gr.push({ on: false });
}
const _p89C = new THREE.Color();
function p89Throw(x, y, z, n, kind, up, spread, dx, dz, mass) {
  if (G.noRender || !kind) return; p89GrainsInit(); const K = P89_K[kind]; n = Math.ceil(n * Math.min(1, (FX.mult || 1) + 0.3));
  for (let i = 0; i < n; i++) { const q = P89.gr[P89.grI++ % 700], a = rnd(0, TAU), s = rnd(0.15, 1) * spread;
    Object.assign(q, { on: true, x: x + Math.cos(a) * 0.04, y: y + 0.03, z: z + Math.sin(a) * 0.04, vx: Math.cos(a) * s + (dx || 0) * rnd(0.4, 1), vy: rnd(0.45, 1) * up, vz: Math.sin(a) * s + (dz || 0) * rnd(0.4, 1), sz: rnd(0.5, 1.4) * (kind === 'snow' ? 1.5 : 1), rx: rnd(0, 6), ry: rnd(0, 6), sp: rnd(-14, 14), kind, m: mass || 0.0012, life: 4 });
    _p89C.setHex(K.gc).offsetHSL(0, 0, rnd(-0.06, 0.06)); P89.grains.instanceColor.setXYZ((P89.grI - 1) % 700, _p89C.r, _p89C.g, _p89C.b); }
  P89.grains.instanceColor.needsUpdate = true; P89.n.grain += n;
}
const _p89M = new THREE.Matrix4(), _p89Q = new THREE.Quaternion(), _p89E = new THREE.Euler(), _p89P = new THREE.Vector3(), _p89S = new THREE.Vector3();
function p89GrainsTick(d) {
  if (!P89.grains) return; let n = 0; const G2 = P89.grains;
  for (let i = 0; i < 700; i++) { const q = P89.gr[i]; if (!q.on) continue; q.life -= d;
    q.vy -= 9.8 * d; const dr = 1 - Math.min(0.5, d * (q.kind === 'snow' ? 2.2 : 0.9)); q.vx *= dr; q.vz *= dr; q.x += q.vx * d; q.y += q.vy * d; q.z += q.vz * d; q.rx += q.sp * d; q.ry += q.sp * 0.7 * d;
    const gy = groundAt(q.x, q.z, q.y + 0.2) + p89H(q.x, q.z);
    if (q.y <= gy || q.life <= 0) { if (q.life > 0 && p89Kind(q.x, q.z)) { p89Add(q.x, q.z, q.m); P89.n.landed++; } q.on = false; continue; }
    _p89E.set(q.rx, q.ry, 0); _p89Q.setFromEuler(_p89E); _p89P.set(q.x, q.y, q.z); _p89S.setScalar(q.sz); _p89M.compose(_p89P, _p89Q, _p89S); G2.setMatrixAt(i, _p89M); n = i + 1; }
  // hidden slots past the last live one are cut by count; dead ones in the middle are scaled to 0
  for (let i = 0; i < n; i++) if (!P89.gr[i].on) { _p89S.setScalar(0); _p89M.compose(_p89P.set(0, -999, 0), _p89Q.identity(), _p89S); G2.setMatrixAt(i, _p89M); }
  G2.count = n; G2.instanceMatrix.needsUpdate = true;
}

/* ---------- wind streaks low over sand / snow */
function p89StreaksInit(kind) {
  if (P89.streaks) { P89.streaks.material.color.setHex(kind === 'snow' ? 0xffffff : 0xd8c09a); return; }
  const g = new THREE.PlaneGeometry(1.6, 0.05); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2);
  P89.streaks = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: kind === 'snow' ? 0xffffff : 0xd8c09a, transparent: true, opacity: 0.22, depthWrite: false }), 90); P89.streaks.frustumCulled = false; P89.streaks.count = 0; scene.add(P89.streaks);
  for (let i = 0; i < 90; i++) P89.st.push({ x: 0, z: 0, y: 0, t: 0, L: 0, s: 1 });
}
function p89StreaksTick(d) {
  const kind = p89Kind(P.x, P.z); const indoor = typeof GL !== 'undefined' && GL.indoor; const want = (kind === 'sand' || kind === 'snow') && !indoor && !G.noRender;
  if (!want) { if (P89.streaks) P89.streaks.visible = false; return; } p89StreaksInit(kind); P89.streaks.visible = true;
  const wa = P89.windA === undefined ? (P89.windA = (curMap.length * 1.7) % TAU) : P89.windA, wx = Math.sin(wa), wz = Math.cos(wa), sp = kind === 'snow' ? 3.2 : 5;
  let n = 0; for (const q of P89.st) { q.t -= d; if (q.t <= 0 || Math.hypot(q.x - P.x, q.z - P.z) > 22) { const a = rnd(0, TAU), r = rnd(3, 20); q.x = P.x + Math.cos(a) * r; q.z = P.z + Math.sin(a) * r; if (p89Kind(q.x, q.z) !== kind) { q.t = 0.3; q.y = -999; continue; } q.y = groundAt(q.x, q.z, P.y + 1) + 0.04 + rnd(0, 0.18); q.t = q.L = rnd(0.8, 2.2); q.s = rnd(0.5, 1.4); }
    if (q.y < -900) continue; q.x += wx * sp * q.s * d; q.z += wz * sp * q.s * d; const f = Math.sin((1 - q.t / q.L) * Math.PI);
    _p89E.set(0, wa, 0); _p89Q.setFromEuler(_p89E); _p89P.set(q.x, q.y, q.z); _p89S.set(1, 1, q.s * f + 0.001); _p89M.compose(_p89P, _p89Q, _p89S); P89.streaks.setMatrixAt(n++, _p89M); }
  P89.streaks.count = n; P89.streaks.instanceMatrix.needsUpdate = true;
}

/* ---------- feet, slides, landings, tyres, bodies, grenades */
function p89Feet(d) {
  const step = (key, x, y, z, yaw, run, kick) => {
    const base = p89Base(x, z); if (y > base + 0.12) return; const L = P89.steps.get(key); const gap = run ? 0.95 : 0.7;
    if (L && Math.hypot(L.x - x, L.z - z) < gap) return; const side = L ? -L.side : 1; P89.steps.set(key, { x, z, side });
    const fx = x + Math.cos(yaw) * 0.12 * side, fz = z - Math.sin(yaw) * 0.12 * side; const kind = p89Kind(fx, fz); if (!kind) return; const K = P89_K[kind];
    p89Stamp(fx, fz, 0.16, 0.09, yaw, K.foot * (run ? 1.25 : 1), K.foot * K.rim); P89.n.step++;
    if (key === P) try { if (kind === 'snow') { burst(0.09, 2600, 0.05, 'bandpass'); burst(0.05, 5200, 0.02, 'highpass', { delay: 0.03 }); } else if (kind === 'sand') burst(0.12, 4200, 0.035, 'highpass'); else if (kind === 'mud') { burst(0.1, 500, 0.07, 'lowpass'); tone(160, 0.08, 0.025, 'sine', 90, { delay: 0.04 }); } } catch (e) {}
    if (run && kick) p89Throw(fx, base, fz, kind === 'snow' ? 6 : 5, kind, 1.6, 0.4, Math.sin(yaw) * 1.4, Math.cos(yaw) * 1.4, 0.0004);
  };
  if (G.state === 'playing' && P.onGround && !(BRF && BRF.float)) { const sp = Math.hypot(P.vx, P.vz); if (sp > 0.4) step(P, P.x, P.y || 0, P.z, P.yaw, sp > 6, true); }
  if (M) for (const e of enemies) { if (!e.group || e.hp <= 0 || e.zombie && false) continue; const p = e.group.position; if (Math.abs(p.x - P.x) > 26 || Math.abs(p.z - P.z) > 26) continue;
    const mv = Math.hypot(p.x - (e._p89x === undefined ? p.x : e._p89x), p.z - (e._p89z === undefined ? p.z : e._p89z)) / Math.max(d, 0.001); e._p89x = p.x; e._p89z = p.z; if (mv < 0.3) continue;
    step(e, p.x, p.y, p.z, e.group.rotation.y + Math.PI, mv > 5.5, Math.abs(p.x - P.x) < 14 && Math.abs(p.z - P.z) < 14); }
}
function p89Moves(d) {
  if (G.state !== 'playing') return; const base = p89Base(P.x, P.z), onSoft = P.onGround && (P.y || 0) < base + 0.12 ? p89Kind(P.x, P.z) : '';
  // slide groove
  if (onSoft && P.slideT > 0) { const L = P89.slL; if (!L || Math.hypot(L.x - P.x, L.z - P.z) > 0.16) { P89.slL = { x: P.x, z: P.z }; const a = Math.atan2(-P.vx, -P.vz); p89Stamp(P.x, P.z, 0.3, 0.26, a, onSoft === 'snow' ? 0.09 : 0.06, 0.03); P89.n.slide++;
      const sp = Math.hypot(P.vx, P.vz); p89Throw(P.x - P.vx * 0.05, base, P.z - P.vz * 0.05, onSoft === 'snow' ? 9 : 7, onSoft, 1.3, 0.9, P.vx * 0.35, P.vz * 0.35, 0.0005); if (sp > 3 && Math.random() < 0.4) puff(P.x, base + 0.15, P.z, { color: P89_K[onSoft].dust, size: 0.5, grow: 1.2, life: 0.9, vy: 0.3, op: onSoft === 'snow' ? 0.5 : 0.3, minor: 1 }); } }
  else P89.slL = null;
  // hard landing
  if (!P.onGround) P89.fallV = Math.min(P89.fallV || 0, P.vy || 0); else { if ((P89.fallV || 0) < -6 && onSoft) { p89Stamp(P.x + Math.cos(P.yaw) * 0.14, P.z - Math.sin(P.yaw) * 0.14, 0.17, 0.08, P.yaw, 0.08, 0.04); p89Stamp(P.x - Math.cos(P.yaw) * 0.14, P.z + Math.sin(P.yaw) * 0.14, 0.17, 0.08, P.yaw, 0.08, 0.04); P89.n.land++;
      p89Throw(P.x, base, P.z, 22, onSoft, 2.2, 1.6, 0, 0, 0.0005); puff(P.x, base + 0.2, P.z, { color: P89_K[onSoft].dust, size: 0.9, grow: 1.6, life: 1.2, vy: 0.4, op: onSoft === 'snow' ? 0.6 : 0.35 }); } P89.fallV = 0; }
  // slow in sand / deep snow (not on packed, already trodden ground)
  if (onSoft && P89_K[onSoft].slow && !P.slideT) { const sp = Math.hypot(P.vx, P.vz); if (sp > 0.5) { const pk = p89H(P.x, P.z) < -0.03 ? 0.4 : 1; const k = P89_K[onSoft].slow * pk; P.x -= P.vx * d * k; P.z -= P.vz * d * k; P89.n.slow++; } }
}
function p89Tyres(d) {
  if (typeof VH === 'undefined' || !VH.list) return;
  for (const v of VH.list) { if (v.dead || Math.abs(v.spd || 0) < 0.6) continue; if (Math.abs(v.x - P.x) > 40 || Math.abs(v.z - P.z) > 40) continue; const L = v._p89; if (L && Math.hypot(L.x - v.x, L.z - v.z) < 0.25) continue; v._p89 = { x: v.x, z: v.z };
    const ca = Math.cos(v.yaw), sa = Math.sin(v.yaw), half = v.type === 'bike' ? 0 : 0.55; let any = '';
    for (const s of half ? [-1, 1] : [0]) { const wx = v.x + ca * half * s - sa * 0.9, wz = v.z - sa * half * s - ca * 0.9; if (v.y > p89Base(wx, wz) + 0.3) continue; const k = p89Stamp(wx, wz, 0.2, 0.11, v.yaw, P89_K[p89Kind(wx, wz) || 'sand'].foot * 1.6, 0.015); if (k) any = k; }
    if (any) { P89.n.tyre++; if (Math.abs(v.spd) > 6) p89Throw(v.x - sa * 1.1, v.y, v.z - ca * 1.1, 7, any, 2.2, 0.6, -Math.sin(v.yaw) * v.spd * 0.25 * -1, -Math.cos(v.yaw) * v.spd * 0.25 * -1, 0.0005); } }
}
function p89Nades(d) {
  for (const g of grenadesInFlight) { if (!g.m || g.p89) continue; const ps = g.m.position, base = p89Base(ps.x, ps.z); if (ps.y > base + 0.09 || groundAt(ps.x, ps.z, ps.y + 0.2) > base + 0.05) continue; const k = p89Kind(ps.x, ps.z); if (!k) continue;
    g.p89 = 1; P89.n.nade++; p89Stamp(ps.x, ps.z, 0.09, 0.09, 0, 0.05, 0.02); p89Throw(ps.x, base, ps.z, 8, k, 1.4, 0.6, g.vx * 0.2, g.vz * 0.2, 0.0004);
    g.vx *= 0.18; g.vz *= 0.18; if (g.vy > 0) g.vy *= 0.15; }
}
function p89Bodies(d) {
  for (let i = P89.bodies.length - 1; i >= 0; i--) { const b = P89.bodies[i]; b.t -= d; if (b.t > 0) continue; P89.bodies.splice(i, 1); const p = b.e.group ? b.e.group.position : b; const k = p89Stamp(p.x + Math.sin(b.a) * 0.4, p.z + Math.cos(b.a) * 0.4, 0.8, 0.32, b.a, 0.06, 0.03);
    if (k) { P89.n.body++; p89Throw(p.x, p89Base(p.x, p.z), p.z, 16, k, 1.6, 1.2, 0, 0, 0.0006); puff(p.x, p89Base(p.x, p.z) + 0.2, p.z, { color: P89_K[k].dust, size: 1, grow: 1.4, life: 1.4, vy: 0.3, op: k === 'snow' ? 0.55 : 0.3, minor: 1 }); } }
}

/* ---------- hooks: bullets, blasts, deaths */
const _p89N = new THREE.Vector3();
{ const _h = hitEffects; hitEffects = function (h, enemyHit) {
    const r = _h.apply(this, arguments);
    try { if (!enemyHit && h && h.point && p89On()) { const pt = h.point, base = p89Base(pt.x, pt.z); if (Math.abs(pt.y - base) < 0.15) { const k = p89Kind(pt.x, pt.z);
        if (k) { const w = WEAPONS && WEAPONS[G.cur], big = w && w.def && /sr|lmg|sg/.test(w.def.cat) ? 1.5 : 1; p89Stamp(pt.x, pt.z, 0.11 * big, 0.11 * big, 0, 0.035 * big, 0.015 * big); P89.n.pit++;
          const dx = camera.position.x - pt.x, dz = camera.position.z - pt.z, dl = Math.hypot(dx, dz) || 1; p89Throw(pt.x, base, pt.z, k === 'snow' ? 14 : 12, k, 2.6, 0.7, dx / dl * 0.8, dz / dl * 0.8, 0.0003);
          puff(pt.x, base + 0.1, pt.z, { color: P89_K[k].dust, size: 0.35, grow: 1.2, life: 0.9, vy: 0.7, op: k === 'snow' ? 0.6 : 0.4, minor: 1 }); } } } } catch (e) { if (!P89.err) { P89.err = 1; reportError(e); } }
    return r; }; }
{ const _x = explode; explode = function (p, src, R) {
    const out = _x.apply(this, arguments);
    try { if (p && p89On()) { const base = p89Base(p.x, p.z), gy = groundAt(p.x, p.z, p.y + 0.2); if (p.y - base < 1.3 && gy <= base + 0.05) { const k = p89Kind(p.x, p.z); if (k) { const rr = clamp((R || 8) * 0.15, 0.75, 1.6);
        p89Stamp(p.x, p.z, rr, rr, 0, k === 'snow' ? 0.42 : 0.36, k === 'dirt' ? 0.12 : 0.16); P89.n.crater++;
        p89Throw(p.x, base, p.z, 150, k, 7.5, 3.2, 0, 0, 0.0016);
        const c = P89_K[k].dust; for (let i = 0; i < 7; i++) puff(p.x + rnd(-1, 1) * rr * 0.6, base + 0.3 + i * 0.35, p.z + rnd(-1, 1) * rr * 0.6, { color: c, size: 1.1 + i * 0.2, grow: 2.4, life: 2.6 + i * 0.25, vy: 0.9 + i * 0.25, vx: rnd(-0.4, 0.4), vz: rnd(-0.4, 0.4), op: k === 'snow' ? 0.7 : 0.45 });
        try { const o = at(p.x, p.z, 25); burst(0.5, k === 'snow' ? 1800 : 1100, 0.12, 'lowpass', Object.assign({}, o, { delay: (o.delay || 0) + 0.25 })); burst(1.1, 3200, 0.05, 'highpass', Object.assign({}, o, { delay: (o.delay || 0) + 0.45 })); } catch (e) {} } } } } catch (e) { if (!P89.err) { P89.err = 1; reportError(e); } }
    return out; }; }
{ const _d = damageEnemy; damageEnemy = function (e) {
    const r = _d.apply(this, arguments);
    try { if (r === true && e && e.group && p89On() && !e.dog) { const p = e.group.position; if (Math.abs(p.x - P.x) < 40 && Math.abs(p.z - P.z) < 40) P89.bodies.push({ e, t: 0.75, a: e.group.rotation.y + rnd(-0.4, 0.4), x: p.x, z: p.z }); } } catch (e2) {}
    return r; }; }
// the old flat footprint decals are replaced by real dents on soft ground
{ const _gp = gxPrintsTick; gxPrintsTick = function () { if (p89On() && P89.tiles.size >= 0 && S.p189Sand !== false) { if (GX.prints && GX.prints.parent) scene.remove(GX.prints); return; } return _gp.apply(this, arguments); }; }
// you sink into a crater / soft snow a little
{ const _u = updatePlayer; updatePlayer = function (dt) {
    const r = _u.apply(this, arguments);
    try { if (p89On() && P.onGround && G.state === 'playing') { const hv = p89H(P.x, P.z); if (hv) camera.position.y += clamp(hv, -0.45, 0.25) * 0.85; } } catch (e) {}
    return r; }; }

// bare ground was never in the bullet ray list (shots into the dirt hit nothing): an invisible catcher while you shoot
function p89Catchers() {
  if (P89.catchers) return P89.catchers; const L = [];
  if (!TERR.on) { const A = (typeof ARENA === 'number' ? ARENA : 60) * 2 + 40, g = new THREE.PlaneGeometry(A, A); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false })); m.visible = false; m.name = 'p89catch'; m.updateMatrixWorld(true); L.push(m); }
  else for (const o of p89Floors()) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 120 && !gfMatKey(Array.isArray(o.material) ? o.material[0] : o.material)) L.push(o); }
  return P89.catchers = L;
}
{ const _s = shoot; shoot = function () {
    let L = null; try { if (p89On()) { L = p89Catchers().filter(m => wallMeshes.indexOf(m) < 0); for (const m of L) wallMeshes.push(m); } } catch (e) { L = null; }
    try { return _s.apply(this, arguments); } finally { if (L && L.length) for (const m of L) { const i = wallMeshes.lastIndexOf(m); if (i >= 0) wallMeshes.splice(i, 1); } } }; }

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { if (MAT.snow && MAT.snow.userData.p89snow && MAT.snow.normalMap) { MAT.snow.normalMap = null; MAT.snow.roughnessMap = null; MAT.snow.needsUpdate = true; } else if (MAT.snow && !MAT.snow.userData.p89snow) p89SnowFix(); } catch (e) {}
    try { if (p89On() && M) { const d = Math.min(dt || 0, 0.1);
        if (G.state === 'playing') { p89Feet(d); p89Moves(d); p89Tyres(d); p89Nades(d); p89Bodies(d); }
        P89.simT += d; if (P89.simT >= 0.05) { P89.simT = 0; for (const t of P89.tiles.values()) { if (t.act <= 0) continue; t.act -= 0.05; const mv = p89Slump(t); if (mv > 0.001) t.act = Math.max(t.act, 0.3); } }
        if (P89.mats && (P89.tintT = (P89.tintT || 0) - d) <= 0) { P89.tintT = 1; const sn = typeof GM !== 'undefined' && GM.snow ? clamp(GM.snow.value, 0, 1) : 0; for (const k in P89.mats) if (k !== 'snow') P89.mats[k].color.setHex(P89_K[k].col).lerp(new THREE.Color(0xeef3fa), sn * 0.85); }
        if (!G.noRender) { p89GrainsTick(d); p89StreaksTick(d); P89.drawT -= d; if (P89.drawT <= 0) { P89.drawT = 1 / 15; let k = 0; for (const t of P89.tiles.values()) { const far = Math.abs(t.tx * P89.T + 4 - P.x) > 90 || Math.abs(t.tz * P89.T + 4 - P.z) > 90; if (t.mesh) t.mesh.visible = !far; if (t.dirty && !far && k < 6) { p89Draw(t); k++; } } } }
      } else if (P89.grains) P89.grains.count = 0;
    } catch (e) { if (!P89.err) { P89.err = 1; reportError(e); } }
    return r; }; }
function p89Clear() { for (const t of [...P89.tiles.values()]) p89TileDrop(t); P89.kc.clear(); P89.floors = null; P89.catchers = null; P89.steps.clear(); P89.bodies.length = 0; for (const q of P89.gr) q.on = false; if (P89.grains) P89.grains.count = 0; P89.windA = undefined; P89.fallV = 0; }
{ const _lm = loadMap; loadMap = function () { try { p89SnowFix(); } catch (e) {} const r = _lm.apply(this, arguments); try { p89SnowFix(); p89Clear(); if (P89.grains) { scene.remove(P89.grains); P89.grains = null; P89.gr = []; P89.grI = 0; } if (P89.streaks) { scene.remove(P89.streaks); P89.streaks = null; P89.st = []; } } catch (e) {} return r; }; }
{ const _sm = startMatch; startMatch = function () { try { p89Clear(); } catch (e) {} return _sm.apply(this, arguments); }; }
window.P89_GET = () => P89;
window.P89_KIND = (x, z) => p89Kind(x, z);
window.P89_H = (x, z) => p89H(x, z);
window.P89_STAMP = (x, z, r, d, rim) => p89Stamp(x, z, r, r, 0, d, rim || 0);
