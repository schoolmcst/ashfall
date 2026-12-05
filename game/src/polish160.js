/* ================================================================== polish160: scoreboard + HUD polish (1.2.160)
   1 ASSISTS: a damageEnemy wrapper remembers who hurt each body (e._p6as: entry -> time); when it dies, everyone else who hurt it
     in the last 10 s (not the killer, not its team) gets en.assists + 50 score. Yours: +50 popup. Column A on the boards.
   2 ONLINE ROWS: a netPeers wrapper times each player's presence updates (P6.pg); rows show 1-4 connection bars, host bots BOT.
   3 PROGRESS tab counts up: XP number, bar, rows, LEVEL UP flash (p6Count when esTab('prog') opens).
   4 MVP CARD: when you are the match MVP, a card with your soldier (mp3Pic) sits in the results banner.
   5 KILL FEED: tactical boxes, gun silhouettes from cached gunThumb pictures, a headshot icon (feedLine wrapper).
   6 DAMAGE DIRECTION: up to 4 arcs that stay on the attacker's spot as you turn (hurtPlayer wrapper); red edge pulse under 25%.
   7 KILL POPUP: every kill popup says ELIMINATED with the points big (popScore wrapper while onKill runs).
   8 SMOOTH NUMBERS: the health number glides, a pale drain bar follows the health bar; ammo pops when it goes up.
   window.P6_GET for tests. */
const P6 = { pg: new Map(), arcs: [], inKill: 0, hpD: null, drain: null, drainHold: 0, ammoL: -1, counted: '' };

/* ---------- 1 assists */
const _p6De = damageEnemy;
damageEnemy = function (e, dmg, head, dir, boom, by) {
  let src = null;
  try { if (e && e.entry && !e.net && !e.proxy && M && M.entries && inMatch()) { const b = by === undefined ? 'player' : by; src = b === 'player' ? M.me : b && b.entry ? b.entry : null; if (src && src !== e.entry) (e._p6as || (e._p6as = new Map())).set(src, G.time); } } catch (err) {}
  const r = _p6De.apply(this, arguments);
  if (r === true && e && e._p6as) try { p6Assist(e, src); } catch (err) {}
  return r;
};
function p6Assist(e, killer) {
  const v = e.entry, m = e._p6as; e._p6as = null; if (!v || !m) return;
  for (const [en, t] of m) {
    if (en === killer || en === v || G.time - t > 10) continue;
    if (M.def && M.def.teams && en.team === v.team) continue;
    if (M.squad > 1 && en.team === v.team) continue;
    en.assists = (en.assists | 0) + 1; en.score += 50;
    if (en.isPlayer) { G.score += 50; try { popScore('+50', 'as', 'ASSIST'); } catch (err) {} }
  }
}

/* ---------- 2 connection bars + BOT tags */
const _p6Peers = netPeers;
netPeers = function () {
  const L = _p6Peers.apply(this, arguments);
  try { const now = performance.now(); for (const p of L) { if (!p || p.sameTab) continue; const g = P6.pg.get(p.peer);
    if (!g) P6.pg.set(p.peer, { o: p.presence, t: now, iv: 120 }); else if (g.o !== p.presence) { const iv = Math.min(3000, now - g.t); g.iv = g.iv * 0.8 + iv * 0.2; g.o = p.presence; g.t = now; } } } catch (e) {}
  return L;
};
function p6Bars(en) {
  if (!(typeof NET !== 'undefined' && NET.on) || !M.online) return '';
  let ms;
  if (en.isPlayer) ms = NET.svc && NET.svc.ms ? NET.svc.ms : 60;
  else if (en.netPeer) { const g = P6.pg.get(en.netPeer); if (!g) return ''; const age = performance.now() - g.t; ms = Math.max(g.iv, age) * 0.5; }
  else return '';
  const n = ms < 90 ? 4 : ms < 180 ? 3 : ms < 400 ? 2 : 1;
  return `<i class="p6pg b${n}" title="${Math.round(ms)} ms"><s></s><s></s><s></s><s></s></i>`;
}
function p6IsBot(en) {
  if (!M.online || en.isPlayer) return false;
  if (en.bot || en.botLabel) return true;
  try { if (en.netPeer) { const R = NET.rem.get(en.netPeer); return !!(R && R.isBot); } } catch (e) {}
  return false;
}
// the rows: called by endscreen.js esRows (assists column, tags)
function p6RowTags(en) { return (p6IsBot(en) ? '<em class="p6bot">BOT</em>' : '') + p6Bars(en); }

