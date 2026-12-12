/* ================================================================== 1.2.188 part C: GLASS PHYSICS + WATER PHYSICS (owner: "then add in glass and water physics").
   GLASS (on top of the breakable panes from p177b.js, P77B.pane):
   - light guns crack a pane first: a bullet hole with a spiderweb of cracks drawn where it hit (each hit adds one);
     the third hit (or one from a shotgun / marksman / sniper / LMG / launcher) breaks it. 19 of the list is this.
   - breaking throws real shards: each one flies with the bullet (or away from a blast), spins, falls with gravity,
     bounces and tinkles on the floor, slides and settles flat; shards that fall into water sink slowly.
   - a few jagged pieces stay stuck in the frame and drop out one by one a moment later.
   WATER (every mesh drawn with a water / sea material):
   - a ripple simulation (wave equation on a 24 x 24 m grid that follows you, 25 cm cells) masked to where the water
     really is, so rings stop at the shore; drawn as a see-through reflective skin that only shows where the water moves.
   - ripples from bullets, blasts, rain, wading people and anything that falls in.
   - splashes are droplets with gravity that fall back and make their own small rings; blasts throw a column.
   - wading: deeper water slows you, sloshes as you walk and leaves a wake (bots too).
   - grenades that land in water slow down and sink; floating cans bob and drift on the ripples.
   Settings: GRAPHICS > GLASS PHYSICS (S.p188Glass), WATER PHYSICS (S.p188Water). window.P88C_GET. */
const P88C = { crack: new Map(), sh: null, shL: [], shI: 0, hang: [], tinkT: 0, wm: [], wq: new Map(), wy: NaN,
  N: 96, S: 24, cx: 1e9, cz: 1e9, a: null, b: null, mask: null, act: 0, simT: 0, ov: null, drops: null, dl: [], dI: 0, wade: 0, wadeT: 0, stepT: 0, rainT: 0,
  n: { crack: 0, brk: 0, shard: 0, land: 0, sink: 0, ripple: 0, drop: 0, wade: 0, nade: 0, float: 0, mask: 0, steps: 0 } };
if (S.p188Glass === undefined) S.p188Glass = true;
if (S.p188Water === undefined) S.p188Water = true;
try {
  SCHEMA.GRAPHICS.push({ k: 'p188Glass', t: 'toggle', name: 'GLASS PHYSICS', hint: 'Windows crack before they break, and the shards fly, bounce and settle' });
  SCHEMA.GRAPHICS.push({ k: 'p188Water', t: 'toggle', name: 'WATER PHYSICS', hint: 'Ripples, splashes with real droplets, wading and things that float or sink' });
} catch (e) {}
const _p88cV = new THREE.Vector3(), _p88cD = new THREE.Vector3(), _p88cR = new THREE.Raycaster(), _p88cM = new THREE.Matrix4(), _p88cQ = new THREE.Quaternion(), _p88cE = new THREE.Euler(), _p88cS = new THREE.Vector3(), _p88cP = new THREE.Vector3();

