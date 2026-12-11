/* ================================================================== 1.2.177 HOT BOX (owner: "make 3 maps like shipment in cod but the maps be different with their own design
   and make it a mode called HOT BOX")
   HOT BOX ('hbx' offline vs bots, 'ohbx' online) is team deathmatch, 6 v 6, crammed into one of three tiny maps
   (39 x 39 m of play since 1.2.180): fast respawns (1.5 s), first team to 50 kills, 5 minutes. Every map mirrors north / south so
   both teams start even; cover is waist-high in the middle and full-height at the edges.
   THE SMOKE SHACK  - a backyard grow at dusk: the potting shed in the middle (doors east / west, windows north / south),
                      four grow tents, a hot tub, a picnic table, raised beds, a fire pit, string lights, wooden fences.
   THE ROLLING TRAY - a dispensary rooftop at night: a big skylight in the middle, AC units, the stair hut, a water
                      tank on legs you can walk under, vent stacks, a lounge corner, the neon ROLLING TRAY sign, city lights.
   THE DRIVE-THRU   - a dispensary drive-thru at noon: the order kiosk in the middle (shoot through its windows, walk
                      through its doors), the queue of cars round it, menu boards, planters, bollards, a delivery van.
   The three maps are hidden from every other mode's rotation (hidden + hbOnly); HOT BOX only ever plays these three.
   Map vote online offers the other two. Every collider comes from fixed numbers (no Math.random in positions). */
const HBX_MAPS = ['smokeshack', 'rollingtray', 'drivethru'];
MODES.hbx = { name: 'HOT BOX', short: 'HOT BOX', icon: 'HBX', desc: 'Six against six on a tiny map: THE SMOKE SHACK, THE ROLLING TRAY or THE DRIVE-THRU. Respawns in a second and a half, nowhere to hide. First team to 50 kills.', teams: true, respawn: 1.5, score: 50, time: 5, perTeam: 6, unit: 'KILLS', hbx: true };
MODES.ohbx = { name: 'ONLINE HOT BOX', short: 'ONLINE HOT BOX', icon: 'HBX', desc: 'Real people, team deathmatch on the three tiny HOT BOX maps. Fast respawns, nonstop fights. First team to 50 kills.', teams: true, respawn: 1.5, score: 50, time: 0, perTeam: 6, unit: 'KILLS', online: true, base: 'tdm', hbx: true };
{ const i = MODE_ORDER.indexOf('offa'); MODE_ORDER.splice(i < 0 ? 1 : i, 0, 'ohbx'); const j = MODE_ORDER.indexOf('ffa'); MODE_ORDER.splice(j < 0 ? MODE_ORDER.length : j, 0, 'hbx'); }
const hbxMode = md => !!(md && MODES[md] && MODES[md].hbx);
{ const _p = pickMapFor; pickMapFor = function (sel, mode) {
    const md = mode || (typeof NET !== 'undefined' && NET.on && NET.mode) || '';
    if (hbxMode(md)) {
      if (sel && HBX_MAPS.includes(sel) && MAPS[sel]) return sel;
      const pool = HBX_MAPS.filter(id => MAPS[id] && id !== curMap); return pool.length ? pool[(Math.random() * pool.length) | 0] : HBX_MAPS[0];
    }
    return _p.apply(this, arguments);
}; }
{ const _ck = creditKill; creditKill = function (ke, victim) { const r = _ck.apply(this, arguments); try { if (M && M.mode === 'hbx' && M.def.teams) M.teamScore[ke.team]++; } catch (e) {} return r; }; }
// online map vote: the other HOT BOX maps only
{ const _mv = mvStart; mvStart = function () { const r = _mv.apply(this, arguments); try { if (NET.room && NET.room.host && hbxMode(NET.mode) && MV.opts) MV.opts = HBX_MAPS.filter(id => MAPS[id] && id !== curMap); } catch (e) {} return r; }; }
{ const _mw = mvWinner; mvWinner = function () { const w = _mw.apply(this, arguments); try { if (w && hbxMode(NET.mode) && !HBX_MAPS.includes(w)) return null; } catch (e) {} return w; }; }

