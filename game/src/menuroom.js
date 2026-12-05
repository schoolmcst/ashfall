/* ================================================================== THE BACK ROOM (1.2.142)
   The main menu as a dispensary's back room after closing: old CRT tellies on metal racks, the menu itself glowing on the
   big set on the left, security-camera feeds on the stack to the right, a glass counter full of jars, a neon sign, a grow
   light leaking purple through the door, a flickering tube and a red emergency lamp. Our own room and props.
     - The room is its own group on layer MD_L; while it is shown the camera only sees that layer (the map, its sky and its
       lights are skipped without touching them), the fog/background/exposure are swapped in just for that draw.
     - The menu list is real DOM (#mdTv) laid exactly on the 3D screen with a matrix3d homography from the screen's four
       projected corners, so clicks, hover, keyboard and the controller all work as before. Each entry clicks the old tile.
     - The small set under it shows what the highlighted entry is (#mdDesc), the red counter shows your DZ.
     - 1.2.143: a plain screen (no top bar, event strip, footer or news panel): every top-bar tab is on page 2 of the TV
       (THE STASH ▸, built from #menu .cod-nav), the patch notes crawl on their own set (#mdNews, copied from #newsBody), the
       room is darker and has much more in it, and the first time the menu shows in a launch it starts black: the tube
       flickers on, the red lamp, the neon, the grow light, then the sets one by one (MD_SEQ, mdApplyLights; any click or key
       skips it; window.MD_NOINTRO turns it off for tests).
     - Setting MENU STYLE: BACK ROOM (default) / CLASSIC (the old tiles over the map). Shown only on the main menu screen.
   window.MD_GET for tests. */
const MD_L = 7;
const MD = { g: null, built: false, on: false, t: 0, mx: 0, my: 0, cams: [], tvs: [], page: 0, rows: [], sig: '', hover: null, scr: null, desc: null, led: null, scope: null, lights: {}, fog: null, bg: null };
const MD_ITEMS = [   // [selector, label] in the order they are listed
  ['.cp-tile', 'CAMPAIGN'], ['.cod-tile.primary', 'MULTIPLAYER'], ['.z-tile', 'ZOMBIES'], ['.br-tile', 'LAST TOKE'],
  ['.hh-tile', 'HOTBOX HORDE'],   // 1.2.145: owner - only these, SETTINGS and QUIT (no REJOIN / FEATURED / STASH YARD / THE STASH)
  ['.cod-tile[data-act="settings"]', 'SETTINGS'], ['.cod-tile.exit', 'QUIT']];
const mdWant = () => typeof S !== 'undefined' && S.menuStyle !== 'classic' && typeof G !== 'undefined' && G.state === 'menu' && (curScreen === 'menu' || curScreen === 'lobby' || MT_SCR.includes(curScreen)) && !G.bench && !G.noRender;
// 1.2.158: the other menu screens sit in the lobby room too (menuthm.js styles them like the lobby)
var MT_SCR = ['settings', 'howto', 'credits', 'custom', 'career', 'plobby', 'streaks', 'modes', 'playlist', 'classpick', 'leaderboard', 'replay', 'locker', 'rewards', 'bpass', 'weekly', 'growop', 'trophies', 'campaign', 'loadout'];   // 1.2.147: the lobby is in the room too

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
function mdSurf(kind) {   // {map, bump, rough} canvases on one layout: painted block, floor tiles, plastic, scuffed metal
  const N = 512, r = mdRand({ wall: 11, floor: 7, plastic: 23, metal: 31 }[kind]), C = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; };
  const [cm, xm] = C(), [cb, xb] = C(), [cr, xr] = C();
  const speck = (x, n, a, b, s0, s1) => { for (let i = 0; i < n; i++) { const v = a + r() * (b - a), z = s0 + r() * (s1 - s0); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r() * N, r() * N, z, z); } };
  if (kind === 'wall') {
    xm.fillStyle = '#1d201f'; xm.fillRect(0, 0, N, N); xb.fillStyle = '#c8c8c8'; xb.fillRect(0, 0, N, N); xr.fillStyle = '#d8d8d8'; xr.fillRect(0, 0, N, N);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const o = j % 2 ? 64 : 0, x0 = i * 128 + o, y0 = j * 64, kk = r(), v = kk < .5 ? 0 : 255;
      xm.fillStyle = `rgba(${v},${v},${v},${0.02 + r() * 0.03})`; xm.fillRect(x0 + 2, y0 + 2, 124, 60);
      const gg = xb.createRadialGradient(x0 + 64, y0 + 32, 10, x0 + 64, y0 + 32, 80); gg.addColorStop(0, '#e6e6e6'); gg.addColorStop(1, '#c0c0c0'); xb.fillStyle = gg; xb.fillRect(x0 + 3, y0 + 3, 122, 58); }
    for (const x of [xm, xb, xr]) { x.strokeStyle = x === xm ? 'rgba(0,0,0,.5)' : x === xb ? '#4a4a4a' : '#f4f4f4'; x.lineWidth = 5; for (let j = 0; j <= 8; j++) { x.beginPath(); x.moveTo(0, j * 64); x.lineTo(N, j * 64); x.stroke(); for (let i = -1; i <= 4; i++) { const o = j % 2 ? 64 : 0; x.beginPath(); x.moveTo(i * 128 + o, j * 64); x.lineTo(i * 128 + o, j * 64 + 64); x.stroke(); } } }
    xb.filter = 'blur(1px)'; speck(xb, 7000, 165, 225, 1, 4); xb.filter = 'none'; speck(xr, 3000, 170, 255, 1, 4);
    for (let i = 0; i < 26; i++) { const sx = r() * N, w = 3 + r() * 16, y0 = r() * N * 0.5, gg = xm.createLinearGradient(0, y0, 0, N); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(0.5, 'rgba(0,0,0,.28)'); gg.addColorStop(1, 'rgba(0,0,0,.45)'); xm.fillStyle = gg; xm.fillRect(sx, y0, w, N); xr.fillStyle = 'rgba(120,120,120,.35)'; xr.fillRect(sx, y0 + N * 0.3, w, N); }   // damp streaks are smoother
  } else if (kind === 'floor') {
    xb.fillStyle = '#d0d0d0'; xb.fillRect(0, 0, N, N);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const d = (i + j) % 2 ? 34 : 22, v = d + r() * 8; xm.fillStyle = `rgb(${v},${v + 3},${v + 2})`; xm.fillRect(i * 64, j * 64, 64, 64); const rv = 70 + r() * 60; xr.fillStyle = `rgb(${rv},${rv},${rv})`; xr.fillRect(i * 64, j * 64, 64, 64); }
    for (const x of [xm, xb, xr]) { x.strokeStyle = x === xm ? 'rgba(0,0,0,.65)' : x === xb ? '#3a3a3a' : '#e8e8e8'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, N); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(N, i * 64); x.stroke(); } }
    for (let i = 0; i < 70; i++) { const cx = r() * N, cy = r() * N, rad = 20 + r() * 80; for (const [x, c] of [[xm, 'rgba(0,0,0,.3)'], [xr, 'rgba(255,255,255,.45)']]) { const gg = x.createRadialGradient(cx, cy, 0, cx, cy, rad); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(0, 0, N, N); } }   // grime is rough
    for (let i = 0; i < 6; i++) { const cx = r() * N, cy = r() * N, gg = xr.createRadialGradient(cx, cy, 0, cx, cy, 30 + r() * 50); gg.addColorStop(0, 'rgba(0,0,0,.8)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); xr.fillStyle = gg; xr.fillRect(0, 0, N, N); }   // damp patches are glossy
    xb.filter = 'blur(1.5px)'; speck(xb, 1500, 185, 215, 2, 4); xb.filter = 'none';
  } else if (kind === 'plastic') {
    xm.fillStyle = '#fff'; xm.fillRect(0, 0, N, N); xb.fillStyle = '#c0c0c0'; xb.fillRect(0, 0, N, N); xr.fillStyle = '#909090'; xr.fillRect(0, 0, N, N);
    xb.filter = 'blur(2px)'; speck(xb, 6000, 176, 204, 2, 5); xb.filter = 'none'; speck(xm, 600, 220, 245, 2, 6);
    for (let i = 0; i < 120; i++) { const v = 200 + r() * 55; xr.strokeStyle = `rgba(${v},${v},${v},.5)`; xr.lineWidth = 1 + r() * 2; const x0 = r() * N, y0 = r() * N; xr.beginPath(); xr.moveTo(x0, y0); xr.lineTo(x0 + (r() - 0.5) * 60, y0 + (r() - 0.5) * 20); xr.stroke(); }   // scuffs
    for (let i = 0; i < 20; i++) { const cx = r() * N, cy = r() * N, gg = xm.createRadialGradient(cx, cy, 0, cx, cy, 40); gg.addColorStop(0, 'rgba(120,110,90,.25)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); xm.fillStyle = gg; xm.fillRect(0, 0, N, N); }   // smoke stains and dust
  } else {
    xm.fillStyle = '#fff'; xm.fillRect(0, 0, N, N); xb.fillStyle = '#808080'; xb.fillRect(0, 0, N, N); xr.fillStyle = '#6a6a6a'; xr.fillRect(0, 0, N, N);
    for (let i = 0; i < 500; i++) { const x0 = r() * N, y0 = r() * N, Ln = 10 + r() * 80, a = (r() - 0.5) * 0.4; for (const [x, c] of [[xr, 'rgba(30,30,30,.6)'], [xb, 'rgba(60,60,60,.6)']]) { x.strokeStyle = c; x.lineWidth = 1; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * Ln, y0 + Math.sin(a) * Ln); x.stroke(); } }   // brushed scratches
    for (let i = 0; i < 40; i++) { const cx = r() * N, cy = r() * N, rad = 8 + r() * 30; xm.fillStyle = `rgba(${90 + r() * 30},${55 + r() * 20},30,.35)`; xm.beginPath(); xm.arc(cx, cy, rad, 0, 7); xm.fill(); xr.fillStyle = 'rgba(255,255,255,.7)'; xr.beginPath(); xr.arc(cx, cy, rad, 0, 7); xr.fill(); }   // rust spots are rough
  }
  const T = c => { const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; return tx; }, out = { map: T(cm), bump: T(cb), rough: T(cr) }; out.map.encoding = THREE.sRGBEncoding; return out;
}
function mdSurfMat(kind, o = {}) {
  MD.surf = MD.surf || {}; const S0 = MD.surf[kind] = MD.surf[kind] || mdSurf(kind), rep = o.rep || [1, 1];
  const pick = tx => { if (rep[0] === 1 && rep[1] === 1) return tx; const c = tx.clone(); c.needsUpdate = true; c.repeat.set(rep[0], rep[1]); return c; };
  return new THREE.MeshStandardMaterial({ color: o.color != null ? o.color : 0xffffff, map: pick(S0.map), bumpMap: pick(S0.bump), bumpScale: o.bump || 0.03, roughnessMap: pick(S0.rough), roughness: o.rough || 1, metalness: o.metal || 0 });
}
function mdScreenTex(tint) {
  return mdCanvas(256, 192, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.62); g.addColorStop(0, tint); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1); });
}

