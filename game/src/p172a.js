/* ================================================================== 1.2.171 ONLINE + FRIENDS (items 1-7 of the owner's 50)
   1 FASTER REJOIN: REJOIN MATCH is back on the TV list while you have a dropped match, a popup at launch offers it, the rejoin
     skips the loading animation + fly-in and keeps the class you had.
   2 PLAY AGAIN: leaving an online match remembers that lobby for 2 minutes; PLAY AGAIN on the TV list takes you back in.
   3 FRIEND ONLINE toast with JOIN (friends are checked every 60 s on the main menu too).
   4 JOINING MID-MATCH card: score and time left when you join a match that is already going.
   5 MUTE from the scoreboard (voice + chat, same lists as the pause menu).
   6 CREW TAG colours: [TAG] gets a colour of its own (hashed from the tag).
   7 SPECTATE VIEWS (S&D, LAST TOKE, ONE IN THE CHAMBER...): V / pad Y = THIRD PERSON -> FIRST PERSON -> FREE CAMERA. */
const P72 = { pa: null, peeked: false, midShown: '', midT: 0, specFree: { x: 0, y: 8, z: 0, yaw: 0, pitch: -0.3 }, padY: false };
const P72_PA_KEY = 'ashfall.playagain', P72_PA_LIFE = 120;
(function () {
  const st = document.createElement('style');
  st.textContent = `
#p72Mid{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:70;background:rgba(8,16,11,.92);border-left:4px solid #7dff9a;padding:14px 22px;font-family:var(--fh,sans-serif);color:#e8ffe9;text-align:center;pointer-events:none;transition:opacity .4s}
#p72Mid small{display:block;font-size:12px!important;letter-spacing:3px;color:#7dff9a}#p72Mid b{display:block;font-size:34px!important;line-height:1.2;letter-spacing:2px}#p72Mid b span{font-size:34px!important;opacity:1}#p72Mid>span{font-size:13px!important;opacity:.8;letter-spacing:1px}
#p72Mid.o{opacity:0}
.p72m{display:inline-block;margin-left:6px;padding:0 5px;font:700 10px/16px var(--fb,sans-serif);border:1px solid #6a8;color:#9fc;cursor:pointer;border-radius:2px;pointer-events:auto}
.p72m.on{background:#a33;border-color:#e66;color:#fff}
.p72tag{font-weight:700}
#p72Spec{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:40;font:700 12px var(--fb,sans-serif);letter-spacing:2px;color:#cfe;background:rgba(0,0,0,.45);padding:4px 12px;pointer-events:none}
#p72Spec i{font-style:normal;color:#7dff9a}`;
  document.head.appendChild(st);
})();

/* ---------- 1 FASTER REJOIN */
{ const _rt = rjTick; rjTick = function (dt) { _rt(dt); try { if (M && M.online && NET.room && NET.room.slot) localStorage.setItem('ashfall.rj.cls', String(ACTIVE_CLASS)); } catch (e) {} }; }
function p72Fast(sec) {   // skip the loading animation and the fly-in for one match start
  const la = window.LA_OFF, fl = window.FLY_OFF; window.LA_OFF = true; window.FLY_OFF = true; P72.fast = true;
  setTimeout(() => { if (!la) delete window.LA_OFF; if (!fl) delete window.FLY_OFF; P72.fast = false; }, (sec || 15) * 1000);
}
{ const _go = rjGo; rjGo = function () {
  if (!rjSaved() || !NET.app) return _go();
  try { const c = +localStorage.getItem('ashfall.rj.cls'); if (c >= 0 && c < CLASSES.length) { ACTIVE_CLASS = c; saveClasses(); } } catch (e) {}
  p72Fast(15); return _go();
}; }
MD_ITEMS.splice(1, 0, ['#rjTile', 'REJOIN MATCH'], ['#paTile', 'PLAY AGAIN']);
function p72Popup(html, btns) {
  const t = document.createElement('div'); t.className = 'fr-toast p72t';
  t.innerHTML = html + '<div>' + btns.map((b, i) => `<button class="mini" data-p72="${i}">${b[0]}</button>`).join('') + '</div>';
  for (const b of t.querySelectorAll('[data-p72]')) b.onclick = () => { const f = btns[+b.dataset.p72][1]; t.remove(); if (f) f(); };
  document.body.appendChild(t); try { sfx.ui(); } catch (e) {} setTimeout(() => t.remove(), 20000); return t;
}
setTimeout(() => { try { if (NET.app && rjSaved() && G.state === 'menu') p72Popup('<b>YOU DROPPED OUT OF A MATCH</b><span>It is still going. Jump straight back in?</span>', [['REJOIN', () => { sfx.ui(); rjGo(); }], ['NO THANKS', null]]); } catch (e) {} }, 3500);