function hbxMats() {
  if (MAT.hbxTent) return;
  const S = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: r, metalness: m || 0 }, o || {}));
  MAT.hbxTent = S(0x18191b, 0.85); MAT.hbxMylar = S(0xc8cdd2, 0.42, 0.6); MAT.hbxZip = S(0x3a3a3a, 0.5, 0.4);
  MAT.hbxPlant = S(0x3f8a2e, 0.75); MAT.hbxPlant2 = S(0x2c6a24, 0.8); MAT.hbxPot = S(0x3a2a20, 0.9);
  MAT.hbxGrow = S(0xffd8a0, 0.4, 0, { emissive: C(0xffb050), emissiveIntensity: 1.4 });
  MAT.hbxBulb = S(0xfff0c0, 0.4, 0, { emissive: C(0xffd890), emissiveIntensity: 2.2 });
  MAT.hbxWin = S(0x2a3040, 0.5, 0, { emissive: C(0xffd27a), emissiveIntensity: 0.9 });
  MAT.hbxWinC = S(0x20283a, 0.5, 0, { emissive: C(0x8ac8ff), emissiveIntensity: 0.6 });
  MAT.hbxTub = S(0x6a4a32, 0.7); MAT.hbxWater = S(0x3ac8d8, 0.15, 0.1, { emissive: C(0x1a90a8), emissiveIntensity: 0.6 });
  MAT.hbxGravel = S(0x6e6a64, 0.98); MAT.hbxAC = S(0xb0b4b8, 0.6, 0.35); MAT.hbxSky = S(0x9ad0ff, 0.05, 0.2, { emissive: C(0x4a8ac8), emissiveIntensity: 0.5, transparent: true, opacity: 0.75 });
  MAT.hbxCouch = S(0x5a2a5a, 0.95); MAT.hbxCushion = S(0x2ab07a, 0.95);
  MAT.hbxShackSign = neonMat('THE SMOKE SHACK', '#7dff9a', 'est. 4:20 · members only', '#0a140c', 1024, 256);
  MAT.hbxTraySign = neonMat('ROLLING TRAY', '#ff5ad2', 'dispensary · open til 2am', '#14061a', 1024, 256);
  MAT.hbxThruSign = neonMat('THE DRIVE-THRU', '#ffd23a', 'order here · pull forward', '#141006', 1024, 256);
  MAT.hbxMenu = neonMat('MENU', '#7dff9a', 'nugs · pre-rolls · edibles · carts', '#0a120c', 1024, 256);
  MAT.hbxStop = neonMat('PULL UP', '#ff4a3a', 'pay at window 2', '#160606', 512, 192);
}
function hbxBox(key, w, h, d, x, y, z, ry) { B(key, w, h, d, x, y + h / 2, z, 0, ry || 0, 0); }
function hbxPlant(x, z, y, s) {   // a leafy pot plant (looks only)
  y = y || 0; s = s || 1;
  CYL('hbxPot', 0.2 * s, 0.16 * s, 0.32 * s, 10, x, y + 0.16 * s, z, 0, 0, 0, false);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + x * 0.7, r = 0.1 * s; B(i % 2 ? 'hbxPlant' : 'hbxPlant2', 0.36 * s, 0.05 * s, 0.12 * s, x + Math.cos(a) * r, y + (0.48 + (i % 3) * 0.12) * s, z + Math.sin(a) * r, 0.5, a, 0.4, false); }
  CYL('hbxPlant', 0.06 * s, 0.1 * s, 0.55 * s, 6, x, y + 0.6 * s, z, 0, 0, 0, false);
}
function hbxTent(x, z, face) {   // a grow tent 1.5 x 1.5 x 2 with an open flap showing the lit mylar inside and a plant
  hbxBox('hbxTent', 1.5, 2.0, 1.5, x, 0, z);
  B('hbxMylar', 1.0, 1.4, 0.02, x, 0.95, z + face * 0.76, 0, 0, 0, false);
  B('hbxGrow', 0.9, 0.05, 0.02, x, 1.62, z + face * 0.765, 0, 0, 0, false);
  B('hbxZip', 0.03, 1.5, 0.02, x - 0.52, 0.95, z + face * 0.77, 0, 0, 0, false); B('hbxZip', 0.03, 1.5, 0.02, x + 0.52, 0.95, z + face * 0.77, 0, 0, 0, false);
  CYL('dark', 0.05, 0.05, 0.4, 6, x + 0.45, 2.15, z - face * 0.4, 0, 0, Math.PI / 2, false);   // the fan duct
  PZ(x, 0, z, 1.5, 2.0, 1.5);
}
function hbxStringLights(x0, z0, x1, z1, h) {   // a sagging line of bulbs (looks only)
  const n = Math.max(4, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.9));
  for (let i = 0; i <= n; i++) { const k = i / n, sag = Math.sin(k * Math.PI) * 0.45; B('hbxBulb', 0.09, 0.12, 0.09, lerp(x0, x1, k), h - sag, lerp(z0, z1, k), 0, 0, 0, false); }
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, sag = Math.sin(k * Math.PI) * 0.45, len = Math.hypot(x1 - x0, z1 - z0) / n; B('dark', 0.02, 0.02, len, lerp(x0, x1, k), h - sag + 0.06, lerp(z0, z1, k), 0, Math.atan2(x1 - x0, z1 - z0), 0, false); }
}
function hbxSkyline(cx, cz, r, n, seed) {   // far city blocks with lit windows round a map (no colliders)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + seed, h = 10 + ((i * 7 + seed * 13) % 9) * 3.2, d = r + ((i * 5) % 4) * 6, w = 7 + (i % 3) * 3;
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    blk(x, z, w, w, h, 'facade', { noCol: true, noRay: true, shadow: false });
    for (let f = 2; f < h - 1; f += 2.6) if ((i + f * 3) % 4 !== 0) B((i + f) % 3 ? 'hbxWin' : 'hbxWinC', w * 0.7, 0.9, w * 1.02, x, f, z, 0, 0, 0, false);
  }
}