/* ================================================================== GLASS */
const P88_STRONG = /^(sg|sr|mr|lmg|la)$/;
function p88cPaneUV(p, pt) { const al = p.ax ? pt.x - p.x : -(pt.z - p.z); return [clamp(al / p.w + 0.5, 0.02, 0.98), clamp((pt.y - (p.y - p.h / 2)) / p.h, 0.02, 0.98)]; }
function p88cCrackDraw(c, u, v, big) {
  const W = c.width, H = c.height, x = c.getContext('2d'), px = u * W, py = (1 - v) * H, R = (big ? 0.55 : 0.32) * Math.max(W, H), n = 9 + (Math.random() * 5 | 0), ang = [];
  x.lineCap = 'round'; x.strokeStyle = 'rgba(235,245,250,.85)'; x.shadowColor = 'rgba(255,255,255,.5)'; x.shadowBlur = 2;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.25, 0.25); ang.push(a); let cx = px, cy = py; const L = R * rnd(0.45, 1); x.lineWidth = rnd(0.8, 1.6); x.beginPath(); x.moveTo(cx, cy);
    for (let s = 1; s <= 6; s++) { const r = L * s / 6, aa = a + rnd(-0.12, 0.12); cx = px + Math.cos(aa) * r; cy = py + Math.sin(aa) * r; x.lineTo(cx, cy); } x.stroke(); }
  for (const rr of [0.12, 0.26, 0.42]) { x.lineWidth = 0.8; x.beginPath(); ang.forEach((a, i) => { const r = R * rr * rnd(0.8, 1.2), qx = px + Math.cos(a) * r, qy = py + Math.sin(a) * r; if (i === 0 || Math.random() < 0.15) x.moveTo(qx, qy); else x.lineTo(qx, qy); }); x.stroke(); }
  x.shadowBlur = 0; const g = x.createRadialGradient(px, py, 0, px, py, 9); g.addColorStop(0, 'rgba(10,12,14,.95)'); g.addColorStop(0.45, 'rgba(20,24,28,.8)'); g.addColorStop(0.6, 'rgba(240,250,255,.9)'); g.addColorStop(1, 'rgba(240,250,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(px, py, 9, 0, TAU); x.fill();
  x.fillStyle = 'rgba(230,240,245,.18)'; x.beginPath(); x.arc(px, py, R * 0.14, 0, TAU); x.fill();
}
function p88cCrack(i, pt, big) {
  const p = P77B.pane[i]; if (!p || p.broken) return;
  let c = P88C.crack.get(i);
  if (!c) {
    if (P88C.crack.size >= 16) { const [k0] = P88C.crack.keys(); p88cCrackDrop(k0); }
    const cv = document.createElement('canvas'); cv.width = clamp(Math.round(p.w * 160), 64, 320); cv.height = clamp(Math.round(p.h * 160), 64, 320);
    const tx = new THREE.CanvasTexture(cv), m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, opacity: 0.9 }));
    m.position.set(p.x, p.y, p.z); m.rotation.y = p.ax ? 0 : Math.PI / 2; m.renderOrder = 3; scene.add(m);
    c = { cv, tx, m, hits: 0 }; P88C.crack.set(i, c);
  }
  const [u, v] = p88cPaneUV(p, pt); p88cCrackDraw(c.cv, u, v, big); c.tx.needsUpdate = true; c.hits++; P88C.n.crack++;
  try { const o = at(pt.x, pt.z, 10); tone(3800 + Math.random() * 1500, 0.05, 0.06, 'triangle', 2400, o); burst(0.06, 6000, 0.12, 'highpass', o); tone(1300, 0.08, 0.03, 'sine', 900, o); } catch (e) {}
  try { puff(pt.x, pt.y, pt.z, { color: 0xeaf4f8, size: 0.03, grow: 0, life: 0.5, vy: rnd(-1, 1), vx: rnd(-1, 1), vz: rnd(-1, 1), op: 0.9, minor: 1, flash: 1 }); } catch (e) {}
}
function p88cCrackDrop(i) { const c = P88C.crack.get(i); if (!c) return; scene.remove(c.m); c.m.geometry.dispose(); c.m.material.dispose(); c.tx.dispose(); P88C.crack.delete(i); }
function p88cGlassOn() { return S.p188Glass !== false && !G.noRender; }
// your shots: crack first, break later (replaces the p177b one-shot break)
{ const _sg = p77ShotGlass; p77ShotGlass = function () {
    if (S.p188Glass === false || !P77B.glass || !P77B.pane.length) return _sg.apply(this, arguments);
    camera.updateMatrixWorld(); _p88cD.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _p88cR.set(camera.position, _p88cD); _p88cR.far = 120;
    const hit = _p88cR.intersectObject(P77B.glass, false).find(h => !P77B.pane[h.instanceId].broken); if (!hit) return;
    _p88cR.far = hit.distance - 0.05; if (_p88cR.intersectObjects(wallMeshes, false).length) return;
    const w = WEAPONS[G.cur], strong = !!(w && w.def && P88_STRONG.test(w.def.cat)), c = P88C.crack.get(hit.instanceId);
    if (strong || (c && c.hits >= 2)) { P88C.brkDir = _p88cD.clone(); P88C.brkPt = hit.point.clone(); p77Break(hit.instanceId); P88C.brkDir = null; P88C.brkPt = null; }
    else p88cCrack(hit.instanceId, hit.point, false);
  }; }
{ const _ex = explode; explode = function (p) { P88C.blast = p; try { return _ex.apply(this, arguments); } finally { P88C.blast = null; } }; }
{ const _b = p77Break; p77Break = function (i, quiet) {
    const p = P77B.pane[i], was = p && p.broken, r = _b.apply(this, arguments);
    try { if (p && !was && p.broken) { p88cCrackDrop(i); if (p88cGlassOn()) p88cShatter(p, P88C.brkDir, P88C.brkPt, P88C.blast); P88C.n.brk++; } } catch (e) {}
    return r; }; }
