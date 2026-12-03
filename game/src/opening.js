/* ================================================================== OPENINGS 2.0 (1.2.136, the owner: "fix the boxes in the shop: when
   i open it it flashes and becomes transparent and when the box opens its facing away from me and make the items in the box 3d and
   make it so the open animation is unique to the stash packs. the stash packs should have their own unique animation not all the
   same. in the king tube a joint should be inside and as a part of the opening the joint pops out then you get the items").
   Loaded after cosm4. Uses the sj3d stage: models with M.own(dt, t) run their own states (sj3Frame skips the shared jar code),
   SJ3.preRender = opTick runs every frame before drawing, SJ3.camV moves the camera.
   - Every item is a real 3D model (opModel): camos/skins on a gun, charms built, banners/stickers as a card; cached per item.
   - THE JAR keeps the twist-off; the item then rises out of the jar.
   - THE GRINDER: a grinding twist that throws flakes on every beat, unscrews, the lid lifts and flips over behind it (teeth up),
     a cloud of golden kief bursts out and the item rises from the chamber.
   - THE KING TUBE: rattles with the pre-roll bouncing inside, push down and turn, the cap shoots off, THE JOINT POPS OUT, flips end
     over end, its tip lights up and smokes, it hangs there, a big puff and the item comes out of the smoke.
   - THE CASE (bulk cases): faces you the whole time (it used to spin and open facing away), thumps on every rarity beat, the latches
     flip one by one, the lid creaks open with light spilling out (no flash). Inside it is packed with one 3D package per pack
     (opCaseFill from a bkShow wrapper: mylar bags, flower pouches, gummy boxes, cart boxes by rarity, the card's art), standing in
     rows in the foam; they pop up, then the owner's "regular way": bkPacks tears and flips the cards under the open case (kept on
     screen, smaller: #bkOv.d3.open). The case used to blink see-through because it reused the global .go class (opacity blink in
     head.html); bulk now uses .bkgo (and .bkbig, not the global .big). */
const OP = { root: null, cache: new Map(), item: null, pend: null, kief: null, wisp: [], texs: {} };
function opRoot() { if (!OP.root) { OP.root = new THREE.Group(); SJ3.scene.add(OP.root); } return OP.root; }
function opClear() { for (const h of OP.cache.values()) if (h.parent) h.parent.remove(h); if (OP.root) for (const c of [...OP.root.children]) OP.root.remove(c); OP.item = null; OP.pend = null; 
  if (OP.kief) { OP.kief.L.fill(0); for (let i = 0; i < OP.kief.L.length; i++) OP.kief.p[i * 3 + 1] = -99; OP.kief.pts.geometry.attributes.position.needsUpdate = true; }
  for (const w of OP.wisp) { w.life = 0; w.s.visible = false; } }
const opEase = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const opBack = u => { u = Math.max(0, Math.min(1, u)); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const opK = (a, b, u) => Math.max(0, Math.min(1, (u - a) / (b - a)));

/* ----------------------------------------------------------------- 3D items */
function opGunFor(it, gun) { if (gun && ARM[gun]) return gun; const G = typeof SH_GUNS === 'function' ? SH_GUNS() : lockerGuns().map(d => d.id); return G[(typeof shHash === 'function' ? shHash(it.id) : Math.abs(strHash(it.id))) % G.length]; }
function opModel(it, gun) {
  const key = it.id + '|' + (gun || ''); let h = OP.cache.get(key); if (h && !h.parent) { h.rotation.set(0, 0, 0); return h; }
  let obj = null;
  try {
    if (it.kind === 'camo' || it.kind === 'skin') { obj = buildGunModel(ARM[opGunFor(it, gun)], true); obj.traverse(o => { if (/^hand/.test(o.name)) o.visible = false; }); if (obj.userData.flash) obj.userData.flash.visible = false; applyCamo(obj, it.id); obj.rotation.y = Math.PI / 2; }
    else if (it.kind === 'charm') { obj = charmBuild(it.id); obj.scale.setScalar(1); }
  } catch (e) { obj = null; }
  if (!obj) { const tex = new THREE.TextureLoader().load(swatchUrl(it.id)); tex.encoding = THREE.sRGBEncoding; const ban = it.kind === 'banner', side = new THREE.MeshStandardMaterial({ color: 0x151a24, roughness: 0.5, metalness: 0.4 }), face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 });
    obj = new THREE.Mesh(new THREE.BoxGeometry(1, ban ? 0.5 : 1, 0.05), [side, side, side, side, face, side]); }
  const inner = new THREE.Group(); inner.add(obj); inner.updateMatrixWorld(true);
  const b = new THREE.Box3(), tmp = new THREE.Box3(); obj.traverse(o => { if (!o.isMesh || !o.visible) return; for (let p = o; p; p = p.parent) if (p.visible === false) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(tmp); });
  const sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), s = 1 / Math.max(1e-4, sz.x, sz.y, sz.z);
  inner.scale.setScalar(s); inner.position.copy(c).multiplyScalar(-s);
  h = new THREE.Group(); h.add(inner); h.userData.spin = it.kind === 'charm'; h.userData.flat = !(it.kind === 'camo' || it.kind === 'skin' || it.kind === 'charm');
  if (OP.cache.size > 48) OP.cache.delete(OP.cache.keys().next().value); OP.cache.set(key, h); return h;
}
function opGlow(col, sc, op) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SJ3.glowTex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(sc); return s; }
function opItemNode(it, gun, size) { const g = new THREE.Group(), m = opModel(it, gun), glow = opGlow(sj3Col(it.r), size * 1.15, 0.3); glow.position.z = -0.3; g.add(glow); g.add(m); g.userData.m = m; g.userData.glow = glow; g.userData.size = size; return g; }

