/* ================================================================== 1.2.184 part C: information + menus.
   19 SPOT BY SHOOTING: an enemy you hurt shows red on your minimap for 2 s (SPOTTED) and bot teammates near you learn where he is.
   20 ROOM CALLOUTS: bot teammates call where they see an enemy by the map's area names ("ENEMY IN THE KITCHEN"), max one in 7 s.
   21 SPECTATORS: "n WATCHING" in the corner while people watch you (online: presence x5.sw = the name you watch; offline: your
     dead team-mates in a mode without respawns).
   22 SNIPER GLINT in every mode (LAST TOKE's brfgGlintTick, now outside BR too).
   23 PICK-UP COMPARE: looking at a LAST TOKE floor gun shows a card: damage, fire rate, range, mag of it vs the gun you hold.
   24 (gun noise on the minimap was already in drawRadar: unsuppressed shots show for 2.5 s.)
   25 SEASONAL BACK ROOM: the menu room dresses for the time of year: SPRING (Mar-May) flower pots, SUMMER (Jun-Aug) a fan and a
     cooler, AUTUMN (Sep, Nov) fallen leaves, HALLOWEEN (Oct) glowing pumpkins and cobwebs; December keeps its holiday set.
     P84C.force = 'spring'|'summer'|'autumn'|'halloween' for pictures.
   26 LOBBY INSPECT: the squad in the lobby sometimes turns their gun over to look at it (the camo catches the lamp).
   27 (round-start voice: polish184a.js)
   28 BULLET CAM: offline, when the kill that ends the match is yours with a sniper / marksman rifle from 30 m+, the camera rides
     the bullet in slow motion before the results (any key skips; BC_OFF / S.p184Bc). window.P84C_GET. */
const P84C = { spot: new Map(), callT: -99, callSeen: new WeakMap(), sw: '', watchers: 0, force: null, season: null, sg: null, bc: null, cand: null };
if (S.p184Bc === undefined) S.p184Bc = true;
try { SCHEMA.GAMEPLAY.push({ k: 'p184Bc', t: 'toggle', name: 'BULLET CAM', hint: 'The last kill of a match with a sniper from far away rides the bullet in slow motion' }); } catch (e) {}

/* ---------- 19 SPOT */
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const r = _d.apply(this, arguments);
    try { if ((by === undefined || by === 'player') && e && e.group && M && inMatch() && !isFriend(e) && !e.p84sp) {
        P84C.spot.set(e, M.t);
        if (M.def && M.def.teams) for (const b of enemies) if (b !== e && isFriend(b) && !b.net && b.entry && Math.hypot(b.group.position.x - P.x, b.group.position.z - P.z) < 45) botRemember(b, e);
        const g = e.group.position, d = Math.hypot(g.x - P.x, g.z - P.z); if (r && WEAPONS[G.cur] && /^(sr|mr)$/.test(WEAPONS[G.cur].def.cat) && d > 30 && !M.online) {
          camera.updateMatrixWorld(); P84C.cand = { t: G.time, from: camera.position.clone(), to: new THREE.Vector3(g.x, g.y + (head ? 1.62 : 1.25), g.z), d, head: !!head }; } } } catch (er) {}
    return r;
  }; }
{ const _r = drawRadar; drawRadar = function () {
    const r = _r.apply(this, arguments);
    try { if (!S.radar || !M || !inMatch()) return r; const c = rctx, W = 140, R = 62, scale = R / 45, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
      for (const [e, t] of P84C.spot) { if (M.t - t > 2 || e.dead || !e.group || enemies.indexOf(e) < 0) { P84C.spot.delete(e); continue; }
        const dx = e.group.position.x - P.x, dz = e.group.position.z - P.z; let px = (dx * cs - dz * sn) * scale, py = (dx * sn + dz * cs) * scale; const l = Math.hypot(px, py); if (l > R) { px *= R / l; py *= R / l; }
        const k = 1 - (M.t - t) / 2; c.fillStyle = `rgba(255,60,40,${0.5 + 0.5 * k})`; c.beginPath(); c.moveTo(W / 2 + px, W / 2 + py - 5); c.lineTo(W / 2 + px + 4, W / 2 + py); c.lineTo(W / 2 + px, W / 2 + py + 5); c.lineTo(W / 2 + px - 4, W / 2 + py); c.fill(); } } catch (e) {}
    return r;
  }; }

