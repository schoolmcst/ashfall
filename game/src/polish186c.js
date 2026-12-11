/* ================================================================== 1.2.186 part C: sound + match flow.
   15 MUFFLED THROUGH WALLS: sounds with a wall between you and them come through dull (low-pass).
   16 LOW HEALTH: under 25 hp the world goes dull and you breathe hard.
   17 YOUR VOICE: your soldier calls out (built-in voices): RELOADING, FRAG OUT, LAST MAG, GOT ONE (setting YOUR CALLOUTS).
   18 DEATH: a low hum and a slow heartbeat, the world muffled for a moment.
   25 FINAL KILL SLOW MOTION: the kill that ends an offline match plays in slow motion for a moment (not when the bullet cam
      plays it). SLO_OFF turns it off (run.js / mp_lib set it unless SLO_ON).
   26 TAKE THEIR GUN: in offline MP matches an enemy's gun stays where they fell for 20 s; hold USE over it to swap it in
      for this life (pistols replace your secondary). Your grenades and the other gun's ammo stay.
   27 FLASHLIGHT GIVES YOU AWAY: on night maps bots that your flashlight shines on know where you are.
   28 REVENGE (kill the one who killed you last) and SAVIOUR (kill someone shooting your team-mate) +50.
   29 MATCH POINT MUSIC: a tense pulse under everything while one team is close to winning.
   30 PERSONAL TIPS: loading screens tell you what kills you most ("You die most to shotguns ...").
   window.P86C_GET. */
const P86C = { dead: 0, breathT: 0, sayT: -99, slo: null, drops: [], grab: null, grabT: 0, nem: null, mpT: 0, mpB: 0, flT: 0, voice: null, lastSay: '' };
if (S.p186Vox === undefined) S.p186Vox = true;
if (S.p186Muffle === undefined) S.p186Muffle = true;
if (S.p186Slo === undefined) S.p186Slo = true;
if (S.p186Grab === undefined) S.p186Grab = true;
try {
  SCHEMA.GAMEPLAY.push({ k: 'p186Vox', t: 'toggle', name: 'YOUR CALLOUTS', hint: 'Your soldier says RELOADING, FRAG OUT, LAST MAG...' });
  SCHEMA.GAMEPLAY.push({ k: 'p186Muffle', t: 'toggle', name: 'MUFFLED THROUGH WALLS', hint: 'Sounds behind walls come through dull' });
  SCHEMA.GAMEPLAY.push({ k: 'p186Slo', t: 'toggle', name: 'FINAL KILL SLOW MOTION', hint: 'The last kill of an offline match plays in slow motion' });
  SCHEMA.GAMEPLAY.push({ k: 'p186Grab', t: 'toggle', name: 'TAKE ENEMY GUNS', hint: 'Hold USE over a fallen enemy\'s gun to take it (offline)' });
} catch (e) {}

/* ---------- 15 occlusion, 16 low health, 18 death: one low-pass on each sound */
{ const _a = at; at = function (x, z, ref, y) {
    const o = _a.apply(this, arguments);
    try { if (S.p186Muffle && M && inMatch() && G.state !== 'menu') { const d = Math.hypot(x - listener.x, z - listener.z);
      if (d > 3 && d < 70) { const sy = typeof y === 'number' ? y : P.y; if (!gridClear(listener.x, listener.z, x, z, P.y, sy)) o.occ = 1; } } } catch (e) {}
    return o;
  }; }
{ const _o = outNode; outNode = function (o) {
    const n = _o.apply(this, arguments);
    try {
      let f = 0;
      if (o && o.occ) f = 650;
      if (P86C.dead > 0) f = f ? Math.min(f, 420) : 420;
      else if (M && inMatch() && G.state === 'playing' && G.health < 25 && G.health > 0 && !(o && o.bus === 'amb')) f = f ? Math.min(f, 900) : 1300;
      if (!f || !actx) return n;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 0.5; lp.connect(n); return lp;
    } catch (e) { return n; }
  }; }