/* 1.2.180 (owner: "make them bigger and use the real map shipment's core"): every map grew from 28 x 28 m to 40 x 40 m.
   The old map is the middle; round it is a CONTAINER YARD of our own layout (not a copy of any other game's map):
   rows of shipping containers in the spawn bands and down both sides, lanes between them, a stacked pair in two
   corners. Mirrored north / south like the rest. HBX_R is the half-size of the walls. */
const HBX_R = 20.2;
function hbxYard(cols) {
  const c = i => cols[i % cols.length];
  symZ((s, Z) => {
    container(-10.5, Z(16.4), true, 0, c(0)); container(10.5, Z(16.4), true, 0, c(1));    // the spawn band: two rows, the gap in the middle is the spawn
    container(s > 0 ? -10.5 : 10.5, Z(16.4), true, 2.6, c(2), { len: 4 });                // one stacked box (a cut-off corner)
    container(-16.4, Z(8.6), false, 0, c(1)); container(16.4, Z(8.6), false, 0, c(2));     // the side lanes
    crate(s > 0 ? -5.6 : 5.6, Z(17.2), 1.1); crate(s > 0 ? -5.6 : 5.6, Z(18.3), 0.9); barrelAt(s > 0 ? 5.4 : -5.4, Z(17.8), 'blue');
    container(s > 0 ? 17.6 : -17.6, Z(17.6), false, 0, c(0), { len: 4 });                // corner box
  });
  container(-16.4, 0, false, 0, c(0), { len: 4 }); container(16.4, 0, false, 0, c(1), { len: 4 });   // the middle of each side
}

