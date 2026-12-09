/* ================================================================== 1.2.172 MENUS (items 39-44 of the owner's 50)
   39 CONTINUE on the TV: starts again the last offline match you played (same mode, map and settings).
   40 PIN MODES: a star on every PLAYLIST card; pinned modes go to the front.
   41 SETTINGS PROFILES: three slots at the top of SETTINGS (SAVE / LOAD), e.g. one for streaming, one for a slow laptop.
   42 SCREENSHOT KEY (F8, rebindable): saves a picture of the game without the HUD.
   43 PATCH NOTES ARCHIVE: click the PATCH NOTES TV (or the button in SETTINGS) for every patch, with a search box.
   44 WHAT CHANGED: after a new patch the PATCH NOTES TV glows with a NEW tag until you open the archive. */
const P74 = { shotReq: false, shots: 0 };
const P74_CONT = 'ashfall.continue', P74_PROF = 'ashfall.sprof.v1', P74_SEEN = 'ashfall.seenver';
if (DEFAULT_BINDS.shot === undefined) DEFAULT_BINDS.shot = 'F8';
try { const kbs = SCHEMA.KEYBINDS; if (kbs && !kbs.some(r => r.a === 'shot')) kbs.push({ a: 'shot', t: 'bind', name: 'SCREENSHOT (no HUD)' }); } catch (e) {}
(function () {
  const st = document.createElement('style');
  st.textContent = `.p74pin{position:absolute;top:6px;right:8px;font-size:18px;color:#556;cursor:pointer;z-index:2}.p74pin.on{color:#ffd04a}.pl-card{position:relative}.pl-card.p74p{border-color:#ffd04a!important}
#p74Prof{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 8px;font:700 11px var(--fb,sans-serif);letter-spacing:2px;color:#9fc}#p74Prof .sl{display:flex;gap:2px;padding:2px 6px;background:rgba(255,255,255,.05)}#p74Prof .sl b{color:#fff;margin-right:4px}
#p74Arc{position:fixed;inset:0;z-index:330;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center}
#p74Arc .in{width:min(860px,94vw);height:84vh;display:flex;flex-direction:column;background:#0b130e;border-left:4px solid #7dff9a;padding:16px 18px;color:#e8ffe9;font:600 13px var(--fb,sans-serif)}
#p74Arc h3{margin:0 0 8px;font:700 20px var(--fh,sans-serif);letter-spacing:3px}#p74Arc input{padding:8px;background:#000;color:#7dff9a;border:1px solid #2a4a32;font:600 14px var(--fb,sans-serif);margin-bottom:8px}
#p74Arc .ls{flex:1;overflow:auto}#p74Arc .v{margin:0 0 12px}#p74Arc .v b{color:#7dff9a;letter-spacing:2px}#p74Arc .v small{color:#89a;margin-left:8px}#p74Arc .v li{margin:3px 0 3px 18px;line-height:1.35}#p74Arc mark{background:#7dff9a;color:#000}
#mdNews.p74new{box-shadow:0 0 0 3px #7dff9a,0 0 28px 6px rgba(125,255,154,.55);animation:p74g 1.4s ease-in-out infinite}#mdNews{pointer-events:auto;cursor:pointer}
@keyframes p74g{50%{box-shadow:0 0 0 3px #7dff9a,0 0 10px 2px rgba(125,255,154,.25)}}
#p74NewTag{position:absolute;top:4px;right:6px;background:#7dff9a;color:#000;font:800 11px var(--fb,sans-serif);padding:2px 6px;letter-spacing:2px;z-index:3}
#p74Flash{position:fixed;inset:0;z-index:400;background:#fff;opacity:.0;pointer-events:none;transition:opacity .25s}`;
  document.head.appendChild(st);
})();