/* ---------- 3 PROGRESS tab counts up */
function p6Count() {
  const box = $('resXP'); if (!box) return; const res = box.querySelector('.pg-res'); if (!res) return;
  const sig = box.innerHTML.length + ':' + (PROG.lastGain ? PROG.lastGain.t : 0); if (P6.counted === sig) return; P6.counted = sig;
  const nums = [...res.querySelectorAll('.pg-res-h b, .pg-res-rows b')].map(b => { const t = b.textContent, v = +t.replace(/[^0-9]/g, ''); return { b, t, v }; }).filter(x => x.v > 0);
  const bar = res.querySelector('.pg-bar s'), w = bar ? bar.style.width : '', up = res.querySelector('.pg-res-up');
  if (bar) { bar.style.transition = 'none'; bar.style.width = '0%'; }
  if (up) up.classList.add('p6hide');
  for (const x of nums) x.b.textContent = x.t.replace(/[0-9,]+/, '0');
  const t0 = performance.now(), D = 1300; let lastTick = 0;
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / D), e = 1 - Math.pow(1 - k, 3);
    for (const x of nums) x.b.textContent = x.t.replace(/[0-9,]+/, Math.round(x.v * e).toLocaleString());
    if (bar) bar.style.width = (parseFloat(w) * e).toFixed(1) + '%';
    if (k - lastTick > 0.08 && k < 1) { lastTick = k; try { tone(900 + 700 * e, 0.03, 0.04, 'square'); } catch (er) {} }
    if (k < 1) requestAnimationFrame(step);
    else { if (bar) { bar.style.transition = ''; bar.style.width = w; } if (up) { up.classList.remove('p6hide'); up.classList.add('p6flash'); try { sfx.streak(); } catch (er) {} } }
  };
  requestAnimationFrame(step);
}
const _p6Tab = esTab;
esTab = function (k) { const r = _p6Tab.apply(this, arguments); try { const a = document.activeElement; if (a && a.closest && a.closest('#esTabs')) { const n = document.querySelector('#esTabs button[data-es="' + k + '"]'); if (n && n !== a) n.focus(); } } catch (e) {} if (k === 'prog') try { p6Count(); } catch (e) {} return r; };
const _p6Res = showResults;
showResults = function (winner, won) {
  P6.counted = '';
  const r = _p6Res.apply(this, arguments);
  try { p6Mvp(); } catch (e) { reportError(e); }
  return r;
};

/* ---------- 4 MVP card */
function p6Mvp() {
  const old = $('p6Mvp'); if (old) old.remove();
  if (!M.entries || !M.me || M.br || M.hh || M.mode === 'zomb') return;
  const all = M.entries.slice().sort(esSort()), mvp = all[0];
  if (mvp !== M.me || !(mvp.score > 0 || mvp.kills > 0)) return;
  const ban = $('esBan'); if (!ban) return;
  let url = null; try { url = typeof mp3Pic === 'function' ? mp3Pic(M.me, 'taunt') : null; } catch (e) {}
  const kd = (M.me.kills / Math.max(1, M.me.deaths)).toFixed(2);
  const d = document.createElement('div'); d.id = 'p6Mvp';
  d.innerHTML = `<div class="p6m-im">${url ? `<img src="${url}" alt="">` : ''}</div><div class="p6m-t"><small>MATCH MVP</small><b>${esName(M.me)}</b><span>${M.me.kills} K · ${M.me.deaths} D · ${M.me.assists | 0} A · ${kd} K/D</span><span>${M.mode === 'gun' ? 'LEVEL ' + (M.me.level + 1) : M.me.score + ' SCORE'}</span></div>`;
  const tabs = $('esTabs'); if (tabs) tabs.before(d); else ban.after(d);
}

