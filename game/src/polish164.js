/* ================================================================== polish164: HUD (1.2.162, items 8-11 of the owner's "20 more")
   8  MINIMAP: a drawRadar wrapper adds a soft view cone, an N on the rim (the map already turns with you) and the objective
      letters on their dots (pinned to the rim when far).
   9  OFF-SCREEN OBJECTIVES: an updateMarkers wrapper puts an arrow on markers held at the screen edge, pointing the way.
   10 TAB SCOREBOARD: an esBoardTop wrapper adds a row with the team score bars (toward the score limit), the time left in
      big numbers and your rank with its change over the last 30 s (▲2 / ▼1).
   11 MATCH POINT: a banner the first time a team is one kill (or 10% of the limit) / one round from winning; under 30 s the
      clock turns red, pulses and ticks every second.
   window.P10_GET for tests. */
const P10 = { hist: [], lastS: -1, mp: {}, tickS: -1, low: false, mid: '' };
(() => { const s = document.createElement('style'); s.textContent = `
.mk .p10a{position:absolute;left:50%;top:50%;width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:12px solid currentColor;margin:-6px 0 0 -7px;display:none;filter:drop-shadow(0 0 2px #000)}
.mk.p10e .p10a{display:block}
.p10x{grid-column:1/-1;flex:1 1 100%;width:100%;box-sizing:border-box;display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center;padding:8px 14px 10px;border-bottom:1px solid rgba(255,255,255,.08);font-family:var(--fh);color:#dfe9e2}
.p10x .bar{height:6px;background:rgba(255,255,255,.1);position:relative}
.p10x .bar i{position:absolute;top:0;bottom:0;left:0;background:var(--tc)}
.p10x .bar.r i{left:auto;right:0}
.p10x .tl{font:700 26px/1 var(--fh);letter-spacing:2px;text-align:center}
.p10x .tl.low{color:#ff5a4a}
.p10x .rk{font-size:13px;letter-spacing:2px;text-align:center;opacity:.85}
.p10x .up{color:#7dff9a}.p10x .dn{color:#ff6a5a}
#ttClock.p10low{color:#ff4a3a!important;animation:p10p 1s ease-in-out infinite}
@keyframes p10p{50%{transform:scale(1.12);text-shadow:0 0 10px rgba(255,60,40,.8)}}
`; document.head.appendChild(s); })();

/* ---------- 8 minimap */
const _p10Radar = drawRadar;
drawRadar = function () {
  const r = _p10Radar.apply(this, arguments);
  try {
    if (!S.radar || (typeof stkJammed === 'function' && stkJammed())) return r;
    const c = rctx, W = 140, R = 62, scale = R / 45, cx = W / 2, cy = W / 2;
    c.save();
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, R);
    g.addColorStop(0, 'rgba(200,255,200,.16)'); g.addColorStop(1, 'rgba(200,255,200,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); c.closePath(); c.fill();
    const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), nx = cx + sn * (R - 5), ny = cy - cs * (R - 5);
    c.font = '700 11px "Bahnschrift Condensed", Bahnschrift, "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(nx, ny, 7, 0, 7); c.fill();
    c.fillStyle = '#eaffea'; c.fillText('N', nx, ny + 0.5);
    if (inMatch()) {
      c.font = '700 9px "Bahnschrift Condensed", Bahnschrift, "Arial Narrow", sans-serif';
      for (const m of markerList()) {
        if (m.t === 'LOOT' || !m.t || m.t.length > 2) continue;
        const dx = m.x - P.x, dz = m.z - P.z; let px = (dx * cs - dz * sn) * scale, py = (dx * sn + dz * cs) * scale; const l = Math.hypot(px, py); if (l > R - 8) { px *= (R - 8) / l; py *= (R - 8) / l; }
        c.fillStyle = 'rgba(0,0,0,.7)'; c.beginPath(); c.arc(cx + px, cy + py, 6.5, 0, 7); c.fill();
        c.strokeStyle = m.c || '#ffd24a'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = m.c || '#ffd24a'; c.fillText(m.t, cx + px, cy + py + 0.5);
      }
    }
    c.restore();
  } catch (e) {}
  return r;
};

/* ---------- 9 off-screen objective arrows */
const _p10Mk = updateMarkers, _p10V = new THREE.Vector3();
updateMarkers = function () {
  const r = _p10Mk.apply(this, arguments);
  try {
    const box = $('marks'); if (!box) return r;
    const list = G.state === 'playing' || G.state === 'respawning' || G.state === 'spectate' ? markerList() : [];
    for (let i = 0; i < box.children.length; i++) {
      const d = box.children[i], m = list[i]; if (!m) continue;
      if (!d.querySelector('.p10a')) { const a = document.createElement('i'); a.className = 'p10a'; d.appendChild(a); }
      _p10V.set(m.x, m.y, m.z).project(camera); let x = _p10V.x, y = _p10V.y; const behind = _p10V.z > 1; if (behind) { x = -x; y = -y; }
      const edge = behind || Math.abs(x) > 0.92 || Math.abs(y) > 0.86;
      d.classList.toggle('p10e', edge);
      if (edge) { const ang = Math.atan2(x * innerWidth, y * innerHeight); d.querySelector('.p10a').style.transform = `rotate(${ang.toFixed(3)}rad) translateY(-26px)`; }
    }
  } catch (e) {}
  return r;
};