/* ---------- 39 CONTINUE */
const P74_NOCONT = ['range', 'camp', 'edit', 'surv'];
{ const _sm = startMatch; startMatch = function (mode, custom) {
  try { const d = MODES[mode]; if (d && !d.online && !P74_NOCONT.includes(mode) && !(custom && (custom.house || custom.hcClient || custom.tour))) localStorage.setItem(P74_CONT, JSON.stringify({ m: mode, c: custom || null, map: (custom && custom.map) || null, at: Date.now() })); } catch (e) {}
  return _sm.apply(this, arguments);
}; }
function p74Cont() { try { const o = JSON.parse(localStorage.getItem(P74_CONT) || 'null'); if (o && MODES[o.m] && !MODES[o.m].online) return o; } catch (e) {} return null; }
function p74ContGo() {
  const o = p74Cont(); if (!o) return false;
  try { initAudio(); clearMenuSoldiers(); } catch (e) {} if (G.state !== 'menu') leaveGame();
  const c = o.c ? JSON.parse(JSON.stringify(o.c)) : undefined; if (o.m !== 'zomb' && !(c && c.map) && LOBBY) LOBBY.mode = o.m;
  startMatch(o.m, c); return true;
}
function p74ContTile() {
  const row = document.querySelector('#menu .cod-tiles'); if (!row) return; const o = p74Cont(); let t = $('ctTile');
  if (!o) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement('button'); t.id = 'ctTile'; t.className = 'cod-tile ct-tile'; t.onclick = () => { sfx.ui(); p74ContGo(); }; row.appendChild(t); }
  const mp = (o.c && o.c.map) || ''; const html = `<small>PICK UP WHERE YOU LEFT OFF</small><b>CONTINUE</b><span>${MODES[o.m].name}${mp && MAPS[mp] ? ' · ' + MAPS[mp].name : ''}</span>`;
  if (t._h !== html) { t._h = html; t.innerHTML = html; }
}
MD_ITEMS.unshift(['#ctTile', 'CONTINUE']);
setInterval(() => { try { if (curScreen === 'menu' && G.state === 'menu') p74ContTile(); } catch (e) {} }, 1000);

/* ---------- 40 pinned modes */
function p74Pins() { return Array.isArray(S.pinModes) ? S.pinModes : (S.pinModes = []); }
{ const _rp = renderPlaylist; renderPlaylist = function () {
  _rp.apply(this, arguments);
  try {
    const g = $('plGrid'); if (!g) return; const pins = p74Pins();
    for (const b of g.querySelectorAll('[data-pl]')) {
      const k = b.dataset.pl, on = pins.includes(k); b.classList.toggle('p74p', on);
      let s = b.querySelector('.p74pin'); if (!s) { s = document.createElement('span'); s.className = 'p74pin'; s.title = 'Pin this mode'; b.appendChild(s);
        s.onclick = ev => { ev.stopPropagation(); ev.preventDefault(); const P = p74Pins(), i = P.indexOf(k); if (i >= 0) P.splice(i, 1); else P.push(k); saveSettings(); sfx.ui(); renderPlaylist(); }; }
      s.classList.toggle('on', on); s.textContent = on ? '★' : '☆';
    }
    const cards = [...g.children], key = b => { const i = pins.indexOf(b.dataset.pl); return i >= 0 ? i : 1000 + cards.indexOf(b); };
    cards.sort((a, b) => key(a) - key(b)).forEach(c => g.appendChild(c));
  } catch (e) {}
}; }

/* ---------- 41 settings profiles */
function p74Profiles() { try { return JSON.parse(localStorage.getItem(P74_PROF) || '{}') || {}; } catch (e) { return {}; } }
function p74ProfSave(i) { const P = p74Profiles(); const copy = JSON.parse(JSON.stringify(S)); delete copy.pinModes; P[i] = { s: copy, at: Date.now() }; try { localStorage.setItem(P74_PROF, JSON.stringify(P)); } catch (e) {} try { toast2('SETTINGS SAVED TO PROFILE ' + i); } catch (e) {} }
function p74ProfLoad(i) {
  const o = p74Profiles()[i]; if (!o || !o.s) { try { toast2('PROFILE ' + i + ' IS EMPTY'); } catch (e) {} return false; }
  const pins = S.pinModes; Object.assign(S, o.s); S.pinModes = pins; saveSettings();
  try { applyVideoSettings(); } catch (e) {} try { applyAudioSettings(); } catch (e) {} try { updateDiffUI(); } catch (e) {}
  try { toast2('PROFILE ' + i + ' LOADED'); } catch (e) {} return true;
}
{ const _rs = renderSettings; renderSettings = function () {
  const r = _rs.apply(this, arguments);
  try {
    const panel = document.querySelector('#settings .panel'), tabs = $('tabs'); if (!panel || !tabs) return r;
    let b = $('p74Prof'); if (!b) { b = document.createElement('div'); b.id = 'p74Prof'; panel.insertBefore(b, tabs); }
    const P = p74Profiles();
    b.innerHTML = 'PROFILES' + [1, 2, 3].map(i => `<span class="sl"><b>${i}</b><button class="mini" data-p74s="${i}">SAVE</button><button class="mini" data-p74l="${i}" ${P[i] ? '' : 'disabled'}>LOAD</button></span>`).join('') + '<button class="mini" data-p74arc="1">ALL PATCH NOTES</button>';
    for (const x of b.querySelectorAll('[data-p74s]')) x.onclick = () => { p74ProfSave(+x.dataset.p74s); renderSettings(); };
    for (const x of b.querySelectorAll('[data-p74l]')) x.onclick = () => { if (p74ProfLoad(+x.dataset.p74l)) renderSettings(); };
    b.querySelector('[data-p74arc]').onclick = () => p74ArcOpen();
  } catch (e) {}
  return r;
}; }

