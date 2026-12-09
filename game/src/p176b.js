/* ================================================================== 1.2.174 PROGRESS (items 31-38 of the owner's 50)
   31 SERVICE RECORD: 12 RIBBONS (P76_RIB) earned at the end of a match (PROG.rib[id] counts, PROG.ribTot); the ones
      from this match show on the results PROGRESS tab (#p76Rib); career tab RIBBONS shows them all.
   32 RETICLES: setting RETICLE (S.reticle) swaps the red dot / holo dot for a drawn shape. Unlocked by level (P76_RET);
      prestige unlocks all. The dot meshes keep their size and spot (p76RetApply walks the view model).
   33 MASTERY CALLING CARDS: 3 banners (bn_p76g / bn_p76d / bn_p76n) for GOLD on 5 guns, DIAMOND on 5, NOVA on 3. They are
      animated (a light sweep across the card, .p76anim via a cardBanner wrapper).
   34 RANKED LAST TOKE SEASON: PROG.p76rk {k: season (two months), best}. Reaching a rank in ranked LAST TOKE gives that
      rank's banner (bn_p76r1..5) to keep; the LAST TOKE lobby shows the season row when online.
   35 GUN STORIES: PROG.gst[gun] {f first kill date, m map, ls longest kill, bs best streak in one life}, from a grindKill
      wrapper; career tab GUN STORIES.
   36 BOUNTY BOARD: 5 WANTED bot names a week (seeded by wkKey), 600-2,500 XP each, claimed once (PROG.bty). In offline
      matches a listed name is marked WANTED; with none in the match one enemy gets a STREET bounty (300 XP). Board in the
      lobby (#p76Board).
   37 2X XP TOKENS: PROG.xpTok (2 to start, +1 every 5 ribbons, +1 per board bounty); USE in the lobby = 30 real minutes
      of double match XP (PROG.xpOn = end time; progMatchXP wrapper doubles the XP of matches that END inside it).
   38 MILESTONE CHARMS: p76_ch500 / p76_ch1000 when any gun reaches 500 / 1,000 kills. */
const P76B = { got: [], xp: 0, bty: [], life: {}, retT: 0, retK: '' };
const P76_RIB = [
  ['win', 'VICTORY', 'win a match', ['#1a5a2a', '#7dff9a', '#1a5a2a']],
  ['mvp', 'TOP OF THE BOARD', 'finish first on the scoreboard', ['#7a5a10', '#ffd23a', '#7a5a10']],
  ['flaw', 'FLAWLESS', '10 kills without dying', ['#ffffff', '#5ac8ff', '#ffffff']],
  ['hs', 'SURGEON', '8 headshots in a match', ['#5a0a0a', '#ff4a4a', '#5a0a0a']],
  ['obj', 'OBJECTIVE PLAYER', 'score 3 objective points', ['#0a2a5a', '#ffffff', '#ff7a2a']],
  ['fire', 'ON FIRE', 'a 7-kill streak', ['#ff5a14', '#ffd23f', '#ff5a14']],
  ['long', 'LONG ARM', 'a kill from 60 m or more', ['#2a3a1a', '#c8d8a0', '#2a3a1a']],
  ['back', 'COMEBACK', 'win after trailing by 10', ['#3a0a5a', '#c070ff', '#3a0a5a']],
  ['acc', 'STEADY HANDS', '40% accuracy over 30 shots', ['#0a3a3a', '#5affe0', '#0a3a3a']],
  ['wing', 'WINGMAN', '5 assists in a match', ['#1a2a5a', '#9ab8ff', '#1a2a5a']],
  ['bty', 'BOUNTY HUNTER', 'claim a bounty', ['#3a2a10', '#ff9a2a', '#3a2a10']],
  ['grind', 'GRINDER', '25 kills in a match', ['#0b0c0d', '#7dff9a', '#ff3a3a']],
];
const P76_RET = [['dot', 'DOT', 1], ['ring', 'RING', 10], ['chev', 'CHEVRON', 20], ['cross', 'CROSS', 30], ['leaf', 'FAN LEAF', 45], ['tri', 'DELTA', 55]];
const P76_MILE = [[500, 'p76_ch500', 'THE HALF-K CHARM', 'gem', [0xd8e0e8, 0x7dff9a, 0xffffff], 2], [1000, 'p76_ch1000', 'THE THOUSAND CHARM', 'skull', [0x9aff7a, 0x3aff6a], 3]];
const P76_MAST = [['bn_p76g', 'GOLD RUSH', 'g_gold', 5, ['#3a2a08'], ['crown', '#ffd23a', '#3a2a08']], ['bn_p76d', 'DIAMOND HANDS', 'g_diamond', 5, ['#0a2a4a'], ['gem', '#9ae8ff', '#0a2a4a']], ['bn_p76n', 'SUPERNOVA', 'g_nova', 3, ['#120a2a'], ['eye', '#c070ff', '#f5f3ff']]];

