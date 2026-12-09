/* ================================================================== polish161: menus + sound polish (1.2.161)
   9  LOADING SCREEN in the green theme: slow zoom on the map picture, mode kicker, objective line, YOUR CLASS card, a
      segmented bar with a percentage and a status line, a TIP box (showLoadScreen wrapper; p7LsTick reads #lsBar).
   10 SETTINGS SEARCH: a box above the tabs; typing lists matching settings from every tab (renderSettings wrapper builds a
      temporary SCHEMA tab '__S' and removes it again). RESET TAB is hidden while searching.
   11 CONTROLLER PROMPTS: most hints already ask usingPad(); with a pad in use, the rest ([R]-style keys, PRESS ANY KEY,
      HOLD CLICK) in hint lines are swapped for the button bound to that key's action (p7KeyToPad via actName).
   12 SCREEN FADES: a showScreen wrapper fades the new screen in (opacity only, so fixed children are not moved).
   13 TOASTS: toast2 goes into one stack (#p7Toasts) under the top edge, dark panels with a green edge; achievement and
      invite toasts get the same look and stack under it.
   14 TOOLTIPS: hovering or focusing a perk, equipment, streak or class row shows a tooltip with what it does (data-tip
      filled after renderLoadout / openClassPick; one #p7Tip follows the pointer or sits beside the focused element).
   15 MENU SOUNDS: hover / focus tick, a lower BACK sound (goBack wrapper), an error buzz on refusals (toast2 text),
      a soft whoosh on screen changes; setting MENU SOUNDS (S.uiSfx). Music dips during the TV zoom.
   window.P7_GET for tests. */
const P7 = { q: '', lastHover: null, hoverT: 0, padOn: false, tipEl: null, scr: null };
if (S.uiSfx === undefined) S.uiSfx = true;
try { DEFAULTS.uiSfx = true; } catch (e) {}
try { SCHEMA.AUDIO.push({ t: 'toggle', k: 'uiSfx', name: 'MENU SOUNDS', hint: 'Hover, select and back sounds in the menus' }); } catch (e) {}

/* ---------- 15 menu sounds */
function p7Snd(kind) {
  if (!S.uiSfx || typeof tone !== 'function') return;
  try {
    if (kind === 'hover') tone(2400, 0.025, 0.035, 'sine');
    else if (kind === 'back') { tone(520, 0.07, 0.08, 'triangle'); tone(360, 0.09, 0.07, 'triangle', undefined, { delay: 0.05 }); }
    else if (kind === 'err') { tone(150, 0.16, 0.12, 'square'); tone(120, 0.18, 0.1, 'square', undefined, { delay: 0.09 }); }
    else if (kind === 'whoosh') burst(0.18, 1400, 0.05, 'bandpass');
  } catch (e) {}
}
function p7Hoverable(t) { return t && t.closest && t.closest('button, .btn, [data-act], .tab, .lo-opt, .lo-card, .cp-c, .sw, .seg button'); }
addEventListener('pointerover', e => {
  if (G.state === 'playing' && !curScreen) return;
  const b = p7Hoverable(e.target); if (!b || b === P7.lastHover || b.disabled) return;
  P7.lastHover = b; const now = performance.now(); if (now - P7.hoverT < 45) return; P7.hoverT = now; p7Snd('hover');
}, true);
addEventListener('focusin', e => { if (!curScreen) return; const b = p7Hoverable(e.target); if (!b || b === P7.lastHover) return; P7.lastHover = b; const now = performance.now(); if (now - P7.hoverT < 45) return; P7.hoverT = now; p7Snd('hover'); }, true);
const _p7Back = goBack;
goBack = function () { p7Snd('back'); return _p7Back.apply(this, arguments); };
const P7_ERR = /NOT ENOUGH|LOCKED|CAN'?T|CANNOT|NEED |ALREADY|FULL|NO ROOM|REFUSE|NOT AVAILABLE|UNAVAILABLE/i;

/* ---------- 13 toasts */
function p7Stack() { let s = $('p7Toasts'); if (!s) { s = document.createElement('div'); s.id = 'p7Toasts'; document.body.appendChild(s); } return s; }
toast2 = function (t) {
  try {
    const s = p7Stack(), el = document.createElement('div'); el.className = 'pg-toast p7t' + (P7_ERR.test(t) ? ' err' : ''); el.textContent = t;
    s.appendChild(el); while (s.children.length > 4) s.firstChild.remove();
    if (P7_ERR.test(t)) p7Snd('err');
    setTimeout(() => el.classList.add('out'), 2200); setTimeout(() => el.remove(), 2700);
  } catch (e) {}
};

