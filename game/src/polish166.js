/* ================================================================== polish166: feel + safety (1.2.162, items 17-20 of the owner's "20 more")
   17 WEAPON SWAP FEEL (setting S.swapFeel, on): a switchWeapon wrapper scales the raise time by class (pistols 0.65x,
      SMGs 0.8x, rifles 1x, shotguns 1.1x, marksman/snipers 1.25x, LMGs/launchers 1.4x) and plays a per-class handling sound
      (light snap for pistols, heavy clack for LMGs).
   18 BOTS: an updateBots wrapper makes fighting bots duck while reloading, side-step the other way when hit (no standing
      still to soak shots) and lean out a step from cover when they have lost sight of you (corner peek, then back).
   19 LOBBY PRE-WARM: while you sit in a lobby, the gun pictures for your classes and the common bot guns are drawn in the
      background (kill feed, scoreboard, loadout) and the next map's picture is decoded, so the load is lighter.
   20 CRASH GUARD: the effect and HUD extras (P_GUARD list) are wrapped: a failure is logged (CG.log, added to COPY REPORT)
      and after 3 failures that piece turns itself off with a small toast instead of the red error box.
   window.P12_GET / CG_GET for tests. */
const P12 = { warmed: {}, warmQ: 0, shotDec: {}, peek: 0, ducks: 0, dodges: 0 };
if (S.swapFeel === undefined) S.swapFeel = true;
try { DEFAULTS.swapFeel = true; } catch (e) {}
try { const L = SCHEMA.GAMEPLAY; const i = L.findIndex(it => it.k === 'stepMarks'); L.splice(i >= 0 ? i + 1 : L.length, 0, { t: 'toggle', k: 'swapFeel', name: 'WEAPON SWAP FEEL', hint: 'Light guns come up faster than heavy ones, each class with its own handling sound' }); } catch (e) {}

/* ---------- 17 swap feel */
const P12_SWAP = { pi: 0.65, smg: 0.8, ar: 1, sg: 1.1, mr: 1.25, sr: 1.25, lmg: 1.4, la: 1.4 };
function p12SwapSnd(cat) {
  if (cat === 'pi') { burst(0.025, 6000, 0.22, 'highpass'); tone(1500, 0.03, 0.05, 'square'); }
  else if (cat === 'lmg' || cat === 'la') { burst(0.08, 900, 0.4, 'lowpass'); tone(160, 0.12, 0.18, 'sine', 90); burst(0.05, 3200, 0.25, 'highpass', { delay: 0.12 }); }
  else if (cat === 'sg') { burst(0.06, 1400, 0.3, 'lowpass'); burst(0.04, 3600, 0.25, 'highpass', { delay: 0.09 }); }
  else if (cat === 'sr' || cat === 'mr') { burst(0.05, 2000, 0.25, 'bandpass'); tone(420, 0.06, 0.07, 'square', 300, { delay: 0.06 }); }
  else { burst(0.04, 2600, 0.28, 'bandpass'); tone(700, 0.04, 0.06, 'square'); }
}
const _p12Swap = switchWeapon;
switchWeapon = function (i) {
  const before = G.cur; const r = _p12Swap.apply(this, arguments);
  try {
    if (S.swapFeel !== false && G.cur !== before && WEAPONS[G.cur]) {
      const cat = WEAPONS[G.cur].def && WEAPONS[G.cur].def.cat, k = P12_SWAP[cat] || 1;
      G.swapT *= k; G.fireT = G.swapT * 0.6; P12.lastSwap = { cat, t: G.swapT };
      p12SwapSnd(cat);
    }
  } catch (e) {}
  return r;
};

