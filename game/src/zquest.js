/* ================================================================== ZOMBIES QUESTS: the kit every zombies map's Easter egg is built from
   zstory.js knows about flags, chapters, scenes and co-op; this file knows about things you can walk up to and use. A map brings its
   words in ZMAPCFG[id].story (see hoodstory.js) and its puzzles in ZQUEST[id] (see hoodquest.js). To add a map:
     1. defineMap({ id, zombiesOnly: true, ... }) and put the id in ZMAP_LIST (zmaps.js): the lobby shows a map picker by itself.
     2. ZMAPCFG[id] = { chapter, mapLine, info, doors, walls, path, up, perks, stash, windows, story: { chapters, scenes, tapes, intro, end, rounds, text } }
     3. ZQUEST[id] = {
          build(R, deal, pick)   put the things in place. R = random from this game's seed (the same for everybody in co-op)
          chapter()              which chapter it is, worked out from the flags only
          sub() count() bar()    optional: which goal line inside the chapter, [done, of], { t, k } for the bar
          sync(first)            optional: a flag was added, make the world match (also runs for a friend who joins late)
          event(type, p)         optional: something not kept (hqSend('b3', p) reaches everybody); 1 to 10 letters or digits
          tick(dt) slow() always(dt)   optional: every frame, ten times a second, every frame also with the story off
          clear() dropKeys(x, z, y) nudges reward   optional: tidy up, the boss's drop, [first hint, plainer hint] per chapter, wonder weapon key
        }
   Flags are 'power', 'blood' or h + 2 to 10 letters, digits or _. A later map can ask zmapStoryDone('lullaby') whether an earlier story was finished.
   A map without a ZQUEST entry still plays: it has no story then. test/s_zquest.js plays a two-chapter story made of nothing but this. */
const ZQUEST = {};
const HQ = { map: '', list: [], blocks: [], stuff: [], solid: [], seed: 0, n: -1, t: 0, tickT: 0 };           // the quest being played; a map keeps its own things in here too
const zqNow = () => ZQUEST[curMap] || null;
const zqCall = (k, d, ...a) => { const q = zqNow(); return q && q[k] ? q[k](...a) : d; };
const hqChapter = () => zqCall('chapter', 0), hqSub = () => zqCall('sub', 0), hqCount = () => zqCall('count', null), hqBar = () => ZS.off ? null : zqCall('bar', null);
const hqDropKeys = (x, z, y) => zqCall('dropKeys', null, x, z, y);
const hqAll = (...ids) => ids.every(zsHas), hqNum = (pre, list) => list.filter(i => zsHas(pre + i)).length;
const hqKnown = id => id === 'power' || id === 'blood' || /^h[a-z0-9_]{2,10}$/.test(id);

function hqBuild() {
  const R = makeRng(HQ.seed = window.HQ_SEED || (zcInGame() ? strHash(curMap + ZC.gid) : (Math.random() * 1e9) | 0) + 1);
  const deal = (a, n) => { const l = a.slice(), o = []; while (o.length < n) o.push(l.splice((R() * l.length) | 0, 1)[0]); return o; }, pick = a => a[(R() * a.length) | 0];
  Object.assign(HQ, { map: curMap, list: [], blocks: [], stuff: [], solid: [], n: -1, t: 0, tickT: 0, lastR: 0, said: 0, sheet: null, glint: null });
  if (!zqNow()) { ZS.off = true; return; }
  zqNow().build(R, deal, pick); if (!ZS.off) hqKeepsakes();
}
function hqClear() {
  const q = ZQUEST[HQ.map]; if (q && q.clear) q.clear(); HQ.map = '';
  for (const b of HQ.blocks) { let i = boxes.indexOf(b.box); if (i >= 0) boxes.splice(i, 1); if (b.proxy) { i = wallMeshes.indexOf(b.proxy); if (i >= 0) wallMeshes.splice(i, 1); scene.remove(b.proxy); } }
  for (const b of HQ.solid) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); } for (const g of HQ.stuff) scene.remove(g);
  HQ.stuff = []; HQ.list = []; HQ.blocks = []; HQ.solid = []; HQ.glint = null; hqSheet(null);
}

