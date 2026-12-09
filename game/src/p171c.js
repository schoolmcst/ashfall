/* ================================================================== 1.2.171 CONTROLLER, ACCESSIBILITY & PERFORMANCE (items 81-100)
   81 SNIPER AIM SENSITIVITY (S.srSens): an extra multiplier for sniper and marksman rifles when aimed (adsSensMul wrapper).
   82 CONTROLLER TOGGLE AIM (S.padToggleAds): pull LT once to aim, again to stop (the mouse keeps TOGGLE AIM).
   83 DEADZONE TESTER + 90 BUTTON MAP: on the CONTROLLER tab, both sticks drawn live with the deadzones, and a pad picture
      labelled with what each button does (from pb()).
   84 ENEMY COLOUR (S.enemyCol): red / yellow / purple / magenta for enemies everywhere TEAM_COL is used (cbApply wrapper).
   85 VIBRATION STRENGTH was already there (padRumble).
   86 HOLD TO SKIP (S.holdSkip): the map fly-in, the loading animation and the TV zoom skip after holding a key or button 0.7 s
      (a ring fills bottom-right) instead of on any tap.
   87 HIT MARKER SIZE (S.hitSize). 88 MONO AUDIO (S.mono). 89 FEWER FLASHES (S.lessFlash): explosion/muzzle lights, lightning,
      flickering neon.
   91 CAMO WARM-UP: every class gun's camo material is built and compiled during the loading hold.
   92 props past 60 m already stand still (p169a culls by distance).
   93 SAVES: saveProg / saveSettings skip the write when nothing changed (P7J.skip counts them).
   94 MEMORY GUARD: if the JS heap passes 88% of its limit, texture quality drops to LOW for the next launch (once).
   95 NAV: measured first: the grid builds in about 20 ms on a 6v6 map, so there was nothing to gain by caching it; the time goes in the report.
   96 FRAME GRAPH was already there (perfGraph).
   97 ERROR BOX: COPY ALL (every kept error) next to COPY REPORT, and the box lists the last 3.
   98 ONLINE SMOOTHING: remote players are steered to where they should be now (last packet + velocity x age, max 0.2 s).
   100 STARTUP TIMES: page, three.js, game script and first menu frame, added to every error report. */
const P7J = { skip: 0, last: { p: '', s: '' }, oom: false, warm: 0, start: {} };
for (const [k, v] of [['srSens', 100], ['padToggleAds', false], ['enemyCol', 'off'], ['holdSkip', true], ['hitSize', 'normal'], ['mono', false], ['lessFlash', false]]) if (S[k] === undefined) S[k] = v;
try {
  SCHEMA.CONTROLS.push({ k: 'srSens', t: 'range', name: 'SNIPER AIM SENSITIVITY', hint: 'An extra multiplier for sniper and marksman rifles while aiming, on top of the scope sliders', min: 50, max: 150, step: 5, fmt: v => v + '%' });
  (SCHEMA.CONTROLLER || SCHEMA.CONTROLS).push({ k: 'padToggleAds', t: 'toggle', name: 'TOGGLE AIM (CONTROLLER)', hint: 'Pull LT once to aim and again to stop' });
  SCHEMA.GAMEPLAY.push({ k: 'enemyCol', t: 'seg', name: 'ENEMY COLOUR', hint: 'The colour enemies get on markers, names, the radar and the scoreboard', opts: [['off', 'DEFAULT'], ['red', 'RED'], ['yellow', 'YELLOW'], ['purple', 'PURPLE'], ['magenta', 'MAGENTA']] },
    { k: 'hitSize', t: 'seg', name: 'HIT MARKER SIZE', opts: [['normal', 'NORMAL'], ['big', 'BIG'], ['huge', 'HUGE']] },
    { k: 'holdSkip', t: 'toggle', name: 'HOLD TO SKIP', hint: 'Cutscenes skip after holding a key or button, so a stray tap does not skip them' },
    { k: 'lessFlash', t: 'toggle', name: 'FEWER FLASHES', hint: 'Dims explosion and muzzle flashes, lightning and flickering neon' });
  SCHEMA.AUDIO.push({ k: 'mono', t: 'toggle', name: 'MONO AUDIO', hint: 'Both ears hear everything: for one earbud or hearing on one side' });
} catch (e) {}
// settings changes apply on the next frame (watched, so no edits to ui.js's applySetting)
const P7J_W = {}; setInterval(() => { try { for (const k of ['enemyCol', 'hitSize', 'mono', 'lessFlash']) if (P7J_W[k] !== S[k]) { P7J_W[k] = S[k]; p7jApply(k); } } catch (e) {} }, 300);
function p7jApply(k) {
  if (k === 'enemyCol') try { cbApply(); } catch (e) {}
  if (k === 'hitSize') { document.body.classList.toggle('hmBig', S.hitSize === 'big'); document.body.classList.toggle('hmHuge', S.hitSize === 'huge'); }
  if (k === 'mono') try { if (actx) { actx.destination.channelCount = S.mono ? 1 : Math.min(2, actx.destination.maxChannelCount || 2); actx.destination.channelCountMode = 'explicit'; actx.destination.channelInterpretation = 'speakers'; } } catch (e) {}
}

