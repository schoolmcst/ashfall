/* ================================================================== 1.2.173 GUN PLAY (items 8-15 of the owner's third 50)
   8  AKIMBO: a GRIP / LASER part for pistols - a second pistol in the other hand: double magazine, faster fire, wide
      spread, slow and loose to aim.
   9  UNDERBARREL LAUNCHER for assault rifles: 3 40 mm shells a life on N (pad: hold LB + press RB).
   10 LASER SIGHT beam you can be seen by: bots that the beam passes near turn to you (the laser part itself was there).
   11 BAYONET (muzzle, ARs / marksman / shotguns): melee reaches 3.4 m and recovers in 0.36 s.
   12 DRAGON'S BREATH shells (shotgun ammo): sets targets on fire for 2.5 s; weaker per pellet, short range.
   13 RIOT SHIELD field upgrade (picked like the others with the FIELD button): raise it with T for 25 s or until it
      breaks (600 hp): bullets from the front stop, you can't shoot, melee is a shield bash, you move a bit slower.
   14 TACTICAL SPRINT: double-tap sprint for 2.5 s of faster running (8 s to recharge).
   15 REALISM custom-match rule: no ammo count on the HUD, and guns can jam when they run hot (reload clears it). */
const P75B = { ugl: 3, uglT: 0, inShoot: false, riot: null, tac: 0, tacCd: 0, sprintDown: false, sprintTap: -9, jam: false, burns: [], laserT: 0 };
ATT.push(
  { id: 'akimbo', slot: 'underbarrel', c: ['pi'], name: 'Akimbo', desc: 'A second pistol in your other hand. Double the magazine and faster fire, but a wide spread and you can barely aim.', mods: { mag: 1, rate: 0.35, spread: 0.45, adsSpread: 0.9, ads: 0.3, reload: 0.4 } },
  { id: 'ugl', slot: 'underbarrel', c: ['ar'], name: 'Underbarrel Launcher', desc: 'A 40 mm launcher under the barrel: 3 shells a life on N. Heavy up front.', mods: { ads: 0.12, move: -0.04, recoil: -0.04 } },
  { id: 'bayonet', slot: 'muzzle', c: ['ar', 'mr', 'sg'], name: 'Bayonet', desc: 'A blade on the muzzle: melee reaches further and recovers much faster. Adds length.', mods: { ads: 0.06, move: -0.01, len: 0.12 } },
  { id: 'dragon', slot: 'ammo', c: ['sg'], name: "Dragon's Breath", desc: 'Burning shells: targets catch fire for 2.5 s. Weaker per pellet and short range.', mods: { dmg: -0.25, range: -0.3 } });
for (const a of ATT) ATT_BY_ID[a.id] = a;
FU_TYPES.riot = { n: 'RIOT SHIELD', cd: 50, d: 'a riot shield for 25 s: stops bullets from the front, melee to bash, no shooting' };
if (!FU_ORDER.includes('riot')) FU_ORDER.push('riot');
SQV_LINES.p75rl = ['Reloading!', "I'm reloading!", 'Changing mags!'];
(function () {
  const st = document.createElement('style');
  st.textContent = `#p75Ugl{position:fixed;right:240px;bottom:84px;z-index:21;font:700 13px var(--fb,sans-serif);letter-spacing:2px;color:#fff;background:rgba(0,0,0,.5);padding:4px 10px;border-left:3px solid #ffb040;pointer-events:none;display:none}
#p75Riot{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:21;width:220px;height:8px;background:rgba(0,0,0,.5);pointer-events:none;display:none}#p75Riot s{display:block;height:100%;background:#5ac8ff}
#p75Jam{position:fixed;left:50%;top:58%;transform:translateX(-50%);z-index:22;font:700 18px var(--fh,sans-serif);letter-spacing:3px;color:#ff5040;text-shadow:0 0 8px #000;pointer-events:none;display:none}
body.p75real #tacAmmo .ta-n,body.p75real #tacAmmo b,body.p75real #ammo{visibility:hidden!important}
#p75Tac{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:21;font:700 11px var(--fb,sans-serif);letter-spacing:3px;color:#7dff9a;pointer-events:none;display:none}`;
  document.head.appendChild(st);
  for (const [id, h] of [['p75Ugl', ''], ['p75Riot', '<s></s>'], ['p75Jam', 'JAMMED · RELOAD TO CLEAR'], ['p75Tac', 'TACTICAL SPRINT']]) { const d = document.createElement('div'); d.id = id; d.innerHTML = h; document.body.appendChild(d); }
})();
if (DEFAULT_BINDS.ugl === undefined) DEFAULT_BINDS.ugl = 'KeyN';
try { const kbs = SCHEMA.KEYBINDS; if (kbs && !kbs.some(r => r.a === 'ugl')) kbs.push({ a: 'ugl', t: 'bind', name: 'UNDERBARREL LAUNCHER' }); } catch (e) {}
const p75Att = (slot, w) => { try { w = w || WEAPONS[G.cur]; return w && w.def ? equipped(w.def, slot).id : ''; } catch (e) { return ''; } };
const p75Live = () => !!(M && inMatch() && G.state === 'playing' && playerAlive());