/* ---------- 18 bots: duck on reload, dodge when hit, corner peek */
const _p12Bots = updateBots;
updateBots = function (dt) {
  const r = _p12Bots.apply(this, arguments);
  try {
    if (!inMatch() || !M.def || M.br && M.br.phase < 0) return r;
    for (const e of enemies) {
      if (!e.entry || e.zombie || e.net || e.proxy || e.dead || e.brFloat || e.hh) continue;
      // duck while reloading in a fight
      if (e.tgt && e.reloadT > 0) { if (!e.crouchy) P12.ducks++; e.crouchy = true; e.p12d = 1; }
      else if (e.p12d && !(e.reloadT > 0)) { e.p12d = 0; e.crouchy = Math.random() < 0.3; }
      // dodge: a hit flips the strafe
      if (e.flinch > 0.97 && e.strafe && !e.p12f) { e.strafe *= -1; e.strafeT = rnd(0.35, 0.8); e.p12f = 1; P12.dodges++; }
      if (e.flinch < 0.5) e.p12f = 0;
      // corner peek: lost sight a moment ago -> lean out a step sideways, then back
      if (!e.tgt && e.lkp && M.t - (e.lkpT || -9) < 3 && M.t - (e.seenT || -9) > 0.6 && !(e.p12pT > 0) && Math.random() < dt * 0.5 * (e.iq || 0.5)) {
        const p = e.group.position, dx = e.lkp.x - p.x, dz = e.lkp.z - p.z, d = Math.hypot(dx, dz) || 1, s = Math.random() < 0.5 ? -1 : 1;
        e.p12pT = 0.9; e.p12pv = { x: -dz / d * s, z: dx / d * s }; P12.peek++;
      }
      if (e.p12pT > 0) {
        e.p12pT -= dt; const out = e.p12pT > 0.45 ? 1 : -1, sp = 2.2 * dt * out, p = e.group.position, nx = p.x + e.p12pv.x * sp, nz = p.z + e.p12pv.z * sp;
        if (typeof gridClear !== 'function' || gridClear(p.x, p.z, nx, nz, p.y, p.y)) { p.x = nx; p.z = nz; } else e.p12pT = 0;
      }
    }
  } catch (e) {}
  return r;
};

/* ---------- 19 lobby pre-warm */
function p12Warm() {
  if (curScreen !== 'lobby' || G.state !== 'menu') return;
  if (!P12.warmQ) {
    P12.warmQ = 1; const ids = new Set();
    try { for (const c of CLASSES) { if (c.p && ARM[c.p]) ids.add(c.p); if (c.s && ARM[c.s]) ids.add(c.s); } } catch (e) {}
    try { for (const d of ARMORY) if (d.cat === 'ar' || d.cat === 'smg' || d.cat === 'lmg') ids.add(d.id); } catch (e) {}
    for (const id of ids) if (!P12.warmed[id]) { P12.warmed[id] = 1; try { gunThumb(id); } catch (e) {} }
  }
  if (THUMB.q.length) { try { thumbOne(); } catch (e) { THUMB.q.shift(); } }
  try {
    const m = typeof LOBBY !== 'undefined' && LOBBY.map, s = m && typeof MAPSHOTS !== 'undefined' && MAPSHOTS[m];
    if (s && s[0] && !P12.shotDec[m]) { P12.shotDec[m] = 1; const im = new Image(); im.src = s[0]; if (im.decode) im.decode().catch(() => {}); }
  } catch (e) {}
}
setInterval(() => { try { p12Warm(); } catch (e) {} }, 300);

/* ---------- 20 crash guard */
const CG = { log: [], off: {}, n: {} };
const P_GUARD = ['p6ArcTick', 'p6HudTick', 'p8ShieldTick', 'p8WarmTick', 'p9ReloadTick', 'p9LowTick', 'p9CrossTick', 'p9StepTick', 'p9RespawnTick', 'p9KillerFrame', 'p10Tick',
  'p11FpsTick', 'p11LobbyTick', 'p12Warm', 'ambTick', 'trcPaint', 'fbKillGlow', 'p11Settings', 'p11TvDots', 'lrTick', 'tacClean'];
function cgWrap(nm, f) {
  return function () {
    if (CG.off[nm]) return;
    try { return f.apply(this, arguments); }
    catch (err) {
      CG.n[nm] = (CG.n[nm] || 0) + 1;
      if (CG.log.length < 40) CG.log.push(nm + ': ' + (err && err.message ? err.message : err) + (err && err.stack ? ' @ ' + String(err.stack).split('\n')[1] : ''));
      if (CG.n[nm] >= 3) { CG.off[nm] = 1; try { toast2('A VISUAL EXTRA (' + nm + ') HIT A PROBLEM AND WAS TURNED OFF'); } catch (e) {} }
    }
  };
}
for (const nm of P_GUARD) { try { const f = eval(nm); if (typeof f === 'function') eval(nm + ' = cgWrap(nm, f)'); } catch (e) {} }
// the COPY REPORT text (launch.js lnReport) gets the guard log
const _p12Rep = lnReport;
lnReport = function () { const t = _p12Rep.apply(this, arguments); return CG.log.length ? t + '\n\nCRASH GUARD:\n' + CG.log.join('\n') + '\nturned off: ' + (Object.keys(CG.off).join(', ') || 'none') : t; };
window.P12_GET = () => P12;
window.CG_GET = () => CG;
window.CG_TEST = nm => { try { const f = eval(nm); return typeof f === 'function'; } catch (e) { return false; } };
