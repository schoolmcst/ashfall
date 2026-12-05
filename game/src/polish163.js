/* ================================================================== polish163: match feel (1.2.162, items 1-7 of the owner's "20 more")
   1 HIT SOUNDS BY BODY PART: a gbZoneMul wrapper keeps the best zone a shot hit (head > upper > lower > limb) and whether
     the target wore armour; sfx.hit plays a tink (head), a thump (body), a dull knock (arm/leg) or a crunch (armour).
   2 LOW AMMO: the ammo block pulses orange at 25% of the mag or less; the last 3 rounds click (rising pitch).
   3 RELOAD BAR under the crosshair while reloading; RELOAD CANCELLED when a reload is cut off (swap, sprint, melee...).
   4 SMART CROSSHAIR: red over an enemy, blue over a teammate (angle test + one ray against the walls), and it tightens
     when you stand still and have not shot for a moment (the first shot is the accurate one).
   5 FOOTSTEP MARKERS (setting S.stepMarks, off by default): enemies running within 14 m outside your view show as small
     red arcs round the crosshair, pointing where they are.
   6 KILLCAM: slow motion on the final moment and a red frame round the killer.
   7 RESPAWN SCREEN: a countdown ring, your class and "1-5 SWITCH CLASS" while you are dead in respawn modes.
   window.P9_GET for tests. */
const P9 = { zone: '', arm: false, rlWas: false, rlDone: false, cancelT: 0, chF: 0, chOn: '', steps: [], stepT: 0, lastPos: new Map(), kf: null, rs: null, lowCls: false };
if (S.stepMarks === undefined) S.stepMarks = false;
try { DEFAULTS.stepMarks = false; } catch (e) {}
try { const L = SCHEMA.GAMEPLAY; const i = L.findIndex(it => it.k === 'hitMarkers'); L.splice(i >= 0 ? i + 1 : L.length, 0, { t: 'toggle', k: 'stepMarks', name: 'FOOTSTEP MARKERS', hint: 'Enemies running close by that you cannot see show as red marks round the crosshair (for players who cannot hear footsteps well)' }); } catch (e) {}

(() => { const s = document.createElement('style'); s.textContent = `
#p9Rl{position:fixed;left:50%;top:calc(50% + 34px);width:96px;margin-left:-48px;height:4px;background:rgba(0,0,0,.45);border-radius:2px;z-index:6;pointer-events:none;display:none;box-shadow:0 0 3px #000}
#p9Rl i{display:block;height:100%;width:0;background:#e9ffe9;border-radius:2px}
#p9Rl.on{display:block}
#p9Rc{position:fixed;left:50%;top:calc(50% + 44px);transform:translateX(-50%);font:700 11px/1 'Rajdhani',sans-serif;letter-spacing:2px;color:#ff9a6a;text-shadow:0 0 3px #000;z-index:6;pointer-events:none;opacity:0;transition:opacity .2s}
#p9Rc.on{opacity:1}
body.p9low #tacAmmo,body.p9low #ammo{animation:p9low .9s ease-in-out infinite}
@keyframes p9low{0%,100%{filter:none}50%{filter:drop-shadow(0 0 6px #ff8a2a) sepia(1) saturate(4) hue-rotate(-12deg)}}
#cross.p9en i{background:#ff4a3a!important}
#cross.p9fr i{background:#5aa8ff!important}
#p9Steps{position:fixed;left:50%;top:50%;width:0;height:0;z-index:6;pointer-events:none}
#p9Steps b{position:absolute;left:-22px;top:-190px;width:44px;height:14px;border-top:4px solid #ff4a3a;border-radius:50% 50% 0 0;transform-origin:22px 190px;opacity:0;filter:drop-shadow(0 0 4px #000);transition:opacity .25s}
#p9Kf{position:fixed;border:2px solid #ff3a2a;box-shadow:0 0 12px rgba(255,40,20,.7),inset 0 0 12px rgba(255,40,20,.35);z-index:7;pointer-events:none;display:none}
#p9Kf::after{content:'KILLER';position:absolute;left:-2px;top:-18px;font:700 11px/16px 'Rajdhani',sans-serif;letter-spacing:2px;background:#ff3a2a;color:#000;padding:0 6px}
#p9Rs{position:fixed;left:50%;bottom:17vh;transform:translateX(-50%);display:none;align-items:center;gap:16px;padding:10px 20px 10px 12px;background:linear-gradient(90deg,rgba(6,14,8,.85),rgba(6,14,8,.55));border-left:3px solid #7dff9a;z-index:8;pointer-events:none;font-family:'Rajdhani',sans-serif;color:#e8ffe8}
#p9Rs.on{display:flex}
#p9Rs svg{width:58px;height:58px}
#p9Rs .t{font:700 22px/1 'Rajdhani',sans-serif}
#p9Rs .k{font-size:11px;letter-spacing:3px;opacity:.65}
#p9Rs .c{font:700 18px/1.2 'Rajdhani',sans-serif;letter-spacing:1px}
#p9Rs .h{font-size:12px;letter-spacing:2px;color:#7dff9a}
`; document.head.appendChild(s); })();
function p9El(id, html) { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); } return e; }

