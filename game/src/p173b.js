/* ================================================================== 1.2.172 PROGRESS (items 31-38 of the owner's 50)
   31 THE PLUG'S TRACK: every weekly job you finish counts for life; 8 rewards at 3/6/10/15/20/30/40/50 jobs (DZ, STASH PACKS,
      and THE PLUG'S RUNNER calling card at 50). Shown on THE PLUG'S LIST screen.
   32 FEAT TROPHIES (each with its calling card, like every trophy): FLAWLESS, COMEBACK KID, MARATHON, SURGEON, PACIFIST, CLUTCH.
   33 MASTERY BADGES in the kill feed: your kills with a GOLD / DIAMOND / NOVA gun carry a small badge in that colour.
   34 SEASON RECAP on the pass screen: kills, wins, matches and headshots since the season started.
   35 GIFT A SKIN: in the locker, GIFT turns an item you own into a one-time DZG1- code (it leaves your locker); your friend
      types it into REDEEM. Grind, secret, trophy, prestige, pass and event items cannot be gifted.
   36 FIRST WIN OF THE DAY: +2,500 XP on your first win each day.
   37 COLLECTION LOG: career stats show how much of every kind of item you own.
   38 KILL MILESTONES: a banner at 100, 250, 500, 1,000, 2,500, 5,000, 10,000 and 25,000 career kills. */
const P73B = { lastMs: 0 };
const P73_TRACK = [[3, 'dz', 1000], [6, 'pack', 1], [10, 'dz', 2500], [15, 'pack', 2], [20, 'dz', 5000], [30, 'pack', 3], [40, 'dz', 10000], [50, 'card', 'p73_plug']];
const P73_MILES = [100, 250, 500, 1000, 2500, 5000, 10000, 25000];
const P73_FEATS = [['ft_flaw', 'FLAWLESS', 'Win a match with 10+ kills and no deaths', 'ftflaw'], ['ft_back', 'COMEBACK KID', 'Win a team match after being 10 points behind', 'ftback'],
  ['ft_mara', 'MARATHON', '30 kills in one match', 'ftmara'], ['ft_surg', 'SURGEON', '10 headshots in one match', 'ftsurg'], ['ft_paci', 'PACIFIST', 'Win a team match without a kill', 'ftpaci'],
  ['ft_clutch', 'CLUTCH', 'Win an S&D round as the last one standing on your team', 'ftclutch']];
(function () {
  const cols = ['#ffd04a', '#5ac8ff', '#ff7a2a', '#ff4fa3', '#9adf5a', '#c070ff'];
  P73_FEATS.forEach(([id, n, d, k], i) => {
    if (!ACH.some(a => a.id === id)) ACH.push({ id, n, d, k, v: 1, secret: false });
    const c = cols[i % cols.length], it = { id: 'ach_' + id, name: n, kind: 'banner', r: 2, ach: 1, g: { t: ['rays', 'stars', 'grad'][i % 3], c: ['#07090a', c, '#1a2a1a'], em: [ACH_ICON[i % ACH_ICON.length], c, '#0b0c0d'] } };
    if (!COS[it.id]) { COSM.push(it); COS[it.id] = it; }
  });
  const pl = { id: 'p73_plug', name: "THE PLUG'S RUNNER", kind: 'banner', r: 3, ach: 1, g: { t: 'stars', c: ['#05040b', '#f2b84b', '#1a3a1a'], em: ['crown', '#f2b84b', '#0b0c0d'] } };
  if (!COS[pl.id]) { COSM.push(pl); COS[pl.id] = pl; }
  const st = document.createElement('style');
  st.textContent = `.p73tr{grid-column:1/-1;margin:6px 0 10px;padding:10px 12px;background:rgba(10,20,12,.85);border-left:3px solid #f2b84b}
.p73tr h4{margin:0 0 8px;font:700 12px var(--fh,sans-serif);letter-spacing:3px;color:#f2b84b}.p73tr .row{display:flex;gap:6px}
.p73tr .t{flex:1;padding:6px 4px;text-align:center;background:rgba(255,255,255,.05);font:700 11px var(--fb,sans-serif);color:#cdd}.p73tr .t b{display:block;font-size:15px;color:#fff}.p73tr .t.got{background:rgba(242,184,75,.25);color:#fff}
.p73mb{display:inline-block;width:10px;height:10px;margin-left:4px;vertical-align:middle;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
.p73box{margin:10px 0;padding:10px 12px;background:rgba(10,20,12,.85);border-left:3px solid #7dff9a;font:600 12px var(--fb,sans-serif);color:#dfe}
.p73box h4{margin:0 0 8px;font:700 12px var(--fh,sans-serif);letter-spacing:3px;color:#7dff9a}.p73box .g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.p73box .g div{background:rgba(255,255,255,.05);padding:6px 8px}.p73box .g b{display:block;font-size:18px;color:#fff}
.p73bar{height:6px;background:rgba(255,255,255,.1);margin-top:4px}.p73bar i{display:block;height:100%;background:#7dff9a}
#p73Gift{position:fixed;inset:0;z-index:320;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center}
#p73Gift .in{width:min(720px,94vw);max-height:84vh;overflow:auto;background:#0b130e;border-left:4px solid #7dff9a;padding:16px 18px;color:#e8ffe9;font:600 13px var(--fb,sans-serif)}
#p73Gift h3{margin:0 0 6px;font:700 18px var(--fh,sans-serif);letter-spacing:3px}#p73Gift .list{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}
#p73Gift .list button{text-align:left;padding:6px 8px;background:rgba(255,255,255,.06);border:1px solid transparent;color:#fff;cursor:pointer;font:600 12px var(--fb,sans-serif)}#p73Gift .list button.on{border-color:#7dff9a}
#p73Gift input{width:100%;padding:8px;background:#000;color:#7dff9a;border:1px solid #2a4a32;font:600 13px monospace;margin:6px 0}#p73Gift .msg{color:#7dff9a;min-height:16px}`;
  document.head.appendChild(st);
})();

