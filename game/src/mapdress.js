/* ================================================================== mapdress: the full prop pass on every rotation map (1.2.168)
   Runs at the end of each multiplayer map's build, before the batches are merged and the nav grid is built:
   1. WALL CLUTTER - every tall wall face (inside and out, every floor) gets themed props at its foot: a slot every
      ~2.7 m from the face's middle out (so mirrored maps get mirrored slots), a hash of |x|,|z| picks if and what.
      A piece only goes where a solid wall stands behind it (doors + 0.6 m either side stay open), its floor exists,
      nothing is there and 2 m in front of it is free (lanes stay wide), away from spawns / objectives / stairs.
   2. WALL DETAIL - posters, graffiti, grime at the foot of walls, drainpipes, wall AC units, meters, wall lamps.
   3. ROOFS - AC units, vent stacks, dishes, water tanks, skylights on flat roofs.
   4. GROUND - puddles (wet maps), oil stains, litter, leaves, manholes, cracks; nothing that collides.
   5. ROOMS - building() rooms on maps that never furnished them get furniture (furnish.js).
   Deterministic: no Math.random, so every machine builds the same map. MPD_STAT[id] counts what went in. */
const MPD_STAT = {};
let MPD_RNG = 1;
const mpdR = () => { MPD_RNG = (MPD_RNG * 1103515245 + 12345) >>> 0; return (MPD_RNG >>> 8) / 16777216; };
const mpdH = (x, z, c) => furnHash(Math.abs(x), Math.abs(z), c);

// ---------------------------------------------------------------- materials (canvas art, made once)
function mpdCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function mpdLeaf(g, x, y, s, col) {   // a seven-finger leaf
  g.save(); g.translate(x, y); g.fillStyle = col;
  for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * 0.42); const L = s * (1 - Math.abs(i) * 0.17); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.16, -L * 0.5, 0, -L); g.quadraticCurveTo(-L * 0.16, -L * 0.5, 0, 0); g.fill(); g.restore(); }
  g.fillRect(-s * 0.03, 0, s * 0.06, s * 0.35); g.restore();
}
const MPD_POSTERS = [
  ['DARKZONE', 'SEASON 3 · HIGH TIMES', '#14261a', '#7dff9a'], ['KUSH CLUB', 'MEMBERS ONLY · LATE', '#2a1236', '#e7a6ff'],
  ['LAST TOKE', 'TOUR · 16 IN 1 OUT', '#3a1a0c', '#ffb050'], ['STASH HOUSE', 'RADIO 4:20 FM', '#0e1d33', '#7fd4ff'],
  ['GROW YOUR', 'OWN · SEEDS INSIDE', '#203010', '#c8ff6a'], ['MISSING', 'MY LIGHTER · REWARD', '#e8e2d0', '#202020'],
  ['THE GREEN LINE', 'NIGHT BUS · ALL STOPS', '#0f2b22', '#5fe0a8'], ['SALE', 'EVERYTHING MUST GO', '#d8c23a', '#1a1a1a'],
];
function mpdMats() {
  if (MAT.mpdPoster) return;
  try { buildPropMaterials(); } catch (e) {} try { buildMap2Materials(); } catch (e) {}
  MAT.mpdPoster = new THREE.MeshStandardMaterial({ roughness: 0.85, map: mpdCanvas(1024, 512, (g, W, H) => {
    MPD_POSTERS.forEach(([t, s, bg, fg], i) => {
      const x = (i % 4) * 256, y = ((i / 4) | 0) * 256 * 1, w = 256, h = 256; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, bg); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      mpdLeaf(g, x + w / 2, y + h * 0.62, 70, fg + '55'); mpdLeaf(g, x + w / 2, y + h * 0.6, 54, fg);
      g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 34px Impact, Arial Black, sans-serif'; g.fillText(t, x + w / 2, y + 44, w - 16);
      g.font = '700 15px Arial, sans-serif'; g.fillText(s, x + w / 2, y + h - 22, w - 16);
      g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, w - 16, h - 16);
      g.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 14; k++) g.fillRect(x + (k * 37) % w, y + (k * 53) % h, 30, 2);   // creases
      g.restore();
    });
  }) });
  MAT.mpdGraf = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: mpdCanvas(1024, 512, (g) => {
    const tags = [['BLAZE', '#7dff9a', '#0b3d1b'], ['420', '#ff5fa8', '#3a0a22'], ['DZ CREW', '#ffd24a', '#4a3000'], ['STAY HIGH', '#6ad0ff', '#06304a'], ['NUGZ', '#ff8a3a', '#401800'], ['KUSH', '#c38aff', '#2a0b4a'], ['SMOKE', '#e8e8e8', '#202020'], ['GREEN', '#8aff4a', '#183a00']];
    tags.forEach(([t, c, o], i) => {
      const x = (i % 4) * 256 + 128, y = ((i / 4) | 0) * 256 + 140; g.save(); g.translate(x, y); g.rotate(((i * 37) % 9 - 4) * 0.03);
      g.font = 'italic 900 ' + (t.length > 5 ? 54 : 80) + 'px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
      g.lineWidth = 16; g.strokeStyle = o; g.strokeText(t, 0, 0); g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeText(t, 0, 0); g.fillStyle = c; g.fillText(t, 0, 0);
      g.fillStyle = c; for (let k = 0; k < 5; k++) g.fillRect(-90 + k * 41, 10, 3, 18 + (k * 13) % 30);   // drips
      if (i % 3 === 0) mpdLeaf(g, 95, -40, 34, c);
      g.restore();
    });
  }) });
  MAT.mpdGraf.alphaTest = 0.08;
  // grime is an alpha map (green channel = opacity): grey on black, no canvas alpha
  MAT.mpdGrime = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, alphaMap: mpdCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    // left half: a streak rising from the bottom (soft sides, ragged top); right half: a round stain
    for (let k = 0; k < 14; k++) { const cx = 10 + k * 8 + ((k * 29) % 7), r = 10 + (k * 17) % 14, top = 70 + ((k * 53) % 90), e = Math.min(1, cx / 30, (128 - cx) / 30);
      const a = g.createLinearGradient(0, H, 0, top); a.addColorStop(0, 'rgba(255,255,255,' + (0.34 * e).toFixed(3) + ')'); a.addColorStop(0.6, 'rgba(255,255,255,' + (0.12 * e).toFixed(3) + ')'); a.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = a; g.beginPath(); g.ellipse(cx, H, r, H - top, 0, Math.PI, 0); g.fill(); g.globalCompositeOperation = 'source-over'; }
    for (let k = 0; k < 40; k++) { const cx = 136 + ((k * 53) % 112), cy = 16 + ((k * 71) % 224), d = Math.hypot(cx - 192, cy - 128) / 64; if (d > 1) continue; const r = 6 + (k * 7) % 18, v = Math.round(90 * (1 - d));
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',1)'); rg.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; }
  }) });
  MAT.mpdGrime.alphaMap.encoding = THREE.LinearEncoding;
  MAT.mpdBag = new THREE.MeshStandardMaterial({ color: C(0x16181a), roughness: 0.35, metalness: 0.1, flatShading: true });
  MAT.mpdCard = new THREE.MeshStandardMaterial({ color: C(0xa47c4e), roughness: 0.95, map: TEX.fabric && TEX.fabric.map });
  MAT.mpdSand = new THREE.MeshStandardMaterial({ color: C(0x9c8a64), roughness: 1, map: TEX.fabric && TEX.fabric.map, flatShading: true });
  MAT.mpdLitter = new THREE.MeshStandardMaterial({ color: C(0xd8d2c0), roughness: 1, side: THREE.DoubleSide });
  MAT.mpdLeafG = new THREE.MeshStandardMaterial({ color: C(0x6a7a2a), roughness: 1, side: THREE.DoubleSide });
  MAT.mpdWeed = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.45, map: mpdCanvas(256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = '#3c5a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 20); g.stroke();
    for (let k = 0; k < 9; k++) { const y = 230 - k * 24, s = 30 + (8 - k) * 4.5, side = k % 2 ? 1 : -1;
      g.beginPath(); g.moveTo(128, y); g.lineTo(128 + side * s * 0.6, y - 10); g.stroke();
      mpdLeaf(g, 128 + side * s * 0.6, y - 8, s, k % 3 ? '#4f8a2e' : '#5f9a36'); }
    mpdLeaf(g, 128, 30, 34, '#6aa83c');
    for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#e8d27a' : '#c98a3a'; g.fillRect(118 + (k * 7) % 20, 26 + (k * 13) % 60, 3, 3); }   // little orange hairs on the top bud
  }) });
  try { addFresnelAll({ a: MAT.mpdBag }); } catch (e) {}
}
// a quad from the poster/graffiti atlas (cell i of 8) on a wall: centre x,y,z, facing yaw a
function mpdAtlas(key, i, x, y, z, a, w, h) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, u0 = (i % 4) / 4, v0 = 1 - (((i / 4) | 0) + 1) / 2;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v0 + uv.getY(k) / 2);
  batchAdd(key, g, mat4(x, y, z, 0, a, 0), false);
}
// grime: half 0 = a streak up from the bottom edge, 1 = a round stain (lying on the floor when flat)
function mpdGrime(half, x, y, z, a, w, h, flat) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setX(k, half * 0.5 + uv.getX(k) * 0.5);
  batchAdd('mpdGrime', g, flat ? mat4(x, y + 0.014, z, -Math.PI / 2, 0, a) : mat4(x, y, z, 0, a, 0), false);
}