/* ---------- visuals: second pistol, launcher tube, blade */
{ const _av = attachVisuals; attachVisuals = function (g, def, factory, wlen, ovr) {
  const r = _av.apply(this, arguments);
  try {
    const u = g.userData, grp = u.att; if (!grp || factory) return r;
    const pick = slot => ovr && ovr.slot === slot ? ovr.id : equipped(def, slot).id;
    const dark = new THREE.MeshStandardMaterial({ color: 0x23262a, metalness: 0.6, roughness: 0.45 }), steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.25 });
    const base = u.len || wlen || 0.6, my = u.muzzleY || 0.03, tip = -base;
    if (pick('underbarrel') === 'akimbo') {
      const twin = new THREE.Group(); twin.name = 'p75akimbo';
      twin.position.set(-0.24, -0.02, 0.04); twin.rotation.z = 0.12; grp.add(twin);
    }
    if (pick('underbarrel') === 'ugl') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 14), dark); t.rotation.x = Math.PI / 2; t.position.set(0, my - 0.075, tip * 0.6 - 0.05); grp.add(t);
      const mz = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 16), steel); mz.position.set(0, my - 0.075, tip * 0.6 - 0.2); grp.add(mz);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.09), dark); b.position.set(0, my - 0.05, tip * 0.55 + 0.1); grp.add(b);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.012), steel); tr.position.set(0, my - 0.09, tip * 0.55 + 0.11); grp.add(tr);
    }
    if (pick('muzzle') === 'bayonet') {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.022, 0.19), steel); bl.position.set(0, my - 0.034, tip - 0.085); grp.add(bl);
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.04, 4), steel); pt.rotation.x = -Math.PI / 2; pt.scale.set(0.3, 1, 1); pt.position.set(0, my - 0.034, tip - 0.2); grp.add(pt);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 12), dark); ring.rotation.x = Math.PI / 2; ring.position.set(0, my, tip + 0.03); grp.add(ring);
      const hg = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.03), dark); hg.position.set(0, my - 0.022, tip + 0.02); grp.add(hg);
    }
  } catch (e) {}
  return r;
}; }

// the gun's body may be added after its parts: copy it into the twin when it is first seen with something to copy
function p75TwinFill(g) {
  const t = g && g.getObjectByName('p75akimbo'); if (!t || t.children.length) return;
  for (const c of g.children) { if (c === g.userData.att || c.isSprite || /^hand/.test(c.name) || !c.visible) continue; if (c.isMesh || c.isGroup) t.add(c.clone()); }
}

/* ---------- 9 underbarrel launcher */
function p75UglFire() {
  if (!p75Live() || p75Att('underbarrel') !== 'ugl' || P75B.ugl <= 0 || P75B.uglT > 0 || G.reloading || G.swapT > 0 || P75B.riot) return false;
  P75B.ugl--; P75B.uglT = 0.9;
  const fake = { flash: { visible: false, scale: { set() {} } } };
  launchProjectile({ proj: 'grenade', speed: 42, grav: 9.8, blast: 5.5, dmg: 150, spread: 0.01, adsSpread: 0.004, recoil: 0.05 }, fake);
  try { burst(0.18, 600, 0.6, 'lowpass'); tone(90, 0.12, 0.3, 'sine'); rumble(0.6, 0.5, 140); } catch (e) {}
  return true;
}
window.P75_UGL = p75UglFire;
addEventListener('keydown', e => { try { if (!e.repeat && S.binds && (S.binds.ugl || DEFAULT_BINDS.ugl) === e.code && p75Live()) p75UglFire(); } catch (er) {} });