/* ---------- 1 hit sounds by zone */
const P9_ZR = { head: 4, neck: 4, upper: 3, lower: 2, limb: 1 };
const _p9Zone = gbZoneMul;
gbZoneMul = function (w, ud) {
  try {
    const z = ud.head ? 'head' : (GB_ZMAP[ud.zone] || 'upper');
    if (!P9.zone || P9_ZR[z] > P9_ZR[P9.zone]) P9.zone = z;
    const e = ud.enemy; if (e && ((e.armor > 0) || (e.type === 'heavy' && !e.pvp))) P9.arm = true;
  } catch (e) {}
  return _p9Zone.apply(this, arguments);
};
const _p9Hit = sfx.hit;
sfx.hit = function (head) {
  const z = head ? 'head' : P9.zone || 'upper', arm = P9.arm; P9.lastSnd = arm && !head ? 'armor' : z;
  try {
    if (arm && !head) { burst(0.06, 2400, 0.32, 'bandpass'); tone(420, 0.06, 0.08, 'square', 260); return; }
    if (z === 'head' || z === 'neck') { tone(2100, 0.05, 0.09, 'triangle'); tone(3150, 0.09, 0.05, 'sine', undefined, { delay: 0.02 }); return; }
    if (z === 'limb') { tone(640, 0.05, 0.08, 'square', 480); burst(0.03, 900, 0.12, 'lowpass'); return; }
    return _p9Hit.call(this, head);
  } catch (e) {}
};

/* ---------- 2 low ammo click + 4 first-shot */
const _p9Shoot = shoot;
shoot = function () {
  P9.zone = ''; P9.arm = false;
  const r = _p9Shoot.apply(this, arguments);
  try { const w = WEAPONS[G.cur]; if (w && w.magSize >= 6 && w.ammo > 0 && w.ammo <= 3) tone(2600 - w.ammo * 350, 0.03, 0.06, 'square'); else if (w && w.ammo === 0 && w.magSize >= 6) tone(900, 0.05, 0.06, 'square', 600); } catch (e) {}
  return r;
};

/* ---------- 3 reload bar */
const _p9Fin = finishReload;
finishReload = function () { P9.rlDone = true; return _p9Fin.apply(this, arguments); };
const _p9Start = startReload;
startReload = function () { const was = G.reloading; const r = _p9Start.apply(this, arguments); if (!was && G.reloading) P9.rlDone = false; return r; };
function p9ReloadTick(dt) {
  const bar = p9El('p9Rl', '<i></i>'), rc = p9El('p9Rc'); if (!rc.textContent) rc.textContent = 'RELOAD CANCELLED';
  const on = G.state === 'playing' && G.reloading;
  if (on) { const p = clamp(1 - G.reloadT / (G.reloadDur || 1), 0, 1); bar.firstChild.style.width = (p * 100).toFixed(1) + '%'; }
  bar.classList.toggle('on', !!on);
  if (P9.rlWas && !G.reloading && !P9.rlDone && G.state === 'playing') P9.cancelT = 0.9;
  if (G.reloading) P9.rlDone = false;
  P9.rlWas = G.reloading;
  P9.cancelT = Math.max(0, P9.cancelT - dt); rc.classList.toggle('on', P9.cancelT > 0);
}

/* ---------- 2 low ammo pulse */
function p9LowTick() {
  const w = WEAPONS[G.cur], low = G.state === 'playing' && w && w.magSize >= 4 && !G.reloading && w.ammo <= Math.ceil(w.magSize * 0.25) && !(M && M.infMe);
  if (low !== P9.lowCls) { document.body.classList.toggle('p9low', low); P9.lowCls = low; }
}

