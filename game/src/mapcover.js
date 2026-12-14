/* ================================================================== MORE COVER, MORE INSIDE (1.2.192)
   Owner: "go through every map, make sure there's more than enough cover; make the maps more indoors than outdoors; a lot of
   maps are too open; there needs to be hallways / lanes for natural gun fighting".
   mapCover(id) runs inside every rotation map's build (before mapdress.js dresses it). It rasterises what is there (0.5 m),
   measures how far you can see from every 2 m of open ground (8 rays at eye height) and, greedily from the most open spot,
   puts in pieces of a small kit:
     HALL  a roofed corridor (3.2 m inside, 8-14 m long) laid ALONG the long sightline: the open yard becomes two side lanes
           and an indoor hallway, with a doorway and a shooting window on each side
     ROOM  a roofed 6.5 x 6.5 m room with two doorways and two windows
     WALL  a 2.8 m wall with a window ACROSS the long sightline
     COVER waist-high cover (low wall, crates, jersey barrier, sandbags) where there is nothing to hide behind within 4 m
   Every piece keeps 1.5 m clear of everything (so no path can be closed off), stays off spawns / hardpoints / flags / bomb
   sites and inside the play area, and is copied to the mirror spot (the symmetry that best fits the map) so both teams get
   the same. No Math.random: every machine builds the same map. window.MCV_OFF builds the old maps; MCV_STAT[id] counts. */
const MCV_CFG = {
  // th: kit materials; max: big pieces (mirrors count); s: only spots that see further than this (m, mean of 8 rays)
  stackyard: { th: 'ind', max: 4 }, killhouse: { th: 'ruin', max: 2 }, skyport: { th: 'office', max: 26 },
  spire: { th: 'office', max: 24 }, dustwater: { th: 'desert', max: 22 }, whiteout: { th: 'snow', max: 22 },
  blackwater: { th: 'harbour', max: 24 }, ridgeline: { th: 'farm', max: 28 }, blackwell: { th: 'urban', max: 28 },
  greenhouse: { th: 'grow', max: 20 }, dispensary: { th: 'urban', max: 12 }, smokeout: { th: 'grow', max: 14 },
  ruins_night: { th: 'ruin', max: 22 }, docks_night: { th: 'ind', max: 24 }, town_night: { th: 'urban', max: 24 },
  metro_night: { th: 'urban', max: 24 }, trimhouse: { th: 'grow', max: 14 }, skatepark: { th: 'urban', max: 14 },
  laundromat: { th: 'urban', max: 2 }, carwash: { th: 'ind', max: 10 },
};
const MCV_TH = {   // wall, roof, low cover
  urban: ['brick', 'concrete', 'concrete'], ind: ['sheet', 'metal', 'concrete'], harbour: ['sheet', 'concrete', 'concrete'],
  desert: ['plaster', 'wood', 'plaster'], snow: ['wood', 'metal', 'concrete'], farm: ['wood', 'sheet', 'wood'],
  office: ['concrete', 'concrete', 'concrete'], ruin: ['brick', 'wood', 'brick'], grow: ['wood', 'sheet', 'wood'],
};
const MCV_STAT = {};
const MCV_R = 0.5, MCV_GAP = 1.2;
const MCV_OFFS = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) MCV_OFFS.push([a, b]); MCV_OFFS.sort((p, q) => p[0] * p[0] + p[1] * p[1] - q[0] * q[0] - q[1] * q[1]);

