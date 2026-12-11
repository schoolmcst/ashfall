/* ================================================================== 1.2.186 (owner: "think of more small details that big games have" -> "do all").
   Part A: gun feel + HUD.
   1 GEAR RATTLE: running makes your kit jingle (heavier guns rattle louder); bots close by hear it.
   2 LAST ROUNDS GLOW: the last 5 rounds of a mag are bright tracers (not suppressed guns).
   3 PARTIAL RELOAD: a reload cut off after the new mag is seated (62%) still counts: MAG IN.
   4 GRENADE RING: the landing ring shows at the end of the arc while you hold a grenade.
   5 PRONE DUST: shooting while prone kicks dust off the ground in front of you.
   6 HELMET POP: a headshot kill knocks the helmet off with sparks; it bounces and rolls.
   19 KILL TAGS: WALLBANG, NO-SCOPE, THROUGH SMOKE, MID-AIR, COLLATERAL and LONGSHOT with the distance in the feed and popup.
   20 FALLEN MATES: a skull on the minimap where a team-mate died, for 5 s.
   21 HIT MARKER KINDS: breakable cover (brown square), vehicles (grey), armour plates (blue).
   22 LENS DIRT: a blast near you leaves dirt specks on the screen that fade.
   23 SUPPRESSION: near misses darken and blur the screen edges.
   24 HOLD RINGS: every hold action (plant, defuse, revive, pick up...) shows a ring round the crosshair.
   window.P86_GET. */
const P86 = { rattleT: 0, rl: { was: false, w: null, prog: 0, fin: false }, inShoot: false, helmets: [], hm: null, skulls: [], sup: 0, dirt: 0, dirtCv: null,
  shotKills: { n: -1, k: 0 }, tracers: [], hold: 0 };
if (S.p186Ring === undefined) S.p186Ring = true;
if (S.p186Sup === undefined) S.p186Sup = true;
try {
  SCHEMA.GAMEPLAY.push({ k: 'p186Ring', t: 'toggle', name: 'GRENADE LANDING RING', hint: 'Shows where a held grenade will land' });
  SCHEMA.GAMEPLAY.push({ k: 'p186Sup', t: 'toggle', name: 'SUPPRESSION EDGES', hint: 'Near misses darken and blur the edges of the screen' });
} catch (e) {}
function p86Mat(c, op) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op === undefined ? 1 : op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); }
function p86El(id, html) { let d = $(id); if (!d) { d = document.createElement('div'); d.id = id; if (html) d.innerHTML = html; document.body.appendChild(d); } return d; }

/* ---------- 1 GEAR RATTLE */
function p86Rattle(dt) {
  if (G.state !== 'playing' || !P.onGround || P.prone) { P86.rattleT = 0; return; }
  const sp = Math.hypot(P.vx || 0, P.vz || 0); if (sp < 2.2) { P86.rattleT = Math.min(P86.rattleT, 0.15); return; }
  P86.rattleT -= dt; if (P86.rattleT > 0) return;
  const run = sp > 5.2; P86.rattleT = run ? 0.3 : 0.48;
  const cls = G.equipped || {}, d = ARM[cls.p] || {}, heavy = d.cat === 'lmg' || d.cat === 'la' ? 1.6 : d.cat === 'sr' || d.cat === 'sg' ? 1.25 : d.cat === 'smg' || d.cat === 'pi' ? 0.75 : 1;
  try { burst(0.07, 3400 + Math.random() * 900, 0.022 * heavy * (run ? 1.3 : 0.8), 'bandpass'); if (Math.random() < 0.5) tone(2200 + Math.random() * 900, 0.03, 0.008 * heavy, 'triangle', 0, { delay: 0.04 }); } catch (e) {}
  if (run && typeof botsHear === 'function' && inMatch() && !perkQuiet()) try { botsHear(P.x, P.z, M.myTeam, 5 + heavy * 1.5, 'P'); } catch (e) {}
}
function perkQuiet() { try { return perk('dead') || perk('ninja') || perk('quiet'); } catch (e) { return false; } }