/* ---------- cosmetics (after progress.js built COS) */
(function p76Cos() {
  const add = it => { if (COS[it.id]) return; COSM.push(it); COS[it.id] = it; };
  for (const [n, id, name, t, c, r] of P76_MILE) add({ id, name, kind: 'charm', r, p76mile: n, g: Object.assign({ t, c }, n >= 1000 ? { glowEyes: 1 } : { spin: 1 }) });
  for (const [id, name, pat, n, c, em] of P76_MAST) add({ id, name, kind: 'banner', r: 3, p76mast: n, p76pat: pat, p76anim: 1, g: { t: 'pat', c, pat, em } });
  for (let i = 1; i < RANKS.length; i++) add({ id: 'bn_p76r' + i, name: `${RANKS[i].n} TOKER`, kind: 'banner', r: Math.min(3, i), p76rank: i, p76anim: i >= 4 ? 1 : 0,
    g: { t: 'rays', c: ['#0b0c0d', RANKS[i].col], em: i >= 5 ? ['crown', RANKS[i].col, '#0b0c0d'] : ['text', '#0b0c0d', RANKS[i].col, 'LT' + i] } });
})();
{ const _h = howToGet; howToGet = function (c) {
  if (c && c.p76mile) return `GET ${c.p76mile.toLocaleString()} KILLS WITH ANY GUN`;
  if (c && c.p76mast) return `UNLOCK ${COS[c.p76pat] ? COS[c.p76pat].name : 'THE MASTERY CAMO'} ON ${c.p76mast} GUNS`;
  if (c && c.p76rank) return `REACH ${RANKS[c.p76rank].n} IN RANKED LAST TOKE`;
  return _h.apply(this, arguments);
}; }
function p76Own(id) { if (PROG.owned[id]) return false; PROG.owned[id] = Date.now(); return true; }
// mastery cards and milestone charms: checked at load and after every match / kill
function p76CheckUnlocks(loud) {
  const got = [];
  for (const [id, , pat, n] of P76_MAST) { let k = 0; for (const d of ARMORY) if (grindHas(pat, d.id)) k++; if (k >= n && p76Own(id)) got.push(id); }
  let top = 0; for (const g in PROG.grind || {}) top = Math.max(top, PROG.grind[g].k | 0);
  for (const [n, id] of P76_MILE) if (top >= n && p76Own(id)) got.push(id);
  if (got.length) { try { saveProg(); } catch (e) {} if (loud) for (const id of got) try { showBanner('UNLOCKED', COS[id].name); } catch (e) {} }
  return got;
}
try { p76CheckUnlocks(false); } catch (e) {}

