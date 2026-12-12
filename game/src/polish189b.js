/* ================================================================== 1.2.189 DEBRIS AND MORE WATER (polish189b.js, state P89B)
   RUBBLE: bullets chip concrete / brick / stone / wood and blasts throw chunks; every chip is a real body (gravity, bounce,
     spin, rolls to a stop on the ground or a box top, sinks in water) and lies there for 18 s (InstancedMesh pool of 360).
   LITTER: blasts in the open throw paper (towns) or leaves (farms, grow maps, trees close by) that flutter down, swaying, and lie flat.
   TREES: a blast near a tree on a snow map drops its snow in clumps; anywhere else it shakes leaves down.
   WATER: bodies that fall in the water splash and sink with bubbles, casings plop and sink, after wading you drip (drops from the gun,
     wet footprints, a wet gun) and on STASH ISLAND the river has a CURRENT that pushes you, grenades and floating litter to the sea.
   Setting GRAPHICS > DEBRIS PHYSICS (S.p189Debris). window.P89B_GET. */
'use strict';
const P89B = { rb: [], rbI: 0, rubble: null, lit: [], litI: 0, litter: null, wetT: 0, wasIn: 0, dripT: 0, bodies: [], bub: [], cas: new WeakSet(), err: 0, float: null, fl: [],
  n: { chip: 0, blast: 0, rest: 0, sink: 0, litter: 0, snow: 0, leaves: 0, body: 0, plop: 0, drip: 0, current: 0, nadeDrift: 0, wadeIn: 0 } };
if (S.p189Debris === undefined) S.p189Debris = true;
try { if (!SCHEMA.GRAPHICS.find(r => r.k === 'p189Debris')) SCHEMA.GRAPHICS.push({ k: 'p189Debris', t: 'toggle', name: 'DEBRIS PHYSICS', hint: 'Chips and rubble bounce and settle, blasts throw paper and leaves, bodies and casings sink' }); } catch (e) {}
function p89bOn() { return S.p189Debris !== false && !!M && !G.noRender; }
const p89bWY = (x, z) => (typeof p88cWaterOn === 'function' && p88cWaterOn()) ? p88cWaterY(x, z) : NaN;

