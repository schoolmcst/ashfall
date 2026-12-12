/* ================================================================== 1.2.187 (owner: "think of more small details that big games have" -> "do all").
   Part A: gun handling + movement + bots.
   1 FIRE MODE: K (bind 'firemode') flicks full-auto rifles / SMGs / LMGs to single shot and back, with a click and an AUTO / SEMI tag.
   2 EMPTY RELOAD: a reload from empty ends with the slide / bolt sent home (a snap of the gun and a metal clack).
   3 WEAPON WEIGHT: the gun's lag behind fast turns is scaled by how heavy it is (LMGs and snipers swing most, pistols least).
   4 HARD LANDINGS: the landing dip is heavier with heavy guns, and a big drop rattles your kit.
   5 SHELL BY SHELL: tube shotguns load one shell at a time; fire mid-reload to stop; the HUD shows the shells going in.
   6 AMMO DISPLAY: some rifles and SMGs carry a small green digital round counter on the side.
   7 SPRINT VIEW: the sprint field of view now eases in and out (it snapped before) and a slide adds a little more.
   8 KICK DOORS: sprinting into a hinged door (or meleeing it) bangs it open; bots hear it.
   9 GRASS RUSTLE: walking through tall grass rustles (bots close by hear you running) and slows you a little.
   10 WOUNDED BOTS: a bot backing off hurt holds its side, calls it out (team-mates) and heals a bit faster once out of the fight.
   11 BODIES: a bot that sees a team-mate's body goes on alert and checks the area.
   12 GRENADE! bots near a live frag / semtex / molotov run (and the close ones dive), shouting.
   30 HARD LANDING DUST: a big drop kicks up dust, a crack decal and a thud bots can hear.
   window.P87_GET. */
const P87 = { semi: new Set(), fmT: 0, snap: 0, snapDone: false, sh: null, shHud: 0, fk: 0, sk: 0, grass: null, grassKey: '', rustleT: 0, botRustleT: 0,
  bodies: [], bodyT: 0, air: false, airVy: 0, flee: 0, dives: 0, kicks: 0, alerts: 0, landN: 0 };
if (DEFAULT_BINDS.firemode === undefined) DEFAULT_BINDS.firemode = 'KeyK';
if (S.p187Shell === undefined) S.p187Shell = true;
if (S.p187Disp === undefined) S.p187Disp = true;
try {
  const kbs = SCHEMA.KEYBINDS || SCHEMA.CONTROLS; if (kbs && !kbs.some(r => r.a === 'firemode')) kbs.push({ a: 'firemode', t: 'bind', name: 'FIRE MODE (AUTO / SEMI)' });
  SCHEMA.GAMEPLAY.push({ k: 'p187Shell', t: 'toggle', name: 'SHELL-BY-SHELL RELOADS', hint: 'Tube shotguns load one shell at a time; fire to stop the reload' });
  SCHEMA.GAMEPLAY.push({ k: 'p187Disp', t: 'toggle', name: 'GUN AMMO DISPLAYS', hint: 'Some rifles and SMGs show the rounds left on a small screen on the gun' });
} catch (e) {}
function p87El(id, html) { let d = $(id); if (!d) { d = document.createElement('div'); d.id = id; if (html) d.innerHTML = html; document.body.appendChild(d); } return d; }
const p87Hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const P87_WT = { lmg: 1.85, la: 1.7, sr: 1.55, mr: 1.3, sg: 1.3, ar: 1.1, smg: 0.8, pi: 0.6 };
const p87Wt = w => (w && w.def && P87_WT[w.def.cat]) || 1;

