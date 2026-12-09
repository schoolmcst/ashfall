/* ================================================================== 1.2.175 MENUS (items 39-44 of the owner's 50)
   39 CONTROLLER PRESETS: SETTINGS > CONTROLLER > LAYOUT PRESET (S.padPreset) sets S.padBinds to DEFAULT / TACTICAL
      (crouch on R3, melee on B) / BUMPER JUMPER (jump on LB, armour plate on A) / STICK & MOVE (both). A drawn controller
      (#p77Pad) shows what every button does with the current binds.
   40 CROSSHAIR PREVIEW: on the GAMEPLAY tab a live picture (#p77Ch) of the crosshair, its colour, the hit marker and the
      red dot reticle (p176b) redraws whenever a setting changes.
   41 MY STUFF (p77Stuff): an overlay with what you have equipped, how much of each kind you own and your 12 newest
      unlocks. Lobby button + career screen button.
   42 COMPARE WITH A FRIEND: a COMPARE button on every friend row (socWire wrapper) opens your career next to theirs (the
      friend card's s = [kills, deaths, wins, matches, time, score], r = ranked SR).
   43 MUSIC PLAYER (p77Music): stations of STASH HOUSE RADIO with a moving visualiser, previous / play-pause / next and
      the music volume. SETTINGS > AUDIO action, or M on the menus and lobby.
   44 MENU COLOUR THEMES: S.menuTheme green / purple / orange / blue / pink / ice recolours the lobby-style menus by
      rewriting the menu style sheets' accent colours (P77_THEME). */
const P77 = { css: new Map(), musT: 0, musOn: false, musPaused: 0 };

/* ---------- 39 controller presets */
const P77_PADS = { def: null, tac: { crouch: 11, melee: 1 }, bj: { jump: 4, plate: 0 }, sm: { crouch: 11, melee: 1, jump: 4, plate: 0 } };
const P77_PADN = [['def', 'DEFAULT'], ['tac', 'TACTICAL'], ['bj', 'BUMPER JUMPER'], ['sm', 'STICK & MOVE']];
if (!S.padPreset) S.padPreset = 'def'; try { DEFAULTS.padPreset = 'def'; } catch (e) {}
try { const i = SCHEMA.CONTROLLER.findIndex(r => r.act === 'pad-binds'); SCHEMA.CONTROLLER.splice(i + 1, 0, { k: 'padPreset', t: 'seg', name: 'LAYOUT PRESET', hint: 'TACTICAL: crouch on R3, melee on B · BUMPER JUMPER: jump on LB, plates on A · STICK & MOVE: both', opts: P77_PADN }); } catch (e) {}
function p77PadApply() { const p = P77_PADS[S.padPreset]; S.padBinds = p ? Object.assign({}, PAD_DEFAULT, p) : null; try { saveSettings(); } catch (e) {} }
const P77_ACTN = { jump: 'JUMP', crouch: 'CROUCH', reload: 'RELOAD', swap: 'SWAP', grenade: 'GRENADE', melee: 'MELEE', sprint: 'SPRINT', streak: 'STREAK', inspect: 'INSPECT', board: 'SCORES', ping: 'PING', field: 'FIELD UP', plate: 'PLATE' };
function p77PadSvg() {
  const by = {}; for (const a in PAD_DEFAULT) { const b = pb(a); (by[b] = by[b] || []).push(P77_ACTN[a] || a.toUpperCase()); }
  by[6] = ['AIM']; by[7] = ['FIRE']; by[9] = ['MENU'];
  const pos = { 0: [372, 150], 1: [404, 120], 2: [340, 120], 3: [372, 90], 4: [130, 38], 5: [370, 38], 6: [130, 12], 7: [370, 12], 8: [215, 100], 9: [285, 100], 10: [170, 175], 11: [310, 215], 12: [128, 188], 13: [128, 248], 14: [98, 218], 15: [158, 218] };
  const lab = { 0: [560, 150], 1: [560, 120], 2: [560, 90], 3: [560, 60], 4: [-60, 38], 5: [560, 30], 6: [-60, 12], 7: [560, 4], 8: [-60, 100], 9: [560, 180], 10: [-60, 175], 11: [560, 215], 12: [-60, 196], 13: [-60, 248], 14: [-60, 222], 15: [560, 248] };
  let s = `<svg viewBox="-170 -10 840 290" width="100%" style="max-width:820px"><path d="M150 60 Q250 40 350 60 Q440 70 470 190 Q485 260 430 262 Q395 262 370 220 L130 220 Q105 262 70 262 Q15 260 30 190 Q60 70 150 60Z" fill="#141a16" stroke="#7dff9a" stroke-opacity=".5" stroke-width="2"/>`;
  s += '<circle cx="170" cy="175" r="26" fill="#0b0f0c" stroke="#5a6"/><circle cx="310" cy="215" r="26" fill="#0b0f0c" stroke="#5a6"/>';
  for (const k in pos) { const [x, y] = pos[k], [lx, ly] = lab[k], txt = (by[k] || []).join(' · ');
    s += `<circle cx="${x}" cy="${y}" r="${k == 6 || k == 7 || k == 4 || k == 5 ? 10 : 12}" fill="#203a26" stroke="#7dff9a"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="9" fill="#cfe" font-family="sans-serif">${PAD_NAMES[k].replace('D-PAD ', '')}</text>`;
    if (txt) s += `<line x1="${x}" y1="${y}" x2="${lx < 0 ? lx + 60 : lx - 10}" y2="${ly}" stroke="#7dff9a" stroke-opacity=".35"/><text x="${lx}" y="${ly + 4}" text-anchor="${lx < 0 ? 'end' : 'start'}" font-size="12" fill="#fff" font-family="sans-serif" font-weight="700" ${lx < 0 ? 'dx="58"' : ''}>${txt}</text>`; }
  return s + '</svg>';
}