/* ---------- rubble */
function p89bRubbleInit() {
  if (P89B.rubble) return; const g = new THREE.DodecahedronGeometry(0.04, 0); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  P89B.rubble = new THREE.InstancedMesh(g, m, 360); P89B.rubble.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(360 * 3), 3); P89B.rubble.count = 0; P89B.rubble.frustumCulled = false; P89B.rubble.castShadow = true; scene.add(P89B.rubble);
  for (let i = 0; i < 360; i++) P89B.rb.push({ on: false });
}
const _p89bC = new THREE.Color();
function p89bChip(x, y, z, n, col, sp, nx, ny, nz, big) {
  p89bRubbleInit();
  for (let i = 0; i < n; i++) { const q = P89B.rb[P89B.rbI % 360], idx = P89B.rbI++ % 360; const s = rnd(0.4, 1) * sp;
    Object.assign(q, { on: true, rest: false, x, y, z, vx: (nx || 0) * s + rnd(-1, 1) * sp * 0.5, vy: (ny || 0) * s + rnd(0.3, 1.2) * sp * 0.6, vz: (nz || 0) * s + rnd(-1, 1) * sp * 0.5,
      sx: rnd(0.5, 1.3) * (big || 1), sy: rnd(0.35, 1) * (big || 1), sz: rnd(0.5, 1.3) * (big || 1), rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), wx: rnd(-14, 14), wy: rnd(-14, 14), life: 18, bounces: 0, sinkY: NaN });
    _p89bC.set(col).offsetHSL(0, rnd(-0.04, 0.02), rnd(-0.08, 0.06)); P89B.rubble.instanceColor.setXYZ(idx, _p89bC.r, _p89bC.g, _p89bC.b); }
  P89B.rubble.instanceColor.needsUpdate = true;
}
const _p89bM = new THREE.Matrix4(), _p89bQ = new THREE.Quaternion(), _p89bE = new THREE.Euler(), _p89bP = new THREE.Vector3(), _p89bS = new THREE.Vector3();
function p89bRubbleTick(d) {
  if (!P89B.rubble) return; let n = 0; const R = P89B.rubble;
  for (let i = 0; i < 360; i++) { const q = P89B.rb[i]; if (!q.on) continue; q.life -= d; if (q.life <= 0) { q.on = false; continue; }
    if (!q.rest) {
      q.vy -= 9.8 * d; q.x += q.vx * d; q.y += q.vy * d; q.z += q.vz * d; q.rx += q.wx * d; q.ry += q.wy * d;
      const wy = isNaN(q.sinkY) ? p89bWY(q.x, q.z) : q.sinkY;
      if (!isNaN(wy) && q.y < wy) { if (isNaN(q.sinkY)) { q.sinkY = wy; P89B.n.sink++; try { if (P88C.a) p88cImpulse(q.x, q.z, 0.12, 0.2); } catch (e) {} } q.vx *= 0.9; q.vz *= 0.9; q.vy = Math.max(q.vy, -0.7); q.wx *= 0.95; q.wy *= 0.95; if (q.y < wy - 1.2) { q.on = false; continue; } }
      const gy = p89bFloor(q.x, q.z, q.y + 0.25) + (typeof p89H === 'function' ? p89H(q.x, q.z) : 0) + 0.02 * q.sy;
      if (q.y <= gy) { q.y = gy;
        if (q.vy < -1.2 && q.bounces < 4) { q.vy = -q.vy * 0.32; q.vx *= 0.62; q.vz *= 0.62; q.wx *= 0.6; q.wy *= 0.6; q.bounces++;
          if (q.bounces === 1 && Math.abs(q.x - P.x) < 18 && Math.abs(q.z - P.z) < 18 && (P89B.tkT || 0) < NOW) { P89B.tkT = NOW + 0.05; try { const o = at(q.x, q.z, 10); tone(rnd(1600, 2600), 0.03, 0.025, 'triangle', undefined, o); } catch (e) {} } }
        else { q.vy = 0; const f = Math.max(0, 1 - d * 7); q.vx *= f; q.vz *= f; q.wx *= f; q.wy *= f; if (Math.hypot(q.vx, q.vz) < 0.08) { q.rest = true; q.rx = Math.round(q.rx / 1.57) * 1.57 + rnd(-0.2, 0.2); P89B.n.rest++; } } }
    }
    const shrink = q.life < 1.5 ? q.life / 1.5 : 1; _p89bE.set(q.rx, q.ry, q.rz); _p89bQ.setFromEuler(_p89bE); _p89bP.set(q.x, q.y, q.z); _p89bS.set(q.sx * shrink, q.sy * shrink, q.sz * shrink); _p89bM.compose(_p89bP, _p89bQ, _p89bS); R.setMatrixAt(i, _p89bM); n = i + 1; }
  for (let i = 0; i < n; i++) if (!P89B.rb[i].on) { _p89bM.makeScale(0, 0, 0); R.setMatrixAt(i, _p89bM); }
  R.count = n; R.instanceMatrix.needsUpdate = true;
}
// what a wall is made of -> chip colour (null = no chips: metal, glass, soft things)
function p89bChipCol(obj) {
  const m = obj && (Array.isArray(obj.material) ? obj.material[0] : obj.material); if (!m || m.transparent) return null; const k = gfMatKey(m);
  if (m.metalness > 0.5 || /steel|metal|sheet|contain|grate|iron|rail|tin|alu|chrome|glass|cloth|fabric|carpet|tarp|leaf|grass|snow|sand|water/i.test(k)) return null;
  if (/wood|plank|crate|pallet|deck|board|barn|bark/i.test(k)) return 0x7a5a3a;
  if (/brick/i.test(k)) return 0x8a4a36;
  return p89bTexCol(m);
}
// a material's real colour: its colour x the average of its texture (walls are white with a photo or drawn texture)
const P89B_TC = new WeakMap();
function p89bTexCol(m) {
  let c = P89B_TC.get(m); if (c !== undefined) return c; c = m.color ? m.color.clone() : new THREE.Color(0x9a958c);
  try { const im = m.map && m.map.image; if (im && (im.width || im.videoWidth)) { const cv = P89B.cv || (P89B.cv = document.createElement('canvas')); cv.width = cv.height = 8; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const t = new THREE.Color(r / 64 / 255, gg / 64 / 255, b / 64 / 255); if (m.map.encoding === THREE.sRGBEncoding) t.convertSRGBToLinear(); c.multiply(t); } } catch (e) {}
  c = c.getHex(); P89B_TC.set(m, c); return c;
}

