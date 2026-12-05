// pause + results in the 1.2.158 menu theme, then the lobby room screens again. SHOTS=dir TAG=..
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', bad = [];
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await X(p, () => startMatch('tdm', { map: 'killhouse' })); for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; } await p.waitForTimeout(1000);
  await X(p, () => { if (G.state !== 'playing') G.state = 'playing'; const l = document.getElementById('loadscr'); if (l) l.style.display = 'none'; pauseGame(); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, tag + '_pause.png') });
  await X(p, () => { G.state = 'playing'; showScreen(null); endMatch(); }); await p.waitForTimeout(5000);
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await p.screenshot({ path: path.join(out, tag + '_results.png') });
  const st = await X(p, () => curScreen + '|' + document.body.className); console.log('results', st);
  return bad;
};