/* ---------- 5 kill feed */
const P6_HS = '<i class="p6hs" title="HEADSHOT"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2" fill="currentColor"/><path d="M8 0v4M8 12v4M0 8h4M12 8h4" stroke="currentColor" stroke-width="1.6"/></svg></i>';
let P6_GUNBY = null;
function p6GunPic(name) {
  if (!P6_GUNBY) { P6_GUNBY = {}; try { for (const d of ARMORY) P6_GUNBY[d.name.toUpperCase()] = d.id; } catch (e) {} }
  const id = P6_GUNBY[String(name).trim().toUpperCase()]; if (!id) return null;
  try { const k = thumbKey(id); return THUMB.cache[k] || null; } catch (e) { return null; }
}
function p6Feed(html) {
  html = html.replace(/<span class="ft">([^<]*)<\/span>/g, (m, t) => { const parts = t.split(' · ').filter(x => x !== 'HEADSHOT'), hs = parts.length !== t.split(' · ').length; return (hs ? P6_HS : '') + (parts.length ? `<span class="ft">${parts.join(' · ')}</span>` : ''); });
  html = html.replace(/<span class="fw">([^<]*)<\/span>/, (m, t) => { const u = p6GunPic(t); return u ? `<span class="fw p6g"><img src="${u}" alt="${t}"></span>` : m; });
  return html;
}
const _p6Feed = feedLine;
feedLine = function (html, cls) { try { if (typeof html === 'string') html = p6Feed(html); } catch (e) {} return _p6Feed.call(this, html, cls); };

/* ---------- 6 damage direction arcs */
const _p6Hurt = hurtPlayer;
hurtPlayer = function (dmg, fx, fz, boom) {
  const h0 = G.health;
  const r = _p6Hurt.apply(this, arguments);
  try { if (fx !== undefined && fz !== undefined && S.dmgIndicator && G.health < h0) p6Arc(fx, fz, h0 - G.health); } catch (e) {}
  return r;
};
function p6Arc(x, z, d) {
  const box = $('p6Dir'); if (!box) return;
  let a = P6.arcs.find(q => Math.hypot(q.x - x, q.z - z) < 2.5);
  if (!a) { if (P6.arcs.length >= 4) { const o = P6.arcs.shift(); o.el.remove(); } const el = document.createElement('div'); el.className = 'p6a'; el.innerHTML = '<i></i>'; box.appendChild(el); a = { el, x, z, t: 0, k: 0 }; P6.arcs.push(a); }
  a.x = x; a.z = z; a.t = 1.6; a.k = Math.min(1, Math.max(a.k * 0.6, 0) + d / 40);
}
function p6ArcTick(dt) {
  for (let i = P6.arcs.length - 1; i >= 0; i--) {
    const a = P6.arcs[i]; a.t -= dt;
    if (a.t <= 0 || G.state !== 'playing') { a.el.remove(); P6.arcs.splice(i, 1); continue; }
    const vx = a.x - P.x, vz = a.z - P.z, l = Math.hypot(vx, vz) || 1, fwx = -Math.sin(P.yaw), fwz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const ang = Math.atan2((vx * rx + vz * rz) / l, (vx * fwx + vz * fwz) / l);
    a.el.style.transform = `rotate(${ang.toFixed(3)}rad)`; a.el.style.opacity = Math.min(1, a.t / 0.6).toFixed(2);
    a.el.style.setProperty('--w', (70 + 60 * a.k).toFixed(0) + 'px'); a.el.style.setProperty('--h', (14 + 14 * a.k).toFixed(0) + 'px');
  }
}

/* ---------- 7 kill popup */
const _p6Kill = onKill;
onKill = function () { P6.inKill++; try { return _p6Kill.apply(this, arguments); } finally { P6.inKill--; } };
const _p6Pop = popScore;
popScore = function (text, cls, sub) {
  if (P6.inKill && /^\+\d/.test(String(text))) { sub = 'ELIMINATED' + (sub ? ' · ' + sub : ''); cls = ((cls || '') + ' p6k').trim(); }
  return _p6Pop.call(this, text, cls, sub);
};

