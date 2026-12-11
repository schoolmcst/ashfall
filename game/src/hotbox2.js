/* 1.2.181 HOT BOX maps 4-6 (owner: "make 3 more hot box maps that have lots of lanes of cover and lots of rows or hallways").
   Same frame as the first three: 40 x 40 m, walls at HBX_R, play +-19.6, arena 24, spawns z +-18, mirrored north / south.
   Each one is built round long LANES:
   THE DRYING ROOM - a barn at night: rows of tall drying racks run north-south (5 hallways), each rack has a gap
     half way, and an open aisle across the middle with the trimming table.
   THE NURSERY - a greenhouse at noon: waist-high grow tables in east-west rows (shoot over them, crouch behind them),
     tall shelves breaking up the aisles, a water tank in the middle.
   THE LOCK-UP - a self-storage yard at dusk: blocks of roll-up units (full cover) with 4 m corridors between them,
     an alley through each block and the loading hall across the middle.
   Our own layouts. Loaded after hotbox.js (HBX_MAPS, hbxMats, hbxBox, hbxPlant, hbxStringLights, hbxSkyline). */
HBX_MAPS.push('dryroom', 'nursery', 'lockup');

function hbx2Mats() {
  if (MAT.hbx2Roll) return;
  const S = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: r, metalness: m || 0 }, o || {}));
  // a roll-up door: horizontal ribs, a handle, a unit number
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#c8ccd0'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = '#9aa0a6'; g.fillRect(0, y, 256, 3); g.fillStyle = '#e2e6ea'; g.fillRect(0, y + 3, 256, 2); }
  g.fillStyle = '#5a5e62'; g.fillRect(104, 228, 48, 10);
  const roll = new THREE.CanvasTexture(cv); roll.encoding = THREE.sRGBEncoding;
  MAT.hbx2Roll = new THREE.MeshStandardMaterial({ map: roll, roughness: 0.55, metalness: 0.45 });
  MAT.hbx2RollO = new THREE.MeshStandardMaterial({ map: roll, color: C(0xff9a3a), roughness: 0.55, metalness: 0.35 });
  MAT.hbx2RollG = new THREE.MeshStandardMaterial({ map: roll, color: C(0x5ad07a), roughness: 0.55, metalness: 0.35 });
  MAT.hbx2Dry = S(0x6a7a3a, 0.9); MAT.hbx2Dry2 = S(0x8a8a4a, 0.9);       // hanging plants drying (olive / straw)
  MAT.hbx2Soil = S(0x3a2a1e, 0.98);
  MAT.hbx2Pane = S(0xcfe8f0, 0.15, 0.1, { transparent: true, opacity: 0.28, depthWrite: false });
  MAT.hbx2Frame = S(0xb4b8b4, 0.7, 0.15);   // 1.2.183: was white 0.5/0.3 (blown out in the noon sun)
  MAT.hbx2Strip = S(0xfff6e0, 0.3, 0, { emissive: C(0xfff0c8), emissiveIntensity: 1.0 });
  MAT.hbx2Purple = S(0xe0a0ff, 0.3, 0, { emissive: C(0xc060ff), emissiveIntensity: 1.0 });
  MAT.hbx2DrySign = neonMat('THE DRYING ROOM', '#ffb04a', 'hang · dry · cure · trim', '#140c04', 1024, 256);
  MAT.hbx2NurSign = neonMat('THE NURSERY', '#7dff9a', 'clones · seedlings · mothers', '#06140a', 1024, 256);
  MAT.hbx2LockSign = neonMat('THE LOCK-UP', '#5ad2ff', 'self storage · 24 hr · no questions', '#04101a', 1024, 256);
}
function hbx2Sign(mat, x, y, z, ry, w) { w = w || 3.6; batchAdd(mat, new THREE.PlaneGeometry(w, w / 4), mat4(x, y, z, 0, ry, 0), false); }

