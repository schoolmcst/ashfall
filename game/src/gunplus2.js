/* ================================================================== GUNS PLUS 2 (1.2.156)
   Follow-ups to the gunsmith work (owner: "do it all"):
   1. GUN LEVEL TRACK: LEVEL TRACK in the gunsmith (click the level box or T) lists levels 1-20, the kills each needs and
      what it unlocks (parts from gsPartLv, and a GUN LEVEL CHARM at 13-20: GL_CH, account wide, owned the first time any
      gun reaches that level). A gun levelling up mid-match shows a GUN LEVEL UP banner with what it unlocked
      (grindKill wrapper compares gsLevel before / after).
   2. BUILD OF THE WEEK: a seeded build per gun per week (gs2Weekly) at the top of the BUILDS drawer, and FROM YOUR FRIENDS:
      the friend card carries bd = your current build on your 3 most-used guns ([gun, {slot: part}]); friends' builds for
      the open gun are listed with LOAD.
   3. RANGE: every hit on a range dummy pops the body zone and the damage at the hit height (gbZoneMul wrapper), and a
      DISTANCE DUMMY straight ahead you move with [ and ] (5-80 m, RG2.d; it is a normal range spot, RG2.spot).
   11. TTK CHART: ADVANCED shows time-to-kill over distance (ms, upper body, from the bands and fire rate) for the gun, and
      the compared / previewed one as a second line, so it redraws as you hover parts or guns.
   ================================================================== */
const GL_CH = [[13, 'THE SEED', 'orb', [0x6a4a2a, 0x3aff6a, 0xa8ff9a]], [14, 'THE ROOTS', 'cube', [0x4a3018, 0x9a7a4a]], [15, 'THE STEM', 'leaf', [0x5aa83a, 0x1a3a10, 0x9aff7a]],
  [16, 'THE FAN LEAF', 'leaf', [0x3aff6a, 0x0a3a1a, 0x7aff9a], { spin: 1 }], [17, 'THE BUD', 'gem', [0x8aff6a, 0xffffff, 0x4ac83a], { spin: 1 }], [18, 'THE TRICHOME', 'orb', [0xe8f0ff, 0xb8c8e0, 0xffffff], { spin: 1 }],
  [19, 'THE CURE', 'jar', [0xe8e0c8, 0x6aa83a, 0x2a1a10]], [20, 'THE HARVEST', 'skull', [0x9aff7a, 0x3aff6a], { glowEyes: 1 }]];