/* ---------- 31 THE PLUG'S TRACK */
{ const _wp = wkPay; wkPay = function (xp, dz) { const r = _wp.apply(this, arguments); try { PROG.wkTot = (PROG.wkTot | 0) + 1; p73TrackPay(); } catch (e) {} return r; }; }
function p73TrackPay() {
  PROG.wkGot = PROG.wkGot || {};
  for (const [n, kind, v] of P73_TRACK) {
    if ((PROG.wkTot | 0) < n || PROG.wkGot[n]) continue; PROG.wkGot[n] = 1;
    if (kind === 'dz') PROG.dz += v; else if (kind === 'pack') PROG.pkt = (PROG.pkt | 0) + v; else if (kind === 'card') PROG.owned[v] = 1;
    try { toast2(`THE PLUG'S TRACK · ${n} JOBS · ${kind === 'dz' ? '+' + v.toLocaleString() + ' DZ' : kind === 'pack' ? v + ' STASH PACK' + (v > 1 ? 'S' : '') : "THE PLUG'S RUNNER CALLING CARD"}`); } catch (e) {}
  }
  try { saveProg(); } catch (e) {}
}
function p73TrackHtml() {
  const n = PROG.wkTot | 0, got = PROG.wkGot || {};
  return `<div class="p73tr"><h4>THE PLUG'S TRACK · ${n} JOBS DONE FOR LIFE</h4><div class="row">${P73_TRACK.map(([k, kind, v]) => `<div class="t${got[k] ? ' got' : ''}"><b>${k}</b>${kind === 'dz' ? v.toLocaleString() + ' DZ' : kind === 'pack' ? v + ' PACK' + (v > 1 ? 'S' : '') : 'CALLING CARD'}${got[k] ? ' ✓' : ''}</div>`).join('')}</div></div>`;
}
{ const _rw = renderWeekly; renderWeekly = function () { const r = _rw.apply(this, arguments); try { const l = $('wkList'); if (l && !l.querySelector('.p73tr')) l.insertAdjacentHTML('afterbegin', p73TrackHtml()); } catch (e) {} return r; }; }