/* ---------- litter (paper / leaves) */
function p89bLitterInit() {
  if (P89B.litter) return; const g = new THREE.PlaneGeometry(0.16, 0.11); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
  P89B.litter = new THREE.InstancedMesh(g, m, 180); P89B.litter.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(180 * 3), 3); P89B.litter.count = 0; P89B.litter.frustumCulled = false; scene.add(P89B.litter);
  for (let i = 0; i < 180; i++) P89B.lit.push({ on: false });
}
function p89bLeafy() { const th = (typeof MPD_CFG !== 'undefined' && MPD_CFG[curMap] || {}).th; return th === 'farm' || th === 'grow' || TERR.on; }
function p89bLitter(x, y, z, n, leaves, up) {
  p89bLitterInit();
  for (let i = 0; i < n; i++) { const idx = P89B.litI++ % 180, q = P89B.lit[idx], a = rnd(0, TAU), s = rnd(1, 4.5);
    Object.assign(q, { on: true, rest: false, x: x + Math.cos(a) * 0.3, y: y + rnd(0.1, 0.6), z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * s, vy: rnd(0.6, 1) * (up || 7), vz: Math.sin(a) * s, ph: rnd(0, TAU), fr: rnd(2.5, 5), rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), life: 26, sc: leaves ? rnd(0.5, 0.9) : rnd(0.8, 1.2) });
    const c = leaves ? [0x5a7a2a, 0x8a7a2a, 0x6a4a1a, 0x3e6a2e][i % 4] : [0xece8dc, 0xd8d0b8, 0xf4f4f0, 0xc8b898][i % 4]; _p89bC.set(c).offsetHSL(0, 0, rnd(-0.05, 0.05)); P89B.litter.instanceColor.setXYZ(idx, _p89bC.r, _p89bC.g, _p89bC.b); }
  P89B.litter.instanceColor.needsUpdate = true; P89B.n.litter += n;
}
function p89bLitterTick(d) {
  if (!P89B.litter) return; let n = 0; const L = P89B.litter;
  for (let i = 0; i < 180; i++) { const q = P89B.lit[i]; if (!q.on) continue; q.life -= d; if (q.life <= 0) { q.on = false; continue; }
    if (!q.rest) { q.ph += q.fr * d;
      // flutter: heavy drag, terminal speed ~0.9 m/s down, sideways sway
      q.vy -= 9.8 * d; const dr = Math.min(0.9, d * 3.2); q.vx -= q.vx * dr; q.vz -= q.vz * dr; q.vy -= q.vy * dr * (q.vy < 0 ? 1.6 : 0.4); if (q.vy < -0.9) q.vy = -0.9;
      q.x += (q.vx + Math.cos(q.ph) * 0.7) * d; q.y += q.vy * d; q.z += (q.vz + Math.sin(q.ph * 0.8) * 0.7) * d; q.rx = Math.sin(q.ph) * 0.9; q.rz = Math.cos(q.ph * 1.3) * 0.6; q.ry += d * 1.5;
      const wy = p89bWY(q.x, q.z), gy = isNaN(wy) ? groundAt(q.x, q.z, q.y + 0.2) : Math.max(wy, p89bFloor(q.x, q.z, q.y + 0.2));
      if (q.y <= gy + 0.012) { q.y = gy + 0.012; q.rest = true; q.rx = -Math.PI / 2; q.rz = 0; q.onW = !isNaN(wy) && wy >= gy - 0.01; } }
    else if (q.onW) { const c = typeof p89bCurrent === 'function' ? p89bCurrent(q.x, q.z) : null; if (c) { q.x += c.x * d; q.z += c.z * d; q.ry += d * 0.3; } }
    const sh = q.life < 2 ? q.life / 2 : 1; _p89bE.set(q.rx, q.ry, q.rz, 'YXZ'); _p89bQ.setFromEuler(_p89bE); _p89bP.set(q.x, q.y, q.z); _p89bS.setScalar(q.sc * sh); _p89bM.compose(_p89bP, _p89bQ, _p89bS); L.setMatrixAt(i, _p89bM); n = i + 1; }
  for (let i = 0; i < n; i++) if (!P89B.lit[i].on) { _p89bM.makeScale(0, 0, 0); L.setMatrixAt(i, _p89bM); }
  L.count = n; L.instanceMatrix.needsUpdate = true;
}