// ---------------------------------------------------------------- new props (x, z, y, q like props2)
function mpdBags(x, z, y = 0, q = 0) {
  const p = P2(x, z, y, q);
  for (let i = 0; i < 4; i++) { const [px, pz] = p.at(-0.45 + i * 0.3 + mpdR() * 0.08, mpdR() * 0.2 - 0.05), s = 0.24 + mpdR() * 0.1;
    batchAdd('mpdBag', new THREE.IcosahedronGeometry(1, 1), mat4(px, y + s * 0.8 + (i === 2 ? 0.22 : 0), pz, mpdR(), mpdR() * 3, 0, s * 1.05, s * 0.85, s)); }
}
function mpdCardboard(x, z, y = 0, q = 0) {
  const p = P2(x, z, y, q);
  p.b('mpdCard', 0.6, 0.45, 0.5, -0.35, 0.225, 0); p.b('mpdCard', 0.55, 0.42, 0.45, 0.3, 0.21, 0.02); p.b('mpdCard', 0.5, 0.36, 0.42, -0.3, 0.63, 0.02);
  p.b('mpdCard', 0.62, 0.02, 0.5, 0.33, 0.43, 0.02, false);   // a flap
  p.col(1.25, 0.85, 0.52);
}
function mpdSandbags(x, z, y = 0, q = 0) {
  const p = P2(x, z, y, q);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r === 2 ? 1 : 0); i++) { const [px, pz] = p.at(-0.66 + i * 0.44 + (r % 2) * 0.22, 0);
    batchAdd('mpdSand', new THREE.SphereGeometry(1, 7, 4), mat4(px, y + 0.13 + r * 0.25, pz, 0, p.a, 0, 0.24, 0.13, 0.3)); }
  p.col(1.8, 0.78, 0.6);
}
function mpdGenerator(x, z, y = 0, q = 0) {
  const p = P2(x, z, y, q);
  p.b('paintYellow', 1.3, 0.75, 0.75, 0, 0.5, 0); p.b('dark', 1.4, 0.12, 0.85, 0, 0.06, 0); p.b('dark', 0.5, 0.35, 0.02, -0.3, 0.55, 0.38, false);
  p.b('steel', 0.3, 0.22, 0.02, 0.35, 0.62, 0.38, false); p.cyl('dark', 0.05, 0.05, 0.35, 6, 0.5, 1.05, -0.2, false); p.b('hazard', 0.3, 0.1, 0.02, 0.35, 0.3, 0.38, false);
  p.col(1.4, 0.9, 0.85);
}
function mpdWeedPots(x, z, y = 0, q = 0) {
  const p = P2(x, z, y, q);
  for (const dx of [-0.55, 0, 0.55]) { const [px, pz] = p.at(dx, 0), s = 0.8 + mpdR() * 0.35;
    CYL('dark', 0.2, 0.16, 0.34, 10, px, y + 0.17, pz); CYL('mud', 0.18, 0.18, 0.03, 10, px, y + 0.33, pz, 0, 0, 0, false);
    const h = 0.9 * s, a0 = mpdR() * 3;
    for (let k = 0; k < 3; k++) batchAdd('mpdWeed', new THREE.PlaneGeometry(0.75 * s, h), mat4(px, y + 0.33 + h / 2, pz, 0, a0 + k * Math.PI / 3, 0), false); }
  p.col(1.5, 1.0, 0.45, 0, 0, 0, { noRay: true });
}
function mpdBarrels(x, z, y = 0, q = 0, col = 'blue') {
  const p = P2(x, z, y, q); for (const [dx, dz] of [[-0.36, 0], [0.36, 0.04]]) { const [px, pz] = p.at(dx, dz); barrelAt(px, pz, col, y); }
}
// a cheap crate: a box and a darker frame (the map's HQ crate model is ~1.5k triangles)
function mpdCrate(x, z, s, y, a = 0) {
  B('wood', s - 0.04, s - 0.04, s - 0.04, x, y + s / 2, z, 0, a, 0);
  for (const dy of [0.03, s - 0.03]) for (const [dx, dz, w, d] of [[0, s / 2 - 0.03, s, 0.06], [0, -s / 2 + 0.03, s, 0.06], [s / 2 - 0.03, 0, 0.06, s], [-s / 2 + 0.03, 0, 0.06, s]]) B('bark', w, 0.06, d, x + dx, y + dy, z + dz, 0, 0, 0, false);
  B('bark', 0.06, s * 1.3, 0.02, x, y + s / 2, z + s / 2 - 0.005, 0, 0, 0.78, false);
  boxes.push(mkBox(x, z, s, s, s, { y, walk: s >= 0.9 })); rayAdd(new THREE.BoxGeometry(s, s, s), mat4(x, y + s / 2, z));
}
function mpdCrates(x, z, y = 0, q = 0) { const p = P2(x, z, y, q), [ax, az] = p.at(-0.5, 0), [bx, bz] = p.at(0.55, 0.05); mpdCrate(ax, az, 1.0, y); mpdCrate(bx, bz, 0.85, y); mpdCrate(ax, az, 0.8, y + 1.0); }
function mpdTires(x, z, y = 0, n = 4) { for (let i = 0; i < n; i++) batchAdd('rubber', new THREE.TorusGeometry(0.32, 0.12, 5, 10), mat4(x + (i % 2) * 0.04, y + 0.12 + i * 0.22, z - (i % 3) * 0.03, Math.PI / 2, 0, i * 0.7)); PZ(x, y, z, 0.9, n * 0.22 + 0.05, 0.9); }
function mpdWaterTank(x, z, y = 0) {
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) B('steel', 0.08, 1.0, 0.08, x + dx, y + 0.5, z + dz, 0, 0, 0, false);
  CYL('sheet', 0.95, 0.95, 1.5, 16, x, y + 1.75, z); CYL('sheet', 0.97, 0.6, 0.3, 16, x, y + 2.65, z, 0, 0, 0, false);
  CYL('dark', 0.05, 0.05, 1.0, 6, x + 0.9, y + 0.5, z, 0, 0, 0, false); PZ(x, y, z, 1.9, 2.8, 1.9);
}
function mpdWallAC(x, y, z, a) {   // a window/wall unit high on the outside of a wall (above heads: no collider)
  const c = Math.cos(a), s = Math.sin(a), o = (d) => [x + s * d, z + c * d];
  const [bx, bz] = o(0.3); B('paintWhite', 0.85, 0.55, 0.55, bx, y, bz, 0, a, 0); const [gx, gz] = o(0.58); B('dark', 0.7, 0.4, 0.02, gx, y, gz, 0, a, 0, false);
  const [kx, kz] = o(0.15); B('steel', 0.9, 0.05, 0.4, kx, y - 0.3, kz, 0, a, 0, false);
}
function mpdMeter(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); B('steel', 0.4, 0.5, 0.14, x + s * 0.08, y, z + c * 0.08, 0, a, 0, false); B('dark', 0.05, 1.2, 0.05, x + s * 0.06 + c * 0.15, y - 0.85, z + c * 0.06 - s * 0.15, 0, a, 0, false); }

