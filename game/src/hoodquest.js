/* ================================================================== LULLABY LANE: the puzzles
   Ten chapters, each one something ordinary a street does: get the lights on, take in the empties, hide and seek, a music
   box, a house viewing, a circle in the night, the pint order, a bell on a counter, green milk, one last round.
   How it works: everything that can be used is an entry in HQ.list {id, at, r, on(), txt(), use()}. What has happened is
   only ever a set of flags (ZS.flags); hqSync() makes the street match the flags, so a co-op friend who joins late sees the
   same street. Things that are not kept (a bell rung, a kettle put on, a wheel turned) go to everyone as events (hqSend).
   Every game deals the secrets again from HQ.seed: where things hide, the tune, the pint order, which wheels, which tanks. */
const HQ_HOUSES = [1, 2, 3, 4, 5, 7], HQ_NOTE = { 1: 392, 2: 440, 3: 523.25, 4: 587.33, 5: 659.25, 7: 329.63, 6: 233.08 };
const HQ_AIR = [523.25, 440, 392, 440, 523.25, 587.33, 523.25, 392, 440, 392, 329.63];                                   // the lullaby itself (ours)
const HQ_RUN = 75, HQ_ROUND = 170, HQ_RING = { x: 0, z: -20, y: HD_Y, r: 9, secs: 50 };
const HQ_TANKS = [-30, -33.2, -36.4, -39.6];
const hqBell = n => hsAt(n, n === 1 || n === 4 ? -0.05 : 3.55, -0.13, HD_F + 1.2), hqStep = n => hsAt(n, n === 1 || n === 4 ? -2.0 : 1.55, -0.55, 0);
const hqStove7 = () => hsAt(7, -1.18, 2.55, HD_F + 0.92);

/* ---------- which chapter, which part of it, and how far */
function hlChapter() {
  return !zsHas('power') ? 0 : !zsHas('hbook') ? 1 : !zsHas('hr5') ? 2 : !zsHas('hsong') ? 3 : !zsHas('hroutine') ? 4 : !zsHas('hring') ? 5 : !zsHas('hvalve') ? 6 : !zsHas('blood') ? 7 : !zsHas('hcook') ? 8 : !zsHas('hend') ? 9 : 10;
}
const hqGen = () => { let g = 0; while (zsHas('hlf' + g)) g++; return g; };
const hqWet = () => hqNum('hwat', [1, 2, 3]), hqPass = () => hqNum('hpass', [1, 2, 3, 4]);
const hqLap = () => ZS.cook < 0 ? -1 : clamp(ZS.cook * 4 - hqPass(), 0, 1);                       // how far round the ember is this time; 1 = it is waiting for you
const hqWants = () => ZS.cook >= 0.33 && !zsHas('hin1') ? 1 : ZS.cook >= 0.66 && zsHas('hin1') && !zsHas('hin2') ? 2 : 0;      // what the pan is waiting for
function hlSub() {
  switch (zsChapterNow()) {
    case 1: return zsHas('hfloat') ? 2 : hqNum('hb', HQ_HOUSES) === 6 ? 1 : 0;
    case 3: return zsHas('hwind') ? 1 : 0;
    case 4: return zsHas('hscreen') ? 2 : hqAll('hm1', 'hm2', 'hm3', 'hm4') ? 1 : 0;
    case 5: return ZS.cook >= 0 ? 1 : 0;
    case 7: return HQ.keys ? 2 : zsHas('hbell') ? 1 : 0;
    case 8: return !zsHas('hseed') ? 0 : !zsHas('hplant') ? 1 : !zsHas('hleaf') ? 2 : !zsHas('hhoney') ? 3 : !zsHas('hmilk') ? 4 : 5;
    case 9: return zsHas('hdawn') ? 1 : 0;
  }
  return 0;
}
function hlCount() {
  const c = zsChapterNow(), s = hqSub();
  if (c === 0) return [hqNum('h', ['gas', 'plug']), 2];
  if (c === 1 && !s) return [hqNum('hb', HQ_HOUSES), 6];
  if (c === 2) return [hqNum('hr', [1, 2, 3, 4, 5]), 5];
  if (c === 3 && s) return [HQ.prog || 0, HQ.tune.length];
  if (c === 4 && !s) return [hqNum('hm', [1, 2, 3, 4]), 4];
  if (c === 4 && s === 2) return [hqRunning(), 4];
  if (c === 5 && hqPass()) return [hqPass(), 4];
  if (c === 8 && s === 2) return [hqWet(), 3];
  if (c === 9 && !s && HQ.left > 0) return [hqNum('hl' + hqGen() + '_', [1, 2, 3, 4, 5, 6, 7]), 7];
  return null;
}
const hqRunning = () => [1, 2, 4, 5].filter(n => HQ.run[n] > 0).length;
// the bar under the top edge: holding a spot, or the time left on the last round
function hlBar() {
  if (ZS.cook >= 0 && ZS.cook < 1) { if (zsChapterNow() === 5) return hqLap() >= 0.98 ? { t: 'IT HAS STOPPED', k: 1 } : null; return { t: HQ.spill > 0 ? 'IT BOILED OVER' : hqWants() ? 'THE PAN IS WAITING' : HQ.heat < 0.42 ? 'BARELY WARM' : HQ.heat < 0.76 ? 'A SLOW STEAM' : 'IT IS CLIMBING', k: ZS.cook }; }
  if (HQ.left > 0 && zsChapterNow() === 9 && !zsHas('hdawn')) return { t: 'BEFORE IT GETS LIGHT · ' + Math.ceil(HQ.left), k: HQ.left / HQ_ROUND };
  return null;
}

/* ---------- little builders */
function hqBottle(g, x, y, z, milk = 1) {                                                            // a pint bottle: 0 empty, 1 milk
  g.put(new THREE.LatheGeometry([[0.001, 0], [0.036, 0], [0.038, 0.02], [0.038, 0.12], [0.03, 0.155], [0.018, 0.185], [0.018, 0.215], [0.022, 0.222], [0.001, 0.222]].map(p => new THREE.Vector2(p[0], p[1])), 14), HQ.mats.glass, x, y, z);
  if (milk) g.put(hqCyl(0.034, 0.034, 0.13, 12), 'hdMilk', x, y + 0.075, z); g.put(hqCyl(0.021, 0.021, 0.01, 10), 'steel', x, y + 0.223, z);
}

/* ---------- things that shut a way until the story opens it (never for sale) */

/* ---------- a new game: deal the secrets, put everything in its place */
function hlBuild(R, deal, pick) {
  Object.assign(HQ, { run: {}, pow: 0, wet: undefined, walkEnd: 0, lapN: -1, lapT: 0, heat: 0, flame: 0, spill: 0, farT: 12, valves: [], walkers: [], puddles: [], bottles: [], porch: [], prog: 0, tuneT: 0, left: 0, stir: 0, keys: null, inv: 0, bossT: 0, dawn: 0, wetRound: 99, blink: {}, gnomes: new Set(), hooped: false, hum: 2, walkT: -1, look: null });
  HQ.where = {}; for (const n of HQ_HOUSES) HQ.where[n] = pick(HQ_EMPTY[n]);
  HQ.mats = HQ.mats || { glass: new THREE.MeshStandardMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1 }), red: hqM(0xb8281e, 0.35), brass: hqM(0xb58a3c, 0.3, { metalness: 0.85 }), fur: hqM(0xd9c6ac, 1), ear: hqM(0xd99a9a, 1), skin: hqM(0xc9b4a4, 0.8), gown: [0x7f9cc4, 0xc98a9c, 0x8fb08a, 0xcfae72, 0x9a86bc, 0x6fa7a8].map(c => hqM(c, 0.95, { side: THREE.DoubleSide })), hair: [0x5a4a3c, 0x9a948c, 0x2c2622, 0x8a6a42].map(c => hqM(c, 1)), dark: hqM(0x17181b, 0.6), purple: new THREE.MeshStandardMaterial({ color: 0x4a1a70, emissive: C(0x7a2cff), emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.8 }) };
  HQ.pints = { 1: 2 + ((R() * 3) | 0), 2: 3 + ((R() * 4) | 0), 3: 2 + ((R() * 2) | 0), 4: 1 + ((R() * 2) | 0), 5: 2 + ((R() * 5) | 0), 7: 0 };
  HQ.tune = []; while (HQ.tune.length < 5) { const n = pick(HQ_HOUSES); if (n !== HQ.tune[HQ.tune.length - 1]) HQ.tune.push(n); }
  HQ.vh = deal([1, 2, 3, 4, 5], 3); HQ.lit = deal([1, 2, 3], 2);
  // the lamps: the map's own list (gfxlight.js), one porch lamp remembered for every house
  const lamps = typeof GL !== 'undefined' ? GL.lamps : []; for (const L of lamps) L.kind = 0;
  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    const p = hsAt(n, n === 1 || n === 4 ? -0.15 : 3.5, -0.12, 2.2); let best = null, bd = 3.2; for (const L of lamps) { const d = Math.hypot(L.l.position.x - p.x, L.l.position.z - p.z) + Math.abs(L.l.position.y - p.y); if (d < bd) { bd = d; best = L; } }
    const m = new THREE.Mesh(hqBall(0.115), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: C(0xffc26a), emissiveIntensity: 0, roughness: 0.4 })); m.position.set(p.x, p.y, p.z); scene.add(m); HQ.stuff.push(m); if (best) best.hqPorch = n; HQ.porch[n] = { m, L: best };
  }
  if (!ZS.off) { hqStreet(R, deal); hqInside(); hqBelow(); hqLater(); hqExtras(); }
  hqLampPools(); hqLights();
}
/* the light the street lamps throw: a pool on the road and a faint cone in the damp air. Pictures, not real lights, so all eight cost next to nothing */
function hqLampPools() {
  const pool = hqCanvas(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,190,110,.85)'); r.addColorStop(0.35, 'rgba(255,170,90,.42)'); r.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }).t;
  const cone = hqCanvas(8, 64, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,200,130,.5)'); r.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }).t;
  const mk = (t, o) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: o, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  HQ.pool = { ground: mk(pool, 0), air: mk(cone, 0) };
  const gA = new THREE.PlaneGeometry(13, 13), gB = new THREE.CylinderGeometry(0.16, 2.6, 4.7, 20, 1, true);
  for (const [x, z, q, lit] of HD_LAMPS) {
    if (!lit) continue; const [lx, lz] = P2(x, z, 0, q).at(0, 0.92);
    const a = new THREE.Mesh(gA, HQ.pool.ground), b = new THREE.Mesh(gB, HQ.pool.air); a.rotation.x = -Math.PI / 2; a.position.set(lx, HD_Y + 0.17, lz); b.position.set(lx, HD_Y + 2.5, lz);
    for (const m of [a, b]) { m.castShadow = m.receiveShadow = false; m.renderOrder = 2; m.raycast = () => {}; scene.add(m); HQ.stuff.push(m); }
  }
}
function hlClear() {
  HQ.pool = null; for (const g of HQ.walkers.map(w => w.g).concat(HQ.puddles.map(p => p.m), HQ.bottles.map(b => b.m))) scene.remove(g);
  HQ.walkers = []; HQ.puddles = []; HQ.bottles = []; HQ.porch = [];
  HQ.ember = null; HQ.railK = 0; if (MAT.hdGrow) MAT.hdGrow.emissiveIntensity = 1.7;
  if (MAT.hdWarm) { MAT.hdWarm.emissiveIntensity = 1.5; MAT.hdCold.emissiveIntensity = 1.2; }
  if (HQ.dawn > 0 && MAPS[curMap]) { HQ.dawn = 0; try { applyEnv(MAPS[curMap].env); } catch (e) {} }
}

/* ---------- the empties: nobody on this lane throws a good bottle away. Two places in every house, one of them used */
const HQ_EMPTY = {
  1: [{ at: { x: -42.6, y: HD_Y + 0.05, z: 27.6 }, t: 'MILK BOTTLES · THERE IS A CUTTING ROOTING IN EACH OF THEM', s: 'the cuttings can go in the sink', k: 'cut' }, { at: hsAt(1, -4.45, 3.75, HD_F + 0.45), t: 'MILK BOTTLES · ONE OF THEM HAS GROWN A STEM AND A BOWL', s: 'it still smells of last weekend', k: 'bong' }],
  2: [{ at: hsAt(2, -3.3, 5.6, HD_F + 0.78), t: 'MILK BOTTLES · ONE OF THEM HAS A STEM AND A BOWL IN IT', s: 'the water could do with changing', k: 'bong' }, { at: hsAt(2, -4.6, 9.6, HD_F + 0.78), t: 'MILK BOTTLES · FULL OF ROACHES AND LOLLY STICKS', s: 'somebody was saving those for something', k: 'ash' }],
  3: [{ at: hsAt(3, -4.4, 0.42, HD_F + 0.91), t: 'MILK BOTTLES · FLOWERS IN ALL BUT ONE', s: 'the flowers are fresher than the milk', k: 'flower' }, { at: hsAt(3, -5.1, 11.35, HD_F + 0.88), t: 'MILK BOTTLES · DRYING UPSIDE DOWN ON THE MACHINE', s: 'washed twice, by the look of them', k: 'dry' }],
  4: [{ at: hsAt(4, 3.4, 4.3, HD_F + 0.78), t: 'MILK BOTTLES · HALF FULL OF HONEY AND SOMETHING GREEN', s: 'sticky', k: 'honey' }, { at: hsAt(4, 1.12, 4.8, HD_F + 0.9), t: 'MILK BOTTLES · A CLOCK SPRING IN EVERY ONE', s: 'he can find another jar', k: 'ash' }],
  5: [{ at: hsAt(5, 0.95, 4.6, HD_F + 0.95), t: 'MILK BOTTLES · FILLED TO DIFFERENT HEIGHTS, IN A ROW', s: 'she had tuned them', k: 'tune' }, { at: hsAt(5, -2.4, 0.42, HD_F + 0.91), t: 'MILK BOTTLES · FEATHERS AND A METRONOME KEY IN THEM', s: 'one each', k: 'ash' }],
  7: [{ at: hsAt(7, -4.4, -0.55), t: 'MILK BOTTLES · THE ONLY ONES THAT WERE PUT OUT PROPERLY', s: 'rinsed, and in a straight line', k: '' }, { at: hsAt(7, 5.2, -0.6), t: 'MILK BOTTLES · THE ONLY ONES THAT WERE PUT OUT PROPERLY', s: 'rinsed, and in a straight line', k: '' }],
};
function hqEmptyLook(g, n, w) {      // what the house has been using them for
  const N = Math.min(4, Math.max(2, HQ.pints[n])); for (let i = 0; i < N; i++) {
    const x = (i - (N - 1) / 2) * 0.1, z = (i % 2) * 0.05, k = w.k; if (k === 'dry') { const b = new THREE.Group(); b.put = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? MAT[m] : m); o.position.set(px, py, pz); b.add(o); return o; }; hqBottle(b, 0, 0, 0, 0); b.rotation.x = Math.PI; b.position.set(x, 0.225, z); g.add(b); continue; }
    hqBottle(g, x, 0, z, 0); if (k === 'cut') { g.put(hqCyl(0.034, 0.034, 0.08), 'hdWater', x, 0.05, z); g.put(hqCyl(0.005, 0.005, 0.3, 5), 'hdGreen', x, 0.25, z, 0.05); for (let f = 0; f < 7; f++) g.put(hqBox(0.018, 0.002, 0.11), 'hdBud', x + Math.sin(f * 0.9) * 0.05, 0.36 + (f % 3) * 0.025, z + Math.cos(f * 0.9) * 0.05, -0.3, f * 0.9); }
    if (k === 'bong' && !i) { g.put(hqCyl(0.034, 0.034, 0.05), 'hdWater', x, 0.035, z); g.put(hqCyl(0.008, 0.008, 0.13, 8), 'hdCopper', x - 0.05, 0.12, z, 0, 0, 0.8); g.put(hqCyl(0.022, 0.01, 0.035, 10), 'hdCopper', x - 0.1, 0.17, z); g.put(hqBall(0.014, 6), 'hdBud', x - 0.1, 0.185, z); }
    if (k === 'ash') for (let f = 0; f < 5; f++) g.put(hqCyl(0.005, 0.006, 0.05, 6), ['hdMilk', 'hdCork', 'hdCopper'][(f + i) % 3], x + Math.cos(f * 1.3) * 0.016, 0.03 + f * 0.012, z + Math.sin(f * 1.3) * 0.016, f, 0, f * 0.7);
    if (k === 'flower' && i < N - 1) { g.put(hqCyl(0.004, 0.004, 0.22, 5), 'hdGreen', x, 0.27, z, 0, 0, i * 0.1); g.put(hqBall(0.03, 8), i % 2 ? 'hdPink' : 'hdDoorY', x - i * 0.01, 0.39, z); }
    if (k === 'honey') { g.put(hqCyl(0.034, 0.034, 0.07), 'hdHoney', x, 0.045, z); g.put(hqBall(0.018, 6), 'hdBud', x, 0.09, z); } if (k === 'tune') g.put(hqCyl(0.034, 0.034, 0.03 + i * 0.03), 'hdWater', x, 0.022 + i * 0.015, z);
  }
}

