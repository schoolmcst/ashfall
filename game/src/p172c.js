/* ================================================================== 1.2.171 BOTS (items 16-22 of the owner's 50)
   16 BUDDY PAIRS: bots on a team pair up; a bot with no target stays near its buddy, and when its buddy dies it goes
      straight for the killer (trades the kill).
   17 ENEMY UAV: when the bots' team is behind, every ~60 s they call in a spy plane: for 10 s they all know where you are
      (a banner warns you; SMOKE OUT blocks it).
   18 FOOTSTEPS: bots hear you run (16 m) and walk (8 m); crouching or DEAD SILENCE is silent.
   19 TAUNTS: a bot that gets a kill sometimes takes a puff and says something (kill feed). Setting BOT TAUNTS.
   20 ADAPTIVE BOTS (setting, off by default): offline bot skill follows your last 5 offline K/Ds.
   21 STRAIN NAMES (setting): bots are named after weed strains.
   22 HIT REACTIONS: leg hits make a bot limp (slower for a moment), head hits snap the head back, arm hits twist the torso. */
const P72C = { uavT: 45, uavOn: 0, uavTeam: -1, stepT: 0, zone: null, uavN: 0, taunts: 0 };
const P72_TAUNTS = ['Puff puff, pass.', 'Too baked to miss.', 'That one is for the stash.', 'Sit down, sprout.', 'Should have stayed in the grow room.', 'Smoke break is over.', 'Hotboxed.', 'Rolled you up.', 'Get some water, kid.', 'Lighter than my eighth.'];
const P72_STRAINS = ['Kush', 'Haze', 'Diesel', 'Skunk', 'Widow', 'Cookies', 'Gelato', 'Runtz', 'Zkittlez', 'Purple', 'Gorilla', 'Durban', 'Trainwreck', 'Lemon', 'Mango', 'Sherbet', 'Biscotti', 'Jack', 'Blueberry', 'Pineapple', 'Bubba', 'Sour'];
const P72_BOTN0 = BOT_NAMES.slice();
if (S.botTaunts === undefined) S.botTaunts = true;
if (S.adaptBots === undefined) S.adaptBots = false;
if (S.strainNames === undefined) S.strainNames = false;
try {
  const gp = SCHEMA.GAMEPLAY;
  if (gp && !gp.some(r => r.k === 'adaptBots')) gp.push(
    { k: 'adaptBots', t: 'toggle', name: 'ADAPTIVE BOTS', hint: 'Offline bot skill follows how your last 5 offline matches went' },
    { k: 'botTaunts', t: 'toggle', name: 'BOT TAUNTS', hint: 'Bots that get a kill sometimes take a puff and say something' },
    { k: 'strainNames', t: 'toggle', name: 'STRAIN NAMES FOR BOTS', hint: 'Bots are named after weed strains' });
} catch (e) {}
function p72Names() { const src = S.strainNames ? P72_STRAINS : P72_BOTN0; for (let i = 0; i < BOT_NAMES.length; i++) BOT_NAMES[i] = src[i % src.length]; }
p72Names();
{ const _ss = saveSettings; saveSettings = function () { const r = _ss.apply(this, arguments); try { p72Names(); } catch (e) {} return r; }; }

/* ---------- 16 buddies */
function p72Pair() {
  const by = {};
  for (const e of enemies) { if (!e.entry || e.net || e.camp) continue; if (e.buddy && enemies.includes(e.buddy) && e.buddy.entry) continue; e.buddy = null; (by[e.team] = by[e.team] || []).push(e); }
  for (const t in by) { const a = by[t]; for (let i = 0; i + 1 < a.length; i += 2) { a[i].buddy = a[i + 1]; a[i + 1].buddy = a[i]; } }
}
{ const _bg = botGoal; botGoal = function (e, cands) {
  const g = _bg.apply(this, arguments);
  try {
    const b = e.buddy;
    if (b && M.def && M.def.teams && !M.br && !M.hh && !e.tgt && !(e.lkp && M.t - e.lkpT < 8) && b.entry && b.entry.alive !== false && b.group) {
      const bp = b.group.position, d = Math.hypot(bp.x - e.group.position.x, bp.z - e.group.position.z);
      if (d > 14 && g && Math.hypot(g.x - bp.x, g.z - bp.z) > 12) { e.goalT = M.t + 3; return { x: bp.x + rnd(-3, 3), z: bp.z + rnd(-3, 3), y: bp.y || 0 }; }
    }
  } catch (err) {}
  return g;
}; }
{ const _mk = matchBotKilled; matchBotKilled = function (e, by, head, boom) {
  const r = _mk.apply(this, arguments);
  try {
    const b = e && e.buddy;
    if (b && b.entry && !b.net && b.entry.alive !== false && inMatch()) {
      const t = by === 'player' ? 'P' : by && by.group ? by : null;
      if (t && (t === 'P' || t.team !== b.team)) { botRemember(b, t); b.think = Math.min(b.think || 1, 0.05); b.p72trade = M.t + 8; P72C.trades = (P72C.trades || 0) + 1; }
    }
    if (by && by.group && by.entry && !by.net) p72Taunt(by, e.entry);
  } catch (err) {}
  return r;
}; }

