/* ================================================================== 1.2.175 SOUND + LOOK (items 45-50 of the owner's 50)
   45 HIT SOUND PACKS: S.hitPack classic / pop / thock / chime / arcade (GAMEPLAY tab, a preview plays when you pick one).
   46 THUNDERSTORM ROUNDS in zombies: from round 4 about one round in four turns into a storm (rain, lightning every 5-9 s,
      thunder; zombies a little faster), back to normal next round. Not on indoor maps.
   47 BREAKABLE GLASS: windows built by wall() are now panes in one InstancedMesh; the first shot (or a blast) shatters a
      pane (shards + sound), its collider goes and you can shoot / see through. They come back with brkReset (new match).
      Local only (online everyone breaks their own copy).
   48 CASINGS PILE UP: spent casings that come to rest stay on the floor (up to 300, one InstancedMesh) for the match.
   49 FLASHLIGHTS on night maps: your gun light (one SpotLight, L toggles, setting S.flashlight) and bots carry a beam.
   50 PHOTO MODE+: more filters, FRAMES (R cycles: NONE, FILM, POLAROID, CINEMA, STASH STAMP) drawn on screen and on the
      saved picture. */
const P77B = { pane: [], glass: null, pile: null, pileI: 0, pileN: 0, spot: null, beams: [], flashOn: true, stormR: 0, frame: 0, broke: 0 };
if (S.hitPack === undefined) S.hitPack = 'classic'; DEFAULTS.hitPack = 'classic';
if (S.zStorm === undefined) S.zStorm = true; DEFAULTS.zStorm = true;
if (S.casePile === undefined) S.casePile = true; DEFAULTS.casePile = true;
if (S.flashlight === undefined) S.flashlight = true; DEFAULTS.flashlight = true;
try {
  SCHEMA.GAMEPLAY.push({ k: 'hitPack', t: 'seg', name: 'HIT SOUNDS', hint: 'The sound when your bullets land', opts: [['classic', 'CLASSIC'], ['pop', 'POP'], ['thock', 'THOCK'], ['chime', 'CHIME'], ['arcade', 'ARCADE']] });
  SCHEMA.GAMEPLAY.push({ k: 'zStorm', t: 'toggle', name: 'ZOMBIES STORM ROUNDS', hint: 'Some zombies rounds from round 4 come with a thunderstorm' });
  SCHEMA.GAMEPLAY.push({ k: 'casePile', t: 'toggle', name: 'CASINGS PILE UP', hint: 'Spent casings stay on the floor for the match' });
  SCHEMA.GAMEPLAY.push({ k: 'flashlight', t: 'toggle', name: 'FLASHLIGHTS AT NIGHT', hint: 'A light on your gun on night maps (L turns it on / off)' });
} catch (e) {}

/* ---------- 45 hit sound packs */
const P77_HIT = {
  pop: h => { tone(h ? 1500 : 900, 0.05, 0.12, 'sine', h ? 2400 : 1300); },
  thock: h => { burst(0.04, h ? 1800 : 700, 0.3, 'bandpass'); tone(h ? 520 : 260, 0.05, 0.12, 'triangle'); },
  chime: h => { tone(h ? 1976 : 1318, 0.12, 0.08, 'sine'); tone(h ? 2637 : 1760, 0.16, 0.05, 'sine', undefined, { delay: 0.03 }); },
  arcade: h => { tone(h ? 880 : 660, 0.04, 0.09, 'square', h ? 1760 : 990); if (h) tone(1320, 0.05, 0.06, 'square', 2640, { delay: 0.05 }); },
};
{ const _h = sfx.hit; sfx.hit = function (head) { const f = P77_HIT[S.hitPack]; if (f) { try { f(!!head); } catch (e) {} return; } return _h.apply(this, arguments); }; }
{ const _as = applySetting; applySetting = function (k) { const r = _as.apply(this, arguments); try { if (k === 'hitPack') { sfx.hit(false); setTimeout(() => sfx.hit(true), 260); } if (k === 'flashlight') p77FlashSet(); } catch (e) {} return r; }; }