/* ---------- above ground: petrol, the spark plug, empties, the float, the rabbit, the porches */
function hqStreet(R, deal) {
  const mt = HQ.mats, Y = HD_Y;
  { const [x, z, y] = [[-43.4, 26.4, Y + 0.05], [-34.7, 36.9, Y], [30.9, 27.4, Y]][(R() * 3) | 0], g = hqG(x, y, z, 0.5);          // a jerry can
    g.put(hqBox(0.34, 0.4, 0.16), mt.red, 0, 0.21, 0); g.put(hqBox(0.24, 0.26, 0.17), hqM(0x8e1c14, 0.4), 0, 0.2, 0); for (const u of [-0.08, 0, 0.08]) g.put(hqBox(0.02, 0.07, 0.03), mt.red, u, 0.46, 0); g.put(hqBox(0.22, 0.02, 0.03), mt.red, 0, 0.5, 0); g.put(hqCyl(0.03, 0.03, 0.08), 'steel', 0.13, 0.44, 0, 0, 0, -0.5);
    hqAdd('hgas', { x, y, z }, { g, on: () => !zsHas('hgas'), txt: 'A PETROL CAN · HALF FULL · PRESS # TO TAKE IT', use: () => hqTake('hgas', 'A PETROL CAN', 'about an hour in it') }); }
  { const p = [hsAt(1, 4.95, 0.42, HD_F + 0.92), hsAt(2, -2.62, 5.6, HD_F + 0.78), hsAt(1, 3.3, 4.6, HD_F + 0.78)][(R() * 3) | 0], g = hqG(p.x, p.y, p.z);     // a jar of buds with a spark plug in it
    g.put(hqCyl(0.06, 0.06, 0.15, 18), mt.glass, 0, 0.08, 0); g.put(hqCyl(0.062, 0.062, 0.025, 18), 'steel', 0, 0.165, 0); for (let i = 0; i < 11; i++) g.put(new THREE.DodecahedronGeometry(0.018), i % 4 ? 'hdBud' : 'hdGreen', Math.cos(i * 1.7) * 0.032, 0.025 + (i / 4 | 0) * 0.036, Math.sin(i * 1.7) * 0.032, i, i * 2, 0); g.put(hqCyl(0.009, 0.009, 0.06, 8), 'hdMilk', 0.01, 0.06, 0.03, 0.3, 0, 0.5); g.put(hqCyl(0.012, 0.012, 0.025, 6), 'steel', 0.02, 0.03, 0.035, 0.3, 0, 0.5);
    hqAdd('hplug', p, { g, on: () => !zsHas('hplug'), txt: 'A JAR OF BUDS · ONE OF THEM IS A SPARK PLUG · PRESS # TO PICK IT OUT', use: () => hqTake('hplug', 'A SPARK PLUG', 'it smells wonderful') }); }
  { const g = hqG(16.3, Y + 0.03, 38.55); hqSolid(16.3, 38.55, 0.95, 0.6, Y, 0.85);                      // the generator
    g.put(hqBox(0.62, 0.36, 0.44), 'hdBlack', 0, 0.42, 0); g.put(hqBox(0.42, 0.16, 0.4), mt.red, -0.06, 0.68, 0); g.put(hqCyl(0.045, 0.045, 0.03), 'steel', -0.06, 0.775, 0); g.put(hqCyl(0.15, 0.15, 0.1, 18), 'steel', 0.37, 0.42, 0, 0, 0, Math.PI / 2); g.put(hqCyl(0.11, 0.11, 0.02, 18), 'hdBlack', 0.43, 0.42, 0, 0, 0, Math.PI / 2); g.put(hqBox(0.2, 0.2, 0.03), 'hdMilk', -0.12, 0.42, 0.235); for (const u of [-0.17, -0.07]) g.put(hqCyl(0.03, 0.03, 0.02, 10), 'hdBlack', u, 0.43, 0.255, Math.PI / 2);
    for (const s of [-1, 1]) { for (const u of [-1, 1]) g.put(hqCyl(0.02, 0.02, 0.76, 8), 'steel', u * 0.42, 0.4, s * 0.27); g.put(hqCyl(0.02, 0.02, 0.86, 8), 'steel', 0, 0.78, s * 0.27, 0, 0, Math.PI / 2); g.put(hqCyl(0.02, 0.02, 0.86, 8), 'steel', 0, 0.08, s * 0.27, 0, 0, Math.PI / 2); } HQ.genLamp = g.put(hqBall(0.018, 8), hqGlow(0xff3020, 1.5), -0.02, 0.5, 0.255); HQ.gen = g;
    hqAdd('gen', { x: 16.3, y: Y, z: 38.9 }, { r: 1.9, glint: 0, on: () => !zsHas('power'), txt: () => !zsHas('hgas') ? 'A GENERATOR · THE TANK IS DRY' + (zsHas('hplug') ? '' : ' AND SOMEBODY TOOK THE SPARK PLUG OUT') : !zsHas('hplug') ? 'A GENERATOR · THERE IS A HOLE WHERE THE SPARK PLUG GOES' : 'A GENERATOR · PRESS # TO PULL THE CORD', use: () => { if (!hqAll('hgas', 'hplug')) return; zsFlag('power'); zsCheckChapter(); } }); }
  // the empties. Clean rings on the doorsteps say how many stood there; the bottles themselves have gone indoors
  for (const n of HQ_HOUSES) {
    const st = hqStep(n); st.y = groundAt(st.x, st.z, Y + 1.2); if (n !== 7) { const m = hqG(st.x, st.y + 0.006, st.z, n); for (let i = 0; i < HQ.pints[n]; i++) { const o = m.put(new THREE.RingGeometry(0.03, 0.04, 20), HQ.mats.ring || (HQ.mats.ring = hqM(0xe8e8de, 0.9, { transparent: true, opacity: 0.6 })), (i % 3 - 1) * 0.11, 0, (i / 3 | 0) * 0.11, -Math.PI / 2); o.castShadow = false; } }
    const w = HQ.where[n], p = Object.assign({}, w.at); if (n === 7) p.y = groundAt(p.x, p.z, Y + 1.2); const g = hqG(p.x, p.y, p.z, n === 7 ? 0 : n); hqEmptyLook(g, n, w);
    hqAdd('hb' + n, Object.assign({}, p, { y: n === 1 && w.k === 'cut' ? p.y : n === 7 ? p.y : Y + HD_F }), { g, r: 1.5, on: () => zsHas('power') && !zsHas('hb' + n), show: () => !zsHas('hb' + n), txt: w.t + ' · PRESS #', use: () => hqTake('hb' + n, 'EMPTIES', w.s) }); }
  { const g = hqG(-0.18, Y + 0.7, 40.21); for (const [u, v] of [[-0.12, -0.12], [0, -0.12], [0.12, -0.12], [-0.12, 0.1], [0, 0.1], [0.12, 0.1]]) hqBottle(g, u, 0.02, v, 0);
    hqAdd('hfloat', { x: 1.1, y: Y, z: 40.2 }, { g, r: 1.8, glint: 0, on: () => zsHas('power') && !zsHas('hfloat'), show: () => zsHas('hfloat'), txt: () => { const k = hqNum('hb', HQ_HOUSES); return k < 6 ? `THE MILK FLOAT · ONE CRATE HAS NOTHING IN IT${k ? ` · ${k} OF 6 SETS IN YOUR BAG` : ''}` : 'THE MILK FLOAT · PRESS # TO PUT THE EMPTIES BACK'; }, use: () => { if (hqNum('hb', HQ_HOUSES) === 6) { hqTake('hfloat', 'EVERY SLOT IN THE CRATE IS FULL', 'something in the cab goes click'); } } }); }
  { const g = hqG(0.25, Y + 1.18, 41.35, 0), b = hqCanvas(512, 360, hqBookPage); g.put(hqBox(0.36, 0.03, 0.26), 'leatherBrown' in MAT ? 'leatherBrown' : 'wood', 0, 0, 0, -0.5); g.put(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshStandardMaterial({ map: b.t, roughness: 0.9 }), 0, 0.018, 0.005, -Math.PI / 2 - 0.5 + Math.PI, Math.PI, Math.PI); HQ.bookC = b.c;
    hqAdd('hbook', { x: 0.7, y: Y, z: 41.6 }, { g, r: 1.8, on: () => zsHas('hfloat') && (!zsHas('hend') || zsHas('hsmoke')), txt: () => HQ.sheet ? '' : `THE DELIVERY BOOK · PRESS # TO ${zsHas('hbook') ? 'READ IT AGAIN' : 'READ IT'}`, use: () => { hqSheet(b.c, { x: 0.7, z: 41.6 }); if (zsFlag('hbook')) zsCheckChapter(); } }); }
  // hide and seek: four places, then her own chair
  const spots = [hsAt(1, -3.6, 7.6), { x: -31, y: Y, z: 5 }, { x: -33.6, y: Y, z: -31 }, hsAt(5, 2.4, 3.6, HD_U), hsAt(2, 2.2, 3.6, HD_U), hsAt(4, -2.4, 7.8), { x: 35, y: Y + 0.22, z: 11.4 }, { x: -31.7, y: Y, z: 27.6 }, { x: -39.9, y: Y, z: 3.2 }];
  const hide = deal(spots, 4).concat([hsAt(3, 2.3, 1.12, HD_U + 0.46)]); HQ.hide = hide;
  hide.forEach((p, i) => { const id = 'hr' + (i + 1); if (i < 4) p.y = groundAt(p.x, p.z, p.y + 0.6); const g = hqG(p.x, p.y, p.z, i * 1.3); hqRabbit(g); const b = hqBalloon(g, 0.16, 0, 0);
    hqAdd(id, p, { g, r: 1.7, bal: b, on: () => zsHas('hbook') && !zsHas(id) && (i === 0 || zsHas('hr' + i)), txt: 'A TOY RABBIT WITH A BALLOON TIED TO ITS WRIST · PRESS #', use: () => hqRabbitFound(i) }); });
  // doorbells
  for (const n of [1, 2, 3, 4, 5, 6, 7]) { const p = hqBell(n), g = hqG(p.x, p.y, p.z, hdFace(n, 'F') * Math.PI / 2); g.put(hqBox(0.09, 0.14, 0.015), mt.brass, 0, 0, 0); g.put(hqCyl(0.024, 0.024, 0.02, 14), 'hdMilk', 0, 0, 0.012, Math.PI / 2);
    hqAdd('bell' + n, Object.assign({}, p, { y: Y + HD_F }), { g, r: 1.15, glint: 0, on: () => zsHas('power') && !zsHas('hdawn'), show: () => true, txt: `NO. ${n} · PRESS # TO RING THE BELL`, use: () => { if (NOW - (HQ.rang || 0) > 0.5) { HQ.rang = NOW; hqSend('b' + n, p); } } }); }
}
// the book in the cab: seven lines in pencil, one of them crossed out
function hqBookPage(g, w, h) {
  g.fillStyle = '#f1e9d2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,90,50,.16)'; g.fillRect(w / 2 - 6, 0, 12, h); g.strokeStyle = 'rgba(70,110,150,.35)'; g.lineWidth = 1; for (let y = 58; y < h - 10; y += 36) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); }
  g.fillStyle = '#2f3a52'; g.font = '26px "Segoe Print","Bradley Hand",cursive'; g.fillText('No.', 26, 40); g.fillText('Pts', 150, 40); g.fillText('4.20', 330, 40); g.font = '28px "Segoe Print","Bradley Hand",cursive';
  for (let n = 1; n <= 7; n++) { const y = 50 + n * 36; g.fillText(String(n), 34, y); if (n === 6) { g.fillText('–', 160, y); continue; } if (n === 7) { g.fillText('mine', 146, y); continue; } g.fillText(String(HQ.pints[n]), 160, y); g.font = '20px "Segoe Print","Bradley Hand",cursive'; if (n === 3) g.fillText('(1 small)', 200, y); g.font = '28px "Segoe Print","Bradley Hand",cursive'; }
  g.strokeStyle = '#2f3a52'; g.lineWidth = 2; for (let n = 1; n <= 5; n++) for (let i = 0; i < 14; i++) { const x = 330 + i * 11, y = 50 + n * 36; if (n === 3 && i > 11) continue; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x - 3, y); g.stroke(); }
}
function hqRabbit(g, s = 1) {
  const mt = HQ.mats, a = (geo, mat, x, y, z, ...r) => { const m = g.put(geo, mat, x * s, y * s, z * s, ...r); m.scale.multiplyScalar(s); return m; };
  const body = a(hqBall(0.085), mt.fur, 0, 0.09, 0); body.scale.y *= 1.15; a(hqBall(0.066), mt.fur, 0, 0.215, 0.005); for (const e of [-1, 1]) { const ear = a(hqCyl(0.012, 0.022, 0.14, 8), mt.fur, e * 0.03, 0.33, -0.005, 0, 0, e * -0.16); ear.scale.z *= 0.5; a(hqBall(0.028, 8), mt.fur, e * 0.055, 0.03, 0.07); a(hqCyl(0.014, 0.02, 0.09, 8), mt.fur, e * 0.09, 0.12, 0.02, 0, 0, e * 0.7); a(hqBall(0.009, 8), mt.dark, e * 0.026, 0.225, 0.062); }
  a(hqBall(0.008, 6), mt.ear, 0, 0.205, 0.07); a(hqBox(0.05, 0.05, 0.008), 'hdDoorB', 0.03, 0.09, 0.088);
}
function hqBalloon(g, x, y, z) {
  const b = new THREE.Group(); b.position.set(x, y, z); const m = new THREE.Mesh(hqBall(0.17, 18), HQ.mats.balloon || (HQ.mats.balloon = new THREE.MeshStandardMaterial({ color: 0xc01818, roughness: 0.22, emissive: C(0x500404), emissiveIntensity: 0.7 }))); m.scale.y = 1.18; m.position.y = 1.35; b.add(m);
  const k = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.04, 8), HQ.mats.balloon); k.position.y = 1.14; b.add(k); const s = new THREE.Mesh(hqCyl(0.003, 0.003, 1.0, 4), MAT.hdMilk); s.position.y = 0.63; b.add(s); b.userData.ball = m; g.add(b); return b;
}
const HQ_SEEK = [
  [['sparks', 'Gotcha! ... Oh. It is a toy. It is a little toy rabbit. Its paw is still warm.'], ['tank', 'Warm from what?']],
  [['smokes', 'I put it down over there. I put it DOWN over there, man.'], ['doc', 'So did I.']],
  [['tank', 'Somebody small is moving that thing around.'], ['sparks', 'Then they are not scared of us! That is good! That is good, right?']],
  [['doc', 'There is a stitch in its side. Somebody opened it up and sewed something in. Quite neatly.'], ['smokes', 'I am not cutting open a rabbit.']],
  [['doc', 'Her chair. That is where it was going all along.'], ['tank', 'The stitches are out. There is a key.'], ['smokes', 'Okay. Okay, you win, kid. Come out.'], ['sparks', '... She is not going to come out, is she.']],
];
function hqRabbitFound(i) {
  if (!zsFlag('hr' + (i + 1))) return;
  try { sfx.pickup(); [523, 659, 784].forEach((f, k) => setTimeout(() => tone(f, 0.25, 0.08, 'triangle'), k * 110)); } catch (e) {}
  showBanner(i < 4 ? 'FOUND' : 'A SMALL BRASS KEY', i < 4 ? '...' : 'the kind that winds something up'); setTimeout(() => zsDialog(HQ_SEEK[i]), 700); G.points += 250; HQ.hum = 6; zsCheckChapter();
}