function p88cShardsInit() {
  if (P88C.sh) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.5, 0, 0.1, 0.6, 0, -0.5, -0.4, 0, 0.1, 0.6, 0, 0.5, -0.5, 0], 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0x9fbac4, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.42, side: THREE.DoubleSide, envMapIntensity: 1.8, depthWrite: false });
  P88C.sh = new THREE.InstancedMesh(g, m, 240); P88C.sh.count = 0; P88C.sh.frustumCulled = false; P88C.sh.name = 'p88shards'; scene.add(P88C.sh);
  for (let i = 0; i < 240; i++) P88C.shL.push({ on: false });
}
function p88cShard(o) { p88cShardsInit(); const s = P88C.shL[P88C.shI++ % 240]; Object.assign(s, { on: true, rest: false, sink: false, wet: false, bounce: 0, delay: 0, rx: 0, ry: 0, rz: 0, ax: 0, ay: 0, az: 0 }, o); P88C.n.shard++; return s; }
function p88cShatter(p, dir, pt, blast) {
  const n = clamp(Math.round(p.w * p.h * 9), 10, 28), cx = pt ? pt.x : p.x, cy = pt ? pt.y : p.y, cz = pt ? pt.z : p.z;
  for (let k = 0; k < n; k++) {
    const al = rnd(-p.w / 2, p.w / 2), y = p.y + rnd(-p.h / 2, p.h / 2), x = p.x + (p.ax ? al : 0), z = p.z + (p.ax ? 0 : al);
    let vx, vy, vz; const near = 1 / (1 + Math.hypot(x - cx, y - cy, z - cz) * 2);
    if (dir) { const sp = rnd(0.6, 2.2) + near * 4; vx = dir.x * sp + rnd(-0.6, 0.6); vy = dir.y * sp + rnd(-0.3, 1.2); vz = dir.z * sp + rnd(-0.6, 0.6); }
    else if (blast) { const dx = x - blast.x, dy = y - (blast.y || 0), dz = z - blast.z, L = Math.hypot(dx, dy, dz) || 1, sp = rnd(3, 8) / Math.max(1, L * 0.3); vx = dx / L * sp; vy = dy / L * sp + rnd(0, 2); vz = dz / L * sp; }
    else { vx = rnd(-0.8, 0.8); vy = rnd(-0.2, 0.6); vz = rnd(-0.8, 0.8); }
    const sz = rnd(0.05, 0.16) * (1 + near * 0.6);
    p88cShard({ x, y, z, vx, vy, vz, sx: sz * rnd(0.6, 1.4), sy: sz, rx: rnd(0, TAU), ry: p.ax ? 0 : Math.PI / 2, rz: rnd(0, TAU), ax: rnd(-14, 14), ay: rnd(-8, 8), az: rnd(-14, 14) });
  }
  // jagged pieces stuck in the frame drop out a moment later
  const hang = 3 + (Math.random() * 4 | 0);
  for (let k = 0; k < hang; k++) {
    const side = Math.random(), top = side < 0.5, al = top ? rnd(-p.w / 2, p.w / 2) : (Math.random() < 0.5 ? -1 : 1) * (p.w / 2 - 0.04), y = top ? p.y + p.h / 2 - 0.05 : p.y + rnd(-p.h / 3, p.h / 2);
    const sz = rnd(0.08, 0.2);
    p88cShard({ x: p.x + (p.ax ? al : 0), y, z: p.z + (p.ax ? 0 : al), vx: 0, vy: 0, vz: 0, sx: sz * 0.7, sy: sz, rx: 0, ry: p.ax ? 0 : Math.PI / 2, rz: top ? Math.PI + rnd(-0.3, 0.3) : rnd(-0.4, 0.4), delay: rnd(0.5, 3.5), wob: rnd(0, TAU) });
  }
}
function p88cShardsTick(d) {
  if (!P88C.sh) return; let n = 0;
  for (const s of P88C.shL) {
    if (!s.on) continue;
    if (s.delay > 0) { s.delay -= d; s.rz += Math.sin(NOW * 20 + s.wob) * 0.004; if (s.delay <= 0) { s.vx = rnd(-0.3, 0.3); s.vz = rnd(-0.3, 0.3); s.ax = rnd(-8, 8); s.az = rnd(-8, 8); try { const o = at(s.x, s.z, 8); tone(4200, 0.03, 0.03, 'triangle', 3000, o); } catch (e) {} } }
    else if (!s.rest) {
      const wy = S.p188Water !== false ? p88cWaterY(s.x, s.z) : NaN, inW = !isNaN(wy) && s.y < wy;
      if (inW && !s.wet) { s.wet = true; s.vx *= 0.3; s.vz *= 0.3; s.vy *= 0.2; p88cImpulse(s.x, s.z, 0.18); P88C.n.sink++; try { const o = at(s.x, s.z, 8); tone(1800 + Math.random() * 900, 0.04, 0.02, 'sine', 900, o); } catch (e) {} }
      if (inW) { s.vy = Math.max(s.vy - 1.2 * d, -0.45); s.vx *= 1 - d * 2; s.vz *= 1 - d * 2; s.x += Math.sin(NOW * 3 + s.wob || 0) * 0.002; } else s.vy -= 9.8 * d;
      s.x += s.vx * d; s.y += s.vy * d; s.z += s.vz * d; s.rx += s.ax * d; s.ry += s.ay * d; s.rz += s.az * d;
      let fy = 0; try { fy = groundAt(s.x, s.z, s.y + 0.25); } catch (e) {}
      if (s.y <= fy + 0.006) {
        s.y = fy + 0.006; s.bounce++;
        if (!inW && (P88C.tinkT <= 0) && Math.abs(s.vy) > 0.8) { P88C.tinkT = 0.035; try { const o = at(s.x, s.z, 9); tone(3600 + Math.random() * 3200, 0.04 + Math.random() * 0.05, 0.025 * clamp(Math.abs(s.vy) / 4, 0.3, 1), 'triangle', undefined, o); } catch (e) {} }
        s.vy = Math.abs(s.vy) > 0.6 && s.bounce < 4 && !inW ? -s.vy * 0.28 : 0; s.vx *= inW ? 0.2 : 0.55; s.vz *= inW ? 0.2 : 0.55; s.ax *= 0.4; s.ay *= 0.4; s.az *= 0.4;
        if (Math.hypot(s.vx, s.vz) < 0.15 && s.vy === 0) { s.rest = true; s.rx = -Math.PI / 2 + rnd(-0.06, 0.06); s.rz = rnd(-0.06, 0.06); P88C.n.land++; }
      }
    }
    _p88cE.set(s.rx, s.ry, s.rz); _p88cQ.setFromEuler(_p88cE); _p88cP.set(s.x, s.y, s.z); _p88cS.set(s.sx, s.sy, 1); _p88cM.compose(_p88cP, _p88cQ, _p88cS); P88C.sh.setMatrixAt(n++, _p88cM);
  }
  P88C.sh.count = n; P88C.sh.instanceMatrix.needsUpdate = true; P88C.tinkT -= d;
}
function p88cGlassReset() { for (const k of [...P88C.crack.keys()]) p88cCrackDrop(k); for (const s of P88C.shL) s.on = false; if (P88C.sh) P88C.sh.count = 0; }
{ const _br = brkReset; brkReset = function () { try { p88cGlassReset(); } catch (e) {} return _br.apply(this, arguments); }; }

