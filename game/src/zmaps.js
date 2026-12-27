/* ================================================================== ZOMBIES MAPS
   A zombies map brings its own doors, permanent walls, upgrader spot and arrows, perk spots, wall guns, windows and story
   texts. zmapUse(id) swaps them in (in place: the rest of the zombies code reads ZDOORS, ZPERKS, ZS_CHAPTERS...).
   Since 1.2.224 there is one map, LULLABY LANE (its set is in hoodstory.js); a new map is one more ZMAPCFG entry. */
const ZMAP_LIST = ['lullaby'], ZMAP_FIRST = ZMAP_LIST[0];
const zmapIs = id => ZMAP_LIST.includes(id);
const zmCopy = o => JSON.parse(JSON.stringify(o));
const ZMAPCFG = {};
const zmapCfg = id => ZMAPCFG[id] || ZMAPCFG[ZMAP_FIRST];
const zmapStoryDone = id => zsDoneEver(zmapCfg(id).story.text.keyDone);
function zmapTapes(id) { try { return JSON.parse(localStorage.getItem(zmapCfg(id).story.text.keyTapes) || '[]').length; } catch (e) { return 0; } }
const zmSwap = (arr, src) => { arr.splice(0, arr.length, ...zmCopy(src)); };
const zmSet = (obj, src) => { for (const k of Object.keys(obj)) delete obj[k]; Object.assign(obj, zmCopy(src)); };
// put a map's zombies set in place (called before every zombies game is built)
function zmapUse(id) {
  if (!zmapIs(id)) return;
  const c = ZMAPCFG[id], s = c.story;
  zmSwap(ZDOORS, c.doors); ZDOORS.forEach((d, i) => { d.id = i; }); zmSwap(ZWALLS, c.walls); zmSwap(ZU_PATH, c.path); zmSet(ZU_SPOT, c.up); zmSwap(ZU_STRIPS, c.strips);
  for (const p of ZPERKS) if (c.perks[p.id]) p.at = zmCopy(c.perks[p.id]);
  zmSwap(ZS_CHAPTERS, s.chapters); zmSwap(ZS_SCENES, s.scenes); zmSwap(ZS_TAPES, s.tapes); zmSwap(ZS_INTRO, s.intro); zmSwap(ZS_END, s.end); zmSet(ZS_ROUNDS, s.rounds); zmSet(ZS_TEXT, s.text);
  zsLoadTapes();
}

/* ---------- light pool: the zombies maps have 40-80 lamps, candles, fires and glows. Every point light in the scene
   costs every lit pixel every frame, and adding or removing one recompiles every shader (a hitch). So in zombies only
   ZL_POOL real lights exist, never added or removed; each fraction of a second they take the place of the lamps that
   matter most near you (bright and close). The map's own lights stay as "virtual" lights: they keep flickering and the
   pool copies them. Lights made later (items, the boss) are adopted by a rescan. */