/* ---------- 32 feats + 38 milestones (end of a match) */
function p73Feats(won) {
  if (!M || !M.me || G.bench || M.mode === 'range' || M.mode === 'camp' || M.mode === 'zomb' || M.mode === 'surv' || M.hh) return;
  const k = M.me.kills | 0, d = M.me.deaths | 0, heads = MS && MS.heads | 0;
  if (won === 1 && k >= 10 && d === 0) achMax('ftflaw', 1);
  if (won === 1 && M.def.teams && (P73B.worst | 0) <= -10) achMax('ftback', 1);
  if (k >= 30) achMax('ftmara', 1);
  if (heads >= 10) achMax('ftsurg', 1);
  if (won === 1 && M.def.teams && k === 0) achMax('ftpaci', 1);
}
{ const _em = endMatch; endMatch = function (winner) {
  const was = M && M.over; const r = _em.apply(this, arguments);
  try { if (!was) p73Feats(M.result); } catch (e) {}
  return r;
}; }
// COMEBACK: the worst my team was behind; CLUTCH: an S&D round won with me the only one alive on my team
function p73MatchTick() {
  if (!M || !M.def || !inMatch()) return;
  if (M.def.teams && M.teamScore && M.mode !== 'snd') { const d = M.teamScore[M.myTeam] - M.teamScore[1 - M.myTeam]; if (d < (P73B.worst | 0)) P73B.worst = d; }
  if (M.mode === 'snd' && M.snd) {
    const sn = M.snd, w = sn.wins[M.myTeam];
    if (sn.state === 'live' || sn.state === 'planted') { const mates = M.entries.filter(en => en.team === M.myTeam && !en.isPlayer); P73B.solo = playerAlive() && mates.length > 0 && mates.every(en => en.alive === false); }
    if (P73B.sndW !== undefined && w > P73B.sndW && P73B.solo) achMax('ftclutch', 1);
    P73B.sndW = w;
  }
}
{ const _aa = achAdd; achAdd = function (k, n) {
  const c = achCnt(), before = c[k] | 0; const r = _aa.apply(this, arguments);
  try { if (k === 'kills') { const after = c[k] | 0; for (const m of P73_MILES) if (before < m && after >= m) p73Mile(m); } } catch (e) {}
  return r;
}; }
function p73Mile(m) {
  P73B.lastMile = m;
  try { showBanner(`${m.toLocaleString()} CAREER KILLS`, m >= 5000 ? 'a living legend of the stash' : m >= 1000 ? 'the whole block knows your name' : 'keep rolling'); sfx.streak(); } catch (e) {}
}

/* ---------- 33 mastery badges */
function p73MasteryCol(gun) {
  try { if (grindHas('g_nova', gun)) return '#7a5cff'; if (grindHas('g_diamond', gun)) return '#9ae8ff'; if (grindHas('g_gold', gun)) return '#e0b445'; } catch (e) {}
  return null;
}
{ const _fl = feedLine; feedLine = function (html, cls) {
  try { if (typeof html === 'string' && /^\s*<b>YOU<\/b>/.test(html) && G.state === 'playing') { const w = WEAPONS[G.cur], col = w && w.def && p73MasteryCol(w.def.id);
    if (col) html = html.replace(/(<span class="fw">[\s\S]*?)(<\/span>)/, `$1<i class="p73mb" style="background:${col}" title="mastery"></i>$2`); } } catch (e) {}
  return _fl.call(this, html, cls);
}; }

/* ---------- 34 season recap */
function p73Season() {
  const c = achCnt(), s = (typeof PASS !== 'undefined' && PASS.season) || 1;
  if (!PROG.sr || PROG.sr.s !== s) { PROG.sr = { s, k: c.kills | 0, w: c.wins | 0, m: c.matches | 0, h: c.heads | 0, at: Date.now() }; try { saveProg(); } catch (e) {} }
  const o = PROG.sr; return { s, k: (c.kills | 0) - o.k, w: (c.wins | 0) - o.w, m: (c.matches | 0) - o.m, h: (c.heads | 0) - o.h };
}
{ const _rb = renderBattlePass; renderBattlePass = function () {
  const r = _rb.apply(this, arguments);
  try { const host = $('bpass'); if (host) { const s = p73Season(); let b = $('p73Sr'); if (!b) { b = document.createElement('div'); b.id = 'p73Sr'; b.className = 'p73box'; const at = host.querySelector('.bp-body, .bp-main') || host; at.appendChild(b); }
    b.innerHTML = `<h4>YOUR SEASON ${s.s} · ${(PASS.name || '').toUpperCase()}</h4><div class="g"><div><b>${s.k.toLocaleString()}</b>KILLS</div><div><b>${s.w}</b>WINS</div><div><b>${s.m}</b>MATCHES</div><div><b>${s.h.toLocaleString()}</b>HEADSHOTS</div></div>`; } } catch (e) {}
  return r;
}; }

