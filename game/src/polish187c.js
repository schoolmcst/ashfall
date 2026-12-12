/* ================================================================== 1.2.187 Part C: info + sound + flow.
   13 GRENADE ARC+: the dotted path (it was there) now marks every bounce with a small ring and turns red when the grenade
      would land near you.
   14 FIRST BLOOD: banner + voice for the first kill of a match (+50 when it is yours), a feed line when someone else gets it.
   15 LEAD CALLS: "LEAD TAKEN" / "LEAD LOST" / "SCORES TIED" in team and free-for-all modes (voice + small banner).
   16 TIME CALLS: "TWO MINUTES" and "THIRTY SECONDS" left (voice + the clock flashes at two minutes too).
   17 LAST ENEMY: in no-respawn modes the last enemy alive pulses on the radar after 20 s.
   18 MATCH STATS in the pause menu: kills, deaths, K/D, accuracy, headshots, best streak, longest kill.
   26 SILENCED ROUNDS: a suppressed bot's miss makes a quiet zip instead of a loud crack.
   27 TEAM-MATE RELOAD CALLS: bot team-mates near you shout "Reloading!" when they change mags in a fight
      (and "Covering!" when you reload: polish187a).
   28 HIT SOUNDS ON GEAR: a shot that rings off a helmet sparks and pings; body hits puff vest fibres.
   29 IDLE WARNING (online): 60 s without input -> a 15 s countdown, then back to the menu so the slot frees up.
   Setting: ANNOUNCER CALLS (S.p187Ann). window.P87C_GET. */
const P87C = { fb: false, lead: 0, leadT: 0, tc: {}, last: null, lastT: 0, idle: 0, afk: 0, afkOn: false, stealth: false, bounces: [], close: false, relSay: 0, gear: 0, ann: [] };
if (S.p187Ann === undefined) S.p187Ann = true;
try { SCHEMA.AUDIO.push({ k: 'p187Ann', t: 'toggle', name: 'ANNOUNCER CALLS', hint: 'FIRST BLOOD, LEAD TAKEN / LOST, two minutes and thirty seconds left' }); } catch (e) { try { SCHEMA.GAMEPLAY.push({ k: 'p187Ann', t: 'toggle', name: 'ANNOUNCER CALLS', hint: 'FIRST BLOOD, LEAD TAKEN / LOST, two minutes and thirty seconds left' }); } catch (er) {} }
function p87cEl(id, html, par) { let d = $(id); if (!d) { d = document.createElement('div'); d.id = id; if (html) d.innerHTML = html; (par || document.body).appendChild(d); } return d; }
function p87cMpOk() { return !!(M && inMatch() && M.def && M.mode !== 'range' && M.mode !== 'camp' && M.mode !== 'zomb' && !M.hh && !(M.br && M.br.phase < 0) && !M.ph && !(G.holdT > 0)); }

/* ---------- announcer (built-in voice) */
function p87cAnn(text, banner, sub) {
  P87C.ann.push(text);
  if (banner && !G.noRender) { const d = p87cEl('p87cAnn'); d.innerHTML = `<b>${banner}</b>${sub ? `<small>${sub}</small>` : ''}`; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); clearTimeout(d._t); d._t = setTimeout(() => d.classList.remove('on'), 2400); }
  try { tone(523, 0.09, 0.07, 'triangle'); tone(784, 0.12, 0.06, 'triangle', 0, { delay: 0.08 }); } catch (e) {}
  if (!S.p187Ann || G.noRender) return;
  try { if (!window.speechSynthesis) return; if (speechSynthesis.speaking) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.98; u.pitch = 0.7;
    u.volume = clamp(((S.master !== undefined ? S.master : 80) / 100) * 0.85, 0, 1);
    try { const v = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (v.length) u.voice = v.find(x => /male|david|mark|guy|daniel|george/i.test(x.name)) || v[0]; } catch (e) {}
    speechSynthesis.speak(u); } catch (e) {}
}