/* ---------- 33 animated cards */
(function p76Css() {
  const st = document.createElement('style');
  st.textContent = `
.p76anim{position:relative;overflow:hidden}
.p76anim>.p76sw{position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.32) 47%,rgba(255,255,255,.06) 53%,transparent 62%);background-size:260% 100%;animation:p76sw 3.2s linear infinite;mix-blend-mode:screen;z-index:1}
@keyframes p76sw{from{background-position:130% 0}to{background-position:-130% 0}}
#p76Rib{border:1px solid rgba(255,255,255,.12);padding:10px 14px;background:rgba(0,0,0,.3)}
#p76Rib h4,.p76rb h4{margin:0 0 8px;font:700 13px var(--fh,system-ui);letter-spacing:.12em;color:#bfffcc}
.p76rbs{display:flex;flex-wrap:wrap;gap:10px}
.p76r{display:flex;flex-direction:column;align-items:center;width:118px;text-align:center;font:600 10px var(--fb,system-ui);color:#dde;letter-spacing:.05em}
.p76r i{display:block;width:70px;height:20px;border:1px solid rgba(255,255,255,.35);box-shadow:0 2px 6px rgba(0,0,0,.5);margin-bottom:5px}
.p76r b{font-size:11px;color:#fff}.p76r.off{opacity:.32}.p76r em{font-style:normal;color:#7dff9a;font-size:12px}
.p76tb{width:100%;border-collapse:collapse;font:600 12px var(--fb,system-ui)}.p76tb td,.p76tb th{padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left}
.p76tb th{color:#9fc;font-size:10px;letter-spacing:.1em}.p76tb td.s{color:#bbc;font-weight:500}
#p76Board{grid-column:1/-1}
#p76Board .p76bl{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:4px}
#p76Board .p76bl div{padding:5px 6px;border:1px solid rgba(255,154,42,.4);background:rgba(255,154,42,.07);font:600 10px var(--fb,system-ui);color:#fdb}
#p76Board .p76bl div b{display:block;font-size:12px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#p76Board .p76bl div.ok{opacity:.4;text-decoration:line-through}
#p76Board .p76x{display:flex;align-items:center;gap:10px;margin-top:6px;font:600 11px var(--fb,system-ui)}
#p76Board .p76x button{padding:4px 10px}`;
  document.head.appendChild(st);
})();
function p76AnimOn(el, on) {
  if (!el) return; el.classList.toggle('p76anim', !!on);
  let sw = el.querySelector(':scope > .p76sw'); if (on && !sw) { sw = document.createElement('span'); sw.className = 'p76sw'; el.appendChild(sw); } if (!on && sw) sw.remove();
}
{ const _cb = cardBanner; cardBanner = function (el) { const r = _cb.apply(this, arguments); try { const c = COS[bannerFor()]; p76AnimOn(el, c && c.p76anim); } catch (e) {} return r; }; }

/* ---------- 31 ribbons */
function p76Ribbons(won) {
  if (!M || !M.me || !M.def || G.bench || M.mode === 'range' || M.mode === 'camp' || M.mode === 'zomb' || M.mode === 'surv' || M.hh) return [];
  const me = M.me, k = me.kills | 0, d = me.deaths | 0, out = [];
  const top = M.entries.slice().sort((a, b) => (b.score | 0) - (a.score | 0))[0];
  if (won === 1) out.push('win');
  if (top === me && M.entries.length > 1 && (me.score | 0) > 0) out.push('mvp');
  if (k >= 10 && d === 0) out.push('flaw');
  if ((MS.heads | 0) >= 8) out.push('hs');
  if ((me.obj | 0) >= 3) out.push('obj');
  if ((MS.bestStreak | 0) >= 7) out.push('fire');
  if ((MS.longest || 0) >= 60) out.push('long');
  if (won === 1 && M.def.teams && typeof P73B !== 'undefined' && (P73B.worst | 0) <= -10) out.push('back');
  if ((MS.shots | 0) >= 30 && (MS.hits | 0) / MS.shots >= 0.4) out.push('acc');
  if ((me.assists | 0) >= 5) out.push('wing');
  if (P76B.bty.length) out.push('bty');
  if (k >= 25) out.push('grind');
  return out;
}
function p76RibAward(won) {
  const got = p76Ribbons(won); P76B.got = got; if (!got.length) return;
  PROG.rib = PROG.rib || {}; const before = PROG.ribTot | 0;
  for (const id of got) PROG.rib[id] = (PROG.rib[id] | 0) + 1;
  PROG.ribTot = before + got.length;
  const tok = Math.floor(PROG.ribTot / 5) - Math.floor(before / 5); if (tok > 0) { PROG.xpTok = (PROG.xpTok | 0) + tok; P76B.tokGot = tok; }
  try { saveProg(); } catch (e) {}
}
const p76RibIcon = r => `<i style="background:linear-gradient(90deg,${r[3][0]} 0 30%,${r[3][1]} 30% 42%,${r[3][2]} 42% 58%,${r[3][1]} 58% 70%,${r[3][0]} 70%)"></i>`;
function p76RibHtml(ids, counts) {
  return `<div class="p76rbs">${P76_RIB.filter(r => !ids || ids.includes(r[0])).map(r => { const n = counts ? (counts[r[0]] | 0) : 0;
    return `<div class="p76r${counts && !n ? ' off' : ''}" title="${r[2]}">${p76RibIcon(r)}<b>${r[1]}</b>${counts ? `<em>×${n}</em>` : ''}<span>${r[2]}</span></div>`; }).join('')}</div>`;
}
{ const _em = endMatch; endMatch = function (winner) {
  const was = M && M.over; const r = _em.apply(this, arguments);
  try { if (!was) { p76RibAward(M.result); p76CheckUnlocks(true); } } catch (e) { reportError(e); }
  return r;
}; }
{ const _sr = showResults; showResults = function () {
  const r = _sr.apply(this, arguments);
  try { const xp = $('resXP'), host = xp ? xp.parentNode : document.querySelector('#results .res-side'); let b = $('p76Rib');
    if (P76B.got.length && host) { if (!b) { b = document.createElement('div'); b.id = 'p76Rib'; } if (b.parentNode !== host) host.insertBefore(b, xp ? xp.nextSibling : null);
      b.innerHTML = `<h4>RIBBONS EARNED · ${P76B.got.length}${P76B.tokGot ? ` · +${P76B.tokGot} 2X XP TOKEN` : ''}</h4>${p76RibHtml(P76B.got)}`; b.style.display = ''; }
    else if (b) b.style.display = 'none';
    P76B.tokGot = 0; } catch (e) { reportError(e); }
  return r;
}; }

