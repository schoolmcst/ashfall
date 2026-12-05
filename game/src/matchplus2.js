/* ================================================================== MATCH PLUS 2 (1.2.157)
   10. FLY-INS FOR HORDE AND PROP HUNT: HOTBOX HORDE circles in low over your base / the mother plant ("KEEP HER ALIVE"),
       PROP HUNT does a quick high pass over the map with a big HIDE (or HUNT) title. flyWanted / flyDom / flyPose wrappers
       (FLY.hh, FLY.ph); offline and online; the zombies one is in matchplus.js.
   11. TEAM AWARDS: team modes (not LAST TOKE / HORDE / PROP HUNT / zombies) end with up to five awards under the podium,
       each one the winner's soldier posing (splShot): MVP, SHARPSHOOTER (headshots), LONG SHOT (longest kill), ON A ROLL
       (best streak), OBJECTIVE PLAYER. Counted per entry in en.aw (matchBotKilled / creditKill wrappers); mine from MS.
   12. WEEKLY RECAP: PROG.wr snapshots the careers and gun kills at the start of each week (wkKey); when a new week starts the
       last one's summary goes to PROG.wrLast (kills, matches, wins, headshots, best gun, gun levels gained, best clip). On
       Mondays (or until you have seen it) the patch-notes TV in THE BACK ROOM shows it on top of the notes.
   ================================================================== */
