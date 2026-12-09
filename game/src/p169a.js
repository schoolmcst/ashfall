/* ================================================================== 1.2.169 LIVING MAPS (items 1-10 of the 100)
   The map props from mapdress.js are merged and still. This adds a few real, moving things on top, from spots recorded while the
   map builds (wrappers on mpdWallAC / acUnit / ventStack / manhole / puddleD / mpdAtlas and the MPD_IT props, plus mpdDoorHook from
   mapdress.js). Everything here is visual: no colliders, nothing changes how the map plays. MPL holds it; it is rebuilt per map.
   1 MOVING PROPS: AC fans spin, roof flags wave, steam rises from vents and some manholes, lamps hang and sway in rooms.
   2 SHOOT-TO-REACT: bottles shatter, cans fly, paper stacks burst; shooting a wall lamp throws sparks (mplShot after shoot()).
   3 DOORS: a door panel swung open against the outside wall of doorways; it rocks when someone runs past.
   4 BIRDS: small flocks on roof edges take off when shots go off near them and come back later.
   5 NEON (night maps): weed shop signs with a dead letter that flicker and buzz.
   6 PUDDLES ripple and splash under your feet (and bots').
   7 LIGHT SHAFTS with dust in rooms on day maps.
   8 AREA NAMES: "MAP · AREA" when you walk into another part of the map.
   9 OUT OF BOUNDS: a fog wall and TURN BACK near the edge of the play area.
   10 BACKGROUND LIFE: a plane overhead now and then, far traffic, a train horn, a siren. */
if (S.mapLife === undefined) S.mapLife = true;
try { SCHEMA.GRAPHICS.push({ k: 'mapLife', t: 'toggle', name: 'LIVING MAPS', hint: 'Spinning fans, birds, doors, flags, steam, neon, bottles you can shoot and a plane now and then' }); } catch (e) {}
const MPL = { rec: null, live: [], fans: [], steam: [], flags: [], hangs: [], doors: [], react: [], birds: [], neon: [], puddles: [], shafts: [], lamps: [], area: '', areaT: 0, bg: { t: 20 }, built: '' };
function mplReset() { MPL.rec = { ac: [], roofac: [], vent: [], man: [], pud: [], post: [], tops: [], doors: [], lamps: [] }; }
mplReset();
const mplOn = () => S.mapLife !== false && !G.noRender;
// ---------------------------------------------------------------- recording while the map builds
{ const _a = mpdWallAC; mpdWallAC = function (x, y, z, a) { MPL.rec.ac.push([x, y, z, a]); return _a.apply(this, arguments); }; }
{ const _a = acUnit; acUnit = function (x, z, y = 0, s = 1) { MPL.rec.roofac.push([x, z, y, s]); return _a.apply(this, arguments); }; }
{ const _a = ventStack; ventStack = function (x, z, y = 0, h = 1.6) { MPL.rec.vent.push([x, z, y + h + 0.2]); return _a.apply(this, arguments); }; }
{ const _a = manhole; manhole = function (x, z, y = 0) { MPL.rec.man.push([x, z, y]); return _a.apply(this, arguments); }; }
{ const _a = puddleD; puddleD = function (x, z, y, s) { MPL.rec.pud.push([x, z, y, s]); return _a.apply(this, arguments); }; }
{ const _a = mpdAtlas; mpdAtlas = function (key, i, x, y, z, a) { if (key === 'mpdPoster') MPL.rec.post.push([x, y, z, a]); return _a.apply(this, arguments); }; }
{ const _a = wallLamp; wallLamp = function (x, y, z, face) { MPL.rec.lamps.push([x, y, z, face]); return _a.apply(this, arguments); }; }
for (const k in MPD_IT) { const it = MPD_IT[k]; if (!it || typeof it[3] !== 'function') continue; const fn = it[3], [w, d, h] = it;
  it[3] = function (x, z, y = 0, q = 0) { const r = fn.apply(this, arguments); if (h > 0.6 && h < 1.35) MPL.rec.tops.push([x, z, y + h, q % 2 ? d : w, q % 2 ? w : d]); return r; }; }