/* ---------- 35 gun stories (+ 38 milestones) */
{ const _gk = grindKill; grindKill = function (head, dist) {
  const r = _gk.apply(this, arguments);
  try { const w = WEAPONS[G.cur]; if (!w || !w.def || G.bench) return r; const gun = w.def.id;
    PROG.gst = PROG.gst || {}; const s = PROG.gst[gun] || (PROG.gst[gun] = { f: Date.now(), m: curMap, ls: 0, bs: 0 });
    if (dist > s.ls) s.ls = Math.round(dist * 10) / 10;
    P76B.life[gun] = (P76B.life[gun] | 0) + 1; if (P76B.life[gun] > s.bs) s.bs = P76B.life[gun];
    const k = PROG.grind && PROG.grind[gun] ? PROG.grind[gun].k | 0 : 0; if (k === 500 || k === 1000) p76CheckUnlocks(true);
  } catch (e) {}
  return r;
}; }
{ const _d = die; die = function () { P76B.life = {}; return _d.apply(this, arguments); }; }
function p76Stories() {
  const L = ARMORY.map(d => ({ d, s: (PROG.gst || {})[d.id], k: PROG.grind && PROG.grind[d.id] ? PROG.grind[d.id].k | 0 : 0 })).filter(x => x.s || x.k).sort((a, b) => b.k - a.k);
  if (!L.length) return '<div class="pra-empty">No gun stories yet: get a kill with any gun.</div>';
  const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return `<table class="p76tb"><tr><th>GUN</th><th>KILLS</th><th>FIRST KILL</th><th>LONGEST</th><th>BEST LIFE</th><th>THE STORY</th></tr>${L.map(({ d, s, k }) => {
    const story = !s ? 'Kills from before the stories were kept.' : `Picked up on ${day(s.f)}${MAPS[s.m] ? ' on ' + MAPS[s.m].name : ''}. ${k >= 1000 ? 'Over a thousand down.' : k >= 500 ? 'Half a thousand down.' : k >= 100 ? 'A proper workhorse.' : 'Still getting to know each other.'}${s.ls >= 60 ? ` Once dropped someone at ${Math.round(s.ls)} m.` : ''}`;
    return `<tr><td>${d.name}</td><td>${k.toLocaleString()}</td><td>${s ? day(s.f) : '—'}</td><td>${s ? Math.round(s.ls) + ' M' : '—'}</td><td>${s ? s.bs : '—'}</td><td class="s">${story}</td></tr>`; }).join('')}</table>`;
}
// career tabs RIBBONS + GUN STORIES
MH_TABS.push('RIBBONS', 'GUN STORIES');
{ const _rs = renderStats; renderStats = function () {
  const mine = statTab === 'RIBBONS' || statTab === 'GUN STORIES', keep = statTab;
  if (mine) statTab = 'OVERVIEW';
  const r = _rs.apply(this, arguments);
  statTab = keep;
  try { const tabs = $('stTabs');
    for (const t of ['RIBBONS', 'GUN STORIES']) if (!tabs.querySelector(`[data-st="${t}"]`)) { const b = document.createElement('button'); b.className = 'tab'; b.dataset.st = t; b.textContent = t; b.onclick = () => { statTab = t; try { sfx.ui(); } catch (e) {} renderStats(); }; tabs.appendChild(b); }
    for (const b of tabs.querySelectorAll('[data-st]')) b.classList.toggle('on', b.dataset.st === statTab);
    if (mine) $('stBody').innerHTML = statTab === 'RIBBONS' ? `<div class="p76rb"><h4>SERVICE RECORD · ${(PROG.ribTot | 0).toLocaleString()} RIBBONS · ${PROG.xpTok | 0} 2X XP TOKENS</h4>${p76RibHtml(null, PROG.rib || {})}</div>` : p76Stories();
  } catch (e) { reportError(e); }
  return r;
}; }