/* ---------- props */
const mdM = (c, r = 0.8, m = 0, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
function mdBox(g, w, h, d, x, y, z, mat, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; }
function mdCrt(w, h, d, opt = {}) {   // a CRT set facing +z; returns {g, screen, sw, sh} (screen size in local units)
  const g = new THREE.Group(), body = mdSurfMat('plastic', { color: opt.col || 0x2a2b2c, rough: 0.75, bump: 0.003 }), dark = mdSurfMat('plastic', { color: 0x161617, rough: 0.8, bump: 0.003 });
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
function mdSign(g, w, h, x, y, z, ry, draw, lit) {   // a flat sign / poster from a canvas
  const t = mdCanvas(Math.round(w * 400), Math.round(h * 400), draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshBasicMaterial({ map: t }) : mdM(0xffffff, 0.85, 0, { map: t }));
  m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
}
function mdTxt(x, s, px, y, size, col, font = 'bold', align = 'center') { x.font = `${font} ${size}px "Arial Narrow", Arial, sans-serif`; x.textAlign = align; x.fillStyle = col; x.fillText(s, px, y); }
function mdCardboard(g, w, h, d, x, y, z, ry, r) {
  const b = mdBox(g, w, h, d, x, y + h / 2, z, mdM(new THREE.Color().setHSL(0.08, 0.35, 0.2 + r() * 0.06), 0.95), ry);
  mdBox(g, w * 0.16, 0.004, d + 0.004, x, y + h + 0.002, z, mdM(0x8a7a5a, 0.5), ry);   // tape
  return b;
}
function mdTv(parent, w, h, d, x, y, z, ry, opt, at) { const c = mdCrt(w, h, d, opt); c.g.position.set(x, y + h / 2, z); c.g.rotation.y = ry || 0; parent.add(c.g); c.at = at; c.base = opt.glow || 1; MD.tvs.push(c); return c; }
function mdBuild() {
  const g = new THREE.Group(), r = mdRand(42); MD.g = g; MD.tvs = []; g.position.set(0, 600, 0);
  const floor = mdSurfMat('floor', { rep: [3, 3], bump: 0.012, rough: 0.9 }), wall = mdSurfMat('wall', { rep: [3, 1.2], bump: 0.045 }), ceil = mdSurfMat('wall', { color: 0x4a4c4c, rep: [4, 4], bump: 0.02 });
  mdBox(g, 8, 0.1, 8.2, 0.5, -0.05, -1.55, floor);
  mdBox(g, 8, 3.4, 0.2, 0.5, 1.7, -5.7, wall); mdBox(g, 0.2, 3.4, 8.2, -3.5, 1.7, -1.55, wall); mdBox(g, 0.2, 3.4, 8.2, 4.5, 1.7, -1.55, wall); mdBox(g, 8, 3.4, 0.2, 0.5, 1.7, 2.6, wall);
  mdBox(g, 8, 0.1, 8.2, 0.5, 3.42, -1.55, ceil);
  mdBox(g, 8, 0.12, 0.04, 0.5, 0.06, -5.58, mdM(0x0c0c0c, 0.6));   // skirting
  // ---- the grow room through the back door
  const door = mdCanvas(256, 512, (x, w, h) => { const rr = mdRand(5); const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0844'); gr.addColorStop(0.18, '#a050e0'); gr.addColorStop(0.34, '#5a1c8a'); gr.addColorStop(1, '#14041f'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f2dcff'; x.fillRect(20, 40, 216, 10); x.fillStyle = 'rgba(30,10,40,.8)'; x.fillRect(122, 0, 3, 40);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) { const bx = 30 + i * 62 + row * 30, by = h - 40 - row * 70, sc = 1 - row * 0.3; x.fillStyle = row ? '#250a38' : '#10031a';
      for (let l = 0; l < 9; l++) { const a = -Math.PI / 2 + (l - 4) * 0.33, Ln = (60 + rr() * 60) * sc; x.save(); x.translate(bx, by - 30 * sc); x.rotate(a + Math.PI / 2); x.beginPath(); x.ellipse(0, -Ln / 2, 5 * sc, Ln / 2, 0, 0, 7); x.fill(); x.restore(); }
      x.fillRect(bx - 4, by - 30 * sc, 8, 30 * sc); x.fillRect(bx - 18 * sc, by, 36 * sc, 26 * sc); }
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, h - 30, w, 30); });
  MD.doorMat = new THREE.MeshBasicMaterial({ map: door }); mdBox(g, 1.1, 2.2, 0.05, 0.7, 1.1, -5.58, MD.doorMat);
  const frame = mdM(0x101010, 0.6); mdBox(g, 1.24, 0.08, 0.1, 0.7, 2.24, -5.55, frame); mdBox(g, 0.07, 2.2, 0.1, 0.11, 1.1, -5.55, frame); mdBox(g, 0.07, 2.2, 0.1, 1.29, 1.1, -5.55, frame);
  // the door itself, half open, with a sign
  const dg = new THREE.Group(); dg.position.set(1.25, 0, -5.52); dg.rotation.y = -1.15; g.add(dg);
  mdBox(dg, 1.05, 2.15, 0.045, -0.53, 1.08, 0, mdM(0x2a2d2e, 0.55, 0.4)); mdBox(dg, 0.03, 0.12, 0.06, -0.95, 1.05, 0.04, mdM(0x8a8a86, 0.3, 0.9));
  mdSign(dg, 0.4, 0.16, -0.53, 1.55, 0.026, 0, (x, w, h) => { x.fillStyle = '#c9b437'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.fillRect(5, 5, w - 10, h - 10); mdTxt(x, 'EMPLOYEES ONLY', w / 2, h * 0.62, 30, '#c9b437'); });
  MD.spill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x7a2cc0, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
  MD.spill.rotation.x = -Math.PI / 2; MD.spill.position.set(0.7, 0.012, -4.4); g.add(MD.spill);
  // ---- ceiling: pipes, conduit, a fluorescent fitting with a hazy cone of light, a vent
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 8, 10), mdM(0x2c2e2d, 0.5, 0.6)); p.rotation.z = Math.PI / 2; p.position.set(0.5, 3.18 - i * 0.09, -5.3 + i * 0.12); g.add(p); }
  for (let i = 0; i < 6; i++) mdBox(g, 0.05, 0.12, 0.05, -2.8 + i * 1.3, 3.27, -5.3, mdM(0x222, 0.6, 0.5));   // pipe hangers
  mdBox(g, 1.3, 0.05, 0.16, 0.9, 3.33, -2.6, mdM(0x222222, 0.5, 0.5));
  MD.tube = mdBox(g, 1.2, 0.04, 0.05, 0.9, 3.29, -2.6, new THREE.MeshBasicMaterial({ color: 0xe8f6ff }));
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.4, 3.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x9ab8c8, transparent: true, opacity: 0.012, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.set(0.9, 1.7, -2.6); g.add(cone); MD.cone = cone;
  mdBox(g, 0.6, 0.02, 0.6, -1.8, 3.36, -1.2, mdM(0x3a3c3c, 0.6, 0.5)); for (let i = 0; i < 6; i++) mdBox(g, 0.52, 0.012, 0.03, -1.8, 3.35, -1.42 + i * 0.09, mdM(0x0a0a0a, 0.8));
  // ---- the red emergency lamp + an exit sign
  MD.redLamp = mdBox(g, 0.16, 0.1, 0.08, -3.38, 2.75, -3.6, new THREE.MeshBasicMaterial({ color: 0xff2a14 }));
  mdBox(g, 0.22, 0.05, 0.12, -3.36, 2.83, -3.6, mdM(0x222, 0.5, 0.5));
  // ---- LEFT RACK: the menu set, the description set, gauges, the DZ counter
  const rack = mdSurfMat('metal', { color: 0x4a4d4f, rough: 0.85, metal: 0.8, bump: 0.01 }), rx = -0.78, rz = -1.95, ry = 0.42;
  const rg = new THREE.Group(); rg.position.set(rx, 0, rz); rg.rotation.y = ry; g.add(rg);
  for (const sx of [-0.62, 0.62]) for (const sz of [-0.28, 0.28]) mdBox(rg, 0.04, 2.25, 0.04, sx, 1.125, sz, rack);
  for (const sy of [0.12, 0.62, 1.16]) { mdBox(rg, 1.3, 0.03, 0.62, 0, sy, 0, rack); for (let k = 0; k < 5; k++) mdBox(rg, 0.012, 0.012, 0.012, -0.6 + k * 0.3, sy - 0.02, 0.3, mdM(0x111, 0.4, 0.8)); }
  MD.scr = mdTv(rg, 1.05, 0.82, 0.6, 0, 1.18, 0.05, 0, { panel: true, col: 0x232425, glow: 1.15, tex: mdScreenTex('#26382f') }, 3.0);
  MD.desc = mdTv(rg, 0.6, 0.46, 0.42, -0.27, 0.64, 0.06, 0, { col: 0x2b2b2b, tex: mdScreenTex('#1f2d27') }, 3.35);
  MD.led = mdCanvas(256, 64, x => { x.fillStyle = '#080202'; x.fillRect(0, 0, 256, 64); }); mdBox(rg, 0.42, 0.11, 0.2, 0.33, 0.7, 0.12, mdM(0x141414, 0.5, 0.4));
  const ledF = MD.ledF = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.08), new THREE.MeshBasicMaterial({ map: MD.led })); ledF.position.set(0.33, 0.7, 0.221); rg.add(ledF);
  MD.scope = mdCanvas(256, 160, x => { x.fillStyle = '#010401'; x.fillRect(0, 0, 256, 160); }); mdBox(rg, 0.36, 0.26, 0.3, 0.33, 0.9, 0.05, mdM(0x7a7d74, 0.6, 0.3));
  const scF = MD.scF = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), new THREE.MeshBasicMaterial({ map: MD.scope })); scF.position.set(0.28, 0.92, 0.201); rg.add(scF);
  for (let k = 0; k < 3; k++) { const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), mdM(0x222222, 0.4, 0.5)); kn.rotation.x = Math.PI / 2; kn.position.set(0.45, 0.98 - k * 0.05, 0.205); rg.add(kn); }
  MD.pilot = []; for (let k = 0; k < 4; k++) { const pl = mdBox(rg, 0.014, 0.014, 0.01, 0.16 + k * 0.03, 0.795, 0.2, new THREE.MeshBasicMaterial({ color: [0x30ff60, 0xffb020, 0x30ff60, 0xff3020][k] })); MD.pilot.push(pl); }
  // bottom shelf: tapes, papers, a jar, a power strip with a lit switch
  mdBox(rg, 0.5, 0.2, 0.4, -0.2, 0.24, 0, mdM(0x4a3a26, 0.9)); for (let k = 0; k < 6; k++) mdBox(rg, 0.06, 0.13, 0.17, -0.38 + k * 0.07, 0.38, 0, mdM(k % 2 ? 0x121212 : 0x1d1a17, 0.6));
  mdJar(rg, 0.35, 0.135, 0.05, 1.6, r);
  for (let k = 0; k < 4; k++) mdBox(rg, 0.09, 0.05, 0.06, 0.18 + k * 0.1, 0.16, 0.2, mdM([0xd8d0b8, 0x7a2a2a, 0xd8d0b8, 0x2a4a7a][k], 0.7));   // rolling paper packs
  mdBox(rg, 0.4, 0.035, 0.07, 0.25, 0.65, 0.24, mdM(0xdcdcd4, 0.6)); MD.strip = mdBox(rg, 0.03, 0.02, 0.01, 0.07, 0.66, 0.278, new THREE.MeshBasicMaterial({ color: 0xff3a2a }));
  // ---- RIGHT RACK: camera sets round THE NEWS SET
  const sg = new THREE.Group(); sg.position.set(1.95, 0, -3.35); sg.rotation.y = -0.4; g.add(sg);
  for (const sx of [-0.95, 0.95]) for (const sz of [-0.32, 0.32]) mdBox(sg, 0.04, 2.6, 0.04, sx, 1.3, sz, rack);
  for (const sy of [0.15, 0.98, 1.95]) mdBox(sg, 1.96, 0.03, 0.68, 0, sy, 0, rack);
  MD.news = mdTv(sg, 1.3, 0.92, 0.55, -0.12, 0.995, 0.06, 0.03, { panel: true, col: 0x2a2826, glow: 1.1, tex: mdScreenTex('#1d2a2f') }, 3.6);
  const camSpots = [[-0.45, 1.965, 0.66, 0.5, 'CAM 3 · THE VAULT', 2, 3.55], [0.45, 1.965, 0.74, 0.54, 'CAM 1 · FRONT COUNTER', 0, 3.4], [0.5, 0.165, 0.7, 0.52, 'CAM 2 · GROW ROOM', 1, 3.7], [-0.42, 0.165, 0.6, 0.46, 'CAM 4 · BACK LOT', 3, 3.85]];
  camSpots.forEach(([x, y, w, h, name, kind, at], i) => {
    const tex = mdCanvas(256, 192, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 192); });
    mdTv(sg, w, h, 0.42, x, y, 0.05, (r() - 0.5) * 0.14, { col: [0x252523, 0x2d2b28, 0x202122, 0x282929][i], tex, glow: 1.2 }, at + 0.35);
    MD.cams.push({ tex, name, kind, seed: r() * 100, tvAt: at + 0.35 });
  });
  mdSign(sg, 0.5, 0.09, -0.12, 0.92, 0.345, 0, (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); mdTxt(x, 'STASH TV · CH 4', w / 2, h * 0.72, 26, '#9a9a90'); });
  // a dead set on the floor
  const dead = mdCrt(0.55, 0.42, 0.4, { col: 0x222222, tex: mdScreenTex('#030303'), glow: 0.2 }); dead.g.position.set(3.4, 0.21, -2.5); dead.g.rotation.set(0, -1.1, 0); g.add(dead.g);
  // ---- THE COUNTER: a glass case of jars, a register, scales, a grinder, an ashtray
  const cg = new THREE.Group(); cg.position.set(1.95, 0, -1.05); cg.rotation.y = -0.55; g.add(cg);
  const steel = mdSurfMat('metal', { color: 0x6a6e70, rough: 0.7, metal: 0.85, bump: 0.008 }), wood = mdM(0x1f160f, 0.7, 0);
  mdBox(cg, 1.8, 0.5, 0.62, 0, 0.25, 0, wood); mdBox(cg, 1.84, 0.03, 0.66, 0, 0.51, 0, steel);
  const glassM = mdM(0xbfe0e6, 0.05, 0, { transparent: true, opacity: 0.14, depthWrite: false });
  mdBox(cg, 1.8, 0.45, 0.01, 0, 0.755, 0.31, glassM); mdBox(cg, 0.01, 0.45, 0.62, -0.9, 0.755, 0, glassM); mdBox(cg, 0.01, 0.45, 0.62, 0.9, 0.755, 0, glassM);
  mdBox(cg, 1.84, 0.02, 0.66, 0, 0.99, 0, mdM(0xbfe0e6, 0.03, 0, { transparent: true, opacity: 0.2, depthWrite: false }));
  mdBox(cg, 1.84, 0.025, 0.025, 0, 1.0, 0.32, steel); mdBox(cg, 0.025, 0.48, 0.025, -0.91, 0.76, 0.32, steel); mdBox(cg, 0.025, 0.48, 0.025, 0.91, 0.76, 0.32, steel);
  MD.caseLight = mdBox(cg, 1.7, 0.012, 0.02, 0, 0.965, 0.2, new THREE.MeshBasicMaterial({ color: 0xb9ffd0 }));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) mdJar(cg, -0.72 + i * 0.24, 0.53, -0.12 + j * 0.22, 1.25, r);
  for (let i = 0; i < 6; i++) mdSign(cg, 0.13, 0.05, -0.72 + i * 0.27, 0.56, 0.3, 0, (x, w, h) => { x.fillStyle = '#e8e2d0'; x.fillRect(0, 0, w, h); mdTxt(x, ['$40', '$45', '$35', '$60', '$50', '$30'][i], w / 2, h * 0.78, 18, '#1a1a1a'); });
  mdBox(cg, 0.36, 0.16, 0.3, 0.55, 1.09, -0.05, mdM(0x1a1b1c, 0.5, 0.3)); const rs = mdBox(cg, 0.3, 0.12, 0.02, 0.55, 1.22, -0.17, mdM(0x111, 0.4)); rs.rotation.x = -0.4;
  MD.reg = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), new THREE.MeshBasicMaterial({ color: 0x33ff88 })); MD.reg.position.set(0.55, 1.23, -0.155); MD.reg.rotation.x = -0.4; cg.add(MD.reg);
  mdBox(cg, 0.26, 0.04, 0.22, -0.1, 1.02, 0, steel); mdBox(cg, 0.2, 0.01, 0.16, -0.1, 1.05, 0, mdM(0xd9dcd6, 0.2, 0.9));
  const grind = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 18), mdM(0x6a3a9a, 0.3, 0.8)); grind.position.set(0.15, 1.03, 0.12); cg.add(grind);
  mdJar(cg, -0.55, 1.0, 0.05, 1.3, r); mdJar(cg, -0.38, 1.0, -0.05, 1.3, r);
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.025, 16), mdM(0x2a2a2a, 0.3, 0.6)); ash.position.set(0.25, 1.013, 0.2); cg.add(ash);
  const jnt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.08, 8), mdM(0xe8e0cc, 0.8)); jnt.rotation.z = Math.PI / 2 - 0.15; jnt.position.set(0.28, 1.035, 0.2); cg.add(jnt);
  MD.ember = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); MD.ember.position.set(0.32, 1.04, 0.2); cg.add(MD.ember);
  // smoke from the ashtray (sprites that rise, curl and fade)
  const smT = mdCanvas(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(220,220,230,.55)'); gr.addColorStop(1, 'rgba(220,220,230,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  MD.smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smT, transparent: true, depthWrite: false, opacity: 0 })); g.add(s); MD.smoke.push({ s, t: i / 14 * 4 }); }
  MD.emberW = new THREE.Vector3(); MD.ember.updateWorldMatrix(true, false);
  // ---- back-left: stock shelving with boxes, totes, a safe, a desk with a cash counter
  const sh = new THREE.Group(); sh.position.set(-0.55, 0, -5.2); g.add(sh);
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.22, 0.22]) mdBox(sh, 0.04, 2.0, 0.04, sx, 1.0, sz, rack);
  for (const sy of [0.1, 0.72, 1.34, 1.96]) mdBox(sh, 0.94, 0.03, 0.48, 0, sy, 0, rack);
  for (const sy of [0.115, 0.735, 1.355, 1.975]) { let x0 = -0.42; while (x0 < 0.3) { const w = 0.25 + r() * 0.25, h = 0.2 + r() * 0.32; if (x0 + w > 0.43) break; if (r() < 0.25) { const tote = mdBox(sh, w, h * 0.8, 0.4, x0 + w / 2, sy + h * 0.4, 0, mdM([0x1d3a5a, 0x3a3a3a, 0x4a1d1d][Math.floor(r() * 3)], 0.6)); } else mdCardboard(sh, w, h, 0.38, x0 + w / 2, sy, 0, (r() - 0.5) * 0.1, r); x0 += w + 0.03; } }
  const safe = new THREE.Group(); safe.position.set(1.75, 0, -5.2); safe.rotation.y = -0.15; g.add(safe);
  mdBox(safe, 0.7, 0.9, 0.6, 0, 0.45, 0, mdM(0x2a2f2c, 0.45, 0.7)); mdBox(safe, 0.6, 0.8, 0.02, 0, 0.45, 0.305, mdM(0x323834, 0.4, 0.75));
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24), mdM(0xb0b0a8, 0.3, 0.9)); dial.rotation.x = Math.PI / 2; dial.position.set(0.1, 0.55, 0.33); safe.add(dial);
  mdBox(safe, 0.03, 0.18, 0.04, -0.15, 0.5, 0.33, mdM(0xb0b0a8, 0.3, 0.9));
  // desk against the left wall: a money counter, stacks of cash, a lamp, a ledger
  const dk = new THREE.Group(); dk.position.set(-2.9, 0, -1.6); dk.rotation.y = Math.PI / 2; g.add(dk);
  mdBox(dk, 1.4, 0.05, 0.7, 0, 0.75, 0, mdM(0x2e2218, 0.6)); for (const sx of [-0.65, 0.65]) for (const sz of [-0.3, 0.3]) mdBox(dk, 0.05, 0.75, 0.05, sx, 0.375, sz, mdM(0x1a1a1a, 0.5, 0.6));
  mdBox(dk, 0.3, 0.18, 0.28, -0.35, 0.86, 0, mdM(0x1c1c1e, 0.4, 0.4)); MD.counter = mdBox(dk, 0.1, 0.03, 0.005, -0.35, 0.9, 0.142, new THREE.MeshBasicMaterial({ color: 0xff5530 }));
  for (let i = 0; i < 5; i++) mdBox(dk, 0.16, 0.03 + r() * 0.05, 0.07, 0.05 + (i % 3) * 0.18, 0.79, -0.15 + Math.floor(i / 3) * 0.12, mdM(0x5a7a4a, 0.8));
  mdBox(dk, 0.28, 0.02, 0.2, 0.4, 0.785, 0.1, mdM(0x5a1a1a, 0.7));
  const lampArm = mdBox(dk, 0.02, 0.4, 0.02, 0.55, 0.97, -0.2, mdM(0x111, 0.4, 0.8)); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 16, 1, true), mdM(0x1a3a24, 0.4, 0.6, { side: THREE.DoubleSide })); shade.position.set(0.5, 1.15, -0.15); shade.rotation.z = 0.6; dk.add(shade);
  // a chair by the desk
  const ch = new THREE.Group(); ch.position.set(-2.35, 0, -1.4); ch.rotation.y = 2.2; g.add(ch);
  mdBox(ch, 0.48, 0.07, 0.46, 0, 0.48, 0, mdM(0x151515, 0.8)); mdBox(ch, 0.46, 0.55, 0.06, 0, 0.8, -0.22, mdM(0x151515, 0.8)); mdBox(ch, 0.05, 0.42, 0.05, 0, 0.24, 0, mdM(0x222, 0.4, 0.8));
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; mdBox(ch, 0.3, 0.03, 0.04, Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15, mdM(0x222, 0.4, 0.8), -a); }
  // ---- the walls: posters, a wall clock, a fire extinguisher, a fuse box, a whiteboard, a bin, a mop
  mdSign(g, 0.5, 0.7, -0.55, 2.72, -5.58, 0, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d3b26'); gr.addColorStop(1, '#0b130d'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    mdTxt(x, 'STAY', w / 2, h * 0.2, 64, '#e8f0d0'); mdTxt(x, 'LIFTED', w / 2, h * 0.34, 64, '#9adf6a');
    x.strokeStyle = '#9adf6a'; x.lineWidth = 5; const cx = w / 2, cy = h * 0.62; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42, Ln = [50, 75, 95, 110, 95, 75, 50][i]; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * Ln, cy + Math.sin(a) * Ln); x.stroke(); }
    mdTxt(x, 'NO PHONES BACK HERE', w / 2, h * 0.92, 22, '#c8d0b8'); }).rotation.z = 0.02;
  mdSign(g, 0.5, 0.68, 1.75, 1.6, -5.58, 0, (x, w, h) => { x.fillStyle = '#e8e3d2'; x.fillRect(0, 0, w, h); mdTxt(x, 'STRAIN CHART', w / 2, 40, 30, '#222');
    const names = ['NIGHTSHADE', 'BLUE TIDE', 'SOUR STASH', 'GARDEN OG', 'PURPLE HAZE-ISH', 'CLOUD NINE', 'LAST TOKE KUSH'];
    names.forEach((n, i) => { x.fillStyle = ['#6a3aa0', '#2a6aa0', '#a0a02a', '#3a8a3a', '#7a2a7a', '#5a8ab0', '#a05a2a'][i]; x.fillRect(20, 60 + i * 38, 26, 26); mdTxt(x, n, 56, 80 + i * 38, 20, '#222', 'bold', 'left'); mdTxt(x, `${18 + (i * 3) % 9}%`, w - 20, 80 + i * 38, 20, '#555', 'bold', 'right'); }); }).rotation.z = -0.03;
  MD.clock = mdCanvas(128, 128, () => {}); const clk = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), mdM(0xffffff, 0.6, 0, { map: MD.clock })); clk.position.set(-3.39, 2.35, -2.2); clk.rotation.y = Math.PI / 2; g.add(clk);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 8, 32), mdM(0x111, 0.4, 0.6)); rim.position.copy(clk.position); rim.rotation.y = Math.PI / 2; g.add(rim);
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 16), mdM(0x9a1010, 0.35, 0.3)); ext.position.set(-3.33, 0.55, -4.6); g.add(ext);
  mdBox(g, 0.05, 0.08, 0.05, -3.33, 0.82, -4.6, mdM(0x111, 0.4, 0.6)); mdSign(g, 0.18, 0.12, -3.39, 1.0, -4.6, Math.PI / 2, (x, w, h) => { x.fillStyle = '#b01010'; x.fillRect(0, 0, w, h); mdTxt(x, 'FIRE', w / 2, h * 0.7, 30, '#fff'); });
  mdBox(g, 0.5, 0.7, 0.14, -3.33, 1.6, -0.6, mdM(0x5a5d58, 0.5, 0.6)); mdBox(g, 0.04, 1.6, 0.04, -3.36, 2.6, -0.6, mdM(0x5a5d58, 0.5, 0.6));
  mdSign(g, 0.2, 0.06, -3.258, 1.8, -0.6, Math.PI / 2, (x, w, h) => { x.fillStyle = '#d6c23a'; x.fillRect(0, 0, w, h); mdTxt(x, '⚡ DANGER', w / 2, h * 0.75, 18, '#111'); });
  mdSign(g, 0.9, 0.6, -3.39, 1.55, -3.0, Math.PI / 2, (x, w, h) => { x.fillStyle = '#e6e8e4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#555'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
    x.font = 'italic 22px "Comic Sans MS", cursive'; x.textAlign = 'left'; const lines = [['#1a3a9a', 'FRI: 40 JARS → CITY'], ['#9a1a1a', 'DO NOT open the vault'], ['#1a3a9a', 'clones in at 6am'], ['#1a7a2a', 'trim crew: 3 + Mara'], ['#9a1a1a', 'WHO ATE THE BROWNIES??']];
    lines.forEach(([c, s], i) => { x.fillStyle = c; x.fillText(s, 18, 40 + i * 42); }); });
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.42, 16, 1, true), mdM(0x262626, 0.6, 0.4, { side: THREE.DoubleSide })); bin.position.set(-1.85, 0.21, -4.95); g.add(bin);
  for (let i = 0; i < 5; i++) { const pp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), mdM(0xd8d4c8, 0.9)); pp.position.set(-1.85 + (r() - 0.5) * 0.14, 0.4 + r() * 0.05, -4.95 + (r() - 0.5) * 0.14); g.add(pp); }
  const buck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.32, 16), mdM(0x5b4a10, 0.6)); buck.position.set(-2.4, 0.16, -4.3); g.add(buck);
  const mop = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8), mdM(0x8a6a3a, 0.7)); mop.position.set(-2.32, 0.75, -4.35); mop.rotation.z = -0.25; g.add(mop);
  // a pizza box on the floor by the rack, a crate of empty jars
  mdBox(g, 0.42, 0.05, 0.42, 0.25, 0.025, -1.6, mdM(0x8a6a44, 0.9), 0.4);
  const crate = new THREE.Group(); crate.position.set(-1.1, 0, -3.6); crate.rotation.y = 0.3; g.add(crate);
  mdBox(crate, 0.6, 0.3, 0.4, 0, 0.15, 0, mdM(0x4a3524, 0.9)); for (let i = 0; i < 6; i++) mdJar(crate, -0.2 + (i % 3) * 0.2, 0.3, -0.08 + Math.floor(i / 3) * 0.16, 1.1, r);
  // the neon sign over the door
  MD.neon = mdCanvas(512, 256, () => {}); mdNeon(0);
  const ns = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: MD.neon, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ns.position.set(0.7, 2.86, -5.58); g.add(ns); MD.neonMesh = ns;
  // cables
  mdCable(g, [[-0.9, 1.4, -2.5], [-1.0, 0.6, -2.55], [-1.1, 0.02, -2.4], [-0.2, 0.02, -2.2], [0.8, 0.02, -2.9], [1.5, 0.02, -3.2], [1.7, 0.7, -3.6]]);
  mdCable(g, [[-0.6, 1.5, -2.45], [-0.7, 0.3, -2.6], [-0.4, 0.015, -2.9], [0.4, 0.015, -3.4], [1.3, 0.015, -3.6]], 0.009);
  mdCable(g, [[2.3, 2.1, -3.7], [2.6, 0.6, -3.8], [3.0, 0.015, -3.4], [3.4, 0.015, -2.5]], 0.01);
  mdCable(g, [[-0.4, 3.0, -1.6], [-0.2, 3.3, -2.6], [0.9, 3.31, -2.6]], 0.008);
  mdCable(g, [[-2.5, 0.9, -1.6], [-2.6, 0.02, -1.9], [-1.4, 0.015, -2.3], [-1.0, 0.02, -2.2]], 0.008);
  // dust in the air (lit by the tube)
  const dn = 260, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dp[i * 3] = -1.5 + r() * 4.5; dp[i * 3 + 1] = 0.2 + r() * 3; dp[i * 3 + 2] = -4.8 + r() * 4.5; }
  const dg2 = new THREE.BufferGeometry(); dg2.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  MD.dust = new THREE.Points(dg2, new THREE.PointsMaterial({ color: 0xb8c8d0, size: 0.012, transparent: true, opacity: 0.45, depthWrite: false })); g.add(MD.dust);
  // lights (their full strength is in base; the start-up sequence scales them)
  const L = MD.lights, add = (k, l, x, y, z) => { l.position.set(x, y, z); l.userData.base = l.intensity; L[k] = l; g.add(l); };
  L.hemi = new THREE.HemisphereLight(0x223040, 0x040404, 0.1); L.hemi.userData.base = 0.1; g.add(L.hemi);
  add('tube', new THREE.PointLight(0xd6eeff, 0.95, 6, 2), 0.9, 3.05, -2.6);
  add('red', new THREE.PointLight(0xff2a14, 1.8, 5.5, 2), -3.1, 2.6, -3.6);
  add('grow', new THREE.PointLight(0xa640ff, 2.2, 5, 2), 0.7, 0.9, -5.1);
  add('tv', new THREE.PointLight(0xbfe8d0, 0.85, 2.4, 2), -0.3, 1.0, -1.2);
  add('news', new THREE.PointLight(0xbfd8ff, 0.7, 2.6, 2), 1.4, 1.4, -2.6);
  add('cams', new THREE.PointLight(0xc8dcff, 0.45, 3.0, 2), 1.9, 2.2, -2.8);
  add('neon', new THREE.PointLight(0x40ff7a, 0.9, 3.4, 2), 0.7, 2.8, -5.1);
  add('case', new THREE.PointLight(0xb9ffd0, 0.5, 1.5, 2), 1.95, 0.85, -1.0);
  add('desk', new THREE.PointLight(0x9affc0, 0.45, 1.6, 2), -2.75, 1.05, -1.1);
  // the tube casts real shadows (a cube map; only while the menu shows)
  MD.lights.tube.castShadow = true; { const sh = MD.lights.tube.shadow; sh.mapSize.set(1024, 1024); sh.bias = -0.004; sh.normalBias = 0.02; sh.radius = 3; sh.camera.near = 0.05; sh.camera.far = 9; sh.camera.layers.enable(MD_L); }
  // the starter glows the tube ends orange before it strikes
  MD.elec = [-0.57, 0.57].map(dx => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })); e.position.set(0.9 + dx, 3.29, -2.6); g.add(e); return e; });
  g.traverse(o => { o.layers.set(MD_L); if (o.isMesh) { const m = o.material, basic = !m || m.isMeshBasicMaterial || m.transparent; o.castShadow = !basic; o.receiveShadow = !basic; } });
  scene.add(g); MD.built = true;
  MD.fog = new THREE.FogExp2(0x050607, 0.13); MD.bg = new THREE.Color(0x020303);
}
function mdClockDraw() {
  const { c, x } = MD.clock.userData, w = c.width, d = new Date(); x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, w, w);
  x.save(); x.translate(w / 2, w / 2); x.strokeStyle = '#222'; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.lineWidth = i % 3 === 2 ? 5 : 2; x.beginPath(); x.moveTo(0, -54); x.lineTo(0, -46); x.stroke(); }
  const hand = (a, L, wd, col) => { x.save(); x.rotate(a); x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); x.moveTo(0, 8); x.lineTo(0, -L); x.stroke(); x.restore(); };
  hand((d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283, 30, 5, '#111'); hand(d.getMinutes() / 60 * 6.283, 44, 3, '#111'); hand(d.getSeconds() / 60 * 6.283, 46, 1.5, '#b01010'); x.restore();
  MD.clock.needsUpdate = true;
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
  const txt = (s, y, col) => { if (!on) { x.lineWidth = 3; x.strokeStyle = 'rgba(70,25,50,.55)'; x.strokeText(s, 220, y); return; } for (const b of [22, 8]) glow(col, b, () => { x.lineWidth = 3; x.strokeText(s, 220, y); }); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(s, 220, y); };
  txt('OPEN', 92, 'rgba(255,60,170,0.95)'); txt(on > 0.5 ? 'LATE' : 'L TE', 168, 'rgba(255,60,170,0.95)');
  MD.neon.needsUpdate = true;
}

