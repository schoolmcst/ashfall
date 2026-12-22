/* ================================================================== 1.2.219 the CROSSBOW and THE BONG, modelled in Blender (hq/guns_f.py)
   They were a handful of plain boxes until now. This file gives them their own materials (glass that thickens at the edges, water,
   bud, ember, string, carbon), prints the maker's leaf on the beaker, and moves the crossbow: the bow is modelled twice (drawn /
   let go), a shot lets it go, a reload pulls the string back with the left hand. The bolt and the shell in flight are the same
   models. window.BB_GET for tests. */
const BB = { str: null, t: 0 };
{ const _bbMats = armoryMats; armoryMats = function () {
  const r = _bbMats.apply(this, arguments); if (VM.bglass) return r;
  const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: 0, roughness: 0.6 }, o));
  // glass: nearly clear head-on, solid and bright at the edges, both walls drawn
  const glass = (c, a0, a1, o) => { const m = std(c, Object.assign({ roughness: 0.05, transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 1.1 }, o));
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `{ float bbF = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.0); gl_FragColor.a = clamp(mix(${a0.toFixed(2)}, ${a1.toFixed(2)}, bbF) + dot(reflectedLight.directSpecular, vec3(0.3)), 0.0, 1.0); }\n#include <tonemapping_fragment>`); };
    m.customProgramCacheKey = () => 'bbglass' + a0 + '_' + a1; return m; };
  VM.bglass = glass(0xbfeee0, 0.12, 0.8); VM.gglass = glass(0x0b7a38, 0.6, 0.96, { envMapIntensity: 0.9 }); VM.bwater = glass(0x1f7f70, 0.42, 0.75, { roughness: 0.08 });
  VM.bshell = std(0x2f9a22, { roughness: 0.12, emissive: new THREE.Color(0x1f8a12).convertSRGBToLinear(), emissiveIntensity: 0.35 });
  VM.bud = std(0x47701f, { roughness: 0.95 }); VM.ember = std(0xff5a1c, { emissive: new THREE.Color(0xff4a0c), emissiveIntensity: 2.2, roughness: 0.8 });
  VM.cord = std(0x86693f, { roughness: 0.95 }); VM.string = std(0x2c8a2a, { roughness: 0.75 }); VM.carbon = std(0x1c1e21, { roughness: 0.34, metalness: 0.25 }); VM.vane = std(0x46d420, { roughness: 0.5, emissive: new THREE.Color(0x0c3a05), emissiveIntensity: 0.3 });
  return r; }; }
let _bbLeaf = null;
function bbLeafTex() {
  if (_bbLeaf) return _bbLeaf; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const x = cv.getContext('2d'); x.translate(256, 262); x.fillStyle = '#eafff0';
  for (const [a, L, w] of [[0, 190, 30], [-0.62, 172, 27], [0.62, 172, 27], [-1.2, 126, 21], [1.2, 126, 21], [-1.85, 74, 14], [1.85, 74, 14]]) {   // seven fingers with toothed edges
    x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, 0); const n = 9, prof = t => Math.sin(Math.pow(t, 0.8) * Math.PI) * w;
    for (let i = 1; i <= n; i++) { const t = i / n; x.lineTo(prof(t - 0.4 / n) * 1.12 + 2, -L * (t + 0.02)); x.lineTo(prof(t) * 0.8, -L * (t - 0.015)); }
    x.lineTo(0, -L - 6); for (let i = n; i >= 1; i--) { const t = i / n; x.lineTo(-prof(t) * 0.8, -L * (t - 0.015)); x.lineTo(-prof(t - 0.4 / n) * 1.12 - 2, -L * (t + 0.02)); } x.closePath(); x.fill(); x.restore(); }
  x.fillRect(-3, -4, 6, 74); x.font = '700 62px Rajdhani, "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('STASH GLASS', 0, 142); x.font = '600 30px Rajdhani, Arial, sans-serif'; x.fillText('BLOWN IN THE BACK ROOM', 0, 184);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return (_bbLeaf = t);
}
function bbLabel(g) {   // printed on the left of the beaker, following the cone
  const nu = 14, nv = 8, z0 = 0.084, z1 = 0.156, R = z => 0.0423 + (z - 0.084) * 0.252 + 0.0007, P = [], N = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, z = z0 + (z1 - z0) * u, r = R(z), a = Math.PI - 0.2 - (v - 0.5) * 0.074 / 0.0515; P.push(Math.cos(a) * r, 0.05 + Math.sin(a) * r, z); N.push(Math.cos(a), Math.sin(a), -0.2); U.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  if (!VM.bbLabel) VM.bbLabel = new THREE.MeshStandardMaterial({ map: bbLeafTex(), transparent: true, depthWrite: false, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  const m = new THREE.Mesh(geo, VM.bbLabel); m.renderOrder = 5; m.name = 'bbLabel'; m.userData.att = 1; g.add(m);
}
{ const _bbGun = hqGun; hqGun = function (def) {
  const g = _bbGun.apply(this, arguments); if (def.id !== 'crossbow' && def.id !== 'bongcannon') return g;
  const u = g.userData, child = n => g.children.find(c => c.name === n) || null;
  g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m === VM.bwater) { o.renderOrder = 1; o.castShadow = false; } else if (m === VM.gglass) { o.renderOrder = 2; } else if (m === VM.bglass) { o.renderOrder = 3; o.castShadow = false; } });
  if (def.id === 'crossbow') { u.bowc = child('bowc'); u.bowd = child('bowd'); if (u.bowd) u.bowd.visible = false; }
  else { try { bbLabel(g); } catch (e) { BB.err = String(e); } }
  return g; }; }