for (const [n, name, t, c, o] of GL_CH) { const it = { id: 'gl_ch_' + n, name: `${name} CHARM`, kind: 'charm', r: n >= 18 ? 3 : 2, gl: n, g: Object.assign({ t, c }, o || {}) }; COSM.push(it); COS[it.id] = it; }
const _gs2How = howToGet;
howToGet = function (c) { return c && c.gl ? `GET ANY GUN TO GUN LEVEL ${c.gl}` : _gs2How.apply(this, arguments); };
function gs2Grant(L) {   // charms for every level up to L
  let got = null; for (const [n] of GL_CH) if (L >= n && !PROG.owned['gl_ch_' + n]) { PROG.owned['gl_ch_' + n] = Date.now(); got = COS['gl_ch_' + n]; }
  return got;
}
(function gs2Back() { try { let top = 1; for (const g in PROG.grind || {}) top = Math.max(top, gsLevel(g)); if (gs2Grant(top)) saveProg(); } catch (e) {} })();
// what a level gives on this gun
function gs2Rewards(d, L) {
  const parts = slotsFor(d).flatMap(s => attFor(d, s)).filter(a => a !== stockFor(d, a.slot) && gsPartLv(d, a) === L), ch = GL_CH.find(x => x[0] === L);
  return { parts, ch: ch ? COS['gl_ch_' + L] : null };
}
const _gs2Kill = grindKill;
grindKill = function () {
  const w = WEAPONS[G.cur], gun = w && w.def && w.def.id, L0 = gun ? gsLevel(gun) : 0;
  const r = _gs2Kill.apply(this, arguments);
  try {
    if (gun && !G.bench) { const L = gsLevel(gun); if (L > L0) {
      const d = ARM[gun], rw = gs2Rewards(d, L), ch = gs2Grant(L); if (ch) saveProg();
      const what = rw.parts.map(a => a.name).concat(ch ? [ch.name] : []);
      showBanner(`GUN LEVEL ${L}`, `${d.name}${what.length ? ' · UNLOCKED ' + what.join(', ') : L >= GS_MAXLV ? ' · MAX LEVEL' : ''}`);
      try { sfx.streak(); } catch (e) {}
      GS2.last = { gun, L, what };
    } }
  } catch (e) { reportError(e); }
  return r;
};
const GS2 = { last: null };
function gs2TrackHtml(d) {
  const L = gsLevel(d.id), k = gsKills(d.id);
  let rows = '';
  for (let n = 1; n <= GS_MAXLV; n++) {
    const rw = gs2Rewards(d, n), got = n <= L, items = rw.parts.map(a => `<span class="p">${l3Esc(a.name)}</span>`).concat(rw.ch ? [`<span class="c">${l3Esc(rw.ch.name)}${PROG.owned[rw.ch.id] ? ' ✓' : ''}</span>`] : []);
    rows += `<div class="gs2-tr${got ? ' got' : ''}${n === L ? ' cur' : ''}"><b>${n}</b><small>${n === 1 ? 'START' : gsNeed(n) + ' KILLS'}</small><div>${items.join('') || '<span class="e">—</span>'}</div></div>`;
  }
  return `<div class="l3-dh"><b>LEVEL TRACK</b><span>${l3Esc(d.name)} · LEVEL ${L} · ${k} KILLS</span><button class="l3-x" data-l3="x" data-close="1">‹ BACK</button></div><div class="l3-items gs2-track">${rows}</div>`;
}
/* ---------- build of the week + friends' builds */
const GS2_WKN = ['THE LONG TOKE', 'HOTBOX SPECIAL', 'THE CLOSER', 'QUIET STORM', 'THE ROLLER', 'DANK SNIPER', 'THE GREEN LINE', 'SMOKE SCREEN', 'THE HEAVY HITTER', 'NIGHT SHIFT'];
function gs2Weekly(d) {
  let h = 7; for (const c of wkKey() + d.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const R = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
  const slots = slotsFor(d).filter(s => attFor(d, s).some(a => a !== stockFor(d, s))), a = {};
  for (let i = slots.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [slots[i], slots[j]] = [slots[j], slots[i]]; }
  for (const s of slots.slice(0, GB_PICKS)) { const L = attFor(d, s).filter(x => x !== stockFor(d, s) && attOK(x, d)); if (L.length) a[s] = L[(R() * L.length) | 0].id; }
  return { n: GS2_WKN[(R() * GS2_WKN.length) | 0], a };
}
function gs2MyBuilds() {   // for the friend card: my current build on my 3 most-used guns
  try { return Object.keys(PROG.grind || {}).filter(g => ARM[g]).sort((a, b) => gsKills(b) - gsKills(a)).slice(0, 3).map(g => [g, gsNow(ARM[g])]); } catch (e) { return []; }
}
const _gs2Card = socMyCard;
socMyCard = function () { const c = _gs2Card.apply(this, arguments); try { c.bd = gs2MyBuilds(); } catch (e) {} return c; };
function gs2FriendBuilds(d) {
  const out = []; try { for (const f of (typeof FRIENDS !== 'undefined' ? FRIENDS : [])) for (const b of (Array.isArray(f.bd) ? f.bd : [])) if (Array.isArray(b) && b[0] === d.id && b[1] && typeof b[1] === 'object') out.push({ n: f.n || 'FRIEND', a: b[1] }); } catch (e) {}
  return out.slice(0, 6);
}
const gs2Parts = (d, a) => Object.values(a || {}).map(id => ATT_BY_ID[id]).filter(Boolean).map(p => `<span${gsLocked(d, p) ? ' class="lk"' : ''}>${l3Esc(p.name)}</span>`).join('') || '<span>FACTORY</span>';
const _gs2BH = gsBuildsHtml;
gsBuildsHtml = function (d) {
  const h = _gs2BH.apply(this, arguments), w = gs2Weekly(d), fr = gs2FriendBuilds(d);
  const top = `<div class="gs2-wk"><small>BUILD OF THE WEEK</small><b>${l3Esc(w.n)}</b><div class="gs-parts">${gs2Parts(d, w.a)}</div><button class="l3-btn" data-l3="gs2:wk">LOAD IT</button></div>` +
    `<div class="gs2-fh">FROM YOUR FRIENDS</div>` + (fr.length ? fr.map((b, i) => `<div class="l3-it gs-b"><b>${l3Esc(b.n)}</b><div class="gs-parts">${gs2Parts(d, b.a)}</div><div class="gs-bb"><button class="l3-btn" data-l3="gs2:fr:${i}">LOAD</button></div></div>`).join('')
      : `<div class="l3-empty">NO FRIEND RUNS THE ${l3Esc(d.name)} YET</div>`);
  return h.replace('<div class="l3-items">', '<div class="l3-items">' + top + '<div class="gs2-fh">YOUR BUILDS</div>');
};
/* ---------- the gunsmith: track drawer, actions, TTK chart */
const _gs2Drawer = l3Drawer;
l3Drawer = function () { const dr = $('l3Dr'); if (dr && L3.drawer === 'track') { dr.innerHTML = gs2TrackHtml(l3Def()); return; } return _gs2Drawer.apply(this, arguments); };
const _gs2Render = l3Render;
l3Render = function () {
  const r = _gs2Render.apply(this, arguments);
  try { const lv = document.querySelector('#l3 .gs-lv'); if (lv && !lv.dataset.l3) { lv.dataset.l3 = 'gs2:track'; lv.title = 'LEVEL TRACK (T)'; lv.insertAdjacentHTML('beforeend', '<em class="gs2-tk">LEVEL TRACK ›</em>'); } } catch (e) {}
  return r;
};
const _gs2Act = l3Act;
l3Act = function (a) {
  const p = String(a).split(':'); if (p[0] !== 'gs2') return _gs2Act.apply(this, arguments);
  const d = l3Def();
  if (p[1] === 'track') { L3.drawer = L3.drawer === 'track' ? null : 'track'; L3.hov = null; loPreview = null; l3Render(); sfx.ui(); return; }
  const b = p[1] === 'wk' ? gs2Weekly(d) : p[1] === 'fr' ? gs2FriendBuilds(d)[+p[2]] : null; if (!b) return;
  const [n, sk] = gsApply(d, b.a); sfx.ui(); L3.drawer = null; l3Render(); gsMsg(`${b.n} LOADED · ${n} PARTS${sk ? ` · ${sk} SKIPPED (LOCKED)` : ''}`);
};
addEventListener('keydown', e => {
  if (curScreen !== 'loadout' || L3.mode !== 'gs' || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  if (e.code === 'KeyT') { e.preventDefault(); e.stopImmediatePropagation(); l3Act('gs2:track'); }
}, true);
function gs2Ttk(def, s) {   // [[metres, ms]] steps
  if (!s || s.blast || !s.bands || !s.dmg) return null;
  const per = def.cat === 'sg' ? (s.pellets || 1) * (def.sgF || 0.7) : 1, d = { burst: def.burst, burstGap: def.burstGap, interval: s.interval || def.interval };
  const top = Math.min(110, Math.max(45, (s.bands[s.bands.length - 1] || [60])[0] * 1.3)), out = [];
  for (let m = 0; m <= top; m += 1) { const k = gbFallAt(s, m), n = Math.max(1, Math.ceil(GB_HP / (s.dmg * k * per) - 1e-9)); out.push([m, gbTTK(d, n), n]); }
  return out;
}
function gs2Chart(defA, sA, defB, sB) {
  const A = gs2Ttk(defA, sA); if (!A) return '';
  const B = defB && sB ? gs2Ttk(defB, sB) : null, X = Math.max(A[A.length - 1][0], B ? B[B.length - 1][0] : 0);
  const Y = Math.max(200, ...A.map(p => p[1]), ...(B || []).map(p => p[1])) * 1.1, W = 300, H = 104, px = m => 26 + m / X * (W - 32), py = t => 8 + (1 - t / Y) * (H - 26);
  const path = L => L.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join('');
  const grid = [0, 0.25, 0.5, 0.75, 1].map(f => `<line x1="26" x2="${W - 6}" y1="${py(Y * f / 1.1)}" y2="${py(Y * f / 1.1)}" class="g"/><text x="22" y="${py(Y * f / 1.1) + 3}" text-anchor="end">${Math.round(Y * f / 1.1)}</text>`).join('') +
    [0, 0.25, 0.5, 0.75, 1].map(f => `<text x="${px(X * f)}" y="${H - 4}" text-anchor="middle">${Math.round(X * f)}m</text>`).join('');
  const close = A[0];
  return `<div class="gs2-ttk"><div class="gs2-th">TIME TO KILL · MS OVER DISTANCE<span>${close[2]} HIT${close[2] > 1 ? 'S' : ''} · ${Math.round(close[1])} MS UP CLOSE</span></div><svg viewBox="0 0 ${W} ${H}">${grid}<path d="${path(A)}" class="a"/>${B ? `<path d="${path(B)}" class="b"/>` : ''}</svg>` +
    `<div class="gs2-lg"><span class="a">${l3Esc(defA.name)}</span>${B ? `<span class="b">${l3Esc(defB === defA ? 'WITH THE PART' : defB.name)}</span>` : ''}<span>LOWER IS FASTER</span></div></div>`;
}
const _gs2Adv = l3AdvFill;
l3AdvFill = function () {
  const r = _gs2Adv.apply(this, arguments);
  try {
    const el = $('l3Adv'); if (!el || !L3.mode) return r;
    const d = l3Def(); let A = d, sA = computeStats(d), B = null, sB = null;
    if (L3.mode === 'ws') { if (GS.pin && ARM[GS.pin]) { A = ARM[GS.pin]; sA = computeStats(A); const o = loPrevW && loPrevW !== A ? loPrevW : d !== A ? d : null; if (o) { B = o; sB = computeStats(o); } }
      else if (loPrevW && loPrevW !== d) { B = loPrevW; sB = computeStats(loPrevW); } }
    else if (loPreview) { B = d; sB = computeStats(d, loPreview); }
    const html = gs2Chart(A, sA, B, sB); if (!html) return r;
    const h = el.querySelector('.l3-advh'); if (h) h.insertAdjacentHTML('afterend', html); else el.insertAdjacentHTML('afterbegin', html);
  } catch (e) { reportError(e); }
  return r;
};
/* ---------- range: zone pops and the distance dummy */
const GS2_ZY = { head: 1.68, neck: 1.52, upper: 1.32, lower: 1.05, limb: 0.7 }, GS2_ZN = { head: 'HEAD', neck: 'NECK', upper: 'UPPER BODY', lower: 'LOWER BODY', limb: 'LIMB' };
const GS2_ZC = { head: '#ff5a4a', neck: '#ff9a4a', upper: '#ffd24a', lower: '#bfe86a', limb: '#8fc8ff' };
const _gs2Zone = gbZoneMul;
gbZoneMul = function (w, ud) {
  const k = _gs2Zone.apply(this, arguments);
  try {
    if (M && M.mode === 'range' && ud && ud.enemy && ud.enemy.dummy && !G.noRender) {
      const z = ud.head ? 'head' : GB_ZMAP[ud.zone] || 'upper', e = ud.enemy, p = e.group.position, dist = Math.hypot(p.x - P.x, p.z - P.z);
      const per = w.def && w.def.cat === 'sg' ? 1 : 1, dmg = Math.round((w.dmg || 0) * (gbFallAt(w, dist) || 1) * (k || 1) * per);
      gs2Pop(p.x, p.y + GS2_ZY[z], p.z, `${GS2_ZN[z]} ${dmg}`, GS2_ZC[z]);
    }
  } catch (e) {}
  return k;
};
const GS2P = [];
function gs2Pop(x, y, z, txt, col) {
  const d = document.createElement('div'); d.className = 'gs2-pop'; d.textContent = txt; d.style.color = col; ($('hud') || document.body).appendChild(d);
  GS2P.push({ d, v: new THREE.Vector3(x, y, z), t: 0, dx: (Math.random() - 0.5) * 30 });
  while (GS2P.length > 14) GS2P.shift().d.remove();
}
function gs2PopTick(dt) {
  for (let i = GS2P.length - 1; i >= 0; i--) {
    const o = GS2P[i]; o.t += dt; if (o.t > 1.1) { o.d.remove(); GS2P.splice(i, 1); continue; }
    const v = o.v.clone().project(camera); if (v.z > 1) { o.d.style.display = 'none'; continue; }
    o.d.style.display = ''; o.d.style.left = ((v.x * 0.5 + 0.5) * innerWidth + o.dx) + 'px'; o.d.style.top = ((-v.y * 0.5 + 0.5) * innerHeight - o.t * 46) + 'px'; o.d.style.opacity = String(Math.min(1, (1.1 - o.t) * 3));
  }
}
const RG2 = { d: 0, spot: null };
function gs2DistSet(d) {
  d = clamp(Math.round(d / 5) * 5, 5, 80); RG2.d = d;
  let s = RG2.spot;
  if (s) { if (s.e) { const i = enemies.indexOf(s.e); if (i >= 0) enemies.splice(i, 1); scene.remove(s.e.group); const j = RG.dummies.indexOf(s.e); if (j >= 0) RG.dummies.splice(j, 1); }
    if (s.label) scene.remove(s.label); if (s.ring) scene.remove(s.ring); s.label = s.ring = s.e = null; }
  else { s = RG2.spot = { strafe: false, t: 0, dist: true }; RG.spots.push(s); }
  let c = null;   // straight ahead if you can see it, else the nearest clear line a little to the side
  for (const da of [0, 0.08, -0.08, 0.16, -0.16, 0.26, -0.26, 0.4, -0.4]) { const a = P.yaw + da, q = openNear(P.x - Math.sin(a) * d, P.z - Math.cos(a) * d);
    if (!c) c = q; let ok = false; try { ok = gridClear(P.x, P.z, q.x, q.z, (P.y || 0) + 1.5, (P.y || 0) + 1.5); } catch (e) {} if (ok) { c = q; break; } }
  s.x = c.x; s.z = c.z; s.y = groundAt(c.x, c.z, (P.y || 0) + 1.5);
  rangeDummy(s); gs2DistHud();
}
function gs2DistHud() {
  let el = $('gs2Dist'); const on = M && M.mode === 'range' && RG.on && G.state === 'playing';
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'gs2Dist'; ($('hud') || document.body).appendChild(el); }
  const t = RG2.spot ? `DISTANCE DUMMY <b>${RG2.d} M</b> · <em>[</em> <em>]</em> TO MOVE IT` : `<em>[</em> <em>]</em> PUT A DUMMY STRAIGHT AHEAD`;
  if (el._t !== t) { el._t = t; el.innerHTML = t; } el.style.display = '';
}
addEventListener('keydown', e => {
  if (!(M && M.mode === 'range' && RG.on && G.state === 'playing') || e.repeat) return;
  if (e.code === 'BracketRight') gs2DistSet((RG2.d || 20) + (RG2.spot ? 5 : 0));
  else if (e.code === 'BracketLeft') gs2DistSet((RG2.d || 20) - (RG2.spot ? 5 : 0));
});
const _gs2RT = rangeTick;
rangeTick = function (dt) { const r = _gs2RT.apply(this, arguments); try { gs2PopTick(dt); gs2DistHud(); } catch (e) {} return r; };
const _gs2Clear = clearMatch;
clearMatch = function () { RG2.spot = null; RG2.d = 0; for (const o of GS2P) o.d.remove(); GS2P.length = 0; const el = $('gs2Dist'); if (el) el.style.display = 'none'; return _gs2Clear.apply(this, arguments); };
(() => {
  const st = document.createElement('style');
  st.textContent = `#l3 .gs-lv[data-l3]{cursor:pointer}#l3 .gs-lv[data-l3]:hover{border-color:rgba(160,230,140,.45)}#l3 .gs2-tk{float:right;font-style:normal;font-size:9.5px;letter-spacing:.14em;color:#9ef07a;margin-top:-14px}
#l3 .gs2-track{display:flex;flex-direction:column;gap:3px}#l3 .gs2-tr{display:grid;grid-template-columns:30px 70px 1fr;align-items:center;gap:6px;padding:4px 6px;background:rgba(255,255,255,.03);border-left:3px solid rgba(255,255,255,.1)}
#l3 .gs2-tr b{font-size:14px;color:#cfd8c8}#l3 .gs2-tr small{font-size:9px;letter-spacing:.1em;opacity:.6}#l3 .gs2-tr div{display:flex;flex-wrap:wrap;gap:3px 6px;font-size:10px;letter-spacing:.05em}
#l3 .gs2-tr .p{color:#cfe8c0}#l3 .gs2-tr .c{color:#c8a8ff}#l3 .gs2-tr .e{opacity:.35}#l3 .gs2-tr.got{border-left-color:#5fbf4a;background:rgba(95,191,74,.08)}#l3 .gs2-tr.cur{border-left-color:#bff59f;background:rgba(160,240,120,.16)}#l3 .gs2-tr.cur b{color:#bff59f}
#l3 .gs2-wk{background:linear-gradient(90deg,rgba(60,120,50,.35),rgba(20,30,20,.4));border:1px solid rgba(160,230,140,.35);padding:8px 10px;margin-bottom:8px}#l3 .gs2-wk small{display:block;font-size:9px;letter-spacing:.22em;color:#9ef07a}#l3 .gs2-wk b{font-size:13px;letter-spacing:.1em}
#l3 .gs2-fh{font-size:9.5px;letter-spacing:.2em;opacity:.65;margin:8px 0 4px}
#l3 .gs2-ttk{margin:4px 0 8px}#l3 .gs2-th{font-size:10px;letter-spacing:.14em;color:#d8f5c8;display:flex;justify-content:space-between;gap:8px}#l3 .gs2-th span{opacity:.65;font-size:9px}
#l3 .gs2-ttk svg{width:100%;height:auto;display:block;background:rgba(0,0,0,.28)}#l3 .gs2-ttk text{font-size:7px;fill:rgba(255,255,255,.5)}#l3 .gs2-ttk .g{stroke:rgba(255,255,255,.08)}
#l3 .gs2-ttk path{fill:none;stroke-width:2}#l3 .gs2-ttk path.a{stroke:#9ef07a}#l3 .gs2-ttk path.b{stroke:#ffb84a;stroke-dasharray:4 3}
#l3 .gs2-lg{display:flex;gap:10px;font-size:9px;letter-spacing:.1em;opacity:.8;margin-top:2px}#l3 .gs2-lg .a{color:#9ef07a}#l3 .gs2-lg .b{color:#ffb84a}
.gs2-pop{position:absolute;transform:translate(-50%,-50%);font-weight:800;font-size:13px;letter-spacing:.08em;text-shadow:0 1px 4px #000,0 0 2px #000;pointer-events:none;white-space:nowrap;z-index:5}
#gs2Dist{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);font-size:11px;letter-spacing:.12em;color:#dfe8d8;background:rgba(6,10,6,.55);padding:4px 10px;border:1px solid rgba(127,209,107,.25);pointer-events:none}
#gs2Dist b{color:#9ef07a}#gs2Dist em{font-style:normal;border:1px solid rgba(255,255,255,.4);padding:0 4px;margin:0 1px}`;
  document.head.appendChild(st);
})();
window.GS2_GET = () => GS2; window.GS2_API = { weekly: gs2Weekly, ttk: gs2Ttk, rewards: gs2Rewards, dist: gs2DistSet, my: gs2MyBuilds, friends: gs2FriendBuilds };