/* ---------- indoors: the music box, the show home, four ordinary evenings */
function hqInside() {
  const Y = HD_Y, mt = HQ.mats;
  { const p = hsAt(3, 4.05, 1.62, HD_U + 0.52), g = hqG(p.x, p.y, p.z, hdFace(3, 'L') * Math.PI / 2 + 0.3); g.put(hqBox(0.2, 0.1, 0.15), 'hdPink', 0, 0.05, 0); g.put(hqBox(0.2, 0.012, 0.15), 'hdPink', 0, 0.17, -0.075, 1.35); g.put(hqBox(0.17, 0.004, 0.12), 'hdNight', 0, 0.102, 0); HQ.dancer = new THREE.Group(); HQ.dancer.position.set(0, 0.105, 0); g.add(HQ.dancer);
    for (const [geo, y, m] of [[new THREE.ConeGeometry(0.028, 0.045, 12), 0.022, MAT.hdMilk], [hqBall(0.011, 8), 0.055, mt.skin], [hqCyl(0.003, 0.003, 0.05, 6), 0.06, mt.skin]]) { const o = new THREE.Mesh(geo, m); o.position.y = y; if (m === mt.skin && y > 0.058) o.position.x = 0.014; HQ.dancer.add(o); }
    hqAdd('hwind', p, { g, r: 1.7, on: () => zsHas('hr5') && !zsHas('hwind'), show: () => true, txt: 'A MUSIC BOX · PRESS # TO WIND IT', use: () => { hqTake('hwind', 'A MUSIC BOX', 'look out of the window'); HQ.tuneT = -2; } }); }
  // No. 6: shut, until somebody plays it back
  const d6 = hdAt(6, 2.6, 0), b6 = hdAt(6, -3.2, 12), leaf = g => { g.put(hqBox(0.07, 2.13, 1.33), 'hdDoorW' in MAT ? 'hdDoorW' : 'hdMilk', 0, 1.07, 0); for (const [y, h] of [[1.55, 0.8], [0.6, 0.65]]) for (const u of [-0.3, 0.3]) g.put(hqBox(0.085, h, 0.44), 'hdTrim', 0, y, u); g.put(hqBall(0.04, 10), 'hdCopper', -0.08, 1.02, 0.5); };
  hqBlock('d6', 'hsong', d6.x, d6.z, 0.22, 1.36, Y + HD_F, 2.16, leaf, (g, k) => { g.rotation.y = k * 1.66; g.position.x = d6.x + Math.sin(k * 1.66) * 0.66 + 0.06 * k; g.position.z = d6.z - (1 - Math.cos(k * 1.66)) * 0.66; });
  hqBlock('b6', 'hsong', b6.x, b6.z, 0.22, 1.36, Y + HD_F, 2.16, leaf, (g, k) => { g.rotation.y = -k * 1.66; g.position.x = b6.x + Math.sin(k * 1.66) * 0.66; g.position.z = b6.z + (1 - Math.cos(k * 1.66)) * 0.66; });
  // ... the four things in it that are not for sale
  { const p = hsAt(6, 3.95, 0.5), g = hqG(p.x, p.y, p.z); g.put(hqCyl(0.012, 0.012, 0.85, 8), 'wood', 0, 0.46, 0, 0.16); g.put(new THREE.ConeGeometry(0.07, 0.62, 10), 'hdNight', 0, 0.36, 0.0, Math.PI + 0.16); g.put(new THREE.CircleGeometry(0.28, 20), new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.55 }), 0, 0.012, 0.03, -Math.PI / 2); g.put(new THREE.TorusGeometry(0.04, 0.011, 6, 12, Math.PI), 'wood', 0.04, 0.88, 0.07);
    hqReal(1, p, g, 'AN UMBRELLA · THE FLOOR UNDER IT IS WET', 'It is still dripping.'); }
  { const p = hsAt(6, 1.32, 4.72, HD_F + 0.45), g = hqG(p.x, p.y, p.z); g.put(hqCyl(0.075, 0.05, 0.018, 20), 'hdTeal', 0, 0.01, 0); g.put(hqCyl(0.006, 0.0045, 0.085, 8), 'hdMilk', 0.04, 0.026, 0, 0, 0.4, Math.PI / 2 - 0.12); g.put(hqBall(0.007, 8), hqGlow(0xff5a18, 3), -0.002, 0.021, 0.018); for (let i = 0; i < 3; i++) g.put(hqCyl(0.004, 0.005, 0.02, 6), 'hdCork', -0.03 + i * 0.012, 0.024, -0.03, 1, i, 0); HQ.mug = p;
    hqReal(2, p, g, 'A JOINT IN A SAUCER · STILL GOING', 'Nobody lets one of those burn down by itself. Somebody was just here.'); }
  { const p = hsAt(6, -3.25, 3.7, HD_U), g = hqG(p.x, p.y, p.z, 0.7); for (const s of [-1, 1]) { g.put(hqBox(0.09, 0.03, 0.26), 'hdCurt2', s * 0.08, 0.018, s * 0.03); const t = g.put(hqBall(0.05, 10), 'hdCurt2', s * 0.08, 0.045, 0.07 + s * 0.03); t.scale.set(0.95, 0.7, 1.4); g.put(hqBox(0.1, 0.016, 0.27), 'mud', s * 0.08, 0.008, s * 0.03); }
    hqReal(3, p, g, 'SLIPPERS · THERE IS FRESH MUD ON THEM', 'Every other shoe in this house still has a sticker on the sole.'); }
  { const p = hsAt(6, 1.15, 7.08, HD_F + 1.95), g = hqG(p.x, p.y, p.z, hdFace(6, 'F') * Math.PI / 2); g.put(hqCyl(0.17, 0.17, 0.05, 24), 'wood', 0, 0, 0, Math.PI / 2); g.put(hqCyl(0.15, 0.15, 0.055, 24), 'hdMilk', 0, 0, 0, Math.PI / 2); for (let i = 0; i < 12; i++) g.put(hqBox(0.008, 0.02, 0.004), mt.dark, Math.sin(i / 12 * TAU) * 0.125, Math.cos(i / 12 * TAU) * 0.125, 0.029, 0, 0, -i / 12 * TAU); HQ.hands = [0.075, 0.115, 0.12].map((L, i) => { const h = new THREE.Group(), m = new THREE.Mesh(hqBox(i > 1 ? 0.003 : 0.008, L, 0.003), i > 1 ? mt.red : mt.dark); m.position.y = L / 2; h.add(m); h.position.z = 0.03 + i * 0.002; g.add(h); return h; });
    hqReal(4, Object.assign({}, p, { y: Y + HD_F }), g, 'A CLOCK · THIS ONE IS GOING', 'And it is right.'); }
  for (const [a, d, y, t] of [[0.9, 6.3, HD_F, 'A TELEVISION · IT IS CARDBOARD'], [-1.6, 3, HD_F, 'A FRIDGE · IT WAS NEVER PLUGGED IN'], [-2.9, 1.1, HD_F, 'TAPS · THERE ARE NO PIPES'], [-3, 5.2, HD_F, 'FOUR PLACES LAID · THE KNIVES ARE GLUED DOWN'], [3.6, 4.9, HD_F, 'AN ARMCHAIR · STILL IN ITS PLASTIC'], [1.4, 3.4, HD_U, 'A CHILD\'S BED · THE PRICE IS ON THE PILLOW'], [4.9, 9.2, HD_F, 'BOOKS · ONLY THE SPINES'], [-3.4, 9.8, HD_U, 'A NURSERY · NOBODY WAS EXPECTED'], [-0.2, 0.8, HD_F, 'A POT PLANT · PLASTIC · WHOEVER MADE IT HAD NEVER SEEN ONE']]) hqAdd('fake' + t, hsAt(6, a, d, y), { r: 1.0, glint: 0, on: () => zsHas('hsong') && !zsHas('hroutine'), txt: t, use: () => { const p = hsAt(6, a, d, y); try { burst(0.08, 500, 0.25, 'lowpass', at(p.x, p.z, 10, p.y)); } catch (e) {} } });
  // ... and the bookcase over the cellar stairs
  { const p = hdAt(6, -5.02, 0.82); hqBlock('case', ['hm1', 'hm2', 'hm3', 'hm4'], p.x, p.z, 1.46, 0.3, Y + HD_F, 2.5, g => { g.put(hqBox(1.44, 2.45, 0.04), 'wood', 0, 1.23, -0.1); for (const u of [-0.7, 0.7]) g.put(hqBox(0.05, 2.45, 0.28), 'wood', u, 1.23, 0.02); for (let i = 0; i < 6; i++) g.put(hqBox(1.4, 0.035, 0.27), 'wood', 0, 0.06 + i * 0.475, 0.02); const R = makeRng(6); for (let r = 0; r < 5; r++) { let u = -0.64; while (u < 0.6) { const w = 0.03 + R() * 0.035, h = 0.26 + R() * 0.12; g.put(hqBox(w, h, 0.17), ['hdDoorR', 'hdTeal', 'hdDoorY', 'hdCream', 'hdDoorP', 'hdDoorK'][(R() * 6) | 0], u + w / 2, 0.08 + r * 0.475 + h / 2, 0.03); u += w + 0.004; } } }, (g, k) => { g.position.z = p.z + hdKitchenDir(6) * 1.5 * k; }); }
  hqScreens();
  // four houses, four evenings
  { const p = hsAt(1, 1.12, 0.9, HD_F + 0.79), g = hqG(p.x, p.y, p.z); HQ.disc = g.put(hqCyl(0.148, 0.148, 0.008, 28), 'hdPiano', 0, 0.006, 0); g.put(hqBox(0.03, 0.002, 0.1), 'hdDoorR', 0.02, 0.012, 0.03); hqHabit(1, p, 'A RECORD PLAYER', 'PUT THE RECORD ON', g); }
  { const p = hsAt(2, 0.6, 6.7, HD_F + 1.0), c = hqCanvas(256, 144); HQ.tv = c; const g = hqG(p.x, p.y, p.z, hdFace(2, 'F') * Math.PI / 2); HQ.tvM = g.put(new THREE.PlaneGeometry(1.2, 0.67), new THREE.MeshBasicMaterial({ map: c.t }), 0, 0, 0.0); hqHabit(2, Object.assign({}, p, { y: Y + HD_F }), 'THE TELEVISION', 'SWITCH IT ON', g, 2.0); HQ.tvM.visible = false; }
  { const p = hsAt(4, 5.86, 1.78, HD_F + 0.91), g = hqG(p.x, p.y, p.z, 1); const b = g.put(hqBall(0.1, 16), 'hdCopper', 0, 0.085, 0); b.scale.y = 0.85; g.put(hqCyl(0.05, 0.05, 0.02, 14), 'hdCopper', 0, 0.17, 0); g.put(hqBall(0.014, 8), mt.dark, 0, 0.19, 0); g.put(hqCyl(0.012, 0.022, 0.11, 8), 'hdCopper', 0.11, 0.12, 0, 0, 0, -0.9); g.put(new THREE.TorusGeometry(0.075, 0.008, 6, 16, Math.PI), mt.dark, 0, 0.16, 0); HQ.kettle = p; hqHabit(4, p, 'A KETTLE', 'PUT THE KETTLE ON', g); }
  { const p = hsAt(5, 1.6, 2.95, HD_F); hqHabit(5, p, 'THE PIANO', 'LIFT THE LID', null, 1.9); }
}
const hdKitchenDir = n => { const a = hdAt(n, 0, 0), b = hdAt(n, 1, 0); return Math.sign((b.z - a.z) || (b.x - a.x)); };
function hqReal(i, p, g, txt, line) { hqAdd('hm' + i, p, { g, r: 1.6, on: () => zsHas('hsong') && !zsHas('hm' + i), show: () => true, glint: 0, txt: txt + ' · PRESS #', use: () => { if (!zsFlag('hm' + i)) return; const n = hqNum('hm', [1, 2, 3, 4]); hqNoteAt([392, 440, 523, 659][n - 1], P, 0.9, 0.18); hqSay(line); zsCheckChapter(); if (n === 4) setTimeout(() => showBanner('SOMETHING HEAVY MOVED', 'in the kitchen'), 900); } }); }
function hqHabit(n, p, name, verb, g, r = 1.7) { hqAdd('run' + n, p, { g, r, glint: 0, show: () => true, on: () => zsHas('power') && !(HQ.run[n] > 0) && !zsHas('hdawn'), txt: `${name} · PRESS # TO ${verb}`, use: () => hqSend('a' + n, p) }); }
// seven small screens and one that only shows snow
function hqScreens() {
  const c = HQ.scr = hqCanvas(1024, 512), g = hqG(25.2, 0.79, -14.6), mat = new THREE.MeshBasicMaterial({ map: c.t });
  for (let i = 0; i < 8; i++) { const col = i % 4, row = i >> 2, z = (col - 1.5) * 0.92, y = 0.27 + row * 0.55; g.put(hqBox(0.42, 0.52, 0.72), 'hdCream', 0.12, y, z); g.put(hqBox(0.02, 0.44, 0.6), 'hdBlack', -0.095, y, z); const pl = new THREE.PlaneGeometry(0.54, 0.39), uv = pl.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (col + uv.getX(k)) / 4, (1 - row + uv.getY(k)) / 2); g.put(pl, mat, -0.107, y, z, 0, -Math.PI / 2); }
  hqDrawScreens(0);
  hqAdd('hscreen', { x: 24.2, y: 0, z: -14.6 }, { r: 2.4, glint: 0, show: () => true, on: () => hqAll('hm1', 'hm2', 'hm3', 'hm4') && !zsHas('hscreen'), txt: 'A WARM CHAIR · SEVEN SCREENS AND ONE THAT ONLY SHOWS SNOW · PRESS # TO WATCH', use: () => { if (!zsFlag('hscreen')) return; zsCheckChapter(); setTimeout(() => zsDialog([['smokes', 'That is number four\'s kitchen. That is... are we on television?'], ['doc', 'They are not live. Look at the lamps. This is an evening. Any evening.'], ['tank', 'A kettle. A record going round. Somebody at the piano, and the news on at number two.'], ['smokes', 'And smoke coming out of every one of them, man. What a street.'], ['tank', 'The picture jumps when all four are going. Every time. Then they all get up and go out to the green.']]), 900); } });
}
// what the screens show: an evening at each house (drawn, a few times a second)
function hqDrawScreens(t) {
  const { g, t: tex } = HQ.scr, W = 256, H = 256; g.fillStyle = '#04070a'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 8; i++) {
    const n = i + 1, x = (i % 4) * W, y = (i >> 2) * H; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y);
    if (n === 8) { for (let k = 0; k < 260; k++) { const v = 60 + Math.random() * 160 | 0; g.fillStyle = `rgb(${v},${v},${v + 12})`; g.fillRect(Math.random() * W, Math.random() * H, 9, 4); } g.restore(); continue; }
    g.fillStyle = '#0c1a20'; g.fillRect(0, 0, W, H); g.fillStyle = '#16303a'; g.fillRect(0, 168, W, 88); g.strokeStyle = '#2f6472'; g.lineWidth = 3; g.strokeRect(20, 22, 52, 62); const l = '#8fd4de', m = '#4f98a6'; g.fillStyle = l; g.strokeStyle = l; g.lineWidth = 4;
    if (n === 1) { g.strokeRect(84, 128, 100, 46); g.save(); g.translate(134, 124); g.scale(1, 0.34); g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.stroke(); g.rotate(t * 3.4); g.fillRect(6, -3, 22, 6); g.restore(); }
    else if (n === 2) { g.strokeRect(80, 82, 104, 68); g.fillStyle = Math.sin(t * 9) > 0 ? l : m; g.fillRect(88, 90, 88, 52); g.fillStyle = '#0c1a20'; g.beginPath(); g.arc(132, 122, 15, 0, TAU); g.fill(); g.fillRect(112, 130, 40, 12); }
    else if (n === 3) { g.strokeRect(70, 140, 116, 30); g.fillStyle = m; g.fillRect(74, 132, 32, 14); }                                    // a bed, made
    else if (n === 4) { g.beginPath(); g.arc(128, 142, 26, 0, TAU); g.fill(); g.beginPath(); g.moveTo(150, 136); g.lineTo(178, 116); g.stroke(); g.beginPath(); g.arc(128, 120, 20, Math.PI, 0); g.stroke(); g.strokeStyle = m; for (let k = 0; k < 3; k++) { const s = (t * 0.7 + k / 3) % 1; g.globalAlpha = 1 - s; g.beginPath(); g.arc(184 + s * 16, 108 - s * 60, 5 + s * 12, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
    else if (n === 5) { g.fillStyle = m; g.fillRect(56, 106, 144, 40); g.fillStyle = l; for (let k = 0; k < 14; k++) g.fillRect(60 + k * 10, 146 + (Math.floor(t * 5) % 14 === k ? 4 : 0), 8, 18); g.fillStyle = '#0c1a20'; g.beginPath(); g.arc(128, 92, 16, 0, TAU); g.fill(); g.fillStyle = m; g.beginPath(); g.arc(128, 92, 13, 0, TAU); g.fill(); }
    else if (n === 7) { g.fillStyle = m; g.fillRect(112, 104, 34, 66); g.fillRect(104, 148, 50, 12); }                                    // one chair, empty
    g.fillStyle = 'rgba(140,220,230,.8)'; g.font = '18px monospace'; g.fillText(String(n), 12, H - 12); g.fillText('04:20', W - 66, H - 12); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < H; k += 5) g.fillRect(0, k, W, 2); const b = (t * 60) % (H + 60) - 60; g.fillStyle = 'rgba(180,240,250,.06)'; g.fillRect(0, b, W, 50); g.restore();
  }
  tex.needsUpdate = true;
}