/* ---------- 1 FIRE MODE */
const p87CanSwitch = w => !!(w && w.def && !w.proj && !w.ww && !w.burst && (w._p87a !== undefined ? w._p87a : w.auto) && /^(ar|smg|lmg)$/.test(w.def.cat));
function p87FireApply() { for (const w of WEAPONS) { if (!w || !w.def) continue; const on = P87.semi.has(w.def.id); if (on && w._p87a === undefined && w.auto && p87CanSwitch(w)) { w._p87a = true; w.auto = false; } else if (!on && w._p87a !== undefined) { w.auto = w._p87a; w._p87a = undefined; } } }
function p87FireToggle() {
  const w = WEAPONS[G.cur]; if (!p87CanSwitch(w)) { try { tone(300, 0.05, 0.03, 'square'); } catch (e) {} return false; }
  const id = w.def.id; if (P87.semi.has(id)) P87.semi.delete(id); else P87.semi.add(id); p87FireApply(); P87.fmT = 1.6;
  try { tone(2600, 0.015, 0.09, 'square'); burst(0.025, 5200, 0.08, 'highpass', { delay: 0.03 }); rumble(0.05, 0.2, 30); } catch (e) {}
  G.kick = Math.max(G.kick, 0.25); return true;
}
addEventListener('keydown', ev => { try { if (ev.repeat || ev.code !== bind('firemode') || G.state !== 'playing' || !inMatchLike()) return; p87FireToggle(); } catch (e) {} });
function inMatchLike() { return !!(M && (inMatch() || M.mode === 'zomb' || M.mode === 'range' || M.mode === 'camp' || M.mode === 'surv')); }
function p87FmHud() {
  const w = WEAPONS[G.cur], d = p87El('p87Fm'), can = G.state === 'playing' && p87CanSwitch(w);
  const txt = can ? (w.auto ? 'AUTO' : 'SEMI') : ''; if (d._t !== txt) { d._t = txt; d.innerHTML = txt ? `<b>${txt}</b><i>${bind('firemode').replace(/^Key/, '')}</i>` : ''; }
  const on = !!txt; if (d._on !== on) { d._on = on; d.classList.toggle('on', on); }
  const fl = P87.fmT > 0; if (d._fl !== fl) { d._fl = fl; d.classList.toggle('fl', fl); }
}

/* ---------- 2 EMPTY RELOAD bolt / slide release (+ the snap), 3 weight, 4 landing dip */
{ const _a = animateViewmodel; animateViewmodel = function (dt, hs, sprint, bobOn) {
    const r = _a.apply(this, arguments);
    try {
      const w = WEAPONS[G.cur], wt = p87Wt(w), sAmt = 1 - G.ads * 0.85, ex = wt - 1;
      viewmodel.position.x += (G.swayX || 0) * sAmt * ex * 1.1; viewmodel.position.y += (G.swayY || 0) * sAmt * ex * 0.9; viewmodel.rotation.z += (G.swayX || 0) * 1.6 * sAmt * ex;
      if (G.landT > 0) { const l = Math.sin(G.landT * Math.PI) * G.landT; viewmodel.position.y -= l * 0.05 * Math.max(0, ex + 0.3); viewmodel.rotation.x -= l * 0.07 * Math.max(0, ex + 0.3); }
      if (G.reloading && G.reloadEmpty && w && !(w.pellets > 1)) {
        const p = 1 - G.reloadT / (G.reloadDur || w.reload);
        if (p >= 0.86 && !P87.snapDone) { P87.snapDone = true; P87.snap = 0.2; try { const c = w.def.cat === 'pi' ? 3100 : 1900; tone(c, 0.03, 0.12, 'square', c * 0.6); burst(0.04, 3800, 0.16, 'bandpass', { delay: 0.012 }); tone(c * 0.5, 0.05, 0.05, 'triangle', 0, { delay: 0.03 }); rumble(0.08, 0.4, 40); } catch (e) {} }
      } else if (!G.reloading) P87.snapDone = false;
      if (P87.snap > 0) { P87.snap = Math.max(0, P87.snap - dt); const k = Math.sin((1 - P87.snap / 0.2) * Math.PI); viewmodel.position.z += k * 0.03; viewmodel.rotation.x += k * 0.09; viewmodel.rotation.z -= k * 0.05; }
      p87DispTick(w);
    } catch (e) {}
    return r;
  }; }

