// cost of the soldiers: draws + triangles with every bot in view, and the time to pose one (HQSOFF=1 = the old soldiers)
module.exports = async p => p.evaluate(async () => { const A = window.__A, wait = ms => new Promise(r => setTimeout(r, ms)), ev = window.GS_EV; A.G.noRender = true;
  A.applyPresetL('high'); { let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; } A.renderer.setSize(480, 270, false);
  ev("startMatch('tdm', {map:'spire'})"); for (let i = 0; i < 400 && A.G.state !== 'playing'; i++) await wait(100);
  A.G.holdT = 0; A.G.loadT = 0; A.G.health = 1e9; for (let i = 0; i < 40; i++) ev('tick(1/60)');
  return ev(`(() => { const out = {}, R = renderer, es = enemies.filter(e => e.rig && e.group.visible), yw = P.yaw || 0; let i = 0;
    for (const e of es) { const d = 4 + i * 2.2; e.group.position.set(P.x - Math.sin(yw) * d + (i % 3 - 1) * 1.2, P.y || 0, P.z - Math.cos(yw) * d); i++; }
    const en = new Set(); for (const e of es) e.group.traverse(o => en.add(o)); let pass = 'w'; const C = {}; const sm = R.shadowMap, oS = sm.render, oB = R.renderBufferDirect;
    sm.render = function () { pass = 's'; try { return oS.apply(sm, arguments); } finally { pass = 'w'; } };
    R.renderBufferDirect = function (c, s, g, m, o, gr) { if (en.has(o)) { C[pass] = (C[pass] || 0) + 1; C[pass + 'tri'] = (C[pass + 'tri'] || 0) + (g.index ? g.index.count : g.attributes.position.count) / 3; } return oB.apply(R, arguments); };
    G.noRender = false; for (let k = 0; k < 2; k++) renderFrame(); for (const k in C) out[k] = Math.round(C[k] / 2); R.renderBufferDirect = oB; sm.render = oS; out.bots = es.length; out.drew = i;
    const t = performance.now(); for (let k = 0; k < 400; k++) for (const e of es) animEnemy(e, 1 / 60, 2); out.animMsPerBot = +((performance.now() - t) / 400 / es.length).toFixed(4);
    const q = []; for (let k = 0; k < 240; k++) { const a = performance.now(); G.noRender = true; tick(1 / 60); q.push(performance.now() - a); } q.sort((a, b) => a - b); out.tickMed = +q[120].toFixed(2); out.tickP95 = +q[228].toFixed(2);
    out.lod = es.map(e => e.rig.lod); return out; })()`); });
