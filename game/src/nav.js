/* ================================================================== navigation: layered grid with heights
   The arena is cut into 1 m cells. Each cell can have up to NL walkable floors (the ground, a balcony above it, a roof
   above that). Bots path over (cell, floor) nodes: they can climb stairs and ramps, walk off ledges (drop up to DROP),
   and never try to walk up a sheer wall. Flow fields toward any goal are built on demand and cached. */
const NCELL = 0.5, NL = 3, DROP = 3.4, CLIMB = 0.4, CLIMB_STAIR = 0.75, BODY = 1.65;
const NX = [1, -1, 0, 0, 1, 1, -1, -1], NZ = [0, 0, 1, -1, 1, -1, 1, -1];
let NN = ARENA * 2 / NCELL;
let lvN = new Uint8Array(NN * NN), lvH = new Float32Array(NN * NN * NL), lvS = new Uint8Array(NN * NN * NL);   // floors per cell, their heights, stair flag
let navBlocked = new Uint8Array(NN * NN);   // 1 = no walkable floor at ground level (spawns, grass, legacy checks)
// 1.2.223: on a map that asks (navCeil) every floor also keeps how much open air there is above it, up to the next slab, wall or railing.
// A bot steps between two heights only where that air is open: not over a railing into a stairwell, not through the floor beside one.
let lvC = null;
function navGap(a, b) { if (!lvC) return true; const ha = lvH[a], hb = lvH[b]; return Math.abs(ha - hb) < 0.05 || lvC[ha < hb ? a : b] > Math.max(ha, hb) + 0.3; }
const cellOf = v => clamp(Math.floor((v + ARENA) / NCELL), 0, NN - 1);
const cellPos = i => -ARENA + (i + 0.5) * NCELL;   // centre of cell column/row i
function buildNav() {
  lvC = MAPS[curMap] && MAPS[curMap].navCeil ? new Float32Array(NN * NN * NL) : null;
  for (let cz = 0; cz < NN; cz++) for (let cx = 0; cx < NN; cx++) {
    const c = cz * NN + cx, x = cellPos(cx), z = cellPos(cz), near = boxesNear(x, z);
    const tg = TERR.on ? TH(x, z) : 0, cand = [[tg, 0]];
    for (const b of near) if (b.walk && x > b.minx - 0.05 && x < b.maxx + 0.05 && z > b.minz - 0.05 && z < b.maxz + 0.05) cand.push([b.top, b.stair]);
    cand.sort((a, b) => a[0] - b[0]);
    let n = 0, last = -9;
    for (const [h, st] of cand) {
      if (h - last < 0.05) { if (st && n) lvS[c * NL + n - 1] = st; continue; }
      let ok = true;
      if (lvC && near.some(b => b.bot <= h + 0.05 && b.top > h + 0.05 && b.top <= h + 0.36 && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz)) continue;   // a floor laid on this floor: only the upper one counts
      for (const b of near) {
        if (b.bot >= h + BODY || b.top <= h + 0.36) continue;   // not at body height above this floor
        const inside = x > b.minx - 0.05 && x < b.maxx + 0.05 && z > b.minz - 0.05 && z < b.maxz + 0.05;
        if (inside) { ok = false; break; }
        if (b.stair && b.top <= h + 1.3) continue;   // the next steps of a stair are not a wall
        const mg = b.rail ? 0.2 : 0.38;
        if (x > b.minx - mg && x < b.maxx + mg && z > b.minz - mg && z < b.maxz + mg) { ok = false; break; }   // keep off walls
      }
      if (!ok) continue;
      if (n >= NL) break;
      if (lvC) { let top = 1e9; for (const b of near) if (b.bot >= h + BODY && b.bot < top && x > b.minx - 0.3 && x < b.maxx + 0.3 && z > b.minz - 0.3 && z < b.maxz + 0.3) top = b.bot; lvC[c * NL + n] = top; }
      lvH[c * NL + n] = h; lvS[c * NL + n] = st; n++; last = h;
    }
    lvN[c] = n;
    navBlocked[c] = n && lvH[c * NL] < tg + 0.5 ? 0 : 1;
  }
  FLOW.clear(); navTarget = -1;
}
// the floor of a cell nearest to (and preferably not above) height y; -1 if the cell has none
function levelAt(c, y) {
  const n = lvN[c]; if (!n) return -1;
  let best = -1, bd = 1e9;
  for (let l = 0; l < n; l++) { const h = lvH[c * NL + l], d = h <= y + 0.6 ? y - h : (h - y) * 3 + 2; if (d < bd) { bd = d; best = l; } }
  return best;
}
// can you walk from floor (a at height ha) into floor (b at height hb), moving by (kx, kz)?
// big steps up are only allowed on a stair, walking the way it climbs (not onto its side)
const SDIR = [null, [0, -1], [0, 1], [1, 0], [-1, 0]];
function canStep(ha, sa, hb, sb, kx, kz) {
  const up = hb - ha;
  if (-up > DROP) return false;
  if (up <= CLIMB) return true;
  if (up > CLIMB_STAIR) return false;
  const v = SDIR[sb || sa]; return !!v && kx === v[0] && kz === v[1];
}
// stepping from height h into cell c you land on the highest floor you can reach (a floor overhead in that cell stops a
// drop: you can't fall through a ceiling); -1 when what you meet there is a ledge or wall you can't get onto
function stepTo(c, h, st, kx, kz) {
  for (let l = lvN[c] - 1; l >= 0; l--) { const hl = lvH[c * NL + l]; if (hl > h + CLIMB_STAIR) continue; return canStep(h, st, hl, lvS[c * NL + l], kx, kz) ? l : -1; }
  return -1;
}
function diagOk(cx, cz, nx, nz, h) {
  for (const c of [cz * NN + nx, nz * NN + cx]) { let ok = false; for (let l = 0; l < lvN[c]; l++) if (Math.abs(lvH[c * NL + l] - h) < 1.0) { ok = true; break; } if (!ok) return false; }
  return true;
}

