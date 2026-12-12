/* ================================================================== 1.2.188 part B: HUD + the world reacts + sound.
   13 HEIGHT ON DAMAGE ARROWS: a chevron on the arc when the shot came from well above or below you.
   14 SHOWN ON RADAR: firing without a suppressor flags you (enemies see unsuppressed fire on their minimap).
   15 MAP INTRO STAMP: map name, local time and weather type out bottom-left as the match starts.
   16 KILL TAGS: BUZZER BEATER (the last 1.5 s), COMEBACK (first kill after 3 deaths in a row), FROM THE GRAVE (a kill while you are dead).
   17 NAMES ON HOVER: the name of whoever is under your crosshair (red enemy / blue team-mate), only with a clear line.
   18 TEAM-MATES UNDER FIRE: red cones on the minimap show where team-mates are being shot from.
   20 SWINGING LAMPS: shoot a hanging lamp and it swings.
   21 BUSHES AND TREES: shots through leaves shake them loose and they rustle.
   22 BLASTS SHAKE PROPS: bottles topple, cans hop and paper flies up to 12 m from an explosion.
   23 WET FOOTPRINTS: stepping out of a puddle leaves wet prints for a few steps.
   24 DUST THAT MOVES: indoor dust specks swirl away from people running and from your shots.
   25 NIGHT INSECTS: moths round the lamps and crickets on night maps.
   26 SNIPER CRACK: far shots already reach you late (sound delay); a far sniper's crack now arrives before the boom.
   27 BODY FALLS: bodies land with a thud that matches the floor, and the gun clatters.
   28 CLOTH + GEAR: a cloth swish on quick turns and a rustle when you crouch or go prone.
   29 RUMBLE PER GUN: controller rumble by gun type.
   30 TEAM-MATE REACTIONS: team-mates shout when you are on a streak.
   window.P88B_GET. */
const P88B = { radT: 0, stampDone: '', hold0: 0, myK: 0, deaths: 0, deathRow: 0, alive0: true, nmF: 0, nm: null, fire: [], trees: [], rec: false, prints: null, pr: [], prI: 0, wet: new Map(), dustV: null, moths: null, mothL: [], crT: 0, yaw0: null, swT: 0, eye0: null,
  n: { up: 0, rad: 0, stamp: 0, tags: 0, hover: 0, cone: 0, swing: 0, leaf: 0, topple: 0, print: 0, dust: 0, moth: 0, cricket: 0, crack: 0, fall: 0, swish: 0, rumble: 0, react: 0 } };
function p88bEl(id, html, parent) { let d = $(id); if (!d) { d = document.createElement('div'); d.id = id; if (html) d.innerHTML = html; (parent || document.body).appendChild(d); } return d; }
const _p88bV = new THREE.Vector3(), _p88bD = new THREE.Vector3(), _p88bR = new THREE.Raycaster();

/* ---------- 13 HEIGHT ON DAMAGE ARROWS */
{ const _h = hurtPlayer; hurtPlayer = function (dmg, fx, fz) {
    const k = G.killer, r = _h.apply(this, arguments);
    try { if (fx !== undefined && k && k.group && typeof P6 !== 'undefined' && P6.arcs && P6.arcs.length) {
        const dy = k.group.position.y - (P.y || 0); let a = null, bd = 9; for (const q of P6.arcs) { const dd = Math.hypot(q.x - fx, q.z - fz); if (dd < bd) { bd = dd; a = q; } }
        if (a && a.el) { const up = dy > 2.2, dn = dy < -2.2; a.el.classList.toggle('p88up', up); a.el.classList.toggle('p88dn', dn); if (up || dn) P88B.n.up++; } } } catch (e) {}
    return r; }; }

/* ---------- 14 SHOWN ON RADAR + 29 RUMBLE PER GUN */
const P88_RUM = { pi: [0.12, 0.3, 45], smg: [0.08, 0.25, 35], ar: [0.18, 0.35, 55], lmg: [0.32, 0.45, 70], sg: [0.6, 0.7, 120], mr: [0.4, 0.5, 90], sr: [0.75, 0.6, 150], la: [0.8, 0.8, 200] };
{ const _sh = shoot; shoot = function () {
    const w = WEAPONS[G.cur], a0 = w ? w.ammo : 0, r = _sh.apply(this, arguments);
    try { if (w && w.ammo < a0) {
        if (!w.stealth && M && inMatch() && M.mode !== 'zomb' && !M.hh) { P88B.radT = 2.2; P88B.n.rad++; }
        const rm = w.def && P88_RUM[w.def.cat]; if (rm) { rumble(rm[0], rm[1], rm[2]); P88B.n.rumble++; }
        p88bShotWorld(); } } catch (e) {}
    return r; }; }