/* ---------- under the lane: the lid, the wheels, the cold room */
function hqBelow() {
  const Y = HD_Y, mt = HQ.mats;
  hqBlock('lid', 'hring', 0, -20, 1.5, 1.5, Y - 0.05, 0.13, g => { g.put(hqCyl(0.76, 0.76, 0.1, 28), 'steel', 0, 0.07, 0); for (let i = 0; i < 5; i++) g.put(hqBox(1.1 - Math.abs(i - 2) * 0.22, 0.012, 0.09), 'hdBlack', 0, 0.125, (i - 2) * 0.2); g.put(hqBox(1.5, 0.05, 1.5), 'concrete', 0, 0.03, 0); }, (g, k) => { g.position.x = -1.75 * k; g.position.y = Y - 0.05 + Math.min(1, k * 4) * 0.12; });
  const metal = (w, x) => g => { g.put(hqBox(x ? 0.1 : w, 2.86, x ? w : 0.1), 'hdSteel', 0, 1.43, 0); for (const y of [0.4, 1.43, 2.5]) g.put(hqBox(x ? 0.14 : w, 0.07, x ? w : 0.14), 'steel', 0, y, 0); g.put(new THREE.TorusGeometry(0.2, 0.025, 8, 22), 'hdBlack', x ? 0.09 : 0, 1.3, x ? 0 : 0.09, 0, x ? Math.PI / 2 : 0); };
  hqBlock('pipe', 'hring', 15.1, -10.3, 0.2, 2.2, 0, 2.9, metal(2.2, true), (g, k) => { g.position.y = 2.7 * k; });
  hqBlock('throat', 'hvalve', 0, -25.6, 3, 0.2, 0, 2.9, metal(3, false), (g, k) => { g.position.y = 2.75 * k; });
  { const p = hdAt(7, -5.02, 0.82); hqBlock('d7', 'blood', p.x, p.z, 0.22, 1.46, Y + HD_F, 2.6, g => { g.put(hqBox(0.08, 2.58, 1.44), 'hdDairy', 0, 1.29, 0); g.put(hqBox(0.12, 0.1, 1.44), 'hdSteel', 0, 1.1, 0); g.put(hqBox(0.12, 0.3, 0.08), 'hdSteel', 0.02, 1.2, -0.55); }, (g, k) => { g.position.z = p.z - 1.42 * k; }); }
  // three wheels. The number over each is a house; the dial is yours to set
  [[1.5, 24.5, 3], [-1.5, 1.4, 1], [1.5, -7.7, 3]].forEach(([x, z, q], i) => {
    const v = { v: 0, h: HQ.vh[i], c: hqCanvas(128, 160), spin: 0 }, g = hqG(x, 1.35, z, q * Math.PI / 2); g.put(hqBox(0.6, 1.1, 0.06), 'hdSteel', 0, 0.1, -0.02); g.put(hqCyl(0.05, 0.05, 0.16), 'hdCopper', 0, -0.1, 0.08, Math.PI / 2); v.w = new THREE.Group(); v.w.position.set(0, -0.1, 0.17); g.add(v.w); const add = (geo, rz) => { const m = new THREE.Mesh(geo, mt.red); m.rotation.z = rz || 0; m.castShadow = true; v.w.add(m); }; add(new THREE.TorusGeometry(0.17, 0.022, 8, 24)); for (let k = 0; k < 3; k++) add(hqBox(0.33, 0.026, 0.02), k * Math.PI / 3);
    g.put(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ map: v.c.t, roughness: 0.5, emissive: C(0xffffff), emissiveMap: v.c.t, emissiveIntensity: 0.25 }), 0, 0.38, 0.016); g.put(hqCyl(0.045, 0.045, 1.6, 10), 'hdCopper', 0, 0.8, -0.0); g.put(hqBox(0.56, 0.02, 0.1), 'hdSteel', 0, -0.44, 0.05); const cap = hqM([0, 0xc8302a, 0x3a70b8, 0xd8b23a, 0x3a9a5a, 0x8a4ab0][v.h], 0.25, { metalness: 0.7 }); for (let k = 0; k < HQ.pints[v.h]; k++) { const o = g.put(hqCyl(0.026, 0.028, 0.008, 12), cap, -0.2 + k * 0.074, -0.424, 0.06 + (k % 2) * 0.012); o.rotation.z = (k % 3 - 1) * 0.12; }      // foil tops, as many as that house was owed
    v.g = g; HQ.valves.push(v); hqDial(v);
    hqAdd('wheel' + i, { x: x * 0.7, y: 0, z }, { g, r: 1.5, glint: 0, show: () => true, on: () => zsHas('hring') && !zsHas('hvalve'), txt: () => `A WHEEL · ${v.v} · PRESS # TO TURN IT`, use: () => hqSend(`v${i}_${(v.v + 1) % 8}`, P) });
  });
  { const g = hqG(-9.6, 0.86, -44.42); g.put(hqCyl(0.055, 0.06, 0.02, 18), mt.brass, 0, 0.01, 0); const b = g.put(new THREE.SphereGeometry(0.05, 16, 8, 0, TAU, 0, Math.PI / 2), mt.brass, 0, 0.022, 0); b.scale.y = 0.85; g.put(hqCyl(0.007, 0.007, 0.03, 6), 'steel', 0, 0.075, 0);
    hqAdd('hbell', { x: -9.6, y: 0, z: -43.6 }, { g, r: 1.8, on: () => zsHas('hvalve') && !zsHas('hbell'), show: () => true, txt: 'PLEASE RING FOR ATTENTION · PRESS #', use: () => { if (!zsFlag('hbell')) return; for (let i = 0; i < 3; i++) hqNoteAt([1976, 3951, 5925][i], P, 1.6, 0.12 / (i + 1), 'sine', 30); zsCheckChapter(); } }); }
  hqAdd('pass', { x: Math.cos(HQ_GAP) * 3.35, y: Y, z: -20 + Math.sin(HQ_GAP) * 3.35 }, { r: 1.5, glint: 0, on: () => zsChapterNow() === 5 && hqLap() >= 0.98, txt: 'IT IS YOUR TURN · PRESS # TO PASS IT ON', use: () => { const n = hqPass() + 1; if (n > 4 || !zsFlag('hpass' + n)) return; G.points += 250; HQ.puffT = 1.2; hqNoteAt([392, 440, 523, 659][n - 1], P, 1.1, 0.16); hqSay(HS_PASS[n - 1]); } });
  // the tanks he goes back to
  HQ.tanks = HQ_TANKS.map((z, i) => { const m = hqGlow(0x7a2cff, 0.4), g = hqG(8.62, 1.5, z); g.put(hqCyl(0.15, 0.15, 0.04, 16), m, 0, 0, 0, 0, 0, Math.PI / 2); g.put(hqCyl(0.03, 0.03, 0.16, 8), 'hdCopper', -0.05, -0.62, 0, 0, 0, Math.PI / 2); g.put(hqBox(0.03, 0.05, 0.16), mt.red, -0.1, -0.56, 0); return { m, z, left: 1 }; });
  HQ.tanks.forEach((T, i) => hqAdd('tank' + i, { x: 8.3, y: 0, z: T.z }, { r: 1.5, glint: 0, show: () => true, on: () => HQ.inv > 0 && HQ.lit[HQ.inv - 1] === i, txt: 'THE LAMP ON THIS TANK IS LIT · PRESS # TO OPEN THE TAP', use: () => { if (zsFlag('hp' + HQ.inv)) hqSend('d' + i, P); } }));
}
function hqDial(v) { const { g, c, t } = v.c, w = c.width, h = c.height; g.fillStyle = '#d9d2ba'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a6250'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.textAlign = 'center'; g.fillStyle = '#4a4436'; g.font = 'bold 26px sans-serif'; g.fillText('No. ' + v.h, w / 2, 36); g.fillStyle = '#111'; g.fillRect(28, 52, w - 56, 88); g.fillStyle = '#f4efe0'; g.font = 'bold 74px monospace'; g.fillText(String(v.v), w / 2, 122); t.needsUpdate = true; }

/* ---------- chapters 9 and 10: the plant, the pan, the last round, the tree house */
function hqLater() {
  const Y = HD_Y, mt = HQ.mats;
  const tin = (x, y, z, id, o, col = 'hdGnomeR') => { const g = hqG(x, y, z, 0.4); g.put(hqCyl(0.135, 0.135, 0.085, 22), col, 0, 0.045, 0); g.put(hqCyl(0.14, 0.14, 0.02, 22), 'hdCream', 0, 0.095, 0); g.put(hqBox(0.09, 0.004, 0.06), 'hdPink', 0, 0.107, 0); hqAdd(id, { x, y: o.y === undefined ? y : o.y, z }, Object.assign({ g, r: 1.5, show: () => true }, o)); };
  { const a = hsAt(3, -1.2, 11.45, HD_U + 0.86), b = hsAt(4, 2.5, 0.42, HD_F + 0.91); tin(a.x, a.y, a.z, 'hseed', { y: Y + HD_U, on: () => zsHas('blood') && !zsHas('hseed'), txt: 'A BISCUIT TIN · NO BISCUITS, AND NO SEWING THINGS EITHER · PRESS # TO LOOK', use: () => hqTake('hseed', 'ONE SEED', 'folded up in a page of a seed catalogue') });
    tin(b.x, b.y, b.z, 'tinA', { y: Y + HD_F, low: 1, glint: 0, on: () => zsHas('blood') && !zsHas('hseed'), txt: 'A BISCUIT TIN · SEWING THINGS. OF COURSE' }, 'hdDoorB'); tin(-14, 0.56, 6, 'tinB', { y: 0, low: 1, glint: 0, on: () => zsHas('blood') && !zsHas('hseed'), txt: 'A BISCUIT TIN · CRAYONS' }, 'hdDoorY'); }
  const px = -36.4, pz = -33.05, twoDay = () => Z.round > HQ.wetRound; HQ.plant = hqG(px, Y + 0.76, pz); { const g = HQ.plant; g.put(hqCyl(0.12, 0.09, 0.18, 14), 'terracotta', 0, 0.09, 0); g.put(hqCyl(0.11, 0.11, 0.01, 14), 'soil', 0, 0.178, 0); const top = HQ.sprout = new THREE.Group(); top.position.y = 0.18; g.add(top); const m1 = (geo, k, x, y, z, rx = 0, ry = 0, rz = 0, par = top) => { const m = new THREE.Mesh(geo, MAT[k]); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m; }, bud = new THREE.Group(); top.add(bud);
    m1(hqCyl(0.008, 0.014, 0.62, 7), 'hdGreen', 0, 0.31, 0); for (let t = 0; t < 4; t++) for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + t * 0.7, L = 0.24 - t * 0.045, b = new THREE.Group(); b.position.set(0, 0.14 + t * 0.125, 0); b.rotation.set(0, -a, 0.42); top.add(b); m1(hqCyl(0.004, 0.006, L * 0.6, 5), 'hdGreen', L * 0.3, 0, 0, 0, 0, Math.PI / 2, b); for (let f = -3; f <= 3; f++) { const l = L * (0.72 - Math.abs(f) * 0.13), g2 = new THREE.CircleGeometry(0.5, 7); g2.scale(l, 0.034, 1); g2.translate(l / 2, 0, 0); g2.rotateX(-Math.PI / 2); m1(g2, 'hdLeafFlat', L * 0.55, 0, 0, 0, f * 0.42, -0.12, b); } if (t && k % 2 === 0) m1(new THREE.ConeGeometry(0.024, 0.1, 7), 'hdBud', Math.cos(a) * L * 0.55, 0.25 + t * 0.125, Math.sin(a) * L * 0.55, 0, 0, 0, bud); }
    for (let k = 0; k < 9; k++) { const o = m1(new THREE.DodecahedronGeometry(0.034 - k * 0.0022), 'hdBud', Math.cos(k * 2.4) * 0.016, 0.58 + k * 0.022, Math.sin(k * 2.4) * 0.016, k, k, 0, bud); o.scale.y = 1.3; } HQ.bud = bud; }
  hqAdd('hplant', { x: px, y: Y, z: pz + 1 }, { r: 1.7, g: HQ.plant, show: () => zsHas('hplant'), on: () => zsHas('hseed') && !zsHas('hleaf'),
    txt: () => { const n = hqWet(), idle = 'IT IS BUSY GROWING · LET IT BE FOR NOW'; if (!zsHas('hplant')) return 'TEN IN A ROW, AND A GAP · PRESS # TO FILL IT'; if (n >= 3) return 'IT IS READY · PRESS # TO TAKE ONE BUD'; if (n && !twoDay()) return idle; return n === 0 ? (zsHas('hcan') ? 'DRY AS TOAST · PRESS # TO GIVE IT A DRINK' : 'DRY AS TOAST') : n === 1 ? 'IT IS LEANING RIGHT OVER · IT WANTS SOMETHING' : zsHas('hgnm') ? 'SOMEBODY HAS BEEN NIBBLING IT · PRESS # TO PUT THE GNOME ON WATCH' : 'SOMEBODY HAS BEEN NIBBLING IT · IT COULD DO WITH COMPANY'; },
    use: () => { const n = hqWet(); if (!zsHas('hplant')) return hqTake('hplant', 'PLANTED', 'number eleven'); if (n >= 3) return hqTake('hleaf', 'ONE BUD', 'the rest is not ours'); if (n === 0 && zsHas('hcan')) hqTake('hwat1', 'IT DRANK ALL OF IT', 'something moved in the soil'); else if (n === 2 && twoDay() && zsHas('hgnm')) hqTake('hwat3', 'ON WATCH', 'it only wanted the company. look at it go'); } });
  { const x = -27.7, z = -20.2, g = hqG(x, Y, z, 0.8); g.put(hqCyl(0.12, 0.13, 0.24, 16), 'hdTeal', 0, 0.13, 0); g.put(hqCyl(0.014, 0.022, 0.32, 8), 'hdTeal', 0.21, 0.2, 0, 0, 0, -0.85); g.put(hqCyl(0.045, 0.02, 0.04, 12), 'hdTeal', 0.33, 0.31, 0, 0, 0, -0.85); g.put(new THREE.TorusGeometry(0.1, 0.01, 6, 16, Math.PI), 'hdTeal', -0.02, 0.24, 0); hqAdd('hcan', { x, y: Y, z }, { g, r: 1.5, on: () => zsHas('hplant') && !zsHas('hcan'), show: () => !zsHas('hcan'), txt: 'A WATERING CAN · PRESS # TO FILL IT', use: () => hqTake('hcan', 'A WATERING CAN', 'full to the top') }); }
  // the grow lamp hangs on a rail at the wrong end of the bench; the plant leans toward it until somebody slides it over
  { const g = HQ.rail = hqG(px + 2.9, Y + 1.95, pz); g.put(hqBox(0.62, 0.07, 0.3), 'hdSteel', 0, 0, 0); g.put(hqBox(0.54, 0.02, 0.24), 'hdGrow', 0, -0.04, 0); for (const u of [-0.22, 0.22]) g.put(hqCyl(0.006, 0.006, 0.42, 5), 'steel', u, 0.24, 0); const r = hqG(px + 1.4, Y + 2.4, pz); r.put(hqBox(3.7, 0.03, 0.03), 'steel'); g.put(hqCyl(0.004, 0.004, 0.7, 5), 'hdMilk', -0.28, -0.35, 0.13); g.put(hqBall(0.022, 8), 'wood', -0.28, -0.7, 0.13);
    hqAdd('hwat2', { x: px + 2.6, y: Y, z: pz + 1 }, { r: 1.3, glint: 0, show: () => true, on: () => hqWet() === 1 && twoDay(), txt: 'A GROW LAMP ON A RAIL · PRESS # TO SLIDE IT ALONG', use: () => hqTake('hwat2', 'THERE YOU ARE', 'it stood up straight. you could nearly hear it') }); }
  { const mk = (x, y, z, q) => { const g = hqG(x, y, z, q); g.put(hqCyl(0.07, 0.12, 0.22, 12), 'hdDoorB', 0, 0.13, 0); g.put(hqBall(0.075), 'hdSkin', 0, 0.3, 0.01); const b = g.put(hqBall(0.07), 'hdMilk', 0, 0.245, 0.055); b.scale.set(1, 1.25, 0.5); g.put(hqBall(0.02, 7), 'hdPink', 0, 0.31, 0.085); g.put(hqCyl(0.004, 0.085, 0.24), 'hdGnomeR', 0, 0.45, 0, 0, 0, 0.06); g.put(hqCyl(0.005, 0.008, 0.62, 6), 'wood', 0.16, 0.42, 0.16, 0.7, 0, -0.35); g.put(hqCyl(0.0015, 0.0015, 0.5, 4), 'hdMilk', 0.26, 0.38, 0.37); return g; };
    const x = -32.6, z = -9.6; hqAdd('hgnm', { x, y: Y, z }, { g: mk(x, Y, z, -2.2), r: 1.5, glint: 0, show: () => !zsHas('hgnm'), on: () => hqWet() === 2 && !zsHas('hgnm'), txt: 'A GNOME, FISHING IN A BIRD BATH · PRESS # TO OFFER HIM A BETTER JOB', use: () => hqTake('hgnm', 'A GNOME', 'he did not say no') }); HQ.guard = mk(px + 0.34, Y + 0.78, pz + 0.16, 0.3); HQ.guard.visible = false; }
  hqAdd('hhoney', { x: 41, y: Y, z: 0.6 }, { r: 1.8, on: () => zsHas('hseed') && !zsHas('hhoney'), txt: 'A HIVE · THE ONLY ONES ON THE LANE STILL AT WORK · PRESS # TO ASK NICELY', use: () => { hqTake('hhoney', 'A COMB OF HONEY', 'they did not mind'); for (let i = 0; i < 14; i++) puff(41 + rnd(-0.5, 0.5), Y + 1.2 + rnd(0, 0.5), 0.6 + rnd(-0.5, 0.5), { color: 0xe8b830, size: 0.05, grow: 0.1, life: 2.4, vx: rnd(-1, 1), vy: rnd(0.2, 1), vz: rnd(-1, 1), op: 0.9 }); } });
  { const g = hqG(-9.05, 0.85, -44.35); hqBottle(g, 0, 0, 0, 1); hqAdd('hmilk', { x: -9.1, y: 0, z: -43.6 }, { g, r: 1.7, on: () => zsHas('hseed') && !zsHas('hmilk'), show: () => !zsHas('hmilk'), txt: 'ONE BOTTLE, SET APART FROM THE REST · THIS ONE IS WHITE · PRESS # TO TAKE IT', use: () => hqTake('hmilk', 'A BOTTLE OF MILK', 'just milk') }); }
  { const p = hqStove7(), q = Object.assign({}, p, { y: Y + HD_F }), pan = HQ.panM = hqG(p.x, p.y, p.z); pan.put(hqCyl(0.098, 0.098, 0.006, 20), 'hdMilk', 0, 0.09, 0); pan.visible = false; HQ.bubbles = []; for (let i = 0; i < 9; i++) HQ.bubbles.push(pan.put(hqBall(0.011, 6), 'hdMilk', Math.cos(i * 2.4) * 0.03 * Math.sqrt(i + 1), 0.093, Math.sin(i * 2.4) * 0.03 * Math.sqrt(i + 1))); HQ.milkTop = pan.children[0]; HQ.greenMilk = hqM(0xb9d68a, 0.5);
    HQ.fire = hqG(p.x, p.y, p.z); { const m = new THREE.MeshBasicMaterial({ color: 0x4a8cff, transparent: true, opacity: 0.75, depthWrite: false }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, o = HQ.fire.put(new THREE.ConeGeometry(0.012, 0.05, 6), m, Math.cos(a) * 0.09, 0.02, Math.sin(a) * 0.09); o.castShadow = false; } } HQ.fire.visible = false; const ready = () => hqAll('hleaf', 'hhoney', 'hmilk') && !zsHas('hcook');
    hqAdd('cook', q, { r: 2.0, on: () => zsHas('blood') && !zsHas('hcook'), show: () => ZS.cook >= 0, g: pan, glint: 0, txt: () => !ready() ? 'A CLEAN PAN · THE RING IS STILL WARM' : ZS.cook < 0 ? 'THE STOVE · PRESS # TO PUT THE MILK ON' : hqWants() ? `${hqWants() === 1 ? 'IT IS WARM ENOUGH FOR THE BUD' : 'IT HAS GONE GREEN · IT COULD BE SWEETER'} · PRESS # TO PUT IT IN` : HQ.flame ? 'PRESS # TO TURN THE FLAME DOWN' : 'PRESS # TO TURN THE FLAME UP', use: () => { if (!ready()) return; if (ZS.cook < 0) return hqSend('k', p); const w = hqWants(); if (w) { hqTake('hin' + w, w === 1 ? 'IN IT GOES' : 'AND THE HONEY', w === 1 ? 'slowly. it does not like to be hurried' : 'that is somebody\'s kitchen, that smell'); } else hqSend(HQ.flame ? 's0' : 's1', p); } });
    const g = hqG(p.x, p.y - 0.92 + 0.0, p.z); g.visible = false; const c = hsAt(7, -3, 5.4, HD_F + 0.78), cr = hqG(c.x, c.y, c.z); for (let i = 0; i < 7; i++) hqBottle(cr, -0.3 + (i % 4) * 0.13, 0, i > 3 ? 0.12 : 0, 1);
    hqAdd('round', Object.assign({}, c, { y: Y + HD_F }), { g: cr, r: 1.9, on: () => zsHas('hcook') && !zsHas('hdawn') && !(HQ.left > 0), txt: 'SEVEN BOTTLES, STILL WARM, SLIGHTLY GREEN · PRESS # TO START THE ROUND', use: () => hqSend('r', c) }); }
  for (const n of [1, 2, 3, 4, 5, 6, 7]) { const p = n === 6 ? hsAt(6, 1.55, -0.55, 0) : hqStep(n); p.y = groundAt(p.x, p.z, Y + 1.2); const g = hqG(p.x, p.y, p.z); hqBottle(g, 0, 0, 0, 1); hqAdd('drop' + n, p, { g, r: 1.9, show: () => zsHas(`hl${hqGen()}_${n}`), on: () => HQ.left > 0 && !zsHas('hdawn') && !zsHas(`hl${hqGen()}_${n}`), txt: `NO. ${n} · PRESS # TO LEAVE A BOTTLE`, use: () => { if (zsFlag(`hl${hqGen()}_${n}`)) { hqNoteAt(HQ_NOTE[n], p, 1.2, 0.2, 'triangle', 30); HQ.blink[n] = 1.2; try { sfx.pickup(); } catch (e) {} } } }); }
  { const x = -38.42, z = 9.4, y = Y + HD_TH, d = hqCanvas(512, 384, hqDrawing), g = hqG(x, y + 1.15, z, -Math.PI / 2); g.put(new THREE.PlaneGeometry(0.62, 0.465), new THREE.MeshStandardMaterial({ map: d.t, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0); hqAdd('hend', { x: -38.9, y, z }, { g, r: 2.0, on: () => zsHas('hdawn') && !zsHas('hend'), show: () => zsHas('hdawn'), txt: 'A NEW DRAWING · PRESS # TO LOOK', use: () => { hqSheet(d.c, { x: -38.9, z }); if (zsFlag('hend')) zsCheckChapter(); } });
    const r = hqG(x - 0.5, y, z - 0.6, 1.9); hqRabbit(r); r.visible = false; HQ.lastRabbit = r; }
  // afterwards: four of them, rolled and laid out on the dash of the float; and from the tree house, a long way off, somebody's porch
  { const x = -0.5, z = 41.35, g = hqG(x, Y + 1.14, z, 0.2); g.put(hqBox(0.2, 0.008, 0.14), 'wood', 0, 0, 0); for (let i = 0; i < 4; i++) g.put(hqCyl(0.0065, 0.0045, 0.09, 8), 'hdMilk', -0.06 + i * 0.04, 0.011, 0, Math.PI / 2, 0, (i - 1.5) * 0.06); hqAdd('hsmoke', { x: 0.7, y: Y, z: 41.6 }, { g, r: 1.9, on: () => zsHas('hend') && !zsHas('hsmoke'), txt: 'FOUR, ROLLED VERY NEATLY · THERE ARE FOUR OF YOU · PRESS # TO SIT DOWN A MINUTE', use: () => { if (zsFlag('hsmoke')) hqSend('j', P); } }); }
  { const o = HQ.far = hqG(-104, Y + 8.5, 8); HQ.farM = new THREE.SpriteMaterial({ map: hqCanvas(64, 64, (c, w) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(0.2, 'rgba(255,190,100,.8)'); r.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); }).t, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 }); const sp = new THREE.Sprite(HQ.farM); sp.scale.set(7, 7, 1); o.add(sp); o.visible = true;
    hqAdd('hfar', { x: -39.4, y: Y + HD_TH, z: 9.0 }, { r: 1.4, low: 1, glint: 0, on: () => zsHas('hend') && !HQ.sheet && !ZS.playing, txt: 'A PORCH LIGHT, A LONG WAY OFF · PRESS # TO WATCH IT', use: () => { HQ.farT = 0; if (zsFlag('hfar')) G.points += 420; zsDialog(HS_FAR); } }); }
}
// four people and a truck, in felt pen
function hqDrawing(g, w, h) {
  g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; g.fillStyle = '#7ec4ee'; for (let i = 0; i < 60; i++) { g.globalAlpha = 0.25; g.fillRect(i * 9, Math.random() * 14, 12, 26); } g.globalAlpha = 1; g.fillStyle = '#76b854'; g.fillRect(0, 316, w, 68); g.strokeStyle = '#ffce3a'; g.fillStyle = '#ffce3a'; g.lineWidth = 7; g.beginPath(); g.arc(440, 74, 32, 0, TAU); g.fill(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.moveTo(440 + Math.cos(a) * 42, 74 + Math.sin(a) * 42); g.lineTo(440 + Math.cos(a) * 58, 74 + Math.sin(a) * 58); g.stroke(); }
  g.fillStyle = '#c8503a'; g.fillRect(326, 232, 116, 56); g.fillRect(430, 254, 46, 34); g.fillStyle = '#cfe6f2'; g.fillRect(438, 260, 26, 16); g.fillStyle = '#2b2b2b'; for (const x of [352, 452]) { g.beginPath(); g.arc(x, 292, 17, 0, TAU); g.fill(); }
  const who = (x, hgt, body, hair, up) => { const y = 316, s = hgt; g.strokeStyle = body; g.lineWidth = 7; g.fillStyle = body; g.fillRect(x - 15, y - 78 * s, 30, 46 * s); g.strokeStyle = '#3a3a3a'; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x + e * 7, y - 32 * s); g.lineTo(x + e * 10, y); g.stroke(); g.beginPath(); g.moveTo(x + e * 14, y - 72 * s); g.lineTo(x + e * 34, y - (e === up ? 104 : 44) * s); g.stroke(); } g.fillStyle = '#f0cba8'; g.beginPath(); g.arc(x, y - 98 * s, 19, 0, TAU); g.fill(); g.strokeStyle = hair; g.lineWidth = 6; for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; g.beginPath(); g.moveTo(x + Math.cos(a) * 17, y - 98 * s + Math.sin(a) * 17); g.lineTo(x + Math.cos(a) * (hair === '#4a8a3a' ? 34 : 24), y - 98 * s + Math.sin(a) * (hair === '#4a8a3a' ? 34 : 24)); g.stroke(); } g.fillStyle = '#222'; for (const e of [-1, 1]) { g.beginPath(); g.arc(x + e * 7, y - 100 * s, 2.6, 0, TAU); g.fill(); } g.strokeStyle = '#222'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y - 95 * s, 8, 0.2, Math.PI - 0.2); g.stroke(); };
  who(62, 1.05, '#f3f3f3', '#6a4a30', 1); who(126, 1.2, '#3a5a8a', '#2a2a2a', 0); who(192, 1.0, '#7a52a8', '#4a8a3a', -1); who(256, 0.92, '#f08a2a', '#d8a030', 1); g.strokeStyle = '#2b2b2b'; g.lineWidth = 11; g.beginPath(); g.moveTo(282, 222); g.lineTo(342, 186); g.stroke(); g.strokeStyle = '#e03a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 262); g.lineTo(28, 118); g.stroke(); g.fillStyle = '#e03a3a'; g.beginPath(); g.ellipse(28, 96, 17, 22, 0, 0, TAU); g.fill();
}

