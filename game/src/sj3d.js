/* ================================================================== 3D PACKS (1.2.129 the 3D stash jar; 1.2.130 "make the jar super
   detailed and add two more types of packs")
   Its own small three.js renderer draws the pack in the overlay (and once, as a still picture, on the PACKS tab).
   Three containers, one shared stage (studio reflections, a dark pedestal with a rarity-lit edge, floor glow, dust motes,
   sparks, smoke, a light beam):
     JAR      THE STASH PACK (any item; earned by playing or 900 DZ). Glass with a rolled lip, a thick base and a screw
              thread on the neck, finger smudges; ~60 buds made of a lumpy body + sugar leaves + orange hairs, with frost
              (trichome) points; a printed label (leaf logo, PREMIUM FLOWER / STASH, small print, barcode); a holo seal; a
              knurled navy lid with an embossed top and a foam liner; a SEALED strip across the lid that tears on opening.
     GRINDER  THE GRINDER PACK (RARE or better, 2000 DZ). A 4-piece anodised purple grinder: catcher, screen, collector,
              teeth chamber (diamond teeth, ground flower, magnet), an etched lid with its own teeth underneath.
     TUBE     THE KING TUBE (EPIC or better, 4000 DZ). A black pre-roll tube with an orange push-and-turn cap, a clear
              window showing the pre-roll inside, a tamper band; on opening the pre-roll slides up out of it.
   Opening (click it): CHARGE (one beat per rarity step: rattle, the inner light, rim light, pedestal edge and floor glow change
   colour, sparks, camera creeps in), OPEN (the lid unscrews / the cap pushes, turns and lifts), POP (it flies off, flash, beam,
   sparks, smoke, shake), then the item card rises. If WebGL fails the old CSS jar is used. */
