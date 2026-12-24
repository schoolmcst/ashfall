/* ================================================================== MUNCHIES, the second story and the roof (1.2.223; owner: "find the
   plans and blue prints of the second story", none are published, "then make your own"). Our own design, drawn to sit on the
   first floor plan in map_munch.js.
     SECOND STORY (floor at MN_U): THE SKY LOUNGE round an opening that looks down on the ordering street, the ARCADE, the PARTY ROOM,
       the ROOFTOP FARM (grow beds), the MANAGER'S OFFICE, the CURE VAULT, the CREW ROOM, the STOCK ROOM, a corridor linking them
     OUTSIDE on the same level: the TERRACE on the porch roof (sky bar, solar field, herb beds) and the KITCHEN ROOF along the north
     ROOF (MN_T): solar rows, plant machinery, the skylight, a chill spot
   Ways up: the dining stair (in the annex), the back stair (in the bike store), the garden stair (outside, by the bikes).
   Ways on to the roof: the stairwell by the crew room and the steel stair on the kitchen roof.
   Each level is built at height 0 with BUILD_YOFF lifting it; lamps are placed after, at their real height (the lamp list keeps y). */
const MN_U = 4.48, MN_UH = 3.4, MN_T = MN_U + MN_UH + 0.28;
// openings in the floors: [x0, x1, z0, z1]
const MN_VOID = [-10.6, -2.6, -13.2, -8.6], MN_SA = [1.65, 3.35, -8.44, -3.6], MN_SB = [17.65, 19.32, -8.44, -3.6], MN_SD = [5.2, 7.0, -8.58, -4.4], MN_SKY = [-9.6, -3.6, -12.6, -9.2];
function mnLift(y, fn) { const was = BUILD_YOFF; BUILD_YOFF = y; try { fn(); } finally { BUILD_YOFF = was; } }
// the rectangle x0..x1, z0..z1 without its openings, as a few smaller rectangles
function mnCut(x0, x1, z0, z1, holes, fn) {
  const hs = holes.filter(h => h[1] > x0 && h[0] < x1 && h[3] > z0 && h[2] < z1);
  const zs = [...new Set([z0, z1, ...hs.flatMap(h => [clamp(h[2], z0, z1), clamp(h[3], z0, z1)])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < zs.length; i++) {
    const za = zs[i], zb = zs[i + 1]; let x = x0;
    for (const h of hs.filter(q => q[2] < zb - 1e-6 && q[3] > za + 1e-6).sort((a, b) => a[0] - b[0])) { if (h[0] > x + 0.01) fn(x, h[0], za, zb); x = Math.max(x, h[1]); }
    if (x < x1 - 0.01) fn(x, x1, za, zb);
  }
}
// (the thin sheet inside each slab only throws a shadow: without it a ragged line of sun showed where the walls meet the ceiling)
const mnSlabs = (x0, x1, z0, z1, top, key, holes) => mnCut(x0, x1, z0, z1, holes, (a, b, c, d) => { slab((a + b) / 2, (c + d) / 2, b - a, d - c, top, key, 0.28); batchAdd(key, new THREE.BoxGeometry(b - a, 0.03, d - c), mat4((a + b) / 2, top - 0.05, (c + d) / 2)); });
const mnFloor = (x0, x1, z0, z1, key, tile, holes = [], y = 0) => mnCut(x0, x1, z0, z1, holes, (a, b, c, d) => floorQuad((a + b) / 2, (c + d) / 2, b - a, d - c, y, key, tile));
// walls in metres; holes [centre, width, sill, height, glass]
const mnUH = l => q => ({ at: q[0] - l, w: q[1], b: q[2] || 0, h: q[3] || 2.35, open: !q[4] });
function mnUX(z, x0, x1, key, holes = [], t = 0.22, h = MN_UH) { wall(x0, z, x1, z, h, key, { t, holes: holes.map(mnUH(x0)) }); }
function mnUZ(x, z0, z1, key, holes = [], t = 0.22, h = MN_UH) { wall(x, z0, x, z1, h, key, { t, holes: holes.map(mnUH(z0)) }); }
function mnRailBox(h, sides = 'nsew') {   // rails round an opening
  if (sides.includes('n')) rail(h[0], h[2], h[1], h[2]); if (sides.includes('s')) rail(h[0], h[3], h[1], h[3]);
  if (sides.includes('w')) rail(h[0], h[2], h[0], h[3]); if (sides.includes('e')) rail(h[1], h[2], h[1], h[3]);
}
function mnUpMats() {
  if (MAT.mnBun) return;
  const std = (hex, r, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: r }, o || {}));
  MAT.mnFire = std(0xff7a1e, 0.8, { emissive: C(0xff5a10), emissiveIntensity: 1.1 });
  MAT.mnBun = std(0xd08a38, 0.7); MAT.mnPatty = std(0x4a2a18, 0.9);
  MAT.mnGrow = std(0xe8b0ff, 0.4, { emissive: C(0xc060ff), emissiveIntensity: 1.1 });
  MAT.mnFelt = std(0x1f7a46, 0.95); MAT.mnJar = std(0xcfe8dc, 0.12, { transparent: true, opacity: 0.4, depthWrite: false });
  const drawn = (w, r, fn) => { const c = document.createElement('canvas'); c.width = c.height = w; fn(c.getContext('2d'), w, makeRng(w + r * 100)); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return new THREE.MeshStandardMaterial({ map: t, roughness: r }); };
  // light oak boards, an arcade carpet, a gravel roof
  MAT.mnOak = drawn(512, 0.72, (g, w, R) => { for (let i = 0; i < 8; i++) { let x = -R() * 200; while (x < w) { const L = 150 + R() * 190, v = R() * 26; g.fillStyle = `rgb(${196 + v | 0},${158 + v * 0.9 | 0},${108 + v * 0.8 | 0})`; g.fillRect(x, i * 64, L, 64); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(110,72,36,${0.05 + R() * 0.09})`; g.fillRect(x, i * 64 + R() * 62, L, 1 + R() * 2); } g.fillStyle = 'rgba(70,44,22,0.75)'; g.fillRect(x, i * 64, 2, 64); x += L; } g.fillStyle = 'rgba(70,44,22,0.75)'; g.fillRect(0, i * 64, w, 2); } });
  MAT.mnCarpet = drawn(256, 0.98, (g, w, R) => { g.fillStyle = '#4c3a86'; g.fillRect(0, 0, w, w); const cs = ['#7dff6a', '#ff7ae0', '#ffc93a', '#5ad8ff']; for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * w, k = i % 3; g.strokeStyle = g.fillStyle = cs[i % 4]; g.lineWidth = 3; g.globalAlpha = 0.75; g.beginPath(); if (k === 0) { g.arc(x, y, 5 + R() * 5, 0, TAU); g.stroke(); } else if (k === 1) { g.moveTo(x, y); g.lineTo(x + 10, y + 7); g.lineTo(x + 4, y + 14); g.lineTo(x + 14, y + 20); g.stroke(); } else { g.moveTo(x, y); g.lineTo(x + 9, y + 3); g.lineTo(x + 3, y + 10); g.fill(); } } g.globalAlpha = 1; });
  MAT.mnRoof = drawn(256, 0.97, (g, w, R) => { g.fillStyle = '#a5a199'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { const v = 110 + R() * 110 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 10},0.5)`; g.fillRect(R() * w, R() * w, 1 + R() * 2.4, 1 + R() * 2.4); } }); MAT.mnWarm = std(0xffe2b0, 0.5, { emissive: C(0xffc878), emissiveIntensity: 1.3 });
  MAT.mnArcade = neonMat('THE ARCADE', '#ff7ae0', 'free play after 4:20', '#140a14', 768, 192);
  MAT.mnParty = neonMat('PARTY ROOM', '#ffc93a', 'cake first · questions later', '#14100a', 768, 192);
  MAT.mnFarm = neonMat('ROOFTOP FARM', '#7dff6a', 'grown upstairs · served downstairs', '#0a140c', 768, 192);
  MAT.mnBar = neonMat('SKY BAR', '#5ad8ff', 'shakes above the clouds', '#08121a', 768, 192);
  MAT.mnGame = mnCanvas(128, 128, (g, w, h) => { g.fillStyle = '#0a0a1c'; g.fillRect(0, 0, w, h); const cs = ['#7dff6a', '#ff7ae0', '#ffc93a', '#5ad8ff']; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { g.fillStyle = cs[r]; g.fillRect(12 + i * 18, 14 + r * 14, 11, 8); } g.fillStyle = '#fff'; g.fillRect(56, 104, 18, 7); g.fillRect(63, 74, 3, 16); }, 0.95);
}
// ---- furniture for upstairs
function mnBoothRow(x, z0, z1, n) {        // booths back to back along z, a table in each
  const L = (z1 - z0) / n;
  for (let i = 0; i <= n; i++) blk(x, z0 + i * L, 1.25, 0.34, 1.2, i % 2 ? 'mnBooth' : 'mnBooth2', { walk: false });
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * L; B('mnTop', 1.2, 0.06, 0.62, x, 0.76, z); PZ(x, 0, z, 1.15, 0.78, 0.55); for (const s of [-1, 1]) B(i % 2 ? 'mnBooth' : 'mnBooth2', 1.2, 0.46, 0.42, x, 0.23, z + s * (L / 2 - 0.36), 0, 0, 0, false); }
}
function mnCab(x, z, q, i) {               // an arcade cabinet
  const p = P2(x, z, 0, q), k = ['mnBooth2', 'mnBooth', 'paintRed', 'paintBlue', 'mnSeat'][i % 5];
  p.b(k, 0.74, 1.0, 0.76, 0, 0.5, 0); p.b(k, 0.74, 0.95, 0.42, 0, 1.45, -0.17); p.b('dark', 0.66, 0.06, 0.3, 0, 1.02, 0.2, false); p.b('mnWarm', 0.7, 0.18, 0.04, 0, 1.8, 0.05, false);
  const [px, pz] = p.at(0, 0.05); batchAdd('mnGame', new THREE.PlaneGeometry(0.6, 0.52), mat4(px, 1.4, pz, 0, p.a, 0), false);
  for (const dx of [-0.15, 0.1, 0.2]) p.b('paintRed', 0.05, 0.04, 0.05, dx, 1.07, 0.22, false); p.col(0.74, 1.92, 0.76);
}
function mnPool(x, z) {                    // a pool table, long side along z
  blk(x, z, 1.4, 2.5, 0.72, 'mnTop', { walk: false }); B('mnFelt', 1.16, 0.03, 2.26, x, 0.73, z, 0, 0, 0, false); for (const s of [-1, 1]) { B('mnTop', 0.12, 0.1, 2.5, x + s * 0.64, 0.77, z, 0, 0, 0, false); B('mnTop', 1.4, 0.1, 0.12, x, 0.77, z + s * 1.19, 0, 0, 0, false); }
  [[0, -0.6, 'paintRed'], [0.1, -0.75, 'paintYellow'], [-0.1, -0.75, 'paintBlue'], [0, -0.9, 'mnBooth2'], [0.2, -0.9, 'mnBooth'], [-0.2, -0.9, 'dark'], [-0.15, 0.7, 'paintWhite']].forEach(([dx, dz, k]) => batchAdd(k, new THREE.SphereGeometry(0.045, 10, 8), mat4(x + dx, 0.79, z + dz), false));
  B('mnBooth', 0.4, 0.22, 1.7, x, 2.35, z, 0, 0, 0, false); B('mnWarm', 0.3, 0.03, 1.6, x, 2.235, z, 0, 0, 0, false); for (const s of [-1, 1]) B('dark', 0.02, MN_UH - 2.45, 0.02, x, (MN_UH + 2.45) / 2, z + s * 0.7, 0, 0, 0, false);
}
function mnBed(x0, x1, z, h = 0.92, lamp = 0) {   // a raised grow bed along x, a purple lamp over it when lamp = ceiling height
  const L = x1 - x0, xc = (x0 + x1) / 2; blk(xc, z, L, 1.1, h, 'mnTop', { walk: false }); B('soil', L - 0.14, 0.05, 0.96, xc, h + 0.01, z, 0, 0, 0, false);
  for (let x = x0 + 0.4, i = 0; x < x1 - 0.2; x += 0.62, i++) for (const s of [-0.26, 0.26]) islePlant(x + (s > 0 ? 0.2 : 0), z + s, h, 0.5 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.05, (i + (s > 0 ? 1 : 0)) % 4 ? 'leafGreen' : 'purpleLeaf');
  if (lamp) { B('mnInox', L - 0.4, 0.07, 0.5, xc, 2.42, z, 0, 0, 0, false); B('mnGrow', L - 0.6, 0.03, 0.36, xc, 2.375, z, 0, 0, 0, false); for (const s of [-1, 1]) B('dark', 0.02, lamp - 2.45, 0.02, xc + s * (L / 2 - 0.5), (lamp + 2.45) / 2, z, 0, 0, 0, false); }
}
function mnSolarRow(x, z, w) {             // a row of panels on a frame: chest-high cover
  blk(x, z, w, 1.05, 1.2, 'dark', { noDraw: true, walk: false }); B('mnSolar', w, 0.06, 1.55, x, 0.72, z, 0.72, 0, 0); B('steel', w, 0.05, 0.05, x, 1.24, z - 0.6, 0, 0, 0, false); B('dark', w - 0.1, 1.0, 0.05, x, 0.62, z - 0.46, 0, 0, 0, false);
  for (let o = -w / 2 + 0.2; o <= w / 2; o += (w - 0.4) / 2) { B('steel', 0.07, 1.2, 0.07, x + o, 0.6, z - 0.52, 0, 0, 0, false); B('steel', 0.07, 0.3, 0.07, x + o, 0.15, z + 0.5, 0, 0, 0, false); }
}
function mnJars(x, z, w, d) {              // a shelf of curing jars, too full to see through
  blk(x, z, w, d, 1.95, 'mnTop', { noDraw: true, walk: false }); const ax = w > d, L = ax ? w : d;
  for (let r = 0; r < 4; r++) { B('mnTop', w, 0.05, d, x, 0.1 + r * 0.58, z, 0, 0, 0, false); if (r < 3) for (let i = 0; i < Math.floor(L / 0.34); i++) for (const s of [-0.14, 0.14]) { const o = -L / 2 + 0.2 + i * 0.34, jx = x + (ax ? o : s), jz = z + (ax ? s : o); CYL((i + r) % 4 ? 'leafGreen' : 'purpleLeaf', 0.09, 0.09, 0.28, 8, jx, 0.29 + r * 0.58, jz, 0, 0, 0, false); CYL('mnJar', 0.12, 0.12, 0.36, 10, jx, 0.31 + r * 0.58, jz, 0, 0, 0, false); CYL('steel', 0.1, 0.1, 0.05, 10, jx, 0.51 + r * 0.58, jz, 0, 0, 0, false); } }
  B('mnTop', ax ? w : 0.04, 1.8, ax ? 0.04 : d, x, 0.95, z, 0, 0, 0, false); for (const s of [-1, 1]) B('mnTop', ax ? 0.05 : w, 1.95, ax ? d : 0.05, x + (ax ? s * (w / 2 - 0.02) : 0), 0.975, z + (ax ? 0 : s * (d / 2 - 0.02)), 0, 0, 0, false);
}
function mnBurger(x, y, z, r, top) {       // the big burger over the ordering street
  const S = (k, sy, dy, rr = r, half) => batchAdd(k, half ? new THREE.SphereGeometry(rr, 28, 12, 0, TAU, 0, Math.PI / 2) : new THREE.CylinderGeometry(rr, rr * 0.97, sy, 28), mat4(x, y + dy, z, 0, 0, 0, 1, half ? sy : 1, 1));
  S('mnBun', 0.42, 0.21, r * 0.98); S('mnPatty', 0.34, 0.6, r * 1.03); B('mnSeat', r * 1.75, 0.05, r * 1.75, x, y + 0.8, z, 0, 0.5, 0); S('leafGreen', 0.1, 0.88, r * 1.08); S('paintRed', 0.14, 1.0, r * 0.95); S('mnBun', 0.72, 1.08, r, true);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.15 + (i / 26) * 0.6, e = Math.sqrt(1 - q * q); B('mnTile', 0.09, 0.05, 0.05, x + Math.cos(a) * r * q, y + 1.08 + e * r * 0.72 + 0.01, z + Math.sin(a) * r * q, 0, a, 0, false); }
  rayAdd(new THREE.BoxGeometry(r * 1.5, 1.9, r * 1.5), mat4(x, y + 1, z)); for (const [a, b] of [[-0.7, 0], [0.7, 0]]) beam('dark', x + a, y + 1.7, z + b, x + a, top, z + b, 0.03, 0.03, false);
}
function mnScreen(at, a, b, alongX) {      // a tall timber screen with climbing plants and a planter at its foot
  const L = b - a, c = (a + b) / 2, P = (key, l, h, t, o, y, off, sh = false) => alongX ? B(key, l, h, t, c + o, y, at + off, 0, 0, 0, sh) : B(key, t, h, l, at + off, y, c + o, 0, 0, 0, sh);
  alongX ? blk(c, at, L, 0.6, 2.15, 'dark', { noDraw: true, walk: false }) : blk(at, c, 0.6, L, 2.15, 'dark', { noDraw: true, walk: false });
  P('dark', L, 2.05, 0.06, 0, 1.03, 0, true); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) P('mnTop', L, 0.17, 0.05, 0, 0.62 + i * 0.185, s * 0.06); P('mnTop', L, 0.5, 0.24, 0, 0.25, s * 0.18, true); }
  P('mnTop', L, 0.06, 0.24, 0, 2.18, 0);
  const leaf = new THREE.PlaneGeometry(0.3, 0.24);
  for (let o = -L / 2 + 0.45, i = 0; o < L / 2 - 0.2; o += 0.62, i++) for (const s of [-1, 1]) {   // each vine is a dozen small leaves zigzagging up
    const top = 1.1 + ((i * 5 + (s > 0 ? 2 : 0)) % 6) * 0.22, k = (i + (s > 0 ? 2 : 0)) % 6 ? 'leafGreen' : 'purpleLeaf';
    for (let y = 0.5, j = 0; y < top; y += 0.13, j++) { const sw = Math.sin(j * 1.9 + i) * 0.2, q = at + s * (0.12 + (j % 3) * 0.03), r = Math.sin(j * 2.7 + i * 1.3) * 0.6; alongX ? batchAdd(k, leaf, mat4(c + o + sw, y, q, 0.35 * s, r, sw * 3), false) : batchAdd(k, leaf, mat4(q, y, c + o + sw, 0, Math.PI / 2 + r, 0.35 + sw * 2), false); }
  }
}
function mnString(ax, az, bx, bz, y) {     // string lights with a little sag
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(3, Math.round(L / 1.1)); let p = null;
  for (let i = 0; i <= n; i++) { const f = i / n, q = [ax + (bx - ax) * f, y - Math.sin(f * Math.PI) * 0.35, az + (bz - az) * f]; if (p) beam('dark', p[0], p[1], p[2], q[0], q[1], q[2], 0.015, 0.015, false); if (i && i < n) batchAdd('mnWarm', new THREE.SphereGeometry(0.06, 8, 6), mat4(q[0], q[1] - 0.08, q[2]), false); p = q; }
}
function mnSign2(key, x, y, z, w, face) {  // a lit sign on a solid board; face n s e w
  const h = w / 4, [dx, dz] = DIRV[face]; blk(x, z, dx ? 0.2 : w + 0.24, dx ? w + 0.24 : 0.2, h + 0.24, 'dark', { y: y - h / 2 - 0.12, walk: false });
  batchAdd(key, new THREE.PlaneGeometry(w, h), mat4(x + dx * 0.115, y, z + dz * 0.115, 0, face === 's' ? 0 : face === 'n' ? Math.PI : dx * Math.PI / 2, 0), false);
}
function mnNeon(key, x, y, z, w, face) { const [dx, dz] = DIRV[face]; batchAdd(key, new THREE.PlaneGeometry(w, w / 4), mat4(x + dx * 0.02, y, z + dz * 0.02, 0, face === 's' ? 0 : face === 'n' ? Math.PI : dx * Math.PI / 2, 0), false); }