/* ---------- 5 SHELL BY SHELL */
const p87Tube = w => !!(w && w.def && w.def.cat === 'sg' && w.pellets > 1 && w.magSize > 2 && gunObjs[G.cur] && !gunObjs[G.cur].userData.mag);
{ const _s = startReload; startReload = function () {
    const was = G.reloading, r = _s.apply(this, arguments);
    try { const w = WEAPONS[G.cur];
      if (!was && G.reloading && S.p187Shell && p87Tube(w)) { const need = Math.min(w.magSize - w.ammo, w.reserve), per = clamp(w.reload / w.magSize * 1.2, 0.3, 0.55);
        G.reloadDur = 0.3 + need * per + 0.12; G.reloadT = G.reloadDur; P87.sh = { w, per, next: 0.3 + per, n: 0 }; P87.shHud = 1; }
      else if (!was && G.reloading) P87.sh = null;
    } catch (e) {}
    return r;
  }; }
function p87ShellTick() {
  const s = P87.sh; if (!s) return;
  const w = WEAPONS[G.cur]; if (!G.reloading || w !== s.w) { P87.sh = null; return; }
  const el = G.reloadDur - G.reloadT;
  while (el >= s.next && w.ammo < w.magSize && w.reserve > 0) { w.ammo++; w.reserve--; s.next += s.per; s.n++; try { burst(0.04, 1500, 0.12, 'bandpass'); tone(700, 0.04, 0.05, 'triangle', 420, { delay: 0.02 }); } catch (e) {} G.kick = Math.max(G.kick, 0.3); }
  if (w.ammo > 0 && s.n > 0 && isFiring() && G.state === 'playing') { G.reloading = false; P87.sh = null; G.fireT = Math.max(G.fireT, 0.06); if (!w.auto) clickQueued = true; P87.shStop = (P87.shStop || 0) + 1; try { burst(0.05, 900, 0.12, 'bandpass'); } catch (e) {} }
}
function p87ShHud() {
  const w = WEAPONS[G.cur], show = G.state === 'playing' && P87.shHud > 0 && p87Tube(w) && S.p187Shell, d = p87El('p87Sh');
  if (!show) { if (d._on) { d._on = false; d.classList.remove('on'); } return; }
  const key = w.ammo + '/' + w.magSize; if (d._k !== key) { d._k = key; let h = ''; for (let i = 0; i < w.magSize; i++) h += `<i class="${i < w.ammo ? 'f' : ''}${i === w.ammo - 1 ? ' n' : ''}"></i>`; d.innerHTML = h; }
  if (!d._on) { d._on = true; d.classList.add('on'); }
}

/* ---------- 6 AMMO DISPLAY on the gun */
function p87DispWants(w) { return !!(w && w.def && S.p187Disp && /^(ar|smg)$/.test(w.def.cat) && p87Hash(w.def.id) % 2 === 0 && !G.noRender); }
function p87DispTick(w) {
  const g = gunObjs[G.cur]; if (!g) return; const u = g.userData;
  if (!p87DispWants(w)) { if (u.p87d) u.p87d.visible = false; return; }
  if (!u.p87d) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.022), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }));
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.028, 0.05), new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.5, metalness: 0.4 }));
    const grp = new THREE.Group(); m.rotation.y = -Math.PI / 2; m.position.x = -0.0025; grp.add(fr, m);
    const bb = new THREE.Box3().setFromObject(g), half = Math.max(0.012, Math.min(0.045, (bb.max.x - bb.min.x) / 2 / Math.max(1e-3, g.scale.x || 1)));
    grp.position.set(-Math.min(half, 0.034) - 0.002, 0.03, -w.len * 0.04); grp.rotation.z = -0.55; g.add(grp); u.p87d = grp; u.p87c = c; u.p87t = tx; u.p87v = -1;
  }
  u.p87d.visible = true;
  const v = w.ammo + (G.reloading ? 1000 : 0); if (v === u.p87v) return; u.p87v = v;
  const x = u.p87c.getContext('2d'); x.fillStyle = '#031006'; x.fillRect(0, 0, 64, 32);
  const low = w.ammo <= Math.ceil(w.magSize * 0.25); x.fillStyle = G.reloading ? '#ffd36a' : low ? '#ff5a3c' : '#62ff8c'; x.shadowColor = x.fillStyle; x.shadowBlur = 6;
  x.font = 'bold 24px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(G.reloading ? '--' : String(w.ammo).padStart(2, '0'), 32, 17);
  x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 32; y += 3) x.fillRect(0, y, 64, 1);
  u.p87t.needsUpdate = true;
}

