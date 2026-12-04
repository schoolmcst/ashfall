const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  await p.setViewportSize({ width: 1600, height: 900 });
  await X(p, m => { window.FLY_OFF = 0; startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: m }); }, process.env.MAP || 'dustwater');
  for (const s of (process.env.TIMES || '1.6,3.6,4.5').split(',').map(Number)) { await X(p, s => { window.FLY_AT(s); }, s); await p.waitForTimeout(3000); await p.screenshot({ path: `/tmp/claude-0/s/540844927958/scratchpad/sh/fly_${process.env.MAP || 'dustwater'}_${s}.png` }); }
  return 1;
};