/* ---------- 13 GRENADE ARC+ */
const _p87b = [];
{ const _ns = nadeStep; nadeStep = function (g, p, dt, aim) { const vy0 = g.vy, r = _ns.apply(this, arguments); if (aim && (r || (vy0 < -1 && g.vy >= 0)) && P87C.rec && _p87b.length < 5) { const L = _p87b[_p87b.length - 1]; if (!L || Math.hypot(L.x - p.x, L.z - p.z, L.y - p.y) > 0.6) _p87b.push({ x: p.x, y: p.y, z: p.z }); } return r; }; }
{ const _na = nadeAimTick; nadeAimTick = function () {
    _p87b.length = 0; P87C.rec = true; let r; try { r = _na.apply(this, arguments); } finally { P87C.rec = false; }
    try {
      const on = !!(nadeLine && nadeLine.visible && G.nadeHold != null);
      if (!P87C.rings) { P87C.rings = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.18, 20), new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 9; m.visible = false; P87C.rings.push(m); } }
      for (let i = 0; i < P87C.rings.length; i++) { const m = P87C.rings[i], b = on ? _p87b[i] : null; if (m.parent !== scene) scene.add(m); m.visible = !!b && i < _p87b.length - 0; if (b) m.position.set(b.x, b.y + 0.03, b.z); }
      P87C.bounces = _p87b.slice();
      if (on && nadeRing) { const eq = EQUIP[G.equip] || EQUIP.frag, dmg = /^(frag|semtex|molotov)$/.test(G.equip), R = (eq.radius || 6) * 0.75, d = Math.hypot(nadeRing.position.x - P.x, nadeRing.position.z - P.z), close = dmg && d < R;
        if (close !== P87C.close) { P87C.close = close; nadeLine.material.color.setHex(close ? 0xff4a3a : 0xfff6b0); for (const m of P87C.rings) m.material.color.setHex(close ? 0xff4a3a : 0xfff6b0); if (close) try { tone(880, 0.05, 0.04, 'square'); } catch (e) {} }
        const w = p87cEl('p87cNear', 'TOO CLOSE'); const sh = close && !G.noRender; if (w._on !== sh) { w._on = sh; w.classList.toggle('on', sh); } }
      else { const w = $('p87cNear'); if (w && w._on) { w._on = false; w.classList.remove('on'); } }
    } catch (e) {}
    return r;
  }; }

/* ---------- 14 FIRST BLOOD (+ 15 lead, 16 time, 17 last enemy in the tick) */
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const r = _d.apply(this, arguments);
    try { if (r === true && e && e.entry && !P87C.fb && p87cMpOk()) { P87C.fb = true;
        if (by === undefined || by === 'player') { G.score += 50; p87cAnn('First blood', 'FIRST BLOOD', '+50'); }
        else { const n = by && by.name ? by.name : 'SOMEONE'; try { feedLine(`<b>${n}</b> drew FIRST BLOOD`, 'p87fb'); } catch (er) {} p87cAnn('First blood', 'FIRST BLOOD', n); } } } catch (er) {}
    return r;
  }; }
{ const _di = die; die = function () {
    try { if (!P87C.fb && p87cMpOk() && G.state === 'playing') { P87C.fb = true; const k = G.killer && G.killer.name ? G.killer.name : 'THE ENEMY'; try { feedLine(`<b>${k}</b> drew FIRST BLOOD`, 'p87fb'); } catch (er) {} p87cAnn('First blood', 'FIRST BLOOD', k); } } catch (e) {}
    return _di.apply(this, arguments);
  }; }
