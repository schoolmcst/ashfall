/* ================================================================== 1.2.166 PROFILE · MENUS · SOCIAL (items 11-20)
   11 CAREER TRENDS: a TRENDS tab on the career screen (renderStats wrapper): K/D, accuracy and kills over your last 20 matches as SVG
      charts, a win / loss strip, BEST GUN / BEST MAP / BEST MODE / LAST 20 tiles.
   12 MATCH HISTORY: every finished match is saved (ashfall.mh.v1, 40 kept; showResults wrapper mhRecord): HISTORY tab lists them, a click
      opens the full scoreboard, your numbers, your best gun and the awards from it.
   13 ACHIEVEMENT PROGRESS: when you get close to a trophy (75% / 90% / one to go) a small pop shows "47 / 50 HEADSHOTS" (achCheck wrapper).
   14 GUN LEVEL UP on the results: the guns that levelled this match, LEVEL a -> b and the parts it unlocked, on the PROGRESS tab
      (#glvRes) + a card that slides in (#glvPop).
   15 CONTROLLER BUTTON PICTURES: the pad is read as Xbox or PlayStation (by its id); PAD_NAMES switches to cross / circle / L1 ... and
      hint bars, LB/RB pills and footers draw coloured button glyphs (pgPass).
   16 TEXT SIZE (S.textSize small / normal / large / huge): zooms menus (not the 3D TV) and the HUD.
   17 GRAPHICS PREVIEWS: hovering a VIDEO setting shows an OFF / ON picture of what it changes (gvPaint, drawn, not rendered).
   18 YOUR TIPS on the loading screen: tips from your own numbers (kill ranges by gun type in PROG.kr, accuracy, headshot rate, best gun,
      best map from the history) half of the time.
   19 RECENT PLAYERS: real players from your online matches (friend code from presence fk) with ADD FRIEND / INVITE, a tab on the
      leaderboard screen (PROG.recent, 30 kept).
   20 DECEMBER IN THE BACK ROOM: string lights along the walls, a small leaf tree with lights and a white star, a frosty window with
      snow falling outside; December or the FROSTY NUGS event (XM.force for tests). */