const ZL_POOL = 12;
const ZLP = { on: false, pool: [], virt: [], t: 0, scanT: 0 };
const zlpSkip = l => l === muzzleLight || l === enemyFlashLight || ZLP.pool.includes(l);
function zlpAdopt() {
  const found = [];
  scene.traverse(o => { if (o.isPointLight && !zlpSkip(o) && o.parent) found.push(o); });
  for (const l of found) { const par = l.parent; par.remove(l); ZLP.virt.push({ l, par, w: new THREE.Vector3() }); }
}
function zlpStart(n) {
  zlpStop();
  ZLP.pool = []; for (let i = 0; i < (n || zlPoolSize()); i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); scene.add(l); ZLP.pool.push(l); }
  ZLP.on = true; ZLP.n = n || 0; ZLP.map = curMap; ZLP.virt = []; zlpAdopt(); ZLP.t = 0; ZLP.scanT = 1; zlpAssign();
}
// 1.2.71: multiplayer maps get the pool too when they have more than 8 lamps (8 real lights, shadows every other frame)
function zlpMatch() {
  if (M && M.mode === 'zomb') return; let n = 0; scene.traverse(o => { if (o.isPointLight && o !== muzzleLight && o !== enemyFlashLight && !ZLP.pool.includes(o)) n++; });
  if (n > 8) zlpStart(S.perfMode ? 4 : 8); else zlpStop();
}
// give the lights back (the map may be reused by another mode) and remove the pool
function zlpStop() {
  if (!ZLP.on) return; ZLP.on = false; try { renderer.shadowMap.autoUpdate = true; } catch (e) {}
  if (ZLP.map === curMap) for (const v of ZLP.virt) if (v.par && !v.l.parent && (v.par !== scene || worldObjs.includes(v.l))) v.par.add(v.l);
  ZLP.virt = []; for (const l of ZLP.pool) scene.remove(l); ZLP.pool = [];
}
const zlpLive = o => { while (o) { if (o === scene) return true; o = o.parent; } return false; };
function zlpAssign() {
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, cand = [];
  for (let i = ZLP.virt.length - 1; i >= 0; i--) {
    const v = ZLP.virt[i]; if (!zlpLive(v.par)) { ZLP.virt.splice(i, 1); continue; }   // its object left the scene (an item picked up, a dead boss)
    v.par.updateWorldMatrix(true, false); v.w.copy(v.l.position).applyMatrix4(v.par.matrixWorld);
    const d2 = (v.w.x - cx) ** 2 + (v.w.y - cy) ** 2 * 1.5 + (v.w.z - cz) ** 2, R = (v.l.distance || 12) + 6;
    if (d2 > R * R * 4) continue;
    const D = v.l.distance || 12; v.score = Math.max(0.05, v.l.intensity) * D * D / (D * D + d2); cand.push(v);
  }
  cand.sort((a, b) => b.score - a.score);
  ZLP.pool.forEach((l, i) => { const v = cand[i]; l.userData.v = v || null; if (!v) { l.intensity = 0; return; } l.position.copy(v.w); l.color.copy(v.l.color); l.distance = v.l.distance; l.decay = v.l.decay; l.intensity = v.l.intensity; });
}
function zlpTick(dt) {
  if (!ZLP.on) return;
  try { const sm = renderer.shadowMap; sm.autoUpdate = false; ZLP.f = (ZLP.f || 0) + 1; if (ZLP.f % 2 === 0) sm.needsUpdate = true; } catch (e) {}   // shadows redrawn every other frame
  if ((ZLP.scanT -= dt) <= 0) { ZLP.scanT = 1; zlpAdopt(); }
  if ((ZLP.t -= dt) <= 0) { ZLP.t = 0.12; zlpAssign(); return; }
  for (const l of ZLP.pool) { const v = l.userData.v; if (v) { l.intensity = v.l.intensity; if (v.par !== scene) { v.par.updateWorldMatrix(true, false); l.position.copy(v.l.position).applyMatrix4(v.par.matrixWorld); } } }   // flicker, moving lights
}

/* ---------- #zbench: a zombies benchmark (used to measure a machine, e.g. a friend's Mac)
   #zbench[&map=lullaby][&r=http://127.0.0.1:8765]: starts a solo zombies game, opens every door, turns the
   power on, keeps 20 zombies coming, fires constantly and pans the camera. It measures OLD lighting (every lamp a real
   light) then NEW lighting (the light pool), 20 seconds each, and shows the numbers (and POSTs them to r if given). */