function mpdDoorHook(cx, cz, y, f, lint, nx, nz, alongX, sg, hd) { MPL.rec.doors.push({ cx, cz, y, f, lint, nx, nz, alongX, sg, hd }); }
{ const _lm = loadMap; loadMap = function (id) { const keep = MPL.rec; mplReset(); const r = _lm.apply(this, arguments); if (!r) MPL.rec = keep; else try { mplBuild(); } catch (e) { reportError(e); } return r; }; }
// ---------------------------------------------------------------- building the live things
const mplHash = (x, z, c) => { let h = (Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663) ^ (c * 83492791); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
function mplAdd(o) { scene.add(o); worldObjs.push(o); return o; }
function mplMat(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0 }, o || {})); }
function mplCanvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
const MPL_AREAS = {
  urban: ['CORNER STORE', 'MAIN STREET', 'BACK ALLEY', 'THE BLOCK', 'TOWN SQUARE', 'BUS STOP', 'THE ROWHOUSES', 'MARKET ROW', 'PARKING LOT'],
  industrial: ['LOADING BAY', 'CRANE YARD', 'PUMP HOUSE', 'THE STACKS', 'FORKLIFT ROW', 'SCRAP PILE', 'WAREHOUSE', 'GATEHOUSE', 'RAIL SPUR'],
  harbour: ['NORTH PIER', 'BOATHOUSE', 'FISH MARKET', 'THE QUAY', 'NET SHED', 'CUSTOMS', 'DRY DOCK', 'BAIT SHOP', 'SEA WALL'],
  desert: ['GAS STATION', 'DRY WASH', 'MOTEL', 'WATER TOWER', 'DUST BOWL', 'TRADING POST', 'MESA ROAD', 'JUNKYARD', 'THE WELL'],
  snow: ['RADIO HUT', 'FROZEN LOT', 'BUNKHOUSE', 'ICE RIDGE', 'SUPPLY DEPOT', 'GENERATOR', 'SNOW BANK', 'LOOKOUT', 'COLD STORE'],
  farm: ['BARN', 'SILO', 'FARMHOUSE', 'CORN ROWS', 'TRACTOR SHED', 'CREEK', 'HAY FIELD', 'CHICKEN RUN', 'ORCHARD'],
  office: ['LOBBY', 'ATRIUM', 'SERVER ROOM', 'CUBICLES', 'BOARDROOM', 'ROOF DECK', 'BREAK ROOM', 'MAIL ROOM', 'EXECUTIVE'],
  ruins: ['CHAPEL', 'CROSSROADS', 'OLD WELL', 'COLLAPSED HALL', 'BELL TOWER', 'RUBBLE ROW', 'COURTYARD', 'THE CRYPT', 'BROKEN BRIDGE'],
  grow: ['FLOWER ROOM', 'DRYING ROOM', 'NURSERY', 'TRIM TABLES', 'MOTHER ROOM', 'LAMP ROW', 'CURE ROOM', 'NUTRIENT SHED', 'LOADING DOOR'],
};
function mplBuild() {
  for (const k of ['fans', 'steam', 'flags', 'hangs', 'doors', 'react', 'birds', 'neon', 'puddles', 'shafts', 'lamps']) MPL[k] = [];
  MPL.area = ''; MPL.built = curMap; MPL.bird = null; MPL.ring = null; MPL.fog = null;
  const cfg = (typeof MPD_CFG !== 'undefined' && MPD_CFG[curMap]) || null, R = MPL.rec, map = MAPS[curMap] || {};
  const night = !!(map.night || (cfg && cfg.lamps));
  MPL.puddles = R.pud.map(p => ({ x: p[0], z: p[1], y: p[2], r: p[3] }));
  MPL.lamps = R.lamps.map(p => ({ x: p[0] + DIRV[p[3]][0] * 0.2, y: p[1] - 0.1, z: p[2] + DIRV[p[3]][1] * 0.2 }));
  if (!cfg) { mplFog(); return; }   // only the dressed rotation maps get the live props
  const mDark = mplMat(0x2a2c2e, { metalness: 0.4 }), mSteel = mplMat(0x8a9096, { metalness: 0.6, roughness: 0.4 });
  // 1 fans: wall AC grilles + roof AC tops
  const blade = new THREE.BoxGeometry(0.5, 0.06, 0.012), bladeR = new THREE.BoxGeometry(0.46, 0.012, 0.06);
  for (const [x, y, z, a] of R.ac.slice(0, 28)) { const s = Math.sin(a), c = Math.cos(a), g = new THREE.Group(); g.position.set(x + s * 0.6, y, z + c * 0.6); g.rotation.y = a;
    const b1 = new THREE.Mesh(blade, mDark), b2 = b1.clone(); b2.rotation.z = Math.PI / 2; g.add(b1, b2); mplAdd(g); MPL.fans.push({ o: g, ax: 'z', sp: 9 + (mplHash(x, z, 1) % 5) }); }
  for (const [x, z, y, s] of R.roofac.slice(0, 20)) { const g = new THREE.Group(); g.position.set(x, y + 0.79 * s, z); const b1 = new THREE.Mesh(bladeR, mDark), b2 = b1.clone(); b2.rotation.y = Math.PI / 2; g.add(b1, b2); g.scale.setScalar(s); mplAdd(g); MPL.fans.push({ o: g, ax: 'y', sp: 7 + (mplHash(x, z, 2) % 6) }); }
  // steam spots
  for (const [x, z, y] of R.vent) MPL.steam.push({ x, y, z, t: (mplHash(x, z, 3) % 100) / 30, k: 1 });
  for (const [x, z, y] of R.man) if (mplHash(x, z, 4) % 2 === 0) MPL.steam.push({ x, y: y + 0.05, z, t: (mplHash(x, z, 5) % 100) / 30, k: 0.7, low: 1 });
  // flags on a few flat roofs
  const flagTex = mplCanvasTex(128, 80, (g, w, h) => { g.fillStyle = '#123d1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6b35'; g.fillRect(0, h * 0.33, w, h * 0.34); g.fillStyle = '#d9f5c8'; mplLeafDraw(g, w * 0.5, h * 0.52, h * 0.34); });
  const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9 });
  const roofs = boxes.filter(b => b.top > 3 && b.maxx - b.minx >= 4 && b.maxz - b.minz >= 4 && !b.stair && (b.maxx - b.minx) * (b.maxz - b.minz) < 600 && !mpdHit(b.minx + 0.3, b.maxx - 0.3, b.minz + 0.3, b.maxz - 0.3, b.top + 2, b.top + 30, 0));
  roofs.sort((a, b) => mplHash(a.minx, a.minz, 6) - mplHash(b.minx, b.minz, 6));
  for (const b of roofs.slice(0, 5)) { const x = b.minx + 0.35, z = b.minz + 0.35, y = b.top, g = new THREE.Group(); g.position.set(x, y, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 3.2, 6), mSteel); pole.position.y = 1.6; g.add(pole);
    const geo = new THREE.PlaneGeometry(1.3, 0.8, 10, 4); geo.translate(0.65, 0, 0); const f = new THREE.Mesh(geo, flagMat); f.position.y = 2.75; g.add(f);
    g.rotation.y = (mplHash(x, z, 7) % 628) / 100; mplAdd(g); MPL.flags.push({ m: f, base: geo.attributes.position.array.slice(), ph: (mplHash(x, z, 8) % 100) / 10 }); }
  // hanging lamps in rooms (sway)
  const bulbM = new THREE.MeshBasicMaterial({ color: night ? 0xffd9a0 : 0xfff0d0 }); bulbM.color.multiplyScalar(1.6); bulbM.toneMapped = false;
  const shadeM = mplMat(0x1d2420, { metalness: 0.3, side: THREE.DoubleSide });
  for (const rm of ROOMS.slice(0, 10)) { const x = (rm.x0 + rm.x1) / 2, z = (rm.z0 + rm.z1) / 2, top = rm.y + (rm.fh || 3.4);
    if (mpdHit(x - 0.4, x + 0.4, z - 0.4, z + 0.4, rm.y + 0.1, top - 0.5, 0) || !mpdIn(x, x, z, z)) continue;
    const g = new THREE.Group(); g.position.set(x, top - 0.05, z); const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4), mDark); cord.position.y = -0.45;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 12, 1, true), shadeM); shade.position.y = -0.95; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), bulbM); bulb.position.y = -1.0;
    g.add(cord, shade, bulb); mplAdd(g); MPL.hangs.push({ o: g, ph: (mplHash(x, z, 9) % 100) / 15, a: 0, v: 0 }); }
  // 3 doors
  const doorM = mplMat(0x5a4632, { roughness: 0.8 }), doorM2 = mplMat(0x3d4a52, { roughness: 0.55, metalness: 0.3 }), doorPanel = mplMat(0x4a3826, { roughness: 0.85 }), doorPanel2 = mplMat(0x334048, { roughness: 0.6, metalness: 0.3 });
  for (const d of R.doors) { if (MPL.doors.length >= 18 || d.hd % 3 === 1 || d.f > 1.6) continue;
    const H = Math.min(2.2, d.lint - d.y - 0.03), e0 = d.alongX ? d.cx - d.sg * d.f / 2 : d.cz - d.sg * d.f / 2, w = d.f - 0.04;
    const hx = d.alongX ? e0 : d.cx + d.nx * 0.04, hz = d.alongX ? d.cz + d.nz * 0.04 : e0, ax = d.alongX ? d.sg : 0, az = d.alongX ? 0 : d.sg;
    const geo = new THREE.BoxGeometry(w, H, 0.045); geo.translate(w / 2 + 0.02, H / 2 + 0.01, 0);
    const g = new THREE.Group(); g.position.set(hx, d.y, hz); const m = new THREE.Mesh(geo, d.hd % 2 ? doorM : doorM2); m.castShadow = true; g.add(m);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mSteel); knob.position.set(w - 0.06, 1.0, 0.04); g.add(knob);
    for (const [py, ph] of [[H * 0.7, H * 0.36], [H * 0.27, H * 0.32]]) for (const sz of [-1, 1]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, ph, 0.012), mDark); pn.position.set(w / 2 + 0.02, py, sz * 0.026); pn.material = d.hd % 2 ? doorPanel : doorPanel2; g.add(pn); }
    mplAdd(g); MPL.doors.push({ g, ax, az, nx: d.nx, nz: d.nz, cx: d.cx, cz: d.cz, y: d.y, base: Math.PI * 0.93, a: 0, v: 0, near: 0 }); mplDoorSet(MPL.doors[MPL.doors.length - 1]); }
  // 2 things to shoot on tables / crates
  mplReactBuild(R.tops);
  // 4 birds on roof edges
  mplBirdsBuild(roofs.slice(5, 12));
  // 5 neon on night maps
  if (night) mplNeonBuild(R.post);
  // 7 light shafts on day maps
  if (!night) mplShaftBuild();
  mplFog();
}
function mplLeafDraw(g, x, y, s) { g.save(); g.translate(x, y); for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * 0.36); const L = s * (1 - Math.abs(i) * 0.16); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.18, -L * 0.5, 0, -L); g.quadraticCurveTo(-L * 0.18, -L * 0.5, 0, 0); g.fill(); g.restore(); } g.fillRect(-s * 0.03, 0, s * 0.06, s * 0.3); g.restore(); }
function mplDoorSet(d) { const th = d.base + d.a, dx = Math.cos(th) * d.ax + Math.sin(th) * d.nx, dz = Math.cos(th) * d.az + Math.sin(th) * d.nz; d.g.rotation.y = Math.atan2(-dz, dx); }
// ---------------------------------------------------------------- 2 shootables
function mplReactBuild(tops) {
  const glass = [0x3f7a3a, 0x6b4a22, 0x9fc7c2], gM = glass.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }));
  const canM = [0xc23b2c, 0x2f6fb8, 0x2f9a4a, 0xd8d8d0].map(c => mplMat(c, { metalness: 0.7, roughness: 0.35 })), papM = mplMat(0xe9e4d6, { roughness: 0.95 });
  const bG = new THREE.CylinderGeometry(0.035, 0.04, 0.24, 8); bG.translate(0, 0.12, 0); const nG = new THREE.CylinderGeometry(0.013, 0.03, 0.09, 8); nG.translate(0, 0.28, 0);
  const cG = new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10); cG.translate(0, 0.06, 0); const pG = new THREE.BoxGeometry(0.3, 0.12, 0.22); pG.translate(0, 0.06, 0);
  let n = 0;
  for (const [x, z, y, w, d] of tops) { if (n >= 44) break; const h = mplHash(x, z, 11); if (h % 3 === 0) continue;
    const k = 1 + (h >>> 4) % 3;
    for (let i = 0; i < k && n < 44; i++) { const hh = mplHash(x + i, z, 12), ox = (((hh % 100) / 100) - 0.5) * Math.max(0, w - 0.25), oz = ((((hh >>> 8) % 100) / 100) - 0.5) * Math.max(0, d - 0.25), t = (hh >>> 16) % 6;
      let o, kind;
      if (t < 2) { o = new THREE.Group(); const m = gM[(hh >>> 3) % 3]; o.add(new THREE.Mesh(bG, m), new THREE.Mesh(nG, m)); kind = 'bottle'; }
      else if (t < 5) { o = new THREE.Mesh(cG, canM[(hh >>> 5) % 4]); kind = 'can'; }
      else { o = new THREE.Mesh(pG, papM); kind = 'paper'; }
      o.position.set(x + ox, y, z + oz); o.rotation.y = (hh % 628) / 100; mplAdd(o); MPL.react.push({ o, kind, x: o.position.x, y, z: o.position.z, live: true, vx: 0, vy: 0, vz: 0, fly: 0, r: kind === 'paper' ? 0.2 : 0.12 }); n++; }
  }
}
const _mplV = new THREE.Vector3(), _mplD = new THREE.Vector3(), _mplRc = new THREE.Raycaster();
function mplRayHit(org, dir, max) {   // the first thing to react along a ray, before any wall
  let best = null, bd = max; const near = [];
  for (const r of MPL.react) { if (!r.live) continue; _mplV.set(r.o.position.x - org.x, r.o.position.y + 0.1 - org.y, r.o.position.z - org.z); const t = _mplV.dot(dir); if (t < 0.3 || t > bd) continue; const d2 = _mplV.lengthSq() - t * t; if (d2 < r.r * r.r) near.push([t, r]); }
  for (const l of MPL.lamps) { _mplV.set(l.x - org.x, l.y - org.y, l.z - org.z); const t = _mplV.dot(dir); if (t < 0.3 || t > bd) continue; if (_mplV.lengthSq() - t * t < 0.04) near.push([t, l, 1]); }
  if (!near.length) return null;
  near.sort((a, b) => a[0] - b[0]); _mplRc.set(org, dir); _mplRc.far = near[0][0];
  if (_mplRc.intersectObjects(wallMeshes, false).length) return null;
  best = near[0]; return best;
}
function mplShot(org, dir, range) {
  if (!mplOn() || (!MPL.react.length && !MPL.lamps.length)) return;
  const h = mplRayHit(org, dir, Math.min(range || 80, 80)); if (!h) return;
  const [t, r, lamp] = h, p = _mplD.copy(org).addScaledVector(dir, t), o = at(p.x, p.z, 10);
  if (lamp) { for (let i = 0; i < 7; i++) puff(r.x, r.y, r.z, { color: 0xffd27a, size: 0.05, grow: 0.1, life: 0.35, vx: rnd(-2, 2), vy: rnd(0.5, 2.5), vz: rnd(-2, 2), op: 1, flash: 1, minor: 1 }); tone(3200, 0.05, 0.08, 'square', 900, o); burst(0.12, 6000, 0.2, 'highpass', o); r.dark = 0.6; return; }
  if (r.kind === 'bottle') { r.live = false; r.o.visible = false; for (let i = 0; i < 9; i++) puff(r.x, r.y + 0.15, r.z, { color: 0xcfe8d8, size: 0.03, grow: 0, life: 0.6, vx: dir.x * 2 + rnd(-1.5, 1.5), vy: rnd(0.5, 2.2), vz: dir.z * 2 + rnd(-1.5, 1.5), op: 0.9, minor: 1 });
    for (let i = 0; i < 4; i++) tone(2600 + i * 700 + rnd(0, 400), 0.09 + i * 0.03, 0.05, 'triangle', undefined, Object.assign({}, o, { delay: (o.delay || 0) + i * 0.025 })); burst(0.15, 5000, 0.25, 'highpass', o); }
  else if (r.kind === 'can') { r.fly = 1; r.vx = dir.x * 5 + rnd(-1, 1); r.vy = 2.5 + rnd(0, 1.5); r.vz = dir.z * 5 + rnd(-1, 1); r.spin = rnd(10, 20); tone(1900, 0.08, 0.1, 'square', 1200, o); burst(0.05, 4500, 0.2, 'highpass', o); }
  else { r.live = false; r.o.visible = false; for (let i = 0; i < 12; i++) puff(r.x, r.y + 0.1, r.z, { color: 0xf2eee2, size: 0.07, grow: 0, life: 1.6, vx: rnd(-1.4, 1.4), vy: rnd(0.4, 1.8), vz: rnd(-1.4, 1.4), op: 0.95, minor: 1 }); burst(0.25, 2400, 0.18, 'bandpass', o); }
}
{ const _sh = shoot; shoot = function (moving) { const r = _sh.apply(this, arguments); try { if (mplOn() && !(M && (M.infMe || M.ph))) { const w = WEAPONS[G.cur]; if (w && !w.proj) { _mplD.set(0, 0, -1).applyQuaternion(camera.quaternion); mplShot(camera.position.clone(), _mplD.clone(), w.range); mplBirdScare(P.x, P.z, w.stealth ? 8 : 30); } } } catch (e) {} return r; }; }
{ const _bs = botShoot; botShoot = function (e) { try { if (e && e.group) mplBirdScare(e.group.position.x, e.group.position.z, 24); } catch (er) {} return _bs.apply(this, arguments); }; }
{ const _ex = explode; explode = function (p) { try { mplBirdScare(p.x, p.z, 45); for (const r of MPL.react) if (r.live && Math.hypot(r.x - p.x, r.z - p.z) < 5) { if (r.kind === 'can') { r.fly = 1; r.vx = (r.x - p.x) * 2; r.vz = (r.z - p.z) * 2; r.vy = 5; r.spin = 20; } else { r.live = false; r.o.visible = false; } } } catch (e) {} return _ex.apply(this, arguments); }; }
// reset what was shot at the start of a match
{ const _sm = startMatch; startMatch = function () { try { for (const id of ["mplArea", "mplEdge"]) { const el = $(id); if (el) el.classList.remove("on"); } MPL.area = ""; } catch (e) {} try { for (const r of MPL.react) { r.live = true; r.fly = 0; r.o.visible = true; r.o.position.set(r.x, r.y, r.z); r.o.rotation.set(0, r.o.rotation.y, 0); } } catch (e) {} return _sm.apply(this, arguments); }; }
// ---------------------------------------------------------------- 4 birds
function mplBirdsBuild(roofs) {
  const body = new THREE.SphereGeometry(0.07, 6, 4); body.scale(1, 0.8, 1.7); const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.05, 0.22, 0, 0.0, 0, 0, 0.07], 3)); wing.computeVertexNormals();
  const N = Math.min(36, roofs.length * 6); if (!N) return;
  const mB = mplMat(0x34353a, { roughness: 0.9, side: THREE.DoubleSide });
  const ib = new THREE.InstancedMesh(body, mB, N), iwL = new THREE.InstancedMesh(wing, mB, N), iwR = new THREE.InstancedMesh(wing, mB, N);
  for (const m of [ib, iwL, iwR]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mplAdd(m); }
  MPL.bird = { ib, iwL, iwR, N };
  let i = 0;
  for (const b of roofs) { const edge = mplHash(b.minx, b.minz, 13) % 4, n = 4 + mplHash(b.maxx, b.maxz, 14) % 3;
    for (let k = 0; k < n && i < N; k++, i++) { const t = (k + 0.5) / n, x = edge < 2 ? lerp(b.minx + 0.3, b.maxx - 0.3, t) : edge === 2 ? b.minx + 0.12 : b.maxx - 0.12, z = edge >= 2 ? lerp(b.minz + 0.3, b.maxz - 0.3, t) : edge === 0 ? b.minz + 0.12 : b.maxz - 0.12;
      MPL.birds.push({ hx: x, hy: b.top + 0.06, hz: z, x, y: b.top + 0.06, z, yaw: (mplHash(x, z, 15) % 628) / 100, st: 0, t: 0, vx: 0, vy: 0, vz: 0, ph: k * 1.7 }); } }
  for (let j = i; j < N; j++) { _mplM.makeScale(0, 0, 0); ib.setMatrixAt(j, _mplM); iwL.setMatrixAt(j, _mplM); iwR.setMatrixAt(j, _mplM); }
}
const _mplM = new THREE.Matrix4(), _mplQ = new THREE.Quaternion(), _mplE = new THREE.Euler(), _mplS = new THREE.Vector3(1, 1, 1), _mplP = new THREE.Vector3();
function mplBirdScare(x, z, R) { let any = 0; for (const b of MPL.birds) if (b.st === 0 && Math.hypot(b.x - x, b.z - z) < R) { b.st = 1; b.t = 0; const a = Math.atan2(b.z - z, b.x - x) + rnd(-0.6, 0.6); b.vx = Math.cos(a) * rnd(4, 7); b.vz = Math.sin(a) * rnd(4, 7); b.vy = rnd(3, 5); b.yaw = Math.atan2(b.vx, b.vz); any++; }
  if (any) { const o = at(x, z, 20); for (let i = 0; i < Math.min(any, 5); i++) burst(0.05, 1800 + i * 200, 0.12, 'bandpass', Object.assign({}, o, { delay: (o.delay || 0) + i * 0.04 })); } }