/* ---------- 44 menu colour themes */
const P77_THEME = { green: null, purple: ['#c07dff', '192,125,255', '205,160,255'], orange: ['#ffae5a', '255,174,90', '255,200,140'], blue: ['#7dc8ff', '125,200,255', '160,215,255'], pink: ['#ff7dc8', '255,125,200', '255,165,215'], ice: ['#d8f0ff', '216,240,255', '230,245,255'] };
if (!S.menuTheme) S.menuTheme = 'green'; try { DEFAULTS.menuTheme = 'green'; } catch (e) {}
try { const i = SCHEMA.GAMEPLAY.findIndex(r => r.k === 'menuStyle'); SCHEMA.GAMEPLAY.splice(i + 1, 0, { k: 'menuTheme', t: 'seg', name: 'MENU COLOUR', hint: 'The accent colour of the menus and lobbies', opts: [['green', 'GREEN'], ['purple', 'PURPLE'], ['orange', 'ORANGE'], ['blue', 'BLUE'], ['pink', 'PINK'], ['ice', 'ICE']] }); } catch (e) {}
function p77ThemeApply() {
  const T = P77_THEME[S.menuTheme] || null;
  for (const st of document.querySelectorAll('style')) {
    if (st.id === 'p77css') continue;
    let src = P77.css.get(st); const cur = st.textContent;
    if (src === undefined) { if (!/body\.mthm|mdLob|\.panel\.res\.es|#p76Board|#p77/.test(cur) || !/7dff9a|125,\s*255,\s*154/i.test(cur)) continue; src = cur; P77.css.set(st, src); }
    const out = T ? src.replace(/#7dff9a/gi, T[0]).replace(/125,\s*255,\s*154/g, T[1]).replace(/140,\s*255,\s*180/g, T[2]) : src;
    if (out !== cur) st.textContent = out;
  }
  document.body.dataset.p77t = S.menuTheme;
}
{ const _ap = applySetting; applySetting = function (k) {
  const r = _ap.apply(this, arguments);
  try { if (k === 'padPreset') { p77PadApply(); p77PadBox(); } if (k === 'menuTheme') p77ThemeApply(); if (/^(crosshair|crosshairColor|reticle|hitSize|hitPack)$/.test(k)) p77ChDraw(); } catch (e) { reportError(e); }
  return r;
}; }
setTimeout(() => { try { if (S.menuTheme && S.menuTheme !== 'green') p77ThemeApply(); } catch (e) {} }, 1500);

/* ---------- 40 crosshair preview */
function p77ChDraw() {
  const c = $('p77ChCv'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5a7aa0'); bg.addColorStop(0.55, '#c8c0a8'); bg.addColorStop(0.56, '#6a6050'); bg.addColorStop(1, '#3a342c'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4a4038'; g.fillRect(W * 0.62, H * 0.18, W * 0.3, H * 0.38); g.fillStyle = '#2a2622'; g.fillRect(W * 0.7, H * 0.32, W * 0.07, H * 0.24);
  // a soldier silhouette
  g.fillStyle = '#1e2a20'; const sx = W * 0.32, sy = H * 0.56; g.beginPath(); g.arc(sx, sy - 70, 11, 0, 7); g.fill(); g.fillRect(sx - 14, sy - 58, 28, 40); g.fillRect(sx - 12, sy - 18, 10, 18); g.fillRect(sx + 2, sy - 18, 10, 18);
  const col = { white: '#ffffff', green: '#7dff7d', yellow: '#ffe45c', red: '#ff5252', cyan: '#5cf2ff' }[S.crosshairColor] || '#fff';
  const cx = W * 0.32, cy = H * 0.56 - 52; g.save(); g.shadowColor = '#000'; g.shadowBlur = 2; g.fillStyle = col;
  if (S.crosshair === 'dot') { g.beginPath(); g.arc(cx, cy, 2.5, 0, 7); g.fill(); }
  else if (S.crosshair !== 'none') { const gp = 6; g.fillRect(cx - 1, cy - gp - 8, 2, 8); g.fillRect(cx - 1, cy + gp, 2, 8); g.fillRect(cx - gp - 8, cy - 1, 8, 2); g.fillRect(cx + gp, cy - 1, 8, 2); }
  // the hit marker
  const hk = (S.hitSize || 100) / 100; g.strokeStyle = '#fff'; g.lineWidth = 2; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(cx + a * 5 * hk, cy + b * 5 * hk); g.lineTo(cx + a * 11 * hk, cy + b * 11 * hk); g.stroke(); }
  g.restore();
  // the red dot sight on the right
  const rx = W * 0.8, ry = H * 0.55, rr = H * 0.28; g.fillStyle = '#111'; g.beginPath(); g.arc(rx, ry, rr + 10, 0, 7); g.fill(); g.fillStyle = 'rgba(120,150,160,.35)'; g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.fill();
  try { const k = typeof p76RetKey === 'function' ? p76RetKey() : 'dot'; if (k === 'dot') { g.fillStyle = '#ff3a26'; g.shadowColor = '#ff3a26'; g.shadowBlur = 8; g.beginPath(); g.arc(rx, ry, 3, 0, 7); g.fill(); g.shadowBlur = 0; } else { const im = p76RetTex(k).map.image; g.drawImage(im, rx - rr * 0.6, ry - rr * 0.6, rr * 1.2, rr * 1.2); } } catch (e) {}
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H - 22, W, 22); g.fillStyle = '#cfe'; g.font = '600 11px sans-serif'; g.fillText(`CROSSHAIR ${String(S.crosshair || 'cross').toUpperCase()} · ${String(S.crosshairColor || 'white').toUpperCase()} · HIT MARKER · RED DOT ${(S.reticle || 'dot').toUpperCase()}`, 10, H - 7);
}
function p77ChBox() {
  if (typeof curTab === 'undefined' || curTab !== 'GAMEPLAY') return;
  const body = $('setBody'); if (!body) return; const rows = [...body.querySelectorAll('.setrow')], at = rows.find(r => /CROSSHAIR/.test(r.textContent)); if (!at) return;
  const d = document.createElement('div'); d.id = 'p77Ch'; d.innerHTML = '<canvas id="p77ChCv" width="520" height="150"></canvas>'; at.parentNode.insertBefore(d, at); p77ChDraw();
}
function p77PadBox() {
  if (typeof curTab === 'undefined' || curTab !== 'CONTROLLER') return; const body = $('setBody'); if (!body) return;
  let d = $('p77Pad'); if (!d) { d = document.createElement('div'); d.id = 'p77Pad'; body.insertBefore(d, body.firstChild); }
  d.innerHTML = `<small>YOUR CONTROLLER · ${(P77_PADN.find(x => x[0] === S.padPreset) || P77_PADN[0])[1]}</small>${p77PadSvg()}`;
}
{ const _rs = renderSettings; renderSettings = function () { const r = _rs.apply(this, arguments); try { p77ChBox(); p77PadBox(); } catch (e) { reportError(e); } return r; }; }

/* ---------- 41 MY STUFF */
const p77Esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, '');
function p77StuffHtml() {
  const kinds = {}; for (const id in COS) { const c = COS[id]; if (c.secret || c.kind === 'emblem') continue; const o = kinds[c.kind] = kinds[c.kind] || { n: 0, h: 0 }; o.n++; if (PROG.owned[id] || c.free) o.h++; }
  const eq = [['CAMO (ALL GUNS)', PROG.equip && PROG.equip.all], ['CHARM', PROG.chm && PROG.chm.all], ['STICKER', PROG.stk && PROG.stk.all], ['CALLING CARD', PROG.banner]];
  const rarCol = r => (RAR[r | 0] && RAR[r | 0].col) || '#ccc';
  const recent = Object.entries(PROG.owned).filter(([k, t]) => COS[k.split('@')[0]] && +t > 1e12).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const card = id => { const c = COS[id]; return c ? `<b style="color:${rarCol(c.r)}">${p77Esc(c.name)}</b>` : '<b>NONE</b>'; };
  const perGun = Object.keys((PROG.equip && PROG.equip.guns) || {}).length;
  return `<small>MY STUFF</small><b>EVERYTHING YOU HAVE</b>
  <div class="p77s"><div><h5>EQUIPPED</h5>${eq.map(([n, id]) => `<div class="r"><span>${n}</span>${card(id)}</div>`).join('')}<div class="r"><span>GUNS WITH THEIR OWN CAMO</span><b>${perGun}</b></div>
    <div class="r"><span>TITLE</span><b>${p77Esc(typeof prcTitle === 'function' ? prcTitle(lvlInfo(PROG.xp).l, PROG.pres | 0) : '')}</b></div><div class="r"><span>RIBBONS · 2X XP TOKENS</span><b>${PROG.ribTot | 0} · ${PROG.xpTok | 0}</b></div><div class="r"><span>DZ</span><b>${(PROG.dz | 0).toLocaleString()}</b></div>
    ${PROG.banner && COS[PROG.banner] ? `<img class="p77bn" src="${bannerUrl(PROG.banner)}">` : ''}</div>
  <div><h5>COLLECTION</h5>${Object.entries(kinds).sort((a, b) => b[1].n - a[1].n).map(([k, o]) => `<div class="r"><span>${k.toUpperCase()}S</span><b>${o.h.toLocaleString()} / ${o.n.toLocaleString()}</b><i style="--p:${Math.round(o.h / o.n * 100)}%"></i></div>`).join('')}</div>
  <div><h5>NEWEST UNLOCKS</h5>${recent.length ? recent.map(([k, t]) => { const [id, gun] = k.split('@'), c = COS[id]; return `<div class="r"><span>${new Date(+t).toLocaleDateString()}</span>${card(id)}${gun && ARM[gun] ? `<em>${ARM[gun].name}</em>` : ''}</div>`; }).join('') : '<div class="r"><span>nothing yet</span></div>'}</div></div>
  <div class="onb-acts"><button class="btn primary" data-onb="lk">OPEN THE LOCKER</button><button class="btn" data-onb="x">CLOSE</button></div>`;
}
function p77Stuff() { const o = onbCard(p77StuffHtml(), { lk: () => { try { openLocker(); } catch (e) { reportError(e); } } }, false); o.classList.add('p77ov'); o.id = 'p77Stuff'; return o; }

/* ---------- 42 compare with a friend */
function p77CompareHtml(f) {
  const me = careerOf(true), a = [me.kills, me.deaths, me.wins, me.matches, Math.round(me.time), me.score], b = (f && f.s) || [0, 0, 0, 0, 0, 0];
  const ra = typeof rankState === 'function' ? rankState().sr : 0, rb = +f.r || 0;
  const rows = [['KILLS', a[0], b[0]], ['DEATHS', a[1], b[1], 1], ['K/D', +(a[0] / Math.max(1, a[1])).toFixed(2), +(b[0] / Math.max(1, b[1])).toFixed(2)], ['WINS', a[2], b[2]], ['MATCHES', a[3], b[3]],
    ['WIN RATE %', Math.round(a[2] / Math.max(1, a[3]) * 100), Math.round(b[2] / Math.max(1, b[3]) * 100)], ['SCORE', a[5], b[5]], ['SCORE / MIN', a[4] > 60 ? Math.round(a[5] / (a[4] / 60)) : 0, b[4] > 60 ? Math.round(b[5] / (b[4] / 60)) : 0], ['TIME PLAYED (H)', +(a[4] / 3600).toFixed(1), +(b[4] / 3600).toFixed(1)], ['RANKED SR', ra, rb]];
  let w = [0, 0];
  const html = rows.map(([n, x, y, low]) => { const mx = Math.max(1e-9, Math.abs(x), Math.abs(y)), better = x === y ? 0 : (low ? x < y : x > y) ? 1 : 2; if (better) w[better - 1]++;
    return `<div class="c"><b class="${better === 1 ? 'up' : ''}">${x.toLocaleString()}</b><i class="l" style="--p:${Math.round(Math.abs(x) / mx * 100)}%"></i><span>${n}</span><i class="rr" style="--p:${Math.round(Math.abs(y) / mx * 100)}%"></i><b class="${better === 2 ? 'up' : ''}">${y.toLocaleString()}</b></div>`; }).join('');
  return `<small>COMPARE · ONLINE CAREER</small><b>YOU ${w[0]} – ${w[1]} ${p77Esc(f.n).toUpperCase()}</b><div class="p77c"><div class="c h"><b>${p77Esc(NET.nick || 'YOU')}</b><i></i><span></span><i></i><b>${p77Esc(f.n)}</b></div>${html}</div>
  <p style="opacity:.6;font-size:12px">${f.s ? 'From their friend card' + (f.on ? ' (online now)' : ' (last time they were online)') : 'They have not been online since you added them: their numbers show as 0.'}</p><div class="onb-acts"><button class="btn primary" data-onb="x">CLOSE</button></div>`;
}
function p77Compare(f) { if (!f) return null; const o = onbCard(p77CompareHtml(f), {}, false); o.classList.add('p77ov'); o.id = 'p77Cmp'; return o; }
{ const _sw = socWire; socWire = function () {
  const r = _sw.apply(this, arguments);
  try { for (const b of document.querySelectorAll('[data-fj]')) { const row = b.closest('.ros-p'); if (!row || row.querySelector('.p77cb')) continue; const i = +b.dataset.fj; const c = document.createElement('button'); c.className = 'mini p77cb'; c.textContent = 'COMPARE'; c.title = 'Your career next to theirs'; c.onclick = ev => { ev.stopPropagation(); try { sfx.ui(); } catch (e) {} p77Compare(FRIENDS[i]); }; b.insertAdjacentElement('beforebegin', c); } } catch (e) {}
  return r;
}; }

/* ---------- 43 music player */
try { SCHEMA.AUDIO.push({ t: 'action', name: 'MUSIC PLAYER', hint: 'The STASH HOUSE RADIO stations with a visualiser (M on the menus)', label: 'OPEN MUSIC PLAYER', act: 'p77-music' }); } catch (e) {}
{ const _ac = actions; actions = function (a) { if (a === 'p77-music') { p77Music(); return; } if (a === 'p77-stuff') { p77Stuff(); return; } return _ac.apply(this, arguments); }; }
function p77MusHtml() {
  const st = radioSt();
  return `<small>MUSIC PLAYER · STASH HOUSE RADIO</small><b>${st.n}</b><p style="margin:2px 0 8px;opacity:.7">${st.d} · ${st.bpm} BPM</p>
  <canvas id="p77Vis" width="560" height="120"></canvas>
  <div class="p77mc"><button class="btn" data-p77m="-1">◀ PREV</button><button class="btn primary" data-p77m="0">${P77.musPaused ? '▶ PLAY' : '❚❚ PAUSE'}</button><button class="btn" data-p77m="1">NEXT ▶</button>
    <label>VOLUME <input type="range" min="0" max="100" step="5" id="p77Vol" value="${P77.musPaused ? P77.musPaused : S.music}"></label><span id="p77Tm">0:00</span></div>
  <div class="p77st">${RADIO.map(r => `<button class="${r.id === st.id ? 'on' : ''}" data-p77r="${r.id}"><b>${r.n}</b><small>${r.d}</small></button>`).join('')}</div>
  <div class="onb-acts"><button class="btn" data-onb="x">CLOSE</button></div>`;
}
function p77MusWire(o) {
  const box = o.querySelector('.onb-box'); box.innerHTML = p77MusHtml();
  for (const b of box.querySelectorAll('[data-p77m]')) b.onclick = () => { const d = +b.dataset.p77m; try { sfx.ui(); } catch (e) {}
    if (d === 0) { if (P77.musPaused) { S.music = P77.musPaused; P77.musPaused = 0; } else { P77.musPaused = S.music || 60; S.music = 0; } applySetting('music'); }
    else { const i = RADIO.indexOf(radioSt()); radioSet(RADIO[(i + d + RADIO.length) % RADIO.length].id); P77.musT = 0; }
    p77MusWire(o); };
  for (const b of box.querySelectorAll('[data-p77r]')) b.onclick = () => { radioSet(b.dataset.p77r); P77.musT = 0; try { sfx.ui(); } catch (e) {} p77MusWire(o); };
  const v = box.querySelector('#p77Vol'); v.oninput = () => { if (P77.musPaused) P77.musPaused = +v.value; else { S.music = +v.value; applySetting('music'); } };
  for (const b of box.querySelectorAll('[data-onb]')) b.onclick = () => { o.remove(); P77.musOn = false; };
}
function p77Music() {
  if ($('p77Music')) return $('p77Music');
  const o = onbCard('', {}, false); o.classList.add('p77ov'); o.id = 'p77Music'; P77.musOn = true; P77.musT = 0; p77MusWire(o);
  const t0 = performance.now(); let last = t0;
  const loop = now => { if (!document.body.contains(o)) { P77.musOn = false; return; } const dt = (now - last) / 1000; last = now; P77.musT += dt; p77Vis(now / 1000); const tm = $('p77Tm'); if (tm) tm.textContent = `${Math.floor(P77.musT / 60)}:${String(Math.floor(P77.musT % 60)).padStart(2, '0')}`; requestAnimationFrame(loop); };
  requestAnimationFrame(loop); return o;
}
function p77Vis(t) {
  const c = $('p77Vis'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, st = radioSt(), beat = 60 / st.bpm, ph = (t % beat) / beat, step = typeof MUS !== 'undefined' ? MUS.step | 0 : 0;
  g.fillStyle = '#060a07'; g.fillRect(0, 0, W, H); const n = 40, bw = W / n;
  const accent = (P77_THEME[S.menuTheme] || ['#7dff9a'])[0];
  for (let i = 0; i < n; i++) { const f = i / n, pulse = Math.exp(-ph * 5) * (1 - f) * 0.8, wob = 0.5 + 0.5 * Math.sin(t * (3 + f * 9) + i * 1.7 + step * 0.4), v = P77.musPaused ? 0.03 : Math.min(1, 0.12 + pulse + wob * (0.25 + 0.35 * (1 - f)) * (0.6 + 0.4 * Math.sin(t * 0.7 + f * 4)));
    const h = v * (H - 10); g.fillStyle = accent; g.globalAlpha = 0.35 + v * 0.65; g.fillRect(i * bw + 1, H - h, bw - 3, h); }
  g.globalAlpha = 1;
}
addEventListener('keydown', e => { try { if (e.code !== 'KeyM' || e.repeat || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (typeof curScreen === 'undefined' || !/^(menu|lobby|settings|career|locker)$/.test(curScreen) || inMatch()) return; if ($('p77Music')) { $('p77Music').remove(); P77.musOn = false; } else p77Music(); } catch (er) {} });

/* ---------- lobby / career buttons for MY STUFF */
function p77LobbyBtn() {
  const lob = $('lobby'); if (!lob || lob.classList.contains('zl')) return; const card = $('lobPlayer'); if (!card || card.querySelector('.p77sb')) return;
  const b = document.createElement('button'); b.className = 'mini p77sb'; b.textContent = 'MY STUFF'; b.onclick = ev => { ev.stopPropagation(); try { sfx.ui(); } catch (e) {} p77Stuff(); }; card.appendChild(b);
}
{ const _rl = renderLobby; renderLobby = function () { const r = _rl.apply(this, arguments); try { p77LobbyBtn(); } catch (e) {} return r; }; }
{ const _rs = renderStats; renderStats = function () { const r = _rs.apply(this, arguments); try { const t = $('stTabs'); if (t && !t.querySelector('.p77sb')) { const b = document.createElement('button'); b.className = 'tab p77sb'; b.textContent = 'MY STUFF ▸'; b.onclick = () => { try { sfx.ui(); } catch (e) {} p77Stuff(); }; t.appendChild(b); } } catch (e) {} return r; }; }

(function p77Css() {
  const st = document.createElement('style'); st.id = 'p77css';
  st.textContent = `
#p77Ch{margin:6px 0 10px;border:1px solid rgba(255,255,255,.12)}#p77Ch canvas{display:block;width:100%;max-width:520px;height:auto}
#p77Pad{margin:4px 0 12px;padding:8px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.25)}#p77Pad small{display:block;font:700 11px var(--fh,system-ui);letter-spacing:.14em;color:#9fc;margin-bottom:4px}
.p77ov .onb-box{max-width:min(1100px,94vw);width:auto}
.p77s{display:grid;grid-template-columns:1.1fr 1fr 1.2fr;gap:18px;margin:10px 0;text-align:left}
.p77s h5{margin:0 0 6px;font:700 12px var(--fh,system-ui);letter-spacing:.14em;color:#9fc}
.p77s .r{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.07);font:600 12px var(--fb,system-ui);position:relative}
.p77s .r span{opacity:.65}.p77s .r em{grid-column:1/-1;font-style:normal;font-size:10px;opacity:.6}
.p77s .r i{grid-column:1/-1;height:3px;background:linear-gradient(90deg,#7dff9a var(--p),rgba(255,255,255,.08) var(--p))}
.p77bn{width:100%;margin-top:8px;border:1px solid rgba(255,255,255,.2)}
.p77c{margin:10px 0;min-width:min(640px,90vw)}.p77c .c{display:grid;grid-template-columns:90px 1fr 130px 1fr 90px;align-items:center;gap:8px;padding:4px 0;font:600 13px var(--fb,system-ui)}
.p77c .c span{text-align:center;font-size:11px;letter-spacing:.1em;opacity:.7}.p77c .c b{text-align:center}.p77c .c b.up{color:#7dff9a}
.p77c .c i{height:8px;background:rgba(255,255,255,.07)}.p77c .c i.l{background:linear-gradient(270deg,#7dff9a var(--p),rgba(255,255,255,.07) var(--p))}.p77c .c i.rr{background:linear-gradient(90deg,#ff9a5a var(--p),rgba(255,255,255,.07) var(--p))}
.p77c .c.h{border-bottom:1px solid rgba(255,255,255,.15)}
#p77Vis{display:block;width:100%;max-width:560px;margin:0 auto;border:1px solid rgba(255,255,255,.1)}
.p77mc{display:flex;gap:8px;align-items:center;justify-content:center;margin:10px 0;flex-wrap:wrap}.p77mc label{font:600 11px var(--fb,system-ui);display:flex;gap:6px;align-items:center}
.p77st{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:6px 0 10px}.p77st button{text-align:left;padding:7px 10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);color:#dde;cursor:pointer}
.p77st button.on{border-color:#7dff9a;background:rgba(125,255,154,.1)}.p77st button b{display:block;font-size:13px;color:#fff}.p77st button small{opacity:.6;font-size:10px}
#lobPlayer .p77sb{position:absolute;right:8px;bottom:8px;z-index:2}`;
  document.head.appendChild(st);
})();
