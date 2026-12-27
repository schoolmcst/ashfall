/* ================================================================== LULLABY LANE: the puzzles
   Ten chapters, each one something ordinary a street does: get the lights on, take in the empties, hide and seek, a music
   box, a house viewing, a walk in the night, the pint order, a bell on a counter, warm milk, one last round.
   How it works: everything that can be used is an entry in HQ.list {id, at, r, on(), txt(), use()}. What has happened is
   only ever a set of flags (ZS.flags); hqSync() makes the street match the flags, so a co-op friend who joins late sees the
   same street. Things that are not kept (a bell rung, a kettle put on, a wheel turned) go to everyone as events (hqSend).
   Every game deals the secrets again from HQ.seed: where things hide, the tune, the pint order, which wheels, which tanks. */
const HQ = { list: [], blocks: [], seed: 0, n: -1, t: 0, tickT: 0, run: {}, valves: [], walkers: [], puddles: [], bottles: [], porch: [], knocks: 0 };
const HQ_HOUSES = [1, 2, 3, 4, 5, 7], HQ_NOTE = { 1: 392, 2: 440, 3: 523.25, 4: 587.33, 5: 659.25, 7: 329.63, 6: 233.08 };
const HQ_AIR = [523.25, 440, 392, 440, 523.25, 587.33, 523.25, 392, 440, 392, 329.63];                                   // the lullaby itself (ours)
const HQ_RUN = 75, HQ_ROUND = 170, HQ_RING = { x: 0, z: -20, y: HD_Y, r: 9, secs: 50 };
const HQ_TANKS = [-30, -33.2, -36.4, -39.6];
const hqOn = () => curMap === 'lullaby' && M && M.mode === 'zomb' && !ZS.off;
const hqAll = (...ids) => ids.every(zsHas), hqNum = (pre, list) => list.filter(i => zsHas(pre + i)).length;
const hqKnown = id => id === 'power' || id === 'blood' || /^h[a-z0-9_]{2,10}$/.test(id);
const hqBell = n => hsAt(n, n === 1 || n === 4 ? -0.05 : 3.55, -0.13, HD_F + 1.2), hqStep = n => hsAt(n, n === 1 || n === 4 ? -2.0 : 1.55, -0.55, 0);
const hqStove7 = () => hsAt(7, -1.18, 2.55, HD_F + 0.92);

/* ---------- which chapter, which part of it, and how far */
function hqChapter() {
  return !zsHas('power') ? 0 : !zsHas('hbook') ? 1 : !zsHas('hr5') ? 2 : !zsHas('hsong') ? 3 : !zsHas('hroutine') ? 4 : !zsHas('hring') ? 5 : !zsHas('hvalve') ? 6 : !zsHas('blood') ? 7 : !zsHas('hcook') ? 8 : !zsHas('hend') ? 9 : 10;
}
const hqGen = () => { let g = 0; while (zsHas('hlf' + g)) g++; return g; };
const hqWet = () => hqNum('hwat', [1, 2, 3]);
function hqSub() {
  switch (zsChapterNow()) {
    case 1: return zsHas('hfloat') ? 2 : hqNum('hb', HQ_HOUSES) === 6 ? 1 : 0;
    case 3: return zsHas('hwind') ? 1 : 0;
    case 4: return zsHas('hscreen') ? 2 : hqAll('hm1', 'hm2', 'hm3', 'hm4') ? 1 : 0;
    case 7: return HQ.keys ? 2 : zsHas('hbell') ? 1 : 0;
    case 8: return !zsHas('hseed') ? 0 : !zsHas('hplant') ? 1 : !zsHas('hleaf') ? 2 : !zsHas('hhoney') ? 3 : !zsHas('hmilk') ? 4 : 5;
    case 9: return zsHas('hdawn') ? 1 : 0;
  }
  return 0;
}
function hqCount() {
  const c = zsChapterNow(), s = hqSub();
  if (c === 0) return [hqNum('h', ['gas', 'plug']), 2];
  if (c === 1 && !s) return [hqNum('hb', HQ_HOUSES), 6];
  if (c === 2) return [hqNum('hr', [1, 2, 3, 4, 5]), 5];
  if (c === 3 && s) return [HQ.prog || 0, HQ.tune.length];
  if (c === 4 && !s) return [hqNum('hm', [1, 2, 3, 4]), 4];
  if (c === 4 && s === 2) return [hqRunning(), 4];
  if (c === 8 && s === 2) return [hqWet(), 3];
  if (c === 9 && !s && HQ.left > 0) return [hqNum('hl' + hqGen() + '_', [1, 2, 3, 4, 5, 6, 7]), 7];
  return null;
}
const hqRunning = () => [1, 2, 4, 5].filter(n => HQ.run[n] > 0).length;
// the bar under the top edge: holding a spot, or the time left on the last round
function hqBar() {
  if (ZS.off || curMap !== 'lullaby') return null;
  if (ZS.cook >= 0 && ZS.cook < 1) return { t: zsChapterNow() === 5 ? 'STAY WITH THEM' : HQ.stir > 15 ? 'IT IS CATCHING · STIR IT' : 'KEEP IT WARM', k: ZS.cook };
  if (HQ.left > 0 && zsChapterNow() === 9 && !zsHas('hdawn')) return { t: 'BEFORE IT GETS LIGHT · ' + Math.ceil(HQ.left), k: HQ.left / HQ_ROUND };
  return null;
}

/* ---------- little builders */
const hqM = (c, r = 0.6, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: r }, o || {}));
const hqGlow = (c, k = 1.4) => new THREE.MeshStandardMaterial({ color: 0x080808, emissive: C(c), emissiveIntensity: k, roughness: 0.5 });
function hqG(x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  g.put = (geo, mat, px = 0, py = 0, pz = 0, rx = 0, rY = 0, rz = 0) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? MAT[mat] : mat); m.position.set(px, py, pz); m.rotation.set(rx, rY, rz); m.castShadow = true; g.add(m); return m; };
  scene.add(g); HQ.stuff.push(g); return g;
}
const hqBox = (w, h, d) => new THREE.BoxGeometry(w, h, d), hqCyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), hqBall = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(6, n - 3));
function hqCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (draw) draw(g, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return { c, g, t }; }
function hqBottle(g, x, y, z, milk = 1) {                                                            // a pint bottle: 0 empty, 1 milk
  g.put(new THREE.LatheGeometry([[0.001, 0], [0.036, 0], [0.038, 0.02], [0.038, 0.12], [0.03, 0.155], [0.018, 0.185], [0.018, 0.215], [0.022, 0.222], [0.001, 0.222]].map(p => new THREE.Vector2(p[0], p[1])), 14), HQ.mats.glass, x, y, z);
  if (milk) g.put(hqCyl(0.034, 0.034, 0.13, 12), 'hdMilk', x, y + 0.075, z); g.put(hqCyl(0.021, 0.021, 0.01, 10), 'steel', x, y + 0.223, z);
}
// something you can use. o: r (reach), on (shown and usable), txt (words, a string or a function), use, g (its model), say
function hqAdd(id, at, o) { const it = Object.assign({ id, at, r: 1.6, on: () => true }, o); HQ.list.push(it); return it; }
const hqTxt = it => typeof it.txt === 'function' ? it.txt() : it.txt;
// a line from the survivor you play (or a fixed one), never on top of a scene
function hqSay(lines) { if (!ZS.playing) zsDialog(Array.isArray(lines[0]) ? lines : [[ZL.char, lines]]); }
const hqNoteAt = (f, p, d = 0.6, v = 0.16, type = 'triangle', ref = 14) => { try { tone(f, d, v, type, f, at(p.x, p.z, ref, p.y)); } catch (e) {} };