/* ---------- 32 reticles */
const p76Lv = () => (PROG.pres | 0) > 0 ? 999 : lvlInfo(PROG.xp).l;
if (!S.reticle) S.reticle = 'dot'; try { DEFAULTS.reticle = 'dot'; } catch (e) {}
try { SCHEMA.GAMEPLAY.push({ k: 'reticle', t: 'seg', name: 'RED DOT RETICLE', hint: 'The shape in red dots and holo sights. More unlock as you level up (all of them after a prestige)', opts: () => P76_RET.map(([k, n, l]) => [k, p76Lv() >= l ? n : `${n} (LV ${l})`]) }); } catch (e) {}
function p76RetKey() { const k = S.reticle || 'dot', d = P76_RET.find(x => x[0] === k); return d && p76Lv() >= d[2] ? k : 'dot'; }
const P76_RTEX = {};
function p76RetTex(k) {
  if (P76_RTEX[k]) return P76_RTEX[k];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64);
  g.strokeStyle = g.fillStyle = '#ff3a26'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#ff3a26'; g.shadowBlur = 8;
  const dot = r => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  if (k === 'ring') { g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); dot(6); }
  if (k === 'chev') { g.beginPath(); g.moveTo(-30, 26); g.lineTo(0, -6); g.lineTo(30, 26); g.stroke(); }
  if (k === 'cross') { for (const [a, b, x, y] of [[-48, -14, 0, 0], [14, 48, 0, 0]]) { g.beginPath(); g.moveTo(a, 0); g.lineTo(b, 0); g.stroke(); g.beginPath(); g.moveTo(0, a); g.lineTo(0, b); g.stroke(); } dot(5); }
  if (k === 'leaf') { g.lineWidth = 5; for (const [a, L] of [[0, 46], [-0.55, 38], [0.55, 38], [-1.15, 28], [1.15, 28]]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -L / 2 + 6, 7, L / 2, 0, 0, 7); g.stroke(); g.restore(); } g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 30); g.stroke(); }
  if (k === 'tri') { g.beginPath(); g.moveTo(0, -12); g.lineTo(13, 12); g.lineTo(-13, 12); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, 44, 0, 7); g.globalAlpha = 0.5; g.lineWidth = 3; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return (P76_RTEX[k] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
}
const P76_RGEO = new THREE.PlaneGeometry(0.0072, 0.0072);
function p76RetApply(force) {
  const k = p76RetKey(), vm = typeof viewmodel !== 'undefined' && viewmodel; if (!vm) return;
  vm.traverse(o => {
    if (!o.isMesh) return; const u = o.userData;
    if (!u.p76r) { if (o.material !== AV.dotTop) return; u.p76r = { g: o.geometry, m: o.material, ring: o.geometry && o.geometry.type === 'RingGeometry' }; }
    if (u.p76k === k && !force) return; u.p76k = k;
    if (k === 'dot') { o.geometry = u.p76r.g; o.material = u.p76r.m; o.visible = true; return; }
    if (u.p76r.ring) { o.visible = false; return; }
    o.geometry = P76_RGEO; o.material = p76RetTex(k); o.visible = true;
  });
}