/* ---------- 11 bayonet */
{ const _ml = melee; melee = function () {
  const ok = G.state === 'playing' && !(G.meleeT > 0) && !(G.swapT > 0) && !(G.throwT > 0);
  if (ok && P75B.riot) { p75Bash(); return; }
  const bay = ok && p75Att('muzzle') === 'bayonet';
  const r = _ml.apply(this, arguments);
  if (bay) {
    G.meleeT = 0.36;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    const inCone = (e, lo, hi) => { const p = e.group.position, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); return d >= lo && d <= hi && Math.abs(p.y - P.y) < 1.5 && (dx * fx + dz * fz) / (d || 1) > 0.62; };
    const near = enemies.some(e => !(M && M.def && isFriend(e)) && inCone(e, 0, 2.4));
    if (!near) setTimeout(() => {
      if (G.state !== 'playing') return;
      const t = enemies.find(e => e.hp > 0 && !(M && M.def && isFriend(e)) && inCone(e, 2.4, 3.4));
      if (t) { const dir = new THREE.Vector3(t.group.position.x - P.x, 0, t.group.position.z - P.z).normalize(); try { sfx.thud({ vol: 1 }); } catch (e) {} damageEnemy(t, 150, false, dir, false, 'player'); P75B.bayHits = (P75B.bayHits || 0) + 1; }
    }, 140);
  }
  return r;
}; }

/* ---------- 12 dragon's breath + shooting hooks */
{ const _sh = shoot; shoot = function () {
  if (P75B.jam || P75B.riot) { if (P75B.jam) { try { tone(1200, 0.03, 0.15, 'square'); } catch (e) {} G.fireT = Math.max(G.fireT || 0, 0.25); } return; }
  P75B.inShoot = true;
  try { return _sh.apply(this, arguments); }
  finally {
    P75B.inShoot = false;
    try {
      if (p75Att('ammo') === 'dragon') { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); for (let i = 0; i < 4; i++) puff(P.x + fx * (1.2 + i * 0.9), P.y + 1.45 - i * 0.05, P.z + fz * (1.2 + i * 0.9), { color: i < 2 ? 0xffa030 : 0xff5a10, size: 0.25 + i * 0.08, grow: 1.4, life: 0.35, vy: 0.4, op: 0.75, minor: 1 }); }
      if (p75Rule('realism') && !P75B.jam) { const heat = clamp(((typeof GFL !== 'undefined' && +GFL.heat) || 0) / 20, 0, 1); if (Math.random() < 0.002 + Math.max(0, heat - 0.55) * 0.05) { P75B.jam = true; try { tone(180, 0.08, 0.25, 'square'); } catch (e) {} } }
    } catch (e) {}
  }
}; }
{ const _de = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
  const r = _de.apply(this, arguments);
  try { if (P75B.inShoot && e && e.hp > 0 && p75Att('ammo') === 'dragon' && !e.p75burnT) { e.p75burnT = 2.5; e.p75burnTick = 0; P75B.burns.push(e); } } catch (er) {}
  return r;
}; }
function p75BurnTick(dt) {
  for (let i = P75B.burns.length - 1; i >= 0; i--) {
    const e = P75B.burns[i];
    if (!e || !(e.hp > 0) || !enemies.includes(e)) { if (e) e.p75burnT = 0; P75B.burns.splice(i, 1); continue; }
    e.p75burnT -= dt; e.p75burnTick -= dt;
    const p = e.group.position;
    if (Math.random() < dt * 20) puff(p.x + rnd(-0.25, 0.25), p.y + rnd(0.4, 1.6), p.z + rnd(-0.25, 0.25), { color: Math.random() < 0.5 ? 0xff8a20 : 0xffc040, size: 0.18, grow: 1.2, life: 0.4, vy: 1.2, op: 0.8, minor: 1 });
    if (e.p75burnTick <= 0) { e.p75burnTick = 0.25; damageEnemy(e, 5, false, new THREE.Vector3(0, 0, -1), false, 'player'); }
    if (e.p75burnT <= 0) { e.p75burnT = 0; P75B.burns.splice(i, 1); }
  }
}