function mplBirdTick(dt) {
  const B = MPL.bird; if (!B) return; const T = NOW;
  for (let i = 0; i < MPL.birds.length; i++) { const b = MPL.birds[i]; let flap = 0;
    if (b.st === 0) { if (Math.sin(T * 0.7 + b.ph * 3) > 0.97) b.yaw += dt * 3; }
    else if (b.st === 1) { b.t += dt; b.vy -= 0.6 * dt; b.x += b.vx * dt; b.y += Math.max(b.vy, 0.6) * dt; b.z += b.vz * dt; const a = Math.atan2(b.vz, b.vx) + dt * 0.4; const sp = Math.hypot(b.vx, b.vz); b.vx = Math.cos(a) * sp; b.vz = Math.sin(a) * sp; b.yaw = Math.atan2(b.vx, b.vz); flap = Math.sin(T * 26 + b.ph) * 0.9; if (b.t > 9) { b.st = 2; b.t = 0; } }
    else { b.t += dt; if (b.t > 25) { b.st = 0; b.x = b.hx; b.y = b.hy; b.z = b.hz; } }
    const hide = b.st === 2;
    _mplE.set(0, b.yaw, 0); _mplQ.setFromEuler(_mplE); _mplP.set(b.x, b.y + 0.05, b.z); _mplS.setScalar(hide ? 0 : 1); _mplM.compose(_mplP, _mplQ, _mplS); B.ib.setMatrixAt(i, _mplM);
    const fold = b.st === 0 ? 1.35 : 0;
    _mplE.set(0, b.yaw, flap - fold, 'YXZ'); _mplQ.setFromEuler(_mplE); _mplM.compose(_mplP, _mplQ, _mplS); B.iwL.setMatrixAt(i, _mplM);
    _mplE.set(0, b.yaw + Math.PI, flap - fold, 'YXZ'); _mplQ.setFromEuler(_mplE); _mplM.compose(_mplP, _mplQ, _mplS); B.iwR.setMatrixAt(i, _mplM);
  }
  B.ib.instanceMatrix.needsUpdate = B.iwL.instanceMatrix.needsUpdate = B.iwR.instanceMatrix.needsUpdate = true;
}
// ---------------------------------------------------------------- 5 neon
const MPL_NEON = [['OPEN', '#ff3a6e'], ['KUSH', '#4dff7a'], ['420', '#5ad8ff'], ['MUNCHIES', '#ffc93a'], ['BAKED', '#ff7a3a'], ['DANK', '#b45aff'], ['PIZZA', '#ff4d3a'], ['TATTOO', '#5affd8']];
function mplNeonBuild(posts) {
  const used = []; let n = 0;
  for (const [x, y, z, a] of posts) { if (n >= 7) break; const h = mplHash(x, z, 21); if (h % 3) continue; if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < 8)) continue; used.push([x, z]);
    const [txt, col] = MPL_NEON[(h >>> 4) % MPL_NEON.length], dead = (h >>> 9) % txt.length;
    const tex = mplCanvasTex(256, 96, (g, w, hh) => { g.font = 'bold 64px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width, sx = Math.min(1, (w - 20) / tw); g.save(); g.translate(w / 2, hh / 2); g.scale(sx, 1);
      let cx = -tw / 2; for (let i = 0; i < txt.length; i++) { const cw = g.measureText(txt[i]).width; g.textAlign = 'left'; if (i === dead) { g.fillStyle = 'rgba(80,80,80,.55)'; g.shadowBlur = 0; } else { g.shadowColor = col; g.shadowBlur = 18; g.fillStyle = col; } g.fillText(txt[i], cx, 2); if (i !== dead) { g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.65)'; g.fillText(txt[i], cx, 2); } cx += cw; } g.restore(); });
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.FrontSide }); m.color.setScalar(1.5);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.64), m); const s = Math.sin(a), c = Math.cos(a); q.position.set(x + s * 0.05, y + 1.15, z + c * 0.05); q.rotation.y = a; mplAdd(q);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.04), mplMat(0x111214)); back.position.set(x + s * 0.025, y + 1.15, z + c * 0.025); back.rotation.y = a; mplAdd(back);
    MPL.neon.push({ m, x, y: y + 1.15, z, f: 1, t: 0, ph: h % 100 }); n++; }
}
function mplNeonTick(dt) { for (const s of MPL.neon) { s.t -= dt; if (s.t <= 0) { const r = Math.random(); s.t = r < 0.08 ? rnd(0.04, 0.12) : rnd(0.5, 4); s.f = r < 0.08 ? rnd(0.05, 0.4) : 1; if (r < 0.08 && Math.hypot(s.x - P.x, s.z - P.z) < 9) { const o = at(s.x, s.z, 5); tone(120, 0.12, 0.05, 'sawtooth', 118, o); } }
  const k = s.f * (0.95 + Math.sin(NOW * 50 + s.ph) * 0.05) * 1.5; s.m.color.setScalar(k); } }