/* ---------- 2 LAST ROUNDS GLOW */
const _p86r = new THREE.Raycaster(), _p86a = new THREE.Vector3(), _p86b = new THREE.Vector3(), _p86d = new THREE.Vector3();
function p86Tracer(a, b) {
  if (!P86.tracers.length) for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), p86Mat(0xff6a28, 0.95)); m.geometry.rotateX(Math.PI / 2); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    P86.tracers.push({ m, t: 0 });
  }
  const q = P86.tracers.find(t => t.t <= 0) || P86.tracers[0];
  if (q.m.parent !== scene) scene.add(q.m);
  const len = a.distanceTo(b); if (len < 1) return;
  q.t = 0.11; q.m.visible = true; q.m.position.copy(a).add(b).multiplyScalar(0.5); q.m.scale.set(0.022, 0.022, len); q.m.lookAt(b);
}
function p86TracerTick(dt) { for (const q of P86.tracers) if (q.t > 0) { q.t -= dt; q.m.material.opacity = Math.max(0, q.t / 0.11) * 0.95; if (q.t <= 0) q.m.visible = false; } }

/* ---------- 3 PARTIAL RELOAD */
{ const _f = finishReload; finishReload = function () { P86.rl.fin = true; return _f.apply(this, arguments); }; }
function p86ReloadTick() {
  const R = P86.rl;
  if (G.reloading) {
    if (!R.was) { R.was = true; R.fin = false; R.w = WEAPONS[G.cur]; }
    R.prog = G.reloadDur > 0 ? 1 - G.reloadT / G.reloadDur : 0; return;
  }
  if (R.was) {
    R.was = false;
    const w = R.w; R.w = null;
    if (!R.fin && w && R.prog >= 0.62 && G.state === 'playing' && WEAPONS.includes(w) && w.ammo < w.magSize && w.reserve > 0 && !(w.pellets > 1 && w.def && w.def.cat === 'sg')) {
      const take = Math.min(w.magSize - w.ammo, w.reserve); w.ammo += take; w.reserve -= take;
      P86.rlMsg = 1.1; try { tone(420, 0.05, 0.05, 'square'); tone(260, 0.06, 0.04, 'square', 0, { delay: 0.05 }); } catch (e) {}
      try { const rc = $('p9Rc'); if (rc) { rc.textContent = 'MAG IN'; rc.classList.add('p86in'); setTimeout(() => { rc.textContent = 'RELOAD CANCELLED'; rc.classList.remove('p86in'); }, 1000); } } catch (e) {}
    }
  }
}

/* ---------- 4 GRENADE RING */
{ const _f = nadeAimShow; nadeAimShow = function (on) { const r = _f.apply(this, arguments); try { if (nadeRing && S.p186Ring && on) { nadeRing.visible = true; nadeRing.material.opacity = 0.7; } } catch (e) {} return r; }; }

