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
#tzOv .tz-vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.5) 100%);pointer-events:none}
#tzOv .tz-flare{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(200,215,205,.55),rgba(120,150,135,.25) 45%,transparent 80%);opacity:0;pointer-events:none}
#mdList button.tzpick{animation:tzPick .12s steps(2) infinite}
@keyframes tzPick{50%{filter:brightness(2.2)}}`;
  document.head.appendChild(s);
}
function tzSnd(k) {
  try { if (typeof actx === 'undefined' || !actx || actx.state !== 'running') return;
    if (k === 'push') { burst(0.6, 900, 0.18, 'lowpass'); tone(90, 0.7, 0.12, 'sine', 300); }
    else if (k === 'flare') { burst(0.08, 6000, 0.14, 'highpass'); tone(12000, 0.4, 0.015, 'sine', 9000); }
    else if (k === 'ping') tone(880, 0.4, 0.035, 'sine', 870);
    else if (k === 'drone') { tone(55, 3.5, 0.08, 'sawtooth', 52); tone(82, 3.5, 0.04, 'sine', 80); }
    else if (k === 'type') tone(1200 + Math.random() * 200, 0.015, 0.02, 'square');
    else if (k === 'lock') { tone(880, 0.07, 0.07, 'square'); setTimeout(() => tone(1320, 0.1, 0.07, 'square'), 80); }
    else if (k === 'beat') { tone(55, 0.16, 0.4, 'sine', 38); setTimeout(() => tone(50, 0.14, 0.28, 'sine', 35), 170); }
    else if (k === 'groan') { tone(70, 2.6, 0.08, 'sawtooth', 45); burst(2.2, 300, 0.06, 'lowpass'); }
    else if (k === 'flick') { burst(0.03, 4000, 0.2, 'highpass'); burst(0.25, 2500, 0.05, 'bandpass'); }
    else if (k === 'bub') tone(180 + Math.random() * 160, 0.06, 0.09, 'sine', 90 + Math.random() * 60);
    else if (k === 'exhale') burst(1.1, 1200, 0.14, 'lowpass');
    else if (k === 'creak') tone(140 + Math.random() * 80, 0.35, 0.05, 'triangle', 260);
    else if (k === 'horn') { tone(65, 2.2, 0.1, 'sawtooth', 62); tone(98, 2.2, 0.05, 'sawtooth', 96); }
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
  const loop = () => { if (TZ.z !== z) return; try { tzTick(); } catch (e) { reportError(e); tzEnd(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);   // its own clock: some screens it opens do not run the game loop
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
const TZ_DRAW = {   // 1.2.149: darker and more serious (owner) - slow moves, muted colour, low drones
  mp(x, w, h, u, t, z) {   // a dark tactical display: faint grid, a slow sweep, contacts, brackets settle, the title types out
    x.fillStyle = '#0c1a13'; x.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) * 0.55;
    x.strokeStyle = 'rgba(80,170,120,.06)'; x.lineWidth = 1; const gs = h / 14;
    for (let gx = (cx % gs); gx < w; gx += gs) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
    for (let gy = (cy % gs); gy < h; gy += gs) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
    x.strokeStyle = 'rgba(80,170,120,.12)'; for (let i = 1; i < 5; i++) { x.beginPath(); x.arc(cx, cy, h * 0.12 * i, 0, 7); x.stroke(); }
    const a = t * 1.9; const g = x.createConicGradient ? x.createConicGradient(a - 0.9, cx, cy) : null;
    if (g) { g.addColorStop(0, 'rgba(80,170,120,0)'); g.addColorStop(0.14, 'rgba(90,190,135,.24)'); g.addColorStop(0.145, 'rgba(80,170,120,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(120,200,150,.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a + 0.36) * R, cy + Math.sin(a + 0.36) * R); x.stroke();
    const r = tzRand(Math.floor(z.seed) + 3); for (let i = 0; i < 9; i++) { const ca = r() * 6.28, cd = (0.15 + r() * 0.35) * h, since = ((a + 0.36 - ca) % 6.283 + 6.283) % 6.283, al = Math.max(0, 1 - since / 4) * 0.7;
      x.fillStyle = `rgba(200,${i % 3 ? 60 : 140},50,${al})`; x.beginPath(); x.arc(cx + Math.cos(ca) * cd, cy + Math.sin(ca) * cd, h * 0.006, 0, 7); x.fill(); }
    const pings = Math.floor(t * 1.9 / 6.283); if (pings !== z.fired.ping) { z.fired.ping = pings; tzSnd('ping'); }
    if (!z.fired.drone) { z.fired.drone = 1; tzSnd('drone'); }
    const bk = Math.min(1, u * 1.4), e = 1 - Math.pow(1 - bk, 3), bx = w * (0.4 - 0.3 * (1 - e)), by = h * (0.32 - 0.3 * (1 - e)), L = h * 0.05;
    x.strokeStyle = 'rgba(170,220,190,.6)'; x.lineWidth = Math.max(1.5, h * 0.003);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = cx + sx * bx, py = cy + sy * by; x.beginPath(); x.moveTo(px, py + sy * L); x.lineTo(px, py); x.lineTo(px - sx * L, py); x.stroke(); }
    if (bk >= 1 && !z.fired.lock) { z.fired.lock = 1; tzSnd('lock'); }
    const n = Math.floor(Math.max(0, u - 0.3) / 0.4 * TZ_NAME.mp.length); if (n !== z.fired.ty && n <= TZ_NAME.mp.length) { z.fired.ty = n; if (n) tzSnd('type'); }
    const txt = TZ_NAME.mp.slice(0, Math.min(TZ_NAME.mp.length, n));
    tzTitle(x, w, h, txt, n >= TZ_NAME.mp.length ? TZ_SUB.mp : '', '#cfe6d6', 'rgba(90,200,140,.5)', 1, 0);
    x.fillStyle = 'rgba(120,190,150,.45)'; x.font = `500 ${Math.round(h * 0.018)}px monospace`; x.textAlign = 'left';
    x.fillText(`CH 04  ·  SIG ${(t * 131 % 999).toFixed(0).padStart(3, '0')}  ·  SECURE LINE ${Math.floor(u * 100)}%`, w * 0.04, h * 0.95);
  },
  z(x, w, h, u, t, z) {   // a dead channel: almost black, a slow sick pulse, blood creeps down the glass, a heartbeat
    const gl = 0.5 + 0.5 * Math.sin(t * 1.3);
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.85); g.addColorStop(0, `rgb(${30 + gl * 8},${40 + gl * 12},${32})`); g.addColorStop(1, '#0a0d0b');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const beats = Math.floor((t - TZ_T.ART) / 0.95); if (t > TZ_T.ART && beats !== z.fired.beat) { z.fired.beat = beats; tzSnd('beat'); }
    if (!z.fired.groan && u > 0.1) { z.fired.groan = 1; tzSnd('groan'); }
    for (const d of z.parts.drips) {   // slow drips: a dark column with a round head
      const k = Math.max(0, (u - d.d) * d.sp * 1.15), len = Math.min(1.3, k * k * 1.2) * h; if (len <= 0) continue;
      const dx = d.x * w, dw = d.w * w * 0.8;
      const gr = x.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, '#240404'); gr.addColorStop(0.7, '#4a0808'); gr.addColorStop(1, '#6e0c0c');
      x.fillStyle = gr; x.fillRect(dx - dw / 2, 0, dw, len); x.beginPath(); x.arc(dx, len, dw * 0.72, 0, 7); x.fill();
      x.fillStyle = 'rgba(160,60,60,.12)'; x.fillRect(dx - dw * 0.25, 0, dw * 0.1, len);
    }
    const top = Math.min(1, u * 2) * h * 0.05; x.fillStyle = '#140000'; x.fillRect(0, 0, w, top);
    const pulse = Math.max(0, 1 - ((t - TZ_T.ART) % 0.95) / 0.3); x.fillStyle = `rgba(60,0,0,${pulse * 0.12})`; x.fillRect(0, 0, w, h);
    tzBack(x, w, h, 'rgba(2,4,2,.85)'); tzTitle(x, w, h, TZ_NAME.z, TZ_SUB.z, '#c9d6c4', 'rgba(110,160,100,.35)', Math.min(1, Math.max(0, u - 0.1) * 2.2), 0);
  },
  br(x, w, h, u, t, z) {   // the last hit: a small flame in the dark, bubbles, heavy grey-violet smoke rises and swallows the picture
    x.fillStyle = '#17131f'; x.fillRect(0, 0, w, h);
    if (!z.fired.flick) { z.fired.flick = 1; tzSnd('flick'); }
    const bt = Math.floor(t * 6); if (u < 0.5 && bt !== z.fired.bub) { z.fired.bub = bt; tzSnd('bub'); }
    if (u > 0.45 && !z.fired.ex) { z.fired.ex = 1; tzSnd('exhale'); }
    const fg = x.createRadialGradient(w / 2, h * 1.02, 0, w / 2, h * 1.02, h * 0.42); fg.addColorStop(0, `rgba(220,110,40,${0.32 * (1 - u * 0.7)})`); fg.addColorStop(1, 'rgba(160,60,20,0)'); x.fillStyle = fg; x.fillRect(0, 0, w, h);
    for (const b of z.parts.bubs) { const k = ((u * 2 + b.a) % 1); x.strokeStyle = `rgba(170,180,200,${0.3 * (1 - k)})`; x.lineWidth = 1; x.beginPath(); x.arc(w * (0.5 + b.x), h * (1 - k * 0.3), b.s * h, 0, 7); x.stroke(); }
    for (const p of z.parts.puffs) {
      const k = (u * 1.15 - p.a); if (k <= 0) continue;
      const px = (p.x + p.vx * k * 0.6 + Math.sin(k * 4 * p.sw + p.sp) * 0.05 * k) * w, py = (1.05 - p.vy * k * 1.2) * h, rad = (p.s + p.g * k) * h;
      const g = x.createRadialGradient(px - rad * 0.2, py - rad * 0.25, rad * 0.05, px, py, rad), al = Math.min(0.3, k * 1.1) * (py < -rad ? 0 : 1);
      g.addColorStop(0, `hsla(${p.hue},12%,52%,${al})`); g.addColorStop(0.45, `hsla(${p.hue},12%,38%,${al * 0.7})`); g.addColorStop(0.8, `hsla(${p.hue},14%,24%,${al * 0.25})`); g.addColorStop(1, `hsla(${p.hue},14%,20%,0)`);
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    }
    const fill = Math.max(0, u - 0.55) / 0.45; x.fillStyle = `rgba(52,46,60,${fill * 0.5})`; x.fillRect(0, 0, w, h);
    tzTitle(x, w, h, TZ_NAME.br, TZ_SUB.br, '#ddd6e6', 'rgba(170,140,210,.35)', Math.max(0, (u - 0.3) / 0.4), 0);
  },
  hh(x, w, h, u, t, z) {   // night: dark vines and leaves creep in from the edges, lit only by a faint lamp
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h); g.addColorStop(0, '#24351c'); g.addColorStop(1, '#0a0f08'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const ck = Math.floor(u * 5); if (ck !== z.fired.cr && u < 0.9) { z.fired.cr = ck; tzSnd('creak'); }
    if (u > 0.6 && !z.fired.horn) { z.fired.horn = 1; tzSnd('horn'); }
    const M = Math.max(w, h);
    for (const vn of z.parts.vines) {
      const k = Math.max(0, Math.min(1, (u - vn.d) / 0.65)); if (!k) continue;
      let px, py, ang; const s = vn.side;
      if (s === 0) { px = vn.p * w; py = 0; ang = Math.PI / 2; } else if (s === 1) { px = w; py = vn.p * h; ang = Math.PI; } else if (s === 2) { px = vn.p * w; py = h; ang = -Math.PI / 2; } else { px = 0; py = vn.p * h; ang = 0; }
      const steps = 26, segL = vn.len * M / steps, n = Math.floor(steps * k), pts = [[px, py]];
      for (let i = 0; i < n; i++) { ang += vn.curl * 0.05 * (0.6 + Math.sin(i * 0.35 + vn.a * 6)) * (i > 3 ? 1 : 0.2); px += Math.cos(ang) * segL; py += Math.sin(ang) * segL; pts.push([px, py, ang]); }
      x.strokeStyle = '#1b2f14'; x.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) { x.lineWidth = vn.w * (1 - i / steps * 0.7); x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }
      for (const lf of vn.leaves) { const idx = Math.floor(lf.at * steps); if (idx >= pts.length || idx < 1) continue; const [lx, ly, la] = pts[idx]; const grow = Math.min(1, (pts.length - idx) / 5); tzLeaf(x, lx, ly, (la || 0) + lf.rot + Math.PI / 2, lf.s * h * grow); }
    }
    const lg = x.createRadialGradient(w / 2, h * 0.47, 0, w / 2, h * 0.47, h * 0.5); lg.addColorStop(0, 'rgba(255,190,110,.07)'); lg.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
    const ta = Math.max(0, (u - 0.45) / 0.35); tzBack(x, w, h, `rgba(2,3,1,${0.85 * Math.min(1, ta * 1.5)})`); tzTitle(x, w, h, TZ_NAME.hh, TZ_SUB.hh, '#d6e2c8', 'rgba(140,190,90,.35)', ta, 0);
  },
  camp(x, w, h, u, t, z) {   // an old tape: black, PLAY, a timecode, tracking lines, the title in dim amber
    if (!z.fired.tape) { z.fired.tape = 1; tzSnd('tape'); }
    const dark = u < 0.22; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, dark ? '#050507' : '#221d16'); g.addColorStop(1, dark ? '#030302' : '#0d0b08'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.font = `500 ${Math.round(h * 0.04)}px monospace`; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = 'rgba(220,220,220,.7)'; x.shadowBlur = 0;
    if (Math.floor(t * 1.5) % 2 || !dark) x.fillText('PLAY ▶', w * 0.06, h * 0.07);
    const sec = Math.max(0, Math.floor((t - TZ_T.ART) * 30)); x.textAlign = 'right'; x.fillText(`SP  0:00:${String(Math.floor(sec / 30)).padStart(2, '0')}:${String(sec % 30).padStart(2, '0')}`, w * 0.94, h * 0.07);
    if (!dark) { tzTitle(x, w, h, TZ_NAME.camp, TZ_SUB.camp, '#e2d6bd', 'rgba(200,160,100,.3)', Math.min(1, (u - 0.22) * 2), 0); x.textAlign = 'left'; x.textBaseline = 'top'; x.font = `500 ${Math.round(h * 0.03)}px monospace`; x.fillStyle = 'rgba(210,180,120,.6)'; x.fillText('NOV 14 1997  02:13 AM', w * 0.06, h * 0.87); }
    for (let b = 0; b < 2; b++) { const by = ((1 - ((t * 0.3 + b * 0.5) % 1)) * 1.3 - 0.15) * h, bh = h * (0.04 + b * 0.02);
      for (const [nx, ny, nw] of z.parts.noise) { x.fillStyle = `rgba(200,200,200,${0.05 + ny * 0.18})`; x.fillRect(nx * w + Math.sin(t * 30 + ny * 9) * 12, by + ny * bh, nw * w * 0.2, 1 + ny * 1.5); } }
  },
};
function tzBack(x, w, h, col) {   // a soft dark band behind a title so the art never covers it
  const g = x.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, w * 0.32); g.addColorStop(0, col); g.addColorStop(0.6, col.replace(/[\d.]+\)$/, m => (parseFloat(m) * 0.5) + ')')); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.save(); x.translate(0, h * 0.5); x.scale(1, 0.28); x.translate(0, -h * 0.5); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
}
function tzLeaf(x, px, py, a, s) {   // a fan leaf: seven pointed blades
  if (s <= 1) return; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#23451a'; x.strokeStyle = '#0f220b'; x.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { const ba = i * 0.38, L = s * (1 - Math.abs(i) * 0.17); x.save(); x.rotate(ba); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.16, -L * 0.5, 0, -L); x.quadraticCurveTo(-L * 0.16, -L * 0.5, 0, 0); x.fill(); x.stroke(); x.restore(); }
  x.restore();
}
window.TZ_GET = () => TZ;
window.TZ_AT = sec => { if (TZ.z) { TZ.z.held = true; TZ.z.t = sec; tzTick(); } };
window.TZ_FREE = () => { if (TZ.z) { TZ.z.held = false; TZ.z.last = performance.now(); } };