/* ----------------------------------------------------------------- particles: kief (grinder) and wisps (the joint) */
function opKiefBuild() { if (OP.kief) return OP.kief; const N = 320, p = new Float32Array(N * 3), v = new Float32Array(N * 3), L = new Float32Array(N), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) p[i * 3 + 1] = -99; g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, map: SJ3.glowTex, color: 0xf2d27a, transparent: true, opacity: 0.95, depthWrite: false })); pts.frustumCulled = false; SJ3.scene.add(pts); return (OP.kief = { pts, p, v, L }); }
function opKief(n, y, r, up) { const K = opKiefBuild(); for (let i = 0; i < K.L.length && n > 0; i++) { if (K.L[i] > 0) continue; n--; const a = Math.random() * 6.28, d = Math.random() * r, s = 0.6 + Math.random() * 2.4;
  K.p.set([Math.cos(a) * d, y, Math.sin(a) * d], i * 3); K.v.set([Math.cos(a) * s, up * (0.5 + Math.random()), Math.sin(a) * s], i * 3); K.L[i] = 2 + Math.random() * 1.6; } }
function opWispBuild() { if (OP.wisp.length) return; const tex = sj3Canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xdfe6df, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; SJ3.scene.add(s); OP.wisp.push({ s, v: new THREE.Vector3(), life: 0, max: 1, k: 1 }); } }
function opWisp(pos, k) { opWispBuild(); const w = OP.wisp.find(w => w.life <= 0); if (!w) return; w.s.position.copy(pos); w.v.set((Math.random() - 0.5) * 0.15 * k, 0.45 + Math.random() * 0.3, (Math.random() - 0.5) * 0.15 * k); w.max = w.life = 1.4 + Math.random() * 0.8; w.k = k; w.s.visible = true; w.s.material.rotation = Math.random() * 6; }

