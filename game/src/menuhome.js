/* menuhome.js - 1.2.159: THE HOME SCREEN (owner: "make the menu diffrent take r6 as reference"). The main menu becomes a
   home screen in the style of a tactical shooter's front page (our own layout, names and art): a slim top bar with the
   logo, tabs (PLAY, SOLDIER, WEAPONS, LOCKER, SHOP, BATTLE PASS, CAREER, TROPHIES) and your wallet / level / settings /
   power on the right; on the left a big MULTIPLAYER card (map pictures cycle behind it) over four mode cards (CAMPAIGN,
   ZOMBIES, LAST TOKE, HOTBOX HORDE); your soldier stands in the middle of the last lobby's room (THE ARMORY first) with a
   name plate; news cards on the right (patch notes, featured, the shop); a hint bar along the bottom.
   - menuroom.js treats the menu like a lobby screen while MENU STYLE is HOME (mhOn), so the camera, the room and your
     soldier (lobbyroom.js) are the lobby's. Every card clicks the same hidden tile the TV did, so every wrapper still runs.
   - MENU STYLE: HOME (default) / BACK ROOM TV (the 1.2.142 TV list) / CLASSIC. Old saves on BACK ROOM move to HOME once.
   window.MH_GET for tests. */
const MH = { sig: '', shotT: 0, shotI: 0, padY: false, padLB: false, padRB: false, news: false, built: false };
const MH_TABS = [['play', 'PLAY'], ['soldier', 'SOLDIER'], ['loadout', 'WEAPONS'], ['locker', 'LOCKER'], ['rewards', 'SHOP'], ['bpass', 'BATTLE PASS'], ['stats', 'CAREER'], ['trophies', 'TROPHIES']];
const MH_MODES = [   // [tile selector, title, line, picture map, tint]
  ['.cp-tile', 'CAMPAIGN', 'THE STORY · SOLO OR CO-OP', 'dispensary', '74,160,255'],
  ['.z-tile', 'ZOMBIES', 'SURVIVE THE ROUNDS', 'blackwell', '255,70,70'],
  ['.br-tile', 'LAST TOKE', 'BATTLE ROYALE · 16 PLAYERS', 'ridgeline', '255,160,60'],
  ['.hh-tile', 'HOTBOX HORDE', 'GROW · BUILD · DEFEND', 'greenhouse', '125,255,154']];
function mhOn() { return typeof S !== 'undefined' && S.menuStyle === 'home'; }
if (S.menuStyle === 'room' && !S.fix159) { S.menuStyle = 'home'; S.fix159 = 1; try { saveSettings(); } catch (e) {} }
S.fix159 = 1;
try { const r = SCHEMA.GAMEPLAY.find(x => x.k === 'menuStyle'); if (r) { r.opts = [['home', 'HOME'], ['room', 'BACK ROOM TV'], ['classic', 'CLASSIC']]; r.hint = 'HOME: a home screen with your soldier in the back room. BACK ROOM TV: the menu on an old TV. CLASSIC: the old tiles over the map'; } } catch (e) {}

