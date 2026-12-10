/* ================================================================== 1.2.182 BREAKABLE WALLS (owner: "some walls in strategic points
   that you can shoot and break open"). On every multiplayer map a few patched-up stretches of wall (plaster on a wooden
   frame, so they read as the weak spot) can be shot and blown open. Each patch is 2 m wide and 2.3 m high, made of 3 x 3
   tiles: every tile breaks on its own (about 3 rifle bullets), so you can shoot a peek hole, and two columns next to each
   other open a way through. A grenade or launcher blows the whole patch out.
   Where they go: while a map builds, every wall() call is recorded (its drawn pieces, ray pieces and colliders). Before the
   batches are merged, swCut picks ground-floor walls with open floor on both sides, away from doors and spawns, closest to
   the objectives and the middle (mirrored pairs on mirrored maps), takes that wall's pieces back out and builds it again
   with a 2 m opening; brkBuild then fills the opening with the tiles. Same choice on every machine, so the tiles are
   ordinary BRK cover with fixed ids (7500 + patch * 9 + tile): online breaks already travel in presence `bk`.
   Bots: the nav grid is rebuilt once a patch has two open columns side by side (they can walk through it), and again when
   the walls come back at the start of a match. window.SW_OFF builds the maps without them. */
var SW = { rec: false, cur: null, inCut: false, calls: [], sel: [], pan: [], navT: 0 };
const SW_W = 2.0, SW_H = 2.3, SW_C = 3, SW_R = 3, SW_HP = 95, SW_ID = 7500;
function swMapOk(map) {
  if (!map || window.SW_OFF || !map.layout || !Array.isArray(map.layout.hp) || !map.layout.hp.length) return false;
  if (map.zombiesOnly || map.brOnly || map.hhOnly || map.terrain) return false;
  if (map.hidden && !map.hbOnly) return false;
  return !['stashisle', 'crewhouse', 'edit_map', 'homestead', 'funfair'].includes(map.id);
}
// ---------------------------------------------------------------- recording while a map builds
{ const _cw = clearWorld; clearWorld = function () { const r = _cw.apply(this, arguments); SW.rec = true; SW.calls = []; SW.sel = []; SW.pan = []; return r; }; }
{ const _ba = batchAdd; batchAdd = function (key, geo, matrix, shadow) {
    const r = _ba.apply(this, arguments);
    if (SW.cur) { const id = key + (shadow === undefined || shadow ? '+s' : ''), b = batches[id]; if (b && b.list.length) SW.cur.b.push([id, b.list[b.list.length - 1]]); }
    return r;
  }; }
{ const _ra = rayAdd; rayAdd = function (geo) { const r = _ra.apply(this, arguments); if (SW.cur) SW.cur.r.push(geo); return r; }; }
const SW_BLK = blk;   // blk() as it is now: used to build the cut wall again
const SW_BAD = /glass|sign|neon|fence|win|grow|bulb|tent|mylar|sky|pane|water|leaf|plant|hay|cloth|tarp|tire/i;
{ blk = function (x, z, w, d, h, key, o) {
    o = o || {};
    // only tall, thin, solid, drawn wall pieces on the ground are worth remembering
    if (!SW.rec || SW.inCut || SW.cur || h < 2.45 || BUILD_YOFF || Math.abs(o.y || 0) > 0.05 || o.noCol || o.noDraw || o.noRay || o.walk
      || Math.min(w, d) < 0.12 || Math.min(w, d) > 1.0 || Math.max(w, d) < SW_W + 1.0 || SW_BAD.test(key)) return SW_BLK.apply(this, arguments);
    const rec = { a: [x, z, w, d, h, key, o], b: [], r: [], bx: [] }, nb = boxes.length;
    SW.cur = rec;
    try { return SW_BLK.apply(this, arguments); } finally { SW.cur = null; rec.bx = boxes.slice(nb); if (rec.bx.length) SW.calls.push(rec); }
  }; }
{ const _fb = flushBatches; flushBatches = function () {
    if (SW.rec) { SW.rec = false; try { swCut(); } catch (e) { try { reportError(e); } catch (er) {} } SW.nCalls = SW.calls.length; SW.calls = []; }
    return _fb.apply(this, arguments);
  }; }

