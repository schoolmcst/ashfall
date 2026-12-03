/* ================================================================== THE BACK ROOM (1.2.142)
   The main menu as a dispensary's back room after closing: old CRT tellies on metal racks, the menu itself glowing on the
   big set on the left, security-camera feeds on the stack to the right, a glass counter full of jars, a neon sign, a grow
   light leaking purple through the door, a flickering tube and a red emergency lamp. Our own room and props.
     - The room is its own group on layer MD_L; while it is shown the camera only sees that layer (the map, its sky and its
       lights are skipped without touching them), the fog/background/exposure are swapped in just for that draw.
     - The menu list is real DOM (#mdTv) laid exactly on the 3D screen with a matrix3d homography from the screen's four
       projected corners, so clicks, hover, keyboard and the controller all work as before. Each entry clicks the old tile.
     - The small set under it shows what the highlighted entry is (#mdDesc), the red counter shows your DZ.
     - Setting MENU STYLE: BACK ROOM (default) / CLASSIC (the old tiles over the map). Shown only on the main menu screen.
   window.MD_GET for tests. */
const MD_L = 7;
const MD = { g: null, built: false, on: false, t: 0, mx: 0, my: 0, cams: [], sig: '', hover: null, scr: null, desc: null, led: null, scope: null, lights: {}, fog: null, bg: null };
const MD_ITEMS = [   // [selector, label] in the order they are listed
  ['.cp-tile', 'CAMPAIGN'], ['.cod-tile.primary', 'MULTIPLAYER'], ['.z-tile', 'ZOMBIES'], ['.rj-tile', 'REJOIN MATCH'], ['.br-tile', 'LAST TOKE'],
  ['.hh-tile', 'HOTBOX HORDE'], ['.feat-tile', 'FEATURED'], ['.rg-tile', 'STASH YARD'], ['.cod-tile[data-act="replay"]', 'REPLAY'],
  ['.cod-tile[data-act="settings"]', 'SETTINGS'], ['.cod-tile.exit', 'QUIT']];
const mdWant = () => typeof S !== 'undefined' && S.menuStyle !== 'classic' && typeof G !== 'undefined' && G.state === 'menu' && curScreen === 'menu' && !G.bench && !G.noRender;