(function mhCss() {
  const st = document.createElement('style'); st.id = 'mhCss';
  st.textContent = `
#mhH{display:none}
body.mhOn #menu #mhH{display:block;position:absolute;inset:0;z-index:5;color:#eef4f0;font-family:'Bahnschrift Condensed',Bahnschrift,'Arial Narrow',sans-serif;pointer-events:none;
  background:linear-gradient(90deg,rgba(3,5,4,.9) 0%,rgba(3,5,4,.6) 26%,rgba(3,5,4,0) 40%,rgba(3,5,4,0) 70%,rgba(3,5,4,.55) 80%,rgba(3,5,4,.85) 100%),linear-gradient(180deg,rgba(0,0,0,.75) 0,rgba(0,0,0,0) 13%),linear-gradient(0deg,rgba(0,0,0,.8) 0,rgba(0,0,0,0) 14%)}
body.mhOn #menu #mhH *{pointer-events:auto}
body.mhOn #mdTv,body.mhOn #mdDesc,body.mhOn #mdNews{display:none!important}
#mhH button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;outline:none}
#mhTop{position:absolute;left:0;right:0;top:0;height:58px;display:flex;align-items:center;gap:22px;padding:0 2.4vw;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(4,7,5,.55);backdrop-filter:blur(3px)}
#mhLogo{font-size:24px;font-weight:700;letter-spacing:.2em;color:#fff;white-space:nowrap}
#mhLogo i{font-style:normal;font-size:10px;letter-spacing:.2em;color:#06140b;background:#7dff9a;padding:2px 5px;margin-left:8px;vertical-align:4px}
#mhNav{display:flex;height:100%;gap:2px;flex:1;min-width:0;overflow:hidden}
#mhNav button{height:100%;padding:0 14px;font-size:15px;letter-spacing:.14em;color:rgba(238,244,240,.62);position:relative;white-space:nowrap;transition:color .1s}
#mhNav button::after{content:'';position:absolute;left:14px;right:14px;bottom:-1px;height:3px;background:#7dff9a;transform:scaleX(0);transition:transform .12s}
#mhNav button:hover,#mhNav button:focus{color:#fff}
#mhNav button:hover::after,#mhNav button:focus::after{transform:scaleX(.5)}
#mhNav button.on{color:#fff}
#mhNav button.on::after{transform:scaleX(1)}
#mhNav .pad{display:none;align-self:center;font:700 10px/1 Bahnschrift,sans-serif;color:#0b1a10;background:#9fb3a5;border-radius:3px;padding:3px 5px;height:auto}
body.padnav #mhNav .pad{display:block}
#mhMe{display:flex;align-items:center;gap:14px;white-space:nowrap}
#mhMe .dz{font-size:16px;letter-spacing:.08em}
#mhMe .dz b{color:#7dff9a;font-weight:700;margin-right:5px}
#mhMe .lv{display:flex;align-items:center;gap:8px;font-size:14px;letter-spacing:.1em}
#mhMe .lv em{font-style:normal;display:inline-grid;place-items:center;width:30px;height:30px;border:2px solid #7dff9a;transform:rotate(45deg);font-size:13px;font-weight:700}
#mhMe .lv em span{transform:rotate(-45deg)}
#mhMe .ic{width:34px;height:34px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.16);font-size:17px;color:#cfdcd3}
#mhMe .ic:hover,#mhMe .ic:focus{background:#eef4f0;color:#07110b}
#mhMe .ic.q:hover,#mhMe .ic.q:focus{background:#ff5c5c;color:#fff}
#mhPlay{position:absolute;left:2.4vw;top:82px;width:min(36vw,600px)}
#mhPlay h3{margin:0 0 10px;font-size:13px;font-weight:600;letter-spacing:.34em;color:#7dff9a}
.mh-c{position:relative;display:block;width:100%;text-align:left;overflow:hidden;border:1px solid rgba(255,255,255,.14)!important;background:#0b100d center/cover no-repeat!important;transition:border-color .1s,transform .1s}
.mh-c .bg{position:absolute;inset:0;background:center/cover no-repeat;transition:transform .5s,opacity .6s;filter:saturate(.85) brightness(.8)}
.mh-c .sh{position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.35) 55%,rgba(0,0,0,.1) 100%)}
.mh-c .tx{position:absolute;left:16px;right:16px;bottom:12px}
.mh-c b{display:block;font-size:26px;letter-spacing:.08em;color:#fff;font-weight:700}
.mh-c small{display:block;font-size:12px;letter-spacing:.2em;color:rgba(238,244,240,.72);margin-top:3px}
.mh-c .bar{position:absolute;left:0;top:0;bottom:0;width:4px;background:rgb(var(--tc,125,255,154));opacity:.85}
.mh-c:hover,.mh-c:focus{border-color:#fff!important}
.mh-c:hover .bg,.mh-c:focus .bg{transform:scale(1.05)}
.mh-c:focus{box-shadow:0 0 0 2px #fff,0 0 28px rgba(125,255,154,.3)}
#mhHero{height:min(30vh,270px)}
#mhHero b{font-size:46px;letter-spacing:.06em;line-height:1}
#mhHero .go{position:absolute;right:16px;bottom:14px;background:#7dff9a;color:#06140b;font-weight:700;font-size:18px;letter-spacing:.16em;padding:10px 26px}
#mhHero:hover .go,#mhHero:focus .go{background:#fff}
#mhHero .tag{position:absolute;left:16px;top:14px;font-size:11px;letter-spacing:.24em;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.2);padding:4px 8px}
#mhHero .mapn{position:absolute;right:16px;top:14px;font-size:11px;letter-spacing:.24em;color:rgba(255,255,255,.75)}
#mhModes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
#mhModes .mh-c{height:min(15vh,132px)}
#mhModes .mh-c b{font-size:21px}
#mhModes .mh-c .tint{position:absolute;inset:0;background:linear-gradient(135deg,rgba(var(--tc),.28),rgba(var(--tc),0) 60%)}
#mhModes .mh-c.off{opacity:.45}
#mhSet{display:flex;gap:8px;margin-top:8px}
#mhH #mhSet button{flex:1;padding:11px 0;border:1px solid rgba(255,255,255,.14);background:rgba(6,10,8,.7);font-size:13px;letter-spacing:.2em;color:#cfdcd3}
#mhSet button:hover,#mhSet button:focus{background:#eef4f0;color:#07110b}
#mhSet button.q:hover,#mhSet button.q:focus{background:#ff5c5c;color:#fff}
#mhPlate{position:absolute;left:50%;bottom:62px;transform:translateX(-30%);text-align:center;white-space:nowrap}
#mhPlate b{display:block;font-size:26px;letter-spacing:.14em;color:#fff;text-shadow:0 2px 12px #000}
#mhPlate small{display:block;font-size:12px;letter-spacing:.3em;color:#7dff9a;margin-top:2px}
#mhPlate button{margin-top:8px;font-size:12px;letter-spacing:.22em;padding:7px 14px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.45);color:#e6efe9}
#mhPlate button:hover,#mhPlate button:focus{background:#eef4f0;color:#07110b}
#mhNews{position:absolute;right:2.4vw;top:82px;width:min(21vw,330px);display:flex;flex-direction:column;gap:8px}
#mhNews h3{margin:0 0 2px;font-size:13px;font-weight:600;letter-spacing:.34em;color:#7dff9a;text-align:right}
.mh-n{display:block;width:100%;text-align:left;border:1px solid rgba(255,255,255,.14)!important;background:rgba(6,10,8,.78)!important;padding:12px 14px;position:relative;overflow:hidden}
.mh-n em{font-style:normal;font-size:10px;letter-spacing:.26em;color:#7dff9a}
.mh-n b{display:block;font-size:17px;letter-spacing:.08em;color:#fff;margin:3px 0 4px}
.mh-n p{margin:0;font-size:12px;line-height:1.35;letter-spacing:.04em;color:rgba(230,240,233,.7);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.mh-n:hover,.mh-n:focus{border-color:#fff!important;background:rgba(14,22,17,.92)!important}
.mh-n .pic{height:84px;margin:-12px -14px 10px;background:center/cover no-repeat;filter:brightness(.75)}
body.padnav #mhH :focus,body.padnav #mhH .focus{outline:none!important;box-shadow:none}
body.padnav #mhH .mh-c:focus{box-shadow:0 0 0 2px #fff,0 0 28px rgba(125,255,154,.3)!important}
#mhFoot{position:absolute;left:0;right:0;bottom:0;height:42px;display:flex;align-items:center;gap:22px;padding:0 2.4vw;font-size:12px;letter-spacing:.18em;color:rgba(230,240,233,.72);border-top:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.45)}
#mhFoot span{display:flex;align-items:center;gap:7px}
#mhFoot kbd{font:700 11px/1 Bahnschrift,sans-serif;color:#0b1a10;background:#cfdcd3;border-radius:3px;padding:3px 6px;min-width:12px;text-align:center}
#mhFoot .ver{margin-left:auto;color:rgba(230,240,233,.45)}
#mhNewsOv{position:fixed;inset:0;z-index:120;display:none;background:rgba(0,0,0,.72);place-items:center}
#mhNewsOv.on{display:grid}
#mhNewsOv .bx{width:min(760px,92vw);max-height:80vh;overflow:auto;background:linear-gradient(180deg,rgba(7,13,10,.97),rgba(4,8,6,.97));border:1px solid rgba(140,255,180,.2);border-left:3px solid #7dff9a;padding:18px 22px;color:#e4efe7;font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif}
#mhNewsOv h2{margin:0 0 10px;letter-spacing:.14em}
#mhNewsOv .v{margin:12px 0 4px;color:#7dff9a;letter-spacing:.16em;font-weight:700}
#mhNewsOv li{margin:3px 0;font-size:14px;line-height:1.35}
#mhNewsOv .cl{float:right;padding:8px 14px;border:1px solid rgba(255,255,255,.25);background:none;color:#fff;letter-spacing:.2em;cursor:pointer}
@media (max-width:1100px){#mhNav button{padding:0 8px;font-size:13px}#mhNews{display:none}#mhPlay{width:52vw}}
`;
  document.head.appendChild(st);
})();