/* ---------- 4 smart crosshair */
const _p9Ray = new THREE.Raycaster(), _p9F = new THREE.Vector3(), _p9D = new THREE.Vector3(), _p9O = new THREE.Vector3();
function p9CrossTick() {
  const cr = $('cross'); if (!cr) return;
  let k = '';
  if (G.state === 'playing' && (P9.chF++ & 1) === 0) {
    camera.getWorldDirection(_p9F); _p9O.copy(camera.position); let best = null, bd = 160;
    for (const e of enemies) {
      if (e.dead || !e.group || !e.group.visible) continue;
      const p = e.group.position, hx = p.x - _p9O.x, hz = p.z - _p9O.z, d = Math.hypot(hx, hz); if (d > bd || d < 0.5) continue;
      const fl = _p9F.x * _p9F.x + _p9F.z * _p9F.z; if (fl < 1e-4) continue;
      const t = (hx * _p9F.x + hz * _p9F.z) / fl; if (t <= 0) continue;
      const px = _p9O.x + _p9F.x * t, pz = _p9O.z + _p9F.z * t, py = _p9O.y + _p9F.y * t;
      if (Math.hypot(px - p.x, pz - p.z) > 0.42 + d * 0.004 || py < p.y + 0.1 || py > p.y + 1.9) continue;
      best = e; bd = d;
    }
    if (best) { _p9D.set(best.group.position.x - _p9O.x, best.group.position.y + 1.15 - _p9O.y, best.group.position.z - _p9O.z); const d = _p9D.length(); _p9Ray.set(_p9O, _p9D.normalize()); _p9Ray.far = d - 0.4; const h = wallMeshes.length ? _p9Ray.intersectObjects(wallMeshes, false)[0] : null; if (!h) k = M && M.def && isFriend(best) ? 'p9fr' : 'p9en'; }
    if (k !== P9.chOn) { cr.classList.toggle('p9en', k === 'p9en'); cr.classList.toggle('p9fr', k === 'p9fr'); P9.chOn = k; }
  } else if (G.state !== 'playing' && P9.chOn) { cr.classList.remove('p9en', 'p9fr'); P9.chOn = ''; }
  // tighten when still and ready
  if (G.state === 'playing' && !G.adsOn && G.chGap) {
    const still = Math.hypot(P.vx || 0, P.vz || 0) < 0.4 && P.onGround && G.time - (G.lastShotTime || -9) > 0.6;
    P9.tight = lerp(P9.tight || 1, still ? 0.62 : 1, 0.15);
    if (P9.tight < 0.99) cr.style.setProperty('--g', (G.chGap * P9.tight).toFixed(1) + 'px');
  }
}

/* ---------- 5 footstep markers */
function p9StepTick(dt) {
  const box = p9El('p9Steps');
  const on = S.stepMarks && G.state === 'playing';
  const marks = [];
  if (on) {
    const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
    for (const e of enemies) {
      if (!e.group || (M && M.def && isFriend(e))) continue;
      const p = e.group.position, last = P9.lastPos.get(e); P9.lastPos.set(e, { x: p.x, z: p.z });
      if (!last || dt <= 0) continue;
      const sp = Math.hypot(p.x - last.x, p.z - last.z) / dt, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (sp < 2.6 || d > 14 || d < 0.5) continue;
      const px = dx * cs - dz * sn, py = dx * sn + dz * cs, a = Math.atan2(px, -py);
      if (Math.abs(a) < 0.85) continue;   // you can see them
      marks.push({ a, k: 1 - d / 14 });
    }
  } else if (P9.lastPos.size) P9.lastPos.clear();
  while (box.children.length < 4) box.appendChild(document.createElement('b'));
  for (let i = 0; i < 4; i++) { const b = box.children[i], m = marks[i]; if (m) { b.style.transform = `rotate(${m.a.toFixed(3)}rad)`; b.style.opacity = (0.45 + 0.55 * m.k).toFixed(2); } else if (b.style.opacity !== '0') b.style.opacity = '0'; }
  P9.steps = marks;
}

/* ---------- 6 killcam slow motion + killer frame */
const _p9Dc = updateDeathCam;
updateDeathCam = function (dt) {
  const dc = G.dc;
  if (dc && dc.kcT > 0) { const k = 1 - dc.kcT / KC_VIEW; if (k > 0.5 && k < 0.85) { dt *= 0.38; P9.slow = true; } else P9.slow = false; }
  const r = _p9Dc.call(this, dt);
  try { p9KillerFrame(); } catch (e) {}
  return r;
};
const _p9V = new THREE.Vector3();
function p9KillerFrame() {
  const f = p9El('p9Kf'), dc = G.dc, k = dc && dc.killer;
  if (!(G.state === 'deathcam' && k && k.rig && k.group)) { if (f.style.display !== 'none') f.style.display = 'none'; return; }
  k.rig.head.getWorldPosition(_p9V); _p9V.y += 0.25; _p9V.project(camera); const top = _p9V.clone();
  _p9V.set(k.group.position.x, k.group.position.y, k.group.position.z).project(camera);
  if (top.z > 1 || _p9V.z > 1) { f.style.display = 'none'; return; }
  const W = innerWidth, H = innerHeight, y0 = (1 - top.y) / 2 * H, y1 = (1 - _p9V.y) / 2 * H, cx = (top.x + 1) / 2 * W, h = Math.max(24, y1 - y0), w = h * 0.5;
  if (h > H * 0.6 || cx < 0 || cx > W) { f.style.display = 'none'; return; }
  f.style.display = 'block'; f.style.left = (cx - w / 2).toFixed(0) + 'px'; f.style.top = y0.toFixed(0) + 'px'; f.style.width = w.toFixed(0) + 'px'; f.style.height = h.toFixed(0) + 'px';
}