/* ---------- 42 screenshot */
addEventListener('keydown', ev => { if (ev.code === bind('shot') && !ev.repeat && !(ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName))) { ev.preventDefault(); P74.shotReq = true; } }, true);
{ const _rf = renderFrame; renderFrame = function () {
  const r = _rf.apply(this, arguments);
  if (P74.shotReq) { P74.shotReq = false; try { p74Save(renderer.domElement.toDataURL('image/png')); } catch (e) {} }
  return r;
}; }
function p74Save(url) {
  P74.shots++; P74.last = url.length;
  const a = document.createElement('a'), d = new Date(); a.href = url; a.download = `ashfall_${d.toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
  if (!window.P74_NODL) { document.body.appendChild(a); a.click(); a.remove(); }
  let f = $('p74Flash'); if (!f) { f = document.createElement('div'); f.id = 'p74Flash'; document.body.appendChild(f); } f.style.opacity = 0.6; setTimeout(() => { f.style.opacity = 0; }, 80);
  try { tone(1800, 0.05, 0.05, 'square'); burst(0.08, 4000, 0.1, 'highpass'); toast2('PICTURE SAVED TO YOUR DOWNLOADS'); } catch (e) {}
}

/* ---------- 43 archive + 44 what changed */
function p74Esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); }
function p74ArcRender(q) {
  const box = document.querySelector('#p74Arc .ls'); if (!box) return; q = (q || '').trim().toLowerCase();
  const rx = q ? new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi') : null; let n = 0;
  box.innerHTML = NEWS.map(v => { const lines = v.n.filter(l => !q || l.toLowerCase().includes(q) || v.v.includes(q)); if (!lines.length) return ''; n += lines.length;
    return `<div class="v"><b>${v.v}</b><small>${v.d}</small><ul>${lines.map(l => `<li>${rx ? p74Esc(l).replace(rx, '<mark>$1</mark>') : p74Esc(l)}</li>`).join('')}</ul></div>`; }).join('') || '<div>NOTHING FOUND</div>';
  const c = document.querySelector('#p74Arc .cnt'); if (c) c.textContent = q ? `${n} LINES FOUND` : `${NEWS.length} PATCHES`;
}
function p74ArcOpen() {
  let o = $('p74Arc'); if (o) o.remove(); o = document.createElement('div'); o.id = 'p74Arc';
  o.innerHTML = '<div class="in"><h3>PATCH NOTES <small class="cnt" style="font-size:12px;color:#89a;letter-spacing:2px"></small></h3><input placeholder="search: zombies, sniper, LAST TOKE..." id="p74ArcQ"><div class="ls"></div><button class="btn primary" data-x="1" style="margin-top:8px">CLOSE</button></div>';
  document.body.appendChild(o); p74ArcRender('');
  const inp = $('p74ArcQ'); inp.oninput = () => p74ArcRender(inp.value); setTimeout(() => inp.focus(), 50);
  o.querySelector('[data-x]').onclick = () => o.remove(); o.onclick = ev => { if (ev.target === o) o.remove(); };
  o.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); o.remove(); } });
  try { localStorage.setItem(P74_SEEN, NEWS[0].v); } catch (e) {} p74Glow(); try { sfx.ui(); } catch (e) {}
}
function p74Glow() {
  const el = $('mdNews'); if (!el) return; let seen = ''; try { seen = localStorage.getItem(P74_SEEN) || ''; } catch (e) {}
  const isNew = !!(NEWS[0] && seen !== NEWS[0].v); el.classList.toggle('p74new', isNew);
  let t = $('p74NewTag'); if (isNew && !t) { t = document.createElement('div'); t.id = 'p74NewTag'; el.appendChild(t); } if (!isNew && t) t.remove(); if (t) t.textContent = 'NEW · ' + NEWS[0].v + ' · CLICK';
  if (!el._p74) { el._p74 = 1; el.addEventListener('click', () => p74ArcOpen()); }
}
setInterval(() => { try { if (curScreen === 'menu') p74Glow(); } catch (e) {} }, 1500);
window.P74_GET = () => P74;
