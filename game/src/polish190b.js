/* ================================================================== 1.2.190 EVERY PROP BREAKS (polish190b.js, state P90B)
   Owner: "make it so every prop can be broken except concrete and things that cant be shot".
   While a map builds, every drawn piece (batchAdd), bullet piece (rayAdd), collider (boxes) and invisible proxy (wallMeshes) is
   recorded, with a flag when it came from the map's structure (walls, floors, stairs, ramps, rails, buildings, roofs, containers,
   barriers, cars, trees). Before the batches are merged, small solid things that are not structure - crates, tables, shelves,
   chairs, bins, beds, desks, boxes, pallets, cabinets, bales... - are grouped (pieces that touch are one prop, up to 3.2 m) and
   every piece drawn inside a prop goes with it. A prop is NOT breakable when it is mostly concrete / brick / stone / plaster / tile
   / glass / lights / screens, a car, a tank (they leak), when bullets pass through it (no bullet piece: things that
   can't be shot), or when something else stands on it. Each prop is ordinary BRK cover (breakable.js) with a fixed id
   (P90B_ID + its place in a sorted list, the same on every machine), so online breaks travel in presence `bk` like crates do.
   Drawing: the props' pieces are merged per 32 m cell and material (a few extra draws) with each prop's vertex range kept, so a
   broken prop folds to nothing; bullets hit a merged bullet mesh per cell whose triangles know their prop. Breaking throws pieces
   with the prop's own material (they bounce and settle), dust / splinters / sparks by material, a crash; the collider goes, decals
   and bottles on it drop away, the bots' grid is rebuilt a moment later. Everything comes back at the start of a match (brkReset).
   Not in Prop Hunt, zombies, the campaign, HORDE bases, the map editor. window.P90B_OFF builds maps without it; window.P90B_GET. */
'use strict';
var P90B = { want: false, rec: false, st: 0, ents: [], rays: [], bxs: [], wms: [], units: [], meshes: [], rmeshes: [], frags: [], fragI: 0, navT: 0, inBlast: 0, stat: {}, n: { brk: 0, frag: 0, hit: 0 } };
const P90B_ID = 10000, P90B_CELL = 32;
const P90B_HARD = /concrete|brick|terracotta|clay|adobe|mason|cinder|breeze|lane|train|^ice$|stone|asphalt|rock|cobble|marble|granite|ground|^sand$|snow|mud|dirt|grass|terrain|road|pave|kerb|curb|plaster|tile|cliff|gravel|water|sea|glass|pane|window|neon|light|lamp|bulb|screen|sky|leaf|emis|glow|facade|^car|vend|barrel|ibc|tank|signal|bark|sw[A-Z]|mpdPoster|mpdGraf|mpdGrime|fire|flame|ember/i;
const P90B_METAL = /metal|steel|iron|chrome|alu|paint|dark|panel|rust|tin/i;
const P90B_SOFT = /cloth|fabric|hay|card|paper|foam|mattress|sofa|cush|bag|tarp|plastic/i;
function p90bMapOk(map) {
  if (!map || window.P90B_OFF) return false;
  if (map.zombiesOnly || map.hhOnly) return false;
  return !['crewhouse', 'edit_map', 'homestead', 'funfair'].includes(map.id);
}
function p90bOn() { return !!(M && !M.ph && M.mode !== 'zomb' && M.mode !== 'camp' && !M.hh && !(M.def && M.def.zombies)); }
/* ---------------------------------------------------------------- recording */
const p90bStruct = f => function () { P90B.st++; try { return f.apply(this, arguments); } finally { P90B.st--; } };
wall = p90bStruct(wall); slab = p90bStruct(slab); stairs = p90bStruct(stairs); ramp = p90bStruct(ramp); rail = p90bStruct(rail); building = p90bStruct(building);
container = p90bStruct(container); jersey = p90bStruct(jersey); carWreck = p90bStruct(carWreck); tree = p90bStruct(tree); floorQuad = p90bStruct(floorQuad); skyline = p90bStruct(skyline);
try { deck = p90bStruct(deck); canopy = p90bStruct(canopy); flatRoof = p90bStruct(flatRoof); palm = p90bStruct(palm); } catch (e) {}
try { if (typeof stashBld === 'function') stashBld = p90bStruct(stashBld); if (typeof stashHall === 'function') stashHall = p90bStruct(stashHall); } catch (e) {}
function p90bPushHook(on) {
  if (on) {
    boxes.push = function () { for (const b of arguments) P90B.bxs.push({ b, st: P90B.st > 0 }); return Array.prototype.push.apply(this, arguments); };
    wallMeshes.push = function () { for (const m of arguments) P90B.wms.push({ m, st: P90B.st > 0 }); return Array.prototype.push.apply(this, arguments); };
  } else { delete boxes.push; delete wallMeshes.push; }
}
function p90bStop() { if (P90B.rec) { P90B.rec = false; p90bPushHook(false); } }
{ const _lm = loadMap; loadMap = function () { P90B.want = true; try { return _lm.apply(this, arguments); } finally { P90B.want = false; p90bStop(); } }; }
{ const _cw = clearWorld; clearWorld = function () { const r = _cw.apply(this, arguments); P90B.ents = []; P90B.rays = []; P90B.bxs = []; P90B.wms = []; P90B.units = []; P90B.meshes = []; P90B.rmeshes = []; P90B.stat = {};
    if (P90B.want) { P90B.rec = true; p90bPushHook(true); } return r; }; }
{ const _ba = batchAdd; batchAdd = function (key, geo, matrix, shadow) {
    const r = _ba.apply(this, arguments);
    if (P90B.rec) { const id = key + (shadow === undefined || shadow ? '+s' : ''), b = batches[id]; if (b && b.list.length) P90B.ents.push({ id, key, e: b.list[b.list.length - 1], st: P90B.st > 0 }); }
    return r; }; }
{ const _ra = rayAdd; rayAdd = function (geo, matrix) {
    const r = _ra.apply(this, arguments);
    if (P90B.rec) try { const e = new THREE.Vector3().setFromMatrixPosition(matrix), k = Math.floor(e.x / RAY_CHUNK) + ',' + Math.floor(e.z / RAY_CHUNK), L = RAYC.get(k); if (L && L.length) P90B.rays.push({ k, e: L[L.length - 1], st: P90B.st > 0 }); } catch (e) {}
    return r; }; }