/* ---------- live screens: camera feeds, the DZ counter, the scope */
function mdCamDraw(cm, t) {
  const { c, x } = cm.tex.userData, w = c.width, h = c.height, r = mdRand(Math.floor(t * 12) + cm.kind * 999);
  if (cm.snow) { const img = x.createImageData(w, h), d = img.data, rs = mdRand(Math.floor(performance.now() / 40) + cm.kind * 77); for (let i = 0; i < d.length; i += 4) { const v = rs() * 200; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } x.putImageData(img, 0, 0); cm.tex.needsUpdate = true; return; }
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

/* ---------- placing DOM on a 3D screen */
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

/* ---------- the menu on the TV: page 0 = play, page 1 = THE STASH (every top-bar tab) */
function mdStyle() {
  if (document.getElementById('mdStyle')) return;
  const s = document.createElement('style'); s.id = 'mdStyle'; s.textContent = `
body.mdOn #menu{background:radial-gradient(ellipse at 40% 50%,rgba(0,0,0,0) 45%,rgba(0,0,0,.55) 100%);backdrop-filter:none}
body.mdLob #mdTv,body.mdLob #mdDesc,body.mdLob #mdNews{display:none!important}
body.mdOn #menu>.cod-top,body.mdOn #menu>#evStrip,body.mdOn #menu>.cod-foot,body.mdOn #menu>.cod-main{display:none!important}
#mdTv,#mdDesc,#mdNews{position:absolute;left:0;top:0;transform-origin:0 0;display:none;z-index:2;overflow:hidden;border-radius:9% / 11%}
body.mdOn #mdTv.lit,body.mdOn #mdDesc.lit,body.mdOn #mdNews.lit{display:block}
#mdTv{width:600px;height:460px}#mdDesc{width:600px;height:460px;pointer-events:none}#mdNews{width:620px;height:440px;pointer-events:none}
.md-in{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;font-family:'Bahnschrift Condensed','Bahnschrift SemiBold Condensed',Bahnschrift,Impact,'Arial Narrow',sans-serif;font-weight:700;font-stretch:condensed;color:#eef6ef;
  text-shadow:0 0 6px rgba(200,255,220,.75),0 0 18px rgba(140,255,190,.35);animation:mdFlick 5s infinite steps(1)}
.md-in::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 2px,rgba(0,0,0,0) 2px 4px),radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)}
.lit.pwr .md-in{animation:mdPwr 1.6s ease-out both}
#mdList{display:flex;flex-direction:column;align-items:center}
#mdList .pg{font-family:'Courier New',monospace;font-size:22px;letter-spacing:.3em;color:#8fdcae;margin-bottom:6px}
#mdList button{all:unset;cursor:pointer;font-size:54px;line-height:1.0;letter-spacing:.02em;padding:0 22px;color:#eef6ef;text-transform:uppercase;transform:scaleY(1.04)}
#mdList.many button{font-size:46px}#mdList.lots button{font-size:39px}
#mdList button:hover,#mdList button:focus,#mdList button.on{background:rgba(220,255,230,.9);color:#0b1a12;text-shadow:none;box-shadow:0 0 22px rgba(170,255,200,.6)}
#mdList button.ex{color:#ffb3a6}#mdList button.sub{color:#bfe8ff}
#mdDesc .md-in{padding:30px 38px;text-align:center;gap:10px}
#mdDesc .d-h{font-size:64px;line-height:1}#mdDesc .d-s{font-family:'Courier New',monospace;font-weight:bold;font-size:30px;letter-spacing:.05em;line-height:1.3;color:#cfe9d6}
#mdDesc .d-k{font-family:'Courier New',monospace;font-size:24px;color:#8fdcae;letter-spacing:.1em}
#mdNews .md-in{justify-content:flex-start;align-items:stretch;padding:26px 40px 30px;color:#dde9ff;text-shadow:0 0 6px rgba(190,215,255,.7),0 0 16px rgba(120,170,255,.3)}
#mdNews .n-h{font-size:46px;text-align:center;letter-spacing:.06em;flex:none;border-bottom:3px solid rgba(200,220,255,.5);padding-bottom:6px;margin-bottom:8px}
#mdNews .n-b{flex:1;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(#000 85%,transparent)}
#mdNews .n-s{position:absolute;left:0;right:0;top:0;font-family:'Courier New',monospace;font-weight:bold;font-size:27px;line-height:1.28}
#mdNews .cn-v{margin-bottom:22px}#mdNews .cn-v b{font-family:'Bahnschrift Condensed',Bahnschrift,Impact,sans-serif;font-size:40px;letter-spacing:.04em}#mdNews .cn-v em{font-style:normal;font-size:18px;margin-left:10px;padding:0 6px;background:rgba(220,235,255,.9);color:#0a1420;text-shadow:none}
#mdNews .cn-v small{display:block;font-size:20px;opacity:.7}#mdNews .cn-name{font-size:24px;color:#ffe9a8}#mdNews ul{margin:6px 0 0;padding-left:22px;font-size:25px!important;line-height:1.3!important}#mdNews li{font-size:25px!important;margin-bottom:4px}
@keyframes mdFlick{0%{opacity:1}47%{opacity:.93}48%{opacity:1}82%{opacity:.97}83%{opacity:1}}
@keyframes mdPwr{0%{transform:scale(1,.01);filter:brightness(4) blur(2px)}10%{transform:scale(1,1.02);filter:brightness(2) blur(1px)}14%{transform:none;filter:brightness(.45) blur(1.5px)}60%{filter:brightness(.8) blur(.5px)}100%{transform:none;filter:none}}
`; document.head.appendChild(s);
}
const MD_DESC = { loadout: 'BUILD YOUR CLASSES · GUNS · ATTACHMENTS', streaks: 'PICK YOUR THREE SCORESTREAKS', locker: 'CAMOS · CHARMS · BANNERS', bpass: 'THE SEASON PASS', weekly: 'THIS WEEK\'S CHALLENGES', growop: 'GROW · CURE · SELL', rewards: 'PACKS · BUNDLES · SKINS', stats: 'YOUR STATS AND MATCHES', trophies: 'ACHIEVEMENTS · TRACERS · EMOTES', replay: 'REWATCH YOUR LAST MATCH' };
function mdDom() {
  mdStyle();
  const menu = document.getElementById('menu'); if (!menu) return;
  if (!document.getElementById('mdTv')) {
    const mk = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; menu.appendChild(d); return d; };
    const tv = mk('mdTv', '<div class="md-in"><div id="mdList"></div></div>');
    mk('mdDesc', '<div class="md-in"><div class="d-h" id="mdDh"></div><div class="d-s" id="mdDs"></div><div class="d-k" id="mdDk"></div></div>');
    mk('mdNews', '<div class="md-in"><div class="n-h">PATCH NOTES</div><div class="n-b"><div class="n-s" id="mdNs"></div></div></div>');
    tv.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b) mdHover(b); });
    tv.addEventListener('focusin', e => { const b = e.target.closest('button'); if (b) mdHover(b); });
    tv.addEventListener('click', e => { const b = e.target.closest('button'); if (b) mdPick(+b.dataset.i); });
    addEventListener('keydown', e => { if (MD.on && MD.page && (e.key === 'Escape' || e.key === 'Backspace')) { e.preventDefault(); mdPage(0); } }, true);
  }
  mdList();
}
const mdQ = s => document.querySelector('#menu ' + s);
function mdRows() {
  if (MD.page === 1) {
    const rows = [...document.querySelectorAll('#menu .cod-nav .cod-tab')].filter(b => !/^(nav-play|go-zombies|settings)$/.test(b.dataset.act) && b.style.display !== 'none').map(b => ({ lab: b.textContent.trim(), el: b, act: b.dataset.act }));
    rows.push({ lab: '◂ BACK', fn: () => mdPage(0), cls: 'sub' }); return rows;
  }
  const rows = [];
  for (const [sel, lab] of MD_ITEMS) {
    if (sel === '__stash') { rows.push({ lab, fn: () => mdPage(1), cls: 'sub' }); continue; }
    const t = mdQ('.cod-tiles ' + sel) || mdQ(sel); if (t && !t.hidden && t.style.display !== 'none') rows.push({ lab, el: t, cls: lab === 'QUIT' ? 'ex' : '' });
  }
  return rows;
}
function mdPage(n) { MD.page = n; MD.sig = ''; MD.hover = null; mdList(); try { sfx.ui(); } catch (e) {} const b = document.querySelector('#mdList button'); if (b && (inputMode === 'pad' || document.activeElement && document.activeElement.closest && document.activeElement.closest('#mdTv'))) b.focus(); }
function mdList() {
  const box = document.getElementById('mdList'); if (!box) return;
  const rows = mdRows(), sig = MD.page + ':' + rows.map(r => r.lab).join(','); MD.rows = rows;
  if (sig === MD.sig && box.children.length) return; MD.sig = sig;
  const n = rows.length + (MD.page ? 1 : 0); box.className = n > 10 ? 'lots' : n > 8 ? 'many' : '';
  box.innerHTML = (MD.page ? '<div class="pg">THE STASH</div>' : '') + rows.map((r, i) => `<button data-i="${i}" class="${r.cls || ''}">${r.lab}</button>`).join('');
  const first = box.querySelector(MD.hover != null ? `button[data-i="${MD.hover}"]` : 'button') || box.querySelector('button'); if (first) mdHover(first);
}
function mdPick(i) { const r = MD.rows && MD.rows[i]; if (!r) return; if (r.fn) return r.fn(); try { sfx.ui(); } catch (e) {} r.el.click(); }
function mdHover(b) {
  MD.hover = +b.dataset.i; for (const o of document.querySelectorAll('#mdList button.on')) o.classList.remove('on'); b.classList.add('on');
  const r = MD.rows && MD.rows[MD.hover]; if (!r) return; const t = r.el, q = s => t && t.querySelector(s) ? t.querySelector(s).textContent.trim() : '';
  const h = document.getElementById('mdDh'), s = document.getElementById('mdDs'), k = document.getElementById('mdDk'); if (!h) return;
  if (r.act) { h.textContent = r.lab; s.textContent = MD_DESC[r.act] || ''; k.textContent = ''; return; }
  if (r.fn) { h.textContent = MD.page ? 'BACK' : 'THE STASH'; s.textContent = MD.page ? 'TO THE MAIN MENU' : 'WEAPONS · LOCKER · SHOP · PASS · CAREER AND MORE'; k.textContent = ''; return; }
  const big = q('b'), span = q('span'); h.textContent = big && big !== r.lab && big.length < 26 ? big : r.lab; s.textContent = span || (r.lab === 'QUIT' ? 'CLOSE THE GAME' : ''); k.textContent = q('small');
}
function mdNewsFill() { const nb = document.getElementById('newsBody'), ns = document.getElementById('mdNs'); if (nb && ns && nb.innerHTML !== MD.newsSrc) { MD.newsSrc = nb.innerHTML; ns.innerHTML = nb.innerHTML; MD.newsY = -10; } }
function mdPadBack() {   // B on page 2 goes back to page 1
  try { const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); const b = !!(gp && gp.buttons[1] && gp.buttons[1].pressed); if (b && !MD.padB && MD.page) mdPage(0); MD.padB = b; } catch (e) {}
}

