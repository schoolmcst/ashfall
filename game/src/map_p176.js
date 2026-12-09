/* ================================================================== 1.2.174 maps: THE LAUNDROMAT (3v3) and THE CAR WASH (6v6)
   THE LAUNDROMAT - 36 x 36 m, a corner laundromat at night-shift hours (late afternoon). Spawns on the street (south)
     and in the back alley (north).
     MID  - the WASH HALL: two back-to-back rows of washers down the middle, a wall of stacked dryers, folding
            tables; big front windows onto the street, a back door to the alley, a side door to the west passage
     EAST - THE BACK ROOM (office + change machine) with a door to the parking lot
     WEST - the side passage: dumpsters, crates, a fire escape landing
   THE CAR WASH - 56 x 56 m, a drive-through car wash at sunset. Spawns at the north and south entry lanes.
     MID  - THE TUNNEL: a long open-ended wash tunnel with brush rollers and a car stuck halfway
     EAST - the SELF-SERVE BAYS: four bays split by walls, cars and pressure-wash posts
     WEST - the SHOP: counter, shelves, a back office; vacuum stations outside on both lanes
   The car wash mirrors north / south. Every collider comes from fixed numbers so every machine builds the same map. */
function p176Mats() {
  if (MAT.p76Laun) return;
  MAT.p76Laun = neonMat('SPIN CYCLE', '#6ad8ff', 'coin laundry · open late', '#08121a', 1024, 256);
  MAT.p76Open = neonMat('OPEN', '#ff4a6a', '', '#140508', 512, 192);
  MAT.p76Wash = neonMat('SUDS CITY', '#5affc8', 'car wash · self serve · vacuums', '#061410', 1024, 256);
  MAT.p76Bay = neonMat('BAY', '#ffd23a', 'insert coins', '#14100a', 512, 192);
  MAT.p76Front = new THREE.MeshStandardMaterial({ color: C(0xe8eef2), roughness: 0.35, metalness: 0.2 });
  MAT.p76Door = new THREE.MeshStandardMaterial({ color: C(0x1a1e24), roughness: 0.2, metalness: 0.6 });
  MAT.p76Brush = new THREE.MeshStandardMaterial({ color: C(0x2a6ad8), roughness: 0.95 });
  MAT.p76Brush2 = new THREE.MeshStandardMaterial({ color: C(0xd83a8a), roughness: 0.95 });
  MAT.p76Foam = new THREE.MeshStandardMaterial({ color: C(0xf4f8ff), roughness: 0.9, transparent: true, opacity: 0.85 });
}
// one washing machine (front loader) at x,z facing dir (+1 = +z, -1 = -z); collider included
function p76Washer(x, z, face, stack) {
  const h = stack ? 1.9 : 1.0;
  B('p76Front', 0.78, h, 0.74, x, h / 2, z);
  const rows = stack ? [0.5, 1.4] : [0.5];
  for (const y of rows) {
    CYL('p76Door', 0.25, 0.25, 0.05, 18, x, y, z + face * 0.385, Math.PI / 2, 0, 0, false);
    B('dark', 0.6, 0.08, 0.02, x, y + 0.36, z + face * 0.375, 0, 0, 0, false);
  }
  PZ(x, 0, z, 0.8, h, 0.76);
}
/* ---------------------------------------------------------------- THE LAUNDROMAT */
function buildLaundromat() {
  buildMap2Materials(); isleMaterials(); p176Mats();
  floorQuad(0, 0, 44, 44, 0, 'concrete', 6);
  floorQuad(0, 11.5, 44, 11, 0.008, 'asphalt', 5);
  for (let x = -16; x <= 16; x += 4) floorQuad(x, 11.5, 1.6, 0.18, 0.012, 'paintWhite', 1);
  for (const s of [-1, 1]) { fence(-18, s * 18, 18, s * 18, 0, 3); fence(s * 18, -18, s * 18, 18, 0, 3); }
  const H = 3.4;
  // ---- the wash hall (x -10..6, z -5..5)
  floorQuad(-2, 0, 16, 10, 0.01, 'tileFloor', 6);
  wkX(5, -10, 6, H, 'plasterRose', [[-2, 1.8, 0, 2.4], [-6.5, 3.4, 0.9, 1.6], [2.6, 3.4, 0.9, 1.6]]);
  wkX(-5, -10, 6, H, 'plaster', [[3, 1.4, 0, 2.3]]);
  wkZ(-10, -5, 5, H, 'plasterRose', [[0.5, 1.4, 0, 2.3]]);
  wkZ(6, -5, 5, H, 'plaster', [[2.6, 1.3, 0, 2.3]]);
  blk(-2, 0, 16.6, 10.6, 0.25, 'dark', { y: H, noCol: true });
  for (let i = 0; i < 4; i++) { p76Washer(-7.6 + i * 1.6, -0.42, -1); p76Washer(-7.6 + i * 1.6, 0.42, 1); }
  for (let i = 0; i < 5; i++) p76Washer(-9.3 + i * 1.45 + 0.6, -4.3, 1, true);    // the dryer wall
  blk(3.2, -0.2, 1.2, 3.2, 0.9, 'wood', { walk: true });                            // folding table
  blk(-8.8, 3.6, 1.6, 0.5, 0.45, 'wood', { walk: true }); blk(-4.6, 3.9, 2.2, 0.5, 0.45, 'wood', { walk: true });   // benches by the window
  for (let i = 0; i < 3; i++) B('paintBlue', 0.5, 0.9 + i * 0.2, 0.4, 1 + i * 0.6, 0.45 + i * 0.1, 3.9, 0, 0, 0, false);   // laundry carts
  PZ(1.6, 0, 3.9, 1.8, 1.1, 0.5);
  for (const x of [-6, -1, 3]) lampLight(x, 3.1, 0, 0xdff2ff, 0.55, 9);
  // ---- THE BACK ROOM (x 6..11, z -5..5)
  wkZ(11, -5, 5, H, 'plaster', [[-2.2, 1.3, 0, 2.3]]);
  wkX(-5, 6, 11, H, 'plaster'); wkX(5, 6, 11, H, 'plasterRose', [[8.6, 1.6, 1.0, 1.2]]);
  blk(8.5, 0, 5.6, 10.6, 0.25, 'dark', { y: H, noCol: true });
  blk(8.5, 3.6, 2.4, 0.7, 0.8, 'wood', { walk: true });       // the office desk
  blk(10.3, -3.6, 0.6, 1.4, 1.9, 'metal', { walk: false });   // the change machine
  for (let i = 0; i < 3; i++) crate(7.2 + i * 1.15, -4.2, 0.95);
  lampLight(8.5, 3.1, 0, 0xffd29a, 0.45, 7);
  // ---- the street (south): parked cars, a bus stop, hydrant, the sign over the windows
  carWreck(-9, 10.5, true); carWreck(9.5, 13.8, true); carWreck(-1.5, 14.4, true);
  bench(5.5, 6.8, 0, true); trashBin(-13, 6.6); trashBin(12.5, 6.8, 0, 'paintBlue');
  blk(-15.5, 10, 0.4, 3.5, 1.1, 'concrete', { walk: false }); blk(15.5, 10, 0.4, 3.5, 1.1, 'concrete', { walk: false });
  batchAdd('p76Laun', new THREE.PlaneGeometry(7, 1.5), mat4(-2, 4.25, 5.36, 0, 0, 0), false);
  blk(-2, 5.15, 16.8, 0.3, 1.5, 'plasterRose', { y: H, noCol: true });
  batchAdd('p76Open', new THREE.PlaneGeometry(1.1, 0.42), mat4(1.6, 2.1, 5.27, 0, 0, 0), false);
  for (const x of [-16, 16]) lampPost(x, 7, 0, 5.5);
  // ---- the west passage (x -18..-10)
  dumpster(-14.5, -2, 0, false); dumpster(-14.5, 3.5, 0, false, 'paintBlue');
  crate(-11.2, -7.5, 1.1); crate(-11.2, -6.4, 1.1, 1.1, 1.0); barrelAt(-16.8, -9, 'blue');
  blk(-11.4, 3.5, 2.4, 1.6, 2.6, 'metal', { y: 0, walk: true });                 // the fire escape landing (climb from the dumpster)
  // ---- the back alley (north)
  dumpster(-4, -9.5, 0, true); dumpster(7, -8.8, 0, true, 'paintBlue');
  pallet(1.5, -11.5, 0, 3, true); crate(-8.5, -12.5, 1.2); crate(12.5, -12, 1.2); barrelAt(14.6, -9.5, 'red'); barrelAt(-15.6, -13.5, 'blue');
  blk(-1, -15.5, 6, 0.5, 1.3, 'brick', { walk: false }); blk(11, -15.5, 4, 0.5, 1.3, 'brick', { walk: false });
  lampLight(3, 3, -6, 0xffb060, 0.4, 9);
  // ---- the parking lot (east, x 11..18)
  carWreck(14.5, -2.5, false); crate(13, 3.2, 1.1); jersey(15.5, 4.8, true); trashBin(16.8, -7.5);
  for (let z = -4; z <= 4; z += 4) floorQuad(14.5, z + 2, 6, 0.15, 0.012, 'paintWhite', 1);
}
defineMap({
  id: 'laundromat', size: 'flash', name: 'THE LAUNDROMAT', place: 'A corner coin laundry, late afternoon', desc: 'Small and fast: rows of washers to fight over in the wash hall, a back room, the street out front and the back alley.',
  play: [-17.5, 17.5, -17.5, 17.5], arena: 22, build: buildLaundromat,
  env: { top: 0x4a6aa8, horizon: 0xf0b890, fog: 0.008, sun: [-30, 28, 30], sunCol: 0xffc890, sunI: 1.15, skySun: 0xffc080, hemiSky: 0xb0b8d0, hemiGround: 0x5a5048, exposure: 1.15 },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 15.5 }, { x: 0, z: -15.5 }],
    hp: [{ x: -3, z: 0 }, { x: 8.5, z: 0 }, { x: -14, z: 0.5 }, { x: 3, z: -11 }, { x: 14.5, z: 1.5 }],
    flags: [{ x: 0, z: 16 }, { x: 0, z: -16 }],
    sites: [{ x: -4, z: -2.6 }, { x: 14, z: -1 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: -2, z: 9, r: 9, y: 2.2 },
  navPts: [{ x: -3, z: 2.4 }, { x: 8.5, z: 1 }, { x: -14, z: 0.5 }, { x: 3, z: -11 }, { x: 14.5, z: 1.5 }, { x: 0, z: 9 }],
  views: [[0, 1.7, 12, -2, 1.4, 0], [-8, 1.7, 2.4, 4, 1.2, 2.4], [8.5, 1.7, 3, 8.5, 1.2, -3], [0, 1.7, -14, 0, 1.4, -5]],
});
/* ---------------------------------------------------------------- THE CAR WASH */
function p76Roller(x, z, mat) {   // a tall spinning brush (looks only; the post is the collider)
  CYL(mat, 0.55, 0.55, 2.6, 14, x, 1.5, z, 0, 0, 0, false); CYL('metal', 0.06, 0.06, 3.4, 6, x, 1.7, z, 0, 0, 0, false);
  PZ(x, 0, z, 0.9, 2.9, 0.9);
}
function buildCarWash() {
  buildMap2Materials(); isleMaterials(); p176Mats();
  floorQuad(0, 0, 66, 66, 0, 'concrete', 7);
  floorQuad(0, 0, 9, 58, 0.008, 'asphalt', 6);
  for (const s of [-1, 1]) { fence(-28, s * 28, 28, s * 28, 0, 3); fence(s * 28, -28, s * 28, 28, 0, 3); }
  // ---- MID: THE TUNNEL (x -4..4, z -12..12), open at both ends, windows along both sides
  const TH = 4.2;
  for (const s of [-1, 1]) wkZ(s * 4, -12, 12, TH, 'paintBlue', [[-7, 2.6, 1.0, 1.4], [0, 1.6, 0, 2.4], [7, 2.6, 1.0, 1.4]]);
  blk(0, 0, 8.6, 24.4, 0.3, 'metal', { y: TH, noCol: true });
  for (let z = -10; z <= 10; z += 5) B('metal', 7.6, 0.2, 0.2, 0, TH - 0.3, z, 0, 0, 0, false);
  p76Roller(-2.2, -6, 'p76Brush'); p76Roller(2.2, -6, 'p76Brush2'); p76Roller(-2.2, 6, 'p76Brush2'); p76Roller(2.2, 6, 'p76Brush');
  carWreck(0, 0, false, 'paintRed');
  for (let i = 0; i < 9; i++) B('p76Foam', 0.6 + (i % 3) * 0.2, 0.25, 0.5, -1.2 + (i % 3) * 1.2, 1.45 + (i % 2) * 0.1, -1.6 + Math.floor(i / 3) * 1.4, 0, i, 0, false);
  for (const z of [-9, 9]) lampLight(0, 3.8, z, 0x8ad8ff, 0.55, 10);
  batchAdd('p76Wash', new THREE.PlaneGeometry(6, 1.5), mat4(0, TH + 0.9, 12.25, 0, 0, 0), false);
  batchAdd('p76Wash', new THREE.PlaneGeometry(6, 1.5), mat4(0, TH + 0.9, -12.25, 0, Math.PI, 0), false);
  blk(0, 12.1, 8.6, 0.3, 1.6, 'paintWhite', { y: TH, noCol: true }); blk(0, -12.1, 8.6, 0.3, 1.6, 'paintWhite', { y: TH, noCol: true });
  // ---- EAST: the self-serve bays (x 11..22, z -10..10): four bays open to the west
  const BH = 3.4;
  for (const z of [-10, -5, 0, 5, 10]) wkX(z, 11, 22, BH, 'concrete', z === 0 ? [[19, 1.4, 0, 2.3]] : []);
  wkZ(22, -10, 10, BH, 'concrete', [[-7.5, 1.4, 0, 2.3], [7.5, 1.4, 0, 2.3]]);
  blk(16.5, 0, 11.4, 20.4, 0.3, 'metal', { y: BH, noCol: true });
  carWreck(16, -7.5, true, 'paintBlue'); carWreck(17, 2.5, true);
  for (const z of [-7.5, -2.5, 2.5, 7.5]) { blk(21.2, z, 0.5, 0.5, 1.5, 'paintYellow', { walk: false }); batchAdd('p76Bay', new THREE.PlaneGeometry(1.4, 0.55), mat4(21.73, 2.6, z, 0, -Math.PI / 2, 0), false); }
  crate(13, 7.5, 1.1); barrelAt(20, 8.2, 'blue'); barrelAt(19.4, -3.6, 'red');
  for (const z of [-7.5, 2.5]) lampLight(16.5, 3.1, z, 0xfff0c0, 0.45, 9);
  // ---- WEST: the shop (x -22..-12, z -6..6)
  const SH = 3.4;
  wkZ(-12, -6, 6, SH, 'brick', [[0, 1.8, 0, 2.4], [-3.6, 2.2, 1.0, 1.3], [3.6, 2.2, 1.0, 1.3]]);
  wkZ(-22, -6, 6, SH, 'brick', [[2.5, 1.4, 0, 2.3]]);
  for (const s of [-1, 1]) wkX(s * 6, -22, -12, SH, 'brick', [[-17, 1.5, 0, 2.3]]);
  wkX(1.5, -22, -17.5, SH, 'plaster', [[-19, 1.3, 0, 2.3]]);              // the back office wall
  blk(-17, 0, 10.6, 12.6, 0.3, 'dark', { y: SH, noCol: true });
  blk(-15, -2.2, 0.8, 4, 1.0, 'wood', { walk: true });                     // the counter
  for (const z of [-4.6, 4.6]) blk(-17, z, 4.5, 0.6, 1.9, 'metal', { walk: false });   // shelves
  blk(-20.2, 3.8, 1.6, 0.8, 0.8, 'wood', { walk: true });                    // the office desk
  lampLight(-17, 3.1, -1.5, 0xffd8a0, 0.5, 9); lampLight(-19.8, 3.1, 3.8, 0xffb070, 0.35, 6);
  batchAdd('p76Open', new THREE.PlaneGeometry(1.1, 0.42), mat4(-11.74, 2.6, -3.6, 0, Math.PI / 2, 0), false);
  // ---- north and south lanes: vacuum stations, pay kiosks, cones, cover
  symZ((s, Z) => {
    for (const x of [-9, -6.5]) { blk(x, Z(15), 0.5, 0.5, 2.2, 'paintYellow', { walk: false }); B('paintYellow', 1.2, 0.12, 0.12, x + 0.5, 2.1, Z(15), 0, 0, 0, false); }
    carWreck(-8, Z(19), false, s > 0 ? 'paintBlue' : 'paintWhite');
    blk(5.6, Z(15.5), 1.2, 1.2, 1.6, 'metal', { walk: false });               // the pay kiosk at the tunnel mouth
    jersey(0, Z(21), true); jersey(-15, Z(13), true); jersey(15, Z(13.5), true);
    crate(20.5, Z(16), 1.2); crate(21.7, Z(16.2), 1.0); pallet(-21, Z(17), 0, 2, false);
    dumpster(-24, Z(10), 0, false); barrelAt(24.5, Z(21), 'blue'); trashBin(-3.5, Z(24));
    blk(-13, Z(24.5), 6, 0.5, 1.2, 'brick', { walk: false }); blk(13, Z(24.5), 6, 0.5, 1.2, 'brick', { walk: false });
  });
  for (const [x, z] of [[-25, -25], [25, 25], [-25, 25], [25, -25], [-8, 0], [8, 0]]) lampPost(x, z, 0, 6);
}
defineMap({
  id: 'carwash', size: 'core', name: 'THE CAR WASH', place: 'A drive-through car wash, sunset', desc: 'A long wash tunnel through the middle with a car stuck in the brushes, self-serve bays on one side and the shop on the other.',
  play: [-27.5, 27.5, -27.5, 27.5], arena: 34, build: buildCarWash,
  env: { top: 0x3a4a8a, horizon: 0xff9a6a, fog: 0.007, sun: [40, 20, 10], sunCol: 0xffb07a, sunI: 1.1, skySun: 0xffa070, hemiSky: 0xc0a8b8, hemiGround: 0x5a4a40, exposure: 1.18 },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 25 }, { x: 0, z: -25 }],
    hp: [{ x: 0, z: 3 }, { x: 16.5, z: 0 }, { x: -17, z: 1 }, { x: -10, z: -15 }, { x: 10, z: 15 }],
    flags: [{ x: 0, z: 25.5 }, { x: 0, z: -25.5 }],
    sites: [{ x: -17, z: 2 }, { x: 15, z: 5 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 16, r: 12, y: 2.4 },
  navPts: [{ x: 0, z: 3 }, { x: 16.5, z: 0 }, { x: -17, z: 1 }, { x: -10, z: -15 }, { x: 10, z: 15 }, { x: 0, z: -20 }],
  views: [[0, 1.7, 20, 0, 1.4, 0], [8, 1.7, 0, 18, 1.4, 0], [-9, 1.7, 0, -18, 1.4, 0], [0, 1.7, -9, 0, 1.2, 4]],
});