/* ---------- 81 sniper sensitivity */
{ const _a = adsSensMul; adsSensMul = function () { const r = _a.apply(this, arguments); try { const w = WEAPONS[G.cur], c = w && w.def && w.def.cat; if (c === 'sr' || c === 'mr') return r * (S.srSens || 100) / 100; } catch (e) {} return r; }; }
/* ---------- 82 controller toggle aim */
const P7J_PAD = { raw: false, on: false };
{ const _pp = pollPad; pollPad = function () {
  const r = _pp.apply(this, arguments);
  try { if (S.padToggleAds && pad.on) { const raw = !!pad.ads; if (raw && !P7J_PAD.raw) P7J_PAD.on = !P7J_PAD.on; P7J_PAD.raw = raw; if (G.state !== 'playing' || !playerAlive()) P7J_PAD.on = false; pad.ads = P7J_PAD.on; } } catch (e) {}
  return r; }; }
/* ---------- 84 enemy colour */
const P7J_EC = { red: '#ff3a2a', yellow: '#ffd21a', purple: '#b04aff', magenta: '#ff3ad8' };
{ const _cb = cbApply; cbApply = function () { const r = _cb.apply(this, arguments); try { const c = P7J_EC[S.enemyCol]; if (c) { TEAM_COL[1] = c; const s = document.documentElement.style; s.setProperty('--enemy', c); s.setProperty('--enemy-rgb', [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(',')); try { friendlyMarker.tex = null; } catch (e) {} } } catch (e) {} return r; }; }
/* ---------- 88 mono */
{ const _o = outNode; outNode = function (o) { if (S.mono && o && o.pan) o = Object.assign({}, o, { pan: 0 }); return _o.call(this, o); }; }
/* ---------- 89 fewer flashes */
{ const _fl = flashLight; flashLight = function (x, y, z, i) { if (S.lessFlash) arguments[3] = i * 0.35; return _fl.apply(this, arguments); }; }
try { const _nt = mplNeonTick; mplNeonTick = function () { const r = _nt.apply(this, arguments); if (S.lessFlash) for (const s of MPL.neon) s.f = 1; return r; }; } catch (e) {}

/* ---------- 86 hold to skip */
const HSK = { want: null, wantT: -9, held: false, heldT: 0, pass: false, padHeld: false };
addEventListener('keydown', e => { if (e.key !== 'F12' && e.key !== 'Escape') { if (!HSK.held) HSK.heldT = 0; HSK.held = true; } }, true);
addEventListener('keyup', () => { HSK.held = false; HSK.heldT = 0; }, true);
addEventListener('pointerdown', () => { if (!HSK.held) HSK.heldT = 0; HSK.held = true; }, true);
addEventListener('pointerup', () => { HSK.held = false; HSK.heldT = 0; }, true);
const hskOn = () => S.holdSkip && !window.HSK_OFF;
function hskAsk(kind) { HSK.want = kind; HSK.wantT = performance.now(); }
{ const _uh = updateHold; updateHold = function () { try { if (hskOn() && typeof FLY !== 'undefined' && FLY.on && FLY.skip && !HSK.pass) { FLY.skip = false; hskAsk('fly'); } } catch (e) {} return _uh.apply(this, arguments); }; }
{ const _ls = laSkip; laSkip = function () { if (hskOn() && !HSK.pass) { if (LA.on && !(M && M.online)) hskAsk('la'); return; } return _ls.apply(this, arguments); }; }
{ const _tz = tzSkip; tzSkip = function () { if (hskOn() && !HSK.pass) { if (TZ.z) hskAsk('tz'); return; } return _tz.apply(this, arguments); }; }
function hskDo(kind) { HSK.pass = true; try { if (kind === 'fly' && typeof FLY !== 'undefined' && FLY.on) FLY.skip = true; else if (kind === 'la') laSkip(); else if (kind === 'tz') tzSkip(); } catch (e) {} HSK.pass = false; HSK.want = null; HSK.held = false; HSK.heldT = 0; try { tone(900, 0.06, 0.04, 'sine', 1400); } catch (e) {} }
let hskLastT = performance.now();
function hskFrame() {
  const now = performance.now(), dt = Math.min(0.1, (now - hskLastT) / 1000); hskLastT = now;
  try { let pd = false; const gl = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of gl) if (g && g.connected) { pd = g.buttons.some(b => b && b.pressed); break; }
    if (pd && !HSK.padHeld) { HSK.heldT = 0; if (HSK.want) {} } HSK.padHeld = pd;
    const live = HSK.want && now - HSK.wantT < 3500 && (HSK.want !== 'fly' || (typeof FLY !== 'undefined' && FLY.on)) && (HSK.want !== 'la' || LA.on) && (HSK.want !== 'tz' || TZ.z);
    if (!live) HSK.want = null;
    const holding = HSK.held || pd; if (holding && HSK.want) HSK.heldT += dt; else if (!holding) HSK.heldT = 0;
    let el = $('hskRing');
    if (HSK.want) { if (!el) { el = document.createElement('div'); el.id = 'hskRing'; el.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="rgba(0,0,0,.5)" stroke="rgba(255,255,255,.2)" stroke-width="3"/><circle class="a" cx="20" cy="20" r="16" fill="none" stroke="#7dff9a" stroke-width="3" stroke-dasharray="100.5" stroke-dashoffset="100.5" transform="rotate(-90 20 20)"/></svg><span>HOLD TO SKIP</span>'; document.body.appendChild(el); }
      el.style.display = 'flex'; el.querySelector('.a').setAttribute('stroke-dashoffset', (100.5 * (1 - clamp(HSK.heldT / 0.7, 0, 1))).toFixed(1));
      if (HSK.heldT >= 0.7) hskDo(HSK.want); } else if (el) el.style.display = 'none';
  } catch (e) {}
  requestAnimationFrame(hskFrame);
}
requestAnimationFrame(hskFrame);

/* ---------- 83 deadzone tester + 90 button map, on the tab that holds the controller deadzone */
// [button, circle x, y, label x, y, anchor] in the pad picture's units
const P7J_BTN = [[6, 92, 24, 74, 27, 'end'], [4, 92, 48, 74, 51, 'end'], [7, 308, 24, 326, 27, 'start'], [5, 308, 48, 326, 51, 'start'],
  [8, 174, 94, 174, 78, 'middle'], [9, 226, 94, 226, 78, 'middle'], [3, 292, 84, 380, 76, 'start'], [1, 318, 108, 380, 104, 'start'], [2, 266, 108, 380, 118, 'start'], [0, 292, 132, 380, 132, 'start'],
  [10, 118, 150, 20, 120, 'end'], [12, 150, 164, 20, 140, 'end'], [14, 134, 180, 20, 160, 'end'], [15, 166, 180, 20, 180, 'end'], [13, 150, 196, 20, 200, 'end'], [11, 248, 172, 380, 176, 'start']];
function p7jPadHtml() {
  const act = {}; for (const k in PAD_DEFAULT) { const b = pb(k); if (b !== undefined && b !== null && b >= 0) (act[b] = act[b] || []).push(k.toUpperCase()); }
  act[6] = (act[6] || []).concat('AIM'); act[7] = (act[7] || []).concat('FIRE'); act[9] = (act[9] || []).concat('PAUSE');
  const short = { 12: 'UP', 13: 'DN', 14: 'LT', 15: 'RT' };
  const labs = P7J_BTN.map(([b, x, y, lx, ly, an]) => { const t = (act[b] || ['—']).join(' / '), line = an === 'middle' ? '' : `<line x1="${x}" y1="${y}" x2="${an === 'end' ? lx + 3 : lx - 3}" y2="${ly - 3}" stroke="rgba(125,255,154,.35)" stroke-width="0.8"/>`;
    return `<g>${line}<circle cx="${x}" cy="${y}" r="8.5" fill="#132018" stroke="#7dff9a" stroke-width="1.5"/><text x="${x}" y="${y + 3}" text-anchor="middle" font-size="${short[b] ? 6.5 : 7}" fill="#fff" font-weight="700">${short[b] || PAD_NAMES[b].slice(0, 4)}</text><text x="${lx}" y="${ly}" text-anchor="${an}" font-size="9" fill="#cfe">${t}</text></g>`; }).join('');
  return `<svg viewBox="-110 0 620 222" class="p7j-pad"><path d="M120 40 Q200 30 280 40 Q340 50 352 120 Q362 200 318 206 Q290 208 262 170 L138 170 Q110 208 82 206 Q38 200 48 120 Q60 50 120 40Z" fill="rgba(125,255,154,.06)" stroke="rgba(125,255,154,.45)" stroke-width="2"/>
<circle cx="118" cy="150" r="17" fill="none" stroke="rgba(255,255,255,.25)"/><circle cx="248" cy="172" r="17" fill="none" stroke="rgba(255,255,255,.25)"/><text x="118" y="128" font-size="7" fill="#9ab" text-anchor="middle">MOVE</text><text x="248" y="200" font-size="7" fill="#9ab" text-anchor="middle">LOOK</text>${labs}</svg>`;
}
function p7jPadBox() {
  const body = $('setBody'); if (!body || !SCHEMA[curTab] || !SCHEMA[curTab].some(it => it.k === 'padDeadzone') || $('p7jPad')) return;
  const d = document.createElement('div'); d.id = 'p7jPad'; d.innerHTML = `<div class="p7j-h">STICK TEST <small>move your sticks: the dot should rest inside the inner ring</small></div><canvas width="340" height="150"></canvas><div class="p7j-h">BUTTON MAP <small>change these on the KEYBINDS / CONTROLLER rows</small></div>${p7jPadHtml()}`;
  body.appendChild(d); const cv = d.querySelector('canvas'), g = cv.getContext('2d');
  const draw = () => { if (!d.isConnected) return; g.clearRect(0, 0, 340, 150); let gp = null; try { for (const q of navigator.getGamepads()) if (q && q.connected) { gp = q; break; } } catch (e) {}
    const dz = (S.padDeadzone || 12) / 100, odz = 1 - (S.padOuterDz || 0) / 100;
    [[85, gp ? gp.axes[0] : 0, gp ? gp.axes[1] : 0, 'LEFT'], [255, gp ? gp.axes[2] : 0, gp ? gp.axes[3] : 0, 'RIGHT']].forEach(([cx, ax, ay, n]) => {
      const R = 58, cy = 72; g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,90,60,.18)'; g.beginPath(); g.arc(cx, cy, R * dz, 0, 7); g.fill(); g.strokeStyle = 'rgba(125,255,154,.45)'; g.setLineDash([4, 4]); g.beginPath(); g.arc(cx, cy, R * odz, 0, 7); g.stroke(); g.setLineDash([]);
      const m = Math.hypot(ax, ay), inDz = m < dz; g.fillStyle = inDz ? '#ff7a5a' : '#7dff9a'; g.beginPath(); g.arc(cx + ax * R, cy + ay * R, 6, 0, 7); g.fill();
      g.fillStyle = '#9ab'; g.font = '600 10px sans-serif'; g.textAlign = 'center'; g.fillText(`${n} ${(m * 100).toFixed(0)}%`, cx, 146); });
    if (!gp) { g.fillStyle = '#ffd25a'; g.font = '700 11px sans-serif'; g.textAlign = 'center'; g.fillText('NO CONTROLLER · PRESS A BUTTON ON IT', 170, 12); }
    requestAnimationFrame(draw); };
  draw();
}
{ const _rs = renderSettings; renderSettings = function () { const r = _rs.apply(this, arguments); try { p7jPadBox(); } catch (e) {} return r; }; }