/* ---------- 6 HELMET POP */
function p86Helmet(e, dir) {
  if (!e || !e.rig || !e.rig.head || e.zombie || e.dog || e.nest || G.noRender) return;
  if (!P86.hm) {
    const g = new THREE.SphereGeometry(0.15, 14, 8, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.82, 1.08);
    const rim = new THREE.TorusGeometry(0.15, 0.012, 6, 18); rim.rotateX(Math.PI / 2);
    P86.hm = { g, rim, m: new THREE.MeshStandardMaterial({ color: 0x3d4630, roughness: 0.75, metalness: 0.1 }) };
  }
  let h = P86.helmets.find(q => q.t <= 0);
  if (!h) { if (P86.helmets.length >= 6) h = P86.helmets[0]; else { const grp = new THREE.Group(); const a = new THREE.Mesh(P86.hm.g, P86.hm.m), b = new THREE.Mesh(P86.hm.rim, P86.hm.m); a.castShadow = true; grp.add(a, b); h = { o: grp, t: 0 }; P86.helmets.push(h); } }
  e.rig.head.getWorldPosition(_p86a);
  h.o.position.copy(_p86a); h.o.position.y += 0.1; h.o.rotation.set(0, Math.random() * TAU, 0); if (h.o.parent !== scene) scene.add(h.o); h.o.visible = true;
  const dx = dir ? dir.x : 0, dz = dir ? dir.z : 0;
  h.vx = dx * 3.2 + (Math.random() - 0.5) * 1.5; h.vz = dz * 3.2 + (Math.random() - 0.5) * 1.5; h.vy = 2.6 + Math.random() * 1.2; h.sx = (Math.random() - 0.5) * 14; h.sz = (Math.random() - 0.5) * 14; h.t = 6; h.rest = false;
  try { chunks('spark', h.o.position, 8, 3.2, 0.3); tone(2400, 0.08, 0.05, 'triangle', 1500, at(_p86a.x, _p86a.z, 12)); } catch (er) {}
  try { const hb = e.rig.head.children.find(c => c.userData && c.userData.helmet); if (hb) hb.visible = false; } catch (er) {}
}
function p86HelmetTick(dt) {
  for (const h of P86.helmets) {
    if (h.t <= 0) continue; h.t -= dt; if (h.t <= 0) { h.o.visible = false; scene.remove(h.o); continue; }
    if (h.rest) continue;
    h.vy -= 14 * dt; h.o.position.x += h.vx * dt; h.o.position.y += h.vy * dt; h.o.position.z += h.vz * dt; h.o.rotation.x += h.sx * dt; h.o.rotation.z += h.sz * dt;
    let gy = 0; try { gy = groundAt(h.o.position.x, h.o.position.z, h.o.position.y + 0.3); } catch (e) {}
    if (h.o.position.y < gy + 0.04 && h.vy < 0) {
      h.o.position.y = gy + 0.04; if (Math.abs(h.vy) > 1.4) { try { tone(900 + Math.random() * 300, 0.05, 0.03 * Math.min(1, Math.abs(h.vy) / 4), 'triangle', 0, at(h.o.position.x, h.o.position.z, 10)); } catch (e) {} }
      h.vy = -h.vy * 0.32; h.vx *= 0.6; h.vz *= 0.6; h.sx *= 0.5; h.sz *= 0.5;
      if (Math.abs(h.vy) < 0.5) { h.rest = true; h.o.rotation.x = Math.PI * (Math.random() < 0.5 ? 0 : 1) + 0.25; h.o.rotation.z = 0.2; h.o.position.y = gy + (h.o.rotation.x > 1 ? 0.13 : 0.02); }
    }
  }
}