/* ---------- textures */
function mdCanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { c, x }; return t; }
function mdRand(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function mdFloorTex() {
  const t = mdCanvas(512, 512, (x, w, h) => { const r = mdRand(7);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const d = (i + j) % 2 ? 34 : 22, v = d + r() * 8; x.fillStyle = `rgb(${v},${v + 3},${v + 2})`; x.fillRect(i * 64, j * 64, 64, 64); }
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); }
    for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 20 + r() * 70); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function mdWallTex(base) {
  const t = mdCanvas(512, 512, (x, w, h) => { const r = mdRand(base.length * 31 + 3);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const o = j % 2 ? 64 : 0; x.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${0.02 + r() * 0.03})`; x.fillRect(i * 128 + o, j * 64, 126, 62); }
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 3; for (let j = 0; j <= 8; j++) { x.beginPath(); x.moveTo(0, j * 64); x.lineTo(w, j * 64); x.stroke(); for (let i = 0; i <= 4; i++) { const o = j % 2 ? 64 : 0; x.beginPath(); x.moveTo(i * 128 + o, j * 64); x.lineTo(i * 128 + o, j * 64 + 64); x.stroke(); } }
    for (let i = 0; i < 26; i++) { const sx = r() * w, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3 + r() * 0.4, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = g; x.fillRect(sx, r() * h * 0.5, 3 + r() * 14, h); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function mdScreenTex(tint) {
  return mdCanvas(256, 192, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.62); g.addColorStop(0, tint); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1); });
}

/* ---------- props */
const mdM = (c, r = 0.8, m = 0, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
function mdBox(g, w, h, d, x, y, z, mat, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; }
function mdCrt(w, h, d, opt = {}) {   // a CRT set facing +z; returns {g, screen, sw, sh} (screen size in local units)
  const g = new THREE.Group(), body = mdM(opt.col || 0x2a2b2c, 0.55, 0.1), dark = mdM(0x0c0c0d, 0.6, 0.2);
  const pw = opt.panel ? w * 0.2 : 0, sw = (w - pw) * 0.8, sh = h * 0.76;
  mdBox(g, w, h, d * 0.55, 0, 0, -d * 0.275 + d * 0.0, body);                       // front shell
  const back = mdBox(g, w * 0.7, h * 0.72, d * 0.5, 0, -h * 0.02, -d * 0.75, body); back.scale.set(1, 1, 1);   // tube housing
  mdBox(g, w * 0.36, h * 0.36, d * 0.3, 0, 0, -d * 1.1, dark);
  // bezel ring
  const bz = (sw + 0.06), bh = (sh + 0.06), cx = -pw / 2;
  mdBox(g, bz, 0.03, 0.03, cx, bh / 2, 0.01, dark); mdBox(g, bz, 0.03, 0.03, cx, -bh / 2, 0.01, dark); mdBox(g, 0.03, bh, 0.03, cx - bz / 2, 0, 0.01, dark); mdBox(g, 0.03, bh, 0.03, cx + bz / 2, 0, 0.01, dark);
  // the glass: a plane bulged a little toward the viewer
  const geo = new THREE.PlaneGeometry(sw, sh, 16, 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (sw / 2), v = p.getY(i) / (sh / 2); p.setZ(i, (1 - u * u * 0.6 - v * v * 0.6) * Math.min(sw, sh) * 0.06); }
  geo.computeVertexNormals();
  const tex = opt.tex || mdScreenTex('#1c2a24');
  const scr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x050706, roughness: 0.42, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opt.glow || 1 }));
  scr.position.set(cx, 0, 0.0); g.add(scr);
  if (opt.panel) {   // control panel: knobs, a speaker grille
    const px = w / 2 - pw / 2 - 0.02; mdBox(g, pw * 0.8, h * 0.8, 0.02, px, 0, 0.005, mdM(0x1b1c1d, 0.7, 0.2));
    for (let k = 0; k < 3; k++) { const kn = new THREE.Mesh(new THREE.CylinderGeometry(pw * 0.16, pw * 0.18, 0.05, 18), mdM(0x9a9a96, 0.35, 0.8)); kn.rotation.x = Math.PI / 2; kn.position.set(px, h * 0.28 - k * h * 0.17, 0.03); g.add(kn); }
    for (let k = 0; k < 6; k++) mdBox(g, pw * 0.6, 0.008, 0.01, px, -h * 0.2 - k * 0.03, 0.02, dark);
  }
  return { g, screen: scr, sw, sh, cx, tex };
}
function mdJar(g, x, y, z, s, r) {
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 0.16 * s, 18, 1, true), mdM(0xcfe8e0, 0.08, 0, { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(x, y + 0.08 * s, z); g.add(glass);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.063 * s, 0.063 * s, 0.035 * s, 18), mdM([0x1c2a44, 0x2a1a33, 0x14301d, 0x332412][Math.floor(r() * 4)], 0.45, 0.2)); lid.position.set(x, y + 0.175 * s, z); g.add(lid);
  const bud = new THREE.IcosahedronGeometry(0.045 * s, 1), p = bud.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.8 + r() * 0.4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 1.2, p.getZ(i) * k); }
  bud.computeVertexNormals();
  for (let b = 0; b < 3; b++) { const m = new THREE.Mesh(bud, mdM(new THREE.Color().setHSL(0.27 + r() * 0.06, 0.45, 0.22 + r() * 0.08), 0.85)); m.position.set(x + (r() - 0.5) * 0.04 * s, y + (0.04 + b * 0.035) * s, z + (r() - 0.5) * 0.04 * s); m.rotation.set(r() * 3, r() * 3, r() * 3); g.add(m); }
  const lab = mdBox(g, 0.075 * s, 0.05 * s, 0.002, x, y + 0.07 * s, z + 0.061 * s, mdM(0xe9e2cf, 0.8));
  return glass;
}
function mdCable(g, pts, r = 0.012) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 6), mdM(0x0b0b0b, 0.55, 0.1)); g.add(m); }

/* ---------- the room */
function mdBuild() {
  const g = new THREE.Group(), r = mdRand(42); MD.g = g; g.position.set(0, 600, 0);
  const floor = mdM(0xffffff, 0.45, 0.05, { map: mdFloorTex() }), wallT = mdWallTex('#262a28'), wall = mdM(0xffffff, 0.9, 0, { map: wallT }), ceil = mdM(0x18191a, 0.95);
  wallT.repeat.set(3, 1.2);
  // floor, walls, ceiling (x -3.5..4.5, z -5.6..2.5, h 3.4)
  mdBox(g, 8, 0.1, 8.2, 0.5, -0.05, -1.55, floor);
  mdBox(g, 8, 3.4, 0.2, 0.5, 1.7, -5.7, wall); mdBox(g, 0.2, 3.4, 8.2, -3.5, 1.7, -1.55, wall); mdBox(g, 0.2, 3.4, 8.2, 4.5, 1.7, -1.55, wall); mdBox(g, 8, 3.4, 0.2, 0.5, 1.7, 2.6, wall);
  mdBox(g, 8, 0.1, 8.2, 0.5, 3.42, -1.55, ceil);
  // a doorway in the back wall with the grow room's purple light spilling through
  const door = mdCanvas(256, 512, (x, w, h) => { const rr = mdRand(5); const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a0d5c'); gr.addColorStop(0.18, '#c070ff'); gr.addColorStop(0.32, '#6a22a0'); gr.addColorStop(1, '#1a0628'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f2dcff'; x.fillRect(20, 40, 216, 10);   // the grow lamp
    for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) { const bx = 30 + i * 62 + row * 30, by = h - 40 - row * 70, sc = 1 - row * 0.3; x.fillStyle = row ? '#2a0b3f' : '#12041c';
      for (let l = 0; l < 9; l++) { const a = -Math.PI / 2 + (l - 4) * 0.33, L = (60 + rr() * 60) * sc; x.save(); x.translate(bx, by - 30 * sc); x.rotate(a + Math.PI / 2); x.beginPath(); x.ellipse(0, -L / 2, 5 * sc, L / 2, 0, 0, 7); x.fill(); x.restore(); }
      x.fillRect(bx - 4, by - 30 * sc, 8, 30 * sc); x.fillRect(bx - 18 * sc, by, 36 * sc, 26 * sc); }
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, h - 30, w, 30); });
  mdBox(g, 1.1, 2.2, 0.05, 0.7, 1.1, -5.58, new THREE.MeshBasicMaterial({ map: door }));
  mdBox(g, 1.24, 0.08, 0.1, 0.7, 2.24, -5.55, mdM(0x111111, 0.6)); mdBox(g, 0.07, 2.2, 0.1, 0.11, 1.1, -5.55, mdM(0x111111, 0.6)); mdBox(g, 0.07, 2.2, 0.1, 1.29, 1.1, -5.55, mdM(0x111111, 0.6));
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x7a2cc0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));   // light falling on the floor
  spill.rotation.x = -Math.PI / 2; spill.position.set(0.7, 0.012, -4.4); g.add(spill);
  // pipes along the ceiling, a fluorescent tube
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 8, 10), mdM(0x3b3d3c, 0.5, 0.6)); p.rotation.z = Math.PI / 2; p.position.set(0.5, 3.18 - i * 0.09, -5.3 + i * 0.12); g.add(p); }
  mdBox(g, 1.3, 0.05, 0.16, 0.9, 3.33, -2.6, mdM(0x2a2a2a, 0.5, 0.5));
  MD.tube = mdBox(g, 1.2, 0.04, 0.05, 0.9, 3.29, -2.6, new THREE.MeshBasicMaterial({ color: 0xe8f6ff }));
  // red emergency lamp on the left wall
  MD.redLamp = mdBox(g, 0.16, 0.1, 0.08, -3.38, 2.75, -3.6, new THREE.MeshBasicMaterial({ color: 0xff2a14 }));
  // LEFT RACK: the big menu set on top, a small set + gauges + the counter below
  const rack = mdM(0x4a4d4f, 0.45, 0.75), rx = -0.78, rz = -1.95, ry = 0.42;
  const rg = new THREE.Group(); rg.position.set(rx, 0, rz); rg.rotation.y = ry; g.add(rg);
  for (const sx of [-0.62, 0.62]) for (const sz of [-0.28, 0.28]) mdBox(rg, 0.04, 2.25, 0.04, sx, 1.125, sz, rack);
  for (const sy of [0.12, 0.62, 1.16]) { mdBox(rg, 1.3, 0.03, 0.62, 0, sy, 0, rack); }
  const big = mdCrt(1.05, 0.82, 0.6, { panel: true, col: 0x262728, glow: 1.15, tex: mdScreenTex('#26382f') }); big.g.position.set(0, 1.59, 0.05); rg.add(big.g); MD.scr = big;
  const sm = mdCrt(0.6, 0.46, 0.42, { col: 0x303030, tex: mdScreenTex('#1f2d27') }); sm.g.position.set(-0.27, 0.87, 0.06); rg.add(sm.g); MD.desc = sm;
  // the red LED counter (your DZ) and the humidity scope
  MD.led = mdCanvas(256, 64, () => {}); const ledBox = mdBox(rg, 0.42, 0.11, 0.2, 0.33, 0.7, 0.12, mdM(0x161616, 0.5, 0.4));
  const ledF = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.08), new THREE.MeshBasicMaterial({ map: MD.led })); ledF.position.set(0.33, 0.7, 0.221); rg.add(ledF);
  MD.scope = mdCanvas(256, 160, () => {}); mdBox(rg, 0.36, 0.26, 0.3, 0.33, 0.9, 0.05, mdM(0x8c8f86, 0.6, 0.3));
  const scF = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), new THREE.MeshBasicMaterial({ map: MD.scope })); scF.position.set(0.28, 0.92, 0.201); rg.add(scF);
  for (let k = 0; k < 3; k++) { const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), mdM(0x222222, 0.4, 0.5)); kn.rotation.x = Math.PI / 2; kn.position.set(0.45, 0.98 - k * 0.05, 0.205); rg.add(kn); }
  // a box of old tapes and a jar on the bottom shelf
  mdBox(rg, 0.5, 0.2, 0.4, -0.2, 0.24, 0, mdM(0x5b4a33, 0.9)); for (let k = 0; k < 6; k++) mdBox(rg, 0.06, 0.13, 0.17, -0.38 + k * 0.07, 0.38, 0, mdM(k % 2 ? 0x161616 : 0x23201c, 0.6));
  mdJar(rg, 0.35, 0.135, 0.05, 1.6, r);
  // RIGHT STACK: three camera sets and a fourth dead one
  const sg = new THREE.Group(); sg.position.set(2.05, 0, -3.65); sg.rotation.y = -0.38; g.add(sg);
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.3, 0.3]) mdBox(sg, 0.04, 2.3, 0.04, sx, 1.15, sz, rack);
  for (const sy of [0.15, 0.95, 1.72]) mdBox(sg, 1.86, 0.03, 0.64, 0, sy, 0, rack);
  const camSpots = [[-0.45, 1.33, 0.7, 0.56, 'CAM 1 · FRONT COUNTER'], [0.43, 1.33, 0.8, 0.6, 'CAM 2 · GROW ROOM'], [-0.42, 2.05, 0.62, 0.46, 'CAM 3 · THE VAULT'], [0.45, 0.52, 0.66, 0.5, 'CAM 4 · BACK LOT']];
  camSpots.forEach(([x, y, w, h, name], i) => {
    const tex = mdCanvas(256, 192, () => {}); const c = mdCrt(w, h, 0.45, { col: [0x2c2c2a, 0x34322e, 0x252627, 0x2e2f30][i], tex, glow: 1.25 });
    c.g.position.set(x, y + h / 2 - 0.15 + 0.04, 0.05); if (i === 2) c.g.position.y = 1.74 + h / 2 + 0.02; if (i === 3) c.g.position.y = 0.17 + h / 2 + 0.02; c.g.rotation.y = (r() - 0.5) * 0.12; sg.add(c.g);
    MD.cams.push({ tex, name, kind: i, seed: r() * 100, t: r() });
  });
  // a dead set on the floor, face down-ish
  const dead = mdCrt(0.55, 0.42, 0.4, { col: 0x2b2b2b, tex: mdScreenTex('#050505'), glow: 0.2 }); dead.g.position.set(3.2, 0.21, -2.6); dead.g.rotation.set(0, -0.9, 0); g.add(dead.g);
  // THE COUNTER: a glass display case of jars, a register, scales (right foreground)
  const cg = new THREE.Group(); cg.position.set(1.95, 0, -1.05); cg.rotation.y = -0.55; g.add(cg);
  const steel = mdM(0x6a6e70, 0.35, 0.85), wood = mdM(0x2a1d14, 0.7, 0);
  mdBox(cg, 1.8, 0.5, 0.62, 0, 0.25, 0, wood); mdBox(cg, 1.84, 0.03, 0.66, 0, 0.51, 0, steel);
  const glassM = mdM(0xbfe0e6, 0.05, 0, { transparent: true, opacity: 0.16, depthWrite: false });
  mdBox(cg, 1.8, 0.45, 0.01, 0, 0.755, 0.31, glassM); mdBox(cg, 0.01, 0.45, 0.62, -0.9, 0.755, 0, glassM); mdBox(cg, 0.01, 0.45, 0.62, 0.9, 0.755, 0, glassM);
  mdBox(cg, 1.84, 0.02, 0.66, 0, 0.99, 0, mdM(0xbfe0e6, 0.03, 0, { transparent: true, opacity: 0.22, depthWrite: false }));
  mdBox(cg, 1.84, 0.025, 0.025, 0, 1.0, 0.32, steel); mdBox(cg, 0.025, 0.48, 0.025, -0.91, 0.76, 0.32, steel); mdBox(cg, 0.025, 0.48, 0.025, 0.91, 0.76, 0.32, steel);
  MD.caseLight = mdBox(cg, 1.7, 0.012, 0.02, 0, 0.965, 0.2, new THREE.MeshBasicMaterial({ color: 0xb9ffd0 }));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) mdJar(cg, -0.72 + i * 0.24, 0.53, -0.12 + j * 0.22, 1.25, r);
  // register + scale + a few jars on top
  mdBox(cg, 0.36, 0.16, 0.3, 0.55, 1.09, -0.05, mdM(0x1d1e1f, 0.5, 0.3)); const rs = mdBox(cg, 0.3, 0.12, 0.02, 0.55, 1.22, -0.17, mdM(0x111, 0.4)); rs.rotation.x = -0.4;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), new THREE.MeshBasicMaterial({ color: 0x33ff88 })); disp.position.set(0.55, 1.23, -0.155); disp.rotation.x = -0.4; cg.add(disp);
  mdBox(cg, 0.26, 0.04, 0.22, -0.1, 1.02, 0, steel); mdBox(cg, 0.2, 0.01, 0.16, -0.1, 1.05, 0, mdM(0xd9dcd6, 0.2, 0.9));
  mdJar(cg, -0.55, 1.0, 0.05, 1.3, r); mdJar(cg, -0.38, 1.0, -0.05, 1.3, r);
  // the neon sign on the back wall: a leaf + OPEN LATE
  MD.neon = mdCanvas(512, 256, () => {}); mdNeon(1);
  const ns = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: MD.neon, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ns.position.set(0.7, 2.86, -5.58); g.add(ns); MD.neonMesh = ns;
  // posters / a calendar (just shapes), a mop bucket
  const pst = mdM(0x3b3326, 0.9); mdBox(g, 0.5, 0.7, 0.01, -1.9, 1.9, -5.58, pst); mdBox(g, 0.42, 0.06, 0.012, -1.9, 2.1, -5.57, mdM(0x6a5a3c, 0.9));
  const buck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.32, 16), mdM(0x6b5a12, 0.6)); buck.position.set(-2.6, 0.16, -4.4); g.add(buck);
  // cables from the sets to the floor and across it
  mdCable(g, [[-0.9, 1.4, -2.5], [-1.0, 0.6, -2.55], [-1.1, 0.02, -2.4], [-0.2, 0.02, -2.2], [0.8, 0.02, -2.9], [1.7, 0.02, -3.4], [1.9, 0.7, -3.85]]);
  mdCable(g, [[-0.6, 1.5, -2.45], [-0.7, 0.3, -2.6], [-0.4, 0.015, -2.9], [0.4, 0.015, -3.6], [1.5, 0.015, -3.9]], 0.009);
  mdCable(g, [[2.4, 2.1, -4.0], [2.6, 0.6, -4.1], [3.0, 0.015, -3.6], [3.4, 0.015, -2.6]], 0.01);
  mdCable(g, [[-0.4, 3.0, -1.6], [-0.2, 3.3, -2.6], [0.9, 3.31, -2.6]], 0.008);
  // lights
  const L = MD.lights;
  L.hemi = new THREE.HemisphereLight(0x2a3440, 0x060606, 0.22); g.add(L.hemi);
  L.tube = new THREE.PointLight(0xd6eeff, 1.2, 6.5, 2); L.tube.position.set(0.9, 3.05, -2.6); g.add(L.tube);
  L.red = new THREE.PointLight(0xff2a14, 2.2, 6, 2); L.red.position.set(-3.1, 2.6, -3.6); g.add(L.red);
  L.grow = new THREE.PointLight(0xa640ff, 2.6, 5.5, 2); L.grow.position.set(0.7, 0.9, -5.1); g.add(L.grow);
  L.tv = new THREE.PointLight(0xbfe8d0, 1.0, 2.6, 2); L.tv.position.set(-0.3, 1.0, -1.2); g.add(L.tv);
  L.cams = new THREE.PointLight(0xc8dcff, 0.9, 3.5, 2); L.cams.position.set(1.6, 1.4, -3.0); g.add(L.cams);
  L.neon = new THREE.PointLight(0x40ff7a, 1.1, 3.6, 2); L.neon.position.set(0.7, 2.8, -5.1); g.add(L.neon);
  L.case = new THREE.PointLight(0xb9ffd0, 0.6, 1.6, 2); L.case.position.set(1.95, 0.85, -1.0); g.add(L.case);
  g.traverse(o => { o.layers.set(MD_L); o.frustumCulled = o.isMesh; });
  scene.add(g); MD.built = true;
  MD.fog = new THREE.FogExp2(0x07080a, 0.11); MD.bg = new THREE.Color(0x030404);
}
function mdNeon(on) {
  const { c, x } = MD.neon.userData, w = c.width, h = c.height; x.clearRect(0, 0, w, h);
  const glow = (col, blur, f) => { x.save(); x.shadowColor = col; x.shadowBlur = blur; x.strokeStyle = col; x.fillStyle = col; f(); x.restore(); };
  const leaf = () => { x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); const cx = 110, cy = 150;
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42, L = [52, 74, 92, 104, 92, 74, 52][i]; x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a - 0.18) * L * 0.6, cy + Math.sin(a - 0.18) * L * 0.6, cx + Math.cos(a) * L, cy + Math.sin(a) * L); x.quadraticCurveTo(cx + Math.cos(a + 0.18) * L * 0.6, cy + Math.sin(a + 0.18) * L * 0.6, cx, cy); }
    x.moveTo(cx, cy); x.lineTo(cx, cy + 50); x.stroke(); };
  if (on) { for (const b of [26, 10]) glow('rgba(70,255,120,0.95)', b, leaf); }
  else glow('rgba(30,70,40,0.6)', 0, leaf);
  x.font = 'bold 62px Impact, "Arial Narrow", sans-serif'; x.textBaseline = 'middle';
  const txt = (s, y, col) => { for (const b of [22, 8]) glow(col, b, () => { x.lineWidth = 3; x.strokeText(s, 220, y); }); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(s, 220, y); };
  txt('OPEN', 92, 'rgba(255,60,170,0.95)'); txt(on > 0.5 ? 'LATE' : 'L TE', 168, 'rgba(255,60,170,0.95)');
  MD.neon.needsUpdate = true;
}

/* ---------- live screens: camera feeds, the DZ counter, the scope */
function mdCamDraw(cm, t) {
  const { c, x } = cm.tex.userData, w = c.width, h = c.height, r = mdRand(Math.floor(t * 12) + cm.kind * 999);
  x.fillStyle = '#0d110f'; x.fillRect(0, 0, w, h);
  x.save();
  if (cm.kind === 0) {   // the front counter from the ceiling corner
    x.fillStyle = '#26302b'; x.beginPath(); x.moveTo(0, h); x.lineTo(w * 0.2, h * 0.35); x.lineTo(w * 0.9, h * 0.35); x.lineTo(w, h); x.fill();
    x.fillStyle = '#3c4a43'; x.fillRect(w * 0.25, h * 0.5, w * 0.55, h * 0.16); x.fillStyle = '#56685f'; for (let i = 0; i < 7; i++) x.fillRect(w * 0.28 + i * 18, h * 0.42, 10, 14);
    x.fillStyle = '#4e5c55'; for (let i = 0; i < 5; i++) x.fillRect(w * 0.15 + i * 40, h * 0.12, 30, h * 0.18);
    const px = w * 0.62 + Math.sin(t * 0.4) * 30; x.fillStyle = '#1a201d'; x.beginPath(); x.arc(px, h * 0.6, 11, 0, 7); x.fill(); x.fillRect(px - 13, h * 0.66, 26, 40);
  } else if (cm.kind === 1) {   // grow room: rows of plants swaying under the lamps
    x.fillStyle = '#20141f'; x.fillRect(0, 0, w, h); x.fillStyle = '#e7d0ff'; for (let i = 0; i < 3; i++) x.fillRect(30 + i * 80, 12, 50, 5);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const bx = 18 + i * 42 + row * 8, by = h - 20 - row * 34, s = 1 - row * 0.2, sw = Math.sin(t * 1.3 + i + row) * 3;
      x.fillStyle = `rgb(${50 - row * 10},${90 - row * 18},${55 - row * 10})`; for (let l = 0; l < 5; l++) { x.beginPath(); x.ellipse(bx + sw + (l - 2) * 6 * s, by - 18 * s - Math.abs(l - 2) * -4, 4 * s, 16 * s, (l - 2) * 0.5, 0, 7); x.fill(); } x.fillStyle = '#2b201a'; x.fillRect(bx - 8 * s, by, 16 * s, 10 * s); }
  } else if (cm.kind === 2) {   // the vault door
    x.fillStyle = '#28302c'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d4842'; x.beginPath(); x.arc(w / 2, h / 2, 62, 0, 7); x.fill(); x.strokeStyle = '#59665f'; x.lineWidth = 6; x.stroke();
    x.save(); x.translate(w / 2, h / 2); x.rotate(t * 0.15); x.strokeStyle = '#6b7a72'; x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(34, 0); x.stroke(); } x.restore();
  } else {   // the back lot at night: a car, rain
    x.fillStyle = '#0f1412'; x.fillRect(0, 0, w, h); x.fillStyle = '#1c2420'; x.fillRect(0, h * 0.62, w, h); x.fillStyle = '#2d3833'; x.fillRect(60, h * 0.5, 120, 34); x.fillRect(85, h * 0.4, 70, 20);
    x.fillStyle = '#d8ffe8'; x.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3); x.fillRect(176, h * 0.55, 6, 6); x.globalAlpha = 1;
    x.strokeStyle = 'rgba(200,230,215,.18)'; for (let i = 0; i < 40; i++) { const rx = r() * w, ry = r() * h; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 3, ry + 9); x.stroke(); }
  }
  x.restore();
  // grain, the rolling bar, scanlines, the overlay text
  const img = x.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 38, gr = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) + n; d[i] = gr * 0.86; d[i + 1] = gr * 1.02; d[i + 2] = gr * 0.92; }
  x.putImageData(img, 0, 0);
  const by = ((t * 30 + cm.seed * 40) % (h + 60)) - 30; const gb = x.createLinearGradient(0, by - 20, 0, by + 20); gb.addColorStop(0, 'rgba(255,255,255,0)'); gb.addColorStop(0.5, 'rgba(255,255,255,.09)'); gb.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gb; x.fillRect(0, by - 20, w, 40);
  x.fillStyle = 'rgba(0,0,0,.32)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
  x.font = 'bold 13px monospace'; x.fillStyle = 'rgba(230,255,240,.85)'; x.fillText(cm.name, 8, 18);
  const dt = new Date(), p2 = n => String(n).padStart(2, '0'); x.fillText(`${p2(dt.getHours())}:${p2(dt.getMinutes())}:${p2(dt.getSeconds())}`, 8, h - 10);
  if (Math.floor(t * 1.2) % 2) { x.fillStyle = '#ff3030'; x.beginPath(); x.arc(w - 40, 14, 5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,220,220,.9)'; x.fillText('REC', w - 32, 18); }
  cm.tex.needsUpdate = true;
}
function mdLedDraw() {
  const { c, x } = MD.led.userData, w = c.width, h = c.height; x.fillStyle = '#120404'; x.fillRect(0, 0, w, h);
  const v = String(Math.max(0, Math.floor((typeof PROG !== 'undefined' && PROG.dz) || 0)) % 100000000).padStart(8, '0');
  x.font = 'bold 50px "Courier New", monospace'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(90,10,6,.9)'; x.fillText('88888888', 8, h / 2 + 2);
  x.save(); x.shadowColor = '#ff2010'; x.shadowBlur = 14; x.fillStyle = '#ff4630'; x.fillText(v, 8, h / 2 + 2); x.restore(); MD.led.needsUpdate = true;
}
function mdScopeDraw(t) {
  const { c, x } = MD.scope.userData, w = c.width, h = c.height; x.fillStyle = '#031208'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(60,180,100,.25)'; x.lineWidth = 1; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.lineTo(i * w / 8, h); x.stroke(); } for (let j = 0; j <= 5; j++) { x.beginPath(); x.moveTo(0, j * h / 5); x.lineTo(w, j * h / 5); x.stroke(); }
  x.save(); x.shadowColor = '#5dff9a'; x.shadowBlur = 8; x.strokeStyle = '#7dffb0'; x.lineWidth = 2.5; x.beginPath();
  for (let i = 0; i <= w; i += 2) { const u = i / w * 6.283 * 2 + t * 3, y = h / 2 + Math.sin(u) * h * 0.22 + Math.sin(u * 3.1 + t) * h * 0.06; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); x.restore();
  x.font = 'bold 15px monospace'; x.fillStyle = '#9dffc4'; x.fillText(`RH ${(61.5 + Math.sin(t * 0.3) * 0.8).toFixed(1)}%`, 8, 20); x.fillText(`${(19.8 + Math.sin(t * 0.2) * 0.3).toFixed(1)}°C`, w - 70, 20);
  MD.scope.needsUpdate = true;
}

/* ---------- the DOM menu on the screen */
function mdStyle() {
  if (document.getElementById('mdStyle')) return;
  const s = document.createElement('style'); s.id = 'mdStyle'; s.textContent = `
body.mdOn #menu{background:radial-gradient(ellipse at 30% 55%,rgba(0,0,0,0) 40%,rgba(0,0,0,.45) 100%);backdrop-filter:none}
body.mdOn #menu .cod-main>.cod-tiles{display:none!important}
body.mdOn #menu .cod-main{pointer-events:none}body.mdOn #menu .cod-main .cod-news{pointer-events:auto}
#mdTv,#mdDesc{position:absolute;left:0;top:0;transform-origin:0 0;display:none;z-index:2;overflow:hidden;border-radius:9% / 11%}
body.mdOn #mdTv,body.mdOn #mdDesc{display:block}
#mdTv{width:600px;height:460px}#mdDesc{width:600px;height:460px;pointer-events:none}
#mdTv .md-in,#mdDesc .md-in{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;font-family:'Bahnschrift Condensed','Bahnschrift SemiBold Condensed',Bahnschrift,Impact,'Arial Narrow',sans-serif;font-weight:700;font-stretch:condensed;color:#eef6ef;
  text-shadow:0 0 6px rgba(200,255,220,.75),0 0 18px rgba(140,255,190,.35);animation:mdFlick 5s infinite steps(1)}
#mdTv .md-in::after,#mdDesc .md-in::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 2px,rgba(0,0,0,0) 2px 4px),radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)}
#mdList{display:flex;flex-direction:column;align-items:center;gap:0}
#mdList button{all:unset;cursor:pointer;font-size:54px;line-height:1.0;letter-spacing:.02em;padding:0 22px;color:#eef6ef;text-transform:uppercase;transform:scaleY(1.04);transition:color .08s}
#mdList.many button{font-size:46px}#mdList.lots button{font-size:40px}
#mdList button:hover,#mdList button:focus,#mdList button.on{background:rgba(220,255,230,.9);color:#0b1a12;text-shadow:none;box-shadow:0 0 22px rgba(170,255,200,.6)}
#mdList button.ex{color:#ffb3a6}
#mdDesc .md-in{padding:30px 38px;text-align:center;justify-content:center;gap:10px}
#mdDesc .d-h{font-size:64px;line-height:1}#mdDesc .d-s{font-family:'Courier New',monospace;font-weight:bold;font-size:30px;letter-spacing:.05em;line-height:1.3;color:#cfe9d6}
#mdDesc .d-k{font-family:'Courier New',monospace;font-size:24px;color:#8fdcae;letter-spacing:.1em}
@keyframes mdFlick{0%{opacity:1}47%{opacity:.93}48%{opacity:1}82%{opacity:.97}83%{opacity:1}}
`; document.head.appendChild(s);
}
function mdDom() {
  mdStyle();
  const menu = document.getElementById('menu'); if (!menu) return;
  if (!document.getElementById('mdTv')) {
    const tv = document.createElement('div'); tv.id = 'mdTv'; tv.innerHTML = '<div class="md-in"><div id="mdList"></div></div>'; menu.appendChild(tv);
    const ds = document.createElement('div'); ds.id = 'mdDesc'; ds.innerHTML = '<div class="md-in"><div class="d-h" id="mdDh"></div><div class="d-s" id="mdDs"></div><div class="d-k" id="mdDk"></div></div>'; menu.appendChild(ds);
    tv.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b) mdHover(b); });
    tv.addEventListener('focusin', e => { const b = e.target.closest('button'); if (b) mdHover(b); });
    tv.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = mdTile(b.dataset.i); if (t) { try { sfx.ui && sfx.ui(); } catch (er) {} t.click(); } });
  }
  mdList();
}
function mdTile(i) { const it = MD_ITEMS[+i]; return it ? document.querySelector('#menu .cod-tiles ' + it[0]) || document.querySelector('#menu ' + it[0]) : null; }
function mdList() {
  const box = document.getElementById('mdList'); if (!box) return;
  const rows = []; MD_ITEMS.forEach(([sel, lab], i) => { const t = mdTile(i); if (t && !t.hidden && getComputedStyle(t).visibility !== 'hidden' && !(t.style && t.style.display === 'none')) rows.push([i, lab]); });
  const sig = rows.map(r => r[0]).join(','); if (sig === MD.sig && box.children.length) return; MD.sig = sig;
  box.className = rows.length > 9 ? 'lots' : rows.length > 7 ? 'many' : '';
  box.innerHTML = rows.map(([i, lab]) => `<button data-i="${i}" class="${lab === 'QUIT' ? 'ex' : ''}">${lab}</button>`).join('');
  const first = box.querySelector('button'); if (first) mdHover(MD.hover && box.querySelector(`button[data-i="${MD.hover}"]`) || first);
}
function mdHover(b) {
  MD.hover = b.dataset.i; for (const o of document.querySelectorAll('#mdList button.on')) o.classList.remove('on'); b.classList.add('on');
  const t = mdTile(b.dataset.i), q = s => t && t.querySelector(s) ? t.querySelector(s).textContent.trim() : '';
  const lab = MD_ITEMS[+b.dataset.i][1], small = q('small'), big = q('b'), span = q('span');
  const h = document.getElementById('mdDh'), s = document.getElementById('mdDs'), k = document.getElementById('mdDk'); if (!h) return;
  h.textContent = big && big !== lab && big.length < 26 ? big : lab; s.textContent = span || (lab === 'QUIT' ? 'CLOSE THE GAME' : ''); k.textContent = small;
}
// the homography: a w x h box onto four screen points (tl, tr, bl, br)
function mdMatrix(w, h, p) {
  const src = [[0, 0], [w, 0], [0, h], [w, h]], A = [], B = [];
  for (let i = 0; i < 4; i++) { const [x, y] = src[i], [X, Y] = p[i]; A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); B.push(X); A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(Y); }
  for (let c = 0; c < 8; c++) { let m = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]]; [B[c], B[m]] = [B[m], B[c]];
    const d = A[c][c]; if (Math.abs(d) < 1e-9) return null; for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / d; if (!f) continue; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; } }
  const s = B.map((b, i) => b / A[i][i]), [a, b, c, d, e, f, g, hh] = s;
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${hh},0,0,1,0,${c},${f},0,1)`;
}
const _mdV = new THREE.Vector3();
function mdPlace(el, crt, inset = 0.94) {
  if (!el || !crt) return; const W = innerWidth, H = innerHeight, m = crt.screen, hw = crt.sw / 2 * inset, hh = crt.sh / 2 * inset, z = Math.min(crt.sw, crt.sh) * 0.04;
  m.updateWorldMatrix(true, false); const pts = [];
  for (const [x, y] of [[-hw, hh], [hw, hh], [-hw, -hh], [hw, -hh]]) { _mdV.set(x, y, z).applyMatrix4(m.matrixWorld); _mdV.project(camera); if (_mdV.z > 1) { el.style.visibility = 'hidden'; return; } pts.push([(_mdV.x + 1) / 2 * W, (1 - _mdV.y) / 2 * H]); }
  const mx = mdMatrix(el.offsetWidth || 600, el.offsetHeight || 460, pts); if (mx) { el.style.transform = mx; el.style.visibility = ''; }
}