const mhQ = s => document.querySelector('#menu .cod-tiles ' + s) || document.querySelector('#menu ' + s);
const mhTile = s => { const t = mhQ(s); return t && !t.hidden && t.style.display !== 'none' ? t : null; };
const mhPic = id => (typeof MAPSHOTS !== 'undefined' && MAPSHOTS[id] && MAPSHOTS[id][0]) || '';
function mhShots() { try { return typeof lrShots === 'function' ? lrShots() : []; } catch (e) { return []; } }
function mhLevel() { try { return { lv: lvlOf(PROG.xp), pr: PROG.pres | 0 }; } catch (e) { return { lv: 1, pr: 0 }; } }
function mhNick() { return ((typeof NET !== 'undefined' && NET.nick) || 'YOU').toUpperCase(); }
function mhEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function mhBuild() {
  const menu = document.getElementById('menu'); if (!menu) return;
  let h = document.getElementById('mhH'); if (!h) { h = document.createElement('div'); h.id = 'mhH'; menu.appendChild(h); }
  MH.built = true;
  h.innerHTML = `<div id="mhTop"><div id="mhLogo">ASHFALL<i>BETA</i></div>
    <nav id="mhNav"><span class="pad">LB</span>${MH_TABS.map(([k, l]) => `<button data-mh="tab:${k}" class="${k === 'play' ? 'on' : ''}">${l}</button>`).join('')}<span class="pad">RB</span></nav>
    <div id="mhMe"><span class="dz"><b>DZ</b><span id="mhDz">0</span></span><span class="lv"><em><span id="mhLv">1</span></em><span id="mhNick">YOU</span></span>
    <button class="ic" data-mh="settings" title="SETTINGS">⚙</button><button class="ic q" data-mh="quit" id="mhQuit" title="QUIT">⏻</button></div></div>
  <div id="mhPlay"><h3>PLAY</h3>
    <button class="mh-c" id="mhHero" data-mh="tile:.cod-tile.primary"><div class="bg"></div><div class="sh"></div><span class="bar"></span><span class="tag">ONLINE · BOTS FILL EVERY TEAM</span><span class="mapn" id="mhMapN"></span>
      <div class="tx"><small>QUICK PLAY · 6V6 · FFA · OBJECTIVE</small><b>MULTIPLAYER</b></div><span class="go">PLAY</span></button>
    <div id="mhModes">${MH_MODES.map(([sel, t, l, pic, tc]) => `<button class="mh-c" data-mh="tile:${sel}" style="--tc:${tc}"><div class="bg" style="background-image:url(${mhPic(pic)})"></div><div class="tint"></div><div class="sh"></div><span class="bar"></span><div class="tx"><b>${t}</b><small>${l}</small></div></button>`).join('')}</div>
  </div>
  <div id="mhPlate"><b id="mhPn">YOU</b><small id="mhPs">LEVEL 1</small><button data-mh="soldier">EDIT SOLDIER</button></div>
  <div id="mhNews"><h3>NEWS</h3><div id="mhNewsL"></div></div>
  <div id="mhFoot"></div>`;
  h.addEventListener('click', mhClick);
  h.addEventListener('mouseover', e => { const b = e.target.closest && e.target.closest('button'); if (b && b !== MH.hov) { MH.hov = b; try { sfx.ui(); } catch (er) {} } });
  let ov = document.getElementById('mhNewsOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'mhNewsOv'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.cl')) mhNewsShow(false); }); }
  MH.sig = ''; mhFill();
}
function mhClick(e) {
  const b = e.target.closest && e.target.closest('[data-mh]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); mhDo(b.dataset.mh);
}
function mhDo(a) {
  try { sfx.ui(); } catch (e) {}
  if (a.startsWith('tile:')) { const t = mhTile(a.slice(5)); if (t) t.click(); return; }
  if (a.startsWith('tab:')) {
    const k = a.slice(4); if (k === 'play') return; if (k === 'soldier') return mhSoldier();
    const t = document.querySelector(`#menu .cod-nav .cod-tab[data-act="${k}"]`); if (t) t.click(); else try { actions(k); } catch (e) {} return;
  }
  if (a === 'soldier') return mhSoldier();
  if (a === 'settings') { const t = mhTile('.cod-tile[data-act="settings"]'); if (t) t.click(); else actions('settings'); return; }
  if (a === 'quit') { const t = mhTile('.cod-tile.exit'); if (t) t.click(); return; }
  if (a === 'news') return mhNewsShow(true);
  if (a === 'feat') { const t = document.getElementById('featTile'); if (t) t.click(); return; }
  if (a === 'shop') { const t = document.querySelector('#menu .cod-nav .cod-tab[data-act="rewards"]'); if (t) t.click(); return; }
  if (a === 'week') { const t = document.querySelector('#menu .cod-nav .cod-tab[data-act="weekly"]'); if (t) t.click(); return; }
}
function mhSoldier() { try { if (typeof splEdit === 'function') splEdit(!(typeof SPL !== 'undefined' && SPL.ed)); } catch (e) { reportError(e); } }
function mhNewsShow(on) {
  MH.news = on; const ov = document.getElementById('mhNewsOv'); if (!ov) return;
  if (on) { const L = typeof NEWS !== 'undefined' ? NEWS.slice(0, 8) : [];
    ov.innerHTML = `<div class="bx"><button class="cl">CLOSE</button><h2>PATCH NOTES</h2>${L.map(v => `<div class="v">${mhEsc(v.v)} BETA · ${mhEsc(v.d)}</div><ul>${(v.n || []).map(x => `<li>${mhEsc(x)}</li>`).join('')}</ul>`).join('')}</div>`;
    try { const c = ov.querySelector('.cl'); if (c && typeof inputMode === 'function' && document.body.classList.contains('padnav')) c.focus(); } catch (e) {} }
  ov.classList.toggle('on', !!on);
}
function mhNewsHtml() {
  const out = [];
  try { const v = NEWS[0]; out.push(`<button class="mh-n" data-mh="news"><em>PATCH NOTES · ${mhEsc(v.v)} BETA</em><b>WHAT'S NEW</b><p>${mhEsc((v.n || []).join(' · '))}</p></button>`); } catch (e) {}
  try { const f = document.getElementById('featTile'); if (f && f.style.display !== 'none' && !f.hidden) { const b = f.querySelector('b'), s = f.querySelector('span'); out.push(`<button class="mh-n" data-mh="feat"><div class="pic" style="background-image:url(${mhPic('smokeout')})"></div><em>FEATURED THIS WEEK · 2X XP</em><b>${mhEsc(b ? b.textContent : 'FEATURED')}</b><p>${mhEsc(s ? s.textContent : '')}</p></button>`); } } catch (e) {}
  try { const dz = PROG.dz | 0; out.push(`<button class="mh-n" data-mh="shop"><em>THE SHOP</em><b>NEW IN THE STASH</b><p>Stash packs, bulk cases, bundles and the deal of the day. You have ${dz.toLocaleString()} DZ.</p></button>`); } catch (e) {}
  out.push(`<button class="mh-n" data-mh="week"><em>THE PLUG</em><b>WEEKLY CHALLENGES</b><p>Fresh jobs every week for XP and DZ.</p></button>`);
  return out.join('');
}
function mhFoot() {
  const pad = document.body.classList.contains('padnav');
  return (pad ? `<span><kbd>A</kbd>SELECT</span><span><kbd>LB</kbd><kbd>RB</kbd>TABS</span><span><kbd>Y</kbd>SOLDIER</span><span><kbd>VIEW</kbd>NEWS</span>`
    : `<span><kbd>CLICK</kbd>SELECT</span><span><kbd>O</kbd>SOLDIER</span><span><kbd>N</kbd>NEWS</span>`) +
    `<span class="ver">ASHFALL ${typeof NEWS !== 'undefined' && NEWS[0] ? NEWS[0].v : ''} BETA</span>`;
}
function mhFill() {
  const { lv, pr } = mhLevel(), nick = mhNick(), dz = (typeof PROG !== 'undefined' ? PROG.dz | 0 : 0), pad = document.body.classList.contains('padnav');
  const quit = !!mhTile('.cod-tile.exit');
  const sig = [lv, pr, nick, dz, pad, quit, typeof NEWS !== 'undefined' && NEWS[0] && NEWS[0].v, (document.getElementById('featTile') || {}).textContent].join('|');
  if (sig === MH.sig) return; MH.sig = sig;
  const $s = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== String(v)) e.textContent = v; };
  $s('mhDz', dz.toLocaleString()); $s('mhLv', lv); $s('mhNick', nick); $s('mhPn', nick); $s('mhPs', (pr ? `PRESTIGE ${pr} · ` : '') + `LEVEL ${lv}`);
  const q = document.getElementById('mhQuit'); if (q) q.style.display = quit ? '' : 'none';
  const nl = document.getElementById('mhNewsL'); if (nl) nl.innerHTML = mhNewsHtml();
  const f = document.getElementById('mhFoot'); if (f) f.innerHTML = mhFoot();
  for (const [sel] of MH_MODES) { const c = document.querySelector(`#mhModes [data-mh="tile:${sel}"]`); if (c) c.classList.toggle('off', !mhTile(sel)); }
}
function mhHeroShot(dt) {
  MH.shotT -= dt; if (MH.shotT > 0) return; MH.shotT = 5;
  const L = mhShots(); if (!L.length) return; MH.shotI = (MH.shotI + 1) % L.length;
  const bg = document.querySelector('#mhHero .bg'), n = document.getElementById('mhMapN'); if (bg) bg.style.backgroundImage = `url(${L[MH.shotI][1]})`; if (n) n.textContent = L[MH.shotI][0];
}
function mhNavStep(d) {   // LB / RB move along the top tabs
  const bs = [...document.querySelectorAll('#mhNav button')]; const i = bs.indexOf(document.activeElement);
  const n = bs[i < 0 ? (d > 0 ? 1 : bs.length - 1) : (i + d + bs.length) % bs.length]; if (n) { n.focus(); try { sfx.ui(); } catch (e) {} }
}
function mhPad() {
  try { const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); if (!gp) return;
    const Y = !!(gp.buttons[3] && gp.buttons[3].pressed), LB = !!(gp.buttons[4] && gp.buttons[4].pressed), RB = !!(gp.buttons[5] && gp.buttons[5].pressed), V = !!(gp.buttons[8] && gp.buttons[8].pressed), B = !!(gp.buttons[1] && gp.buttons[1].pressed);
    if (Y && !MH.padY) mhSoldier(); if (LB && !MH.padLB) mhNavStep(-1); if (RB && !MH.padRB) mhNavStep(1); if (V && !MH.padV) mhNewsShow(!MH.news); if (B && !MH.padB && MH.news) mhNewsShow(false);
    MH.padY = Y; MH.padLB = LB; MH.padRB = RB; MH.padV = V; MH.padB = B;
    const a = document.activeElement; if (!(a && a.closest && (a.closest('#mhH') || a.closest('#mhNewsOv') || a.closest('#solEd')))) { const h = document.getElementById('mhHero'); if (h && document.body.classList.contains('padnav')) h.focus(); }
  } catch (e) {}
}
addEventListener('keydown', e => {
  if (!document.body.classList.contains('mhOn')) return; if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.code === 'KeyO') { mhSoldier(); e.preventDefault(); } else if (e.code === 'KeyN') { mhNewsShow(!MH.news); e.preventDefault(); } else if (e.code === 'Escape' && MH.news) { mhNewsShow(false); e.preventDefault(); e.stopPropagation(); }
}, true);
function mhTick(dt) {
  const on = mhOn() && typeof MD !== 'undefined' && MD.on && MD.built && !MD.failed && curScreen === 'menu';
  if (on !== document.body.classList.contains('mhOn')) { document.body.classList.toggle('mhOn', on); if (!on) mhNewsShow(false); }
  if (!on) return;
  if (!MH.built || !document.getElementById('mhH')) mhBuild();
  const now = performance.now(); if (!MH.fillT || now - MH.fillT > 700) { MH.fillT = now; mhFill(); }   // real time: slow machines still refresh
  mhHeroShot(dt); mhPad();
}
const _mhTick = tick;
tick = function (dt) { const r = _mhTick.apply(this, arguments); try { mhTick(dt); } catch (e) { reportError(e); } return r; };
window.MH_GET = () => ({ on: document.body.classList.contains('mhOn'), style: S.menuStyle, lob: typeof MD !== 'undefined' && MD.lob, set: typeof LS !== 'undefined' ? LS.cur : null, news: MH.news });
window.MH_DO = a => mhDo(a);
