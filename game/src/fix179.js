/* ================================================================== 1.2.176 KILLCAM FIX (owner: "the kill cam still looks funny and not right")
   - the KILLED BY card: pro163c / solplus3 set .kc-card{position:relative}, which threw it to the top of the screen as a
     full-width 4:1 block (1600x400) and the killer picture (150% of that) hung off the top: only the legs showed.
     It is a small card at the bottom again; the soldier picture stands on its right edge, head and all.
   - the killer stands still and aims at where you went down for the whole killcam (the game kept running his AI: he
     turned away, lowered the gun or walked off); no spawn-shield bubble on him.
   - the camera sits further back and higher over his shoulder (his head no longer fills a third of the screen).
   - the match HUD (crosshair, ammo, streaks, minimap...) is hidden while the killcam plays. */
const FX179 = { on: false };
killcamView = function (dc, k) {
  const e = dc.killer;
  if (!dc.kcPos) { const g = e.group; dc.kcPos = { x: g.position.x, y: g.position.y, z: g.position.z }; }
  fx179Pin(e, dc);
  e.rig.head.getWorldPosition(_dcK);
  _kcF.set(dc.E.x - _dcK.x, 0, dc.E.z - _dcK.z); const dist = _kcF.length() || 1; _kcF.divideScalar(dist);
  const side = new THREE.Vector3(-_kcF.z, 0, _kcF.x);
  const back = 2.05 - 0.35 * dcEase(Math.min(1, k * 1.4));   // a slow push in
  _kcP.copy(_dcK).addScaledVector(_kcF, -back).addScaledVector(side, -0.82); _kcP.y += 0.42;
  // never through a wall behind him
  _dcA.subVectors(_kcP, _dcK); const len = _dcA.length(); _dcRay.set(_dcK, _dcA.normalize()); _dcRay.far = len;
  const hit = _dcRay.intersectObjects(wallMeshes, false)[0]; if (hit) _kcP.copy(_dcK).addScaledVector(_dcA, Math.max(0.35, hit.distance - 0.15));
  camera.position.copy(_kcP);
  kcYou(dc);
  // look between his gun and where you were, so he and his shot are both in the picture
  _dcL.set(dc.E.x, dc.E.y - 0.45 - 0.5 * Math.min(1, k * 1.5), dc.E.z);
  _dcL.lerp(_dcK, 0.12);
  camera.lookAt(_dcL);
  camera.fov = baseFov * (1 - 0.28 * dcEase(Math.min(1, k * 1.6)) * Math.min(1, dist / 18)); camera.updateProjectionMatrix();
};
function fx179Pin(e, dc) {
  if (!e || !e.group || !dc.kcPos) return;
  const g = e.group; g.position.set(dc.kcPos.x, dc.kcPos.y, dc.kcPos.z);
  g.rotation.y = Math.atan2(dc.E.x - g.position.x, dc.E.z - g.position.z);
  e.aim = 1; e.flinch = 0; e.pauseT = 1; e.lookYaw = null;
  if (e.p8b) e.p8b.visible = false;
}
// the bots' loop runs after the death cam each frame: pin him again right before he is posed, and pose him standing still
{ const _ae = animEnemy; animEnemy = function (e, dt, sp) {
    const dc = G.dc;
    if (dc && dc.kcT > 0 && dc.killer === e && G.state === 'deathcam') { fx179Pin(e, dc); return _ae.call(this, e, dt, 0); }
    return _ae.apply(this, arguments);
}; }
{ const _sd = startDeathCam; startDeathCam = function () {
    const r = _sd.apply(this, arguments);
    try { if (G.dc && G.dc.killer && G.dc.kcT > 0) { const g = G.dc.killer.group; G.dc.kcPos = { x: g.position.x, y: g.position.y, z: g.position.z }; fx179Pin(G.dc.killer, G.dc); } } catch (e) {}
    return r;
}; }
(function fx179Loop() {
  try { const kc = document.getElementById('killcam'); const on = !!(kc && !kc.classList.contains('hide') && kc.classList.contains('kcv') && G.state === 'deathcam');
    if (on !== FX179.on) { FX179.on = on; document.body.classList.toggle('fx179kc', on); } } catch (e) {}
  requestAnimationFrame(fx179Loop);
})();
(() => { const s = document.createElement('style'); s.textContent = `
#killcam .kc-card{position:absolute!important;left:50%;top:auto;bottom:calc(9vh + 26px);transform:translateX(-50%);width:auto;max-width:min(760px,92vw);box-sizing:border-box}
#killcam .kc-card.bn{aspect-ratio:auto;min-height:104px;min-width:440px}
#killcam .kc-card .kc-sol{height:190%;bottom:0;right:6px;max-height:44vh}
body.fx179kc #hud,body.fx179kc #cross,body.fx179kc #tacTop,body.fx179kc #tacHp,body.fx179kc #tacAmmo,body.fx179kc #hcCmp,body.fx179kc #p9Kf{visibility:hidden!important}
body.fx179kc #p9Rs{bottom:auto!important;top:calc(9vh + 18px)!important}
`; document.head.appendChild(s); })();
window.FX179_GET = () => FX179;
// the spawn-shield bubble is redrawn every frame by polish162: never on the killer while the killcam plays
{ const _pb = p8Bubble; p8Bubble = function (e, k) { const dc = G.dc; if (dc && dc.kcT > 0 && dc.killer === e && G.state === 'deathcam') { if (e.p8b) e.p8b.visible = false; return; } return _pb.apply(this, arguments); }; }