/* ---------- each frame */
function mdTick(dt) {
  const want = mdWant();
  if (want && !MD.built) { try { mdBuild(); mdDom(); } catch (e) { MD.failed = true; reportError(e); } }
  if (MD.failed) return;
  if (want !== MD.on) { MD.on = want; document.body.classList.toggle('mdOn', want); if (want) { MD.sig = ''; mdDom(); } }
  if (MD.g) MD.g.visible = want;   // hidden outside the menu, so its lights never cost the game anything
  if (!want) return;
  MD.t += dt; const t = MD.t, L = MD.lights;
  // flicker: the tube stutters now and then, the neon's A drops out, the red lamp pulses
  const fl = (Math.sin(t * 37) > 0.2 && (t % 6.3) < 0.35) ? 0.25 : 1; L.tube.intensity = 1.2 * fl; MD.tube.material.color.setScalar(fl > 0.5 ? 1 : 0.3);
  L.red.intensity = 1.6 + Math.sin(t * 2.2) * 0.6; const no = (t % 9) < 0.25 ? 0 : 1; if (no !== MD.neonOn) { MD.neonOn = no; mdNeon(no); }
  L.tv.intensity = 0.95 + Math.sin(t * 50) * 0.04;
  MD.camT = (MD.camT || 0) + dt; if (MD.camT > 1 / 12) { MD.camT = 0; MD.camI = ((MD.camI || 0) + 1) % MD.cams.length; mdCamDraw(MD.cams[MD.camI], t); mdScopeDraw(t); }
  if (!MD.ledT || t - MD.ledT > 1) { MD.ledT = t; mdLedDraw(); }
  MD.listT = (MD.listT || 0) + dt; if (MD.listT > 1) { MD.listT = 0; mdList(); }
}
function mdCamera() {
  const t = MD.t, o = MD.g.position;
  MD.mx += ((MD.tmx || 0) - MD.mx) * 0.04; MD.my += ((MD.tmy || 0) - MD.my) * 0.04;
  camera.position.set(o.x + 0.55 + Math.sin(t * 0.21) * 0.05 + MD.mx * 0.12, o.y + 1.58 + Math.sin(t * 0.33) * 0.025 - MD.my * 0.06, o.z + 0.35);
  camera.lookAt(_mdV.set(o.x + 0.05 + MD.mx * 0.25, o.y + 1.33 - MD.my * 0.12, o.z - 4));
  if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
}
addEventListener('mousemove', e => { MD.tmx = e.clientX / innerWidth * 2 - 1; MD.tmy = e.clientY / innerHeight * 2 - 1; });
const _mdMenuCam = menuCamera;
menuCamera = function () { if (MD.on && MD.built) return mdCamera(); return _mdMenuCam.apply(this, arguments); };
const _mdTick = tick;
tick = function (dt) { const r = _mdTick.apply(this, arguments); try { mdTick(dt); } catch (e) { MD.failed = true; reportError(e); } return r; };
const _mdRender = renderFrame;
renderFrame = function () {
  if (!(MD.on && MD.built)) return _mdRender.apply(this, arguments);
  const lay = camera.layers.mask, fog = scene.fog, bg = scene.background, env = scene.environment, ex = renderer.toneMappingExposure;
  camera.layers.set(MD_L); scene.fog = MD.fog; scene.background = MD.bg; scene.environment = null; renderer.toneMappingExposure = 0.95;
  try { return _mdRender.apply(this, arguments); }
  finally { camera.layers.mask = lay; scene.fog = fog; scene.background = bg; scene.environment = env; renderer.toneMappingExposure = ex;
    try { mdPlace(document.getElementById('mdTv'), MD.scr, 0.9); mdPlace(document.getElementById('mdDesc'), MD.desc, 0.92); } catch (e) {} }
};
window.MD_GET = () => MD;
