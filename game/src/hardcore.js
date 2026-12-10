/* ================================================================== 1.2.182 HARDCORE playlist (owner picked it from the list of ideas).
   Four classic modes in a HARDCORE version, offline vs bots and online: TEAM DEATHMATCH, SEARCH & DESTROY, BAGGED UP
   and TURF WAR. HARDCORE = 30 health for everyone (the custom-match HARDCORE switch that was already there: cfg.hardcore,
   M.maxHp 30, bots hit 40% harder), NO HUD (no minimap, health, ammo count, crosshair, score strip or compass; the kill
   feed, hit markers, damage arrows and banners stay) and FRIENDLY FIRE (your bullets hurt your team; killing a teammate
   is -100 score, no kill and no streak). Its own HARDCORE category on THE MENU BOARD.
   Keys: offline hc<base> (hctdm, hcsnd, hckc, hcdom) run as the base mode with M.hc set; online ohc<base> copy the online
   mode (same base) so they get their own match slots. */
const HC_BASES = ['tdm', 'snd', 'kc', 'dom'];
const HCD = { tk: 0 };
for (const b of HC_BASES) {
  const d = MODES[b], od = MODES['o' + b]; if (!d) continue;
  MODES['hc' + b] = Object.assign({}, d, { name: 'HARDCORE ' + d.name, short: 'HC ' + d.short, icon: 'HC', hc: true, hcOf: b,
    desc: d.desc.replace(/\s+$/, '') + ' HARDCORE: 30 health, no HUD, friendly fire on.' });
  if (od) MODES['ohc' + b] = Object.assign({}, od, { name: 'ONLINE HARDCORE ' + d.name, short: 'ONLINE HC ' + d.short, icon: 'HC', hc: true, hcOf: b, base: od.base || b,
    desc: od.desc.replace(/\s+$/, '') + ' HARDCORE: 30 health, no HUD, friendly fire on.' });
}
{ const on = HC_BASES.filter(b => MODES['ohc' + b]).map(b => 'ohc' + b), off = HC_BASES.map(b => 'hc' + b);
  const i = MODE_ORDER.indexOf('osnd'); MODE_ORDER.splice(i < 0 ? MODE_ORDER.length : i + 1, 0, ...on);
  const j = MODE_ORDER.indexOf('snd'); MODE_ORDER.splice(j < 0 ? MODE_ORDER.length : j + 1, 0, ...off); }
const hcOn = () => !!(typeof M !== 'undefined' && M && M.hc && M.def);

// start: offline runs the base mode with the hardcore switch on; online keeps its own key (own slots) with hardcore on
{ const _sm = startMatch; startMatch = function (mode, custom) {
    const d = MODES[mode];
    if (!d || !d.hc) return _sm.apply(this, arguments);
    const cfg = Object.assign({}, custom || {}, { hardcore: true });
    const r = _sm.call(this, d.online ? mode : d.hcOf, cfg);
    try { if (M) { M.hc = true; if (!d.online) M.def = Object.assign({}, M.def, { name: d.name, short: d.short, hc: true, hcOf: d.hcOf }); HCD.tk = 0; hcHud(); showBanner(d.name, '30 health · no HUD · friendly fire'); } } catch (e) {}
    return r;
  }; }
function hcHud() { try { document.body.classList.toggle('hcore', hcOn() && typeof inMatch === 'function' && inMatch()); } catch (e) {} }
{ const _uh = updateHud; updateHud = function () { const r = _uh.apply(this, arguments); hcHud(); return r; }; }
{ const _lg = leaveGame; leaveGame = function () { document.body.classList.remove('hcore'); return _lg.apply(this, arguments); }; }

// friendly fire: while your shot is worked out nobody counts as your friend (isFriend compares with M.myTeam)
function hcFF(fn) { return function () { if (!hcOn() || !M.def.teams) return fn.apply(this, arguments); const t = M.myTeam; M.myTeam = -9; try { return fn.apply(this, arguments); } finally { M.myTeam = t; } }; }
shoot = hcFF(shoot);
if (typeof gbTick === 'function') gbTick = hcFF(gbTick);
const hcTK = e => hcOn() && M.def.teams && e && e.entry && M.me && e.entry !== M.me && e.entry.team === M.me.team;
// a team kill: no kill, no streak, -100
{ const _ok = onKill; onKill = function (e) {
    if (!hcTK(e)) return _ok.apply(this, arguments);
    HCD.tk++;
    try { popScore('TEAM KILL', 'neg', '-100'); feedLine(`<b>YOU</b> <span class="fw">TEAM KILL</span> ${nameHtml(e.entry)}`); if (HCD.tk === 3) toast2('3 TEAM KILLS · WATCH YOUR FIRE', 'err'); } catch (er) {}
  }; }
{ const _ck = creditKill; creditKill = function (ke, victim) {
    if (hcOn() && M.def.teams && ke && victim && ke !== victim && ke.team === victim.team) { ke.score = Math.max(0, (ke.score | 0) - 100); return; }
    return _ck.apply(this, arguments);
  }; }

// THE MENU BOARD: a HARDCORE category
try {
  const i = MM_CATS.findIndex(c => c.id === 'side');
  MM_CATS.splice(i < 0 ? MM_CATS.length - 1 : i + 1, 0, { id: 'hc', n: 'HARDCORE', t: '30 HEALTH · NO HUD · FRIENDLY FIRE', c: '#ff4a3a' });
  for (const b of HC_BASES) { MM_OF['hc' + b] = 'hc'; MM_STR['hc' + b] = (MM_STR[b] || [3, 3, 3]).map((v, k) => k === 2 ? Math.min(5, v + 1) : v); }
} catch (e) {}

// no HUD (kept: kill feed, hit markers, damage arrows, banners, prompts, objective markers)
(function () {
  const st = document.createElement('style'); st.id = 'hcCss';
  st.textContent = ['#cross', '#radar', '#health', '#ammo', '#stats', '#mhud', '#tacTop', '#tacHp', '#tacAmmo', '#hcCmp', '#p6Drain', '#p9Rl', '#stkHud', '#p76Info', '#fuHud', '#hcStk']
    .map(s => 'body.hcore ' + s).join(',') + '{visibility:hidden!important}';
  document.head.appendChild(st);
})();
window.HC_GET = () => ({ on: hcOn(), tk: HCD.tk, maxHp: M && M.maxHp, modes: Object.keys(MODES).filter(k => MODES[k].hc), body: document.body.classList.contains('hcore') });