/* ---------- 2 PLAY AGAIN with the same lobby */
{ const _lg = leaveGame; leaveGame = function () {
  try { if (M && M.online && NET.room && NET.room.slot && !P72.paGoing) { const m = Object.keys(MODES).find(k => MODES[k] === M.def) || NET.mode; if (MODES[m] && MODES[m].online) localStorage.setItem(P72_PA_KEY, JSON.stringify({ s: NET.room.slot, m, at: Date.now() })); } } catch (e) {}
  return _lg.apply(this, arguments);
}; }
function p72PaSaved() { try { const o = JSON.parse(localStorage.getItem(P72_PA_KEY) || 'null'); if (o && typeof o.s === 'string' && MODES[o.m] && MODES[o.m].online && Date.now() - o.at < P72_PA_LIFE * 1000) return o; } catch (e) {} return null; }
function p72PaGo() {
  const o = p72PaSaved(); if (!o || !NET.app) return false;
  try { localStorage.removeItem(P72_PA_KEY); } catch (e) {}
  P72.paGoing = true; if (G.state !== 'menu') leaveGame(); P72.paGoing = false;
  showMsg('BACK TO YOUR LOBBY'); LOBBY.mode = o.m; NET.kind = 'slot'; NET.slot = o.s; NET.pubNext = !/-priv-c-/.test(o.s);
  startMatch(o.m); NET.kind = 'quick'; return true;
}
function p72PaTile() {
  const row = document.querySelector('#menu .cod-tiles'); if (!row) return;
  const o = NET.app && !(typeof rjSaved === 'function' && rjSaved()) ? p72PaSaved() : null; let t = $('paTile');
  if (!o) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement('button'); t.id = 'paTile'; t.className = 'cod-tile pa-tile'; t.dataset.act = 'play-again'; t.onclick = () => { sfx.ui(); p72PaGo(); }; row.appendChild(t); }
  const left = Math.max(0, Math.ceil(P72_PA_LIFE - (Date.now() - o.at) / 1000));
  t.innerHTML = `<small>SAME LOBBY · ${left}s</small><b>PLAY AGAIN</b><span>${MODES[o.m].name.replace(/^ONLINE /, '')}</span>`;
}
setInterval(() => { try { if (curScreen === 'menu' && G.state === 'menu') p72PaTile(); } catch (e) {} }, 1000);
// results: say the next match keeps this lobby
{ const _sr = showResults; showResults = function () {
  const r = _sr.apply(this, arguments);
  try { if (M && M.online) { let n = $('p72Keep'); const host = $('resNext'); if (host && !n) { n = document.createElement('div'); n.id = 'p72Keep'; n.style.cssText = 'font-size:11px;letter-spacing:2px;color:#7dff9a;margin-top:2px'; host.parentNode.insertBefore(n, host.nextSibling); } if (n) n.textContent = 'STAY FOR THE NEXT MATCH WITH THIS LOBBY · LEAVING KEEPS A PLAY AGAIN FOR 2 MINUTES'; } } catch (e) {}
  return r;
}; }

/* ---------- 3 FRIEND ONLINE toast */
{ const _pk = socPeekAll; socPeekAll = async function () {
  const was = new Map(FRIENDS.map(f => [f.c, !!f.on])), first = !P72.peeked;
  await _pk.apply(this, arguments);
  P72.peeked = true; if (first) return;
  for (const f of FRIENDS) if (f.on && was.get(f.c) === false) p72FriendToast(f);
}; }
function p72FriendToast(f) {
  if (G.state !== 'menu' && G.state !== 'over') return;
  p72Popup(`<b>${f.n} IS ONLINE</b><span>${f.d || 'just came online'}</span>`, [['JOIN', () => { try { partyJoin(f.c); sfx.streak(); } catch (e) {} }], ['OK', null]]);
}
setInterval(() => { try { if (NET.app && G.state === 'menu' && curScreen === 'menu' && FRIENDS.length) socPeekAll(); } catch (e) {} }, 60000);