/* ---------- 91 camo warm-up */
{ const _ws = warmShaders; warmShaders = function () {
  const r = _ws.apply(this, arguments);
  try { if (typeof vmScene !== 'undefined' && renderer && !G.noRender) { const seen = new Set(), geo = new THREE.BoxGeometry(0.01, 0.01, 0.01), ms = [];
    for (const c of CLASSES) for (const gid of [c.p, c.s]) { if (!gid) continue; const id = camoFor(gid); if (!id || seen.has(id) || !COS[id]) continue; seen.add(id); try { const m = new THREE.Mesh(geo, cosmMat(id)); m.position.set(0, -50, 0); vmScene.add(m); ms.push(m); } catch (e) {} }
    if (ms.length) { renderer.compile(vmScene, vmCamera); for (const m of ms) vmScene.remove(m); } geo.dispose(); P7J.warm = ms.length; } } catch (e) {}
  return r; }; }

/* ---------- 93 fewer save writes */
{ const _sp = saveProg; saveProg = function () { try { const s = JSON.stringify(PROG); if (s === P7J.last.p) { P7J.skip++; return; } P7J.last.p = s; localStorage.setItem(PROG_KEY, s); return; } catch (e) {} return _sp.apply(this, arguments); }; }
{ const _ss = saveSettings; saveSettings = function () { try { const s = JSON.stringify(S); if (s === P7J.last.s) { P7J.skip++; return; } P7J.last.s = s; localStorage.setItem(STORE, s); return; } catch (e) {} return _ss.apply(this, arguments); }; }