function p87cLead() {
  if (!p87cMpOk() || G.state !== 'playing' || M.mode === 'snd') return;
  let st = 0;
  if (M.def.teams && M.teamScore) { const a = M.teamScore[M.myTeam] || 0, b = M.teamScore[1 - M.myTeam] || 0; if (a + b === 0) return; st = a > b ? 1 : a < b ? -1 : 0; }
  else { const me = M.me || (M.entries || []).find(x => x.isPlayer); if (!me) return; const others = (M.entries || []).filter(x => x !== me); if (!others.length) return; const top = Math.max(...others.map(x => x.score || 0)); if ((me.score || 0) + top === 0) return; st = (me.score || 0) > top ? 1 : (me.score || 0) < top ? -1 : 0; }
  if (st === P87C.lead) return; const prev = P87C.lead; P87C.lead = st;
  if (M.t - P87C.leadT < 6) return; P87C.leadT = M.t;
  if (st === 1) p87cAnn('Lead taken', 'LEAD TAKEN'); else if (st === -1 && prev === 1) p87cAnn('Lead lost', 'LEAD LOST'); else if (st === 0 && prev !== 0) p87cAnn('Scores tied', 'SCORES TIED');
}
function p87cTime() {
  if (!p87cMpOk() || typeof p10Left !== 'function') return; const left = p10Left(); if (left < 0) return;
  const c = $('ttClock');
  if (left <= 120 && left > 118 && !P87C.tc[120] && M.t > 20) { P87C.tc[120] = 1; p87cAnn('Two minutes remaining', 'TWO MINUTES'); if (c) { c.classList.add('p87fl'); setTimeout(() => c.classList.remove('p87fl'), 3000); } }
  if (left <= 30 && left > 28 && !P87C.tc[30] && M.t > 20) { P87C.tc[30] = 1; p87cAnn('Thirty seconds', 'THIRTY SECONDS'); }
}
function p87cLast(d) {
  if (!p87cMpOk() || !M.def.teams || M.def.respawn) { P87C.last = null; return; }
  const alive = (M.entries || []).filter(x => x.team !== M.myTeam && x.alive !== false && !x.dead);
  if (alive.length !== 1) { P87C.last = null; P87C.lastT = 0; return; }
  if (P87C.last !== alive[0]) { P87C.last = alive[0]; P87C.lastT = 0; }
  P87C.lastT += d;
  if (P87C.lastT > 20 && !P87C.lastSaid) { P87C.lastSaid = true; try { showMsg('LAST ENEMY REVEALED'); tone(440, 0.2, 0.08, 'triangle'); } catch (e) {} }
}
function p87cLastPos() { const en = P87C.last; if (!en) return null; const e = enemies.find(x => x.entry === en && x.group); return e ? e.group.position : null; }
{ const _r = drawRadar; drawRadar = function () {
    const r = _r.apply(this, arguments);
    try {
      if (!(P87C.lastT > 20) || typeof rctx === 'undefined' || !rctx) return r; const p = p87cLastPos(); if (!p) return r;
      const W = 140, R = 62, sc = R / 45, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), dx = p.x - P.x, dz = p.z - P.z;
      let px = (dx * cs - dz * sn) * sc, py = (dx * sn + dz * cs) * sc; const L = Math.hypot(px, py); if (L > R - 5) { px *= (R - 5) / L; py *= (R - 5) / L; }
      const ph = (NOW % 2) / 2, x = W / 2 + px, y = W / 2 + py;
      rctx.save(); rctx.strokeStyle = `rgba(255,70,50,${(1 - ph).toFixed(2)})`; rctx.lineWidth = 2; rctx.beginPath(); rctx.arc(x, y, 3 + ph * 12, 0, TAU); rctx.stroke();
      rctx.fillStyle = '#ff4632'; rctx.beginPath(); rctx.arc(x, y, 3.2, 0, TAU); rctx.fill(); rctx.restore();
    } catch (e) {}
    return r;
  }; }

/* ---------- 18 MATCH STATS in the pause menu */
function p87cStats() {
  const pz = $('pause'); if (!pz || !MS || !M) return; const d = p87cEl('p87cPs', '', pz);
  if (!inMatch() || M.mode === 'range') { d.innerHTML = ''; return; }
  const k = MS.kills || 0, dd = MS.deaths || 0, acc = MS.shots ? Math.round(MS.hits / MS.shots * 100) : 0, hs = k ? Math.round((MS.heads || 0) / k * 100) : 0;
  const cell = (v, l) => `<div><b>${v}</b><small>${l}</small></div>`;
  d.innerHTML = `<h4>THIS MATCH</h4><div class="g">${cell(k, 'KILLS')}${cell(dd, 'DEATHS')}${cell(dd ? (k / dd).toFixed(2) : k.toFixed(2), 'K/D')}${cell(acc + '%', 'ACCURACY')}${cell(hs + '%', 'HEADSHOTS')}${cell(MS.bestStreak || 0, 'BEST STREAK')}${cell(Math.round(MS.longest || 0) + ' M', 'LONGEST KILL')}${cell(MS.shots || 0, 'SHOTS')}</div>`;
}
{ const _rp = renderPauseSide; renderPauseSide = function () { const r = _rp.apply(this, arguments); try { p87cStats(); } catch (e) {} return r; }; }