/* ---------------------------------------------------------------- THE DRYING ROOM */
// a drying rack: a tall frame (full cover) along z from za to zb at x, plants hanging off both sides
function hbx2Rack(x, za, zb) {
  const L = zb - za, cz = (za + zb) / 2;
  blk(x, cz, 0.7, L, 2.5, 'wood', { walk: false, noDraw: true });
  for (const sx of [-0.3, 0.3]) for (const z of [za + 0.06, zb - 0.06]) B('wood', 0.1, 2.6, 0.1, x + sx, 1.3, z, 0, 0, 0, false);
  for (const y of [0.55, 1.4, 2.25]) { B('wood', 0.7, 0.06, L, x, y, cz, 0, 0, 0, false); B('dark', 0.66, 0.04, L - 0.1, x, y + 0.04, cz, 0, 0, 0, false); }
  B('cloth1', 0.04, 1.9, L - 0.2, x, 1.4, cz, 0, 0, 0, false);              // the mesh down the middle
  for (let z = za + 0.35, i = 0; z < zb - 0.2; z += 0.55, i++) for (const sx of [-1, 1]) {
    const hy = 2.18 - (i % 3) * 0.12;                                       // buds hanging upside down off the top rail
    B(i % 2 ? 'hbx2Dry' : 'hbx2Dry2', 0.16, 0.55, 0.16, x + sx * 0.4, hy - 0.3, z, 0, i * 0.7, 0, false);
    B('dark', 0.01, 0.12, 0.01, x + sx * 0.4, hy, z, 0, 0, 0, false);
  }
}
function buildDryRoom() {
  buildMap2Materials(); isleMaterials(); hbxMats(); hbx2Mats();
  floorQuad(0, 0, 56, 56, 0, 'ground', 8);
  floorQuad(0, 0, 40, 40, 0.004, 'wood', 10);   // 1.2.183: was 'planks' (no such material -> unlit white)
  floorQuad(0, 0, 40, 5.4, 0.008, 'hay', 6);                                // straw down the middle aisle
  // the barn walls (planks, 3.4 m), the rafters overhead (looks only) and gaps of night sky
  for (const s of [-1, 1]) { blk(0, s * HBX_R, 41, 0.5, 3.4, 'wood', { walk: false }); blk(s * HBX_R, 0, 0.5, 41, 3.4, 'wood', { walk: false }); }
  for (let x = -18; x <= 18; x += 4.5) { B('wood', 0.25, 0.3, 40.4, x, 4.6, 0, 0, 0, 0, false); }
  for (const z of [-14, -7, 0, 7, 14]) B('wood', 40.4, 0.22, 0.22, 0, 4.2, z, 0, 0, 0, false);
  for (const s of [-1, 1]) B('wood', 40.4, 1.2, 0.3, 0, 4.0, s * HBX_R, 0, 0, 0, false);
  // ---- THE RACKS: five hallways north-south in each half (x 0, +-6, +-10.8, +-16.6), a 1.8 m gap half way down each rack
  symZ((s, Z) => {
    for (const x of [-13.2, -8.4, -3.6, 3.6, 8.4, 13.2]) { for (const [a, b] of [[3.2, 7.1], [8.9, 12.8]]) hbx2Rack(x, Math.min(Z(a), Z(b)), Math.max(Z(a), Z(b))); }
    // cover in the hallways: one thing per hallway, staggered so no lane is a straight shot all the way
    crate(s > 0 ? -1.1 : 1.1, Z(10.2), 1.1);                                // the middle hallway
    blk(s > 0 ? 6 : -6, Z(5.0), 1.6, 1.0, 1.05, 'hay', { walk: true });      // hay bales
    blk(s > 0 ? -6 : 6, Z(11.4), 1.6, 1.0, 1.05, 'hay', { walk: true });
    barrelAt(s > 0 ? 10.8 : -10.8, Z(10.6), 'blue'); barrelAt(s > 0 ? -10.8 : 10.8, Z(5.2), 'blue');
    blk(s > 0 ? 17 : -17, Z(6.2), 2.2, 1.0, 1.05, 'hay', { walk: true }); blk(s > 0 ? -17 : 17, Z(10.4), 2.2, 1.0, 1.05, 'hay', { walk: true });
    // the spawn end: carts of fresh plants
    for (const x of [-7.5, 7.5]) { blk(x, Z(16.2), 2.6, 1.1, 0.9, 'wood', { walk: true }); for (let i = 0; i < 4; i++) hbxPlant(x - 0.9 + i * 0.6, Z(16.2), 0.9, 0.65); }
    crate(s > 0 ? 13.5 : -13.5, Z(16.8), 1.0); crate(s > 0 ? 13.5 : -13.5, Z(17.9), 0.8);
    // a lamp over each hallway
    for (const x of [0, -10.8, 10.8]) lampLight(x, 3.6, Z(8), 0xffb060, 0.5, 9);
    for (const x of [-16.6, -10.8, -6, 0, 6, 10.8, 16.6]) { B('dark', 0.02, 0.9, 0.02, x, 3.95, Z(8), 0, 0, 0, false); B('hbxBulb', 0.14, 0.18, 0.14, x, 3.45, Z(8), 0, 0, 0, false); }
    hbx2Sign('hbx2DrySign', 0, 2.75, Z(19.9), s > 0 ? Math.PI : 0);
  });
  // ---- MID: the trimming aisle (z -2.6..2.6): the trim table in the middle, benches, bins and bale stacks along it
  blk(0, 0, 3.6, 1.3, 0.92, 'wood', { walk: true });
  for (let i = 0; i < 5; i++) { B('hbx2Dry', 0.3, 0.1, 0.3, -1.4 + i * 0.7, 0.98, 0, 0, i, 0, false); B('paintWhite', 0.2, 0.06, 0.28, -1.4 + i * 0.7 + 0.25, 0.95, 0.4, 0, 0, 0, false); }
  for (const s of [-1, 1]) {
    blk(s * 6, s * 0.9, 2.4, 0.5, 0.5, 'wood', { walk: true });               // benches (low, jump over)
    blk(s * 11, -s * 0.8, 1.2, 1.2, 1.15, 'wood', { walk: true });            // curing bins
    blk(s * 17.2, s * 0.6, 2.4, 1.6, 2.1, 'hay', { walk: true });            // tall bale stacks at the ends
    blk(s * 17.2, s * 0.6, 1.2, 1.6, 1.05, 'hay', { y: 2.1, walk: true, noCol: true });
  }
  hbxStringLights(-19.6, 2.2, 19.6, 2.2, 3.4); hbxStringLights(-19.6, -2.2, 19.6, -2.2, 3.4);
  lampLight(0, 2.6, 0, 0xffc070, 0.6, 10); lampLight(-12, 2.6, 0, 0xffa050, 0.45, 9); lampLight(12, 2.6, 0, 0xffa050, 0.45, 9);
  // outside: the farm at night (silo, trees)
  hbxSkyline(0, 0, 46, 9, 0.6);
  CYL('metal', 3, 3, 12, 16, -26, 6, 14, 0, 0, 0, false); CYL('metal', 3.1, 3.1, 0.6, 16, -26, 12.2, 14, 0, 0, 0, false);
}
defineMap({
  id: 'dryroom', size: 'flash', hidden: true, hbOnly: true, indoor: true, name: 'THE DRYING ROOM', place: 'A barn, night', desc: 'HOT BOX: rows of tall drying racks make five hallways each side of a straw-covered trimming aisle. Gaps half way down every rack.',
  play: [-19.6, 19.6, -19.6, 19.6], arena: 24, build: buildDryRoom,
  env: { top: 0x070a18, horizon: 0x2a2440, fog: 0.014, sun: [24, 40, -18], sunCol: 0x9ab0ff, sunI: 0.55, skySun: 0x7a80c0, hemiSky: 0x6a6a98, hemiGround: 0x3a2a1a, exposure: 1.2, grade: { bloom: 0.32, th: 0.92 } },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 18 }, { x: 0, z: -18 }],
    hp: [{ x: 0, z: 1.8 }, { x: -10.8, z: 8 }, { x: 10.8, z: -8 }, { x: -14.5, z: 0 }, { x: 14.5, z: 0 }],
    flags: [{ x: 0, z: 18.4 }, { x: 0, z: -18.4 }],
    sites: [{ x: -8, z: 1.8 }, { x: 8, z: -1.8 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 8, r: 8, y: 2 },
  navPts: [{ x: 0, z: 1.8 }, { x: 0, z: 17 }, { x: 0, z: -17 }, { x: 0, z: 8 }, { x: -6, z: 8 }, { x: 10.8, z: 5 }, { x: -16.6, z: 10 }, { x: 16.6, z: -10 }, { x: -6, z: -11 }, { x: 18.4, z: 4 }],
  views: [[0, 1.7, 17.6, 0, 1.4, 4], [-18.6, 3.2, -18.6, 0, 0.6, 0], [18.6, 3.0, -4.5, -4, 1.0, 2], [-6, 1.7, -17.4, -6, 1.3, 0]],
});

