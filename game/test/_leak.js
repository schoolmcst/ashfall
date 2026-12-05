// memory between matches: start/leave a match N times, log renderer.info.memory and scene sizes after each.
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  const snap = async t => console.log(t, JSON.stringify(await X(p, () => { let n = 0; scene.traverse(() => n++); return { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, prog: renderer.info.programs.length, kids: scene.children.length, all: n, freed: P8_GET().freed, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 }; })));
  await snap('start');
  for (let i = 0; i < (+process.env.N || 4); i++) {
    await X(p, () => startMatch('tdm', { map: 'killhouse' }));
    for (let j = 0; j < 40; j++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; }
    await X(p, () => { G.holdT = 0; for (let k = 0; k < 6; k++) { const f = enemies.find(e => e.entry && e.entry.team !== M.myTeam); if (f) { f.spawnProt = 0; damageEnemy(f, 999, k % 2 === 0, null, false, 'player'); } } });
    await p.waitForTimeout(3000);
    await X(p, () => leaveGame()); await p.waitForTimeout(3000);
    await snap('after ' + (i + 1));
  }
  return [];
};