function p88bRadHud(d) {
  P88B.radT = Math.max(0, P88B.radT - d); const el = p88bEl('p88Rad', 'SHOWN ON RADAR'), on = P88B.radT > 0 && G.state === 'playing' && !document.body.classList.contains('hcore');
  if (el._on !== on) { el._on = on; el.classList.toggle('on', on); if (on) { try { const rc = $('radar').getBoundingClientRect(); if (rc.width > 0) { el.style.left = (rc.left - 8) + 'px'; el.style.top = (rc.top + rc.height / 2) + 'px'; el.style.transform = 'translate(-100%,-50%)'; } } catch (e) {} } }
}

/* ---------- 15 MAP INTRO STAMP */
function p88bClock() {
  let h = 12, m = 0; const hs = p87Hash(String(curMap) + ':' + new Date().toISOString().slice(0, 13)) >>> 0;
  if (typeof GL !== 'undefined' && GL.night > 0.5) { h = (22 + hs % 6) % 24; m = hs % 60; }
  else { try { _p88bD.copy(sun.position).sub(sun.target.position).normalize(); const el = Math.asin(clamp(_p88bD.y, -1, 1)), f = clamp(el / 1.3, 0, 1); const morning = _p88bD.x > 0; h = morning ? Math.round(6 + f * 6) : Math.round(18 - f * 6); m = (hs >>> 4) % 60; } catch (e) {} }
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function p88bStamp() {
  const map = MAPS[curMap] || {}; let wx = 'CLEAR';
  try { const k = AMB.kind || ''; wx = k === 'rain' ? 'RAIN' : k === 'snow' ? 'SNOW' : k === 'mist' ? 'MIST' : k === 'haze' ? 'HAZE' : k === 'leaves' ? 'WINDY' : map.indoor ? 'INDOORS' : (GL.night > 0.5 ? 'CLEAR NIGHT' : 'CLEAR'); } catch (e) {}
  const lines = [String(map.name || curMap || '').toUpperCase(), p88bClock() + ' LOCAL', wx];
  const el = p88bEl('p88St'); el.innerHTML = lines.map((t, i) => `<div class="l${i}" data-t="${t.replace(/"/g, '')}"></div>`).join(''); el.classList.remove('out'); el.classList.add('on'); P88B.n.stamp++;
  const rows = [...el.children]; let i = 0, j = 0; clearInterval(P88B.stI);
  P88B.stI = setInterval(() => { const row = rows[i]; if (!row) { clearInterval(P88B.stI); setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.classList.remove('on', 'out'), 4200); return; }
    const t = row.dataset.t; j++; row.textContent = t.slice(0, j); if (j % 2 === 0) try { tone(1800 + Math.random() * 300, 0.012, 0.012, 'square'); } catch (e) {} if (j >= t.length) { i++; j = 0; } }, 34);
}
function p88bStampTick() {
  if (!M || !inMatch() || M.br || M.hh) { P88B.hold0 = G.holdT; return; }
  if (P88B.hold0 > 0 && G.holdT <= 0 && P88B.stampDone !== M) { P88B.stampDone = M; if (!G.noRender) p88bStamp(); else P88B.n.stamp++; }
  P88B.hold0 = G.holdT;
}

/* ---------- 16 KILL TAGS + 30 TEAM-MATE REACTIONS */
if (typeof SQV_LINES !== 'undefined') Object.assign(SQV_LINES, {
  p88s3: ['Nice one!', "Three down, keep going!", "You're on a roll!", 'Good shooting!'],
  p88s5: ["He's on fire!", "Five! Who is this guy?", "Somebody stop him, oh wait he's ours!", 'Five down, legend.'],
  p88s8: ["That's eight! Unreal!", "They can't touch you!", 'Absolute menace!'],
});
{ const _k = onKill; onKill = function (e, head, boom, bonusOnly) {
    const deadNow = !!(M && M.me && M.me.alive === false), r = _k.apply(this, arguments);
    try { if (bonusOnly || !M || !inMatch()) return r;
      const tags = []; const left = typeof p10Left === 'function' ? p10Left() : -1;
      if (left >= 0 && left < 1.5) tags.push('BUZZER BEATER');
      if (deadNow) tags.push('FROM THE GRAVE');
      if (P88B.deathRow >= 3) tags.push('COMEBACK');
      P88B.deathRow = 0; P88B.myK++;
      if (tags.length) { try { p86AddTags(tags); } catch (er) {} P88B.n.tags += tags.length; try { M.me && (M.me.score = (M.me.score || 0) + 25 * tags.length); } catch (er) {} }
      const kind = P88B.myK === 3 ? 'p88s3' : P88B.myK === 5 ? 'p88s5' : P88B.myK === 8 ? 'p88s8' : null;
      if (kind && M.def && M.def.teams) { const m = typeof sqvNear === 'function' ? sqvNear() : null; if (m) { sqvSay(m, kind, true); P88B.n.react++; } }
    } catch (er) {}
    return r; }; }
