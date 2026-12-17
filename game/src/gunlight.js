/* ================================================================== 1.2.196 THE GUN IS LIT BY THE WORLD
   Before, the gun in your hands had its own studio light (vmSun at a fixed spot) and reflected a generic sky picture, so it looked
   the same in a dark hallway as in full sun. Now:
   - vmSun comes from the real sun's direction in camera space (turn round and the light moves across the gun),
   - a ray toward the sun (5 a second) tells if you stand in shade: the sun on the gun fades to 12%,
   - indoors (gfxlight's roof test GL.indoor) the sky fill drops too, and the hemisphere colours follow the map's,
   - REFLECTIONS: a small cube picture of the world is taken where you stand (on spawn, after moving 5 m, every 4 s at most)
     and turned into the gun's reflection map (PMREM), so metal reflects the actual room, street or sky around you.
   Setting GUN LIGHTING (S.gunLight): 'live' = all of it, 'basic' = light + shade only (no reflection capture), 'off' = old studio. */
const GLT = { face: -1, on: true, vis: 1, visT: 1, rayT: 0, base: null, capT: 0, capPos: null, cube: null, cubeCam: null, pm: null, env: null, envOld: null, n: 0, dir: new THREE.Vector3(), q: new THREE.Quaternion(), rc: new THREE.Raycaster() };
function gltMode() { const m = (typeof S !== 'undefined' && S.gunLight) || 'auto'; if (m !== 'auto') return m;
  return /ultra/.test(S.quality || '') ? 'live' : 'basic'; }   // 1.2.214: reflections of the world only on ULTRA / ULTRA+ by default