/* ---------- 19 KILL TAGS + 21 hit marker kinds (shoot wrapper) */
{ const _s = shoot; shoot = function (moving) {
    const w = WEAPONS[G.cur], a0 = w ? w.ammo : 0;
    P86.inShoot = true; P86.hk = ''; P86.shotId = G.shots + 1;
    let r; try { r = _s.apply(this, arguments); } finally { P86.inShoot = false; }
    try {
      if (w && w.ammo < a0 && !w.proj && !w.ww) {
        if (w.ammo < 5 && !w.stealth && !G.noRender) {   // 2 LAST ROUNDS GLOW
          camera.updateMatrixWorld(); _p86d.set(0, 0, -1).applyQuaternion(camera.quaternion);
          _p86a.set(viewmodel.position.x + 0.01, viewmodel.position.y + 0.012, viewmodel.position.z - w.len * 0.96).applyQuaternion(camera.quaternion).add(camera.position);
          _p86r.set(camera.position, _p86d); _p86r.far = 120; const h = _p86r.intersectObjects(wallMeshes, false)[0];
          _p86b.copy(camera.position).addScaledVector(_p86d, h ? h.distance : 90); p86Tracer(_p86a, _p86b);
        }
        if (P.prone && !G.noRender) { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let gy = 0; try { gy = groundAt(P.x + fx * 0.9, P.z + fz * 0.9, P.y + 0.5); } catch (e) {}   // 5 PRONE DUST
          for (let i = 0; i < 2; i++) puff(P.x + fx * (0.8 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.4, gy + 0.05, P.z + fz * (0.8 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.4, { color: 0xa89a80, size: 0.25, grow: 1.1, life: 0.9, vy: 0.3, vx: fx * 0.8, vz: fz * 0.8, op: 0.35, minor: 1 }); }
      }
      if (P86.hk) p86HitKind(P86.hk);
    } catch (e) {}
    return r;
  }; }
{ const _b = brkHit; brkHit = function (id, dmg) { if (P86.inShoot) { const o = BRK.list[id]; if (o && !o.broken) P86.hk = P86.hk || 'brk'; } return _b.apply(this, arguments); }; }
try { { const _v = vhDamage; vhDamage = function (v, dmg, remote) { if (P86.inShoot && !remote) P86.hk = 'veh'; return _v.apply(this, arguments); }; } } catch (e) {}
function p86HitKind(k) {
  if (!S.hitMarkers) return;
  const d = p86El('p86Hm', '<i></i><i></i><i></i><i></i>'); d.className = 'k-' + k; d.style.opacity = 1; d.style.transform = 'translate(-50%,-50%) scale(1.25)';
  clearTimeout(d._t); clearTimeout(d._s); d._s = setTimeout(() => { d.style.transform = 'translate(-50%,-50%) scale(1)'; }, 50); d._t = setTimeout(() => { d.style.opacity = 0; }, 180);
  try { if (k === 'brk') burst(0.06, 900, 0.07, 'bandpass'); else if (k === 'veh') tone(1300, 0.05, 0.05, 'square', 900); else tone(2200, 0.06, 0.05, 'triangle', 1700); } catch (e) {}
}
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const armB = M && M.br && e && e.armor > 0, wasSrc = G.killSrc, fr = e && e.entry && M && M.def && M.def.teams && e.team === M.myTeam;
    const r = _d.apply(this, arguments);
    try {
      if (P86.inShoot && armB && (by === undefined || by === 'player')) P86.hk = P86.hk || 'arm';
      if (r === true) {
        if (head && (by === undefined || by === 'player') && !boom) p86Helmet(e, dir);
        if (head && by && by !== 'player' && by !== 'world' && !boom && Math.random() < 0.6) p86Helmet(e, dir);
        if (fr && inMatch()) P86.skulls.push({ x: e.group.position.x, z: e.group.position.z, t: G.time });   // 20
      }
    } catch (er) {}
    return r;
  }; }
{ const _k = onKill; onKill = function (e, head, boom, bonusOnly) {
    let extra = [];
    try {
      if (!bonusOnly && e && e.group && M && M.mode !== 'zomb') {
        const w = WEAPONS[G.cur], cat = w && w.def ? w.def.cat : '', d = Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z);
        if (G.killSrc === 'wall') extra.push('WALLBANG');
        if (!boom && (cat === 'sr' || cat === 'mr') && (G.ads || 0) < 0.3 && G.killSrc !== 'wall') extra.push('NO-SCOPE');
        if (!boom && typeof smokeBlocks === 'function') { const a = { x: P.x, y: P.y + (P.eye || 1.6), z: P.z }, b = { x: e.group.position.x, y: e.group.position.y + 1.3, z: e.group.position.z }; if (smokeBlocks(a, b)) extra.push('THROUGH SMOKE'); }
        if (!boom && !P.onGround && !(M.br && M.br.phase < 0)) extra.push('MID-AIR');
        if (!boom && P86.inShoot) { if (P86.shotKills.n === P86.shotId) { P86.shotKills.k++; extra.push('COLLATERAL'); } else P86.shotKills = { n: P86.shotId, k: 1 }; }
        if (d > 30 && !boom) extra.push('LONGSHOT ' + Math.round(d) + ' M');
        if (extra.includes('NO-SCOPE') || extra.includes('COLLATERAL') || extra.includes('MID-AIR') || extra.includes('THROUGH SMOKE')) G.score += 25;
      }
    } catch (er) { extra = []; }
    const r = _k.apply(this, arguments);
    try { if (extra.length) p86AddTags(extra); } catch (er) {}
    return r;
  }; }
function p86AddTags(tags) {
  const mix = txt => { const old = String(txt || '').split(' · ').map(x => x.trim()).filter(x => x && x !== 'LONGSHOT'); return [...old, ...tags.filter(t => !old.includes(t))].join(' · '); };
  const f = feedEl.firstChild; if (f) { let s = f.querySelector('.ft');
    if (s) s.textContent = mix(s.textContent); else { s = document.createElement('span'); s.className = 'ft'; s.textContent = mix(''); f.appendChild(document.createTextNode(' ')); f.appendChild(s); }
    s.classList.add('p86t'); }
  const p = popEl.firstChild; if (p) { let sm = p.querySelector('small'); if (!sm) { sm = document.createElement('small'); p.appendChild(sm); } sm.textContent = mix(sm.textContent); }
  P86.lastTags = tags.slice();
}