// ---------------------------------------------------------------- themes: [width along the wall, depth, height, place(x, z, y, q)]
const MPD_DUMP = (col) => [2.0, 1.2, 1.35, (x, z, y, q) => dumpster(x, z, y, q % 2 === 0, col)];
const MPD_IT = {
  bins: [1.3, 0.62, 0.9, (x, z, y, q) => { const p = P2(x, z, y, q); for (const dx of [-0.33, 0.33]) { const [px, pz] = p.at(dx, 0); trashBin(px, pz, y, dx < 0 ? 'paintGreen' : 'dark'); } }],
  bags: [1.3, 0.75, 0.6, mpdBags], card: [1.3, 0.6, 0.9, mpdCardboard], sand: [1.85, 0.65, 0.8, mpdSandbags], gen: [1.45, 0.9, 1.0, mpdGenerator],
  weed: [1.6, 0.5, 1.2, mpdWeedPots], barrels: [1.4, 0.7, 0.95, (x, z, y, q) => mpdBarrels(x, z, y, q, 'blue')], barrelsY: [1.4, 0.7, 0.95, (x, z, y, q) => mpdBarrels(x, z, y, q, 'yellow')],
  crates: [2.0, 1.1, 1.85, mpdCrates], ac: [1.05, 1.05, 0.8, (x, z, y) => acUnit(x, z, y, 1)], tires: [1.0, 1.0, 0.95, (x, z, y) => mpdTires(x, z, y, 4)],
  gas: [0.85, 0.8, 1.3, (x, z, y) => gasBottles(x, z, y)], pal: [1.25, 1.25, 0.35, (x, z, y, q) => pallet(x, z, y, 2, q % 2 === 0)], palLoad: [1.25, 1.25, 1.3, (x, z, y) => palletLoad(x, z, y, 1.1, 'cloth1')],
  elec: [0.95, 0.45, 1.65, elecBox], fuse: [1.9, 0.55, 2.0, fuseCabinets], spool: [1.0, 1.0, 1.35, cableSpool], ibc: [1.25, 1.15, 1.25, ibcTote], drums: [2.45, 0.95, 2.0, drumRack],
  jerry: [0.95, 0.4, 0.5, jerrycans], tools: [0.95, 0.55, 1.1, toolChest], weld: [0.65, 0.5, 1.4, weldCart], news: [0.5, 0.45, 1.0, newsBox], vend: [1.95, 0.85, 1.95, vendingPair],
  bike: [2.0, 0.6, 0.85, bikeRack], plant: [2.05, 0.85, 1.0, planterBox], wood: [1.35, 1.25, 0.8, woodPile], wheel: [0.7, 1.4, 0.7, wheelbarrow], milk: [0.8, 0.8, 0.75, (x, z, y) => milkCans(x - 0.15, z - 0.15, y)],
  lob: [2.2, 0.9, 0.65, lobsterTraps], fish: [1.3, 0.9, 0.65, (x, z, y, q) => fishCrates(x, z, y, q)], sled: [1.6, 1.0, 1.0, sledLoad], fruit: [1.6, 0.6, 0.8, fruitCrates],
  pots: [1.1, 1.1, 0.7, (x, z, y) => clayPots(x - 0.2, z - 0.15, y)], vent: [1.25, 0.55, 1.25, ventFan], dumpG: MPD_DUMP('paintGreen'), dumpB: MPD_DUMP('paintBlue'), dumpR: MPD_DUMP('paintRed'),
};
const MPD_THEMES = {
  urban: ['dumpG', 'bins', 'bags', 'card', 'news', 'vend', 'bike', 'plant', 'ac', 'bags', 'pal', 'weed', 'dumpB', 'card', 'gas', 'tires', 'bins'],
  industrial: ['palLoad', 'pal', 'barrels', 'barrelsY', 'crates', 'ibc', 'spool', 'drums', 'gen', 'tires', 'gas', 'jerry', 'tools', 'weld', 'dumpB', 'bags', 'card', 'fuse'],
  harbour: ['lob', 'fish', 'barrels', 'pal', 'crates', 'spool', 'ibc', 'bags', 'jerry', 'palLoad', 'dumpB', 'tires'],
  desert: ['pots', 'fruit', 'sand', 'jerry', 'crates', 'barrelsY', 'card', 'gen', 'pal', 'tires', 'wheel', 'bags'],
  snow: ['sled', 'crates', 'barrels', 'gen', 'jerry', 'palLoad', 'spool', 'tools', 'ibc', 'fuse', 'card'],
  farm: ['wood', 'wheel', 'milk', 'pal', 'crates', 'weed', 'barrelsY', 'tires', 'jerry', 'gen', 'card', 'bags'],
  office: ['plant', 'card', 'bins', 'vend', 'ac', 'elec', 'bags', 'bike', 'news', 'fuse', 'weed'],
  ruins: ['sand', 'crates', 'barrels', 'tires', 'bags', 'card', 'pal', 'jerry', 'gen', 'wheel', 'sand', 'dumpR'],
  grow: ['weed', 'weed', 'pal', 'card', 'bags', 'ibc', 'gen', 'plant', 'crates', 'jerry', 'fuse', 'bins'],
};
// freestanding pieces for open ground: [w, d, h, place(x, z, y, q)] (q 0 = along x)
const MPD_BENCH = [1.9, 0.5, 0.75, (x, z, y, q) => bench(x, z, y, q === 0)], MPD_LAMP = [0.35, 0.35, 6, (x, z, y, q) => lampPost(x, z, y, 5.5, q ? 0 : 1, q ? 1 : 0)];
const MPD_CONES = [1.2, 0.8, 0.6, (x, z, y, q) => { const p = P2(x, z, y, q); for (const [a, b] of [[-0.4, 0], [0.1, 0.2], [0.45, -0.15]]) { const [px, pz] = p.at(a, b); cone(px, pz, y); } }];
const MPD_BOLL = [2.2, 0.3, 0.9, (x, z, y, q) => q ? bollards(x, z - 1, x, z + 1, y, 3) : bollards(x - 1, z, x + 1, z, y, 3)];
const MPD_OPEN = {
  urban: [MPD_BENCH, MPD_IT.bins, MPD_IT.plant, MPD_BOLL, MPD_LAMP, [0.4, 0.4, 0.7, (x, z, y) => hydrant(x, z, y)], MPD_IT.news, MPD_IT.weed],
  office: [MPD_BENCH, MPD_IT.plant, MPD_BOLL, MPD_LAMP, MPD_IT.bins],
  industrial: [MPD_CONES, MPD_IT.palLoad, MPD_IT.barrels, MPD_IT.spool, MPD_IT.ibc, MPD_LAMP, MPD_IT.tires],
  harbour: [MPD_CONES, MPD_IT.fish, MPD_IT.lob, MPD_IT.barrels, MPD_IT.pal, MPD_LAMP],
  desert: [MPD_IT.pots, MPD_IT.sand, MPD_IT.fruit, MPD_IT.barrelsY, MPD_IT.tires],
  snow: [MPD_IT.sled, MPD_IT.barrels, MPD_CONES, MPD_IT.crates, MPD_LAMP],
  farm: [MPD_IT.wood, MPD_IT.wheel, [1.25, 1.25, 1.2, (x, z, y) => blk(x, z, 1.15, 1.15, 1.15, 'hay', { y, walk: false })], MPD_IT.milk, MPD_IT.barrelsY],
  ruins: [MPD_IT.sand, MPD_IT.tires, MPD_IT.barrels, MPD_CONES, MPD_IT.pal, MPD_IT.bags],
  grow: [MPD_IT.weed, MPD_BENCH, MPD_IT.plant, MPD_IT.bins, MPD_IT.pal, MPD_LAMP],
};
// per map: th theme, wet puddles, leaves, lamps (wall lamps glow), den = share of slots used
const MPD_CFG = {
  stackyard: { th: 'industrial' }, killhouse: { th: 'ruins', den: 0.5 }, skyport: { th: 'office' }, spire: { th: 'office' },
  dustwater: { th: 'desert', grime: 0.6 }, whiteout: { th: 'snow', den: 0.5 }, blackwater: { th: 'harbour', wet: 1, gnd: (x, z) => x > -16.3 || (Math.abs(z) > 24.2 && Math.abs(z) < 34.2 && x > -34.3) || (x > -27.8 && x < -23.2) }, ridgeline: { th: 'farm', leaves: 1 },
  blackwell: { th: 'urban', den: 0.4 }, greenhouse: { th: 'grow', leaves: 1 }, dispensary: { th: 'urban' }, smokeout: { th: 'grow', wet: 1 },
  ruins_night: { th: 'ruins', wet: 1, lamps: 1 }, docks_night: { th: 'industrial', wet: 1, lamps: 1 }, town_night: { th: 'urban', wet: 1, lamps: 1 },
  metro_night: { th: 'urban', wet: 1, lamps: 1 }, trimhouse: { th: 'grow' }, skatepark: { th: 'urban', graf: 2, open: 40 },
};
const MPD_ROOMTH = { ruins_night: 'home', docks_night: 'work', town_night: 'home', metro_night: 'shop', greenhouse: 'work', dispensary: 'shop', smokeout: 'home', trimhouse: 'work', skatepark: 'shop' };