/* ---------- 46 thunderstorm rounds (zombies) */
function p77StormOn() {
  if (!S.zStorm) return false;
  const m = MAPS[curMap] || {}; return !m.indoor;
}
{ const _zr = zombRound; zombRound = function () {
  const r = _zr.apply(this, arguments);
  try {
    const was = P77B.stormR > 0; P77B.stormR = 0;
    const roll = (typeof window !== 'undefined' && window.P77_STORM != null) ? !!window.P77_STORM : (Z.round >= 4 && ((Z.round * 2654435761) >>> 0) % 100 < 26);
    if (roll && p77StormOn() && !Z.dogRound) {
      P77B.stormR = Z.round; P77B.wx0 = GA.forceWx; GA.forceWx = 'rain'; ambStart(); GA.boltT = 2;
      setTimeout(() => { try { showBanner('THUNDERSTORM', 'they move faster in the rain'); } catch (e) {} }, 1600);
    } else if (was) { GA.forceWx = P77B.wx0 == null ? null : P77B.wx0; ambStart(); }
  } catch (e) {}
  return r;
}; }
{ const _lg = leaveGame; leaveGame = function () { if (P77B.stormR) { P77B.stormR = 0; try { GA.forceWx = P77B.wx0 == null ? null : P77B.wx0; } catch (e) {} } return _lg.apply(this, arguments); }; }
function p77StormTick(dt) {
  if (!P77B.stormR || G.state !== 'playing') return;
  if (GA.boltT > 9) GA.boltT = 5 + Math.random() * 4;    // lightning much more often than plain rain
  for (const e of enemies) if (e.zombie && !e.proxy) { if (!e.p77st) { e.p77st = 1; e.speed *= 1.12; } }
}