/* ---------- 17 enemy UAV */
function p72UavTick(dt) {
  if (!M || !M.def || !M.def.teams || M.online || !inMatch() || M.br || M.hh || M.ph || M.mode === 'snd' || M.mode === 'range' || M.mode === 'camp' || G.state === 'over') return;
  const ts = M.teamScore || [0, 0], foe = 1 - M.myTeam;
  if (P72C.uavOn > 0) {
    P72C.uavOn -= dt;
    if ((P72C.uavRef = (P72C.uavRef || 0) - dt) <= 0) { P72C.uavRef = 2; for (const o of enemies) if (o.entry && !o.net && o.team === foe && !o.tgt) botRemember(o, 'P'); }
    if (P72C.uavOn <= 0) { const el = $('p72Uav'); if (el) el.remove(); }
    return;
  }
  if ((P72C.uavT -= dt) > 0) return;
  P72C.uavT = rnd(55, 70);
  if (!(ts[foe] < ts[M.myTeam]) || (typeof STK !== 'undefined' && STK.jamT > 0)) return;
  P72C.uavOn = 10; P72C.uavN++; P72C.uavRef = 0;
  let el = $('p72Uav'); if (!el) { el = document.createElement('div'); el.id = 'p72Uav'; el.style.cssText = 'position:fixed;left:50%;top:128px;transform:translateX(-50%);z-index:35;font:700 13px var(--fb,sans-serif);letter-spacing:3px;color:#fff;background:rgba(170,30,30,.8);padding:5px 14px;pointer-events:none;animation:p72blink 1s steps(2) infinite'; document.body.appendChild(el); }
  el.textContent = 'ENEMY UAV OVERHEAD · THEY KNOW WHERE YOU ARE';
  try { tone(620, 0.18, 0.06, 'sawtooth', 440); setTimeout(() => tone(620, 0.18, 0.06, 'sawtooth', 440), 260); } catch (e) {}
}
(function () { const st = document.createElement('style'); st.textContent = '@keyframes p72blink{50%{opacity:.55}} .p72q{color:#b9f7a0;font-style:italic}'; document.head.appendChild(st); })();

/* ---------- 18 footsteps */
function p72StepTick(dt) {
  if ((P72C.stepT -= dt) > 0) return; P72C.stepT = 0.3;
  if (G.state !== 'playing' || !M || !M.def || !inMatch() || M.hh || M.ph) return;
  const hs = Math.hypot(P.vx || 0, P.vz || 0); if (!P.onGround || hs < 1) return;
  if ((kb('crouch') || pad.crouch) || P.prone || (typeof perk === 'function' && perk('dead'))) return;
  const r = hs > 6 ? 16 : 8; P72C.lastStep = r;
  botsHear(P.x, P.z, M.myTeam, r, 'P');
}

/* ---------- 19 taunts */
function p72Taunt(bot, victim) {
  if (!S.botTaunts || Math.random() > 0.35 || !bot.group) return;
  bot.p72puff = 1.3; P72C.taunts++;
  const line = P72_TAUNTS[Math.floor(Math.random() * P72_TAUNTS.length)];
  setTimeout(() => { try { const p = bot.group.position; puff(p.x, p.y + 1.75, p.z, { color: 0xd8d8d0, size: 0.25, grow: 1.4, life: 1.6, vy: 0.5, op: 0.45 }); } catch (e) {} }, 650);
  try { feedLine(`${nameHtml(bot.entry)}: <span class="p72q">"${line}"</span>`); } catch (e) {}
}
{ const _die = die; die = function () {
  const k = G.killer; const r = _die.apply(this, arguments);
  try { if (k && k.group && k.entry && !k.net && inMatch()) p72Taunt(k, M.me); } catch (e) {}
  return r;
}; }