/* ---------- things nobody has to find: what people left behind, gnomes, the hoop */
function hqExtras() {
  [[-12.1, 31.2], [-28.4, 17.4], [29.2, 1], [-28.6, -22]].forEach(([x, z], i) => hqAdd('gnome' + i, { x, y: HD_Y, z }, { r: 1.2, low: 1, glint: 0, on: () => !HQ.gnomes.has(i), txt: 'A GARDEN GNOME · PRESS # TO TURN IT ROUND', use: () => { HQ.gnomes.add(i); hqNoteAt([392, 494, 587, 784][HQ.gnomes.size - 1], { x, z, y: HD_Y }, 1, 0.2, 'square', 12); if (HQ.gnomes.size === 4) { showBanner('THE GNOMES APPROVE', '+2000 points · full ammo'); G.points += 2000; WEAPONS.forEach(w => { w.ammo = w.magSize; w.reserve = w.reserveMax || w.def.reserve; }); for (let k = 0; k < 22; k++) setTimeout(() => { if (M && M.mode === 'zomb') tone(HQ_AIR[k % 11] * (k % 2 ? 1 : 0.5), 0.3, 0.07, 'square'); }, 600 + k * 260); } } }));
}

/* ---------- the roadblocks you buy: a fallen tree, a removal van's load, garden gates, boards */
const _hqVis = zdVisual;
zdVisual = function (d, perm) {
  if (curMap !== 'lullaby' || !d.kind || d.kind === 'boards') return _hqVis.apply(this, arguments);
  const q = zdGeom(d), g = new THREE.Group(), R = makeRng(41 + d.id * 7), put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, MAT[mat]); m.position.set(q.x + x, d.y + y, q.z + z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  if (d.kind === 'gate') { for (let i = 0; i < 9; i++) { const u = -q.L / 2 + 0.12 + i * (q.L - 0.24) / 8; put(hqBox(0.13, 1.75 + Math.sin(i / 8 * Math.PI) * 0.18, 0.035), 'hdTrim', u, 0.95, 0); } for (const y of [0.45, 1.5]) put(hqBox(q.L, 0.1, 0.05), 'hdTrim', 0, y, 0.04); put(hqBox(q.L * 0.98, 0.1, 0.05), 'hdTrim', 0, 0.97, 0.045, 0, 0, 0.55); for (let i = 0; i < 16; i++) { const a = i * 0.7; put(new THREE.TorusGeometry(0.035, 0.009, 5, 8), 'steel', 0.72 + Math.cos(a) * 0.08, 1.12 + Math.sin(a) * 0.1, 0.09, a, a * 0.4, 0); } put(hqBox(0.09, 0.1, 0.04), 'hdCopper', 0.72, 0.94, 0.13); }
  else if (d.kind === 'tree') {
    const L = q.L; put(hqCyl(0.36, 0.5, L + 1.2, 12), 'bark', 0, 0.55, 0, 0, 0, Math.PI / 2 - 0.05); put(hqCyl(0.52, 0.75, 0.6, 9), 'bark', -L / 2 - 0.5, 0.6, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; put(hqCyl(0.03, 0.1, 1.1, 6), 'bark', -L / 2 - 0.9, 0.6 + Math.sin(a) * 0.6, Math.cos(a) * 0.6, a, 0, 1.2); }
    for (let i = 0; i < 13; i++) { const x = -L / 2 + 1.6 + i * (L - 1.6) / 13, a = R() * TAU; put(hqCyl(0.035, 0.11, 1.9 + R(), 7), 'bark', x, 1.3, Math.cos(a) * 0.4, Math.cos(a) * 0.8, 0, (R() - 0.5) * 0.8); for (let k = 0; k < 4; k++) put(new THREE.PlaneGeometry(1.3, 1.1), 'hdLeaf', x + (R() - 0.5) * 1.1, 0.9 + R() * 1.5, (R() - 0.5) * 1.1, (R() - 0.5) * 1.4, R() * TAU, R()); }
  } else {                                                                                               // everything a family owns, stacked across the road
    const items = [[-4.7, 0, 1.9, 0.8, 0.9, 'hdCurt2'], [-4.7, 0.8, 1.7, 0.7, 0.8, 'wood'], [-2.7, 0, 1.6, 1.0, 1, 'wood'], [-2.7, 1.0, 1.3, 0.55, 0.8, 'hdCream'], [-0.9, 0, 1.5, 0.75, 0.9, 'hdCurt4'], [-0.9, 0.75, 0.9, 0.9, 0.8, 'hdMilk'], [0.8, 0, 1.5, 1.7, 0.7, 'wood'], [2.5, 0, 1.6, 0.85, 1, 'hdCurt1'], [2.6, 0.85, 1.1, 0.8, 0.8, 'hdCork'], [4.4, 0, 1.8, 1.1, 0.9, 'hdDoorK'], [4.5, 1.1, 1.2, 0.6, 0.8, 'hdMint']];
    for (const [x, y, w, h, dp, k] of items) { put(hqBox(w, h, dp), k, x, y + h / 2, (R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.16, 0); put(hqBox(w * 0.92, h * 0.12, dp + 0.03), 'hdTrim', x, y + h * 0.8, 0); } for (const x of [-3.6, 1.7]) { put(hqCyl(0.012, 0.012, 1.1, 6), 'steel', x, 2.2, 0); put(new THREE.ConeGeometry(0.24, 0.26, 16, 1, true), 'hdCream', x, 2.7, 0); } put(new THREE.TorusGeometry(0.33, 0.02, 7, 24), 'rubber', 3.4, 1.9, 0.35, 0.2, 0.4); put(hqBox(1.35, 2.0, 0.16), 'sheet', -1.8, 1.2, 0.62, -0.22, 0.05);
  }
  const s = new THREE.MeshBasicMaterial({ map: hqTag(d), transparent: true }); for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), s), al = d.ax === 'x'; m.position.set(q.x + (al ? 0 : e * 0.75), d.y + 1.35, q.z + (al ? e * (d.kind === 'gate' ? 0.12 : 0.95) : 0)); m.rotation.y = al ? (e > 0 ? 0 : Math.PI) : e * Math.PI / 2; g.add(m); }
  scene.add(g); return g;
};
// the price: chalk on a piece of slate
function hqTag(d) { return hqCanvas(256, 174, (g, w, h) => { g.fillStyle = '#26302c'; g.fillRect(6, 6, w - 12, h - 12); g.strokeStyle = '#7a5a38'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12); g.textAlign = 'center'; g.fillStyle = '#eef0e6'; g.font = '66px "Segoe Print","Bradley Hand",cursive'; g.fillText(String(d.cost), w / 2, 92); g.font = '21px "Segoe Print","Bradley Hand",cursive'; g.fillStyle = '#cfd6c6'; g.fillText(d.name.toLowerCase(), w / 2, 132); }).t; }
// the way to the upgrader: a child's chalk arrows on the road
const _hqArrows = zdArrows;
zdArrows = function () {
  const grp = _hqArrows.apply(this, arguments); if (curMap !== 'lullaby') return grp;
  const R = makeRng(5), m = grp.userData.mat; m.map = hqCanvas(128, 128, g => { g.lineCap = 'round'; for (let k = 0; k < 5; k++) { g.strokeStyle = ['rgba(240,190,215,.55)', 'rgba(250,245,240,.5)'][k % 2]; g.lineWidth = 6; const j = () => (R() - 0.5) * 7; g.beginPath(); g.moveTo(64 + j(), 116 + j()); g.lineTo(64 + j(), 18 + j()); g.stroke(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(64 + j(), 16 + j()); g.lineTo(64 + e * 32 + j(), 52 + j()); g.stroke(); } } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = R() * 0.7; g.fillRect(R() * 128, R() * 128, 2, 2); } }).t; m.needsUpdate = true;
  grp.children.forEach((c, i) => { c.scale.setScalar(0.72); c.position.x += Math.sin(i * 2.2) * 0.14; c.rotation.z += Math.sin(i * 3.1) * 0.12; }); return grp;
};