/* ---------- 94 memory guard */
setInterval(() => { try { const m = performance.memory; if (!m || P7J.oom || !m.jsHeapSizeLimit) return; if (m.usedJSHeapSize > m.jsHeapSizeLimit * 0.88) { P7J.oom = true; if (S.texQ !== 'low') { S.texQ = 'low'; saveSettings(); try { toast2('MEMORY IS RUNNING LOW · TEXTURE QUALITY SET TO LOW (NEXT LAUNCH)'); } catch (e) {} } } } catch (e) {} }, 5000);

/* ---------- 95 nav timing: the grid takes ~20 ms on a 6v6 map (measured), so it is only timed for the report, not cached */
{ const _bn = buildNav; buildNav = function () { const t0 = performance.now(), r = _bn.apply(this, arguments); P7J.navMs = performance.now() - t0; return r; }; }

/* ---------- 97 error box: COPY ALL + the last 3 */
{ const _se = window.showErr; window.showErr = function () {
  const r = _se.apply(this, arguments);
  try { const e = $('err'), top = e && e.querySelector('.err-top'); if (top && !top.querySelector('[data-erra]')) { const b = document.createElement('button'); b.dataset.erra = 1; b.textContent = 'COPY ALL'; b.onclick = ev => { ev.stopPropagation(); lnCopy(lnReport(LN.errs.slice()), b); }; const c = top.querySelector('[data-errc]'); if (c) c.after(b); else top.appendChild(b); }
    const body = e && e.querySelector('.err-body'); if (body) body.textContent = LN.errs.slice(-3).map(x => `[${x.t.slice(11)}] ${x.msg}`).join('\n'); } catch (er) {}
  return r; }; }