/* ---------- the river on STASH ISLAND: flow toward the sea (the end of STASH_RIVER) */
function p89bCurrent(x, z) {
  if (typeof STASH_RIVER === 'undefined' || curMap !== 'stashisle' || !TERR.on) return null; if (TH(x, z) > -0.5) return null;
  let best = 1e9, dir = null; for (let i = 0; i < STASH_RIVER.length - 1; i++) { const [ax, az] = STASH_RIVER[i], [bx, bz] = STASH_RIVER[i + 1], lx = bx - ax, lz = bz - az, L2 = lx * lx + lz * lz, t = clamp(((x - ax) * lx + (z - az) * lz) / L2, 0, 1), dd = Math.hypot(x - ax - lx * t, z - az - lz * t);
    if (dd < best) { best = dd; const L = Math.sqrt(L2); dir = { x: lx / L, z: lz / L }; } }
  if (best > 10) return null; const k = 1.3 * (1 - best / 11); return { x: dir.x * k, z: dir.z * k };
}
function p89bFloatInit() {
  if (P89B.float) return; const g = new THREE.CylinderGeometry(0.03, 0.035, 0.7, 5); g.rotateZ(Math.PI / 2);
  P89B.float = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x5a4430, roughness: 1 }), 24); P89B.float.frustumCulled = false; P89B.float.count = 0; scene.add(P89B.float);
  for (let i = 0; i < 24; i++) P89B.fl.push({ x: 0, z: 0, y: -999, a: 0, ph: rnd(0, TAU) });
}
function p89bRiverTick(d) {
  const c = p89bCurrent(P.x, P.z);
  if (c && G.state === 'playing') { const wy = typeof BRI_SEA !== 'undefined' ? BRI_SEA : -0.35; if ((P.y || 0) < wy + 0.3) { P.x += c.x * d; P.z += c.z * d; try { resolve(P, 0.4, P.y, true); } catch (e) {} P89B.n.current++; } }
  for (const g of grenadesInFlight) { if (!g.m) continue; const cc = p89bCurrent(g.m.position.x, g.m.position.z); if (cc && g.m.position.y < 0) { g.m.position.x += cc.x * d; g.m.position.z += cc.z * d; P89B.n.nadeDrift++; } }
  // sticks drifting down the river near you
  const near = curMap === 'stashisle' && typeof STASH_RIVER !== 'undefined' && STASH_RIVER.some(([x, z]) => Math.abs(x - P.x) < 60 && Math.abs(z - P.z) < 60);
  if (!near) { if (P89B.float) P89B.float.count = 0; return; } p89bFloatInit(); let n = 0;
  for (const q of P89B.fl) { let cc = q.y > -900 ? p89bCurrent(q.x, q.z) : null; if (!cc || Math.hypot(q.x - P.x, q.z - P.z) > 45) { const a = rnd(0, TAU), r = rnd(4, 40); q.x = P.x + Math.cos(a) * r; q.z = P.z + Math.sin(a) * r; cc = p89bCurrent(q.x, q.z); q.y = cc ? (typeof BRI_SEA !== 'undefined' ? -0.35 : -0.35) : -999; q.a = rnd(0, TAU); if (!cc) continue; }
    q.x += cc.x * d; q.z += cc.z * d; q.ph += d * 2; q.a += d * 0.2; _p89bE.set(Math.sin(q.ph) * 0.1, q.a, 0); _p89bQ.setFromEuler(_p89bE); _p89bP.set(q.x, q.y + Math.sin(q.ph) * 0.02, q.z); _p89bS.setScalar(1); _p89bM.compose(_p89bP, _p89bQ, _p89bS); P89B.float.setMatrixAt(n++, _p89bM); }
  P89B.float.count = n; P89B.float.instanceMatrix.needsUpdate = true;
}