/* ---------- the start-up sequence: dark, the tube flickers on, the lamps, the neon, the sets one by one */
const MD_SEQ = { tube: 0.6, red: 2.0, neon: 2.4, grow: 2.6, desk: 2.8, case: 2.9, END: 5.6 };
function mdSnd(kind) {
  try { if (typeof actx === 'undefined' || !actx || actx.state !== 'running') return;
    if (kind === 'tink') { tone(2400, 0.04, 0.04, 'square'); burst(0.03, 3000, 0.08, 'highpass'); }
    else if (kind === 'crt') { burst(0.04, 5000, 0.12, 'highpass'); tone(70, 0.28, 0.22, 'sine', 40); tone(9500, 0.5, 0.012, 'sine', 9000); }
    else if (kind === 'buzz') tone(118, 0.35, 0.05, 'sawtooth', 120);
    else if (kind === 'clunk') { burst(0.12, 600, 0.35); tone(55, 0.2, 0.3, 'sine', 35); }
  } catch (e) {}
}
function mdIntroK(at, t) {   // 0 before, a short stutter, then 1
  if (t < at) return 0; const u = t - at; if (u > 0.5) return 1;
  return Math.sin(u * 61 + at * 7) > 0.1 ? 0.25 + u : 0.05;
}
function mdIntroSkip() { if (MD.intro != null && MD.intro < MD_SEQ.END) MD.intro = MD_SEQ.END; }
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (MD.on) mdIntroSkip(); }, true));
function mdApplyLights(t) {
  const tvK0 = () => MD.scr && MD.scr.warm || 0;
  const L = MD.lights, I = MD.intro, k = n => I == null ? 1 : mdIntroK(MD_SEQ[n] || 0, I);
  // THE TUBE: the starter glows both ends orange, it tries a few times, strikes, then warms from dim to full
  let kt = 1, elec = 0;
  if (I != null) { const u = I - MD_SEQ.tube;
    if (u < 0) kt = 0;
    else if (u < 1.0) { elec = Math.min(1, u * 3); const blink = (u > 0.34 && u < 0.39) || (u > 0.6 && u < 0.63) || (u > 0.82 && u < 0.88); kt = blink ? 0.8 : 0; }
    else kt = Math.min(1, 0.5 + (u - 1.0) * 0.8); }
  const fl = (Math.sin(t * 37) > 0.2 && (t % 6.3) < 0.35) ? 0.25 : 1; kt *= fl;
  L.tube.intensity = L.tube.userData.base * kt; MD.tube.material.color.setRGB(0.02 + 0.98 * kt, 0.022 + 0.978 * kt, 0.025 + 0.975 * kt); MD.cone.material.opacity = 0.012 * kt;
  for (const e of MD.elec) { const on = elec > 0.02 && kt < 0.5, f = elec * (0.8 + Math.sin(t * 90 + e.id) * 0.2); e.visible = on; e.material.color.setRGB(1.6 * f, 0.55 * f, 0.15 * f); }
  const kr = k('red'); L.red.intensity = (1.4 + Math.sin(t * 2.2) * 0.5) * kr; MD.redLamp.material.color.setRGB(0.012 + 0.988 * kr, 0.16 * kr + 0.004, 0.08 * kr + 0.004);
  const kg = I == null ? 1 : Math.min(1, Math.max(0, (I - MD_SEQ.grow) / 0.8)); L.grow.intensity = L.grow.userData.base * kg; MD.doorMat.color.setScalar(0.003 + 0.997 * kg); MD.spill.material.opacity = 0.2 * kg;
  L.desk.intensity = L.desk.userData.base * k('desk'); const kc = k('case'); L.case.intensity = L.case.userData.base * kc; MD.caseLight.material.color.setRGB(0.72 * kc + 0.004, kc + 0.004, 0.82 * kc + 0.004);
  const kn = k('neon'), no = (t % 9) < 0.25 ? 0 : 1, nv = kn > 0.5 ? no : kn > 0.1 ? 0.5 : 0; if (nv !== MD.neonOn) { MD.neonOn = nv; mdNeon(nv); } L.neon.intensity = L.neon.userData.base * (nv ? 1 : 0.1) * Math.min(1, kn * 2);
  MD.neonMesh.visible = I == null || I > MD_SEQ.neon - 0.05;
  MD.dust.material.opacity = 0.22 * Math.min(1, kt + 0.15 * kg);   // dust only shows in light
  L.hemi.intensity = 0.1 * Math.min(1, kt * 0.75 + kg * 0.25);
  const ka = Math.min(1, kt * 0.75 + kg * 0.25 + tvK0() * 0.2); MD.fog.color.setRGB(0.0196 * ka, 0.0235 * ka, 0.0275 * ka); MD.bg.setRGB(0.008 * ka, 0.012 * ka, 0.012 * ka);   // haze and black show only what is lit    // the bounce light comes from what is switched on
  // THE SETS: a dot, a line, the picture opens, then the phosphor warms up over about a second and a half
  let tvOn = 0, tvK = 0, newsK = 0;
  for (const c of MD.tvs) { const u = I == null ? 9 : I - c.at, m = c.screen.material, sc = c.screen.scale;
    if (u < 0) { sc.set(1, 1, 1); m.emissiveIntensity = 0; c.warm = 0; }
    else if (u < 0.1) { sc.set(0.03, 0.02, 1); m.emissiveIntensity = c.base * 6; c.warm = 0.15; }
    else if (u < 0.22) { sc.set(0.03 + (u - 0.1) / 0.12 * 0.97, 0.02, 1); m.emissiveIntensity = c.base * 5; c.warm = 0.2; }
    else if (u < 0.38) { sc.set(1, 0.02 + (u - 0.22) / 0.16 * 0.98, 1); m.emissiveIntensity = c.base * 2.5; c.warm = 0.3; }
    else { sc.set(1, 1, 1); c.warm = Math.min(1, 0.35 + (u - 0.38) / 1.4 * 0.65); m.emissiveIntensity = c.base * c.warm; tvOn += c.warm; }
    if (c === MD.scr) tvK = c.warm; if (c === MD.news) newsK = c.warm;
    if (I != null && u >= 0 && !c.snd) { c.snd = 1; mdSnd('crt'); } }
  for (const cm of MD.cams) cm.snow = I != null && I > cm.tvAt && I < cm.tvAt + 1.2;   // the camera feeds sync in from static
  L.tv.intensity = (0.8 + Math.sin(t * 50) * 0.04) * tvK; L.news.intensity = L.news.userData.base * newsK; L.cams.intensity = L.cams.userData.base * Math.min(1, tvOn / 4);
  const lit = (el, crt) => { if (!el) return; const on = I == null || I > crt.at + 0.3; if (on && !el.classList.contains('lit')) { el.classList.add('lit'); if (I != null) { el.classList.add('pwr'); setTimeout(() => el.classList.remove('pwr'), 1700); } } else if (!on) el.classList.remove('lit'); };
  lit(document.getElementById('mdTv'), MD.scr); lit(document.getElementById('mdDesc'), MD.desc); lit(document.getElementById('mdNews'), MD.news);
  for (const p of MD.pilot) p.visible = I == null || I > 3.1;
  MD.ledF.visible = MD.scF.visible = I == null || I > 3.2;
  MD.strip.visible = MD.reg.visible = MD.counter.visible = I == null || I > 1.8;
  if (I != null) { if (!MD.sTube && I > MD_SEQ.tube + 0.34) { MD.sTube = 1; mdSnd('tink'); } if (!MD.sTube2 && I > MD_SEQ.tube + 1.0) { MD.sTube2 = 1; mdSnd('tink'); mdSnd('buzz'); } if (!MD.sRed && I > MD_SEQ.red) { MD.sRed = 1; mdSnd('clunk'); } if (!MD.sNeon && I > MD_SEQ.neon) { MD.sNeon = 1; mdSnd('buzz'); } }
}