// ---------------------------------------------------------------- choosing the spots
// nothing solid at (x, z) within r (ignoring the wall itself and low walkable floors)
const swSmall = b => !b.walk && !b.stair && !b.brk && b.top < 1.7 && (b.bot || 0) < 0.3 && b.maxx - b.minx < 1.7 && b.maxz - b.minz < 1.7;
function swClear(x, z, r, own) {
  for (const b of boxes) {
    if (own.indexOf(b) >= 0) continue;
    if (b.bot > 2.0 || b.top < 0.25) continue;
    if (b.walk && b.top < 0.6) continue;
    if (swSmall(b)) continue;   // small clutter (crates, bins, chairs): cleared away by swCut
    if (x > b.minx - r && x < b.maxx + r && z > b.minz - r && z < b.maxz + r) return false;
  }
  return true;
}
function swCands(map) {
  const L = map.layout, obj = [], spawns = (L.spawn || []).filter(q => q && q.x !== undefined), P = map.play || PLAYRECT, out = [];
  for (const k of ['hp', 'sites', 'flags']) for (const q of (L[k] || [])) if (q && q.x !== undefined) obj.push(q);
  const inPlay = (x, z) => x > P[0] + 0.6 && x < P[1] - 0.6 && z > P[2] + 0.6 && z < P[3] - 0.6;
  SW.calls.forEach((rec, ri) => {
    const [x, z, w, d, h, key] = rec.a, alongX = w > d, Lw = alongX ? w : d, t = alongX ? d : w;
    for (let off = -Lw / 2 + 0.5 + SW_W / 2; off <= Lw / 2 - 0.5 - SW_W / 2 + 1e-6; off += 0.25) {   // at least 0.5 m of wall kept at each end (doors and corners)
      const cx = alongX ? x + off : x, cz = alongX ? z : z + off, sx = alongX ? 1 : 0, sz = alongX ? 0 : 1, nx = alongX ? 0 : 1, nz = alongX ? 1 : 0;
      if (!inPlay(cx, cz)) continue;
      if (spawns.some(q => Math.hypot(q.x - cx, q.z - cz) < 7)) continue;
      let ok = true;
      for (const s of [-1, 1]) { for (const o2 of [t / 2 + 0.55, t / 2 + 1.5]) { for (const al of [-0.8, 0, 0.8]) {
        const px = cx + nx * s * o2 + sx * al, pz = cz + nz * s * o2 + sz * al;
        if (!inPlay(px, pz) || !swClear(px, pz, 0.3, rec.bx)) { ok = false; break; }
      } if (!ok) break; } if (!ok) break; }
      if (!ok) continue;
      const dObj = obj.length ? Math.min(...obj.map(q => Math.hypot(q.x - cx, q.z - cz))) : 99;
      out.push({ ri, off, cx, cz, alongX, t, key, h, score: Math.min(dObj, Math.hypot(cx, cz) * 1.2) + Math.abs(off) * 0.05 });
    }
  });
  return out;
}
function swPick(map, cands) {
  const n = (map.arena || 44) <= 26 ? 2 : (map.arena || 44) <= 40 ? 4 : 6, picked = [], used = new Set();
  const free = c => !used.has(c.ri) && picked.every(p => Math.hypot(p.cx - c.cx, p.cz - c.cz) > 9);
  cands.sort((a, b) => a.score - b.score || a.cx - b.cx || a.cz - b.cz);
  for (const c of cands) {
    if (picked.length >= n) break;
    if (!free(c)) continue;
    picked.push(c); used.add(c.ri);
    // its mirror (mirrored maps: (x, -z) or (-x, -z)) goes in too, so both sides get the same
    const m = cands.find(d => d !== c && free(d) && (Math.hypot(d.cx - c.cx, d.cz + c.cz) < 0.6 || Math.hypot(d.cx + c.cx, d.cz + c.cz) < 0.6));
    if (m && picked.length < n) { picked.push(m); used.add(m.ri); }
  }
  return picked;
}
// take a recorded wall back out and build it again with the opening; clear anything stuck on the wall in the opening
function swCut() {
  const map = MAPS[curMap]; if (!swMapOk(map) || !SW.calls.length) return;
  const picks = swPick(map, swCands(map));
  for (const c of picks) {
    const rec = SW.calls[c.ri], [x, z, w, d, h, key, o] = rec.a;
    for (const [id, ent] of rec.b) { const b = batches[id]; if (!b) continue; const i = b.list.indexOf(ent); if (i >= 0) b.list.splice(i, 1); }
    if (rec.r.length) { const gs = new Set(rec.r); for (const list of RAYC.values()) for (let i = list.length - 1; i >= 0; i--) if (gs.has(list[i].g)) list.splice(i, 1); }
    for (const b of rec.bx) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }
    // posters, grime, lamps... hung on the wall where the opening goes
    const inHole = (x, y, z, pad) => { const al = c.alongX ? x - c.cx : z - c.cz, pe = c.alongX ? z - c.cz : x - c.cx; return Math.abs(al) < SW_W / 2 + 0.05 && Math.abs(pe) < c.t / 2 + pad && y > 0.12 && y < SW_H; };
    for (const id in batches) { const L = batches[id].list; for (let i = L.length - 1; i >= 0; i--) { const e = L[i].m.elements; if (inHole(e[12], e[13], e[14], 0.32)) L.splice(i, 1); } }
    for (let i = boxes.length - 1; i >= 0; i--) { const b = boxes[i]; if (b.walk) continue; const bx = (b.minx + b.maxx) / 2, bz = (b.minz + b.maxz) / 2, by = (b.bot + b.top) / 2; if (inHole(bx, by, bz, 0.3) && Math.max(b.maxx - b.minx, b.maxz - b.minz) < SW_W) boxes.splice(i, 1); }
    // small clutter in front of the opening on either side (crates, bins, benches) goes, with its drawn pieces
    const gone = [];
    for (let i = boxes.length - 1; i >= 0; i--) { const b = boxes[i]; if (!swSmall(b)) continue; const bx = (b.minx + b.maxx) / 2, bz = (b.minz + b.maxz) / 2, al = c.alongX ? bx - c.cx : bz - c.cz, pe = c.alongX ? bz - c.cz : bx - c.cx;
      if (Math.abs(al) < SW_W / 2 + 0.6 && Math.abs(pe) < c.t / 2 + 1.9) { gone.push(b); boxes.splice(i, 1); } }
    if (gone.length) for (const id in batches) { const L = batches[id].list; for (let i = L.length - 1; i >= 0; i--) { const e = L[i].m.elements;
      if (e[13] > 0.05 && gone.some(b => e[12] > b.minx - 0.1 && e[12] < b.maxx + 0.1 && e[14] > b.minz - 0.1 && e[14] < b.maxz + 0.1 && e[13] < b.top + 0.4)) L.splice(i, 1); } }
    const Lw = c.alongX ? w : d, piece = (a0, a1, y0, y1) => { if (a1 - a0 < 0.03 || y1 - y0 < 0.03) return; const m = (a0 + a1) / 2;
      SW_BLK(c.alongX ? x + m : x, c.alongX ? z : z + m, c.alongX ? a1 - a0 : w, c.alongX ? d : a1 - a0, y1 - y0, key, Object.assign({}, o, { y: (o.y || 0) + y0 })); };
    SW.inCut = true; try { piece(-Lw / 2, c.off - SW_W / 2, 0, h); piece(c.off + SW_W / 2, Lw / 2, 0, h); piece(c.off - SW_W / 2, c.off + SW_W / 2, SW_H, h); } finally { SW.inCut = false; }
    // the wooden frame round the patch (stays when the patch is gone; no collider)
    const fx = (al, y, w, hh) => { const x = c.alongX ? c.cx + al : c.cx, z = c.alongX ? c.cz : c.cz + al; batchAdd('wood', new THREE.BoxGeometry(c.alongX ? w : c.t + 0.04, hh, c.alongX ? c.t + 0.04 : w), mat4(x, y, z), true); };
    fx(-SW_W / 2 + 0.04, SW_H / 2, 0.08, SW_H); fx(SW_W / 2 - 0.04, SW_H / 2, 0.08, SW_H); fx(0, SW_H - 0.04, SW_W, 0.08);
    SW.sel.push({ x: c.cx, z: c.cz, alongX: c.alongX, t: c.t, key });
  }
}

