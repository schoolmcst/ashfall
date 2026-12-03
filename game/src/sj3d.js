/* ================================================================== THE 3D STASH JAR (1.2.129, the owner: "make the jar 3d and the
   open animation a lot better")
   A real 3D jar drawn by its own small three.js renderer in the pack overlay: a lathed glass jar you can see through (clear
   coat, reflections), ~40 lumpy buds inside (shaded greens with orange hairs), a navy STASH label wrapped round it, a ribbed
   navy screw lid with STASH on top, a round seal, a light inside the jar and a glow on the floor.
   Opening (click the jar):
     CHARGE   one beat per rarity step (common -> the item's rarity): the jar rattles harder each beat, the light inside, the
              rim light and the floor glow change to that rarity's colour, sparks rise round it, the camera creeps in
     UNSCREW  the lid turns two full turns and rises on its thread
     POP      the lid flies off spinning, a flash, a light beam out of the mouth, a burst of sparks, smoke rolling out and up,
              the camera shakes; the item card rises out of the light
   The PACKS tab shows a still picture of the same jar (rendered once). If WebGL fails the old CSS jar is used. */
const SJ3 = { r: null, scene: null, cam: null, jar: null, lid: null, raf: 0, t: 0, state: 'idle', img: null };
function sj3Canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function sj3Build() {
  if (SJ3.scene) return true;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0x000000, 0);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(37, 560 / 700, 0.1, 100);
  // reflections: a soft studio (dark room, two bright panels, a warm floor bounce)
  const env = new THREE.Scene(), eb = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x1a2232 })); env.add(eb);
  for (const [x, y, z, w, h, c] of [[-6, 4, 5, 6, 8, 0xffffff], [7, 3, 2, 4, 10, 0xcfe2ff], [0, 9, -4, 12, 2, 0xffffff], [0, -6, 0, 20, 20, 0x3a4a2a]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  const pm = new THREE.PMREMGenerator(r); S.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
  S.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a2414, 0.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 6, 5); S.add(key);
  const rim = new THREE.DirectionalLight(0x5dff7a, 1.8); rim.position.set(-5, 3, -4); S.add(rim);
  const inner = new THREE.PointLight(0x5dff7a, 0.6, 4, 2); inner.position.set(0, 1.0, 0); S.add(inner);
  const jar = new THREE.Group(); S.add(jar);
  // glass: lathed profile (rounded base, straight wall, shoulder, threaded neck)
  const prof = [[0, 0], [0.78, 0], [0.93, 0.03], [1.0, 0.12], [1.02, 0.25], [1.02, 1.78], [0.99, 1.86], [0.94, 1.9], [0.94, 2.06]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.0, side: THREE.DoubleSide, depthWrite: false });
  const gl = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), glass); gl.renderOrder = 3; jar.add(gl);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.9, 0.06, 64), new THREE.MeshPhysicalMaterial({ color: 0xd8eee0, roughness: 0.1, transparent: true, opacity: 0.5, clearcoat: 1 })); base.position.y = 0.03; jar.add(base);
  // buds: lumpy icosahedra, displaced by a function of position (no cracks), shaded greens + orange hairs + frost
  const nug = (rad, seed) => { const g = new THREE.IcosahedronGeometry(rad, 3), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 23 + seed) * Math.sin(v.y * 19 + seed * 2) * Math.sin(v.z * 21 + seed * 3), k = 1 + n * 0.22 + Math.sin(v.y * 9 + seed) * 0.08; v.multiplyScalar(k); v.y *= 1.25; p.setXYZ(i, v.x, v.y, v.z);
      const h = Math.abs(Math.sin(v.x * 61 + v.y * 47 + v.z * 53 + seed)); let c = h > 0.975 ? [0.75, 0.28, 0.04] : h > 0.9 ? [0.45, 0.55, 0.35] : [0.05 + h * 0.07, 0.17 + h * 0.17, 0.02 + h * 0.03]; col.set(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const budMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.5 });
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 42; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.7, y = 0.18 + rnd() * 1.55, m = new THREE.Mesh(nug(0.16 + rnd() * 0.12, i * 1.7), budMat); m.position.set(Math.cos(a) * d, y, Math.sin(a) * d); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); jar.add(m); }
  // label: navy band with PREMIUM FLOWER / STASH twice round the jar
  const labTex = sj3Canvas(2048, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0b1730'); g.addColorStop(0.25, '#1d3458'); g.addColorStop(0.5, '#0c1934'); g.addColorStop(0.75, '#1d3458'); g.addColorStop(1, '#0b1730'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 10, w, 4); x.fillRect(0, h - 14, w, 4);
    for (const cx of [w * 0.25, w * 0.75]) { x.textAlign = 'center'; x.fillStyle = '#9cc4ff'; x.font = '800 62px Arial'; x.fillText('PREMIUM FLOWER', cx, h * 0.36); x.fillStyle = '#ffffff'; x.font = '900 190px Arial'; x.save(); x.translate(cx, h * 0.83); x.scale(1.15, 1); x.fillText('STASH', 0, 0); x.restore(); } });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.035, 1.035, 0.95, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: labTex, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 })); label.position.y = 0.98; label.rotation.y = -Math.PI / 2; label.renderOrder = 2; jar.add(label);
  // seal on the label
  const sealTex = sj3Canvas(256, 256, (x, w) => { const g = x.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#fff3c4'); g.addColorStop(0.6, '#f2d27a'); g.addColorStop(1, '#c89a38'); x.fillStyle = '#0e1d38'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.fill();
    x.strokeStyle = 'rgba(14,29,56,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke(); x.fillStyle = '#0e1d38'; x.textAlign = 'center'; x.font = '800 26px Arial'; x.fillText('STASH PACK', 128, 92); x.font = '900 54px Arial'; x.fillText('1 PULL', 128, 150); x.font = '800 22px Arial'; x.fillText('ANY ITEM', 128, 186); });
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.34, 48), new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.4, metalness: 0.1 })); const sa = 0.95; seal.position.set(Math.sin(sa) * 1.05, 1.28, Math.cos(sa) * 1.05); seal.rotation.y = sa; seal.rotation.z = -0.14; jar.add(seal);
  // lid: ribbed navy cylinder, rounded top with STASH
  const ribs = sj3Canvas(512, 64, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 128; i++) { x.fillStyle = i % 2 ? '#3a3a3a' : '#c8c8c8'; x.fillRect(i * 4, 0, 2, h); } });
  ribs.wrapS = THREE.RepeatWrapping; ribs.encoding = THREE.LinearEncoding;
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0x081430, roughness: 0.45, metalness: 0.1, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.35, bumpMap: ribs, bumpScale: 0.02 });
  const topTex = sj3Canvas(512, 512, (x, w) => { const g = x.createRadialGradient(200, 180, 20, 256, 256, 256); g.addColorStop(0, '#2c4874'); g.addColorStop(1, '#14243f'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 8; x.beginPath(); x.arc(256, 256, 230, 0, 7); x.stroke();
    x.textAlign = 'center'; x.font = '900 92px Arial'; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillText('S T A S H', 259, 291); x.fillStyle = 'rgba(160,190,235,.75)'; x.fillText('S T A S H', 256, 286); });
  const lid = new THREE.Group(); lid.position.y = 1.9; jar.add(lid);
  const ls = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, 0.5, 96, 1, true), lidMat); ls.position.y = 0.25; lid.add(ls);
  const lt = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.07, 0.08, 96), new THREE.MeshPhysicalMaterial({ map: topTex, roughness: 0.4, clearcoat: 0.4, envMapIntensity: 0.4 })); lt.position.y = 0.54; lid.add(lt);
  const lb = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 8, 96), lidMat); lb.rotation.x = Math.PI / 2; lb.position.y = 0.01; lid.add(lb);
  // floor glow + shadow
  const glowTex = sj3Canvas(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x5dff7a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; S.add(ring);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; S.add(shadow);
  // beam out of the mouth
  const beamTex = sj3Canvas(64, 256, (x) => { const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.06, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.3)'); g.addColorStop(0.85, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.85, 6, 48, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0x5dff7a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.geometry.translate(0, 3, 0); beam.position.y = 2.0; beam.scale.y = 0.01; S.add(beam);
  // sparks (points) and smoke (sprites)
  const NS = 240, sp = new Float32Array(NS * 3), spV = new Float32Array(NS * 3), spL = new Float32Array(NS); const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ size: 0.07, map: glowTex, color: 0x5dff7a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; S.add(sparks);
  for (let i = 0; i < NS; i++) sp[i * 3 + 1] = -99;
  const smokeTex = sj3Canvas(128, 128, (x) => { for (let i = 0; i < 14; i++) { const cx = 64 + (Math.random() - 0.5) * 40, cy = 64 + (Math.random() - 0.5) * 40, rr = 18 + Math.random() * 26, g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
  const smoke = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xd8f0d8, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; S.add(s); smoke.push({ s, v: new THREE.Vector3(), life: 0, max: 1, spin: 0 }); }
  Object.assign(SJ3, { r, scene: S, cam, jar, lid, glassM: glass, inner, rim, ring, beam, sparks, sp, spV, spL, smoke, key });
  return true;
}
function sj3Col(rar) { return new THREE.Color(RAR[rar] ? RAR[rar].col : '#5dff7a'); }
function sj3SetCol(c) { SJ3.rim.color.copy(c); SJ3.inner.color.copy(c); SJ3.ring.material.color.copy(c); SJ3.beam.material.color.copy(c); SJ3.sparks.material.color.copy(c); }
function sj3Reset() {
  const J = SJ3; J.jar.position.set(0, 0, 0); J.jar.rotation.set(0, -0.35, 0); J.lid.position.set(0, 1.9, 0); J.lid.rotation.set(0, 0, 0); J.lid.visible = true;
  J.inner.intensity = 0.6; J.ring.material.opacity = 0.5; J.beam.scale.y = 0.01; J.beam.material.opacity = 0; J.rim.intensity = 1.8;
  for (let i = 0; i < J.spL.length; i++) { J.spL[i] = 0; J.sp[i * 3 + 1] = -99; } J.sparks.geometry.attributes.position.needsUpdate = true;
  for (const s of J.smoke) { s.life = 0; s.s.visible = false; } sj3SetCol(new THREE.Color('#5dff7a')); J.state = 'idle'; J.t = 0; J.shake = 0; J.camK = 0; J.lv = null;
}
function sj3Spark(x, y, z, vx, vy, vz, life) { const J = SJ3; for (let i = 0; i < J.spL.length; i++) if (J.spL[i] <= 0) { J.sp.set([x, y, z], i * 3); J.spV.set([vx, vy, vz], i * 3); J.spL[i] = life; return; } }
function sj3Smoke(n, k) { const J = SJ3; for (const s of J.smoke) { if (n <= 0) break; if (s.life > 0) continue; n--; const a = Math.random() * 6.28; s.s.position.set(Math.cos(a) * 0.4, 2.05, Math.sin(a) * 0.4); s.v.set(Math.cos(a) * (0.4 + Math.random() * 0.8) * k, 1.2 + Math.random() * 1.6, Math.sin(a) * (0.4 + Math.random() * 0.8) * k); s.max = s.life = 1.6 + Math.random() * 1.2; s.spin = (Math.random() - 0.5) * 2; s.s.visible = true; s.s.material.rotation = Math.random() * 6; } }
function sj3Size(cv) { const w = cv.clientWidth || 420, h = cv.clientHeight || 520; SJ3.r.setSize(w, h, false); SJ3.cam.aspect = w / h; SJ3.cam.updateProjectionMatrix(); }
function sj3Frame(dt) {
  const J = SJ3; J.t += dt; const t = J.t;
  // idle: a slow turn and a float
  if (J.state === 'idle') { J.jar.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.35; J.jar.position.y = Math.sin(t * 1.4) * 0.04; J.inner.intensity = 0.6 + Math.sin(t * 2) * 0.15; if (Math.random() < dt * 6) sj3Spark((Math.random() - 0.5) * 2.4, 0.1, (Math.random() - 0.5) * 2.4, 0, 0.5 + Math.random() * 0.5, 0, 2); }
  if (J.state === 'charge') { const k = J.lv / 3, a = 0.025 + 0.05 * k + 0.04 * J.beat; J.jar.position.set((Math.random() - 0.5) * a, Math.abs(Math.sin(t * 40)) * a * 0.8, (Math.random() - 0.5) * a); J.jar.rotation.z = (Math.random() - 0.5) * a * 0.8; J.jar.rotation.y += dt * (0.6 + k * 2.5);
    J.lid.rotation.y = Math.sin(t * 50) * 0.05 * (1 + k); J.lid.position.y = 1.9 + Math.abs(Math.sin(t * 30)) * 0.03 * (1 + k); J.beat = Math.max(0, J.beat - dt * 3); J.inner.intensity += ((1.2 + J.lv * 1.1 + J.beat * 4) - J.inner.intensity) * Math.min(1, dt * 10);
    J.ring.material.opacity = 0.5 + J.lv * 0.12 + J.beat * 0.4; J.camK = Math.min(1, J.camK + dt * 0.25); if (Math.random() < dt * (20 + J.lv * 25)) { const ang = Math.random() * 6.28, rr = 1.2 + Math.random() * 0.4; sj3Spark(Math.cos(ang) * rr, 0.2 + Math.random() * 1.5, Math.sin(ang) * rr, -Math.cos(ang) * 0.3, 1 + Math.random() * 1.5, -Math.sin(ang) * 0.3, 1 + Math.random() * 0.6); } }
  if (J.state === 'unscrew') { const u = Math.min(1, (t - J.t0) / 1.0), e = u * u * (3 - 2 * u); J.lid.rotation.y = -e * Math.PI * 4; J.lid.position.y = 1.9 + e * 0.32; J.jar.position.set((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.02); J.jar.rotation.z *= 0.8;
    J.inner.intensity += (6 - J.inner.intensity) * dt * 2; if (Math.random() < dt * 40) sj3Spark((Math.random() - 0.5) * 1.6, 2.1, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 0.5, 1 + Math.random(), (Math.random() - 0.5) * 0.5, 0.6); if (u >= 1) sj3Pop(); }
  if (J.state === 'pop') { const u = t - J.t0; J.lv2 = J.lv2 || new THREE.Vector3(2.6, 7.5, -2.2); J.lid.position.addScaledVector(J.lv2, dt); J.lv2.y -= 14 * dt; J.lid.rotation.x += dt * 9; J.lid.rotation.z += dt * 5; if (J.lid.position.y < -6) J.lid.visible = false;
    J.beam.scale.y += (1 - J.beam.scale.y) * Math.min(1, dt * 6); J.beam.material.opacity = Math.max(0, 0.75 * Math.min(1, u * 4) * (1 - Math.max(0, u - 1.4) / 1.6)); J.beam.rotation.y += dt * 0.8;
    J.inner.intensity = Math.max(1.5, 14 * Math.exp(-u * 2.5)); J.ring.material.opacity = 0.6 + 0.8 * Math.exp(-u * 1.5); J.jar.position.y = 0; if (u < 0.6 && Math.random() < dt * 30) sj3Smoke(1, 1); J.shake = Math.max(0, J.shake - dt * 2.5); }
  // sparks + smoke
  const sp = J.sp, v = J.spV; for (let i = 0; i < J.spL.length; i++) { if (J.spL[i] <= 0) continue; J.spL[i] -= dt; v[i * 3 + 1] -= dt * (J.state === 'pop' ? 3 : 0.2); for (let a = 0; a < 3; a++) sp[i * 3 + a] += v[i * 3 + a] * dt; if (J.spL[i] <= 0) sp[i * 3 + 1] = -99; }
  J.sparks.geometry.attributes.position.needsUpdate = true; J.sparks.material.size = J.state === 'pop' ? 0.11 : 0.07;
  for (const s of J.smoke) { if (s.life <= 0) continue; s.life -= dt; const f = 1 - s.life / s.max; s.s.position.addScaledVector(s.v, dt); s.v.multiplyScalar(1 - dt * 0.9); s.s.scale.setScalar(0.6 + f * 3.2); s.s.material.opacity = Math.sin(Math.PI * Math.min(1, f * 1.4)) * 0.55; s.s.material.rotation += s.spin * dt; if (s.life <= 0) s.s.visible = false; }
  // camera: creeps in while charging, shakes on the pop
  const ck = J.camK || 0, sh = J.shake || 0; J.cam.position.set(Math.sin(t * 0.3) * 0.15 + (Math.random() - 0.5) * sh * 0.4, 1.7 - ck * 0.2 + (Math.random() - 0.5) * sh * 0.4, 8.6 - ck * 1.4); J.cam.lookAt(0, 1.25, 0);
  J.r.render(J.scene, J.cam);
}
function sj3Loop(cv) { cancelAnimationFrame(SJ3.raf); let last = performance.now(); const step = now => { if (!cv.isConnected) { SJ3.raf = 0; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; try { sj3Frame(dt); const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(SJ3.r.domElement, 0, 0, cv.width, cv.height); } catch (e) {} SJ3.raf = requestAnimationFrame(step); }; SJ3.raf = requestAnimationFrame(step); }
function sj3Pop() {
  const J = SJ3, c = sj3Col(J.rar); J.state = 'pop'; J.t0 = J.t; J.lv2 = null; J.shake = 1; sj3SetCol(c); sj3Smoke(14, 1.4);
  for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, s = 1.5 + Math.random() * 4.5, up = 3 + Math.random() * 6; sj3Spark(Math.cos(a) * 0.5, 2.1, Math.sin(a) * 0.5, Math.cos(a) * s, up, Math.sin(a) * s, 0.8 + Math.random() * 1.2); }
  const ov = $('pkOv'); if (ov) { const f = document.createElement('div'); f.className = 'sj3-flash'; f.style.background = RAR[J.rar].col; ov.appendChild(f); setTimeout(() => f.remove(), 700); }
  try { (J.rar >= 2 ? sfx.streak : sfx.ui)(); } catch (e) {}
  setTimeout(() => { const ov = $('pkOv'); if (!ov) return; const r = ov.querySelector('.pko-res'); ov.classList.add('sj3-done'); if (r) r.classList.remove('hide'); focusFirst('#pkOv .pko-acts .btn'); }, 950);
}
// the still picture for the PACKS tab
function sj3Snap() {
  if (SJ3.img !== null) return SJ3.img; SJ3.img = '';
  try { if (!sj3Build()) return ''; sj3Reset(); SJ3.r.setSize(360, 430, false); SJ3.cam.aspect = 360 / 430; SJ3.cam.fov = 28; SJ3.cam.updateProjectionMatrix(); SJ3.t = 0.9; SJ3.cam.position.set(0, 1.7, 8.6); SJ3.cam.lookAt(0, 1.25, 0); SJ3.jar.rotation.y = -0.35; SJ3.r.render(SJ3.scene, SJ3.cam); SJ3.img = SJ3.r.domElement.toDataURL('image/png'); } catch (e) { SJ3.img = ''; }
  return SJ3.img;
}
{ const _sjH = sjHtml; sjHtml = function (tag) { const u = sj3Snap(); return u ? `<span class="sj3img"><img src="${u}" alt="">${tag ? `<span class="sj-tag">${tag}</span>` : ''}</span>` : _sjH.apply(this, arguments); }; }
// the overlay: swap the CSS jar for the live 3D one
{ const _sjR = pk3Reveal; pk3Reveal = function (p, it) { const r = _sjR.apply(this, arguments); try { if (p && p.stash && sj3Build()) { const ov = $('pkOv'), b = ov && ov.querySelector('.pko-pack.sjw'); if (b) {
  b.innerHTML = '<canvas class="sj3c" width="1120" height="1400"></canvas>'; ov.classList.add('sj3'); sj3Reset(); SJ3.rar = it.r; const cv = b.querySelector('canvas'); SJ3.r.setSize(560, 700, false); SJ3.cam.aspect = 560 / 700; SJ3.cam.fov = 37; SJ3.cam.updateProjectionMatrix(); sj3Loop(cv); } } } catch (e) { reportError(e); } return r; }; }
{ const _sjC = pk3Crack; pk3Crack = function () {
  const ov = $('pkOv'), C = PK3.cur; if (!ov || !ov.classList.contains('sj3') || !C) return _sjC.apply(this, arguments); if (C.cracked) return; C.cracked = true;
  const J = SJ3; J.state = 'charge'; J.lv = 0; J.beat = 1; J.camK = 0; J.rar = C.it.r; sj3SetCol(sj3Col(0)); ov.classList.add('sj3-go'); let i = 0;
  const step = () => { if (!$('pkOv')) return; if (i <= C.it.r) { J.lv = i; J.beat = 1; sj3SetCol(sj3Col(i)); ov.dataset.r = i; try { sfx.click && sfx.click(); } catch (e) {} i++; setTimeout(step, 620); return; }
    J.state = 'unscrew'; J.t0 = J.t; try { sfx.ui && sfx.ui(); } catch (e) {} };
  step(); }; }
{ const st = document.createElement('style'); st.textContent = `.sj3img{position:relative;display:block}.sj3img img{display:block;width:180px;height:auto;filter:drop-shadow(0 8px 18px rgba(0,0,0,.5))}.sj3img .sj-tag{bottom:6px}
#pkOv.sj3 .pko-pack{width:560px;height:700px;margin:-90px 0 -90px;border:0;background:none;outline:none;box-shadow:none;padding:0}#pkOv.sj3 .sj3c{width:560px;height:700px;display:block;-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 45%,transparent 92%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 45%,transparent 92%)}
#pkOv.sj3.sj3-go .pko-tip{visibility:hidden}#pkOv.sj3.sj3-done .pko-pack{position:absolute;opacity:.0;transition:opacity .6s;pointer-events:none}#pkOv.sj3 .pko-res{position:relative;z-index:2;animation:sj3Rise .7s cubic-bezier(.2,1.4,.4,1)}
@keyframes sj3Rise{from{transform:translateY(120px) scale(.4);opacity:0}}.sj3-flash{position:fixed;inset:0;z-index:5;pointer-events:none;mix-blend-mode:screen;animation:sj3Flash .7s ease-out forwards}@keyframes sj3Flash{0%{opacity:.85}100%{opacity:0}}`; document.head.appendChild(st); }
// tests: SJ3_GET() = the state; SJ3_STEP(sec) stops the live loop and steps the scene at 60 fps, drawing into the canvas
window.SJ3_GET = () => SJ3;
window.SJ3_STEP = sec => { cancelAnimationFrame(SJ3.raf); SJ3.raf = 0; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) sj3Frame(1 / 60); const cv = document.querySelector('#pkOv .sj3c'); if (cv) { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(SJ3.r.domElement, 0, 0, cv.width, cv.height); } };