function p86cBreath(dt) {
  if (!(M && inMatch() && G.state === 'playing' && G.health < 25 && G.health > 0)) { P86C.breathT = 0; return; }
  P86C.breathT -= dt; if (P86C.breathT > 0) return; P86C.breathT = 1.25 + (G.health / 25) * 0.6;
  try { burst(0.5, 520, 0.06, 'bandpass'); burst(0.6, 380, 0.05, 'bandpass', { delay: 0.6 }); } catch (e) {}
}
{ const _d = die; die = function () {
    try { if (M && inMatch() && !M.over) {
      P86C.dead = 2.4;
      try { tone(62, 2.4, 0.12, 'sine', 48); for (const t of [0.15, 0.4, 1.4, 1.65]) tone(52, 0.18, t < 1 ? 0.2 : 0.14, 'sine', 38, { delay: t }); } catch (e) {}
      const k = G.killer; if (k && k.entry) P86C.nem = k.entry;   // 28 REVENGE
      const gid = k && (k.gunId || (k.entry && k.entry.loadout && k.entry.loadout.p)), cat = gid && ARM[gid] ? ARM[gid].cat : typeof k === 'string' ? 'boom' : '';   // 30 TIPS
      if (cat && !M.online) { PROG.p86d = PROG.p86d || {}; PROG.p86d[cat] = (PROG.p86d[cat] || 0) + 1; PROG.p86d.n = (PROG.p86d.n || 0) + 1; if (PROG.p86d.n % 3 === 0) saveProg(); }
      if (P86C.grab) { P86C.grab = null; P86C.grabT = 0; }
    } } catch (e) {}
    return _d.apply(this, arguments);
  }; }

/* ---------- 17 YOUR VOICE */
function p86cSay(txt, chance, gap) {
  if (!S.p186Vox || G.noRender || !M || !inMatch() || M.mode === 'camp' || G.bench) return;
  if (Math.random() > (chance === undefined ? 1 : chance) || G.time - P86C.sayT < (gap || 4)) return;
  P86C.sayT = G.time; P86C.lastSay = txt;
  try {
    if (!window.speechSynthesis || speechSynthesis.speaking) return;
    if (!P86C.voice) { const V = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (V.length) P86C.voice = V.find(v => /male|david|daniel|alex|fred/i.test(v.name)) || V[0]; }
    const u = new SpeechSynthesisUtterance(txt); if (P86C.voice) u.voice = P86C.voice; u.rate = 1.2; u.pitch = 0.82; u.volume = clamp(((S.master !== undefined ? S.master : 80) / 100) * 0.55, 0, 1);
    speechSynthesis.speak(u);
  } catch (e) {}
}
{ const _s = startReload; startReload = function () { const was = G.reloading; const r = _s.apply(this, arguments); try { if (!was && G.reloading) { const w = WEAPONS[G.cur]; if (w.reserve <= w.magSize && w.reserve > 0) p86cSay('Last mag!', 0.8, 3); else p86cSay(['Reloading!', 'Changing mag!', 'Reloading, cover me!'][Math.random() * 3 | 0], 0.4, 6); } } catch (e) {} return r; }; }
{ const _g = throwGrenade; throwGrenade = function () { const n0 = G.grenades; const r = _g.apply(this, arguments); try { if (G.grenades < n0) p86cSay(G.equip === 'frag' || G.equip === 'semtex' ? 'Frag out!' : G.equip === 'smoke' || G.equip === 'hotbox' ? 'Smoke out!' : 'Throwing!', 0.85, 2); } catch (e) {} return r; }; }