/* ---------------------------------------------------------------- THE SMOKE SHACK */
function buildSmokeShack() {
  buildMap2Materials(); isleMaterials(); hbxMats();
  floorQuad(0, 0, 56, 56, 0, 'ground', 8);
  floorQuad(0, 0, 9, 9, 0.006, 'hay', 3);
  for (const s of [-1, 1]) { fence(-20, s * 20, 20, s * 20, 0, 2.6); fence(s * 20, -20, s * 20, 20, 0, 2.6); blk(0, s * 20.15, 41, 0.3, 2.6, 'wood', { noDraw: true, walk: false }); blk(s * 20.15, 0, 0.3, 41, 2.6, 'wood', { noDraw: true, walk: false }); }
  hbxYard(['paintGreen', 'paintRed', 'paintBlue']);
  // ---- MID: the potting shed (x -2..2, z -2..2): doors east / west, windows north / south, flat roof
  const H = 2.7;
  wkZ(-2, -2, 2, H, 'wood', [[0, 1.3, 0, 2.15]], { t: 0.18 }); wkZ(2, -2, 2, H, 'wood', [[0, 1.3, 0, 2.15]], { t: 0.18 });
  wkX(-2, -2, 2, H, 'wood', [[0, 1.6, 1.0, 0.9]], { t: 0.18 }); wkX(2, -2, 2, H, 'wood', [[0, 1.6, 1.0, 0.9]], { t: 0.18 });
  blk(0, 0, 4.8, 4.8, 0.18, 'metal', { y: H, noCol: true });
  blk(0, -1.45, 2.6, 0.7, 0.9, 'wood', { walk: true });            // the potting bench
  for (let i = 0; i < 4; i++) hbxPlant(-0.9 + i * 0.6, -1.45, 0.9, 0.7);
  lampLight(0, 2.4, 0, 0xffc070, 0.55, 6);
  batchAdd('hbxShackSign', new THREE.PlaneGeometry(3.2, 0.8), mat4(0, H + 0.55, 2.42, 0, 0, 0), false);
  batchAdd('hbxShackSign', new THREE.PlaneGeometry(3.2, 0.8), mat4(0, H + 0.55, -2.42, 0, Math.PI, 0), false);
  B('dark', 3.4, 1.0, 0.08, 0, H + 0.55, 2.36, 0, 0, 0, false); B('dark', 3.4, 1.0, 0.08, 0, H + 0.55, -2.36, 0, 0, 0, false);
  // ---- east / west of the shed: the hot tub and the picnic table
  hbxBox('hbxTub', 2.4, 0.95, 2.4, -7.5, 0, 0); B('hbxWater', 2.0, 0.04, 2.0, -7.5, 0.86, 0, 0, 0, 0, false); PZ(-7.5, 0, 0, 2.4, 0.95, 2.4, { walk: true });
  for (const [dx, dz] of [[-1.3, 0], [1.3, 0]]) B('wood', 0.2, 0.25, 2.4, -7.5 + dx, 0.12, dz, 0, 0, 0, false);   // the steps
  blk(7.5, 0, 1.0, 2.8, 0.78, 'wood', { walk: true });               // the picnic table
  for (const s of [-1, 1]) blk(7.5 + s * 0.85, 0, 0.35, 2.8, 0.45, 'wood', { walk: true });
  hbxPlant(7.4, -0.8, 0.78, 0.6); B('paintGreen', 0.25, 0.35, 0.25, 7.6, 0.95, 0.6, 0, 0, 0, false);   // a plant and a jar on the table
  // ---- the corners and lanes, mirrored north / south
  symZ((s, Z) => {
    hbxTent(-4.6, Z(4.6), s); hbxTent(4.6, Z(4.6), s);
    // the fire pit between the tents (low ring of stones)
    CYL('stone', 0.9, 1.0, 0.35, 12, 0, 0.17, Z(7.2), 0, 0, 0, true); CYL('dark', 0.65, 0.65, 0.05, 12, 0, 0.36, Z(7.2), 0, 0, 0, false); PZ(0, 0, Z(7.2), 1.6, 0.35, 1.6, { walk: true });
    // raised beds along the side fences
    for (const x of [-11, 11]) { blk(x, Z(4.5), 1.0, 3.2, 0.55, 'wood', { walk: true }); for (let i = 0; i < 3; i++) hbxPlant(x, Z(3.5 + i), 0.55, 0.8); }
    // the compost bins and the pallet stack by the back fence
    blk(-9, Z(11.6), 2.4, 1.2, 1.15, 'wood', { walk: true }); pallet(9.2, Z(11.2), 0, 4, true);
    // a wheelbarrow and a gas can (looks; small colliders)
    B('paintRed', 1.1, 0.35, 0.7, -3.8, 0.55, Z(9.6), 0.15, 0, 0, true); CYL('tire', 0.22, 0.22, 0.12, 10, -3.3, 0.22, Z(9.6), 0, 0, Math.PI / 2, false); PZ(-3.8, 0, Z(9.6), 1.2, 0.75, 0.75);
    crate(3.8, Z(9.8), 1.0); crate(3.8, Z(10.9), 0.8);
    // the side gates: half-height panels that block the long fence lines
    blk(-11.8, Z(0.6), 2.6, 0.3, 1.15, 'wood', { walk: false }); blk(11.8, Z(0.6), 2.6, 0.3, 1.15, 'wood', { walk: false });
    hbxStringLights(-13.6, Z(9), 13.6, Z(9), 3.0);
  });
  hbxStringLights(-2, 2.2, -13.6, 9, 2.9); hbxStringLights(2, -2.2, 13.6, -9, 2.9);
  for (const [x, z] of [[-13.6, 9], [13.6, 9], [-13.6, -9], [13.6, -9]]) { blk(x, z, 0.16, 0.16, 3.1, 'wood', { noCol: true }); }
  barrelAt(-12.6, -12.6, 'blue'); barrelAt(12.6, 12.6, 'blue'); trashBin(12.8, -12.8); trashBin(-12.8, 12.8, 0, 'paintBlue');
  for (const [x, z] of [[-7.5, 7], [7.5, -7]]) lampLight(x, 2.8, z, 0xffc070, 0.5, 10);
  lampLight(-7.5, 1.4, 0, 0x60e0ff, 0.5, 5);
  // beyond the fence: the neighbours' roofs and trees (looks only)
  for (let i = 0; i < 8; i++) { const x = -21 + i * 6; blk(x, -27, 5, 5, 4.5 + (i % 3), 'brick', { noCol: true, noRay: true }); blk(x + 3, 27, 5, 5, 4 + ((i + 1) % 3), 'plasterOchre', { noCol: true, noRay: true }); }
}
defineMap({
  id: 'smokeshack', size: 'flash', hidden: true, hbOnly: true, name: 'THE SMOKE SHACK', place: 'A backyard grow, dusk', desc: 'HOT BOX: a potting shed in the middle of a backyard grow, four grow tents, a hot tub, fire pits and raised beds.',
  play: [-19.6, 19.6, -19.6, 19.6], arena: 24, build: buildSmokeShack,
  env: { top: 0x2a3a78, horizon: 0xff9a5a, fog: 0.012, sun: [-30, 14, 22], sunCol: 0xffa060, sunI: 1.0, skySun: 0xff9050, hemiSky: 0xa098c0, hemiGround: 0x4a3a28, exposure: 1.2 },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 18 }, { x: 0, z: -18 }],
    hp: [{ x: 0, z: 0 }, { x: -7.5, z: 3 }, { x: 7.5, z: -3 }, { x: -9, z: 8 }, { x: 9, z: -8 }],
    flags: [{ x: 0, z: 18.4 }, { x: 0, z: -18.4 }],
    sites: [{ x: -7.5, z: 2.5 }, { x: 7.5, z: -2.5 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 8, r: 8, y: 2 },
  navPts: [{ x: 0, z: 0 }, { x: -7.5, z: 2.5 }, { x: 7.5, z: -2.5 }, { x: 0, z: 17 }, { x: 0, z: -17 }, { x: -18.4, z: 4 }, { x: 18.4, z: -4 }, { x: -11.5, z: -9 }, { x: 11.5, z: 9 }],
  views: [[0, 3.6, 18.4, 0, 1.2, 0], [-18.6, 6.4, -18.6, 0, 0.6, 0], [18.8, 5.4, 4.5, -4, 0.8, -2], [0, 3.8, -18.4, 0, 1.6, 2]],
});