/* ---------- things that shut a way until the story opens it (never for sale) */
function hqBlock(id, open, x, z, w, d, y, h, make, move) {
  const box = mkBox(x, z, w, d, h, { y, walk: h < 0.3 }), proxy = new THREE.Mesh(hqBox(w, h, d), proxyMat); boxes.push(box);
  proxy.position.set(x, y + h / 2, z); proxy.visible = false; proxy.userData.ray = true; scene.add(proxy); proxy.updateMatrixWorld(); wallMeshes.push(proxy);
  const g = hqG(x, y, z); make(g); HQ.blocks.push({ id, open, box, proxy, g, move, k: 0, done: false });
}
function hqUnblock(b, quiet) {
  b.done = true; let i = boxes.indexOf(b.box); if (i >= 0) boxes.splice(i, 1); i = wallMeshes.indexOf(b.proxy); if (i >= 0) wallMeshes.splice(i, 1); scene.remove(b.proxy); b.proxy = null;
  boxGridDirty = true; buildNav(); Z.navGen = (Z.navGen || 0) + 1; if (quiet) b.k = 1;
  try { const p = b.g.position; burst(0.8, 300, 0.3, 'lowpass', at(p.x, p.z, 20, p.y)); tone(70, 0.9, 0.16, 'sawtooth', 48, at(p.x, p.z, 20, p.y)); } catch (e) {}
}

/* ---------- a new game: deal the secrets, put everything in its place */
function hqBuild() {
  const R = makeRng(HQ.seed = window.HQ_SEED || (zcInGame() ? strHash('hood' + ZC.gid) : (Math.random() * 1e9) | 0) + 1);
  const deal = (a, n) => { const l = a.slice(), o = []; while (o.length < n) o.push(l.splice((R() * l.length) | 0, 1)[0]); return o; }, pick = a => a[(R() * a.length) | 0];
  Object.assign(HQ, { list: [], blocks: [], stuff: [], n: -1, t: 0, tickT: 0, run: {}, valves: [], walkers: [], puddles: [], bottles: [], porch: [], prog: 0, tuneT: 0, left: 0, stir: 0, keys: null, inv: 0, bossT: 0, dawn: 0, wetRound: 99, lastR: 0, sheet: null, blink: {}, gnomes: new Set(), hooped: false, hum: 2, walkT: -1, look: null });
  HQ.mats = HQ.mats || { glass: new THREE.MeshStandardMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1 }), red: hqM(0xb8281e, 0.35), brass: hqM(0xb58a3c, 0.3, { metalness: 0.85 }), fur: hqM(0xd9c6ac, 1), ear: hqM(0xd99a9a, 1), skin: hqM(0xc9b4a4, 0.8), gown: [0xdfe3ea, 0xe6d9dc, 0xd3dfe6, 0xe8e2cf].map(c => hqM(c, 0.95, { side: THREE.DoubleSide })), hair: [0x5a4a3c, 0x9a948c, 0x2c2622, 0x8a6a42].map(c => hqM(c, 1)), dark: hqM(0x17181b, 0.6), purple: new THREE.MeshStandardMaterial({ color: 0x4a1a70, emissive: C(0x7a2cff), emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.8 }) };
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
  hqTrees(); hqLampPools(); hqLights();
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
function hqClear() {
  HQ.pool = null;
  for (const b of HQ.blocks) { let i = boxes.indexOf(b.box); if (i >= 0) boxes.splice(i, 1); if (b.proxy) { i = wallMeshes.indexOf(b.proxy); if (i >= 0) wallMeshes.splice(i, 1); scene.remove(b.proxy); } }
  for (const b of HQ.solid || []) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); } HQ.solid = [];
  for (const g of (HQ.stuff || []).concat(HQ.walkers.map(w => w.g), HQ.puddles.map(p => p.m), HQ.bottles.map(b => b.m))) scene.remove(g);
  HQ.stuff = []; HQ.list = []; HQ.blocks = []; HQ.walkers = []; HQ.puddles = []; HQ.bottles = []; HQ.porch = []; hqSheet(null);
  if (MAT.hdWarm) { MAT.hdWarm.emissiveIntensity = 1.5; MAT.hdCold.emissiveIntensity = 1.2; }
  if (HQ.dawn > 0 && MAPS[curMap]) { HQ.dawn = 0; try { applyEnv(MAPS[curMap].env); } catch (e) {} }
}
const hqSolid = (x, z, w, d, y, h) => { const b = mkBox(x, z, w, d, h, { y, walk: false }); boxes.push(b); HQ.solid.push(b); };