/* ---------- 4 JOINING MID-MATCH */
function p72MidCheck() {
  if (!M || !M.online || !NET.teamSet || !M.def) return;
  const key = (NET.room && NET.room.slot || '') + ':' + (NET.ep | 0); if (P72.midShown === key) return; P72.midShown = key;
  const ts = M.teamScore || [0, 0], others = (M.entries || []).filter(en => !en.isPlayer), kills = others.reduce((a, en) => a + (en.kills | 0), 0);
  const left = M.cfg && M.cfg.time ? Math.max(0, M.cfg.time * 60 - M.t) : 0;
  if (!(ts[0] + ts[1] > 0 || kills > 0)) return;   // a fresh match: nothing to tell
  let el = $('p72Mid'); if (!el) { el = document.createElement('div'); el.id = 'p72Mid'; document.body.appendChild(el); }
  const mine = M.def.teams ? ts[M.myTeam] : 0, theirs = M.def.teams ? ts[1 - M.myTeam] : 0;
  el.innerHTML = `<small>JOINING A MATCH IN PROGRESS</small><b>${M.def.teams ? `<span style="color:${TEAM_COL[0]}">${mine}</span> - <span style="color:${TEAM_COL[1]}">${theirs}</span>` : kills + ' KILLS SO FAR'}</b><span>${left ? Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') + ' LEFT · ' : ''}${M.def.name}</span>`;
  el.classList.remove('o'); P72.midT = performance.now() + 4500;
}

/* ---------- 5 MUTE on the scoreboard */
{ const _rt6 = p6RowTags; p6RowTags = function (en) {
  let s = _rt6(en);
  try { if (M && M.online && en && !en.isPlayer && !p6IsBot(en) && en.name) { const m = CHAT.muted.has(en.name) || VOICE.muted.has(en.name); s += `<span class="p72m${m ? ' on' : ''}" data-p72mute="${encodeURIComponent(en.name)}" title="Mute voice and chat">${m ? 'MUTED' : 'MUTE'}</span>`; } } catch (e) {}
  return s;
}; }
function p72Mute(name, on) {
  for (const s of [VOICE.muted, CHAT.muted]) on ? s.add(name) : s.delete(name);
  try { voiceSave(); chatSave(); } catch (e) {}
}
document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('[data-p72mute]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  const n = decodeURIComponent(b.dataset.p72mute), on = !(CHAT.muted.has(n) || VOICE.muted.has(n)); p72Mute(n, on);
  for (const x of document.querySelectorAll('[data-p72mute]')) if (x.dataset.p72mute === b.dataset.p72mute) { x.classList.toggle('on', on); x.textContent = on ? 'MUTED' : 'MUTE'; }
  try { sfx.ui(); } catch (e) {}
}, true);