// ---------------------------------------------------------------- the tiles (BRK cover)
function swMats() {
  if (MAT.swTile) return;
  const mk = crack => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = '#d9d0c0'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) { const v = 190 + ((i * 37) % 40); g.fillStyle = `rgba(${v},${v - 8},${v - 20},0.35)`; g.fillRect((i * 53) % 128, (i * 97) % 128, 3, 3); }
    g.strokeStyle = 'rgba(80,70,60,0.5)'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126);   // the seams between sheets
    if (crack) { g.strokeStyle = 'rgba(40,34,28,0.9)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); let x = 64, y = 64; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += Math.cos(k * 1.3 + s) * 12; y += Math.sin(k * 1.3 + s * 0.7) * 12; g.lineTo(x, y); } g.stroke(); } g.fillStyle = '#3a3028'; g.beginPath(); g.arc(64, 64, 9, 0, TAU); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  };
  MAT.swTile = mk(false); MAT.swCrack = mk(true);
}
function swMake(pi, s) {
  swMats();
  const tw = SW_W / SW_C, th = SW_H / SW_R, d = Math.max(0.1, s.t - 0.06), pan = { s, ids: [], navOpen: false };
  for (let r = 0; r < SW_R; r++) for (let c = 0; c < SW_C; c++) {
    const id = SW_ID + pi * 9 + r * 3 + c, al = -SW_W / 2 + (c + 0.5) * tw, x = s.alongX ? s.x + al : s.x, z = s.alongX ? s.z : s.z + al, y0 = r * th;
    const w = s.alongX ? tw : d, dd = s.alongX ? d : tw, g = new THREE.Group();
    const me = new THREE.Mesh(new THREE.BoxGeometry(w - 0.004, th - 0.004, dd), MAT.swTile); me.position.y = th / 2; me.castShadow = me.receiveShadow = true; me.userData.brk = id; g.add(me);
    g.position.set(x, y0, z); scene.add(g);
    const box = mkBox(x, z, w, dd, th, { walk: false, y: y0 }); box.brk = id; boxes.push(box); boxGridDirty = true;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, th, dd), MAT.swTile); hit.visible = false; hit.position.set(x, y0 + th / 2, z); hit.userData = { brk: id }; scene.add(hit); hit.updateMatrixWorld(true); wallMeshes.push(hit);
    const o = { id, kind: 'soft', x, z, w, d: dd, h: th, y0, hp: SW_HP, max: SW_HP, g, box, hit, broken: false, tile: me, pan, col: c, row: r, rub: null };
    BRK.list[id] = o; pan.ids.push(id);
  }
  SW.pan[pi] = pan;
}
// make room for the patches while the crates are placed, then put the tiles in
{ const _bb = brkBuild; brkBuild = function (map) {
    const ph = SW.sel.map(s => { const b = mkBox(s.x, s.z, s.alongX ? SW_W : 3.2, s.alongX ? 3.2 : SW_W, SW_H); boxes.push(b); return b; });
    try { _bb.apply(this, arguments); } finally { for (const b of ph) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); } }
    SW.pan = []; SW.sel.forEach((s, i) => { try { swMake(i, s); } catch (e) { try { reportError(e); } catch (er) {} } });
  }; }
