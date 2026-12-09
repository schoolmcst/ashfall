/* ================================================================== 1.2.174 MODES + MAPS (items 23-30 of the owner's 50)
   23 CONTACT HIGH extras: the LAST SURVIVOR gets a banner, full ammo, +20% speed and is marked for the infected; an infected
      player jumps higher (LEAP); infected bots lunge the last few metres.
   24 SHARPSHOOTER ('ss'): team deathmatch where everyone holds the same gun and it changes every 45 s (PUFF PUFF PASS's
      gun pool and equip code, M.pp; M.p76ss runs our own 45 s clock). First to 75.
   25 HOTBOX KING ('hk'): one smoke zone on the map's hardpoint spots. It starts 9 m wide and shrinks to 3.2 m over 50 s,
      then moves 6 s later. A team alone in it scores 1 a second, 2 once it is smaller than 5 m. First to 120.
   26 / 27 maps THE LAUNDROMAT (3v3) and THE CAR WASH (6v6) are in map_p176.js.
   28 NIGHT rule in custom match RULES: the map is lit as night (P76_NIGHT over its env).
   29 zombies SPEEDRUN timer (#p76Run, setting S.zRun): time from the start, a split at every story chapter, the best run
      per map in PROG.zrun[map] = {t, sp}; splits show ahead (green) / behind (red) of the best.
   30 LAST TOKE RESURGENCE (offline, solo): a row in the LAST TOKE lobby (ashfall.p76rs). While the cloud is in its
      first three circles, whoever dies floats back in (you after 12 s, bots after 15 s) somewhere in the circle.
   Offline only: the new modes are not in quick play. */
const P76 = { night: false, lastSurv: null, wasGround: true, rsOn: false, rsArm: false, rsMe: -1, rsQ: [], rsN: 0, run: null, hkG: null };
const P76_SS = 45, P76_HK = { R0: 9, R1: 3.2, LIFE: 50, MOVE: 6 }, P76_RS = { me: 12, bot: 15, ph: 3 };
const P76_NIGHT = { top: 0x080a1e, horizon: 0x2a2a48, fog: 0.011, sun: [-30, 40, -20], sunCol: 0xb0c0ff, sunI: 0.75, skySun: 0x8a8ab8, hemiSky: 0x5a6090, hemiGround: 0x2a2420, exposure: 1.4 };
try { P76.rsOn = localStorage.getItem('ashfall.p76rs') === '1'; } catch (e) {}

MODES.ss = { name: 'SHARPSHOOTER', short: 'SHARP', icon: 'SHP', desc: 'Team deathmatch where everyone holds the same gun. Every 45 seconds the whole lobby switches to a new one from the armory. First team to 75.', teams: true, respawn: 3, score: 75, time: 10, perTeam: 6, unit: 'KILLS' };
MODES.hk = { name: 'HOTBOX KING', short: 'KING', icon: 'HBK', desc: 'One smoke zone. It shrinks the longer it stays, then moves. Hold it alone to score, double points once it is small. First to 120.', teams: true, respawn: 4, score: 120, time: 10, perTeam: 6, unit: 'POINTS' };
{ const i = MODE_ORDER.indexOf('inf'); MODE_ORDER.splice(i < 0 ? MODE_ORDER.length : i, 0, 'ss', 'hk'); }