/* ---------- making the street match the flags */
function hlSync(first) {
  if (zsHas('power') && !HQ.pow) { HQ.pow = 1; HQ.genLamp.material.emissive = C(0x30ff50); if (!first) { try { burst(0.7, 220, 0.4, 'lowpass', at(16.3, 38.5, 30, HD_Y)); tone(52, 1.6, 0.3, 'sawtooth', 96, at(16.3, 38.5, 30, HD_Y)); } catch (e) {} } }
  const w = hqWet(); if (w && !HQ.wet) HQ.wetRound = Math.max(HQ.wetRound === 99 ? 0 : HQ.wetRound, Z.round); if (w !== HQ.wet) { if (HQ.wet !== undefined && w) HQ.wetRound = Z.round; HQ.wet = w; }
  HQ.sprout.scale.setScalar([0.22, 0.5, 0.82, 1.18][w]); HQ.bud.visible = w > 2 && !zsHas('hleaf'); HQ.sprout.rotation.z = w === 1 ? -0.55 : 0; HQ.railTo = w > 1 ? 1 : 0; if (first && w > 1) HQ.railK = 1; HQ.guard.visible = w > 2;
  if (zsHas('hin1')) HQ.milkTop.material = HQ.greenMilk;
  if (zsHas('hroutine') && HQ.walkT < 0 && !zsHas('hring')) hqWalkersOut();
  if (zsHas('hring')) { HQ.walkEnd = HQ.walkEnd || 0.01; }
  if (zsHas('hvalve')) for (const v of HQ.valves) v.done = 1;
  if (zsHas('blood') && HQ.keys) { scene.remove(HQ.keys.g); HQ.keys = null; ZS.bloodItem = null; }
  if (zsHas('hdawn') && !HQ.dawn) { HQ.dawn = 0.0001; HQ.left = 0; if (zsHostSide()) { for (const e of enemies.slice()) if (e.zombie && !e.proxy) damageEnemy(e, 1e8, false, null, true, null); Z.toSpawn = 0; } }
  if (zsHas('hend') && !ZS.done) { HQ.lastRabbit.visible = true; zsComplete(); }
  hqLights();
}

/* ---------- events that are not kept: a bell, a kettle, a wheel, the round, a thrown bottle */
function hlEvent(type, p) {
  const k = type[0], n = parseInt(type.slice(1), 10);
  if (k === 'b' && HQ_NOTE[n]) hqRang(n);
  else if (k === 'a' && [1, 2, 4, 5].includes(n)) { HQ.run[n] = HQ_RUN; try { burst(0.06, 1800, 0.2, 'bandpass', at(p.x, p.z, 14, p.y)); } catch (e) {} zsHud(); }
  else if (k === 'v') { const v = HQ.valves[n], q = +type.split('_')[1]; if (v && q >= 0 && q < 8 && !zsHas('hvalve')) { v.v = q; v.spin = 1; hqDial(v); try { tone(180, 0.3, 0.14, 'sawtooth', 150, at(p.x, p.z, 16, 1)); burst(0.25, 900, 0.12, 'bandpass', at(p.x, p.z, 16, 1)); } catch (e) {} if (HQ.valves.every(o => o.v === HQ.pints[o.h]) && zsHostSide()) setTimeout(() => { if (HQ.valves.length && HQ.valves.every(o => o.v === HQ.pints[o.h]) && zsFlag('hvalve')) { showBanner('THE WATER IS GOING DOWN', 'something has opened, further along'); try { burst(3.5, 500, 0.4, 'lowpass'); } catch (e) {} zsCheckChapter(); } }, 1400); } }
  else if (k === 'k') { if (zsHostSide() && ZS.cook < 0) { ZS.cook = 0; ZS.cookT = 0; Z.toSpawn += 14; Z.active = true; } HQ.heat = 0; HQ.flame = 1; showBanner('GREEN MILK', 'low and slow'); }
  else if (k === 's') { HQ.flame = n ? 1 : 0; try { burst(n ? 0.35 : 0.08, n ? 900 : 2400, 0.14, 'bandpass', at(p.x, p.z, 10, p.y)); } catch (e) {} }
  else if (k === 'j') hqSmoke();
  else if (k === 'r') { HQ.left = HQ_ROUND; showBanner('THE LAST ROUND', 'seven doors before it gets light'); }
  else if (k === 'd') { const T = HQ.tanks[n]; if (T) { T.pour = 4; HQ.inv = 0; showBanner('IT ALL RUNS OUT ACROSS THE FLOOR', ''); try { burst(3, 700, 0.35, 'lowpass', at(8.3, T.z, 24, 0)); } catch (e) {} } }
  else if (k === 't') hqThrow(p);
}
// the last thing on the lane, if anybody wants it: a minute off
function hqSmoke() {
  showBanner('TWENTY PAST FOUR', 'somewhere'); G.points += 4200; G.health = Math.max(G.health, G.maxHp || 100); HQ.puffT = 26; setTimeout(() => { if (curMap === 'lullaby') zsDialog(HS_SMOKE); }, 1600); HQ_AIR.forEach((f, i) => setTimeout(() => { if (curMap === 'lullaby') hqNoteAt(f / 2, { x: 0, y: HD_Y + 1, z: 40 }, 1.4, 0.12, 'triangle', 20); }, 3000 + i * 640));
}
// ding dong. While the music box plays, the order matters
function hqRang(n) {
  const p = hqBell(n); hqNoteAt(HQ_NOTE[n] * 2, p, 0.9, 0.24, 'sine', 24); setTimeout(() => hqNoteAt(HQ_NOTE[n] * 1.587, p, 1.2, 0.2, 'sine', 24), 330); HQ.blink[n] = 0.8;
  if (!zsHas('hwind') || zsHas('hsong')) return;
  if (HQ.tune[HQ.prog] === n) { HQ.prog++; HQ.tuneT = Math.min(HQ.tuneT, -1); if (HQ.prog >= HQ.tune.length) { HQ.prog = HQ.tune.length; if (zsHostSide() && zsFlag('hsong')) { HQ.tuneT = -99; HQ_AIR.forEach((f, i) => setTimeout(() => { if (curMap !== 'lullaby') return; hqNoteAt(f, hqBell(HQ_HOUSES[i % 6]), 0.9, 0.24, 'triangle', 34); HQ.blink[HQ_HOUSES[i % 6]] = 0.4; }, 700 + i * 330)); setTimeout(() => { showBanner('A DOOR OPENED', 'you heard it from here'); zsCheckChapter(); }, 4600); } } }
  else { HQ.prog = HQ.tune[0] === n ? 1 : 0; HQ.bad = 1.6; HQ.tuneT = -3; try { tone(98, 1.2, 0.25, 'sawtooth', 70); } catch (e) {} if (zsHostSide() && !HQ.prog) { Z.toSpawn = Math.min(40, Z.toSpawn + 6); Z.active = true; } }
  zsHud();
}

/* ---------- the walk */
function hqWalkersOut() {
  HQ.walkT = 0; const mt = HQ.mats, from = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 7], R = makeRng(HQ.seed + 3);
  from.forEach((n, i) => {
    const g = new THREE.Group(), s = i === 5 ? 0.94 : 0.94 + R() * 0.12, gown = mt.gown[i % 6], hair = mt.hair[(R() * 4) | 0], add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => { const m = geo ? new THREE.Mesh(geo, mat) : new THREE.Group(); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m; };
    const pts = [[0.24, 0.24], [0.235, 0.4], [0.2, 0.7], [0.17, 0.98], [0.19, 1.2], [0.17, 1.36], [0.07, 1.42]].map(p => new THREE.Vector2(p[0], p[1])), l = new THREE.LatheGeometry(pts, 26), a = l.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), z = a.getZ(k), an = Math.atan2(z, x), f = 1 + Math.sin(an * 7 + i) * 0.06 * clamp((1.1 - y) / 0.8, 0, 1); a.setXYZ(k, x * f, y, z * f * 0.78); } l.computeVertexNormals(); add(l, gown, 0, 0, 0);
    const head = add(null, null, 0, 1.55, 0.02, 0.24); const sk = add(hqBall(0.105, 18), mt.skin, 0, 0, 0, 0, 0, 0, head); sk.scale.set(0.88, 1.15, 1); add(hqCyl(0.045, 0.05, 0.12, 10), mt.skin, 0, 1.45, 0); add(new THREE.ConeGeometry(0.014, 0.04, 6), mt.skin, 0, -0.01, 0.108, 1.2, 0, 0, head); for (const e of [-1, 1]) { add(hqBox(0.034, 0.005, 0.006), mt.dark, e * 0.038, 0.012, 0.094, 0, e * 0.2, 0, head); add(hqBall(0.017, 8), mt.skin, e * 0.092, -0.01, 0, 0, 0, 0, head); } add(hqBox(0.034, 0.004, 0.005), mt.ear, 0, -0.06, 0.092, 0, 0, 0, head);
    const cap = add(new THREE.SphereGeometry(0.112, 18, 10, 0, TAU, 0, 1.75), hair, 0, 0.018, -0.016, -0.34, 0, 0, head); cap.scale.set(0.92, 1.1, 1.02); if (R() < 0.5) add(new THREE.BoxGeometry(0.17, 0.26, 0.05), hair, 0, -0.1, -0.085, 0.06, 0, 0, head); else if (R() < 0.45) for (let k = 0; k < 7; k++) { const a = -0.5 + (k % 4) * 0.62, y = k > 3 ? 0.1 : 0.03; add(hqCyl(0.021, 0.021, 0.085, 10), mt.gown[(i + 1) % 6], Math.sin(a - 0.45) * 0.116, y, -Math.cos(a - 0.45) * 0.108 + (k > 3 ? 0.05 : 0), 0, 0, Math.PI / 2, head); }      // still in curlers
    const arms = [-1, 1].map(e => { const o = new THREE.Group(); o.position.set(e * 0.17, 1.32, 0); g.add(o); add(hqCyl(0.05, 0.065, 0.42, 10), gown, 0, -0.2, 0, 0, 0, 0, o); add(hqCyl(0.026, 0.032, 0.2, 8), mt.skin, 0, -0.48, 0, 0, 0, 0, o); const h = add(hqBall(0.034, 8), mt.skin, 0, -0.6, 0.005, 0, 0, 0, o); h.scale.set(0.7, 1.5, 1); o.rotation.z = e * 0.07; return o; });
    const legs = [-1, 1].map(e => { const o = new THREE.Group(); o.position.set(e * 0.085, 0.5, 0); g.add(o); add(hqCyl(0.035, 0.04, 0.44, 8), mt.skin, 0, -0.24, 0, 0, 0, 0, o); add(hqBox(0.075, 0.05, 0.21), mt.skin, 0, -0.475, 0.05, 0, 0, 0, o); return o; });
    const d = hqStep(n), sl = (i + 0.5) / 12 * TAU + 0.35, tx = Math.cos(sl) * 3.35, tz = -20 + Math.sin(sl) * 3.35, sx = Math.sign(d.x || 1) * (2 + (i % 3) * 0.7), way = n === 7 ? [[d.x + 1, d.z + 1.2], [2.6, -27], [tx, tz]] : n === 5 ? [[d.x, d.z], [-9 + i, -18], [tx, tz]] : [[d.x + (i % 2) * -0.8 * Math.sign(d.x), d.z + (i % 2) * 0.6], [sx, d.z + 0.5], [sx, -9], [tx, tz]];
    let len = 0; const seg = []; for (let k = 1; k < way.length; k++) { const L = Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]); seg.push(L); len += L; } g.scale.setScalar(s); scene.add(g);
    HQ.walkers.push({ g, head, arms, legs, way, seg, len, u: 0, v: len / 34, ph: R() * 6, face: Math.atan2(-tx, -20 - tz) });
  });
  for (let i = 0; i < 11; i++) setTimeout(() => { if (curMap === 'lullaby') hqNoteAt(HQ_AIR[i] / 2, { x: 0, y: HD_Y, z: -20 }, 1.6, 0.16, 'sine', 60); }, 800 + i * 620);
}
function hqWalkTick(dt) {
  if (HQ.walkT < 0) return; HQ.walkT += dt; const done = HQ.walkEnd > 0; if (done) HQ.walkEnd += dt;
  for (const w of HQ.walkers) {
    const back = done && HQ.walkEnd > 9; w.u = clamp(w.u + (back ? -1.2 : 1) * w.v * dt, 0, w.len); let r = w.u, k = 0; while (k < w.seg.length - 1 && r > w.seg[k]) { r -= w.seg[k]; k++; } const a = w.way[k], b = w.way[k + 1], f = clamp(r / (w.seg[k] || 1), 0, 1), x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, mv = w.u > 0 && w.u < w.len;
    const y = groundAt(x, z, HD_Y + 0.7); w.g.position.set(x, Math.max(HD_Y, y), z); let yaw = mv ? Math.atan2((b[0] - a[0]) * (back ? -1 : 1), (b[1] - a[1]) * (back ? -1 : 1)) : w.face; let dy = yaw - w.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); w.g.rotation.y += dy * Math.min(1, dt * 3);
    w.ph += dt * (mv ? 4.6 : 0.8); const s = Math.sin(w.ph); w.legs[0].rotation.x = mv ? s * 0.34 : 0; w.legs[1].rotation.x = mv ? -s * 0.34 : 0; w.arms[0].rotation.x = mv ? -s * 0.1 : 0.02; w.up = (w.up || 0) + ((w.has ? 1 : 0) - (w.up || 0)) * Math.min(1, dt * 5); w.arms[1].rotation.x = mv ? s * 0.1 : 0.02 - 1.62 * w.up; w.g.rotation.z = Math.sin(w.ph * (mv ? 1 : 0.7)) * 0.025; w.head.rotation.x = 0.24 + (done && !back ? -0.55 * Math.min(1, HQ.walkEnd) : 0); if (back && w.u <= 0) w.g.visible = false;
  }
  if (done && HQ.walkEnd > 45) { for (const w of HQ.walkers) scene.remove(w.g); HQ.walkers = []; HQ.walkT = -2; }
}

