/* ================================================================== 1.2.214 NO MORE FREEZES MID-MATCH ("extreme lag and stuttering")
   three.js builds a shader the first time a material is drawn with the scene's lights. On Windows (ANGLE / Direct3D) each one is a
   freeze of tens to hundreds of milliseconds. Measured in a scripted match (test/_comp.js) 17 were built in the middle of play:
   the first bullet's rubble chips, the first grenade (4: body, spoon, pin, and the same again in your hand), the sticky grenade's
   LED, a stun, glass and litter, the first crater, your own gun in the world (mag drop, killcam) ...
   Now all of them are built when the map loads, behind the loading screen (renderer.compile builds hidden objects too). */
const W214 = { n: 0, ms: 0 };
function w214Warm() {
  if (window.W214_OFF || typeof renderer === 'undefined') return; const t0 = performance.now(), tmp = [];
  const put = (o, sc) => { if (o && !o.parent) { sc.add(o); tmp.push(o); } };
  // lazily made effect pools: make them now (each init adds its own mesh to the scene, as it would on first use)
  const keep = {};
  for (const [fn, get] of [['p89bRubbleInit', () => P89B.rubble], ['p89bLitterInit', () => P89B.litter], ['p90RubbleInit', () => P90.rub], ['p84bShardInit', () => P84B.shards],
    ['p88cShardsInit', () => P88C.sh], ['p88cDropsInit', () => P88C.drops], ['p88bPrintsInit', () => P88B.prints], ['gxPrintsInit', () => GX.prints]]) {
    try { let o = null; try { o = get(); } catch (e) {} if (!o) { if (typeof window[fn] === 'function') window[fn](); continue; } put(o, scene); } catch (e) {}
  }
  try { if (typeof p90CraterMat === 'function') { const g = new THREE.PlaneGeometry(1, 1), m = new THREE.Mesh(g, p90CraterMat(0)); m.receiveShadow = true; put(m, scene); keep.g = g; } } catch (e) {}
  // the grenades / gadgets / knife: in the world and in your hand (the hand's scene has other lights = other shaders)
  try { if (typeof UT_KL !== 'undefined' && typeof utMake === 'function') for (const k of UT_KL) { const a = utMake(k), b = utMake(k); if (a) put(a, scene); if (b) put(b, vmScene); }
    if (typeof utGlow === 'function') { put(utGlow(0xff3030), scene); put(utGlow(0xff3030), vmScene); } if (typeof utFlame === 'function') { put(utFlame(), scene); put(utFlame(), vmScene); } } catch (e) {}
  // your guns in the world scene (dropped mag, killcam, dropped gun)
  const back = w214Guns(), mdv = typeof MD !== 'undefined' && MD.g ? MD.g.visible : null; if (mdv) MD.g.visible = false;   // the menu room's 12 lights are not in the match
  try { renderer.compile(scene, camera); renderer.compile(vmScene, vmCamera); } catch (e) {} if (mdv) MD.g.visible = mdv;
  for (const o of tmp) if (o.parent) o.parent.remove(o);
  w214Back(back);
  if (keep.g) keep.g.dispose();
  W214.warmN = w214Lights(); W214.n++; W214.ms = Math.round(performance.now() - t0);
}
// the guns themselves are moved into the world scene for the compile and put back (a clone would copy their userData)
function w214Guns() { const back = []; try { if (typeof gunObjs !== 'undefined' && gunObjs) for (const u of gunObjs) if (u && u.isObject3D) { back.push([u, u.parent]); scene.add(u); } } catch (e) {} return back; }
function w214Back(back) { for (const [u, p] of back) { try { if (p) p.add(u); else if (u.parent) u.parent.remove(u); } catch (e) {} } }
const _w214Load = loadMap;
loadMap = function () { const r = _w214Load.apply(this, arguments); if (r !== false) try { w214Warm(); } catch (e) {} return r; };
const _w214Eq = equipClass;
equipClass = function () { const r = _w214Eq.apply(this, arguments); if (M && !window.W214_OFF) { const back = w214Guns(); try { renderer.compile(scene, camera); } catch (e) {} w214Back(back); } return r; };
// lights that the mode needs go in before the first frame, then everything is compiled again for that light count
function w214Lights() { const c = {}; scene.traverseVisible(o => { if (o.isLight) { const k = o.type + (o.castShadow ? 's' : ''); c[k] = (c[k] || 0) + 1; } }); return Object.keys(c).sort().map(k => k + c[k]).join(','); }
// pools and lamps add their lights in the first frames of a match (after the map loaded), and every light changes every shader:
// warm again (still under the loading screen) whenever the set of lights is not the one the warm-up was done with
const _w214Tick = tick;
tick = function (dt) { const r = _w214Tick.apply(this, arguments);
  try { if (M && G.state === 'playing' && !G.noRender && !window.W214_OFF && ((W214.ck = (W214.ck || 0) - 1) <= 0)) { W214.ck = G.holdT > 0 ? 5 : 30; if (w214Lights() !== W214.warmN && !((W214.late || 0) > 3)) { w214Warm(); W214.late = (W214.late || 0) + (G.holdT > 0 ? 0 : 1); } } } catch (e) {}
  return r; };
const _w214Start = startMatch;
startMatch = function () { W214.late = 0; try { if (typeof MD !== 'undefined' && MD.g) MD.g.visible = false; } catch (e) {} const r = _w214Start.apply(this, arguments);
  try {
    if (M && M.mode === 'snd' && typeof mqBombLight === 'function') { mqBombLight(); MQ.bombL.intensity = 0; } else if (typeof MQ !== 'undefined' && MQ.bombL && MQ.bombL.parent) MQ.bombL.parent.remove(MQ.bombL);
    if (w214Lights() !== W214.warmN) w214Warm(); } catch (e) {}
  return r; };
window.W214_GET = () => W214;
