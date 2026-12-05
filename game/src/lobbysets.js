/* lobbysets.js - 1.2.149: every lobby gets its own place (owner: "similar to the main screen but a different location and
   different depending on the mode"). The main menu back room is untouched; the lobby squad (lobbyroom.js LR) is moved
   into one of four sets built beside the room inside MD.g (same layer MD_L, same render wrapper):
     mp  THE ARMORY   - a cold concrete bunker: gun racks, a lit map table, strip lights, sandbags, a red exit lamp
     z   THE WARD     - an abandoned hospital ward: stained tiles, rusted beds, torn curtains, a sick flickering tube,
                        moonlight through a boarded window
     br  THE LOOKOUT  - a wooden deck on a cliff at dusk: the island and the purple cloud over the sea, string lights
     hh  THE BARN     - a grow barn at night: plants under warm lamps, hay, a plywood barricade, a lantern
   While a set shows, every other child of MD.g is hidden (their lights too), LR's own lamp/mat are hidden, LR.g is moved so
   your squad stands at the set's mark, the camera uses the set's view and the scene fog / background are the set's.
   Leaving the lobby cuts straight back to the menu view (MD.vk = 0). window.LS_GET / LS_FORCE(kind) for tests. */
const LS = { sets: {}, cur: null, hidden: [], force: null };
const LS_OFF = { mp: 40, z: 70, br: 100, hh: 130 };   // x offset of each set inside MD.g (the back room spans -3.5..4.5)
const LS_CAM = { p: [-0.12, 1.38, 4.15], l: [-0.02, 1.02, 0], fov: 46 };   // same framing as the back-room lobby, so the panels fit

function lsKind() {
  if (LS.force) return LS.force;
  if (typeof curScreen === 'undefined' || !MD.lob) return null;
  if (curScreen !== 'lobby') return MT_SCR.includes(curScreen) || curScreen === 'menu' ? (LS.last || 'mp') : null;   // 1.2.158: menus use the last lobby's room
  if (typeof ZL !== 'undefined' && ZL.on) return LS.last = 'z';
  if (typeof BRLOB !== 'undefined' && BRLOB.on) return LS.last = 'br';
  if (typeof HHL !== 'undefined' && HHL.on) return LS.last = 'hh';
  return LS.last = 'mp';
}

