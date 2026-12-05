/* ================================================================== polish162: gameplay feel + performance (1.2.162)
   16 SPAWN SHIELD you can see: bots with e.spawnProt wear a faint green bubble (one shared fresnel material, P8.bub on
      e.group, faded with the time left); your own shows as a green edge shimmer + SPAWN SHIELD bar under the crosshair.
      Not shown for the finisher's lock (G.finT).
   17 BOT SMOOTHING lives in match.js updateBots (smoothed walk direction, slower idle turning, side-step picks the open side).
   18 CAMERA FEEL (setting S.camFeel, on by default; needs VIEW BOB on): an updatePlayer wrapper adds a lean into strafes,
      a little side sway while sprinting and a camera dip on hard landings (G.landT, set by game1.js).
   19 FIRST FIGHT WARM-UP: a warmShaders wrapper also draws the kill-feed gun pictures (gunThumb) for your guns and the
      bots' guns while the loading screen is up and compiles the scene again once the bots are in.
   20 CLEANUP BETWEEN MATCHES: a leaveGame wrapper frees geometry/materials/textures of things that left the scene
      (p8Sweep: corpses, decals, effects held in the pools are kept) and clears the cached kill-feed lookups.
   window.P8_GET for tests. */
const P8 = { bub: null, mat: null, lean: 0, sway: 0, dip: 0, shEl: null, warmQ: [], swept: 0, freed: 0 };
if (S.camFeel === undefined) S.camFeel = true;
try { DEFAULTS.camFeel = true; } catch (e) {}
try { const L = SCHEMA.GAMEPLAY || SCHEMA.VIDEO; const i = L.findIndex(it => it.k === 'bob'); L.splice(i >= 0 ? i + 1 : L.length, 0, { t: 'toggle', k: 'camFeel', name: 'CAMERA FEEL', hint: 'Lean into strafes, sway while sprinting, dip on hard landings (needs VIEW BOB)' }); } catch (e) {}

/* ---------- 16 spawn shield */
function p8Mat() {
  if (P8.mat) return P8.mat;
  P8.mat = new THREE.ShaderMaterial({
    uniforms: { k: { value: 1 }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 w = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); vY = position.y; gl_Position = projectionMatrix * w; }',
    fragmentShader: 'uniform float k; uniform float t; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float band = 0.5 + 0.5 * sin(vY * 18.0 - t * 5.0); gl_FragColor = vec4(vec3(0.35, 1.0, 0.55) * (f * 0.9 + band * f * 0.5), (f * 0.85 + 0.04) * k); }'
  });
  P8.mat.toneMapped = false; return P8.mat;
}
const P8_GEO = new THREE.SphereGeometry(1, 20, 14);
function p8Bubble(e, k) {
  if (!e.p8b) { const m = new THREE.Mesh(P8_GEO, p8Mat().clone()); m.scale.set(0.62, 1.05, 0.62); m.position.y = 0.98; m.renderOrder = 5; m.frustumCulled = true; m.castShadow = false; e.p8b = m; e.group.add(m); }
  e.p8b.visible = k > 0.01; e.p8b.material.uniforms.k.value = k; e.p8b.material.uniforms.t.value = (typeof NOW !== 'undefined' ? NOW : performance.now() / 1000);
}
function p8ShieldTick() {
  const live = inMatch() && M.def;
  for (const e of enemies) {
    const sp = live && !e.zombie && !e.net && e.spawnProt > 0 ? e.spawnProt : 0;
    if (sp > 0) p8Bubble(e, Math.min(1, sp / 0.5)); else if (e.p8b && e.p8b.visible) e.p8b.visible = false;
  }
  const mine = live && G.state === 'playing' && G.spawnProt > 0 && !(G.finT > 0) && M.mode !== 'zomb';
  document.body.classList.toggle('p8sh', !!mine);
  if (mine) { const b = $('p8ShBar'); if (b) b.style.width = clamp(G.spawnProt / 1.5, 0, 1) * 100 + '%'; }
}

/* ---------- 18 camera feel */
const _p8Up = updatePlayer;
updatePlayer = function (dt) {
  const r = _p8Up.apply(this, arguments);
  try {
    if (!S.camFeel || !S.bob || G.state !== 'playing' || (typeof VH !== 'undefined' && VH.me) || P.mantle) { P8.lean *= 0.8; P8.sway = 0; return r; }
    const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), side = (P.vx || 0) * rx + (P.vz || 0) * rz, hs = Math.hypot(P.vx || 0, P.vz || 0);
    const aim = 1 - (G.ads || 0) * 0.8, sprint = r && r.sprint;
    P8.lean += (-side / 6 * 0.014 * aim - P8.lean) * Math.min(1, dt * 6);
    const swayT = sprint && P.onGround ? Math.cos(P.bob) * 0.018 * Math.min(1, hs / 6) : 0;
    P8.sway += (swayT - P8.sway) * Math.min(1, dt * 12);
    P8.dip = G.landT > 0 ? Math.sin(G.landT * Math.PI) * G.landT * 0.07 : 0;
    camera.rotation.z += P8.lean; camera.position.x += rx * P8.sway; camera.position.z += rz * P8.sway; camera.position.y -= P8.dip;
    camera.rotation.x -= P8.dip * 0.35;
  } catch (e) {}
  return r;
};

