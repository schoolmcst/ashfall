/* tvzoom.js - 1.2.148: picking a mode on the back-room TV zooms the camera into the screen, the TV plays that mode's own
   load-in animation full screen, the lobby opens behind it while the screen is covered, then the mode's exit reveals it.
     MULTIPLAYER  radar sweep, crosshair brackets close in, the title types out       -> scan wipe
     ZOMBIES      sick green flicker, blood runs down the glass, heartbeat              -> the blood slides off
     LAST TOKE    lighter click, bong bubbles, smoke rolls up and fills the screen     -> the smoke clears
     HOTBOX HORDE vines and fan leaves grow in from the edges                          -> the leaves part from the middle
     CAMPAIGN     a VHS tape: PLAY, tracking lines, timecode                           -> the tape ejects (picture collapses)
   Timeline (real time, seconds): 0-ZOOM camera push, flare at FLARE, mode art until OPEN (the tile is clicked there), exit
   until END. Any key / click / pad button jumps to the exit. Tests: run.js / mp_lib set window.TZ_OFF unless TZ=1;
   window.TZ_GET, TZ_AT(sec) (holds the clock for pictures). */
const TZ = { z: null, cv: null, x: null, ov: null };
const TZ_T = { ZOOM: 1.5, FLARE: 1.2, ART: 1.5, OPEN: 4.0, EXIT: 4.45, END: 5.4 };   // 1.2.149: longer (owner)
const TZ_MODES = { 'CAMPAIGN': 'camp', 'MULTIPLAYER': 'mp', 'ZOMBIES': 'z', 'LAST TOKE': 'br', 'HOTBOX HORDE': 'hh' };
const TZ_NAME = { mp: 'MULTIPLAYER', z: 'ZOMBIES', br: 'LAST TOKE', hh: 'HOTBOX HORDE', camp: 'CAMPAIGN' };
const TZ_SUB = { mp: 'ESTABLISHING LINK', z: 'NOBODY CAME BACK', br: 'ONE LEFT STANDING', hh: 'HOLD THE GROUND', camp: 'TAPE 01 · THE STORY SO FAR' };
const _tzV = new THREE.Vector3(), _tzN = new THREE.Vector3(), _tzQ = new THREE.Quaternion(), _tzQ0 = new THREE.Quaternion(), _tzM = new THREE.Matrix4(), _tzUp = new THREE.Vector3(0, 1, 0);

function tzDom() {
  if (TZ.ov) return;
  const ov = document.createElement('div'); ov.id = 'tzOv'; ov.innerHTML = '<canvas></canvas><i class="tz-scan"></i><i class="tz-vig"></i><i class="tz-flare"></i>';
  document.body.appendChild(ov); TZ.ov = ov; TZ.cv = ov.querySelector('canvas'); TZ.x = TZ.cv.getContext('2d');
  const s = document.createElement('style'); s.textContent = `
#tzOv{position:fixed;inset:0;z-index:250;display:none;pointer-events:none;background:#000;overflow:hidden}
#tzOv.on{display:block;pointer-events:auto}
#tzOv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#tzOv .tz-scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px);mix-blend-mode:multiply;pointer-events:none}
#tzOv .tz-vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.75) 100%);pointer-events:none}
#tzOv .tz-flare{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(235,255,240,.95),rgba(160,220,190,.5) 45%,transparent 80%);opacity:0;pointer-events:none}
#mdList button.tzpick{animation:tzPick .12s steps(2) infinite}
@keyframes tzPick{50%{filter:brightness(2.2)}}`;
  document.head.appendChild(s);
}
function tzSnd(k) {
  try { if (typeof actx === 'undefined' || !actx || actx.state !== 'running') return;
    if (k === 'push') { burst(0.6, 900, 0.18, 'lowpass'); tone(90, 0.7, 0.12, 'sine', 300); }
    else if (k === 'flare') { burst(0.08, 6000, 0.14, 'highpass'); tone(12000, 0.4, 0.015, 'sine', 9000); }
    else if (k === 'ping') tone(1320, 0.25, 0.06, 'sine', 1300);
    else if (k === 'type') tone(1800 + Math.random() * 400, 0.02, 0.03, 'square');
    else if (k === 'lock') { tone(880, 0.07, 0.07, 'square'); setTimeout(() => tone(1320, 0.1, 0.07, 'square'), 80); }
    else if (k === 'beat') { tone(55, 0.16, 0.4, 'sine', 38); setTimeout(() => tone(50, 0.14, 0.28, 'sine', 35), 170); }
    else if (k === 'groan') tone(110, 0.9, 0.08, 'sawtooth', 70);
    else if (k === 'flick') { burst(0.03, 4000, 0.2, 'highpass'); burst(0.25, 2500, 0.05, 'bandpass'); }
    else if (k === 'bub') tone(180 + Math.random() * 160, 0.06, 0.09, 'sine', 90 + Math.random() * 60);
    else if (k === 'exhale') burst(1.1, 1200, 0.14, 'lowpass');
    else if (k === 'creak') tone(140 + Math.random() * 80, 0.35, 0.05, 'triangle', 260);
    else if (k === 'horn') { tone(98, 0.9, 0.12, 'sawtooth', 92); tone(147, 0.9, 0.06, 'sawtooth', 140); }
    else if (k === 'tape') { burst(0.1, 500, 0.3); tone(60, 0.18, 0.25, 'sine', 40); setTimeout(() => burst(0.9, 1800, 0.05, 'bandpass'), 150); }
    else if (k === 'eject') { burst(0.08, 700, 0.3); tone(220, 0.3, 0.06, 'square', 80); }
  } catch (e) {}
}