/* ---------- 20 adaptive bots */
function p72AdaptSkill() {
  const a = (PROG.adapt || []).slice(-5); if (!a.length) return null;
  const k = a.reduce((s, x) => s + x, 0) / a.length;
  return k < 0.6 ? 'recruit' : k < 1 ? 'regular' : k < 1.6 ? 'veteran' : k < 2.4 ? 'hardened' : 'elite';
}
{ const _mc = matchCfg; matchCfg = function (mode, custom) {
  const c = _mc.apply(this, arguments);
  try { if (S.adaptBots && MODES[mode] && !MODES[mode].online && !(custom && custom.skill) && !c.custom) { const s = p72AdaptSkill(); if (s && SKILL[s]) { c.skill = s; P72C.adapt = s; } } } catch (e) {}
  return c;
}; }
{ const _em = endMatch; endMatch = function (winner) {
  const was = M && M.over;
  try { if (!was && M && M.me && !M.online && inMatch() && M.def && !M.br && !M.hh && M.mode !== 'range' && M.mode !== 'camp') { const kd = (M.me.kills | 0) / Math.max(1, M.me.deaths | 0); PROG.adapt = (PROG.adapt || []).concat([+kd.toFixed(2)]).slice(-5); try { saveProg(); } catch (e) {} } } catch (e) {}
  return _em.apply(this, arguments);
}; }
{ const _sm = startMatch; startMatch = function (mode, custom) {
  const r = _sm.apply(this, arguments);
  try { if (S.adaptBots && M && !M.online && P72C.adapt && M.cfg && M.cfg.skill === P72C.adapt) toast2('ADAPTIVE BOTS: ' + SKILL[P72C.adapt].name); } catch (e) {}
  P72C.uavT = rnd(40, 55); P72C.uavOn = 0; try { const el = $('p72Uav'); if (el) el.remove(); } catch (e) {}
  return r;
}; }

/* ---------- 22 hit reactions */
{ const _zm = gbZoneMul; gbZoneMul = function (w, ud) { try { if (ud && ud.enemy) P72C.zone = { e: ud.enemy, z: ud.head ? 'head' : ud.zone, t: performance.now() }; } catch (e) {} return _zm.apply(this, arguments); }; }
{ const _de = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom) {
  try {
    const z = P72C.zone && P72C.zone.e === e && performance.now() - P72C.zone.t < 50 ? P72C.zone.z : head ? 'head' : null;
    if (e && !boom && z) {
      if (z === 'leg') { e.slowT = Math.max(e.slowT || 0, 0.9); e.p72limp = 1.6; }
      else if (z === 'head') e.p72snap = 0.28;
      else if (z === 'arm') e.p72arm = 0.3;
      P72C.lastReact = z;
    }
  } catch (err) {}
  return _de.apply(this, arguments);
}; }
{ const _ae = animEnemy; animEnemy = function (e, dt, sp) {
  _ae(e, dt, sp);
  const r = e.rig; if (!r || e._anSk) return;
  if (e.p72snap > 0) { e.p72snap -= dt; const k = Math.sin(clamp(e.p72snap / 0.28, 0, 1) * Math.PI); if (r.head) r.head.rotation.x -= 0.6 * k; if (r.torso) r.torso.rotation.x -= 0.15 * k; }
  if (e.p72arm > 0) { e.p72arm -= dt; const k = e.p72arm / 0.3; if (r.torso) r.torso.rotation.y += 0.35 * k; }
  if (e.p72limp > 0) { e.p72limp -= dt; const k = Math.min(1, e.p72limp); if (r.hips) { r.hips.position.y -= Math.abs(Math.sin(e.phase || 0)) * 0.07 * k; r.hips.rotation.z = Math.sin(e.phase || 0) * 0.12 * k; } }
  else if (e.p72limp !== undefined && e.p72limp <= 0 && r.hips) { r.hips.rotation.z = 0; e.p72limp = undefined; }
  if (e.p72puff > 0) { e.p72puff -= dt; const k = Math.sin(clamp(1 - e.p72puff / 1.3, 0, 1) * Math.PI); if (r.head) r.head.rotation.x -= 0.35 * k; }
}; }

{ const _tk = tick; tick = function (dt) {
  _tk(dt);
  try { if (G.state === 'playing' && M && M.def && inMatch()) { if ((P72C.pairT = (P72C.pairT || 0) - dt) <= 0) { P72C.pairT = 2; p72Pair(); } p72UavTick(dt); p72StepTick(dt); } } catch (e) {}
}; }
window.P72C_GET = () => P72C;
