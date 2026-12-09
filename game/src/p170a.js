/* ================================================================== 1.2.170 MENUS (items 31-40 of the 100)
   31 HOVER PITCH: the hover tick climbs in pitch as you go down a list (prcUi 'hover' gets the button's place in its list).
   32 BREADCRUMB: "MENU › LOADOUT › GUNSMITH" in the top-left of every menu screen (MNU.trail; the gunsmith modes come from L3).
   33 REMEMBER TABS: the settings tab, career tab, shop tab and locker tab are kept between launches (ashfall.tabs.v1).
   34 CHANGED SETTINGS: a dot on every setting you changed from the default and a ↺ to put just that one back.
   35 COUNTDOWN VOICE: 3, 2, 1 spoken (built-in voice) on the online lobby countdown and the match start hold (S.cdVoice).
   36 TIP PICTURES: loading-screen tips show the gun they talk about (or the map).
   37 CARD FLIP: click your player card to turn it over and see your career on the back.
   38 QUICK EQUIP: right-click a camo / sticker / charm in the locker's gun view to put it straight on that gun.
   39 SHOP: an OWNED filter (ALL / NOT OWNED / OWNED) and your collection % in the wallet.
   40 SMOOTH LISTS: smooth scrolling and a slim green scroll bar on every long list. */