/* ================================================================== WATER */
const P88_WMAT = () => [MAT.water, MAT.sea, MAT.bayWater, MAT.tideWater, MAT.shipSea].filter(Boolean);
function p88cWaterScan() {
  P88C.wm = []; P88C.wq.clear(); P88C.cx = 1e9; P88C.mask = null; const mats = P88_WMAT(); if (!mats.length) return;
  scene.traverse(o => { if (!o.isMesh || !o.visible || o.isInstancedMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (mats.includes(m)) P88C.wm.push(o); });
}
// one top-down picture of everything drawn (water hidden) at load: where something is drawn above the water
// just above the water (a pier deck, a boat, a quay that is only a drawn surface) it is not open water; roofs do not count
function p88cTopMap() {
  P88C.top = null; if (G.noRender || !P88C.wm.length) return;
  const A = (typeof ARENA === 'number' ? ARENA : 44) + 14, R = A > 120 ? 1024 : 512, hid = [], keep = { bg: scene.background, fog: scene.fog, ov: scene.overrideMaterial, au: renderer.shadowMap.autoUpdate, rt: renderer.getRenderTarget(), cc: new THREE.Color(), ca: 1 };
  const rt = new THREE.WebGLRenderTarget(R, R), cam = new THREE.OrthographicCamera(-A, A, A, -A, 1, 500); cam.position.set(0, 220, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying float vY;\nvoid main(){ vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n vec4 w = modelMatrix * p; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float vY;\nvoid main(){ float h = clamp((vY + 30.0) / 80.0, 0.0, 1.0) * 255.0; gl_FragColor = vec4(floor(h) / 255.0, fract(h), 0.0, 1.0); }' });
  try {
    scene.traverse(o => { if (!o.visible || o === scene) return; let big = false; if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); big = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) > 600; }
      if (P88C.wm.includes(o) || o.isPoints || o.isSprite || o.isLine || o.isSkinnedMesh || big || (o.isMesh && o.material && [].concat(o.material).some(m => m.transparent || m.blending !== THREE.NormalBlending || m.colorWrite === false || m.visible === false))) { o.visible = false; hid.push(o); } });
    renderer.getClearColor(keep.cc); keep.ca = renderer.getClearAlpha();
    scene.background = null; scene.fog = null; scene.overrideMaterial = mat; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    const px = new Uint8Array(R * R * 4); renderer.readRenderTargetPixels(rt, 0, 0, R, R, px);
    const d = new Float32Array(R * R); for (let i = 0; i < R * R; i++) d[i] = px[i * 4 + 3] > 0 ? (px[i * 4] + px[i * 4 + 1] / 255) / 255 * 80 - 30 : NaN;
    P88C.top = { A, R, d };
  } catch (e) { P88C.top = null; }
  finally { for (const o of hid) o.visible = true; scene.background = keep.bg; scene.fog = keep.fog; scene.overrideMaterial = keep.ov; renderer.shadowMap.autoUpdate = keep.au; renderer.setRenderTarget(keep.rt); renderer.setClearColor(keep.cc, keep.ca); rt.dispose(); mat.dispose(); }
}
function p88cTopAt(x, z) { const t = P88C.top; if (!t) return NaN; const i = Math.floor((x + t.A) / (2 * t.A) * t.R), j = Math.floor((t.A - z) / (2 * t.A) * t.R); if (i < 0 || j < 0 || i >= t.R || j >= t.R) return NaN; return t.d[(t.R - 1 - j) * t.R + i]; }
const _p88cDn = new THREE.Vector3(0, -1, 0);
function p88cWaterY(x, z) {
  if (!P88C.wm.length) return NaN;
  const k = Math.floor(x * 2) + ',' + Math.floor(z * 2); const c = P88C.wq.get(k); if (c !== undefined) return c;
  let y = NaN; try { _p88cP.set(x, 80, z); _p88cR.set(_p88cP, _p88cDn); _p88cR.far = 200; const h = _p88cR.intersectObjects(P88C.wm, false)[0]; if (h) y = h.point.y; } catch (e) {}
  if (!isNaN(y)) try { for (const b of boxesNear(x, z)) if (x > b.minx && x < b.maxx && z > b.minz && z < b.maxz && b.top > y + 0.05 && b.top < y + 1.6) { y = NaN; break; } } catch (e) {}
  if (!isNaN(y)) { const t = p88cTopAt(x, z); if (t > y + 0.05 && t < y + 1.6) y = NaN; }   // a deck / quay / boat over it: not open water
  if (P88C.wq.size > 60000) P88C.wq.clear(); P88C.wq.set(k, y); return y;
}
function p88cWaterOn() { return S.p188Water !== false && P88C.wm.length > 0; }
function p88cGrid() {
  const N = P88C.N, S2 = P88C.S, c = S2 / (N - 1);
  const cx = Math.round(camera.position.x / c) * c, cz = Math.round(camera.position.z / c) * c;
  if (P88C.a && Math.hypot(cx - P88C.cx, cz - P88C.cz) < 5) return;
  const na = new Float32Array(N * N), nb = new Float32Array(N * N), mk = new Uint8Array(N * N);
  // the level: the water closest to the middle of the window
  let wy = NaN, bd = 1e9; for (let r = 0; r < N; r += 8) for (let q = 0; q < N; q += 8) { const x = cx - S2 / 2 + q * c, z = cz - S2 / 2 + r * c, y = p88cWaterY(x, z); if (!isNaN(y)) { const dd = Math.hypot(x - camera.position.x, z - camera.position.z); if (dd < bd) { bd = dd; wy = y; } } }
  if (P88C.a) { const sx = Math.round((cx - P88C.cx) / c), sz = Math.round((cz - P88C.cz) / c); for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const or = r + sz, oq = q + sx; if (or >= 0 && or < N && oq >= 0 && oq < N) { na[r * N + q] = P88C.a[or * N + oq]; nb[r * N + q] = P88C.b[or * N + oq]; } } }
  let any = 0; if (!isNaN(wy)) for (let r = 1; r < N - 1; r++) for (let q = 1; q < N - 1; q++) { const y = p88cWaterY(cx - S2 / 2 + q * c, cz - S2 / 2 + r * c); if (!isNaN(y) && Math.abs(y - wy) < 0.25) { mk[r * N + q] = 1; any++; } }
  for (let i = 0; i < N * N; i++) if (!mk[i]) { na[i] = 0; nb[i] = 0; }
  P88C.a = na; P88C.b = nb; P88C.mask = mk; P88C.cx = cx; P88C.cz = cz; P88C.wy = wy; P88C.any = any; P88C.n.mask++;
  if (P88C.ov) P88C.ov.position.set(cx, (isNaN(wy) ? -999 : wy) + 0.012, cz);
}
function p88cImpulse(x, z, k, rad) {
  if (!p88cWaterOn() || !P88C.a) return false; const N = P88C.N, c = P88C.S / (N - 1), q0 = Math.round((x - (P88C.cx - P88C.S / 2)) / c), r0 = Math.round((z - (P88C.cz - P88C.S / 2)) / c), R = Math.max(1, Math.round((rad || 0.35) / c));
  if (q0 < 1 || r0 < 1 || q0 >= N - 1 || r0 >= N - 1) return false;
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) { const i = (r0 + r) * N + q0 + q, dd = Math.hypot(q, r) / R; if (dd > 1 || r0 + r < 1 || r0 + r >= N - 1 || q0 + q < 1 || q0 + q >= N - 1 || !P88C.mask[i]) continue; P88C.a[i] -= k * (0.5 + 0.5 * Math.cos(dd * Math.PI)); }
  P88C.act = 8; P88C.n.ripple++; return true;
}
function p88cSim() {
  const N = P88C.N, a = P88C.a, b = P88C.b, m = P88C.mask; let e = 0;
  for (let r = 1; r < N - 1; r++) for (let q = 1; q < N - 1; q++) { const i = r * N + q; if (!m[i]) { b[i] = 0; continue; } let v = (a[i - 1] + a[i + 1] + a[i - N] + a[i + N]) * 0.5 - b[i]; v *= 0.982; b[i] = v; e += v < 0 ? -v : v; }
  P88C.a = b; P88C.b = a; return e;
}
function p88cOverlay() {
  if (P88C.ov) return; const N = P88C.N, g = new THREE.PlaneGeometry(P88C.S, P88C.S, N - 1, N - 1); g.rotateX(-Math.PI / 2);
  g.setAttribute('wa', new THREE.BufferAttribute(new Float32Array(N * N), 1));
  const base = (MAT.water && MAT.water.color) ? MAT.water.color.clone() : new THREE.Color(0x1d3640);
  const m = new THREE.MeshStandardMaterial({ color: base.multiplyScalar(1.1), roughness: 0.06, metalness: 0.15, transparent: true, depthWrite: false, envMapIntensity: 1.0 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wa;\nvarying float vWa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWa = wa;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWa;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= clamp(vWa, 0.0, 0.6);');
  };
  m.customProgramCacheKey = () => 'p88water';
  P88C.ov = new THREE.Mesh(g, m); P88C.ov.frustumCulled = false; P88C.ov.renderOrder = 2; P88C.ov.visible = false; P88C.ov.name = 'p88ripples'; scene.add(P88C.ov);
}
function p88cOverlayDraw() {
  const ov = P88C.ov, N = P88C.N, a = P88C.a, m = P88C.mask; const pos = ov.geometry.attributes.position, wa = ov.geometry.attributes.wa;
  for (let i = 0; i < N * N; i++) { const h = m[i] ? a[i] : 0; pos.setY(i, h * 0.035); const r = (i / N) | 0, q = i - r * N; let sl = 0; if (m[i] && q > 0 && q < N - 1 && r > 0 && r < N - 1) sl = Math.abs(a[i + 1] - a[i - 1]) + Math.abs(a[i + N] - a[i - N]); wa.setX(i, m[i] ? Math.min(0.6, Math.abs(h) * 0.12 + sl * 0.9) : 0); }
  pos.needsUpdate = true; wa.needsUpdate = true; ov.geometry.computeVertexNormals();
}
// droplets with gravity
function p88cDropsInit() {
  if (P88C.drops) return; const m = new THREE.MeshStandardMaterial({ color: 0xdfeef4, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75, envMapIntensity: 1.6 });
  P88C.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 5, 4), m, 260); P88C.drops.count = 0; P88C.drops.frustumCulled = false; scene.add(P88C.drops);
  for (let i = 0; i < 260; i++) P88C.dl.push({ on: false });
}
function p88cSplash(x, y, z, n, up, spread) {
  if (G.noRender) return; p88cDropsInit();
  for (let i = 0; i < n; i++) { const d = P88C.dl[P88C.dI++ % 260], a = rnd(0, TAU), s = rnd(0.2, 1) * spread; Object.assign(d, { on: true, x: x + Math.cos(a) * 0.05, y: y + 0.02, z: z + Math.sin(a) * 0.05, vx: Math.cos(a) * s, vy: rnd(0.5, 1) * up, vz: Math.sin(a) * s, wy: y, sz: rnd(0.6, 1.5) }); }
  P88C.n.drop += n;
}
function p88cDropsTick(d) {
  if (!P88C.drops) return; let n = 0;
  for (const q of P88C.dl) { if (!q.on) continue; q.vy -= 9.8 * d; q.x += q.vx * d; q.y += q.vy * d; q.z += q.vz * d;
    if (q.vy < 0 && q.y <= q.wy) { q.on = false; if (Math.random() < 0.35) p88cImpulse(q.x, q.z, 0.05, 0.15); continue; }
    if (q.y < q.wy - 3) { q.on = false; continue; }
    _p88cP.set(q.x, q.y, q.z); _p88cS.set(q.sz, q.sz * (1 + Math.min(1.5, Math.abs(q.vy) * 0.2)), q.sz); _p88cQ.identity(); _p88cM.compose(_p88cP, _p88cQ, _p88cS); P88C.drops.setMatrixAt(n++, _p88cM); }
  P88C.drops.count = n; P88C.drops.instanceMatrix.needsUpdate = true;
}
// bullets into water
{ const _h = hitEffects; hitEffects = function (h, enemyHit) {
    const r = _h.apply(this, arguments);
    try { if (!enemyHit && h && h.point && p88cWaterOn()) { const pt = h.point, wy = p88cWaterY(pt.x, pt.z); if (!isNaN(wy) && Math.abs(pt.y - wy) < 0.2) { p88cGrid(); p88cImpulse(pt.x, pt.z, 0.9, 0.3); p88cSplash(pt.x, wy, pt.z, 12, 3.2, 0.9); } } } catch (e) {}
    return r; }; }