/* ---------- small kit */
function lsKit(g) {
  const B = (w, h, d, x, y, z, m, ry) => mdBox(g, w, h, d, x, y, z, m, ry || 0);
  const C = (rt, rb, h, x, y, z, m, seg, rz) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), m); o.position.set(x, y, z); if (rz) o.rotation.z = rz; g.add(o); return o; };
  const P = (w, h, x, y, z, m, ry, rx) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, 0); g.add(o); return o; };
  return { B, C, P };
}
function lsTex(w, h, f, rep) { const t = mdCanvas(w, h, f); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function lsGrime(x, w, h, n, col, seed) { const r = mdRand(seed || 3); for (let i = 0; i < n; i++) { const px = r() * w, py = r() * h, rr = 10 + r() * 60, g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); } }
function lsSign(txt, sub, bg, fg, w = 512, h = 160) {
  return mdCanvas(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * 0.42}px "Bahnschrift Condensed","Oswald","Arial Narrow",sans-serif`; x.fillText(txt, w / 2, h * (sub ? 0.4 : 0.52));
    if (sub) { x.font = `600 ${h * 0.16}px "Bahnschrift Condensed","Arial Narrow",sans-serif`; x.globalAlpha = 0.7; x.fillText(sub, w / 2, h * 0.76); } lsGrime(x, w, h, 14, 'rgba(0,0,0,.35)', 9); });
}
function lsRifle(g, x, y, z, ry, rz, metal, wood) {   // a simple rifle silhouette for racks: stock, receiver, barrel, mag, rail
  const r = new THREE.Group(); r.position.set(x, y, z); r.rotation.set(0, ry || 0, rz || 0); g.add(r);
  const b = (w, h, d, px, py, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, 0); r.add(o); };
  b(0.34, 0.07, 0.045, 0, 0, metal); b(0.22, 0.09, 0.04, -0.27, -0.015, wood || metal); b(0.36, 0.022, 0.022, 0.34, 0.015, metal);
  b(0.05, 0.13, 0.035, 0.05, -0.09, metal); b(0.045, 0.08, 0.03, -0.09, -0.07, metal); b(0.22, 0.015, 0.03, 0.04, 0.045, metal);
  return r;
}
function lsLeafTex() {
  if (LS.leaf) return LS.leaf;
  return (LS.leaf = mdCanvas(256, 256, (x, w, h) => { x.translate(128, 236); x.fillStyle = '#3d6a2a'; x.strokeStyle = '#21391a'; x.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { const L = 210 * (1 - Math.abs(i) * 0.16); x.save(); x.rotate(i * 0.36); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.17, -L * 0.5, 0, -L); x.quadraticCurveTo(-L * 0.17, -L * 0.5, 0, 0); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(160,200,120,.35)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L * 0.95); x.stroke(); x.strokeStyle = '#21391a'; x.restore(); } }));
}
function lsPlant(g, x, z, s, mat) {   // a potted plant: pot, stem, crossed fan-leaf cards in a few tiers
  const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s || 1); g.add(p);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.26, 14), mdM(0x1b1c1c, 0.85)); pot.position.y = 0.13; p.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 14), mdM(0x1a120b, 1)); soil.position.y = 0.25; p.add(soil);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.9, 6), mdM(0x3b5a24, 0.8)); stem.position.y = 0.7; p.add(stem);
  const r = mdRand(Math.floor(x * 97 + z * 31 + 500));
  for (let t = 0; t < 4; t++) for (let k = 0; k < 3; k++) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.42 - t * 0.07, 0.42 - t * 0.07), mat); const a = k * 2.1 + t * 0.7 + r();
    q.position.set(Math.cos(a) * 0.12, 0.42 + t * 0.2, Math.sin(a) * 0.12); q.rotation.set(-0.9 + r() * 0.3, a + Math.PI / 2, 0); p.add(q);
  }
  return p;
}

/* ---------- THE ARMORY (mp) */
function lsArmory(g) {
  const { B, C, P } = lsKit(g);
  const conc = mdSurfMat('wall', { color: 0x5d6366, rep: [3, 1.4], bump: 0.05 }), floor = mdSurfMat('floor', { color: 0x464c50, rep: [3, 3], bump: 0.012, rough: 0.85 });
  const steel = mdSurfMat('metal', { color: 0x3a3f43, rough: 0.55, metal: 0.7, bump: 0.01 }), dark = mdM(0x15181a, 0.6, 0.6), olive = mdM(0x3b4128, 0.85);
  B(10, 0.1, 9, 0, -0.05, 0.5, floor); B(10, 3.6, 0.3, 0, 1.8, -2.6, conc); B(0.3, 3.6, 9, -4.2, 1.8, 0.5, conc); B(0.3, 3.6, 9, 4.2, 1.8, 0.5, conc); B(10, 0.2, 9, 0, 3.6, 0.5, mdM(0x2a2e31, 0.95));
  for (const x of [-2.6, 2.6]) { B(0.45, 3.6, 0.45, x, 1.8, -2.3, conc); }
  for (const z of [-1.2, 1.2]) B(10, 0.22, 0.18, 0, 3.4, z, steel);   // ceiling beams
  // the gun wall: pegboard panel with rifles
  const peg = lsTex(512, 256, (x, w, h) => { x.fillStyle = '#23272a'; x.fillRect(0, 0, w, h); x.fillStyle = '#0b0c0d'; for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 2.2, 0, 7); x.fill(); } lsGrime(x, w, h, 20, 'rgba(0,0,0,.3)', 4); });
  P(3.6, 1.5, -1.2, 1.75, -2.44, mdM(0xffffff, 0.8, 0.2, { map: peg }));
  for (let i = 0; i < 6; i++) lsRifle(g, -2.7 + i * 0.6, 1.75, -2.38, 0, Math.PI / 2, dark, mdM(0x24261f, 0.8));
  for (let i = 0; i < 6; i++) B(0.05, 0.05, 0.12, -2.7 + i * 0.6, 1.4, -2.38, steel);
  // lockers on the right
  for (let i = 0; i < 4; i++) { const lk = B(0.55, 2.0, 0.5, 1.9 + i * 0.58, 1.0, -2.2, mdM(0x2e3a3f, 0.5, 0.6)); B(0.02, 0.5, 0.01, 1.9 + i * 0.58 + 0.2, 1.1, -1.94, steel); for (let v = 0; v < 3; v++) B(0.3, 0.02, 0.01, 1.9 + i * 0.58, 1.8 - v * 0.05, -1.94, dark); }
  // map table to the right of the squad, lit from above
  const map = lsTex(512, 384, (x, w, h) => { x.fillStyle = '#0a1a14'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(90,200,140,.25)'; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    const r = mdRand(77); x.strokeStyle = 'rgba(120,230,170,.6)'; x.lineWidth = 2; for (let k = 0; k < 9; k++) { x.strokeRect(r() * w * 0.8, r() * h * 0.8, 20 + r() * 80, 20 + r() * 60); }
    x.fillStyle = 'rgba(230,80,60,.8)'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(r() * w, r() * h, 5, 0, 7); x.fill(); } x.fillStyle = 'rgba(150,240,190,.7)'; x.font = '600 18px monospace'; x.fillText('SECTOR 4 · KILLHOUSE', 14, h - 14); });
  B(1.6, 0.08, 1.0, 1.75, 0.86, -1.0, steel); for (const [dx, dz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) B(0.06, 0.86, 0.06, 1.75 + dx, 0.43, -1.0 + dz, dark);
  P(1.5, 0.9, 1.75, 0.905, -1.0, new THREE.MeshBasicMaterial({ map, toneMapped: false, color: 0x9fb8ac }), 0, -Math.PI / 2);
  // ammo crates + sandbags on the left
  const crate = lsTex(256, 128, (x, w, h) => { x.fillStyle = '#3b4128'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8c4a8'; x.font = '700 30px monospace'; x.fillText('7.62 · 840', 20, 60); x.font = '600 16px monospace'; x.fillText('LOT 0461  ASHFALL ARMS', 20, 92); lsGrime(x, w, h, 10, 'rgba(0,0,0,.4)', 5); });
  const cm = mdM(0xffffff, 0.85, 0, { map: crate });
  B(0.8, 0.45, 0.5, -2.6, 0.225, -0.6, cm); B(0.8, 0.45, 0.5, -2.5, 0.675, -0.62, cm, 0.08); B(0.8, 0.45, 0.5, -1.7, 0.225, -1.4, cm, -0.2);
  const bag = mdM(0x7a6c4e, 0.95);
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), bag); s.scale.set(1, 0.42, 0.62); s.position.set(-3.7 + (i % 4) * 0.5 + (i > 3 ? 0.25 : 0), 0.13 + (i > 3 ? 0.24 : 0), 1.3); g.add(s); }
  // steel door + red exit lamp on the left wall
  B(0.06, 2.1, 1.0, -4.03, 1.05, -0.9, mdM(0x2b3033, 0.5, 0.7)); B(0.05, 0.05, 0.25, -3.98, 1.05, -0.55, steel);
  const exitM = new THREE.MeshBasicMaterial({ map: lsSign('EXIT', '', '#2a0404', '#ff4a3a', 256, 96), toneMapped: false });
  P(0.5, 0.18, -4.03, 2.35, -0.9, exitM, Math.PI / 2);
  const red = new THREE.PointLight(0xff3020, 0.9, 3.2, 2); red.position.set(-3.8, 2.3, -0.9); g.add(red);
  // strip lights (cold) + their light
  const strip = new THREE.MeshBasicMaterial({ color: 0xdfeaff, toneMapped: false });
  for (const x of [-1.8, 1.8]) { B(1.4, 0.04, 0.12, x, 3.45, 0.2, strip); B(1.5, 0.06, 0.18, x, 3.49, 0.2, dark); }
  const sign = new THREE.MeshStandardMaterial({ map: lsSign('ARMORY', 'AUTHORISED CREW ONLY', '#1c2123', '#c9d1d4'), roughness: 0.8 });
  P(1.4, 0.44, 1.3, 2.5, -2.44, sign);
  const key = new THREE.SpotLight(0xd6e4ff, 2.4, 9, 0.7, 0.8, 2); key.position.set(0.5, 3.3, 1.4); key.target.position.set(0, 0.8, 0); g.add(key, key.target);
  const tbl = new THREE.SpotLight(0x9fd8ff, 1.6, 4, 0.5, 0.6, 2); tbl.position.set(1.75, 2.9, -1.0); tbl.target.position.set(1.75, 0.9, -1.0); g.add(tbl, tbl.target);
  const fill = new THREE.HemisphereLight(0x8ea4bf, 0x1a1c1e, 0.75); g.add(fill);
  for (const x of [-1.8, 1.8]) { const pl = new THREE.PointLight(0xcfe0ff, 1.3, 7, 2); pl.position.set(x, 3.1, 0.2); g.add(pl); }
  return { key, fog: new THREE.FogExp2(0x1a222b, 0.045), bg: new THREE.Color(0x05070a),
    tick(t) { red.intensity = 0.7 + Math.sin(t * 2.2) * 0.25; } };
}

/* ---------- THE WARD (z) */
function lsWard(g) {
  const { B, C, P } = lsKit(g);
  const tile = lsTex(512, 512, (x, w, h) => { x.fillStyle = '#58655c'; x.fillRect(0, 0, w, h); x.fillStyle = '#8d9c8f'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = mdRand(i * 9 + j)(); x.fillStyle = `rgb(${130 + v * 20},${146 + v * 18},${132 + v * 16})`; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); }
    lsGrime(x, w, h, 40, 'rgba(40,36,20,.35)', 12); x.fillStyle = 'rgba(30,22,10,.5)'; for (let k = 0; k < 16; k++) { const r = mdRand(k + 40); x.fillRect(r() * w, r() * h * 0.3 + h * 0.6, 2 + r() * 3, 30 + r() * 120); } }, [3, 1.2]);
  const lino = lsTex(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2d302a' : '#4a4c42'; x.fillRect(i * 64, j * 64, 64, 64); } lsGrime(x, w, h, 50, 'rgba(10,8,4,.55)', 21); x.fillStyle = 'rgba(70,6,6,.6)'; const r = mdRand(5); for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(r() * w, r() * h, 20 + r() * 50, 8 + r() * 20, r() * 3, 0, 7); x.fill(); } }, [3, 3]);
  const wallM = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.55 }), rust = mdSurfMat('metal', { color: 0x6b5b4a, rough: 0.7, metal: 0.5 }), sheet = mdM(0x8a8a80, 0.95), dark = mdM(0x1c1d1b, 0.8, 0.3);
  B(10, 0.1, 9, 0, -0.05, 0.5, new THREE.MeshStandardMaterial({ map: lino, roughness: 0.7 })); B(10, 3.4, 0.3, 0, 1.7, -2.6, wallM); B(0.3, 3.4, 9, -4.2, 1.7, 0.5, wallM); B(0.3, 3.4, 9, 4.2, 1.7, 0.5, wallM); B(10, 0.2, 9, 0, 3.4, 0.5, mdM(0x3a3d36, 0.95));
  // beds: frame, mattress, sheet; one on its side
  const bed = (x, z, ry, tilt) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.set(0, ry, tilt || 0); g.add(b); const add = (w, h, d, px, py, pz, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); b.add(o); };
    add(0.9, 0.04, 1.9, 0, 0.55, 0, rust); for (const [dx, dz] of [[-0.43, -0.93], [0.43, -0.93], [-0.43, 0.93], [0.43, 0.93]]) add(0.04, 0.55, 0.04, dx, 0.27, dz, rust);
    add(0.9, 0.5, 0.04, 0, 0.8, -0.95, rust); add(0.86, 0.14, 1.8, 0, 0.64, 0, sheet); add(0.88, 0.04, 1.2, 0.02, 0.73, 0.3, mdM(0x6f7466, 0.95)); };
  bed(-2.6, -1.3, 0.05); bed(2.7, -1.2, -0.08); bed(-1.4, -2.0, Math.PI / 2 + 0.2, 0);
  // curtain rail + torn curtains
  const cur = lsTex(256, 512, (x, w, h) => { x.fillStyle = '#5f7a72'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 6, h); } lsGrime(x, w, h, 18, 'rgba(30,20,10,.5)', 33); x.globalCompositeOperation = 'destination-out'; const r = mdRand(8); for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(r() * w, h); x.lineTo(r() * w, h * (0.4 + r() * 0.5)); x.lineTo(r() * w, h); x.fill(); } });
  const curM = new THREE.MeshStandardMaterial({ map: cur, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.95 });
  C(0.015, 0.015, 3.6, 1.6, 2.7, -0.2, rust, 6, Math.PI / 2); P(1.4, 2.2, 0.95, 1.6, -0.2, curM, 0.06); P(1.0, 2.2, 3.0, 1.6, -0.25, curM, -0.1);
  // the boarded window: moonlight in thin slits
  B(2.0, 1.5, 0.05, -1.0, 1.9, -2.42, new THREE.MeshBasicMaterial({ color: 0x6f86b8, toneMapped: false }));
  const plank = mdM(0x3a2c1f, 0.9);
  for (let i = 0; i < 6; i++) B(2.2, 0.2, 0.06, -1.0, 1.3 + i * 0.24 + (i % 2) * 0.02, -2.37, plank, 0).rotation.z = (i % 2 ? 0.05 : -0.04);
  const moon = new THREE.SpotLight(0x7f9cd9, 1.6, 9, 0.5, 0.9, 1.5); moon.position.set(-1.0, 2.3, -3.6); moon.target.position.set(-0.2, 0, 0.8); g.add(moon, moon.target);
  // IV stand, wheelchair-ish chair, papers
  C(0.012, 0.012, 1.8, 1.1, 0.9, -1.7, rust, 6); C(0.2, 0.2, 0.02, 1.1, 0.02, -1.7, rust, 10); B(0.12, 0.18, 0.04, 1.16, 1.65, -1.7, mdM(0xb8c0b0, 0.4, 0, { transparent: true, opacity: 0.7 }));
  const paper = mdM(0xa9a690, 0.95); const r = mdRand(61); for (let i = 0; i < 14; i++) { const p = P(0.21, 0.29, -3 + r() * 6, 0.006 + i * 0.0005, -1.8 + r() * 3, paper, r() * 6, -Math.PI / 2); p.rotation.order = 'YXZ'; }
  const sign = new THREE.MeshStandardMaterial({ map: lsSign('WARD C', 'ISOLATION · NO ENTRY', '#c9cbbf', '#3a1010'), roughness: 0.8 });
  P(1.2, 0.38, 2.2, 2.6, -2.44, sign);
  // the tube that flickers
  const tubeM = new THREE.MeshBasicMaterial({ color: 0xc9f2c6, toneMapped: false }); const tubeMesh = B(1.3, 0.05, 0.08, 0.3, 3.25, 0.4, tubeM); B(1.4, 0.06, 0.16, 0.3, 3.3, 0.4, dark);
  const tube = new THREE.PointLight(0xb8f0b0, 1.6, 7, 2); tube.position.set(0.3, 3.0, 0.6); g.add(tube);
  const key = new THREE.SpotLight(0xcfe8c8, 1.4, 7, 0.65, 0.9, 2); key.position.set(0.6, 3.1, 1.6); key.target.position.set(0, 0.9, 0); g.add(key, key.target);
  g.add(new THREE.HemisphereLight(0x6a8072, 0x1a1712, 0.6));
  return { key, fog: new THREE.FogExp2(0x18221a, 0.05), bg: new THREE.Color(0x030504),
    tick(t) { const f = Math.sin(t * 37) > 0.93 || (t % 5.3 < 0.18 && Math.sin(t * 90) > 0) ? 0.12 : 1; tube.intensity = 1.6 * f; key.intensity = 1.4 * (0.4 + f * 0.6); tubeM.color.setRGB(0.79 * f, 0.95 * f, 0.78 * f); } };
}

/* ---------- THE LOOKOUT (br) */
function lsLookout(g) {
  const { B, C, P } = lsKit(g);
  const planks = lsTex(512, 512, (x, w, h) => { const r = mdRand(14); for (let i = 0; i < 8; i++) { const v = 70 + r() * 30; x.fillStyle = `rgb(${v},${v * 0.72},${v * 0.5})`; x.fillRect(0, i * 64, w, 62); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, i * 64 + 62, w, 2); for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(30,18,8,${r() * 0.3})`; x.fillRect(r() * w, i * 64 + r() * 60, 40 + r() * 140, 1); } } lsGrime(x, w, h, 20, 'rgba(10,6,2,.4)', 2); }, [3, 3]);
  const wood = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 }), post = mdM(0x3d2a1a, 0.85), dark = mdM(0x161210, 0.9);
  B(10, 0.16, 7, 0, -0.08, 1.2, wood);
  // the view: a big backdrop - dusk sky, the sea, the island, the purple cloud
  const sky = mdCanvas(2048, 1024, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b0a1a'); gr.addColorStop(0.35, '#2a1838'); gr.addColorStop(0.55, '#6a2c3a'); gr.addColorStop(0.64, '#b0503a'); gr.addColorStop(0.66, '#1a1c28'); gr.addColorStop(1, '#05060b'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = mdRand(19); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.6})`; x.fillRect(r() * w, r() * h * 0.35, 1.5, 1.5); }
    for (let i = 0; i < 26; i++) { const cx = w * 0.55 + (r() - 0.5) * 520, cy = h * 0.3 + (r() - 0.5) * 90, rr = 60 + r() * 110, cg = x.createRadialGradient(cx, cy, 0, cx, cy, rr); cg.addColorStop(0, 'rgba(150,90,190,.45)'); cg.addColorStop(1, 'rgba(90,40,120,0)'); x.fillStyle = cg; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    x.fillStyle = '#0d0e14'; x.beginPath(); x.moveTo(w * 0.22, h * 0.66); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(w * (0.22 + u * 0.62), h * (0.66 - Math.sin(u * Math.PI) * 0.07 - Math.sin(u * 23) * 0.006 - (u > 0.6 && u < 0.66 ? 0.03 : 0))); } x.lineTo(w * 0.84, h * 0.66); x.fill();
    x.fillStyle = 'rgba(255,200,120,.8)'; for (let i = 0; i < 14; i++) x.fillRect(w * (0.3 + r() * 0.45), h * (0.62 + r() * 0.03), 2, 2);
    x.fillStyle = 'rgba(220,120,70,.25)'; for (let j = 0; j < 40; j++) x.fillRect(w * (0.25 + r() * 0.5), h * (0.67 + r() * 0.3), 30 + r() * 120, 1.5); });
  const back = P(90, 45, 0, 10, -40, new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, fog: false }));
  // railing along the deck's edge + posts
  for (let i = 0; i < 9; i++) B(0.12, 1.1, 0.12, -4 + i, 0.55, -2.2, post);
  B(8.4, 0.08, 0.1, 0, 1.08, -2.2, post); B(8.4, 0.06, 0.06, 0, 0.6, -2.2, post);
  // string lights hanging along the rail
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false });
  for (let i = 0; i < 22; i++) { const u = i / 21, x = -4 + u * 8, y = 2.3 - Math.sin(u * Math.PI * 3 % Math.PI) * 0.25; const s = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), bulbM); s.position.set(x, y, -2.25); g.add(s); }
  for (const x of [-4, 4]) B(0.1, 2.5, 0.1, x, 1.25, -2.25, post);
  // the hut wall on the left with a warm window, crates, a weed balloon tied to the rail
  B(0.2, 2.8, 3.6, -3.9, 1.4, 0.8, wood); B(0.04, 0.8, 1.0, -3.79, 1.5, 0.6, new THREE.MeshBasicMaterial({ color: 0xffa858, toneMapped: false }));
  for (const [dx, dy] of [[0, -0.42], [0, 0.42]]) B(0.08, 0.06, 1.1, -3.76, 1.5 + dy, 0.6, post);
  const cr = mdM(0x5a4128, 0.9); B(0.7, 0.55, 0.7, 2.7, 0.275, -1.2, cr, 0.3); B(0.55, 0.45, 0.55, 2.9, 0.78, -1.15, cr, -0.2); B(0.9, 0.5, 0.6, -2.4, 0.25, -1.4, cr, 0.1);
  const bal = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 14), mdM(0x6a3a8c, 0.4, 0.1, { emissive: 0x24103a })); bal.scale.set(1, 1.2, 1); bal.position.set(3.3, 3.1, -2.6); g.add(bal);
  const rope = C(0.004, 0.004, 2.1, 3.3, 1.95, -2.4, dark, 4); rope.rotation.x = 0.1;
  const sun = new THREE.DirectionalLight(0xff9a5a, 1.1); sun.position.set(-6, 3, -12); sun.target.position.set(0, 0, 0); g.add(sun, sun.target);
  const key = new THREE.SpotLight(0xffd2a0, 1.6, 8, 0.7, 0.9, 2); key.position.set(-0.6, 3.2, 1.8); key.target.position.set(0, 0.9, 0); g.add(key, key.target);
  const glow = new THREE.PointLight(0xffa050, 0.9, 4, 2); glow.position.set(-3.5, 1.5, 0.6); g.add(glow);
  const hemi = new THREE.HemisphereLight(0x6c4e86, 0x1c1210, 0.42); g.add(hemi);
  return { key, sun, back, hemi, bulbM, fog: new THREE.FogExp2(0x2a1828, 0.02), bg: new THREE.Color(0x120c18),
    tick(t) { bal.position.y = 3.1 + Math.sin(t * 0.8) * 0.06; bal.rotation.z = Math.sin(t * 0.6) * 0.05; } };
}