/* ---------------------------------------------------------------- grouping */
const _p90bBB = new THREE.Box3();
function p90bEntBox(g, m) { if (!g.boundingBox) g.computeBoundingBox(); _p90bBB.copy(g.boundingBox); if (m) _p90bBB.applyMatrix4(m); return [_p90bBB.min.x, _p90bBB.min.y, _p90bBB.min.z, _p90bBB.max.x, _p90bBB.max.y, _p90bBB.max.z]; }
function p90bExtract() {
  const map = MAPS[curMap]; if (!p90bMapOk(map)) return;
  const t0 = performance.now(), live = new Set(boxes);
  // 1 candidate colliders: small, not structure, not stairs / rails / existing cover
  const cand = []; for (const q of P90B.bxs) { const b = q.b; if (q.st || !live.has(b) || b.brk !== undefined || b.stair || b.rail || b.keep) continue; const w = b.maxx - b.minx, d = b.maxz - b.minz, h = b.top - b.bot;
    if (w > 2.6 || d > 2.6 || h > 2.5 || h < 0.12 || w < 0.05 || d < 0.05) continue; cand.push(b); }
  const candSet = new Set(cand), par = cand.map((_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const G2 = new Map(), gk = (x, z) => Math.floor(x / 2) * 100000 + Math.floor(z / 2);
  cand.forEach((b, i) => { for (let x = Math.floor(b.minx / 2); x <= Math.floor(b.maxx / 2); x++) for (let z = Math.floor(b.minz / 2); z <= Math.floor(b.maxz / 2); z++) { const k = x * 100000 + z; let L = G2.get(k); if (!L) G2.set(k, L = []); for (const j of L) { const o = cand[j], e = 0.03; if (b.minx < o.maxx + e && b.maxx > o.minx - e && b.minz < o.maxz + e && b.maxz > o.minz - e && b.bot < o.top + e && b.top > o.bot - e) par[find(i)] = find(j); } L.push(i); } });
  const grp = new Map(); cand.forEach((b, i) => { const r = find(i); let g = grp.get(r); if (!g) grp.set(r, g = { bx: [], a: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); g.bx.push(b); const a = g.a; a[0] = Math.min(a[0], b.minx); a[1] = Math.min(a[1], b.bot); a[2] = Math.min(a[2], b.minz); a[3] = Math.max(a[3], b.maxx); a[4] = Math.max(a[4], b.top); a[5] = Math.max(a[5], b.maxz); });
  let groups = [...grp.values()].filter(g => g.a[3] - g.a[0] <= 3.2 && g.a[5] - g.a[2] <= 3.2 && g.a[4] - g.a[1] <= 2.6);
  // 2 something else stands on it (a floor, a stair, a box that is not part of a prop) -> keep it
  const others = []; for (const b of boxes) if (!candSet.has(b)) others.push(b);
  groups = groups.filter(g => { const a = g.a; for (const b of others) { if (b.minx < a[3] - 0.05 && b.maxx > a[0] + 0.05 && b.minz < a[5] - 0.05 && b.maxz > a[2] + 0.05) { if (b.bot > a[4] - 0.08 && b.bot < a[4] + 0.1 && !(b.walk && b.top - b.bot < 0.6 && b.maxx - b.minx > 6)) return false; } } return true; });
  if (!groups.length) return;
  // spatial lookup of groups
  const GG = new Map(); groups.forEach((g, i) => { g.ents = []; g.rays = []; g.wms = []; g.vol = {}; for (let x = Math.floor(g.a[0] / 2); x <= Math.floor(g.a[3] / 2); x++) for (let z = Math.floor(g.a[2] / 2); z <= Math.floor(g.a[5] / 2); z++) { const k = x * 100000 + z; let L = GG.get(k); if (!L) GG.set(k, L = []); L.push(i); } });
  const inside = (bb, e) => { const cx = (bb[0] + bb[3]) / 2, cy = (bb[1] + bb[4]) / 2, cz = (bb[2] + bb[5]) / 2; for (const i of (GG.get(gk(cx, cz)) || [])) { const a = groups[i].a; if (bb[0] >= a[0] - e && bb[3] <= a[3] + e && bb[2] >= a[2] - e && bb[5] <= a[5] + e && bb[1] >= a[1] - e && bb[4] <= a[4] + e) return i;
      // models (placeProp) are often a bit bigger than their collider: centre inside and not much bigger
      const L = 0.35; if (cx > a[0] && cx < a[3] && cz > a[2] && cz < a[5] && cy > a[1] - 0.1 && cy < a[4] + 0.2 && bb[0] >= a[0] - L && bb[3] <= a[3] + L && bb[2] >= a[2] - L && bb[5] <= a[5] + L && bb[1] >= a[1] - L && bb[4] <= a[4] + L) return i; } return -1; };
  // 3 the pieces inside each prop
  for (const q of P90B.ents) { if (q.st) continue; const e = q.e, g = e.g; if (!g || !g.attributes || !g.attributes.position) continue; const bb = p90bEntBox(g, e.m === IDENT ? null : e.m); const i = inside(bb, 0.07); if (i < 0) continue;
    groups[i].ents.push(q); const v = Math.max(1e-4, (bb[3] - bb[0]) * (bb[4] - bb[1]) * (bb[5] - bb[2])); groups[i].vol[q.key] = (groups[i].vol[q.key] || 0) + v; }
  for (const q of P90B.rays) { if (q.st) continue; const bb = p90bEntBox(q.e.g, q.e.m); const i = inside(bb, 0.07); if (i >= 0) groups[i].rays.push(q); }
  for (const q of P90B.wms) { if (q.st || !q.m || !q.m.geometry) continue; q.m.updateMatrixWorld(true); const bb = p90bEntBox(q.m.geometry, q.m.matrixWorld); const i = inside(bb, 0.07); if (i >= 0) groups[i].wms.push(q.m); }
  // 4 keep the real breakable ones
  const units = []; const why = P90B.why = { noEnt: 0, noRay: 0, hard: 0, near: 0, hardKeys: {} };
  for (const g of groups) {
    if (!g.ents.length) { why.noEnt++; continue; } if (!g.rays.length && !g.wms.length) { why.noRay++; continue; }   // nothing drawn, or bullets pass through it
    const bl = p90bBarrelOf(g.a);   // a plain (not explosive) barrel: it bursts and spills
    let tot = 0, hard = 0, best = '', bv = 0; for (const k in g.vol) { tot += g.vol[k]; if (P90B_HARD.test(k) && !(bl && /barrel/i.test(k))) hard += g.vol[k]; else if (g.vol[k] > bv) { bv = g.vol[k]; best = k; } }
    if (!best || hard > tot * 0.25) { why.hard++; for (const k in g.vol) if (P90B_HARD.test(k)) why.hardKeys[k] = (why.hardKeys[k] || 0) + 1; continue; }
    if (P86B_NEAR(g.a, bl)) { why.near++; continue; }
    const a = g.a, w = a[3] - a[0], d = a[5] - a[2], h = a[4] - a[1], V = w * d * h, mk = bl ? 1 : P90B_METAL.test(best) ? 2.2 : P90B_SOFT.test(best) ? 0.7 : 1;
    const hp = bl ? 170 : Math.round(clamp(60 + V * 170, 60, 480) * mk);
    units.push({ kind: 'prop', id: 0, a, x: (a[0] + a[3]) / 2, z: (a[2] + a[5]) / 2, cx: (a[0] + a[3]) / 2, cz: (a[2] + a[5]) / 2, y0: a[1], y1: a[4], w, d, h, hp, max: hp, mat: best, soft: mk < 1, bx: g.bx, ents: g.ents, rays: g.rays, wms: g.wms, vis: [], rtr: [], broken: false, hid: [], leak: bl || null, metal: bl ? true : mk > 1 });
  }
  units.sort((p, q) => (Math.round(p.x * 10) - Math.round(q.x * 10)) || (Math.round(p.z * 10) - Math.round(q.z * 10)) || (Math.round(p.y0 * 10) - Math.round(q.y0 * 10)));
  units.forEach((u, i) => { u.id = P90B_ID + i; for (const b of u.bx) b.brk = u.id; u.proxy = new THREE.Mesh(undefined, MAT[u.mat] || MAT.wood); u.proxy.userData = { brk: u.id, p90: 1 }; u.proxy.updateMatrixWorld(true); for (const m of u.wms) m.userData.brk = u.id; });
  // 5 take their pieces out of the batches and draw them per cell + material
  const cells = new Map();
  for (const u of units) for (const q of u.ents) { const b = batches[q.id]; if (!b) continue; const k = q.id + '|' + Math.floor(u.x / P90B_CELL) + ',' + Math.floor(u.z / P90B_CELL); let c = cells.get(k); if (!c) cells.set(k, c = { id: q.id, key: b.key, shadow: b.shadow, list: [], own: [] }); c.list.push(q.e); c.own.push(u); }
  const gone = new Set(); for (const u of units) for (const q of u.ents) gone.add(q.e);
  for (const id in batches) { const b = batches[id]; const n0 = b.list.length; b.list = b.list.filter(e => !gone.has(e)); if (!b.list.length && n0) delete batches[id]; }
  for (const c of cells.values()) { if (!MAT[c.key]) continue; const geo = mergeGeos(c.list); let o = 0; c.list.forEach((e, j) => { const n = e.g.attributes.position.count; c.own[j].vis.push([geo, o, n]); o += n; });
    geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, MAT[c.key]); m.castShadow = c.shadow; m.receiveShadow = true; m.name = 'p90prop'; m.userData.p90 = 1; m.matrixAutoUpdate = false; scene.add(m); P90B.meshes.push(m); geo.userData.orig = geo.attributes.position.array.slice(); }
  // 6 their bullet pieces: one mesh per ray chunk that knows which prop each triangle belongs to
  units.forEach((u, i) => { u.ix = i; }); const rgone = new Set(), rc = new Map(); for (const u of units) for (const q of u.rays) { rgone.add(q.e); let c = rc.get(q.k); if (!c) rc.set(q.k, c = []); c.push([q.e, u]); }
  for (const [k, L] of RAYC) { const n0 = L.length; const keep = L.filter(e => !rgone.has(e)); L.length = 0; for (const e of keep) L.push(e); if (!L.length && n0) RAYC.delete(k); }
  for (const L of rc.values()) {
    const pos = [], idx = [], tri = []; let base = 0;
    for (const [e, u] of L) { const g = e.g.clone(); g.applyMatrix4(e.m); const a = g.attributes.position.array, v0 = base; for (let i = 0; i < a.length; i++) pos.push(a[i]); const ia = g.index ? g.index.array : null, nt = ia ? ia.length : a.length / 3;
      for (let i = 0; i < nt; i++) idx.push((ia ? ia[i] : i) + base); for (let i = 0; i < nt / 3; i++) tri.push(u.ix); base += a.length / 3; u.rtr.push([null, v0, a.length / 3]); g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeBoundingSphere(); geo.userData.orig = geo.attributes.position.array.slice();
    const m = new THREE.Mesh(geo, proxyMat); m.visible = false; m.userData.ray = true; m.userData.p90r = 1; m.name = 'p90ray'; const T = Int32Array.from(tri);
    for (const [, u] of L) for (const r of u.rtr) if (!r[0]) r[0] = geo;
    m.raycast = function (rcst, out) { const n0 = out.length; THREE.Mesh.prototype.raycast.call(this, rcst, out); for (let i = n0; i < out.length; i++) { const u = units[T[out[i].faceIndex]]; if (!u || u.broken) { out.splice(i, 1); i--; continue; } out[i].object = u.proxy; } };
    m.updateMatrixWorld(true); m.matrixAutoUpdate = false; scene.add(m); wallMeshes.push(m); P90B.rmeshes.push(m); }
  P90B.units = units; P90B.stat = { units: units.length, groups: groups.length, cand: cand.length, meshes: P90B.meshes.length, rmeshes: P90B.rmeshes.length, ms: Math.round(performance.now() - t0) };
}
// cars, vending machines, extinguishers, leaking barrels and TVs keep their own effects: never props
function p90bBarrelOf(a) {
  try { if (typeof P87B === 'undefined') return null; for (const L of P87B.leak) if (!L.box && L.r < 0.4 && L.x > a[0] - 0.15 && L.x < a[3] + 0.15 && L.z > a[2] - 0.15 && L.z < a[5] + 0.15 && a[3] - a[0] < 1.2 && a[5] - a[2] < 1.2) return L; } catch (e) {}
  return null;
}
function P86B_NEAR(a, skip) {
  const near = (x, z, r) => x > a[0] - r && x < a[3] + r && z > a[2] - r && z < a[5] + r;
  try { if (typeof P86B !== 'undefined') { for (const c of (P86B.cars || [])) if (c && near(c.x, c.z, 0.5)) return true; for (const v of (P86B.vend || [])) if (v && near(v.x, v.z, 0.3)) return true; } } catch (e) {}
  try { if (typeof P87B !== 'undefined') for (const k of ['leak', 'tv']) for (const v of (P87B[k] || [])) { if (v === skip) continue; const p = v.p || v.pos || v; if (p && p.x !== undefined && near(p.x, p.z, 0.2)) return true; } } catch (e) {}
  return false;
}
{ const _fb = flushBatches; flushBatches = function () {
    if (P90B.rec) { p90bStop();
      try { if (typeof SW !== 'undefined' && SW.rec) { SW.rec = false; swCut(); SW.nCalls = SW.calls.length; SW.calls = []; } } catch (e) { try { reportError(e); } catch (er) {} }
      try { p90bExtract(); } catch (e) { P90B.units = []; try { reportError(e); } catch (er) {} } }
    return _fb.apply(this, arguments); }; }
// register them as cover once brkBuild has made the list
{ const _bb = brkBuild; brkBuild = function (map) { const r = _bb.apply(this, arguments); for (const u of P90B.units) BRK.list[u.id] = u; return r; }; }
/* ---------------------------------------------------------------- breaking */
function p90bCollapse(u, on) {
  for (const [geo, o, n] of u.vis) { const p = geo.attributes.position.array, O = geo.userData.orig; if (on) for (let i = o * 3; i < (o + n) * 3; i += 3) { p[i] = u.x; p[i + 1] = u.y0; p[i + 2] = u.z; } else p.set(O.subarray(o * 3, (o + n) * 3), o * 3); geo.attributes.position.needsUpdate = true; }
  for (const [geo, o, n] of u.rtr) { if (!geo) continue; const p = geo.attributes.position.array, O = geo.userData.orig; if (on) for (let i = o * 3; i < (o + n) * 3; i += 3) { p[i] = u.x; p[i + 1] = -500; p[i + 2] = u.z; } else p.set(O.subarray(o * 3, (o + n) * 3), o * 3); geo.attributes.position.needsUpdate = true; }
  try { if (typeof OS !== 'undefined') OS.forceT = 99; renderer.shadowMap.needsUpdate = true; } catch (e) {}
}
function p90bNavSoon() { if (P90B.navT || ARENA > 70) return; P90B.navT = setTimeout(() => { P90B.navT = 0; try { boxGridDirty = true; if (M) buildNav(); } catch (e) {} }, 1500); }
function p90bBreak(u, mine, quiet) {
  if (u.broken) return; u.broken = true; P90B.n.brk++;
  p90bCollapse(u, true);
  for (const b of u.bx) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }
  for (const m of u.wms) { const i = wallMeshes.indexOf(m); if (i >= 0) wallMeshes.splice(i, 1); }
  boxGridDirty = true; p90bNavSoon();
  const a = u.a, inA = (x, y, z, e) => x > a[0] - e && x < a[3] + e && z > a[2] - e && z < a[5] + e && y > a[1] - e && y < a[4] + e;
  try { for (const d of decals) if (d.visible && inA(d.position.x, d.position.y, d.position.z, 0.12)) { d.visible = false; u.hid.push(d); } } catch (e) {}
  try { if (typeof MPL !== 'undefined') for (const r of MPL.react) if (r.live && r.o && inA(r.o.position.x, r.o.position.y, r.o.position.z, 0.2)) { r.live = false; r.o.visible = false; u.hid.push(r); } } catch (e) {}
  if (mine && BRK.mine.indexOf(u.id) < 0) BRK.mine.push(u.id);
  if (u.leak) { const L = u.leak, i = P87B.leak.indexOf(L); if (i >= 0) P87B.leak.splice(i, 1); try { const hs = P87B.leakHoles || []; for (let j = hs.length - 1; j >= 0; j--) if (hs[j].L === L) hs.splice(j, 1); L.holes = []; } catch (e) {} }
  if (!quiet) { p90bFx(u); if (u.leak) p90bSpill(u); }
}
// a barrel bursts: a gush of its liquid out every side, a splash ring and a puddle (oil = dark, water = clear)
function p90bSpill(u) {
  const L = u.leak, oil = L.kind === 'oil', gy = u.y0, cy = u.y0 + u.h * 0.45; P90B.n.spill = (P90B.n.spill || 0) + 1;
  if (!G.noRender) for (let i = 0; i < 48; i++) { const d = p87bDrop(); if (!d) break; const an = Math.random() * TAU, sp = 1.2 + Math.random() * 2.6;
    d.on = 1; d.m.material = P87B.dropMat[L.kind] || P87B.dropMat.water; d.m.visible = true; d.m.position.set(u.x + Math.cos(an) * 0.28, cy + (Math.random() - 0.5) * u.h * 0.6, u.z + Math.sin(an) * 0.28);
    d.vx = Math.cos(an) * sp; d.vz = Math.sin(an) * sp; d.vy = 0.6 + Math.random() * 2.4; d.gy = gy; d.kind = L.kind; }
  try { for (let i = 0; i < 6; i++) { const an = i / 6 * TAU; puff(u.x + Math.cos(an) * 0.5, gy + 0.05, u.z + Math.sin(an) * 0.5, { color: oil ? 0x2a2010 : 0xd8eaf0, size: 0.35, grow: 2.2, life: 0.7, vx: Math.cos(an) * 1.4, vz: Math.sin(an) * 1.4, vy: 0.3, op: 0.45 }); }
    _p90bSV.set(u.x, gy + 0.006, u.z); addDecal(_p90bSV, _p90bSN.set(0, 1, 0), oil ? 'scorch' : 'hole', 1.6 + Math.random() * 0.5); const dc = decals[decals.length - 1]; if (dc && dc.material && dc.material.color) { dc.material = dc.material.clone(); dc.material.color.setHex(oil ? 0x0c0a06 : 0x5a6a70); dc.material.opacity = oil ? 0.9 : 0.5; } } catch (e) {}
  try { const A = at(u.x, u.z, 20); burst(0.55, oil ? 500 : 1200, 0.45, 'lowpass', A); tone(220, 0.25, 0.12, 'sine', 90, A); } catch (e) {}
}
const _p90bSV = new THREE.Vector3(), _p90bSN = new THREE.Vector3();
function p90bFx(u) {
  const mat = MAT[u.mat] || MAT.wood, n = Math.round(clamp(6 + u.w * u.d * u.h * 10, 7, 18)), sz = clamp(Math.cbrt(u.w * u.d * u.h) * 0.28, 0.06, 0.32);
  for (let i = 0; i < n; i++) { const f = p90bFrag(); f.m.material = mat; const s = sz * (0.45 + Math.random() * 0.8); f.m.scale.set(s * (0.6 + Math.random()), s * (0.25 + Math.random() * 0.5), s * (0.6 + Math.random()));
    f.m.position.set(u.x + (Math.random() - 0.5) * u.w * 0.8, u.y0 + Math.random() * u.h, u.z + (Math.random() - 0.5) * u.d * 0.8); f.m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    const dx = f.m.position.x - u.x, dz = f.m.position.z - u.z, dl = Math.hypot(dx, dz) || 1, sp = 1.2 + Math.random() * 3; f.vx = dx / dl * sp + (P90B.pushX || 0); f.vz = dz / dl * sp + (P90B.pushZ || 0); f.vy = 1.5 + Math.random() * 3.5;
    f.w = [(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14]; f.t = 0; f.life = 7 + Math.random() * 4; f.rest = false; f.m.visible = true; P90B.n.frag++; }
  P90B.pushX = P90B.pushZ = 0;
  const c = mat.color ? mat.color.getHex() : 0x8a6a48;
  try { const pc = new THREE.Vector3(u.x, u.y0 + u.h * 0.5, u.z); chunks(u.metal ? 'metal' : u.soft ? 'dust' : 'wood', pc, u.metal ? 8 : 12, 4, 0.8); chunks('dust', pc, 8, 3, 0.7);
    puff(u.x, u.y0 + u.h * 0.4, u.z, { color: c, size: 0.6 + u.w * 0.4, grow: 1.5, life: 1.1, vy: 0.4, op: 0.4 }); puff(u.x, u.y0 + 0.15, u.z, { color: 0x9a907e, size: 0.9, grow: 1.8, life: 1.6, vy: 0.15, op: 0.3 }); } catch (e) {}
  try { const A = at(u.x, u.z, 22); sfx.impact(A, !u.metal); sfx.thud(Object.assign({ vol: u.metal ? 0.5 : 0.75 }, A)); if (u.metal) burst(0.12, 2600, 0.25, 'bandpass'); else burst(0.2, 700, 0.35, 'lowpass'); } catch (e) {}
}
function p90bFrag() {
  if (P90B.frags.length < 90) { if (!P90B.fgeo) P90B.fgeo = new THREE.BoxGeometry(1, 1, 1); const m = new THREE.Mesh(P90B.fgeo, MAT.wood); m.castShadow = false; m.receiveShadow = true; m.name = 'p90frag'; scene.add(m); const f = { m }; P90B.frags.push(f); return f; }
  const f = P90B.frags[P90B.fragI++ % P90B.frags.length]; if (!f.m.parent) scene.add(f.m); return f;
}
function p90bFragTick(dt) {
  for (const f of P90B.frags) { if (!f.m.visible) continue; f.t += dt; const m = f.m;
    if (f.t > f.life) { const k = 1 - (f.t - f.life) / 0.6; if (k <= 0) { m.visible = false; continue; } m.scale.multiplyScalar(0.94); }
    if (f.rest) continue;
    f.vy -= 14 * dt; m.position.x += f.vx * dt; m.position.y += f.vy * dt; m.position.z += f.vz * dt; m.rotation.x += f.w[0] * dt; m.rotation.y += f.w[1] * dt; m.rotation.z += f.w[2] * dt;
    let gy = 0; try { gy = groundAt(m.position.x, m.position.z, m.position.y + 0.3); } catch (e) {} const hh = m.scale.y * 0.5;
    if (m.position.y - hh < gy) { m.position.y = gy + hh; if (Math.abs(f.vy) < 1.2) { f.vy = 0; f.vx *= 0.6; f.vz *= 0.6; if (Math.hypot(f.vx, f.vz) < 0.2) { f.rest = true; m.rotation.x = Math.round(m.rotation.x / (Math.PI / 2)) * Math.PI / 2; m.rotation.z = Math.round(m.rotation.z / (Math.PI / 2)) * Math.PI / 2; } } else { f.vy = -f.vy * 0.3; f.vx *= 0.7; f.vz *= 0.7; f.w = f.w.map(v => v * 0.6); } } }
}
// hits and blasts on props (other cover goes to the older code)
{ const _bh = brkHit; brkHit = function (id, dmg) {
    const u = BRK.list[id]; if (!u || u.kind !== 'prop') return _bh.apply(this, arguments);
    if (u.broken || P90B.inBlast || !p90bOn()) return; P90B.n.hit++;
    u.hp -= dmg * (u.soft ? 1.2 : 1);
    try { if (Math.random() < 0.5) chunks(u.metal ? 'metal' : 'wood', new THREE.Vector3(u.x, u.y0 + u.h * 0.6, u.z), 2, 2.5, 0.4); } catch (e) {}
    if (u.hp <= 0) { try { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); P90B.pushX = f.x * 2.5; P90B.pushZ = f.z * 2.5; } catch (e) {} p90bBreak(u, true); }
  }; }
{ const _bb = brkBreak; brkBreak = function (o, mine, quiet) { if (o && o.kind === 'prop') return p90bBreak(o, mine, quiet); return _bb.apply(this, arguments); }; }
{ const _bl = brkBlast; brkBlast = function (p, R) {
    P90B.inBlast = 1; try { _bl.apply(this, arguments); } finally { P90B.inBlast = 0; }
    if (!p90bOn() || !P90B.units.length) return; const RR = (R || 8) * 0.6;
    for (const u of P90B.units) { if (u.broken) continue; const a = u.a, dx = Math.max(a[0] - p.x, 0, p.x - a[3]), dz = Math.max(a[2] - p.z, 0, p.z - a[5]), dy = Math.max(a[1] - p.y, 0, p.y - a[4]), d = Math.hypot(dx, dy, dz); if (d >= RR) continue;
      const dmg = 520 * (1 - d / RR) + 80; u.hp -= dmg; if (u.hp <= 0) { const L = Math.hypot(u.x - p.x, u.z - p.z) || 1; P90B.pushX = (u.x - p.x) / L * 5; P90B.pushZ = (u.z - p.z) / L * 5; p90bBreak(u, true); } }
  }; }
{ const _br = brkReset; brkReset = function () {
    let any = false;
    for (const u of P90B.units) { u.hp = u.max; if (!u.broken) continue; u.broken = false; any = true; p90bCollapse(u, false);
      for (const b of u.bx) if (boxes.indexOf(b) < 0) boxes.push(b); for (const m of u.wms) if (wallMeshes.indexOf(m) < 0) wallMeshes.push(m);
      for (const h of u.hid) { if (h.o) { h.live = true; h.o.visible = true; } } u.hid = [];
      if (u.leak && P87B.leak.indexOf(u.leak) < 0) P87B.leak.push(u.leak); }
    if (any) { boxGridDirty = true; p90bNavSoon(); }
    for (const f of P90B.frags) f.m.visible = false;
    return _br.apply(this, arguments); }; }
{ const _t = tick; tick = function (dt) { const r = _t.apply(this, arguments); try { if (P90B.frags.length) p90bFragTick(Math.min(dt || 0, 0.05)); } catch (e) {} return r; }; }
window.P90B_GET = () => P90B;
