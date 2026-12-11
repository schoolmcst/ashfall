/* ================================================================== 1.2.184 part B: the world reacts.
   7 HOLES IN SMOKE: a shot through a HOTBOX cloud clears the puffs along its line for ~2.5 s; a blast pushes the cloud away.
   8 SMOKE FLOWS: a HOTBOX cloud spreads over the open floor round it (a flood fill on the nav grid, 1 m cells, up to 6.5 m,
     walls stop it), so it runs along corridors and through doorways; bots' sight checks use the same cells.
   9 SHOOT THE LIGHTS OUT: a shot that passes a map lamp (or a hanging lamp) breaks it: the light dies (it pops sparks now and
     then), a dark socket covers the bulb, glass tinkles.
   10 DUST FROM THE CEILING: a blast under a roof shakes dust and bits down from the ceiling; hanging lamps nearby swing.
   11 GLASS UNDERFOOT: broken windows leave shards on the floor both sides; walking on them crunches and bots hear it.
   12 GRASS BENDS: the grass blades round you lean away from your feet and spring back.
   13 CASINGS: casings land on the floor they fall on (upper floors too, they used to drop to the ground), roll down slopes
     and stairs, and tick on each step. window.P84B_GET. */
const P84B = { shards: null, shN: 0, shI: 0, crunchD: 0, last: null, push: { value: new THREE.Vector4(0, 0, 0, 0) }, sockets: [] };
const _p84bRay = new THREE.Raycaster(), _p84bV = new THREE.Vector3(), _p84bD = new THREE.Vector3();

/* ---------- 8 SMOKE FLOWS */
function p84bFlood(c) {
  const out = [{ x: c.x, z: c.z, d: 0 }], seen = new Set(['0,0']), q = [[0, 0]], MAX = 46, R = 6.5, y = c.y || 0;
  while (q.length && out.length < MAX) {
    const [i, j] = q.shift();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj, k = a + ',' + b; if (seen.has(k)) continue; seen.add(k);
      const x0 = c.x + i, z0 = c.z + j, x1 = c.x + a, z1 = c.z + b, d = Math.hypot(a, b); if (d > R) continue;
      let ok = false; try { ok = gridClear(x0, z0, x1, z1, y, y); } catch (e) { ok = true; }
      if (!ok) continue; out.push({ x: x1, z: z1, d }); q.push([a, b]); if (out.length >= MAX) break;
    }
  }
  return out;
}
{ const _sc = smkCloud; smkCloud = function (p, kind) {
    const r = _sc.apply(this, arguments);
    try {
      const c = SMK.clouds[SMK.clouds.length - 1];
      if (c && c.kind === 'hotbox' && !G.noRender) {
        c.cells = p84bFlood(c);
        const want = 24; while (c.sprites.length < want) { const q0 = c.sprites[c.sprites.length % 14] || c.sprites[0]; const s = new THREE.Sprite(q0.s.material.clone()); s.position.copy(q0.s.position); scene.add(s); c.sprites.push({ s, vx: rnd(-0.1, 0.1), vz: rnd(-0.1, 0.1), sz: 3 }); }
        const cells = c.cells.slice().sort((a, b) => a.d - b.d);
        c.sprites.forEach((q, i) => { const t = cells[Math.floor(i / c.sprites.length * cells.length)] || cells[0]; q.tx = t.x + rnd(-0.4, 0.4); q.tz = t.z + rnd(-0.4, 0.4); q.td = t.d; q.sz = rnd(2.3, 3.1);
          q.s.position.x = c.x + rnd(-0.3, 0.3); q.s.position.z = c.z + rnd(-0.3, 0.3); q.hole = 0; });
      }
    } catch (e) { reportError(e); }
    return r;
  }; }
{ const _st = smkTick; smkTick = function (dt) {
    const r = _st.apply(this, arguments);
    try { for (const c of SMK.clouds) { if (!c.cells) continue; const k = clamp(c.t / 2.6, 0, 1);
        for (const q of c.sprites) {
          if (q.tx !== undefined) { const f = clamp((k * 6.5 - (q.td || 0)) / 2.5 + 0.2, 0, 1); q.s.position.x += (lerp(c.x, q.tx, f) - q.s.position.x) * Math.min(1, dt * 3); q.s.position.z += (lerp(c.z, q.tz, f) - q.s.position.z) * Math.min(1, dt * 3); }
          if (q.hole > 0) { q.hole = Math.max(0, q.hole - dt / 2.5); q.s.material.opacity *= 1 - 0.9 * Math.min(1, q.hole * 1.6); }
        } } } catch (e) {}
    return r;
  }; }
{ const _sb = smokeBlocks; smokeBlocks = function (a, b) {
    let any = false;
    for (const c of SMK.clouds) {
      if (!c.cells) continue; any = true;
      if (c.kind !== 'hotbox' || c.t < 0.5 || c.t > c.life - 1.5) continue;
      const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-6, reach = clamp(c.t / 2.6, 0, 1) * 6.5 + 0.8;
      for (const cl of c.cells) { if (cl.d > reach) continue; const u = clamp(((cl.x - a.x) * dx + (cl.z - a.z) * dz) / L2, 0, 1), px = a.x + dx * u, pz = a.z + dz * u, py = a.y + (b.y - a.y) * u;
        if (Math.hypot(px - cl.x, pz - cl.z) < 0.95 && py > c.y - 0.3 && py < c.y + 3.2) return true; }
    }
    if (!any) return _sb.apply(this, arguments);
    // clouds without cells (none flowed) still use the old test
    const keep = SMK.clouds; SMK.clouds = keep.filter(c => !c.cells); try { return _sb.apply(this, arguments); } finally { SMK.clouds = keep; }
  }; }

