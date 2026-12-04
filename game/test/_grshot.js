const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  await p.setViewportSize({ width: 1600, height: 900 });
  await X(p, () => { G.noRender = true; startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: 'dustwater' }); }); await p.waitForTimeout(2500);
  await X(p, () => { const w = WEAPONS[G.cur]; for (let i = 0; i < 40; i++) statShot(i < 27);
    const e = enemies.find(x => x.entry && x.team !== M.myTeam); const zs = ['head','head','head','neck','chest','chest','chest','chest','chest','chest','stomach','stomach','stomach','arm','arm','leg','leg','leg'];
    for (const z of zs) gbZoneMul(w, z === 'head' ? { head: true, enemy: e } : { zone: z, enemy: e });
    for (let i = 0; i < 6; i++) statKill(e, i < 2, false); endMatch(M.me); });
  await p.waitForTimeout(3000);
  await p.evaluate(() => {  });
  await p.screenshot({ path: '/tmp/claude-0/s/540844927958/scratchpad/sh/p155_report.png' });
  const b = await p.evaluate(() => { const r = document.getElementById('resGun').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  return b;
};