/* ---------- 20 FALLEN MATES on the minimap */
{ const _r = drawRadar; drawRadar = function () {
    const r = _r.apply(this, arguments);
    try {
      P86.skulls = P86.skulls.filter(s => G.time - s.t < 5); if (!P86.skulls.length || typeof rctx === 'undefined' || !rctx) return r;
      const W = 140, R = 62, sc = R / 45, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
      for (const s of P86.skulls) {
        const dx = s.x - P.x, dz = s.z - P.z; let px = (dx * cs - dz * sn) * sc, py = (dx * sn + dz * cs) * sc; const L = Math.hypot(px, py); if (L > R - 5) { px *= (R - 5) / L; py *= (R - 5) / L; }
        const x = W / 2 + px, y = W / 2 + py, a = 1 - Math.max(0, (G.time - s.t - 4) / 1);
        rctx.save(); rctx.globalAlpha = a; rctx.fillStyle = '#e8eef0'; rctx.strokeStyle = 'rgba(0,0,0,.7)'; rctx.lineWidth = 1.5;
        rctx.beginPath(); rctx.arc(x, y - 1, 4.2, 0, TAU); rctx.fill(); rctx.stroke(); rctx.fillRect(x - 2.6, y + 1.5, 5.2, 3);
        rctx.fillStyle = '#111'; rctx.fillRect(x - 2.4, y - 2, 1.7, 1.7); rctx.fillRect(x + 0.7, y - 2, 1.7, 1.7); rctx.restore();
      }
    } catch (e) {}
    return r;
  }; }