/* ---------- 8 smooth health + ammo */
function p6HudTick(dt) {
  if (!document.body.classList.contains('tachud')) return;
  const n = $('thNum'), f = $('thFill'); if (!n || !f) return;
  const hp = Math.max(0, Math.round(G.health)), mx = G.maxHp || 100;
  if (P6.hpD === null || G.state !== 'playing' && G.state !== 'paused') P6.hpD = hp;
  P6.hpD += (hp - P6.hpD) * Math.min(1, dt * 10); if (Math.abs(hp - P6.hpD) < 0.5) P6.hpD = hp;
  const shown = Math.round(P6.hpD); if (n.textContent !== String(shown)) n.textContent = String(shown);
  f.style.width = (clamp(P6.hpD / mx, 0, 1) * 100).toFixed(1) + '%';
  let dr = $('p6Drain'); if (!dr) { dr = document.createElement('i'); dr.id = 'p6Drain'; f.parentNode.insertBefore(dr, f); }
  if (P6.drain === null || hp > P6.drain) { P6.drain = hp; P6.drainHold = 0; }
  else if (hp < P6.drain) { if (P6.drainHold <= 0 && P6.lastHp !== hp) P6.drainHold = 0.45; P6.drainHold -= dt; if (P6.drainHold <= 0) P6.drain = Math.max(hp, P6.drain - dt * mx * 0.6); }
  P6.lastHp = hp; dr.style.width = (clamp(P6.drain / mx, 0, 1) * 100).toFixed(1) + '%';
  const low = G.state === 'playing' && hp > 0 && hp < 0.25 * mx; document.body.classList.toggle('p6low', low);
  try { const w = WEAPONS[G.cur], am = w ? w.ammo : -1, el = $('taM' + (G.cur ? 1 : 0));
    if (el && am > P6.ammoL && P6.ammoL >= 0) { el.classList.remove('p6up'); void el.offsetWidth; el.classList.add('p6up'); }
    P6.ammoL = am; } catch (e) {}
}

const _p6Tick = tick;
tick = function (dt) { const r = _p6Tick.apply(this, arguments); try { p6ArcTick(dt); p6HudTick(dt); } catch (e) {} return r; };