const MH = { list: [], sel: -1, key: 'ashfall.mh.v1' };
try { MH.list = JSON.parse(localStorage.getItem(MH.key) || '[]') || []; } catch (e) { MH.list = []; }
function mhSave() { try { localStorage.setItem(MH.key, JSON.stringify(MH.list.slice(-40))); } catch (e) {} }
const mhEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function mhRecord(won) {
  if (!M || !M.def || M.mode === 'range' || M.mode === 'camp' || G.bench || M._mhDone) return; M._mhDone = true;
  let gun = '', gk = -1; for (const id in MS.weapons) if (MS.weapons[id].kills > gk && ARM[id]) { gk = MS.weapons[id].kills; gun = id; }
  const rows = (M.entries || []).slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 16).map(e => ({ n: e.name, t: e.team, s: e.score | 0, k: e.kills | 0, d: e.deaths | 0, me: e === M.me ? 1 : 0, b: e.botLabel || (M.online && !e.netPeer && e !== M.me) ? 1 : 0 }));
  const aw = [...document.querySelectorAll('#resBoard .mp3-aw > *')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 6);
  MH.list.push({ t: Date.now(), m: M.def.name, mk: statModeKey(), map: (MAPS[curMap] && MAPS[curMap].name) || curMap, on: M.online ? 1 : 0, w: won > 0 ? 1 : won < 0 ? -1 : 0,
    k: MS.kills, d: MS.deaths, h: MS.heads, sh: MS.shots, hi: MS.hits, sc: M.me ? M.me.score | 0 : G.score | 0, tm: Math.round(MS.time), gun, gk: Math.max(0, gk),
    ts: M.def.teams && M.teamScore ? [M.teamScore[M.myTeam], M.teamScore[1 - M.myTeam]] : null, my: M.myTeam, rows, aw, wave: M.mode === 'surv' ? G.wave : undefined });
  while (MH.list.length > 40) MH.list.shift(); mhSave();
}
/* ---------- 11 + 12 career screen tabs */
const MH_TABS = ['OVERVIEW', 'WEAPONS', 'MODES', 'TRENDS', 'HISTORY'];
function mhLine(vals, w, h, col, fmt, maxV) {
  if (!vals.length) return '';
  const mx = maxV || Math.max(1, ...vals) * 1.15, n = vals.length, x = i => n === 1 ? w / 2 : 14 + i * (w - 28) / (n - 1), y = v => h - 18 - (v / mx) * (h - 34);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), avg = vals.reduce((a, b) => a + b, 0) / n;
  return `<svg viewBox="0 0 ${w} ${h}" class="mh-svg" preserveAspectRatio="none"><line x1="0" x2="${w}" y1="${y(avg)}" y2="${y(avg)}" class="avg"/><text x="${w - 4}" y="${y(avg) - 4}" text-anchor="end" class="avgt">AVG ${fmt(avg)}</text>` +
    `<polygon points="${x(0)},${h - 18} ${pts} ${x(n - 1)},${h - 18}" fill="${col}" opacity=".12"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>` +
    vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${col}"><title>${fmt(v)}</title></circle>`).join('') + `</svg>`;
}
function mhBars(vals, w, h, col) {
  if (!vals.length) return ''; const mx = Math.max(1, ...vals), n = vals.length, bw = (w - 20) / n;
  return `<svg viewBox="0 0 ${w} ${h}" class="mh-svg" preserveAspectRatio="none">${vals.map((v, i) => { const bh = (v / mx) * (h - 30); return `<rect x="${10 + i * bw + 2}" y="${h - 18 - bh}" width="${Math.max(2, bw - 4)}" height="${bh}" fill="${col}" opacity=".8"><title>${v}</title></rect>`; }).join('')}</svg>`;
}
function mhTrends(st) {
  const L = MH.list.filter(m => !!m.on === statOnline).slice(-20);
  if (!L.length) return '<div class="st-empty">Finish a match and your trends start here: K/D, accuracy and kills for your last 20 matches.</div>';
  const kd = L.map(m => m.k / Math.max(1, m.d)), acc = L.map(m => m.sh ? m.hi / m.sh * 100 : 0), kills = L.map(m => m.k);
  let bestGun = null; for (const id in st.weapons) if (ARM[id] && (!bestGun || st.weapons[id].kills > st.weapons[bestGun].kills)) bestGun = id;
  const maps = {}; for (const m of MH.list) { const o = maps[m.map] || (maps[m.map] = { n: 0, k: 0, d: 0, w: 0 }); o.n++; o.k += m.k; o.d += m.d; if (m.w > 0) o.w++; }
  const bm = Object.entries(maps).sort((a, b) => (b[1].n >= 2) - (a[1].n >= 2) || b[1].k / Math.max(1, b[1].d) - a[1].k / Math.max(1, a[1].d))[0];
  const md = Object.entries(st.modes).filter(([k, v]) => v.played >= 1 && MODES[k]).sort((a, b) => (b[1].played >= 3) - (a[1].played >= 3) || b[1].wins / b[1].played - a[1].wins / a[1].played)[0];
  const sk = L.reduce((a, m) => a + m.k, 0), sd = L.reduce((a, m) => a + m.d, 0);
  const tiles = [['BEST GUN', bestGun ? ARM[bestGun].name : '—', bestGun ? st.weapons[bestGun].kills + ' KILLS' : ''], ['BEST MAP', bm ? bm[0] : '—', bm ? `K/D ${kdS(bm[1].k, bm[1].d)} · ${bm[1].n} PLAYED` : ''],
    ['BEST MODE', md ? MODES[md[0]].name : '—', md ? `${pctS(md[1].wins, md[1].played)} WINS · ${md[1].played} PLAYED` : ''], [`LAST ${L.length}`, 'K/D ' + kdS(sk, sd), `${(sk / L.length).toFixed(1)} KILLS A MATCH`]];
  return `<div class="st-tiles mh-tiles">${tiles.map(([a, b, c]) => `<div class="st-tile"><span>${a}</span><b>${mhEsc(b)}</b><small>${c}</small></div>`).join('')}</div>` +
    `<div class="mh-wl">${L.map(m => `<i class="${m.w > 0 ? 'w' : m.w < 0 ? 'l' : 'd'}" title="${mhEsc(m.m)} · ${mhEsc(m.map)}">${m.w > 0 ? 'W' : m.w < 0 ? 'L' : 'D'}</i>`).join('')}<span>OLDEST → NEWEST</span></div>` +
    `<div class="mh-charts"><div class="mh-ch"><b>K/D RATIO</b>${mhLine(kd, 420, 150, '#7dff9a', v => v.toFixed(2))}</div><div class="mh-ch"><b>ACCURACY</b>${mhLine(acc, 420, 150, '#3ab8ff', v => Math.round(v) + '%', 100)}</div>` +
    `<div class="mh-ch wide"><b>KILLS A MATCH</b>${mhBars(kills, 860, 120, '#ffc24a')}</div></div>`;
}
function mhHistory() {
  const L = MH.list.map((m, i) => [m, i]).filter(([m]) => !!m.on === statOnline).reverse();
  if (!L.length) return '<div class="st-empty">Your finished matches show up here. Click one for its full scoreboard.</div>';
  if (MH.sel >= 0 && MH.list[MH.sel]) {
    const m = MH.list[MH.sel], tmCol = t => t === m.my ? 'my' : 'en';
    return `<button class="tab mh-back" data-mh="-1">‹ ALL MATCHES</button><div class="mh-det"><div class="mh-dh"><b class="${m.w > 0 ? 'w' : m.w < 0 ? 'l' : ''}">${m.w > 0 ? 'VICTORY' : m.w < 0 ? 'DEFEAT' : 'DRAW'}</b><span>${mhEsc(m.m)} · ${mhEsc(m.map)} · ${new Date(m.t).toLocaleString()}${m.ts ? ` · ${m.ts[0]} – ${m.ts[1]}` : ''}</span></div>` +
      `<div class="st-tiles">${[['KILLS', m.k], ['DEATHS', m.d], ['K/D', kdS(m.k, m.d)], ['ACCURACY', pctS(m.hi, m.sh)], ['HEADSHOTS', m.h], ['SCORE', m.sc], ['BEST GUN', m.gun && ARM[m.gun] ? ARM[m.gun].name + ' · ' + m.gk : '—']].map(([a, b]) => `<div class="st-tile"><span>${a}</span><b>${mhEsc(b)}</b></div>`).join('')}</div>` +
      (m.aw && m.aw.length ? `<div class="mh-aw">${m.aw.map(a => `<span>${mhEsc(a)}</span>`).join('')}</div>` : '') +
      `<table class="st-table"><tr><th>#</th><th>PLAYER</th><th>SCORE</th><th>K</th><th>D</th><th>K/D</th></tr>${m.rows.map((r, i) => `<tr class="${r.me ? 'me' : ''} ${m.ts ? tmCol(r.t) : ''}"><td>${i + 1}</td><td>${mhEsc(r.n)}${r.b ? ' <small>BOT</small>' : ''}</td><td>${r.s}</td><td>${r.k}</td><td>${r.d}</td><td>${kdS(r.k, r.d)}</td></tr>`).join('')}</table></div>`;
  }
  return `<table class="st-table mh-list"><tr><th>WHEN</th><th>MODE</th><th>MAP</th><th>RESULT</th><th>K / D</th><th>K/D</th><th>SCORE</th></tr>${L.map(([m, i]) => `<tr data-mh="${i}"><td>${mhAgo(m.t)}</td><td>${mhEsc(m.m)}</td><td>${mhEsc(m.map)}</td><td class="${m.w > 0 ? 'w' : m.w < 0 ? 'l' : ''}">${m.w > 0 ? 'WIN' : m.w < 0 ? 'LOSS' : 'DRAW'}</td><td>${m.k} / ${m.d}</td><td>${kdS(m.k, m.d)}</td><td>${m.sc}</td></tr>`).join('')}</table>`;
}
function mhAgo(t) { const s = (Date.now() - t) / 1000; return s < 3600 ? Math.max(1, Math.round(s / 60)) + ' MIN AGO' : s < 86400 ? Math.round(s / 3600) + ' H AGO' : Math.round(s / 86400) + ' DAYS AGO'; }
const _mhStats = renderStats;
renderStats = function () {
  const mine = statTab === 'TRENDS' || statTab === 'HISTORY', keep = statTab;
  if (mine) statTab = 'OVERVIEW';
  const r = _mhStats.apply(this, arguments);
  statTab = keep;
  try {
    const tabs = $('stTabs'); for (const t of ['TRENDS', 'HISTORY']) if (!tabs.querySelector(`[data-st="${t}"]`)) { const b = document.createElement('button'); b.className = 'tab'; b.dataset.st = t; b.textContent = t; b.onclick = () => { statTab = t; MH.sel = -1; sfx.ui(); renderStats(); }; tabs.appendChild(b); }
    for (const b of tabs.querySelectorAll('[data-st]')) b.classList.toggle('on', b.dataset.st === statTab);
    if (mine) { const body = $('stBody'); body.innerHTML = statTab === 'TRENDS' ? mhTrends(careerOf(statOnline)) : mhHistory();
      for (const el of body.querySelectorAll('[data-mh]')) el.onclick = () => { MH.sel = +el.dataset.mh; sfx.ui(); renderStats(); }; }
  } catch (e) { reportError(e); }
  return r;
};
statsTab = function (d) { statTab = MH_TABS[(MH_TABS.indexOf(statTab) + d + MH_TABS.length) % MH_TABS.length]; MH.sel = -1; sfx.ui(); renderStats(); };
/* ---------- 14 gun level up */
const GLV = { start: {} };
const _glvStart = startMatch;
startMatch = function () { try { GLV.start = {}; for (const d of ARMORY) GLV.start[d.id] = gsLevel(d.id); } catch (e) {} return _glvStart.apply(this, arguments); };
function glvUps() {
  const ups = []; try { for (const d of ARMORY) { const a = GLV.start[d.id], b = gsLevel(d.id); if (a && b > a) {
    const parts = slotsFor(d).flatMap(s => attFor(d, s)).filter(x => x !== stockFor(d, x.slot)).filter(x => { const l = gsPartLv(d, x); return l > a && l <= b; });
    ups.push({ d, a, b, parts }); } } } catch (e) {}
  return ups;
}
function glvHtml(ups) {
  return `<div class="glv-h">GUN LEVEL UP</div>` + ups.map(u => { const th = gunThumb(u.d.id);
    return `<div class="glv-c"><span class="glv-pic" data-glth="${u.d.id}">${th ? `<img src="${th}" alt="">` : ''}</span><div><b>${mhEsc(u.d.name)}</b><div class="glv-lv">LEVEL <em>${u.a}</em> → <strong>${u.b}</strong></div>` +
      `<small>${u.parts.length ? 'UNLOCKED: ' + u.parts.map(p => mhEsc(p.name)).join(' · ') : 'NO NEW PARTS THIS TIME'}</small></div></div>`; }).join('');
}
/* ---------- results wrapper (history + level up) */
const _mhRes = showResults;
showResults = function (winner, won) {
  const r = _mhRes.apply(this, arguments);
  try { mhRecord(won); } catch (e) { reportError(e); }
  try { mrRecord(); } catch (e) {}
  try {
    const ups = glvUps(); let box = $('glvRes');
    if (!ups.length) { if (box) box.remove(); }
    else {
      const xp = $('resXP'); if (!box && xp) { box = document.createElement('div'); box.id = 'glvRes'; xp.parentNode.insertBefore(box, xp.nextSibling); }
      if (box) box.innerHTML = glvHtml(ups);
      let pop = $('glvPop'); if (!pop) { pop = document.createElement('div'); pop.id = 'glvPop'; document.body.appendChild(pop); pop.onclick = () => pop.classList.remove('on'); }
      pop.innerHTML = glvHtml(ups.slice(0, 2)); pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
      try { tone(660, 0.12, 0.1, 'triangle'); tone(990, 0.2, 0.08, 'triangle', undefined, { delay: 0.12 }); } catch (e) {}
      clearTimeout(GLV.tm); GLV.tm = setTimeout(() => pop.classList.remove('on'), 6500);
    }
  } catch (e) { reportError(e); }
  return r;
};
setInterval(() => { try { for (const el of document.querySelectorAll('[data-glth]')) if (!el.firstChild) { const th = gunThumb(el.dataset.glth); if (th) el.innerHTML = `<img src="${th}" alt="">`; else if (THUMB.q.length) try { thumbOne(); } catch (e) {} } } catch (e) {} }, 600);
/* ---------- 13 achievement progress */
const _apCheck = achCheck;
achCheck = function () {
  const r = _apCheck.apply(this, arguments);
  try {
    if (!inMatch() || G.bench) return r;
    const c = achCnt(), A = PROG.ach; PROG.achNear = PROG.achNear || {};
    for (const a of ACH) {
      if (A[a.id] || a.v < 10) continue; const v = c[a.k] | 0, f = v / a.v, step = a.v - v === 1 ? 3 : f >= 0.9 ? 2 : f >= 0.75 ? 1 : 0;
      if (step > (PROG.achNear[a.id] | 0)) { PROG.achNear[a.id] = step; apPop(a, v); break; }
    }
  } catch (e) {}
  return r;
};
function apPop(a, v) {
  let el = $('apPop'); if (!el) { el = document.createElement('div'); el.id = 'apPop'; document.body.appendChild(el); }
  const f = clamp(v / a.v, 0, 1);
  el.innerHTML = `<small>${a.v - v === 1 ? 'ONE TO GO' : 'TROPHY PROGRESS'}</small><b>${mhEsc(a.n)}</b><span>${v.toLocaleString()} / ${a.v.toLocaleString()} · ${mhEsc(a.d)}</span><i><em style="width:${(f * 100).toFixed(1)}%"></em></i>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(apPop.t); apPop.t = setTimeout(() => el.classList.remove('on'), 3600);
}
/* ---------- 15 controller button pictures */
const PGL = { brand: 'xb', xb: PAD_NAMES.slice() };
const PG_PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'CREATE', 'OPTIONS', 'L3', 'R3', 'D-PAD UP', 'D-PAD DOWN', 'D-PAD LEFT', 'D-PAD RIGHT'];
const PG_TOK = { A: 'a', B: 'b', X: 'x', Y: 'y', '✕': 'a', '○': 'b', '□': 'x', '△': 'y', LB: 'lb', RB: 'rb', LT: 'lt', RT: 'rt', L1: 'lb', R1: 'rb', L2: 'lt', R2: 'rt' };
function pgBrand(id) { return /playstation|dualshock|dualsense|054c|sony|wireless controller/i.test(id || '') ? 'ps' : 'xb'; }
function pgSet(brand) {
  if (brand === PGL.brand) return; PGL.brand = brand; const src = brand === 'ps' ? PG_PS : PGL.xb; for (let i = 0; i < PAD_NAMES.length; i++) PAD_NAMES[i] = src[i];
  document.body.classList.toggle('pg-ps', brand === 'ps'); for (const el of document.querySelectorAll('[data-pgo]')) { el.textContent = el.dataset.pgo; delete el.dataset.pgo; }
}
function pgGlyph(tok) { const k = PG_TOK[tok]; if (!k) return null; const ps = PGL.brand === 'ps', lab = ps ? PG_PS[['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt'].indexOf(k)] : { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT' }[k];
  return `<span class="pgl ${ps ? 'ps' : 'xb'} pg-${k}">${lab}</span>`; }
function pgPass() {
  const on = usingPad();
  for (const el of document.querySelectorAll('[data-pgo]')) if (!on) { el.textContent = el.dataset.pgo; delete el.dataset.pgo; }
  if (!on) return;
  for (const el of document.querySelectorAll('.l3-pill, .l3-foot em, #lrFoot em, #mtFoot em, #lrFoot kbd, #mtFoot kbd, .cod-foot kbd, .pad-k, .hh-keys em')) {
    if (el.dataset.pgo !== undefined || el.children.length) continue; const t = el.textContent.trim(), g = pgGlyph(PGL.brand === 'ps' && PG_TOK[t] ? t : t);
    if (!g) continue; el.dataset.pgo = el.textContent; el.innerHTML = g;
  }
}
setInterval(() => { try { let gp = null; for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g && g.connected) { gp = g; break; } if (gp) pgSet(window.PG_FORCE || pgBrand(gp.id)); else if (window.PG_FORCE) pgSet(window.PG_FORCE); pgPass(); } catch (e) {} }, 500);
/* ---------- 16 text size */
if (!S.textSize) S.textSize = 'normal';
try { SCHEMA.GAMEPLAY.push({ k: 'textSize', t: 'seg', name: 'TEXT SIZE', hint: 'Makes the menus and the HUD smaller or bigger', opts: [['small', 'SMALL'], ['normal', 'NORMAL'], ['large', 'LARGE'], ['huge', 'HUGE']] }); } catch (e) {}
function tsApply() { const b = document.body; if (!b) return; for (const k of ['small', 'large', 'huge']) b.classList.toggle('ts-' + k, S.textSize === k); }
setInterval(tsApply, 400); tsApply();
/* ---------- 17 graphics previews */
const GV = { cache: {} };
const GV_MAP = { quality: 'low', post: 'post', fxQ: 'fx', perfMode: 'low', renderScale: 'res', dynRes: 'res', upscale: 'res', aa: 'aa', shadows: 'shadow', shadowDist: 'shadow', rtShadows: 'shadow', anis: 'tex', texQ: 'tex', realTex: 'tex',
  gunShader: 'shine', sheen: 'shine', shadowLift: 'lift', bloom: 'bloom', grass: 'grass', grain: 'grain', ao: 'ao', shafts: 'shafts', ssr: 'ssr', hfog: 'fog', dof: 'dof', mblur: 'mblur', lensFx: 'lens', chroma: 'chroma', tone: 'tone', ssgi: 'gi', dynLights: 'light', brightness: 'bright', fov: 'fov', adsFov: 'fov' };
function gvScene(x, w, h, f) {
  const R = mdRand ? mdRand(11) : Math.random;
  const lift = f.lift ? 18 : 0, wy = h * 0.62;
  // sky through the window + wall
  x.fillStyle = `rgb(${46 + lift},${44 + lift},${42 + lift})`; x.fillRect(0, 0, w, wy);
  if (f.tex) { for (let r = 0; r < 9; r++) for (let c = 0; c < 14; c++) { x.fillStyle = `rgba(${90 + R() * 40},${60 + R() * 20},${50 + R() * 20},.55)`; x.fillRect(c * 16 + (r % 2) * 8, r * 9, 15, 8); } }
  x.fillStyle = '#9ec4e0'; x.fillRect(18, 16, 44, 36); x.fillStyle = '#222'; x.fillRect(38, 16, 3, 36); x.fillRect(18, 33, 44, 3);
  // floor
  x.fillStyle = f.ssr ? '#26292b' : `rgb(${38 + lift},${36 + lift},${33 + lift})`; x.fillRect(0, wy, w, h - wy);
  if (f.shafts) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(40, 30, 110, h); g.addColorStop(0, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(20, 30); x.lineTo(62, 30); x.lineTo(140, h); x.lineTo(70, h); x.fill(); x.restore(); }
  // neon sign
  x.save(); if (f.bloom) { x.shadowColor = '#7dff9a'; x.shadowBlur = 16; } x.fillStyle = '#7dff9a'; x.font = 'bold 15px sans-serif'; x.fillText('OPEN', w - 70, 30); x.fillText('OPEN', w - 70, 30); x.restore();
  if (f.gi) { const g = x.createRadialGradient(w - 50, 26, 2, w - 50, 26, 70); g.addColorStop(0, 'rgba(125,255,154,.35)'); g.addColorStop(1, 'rgba(125,255,154,0)'); x.fillStyle = g; x.fillRect(w - 130, 0, 130, h); }
  if (f.light) { const g = x.createRadialGradient(w * 0.5, wy + 6, 4, w * 0.5, wy + 6, 70); g.addColorStop(0, 'rgba(255,200,120,.4)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, wy - 40, w, h); }
  // crate + soldier with shadows
  const cx = w * 0.42, cy = wy + 8;
  if (f.ao) { const g = x.createLinearGradient(0, wy - 10, 0, wy + 6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, wy - 10, w, 16); x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(cx + 18, cy + 30, 30, 5, 0, 0, 7); x.fill(); }
  if (f.shadow) { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo(cx + 36, cy + 32); x.lineTo(cx + 80, cy + 40); x.lineTo(cx + 60, cy + 46); x.lineTo(cx, cy + 34); x.fill(); x.beginPath(); x.moveTo(w * 0.72, cy + 44); x.lineTo(w * 0.95, cy + 50); x.lineTo(w * 0.9, cy + 54); x.lineTo(w * 0.7, cy + 48); x.fill(); }
  if (f.ssr) { x.save(); x.globalAlpha = 0.25; x.fillStyle = '#8a6a3a'; x.fillRect(cx, cy + 34, 36, 26); x.fillStyle = '#7dff9a'; x.fillRect(w - 70, h - 18, 40, 4); x.restore(); }
  x.fillStyle = '#8a6a3a'; x.fillRect(cx, cy, 36, 32); x.strokeStyle = '#5a4222'; x.lineWidth = 2; x.strokeRect(cx + 1, cy + 1, 34, 30); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 36, cy + 32); x.stroke();
  if (f.shine) { const g = x.createLinearGradient(cx, cy, cx + 36, cy + 32); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(0.7, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx, cy, 36, 32); }
  const sx = w * 0.78, sy = wy + 44; x.fillStyle = '#1b201c'; x.fillRect(sx - 6, sy - 46, 12, 30); x.beginPath(); x.arc(sx, sy - 52, 6, 0, 7); x.fill(); x.fillRect(sx - 6, sy - 17, 5, 17); x.fillRect(sx + 1, sy - 17, 5, 17); x.fillRect(sx - 20, sy - 40, 18, 4);
  if (f.grass) { x.strokeStyle = '#4a6a2a'; x.lineWidth = 1; for (let i = 0; i < 70; i++) { const gx = R() * w, gy = h - R() * 14; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (R() - 0.5) * 4, gy - 4 - R() * 6); x.stroke(); } }
  if (f.fog) { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(180,190,200,.45)'); g.addColorStop(0.6, 'rgba(180,190,200,.1)'); g.addColorStop(1, 'rgba(180,190,200,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
}
function gvPaint(kind, on) {
  const key = kind + on; if (GV.cache[key]) return GV.cache[key];
  const w = 220, h = 124, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const base = { tex: true, shadow: true, ao: false, bloom: false, shine: true, grass: true, light: true };
  const f = Object.assign({}, base);
  const one = { shadow: 'shadow', tex: 'tex', shine: 'shine', lift: 'lift', bloom: 'bloom', grass: 'grass', ao: 'ao', shafts: 'shafts', ssr: 'ssr', fog: 'fog', gi: 'gi', light: 'light' }[kind];
  if (one) f[one] = on;
  if (kind === 'low' || kind === 'post' || kind === 'fx') Object.assign(f, on ? { tex: true, shadow: true, ao: true, bloom: true, shine: true, grass: true, shafts: kind !== 'fx', gi: true } : { tex: false, shadow: false, ao: false, bloom: false, shine: false, grass: false, light: false });
  if (kind === 'res' && !on) { const s = document.createElement('canvas'); s.width = w / 3; s.height = h / 3; const sx = s.getContext('2d'); sx.scale(1 / 3, 1 / 3); gvScene(sx, w, h, f); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, w, h); }
  else if (kind === 'aa' && !on) { const s = document.createElement('canvas'); s.width = w / 2; s.height = h / 2; const sx = s.getContext('2d'); sx.imageSmoothingEnabled = false; sx.scale(0.5, 0.5); gvScene(sx, w, h, f); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, w, h); }
  else if (kind === 'mblur' && on) { const s = document.createElement('canvas'); s.width = w; s.height = h; gvScene(s.getContext('2d'), w, h, f); for (let i = 0; i < 6; i++) { x.globalAlpha = i ? 0.22 : 1; x.drawImage(s, i * 3, 0); } x.globalAlpha = 1; }
  else if (kind === 'dof' && on) { const s = document.createElement('canvas'); s.width = w; s.height = h; gvScene(s.getContext('2d'), w, h, f); x.filter = 'blur(2.5px)'; x.drawImage(s, 0, 0); x.filter = 'none'; x.save(); x.beginPath(); x.rect(w * 0.3, h * 0.35, w * 0.35, h * 0.6); x.clip(); x.drawImage(s, 0, 0); x.restore(); }
  else if (kind === 'chroma' && on) { const s = document.createElement('canvas'); s.width = w; s.height = h; gvScene(s.getContext('2d'), w, h, f); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.25; x.filter = 'hue-rotate(120deg)'; x.drawImage(s, 2, 0); x.filter = 'hue-rotate(-120deg)'; x.drawImage(s, -2, 0); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  else gvScene(x, w, h, f);
  if (kind === 'grain' && on) { const id = x.getImageData(0, 0, w, h), R = mdRand(3); for (let i = 0; i < id.data.length; i += 4) { const n = (R() - 0.5) * 40; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; } x.putImageData(id, 0, 0); }
  if (kind === 'tone' && on) { const s = document.createElement('canvas'); s.width = w; s.height = h; s.getContext('2d').drawImage(c, 0, 0); x.filter = 'contrast(1.25) saturate(1.2)'; x.drawImage(s, 0, 0); x.filter = 'none'; }
  if (kind === 'bright' && on) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, w, h); }
  if (kind === 'lens' && on) { const g = x.createRadialGradient(w - 50, 26, 2, w - 50, 26, 40); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(125,255,154,.15)'; for (const k of [0.5, 0.35, 0.2]) { x.beginPath(); x.arc(w - 50 - (w - 100) * (1 - k), 26 + (h - 52) * (1 - k), 6 + 10 * k, 0, 7); x.fill(); } }
  if (kind === 'fov') { if (on) { const s = document.createElement('canvas'); s.width = w; s.height = h; s.getContext('2d').drawImage(c, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(s, w * 0.15, h * 0.15, w * 0.7, h * 0.7, 0, 0, w, h); } }
  const url = c.toDataURL(); GV.cache[key] = url; return url;
}
function gvShow(k) {
  const kind = GV_MAP[k]; let el = $('gvPv');
  if (!kind) { if (el) el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'gvPv'; document.body.appendChild(el); }
  const it = SCHEMA.VIDEO.find(x => x.k === k) || { name: k }, lab = kind === 'fov' ? ['WIDE', 'NARROW'] : kind === 'res' || kind === 'aa' ? ['LOW', 'HIGH'] : ['OFF', 'ON'];
  el.innerHTML = `<small>WHAT IT CHANGES</small><b>${mhEsc(it.name)}</b><div class="gv-two"><figure><img src="${gvPaint(kind, kind === 'fov')}"><figcaption>${lab[0]}</figcaption></figure><figure class="on"><img src="${gvPaint(kind, kind !== 'fov')}"><figcaption>${lab[1]}</figcaption></figure></div><p>Drawn example, not your game</p>`;
  el.classList.add('on');
}
const _gvSet = renderSettings;
renderSettings = function () {
  const r = _gvSet.apply(this, arguments);
  try { const names = {}; for (const it of SCHEMA.VIDEO) if (it.k && it.name) names[it.name] = it.k;
    for (const row of document.querySelectorAll('#settings .setrow')) { const nm = row.querySelector('.nm'); const t = nm ? nm.firstChild && nm.firstChild.nodeType === 3 ? nm.firstChild.nodeValue.trim() : nm.textContent.trim() : ''; if (names[t] && GV_MAP[names[t]]) row.dataset.gk = names[t]; } } catch (e) {}
  return r;
};
addEventListener('mouseover', e => { if (curScreen !== 'settings') return; const r = e.target.closest && e.target.closest('[data-gk]'); if (r) gvShow(r.dataset.gk); else if (e.target.closest && e.target.closest('.setrow')) gvShow(null); }, true);
addEventListener('focusin', e => { if (curScreen !== 'settings') return; const r = e.target.closest && e.target.closest('[data-gk]'); gvShow(r ? r.dataset.gk : null); }, true);
setInterval(() => { if (curScreen !== 'settings') { const el = $('gvPv'); if (el) el.classList.remove('on'); } }, 400);
/* ---------- 18 personal tips */
const _kr = statKillAt;
statKillAt = function (x, z, head, boom) {
  try { if (MS.active && !G.bench && !boom && M && M.mode !== 'range') { const w = WEAPONS[G.cur]; if (w) { PROG.kr = PROG.kr || {}; const o = PROG.kr[w.def.cat] || (PROG.kr[w.def.cat] = { n: 0, s: 0 }); o.n++; o.s += Math.hypot(x - P.x, z - P.z); } } } catch (e) {}
  return _kr.apply(this, arguments);
};
function ptTips() {
  const out = [], st = careerOf(false), kr = PROG.kr || {}, cn = { smg: 'SMG', ar: 'RIFLE', sg: 'SHOTGUN', lmg: 'LMG', sr: 'SNIPER', mr: 'MARKSMAN', pi: 'PISTOL' };
  for (const k in kr) { const o = kr[k]; if (o.n < 15) continue; const a = o.s / o.n;
    if ((k === 'smg' || k === 'sg') && a < 11) out.push(`Your ${cn[k]} kills come at about ${Math.round(a)} m: LIGHTWEIGHT gets you into range faster`);
    if (k === 'ar' && a > 28) out.push(`Your rifle kills average ${Math.round(a)} m: a longer barrel and IRON SKIN keep those fights yours`);
    if ((k === 'sr' || k === 'mr') && a < 20) out.push(`Your ${cn[k]} kills come at only ${Math.round(a)} m: an SMG or rifle might suit how you play`); }
  if (st.shots > 800) { const acc = st.hits / st.shots; if (acc < 0.2) out.push(`Your accuracy is ${Math.round(acc * 100)}%: aim down sights past 20 m and fire in short bursts`); else if (acc > 0.4) out.push(`${Math.round(acc * 100)}% accuracy: STEADY AIM is wasted on you, try AMPED instead`); }
  if (st.kills > 60) { const hr = st.heads / st.kills; if (hr < 0.12) out.push(`Only ${Math.round(hr * 100)}% of your kills are headshots: keep your crosshair at head height while you move`); }
  let best = null; for (const id in st.weapons) if (ARM[id] && (!best || st.weapons[id].kills > st.weapons[best].kills)) best = id;
  if (best && st.weapons[best].kills > 40) { let lv = 1; try { lv = gsLevel(best); } catch (e) {} out.push(`Your best gun is the ${ARM[best].name} (${st.weapons[best].kills} kills)${lv < 20 ? `: level ${lv + 1} unlocks more parts` : ''}`); }
  const L = MH.list.slice(-10); if (L.length >= 5) { const k = L.reduce((a, m) => a + m.k, 0) / L.length, d = L.reduce((a, m) => a + m.d, 0) / L.length; out.push(`Your last ${L.length} matches: ${k.toFixed(1)} kills and ${d.toFixed(1)} deaths a match${d > k ? ' - stay near teammates and trade kills' : ''}`); }
  try { const here = MAPS[curMap] && MAPS[curMap].name, hm = MH.list.filter(m => m.map === here); if (hm.length >= 3) { const kd = hm.reduce((a, m) => a + m.k, 0) / Math.max(1, hm.reduce((a, m) => a + m.d, 0)); out.push(`Your K/D on ${here} is ${kd.toFixed(2)} over ${hm.length} matches`); } } catch (e) {}
  return out;
}
const _ptLs = showLoadScreen;
showLoadScreen = function () {
  const r = _ptLs.apply(this, arguments);
  try { const t = ptTips(), el = $('lsTip'); if (el && t.length && (Math.random() < 0.5 || window.PT_FORCE)) el.innerHTML = `<em>YOUR TIP</em>${mhEsc(t[(Math.random() * t.length) | 0])}`; } catch (e) {}
  return r;
};
/* ---------- 19 recent players */
function mrRecord() {
  if (!M || !M.online || typeof NET === 'undefined' || !NET.rem) return; PROG.recent = PROG.recent || [];
  for (const R of NET.rem.values()) { if (R.isBot || !R.fk || R.fk === MYCODE) continue;
    const o = PROG.recent.find(x => x.c === R.fk); const rec = { c: R.fk, n: R.entry.name, t: Date.now(), m: M.def.name, map: (MAPS[curMap] && MAPS[curMap].name) || curMap, same: R.entry.team === M.myTeam && !!M.def.teams };
    if (o) Object.assign(o, rec, { g: (o.g | 0) + 1 }); else PROG.recent.push(Object.assign(rec, { g: 1 })); }
  PROG.recent.sort((a, b) => b.t - a.t); PROG.recent.length = Math.min(PROG.recent.length, 30); try { saveProg(); } catch (e) {}
}
setInterval(() => { try { if (M && M.online && inMatch() && G.state !== 'over') { const n = PROG.recent ? PROG.recent.length : 0; mrRecord(); } } catch (e) {} }, 15000);
LB_COLS.recent = ['RECENT PLAYERS', () => 0];
const _mrLB = renderLeaderboard;
renderLeaderboard = function () {
  if (SOC.lbSort !== 'recent') return _mrLB.apply(this, arguments);
  $('lbTabs').innerHTML = Object.entries(LB_COLS).map(([k, [l]]) => `<button class="tab${k === SOC.lbSort ? ' on' : ''}" data-lb="${k}">${l}</button>`).join('');
  for (const b of $('lbTabs').children) b.onclick = () => { SOC.lbSort = b.dataset.lb; sfx.ui(); renderLeaderboard(); };
  const L = PROG.recent || [];
  $('lbBody').innerHTML = L.length ? `<table class="st-table mr-t"><tr><th>PLAYER</th><th>LAST MATCH</th><th>WHEN</th><th>GAMES</th><th></th></tr>${L.map(r => { const fr = FRIENDS.some(f => f.c === r.c), sent = typeof FR_PENDING !== 'undefined' && FR_PENDING.includes(r.c);
    return `<tr><td><b>${mhEsc(r.n)}</b>${r.same ? ' <small class="mr-tm">TEAMMATE</small>' : ''}</td><td>${mhEsc(r.m)} · ${mhEsc(r.map)}</td><td>${mhAgo(r.t)}</td><td>${r.g | 0}</td><td class="mr-b">` +
      (fr ? `<button class="mini" data-mr="inv:${r.c}">INVITE</button>` : `<button class="mini" data-mr="add:${r.c}"${sent ? ' disabled' : ''}>${sent ? 'REQUEST SENT' : 'ADD FRIEND'}</button>`) + '</td></tr>'; }).join('')}</table>` +
    '<div class="net-hint" style="padding:10px 2px">Real players from your recent online matches (bots are left out). Friends get an INVITE button.</div>'
    : '<div class="st-empty">Play an online match and the people you played with show up here.</div>';
  for (const b of $('lbBody').querySelectorAll('[data-mr]')) b.onclick = () => { const [a, c] = b.dataset.mr.split(':'); sfx.ui(); if (a === 'add') { socSendRequest(c); b.disabled = true; b.textContent = 'REQUEST SENT'; } else { socInvite(c); b.textContent = 'INVITED'; b.disabled = true; } };
};
/* ---------- 20 December in THE BACK ROOM */
const XM = { g: null, bulbs: [], snow: null, force: null, t: 0 };
function xmOn() { if (XM.force !== null) return !!XM.force; const d = typeof evNow === 'function' ? evNow() : new Date(); if (d.getMonth() === 11) return true; try { const e = evActive(); return !!(e && e.id === 'winter'); } catch (er) { return false; } }
function xmBuild() {
  const g = new THREE.Group(); XM.g = g; MD.g.add(g); XM.bulbs = [];
  const cols = [0xff3a2a, 0x3aff6a, 0x3a8aff, 0xffffff, 0xb070ff], wire = new THREE.MeshStandardMaterial({ color: 0x0e120e, roughness: 0.8 });
  const strand = (a, b, sag, n) => { for (let i = 0; i <= n; i++) { const u = i / n, p = new THREE.Vector3().lerpVectors(a, b, u); p.y -= Math.sin(u * Math.PI) * sag;
      const m = new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }), s = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), m); s.position.copy(p); g.add(s); XM.bulbs.push({ m, c: new THREE.Color(cols[i % cols.length]), ph: i * 1.7 });
      if (i < n) { const q = new THREE.Vector3().lerpVectors(a, b, (i + 0.5) / n); q.y -= Math.sin((i + 0.5) / n * Math.PI) * sag; const wm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, p.distanceTo(q) * 2, 4), wire); wm.position.copy(p).lerp(q, 0.5); wm.lookAt(q); wm.rotateX(Math.PI / 2); g.add(wm); } } };
  // back wall in three swags, the left wall, over the counter
  for (const [x0, x1] of [[-3.3, -1.1], [-1.1, 1.1], [1.1, 4.3]]) strand(new THREE.Vector3(x0, 3.05, -5.55), new THREE.Vector3(x1, 3.05, -5.55), 0.28, 14);
  strand(new THREE.Vector3(-3.35, 3.0, -5.4), new THREE.Vector3(-3.35, 3.0, 2.3), 0.3, 30);
  // the tree: a pot, three green cones, leaf ornaments, lights, a white star (never gold)
  const tr = new THREE.Group(); tr.position.set(-0.2, 0, -3.3); tr.scale.setScalar(0.85); g.add(tr);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.26, 18), new THREE.MeshStandardMaterial({ color: 0x5a2e1a, roughness: 0.8 })); pot.position.y = 0.13; tr.add(pot);
  const leafG = new THREE.MeshStandardMaterial({ color: 0x1f5a2a, roughness: 0.75 });
  [[0.5, 0.55, 0.55], [0.4, 0.45, 0.9], [0.28, 0.38, 1.2]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), leafG); c.position.y = y; tr.add(c); });
  const leafTex = mdCanvas(64, 64, (x) => { x.fillStyle = '#4ad06a'; x.translate(32, 50); for (let i = -3; i <= 3; i++) { x.save(); x.rotate(i * 0.38); x.beginPath(); x.ellipse(0, -18 + Math.abs(i) * 3, 4, 18 - Math.abs(i) * 3, 0, 0, 7); x.fill(); x.restore(); } x.fillRect(-1, 0, 2, 12); });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.4 + (i % 3) * 0.3, r = 0.42 - (i % 3) * 0.11; const s = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: leafTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    s.position.set(Math.cos(a) * r, y, Math.sin(a) * r); s.lookAt(Math.cos(a) * 3, y, Math.sin(a) * 3); tr.add(s); }
  for (let i = 0; i < 26; i++) { const a = i * 1.1, y = 0.35 + (i / 26) * 1.0, r = 0.5 * (1 - (y - 0.3) / 1.15) + 0.03, m = new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }), s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), m);
    s.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tr.add(s); XM.bulbs.push({ m, c: new THREE.Color(cols[i % cols.length]), ph: i * 0.9 }); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xf2f6ff })); star.position.y = 1.43; star.scale.set(1, 1.3, 0.4); tr.add(star); XM.star = star;
  // the frosty window on the left wall with snow outside
  const win = new THREE.Group(); win.position.set(-1.95, 2.45, -5.5); g.add(win);
  const night = mdCanvas(256, 192, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1430'); gr.addColorStop(1, '#2a3a5a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#dfe8f4'; x.fillRect(0, h * 0.8, w, h * 0.2);
    x.fillStyle = '#0d1420'; for (let i = 0; i < 6; i++) x.fillRect(i * 46, h * 0.5 - (i % 2) * 20, 38, h * 0.32 + (i % 2) * 20); x.fillStyle = '#ffd98a'; for (let i = 0; i < 9; i++) x.fillRect(10 + i * 27, h * 0.6 + (i % 3) * 8, 5, 5); });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshBasicMaterial({ map: night })); win.add(pane);
  const frost = mdCanvas(256, 192, (x, w, h) => { const R = mdRand(9); for (let i = 0; i < 1600; i++) { const ex = Math.min(R(), R()) * 0.5, side = (i % 4), px = side === 0 ? ex * w : side === 1 ? w - ex * w : R() * w, py = side === 2 ? ex * h : side === 3 ? h - ex * h : R() * h;
      if (side > 1 || side < 2) { x.fillStyle = `rgba(235,245,255,${0.15 + R() * 0.4})`; x.fillRect(px, py, 1 + R() * 2.5, 1 + R() * 2.5); } }
    const gr = x.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.65); gr.addColorStop(0, 'rgba(230,240,255,0)'); gr.addColorStop(1, 'rgba(230,240,255,.7)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshBasicMaterial({ map: frost, transparent: true, depthWrite: false })); fp.position.z = 0.02; win.add(fp);
  const fr = new THREE.MeshStandardMaterial({ color: 0x1a1c1c, roughness: 0.6 }); for (const [w, h, x, y] of [[1.0, 0.06, 0, 0.34], [1.0, 0.06, 0, -0.34], [0.06, 0.74, -0.47, 0], [0.06, 0.74, 0.47, 0], [0.04, 0.62, 0, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), fr); b.position.set(x, y, 0.02); win.add(b); }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8eef4, roughness: 0.9 })); sill.position.set(0, -0.37, 0.07); win.add(sill);
  const n = 90, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 0.84; pos[i * 3 + 1] = (Math.random() - 0.5) * 0.58; pos[i * 3 + 2] = 0.005; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  XM.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.012, transparent: true, opacity: 0.9, depthWrite: false })); XM.snow.frustumCulled = false; win.add(XM.snow);
  // a stocking on the left rack
  const sto = new THREE.Group(); sto.position.set(-1.35, 1.0, -1.75); g.add(sto);
  const red = new THREE.MeshStandardMaterial({ color: 0x9a1a1a, roughness: 0.9 }), wht = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 1 });
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.05), red); leg.position.y = -0.12; sto.add(leg); const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.05), red); foot.position.set(0.03, -0.235, 0); sto.add(foot);
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.06), wht); cuff.position.y = 0.01; sto.add(cuff);
  g.traverse(o => o.layers.set(MD_L));
}
function xmTick(dt) {
  if (!XM.g) return; XM.t += dt; const t = XM.t, lit = MD.intro == null ? 1 : clamp((MD.intro - (MD_SEQ.tube || 0) - 1) / 1.2, 0, 1);
  for (const b of XM.bulbs) { const k = lit * (0.55 + 0.45 * Math.max(0, Math.sin(t * 1.6 + b.ph))); b.m.color.copy(b.c).multiplyScalar(0.15 + k); }
  if (XM.star) { XM.star.rotation.y = t * 0.6; XM.star.material.color.setScalar(0.3 + 0.7 * lit); }
  if (XM.snow) { const p = XM.snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (0.05 + (i % 5) * 0.012), x = p.getX(i) + Math.sin(t + i) * dt * 0.01; if (y < -0.29) { y = 0.29; x = (Math.random() - 0.5) * 0.84; } p.setXY(i, x, y); } p.needsUpdate = true; }
}
const _xmTick = mdTick;
mdTick = function (dt) {
  const r = _xmTick.apply(this, arguments);
  try { if (MD.built && MD.g && !MD.failed) { const on = xmOn(); if (on && !XM.g) xmBuild(); if (XM.g) { XM.g.visible = on; if (on && MD.on) xmTick(dt || 0.016); } } } catch (e) { reportError(e); XM.g = XM.g || {}; }
  return r;
};
(function () {
  const st = document.createElement('style');
  st.textContent = `.mh-tiles .st-tile b,.mh-tiles .st-tile .v{font-size:clamp(16px,1.7vw,28px);overflow-wrap:anywhere;line-height:1.1}.mh-tiles .st-tile small{display:block;font-size:10px;letter-spacing:.1em;opacity:.6;margin-top:4px}
.mh-wl{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:12px 0}.mh-wl i{font-style:normal;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;background:rgba(255,255,255,.08)}
.mh-wl i.w{background:rgba(95,220,106,.3);color:#9cff9a}.mh-wl i.l{background:rgba(255,90,74,.25);color:#ff9a8a}.mh-wl span{margin-left:8px;font-size:9.5px;letter-spacing:.16em;opacity:.5}
.mh-charts{display:grid;grid-template-columns:1fr 1fr;gap:12px}.mh-ch{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);padding:8px 10px}.mh-ch.wide{grid-column:1/-1}
.mh-ch b{display:block;font-size:10px;letter-spacing:.18em;opacity:.7;margin-bottom:4px}.mh-svg{width:100%;height:105px;display:block}.mh-ch.wide .mh-svg{height:85px}
.mh-svg .avg{stroke:rgba(255,255,255,.25);stroke-dasharray:4 4}.mh-svg .avgt{fill:rgba(255,255,255,.5);font-size:10px;letter-spacing:.1em}
.mh-list tr[data-mh]{cursor:pointer}.mh-list tr[data-mh]:hover td{background:rgba(125,255,154,.08)}.mh-list td.w,.mh-dh b.w{color:#7dff9a}.mh-list td.l,.mh-dh b.l{color:#ff7a6a}
.mh-back{margin-bottom:10px}.mh-dh{display:flex;align-items:baseline;gap:14px;margin-bottom:10px}.mh-dh b{font-size:24px;letter-spacing:.08em}.mh-dh span{font-size:11px;letter-spacing:.1em;opacity:.7}
.mh-aw{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.mh-aw span{font-size:10px;letter-spacing:.12em;padding:4px 8px;border:1px solid rgba(255,210,74,.4);color:#ffd98a}
.mh-det tr.my td:first-child{border-left:3px solid #3ab8ff}.mh-det tr.en td:first-child{border-left:3px solid #ff8a3a}.mh-det small{opacity:.5;font-size:9px}
#glvRes{border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);padding:10px 12px}#results .panel.res.es .res-body:not([data-es="prog"]) #glvRes{display:none}
.glv-h{font-size:10px;letter-spacing:.2em;color:#7dff9a;margin-bottom:6px}.glv-c{display:flex;gap:12px;align-items:center;padding:6px 0}.glv-pic{flex:none;width:130px;height:56px;background:rgba(0,0,0,.3)}.glv-pic img{width:100%;height:100%;object-fit:contain}
.glv-c b{font-size:15px;letter-spacing:.06em}.glv-lv{font-size:12px;letter-spacing:.12em;margin:2px 0}.glv-lv em{font-style:normal;opacity:.6}.glv-lv strong{color:#7dff9a;font-size:16px}.glv-c small{font-size:10px;letter-spacing:.08em;opacity:.75}
#glvPop{position:fixed;left:2vw;bottom:14vh;z-index:70;width:400px;padding:12px 14px;background:linear-gradient(90deg,rgba(8,18,10,.95),rgba(8,18,10,.8));border-left:3px solid #7dff9a;color:#e8ffe8;transform:translateX(-120%);transition:transform .45s cubic-bezier(.2,.9,.3,1.2);cursor:pointer}
#glvPop.on{transform:none}
#apPop{position:fixed;right:2vw;top:22vh;z-index:9;width:280px;padding:10px 14px;background:rgba(10,14,11,.9);border-right:3px solid #ffd24a;color:#f4f4e8;pointer-events:none;opacity:0;transform:translateX(30px);transition:opacity .3s,transform .3s}
#apPop.on{opacity:1;transform:none}#apPop small{font-size:9.5px;letter-spacing:.2em;color:#ffd24a}#apPop b{display:block;font-size:16px;letter-spacing:.06em;margin:2px 0}#apPop span{font-size:10.5px;opacity:.75}
#apPop i{display:block;height:4px;margin-top:6px;background:rgba(255,255,255,.1)}#apPop i em{display:block;height:100%;background:linear-gradient(90deg,#c9962a,#ffd24a)}
.pgl{display:inline-flex;align-items:center;justify-content:center;min-width:1.55em;height:1.55em;padding:0 .3em;border-radius:50%;font:700 .82em/1 sans-serif;color:#fff;background:#333;box-shadow:inset 0 -2px 0 rgba(0,0,0,.35);vertical-align:middle;letter-spacing:0}
.pgl.xb.pg-a{background:#3fa83a}.pgl.xb.pg-b{background:#d6352c}.pgl.xb.pg-x{background:#2f6fd6}.pgl.xb.pg-y{background:#d6a22c;color:#111}
.pgl.ps{background:#1e2126;border:1px solid #555}.pgl.ps.pg-a{color:#7aa6ff}.pgl.ps.pg-b{color:#ff6a6a}.pgl.ps.pg-x{color:#ff8ad8}.pgl.ps.pg-y{color:#5fe0b0}
.pgl.pg-lb,.pgl.pg-rb,.pgl.pg-lt,.pgl.pg-rt{border-radius:5px;background:#2a2d31;border:1px solid #666;font-size:.72em;min-width:2.2em}
body.ts-small .screen:not(#menu),body.ts-small #hud{zoom:.9}body.ts-large .screen:not(#menu),body.ts-large #hud{zoom:1.12}body.ts-huge .screen:not(#menu),body.ts-huge #hud{zoom:1.25}
#gvPv{position:fixed;right:2vw;bottom:10vh;z-index:80;width:480px;padding:10px 14px;background:rgba(8,12,9,.95);border:1px solid rgba(125,255,154,.25);border-top:2px solid #7dff9a;color:#e8ffe8;pointer-events:none;display:none}
#gvPv.on{display:block}#gvPv small{font-size:9.5px;letter-spacing:.2em;color:#7dff9a}#gvPv b{display:block;font-size:15px;letter-spacing:.06em;margin:2px 0 8px}
#gvPv .gv-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}#gvPv figure{margin:0}#gvPv img{width:100%;display:block;border:1px solid rgba(255,255,255,.1)}
#gvPv figcaption{font-size:9.5px;letter-spacing:.2em;margin-top:4px;opacity:.6}#gvPv figure.on figcaption{color:#7dff9a;opacity:1}#gvPv p{margin:6px 0 0;font-size:9px;letter-spacing:.12em;opacity:.4}
.mr-t td{text-align:left}.mr-t .mr-b{text-align:right}.mr-t .mini{width:auto;padding:0 12px;height:26px}.mr-tm{font-size:9px;letter-spacing:.14em;color:#3ab8ff}`;
  document.head.appendChild(st);
})();
window.MH_GET = () => MH; window.XM_GET = () => XM; window.PG_GET = () => PGL; window.GV_PAINT = gvPaint; window.PT_TIPS = () => ptTips();