// ---------------------------------------------------------------- the pass
function mpdKeep(map) {   // spots that stay open: spawns, hardpoints, flags, bomb sites
  const L = map.layout || {}, out = [];
  for (const [k, r] of [['spawn', 5], ['hp', 4], ['flags', 3.5], ['sites', 3.5]]) for (const p of L[k] || []) out.push([p.x, p.z, r]);
  return out;
}
function mpdFree(keep, x0, x1, z0, z1) { for (const [x, z, r] of keep) { const cx = clamp(x, x0, x1), cz = clamp(z, z0, z1); if ((cx - x) ** 2 + (cz - z) ** 2 < r * r) return false; } return true; }
function mpdIn(x0, x1, z0, z1) { const P = PLAYRECT; return x0 > P[0] - 0.2 && x1 < P[1] + 0.2 && z0 > P[2] - 0.2 && z1 < P[3] + 0.2; }
// a floor at height y under (x, z): the ground (if this map has walkable ground there) or the top of a box
// a private 4 m grid over the boxes while dressing (furnish.js's helpers walk every box: too slow for a whole map)
const MPDG = { m: new Map(), n: 0, st: 0 };
function mpdSync() { for (; MPDG.n < boxes.length; MPDG.n++) { const b = boxes[MPDG.n]; for (let gx = Math.floor(b.minx / 4); gx <= Math.floor(b.maxx / 4); gx++) for (let gz = Math.floor(b.minz / 4); gz <= Math.floor(b.maxz / 4); gz++) { const k = gx * 4096 + gz; let a = MPDG.m.get(k); if (!a) MPDG.m.set(k, a = []); a.push(b); } } }
function mpdAny(x0, x1, z0, z1, fn) {
  mpdSync(); const st = ++MPDG.st;
  for (let gx = Math.floor(x0 / 4); gx <= Math.floor(x1 / 4); gx++) for (let gz = Math.floor(z0 / 4); gz <= Math.floor(z1 / 4); gz++) { const a = MPDG.m.get(gx * 4096 + gz); if (a) for (const b of a) { if (b._mds === st) continue; b._mds = st; if (fn(b)) return true; } }
  return false;
}
function mpdHit(minx, maxx, minz, maxz, y0, y1, pad = 0) { return mpdAny(minx - 1.6, maxx + 1.6, minz - 1.6, maxz + 1.6, b => { if (b.top <= y0 || b.bot >= y1) return false; const p = b.stair ? 1.5 : pad; return b.maxx + p > minx && b.minx - p < maxx && b.maxz + p > minz && b.minz - p < maxz; }); }
function mpdSolid(px, pz, y0, y1) { return mpdAny(px, px, pz, pz, b => b.bot <= y0 && b.top >= y1 && px > b.minx && px < b.maxx && pz > b.minz && pz < b.maxz); }
let MPD_GND = null;
function mpdFloor(x, z, y, ground) { if (Math.abs(y) < 0.06 && ground && (!MPD_GND || MPD_GND(x, z))) return !mpdSolid(x, z, 0.05, 0.3); return mpdAny(x, x, z, z, b => Math.abs(b.top - y) < 0.08 && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz); }
function mpdColTop(x, z) { let t = -1; mpdAny(x, x, z, z, b => { if (x > b.minx && x < b.maxx && z > b.minz && z < b.maxz && b.top > t) t = b.top; return false; }); return t; }
function mpdRoofOver(x, z, y) { return mpdAny(x, x, z, z, b => b.bot > y + 1.9 && b.bot < y + 9 && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz); }