/* ----------------------------------------------------------------- the frame hook: items, particles, the case sequence */
function opTick(dt) {
  const J = SJ3, t = J.t;
  if (OP.pend && t >= OP.pend.at && !OP.pend.on) { const P = OP.pend; P.on = true; const n = opItemNode(P.it, P.gun, P.size); n.position.set(0, P.y0, 0); n.scale.setScalar(0.01); opRoot().add(n); OP.item = { n, t0: t, P };
    try { (P.it.r >= 2 ? sfx.streak : sfx.ui)(); } catch (e) {} for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 2.5; sj3Spark(0, P.y1, 0, Math.cos(a) * s, (Math.random() - 0.3) * 3, Math.sin(a) * s, 0.7 + Math.random() * 0.6); } }
  if (OP.item) { const I = OP.item, u = t - I.t0, e = opBack(u / 0.9), P = I.P, n = I.n; n.position.y = P.y0 + (P.y1 - P.y0) * opEase(u / 0.9) + Math.sin(u * 2) * 0.05 * opK(0.9, 1.5, u); n.scale.setScalar(P.size * Math.max(0.01, e));
    const m = n.userData.m; if (m.userData.spin) m.rotation.y += dt * 1.6; else m.rotation.y = Math.sin(u * 0.9) * 0.55 - (1 - opEase(u / 0.9)) * 3; n.userData.glow.material.opacity = 0.28 + Math.sin(u * 3) * 0.06;
    const cv = J.camV || (J.camV = { y: 0, d: 0, l: 0 }), k = opEase(u / 1.1); cv.l += ((P.y1 - J.m.look) * 0.75 * k - cv.l) * Math.min(1, dt * 4); cv.d += (P.back * k - cv.d) * Math.min(1, dt * 4); cv.y += (P.lift * k - cv.y) * Math.min(1, dt * 4);
    if (!P.shown && u > P.show) { P.shown = true; opResult(); } }
  if (OP.kief) { const K = OP.kief; let any = false; for (let i = 0; i < K.L.length; i++) { if (K.L[i] <= 0) continue; any = true; K.L[i] -= dt; const d = 1 - Math.min(1, dt * 1.8); K.v[i * 3] *= d; K.v[i * 3 + 2] *= d; K.v[i * 3 + 1] = K.v[i * 3 + 1] * d - dt * 0.9;
    for (let a = 0; a < 3; a++) K.p[i * 3 + a] += K.v[i * 3 + a] * dt; if (K.p[i * 3 + 1] < 0.02) { K.p[i * 3 + 1] = 0.02; K.v[i * 3] = K.v[i * 3 + 2] = 0; } if (K.L[i] <= 0) K.p[i * 3 + 1] = -99; } if (any) K.pts.geometry.attributes.position.needsUpdate = true; }
  for (const w of OP.wisp) { if (w.life <= 0) continue; w.life -= dt; const f = 1 - w.life / w.max; w.s.position.addScaledVector(w.v, dt); w.v.x += Math.sin(t * 2 + w.max * 9) * dt * 0.2; w.s.scale.setScalar((0.15 + f * 0.9) * w.k); w.s.material.opacity = Math.sin(Math.PI * Math.min(1, f * 1.3)) * 0.45; w.s.material.rotation += dt * 0.4; if (w.life <= 0) w.s.visible = false; }
  if (J.m && J.m.tick) J.m.tick(dt, t);
}
SJ3.preRender = opTick;
// shows the pack's result card once the item has been seen (stash packs), or runs the case's onDone
function opResult() { const J = SJ3; if (J.onDone) return; const ov = $('pkOv'); if (!ov) return; const r = ov.querySelector('.pko-res'); ov.classList.add('sj3-done'); if (r) r.classList.remove('hide'); focusFirst('#pkOv .pko-acts .btn'); }

/* ----------------------------------------------------------------- the pop: one per model */
sj3Pop = function () {
  const J = SJ3, M = J.m, c = sj3Col(J.rar); J.state = 'pop'; J.t0 = J.t; J.lv2 = null; sj3SetCol(c);
  if (M.id === 'case') { J.shake = 0.15; try { sfx.ui(); } catch (e) {} return; }
  const it = PK3.cur && PK3.cur.it; if (it) OP.pend = { it, gun: null, at: J.t + ({ jar: 0.2, grinder: 0.7, tube: 1.75 })[M.id], size: 2.3,
    y0: M.id === 'tube' ? 3.0 : M.mouth, y1: M.id === 'tube' ? 3.05 : M.mouth + (M.id === 'grinder' ? 1.35 : 1.45), back: M.id === 'tube' ? 2.2 : 1.1, lift: M.id === 'tube' ? 0.2 : 0.5, show: 1.5 };
  if (M.id === 'jar') { J.shake = 1; sj3Smoke(14, 1.4); for (let i = 0; i < 180; i++) { const a = Math.random() * 6.28, s = 1.5 + Math.random() * 4.5, up = 3 + Math.random() * 6; sj3Spark(Math.cos(a) * 0.5 * M.beamW, M.mouth + 0.05, Math.sin(a) * 0.5 * M.beamW, Math.cos(a) * s, up, Math.sin(a) * s, 0.8 + Math.random() * 1.2); }
    const ov = $('pkOv'); if (ov) { const f = document.createElement('div'); f.className = 'sj3-flash'; f.style.background = RAR[J.rar].col; ov.appendChild(f); setTimeout(() => f.remove(), 700); } }
  if (M.id === 'grinder') J.shake = 0.5;
  if (M.id === 'tube') { J.shake = 0.6; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, s = 0.5 + Math.random() * 1.5; sj3Spark(Math.cos(a) * 0.3, M.mouth + 0.1, Math.sin(a) * 0.3, Math.cos(a) * s, 2 + Math.random() * 3, Math.sin(a) * s, 0.6 + Math.random() * 0.6); } }
  try { (J.rar >= 2 ? sfx.streak : sfx.ui)(); } catch (e) {}
  { let lastT = -1; const chk = () => { const P = OP.pend; if (!P || P.shown || !$('pkOv') || J.manual) return; if (J.t === lastT) { P.shown = true; opResult(); return; } lastT = J.t; setTimeout(chk, 2500); }; setTimeout(chk, 4000); }   // a stalled loop never leaves you stuck
};