/* ---------- 20 CALLOUTS */
function p84cArea(x, z) {
  const cfg = typeof MPD_CFG !== 'undefined' && MPD_CFG[curMap]; if (!cfg || typeof MPL_AREAS === 'undefined') return '';
  const L = MPL_AREAS[cfg.th] || MPL_AREAS.urban, P0 = PLAYRECT, gx = clamp(Math.floor((x - P0[0]) / ((P0[1] - P0[0]) / 3)), 0, 2), gz = clamp(Math.floor((z - P0[2]) / ((P0[3] - P0[2]) / 3)), 0, 2);
  const off = mplHash(curMap.length, curMap.charCodeAt(0), 41) % 9; return L[(gz * 3 + gx + off) % 9];
}
function p84cCallTick() {
  if (!M || !M.def || !M.def.teams || !inMatch() || M.t - P84C.callT < 7) return;
  for (const b of enemies) {
    if (!isFriend(b) || b.net || !b.entry || !b.tgt || b.tgt === 'P' || !b.tgt.group || b.dead) continue;
    const t = b.tgt; if (P84C.callSeen.get(t) && M.t - P84C.callSeen.get(t) < 20) continue;
    const g = t.group.position, area = p84cArea(g.x, g.z); P84C.callSeen.set(t, M.t); if (!area) continue;
    P84C.callT = M.t; p84cCall(b.name || (b.entry && b.entry.name) || 'TEAMMATE', area); return;
  }
}
function p84cCall(who, area) {
  let el = $('p84Call'); if (!el) { el = document.createElement('div'); el.id = 'p84Call'; document.body.appendChild(el); }
  el.innerHTML = `<i></i><b>${String(who).replace(/[<>&]/g, '')}</b><span>ENEMY IN ${String(area).toUpperCase().replace(/^THE /, 'THE ')}</span>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(p84cCall.t); p84cCall.t = setTimeout(() => el.classList.remove('on'), 3200);
  try { burst(0.05, 3000, 0.04, 'bandpass'); tone(1800, 0.04, 0.02, 'square'); } catch (e) {}
  P84C.calls = (P84C.calls || 0) + 1; P84C.lastCall = area;
}

/* ---------- 21 SPECTATORS */
{ const _sc = showCenter; showCenter = function (a) { try { const m = /^(?:SPECTATING|WATCHING) (.+)$/.exec(a || ''); P84C.sw = m && (G.state === 'spectate' || NET.spec) ? m[1] : ''; } catch (e) {} return _sc.apply(this, arguments); }; }
{ const _pp = p75Pres; p75Pres = function () { let o = _pp.apply(this, arguments); try { if (P84C.sw && G.state === 'spectate') { o = o || {}; o.sw = String(P84C.sw).slice(0, 24); } } catch (e) {} return o; }; }
{ const _pr = p75Read; p75Read = function (R, pr) { const r = _pr.apply(this, arguments); try { const x = pr.x5 || {}; R.p84sw = typeof x.sw === 'string' ? x.sw : ''; } catch (e) {} return r; }; }
function p84cWatchTick() {
  let n = 0;
  if (M && inMatch() && G.state === 'playing') {
    if (M.online) { try { for (const R of p75Humans()) if (R.p84sw && cleanNick(R.p84sw) === cleanNick(NET.nick)) n++; } catch (e) {} }
    else if (M.def && !M.def.respawn && M.entries) n = M.entries.filter(en => en !== M.me && en.team === M.myTeam && en.alive === false && !en.isPlayer).length;
  }
  if (window.P84_WATCH !== undefined) n = window.P84_WATCH;
  P84C.watchers = n; let el = $('p84Watch');
  if (!el && n) { el = document.createElement('div'); el.id = 'p84Watch'; document.body.appendChild(el); }
  if (el) { el.classList.toggle('on', n > 0); const h = `<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>${n} WATCHING`; if (el._h !== h) { el._h = h; el.innerHTML = h; } }
}

/* ---------- 23 PICK-UP COMPARE (LAST TOKE floor guns) */
function p84cCmpTick() {
  const it = M && M.br && typeof BRL !== 'undefined' && BRL.near && BRL.near.k === 'gun' ? BRL.near : null; let el = $('p84Cmp');
  if (!it) { if (el) el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'p84Cmp'; document.body.appendChild(el); }
  const key = it.gun + ':' + it.tier + ':' + G.cur; if (el._k !== key) { el._k = key;
    const a = ARM[it.gun], cur = WEAPONS[G.cur], sa = computeStats(a, null, true), rows = [['DAMAGE', sa.dmg, cur.dmg, 1], ['FIRE RATE', Math.round(60 / sa.interval), Math.round(60 / cur.interval), 1], ['RANGE', Math.round(sa.eff || sa.range), Math.round(cur.eff || cur.range), 1], ['MAG', sa.magSize, cur.magSize, 1]];
    const tier = typeof BRL_RAR !== 'undefined' ? BRL_RAR[it.tier] : null;
    el.innerHTML = `<div class="h"><b style="color:${tier ? tier.css : '#fff'}">${typeof brlName === 'function' ? brlName(it) : a.name}</b><small>VS ${cur.name}</small></div>` + rows.map(([n, v, c]) => { const d = Math.round(v) - Math.round(c), cl = d > 0 ? 'up' : d < 0 ? 'dn' : '';
      const mx = Math.max(v, c, 1); return `<div class="r"><span>${n}</span><i><em style="width:${(v / mx * 100).toFixed(0)}%"></em><u style="width:${(c / mx * 100).toFixed(0)}%"></u></i><b class="${cl}">${Math.round(v)}${d ? ` <small>${d > 0 ? '+' : ''}${d}</small>` : ''}</b></div>`; }).join(''); }
  el.classList.add('on');
}

/* ---------- 22 SNIPER GLINT everywhere */
function p84cGlintTick() { if (M && !M.br && inMatch() && typeof brfgGlintTick === 'function' && !G.noRender) brfgGlintTick(); }
{ const _l = leaveGame; leaveGame = function () { try { if (typeof BRFG !== 'undefined') { for (const [, s] of BRFG.glints) scene.remove(s); BRFG.glints.clear(); } P84C.spot.clear(); for (const id of ['p84Watch', 'p84Cmp', 'p84Call']) { const e = $(id); if (e) e.classList.remove('on'); } } catch (e) {} return _l.apply(this, arguments); }; }

/* ---------- 26 LOBBY INSPECT */
try { RL_IDLE.push('inspect', 'inspect'); } catch (e) {}
{ const _lt = lrTick; lrTick = function (dt) {
    try { for (const e of LR.sq || []) if (e.idle === 'inspect' && e.idleD !== 2.8 && e.idleP < 0.05) e.idleD = 2.8; } catch (er) {}
    const r = _lt.apply(this, arguments);
    try { for (const e of LR.sq || []) { if (e.idle !== 'inspect' || !e.rig) continue; const p = Math.min(1, e.idleP), k = Math.sin(p * Math.PI), turn = Math.sin(smooth(0.15, 0.85, p) * Math.PI);
        e.rig.armR.rotation.x += 0.35 * k; e.rig.armR.rotation.z -= 0.25 * k; e.rig.armL.rotation.x += 0.4 * k; e.rig.head.rotation.x += 0.35 * k; e.rig.head.rotation.y -= 0.3 * k; e.rig.torso.rotation.y -= 0.15 * k;
        if (e.rig.gun) e.rig.gun.rotation.z += 1.25 * turn; } } catch (er) {}
    return r;
  }; }

/* ---------- 25 SEASONAL BACK ROOM */
function p84cSeason() {
  if (P84C.force !== null) return P84C.force;
  const d = typeof evNow === 'function' ? evNow() : new Date(), m = d.getMonth();
  if (m === 11 || m === 0 || m === 1) return ''; if (m === 9) return 'halloween'; if (m >= 2 && m <= 4) return 'spring'; if (m >= 5 && m <= 7) return 'summer'; return 'autumn';
}
const p84cM = (c, r = 0.8, mt = 0, em) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt }); if (em) { m.emissive = new THREE.Color(em[0]); m.emissiveIntensity = em[1]; } return m; };
function p84cBuildSeason(kind) {
  const g = new THREE.Group(); g.name = 'p84season'; P84C.anim = [];
  const add = (geo, mat, x, y, z, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; };
  const cg = new THREE.Group(); cg.position.set(1.95, 0, -1.05); cg.rotation.y = -0.55; g.add(cg);   // on the counter
  if (kind === 'halloween') {
    const pk = (x, y, z, s, par) => { const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); par.add(p);
      const body = add(new THREE.SphereGeometry(0.16, 20, 14), p84cM(0xd8661a, 0.7, 0, [0x7a2a06, 0.7]), 0, 0.13, 0, p); body.scale.set(1.15, 0.85, 1.15);
      for (let i = 0; i < 6; i++) { const rib = add(new THREE.SphereGeometry(0.162, 12, 10, 0, 0.2), p84cM(0xb84e12, 0.75, 0, [0x5a1e04, 0.6]), 0, 0.13, 0, p); rib.scale.set(1.15, 0.86, 1.15); rib.rotation.y = i / 6 * TAU; }
      add(new THREE.CylinderGeometry(0.018, 0.026, 0.08, 8), p84cM(0x3a5a1a), 0, 0.28, 0, p);
      const face = new THREE.MeshBasicMaterial({ color: 0xffb33a }); const fg = new THREE.Group(); fg.position.set(0, 0.13, 0.172); p.add(fg);
      for (const s of [-1, 1]) { const e = add(new THREE.ConeGeometry(0.03, 0.04, 3), face, s * 0.06, 0.05, 0, fg); e.rotation.x = Math.PI / 2; }
      for (let i = -2; i <= 2; i++) { const t = add(new THREE.BoxGeometry(0.028, 0.02 + (i % 2 ? 0.012 : 0), 0.01), face, i * 0.032, -0.04, 0, fg); }
      const l = new THREE.PointLight(0xff8a2a, 0.6, 1.6, 2); l.position.set(0, 0.13, 0.05); p.add(l); P84C.anim.push({ k: 'flick', l, m: face });
      return p; };
    pk(0.55, 0, -3.7, 1.2, g); pk(0.95, 0, -3.95, 0.85, g); pk(0.1, 1.0, 0.05, 0.6, cg);
    const web = document.createElement('canvas'); web.width = web.height = 128; const x = web.getContext('2d'); x.strokeStyle = 'rgba(230,230,230,.55)'; x.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 128, Math.sin(a) * 128); x.stroke(); }
    for (let r = 14; r < 128; r += 15) { x.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; const rr = r + Math.sin(i * 2) * 3; i ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.stroke(); }
    const wm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(web), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    for (const [px, py, pz, ry, sx] of [[-3.3, 2.75, -5.45, 0, 1], [4.2, 2.75, -5.45, 0, -1], [-3.3, 2.75, 1.6, Math.PI / 2, 1]]) { const w = add(new THREE.PlaneGeometry(0.8, 0.8), wm, px, py, pz); w.rotation.y = ry; w.scale.x = sx; w.rotation.z = Math.PI; }
  } else if (kind === 'spring') {
    const pot = (x, y, z, s, par, col) => { const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); par.add(p);
      add(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 16), p84cM(0x9a4a2a), 0, 0.09, 0, p); add(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16), p84cM(0x3a2a1a), 0, 0.18, 0, p);
      for (let i = 0; i < 5; i++) { const a = i * 1.3, h = 0.18 + (i % 3) * 0.06; const st = add(new THREE.CylinderGeometry(0.005, 0.006, h, 5), p84cM(0x3a7a2a), Math.cos(a) * 0.04, 0.18 + h / 2, Math.sin(a) * 0.04, p);
        const f = new THREE.Group(); f.position.set(Math.cos(a) * 0.04, 0.18 + h, Math.sin(a) * 0.04); p.add(f); add(new THREE.SphereGeometry(0.016, 8, 6), p84cM(0xffd84a), 0, 0, 0, f);
        for (let j = 0; j < 6; j++) { const pt = add(new THREE.SphereGeometry(0.02, 8, 6), p84cM(col), Math.cos(j) * 0.024, 0, Math.sin(j) * 0.024, f); pt.scale.set(1, 0.35, 0.6); pt.rotation.y = -j; }
        P84C.anim.push({ k: 'sway', o: f, ph: i }); }
      return p; };
    pot(0.6, 0, -3.7, 1.3, g, 0xff8ab0); pot(1.0, 0, -3.95, 1.0, g, 0xb08aff); pot(0.12, 1.0, 0.05, 0.7, cg, 0xfff2f2);
  } else if (kind === 'summer') {
    const fan = new THREE.Group(); fan.position.set(0.7, 0, -3.8); fan.rotation.y = 0.5; g.add(fan);
    add(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 20), p84cM(0x222222, 0.5), 0, 0.02, 0, fan); add(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 8), p84cM(0x9a9a9a, 0.3, 0.8), 0, 0.47, 0, fan);
    const head = new THREE.Group(); head.position.set(0, 0.95, 0); fan.add(head); add(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), p84cM(0x2a2a2a, 0.5), 0, 0, -0.05, head).rotation.x = Math.PI / 2;
    const cage = add(new THREE.TorusGeometry(0.2, 0.008, 6, 32), p84cM(0xbababa, 0.3, 0.8), 0, 0, 0.05, head); const bl = new THREE.Group(); bl.position.z = 0.04; head.add(bl);
    for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.z = i / 3 * TAU; bl.add(h); const b = add(new THREE.BoxGeometry(0.07, 0.17, 0.006), p84cM(0x5ac8ff, 0.4), 0, 0.09, 0, h); b.rotation.y = 0.4; }
    P84C.anim.push({ k: 'spin', o: bl }, { k: 'osc', o: head });
    const cool = new THREE.Group(); cool.position.set(1.05, 0, -3.5); cool.rotation.y = -0.3; g.add(cool);
    add(new THREE.BoxGeometry(0.45, 0.3, 0.3), p84cM(0x2a7ad8, 0.6), 0, 0.15, 0, cool); add(new THREE.BoxGeometry(0.47, 0.06, 0.32), p84cM(0xf2f2f2, 0.6), 0, 0.33, 0, cool); add(new THREE.BoxGeometry(0.3, 0.025, 0.04), p84cM(0xdddddd), 0, 0.37, 0, cool);
    const sg = new THREE.Group(); sg.position.set(0.15, 1.01, 0.1); cg.add(sg); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 18), p84cM(0x111111, 0.1, 0.5), s * 0.04, 0, 0, sg).rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(0.02, 0.006, 0.006), p84cM(0x111111), 0, 0, 0, sg);
  } else if (kind === 'autumn') {
    const cols = [0xc8501a, 0xd88a1a, 0x9a3a14, 0xb8701a, 0x7a5a1a], geo = new THREE.CircleGeometry(0.05, 6); geo.scale(1, 1.6, 1);
    const ms = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide })); const R = mdRand(184);
    for (let i = 0; i < 120; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * 1.4, m = add(geo, ms[i % ms.length], 0.6 + Math.cos(a) * rr, 0.004 + R() * 0.01, -3.4 + Math.sin(a) * rr * 0.8); m.rotation.set(-Math.PI / 2 + (R() - 0.5) * 0.4, 0, R() * TAU); }
    for (let i = 0; i < 6; i++) { const m = add(geo, ms[i % ms.length], 0.6 + (R() - 0.5) * 2, 2.6, -3.4 + (R() - 0.5) * 1.5); P84C.anim.push({ k: 'fall', o: m, ph: R() * 10, x0: m.position.x }); }
    const gourd = add(new THREE.SphereGeometry(0.07, 14, 10), p84cM(0xd8661a, 0.7), 0.12, 1.06, 0.05, cg); gourd.scale.set(1.1, 0.8, 1.1);
  }
  g.traverse(o => o.layers.set(MD_L)); MD.g.add(g); P84C.sg = g; P84C.season = kind;
}
function p84cSeasonTick(dt) {
  if (!P84C.sg) return; const t = (P84C.st = (P84C.st || 0) + dt);
  for (const a of P84C.anim) {
    if (a.k === 'flick') { a.l.intensity = 0.45 + Math.sin(t * 13 + Math.sin(t * 7)) * 0.12 + (Math.random() < 0.03 ? -0.2 : 0); }
    else if (a.k === 'sway') a.o.rotation.z = Math.sin(t * 1.2 + a.ph) * 0.08;
    else if (a.k === 'spin') a.o.rotation.z += dt * 18;
    else if (a.k === 'osc') a.o.rotation.y = Math.sin(t * 0.5) * 0.7;
    else if (a.k === 'fall') { const y = 2.6 - ((t * 0.25 + a.ph) % 1) * 2.6; a.o.position.y = y; a.o.position.x = a.x0 + Math.sin(t * 1.5 + a.ph) * 0.15; a.o.rotation.z += dt * 2; }
  }
}
{ const _md = mdTick; mdTick = function (dt) {
    const r = _md.apply(this, arguments);
    try { if (MD.built && MD.g && !MD.failed) { const k = p84cSeason();
        if (k !== P84C.season) { if (P84C.sg) { MD.g.remove(P84C.sg); P84C.sg = null; } P84C.season = k; if (k) p84cBuildSeason(k); }
        if (P84C.sg) { P84C.sg.visible = !!MD.on || !!MD.lob; if (P84C.sg.visible) p84cSeasonTick(dt || 0.016); } } } catch (e) { reportError(e); P84C.season = P84C.season || 'x'; }
    return r;
  }; }

/* ---------- 28 BULLET CAM */
{ const _em = endMatch; endMatch = function (winner) {
    const c = P84C.cand;
    if (c && !P84C.bc && !M.over && !M.online && S.p184Bc && !window.BC_OFF && !G.noRender && G.time - c.t < 0.6) {
      P84C.cand = null; const args = arguments, self = this;
      P84C.bc = { t: 0, T: 1.2 + Math.min(0.9, c.d / 120), c, done: () => _em.apply(self, args), hit: false };
      if (!P84C.bm) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.03, 10), p84cM(0xc89a4a, 0.25, 0.9)); b.rotation.x = Math.PI / 2; g.add(b);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.014, 10), p84cM(0xb87a3a, 0.3, 0.9)); tip.rotation.x = -Math.PI / 2; tip.position.z = -0.022; g.add(tip);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.004, 0.6, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.35, depthWrite: false })); tr.rotation.x = Math.PI / 2; tr.position.z = 0.32; g.add(tr);
        P84C.bm = g; }
      scene.add(P84C.bm); document.body.classList.add('p84bc'); try { viewmodel.visible = false; } catch (e) {}
      try { tone(180, 1.2, 0.05, 'sine', 90); burst(1.4, 500, 0.05, 'lowpass'); } catch (e) {}
      mouseDown = false; return;
    }
    return _em.apply(this, arguments);
  }; }
function p84cBcEnd() { const b = P84C.bc; if (!b) return; P84C.bc = null; scene.remove(P84C.bm); document.body.classList.remove('p84bc'); try { viewmodel.visible = true; } catch (e) {} b.done(); }
function p84cBcStep(dt) {
  const b = P84C.bc, c = b.c; b.t += dt; const u = clamp(b.t / b.T, 0, 1), e = u < 0.82 ? u / 0.82 * 0.97 : 0.97 + (u - 0.82) / 0.18 * 0.03;
  const dir = new THREE.Vector3().subVectors(c.to, c.from).normalize(), pos = new THREE.Vector3().lerpVectors(c.from, c.to, e);
  P84C.bm.position.copy(pos); P84C.bm.lookAt(c.to); P84C.bm.rotateZ(b.t * 20);
  const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.05 + 0.08 * (1 - e));
  camera.position.copy(pos).addScaledVector(dir, -0.16 - 0.3 * (1 - e)).add(side); camera.position.y += 0.03; camera.lookAt(pos.clone().addScaledVector(dir, 0.6)); camera.updateMatrixWorld();
  if (u >= 1 && !b.hit) { b.hit = true; b.hold = 0.55; try { chunks('blood', c.to, 22, 3.5, 0.8); puff(c.to.x, c.to.y, c.to.z, { color: 0x8a1010, size: 0.3, grow: 1, life: 0.6, op: 0.7 }); sfx.flesh(); sfx.hit(c.head); } catch (er) {} }
  if (b.hit) { b.hold -= dt; if (b.hold <= 0) p84cBcEnd(); }
}
{ const _rf = renderFrame; renderFrame = function () { if (P84C.bc) { try { viewmodel.visible = false; } catch (e) {} } return _rf.apply(this, arguments); }; }
addEventListener('keydown', e => { if (P84C.bc && P84C.bc.t > 0.3 && !e.repeat) { P84C.bc.t = P84C.bc.T; } }, true);
{ const _t = tick; tick = function (dt) {
    if (P84C.bc) { try { p84cBcStep(Math.min(dt, 0.1)); } catch (e) { reportError(e); p84cBcEnd(); } return; }
    const r = _t.apply(this, arguments);
    try { if (M && inMatch()) { p84cCallTick(); p84cGlintTick(); p84cCmpTick(); } if ((P84C.wT = (P84C.wT || 0) - dt) <= 0) { P84C.wT = 0.5; p84cWatchTick(); } } catch (e) { if (!P84C.err) { P84C.err = 1; reportError(e); } }
    return r;
  }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p84Call{position:fixed;left:18px;top:42%;z-index:45;display:flex;align-items:center;gap:8px;padding:6px 12px 6px 8px;background:linear-gradient(90deg,rgba(10,14,12,.8),rgba(10,14,12,0));border-left:3px solid #3ab8ff;font:600 12px/1.2 var(--fh,sans-serif);letter-spacing:.12em;color:#fff;opacity:0;transform:translateX(-12px);transition:opacity .25s,transform .25s;pointer-events:none}
#p84Call.on{opacity:1;transform:none}#p84Call i{width:8px;height:8px;background:#ff5a3a;transform:rotate(45deg)}#p84Call b{color:#7cc8ff}#p84Call span{opacity:.95}
#p84Watch{position:fixed;right:18px;top:170px;z-index:45;display:none;align-items:center;gap:6px;font:700 11px/1 var(--fh,sans-serif);letter-spacing:.18em;color:#fff;background:rgba(0,0,0,.45);padding:5px 9px;border-radius:3px;pointer-events:none}
#p84Watch.on{display:flex}#p84Watch svg{width:16px;height:16px;color:#7dff9a}body.hcore #p84Watch{display:none}
#p84Cmp{position:fixed;left:calc(50% + 120px);top:calc(50% - 40px);z-index:46;width:230px;padding:10px 12px;background:rgba(8,12,10,.82);border:1px solid rgba(255,255,255,.12);border-left:3px solid #7dff9a;font:600 11px/1.2 var(--fh,sans-serif);letter-spacing:.08em;color:#fff;opacity:0;transition:opacity .15s;pointer-events:none}
#p84Cmp.on{opacity:1}#p84Cmp .h{margin-bottom:6px}#p84Cmp .h b{display:block;font-size:14px}#p84Cmp .h small{opacity:.6;font-size:10px}
#p84Cmp .r{display:grid;grid-template-columns:70px 1fr 54px;align-items:center;gap:6px;margin:4px 0}#p84Cmp .r span{opacity:.7;font-size:10px}
#p84Cmp .r i{position:relative;height:6px;background:rgba(255,255,255,.08)}#p84Cmp .r em{position:absolute;left:0;top:0;bottom:0;background:#7dff9a;opacity:.8}#p84Cmp .r u{position:absolute;left:0;top:-2px;bottom:-2px;border-right:2px solid #fff}
#p84Cmp .r b{text-align:right}#p84Cmp .r b.up small{color:#7dff9a}#p84Cmp .r b.dn small{color:#ff6a5a}
body.p84bc #hud,body.p84bc #cross,body.p84bc #radar,body.p84bc [id^=tac],body.p84bc #hcCmp,body.p84bc #p84Mount{visibility:hidden!important}
body.p84bc::after{content:'BULLET CAM';position:fixed;left:50%;bottom:9%;transform:translateX(-50%);font:800 20px/1 var(--fh,sans-serif);letter-spacing:.5em;color:#fff;text-shadow:0 2px 10px #000;z-index:60}
body.p84bc::before{content:'';position:fixed;inset:0;z-index:59;pointer-events:none;box-shadow:inset 0 0 220px 60px rgba(0,0,0,.75)}`;
  document.head.appendChild(st);
})();
window.P84C_GET = () => P84C;
// 1.2.185: leaving while the bullet cam rides never ends the next match (same rule as the LAST TOKE dance)
{ const _l = leaveGame; leaveGame = function () { if (P84C.bc) { try { scene.remove(P84C.bm); } catch (e) {} P84C.bc = null; document.body.classList.remove('p84bc'); try { viewmodel.visible = true; } catch (e) {} } return _l.apply(this, arguments); }; }