function p88bLife() {
  const al = !!(M && M.me && M.me.alive !== false);
  if (P88B.alive0 && !al && M && inMatch()) { P88B.deathRow++; P88B.myK = 0; }
  P88B.alive0 = al;
}

/* ---------- 17 NAMES ON HOVER */
const _p88bF = new THREE.Vector3(), _p88bO = new THREE.Vector3();
function p88bHover() {
  const el = p88bEl('p88Nm'); if ((P88B.nmF++ % 3) !== 0) return;
  let best = null;
  if (G.state === 'playing' && M && inMatch() && !document.body.classList.contains('hcore') && !G.scoped) {
    camera.getWorldDirection(_p88bF); _p88bO.copy(camera.position); let bd = 60;
    for (const e of enemies) {
      if (!e.entry || !e.group || !e.group.visible || e.hp <= 0 || e.dead) continue;
      const p = e.group.position, hx = p.x - _p88bO.x, hz = p.z - _p88bO.z, dd = Math.hypot(hx, hz); if (dd > bd || dd < 1) continue;
      const fl = _p88bF.x * _p88bF.x + _p88bF.z * _p88bF.z; if (fl < 1e-4) continue; const t = (hx * _p88bF.x + hz * _p88bF.z) / fl; if (t <= 0) continue;
      const px = _p88bO.x + _p88bF.x * t, pz = _p88bO.z + _p88bF.z * t, py = _p88bO.y + _p88bF.y * t;
      if (Math.hypot(px - p.x, pz - p.z) > 0.45 + dd * 0.004 || py < p.y || py > p.y + 2) continue;
      _p88bD.set(p.x - _p88bO.x, p.y + 1.2 - _p88bO.y, p.z - _p88bO.z); const L = _p88bD.length(); _p88bR.set(_p88bO, _p88bD.normalize()); _p88bR.far = L - 0.4;
      if (wallMeshes.length && _p88bR.intersectObjects(wallMeshes, false)[0]) continue; best = e; bd = dd;
    }
  }
  const key = best ? (best.entry.name + (isFriend(best) ? 'f' : 'e')) : '';
  if (el._k !== key) { el._k = key; if (best) { el.textContent = String(best.entry.name || '').toUpperCase(); el.className = isFriend(best) ? 'on fr' : 'on'; P88B.n.hover++; } else el.className = ''; }
  P88B.nm = best;
}

/* ---------- 18 TEAM-MATES UNDER FIRE (minimap) */
{ const _bs = botShoot; botShoot = function (e, t, dist) {
    try {
      if (e && e.group && t && t !== 'P' && t.group && M && inMatch() && M.def && M.def.teams && isFriend(t) && !isFriend(e)) { P88B.fire.push({ mx: t.group.position.x, mz: t.group.position.z, sx: e.group.position.x, sz: e.group.position.z, t: G.time }); if (P88B.fire.length > 12) P88B.fire.shift(); P88B.n.cone++; }
      // 26: a far sniper's crack before the boom
      if (e && t === 'P' && e.gunId && typeof ARM !== 'undefined' && ARM[e.gunId] && /^(sr|mr)$/.test(ARM[e.gunId].cat) && (dist || 0) > 40) { P88B.n.crack++; burst(0.03, 6500, 0.16, 'highpass'); tone(2400, 0.02, 0.05, 'square', 900); }
    } catch (er) {}
    return _bs.apply(this, arguments); }; }
{ const _r = drawRadar; drawRadar = function () {
    const r = _r.apply(this, arguments);
    try {
      P88B.fire = P88B.fire.filter(f => G.time - f.t < 1.6); if (!P88B.fire.length || typeof rctx === 'undefined' || !rctx || !S.radar) return r;
      const W = 140, R = 62, sc = R / 45, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), c = rctx;
      const map = (x, z) => { const dx = x - P.x, dz = z - P.z; let px = (dx * cs - dz * sn) * sc, py = (dx * sn + dz * cs) * sc; const L = Math.hypot(px, py); if (L > R - 4) { px *= (R - 4) / L; py *= (R - 4) / L; } return [W / 2 + px, W / 2 + py]; };
      for (const f of P88B.fire) {
        const [ax, ay] = map(f.mx, f.mz), [bx, by] = map(f.sx, f.sz), ang = Math.atan2(by - ay, bx - ax), a = 1 - (G.time - f.t) / 1.6;
        c.save(); c.globalAlpha = 0.55 * a; const g = c.createRadialGradient(ax, ay, 0, ax, ay, 16); g.addColorStop(0, 'rgba(255,60,40,.9)'); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g;
        c.beginPath(); c.moveTo(ax, ay); c.arc(ax, ay, 16, ang - 0.38, ang + 0.38); c.closePath(); c.fill(); c.restore();
      }
    } catch (e) {}
    return r; }; }