function mapDress(id) {
  const cfg = MPD_CFG[id]; if (!cfg) return;
  mpdMats(); const map = MAPS[id], keep = mpdKeep(map), list = MPD_THEMES[cfg.th] || MPD_THEMES.urban, den = cfg.den || 0.8;
  const ground = true, gnd = cfg.gnd || (() => true), st = MPD_STAT[id] = { props: 0, wall: 0, roof: 0, ground: 0, rooms: 0, out: 0, boxes0: boxes.length, rj: { inK: 0, hit: 0, wall: 0, floor: 0, front: 0 } };
  MPD_RNG = furnHash(id.length * 31, id.charCodeAt(0), 5); MPDG.m.clear(); MPDG.n = 0; MPD_GND = cfg.gnd || null;
  // rooms first (they want the walls' insides)
  if (MPD_ROOMTH[id] && ROOMS.length) { try { st.rooms = fillBuildings(MPD_ROOMTH[id], { max: 7 }); } catch (e) {} }
  const walls = boxes.filter(b => !b.stair && !b.rail && b.top - b.bot >= 1.9 && Math.max(b.maxx - b.minx, b.maxz - b.minz) >= 1.4);
  const faces = [];
  for (const b of walls) {
    const y = b.bot;
    faces.push([b, y, 'n', (b.minx + b.maxx) / 2, b.minz, b.maxx - b.minx], [b, y, 's', (b.minx + b.maxx) / 2, b.maxz, b.maxx - b.minx],
      [b, y, 'w', b.minx, (b.minz + b.maxz) / 2, b.maxz - b.minz], [b, y, 'e', b.maxx, (b.minz + b.maxz) / 2, b.maxz - b.minz]);
  }
  const placed = [], doors = new Set();
  for (const [b, y, sd, fx, fz, L] of faces) {
    if (L < 1.4) continue;
    const nx = sd === 'e' ? 1 : sd === 'w' ? -1 : 0, nz = sd === 's' ? 1 : sd === 'n' ? -1 : 0, alongX = nz !== 0;
    const q = { s: 0, n: 2, e: 1, w: 3 }[sd], yaw = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[sd];
    const hgt = b.top - b.bot, mid = alongX ? fx : fz;
    const outside = !mpdRoofOver(fx + nx * 1.2, fz + nz * 1.2, y);
    // ---- 1. props at the foot of the wall: slots from the middle out, mirrored
    const n = Math.floor((L - 0.8) / 2.7);
    for (let k = -n; k <= n; k++) {
            const u = mid + k * 2.7, h0 = mpdH(alongX ? u : fx, alongX ? fz : u, 11 + Math.round(y));
      if ((h0 % 1000) / 1000 > den) continue;
      for (let t = 0; t < 3; t++) {
        const it = MPD_IT[list[(h0 + t * 7) % list.length]]; if (!it) continue;
        const [w, d, h, fn] = it, cx = alongX ? u : fx + nx * (d / 2 + 0.06), cz = alongX ? fz + nz * (d / 2 + 0.06) : u;
        const hx = alongX ? w / 2 : d / 2, hz = alongX ? d / 2 : w / 2;
        if (!mpdIn(cx - hx, cx + hx, cz - hz, cz + hz) || !mpdFree(keep, cx - hx, cx + hx, cz - hz, cz + hz)) { st.rj.inK++; continue; }
        if (mpdHit(cx - hx, cx + hx, cz - hz, cz + hz, y + 0.05, y + Math.max(h, 0.5), 0.05)) { st.rj.hit++; continue; }
        let ok = true;   // a solid wall behind the piece; past its ends a gap with wall again within 2.4 m is a doorway: keep 0.6 m clear of it
        const hy = y + Math.max(1.0, Math.min(h, 1.9)), sol = s => mpdSolid(alongX ? u + s : fx - nx * 0.06, alongX ? fz - nz * 0.06 : u + s, y + 0.3, hy);
        for (let s = -w / 2; s <= w / 2 + 1e-6 && ok; s += 0.25) if (!sol(s)) ok = false;
        for (const sg of [-1, 1]) for (let e = 0.15; e <= 0.6 + 1e-6 && ok; e += 0.15) if (!sol(sg * (w / 2 + e))) { for (let f = e + 0.3; f <= e + 2.4; f += 0.3) if (sol(sg * (w / 2 + f))) { ok = false; break; } break; }
        if (!ok) { st.rj.wall++; continue; }
        for (const [ax, az] of [[cx - hx + 0.1, cz - hz + 0.1], [cx + hx - 0.1, cz - hz + 0.1], [cx - hx + 0.1, cz + hz - 0.1], [cx + hx - 0.1, cz + hz - 0.1]]) if (!mpdFloor(ax, az, y, ground)) { ok = false; break; }
        if (!ok) { st.rj.floor++; continue; }
        // 2 m in front stays free and floored (lanes stay wide)
        const F = 2.0, fx0 = alongX ? cx - hx : nx > 0 ? cx + hx : cx - hx - F, fx1 = alongX ? cx + hx : nx > 0 ? cx + hx + F : cx - hx;
        const fz0 = alongX ? (nz > 0 ? cz + hz : cz - hz - F) : cz - hz, fz1 = alongX ? (nz > 0 ? cz + hz + F : cz - hz) : cz + hz;
        if (mpdHit(fx0, fx1, fz0, fz1, y + 0.05, y + 1.9, 0) || !mpdFloor((fx0 + fx1) / 2, (fz0 + fz1) / 2, y, ground) || !mpdFloor(alongX ? cx : cx + nx * (hx + F - 0.1), alongX ? cz + nz * (hz + F - 0.1) : cz, y, ground)) { st.rj.front++; continue; }
        for (const p of placed) if (Math.abs(p[0] - cx) < 0.5 && Math.abs(p[1] - cz) < 0.5) ok = false;
        if (!ok) continue;
        try { fn(cx, cz, y, q); placed.push([cx, cz]); st.props++; if (outside) st.out++; } catch (e) { reportError(e); }
        // a bit of litter / a stain round it
        if (outside && h0 % 3 === 0) mpdGrime(1, cx + nx * (d / 2 + 0.5), y, cz + nz * (d / 2 + 0.5), (h0 % 6), 1.6, 1.2, true);
        break;
      }
    }
    // ---- 2. on the wall itself (outside faces, taller walls, ground and upper levels)
    if (hgt < 2.4 || Math.min(b.maxx - b.minx, b.maxz - b.minz) < 0.16) continue;   // thin pieces are fences / rails
    // doorways out of this wall: a gap of 0.8-2.6 m with wall again after it and a lintel over it -> lamp, awning, mat
    if (outside) for (const sg of [-1, 1]) {
      const e0 = mid + sg * L / 2, at = t => [alongX ? e0 + sg * t : fx - nx * 0.06, alongX ? fz - nz * 0.06 : e0 + sg * t];
      let f = 0; for (let t = 0.3; t <= 2.9; t += 0.2) { const [qx, qz] = at(t); if (mpdSolid(qx, qz, y + 0.3, y + 1.8)) { f = t; break; } }
      if (f < 0.8 || f > 2.7) continue;
      { const [mx, mz] = at(f / 2); if (mpdHit(mx - 0.2, mx + 0.2, mz - 0.2, mz + 0.2, y + 0.1, y + 1.9, 0)) continue; }   // a window (sill or bars), not a door
      const [cx, cz] = at(f / 2), key = Math.round(cx * 2) + ',' + Math.round(cz * 2) + ',' + Math.round(y);
      if (doors.has(key)) continue; doors.add(key);
      let lint = 99; mpdAny(cx, cx, cz, cz, c => { if (cx > c.minx && cx < c.maxx && cz > c.minz && cz < c.maxz && c.bot > y + 1.8 && c.bot < y + 3.4) lint = Math.min(lint, c.bot); return false; });
      if (lint > 50 || !mpdIn(cx - 1, cx + 1, cz - 1, cz + 1)) continue;
      const hd = mpdH(cx, cz, 81), ox = cx + nx * 0.02, oz = cz + nz * 0.02;
      if (cfg.lamps || hd % 3 === 0) wallLamp(ox, lint + 0.35, oz, sd);
      if (hd % 2 === 0 && lint < y + 3.0 && !mpdHit(cx - 1, cx + 1, cz - 1, cz + 1, lint + 0.05, lint + 0.6, 0)) {   // a small awning, sloping out
        const aw = f + 0.6, k = ['awningRed', 'awningStripe', 'dark', 'sheet'][(hd >>> 3) % 4];
        B(k, alongX ? aw : 0.95, 0.05, alongX ? 0.95 : aw, cx + nx * 0.5, lint + 0.3, cz + nz * 0.5, nz ? nz * 0.22 : 0, 0, nx ? -nx * 0.22 : 0, false);
        B(k, alongX ? aw : 0.03, 0.22, alongX ? 0.03 : aw, cx + nx * 0.96, lint + 0.08, cz + nz * 0.96, 0, 0, 0, false);
        for (const sg2 of [-1, 1]) beam('dark', cx + (alongX ? sg2 * aw / 2 : 0), lint + 0.05, cz + (alongX ? 0 : sg2 * aw / 2), cx + (alongX ? sg2 * aw / 2 : 0) + nx * 0.9, lint + 0.2, cz + (alongX ? 0 : sg2 * aw / 2) + nz * 0.9, 0.04, 0.04, false);
      }
      if (hd % 4 < 2) B((hd >>> 5) % 2 ? 'rubber' : 'cloth3', alongX ? Math.min(1.3, f - 0.2) : 0.6, 0.02, alongX ? 0.6 : Math.min(1.3, f - 0.2), cx + nx * 0.45, y + 0.01, cz + nz * 0.45, 0, 0, 0, false);
      st.doors = (st.doors || 0) + 1;
      if (typeof mpdDoorHook === 'function') try { mpdDoorHook(cx, cz, y, f, lint, nx, nz, alongX, sg, hd); } catch (e) {}
    }
    const off = 0.03;
    for (let s = -L / 2 + 1.2; s <= L / 2 - 1.2; s += 3.3) {
      const u = mid + s, px = alongX ? u : fx + nx * off, pz = alongX ? fz + nz * off : u, h1 = mpdH(px, pz, 21 + Math.round(y));
      if (!mpdIn(px - 0.1, px + 0.1, pz - 0.1, pz + 0.1)) continue;
      // the wall really is behind this spot at 0.4-2.4 m (not a doorway or window)
      if (!mpdSolid(px - nx * 0.08, pz - nz * 0.08, y + 0.4, y + Math.min(hgt, 2.4))) continue;
      const r = (h1 % 100) / 100, gK = cfg.graf || 1;
      if (outside && r < 0.22 * gK) { mpdAtlas('mpdGraf', h1 % 8, px + nx * 0.01, y + 1.35, pz + nz * 0.01, yaw, 2.6, 1.3); st.wall++; }
      else if (r < 0.22 * gK + 0.2) { const m = 1 + (h1 >>> 5) % 3; for (let i = 0; i < m; i++) { const o = (i - (m - 1) / 2) * 0.8; mpdAtlas('mpdPoster', (h1 + i * 3) % 8, px + (alongX ? o : 0) + nx * (0.012 + i * 0.002), y + 1.55 + ((h1 >>> (i + 3)) % 3) * 0.04, pz + (alongX ? 0 : o) + nz * (0.012 + i * 0.002), yaw, 0.74, 0.74); } st.wall++; }
      else if (outside && r < 0.5 && hgt > 3.3 && y < 0.1) { mpdWallAC(px, y + 2.7, pz, yaw); st.wall++; }
      else if (outside && r < 0.6) { mpdMeter(px, y + 1.5, pz, yaw); st.wall++; }
      else if (outside && cfg.lamps && r < 0.75 && hgt > 3) { wallLamp(px, y + 2.9, pz, sd); st.wall++; }
      if (outside && (h1 >>> 3) % 2 === 0) { const gw = Math.min(2.2 + (h1 % 3) * 0.6, 2 * (L / 2 - Math.abs(s)) - 0.1), ex = alongX ? gw / 2 : 0, ez = alongX ? 0 : gw / 2;
        if (gw > 0.8 && mpdSolid(px - ex - nx * 0.08, pz - ez - nz * 0.08, y + 0.05, y + 1.1) && mpdSolid(px + ex - nx * 0.08, pz + ez - nz * 0.08, y + 0.05, y + 1.1)) mpdGrime(0, px + nx * 0.015, y + 0.55, pz + nz * 0.015, yaw, gw, 1.1, false); }
    }
    // drainpipes on the corners of tall outside walls
    if (outside && hgt > 3.2 && L > 4 && mpdH(fx, fz, 33) % 3 === 0) {
      const u = mid + (L / 2 - 0.25) * (mpdH(fx, fz, 34) % 2 ? 1 : -1), px = alongX ? u : fx + nx * 0.08, pz = alongX ? fz + nz * 0.08 : u;
      if (mpdIn(px, px, pz, pz)) { drainpipe(px, pz, y, b.top); B('dark', 0.2, 0.12, 0.2, px, b.top - 0.1, pz, 0, 0, 0, false); st.wall++; }
    }
  }
  // ---- wires, string lights and washing lines across the gaps between tall buildings (from +x / +z faces only, so once)
  for (const [b, y, sd, fx, fz, L] of faces) {
    if (y > 0.1 || b.top < 2.8 || L < 3 || (sd !== 'e' && sd !== 's')) continue;
    const nx = sd === "e" ? 1 : 0, nz = sd === "s" ? 1 : 0, hw = mpdH(fx, fz, 61); if (hw % 10 > (cfg.lamps || cfg.th === "urban" ? 6 : 3)) continue;
    const u = (sd === 's' ? fx : fz) + ((hw >>> 3) % 5 - 2) * 0.4 * (L / 4), ax = sd === 's' ? u : fx + 0.05, az = sd === 's' ? fz + 0.05 : u, wy = Math.min(mpdColTop(ax - nx * 0.1, az - nz * 0.1) - 0.6, 6.5); if (wy < 3.2) continue;
    if (mpdRoofOver(ax + nx * 1.5, az + nz * 1.5, 0)) continue;
    let D = 0, o = null;
    for (let d = 4; d <= 20 && !o; d += 0.5) { const qx = ax + nx * d, qz = az + nz * d; mpdAny(qx, qx, qz, qz, c => { if (c.bot < 2 && mpdColTop(qx, qz) > wy + 0.2 && qx >= c.minx && qx <= c.maxx && qz >= c.minz && qz <= c.maxz) { o = c; return true; } return false; }); if (!o) { if (mpdAny(qx, qx, qz, qz, c => c.bot < wy && c.top > wy - 0.5 && qx >= c.minx && qx <= c.maxx && qz >= c.minz && qz <= c.maxz)) break; D = d; } }
    if (!o || D < 4) continue;
    const bx = ax + nx * (D + 0.5), bz = az + nz * (D + 0.5), by = wy - 0.2 * ((hw >>> 5) % 3);
    if (!mpdIn(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz))) continue;
    const kind = (hw >>> 7) % 3;
    if ((cfg.lamps || cfg.th === 'grow') && kind < 2) {   // string lights
      wire(ax, wy, az, bx, by, bz, 0.5);
      for (let t = 0.08; t < 0.95; t += 1.1 / D) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t, yy = wy + (by - wy) * t - Math.sin(t * Math.PI) * 0.5 - 0.08;
        batchAdd(((t * 10) | 0) % 3 ? 'signal' : 'redLight', new THREE.SphereGeometry(0.045, 6, 4), mat4(x, yy, z), false); }
    } else if ((cfg.th === 'desert' || cfg.th === 'urban') && kind === 2 && D < 11) { try { laundry(ax, wy - 0.4, az, bx, by - 0.4, bz); } catch (e) { wire(ax, wy, az, bx, by, bz, 0.7); } }
    else { wire(ax, wy, az, bx, by, bz, 0.7); if (kind === 1) wire(ax, wy - 0.35, az, bx, by - 0.3, bz, 0.9); }
    st.wires = (st.wires || 0) + 1;
  }
  // ---- street furniture in the open (grid centred on 0 and decided by |x|,|z|, so mirrored maps stay mirrored);
  //      low pieces only, 1.4 m clear of everything, well away from objectives
  const P = PLAYRECT, OL = MPD_OPEN[cfg.th] || MPD_OPEN.urban;
  for (let gx = Math.ceil(P[0] / 7) * 7; gx <= P[1]; gx += 7) for (let gz = Math.ceil(P[2] / 7) * 7; gz <= P[3]; gz += 7) {
    const ho = mpdH(gx, gz, 71); if (ho % 100 >= (cfg.open || 30)) continue;
    const x = gx + Math.sign(gx) * (((ho >>> 7) % 25) / 10 - 1.2), z = gz + Math.sign(gz) * (((ho >>> 12) % 25) / 10 - 1.2), it = OL[(ho >>> 3) % OL.length];
    const [w, d, h, fn] = it, ax = (ho >>> 17) % 2 === 0, hx = (ax ? w : d) / 2, hz = (ax ? d : w) / 2;
    if (!mpdIn(x - hx - 1, x + hx + 1, z - hz - 1, z + hz + 1) || !gnd(x, z)) continue;
    if (!mpdFree(keep.map(k => [k[0], k[1], k[2] * 1.3]), x - hx, x + hx, z - hz, z + hz)) continue;
    if (mpdHit(x - hx, x + hx, z - hz, z + hz, 0.02, 2.5, 1.4) || mpdRoofOver(x, z, 0)) continue;
    let fl = true; for (const [qx, qz] of [[x - hx, z - hz], [x + hx, z - hz], [x - hx, z + hz], [x + hx, z + hz]]) if (!mpdFloor(qx, qz, 0, true)) fl = false;
    if (!fl) continue;
    try { fn(x, z, 0, ax ? 0 : 1); st.open = (st.open || 0) + 1; } catch (e) { reportError(e); }
  }
  // ---- 3. flat roofs nobody built anything on
  for (const b of boxes.slice()) {
    const W = b.maxx - b.minx, D = b.maxz - b.minz;
    if (b.top < 2.8 || W < 4 || D < 4 || b.stair || W * D > 900) continue;
    if (mpdHit(b.minx + 0.3, b.maxx - 0.3, b.minz + 0.3, b.maxz - 0.3, b.top + 2.2, b.top + 30, 0)) continue;   // something above (a floor)
    const nIt = Math.min(4, Math.max(1, Math.round(W * D / 45)));
    for (let i = 0; i < nIt; i++) {
      const hh = mpdH(b.minx + b.maxx + i * 3.1, b.minz + b.maxz, 41), x = b.minx + 1.4 + ((hh % 997) / 997) * (W - 2.8), z = b.minz + 1.4 + (((hh >>> 10) % 991) / 991) * (D - 2.8);
      const kind = (hh >>> 4) % 6, sz = kind === 4 ? 1.1 : 0.7;
      if (mpdHit(x - sz, x + sz, z - sz, z + sz, b.top + 0.05, b.top + 3, 0.2)) continue;
      if (!mpdFree(keep, x - sz, x + sz, z - sz, z + sz)) continue;
      if (kind === 0 || kind === 1) acUnit(x, z, b.top, 1.1); else if (kind === 2) ventStack(x, z, b.top, 1.2 + (hh % 3) * 0.3);
      else if (kind === 3) satDish(x, z, b.top, hh % 4, 0.9); else if (kind === 4) mpdWaterTank(x, z, b.top); else skylight(x, z, b.top, hh % 2);
      st.roof++;
    }
  }
  // ---- 4. the ground: stains, puddles, litter, leaves, manholes, cracks (no colliders)
  if (ground) for (let gx = P[0] + 2; gx < P[1] - 2; gx += 3.5) for (let gz = P[2] + 2; gz < P[3] - 2; gz += 3.5) {
    const hh = mpdH(gx, gz, 51), x = gx + ((hh % 97) / 97) * 2.5, z = gz + (((hh >>> 8) % 89) / 89) * 2.5, r = (hh >>> 16) % 100;
    if (r > 46) continue;
    if (!gnd(x, z) || mpdSolid(x, z, 0.02, 0.2) || mpdHit(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0.02, 0.4, 0)) continue;
    if (mpdRoofOver(x, z, 0) && r > 20) continue;   // indoors: only a few stains
    if (cfg.wet && r < 6) { puddleD(x, z, 0, 0.45 + (hh % 5) * 0.18, hh); st.ground++; }
    else if (r < 22) { mpdGrime(1, x, 0, z, hh % 7, 0.8 + (hh % 4) * 0.3, 0.6 + (hh % 3) * 0.3, true); st.ground++; }
    else if (r < 32) { mpdLitter(x, z, 0, hh, cfg.leaves); st.ground++; }
    else if (r < 35 && cfg.th !== 'farm' && cfg.th !== 'desert' && cfg.th !== 'snow') { manhole(x, z, 0); st.ground++; }
    else if (r < 46) { mpdCrack(x, z, 0, hh); st.ground++; }
  }
  st.boxes = boxes.length - st.boxes0;
}
function puddleD(x, z, y, s, h) { batchAdd('puddle', new THREE.CircleGeometry(s, 14), mat4(x, y + 0.012, z, -Math.PI / 2, 0, (h % 31) / 10, 1, 0.55 + (h % 7) / 12, 1), false); }
function mpdLitter(x, z, y, h, leaves) {
  for (let i = 0; i < 6; i++) { const a = (h >>> i) % 63 / 10, r = ((h >>> (i + 3)) % 13) / 10, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (leaves && i % 2) batchAdd('mpdLeafG', new THREE.CircleGeometry(0.09, 5), mat4(px, y + 0.015 + i * 0.001, pz, -Math.PI / 2, 0, a, 1.6, 1, 1), false);
    else if (i % 3 === 0) CYL('dark', 0.03, 0.03, 0.12, 6, px, y + 0.03, pz, Math.PI / 2, a, 0, false);   // a can
    else batchAdd('mpdLitter', new THREE.PlaneGeometry(0.2, 0.28), mat4(px, y + 0.014 + i * 0.001, pz, -Math.PI / 2, 0, a), false); }
}
function mpdCrack(x, z, y, h) {
  let px = x, pz = z, a = (h % 63) / 10;
  for (let i = 0; i < 5; i++) { const L = 0.35 + ((h >>> i) % 5) * 0.12, nx = px + Math.cos(a) * L, nz = pz + Math.sin(a) * L;
    batchAdd('dark', new THREE.PlaneGeometry(L, 0.025), mat4((px + nx) / 2, y + 0.013, (pz + nz) / 2, -Math.PI / 2, 0, -a), false); px = nx; pz = nz; a += (((h >>> (i + 2)) % 9) - 4) * 0.18; }
}
// hook every rotation map (the night remasters reuse their day builders, so their ids are wrapped here too)
for (const id of Object.keys(MPD_CFG)) {
  const m = MAPS[id]; if (!m || m._mdWrap) continue; const b = m.build; m._mdWrap = 1;
  m.build = function () { ROOMS.length = 0; const r = b.apply(this, arguments); if (!window.MPD_OFF) { try { mapDress(id); } catch (e) { reportError(e); } } return r; };
}