function mcvRaster() {
  const P = PLAYRECT, nx = Math.ceil((P[1] - P[0]) / MCV_R), nz = Math.ceil((P[3] - P[2]) / MCV_R);
  const R = { x0: P[0], z0: P[2], nx, nz, eye: new Uint8Array(nx * nz), blk: new Uint8Array(nx * nz), fl: new Float32Array(nx * nz), ceil: new Float32Array(nx * nz).fill(99), hi: new Float32Array(nx * nz), wt: new Float32Array(nx * nz), no: new Uint8Array(nx * nz) };
  // huge raised blocks you walk on (metro's streets over the station) are the ground there, not walls
  for (const b of boxes) if (mcvBase(b)) mcvCells(R, b, c => { if (b.top > R.fl[c]) R.fl[c] = b.top; });
  for (const b of boxes) if (!mcvBase(b)) mcvMark(R, b);
  return R;
}
const mcvBase = b => b.walk && b.bot < 0.5 && b.top >= 2.6 && b.top <= 5.2 && (b.maxx - b.minx) * (b.maxz - b.minz) > 400;
function mcvCells(R, b, fn, pad = 0) {
  const i0 = Math.max(0, Math.floor((b.minx - pad - R.x0) / MCV_R)), i1 = Math.min(R.nx - 1, Math.floor((b.maxx + pad - R.x0) / MCV_R));
  const j0 = Math.max(0, Math.floor((b.minz - pad - R.z0) / MCV_R)), j1 = Math.min(R.nz - 1, Math.floor((b.maxz + pad - R.z0) / MCV_R));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * R.nx + i);
}
// heights are taken from the floor of each cell (the ground, or the top of a huge block)
function mcvMark(R, b) {
  if (b.stair) mcvCells(R, b, c => { if (b.bot < R.fl[c] + 2.6) R.no[c] = 1; }, 2);   // stairs and ramps keep 2 m round them free (their landings)
  mcvCells(R, b, c => {
    const f = R.fl[c];
    if (b.bot > f + 6 || b.top <= f) return;
    if (b.top < f + 0.45) { if (b.top > R.fl[c]) R.fl[c] = b.top; return; }
    if (b.bot >= f + 2.6) { if (b.bot < R.ceil[c]) R.ceil[c] = b.bot; return; }   // a floor or roof overhead
    R.blk[c] = 1; if (b.bot < f + 1.55 && b.top > f + 1.55) R.eye[c] = 1; if (b.top > R.hi[c]) R.hi[c] = b.top; if (b.walk && b.top > R.wt[c]) R.wt[c] = b.top;
  });
}
// mean sightline from (x, z) over 8 directions (capped at 45 m) and which axis the long view runs along
function mcvSight(R, x, z) {
  let sum = 0, ax = 0, az = 0;
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, dx = Math.cos(a), dz = Math.sin(a); let d = 0;
    for (; d < 45; d += 0.5) { const i = Math.floor((x + dx * d - R.x0) / MCV_R), j = Math.floor((z + dz * d - R.z0) / MCV_R); if (i < 0 || j < 0 || i >= R.nx || j >= R.nz || R.eye[j * R.nx + i]) break; }
    sum += d; if (k === 0 || k === 4) ax += d; if (k === 2 || k === 6) az += d;
  }
  return [sum / 8, ax >= az];
}
// a rectangle (plus the gap) is free: inside the play area, nothing there, off the kept spots, on ground the map allows
function mcvFits(R, keep, gnd, x0, x1, z0, z1, gap = MCV_GAP) {
  const P = PLAYRECT;
  if (x0 - gap < P[0] + 0.6 || x1 + gap > P[1] - 0.6 || z0 - gap < P[2] + 0.6 || z1 + gap > P[3] - 0.6) return false;
  if (!mpdFree(keep, x0, x1, z0, z1)) return false;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) if (!gnd(x, z)) return false;
  const i0 = Math.floor((x0 - gap - R.x0) / MCV_R), i1 = Math.floor((x1 + gap - R.x0) / MCV_R), j0 = Math.floor((z0 - gap - R.z0) / MCV_R), j1 = Math.floor((z1 + gap - R.z0) / MCV_R);
  let fl = -1, ceil = 99;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= R.nx || j >= R.nz) return false;
    const c = j * R.nx + i; if (R.blk[c] || R.no[c]) return false; if (R.ceil[c] < ceil) ceil = R.ceil[c];
    if (fl < 0) fl = R.fl[c]; else if (Math.abs(R.fl[c] - fl) > 0.3) return false; else fl = Math.max(fl, R.fl[c]);   // a flat enough floor under it
  }
  const y = Math.max(0, fl); if (ceil - y < 2.5) return false;
  return { y, ceil: ceil - y };
}
// the mirror that fits this map best: z flip, x flip or a half turn, about the middle of the two spawns
function mcvMirror(R, L) {
  const s = (L.spawn || []); if (s.length < 2) return null;
  const mx = (s[0].x + s[1].x) / 2, mz = (s[0].z + s[1].z) / 2;
  const T = [(x, z) => [x, 2 * mz - z], (x, z) => [2 * mx - x, z], (x, z) => [2 * mx - x, 2 * mz - z]];
  let best = null, bs = -1;
  for (const f of T) {
    let same = 0, n = 0;
    for (let j = 0; j < R.nz; j += 3) for (let i = 0; i < R.nx; i += 3) { const x = R.x0 + (i + 0.5) * MCV_R, z = R.z0 + (j + 0.5) * MCV_R, [u, v] = f(x, z);
      const a = Math.floor((u - R.x0) / MCV_R), b = Math.floor((v - R.z0) / MCV_R); if (a < 0 || b < 0 || a >= R.nx || b >= R.nz) continue; n++; if (R.blk[j * R.nx + i] === R.blk[b * R.nx + a]) same++; }
    const sc = n ? same / n : 0; if (sc > bs) { bs = sc; best = f; }
  }
  return best;
}