/* ---------- THE BARN (hh) */
function lsBarn(g) {
  const { B, C, P } = lsKit(g);
  const boards = lsTex(512, 512, (x, w, h) => { const r = mdRand(27); for (let i = 0; i < 8; i++) { const v = 52 + r() * 24; x.fillStyle = `rgb(${v},${v * 0.75},${v * 0.52})`; x.fillRect(i * 64, 0, 62, h); x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(i * 64 + 62, 0, 2, h); for (let k = 0; k < 20; k++) { x.fillStyle = `rgba(20,12,6,${r() * 0.35})`; x.fillRect(i * 64 + r() * 60, r() * h, 1, 40 + r() * 160); } } lsGrime(x, w, h, 30, 'rgba(0,0,0,.35)', 8); }, [3, 1.2]);
  const dirt = lsTex(512, 512, (x, w, h) => { x.fillStyle = '#2b2116'; x.fillRect(0, 0, w, h); const r = mdRand(3); for (let i = 0; i < 3000; i++) { const v = 25 + r() * 40; x.fillStyle = `rgba(${v + 15},${v + 5},${v * 0.6},.6)`; x.fillRect(r() * w, r() * h, 2, 2); } for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(190,160,80,${0.15 + r() * 0.25})`; x.beginPath(); const px = r() * w, py = r() * h; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 30, py + (r() - 0.5) * 8); x.stroke(); } }, [3, 3]);
  const wall = new THREE.MeshStandardMaterial({ map: boards, roughness: 0.9 }), beam = mdM(0x2e2014, 0.9), metal = mdSurfMat('metal', { color: 0x4a4a46, rough: 0.6, metal: 0.6 });
  B(10, 0.1, 9, 0, -0.05, 0.5, new THREE.MeshStandardMaterial({ map: dirt, roughness: 1 })); B(10, 3.8, 0.3, 0, 1.9, -2.6, wall); B(0.3, 3.8, 9, -4.2, 1.9, 0.5, wall); B(0.3, 3.8, 9, 4.2, 1.9, 0.5, wall);
  for (const z of [-1.6, 0.4, 2.4]) { B(8.4, 0.22, 0.22, 0, 3.5, z, beam); }
  for (const x of [-2.2, 2.2]) B(0.24, 3.8, 0.24, x, 1.9, -2.3, beam);
  B(10, 0.2, 9, 0, 3.9, 0.5, beam);
  // grow tables with plants under warm lamps (right) and a few on the left
  const leafM = new THREE.MeshStandardMaterial({ map: lsLeafTex(), transparent: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  B(2.2, 0.08, 0.9, 1.9, 0.7, -1.5, mdM(0x5a4630, 0.85)); for (const dx of [-1, 1]) for (const dz of [-0.4, 0.4]) B(0.06, 0.7, 0.06, 1.9 + dx, 0.35, -1.5 + dz, beam);
  for (let i = 0; i < 4; i++) { const p = lsPlant(g, 1.1 + i * 0.55, -1.5 + (i % 2) * 0.15, 0.9, leafM); p.position.y = 0.74; }
  for (let i = 0; i < 3; i++) lsPlant(g, -2.6 + i * 0.6, -1.9 + (i % 2) * 0.25, 1.1, leafM);
  const lampM = new THREE.MeshBasicMaterial({ color: 0xffb060, toneMapped: false });
  for (const x of [1.4, 2.4]) { const sh = C(0.08, 0.26, 0.16, x, 2.4, -1.5, mdM(0x1c1c1c, 0.5, 0.8), 18); sh.material.side = THREE.DoubleSide; const d = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), lampM); d.rotation.x = Math.PI / 2; d.position.set(x, 2.33, -1.5); g.add(d); C(0.004, 0.004, 1.0, x, 2.95, -1.5, metal, 4); }
  const grow = new THREE.SpotLight(0xffa858, 3.2, 6, 0.9, 0.7, 2); grow.position.set(1.9, 2.3, -1.5); grow.target.position.set(1.9, 0.7, -1.5); g.add(grow, grow.target);
  // hay bales, the plywood barricade at the door with moonlight, tools, a lantern on a barrel
  const hay = mdM(0x8a7342, 1); B(1.0, 0.45, 0.55, -2.9, 0.225, 0.6, hay, 0.2); B(1.0, 0.45, 0.55, -2.7, 0.675, 0.5, hay, -0.1); B(1.0, 0.45, 0.55, -1.9, 0.225, 1.4, hay, 1.3);
  const ply = mdM(0x9a8058, 0.85); B(1.3, 1.6, 0.05, -1.0, 0.8, -2.35, ply, 0.06); B(1.1, 1.3, 0.05, 0.25, 0.65, -2.38, ply, -0.04);
  const winM = new THREE.MeshBasicMaterial({ color: 0x5a6e98, toneMapped: false }); B(1.6, 0.6, 0.05, -0.4, 2.6, -2.42, winM);   // the high window, moonlit
  for (let i = 0; i < 3; i++) B(1.7, 0.1, 0.06, -0.4, 2.42 + i * 0.18, -2.38, beam);
  const moon = new THREE.SpotLight(0x8aa4e0, 1.0, 9, 0.5, 0.9, 1.5); moon.position.set(-0.4, 2.8, -3.6); moon.target.position.set(0.2, 0, 1.0); g.add(moon, moon.target);
  for (let i = 0; i < 3; i++) { const t = C(0.015, 0.015, 1.5, 3.6 + i * 0.2, 1.35, -2.4, beam, 6); t.rotation.z = 0.08 * (i - 1); B(0.22, 0.25, 0.03, 3.6 + i * 0.2, 0.55, -2.4, metal); }
  C(0.28, 0.28, 0.8, -3.2, 0.4, -0.6, mdM(0x3a3e36, 0.6, 0.5), 16);
  const lan = mdM(0xffc070, 0.4, 0, { emissive: 0xffa040, emissiveIntensity: 2 }); C(0.06, 0.07, 0.16, -3.2, 0.9, -0.6, lan, 10);
  const lant = new THREE.PointLight(0xffa040, 1.2, 4.5, 2); lant.position.set(-3.2, 1.05, -0.6); g.add(lant);
  const sign = new THREE.MeshStandardMaterial({ map: lsSign('THE HOMESTEAD', 'KEEP THE PLANT ALIVE', '#2a1d10', '#e2c27a'), roughness: 0.9 });
  P(1.5, 0.47, -1.6, 2.55, -2.44, sign);
  const key = new THREE.SpotLight(0xffd8a8, 1.5, 8, 0.7, 0.9, 2); key.position.set(0.4, 3.3, 1.6); key.target.position.set(0, 0.9, 0); g.add(key, key.target);
  const hemi = new THREE.HemisphereLight(0x7a6a50, 0x120c06, 0.6); g.add(hemi); const warm = new THREE.PointLight(0xffb070, 0.9, 7, 2); warm.position.set(0, 2.8, 0.6); g.add(warm);
  return { key, moon, winM, hemi, fog: new THREE.FogExp2(0x2a1e12, 0.045), bg: new THREE.Color(0x070503),
    tick(t) { lant.intensity = 1.1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05; } };
}

const LS_BUILD = { mp: lsArmory, z: lsWard, br: lsLookout, hh: lsBarn };
function lsGet(k) {
  if (LS.sets[k]) return LS.sets[k];
  const g = new THREE.Group(); g.position.set(LS_OFF[k], 0, 0); MD.g.add(g);
  const s = LS_BUILD[k](g); s.g = g;
  s.key.castShadow = true; s.key.shadow.mapSize.set(1024, 1024); s.key.shadow.bias = -0.0008; s.key.shadow.normalBias = 0.02; s.key.shadow.camera.near = 0.3; s.key.shadow.camera.far = 8; s.key.shadow.camera.layers.enable(MD_L);
  g.traverse(o => { o.layers.set(MD_L); if (o.isMesh && !(o.material && o.material.isMeshBasicMaterial)) { o.receiveShadow = true; o.castShadow = o.geometry.type !== 'PlaneGeometry'; } });
  g.visible = false;
  return (LS.sets[k] = s);
}
function lsApply(k) {
  if (k === LS.cur) return;
  for (const c of LS.hidden) c.visible = true; LS.hidden = [];
  for (const id in LS.sets) LS.sets[id].g.visible = false;
  LS.cur = k;
  if (LR.g) LR.g.position.set(0, 0, 0);
  if (!k) return;
  const s = lsGet(k); s.g.visible = true;
  for (const c of MD.g.children) if (c !== s.g && c !== LR.g && c.visible && !Object.values(LS.sets).some(o => o.g === c)) { c.visible = false; LS.hidden.push(c); }
  MD.shN = Math.max(MD.shN || 0, 3);
}
function lsTick() {
  if (!(MD.on && MD.built) || MD.failed) { if (LS.cur) lsApply(null); return; }
  const k = lsKind();
  if (!k && LS.cur) MD.vk = 0;   // straight back to the menu view (no glide through the walls)
  lsApply(k);
  if (!k) return;
  const s = LS.sets[k];
  if (LR.g) {   // move the squad to the set's mark and hide the back room's lamp and mat
    LR.g.position.set(LS_OFF[k] - LR_SLOTS[0][0], 0, -LR_SLOTS[0][1]);
    for (const c of LR.g.children) { const own = LR.sq.some(e => e.group === c) || (LR.blobs && LR.blobs.includes(c)); if (!own) c.visible = false; }
  }
  try { s.tick && s.tick(MD.t); } catch (e) {}
}
const _lsTickW = tick;
tick = function () { const r = _lsTickW.apply(this, arguments); try { lsTick(); } catch (e) { reportError(e); } return r; };
const _lsCam = mdCamera;
mdCamera = function () {
  const r = _lsCam.apply(this, arguments);
  if (!LS.cur) return r;
  const o = MD.g.position, t = MD.t, X = LS_OFF[LS.cur], c = LS_CAM;
  camera.position.set(o.x + X + c.p[0] + Math.sin(t * 0.21) * 0.03 + MD.mx * 0.05, o.y + c.p[1] + Math.sin(t * 0.33) * 0.015 - MD.my * 0.03, o.z + c.p[2]);
  camera.lookAt(_mdV.set(o.x + X + c.l[0] + MD.mx * 0.08, o.y + c.l[1] - MD.my * 0.05, o.z + c.l[2]));
  if (Math.abs(camera.fov - c.fov) > 0.01) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
  return r;
};
const LS_EXP = { mp: 2.1, z: 1.5, br: 1.45, hh: 1.6 };   // 1.2.150: brighter, about as bright as the main menu room
const _lsRender = renderFrame;
renderFrame = function () {
  const s = LS.cur && LS.sets[LS.cur]; if (!s) return _lsRender.apply(this, arguments);
  const f = MD.fog, b = MD.bg, e = MD.expK; MD.fog = s.fog; MD.bg = s.bg; MD.expK = LS_EXP[LS.cur] || 1;
  try { return _lsRender.apply(this, arguments); } finally { MD.fog = f; MD.bg = b; MD.expK = e; }
};
lrProject = function (x, y, z) {   // name tags follow LR.g wherever the squad stands
  LR_POS.set(x, y, z); (LR.g || MD.g).updateMatrixWorld(); (LR.g || MD.g).localToWorld(LR_POS); LR_POS.project(camera);
  return { x: (LR_POS.x * 0.5 + 0.5) * innerWidth, y: (-LR_POS.y * 0.5 + 0.5) * innerHeight, ok: LR_POS.z < 1 };
};
window.LS_GET = () => LS;
window.LS_FORCE = k => { LS.force = k || null; };