/* ----------------------------------------------------------------- THE GRINDER */
function opGrinderPrep(M) { if (M.own) return; const S = 1.35, rim = 1.08 * S;
  M.reset = () => { M.lid.position.set(0, M.lidY, 0); M.lid.rotation.set(0, 0, 0); };
  M.own = (dt, t) => { const J = SJ3, G = M.g, L = M.lid, st = J.state; if (st === 'idle') return false;
    if (st === 'charge') { const k = J.lv / 3; G.rotation.y += (-0.3 - G.rotation.y) * Math.min(1, dt * 3); G.rotation.z = 0; G.position.set((Math.random() - 0.5) * 0.012 * (1 + k), 0.04 + J.beat * J.beat * 0.05, (Math.random() - 0.5) * 0.012);
      L.rotation.y = Math.sin(t * (8 + k * 7)) * (0.3 + 0.45 * k); L.position.y = M.lidY + Math.abs(Math.sin(t * (8 + k * 7))) * 0.012;   // grinding back and forth
      if (Math.random() < dt * (35 + 70 * k)) { const a = Math.random() * 6.28; sj3Spark(Math.cos(a) * rim, rim + 0.02, Math.sin(a) * rim, Math.cos(a) * (0.4 + Math.random() * 0.6), 0.3 + Math.random() * 0.6, Math.sin(a) * (0.4 + Math.random() * 0.6), 0.8); }
      if (J.beat > 0.95) opKief(10 + J.lv * 8, rim, 1.35, 0.6);
      J.beat = Math.max(0, J.beat - dt * 3); J.inner.intensity += ((1 + J.lv * 1.1 + J.beat * 3) - J.inner.intensity) * Math.min(1, dt * 10); J.ring.material.opacity = 0.5 + J.lv * 0.12 + J.beat * 0.4; J.camK = Math.min(1, J.camK + dt * 0.2); return true; }
    if (st === 'unscrew') { const u = Math.min(1, (t - J.t0) / 1.0), e = opEase(u); L.rotation.y = -e * Math.PI * 1.5; L.position.y = M.lidY + e * 0.1; G.position.set(0, 0.04, 0); J.inner.intensity += (5 - J.inner.intensity) * dt * 2; if (Math.random() < dt * 30) opKief(2, rim, 1.2, 0.4); if (u >= 1) sj3Pop(); return true; }
    if (st === 'pop') { const u = t - J.t0, a = opEase(u / 0.4), b = opEase((u - 0.3) / 0.85); L.position.set(0, M.lidY + 0.1 + a * 1.0 - b * 1.05, -b * 2.1); L.rotation.x = b * Math.PI * 0.92; L.rotation.y = -Math.PI * 1.5 - u * 0.3;
      if (u > 0.3 && !J.kiefOn) { J.kiefOn = true; opKief(260, rim + 0.05, 0.9, 3.2); sj3Smoke(8, 0.8); try { sfx.ui(); } catch (e) {} }
      J.inner.intensity = Math.max(1.5, 9 * Math.exp(-u * 2)); J.ring.material.opacity = 0.6 + 0.6 * Math.exp(-u * 1.5); J.shake = Math.max(0, J.shake - dt * 2.5); return true; }
    return false; };
}
/* ----------------------------------------------------------------- THE KING TUBE: the joint pops out */
function opTubePrep(M) { if (M.own) return; const JY = 1.34, g = M.g;
  const joint = new THREE.Group(); joint.position.y = JY; g.add(joint); for (const c of [...M.roll.children]) { c.position.y -= JY; joint.add(c); } g.remove(M.roll); M.roll = null; M.joint = joint;
  const ember = new THREE.Group(); ember.position.y = 1.19; joint.add(ember); const coal = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), new THREE.MeshBasicMaterial({ color: 0xff5a14, toneMapped: false })); coal.scale.y = 0.55; ember.add(coal);
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x55534e, roughness: 1 })); ash.position.y = 0.035; ember.add(ash);
  const eg = opGlow(0xff6a1a, 0.9, 0.9); eg.material.toneMapped = false; ember.add(eg); const el = new THREE.PointLight(0xff6a1a, 0, 3, 2); ember.add(el); M.ember = { g: ember, glow: eg, light: el };
  M.reset = () => { joint.position.set(0, JY, 0); joint.rotation.set(0, 0, 0); joint.visible = true; ember.visible = false; M.lit = false; M.wT = 0; M.lid.visible = true; };
  M.reset();
  const ep = new THREE.Vector3();
  M.own = (dt, t) => { const J = SJ3, G = M.g, L = M.lid, st = J.state; if (st === 'idle') return false;
    if (st === 'charge') { const k = J.lv / 3; G.rotation.y += (-0.35 - G.rotation.y) * Math.min(1, dt * 3); G.rotation.z = Math.sin(t * 38) * 0.018 * (0.5 + k) * (0.4 + J.beat); G.position.set(0, 0.04 + J.beat * J.beat * 0.14, 0);
      joint.position.y = JY + Math.abs(Math.sin(t * 31)) * (0.03 + 0.05 * k) + J.beat * 0.08; joint.rotation.z = Math.sin(t * 23) * 0.03 * (1 + k); L.position.y = M.lidY - J.beat * 0.05; L.rotation.y = 0;
      J.beat = Math.max(0, J.beat - dt * 3); J.inner.intensity += ((0.8 + J.lv * 0.9 + J.beat * 3) - J.inner.intensity) * Math.min(1, dt * 10); J.ring.material.opacity = 0.5 + J.lv * 0.12 + J.beat * 0.4; J.camK = Math.min(1, J.camK + dt * 0.2); return true; }
    if (st === 'unscrew') { const u = Math.min(1, (t - J.t0) / 1.1), pd = u < 0.2 ? -u / 0.2 * 0.06 : u < 0.6 ? -0.06 : -0.06 + (u - 0.6) / 0.4 * 0.16; L.position.y = M.lidY + pd; L.rotation.y = -opEase((u - 0.15) / 0.45) * Math.PI * 0.5; G.rotation.z *= 0.8; G.position.y = 0.04;
      joint.position.y = JY + (u > 0.6 ? Math.abs(Math.sin(t * 40)) * 0.04 : 0); if (u >= 1) sj3Pop(); return true; }
    if (st === 'pop') { const u = t - J.t0;
      // the cap shoots off
      if (L.visible) { J.lv2 = J.lv2 || new THREE.Vector3(1.6, 8, -2.2); L.position.addScaledVector(J.lv2, dt); J.lv2.y -= 14 * dt; L.rotation.x += dt * 9; L.rotation.z += dt * 5; if (L.position.y < -6) L.visible = false; }
      // the joint pops out: up, end over end, lights at the top, then hangs there smoking
      const tj = u - 0.12;
      if (tj > 0) { const v0 = 6.4, gr = 9, fl = Math.min(tj, 0.72), y = JY + v0 * fl - 0.5 * gr * fl * fl, h = opEase((tj - 0.72) / 0.6), hy = JY + v0 * 0.72 - 0.5 * gr * 0.5184, hov = 3.05;
        const drift = opEase((tj - 1.45) / 0.7);
        joint.position.set(drift * 1.9, (tj < 0.72 ? y : hy + (hov - hy) * h) - drift * 1.05 + Math.sin(t * 1.8) * 0.04 * h, -drift * 0.7);
        const spin = Math.min(tj, 0.72) * 10.5, rest = Math.PI * 0.42; joint.rotation.z = tj < 0.72 ? spin : spin + (rest + Math.PI * 2 - (spin % (Math.PI * 2)) - 0) * h * 0 + (rest - (spin % (Math.PI * 2))) * h; joint.rotation.x = Math.sin(t * 1.3) * 0.08 * h;
        if (tj > 0.68 && !M.lit) { M.lit = true; ember.visible = true; ember.updateMatrixWorld(true); ember.getWorldPosition(ep); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, s = 0.4 + Math.random() * 1.4; sj3Spark(ep.x, ep.y, ep.z, Math.cos(a) * s, Math.random() * 2, Math.sin(a) * s, 0.4 + Math.random() * 0.5); } try { sfx.click && sfx.click(); } catch (e) {} }
        if (tj > 1.45 && !M.puff) { M.puff = true; for (const s of J.smoke) { if (s.life > 0) continue; s.s.position.set((Math.random() - 0.5) * 0.8, 3.0 + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.5); s.v.set((Math.random() - 0.5) * 1.6, (Math.random() - 0.3) * 1.2, (Math.random() - 0.5) * 1.2); s.max = s.life = 1.8 + Math.random(); s.spin = (Math.random() - 0.5) * 2; s.s.visible = true; } }
        if (M.lit) { const fl2 = 0.75 + Math.sin(t * 13) * 0.12 + Math.sin(t * 29) * 0.08; M.ember.light.intensity = 1.6 * fl2; M.ember.glow.material.opacity = 0.7 * fl2; M.wT -= dt; if (M.wT <= 0) { M.wT = 0.07; ember.getWorldPosition(ep); opWisp(ep, 1); } } }
      J.inner.intensity = Math.max(1.2, 6 * Math.exp(-u * 2)); J.ring.material.opacity = 0.6 + 0.6 * Math.exp(-u * 1.5); J.shake = Math.max(0, J.shake - dt * 2.5);
      const cv = J.camV || (J.camV = { y: 0, d: 0, l: 0 }), ck = opEase(tj / 0.8); if (!OP.item) { cv.l = 1.35 * ck; cv.d = 2.2 * ck; cv.y = 0.3 * ck; } return true; }
    return false; };
}
/* ----------------------------------------------------------------- THE CASE: faces you, latches, lid, full of packs */
function opCasePrep(M) { if (M.own) return; const L = M.lid, HB = M.HB;
  const _r = M.reset; M.reset = () => { _r(); if (M.fill) { M.base.remove(M.fill); M.fill = null; } for (const p of M.pkgs) p.visible = true; M.c1 = M.c2 = false; M.doneT = false; };
  M.own = (dt, t) => { const J = SJ3, G = M.g, st = J.state;
    if (st === 'idle') { G.rotation.y = -0.12 + Math.sin(t * 0.6) * 0.13; G.position.y = Math.sin(t * 1.4) * 0.025 + 0.03; G.rotation.x = 0; J.inner.intensity = 0.3; if (Math.random() < dt * 5) sj3Spark((Math.random() - 0.5) * 3, 0.1, (Math.random() - 0.5) * 2.4, 0, 0.5 + Math.random() * 0.5, 0, 2); return true; }
    if (st === 'charge') { const k = J.lv / 3; G.rotation.y += (0 - G.rotation.y) * Math.min(1, dt * 5); G.position.set((Math.random() - 0.5) * 0.008 * J.beat, 0.03 + J.beat * J.beat * 0.12, 0); G.rotation.x = -J.beat * J.beat * 0.035;
      M.latch(Math.abs(Math.sin(t * 22)) * 0.07 * (0.3 + k)); L.rotation.x = -J.beat * 0.025; J.inner.position.y = HB + 0.1; J.beat = Math.max(0, J.beat - dt * 2.6);
      J.inner.intensity += ((0.6 + J.lv * 0.8 + J.beat * 2.5) - J.inner.intensity) * Math.min(1, dt * 10); J.ring.material.opacity = 0.45 + J.lv * 0.1 + J.beat * 0.35; return true; }
    if (st === 'unscrew') { const u = Math.min(1, (t - J.t0) / 1.4); G.rotation.y *= 0.85; G.position.set(0, 0.03, 0); G.rotation.x = 0;
      const a = opBack(opK(0, 0.28, u)), b = opBack(opK(0.3, 0.58, u)); M.latches[0].rotation.x = a * 1.35; M.latches[1].rotation.x = b * 1.35;
      if (a > 0.5 && !M.c1) { M.c1 = true; try { sfx.click && sfx.click(); } catch (e) {} } if (b > 0.5 && !M.c2) { M.c2 = true; try { sfx.click && sfx.click(); } catch (e) {} }
      const c = opEase(opK(0.66, 1, u)); L.rotation.x = -c * 0.13 + (c > 0 && c < 1 ? Math.sin(t * 40) * 0.006 : 0); J.inner.intensity += ((1.5 + c * 4) - J.inner.intensity) * Math.min(1, dt * 6);
      const cv = J.camV || (J.camV = { y: 0, d: 0, l: 0 }); cv.y = 0.4 * opEase(u); cv.d = -0.7 * opEase(u); if (u >= 1) sj3Pop(); return true; }
    if (st === 'pop') { const u = t - J.t0, e = opEase(u / 1.3); L.rotation.x = -0.13 - e * 1.82 - Math.sin(Math.min(1, u / 1.3) * Math.PI) * 0.06; J.inner.intensity = 1.5 + 3 * Math.sin(Math.min(1, u / 0.8) * Math.PI / 2);
      // the packs inside pop up out of the foam, front row first, then bob
      if (M.fill) M.fill.children.forEach((p, i) => { const q = opBack(opK(0.55 + p.userData.row * 0.12 + p.userData.k * 0.25, 1.05 + p.userData.row * 0.12 + p.userData.k * 0.25, u)); p.position.y = p.userData.y0 + q * 0.2 + Math.sin(t * 2.4 + i) * 0.012 * q; p.rotation.z = p.userData.rz + Math.sin(t * 3 + i * 1.7) * 0.03 * q; });
      if (u > 0.6 && u < 1.6 && Math.random() < dt * 30) sj3Spark((Math.random() - 0.5) * 2.6, HB + 0.5, (Math.random() - 0.5) * 1.6, 0, 0.4 + Math.random() * 0.8, 0, 1);
      const cv = J.camV || (J.camV = { y: 0, d: 0, l: 0 }); cv.y = 0.4 + e * 1.8; cv.d = -0.7 - e * 0.9; cv.l = e * 0.1;
      if (u > 2.3 && !M.doneT) { M.doneT = true; const f = J.onDone; J.onDone = null; if (f) f(); } return true; }
    return false; };
}
// one 3D package per pack in the case, the same packaging art as its card (pkgFor: mylar / pouch / gummy box / cart box)
function opPackTex(type, seed) { const k = type + seed; if (OP.texs[k]) return OP.texs[k]; const t = new THREE.CanvasTexture(pkgCanvas(type, seed)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (OP.texs[k] = t); }
function opPack(it, i) { const p = pkgFor(it), tex = opPackTex(p.type, (p.seed + i * 5) % 97), box = p.type === 'gummy' || p.type === 'cart', th = box ? 0.16 : 0.045;
  const side = new THREE.MeshStandardMaterial({ color: p.type === 'pouch' ? 0xd9d2c0 : p.type === 'gummy' ? 0xffd34a : p.type === 'cart' ? 0x2a2140 : 0x14161b, roughness: 0.45, metalness: p.type === 'mylar' ? 0.45 : 0.1, envMapIntensity: 0.6 });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: p.type === 'mylar' ? 0.35 : 0.5, metalness: p.type === 'cart' ? 0.35 : p.type === 'mylar' ? 0.25 : 0.05, envMapIntensity: 0.7 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, th), [side, side, side, side, face, side]);
  if (!box) { const pos = m.geometry.attributes.position; for (let v = 0; v < pos.count; v++) { const y = pos.getY(v), x = pos.getX(v); pos.setZ(v, pos.getZ(v) * (1 - Math.pow(Math.abs(y) / 0.4, 4) * 0.8) * (1 - Math.pow(Math.abs(x) / 0.3, 6) * 0.5)); } m.geometry.computeVertexNormals(); }   // a pillowy bag, flat at the seals
  return m; }