// ---------------------------------------------------------------- the kit (each returns its footprint before building)
function mcvRect(kind, x, z, alongX, H) {
  const half = (w, d) => alongX ? [x - w / 2, x + w / 2, z - d / 2, z + d / 2] : [x - d / 2, x + d / 2, z - w / 2, z + w / 2];
  if (kind === 'hall') return half(H.len, 3.8);
  if (kind === 'room') return half(H.S || 6.6, H.S || 6.6);
  if (kind === 'wall') return half(H.len, 0.4);
  return half(3.0, 0.8);
}
function mcvBuild(kind, x, z, alongX, H, y, th, h, ceil = 99) {
  const [wk, rk, ck] = th, o = { y }, roof = ceil > H.h + 0.6;   // under a floor already: walls up to it, no roof of its own
  if (H.h && !roof) H = Object.assign({}, H, { h: Math.min(H.h, ceil) });
  // a wall piece along the kit's long axis at offset `off` across it
  const side = (off, len, holes) => alongX ? wall(x - len / 2, z + off, x + len / 2, z + off, H.h, wk, Object.assign({ t: 0.3, holes }, o)) : wall(x + off, z - len / 2, x + off, z + len / 2, H.h, wk, Object.assign({ t: 0.3, holes }, o));
  if (kind === 'hall') {
    const L = H.len, win = { w: 1.3, b: 1.0, h: 0.95, open: true }, door = { w: 1.5, b: 0, h: 2.3 };
    const a = 2 + (h % 3), b2 = L - 2 - ((h >>> 3) % 3);
    side(-1.75, L, [Object.assign({ at: L / 2 }, door), Object.assign({ at: a }, win)]);
    side(1.75, L, [Object.assign({ at: L / 2 }, door), Object.assign({ at: b2 }, win)]);
    if (roof) { slab(x, z, alongX ? L + 0.2 : 4.0, alongX ? 4.0 : L + 0.2, y + H.h + 0.25, rk, 0.25); boxes[boxes.length - 1].mcv = 1; }
    // a crate inside one end half way along a side, to fight round
    const k = ((h >>> 5) % 2 ? 1 : -1) * (L / 2 - 2.6), s = ((h >>> 7) % 2 ? 1 : -1) * 0.9;
    crate(alongX ? x + k : x + s, alongX ? z + s : z + k, 1.0, y);
    return;
  }
  if (kind === 'room') {
    const S = H.S || 6.6, door = { at: S / 2, w: 1.6, b: 0, h: 2.3 }, win = { at: S / 2, w: 1.6, b: 1.0, h: 0.95, open: true };
    const dz = (h >>> 2) % 2;   // which pair of sides get the doors
    wall(x - S / 2, z - S / 2, x + S / 2, z - S / 2, H.h, wk, Object.assign({ t: 0.3, holes: [dz ? door : win] }, o));
    wall(x - S / 2, z + S / 2, x + S / 2, z + S / 2, H.h, wk, Object.assign({ t: 0.3, holes: [dz ? door : win] }, o));
    wall(x - S / 2, z - S / 2 + 0.15, x - S / 2, z + S / 2 - 0.15, H.h, wk, Object.assign({ t: 0.3, holes: [Object.assign({}, dz ? win : door, { at: S / 2 - 0.15 })] }, o));
    wall(x + S / 2, z - S / 2 + 0.15, x + S / 2, z + S / 2 - 0.15, H.h, wk, Object.assign({ t: 0.3, holes: [Object.assign({}, dz ? win : door, { at: S / 2 - 0.15 })] }, o));
    if (roof) { slab(x, z, S + 0.2, S + 0.2, y + H.h + 0.25, rk, 0.25); boxes[boxes.length - 1].mcv = 1; }
    const cx = (h >>> 4) % 2 ? 1.6 : -1.6, cz = (h >>> 6) % 2 ? 1.6 : -1.6;
    if (S > 6) { crate(x + cx, z + cz, 1.1, y); crate(x + cx, z + cz, 0.8, y + 1.1); }
    return;
  }
  if (kind === 'wall') { const L = H.len; side(0, L, [{ at: L * (0.3 + ((h >>> 3) % 3) * 0.2), w: 1.4, b: 1.05, h: 0.85, open: true }]); return; }
  // low cover
  const v = h % 4;
  if (v === 0) blk(x, z, alongX ? 3.0 : 0.45, alongX ? 0.45 : 3.0, 1.1, ck, { y, walk: false });
  else if (v === 1) { const d = 0.7; crate(alongX ? x - d : x, alongX ? z : z - d, 1.2, y); crate(alongX ? x + d : x, alongX ? z : z + d, 1.0, y); crate(alongX ? x - d : x, alongX ? z : z - d, 0.8, y + 1.2); }
  else if (v === 2 && !y) jersey(x, z, alongX, y);
  else sandbags(x, z, 3.0, alongX, 4, y);
}

