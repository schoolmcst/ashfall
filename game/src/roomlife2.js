/* ================================================================== ROOM LIFE 2 (1.2.156)
   6. THE CAT REACTS: hover it and it looks at you; click it and it meows or purrs (little hearts float up); now and then
      a click sends it up onto the counter to knock a jar off (RL2.k: walk, jump, swipe, the jar tips and falls, the cat
      hops down; the jar is back on the counter a few seconds later). Rarely (12%, window.RL_TVCAT forces it) it is sitting
      on top of the big TV when the camera zooms in for a mode (tzStart wrapper).
   7. SQUAD CHATTER: in a lobby, squad members say a line now and then (built-in voices, the SQUAD VOICE LINES setting;
      a speech bubble over their name tag). J in the lobby plays your emote (PROG.emote) on your soldier (splPose); a
      squadmate may answer with one of theirs.
   8. TIME OF DAY: THE LOOKOUT (LAST TOKE) and THE BARN (HORDE) follow your clock: MORNING 5-9, DAY 9-17, DUSK 17-20,
      NIGHT 20-5 (sky backdrop, sun / moon light, window, fog). window.LS_TOD forces one.
   Setting ROOM LIFE (S.roomLife, default on) turns the cat, channel flips, chatter and idles off.
   ================================================================== */