/* ---------- 13 riot shield */
let p75ShieldMesh = null;
function p75ShieldBuild() {
  if (p75ShieldMesh) return p75ShieldMesh;
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, transparent: true, opacity: 0.38, metalness: 0.2, roughness: 0.15, depthWrite: false });
  const rim = new THREE.MeshStandardMaterial({ color: 0x1b1e22, metalness: 0.5, roughness: 0.5 });
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.82, 0.02), glass); g.add(p);
  for (const [w, h, x, y] of [[0.52, 0.03, 0, 0.41], [0.52, 0.03, 0, -0.41], [0.03, 0.84, 0.25, 0], [0.03, 0.84, -0.25, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), rim); m.position.set(x, y, 0); g.add(m); }
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = 'rgba(255,255,255,.35)'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('STASH UNIT', 128, 46);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); lab.position.set(0, 0.22, 0.012); g.add(lab);
  g.position.set(-0.3, -0.2, -0.62); g.rotation.set(0.04, 0.42, 0.04);
  g.traverse(o => { if (o.isMesh) o.renderOrder = 5; });
  return (p75ShieldMesh = g);
}
function p75RiotUp() {
  P75B.riot = { hp: 600, t: 25 }; const m = p75ShieldBuild(); if (!m.parent) vmScene.add(m); m.visible = true;
  try { showBanner('RIOT SHIELD', FU_TYPES.riot.d); sfx.streak(); } catch (e) {}
}
function p75RiotDown(broke) {
  if (!P75B.riot) return; P75B.riot = null; if (p75ShieldMesh) p75ShieldMesh.visible = false;
  try { if (broke) { burst(0.25, 2400, 0.5, 'highpass'); showMsg('SHIELD BROKEN'); } } catch (e) {}
}
{ const _fu = fuUse; fuUse = function () {
  if (P75B.riot) { p75RiotDown(false); return; }
  if (fuOn() && fuType() === 'riot' && playerAlive() && FU.charge >= 1 && !G.downed) { FU.charge = 0; try { achAdd('fus'); } catch (e) {} p75RiotUp(); return; }
  return _fu.apply(this, arguments);
}; }
{ const _hp = hurtPlayer; hurtPlayer = function (dmg, fx, fz, boom) {
  if (P75B.riot && fx !== undefined && !boom && dmg > 0 && G.state === 'playing') {
    const vx = fx - P.x, vz = fz - P.z, l = Math.hypot(vx, vz) || 1, f = (vx * -Math.sin(P.yaw) + vz * -Math.cos(P.yaw)) / l;
    if (f > 0.5) { P75B.riot.hp -= dmg; P75B.riotBlocked = (P75B.riotBlocked || 0) + dmg; try { tone(1500 + rnd(-200, 200), 0.04, 0.18, 'triangle'); } catch (e) {} if (P75B.riot.hp <= 0) p75RiotDown(true); return; }
  }
  return _hp.apply(this, arguments);
}; }
{ const _if = isFiring; isFiring = function () { return !P75B.riot && _if.apply(this, arguments); }; }
function p75Bash() {
  G.meleeT = 0.5; try { burst(0.14, 900, 0.4, 'lowpass'); rumble(0.5, 0.5, 120); } catch (e) {}
  setTimeout(() => {
    if (G.state !== 'playing') return; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const e of enemies) { if (!(e.hp > 0) || (M && M.def && isFriend(e))) continue; const p = e.group.position, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (d > 2.6 || Math.abs(p.y - P.y) > 1.5 || (dx * fx + dz * fz) / (d || 1) < 0.5) continue;
      p.x += fx * 1.2; p.z += fz * 1.2; e.stunT = Math.max(e.stunT || 0, 0.9); e.flinch = 1;
      damageEnemy(e, 45, false, new THREE.Vector3(fx, 0, fz), false, 'player'); P75B.bashes = (P75B.bashes || 0) + 1; }
  }, 120);
}
window.P75_RIOT = p75RiotUp;

/* ---------- 14 tactical sprint + speed */
function p75Speed() { return (P75B.riot ? 0.82 : 1) * (P75B.tac > 0 ? 1.25 : 1); }
function p75SprintTick(dt) {
  const down = !!((typeof kb === 'function' && kb('sprint')) || pad.sprint);
  if (P75B.tac > 0) { P75B.tac -= dt; if (!down || G.adsOn || isFiring()) P75B.tac = 0; if (P75B.tac <= 0) P75B.tacCd = 8; }
  else if (P75B.tacCd > 0) P75B.tacCd -= dt;
  if (down && !P75B.sprintDown) { if (G.time - P75B.sprintTap < 0.32 && P75B.tacCd <= 0 && P75B.tac <= 0 && p75Live()) { P75B.tac = 2.5; try { tone(520, 0.06, 0.12, 'sine'); } catch (e) {} } P75B.sprintTap = G.time; }
  P75B.sprintDown = down;
}
window.P75_TAC = () => { P75B.tac = 2.5; };