function opCaseFill(res) { const J = SJ3, M = J.models && J.models.case; if (!M || !res || !res.length) return; if (M.fill) M.base.remove(M.fill); const n = res.length, HB = M.HB;
  const R = n <= 4 ? 1 : n <= 10 ? 2 : n <= 18 ? 3 : 4, C = Math.ceil(n / R), sx = 2.62 / C, w = Math.min(0.66, sx * 0.94), sc = w / 0.6, h = 0.8 * sc, g = new THREE.Group(); M.fill = g; M.base.add(g);
  for (const p of M.pkgs) p.visible = false;
  for (let i = 0; i < n; i++) { const r = Math.floor(i / C), inRow = Math.min(C, n - r * C), c = i % C, m = opPack(res[i].it, i), rowB = R - 1 - r;   // row 0 = front
    const top = HB + 0.16 + (R > 1 ? rowB / (R - 1) : 0) * 0.24 + Math.sin(i * 7.3) * 0.02;
    m.scale.setScalar(sc); m.position.set((c - (inRow - 1) / 2) * sx, top - h / 2, 0.62 - (r + 0.5) * (1.7 / R)); m.rotation.set(-0.22, Math.sin(i * 3.1) * 0.07, Math.sin(i * 5.7) * 0.05);
    m.userData = { y0: m.position.y, rz: m.rotation.z, row: r, k: c / Math.max(1, C) }; g.add(m); }
}
// after the lid: the cards tear and flip the regular way, with the open case still up there
function opCaseDone() { const ov = BKV.ov; if (!ov || ov.classList.contains('open')) return; ov.classList.add('d3open'); bkPacks(); const cv = ov.querySelector('.bk3c'); if (cv && BKV.d3) sj3Loop(cv); }