// blasts on or near water
{ const _ex = explode; explode = function (p) {
    try { if (p && p88cWaterOn()) { const wy = p88cWaterY(p.x, p.z); if (!isNaN(wy) && (p.y || 0) - wy < 2.5 && (p.y || 0) - wy > -3) { p88cGrid(); p88cImpulse(p.x, p.z, 4, 1.6); p88cSplash(p.x, wy, p.z, 70, 8, 2.4);
        if (!G.noRender) for (let i = 0; i < 6; i++) puff(p.x + rnd(-0.6, 0.6), wy + 0.3 + i * 0.5, p.z + rnd(-0.6, 0.6), { color: 0xe8f2f6, size: 0.6, grow: 1.6, life: 1.4, vy: 3 + i * 0.6, op: 0.6, minor: 1 }); } } } catch (e) {}
    return _ex.apply(this, arguments); }; }
// wading, wakes, grenades, floating cans, rain
function p88cWade(d) {
  P88C.wade = 0; if (G.state !== 'playing' || !P.onGround) return;
  const wy = p88cWaterY(P.x, P.z); if (isNaN(wy)) return; const depth = wy - (P.y || 0); if (depth < 0.06 || depth > 1.6) return;
  P88C.wade = depth; const sp = Math.hypot(P.vx, P.vz), k = clamp(depth * 0.45, 0.08, 0.42);
  if (sp > 0.5) { P.x -= P.vx * d * k; P.z -= P.vz * d * k; }
  if (sp > 0.8 && (P88C.wadeT -= d) <= 0) { P88C.wadeT = 0.1; p88cImpulse(P.x - P.vx * 0.06, P.z - P.vz * 0.06, 0.25 * clamp(sp / 5, 0.4, 1.4), 0.4); P88C.n.wade++; }
  if (sp > 0.8 && (P88C.stepT -= d) <= 0) { P88C.stepT = sp > 6 ? 0.3 : 0.45; P88C.n.steps++; try { burst(0.18, 900 + depth * 300, 0.07 + depth * 0.05, 'bandpass'); burst(0.08, 3200, 0.03, 'highpass', { delay: 0.05 }); } catch (e) {} if (sp > 6) p88cSplash(P.x - Math.sin(P.yaw) * 0.4, wy, P.z - Math.cos(P.yaw) * 0.4, 6, 2, 0.8); }
}
function p88cWorld(d) {
  // bots wading
  if (M) for (const e of enemies) { if (!e.group || e.hp <= 0) continue; const p = e.group.position; if (Math.abs(p.x - P.x) > 14 || Math.abs(p.z - P.z) > 14) continue;
    const mv = Math.hypot(p.x - (e._p88cx === undefined ? p.x : e._p88cx), p.z - (e._p88cz === undefined ? p.z : e._p88cz)); e._p88cx = p.x; e._p88cz = p.z; if (mv < 0.01) continue;
    if ((e._p88cw = (e._p88cw || 0) - d) > 0) continue; e._p88cw = 0.14; const wy = p88cWaterY(p.x, p.z); if (!isNaN(wy) && wy - p.y > 0.06 && wy - p.y < 1.6) p88cImpulse(p.x, p.z, 0.2, 0.4); }
  // grenades sink
  for (const g of grenadesInFlight) { if (!g.m) continue; const ps = g.m.position, wy = p88cWaterY(ps.x, ps.z); if (isNaN(wy)) continue;
    if (ps.y < wy) { if (!g.p88w) { g.p88w = 1; P88C.n.nade++; p88cImpulse(ps.x, ps.z, 1, 0.35); p88cSplash(ps.x, wy, ps.z, 14, 3, 1); try { const o = at(ps.x, ps.z, 12); burst(0.2, 900, 0.18, 'lowpass', o); } catch (e) {} }
      g.vx *= 1 - Math.min(0.9, d * 4); g.vz *= 1 - Math.min(0.9, d * 4); if (g.vy < -1.4) g.vy = -1.4; if (g.vy > 0.5) g.vy *= 0.5; } }
  // cans float
  if (typeof MPL !== 'undefined' && MPL.react) for (const rr of MPL.react) { if (!rr.live || !rr.o || rr.kind !== 'can') continue; const wy = p88cWaterY(rr.o.position.x, rr.o.position.z); if (isNaN(wy)) continue;
    if (rr.fly && rr.o.position.y <= wy + 0.02 && rr.vy <= 0) { rr.fly = 0; rr.p88fl = 1; P88C.n.float++; p88cImpulse(rr.o.position.x, rr.o.position.z, 0.3, 0.2); }
    if (rr.p88fl) { const N = P88C.N, c = P88C.S / (N - 1); let gx = 0, gz = 0; if (P88C.a) { const q = Math.round((rr.o.position.x - (P88C.cx - P88C.S / 2)) / c), r = Math.round((rr.o.position.z - (P88C.cz - P88C.S / 2)) / c); if (q > 0 && r > 0 && q < N - 1 && r < N - 1) { const i = r * N + q; gx = P88C.a[i + 1] - P88C.a[i - 1]; gz = P88C.a[i + N] - P88C.a[i - N]; } }
      rr.o.position.x -= gx * d * 0.6; rr.o.position.z -= gz * d * 0.6; rr.o.position.y = wy - 0.02 + Math.sin(NOW * 2.2 + rr.x) * 0.012; rr.o.rotation.x = Math.sin(NOW * 1.7 + rr.z) * 0.15 + Math.PI / 2; } }
  // rain on the water
  try { if (/rain|storm/.test(AMB.kind || '') && P88C.any && (P88C.rainT -= d) <= 0) { P88C.rainT = 0.03; const c = P88C.S / (P88C.N - 1); for (let i = 0; i < 3; i++) { const x = P88C.cx + rnd(-P88C.S / 2.4, P88C.S / 2.4), z = P88C.cz + rnd(-P88C.S / 2.4, P88C.S / 2.4); p88cImpulse(x, z, 0.07, c); } } } catch (e) {}
}
{ const _lm = loadMap; loadMap = function () {
    const r = _lm.apply(this, arguments);
    try { p88cGlassReset(); for (const k of [...P88C.crack.keys()]) p88cCrackDrop(k); if (P88C.sh) { scene.remove(P88C.sh); P88C.sh = null; P88C.shL = []; } if (P88C.drops) { scene.remove(P88C.drops); P88C.drops = null; P88C.dl = []; } if (P88C.ov) { scene.remove(P88C.ov); P88C.ov.geometry.dispose(); P88C.ov = null; } P88C.a = null; p88cWaterScan(); p88cTopMap(); } catch (e) { reportError(e); }
    return r; }; }

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      if (M && !G.noRender) { p88cShardsTick(d); }
      if (M && p88cWaterOn() && G.state === 'playing') {
        p88cGrid(); p88cWade(d); p88cWorld(d);
        if (P88C.any && P88C.act > 0) { P88C.act -= d; P88C.simT += d; let e = 0, k = 0; while (P88C.simT >= 1 / 30 && k < 3) { P88C.simT -= 1 / 30; e = p88cSim(); k++; } if (k && e > 0.02) P88C.act = Math.max(P88C.act, 0.5);
          if (!G.noRender) { p88cOverlay(); P88C.ov.visible = true; if (k) p88cOverlayDraw(); } }
        else if (P88C.ov) P88C.ov.visible = false;
        if (!G.noRender) p88cDropsTick(d);
      } else if (P88C.ov) P88C.ov.visible = false;
    } catch (e) { if (!P88C.err) { P88C.err = 1; reportError(e); } }
    return r; }; }
{ const _l = leaveGame; leaveGame = function () { try { if (P88C.ov) P88C.ov.visible = false; if (P88C.a) { P88C.a.fill(0); P88C.b.fill(0); } P88C.act = 0; for (const q of P88C.dl) q.on = false; } catch (e) {} return _l.apply(this, arguments); }; }
window.P88C_GET = () => P88C;
window.P88C_WY = (x, z) => p88cWaterY(x, z);
window.P88C_TOP = (x, z) => p88cTopAt(x, z);
window.P88C_IMP = (x, z, k) => { p88cGrid(); return p88cImpulse(x, z, k || 1, 0.4); };