/* ---------- 47 breakable glass */
{ const _w = wall; wall = function (x0, z0, x1, z1, h, key, o = {}) {
  if (o.glass === false || window.P77_NOGLASS) return _w.apply(this, arguments);
  _w.call(this, x0, z0, x1, z1, h, key, Object.assign({}, o, { glass: false }));
  const y = o.y || 0, alongX = Math.abs(z1 - z0) < 0.01, sx = alongX ? Math.sign(x1 - x0) || 1 : 0, sz = alongX ? 0 : Math.sign(z1 - z0) || 1;
  for (const hl of (o.holes || [])) {
    if (!(hl.b > 0.5 && hl.h < 2 && !hl.open)) continue;
    const c = hl.at, cx = x0 + sx * c, cz = z0 + sz * c;
    const box = mkBox(cx, cz, alongX ? hl.w : 0.1, alongX ? 0.1 : hl.w, hl.h, { y: y + hl.b, walk: false }); boxes.push(box);
    batchAdd('dark', new THREE.BoxGeometry(alongX ? hl.w + 0.06 : 0.08, 0.05, alongX ? 0.08 : hl.w + 0.06), mat4(cx, y + hl.b + hl.h / 2, cz), false);
    P77B.pane.push({ x: cx, y: y + hl.b + hl.h / 2 + BUILD_YOFF, z: cz, w: hl.w, h: hl.h, ax: alongX, box, broken: false });
  }
}; }
const _p77m = new THREE.Matrix4(), _p77q = new THREE.Quaternion(), _p77v = new THREE.Vector3(), _p77s = new THREE.Vector3();
function p77PaneMat(p, gone) {
  _p77v.set(p.x, p.y, p.z); _p77q.identity();
  if (gone) _p77s.set(0.0001, 0.0001, 0.0001); else _p77s.set(p.ax ? p.w : 0.04, p.h, p.ax ? 0.04 : p.w);
  return _p77m.compose(_p77v, _p77q, _p77s);
}
function p77GlassBuild() {
  if (P77B.glass) { scene.remove(P77B.glass); P77B.glass.geometry.dispose(); P77B.glass = null; }
  const n = P77B.pane.length; if (!n) return;
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), MAT.windowGlass, n);
  for (let i = 0; i < n; i++) m.setMatrixAt(i, p77PaneMat(P77B.pane[i], false));
  m.instanceMatrix.needsUpdate = true; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.name = 'p77glass';
  scene.add(m); P77B.glass = m;
}
{ const _lm = loadMap; loadMap = function (id) {
  const fresh = !(curMap === (MAPS[id] ? id : DEFAULT_MAP) && boxes.length);
  if (fresh) P77B.pane = [];
  const r = _lm.apply(this, arguments);
  if (fresh) { try { p77GlassBuild(); } catch (e) { reportError(e); } try { p77PileClear(); } catch (e) {} try { p77FlashMap(); } catch (e) {} }
  return r;
}; }
function p77Break(i, quiet) {
  const p = P77B.pane[i]; if (!p || p.broken) return false; p.broken = true; P77B.broke++;
  if (P77B.glass) { P77B.glass.setMatrixAt(i, p77PaneMat(p, true)); P77B.glass.instanceMatrix.needsUpdate = true; }
  const k = boxes.indexOf(p.box); if (k >= 0) { boxes.splice(k, 1); boxGridDirty = true; }
  if (!quiet) {
    try { _p77v.set(p.x, p.y, p.z); chunks('metal', _p77v, 12, 3.4, 0.7); chunks('spark', _p77v, 3, 2, 0.15); } catch (e) {}
    try { const v = typeof at === 'function' ? at(p.x, p.z, 1) : 1; burst(0.28, 5200, 0.34 * v, 'highpass'); for (let j = 0; j < 4; j++) tone(3000 + Math.random() * 2500, 0.08, 0.04 * v, 'sine', undefined, { delay: 0.05 + j * 0.06 }); } catch (e) {}
  }
  return true;
}
const _p77ray = new THREE.Raycaster();
function p77ShotGlass() {
  if (!P77B.glass || !P77B.pane.length) return;
  camera.updateMatrixWorld(); _p77v.set(0, 0, -1).applyQuaternion(camera.quaternion);
  _p77ray.set(camera.position, _p77v); _p77ray.far = 120;
  const hit = _p77ray.intersectObject(P77B.glass, false).find(h => !P77B.pane[h.instanceId].broken); if (!hit) return;
  _p77ray.far = hit.distance - 0.05; if (_p77ray.intersectObjects(wallMeshes, false).length) return;
  p77Break(hit.instanceId);
}
{ const _sh = shoot; shoot = function () { try { if (G.state === 'playing' && WEAPONS[G.cur] && !WEAPONS[G.cur].proj) p77ShotGlass(); } catch (e) {} return _sh.apply(this, arguments); }; }
{ const _ex = explode; explode = function (p, src, R = 8) {
  try { const r2 = Math.pow(Math.max(2, R * 0.6), 2); for (let i = 0; i < P77B.pane.length; i++) { const q = P77B.pane[i]; if (!q.broken && (q.x - p.x) ** 2 + (q.y - (p.y || 0)) ** 2 + (q.z - p.z) ** 2 < r2) p77Break(i); } } catch (e) {}
  return _ex.apply(this, arguments);
}; }
function p77GlassReset() {
  let n = 0; for (let i = 0; i < P77B.pane.length; i++) { const p = P77B.pane[i]; if (!p.broken) continue; p.broken = false; n++; if (boxes.indexOf(p.box) < 0) boxes.push(p.box); if (P77B.glass) P77B.glass.setMatrixAt(i, p77PaneMat(p, false)); }
  if (n) { boxGridDirty = true; if (P77B.glass) P77B.glass.instanceMatrix.needsUpdate = true; }
}
{ const _br = brkReset; brkReset = function () { try { p77GlassReset(); } catch (e) {} try { p77PileClear(); } catch (e) {} return _br.apply(this, arguments); }; }

/* ---------- 48 casings pile up */
const P77_PILE = 300;
function p77PileClear() { P77B.pileI = 0; P77B.pileN = 0; if (P77B.pile) P77B.pile.count = 0; }
function p77PileTick() {
  if (!S.casePile || !casings.length) return;
  if (!P77B.pile) { const c0 = casings[0].m; const m = new THREE.InstancedMesh(c0.geometry, c0.material, P77_PILE); m.count = 0; m.frustumCulled = false; m.name = 'p77pile'; scene.add(m); P77B.pile = m; }
  for (const c of casings) {
    if (!c.on || c.p77k) { if (!c.on) c.p77k = 0; continue; }
    const pos = c.m.position, fl = TERR.on ? TH(pos.x, pos.z) + 0.02 : 0.02;
    if (c.life < 0.12 && pos.y <= fl + 0.25 && Math.abs(c.vy) < 1.5) {
      c.p77k = 1; c.m.rotation.x = Math.PI / 2; c.m.updateMatrix();
      P77B.pile.setMatrixAt(P77B.pileI, c.m.matrix); P77B.pileI = (P77B.pileI + 1) % P77_PILE; P77B.pileN = Math.min(P77_PILE, P77B.pileN + 1);
      P77B.pile.count = P77B.pileN; P77B.pile.instanceMatrix.needsUpdate = true;
    }
  }
}
{ const _sm = startMatch; startMatch = function () { p77PileClear(); return _sm.apply(this, arguments); }; }