/* ---------- 100 startup times in the report */
function p7jStart() {
  const o = {}; try { const n = performance.getEntriesByType('navigation')[0]; if (n) { o.page = Math.round(n.domContentLoadedEventEnd); }
    const tj = performance.getEntriesByType('resource').find(r => /three/.test(r.name)); if (tj) o.three = Math.round(tj.duration);
    o.script = Math.round(P7J.bootT || performance.now()); } catch (e) {}
  return o;
}
P7J.bootT = performance.now();
{ let seen = false; const chk = () => { if (seen) return; if (typeof curScreen !== 'undefined' && curScreen === 'menu') { seen = true; P7J.start = Object.assign(p7jStart(), { menu: Math.round(performance.now()) }); return; } setTimeout(chk, 250); }; setTimeout(chk, 250); }
{ const _lr = lnReport; lnReport = function () { const r = _lr.apply(this, arguments); try { const s = P7J.start; return r + `\n\nSTARTUP ms · page ${s.page || '?'} · three.js ${s.three || '?'} · game ready ${s.script || '?'} · first menu ${s.menu || '?'}` + (P7J.navMs ? ` · last nav build ${Math.round(P7J.navMs)}` : ''); } catch (e) { return r; } }; }

/* ---------- 98 online smoothing: steer remote bodies to where they should be now */
{ const _nt = netTick; netTick = function (dt) {
  const r = _nt.apply(this, arguments);
  try { if (NET && NET.rem) { const now = performance.now(), k = Math.min(1, dt * 14);
    for (const R of NET.rem.values()) { const e = R.bot; if (!e || !e.group) continue;
      if (R._px === undefined || Math.abs(R.x - R._px) > 6 || Math.abs(R.z - R._pz) > 6) { R._px = R.x; R._pz = R.z; R._pt = now; R._vx = R._vz = 0; continue; }
      if (R.x !== R._px || R.z !== R._pz) { const gap = Math.max(0.03, (now - R._pt) / 1000); R._vx = R._vx * 0.5 + 0.5 * clamp((R.x - R._px) / gap, -12, 12); R._vz = R._vz * 0.5 + 0.5 * clamp((R.z - R._pz) / gap, -12, 12); R._px = R.x; R._pz = R.z; R._pt = now; }
      const age = Math.min(0.2, (now - R._pt) / 1000); if (age > 0.19) { R._vx *= 0.9; R._vz *= 0.9; }
      e.group.position.x += R._vx * age * k; e.group.position.z += R._vz * age * k; } } } catch (e) {}
  return r; }; }

(() => { const s = document.createElement('style'); s.textContent = `
body.hmBig #hit{scale:1.5}body.hmHuge #hit{scale:2.1}
#hskRing{position:fixed;right:28px;bottom:28px;z-index:900;display:none;align-items:center;gap:8px;font:700 11px var(--fb,sans-serif);letter-spacing:2px;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none}#hskRing svg{width:34px;height:34px}
#p7jPad{margin:14px 0 6px;padding:12px;border:1px solid rgba(125,255,154,.25);background:rgba(0,0,0,.25)}#p7jPad canvas{display:block;margin:6px auto 12px;background:rgba(0,0,0,.3)}
.p7j-h{font:800 12px var(--fh,sans-serif);letter-spacing:2px;color:#7dff9a}.p7j-h small{font:500 10px var(--fb);letter-spacing:.5px;color:#9ab;margin-left:8px}
.p7j-pad{display:block;width:100%;max-width:620px;margin:4px auto 0;font-family:var(--fb,sans-serif)}
#err .err-top [data-erra]{margin-left:6px}
`; document.head.appendChild(s); })();
window.P7J_GET = () => P7J; window.HSK_GET = () => HSK;
