/* ================================================================== MAP FLY-IN (1.2.155)
   After the lobby, before the round: the loading screen now clears early and the camera sweeps round the map from high
   up, then swoops down into your eyes as GO comes up. Letterbox bars, the map name + place, the mode and the teams
   (YOUR TEAM 6 VS 6 ENEMY / FREE FOR ALL · 8 PLAYERS) and the mode's goal. It only changes what is drawn while the
   match is already held (G.holdT, matchflow.js), so nothing about the match itself changes. Skipped in LAST TOKE (it
   has THE BONG HIT), HORDE, the campaign, the range and survival; any key or click skips it.
   FLY.on, FLY.t (seconds since matchHold). window.FLY_GET / FLY_AT(sec) holds the clock for pictures.
   ================================================================== */
const FLY = { on: false, t: 0, hold: null, skip: false, c: new THREE.Vector3(), l: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 70, k0: 0 };
const FLY_T = { SHOW: 0.9, SWOOP: 4.0, END: 4.85 };
function flyWanted() {
  if (window.FLY_OFF || !M || !M.def || G.noRender) return false;
  if (M.br || M.hh || M.ph || ['range', 'camp', 'surv', 'zomb', 'zombies'].includes(M.mode) || (typeof Z !== 'undefined' && Z.on)) return false;
  return true;
}
const _flyHold = matchHold;
matchHold = function () {
  const r = _flyHold.apply(this, arguments);
  try { FLY.on = flyWanted(); FLY.t = 0; FLY.skip = false; FLY.hold = null; FLY.a0 = Math.random() * Math.PI * 2; if (FLY.on) flyDom(); else flyHide(); } catch (e) { FLY.on = false; }
  return r;
};
function flyDom() {
  let o = $('flyOv'); if (!o) { o = document.createElement('div'); o.id = 'flyOv'; document.body.appendChild(o); }
  const m = MAPS[curMap] || {}, def = M.def, n = M.entries ? M.entries.length : 0;
  let teams;
  if (def.teams) { const mine = M.entries.filter(e => e.team === M.myTeam).length, them = n - mine; teams = `<b class="fy-us">YOUR TEAM</b><span>${mine} VS ${them}</span><b class="fy-them">ENEMY</b>`; }
  else teams = `<b class="fy-us">FREE FOR ALL</b><span>${n} PLAYERS</span>`;
  let goal = ''; try { goal = modeGoalText(); } catch (e) {}
  o.innerHTML = `<i class="fy-bar t"></i><i class="fy-bar b"></i><div class="fy-txt"><small>${(m.place || '').toUpperCase()}</small><h1>${(m.name || curMap).toUpperCase()}</h1><div class="fy-mode">${def.name.replace(/^ONLINE /, '')}</div><div class="fy-teams">${teams}</div><div class="fy-goal">${goal}</div></div><div class="fy-skip">ANY KEY TO SKIP</div>`;
  o.className = ''; o.style.display = 'none';
}
function flyHide() { document.body.classList.remove('flyOn'); const o = $('flyOv'); if (o) { o.style.display = 'none'; o.className = ''; } }
function flyEase(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
// where the camera is at time t
function flyPose(t) {
  const R = clamp(ARENA * 0.72, 20, 48), H = 7 + R * 0.24, u = clamp((t - FLY_T.SHOW) / (FLY_T.SWOOP - FLY_T.SHOW), 0, 1), a = FLY.a0 + u * 1.25;
  FLY.c.set(Math.sin(a) * R, H - u * 3, Math.cos(a) * R); FLY.l.set(0, 1.5, 0);
  const s = flyEase((t - FLY_T.SWOOP) / (FLY_T.END - FLY_T.SWOOP));
  if (s > 0) { const ey = (P.y || 0) + (P.eye || 1.7);
    FLY.c.lerp(FLY.p.set(P.x, ey, P.z), s); FLY.l.lerp(FLY.p.set(P.x - Math.sin(P.yaw) * 12, ey - Math.sin(P.pitch || 0) * 12, P.z - Math.cos(P.yaw) * 12), s); }
}
const _flyHoldU = updateHold;
updateHold = function (dt) {
  if (FLY.on) {
    FLY.t = FLY.hold != null ? FLY.hold : FLY.t + dt;
    if (FLY.skip && FLY.t < FLY_T.SWOOP) FLY.t = FLY_T.SWOOP;
    if (FLY.t >= FLY_T.SHOW) { hideLoadScreen(); const o = $('flyOv'); document.body.classList.add('flyOn'); if (o && o.style.display === 'none') { o.style.display = 'block'; requestAnimationFrame(() => o.classList.add('in')); } }
    if (FLY.t >= FLY_T.SWOOP - 0.3) { const o = $('flyOv'); if (o) o.classList.add('out'); }
    if (FLY.t >= FLY_T.END || !(G.holdT > 0) || G.state !== 'playing') { FLY.on = false; document.body.classList.remove('flyOn'); setTimeout(flyHide, 400); }
  }
  return _flyHoldU.apply(this, arguments);
};
const _flyRender = renderFrame;
renderFrame = function () {
  if (!(FLY.on && FLY.t >= FLY_T.SHOW && G.state === 'playing')) return _flyRender.apply(this, arguments);
  FLY.p0 = FLY.p0 || new THREE.Vector3(); FLY.p0.copy(camera.position); FLY.q.copy(camera.quaternion); const fov = camera.fov, vmv = typeof vmScene !== 'undefined' ? vmScene.visible : true;
  flyPose(FLY.t); camera.position.copy(FLY.c); camera.lookAt(FLY.l);
  const s = flyEase((FLY.t - FLY_T.SWOOP) / (FLY_T.END - FLY_T.SWOOP)), f = 58 + (fov - 58) * s; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld(true); if (typeof vmScene !== 'undefined') vmScene.visible = s > 0.92;
  try { return _flyRender.apply(this, arguments); }
  finally { camera.position.copy(FLY.p0); camera.quaternion.copy(FLY.q); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); if (typeof vmScene !== 'undefined') vmScene.visible = vmv; }
};
const _flyClear = clearMatch;
clearMatch = function () { FLY.on = false; flyHide(); return _flyClear.apply(this, arguments); };
addEventListener('keydown', () => { if (FLY.on && FLY.t >= FLY_T.SHOW) FLY.skip = true; }, true);
addEventListener('pointerdown', () => { if (FLY.on && FLY.t >= FLY_T.SHOW) FLY.skip = true; }, true);
(() => {
  const st = document.createElement('style');
  st.textContent = `body.flyOn #hud{visibility:hidden}#flyOv{position:fixed;inset:0;z-index:30;pointer-events:none;display:none}
#flyOv .fy-bar{position:absolute;left:0;right:0;height:11vh;background:#000;transition:transform .6s ease}#flyOv .fy-bar.t{top:0;transform:translateY(-100%)}#flyOv .fy-bar.b{bottom:0;transform:translateY(100%)}
#flyOv.in .fy-bar{transform:none}#flyOv.out .fy-bar.t{transform:translateY(-100%)}#flyOv.out .fy-bar.b{transform:translateY(100%)}
#flyOv .fy-txt{position:absolute;left:5vw;bottom:15vh;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.8);opacity:0;transform:translateX(-30px);transition:opacity .5s,transform .6s}
#flyOv.in .fy-txt{opacity:1;transform:none}#flyOv.out .fy-txt{opacity:0;transform:translateX(20px)}
#flyOv small{font-size:12px;letter-spacing:.4em;color:#bfe9a8}#flyOv h1{margin:2px 0 6px;font-size:clamp(38px,6vw,84px);letter-spacing:.08em;font-weight:900;line-height:1}
#flyOv .fy-mode{font-size:15px;letter-spacing:.3em;font-weight:700;color:#e8e8e8;border-left:3px solid #7fd16b;padding-left:10px;margin-bottom:10px}
#flyOv .fy-teams{display:flex;align-items:center;gap:12px;font-size:14px;letter-spacing:.2em}#flyOv .fy-teams span{color:#ddd;font-weight:700}
#flyOv .fy-us{color:#6fb6ff}#flyOv .fy-them{color:#ff9a4a}#flyOv .fy-goal{margin-top:8px;font-size:11px;letter-spacing:.14em;color:rgba(255,255,255,.7);max-width:46vw}
#flyOv .fy-skip{position:absolute;right:3vw;bottom:4vh;font-size:10px;letter-spacing:.24em;color:rgba(255,255,255,.55);opacity:0;transition:opacity .5s}#flyOv.in .fy-skip{opacity:1}#flyOv.out .fy-skip{opacity:0}`;
  document.head.appendChild(st);
})();
window.FLY_GET = () => FLY; window.FLY_AT = s => { FLY.hold = s; };