/* ---------- 12 screen fades */
const _p7Show = showScreen;
showScreen = function (id) {
  const prev = typeof curScreen !== 'undefined' ? curScreen : null;
  const r = _p7Show.apply(this, arguments);
  try {
    if (id && id !== prev) { const el = $(id); if (el) { el.classList.remove('p7in'); void el.offsetWidth; el.classList.add('p7in'); }
      if (prev && id !== 'results') p7Snd('whoosh'); }
    p7Decorate(); p7TipHide();
  } catch (e) {}
  return r;
};

/* ---------- 9 loading screen */
const P7_STAT = ['LOADING THE MAP', 'PLACING PLAYERS', 'WARMING UP THE LIGHTS', 'PACKING THE BOWL', 'CHECKING THE ARMORY', 'READY'];
const _p7Ls = showLoadScreen;
showLoadScreen = function () {
  const r = _p7Ls.apply(this, arguments);
  try { p7LsBuild(); } catch (e) { reportError(e); }
  return r;
};
function p7LsBuild() {
  const el = $('loadscr'); if (!el) return; el.classList.add('p7ls');
  let x = $('p7Ls'); if (!x) { x = document.createElement('div'); x.id = 'p7Ls'; el.appendChild(x); }
  let goal = ''; try { goal = M && M.def ? modeGoalText() : ''; } catch (e) {}
  let cls = ''; try { if (M && M.def && !M.br && !M.hh && M.mode !== 'zomb' && M.mode !== 'camp' && M.mode !== 'gun') { const c = activeClass();
    cls = `<div class="p7c"><small>YOUR CLASS</small><b>${c.name}</b><span>${ARM[c.p] ? ARM[c.p].name : ''} · ${ARM[c.s] ? ARM[c.s].name : ''}</span><span>${EQUIP[c.e] ? EQUIP[c.e].name : ''}</span><span class="pk">${perksOf(c).map(k => PERKS[k].name).join(' · ')}</span></div>`; } } catch (e) {}
  x.innerHTML = (goal ? `<div class="p7g"><small>OBJECTIVE</small><span>${goal}</span></div>` : '') + cls +
    `<div class="p7b"><div class="p7bt"><span id="p7St">${P7_STAT[0]}</span><b id="p7Pc">0%</b></div><div class="p7seg">${'<i></i>'.repeat(20)}</div></div>`;
  const tip = $('lsTip'); if (tip && !tip.querySelector('em')) tip.insertAdjacentHTML('afterbegin', '<em>TIP</em>');
}
function p7LsTick() {
  const el = $('loadscr'); if (!el || el.classList.contains('hide') || !$('p7Ls')) return;
  const bar = $('lsBar'), k = bar ? clamp(parseFloat(bar.style.width || '0') / 100, 0, 1) : 0;
  const pc = $('p7Pc'); if (pc) pc.textContent = Math.round(k * 100) + '%';
  const st = $('p7St'); if (st) st.textContent = P7_STAT[Math.min(P7_STAT.length - 1, Math.floor(k * (P7_STAT.length - 1) + 0.0001))];
  const segs = el.querySelectorAll('.p7seg i'), n = Math.round(k * segs.length); segs.forEach((s, i) => s.classList.toggle('on', i < n));
}