/* ---------- 26 SILENCED ROUNDS */
{ const _es = enemyShoot; enemyShoot = function (e, dist) { P87C.stealth = !!(e && e.stealth); try { return _es.apply(this, arguments); } finally { P87C.stealth = false; } }; }
{ const _nc = nmCrack; nmCrack = function (close, o) {
    if (!P87C.stealth) return _nc.apply(this, arguments);
    P87C.zips = (P87C.zips || 0) + 1;
    try { const v = (o && o.vol !== undefined ? o.vol : 1); burst(0.05, 4200, (close ? 0.12 : 0.06) * v, 'bandpass', o); tone(close ? 2400 : 1800, 0.09, (close ? 0.025 : 0.012) * v, 'sine', 900, o); } catch (e) {}
  }; }
{ const _fb = sfx.flyby; sfx.flyby = function (o) { if (P87C.stealth) { try { const v = o && o.vol !== undefined ? o.vol : 1; burst(0.06, 3800, 0.04 * v, 'bandpass', o); } catch (e) {} return; } return _fb.apply(this, arguments); }; }

/* ---------- 27 TEAM-MATE RELOAD CALLS */
function p87cRel(d) {
  if (!M || !inMatch() || !M.def || !M.def.teams) return; P87C.relSay -= d;
  for (const e of enemies) {
    if (!e.pvp || e.net || !e.entry || e.hp <= 0 || !isFriend(e)) continue;
    const rl = (e.reloadT || 0) > 0; if (rl && !e.p87rl && e.tgt && P87C.relSay <= 0 && Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < 20) { P87C.relSay = 9; sqvSay(e, 'p87rel'); P87C.rels = (P87C.rels || 0) + 1; }
    e.p87rl = rl;
  }
}

/* ---------- 28 HITS ON GEAR */
{ const _d = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
    const r = _d.apply(this, arguments);
    try {
      if (r !== true && e && e.rig && e.hp > 0 && !boom && !e.zombie && !e.dog && !e.nest && (by === undefined || by === 'player') && !G.noRender) {
        const hp = new THREE.Vector3();
        if (head && e.rig.head) { e.rig.head.getWorldPosition(hp); hp.y += 0.08; chunks('spark', hp, 7, 3.4, 0.28); tone(3600 + Math.random() * 500, 0.05, 0.05, 'triangle', 2200, at(hp.x, hp.z, 14)); P87C.gear++; }
        else if (e.rig.torso) { e.rig.torso.getWorldPosition(hp); hp.y += 0.15; puff(hp.x, hp.y, hp.z, { color: 0x6b6a58, size: 0.14, grow: 0.7, life: 0.45, vy: 0.3, op: 0.45, minor: 1 }); if (Math.random() < 0.5) burst(0.04, 700, 0.05, 'lowpass', at(hp.x, hp.z, 12)); P87C.gear++; }
      }
    } catch (er) {}
    return r;
  }; }

/* ---------- 29 IDLE WARNING (online) */
(function () { const poke = () => { P87C.idle = 0; }; for (const ev of ['keydown', 'mousedown', 'mousemove', 'wheel', 'touchstart']) addEventListener(ev, poke, { passive: true, capture: true }); })();
function p87cIdle(d) {
  const live = M && M.online && G.state === 'playing' && !(G.holdT > 0);
  if (live) { try { const sig = [pad.mx, pad.my, pad.fire, pad.ads, pad.jump, pad.sprint, pad.lx, pad.ly].map(v => typeof v === 'number' ? v.toFixed(1) : String(!!v)).join(); if (sig !== P87C.padSig) { P87C.padSig = sig; P87C.idle = 0; } } catch (e) {} }
  P87C.idle = live ? P87C.idle + d : 0;
  const lim = window.P87_IDLE || 60, warn = live && P87C.idle > lim, d2 = $('p87cAfk');
  if (warn) { const left = Math.max(0, 15 - (P87C.idle - lim)); const el = p87cEl('p87cAfk'); el.innerHTML = `<b>ARE YOU STILL THERE?</b><span>BACK TO THE MENU IN <i>${Math.ceil(left)}</i></span><small>move or press any key</small>`; el.classList.add('on');
    if (Math.ceil(left) !== P87C.afkS) { P87C.afkS = Math.ceil(left); try { tone(660, 0.06, 0.05, 'square'); } catch (e) {} }
    if (left <= 0) { P87C.idle = 0; P87C.kicked = (P87C.kicked || 0) + 1; el.classList.remove('on'); try { toMenu(); toast2 && toast2('SENT BACK TO THE MENU FOR BEING IDLE'); } catch (e) {} } }
  else if (d2 && d2.classList.contains('on')) d2.classList.remove('on');
}

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
    const r = _t.apply(this, arguments);
    try {
      const d = Math.min(dt || 0, 0.1);
      if (M && G.state === 'playing') { p87cLead(); p87cTime(); p87cLast(d); p87cRel(d); }
      p87cIdle(d);
    } catch (e) { if (!P87C.err) { P87C.err = 1; reportError(e); } }
    return r;
  }; }