const RL2 = { k: null, jar: null, hov: false, hearts: [], ray: new THREE.Raycaster(), ndc: new THREE.Vector2(), chatT: 6, bub: null, emo: null, tod: {} };
if (S.roomLife === undefined) S.roomLife = true;
const rlOn = () => S.roomLife !== false;
// counter-local (the glass counter group: at 1.95, -1.05, turned -0.55) to the room's own coordinates
function rl2C(lx, ly, lz) { const a = -0.55, c = Math.cos(a), s = Math.sin(a); return new THREE.Vector3(1.95 + lx * c + lz * s, ly, -1.05 - lx * s + lz * c); }
function rl2Jar() {
  if (RL2.jar) return RL2.jar;
  const g = new THREE.Group(); mdJar(g, 0, 0, 0, 1.15, mdRand(77)); g.traverse(o => o.layers.set(MD_L)); MD.g.add(g);
  const home = rl2C(-0.42, 1.0, 0.22); g.position.copy(home); g.rotation.y = -0.55;
  return RL2.jar = { g, home, v: new THREE.Vector3(), fall: false, t: 0 };
}
function rl2Pick(ev) {
  if (!(MD.on && MD.built && RL.cat && rlOn())) return false;
  RL2.ndc.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
  RL2.ray.setFromCamera(RL2.ndc, camera); RL2.ray.layers.set(MD_L);
  return RL2.ray.intersectObject(RL.cat.g, true).length > 0;
}
function rl2Meow(purr) {
  try { if (purr) { tone(30, 0.9, 0.06, 'sawtooth'); setTimeout(() => tone(27, 0.7, 0.05, 'sawtooth'), 380); }
    else { tone(760, 0.1, 0.045, 'sine'); setTimeout(() => tone(620, 0.16, 0.04, 'sine'), 90); setTimeout(() => tone(480, 0.2, 0.03, 'sine'), 230); } } catch (e) {}
  for (let i = 0; i < (purr ? 4 : 2); i++) setTimeout(() => rl2Heart(), i * 220);
}
function rl2Heart() {
  const c = RL.cat; if (!c) return;
  if (!RL2.heartTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'); x.fillStyle = '#ff6a9a'; x.font = '26px sans-serif'; x.textAlign = 'center'; x.fillText('❤', 16, 26); RL2.heartTex = new THREE.CanvasTexture(cv); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: RL2.heartTex, transparent: true, depthWrite: false })); s.scale.set(0.08, 0.08, 1); s.layers.set(MD_L);
  s.position.set(c.x + (Math.random() - 0.5) * 0.1, (c.y || 0) + 0.4, c.z); MD.g.add(s); RL2.hearts.push({ s, t: 0 });
}
function rl2Click() {
  const c = RL.cat; if (!c || RL2.k) return;
  const r = Math.random();
  if ((r < 0.3 || window.RL_KNOCK) && c.st !== 'tv' && !(RL2.jar && RL2.jar.fall)) { window.RL_KNOCK = 0; rl2KnockStart(); rl2Meow(false); return; }
  rl2Meow(r < 0.65); c.st = 'sit'; c.t = 4;
}
function rl2KnockStart() {
  rl2Jar(); const c = RL.cat, f = rl2C(-0.6, 0, 0.75);
  RL2.k = { ph: 'go', t: 0, f, top: rl2C(-0.62, 1.02, 0.08) }; c.st = 'k';
}
// runs after the cat's own tick: the knock sequence, the TV perch, looking at you
function rl2CatTick(dt) {
  const c = RL.cat; if (!c) return;
  const K = RL2.k, T = MD.t;
  if (c.st === 'tv') { c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.yaw; c.body.rotation.x = -0.62; c.legs.forEach((L, i) => { L.rotation.x = i > 1 ? -1.3 : 0.15; });
    if ((c.t -= dt) <= 0) { c.st = 'walk'; c.y = 0; c.x = RL_SPOTS[1][0]; c.z = RL_SPOTS[1][1]; c.to = 2; } }
  if (K) {
    K.t += dt;
    if (K.ph === 'go') { const dx = K.f.x - c.x, dz = K.f.z - c.z, d = Math.hypot(dx, dz);
      c.yaw = Math.atan2(dx, dz); c.x += dx / Math.max(d, 1e-3) * Math.min(d, 0.9 * dt); c.z += dz / Math.max(d, 1e-3) * Math.min(d, 0.9 * dt); c.ph += dt * 9;
      c.legs.forEach((L, i) => { L.rotation.x = Math.sin(c.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55; }); c.body.rotation.x = 0;
      if (d < 0.05 || K.t > 5) { K.ph = 'jump'; K.t = 0; K.from = new THREE.Vector3(c.x, 0, c.z); } }
    else if (K.ph === 'jump') { const u = Math.min(1, K.t / 0.55); c.x = lerp(K.from.x, K.top.x, u); c.z = lerp(K.from.z, K.top.z, u); c.y = lerp(0, K.top.y, u) + Math.sin(u * Math.PI) * 0.35;
      c.yaw = Math.atan2(RL2.jar.g.position.x - c.x, RL2.jar.g.position.z - c.z); c.body.rotation.x = -0.4 * Math.sin(u * Math.PI); if (u >= 1) { K.ph = 'swipe'; K.t = 0; try { tone(140, 0.06, 0.05, 'triangle'); } catch (e) {} } }
    else if (K.ph === 'swipe') { c.legs[0].rotation.x = -0.9 - Math.max(0, Math.sin(K.t * 9)) * 0.7; c.head.rotation.y = 0; c.body.rotation.x = -0.15;
      if (K.t > 0.9 && !RL2.jar.fall) { const j = RL2.jar; j.fall = true; j.t = 0; const a = -0.55; j.v.set(Math.sin(a) * 0.7 + 0.25, 0.5, Math.cos(a) * 0.7); }
      if (K.t > 2.6) { K.ph = 'down'; K.t = 0; K.from = new THREE.Vector3(c.x, c.y, c.z); K.to = rl2C(-1.0, 0, 0.85); } }
    else if (K.ph === 'down') { const u = Math.min(1, K.t / 0.5); c.x = lerp(K.from.x, K.to.x, u); c.z = lerp(K.from.z, K.to.z, u); c.y = lerp(K.from.y, 0, u) + Math.sin(u * Math.PI) * 0.2;
      if (u >= 1) { RL2.k = null; c.y = 0; c.st = 'sit'; c.t = 3; } }
    c.g.position.set(c.x, c.y || 0, c.z); c.g.rotation.y = c.yaw;
  }
  // the jar
  const j = RL2.jar;
  if (j && j.fall) { j.t += dt;
    if (j.g.position.y > 0.06) { j.v.y -= 9.8 * dt; j.g.position.addScaledVector(j.v, dt); j.g.rotation.x += dt * 7; j.g.rotation.z += dt * 2; if (j.g.position.y <= 0.06) { j.g.position.y = 0.06; j.g.rotation.x = Math.PI / 2; try { tone(1900, 0.05, 0.05, 'triangle'); tone(2600, 0.08, 0.03, 'sine'); } catch (e) {} } }
    if (j.t > 9) { j.fall = false; j.g.position.copy(j.home); j.g.rotation.set(0, -0.55, 0); } }
  // looks at you when you point at it
  if (RL2.hov && c.st !== 'walk' && !K) { c.head.rotation.y = lerp(c.head.rotation.y, 0.6, 0.2); c.head.rotation.x = lerp(c.head.rotation.x, -0.25, 0.2); }
  for (let i = RL2.hearts.length - 1; i >= 0; i--) { const h = RL2.hearts[i]; h.t += dt; h.s.position.y += dt * 0.25; h.s.material.opacity = Math.max(0, 1 - h.t / 1.4); if (h.t > 1.4) { MD.g.remove(h.s); RL2.hearts.splice(i, 1); } }
}
// the cat keeps y while knocking / on the TV: rlCatTick sets position y 0, so we put it back after
const _rl2Cat = rlCatTick;
rlCatTick = function (dt) {
  if (!rlOn()) { if (RL.cat) RL.cat.g.visible = false; return; }
  if (RL.cat) RL.cat.g.visible = true;
  const c = RL.cat; if (c && (RL2.k || c.st === 'tv')) { rl2CatTick(dt); return; }
  const r = _rl2Cat.apply(this, arguments); rl2CatTick(dt); return r;
};
const _rl2Flip = rlFlipTick;
rlFlipTick = function () { if (!rlOn()) return; return _rl2Flip.apply(this, arguments); };
addEventListener('pointerdown', ev => { try { if (curScreen !== 'menu' && curScreen !== 'lobby') return; if (rl2Pick(ev)) rl2Click(); } catch (e) {} });
addEventListener('pointermove', ev => { try { if (curScreen !== 'menu' && curScreen !== 'lobby') { RL2.hov = false; if (document.body.style.cursor === 'pointer') document.body.style.cursor = ''; return; } RL2.hov = rl2Pick(ev); document.body.style.cursor = RL2.hov ? 'pointer' : ''; } catch (e) {} });
const _rl2Tz = tzStart;
tzStart = function () {
  const r = _rl2Tz.apply(this, arguments);
  try { if (r !== false && TZ.z && RL.cat && rlOn() && !RL2.k && (Math.random() < 0.12 || window.RL_TVCAT)) {
    const v = new THREE.Vector3(); MD.scr.g.getWorldPosition(v); MD.g.worldToLocal(v); const c = RL.cat;
    c.st = 'tv'; c.t = 7; c.x = v.x - 0.18; c.y = v.y + 0.41; c.z = v.z - 0.06; c.yaw = 0.42; } } catch (e) {}
  return r;
};
/* ---------- squad chatter + emotes in the lobby */
const RL2_LINES = ['Loading up.', 'Ready when you are.', 'Who packed the snacks?', 'Smells like a good round.', 'Pass me a mag.', 'Let\'s keep it green out there.',
  'I call the roof.', 'Same plan as last time?', 'Stay close and stay lifted.', 'This one\'s on me.', 'Check your gear.', 'I got the next one.'];
function rl2Say(i, txt) {
  const e = LR.sq[i]; if (!e) return;
  const tag = LR.tags[i]; let b = RL2.bub; if (!b) { b = RL2.bub = document.createElement('div'); b.id = 'rl2Bub'; document.body.appendChild(b); }
  b.textContent = txt; b.dataset.i = i; b.style.display = 'block'; b.style.opacity = '1'; RL2.bubT = 3.2;
  if (S.sqvox === false) return;
  try { if (!window.speechSynthesis || speechSynthesis.speaking) return; const u = new SpeechSynthesisUtterance(txt), nm = (tag && tag.textContent) || 'SQUAD ' + i, vo = typeof sqvVoice === 'function' ? sqvVoice({ name: nm }) : null;
    if (vo) { u.voice = vo.v; u.pitch = vo.pitch; } u.rate = 1.05; u.volume = clamp(((S.master !== undefined ? S.master : 80) / 100) * 0.6, 0, 1); speechSynthesis.speak(u); } catch (e) {}
}
function rl2Emote(i, id) { const e = LR.sq[i]; if (!e) return; e.emo = { id, t: 0, d: 3 }; e.idle = null; e.idleT = 5; }
function rl2LobbyTick(dt) {
  const inLob = MD.on && MD.lob && curScreen === 'lobby' && LR.sq && LR.sq.length && rlOn();
  if (RL2.bub) { const b = RL2.bub, i = +b.dataset.i, t = LR.tags[i];
    if (!inLob || !t || t.style.display !== 'block') b.style.display = 'none';
    else { RL2.bubT -= dt; b.style.left = t.style.left; b.style.top = (parseFloat(t.style.top) - 34) + 'px'; b.style.opacity = String(Math.max(0, Math.min(1, RL2.bubT))); if (RL2.bubT <= 0) b.style.display = 'none'; } }
  if (!inLob || LR.sq.length < 2) { RL2.chatT = 4 + Math.random() * 3; return; }   // nobody to talk to alone
  if ((RL2.chatT -= dt) <= 0) { RL2.chatT = 22 + Math.random() * 20; const n = LR.sq.length, i = 1 + ((Math.random() * (n - 1)) | 0); rl2Say(i, RL2_LINES[(Math.random() * RL2_LINES.length) | 0]); }
}
const _rl2Lr = lrTick;
lrTick = function (dt) {
  const r = _rl2Lr.apply(this, arguments);
  try {
    for (const e of LR.sq || []) { if (!e.emo) continue; const m = e.emo; m.t += dt; const k = Math.min(1, m.t / 0.35, (m.d - m.t) / 0.35);
      if (m.t >= m.d) { e.emo = null; if (e.gunVis) e.gunVis.visible = true; continue; } splPose(e, m.id, m.t, Math.max(0, k)); }
    rl2LobbyTick(dt);
  } catch (err) { reportError(err); }
  return r;
};
addEventListener('keydown', ev => {
  if (ev.code !== 'KeyJ' || ev.repeat || curScreen !== 'lobby' || !(MD.on && MD.lob) || (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) || (typeof SPL !== 'undefined' && SPL.ed)) return;
  ev.preventDefault(); rl2Emote(0, PROG.emote || 'wave');
  if (LR.sq.length > 1 && Math.random() < 0.6) setTimeout(() => { const ids = EMOTES.map(x => x.id); rl2Emote(1 + ((Math.random() * (LR.sq.length - 1)) | 0), ids[(Math.random() * ids.length) | 0]); }, 700);
});
/* ---------- time of day */
function lsTod() {
  if (window.LS_TOD) return window.LS_TOD;
  const h = new Date().getHours(); return h >= 5 && h < 9 ? 'morning' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
}
const RL2_SKY = {
  morning: ['#3a5a8a', '#8aa4c8', '#f0b890', '#ffd8a8', '#4a5a6a', 0xffc8a0, 1.2, 0x9ab0d0, 0.6, 0x6a7a8a, 0x8a98a8],
  day: ['#3a7ac8', '#7ab0e0', '#c8e0f0', '#e8f0f0', '#3a6a8a', 0xfff2dc, 1.6, 0xbfd8ff, 0.85, 0x8aa0b0, 0x9ab8d0],
  dusk: null,   // the set's own painting
  night: ['#03040a', '#080c1c', '#101a30', '#1a2438', '#0a1420', 0x8aa0e0, 0.55, 0x2a3a6a, 0.35, 0x0a0e18, 0x05070c],
};
function rl2SkyTex(k) {
  RL2.skyT = RL2.skyT || {}; if (RL2.skyT[k]) return RL2.skyT[k]; const q = RL2_SKY[k];
  const t = mdCanvas(1024, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h * 0.66); gr.addColorStop(0, q[0]); gr.addColorStop(0.45, q[1]); gr.addColorStop(0.85, q[2]); gr.addColorStop(1, q[3]); x.fillStyle = gr; x.fillRect(0, 0, w, h * 0.66);
    const r = mdRand(5);
    if (k === 'night') { for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.7})`; x.fillRect(r() * w, r() * h * 0.6, 1.3, 1.3); } x.fillStyle = '#e8ecf4'; x.beginPath(); x.arc(w * 0.78, h * 0.18, 18, 0, 7); x.fill(); x.fillStyle = q[0]; x.beginPath(); x.arc(w * 0.785 + 7, h * 0.175, 16, 0, 7); x.fill(); }
    else { const sx = k === 'morning' ? w * 0.2 : w * 0.66, sy = k === 'morning' ? h * 0.55 : h * 0.16, sg = x.createRadialGradient(sx, sy, 0, sx, sy, 120); sg.addColorStop(0, 'rgba(255,250,230,1)'); sg.addColorStop(0.15, 'rgba(255,240,200,.8)'); sg.addColorStop(1, 'rgba(255,230,180,0)'); x.fillStyle = sg; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { const cx = r() * w, cy = h * (0.08 + r() * 0.35), rr = 50 + r() * 90; const cg = x.createRadialGradient(cx, cy, 0, cx, cy, rr); cg.addColorStop(0, 'rgba(255,255,255,.55)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = cg; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); } }
    // the purple cloud over the island, the island, the sea
    for (let i = 0; i < 14; i++) { const cx = w * 0.55 + (r() - 0.5) * 260, cy = h * 0.3 + (r() - 0.5) * 45, rr = 30 + r() * 55, cg = x.createRadialGradient(cx, cy, 0, cx, cy, rr); cg.addColorStop(0, `rgba(150,90,190,${k === 'night' ? 0.35 : 0.3})`); cg.addColorStop(1, 'rgba(90,40,120,0)'); x.fillStyle = cg; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    x.fillStyle = k === 'night' ? '#05060a' : k === 'day' ? '#2a4a36' : '#2a3a3a'; x.beginPath(); x.moveTo(w * 0.22, h * 0.66); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(w * (0.22 + u * 0.62), h * (0.66 - Math.sin(u * Math.PI) * 0.07 - Math.sin(u * 23) * 0.006)); } x.lineTo(w * 0.84, h * 0.66); x.fill();
    x.fillStyle = q[4]; x.fillRect(0, h * 0.66, w, h * 0.34);
    x.fillStyle = k === 'night' ? 'rgba(200,210,255,.12)' : 'rgba(255,255,255,.18)'; for (let j = 0; j < 40; j++) x.fillRect(w * (0.1 + r() * 0.8), h * (0.67 + r() * 0.3), 20 + r() * 90, 1.2);
    if (k === 'night') { x.fillStyle = 'rgba(255,200,120,.8)'; for (let i = 0; i < 14; i++) x.fillRect(w * (0.3 + r() * 0.45), h * (0.62 + r() * 0.03), 2, 2); }
  });
  return RL2.skyT[k] = t;
}
function rl2Tod() {
  if (typeof LS === 'undefined' || !LS.cur) return;
  const k = LS.cur, s = LS.sets[k]; if (!s || (k !== 'br' && k !== 'hh')) return;
  const tod = lsTod(); if (s.tod === tod) return;
  if (!s.base) s.base = { map: s.back && s.back.material.map, sun: s.sun && [s.sun.color.getHex(), s.sun.intensity], moon: s.moon && [s.moon.color.getHex(), s.moon.intensity], hemi: [s.hemi.color.getHex(), s.hemi.groundColor.getHex(), s.hemi.intensity], fog: s.fog.color.getHex(), bg: s.bg.getHex(), win: s.winM && s.winM.color.getHex() };
  s.tod = tod; const B = s.base, q = RL2_SKY[tod];
  if (k === 'br') {
    s.back.material.map = q ? rl2SkyTex(tod) : B.map; s.back.material.needsUpdate = true;
    if (q) { s.sun.color.setHex(q[5]); s.sun.intensity = q[6]; s.hemi.color.setHex(q[7]); s.hemi.intensity = q[8]; s.fog.color.setHex(q[9]); s.bg.setHex(q[10]); }
    else { s.sun.color.setHex(B.sun[0]); s.sun.intensity = B.sun[1]; s.hemi.color.setHex(B.hemi[0]); s.hemi.intensity = B.hemi[2]; s.fog.color.setHex(B.fog); s.bg.setHex(B.bg); }
    if (s.bulbM) s.bulbM.color.setHex(tod === 'day' ? 0x6a5a40 : tod === 'morning' ? 0x8a7050 : 0xffc070);
  } else {
    const W = { morning: [0xffc8a0, 0xffb890, 1.4, 0.75], day: [0xdfe8ff, 0xfff2dc, 1.9, 0.95], dusk: [0xff9a5a, 0xff9a5a, 1.2, 0.6], night: [B.win, B.moon[0], B.moon[1], B.hemi[2]] }[tod];
    s.winM.color.setHex(W[0]); s.moon.color.setHex(W[1]); s.moon.intensity = W[2]; s.hemi.intensity = W[3];
    const F = { morning: [0x5a4634, 0x2a2016, 0xe8c8a0], day: [0x6a5e48, 0x352c20, 0xfff0d8], dusk: [0x4a2a18, 0x1e120a, 0xffa070], night: [B.fog, B.bg, B.hemi[0]] }[tod];
    s.fog.color.setHex(F[0]); s.bg.setHex(F[1]); s.hemi.color.setHex(F[2]);
  }
  MD.shN = Math.max(MD.shN || 0, 2);
}
const _rl2Tick = tick;
tick = function () { const r = _rl2Tick.apply(this, arguments); try { rl2Tod(); } catch (e) { reportError(e); } return r; };
// the lobby idles from roomlife.js also follow the setting
const _rl2Idles = lrTick;
lrTick = function (dt) {
  if (!rlOn()) for (const e of LR.sq || []) { e.idle = null; e.idleT = 99; }
  return _rl2Idles.apply(this, arguments);
};
(() => {
  const st = document.createElement('style');
  st.textContent = `#rl2Bub{position:fixed;transform:translate(-50%,-100%);z-index:41;display:none;max-width:260px;background:rgba(240,248,236,.94);color:#132013;font-size:12px;letter-spacing:.02em;padding:6px 10px;border-radius:10px;pointer-events:none;transition:opacity .3s}
#rl2Bub:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(240,248,236,.94)}`;
  document.head.appendChild(st);
})();
window.RL2_GET = () => RL2; window.RL2_API = { click: rl2Click, knock: rl2KnockStart, say: rl2Say, emote: rl2Emote, tod: lsTod };