// a roof on posts over [x0, x1, z0, z1]; a wall with doorways and windows on any side that faces open ground
function mcvCanopy(R, r, y, th, h, rh = 3.6) {
  const [x0, x1, z0, z1] = r, [wk, rk] = th, top = y + rh, roofK = MCV_ROOF[rk] || rk;
  slab((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.3, z1 - z0 + 0.3, top, roofK, 0.22); boxes[boxes.length - 1].mcv = 1;   // (mcv: a roof of ours)
  const fo = { y: top - 0.5, noCol: true, noRay: true }, W = x1 - x0 + 0.3, D = z1 - z0 + 0.3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;   // a trim band round the edge
  blk(cx, z0 - 0.15, W, 0.14, 0.3, 'metal', fo); blk(cx, z1 + 0.15, W, 0.14, 0.3, 'metal', fo); blk(x0 - 0.15, cz, 0.14, D, 0.3, 'metal', fo); blk(x1 + 0.15, cz, 0.14, D, 0.3, 'metal', fo);
  for (let t = x0 + 2.5; t < x1 - 1; t += 2.5) blk(t, cz, 0.12, D, 0.22, 'metal', { y: top - 0.44, noCol: true, noRay: true, shadow: false });   // roof beams underneath
  const free = (x, z) => { const i = Math.floor((x - R.x0) / MCV_R), j = Math.floor((z - R.z0) / MCV_R); return i >= 0 && j >= 0 && i < R.nx && j < R.nz && !R.blk[j * R.nx + i]; };
  // which sides get a wall: the outside strip (1.2 m) is open along most of the side
  const sides = [['n', x0, z0, x1, z0, 0, -1], ['s', x0, z1, x1, z1, 0, 1], ['w', x0, z0, x0, z1, -1, 0], ['e', x1, z0, x1, z1, 1, 0]];
  let walls = 0;
  sides.forEach(([sd, ax, az, bx, bz, nx, nz], k) => {
    const L = Math.hypot(bx - ax, bz - az); let ok = 0, n = 0;
    for (let t = 0.5; t < L - 0.4; t += 0.5) { const px = ax + (bx - ax) * t / L, pz = az + (bz - az) * t / L; n++; if (free(px + nx * 0.6, pz + nz * 0.6) && free(px + nx * 1.2, pz + nz * 1.2) && free(px - nx * 0.6, pz - nz * 0.6)) ok++; }
    const want = L >= 5 && ok >= n * 0.92 && walls < 2 && ((h >>> (k * 3)) % 3) !== 0;
    if (want) {   // doorways every ~4.5 m (so nothing is ever closed off), a window between each pair
      const holes = [], nd = Math.max(2, Math.round(L / 4.5));
      for (let i = 0; i < nd; i++) { const at = (i + 0.5) * L / nd; holes.push(i % 2 === 0 ? { at, w: 1.6, b: 0, h: 2.35 } : { at, w: 1.6, b: 1.0, h: 1.0, open: true }); }
      if (!holes.some(o => o.b === 0)) holes[0] = { at: holes[0].at, w: 1.6, b: 0, h: 2.35 };
      if (holes.filter(o => o.b === 0).length < 2) holes[holes.length - 1] = { at: holes[holes.length - 1].at, w: 1.6, b: 0, h: 2.35 };
      const cells = []; for (let t = 0; t <= L; t += 0.25) { if (holes.some(o => o.b === 0 && Math.abs(t - o.at) < o.w / 2 - 0.3)) continue; const px = ax + (bx - ax) * t / L, pz = az + (bz - az) * t / L;
        for (const e of [-0.13, 0.13]) cells.push(Math.floor((pz + nz * e - R.z0) / MCV_R) * R.nx + Math.floor((px + nx * e - R.x0) / MCV_R)); }
      if (!mcvCuts(R, cells)) { wall(ax, az, bx, bz, rh - 0.25, wk, { y, t: 0.25, holes }); walls++; for (const c of cells) R.blk[c] = 1; return; }
    }
    {   // posts along it
      const np = Math.max(1, Math.round(L / 5));
      for (let i = 0; i <= np; i++) { const px = ax + (bx - ax) * i / np - nx * 0.15 + (sd === 'n' || sd === 's' ? (i === 0 ? 0.15 : i === np ? -0.15 : 0) : 0), pz = az + (bz - az) * i / np - nz * 0.15 + (sd === 'w' || sd === 'e' ? (i === 0 ? 0.15 : i === np ? -0.15 : 0) : 0);
        let ok = true; for (let a = -1.5; a <= 1.5 && ok; a += 0.5) for (let b = -1.5; b <= 1.5; b += 0.5) if (!free(px + a, pz + b)) { ok = false; break; }   // 1.5 m clear round a post: it never pinches a gap
        if (ok) { blk(px, pz, 0.22, 0.22, rh - 0.24, 'metal', { y, walk: false }); R.blk[Math.floor((pz - R.z0) / MCV_R) * R.nx + Math.floor((px - R.x0) / MCV_R)] = 1; } }
    }
  });
}
const MCV_ROOF = { concrete: 'concrete', metal: 'sheet', sheet: 'sheet', wood: 'wood' };

// would blocking these raster cells cut any open ground off from the first spawn? (2D, ground level)
function mcvCuts(R, cells) {
  const N = R.nx * R.nz, tmp = new Uint8Array(N); for (const c of cells) if (c >= 0 && c < N) tmp[c] = 1;
  const flood = extra => { const seen = new Uint8Array(N), q = [R.start]; if (R.blk[R.start] || (extra && tmp[R.start])) return seen; seen[R.start] = 1; let n = 0;
    while (q.length) { const c = q.pop(), i = c % R.nx, j = (c / R.nx) | 0; n++;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= R.nx || b >= R.nz) continue; const k = b * R.nx + a; if (seen[k] || R.blk[k] || (extra && tmp[k])) continue; seen[k] = 1; q.push(k); } }
    return seen; };
  const a = flood(false), b = flood(true);
  for (let c = 0; c < N; c++) if (a[c] && !b[c] && !tmp[c]) return true;
  return false;
}