/* ---------- 7 SPRINT VIEW eases + 9 GRASS slows you */
{ const _u = updatePlayer; updatePlayer = function (dt) {
    const r = _u.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1), spr = !!(r && r.sprint), sl = (P.slideT || 0) > 0;
      P87.fk += ((spr ? 1 : 0) - P87.fk) * clamp(d * 6, 0, 1); P87.sk += ((sl ? 1 : 0) - P87.sk) * clamp(d * (sl ? 10 : 4), 0, 1);
      if (G.state === 'playing' && !VH.me) { const want = camera.fov + (-(spr ? 5 : 0) + 6 * P87.fk + 4 * P87.sk) * (1 - (G.ads || 0)); if (Math.abs(want - camera.fov) > 0.02) { camera.fov = want; camera.updateProjectionMatrix(); } }
      if (G.state === 'playing' && P.onGround && p87InGrass(P.x, P.z, P.y)) { const sp = Math.hypot(P.vx, P.vz); if (sp > 1.2) { P.x -= P.vx * d * 0.12; P.z -= P.vz * d * 0.12; P87.inGrass = 1; p87Rustle(sp, d); } }
      else P87.inGrass = 0;
    } catch (e) {}
    return r;
  }; }
function p87GrassBuild() {
  const key = (typeof curMap !== 'undefined' ? curMap : '') + ':' + (grassMesh ? grassMesh.uuid : '');
  if (P87.grassKey === key) return; P87.grassKey = key; P87.grass = null;
  if (!grassMesh || !grassMax) return;
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), g = new Map();
  for (let i = 0; i < grassMax; i++) { grassMesh.getMatrixAt(i, m); v.setFromMatrixPosition(m); const k = Math.floor(v.x) + ',' + Math.floor(v.z); g.set(k, { y: v.y, n: ((g.get(k) || {}).n || 0) + 1 }); }
  P87.grass = g;
}
function p87InGrass(x, z, y) {
  const g = P87.grass; if (!g) return false; let n = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = g.get((Math.floor(x + i * 0.45)) + ',' + (Math.floor(z + j * 0.45))); if (c && Math.abs(c.y - y) < 0.6) n += c.n; }
  return n >= 2;
}
function p87Rustle(sp, d) {
  P87.rustleT -= d; if (P87.rustleT > 0) return; P87.rustleT = sp > 6 ? 0.22 : 0.38;
  try { burst(0.16 + Math.random() * 0.08, 2600 + Math.random() * 1600, 0.035 * clamp(sp / 5, 0.4, 1.3), 'bandpass'); if (Math.random() < 0.5) burst(0.08, 5200, 0.015, 'highpass', { delay: 0.06 }); } catch (e) {}
  if (sp > 6 && inMatch() && typeof botsHear === 'function' && !perkQuiet()) try { botsHear(P.x, P.z, M.myTeam, 7, 'P'); } catch (e) {}
  P87.rustles = (P87.rustles || 0) + 1;
}