/* ---------- builders */
const hqM = (c, r = 0.6, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: r }, o || {}));
const hqGlow = (c, k = 1.4) => new THREE.MeshStandardMaterial({ color: 0x080808, emissive: C(c), emissiveIntensity: k, roughness: 0.5 });
function hqG(x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  g.put = (geo, mat, px = 0, py = 0, pz = 0, rx = 0, rY = 0, rz = 0) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? MAT[mat] : mat); m.position.set(px, py, pz); m.rotation.set(rx, rY, rz); m.castShadow = true; g.add(m); return m; };
  scene.add(g); HQ.stuff.push(g); return g;
}
const hqBox = (w, h, d) => new THREE.BoxGeometry(w, h, d), hqCyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), hqBall = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(6, n - 3));
function hqCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (draw) draw(g, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return { c, g, t }; }
// something you can use. o: r (reach), on (shown and usable), txt (words, a string or a function), use, g (its model), say
function hqAdd(id, at, o) { const it = Object.assign({ id, at, r: 1.6, on: () => true }, o); HQ.list.push(it); return it; }
const hqTxt = it => typeof it.txt === 'function' ? it.txt() : it.txt;
// a line from the survivor you play (or a fixed one), never on top of a scene
function hqSay(lines) { if (!ZS.playing) zsDialog(Array.isArray(lines[0]) ? lines : [[ZL.char, lines]]); }
const hqNoteAt = (f, p, d = 0.6, v = 0.16, type = 'triangle', ref = 14) => { try { tone(f, d, v, type, f, at(p.x, p.z, ref, p.y)); } catch (e) {} };
function hqTake(id, t, sub) { if (!zsFlag(id)) return; try { sfx.pickup(); } catch (e) {} showBanner(t, sub || ''); zsCheckChapter(); }

/* ---------- things that shut a way until the story opens it (never for sale) */
function hqBlock(id, open, x, z, w, d, y, h, make, move) {
  const box = mkBox(x, z, w, d, h, { y, walk: h < 0.3 }), proxy = new THREE.Mesh(hqBox(w, h, d), proxyMat); boxes.push(box);
  proxy.position.set(x, y + h / 2, z); proxy.visible = false; proxy.userData.ray = true; scene.add(proxy); proxy.updateMatrixWorld(); wallMeshes.push(proxy);
  const g = hqG(x, y, z); make(g); HQ.blocks.push({ id, open, box, proxy, g, move, k: 0, done: false });
}
function hqUnblock(b, quiet) {
  b.done = true; let i = boxes.indexOf(b.box); if (i >= 0) boxes.splice(i, 1); i = wallMeshes.indexOf(b.proxy); if (i >= 0) wallMeshes.splice(i, 1); scene.remove(b.proxy); b.proxy = null;
  boxGridDirty = true; buildNav(); Z.navGen = (Z.navGen || 0) + 1; if (quiet) b.k = 1;
  try { const p = b.g.position; burst(0.8, 300, 0.3, 'lowpass', at(p.x, p.z, 20, p.y)); tone(70, 0.9, 0.16, 'sawtooth', 48, at(p.x, p.z, 20, p.y)); } catch (e) {}
}
const hqSolid = (x, z, w, d, y, h) => { const b = mkBox(x, z, w, d, h, { y, walk: false }); boxes.push(b); HQ.solid.push(b); };

/* ---------- things nobody has to find: what people left behind (the map's tapes), and the twinkle that gives small things away */
function hqKeepsakes() {
  ZS_TAPES.forEach((t, i) => hqAdd('see' + i, t.at, { r: 1.25, low: 1, glint: ZS.heard.has(i) ? 0 : 1, see: i, txt: `${t.title} · PRESS # TO LOOK`, on: () => !ZS.playing, use: it => { it.glint = 0; if (!ZS.heard.has(i)) { G.points += 100; ZS.heard.add(i); try { localStorage.setItem(ZS_TEXT.keyTapes, JSON.stringify([...ZS.heard])); } catch (e) {} } zsDialog(t.lines); } }));
  const tw = hqCanvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(0.18, 'rgba(255,240,200,.55)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,250,235,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(32, 4); g.lineTo(32, 60); g.moveTo(8, 32); g.lineTo(56, 32); g.stroke(); });
  HQ.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: tw.t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); HQ.glint.scale.set(0.16, 0.16, 1); scene.add(HQ.glint); HQ.stuff.push(HQ.glint);
}
// a faint twinkle on the nearest thing worth a look, only from close by
function hqGlintTick() {
  const s = HQ.glint; if (!s) return; let best = null, bd = 5.5; for (const it of HQ.list) { if (it.glint === 0 || !it.on()) continue; const d = Math.hypot(P.x - it.at.x, P.z - it.at.z); if (d < bd && Math.abs((P.y || 0) - it.at.y) < 2.2) { bd = d; best = it; } }
  if (!best) { s.material.opacity = 0; return; } s.position.set(best.at.x, best.at.y + (best.see !== undefined ? 0.85 : 0.28), best.at.z); s.material.opacity = Math.max(0, Math.sin(HQ.t * 2.1)) ** 6 * 0.8 * clamp((5.5 - bd) / 2, 0, 1); s.material.rotation = HQ.t * 0.4;
}
// a picture held up to read (the delivery book, a drawing); it goes away when you walk off or press USE
function hqSheet(c, p) {
  let d = $('hqSheet'); if (!c) { if (d) d.style.display = 'none'; HQ.sheet = null; return; }
  if (!d) { d = document.createElement('div'); d.id = 'hqSheet'; ($('hud') || document.body).appendChild(d); const st = document.createElement('style'); st.textContent = '#hqSheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-54%) rotate(-1.2deg);pointer-events:none;box-shadow:0 18px 60px rgba(0,0,0,.75);z-index:5}#hqSheet canvas{display:block;width:min(560px,62vw);height:auto}'; document.head.appendChild(st); }
  const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); d.innerHTML = ''; d.appendChild(k); d.style.display = ''; HQ.sheet = { x: p.x, z: p.z, t: NOW }; try { burst(0.12, 2600, 0.12, 'highpass'); } catch (e) {}
}

