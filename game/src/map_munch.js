/* ================================================================== CORE map (1.2.223): MUNCHIES
   A drive-through burger joint laid out from the first floor plan the owner sent (scale bar 50 ft; built 17% bigger so the
   kitchen aisles and doors are wide enough to fight in). Numbers in brackets are the plan's own legend.
     MID    - INDOOR DINING (7) with the DIGITAL ORDERING STREET (6), booths and long tables, glass on two sides;
              the FRONT COUNTER (8) opens into the KITCHEN (9) along the north wall
     EAST   - the restrooms, the service corridor, the cooler and freezer, the bike store; a passage links them
     SOUTH  - the PORCH (4), an L of roof round the dining room, OUTDOOR DINING (3) and the PEDAL POWER BIKES (5)
     ROUND  - the DRIVE-THROUGH (2) along the north and east sides, the ENTRY PLAZA (1), the parking lot on the west
   Spawns: the drive-through lane (east) and the parking lot (south-west).
   Coordinates come straight off two enlarged crops of the plan: mA (the building) and mB (the porch).
   Every collider comes from fixed numbers so every machine builds the same map. */
const mAx = a => a / 40 - 18.125, mAz = a => a / 40 - 28.5, mBx = b => b / 32 - 28.125, mBz = b => b / 32 - 19.75;
const MN_H = 4.2, MN_PH = 4.2;                                                   // ceilings: the building, the porch
const mnCurb = z => 28.2 - 25.7 * (z + 6.6) / 32.6;                              // the kerb between the lawn and the slanted lane
const mnHedge = z => 38 - 32 * (z + 7.5) / 40;                                   // the hedge on the far side of the lane
function mnLawn(x, z) {
  if (x > 20.6 && x < 27.6 && z > -25.4 && z < -6.6) return true;
  if (z > 1.2 && z < 25 && x > 2.4 && x < mnCurb(z) - 0.4) return !(x < 13.4 && z < 8.6);
  return z > 25.4 && z < 31 && x > -16 && x < Math.min(6, mnCurb(Math.min(z, 26)) + 2);
}
function mnCanvas(w, h, draw, glow = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(glow, glow, glow), roughness: 0.6 });
}
function mnMats() {
  if (MAT.mnSign) return;
  const std = (hex, r, m = 0, set) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: r, metalness: m }, set ? { map: set.map, bumpMap: set.bump, bumpScale: 0.006 } : {}));
  MAT.mnBrick = std(0xf0ece2, 0.9, 0, TEX.brick);
  MAT.mnBooth = std(0x3f8a4c, 0.72); MAT.mnBooth2 = std(0x7a4a9a, 0.72); MAT.mnSeat = std(0xe8b23a, 0.7);
  MAT.mnTop = std(0xd8ac74, 0.6, 0, TEX.planks || TEX.wood);
  // drawn surfaces (clean tiles and paint, the same with or without the downloaded scans)
  const surf = (hex, r, n, grout, vary, size = 256) => {
    const rg = makeRng(hex & 0xffff), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), q = size / n;
    g.fillStyle = grout; g.fillRect(0, 0, size, size);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 232 + (rg() - 0.5) * vary; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; const e = grout === '#fff' ? 0 : 1.5; g.fillRect(i * q + e, j * q + e, q - 2 * e, q - 2 * e); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rg() < 0.5 ? '0,0,0' : '255,255,255'},${rg() * 0.05})`; g.fillRect(rg() * size, rg() * size, 1 + rg() * 3, 1 + rg() * 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({ map: t, color: C(hex), roughness: r });
  };
  MAT.mnTile = surf(0xe9e2d2, 0.62, 6, '#b8b4aa', 26); MAT.mnKTile = surf(0xb8604c, 0.72, 10, '#8a7a72', 40);
  MAT.mnDeck = surf(0xcfc4ae, 0.9, 4, '#a8a498', 30); MAT.mnPave = surf(0x8a8680, 0.95, 12, '#8c8c8c', 70);
  MAT.mnWall = surf(0xf3ecdc, 0.9, 1, '#fff', 0); MAT.mnWC = surf(0xdff0e8, 0.55, 12, '#c4ccc8', 10);
  MAT.mnCeil = surf(0xf3ecdc, 0.95, 1, '#fff', 0); MAT.mnCeil.emissive = C(0xf0e4cc); MAT.mnCeil.emissiveIntensity = 0.16;
  MAT.mnGrass = surf(0x6f9f42, 1, 64, '#fff', 90); MAT.mnInox = surf(0xb4babd, 0.5, 1, '#fff', 0); MAT.mnInox.metalness = 0.3;
  MAT.mnSolar = std(0x16264a, 0.4, 0.3);
  MAT.mnSign = neonMat('MUNCHIES', '#7dff6a', 'burgers · shakes · open 4:20', '#0c140c', 1024, 256);
  MAT.mnDrive = neonMat('DRIVE THRU', '#ffc93a', 'turn your music down', '#14100a', 768, 192);
  MAT.mnPedal = neonMat('PEDAL POWER', '#5ad8ff', 'you ride · we fry', '#08121a', 768, 192);
  MAT.mnMenu = mnCanvas(1024, 256, (g, w, h) => {
    g.fillStyle = '#12160f'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    [['BURGERS', ['The Big Toke  7.10', 'Double Bake  8.40', 'Baked Bean  5.50']], ['SIDES', ['Cottonmouth Fries  4.20', 'Stoned Rings  3.90', 'Loaded Nugs  6.00']], ['SHAKES', ['Purple Haze  4.80', 'Mint Kush  4.80', 'Cookies  5.20']], ['COMBOS', ['No. 4  11.00', 'No. 20  12.50', 'The Whole Zip  28.00']]].forEach(([t, l], i) => {
      const x = 24 + i * 252; g.fillStyle = '#7dff6a'; g.font = 'bold 34px sans-serif'; g.fillText(t, x, 44); g.fillStyle = '#ffc93a'; g.fillRect(x, 70, 210, 4);
      g.fillStyle = '#f4f0e0'; g.font = '21px sans-serif'; l.forEach((s, k) => g.fillText(s, x, 108 + k * 46)); });
    // the night cook took the shake off (map_munch_story.js)
    g.strokeStyle = '#ff4a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(520, 112); g.lineTo(728, 102); g.stroke(); g.save(); g.translate(666, 88); g.rotate(-0.1); mnsT(g, 'OFF! - Nell', 0, 0, 26, 150, MNS_HAND, '#ff6a5a', 'center'); g.restore();
  }, 0.9);
  MAT.mnKiosk = mnCanvas(256, 448, (g, w, h) => {
    g.fillStyle = '#f2efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7a3c'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 34px sans-serif'; g.fillText('ORDER', w / 2, 47);
    const cs = ['#d8843a', '#e8b23a', '#7a4a9a', '#c8463a', '#5a9a4a', '#3a7ac8']; cs.forEach((c, i) => { const x = 66 + (i % 2) * 124, y = 130 + ((i / 2) | 0) * 92; g.fillStyle = c; g.beginPath(); g.arc(x, y, 32, 0, TAU); g.fill(); g.fillStyle = '#333'; g.fillRect(x - 34, y + 38, 68, 7); });
    g.fillStyle = '#ffc93a'; g.fillRect(20, h - 58, w - 40, 42); g.fillStyle = '#222'; g.font = 'bold 24px sans-serif'; g.fillText('START', w / 2, h - 29);
  }, 0.75);
}
// a flat piece of ground from a list of corners [x, z]
function mnPoly(key, pts, y, tile = 4) {
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
  const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv.array; for (let i = 0; i < uv.length; i++) uv[i] /= tile;
  batchAdd(key, g, mat4(0, y, 0, -Math.PI / 2, 0, 0), false);
}
// plan walls: positions in crop A pixels; holes [centre px, width m, sill m, height m, glass]
const mnHoles = (l, a) => l.map(q => ({ at: (q[0] - a) / 40, w: q[1], b: q[2] || 0, h: q[3] || 2.5, open: !q[4] }));
function mnX(az, a0, a1, key, holes = [], t = 0.22, h = MN_H) { wall(mAx(a0), mAz(az), mAx(a1), mAz(az), h, key, { t, holes: mnHoles(holes, a0) }); }
function mnZ(ax, a0, a1, key, holes = [], t = 0.22, h = MN_H) { wall(mAx(ax), mAz(a0), mAx(ax), mAz(a1), h, key, { t, holes: mnHoles(holes, a0) }); }
// ---- furniture
function mnChair(x, z, dx, dz, y = 0) {   // a chair facing (dx, dz): looks only
  B('mnSeat', 0.42, 0.05, 0.42, x, y + 0.46, z, 0, 0, 0, false); B('dark', 0.3, 0.44, 0.3, x, y + 0.22, z, 0, 0, 0, false);
  B('mnSeat', dx ? 0.05 : 0.42, 0.42, dx ? 0.42 : 0.05, x - dx * 0.2, y + 0.7, z - dz * 0.2, 0, 0, 0, false);
}
function mnTable(x, z, w, d, n = 0) {     // a long table with n chairs on each long side
  B('mnTop', w, 0.07, d, x, 0.76, z); B('dark', Math.max(0.3, w - 0.7), 0.72, Math.max(0.3, d - 0.7), x, 0.36, z);
  PZ(x, 0, z, w, 0.8, d);
  const ax = w > d, L = ax ? w : d;
  for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * L; for (const s of [-1, 1]) ax ? mnChair(x + o, z + s * (d / 2 + 0.25), 0, -s) : mnChair(x + s * (w / 2 + 0.25), z + o, -s, 0); }
}
function mnRound(x, z) {
  CYL('mnTop', 0.55, 0.55, 0.06, 20, x, 0.76, z); CYL('dark', 0.06, 0.06, 0.72, 8, x, 0.37, z, 0, 0, 0, false); CYL('dark', 0.32, 0.36, 0.05, 14, x, 0.03, z, 0, 0, 0, false);
  PZ(x, 0, z, 0.85, 0.8, 0.85); for (const [a, b] of [[0.85, 0], [-0.85, 0], [0, 0.85], [0, -0.85]]) mnChair(x + a, z + b, -Math.sign(a), -Math.sign(b));
}
// a bench seat with a tall back: long side along x (or z); face = which way you sit (+1 / -1)
function mnBench(x, z, len, alongX, face, key = 'mnBooth', h = 1.25) {
  const w = (a, b) => alongX ? [a, b] : [b, a];
  { const [a, b] = w(len, 0.28); blk(x - (alongX ? 0 : face * 0.3), z - (alongX ? face * 0.3 : 0), a, b, h, key, { walk: false }); }
  { const [a, b] = w(len, 0.6); blk(x + (alongX ? 0 : face * 0.14), z + (alongX ? face * 0.14 : 0), a, b, 0.46, key, { walk: true }); }
}
function mnCurved(x, z, open, key) {      // a round booth; open = the angle its gap faces
  const a0 = open + 0.75, a1 = a0 + TAU - 1.5, inner = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 26, 1, true, a0, TAU - 1.5), ix = g.index.array, n = g.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; return g; };   // a round wall seen from its inside
  batchAdd(key, new THREE.CylinderGeometry(1.15, 1.15, 1.2, 26, 1, true, a0, TAU - 1.5), mat4(x, 0.6, z)); batchAdd(key, inner(0.98, 1.2), mat4(x, 0.6, z), false); batchAdd(key, inner(0.56, 0.46), mat4(x, 0.23, z), false);
  for (const [r0, r1, y] of [[0.97, 1.16, 1.2], [0.56, 0.99, 0.46]]) batchAdd(key, new THREE.RingGeometry(r0, r1, 26, 1, a0 - Math.PI / 2, TAU - 1.5), mat4(x, y, z, -Math.PI / 2), false);
  for (const a of [a0, a1]) for (const [r0, r1, h] of [[0.97, 1.16, 1.2], [0.56, 0.98, 0.46]]) { const r = (r0 + r1) / 2; B(key, r1 - r0, h, 0.03, x + Math.sin(a) * r, h / 2, z + Math.cos(a) * r, 0, a - Math.PI / 2, 0, false); }
  CYL('mnTop', 0.45, 0.45, 0.06, 18, x, 0.78, z); CYL('dark', 0.05, 0.05, 0.75, 6, x, 0.4, z, 0, 0, 0, false);
  PZ(x, 0, z, 2.0, 1.2, 2.0);
}
function mnKiosk(x, z, face) {            // an order kiosk: screens on both sides
  blk(x, z, 0.75, 0.3, 2.1, 'dark', { walk: false }); for (const s of [-1, 1]) batchAdd('mnKiosk', new THREE.PlaneGeometry(0.64, 1.12), mat4(x, 1.42, z + s * 0.16, 0, s > 0 ? 0 : Math.PI, 0), false);
}
function mnLine(ax0, ax1, az0, az1, h = 0.94) {   // a run of kitchen counter between plan pixels
  const x0 = mAx(ax0), x1 = mAx(ax1), z0 = mAz(az0), z1 = mAz(az1); blk((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h, 'mnInox', { walk: false });
  B('steel', x1 - x0 + 0.04, 0.04, z1 - z0 + 0.04, (x0 + x1) / 2, h + 0.01, (z0 + z1) / 2, 0, 0, 0, false); return [x0, x1, (z0 + z1) / 2, z1 - z0];
}
function mnHood(ax0, ax1, az, d = 1.1) { const x0 = mAx(ax0), x1 = mAx(ax1), z = mAz(az); blk((x0 + x1) / 2, z, x1 - x0, d, 0.55, 'mnInox', { y: 2.5, walk: false }); B('signalCold', x1 - x0 - 0.4, 0.03, 0.2, (x0 + x1) / 2, 2.49, z, 0, 0, 0, false); B('mnInox', 0.7, MN_H - 3, 0.6, (x0 + x1) / 2, (MN_H + 3) / 2, z, 0, 0, 0, false); }
function mnShake(x, y, z) {               // a shake machine, its front to the north
  const b = (k, w, h, d, dx, dy, dz) => B(k, w, h, d, x + dx, y + dy, z + dz, 0, 0, 0, false);
  b('mnInox', 0.42, 0.05, 0.42, 0, 0.03, 0); b('mnInox', 0.42, 0.36, 0.2, 0, 0.22, 0.1); b('paintRed', 0.42, 0.24, 0.42, 0, 0.5, 0); b('paintWhite', 0.36, 0.07, 0.01, 0, 0.55, -0.213); b('dark', 0.3, 0.012, 0.16, 0, 0.06, -0.1); CYL('mnInox', 0.16, 0.18, 0.05, 14, x, y + 0.645, z, 0, 0, 0, false);
  for (const s of [-0.1, 0.1]) { CYL('mnInox', 0.025, 0.018, 0.09, 8, x + s, y + 0.34, z - 0.12, 0, 0, 0, false); b('dark', 0.025, 0.12, 0.02, s, 0.42, -0.23); }
}
function mnShelf(x, z, w, d, h = 1.95) {  // stock shelving you cannot see through
  blk(x, z, w, d, h, 'mnInox', { noDraw: true, walk: false }); const ax = w > d, L = ax ? w : d, ks = ['cloth1', 'wood', 'paintWhite', 'mnSeat', 'mnBooth'];
  for (let r = 0; r < 4; r++) { B('steel', w, 0.04, d, x, 0.12 + r * 0.6, z, 0, 0, 0, false); if (r < 3) for (let i = 0; i < Math.floor(L / 0.55); i++) { const o = -L / 2 + 0.3 + i * 0.55, k = ks[(i * 3 + r * 2) % 5], bh = 0.32 + ((i + r) % 3) * 0.09; B(k, ax ? 0.5 : w - 0.08, bh, ax ? d - 0.08 : 0.5, x + (ax ? o : 0), 0.15 + r * 0.6 + bh / 2, z + (ax ? 0 : o), 0, 0, 0, false); } }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B('steel', 0.05, h, 0.05, x + a * (w / 2 - 0.03), h / 2, z + b * (d / 2 - 0.03), 0, 0, 0, false);
}
function mnHedgeBox(x, z, w, d, h = 1.15) { blk(x, z, w, d, h, 'leaf', { walk: false }); }
function mnBike(x, z) {                   // a stationary bike on a stand
  for (const s of [-1, 1]) { batchAdd('rubber', new THREE.TorusGeometry(0.33, 0.035, 6, 20), mat4(x, 0.42, z + s * 0.52, 0, Math.PI / 2, 0)); beam('steel', x - 0.25, 0.03, z + s * 0.6, x + 0.25, 0.03, z + s * 0.6, 0.05, 0.05); }
  const k = 'mnBooth'; beam(k, x, 0.42, z + 0.52, x, 0.95, z + 0.25, 0.05, 0.05); beam(k, x, 0.9, z + 0.27, x, 0.85, z - 0.35, 0.05, 0.05); beam(k, x, 0.35, z, x, 0.9, z + 0.27, 0.05, 0.05); beam(k, x, 0.35, z, x, 0.85, z - 0.35, 0.05, 0.05); beam(k, x, 0.42, z - 0.52, x, 1.05, z - 0.36, 0.05, 0.05);
  B('dark', 0.5, 0.05, 0.05, x, 1.08, z - 0.36, 0, 0, 0, false); B('dark', 0.16, 0.06, 0.28, x, 1.0, z + 0.3, 0, 0, 0, false); B('paintYellow', 0.35, 0.3, 0.3, x + 0.42, 0.15, z + 0.4); PZ(x, 0, z, 0.55, 1.05, 1.6);
}
function mnTruck(x, z) {                  // a delivery truck, nose to the south
  blk(x, z - 1.1, 2.4, 5, 2.5, 'paintWhite', { y: 0.55, walk: false }); blk(x, z + 2.5, 2.3, 1.9, 1.9, 'mnBooth', { y: 0.4, walk: false }); B('glassDark', 2.0, 0.7, 0.05, x, 1.85, z + 3.46, 0, 0, 0, false);
  blk(x, z, 1.9, 6.6, 0.5, 'dark', { y: 0.1, walk: false }); for (const s of [-1, 1]) for (const o of [-2.6, 2.4]) CYL('rubber', 0.45, 0.45, 0.3, 14, x + s * 1.02, 0.45, z + o, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) batchAdd('mnSign', new THREE.PlaneGeometry(4, 1), mat4(x + s * 1.215, 1.9, z - 1.1, 0, s * Math.PI / 2, 0), false);
}
function buildMunchies() {
  buildMap2Materials(); isleMaterials(); mnMats(); mnsMats(); MNS.tapes = [];
  /* ================= the ground */
  floorQuad(0, 0, 120, 110, -0.02, 'mnGrass', 5);
  mnPoly('asphalt', [[-46, -34], [44, -34], [44, -14], [mnHedge(-7.5), -7.5], [mnHedge(34), 34], [mnCurb(34), 34], [mnCurb(-6.6), -6.6], [28, -25.6], [20.4, -27.6], [-28, -27.6], [-28, 34], [-46, 34]], 0.012, 5);
  floorQuad(-31.6, -7.7, 9.6, 19.6, 0.002, 'mnPave', 3);                                       // the pad by the parking lot
  mnPoly('mnPave', [[-28, -18], [-28, -24], [-24.5, -29.4], [-16.4, -29.4], [-16.4, -18]], 0.024, 3);     // (1) the entry plaza
  floorQuad(0.8, -27.2, 40, 1.6, 0, 'mnDeck', 3);                                            // the strip along the north wall
  floorQuad((mBx(120) + mBx(955)) / 2, (mBz(57) + mBz(1222)) / 2, 26.1, 36.4, 0.006, 'mnDeck', 3);     // (4) the porch
  floorQuad(-13.2, 21.6, 30.2, 6.5, 0.004, 'mnPave', 3);                                       // (3) outdoor dining
  floorQuad(-22.4, 28.2, 11.8, 7, 0.004, 'mnPave', 3);
  floorQuad(3.6, 4.4, 3.8, 7.4, 0.004, 'mnDeck', 3); floorQuad(9.2, 5.6, 7.6, 5.6, 0.004, 'rubber', 3);       // (5) the bikes
  floorQuad(24, -20.4, 8, 1.8, 0.004, 'mnDeck', 3); floorQuad(9.4, 1.5, 20, 1.7, 0.003, 'mnDeck', 3);          // paths to the east and south doors
  const bx0 = mAx(68), bx1 = mAx(1505), bz0 = mAz(95), bz1 = mAz(1160);
  floorQuad((bx0 + bx1) / 2, (bz0 + bz1) / 2, bx1 - bx0, bz1 - bz0, 0.012, 'mnTile', 3);
  floorQuad((mAx(68) + mAx(1230)) / 2, (mAz(60) + mAz(362)) / 2, 29, 7.5, 0.018, 'mnKTile', 2);
  floorQuad((mAx(1283) + mAx(1505)) / 2, (mAz(383) + mAz(785)) / 2, 5.5, 10, 0.018, 'mnWC', 1.5);
  // road paint: the drive-through lane, arrows, parking lines
  for (let x = -26; x <= 24; x += 5) floorQuad(x, -29.6, 2.4, 0.14, 0.008, 'paintYellow', 1);
  for (let z = -24; z <= -8; z += 5) floorQuad(29.6, z, 0.14, 2.4, 0.008, 'paintYellow', 1);
  for (let z = -16; z <= 30; z += 3.3) floorQuad(-37, z, 5, 0.14, 0.008, 'paintWhite', 1);
  /* ================= the shell */
  const BR = 'mnBrick', G = (c, w = 2.3) => [c, w, 0.55, 1.95, 1];
  // west: brick by the kitchen and counter (2 doors), then glass with the double door
  mnZ(68, 95, 450, BR, [[190, 1.5], [325, 1.6]], 0.35);
  mnZ(68, 450, 1160, 'mnWall', [G(505), G(610), [745, 2.3], G(880), G(985), G(1090)], 0.25);
  // south: glass with the double door, then brick with the annex, bike store and bin doors
  mnX(1160, 68, 757, 'mnWall', [G(130), G(232), [378, 2.3], G(525), G(630), G(706, 1.4)], 0.25);
  mnX(1160, 757, 1505, BR, [[862, 1.6], [1335, 1.7], [1455, 1.4]], 0.35);
  // east: the staff door
  mnZ(1505, 75, 1160, BR, [[310, 1.7]], 0.35);
  // north: the wall steps out at the four drive-through windows
  mnX(95, 210, 530, BR, [], 0.35); mnX(95, 690, 1095, BR, [], 0.35); mnX(95, 1228, 1400, BR, [[1295, 1.5, 1.05, 1.25]], 0.35); mnX(95, 68, 100, BR, [], 0.35);
  for (const [a, b] of [[100, 210], [530, 690], [1095, 1228], [1400, 1505]]) {
    mnX(57, a, b, BR, [[(a + b) / 2, 1.7, 1.05, 1.35]], 0.3); mnZ(a, 57, 95, BR, [], 0.3); if (b < 1500) mnZ(b, 57, 95, BR, [], 0.3);
    B('mnInox', 2.0, 0.06, 0.7, mAx((a + b) / 2), 1.05, mAz(52), 0, 0, 0, false); B('awningGreen', 2.4, 0.06, 1.1, mAx((a + b) / 2), 2.75, mAz(40), 0.22, 0, 0, true);
  }
  /* ================= rooms */
  const PL = 'mnWall', TI = 'mnWC';
  mnX(250, 68, 555, BR, [], 0.3);                                                            // kitchen / front counter
  mnZ(552, 330, 365, PL); mnX(365, 552, 1230, PL); mnZ(660, 328, 365, PL);
  mnZ(1230, 95, 207, PL); mnX(207, 1290, 1335, PL); mnZ(1335, 95, 207, PL); mnX(267, 1335, 1505, PL, [[1452, 1.6]]);   // dry store + office
  blk(mAx(778), mAz(412), 1.1, 2.4, MN_H, 'dark', { walk: false });                             // the chimney block
  mnX(460, 757, 1230, TI); mnZ(1010, 365, 408, TI);                                             // dish wash
  mnZ(830, 460, 595, TI); mnX(595, 757, 985, TI); mnZ(935, 460, 528, TI);                         // the photo booth nook, first WC
  mnZ(985, 595, 608, TI); mnZ(985, 678, 1160, TI); mnZ(1185, 460, 1160, TI, [[760, 1.7]]);
  mnX(608, 1062, 1185, TI); mnZ(1092, 608, 726, TI, [[688, 1.4]]); mnX(726, 1092, 1185, TI);
  mnX(808, 985, 1092, TI, [[1048, 1.6]]); mnX(1058, 985, 1092, TI, [[1042, 1.6]]); mnX(1058, 1092, 1185, TI);
  for (const a of [794, 882, 970]) blk(mAx(1140), mAz(a), 2.2, 0.08, 2.1, 'mnBooth', { walk: false });   // stall walls
  for (const a of [794, 882, 970]) blk(mAx(1092), mAz(a) + 0.35, 0.08, 0.7, 2.1, 'mnBooth', { walk: false });
  mnZ(1283, 380, 795, PL, [[700, 1.7]]); mnX(380, 1283, 1505, PL, [[1338, 1.6]]); mnX(517, 1283, 1505, 'mnInox', [[1338, 1.6]]); mnX(787, 1283, 1505, PL);   // cooler, freezer
  mnZ(1380, 790, 828, PL);
  /* ================= roofs: solid, so rain and snow stay out */
  // (the second story, the terrace on the porch and the roof stand on these: map_munch_up.js)
  mnSlabs(bx0 - 0.6, bx1 + 0.6, bz0 - 1.4, bz1 + 0.6, MN_U, 'mnCeil', [MN_VOID, MN_SA, MN_SB]);
  const px0 = mBx(82), px1 = mBx(962), pz0 = mBz(50), pz1 = mBz(1230);
  mnSlabs(px0, bx0 - 0.6, pz0, bz1 + 0.6, MN_U, 'mnCeil', []); mnSlabs(px0, px1, bz1 + 0.6, pz1, MN_U, 'mnCeil', []);
  for (let z = pz0 + 1; z < pz1; z += 2.4) B('mnTop', z < bz1 + 0.6 ? bx0 - px0 - 0.6 : px1 - px0, 0.26, 0.14, z < bz1 + 0.6 ? (px0 + bx0 - 0.6) / 2 : (px0 + px1) / 2, MN_PH - 0.02, z, 0, 0, 0, false);   // porch rafters
  for (let a = 480; a < 1150; a += 96) for (const [u, v] of mAz(a) > MN_VOID[2] && mAz(a) < MN_VOID[3] ? [[bx0, MN_VOID[0]], [MN_VOID[1], mAx(757)]] : [[bx0, mAx(757)]]) B('mnTop', v - u, 0.3, 0.16, (u + v) / 2, MN_H - 0.15, mAz(a), 0, 0, 0, false);                                                // dining room beams
  for (const [x, z] of [[97, 68], [350, 68], [347, 670], [945, 673], [92, 360], [92, 668], [90, 940], [90, 1210], [343, 1213], [697, 1215], [940, 1216], [945, 940]]) blk(mBx(x), mBz(z), 0.26, 0.26, MN_PH, 'steel', { walk: false });
  for (const [a, z] of [[1540, 80], [1536, 445], [1532, 1195], [780, 1192]]) if (a > 1000) blk(mAx(a), mAz(z), 0.24, 0.24, MN_H, 'steel', { walk: false });
  buildMunchUp(bx0, bx1, bz1, px0, px1, pz0, pz1);
  /* ================= (9) the kitchen */
  const K1 = mnLine(235, 525, 101, 131), K2 = mnLine(170, 552, 216, 245), K3 = mnLine(695, 1085, 101, 131), K4 = mnLine(665, 1130, 202, 244), K5 = mnLine(700, 1190, 330, 360);
  mnHood(270, 500, 112); mnHood(720, 900, 112); mnHood(880, 1060, 345);
  for (let i = 0; i < 5; i++) { B('dark', 0.55, 0.03, 0.45, K1[0] + 1 + i * 1.15, 0.99, K1[2], 0, 0, 0, false); B('dark', 0.7, 0.03, 0.45, K3[0] + 0.8 + i * 1.0, 0.99, K3[2], 0, 0, 0, false); }          // griddles, burners
  for (let i = 0; i < 4; i++) { const x = mAx(905) + i * 1.1; B('dark', 0.7, 0.1, 0.5, x, 1.0, K5[2], 0, 0, 0, false); B('mnSeat', 0.5, 0.06, 0.36, x, 1.05, K5[2], 0, 0, 0, false); beam('steel', x, 1.08, K5[2] - 0.2, x, 1.2, K5[2] - 0.6, 0.04, 0.03); }   // fryers
  for (let i = 0; i < 9; i++) { const x = K4[0] + 0.9 + i * 1.25; if (i % 3 === 1) { B('mnInox', 0.8, 0.5, 0.5, x, 1.2, K4[2], 0, 0, 0, false); } else for (let k = 0; k < 3; k++) { CYL('mnTop', 0.07, 0.08, 0.05, 10, x - 0.25 + k * 0.25, 0.99, K4[2] - 0.2, 0, 0, 0, false); CYL('mnTop', 0.08, 0.06, 0.05, 10, x - 0.25 + k * 0.25, 1.05, K4[2] - 0.2, 0, 0, 0, false); } }
  for (const s of [-1, 1]) B('steel', K4[1] - K4[0], 0.03, 0.3, (K4[0] + K4[1]) / 2, 1.55 + s * 0.12, K4[2], 0, 0, 0, false);
  for (let x = K4[0] + 0.1; x < K4[1]; x += 2.85) for (const s of [-1, 1]) B('steel', 0.04, 0.75, 0.04, x, 1.32, K4[2] + s * 0.14, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) { mnShake(K2[0] + 1.2 + i * 1.9, 0.96, K2[2]); CYL('paintWhite', 0.05, 0.04, 0.16, 8, K2[0] + 1.7 + i * 1.9, 1.04, K2[2] - 0.1, 0, 0, 0, false); }   // shake machines
  fridge(mAx(1205), mAz(152), 0, 3); trashBin(mAx(640), mAz(352), 0, 'paintYellow');
  /* ================= (8) the front counter */
  { const c = (a0, a1, z0, z1) => { const x0 = mAx(a0), x1 = mAx(a1), y0 = mAz(z0), y1 = mAz(z1); blk((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 1.06, 'mnBooth', { walk: true }); B('mnTop', x1 - x0 + 0.1, 0.06, y1 - y0 + 0.1, (x0 + x1) / 2, 1.08, (y0 + y1) / 2, 0, 0, 0, false); };
    c(400, 552, 338, 366); c(270, 300, 322, 352); c(270, 335, 338, 366);
    for (const a of [430, 480, 528]) { B('dark', 0.4, 0.3, 0.05, mAx(a), 1.3, mAz(350), -0.2, 0, 0, false); B('dark', 0.36, 0.08, 0.36, mAx(a), 1.14, mAz(352), 0, 0, 0, false); } }
  batchAdd('mnMenu', new THREE.PlaneGeometry(6.4, 1.6), mat4(mAx(420), 3.15, mAz(250) + 0.17), false);
  batchAdd('mnSign', new THREE.PlaneGeometry(3.6, 0.9), mat4(mAx(180), 3.3, mAz(250) + 0.17), false);
  /* ================= (6) the ordering street and (7) indoor dining */
  for (const [a, z] of [[258, 660], [338, 660], [518, 662], [600, 662], [258, 808], [338, 808]]) mnKiosk(mAx(a), mAz(z));
  mnTable(mAx(262), mAz(514), 1.3, 3.0, 4); mnTable(mAx(556), mAz(523), 4.6, 1.2, 6);
  for (const [z0, z1] of [[345, 650], [790, 1140]]) {     // booths down the west glass, back to back
    const n = Math.round((z1 - z0) / 40 / 1.95), L = (z1 - z0) / 40 / n, x = mAx(112);
    for (let i = 0; i <= n; i++) blk(x, mAz(z0) + i * L, 1.25, 0.34, 1.2, i % 2 ? 'mnBooth' : 'mnBooth2', { walk: false });
    for (let i = 0; i < n; i++) { const z = mAz(z0) + (i + 0.5) * L; B('mnTop', 1.2, 0.06, 0.62, x, 0.76, z); PZ(x, 0, z, 1.15, 0.78, 0.55); for (const s of [-1, 1]) B(i % 2 ? 'mnBooth' : 'mnBooth2', 1.2, 0.46, 0.42, x, 0.23, z + s * (L / 2 - 0.36), 0, 0, 0, false); }
  }
  mnCurved(mAx(263), mAz(910), -Math.PI / 2, 'mnBooth2'); mnCurved(mAx(262), mAz(1024), Math.PI / 4, 'mnBooth');
  // the two big U booths, planters on their backs
  for (const [zb, face] of [[805, 1], [1024, -1]]) {
    const x0 = mAx(450), x1 = mAx(728), z = mAz(zb), xc = (x0 + x1) / 2; blk(xc, z - face * 0.2, x1 - x0, 0.4, 1.2, 'mnBooth', { walk: false }); for (let x = x0 + 0.4; x < x1; x += 0.75) islePlant(x, z - face * 0.2, 1.1, 0.42, 'leafGreen');
    blk(xc, z + face * 0.3, x1 - x0 - 0.7, 0.6, 0.46, 'mnBooth2', { walk: true }); for (const s of [-1, 1]) blk(xc + s * ((x1 - x0) / 2 - 0.18), z + face * 0.85, 0.36, 1.7, 1.2, 'mnBooth', { walk: false });
    B('mnTop', x1 - x0 - 2, 0.06, 0.7, xc, 0.76, z + face * 1.15); PZ(xc, 0, z + face * 1.15, x1 - x0 - 2, 0.8, 0.66);
  }
  for (let i = 0; i < 7; i++) CYL('mnSeat', 0.17, 0.17, 0.07, 12, mAx(490) + i * 0.75, 0.75, mAz(772), 0, 0, 0, false), CYL('dark', 0.03, 0.05, 0.72, 6, mAx(490) + i * 0.75, 0.37, mAz(772), 0, 0, 0, false);
  mnTable(mAx(628), mAz(1118), 5.0, 1.0, 0); mnTable(mAx(676), mAz(395), 3.0, 0.9, 4);
  // the annex: the dining stair, a round table, tables down the restroom wall
  mnRound(2.5, -10.7); mnBench(mAx(968), mAz(1000), 6.6, false, -1, 'mnBooth2');
  for (let i = 0; i < 4; i++) { B('mnTop', 0.8, 0.06, 0.75, mAx(928), 0.76, mAz(890 + i * 72)); CYL('dark', 0.05, 0.05, 0.72, 6, mAx(928), 0.37, mAz(890 + i * 72), 0, 0, 0, false); PZ(mAx(928), 0, mAz(890 + i * 72), 0.75, 0.78, 0.7); }
  trashBin(mAx(456), mAz(1128), 0, 'mnBooth'); trashBin(mAx(800), mAz(1128), 0, 'mnBooth'); pottedPlant(mAx(845), mAz(612), 0, 1.3); pottedPlant(mAx(700), mAz(612), 0, 1.3);
  tvWall(mAx(806), mAz(520), 0, 3);
  /* ================= the back of house */
  const loo = (a, z, q) => { const p = P2(mAx(a), mAz(z), 0, q); p.b('paintWhite', 0.4, 0.42, 0.55, 0, 0.21, 0.1); p.b('paintWhite', 0.42, 0.4, 0.2, 0, 0.6, -0.22); p.col(0.45, 0.8, 0.7); };
  const basin = (a, z, q) => { const p = P2(mAx(a), mAz(z), 0, q); p.b('stone', 1.6, 0.1, 0.5, 0, 0.85, 0); p.b('windowGlass', 1.5, 0.9, 0.02, 0, 1.6, -0.22, false); p.b('steel', 0.04, 0.2, 0.15, 0, 1.0, -0.12, false); p.col(1.6, 0.9, 0.5); };
  for (const z of [838, 926, 1014]) loo(1165, z, 3); loo(1165, 650, 3); loo(858, 487, 1); loo(955, 485, 0); basin(1040, 474, 0); basin(1000, 965, 1); basin(1055, 1146, 2); loo(820, 435, 2);
  mnLine(1020, 1200, 371, 393); mnShelf(mAx(1200), mAz(570), 0.5, 4.6); mnShelf(mAx(1492 - 6), mAz(450), 0.5, 2.6); mnShelf(mAx(1310), mAz(485), 0.9, 0.5);
  mnShelf(mAx(1398), mAz(640), 0.7, 3.2); mnShelf(mAx(1482), mAz(650), 0.6, 4.8); mnShelf(mAx(1390), mAz(772), 3.4, 0.5);
  mnShelf(mAx(1250), mAz(119), 0.5, 0.9); deskPC(mAx(1470), mAz(195), 0, 3); officeChair(mAx(1430), mAz(195), 0, 1); fileCab(mAx(1355), mAz(125), 0, 1); lockersMn(mAx(1400), mAz(278));
  function lockersMn(x, z) { for (let i = 0; i < 4; i++) B(i % 2 ? 'mnBooth' : 'mnBooth2', 0.44, 1.8, 0.4, x - 0.7 + i * 0.46, 0.9, z + 0.1); PZ(x, 0, z + 0.1, 1.86, 1.8, 0.42); }
  // the bike and delivery store: racks along both walls
  for (const [a0, a1, z0, z1] of [[1200, 1246, 880, 1120], [1386, 1430, 870, 1050]]) { const x = (mAx(a0) + mAx(a1)) / 2; for (let z = mAz(z0) + 0.5; z < mAz(z1); z += 1.0) { batchAdd('rubber', new THREE.TorusGeometry(0.32, 0.03, 6, 18), mat4(x - 0.35, 0.36, z)); batchAdd('rubber', new THREE.TorusGeometry(0.32, 0.03, 6, 18), mat4(x + 0.35, 0.36, z)); beam('paintOrange', x - 0.35, 0.36, z, x + 0.1, 0.85, z, 0.04, 0.04); beam('paintOrange', x + 0.35, 0.36, z, x - 0.2, 0.85, z, 0.04, 0.04); } PZ(x, 0, (mAz(z0) + mAz(z1)) / 2, 1.1, 0.95, mAz(z1) - mAz(z0)); }
  crate(mAx(1405), mAz(818), 1.0); crate(mAx(1405), mAz(818), 0.8, 1.0);
  /* ================= (4) the porch */
  for (const z of [158, 493, 779, 1065]) { blk(mBx(172), mBz(z), 1.2, 4.9, 0.95, 'mnBrick', { walk: false }); B('soil', 1.0, 0.04, 4.7, mBx(172), 0.96, mBz(z), 0, 0, 0, false); for (let i = 0; i < 6; i++) islePlant(mBx(172), mBz(z) - 2 + i * 0.8, 0.9, 0.62, i % 3 ? 'leafGreen' : 'purpleLeaf'); }
  for (const x of [484, 641]) mnTable(mBx(x), mBz(815), 1.2, 3.3, 5);
  for (const [xa, sx] of [[438, 1], [685, -1]]) for (const [za, sz] of [[955, 1], [1150, -1]]) {     // four L booths
    const x = mBx(xa), z = mBz(za); blk(x + sx * 1.7, z + sz * 0.18, 3.4, 0.36, 1.2, 'mnBooth', { walk: false }); blk(x + sx * 0.18, z + sz * 1.3, 0.36, 1.9, 1.2, 'mnBooth', { walk: false });
    blk(x + sx * 1.9, z + sz * 0.62, 3.0, 0.5, 0.46, 'mnBooth2', { walk: true }); B('mnTop', 2.4, 0.06, 0.7, x + sx * 2.0, 0.76, z + sz * 1.4); PZ(x + sx * 2.0, 0, z + sz * 1.4, 2.4, 0.8, 0.66); }
  for (const z of [767, 886, 1004, 1123]) mnRound(mBx(834), mBz(z));
  // the green strip between the porch and the parking lot
  for (const [z0, z1] of [[75, 250], [380, 620], [700, 900], [980, 1200]]) { mnHedgeBox(mBx(58), (mBz(z0) + mBz(z1)) / 2, 1.1, mBz(z1) - mBz(z0)); }
  /* ================= (3) outdoor dining, (5) the bikes, the lawns */
  mnTable(mBx(451), mBz(1330), 1.3, 3.2, 4); mnTable(mBx(863), mBz(1330), 1.3, 3.2, 4);
  for (const x of [585, 730]) { mnRound(mBx(x), mBz(1337)); parasol(mBx(x), mBz(1337), 0, x < 600 ? 'awningGreen' : 'awningStripe'); }
  mnHedgeBox(mBx(660), mBz(1436), 15, 0.9); mnHedgeBox(mBx(200), mBz(1470), 5, 1.0);
  for (const [x, z] of [[7.2, 5], [9.2, 5], [11.2, 5]]) mnBike(x, z);
  blk(9.2, 8.4, 5, 0.25, 2.3, 'dark', { walk: false }); batchAdd('mnPedal', new THREE.PlaneGeometry(4.6, 1.15), mat4(9.2, 1.55, 8.26, 0, Math.PI), false); batchAdd('mnPedal', new THREE.PlaneGeometry(4.6, 1.15), mat4(9.2, 1.55, 8.54), false);
  mnHedgeBox(15.6, 4.6, 1.0, 4); mnHedgeBox(6.6, 13.5, 3.2, 1.0); mnHedgeBox(9.6, 12.2, 1.0, 3.6); planterBox(19, 3, 0, 1, 2.4); mnHedgeBox(4.6, 20.5, 1.0, 4);
  tree(14, 9.8); tree(7.6, 16.8); tree(-4, 28.6); tree(-12.5, 28.8); tree(24.6, -23.6); tree(24.2, -11.4);
  mnHedgeBox(23.4, -16.6, 1.0, 4.2); mnHedgeBox(26.4, -9.2, 1.0, 3.6); mnHedgeBox(26.8, -20.2 - 4.4, 1.0, 3); mnHedgeBox(22.4, -7.4, 3.4, 1.0); bench(-8, 27.4, 0, true); mnHedgeBox(-8, 30, 6, 1.0);
  /* ================= (2) the drive-through: the order board, cars in the queue, the island */
  carWreck(-1.5, -29.9, true, 'paintBlue'); carWreck(9.5, -30.2, true); carWreck(16.6, -29.6, true, 'paintWhite'); carWreck(-13, -31.2, true, 'paintRed');
  blk(4, -31.7, 3.6, 0.4, 2.5, 'dark', { walk: false }); batchAdd('mnMenu', new THREE.PlaneGeometry(3.4, 1.7), mat4(4, 1.45, -31.48), false); blk(24.4, -30.6, 0.4, 3.0, 2.4, 'mnBrick', { walk: false });
  batchAdd('mnDrive', new THREE.PlaneGeometry(2.8, 0.75), mat4(24.62, 1.7, -30.6, 0, Math.PI / 2), false); jersey(-7.5, -28.9, false); crate(-19.5, -30.8, 1.2); crate(-19.5, -29.6, 1.0);
  blk(33.4, -23, 1.6, 6, 0.35, 'mnDeck', { walk: true }); tree(33.4, -24.6); mnHedgeBox(33.4, -22.2, 1.2, 3.6, 1.35);
  carWreck(30.6, -8.8, false); carWreck(24.6, 2.2, false, 'paintBlue'); carWreck(16.8, 12.6, false, 'paintRed'); jersey(20.4, 8.6, true); jersey(11.8, 18.6, true); carWreck(8.2, 23.4, false); blk(27.8, -2.4, 3, 0.4, 1.1, 'concrete', { walk: false });
  /* ================= the parking lot and the entry plaza (1) */
  [[-13.9, 'paintWhite'], [-10.6, null], [-4, 'paintBlue'], [2.6, 'paintRed'], [5.9, null], [15.8, 'paintWhite'], [29, 'paintBlue']].forEach(([z, c]) => carWreck(-37.2, z, true, c || undefined));
  mnTruck(-31, 4.4); jersey(-29.6, 14.2, true); planterBox(-33.6, -20.4, 0, 0, 2.6); crate(-34, 11.2, 1.2); crate(-33, 11.3, 1.0); dumpster(-25.4, 23.4, 0, true); mnHedgeBox(-34, 22.6, 3.2, 1.0);
  for (const [x, z] of [[-24.5, -22], [-20.2, -21.2], [-22.4, -26]]) planterBox(x, z, 0, 0, 2.4); bench(-19, -24.6, 0, false); bikeRack(-26.6, -19.4, 0, 1); blk(-35.6, -26, 0.4, 5, 2.4, 'mnBrick', { walk: false }); batchAdd('mnSign', new THREE.PlaneGeometry(4.4, 1.1), mat4(-35.38, 1.6, -26, 0, Math.PI / 2), false);
  /* ================= the zombies story: the last bus, the freezer, the tapes (map_munch_story.js) */
  mnsKeep(() => { mnsOutside(); mnsDownstairs(K2); });
  /* ================= the edge: fences, the long hedge on the slanted lane, trees behind */
  const X0 = -40.2, X1 = 36.4, Z0 = -32.8, Z1 = 32.2;
  fence(X0, Z0, X1, Z0, 0, 2.6); fence(X0, Z0, X0, Z1, 0, 2.6); fence(X0, Z1, mnHedge(Z1) + 1, Z1, 0, 2.6); fence(X1, Z0, X1, -5.4, 0, 2.6);
  for (let z = -6.2; z < Z1; z += 1.6) blk(mnHedge(z) + 1.0, z + 0.8, 2.6, 1.62, 2.6, 'leaf', { walk: false });
  for (let i = 0; i < 9; i++) { const z = -4 + i * 4.2; tree(mnHedge(z) + 4.4, z); } for (let x = -34; x < 36; x += 8) tree(x, -37.5); for (let z = -26; z < 30; z += 9) tree(-45, z); for (let x = -36; x < 4; x += 8) tree(x, 37);
  for (const [x, z] of [[-28.6, -28.6], [-28.8, 19.6], [28.6, -5], [17, 17.4], [-34.8, 30.4]]) lampPost(x, z, 0, 6);
  /* ================= light */
  for (const [a, z] of [[230, 560], [600, 560], [230, 960], [600, 910]]) { lampLight(mAx(a), 3.6, mAz(z), 0xffe2b0, 1.0, 13); for (const o of [-1.2, 1.2]) { CYL('dark', 0.01, 0.01, 0.9, 4, mAx(a) + o, 3.7, mAz(z), 0, 0, 0, false); batchAdd('signal', new THREE.SphereGeometry(0.17, 12, 8), mat4(mAx(a) + o, 3.15, mAz(z)), false); } }
  for (const a of [330, 860, 1130]) { lampLight(mAx(a), 3.7, mAz(175), 0xf0f6ff, 1.0, 12); }
  for (const [a, z] of [[1395, 640], [1040, 750], [1340, 980], [1430, 170], [870, 800]]) lampLight(mAx(a), 3.5, mAz(z), a === 1395 ? 0xa8d8ff : 0xfff2dc, 0.85, 10);
  lampLight(-31.3, 2.1, -8.6, 0xffe0b0, 1.1, 8);                                              // in the bus
  for (const [x, z] of [[-20.6, -6], [-11, 8], [-22, 12]]) lampLight(x, 3.8, z, 0xffd8a0, 0.6, 13);
  for (let a = 130; a < 1220; a += 180) ceilLight(mAx(a), MN_H, mAz(175), 1.6); for (let z = 440; z < 1140; z += 170) ceilLight(mAx(1236), MN_H, mAz(z), 1.2); for (const z of [760, 930, 1000]) ceilLight(mAx(1040), MN_H, mAz(z), 1.2);
}
defineMap({
  id: 'munchies', size: 'core', planCut: 3.9, name: 'MUNCHIES', place: 'A drive-through burger joint, late afternoon', desc: 'Two floors and a roof. Fight through the dining room and the kitchen line, or take the stairs to the sky lounge, the arcade and the rooftop farm. The last bus out of Bayview stopped here, and something in the freezer is still knocking.',
  play: [-39.8, 36, -32.4, 31.8], arena: 44, build: buildMunchies,
  env: { top: 0x4f86c8, horizon: 0xf0d2a8, fog: 0.005, sun: [-34, 34, 30], sunCol: 0xffe0b4, sunI: 1.5, skySun: 0xffd090, hemiSky: 0xc4d4e8, hemiGround: 0x9a9080, exposure: 1.12 },
  grass: { count: 1800, color: 0x8fb860, avoid: (x, z) => !mnLawn(x, z) }, spawnMaxY: 0.5, navCeil: true, clean: true, spawnOk: p => p.z < -7 || p.x < mnHedge(p.z) - 1.5,
  layout: {
    spawn: [{ x: 31, z: -16 }, { x: -31, z: 20 }],
    // dining room, kitchen, porch, bike store, sky lounge, power bikes: the ones nearer to one team alternate
    hp: [{ x: mAx(420), z: mAz(735) }, { x: mAx(610), z: mAz(170) }, { x: -13, z: 5 }, { x: mAx(1330), z: mAz(960) }, { x: -9.6, z: -4.4, y: MN_U }, { x: 5, z: 5 }],
    flags: [{ x: 31.5, z: -13 }, { x: -32, z: 17.6 }],
    sites: [{ x: mAx(420), z: mAz(300) }, { x: 4, z: 5 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: -8, z: 6, r: 12, y: 2.4 },
  // where bots stand guard up high: three on each team's side, all looking down on a way in
  posts: [[16.4, -23.2], [0.4, -24.6], [-1.6, -11], [-20, 12.6], [-7.6, 7.4], [-9.6, -4.4]].map(([x, z]) => ({ x, z, y: MN_U })),
  navPts: [{ x: mAx(420), z: mAz(735) }, { x: mAx(610), z: mAz(170) }, { x: mAx(1335), z: mAz(330) }, { x: mAx(1340), z: mAz(610) }, { x: mAx(1040), z: mAz(740) }, { x: mAx(1040), z: mAz(935) }, { x: mAx(880), z: mAz(730) }, { x: -22, z: -23 }, { x: -11, z: 22 }, { x: 18, z: -29.5 },
    ...[[-9.6, -4.4], [0.4, -16.4], [-10.6, -16.4], [8.2, -18.6], [16.2, -17.9], [12.6, -7.4], [16.4, -9.5], [7.7, -9.6], [-18.2, -9], [-7.6, 7.4], [-5.4, 11.6], [-20, 12.6], [0.4, -24.6], [16.4, -23.2]].map(([x, z]) => ({ x, z, y: MN_U })), ...[[-2, -7], [9, -14], [-7, -16], [8.6, -4.8]].map(([x, z]) => ({ x, z, y: MN_T }))],
  views: [[-14, 1.9, -16, 2, 1.1, -4], [-1.6, 6.5, -6.0, -9, 5.4, -12.5], [11, 6.7, 13.5, -12, 5.2, 4], [-27, 2.6, 21.5, -10, 1.7, 2], [-14.5, 1.6, -24, 8, 1.1, -23.6], [4.2, 6.3, -15.8, -7, 5.2, -21], [12.5, 6.2, -13.1, 6, 5.1, -21.5], [22, 2.3, -31.4, 6, 1.6, -27]],
});