(function p76Css() {
  const st = document.createElement('style');
  st.textContent = `
#p76Run{position:fixed;right:18px;top:132px;z-index:30;min-width:210px;padding:8px 12px;background:rgba(8,12,10,.72);border-left:3px solid #7dff9a;font:600 12px var(--fb,system-ui);color:#dfe;letter-spacing:.04em;pointer-events:none}
#p76Run b{display:block;font:700 22px var(--fh,system-ui);color:#fff;letter-spacing:.02em}
#p76Run div{display:flex;justify-content:space-between;gap:12px;opacity:.55}#p76Run div.n{opacity:1;color:#bfffcc}#p76Run div.d{opacity:.85}
#p76Run i{font-style:normal}#p76Run .g{color:#6aff8a}#p76Run .r{color:#ff6a6a}
#p76Rs{position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:40;padding:10px 22px;background:rgba(30,10,40,.78);border:1px solid #c070ff;color:#fff;font:700 18px var(--fh,system-ui);letter-spacing:.08em;text-align:center;pointer-events:none}
#p76Rs small{display:block;font:600 11px var(--fb,system-ui);opacity:.75;letter-spacing:.1em}
.p76hide{display:none!important}`;
  document.head.appendChild(st);
})();

/* ---------- setup per match (m3Setup runs from objSetup, after the class is equipped and before anyone spawns) */
{ const _m3 = m3Setup; m3Setup = function () { const r = _m3.apply(this, arguments); try { p76Setup(); } catch (e) { reportError(e); } return r; }; }
function p76Setup() {
  M.hk = null; M.p76ss = false; P76.lastSurv = null; p76HkClear();
  if (M.mode === 'ss') { ppSetup(); M.pp.t = P76_SS; M.p76ss = true; }
  if (M.mode === 'hk') p76HkSetup();
}
// the team HUD line (match.js updateModeHud asks us for ss / hk)
function p76Info() {
  if (M.p76ss && M.pp) { const d = ARM[M.pp.gun]; return `EVERYONE HAS THE ${d ? d.name : '...'} · NEXT GUN IN ${Math.max(0, Math.ceil(M.pp.t))}`; }
  const H = M.hk; if (!H) return '';
  if (H.wait > 0) return `THE HOTBOX LIGHTS UP IN ${Math.ceil(H.wait)}`;
  const s = H.status === 'contested' ? 'CONTESTED' : H.status === 'neutral' ? 'NOBODY IN THE HOTBOX' : H.status === 'team' + M.myTeam ? 'YOUR TEAM HOLDS IT' : 'ENEMY HOLDS IT';
  const left = P76_HK.LIFE + P76_HK.MOVE - H.t;
  return `${s} · ${H.r.toFixed(1)} M WIDE${H.r <= 5 ? ' · 2× POINTS' : ''} · MOVES IN ${Math.max(0, Math.ceil(left))}`;
}

