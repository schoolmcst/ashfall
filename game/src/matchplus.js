/* ================================================================== MATCH PLUS (1.2.156)
   9. FLY-INS: zombies get their own map fly-over (red, slow, a heartbeat; "THEY KNOW YOU'RE HERE"); LAST TOKE squads see
      their squad named (THE CREW card) before THE BONG HIT.
  10. MATCH RECAP on the results: best moment (the auto-clip's multi-kill, else the best streak), longest shot, accuracy,
      headshots, and WATCH IT, which opens the clip in the replay theatre.
  12. CONTROLLER + SETTINGS: B closes the soldier editor (it counts as a modal for the pad now), any pad button skips a
      fly-in, VIEW in the gunsmith opens BUILDS and in weapon select PINs the gun. Settings MAP FLY-IN (S.flyIn) and
      ROOM LIFE (S.roomLife) under GAMEPLAY.
   ================================================================== */
const MP2 = { best: null, bestAt: 0, padPrev: [], crewT: 0 };
if (S.flyIn === undefined) S.flyIn = true;
try {
  const g = SCHEMA.GAMEPLAY, i = g.findIndex(r => r.k === 'menuStyle');
  g.splice(i < 0 ? g.length : i + 1, 0,
    { k: 'flyIn', t: 'toggle', name: 'MAP FLY-IN', hint: 'A short flight over the map while a match loads (any key skips it)' },
    { k: 'roomLife', t: 'toggle', name: 'ROOM LIFE', hint: 'The cat, the channel flips, squad chatter and idles in the back room and the lobbies' });
} catch (e) {}
/* ---------- fly-ins */
const mpZomb = () => M && (M.mode === 'zomb' || M.mode === 'zombies' || (typeof Z !== 'undefined' && Z.on));
const _mpFw = flyWanted;
flyWanted = function () {
  FLY.zomb = 0;
  if (S.flyIn === false) return false;
  if (_mpFw.apply(this, arguments)) return true;
  return false;
};
const _mpFd = flyDom;
flyDom = function () {
  const r = _mpFd.apply(this, arguments);
  const o = $('flyOv'); if (!o) return r;
  if (FLY.zomb) {
    const m = MAPS[curMap] || {};
    o.innerHTML = `<i class="fy-bar t"></i><i class="fy-bar b"></i><i class="fy-zv"></i><div class="fy-txt"><small>${(m.place || 'SOMEWHERE QUIET').toUpperCase()}</small><h1>${(m.name || curMap).toUpperCase()}</h1><div class="fy-mode">ZOMBIES · ROUND 1</div><div class="fy-goal">THEY KNOW YOU'RE HERE. HOLD OUT AS LONG AS YOU CAN.</div></div><div class="fy-skip">ANY KEY TO SKIP</div>`;
    o.dataset.z = '1'; MP2.beat = 0;
  } else delete o.dataset.z;
  return r;
};
// zombies have no loading hold, so the fly-in brings a short one (the first round's break is pushed back by the same)
const _mpZs = zombStart;
zombStart = function () {
  const r = _mpZs.apply(this, arguments);
  try { if (S.flyIn !== false && !window.FLY_OFF && !G.noRender && !G.bench && !(typeof ZC !== 'undefined' && ZC.on)) {
    Object.assign(FLY, { on: true, zomb: 1, t: 0, skip: false, hold: null, a0: Math.random() * Math.PI * 2 }); flyDom();
    G.holdT = FLY_T.END + 0.1; G.loadT = 0; G.pickShown = true; Z.breakT += FLY_T.END; } } catch (e) { FLY.on = false; }
  return r;
};
// the heartbeat while it shows
const _mpHold = updateHold;
updateHold = function (dt) {
  const r = _mpHold.apply(this, arguments);
  try { if (FLY.on && FLY.zomb && FLY.t >= FLY_T.SHOW && FLY.t < FLY_T.SWOOP) { MP2.beat = (MP2.beat || 0) - dt; if (MP2.beat <= 0) { MP2.beat = 0.95; tone(55, 0.12, 0.09, 'sine'); setTimeout(() => tone(48, 0.14, 0.07, 'sine'), 170); } } } catch (e) {}
  return r;
};
/* ---------- LAST TOKE: name the squad before THE BONG HIT */
function mpCrewCard() {
  if (!(M && M.br && M.squad > 1) || G.noRender) return;
  let who = []; try { who = brfMates(); } catch (e) { return; }
  let o = $('mpCrew'); if (!o) { o = document.createElement('div'); o.id = 'mpCrew'; document.body.appendChild(o); }
  const roles = ['POINT', 'ROLLER', 'LOOKOUT', 'CARRIER'];
  o.innerHTML = `<small>YOUR ${M.squad === 2 ? 'DUO' : 'SQUAD'}</small><h2>THE CREW</h2>` + who.map((w, i) => `<div class="mc-r" style="animation-delay:${0.15 + i * 0.18}s"><b>${String(w.name).replace(/[<>&]/g, '')}</b><span>${roles[i % 4]}</span></div>`).join('');
  o.className = 'in'; MP2.crewT = 4.2;
  clearTimeout(MP2.crewTo); MP2.crewTo = setTimeout(() => { o.className = 'out'; setTimeout(() => { if (o.className === 'out') o.style.display = 'none'; }, 600); }, 4200); o.style.display = 'block';
}
const _mpCine = brfCineStart;
brfCineStart = function () { const was = BRF.cine; const r = _mpCine.apply(this, arguments); try { if (!was && BRF.cine) mpCrewCard(); } catch (e) {} return r; };
/* ---------- match recap */
const _mpAuto = rpAutoClip;
rpAutoClip = function (R) { const b = _mpAuto.apply(this, arguments); if (b) { MP2.best = b; MP2.bestAt = Date.now(); MP2.clip = RP_LIB.clips[0]; } return b; };
function mpRecapHtml() {
  if (!M || !MS || M.br || M.hh || M.ph || mpZomb() || M.mode === 'range' || M.mode === 'camp') return '';
  const fresh = MP2.best && Date.now() - MP2.bestAt < 60000, acc = MS.shots ? Math.round(MS.hits / MS.shots * 100) : 0;
  const multi = ['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'QUAD KILL', 'FIVE KILL RUN'];
  let moment;
  if (fresh) moment = `<b>${multi[Math.min(MP2.best.n, 5)] || MP2.best.n + ' KILLS'}</b><span>${Math.round(MP2.best.b - MP2.best.a) || 1} S · ${Math.floor(MP2.best.a / 60)}:${String(Math.floor(MP2.best.a % 60)).padStart(2, '0')} IN</span>`;
  else if (MS.bestStreak >= 2) moment = `<b>${MS.bestStreak} KILL STREAK</b><span>WITHOUT DYING</span>`;
  else if (MS.kills) moment = `<b>${MS.kills} KILL${MS.kills > 1 ? 'S' : ''}</b><span>KEEP AT IT</span>`;
  else moment = `<b>NO KILLS</b><span>NEXT ONE IS YOURS</span>`;
  const cell = (v, l) => `<div class="rc-c"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="rc-h">MATCH RECAP</div><div class="rc-g"><div class="rc-m"><small>BEST MOMENT</small>${moment}${fresh && MP2.clip ? '<button class="rc-w" data-rc="watch">▶ WATCH IT</button>' : ''}</div>` +
    cell(MS.longest ? Math.round(MS.longest) + ' M' : '—', 'LONGEST SHOT') + cell(acc + '%', 'ACCURACY') + cell(MS.heads, 'HEADSHOTS') + cell(MS.bestStreak, 'BEST STREAK') + '</div>';
}
function mpRecap() {
  let box = $('resRecap'); const html = mpRecapHtml();
  if (!box) { const a = $('resGun') || $('resMine'); if (!a || !a.parentNode) return; box = document.createElement('div'); box.id = 'resRecap'; a.parentNode.insertBefore(box, a.nextSibling);
    box.addEventListener('click', ev => { if (ev.target.closest('[data-rc="watch"]') && MP2.clip) { try { sfx.ui(); } catch (e) {} openReplay(MP2.clip); } }); }
  box.innerHTML = html; box.style.display = html ? '' : 'none';
}
const _mpRes = showResults;
showResults = function () {
  if (MP2.bestAt && Date.now() - MP2.bestAt > 60000) MP2.best = null;
  const r = _mpRes.apply(this, arguments);
  try { mpRecap(); setTimeout(() => { try { if (curScreen === 'results' || $('resRecap')) mpRecap(); } catch (e) {} }, 400); } catch (e) { reportError(e); }
  return r;
};
const _mpClear = clearMatch;
clearMatch = function () { const o = $('mpCrew'); if (o) o.style.display = 'none'; return _mpClear.apply(this, arguments); };
const _mpStart = startMatch;
startMatch = function () { MP2.best = null; MP2.bestAt = 0; return _mpStart.apply(this, arguments); };
/* ---------- controller */
const _mpNav = navModal;
navModal = function () { const s = document.getElementById('solEd'); if (s) return s; return _mpNav.apply(this, arguments); };
function mpPadLoop() {
  try {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
    if (gp) {
      const now = gp.buttons.map(b => b.pressed), prev = MP2.padPrev, edge = i => now[i] && !prev[i];
      if (FLY.on && FLY.t >= FLY_T.SHOW && now.some((p, i) => p && !prev[i])) FLY.skip = true;
      if (edge(8) && curScreen === 'loadout' && typeof L3 !== 'undefined' && L3.mode) {
        if (L3.mode === 'gs') l3Act('gs:builds'); else if (L3.mode === 'ws') l3Act('gs:pin:' + ((typeof loPrevW !== 'undefined' && loPrevW) || l3Def()).id);
      }
      if (edge(3) && curScreen === 'lobby' && typeof MD !== 'undefined' && MD.on && MD.lob && !document.getElementById('solEd') && !navModal()) { try { splEdit(true); } catch (e) {} }
      MP2.padPrev = now;
    }
  } catch (e) {}
  requestAnimationFrame(mpPadLoop);
}
requestAnimationFrame(mpPadLoop);
(() => {
  const st = document.createElement('style');
  st.textContent = `#flyOv[data-z="1"] small{color:#ff8a7a}#flyOv[data-z="1"] .fy-mode{border-left-color:#c8312a;color:#f0d0c8}#flyOv[data-z="1"] h1{color:#f2e6e0;text-shadow:0 0 30px rgba(180,20,10,.6),0 2px 14px rgba(0,0,0,.9)}
#flyOv .fy-zv{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(60,0,0,.55) 100%);mix-blend-mode:multiply;opacity:0;transition:opacity .8s;animation:fyZp 0.95s infinite}
#flyOv.in .fy-zv{opacity:1}#flyOv.out .fy-zv{opacity:0}@keyframes fyZp{0%,100%{filter:brightness(1)}12%{filter:brightness(.7)}}
#mpCrew{position:fixed;right:5vw;top:22vh;z-index:31;display:none;pointer-events:none;color:#fff;text-align:right;text-shadow:0 2px 12px rgba(0,0,0,.8)}
#mpCrew small{font-size:11px;letter-spacing:.4em;color:#d0b0f0}#mpCrew h2{margin:2px 0 10px;font-size:clamp(30px,4vw,54px);font-weight:900;letter-spacing:.1em;line-height:1}
#mpCrew .mc-r{display:flex;justify-content:flex-end;align-items:baseline;gap:12px;margin:6px 0;opacity:0;transform:translateX(30px);animation:mcIn .45s forwards}#mpCrew .mc-r b{font-size:20px;letter-spacing:.08em}#mpCrew .mc-r span{font-size:10px;letter-spacing:.3em;color:#9ef07a;border:1px solid rgba(158,240,122,.4);padding:2px 6px}
#mpCrew.out{opacity:0;transition:opacity .5s}@keyframes mcIn{to{opacity:1;transform:none}}
#resRecap{margin-top:10px;background:rgba(8,12,9,.72);border:1px solid rgba(160,230,140,.2);padding:10px 12px;font-size:11px;letter-spacing:.08em}
#resRecap .rc-h{font-weight:800;letter-spacing:.24em;color:#9ef07a;margin-bottom:6px}#resRecap .rc-g{display:grid;grid-template-columns:2fr repeat(4,1fr);gap:8px}
#resRecap .rc-m,#resRecap .rc-c{background:rgba(255,255,255,.04);padding:8px;display:flex;flex-direction:column;gap:3px}#resRecap small{font-size:9px;letter-spacing:.2em;opacity:.6}
#resRecap .rc-m b{font-size:16px;color:#f0f6ec;letter-spacing:.1em}#resRecap .rc-c b{font-size:18px;color:#e6efe2}#resRecap span{font-size:9px;letter-spacing:.16em;opacity:.65}
#resRecap .rc-w{margin-top:4px;align-self:flex-start;background:#2f6a2a;border:1px solid #7fd16b;color:#fff;font:inherit;font-size:10px;font-weight:700;letter-spacing:.18em;padding:5px 10px;cursor:pointer}#resRecap .rc-w:hover,#resRecap .rc-w:focus{background:#3f8a38;outline:none}
@media (max-width:700px){#resRecap .rc-g{grid-template-columns:1fr 1fr}#resRecap .rc-m{grid-column:1/-1}}`;
  document.head.appendChild(st);
})();
window.MP2_GET = () => MP2; window.MP2_API = { recap: mpRecap, recapHtml: mpRecapHtml, crew: mpCrewCard };