/* ---------- 20 SWINGING LAMPS + 21 LEAVES (your shots) */
function p88bShotWorld() {
  if (G.noRender || !M) return;
  camera.getWorldDirection(_p88bF); _p88bO.copy(camera.position);
  let far = 90; try { _p88bR.set(_p88bO, _p88bF); _p88bR.far = 90; const h = wallMeshes.length ? _p88bR.intersectObjects(wallMeshes, false)[0] : null; if (h) far = h.distance; } catch (e) {}
  const hitSphere = (cx, cy, cz, rad) => { const ox = cx - _p88bO.x, oy = cy - _p88bO.y, oz = cz - _p88bO.z, t = ox * _p88bF.x + oy * _p88bF.y + oz * _p88bF.z; if (t < 0 || t > far + rad) return -1; const d2 = ox * ox + oy * oy + oz * oz - t * t; return d2 < rad * rad ? t : -1; };
  try { if (typeof MPL !== 'undefined' && MPL.hangs) for (const hg of MPL.hangs) { const o = hg.o.position; if (hitSphere(o.x, o.y - 0.55, o.z, 0.4) >= 0) { hg.v += (Math.random() < 0.5 ? -1 : 1) * 3.2; P88B.n.swing++; try { const s = at(o.x, o.z, 10); tone(1700, 0.05, 0.05, 'triangle', 1100, s); burst(0.05, 4000, 0.06, 'highpass', s); } catch (er) {} } } } catch (e) {}
  for (const tr of P88B.trees) {
    const t = hitSphere(tr.x, tr.cy, tr.z, tr.r); if (t < 0) continue;
    const px = _p88bO.x + _p88bF.x * t, py = _p88bO.y + _p88bF.y * t, pz = _p88bO.z + _p88bF.z * t; p88bLeaves(px, py, pz, tr.c, 7); P88B.n.leaf++;
    try { const s = at(px, pz, 12); burst(0.22, 2400, 0.08, 'bandpass', s); burst(0.1, 5000, 0.03, 'highpass', s); } catch (e) {}
  }
}
function p88bLeaves(x, y, z, col, n) {
  for (let i = 0; i < n; i++) puff(x + rnd(-0.5, 0.5), y + rnd(-0.3, 0.3), z + rnd(-0.5, 0.5), { color: col || 0x4c7a34, size: rnd(0.04, 0.07), grow: 0, life: rnd(2.2, 3.6), vy: rnd(-0.5, -0.15), vx: rnd(-0.6, 0.6), vz: rnd(-0.6, 0.6), op: 0.95, minor: 1 });
}
// record trees and hedges while a map builds
{ const _lm = loadMap; loadMap = function (id) {
    const fresh = !(curMap === (MAPS[id] ? id : DEFAULT_MAP) && boxes.length);
    if (fresh) P88B.trees = [];
    P88B.rec = fresh; try { return _lm.apply(this, arguments); } finally { P88B.rec = false; try { p88bMothsBuild(); } catch (e) {} }
  }; }
{ const _pp = placeProp; placeProp = function (part, matrix) {
    const r = _pp.apply(this, arguments);
    try { if (r && P88B.rec && /^tree/.test(part) && part !== 'treeD' && matrix && P88B.trees.length < 400) { _p88bV.setFromMatrixPosition(matrix); const s = new THREE.Vector3().setFromMatrixScale(matrix); const k = Math.max(0.3, s.y || 1); P88B.trees.push({ x: _p88bV.x, z: _p88bV.z, cy: _p88bV.y + 4.1 * k, r: 2.0 * k, c: 0x4c7a34 }); } } catch (e) {}
    return r; }; }
{ const _b = blk; blk = function (x, z, w, d, h, key, o) {
    const r = _b.apply(this, arguments);
    try { if (P88B.rec && /^(leaf|leafGreen|mpdLeafG|purpleLeaf)$/.test(key) && P88B.trees.length < 400) { const y = (o && o.y) || 0; P88B.trees.push({ x, z, cy: y + h / 2, r: Math.max(0.6, Math.min(w, d) / 2 + 0.2), c: key === 'purpleLeaf' ? 0x6a4a8a : 0x3e6a2e, hedge: 1 }); } } catch (e) {}
    return r; }; }