// hits: a tile cracks at half health; a broken tile leaves dust and rubble
{ const _bh = brkHit; brkHit = function (id, dmg) {
    const o = BRK.list[id];
    if (!o || o.kind !== 'soft') return _bh.apply(this, arguments);
    if (o.broken) return;
    o.hp -= dmg; if (o.hp < o.max * 0.55 && o.tile.material !== MAT.swCrack) o.tile.material = MAT.swCrack;
    try { chunks('dust', new THREE.Vector3(o.x, o.y0 + o.h / 2, o.z), 3, 3, 0.5); } catch (e) {}
    if (o.hp <= 0) brkBreak(o, true);
  }; }
{ const _bk = brkBreak; brkBreak = function (o, mine, quiet) {
    if (!o || o.kind !== 'soft') return _bk.apply(this, arguments);
    if (o.broken) return;
    o.broken = true;
    if (o.g.parent) o.g.parent.remove(o.g); if (o.hit.parent) o.hit.parent.remove(o.hit);
    const wi = wallMeshes.indexOf(o.hit); if (wi >= 0) wallMeshes.splice(wi, 1);
    const bi = boxes.indexOf(o.box); if (bi >= 0) boxes.splice(bi, 1); boxGridDirty = true;
    if (mine && BRK.mine.indexOf(o.id) < 0) BRK.mine.push(o.id);
    if (!quiet) try {
      for (let i = 0; i < 2; i++) chunks('dust', new THREE.Vector3(o.x, o.y0 + o.h * (0.3 + i * 0.4), o.z), 8, 4, 0.7);
      chunks('wood', new THREE.Vector3(o.x, o.y0 + o.h / 2, o.z), 3, 3, 0.6);
      puff(o.x, o.y0 + o.h * 0.5, o.z, { color: 0xcfc6b4, size: 0.8, grow: 1.6, life: 1.4 });
      burst(0.18, 900, 0.3, 'lowpass');
    } catch (e) {}
    // rubble on the floor under it (looks only)
    try {
      if (!o.rub) { o.rub = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12 + (i % 2) * 0.08, 0.05, 0.1 + (i % 3) * 0.05), MAT.swTile); m.position.set((i - 1.5) * 0.14, 0.03, ((i * 7) % 5 - 2) * 0.09); m.rotation.y = i * 1.1; o.rub.add(m); } o.rub.position.set(o.x, 0, o.z); }
      if (o.row === 0) scene.add(o.rub);
    } catch (e) {}
    swNavCheck(o.pan);
  }; }