/* ---------- 25 FINAL KILL SLOW MOTION */
{ const _em = endMatch; endMatch = function (winner) {
    if (P86C.slo) return;
    try {
      const bc = typeof P84C !== 'undefined' && P84C.cand && S.p184Bc && !window.BC_OFF && G.time - P84C.cand.t < 0.6;
      if (!window.SLO_OFF && S.p186Slo && M && !M.over && !M.online && !G.noRender && !G.bench && inMatch() && !bc && G.time - (G.lastKillT || -9) < 0.5 && G.state === 'playing') {
        P86C.slo = { t: 0, t0: performance.now(), args: arguments, self: this, run: _em }; document.body.classList.add('p86slo');
        try { tone(90, 1.5, 0.1, 'sine', 40); burst(1.2, 300, 0.08, 'lowpass'); } catch (e) {}
        return;
      }
    } catch (e) {}
    return _em.apply(this, arguments);
  }; }
function p86cSloEnd() { const s = P86C.slo; if (!s) return; P86C.slo = null; document.body.classList.remove('p86slo'); if (M && !M.over) s.run.apply(s.self, s.args); }

/* ---------- 26 TAKE THEIR GUN */
function p86cGrabOk() { return S.p186Grab && M && M.def && inMatch() && !M.online && !M.br && !M.hh && !M.ph && !M.oic && !M.hso && !M.infMe && !['gun', 'zomb', 'camp', 'range', 'kf', 'knife', 'ss', 'inf', 'surv', 'gf', 'hk'].includes(M.mode); }
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const r = _d.apply(this, arguments);
    try { if (r === true && e && e.entry && !e.net && !e.zombie && e.gunId && ARM[e.gunId] && p86cGrabOk() && !isFriend(e)) {
      const dd = dying.find(q => q.e === e), go = dd && dd.rd && dd.rd.gun ? dd.rd.gun.o : null;
      P86C.drops.push({ x: e.group.position.x, z: e.group.position.z, y: e.group.position.y, id: e.gunId, atts: e.atts, t: G.time, o: go });
      while (P86C.drops.length > 8) P86C.drops.shift();
    } } catch (er) {}
    return r;
  }; }
function p86cGrabTick(dt) {
  const el = $('p86Grab');
  P86C.drops = P86C.drops.filter(d => G.time - d.t < 20);
  let best = null, bd = 1.7;
  if (G.state === 'playing' && p86cGrabOk() && playerAlive()) for (const d of P86C.drops) {
    const x = d.o && d.o.parent ? d.o.position.x : d.x, z = d.o && d.o.parent ? d.o.position.z : d.z, dist = Math.hypot(x - P.x, z - P.z);
    const cls = G.equipped || {}; if (dist < bd && d.id !== cls.p && d.id !== cls.s) { best = d; bd = dist; }
  }
  P86C.grab = best;
  if (!best) { P86C.grabT = 0; if (typeof P86 !== 'undefined') P86.grabK = 0; if (el && el._on) { el._on = false; el.classList.remove('on'); } return; }
  const held = kb('use') || (typeof pad !== 'undefined' && pad.use);
  P86C.grabT = held ? P86C.grabT + dt : 0; if (typeof P86 !== 'undefined') P86.grabK = Math.min(1, P86C.grabT / 0.5);
  const d = p86El('p86Grab'); if (!d._on) { d._on = true; d.classList.add('on'); }
  const txt = `HOLD ${usingPad() ? actName('use') : '[' + actName('use') + ']'} TO TAKE THE ${ARM[best.id].name}`; if (d.textContent !== txt) d.textContent = txt;
  if (P86C.grabT >= 0.5) p86cTake(best);
}
function p86cTake(d) {
  P86C.grabT = 0; if (typeof P86 !== 'undefined') P86.grabK = 0;
  const cls = G.equipped || {}, sec = ARM[d.id].cat === 'pi', keep = sec ? 0 : 1, kw = WEAPONS[keep], ka = kw ? kw.ammo : 0, kr = kw ? kw.reserve : 0, nades = G.grenades;
  const nc = Object.assign({}, cls); delete nc.only; delete nc.factory; if (sec) nc.s = d.id; else nc.p = d.id;
  equipClass(nc);
  try { if (WEAPONS[keep] && kw && WEAPONS[keep].def.id === kw.def.id) { WEAPONS[keep].ammo = ka; WEAPONS[keep].reserve = kr; } } catch (e) {}
  G.grenades = nades; if (sec) try { switchWeapon(1); } catch (e) {}
  P86C.drops.splice(P86C.drops.indexOf(d), 1); if (d.o && d.o.parent) d.o.parent.remove(d.o);
  try { sfx.reload(); tone(320, 0.08, 0.06, 'square'); showMsg('TOOK THE ' + ARM[d.id].name); } catch (e) {}
  P86C.took = d.id;
}