/* ---------- 22 BLASTS SHAKE PROPS */
{ const _ex = explode; explode = function (p) {
    try { if (p && typeof MPL !== 'undefined' && MPL.react) for (const rr of MPL.react) { if (!rr.live || rr.fly) continue; const dd = Math.hypot(rr.x - p.x, rr.z - p.z); if (dd < 5 || dd > 12 || Math.abs((rr.y || 0) - (p.y || 0)) > 4) continue;
        const k = 1 - (dd - 5) / 7;
        if (rr.kind === 'can') { rr.fly = 1; rr.vx = (rr.x - p.x) / dd * 2 * k; rr.vz = (rr.z - p.z) / dd * 2 * k; rr.vy = 2 + 2 * k; rr.spin = 8; }
        else if (rr.kind === 'bottle') { if (!rr.p88fall) { rr.p88fall = 0.001; rr.p88dir = Math.atan2(rr.x - p.x, rr.z - p.z); rr.p88d = 0.15 + Math.random() * 0.3; } }
        else if (!G.noRender) for (let i = 0; i < 4; i++) puff(rr.x, (rr.y || 0) + 0.1, rr.z, { color: 0xf2eee2, size: 0.07, grow: 0, life: 1.4, vx: (rr.x - p.x) / dd * 1.5 + rnd(-0.5, 0.5), vy: rnd(0.8, 2), vz: (rr.z - p.z) / dd * 1.5 + rnd(-0.5, 0.5), op: 0.95, minor: 1 });
        P88B.n.topple++; }
    } catch (e) {}
    return _ex.apply(this, arguments); }; }
function p88bTopple(d) {
  if (typeof MPL === 'undefined' || !MPL.react) return;
  for (const rr of MPL.react) { if (!rr.p88fall || rr.p88fall >= 1 || !rr.o) continue;
    if (rr.p88d > 0) { rr.p88d -= d; continue; }
    rr.p88fall = Math.min(1, rr.p88fall + d * 3.2); const k = rr.p88fall * rr.p88fall;
    rr.o.rotation.set(Math.cos(rr.p88dir) * k * 1.45, rr.o.rotation.y, -Math.sin(rr.p88dir) * k * 1.45);
    if (rr.p88fall >= 1) try { const s = at(rr.x, rr.z, 8); tone(2200, 0.06, 0.05, 'triangle', 1600, s); burst(0.05, 3800, 0.05, 'highpass', s); } catch (e) {} }
}