/* ---------- each frame */
function mdTick(dt) {
  const want = mdWant();
  if (want && !MD.built) { try { mdBuild(); mdDom(); } catch (e) { MD.failed = true; reportError(e); } }
  if (MD.failed) return;
  if (want !== MD.on) { MD.on = want; document.body.classList.toggle('mdOn', want); if (want) { MD.sig = ''; MD.page = 0; mdDom(); if (!MD.introDone) { MD.introDone = true; MD.intro = window.MD_NOINTRO || curScreen !== 'menu' || S.menuStyle === 'home' ? null : 0; } } }
  if (want) { const lob = curScreen === 'lobby' || MT_SCR.includes(curScreen) || (curScreen === 'menu' && S.menuStyle === 'home'); if (lob !== MD.lob) { MD.lob = lob; document.body.classList.toggle('mdLob', lob); } MD.vk = MD.vk == null ? +lob : MD.vk + ((lob ? 1 : 0) - MD.vk) * Math.min(1, dt * 3.2); }
  else if (MD.lob) { MD.lob = false; document.body.classList.remove('mdLob'); }
  if (MD.g) MD.g.visible = want;   // hidden outside the menu, so its lights never cost the game anything
  if (!want) return;
  MD.t += dt; const t = MD.t;
  if (MD.intro != null) { MD.intro += dt; if (MD.intro > MD_SEQ.END) MD.intro = null; }
  mdApplyLights(t);
  MD.camT = (MD.camT || 0) + dt; if (MD.camT > 1 / 12 || MD.cams.some(c => c.snow)) { MD.camT = 0; MD.camI = ((MD.camI || 0) + 1) % MD.cams.length; mdCamDraw(MD.cams[MD.camI], t); mdScopeDraw(t); }
  if (!MD.ledT || t - MD.ledT > 1) { MD.ledT = t; mdLedDraw(); mdClockDraw(); }
  const now = performance.now(); if (!MD.listT || now - MD.listT > 1000) { MD.listT = now; mdList(); mdNewsFill(); }   // real time: slow machines still refresh
  mdPadBack();
  // the patch notes crawl up, then start again
  const ns = document.getElementById('mdNs'); if (ns) { MD.newsY = (MD.newsY || 0) + dt * 16; const hgt = ns.scrollHeight || 1, box = ns.parentNode.clientHeight || 300; if (MD.newsY > hgt - box * 0.4) MD.newsY = -box * 0.6; ns.style.transform = `translateY(${-Math.max(0, MD.newsY)}px)`; }
  // ember glow, smoke, dust drift
  MD.ember.material.color.setRGB(1, 0.3 + Math.sin(t * 3) * 0.1, 0.08); MD.ember.getWorldPosition(MD.emberW);
  for (const p of MD.smoke) { p.t += dt; const u = (p.t % 4) / 4; p.s.position.set(MD.emberW.x + Math.sin(u * 7 + p.t * 0.3) * 0.05 * u * 3, MD.emberW.y + u * 1.1, MD.emberW.z + Math.cos(u * 5) * 0.03 * u * 3); const sc = 0.04 + u * 0.3; p.s.scale.set(sc, sc, 1); p.s.material.opacity = Math.sin(u * Math.PI) * 0.22; }
  MD.dust.rotation.y = Math.sin(t * 0.05) * 0.05; MD.dust.position.y = Math.sin(t * 0.2) * 0.04;
  MD.counter.material.color.setScalar(0.5 + 0.5 * (Math.sin(t * 5) > 0 ? 1 : 0.4)); MD.counter.material.color.r = 1;
}
function mdCamera() {   // the menu view looks at the TVs; the lobby view at your soldier by the grow-room door (MD.vk blends them)
  const t = MD.t, o = MD.g.position, k = MD.vk || 0, e = k * k * (3 - 2 * k), L = (a, b) => a + (b - a) * e;
  MD.mx += ((MD.tmx || 0) - MD.mx) * 0.04; MD.my += ((MD.tmy || 0) - MD.my) * 0.04;
  const px = L(MD.mx * 0.12, MD.mx * 0.05), py = L(MD.my * 0.06, MD.my * 0.03);
  camera.position.set(o.x + L(0.55, 0.2) + Math.sin(t * 0.21) * L(0.05, 0.03) + px, o.y + L(1.58, 1.38) + Math.sin(t * 0.33) * 0.02 - py, o.z + L(0.35, -0.15));
  camera.lookAt(_mdV.set(o.x + L(0.15, 0.3) + MD.mx * L(0.25, 0.08), o.y + L(1.36, 1.02) - MD.my * L(0.12, 0.05), o.z + L(-4, -4.3)));
  const fov = L(52, 46); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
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
  camera.layers.set(MD_L); scene.fog = MD.fog; scene.background = MD.bg; scene.environment = null; renderer.toneMappingExposure = 0.9 * (MD.expK || 1);
  // the room gets its own clean picture: none of the map's colour grade, height fog, light shafts, ray-traced map shadows, depth blur or motion blur
  const keep = {}, off = { rtShadows: false, shafts: false, hfog: false, dof: false, mblur: 'off', shadowLift: 0 }; for (const k in off) { keep[k] = S[k]; S[k] = off[k]; }
  const hasGP = typeof GP !== 'undefined', gr = hasGP && GP.grade, gm = hasGP && GP.gradeMap, hasOS = typeof OS !== 'undefined', osOn = hasOS && OS.on;
  if (hasGP) { GP.grade = MD.grade || (MD.grade = { tint: [1, 1, 1], sh: [0, 0, 0], sat: 1 }); GP.gradeMap = curMap; }
  if (hasOS) OS.on = false;   // the shadow cache only knows the map
  // the room never moves: draw the tube's shadow cube a few times after it is built, then keep it (six views a frame were too heavy)
  const sm = renderer.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate; sm.autoUpdate = false; if ((MD.shN = MD.shN == null ? 3 : MD.shN) > 0) { MD.shN--; sm.needsUpdate = true; }
  try { return _mdRender.apply(this, arguments); }
  finally { camera.layers.mask = lay; scene.fog = fog; scene.background = bg; scene.environment = env; renderer.toneMappingExposure = ex; for (const k in keep) S[k] = keep[k];
    if (hasGP) { GP.grade = gr; GP.gradeMap = gm; } if (hasOS) OS.on = osOn; sm.autoUpdate = au; sm.needsUpdate = nu;
    if (!MD.lob) try { mdPlace(document.getElementById('mdTv'), MD.scr, 0.9); mdPlace(document.getElementById('mdDesc'), MD.desc, 0.92); mdPlace(document.getElementById('mdNews'), MD.news, 0.9); } catch (e) {} }
};
window.MD_GET = () => MD;
window.MD_PAGE = n => mdPage(n);

// 1.2.146: the controller steps through the TV list in order. ui.js spatialFocus compares on-screen boxes; the rows on the
// tilted, perspective-drawn TV have boxes that overlap their neighbours, so the next row was ruled out and one got skipped.
const _mdSpatial = spatialFocus;
spatialFocus = function (d) {
  const bs = MD.on && !MD.lob ? [...document.querySelectorAll('#mdList button')] : [];
  if (!bs.length || (d !== 'up' && d !== 'down')) return _mdSpatial.apply(this, arguments);
  const a = document.activeElement, i = bs.indexOf(a);
  const n = i < 0 ? bs[0] : bs[(i + (d === 'down' ? 1 : -1) + bs.length) % bs.length];
  try { n.focus(); } catch (e) {} try { sfx.ui(); } catch (e) {}
};
window.MD_STEP = d => spatialFocus(d);