/* ---------- 7 HOLES + 9 LIGHTS: after each shot */
function p84bShot() {
  camera.updateMatrixWorld(); const o = camera.position, d = _p84bD.set(0, 0, -1).applyQuaternion(camera.quaternion);
  // smoke: every puff near the line
  for (const c of SMK.clouds) { if (c.kind !== 'hotbox') continue; const tc = (c.x - o.x) * d.x + (c.z - o.z) * d.z; if (tc < -8) continue;
    for (const q of c.sprites) { const p = q.s.position, t = (p.x - o.x) * d.x + (p.y - o.y) * d.y + (p.z - o.z) * d.z; if (t < 0 || t > 80) continue;
      const dist = Math.hypot(o.x + d.x * t - p.x, o.y + d.y * t - p.y, o.z + d.z * t - p.z); if (dist < q.sz * 0.42) q.hole = Math.max(q.hole || 0, 1 - dist / (q.sz * 0.42) * 0.5); } }
  // lamps: the nearest one along the line, not behind a wall
  let best = null, bt = 1e9;
  const cand = (x, y, z, ref) => { const t = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z; if (t < 0.5 || t > 60 || t > bt) return; const dist = Math.hypot(o.x + d.x * t - x, o.y + d.y * t - y, o.z + d.z * t - z); if (dist < 0.32) { bt = t; best = ref; } };
  if (typeof GL !== 'undefined') for (const L of GL.lamps) if (!L.p84dead) cand(L.x, L.y + (typeof BUILD_YOFF !== 'undefined' ? 0 : 0), L.z, { L });
  if (typeof MPL !== 'undefined' && MPL.hangs) for (const h of MPL.hangs) { if (h.p84dead) continue; const b = h.o.children[h.o.children.length - 1]; if (!b) continue; b.getWorldPosition(_p84bV); cand(_p84bV.x, _p84bV.y, _p84bV.z, { h, b }); }
  if (!best) return;
  _p84bRay.set(o, d); _p84bRay.far = bt - 0.35; if (_p84bRay.intersectObjects(wallMeshes, false).length) return;
  p84bBreakLamp(best);
}
function p84bBreakLamp(ref) {
  let x, y, z;
  if (ref.L) { const L = ref.L; L.p84dead = true; L.kind = 2; L.l.intensity = 0; x = L.l.position.x; y = L.l.position.y; z = L.l.position.z;
    if (!P84B.sockMat) { P84B.sockMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.6, metalness: 0.4 }); P84B.sockGeo = new THREE.SphereGeometry(0.16, 10, 8); }
    const s = new THREE.Mesh(P84B.sockGeo, P84B.sockMat); s.position.set(x, y, z); scene.add(s); P84B.sockets.push(s); }
  else { const h = ref.h, b = ref.b; h.p84dead = true; b.getWorldPosition(_p84bV); x = _p84bV.x; y = _p84bV.y; z = _p84bV.z;
    b.material = b.material.clone(); b.material.color && b.material.color.setHex(0x161616); if (b.material.emissive) b.material.emissive.setHex(0); b.material.emissiveIntensity = 0; h.v = (h.v || 0) + 2.4;
    h.o.traverse(c => { if (c.isLight) c.intensity = 0; }); }
  try { const v = new THREE.Vector3(x, y, z); chunks('spark', v, 14, 3, 0.4); chunks('metal', v, 6, 2, 0.3); const a = at(x, z, 1); burst(0.18, 4800, 0.22 * a, 'highpass'); for (let j = 0; j < 3; j++) tone(3400 + Math.random() * 2200, 0.07, 0.035 * a, 'sine', undefined, { delay: 0.04 + j * 0.05 }); tone(120, 0.12, 0.05 * a, 'sawtooth', 60); } catch (e) {}
  P84B.lampsShot = (P84B.lampsShot || 0) + 1;
}
{ const _sh = shoot; shoot = function () {
    const before = G.shotT, r = _sh.apply(this, arguments);
    try { if (G.shotT === 0 && before !== 0 && !G.noRender) p84bShot(); } catch (e) {}
    return r;
  }; }

