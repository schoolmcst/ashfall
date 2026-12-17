/* ================================================================== 1.2.169 HUD AND FEEDBACK (items 21-30 of the 100)
   21 KILL CONFIRM: a soft double tick after the kill sound, so a kill sounds different from a hit.
   22 STACKED DAMAGE NUMBERS: hits on the same target within 0.5 s add up into one number that grows (brfgNum replaced).
   23 TEAMMATE TAGS: name + health bar over teammates (bots and online players) in team modes and squads (#hcTags).
   24 RELOADING: enemies you can see reloading get a yellow RELOADING tag.
   25 GRENADE WARNING: a grenade icon with its distance for enemy grenades near you; pinned to the edge when off screen.
   26 COMPASS BAR (S.compass): headings along the top, objectives and pings on it.
   27 STREAK PROGRESS: a thin bar under the minimap to the next scorestreak ("UAV 320 / 550").
   28 XP TICKS: small +N ticks when objective play adds to your score (holding a hardpoint, capturing, ...).
   29 LAST ALIVE: Search and Destroy banner + sound when you are the last one standing on your team.
   30 CLOCK URGENCY: a heartbeat under the music and a pulsing clock in the last 10 seconds of a close match. */
if (S.compass === undefined) S.compass = true;
if (S.mateTags === undefined) S.mateTags = true;
try { SCHEMA.GAMEPLAY.push({ k: 'compass', t: 'toggle', name: 'COMPASS BAR', hint: 'A compass along the top of the screen with objectives and pings on it' }, { k: 'mateTags', t: 'toggle', name: 'TEAMMATE NAMES + HEALTH', hint: 'Names and health bars over your teammates' }); } catch (e) {}
const HCU = { lastSc: 0, xpAcc: 0, xpT: 0, lastAlive: -1, hb: 0, close: false };
// ---------- 21
{ const _k = sfx.kill; sfx.kill = function (head) { const r = _k.apply(this, arguments); try { tone(3300, 0.035, 0.045, 'sine', undefined, { delay: 0.17 }); tone(2480, 0.05, 0.04, 'sine', undefined, { delay: 0.215 }); } catch (e) {} return r; }; }
// ---------- 22 damage numbers that add up
brfgNum = function (x, y, z, n, head) {
  if (!n) return; let box = $('dmgNums'); if (!box) { box = document.createElement('div'); box.id = 'dmgNums'; document.body.appendChild(box); }
  const now = performance.now();
  for (const o of BRFG.nums) if (o.t < 0.5 && now - (o.at || 0) < 500 && Math.hypot(o.x0 - x, o.z0 - z) < 1.4) {
    o.v += n; o.at = now; o.t = Math.min(o.t, 0.1); o.el.textContent = Math.round(o.v); if (head) o.el.className = 'hd';
    o.el.style.fontSize = Math.min(30, 17 + Math.sqrt(o.v) * 0.9) + 'px'; o.el.classList.remove('bump'); void o.el.offsetWidth; o.el.classList.add('bump'); return; }
  const el = document.createElement('b'); el.textContent = n; if (head) el.className = 'hd'; box.appendChild(el);
  BRFG.nums.push({ el, x: x + rnd(-0.3, 0.3), y, z: z + rnd(-0.3, 0.3), x0: x, z0: z, t: 0, v: n, at: now }); if (BRFG.nums.length > 24) { const o = BRFG.nums.shift(); o.el.remove(); }
};
// ---------- 23 / 24 / 25 screen tags
const _hcV = new THREE.Vector3(), _hcRc = new THREE.Raycaster(), _hcD = new THREE.Vector3();
function hcProj(x, y, z) { _hcV.set(x, y, z).project(camera); return { x: (_hcV.x + 1) / 2 * innerWidth, y: (1 - _hcV.y) / 2 * innerHeight, front: _hcV.z < 1 && Math.abs(_hcV.x) < 1.1 && Math.abs(_hcV.y) < 1.1 }; }
function hcSee(p) { _hcD.set(p.x - camera.position.x, p.y + 1.5 - camera.position.y, p.z - camera.position.z); const d = _hcD.length(); _hcD.divideScalar(d); _hcRc.set(camera.position, _hcD); _hcRc.far = d - 0.5; return !_hcRc.intersectObjects(wallMeshes, false).length; }
function hcPool(id) { let box = $(id); if (!box) { box = document.createElement('div'); box.id = id; document.body.appendChild(box); } return box; }
function hcTags(dt) {
  const box = hcPool('hcTags'), list = [];
  const live = (G.state === 'playing' || G.state === 'spectate' || G.state === 'respawning') && inMatch() && M && M.def;
  if (live && S.mateTags) for (const e of enemies) { if (!e.group || !isFriend(e) || e.hp <= 0 || e.ccProx || e.brFloat) continue; const p = e.group.position, d = Math.hypot(p.x - P.x, p.z - P.z); if (d > 70 || d < 1.5) continue; const s = hcProj(p.x, p.y + 2.45, p.z); if (!s.front) continue; list.push({ s, d, name: (e.name || (e.entry && e.entry.name) || 'MATE') + (window.BT_STYLE_OF && !e.net && window.BT_STYLE_OF(e) ? ' · ' + window.BT_STYLE_OF(e) : ''), hp: clamp(e.hp / (e.maxHp || 100), 0, 1), down: !!e.downed, cls: 'm' }); }
  // 24 reloading enemies you can see
  if (live && (HCU.rlT = (HCU.rlT || 0) - dt) <= 0) { HCU.rlT = 0.25; HCU.rl = []; for (const e of enemies) { if (!e.group || isFriend(e) || !(e.reloadT > 0) || e.hp <= 0) continue; const p = e.group.position, d = Math.hypot(p.x - P.x, p.z - P.z); if (d > 40) continue; if (hcSee(p)) HCU.rl.push(e); } }
  if (live) for (const e of HCU.rl || []) { if (!(e.reloadT > 0) || !e.group) continue; const p = e.group.position, s = hcProj(p.x, p.y + 2.2, p.z); if (s.front) list.push({ s, d: 0, name: 'RELOADING', cls: 'r' }); }
  while (box.children.length < list.length) { const d = document.createElement('div'); d.innerHTML = '<b></b><i><u></u></i>'; box.appendChild(d); }
  for (let i = 0; i < box.children.length; i++) { const el = box.children[i], t = list[i]; if (!t) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
    el.style.display = ''; el.className = 'hc-' + t.cls + (t.down ? ' dn' : ''); el.style.transform = `translate(${t.s.x.toFixed(0)}px,${t.s.y.toFixed(0)}px)`; el.style.opacity = t.cls === 'm' ? String(clamp(1.3 - t.d / 60, 0.35, 1)) : '1';
    if (el.firstChild.textContent !== t.name) el.firstChild.textContent = t.name; if (t.cls === 'm') { el.lastChild.firstChild.style.width = (t.hp * 100).toFixed(0) + '%'; el.lastChild.firstChild.style.background = t.hp < 0.35 ? '#ff5a4a' : '#7dff9a'; } }
}
function hcNades() {
  const box = hcPool('hcNade'), list = [];
  if (G.state === 'playing') for (const g of grenadesInFlight) { if (g.proj || !g.m || g.kind === 'hotbox' || g.kind === 'skunk' || (typeof TAC_KINDS !== 'undefined' && TAC_KINDS[g.kind])) continue;
    const mine = !g.by || g.by === 'player'; if (mine) continue; if (g.by && g.by.group && M && M.def && (M.def.teams || M.squad > 1) && g.by.team === M.myTeam) continue;
    const p = g.m.position, d = Math.hypot(p.x - P.x, p.y - P.y - 1, p.z - P.z); if (d > 12) continue; list.push({ p, d }); }
  while (box.children.length < list.length) { const d = document.createElement('div'); d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 3h6v3h-6z M12 6c-4 0-6 3-6 7a6 6 0 0 0 12 0c0-4-2-7-6-7z" fill="currentColor"/></svg><b></b>'; box.appendChild(d); }
  for (let i = 0; i < box.children.length; i++) { const el = box.children[i], t = list[i]; if (!t) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
    _hcV.set(t.p.x, t.p.y, t.p.z).project(camera); let x = _hcV.x, y = _hcV.y; const behind = _hcV.z > 1; if (behind) { x = -x; y = -y; }
    if (behind || Math.abs(x) > 0.85 || Math.abs(y) > 0.8) { const k = Math.max(Math.abs(x) / 0.85, Math.abs(y) / 0.8, 1e-3); x /= k; y /= k; }
    el.style.display = ''; el.className = t.d < 5 ? 'hot' : ''; el.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - y) / 2 * innerHeight).toFixed(0)}px)`; el.lastChild.textContent = t.d.toFixed(0) + ' M'; }
  if (list.length && !HCU.nadeSnd) { HCU.nadeSnd = 1; tone(1800, 0.08, 0.06, 'square'); tone(1800, 0.08, 0.06, 'square', undefined, { delay: 0.14 }); } if (!list.length) HCU.nadeSnd = 0;
}
// ---------- 26 compass
const HC_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function hcCompass() {
  let el = $('hcCmp'); const on = S.compass && G.state === 'playing' && M && M.mode !== 'zomb' && !M.hh && !(typeof IN !== 'undefined' && IN.on);
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'hcCmp'; el.innerHTML = '<div class="hc-strip"></div><div class="hc-mk"></div><div class="hc-c"></div><b class="hc-deg"></b>'; document.body.appendChild(el); }
  el.style.display = '';
  // heading in degrees, 0 = north (-z), clockwise toward +x
  let hd = (-P.yaw * 180 / Math.PI) % 360; if (hd < 0) hd += 360; const W = 440, span = 140;
  if (HCU.cmpK !== Math.round(hd * 2)) { HCU.cmpK = Math.round(hd * 2); let h = '';
    for (let a = Math.ceil((hd - span / 2) / 15) * 15; a <= hd + span / 2; a += 15) { const x = (a - hd) / span * W + W / 2, aa = ((a % 360) + 360) % 360; const lab = aa % 45 === 0 ? HC_DIRS[aa / 45] : ''; h += `<span style="left:${x.toFixed(1)}px" class="${lab ? (lab.length === 1 ? 'big' : 'mid') : ''}">${lab || aa}</span>`; }
    el.firstChild.innerHTML = h; el.lastChild.textContent = Math.round(hd) + '°'; }
  let mk = ''; try { for (const m of markerList()) { let b = Math.atan2(m.x - P.x, -(m.z - P.z)) * 180 / Math.PI; let d = b - hd; while (d > 180) d -= 360; while (d < -180) d += 360; const x = clamp(d / span * W + W / 2, 4, W - 4); mk += `<em style="left:${x.toFixed(0)}px;color:${m.c}">${String(m.t).slice(0, 2)}</em>`; } } catch (e) {}
  if (el.children[1]._h !== mk) { el.children[1]._h = mk; el.children[1].innerHTML = mk; }
}
// ---------- 27 streak progress under the minimap
function hcStreak() {
  let el = $('hcStk'); const on = typeof stkOn === 'function' && stkOn() && G.state === 'playing' && S.radar !== false;
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'hcStk'; el.innerHTML = '<b></b><i><u></u></i>'; document.body.appendChild(el); }
  const next = STK_SEL.slice().sort((a, b) => STREAKS[a].cost - STREAKS[b].cost).find(id => !STK.have.includes(id) && !STK.got.has(id) && !(STK.cd[id] > 0));
  el.style.display = ''; const r = $('radar'); if (r && !((HCU.stkRc = (HCU.stkRc || 0) - 1) > 0)) { HCU.stkRc = 60; const q = r.getBoundingClientRect(); const k = q.left + ',' + q.bottom + ',' + q.width; if (HCU.stkQ !== k) { HCU.stkQ = k; el.style.left = q.left + 'px'; el.style.top = (q.bottom + 6) + 'px'; el.style.width = q.width + 'px'; } }   // 1.2.214: reading the radar's box every frame forced a page layout each frame
  const txt = next ? `${STREAKS[next].name} ${STK.pts} / ${STREAKS[next].cost}` : STK.have.length ? 'STREAK READY · ' + actName('streak') : 'ALL STREAKS EARNED';
  if (el.firstChild.textContent !== txt) el.firstChild.textContent = txt; el.lastChild.firstChild.style.width = (next ? clamp(STK.pts / STREAKS[next].cost, 0, 1) * 100 : 100).toFixed(1) + '%';
}
// ---------- 28 objective XP ticks
function hcXp(n, why) {
  const box = hcPool('hcXp'), d = document.createElement('div'); d.innerHTML = `<b>+${n}</b><small>${why}</small>`; box.appendChild(d); setTimeout(() => d.remove(), 1300); while (box.children.length > 4) box.firstChild.remove();
  tone(1320, 0.04, 0.03, 'triangle');
}
{ const _um = updateMatch; updateMatch = function (dt) {
  const s0 = M && M.me ? M.me.score : 0, k0 = M && M.me ? M.me.kills : 0; const r = _um.apply(this, arguments);
  try { if (M && M.me && M.me.score > s0 && M.me.kills === k0 && M.me.score - s0 <= 60 && !M.over) { const n = M.me.score - s0; const why = M.mode === 'hp' ? 'HOLDING' : M.mode === 'dom' ? 'CAPTURING' : M.mode === 'kc' ? 'TAGS' : M.mode === 'ctf' ? 'FLAG' : 'OBJECTIVE'; hcXp(n, why); }
    hcLastAlive(); hcClock(dt); } catch (e) {}
  return r; }; }
// ---------- 29 last alive
function hcLastAlive() {
  if (!M || M.mode !== 'snd' || !M.snd || !M.def.teams) return; const sn = M.snd;
  if (sn.state !== 'live' && sn.state !== 'planted') { HCU.lastAlive = -1; return; }
  if (HCU.lastAlive === sn.round || !playerAlive()) return;
  const mates = M.entries.filter(e => e.team === M.myTeam && !e.isPlayer && e.alive !== false).length, foes = M.entries.filter(e => e.team !== M.myTeam && e.alive !== false).length;
  if (mates === 0 && foes > 0 && M.entries.some(e => e.team === M.myTeam && !e.isPlayer)) { HCU.lastAlive = sn.round; let el = $('hcLast'); if (!el) { el = document.createElement('div'); el.id = 'hcLast'; document.body.appendChild(el); }
    el.innerHTML = `<b>LAST ALIVE</b><small>1 VS ${foes}</small>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    tone(196, 0.5, 0.12, 'sawtooth', 98); tone(294, 0.6, 0.06, 'triangle', undefined, { delay: 0.12 }); sfx.heart(0.8); }
}
// ---------- 30 last 10 seconds of a close match
function hcClock(dt) {
  if (!M || !M.cfg || !M.cfg.time || M.over || M.mode === 'snd' || !M.def) { HCU.close = false; return; }
  const left = M.cfg.time * 60 - M.t; let close = false;
  if (left < 10 && left > 0) { const lim = M.cfg.score || 50;
    if (M.def.teams) close = Math.abs(M.teamScore[0] - M.teamScore[1]) <= Math.max(2, lim * 0.1);
    else { const s = M.entries.map(e => M.mode === 'gun' ? e.level : e.kills).sort((a, b) => b - a), me = M.mode === 'gun' ? M.me.level : M.me.kills; close = s[0] - me <= 2; } }
  HCU.close = close; document.body.classList.toggle('hcUrgent', close);
  if (close && (HCU.hb -= dt) <= 0) { HCU.hb = 0.85; sfx.heart(0.55); }
}
{ const _tk = tick; tick = function (dt) { const r = _tk.apply(this, arguments); try { if (!G.noRender) { hcTags(dt); hcNades(); hcCompass(); hcStreak(); } if (G.state !== 'playing' && document.body.classList.contains('hcUrgent')) document.body.classList.remove('hcUrgent'); } catch (e) { reportError(e); } return r; }; }
(() => { const s = document.createElement('style'); s.textContent = `
#dmgNums b.bump{animation:hcBump .18s ease-out}@keyframes hcBump{0%{scale:1.35}100%{scale:1}}
#hcTags{position:fixed;left:0;top:0;pointer-events:none;z-index:5}#hcTags>div{position:absolute;left:0;top:0;margin:-24px 0 0 -70px;width:140px;text-align:center;font:700 11px var(--fb,sans-serif);letter-spacing:1px;text-shadow:0 1px 2px #000}
#hcTags .hc-m b{display:block;color:#bfe9ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hcTags .hc-m i{display:block;height:3px;margin:2px 44px 0;background:rgba(0,0,0,.55)}#hcTags .hc-m u{display:block;height:100%;background:#7dff9a;text-decoration:none}
#hcTags .hc-m.dn b{color:#ff8a7a}#hcTags .hc-r b{color:#ffd24a;font-size:10px;letter-spacing:2px}#hcTags .hc-r i{display:none}
#hcNade{position:fixed;left:0;top:0;pointer-events:none;z-index:8}#hcNade>div{position:absolute;left:0;top:0;margin:-22px 0 0 -22px;width:44px;text-align:center;color:#ffb03a;filter:drop-shadow(0 1px 2px #000)}
#hcNade svg{width:30px;height:30px}#hcNade b{display:block;font:800 11px var(--fh,sans-serif)}#hcNade .hot{color:#ff4a3a;animation:hcHot .3s infinite alternate}@keyframes hcHot{to{transform-origin:center;opacity:.55}}
#hcCmp{position:fixed;left:50%;top:86px;width:440px;height:28px;margin-left:-220px;pointer-events:none;z-index:5;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}
#hcCmp span{position:absolute;top:4px;transform:translateX(-50%);font:600 9px var(--fb,sans-serif);color:rgba(255,255,255,.55);text-shadow:0 1px 2px #000}#hcCmp span.mid{font-size:11px;color:#dfe}#hcCmp span.big{font:800 14px var(--fh,sans-serif);color:#fff;top:1px}
#hcCmp .hc-mk em{position:absolute;top:16px;transform:translateX(-50%);font:800 9px var(--fh,sans-serif);font-style:normal;text-shadow:0 1px 2px #000}#hcCmp .hc-c{position:absolute;left:219px;top:0;width:2px!important;height:6px!important;background:#7dff9a;padding:0;margin:0;border:0}#hcCmp .hc-deg{display:none}
body.tachud #hcCmp{top:92px}body:not(.tachud) #hcCmp{top:10px}
#hcStk{position:fixed;pointer-events:none;z-index:5;font:700 9px var(--fb,sans-serif);letter-spacing:1px;color:#dfe;text-shadow:0 1px 2px #000}#hcStk b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hcStk i{display:block;height:3px;background:rgba(0,0,0,.5);margin-top:2px}#hcStk u{display:block;height:100%;background:#ffd24a;transition:width .3s}
#hcXp{position:fixed;left:50%;top:58%;pointer-events:none;z-index:7}#hcXp>div{position:absolute;left:0;transform:translateX(-50%);animation:hcXpA 1.3s ease-out forwards;white-space:nowrap;text-align:center;text-shadow:0 1px 3px #000}
#hcXp b{font:800 16px var(--fh,sans-serif);color:#ffd24a}#hcXp small{display:block;font:700 9px var(--fb,sans-serif);letter-spacing:2px;color:#fff}@keyframes hcXpA{0%{opacity:0;transform:translate(-50%,8px)}15%{opacity:1;transform:translate(-50%,0)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-18px)}}
#hcLast{position:fixed;left:50%;top:24%;transform:translateX(-50%);pointer-events:none;z-index:8;text-align:center;opacity:0}#hcLast.on{animation:hcLastA 3.2s ease-out forwards}
#hcLast b{display:block;font:800 40px var(--fh,sans-serif);letter-spacing:8px;color:#ff5a4a;text-shadow:0 2px 10px rgba(0,0,0,.8)}#hcLast small{font:700 14px var(--fb,sans-serif);letter-spacing:4px;color:#fff}
@keyframes hcLastA{0%{opacity:0;letter-spacing:20px}12%{opacity:1}80%{opacity:1}100%{opacity:0}}
body.hcUrgent #ttClock,body.hcUrgent #mhud .mclock{animation:hcPulse .85s infinite;color:#ff5a4a}@keyframes hcPulse{0%{transform:scale(1)}15%{transform:scale(1.18)}30%{transform:scale(1)}}
`; document.head.appendChild(s); })();