/* ---------- water: bodies, casings, dripping */
function p89bWaterTick(d) {
  if (typeof P88C === 'undefined' || !p88cWaterOn()) return;
  // you: wet after wading
  const wade = P88C.wade || 0; if (wade > 0.25) { P89B.wasIn = Math.max(P89B.wasIn, wade); if (typeof P84 !== 'undefined' && wade > 0.5) P84.wet = 1; }
  else if (P89B.wasIn > 0) { P89B.wetT = clamp(6 + P89B.wasIn * 10, 6, 18); P89B.wasIn = 0; try { const w = P88B.wet.get('P'); if (w) w.n = 12; else P88B.wet.set('P', { x: P.x, z: P.z, n: 12, side: 1 }); } catch (e) {} }
  if (P89B.wetT > 0 && G.state === 'playing') { P89B.wetT -= d; if ((P89B.dripT -= d) <= 0) { P89B.dripT = rnd(0.12, 0.4) * (1.4 - P89B.wetT / 18); const gy = groundAt(P.x, P.z, (P.y || 0) + 0.3);
      const a = P.yaw + rnd(-0.6, 0.6), r = rnd(0.15, 0.4); try { p88cDropsInit(); const q = P88C.dl[P88C.dI++ % 260]; Object.assign(q, { on: true, x: P.x - Math.sin(a) * r, y: (P.y || 0) + rnd(0.7, 1.3), z: P.z - Math.cos(a) * r, vx: 0, vy: -0.5, vz: 0, wy: gy, sz: rnd(0.5, 0.9) }); P89B.n.drip++; } catch (e) {} } }
  // bodies sinking
  for (let i = P89B.bodies.length - 1; i >= 0; i--) { const b = P89B.bodies[i]; b.t += d; if (b.t > 4.5) { P89B.bodies.splice(i, 1); continue; }
    if ((b.bt -= d) <= 0) { b.bt = rnd(0.08, 0.3) * (1 + b.t * 0.4); try { p88cImpulse(b.x + rnd(-0.4, 0.4), b.z + rnd(-0.4, 0.4), 0.15, 0.15); p88cSplash(b.x + rnd(-0.4, 0.4), b.wy, b.z + rnd(-0.4, 0.4), 2, 0.8, 0.15); } catch (e) {} } }
  // casings plop and sink
  for (const c of casings) { if (!c.on || P89B.cas.has(c)) continue; const p = c.m.position; if (c.vy > 0) continue; const wy = p88cWaterY(p.x, p.z); if (isNaN(wy)) continue; if (p.y > wy + 0.02 && !(p89bSink(p.x, p.z, p.y) && p.y < groundAt(p.x, p.z, p.y + 0.3) + 0.05)) continue;
    P89B.cas.add(c); P89B.n.plop++; try { p88cImpulse(p.x, p.z, 0.1, 0.15); p88cSplash(p.x, wy, p.z, 3, 0.9, 0.2); if (Math.abs(p.x - P.x) < 6 && Math.abs(p.z - P.z) < 6) tone(rnd(900, 1400), 0.05, 0.03, 'sine', 500); } catch (e) {} c.on = false; c.m.visible = false; setTimeout(() => P89B.cas.delete(c), 50); }
}


/* ---------- WADE IN: on blackwater / ridgeline the water lies 0.7-0.8 m under the walkable floor (you used to walk above it).
   Over open water you, bots, rubble, litter and casings now go down into it: the floor stays where it is for movement and bots'
   paths, but you and the bots are drawn standing on the bed with the water at the thighs (camera / rig root lowered), the
   wading in polish188c sees the real depth, and loose things fall through to the water. */