/* ---------- THE MILKMAN */
function zsMakeBoss(e) {
  e.boss = true; const k = ZS_TEXT.bossScale || 1.3; e.group.scale.setScalar(k); e.group.userData.scale = k;
  const map = new Map(); e.group.traverse(o => { if (o.isMesh && !o.userData.hitbox) { const m = o.material; if (!map.has(m)) { const c = (Array.isArray(m) ? m[0] : m).clone(); if (c.color) c.color.lerp(new THREE.Color(0xf4f2ea), 0.72); if (c.emissive) { c.emissive.setHex(0x2a1040); c.emissiveIntensity = 0.35; } map.set(m, c); } o.material = map.get(m); } });
  const white = hqM(0xf4f1e6, 0.9, { side: THREE.DoubleSide }), blk = hqM(0x15161a, 0.35), stripe = hqM(0x3a5a8a, 0.9), lt = new THREE.PointLight(0x9a50ff, 1.0, 7, 2); lt.position.y = 1.5; e.group.add(lt);
  const part = (par, geo, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; par.add(o); return o; };
  const head = e.rig && e.rig.head, H = new THREE.Group(); if (head) { H.position.set(0, 0.11, 0); head.add(H); } else { H.position.y = 1.8; e.group.add(H); }
  part(H, hqCyl(0.165, 0.14, 0.075, 22), white, 0, 0.05, 0.0, -0.08); part(H, hqCyl(0.142, 0.142, 0.045, 22), blk, 0, 0.0, 0); part(H, hqBox(0.2, 0.012, 0.1), blk, 0, -0.012, -0.16, 0.28); part(H, hqBox(0.05, 0.03, 0.01), hqM(0xb58a3c, 0.3, { metalness: 0.9 }), 0, 0.02, -0.146);
  const body = e.rig && (e.rig.torso || e.rig.chest || e.rig.hips); if (body) { const co = new THREE.CylinderGeometry(0.2, 0.36, 0.72, 20, 1, true, 0.35, TAU - 0.7); part(body, co, white, 0, -0.26, 0); part(body, hqBox(0.3, 0.44, 0.02), stripe, 0, 0.06, -0.19); part(body, hqBox(0.05, 0.46, 0.024), white, -0.07, 0.06, -0.192); part(body, hqBox(0.05, 0.46, 0.024), white, 0.07, 0.06, -0.192); }
}
function zsBoss() {
  if (ZS.boss || !zsHostSide() || zsHas('blood') || HQ.keys) return;
  const e = makeZombie(3.6, -43.6, 0); zsMakeBoss(e); e.hp = e.maxHp = ZS_TEXT.bossHp + zombHp(Math.max(1, Z.round)) * 12; e.kind = 'run'; e.speed = 3.1; ZS.boss = e; HQ.bossHi = e.hp;
  showBanner(ZS_TEXT.boss, ''); try { sfx.zgroan(at(3.6, -43.6, 40, 0), false); } catch (er) {} HQ_AIR.slice(0, 6).forEach((f, i) => setTimeout(() => hqNoteAt(f * 2, { x: 3.6, y: 0, z: -43.6 }, 0.35, 0.14, 'sine', 40), i * 300)); HQ.throwT = 5;
}
// he cannot be finished while there is milk left in a lit tank: at two thirds and one third he stops being hurt
const _hqDmg = damageEnemy;
damageEnemy = function (e, dmg) {
  if (!e || e !== ZS.boss || curMap !== 'lullaby') return _hqDmg.apply(this, arguments);
  if (HQ.inv) { try { const p = e.group.position; if (Math.random() < 0.3) puff(p.x, p.y + 1.6, p.z, { color: 0x9a5cff, size: 0.25, grow: 0.6, life: 0.4, vy: 0.4, op: 0.6 }); } catch (er) {} return false; }
  const stage = zsHas('hp2') ? 0 : zsHas('hp1') ? 2 : 1; if (!stage) return _hqDmg.apply(this, arguments);
  const floor = e.maxHp * (stage === 1 ? 0.66 : 0.33), h0 = e.hp; e.hp += 1e9; const r = _hqDmg.apply(this, arguments), lost = h0 + 1e9 - e.hp; e.hp = Math.max(floor, h0 - lost);
  if (e.hp <= floor) { HQ.inv = stage; hqSay([['doc', stage === 1 ? 'He is not even slowing down. Look, that lamp just came on.' : 'Again. He has gone back to it.']]); try { tone(60, 1.4, 0.3, 'sawtooth', 110); } catch (er) {} Z.toSpawn = Math.min(40, Z.toSpawn + 8); Z.active = true; }
  return r;
};
function hqBossTick(dt) {
  if (zsHas('hbell') && !ZS.boss && !HQ.keys && !zsHas('blood') && zsHostSide()) { if ((HQ.bossT += dt) > 3) { HQ.bossT = 0; zsBoss(); } }
  const e = ZS.boss; if (e) {
    if (!enemies.includes(e)) { const q = HQ.bossAt || { x: 3, z: -36, y: 0 }; ZS.boss = null; HQ.inv = 0; hqDropKeys(q.x, q.z, groundAt(q.x, q.z, q.y + 0.4)); showBanner(ZS_TEXT.bossDown, ''); G.points += 2000; }
    else { const g = e.group.position; HQ.bossAt = { x: g.x, z: g.z, y: g.y };
      if ((HQ.throwT -= dt) <= 0) { HQ.throwT = HQ.inv ? 2.6 : 4.2; const T = (Z.targets || []).slice().sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z))[0]; if (T && Math.hypot(T.x - g.x, T.z - g.z) < 24) hqSend('t', { x: T.x + rnd(-0.6, 0.6), y: T.y || 0, z: T.z + rnd(-0.6, 0.6) }); } } }
  for (const T of HQ.tanks || []) { const lit = HQ.inv && HQ.lit[HQ.inv - 1] === HQ.tanks.indexOf(T); T.m.emissiveIntensity = lit ? 2.2 + Math.sin(NOW * 9) * 1.2 : 0.35; if (T.pour > 0) { T.pour -= dt; if (Math.random() < dt * 30) puff(8.3, 0.75, T.z, { color: 0x9a5cff, size: 0.16, grow: 0.5, life: 0.7, vx: -1.2, vy: -0.4, op: 0.8 }); } }
}
function hqThrow(p) {
  const b = enemies.find(e => e.boss), o = b ? b.group.position : { x: 3, y: 0, z: -40 }, g = new THREE.Group(); g.put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? MAT[mat] : mat); m.position.set(x, y - 0.11, z); g.add(m); return m; }; hqBottle(g, 0, 0, 0, 0); g.put(hqCyl(0.034, 0.034, 0.13, 12), HQ.mats.purple, 0, 0.075, 0); scene.add(g); g.position.set(o.x, o.y + 1.7, o.z);
  HQ.bottles.push({ m: g, a: g.position.clone(), b: new THREE.Vector3(p.x, p.y + 0.05, p.z), t: 0 }); try { burst(0.2, 900, 0.2, 'bandpass', at(o.x, o.z, 20, o.y)); } catch (e) {}
}
function hlDropKeys(x, z, y) {
  if (HQ.keys || zsHas('blood')) return; const g = hqG(x, y, z), br = HQ.mats.brass; g.put(new THREE.TorusGeometry(0.05, 0.006, 6, 20), br, 0, 0.02, 0, Math.PI / 2); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.put(hqBox(0.012, 0.005, 0.07), br, Math.sin(a) * 0.08, 0.012 + i * 0.002, Math.cos(a) * 0.08, 0, a, 0); } g.put(hqBox(0.03, 0.03, 0.045), 'hdMilk', 0.11, 0.02, 0.03); g.put(hqBox(0.032, 0.02, 0.02), HQ.mats.dark, 0.11, 0.026, 0.035);
  HQ.keys = ZS.bloodItem = { at: { x, y, z }, g }; hqAdd('blood', { x, y, z }, { r: 1.8, on: () => !!HQ.keys && !zsHas('blood'), txt: `${ZS_TEXT.drop} · PRESS # TO TAKE IT`, use: () => hqTake('blood', ZS_TEXT.drop, 'one for every house, and one for a white door') });
  setTimeout(() => { try { growSeed(hqStrain(), 'it was in his coat pocket'); } catch (e) {} }, 3500); zsHud(true);
}
// the boss seed: the first of the four zombies strains you do not have yet, else any of them
function hqStrain() { const g = growLoad(), L = ['sour', 'haze', 'north', 'cure']; return L.find(id => !(g.seeds[id] > 0) && !(g.unl && g.unl[id])) || L[(Math.random() * 4) | 0]; }

/* ---------- lights: dark until the generator runs, porches that answer, and morning */
function hqLights() {
  const pow = ZS.off || zsHas('power'), day = HQ.dawn || 0; if (typeof GL === 'undefined') return;
  for (const L of GL.lamps) { if (L.p84dead) continue; const y = L.l.position.y, under = y < HD_Y, fire = L.i0 === 0.9 && Math.abs(L.x + 31.6) < 0.1; let k = under || fire || pow ? 1 : 0.1; if (!under && day) k *= 1 - day * 0.8; if (L.hqPorch) { const n = L.hqPorch, b = HQ.blink[n] > 0; k = !pow ? 0 : HQ.bad > 0 ? 0.1 : zsHas('hwind') && !zsHas('hsong') ? (b ? 2.6 : 0.12) : b ? 2.4 : k; if (n === 6 && !zsHas('hsong') && !ZS.off) k = 0; } L.l.intensity = L.i0 * k; }
  for (let n = 1; n <= 7; n++) { const o = HQ.porch[n]; if (!o) continue; const L = o.L, k = L ? L.l.intensity / L.i0 : pow ? 1 : 0; o.m.material.emissiveIntensity = clamp(k, 0, 2) * 1.6; }
  if (HQ.pool) { const w = pow ? 1 - day : 0; HQ.pool.ground.opacity = w * 0.85; HQ.pool.air.opacity = w * 0.22; }
  const ex = MAPS.lullaby.env.exposure * (pow ? 1 : 0.66); if (!day && ENV_EXPOSURE !== ex) { ENV_EXPOSURE = ex; renderer.toneMappingExposure = ex * (S.brightness || 100) / 100; }   // the blackout is darker than the night
  if (MAT.hdGrow) MAT.hdGrow.emissiveIntensity = pow ? 1.7 : 0.03;
  if (MAT.hdWarm) { MAT.hdWarm.emissiveIntensity = pow ? 1.5 * (1 - day * 0.6) : 0.05; MAT.hdCold.emissiveIntensity = pow ? 1.2 : 0.05; }
}
const HQ_DAWN = { top: 0x5a86b8, horizon: 0xf0b088, sunCol: 0xffc890, sunI: 1.9, hemiSky: 0x9ab0cc, hemiGround: 0x6a5a4a, exposure: 1.18, fog: 0.007 };
function hqDawnTick(dt) {
  if (!HQ.dawn || HQ.dawn >= 1) return; HQ.dawn = Math.min(1, HQ.dawn + dt / 45); const k = HQ.dawn * HQ.dawn * (3 - 2 * HQ.dawn), e = MAPS.lullaby.env, D = HQ_DAWN, mix = (a, b) => C(a).lerp(C(b), k), u = skyMat.uniforms;
  u.top.value = mix(e.top, D.top); u.horizon.value = mix(e.horizon, D.horizon); u.sunCol.value = mix(e.skySun, D.sunCol); if (u.night) u.night.value = 1 - k; if (u.low) u.low.value = k * 0.8; if (u.cloudK) u.cloudK.value = 0.3 + k * 0.6;
  sun.color = mix(e.sunCol, D.sunCol); sun.intensity = e.sunI + (D.sunI - e.sunI) * k; try { vmSun.color.copy(sun.color); GL.night = 1 - k; } catch (er) {} hemi.color = mix(e.hemiSky, D.hemiSky); hemi.groundColor = mix(e.hemiGround, D.hemiGround);
  scene.fog.color.copy(mix(e.horizon, D.horizon)); scene.fog.density = e.fog + (D.fog - e.fog) * k; ENV_EXPOSURE = e.exposure + (D.exposure - e.exposure) * k; try { renderer.toneMappingExposure = ENV_EXPOSURE * (S.brightness || 100) / 100; } catch (er) {}
  if (Math.random() < dt * 1.4) { const f = 2400 + Math.random() * 1800, p = { x: P.x + rnd(-20, 20), z: P.z + rnd(-20, 20), y: HD_Y + 6 }; for (let i = 0; i < 3; i++) setTimeout(() => { try { tone(f * (1 + i * 0.08), 0.09, 0.05, 'sine', f * 1.2, at(p.x, p.z, 26, p.y)); } catch (er) {} }, i * 120); }
}

