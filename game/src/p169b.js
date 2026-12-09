/* ================================================================== 1.2.169 GUN FEEL (items 11-20 of the 100)
   11 LAST ROUND: the last shot in the mag has a hollow ping after it.
   12 DRY FIRE: pulling the trigger with nothing left: a hard trigger click, the gun jolts and EMPTY shows by the crosshair.
   13 BARREL SMOKE: after a long burst smoke curls off the muzzle for a moment.
   14 BRASS BY SURFACE: casings ring on metal, knock on wood, tink on concrete and go quiet on grass, dirt and snow (gfSurf).
   15 BOLT RACK: bolt-action guns without a moving bolt part roll and rack after each shot when you are not aiming.
   16 ECHO: gunshots get a short slap-back indoors (roof overhead) and a long tail outside.
   17 MAG CHECK: RELOAD with a full mag tilts the gun and checks the mag.
   18 BREATHING: aiming down sights, the gun drifts a little with your breath (not snipers: they have their own sway).
   19 WALL TUCK: standing close to a wall the gun pulls back and up; bumping it kicks up a little dust.
   20 MAG SOUNDS: the mag rattles higher and louder the emptier it was when you reload. */
const GFL = { heat: 0, lastShot: -9, smokeT: 0, dry: 0, mc: 0, mcSnd: 0, tuck: 0, tuckT: 0, tuckHit: false, inT: 0, indoor: false, rack: 0 };
// ---------- 14 what is under your feet
const GF_MATK = new Map();
function gfMatKey(m) { if (!GF_MATK.size || GF_MATK._n !== Object.keys(MAT).length) { GF_MATK.clear(); for (const k in MAT) GF_MATK.set(MAT[k], k); GF_MATK._n = Object.keys(MAT).length; } return GF_MATK.get(m) || ''; }
const _gfRc = new THREE.Raycaster(), _gfO = new THREE.Vector3(), _gfDn = new THREE.Vector3(0, -1, 0), _gfF = new THREE.Vector3();
function gfSurf(x, z, y) {
  let k = '';
  try { _gfO.set(x, y + 0.4, z); _gfRc.set(_gfO, _gfDn); _gfRc.far = 0.9; const h = _gfRc.intersectObjects(wallMeshes, false)[0]; if (h) { const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material; k = gfMatKey(m); } } catch (e) {}
  if (/steel|metal|sheet|contain|grate|iron|rail|tin|alu|chrome/i.test(k)) return 'metal';
  if (/wood|plank|crate|pallet|deck|board|barn/i.test(k)) return 'wood';
  if (/grass|dirt|sand|snow|mud|leaf|soil|hay|turf/i.test(k)) return 'soft';
  if (k) return 'hard';
  const th = (typeof MPD_CFG !== 'undefined' && MPD_CFG[curMap] || {}).th; if (TERR.on || th === 'farm' || th === 'desert' || th === 'snow') return 'soft';
  return 'hard';
}
{ const _c = sfx.casing; sfx.casing = function (o) {
  try { if (o && o.vol > 0.3) { const s = gfSurf(P.x, P.z, P.y); GFL.lastSurf = s;
    if (s === 'metal') { tone(4800 + Math.random() * 1200, 0.12, 0.06, 'triangle', undefined, o); tone(6900, 0.08, 0.025, 'sine', undefined, o); return; }
    if (s === 'wood') { tone(900 + Math.random() * 300, 0.04, 0.07, 'triangle', undefined, o); burst(0.03, 1400, 0.05, 'lowpass', o); return; }
    if (s === 'soft') { burst(0.04, 700, 0.03, 'lowpass', o); return; } } } catch (e) {}
  return _c.apply(this, arguments); }; }
// ---------- 11 / 13 / 16: around every shot
{ const _sh = shoot; shoot = function (moving) {
  const w = WEAPONS[G.cur]; const r = _sh.apply(this, arguments);
  try { if (w && !(M && (M.infMe || M.ph && (phMeProp() || phHiding())))) {
    if (w.ammo === 0 && w.magSize > 2) { tone(1500, 0.1, 0.07, 'triangle', 980, { delay: 0.03 }); burst(0.04, 6000, 0.08, 'highpass', { delay: 0.03 }); }
    if (G.time - GFL.lastShot < Math.max(0.3, w.interval * 2.5)) GFL.heat = Math.min(30, GFL.heat + 1); else GFL.heat = Math.max(GFL.heat * 0.5, 1); GFL.lastShot = G.time;
    if ((GFL.inT -= 1) <= 0) { GFL.inT = 4; GFL.indoor = typeof mpdRoofOver === 'function' && mpdRoofOver(P.x, P.z, P.y); }
    const k = w.stealth ? 0.25 : w.pellets > 1 ? 1.2 : 1;
    if (GFL.indoor) { burst(0.06, 2200, 0.16 * k, 'bandpass', { delay: 0.045 }); burst(0.09, 1500, 0.09 * k, 'bandpass', { delay: 0.095 }); burst(0.14, 900, 0.05 * k, 'lowpass', { delay: 0.16 }); }
    else if (G.time - (GFL.tailT || -9) > 0.22) { GFL.tailT = G.time; burst(0.9, 620, 0.1 * k, 'lowpass', { delay: 0.2 }); burst(1.3, 360, 0.06 * k, 'lowpass', { delay: 0.55 }); }
    if (w.def.cat === 'sr' && !gunObjs[G.cur].userData.bolt && !gunObjs[G.cur].userData.lever && w.interval > 0.5) { GFL.rack = 0.0001; }
  } } catch (e) {}
  return r; }; }