if (S.cdVoice === undefined) S.cdVoice = true;
try { SCHEMA.AUDIO.push({ k: 'cdVoice', t: 'toggle', name: 'COUNTDOWN VOICE', hint: 'A voice counts 3, 2, 1 before matches start' }); } catch (e) {}
const MNU = { trail: ['menu'], last: '', hovIdx: 0, cd: -1, hold: -1 };
// ---------- 31 hover pitch
addEventListener('mouseover', e => { const b = e.target && e.target.closest && e.target.closest('button, .tab, .cod-tab, [data-act]'); if (!b || !b.parentElement) return; const sib = [...b.parentElement.children].filter(x => x.matches('button, .tab, .cod-tab, [data-act]')); MNU.hovIdx = Math.max(0, sib.indexOf(b)); }, true);
{ const _p = prcUi; prcUi = function (kind) { if (kind === 'hover' && S.uiSfx !== false && typeof tone === 'function') { try { PRC.lastUi = performance.now(); tone(2000 * Math.pow(1.045, Math.min(14, MNU.hovIdx)), 0.022, 0.03, 'sine'); } catch (e) {} return; } return _p.apply(this, arguments); }; p7Snd = function (k) { prcUi(k); }; }
// ---------- 32 breadcrumb
const MNU_NAMES = { menu: 'MENU', lobby: 'LOBBY', loadout: 'LOADOUT', settings: 'SETTINGS', locker: 'LOCKER', rewards: 'SHOP', career: 'CAREER', stats: 'CAREER', leaderboard: 'LEADERBOARD', bpass: 'BATTLE PASS', trophies: 'TROPHIES', streaks: 'SCORESTREAKS', replay: 'THEATRE', custom: 'CUSTOM', campaign: 'CAMPAIGN', plobby: 'ONLINE LOBBY', weekly: 'WEEKLY', growop: 'THE GROW OP', howto: 'HOW TO PLAY', credits: 'CREDITS', modes: 'MODES', playlist: 'PLAYLIST', classpick: 'CLASS' };
function mnuName(id) { if (MNU_NAMES[id]) return MNU_NAMES[id]; const el = $(id), h = el && el.querySelector('.cod-title b, h2'); return h ? h.textContent.trim().toUpperCase().slice(0, 22) : String(id).toUpperCase(); }
{ const _ss = showScreen; showScreen = function (id) { const r = _ss.apply(this, arguments); try { if (!id) {} else if (id === 'menu') MNU.trail = ['menu']; else { const i = MNU.trail.indexOf(id); if (i >= 0) MNU.trail.length = i + 1; else MNU.trail.push(id); if (MNU.trail.length > 6) MNU.trail.splice(1, MNU.trail.length - 6); } mnuCrumb(); } catch (e) {} return r; }; }
function mnuCrumb() {
  let el = $('mnuCrumb'); const show = curScreen && curScreen !== 'menu' && G.state !== 'playing' && G.state !== 'paused' && !!$(curScreen);
  if (!show) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'mnuCrumb'; document.body.appendChild(el); el.onclick = e => { const a = e.target.closest('[data-cr]'); if (!a) return; const id = a.dataset.cr; if (id === curScreen) return; try { if (id === 'menu') toMenu(); else showScreen(id); prcUi('back'); } catch (er) {} }; }
  const parts = MNU.trail.filter(id => id === 'menu' || $(id)).map(id => ({ id, n: mnuName(id) }));
  try { if (curScreen === 'loadout' && typeof L3 !== 'undefined' && L3.mode) parts.push({ id: 'loadout', n: { ws: 'WEAPON SELECT', gs: 'GUNSMITH', pk: 'PERKS & EQUIPMENT' }[L3.mode] || '' }); } catch (e) {}
  const h = parts.map((p, i) => `<span${i < parts.length - 1 ? ` data-cr="${p.id}"` : ' class="cur"'}>${p.n}</span>`).join('<i>›</i>');
  if (el._h !== h) { el._h = h; el.innerHTML = h; } el.style.display = '';
}
setInterval(() => { try { mnuCrumb(); } catch (e) {} }, 400);
// ---------- 33 remember tabs
const MNU_TABK = 'ashfall.tabs.v1';
try { const o = JSON.parse(localStorage.getItem(MNU_TABK) || 'null'); if (o) { if (o.set && SCHEMA[o.set]) curTab = o.set; if (o.stat && typeof statTab !== 'undefined') statTab = o.stat; if (o.shop && typeof SHOP !== 'undefined') SHOP.tab = o.shop; if (o.lk && typeof LK !== 'undefined') LK.tab = o.lk; } } catch (e) {}
setInterval(() => { try { const o = { set: curTab, stat: typeof statTab !== 'undefined' ? statTab : '', shop: typeof SHOP !== 'undefined' ? SHOP.tab : '', lk: typeof LK !== 'undefined' ? LK.tab : '' }, s = JSON.stringify(o); if (s !== MNU.last) { MNU.last = s; localStorage.setItem(MNU_TABK, s); } } catch (e) {} }, 1000);
// ---------- 34 changed settings
function mnuSetMarks() {
  const body = $('setBody'); if (!body || !SCHEMA[curTab]) return; const rows = [...body.children].filter(r => r.classList.contains('setrow')); let i = 0;
  for (const it of SCHEMA[curTab]) { if (it.t === 'head') continue; const row = rows[i++]; if (!row || !it.k || !(it.k in DEFAULTS)) continue;
    const diff = JSON.stringify(S[it.k]) !== JSON.stringify(DEFAULTS[it.k]); row.classList.toggle('mnu-ch', diff); let rb = row.querySelector('.mnu-rs');
    if (diff && !rb) { rb = document.createElement('button'); rb.className = 'mnu-rs'; rb.title = 'Put this one back to the default'; rb.textContent = '↺'; rb.onclick = ev => { ev.stopPropagation(); S[it.k] = DEFAULTS[it.k]; try { applySetting(it.k); } catch (e) {} saveSettings(); prcUi('back'); renderSettings(); }; { const nm = row.querySelector('.nm'); (nm.firstElementChild || nm).appendChild(rb); } }
    if (!diff && rb) rb.remove(); }
}
{ const _rs = renderSettings; renderSettings = function () { const r = _rs.apply(this, arguments); try { mnuSetMarks(); } catch (e) {} return r; }; }
addEventListener('click', e => { if (curScreen === 'settings' && e.target.closest && e.target.closest('#setBody')) setTimeout(() => { try { mnuSetMarks(); } catch (er) {} }, 30); }, true);
addEventListener('input', e => { if (curScreen === 'settings') setTimeout(() => { try { mnuSetMarks(); } catch (er) {} }, 30); }, true);
// ---------- 35 countdown voice
function mnuSay(t) { if (!S.cdVoice) return; try { if (!window.speechSynthesis) { tone(880, 0.1, 0.08, 'square'); return; } speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 1.05; u.pitch = 0.85; u.volume = clamp(((S.master !== undefined ? S.master : 80) / 100) * 0.8, 0, 1); try { const v = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (v.length) u.voice = v.find(x => /male|david|mark|guy|daniel/i.test(x.name)) || v[0]; } catch (e) {} speechSynthesis.speak(u); } catch (e) {} }
setInterval(() => { try {
  if (curScreen === 'plobby') { const b = document.querySelector('#plSet .pub-cd b:not(.spin)'), n = b ? parseInt(b.textContent, 10) : -1; if (n !== MNU.cd) { MNU.cd = n; if (n >= 1 && n <= 3) mnuSay(String(n)); } } else MNU.cd = -1;
  const h = G.holdT > 0 && G.state === 'playing' && M && !G.bench ? Math.ceil(G.holdT) : -1; if (h !== MNU.hold) { if (h >= 1 && h <= 3 && MNU.hold > h) mnuSay(String(h)); if (h === -1 && MNU.hold === 1) mnuSay('Go'); MNU.hold = h; }
} catch (e) {} }, 150);
// ---------- 36 tip pictures on the loading screen
function mnuTipPic() {
  const ls = $('loadscr'), tip = $('lsTip'); if (!ls || ls.classList.contains('hide') || !tip || tip.querySelector('.mnu-tp')) return;
  const txt = tip.textContent.toUpperCase(); let gun = null; for (const d of ARMORY) if (d.name && d.name.length > 3 && txt.includes(d.name.toUpperCase())) { gun = d; break; }
  if (!gun) try { gun = ARM[activeClass().p]; } catch (e) {}
  let src = ''; try { src = gun ? gunThumb(gun.id) : ''; } catch (e) {} if (!src) try { const ms = MAPSHOTS[curMap]; src = (Array.isArray(ms) ? ms[0] : ms) || ''; } catch (e) {}
  if (!src) return; const im = document.createElement('img'); im.className = 'mnu-tp'; im.src = src; im.alt = ''; tip.prepend(im);
}
setInterval(() => { try { mnuTipPic(); } catch (e) {} }, 500);
// ---------- 37 flip your player card
addEventListener('click', e => { const c = e.target.closest && e.target.closest('.pg-card'); if (!c || G.state === 'playing') return; e.stopPropagation(); mnuFlip(c); }, true);
function mnuFlip(c) {
  let ov = $('mnuCard'); if (ov) { ov.remove(); return; }
  const q = c.getBoundingClientRect(), st = careerOf(false), kd = (st.kills / Math.max(1, st.deaths)).toFixed(2), acc = st.shots ? Math.round(st.hits / st.shots * 100) : 0, hrs = (st.time / 3600).toFixed(1);
  ov = document.createElement('div'); ov.id = 'mnuCard'; ov.style.left = Math.max(8, Math.min(innerWidth - 328, q.right - 320)) + 'px'; ov.style.top = (q.bottom + 8) + 'px';
  const row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
  ov.innerHTML = `<div class="mnu-in"><div class="mnu-f">${c.outerHTML}<small>CLICK TO TURN OVER</small></div><div class="mnu-b"><h4>${(NET && NET.nick) || 'YOU'} · CAREER</h4>${row('MATCHES', st.matches.toLocaleString())}${row('WINS', st.wins.toLocaleString())}${row('KILLS', st.kills.toLocaleString())}${row('K/D', kd)}${row('HEADSHOTS', st.heads.toLocaleString())}${row('ACCURACY', acc + '%')}${row('BEST STREAK', st.bestStreak)}${row('LONGEST SHOT', Math.round(st.longest || 0) + ' M')}${row('TIME PLAYED', hrs + ' H')}</div></div>`;
  document.body.appendChild(ov); prcUi('select'); setTimeout(() => ov.classList.add('flip'), 30);
  ov.onclick = () => { ov.classList.toggle('flip'); prcUi('tab'); };
  setTimeout(() => { const close = ev => { if (!ov.contains(ev.target)) { ov.remove(); removeEventListener('pointerdown', close, true); } }; addEventListener('pointerdown', close, true); }, 0);
}
// ---------- 38 quick equip in the locker
addEventListener('contextmenu', e => { if (curScreen !== 'locker') return; const t = e.target.closest && e.target.closest('#lkGrid [data-lk]'); if (!t || !LK.gun) return; e.preventDefault();
  const id = t.dataset.lk; if (id && !PROG.owned[id] && !PROG.owned[id + '@' + LK.gun]) { prcUi('err'); return; } LK.sel = id || null; try { actions('lk-apply'); } catch (er) { reportError(er); } prcUi('buy'); try { toast2('EQUIPPED ON ' + ARM[LK.gun].name); } catch (er) {} }, true);