/* ---------- 23 WET FOOTPRINTS */
function p88bPrintsInit() {
  if (P88B.prints) return; const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff';
  x.beginPath(); x.ellipse(16, 20, 9, 14, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(16, 50, 7, 9, 0, 0, 7); x.fill();
  const g = new THREE.PlaneGeometry(0.13, 0.28); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.45, alphaMap: new THREE.CanvasTexture(c), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  P88B.prints = new THREE.InstancedMesh(g, m, 80); P88B.prints.count = 0; P88B.prints.frustumCulled = false; scene.add(P88B.prints);
  for (let i = 0; i < 80; i++) P88B.pr.push({ x: 0, y: -999, z: 0, a: 0, t: -99, k: 1 });
}
const _p88bM = new THREE.Matrix4(), _p88bQ = new THREE.Quaternion(), _p88bS = new THREE.Vector3(), _p88bE = new THREE.Euler(), _p88bP = new THREE.Vector3();
function p88bPrints() {
  if (typeof MPL === 'undefined' || !MPL.puddles || !MPL.puddles.length || typeof mplPuddleAt !== 'function') { if (P88B.prints) P88B.prints.count = 0; return; }
  const walk = (key, x, y, z, a) => {
    let w = P88B.wet.get(key); if (!w) { w = { x, z, n: 0, side: 1 }; P88B.wet.set(key, w); }
    if (mplPuddleAt(x, z, y)) { w.n = 7; w.x = x; w.z = z; return; }
    if (w.n <= 0 || Math.hypot(x - w.x, z - w.z) < 0.72) return;
    w.x = x; w.z = z; w.side = -w.side; p88bPrintsInit(); const q = P88B.pr[P88B.prI++ % P88B.pr.length];
    q.x = x + Math.cos(a) * 0.1 * w.side; q.z = z - Math.sin(a) * 0.1 * w.side; q.y = y + 0.018; q.a = a; q.t = NOW; q.k = w.n / 7; w.n--; P88B.n.print++;
  };
  try { if (G.state === 'playing' && P.onGround) walk('P', P.x, groundAt(P.x, P.z, (P.y || 0) + 0.3), P.z, P.yaw); for (const e of enemies) if (e.entry && e.group && e.hp > 0 && Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < 30) walk(e, e.group.position.x, e.group.position.y, e.group.position.z, e.group.rotation.y + Math.PI); } catch (e) {}
  if (!P88B.prints) return; let n = 0;
  for (const q of P88B.pr) { const age = NOW - q.t; if (age > 12 || q.y < -900) continue; const s = q.k * (age > 8 ? 1 - (age - 8) / 4 : 1); if (s <= 0.05) continue;
    _p88bE.set(0, q.a, 0); _p88bQ.setFromEuler(_p88bE); _p88bP.set(q.x, q.y, q.z); _p88bS.set(s, 1, s); _p88bM.compose(_p88bP, _p88bQ, _p88bS); P88B.prints.setMatrixAt(n++, _p88bM); }
  P88B.prints.count = n; P88B.prints.instanceMatrix.needsUpdate = true;
}

/* ---------- 24 DUST THAT MOVES */
function p88bDust(d) {
  if (typeof GA === 'undefined' || !GA.dust || !GA.dust.parent) return;
  const a = GA.dust.geometry.attributes.position, n = a.count; if (!P88B.dustV || P88B.dustV.length !== n * 3) P88B.dustV = new Float32Array(n * 3);
  const V = P88B.dustV, o = GA.dust.position, movers = [];
  const sp = Math.hypot(P.vx || 0, P.vz || 0); if (sp > 2) movers.push([P.x, P.y + 1, P.z, sp]);
  for (const e of enemies) if (e.group && e.hp > 0) { const p = e.group.position; if (Math.abs(p.x - P.x) < 8 && Math.abs(p.z - P.z) < 8) movers.push([p.x, p.y + 1, p.z, 3]); }
  if (P88B.dustShot) { movers.push(P88B.dustShot); P88B.dustShot = null; }
  let moved = 0;
  for (let i = 0; i < n; i++) {
    const x = a.getX(i) + o.x, y = a.getY(i) + o.y, z = a.getZ(i) + o.z;
    for (const m of movers) { const dx = x - m[0], dy = y - m[1], dz = z - m[2], L = Math.hypot(dx, dy, dz); if (L < 1.1 && L > 0.01) { const f = (1.1 - L) * m[3] * 0.35; V[i * 3] += dx / L * f * d * 6; V[i * 3 + 1] += (dy / L * 0.5 + 0.3) * f * d * 6; V[i * 3 + 2] += dz / L * f * d * 6; moved++; } }
    const vx = V[i * 3], vy = V[i * 3 + 1], vz = V[i * 3 + 2]; if (vx || vy || vz) { a.setXYZ(i, a.getX(i) + vx * d, a.getY(i) + vy * d, a.getZ(i) + vz * d); const dm = Math.max(0, 1 - d * 2.5); V[i * 3] *= dm; V[i * 3 + 1] *= dm; V[i * 3 + 2] *= dm; if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 0.002) V[i * 3] = V[i * 3 + 1] = V[i * 3 + 2] = 0; }
  }
  if (moved) { a.needsUpdate = true; P88B.n.dust++; }
}
{ const _sh = shoot; shoot = function () { const r = _sh.apply(this, arguments); try { if (typeof GA !== 'undefined' && GA.dust && GA.dust.parent) { camera.getWorldDirection(_p88bF); const c = camera.position; P88B.dustShot = [c.x + _p88bF.x * 1.4, c.y + _p88bF.y * 1.4, c.z + _p88bF.z * 1.4, 6]; } } catch (e) {} return r; }; }

