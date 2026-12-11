// Lists scene / vmScene objects left after leaving a match that were not there after the first leave. Env SIM, N, PLAN.
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  const N = +(process.env.N || 3), SIM = +(process.env.SIM || 15);
  const [mode, map] = (process.env.PLAN || 'tdm:docks').split(':');
  const play = () => ev(([mode, map, SIM]) => { G.noRender = true; startMatch(mode, { map }); G.loadT = 0; G.holdT = Math.min(G.holdT, 0.05);
      for (let k = 0; k < SIM * 30; k++) { if (G.state === 'paused') G.state = 'playing'; if (k % 40 === 0) { mouseDown = Math.random() < 0.6; keys.KeyW = Math.random() < 0.7; P.yaw += Math.random() - 0.5; } tick(1 / 30); if (M.over) break; }
      mouseDown = false; keys.KeyW = false; G.noRender = false; for (let k = 0; k < 3; k++) { tick(1 / 30); renderFrame(); } G.noRender = true;
      if (!M.over) endMatch(M.def.teams ? M.myTeam : M.me); for (let k = 0; k < 60; k++) tick(1 / 30); leaveGame(); showScreen('menu'); G.noRender = false; for (let k = 0; k < 2; k++) { tick(1 / 30); renderFrame(); } G.noRender = true; }, [mode, map, SIM]);
  const desc = () => ev(() => { const d = o => { const ch = o.children.slice(0, 4).map(c => (c.name || c.type) + (c.isSkinnedMesh ? '[skin]' : '')).join(','); return { id: o.uuid, name: o.name, type: o.type, vis: o.visible, n: o.children.length, ch, ud: Object.keys(o.userData || {}).join(','), pos: o.position.toArray().map(v => +v.toFixed(1)).join(','), geo: o.geometry ? o.geometry.type + ':' + (o.geometry.attributes.position ? o.geometry.attributes.position.count : 0) : '', mat: o.material ? (o.material.type + ':' + (o.material.name || '') + ':' + (o.material.color ? o.material.color.getHexString() : '')) : '' }; };
    return { s: scene.children.map(d), v: vmScene.children.map(d), cam: camera.children.map(d) }; });
  await play(); await p.waitForTimeout(1800);
  const base = await desc(); const seen = new Set([...base.s, ...base.v, ...base.cam].map(x => x.id));
  for (let i = 0; i < N; i++) { await play(); await p.waitForTimeout(1800); }
  const now = await desc();
  const sig = x => [x.name, x.type, x.n, x.ch, x.ud, x.geo, x.mat].join(' | ');
  for (const k of ['s', 'v', 'cam']) { const cb = {}, cn = {}; base[k].forEach(x => cb[sig(x)] = (cb[sig(x)] || 0) + 1); now[k].forEach(x => cn[sig(x)] = (cn[sig(x)] || 0) + 1);
    console.log('== DIFF ' + k); for (const key of new Set([...Object.keys(cb), ...Object.keys(cn)])) if ((cn[key] || 0) > (cb[key] || 0)) console.log((cb[key] || 0) + ' -> ' + (cn[key] || 0) + '  ' + key); }
  for (const k of []) { const nw = now[k].filter(x => !seen.has(x.id)); console.log('== ' + k + ' new ' + nw.length + ' (total ' + base[k].length + ' -> ' + now[k].length + ')');
    const g = {}; for (const x of nw) { const key = [x.name, x.type, x.n, x.ch, x.ud, x.geo, x.mat, x.vis].join(' | '); (g[key] = g[key] || []).push(x.pos); }
    for (const [key, l] of Object.entries(g)) console.log(l.length + 'x ' + key + '  @' + l.slice(0, 3).join(' ; ')); }
  return Q.done({});
};