function p89bSink(x, z, y) {
  if (typeof P88C === 'undefined' || !p88cWaterOn()) return 0; const base = TERR.on ? TH(x, z) : 0; if (y > base + 0.12) return 0;
  const wy = p88cWaterY(x, z); if (isNaN(wy)) return 0; const gap = base - wy; if (gap < 0.2 || gap > 1.4) return 0;
  if (groundAt(x, z, y + 0.3) > base + 0.05) return 0; return gap + 0.55;
}
function p89bFloor(x, z, y) { const g = groundAt(x, z, y); const s = p89bSink(x, z, g); return s ? g - s : g; }
{ const _w = p88cWade; p88cWade = function () { const s = (P.y || 0) > (TERR.on ? TH(P.x, P.z) : 0) - 0.1 ? (P89B.sinkP || 0) : 0; if (!s) return _w.apply(this, arguments); const y0 = P.y; P.y = y0 - s; try { return _w.apply(this, arguments); } finally { P.y = y0; } }; }
{ const _u = updatePlayer; updatePlayer = function (dt) {
    const r = _u.apply(this, arguments);
    try { const want = S.p189Debris !== false && G.state === 'playing' && P.onGround ? p89bSink(P.x, P.z, P.y || 0) : 0; const d = Math.min(dt || 0, 0.1);
      const was = P89B.sinkP || 0; P89B.sinkP = want > was ? Math.min(want, was + d * 2.6) : Math.max(want, was - d * 3.5);
      if (want && !was) { P89B.n.wadeIn++; try { const wy = p88cWaterY(P.x, P.z); p88cGrid(); p88cImpulse(P.x, P.z, 0.9, 0.5); p88cSplash(P.x, wy, P.z, 18, 2.4, 1); burst(0.3, 800, 0.16, 'lowpass'); } catch (e) {} }
      if (P89B.sinkP) camera.position.y -= P89B.sinkP; } catch (e) {}
    return r; }; }
{ const _a = animEnemy; animEnemy = function (e) {
    const r = _a.apply(this, arguments);
    try { if (e && e.rig && e.rig.hips && e.group && !e.dog && !e._anSk) { const p = e.group.position; const s = (S.p189Debris !== false && e.hp > 0 && Math.abs(p.x - P.x) < 60 && Math.abs(p.z - P.z) < 60) ? p89bSink(p.x, p.z, p.y) : 0;
        const was = e._p89s || 0; const k = s > was ? Math.min(s, was + 0.05) : Math.max(s, was - 0.06); if (k || was) { e.rig.hips.position.y -= k; e._p89s = k; }   /* 1.2.190: the hips, not rig.root (rig.root IS the bot's group: setting it moved the bot itself) */
        if (k > 0.3 && Math.abs(p.x - P.x) < 16 && Math.abs(p.z - P.z) < 16) { const mv = Math.hypot(p.x - (e._p89wx === undefined ? p.x : e._p89wx), p.z - (e._p89wz === undefined ? p.z : e._p89wz)); e._p89wx = p.x; e._p89wz = p.z;
          if (mv > 0.02 && (e._p89wt = (e._p89wt || 0) - 1) <= 0) { e._p89wt = 8; try { p88cGrid(); p88cImpulse(p.x, p.z, 0.22, 0.4); } catch (er) {} } } } } catch (er) {}
    return r; }; }