/* ---------- 49 flashlights on night maps */
function p77IsNight() { const m = MAPS[curMap] || {}; return !!(m.night || /_night$/.test(curMap || '')); }
function p77FlashMap() {
  const night = p77IsNight();
  if (night && !P77B.spot) { const s = new THREE.SpotLight(0xfff1d6, 0, 30, 0.44, 0.85, 2); s.castShadow = false; s.name = 'p77spot'; P77B.spot = s; }
  if (P77B.spot) { if (night) { scene.add(P77B.spot); scene.add(P77B.spot.target); } else { scene.remove(P77B.spot); scene.remove(P77B.spot.target); } }
  for (const b of P77B.beams) b.visible = false;
}
function p77FlashSet() { if (P77B.spot && !S.flashlight) P77B.spot.intensity = 0; }
addEventListener('keydown', e => {
  if (e.code !== 'KeyL' || e.repeat || G.state !== 'playing' || !p77IsNight() || !S.flashlight) return;
  if (M && M.hh) return;   // HORDE uses L
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  P77B.flashOn = !P77B.flashOn; try { tone(P77B.flashOn ? 1900 : 1500, 0.03, 0.06, 'square'); } catch (er) {}
});
let P77_BEAMGEO = null, P77_BEAMMAT = null;
function p77Beam(i) {
  if (P77B.beams[i]) return P77B.beams[i];
  if (!P77_BEAMGEO) {
    P77_BEAMGEO = new THREE.ConeGeometry(1.6, 9, 14, 1, true); P77_BEAMGEO.translate(0, -4.5, 0); P77_BEAMGEO.rotateX(-Math.PI / 2);   // apex at 0, opens along +z
    P77_BEAMMAT = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  }
  const m = new THREE.Mesh(P77_BEAMGEO, P77_BEAMMAT); m.frustumCulled = false; m.visible = false; m.name = 'p77beam'; scene.add(m); P77B.beams[i] = m; return m;
}
function p77FlashTick() {
  const on = p77IsNight() && S.flashlight && G.state === 'playing';
  const s = P77B.spot;
  if (s) {
    if (on && P77B.flashOn && !G.dead) {
      camera.updateMatrixWorld(); _p77v.set(0.18, -0.16, -0.2).applyQuaternion(camera.quaternion).add(camera.position); s.position.copy(_p77v);
      _p77s.set(0, 0, -10).applyQuaternion(camera.quaternion).add(camera.position); s.target.position.copy(_p77s); s.target.updateMatrixWorld();
      s.intensity = 1.05 + Math.random() * 0.03;   // 1.2.183: was 2.2 (white glare on walls / snow up close)
    } else s.intensity = 0;
  }
  let n = 0;
  if (on) for (const e of enemies) {
    if (n >= 10 || !e.group || e.dead || e.hp <= 0 || e.zombie || !e.rig || e.proxyBoss) continue;
    const m = p77Beam(n++); m.visible = true;
    m.position.set(e.group.position.x, e.group.position.y + 1.38, e.group.position.z); m.rotation.set(0, e.group.rotation.y, 0);
  }
  for (let i = n; i < P77B.beams.length; i++) P77B.beams[i].visible = false;
}