/* ---------- 10 settings search */
const _p7Rs = renderSettings;
renderSettings = function () {
  p7SearchBox();
  const q = P7.q.trim().toUpperCase();
  const reset = document.querySelector('#settings [data-act="reset-settings"]'); if (reset) reset.style.display = q ? 'none' : '';
  if (!q) return _p7Rs.apply(this, arguments);
  const items = [];
  for (const tab of Object.keys(SCHEMA)) {
    if (tab === '__S') continue; let head = false;
    for (const it of SCHEMA[tab]) {
      if (it.t === 'head') continue;
      const hint = typeof it.hint === 'function' ? (() => { try { return it.hint(); } catch (e) { return ''; } })() : it.hint || '';
      if (!((it.name || '') + ' ' + hint + ' ' + (it.label || '')).toUpperCase().includes(q)) continue;
      if (!head) { items.push({ t: 'head', name: tab }); head = true; }
      items.push(it);
    }
  }
  if (!items.length) items.push({ t: 'head', name: 'NOTHING MATCHES "' + q + '"' });
  const keep = curTab; SCHEMA.__S = items; curTab = '__S';
  try { return _p7Rs.apply(this, arguments); } finally { curTab = keep; delete SCHEMA.__S; }
};
function p7SearchBox() {
  if ($('p7Find')) return; const tabs = $('tabs'); if (!tabs) return;
  const w = document.createElement('div'); w.className = 'p7find'; w.innerHTML = '<input id="p7Find" placeholder="SEARCH SETTINGS" spellcheck="false" autocomplete="off"><button class="btn" id="p7FindX" title="Clear">✕</button>';
  tabs.parentNode.insertBefore(w, tabs);
  const i = w.querySelector('input');
  i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { const had = !!i.value; i.value = ''; P7.q = ''; i.blur(); if (had) renderSettings(); else goBack(); } };
  i.onkeyup = e => e.stopPropagation();
  i.oninput = () => { P7.q = i.value; renderSettings(); document.querySelectorAll('#tabs .tab').forEach(t => t.classList.toggle('dim', !!P7.q)); };
  w.querySelector('button').onclick = () => { i.value = ''; P7.q = ''; renderSettings(); document.querySelectorAll('#tabs .tab').forEach(t => t.classList.remove('dim')); };
  // picking a tab clears the search
  tabs.addEventListener('click', () => { if (P7.q) { i.value = ''; P7.q = ''; document.querySelectorAll('#tabs .tab').forEach(t => t.classList.remove('dim')); renderSettings(); } }, true);
}

/* ---------- 14 tooltips */
function p7TipFor(el) {
  const d = el.dataset;
  if (d.loK && PERKS[d.loK]) return [PERKS[d.loK].name, PERKS[d.loK].desc, 'PERK ' + PERKS[d.loK].t];
  if (d.loE && EQUIP[d.loE]) return [EQUIP[d.loE].name, EQUIP[d.loE].desc, 'EQUIPMENT · ×' + EQUIP[d.loE].count];
  if (d.tip) { const p = d.tip.split('|'); return [p[0], p[1] || '', p[2] || '']; }
  return null;
}
function p7Decorate() {
  try {
    // class pick cards and class rows: list what the perks do
    for (const b of document.querySelectorAll('#cpList [data-cp]:not([data-tip])')) { const c = CLASSES[+b.dataset.cp]; if (!c) continue;
      b.dataset.tip = c.name + '|' + perksOf(c).map(k => PERKS[k].name + ': ' + PERKS[k].desc).join('\n') + '|' + (EQUIP[c.e] ? EQUIP[c.e].name + ': ' + EQUIP[c.e].desc : ''); }
    for (const b of document.querySelectorAll('#loadout [data-lo-r]:not([data-tip])')) { const c = activeClass(), r = b.dataset.loR;
      if (PERKS[c[r]]) b.dataset.tip = PERKS[c[r]].name + '|' + PERKS[c[r]].desc + '|PERK ' + PERKS[c[r]].t; else if (r === 'e' && EQUIP[c.e]) b.dataset.tip = EQUIP[c.e].name + '|' + EQUIP[c.e].desc + '|EQUIPMENT'; }
    if (typeof STREAKS !== 'undefined') for (const b of document.querySelectorAll('[data-stk]:not([data-tip])')) { const s = STREAKS[b.dataset.stk]; if (s && s.desc) b.dataset.tip = (s.name || '') + '|' + s.desc + '|' + (s.cost ? s.cost + ' PTS' : ''); }
  } catch (e) {}
}
function p7TipShow(el, x, y) {
  const t = p7TipFor(el); let tip = $('p7Tip');
  if (!t) { if (tip) tip.classList.remove('on'); return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'p7Tip'; document.body.appendChild(tip); }
  tip.innerHTML = `${t[2] ? `<small>${t[2]}</small>` : ''}<b>${t[0]}</b><span>${String(t[1]).replace(/</g, '&lt;').replace(/\n/g, '<br>')}</span>`;
  tip.classList.add('on'); P7.tipEl = el;
  const r = tip.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (x === undefined) { const b = el.getBoundingClientRect(); x = b.right + 10; y = b.top; if (x + r.width > W - 8) x = b.left - r.width - 10; }
  else { x += 16; y += 18; if (x + r.width > W - 8) x = x - r.width - 30; }
  tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, Math.min(H - r.height - 8, y)) + 'px';
}
function p7TipHide() { const tip = $('p7Tip'); if (tip) tip.classList.remove('on'); P7.tipEl = null; }
addEventListener('pointermove', e => {
  if (!curScreen) return; const el = e.target && e.target.closest && e.target.closest('[data-lo-k],[data-lo-e],[data-tip]');
  if (el) { p7Decorate(); p7TipShow(el, e.clientX, e.clientY); } else if (P7.tipEl) p7TipHide();
}, true);
addEventListener('focusin', e => { if (!curScreen) return; const el = e.target && e.target.closest && e.target.closest('[data-lo-k],[data-lo-e],[data-tip]'); p7Decorate(); if (el) p7TipShow(el); else p7TipHide(); }, true);
const _p7Lo = renderLoadout;
renderLoadout = function () { const r = _p7Lo.apply(this, arguments); p7Decorate(); return r; };