// the crossbow's string: snaps forward with the shot, pulled back by the left hand in the reload
const BB_REST = -0.281, BB_LATCH = -0.0425;
function bbStringPull(g, k) {   // two lines from the wheels to the hand; k 0 = at rest .. 1 = on the latch
  let s = g.userData.bbStr;
  if (!s) { s = g.userData.bbStr = new THREE.Group(); s.name = 'bbStr'; const geo = new THREE.CylinderGeometry(0.0018, 0.0018, 1, 8); for (let i = 0; i < 2; i++) s.add(new THREE.Mesh(geo, VM.string)); g.add(s); }
  const z = BB_REST + (BB_LATCH - BB_REST) * k, cx = 0.2 - 0.029 * k, cz = -0.281 + 0.0378 * k;
  s.children.forEach((m, i) => { const sx = i ? 1 : -1, dx = sx * cx, dz = cz - z, L = Math.hypot(dx, dz); m.position.set(dx / 2, 0.0219, z + dz / 2); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UPV, _bbV.set(dx / L, 0, dz / L)); });
  s.visible = true; return z;
}
const _bbV = new THREE.Vector3();
function bbBowPose(g, w) {
  const u = g.userData; if (!u.bowc || !u.bowd) return;
  let drawn = w.ammo > 0, pull = -1;
  if (G.reloading) { const p = clamp(1 - G.reloadT / (G.reloadDur || w.reload), 0, 1); if (w.ammo > 0 || p > 0.44) drawn = true; else { drawn = false; if (p > 0.16) pull = smooth(0.18, 0.44, p); } }
  u.bowc.visible = drawn || pull > 0.6; u.bowd.visible = !u.bowc.visible;
  const lines = pull < 0; for (const b of [u.bowc, u.bowd]) for (const m of b.children[0] ? b.children[0].children : []) if (m.material === VM.string || m.material === VM.cord) m.visible = lines;
  if (pull >= 0) { const z = bbStringPull(g, pull); if (u.handL) u.handL.position.set(0.0, 0.052, z + 0.02); } else if (u.bbStr) u.bbStr.visible = false;
  if (G.reloading && viewmodel) { const a = Math.sin(clamp(1 - G.reloadT / (G.reloadDur || w.reload), 0, 1) * Math.PI); viewmodel.position.y += a * 0.105; viewmodel.position.x -= a * 0.06; viewmodel.rotation.x += a * 0.2; viewmodel.rotation.z -= a * 0.1; }   // kept up where you see the string come back
  if (G.reloading && u.rocket) { const p = clamp(1 - G.reloadT / (G.reloadDur || w.reload), 0, 1), a = 1 - smooth(0.52, 0.8, p); u.rocket.visible = p > 0.52; u.rocket.position.set(-0.05 * a, 0.03 * a, -0.16 * a); if (u.handL && p > 0.5 && p < 0.86) u.handL.position.set(-0.01 - 0.05 * a, 0.045 + 0.03 * a, -0.2 - 0.14 * a); }
  else if (u.rocket) u.rocket.position.set(0, 0, 0);
}
{ const _bbVm = animateViewmodel; animateViewmodel = function (dt) {
  const r = _bbVm.apply(this, arguments);
  try { const w = WEAPONS[G.cur], g = gunObjs[G.cur]; if (w && g && w.def) { BB.t += dt || 0;
    if (w.def.id === 'crossbow') bbBowPose(g, w);
    else if (w.def.id === 'bongcannon' && VM.ember) VM.ember.emissiveIntensity = 1.6 + Math.sin(BB.t * 3.1) * 0.35 + Math.sin(BB.t * 7.7) * 0.2 + 5 * Math.max(0, 1 - (G.shotT || 9) * 1.6);   // glows up as it is hit
  } } catch (e) { BB.err = String(e); }
  return r; }; }
// what flies is what was loaded; and a crossbow has no muzzle flash
{ const _bbLp = launchProjectile; launchProjectile = function (w, u) {
  const n = grenadesInFlight.length, r = _bbLp.apply(this, arguments);
  try { if ((w.proj === 'bolt' || w.proj === 'stink') && grenadesInFlight.length > n && u && u.rocket && u.hq) {
    const f = grenadesInFlight[grenadesInFlight.length - 1], src = u.rocket.children[0], c = src && src.clone(); if (c) {
      c.traverse(o => { o.userData = {}; o.visible = true; }); if (w.proj === 'bolt') c.position.set(0, -0.022, 0.26);
      f.m.geometry = BB.none || (BB.none = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3))); f.m.castShadow = false; f.m.add(c); }
    if (w.proj === 'bolt') { u.flash.visible = false; G.flashT = 0; }
  } } catch (e) { BB.err = String(e); }
  return r; }; }
window.BB_GET = () => BB;