const ZB = { on: false };
function zbOpts() { const h = (location.hash || '').replace(/^#zbench&?/, ''), o = {}; for (const kv of h.split('&')) { const [k, v] = kv.split('='); if (k) o[k] = decodeURIComponent(v || ''); } return o; }
function zbStats(d) {
  const s = d.slice().sort((a, b) => a - b), n = s.length || 1, sum = s.reduce((a, b) => a + b, 0) || 1, worst = s.slice(Math.floor(n * 0.99));
  return { avgFps: +(n / sum * 1000).toFixed(1), low1Fps: +(worst.length / (worst.reduce((a, b) => a + b, 0) || 1) * 1000).toFixed(1), p95ms: +(s[Math.floor(n * 0.95)] || 0).toFixed(1), maxMs: +(s[n - 1] || 0).toFixed(1), frames: n, lights: (() => { let k = 0; scene.traverse(o => { if (o.isPointLight) k++; }); return k; })() };
}
function startZBench() {
  const o = zbOpts(), map = zmapIs(o.map) ? o.map : ZMAP_FIRST; ZB.on = true; ZB.o = o; ZB.res = { map, ua: navigator.userAgent, dpr: window.devicePixelRatio, gpu: (typeof gpuName === 'function' ? gpuName() : ''), settings: { quality: S.quality, shadows: S.shadows, renderScale: S.renderScale, dynRes: S.dynRes } };
  S.dynRes = false; try { applyPR(); } catch (e) {}
  ZL.net = 'solo'; ZL.map = map; ZV.enabled = false; startMatch('zomb', { map });
  setTimeout(zbSetup, 4000);
}
function zbSetup() {
  for (const d of ZDOORS) zdOpen(d.id, false);
  zsFlag('power');
  ZS.playing = true; Z.breakT = 1e9; Z.active = true; Z.toSpawn = 0;
  const sp = LAYOUT.hp[0]; Object.assign(P, { x: sp.x, z: sp.z, y: sp.y || 0 });
  const cv = renderer.domElement; ZB.res.resolution = `${cv.width}x${cv.height}`;
  zbPhase('old');
}
function zbFill() {
  const pts = zdSpawnPts().filter(p => { const d = Math.hypot(p.x - P.x, p.z - P.z); return d > 7 && d < 22 && Math.abs(p.y - P.y) < 1; });
  while (enemies.filter(e => e.zombie).length < 20 && pts.length) { const p = pts[(Math.random() * pts.length) | 0]; const e = makeZombie(p.x, p.z, p.y); e.kind = 'walk'; e.speed = 1.2; }
}
function zbPhase(name) {
  if (name === 'old') zlpStop(); else zlpStart();
  showBanner('ZOMBIES BENCHMARK', name === 'old' ? 'old lighting · 20 seconds · hands off' : 'new lighting · 20 seconds · hands off');
  const d = []; let last = performance.now(), t0 = last;
  const step = now => {
    if (!ZB.on) return;
    const dt = now - last; last = now;
    G.health = G.maxHp = 1e9; P.yaw += dt / 1000 * 0.35; P.pitch = -0.08; mouseDown = true;
    const w = WEAPONS[G.cur]; if (w) { w.ammo = w.magSize; G.reloading = false; }
    if (now - t0 > 3000 && document.visibilityState !== 'hidden' && dt < 500) d.push(dt);
    if (((now - t0) | 0) % 500 < 20) zbFill();
    if (now - t0 < 23000) requestAnimationFrame(step);
    else { ZB.res[name] = zbStats(d); if (name === 'old') zbPhase('new'); else zbDone(); }
  };
  requestAnimationFrame(step);
}
function zbDone() {
  ZB.on = false; mouseDown = false; const r = ZB.res; window.__zbench = r;
  try { console.log('ASHFALL ZBENCH', JSON.stringify(r)); } catch (e) {}
  if (ZB.o.r) try { fetch(ZB.o.r, { method: 'POST', mode: 'no-cors', body: JSON.stringify(r) }); } catch (e) {}
  let el = $('zbOut'); if (!el) { el = document.createElement('pre'); el.id = 'zbOut'; el.style.cssText = 'position:fixed;inset:10% 20%;z-index:99;background:rgba(0,0,0,.88);color:#cfe;font:16px/1.5 monospace;padding:24px;white-space:pre-wrap;overflow:auto'; document.body.appendChild(el); }
  el.textContent = `ZOMBIES BENCHMARK · ${r.map.toUpperCase()}\n\nOLD LIGHTING: ${r.old.avgFps} fps avg · 1% low ${r.old.low1Fps} · worst ${r.old.maxMs} ms · ${r.old.lights} lights\nNEW LIGHTING: ${r.new.avgFps} fps avg · 1% low ${r.new.low1Fps} · worst ${r.new.maxMs} ms · ${r.new.lights} lights\n\n${r.gpu}\n${r.resolution} @ ${r.dpr}x`;
}
