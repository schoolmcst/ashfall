/* ================================================================== SHARED PIECES of the quay, ship and airport maps
   Materials and lamps that MAUI WOWIE, BAYVIEW and STASH ISLAND still use. The zombies maps they came from (TERMINAL 9,
   THE MARY JANE, THE HIGH TIDE) are gone since LULLABY LANE; those three are campaign / LAST TOKE maps. */
function airpMaterials() {
  if (MAT.termFloor) return;
  const std = (set, o) => new THREE.MeshStandardMaterial(Object.assign({ map: set.map, bumpMap: set.bump, bumpScale: 0.01, roughness: 0.9, metalness: 0 }, o));
  const cv = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return c; };
  const r = makeRng(909);
  const tile = cv(256, (g, n) => { g.fillStyle = '#b8b6ae'; g.fillRect(0, 0, n, n); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 176 + r() * 18 | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } for (let q = 0; q < 26; q++) { g.fillStyle = `rgba(60,50,40,${0.05 + r() * 0.15})`; g.beginPath(); g.arc(r() * n, r() * n, 6 + r() * 30, 0, TAU); g.fill(); } });
  MAT.termFloor = new THREE.MeshStandardMaterial({ map: toTex(tile, true, 1), roughness: 0.35 });
  MAT.termWall = std(TEX.plaster, { color: C(0xd8d6ce), roughness: 0.8 });
  MAT.termDark = std(TEX.concrete, { color: C(0x3a3e44), roughness: 0.7 });
  MAT.carpetBlue = std(TEX.fabric, { color: C(0x2e3c5c), roughness: 1, bumpScale: 0.02 });
  MAT.planeWhite = new THREE.MeshStandardMaterial({ color: C(0xe8eaec), roughness: 0.35, metalness: 0.3 });
  MAT.planeStripe = new THREE.MeshStandardMaterial({ color: C(0x2a8a3a), roughness: 0.4, metalness: 0.3 });
  MAT.planeGrey = new THREE.MeshStandardMaterial({ color: C(0x8a9096), roughness: 0.5, metalness: 0.6 });
  MAT.belt = new THREE.MeshStandardMaterial({ color: C(0x1a1a1c), roughness: 0.9 });
  MAT.blueLight = new THREE.MeshStandardMaterial({ color: C(0x000820), emissive: C(0x3a7aff), emissiveIntensity: 2.4 });
  MAT.redLight2 = new THREE.MeshStandardMaterial({ color: C(0x200000), emissive: C(0xff2a1a), emissiveIntensity: 2.4 });
  MAT.floodLight = new THREE.MeshStandardMaterial({ color: C(0x222018), emissive: C(0xfff0c0), emissiveIntensity: 2.2 });
  const board = cv(512, (g, n) => {
    g.fillStyle = '#0a0c10'; g.fillRect(0, 0, n, n); g.font = 'bold 30px monospace'; g.fillStyle = '#ffd24a'; g.fillText('DEPARTURES', 20, 50);
    const rows = [['909', 'EVERYWHERE', 'BOARDING'], ['412', 'CHICAGO', 'CANCELLED'], ['118', 'DENVER', 'CANCELLED'], ['733', 'MIAMI', 'CANCELLED'], ['260', 'SEATTLE', 'CANCELLED'], ['051', 'BOSTON', 'CANCELLED'], ['666', 'ROME', 'CANCELLED']];
    g.font = 'bold 24px monospace'; rows.forEach((rw, i) => { g.fillStyle = i ? '#c8c8c8' : '#7aff7a'; g.fillText(rw[0], 20, 110 + i * 52); g.fillText(rw[1], 110, 110 + i * 52); g.fillStyle = i ? '#ff5a4a' : '#7aff7a'; g.fillText(rw[2], 330, 110 + i * 52); });
  });
  MAT.depBoard = new THREE.MeshStandardMaterial({ map: toTex(board, true, 1), emissive: C(0xffffff), emissiveMap: toTex(board, true, 1), emissiveIntensity: 0.6 });
  const sign = (txt, col, sub) => { const c = cv(256, (g) => { g.fillStyle = '#101418'; g.fillRect(0, 0, 256, 256); g.fillStyle = col; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText(txt, 128, 120); if (sub) { g.font = '18px sans-serif'; g.fillStyle = '#ccc'; g.fillText(sub, 128, 160); } }); const t = toTex(c, true, 1); return new THREE.MeshStandardMaterial({ map: t, emissive: C(0xffffff), emissiveMap: t, emissiveIntensity: 0.5 }); };
  MAT.signDuty = sign('DUTY FREE', '#ffd24a', 'tax free · open 24h'); MAT.signCustoms = sign('CUSTOMS', '#ff7a5a', 'nothing to declare?'); MAT.signGate = sign('GATE 9', '#7adf6a', 'flight 909'); MAT.signBaggage = sign('BAGGAGE', '#5ab4ff', 'reclaim · carousel 9');
  const fuse = cv(512, (g, n) => { g.fillStyle = '#e8eaec'; g.fillRect(0, 0, n, n); g.fillStyle = '#2a8a3a'; g.fillRect(0, 300, n, 40); g.fillStyle = '#1a1a1a'; g.font = 'bold 72px sans-serif'; g.fillText('LAZARUS AIR CARGO', 20, 240); g.font = 'bold 48px sans-serif'; g.fillText('909', 420, 420); });
  MAT.planeLogo = new THREE.MeshStandardMaterial({ map: toTex(fuse, true, 1), roughness: 0.35, metalness: 0.3 });
  TILES.termFloor = 4; TILES.termWall = 3; TILES.termDark = 3; TILES.carpetBlue = 3;
}
const SHIP = { flick: [] };
function shipMaterials() {
  SHIP.flick.length = 0;
  if (MAT.shipHull) return;
  const std = (set, o) => new THREE.MeshStandardMaterial(Object.assign({ map: set.map, bumpMap: set.bump, bumpScale: 0.015, roughness: 0.8, metalness: 0.3 }, o));
  MAT.shipHull = std(TEX.paintm || TEX.metal, { color: C(0x5a1a16), roughness: 0.7 });
  MAT.shipDeck = std(TEX.paintm || TEX.concrete, { color: C(0x4a5a4e), roughness: 0.85, metalness: 0.2 });
  MAT.shipWhite = std(TEX.paintm || TEX.concrete, { color: C(0xe6e4dc), roughness: 0.75, metalness: 0.1 });
  MAT.shipRust = std(TEX.metal, { color: C(0x8a4a26), roughness: 0.9 });
  MAT.shipYellow = std(TEX.paintm || TEX.metal, { color: C(0xe0b020), roughness: 0.6 });
  MAT.shipBlue = std(TEX.paintm || TEX.metal, { color: C(0x2a4a7a), roughness: 0.6 });
  MAT.shipSea = new THREE.MeshStandardMaterial({ color: C(0x0a1a2a), roughness: 0.05, metalness: 0.4 });
  MAT.shipGlass = new THREE.MeshStandardMaterial({ color: C(0x1a2a30), emissive: C(0xffd890), emissiveIntensity: 0.25, roughness: 0.1 });
  MAT.shipLamp = new THREE.MeshStandardMaterial({ color: C(0x302a10), emissive: C(0xfff0c0), emissiveIntensity: 0.2 });
  MAT.shipName = neonMat('MARY JANE', '#f0f0f0', 'PORT OF NOWHERE', '#3a0e0c', 1024, 256);
  MAT.shipSignMess = neonMat('CREW MESS', '#ffe0a0', 'no smoking · ha', '#1a2a3a', 512, 160);
  MAT.shipSignEng = neonMat('ENGINE ROOM', '#ffd040', 'authorised crew only', '#2a2a2a', 512, 160);
  MAT.shipSignGrow = neonMat('HOLD 3', '#c070ff', 'keep sealed · live cargo', '#1a1020', 512, 160);
  MAT.shipSignFwd = neonMat('FORECASTLE', '#ffffff', 'mind the chain', '#2a3a4a', 512, 160);
  TILES.shipDeck = 4; TILES.shipHull = 3; TILES.shipWhite = 3;
}
function shipLamp(x, z, h = 3.2, col = 0xfff0d0, i = 1.0, dist = 13, flick = true) {
  CYL('steel', 0.06, 0.08, h, 6, x, h / 2, z); B('shipLamp', 0.4, 0.2, 0.4, x, h + 0.05, z, 0, 0, 0, false); PZ(x, 0, z, 0.25, h, 0.25);
  const l = lampLight(x, h - 0.2, z, col, i, dist); if (flick) SHIP.flick.push({ l, i, t: rnd(0, 3), on: true }); return l;
}
function shipCeil(x, z, h, col = 0xfff0d0, i = 0.9, dist = 11, flick = true) { B('shipLamp', 1.2, 0.06, 0.3, x, h - 0.05, z, 0, 0, 0, false); const l = lampLight(x, h - 0.3, z, col, i, dist); if (flick) SHIP.flick.push({ l, i, t: rnd(0, 3), on: true }); return l; }
function shipBollard(x, z) { for (const d of [-0.35, 0.35]) CYL('dark', 0.18, 0.2, 0.6, 10, x + d, 0.3, z); B('dark', 1.1, 0.12, 0.45, x, 0.06, z, 0, 0, 0, false); PZ(x, 0, z, 1.1, 0.6, 0.45); }
function tideMaterials() {
  if (MAT.tideHull) return;
  const std = (set, o) => new THREE.MeshStandardMaterial(Object.assign({ map: set.map, bumpMap: set.bump, bumpScale: 0.015, roughness: 0.8, metalness: 0.2 }, o));
  MAT.tideHull = std(TEX.paintm || TEX.metal, { color: C(0xeceae4), roughness: 0.55, metalness: 0.25 });
  MAT.tideStripe = std(TEX.paintm || TEX.metal, { color: C(0x1a3a8a), roughness: 0.5 });
  MAT.tideTeak = std(TEX.planks || TEX.wood, { color: C(0xb88a5a), roughness: 0.7, metalness: 0.0 });
  MAT.tideCarpet = std(TEX.fabric || TEX.concrete, { color: C(0x6a1430), roughness: 0.95, metalness: 0.0 });
  MAT.tideFelt = std(TEX.fabric || TEX.concrete, { color: C(0x1a6a3a), roughness: 0.95, metalness: 0.0 });
  MAT.tideVelvet = std(TEX.fabric || TEX.concrete, { color: C(0x8a1a2a), roughness: 0.9, metalness: 0.0 });
  MAT.tidePurple = std(TEX.paintm || TEX.metal, { color: C(0x4a2a7a), roughness: 0.5 });
  MAT.tidePink = std(TEX.paintm || TEX.metal, { color: C(0xe04a9a), roughness: 0.5 });
  MAT.tideTile = std(TEX.tile || TEX.concrete, { color: C(0x8ad8e8), roughness: 0.3, metalness: 0.1 });
  MAT.tideWater = new THREE.MeshStandardMaterial({ color: C(0x1a8ab8), emissive: C(0x0a6aa8), emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.88 });
  MAT.tideBulb = new THREE.MeshStandardMaterial({ color: C(0x302a10), emissive: C(0xffd8a0), emissiveIntensity: 1.6 });
  MAT.tideCabin = new THREE.MeshStandardMaterial({ color: C(0x1a2a30), emissive: C(0xffc880), emissiveIntensity: 0.6, roughness: 0.1 });
  MAT.tideMirror = new THREE.MeshStandardMaterial({ color: C(0xe0e0f0), roughness: 0.15, metalness: 1.0, emissive: C(0x30304a), emissiveIntensity: 0.4 });
  MAT.tideName = neonMat('HIGH TIDE', '#ff6ad0', '420 PARTY CRUISES', '#0a0a1a', 1024, 256);
  MAT.tideSignLido = neonMat('LIDO DECK', '#5ae8ff', 'pool · hot tub · pool bar', '#081420', 512, 160);
  MAT.tideSignAtrium = neonMat('GRAND ATRIUM', '#ffe0a0', 'reception · guest services', '#1a1410', 512, 160);
  MAT.tideSignBuffet = neonMat('MUNCHIES BUFFET', '#ffb03a', 'all you can eat · 24 hrs', '#1a0f08', 512, 160);
  MAT.tideSignCasino = neonMat('HIGH ROLLERS', '#ff4a6a', 'casino · cards · slots', '#1a060a', 512, 160);
  MAT.tideSignClub = neonMat('CLUB 420', '#c070ff', 'dance till you drop', '#100818', 512, 160);
  MAT.tideSignTheatre = neonMat('KUSH THEATRE', '#ffd890', 'tonight: the cloud nine revue', '#1a1008', 512, 160);
  MAT.tideSignVip = neonMat('VIP LOUNGE', '#5dff7a', 'members only', '#081a0c', 512, 160);
  MAT.tideSignTiki = neonMat('TIKI BAR', '#ff8a3a', 'mai tais · munchies', '#1a0c06', 512, 128);
  for (const [k, c] of [['tideDanceA', 0xff3ab0], ['tideDanceB', 0x3ab8ff], ['tideDanceC', 0x7aff3a], ['tideDanceD', 0xffc83a]])
    MAT[k] = new THREE.MeshStandardMaterial({ color: C(0x101010), emissive: C(c), emissiveIntensity: 0.25, roughness: 0.3 });
  TILES.tideHull = 3; TILES.tideTeak = 3; TILES.tideCarpet = 3; TILES.tideTile = 2;
}