/* ---------- 7 + 10: blasts */
{ const _ex = explode; explode = function (p) {
    const r = _ex.apply(this, arguments);
    try {
      for (const c of SMK.clouds) for (const q of c.sprites) { const s = q.s.position, d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 5.5) { const k = (1 - d / 5.5) * 3; q.vx += (s.x - p.x) / (d || 1) * k; q.vz += (s.z - p.z) / (d || 1) * k; q.hole = Math.max(q.hole || 0, 0.6 * (1 - d / 5.5)); if (q.tx !== undefined) { q.tx += (s.x - p.x) / (d || 1) * k * 0.5; q.tz += (s.z - p.z) / (d || 1) * k * 0.5; } } }
      if (!G.noRender && Math.hypot(p.x - P.x, p.z - P.z) < 45) p84bDust(p);
    } catch (e) {}
    return r;
  }; }
function p84bDust(p) {
  _p84bV.set(p.x, (p.y || 0) + 0.4, p.z); _p84bRay.set(_p84bV, _p84bD.set(0, 1, 0)); _p84bRay.far = 7; const h = _p84bRay.intersectObjects(wallMeshes, false)[0];
  if (h) { const cy = h.point.y - 0.08;
    for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 4.5; puff(p.x + Math.cos(a) * rr, cy, p.z + Math.sin(a) * rr, { color: 0xbdb39c, size: 0.35, grow: 1.4, life: 2.4 + Math.random(), vy: -0.7 - Math.random() * 0.5, op: 0.42, minor: 1 }); }
    try { chunks('dust', new THREE.Vector3(p.x, cy, p.z), 12, 1.2, 0.5); } catch (e) {}
    setTimeout(() => { try { burst(0.9, 1600, 0.05 * at(p.x, p.z, 1), 'bandpass'); } catch (e) {} }, 140); }
  if (typeof MPL !== 'undefined' && MPL.hangs) for (const hg of MPL.hangs) { const d = Math.hypot(hg.o.position.x - p.x, hg.o.position.z - p.z); if (d < 16) hg.v = (hg.v || 0) + (1 - d / 16) * 3 * (Math.random() < 0.5 ? -1 : 1); }
}

/* ---------- 11 GLASS UNDERFOOT */
function p84bShardInit() {
  if (P84B.shards) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.06, 0, 0.02, 0.02, 0, 0.07], 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xcfe2ea, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.75, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  P84B.shards = new THREE.InstancedMesh(g, m, 900); P84B.shards.count = 0; P84B.shards.frustumCulled = false; scene.add(P84B.shards);
}
{ const _b = p77Break; p77Break = function (i, quiet) {
    const p = P77B.pane[i], was = p && p.broken, r = _b.apply(this, arguments);
    try { if (p && !was && p.broken && !G.noRender) { p84bShardInit(); const fy = groundAt(p.x, p.z, p.y - p.h / 2 + 0.2), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
        for (let j = 0; j < 26; j++) { const along = rnd(-p.w / 2, p.w / 2), off = rnd(-1, 1) * 0.9, x = p.x + (p.ax ? along : off), z = p.z + (p.ax ? off : along), y = groundAt(x, z, fy + 0.3) + 0.012;
          E.set(rnd(-0.15, 0.15), rnd(0, TAU), rnd(-0.15, 0.15)); Q.setFromEuler(E); V.set(x, y, z); const s = rnd(0.6, 1.6); SC.set(s, s, s); M4.compose(V, Q, SC);
          P84B.shards.setMatrixAt(P84B.shI, M4); P84B.shI = (P84B.shI + 1) % 900; P84B.shN = Math.min(900, P84B.shN + 1); }
        P84B.shards.count = P84B.shN; P84B.shards.instanceMatrix.needsUpdate = true; } } catch (e) {}
    return r;
  }; }
