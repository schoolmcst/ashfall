// in-match scoreboard + after-game screen pictures. SHOTS=dir TAG=.. MODES=tdm,ffa
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'sb', bad = [];
  await p.setViewportSize({ width: 1600, height: 900 });
  for (const mode of (process.env.MODES || 'tdm,ffa').split(',')) {
    await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
    await X(p, m => startMatch(m, { map: 'killhouse' }), mode);
    for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; }
    await X(p, () => { const l = document.getElementById('loadscr'); if (l) l.style.display = 'none'; G.state = 'playing';
      let s = 7; for (const en of M.entries) { s = (s * 16807) % 2147483647; en.kills = s % 14; en.deaths = (s >> 4) % 9; en.score = en.kills * 100 + (s >> 8) % 300; en.obj = (s >> 3) % 4; }
      if (M.def.teams) { M.teamScore[0] = 54; M.teamScore[1] = 41; } });
    await p.waitForTimeout(500);
    await p.keyboard.down('Tab'); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(out, `${tag}_${mode}_board.png`) });
    await p.keyboard.up('Tab');
    await X(p, () => endMatch()); await p.waitForTimeout(6000);
    await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
    await p.screenshot({ path: path.join(out, `${tag}_${mode}_res.png`) });
    await p.evaluate(() => { const r = document.querySelector('#results .panel') || document.getElementById('results'); r.scrollTop = 9999; document.getElementById('results').scrollTop = 9999; }); await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(out, `${tag}_${mode}_res2.png`) });
    if (process.env.TABS) for (const k of ['pod', 'match', 'prog']) { await X(p, k => ES_TAB(k), k); await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `${tag}_${mode}_${k}.png`) }); }
    const st = await X(p, () => curScreen); if (st !== 'results') bad.push(mode + ' results ' + st);
    await X(p, () => { leaveGame(); }); await p.waitForTimeout(1500);
  }
  return bad;
};