function p87cReset() { P87C.fb = false; P87C.lead = 0; P87C.leadT = -99; P87C.tc = {}; P87C.last = null; P87C.lastT = 0; P87C.lastSaid = false; P87C.idle = 0; P87C.close = false; }
{ const _s = startMatch; startMatch = function () { p87cReset(); return _s.apply(this, arguments); }; }
{ const _l = leaveGame; leaveGame = function () { try { p87cReset(); if (P87C.rings) for (const m of P87C.rings) m.visible = false; for (const id of ['p87cNear', 'p87cAfk', 'p87cAnn']) { const e = $(id); if (e) { e.classList.remove('on'); e._on = false; } } } catch (e) {} return _l.apply(this, arguments); }; }
(function () {
  const st = document.createElement('style');
  st.textContent = `#p87cAnn{position:fixed;left:50%;top:21%;transform:translateX(-50%) scale(.9);z-index:42;pointer-events:none;text-align:center;opacity:0;font-family:var(--fh,inherit)}
#p87cAnn.on{animation:p87ann 2.4s ease-out forwards}
#p87cAnn b{display:block;font-size:30px;letter-spacing:.22em;color:#fff;text-shadow:0 0 14px rgba(255,80,60,.75),0 2px 0 #000}
#p87cAnn small{display:block;font-size:13px;letter-spacing:.2em;color:#ffd36a;margin-top:2px}
@keyframes p87ann{0%{opacity:0;transform:translateX(-50%) scale(1.35)}10%{opacity:1;transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-10px)}}
#p87cNear{position:fixed;left:50%;top:calc(50% + 30px);transform:translateX(-50%);z-index:41;pointer-events:none;font:700 12px var(--fh,inherit);letter-spacing:.2em;color:#ff5a3c;opacity:0;transition:opacity .15s;text-shadow:0 1px 2px #000}
#p87cNear.on{opacity:1;animation:p10p .6s ease-in-out infinite}
#p87cAfk{position:fixed;left:50%;top:34%;transform:translateX(-50%);z-index:60;pointer-events:none;text-align:center;background:rgba(10,6,6,.82);border:1px solid #ff5a3c;padding:16px 30px;border-radius:6px;display:none;font-family:var(--fh,inherit)}
#p87cAfk.on{display:block}#p87cAfk b{display:block;font-size:22px;letter-spacing:.18em;color:#fff}#p87cAfk span{display:block;color:#ffb3a0;letter-spacing:.14em;margin-top:6px}
#p87cAfk i{font-style:normal;color:#ff5a3c;font-size:20px}#p87cAfk small{display:block;color:#9aa;margin-top:6px;letter-spacing:.1em}
#p87cPs{position:absolute;right:4%;bottom:6%;min-width:260px;background:rgba(8,14,10,.78);border:1px solid rgba(125,255,154,.3);border-left:3px solid #7dff9a;padding:10px 14px;border-radius:4px;text-align:left}
#p87cPs:empty{display:none}#p87cPs h4{margin:0 0 8px;font:700 12px var(--fh,inherit);letter-spacing:.24em;color:#7dff9a}
#p87cPs .g{display:grid;grid-template-columns:repeat(4,auto);gap:8px 18px}#p87cPs .g div{display:flex;flex-direction:column}
#p87cPs b{font:700 18px var(--fh,inherit);color:#fff}#p87cPs small{font-size:10px;letter-spacing:.14em;color:#9fb8a6}
#ttClock.p87fl{animation:p87fl .4s ease-in-out 6;color:#ffd36a!important}@keyframes p87fl{50%{transform:scale(1.25);opacity:.5}}
.p87fb b{color:#ff6a4a}`;
  document.head.appendChild(st);
})();
window.P87C_GET = () => P87C;