/* ---------------------------------------------------------------- THE ROLLING TRAY */
function buildRollingTray() {
  buildMap2Materials(); isleMaterials(); p176Mats(); hbxMats();
  floorQuad(0, 0, 42, 42, 0, 'hbxGravel', 7);
  for (const s of [-1, 1]) floorQuad(s * 6.5, 0, 0.5, 38, 0.006, 'paintYellow', 1);
  // the parapet round the roof
  for (const s of [-1, 1]) { blk(0, s * HBX_R, 41, 0.5, 1.15, 'concrete', { walk: false }); blk(s * HBX_R, 0, 0.5, 41, 1.15, 'concrete', { walk: false }); }
  for (const s of [-1, 1]) { blk(0, s * HBX_R, 41, 0.6, 0.08, 'metal', { y: 1.15, noCol: true }); blk(s * HBX_R, 0, 0.6, 41, 0.08, 'metal', { y: 1.15, noCol: true }); }
  hbxYard(['paintBlue', 'paintWhite', 'paintRed']);
  // ---- MID: the skylight (raised glass box, waist high) and the two vent rows either side
  blk(0, 0, 3.0, 4.6, 0.95, 'metal', { walk: true });
  B('hbxSky', 2.7, 0.05, 4.3, 0, 0.98, 0, 0, 0, 0, false);
  for (let i = -1; i <= 1; i++) B('metal', 2.8, 0.06, 0.06, 0, 1.01, i * 1.4, 0, 0, 0, false);
  lampLight(0, 0.6, 0, 0x8ac8ff, 0.5, 6);
  // the stair hut (west) and the water tank on legs (east)
  blk(-8.5, 0, 3.0, 3.4, 2.8, 'brick', { walk: false }); blk(-8.5, 0, 3.4, 3.8, 0.18, 'metal', { y: 2.8, noCol: true });
  B('p76Door', 0.06, 2.1, 1.0, -6.96, 1.05, 0, 0, 0, 0, false); lampLight(-6.7, 2.4, 0, 0xffd090, 0.4, 5);
  CYL('wood', 1.4, 1.4, 2.2, 18, 8.5, 2.9, 0, 0, 0, 0, true); CYL('dark', 1.45, 0.2, 0.8, 18, 8.5, 4.4, 0, 0, 0, 0, false);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { CYL('metal', 0.08, 0.08, 1.8, 6, 8.5 + dx, 0.9, dz, 0, 0, 0, true); PZ(8.5 + dx, 0, dz, 0.2, 1.8, 0.2); }
  blk(8.5, 0, 3.0, 3.0, 0.15, 'metal', { y: 1.75, noCol: true });   // the tank's platform (you walk under it)
  B('paintBlue', 0.6, 0.6, 0.6, 8.5, 0.3, 0, 0, 0, 0, true); PZ(8.5, 0, 0, 0.6, 0.6, 0.6, { walk: true });   // a pump box under it
  symZ((s, Z) => {
    // AC units in a staggered row
    for (const [x, z] of [[-4.2, 4.2], [4.2, 4.6]]) { hbxBox('hbxAC', 1.7, 1.25, 1.3, x, 0, Z(z)); CYL('dark', 0.45, 0.45, 0.06, 14, x, 1.28, Z(z), 0, 0, 0, false); PZ(x, 0, Z(z), 1.7, 1.25, 1.3, { walk: true }); }
    // vent stacks and pipes
    for (const x of [-1.6, 1.6]) { CYL('metal', 0.28, 0.28, 1.5, 10, x, 0.75, Z(6.6), 0, 0, 0, true); CYL('dark', 0.36, 0.36, 0.12, 10, x, 1.55, Z(6.6), 0, 0, 0, false); PZ(x, 0, Z(6.6), 0.56, 1.5, 0.56); }
    B('metal', 7, 0.18, 0.18, 0, 0.35, Z(8.3), 0, 0, 0, true); for (const x of [-3, 0, 3]) B('dark', 0.3, 0.35, 0.3, x, 0.18, Z(8.3), 0, 0, 0, false); PZ(0, 0, Z(8.3), 7, 0.5, 0.4, { walk: true });
    // the lounge corner: a couch and a low table (one corner per side)
    const lx = s > 0 ? 10.6 : -10.6;
    hbxBox('hbxCouch', 3.0, 0.5, 1.0, lx, 0, Z(10.8)); hbxBox('hbxCouch', 3.0, 0.9, 0.3, lx, 0, Z(11.4)); for (let i = -1; i <= 1; i++) B('hbxCushion', 0.9, 0.16, 0.8, lx + i, 0.56, Z(10.75), 0, 0, 0, false);
    PZ(lx, 0, Z(10.95), 3.0, 0.9, 1.3, { walk: true });
    blk(lx, Z(9.3), 1.4, 0.8, 0.42, 'wood', { walk: true }); hbxPlant(lx + 1.6, Z(9.1), 0, 1.1);
    // a satellite dish and crates on the other corner
    const cx = -lx; CYL('metal', 0.1, 0.1, 1.2, 6, cx, 0.6, Z(11.2), 0, 0, 0, true); CYL('paintWhite', 0.9, 0.1, 0.25, 16, cx, 1.35, Z(11.2), 0.9 * s, 0, 0, false); PZ(cx, 0, Z(11.2), 0.6, 1.3, 0.6);
    crate(cx + (s > 0 ? 2 : -2) * -1, Z(10.6), 1.1); crate(cx + (s > 0 ? 2 : -2) * -1, Z(11.7), 0.9);
    // side cover by the parapet
    blk(-12.2, Z(3.2), 1.0, 2.4, 1.1, 'metal', { walk: true }); blk(12.2, Z(3.2), 1.0, 2.4, 1.1, 'metal', { walk: true });
    lampLight(0, 2.6, Z(10), 0xff7ad8, 0.45, 9);
  });
  // the ROLLING TRAY sign on its frame along the east edge (faces the roof and the street)
  for (const z of [-3.5, 3.5]) { CYL('metal', 0.08, 0.08, 4.4, 6, 20.5, 2.2, z, 0, 0, 0, true); }
  B('dark', 0.2, 1.8, 8.4, 20.55, 4.2, 0, 0, 0, 0, false);
  batchAdd('hbxTraySign', new THREE.PlaneGeometry(8, 1.6), mat4(20.43, 4.2, 0, 0, -Math.PI / 2, 0), false);
  batchAdd('hbxTraySign', new THREE.PlaneGeometry(8, 1.6), mat4(20.67, 4.2, 0, 0, Math.PI / 2, 0), false);
  lampLight(18.5, 4, 0, 0xff5ad2, 0.8, 12); lampLight(-12, 3, 0, 0x8ac8ff, 0.35, 10);
  hbxSkyline(0, 0, 42, 18, 0.4);
  blk(0, 0, 140, 140, 0.1, 'asphalt', { y: -14, noCol: true, noRay: true });   // the street far below
}
defineMap({
  id: 'rollingtray', size: 'flash', hidden: true, hbOnly: true, name: 'THE ROLLING TRAY', place: 'A dispensary rooftop, night', desc: 'HOT BOX: a city rooftop round a glowing skylight, AC units, a water tank you can walk under and the neon sign.',
  play: [-19.6, 19.6, -19.6, 19.6], arena: 24, build: buildRollingTray,
  env: { top: 0x060818, horizon: 0x3a2a5a, fog: 0.011, sun: [30, 50, -30], sunCol: 0xa8b8ff, sunI: 0.8, skySun: 0x8a7ad0, hemiSky: 0x6a6aa8, hemiGround: 0x2a2028, exposure: 1.25, grade: { bloom: 0.36, th: 0.9 } },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 18 }, { x: 0, z: -18 }],
    hp: [{ x: 0, z: 2.8 }, { x: -8.5, z: 3 }, { x: 8.5, z: 0 }, { x: -10, z: -8 }, { x: 10, z: 8 }],
    flags: [{ x: 0, z: 18.4 }, { x: 0, z: -18.4 }],
    sites: [{ x: 8.5, z: 2.5 }, { x: -8.5, z: -2.8 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 8, r: 8, y: 2 },
  navPts: [{ x: 0, z: 3 }, { x: 8.5, z: 0 }, { x: -8.5, z: 2.6 }, { x: 0, z: 17 }, { x: 0, z: -17 }, { x: -18.4, z: 4 }, { x: 18.4, z: -4 }, { x: -12, z: -8 }, { x: 12, z: 8 }],
  views: [[0, 3.6, 18.4, 0, 1.2, 0], [-18.6, 6.4, -18.6, 0, 0.6, 0], [18.8, 5.4, 4.5, -4, 0.8, -2], [0, 3.8, -18.4, 0, 1.6, 2]],
});