// two whole columns side by side open = bots can walk through: rebuild the nav grid (once per patch, a frame later)
function swNavCheck(pan) {
  if (!pan || pan.navOpen) return;
  const open = [0, 1, 2].map(c => [0, 1, 2].every(r => { const o = BRK.list[SW_ID + SW.pan.indexOf(pan) * 9 + r * 3 + c]; return o && o.broken; }));
  if ((open[0] && open[1]) || (open[1] && open[2])) { pan.navOpen = true; swNavSoon(); }
}
function swNavSoon() { if (SW.navT) return; SW.navT = setTimeout(() => { SW.navT = 0; try { boxGridDirty = true; buildNav(); } catch (e) {} }, 0); }
{ const _br = brkReset; brkReset = function () {
    let had = false;
    for (const pan of SW.pan) if (pan && pan.navOpen) { pan.navOpen = false; had = true; }
    for (const o of BRK.list) if (o && o.kind === 'soft') { if (o.rub && o.rub.parent) o.rub.parent.remove(o.rub); if (o.tile) o.tile.material = MAT.swTile; }
    const r = _br.apply(this, arguments);
    if (had) swNavSoon();
    return r;
  }; }
window.SW_GET = () => ({ sel: SW.sel.slice(), tiles: BRK.list.filter(o => o && o.kind === 'soft').map(o => ({ id: o.id, x: +o.x.toFixed(2), z: +o.z.toFixed(2), y: +o.y0.toFixed(2), broken: o.broken, hp: o.hp })) });