/* ---------- 25 NIGHT INSECTS */
function p88bMothsBuild() {
  if (P88B.moths) { scene.remove(P88B.moths); P88B.moths.geometry.dispose(); P88B.moths = null; } P88B.mothL = [];
  if (G.noRender) return;
  const pos = new Float32Array(48 * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  P88B.moths = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf6e6c0, size: 0.035, transparent: true, opacity: 0.9, depthWrite: false })); P88B.moths.frustumCulled = false; P88B.moths.visible = false; scene.add(P88B.moths);
}
function p88bMoths(d) {
  const m = P88B.moths, night = typeof GL !== 'undefined' && GL.night > 0.5; if (!m) return;
  if (!night || G.state !== 'playing' || !GL.lamps || !GL.lamps.length) { m.visible = false; return; }
  if ((P88B.mothPick = (P88B.mothPick || 0) - d) <= 0) { P88B.mothPick = 1; P88B.mothL = GL.lamps.filter(L => !L.broken && L.y !== undefined).map(L => ({ L, d: Math.hypot(L.x - P.x, L.z - P.z) })).filter(o => o.d < 28).sort((a, b) => a.d - b.d).slice(0, 6).map(o => o.L); }
  const a = m.geometry.attributes.position; let i = 0;
  for (const L of P88B.mothL) for (let k = 0; k < 8; k++) { const ph = k * 0.79 + (L.x * 3.1 + L.z) % 6, t = NOW * (1.6 + (k % 3) * 0.5) + ph, r = 0.25 + 0.2 * Math.sin(t * 1.7 + k);
      a.setXYZ(i++, L.x + Math.cos(t) * r, L.y - 0.15 + Math.sin(t * 2.3 + k) * 0.18, L.z + Math.sin(t * 1.1) * r); }
  for (; i < 48; i++) a.setXYZ(i, 0, -999, 0);
  a.needsUpdate = true; m.visible = P88B.mothL.length > 0; if (m.visible) P88B.n.moth++;
  // crickets outdoors
  if (GL.indoor < 0.4 && (P88B.crT -= d) <= 0) { P88B.crT = rnd(1.4, 4); P88B.n.cricket++; try { const f = rnd(4200, 5200), n = 3 + (Math.random() * 3 | 0), pan = rnd(-0.9, 0.9); for (let j = 0; j < n; j++) tone(f, 0.035, 0.008, 'sine', f * 0.98, { delay: j * 0.07, pan, vol: 1 }); } catch (e) {} }
}

/* ---------- 27 BODY FALLS */
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const r = _d.apply(this, arguments);
    try { if (r === true && e && e.group && !e.zombie && !e.dog && M) { const p = e.group.position; if (Math.hypot(p.x - P.x, p.z - P.z) < 45) {
        let s = ''; try { s = gfSurf(p.x, p.z, p.y); } catch (er) {} const o = at(p.x, p.z, 14), dl = (o.delay || 0) + 0.55 + Math.random() * 0.15;
        burst(0.16, s === 'metal' ? 1500 : s === 'wood' ? 600 : 380, 0.2, 'lowpass', Object.assign({}, o, { delay: dl }));
        tone(s === 'metal' ? 160 : 95, 0.12, 0.08, 'sine', 50, Object.assign({}, o, { delay: dl }));
        if (s === 'metal') tone(900, 0.2, 0.03, 'triangle', 700, Object.assign({}, o, { delay: dl + 0.02 }));
        tone(2600 + Math.random() * 800, 0.05, 0.03, 'square', 1800, Object.assign({}, o, { delay: dl + 0.18 })); burst(0.06, 3600, 0.05, 'bandpass', Object.assign({}, o, { delay: dl + 0.2 }));
        P88B.n.fall++; } } } catch (er) {}
    return r; }; }