/* ---------- 8 KICK DOORS */
function p87Doors(d) {
  if (typeof MPL === 'undefined' || !MPL.doors || !MPL.doors.length) return;
  const sp = Math.hypot(P.vx, P.vz), mel = G.meleeT > 0.42;
  for (const o of MPL.doors) {
    if (o.p87k > 0) { o.p87k -= d; continue; }
    const dx = o.cx - P.x, dz = o.cz - P.z, dist = Math.hypot(dx, dz); if (Math.abs(P.y - o.y) > 1.5) continue;
    const ahead = dist > 0.01 ? (-Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / dist : 1;
    if ((sp > 6.2 && dist < 1.25) || (mel && dist < 2.2 && ahead > 0.5)) {
      o.v -= 11; o.p87k = 1.5; P87.kicks++;
      try { burst(0.12, 500, 0.32, 'lowpass'); tone(150, 0.18, 0.14, 'square', 70); burst(0.2, 1300, 0.08, 'bandpass', { delay: 0.18 }); G.shake = Math.max(G.shake, 0.006); rumble(0.25, 0.4, 70); } catch (e) {}
      if (inMatch() && typeof botsHear === 'function') try { botsHear(o.cx, o.cz, M.myTeam, 20, 'P'); } catch (e) {}
    }
  }
}

/* ---------- 10 WOUNDED BOTS, 11 BODIES, 12 GRENADE! */
if (typeof SQV_LINES !== 'undefined') Object.assign(SQV_LINES, {
  p87nade: ['Grenade!', 'Nade, move!', 'Frag out, get clear!', 'Grenade, grenade!'],
  p87body: ['Man down over here!', "They got one of ours.", 'Body here, stay sharp.', "We lost one, watch it."],
  p87hurt: ["I'm hit, falling back!", 'Taking fire, pulling back!', "I'm hurt, need a sec!"],
  p87cover: ['Covering!', "I've got you, reload.", 'Covering you!', 'Go, I got this.'],
  p87rel: ['Reloading!', 'Changing mags!', 'Reloading, cover me!'],
});
{ const _ae = animEnemy; animEnemy = function (e, dt, sp) {
    _ae.apply(this, arguments);
    try { const r = e.rig; if (!r || !r.torso || e.zombie || e.dog || e._anSk) return;
      const hurt = e.retreat && e.hp > 0 && e.hp < (e.maxHp || 100) * 0.4 && e.tgt;
      e.p87hk = (e.p87hk || 0) + ((hurt ? 1 : 0) - (e.p87hk || 0)) * Math.min(1, dt * 5);
      if (e.p87hk > 0.02) { r.torso.rotation.x += 0.2 * e.p87hk; r.torso.rotation.z += 0.12 * e.p87hk; if (r.head) r.head.rotation.x -= 0.1 * e.p87hk; }
      if (e.p87dive > 0) { const k = Math.sin(clamp(e.p87dive / 0.7, 0, 1) * Math.PI); r.torso.rotation.x += 0.75 * k; if (r.hips) r.hips.position.y -= 0.35 * k;   /* 1.2.190: was r.root (= the bot's group): it sank the bot into the ground */ }
      if (e.p87alertT > 0 && r.head) r.head.rotation.y += Math.sin(M.t * 3.2 + (e.phase0 || 0)) * 0.45 * Math.min(1, e.p87alertT);
    } catch (er) {}
  }; }
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const r = _d.apply(this, arguments);
    try {
      if (r === true && e && e.entry && e.group && inMatch()) P87.bodies.push({ x: e.group.position.x, z: e.group.position.z, y: e.group.position.y, team: e.team, t: M.t, seen: new Set() });
      else if (e && e.entry && e.hp > 0 && e.retreat && !e.p87said && e.hp < (e.maxHp || 100) * 0.4) { e.p87said = 1; if (isFriend(e) && e.pvp && !e.net) sqvSay(e, 'p87hurt'); }
    } catch (er) {}
    return r;
  }; }