/* ---------- hooks */
const _p89bN = new THREE.Vector3();
{ const _h = hitEffects; hitEffects = function (h, enemyHit) {
    const r = _h.apply(this, arguments);
    try { if (!enemyHit && h && h.point && h.object && p89bOn() && h.object.name !== 'p89catch') { const col = p89bChipCol(h.object); if (col !== null) {
        _p89bN.set(0, 1, 0); if (h.face && h.face.normal) _p89bN.copy(h.face.normal).transformDirection(h.object.matrixWorld);
        if (_p89bN.y < 0.7 || Math.abs(h.point.y - groundAt(h.point.x, h.point.z, h.point.y + 0.3)) > 0.1) { const w = WEAPONS && WEAPONS[G.cur], big = w && w.def && /sr|lmg/.test(w.def.cat) ? 1.4 : 1;
          p89bChip(h.point.x + _p89bN.x * 0.03, h.point.y + _p89bN.y * 0.03, h.point.z + _p89bN.z * 0.03, Math.round(rnd(2, 4) * big), col, 2.4, _p89bN.x, _p89bN.y, _p89bN.z, big * 0.9); P89B.n.chip++; } } } } catch (e) { if (!P89B.err) { P89B.err = 1; reportError(e); } }
    return r; }; }
{ const _x = explode; explode = function (p, src, R) {
    const out = _x.apply(this, arguments);
    try { if (p && p89bOn()) { const Rr = R || 8; P89B.n.blast++;
        // rubble from walls close by
        let near = 0; for (const b of boxesNear(p.x, p.z)) { if (b.top < p.y - 0.5 || b.walk === false) continue; const cx = clamp(p.x, b.minx, b.maxx), cz = clamp(p.z, b.minz, b.maxz), dd = Math.hypot(cx - p.x, cz - p.z); if (dd > Rr * 0.35 || dd < 0.01 && b.top < p.y) continue; const nx = (cx - p.x) / (dd || 1), nz = (cz - p.z) / (dd || 1);
          p89bChip(cx - nx * 0.05, clamp(p.y + rnd(-0.3, 0.6), b.top - 2.4, b.top - 0.05), cz - nz * 0.05, 9, b.wood ? 0x7a5a3a : 0x8f8a82, 4.5, -nx, 0.6, -nz, 1.4); if (++near >= 3) break; }
        // ground rubble / gravel where it is not soft (soft ground throws grains in polish189a)
        const gy = groundAt(p.x, p.z, p.y + 0.2); if (p.y - gy < 1.2 && !(typeof p89Kind === 'function' && gy <= p89Base(p.x, p.z) + 0.05 && p89Kind(p.x, p.z))) p89bChip(p.x, gy + 0.05, p.z, 22, 0x6e6a62, 5, 0, 1, 0, 0.9);
        // litter in the open
        const indoor = typeof mpdRoofOver === 'function' && mpdRoofOver(p.x, p.z, p.y); if (!indoor && p.y - gy < 2) p89bLitter(p.x, gy, p.z, p89bLeafy() ? 22 : 16, p89bLeafy(), 7);
        // trees: snow falls / leaves shake down
        if (typeof P88B !== 'undefined') for (const t of P88B.trees) { const dd = Math.hypot(t.x - p.x, t.z - p.z); if (dd > t.r + Rr * 0.8) continue;
          const snow = typeof p89Kind === 'function' && p89Kind(t.x, t.z) === 'snow' || /whiteout/.test(curMap) || (typeof isleWinter === 'function' && curMap === 'stashisle' && isleWinter());
          if (snow) { P89B.n.snow++; for (let i = 0; i < 4; i++) puff(t.x + rnd(-1, 1) * t.r * 0.7, t.cy + rnd(-0.5, 0.8), t.z + rnd(-1, 1) * t.r * 0.7, { color: 0xffffff, size: 0.9, grow: 1.4, life: 1.8, vy: -1.6, op: 0.65 }); if (typeof p89Throw === 'function') p89Throw(t.x, t.cy, t.z, 40, 'snow', 0.4, t.r * 0.9, 0, 0, 0.0012); }
          else if (!t.hedge) { P89B.n.leaves++; p89bLitter(t.x, t.cy - 0.5, t.z, 8, true, 0.6); }
          if (P89B.n.snow + P89B.n.leaves > 400) break; }
      } } catch (e) { if (!P89B.err) { P89B.err = 1; reportError(e); } }
    return out; }; }
{ const _d = damageEnemy; damageEnemy = function (e) {
    const r = _d.apply(this, arguments);
    try { if (r === true && e && e.group && p89bOn() && typeof P88C !== 'undefined' && p88cWaterOn()) { const p = e.group.position; const wy = p88cWaterY(p.x, p.z);
        const py = p.y - (e._p89s || 0); if (!isNaN(wy) && wy - py > 0.12 && wy - py < 1.8 && Math.abs(p.x - P.x) < 50 && Math.abs(p.z - P.z) < 50) { P89B.n.body++; P89B.bodies.push({ x: p.x, z: p.z, wy, t: 0, bt: 0.5 });
          setTimeout(() => { try { p88cGrid(); p88cImpulse(p.x, p.z, 1.6, 0.6); p88cSplash(p.x, wy, p.z, 36, 3.2, 1.6); const o = at(p.x, p.z, 20); burst(0.35, 700, 0.2, 'lowpass', o); burst(0.25, 2400, 0.06, 'bandpass', Object.assign({}, o, { delay: (o.delay || 0) + 0.08 })); } catch (e3) {} }, 550); } } } catch (e2) {}
    return r; }; }

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { if (M && S.p189Debris !== false) { const d = Math.min(dt || 0, 0.1);
        if (!G.noRender) { p89bRubbleTick(d); p89bLitterTick(d); }
        if (G.state === 'playing' || G.state === 'dead') { p89bWaterTick(d); if (curMap === 'stashisle') p89bRiverTick(d); } } } catch (e) { if (!P89B.err) { P89B.err = 1; reportError(e); } }
    return r; }; }
function p89bClear() { for (const q of P89B.rb) q.on = false; for (const q of P89B.lit) q.on = false; if (P89B.rubble) P89B.rubble.count = 0; if (P89B.litter) P89B.litter.count = 0; P89B.bodies.length = 0; P89B.sinkP = 0; P89B.wetT = 0; P89B.wasIn = 0; for (const q of P89B.fl) q.y = -999; }
{ const _lm = loadMap; loadMap = function () { const r = _lm.apply(this, arguments); try { p89bClear(); for (const k of ['rubble', 'litter', 'float']) if (P89B[k]) { scene.remove(P89B[k]); P89B[k] = null; } P89B.rb = []; P89B.lit = []; P89B.fl = []; } catch (e) {} return r; }; }
{ const _sm = startMatch; startMatch = function () { try { p89bClear(); } catch (e) {} return _sm.apply(this, arguments); }; }
window.P89B_GET = () => P89B;