// ---------- 12 dry fire (startReload is called by tick when the trigger is pulled on an empty gun)
{ const _sr = startReload; startReload = function () {
  const w = WEAPONS[G.cur];
  try { if (w && G.state === 'playing' && !G.reloading && G.swapT <= 0) {
    if (w.ammo === 0 && w.reserve <= 0 && (isFiring() || clickQueued) && G.time - (GFL.dryT || -9) > 0.2) { GFL.dryT = G.time; GFL.dry = 0.28; tone(2900, 0.02, 0.1, 'square'); burst(0.03, 7000, 0.12, 'highpass', { delay: 0.01 }); rumble(0.05, 0.3, 40); gfEmpty(true); }
    else if (w.ammo >= w.magSize && !(GFL.mc > 0) && !isFiring() && !G.adsOn && w.magSize > 1) { GFL.mc = 1.2; GFL.mcSnd = 0; }
  } } catch (e) {}
  return _sr.apply(this, arguments); }; }
function gfEmpty(on) { let el = $('gfEmpty'); if (!el) { el = document.createElement('div'); el.id = 'gfEmpty'; el.textContent = 'EMPTY'; document.body.appendChild(el); } el.classList.remove('on'); if (on) { void el.offsetWidth; el.classList.add('on'); } }
// ---------- 20 mag rattle by how full it was
{ const _r = sfx.reload; sfx.reload = function () { const r = _r.apply(this, arguments); try { const w = WEAPONS[G.cur]; if (w && w.magSize > 2) { const f = clamp(w.ammo / w.magSize, 0, 1); tone(lerp(1500, 560, f), 0.06, lerp(0.08, 0.04, f), 'triangle', undefined, { delay: 0.2 }); burst(0.05, lerp(4200, 1400, f), lerp(0.14, 0.07, f), 'bandpass', { delay: 0.22 }); if (f < 0.2) tone(2100, 0.04, 0.04, 'triangle', undefined, { delay: 0.27 }); } } catch (e) {} return r; }; }
// ---------- 15 / 17 / 18 / 19 on the view model, after the game has placed it
const _gfMuz = new THREE.Vector3();
{ const _av = animateViewmodel; animateViewmodel = function (dt, hs, sprint, bobOn) {
  const r = _av.apply(this, arguments);
  try {
    const w = WEAPONS[G.cur], u = gunObjs[G.cur] && gunObjs[G.cur].userData; if (!w || !u) return r;
    if (typeof IN !== 'undefined' && IN.k > 0.05) return r;   // the weapon showcase owns the gun
    // 17 mag check
    if (GFL.mc > 0) { if (isFiring() || G.reloading || G.adsOn || sprint || G.swapT > 0) GFL.mc = 0; else {
      GFL.mc = Math.max(0, GFL.mc - dt); const p = 1 - GFL.mc / 1.2, a = smooth(0, 0.25, p) * (1 - smooth(0.8, 1, p)), m = smooth(0.3, 0.45, p) * (1 - smooth(0.62, 0.78, p));
      viewmodel.rotation.z += a * 0.55; viewmodel.rotation.x -= a * 0.18; viewmodel.position.x -= a * 0.03; viewmodel.position.y += a * 0.03;
      if (u.mag && u.magBase) u.mag.position.copy(u.magBase).addScaledVector(u.magDir || DOWN, 0.05 * m);
      if (GFL.mcSnd === 0 && p > 0.33) { GFL.mcSnd = 1; burst(0.04, 3000, 0.2, 'highpass'); tone(380, 0.04, 0.08, 'square'); }
      if (GFL.mcSnd === 1 && p > 0.7) { GFL.mcSnd = 2; burst(0.05, 2400, 0.28, 'highpass'); tone(260, 0.05, 0.1, 'square'); } } }
    // 15 bolt rack
    if (GFL.rack > 0) { GFL.rack += dt; const p = GFL.rack / 0.75, a = Math.sin(clamp(p, 0, 1) * Math.PI) * (1 - G.ads);
      viewmodel.rotation.z -= a * 0.32; viewmodel.rotation.y += a * 0.12; viewmodel.position.y -= a * 0.025;
      if (!GFL.rackS && p > 0.45) { GFL.rackS = 1; sfx.rack(); } if (p >= 1) { GFL.rack = 0; GFL.rackS = 0; } }
    // 12 dry fire jolt
    if (GFL.dry > 0) { GFL.dry = Math.max(0, GFL.dry - dt); const a = Math.sin((1 - GFL.dry / 0.28) * Math.PI); viewmodel.rotation.x += a * 0.05; viewmodel.position.z += a * 0.012; }
    // 18 breathing in ADS
    if (G.ads > 0.6 && w.def.cat !== 'sr' && w.def.cat !== 'mr') { const k = (G.ads - 0.6) / 0.4; viewmodel.position.y += Math.sin(NOW * 1.15) * 0.0009 * k; viewmodel.position.x += Math.sin(NOW * 0.57) * 0.0006 * k; }
    // 19 wall tuck
    if ((GFL.tuckT -= dt) <= 0) { GFL.tuckT = 0.12; let d = 9;
      if (G.state === 'playing' && !G.adsOn && !(M && M.ph)) { _gfF.set(0, 0, -1).applyQuaternion(camera.quaternion); _gfRc.set(camera.position, _gfF); _gfRc.far = 1.0; const h = _gfRc.intersectObjects(wallMeshes, false)[0]; if (h) { d = h.distance;
        if (!GFL.tuckHit && d < 0.75 && hs > 1.5) { puff(h.point.x, h.point.y, h.point.z, { color: 0xb9b2a6, size: 0.12, grow: 0.5, life: 0.7, vy: 0.2, op: 0.35, minor: 1 }); burst(0.05, 900, 0.08, 'lowpass'); } } }
      GFL.tuckHit = d < 0.75; GFL.tuckW = clamp((0.95 - d) / 0.55, 0, 1); }
    GFL.tuck = lerp(GFL.tuck, (GFL.tuckW || 0) * (1 - G.ads), clamp(dt * 10, 0, 1));
    if (GFL.tuck > 0.01) { viewmodel.position.z += GFL.tuck * 0.13; viewmodel.position.y -= GFL.tuck * 0.03; viewmodel.rotation.x += GFL.tuck * 0.55; viewmodel.rotation.y -= GFL.tuck * 0.12; }
    // 13 barrel smoke after a long burst
    if (GFL.heat >= 7 && G.time - GFL.lastShot > 0.15 && !w.stealth) { GFL.smokeT = Math.min(2.5, GFL.heat * 0.12); GFL.heat = 0; }
    if (GFL.smokeT > 0) { GFL.smokeT -= dt; if ((GFL.puffT = (GFL.puffT || 0) - dt) <= 0) { GFL.puffT = 0.07; _gfMuz.set(viewmodel.position.x + 0.01, viewmodel.position.y + 0.02, viewmodel.position.z - w.len * 0.96).applyQuaternion(camera.quaternion).add(camera.position);
      puff(_gfMuz.x, _gfMuz.y, _gfMuz.z, { color: 0xd8d8d8, size: 0.05, grow: 0.3, life: 1.1, vy: 0.28, vx: rnd(-0.05, 0.05), vz: rnd(-0.05, 0.05), op: 0.16 * clamp(GFL.smokeT, 0, 1), minor: 1 }); } }
    if (G.state !== 'playing' || w.ammo > 0) { const el = $('gfEmpty'); if (el && el.classList.contains('on') && w.ammo > 0) el.classList.remove('on'); }
  } catch (e) { reportError(e); }
  return r; }; }
{ const _sw = switchWeapon; switchWeapon = function () { GFL.mc = 0; GFL.rack = 0; GFL.heat = 0; GFL.smokeT = 0; return _sw.apply(this, arguments); }; }
(() => { const s = document.createElement('style'); s.textContent = `#gfEmpty{position:fixed;left:50%;top:calc(50% + 34px);transform:translateX(-50%);font:800 13px var(--fh,Rajdhani),sans-serif;letter-spacing:4px;color:#ff5a4a;text-shadow:0 1px 3px #000;pointer-events:none;z-index:8;opacity:0}
#gfEmpty.on{animation:gfEm 1.1s ease-out}@keyframes gfEm{0%{opacity:0;transform:translate(-50%,4px)}12%{opacity:1;transform:translate(-50%,0)}70%{opacity:1}100%{opacity:0}}`; document.head.appendChild(s); })();