/* ---------- 7 respawn screen */
function p9RsMode() { return inMatch() && M.def && M.def.respawn && !M.br && !M.hh && !M.ph && M.mode !== 'camp' && M.mode !== 'range' && M.mode !== 'zomb' && !NET.spec; }
function p9ClassOk() { return !(M.mode === 'gun' || M.pp || M.oic || M.mode === 'knife' || M.mode === 'oknife'); }
function p9RespawnTick() {
  const el = p9El('p9Rs', '<svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="25" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="4"/><circle class="r" cx="29" cy="29" r="25" fill="none" stroke="#7dff9a" stroke-width="4" stroke-dasharray="157.1" stroke-dashoffset="0" transform="rotate(-90 29 29)"/><text x="29" y="35" text-anchor="middle" fill="#e8ffe8" font-size="17" font-weight="700" font-family="Rajdhani,sans-serif">0</text></svg><div><div class="k">RESPAWN</div><div class="c"></div><div class="h"></div></div>');
  const dead = (G.state === 'deathcam' || G.state === 'respawning') && p9RsMode() && !(M.online && !NET.teamSet);
  if (!dead) { if (el.classList.contains('on')) el.classList.remove('on'); P9.rsMax = 0; return; }
  const dc = G.dc; let rem = G.state === 'respawning' ? Math.max(0, G.respT) : (dc ? (dc.kcT > 0 ? dc.kcT : Math.max(0, dc.dur + 0.8 - dc.t)) + 1.2 : 1.2);
  if (!P9.rsMax || rem > P9.rsMax) P9.rsMax = rem;
  el.classList.add('on');
  el.querySelector('.r').setAttribute('stroke-dashoffset', (157.1 * (1 - rem / P9.rsMax)).toFixed(1));
  el.querySelector('text').textContent = Math.ceil(rem);
  const cOk = p9ClassOk(), c = cOk && typeof CLASSES !== 'undefined' ? CLASSES[ACTIVE_CLASS] : null;
  const ct = c ? 'CLASS: ' + String(c.name || 'CLASS ' + (ACTIVE_CLASS + 1)).toUpperCase() : 'GET READY';
  const ce = el.querySelector('.c'); if (ce.textContent !== ct) ce.textContent = ct;
  const ht = c ? (pad.on ? 'D-PAD LEFT / RIGHT · SWITCH CLASS' : 'PRESS 1-' + Math.min(5, CLASSES.length) + ' TO SWITCH CLASS') : '';
  const he = el.querySelector('.h'); if (he.textContent !== ht) he.textContent = ht;
}
function p9SetClass(i) { if (i < 0 || i >= CLASSES.length) return; ACTIVE_CLASS = i; try { saveClasses(); updateClassUI(); } catch (e) {} try { sfx.ui(); } catch (e) {} }
addEventListener('keydown', e => {
  if (!(G.state === 'deathcam' || G.state === 'respawning') || !p9RsMode() || !p9ClassOk()) return;
  const m = /^Digit([1-5])$/.exec(e.code); if (m) p9SetClass(+m[1] - 1);
}, true);
function p9PadClass() {
  if (!(G.state === 'deathcam' || G.state === 'respawning') || !p9RsMode() || !p9ClassOk() || !pad.gp) return;
  const b = pad.gp.buttons, l = b[14] && b[14].pressed, r = b[15] && b[15].pressed;
  if (l && !P9.pl) p9SetClass((ACTIVE_CLASS + CLASSES.length - 1) % CLASSES.length);
  if (r && !P9.pr) p9SetClass((ACTIVE_CLASS + 1) % CLASSES.length);
  P9.pl = l; P9.pr = r;
}

const _p9Tick = tick;
tick = function (dt) {
  const r = _p9Tick.apply(this, arguments);
  try { p9ReloadTick(dt); p9LowTick(); p9CrossTick(); p9StepTick(dt); p9RespawnTick(); p9PadClass(); if (G.state !== 'deathcam') { const f = document.getElementById('p9Kf'); if (f && f.style.display !== 'none') f.style.display = 'none'; } } catch (e) {}
  return r;
};
window.P9_GET = () => P9;