const SJ3 = { r: null, scene: null, cam: null, models: {}, m: null, raf: 0, t: 0, state: 'idle', imgs: {} };
const SJP = {
  grinder: { id: 'grinder', name: 'GRINDER PACK', tag: 'THE GRINDER PACK', line: 'RARE OR BETTER EVERY PULL. NEVER A DUPLICATE.', cost: 2000, odds: [0, 55, 32, 13], tcol: 0xb36bff, model: 'grinder' },
  king: { id: 'king', name: 'KING TUBE', tag: 'THE KING TUBE', line: 'EPIC OR BETTER EVERY PULL. NEVER A DUPLICATE.', cost: 4000, odds: [0, 0, 65, 35], tcol: 0xff8a2a, model: 'tube' },
};
function sj3Canvas(w, h, fn, lin) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = lin ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = 8; return t; }
function sj3Rng(s) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
// merge non-indexed geometries (position, normal, color) into one
function sj3Merge(list) {
  let n = 0; const gs = list.map(g => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.color) C.set(g.attributes.color.array, o * 3); else C.fill(1, o * 3, (o + c) * 3); o += c; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); return G;
}
function sj3Paint(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(i, g) : c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
// knurled / ribbed side: push each vertex out by a triangle wave of its angle
function sj3Knurl(g, ribs, depth) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue; const a = Math.atan2(z, x), f = ((a / (Math.PI * 2) * ribs) % 1 + 1) % 1, k = (r - depth * (Math.abs(f * 2 - 1))) / r; p.setXYZ(i, x * k, p.getY(i), z * k); } g.computeVertexNormals(); return g; }
function sj3LeafLogo(x, cx, cy, s, col) {
  x.save(); x.translate(cx, cy); x.fillStyle = col;
  for (let i = -3; i <= 3; i++) { const L = s * (1 - Math.abs(i) * 0.19); x.save(); x.rotate(i * 0.43); x.beginPath(); x.moveTo(0, 0);
    for (let k = 0; k <= 10; k++) { const t = k / 10, w = Math.sin(t * Math.PI) * L * 0.17 * (1 + (k % 2) * 0.25); x.lineTo(w, -t * L); }
    for (let k = 10; k >= 0; k--) { const t = k / 10, w = Math.sin(t * Math.PI) * L * 0.17 * (1 + (k % 2) * 0.25); x.lineTo(-w, -t * L); } x.fill(); x.restore(); }
  x.fillRect(-s * 0.03, 0, s * 0.06, s * 0.3); x.restore();
}
function sj3Noise(x, w, h, n, a) { const R = sj3Rng(99); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${a * R()})`; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }
function sj3Holo(x, cx, cy, r) { let g; if (x.createConicGradient) { g = x.createConicGradient(0.6, cx, cy); ['#ff9ad5', '#ffe08a', '#9dffb0', '#8ad8ff', '#c79aff', '#ff9ad5'].forEach((c, i, A) => g.addColorStop(i / (A.length - 1), c)); } else { g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); ['#ff9ad5', '#ffe08a', '#9dffb0', '#8ad8ff', '#c79aff'].forEach((c, i, A) => g.addColorStop(i / (A.length - 1), c)); } return g; }

/* ----------------------------------------------------------------- the stage */
function sj3Build() {
  if (SJ3.scene) return true;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0x000000, 0);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(37, 560 / 700, 0.1, 100);
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x1a2232 })));
  for (const [x, y, z, w, h, c] of [[-6, 4, 5, 6, 8, 0xffffff], [7, 3, 2, 4, 10, 0xcfe2ff], [0, 9, -4, 12, 2, 0xffffff], [-3, 1, -8, 3, 6, 0xffe6c8], [0, -6, 0, 20, 20, 0x2a3424]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  const pm = new THREE.PMREMGenerator(r); S.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
  S.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a2414, 0.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 6, 5); S.add(key);
  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.35); fill.position.set(-4, 2, 4); S.add(fill);
  const rim = new THREE.DirectionalLight(0x5dff7a, 1.8); rim.position.set(-5, 3, -4); S.add(rim);
  const inner = new THREE.PointLight(0x5dff7a, 0.6, 4, 2); inner.position.set(0, 1.0, 0); S.add(inner);
  const glowTex = sj3Canvas(256, 256, x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  // pedestal: dark brushed metal disc with a bevel and a lit edge
  const brush = sj3Canvas(512, 512, (x, w) => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},.08)`; x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.1)`; x.beginPath(); x.arc(256, 256, Math.random() * 256, 0, 7); x.stroke(); } }, true);
  const pedM = new THREE.MeshPhysicalMaterial({ color: 0x141a24, metalness: 0.85, roughness: 0.4, roughnessMap: brush, clearcoat: 0.3, envMapIntensity: 0.7 });
  const ped = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.32], [1.72, -0.32], [1.78, -0.27], [1.78, -0.08], [1.72, -0.02], [1.66, 0], [0, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 128), pedM); S.add(ped);
  const pedTop = new THREE.Mesh(new THREE.CircleGeometry(1.66, 96), pedM); pedTop.rotation.x = -Math.PI / 2; pedTop.position.y = 0.001; S.add(pedTop);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.785, 0.022, 8, 160), new THREE.MeshBasicMaterial({ color: 0x5dff7a, toneMapped: false })); edge.rotation.x = Math.PI / 2; edge.position.y = -0.17; S.add(edge);
  const edge2 = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.008, 6, 160), new THREE.MeshBasicMaterial({ color: 0x5dff7a, transparent: true, opacity: 0.5, toneMapped: false })); edge2.rotation.x = Math.PI / 2; edge2.position.y = 0.004; S.add(edge2);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x5dff7a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006; S.add(ring);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: 0.7, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.008; S.add(shadow);
  // beam, sparks, smoke, dust
  const beamTex = sj3Canvas(64, 256, x => { const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.06, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.3)'); g.addColorStop(0.85, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.85, 6, 48, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0x5dff7a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.geometry.translate(0, 3, 0); beam.scale.y = 0.01; S.add(beam);
  const NS = 300, sp = new Float32Array(NS * 3), spV = new Float32Array(NS * 3), spL = new Float32Array(NS), spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ size: 0.07, map: glowTex, color: 0x5dff7a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; S.add(sparks);
  for (let i = 0; i < NS; i++) sp[i * 3 + 1] = -99;
  const smokeTex = sj3Canvas(128, 128, x => { const R = sj3Rng(5); for (let i = 0; i < 14; i++) { const cx = 64 + (R() - 0.5) * 40, cy = 64 + (R() - 0.5) * 40, rr = 18 + R() * 26, g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
  const smoke = []; for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xd8f0d8, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; S.add(s); smoke.push({ s, v: new THREE.Vector3(), life: 0, max: 1, spin: 0 }); }
  const ND = 140, dp = new Float32Array(ND * 3), dR = sj3Rng(31); for (let i = 0; i < ND; i++) dp.set([(dR() - 0.5) * 6, dR() * 4.5, (dR() - 0.5) * 4], i * 3);
  const dG = new THREE.BufferGeometry(); dG.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dG, new THREE.PointsMaterial({ size: 0.025, map: glowTex, color: 0xfff2d8, transparent: true, opacity: 0.45, depthWrite: false })); dust.frustumCulled = false; S.add(dust);
  Object.assign(SJ3, { r, scene: S, cam, inner, rim, ring, edge, edge2, beam, sparks, sp, spV, spL, smoke, dust, key, glowTex });
  SJ3.models.jar = sj3Jar(); SJ3.models.grinder = sj3Grinder(); SJ3.models.tube = sj3Tube(); SJ3.models.case = sj3Case();
  for (const k in SJ3.models) { const M = SJ3.models[k]; M.g.visible = false; S.add(M.g); }
  sj3Use('jar'); return true;
}
function sj3Use(id) { const J = SJ3; for (const k in J.models) J.models[k].g.visible = k === id; J.m = J.models[id] || J.models.jar; const M = J.m; J.beam.position.y = M.mouth; J.beam.scale.x = J.beam.scale.z = M.beamW; J.inner.position.y = M.innerY || M.mouth * 0.55; }

/* ----------------------------------------------------------------- THE JAR */
function sj3Jar() {
  const g = new THREE.Group(), R = sj3Rng(7);
  // glass: outer wall with a rolled lip, thick base, neck thread; smudges in the roughness
  const smudge = sj3Canvas(512, 512, (x, w) => { x.fillStyle = '#0d0d0d'; x.fillRect(0, 0, w, w); const Q = sj3Rng(17);
    for (let f = 0; f < 7; f++) { const cx = Q() * w, cy = Q() * w, rx = 14 + Q() * 16; x.save(); x.translate(cx, cy); x.rotate(Q() * 3); x.scale(1, 1.35); x.strokeStyle = 'rgba(120,120,120,.55)'; x.lineWidth = 1.4; for (let k = 2; k < rx; k += 2.6) { x.beginPath(); x.ellipse(0, 0, k, k * 0.86, 0, 0.2, 6.0); x.stroke(); } x.restore(); }
    for (let i = 0; i < 40; i++) { const gg = x.createRadialGradient(Q() * w, Q() * w, 0, Q() * w, Q() * w, 30); gg.addColorStop(0, 'rgba(70,70,70,.35)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(0, 0, w, w); } }, true);
  smudge.wrapS = smudge.wrapT = THREE.RepeatWrapping; smudge.repeat.set(3, 1);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 1, roughnessMap: smudge, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.0, side: THREE.DoubleSide, depthWrite: false });
  const prof = [[0, 0.004], [0.8, 0.004], [0.94, 0.03], [1.0, 0.12], [1.02, 0.25], [1.02, 1.76], [1.0, 1.84], [0.955, 1.89], [0.95, 2.04]].map(([a, b]) => new THREE.Vector2(a, b));
  const gl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glass); gl.renderOrder = 3; g.add(gl);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.022, 10, 96), glass); lip.rotation.x = Math.PI / 2; lip.position.y = 2.045; lip.renderOrder = 3; g.add(lip);
  const baseM = new THREE.MeshPhysicalMaterial({ color: 0xcfeede, roughness: 0.08, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.2 });
  const base = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.17], [0.78, 0.15], [0.92, 0.12], [0.98, 0.04], [0.94, 0.01], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 96), baseM); g.add(base);
  const hel = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * Math.PI * 2 * 2.2; hel.push(new THREE.Vector3(Math.cos(t) * 0.958, 1.91 + t / (Math.PI * 2) * 0.045, Math.sin(t) * 0.958)); }
  const thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hel), 240, 0.017, 6, false), glass); thread.renderOrder = 3; g.add(thread);
  // buds: one merged mesh of lumpy bodies, sugar leaves and orange hairs; frost points on top
  const parts = [], frost = [], placed = [];
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.055, 0.07, 0, 0.17); leafShape.quadraticCurveTo(-0.055, 0.07, 0, 0);
  const tmpM = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  for (let tries = 0; tries < 400 && placed.length < 62; tries++) {
    const rad = 0.16 + R() * 0.13, a = R() * Math.PI * 2, d = Math.sqrt(R()) * (0.86 - rad), y = 0.18 + rad + R() * (1.62 - rad), c = new THREE.Vector3(Math.cos(a) * d, y, Math.sin(a) * d);
    if (placed.some(p => p.c.distanceTo(c) < (p.rad + rad) * 0.72)) continue; placed.push({ c, rad });
    const seed = placed.length * 1.7, body = new THREE.IcosahedronGeometry(rad, 3), p = body.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 23 / rad * 0.2 + seed) * Math.sin(v.y * 19 / rad * 0.2 + seed * 2) * Math.sin(v.z * 21 / rad * 0.2 + seed * 3), k = 1 + n * 0.2 + Math.sin(v.y * 40 + seed) * 0.05 + Math.sin(v.x * 55 + v.z * 47) * 0.04; v.multiplyScalar(k); v.y *= 1.3; p.setXYZ(i, v.x, v.y, v.z);
      const h = Math.abs(Math.sin(v.x * 61 + v.y * 47 + v.z * 53 + seed)), cav = Math.max(0, -n); col.set(h > 0.965 ? [0.7, 0.3, 0.06] : h > 0.88 ? [0.5, 0.56, 0.4] : [(0.05 + h * 0.06) * (1 - cav), (0.17 + h * 0.16) * (1 - cav * 0.8), 0.02 + h * 0.03], i * 3); }
    body.setAttribute('color', new THREE.BufferAttribute(col, 3)); body.computeVertexNormals();
    e.set(R() * 3, R() * 3, R() * 3); q.setFromEuler(e); tmpM.compose(c, q, sc); body.applyMatrix4(tmpM); parts.push(body);
    // frost: points on the bud
    const pa = body.attributes.position; for (let i = 0; i < 70; i++) { const j = (R() * pa.count) | 0; frost.push(pa.getX(j) + (R() - 0.5) * 0.02, pa.getY(j) + (R() - 0.5) * 0.02, pa.getZ(j) + (R() - 0.5) * 0.02); }
    // sugar leaves poking out
    for (let l = 0; l < 5; l++) { const lg = new THREE.ShapeGeometry(leafShape, 6), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const yy = lp.getY(i); lp.setZ(i, yy * yy * 2.2 - Math.abs(lp.getX(i)) * 0.6); } lg.computeVertexNormals();
      sj3Paint(lg, i => { const yy = lg.attributes.position.getY(i); return yy > 0.13 ? [0.55, 0.6, 0.48] : [0.04, 0.12 + yy * 0.5, 0.025]; });
      const dir = new THREE.Vector3(R() - 0.5, R() - 0.3, R() - 0.5).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); const s = rad * (2 + R() * 1.6); tmpM.compose(c.clone().addScaledVector(dir, rad * 0.75), q, new THREE.Vector3(s, s, s)); lg.applyMatrix4(tmpM); parts.push(lg); }
    // hairs
    for (let hh = 0; hh < 8; hh++) { const dir = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), b0 = c.clone().addScaledVector(dir, rad * 0.95), side = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.06);
      const cv = new THREE.CatmullRomCurve3([b0, b0.clone().addScaledVector(dir, 0.04).add(side), b0.clone().addScaledVector(dir, 0.07).addScaledVector(side, -0.6), b0.clone().addScaledVector(dir, 0.1).addScaledVector(side, 1.2)]);
      const tg = new THREE.TubeGeometry(cv, 6, 0.0045, 3, false); sj3Paint(tg, [0.85, 0.36, 0.06]); parts.push(tg); }
  }
  const buds = new THREE.Mesh(sj3Merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide })); g.add(buds);
  const fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(frost), 3));
  g.add(new THREE.Points(fG, new THREE.PointsMaterial({ size: 0.014, color: 0xf2f6e8, transparent: true, opacity: 0.8, depthWrite: false })));
  // label: printed paper
  const labTex = sj3Canvas(2048, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b1730'); gr.addColorStop(0.25, '#1b3156'); gr.addColorStop(0.5, '#0c1934'); gr.addColorStop(0.75, '#1b3156'); gr.addColorStop(1, '#0b1730'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    sj3Noise(x, w, h, 9000, 0.08); x.strokeStyle = 'rgba(156,196,255,.5)'; x.lineWidth = 3; x.strokeRect(14, 14, w - 28, h - 28); x.strokeStyle = 'rgba(156,196,255,.2)'; x.lineWidth = 1; x.strokeRect(26, 26, w - 52, h - 52);
    x.textAlign = 'center';
    // front
    const cx = w * 0.25; sj3LeafLogo(x, cx, h * 0.27, 86, 'rgba(93,255,122,.95)'); x.fillStyle = '#9cc4ff'; x.font = '800 44px Arial'; x.fillText('PREMIUM FLOWER', cx, h * 0.43);
    x.save(); x.translate(cx, h * 0.76); x.scale(1.18, 1); x.font = '900 170px Arial'; x.lineWidth = 6; x.strokeStyle = 'rgba(160,200,255,.65)'; x.strokeText('STASH', 0, 0); x.fillStyle = '#ffffff'; x.fillText('STASH', 0, 0); x.restore();
    x.fillStyle = 'rgba(200,220,255,.7)'; x.font = '700 22px Arial'; x.fillText('HAND TRIMMED  ·  SLOW CURED  ·  SMALL BATCH', cx, h * 0.89);
    // back: small print + barcode
    const bx = w * 0.75; x.fillStyle = '#ffffff'; x.font = '900 64px Arial'; x.fillText('STASH', bx, h * 0.24); x.fillStyle = 'rgba(200,220,255,.75)'; x.font = '700 22px Arial';
    ['NET WT 3.5 G  ·  1/8 OZ', 'BATCH 042  ·  PACKED 12 / 26', 'KEEP SEALED · STORE COOL & DARK', 'A STASH YARD PRODUCT'].forEach((s, i) => x.fillText(s, bx, h * 0.36 + i * 32));
    const Q = sj3Rng(3); let bxx = bx - 150; x.fillStyle = '#fff'; x.fillRect(bx - 170, h * 0.6, 340, 130); x.fillStyle = '#0b1730'; while (bxx < bx + 150) { const bw = 2 + (Q() * 4 | 0); if (Q() < 0.6) x.fillRect(bxx, h * 0.62, bw, 96); bxx += bw + 1; }
    x.font = '700 18px Arial'; x.fillText('4 20 0042 7 13', bx, h * 0.62 + 118); });
  const labM = new THREE.MeshPhysicalMaterial({ map: labTex, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.032, 1.032, 0.98, 128, 1, true), labM); label.position.y = 0.97; label.rotation.y = -Math.PI / 2; label.renderOrder = 2; g.add(label);
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.98), new THREE.MeshStandardMaterial({ color: 0x0e1c38, roughness: 0.6 })); seam.position.set(-1.036, 0.97, 0); seam.rotation.y = -Math.PI / 2; g.add(seam);
  // holo seal
  const sealTex = sj3Canvas(256, 256, x => { x.fillStyle = sj3Holo(x, 128, 128, 128); x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 60; i++) { x.save(); x.translate(128, 128); x.rotate(i / 60 * 6.283); x.fillRect(0, -1, 126, 2); x.restore(); }
    x.strokeStyle = 'rgba(14,29,56,.7)'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke(); x.fillStyle = '#0e1d38'; x.textAlign = 'center'; x.font = '800 26px Arial'; x.fillText('STASH PACK', 128, 92); x.font = '900 54px Arial'; x.fillText('1 PULL', 128, 150); x.font = '800 22px Arial'; x.fillText('ANY ITEM', 128, 186); });
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.34, 64), new THREE.MeshPhysicalMaterial({ map: sealTex, roughness: 0.22, metalness: 0.55, clearcoat: 1, envMapIntensity: 1.4 })); const sa = 0.95; seal.position.set(Math.sin(sa) * 1.045, 1.28, Math.cos(sa) * 1.045); seal.rotation.y = sa; seal.rotation.z = -0.14; g.add(seal);
  // lid: knurled side, embossed top, bevel, foam liner, inner thread
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0x0a1735, roughness: 0.42, metalness: 0.08, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.4, side: THREE.DoubleSide });
  const embTex = sj3Canvas(512, 512, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); x.strokeStyle = '#3a3a3a'; x.lineWidth = 10; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke(); x.strokeStyle = '#c8c8c8'; x.lineWidth = 4; x.beginPath(); x.arc(256, 256, 226, 0, 7); x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#e8e8e8'; x.font = '900 96px Arial'; x.fillText('S T A S H', 256, 290); sj3LeafLogo(x, 256, 170, 52, '#e0e0e0'); x.font = '800 22px Arial'; x.fillText('PUSH  ·  TURN  ·  LIFT', 256, 360); }, true);
  const topTex = sj3Canvas(512, 512, (x, w) => { const gr = x.createRadialGradient(200, 180, 20, 256, 256, 256); gr.addColorStop(0, '#24406c'); gr.addColorStop(1, '#0e1c38'); x.fillStyle = gr; x.fillRect(0, 0, w, w); x.textAlign = 'center'; x.fillStyle = 'rgba(150,185,235,.55)'; x.font = '900 96px Arial'; x.fillText('S T A S H', 256, 290); sj3LeafLogo(x, 256, 170, 52, 'rgba(93,255,122,.65)'); x.font = '800 22px Arial'; x.fillText('PUSH  ·  TURN  ·  LIFT', 256, 360); });
  const lid = new THREE.Group(); lid.position.y = 1.9; g.add(lid);
  const ls = new THREE.Mesh(sj3Knurl(new THREE.CylinderGeometry(1.075, 1.075, 0.44, 480, 2, true), 120, 0.018), lidMat); ls.position.y = 0.25; lid.add(ls);
  const lt = new THREE.Mesh(new THREE.CircleGeometry(1.03, 96), new THREE.MeshPhysicalMaterial({ map: topTex, bumpMap: embTex, bumpScale: 0.025, roughness: 0.4, clearcoat: 0.4, envMapIntensity: 0.4 })); lt.rotation.x = -Math.PI / 2; lt.position.y = 0.52; lid.add(lt);
  const bev = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.045, 12, 128), lidMat); bev.rotation.x = Math.PI / 2; bev.position.y = 0.47; lid.add(bev);
  const lb = new THREE.Mesh(new THREE.TorusGeometry(1.065, 0.03, 8, 128), lidMat); lb.rotation.x = Math.PI / 2; lb.position.y = 0.03; lid.add(lb);
  const liner = new THREE.Mesh(new THREE.CircleGeometry(1.03, 64), new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 1 })); liner.rotation.x = Math.PI / 2; liner.position.y = 0.4; lid.add(liner);
  // SEALED strip across the lid seam: the top half goes with the lid, the bottom half stays (it tears)
  const stripTex = sj3Canvas(64, 256, (x, w, h) => { x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#c82828'; x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.font = '900 30px Arial'; x.fillText('SEALED', 0, 11); x.restore(); x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < w; i += 6) x.fillRect(i, h * 0.5 - 1, 3, 2); });
  const strip = (y0, y1, rr, v0, v1, par) => { const gg = new THREE.CylinderGeometry(rr, rr, y1 - y0, 6, 1, true, 0.32, 0.16), uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0)); const m = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.8, side: THREE.DoubleSide })); m.position.y = (y0 + y1) / 2; par.add(m); return m; };
  strip(1.55, 1.9, 1.03, 0, 0.5, g); strip(0.0, 0.42, 1.08, 0.5, 1, lid).position.y = 0.21;
  return { id: 'jar', g, lid, lidY: 1.9, mouth: 2.05, beamW: 1, look: 1.25, dist: 8.6, camY: 1.7, turns: 2, rise: 0.32, fly: new THREE.Vector3(2.6, 7.5, -2.2) };
}

/* ----------------------------------------------------------------- THE GRINDER */
function sj3Grinder() {
  const g = new THREE.Group(), S = 1.35, R = sj3Rng(11);
  const knurl = sj3Canvas(256, 256, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); x.lineWidth = 5; for (let i = -w; i < w * 2; i += 16) { x.strokeStyle = '#d0d0d0'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + w, w); x.stroke(); x.strokeStyle = '#303030'; x.beginPath(); x.moveTo(i + w, 0); x.lineTo(i, w); x.stroke(); } }, true);
  knurl.wrapS = knurl.wrapT = THREE.RepeatWrapping; knurl.repeat.set(40, 3);
  const anod = new THREE.MeshPhysicalMaterial({ color: 0x6a2ad0, metalness: 0.92, roughness: 0.3, clearcoat: 0.25, clearcoatRoughness: 0.2, envMapIntensity: 1.1 });
  const anodK = anod.clone(); anodK.bumpMap = knurl; anodK.bumpScale = 0.015; anodK.roughness = 0.42;
  const inside = new THREE.MeshPhysicalMaterial({ color: 0x9a9aa6, metalness: 1, roughness: 0.35, envMapIntensity: 1.0 });
  const piece = (y0, y1, rr, par, knurled) => { const p = [[rr - 0.06, y0], [rr - 0.02, y0], [rr, y0 + 0.03], [rr, y1 - 0.03], [rr - 0.02, y1], [rr - 0.06, y1]].map(([a, b]) => new THREE.Vector2(a, b)); const m = new THREE.Mesh(new THREE.LatheGeometry(p, 128), knurled ? anodK : anod); par.add(m);
    if (knurled) { const band = new THREE.Mesh(sj3Knurl(new THREE.CylinderGeometry(rr + 0.012, rr + 0.012, (y1 - y0) * 0.45, 360, 1, true), 90, 0.016), anodK); band.position.y = (y0 + y1) / 2; par.add(band); } return m; };
  const body = new THREE.Group(); body.scale.setScalar(S); g.add(body);
  piece(0, 0.42, 1.0, body, true); const bot = new THREE.Mesh(new THREE.CircleGeometry(0.98, 96), anod); bot.rotation.x = Math.PI / 2; bot.position.y = 0.002; body.add(bot);
  const scr = new THREE.Mesh(new THREE.TorusGeometry(0.985, 0.012, 6, 128), inside); scr.rotation.x = Math.PI / 2; scr.position.y = 0.43; body.add(scr);
  piece(0.44, 0.78, 1.0, body, false); const sep = new THREE.Mesh(new THREE.TorusGeometry(0.975, 0.01, 6, 128), new THREE.MeshBasicMaterial({ color: 0x050308 })); sep.rotation.x = Math.PI / 2; sep.position.y = 0.785; body.add(sep);
  piece(0.79, 1.08, 1.0, body, true);
  // chamber floor with diamond teeth, ground flower and the magnet
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.95, 96), inside); floor.rotation.x = -Math.PI / 2; floor.position.y = 1.02; body.add(floor);
  const wallIn = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 96, 1, true), inside); wallIn.material = inside.clone(); wallIn.material.side = THREE.BackSide; wallIn.position.y = 1.055; body.add(wallIn);
  const teethParts = [], tooth = r0 => { const c = new THREE.ConeGeometry(0.05, 0.11, 4); c.translate(0, 0.055, 0); return c; };
  for (const [rr, n] of [[0.28, 8], [0.5, 14], [0.72, 20]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rr, t = tooth(); const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, 1.02, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 4, 0)), new THREE.Vector3(1, 1, 1)); t.applyMatrix4(m); teethParts.push(sj3Paint(t, [1, 1, 1])); }
  const teeth = new THREE.Mesh(sj3Merge(teethParts), inside); body.add(teeth);
  const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 32), new THREE.MeshPhysicalMaterial({ color: 0xd8d8e0, metalness: 1, roughness: 0.15 })); mag.position.y = 1.03; body.add(mag);
  const herb = []; for (let i = 0; i < 260; i++) { const a = R() * Math.PI * 2, d = 0.12 + Math.sqrt(R()) * 0.8, s = 0.012 + R() * 0.025, t = new THREE.TetrahedronGeometry(s); t.translate(Math.cos(a) * d, 1.03 + R() * 0.04, Math.sin(a) * d); t.rotateY(R()); const h = R(); herb.push(sj3Paint(t, h > 0.92 ? [0.7, 0.32, 0.06] : h > 0.8 ? [0.55, 0.6, 0.45] : [0.06 + h * 0.06, 0.2 + h * 0.15, 0.03])); }
  body.add(new THREE.Mesh(sj3Merge(herb), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  // sticker on the side
  const stTex = sj3Canvas(512, 160, (x, w, h) => { x.fillStyle = sj3Holo(x, w / 2, h / 2, w / 2); x.fillRect(0, 0, w, h); x.fillStyle = '#16072e'; x.fillRect(8, 8, w - 16, h - 16); x.textAlign = 'center'; x.fillStyle = '#e8d8ff'; x.font = '900 54px Arial'; x.fillText('GRINDER PACK', w / 2, 72); x.fillStyle = '#5ea8ff'; x.font = '800 34px Arial'; x.fillText('RARE  OR  BETTER', w / 2, 122); });
  const st = new THREE.Mesh(new THREE.CylinderGeometry(1.004, 1.004, 0.22, 48, 1, true, -0.55, 1.1), new THREE.MeshPhysicalMaterial({ map: stTex, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); st.position.y = 0.61; body.add(st);
  // lid (scaled with the body): etched top, teeth underneath, magnet
  const lid = new THREE.Group(); lid.position.y = 1.09; body.add(lid);
  piece(0, 0.3, 1.0, lid, true);
  const top = sj3Canvas(1024, 1024, (x, w) => { x.fillStyle = '#5a20b8'; x.fillRect(0, 0, w, w); for (let rr = 4; rr < 512; rr += 3) { x.strokeStyle = `rgba(${rr % 2 ? '255,255,255' : '0,0,0'},${0.04 + Math.random() * 0.05})`; x.beginPath(); x.arc(512, 512, rr, 0, 7); x.stroke(); }
    x.strokeStyle = 'rgba(240,225,255,.9)'; x.lineWidth = 5; x.beginPath(); x.arc(512, 512, 440, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(512, 512, 455, 0, 7); x.stroke();
    x.fillStyle = 'rgba(240,225,255,.92)'; x.font = '800 40px Arial'; x.textAlign = 'center'; const T = '· STASH GRINDER · 4 PIECE · DIAMOND TEETH · RARE OR BETTER '; for (let i = 0; i < T.length; i++) { x.save(); x.translate(512, 512); x.rotate(i / T.length * Math.PI * 2); x.fillText(T[i], 0, -390); x.restore(); }
    sj3LeafLogo(x, 512, 560, 190, 'rgba(240,225,255,.92)'); x.font = '900 92px Arial'; x.fillText('STASH', 512, 690); });
  const lidTop = new THREE.Mesh(new THREE.CircleGeometry(0.95, 128), new THREE.MeshPhysicalMaterial({ map: top, metalness: 0.9, roughness: 0.28, clearcoat: 0.3, envMapIntensity: 1.1 })); lidTop.rotation.x = -Math.PI / 2; lidTop.position.y = 0.3; lid.add(lidTop);
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.95, 96), inside); under.rotation.x = Math.PI / 2; under.position.y = 0.02; lid.add(under);
  const ut = []; for (const [rr, n] of [[0.39, 11], [0.61, 17]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, t = tooth(); t.rotateX(Math.PI); t.applyMatrix4(new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, 0.02, Math.sin(a) * rr)); ut.push(sj3Paint(t, [1, 1, 1])); }
  lid.add(new THREE.Mesh(sj3Merge(ut), inside)); const mag2 = mag.clone(); mag2.position.y = 0.01; lid.add(mag2);
  return { id: 'grinder', g, lid, lidY: 1.09, mouth: 1.08 * S, beamW: 1.1, look: 1.0, dist: 7.6, camY: 3.0, turns: 1.5, rise: 0.12, fly: new THREE.Vector3(2.2, 6.0, -1.8) };
}

/* ----------------------------------------------------------------- THE KING TUBE */
function sj3Tube() {
  const g = new THREE.Group(), H = 2.6, RR = 0.42;
  // the tube: printed black wrap with a window cut out (alpha), seen from the front
  const tex = sj3Canvas(1024, 1024, (x, w, h) => { x.fillStyle = '#101012'; x.fillRect(0, 0, w, h); sj3Noise(x, w, h, 14000, 0.06);
    x.fillStyle = '#ff7a1a'; x.fillRect(0, h * 0.06, w, 18); x.fillRect(0, h * 0.94 - 18, w, 18);
    x.save(); x.translate(w * 0.2, h * 0.5); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = '900 150px Arial'; x.fillText('KING', 0, -10); x.fillStyle = '#ff7a1a'; x.font = '900 70px Arial'; x.fillText('SIZE', 0, 66); x.restore();
    x.save(); x.translate(w * 0.8, h * 0.5); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = '900 120px Arial'; x.fillText('STASH', 0, 0); x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '700 32px Arial'; x.fillText('EPIC OR BETTER · 1 PULL', 0, 52); x.restore();
    sj3LeafLogo(x, w * 0.36, h * 0.2, 44, '#ff7a1a'); sj3LeafLogo(x, w * 0.64, h * 0.2, 44, '#ff7a1a');
    x.clearRect(w * 0.44, h * 0.16, w * 0.12, h * 0.7); x.strokeStyle = '#ff7a1a'; x.lineWidth = 6; x.strokeRect(w * 0.44 - 3, h * 0.16 - 3, w * 0.12 + 6, h * 0.7 + 6); });
  const tubeM = new THREE.MeshPhysicalMaterial({ map: tex, alphaTest: 0.5, transparent: false, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, H - 0.1, 96, 1, true), tubeM); tube.position.y = (H - 0.1) / 2 + 0.06; tube.rotation.y = Math.PI; g.add(tube);
  const win = new THREE.Mesh(new THREE.CylinderGeometry(RR + 0.002, RR + 0.002, (H - 0.1) * 0.7, 32, 1, true, Math.PI * 2 * 0.44 + Math.PI, Math.PI * 2 * 0.12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false })); win.position.y = tube.position.y; win.rotation.y = Math.PI; win.renderOrder = 3; g.add(win);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(RR - 0.01, RR - 0.01, H - 0.1, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.9, side: THREE.BackSide })); inner.position.y = tube.position.y; g.add(inner);
  const bottom = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [RR - 0.03, 0], [RR + 0.01, 0.03], [RR + 0.012, 0.09], [RR, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)), 64), new THREE.MeshPhysicalMaterial({ color: 0x18181c, roughness: 0.4, clearcoat: 0.5 })); g.add(bottom);
  const band = new THREE.Mesh(sj3Knurl(new THREE.CylinderGeometry(RR + 0.018, RR + 0.018, 0.08, 128, 1, true), 48, 0.006), new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.7 })); band.position.y = H - 0.1; g.add(band);
  // the pre-roll inside
  const paper = sj3Canvas(256, 512, (x, w, h) => { x.fillStyle = '#efe8d6'; x.fillRect(0, 0, w, h); sj3Noise(x, w, h, 5000, 0.07); x.strokeStyle = 'rgba(150,130,100,.25)'; for (let i = 0; i < h; i += 7) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i + 3); x.stroke(); } x.fillStyle = 'rgba(120,150,80,.12)'; for (let i = 0; i < 70; i++) x.fillRect(Math.random() * w, Math.random() * h, 3, 3); });
  const roll = new THREE.Group(); g.add(roll);
  const cone = new THREE.Mesh(new THREE.LatheGeometry([[0.0, 0.62], [0.13, 0.62], [0.2, 2.25], [0.17, 2.36], [0.09, 2.44], [0.03, 2.52], [0.0, 2.56]].map(([a, b]) => new THREE.Vector2(a, b)), 48), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.92 })); roll.add(cone);
  const crutch = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9, side: THREE.DoubleSide })); crutch.position.y = 0.37; roll.add(crutch);
  const spiral = sj3Canvas(128, 128, x => { x.fillStyle = '#d8c8a0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#8a7a58'; x.lineWidth = 3; x.beginPath(); for (let t = 0; t < 18; t += 0.1) x.lineTo(64 + Math.cos(t) * t * 3.4, 64 + Math.sin(t) * t * 3.4); x.stroke(); });
  const cend = new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshStandardMaterial({ map: spiral, roughness: 0.9 })); cend.rotation.x = Math.PI / 2; cend.position.y = 0.12; roll.add(cend);
  // cap: orange push-and-turn cap with ribs and an embossed top
  const capTex = sj3Canvas(256, 256, x => { x.fillStyle = '#c8500e'; x.fillRect(0, 0, 256, 256); x.textAlign = 'center'; x.fillStyle = 'rgba(80,30,0,.55)'; x.font = '800 22px Arial'; const T = 'PUSH DOWN & TURN · PUSH DOWN & TURN · '; for (let i = 0; i < T.length; i++) { x.save(); x.translate(128, 128); x.rotate(i / T.length * Math.PI * 2); x.fillText(T[i], 0, -96); x.restore(); } x.strokeStyle = 'rgba(80,30,0,.5)'; x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 60, 0.3, 4.6); x.stroke(); x.font = '900 40px Arial'; x.fillText('K', 128, 142); });
  const capM = new THREE.MeshPhysicalMaterial({ color: 0xb8440a, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.25, envMapIntensity: 0.45, side: THREE.DoubleSide });
  const lid = new THREE.Group(); lid.position.y = H; g.add(lid);
  const cs = new THREE.Mesh(sj3Knurl(new THREE.CylinderGeometry(RR + 0.05, RR + 0.05, 0.42, 192, 1, true), 36, 0.014), capM); cs.position.y = 0.17; lid.add(cs);
  const ct = new THREE.Mesh(new THREE.CircleGeometry(RR + 0.02, 64), new THREE.MeshPhysicalMaterial({ map: capTex, roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.45 })); ct.rotation.x = -Math.PI / 2; ct.position.y = 0.4; lid.add(ct);
  const cb = new THREE.Mesh(new THREE.TorusGeometry(RR + 0.035, 0.03, 10, 64), capM); cb.rotation.x = Math.PI / 2; cb.position.y = 0.37; lid.add(cb);
  return { id: 'tube', g, lid, roll, lidY: H, mouth: H, beamW: 0.42, look: 1.45, dist: 8.2, camY: 2.1, turns: 0.5, rise: 0.3, fly: new THREE.Vector3(1.8, 8.5, -1.5), push: true };
}

/* ----------------------------------------------------------------- animation */
function sj3Col(rar) { return new THREE.Color(RAR[rar] ? RAR[rar].col : '#5dff7a'); }
function sj3SetCol(c) { const J = SJ3; J.rim.color.copy(c); J.inner.color.copy(c); J.ring.material.color.copy(c); J.beam.material.color.copy(c); J.sparks.material.color.copy(c); J.edge.material.color.copy(c); J.edge2.material.color.copy(c); }
function sj3Reset(id, col) {
  const J = SJ3; sj3Use(id || 'jar'); const M = J.m; M.g.position.set(0, 0, 0); M.g.rotation.set(0, -0.35, 0); M.lid.position.set(0, M.lidY, 0); M.lid.rotation.set(0, 0, 0); M.lid.visible = true; if (M.roll) M.roll.position.y = 0; if (M.reset) M.reset(); J.onDone = null; J.ov = null;
  J.inner.intensity = 0.6; J.ring.material.opacity = 0.5; J.beam.scale.y = 0.01; J.beam.material.opacity = 0; J.rim.intensity = 1.8;
  for (let i = 0; i < J.spL.length; i++) { J.spL[i] = 0; J.sp[i * 3 + 1] = -99; } J.sparks.geometry.attributes.position.needsUpdate = true;
  for (const s of J.smoke) { s.life = 0; s.s.visible = false; } sj3SetCol(new THREE.Color(col || '#5dff7a')); J.state = 'idle'; J.t = 0; J.shake = 0; J.camK = 0; J.lv = null; J.camV = null;
}
function sj3Spark(x, y, z, vx, vy, vz, life) { const J = SJ3; for (let i = 0; i < J.spL.length; i++) if (J.spL[i] <= 0) { J.sp.set([x, y, z], i * 3); J.spV.set([vx, vy, vz], i * 3); J.spL[i] = life; return; } }
function sj3Smoke(n, k) { const J = SJ3, my = J.m.mouth, w = J.m.beamW; for (const s of J.smoke) { if (n <= 0) break; if (s.life > 0) continue; n--; const a = Math.random() * 6.28; s.s.position.set(Math.cos(a) * 0.4 * w, my + 0.05, Math.sin(a) * 0.4 * w); s.v.set(Math.cos(a) * (0.4 + Math.random() * 0.8) * k, 1.2 + Math.random() * 1.6, Math.sin(a) * (0.4 + Math.random() * 0.8) * k); s.max = s.life = 1.6 + Math.random() * 1.2; s.spin = (Math.random() - 0.5) * 2; s.s.visible = true; s.s.material.rotation = Math.random() * 6; } }
function sj3Frame(dt) {
  const J = SJ3, M = J.m, G = M.g, L = M.lid; J.t += dt; const t = J.t, my = M.mouth, w = M.beamW;
  if (M.own && M.own(dt, t)) {} else if (J.state === 'idle') { G.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.35; G.position.y = Math.sin(t * 1.4) * 0.04 + 0.04; J.inner.intensity = 0.6 + Math.sin(t * 2) * 0.15; if (Math.random() < dt * 6) sj3Spark((Math.random() - 0.5) * 2.4, 0.1, (Math.random() - 0.5) * 2.4, 0, 0.5 + Math.random() * 0.5, 0, 2); }
  else if (J.state === 'charge') { const k = J.lv / 3, a = 0.025 + 0.05 * k + 0.04 * J.beat; G.position.set((Math.random() - 0.5) * a, Math.abs(Math.sin(t * 40)) * a * 0.8, (Math.random() - 0.5) * a); G.rotation.z = (Math.random() - 0.5) * a * 0.8; G.rotation.y += dt * (0.6 + k * 2.5);
    if (M.hinge) { L.rotation.x = -Math.abs(Math.sin(t * 30)) * 0.015 * (1 + k); if (M.latch) M.latch(Math.abs(Math.sin(t * 24)) * 0.06 * k); } else { L.rotation.y = Math.sin(t * 50) * 0.05 * (1 + k); L.position.y = M.lidY + Math.abs(Math.sin(t * 30)) * 0.03 * (1 + k); } J.beat = Math.max(0, J.beat - dt * 3); J.inner.intensity += ((1.2 + J.lv * 1.1 + J.beat * 4) - J.inner.intensity) * Math.min(1, dt * 10);
    J.ring.material.opacity = 0.5 + J.lv * 0.12 + J.beat * 0.4; J.camK = Math.min(1, J.camK + dt * 0.25); if (Math.random() < dt * (20 + J.lv * 25)) { const ang = Math.random() * 6.28, rr = 1.3 + Math.random() * 0.4; sj3Spark(Math.cos(ang) * rr, 0.2 + Math.random() * 1.5, Math.sin(ang) * rr, -Math.cos(ang) * 0.3, 1 + Math.random() * 1.5, -Math.sin(ang) * 0.3, 1 + Math.random() * 0.6); } }
  else if (J.state === 'unscrew') { const u = Math.min(1, (t - J.t0) / 1.0), e = u * u * (3 - 2 * u);
    if (M.hinge) M.unscrew(u);
    else if (M.push) { const pd = u < 0.2 ? -u / 0.2 * 0.05 : u < 0.6 ? -0.05 : -0.05 + (u - 0.6) / 0.4 * (M.rise + 0.05); L.position.y = M.lidY + pd; L.rotation.y = -Math.min(1, Math.max(0, (u - 0.15) / 0.45)) * Math.PI * M.turns; }
    else { L.rotation.y = -e * Math.PI * 2 * M.turns; L.position.y = M.lidY + e * M.rise; }
    G.position.set((Math.random() - 0.5) * 0.02, 0.04, (Math.random() - 0.5) * 0.02); G.rotation.z *= 0.8;
    J.inner.intensity += (6 - J.inner.intensity) * dt * 2; if (Math.random() < dt * 40) sj3Spark((Math.random() - 0.5) * 1.6 * w, my + 0.1, (Math.random() - 0.5) * 1.6 * w, (Math.random() - 0.5) * 0.5, 1 + Math.random(), (Math.random() - 0.5) * 0.5, 0.6); if (u >= 1) sj3Pop(); }
  else if (J.state === 'pop') { const u = t - J.t0; if (M.hinge) M.popAnim(u); else { J.lv2 = J.lv2 || M.fly.clone(); const sc = M.id === 'grinder' ? 1 / 1.35 : 1; L.position.addScaledVector(J.lv2, dt * sc); J.lv2.y -= 14 * dt; L.rotation.x += dt * 9; L.rotation.z += dt * 5; if (L.position.y < -6) L.visible = false; }
    if (M.roll) M.roll.position.y = Math.min(1, u / 0.7) ** 0.5 * 0.95;
    J.beam.scale.y += (1 - J.beam.scale.y) * Math.min(1, dt * 6); J.beam.material.opacity = Math.max(0, 0.75 * Math.min(1, u * 4) * (1 - Math.max(0, u - 1.4) / 1.6)); J.beam.rotation.y += dt * 0.8;
    J.inner.intensity = Math.max(1.5, 14 * Math.exp(-u * 2.5)); J.ring.material.opacity = 0.6 + 0.8 * Math.exp(-u * 1.5); G.position.set(0, 0.04, 0); if (u < 0.6 && Math.random() < dt * 30) sj3Smoke(1, 1); J.shake = Math.max(0, J.shake - dt * 2.5); }
  const sp = J.sp, v = J.spV; for (let i = 0; i < J.spL.length; i++) { if (J.spL[i] <= 0) continue; J.spL[i] -= dt; v[i * 3 + 1] -= dt * (J.state === 'pop' ? 3 : 0.2); for (let a = 0; a < 3; a++) sp[i * 3 + a] += v[i * 3 + a] * dt; if (J.spL[i] <= 0) sp[i * 3 + 1] = -99; }
  J.sparks.geometry.attributes.position.needsUpdate = true; J.sparks.material.size = J.state === 'pop' ? 0.11 : 0.07;
  for (const s of J.smoke) { if (s.life <= 0) continue; s.life -= dt; const f = 1 - s.life / s.max; s.s.position.addScaledVector(s.v, dt); s.v.multiplyScalar(1 - dt * 0.9); s.s.scale.setScalar(0.6 + f * 3.2); s.s.material.opacity = Math.sin(Math.PI * Math.min(1, f * 1.4)) * 0.55; s.s.material.rotation += s.spin * dt; if (s.life <= 0) s.s.visible = false; }
  const dp = J.dust.geometry.attributes.position; for (let i = 0; i < dp.count; i++) { let y = dp.getY(i) + dt * 0.08; if (y > 4.5) y = 0; dp.setY(i, y); dp.setX(i, dp.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.03); } dp.needsUpdate = true;
  const ck = J.camK || 0, sh = J.shake || 0; const cv = J.camV || { y: 0, d: 0, l: 0 }; J.cam.position.set(Math.sin(t * 0.3) * 0.15 + (Math.random() - 0.5) * sh * 0.4, M.camY + cv.y - ck * 0.2 + (Math.random() - 0.5) * sh * 0.4, M.dist + cv.d - ck * 1.4); J.cam.lookAt(0, M.look + cv.l, 0); if (J.preRender) J.preRender(dt);
  J.r.render(J.scene, J.cam);
}
function sj3Blit(cv) { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(SJ3.r.domElement, 0, 0, cv.width, cv.height); }
function sj3Loop(cv) { cancelAnimationFrame(SJ3.raf); let last = performance.now(); const step = now => { if (!cv.isConnected) { SJ3.raf = 0; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; try { sj3Frame(dt); sj3Blit(cv); } catch (e) {} SJ3.raf = requestAnimationFrame(step); }; SJ3.raf = requestAnimationFrame(step); }
function sj3Pop() {
  const J = SJ3, M = J.m, c = sj3Col(J.rar); J.state = 'pop'; J.t0 = J.t; J.lv2 = null; J.shake = 1; sj3SetCol(c); sj3Smoke(14, 1.4);
  for (let i = 0; i < 180; i++) { const a = Math.random() * 6.28, s = 1.5 + Math.random() * 4.5, up = 3 + Math.random() * 6; sj3Spark(Math.cos(a) * 0.5 * M.beamW, M.mouth + 0.05, Math.sin(a) * 0.5 * M.beamW, Math.cos(a) * s, up, Math.sin(a) * s, 0.8 + Math.random() * 1.2); }
  const ov = $(J.ov || 'pkOv'); if (ov) { const f = document.createElement('div'); f.className = 'sj3-flash'; f.style.background = RAR[J.rar].col; ov.appendChild(f); setTimeout(() => f.remove(), 700); }
  try { (J.rar >= 2 ? sfx.streak : sfx.ui)(); } catch (e) {}
  setTimeout(() => { if (J.onDone) { const f = J.onDone; J.onDone = null; f(); return; } const ov = $('pkOv'); if (!ov) return; const r = ov.querySelector('.pko-res'); ov.classList.add('sj3-done'); if (r) r.classList.remove('hide'); focusFirst('#pkOv .pko-acts .btn'); }, 950);
}
// still pictures for the PACKS tab (one per container, rendered once)
function sj3Snap(id, col, key, pre) {
  id = id || 'jar'; const kk = key || id; if (SJ3.imgs[kk] !== undefined) return SJ3.imgs[kk]; SJ3.imgs[kk] = '';
  try { if (!sj3Build()) return ''; sj3Reset(id, col); const M = SJ3.m; if (pre) pre(M); const sw = M.hinge ? 460 : 360, sh = M.hinge ? 330 : 430; SJ3.r.setSize(sw, sh, false); SJ3.cam.aspect = sw / sh; SJ3.cam.fov = 30; SJ3.cam.updateProjectionMatrix(); SJ3.cam.position.set(0, M.camY, M.dist); SJ3.cam.lookAt(0, M.look, 0); M.g.position.y = 0.04; SJ3.r.render(SJ3.scene, SJ3.cam); SJ3.imgs[kk] = SJ3.r.domElement.toDataURL('image/png'); } catch (e) { SJ3.imgs[kk] = ''; }
  return SJ3.imgs[kk];
}
{ const _sjH = sjHtml; sjHtml = function (tag) { const u = sj3Snap('jar'); return u ? `<span class="sj3img"><img src="${u}" alt="">${tag ? `<span class="sj-tag">${tag}</span>` : ''}</span>` : _sjH.apply(this, arguments); }; }

/* ----------------------------------------------------------------- the two new packs */
function sjpRoll(P) { return stpPick(P.odds); }
function sjpOpen(id) {
  const P = SJP[id]; if (!P || PROG.dz < P.cost) return; const it = sjpRoll(P); if (!it) return; PROG.dz -= P.cost;
  const dup = PROG.owned[it.id] ? RAR[it.r].refund : 0; if (dup) PROG.dz += dup; else PROG.owned[it.id] = Date.now();
  PROG.boxes = (PROG.boxes | 0) + 1; PROG.drops.unshift({ id: it.id, gun: null, dup: !!dup, t: Date.now() }); PROG.drops = PROG.drops.slice(0, 8);
  saveProg(); pk3Reveal({ id: P.id, name: P.name, tcol: P.tcol, items: [], stash: true, model: P.model }, it, null, dup);
}
function sjpHtml() {
  return `<div class="sjp-row">${Object.values(SJP).map(P => { const u = sj3Snap(P.model, pkHex(P.tcol)), pool = BOX_POOL.filter(c => c.kind !== 'sticker' && P.odds[c.r]), own = pool.filter(c => PROG.owned[c.id]).length;
    return `<div class="sjp" style="--pc:${pkHex(P.tcol)}"><div class="sjp-pic">${u ? `<img src="${u}" alt="">` : ''}</div><div class="sjp-t"><small>${P.tag}</small><b>${P.name}</b><div class="stp-prem"><span>PREMIUM</span><span>NEVER A DUPLICATE</span></div><p>${P.line}</p>
<div class="stp-odds">${P.odds.map((o, r) => o ? `<span style="--rc:${RAR[r].col}"><b>${o}%</b>${RAR[r].name}</span>` : '').join('')}</div>
<div class="stp-b"><button class="sh-b" data-act="rw-sjp-${P.id}"${PROG.dz < P.cost ? ' disabled' : ''}>BUY · ${dzIcon()}${P.cost.toLocaleString()}</button><span class="sh-note">${own} / ${pool.length}</span></div></div></div>`; }).join('')}</div>`;
}
{ const _st = stpHtml; stpHtml = function () { let h = _st.apply(this, arguments); try { h += sjpHtml(); } catch (e) { reportError(e); } return h; }; }
{ const _la = lockerAct; lockerAct = function (act) { const m = /^rw-sjp-(\w+)$/.exec(act || ''); if (m) { sjpOpen(m[1]); return true; } return _la.apply(this, arguments); }; }

/* ----------------------------------------------------------------- the overlay */
{ const _sjR = pk3Reveal; pk3Reveal = function (p, it) { const r = _sjR.apply(this, arguments); try { if (p && p.stash && sj3Build()) { const ov = $('pkOv'), b = ov && ov.querySelector('.pko-pack.sjw'); if (b) {
  b.innerHTML = '<canvas class="sj3c" width="1120" height="1400"></canvas>'; ov.classList.add('sj3'); const mid = p.model || 'jar'; ov.dataset.model = mid; sj3Reset(mid); SJ3.rar = it.r;
  const tip = ov.querySelector('.pko-tip'); if (tip) tip.textContent = 'CLICK THE ' + ({ jar: 'JAR', grinder: 'GRINDER', tube: 'TUBE' })[mid] + ' TO OPEN IT';
  const cv = b.querySelector('canvas'); SJ3.r.setSize(560, 700, false); SJ3.cam.aspect = 560 / 700; SJ3.cam.fov = 37; SJ3.cam.updateProjectionMatrix(); sj3Loop(cv); } } } catch (e) { reportError(e); } return r; }; }
// the shared opening: one CHARGE beat per rarity up to maxR, then OPEN, then POP; onDone runs ~1 s after the pop
function sj3Run(maxR, ovId, onDone) {
  const J = SJ3; J.state = 'charge'; J.lv = 0; J.beat = 1; J.camK = 0; J.rar = Math.min(maxR, RAR.length - 1); J.ov = ovId; J.onDone = onDone; sj3SetCol(sj3Col(0)); let i = 0; const top = Math.min(3, maxR);
  setTimeout(() => { if (J.onDone === onDone && $(ovId)) { J.onDone = null; onDone(); } }, (top + 1) * 620 + 7000);   // a slow machine never waits more than this
  const step = () => { if (!$(ovId)) return; if (i <= top) { J.lv = i; J.beat = 1; sj3SetCol(sj3Col(i)); try { sfx.click && sfx.click(); } catch (e) {} i++; setTimeout(step, 620); return; }
    J.state = 'unscrew'; J.t0 = J.t; try { sfx.ui && sfx.ui(); } catch (e) {} };
  step();
}
{ const _sjC = pk3Crack; pk3Crack = function () {
  const ov = $('pkOv'), C = PK3.cur; if (!ov || !ov.classList.contains('sj3') || !C) return _sjC.apply(this, arguments); if (C.cracked) return; C.cracked = true;
  const J = SJ3; J.state = 'charge'; J.lv = 0; J.beat = 1; J.camK = 0; J.rar = C.it.r; sj3SetCol(sj3Col(0)); ov.classList.add('sj3-go'); let i = 0;
  const step = () => { if (!$('pkOv')) return; if (i <= C.it.r) { J.lv = i; J.beat = 1; sj3SetCol(sj3Col(i)); ov.dataset.r = i; try { sfx.click && sfx.click(); } catch (e) {} i++; setTimeout(step, 620); return; }
    J.state = 'unscrew'; J.t0 = J.t; try { sfx.ui && sfx.ui(); } catch (e) {} };
  step(); }; }
{ const st = document.createElement('style'); st.textContent = `.sj3img{position:relative;display:block}.sj3img img{display:block;width:180px;height:auto;filter:drop-shadow(0 8px 18px rgba(0,0,0,.5))}.sj3img .sj-tag{bottom:6px}
#pkOv.sj3 .pko-pack{width:560px;height:700px;margin:-90px 0 -90px;border:0;background:none;outline:none;box-shadow:none;padding:0}#pkOv.sj3 .sj3c{width:560px;height:700px;display:block;-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 45%,transparent 92%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 45%,transparent 92%)}
#pkOv.sj3.sj3-go .pko-tip{visibility:hidden}#pkOv.sj3.sj3-done .pko-pack{position:absolute;opacity:.0;transition:opacity .6s;pointer-events:none}#pkOv.sj3 .pko-res{position:relative;z-index:2;animation:sj3Rise .7s cubic-bezier(.2,1.4,.4,1)}
@keyframes sj3Rise{from{transform:translateY(120px) scale(.4);opacity:0}}.sj3-flash{position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;animation:sj3Flash .7s ease-out forwards}@keyframes sj3Flash{0%{opacity:.45}100%{opacity:0}}
.sjp-row{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.sjp{display:flex;gap:16px;align-items:center;padding:14px 18px;border:1px solid color-mix(in srgb,var(--pc) 45%,transparent);border-radius:10px;background:radial-gradient(circle at 15% 50%,color-mix(in srgb,var(--pc) 22%,transparent),transparent 60%),#0f1424}
.sjp-pic{width:140px;flex:none}.sjp-pic img{width:140px;display:block;filter:drop-shadow(0 8px 16px rgba(0,0,0,.5))}.sjp-t{display:flex;flex-direction:column;gap:7px;flex:1;min-width:0}.sjp-t>small{color:var(--pc);letter-spacing:.3em;font-size:11px}.sjp-t>b{font-size:21px;letter-spacing:.06em}.sjp-t p{margin:0;font-size:11px;opacity:.75;letter-spacing:.04em}
.sjp .stp-odds span{padding:4px 8px}.sjp .stp-b .sh-b{min-width:130px}@media (max-width:1100px){.sjp-row{grid-template-columns:1fr}}`; document.head.appendChild(st); }
// tests: SJ3_GET() = the state; SJ3_STEP(sec) stops the live loop and steps the scene at 60 fps, drawing into the canvas
window.SJ3_GET = () => SJ3;
window.SJ3_STEP = sec => { cancelAnimationFrame(SJ3.raf); SJ3.raf = 0; SJ3.manual = true; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) sj3Frame(1 / 60); const cv = document.querySelector('#pkOv .sj3c') || document.querySelector('#bkOv .bk3c'); if (cv) sj3Blit(cv); };