function buildMunchUp(bx0, bx1, bz1, px0, px1, pz0, pz1) {
  mnUpMats();
  const Z0 = -22.25, W = (c, w = 2.2) => [c, w, 0.62, 1.95, 1], PL = 'mnWall', HS = [MN_VOID, MN_SA, MN_SB];
  /* ================= the stairs that start on the ground */
  stairs(2.5, -1.2, 'n', 1.6, 0, MN_U, 'mnTop');                                               // the dining stair
  stairs(18.48, -1.2, 'n', 1.5, 0, MN_U, 'mnDeck');                                            // the back stair
  { const s = stairs(2.9, 17.9, 'n', 1.6, 0, MN_U, 'steel', { open: true }); slab(2.85, (s.z + 8.8) / 2, 1.82, s.z - 8.8, MN_U, 'steel', 0.2); blk(3.62, 8.96, 0.18, 0.18, MN_U - 0.2, 'steel', { walk: false }); blk(3.62, 10.6, 0.18, 0.18, MN_U - 0.2, 'steel', { walk: false }); rail(3.8, 15.4, 3.8, 18.1); rail(1.96, 15.4, 1.96, 18.1); }   // the garden stair
  mnLift(MN_U, () => {
    rail(3.72, 8.86, 3.72, 10.7); rail(1.98, 8.86, 3.72, 8.86);
    /* ================= floors, shell, rooms */
    mnFloor(bx0, 5, -15.2, bz1 + 0.6, 'mnOak', 3, HS); mnFloor(bx0, -8.2, Z0, -15.2, 'mnTile', 3); mnFloor(-8.2, 5, Z0, -15.2, 'mnCarpet', 3);
    mnFloor(5, 13, Z0, -12.6, 'mnKTile', 2); mnFloor(13, bx1, Z0, -12.6, 'mnOak', 3); mnFloor(5, bx1, -12.6, bz1, 'mnTile', 3, HS);
    mnUZ(bx0, Z0, bz1, PL, [W(-20.3), W(-17), W(-13.4), W(-10.5), [-7.3, 2.3, 0, 2.6], W(-4.4), W(-1.6, 2)], 0.25);
    mnUX(bz1, bx0, bx1, PL, [W(-14.3), W(-11.2), [-7.8, 2.3, 0, 2.6], W(-4.7), W(-1.9, 2), [0.8, 1.7, 0, 2.6], W(3.6, 1.8), W(7.7, 1.2), W(10.4, 2), W(13, 2)], 0.25);
    mnUZ(bx1, Z0, bz1, PL, [W(-19.6), [-11.5, 1.2, 0.8, 1.6, 1], [-1.6, 1.6, 1.2, 1.1, 1]], 0.25);
    mnUX(Z0, bx0, bx1, PL, [W(-13.8), [-10.2, 1.6], [2.6, 1.6], W(9, 3), [14.4, 1.5], W(17.4, 2)], 0.25);
    mnUX(-15.2, bx0, 5, PL, [[-12.4, 1.8], [-2.6, 3.2, 0, 2.7], [3.7, 1.5]]); mnUZ(-8.2, Z0, -15.2, PL, [[-18.6, 1.6]]);
    mnUZ(5, Z0, bz1, PL, [[-18.7, 1.6], [-11.5, 1.7], [-1.5, 1.6]]);
    mnUX(-12.6, 5, bx1, PL, [[8.2, 1.7], [11, 2.2, 0.8, 1.6, 1], [15.2, 1.6]]); mnUX(-10.4, 5, bx1, PL, [[7.75, 1.4], [11.6, 1.6], [16.3, 1.6]]);
    mnUZ(13, Z0, -12.6, PL, [[-20, 1.6]]); mnUX(-17, 13, bx1, PL, [[17.7, 1.6]]);
    mnUZ(8.6, -10.4, bz1, PL, [[-1.4, 1.6]]); mnUZ(14.6, -10.4, bz1, PL, [[-1.4, 1.6]]);
    mnRailBox(MN_VOID); mnRailBox(MN_SA, 'sew'); mnRailBox(MN_SB, 'sw');
    for (const [a, b, c, d] of [[MN_VOID[0], MN_VOID[1], MN_VOID[2], 1], [MN_VOID[0], MN_VOID[1], MN_VOID[3], 1], [MN_VOID[2], MN_VOID[3], MN_VOID[0], 0], [MN_VOID[2], MN_VOID[3], MN_VOID[1], 0]]) d ? B('mnBooth', b - a, 0.34, 0.06, (a + b) / 2, -0.15, c, 0, 0, 0, false) : B('mnBooth', 0.06, 0.34, b - a, c, -0.15, (a + b) / 2, 0, 0, 0, false);   // the painted edge of the opening
    stairs(6.1, -2.6, 'n', 1.6, 0, MN_T - MN_U, 'mnDeck');                                    // the stairwell to the roof
    /* ================= THE SKY LOUNGE */
    mnBoothRow(-15.6, -14.9, -9.2, 3); mnBoothRow(-15.6, -5.4, -0.2, 3);
    mnCurved(-12.1, -5.2, Math.PI / 2, 'mnBooth2'); mnCurved(-12.1, -2.0, Math.PI / 2, 'mnBooth');
    for (const [x, z, w] of [[-8.4, -6.6, 3.0], [-3.2, -6.6, 3.4]]) { blk(x, z, w, 0.5, 1.0, 'mnTop', { walk: false }); for (let i = 0; i < Math.round(w / 0.6); i++) islePlant(x - w / 2 + 0.35 + i * 0.6, z, 0.92, 0.42, i % 3 ? 'leafGreen' : 'purpleLeaf'); }
    mnTable(-3.4, -3.2, 3.6, 1.1, 4); mnTable(-7.6, -4.0, 1.1, 2.0, 2); mnRound(-0.7, -1.6);
    blk(-0.5, -11, 0.7, 3.4, 1.1, 'mnBooth2', { walk: false }); B('mnTile', 0.85, 0.06, 3.5, -0.5, 1.12, -11, 0, 0, 0, false); for (let i = 0; i < 4; i++) { CYL('mnSeat', 0.17, 0.17, 0.07, 12, -1.25, 0.75, -12.3 + i * 0.85, 0, 0, 0, false); CYL('dark', 0.03, 0.05, 0.72, 6, -1.25, 0.37, -12.3 + i * 0.85, 0, 0, 0, false); CYL(i % 2 ? 'purpleLeaf' : 'mnBun', 0.09, 0.07, 0.2, 10, -0.5, 1.25, -12.2 + i * 0.8, 0, 0, 0, false); }   // the shake bar
    trashBin(1.0, -2.3, 0, 'mnBooth'); pottedPlant(4.5, -14.6, 0, 1.3); pottedPlant(-13.9, 0, 0, 1.3); pottedPlant(4.5, -9.4, 0, 1.2); pottedPlant(1.1, -14.7, 0, 1.2);
    batchAdd('mnMenu', new THREE.PlaneGeometry(4.6, 1.15), mat4(0.1, 2.5, -15.08), false); mnNeon('mnArcade', -5.7, 2.6, -15.08, 2.6, 's'); mnNeon('mnParty', -15, 2.7, -15.08, 2.2, 's');
    for (const x of [-15, -9.6, -6.6, -3.6, 1]) if (x !== -6.6) B('mnTop', 0.18, 0.26, 15.4, x, MN_UH - 0.13, -7.4, 0, 0, 0, false);
    /* ================= THE PARTY ROOM */
    mnTable(-12.3, -18.9, 4.4, 1.2, 5); for (let i = 0; i < 5; i++) { CYL('paintWhite', 0.13, 0.13, 0.02, 12, -14 + i * 0.85, 0.81, -18.7, 0, 0, 0, false); batchAdd('mnBun', new THREE.SphereGeometry(0.09, 10, 6), mat4(-14 + i * 0.85, 0.86, -18.7), false); }
    CYL('mnBun', 0.26, 0.26, 0.24, 18, -12.3, 0.92, -19.1); CYL('paintWhite', 0.27, 0.27, 0.04, 18, -12.3, 1.05, -19.1, 0, 0, 0, false); for (let i = 0; i < 4; i++) B('mnWarm', 0.025, 0.12, 0.025, -12.3 + Math.cos(i * 1.57) * 0.15, 1.13, -19.1 + Math.sin(i * 1.57) * 0.15, 0, 0, 0, false);
    [[-15.8, -15.7, 0], [-8.7, -21.7, 1], [-8.7, -15.7, 2], [-16, -18.7, 3]].forEach(([x, z, k]) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + k, bx = x + Math.cos(a) * 0.18, bz = z + Math.sin(a) * 0.18, by = 2.0 + (i % 3) * 0.28; batchAdd(['mnBooth', 'mnBooth2', 'mnSeat', 'paintRed'][(i + k) % 4], new THREE.SphereGeometry(0.17, 12, 10), mat4(bx, by, bz, 0, 0, 0, 1, 1.2, 1), false); beam('dark', bx, by - 0.2, bz, x, 0.05, z, 0.008, 0.008, false); } });
    { const x = -14.85, z = -21.05, w = 2.7, d = 2.0; for (const s of [-1, 1]) { B('mnBooth2', w, 0.75, 0.16, x, 0.375, z + s * (d / 2 - 0.08)); B('mnBooth2', 0.16, 0.75, d, x + s * (w / 2 - 0.08), 0.375, z); } PZ(x, 0, z, w, 0.72, d); const ks = ['mnBooth', 'mnSeat', 'paintRed', 'paintBlue', 'mnBooth2'], g = new THREE.SphereGeometry(0.1, 7, 5); for (let i = 0; i < 12; i++) for (let k = 0; k < 9; k++) batchAdd(ks[(i * 3 + k * 2) % 5], g, mat4(x - 1.1 + i * 0.2, 0.56 + ((i * 5 + k * 3) % 4) * 0.03, z - 0.78 + k * 0.195), false); }   // the ball pit
    crate(-9.0, -16.5, 0.7); B('mnBooth2', 0.5, 0.4, 0.5, -9.0, 0.9, -16.5); B('mnSeat', 0.52, 0.08, 0.1, -9.0, 0.95, -16.5, 0, 0, 0, false);
    /* ================= THE ARCADE */
    for (let i = 0; i < 6; i++) if (i !== 3) mnCab(-7.2 + i * 1.05, -21.7, 0, i); for (let i = 0; i < 5; i++) { mnCab(-5.9 + i * 1.0, -18.95, 2, i + 2); mnCab(-5.9 + i * 1.0, -18.15, 0, i + 4); }
    mnPool(1.5, -18.8); blk(4.3, -20.9, 0.9, 2.0, 1.1, 'mnBooth', { walk: false }); B('mnTile', 1.0, 0.05, 2.1, 4.3, 1.12, -20.9, 0, 0, 0, false); for (let i = 0; i < 4; i++) batchAdd(['mnBooth2', 'mnSeat', 'paintRed', 'leafGreen'][i], new THREE.SphereGeometry(0.16, 10, 8), mat4(4.35, 1.3, -21.6 + i * 0.45), false);
    vendingPair(1.0, -15.75, 0, 2); mnNeon('mnArcade', -1.4, 2.7, Z0 + 0.13, 3.2, 's');
    /* ================= THE ROOFTOP FARM */
    for (const [a, b, z] of [[5.8, 12.4, -21.3], [5.6, 7.1, -16.9], [9.3, 12.5, -16.9], [5.6, 7.1, -14.4], [9.3, 12.5, -14.4]]) mnBed(a, b, z, 0.92, MN_UH);
    mnNeon('mnFarm', 5.13, 2.7, -15.6, 3.2, 'e'); CYL('paintBlue', 0.4, 0.4, 1.3, 16, 12.4, 0.65, -18.4); PZ(12.4, 0, -18.4, 0.75, 1.3, 0.75); pipeRun(5.4, -22, 12.6, -22, 3.0, 0.06, 'steel');
    /* ================= THE MANAGER'S OFFICE and THE CURE VAULT */
    deskPC(16.2, -20.4, 0, 0); officeChair(16.2, -19.6, 0, 0); fileCab(13.5, -18.2, 0, 1); fileCab(13.5, -17.6, 0, 1); sofa(18.8, -21.2, 0, 3, 'mnBooth2'); whiteboard(19.2, -17.9, 0, 3); blk(19.0, -17.55, 0.7, 0.7, 1.1, 'dark', { walk: false }); CYL('steel', 0.12, 0.12, 0.05, 14, 18.62, 0.65, -17.55, 0, 0, Math.PI / 2, false);
    mnJars(16.6, -14.9, 3.6, 0.6); mnJars(19.1, -15, 0.55, 3.2);
    /* ================= THE CREW ROOM, THE STOCK ROOM, the corridor */
    sofa(9.3, -5.6, 0, 1, 'mnBooth'); coffeeTable(10.6, -5.6, 0, 1); tvWall(14.1, -5.6, 0, 3); mnRound(11.4, -2.3); fridge(9.05, -9.8, 0, 1); kitchenRun(9.05, -8.2, 0, 1); waterCooler(14.2, -9.9, 0, 3);
    for (let i = 0; i < 5; i++) B(i % 2 ? 'mnBooth' : 'mnBooth2', 0.42, 1.8, 0.44, 14.25, 0.9, -8.9 + i * 0.46, 0, 0, 0, false); PZ(14.25, 0, -7.98, 0.42, 1.8, 2.3);
    mnShelf(15.05, -6.6, 0.6, 3.4); mnShelf(16.9, 0.02, 3.0, 0.55); pallet(16.6, -3.0, 0, 3); 
    for (let i = 0; i < 3; i++) B(['mnBooth', 'mnSeat', 'mnBooth2'][i], 1.0, 0.7, 0.03, 9.6 + i * 3.9, 1.7, -10.52, 0, 0, 0, false); blk(18.7, -10.9, 1.1, 0.5, 0.95, 'mnInox', { walk: false }); vending(10.0, -12.25, 0, 's');
    for (const x of [6.6, 10, 13.4, 17.2]) ceilLight(x, MN_UH, -11.5, 1.2); for (const [x, z] of [[11.5, -5], [16.6, -9.4], [16.4, -20], [16, -13.6], [7.7, -7], [-5, -16.6], [2, -16.6], [-1.6, -20.3], [-12, -16.6], [-12, -20.6]]) ceilLight(x, MN_UH, z, 1.2);
    for (const [x, z] of [[-14, -11], [-13.6, -3.5], [-5.6, -3.2], [0.2, -12], [0.4, -4.6], [3.4, -12.4]]) { B('dark', 0.015, 0.75, 0.015, x, MN_UH - 0.38, z, 0, 0, 0, false); CYL('mnBooth', 0.08, 0.3, 0.24, 16, x, MN_UH - 0.85, z, 0, 0, 0, false); batchAdd('signal', new THREE.SphereGeometry(0.11, 10, 8), mat4(x, MN_UH - 0.97, z), false); }
    mnBurger(-6.6, 0.15, -10.9, 1.35, MN_T - MN_U + 0.1);
    /* ================= the outside of the second story: a green band, timber fins */
    for (const [w, d, x, z] of [[bx1 - bx0 + 1.3, 0.1, (bx0 + bx1) / 2, bz1 + 0.6], [bx1 - bx0 + 1.3, 0.1, (bx0 + bx1) / 2, Z0 - 0.4], [0.1, bz1 - Z0 + 1.0, bx0 - 0.6, (Z0 + bz1) / 2 + 0.1], [0.1, bz1 - Z0 + 1.0, bx1 + 0.6, (Z0 + bz1) / 2 + 0.1]]) B('mnBooth', w, 0.62, d, x, MN_UH + 0.14, z, 0, 0, 0, false);
    for (let x = bx0 + 0.4, i = 0; x < bx1; x += 0.62, i++) if (![-14.3, -11.2, -7.8, -4.7, -1.9, 0.8, 3.6, 7.7, 10.4, 13].some((c, k) => Math.abs(x - c) < [1.2, 1.2, 1.25, 1.2, 1.1, 0.95, 1, 0.7, 1.1, 1.1][k])) B('mnTop', 0.1, MN_UH - 0.1, 0.1, x, MN_UH / 2, bz1 + 0.18, 0, 0, 0, false);
    for (let z = Z0 + 0.4; z < bz1; z += 0.62) if (![-20.3, -17, -13.4, -10.5, -7.3, -4.4, -1.6].some(c => Math.abs(z - c) < 1.25)) B('mnTop', 0.1, MN_UH - 0.1, 0.1, bx0 - 0.18, MN_UH / 2, z, 0, 0, 0, false);
    for (let z = Z0 + 0.6; z < bz1; z += 0.62) if (![-19.6, -11.5, -1.6].some(c => Math.abs(z - c) < 1.2)) B('mnTop', 0.1, MN_UH - 0.1, 0.1, bx1 + 0.18, MN_UH / 2, z, 0, 0, 0, false);
    mnUpTerrace(bx0, bx1, bz1, px0, px1, pz0, pz1);
    mnsKeep(() => { mnsUpstairs(); mnsTerrace(); });                                          // the zombies story (map_munch_story.js)
  });
  /* ================= THE ROOF */
  mnSlabs(bx0 - 0.5, bx1 + 0.5, Z0 - 0.3, bz1 + 0.5, MN_T, 'mnCeil', [MN_SD, MN_SKY]);
  mnLift(MN_T, () => { mnUpRoof(bx0 - 0.5, bx1 + 0.5, Z0 - 0.3, bz1 + 0.5); mnsRoof(bz1 + 0.5); });
  // lamps, at their real height
  const u = MN_U + 2.9;
  for (const [x, z, c, i, d] of [[-13.6, -6.5, 0xffe2b0, 1, 13], [-4.6, -4, 0xffe2b0, 1, 13], [1.4, -12, 0xffe2b0, 0.9, 11], [-12.3, -18.8, 0xffd0a0, 1, 11], [-3, -18.8, 0xe0a0ff, 1.1, 12], [9, -17, 0xd080ff, 1.2, 12], [16.3, -19.6, 0xfff2dc, 0.9, 9], [16.2, -14.4, 0xd8ffd8, 0.8, 8], [11.6, -5.2, 0xfff2dc, 0.9, 10], [16.6, -7, 0xfff2dc, 0.8, 9], [12, -11.5, 0xfff2dc, 0.8, 9], [7.6, -5, 0xfff2dc, 0.7, 8]]) lampLight(x, u, z, c, i, d);
  lampLight(14.2, MN_U + 1.6, -14.9, 0x5aff8a, 0.7, 5); lampLight(17.4, MN_U + 1.7, -1.75, 0xa04cff, 0.7, 5);   // the cure, the purple machine
  lampLight(-6, MN_U + 2.4, 10.8, 0xffd8a0, 0.8, 12); lampLight(-20.6, MN_U + 1.2, -9.4, 0xff9a50, 0.8, 9);
}
/* ---- the terrace on the porch roof, and the kitchen roof along the north wall */
function mnUpTerrace(bx0, bx1, bz1, px0, px1, pz0, pz1) {
  mnFloor(px0, bx0 - 0.1, pz0, bz1 + 0.6, 'mnDeck', 3); mnFloor(px0, px1, bz1 + 0.6, pz1, 'mnDeck', 3);
  // the edge: a rail on the garden side, hedges and signs toward the parking lot (they hide the south-west spawn)
  const e = 0.12, HZ = 5.4;
  rail(px0 + e, pz0 + e, bx0 - 0.15, pz0 + e); rail(px0 + e, pz0 + e, px0 + e, -8.9); rail(px0 + e, -1.2, px0 + e, HZ);
  mnScreen(px0 + 0.35, HZ, pz1, false); mnScreen(pz1 - 0.35, px0 + 0.7, -13.8, true);
  mnSign2('mnSign', px0 + 0.14, 1.05, -5.05, 7.2, 'w'); mnSign2('mnSign', -10, 1.05, pz1 - 0.14, 7.2, 's');
  mnUX(pz1 - 0.1, -6.2, px1, 'mnWall', [], 0.2, 0.95); B('mnTop', px1 + 6.2, 0.05, 0.3, (px1 - 6.2) / 2, 0.97, pz1 - 0.1, 0, 0, 0, false);
  rail(px1 - e, 0.64, px1 - e, 8.86); rail(px1 - e, 10.76, px1 - e, pz1 - 0.2);
  // THE SOLAR FIELD in the south-west corner
  for (const z of [8.6, 11.3, 14.0]) { mnSolarRow(-22.3, z, 3.4); mnSolarRow(-17.2, z, 3.8); } mnSolarRow(-20, 16.4, 4.6);
  // THE SKY BAR under its own roof
  { const x = -5.4, z = 11.6; blk(x, z - 1.7, 5.4, 0.7, 1.1, 'mnBooth2', { walk: false }); B('mnTop', 5.6, 0.06, 0.9, x, 1.13, z - 1.7, 0, 0, 0, false); blk(x, z + 1.0, 5.0, 0.45, 1.95, 'mnTop', { walk: false }); for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) CYL(['leafGreen', 'mnSeat', 'paintRed', 'paintBlue', 'purpleLeaf'][(i * 2 + r) % 5], 0.05, 0.06, 0.28, 8, x - 2.2 + i * 0.44, 0.75 + r * 0.42, z + 0.7, 0, 0, 0, false);
    for (const [a, b] of [[-3, -2.4], [3, -2.4], [-3, 1.6], [3, 1.6]]) blk(x + a, z + b, 0.14, 0.14, 2.7, 'steel', { walk: false }); B('mnBooth', 6.6, 0.12, 4.6, x, 2.76, z - 0.4); B('mnTop', 6.7, 0.24, 0.1, x, 2.74, z - 2.72, 0, 0, 0, false); mnNeon('mnBar', x, 2.35, z - 2.74, 2.6, 'n'); rayAdd(new THREE.BoxGeometry(6.6, 0.12, 4.6), mat4(x, 2.76, z - 0.4));
    for (let i = 0; i < 6; i++) { CYL('mnSeat', 0.17, 0.17, 0.07, 12, x - 2.2 + i * 0.88, 0.75, z - 2.45, 0, 0, 0, false); CYL('dark', 0.03, 0.05, 0.72, 6, x - 2.2 + i * 0.88, 0.37, z - 2.45, 0, 0, 0, false); } }
  // herb beds, tables, the pergola
  mnBed(-15.2, -11.4, 3.2, 1.0); mnBed(-4.8, -1.0, 3.2, 1.0); mnBed(-14.2, -10.6, 13.2, 1.0); mnBed(-0.6, 1.2, 14.4, 1.0); blk(-22.4, 3.4, 1.1, 3.4, 1.0, 'mnTop', { walk: false }); B('soil', 0.96, 0.05, 3.2, -22.4, 1.01, 3.4, 0, 0, 0, false); for (let i = 0; i < 5; i++) islePlant(-22.4 + (i % 2 ? 0.2 : -0.2), 2.1 + i * 0.65, 1.0, 0.62, i % 3 ? 'leafGreen' : 'purpleLeaf');
  mnRound(-0.9, 6.2); parasol(-0.9, 6.2, 0, 'awningGreen'); mnRound(-10.8, 16.4); parasol(-10.8, 16.4, 0, 'awningStripe'); mnRound(-4.6, 16.4); parasol(-4.6, 16.4, 0, 'awningGreen'); mnTable(-18.6, 4.4, 1.1, 3.0, 4);
  { const x0 = -13.6, x1 = -8.4, z0 = 6.0, z1 = 10.4; for (const x of [x0, x1]) for (const z of [z0, z1]) blk(x, z, 0.18, 0.18, 2.7, 'mnTop', { walk: false }); for (const x of [x0, x1]) B('mnTop', 0.14, 0.22, z1 - z0 + 0.8, x, 2.75, (z0 + z1) / 2, 0, 0, 0); for (let z = z0 - 0.2; z < z1 + 0.4; z += 0.55) B('mnTop', x1 - x0 + 0.9, 0.12, 0.07, (x0 + x1) / 2, 2.92, z, 0, 0, 0);
    mnBench(-12.6, 8.2, 3.2, false, 1, 'mnBooth'); mnBench(-9.4, 8.2, 3.2, false, -1, 'mnBooth2'); coffeeTable(-11, 8.2, 0, 1); mnString(x0, z0, x1, z1, 2.7); mnString(x1, z0, x0, z1, 2.7); }
  // the west strip: a fire pit with couches, tables, planters
  CYL('mnBrick', 0.75, 0.8, 0.42, 20, -20.8, 0.21, -9.4); CYL('dark', 0.6, 0.6, 0.04, 18, -20.8, 0.43, -9.4, 0, 0, 0, false); for (let i = 0; i < 5; i++) batchAdd('mnFire', new THREE.ConeGeometry(0.1, 0.42, 6), mat4(-20.8 + Math.cos(i * 1.26) * 0.22, 0.64, -9.4 + Math.sin(i * 1.26) * 0.22), false); PZ(-20.8, 0, -9.4, 1.4, 0.45, 1.4);
  sofa(-20.8, -12, 0, 0, 'mnBooth'); sofa(-20.8, -6.8, 0, 2, 'mnBooth2'); sofa(-23.6, -9.4, 0, 1, 'mnBooth');
  mnRound(-22.6, -15.6); parasol(-22.6, -15.6, 0, 'awningStripe'); mnRound(-18.6, -16.0); parasol(-18.6, -16.0, 0, 'awningGreen'); planterBox(-18.0, -13.2, 0, 0, 2.2); planterBox(-23.7, -1.2, 0, 0, 2.6); mnTable(-19.4, -2.6, 1.1, 2.6, 3); blk(-20.7, 0.6, 3.6, 0.55, 1.15, 'mnTop', { walk: false }); for (let i = 0; i < 6; i++) islePlant(-22.2 + i * 0.6, 0.6, 1.05, 0.42, i % 3 ? 'leafGreen' : 'purpleLeaf');
  mnString(px0 + 0.4, -13.8, bx0 - 0.3, -13.8, 2.9); mnString(px0 + 0.4, -4.6, bx0 - 0.3, -4.6, 2.9); for (const z of [-13.8, -4.6]) CYL('dark', 0.04, 0.05, 2.95, 8, px0 + 0.4, 1.475, z, 0, 0, 0, false);
  /* ---- the kitchen roof: fans, ducts, the steel stair up to the roof */
  const N = -27.5; mnFloor(bx0 - 0.6, bx1 + 0.6, N, -22.25, 'mnRoof', 4);
  mnUX(N + 0.12, bx0 - 0.6, bx1 + 0.6, 'mnBrick', [], 0.22, 1.0); rail(bx0 - 0.5, N + 0.2, bx0 - 0.5, -22.4); rail(bx1 + 0.5, N + 0.2, bx1 + 0.5, -22.4);
  stairs(-8, -23.25, 'e', 1.35, 0, MN_T - MN_U, 'steel', { open: true });
  slab(-1.36, -23.25, 1.52, 1.4, MN_T - MN_U, 'steel', 0.2); blk(-0.68, -23.86, 0.16, 0.16, MN_T - MN_U - 0.2, 'steel', { walk: false });
  acUnit(-13.6, -26.2, 0, 1.6); acUnit(-11.4, -26.2, 0, 1.6); acUnit(6.0, -25.6, 0, 1.6); acUnit(8.2, -25.6, 0, 1.6); ventFan(-14.8, -23.2, 0, 1); ventFan(11.8, -26.4, 0, 0); ventFan(13.4, -26.4, 0, 0);
  blk(-5.4, -26.2, 6.4, 0.9, 1.05, 'mnInox', { walk: false }); blk(-2.6, -26.2, 0.9, 0.9, 1.5, 'mnInox', { walk: false }); blk(10.6, -23.6, 3.8, 0.8, 1.05, 'mnInox', { walk: false }); blk(1.4, -26.4, 1.2, 1.2, 1.8, 'mnInox', { walk: false }); blk(18.0, -24.9, 3.6, 0.9, 1.15, 'mnInox', { walk: false });
  for (const [x, z] of [[-8.5, -25.2], [-7.4, -25.2], [2.9, -25.2], [15.4, -26.6]]) ventStack(x, z, 0, 1.7); gasBottles(-15.9, -26.6, 0);
}
/* ---- the roof */
function mnUpRoof(x0, x1, z0, z1) {
  mnFloor(x0, x1, z0, z1, 'mnRoof', 4, [MN_SD, MN_SKY]);
  const pz = (z0 + 0.12), gap = [[-1.36, 1.5]];
  mnUX(pz, x0, x1, 'mnWall', gap.map(g => [g[0], g[1], 0, 0.95]), 0.24, 0.95); mnUX(z1 - 0.12, x0, x1, 'mnWall', [], 0.24, 0.95); mnUZ(x0 + 0.12, z0 + 0.24, z1 - 0.24, 'mnWall', [], 0.24, 0.95); mnUZ(x1 - 0.12, z0 + 0.24, z1 - 0.24, 'mnWall', [], 0.24, 0.95);
  rail(-2.12, -23.9, -0.6, -23.9); rail(-0.6, -23.9, -0.6, -22.55);                          // the landing of the steel stair
  // the hut over the stairwell
  { const a = 5.0, b = 7.2, c = -10.3, d = -4.2; mnUZ(a, c, d, 'mnWall', [], 0.18, 2.4); mnUZ(b, c, d, 'mnWall', [[-9.4, 1.35, 0, 2.15]], 0.18, 2.4); mnUX(d, a, b, 'mnWall', [], 0.18, 2.4); mnUX(c, a, b, 'mnWall', [[6.1, 1.4, 0, 2.15]], 0.18, 2.4); blk((a + b) / 2, (c + d) / 2, b - a + 0.5, d - c + 0.5, 0.18, 'mnBooth', { y: 2.4, walk: false }); rail(MN_SD[1] + 0.02, MN_SD[2] + 0.3, MN_SD[1] + 0.02, MN_SD[3]); ceilLight(6.1, 2.4, -9.4, 0.9); }
  // the skylight over the lounge
  { const [a, b, c, d] = MN_SKY, xc = (a + b) / 2, zc = (c + d) / 2, w = b - a, q = d - c; for (const s of [-1, 1]) { B('mnInox', w + 0.4, 0.5, 0.2, xc, 0.25, zc + s * (q / 2 + 0.1)); B('mnInox', 0.2, 0.5, q + 0.4, xc + s * (w / 2 + 0.1), 0.25, zc); }
    batchAdd('windowGlass', new THREE.BoxGeometry(w, 0.05, q), mat4(xc, 0.48, zc), false); for (let x = a; x <= b + 0.01; x += w / 4) B('steel', 0.07, 0.08, q, x, 0.5, zc, 0, 0, 0, false); B('steel', w, 0.08, 0.07, xc, 0.5, zc, 0, 0, 0, false); boxes.push(mkBox(xc, zc, w + 0.4, q + 0.4, 0.55, { walk: false })); rayAdd(new THREE.BoxGeometry(w + 0.4, 0.5, q + 0.4), mat4(xc, 0.27, zc)); }
  // signs: big ones that also close off the views down to both spawns
  mnSign2('mnSign', -9, 1.95, z1 - 0.12, 8, 's'); mnSign2('mnSign', x0 + 0.12, 1.95, -11, 8, 'w'); mnSign2('mnDrive', x1 - 0.12, 1.9, -15.4, 7.6, 'e'); blk(x1 - 0.12, -8.6, 0.2, 5.2, 1.3, 'mnInox', { y: 0.95, walk: false });
  // solar rows, machinery, tanks
  for (const z of [-19.6, -16.4]) { mnSolarRow(10.2, z, 4.4); mnSolarRow(15.8, z, 4.4); } for (const z of [-6.4, -3.2]) { mnSolarRow(11.4, z, 3.6); mnSolarRow(16.4, z, 3.6); }
  acUnit(-13.4, -19.4, 0, 1.7); acUnit(-11, -19.4, 0, 1.7); blk(-12.2, -17.2, 3.6, 0.8, 1.1, 'mnInox', { walk: false }); acUnit(12, -11.6, 0, 1.7); acUnit(14.4, -11.6, 0, 1.7); ventStack(16.6, -12.2); ventStack(17.4, -11.4); ventStack(-7.4, -20.4); ventFan(-5.2, -20.6, 0, 0); ventFan(-3.6, -20.6, 0, 0);
  CYL('mnTop', 1.25, 1.25, 2.3, 20, 3.4, 1.35, -19); batchAdd('mnBooth', new THREE.ConeGeometry(1.4, 0.7, 20), mat4(3.4, 2.85, -19)); PZ(3.4, 0, -19, 2.2, 2.5, 2.2); for (const h of [0.6, 1.4, 2.2]) CYL('steel', 1.27, 1.27, 0.05, 20, 3.4, h, -19, 0, 0, 0, false);
  blk(0.4, -12.6, 0.3, 4.4, 1.9, 'mnInox', { walk: false }); for (let i = 0; i < 9; i++) B('steel', 0.36, 0.05, 4.4, 0.4, 0.2 + i * 0.2, -12.6, 0, 0, 0, false); satDish(18.4, -21, 0, 1, 1.2); satDish(-15.6, -21, 0, 0, 1.2); antenna(1.2, -21.2, 0, 4.5);
  // the chill spot
  rug(-12.4, -4.2, 0, 4.4, 3.4, 'mnBooth2'); sofa(-12.4, -2.4, 0, 2, 'mnBooth'); sofa(-14.4, -4.4, 0, 1, 'mnBooth2'); coffeeTable(-12.4, -4.1, 0, 0); parasol(-14.3, -2.3, 0, 'awningGreen'); B('paintRed', 0.7, 0.42, 0.42, -10.6, 0.21, -4.3); B('paintWhite', 0.72, 0.08, 0.44, -10.6, 0.46, -4.3, 0, 0, 0, false);
  mnBed(-6.6, -2.6, -4.4, 0.95); mnBed(-1.2, 2.4, -2.2, 0.95); crateStack(3.6, -5.4, 0, 1);
}