/* ---------- 27 FLASHLIGHT GIVES YOU AWAY */
function p86cFlash(dt) {
  if ((P86C.flT -= dt) > 0) return; P86C.flT = 0.5;
  if (typeof P77B === 'undefined' || !P77B.spot || !P77B.spot.parent || !(P77B.spot.intensity > 0) || !inMatch() || G.state !== 'playing') return;
  const fx = -Math.sin(P.yaw) * Math.cos(P.pitch), fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * Math.cos(P.pitch);
  for (const e of enemies) {
    if (!e.entry || e.net || isFriend(e) || e.tgt) continue;
    const dx = e.group.position.x - P.x, dy = e.group.position.y + 1.4 - (P.y + (P.eye || 1.6)), dz = e.group.position.z - P.z, d = Math.hypot(dx, dy, dz);
    if (d > 30 || d < 1) continue;
    if ((dx * fx + dy * fy + dz * fz) / d < Math.cos(0.42)) continue;
    let los = true; try { los = gridClear(P.x, P.z, e.group.position.x, e.group.position.z, P.y, e.group.position.y); } catch (er) {}
    if (los && Math.random() < 0.6) { botRemember(e, 'P'); P86C.lit = (P86C.lit || 0) + 1; }
  }
}

/* ---------- 28 REVENGE / SAVIOUR */
{ const _bs = botShoot; botShoot = function (e, t, dist) { try { if (t && t !== 'P' && typeof t === 'object' && t.entry && M && M.def && M.def.teams && t.team === M.myTeam) e._p86sv = G.time; } catch (er) {} return _bs.apply(this, arguments); }; }
{ const _k = onKill; onKill = function (e, head, boom, bonusOnly) {
    const r = _k.apply(this, arguments);
    try { if (!bonusOnly && e && M && M.mode !== 'zomb') { const tags = [];
      if (P86C.nem && e.entry === P86C.nem) { tags.push('REVENGE'); P86C.nem = null; }
      if (e._p86sv && G.time - e._p86sv < 3) tags.push('SAVIOUR');
      if (tags.length) { G.score += 50 * tags.length; if (typeof p86AddTags === 'function') p86AddTags(tags); try { tone(660, 0.1, 0.06, 'triangle'); tone(990, 0.14, 0.06, 'triangle', 0, { delay: 0.09 }); } catch (er) {} P86C.lastBonus = tags.slice(); }
      if (Math.random() < 0.3) p86cSay(head ? ['Headshot!', 'Got him!'][Math.random() * 2 | 0] : ['Got one!', 'Enemy down!', 'Target down!'][Math.random() * 3 | 0], 1, 5);
    } } catch (er) {}
    return r;
  }; }

/* ---------- 29 MATCH POINT MUSIC */
function p86cMp(dt) {
  const on = M && inMatch() && !M.over && G.state !== 'menu' && typeof P10 !== 'undefined' && P10.mp && Object.keys(P10.mp).some(k => P10.mp[k]);
  P86C.mpOn = !!on; if (!on) return;
  P86C.mpT -= dt; if (P86C.mpT > 0) return; P86C.mpT = 0.5; P86C.mpB++;
  try { tone(55, 0.42, 0.07, 'sine', 50, { bus: 'amb' }); if (P86C.mpB % 2) burst(0.04, 7000, 0.02, 'highpass', { bus: 'amb' }); if (P86C.mpB % 8 === 0) tone(110, 1.6, 0.025, 'sawtooth', 104, { bus: 'amb' }); } catch (e) {}
}