/* ---------- 25 HOTBOX KING */
function p76HkClear() { if (P76.hkG) { if (P76.hkG.parent) P76.hkG.parent.remove(P76.hkG); P76.hkG = null; } }
function p76HkSetup() {
  M.hk = { i: 0, t: 0, r: P76_HK.R0, wait: 5, status: 'neutral', acc: 0, cnt: [0, 0], n: 1 };
  const g = new THREE.Group(); g.name = 'p76hk';
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.4, 56, 1, true), new THREE.MeshBasicMaterial({ color: 0x9aff7a, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  wall.position.y = 1.7; g.add(wall);
  const puffs = [];
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.smoke, color: 0xcfe8d0, transparent: true, opacity: 0.28, depthWrite: false })); s.userData.a = i / 10 * Math.PI * 2; s.userData.h = 0.6 + (i % 3) * 0.7; g.add(s); puffs.push(s); }
  g.userData = { ring, wall, puffs }; scene.add(g); P76.hkG = g; p76HkVis(0);
}
function p76HkPoint() { const L = LAYOUT.hp && LAYOUT.hp.length ? LAYOUT.hp : [{ x: 0, z: 0 }]; return L[M.hk.i % L.length]; }
function p76HkVis(dt) {
  const H = M.hk, g = P76.hkG; if (!H || !g) return;
  const z = p76HkPoint(), u = g.userData; g.position.set(z.x, z.y || 0, z.z); g.visible = true;
  u.ring.scale.set(H.r, H.r, 1); u.wall.scale.set(H.r, 1, H.r);
  const col = H.wait > 0 ? '#888888' : H.status === 'contested' ? '#ffd24a' : H.status === 'neutral' ? '#ffffff' : TEAM_COL[H.status === 'team' + M.myTeam ? 0 : 1];
  u.ring.material.color.set(col); u.wall.material.color.set(H.status === 'neutral' || H.wait > 0 ? '#9aff7a' : col);
  u.ring.material.opacity = 0.55 + Math.sin(NOW * 4) * 0.2; u.wall.material.opacity = H.wait > 0 ? 0.05 : H.r <= 5 ? 0.2 : 0.12;
  for (const s of u.puffs) { s.userData.a += (dt || 0) * 0.35; const a = s.userData.a; s.position.set(Math.cos(a) * H.r * 0.82, s.userData.h + Math.sin(NOW + a * 3) * 0.2, Math.sin(a) * H.r * 0.82); s.scale.setScalar(1.6 + H.r * 0.12); s.material.opacity = H.wait > 0 ? 0.08 : 0.28; }
}
function p76HkTick(dt) {
  const H = M.hk; if (!H || M.over) return;
  if (H.wait > 0) { H.wait -= dt; if (H.wait <= 0) { H.wait = 0; showBanner('THE HOTBOX IS LIT', 'hold it alone to score'); try { sfx.ui(); } catch (e) {} } p76HkVis(dt); return; }
  H.t += dt; H.r = Math.max(P76_HK.R1, P76_HK.R0 - (P76_HK.R0 - P76_HK.R1) * Math.min(1, H.t / P76_HK.LIFE));
  if (H.t >= P76_HK.LIFE + P76_HK.MOVE) {
    const L = LAYOUT.hp && LAYOUT.hp.length ? LAYOUT.hp.length : 1; let ni = H.i; if (L > 1) while (ni === H.i) ni = (Math.random() * L) | 0;
    H.i = ni; H.t = 0; H.r = P76_HK.R0; H.n++; showBanner('THE HOTBOX MOVED', 'it shrinks the longer it stays · find the new one'); try { sfx.ui(); } catch (e) {} for (const e of enemies) e.goalT = 0;
  }
  const z = p76HkPoint(), zy = z.y || 0, cnt = [0, 0], inZ = (x, y, zz) => Math.hypot(x - z.x, zz - z.z) < H.r && Math.abs(y - zy) < 2.5;
  const meIn = playerAlive() && inZ(P.x, P.y, P.z); if (meIn) cnt[M.myTeam]++;
  for (const e of enemies) if (e.entry && e.hp > 0 && inZ(e.group.position.x, e.group.position.y, e.group.position.z)) cnt[e.team]++;
  H.cnt = cnt; H.status = cnt[0] && cnt[1] ? 'contested' : cnt[0] ? 'team0' : cnt[1] ? 'team1' : 'neutral';
  H.acc += dt;
  if (H.acc >= 1) { H.acc -= 1; const t = cnt[0] && !cnt[1] ? 0 : cnt[1] && !cnt[0] ? 1 : -1;
    if (t >= 0) { const pts = H.r <= 5 ? 2 : 1; M.teamScore[t] += pts;
      if (t === M.myTeam && meIn) { M.me.score += 5 * pts; M.me.obj++; MS.hpTime++; }
      for (const e of enemies) if (e.entry && e.team === t && inZ(e.group.position.x, e.group.position.y, e.group.position.z)) { e.entry.score += 5 * pts; e.entry.obj++; }
      checkScoreLimit(); } }
  p76HkVis(dt);
}
{ const _bg = botGoal; botGoal = function (e, cands) {
  try { if (M && M.hk && !M.hk.wait && !e.inf) { const z = p76HkPoint(), d = Math.hypot(z.x - e.group.position.x, z.z - e.group.position.z);
    if (e.role === 'obj' || d < 26 || Math.random() < 0.55) { const r = M.hk.r * 0.6; e.goalT = M.t + rnd(1.5, 3); return { x: z.x + rnd(-r, r), z: z.z + rnd(-r, r), y: z.y || 0 }; } } } catch (er) {}
  return _bg.apply(this, arguments);
}; }
{ const _ml = markerList; markerList = function () {
  const out = _ml.apply(this, arguments);
  try {
    if (M && M.hk && !M.hk.wait) { const z = p76HkPoint(), s = M.hk.status; out.push({ x: z.x, y: (z.y || 0) + 2.2, z: z.z, t: 'K', c: s === 'contested' ? '#ffd24a' : s === 'neutral' ? '#ffffff' : TEAM_COL[s === 'team' + M.myTeam ? 0 : 1] }); }
    const L = P76.lastSurv; if (L && M && M.inf && M.myTeam === 1 && L.bot && L.team !== 1 && L.bot.hp > 0) { const p = L.bot.group.position; out.push({ x: p.x, y: p.y + 2.3, z: p.z, t: 'LAST', c: '#ffd24a' }); }
  } catch (e) {}
  return out;
}; }