function p87BotsTick(d) {
  if (!M || !inMatch()) return;
  // 10: heal faster out of the fight
  for (const e of enemies) { if (!e.entry || e.net || e.hp <= 0) continue; if (e.p87alertT > 0) e.p87alertT -= d; if (e.p87dive > 0) e.p87dive -= d;
    if (e.retreat && !e.tgt && M.t - (e.hitT || -9) > 2 && e.hp < (e.maxHp || 100)) e.hp = Math.min(e.maxHp || 100, e.hp + 15 * d);
    if (e.hp >= (e.maxHp || 100) * 0.8) e.p87said = 0; }
  // 11: bodies
  if ((P87.bodyT -= d) <= 0) { P87.bodyT = 0.5; P87.bodies = P87.bodies.filter(b => M.t - b.t < 25);
    for (const b of P87.bodies) for (const e of enemies) {
      if (!e.entry || e.net || e.hp <= 0 || e.team !== b.team || e.tgt || b.seen.has(e) || e.downed) continue; const p = e.group.position, dd = Math.hypot(p.x - b.x, p.z - b.z);
      if (dd > 16 || dd < 0.5) continue; let ok = true; try { ok = gridClear(p.x, p.z, b.x, b.z, p.y, b.y); } catch (er) {} if (!ok) continue;
      b.seen.add(e); e.lkp = { x: b.x + rnd(-4, 4), z: b.z + rnd(-4, 4), y: b.y }; e.lkpT = M.t; e.lkpWho = null; e.p87alertT = 6; e.crouchy = true; P87.alerts++;
      if (isFriend(e) && e.pvp) sqvSay(e, 'p87body');
    } }
  // 12: grenades
  for (const g of grenadesInFlight) {
    if (g.proj || !/^(frag|semtex|molotov)$/.test(g.kind || '')) continue; const m = g.m.position, slow = Math.abs(g.vx) + Math.abs(g.vz) < 4 || g.stuck;
    if (!(g.fuse < 2.4 && (slow || g.fuse < 1.2))) continue;
    const thrTeam = g.by ? g.by.team : M.myTeam;
    for (const e of enemies) {
      if (!e.entry || e.net || e.hp <= 0 || e.downed || e === g.by || (M.def && M.def.teams && e.team === thrTeam && !M.hc)) continue;
      const p = e.group.position, dd = Math.hypot(p.x - m.x, p.z - m.z); if (dd > 6.5 || Math.abs(p.y - m.y) > 2.5) continue;
      if (Math.random() > 0.35 + (e.iq || 0.5) * 0.6 && !e.p87fl) { e.p87fl = { t: 0, no: 1 }; continue; }
      if (e.p87fl && (e.p87fl.no || e.p87fl.t > 0)) continue;
      e.p87fl = { x: m.x, z: m.z, t: 1.5 }; P87.flee++;
      if (dd < 3 && (e.iq || 0.5) > 0.45) { e.p87dive = 0.7; P87.dives++; }
      if (isFriend(e) && e.pvp) sqvSay(e, 'p87nade', true);
      else if (Math.hypot(p.x - P.x, p.z - P.z) < 30) try { const o = at(p.x, p.z, 18); tone(320, 0.18, 0.05, 'sawtooth', 240, o); e.p72puff = 0.8; } catch (er) {}
    }
  }
  for (const e of enemies) { const f = e.p87fl; if (!f) continue; if (f.no) { if (!grenadesInFlight.some(g => !g.proj && Math.hypot(g.m.position.x - e.group.position.x, g.m.position.z - e.group.position.z) < 7)) e.p87fl = null; continue; }
    f.t -= d; if (f.t <= 0) { e.p87fl = null; continue; }
    const p = e.group.position; let dx = p.x - f.x, dz = p.z - f.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const s = (e.p87dive > 0 ? 7.5 : 6.2) * d; p.x += dx * s; p.z += dz * s; try { resolve(p, 0.4, p.y); } catch (er) {} e.crouchy = false; e.group.rotation.y = Math.atan2(dx, dz); }
}
// team-mates call out your reloads
{ const _s = startReload; startReload = function () { const was = G.reloading, r = _s.apply(this, arguments);
    try { if (!was && G.reloading && inMatch() && M.def && M.def.teams && Math.random() < 0.45) { const m = typeof sqvNear === 'function' ? sqvNear() : null; if (m && Math.hypot(m.group.position.x - P.x, m.group.position.z - P.z) < 14) { sqvSay(m, 'p87cover'); P87.covers = (P87.covers || 0) + 1; } } } catch (e) {}
    return r; }; }