const MP3 = { pics: {} };
/* ---------- 10. fly-ins */
const _mp3Fw = flyWanted;
flyWanted = function () {
  FLY.hh = 0; FLY.ph = 0;
  if (_mp3Fw.apply(this, arguments)) return true;
  if (S.flyIn === false || window.FLY_OFF || !M || !M.def || G.noRender) return false;
  if (M.hh && !M.hh.client) { FLY.hh = 1; return true; }
  if (M.ph) { FLY.ph = 1; return true; }
  return false;
};
function mp3HhAt() { const H = M.hh; if (!H) return { x: 0, y: 0, z: 0 }; const p = H.plant || (H.props && H.props.find && H.props.find(o => o.k === 'plant')) || null; return p ? { x: p.x, y: p.y || 0, z: p.z } : { x: P.x, y: P.y || 0, z: P.z }; }
const _mp3Fd = flyDom;
flyDom = function () {
  const r = _mp3Fd.apply(this, arguments), o = $('flyOv'); if (!o) return r;
  const m = MAPS[curMap] || {};
  if (FLY.hh) {
    const H = M.hh, mi = H && H.mi >= 0 ? HH_MISSIONS[H.mi] : null, base = H && H.base;
    o.innerHTML = `<i class="fy-bar t"></i><i class="fy-bar b"></i><div class="fy-txt"><small>${(m.place || 'THE HOMESTEAD').toUpperCase()}</small><h1>${base ? 'YOUR BASE' : (m.name || curMap).toUpperCase()}</h1><div class="fy-mode">HOTBOX HORDE${mi ? ' · ' + String({ defend: 'DEFEND', supply: 'SUPPLY RUN', wild: 'WILD HARVEST', rescue: 'RESCUE', truck: 'THE TRUCK', signal: 'THE SIGNAL', nests: 'NESTS', escort: 'ESCORT', twin: 'TWIN PLANTS', race: 'THE RACE', retake: 'RETAKE', stealth: 'STEALTH' }[mi.type] || mi.type).toUpperCase() : ''}</div>` +
      `<div class="fy-goal">${base ? 'GROW IT, SELL IT, BUILD IT BIGGER.' : H && H.plant ? 'THE MOTHER PLANT · KEEP HER ALIVE.' : 'GET IN, GET IT DONE, GET OUT.'}</div></div><div class="fy-skip">ANY KEY TO SKIP</div>`;
    o.dataset.hh = '1';
  } else delete o.dataset.hh;
  if (FLY.ph) {
    let hunt = false; try { hunt = phRoleOf(M.myTeam) === 'hunt'; } catch (e) {}
    o.innerHTML = `<i class="fy-bar t"></i><i class="fy-bar b"></i><div class="fy-txt fy-ph"><small>${(m.name || curMap).toUpperCase()} · PROP HUNT</small><h1>${hunt ? 'HUNT' : 'HIDE'}</h1><div class="fy-goal">${hunt ? 'THE PROPS ARE OUT THERE. ANYTHING COULD BE ONE.' : 'PICK SOMETHING BORING. STAY STILL.'}</div></div><div class="fy-skip">ANY KEY TO SKIP</div>`;
    o.dataset.ph = hunt ? 'hunt' : 'hide';
  } else delete o.dataset.ph;
  return r;
};
const _mp3Pose = flyPose;
flyPose = function (t) {
  if (!FLY.hh && !FLY.ph) return _mp3Pose.apply(this, arguments);
  const u = clamp((t - FLY_T.SHOW) / (FLY_T.SWOOP - FLY_T.SHOW), 0, 1);
  if (FLY.hh) { const c = mp3HhAt(), R = 16 - u * 5, a = FLY.a0 + u * 2.1; FLY.c.set(c.x + Math.sin(a) * R, c.y + 9 - u * 4, c.z + Math.cos(a) * R); FLY.l.set(c.x, c.y + 1.2, c.z); }
  else { const R = clamp(ARENA * 0.8, 20, 50), a = FLY.a0, k = u * 2 - 1; FLY.c.set(Math.sin(a) * R * k, 16, Math.cos(a) * R * k); FLY.l.set(Math.sin(a) * R * (k + 0.5), 0, Math.cos(a) * R * (k + 0.5)); }
  const s = flyEase((t - FLY_T.SWOOP) / (FLY_T.END - FLY_T.SWOOP));
  if (s > 0) { const ey = (P.y || 0) + (P.eye || 1.7); FLY.c.lerp(FLY.p.set(P.x, ey, P.z), s); FLY.l.lerp(FLY.p.set(P.x - Math.sin(P.yaw) * 12, ey - Math.sin(P.pitch || 0) * 12, P.z - Math.cos(P.yaw) * 12), s); }
};
/* ---------- 11. team awards */
const mp3Aw = en => en.aw || (en.aw = { hs: 0, lg: 0, st: 0, bs: 0 });
const _mp3BK = matchBotKilled;
matchBotKilled = function (e, by, head) {
  try { if (inMatch() && e && e.entry) { const ke = by === 'player' ? M.me : by && by.entry ? by.entry : null;
    if (ke && ke !== e.entry) { const a = mp3Aw(ke); if (head) a.hs++; const kp = by === 'player' ? P : by.group && by.group.position; if (kp) a.lg = Math.max(a.lg, Math.hypot(kp.x - e.group.position.x, kp.z - e.group.position.z)); } } } catch (er) {}
  return _mp3BK.apply(this, arguments);
};
const _mp3CK = creditKill;
creditKill = function (ke, victim) {
  try { if (ke) { const a = mp3Aw(ke); a.st++; a.bs = Math.max(a.bs, a.st); } if (victim) mp3Aw(victim).st = 0; } catch (e) {}
  return _mp3CK.apply(this, arguments);
};
function mp3AwOn() { return !!(M && M.def && M.def.teams && M.entries && M.entries.length > 1 && !M.br && !M.hh && !M.ph && !['zomb', 'zombies', 'camp', 'range', 'surv'].includes(M.mode)); }
function mp3Awards() {
  if (!mp3AwOn()) return [];
  const E = M.entries.filter(e => e && e.name), me = M.me;
  const val = (e, k) => { if (e === me && typeof MS !== 'undefined' && MS) return k === 'hs' ? MS.heads : k === 'lg' ? MS.longest : k === 'bs' ? MS.bestStreak : 0; return (e.aw && e.aw[k]) || 0; };
  const top = (f) => { let b = null, bv = 0; for (const e of E) { const v = f(e); if (v > bv) { bv = v; b = e; } } return b ? [b, bv] : null; };
  const out = [], add = (t, r, fmt, pose) => { if (r) out.push({ t, en: r[0], v: fmt(r[1]), pose }); };
  add('MVP', top(e => (e.score || 0) + (e.obj || 0) * 50 + 1), () => 'TOP SCORE', 'dance');
  add('SHARPSHOOTER', top(e => val(e, 'hs')), v => `${v} HEADSHOT${v > 1 ? 'S' : ''}`, 'gg');
  add('LONG SHOT', top(e => val(e, 'lg')), v => `${Math.round(v)} M KILL`, 'puff');
  add('ON A ROLL', top(e => val(e, 'bs')), v => `${v} KILL STREAK`, 'taunt');
  add('OBJECTIVE PLAYER', top(e => e.obj || 0), v => `${v} OBJECTIVE${v > 1 ? 'S' : ''}`, 'wave');
  return out;
}
function mp3Pic(en, pose) {
  if (G.noRender || window.SPL_NOSHOT) return null;
  let h = 0; for (const ch of en.name || 'x') h = (h * 31 + ch.charCodeAt(0)) | 0; h = Math.abs(h);
  const k = (en.name || '') + pose; if (MP3.pics[k]) return MP3.pics[k];
  let look, key, def = null;
  if (en.isPlayer) { look = Object.assign(splLook(), { me: 1 }); key = SPL_BODY[look.b] || 'rifleman'; try { def = ARM[activeClass().p]; } catch (e) {} }
  else if (en.bot && en.bot.look) { look = Object.assign({}, en.bot.look); key = SPL_BODY.includes(en.bot.type) ? en.bot.type : 'rifleman'; try { def = ARM[en.bot.gunId] || null; } catch (e) {} }
  else { look = Object.assign(splRandom(h), { b: h % 3, u: -1 }); key = SPL_BODY[look.b] || 'rifleman'; def = ARM[SPL_BOTGUNS[h % SPL_BOTGUNS.length]] || null; }
  let url = null; try { url = splShot(look, key, pose, def, 0.3 + (h % 10) / 10); } catch (e) {}
  const ks = Object.keys(MP3.pics); if (ks.length > 20) delete MP3.pics[ks[0]];
  return MP3.pics[k] = url;
}
function mp3AwardsHtml() {
  const a = mp3Awards(); if (!a.length) return '';
  return `<div class="mp3-aw">${a.map(x => { const url = mp3Pic(x.en, x.pose), us = x.en.team === M.myTeam;
    return `<div class="mp3-a${x.en.isPlayer ? ' me' : ''}"><div class="mp3-im">${url ? `<img src="${url}" alt="">` : ''}</div><small>${x.t}</small><b class="${us ? 'us' : 'them'}">${l3Esc(x.en.isPlayer ? 'YOU' : x.en.name)}</b><span>${x.v}</span></div>`; }).join('')}</div>`;
}
const _mp3Res = showResults;
showResults = function () {
  const r = _mp3Res.apply(this, arguments);
  try { const b = $('resBoard'); if (b && !b.querySelector('.mp3-aw')) { const h = mp3AwardsHtml(); if (h) { const pod = b.querySelector('.podium'); if (pod) pod.insertAdjacentHTML('afterend', h); else b.insertAdjacentHTML('afterbegin', h); } } } catch (e) { reportError(e); }
  return r;
};
/* ---------- 12. weekly recap */
function mp3Snap() {
  const s = [STATS, STATS_ON], g = {};
  for (const id in PROG.grind || {}) if (ARM[id]) g[id] = (PROG.grind[id].k) || 0;
  return { k: s[0].kills + s[1].kills, m: s[0].matches + s[1].matches, w: s[0].wins + s[1].wins, h: s[0].heads + s[1].heads, g, lv: Object.fromEntries(Object.keys(g).map(id => [id, gsLevel(id) + 20 * gp3Pres(id)])), clip: null };
}
function mp3WeekCheck() {
  const wk = wkKey(); let ch = false;
  if (!PROG.wr || typeof PROG.wr !== 'object') { PROG.wr = Object.assign({ wk }, mp3Snap()); ch = true; }
  else if (PROG.wr.wk !== wk) {
    const a = PROG.wr, b = mp3Snap(); let gun = null, gk = 0, lv = 0;
    for (const id in b.g) { const d = b.g[id] - ((a.g || {})[id] || 0); if (d > gk) { gk = d; gun = id; } lv += Math.max(0, (b.lv[id] || 1) - ((a.lv || {})[id] || 1)); }
    PROG.wrLast = { wk: a.wk, k: Math.max(0, b.k - a.k), m: Math.max(0, b.m - a.m), w: Math.max(0, b.w - a.w), h: Math.max(0, b.h - a.h), gun, gk, lv, clip: a.clip || null };
    PROG.wr = Object.assign({ wk }, b); ch = true;
  }
  if (ch) try { saveProg(); } catch (e) {}
}
try { mp3WeekCheck(); } catch (e) {}
setInterval(() => { try { mp3WeekCheck(); } catch (e) {} }, 60000);
const _mp3Clip = rpAutoClip;
rpAutoClip = function () {
  const r = _mp3Clip.apply(this, arguments);
  try { if (r && PROG.wr && (!PROG.wr.clip || r.n > PROG.wr.clip.n)) { const c = RP_LIB.clips[0]; PROG.wr.clip = { n: r.n, name: c && c.clip ? String(c.clip).slice(0, 60) : r.n + ' KILLS' }; saveProg(); } } catch (e) {}
  return r;
};
function mp3RecapWanted() { const L = PROG.wrLast; if (!L) return false; if (window.WR_FORCE) return true; return new Date().getDay() === 1 || PROG.wrSeen !== L.wk; }
function mp3RecapHtml() {
  const L = PROG.wrLast; if (!L) return '';
  const d = new Date(L.wk + 'T00:00:00'), when = isNaN(d) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }).toUpperCase();
  const row = (a, b) => `<div class="wr-r"><span>${a}</span><b>${b}</b></div>`;
  return `<div class="wr-card"><div class="wr-h">LAST WEEK${when ? ' · FROM ' + when : ''}</div>` + row('KILLS', L.k.toLocaleString()) + row('MATCHES', `${L.m} · ${L.w} WON`) + row('HEADSHOTS', L.h.toLocaleString()) +
    row('BEST GUN', L.gun && ARM[L.gun] ? `${ARM[L.gun].name} · ${L.gk} KILLS` : '—') + row('GUN LEVELS GAINED', '+' + L.lv) + row('BEST CLIP', L.clip ? l3Esc(L.clip.name) : 'NO MULTI-KILLS') +
    `<div class="wr-f">${L.k > 0 ? 'NICE WEEK. KEEP IT GREEN.' : 'QUIET WEEK. THE STASH MISSES YOU.'}</div></div>`;
}
const _mp3News = mdNewsFill;
mdNewsFill = function () {
  const want = mp3RecapWanted(), ns = $('mdNs');
  if (!want) { if (ns && ns.dataset.wr) { delete ns.dataset.wr; MD.newsSrc = null; const h = $('mdNews') && $('mdNews').querySelector('.n-h'); if (h) h.textContent = 'PATCH NOTES'; } return _mp3News.apply(this, arguments); }
  const nb = $('newsBody'), src = (nb ? nb.innerHTML : '') + '|wr' + JSON.stringify(PROG.wrLast);
  if (ns && MD.newsSrc !== src) { MD.newsSrc = src; ns.innerHTML = mp3RecapHtml() + (nb ? nb.innerHTML : ''); ns.dataset.wr = '1'; MD.newsY = -10; const h = ns.closest('#mdNews') && ns.closest('#mdNews').querySelector('.n-h'); if (h) h.textContent = 'YOUR WEEK'; }
  if (MD.on && curScreen === 'menu' && PROG.wrSeen !== PROG.wrLast.wk) { MP3.seenT = (MP3.seenT || 0) + 1; if (MP3.seenT > 20) { PROG.wrSeen = PROG.wrLast.wk; try { saveProg(); } catch (e) {} } }
};
(() => {
  const st = document.createElement('style');
  st.textContent = `#flyOv[data-hh] .fy-mode{border-left-color:#e8b84a}#flyOv[data-hh] small{color:#ffd88a}
#flyOv .fy-ph h1{font-size:clamp(70px,11vw,160px);letter-spacing:.2em}#flyOv[data-ph="hide"] .fy-ph h1{color:#9ef07a}#flyOv[data-ph="hunt"] .fy-ph h1{color:#ff8a5a}
.mp3-aw{display:flex;justify-content:center;gap:10px;margin:6px 0 12px;flex-wrap:wrap}.mp3-a{width:118px;text-align:center;background:linear-gradient(180deg,rgba(30,40,30,.55),rgba(8,12,9,.75));border:1px solid rgba(160,230,140,.2);padding:4px 4px 6px}
.mp3-a.me{border-color:#9ef07a;box-shadow:0 0 12px rgba(158,240,122,.25)}.mp3-im{height:116px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}.mp3-im img{height:128px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.6))}
.mp3-a small{display:block;font-size:9px;letter-spacing:.18em;color:#ffd86a;margin-top:2px}.mp3-a b{display:block;font-size:12px;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp3-a b.us{color:#6fb6ff}.mp3-a b.them{color:#ff9a4a}.mp3-a span{font-size:9.5px;letter-spacing:.08em;opacity:.75}
#mdNews .wr-card{border:3px solid rgba(200,220,255,.45);padding:10px 14px;margin-bottom:26px;background:rgba(120,170,255,.08)}#mdNews .wr-h{font-family:'Bahnschrift Condensed',Bahnschrift,Impact,sans-serif;font-size:36px;letter-spacing:.06em;color:#ffe9a8;margin-bottom:6px}
#mdNews .wr-r{display:flex;justify-content:space-between;gap:12px;font-size:25px;border-bottom:1px dashed rgba(200,220,255,.2);padding:3px 0}#mdNews .wr-r span{opacity:.7}#mdNews .wr-r b{text-align:right}#mdNews .wr-f{margin-top:8px;font-size:22px;color:#bff59f}`;
  document.head.appendChild(st);
})();
window.MP3_GET = () => MP3; window.MP3_API = { awards: mp3Awards, awardsHtml: mp3AwardsHtml, week: mp3WeekCheck, recap: mp3RecapHtml, recapOn: mp3RecapWanted };