/* ---------- 10 TAB extras */
function p10Rank() { try { const all = M.entries.slice().sort(esSort()); return all.findIndex(e => e.isPlayer) + 1; } catch (e) { return 0; } }
function p10Left() { return M && M.cfg && M.cfg.time && M.mode !== 'snd' ? Math.max(0, M.cfg.time * 60 - M.t) : -1; }
const _p10Top = esBoardTop;
esBoardTop = function () {
  let h = _p10Top.apply(this, arguments);
  try {
    const left = p10Left(), rk = p10Rank(), old = P10.hist.length ? P10.hist[0].r : rk, ch = old && rk ? old - rk : 0;
    const chH = ch > 0 ? ` <span class="up">▲${ch}</span>` : ch < 0 ? ` <span class="dn">▼${-ch}</span>` : '';
    const lim = M.cfg.score || 0;
    const bar = (v, col, cls) => lim && M.def.teams ? `<div class="bar ${cls}" style="--tc:${col}"><i style="width:${Math.min(100, v / lim * 100).toFixed(1)}%"></i></div>` : '<div></div>';
    const tl = left >= 0 ? `<div class="tl${left < 30 ? ' low' : ''}">${fmtT(left)}</div>` : '<div class="tl">—</div>';
    const mid = `<div>${tl}<div class="rk">YOUR RANK ${rk || '-'}${chH}${lim ? ' · FIRST TO ' + lim : ''}</div></div>`;
    h += `<div class="p10x">${bar(M.def.teams ? M.teamScore[M.myTeam] : 0, TEAM_COL[0], '')}${mid}${bar(M.def.teams ? M.teamScore[1 - M.myTeam] : 0, TEAM_COL[1], 'r')}</div>`;
  } catch (e) {}
  return h;
};

/* ---------- 11 match point + last 30 s */
function p10Tick() {
  if (!inMatch() || !M.def || M.mode === 'range' || M.mode === 'camp' || M.br || M.hh || M.mode === 'zomb') { if (P10.low) { const c = $('ttClock'); if (c) c.classList.remove('p10low'); P10.low = false; } return; }
  // rank history every 5 s, 30 s back
  const s = Math.floor(M.t / 5); if (s !== P10.lastS) { P10.lastS = s; P10.hist.push({ t: M.t, r: p10Rank() }); while (P10.hist.length && P10.hist[0].t < M.t - 30) P10.hist.shift(); }
  if (G.state === 'over' || G.holdT > 0) return;
  // match point
  const lim = M.cfg.score || 0;
  if (M.def.teams && lim > 0 && M.teamScore) {
    const near = M.mode === 'snd' ? 1 : Math.max(1, Math.round(lim * 0.1));
    for (const tm of [M.myTeam, 1 - M.myTeam]) {
      const sc = M.teamScore[tm]; if (sc < lim && lim - sc <= near && !P10.mp[tm]) {
        P10.mp[tm] = true;
        try { showBanner('MATCH POINT', tm === M.myTeam ? 'your team is one push from the win' : 'the enemy is close: hold them off'); } catch (e) {}
        try { tone(tm === M.myTeam ? 660 : 330, 0.35, 0.18, 'triangle'); tone(tm === M.myTeam ? 990 : 250, 0.45, 0.12, 'triangle', undefined, { delay: 0.18 }); } catch (e) {}
      }
    }
  }
  // last 30 s
  const left = p10Left(), low = left >= 0 && left <= 30;
  const c = $('ttClock'); if (c && low !== P10.low) c.classList.toggle('p10low', low);
  P10.low = low;
  if (low && left > 0) { const sec = Math.ceil(left); if (sec !== P10.tickS) { P10.tickS = sec; try { tone(sec <= 10 ? 1320 : 990, 0.04, sec <= 10 ? 0.12 : 0.07, 'square'); } catch (e) {} } }
}
function p10Reset() { P10.hist = []; P10.lastS = -1; P10.mp = {}; P10.tickS = -1; }
const _p10Start = startMatch;
startMatch = function () { p10Reset(); return _p10Start.apply(this, arguments); };
const _p10Tick = tick;
tick = function (dt) { const r = _p10Tick.apply(this, arguments); try { p10Tick(); } catch (e) {} return r; };
window.P10_GET = () => P10;