/* ---------- 50 photo mode+ */
PHOTO_FILT.push(['DUSK', 'sepia(.25) saturate(1.4) hue-rotate(-20deg) brightness(.92) contrast(1.1)'], ['MINT', 'hue-rotate(40deg) saturate(1.2) brightness(1.05)'], ['FADED FILM', 'sepia(.2) contrast(.85) brightness(1.08) saturate(.8)'], ['NIGHT VISION', 'grayscale(1) sepia(1) hue-rotate(60deg) saturate(3) brightness(1.1) contrast(1.2)'], ['HIGH CONTRAST', 'contrast(1.6) saturate(1.2)']);
const P77_FRAMES = ['NONE', 'FILM', 'POLAROID', 'CINEMA', 'STASH STAMP'];
function p77FrameDraw(g, W, H, k) {
  const f = P77_FRAMES[k]; if (!f || f === 'NONE') return;
  g.save();
  if (f === 'FILM') {
    const b = Math.round(H * 0.07); g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b);
    g.fillStyle = '#e8dcc0'; const hw = b * 0.34, hh = b * 0.42; for (let x = b * 0.4; x < W; x += b * 0.9) { g.fillRect(x, (b - hh) / 2, hw, hh); g.fillRect(x, H - b + (b - hh) / 2, hw, hh); }
    g.fillStyle = '#f0a040'; g.font = `bold ${Math.round(b * 0.28)}px monospace`; g.fillText('ASHFALL 400  ' + (PHOTO.saved | 0 + 1) + 'A', b * 1.5, H - b * 0.12);
  } else if (f === 'POLAROID') {
    const m = Math.round(Math.min(W, H) * 0.045); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, W, m); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H); g.fillRect(0, H - m * 3.2, W, m * 3.2);
    g.fillStyle = '#333'; g.font = `${Math.round(m * 0.9)}px "Segoe Script", cursive`; g.fillText(((MAPS[curMap] || {}).name || curMap || '').toString().toLowerCase() + ' · ' + new Date().toLocaleDateString(), m * 1.4, H - m * 1.2);
  } else if (f === 'CINEMA') {
    const b = Math.round((H - W / 2.39) / 2); if (b > 0) { g.fillStyle = '#000'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); }
  } else if (f === 'STASH STAMP') {
    const r = Math.min(W, H) * 0.11, cx = W - r * 1.4, cy = H - r * 1.4; g.translate(cx, cy); g.rotate(-0.22);
    g.strokeStyle = 'rgba(125,255,154,.85)'; g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(125,255,154,.9)'; g.textAlign = 'center'; g.font = `bold ${Math.round(r * 0.3)}px sans-serif`; g.fillText('ASHFALL', 0, -r * 0.08); g.font = `bold ${Math.round(r * 0.16)}px sans-serif`; g.fillText('CERTIFIED DANK · BETA', 0, r * 0.28);
  }
  g.restore();
}
function p77FrameOv() {
  let c = $('p77Frame'); const k = P77B.frame;
  if (!PHOTO.on || !k) { if (c) c.style.display = 'none'; return; }
  if (!c) { c = document.createElement('canvas'); c.id = 'p77Frame'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:55;pointer-events:none'; document.body.appendChild(c); }
  c.style.display = ''; c.width = innerWidth; c.height = innerHeight; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); p77FrameDraw(g, c.width, c.height, k);
}
{ const _pk = photoKey; photoKey = function (e) {
  if (PHOTO.on && e.code === 'KeyR') { e.stopPropagation(); e.preventDefault(); P77B.frame = (P77B.frame + 1) % P77_FRAMES.length; p77FrameOv(); photoUi(); return; }
  return _pk.apply(this, arguments);
}; }
{ const _pu = photoUi; photoUi = function () {
  _pu.apply(this, arguments); const ui = $('photoUi'); if (!ui || !PHOTO.help) return;
  const sp = ui.querySelector('span'); if (sp && !/R frame/.test(sp.innerHTML)) sp.innerHTML = sp.innerHTML.replace(' · ENTER save', ` · R frame: <i>${P77_FRAMES[P77B.frame]}</i> · ENTER save`);
}; }
function p77PhotoCanvas() {
  renderFrame(); const src = renderer.domElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.filter = PHOTO_FILT[PHOTO.filt][1] || 'none'; g.drawImage(src, 0, 0); g.filter = 'none'; p77FrameDraw(g, c.width, c.height, P77B.frame); return c;
}
{ const _ps = photoSave; photoSave = function () {
  if (!P77B.frame) return _ps.apply(this, arguments);
  try {
    const c = p77PhotoCanvas(); P77B.lastShot = c;
    if (!window.P74_NODL) { const a = document.createElement('a'); a.download = `darkzone-${curMap}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`; a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); }
    PHOTO.saved = (PHOTO.saved | 0) + 1; try { sfx.ui(); achAdd('photos'); } catch (e) {}
  } catch (e) { reportError(e); }
}; }
{ const _pe = photoEnd; photoEnd = function () { const r = _pe.apply(this, arguments); p77FrameOv(); return r; }; }

/* ---------- tick */
{ const _t = tick; tick = function (dt) {
  const r = _t.apply(this, arguments);
  try { p77StormTick(dt || 0.016); } catch (e) {}
  try { p77PileTick(); } catch (e) {}
  try { p77FlashTick(); } catch (e) {}
  return r;
}; }
window.P77B_GET = () => P77B;