/* ---------------------------------------------------------------- THE DRIVE-THRU */
function buildDriveThru() {
  buildMap2Materials(); isleMaterials(); hbxMats();
  floorQuad(0, 0, 56, 56, 0, 'asphalt', 8);
  // the drive lane round the kiosk, painted
  for (const s of [-1, 1]) { floorQuad(s * 3.4, 0, 0.18, 14, 0.008, 'paintWhite', 1); floorQuad(s * 8.2, 0, 0.18, 14, 0.008, 'paintWhite', 1); }
  for (let z = -5; z <= 5; z += 2.5) { floorQuad(-5.8, z, 0.6, 1.2, 0.009, 'paintYellow', 1); }
  floorQuad(0, 0, 6.4, 5.4, 0.006, 'concrete', 2);
  for (const s of [-1, 1]) { blk(0, s * HBX_R, 41, 0.5, 2.4, 'brick', { walk: false }); blk(s * HBX_R, 0, 0.5, 41, 2.4, 'brick', { walk: false }); }
  hbxYard(['paintRed', 'paintGreen', 'paintWhite']);
  // ---- MID: the order kiosk (x -2..2, z -1.6..1.6): service windows east / west, doors north / south
  const H = 2.9;
  wkZ(-2, -1.6, 1.6, H, 'paintWhite', [[0, 1.6, 0.95, 1.0]], { t: 0.2 }); wkZ(2, -1.6, 1.6, H, 'paintWhite', [[0, 1.6, 0.95, 1.0]], { t: 0.2 });
  wkX(-1.6, -2, 2, H, 'paintGreen', [[0, 1.35, 0, 2.15]], { t: 0.2 }); wkX(1.6, -2, 2, H, 'paintGreen', [[0, 1.35, 0, 2.15]], { t: 0.2 });
  blk(0, 0, 5.4, 4.4, 0.22, 'paintGreen', { y: H, noCol: true });       // the roof overhangs the windows
  blk(-1.5, 0, 0.6, 2.4, 0.95, 'wood', { walk: true }); blk(1.5, 0, 0.6, 2.4, 0.95, 'wood', { walk: true });   // the counters
  B('dark', 0.4, 0.3, 0.3, -1.5, 1.1, 0.6, 0, 0, 0, false); B('dark', 0.4, 0.3, 0.3, 1.5, 1.1, -0.6, 0, 0, 0, false);   // tills
  lampLight(0, 2.5, 0, 0xfff0d0, 0.55, 6);
  batchAdd('hbxThruSign', new THREE.PlaneGeometry(4, 1), mat4(0, H + 0.62, 2.24, 0, 0, 0), false);
  batchAdd('hbxThruSign', new THREE.PlaneGeometry(4, 1), mat4(0, H + 0.62, -2.24, 0, Math.PI, 0), false);
  B('dark', 4.2, 1.15, 0.1, 0, H + 0.62, 2.18, 0, 0, 0, false); B('dark', 4.2, 1.15, 0.1, 0, H + 0.62, -2.18, 0, 0, 0, false);
  // the queue: one car at each window, one waiting behind on the other side (mirrored)
  carWreck(-5.8, 0, false, 'paintRed'); carWreck(5.8, 0, false, 'paintWhite');
  symZ((s, Z) => {
    // the menu board and the pull-up sign
    for (const x of [-7.2, -4.4]) CYL('metal', 0.07, 0.07, 2.3, 6, x, 1.15, Z(5.4), 0, 0, 0, true);
    B('dark', 3.2, 1.6, 0.14, -5.8, 1.7, Z(5.4), 0, 0, 0, true); PZ(-5.8, 0.9, Z(5.4), 3.2, 1.6, 0.14);
    batchAdd('hbxMenu', new THREE.PlaneGeometry(3, 1.4), mat4(-5.8, 1.7, Z(5.4) + s * 0.08, 0, s > 0 ? 0 : Math.PI, 0), false);
    batchAdd('hbxStop', new THREE.PlaneGeometry(1.0, 0.4), mat4(5.8, 1.6, Z(5.2) + s * 0.03, 0, s > 0 ? 0 : Math.PI, 0), false);
    CYL('metal', 0.06, 0.06, 1.4, 6, 5.8, 0.7, Z(5.15), 0, 0, 0, false);
    // the height bar over the lane entry (looks only)
    for (const x of [3.2, 8.4]) blk(x, Z(8), 0.22, 0.22, 3.0, 'paintYellow', { walk: false });
    B('paintYellow', 5.4, 0.26, 0.2, 5.8, 3.0, Z(8), 0, 0, 0, true);
    // planters with hedges either side of the kiosk
    blk(0, Z(4.4), 3.6, 1.0, 0.7, 'brick', { walk: true }); for (let i = -1; i <= 1; i++) B('hbxPlant2', 1.0, 0.45, 0.8, i * 1.15, 0.92, Z(4.4), 0, i, 0, false);
    // bollards, barriers, bins
    for (const x of [-9.6, -10.6]) { CYL('paintYellow', 0.13, 0.13, 0.95, 8, x, 0.48, Z(8.4), 0, 0, 0, true); PZ(x, 0, Z(8.4), 0.28, 0.95, 0.28); }
    jersey(-10.5, Z(4), false); jersey(10.5, Z(4.4), false);
    trashBin(-12.6, Z(1.2)); trashBin(12.6, Z(1.2), 0, 'paintBlue');
    // the back corners: a delivery van and a stack of crates, the cart corral
    const vx = s > 0 ? 10.2 : -10.2;
    blk(vx, Z(10.8), 4.8, 2.0, 2.3, 'paintWhite', { walk: false }); blk(vx + (s > 0 ? -2.0 : 2.0), Z(10.8), 0.8, 2.0, 1.3, 'paintWhite', { y: 0.9, noCol: true });
    for (const dx of [-1.5, 1.5]) CYL('tire', 0.36, 0.36, 2.1, 12, vx + dx, 0.36, Z(10.8), Math.PI / 2, 0, 0, false);
    B('paintGreen', 2.4, 0.5, 0.02, vx, 1.6, Z(10.8) - s * 1.01, 0, 0, 0, false);
    const cx = -vx; crate(cx, Z(11.4), 1.2); crate(cx + (s > 0 ? -1.3 : 1.3) * -1, Z(11.4), 1.0); pallet(cx, Z(9.6), 0, 2, true);
    blk(0, Z(11), 3.6, 1.2, 1.0, 'metal', { walk: false, noDraw: true }); for (let i = 0; i < 4; i++) B('metal', 0.04, 1.0, 1.2, -1.7 + i * 1.13, 0.5, Z(11), 0, 0, 0, false); B('metal', 3.6, 0.04, 1.2, 0, 1.0, Z(11), 0, 0, 0, false);
    // side cover lanes
    blk(-11.5, Z(7.2), 2.6, 0.6, 1.1, 'concrete', { walk: false }); blk(11.5, Z(7.2), 2.6, 0.6, 1.1, 'concrete', { walk: false });
    lampPost(s > 0 ? -12.8 : 12.8, Z(12.8), 0, 5.5);
  });
  // flat-roofed shops over the walls (looks only)
  for (let i = 0; i < 7; i++) { const x = -18 + i * 6; blk(x, -24, 5.6, 6, 5 + (i % 2) * 2, i % 2 ? 'plaster' : 'plasterOchre', { noCol: true, noRay: true }); blk(x, 24, 5.6, 6, 4.5 + ((i + 1) % 2) * 2, i % 2 ? 'brick' : 'plasterRose', { noCol: true, noRay: true }); }
  for (let i = 0; i < 6; i++) { const z = -15 + i * 6; blk(-24, z, 6, 5.6, 4 + (i % 3), 'plaster', { noCol: true, noRay: true }); blk(24, z, 6, 5.6, 4.5 + ((i + 2) % 3), 'plasterOchre', { noCol: true, noRay: true }); }
}
defineMap({
  id: 'drivethru', size: 'flash', hidden: true, hbOnly: true, name: 'THE DRIVE-THRU', place: 'A dispensary drive-thru, noon', desc: 'HOT BOX: the order kiosk in the middle, cars queued at both windows, menu boards, planters and a delivery van in the corners.',
  play: [-19.6, 19.6, -19.6, 19.6], arena: 24, build: buildDriveThru,
  env: { top: 0x3a78d8, horizon: 0xc8e0f0, fog: 0.007, sun: [12, 60, 18], sunCol: 0xfff2d8, sunI: 1.35, skySun: 0xfff0c0, hemiSky: 0xb8d0f0, hemiGround: 0x6a6258, exposure: 1.05 },
  grass: { count: 0 }, spawnMaxY: 0.5,
  layout: {
    spawn: [{ x: 0, z: 18 }, { x: 0, z: -18 }],
    hp: [{ x: 0, z: 0 }, { x: -10, z: 0 }, { x: 10, z: 0 }, { x: -6, z: 9 }, { x: 6, z: -9 }],
    flags: [{ x: 0, z: 18.4 }, { x: 0, z: -18.4 }],
    sites: [{ x: -10, z: 1 }, { x: 10, z: -1 }].map((p, i) => Object.assign(p, { n: 'AB'[i] })),
  },
  menu: { x: 0, z: 8, r: 8, y: 2 },
  navPts: [{ x: 0, z: 0 }, { x: -10, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 17 }, { x: 0, z: -17 }, { x: -18.4, z: 4 }, { x: 18.4, z: -4 }, { x: -6, z: 9 }, { x: 6, z: -9 }],
  views: [[0, 3.6, 18.4, 0, 1.2, 0], [-18.6, 6.4, -18.6, 0, 0.6, 0], [18.8, 5.4, 4.5, -4, 0.8, -2], [0, 3.8, -18.4, 0, 1.6, 2]],
});
window.HBX_GET = () => ({ maps: HBX_MAPS.slice(), modes: ['hbx', 'ohbx'] });