/* ---------- 36 bounty board + 37 tokens */
function p76Hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function p76Board() {
  const wk = wkKey(), names = BOT_NAMES.slice(), out = []; let h = p76Hash('bty' + wk);
  for (let i = 0; i < 5 && names.length; i++) { h = Math.imul(h ^ (h >>> 13), 1103515245) + 12345 >>> 0; const j = h % names.length; out.push({ n: names.splice(j, 1)[0], xp: 600 + i * 475 }); }
  const B = PROG.bty && PROG.bty.k === wk ? PROG.bty : (PROG.bty = { k: wk, got: [] });
  for (const o of out) o.ok = B.got.includes(o.n);
  return out;
}
const p76XpLeft = () => Math.max(0, (PROG.xpOn || 0) - Date.now());
function p76BoardHtml() {
  const L = p76Board(), left = p76XpLeft(), mm = Math.floor(left / 60000), ss = String(Math.floor(left / 1000) % 60).padStart(2, '0');
  return `<small>BOUNTY BOARD · THIS WEEK · WANTED IN OFFLINE MATCHES</small><div class="p76bl">${L.map(o => `<div class="${o.ok ? 'ok' : ''}"><b>${o.n.toUpperCase()}</b>${o.ok ? 'CLAIMED' : '+' + o.xp.toLocaleString() + ' XP'}</div>`).join('')}</div>
    <div class="p76x"><span>2X XP TOKENS: <b>${PROG.xpTok | 0}</b>${left ? ` · <b style="color:#7dff9a">DOUBLE XP ACTIVE ${mm}:${ss}</b>` : ''}</span>${!left && (PROG.xpTok | 0) > 0 ? '<button class="mini" id="p76UseTok">USE ONE · 30 MIN</button>' : ''}</div>`;
}
function p76UseTok() {
  if ((PROG.xpTok | 0) <= 0 || p76XpLeft() > 0) return false;
  PROG.xpTok--; PROG.xpOn = Date.now() + 30 * 60000; try { saveProg(); sfx.ui(); toast2('DOUBLE XP FOR 30 MINUTES'); } catch (e) {}
  p76LobbyBox(); return true;
}
function p76LobbyBox() {
  const sel = $('lobSel'), lob = $('lobby'); if (!sel || !lob || lob.classList.contains('zl') || (typeof BRLOB !== 'undefined' && BRLOB.on)) return;
  let b = $('p76Board'); if (!b) { b = document.createElement('div'); b.id = 'p76Board'; b.className = 'cod-row wide'; }
  if (b.parentNode !== sel) sel.appendChild(b);
  b.innerHTML = p76BoardHtml(); const u = $('p76UseTok'); if (u) u.onclick = ev => { ev.stopPropagation(); p76UseTok(); };
}
{ const _rl = renderLobby; renderLobby = function () { const r = _rl.apply(this, arguments); try { p76LobbyBox(); } catch (e) {} return r; }; }
// wanted bots in offline matches
{ const _sm = startMatch; startMatch = function () {
  const r = _sm.apply(this, arguments);
  try { P76B.bty = []; P76B.xp = 0; P76B.life = {}; P76B.retT = 0;
    if (M && M.entries && !M.online && M.me && !M.br && !M.hh && !M.ph && !M.inf && !['zomb', 'range', 'camp', 'surv', 'kf'].includes(M.mode) && !(M.cfg && M.cfg.tour)) {
      const foes = M.entries.filter(en => !en.isPlayer && (!M.def.teams || en.team !== M.myTeam)), L = p76Board().filter(o => !o.ok); let any = false;
      for (const en of foes) { const o = L.find(x => x.n === en.name); if (o) { en.p76w = { xp: o.xp, board: 1 }; any = true; } }
      if (!any && foes.length) foes[(Math.random() * foes.length) | 0].p76w = { xp: 300, board: 0 };
      const w = foes.filter(en => en.p76w); if (w.length) setTimeout(() => { try { if (M && !M.over) showMsg(`WANTED: ${w.map(en => en.name.toUpperCase()).join(', ')} · bounty on their head`); } catch (e) {} }, 4200);
    }
  } catch (e) { reportError(e); }
  return r;
}; }
{ const _mk = matchBotKilled; matchBotKilled = function (e, by) {
  const r = _mk.apply(this, arguments);
  try { const en = e && e.entry; if (en && en.p76w && by === 'player' && M && !M.online) { const w = en.p76w; en.p76w = null; P76B.xp += w.xp; P76B.bty.push(en.name);
    if (w.board) { const B = PROG.bty && PROG.bty.k === wkKey() ? PROG.bty : (PROG.bty = { k: wkKey(), got: [] }); if (!B.got.includes(en.name)) B.got.push(en.name); PROG.xpTok = (PROG.xpTok | 0) + 1; try { saveProg(); } catch (er) {} }
    showBanner('BOUNTY CLAIMED', `${en.name.toUpperCase()} · +${w.xp.toLocaleString()} XP${w.board ? ' · +1 2X XP TOKEN' : ''}`); try { sfx.streak(); } catch (er) {} } } catch (er) {}
  return r;
}; }
{ const _ml = markerList; markerList = function () {
  const out = _ml.apply(this, arguments);
  try { if (M && M.entries && !M.online) for (const e of enemies) { const en = e.entry; if (!en || !en.p76w || !(e.hp > 0)) continue; const p = e.group.position; if (Math.hypot(p.x - P.x, p.z - P.z) < 45) out.push({ x: p.x, y: p.y + 2.25, z: p.z, t: 'WANTED', c: '#ff9a2a' }); } } catch (e) {}
  return out;
}; }
// bounty XP + double XP
{ const _px = progMatchXP; progMatchXP = function (won, partial) {
  const g = _px.apply(this, arguments);
  try { if (g && !partial) {
    const add = (label, n) => { if (n <= 0) return; const before = PROG.xp; PROG.xp = Math.min(XP_AT[MAXLVL], PROG.xp + n); const lv = grantLevels(before, PROG.xp); g.rows.push([label, n]); g.xp += n; g.after = PROG.xp;
      if (lv && lv.to > g.to) { g.to = lv.to; g.dz = (g.dz | 0) + (lv.dz | 0); g.items = (g.items || []).concat(lv.items || []); } };
    if (P76B.xp > 0) { add('BOUNTIES', P76B.xp); P76B.xp = 0; }
    if (p76XpLeft() > 0) add('2X XP TOKEN', g.xp);
    try { saveProg(); } catch (e) {} } } catch (e) { reportError(e); }
  return g;
}; }
if (PROG.xpTok === undefined) { PROG.xpTok = 2; try { saveProg(); } catch (e) {} }