(function p6Dom() {
  const hud = $('hud'); if (hud && !$('p6Dir')) hud.insertAdjacentHTML('beforeend', '<div id="p6Dir"></div><div id="p6Edge"></div>');
  const st = document.createElement('style'); st.id = 'p6Css';
  st.textContent = `
.s6 .p6pg{display:inline-flex;align-items:flex-end;gap:1px;height:11px;margin-left:8px;vertical-align:-1px}
.s6 .p6pg s{display:block;width:3px;background:rgba(255,255,255,.18)}.s6 .p6pg s:nth-child(1){height:4px}.s6 .p6pg s:nth-child(2){height:6px}.s6 .p6pg s:nth-child(3){height:8px}.s6 .p6pg s:nth-child(4){height:11px}
.s6 .p6pg.b4 s{background:#7dff9a}.s6 .p6pg.b3 s:nth-child(-n+3){background:#7dff9a}.s6 .p6pg.b2 s:nth-child(-n+2){background:#ffd23a}.s6 .p6pg.b1 s:nth-child(1){background:#ff5a4a}
.s6 em.p6bot{font-style:normal;font-size:9px;letter-spacing:.18em;padding:1px 4px;margin-left:6px;border:1px solid rgba(255,255,255,.35);color:rgba(255,255,255,.7);vertical-align:2px}
.pg-res-up.p6hide{visibility:hidden}.pg-res-up.p6flash{animation:p6flash .9s ease-out}
@keyframes p6flash{0%{transform:scale(1.25);filter:brightness(2.2);text-shadow:0 0 18px #7dff9a}100%{transform:none;filter:none}}
#p6Mvp{display:flex;align-items:center;gap:14px;margin:10px 24px 0;padding:4px 16px 4px 4px;height:58px;box-sizing:border-box;background:linear-gradient(90deg,rgba(255,210,58,.24),rgba(255,210,58,.06) 45%,rgba(10,14,12,.2));border-left:3px solid #ffd23a;animation:p6mvp .6s .3s ease-out backwards;overflow:hidden}
#p6Mvp .p6m-im{width:50px;height:58px;overflow:hidden;flex:none}#p6Mvp .p6m-im img{width:100%;height:auto;margin-top:-4px}
#p6Mvp .p6m-t{display:flex;align-items:baseline;gap:16px;text-align:left}#p6Mvp small{font-size:11px;letter-spacing:.35em;color:#ffd23a}#p6Mvp b{font-size:20px;color:#fff;letter-spacing:.08em}#p6Mvp span{font-size:13px;letter-spacing:.12em;color:rgba(235,245,238,.85)}
@keyframes p6mvp{0%{opacity:0;transform:translateX(-30px)}100%{opacity:1}}
.es-ban{position:relative}
#feed{top:150px;line-height:1}
#feed div{display:flex;align-items:center;justify-content:flex-end;gap:6px;width:max-content;margin:0 0 4px auto;padding:4px 10px;background:linear-gradient(90deg,rgba(8,12,10,.25),rgba(8,12,10,.72));border-right:3px solid rgba(255,255,255,.5);font-size:12px;letter-spacing:.12em;text-shadow:0 1px 2px #000}
#feed div:has(b){border-right-color:#7dff9a;background:linear-gradient(90deg,rgba(40,90,55,.25),rgba(12,30,18,.8))}
#feed .fw{margin:0 2px;opacity:.75}#feed .fw.p6g{opacity:1;display:inline-block;width:52px;height:18px}#feed .fw.p6g img{width:100%;height:100%;object-fit:contain;filter:brightness(0) invert(1) drop-shadow(0 0 1px #000)}
#feed .p6hs{display:inline-block;width:13px;height:13px;color:#ff5a4a}#feed .p6hs svg{width:100%;height:100%;display:block}
#dmgdir{display:none!important}
#p6Dir{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}
#p6Dir .p6a{position:absolute;left:0;top:0;width:0;height:0}
#p6Dir .p6a i{position:absolute;left:calc(var(--w,90px) / -2);top:-190px;width:var(--w,90px);height:var(--h,20px);border-radius:50% 50% 0 0;background:linear-gradient(rgba(255,45,35,.95),rgba(255,45,35,0));box-shadow:0 -2px 10px rgba(255,40,30,.5)}
#p6Edge{position:absolute;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 160px 40px rgba(170,0,0,.75);transition:opacity .4s}
body.p6low #p6Edge{animation:p6beat .85s ease-in-out infinite}
@keyframes p6beat{0%,100%{opacity:.25}18%{opacity:.85}36%{opacity:.4}50%{opacity:.7}}
body.p6low #thNum{animation:p6numb .85s ease-in-out infinite}@keyframes p6numb{0%,100%{opacity:1}18%{opacity:.55}}
#tacHp .th-bar{position:relative}#p6Drain{position:absolute;left:0;top:0;bottom:0;background:rgba(255,230,200,.45);display:block}#thFill{position:relative;z-index:1}
#tacAmmo b.p6up{animation:p6up .35s ease-out}@keyframes p6up{0%{transform:scale(1.35);color:#7dff9a}100%{transform:none}}
#pop div.p6k{font-size:22px;letter-spacing:.08em;color:#fff;animation:p6pop 1.2s ease-out forwards}
#pop div.p6k small{font-size:11px;letter-spacing:.3em;color:#7dff9a;margin-top:2px}#pop div.p6k.head small{color:#ffb84a}#pop div.p6k.big{color:#7dff9a}
#pop div.as{font-size:16px;color:#cfe8d6}#pop div.as small{color:#9fdcae}
@keyframes p6pop{0%{opacity:0;transform:scale(1.6)}12%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
`;
  document.head.appendChild(st);
})();
window.P6_GET = () => P6;
window.P6_ARC = (x, z, d) => p6Arc(x, z, d);