/* ---------------------------------------------------------------- THE NURSERY */
// a grow table: waist high (cover when you crouch, shoot over it standing), trays of clones on top
function hbx2Table(x, z, w) {
  blk(x, z, w, 1.3, 0.98, 'metal', { walk: true, noDraw: true });
  B('hbx2Frame', w, 0.08, 1.3, x, 0.94, z, 0, 0, 0, false);
  B('hbx2Soil', w - 0.1, 0.05, 1.2, x, 1.0, z, 0, 0, 0, false);
  B('dark', w - 0.2, 0.6, 1.1, x, 0.5, z, 0, 0, 0, false);                 // the reservoir under it (no gap to shoot through)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B('hbx2Frame', 0.06, 0.94, 0.06, x + sx * (w / 2 - 0.05), 0.47, z + sz * 0.6, 0, 0, 0, false);
  for (let px = x - w / 2 + 0.35; px < x + w / 2 - 0.2; px += 0.55) for (const pz of [-0.32, 0.32]) {
    const k = Math.abs(Math.sin(px * 3.1 + pz * 7 + z));
    B(k > 0.5 ? 'hbxPlant' : 'hbxPlant2', 0.2, 0.18 + k * 0.2, 0.2, px, 1.1 + k * 0.1, z + pz, 0, k * 3, 0, false);
  }
}
function buildNursery() {
  buildMap2Materials(); isleMaterials(); hbxMats(); hbx2Mats();
  floorQuad(0, 0, 56, 56, 0, 'ground', 8);
  floorQuad(0, 0, 40, 40, 0.004, 'concrete', 8);
  for (const x of [-8.3, 8.3]) floorQuad(x, 0, 1.6, 40, 0.008, 'hbxGravel', 2);
  // the greenhouse: a low block wall, glass to 3.6 m (stops bullets, see-through), a ridge of white frames over it
  for (const s of [-1, 1]) {
    blk(0, s * HBX_R, 41, 0.4, 0.9, 'concrete', { walk: false }); blk(s * HBX_R, 0, 0.4, 41, 0.9, 'concrete', { walk: false });
    blk(0, s * HBX_R, 41, 0.3, 2.7, 'concrete', { y: 0.9, walk: false, noDraw: true }); blk(s * HBX_R, 0, 0.3, 41, 2.7, 'concrete', { y: 0.9, walk: false, noDraw: true });
    B('hbx2Pane', 40.4, 2.7, 0.04, 0, 2.25, s * HBX_R, 0, 0, 0, false); B('hbx2Pane', 0.04, 2.7, 40.4, s * HBX_R, 2.25, 0, 0, 0, 0, false);
    for (let t = -20; t <= 20; t += 2.5) { B('hbx2Frame', 0.08, 2.8, 0.1, t, 2.3, s * HBX_R, 0, 0, 0, false); B('hbx2Frame', 0.1, 2.8, 0.08, s * HBX_R, 2.3, t, 0, 0, 0, false); }
    B('hbx2Frame', 40.4, 0.1, 0.12, 0, 3.65, s * HBX_R, 0, 0, 0, false); B('hbx2Frame', 0.12, 0.1, 40.4, s * HBX_R, 3.65, 0, 0, 0, 0, false);
  }
  for (let x = -20; x <= 20; x += 2.5) for (const s of [-1, 1]) B('hbx2Frame', 0.08, 0.08, 20.6, x, 3.65 + 1.1, s * 9.9, s * -0.107, 0, 0, false);   // roof frames (looks only)
  B('hbx2Frame', 40.4, 0.14, 0.14, 0, 4.8, 0, 0, 0, 0, false);
  // ---- THE ROWS: grow tables east-west at z +-4.6, +-9, +-13.2 (west half x -16..-9.1, -7.5..-1.8; east mirrored),
  //      a 1.6 m gravel crossing at x +-8.3, the middle walk at x 0 (3.6 m)
  symZ((s, Z) => {
    for (const z of [4.6, 9, 13.2]) for (const sx of [-1, 1]) { hbx2Table(sx * 12.55, Z(z), 6.9); hbx2Table(sx * 4.65, Z(z), 5.7); }
    // tall shelves (full cover) standing in the aisles, staggered
    for (const [x, z] of [[-12.5, 6.8], [5, 6.8], [-5, 11.1], [12.5, 11.1]]) {
      const X = s > 0 ? x : -x;
      blk(X, Z(z), 1.8, 0.55, 2.3, 'metal', { walk: false, noDraw: true });
      for (const y of [0.1, 0.8, 1.5, 2.2]) B('hbx2Frame', 1.8, 0.05, 0.55, X, y, Z(z), 0, 0, 0, false);
      for (const sx of [-0.87, 0.87]) B('hbx2Frame', 0.05, 2.3, 0.55, X + sx, 1.15, Z(z), 0, 0, 0, false);
      for (const y of [0.13, 0.83, 1.53]) for (let i = 0; i < 3; i++) hbxPlant(X - 0.55 + i * 0.55, Z(z), y, 0.6);
      B('dark', 1.7, 2.2, 0.04, X, 1.15, Z(z), 0, 0, 0, false);              // a back board, no shooting through
    }
    // the spawn end: soil bags, a cart, a hose reel
    crate(s > 0 ? -4 : 4, Z(16.4), 1.0); blk(s > 0 ? 4.5 : -4.5, Z(16.6), 2.2, 1.0, 0.75, 'cloth1', { walk: true });
    blk(s > 0 ? -13 : 13, Z(16.8), 2.6, 1.2, 1.0, 'metal', { walk: true });
    CYL('paintGreen', 0.5, 0.5, 0.35, 12, s > 0 ? 16.5 : -16.5, 0.6, Z(17), 0, 0, Math.PI / 2, false);
    // grow strips over the rows
    for (const z of [4.6, 9, 13.2]) { B(z === 9 ? 'hbx2Purple' : 'hbx2Strip', 33, 0.05, 0.12, 0, 3.1, Z(z), 0, 0, 0, false); }
    hbx2Sign('hbx2NurSign', 0, 2.2, Z(19.95), s > 0 ? Math.PI : 0);
  });
  // ---- MID (z -2.6..2.6): the water tank in the middle (full cover, round), pallets of trays to each side, potting benches at the ends
  CYL('paintWhite', 1.3, 1.3, 2.4, 18, 0, 1.2, 0, 0, 0, 0, false); CYL('dark', 1.32, 1.32, 0.1, 18, 0, 2.0, 0, 0, 0, 0, false); PZ(0, 0, 0, 2.3, 2.4, 2.3);
  for (const s of [-1, 1]) {
    pallet(s * 5, s * -0.8, 0, 3, true); blk(s * 5, s * -0.8, 1.2, 1.0, 0.45, 'wood', { walk: true, noDraw: true });
    blk(s * 11.2, s * 0.9, 2.4, 0.9, 1.0, 'wood', { walk: true }); for (let i = 0; i < 4; i++) hbxPlant(s * 11.2 - 0.9 + i * 0.6, s * 0.9, 1.0, 0.6);
    blk(s * 17.4, s * -0.6, 1.0, 2.6, 2.0, 'metal', { walk: false });   // the fertiliser lockers
  }
  lampLight(0, 3, 6.8, 0xffffff, 0.3, 10); lampLight(0, 3, -6.8, 0xffffff, 0.3, 10);
  // outside: fields and the farmhouse (looks only)
  for (let i = 0; i < 6; i++) { blk(-26 + i * 10, 30, 7, 6, 5 + (i % 2) * 2, 'plasterOchre', { noCol: true, noRay: true }); blk(-22 + i * 9, -30, 6, 6, 4 + (i % 3), 'brick', { noCol: true, noRay: true }); }
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const z = -18 + i * 4; CYL('hbxPlant2', 0.1, 1.4, 4, 7, s * (25 + (i % 3)), 2.4, z, 0, 0, 0, false); }
}
defineMap({
  id: 'nursery', size: 'flash', hidden: true, hbOnly: true, indoor: true, name: 'THE NURSERY', place: 'A greenhouse, noon', desc: 'HOT BOX: rows of waist-high grow tables, tall shelves in the aisles and a water tank in the middle of a glass greenhouse.',
  play: [-19.6, 19.6, -19.6, 19.6], arena: 24, build: buildNursery,
  env: { top: 0x3a78d8, horizon: 0xcfe6f0, fog: 0.008, sun: [-18, 60, 12], sunCol: 0xfff2d8, sunI: 1.25, skySun: 0xfff0c0, hemiSky: 0xb8d8f0, hemiGround: 0x5a6a48, exposure: 1.05 },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 18 }, { x: 0, z: -18 }],
    hp: [{ x: 0, z: 2.0 }, { x: -8.3, z: 6.8 }, { x: 8.3, z: -6.8 }, { x: -14.5, z: 0 }, { x: 14.5, z: 0 }],
    flags: [{ x: 0, z: 18.4 }, { x: 0, z: -18.4 }],
    sites: [{ x: -8.3, z: 1.6 }, { x: 8.3, z: -1.6 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 8, r: 8, y: 2 },
  navPts: [{ x: 0, z: 2 }, { x: 0, z: 17 }, { x: 0, z: -17 }, { x: -8.3, z: 11 }, { x: 8.3, z: -11 }, { x: -12.5, z: 9 + 2.2 }, { x: 12.5, z: -6.8 + 2 }, { x: -18.4, z: 4 }, { x: 18.4, z: -4 }, { x: 5, z: 2.2 }],
  views: [[0, 1.75, 17.4, 0, 1.2, 4], [-18.6, 3.4, -18.6, 0, 0.6, 0], [18.6, 2.8, 2.2, -4, 1.0, 0], [-8.3, 1.7, -17.4, -8.3, 1.2, 0]],
});

