// Which code added the scene objects that survive matches? scene.add is hooked to keep a short stack per object.
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  const N = +(process.env.N || 3), SIM = +(process.env.SIM || 15);
  const [mode, map] = (process.env.PLAN || 'tdm:docks').split(':');
  await ev(() => { window.__WHO = new WeakMap(); const add = scene.add; scene.add = function () { const st = (new Error().stack || '').split('\n').slice(2, 7).map(l => l.trim().replace(/^at /, '').replace(/\(.*?:(\d+):\d+\)/, ':$1').replace(/https?:\S+:(\d+):\d+/, ':$1')).join(' < '); for (const o of arguments) window.__WHO.set(o, st); return add.apply(this, arguments); }; });
  const play = () => ev(([mode, map, SIM]) => { G.noRender = true; startMatch(mode, { map }); G.loadT = 0; G.holdT = Math.min(G.holdT, 0.05);
      for (let k = 0; k < SIM * 30; k++) { if (G.state === 'paused') G.state = 'playing'; if (k % 40 === 0) { mouseDown = Math.random() < 0.6; keys.KeyW = Math.random() < 0.7; P.yaw += Math.random() - 0.5; } tick(1 / 30); if (M.over) break; }
      mouseDown = false; keys.KeyW = false; G.noRender = false; for (let k = 0; k < 3; k++) { tick(1 / 30); renderFrame(); } G.noRender = true;
      if (!M.over) endMatch(M.def.teams ? M.myTeam : M.me); for (let k = 0; k < 60; k++) tick(1 / 30); leaveGame(); showScreen('menu'); G.noRender = false; for (let k = 0; k < 2; k++) { tick(1 / 30); renderFrame(); } G.noRender = true; }, [mode, map, SIM]);
  const tally = () => ev(() => { const t = {}; for (const o of scene.children) { const k = window.__WHO.get(o) || '(before hook)'; t[k] = (t[k] || 0) + 1; } return { t, cur: curMap, bms: MAP_BUILD_MS, brk: BRK.list.length }; });
  await play(); await p.waitForTimeout(1800); const a = await tally();
  for (let i = 0; i < N; i++) { await play(); await p.waitForTimeout(1800); const r = await tally(); console.log('after', i + 2, 'cur', r.cur, 'brk', r.brk, 'children', Object.values(r.t).reduce((x, y) => x + y, 0)); if (i === N - 1) { const keys = new Set([...Object.keys(a.t), ...Object.keys(r.t)]); for (const k of keys) if ((r.t[k] || 0) > (a.t[k] || 0)) console.log((a.t[k] || 0) + ' -> ' + r.t[k] + '  ' + k); } }
  return Q.done({});
};