/* ---------- above ground: petrol, the spark plug, empties, the float, the rabbit, the porches */
function hqStreet(R, deal) {
  const mt = HQ.mats, Y = HD_Y;
  { const [x, z, y] = [[-43.4, 26.4, Y + 0.05], [-34.7, 36.9, Y], [30.9, 27.4, Y]][(R() * 3) | 0], g = hqG(x, y, z, 0.5);          // a jerry can
    g.put(hqBox(0.34, 0.4, 0.16), mt.red, 0, 0.21, 0); g.put(hqBox(0.24, 0.26, 0.17), hqM(0x8e1c14, 0.4), 0, 0.2, 0); for (const u of [-0.08, 0, 0.08]) g.put(hqBox(0.02, 0.07, 0.03), mt.red, u, 0.46, 0); g.put(hqBox(0.22, 0.02, 0.03), mt.red, 0, 0.5, 0); g.put(hqCyl(0.03, 0.03, 0.08), 'steel', 0.13, 0.44, 0, 0, 0, -0.5);
    hqAdd('hgas', { x, y, z }, { g, on: () => !zsHas('hgas'), txt: 'A PETROL CAN · HALF FULL · PRESS # TO TAKE IT', use: () => hqTake('hgas', 'A PETROL CAN', 'about an hour in it') }); }
  { const p = [hsAt(1, 4.95, 0.42, HD_F + 0.92), hsAt(2, -2.62, 5.6, HD_F + 0.78), hsAt(1, 3.3, 4.6, HD_F + 0.78)][(R() * 3) | 0], g = hqG(p.x, p.y, p.z);     // a pickle jar with a spark plug in the brine
    g.put(hqCyl(0.06, 0.06, 0.15, 18), new THREE.MeshStandardMaterial({ color: 0xa8c060, transparent: true, opacity: 0.45, roughness: 0.05 }), 0, 0.08, 0); g.put(hqCyl(0.062, 0.062, 0.025, 18), 'hdGreen', 0, 0.165, 0); for (let i = 0; i < 4; i++) g.put(hqCyl(0.014, 0.014, 0.09, 8), 'hdGreen', Math.cos(i * 1.7) * 0.03, 0.07, Math.sin(i * 1.7) * 0.03, 0.2 * i, 0, 0.3); g.put(hqCyl(0.009, 0.009, 0.06, 8), 'hdMilk', 0.01, 0.06, 0.03, 0.3, 0, 0.5); g.put(hqCyl(0.012, 0.012, 0.025, 6), 'steel', 0.02, 0.03, 0.035, 0.3, 0, 0.5);
    hqAdd('hplug', p, { g, on: () => !zsHas('hplug'), txt: 'A JAR OF PICKLES · ONE OF THEM IS A SPARK PLUG · PRESS # TO FISH IT OUT', use: () => hqTake('hplug', 'A SPARK PLUG', 'it smells of vinegar') }); }
  { const g = hqG(16.3, Y + 0.03, 38.55); hqSolid(16.3, 38.55, 0.95, 0.6, Y, 0.85);                      // the generator
    g.put(hqBox(0.62, 0.36, 0.44), 'hdBlack', 0, 0.42, 0); g.put(hqBox(0.42, 0.16, 0.4), mt.red, -0.06, 0.68, 0); g.put(hqCyl(0.045, 0.045, 0.03), 'steel', -0.06, 0.775, 0); g.put(hqCyl(0.15, 0.15, 0.1, 18), 'steel', 0.37, 0.42, 0, 0, 0, Math.PI / 2); g.put(hqCyl(0.11, 0.11, 0.02, 18), 'hdBlack', 0.43, 0.42, 0, 0, 0, Math.PI / 2); g.put(hqBox(0.2, 0.2, 0.03), 'hdMilk', -0.12, 0.42, 0.235); for (const u of [-0.17, -0.07]) g.put(hqCyl(0.03, 0.03, 0.02, 10), 'hdBlack', u, 0.43, 0.255, Math.PI / 2);
    for (const s of [-1, 1]) { for (const u of [-1, 1]) g.put(hqCyl(0.02, 0.02, 0.76, 8), 'steel', u * 0.42, 0.4, s * 0.27); g.put(hqCyl(0.02, 0.02, 0.86, 8), 'steel', 0, 0.78, s * 0.27, 0, 0, Math.PI / 2); g.put(hqCyl(0.02, 0.02, 0.86, 8), 'steel', 0, 0.08, s * 0.27, 0, 0, Math.PI / 2); } HQ.genLamp = g.put(hqBall(0.018, 8), hqGlow(0xff3020, 1.5), -0.02, 0.5, 0.255); HQ.gen = g;
    hqAdd('gen', { x: 16.3, y: Y, z: 38.9 }, { r: 1.9, glint: 0, on: () => !zsHas('power'), txt: () => !zsHas('hgas') ? 'A GENERATOR · THE TANK IS DRY' + (zsHas('hplug') ? '' : ' AND SOMEBODY TOOK THE SPARK PLUG OUT') : !zsHas('hplug') ? 'A GENERATOR · THERE IS A HOLE WHERE THE SPARK PLUG GOES' : 'A GENERATOR · PRESS # TO PULL THE CORD', use: () => { if (!hqAll('hgas', 'hplug')) return; zsFlag('power'); zsCheckChapter(); } }); }
  // the empties, on the step of every house but one
  for (const n of HQ_HOUSES) { const p = hqStep(n); p.y = groundAt(p.x, p.z, Y + 1.2); const g = hqG(p.x, p.y, p.z, n); g.put(hqBox(0.3, 0.015, 0.22), 'steel', 0, 0.01, 0); for (const [u, v] of [[-0.07, -0.05], [0.07, -0.05], [-0.07, 0.05], [0.07, 0.05]].slice(0, Math.min(4, Math.max(1, HQ.pints[n])))) hqBottle(g, u, 0.015, v, 0); for (const s of [-1, 1]) g.put(hqBox(0.01, 0.2, 0.01), 'steel', s * 0.14, 0.1, 0); g.put(hqBox(0.29, 0.01, 0.01), 'steel', 0, 0.2, 0);
    hqAdd('hb' + n, p, { g, r: 1.5, on: () => zsHas('power') && !zsHas('hb' + n), show: () => !zsHas('hb' + n), txt: 'EMPTY BOTTLES · PRESS # TO TAKE THEM IN', use: () => hqTake('hb' + n, `NO. ${n}`, n === 3 ? 'one of them has flower petals in it' : 'rinsed and put out neatly') }); }
  { const g = hqG(-0.18, Y + 0.7, 40.21); for (const [u, v] of [[-0.12, -0.12], [0, -0.12], [0.12, -0.12], [-0.12, 0.1], [0, 0.1], [0.12, 0.1]]) hqBottle(g, u, 0.02, v, 0);
    hqAdd('hfloat', { x: 1.1, y: Y, z: 40.2 }, { g, r: 1.8, glint: 0, on: () => zsHas('power') && !zsHas('hfloat'), show: () => zsHas('hfloat'), txt: () => { const k = hqNum('hb', HQ_HOUSES); return k < 6 ? `THE MILK FLOAT · ONE CRATE IS EMPTY${k ? ` · ${k} OF 6 SETS IN YOUR BAG` : ''}` : 'THE MILK FLOAT · PRESS # TO PUT THE EMPTIES BACK'; }, use: () => { if (hqNum('hb', HQ_HOUSES) === 6) { hqTake('hfloat', 'EVERY SLOT IN THE CRATE IS FULL', 'something in the cab goes click'); } } }); }
  { const g = hqG(0.25, Y + 1.18, 41.35, 0), b = hqCanvas(512, 360, hqBookPage); g.put(hqBox(0.36, 0.03, 0.26), 'leatherBrown' in MAT ? 'leatherBrown' : 'wood', 0, 0, 0, -0.5); g.put(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshStandardMaterial({ map: b.t, roughness: 0.9 }), 0, 0.018, 0.005, -Math.PI / 2 - 0.5 + Math.PI, Math.PI, Math.PI); HQ.bookC = b.c;
    hqAdd('hbook', { x: 0.7, y: Y, z: 41.6 }, { g, r: 1.8, on: () => zsHas('hfloat'), txt: () => HQ.sheet ? '' : `THE DELIVERY BOOK · PRESS # TO ${zsHas('hbook') ? 'READ IT AGAIN' : 'READ IT'}`, use: () => { hqSheet(b.c, { x: 0.7, z: 41.6 }); if (zsFlag('hbook')) zsCheckChapter(); } }); }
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
function hqTake(id, t, sub) { if (!zsFlag(id)) return; try { sfx.pickup(); } catch (e) {} showBanner(t, sub || ''); zsCheckChapter(); }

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
  { const p = hsAt(6, 1.32, 4.72, HD_F + 0.45), g = hqG(p.x, p.y, p.z); g.put(hqCyl(0.042, 0.036, 0.095, 16), 'hdTeal', 0, 0.05, 0); g.put(hqCyl(0.036, 0.036, 0.005, 14), hqM(0x3a2414, 0.2), 0, 0.09, 0); g.put(new THREE.TorusGeometry(0.026, 0.007, 6, 12), 'hdTeal', 0.05, 0.05, 0); HQ.mug = p;
    hqReal(2, p, g, 'A MUG OF TEA · TOO HOT TO HOLD', 'Two sugars, by the smell. Somebody was just here.'); }
  { const p = hsAt(6, -3.25, 3.7, HD_U), g = hqG(p.x, p.y, p.z, 0.7); for (const s of [-1, 1]) { g.put(hqBox(0.09, 0.03, 0.26), 'hdCurt2', s * 0.08, 0.018, s * 0.03); const t = g.put(hqBall(0.05, 10), 'hdCurt2', s * 0.08, 0.045, 0.07 + s * 0.03); t.scale.set(0.95, 0.7, 1.4); g.put(hqBox(0.1, 0.016, 0.27), 'mud', s * 0.08, 0.008, s * 0.03); }
    hqReal(3, p, g, 'SLIPPERS · THERE IS FRESH MUD ON THEM', 'Every other shoe in this house still has a sticker on the sole.'); }
  { const p = hsAt(6, 1.15, 7.08, HD_F + 1.95), g = hqG(p.x, p.y, p.z, hdFace(6, 'F') * Math.PI / 2); g.put(hqCyl(0.17, 0.17, 0.05, 24), 'wood', 0, 0, 0, Math.PI / 2); g.put(hqCyl(0.15, 0.15, 0.055, 24), 'hdMilk', 0, 0, 0, Math.PI / 2); for (let i = 0; i < 12; i++) g.put(hqBox(0.008, 0.02, 0.004), mt.dark, Math.sin(i / 12 * TAU) * 0.125, Math.cos(i / 12 * TAU) * 0.125, 0.029, 0, 0, -i / 12 * TAU); HQ.hands = [0.075, 0.115, 0.12].map((L, i) => { const h = new THREE.Group(), m = new THREE.Mesh(hqBox(i > 1 ? 0.003 : 0.008, L, 0.003), i > 1 ? mt.red : mt.dark); m.position.y = L / 2; h.add(m); h.position.z = 0.03 + i * 0.002; g.add(h); return h; });
    hqReal(4, Object.assign({}, p, { y: Y + HD_F }), g, 'A CLOCK · THIS ONE IS GOING', 'And it is right.'); }
  for (const [a, d, y, t] of [[0.9, 6.3, HD_F, 'A TELEVISION · IT IS CARDBOARD'], [-1.6, 3, HD_F, 'A FRIDGE · IT WAS NEVER PLUGGED IN'], [-2.9, 1.1, HD_F, 'TAPS · THERE ARE NO PIPES'], [-3, 5.2, HD_F, 'FOUR PLACES LAID · THE KNIVES ARE GLUED DOWN'], [3.6, 4.9, HD_F, 'AN ARMCHAIR · STILL IN ITS PLASTIC'], [1.4, 3.4, HD_U, 'A CHILD\'S BED · THE PRICE IS ON THE PILLOW'], [4.9, 9.2, HD_F, 'BOOKS · ONLY THE SPINES'], [-3.4, 9.8, HD_U, 'A NURSERY · NOBODY WAS EXPECTED']]) hqAdd('fake' + t, hsAt(6, a, d, y), { r: 1.0, glint: 0, on: () => zsHas('hsong') && !zsHas('hroutine'), txt: t, use: () => { const p = hsAt(6, a, d, y); try { burst(0.08, 500, 0.25, 'lowpass', at(p.x, p.z, 10, p.y)); } catch (e) {} } });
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
  hqAdd('hscreen', { x: 24.2, y: 0, z: -14.6 }, { r: 2.4, glint: 0, show: () => true, on: () => hqAll('hm1', 'hm2', 'hm3', 'hm4') && !zsHas('hscreen'), txt: 'A WARM CHAIR · SEVEN SCREENS AND ONE THAT ONLY SHOWS SNOW · PRESS # TO WATCH', use: () => { if (!zsFlag('hscreen')) return; zsCheckChapter(); setTimeout(() => zsDialog([['smokes', 'That is number four\'s kitchen. That is... are we on television?'], ['doc', 'They are not live. Look at the lamps. This is an evening. Any evening.'], ['tank', 'A kettle. A record going round. Somebody at the piano, and the news on at number two.'], ['sparks', 'It looks nice. It looks like everybody is home.'], ['tank', 'And the picture jumps when all four are going. Every time. Then it goes to the green.']]), 900); } });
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
    g.put(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ map: v.c.t, roughness: 0.5, emissive: C(0xffffff), emissiveMap: v.c.t, emissiveIntensity: 0.25 }), 0, 0.38, 0.016); g.put(hqCyl(0.045, 0.045, 1.6, 10), 'hdCopper', 0, 0.8, -0.0); v.g = g; HQ.valves.push(v); hqDial(v);
    hqAdd('wheel' + i, { x: x * 0.7, y: 0, z }, { g, r: 1.5, glint: 0, show: () => true, on: () => zsHas('hring') && !zsHas('hvalve'), txt: () => `A WHEEL · ${v.v} · PRESS # TO TURN IT`, use: () => hqSend(`v${i}_${(v.v + 1) % 8}`, P) });
  });
  { const g = hqG(-9.6, 0.86, -44.42); g.put(hqCyl(0.055, 0.06, 0.02, 18), mt.brass, 0, 0.01, 0); const b = g.put(new THREE.SphereGeometry(0.05, 16, 8, 0, TAU, 0, Math.PI / 2), mt.brass, 0, 0.022, 0); b.scale.y = 0.85; g.put(hqCyl(0.007, 0.007, 0.03, 6), 'steel', 0, 0.075, 0);
    hqAdd('hbell', { x: -9.6, y: 0, z: -43.6 }, { g, r: 1.8, on: () => zsHas('hvalve') && !zsHas('hbell'), show: () => true, txt: 'PLEASE RING FOR ATTENTION · PRESS #', use: () => { if (!zsFlag('hbell')) return; for (let i = 0; i < 3; i++) hqNoteAt([1976, 3951, 5925][i], P, 1.6, 0.12 / (i + 1), 'sine', 30); zsCheckChapter(); } }); }
  // the tanks he goes back to
  HQ.tanks = HQ_TANKS.map((z, i) => { const m = hqGlow(0x7a2cff, 0.4), g = hqG(8.62, 1.5, z); g.put(hqCyl(0.15, 0.15, 0.04, 16), m, 0, 0, 0, 0, 0, Math.PI / 2); g.put(hqCyl(0.03, 0.03, 0.16, 8), 'hdCopper', -0.05, -0.62, 0, 0, 0, Math.PI / 2); g.put(hqBox(0.03, 0.05, 0.16), mt.red, -0.1, -0.56, 0); return { m, z, left: 1 }; });
  HQ.tanks.forEach((T, i) => hqAdd('tank' + i, { x: 8.3, y: 0, z: T.z }, { r: 1.5, glint: 0, show: () => true, on: () => HQ.inv > 0 && HQ.lit[HQ.inv - 1] === i, txt: 'THE LAMP ON THIS TANK IS LIT · PRESS # TO OPEN THE TAP', use: () => { if (zsFlag('hp' + HQ.inv)) hqSend('d' + i, P); } }));
}
function hqDial(v) { const { g, c, t } = v.c, w = c.width, h = c.height; g.fillStyle = '#d9d2ba'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a6250'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.textAlign = 'center'; g.fillStyle = '#4a4436'; g.font = 'bold 26px sans-serif'; g.fillText('No. ' + v.h, w / 2, 36); g.fillStyle = '#111'; g.fillRect(28, 52, w - 56, 88); g.fillStyle = '#f4efe0'; g.font = 'bold 74px monospace'; g.fillText(String(v.v), w / 2, 122); t.needsUpdate = true; }

/* ---------- chapters 9 and 10: the plant, the pan, the last round, the tree house */
function hqLater() {
  const Y = HD_Y, mt = HQ.mats;
  { const g = hqG(-14, 0.6, 6, 0.4); g.put(hqCyl(0.135, 0.135, 0.02, 18), 'hdGnomeR', 0.2, -0.48, 0.12, 0.2); g.put(hqBox(0.1, 0.06, 0.004), 'hdCream', 0, 0.03, 0, -0.3); const s = g.put(hqBall(0.014, 8), hqM(0x7a6a4a, 0.5), 0.05, 0.012, 0.03); s.scale.y = 0.7; hqAdd('hseed', { x: -14, y: 0, z: 6.2 }, { g, r: 1.6, on: () => zsHas('blood') && !zsHas('hseed'), txt: 'A BISCUIT TIN · NO BISCUITS · PRESS # TO LOOK INSIDE', use: () => hqTake('hseed', 'ONE SEED', 'wrapped in a page from a colouring book') }); }
  const px = -36.4, pz = -33.05; HQ.plant = hqG(px, Y + 0.76, pz); { const g = HQ.plant; g.put(hqCyl(0.12, 0.09, 0.18, 14), 'terracotta', 0, 0.09, 0); g.put(hqCyl(0.11, 0.11, 0.01, 14), 'soil', 0, 0.178, 0); const top = HQ.sprout = new THREE.Group(); top.position.y = 0.18; g.add(top); const leaf = new THREE.MeshStandardMaterial({ color: 0x4f9a3a, roughness: 0.8, side: THREE.DoubleSide, emissive: C(0x1f5a1a), emissiveIntensity: 0.35 }); const st = new THREE.Mesh(hqCyl(0.008, 0.014, 0.5, 7), leaf); st.position.y = 0.25; top.add(st); for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 0.1 + i * 0.07; for (let f = -3; f <= 3; f++) { const L = 0.2 - Math.abs(f) * 0.035, m = new THREE.Mesh(new THREE.PlaneGeometry(0.026, L), leaf); m.geometry.translate(0, L / 2, 0); m.position.set(Math.cos(a) * 0.05, y, Math.sin(a) * 0.05); m.rotation.set(0, -a + Math.PI / 2, 0); m.rotateX(1.0); m.rotateZ(f * 0.36); top.add(m); } } const bud = new THREE.Mesh(hqBall(0.05), hqM(0x7fbf4a, 0.9, { emissive: C(0x3a7a1a), emissiveIntensity: 0.5 })); bud.scale.y = 1.6; bud.position.y = 0.54; top.add(bud); HQ.bud = bud; }
  hqAdd('hplant', { x: px, y: Y, z: pz + 1 }, { r: 1.7, g: HQ.plant, show: () => zsHas('hplant'), on: () => zsHas('hseed') && !zsHas('hleaf'), txt: () => { const n = hqWet(); if (!zsHas('hplant')) return 'ELEVEN POTS AND ONE GAP · PRESS # TO PLANT IT'; if (n >= 3) return 'IT GREW OVERNIGHT · PRESS # TO TAKE ONE LEAF'; if (!zsHas('hcan')) return 'THE SOIL IS DRY · THERE WAS A CAN BY THE RAIN BARREL'; return Z.round > HQ.wetRound ? 'PRESS # TO WATER IT' : 'STILL DAMP · COME BACK NEXT ROUND'; }, use: () => { const n = hqWet(); if (!zsHas('hplant')) { HQ.wetRound = Z.round - 1; return hqTake('hplant', 'PLANTED', 'it only needs a little water'); } if (n >= 3) return hqTake('hleaf', 'ONE LEAF', 'she only ever took one'); if (zsHas('hcan') && Z.round > HQ.wetRound) { HQ.wetRound = Z.round; hqTake('hwat' + (n + 1), 'WATERED', n < 2 ? 'something moved in the soil' : 'look at it go'); } } });
  { const x = -27.7, z = -20.2, g = hqG(x, Y, z, 0.8); g.put(hqCyl(0.12, 0.13, 0.24, 16), 'hdTeal', 0, 0.13, 0); g.put(hqCyl(0.014, 0.022, 0.32, 8), 'hdTeal', 0.21, 0.2, 0, 0, 0, -0.85); g.put(hqCyl(0.045, 0.02, 0.04, 12), 'hdTeal', 0.33, 0.31, 0, 0, 0, -0.85); g.put(new THREE.TorusGeometry(0.1, 0.01, 6, 16, Math.PI), 'hdTeal', -0.02, 0.24, 0); hqAdd('hcan', { x, y: Y, z }, { g, r: 1.5, on: () => zsHas('hplant') && !zsHas('hcan'), show: () => !zsHas('hcan'), txt: 'A WATERING CAN · A CHILD\'S ONE · PRESS # TO FILL IT', use: () => hqTake('hcan', 'A WATERING CAN', 'full to the top') }); }
  hqAdd('hhoney', { x: 41, y: Y, z: 0.6 }, { r: 1.8, on: () => zsHas('hseed') && !zsHas('hhoney'), txt: 'A HIVE · THE ONLY THING ON THE STREET STILL AT WORK · PRESS # TO ASK NICELY', use: () => { hqTake('hhoney', 'A COMB OF HONEY', 'they did not mind'); for (let i = 0; i < 14; i++) puff(41 + rnd(-0.5, 0.5), Y + 1.2 + rnd(0, 0.5), 0.6 + rnd(-0.5, 0.5), { color: 0xe8b830, size: 0.05, grow: 0.1, life: 2.4, vx: rnd(-1, 1), vy: rnd(0.2, 1), vz: rnd(-1, 1), op: 0.9 }); } });
  { const g = hqG(-9.05, 0.85, -44.35); hqBottle(g, 0, 0, 0, 1); hqAdd('hmilk', { x: -9.1, y: 0, z: -43.6 }, { g, r: 1.7, on: () => zsHas('hseed') && !zsHas('hmilk'), show: () => !zsHas('hmilk'), txt: 'ONE BOTTLE SET APART · THE LABEL ONLY SAYS "WREN" · PRESS # TO TAKE IT', use: () => hqTake('hmilk', 'A BOTTLE OF MILK', 'just milk') }); }
  { const p = hqStove7(), q = Object.assign({}, p, { y: Y + HD_F }), pan = HQ.panM = hqG(p.x, p.y, p.z); pan.put(hqCyl(0.098, 0.098, 0.006, 20), 'hdMilk', 0, 0.09, 0); pan.visible = false; const ready = () => hqAll('hleaf', 'hhoney', 'hmilk') && !zsHas('hcook');
    hqAdd('cook', q, { r: 2.0, on: () => zsHas('blood') && !zsHas('hcook'), show: () => ZS.cook >= 0, g: pan, glint: 0, txt: () => !ready() ? 'A CLEAN PAN · THE RING IS STILL WARM' : ZS.cook < 0 ? 'THE STOVE · PRESS # TO WARM THE MILK' : HQ.stir > 7 ? 'PRESS # TO STIR IT' : 'KEEP IT MOVING', use: () => { if (ready()) hqSend(ZS.cook < 0 ? 'k' : 's', p); } });
    const g = hqG(p.x, p.y - 0.92 + 0.0, p.z); g.visible = false; const c = hsAt(7, -3, 5.4, HD_F + 0.78), cr = hqG(c.x, c.y, c.z); for (let i = 0; i < 7; i++) hqBottle(cr, -0.3 + (i % 4) * 0.13, 0, i > 3 ? 0.12 : 0, 1);
    hqAdd('round', Object.assign({}, c, { y: Y + HD_F }), { g: cr, r: 1.9, on: () => zsHas('hcook') && !zsHas('hdawn') && !(HQ.left > 0), txt: 'SEVEN BOTTLES, STILL WARM · PRESS # TO START THE ROUND', use: () => hqSend('r', c) }); }
  for (const n of [1, 2, 3, 4, 5, 6, 7]) { const p = n === 6 ? hsAt(6, 1.55, -0.55, 0) : hqStep(n); p.y = groundAt(p.x, p.z, Y + 1.2); const g = hqG(p.x, p.y, p.z); hqBottle(g, 0, 0, 0, 1); hqAdd('drop' + n, p, { g, r: 1.9, show: () => zsHas(`hl${hqGen()}_${n}`), on: () => HQ.left > 0 && !zsHas('hdawn') && !zsHas(`hl${hqGen()}_${n}`), txt: `NO. ${n} · PRESS # TO LEAVE A BOTTLE`, use: () => { if (zsFlag(`hl${hqGen()}_${n}`)) { hqNoteAt(HQ_NOTE[n], p, 1.2, 0.2, 'triangle', 30); HQ.blink[n] = 1.2; try { sfx.pickup(); } catch (e) {} } } }); }
  { const x = -38.42, z = 9.4, y = Y + HD_TH, d = hqCanvas(512, 384, hqDrawing), g = hqG(x, y + 1.15, z, -Math.PI / 2); g.put(new THREE.PlaneGeometry(0.62, 0.465), new THREE.MeshStandardMaterial({ map: d.t, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0); hqAdd('hend', { x: -38.9, y, z }, { g, r: 2.0, on: () => zsHas('hdawn') && !zsHas('hend'), show: () => zsHas('hdawn'), txt: 'A NEW DRAWING · PRESS # TO LOOK', use: () => { hqSheet(d.c, { x: -38.9, z }); if (zsFlag('hend')) zsCheckChapter(); } });
    const r = hqG(x - 0.5, y, z - 0.6, 1.9); hqRabbit(r); r.visible = false; HQ.lastRabbit = r; }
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
  ZS_TAPES.forEach((t, i) => hqAdd('see' + i, t.at, { r: 1.25, low: 1, glint: ZS.heard.has(i) ? 0 : 1, see: i, txt: `${t.title} · PRESS # TO LOOK`, on: () => !ZS.playing, use: it => { it.glint = 0; if (!ZS.heard.has(i)) { G.points += 100; ZS.heard.add(i); try { localStorage.setItem(ZS_TEXT.keyTapes, JSON.stringify([...ZS.heard])); } catch (e) {} } zsDialog(t.lines); } }));
  [[-12.1, 31.2], [-28.4, 17.4], [29.2, 1], [-28.6, -22]].forEach(([x, z], i) => hqAdd('gnome' + i, { x, y: HD_Y, z }, { r: 1.2, low: 1, glint: 0, on: () => !HQ.gnomes.has(i), txt: 'A GARDEN GNOME · PRESS # TO TURN IT ROUND', use: () => { HQ.gnomes.add(i); hqNoteAt([392, 494, 587, 784][HQ.gnomes.size - 1], { x, z, y: HD_Y }, 1, 0.2, 'square', 12); if (HQ.gnomes.size === 4) { showBanner('THE GNOMES APPROVE', '+2000 points · full ammo'); G.points += 2000; WEAPONS.forEach(w => { w.ammo = w.magSize; w.reserve = w.reserveMax || w.def.reserve; }); for (let k = 0; k < 22; k++) setTimeout(() => { if (M && M.mode === 'zomb') tone(HQ_AIR[k % 11] * (k % 2 ? 1 : 0.5), 0.3, 0.07, 'square'); }, 600 + k * 260); } } }));
  const tw = hqCanvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(0.18, 'rgba(255,240,200,.55)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,250,235,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(32, 4); g.lineTo(32, 60); g.moveTo(8, 32); g.lineTo(56, 32); g.stroke(); });
  HQ.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: tw.t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); HQ.glint.scale.set(0.16, 0.16, 1); scene.add(HQ.glint); HQ.stuff.push(HQ.glint);
}
// a picture held up to read (the delivery book, a drawing); it goes away when you walk off or press USE
function hqSheet(c, p) {
  let d = $('hqSheet'); if (!c) { if (d) d.style.display = 'none'; HQ.sheet = null; return; }
  if (!d) { d = document.createElement('div'); d.id = 'hqSheet'; ($('hud') || document.body).appendChild(d); const st = document.createElement('style'); st.textContent = '#hqSheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-54%) rotate(-1.2deg);pointer-events:none;box-shadow:0 18px 60px rgba(0,0,0,.75);z-index:5}#hqSheet canvas{display:block;width:min(560px,62vw);height:auto}'; document.head.appendChild(st); }
  const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); d.innerHTML = ''; d.appendChild(k); d.style.display = ''; HQ.sheet = { x: p.x, z: p.z, t: NOW }; try { burst(0.12, 2600, 0.12, 'highpass'); } catch (e) {}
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
function hqTrees() { HQ.solid = HQ.solid || []; }

/* ---------- making the street match the flags */
function hqSync() {
  const first = HQ.n < 0; HQ.n = ZS.flags.size; HQ.lastR = Z.round; HQ.said = 0;
  let nav = false;
  for (const b of HQ.blocks) if (!b.done && (Array.isArray(b.open) ? b.open : [b.open]).every(zsHas)) hqUnblock(b, first);
  for (const it of HQ.list) if (it.g) it.g.visible = it.show ? !!it.show() : !!it.on();
  if (zsHas('power') && !HQ.pow) { HQ.pow = 1; HQ.genLamp.material.emissive = C(0x30ff50); if (!first) { try { burst(0.7, 220, 0.4, 'lowpass', at(16.3, 38.5, 30, HD_Y)); tone(52, 1.6, 0.3, 'sawtooth', 96, at(16.3, 38.5, 30, HD_Y)); } catch (e) {} } }
  const w = hqWet(); if (w && !HQ.wet) HQ.wetRound = Math.max(HQ.wetRound === 99 ? 0 : HQ.wetRound, Z.round); if (w !== HQ.wet) { if (HQ.wet !== undefined && w) HQ.wetRound = Z.round; HQ.wet = w; }
  if (zsHas('hplant') && HQ.wetRound === 99) HQ.wetRound = Z.round - 1;
  HQ.sprout.scale.setScalar([0.12, 0.4, 0.75, 1.25][w]); HQ.bud.visible = w > 2 && !zsHas('hleaf');
  if (zsHas('hroutine') && HQ.walkT < 0 && !zsHas('hring')) hqWalkersOut();
  if (zsHas('hring')) { HQ.walkEnd = HQ.walkEnd || 0.01; }
  if (zsHas('hvalve')) for (const v of HQ.valves) v.done = 1;
  if (zsHas('blood') && HQ.keys) { scene.remove(HQ.keys.g); HQ.keys = null; ZS.bloodItem = null; }
  if (zsHas('hdawn') && !HQ.dawn) { HQ.dawn = 0.0001; HQ.left = 0; if (zsHostSide()) { for (const e of enemies.slice()) if (e.zombie && !e.proxy) damageEnemy(e, 1e8, false, null, true, null); Z.toSpawn = 0; } }
  if (zsHas('hend') && !ZS.done) { HQ.lastRabbit.visible = true; zsComplete(); }
  zsHud(true); hqLights();
}
// a nudge from the others: three rounds with nothing new, then something plainer
function hqNudge(r) {
  if (ZS.done) return false; const s = r - (HQ.lastR || 0), N = HS_NUDGE[zsChapterNow()] || []; let l = null;
  if (s >= 3 && HQ.said === 0) { l = N[0]; HQ.said = 1; } else if (s >= 5 && HQ.said === 1) { l = N[1]; HQ.said = 2; } else if (s >= 8 && (s - 8) % 3 === 0) l = N[1];
  if (l) setTimeout(() => zsDialog([l]), 3500); return !!l;
}

/* ---------- events that are not kept: a bell, a kettle, a wheel, the round, a thrown bottle */
function hqSend(type, p) { hqEvent(type, p || P); if (zcInGame()) zcEvent('hq' + type, p || P); }
function hqEvent(type, p) {
  if (curMap !== 'lullaby' || ZS.off) return; const k = type[0], n = parseInt(type.slice(1), 10);
  if (k === 'b' && HQ_NOTE[n]) hqRang(n);
  else if (k === 'a' && [1, 2, 4, 5].includes(n)) { HQ.run[n] = HQ_RUN; try { burst(0.06, 1800, 0.2, 'bandpass', at(p.x, p.z, 14, p.y)); } catch (e) {} zsHud(); }
  else if (k === 'v') { const v = HQ.valves[n], q = +type.split('_')[1]; if (v && q >= 0 && q < 8 && !zsHas('hvalve')) { v.v = q; v.spin = 1; hqDial(v); try { tone(180, 0.3, 0.14, 'sawtooth', 150, at(p.x, p.z, 16, 1)); burst(0.25, 900, 0.12, 'bandpass', at(p.x, p.z, 16, 1)); } catch (e) {} if (HQ.valves.every(o => o.v === HQ.pints[o.h]) && zsHostSide()) setTimeout(() => { if (HQ.valves.length && HQ.valves.every(o => o.v === HQ.pints[o.h]) && zsFlag('hvalve')) { showBanner('THE WATER IS GOING DOWN', 'something has opened, further along'); try { burst(3.5, 500, 0.4, 'lowpass'); } catch (e) {} zsCheckChapter(); } }, 1400); } }
  else if (k === 'k') { if (zsHostSide() && ZS.cook < 0) { ZS.cook = 0; ZS.cookT = 0; Z.toSpawn += 14; Z.active = true; } HQ.stir = 0; showBanner('WARM MILK', 'stay by the stove · keep stirring'); }
  else if (k === 's') { HQ.stir = 0; try { burst(0.3, 1400, 0.1, 'bandpass', at(p.x, p.z, 10, p.y)); } catch (e) {} }
  else if (k === 'r') { HQ.left = HQ_ROUND; showBanner('THE LAST ROUND', 'seven doors before it gets light'); }
  else if (k === 'd') { const T = HQ.tanks[n]; if (T) { T.pour = 4; HQ.inv = 0; showBanner('IT ALL RUNS OUT ACROSS THE FLOOR', ''); try { burst(3, 700, 0.35, 'lowpass', at(8.3, T.z, 24, 0)); } catch (e) {} } }
  else if (k === 't') hqThrow(p);
}
const _hqShared = zcReadShared;
zcReadShared = function (R, host) {
  const ev = R.pr && R.pr.ev; if (Array.isArray(ev) && R.seenEv !== undefined && R.inGame) for (const v of ev) if (Array.isArray(v) && typeof v[0] === 'string' && v[0].startsWith('hq') && (+v[4] || 0) > R.seenEv) try { hqEvent(v[0].slice(2, 12), { x: netNum(v[1], -ARENA, ARENA), y: netNum(v[2], -5, 20), z: netNum(v[3], -ARENA, ARENA) }); } catch (e) {}
  return _hqShared.apply(this, arguments);
};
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
    const g = new THREE.Group(), s = i === 5 ? 0.94 : 0.94 + R() * 0.12, gown = mt.gown[(R() * 4) | 0], hair = mt.hair[(R() * 4) | 0], add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => { const m = geo ? new THREE.Mesh(geo, mat) : new THREE.Group(); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m; };
    const pts = [[0.24, 0.24], [0.235, 0.4], [0.2, 0.7], [0.17, 0.98], [0.19, 1.2], [0.17, 1.36], [0.07, 1.42]].map(p => new THREE.Vector2(p[0], p[1])), l = new THREE.LatheGeometry(pts, 26), a = l.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), z = a.getZ(k), an = Math.atan2(z, x), f = 1 + Math.sin(an * 7 + i) * 0.06 * clamp((1.1 - y) / 0.8, 0, 1); a.setXYZ(k, x * f, y, z * f * 0.78); } l.computeVertexNormals(); add(l, gown, 0, 0, 0);
    const head = add(null, null, 0, 1.55, 0.02, 0.24); const sk = add(hqBall(0.105, 18), mt.skin, 0, 0, 0, 0, 0, 0, head); sk.scale.set(0.88, 1.15, 1); add(hqCyl(0.045, 0.05, 0.12, 10), mt.skin, 0, 1.45, 0); add(new THREE.ConeGeometry(0.014, 0.04, 6), mt.skin, 0, -0.01, 0.108, 1.2, 0, 0, head); for (const e of [-1, 1]) { add(hqBox(0.034, 0.005, 0.006), mt.dark, e * 0.038, 0.012, 0.094, 0, e * 0.2, 0, head); add(hqBall(0.017, 8), mt.skin, e * 0.092, -0.01, 0, 0, 0, 0, head); } add(hqBox(0.034, 0.004, 0.005), mt.ear, 0, -0.06, 0.092, 0, 0, 0, head);
    const cap = add(new THREE.SphereGeometry(0.112, 18, 10, 0, TAU, 0, 1.75), hair, 0, 0.018, -0.016, -0.34, 0, 0, head); cap.scale.set(0.92, 1.1, 1.02); if (R() < 0.5) add(new THREE.BoxGeometry(0.17, 0.26, 0.05), hair, 0, -0.1, -0.085, 0.06, 0, 0, head); else if (R() < 0.4) add(new THREE.ConeGeometry(0.105, 0.3, 14), gown, 0, 0.13, -0.05, -0.7, 0, 0, head);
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
    w.ph += dt * (mv ? 4.6 : 0.8); const s = Math.sin(w.ph); w.legs[0].rotation.x = mv ? s * 0.34 : 0; w.legs[1].rotation.x = mv ? -s * 0.34 : 0; w.arms[0].rotation.x = mv ? -s * 0.1 : 0.02; w.arms[1].rotation.x = mv ? s * 0.1 : 0.02; w.g.rotation.z = Math.sin(w.ph * (mv ? 1 : 0.7)) * 0.025; w.head.rotation.x = 0.24 + (done && !back ? -0.55 * Math.min(1, HQ.walkEnd) : 0); if (back && w.u <= 0) w.g.visible = false;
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
function hqDropKeys(x, z, y) {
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
function hqTick(dt) {
  if (curMap !== 'lullaby' || !HQ.stuff) return;
  if (!HQ.porch.length) return; HQ.t += dt;
  for (const b of HQ.blocks) if (b.done && b.k < 1) { b.k = Math.min(1, b.k + dt / 1.6); b.move(b.g, b.k * b.k * (3 - 2 * b.k)); } else if (b.done && !b.set) { b.set = 1; b.move(b.g, 1); }
  try { hqBounce(); } catch (e) {}
  if (ZS.off) return;
  if (HQ.n !== ZS.flags.size) hqSync();
  for (const n in HQ.blink) if (HQ.blink[n] > 0) HQ.blink[n] -= dt; if (HQ.bad > 0) HQ.bad -= dt;
  hqDawnTick(dt); hqWalkTick(dt); hqBossTick(dt);
  if ((HQ.tickT -= dt) <= 0) { HQ.tickT = 0.1; hqLights(); if (HQ.sheet && (Math.hypot(P.x - HQ.sheet.x, P.z - HQ.sheet.z) > 2.6 || NOW - HQ.sheet.t > 25)) hqSheet(null); for (const it of HQ.list) if (it.g && it.show) it.g.visible = !!it.show(); }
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
  hqHold(dt);
  if (HQ.left > 0 && !zsHas('hdawn')) { HQ.left -= dt; const g = hqGen(); if (hqNum('hl' + g + '_', [1, 2, 3, 4, 5, 6, 7]) === 7) { if (zsHostSide() && zsFlag('hdawn')) { showBanner('GOOD MORNING', ''); zsCheckChapter(); setTimeout(() => zsDialog([['sparks', 'They are sitting down. On the kerb. All of them, they are just... sitting down.'], ['doc', 'Let them.'], ['tank', 'There is a light on in the tree.']]), 2500); } } else if (HQ.left <= 0) { HQ.left = 0; showBanner('THE MILK HAS GONE COLD', 'there is more in the pan'); if (zsHostSide()) zsFlag('hlf' + g); } }
  for (let i = HQ.bottles.length - 1; i >= 0; i--) { const b = HQ.bottles[i]; b.t += dt / 0.95; const k = Math.min(1, b.t); b.m.position.lerpVectors(b.a, b.b, k); b.m.position.y += Math.sin(k * Math.PI) * Math.min(1.1, 2.7 - Math.max(b.a.y, 1.6)); b.m.rotation.x += dt * 11; if (k >= 1) { scene.remove(b.m); HQ.bottles.splice(i, 1); hqSpill(b.b); } }
  for (let i = HQ.puddles.length - 1; i >= 0; i--) { const q = HQ.puddles[i]; q.t -= dt; q.m.scale.setScalar(Math.min(1, (7 - q.t) * 4)); q.m.material.opacity = Math.min(0.75, q.t * 0.6); if (q.t <= 0) { scene.remove(q.m); q.m.material.dispose(); HQ.puddles.splice(i, 1); continue; } if (Math.hypot(P.x - q.x, P.z - q.z) < 1.6 && Math.abs((P.y || 0) - q.y) < 0.7 && NOW - (HQ.burnT || 0) > 0.55 && G.state === 'playing') { HQ.burnT = NOW; G.killer = null; hurtPlayer(12, q.x, q.z); } }
  hqGlintTick(); hqHoopTick();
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
// holding a spot (the host counts; the others see the bar): the green, then the stove
function hqHold(dt) {
  const c = zsChapterNow(), H = c === 5 ? HQ_RING : c === 8 ? Object.assign({ r: 7, secs: 90 }, hsAt(7, -2.4, 3)) : null; if (c === 8 && ZS.cook >= 0) { HQ.stir += dt; HQ.panM.visible = true; if (Math.random() < dt * 6) { const p = hqStove7(); puff(p.x, p.y + 0.15, p.z, { color: HQ.stir > 15 ? 0x6a5a4a : 0xf0f0e8, size: 0.07, grow: 0.3, life: 1.2, vy: 0.4, op: 0.3 }); } }
  if (!H || !zsHostSide()) return;
  const near = (Math.hypot(P.x - H.x, P.z - H.z) < H.r && Math.abs((P.y || 0) - H.y) < 2.4 && !ZC.down && !ZC.dead) || (zcInGame() && [...ZC.rem.values()].some(R => R.inGame && R.a && !R.dn && Math.hypot(R.x - H.x, R.z - H.z) < H.r));
  if (c === 5) { if (HQ.walkT < 30 || (!near && ZS.cook < 0)) return; if (ZS.cook < 0) { ZS.cook = 0; ZS.cookT = 0; } } else if (ZS.cook < 0) return;
  if (near && !(c === 8 && HQ.stir > 15)) ZS.cookT += dt; ZS.cook = Math.min(0.999, ZS.cookT / H.secs);
  if (Math.random() < dt * 0.6 && Z.toSpawn < 4) { Z.toSpawn += 2; Z.active = true; }
  if (ZS.cookT >= H.secs) { ZS.cook = -1; ZS.cookT = 0; if (c === 5) { if (zsFlag('hring')) { showBanner('THEY ALL LOOKED UP', ''); try { burst(1.4, 260, 0.4, 'lowpass', at(0, -20, 40, HD_Y)); } catch (e) {} zsCheckChapter(); } } else if (zsFlag('hcook')) { showBanner('IT SMELLS LIKE SOMEBODY\'S HOUSE', ''); zsCheckChapter(); } }
}
// a faint twinkle on the nearest thing worth a look, only from close by
function hqGlintTick() {
  const s = HQ.glint; if (!s) return; let best = null, bd = 5.5; for (const it of HQ.list) { if (it.glint === 0 || !it.on()) continue; const d = Math.hypot(P.x - it.at.x, P.z - it.at.z); if (d < bd && Math.abs((P.y || 0) - it.at.y) < 2.2) { bd = d; best = it; } }
  if (!best) { s.material.opacity = 0; return; } s.position.set(best.at.x, best.at.y + (best.see !== undefined ? 0.85 : 0.28), best.at.z); s.material.opacity = Math.max(0, Math.sin(HQ.t * 2.1)) ** 6 * 0.8 * clamp((5.5 - bd) / 2, 0, 1); s.material.rotation = HQ.t * 0.4;
}
function hqHoopTick() { if (HQ.hooped || !HD.hoop) return; for (const g of grenadesInFlight) { const p = g.m && g.m.position; if (p && Math.hypot(p.x - HD.hoop[0], p.z - HD.hoop[2]) < 0.34 && Math.abs(p.y - HD.hoop[1]) < 0.3 && g.vy < 0) { HQ.hooped = true; G.points += 1000; showBanner('SWISH', '+1000 points'); try { sfx.streak(); } catch (e) {} } } }
function hqBounce() { if (!HD.tramp || G.state !== 'playing' || !P.onGround) return; if (Math.hypot(P.x - HD.tramp[0], P.z - HD.tramp[1]) < 1.6 && P.y > HD_Y + 0.5 && P.y < HD_Y + 1.1) { P.vy = 8.6; P.onGround = false; P.y += 0.03; try { tone(120, 0.25, 0.2, 'sine', 260); } catch (e) {} } }

/* ---------- what is in reach (the zombies prompt line asks this first) */
function hqPrompt(use) {
  if (curMap !== 'lullaby' || ZS.off || ZC.down || ZC.dead) return '';
  if (HQ.sheet) { if (use) hqSheet(null); return `PRESS ${actName('use')} TO PUT IT BACK`; }
  let best = null, bd = 99; for (const it of HQ.list) { if (!zsNear(it.at, it.r) || !it.on()) continue; const d = Math.hypot(P.x - it.at.x, P.z - it.at.z) + (it.low ? 1 : 0) + (it.id.startsWith('fake') ? 0.8 : 0); if (d < bd) { bd = d; best = it; } }
  if (!best) return ''; const t = hqTxt(best); if (use && best.use) best.use(best); return t.replace(/#/g, actName('use'));
}
const HQ_GET = () => HQ;