/* ---------- start / skip */
function tzStart(i) {
  const r = MD.rows && MD.rows[i], mode = r && TZ_MODES[r.lab];
  if (!mode || window.TZ_OFF || !MD.on || MD.lob || !MD.scr) return false;
  tzDom();
  const z = TZ.z = { mode, r, t: 0, opened: false, fired: {}, seed: Math.random() * 1000, last: performance.now(), held: false };
  z.parts = tzMakeParts(mode);
  const b = document.querySelector(`#mdList button[data-i="${i}"]`); if (b) b.classList.add('tzpick');
  try { sfx.ui(); } catch (e) {} tzSnd('push');
  return true;
}
function tzSkip() { const z = TZ.z; if (!z || z.t >= TZ_T.EXIT || z.held) return; if (!z.opened) tzOpen(z); z.t = TZ_T.EXIT; }
function tzOpen(z) {
  z.opened = true;
  for (const b of document.querySelectorAll('#mdList button.tzpick')) b.classList.remove('tzpick');
  try { z.r.el.click(); } catch (e) { reportError(e); }
  if (typeof curScreen !== 'undefined' && curScreen === 'lobby') { MD.vk = 1; MD.lob = true; document.body.classList.add('mdLob'); }
}
function tzEnd() { const z = TZ.z; if (z && !z.opened) tzOpen(z); TZ.z = null; if (TZ.ov) { TZ.ov.classList.remove('on'); TZ.ov.style.cssText = ''; } }