/* ---------- 24 SHARPSHOOTER clock */
function p76SsTick(dt) {
  const p = M.pp; if (!p || M.over) return;
  if (!p.eq) { p.eq = true; ppEquipAll(); }
  const before = Math.ceil(p.t); p.t -= dt;
  if (Math.ceil(p.t) !== before && p.t > 0 && p.t <= 3) try { tone(880, 0.08, 0.05, 'square'); } catch (e) {}
  if (p.t <= 0) { p.t = P76_SS; p.gun = ppNext(p.gun); p.n++; ppEquipAll(); const d = ARM[p.gun];
    showBanner('SHARPSHOOTER', `new gun for everyone: the ${d ? d.name : 'next one'}`); try { sfx.streak(); } catch (e) {} }
}

/* ---------- 23 CONTACT HIGH extras */
function p76InfTick(dt) {
  const I = M.inf; if (!I || I.state !== 'live' || M.over) return;
  const n = infCount();
  if (n[0] === 1 && !P76.lastSurv) {
    const en = M.entries.find(x => x.team !== 1); P76.lastSurv = en || null;
    if (en && en.isPlayer) { for (const w of WEAPONS) if (w && w.def) { w.ammo = w.magSize; w.reserve = Math.max(w.reserve, w.reserveMax || w.def.reserve || 0); } G.grenades = Math.max(G.grenades | 0, 2);
      showBanner('LAST ONE STANDING', 'full ammo · you are faster · they all know where you are'); try { sfx.streak(); } catch (e) {} }
    else if (en) { if (en.bot) { en.bot.speed = (en.bot.speed || 5) * 1.2; en.bot.p76last = true; } showBanner(`${String(en.name).toUpperCase()} IS THE LAST SURVIVOR`, M.myTeam === 1 ? 'hunt them down' : ''); }
  }
  // infected bots lunge the last metres
  for (const e of enemies) {
    if (!e.inf || e.net || !(e.hp > 0)) continue;
    if (e.p76lunge > 0) { e.p76lunge -= dt; if (e.p76lunge <= 0) { e.speed = 6.2; e.p76lcd = 3.5; } continue; }
    if ((e.p76lcd = (e.p76lcd || 0) - dt) > 0) continue;
    let d = 1e9; const ex = e.group.position.x, ez = e.group.position.z;
    if (playerAlive() && M.myTeam === 0) d = Math.hypot(P.x - ex, P.z - ez);
    for (const o of enemies) if (o.team === 0 && o.hp > 0) d = Math.min(d, Math.hypot(o.group.position.x - ex, o.group.position.z - ez));
    if (d > 2 && d < 7) { e.p76lunge = 0.55; e.speed = 10.5; }
  }
}
// LEAP: an infected player jumps higher
function p76Leap() {
  if (!M || !M.infMe) { P76.wasGround = !!P.onGround; return; }
  if (P76.wasGround && !P.onGround && P.vy > 6) P.vy += 2.6;
  P76.wasGround = !!P.onGround;
}
{ const _sp = p75Speed; p75Speed = function () { const k = _sp.apply(this, arguments); return P76.lastSurv && M && M.inf && P76.lastSurv === M.me && M.myTeam === 0 ? k * 1.2 : k; }; }