/* ---------- 11 controller prompts */
function p7KeyToPad(k) {
  const code = k.length === 1 ? 'Key' + k : { SPACE: 'Space', ENTER: 'Enter', ESC: 'Escape', ESCAPE: 'Escape', TAB: 'Tab' }[k];
  if (code === 'Escape') return 'B'; if (code === 'Enter') return 'A';
  try { for (const a of Object.keys(DEFAULT_BINDS)) if (bind(a) === code) { const n = actName(a); if (n && n !== keyName(code)) return n; } } catch (e) {}
  return null;
}
function p7PadText(s) {
  return s.replace(/\[(R|E|F|Q|G|SPACE|ENTER|ESC|ESCAPE|TAB)\]/g, (m, k) => { const n = p7KeyToPad(k); return n ? '(' + n + ')' : m; })
    .replace(/\bPRESS ANY KEY\b/g, 'PRESS ANY BUTTON').replace(/\bHOLD CLICK\b/g, 'HOLD (A)');
}
function p7PadPass() {
  if (!usingPad()) return;
  for (const el of document.querySelectorAll('.hint, .cod-foot, #lrFoot, #mtFoot, .l3-foot, .ls-tip, #prompt, .res-next, .hh-keys, .po-skip, .tz-skip')) {
    if (el.children.length > 8) continue;
    for (const n of el.childNodes) if (n.nodeType === 3 && /\[(R|E|F|Q|G|SPACE|ENTER|ESC|ESCAPE|TAB)\]|PRESS ANY KEY|HOLD CLICK/.test(n.nodeValue)) { const t = p7PadText(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
  }
}

/* ---------- music: dip during the TV zoom */
const _p7Mus = musWanted;
musWanted = function () { const v = _p7Mus.apply(this, arguments); try { if (typeof TZ !== 'undefined' && TZ.z) return v * 0.55; } catch (e) {} return v; };

let _p7T = 0;
const _p7Tick = tick;
tick = function (dt) { const r = _p7Tick.apply(this, arguments); try { p7LsTick(); if (P7.tipEl && (!curScreen || !P7.tipEl.isConnected || !P7.tipEl.offsetParent)) p7TipHide(); if ((_p7T += dt) > 0.5) { _p7T = 0; p7PadPass(); } } catch (e) {} return r; };
// the loading screen shows before the first tick of a match
setInterval(() => { try { p7LsTick(); } catch (e) {} }, 120);

(function p7Css() {
  const st = document.createElement('style'); st.id = 'p7Css';
  st.textContent = `
.screen.p7in{animation:p7in .24s ease-out}@keyframes p7in{from{opacity:0}to{opacity:1}}
/* loading screen */
#loadscr.p7ls #lsImg{animation:p7kb 14s ease-out forwards;transform-origin:60% 45%}@keyframes p7kb{from{transform:scale(1)}to{transform:scale(1.09)}}
#loadscr.p7ls::after{background:linear-gradient(0deg,rgba(4,8,5,.97) 0%,rgba(4,8,5,.55) 34%,rgba(4,8,5,.08) 62%),radial-gradient(ellipse at 50% 40%,transparent 50%,rgba(0,0,0,.55) 100%)!important}
#loadscr.p7ls .ls-info{padding:0 5vw 150px;max-width:62vw}
#loadscr.p7ls .ls-mode{color:#7dff9a;font-size:12px;letter-spacing:.45em;display:inline-block;padding:3px 10px;border-left:3px solid #7dff9a;background:rgba(125,255,154,.1)}
#loadscr.p7ls .ls-map{text-shadow:0 2px 18px rgba(0,0,0,.6)}#loadscr.p7ls .ls-place{color:rgba(220,240,226,.7)}
#loadscr.p7ls .ls-bar{display:none}
#loadscr.p7ls .ls-tip{position:fixed;left:5vw;bottom:96px;max-width:min(640px,60vw);margin:0;padding:8px 12px;background:rgba(8,16,10,.72);border-left:3px solid #7dff9a;color:rgba(230,242,234,.85);z-index:2}
#loadscr.p7ls .ls-tip em{font-style:normal;color:#7dff9a;letter-spacing:.3em;font-size:11px;margin-right:10px}
#p7Ls{position:absolute;inset:0;z-index:2;pointer-events:none;font-family:'Bahnschrift Condensed',Bahnschrift,'Arial Narrow',sans-serif}
#p7Ls .p7g{position:absolute;left:5vw;top:9vh;display:flex;flex-direction:column;gap:4px;max-width:520px;padding:10px 14px;background:rgba(8,16,10,.7);border-left:3px solid #7dff9a}
#p7Ls .p7g small,#p7Ls .p7c small{font-size:10px;letter-spacing:.35em;color:#7dff9a}#p7Ls .p7g span{font-size:15px;letter-spacing:.06em;color:#eef6f0}
#p7Ls .p7c{position:absolute;right:5vw;bottom:150px;display:flex;flex-direction:column;gap:3px;min-width:240px;padding:12px 16px;background:rgba(8,16,10,.78);border:1px solid rgba(125,255,154,.25);border-right:3px solid #7dff9a;text-align:right}
#p7Ls .p7c b{font-size:22px;letter-spacing:.12em;color:#fff}#p7Ls .p7c span{font-size:13px;color:rgba(230,242,234,.85)}#p7Ls .p7c .pk{font-size:11px;color:#9fdcae;letter-spacing:.08em}
#p7Ls .p7b{position:absolute;left:5vw;right:5vw;bottom:40px}
#p7Ls .p7bt{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}#p7Ls .p7bt span{font-size:12px;letter-spacing:.35em;color:rgba(230,242,234,.75)}#p7Ls .p7bt b{font-size:26px;color:#7dff9a;font-variant-numeric:tabular-nums}
#p7Ls .p7seg{display:grid;grid-template-columns:repeat(20,1fr);gap:4px}#p7Ls .p7seg i{height:6px;background:rgba(255,255,255,.12);transition:background .2s}#p7Ls .p7seg i.on{background:#7dff9a;box-shadow:0 0 8px rgba(125,255,154,.5)}
/* settings search */
.p7find{display:flex;gap:6px;margin:0 0 8px}.p7find input{flex:1;font:inherit;font-size:13px;letter-spacing:.2em;padding:8px 12px;color:#eef6f0;background:rgba(8,16,10,.7);border:1px solid rgba(125,255,154,.3);outline:0}
.p7find input:focus{border-color:#7dff9a;box-shadow:0 0 0 1px #7dff9a}.p7find .btn{padding:6px 12px;min-width:0}
#tabs .tab.dim{opacity:.35!important;background:transparent!important;color:inherit!important}
/* toasts */
#p7Toasts{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:260;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}
.pg-toast.p7t{position:static;transform:none;left:auto;top:auto;padding:9px 18px 9px 14px;background:linear-gradient(90deg,rgba(14,34,20,.95),rgba(8,14,10,.92));color:#eef6f0;border-left:3px solid #7dff9a;font-weight:700;font-size:12px;letter-spacing:.22em;box-shadow:0 6px 20px rgba(0,0,0,.4);animation:p7tin .25s ease-out}
.pg-toast.p7t.err{border-left-color:#ff5a4a;background:linear-gradient(90deg,rgba(44,14,12,.95),rgba(14,8,8,.92))}
.pg-toast.p7t.out{opacity:0;transform:translateY(-8px);transition:opacity .45s,transform .45s}
@keyframes p7tin{from{opacity:0;transform:translateY(-10px)}to{opacity:1}}
#achToast{background:linear-gradient(90deg,rgba(14,34,20,.96),rgba(8,14,10,.94))!important;border:0!important;border-left:3px solid #7dff9a!important;animation:p7tin .3s ease-out}
/* tooltips */
#p7Tip{position:fixed;z-index:400;max-width:300px;padding:9px 12px;background:rgba(6,12,8,.96);border:1px solid rgba(125,255,154,.35);border-left:3px solid #7dff9a;pointer-events:none;opacity:0;transition:opacity .12s;display:flex;flex-direction:column;gap:3px;font-family:'Bahnschrift Condensed',Bahnschrift,'Arial Narrow',sans-serif}
#p7Tip.on{opacity:1}#p7Tip small{font-size:9px;letter-spacing:.3em;color:#7dff9a}#p7Tip b{font-size:15px;letter-spacing:.12em;color:#fff}#p7Tip span{font-size:12px;line-height:1.4;color:rgba(225,238,229,.85)}
`;
  document.head.appendChild(st);
})();
window.P7_GET = () => P7;