/* ---------- each frame */
function tzTick() {
  const z = TZ.z; if (!z) return;
  const now = performance.now(); if (!z.held) z.t += Math.min(0.1, (now - z.last) / 1000); z.last = now;
  const t = z.t, ov = TZ.ov;
  if (t >= TZ_T.FLARE && !z.fired.flare) { z.fired.flare = 1; tzSnd('flare'); }
  if (t >= TZ_T.OPEN && !z.opened) tzOpen(z);
  if (t >= TZ_T.END && !z.held) return tzEnd();
  // the overlay: fades in over the zoomed screen, art, then the mode's exit
  if (t >= TZ_T.FLARE) {
    ov.classList.add('on');
    const fin = Math.min(1, (t - TZ_T.FLARE) / 0.22), fl = ov.querySelector('.tz-flare');
    fl.style.opacity = t < TZ_T.ART + 0.15 ? Math.max(0, Math.sin(Math.min(1, (t - TZ_T.FLARE) / (TZ_T.ART + 0.15 - TZ_T.FLARE)) * Math.PI)) : 0;
    const w = Math.round(Math.min(1280, innerWidth)), h = Math.round(w * innerHeight / Math.max(1, innerWidth));
    if (TZ.cv.width !== w || TZ.cv.height !== h) { TZ.cv.width = w; TZ.cv.height = h; }
    const u = Math.max(0, Math.min(1, (t - TZ_T.ART) / (TZ_T.EXIT - TZ_T.ART))), v = Math.max(0, Math.min(1, (t - TZ_T.EXIT) / (TZ_T.END - TZ_T.EXIT)));
    try { TZ_DRAW[z.mode](TZ.x, w, h, u, t, z, v); } catch (e) { reportError(e); }
    tzExitStyle(z.mode, v, fin);
  }
}
function tzExitStyle(mode, v, fin) {
  const s = TZ.ov.style, e = v * v * (3 - 2 * v);
  s.opacity = fin; s.transform = ''; s.clipPath = ''; s.webkitMaskImage = s.maskImage = ''; s.filter = '';
  if (!v) return;
  if (mode === 'mp') s.clipPath = `inset(0 0 0 ${e * 100}%)`;
  else if (mode === 'z') s.transform = `translateY(${e * e * 105}%)`;
  else if (mode === 'br') { s.opacity = fin * (1 - e); s.filter = `blur(${e * 14}px)`; s.transform = `scale(${1 + e * 0.15})`; }
  else if (mode === 'hh') { const r = e * 85; s.webkitMaskImage = s.maskImage = `radial-gradient(circle at 50% 50%, transparent ${r}%, #000 ${r + 6}%)`; }
  else if (mode === 'camp') { const a = Math.min(1, e * 1.6), b = Math.max(0, e * 1.6 - 0.6) / 1; s.transform = `scale(${1 - b}, ${Math.max(0.004, 1 - a)})`; s.filter = `brightness(${1 + a * 2})`; if (e > 0.95) s.opacity = (1 - e) * 20; }
}

/* ---------- the camera push into the screen */
const _tzCam = mdCamera;
mdCamera = function () {
  const r = _tzCam.apply(this, arguments), z = TZ.z;
  if (!z || z.opened || !MD.scr) return r;
  const k0 = Math.min(1, z.t / TZ_T.ZOOM), k = k0 < 0.5 ? 4 * k0 * k0 * k0 : 1 - Math.pow(-2 * k0 + 2, 3) / 2;
  const sc = MD.scr.screen || MD.scr.g; sc.getWorldPosition(_tzV); sc.getWorldQuaternion(_tzQ); _tzN.set(0, 0, 1).applyQuaternion(_tzQ);
  const dist = 0.3, tgt = _tzV.clone().addScaledVector(_tzN, dist);
  _tzQ0.copy(camera.quaternion);
  camera.position.lerp(tgt, k);
  _tzM.lookAt(camera.position, _tzV, _tzUp); _tzQ.setFromRotationMatrix(_tzM);
  camera.quaternion.slerpQuaternions(_tzQ0, _tzQ, Math.min(1, k * 1.35));
  const fov = camera.fov + (38 - camera.fov) * k; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  return r;
};
const _tzPick = mdPick;
mdPick = function (i) { if (TZ.z) return; if (tzStart(i)) return; return _tzPick.apply(this, arguments); };
const _tzTick = tick;
tick = function () { const r = _tzTick.apply(this, arguments); try { tzTick(); } catch (e) { TZ.z = null; reportError(e); } return r; };
addEventListener('keydown', e => { if (TZ.z && e.key !== 'F12') tzSkip(); }, true);
addEventListener('pointerdown', () => { if (TZ.z && TZ.z.t > 0.25) tzSkip(); }, true);
setInterval(() => { try { if (!TZ.z || TZ.z.t < 0.3) return; const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); const d = !!(gp && gp.buttons.some((b, i) => b.pressed && i < 4)); if (d && !TZ.padD) tzSkip(); TZ.padD = d; } catch (e) {} }, 100);