/* ---------- 28 CLOTH + GEAR */
function p88bCloth(d) {
  if (G.state !== 'playing') { P88B.yaw0 = null; P88B.eye0 = null; return; }
  if (P88B.yaw0 !== null && d > 0) { let dy = P.yaw - P88B.yaw0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const rate = Math.abs(dy) / d;
    if (rate > 5.5 && (P88B.swT -= d) <= 0) { P88B.swT = 0.35; P88B.n.swish++; try { burst(0.14, 1800 + Math.min(1600, rate * 120), 0.03 * clamp(rate / 9, 0.4, 1.2), 'bandpass'); } catch (e) {} }
    else P88B.swT -= d; }
  P88B.yaw0 = P.yaw;
  const eye = P.eye || 1.6; if (P88B.eye0 !== null && Math.abs(eye - P88B.eye0) > 0.18) { P88B.n.swish++; try { burst(0.18, 1200, 0.04, 'bandpass'); burst(0.06, 2600, 0.025, 'bandpass', { delay: 0.1 }); if (eye < 0.9) tone(160, 0.08, 0.04, 'sine', 90, { delay: 0.12 }); } catch (e) {} P88B.eye0 = eye; }
  else if (P88B.eye0 === null) P88B.eye0 = eye;
}

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      if (M) { p88bStampTick(); p88bLife(); p88bCloth(d); p88bTopple(d); }
      if (M && !G.noRender) { p88bRadHud(d); p88bHover(); p88bPrints(); p88bDust(d); p88bMoths(d); }
    } catch (e) { if (!P88B.err) { P88B.err = 1; reportError(e); } }
    return r; }; }
{ const _s = startMatch; startMatch = function () {
    try { P88B.myK = 0; P88B.deathRow = 0; P88B.alive0 = true; P88B.fire = []; P88B.wet.clear(); for (const q of P88B.pr) q.y = -999; if (typeof MPL !== 'undefined' && MPL.react) for (const rr of MPL.react) if (rr.p88fall) { rr.p88fall = 0; if (rr.o) rr.o.rotation.x = rr.o.rotation.z = 0; } } catch (e) {}
    return _s.apply(this, arguments); }; }
{ const _l = leaveGame; leaveGame = function () {
    try { clearInterval(P88B.stI); const st = $('p88St'); if (st) st.classList.remove('on', 'out'); const n = $('p88Nm'); if (n) { n.className = ''; n._k = ''; } const rd = $('p88Rad'); if (rd) { rd.classList.remove('on'); rd._on = false; } P88B.radT = 0; if (P88B.moths) P88B.moths.visible = false; } catch (e) {}
    return _l.apply(this, arguments); }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p6Dir .p6a.p88up i::after,#p6Dir .p6a.p88dn i::after{content:'';position:absolute;left:50%;width:12px;height:12px;margin-left:-6px;border:solid #ff3a2a;border-width:3px 3px 0 0;filter:drop-shadow(0 0 4px rgba(255,40,30,.8))}
#p6Dir .p6a.p88up i::after{top:-16px;transform:rotate(-45deg)}#p6Dir .p6a.p88dn i::after{bottom:-16px;transform:rotate(135deg)}
#p88Rad{position:fixed;left:94px;top:180px;transform:translateX(-50%);z-index:31;pointer-events:none;font:700 10px var(--fh,sans-serif);letter-spacing:.16em;color:#ff7a5a;background:rgba(40,8,6,.6);border:1px solid rgba(255,90,60,.55);padding:2px 7px;border-radius:3px;opacity:0;transition:opacity .25s}
#p88Rad.on{opacity:1;animation:p88blink 1.1s steps(2) infinite}@keyframes p88blink{50%{opacity:.45}}
#p88St{position:fixed;left:3.2%;bottom:20%;z-index:32;pointer-events:none;font-family:var(--fh,monospace);opacity:0;transition:opacity .9s}
#p88St.on{opacity:1}#p88St.out{opacity:0}
#p88St div{color:#e8f2ea;text-shadow:0 1px 3px #000;letter-spacing:.2em;min-height:1.2em;border-left:2px solid #7dff9a;padding-left:9px}
#p88St .l0{font-size:20px;font-weight:700}#p88St .l1,#p88St .l2{font-size:12px;color:#9fd8ac}
#p88Nm{position:fixed;left:50%;top:calc(50% + 26px);transform:translateX(-50%);z-index:30;pointer-events:none;font:700 11px var(--fh,sans-serif);letter-spacing:.14em;color:#ff5a48;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .12s}
#p88Nm.on{opacity:.95}#p88Nm.fr{color:#6ab8ff}
body.fx179kc #p88Nm,body.fx179kc #p88Rad,body.hcore #p88Rad,body.hcore #p88Nm{display:none}`;
  document.head.appendChild(st);
})();
window.P88B_GET = () => P88B;