/* ---------- 28 NIGHT rule */
{ const _rr = rulesRows; rulesRows = function (rows, R) {
  _rr(rows, R);
  rows.push({ name: 'NIGHT', hint: 'Play any map after dark: a moon, long shadows, lamps glowing', t: 'toggle', get: () => !!R.night, set: v => { R.night = v; } });
}; }

/* ---------- start / leave */
{ const _sm = startMatch; startMatch = function (mode) {
  const arm = P76.rsArm; P76.rsArm = false;
  const r = _sm.apply(this, arguments);
  try {
    P76.rsQ = []; P76.rsMe = -1; P76.rsN = 0; P76.run = null; p76RsShow('');
    if (M && M.br && arm && !M.online && !(M.squad > 1)) { M.p76rs = 1; setTimeout(() => { try { if (M && M.p76rs) showMsg('RESURGENCE: die in the first three circles and you float back in'); } catch (e) {} }, 2500); }
    const R = M && M.cfg && M.cfg.rules, env = MAPS[curMap] && MAPS[curMap].env;
    if (R && R.night && M && !M.online && !M.br && env) { applyEnv(Object.assign({}, env, P76_NIGHT)); P76.night = true; }
    else if (P76.night) { if (env) applyEnv(env); P76.night = false; }
  } catch (e) { reportError(e); }
  return r;
}; }
{ const _lg = leaveGame; leaveGame = function () { p76HkClear(); p76RsShow(''); const b = $('p76Run'); if (b) b.classList.add('p76hide'); return _lg.apply(this, arguments); }; }

/* ---------- 29 zombies SPEEDRUN */
if (S.zRun === undefined) S.zRun = true; try { DEFAULTS.zRun = true; } catch (e) {}
try { SCHEMA.GAMEPLAY.push({ k: 'zRun', t: 'toggle', name: 'ZOMBIES SPEEDRUN TIMER', hint: 'A clock with a split at every story chapter, compared with your best run on that map' }); } catch (e) {}
const p76Fmt = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };
function p76RunOn() { return M && M.mode === 'zomb' && typeof ZS !== 'undefined' && !ZS.off && typeof ZS_CHAPTERS !== 'undefined' && S.zRun !== false; }
function p76RunTick(dt) {
  if (!p76RunOn()) { const b = $('p76Run'); if (b && !b.classList.contains('p76hide')) b.classList.add('p76hide'); return; }
  let R = P76.run; if (!R || R.m !== M) R = P76.run = { m: M, map: curMap, t: 0, ch: zsChapterNow(), sp: [], done: false, best: (PROG.zrun || {})[curMap] || null };
  if (!R.done && G.state === 'playing') R.t += dt;
  const c = ZS.done ? ZS_CHAPTERS.length : zsChapterNow();
  while (R.ch < c && R.sp.length < ZS_CHAPTERS.length) { R.sp.push(R.t); R.ch++; }
  if (ZS.done && !R.done) { R.done = true; while (R.sp.length < ZS_CHAPTERS.length) R.sp.push(R.t);
    PROG.zrun = PROG.zrun || {}; const b = PROG.zrun[curMap];
    if (!b || R.t < b.t) { PROG.zrun[curMap] = { t: Math.round(R.t * 10) / 10, sp: R.sp.map(x => Math.round(x * 10) / 10), d: Date.now() }; try { saveProg(); } catch (e) {} showBanner('NEW SPEEDRUN RECORD', p76Fmt(R.t)); }
    else showBanner('STORY DONE', `${p76Fmt(R.t)} · best ${p76Fmt(b.t)}`); }
  p76RunDraw(R);
}
function p76RunDraw(R) {
  let b = $('p76Run'); if (!b) { b = document.createElement('div'); b.id = 'p76Run'; document.body.appendChild(b); }
  b.classList.remove('p76hide');
  if ((P76.drawT = (P76.drawT || 0) + 1) % 6 && b.innerHTML) return;
  const best = R.best && R.best.sp || [];
  const rows = ZS_CHAPTERS.map((ch, i) => { const done = i < R.sp.length, cur = i === R.sp.length, t = done ? R.sp[i] : cur ? R.t : null, bt = best[i];
    const dl = done && bt !== undefined ? R.sp[i] - bt : null;
    return `<div class="${cur ? 'n' : done ? 'd' : ''}"><i>${i + 1}. ${ch.name}</i><i>${t === null ? (bt !== undefined ? p76Fmt(bt) : '—') : p76Fmt(t)}${dl !== null ? ` <span class="${dl <= 0 ? 'g' : 'r'}">${dl <= 0 ? '−' : '+'}${Math.abs(dl).toFixed(1)}</span>` : ''}</i></div>`; }).join('');
  b.innerHTML = `<small>SPEEDRUN${R.best ? ' · BEST ' + p76Fmt(R.best.t) : ''}</small><b>${p76Fmt(R.t)}</b>${rows}`;
}