/* ----------------------------------------------------------------- wiring */
{ const _rs = sj3Reset; sj3Reset = function (id) { opClear(); const J = SJ3; if (J.models) { if (J.models.grinder) opGrinderPrep(J.models.grinder); if (J.models.tube) opTubePrep(J.models.tube); if (J.models.case) opCasePrep(J.models.case); } J.kiefOn = false; if (J.models && J.models.tube) J.models.tube.puff = false;
  const r = _rs.apply(this, arguments); return r; }; }
{ const _bc = bkCrack; bkCrack = function () { const ov = BKV.ov; if (!ov) return; if (BKV.cracked) return; if (!(BKV.d3 && ov.classList.contains('d3'))) return _bc.apply(this, arguments);
  BKV.cracked = true; try { sfx.click && sfx.click(); } catch (e) {} ov.classList.add('bkgo'); const top = BKV.res.reduce((a, r) => Math.max(a, r.it.r), 0); sj3Run(top, 'bkOv', () => {});
  const fin = () => opCaseDone(); SJ3.onDone = fin;
  // a stalled 3D loop (the scene stopped advancing) never leaves the case stuck; a slow one just keeps going
  let lastT = -1; const chk = () => { if (BKV.ov !== ov || ov.classList.contains('open')) return; if (!SJ3.manual && SJ3.t === lastT) { opCaseDone(); return; } lastT = SJ3.t; setTimeout(chk, 3000); }; setTimeout(chk, 5000); }; }
{ const _bs = bkShow; bkShow = function () { const r = _bs.apply(this, arguments); try { if (BKV.d3) opCaseFill(BKV.res); } catch (e) { reportError(e); } return r; }; }
{ const st = document.createElement('style'); st.textContent = `#bkOv.d3 .bko-case{cursor:pointer}#bkOv.d3 .bk3c{width:840px;height:600px}
#bkOv.d3.open .bko-case{opacity:1;height:auto;overflow:visible;transform:none;margin:-70px 0 -60px;pointer-events:none}#bkOv.d3.open .bk3c{width:560px;height:400px;transition:width .6s,height .6s}
#pkOv.sj3{background:radial-gradient(circle at 50% 40%,#141a24,#040508) #040508}#pkOv.sj3.sj3-done .pko-pack{position:relative;opacity:1;pointer-events:none}#pkOv.sj3.sj3-done .pko-tip{display:none}#pkOv.sj3.sj3-done .pko-in{display:grid;grid-template-columns:auto auto;align-items:center;column-gap:10px;max-width:none}#pkOv.sj3.sj3-done .pko-in>small{grid-column:1/3}#pkOv.sj3.sj3-done .pko-pack{grid-column:1;grid-row:2}#pkOv.sj3.sj3-done .pko-res{grid-column:2;grid-row:2}
#pkOv.sj3.sj3-done .pko-res{text-align:center;width:320px}#pkOv.sj3.sj3-done .pko-acts{display:flex;gap:10px;justify-content:center;width:100%}#pkOv.sj3.sj3-done .pko-acts .btn{flex:1;min-width:0;margin:0}`; document.head.appendChild(st); }
window.OP_GET = () => OP;
