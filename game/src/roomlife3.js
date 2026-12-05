/* ================================================================== ROOM LIFE 3 (1.2.157)
   7. THE CAT COMES ALONG: in each lobby set the cat has its own spot (rl3SetTick takes over from the back-room tick):
      THE ARMORY asleep on the ammo crates, THE WARD sitting on a bed with its eyes glowing, THE LOOKOUT walking the deck rail,
      THE BARN asleep on the hay. Clicking it there only meows / purrs (no knocking jars off). It has a NAME (PROG.catName,
      default SMOKEY): hover shows a name tag, N renames it (#rl3Name), and the squad's chatter mentions it ({cat} lines).
   8. LOBBY WEATHER (lsWx: window.LS_WX forces it): December or FROSTY NUGS = SNOW (THE LOOKOUT, and outside the barn's high
      window), otherwise by the date: RAIN on THE LOOKOUT some days, FOG some mornings (THE LOOKOUT / THE BARN fog thickens).
   9. THE JUKEBOX: a radio on THE ARMORY's map table; click it (or press R in the multiplayer lobby) for the next STASH HOUSE
      RADIO station; its dial window shows the station.
   ================================================================== */
const RL3 = { wx: null, wxK: '', rain: null, snow: null, snowW: null, mist: null, radio: null, radioN: '', hovR: false, tag: null, nameOpen: false };
const RL3_PERCH = { mp: [1.35, 0.9, -0.85, 0.5, 'sleep'], z: [-0.85, 0.75, -2.0, 0.35, 'sit'], br: [1.55, 1.12, -2.2, Math.PI / 2, 'rail'], hh: [0.95, 0.74, -1.35, 0.4, 'sleep'] };   // all inside the gap between the lobby panels
const rl3Name = () => String(PROG.catName || 'SMOKEY').toUpperCase().slice(0, 12);
/* ---------- the cat in the lobby sets */
function rl3SetTick(dt) {
  const c = RL.cat, k = LS.cur, p = RL3_PERCH[k]; if (!c || !p) return;
  const T = MD.t, X = LS_OFF[k]; c.g.visible = true;
  let st = p[4];
  if (st === 'rail') {   // walk the rail end to end, stopping now and then
    c.rx = c.rx == null ? p[0] : c.rx; c.rd = c.rd || 1; c.rw = c.rw == null ? 2 : c.rw;
    if (c.rw > 0) { c.rw -= dt; st = 'sit'; } else { c.rx += c.rd * 0.28 * dt; c.ph += dt * 7; if (Math.abs(c.rx - p[0]) > 0.75) { c.rx = p[0] + Math.sign(c.rx - p[0]) * 0.75; c.rd = -c.rd; c.rw = 3 + Math.random() * 4; } else if (Math.random() < dt * 0.08) c.rw = 2 + Math.random() * 3; st = 'walk'; }
    c.x = X + c.rx; c.y = p[1]; c.z = p[2]; c.yaw = st === 'walk' ? (c.rd > 0 ? Math.PI / 2 : -Math.PI / 2) : lerp(c.yaw, 0.2, Math.min(1, dt * 2));
  } else { c.x = X + p[0]; c.y = p[1]; c.z = p[2]; c.yaw = p[3]; }
  if (c.purrT > 0) { c.purrT -= dt; if (st === 'sleep') st = 'sit'; }
  c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.yaw;
  const w = st === 'walk' ? 1 : 0, sl = st === 'sleep' ? 1 : 0, s = st === 'sit' ? 1 : 0;
  c.sit = s;
  c.legs.forEach((L, i) => { L.rotation.x = w * Math.sin(c.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 + (i > 1 ? s * -1.3 : s * 0.15) + sl * (i > 1 ? -1.4 : 1.3); });
  c.body.rotation.x = -s * 0.62; c.body.rotation.z = sl * 1.25; c.body.position.y = sl ? 0.085 : 0.2 - s * 0.03; c.body.position.z = -s * 0.04;
  c.torso.scale.y = 0.95 * (1 + sl * Math.sin(T * 1.6) * 0.035);
  c.head.rotation.x = sl ? 0.35 : s * 0.55; c.head.rotation.z = sl ? -0.9 : 0;
  c.head.rotation.y = sl ? 0.4 : RL2.hov ? 0.6 : Math.sin(T * 0.37) * 0.5 * (1 - w);
  c.tail.forEach((sg, i) => { sg.rotation.x = sl ? 0.05 : (i ? 0.25 : -0.9 + s * 1.2) + Math.sin(T * 1.7 + i * 0.6) * 0.06; sg.rotation.y = sl ? 0.42 + Math.sin(T * 0.5) * 0.02 : Math.sin(T * (w ? 3 : 1.2) - i * 0.5) * (0.18 + i * 0.04); });
  const glow = k === 'z' ? 1.6 : 1, blink = sl ? 0.08 : Math.sin(T * 0.9) > 0.985 ? 0.1 : 1;
  c.head.children.forEach(o => { if (o.name === 'eye') { o.scale.y = blink; o.scale.x = o.scale.z = glow; } });
}
const _rl3Cat = rlCatTick;
rlCatTick = function (dt) {
  const c = RL.cat;
  if (c && typeof LS !== 'undefined' && LS.cur && rlOn()) { if (RL2.k) { RL2.k = null; c.st = 'sit'; } if (c.st === 'tv') c.st = 'sit'; rl3SetTick(dt); c.inSet = 1; return; }
  if (c && c.inSet) { c.inSet = 0; c.g.rotation.z = 0; c.body.rotation.z = 0; c.y = 0; c.st = 'sit'; c.t = 2; c.x = RL_SPOTS[0][0]; c.z = RL_SPOTS[0][1]; c.head.rotation.z = 0; c.head.children.forEach(o => { if (o.name === 'eye') o.scale.set(1, 1, 1); }); }
  return _rl3Cat.apply(this, arguments);
};
const _rl3Click = rl2Click;
rl2Click = function () {
  const c = RL.cat; if (c && typeof LS !== 'undefined' && LS.cur) { c.purrT = 4; rl2Meow(Math.random() < 0.6); return; }
  return _rl3Click.apply(this, arguments);
};
/* ---------- the name */
function rl3TagTick() {
  let t = RL3.tag; const on = RL.cat && RL2.hov && (curScreen === 'menu' || curScreen === 'lobby') && rlOn() && !RL3.nameOpen;
  if (!on) { if (t) t.style.display = 'none'; return; }
  if (!t) { t = RL3.tag = document.createElement('div'); t.id = 'rl3Tag'; document.body.appendChild(t); }
  const v = new THREE.Vector3(RL.cat.x, (RL.cat.y || 0) + 0.55, RL.cat.z); MD.g.localToWorld(v); v.project(camera);
  t.innerHTML = `<b>${l3Esc(rl3Name())}</b><span>CLICK TO PET · <em>N</em> RENAME</span>`; t.style.display = 'block';
  t.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; t.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
}
function rl3NameBox(on) {
  let o = $('rl3Name'); RL3.nameOpen = !!on;
  if (!on) { if (o) o.remove(); return; }
  if (!o) { o = document.createElement('div'); o.id = 'rl3Name'; document.body.appendChild(o); }
  o.innerHTML = `<b>NAME THE CAT</b><input id="rl3In" maxlength="12" value="${l3Esc(rl3Name())}"><div><button data-rl3="ok">SAVE</button><button data-rl3="x" data-close="1">CANCEL</button></div>`;
  const inp = $('rl3In'); setTimeout(() => { inp.focus(); inp.select(); }, 0);
  const save = () => { const v = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9 '\-]/g, '').trim().slice(0, 12); if (v) { PROG.catName = v; saveProg(); try { toast2(`THE CAT IS CALLED ${v} NOW`); } catch (e) {} rl2Meow(true); } rl3NameBox(false); };
  o.onclick = ev => { const b = ev.target.closest('[data-rl3]'); if (!b) return; if (b.dataset.rl3 === 'ok') save(); else rl3NameBox(false); };
  inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') save(); if (ev.key === 'Escape') rl3NameBox(false); };
}
addEventListener('keydown', ev => {
  if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
  if (ev.code === 'KeyN' && RL2.hov && RL.cat && (curScreen === 'menu' || curScreen === 'lobby')) { ev.preventDefault(); ev.stopImmediatePropagation(); rl3NameBox(true); }
  if (ev.code === 'KeyR' && curScreen === 'lobby' && typeof LS !== 'undefined' && LS.cur === 'mp' && !ev.repeat) { ev.preventDefault(); rl3RadioNext(); }
}, true);
RL2_LINES.push('Anyone fed {cat}?', '{cat} is asleep on the ammo again.', 'Don\'t let {cat} near the stash.', '{cat} knows something we don\'t.', 'Good luck, {cat}.');
const _rl3Say = rl2Say;
rl2Say = function (i, txt) { if (typeof txt === 'string') txt = txt.replace(/\{cat\}/g, rl3Name().charAt(0) + rl3Name().slice(1).toLowerCase()); return _rl3Say.call(this, i, txt); };
/* ---------- the jukebox */
function rl3RadioBuild() {
  const s = LS.sets.mp; if (!s || RL3.radio) return;
  const g = new THREE.Group(); g.position.set(2.28, 0.9, -1.32); g.rotation.y = -0.45; s.g.add(g);
  const body = mdM(0x5a3a22, 0.55), dark = mdM(0x161412, 0.7), chrome = mdM(0xc8ccd0, 0.25, 0.9);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(0.4, 0.22, 0.14), body, 0, 0.11, 0);
  const grille = mdCanvas(128, 64, (x, w, h) => { x.fillStyle = '#2a2018'; x.fillRect(0, 0, w, h); x.fillStyle = '#0d0a08'; for (let i = 4; i < w; i += 6) for (let j = 4; j < h; j += 6) { x.beginPath(); x.arc(i, j, 1.8, 0, 7); x.fill(); } });
  const gr = add(new THREE.PlaneGeometry(0.17, 0.15), new THREE.MeshStandardMaterial({ map: grille, roughness: 0.9 }), -0.09, 0.11, 0.0705);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const win = add(new THREE.PlaneGeometry(0.17, 0.06), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0.095, 0.15, 0.0705);
  for (const x of [0.05, 0.14]) { const k = add(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 14), chrome, x, 0.07, 0.075); k.rotation.x = Math.PI / 2; }
  const ant = add(new THREE.CylinderGeometry(0.003, 0.004, 0.42, 6), chrome, 0.16, 0.42, -0.03); ant.rotation.z = -0.35;
  add(new THREE.BoxGeometry(0.3, 0.02, 0.02), dark, 0, 0.235, 0);
  const glow = new THREE.PointLight(0xffb060, 0.35, 1.2, 2); glow.position.set(0.1, 0.18, 0.2); g.add(glow);
  g.traverse(o => o.layers.set(MD_L));
  RL3.radio = { g, cv, tex, win, glow, gr }; rl3RadioDraw();
}
function rl3RadioDraw() {
  const R = RL3.radio; if (!R) return; let st = { n: 'DARKZONE FM' }; try { st = radioSt(); } catch (e) {}
  const x = R.cv.getContext('2d'); x.fillStyle = '#2a1606'; x.fillRect(0, 0, 256, 64); const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,180,80,.35)'); gr.addColorStop(1, 'rgba(255,140,40,.15)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 64);
  x.strokeStyle = 'rgba(255,200,120,.5)'; for (let i = 8; i < 256; i += 12) { x.beginPath(); x.moveTo(i, 46); x.lineTo(i, i % 48 === 8 ? 58 : 52); x.stroke(); }
  let idx = 0; try { idx = RADIO.indexOf(st); } catch (e) {} x.fillStyle = '#ff3a1a'; x.fillRect(20 + idx * 66, 40, 3, 22);
  x.fillStyle = '#ffd8a0'; x.font = 'bold 20px monospace'; x.textAlign = 'center'; x.fillText(st.n, 128, 28);
  R.tex.needsUpdate = true; RL3.radioN = st.n;
}
function rl3RadioNext() {
  try { const i = RADIO.indexOf(radioSt()); radioSet(RADIO[(i + 1) % RADIO.length].id); initAudio(); } catch (e) {}
  try { tone(1200, 0.04, 0.03, 'square'); setTimeout(() => tone(900, 0.05, 0.03, 'square'), 60); } catch (e) {}
  rl3RadioDraw();
}
function rl3RadioPick(ev) {
  const R = RL3.radio; if (!R || LS.cur !== 'mp') return false;
  RL2.ndc.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); RL2.ray.setFromCamera(RL2.ndc, camera); RL2.ray.layers.set(MD_L);
  return RL2.ray.intersectObject(R.g, true).length > 0;
}
addEventListener('pointerdown', ev => { try { if (curScreen === 'lobby' && rl3RadioPick(ev)) rl3RadioNext(); } catch (e) {} });
addEventListener('pointermove', ev => { try { const h = curScreen === 'lobby' && rl3RadioPick(ev); if (h !== RL3.hovR) { RL3.hovR = h; if (h) document.body.style.cursor = 'pointer'; else if (!RL2.hov) document.body.style.cursor = ''; } } catch (e) {} });
function rl3RadioTick() {
  const R = RL3.radio; if (!R) return; let n = ''; try { n = radioSt().n; } catch (e) {} if (n !== RL3.radioN) rl3RadioDraw();
  const beat = Math.max(0, Math.sin(MD.t * Math.PI * 2 * ((radioSt().bpm || 100) / 60)));
  R.glow.intensity = 0.3 + beat * 0.15; R.gr.scale.setScalar(1 + beat * 0.02);
  let t = $('rl3Juke'); if (!RL3.hovR || curScreen !== 'lobby') { if (t) t.style.display = 'none'; return; }
  if (!t) { t = document.createElement('div'); t.id = 'rl3Juke'; document.body.appendChild(t); }
  const v = new THREE.Vector3(); R.g.getWorldPosition(v); v.y += 0.45; v.project(camera);
  t.innerHTML = `<b>📻 ${l3Esc(n)}</b><span>CLICK OR <em>R</em> · NEXT STATION</span>`; t.style.display = 'block'; t.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; t.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
}
/* ---------- lobby weather */
function lsWx() {
  if (window.LS_WX) return window.LS_WX;
  const d = new Date(); let frosty = false; try { frosty = (evActive ? evActive() : []).some(e => e.id === 'winter'); } catch (e) {}
  if (d.getMonth() === 11 || frosty) return 'snow';
  let h = 3; for (const c of d.toDateString()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = (h % 100) / 100;
  if (r < 0.3) return 'rain';
  if (lsTod() === 'morning' && r < 0.75) return 'fog';
  return 'clear';
}
function rl3Dots() {
  if (RL3.dot) return RL3.dot;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return RL3.dot = new THREE.CanvasTexture(c);
}
function rl3Rain(g) {
  const N = 700, pos = new Float32Array(N * 6), v = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = -5 + Math.random() * 10, y = Math.random() * 5, z = -2.6 + Math.random() * 5.6; pos.set([x, y, z, x - 0.02, y + 0.22, z], i * 6); v[i] = 7 + Math.random() * 3; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xa8b8d0, transparent: true, opacity: 0.42, depthWrite: false })); m.frustumCulled = false; m.layers.set(MD_L); g.add(m);
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(90, 45), new THREE.MeshBasicMaterial({ color: 0x3a4250, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); mist.position.set(0, 10, -39); mist.layers.set(MD_L); g.add(mist);
  return { m, v, N, mist, upd(dt) { const p = geo.attributes.position.array; for (let i = 0; i < N; i++) { const o = i * 6, d = v[i] * dt; p[o + 1] -= d; p[o + 4] -= d; p[o] -= d * 0.1; p[o + 3] -= d * 0.1; if (p[o + 1] < 0) { const x = -5 + Math.random() * 10, z = -2.6 + Math.random() * 5.6; p.set([x, 5, z, x - 0.02, 5.22, z], o); } } geo.attributes.position.needsUpdate = true; } };
}
function rl3Snow(g, box) {
  const N = box.n, pos = new Float32Array(N * 3), ph = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = box.x0 + Math.random() * (box.x1 - box.x0); pos[i * 3 + 1] = box.y0 + Math.random() * (box.y1 - box.y0); pos[i * 3 + 2] = box.z0 + Math.random() * (box.z1 - box.z0); ph[i] = Math.random() * 6.3; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: box.s || 0.05, map: rl3Dots(), transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.9 })); m.frustumCulled = false; m.layers.set(MD_L); g.add(m);
  return { m, upd(dt, T) { const p = geo.attributes.position.array; for (let i = 0; i < N; i++) { const o = i * 3; p[o + 1] -= (0.35 + (i % 5) * 0.06) * dt; p[o] += Math.sin(T * 0.8 + ph[i]) * 0.15 * dt; if (p[o + 1] < box.y0) { p[o + 1] = box.y1; p[o] = box.x0 + Math.random() * (box.x1 - box.x0); } } geo.attributes.position.needsUpdate = true; } };
}
function rl3WxTick(dt) {
  if (typeof LS === 'undefined') return;
  const want = LS.cur ? lsWx() : null, key = (LS.cur || '') + '|' + want;
  const br = LS.sets.br, hh = LS.sets.hh;
  if (RL3.wxK !== key) {
    RL3.wxK = key; RL3.wx = want;
    for (const o of [RL3.rain, RL3.snow, RL3.snowW]) if (o) { o.m.parent && o.m.parent.remove(o.m); if (o.mist) o.mist.parent && o.mist.parent.remove(o.mist); }
    RL3.rain = RL3.snow = RL3.snowW = null;
    if (LS.cur === 'br' && br) { if (want === 'rain') RL3.rain = rl3Rain(br.g); if (want === 'snow') RL3.snow = rl3Snow(br.g, { n: 900, x0: -5, x1: 5, y0: 0, y1: 5, z0: -3, z1: 3.2, s: 0.05 }); }
    if (LS.cur === 'hh' && hh && want === 'snow') RL3.snowW = rl3Snow(hh.g, { n: 160, x0: -1.15, x1: 0.35, y0: 2.32, y1: 2.88, z0: -2.405, z1: -2.39, s: 0.035 });
    rl3Ground(br, LS.cur === 'br' && want === 'snow');
    for (const s of [br, hh]) if (s) { if (s.fogD0 == null) s.fogD0 = s.fog.density; s.fog.density = s.fogD0 * (LS.cur && want === 'fog' ? 2.6 : want === 'rain' && s === br ? 1.6 : 1); }
    MD.shN = Math.max(MD.shN || 0, 2);
  }
  const T = MD.t || 0;
  if (RL3.rain) RL3.rain.upd(dt);
  if (RL3.snow) RL3.snow.upd(dt, T);
  if (RL3.snowW) RL3.snowW.upd(dt, T);
}
function rl3Ground(br, on) {   // a dusting of snow on the deck and the rail
  if (!br) return;
  if (!br.snowG) {
    const t = mdCanvas(512, 512, (x, w, h) => { const r = mdRand(9); x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(225,234,248,0.16)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const gx = r() * w, gy = r() * h, gr = 20 + r() * 50, gg = x.createRadialGradient(gx, gy, 0, gx, gy, gr); gg.addColorStop(0, 'rgba(232,240,252,0.22)'); gg.addColorStop(1, 'rgba(232,240,252,0)'); x.fillStyle = gg; x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); } for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(245,250,255,${0.15 + r() * 0.35})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false, color: 0xb8c0cc })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.005, 1.2); m.layers.set(MD_L); m.receiveShadow = true; br.g.add(m);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.025, 0.11), new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: 0.95 })); rail.position.set(0, 1.135, -2.2); rail.layers.set(MD_L); br.g.add(rail);
    br.snowG = [m, rail];
  }
  for (const o of br.snowG) o.visible = !!on;
}
const _rl3Tick = tick;
tick = function () { const r = _rl3Tick.apply(this, arguments); try { const dt = Math.min(0.1, (performance.now() - (RL3.lt || performance.now())) / 1000); RL3.lt = performance.now();
  if (LS.cur === 'mp') rl3RadioBuild(); rl3RadioTick(); rl3WxTick(dt); rl3TagTick(); } catch (e) { reportError(e); } return r; };