function gltSunDir(out) {
  if (sun.target) out.copy(sun.position).sub(sun.target.position); else out.copy(sun.position);
  if (out.lengthSq() < 1e-6) out.set(-1, 2, 1); return out.normalize();
}
// in shade? one ray from the eye toward the sun over the world's colliders (meshes that bullets hit)
function gltShade() {
  try { const d = gltSunDir(GLT.dir); GLT.rc.set(camera.position, d); GLT.rc.far = 80; GLT.rc.near = 0.3;
    const h = GLT.rc.intersectObjects(wallMeshes, false); for (const x of h) { const m = x.object;
      const mt = m.material; if (mt && (mt.transparent && mt.opacity < 0.6)) continue; return 0; } } catch (e) {}
  return 1;
}
// the cube capture of the world at the eye. 1.2.214: one cube face a frame (it drew the whole map 6 times in ONE frame, plus the
// blur: a hitch every few seconds while you moved), only what is within 45 m, then the blur on a frame of its own.
function gltCapture() { if (GLT.face == null || GLT.face < 0) { GLT.face = 0; GLT.capPos = camera.position.clone(); GLT.capT = 6; } }
function gltCapStep() {
  if (!GLT.cube) { GLT.cube = new THREE.WebGLCubeRenderTarget(96, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    GLT.cube.texture.encoding = THREE.sRGBEncoding; GLT.cubeCam = new THREE.CubeCamera(0.15, 45, GLT.cube); GLT.pm = new THREE.PMREMGenerator(renderer); GLT.pm.compileCubemapShader(); }
  const cc = GLT.cubeCam, i = GLT.face;
  if (i < 6) { if (i === 0) { cc.position.copy(GLT.capPos); cc.updateMatrixWorld(true); } const cam = cc.children[i]; cam.layers.mask = camera.layers.mask;
    const sh = renderer.shadowMap.autoUpdate, oldRT = renderer.getRenderTarget(), gm = GLT.cube.texture.generateMipmaps; renderer.shadowMap.autoUpdate = false;
    GLT.cube.texture.generateMipmaps = i === 5 && gm;
    try { renderer.setRenderTarget(GLT.cube, i); renderer.render(scene, cam); } finally { GLT.cube.texture.generateMipmaps = gm; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(oldRT); }
    GLT.face++; return; }
  GLT.face = -1;
  const rt = GLT.pm.fromCubemap(GLT.cube.texture);
  if (GLT.env) GLT.env.dispose(); GLT.env = rt; vmScene.environment = rt.texture; GLT.n++;
}
function gltRestore() {
  if (GLT.base) { vmSun.position.copy(GLT.base.pos); vmSun.intensity = GLT.base.sunI; vmHemi.intensity = GLT.base.hemiI; GLT.base = null; }
  if (GLT.env) { try { if (typeof envTex !== 'undefined' && envTex) vmScene.environment = envTex; } catch (e) {} GLT.env.dispose(); GLT.env = null; }
  GLT.capPos = null; try { initGunShaderLights(); } catch (e) {}
}
function gltTick(dt) {
  const mode = gltMode(), live = M && G.state === 'playing' && !G.noRender && mode !== 'off';
  if (!live) { if (GLT.base && (!M || mode === 'off')) gltRestore(); return; }
  if (!GLT.base) GLT.base = { pos: vmSun.position.clone(), sunI: vmSun.intensity, hemiI: vmHemi.intensity };
  // sun direction in camera space (the gun's scene has the camera at the origin looking down -z)
  const d = gltSunDir(GLT.dir); GLT.q.copy(camera.quaternion).invert(); d.applyQuaternion(GLT.q); vmSun.position.copy(d).multiplyScalar(4);
  if ((GLT.rayT -= dt) <= 0) { GLT.rayT = 0.2; GLT.visT = gltShade(); }
  GLT.vis += (GLT.visT - GLT.vis) * Math.min(1, dt * 5);
  const ind = (typeof GL !== 'undefined' && GL.indoor) || 0, night = (typeof GL !== 'undefined' && GL.night) || 0;
  vmSun.intensity = GLT.base.sunI * (0.12 + 0.88 * GLT.vis) * (1 - 0.3 * ind);
  vmHemi.color.copy(hemi.color); vmHemi.groundColor.copy(hemi.groundColor);
  vmHemi.intensity = GLT.base.hemiI * (1 - 0.5 * ind) * (1 - 0.3 * night) * (0.85 + 0.15 * GLT.vis);
  try { initGunShaderLights(); } catch (e) {}
  if (mode === 'live') { GLT.capT -= dt;
    const far = !GLT.capPos || GLT.capPos.distanceTo(camera.position) > 5;
    if (GLT.face >= 0) { try { gltCapStep(); } catch (e) { GLT.face = -1; GLT.capT = 30; } }
    else if (far && GLT.capT <= 0) try { gltCapture(); } catch (e) { GLT.capT = 30; } }
  else if (GLT.env) { try { if (typeof envTex !== 'undefined' && envTex) vmScene.environment = envTex; } catch (e) {} GLT.env.dispose(); GLT.env = null; GLT.capPos = null; }
}
const _gltTick = tick;
tick = function (dt) { const r = _gltTick.apply(this, arguments); try { gltTick(dt); } catch (e) {} return r; };
// a new map: take a new picture straight away (and the map's own env resets vmScene.environment)
const _gltLoad = loadMap;
loadMap = function () { const r = _gltLoad.apply(this, arguments); try { if (GLT.env) { GLT.env.dispose(); GLT.env = null; } GLT.capPos = null; GLT.capT = 0; GLT.base = null; GLT.face = -1; } catch (e) {} return r; };
// spawning: new spot, new picture
try { const _gltResp = respawnPlayer; respawnPlayer = function () { const r = _gltResp.apply(this, arguments); GLT.capPos = null; GLT.capT = 0; return r; }; } catch (e) {}
window.GLT_GET = () => GLT;
if (S.gunLight === undefined) S.gunLight = 'auto';
try { SCHEMA.GRAPHICS.push({ k: 'gunLight', t: 'seg', name: 'GUN LIGHTING', hint: 'Your gun takes its light from the real sun, darkens in shade and indoors, and reflects what is around you. BASIC skips the reflections', opts: [['auto', 'AUTO'], ['live', 'LIVE'], ['basic', 'BASIC'], ['off', 'OFF']] }); } catch (e) {}