/* ---------- 30 PERSONAL TIPS */
{ const _p = ptTips; ptTips = function () {
    const out = _p.apply(this, arguments);
    try { const d = PROG.p86d; if (d && d.n >= 8) { let top = null; for (const k in d) if (k !== 'n' && (!top || d[k] > d[top])) top = k;
      const share = d[top] / d.n, pct = Math.round(share * 100);
      const T = { sg: `You die most to shotguns (${pct}%): keep them at range and check corners before you walk past`, smg: `SMGs get you most (${pct}%): fight them from further away and let them come round corners into you`,
        ar: `Rifles get you most (${pct}%): use cover between fights and do not stand in long sight lines`, sr: `Snipers get you most (${pct}%): cross open lanes fast, smoke them, or go round`,
        mr: `Marksman rifles get you most (${pct}%): cross open lanes fast and close the gap in cover`, lmg: `LMGs get you most (${pct}%): flank them, they turn slowly`, pi: `Pistols get you most (${pct}%): you may be reloading too early in close fights`,
        boom: `Explosions get you most (${pct}%): spread out and move when you hear a grenade bounce`, la: `Launchers get you most (${pct}%): keep a wall behind you, not open ground` };
      if (top && share > 0.25 && T[top]) out.unshift(T[top]); } } catch (e) {}
    return out;
  }; }

/* ---------- tick: slow motion wraps everything else */
{ const _t = tick; tick = function (dt) {
    let r;
    if (P86C.slo) { const s = P86C.slo; s.t = Math.max(s.t, (performance.now() - s.t0) / 1000); r = _t.call(this, dt * 0.25); if (s.t >= 1.4) p86cSloEnd(); }
    else r = _t.apply(this, arguments);
    try { const d = Math.min(dt || 0, 0.1); P86C.dead = Math.max(0, P86C.dead - d); p86cBreath(d); p86cGrabTick(d); p86cFlash(d); p86cMp(d); } catch (e) { if (!P86C.err) { P86C.err = 1; reportError(e); } }
    return r;
  }; }
addEventListener('keydown', e => { if (P86C.slo && P86C.slo.t > 0.25 && !e.repeat) P86C.slo.t = 9; }, true);
{ const _l = leaveGame; leaveGame = function () {
    try { if (P86C.slo) { P86C.slo = null; document.body.classList.remove('p86slo'); } P86C.drops.length = 0; P86C.grab = null; P86C.dead = 0; P86C.nem = null; const g = $('p86Grab'); if (g) { g._on = false; g.classList.remove('on'); } } catch (e) {}
    return _l.apply(this, arguments);
  }; }
{ const _s = startMatch; startMatch = function () { try { P86C.drops.length = 0; P86C.nem = null; P86C.slo = null; document.body.classList.remove('p86slo'); } catch (e) {} return _s.apply(this, arguments); }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p86Grab{position:fixed;left:50%;top:calc(50% + 58px);transform:translateX(-50%);z-index:42;pointer-events:none;opacity:0;transition:opacity .15s;padding:5px 12px;background:rgba(8,12,10,.72);border-left:3px solid #7dff9a;font:700 13px/1.2 var(--fb,system-ui);letter-spacing:.06em;color:#eaffef;white-space:nowrap}
#p86Grab.on{opacity:1}
body.p86slo canvas{filter:saturate(.75) contrast(1.08)}
body.p86slo::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:37;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.45) 100%)}`;
  document.head.appendChild(st);
})();
window.P86C_GET = () => P86C;