/* ---------- every frame */
function hlTick(dt) {
  for (const n in HQ.blink) if (HQ.blink[n] > 0) HQ.blink[n] -= dt; if (HQ.bad > 0) HQ.bad -= dt;
  hqDawnTick(dt); hqWalkTick(dt); hqBossTick(dt);
  // the tune: one porch, one note, over and over
  if (zsHas('hwind') && !zsHas('hsong')) { HQ.dancer.rotation.y += dt * 1.6; const was = Math.floor(HQ.tuneT / 0.8); HQ.tuneT += dt; const now = Math.floor(HQ.tuneT / 0.8); if (now !== was && now >= 0 && now < HQ.tune.length) { const n = HQ.tune[now]; HQ.blink[n] = 0.55; hqNoteAt(HQ_NOTE[n], hqBell(n), 0.8, 0.26, 'triangle', 40); hqNoteAt(HQ_NOTE[n] * 2, hsAt(3, 4.05, 1.62, HD_U + 0.5), 0.5, 0.12, 'sine', 12); } if (HQ.tuneT > HQ.tune.length * 0.8 + 3.6) HQ.tuneT = -0.4; }
  // the rabbit hums
  const c = zsChapterNow(); if (c === 2) { const i = hqNum('hr', [1, 2, 3, 4, 5]), p = HQ.hide[i]; for (const it of HQ.list) if (it.bal && it.g.visible) { it.bal.rotation.z = Math.sin(HQ.t * 0.9) * 0.05; it.bal.rotation.x = Math.cos(HQ.t * 0.7) * 0.05; } if (p && (HQ.hum -= dt) <= 0) { HQ.hum = 6.5; const o = (Math.random() * 7) | 0; for (let k = 0; k < 4; k++) setTimeout(() => { if (curMap === 'lullaby') hqNoteAt(HQ_AIR[o + k], p, 0.5, 0.17, 'sine', 9); }, k * 420); } }
  // four ordinary evenings
  let any = 0; for (const n of [1, 2, 4, 5]) if (HQ.run[n] > 0) { HQ.run[n] -= dt; any++; if (HQ.run[n] <= 0) { HQ.run[n] = 0; hqLook(n, false); } else hqEvening(n, dt); }
  if (any === 4 && c === 4 && zsHas('hscreen') && zsHostSide() && zsFlag('hroutine')) { showBanner('EVERY CLOCK ON THE STREET STRUCK AT ONCE', ''); try { for (let i = 0; i < 4; i++) setTimeout(() => tone(131, 2.2, 0.2, 'sine', 129), i * 900); } catch (e) {} zsCheckChapter(); }
  if (HQ.scr && P.y < 1.5 && Math.hypot(P.x - 24, P.z + 14.6) < 9 && (HQ.scrT = (HQ.scrT || 0) - dt) <= 0) { HQ.scrT = 0.2; hqDrawScreens(HQ.t); }
  if (HQ.hands) { const s = Math.floor(HQ.t); HQ.hands[2].rotation.z = -s / 60 * TAU; HQ.hands[1].rotation.z = -(20 + HQ.t / 60) / 60 * TAU; HQ.hands[0].rotation.z = -(4 + 20 / 60) / 12 * TAU; if (s !== HQ.sec) { HQ.sec = s; if (zsHas('hsong')) hqNoteAt(s % 2 ? 2100 : 1700, hsAt(6, 1.15, 7.0), 0.03, 0.05, 'square', 5); } }
  if (HQ.mug && zsHas('hsong') && Math.random() < dt * 3) puff(HQ.mug.x, HQ.mug.y + 0.12, HQ.mug.z, { color: 0xdfe6ea, size: 0.03, grow: 0.1, life: 1.3, vy: 0.16, op: 0.25 });
  if (HQ.pow) { HQ.gen.position.y = HD_Y + 0.03 + Math.sin(HQ.t * 70) * 0.002; if ((HQ.genT = (HQ.genT || 0) - dt) <= 0) { HQ.genT = 0.5; if (Math.hypot(P.x - 16.3, P.z - 38.5) < 22) try { tone(48, 0.55, 0.1, 'sawtooth', 50, at(16.3, 38.5, 5, HD_Y)); } catch (e) {} } if (Math.random() < dt * 2) puff(16.8, HD_Y + 0.5, 38.4, { color: 0x6a6a6a, size: 0.08, grow: 0.4, life: 1.4, vx: 0.3, vy: 0.3, op: 0.25 }); }
  for (const v of HQ.valves) if (v.spin > 0) { v.spin = Math.max(0, v.spin - dt * 3); v.w.rotation.z -= dt * 5; }
  hqHold(dt); hqEmberTick(dt);
  HQ.railK = (HQ.railK || 0) + ((HQ.railTo || 0) - (HQ.railK || 0)) * Math.min(1, dt * 2.5); HQ.rail.position.x = -36.4 + 2.9 * (1 - HQ.railK);
  if (HQ.puffT > 0) { HQ.puffT -= dt; if (Math.random() < dt * 5) { const a = P.yaw || 0; puff(P.x - Math.sin(a) * 0.9 + rnd(-0.2, 0.2), (P.y || 0) + 1.5, P.z - Math.cos(a) * 0.9 + rnd(-0.2, 0.2), { color: 0xd8dcd8, size: 0.16, grow: 0.7, life: 3.4, vy: 0.22, op: 0.22 }); } }
  // a long way off, somebody plays the five notes back
  if (zsHas('hend')) { HQ.farT += dt; const T = HQ.farT % 38, i = Math.floor(T / 0.8), on = i < HQ.tune.length; HQ.farM.opacity = on ? Math.max(0.15, Math.sin((T / 0.8 % 1) * Math.PI)) : 0.12; if (on && i !== HQ.farI) hqNoteAt(HQ_NOTE[HQ.tune[i]] / 2, HQ.far.position, 1.6, 0.2, 'sine', 70); HQ.farI = on ? i : -1; }
  if (HQ.left > 0 && !zsHas('hdawn')) { HQ.left -= dt; const g = hqGen(); if (hqNum('hl' + g + '_', [1, 2, 3, 4, 5, 6, 7]) === 7) { if (zsHostSide() && zsFlag('hdawn')) { showBanner('GOOD MORNING', ''); zsCheckChapter(); setTimeout(() => zsDialog([['sparks', 'They are sitting down. On the kerb. All of them, they are just... sitting down.'], ['doc', 'Let them.'], ['tank', 'There is a light on in the tree.']]), 2500); } } else if (HQ.left <= 0) { HQ.left = 0; showBanner('THE MILK HAS GONE COLD', 'there is more in the pan'); if (zsHostSide()) zsFlag('hlf' + g); } }
  for (let i = HQ.bottles.length - 1; i >= 0; i--) { const b = HQ.bottles[i]; b.t += dt / 0.95; const k = Math.min(1, b.t); b.m.position.lerpVectors(b.a, b.b, k); b.m.position.y += Math.sin(k * Math.PI) * Math.min(1.1, 2.7 - Math.max(b.a.y, 1.6)); b.m.rotation.x += dt * 11; if (k >= 1) { scene.remove(b.m); HQ.bottles.splice(i, 1); hqSpill(b.b); } }
  for (let i = HQ.puddles.length - 1; i >= 0; i--) { const q = HQ.puddles[i]; q.t -= dt; q.m.scale.setScalar(Math.min(1, (7 - q.t) * 4)); q.m.material.opacity = Math.min(0.75, q.t * 0.6); if (q.t <= 0) { scene.remove(q.m); q.m.material.dispose(); HQ.puddles.splice(i, 1); continue; } if (Math.hypot(P.x - q.x, P.z - q.z) < 1.6 && Math.abs((P.y || 0) - q.y) < 0.7 && NOW - (HQ.burnT || 0) > 0.55 && G.state === 'playing') { HQ.burnT = NOW; G.killer = null; hurtPlayer(12, q.x, q.z); } }
  hqHoopTick();
}
function hqSpill(p) { try { burst(0.3, 5200, 0.3, 'highpass', at(p.x, p.z, 20, p.y)); for (let i = 0; i < 8; i++) puff(p.x + rnd(-0.4, 0.4), p.y + 0.15, p.z + rnd(-0.4, 0.4), { color: 0x9a5cff, size: 0.2, grow: 0.8, life: 0.7, vy: 0.6, op: 0.6 }); } catch (e) {} const m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 26), HQ.mats.purple.clone()); m.rotation.x = -Math.PI / 2; const y = groundAt(p.x, p.z, p.y + 0.5); m.position.set(p.x, y + 0.03, p.z); scene.add(m); HQ.puddles.push({ m, x: p.x, y, z: p.z, t: 7 }); }
// what one evening looks and sounds like
function hqLook(n, on) { if (n === 2 && HQ.tvM) HQ.tvM.visible = on; }
function hqEvening(n, dt) {
  hqLook(n, true); const T = HQ.t;
  if (n === 1) { HQ.disc.rotation.y -= dt * 3.4; if ((HQ.n1 = (HQ.n1 || 0) - dt) <= 0) { HQ.n1 = 0.42; const i = Math.floor(T / 0.42), p = hsAt(1, 1.12, 0.9); hqNoteAt([196, 247, 294, 247, 220, 262, 330, 262][i % 8], p, 0.5, 0.13, 'triangle', 10); if (i % 2) hqNoteAt(98, p, 0.3, 0.1, 'sine', 10); } }
  if (n === 2 && (HQ.n2 = (HQ.n2 || 0) - dt) <= 0) { HQ.n2 = 0.12; const { g, t } = HQ.tv; g.fillStyle = '#23405a'; g.fillRect(0, 0, 256, 144); g.fillStyle = '#c8a888'; g.beginPath(); g.arc(128, 66, 24, 0, TAU); g.fill(); g.fillStyle = '#2a2a34'; g.fillRect(88, 92, 80, 52); g.fillStyle = '#5a1a1a'; g.fillRect(118, 82 + (Math.sin(T * 14) > 0 ? 1 : 0), 20, 3); g.fillStyle = '#e8e4d8'; g.fillRect(0, 118, 256, 14); g.fillStyle = '#3a3a3a'; for (let i = 0; i < 8; i++) g.fillRect(((i * 42 - T * 40) % 336 + 336) % 336 - 40, 122, 28, 6); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 144; y += 3) g.fillRect(0, y, 256, 1); t.needsUpdate = true; if (Math.random() < 0.5) hqNoteAt(150 + Math.random() * 90, hsAt(2, 0.6, 6.7), 0.1, 0.07, 'sawtooth', 9); }
  if (n === 4) { const p = HQ.kettle; if (Math.random() < dt * 14) puff(p.x, p.y + 0.24, p.z, { color: 0xe8eef0, size: 0.06, grow: 0.35, life: 1.1, vy: 0.5, op: 0.4 }); if ((HQ.n4 = (HQ.n4 || 0) - dt) <= 0) { HQ.n4 = 0.5; hqNoteAt(HQ_RUN - HQ.run[4] > 6 ? 2350 : 300, p, 0.55, 0.06, 'sine', 9); } }
  if (n === 5 && (HQ.n5 = (HQ.n5 || 0) - dt) <= 0) { HQ.n5 = 0.55; const i = Math.floor(T / 0.55), p = hsAt(5, 1.6, 3.2); if (i % 13 < 11) { hqNoteAt(HQ_AIR[i % 13], p, 1.1, 0.17, 'triangle', 12); if (i % 4 === 0) hqNoteAt(HQ_AIR[i % 13] / 4, p, 1.4, 0.12, 'triangle', 12); } }
}
// the green, and the pan (the host counts; the others work out the same picture from ZS.cook and the flags)
const HQ_LAP = 11, HQ_GAP = (11.5 / 12) * TAU + 0.35, HQ_STOVE = 60;
function hqNearRing() { const H = HQ_RING; return (Math.hypot(P.x - H.x, P.z - H.z) < H.r && Math.abs((P.y || 0) - H.y) < 2.4 && !ZC.down && !ZC.dead) || (zcInGame() && [...ZC.rem.values()].some(R => R.inGame && R.a && !R.dn && Math.hypot(R.x - H.x, R.z - H.z) < H.r)); }
function hqHold(dt) {
  const c = zsChapterNow(), host = zsHostSide();
  if (host && (c === 5 || c === 8) && ZS.cook >= 0 && Math.random() < dt * 0.6 && Z.toSpawn < 4) { Z.toSpawn += 2; Z.active = true; }
  if (c === 5) {      // something small and bright goes round the ring, hand to hand. It stops at the gap until somebody passes it on
    const n = hqPass(); if (host) { if (HQ.lapN !== n) { HQ.lapN = n; HQ.lapT = 0; } if (n >= 4) { ZS.cook = -1; if (zsFlag('hring')) { showBanner('THEY ALL LOOKED UP', ''); try { burst(1.4, 260, 0.4, 'lowpass', at(0, -20, 40, HD_Y)); } catch (e) {} zsCheckChapter(); } return; } if (HQ.walkT >= 30 && hqNearRing()) HQ.lapT = Math.min(HQ_LAP, HQ.lapT + dt); else if (ZS.cook < 0) return; ZS.cook = Math.min(0.999, (n + HQ.lapT / HQ_LAP) / 4); }
    return;
  }
  if (c !== 8 || ZS.cook < 0) { HQ.fire.visible = false; return; }
  // the pan: the flame is up or down, the heat drifts after it, and only a slow steam does any good
  HQ.heat = clamp(HQ.heat + (HQ.flame ? 0.055 : -0.04) * dt, 0, 1); HQ.panM.visible = true; HQ.fire.visible = true; HQ.fire.scale.y = HQ.flame ? 1 + Math.sin(HQ.t * 21) * 0.12 : 0.3; if (HQ.spill > 0) HQ.spill -= dt;
  const good = HQ.heat >= 0.42 && HQ.heat < 0.76, hot = HQ.heat >= 0.76, p = hqStove7(); HQ.bubbles.forEach((b, i) => { b.visible = HQ.heat > 0.3 + i * 0.06; b.scale.setScalar(0.6 + Math.abs(Math.sin(HQ.t * (3 + i * 0.4) + i)) * (hot ? 1.5 : 0.8)); }); HQ.milkTop.position.y = 0.088 + HQ.heat * 0.01 + (hot ? (HQ.heat - 0.76) * 0.09 : 0);
  if (Math.random() < dt * (hot ? 16 : good ? 6 : 1.5)) puff(p.x, p.y + 0.15, p.z, { color: zsHas('hin1') ? 0xe4f0d0 : 0xf0f0e8, size: 0.07, grow: 0.3, life: 1.2, vy: hot ? 0.8 : 0.4, op: 0.3 });
  if ((HQ.simT = (HQ.simT || 0) - dt) <= 0) { HQ.simT = hot ? 0.16 : good ? 0.5 : 1.1; hqNoteAt(170 + HQ.heat * 420 + Math.random() * 60, p, 0.07, hot ? 0.1 : 0.05, 'sine', 9); }
  if (HQ.heat >= 1) { HQ.heat = 0.8; HQ.flame = 0; HQ.spill = 3; if (host) ZS.cookT = Math.max(ZS.cookT > HQ_STOVE * 0.67 ? HQ_STOVE * 0.67 : ZS.cookT > HQ_STOVE / 3 + 0.5 ? HQ_STOVE / 3 + 0.5 : 0, ZS.cookT - 9); try { burst(1.1, 3800, 0.3, 'highpass', at(p.x, p.z, 14, p.y)); } catch (e) {} for (let i = 0; i < 10; i++) puff(p.x + rnd(-0.2, 0.2), p.y + 0.1, p.z + rnd(-0.2, 0.2), { color: 0xe8eed8, size: 0.14, grow: 0.6, life: 1, vy: 0.7, op: 0.5 }); }
  if (!host) return; if (good && !hqWants()) ZS.cookT += dt; ZS.cook = Math.min(0.999, ZS.cookT / HQ_STOVE);
  if (ZS.cookT >= HQ_STOVE && zsHas('hin2')) { ZS.cook = -1; ZS.cookT = 0; if (zsFlag('hcook')) { showBanner('IT SMELLS LIKE SOMEBODY\'S HOUSE', ''); zsCheckChapter(); } }
}
// where the ember is: which of the eleven has it, and the hand that holds it out
function hqEmberTick(dt) {
  if (!HQ.ember) { const g = HQ.ember = hqG(0, 0, 0); g.put(hqCyl(0.007, 0.005, 0.1, 8), 'hdMilk', 0, 0, 0.05, Math.PI / 2); g.put(hqBall(0.011, 8), hqGlow(0xff5a18, 4), 0, 0, 0.102); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: HQ.farM.map, color: 0xff8a40, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); h.scale.set(0.3, 0.3, 1); h.position.z = 0.1; g.add(h); g.visible = false; HQ.halo = h; }
  const f = zsChapterNow() === 5 ? hqLap() : -1, g = HQ.ember; g.visible = f >= 0; for (const w of HQ.walkers) w.has = 0; if (f < 0) return; HQ.halo.material.opacity = 0.5 + Math.sin(HQ.t * 3) * 0.25;
  if (f >= 0.98) { g.position.set(Math.cos(HQ_GAP) * 3.0, HD_Y + 1.34 + Math.sin(HQ.t * 2) * 0.02, -20 + Math.sin(HQ_GAP) * 3.0); g.rotation.y = Math.PI / 2 - HQ_GAP; const w = HQ.walkers[10]; if (w) w.has = 1; }
  else { const i = Math.min(10, Math.floor(f / 0.98 * 11)), w = HQ.walkers[i]; if (w) { w.has = 1; w.g.updateMatrixWorld(); g.position.copy(w.arms[1].localToWorld(new THREE.Vector3(0, -0.62, 0.03))); g.rotation.y = w.g.rotation.y; if (i !== HQ.emI) { HQ.emI = i; const e = w.head.getWorldPosition(new THREE.Vector3()); hqNoteAt(HQ_AIR[i] / 2, e, 0.7, 0.09, 'sine', 26); setTimeout(() => { if (curMap === 'lullaby') for (let k = 0; k < 3; k++) puff(e.x, e.y, e.z, { color: 0xd8dce0, size: 0.06, grow: 0.35, life: 2, vy: 0.25, op: 0.28 }); }, 500); } } }
}
function hqHoopTick() { if (HQ.hooped || !HD.hoop) return; for (const g of grenadesInFlight) { const p = g.m && g.m.position; if (p && Math.hypot(p.x - HD.hoop[0], p.z - HD.hoop[2]) < 0.34 && Math.abs(p.y - HD.hoop[1]) < 0.3 && g.vy < 0) { HQ.hooped = true; G.points += 1000; showBanner('SWISH', '+1000 points'); try { sfx.streak(); } catch (e) {} } } }
function hqBounce() { if (!HD.tramp || G.state !== 'playing' || !P.onGround) return; if (Math.hypot(P.x - HD.tramp[0], P.z - HD.tramp[1]) < 1.6 && P.y > HD_Y + 0.5 && P.y < HD_Y + 1.1) { P.vy = 8.6; P.onGround = false; P.y += 0.03; try { tone(120, 0.25, 0.2, 'sine', 260); } catch (e) {} } }

/* ---------- the lane plugs into the engine (zquest.js) */
ZQUEST.lullaby = {
  build: hlBuild, clear: hlClear, chapter: hlChapter, sub: hlSub, count: hlCount, bar: hlBar, sync: hlSync, event: hlEvent, tick: hlTick, dropKeys: hlDropKeys,
  slow: hqLights, always: hqBounce, nudges: HS_NUDGE, reward: 'lullaby',
};