/* ---------------------------------------------------------------- THE LOCK-UP */
// a block of storage units from x0..x1, z0..z1 (3 m high, flat roof), roll-up doors on the faces given (+x / -x)
function hbx2Units(x0, x1, z0, z1, doors, col) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, H = 3.0;
  blk(cx, cz, w, d, H, 'plasterWhite' in MAT ? 'plasterWhite' : 'concrete', { walk: false });
  B('metal', w + 0.3, 0.16, d + 0.3, cx, H + 0.08, cz, 0, 0, 0, false);
  B('paintOrange' in MAT && col === 'o' ? 'paintOrange' : 'paintBlue', w + 0.04, 0.3, d + 0.04, cx, H - 0.25, cz, 0, 0, 0, false);   // the colour band
  const n = Math.max(1, Math.floor(d / 2.6));
  for (const face of doors) for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * d / n, x = face > 0 ? x1 + 0.02 : x0 - 0.02;
    batchAdd(col === 'o' ? 'hbx2RollO' : col === 'g' ? 'hbx2RollG' : 'hbx2Roll', new THREE.PlaneGeometry(d / n - 0.4, 2.3), mat4(x, 1.15, z, 0, face * Math.PI / 2, 0), false);
    B('dark', 0.06, 0.1, d / n - 0.3, x + face * 0.03, 2.35, z, 0, 0, 0, false);
    B('metal', 0.05, 0.14, 0.1, x + face * 0.03, 0.25, z + (d / n) * 0.3, 0, 0, 0, false);   // the padlock
  }
}
function buildLockUp() {
  buildMap2Materials(); isleMaterials(); hbxMats(); hbx2Mats();
  floorQuad(0, 0, 56, 56, 0, 'asphalt', 8);
  for (const x of [0, -9, 9, -18, 18]) floorQuad(x, 0, 0.14, 26, 0.008, 'paintYellow', 1);
  for (const s of [-1, 1]) { blk(0, s * HBX_R, 41, 0.5, 2.8, 'brick', { walk: false }); blk(s * HBX_R, 0, 0.5, 41, 2.8, 'brick', { walk: false }); }
  for (const s of [-1, 1]) for (let t = -19; t <= 19; t += 0.25) B('dark', 0.03, 0.5, 0.03, t, 3.05, s * HBX_R, 0, 0, 0, false);   // the fence spikes on the walls
  // ---- THE BLOCKS: units at x 2..7 and 11..16 each side, from z 3 to 13, cut by a 2 m alley at z 7..9.
  //      Corridors (4 m) at x 0, +-9, and +-18 along the walls.
  symZ((s, Z) => {
    for (const sx of [-1, 1]) {
      const cols = s * sx > 0 ? ['o', 'g'] : ['b', 'o'];
      for (const [za, zb] of [[3, 7], [9, 13]]) {
        hbx2Units(sx > 0 ? 2 : -7, sx > 0 ? 7 : -2, Math.min(Z(za), Z(zb)), Math.max(Z(za), Z(zb)), [-1, 1], cols[0]);
        hbx2Units(sx > 0 ? 11 : -16, sx > 0 ? 16 : -11, Math.min(Z(za), Z(zb)), Math.max(Z(za), Z(zb)), [-1, 1], cols[1]);
      }
    }
    // cover in the corridors, staggered: a hand truck, a moving-box pile, a car-trailer, a dumpster
    crate(s > 0 ? 0.9 : -0.9, Z(5), 1.0); crate(s > 0 ? -0.9 : 0.9, Z(11.5), 0.9); crate(s > 0 ? -0.9 : 0.9, Z(12.4), 0.7);
    blk(s > 0 ? -9.6 : 9.6, Z(4.8), 1.4, 2.0, 1.2, 'cloth1', { walk: true });                  // moving boxes under a tarp
    blk(s > 0 ? 9.6 : -9.6, Z(11), 1.6, 2.8, 1.1, 'metal', { walk: true });                    // a box trailer
    CYL('tire', 0.32, 0.32, 0.2, 10, s > 0 ? 8.7 : -8.7, 0.32, Z(11), 0, 0, Math.PI / 2, false);
    blk(s > 0 ? -18.2 : 18.2, Z(8), 1.6, 3.0, 1.5, 'paintGreen', { walk: true });              // dumpsters by the outer walls
    blk(s > 0 ? 18.2 : -18.2, Z(4.6), 1.2, 1.2, 1.1, 'wood', { walk: true });
    // the spawn yard: a van and some boxes
    blk(s > 0 ? -7 : 7, Z(16.6), 4.6, 2.0, 2.0, 'paintWhite', { walk: false });
    B('glassDark', 0.04, 0.7, 1.7, s > 0 ? -4.68 : 4.68, 1.5, Z(16.6), 0, 0, 0, false);
    for (const dx of [-1.5, 1.5]) CYL('tire', 0.36, 0.36, 2.06, 12, (s > 0 ? -7 : 7) + dx, 0.36, Z(16.6), Math.PI / 2, 0, 0, false);
    crate(s > 0 ? 8 : -8, Z(16.8), 1.0); barrelAt(s > 0 ? 14 : -14, Z(17.5), 'blue');
    // lamps on poles at the ends of the corridors
    for (const x of [0, -9, 9]) { blk(x + 1.7, Z(14.2), 0.14, 0.14, 4.2, 'metal', { noCol: true }); B('hbxBulb', 0.5, 0.12, 0.3, x + 1.4, 4.15, Z(14.2), 0, 0, 0, false); }
    lampLight(0, 3.8, Z(10), 0xffd090, 0.55, 11); lampLight(-9, 3.8, Z(6), 0xffd090, 0.45, 10); lampLight(9, 3.8, Z(6), 0xffd090, 0.45, 10);
    hbx2Sign('hbx2LockSign', 0, 2.2, Z(19.9), s > 0 ? Math.PI : 0, 4.2);
  });
  // ---- MID (z -3..3): the loading hall: a forklift with a pallet in the middle, crates and barriers along it
  blk(0, 0, 1.3, 2.4, 1.3, 'paintYellow', { walk: true });
  blk(0, 0.6, 1.1, 0.9, 1.0, 'dark', { y: 1.3, noCol: true });
  for (const sx of [-0.55, 0.55]) B('dark', 0.08, 2.0, 0.08, sx, 1.3, -1.25, 0, 0, 0, false);
  pallet(0, -1.9, 0, 1, true); crate(0, -1.9, 0.9, 0.15);
  for (const s of [-1, 1]) {
    jersey(s * 5.2, s * 1.2, true); jersey(s * 13.5, -s * 1.1, true);
    crate(s * 9, s * -0.4, 1.1); crate(s * 9, s * 0.7, 0.8);
    blk(s * 17.8, s * 0.6, 2.0, 2.2, 2.0, 'paintRed', { walk: false });   // the office booths at the ends
    B('glassDark', 0.04, 0.8, 1.4, s * (17.8 - 1.02), 1.4, s * 0.6, 0, 0, 0, false);
  }
  lampLight(0, 3.2, 0, 0xffe0b0, 0.6, 11);
  hbxSkyline(0, 0, 44, 11, 1.9);
}
defineMap({
  id: 'lockup', size: 'flash', hidden: true, hbOnly: true, name: 'THE LOCK-UP', place: 'A self-storage yard, dusk', desc: 'HOT BOX: blocks of roll-up storage units with long 4 m corridors between them, an alley through every block and a loading hall across the middle.',
  play: [-19.6, 19.6, -19.6, 19.6], arena: 24, build: buildLockUp,
  env: { top: 0x2a3060, horizon: 0xff8a6a, fog: 0.012, sun: [32, 12, 20], sunCol: 0xff9a68, sunI: 0.95, skySun: 0xff8050, hemiSky: 0x9a90c0, hemiGround: 0x3a3030, exposure: 1.25 },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 18 }, { x: 0, z: -18 }],
    hp: [{ x: 0, z: 2.4 }, { x: -9, z: 8 }, { x: 9, z: -8 }, { x: -15, z: 0 }, { x: 15, z: 0 }],
    flags: [{ x: 0, z: 18.4 }, { x: 0, z: -18.4 }],
    sites: [{ x: -9, z: 2 }, { x: 9, z: -2 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 8, r: 8, y: 2 },
  navPts: [{ x: 0, z: 2.4 }, { x: 0, z: 17 }, { x: 0, z: -17 }, { x: 0, z: 8 }, { x: -9, z: 8 }, { x: 4.5, z: 8 }, { x: -13.5, z: -8 }, { x: 18, z: 10 }, { x: -18.4, z: -4 }, { x: 9, z: -11 }],
  views: [[0, 1.7, 17.0, 0, 1.4, 4], [-18.6, 4.6, -18.6, 0, 0.6, 0], [18.4, 3.2, 1.6, -4, 1.0, 0], [-9, 1.7, -16.4, -9, 1.3, 0]],
});
window.HBX2_GET = () => ({ maps: ['dryroom', 'nursery', 'lockup'] });