/* ---------- 34 ranked LAST TOKE season */
function p76Season() { const d = new Date(); return `${d.getFullYear()}-${Math.floor(d.getMonth() / 2) + 1}`; }
function p76RankSeason(sr) {
  const k = p76Season(), R = PROG.p76rk && PROG.p76rk.k === k ? PROG.p76rk : (PROG.p76rk = { k, best: 0 }), i = rankOf(sr), got = [];
  if (i > R.best) R.best = i;
  for (let j = 1; j <= i; j++) if (p76Own('bn_p76r' + j)) got.push('bn_p76r' + j);
  try { saveProg(); } catch (e) {} for (const id of got) try { showBanner('SEASON REWARD', COS[id].name + ' calling card'); } catch (e) {}
  return got;
}
{ const _rm = rankMatch; rankMatch = function () { const r = _rm.apply(this, arguments); try { if (r && M && M.br && M.def && M.def.ranked) p76RankSeason(rankState().sr); } catch (e) {} return r; }; }
{ const _br = brlobRender; brlobRender = function () {
  const r = _br.apply(this, arguments);
  try { if (BRLOB.net === 'on') { const sel = $('lobSel'), k = p76Season(), R = PROG.p76rk && PROG.p76rk.k === k ? PROG.p76rk : { best: 0 }, nx = RANKS[R.best + 1];
    sel.insertAdjacentHTML('beforeend', `<div class="cod-row wide p76rk"><small>RANKED SEASON ${k.replace('-', ' · PART ')}</small><b>BEST: ${RANKS[R.best].n}</b><span>${nx ? `reach ${nx.n} in ranked LAST TOKE for the ${nx.n} TOKER calling card` : 'every season card earned'} · cards are yours to keep</span></div>`); } } catch (e) {}
  return r;
}; }

/* ---------- per frame: reticle */
{ const _tk = tick; tick = function (dt) {
  _tk(dt);
  try { if ((P76B.retT = (P76B.retT || 0) + 1) % 20 === 1 || P76B.retK !== p76RetKey()) { const f = P76B.retK !== p76RetKey(); P76B.retK = p76RetKey(); p76RetApply(f); } } catch (e) {}
}; }
