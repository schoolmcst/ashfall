// DOM nodes that grow from match to match: counts per parent path.
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  const N = +(process.env.N || 4), SIM = +(process.env.SIM || 15);
  const [mode, map] = (process.env.PLAN || 'tdm:spire').split(':');
  const play = () => ev(([mode, map, SIM]) => { G.noRender = true; startMatch(mode, { map }); G.loadT = 0; G.holdT = Math.min(G.holdT, 0.05);
      for (let k = 0; k < SIM * 30; k++) { if (G.state === 'paused') G.state = 'playing'; if (k % 40 === 0) { mouseDown = Math.random() < 0.6; keys.KeyW = Math.random() < 0.7; P.yaw += Math.random() - 0.5; } tick(1 / 30); if (M.over) break; }
      mouseDown = false; keys.KeyW = false; G.noRender = false; for (let k = 0; k < 3; k++) { tick(1 / 30); renderFrame(); } G.noRender = true;
      if (!M.over) endMatch(M.def.teams ? M.myTeam : M.me); for (let k = 0; k < 60; k++) tick(1 / 30); leaveGame(); showScreen('menu'); G.noRender = false; for (let k = 0; k < 2; k++) { tick(1 / 30); renderFrame(); } G.noRender = true; }, [mode, map, SIM]);
  const tally = () => p.evaluate(() => { const t = {}; const nm = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '');
    for (const e of document.querySelectorAll('*')) { let path = [], x = e.parentElement; for (let i = 0; i < 3 && x; i++) { path.unshift(nm(x)); if (x.id) break; x = x.parentElement; } const k = path.join('>') + ' >> ' + nm(e); t[k] = (t[k] || 0) + 1; } return t; });
  await play(); await p.waitForTimeout(1800); const a = await tally();
  for (let i = 0; i < N; i++) { await play(); await p.waitForTimeout(1800); }
  const b = await tally();
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((b[k] || 0) > (a[k] || 0)) console.log((a[k] || 0) + ' -> ' + b[k] + '  ' + k);
  return Q.done({});
};