/* ---------- making the world match the flags, every frame, and events that are not kept */
function hqSync() {
  const first = HQ.n < 0; HQ.n = ZS.flags.size; HQ.lastR = Z.round; HQ.said = 0;
  for (const b of HQ.blocks) if (!b.done && (Array.isArray(b.open) ? b.open : [b.open]).every(zsHas)) hqUnblock(b, first);
  for (const it of HQ.list) if (it.g) it.g.visible = it.show ? !!it.show() : !!it.on();
  zqCall('sync', 0, first); zsHud(true);
}
function hqTick(dt) {
  if (!HQ.map || HQ.map !== curMap) return; HQ.t += dt;
  for (const b of HQ.blocks) if (b.done && b.k < 1) { b.k = Math.min(1, b.k + dt / 1.6); b.move(b.g, b.k * b.k * (3 - 2 * b.k)); } else if (b.done && !b.set) { b.set = 1; b.move(b.g, 1); }
  try { zqCall('always', 0, dt); } catch (e) {}
  if (ZS.off) return;
  if (HQ.n !== ZS.flags.size) hqSync();
  if ((HQ.tickT -= dt) <= 0) { HQ.tickT = 0.1; zqCall('slow'); if (HQ.sheet && (Math.hypot(P.x - HQ.sheet.x, P.z - HQ.sheet.z) > 2.6 || NOW - HQ.sheet.t > 25)) hqSheet(null); for (const it of HQ.list) if (it.g && it.show) it.g.visible = !!it.show(); }
  zqCall('tick', 0, dt); hqGlintTick();
}
function hqSend(type, p) { hqEvent(type, p || P); if (zcInGame()) zcEvent('hq' + type, p || P); }
const hqEvent = (type, p) => { if (!ZS.off) zqCall('event', 0, type, p); };
{ const _hqShared = zcReadShared;
zcReadShared = function (R, host) {
  const ev = R.pr && R.pr.ev; if (Array.isArray(ev) && R.seenEv !== undefined && R.inGame) for (const v of ev) if (Array.isArray(v) && typeof v[0] === 'string' && v[0].startsWith('hq') && (+v[4] || 0) > R.seenEv) try { hqEvent(v[0].slice(2, 12), { x: netNum(v[1], -ARENA, ARENA), y: netNum(v[2], -5, 20), z: netNum(v[3], -ARENA, ARENA) }); } catch (e) {}
  return _hqShared.apply(this, arguments);
}; }
// a nudge from the others: three rounds with nothing new, then something plainer
function hqNudge(r) {
  if (ZS.done) return false; const s = r - (HQ.lastR || 0), N = ((zqNow() || {}).nudges || [])[zsChapterNow()] || []; let l = null;
  if (s >= 3 && HQ.said === 0) { l = N[0]; HQ.said = 1; } else if (s >= 5 && HQ.said === 1) { l = N[1]; HQ.said = 2; } else if (s >= 8 && (s - 8) % 3 === 0) l = N[1];
  if (l) setTimeout(() => zsDialog([l]), 3500); return !!l;
}

/* ---------- what is in reach (the zombies prompt line asks this first) */
function hqPrompt(use) {
  if (!HQ.map || HQ.map !== curMap || ZS.off || ZC.down || ZC.dead) return '';
  if (HQ.sheet) { if (use) hqSheet(null); return `PRESS ${actName('use')} TO PUT IT BACK`; }
  let best = null, bd = 99; for (const it of HQ.list) { if (!zsNear(it.at, it.r) || !it.on()) continue; const d = Math.hypot(P.x - it.at.x, P.z - it.at.z) + (it.low ? 1 : 0) + (it.id.startsWith('fake') ? 0.8 : 0); if (d < bd) { bd = d; best = it; } }
  if (!best) return ''; const t = hqTxt(best); if (use && best.use) best.use(best); return t.replace(/#/g, actName('use'));
}
const HQ_GET = () => HQ;
