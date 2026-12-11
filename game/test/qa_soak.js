// QA SOAK: N matches back to back (different modes and maps), each played SIM seconds, ended and left, with a few frames
// drawn each time. After every match: JS heap, three.js geometries / textures / programs, objects in the scene and the
// view model, enemies, DOM nodes, and timers/listeners we can count. A steady climb from match to match is a leak.
// Env: N=8, SIM=20, PLAN=mode:map,... Use maps that are NOT hidden (docks, town, metro, ruins... are hidden: startMatch then
// loads a random map every time and the numbers compare different maps). run.js starts Chromium with --expose-gc, so window.gc()
// runs before each snapshot; without it the heap number is just where the garbage collector happened to be.
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const N = +(process.env.N || 8), SIM = +(process.env.SIM || 20);
  const plan0 = process.env.PLAN ? process.env.PLAN.split(',').map(x => x.split(':')) : null, plan = plan0 || [['tdm', 'spire'], ['ffa', 'dustwater'], ['dom', 'skyport'], ['hbx', 'smokeshack'], ['snd', 'whiteout'], ['kc', 'stackyard'], ['ctf', 'dispensary'], ['tdm', 'spire'], ['ffa', 'dustwater'], ['dom', 'skyport'], ['hbx', 'smokeshack'], ['tdm', 'spire']];
  const hid = await ev(pl => pl.filter(([m, id]) => !MAPS[id] || (MAPS[id].hidden && !MAPS[id].hbOnly)).map(x => x[1]), plan);
  Q.check('soak: plan uses maps that load as asked', !hid.length, hid);
  // count setInterval / setTimeout / listeners created from now on
  await p.evaluate(() => { const c = window.__QC = { iv: 0, ivLive: new Set(), ls: 0 };
    const si = window.setInterval, ci = window.clearInterval; window.setInterval = function () { const id = si.apply(this, arguments); c.iv++; c.ivLive.add(id); return id; }; window.clearInterval = function (id) { c.ivLive.delete(id); return ci.apply(this, arguments); };
    const ae = EventTarget.prototype.addEventListener, re = EventTarget.prototype.removeEventListener; EventTarget.prototype.addEventListener = function () { c.ls++; return ae.apply(this, arguments); }; EventTarget.prototype.removeEventListener = function () { c.ls--; return re.apply(this, arguments); }; });
  const snap = () => ev(() => { let sc = 0; scene.traverse(() => sc++); let vm = 0; vmScene.traverse(() => vm++); const mem = renderer.info.memory, c = window.__QC;
    return { heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1, geo: mem.geometries, tex: mem.textures, prog: (renderer.info.programs || []).length, scene: sc, vm, enemies: enemies.length, dom: document.getElementsByTagName('*').length, intervals: c.ivLive.size, listeners: c.ls, top: (() => { const t = {}; for (const o of scene.children) { const k = (o.name || o.type) + (o.children.length ? '+' : ''); t[k] = (t[k] || 0) + 1 + (o.children.length > 0 ? 0 : 0); } return t; })() }; });
  const rows = [];
  // one warm-up match so first-time caches (shaders, textures, pictures) are not counted as a leak
  for (let i = 0; i <= N; i++) {
    const [mode, map] = plan[i % plan.length];
    await Q.step('soak ' + i + ' ' + mode + ' ' + map);
    await ev(([mode, map, SIM]) => { G.noRender = true; startMatch(mode, { map }); G.loadT = 0; G.holdT = Math.min(G.holdT, 0.05);
      for (let k = 0; k < SIM * 30; k++) { if (G.state === 'paused') G.state = 'playing'; if (k % 40 === 0) { mouseDown = Math.random() < 0.6; keys.KeyW = Math.random() < 0.7; P.yaw += Math.random() - 0.5; } tick(1 / 30); if (M.over) break; }
      mouseDown = false; keys.KeyW = false; G.noRender = false; for (let k = 0; k < 3; k++) { tick(1 / 30); renderFrame(); } G.noRender = true;
      if (!M.over) endMatch(M.def.teams ? M.myTeam : M.me); for (let k = 0; k < 60; k++) tick(1 / 30); leaveGame(); showScreen('menu'); G.noRender = false; for (let k = 0; k < 2; k++) { tick(1 / 30); renderFrame(); } G.noRender = true; }, [mode, map, SIM]);
    await p.waitForTimeout(1800);   // GPU cleanup runs 1.5 s after leaving (p8Free)
    await ev(() => { if (window.gc) window.gc(); });
    const s = await snap(); s.i = i; s.mode = mode; rows.push(s); console.log(JSON.stringify(s));
  }
  const errs = await Q.errs();
  Q.check('soak: no errors', !errs.length, errs.slice(0, 3));
  // growth from match 1 (after the warm-up) to the last, per match
  // compare the last match with the first one after the warm-up on the SAME map (maps differ a lot in size)
  const b = rows[rows.length - 1], ai = rows.findIndex((r, i) => i >= 1 && r.mode === b.mode && plan[i % plan.length][1] === plan[(rows.length - 1) % plan.length][1]), a = rows[ai >= 1 && ai < rows.length - 1 ? ai : 1], n = Math.max(1, rows.length - 1 - (ai >= 1 && ai < rows.length - 1 ? ai : 1));
  const per = k => +((b[k] - a[k]) / Math.max(1, n)).toFixed(1);
  // the heap moves with garbage collection (no gc() here): compare the median of the first 3 and the last 3 matches
  const med = l => l.slice().sort((x, y) => x - y)[(l.length / 2) | 0], hs = rows.slice(1).map(r => r.heapMB);
  const heapPer = hs.length >= 6 ? +((med(hs.slice(-3)) - med(hs.slice(0, 3))) / Math.max(1, hs.length - 3)).toFixed(1) : per('heapMB');
  const g = { heapMB: heapPer, geo: per('geo'), tex: per('tex'), prog: per('prog'), scene: per('scene'), vm: per('vm'), enemies: b.enemies, dom: per('dom'), intervals: per('intervals'), listeners: per('listeners') };
  console.log('growth per match', JSON.stringify(g));
  Q.check('soak: geometries steady', g.geo <= 40, { perMatch: g.geo, first: a.geo, last: b.geo });
  Q.check('soak: textures steady', g.tex <= 6, { perMatch: g.tex, first: a.tex, last: b.tex });
  Q.check('soak: scene objects steady', g.scene <= 60, { perMatch: g.scene, first: a.scene, last: b.scene });
  Q.check('soak: view model steady', g.vm <= 10, { perMatch: g.vm, first: a.vm, last: b.vm });
  Q.check('soak: no bots left on the menu', b.enemies === 0, b.enemies);
  Q.check('soak: DOM steady', g.dom <= 60, { perMatch: g.dom, first: a.dom, last: b.dom });
  Q.check('soak: intervals steady', g.intervals <= 1, { perMatch: g.intervals, first: a.intervals, last: b.intervals });
  Q.check('soak: listeners steady', g.listeners <= 25, { perMatch: g.listeners, first: a.listeners, last: b.listeners });
  Q.check('soak: heap steady', a.heapMB < 0 || g.heapMB <= 12, { perMatch: g.heapMB, first: a.heapMB, last: b.heapMB });
  return Q.done({ rows, growth: g });
};
