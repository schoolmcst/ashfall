/* ================================================================== OPTIMISATION 3 (1.2.118, the owner: "optimize everything you can")
   Measured with test/_passcost.js (every drawing pass forced to finish and timed): on ULTRA the SUN SHADOW MAP was about
   75% of the drawing work on every map (a 4096 x 4096 depth picture of everything round you, redrawn every frame), the
   final post pass ~13%, bounce light ~8%.
   S1 SHADOW CACHE: the shadow map is only redrawn when something in it changed: a shadow caster moved, turned, appeared,
      disappeared or changed its instances, an animated character is inside the shadow box, the sun moved, or the box moved.
      Otherwise last frame's shadow map is used again (it is still exactly right).
      Small things that move (under ~0.75 m: pickups, casings) only redraw it every 4th frame; characters more than 15 m away
      every 2nd frame.
   S2 the shadow box follows you in 4 m steps (it was every 2-4 cm), 4 m bigger so the area round you stays covered; walking
      through an empty part of the map no longer redraws the shadows every frame.
   S3 BOUNCE LIGHT is worked out every 2nd frame (it is soft light that changes slowly).
   S4 SOLDIERS off screen are skipped (they were always drawn: ragdolls move bones outside the model's bounds, so culling was
      off for every soldier; now it is off only while a body is falling).
   (A reflection-map cache per map was tried: no gain, the costly part is a one-time shader build.) */
const OS = { smallN: 0, on: true, keep: new WeakMap(), n: -1, sun: new Float64Array(6), forceT: 0, renders: 0, skips: 0, step: 4, why: '' };
/* ---------- S2 */
updateSunFollow = function () {
  if (!sun.target || !sun.castShadow) return;
  const st = OS.on ? OS.step : 0, R = Math.round((SHADOWQ[S.shadows] || SHADOWQ.high).R * clamp(S.shadowDist, 50, 200) / 100) + st, cam = sun.shadow.camera;
  if (R !== sunR) { sunR = R; cam.left = -R; cam.right = R; cam.top = R; cam.bottom = -R; cam.updateProjectionMatrix && cam.updateProjectionMatrix(); }
  const texel = (2 * R) / (sun.shadow.mapSize.x || 2048), sx = st ? Math.round(camera.position.x / st) * st : camera.position.x, sz = st ? Math.round(camera.position.z / st) * st : camera.position.z;
  const cx = Math.round(sx / texel) * texel, cz = Math.round(sz / texel) * texel;
  sun.target.position.set(cx, 0, cz); sun.position.set(cx + SUN_POS.x, SUN_POS.y, cz + SUN_POS.z);
  sun.target.updateMatrixWorld();
};
/* ---------- S1 */
function osChanged() {
  if (!sun.shadow.map) return 'new map';
  const s = OS.sun, p = sun.position, c = sun.shadow.camera;
  if (s[0] !== p.x || s[1] !== p.y || s[2] !== p.z || s[3] !== c.right || s[4] !== sun.shadow.mapSize.x || s[5] !== sun.target.position.x + sun.target.position.z * 7) { s.set([p.x, p.y, p.z, c.right, sun.shadow.mapSize.x, sun.target.position.x + sun.target.position.z * 7]); return 'sun or box'; }
  const R = c.right + 3, tx = sun.target.position.x, tz = sun.target.position.z; let n = 0, why = '', small = false, cd = Infinity;
  scene.traverseVisible(o => {
    if (why || !o.castShadow || !(o.isMesh || o.isPoints)) return; n++;
    const e = o.matrixWorld.elements;
    if (o.isSkinnedMesh) { if (Math.abs(e[12] - tx) < R && Math.abs(e[14] - tz) < R) cd = Math.min(cd, Math.hypot(e[12] - camera.position.x, e[14] - camera.position.z)); return; }
    let k = OS.keep.get(o); const iv = o.isInstancedMesh ? o.instanceMatrix.version * 7919 + o.count : 0;
    if (!k) { k = new Float64Array(8); OS.keep.set(o, k); k[7] = NaN; }
    if (k[0] !== e[12] || k[1] !== e[13] || k[2] !== e[14] || k[3] !== e[0] || k[4] !== e[2] || k[5] !== e[5] || k[6] !== e[8] || k[7] !== iv) { k.set([e[12], e[13], e[14], e[0], e[2], e[5], e[8], iv]);
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const sc = Math.hypot(e[0], e[1], e[2]); if (!o.isInstancedMesh && g.boundingSphere.radius * sc < 0.75) { small = true; return; } why = 'moved'; OS.what = o; }
  });
  if (why) return why;
  if (n !== OS.n) { OS.n = n; return 'casters'; }
  if (cd < Infinity) return cd > 15 ? 'charFar' : 'character';
  return small ? 'small' : '';
}
{ const sm = renderer.shadowMap, _osSm = sm.render.bind(sm);
  sm.render = function (lights) {
    if (!lights || !lights.length) return _osSm.apply(null, arguments);
    if (OS.on && sm.enabled && (sm.autoUpdate || sm.needsUpdate)) {
      const why = osChanged(); OS.forceT++;
      if ((!why || (why === 'small' && (++OS.smallN & 3)) || (why === 'charFar' && (++OS.smallN & 1)) || (why === 'character' && osCharHalf() && (++OS.chN & 1))) && OS.forceT < 60) { OS.skips++; sm.needsUpdate = false; return; }
      OS.forceT = 0; OS.why = why || 'refresh';
    }
    OS.renders++; return _osSm.apply(null, arguments);
  }; }
/* 1.2.215: soldiers near you redraw the sun shadow every 2nd frame below ULTRA (was every frame) */
function osCharHalf() { let t = S.quality; try { if (t === 'auto') t = AUTO_TIER; } catch (e) {} return !/ultra/.test(String(t)); }
OS.chN = 0;
/* ---------- S3 */
{ const _osMore = GP.morePasses;
  GP.morePasses = (f, X) => { if (S.ssgi && !GR.photo && GR.gi && GR.giOk && (GR.frame & 1)) { GR.frame++; const s = S.ssgi; S.ssgi = false; try { _osMore(f, X); } finally { S.ssgi = s; } f.giT.value = GR.gi.texture; f.giK.value = 0.9; return; }
    _osMore(f, X); GR.giOk = !!S.ssgi; }; }
{ const _osT = grTargets; grTargets = function () { const g = GR.gi; const r = _osT.apply(this, arguments); if (GR.gi !== g) GR.giOk = false; return r; }; }
/* ---------- S4 */
function osSkins() {
  for (const e of enemies) { const g = e.group; if (!g) continue; let sk = e.osSkin; if (sk === undefined) { sk = e.osSkin = g.getObjectByName('skin') || null; if (sk && sk.geometry) sk.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.4); } if (sk) sk.frustumCulled = OS.on; }
  for (const d of dying) { const sk = d.e && d.e.osSkin; if (sk) sk.frustumCulled = false; }
}
{ const _osTick = tick; tick = function () { const r = _osTick.apply(this, arguments); try { osSkins(); } catch (e) {} return r; }; }