/* ---------- flow fields */
const FLOW = new Map(); let flowQ = new Int32Array(NN * NN * NL);
// 1.2.73: the grids cover the map being loaded: 88 x 88 m for every map, more for a map that asks (arena), so the big
// map pays for its size and the others do not
function setArena(a) {
  a = a || 44; if (a === ARENA) return; ARENA = a; NN = ARENA * 2 / NCELL;
  lvN = new Uint8Array(NN * NN); lvH = new Float32Array(NN * NN * NL); lvS = new Uint8Array(NN * NN * NL); navBlocked = new Uint8Array(NN * NN); flowQ = new Int32Array(NN * NN * NL); FLOW.clear();
  GORIG = -ARENA - 6; GN = Math.ceil((ARENA * 2 + 12) / GCELL); boxGridDirty = true;
}
function nodeOf(x, z, y) {
  y = y || 0;
  let cx = cellOf(x), cz = cellOf(z), c = cz * NN + cx, l = levelAt(c, y);
  if (l >= 0 && Math.abs(lvH[c * NL + l] - y) < 1.0) return c * NL + l;
  // standing somewhere the grid leaves out (close to a wall): the nearest floor at about our height
  let best = -1, bd = 1e9;
  for (let r = 1; r < 10 && best < 0; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const x2 = cx + dx, z2 = cz + dz; if (x2 < 0 || z2 < 0 || x2 >= NN || z2 >= NN) continue;
    const c2 = z2 * NN + x2;
    for (let m = 0; m < lvN[c2]; m++) { const dh = Math.abs(lvH[c2 * NL + m] - y); if (dh < 1.0) { const d = dh * 2 + Math.hypot(x2 - cx, z2 - cz) + (x2 - cx === 0 || z2 - cz === 0 ? 0 : 0.2); if (d < bd) { bd = d; best = c2 * NL + m; } } }
  }
  if (best >= 0) return best;
  return l >= 0 ? c * NL + l : -1;
}
const FLOWB = { t: -1, n: 0 };
function flowField(x, z, y, soft) {
  // 1.2.214: bots chasing a moving target (you) built a new whole-map field every time it moved half a metre, two or three in one
  // frame (10-30 ms each: the hitches when bots came for you). Bot calls (soft) aim at a 1 m grid and build at most one a frame.
  let node = -1; if (soft) { const sx = Math.round(x), sz = Math.round(z); node = nodeOf(sx, sz, y); } if (node < 0) node = nodeOf(x, z, y); if (node < 0) return null;
  let f = FLOW.get(node); if (f) { f.used = NOW; return f.d; }
  if (ARENA > 44 || soft) { if (FLOWB.t !== NOW) { FLOWB.t = NOW; FLOWB.n = 0; } if (FLOWB.n++ >= 1) return null; }   // at most one new field a frame (the rest walk straight until next frame)
  let d = null;
  const huge = ARENA > 120, cap = huge ? 12 : 40, far = huge ? 190 : 1e9;   // a huge map (STASH ISLAND, 391 m): fewer fields, half the memory each, ~95 m reach
  if (FLOW.size > cap) { let ok = null, ou = 1e9; FLOW.forEach((v, k) => { if (v.used < ou) { ou = v.used; ok = k; } }); d = FLOW.get(ok).d; FLOW.delete(ok); }   // reuse the oldest field's memory
  if (!d || d.length !== NN * NN * NL || (huge && !(d instanceof Int16Array))) d = huge ? new Int16Array(NN * NN * NL) : new Int32Array(NN * NN * NL); d.fill(-1); const q = flowQ;
  let head = 0, tail = 0; q[tail++] = node; d[node] = 0;
  while (head < tail) {
    const nd0 = q[head++]; if (d[nd0] >= far) continue; const c = (nd0 / NL) | 0, l = nd0 % NL, cx = c % NN, cz = (c / NN) | 0, h = lvH[nd0], st = lvS[nd0];
    for (let k = 0; k < 8; k++) {
      const nx = cx + NX[k], nz = cz + NZ[k]; if (nx < 0 || nz < 0 || nx >= NN || nz >= NN) continue;
      const n = nz * NN + nx;
      for (let m = 0; m < lvN[n]; m++) {
        const nn = n * NL + m; if (d[nn] >= 0) continue;
        if (stepTo(c, lvH[nn], lvS[nn], -NX[k], -NZ[k]) !== l || !navGap(nn, nd0)) continue;   // a bot standing on nn must land on our node
        if (k >= 4 && !diagOk(cx, cz, nx, nz, Math.max(h, lvH[nn]))) continue;
        d[nn] = d[nd0] + 1; q[tail++] = nn;
      }
    }
  }
  FLOW.set(node, { d, used: NOW });
  return d;
}
// direction to walk from (x, y, z) to follow a flow field; null when there is no route
function flowDir(d, x, z, y) {
  if (!d) return null;
  const node = nodeOf(x, z, y); if (node < 0) return null;
  const c = (node / NL) | 0, cx = c % NN, cz = (c / NN) | 0, h = lvH[node], st = lvS[node];
  let best = d[node] >= 0 ? d[node] : 1e9, bk = -1;
  for (let k = 0; k < 8; k++) {
    const nx = cx + NX[k], nz = cz + NZ[k]; if (nx < 0 || nz < 0 || nx >= NN || nz >= NN) continue;
    const n = nz * NN + nx;
    const m = stepTo(n, h, st, NX[k], NZ[k]); if (m < 0) continue;
    const nn = n * NL + m; if (d[nn] < 0 || d[nn] >= best || !navGap(node, nn)) continue;
    if (k >= 4 && !diagOk(cx, cz, nx, nz, Math.max(h, lvH[nn]))) continue;
    best = d[nn]; bk = k;
  }
  if (bk < 0) return null;
  const tx = cellPos(cx + NX[bk]) - x, tz = cellPos(cz + NZ[bk]) - z, l = Math.hypot(tx, tz) || 1;
  return [tx / l, tz / l];
}
// is there a straight walkable line from a to b (following floors, stepping up stairs, dropping off ledges)?
function gridClear(x0, z0, x1, z1, y0 = 0, y1 = 0) {
  const dx = x1 - x0, dz = z1 - z0, n = Math.ceil(Math.hypot(dx, dz) / 0.25);
  let c = cellOf(z0) * NN + cellOf(x0), l = levelAt(c, y0); if (l < 0) return false;
  let h = lvH[c * NL + l], st = lvS[c * NL + l];
  for (let i = 1; i <= n; i++) {
    const t = i / n, c2 = cellOf(z0 + dz * t) * NN + cellOf(x0 + dx * t); if (c2 === c) continue;
    const kx = Math.sign(c2 % NN - c % NN), kz = Math.sign(((c2 / NN) | 0) - ((c / NN) | 0));
    const bl = stepTo(c2, h, st, kx, kz); if (bl < 0 || !navGap(c * NL + l, c2 * NL + bl)) return false;
    c = c2; l = bl; h = lvH[c * NL + bl]; st = lvS[c * NL + bl];
  }
  return Math.abs(h - y1) < 1.0;
}
function goalCell(x, z) {
  let cx = cellOf(x), cz = cellOf(z);
  if (!navBlocked[cz * NN + cx]) return cz * NN + cx;
  for (let r = 1; r < 16; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const x2 = cx + dx, z2 = cz + dz; if (x2 >= 0 && z2 >= 0 && x2 < NN && z2 < NN && !navBlocked[z2 * NN + x2]) return z2 * NN + x2; }
  return cz * NN + cx;
}
// nearest open spot on the ground
function openNear(x, z) { const c = goalCell(x, z); return { x: cellPos(c % NN), z: cellPos((c / NN) | 0) }; }

/* ---------- wave mode: one field toward the player */
let navTarget = -1, navField = null;
function updateNav(px, pz, py = 0) {
  const node = nodeOf(px, pz, py); if (node < 0 || node === navTarget) return;
  navTarget = node; navField = flowField(px, pz, py);
}
function navDir(x, z, y = 0) { return flowDir(navField, x, z, y); }
// can a bot at ground cell c reach the player? (used to pick spawn spots)
function navReach(c) { return !!navField && navField[c * NL] >= 0; }

/* ---------- moving a bot: walk, climb, fall */
function botGround(g, dt) {
  const gy = groundAt(g.position.x, g.position.z, g.position.y);
  if (g.position.y > gy + 0.02) { g.userData.vy = (g.userData.vy || 0) + 20 * dt; g.position.y = Math.max(gy, g.position.y - g.userData.vy * dt); }
  else { g.position.y = gy; g.userData.vy = 0; }
}