function p84bShardClear() { P84B.shN = 0; P84B.shI = 0; if (P84B.shards) P84B.shards.count = 0; for (const s of P84B.sockets) scene.remove(s); P84B.sockets = []; }
{ const _br = brkReset; brkReset = function () { const r = _br.apply(this, arguments); try { if (P84B.shards) { P84B.shN = 0; P84B.shI = 0; P84B.shards.count = 0; } } catch (e) {} return r; }; }
{ const _lm = loadMap; loadMap = function () { try { if (P84B.shards) { scene.remove(P84B.shards); P84B.shards = null; } p84bShardClear(); } catch (e) {} return _lm.apply(this, arguments); }; }
function p84bCrunchTick(dt) {
  if (!P.onGround || !(typeof P77B !== 'undefined') || !P77B.broke) { P84B.last = null; return; }
  if (P84B.last) P84B.crunchD += Math.hypot(P.x - P84B.last.x, P.z - P84B.last.z); P84B.last = { x: P.x, z: P.z };
  if (P84B.crunchD < 0.7) return; P84B.crunchD = 0;
  let near = false; for (const p of P77B.pane) { if (!p.broken) continue; const dx = P.x - p.x, dz = P.z - p.z; const al = p.ax ? Math.abs(dx) : Math.abs(dz), off = p.ax ? Math.abs(dz) : Math.abs(dx); if (al < p.w / 2 + 0.3 && off < 1.1 && Math.abs(P.y - (p.y - p.h / 2)) < 1.6) { near = true; break; } }
  if (!near) return;
  const soft = P.eye < 1.4; try { burst(0.09, 5200, soft ? 0.05 : 0.1, 'highpass'); for (let j = 0; j < 3; j++) tone(rnd(2800, 5200), 0.03, soft ? 0.012 : 0.025, 'triangle', undefined, { delay: j * 0.025 }); } catch (e) {}
  try { if (M && inMatch()) botsHear(P.x, P.z, M.myTeam, soft ? 7 : 16, 'P'); } catch (e) {}
  P84B.crunches = (P84B.crunches || 0) + 1;
}

/* ---------- 12 GRASS BENDS */
function p84bGrassPatch() {
  if (!grassMesh || !grassMesh.material || grassMesh.material.p84g) return; const m = grassMesh.material; m.p84g = true;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.p84Push = P84B.push;
    sh.vertexShader = 'uniform vec4 p84Push;\n' + sh.vertexShader.replace('#include <project_vertex>', `#ifdef USE_INSTANCING
{ vec3 wp0 = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 dd = wp0.xz - p84Push.xy; float dl = length(dd);
  float k = (1.0 - smoothstep(0.25, 1.35, dl)) * p84Push.w * step(abs(wp0.y - p84Push.z), 1.2) * clamp(transformed.y / 0.5, 0.0, 1.0);
  vec3 off = vec3(dd.x / max(dl, 0.05) * 0.32 * k, -0.2 * k, dd.y / max(dl, 0.05) * 0.32 * k);
  transformed += inverse(mat3(modelMatrix * instanceMatrix)) * off; }
#endif
#include <project_vertex>`); };
  m.customProgramCacheKey = () => (pk ? pk() : '') + '|p84g'; m.needsUpdate = true;
}
function p84bGrassTick(dt) {
  if (!grassMesh) return; p84bGrassPatch();
  const v = P84B.push.value, on = G.state === 'playing' ? 1 : 0; v.x = P.x; v.y = P.z; v.z = P.y; v.w += ((on ? 1 : 0) - v.w) * Math.min(1, dt * 4);
}

/* ---------- 13 CASINGS */
function p84bCasingTick(dt) {
  for (const c of casings) {
    if (!c.on) { c.p84y = undefined; continue; } const p = c.m.position;
    if (c.p84y === undefined || c.life > (c.p84l || 0) + 0.5) c.p84y = p.y;   // a new casing
    c.p84l = c.life;
    const fl = groundAt(p.x, p.z, Math.max(p.y, c.p84y) + 0.05) + 0.02;
    if (p.y < fl - 0.001) { if (Math.abs(c.vy) > 1.2 || c.p84fall) try { sfx.casing(at(p.x, p.z, 6)); } catch (e) {} p.y = fl; c.vy = Math.abs(c.vy) > 1.2 ? -c.vy * 0.3 : 0; c.p84fall = false; }
    if (p.y <= fl + 0.002 && Math.abs(c.vy) < 0.5) {   // resting: roll down a slope or off a step
      const y0 = p.y + 0.05, gx = groundAt(p.x - 0.12, p.z, y0) - groundAt(p.x + 0.12, p.z, y0), gz = groundAt(p.x, p.z - 0.12, y0) - groundAt(p.x, p.z + 0.12, y0);
      if (Math.abs(gx) + Math.abs(gz) > 0.01) { c.vx += clamp(gx, -0.3, 0.3) * 18 * dt; c.vz += clamp(gz, -0.3, 0.3) * 18 * dt; c.life = Math.max(c.life, 0.6); c.p84fall = true; }
    }
    c.p84y = p.y;
  }
}

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try { if (M && (inMatch() || M.mode === 'range')) { p84bCrunchTick(dt); p84bGrassTick(dt); p84bCasingTick(dt); } } catch (e) { if (!P84B.err) { P84B.err = 1; reportError(e); } }
    return r;
  }; }
window.P84B_GET = () => P84B;