// ---------------------------------------------------------------- 6 puddles
function mplRing(x, y, z, big) {
  if (!MPL.ring) { MPL.ring = []; const g = new THREE.RingGeometry(0.8, 1, 24); g.rotateX(-Math.PI / 2); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); MPL.ring.push({ m, t: 9 }); } }
  const r = MPL.ring.reduce((a, b) => (b.t > a.t ? b : a)); r.t = 0; r.big = big ? 1.6 : 1; r.m.position.set(x, y + 0.02, z); r.m.visible = true;
  if (!r.m.parent) scene.add(r.m);
}
function mplPuddleAt(x, z, y) { for (const p of MPL.puddles) if (Math.abs(p.y - y) < 0.3 && Math.hypot(p.x - x, p.z - z) < p.r * 1.05) return p; return null; }
{ const _st = sfx.step; sfx.step = function (v) { try { if (mplOn() && MPL.puddles.length) { const p = mplPuddleAt(P.x, P.z, P.y); if (p) { mplRing(P.x, p.y, P.z, v > 0.8); burst(0.09, 2600, 0.12 * v + 0.04, 'bandpass'); burst(0.05, 5200, 0.06, 'highpass', { delay: 0.03 }); } } } catch (e) {} return _st.apply(this, arguments); }; }
// ---------------------------------------------------------------- 7 light shafts
function mplShaftBuild() {
  const tex = mplCanvasTex(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.35 });
  const dot = mplCanvasTex(16, 16, (g) => { const r = g.createRadialGradient(8, 8, 0, 8, 8, 8); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = r; g.fillRect(0, 0, 16, 16); });
  let n = 0;
  for (const rm of ROOMS) { if (n >= 6) break; const w = rm.x1 - rm.x0, d = rm.z1 - rm.z0; if (w < 3 || d < 3) continue; const h = mplHash(rm.x0, rm.z0, 31); if (h % 2) continue;
    const x = rm.x0 + w * (0.3 + (h % 40) / 100), z = rm.z0 + d * (0.3 + ((h >>> 6) % 40) / 100), top = rm.y + (rm.fh || 3.4) - 0.2, H = top - rm.y;
    if (!mpdIn(x, x, z, z)) continue;
    const g = new THREE.Group(); g.position.set(x, rm.y, z);
    for (let k = 0; k < 2; k++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.9, H * 1.15), mat); q.position.y = H / 2; q.rotation.set(0, k * Math.PI / 2 + 0.4, 0.38); g.add(q); }
    const pg = new THREE.BufferGeometry(), pa = new Float32Array(40 * 3); for (let i = 0; i < 40; i++) { pa[i * 3] = rnd(-0.5, 0.5); pa[i * 3 + 1] = rnd(0.2, H); pa[i * 3 + 2] = rnd(-0.5, 0.5); } pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: dot, size: 0.035, transparent: true, depthWrite: false, opacity: 0.8, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; g.add(pts);
    mplAdd(g); MPL.shafts.push({ g, pts, H, x, z }); n++; }
}
// ---------------------------------------------------------------- 9 the edge of the play area
function mplFog() {
  const P0 = PLAYRECT; if (!P0 || (typeof TERR !== 'undefined' && TERR.on)) return;
  const tex = mplCanvasTex(16, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xb8c2c8, side: THREE.DoubleSide, fog: true });
  const W = P0[1] - P0[0], D = P0[3] - P0[2], cx = (P0[0] + P0[1]) / 2, cz = (P0[2] + P0[3]) / 2, H = 7;
  const g = new THREE.Group(); const add = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), mat); m.position.set(x, H / 2 - 0.2, z); m.rotation.set(Math.PI, ry, 0); m.renderOrder = 3; g.add(m); };
  add(W, cx, P0[2] - 0.1, 0); add(W, cx, P0[3] + 0.1, 0); add(D, P0[0] - 0.1, cz, Math.PI / 2); add(D, P0[1] + 0.1, cz, Math.PI / 2);
  g.visible = false; mplAdd(g); MPL.fog = { g, mat };
}
function mplEdgeTick(dt) {
  const P0 = PLAYRECT; if (!P0) return; const d = Math.min(P.x - P0[0], P0[1] - P.x, P.z - P0[2], P0[3] - P.z), k = clamp(1 - (d - 0.6) / 3.4, 0, 1);
  if (MPL.fog) { MPL.fog.g.visible = k > 0.01; MPL.fog.mat.opacity = k * 0.75; MPL.fog.mat.color.copy(scene.fog ? scene.fog.color : MPL.fog.mat.color); }
  let el = $('mplEdge'); const show = k > 0.35 && G.state === 'playing' && M && !M.br && !['range', 'zomb', 'camp', 'hh', 'surv'].includes(M.mode) && !!MPD_CFG[curMap];
  if (show && !el) { el = document.createElement('div'); el.id = 'mplEdge'; el.innerHTML = '<b>TURN BACK</b><small>EDGE OF THE PLAY AREA</small>'; document.body.appendChild(el); }
  if (el) { el.classList.toggle('on', show); el.style.setProperty('--k', k.toFixed(2)); }
}
// ---------------------------------------------------------------- 8 area names
function mplAreaName() {
  const cfg = typeof MPD_CFG !== 'undefined' && MPD_CFG[curMap]; if (!cfg) return '';
  const L = MPL_AREAS[cfg.th] || MPL_AREAS.urban, P0 = PLAYRECT, gx = clamp(Math.floor((P.x - P0[0]) / ((P0[1] - P0[0]) / 3)), 0, 2), gz = clamp(Math.floor((P.z - P0[2]) / ((P0[3] - P0[2]) / 3)), 0, 2);
  const off = mplHash(curMap.length, curMap.charCodeAt(0), 41) % 9; return L[(gz * 3 + gx + off) % 9];
}
function mplAreaTick(dt) {
  if (!(G.state === 'playing' && M && !M.br && !['range', 'camp', 'hh'].includes(M.mode))) { const el = $('mplArea'); if (el) el.classList.remove('on'); MPL.areaT = 0; return; } const a = mplAreaName(); if (!a) return;
  if (a !== MPL.area) { MPL.area = a; let el = $('mplArea'); if (!el) { el = document.createElement('div'); el.id = 'mplArea'; document.body.appendChild(el); }
    el.innerHTML = `<small>${(MAPS[curMap] || {}).name || ''}</small><b>${a}</b>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); MPL.areaT = 3.2; }
  if (MPL.areaT > 0 && (MPL.areaT -= dt) <= 0) { const el = $('mplArea'); if (el) el.classList.remove('on'); }
}
// ---------------------------------------------------------------- 10 background life
function mplPlane() {
  if (!MPL.plane) { const g = new THREE.Group(), m = mplMat(0xc9ccd0, { metalness: 0.5 }); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 14, 8), m); f.rotation.x = Math.PI / 2; g.add(f);
    const w = new THREE.Mesh(new THREE.BoxGeometry(18, 0.2, 2.4), m); g.add(w); const t = new THREE.Mesh(new THREE.BoxGeometry(6, 0.15, 1.4), m); t.position.z = 6; g.add(t); const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.4, 1.6), m); fin.position.set(0, 1.2, 6); g.add(fin);
    const lm = c => { const mm = new THREE.MeshBasicMaterial({ color: c }); mm.toneMapped = false; mm.color.multiplyScalar(3); return mm; };
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), lm(0xff2a2a)); l1.position.set(-9, 0, 0); const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), lm(0x2aff5a)); l2.position.set(9, 0, 0); const l3 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 4), lm(0xffffff)); l3.position.set(0, -0.9, 0);
    g.add(l1, l2, l3); g.userData.blink = [l1, l2, l3]; g.visible = false; scene.add(g); MPL.plane = { g, t: -1 }; }
  const p = MPL.plane; if (!p.g.parent) scene.add(p.g); const a = rnd(0, TAU); p.a = a; p.t = 0; p.dur = 38; p.g.visible = true; p.y = rnd(110, 160);
}
function mplBgTick(dt) {
  const b = MPL.bg; b.t -= dt;
  if (b.t <= 0) { b.t = rnd(25, 60); const r = Math.random(), a = rnd(0, TAU), x = P.x + Math.cos(a) * 140, z = P.z + Math.sin(a) * 140, o = at(x, z, 60); o.vol = 0.35;
    if (r < 0.35) mplPlane();
    else if (r < 0.6) { burst(2.6, 500, 0.12, 'lowpass', o); burst(1.8, 1400, 0.05, 'bandpass', Object.assign({}, o, { delay: 0.8 })); }   // a car passing far off
    else if (r < 0.8) { for (let i = 0; i < 2; i++) { tone(311, 1.1, 0.05, 'sawtooth', 300, Object.assign({}, o, { delay: i * 1.3 })); tone(370, 1.1, 0.04, 'sawtooth', 360, Object.assign({}, o, { delay: i * 1.3 })); } burst(4, 260, 0.08, 'lowpass', Object.assign({}, o, { delay: 0.5 })); }   // a train horn and its rumble
    else { for (let i = 0; i < 6; i++) tone(i % 2 ? 760 : 960, 0.5, 0.025, 'sine', undefined, Object.assign({}, o, { delay: i * 0.5 })); } }   // a siren far away
  const p = MPL.plane; if (p && p.t >= 0) { p.t += dt; const k = p.t / p.dur, R = 260, x = P.x + Math.cos(p.a) * lerp(-R, R, k), z = P.z + Math.sin(p.a) * lerp(-R, R, k);
    p.g.position.set(x, p.y, z); p.g.rotation.y = Math.atan2(-Math.cos(p.a), -Math.sin(p.a)); const bl = p.g.userData.blink; bl[2].visible = (NOW % 1.2) < 0.1; bl[0].visible = bl[1].visible = (NOW % 1.6) < 0.8;
    if (((p.t * 2) | 0) !== (((p.t - dt) * 2) | 0) && p.t > 6 && p.t < p.dur - 6) { const o = at(x, z, 120); o.vol = 0.4; burst(0.6, 220, 0.05, 'lowpass', o); }
    if (k >= 1) { p.t = -1; p.g.visible = false; } }
}
// ---------------------------------------------------------------- every frame
function mplTick(dt) {
  if (!MPL.built || MPL.built !== curMap) return;
  const T = NOW, cam = camera.position, near = (x, z, r) => Math.abs(x - cam.x) < r && Math.abs(z - cam.z) < r;
  for (const f of MPL.fans) if (near(f.o.position.x, f.o.position.z, 60)) f.o.rotation[f.ax === 'y' ? 'y' : 'z'] += f.sp * dt;
  for (const s of MPL.steam) { if (!near(s.x, s.z, 45)) continue; s.t -= dt; if (s.t <= 0) { s.t = rnd(0.18, 0.32) / s.k; puff(s.x + rnd(-0.1, 0.1), s.y, s.z + rnd(-0.1, 0.1), { color: 0xe6e8ea, size: s.low ? 0.25 : 0.18, grow: 1.6, life: 2.4, vy: s.low ? 0.45 : 0.8, vx: 0.15, op: 0.22, minor: 1 }); } }
  for (const f of MPL.flags) { if (!near(f.m.parent.position.x, f.m.parent.position.z, 70)) continue; const a = f.m.geometry.attributes.position, b = f.base; for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], k = x / 1.3; a.array[i * 3 + 2] = Math.sin(x * 4 - T * 5 + f.ph) * 0.14 * k + Math.sin(y * 3 + T * 3) * 0.04 * k; } a.needsUpdate = true; f.m.geometry.computeVertexNormals(); }
  for (const h of MPL.hangs) { if (!near(h.o.position.x, h.o.position.z, 40)) continue; h.v += (-h.a * 4 - h.v * 0.6) * dt; h.a += h.v * dt; h.o.rotation.set(Math.sin(T * 0.9 + h.ph) * 0.04 + h.a, 0, Math.cos(T * 0.7 + h.ph) * 0.04 + h.a * 0.5);
    if (Math.hypot(h.o.position.x - P.x, h.o.position.z - P.z) < 1.2 && Math.hypot(P.vx, P.vz) > 2) h.v += 0.4 * dt * 8; }
  for (const d of MPL.doors) { if (!near(d.cx, d.cz, 40)) continue; let pass = Math.hypot(P.x - d.cx, P.z - d.cz) < 1.3 && Math.abs(P.y - d.y) < 1.5 ? Math.hypot(P.vx, P.vz) : 0;
    for (const e of enemies) { if (pass) break; const p = e.group.position; if (Math.abs(p.x - d.cx) < 1.3 && Math.abs(p.z - d.cz) < 1.3 && Math.abs(p.y - d.y) < 1.5) pass = 3; }
    if (pass > 1.5 && !d.near) { d.v -= 1.6 + pass * 0.12; if (Math.hypot(P.x - d.cx, P.z - d.cz) < 8) { const o = at(d.cx, d.cz, 6); tone(180 + rnd(0, 60), 0.35, 0.025, 'sawtooth', 120, o); burst(0.08, 900, 0.12, 'lowpass', Object.assign({}, o, { delay: (o.delay || 0) + 0.3 })); } }
    d.near = pass > 1.5; d.v += (-d.a * 14 - d.v * 2.2) * dt; d.a = clamp(d.a + d.v * dt, -0.7, 0.12); mplDoorSet(d); }
  for (const r of MPL.react) { if (!r.fly) continue; r.vy -= 14 * dt; const o = r.o.position; o.x += r.vx * dt; o.y += r.vy * dt; o.z += r.vz * dt; r.o.rotation.x += r.spin * dt; r.o.rotation.z += r.spin * 0.6 * dt;
    const gy = groundAt(o.x, o.z, o.y + 0.2); if (o.y <= gy) { o.y = gy; if (Math.abs(r.vy) > 1.5) { const so = at(o.x, o.z, 8); tone(2400 + rnd(0, 600), 0.06, 0.06, 'triangle', 1600, so); } r.vy = -r.vy * 0.35; r.vx *= 0.6; r.vz *= 0.6; r.spin *= 0.6; if (Math.abs(r.vy) < 0.5 && Math.hypot(r.vx, r.vz) < 0.3) { r.fly = 0; r.live = false; r.o.rotation.x = Math.PI / 2; } } }
  for (const l of MPL.lamps) if (l.dark > 0) l.dark -= dt;
  if (MPL.puddles.length && (MPL.pT = (MPL.pT || 0) - dt) <= 0) { MPL.pT = 0.3; for (const e of enemies) { if (!e.group) continue; const p = e.group.position, mv = Math.hypot(p.x - (e._mplX || p.x), p.z - (e._mplZ || p.z)); e._mplX = p.x; e._mplZ = p.z; if (mv < 0.2) continue; if (Math.abs(p.x - cam.x) > 30 || Math.abs(p.z - cam.z) > 30) continue; const q = mplPuddleAt(p.x, p.z, p.y); if (q && Math.random() < 0.6) mplRing(p.x, q.y, p.z, false); } }
  if (MPL.ring) for (const r of MPL.ring) { if (r.t > 1.2) continue; r.t += dt; const k = r.t / 1.2, s = (0.08 + k * 0.55) * r.big; r.m.scale.set(s, 1, s); r.m.material.opacity = (1 - k) * 0.55; if (r.t > 1.2) r.m.visible = false; }
  for (const s of MPL.shafts) { if (!near(s.x, s.z, 35)) continue; const a = s.pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] += Math.sin(T * 0.5 + i) * 0.0015 + 0.0008; a.array[i * 3] += Math.sin(T * 0.3 + i * 2) * 0.0008; if (a.array[i * 3 + 1] > s.H) a.array[i * 3 + 1] = 0.2; } a.needsUpdate = true; }
  mplBirdTick(dt); mplNeonTick(dt);
}
{ const _tk = tick; tick = function (dt) { const r = _tk.apply(this, arguments); try { if (mplOn() && (G.state === 'playing' || G.state === 'paused' || G.state === 'respawning' || G.state === 'spectate')) { mplTick(dt); if (G.state === 'playing' && M && M.mode !== 'zomb') mplBgTick(dt); mplEdgeTick(dt); mplAreaTick(dt); } else { for (const id of ['mplEdge', 'mplArea']) { const el = $(id); if (el) el.classList.remove('on'); } } } catch (e) { reportError(e); } return r; }; }
(() => { const s = document.createElement('style'); s.textContent = `
#mplEdge{position:fixed;inset:0;pointer-events:none;z-index:7;opacity:0;transition:opacity .3s;background:radial-gradient(ellipse at center,transparent 45%,rgba(200,210,215,calc(var(--k,0)*.5)) 100%)}
#mplEdge.on{opacity:1}#mplEdge b{position:absolute;left:50%;top:30%;transform:translateX(-50%);font:800 30px var(--fh,Rajdhani),sans-serif;letter-spacing:6px;color:#ffd24a;text-shadow:0 2px 6px #000}
#mplEdge small{position:absolute;left:50%;top:calc(30% + 40px);transform:translateX(-50%);font:600 13px var(--fb,sans-serif);letter-spacing:3px;color:#fff;text-shadow:0 1px 4px #000}
#mplArea{position:fixed;left:24px;top:188px;pointer-events:none;z-index:6;opacity:0;transform:translateX(-12px);transition:opacity .5s,transform .5s;font-family:var(--fh,Rajdhani),sans-serif;text-shadow:0 1px 4px #000}
#mplArea.on{opacity:1;transform:none}#mplArea small{display:block;font-size:11px;letter-spacing:3px;color:#9fd8a8}#mplArea b{display:block;font-size:20px;letter-spacing:3px;color:#fff;border-left:3px solid #7dff9a;padding-left:8px;margin-top:2px}
`; document.head.appendChild(s); })();
