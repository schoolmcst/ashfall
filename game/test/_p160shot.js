// 1.2.160 pictures: HUD (feed, ELIMINATED popup, damage arcs, low health), TAB board with A column, results with the MVP card + PROGRESS.
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'p160';
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await X(p, () => startMatch('tdm', { map: 'killhouse' }));
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; }
  await X(p, () => { const l = document.getElementById('loadscr'); if (l) l.style.display = 'none'; G.state = 'playing'; G.holdT = 0; });
  await p.waitForTimeout(800);
  await X(p, () => {
    const foes = enemies.filter(e => e.entry && e.entry.team !== M.myTeam), mates = enemies.filter(e => e.entry && e.entry.team === M.myTeam);
    for (const f of foes) f.spawnProt = 0;
    if (foes[0] && mates[0]) { damageEnemy(foes[0], 20, false, null, false, 'player'); damageEnemy(foes[0], 999, false, null, false, mates[0]); }
    if (foes[1]) damageEnemy(foes[1], 999, false, null, false, 'player');
    if (foes[2]) damageEnemy(foes[2], 999, true, null, false, 'player');
    G.spawnProt = 0; G.health = 100; hurtPlayer(45, P.x + 8, P.z - 3); hurtPlayer(35, P.x - 6, P.z + 4);
  });
  await p.waitForTimeout(250);
  await p.screenshot({ path: path.join(out, `${tag}_hud.png`) });
  await X(p, () => { let s = 7; for (const en of M.entries) { s = (s * 16807) % 2147483647; if (!en.isPlayer) { en.kills = s % 12; en.deaths = (s >> 4) % 9; en.assists = (s >> 6) % 5; en.score = en.kills * 100 + (s >> 8) % 300; } }
    M.me.kills = 18; M.me.deaths = 4; M.me.score = 2350; M.teamScore[0] = 54; M.teamScore[1] = 41; });
  await p.keyboard.down('Tab'); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(out, `${tag}_board.png`) }); await p.keyboard.up('Tab');
  await X(p, () => endMatch()); await p.waitForTimeout(6000);
  await p.screenshot({ path: path.join(out, `${tag}_res.png`) });
  await X(p, () => ES_TAB('prog')); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, `${tag}_prog_mid.png`) }); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, `${tag}_prog.png`) });
  await X(p, () => leaveGame());
  return [];
};