/* ---------- 35 gifts */
function p73Giftable(id) { const c = COS[id]; return !!c && !!PROG.owned[id] && !c.grind && !c.secret && !c.sprout && !c.ach && !c.pres && !c.lvl && !c.bp && !c.ev && !c.free && !c.pack && ['camo', 'skin', 'charm', 'banner', 'finish', 'sticker'].includes(c.kind); }
function p73Hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).toUpperCase().slice(0, 4); }
function p73GiftMake(id) {
  if (!p73Giftable(id)) return null;
  const nonce = Math.random().toString(36).slice(2, 8).toUpperCase(), body = btoa(id + '|' + nonce).replace(/=+$/, '');
  delete PROG.owned[id];
  for (const k of ['equip', 'chm', 'stk']) { const e = PROG[k]; if (e && e.all === id) e.all = null; }
  if (PROG.banner === id) PROG.banner = 'bn_default';
  try { saveProg(); } catch (e) {}
  return 'DZG1-' + body + '-' + p73Hash(body);
}
function p73GiftRedeem(code) {
  const m = String(code || '').trim().match(/^DZG1-([A-Za-z0-9+/]+)-([0-9A-Z]{1,4})$/); if (!m || p73Hash(m[1]) !== m[2]) return { err: 'THAT IS NOT A GIFT CODE' };
  let id, nonce; try { [id, nonce] = atob(m[1]).split('|'); } catch (e) { return { err: 'THAT IS NOT A GIFT CODE' }; }
  if (!COS[id]) return { err: 'THAT ITEM IS NOT IN THIS VERSION' };
  PROG.giftIn = PROG.giftIn || []; if (PROG.giftIn.includes(nonce)) return { err: 'THAT CODE WAS ALREADY USED' };
  PROG.giftIn.push(nonce); PROG.giftIn = PROG.giftIn.slice(-200);
  const dup = !!PROG.owned[id]; if (dup) PROG.dz += 300; else PROG.owned[id] = 1;
  try { saveProg(); } catch (e) {}
  return { id, dup };
}
function p73GiftOpen() {
  let o = $('p73Gift'); if (o) o.remove(); o = document.createElement('div'); o.id = 'p73Gift';
  const items = Object.keys(PROG.owned).filter(p73Giftable).sort((a, b) => COS[b].r - COS[a].r).slice(0, 90); let sel = null;
  o.innerHTML = `<div class="in"><h3>GIFT A SKIN</h3><div>Pick one of your items. It leaves your locker and becomes a one-time code for a friend.</div>
<div class="list">${items.map(id => `<button data-gi="${id}" style="color:${RAR[COS[id].r].col}">${COS[id].name}<small style="display:block;color:#9ab">${COS[id].kind.toUpperCase()}</small></button>`).join('') || '<div>Nothing you own can be gifted yet.</div>'}</div>
<button class="btn primary" data-gx="make">MAKE GIFT CODE</button> <button class="btn" data-gx="close">CLOSE</button><input id="p73GiftOut" readonly placeholder="the code shows here">
<h3 style="margin-top:14px">REDEEM A GIFT</h3><input id="p73GiftIn" placeholder="DZG1-..."><button class="btn" data-gx="redeem">REDEEM</button><div class="msg" id="p73GiftMsg"></div></div>`;
  document.body.appendChild(o);
  for (const b of o.querySelectorAll('[data-gi]')) b.onclick = () => { sel = b.dataset.gi; for (const x of o.querySelectorAll('[data-gi]')) x.classList.toggle('on', x === b); try { sfx.ui(); } catch (e) {} };
  o.querySelector('[data-gx="close"]').onclick = () => o.remove();
  o.querySelector('[data-gx="make"]').onclick = () => { const msg = $('p73GiftMsg'); if (!sel) { msg.textContent = 'PICK AN ITEM FIRST'; return; } if (!o.dataset.conf) { o.dataset.conf = '1'; msg.textContent = `PRESS AGAIN: ${COS[sel].name} WILL LEAVE YOUR LOCKER`; return; } delete o.dataset.conf;
    const c = p73GiftMake(sel); if (!c) return; $('p73GiftOut').value = c; try { navigator.clipboard.writeText(c); } catch (e) {} msg.textContent = 'CODE MADE AND COPIED · SEND IT TO YOUR FRIEND'; const b = o.querySelector(`[data-gi="${sel}"]`); if (b) b.remove(); sel = null; };
  o.querySelector('[data-gx="redeem"]').onclick = () => { const r = p73GiftRedeem($('p73GiftIn').value), msg = $('p73GiftMsg'); msg.textContent = r.err || (r.dup ? `YOU ALREADY OWN ${COS[r.id].name} · +300 DZ INSTEAD` : `${COS[r.id].name} IS IN YOUR LOCKER`); if (!r.err) try { sfx.streak(); } catch (e) {} };
}
{ const _rl = renderLocker; renderLocker = function () {
  const r = _rl.apply(this, arguments);
  try { const s = $('lksSel'), host = s ? s.parentNode : document.querySelector('#locker .lk-bar, #locker'); if (host && !host.querySelector('.p73gb')) { const b = document.createElement('button'); b.className = 'btn mini p73gb'; b.textContent = 'GIFT / REDEEM'; b.onclick = () => { sfx.ui(); p73GiftOpen(); }; host.appendChild(b); } } catch (e) {}
  return r;
}; }