(() => {
  const st = document.createElement('style');
  st.textContent = `#rl3Tag,#rl3Juke{position:fixed;transform:translate(-50%,-100%);z-index:41;display:none;text-align:center;pointer-events:none;background:rgba(8,12,9,.82);border:1px solid rgba(150,230,130,.35);padding:4px 10px;color:#e4f0de}
#rl3Tag b,#rl3Juke b{display:block;font-size:13px;letter-spacing:.16em;color:#c8f5b0}#rl3Tag span,#rl3Juke span{font-size:9px;letter-spacing:.12em;opacity:.75}#rl3Tag em,#rl3Juke em{font-style:normal;border:1px solid rgba(255,255,255,.4);padding:0 4px}
#rl3Name{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:70;background:rgba(8,12,9,.96);border:1px solid rgba(150,230,130,.45);padding:14px 18px;color:#e4f0de;display:flex;flex-direction:column;gap:10px;min-width:280px}
#rl3Name b{letter-spacing:.2em;color:#c8f5b0}#rl3Name input{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.25);color:#fff;font:inherit;font-size:16px;letter-spacing:.14em;padding:6px 8px;text-transform:uppercase}
#rl3Name div{display:flex;gap:8px}#rl3Name button{flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.2);color:#e4f0de;font:inherit;letter-spacing:.14em;padding:6px 0;cursor:pointer}#rl3Name button:hover{background:rgba(90,150,80,.5)}`;
  document.head.appendChild(st);
})();
window.RL3_GET = () => RL3; window.RL3_API = { wx: lsWx, name: rl3Name, nameBox: rl3NameBox, radio: rl3RadioNext, setTick: rl3SetTick };