/* ---------- 30 LAST TOKE RESURGENCE */
function p76RsOpen(B) { return B && B.phase >= 0 && B.phase < P76_RS.ph && !M.over; }
function p76RsShow(t, sub) { let b = $('p76Rs'); if (!t) { if (b) b.classList.add('p76hide'); return; } if (!b) { b = document.createElement('div'); b.id = 'p76Rs'; document.body.appendChild(b); } b.classList.remove('p76hide'); const h = `${t}<small>${sub || ''}</small>`; if (b._h !== h) { b._h = h; b.innerHTML = h; } }
function p76RsSpot(B) {
  const cs = (B.crates || []).filter(c => Math.hypot(c.x - B.cx, c.z - B.cz) < B.r * 0.75);
  const c = cs.length ? cs[(Math.random() * cs.length) | 0] : { x: B.cx, z: B.cz, y: 0 };
  return { x: c.x + rnd(-3, 3), z: c.z + rnd(-3, 3), y: c.y || 0 };
}
function p76RsTick(dt) {
  const B = M.br, open = p76RsOpen(B);
  if (!playerAlive() && G.state !== 'playing' && P76.rsMe < 0 && open) { P76.rsMe = P76_RS.me; try { sfx.ui(); } catch (e) {} }
  if (P76.rsMe >= 0) {
    if (!open) { P76.rsMe = -1; p76RsShow('RESURGENCE CLOSED', 'the cloud is past circle three'); setTimeout(() => p76RsShow(''), 2500); }
    else { P76.rsMe -= dt; p76RsShow(`REDEPLOY IN ${Math.max(0, Math.ceil(P76.rsMe))}`, 'RESURGENCE · you float back into the circle');
      if (P76.rsMe <= 0) { P76.rsMe = -1; p76RsShow(''); const s = p76RsSpot(B);
        try { G.dc = null; G.dcHold = false; respawnPlayer(); } catch (e) { reportError(e); }
        if (playerAlive()) { try { brfFloatStart(); } catch (e) {} P.x = s.x; P.z = s.z; P.y = s.y + 70; P.vx = P.vz = 0; P76.rsN++; showBanner('BACK IN', 'resurgence · float in and get your loot back'); } } }
  }
  for (let i = P76.rsQ.length - 1; i >= 0; i--) {
    const q = P76.rsQ[i]; if (!open) { P76.rsQ.splice(i, 1); continue; }
    if ((q.t -= dt) > 0) continue; P76.rsQ.splice(i, 1);
    const s = p76RsSpot(B); let e = null; try { e = spawnBot(q.en, { x: s.x, z: s.z, y: s.y }); } catch (er) {}
    if (e) { e.group.position.y = s.y + 60; e.brFloat = { tx: s.x, tz: s.z, t: 0 }; e.brTier = -1; try { botGunProfile(e, 'sidearm'); } catch (er) {} if (!e.brPuff && typeof brfPuffMesh === 'function') { e.brPuff = brfPuffMesh(); e.group.add(e.brPuff); } }
  }
}
{ const _bu = brUpdate; brUpdate = function (dt) {
  const B = M && M.br, rs = !!(M && M.p76rs && B && !M.online);
  let most = -1, place = -1;
  if (rs) { try { p76RsTick(dt); } catch (e) { reportError(e); }
    if (p76RsOpen(B) && (P76.rsQ.length || P76.rsMe >= 0)) { most = B.most || 0; B.most = 0; if (P76.rsMe >= 0 && !B.place) { place = 0; B.place = 99; } } }
  const r = _bu.apply(this, arguments);
  if (most >= 0) B.most = Math.max(most, B.most || 0);
  if (place >= 0 && B.place === 99) B.place = place;
  return r;
}; }
{ const _mk = matchBotKilled; matchBotKilled = function (e) {
  const r = _mk.apply(this, arguments);
  try { if (M && M.p76rs && M.br && !M.online && e && e.entry && !e.net && p76RsOpen(M.br) && !P76.rsQ.some(q => q.en === e.entry)) P76.rsQ.push({ en: e.entry, t: P76_RS.bot }); } catch (er) {}
  return r;
}; }
{ const _br = brlobRender; brlobRender = function (focusSel) {
  const r = _br.apply(this, arguments);
  try { if (BRLOB.net !== 'on' && BRLOB.sq === 1) { const sel = $('lobSel'), b = sel && sel.querySelector('[data-act="bl-sq+"]'), row = b && b.closest('.cod-row');
    const h = `<div class="cod-row p76rs"><small>RESURGENCE</small><b>${P76.rsOn ? 'ON' : 'OFF'}</b><span>die in the first three circles and you float back in (${P76_RS.me} s)</span><div class="arw"><button class="mini" data-act="bl-rs-" aria-label="Previous">&lsaquo;</button><button class="mini" data-act="bl-rs+" aria-label="Next">&rsaquo;</button></div></div>`;
    if (row) row.insertAdjacentHTML('afterend', h); if (focusSel && /bl-rs/.test(focusSel)) focusFirst(focusSel); } } catch (e) {}
  return r;
}; }
{ const _ba = brlobAct; brlobAct = function (act) {
  if ((act === 'bl-rs-' || act === 'bl-rs+') && typeof BRLOB !== 'undefined' && BRLOB.on) { P76.rsOn = !P76.rsOn; try { localStorage.setItem('ashfall.p76rs', P76.rsOn ? '1' : '0'); } catch (e) {} try { sfx.ui(); } catch (e) {} brlobRender('[data-act="bl-rs+"]'); return true; }
  if ((act === 'bl-start' || act === 'lob-start') && typeof BRLOB !== 'undefined' && BRLOB.on && BRLOB.net !== 'on' && BRLOB.sq === 1 && P76.rsOn) P76.rsArm = true;
  return _ba.apply(this, arguments);
}; }

/* ---------- the per-frame work */
{ const _tk = tick; tick = function (dt) {
  _tk(dt);
  try {
    if (!M || !M.def) return;
    p76RunTick(dt);
    if (G.state !== 'playing' && !(M.br && M.p76rs)) return;
    if (M.p76ss && G.state === 'playing') p76SsTick(dt);
    if (M.hk && G.state === 'playing') p76HkTick(dt);
    if (M.inf && G.state === 'playing') p76InfTick(dt);
    p76Leap();
  } catch (e) { reportError(e); }
}; }