/* ---------- 4 + 30 HARD LANDINGS */
function p87Land(d) {
  if (G.state !== 'playing') { P87.air = false; return; }
  if (!P.onGround) { P87.air = true; P87.airVy = Math.min(P87.airVy, P.vy || 0); return; }
  if (!P87.air) { P87.airVy = 0; return; }
  P87.air = false; const v = -P87.airVy; P87.airVy = 0;
  if (v < 8.5 || (M && M.br && M.br.phase < 0)) return;
  P87.landN++;
  const k = clamp((v - 8.5) / 8, 0.25, 1), wt = p87Wt(WEAPONS[G.cur]);
  try { burst(0.1, 2600, 0.05 * wt * k + 0.02, 'bandpass', { delay: 0.04 }); tone(1500 + Math.random() * 500, 0.04, 0.02 * wt, 'triangle', 0, { delay: 0.07 }); burst(0.18, 220, 0.25 * k + 0.1, 'lowpass'); rumble(0.3 * k + 0.1, 0.5, 120); } catch (e) {}
  G.shake = Math.max(G.shake, 0.008 + 0.01 * k * wt);
  if (!G.noRender) { let gy = P.y; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + Math.random(); puff(P.x + Math.cos(a) * 0.4, gy + 0.05, P.z + Math.sin(a) * 0.4, { color: 0x9c907c, size: 0.3, grow: 1.4, life: 1.1, vy: 0.25, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4, op: 0.35 * k + 0.1, minor: 1 }); }
    try { if (k > 0.45 && typeof addDecal === 'function') { const pt = new THREE.Vector3(P.x, gy + 0.005, P.z); addDecal(pt, new THREE.Vector3(0, 1, 0), 'scorch', 0.55 + k * 0.4); } } catch (e) {} }
  if (inMatch() && typeof botsHear === 'function' && !perkQuiet()) try { botsHear(P.x, P.z, M.myTeam, 12 + k * 10, 'P'); } catch (e) {}
}

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      if (M && G.state === 'playing') { p87FireApply(); p87ShellTick(); p87Doors(d); p87Land(d); p87BotsTick(d); p87GrassBuild(); }
      P87.fmT = Math.max(0, P87.fmT - d); if (!G.reloading) P87.shHud = Math.max(0, P87.shHud - d * 1.25);
      if (!G.noRender && M) { p87FmHud(); p87ShHud(); }
    } catch (e) { if (!P87.err) { P87.err = 1; reportError(e); } }
    return r;
  }; }
{ const _l = leaveGame; leaveGame = function () {
    try { P87.sh = null; P87.bodies.length = 0; P87.air = false; P87.fk = P87.sk = 0; for (const id of ['p87Fm', 'p87Sh']) { const e = $(id); if (e) { e.classList.remove('on'); e._on = false; e._t = null; } } } catch (e) {}
    return _l.apply(this, arguments);
  }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p87Fm{position:fixed;right:206px;bottom:96px;z-index:31;pointer-events:none;display:flex;gap:6px;align-items:center;opacity:0;transition:opacity .2s,transform .15s;font-family:var(--fh,inherit)}
#p87Fm.on{opacity:.85}#p87Fm.fl{opacity:1;transform:scale(1.18)}
#p87Fm b{font-size:12px;letter-spacing:.18em;color:#e8f2ea;background:rgba(10,16,12,.55);border:1px solid rgba(125,255,154,.45);padding:2px 7px;border-radius:3px}
#p87Fm.fl b{color:#7dff9a;border-color:#7dff9a;box-shadow:0 0 10px rgba(125,255,154,.5)}
#p87Fm i{font-style:normal;font-size:10px;color:#9aa;border:1px solid #556;border-radius:3px;padding:1px 4px}
#p87Sh{position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);display:flex;gap:3px;z-index:31;pointer-events:none;opacity:0;transition:opacity .2s}
#p87Sh.on{opacity:1}#p87Sh i{width:7px;height:15px;border-radius:2px 2px 1px 1px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25)}
#p87Sh i.f{background:linear-gradient(#d8382c 0 66%,#c8a14a 66%);border-color:#ffb08a}#p87Sh i.n{animation:p87in .25s ease-out}
@keyframes p87in{from{transform:translateY(-8px) scale(1.3);opacity:.2}to{transform:none;opacity:1}}`;
  document.head.appendChild(st);
})();
window.P87_GET = () => P87;
window.P87_FIRE = () => p87FireToggle();