// ---------- 39 shop: owned filter + collection
if (typeof SHOP !== 'undefined' && SHOP.own === undefined) SHOP.own = '';
{ const _fb = shFilterBar; shFilterBar = function () { const h = _fb.apply(this, arguments); return h.replace(/<\/div>\s*$/, `<label class="sh-sel"><small>OWNED</small><select data-mnuown><option value=""${!SHOP.own ? ' selected' : ''}>ALL</option><option value="new"${SHOP.own === 'new' ? ' selected' : ''}>NOT OWNED</option><option value="own"${SHOP.own === 'own' ? ' selected' : ''}>OWNED</option></select></label></div>`); }; }
{ const _sr = shRender; shRender = function () { const r = _sr.apply(this, arguments); try { mnuShopPost(); } catch (e) {} return r; }; }
function mnuShopPost() {
  const scr = $('rewards'); if (!scr) return; const s = scr.querySelector('[data-mnuown]'); if (s) s.onchange = () => { SHOP.own = s.value; if (SHOP.tab === 'feat') SHOP.tab = 'all'; SHOP.n = 60; shRender(); };
  if (SHOP.own) for (const c of scr.querySelectorAll('#shMain .sh-c:not(.sh-bun)')) { const b = c.querySelector('[data-act^="rw-sh-sel-"]'); if (!b) continue; const id = b.dataset.act.slice(10), own = !!PROG.owned[id]; c.style.display = (SHOP.own === 'own') === own ? '' : 'none'; }
  const L = $('shLeft'); if (L && !L.querySelector('.mnu-col')) { let pct = 0; try { pct = Math.floor(ownedCount() / Math.max(1, publicCount()) * 1000) / 10; } catch (e) {} const d = document.createElement('div'); d.className = 'mnu-col'; d.innerHTML = `<small>COLLECTION</small><b>${pct}%</b><i><u style="width:${pct}%"></u></i>`; L.prepend(d); }
}
// ---------- 40 + styles
(() => { const s = document.createElement('style'); s.textContent = `
.screen *{scroll-behavior:smooth}
.screen ::-webkit-scrollbar,#l3 ::-webkit-scrollbar{width:7px;height:7px}.screen ::-webkit-scrollbar-track,#l3 ::-webkit-scrollbar-track{background:rgba(0,0,0,.25)}
.screen ::-webkit-scrollbar-thumb,#l3 ::-webkit-scrollbar-thumb{background:rgba(125,255,154,.35);border-radius:4px}.screen ::-webkit-scrollbar-thumb:hover,#l3 ::-webkit-scrollbar-thumb:hover{background:rgba(125,255,154,.65)}
.screen *{scrollbar-width:thin;scrollbar-color:rgba(125,255,154,.4) rgba(0,0,0,.25)}
#mnuCrumb{position:fixed;left:18px;top:3px;z-index:70;font:700 10px var(--fb,sans-serif);letter-spacing:2px;color:rgba(220,255,230,.55);pointer-events:auto;text-shadow:0 1px 2px #000}
#mnuCrumb span[data-cr]{cursor:pointer}#mnuCrumb span[data-cr]:hover{color:#7dff9a}#mnuCrumb span.cur{color:#fff}#mnuCrumb i{margin:0 7px;font-style:normal;color:#7dff9a}
.setrow.mnu-ch>.nm::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:#ffd24a;margin:0 7px 2px 0;vertical-align:middle;box-shadow:0 0 6px #ffd24a}
.mnu-rs{margin-left:8px;padding:0 6px;font-size:12px;line-height:16px;vertical-align:middle;background:transparent;border:1px solid rgba(255,210,74,.5);color:#ffd24a;border-radius:3px;cursor:pointer}.mnu-rs:hover{background:rgba(255,210,74,.15)}
.mnu-tp{height:46px;width:auto;max-width:120px;object-fit:contain;float:left;margin:0 10px 0 0;filter:drop-shadow(0 2px 4px #000)}
#mnuCard{position:fixed;z-index:400;width:320px;height:300px;perspective:900px;cursor:pointer}#mnuCard .mnu-in{position:relative;width:100%;height:100%;transition:transform .6s cubic-bezier(.3,1.3,.5,1);transform-style:preserve-3d}
#mnuCard.flip .mnu-in{transform:rotateY(180deg)}#mnuCard .mnu-f,#mnuCard .mnu-b{position:absolute;inset:0;backface-visibility:hidden;background:linear-gradient(160deg,#0e1a12,#060a08);border:1px solid rgba(125,255,154,.35);border-radius:6px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.7)}
#mnuCard .mnu-f{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px}#mnuCard .mnu-f small{font:600 10px var(--fb);letter-spacing:2px;color:#7dff9a}
#mnuCard .mnu-b{transform:rotateY(180deg)}#mnuCard h4{margin:0 0 8px;font:800 15px var(--fh);letter-spacing:3px;color:#7dff9a}#mnuCard .mnu-b div{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06);font:600 12px var(--fb);color:#cfe}#mnuCard .mnu-b b{color:#fff}
.pg-card{cursor:pointer}
.mnu-col{margin-bottom:10px;padding:10px 12px;background:rgba(0,0,0,.3);border-left:3px solid #7dff9a}.mnu-col small{display:block;font:600 10px var(--fb);letter-spacing:2px;color:#9ab}.mnu-col b{font:800 20px var(--fh);color:#fff}.mnu-col i{display:block;height:4px;background:rgba(255,255,255,.08);margin-top:4px}.mnu-col u{display:block;height:100%;background:#7dff9a}
`; document.head.appendChild(s); })();