/* ---------- 15 REALISM rule */
const p75Rule = k => !!(M && M.cfg && M.cfg.custom && M.cfg.rules && M.cfg.rules[k] && !M.online);
{ const _rr = rulesRows; rulesRows = function (rows, R) {
  _rr.apply(this, arguments);
  rows.push({ name: 'REALISM', hint: 'No ammo count on the HUD; guns can jam when they run hot', t: 'toggle', get: () => !!R.realism, set: v => { R.realism = v; } });
}; }
{ const _rl = startReload; startReload = function () { if (P75B.jam) { P75B.jam = false; P75B.unjams = (P75B.unjams || 0) + 1; try { tone(400, 0.05, 0.2, 'square'); } catch (e) {} } return _rl.apply(this, arguments); }; }

/* ---------- 10 the laser beam gives you away */
function p75LaserTick(dt) {
  if ((P75B.laserT -= dt) > 0) return; P75B.laserT = 0.4;
  const w = WEAPONS[G.cur]; if (!w || !w.laser || !p75Live() || (G.ads || 0) > 0.5) return;
  const fx = -Math.sin(P.yaw) * Math.cos(P.pitch), fz = -Math.cos(P.yaw) * Math.cos(P.pitch);
  for (const e of enemies) {
    if (!e.entry || e.net || !(e.hp > 0) || isFriend(e) || e.tgt) continue;
    const p = e.group.position, dx = p.x - P.x, dz = p.z - P.z, along = dx * fx + dz * fz; if (along < 2 || along > 40) continue;
    const off = Math.hypot(dx - fx * along, dz - fz * along); if (off > 1.6) continue;
    try { botRemember(e, 'P'); } catch (er) { e.lkp = { x: P.x, y: P.y, z: P.z }; e.lkpT = M.t; }
    P75B.laserSeen = (P75B.laserSeen || 0) + 1;
  }
}

/* ---------- per frame */
{ const _tk = tick; tick = function (dt) {
  const r = _tk.apply(this, arguments);
  try {
    const live = p75Live();
    if (P75B.uglT > 0) P75B.uglT -= dt;
    if (live) { p75SprintTick(dt); p75LaserTick(dt); try { p75TwinFill(gunObjs[G.cur]); } catch (er) {} }
    p75BurnTick(dt);
    if (P75B.riot) { P75B.riot.t -= dt; if (P75B.riot.t <= 0 || !playerAlive()) p75RiotDown(false); }
    const ug = $('p75Ugl'), hasU = live && p75Att('underbarrel') === 'ugl'; ug.style.display = hasU ? 'block' : 'none'; if (hasU) ug.textContent = `40MM · ${P75B.ugl} · ${actName ? actName('ugl') : 'N'}`;
    const rb = $('p75Riot'); rb.style.display = P75B.riot ? 'block' : 'none'; if (P75B.riot) rb.firstChild.style.width = clamp(P75B.riot.hp / 600, 0, 1) * 100 + '%';
    $('p75Jam').style.display = P75B.jam && live ? 'block' : 'none';
    $('p75Tac').style.display = P75B.tac > 0 && live ? 'block' : 'none';
    document.body.classList.toggle('p75real', p75Rule('realism') && inMatch());
    // pad: hold LB + RB fires the launcher
    if (live && hasU && pad && pad.gp) { const b = pad.gp.buttons || []; const on = b[4] && b[4].pressed && b[5] && b[5].pressed; if (on && !P75B.padU) p75UglFire(); P75B.padU = on; }
  } catch (e) {}
  return r;
}; }
{ const _rp = respawnPlayer; respawnPlayer = function () { P75B.ugl = 3; P75B.jam = false; P75B.tac = 0; p75RiotDown(false); return _rp.apply(this, arguments); }; }
{ const _lg = leaveGame; leaveGame = function () { P75B.jam = false; p75RiotDown(false); P75B.burns.length = 0; document.body.classList.remove('p75real'); return _lg.apply(this, arguments); }; }
window.P75B_GET = () => P75B;