/* ---------- 36 first win of the day */
{ const _px = progMatchXP; progMatchXP = function (won, partial) {
  const g = _px.apply(this, arguments);
  try {
    const day = new Date().toISOString().slice(0, 10);
    if (g && won === 1 && !partial && PROG.fwd !== day && !(M && (M.mode === 'zomb' || M.mode === 'surv'))) {
      PROG.fwd = day; const before = PROG.xp; PROG.xp = Math.min(XP_AT[MAXLVL], PROG.xp + 2500);
      const lv = grantLevels(before, PROG.xp); g.rows.push(['FIRST WIN OF THE DAY', 2500]); g.xp += 2500; g.after = PROG.xp; if (lv && lv.to > g.to) { g.to = lv.to; g.dz = (g.dz | 0) + (lv.dz | 0); g.items = (g.items || []).concat(lv.items || []); }
      P73B.fwd = true; try { saveProg(); } catch (e) {}
    }
  } catch (e) {}
  return g;
}; }

/* ---------- 37 collection log */
function p73Collection() {
  const kinds = {}; for (const id in COS) { const c = COS[id]; if (c.secret || c.sprout || c.grind || c.kind === 'emblem') continue; const o = kinds[c.kind] = kinds[c.kind] || { n: 0, h: 0 }; o.n++; if (PROG.owned[id] || c.free) o.h++; }
  return kinds;
}
{ const _rs = renderStats; renderStats = function () {
  const r = _rs.apply(this, arguments);
  try { const host = $('career'); if (host) { let b = $('p73Col'); if (!b) { b = document.createElement('div'); b.id = 'p73Col'; b.className = 'p73box'; const rec = $('p73Rec'); host.insertBefore(b, rec || null); }
    const K = p73Collection(), all = Object.values(K).reduce((a, o) => [a[0] + o.h, a[1] + o.n], [0, 0]);
    b.innerHTML = `<h4>COLLECTION LOG · ${Math.floor(all[0] / Math.max(1, all[1]) * 100)}% · ${all[0].toLocaleString()} / ${all[1].toLocaleString()}</h4><div class="g">${Object.entries(K).sort((a, b) => b[1].n - a[1].n).map(([k, o]) => `<div><b>${Math.floor(o.h / o.n * 100)}%</b>${k.toUpperCase()}S · ${o.h} / ${o.n}<div class="p73bar"><i style="width:${o.h / o.n * 100}%"></i></div></div>`).join('')}</div>`; } } catch (e) {}
  return r;
}; }

{ const _sm = startMatch; startMatch = function () { P73B.worst = 0; P73B.solo = false; P73B.sndW = undefined; return _sm.apply(this, arguments); }; }
{ const _tk = tick; tick = function (dt) { _tk(dt); try { if (G.state === 'playing') p73MatchTick(); } catch (e) {} }; }
window.P73B_GET = () => P73B;