function mapCover(id) {
  const cfg = Object.assign({ s: 12, t: 0 }, MCV_CFG[id] || {}); if (!MCV_CFG[id]) return;
  const map = MAPS[id], L = map.layout || {}, th = MCV_TH[cfg.th] || MCV_TH.urban;
  const keep = [];
  for (const [k, r] of [['spawn', 11], ['hp', 5.5], ['flags', 5], ['sites', 5.5]]) for (const p of L[k] || []) keep.push([p.x, p.z, r]);
  const gnd = (MPD_CFG[id] && MPD_CFG[id].gnd) || (() => true);
  const R = mcvRaster(), mir = mcvMirror(R, L);
  { const s0 = (L.spawn || [])[0] || { x: 0, z: 0 }; let best = -1, bd = 1e9; for (let j = 0; j < R.nz; j++) for (let i = 0; i < R.nx; i++) { const c = j * R.nx + i; if (R.blk[c]) continue; const d = (R.x0 + (i + 0.5) * MCV_R - s0.x) ** 2 + (R.z0 + (j + 0.5) * MCV_R - s0.z) ** 2; if (d < bd) { bd = d; best = c; } } R.start = Math.max(0, best); }
  const st = MCV_STAT[id] = { hall: 0, room: 0, wall: 0, cover: 0, before: 0, after: 0, tries: 0, list: [], canopy: 0 };
  const P = PLAYRECT, pts = [];
  for (let x = P[0] + 1; x < P[1] - 0.5; x += 2) for (let z = P[2] + 1; z < P[3] - 0.5; z += 2) pts.push({ x, z, s: 0, ax: true, dead: false });
  const score = () => { let sum = 0, n = 0; for (const p of pts) { const c = Math.floor((p.z - R.z0) / MCV_R) * R.nx + Math.floor((p.x - R.x0) / MCV_R); if (R.blk[c] || !gnd(p.x, p.z)) { p.s = 0; continue; } const [s, ax] = mcvSight(R, p.x, p.z); p.s = s; p.ax = ax; sum += s; n++; } return n ? sum / n : 0; };
  let mean = st.before = +score().toFixed(1), placed = 0;
  // one piece (and its mirror); false when it does not fit
  const put = (kind, x, z, alongX, H) => {
    const r = mcvRect(kind, x, z, alongX, H), f = mcvFits(R, keep, gnd, r[0], r[1], r[2], r[3]); if (!f) return false;
    let m = null, mr = null;
    if (mir) { const [u, v] = mir(x, z); if (Math.hypot(u - x, v - z) > 3) { mr = mcvRect(kind, u, v, alongX, H); const dx = Math.max(0, Math.max(r[0], mr[0]) - Math.min(r[1], mr[1])), dz = Math.max(0, Math.max(r[2], mr[2]) - Math.min(r[3], mr[3])); if (dx < MCV_GAP && dz < MCV_GAP) return false; m = mcvFits(R, keep, gnd, mr[0], mr[1], mr[2], mr[3]); if (!m) return false; m.u = u; m.v = v; } }
    const h = furnHash(Math.abs(x), Math.abs(z), 11);
    const n0 = boxes.length;
    mcvBuild(kind, x, z, alongX, H, f.y, th, h, f.ceil); if (m) mcvBuild(kind, m.u, m.v, alongX, H, m.y, th, h, m.ceil);
    for (let i = n0; i < boxes.length; i++) mcvMark(R, boxes[i]);
    const mark = rr => { for (let j = Math.floor((rr[2] - R.z0) / MCV_R); j <= Math.floor((rr[3] - R.z0) / MCV_R); j++) for (let i = Math.floor((rr[0] - R.x0) / MCV_R); i <= Math.floor((rr[1] - R.x0) / MCV_R); i++) if (i >= 0 && j >= 0 && i < R.nx && j < R.nz) R.blk[j * R.nx + i] = 1; };
    mark(r); if (mr) mark(mr);   // the footprint (doorways too) is taken: nothing else goes in it
    st.list.push([kind, ...r.map(v => +v.toFixed(1))]); if (mr) st.list.push([kind, ...mr.map(v => +v.toFixed(1))]);
    st[kind] += m ? 2 : 1; placed += m ? 2 : 1; return true;
  };
  // 1) halls, rooms and walls from the most open spot down
  for (let guard = 0; guard < 80 && placed < cfg.max && mean > cfg.t; guard++) {
    let best = null; for (const p of pts) if (!p.dead && p.s > cfg.s && (!best || p.s > best.s)) best = p;
    if (!best) break;
    st.tries++; best.dead = true;
    const ax = best.ax, opts = best.s > cfg.s + 6 ? [['hall', ax, { len: 12, h: 3.2 }], ['hall', ax, { len: 9, h: 3.2 }], ['room', ax, { h: 3.0 }], ['hall', ax, { len: 6.5, h: 3.2 }], ['room', ax, { h: 3.0, S: 5.2 }], ['wall', !ax, { len: 8, h: 2.8 }]]
      : [['room', ax, { h: 3.0 }], ['hall', ax, { len: 8, h: 3.2 }], ['room', ax, { h: 3.0, S: 5.2 }], ['wall', !ax, { len: 7, h: 2.8 }], ['wall', !ax, { len: 5, h: 2.8 }]];
    let ok = false;
    for (const [k, al, H] of opts) { for (const [ox, oz] of MCV_OFFS) if (put(k, best.x + ox, best.z + oz, al, H)) { ok = true; break; } if (ok) break; }
    if (ok) mean = score();
  }
  // 2) COVERED LANES: a roof on posts over the open ground between things (alleys become hallways), walls with doorways on
  //    sides that face open ground, until about half the open ground has a roof over it
  const inShare = () => { let n = 0, r = 0; for (const p of pts) { const c = Math.floor((p.z - R.z0) / MCV_R) * R.nx + Math.floor((p.x - R.x0) / MCV_R); if (R.blk[c] || !gnd(p.x, p.z)) continue; n++; if (R.ceil[c] - R.fl[c] < 6) r++; } return n ? r / n : 1; };
  st.in0 = +inShare().toFixed(2);
  const ckeep = []; for (const p of L.spawn || []) ckeep.push([p.x, p.z, 9]);
  const canFit = (x0, x1, z0, z1) => {
    const P = PLAYRECT; if (x0 < P[0] + 0.5 || x1 > P[1] - 0.5 || z0 < P[2] + 0.5 || z1 > P[3] - 0.5 || !mpdFree(ckeep, x0, x1, z0, z1)) return false;
    let fl = -1, open = 0, n = 0, hm = 0;
    for (let j = Math.floor((z0 - R.z0) / MCV_R); j <= Math.floor((z1 - R.z0) / MCV_R); j++) for (let i = Math.floor((x0 - R.x0) / MCV_R); i <= Math.floor((x1 - R.x0) / MCV_R); i++) {
      if (i < 0 || j < 0 || i >= R.nx || j >= R.nz) return false;
      const c = j * R.nx + i; if (R.ceil[c] < 99 || R.can[c] || R.no[c]) return false;
      const f = R.fl[c]; if (fl < 0) fl = f; else if (Math.abs(f - fl) > 0.3) return false;
      if (R.hi[c] > fl + 3.5 || R.wt[c] > fl + 1.0) return false; if (R.hi[c] > hm) hm = R.hi[c];   // something pokes through the roof / no head room on top of it
      n++; if (!R.blk[c]) open++;
    }
    if (open < n * 0.6) return false;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) if (!gnd(x, z)) return false;
    const y = Math.max(0, fl); return { y, rh: Math.min(5.2, Math.max(3.6, hm - y + 1.7)) };   // the roof clears what is under it by 1.7 m
  };
  R.can = new Uint8Array(R.nx * R.nz);
  const grow = p => {
    let r = [p.x - 2, p.x + 2, p.z - 2, p.z + 2]; if (!canFit(...r)) return null;
    for (let k = 0, moved = true; moved && k < 40; k++) { moved = false;
      for (let sd = 0; sd < 4; sd++) { const t = r.slice(); t[sd] += sd % 2 ? 1 : -1; const w = t[1] - t[0], d = t[3] - t[2]; if (w > 16 || d > 16 || w * d > 170) continue; if (canFit(...t)) { r = t; moved = true; } } }
    return (r[1] - r[0]) * (r[3] - r[2]) >= 24 ? r : null;
  };
  const canPut = r => {
    const f = canFit(...r); if (!f) return false;
    let mr = null, m = null;
    if (mir) { const [a, b] = mir(r[0], r[2]), [c, d] = mir(r[1], r[3]); mr = [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];
      const ov = !(mr[1] < r[0] || mr[0] > r[1] || mr[3] < r[2] || mr[2] > r[3]);
      if (ov) { if (Math.abs(mr[0] - r[0]) + Math.abs(mr[2] - r[2]) > 0.5) return false; mr = null; }   // its own mirror: once
      else { m = canFit(...mr); if (!m) return false; } }
    const n0 = boxes.length, h = furnHash(Math.abs(r[0]), Math.abs(r[2]), 13);
    const rh = Math.max(f.rh, m ? m.rh : 0); mcvCanopy(R, r, f.y, th, h, rh); if (mr) mcvCanopy(R, mr, m.y, th, h, rh);
    for (let i = n0; i < boxes.length; i++) mcvMark(R, boxes[i]);
    for (const q of mr ? [r, mr] : [r]) { st.list.push(['canopy', ...q]); for (let j = Math.floor((q[2] - R.z0) / MCV_R); j <= Math.floor((q[3] - R.z0) / MCV_R); j++) for (let i = Math.floor((q[0] - R.x0) / MCV_R); i <= Math.floor((q[1] - R.x0) / MCV_R); i++) if (i >= 0 && j >= 0 && i < R.nx && j < R.nz) R.can[j * R.nx + i] = 1; }
    st.canopy += mr ? 2 : 1; return true;
  };
  st.canopy = 0;
  for (const p of pts.slice().sort((a, b) => b.s - a.s)) {
    if (st.canopy >= (cfg.cmax || 26) || inShare() >= (cfg.in || 0.62)) break;
    if (!p.s) continue; const r = grow(p); if (r) canPut(r);
  }
  st.in1 = +inShare().toFixed(2);
  // 3) cover where there is nothing to hide behind within 4 m
  const bare = p => { const r = 4 / MCV_R, i0 = Math.floor((p.x - R.x0) / MCV_R), j0 = Math.floor((p.z - R.z0) / MCV_R);
    for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) if (i >= 0 && j >= 0 && i < R.nx && j < R.nz && R.blk[j * R.nx + i] && (i - i0) ** 2 + (j - j0) ** 2 <= r * r) return false; return true; };
  let nc = 0;
  for (const p of pts.slice().sort((a, b) => b.s - a.s)) {
    if (nc >= Math.round(cfg.max * 0.8)) break;
    if (!p.s || !bare(p)) continue;
    if (put('cover', p.x, p.z, !p.ax, {})) nc++;
  }
  st.after = +score().toFixed(1);
}
// hook every rotation map before mapdress.js wraps it (so the new walls get dressed too)
for (const id of Object.keys(MCV_CFG)) {
  const m = MAPS[id]; if (!m || m._mcvWrap) continue; const b = m.build; m._mcvWrap = 1;
  m.build = function () { const r = b.apply(this, arguments); if (!window.MCV_OFF) { try { mapCover(id); } catch (e) { reportError(e); } } return r; };
}