/* ---------- 22 LENS DIRT */
function p86Dirt(k) {
  if (G.noRender) { P86.dirt = Math.max(P86.dirt, k); return; }
  const cv = p86El('p86Dirt'); if (!P86.dirtCv) { const c = document.createElement('canvas'); c.width = 480; c.height = 270; cv.appendChild(c); P86.dirtCv = c; }
  const c = P86.dirtCv, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  const n = 40 + k * 70;
  for (let i = 0; i < n; i++) {
    let px = Math.random() * c.width, py = Math.random() * c.height; const edge = Math.random() < 0.7; if (edge) { if (Math.random() < 0.5) px = Math.random() < 0.5 ? Math.random() * 90 : c.width - Math.random() * 90; else py = Math.random() < 0.5 ? Math.random() * 50 : c.height - Math.random() * 50; }
    const r = Math.random() < 0.12 ? 3 + Math.random() * 5 : 0.6 + Math.random() * 1.8;
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${40 + Math.random() * 30 | 0},${32 + Math.random() * 20 | 0},24,${0.55 + Math.random() * 0.35})`); g.addColorStop(1, 'rgba(30,25,20,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
  }
  P86.dirt = Math.max(P86.dirt, k);
}
{ const _x = explode; explode = function (p, src, R, dmgK, by) {
    const r = _x.apply(this, arguments);
    try { if (p && inMatch() && G.state === 'playing') { const d = Math.hypot(p.x - P.x, p.z - P.z, (p.y || 0) - P.y); if (d < 10) p86Dirt(clamp(1.15 - d / 10, 0.2, 1)); } } catch (e) {}
    return r;
  }; }

/* ---------- 23 SUPPRESSION */
try { { const _n = nmMiss; nmMiss = function (from, to, dist) { const r = _n.apply(this, arguments);
    try { if (inMatch() && G.state === 'playing' && from && to) { const hx = P.x - from.x, hy = P.y + (P.eye || 1.6) - from.y, hz = P.z - from.z, dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, L = Math.hypot(dx, dy, dz) || 1;
      const t = clamp((hx * dx + hy * dy + hz * dz) / L, 0, L + 6), mx = hx - dx / L * t, my = hy - dy / L * t, mz = hz - dz / L * t, miss = Math.hypot(mx, my, mz);
      if (miss < 2.4) P86.sup = Math.min(1, P86.sup + (miss < 0.9 ? 0.3 : 0.16)); } } catch (e) {} return r; }; } } catch (e) {}

/* ---------- 24 HOLD RINGS */
function p86HoldProg() {
  try {
    const b = $('ihold'); if (b && !b.classList.contains('hide')) { const w = parseFloat(b.lastChild.firstChild.style.width) || 0; return w / 100; }
    const t = (G.interactTxt || '') + ' ' + ((typeof msgEl !== 'undefined' && msgEl && msgEl.textContent) || ''); const m = /(\d{1,3})%/.exec(t); if (m && /HOLD|REVIV|PICK|DEFUS|PLANT/i.test(t)) return +m[1] / 100;
  } catch (e) {}
  return P86.grabK || 0;
}
function p86HoldTick() {
  const p = G.state === 'playing' ? p86HoldProg() : 0, d = p86El('p86Hold', '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" class="bg"/><circle cx="32" cy="32" r="26" class="fg"/></svg>');
  const on = p > 0.005 && p < 1; if (d._on !== on) { d._on = on; d.classList.toggle('on', on); }
  if (on) { const c = d.querySelector('.fg'); c.style.strokeDashoffset = (163.4 * (1 - p)).toFixed(1); }
  P86.hold = p;
}

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      p86ReloadTick(); p86HelmetTick(d); p86TracerTick(d);
      if (M && inMatch()) p86Rattle(d);
      P86.sup = Math.max(0, P86.sup - d * 0.55); P86.dirt = Math.max(0, P86.dirt - d * 0.24);
      if (!G.noRender) {
        const s = $('p86Sup') || p86El('p86Sup'), sv = S.p186Sup && G.state === 'playing' ? P86.sup : 0; if (Math.abs((s._v || 0) - sv) > 0.01) { s._v = sv; s.style.opacity = sv.toFixed(2); }
        if (P86.dirtCv) { const dv = G.state === 'playing' || G.state === 'respawning' ? Math.min(1, P86.dirt * 1.3) : 0; const de = $('p86Dirt'); if (Math.abs((de._v || 0) - dv) > 0.01) { de._v = dv; de.style.opacity = dv.toFixed(2); } }
        p86HoldTick();
      }
    } catch (e) { if (!P86.err) { P86.err = 1; reportError(e); } }
    return r;
  }; }
{ const _l = leaveGame; leaveGame = function () {
    try { for (const h of P86.helmets) { h.t = 0; scene.remove(h.o); } for (const q of P86.tracers) { q.t = 0; q.m.visible = false; } P86.skulls.length = 0; P86.sup = 0; P86.dirt = 0; P86.rl.was = false; P86.rl.w = null;
      for (const id of ['p86Sup', 'p86Dirt']) { const e = $(id); if (e) { e.style.opacity = 0; e._v = 0; } } } catch (e) {}
    return _l.apply(this, arguments);
  }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p86Hm{position:fixed;left:50%;top:50%;width:30px;height:30px;transform:translate(-50%,-50%);pointer-events:none;z-index:41;opacity:0;transition:opacity .12s,transform .06s}
#p86Hm i{position:absolute;width:10px;height:10px;border:2px solid #c8935a}
#p86Hm i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}#p86Hm i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}
#p86Hm i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}#p86Hm i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}
#p86Hm.k-veh i{border-color:#c9d0d6}#p86Hm.k-arm i{border-color:#4fb4ff;box-shadow:0 0 6px #4fb4ff}
#p86Sup{position:fixed;inset:0;pointer-events:none;z-index:39;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 48%,rgba(8,8,8,.55) 82%,rgba(0,0,0,.85) 100%);backdrop-filter:blur(2.2px);-webkit-mask:radial-gradient(ellipse at center,transparent 45%,#000 80%);mask:radial-gradient(ellipse at center,transparent 45%,#000 80%)}
#p86Dirt{position:fixed;inset:0;pointer-events:none;z-index:38;opacity:0}#p86Dirt canvas{width:100%;height:100%;filter:blur(.6px)}
#p86Hold{position:fixed;left:50%;top:50%;width:62px;height:62px;transform:translate(-50%,-50%) scale(.85);pointer-events:none;z-index:40;opacity:0;transition:opacity .15s,transform .15s}
#p86Hold.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#p86Hold svg{width:100%;height:100%;transform:rotate(-90deg)}#p86Hold circle{fill:none;stroke-width:3.5}
#p86Hold .bg{stroke:rgba(255,255,255,.18)}#p86Hold .fg{stroke:#7dff9a;stroke-dasharray:163.4;stroke-dashoffset:163.4;stroke-linecap:round;filter:drop-shadow(0 0 3px rgba(125,255,154,.7))}
.p86t{color:#ffd36a}#p9Rc.p86in{color:#7dff9a!important}`;
  document.head.appendChild(st);
})();
window.P86_GET = () => P86;