/* ---------- 19 first fight warm-up */
const _p8Warm = warmShaders;
warmShaders = function () {
  const r = _p8Warm.apply(this, arguments);
  try {
    const ids = new Set(); try { const c = activeClass(); ids.add(c.p); ids.add(c.s); } catch (e) {}
    for (const e of enemies) if (e.gunId) ids.add(e.gunId);
    P8.warmQ = [...ids].filter(id => ARM[id] && !THUMB.cache[thumbKey(id)]);
    setTimeout(() => { try { if (G.holdT > 0) renderer.compile(scene, camera); } catch (e) {} }, 1500);
  } catch (e) {}
  return r;
};
function p8WarmTick() {
  if (!P8.warmQ.length || !(G.loadT > 0)) return;
  const id = P8.warmQ.shift(); if (THUMB.cache[thumbKey(id)]) return;
  try { if (!THUMB.q.includes(id)) THUMB.q.unshift(id); thumbOne(); } catch (e) {}
}

/* ---------- 20 cleanup between matches */
function p8Dispose(o) {
  let n = 0;
  o.traverse(x => {
    if (x.isSkinnedMesh || x.userData && (x.userData.keep || x.userData.shared)) return;
    if (x.geometry && !x.geometry.p8keep && x.geometry !== P8_GEO) { try { x.geometry.dispose(); n++; } catch (e) {} }
    const ms = Array.isArray(x.material) ? x.material : x.material ? [x.material] : [];
    for (const m of ms) if (m && m.p8own) { try { m.dispose(); n++; } catch (e) {} }
  });
  return n;
}
function p8Sweep() {
  let n = 0;
  // corpses left over from the match (the dying list is emptied by clearWorldState, the bodies are already out of the scene)
  for (const e of enemies) if (e.p8b) { try { e.p8b.material.dispose(); } catch (er) {} if (e.p8b.parent) e.p8b.parent.remove(e.p8b); e.p8b = null; n++; }
  P6 && (P6.arcs.forEach(a => a.el.remove()), P6.arcs.length = 0);
  try { P6_GUNBY = null; } catch (e) {}
  document.body.classList.remove('p8sh', 'p6low');
  P8.swept++; P8.freed += n; return n;
}
const _p8De = damageEnemy;
damageEnemy = function (e) { const r = _p8De.apply(this, arguments); if (r === true && e && e.p8b) { e.p8b.visible = false; if (e.p8b.parent) e.p8b.parent.remove(e.p8b); try { e.p8b.material.dispose(); } catch (er) {} e.p8b = null; } return r; };
const _p8Leave = leaveGame;
leaveGame = function () { const r = _p8Leave.apply(this, arguments); try { p8Sweep(); } catch (e) {} return r; };

const _p8Tick = tick;
tick = function (dt) { const r = _p8Tick.apply(this, arguments); try { p8ShieldTick(); p8WarmTick(); } catch (e) {} return r; };

(function p8Dom() {
  const hud = $('hud'); if (hud && !$('p8Sh')) hud.insertAdjacentHTML('beforeend', '<div id="p8Edge"></div><div id="p8Sh"><small>SPAWN SHIELD</small><div><i id="p8ShBar"></i></div></div>');
  const st = document.createElement('style'); st.id = 'p8Css';
  st.textContent = `
#p8Edge{position:absolute;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 90px 10px rgba(90,255,140,.35);transition:opacity .35s}
#p8Sh{position:absolute;left:50%;top:calc(50% + 70px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;opacity:0;transition:opacity .35s;pointer-events:none}
#p8Sh small{font-size:10px;letter-spacing:.35em;color:#9fffb8;text-shadow:0 1px 3px #000}#p8Sh div{width:120px;height:3px;background:rgba(255,255,255,.2)}#p8Sh i{display:block;height:100%;background:#7dff9a;box-shadow:0 0 6px #7dff9a}
body.p8sh #p8Edge{opacity:1;animation:p8shim 1.1s ease-in-out infinite}body.p8sh #p8Sh{opacity:1}
@keyframes p8shim{0%,100%{box-shadow:inset 0 0 90px 10px rgba(90,255,140,.28)}50%{box-shadow:inset 0 0 120px 18px rgba(90,255,140,.45)}}
`;
  document.head.appendChild(st);
})();
window.P8_GET = () => P8;