/* ---------- 6 CREW TAG colours */
function p72TagCol(tag) { let h = 0; for (const c of String(tag)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360},75%,62%)`; }
{ const _nh = nameHtml; nameHtml = function (en) {
  const s = _nh(en); if (!en || !en.tag || en.isPlayer) return s;
  const raw = '[' + en.tag + '] '; return s.replace(raw, `<span class="p72tag" style="color:${p72TagCol(en.tag)}">[${en.tag}]</span> `);
}; }

/* ---------- 7 SPECTATE VIEWS */
const P72_VIEWS = ['3p', '1p', 'free'], P72_VNAME = { '3p': 'THIRD PERSON', '1p': 'FIRST PERSON', free: 'FREE CAMERA' };
function p72SpecCycle() {
  const i = P72_VIEWS.indexOf(G.specView || '3p'); G.specView = P72_VIEWS[(i + 1) % 3];
  if (G.specView === 'free') { const f = P72.specFree; f.x = camera.position.x; f.y = camera.position.y; f.z = camera.position.z; const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); f.yaw = e.y; f.pitch = e.x; }
  try { sfx.ui(); } catch (e) {}
}
addEventListener('keydown', ev => { if (ev.code === 'KeyV' && typeof G !== 'undefined' && G.state === 'spectate' && !ev.repeat) { ev.preventDefault(); p72SpecCycle(); } });
addEventListener('mousemove', ev => { if (typeof G === 'undefined' || G.state !== 'spectate' || G.specView !== 'free') return; const f = P72.specFree, k = 0.0022 * (S.sens || 100) / 100; f.yaw -= (ev.movementX || 0) * k; f.pitch = clamp(f.pitch - (ev.movementY || 0) * k, -1.45, 1.45); });
{ const _us = updateSpectate; updateSpectate = function (dt) {
  // pad Y cycles the view (edge)
  try { const g = pad.gp; const y = !!(g && g.buttons[3] && g.buttons[3].pressed); if (y && !P72.padY) p72SpecCycle(); P72.padY = y; } catch (e) {}
  _us(dt);
  const v = G.specView || '3p';
  let tag = $('p72Spec'); if (!tag) { tag = document.createElement('div'); tag.id = 'p72Spec'; document.body.appendChild(tag); }
  tag.style.display = ''; tag.innerHTML = `VIEW <i>${P72_VNAME[v]}</i> · V / Y TO CHANGE`;
  if (v === 'free') {
    const f = P72.specFree, sp = (kb('sprint') ? 22 : 9) * dt, fw = (kb('fwd') ? 1 : 0) - (kb('back') ? 1 : 0), rt = (kb('right') ? 1 : 0) - (kb('left') ? 1 : 0);
    let lx = 0, ly = 0; try { lx = pad.lx || 0; ly = pad.ly || 0; } catch (e) {}
    const F = fw - ly, R = rt + lx, cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), cp = Math.cos(f.pitch);
    f.x += (-sy * cp * F + cy * R) * sp; f.z += (-cy * cp * F - sy * R) * sp; f.y = clamp(f.y + Math.sin(f.pitch) * F * sp + ((kb('jump') ? 1 : 0) - (kb('crouch') ? 1 : 0)) * sp, 0.5, 80);
    try { f.yaw -= (pad.mx || 0) * dt * 2.4; f.pitch = clamp(f.pitch - (pad.my || 0) * dt * 2, -1.45, 1.45); } catch (e) {}
    camera.position.set(f.x, f.y, f.z); camera.rotation.set(f.pitch, f.yaw, 0, 'YXZ');
    tag.innerHTML = `VIEW <i>FREE CAMERA</i> · MOVE + MOUSE · V / Y TO CHANGE`; return;
  }
  if (v === '1p') {
    const mine = M.br && M.squad > 1 ? enemies.filter(e => e.team === M.myTeam && e.entry && e.entry.alive !== false) : [];
    const mates = mine.length ? mine : M.br || M.oic ? enemies.filter(e => e.entry && e.entry.alive !== false) : NET.spec ? (enemies.filter(e => e.net === NET.specPeer).length ? enemies.filter(e => e.net === NET.specPeer) : enemies.filter(e => e.net)) : enemies.filter(e => e.team === M.myTeam);
    const m = mates.length ? mates[G.specIdx % mates.length] : null; if (!m) return;
    const g = m.group, fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y), crouch = (m.crouchK || 0) > 0.5;
    camera.position.set(g.position.x + fx * 0.25, g.position.y + (crouch ? 1.15 : 1.62), g.position.z + fz * 0.25);
    camera.lookAt(g.position.x + fx * 6, g.position.y + (crouch ? 1.1 : 1.5), g.position.z + fz * 6);
  }
}; }

/* ---------- per frame */
{ const _tk = tick; tick = function (dt) {
  _tk(dt);
  try { p72MidCheck(); } catch (e) {}
  if (P72.midT && performance.now() > P72.midT) { P72.midT = 0; const el = $('p72Mid'); if (el) el.classList.add('o'); }
  if (G.state !== 'spectate') { const t = $('p72Spec'); if (t && t.style.display !== 'none') t.style.display = 'none'; if (G.state === 'playing' || G.state === 'menu') G.specView = '3p'; }
}; }
window.P72_GET = () => P72; window.P72_PA = () => p72PaSaved(); window.P72_TAGCOL = p72TagCol;