/* ---------- the art: one function a mode, (ctx, w, h, u = 0..1 through the art, t = seconds, z, v = exit 0..1) */
function tzRand(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function tzMakeParts(mode) {
  const r = tzRand(1 + Math.floor(Math.random() * 1e6)), P = {};
  if (mode === 'z') P.drips = Array.from({ length: 34 }, (_, i) => ({ x: (i + r() * 0.8) / 34, w: 0.012 + r() * 0.03, sp: 0.6 + r() * 1.1, d: r() * 0.35 }));
  if (mode === 'br') P.puffs = Array.from({ length: 150 }, () => ({ a: r() * 0.8, x: 0.5 + (r() - 0.5) * 0.18, vx: (r() - 0.5) * 0.9, vy: 0.45 + r() * 0.7, s: 0.03 + r() * 0.05, g: 0.08 + r() * 0.2, hue: 265 + r() * 50, sp: r() * 6, sw: 0.5 + r() * 1.5 }));
  if (mode === 'br') P.bubs = Array.from({ length: 26 }, () => ({ x: (r() - 0.5) * 0.05, a: r() * 0.4, s: 0.004 + r() * 0.008 }));
  if (mode === 'hh') { P.vines = []; for (let i = 0; i < 30; i++) { const side = i % 4; P.vines.push({ side, p: 0.05 + r() * 0.9, a: r(), len: 0.3 + r() * 0.35, curl: (r() < 0.5 ? -1 : 1) * (1.2 + r() * 2.2), w: 3 + r() * 5, d: r() * 0.3, leaves: Array.from({ length: 7 }, () => ({ at: 0.2 + r() * 0.8, s: 0.035 + r() * 0.05, rot: (r() - 0.5) * 1.6 })) }); } }
  if (mode === 'camp') P.noise = Array.from({ length: 60 }, () => [r(), r(), r()]);
  P.r = r; return P;
}
function tzTitle(x, w, h, txt, sub, col, glow, a, jit) {
  x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
  // 1.2.149: still and serious - no shake, no colour split; thin, wide-spaced letters with a faint glow
  const fs = Math.round(h * 0.075); x.font = `600 ${fs}px "Bahnschrift Condensed","Oswald","Arial Narrow",Impact,sans-serif`;
  const sp = txt.split('').join(String.fromCharCode(8202, 8202));
  x.shadowColor = glow; x.shadowBlur = h * 0.025; x.fillStyle = col; x.fillText(sp, w / 2, h * 0.47);
  x.shadowBlur = 0; x.globalAlpha = a * 0.5; x.fillStyle = col; const lw = Math.min(w * 0.4, x.measureText(sp).width * 0.7); x.fillRect(w / 2 - lw / 2 * a, h * 0.525, lw * a, Math.max(1, h * 0.0015)); x.globalAlpha = a;
  if (sub) { x.shadowBlur = h * 0.015; x.font = `600 ${Math.round(h * 0.03)}px "Bahnschrift Condensed","Oswald","Arial Narrow",sans-serif`; x.fillStyle = col; x.globalAlpha = a * 0.8;
    x.fillText(sub.split('').join(String.fromCharCode(8202, 8202, 8202)), w / 2, h * 0.57); }
  x.restore();
}
const TZ_DRAW = {
  mp(x, w, h, u, t, z) {   // radar room: grid, sweep, contacts, brackets lock on, the title types out
    x.fillStyle = '#03100a'; x.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) * 0.55;
    x.strokeStyle = 'rgba(90,255,150,.10)'; x.lineWidth = 1; const gs = h / 12;
    for (let gx = (cx % gs); gx < w; gx += gs) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
    for (let gy = (cy % gs); gy < h; gy += gs) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
    x.strokeStyle = 'rgba(90,255,150,.22)'; for (let i = 1; i < 5; i++) { x.beginPath(); x.arc(cx, cy, h * 0.12 * i, 0, 7); x.stroke(); }
    const a = t * 4.2; const g = x.createConicGradient ? x.createConicGradient(a - 0.9, cx, cy) : null;
    if (g) { g.addColorStop(0, 'rgba(90,255,150,0)'); g.addColorStop(0.14, 'rgba(90,255,150,.32)'); g.addColorStop(0.145, 'rgba(90,255,150,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(150,255,190,.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a + 0.36) * R, cy + Math.sin(a + 0.36) * R); x.stroke();
    const r = tzRand(Math.floor(z.seed) + 3); for (let i = 0; i < 9; i++) { const ca = r() * 6.28, cd = (0.15 + r() * 0.35) * h, since = ((a + 0.36 - ca) % 6.283 + 6.283) % 6.283, al = Math.max(0, 1 - since / 4);
      x.fillStyle = `rgba(255,${i % 3 ? 90 : 200},80,${al})`; x.beginPath(); x.arc(cx + Math.cos(ca) * cd, cy + Math.sin(ca) * cd, h * 0.008, 0, 7); x.fill(); }
    const pings = Math.floor(t * 4.2 / 6.283); if (pings !== z.fired.ping) { z.fired.ping = pings; tzSnd('ping'); }
    // brackets close in on the middle
    const bk = Math.min(1, u * 1.6), bx = w * (0.46 - 0.3 * (1 - bk)), by = h * (0.4 - 0.3 * (1 - bk)), L = h * 0.06;
    x.strokeStyle = bk >= 1 ? '#eaffd8' : 'rgba(150,255,190,.9)'; x.lineWidth = Math.max(2, h * 0.005);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = cx + sx * bx, py = cy + sy * by; x.beginPath(); x.moveTo(px, py - sy * -L); x.lineTo(px, py); x.lineTo(px - sx * L, py); x.stroke(); }
    if (bk >= 1 && !z.fired.lock) { z.fired.lock = 1; tzSnd('lock'); }
    const n = Math.floor(Math.max(0, u - 0.25) / 0.45 * TZ_NAME.mp.length); if (n !== z.fired.ty && n <= TZ_NAME.mp.length) { z.fired.ty = n; if (n) tzSnd('type'); }
    const txt = TZ_NAME.mp.slice(0, Math.min(TZ_NAME.mp.length, n)) + (Math.floor(t * 6) % 2 && n < TZ_NAME.mp.length ? '_' : '');
    tzTitle(x, w, h, txt, n >= TZ_NAME.mp.length ? TZ_SUB.mp : '', '#d8ffe4', '#5aff96', 1, 0);
    x.fillStyle = 'rgba(150,255,190,.7)'; x.font = `600 ${Math.round(h * 0.022)}px monospace`; x.textAlign = 'left';
    x.fillText(`SIG ${(t * 731 % 999).toFixed(0).padStart(3, '0')}  ·  GRID ${Math.floor(u * 100)}%  ·  ASHFALL NET`, w * 0.04, h * 0.94);
  },
  z(x, w, h, u, t, z) {   // sick flicker, blood runs down the glass, heartbeat
    const fl = Math.random() < 0.12 ? 0.25 : 1, gl = 0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7);
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.9); g.addColorStop(0, `rgba(${40 * fl},${(70 + gl * 30) * fl},${30 * fl},1)`); g.addColorStop(1, '#020602');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const beats = Math.floor((t - TZ_T.ART) / 0.62); if (t > TZ_T.ART && beats !== z.fired.beat) { z.fired.beat = beats; tzSnd('beat'); }
    if (!z.fired.groan && u > 0.15) { z.fired.groan = 1; tzSnd('groan'); }
    const pulse = Math.max(0, 1 - ((t - TZ_T.ART) % 0.62) / 0.25);
    tzTitle(x, w, h, TZ_NAME.z, TZ_SUB.z, '#d9ffcf', '#4dff4d', Math.min(1, u * 3) * fl, 1.2 + pulse * 2);
    for (const d of z.parts.drips) {   // drips: a column with a round head, stretching down
      const k = Math.max(0, (u - d.d) * d.sp * 1.6), len = Math.min(1.3, k * k * 1.4) * h; if (len <= 0) continue;
      const dx = d.x * w, dw = d.w * w;
      const gr = x.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, '#3a0000'); gr.addColorStop(0.7, '#7a0606'); gr.addColorStop(1, '#a80d0d');
      x.fillStyle = gr; x.fillRect(dx - dw / 2, 0, dw, len); x.beginPath(); x.arc(dx, len, dw * 0.75, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,140,140,.25)'; x.fillRect(dx - dw * 0.25, 0, dw * 0.12, len);
    }
    const top = Math.min(1, u * 2.2) * h * 0.07; x.fillStyle = '#3a0000'; x.fillRect(0, 0, w, top);
    x.fillStyle = `rgba(160,0,0,${pulse * 0.18})`; x.fillRect(0, 0, w, h);
  },
  br(x, w, h, u, t, z) {   // a bong hit: the lighter, bubbles, then the smoke rolls up and fills the glass
    x.fillStyle = '#0b0612'; x.fillRect(0, 0, w, h);
    if (!z.fired.flick) { z.fired.flick = 1; tzSnd('flick'); }
    const bt = Math.floor(t * 9); if (u < 0.55 && bt !== z.fired.bub) { z.fired.bub = bt; tzSnd('bub'); }
    if (u > 0.5 && !z.fired.ex) { z.fired.ex = 1; tzSnd('exhale'); }
    // the glow at the bottom (bowl / lighter)
    const fg = x.createRadialGradient(w / 2, h * 1.02, 0, w / 2, h * 1.02, h * 0.5); fg.addColorStop(0, `rgba(255,150,60,${0.55 * (1 - u * 0.6)})`); fg.addColorStop(1, 'rgba(255,90,30,0)'); x.fillStyle = fg; x.fillRect(0, 0, w, h);
    for (const b of z.parts.bubs) { const k = ((u * 3 + b.a) % 1); x.strokeStyle = `rgba(210,230,255,${0.5 * (1 - k)})`; x.lineWidth = 1.5; x.beginPath(); x.arc(w * (0.5 + b.x), h * (1 - k * 0.35), b.s * h, 0, 7); x.stroke(); }
    for (const p of z.parts.puffs) {
      const k = (u * 1.25 - p.a); if (k <= 0) continue;
      const px = (p.x + p.vx * k * 0.6 + Math.sin(k * 5 * p.sw + p.sp) * 0.05 * k) * w, py = (1.05 - p.vy * k * 1.3) * h, rad = (p.s + p.g * k) * h;
      const g = x.createRadialGradient(px - rad * 0.2, py - rad * 0.25, rad * 0.05, px, py, rad), al = Math.min(0.42, k * 1.4) * (py < -rad ? 0 : 1);
      g.addColorStop(0, `hsla(${p.hue},30%,88%,${al})`); g.addColorStop(0.45, `hsla(${p.hue},28%,70%,${al * 0.7})`); g.addColorStop(0.8, `hsla(${p.hue},30%,45%,${al * 0.25})`); g.addColorStop(1, `hsla(${p.hue},30%,50%,0)`);
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    }
    const fill = Math.max(0, u - 0.55) / 0.45; x.fillStyle = `rgba(215,200,232,${fill * 0.45})`; x.fillRect(0, 0, w, h);
    tzTitle(x, w, h, TZ_NAME.br, TZ_SUB.br, '#2a0e3f', 'rgba(255,255,255,.9)', Math.max(0, (u - 0.35) / 0.4), 0);
  },
  hh(x, w, h, u, t, z) {   // vines and fan leaves grow in from all four edges
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h); g.addColorStop(0, '#132b12'); g.addColorStop(1, '#040a04'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const ck = Math.floor(u * 7); if (ck !== z.fired.cr && u < 0.9) { z.fired.cr = ck; tzSnd('creak'); }
    if (u > 0.62 && !z.fired.horn) { z.fired.horn = 1; tzSnd('horn'); }
    tzTitle(x, w, h, TZ_NAME.hh, TZ_SUB.hh, '#eaffd6', '#7dff5a', Math.max(0, (u - 0.5) / 0.35), 0.3);
    const M = Math.max(w, h);
    for (const vn of z.parts.vines) {
      const k = Math.max(0, Math.min(1, (u - vn.d) / 0.6)); if (!k) continue;
      let px, py, ang; const s = vn.side;
      if (s === 0) { px = vn.p * w; py = 0; ang = Math.PI / 2; } else if (s === 1) { px = w; py = vn.p * h; ang = Math.PI; } else if (s === 2) { px = vn.p * w; py = h; ang = -Math.PI / 2; } else { px = 0; py = vn.p * h; ang = 0; }
      const steps = 26, segL = vn.len * M / steps, n = Math.floor(steps * k), pts = [[px, py]];
      for (let i = 0; i < n; i++) { ang += vn.curl * 0.05 * (0.6 + Math.sin(i * 0.35 + vn.a * 6)) * (i > 3 ? 1 : 0.2); px += Math.cos(ang) * segL; py += Math.sin(ang) * segL; pts.push([px, py, ang]); }
      x.strokeStyle = '#2f6b1f'; x.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) { x.lineWidth = vn.w * (1 - i / steps * 0.7); x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }
      for (const lf of vn.leaves) { const idx = Math.floor(lf.at * steps); if (idx >= pts.length || idx < 1) continue; const [lx, ly, la] = pts[idx]; const grow = Math.min(1, (pts.length - idx) / 5); tzLeaf(x, lx, ly, (la || 0) + lf.rot + Math.PI / 2, lf.s * h * grow); }
    }
  },
  camp(x, w, h, u, t, z) {   // a VHS tape: blue screen, PLAY, tracking noise rolls, the title with a timecode
    if (!z.fired.tape) { z.fired.tape = 1; tzSnd('tape'); }
    const blue = u < 0.22; x.fillStyle = blue ? '#1b2dbf' : '#0b0c10'; x.fillRect(0, 0, w, h);
    if (!blue) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d1a14'); g.addColorStop(1, '#080706'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    x.font = `600 ${Math.round(h * 0.05)}px monospace`; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = '#f2f2f2'; x.shadowColor = '#000'; x.shadowBlur = 0;
    if (Math.floor(t * 2) % 2 || !blue) x.fillText('PLAY ▶', w * 0.06, h * 0.07);
    const sec = Math.max(0, Math.floor((t - TZ_T.ART) * 30)); x.textAlign = 'right'; x.fillText(`SP  0:00:${String(Math.floor(sec / 30)).padStart(2, '0')}:${String(sec % 30).padStart(2, '0')}`, w * 0.94, h * 0.07);
    if (!blue) { tzTitle(x, w, h, TZ_NAME.camp, TZ_SUB.camp, '#fff3dc', 'rgba(255,200,120,.7)', Math.min(1, (u - 0.22) * 3), 0.6); x.textAlign = 'left'; x.textBaseline = 'top'; x.font = `600 ${Math.round(h * 0.035)}px monospace`; x.fillStyle = '#ffd98a'; x.fillText('NOV 14 1997  02:13 AM', w * 0.06, h * 0.86); }
    // tracking bands roll up the picture
    for (let b = 0; b < 2; b++) { const by = ((1 - ((t * 0.55 + b * 0.5) % 1)) * 1.3 - 0.15) * h, bh = h * (0.05 + b * 0.03);
      for (const [nx, ny, nw] of z.parts.noise) { x.fillStyle = `rgba(255,255,255,${0.15 + ny * 0.5})`; x.fillRect(nx * w + Math.sin(t * 40 + ny * 9) * 20, by + ny * bh, nw * w * 0.2, 1 + ny * 2); } }
    const off = (Math.random() - 0.5) * h * 0.006; const im = x.getImageData(0, Math.floor(h * 0.3), w, 4); x.putImageData(im, off, Math.floor(h * 0.3));
  },
};
function tzLeaf(x, px, py, a, s) {   // a fan leaf: seven pointed blades
  if (s <= 1) return; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#3f9b2c'; x.strokeStyle = '#1d4d14'; x.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { const ba = i * 0.38, L = s * (1 - Math.abs(i) * 0.17); x.save(); x.rotate(ba); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.16, -L * 0.5, 0, -L); x.quadraticCurveTo(-L * 0.16, -L * 0.5, 0, 0); x.fill(); x.stroke(); x.restore(); }
  x.restore();
}
window.TZ_GET = () => TZ;
window.TZ_AT = sec => { if (TZ.z) { TZ.z.held = true; TZ.z.t = sec; tzTick(); } };
window.TZ_FREE = () => { if (TZ.z) { TZ.z.held = false; TZ.z.last = performance.now(); } };
